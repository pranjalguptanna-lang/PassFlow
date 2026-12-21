import crypto from "crypto";
import mongoose from "mongoose";
import { z } from "zod";
import { Booking } from "../models/Booking.js";
import { Event } from "../models/Event.js";
import { PromoCode } from "../models/PromoCode.js";
import { AppError, asyncHandler } from "../utils/AppError.js";
import { calculateDiscount } from "./promoController.js";
import { logActivity } from "../services/activityService.js";

const HOLD_DURATION_MS = 10 * 60 * 1000; // 10 minutes

const createHoldSchema = z.object({
  eventId: z.string().min(1, "Event ID is required"),
  tierId: z.string().min(1, "Tier ID is required"),
  quantity: z.coerce.number().int().min(1).max(20),
  promoCode: z.string().trim().optional().default(""),
});

const generateBookingCode = () =>
  `PF-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

export const createBookingHold = asyncHandler(async (req, res) => {
  const { eventId, tierId, quantity, promoCode } = createHoldSchema.parse(req.body);

  const session = await mongoose.startSession();
  let createdBooking = null;

  try {
    await session.withTransaction(async () => {
      const event = await Event.findById(eventId).session(session);
      if (!event || event.status !== "PUBLISHED") {
        throw new AppError("Event is not available for booking", 404);
      }

      const tier = event.tiers.id(tierId);
      if (!tier) {
        throw new AppError("Selected ticket tier does not exist", 404);
      }

      if (quantity > (tier.maxPerOrder || 5)) {
        throw new AppError(
          `Maximum ${tier.maxPerOrder || 5} tickets allowed per order for ${tier.name}`,
          400
        );
      }

      const available = tier.totalQuantity - tier.soldQuantity - tier.heldQuantity;
      if (available < quantity) {
        throw new AppError(
          available <= 0
            ? `${tier.name} is currently sold out or held by other buyers`
            : `Only ${available} seat(s) left in ${tier.name}`,
          409
        );
      }

      // Atomic conditional increment on Event tier inside the transaction
      const seatUpdate = await Event.updateOne(
        {
          _id: event._id,
          tiers: {
            $elemMatch: {
              _id: tier._id,
              soldQuantity: tier.soldQuantity,
              heldQuantity: tier.heldQuantity,
            },
          },
        },
        { $inc: { "tiers.$.heldQuantity": quantity } },
        { session }
      );

      if (seatUpdate.modifiedCount !== 1) {
        throw new AppError(
          "Seat inventory just changed. Please try holding seats again.",
          409
        );
      }

      const subtotal = tier.price * quantity;
      let discountAmount = 0;
      let appliedPromo = null;

      if (promoCode) {
        const normalizedCode = promoCode.toUpperCase();
        const promo = await PromoCode.findOneAndUpdate(
          {
            event: event._id,
            code: normalizedCode,
            isActive: true,
            expiresAt: { $gt: new Date() },
            $expr: { $lt: ["$usedCount", "$maxUses"] },
          },
          { $inc: { usedCount: 1 } },
          { new: true, session }
        );

        if (!promo) {
          throw new AppError("Promo code is invalid, expired, or fully redeemed", 400);
        }

        discountAmount = calculateDiscount(promo, subtotal);
        appliedPromo = promo;
      }

      const totalAmount = Math.max(0, subtotal - discountAmount);
      const holdExpiresAt = new Date(Date.now() + HOLD_DURATION_MS);

      const [booking] = await Booking.create(
        [
          {
            bookingCode: generateBookingCode(),
            user: req.user._id,
            event: event._id,
            tierId: tier._id,
            tierName: tier.name,
            unitPrice: tier.price,
            quantity,
            subtotal,
            promoCode: appliedPromo ? appliedPromo.code : null,
            promoId: appliedPromo ? appliedPromo._id : null,
            discountAmount,
            totalAmount,
            status: "HELD",
            holdExpiresAt,
          },
        ],
        { session }
      );

      createdBooking = booking;
    });
  } finally {
    await session.endSession();
  }

  const populated = await Booking.findById(createdBooking._id).populate(
    "event",
    "title slug venue startDate endDate bannerUrl"
  );

  logActivity({
    userId: req.user._id,
    email: req.user.email,
    action: "BOOKING_HOLD",
    meta: {
      bookingCode: createdBooking.bookingCode,
      eventTitle: populated?.event?.title || "",
      quantity: createdBooking.quantity,
      totalAmount: createdBooking.totalAmount,
    },
    req,
  });

  res.status(201).json({
    success: true,
    message: "Seats locked for 10 minutes! Complete checkout before timer expires.",
    data: { booking: populated },
  });
});

export const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(
    "event",
    "title slug venue startDate endDate bannerUrl organizer"
  );

  if (!booking) throw new AppError("Booking not found", 404);

  const isBuyer = booking.user.toString() === req.user._id.toString();
  const isOrganizer =
    booking.event?.organizer?.toString() === req.user._id.toString();

  if (!isBuyer && !isOrganizer && req.user.role !== "ADMIN") {
    throw new AppError("Not authorized to view this booking", 403);
  }

  res.status(200).json({ success: true, data: { booking } });
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id })
    .populate("event", "title slug venue startDate bannerUrl")
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({ success: true, data: { bookings } });
});

export const cancelBookingHold = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  let cancelledBooking = null;

  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findOneAndUpdate(
        {
          _id: req.params.id,
          user: req.user._id,
          status: "HELD",
        },
        { $set: { status: "CANCELLED" } },
        { new: true, session }
      );

      if (!booking) {
        throw new AppError("Active seat hold not found or already finalized", 404);
      }

      await Event.updateOne(
        { _id: booking.event, "tiers._id": booking.tierId },
        { $inc: { "tiers.$.heldQuantity": -booking.quantity } },
        { session }
      );

      if (booking.promoId) {
        await PromoCode.updateOne(
          { _id: booking.promoId, usedCount: { $gt: 0 } },
          { $inc: { usedCount: -1 } },
          { session }
        );
      }

      cancelledBooking = booking;
    });
  } finally {
    await session.endSession();
  }

  res.status(200).json({
    success: true,
    message: "Seat hold released cleanly",
    data: { booking: cancelledBooking },
  });
});
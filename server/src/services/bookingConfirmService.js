import mongoose from "mongoose";
import { Booking } from "../models/Booking.js";
import { Event } from "../models/Event.js";
import { TicketPass } from "../models/TicketPass.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { generatePassCode, signQrToken } from "../utils/qrSecurity.js";
import { sendTicketConfirmationEmail } from "./emailService.js";
import { logActivity } from "./activityService.js";

export const confirmBookingAndMintPasses = async ({
  bookingId,
  razorpayOrderId = null,
  razorpayPaymentId = null,
}) => {
  const session = await mongoose.startSession();
  let confirmedBooking = null;
  let mintedPasses = [];
  let alreadyConfirmed = false;

  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findById(bookingId).session(session);
      if (!booking) {
        throw new AppError("Booking not found", 404);
      }

      // Idempotency guard: if webhook and frontend verify both fire, return existing passes cleanly
      if (booking.status === "CONFIRMED") {
        alreadyConfirmed = true;
        confirmedBooking = booking;
        mintedPasses = await TicketPass.find({ booking: booking._id }).session(
          session
        );
        return;
      }

      if (booking.status !== "HELD") {
        throw new AppError(
          `Cannot confirm booking because status is ${booking.status}`,
          409
        );
      }

      const user = await User.findById(booking.user).session(session);
      if (!user) throw new AppError("Attendee account not found", 404);

      const event = await Event.findById(booking.event).session(session);
      if (!event) throw new AppError("Event not found", 404);

      // Move seats atomically from heldQuantity -> soldQuantity
      const invUpdate = await Event.updateOne(
        {
          _id: booking.event,
          tiers: {
            $elemMatch: {
              _id: booking.tierId,
              heldQuantity: { $gte: booking.quantity },
            },
          },
        },
        {
          $inc: {
            "tiers.$.heldQuantity": -booking.quantity,
            "tiers.$.soldQuantity": booking.quantity,
          },
        },
        { session }
      );

      if (invUpdate.modifiedCount !== 1) {
        throw new AppError(
          "Held seat reservation could not be converted. Please contact support.",
          409
        );
      }

      booking.status = "CONFIRMED";
      if (razorpayOrderId) booking.razorpayOrderId = razorpayOrderId;
      if (razorpayPaymentId) booking.razorpayPaymentId = razorpayPaymentId;
      booking.paidAt = new Date();
      await booking.save({ session });

      // Mint individual HMAC-signed passes for each seat
      const passDocs = [];
      for (let i = 1; i <= booking.quantity; i++) {
        const passCode = generatePassCode();
        const qrToken = signQrToken({
          passCode,
          eventId: booking.event.toString(),
          bookingId: booking._id.toString(),
        });

        passDocs.push({
          passCode,
          booking: booking._id,
          event: booking.event,
          user: booking.user,
          tierId: booking.tierId,
          tierName: booking.tierName,
          seatNumber: i,
          attendeeName: user.name,
          attendeeEmail: user.email,
          qrToken,
          status: "VALID",
        });
      }

      mintedPasses = await TicketPass.insertMany(passDocs, { session });
      confirmedBooking = booking;
    });
  } finally {
    await session.endSession();
  }

  // Send real confirmation email with QR PNG attachments (outside DB transaction)
  if (!alreadyConfirmed && confirmedBooking && mintedPasses.length > 0) {
    const [user, event] = await Promise.all([
      User.findById(confirmedBooking.user),
      Event.findById(confirmedBooking.event),
    ]);

    if (user && event) {
      logActivity({
        userId: user._id,
        email: user.email,
        action: "BOOKING_CONFIRMED",
        meta: {
          bookingCode: confirmedBooking.bookingCode,
          eventTitle: event.title,
          quantity: confirmedBooking.quantity,
          totalAmount: confirmedBooking.totalAmount,
        },
      });

      sendTicketConfirmationEmail({
        to: user.email,
        name: user.name,
        booking: confirmedBooking,
        event,
        passes: mintedPasses,
      }).catch((err) =>
        console.error("[TicketEmail] Dispatch error:", err.message)
      );
    }
  }

  return { booking: confirmedBooking, passes: mintedPasses };
};
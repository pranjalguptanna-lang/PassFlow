import { z } from "zod";
import { Event } from "../models/Event.js";
import { PromoCode } from "../models/PromoCode.js";
import { AppError, asyncHandler } from "../utils/AppError.js";

const createPromoSchema = z.object({
  eventId: z.string().min(1, "Event ID is required"),
  code: z
    .string()
    .trim()
    .min(3, "Code must be at least 3 characters")
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, "Use only letters, numbers, hyphens, or underscores"),
  discountType: z.enum(["PERCENT", "FLAT"]),
  discountValue: z.coerce.number().min(1, "Discount value must be at least 1"),
  maxDiscount: z.coerce.number().min(0).nullable().optional().default(null),
  minOrderAmount: z.coerce.number().min(0).optional().default(0),
  maxUses: z.coerce.number().int().min(1).optional().default(100),
  expiresAt: z.coerce.date(),
});

const validatePromoSchema = z.object({
  eventId: z.string().min(1),
  tierId: z.string().min(1),
  quantity: z.coerce.number().int().min(1).max(20),
  code: z.string().trim().min(1, "Enter a promo code"),
});

export const calculateDiscount = (promo, subtotal) => {
  if (subtotal < (promo.minOrderAmount || 0)) {
    throw new AppError(
      `Minimum order of ₹${promo.minOrderAmount} required for this code`,
      400
    );
  }

  let discount = 0;
  if (promo.discountType === "PERCENT") {
    discount = Math.round((subtotal * promo.discountValue) / 100);
    if (promo.maxDiscount !== null && promo.maxDiscount !== undefined) {
      discount = Math.min(discount, promo.maxDiscount);
    }
  } else {
    discount = promo.discountValue;
  }

  return Math.min(subtotal, Math.max(0, discount));
};

export const createPromoCode = asyncHandler(async (req, res) => {
  const payload = createPromoSchema.parse(req.body);

  if (payload.discountType === "PERCENT" && payload.discountValue > 100) {
    throw new AppError("Percentage discount cannot exceed 100%", 400);
  }

  const event = await Event.findById(payload.eventId);
  if (!event) throw new AppError("Event not found", 404);

  const isOwner = event.organizer.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "ADMIN") {
    throw new AppError("You can only create promo codes for your own events", 403);
  }

  const promo = await PromoCode.create({
    event: event._id,
    organizer: req.user._id,
    code: payload.code.toUpperCase(),
    discountType: payload.discountType,
    discountValue: payload.discountValue,
    maxDiscount: payload.discountType === "PERCENT" ? payload.maxDiscount : null,
    minOrderAmount: payload.minOrderAmount,
    maxUses: payload.maxUses,
    expiresAt: payload.expiresAt,
  });

  res.status(201).json({
    success: true,
    message: `Promo code ${promo.code} created`,
    data: { promo },
  });
});

export const getEventPromos = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.eventId);
  if (!event) throw new AppError("Event not found", 404);

  const isOwner = event.organizer.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "ADMIN") {
    throw new AppError("Not authorized to view promo codes for this event", 403);
  }

  const promos = await PromoCode.find({ event: event._id }).sort({ createdAt: -1 });
  res.status(200).json({ success: true, data: { promos } });
});

export const togglePromoStatus = asyncHandler(async (req, res) => {
  const promo = await PromoCode.findById(req.params.id);
  if (!promo) throw new AppError("Promo code not found", 404);

  const isOwner = promo.organizer.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "ADMIN") {
    throw new AppError("Not authorized to modify this promo code", 403);
  }

  promo.isActive = !promo.isActive;
  await promo.save();

  res.status(200).json({
    success: true,
    message: `Promo ${promo.code} ${promo.isActive ? "activated" : "paused"}`,
    data: { promo },
  });
});

export const validatePromoCode = asyncHandler(async (req, res) => {
  const { eventId, tierId, quantity, code } = validatePromoSchema.parse(req.body);

  const event = await Event.findById(eventId);
  if (!event || event.status !== "PUBLISHED") {
    throw new AppError("Event not available", 404);
  }

  const tier = event.tiers.id(tierId);
  if (!tier) throw new AppError("Ticket tier not found", 404);

  const promo = await PromoCode.findOne({
    event: event._id,
    code: code.toUpperCase(),
  });

  if (!promo || !promo.isActive) {
    throw new AppError("Invalid or inactive promo code", 404);
  }
  if (promo.expiresAt <= new Date()) {
    throw new AppError("This promo code has expired", 400);
  }
  if (promo.usedCount >= promo.maxUses) {
    throw new AppError("This promo code has reached its usage limit", 400);
  }

  const subtotal = tier.price * quantity;
  const discountAmount = calculateDiscount(promo, subtotal);
  const totalAmount = Math.max(0, subtotal - discountAmount);

  res.status(200).json({
    success: true,
    message: `Code ${promo.code} applied!`,
    data: {
      code: promo.code,
      discountType: promo.discountType,
      discountValue: promo.discountValue,
      subtotal,
      discountAmount,
      totalAmount,
    },
  });
});
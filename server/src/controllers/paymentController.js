import crypto from "crypto";
import Razorpay from "razorpay";
import { z } from "zod";
import { Booking } from "../models/Booking.js";
import { AppError, asyncHandler } from "../utils/AppError.js";
import { confirmBookingAndMintPasses } from "../services/bookingConfirmService.js";

const hasRazorpayConfig = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const isDemoPaymentAllowed = () =>
  process.env.NODE_ENV !== "production" ||
  process.env.ALLOW_DEMO_PAYMENTS === "true";

const getRazorpayInstance = () =>
  new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

const createOrderSchema = z.object({
  bookingId: z.string().min(1, "Booking ID is required"),
});

const verifyPaymentSchema = z.object({
  bookingId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { bookingId } = createOrderSchema.parse(req.body);

  const booking = await Booking.findById(bookingId).populate("event", "title");
  if (!booking) throw new AppError("Booking not found", 404);

  if (booking.user.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to pay for this booking", 403);
  }

  if (booking.status === "CONFIRMED") {
    throw new AppError("This booking is already paid and confirmed", 400);
  }

  if (booking.status !== "HELD" || booking.holdExpiresAt <= new Date()) {
    throw new AppError(
      "Your 10-minute seat hold has expired. Please select seats again.",
      410
    );
  }

  // Case 1: Free pass (₹0 after promo or free tier) — confirm immediately
  if (booking.totalAmount === 0) {
    const result = await confirmBookingAndMintPasses({
      bookingId: booking._id,
      razorpayOrderId: "FREE_PASS",
      razorpayPaymentId: "FREE_PASS",
    });

    return res.status(200).json({
      success: true,
      data: {
        mode: "FREE_CONFIRMED",
        booking: result.booking,
        passesCount: result.passes.length,
      },
    });
  }

  const amountPaise = Math.round(booking.totalAmount * 100);

  // Case 2: Live/Test Razorpay keys configured
  if (hasRazorpayConfig()) {
    const razorpay = getRazorpayInstance();
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: booking.bookingCode,
      notes: {
        bookingId: booking._id.toString(),
        bookingCode: booking.bookingCode,
        eventTitle: booking.event?.title || "PassFlow Event",
      },
    });

    booking.razorpayOrderId = order.id;
    await booking.save();

    return res.status(200).json({
      success: true,
      data: {
        mode: "RAZORPAY",
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        bookingCode: booking.bookingCode,
        eventTitle: booking.event?.title || "PassFlow Event",
      },
    });
  }

  // Case 3: Local Dev / Live Demo Simulation (when Razorpay keys are not set yet)
  if (!isDemoPaymentAllowed()) {
    throw new AppError("Razorpay payment gateway is not configured", 500);
  }

  const devOrderId = `order_dev_${crypto.randomBytes(6).toString("hex")}`;
  booking.razorpayOrderId = devOrderId;
  await booking.save();

  return res.status(200).json({
    success: true,
    data: {
      mode: "DEV_SIMULATED",
      orderId: devOrderId,
      amount: amountPaise,
      currency: "INR",
      bookingCode: booking.bookingCode,
      eventTitle: booking.event?.title || "PassFlow Event",
    },
  });
});

export const verifyPayment = asyncHandler(async (req, res) => {
  const {
    bookingId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = verifyPaymentSchema.parse(req.body);

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError("Booking not found", 404);

  if (booking.user.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to verify this payment", 403);
  }

  if (booking.razorpayOrderId !== razorpay_order_id) {
    throw new AppError("Order ID mismatch", 400);
  }

  if (hasRazorpayConfig()) {
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const sigBuf = Buffer.from(razorpay_signature, "utf8");
    const expBuf = Buffer.from(expectedSignature, "utf8");

    if (
      sigBuf.length !== expBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expBuf)
    ) {
      throw new AppError("Payment signature verification failed", 400);
    }
  } else {
    if (
      !isDemoPaymentAllowed() ||
      razorpay_signature !== "DEV_SIMULATED_SIG"
    ) {
      throw new AppError("Invalid payment verification payload", 400);
    }
  }

  const result = await confirmBookingAndMintPasses({
    bookingId: booking._id,
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
  });

  res.status(200).json({
    success: true,
    message: "Payment verified! Your QR passes have been minted and emailed.",
    data: {
      booking: result.booking,
      passesCount: result.passes.length,
    },
  });
});

export const handleRazorpayWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res
        .status(400)
        .json({ success: false, message: "Webhook secret unset" });
    }

    const signature = req.headers["x-razorpay-signature"];
    if (!signature) {
      return res
        .status(400)
        .json({ success: false, message: "Missing signature" });
    }

    const rawBody = req.body; // Express raw Buffer
    const expectedSig = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(String(signature), "utf8");
    const expBuf = Buffer.from(expectedSig, "utf8");
    if (
      sigBuf.length !== expBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expBuf)
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid webhook signature" });
    }

    const payload = JSON.parse(rawBody.toString("utf8"));
    if (payload.event === "payment.captured") {
      const paymentEntity = payload.payload?.payment?.entity;
      const orderId = paymentEntity?.order_id;
      const paymentId = paymentEntity?.id;

      if (orderId) {
        const booking = await Booking.findOne({ razorpayOrderId: orderId });
        if (booking) {
          await confirmBookingAndMintPasses({
            bookingId: booking._id,
            razorpayOrderId: orderId,
            razorpayPaymentId: paymentId,
          });
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error("[Razorpay Webhook] Error:", err.message);
    return res.status(500).json({ received: false });
  }
};
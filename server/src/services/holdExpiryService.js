import mongoose from "mongoose";
import { Booking } from "../models/Booking.js";
import { Event } from "../models/Event.js";
import { PromoCode } from "../models/PromoCode.js";

let isSweeping = false;

export const releaseExpiredHolds = async () => {
  if (isSweeping || mongoose.connection.readyState !== 1) return 0;
  isSweeping = true;

  let releasedCount = 0;

  try {
    const expiredBookings = await Booking.find({
      status: "HELD",
      holdExpiresAt: { $lte: new Date() },
    })
      .select("_id event tierId quantity promoId")
      .limit(50);

    for (const item of expiredBookings) {
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          // Guarded flip: ensures a concurrent payment confirmation cannot race with expiry
          const updated = await Booking.findOneAndUpdate(
            {
              _id: item._id,
              status: "HELD",
              holdExpiresAt: { $lte: new Date() },
            },
            { $set: { status: "EXPIRED" } },
            { new: true, session }
          );

          if (!updated) return;

          await Event.updateOne(
            { _id: updated.event, "tiers._id": updated.tierId },
            { $inc: { "tiers.$.heldQuantity": -updated.quantity } },
            { session }
          );

          if (updated.promoId) {
            await PromoCode.updateOne(
              { _id: updated.promoId, usedCount: { $gt: 0 } },
              { $inc: { usedCount: -1 } },
              { session }
            );
          }

          releasedCount += 1;
        });
      } catch (err) {
        console.error(`[HoldSweeper] Failed releasing booking ${item._id}:`, err.message);
      } finally {
        await session.endSession();
      }
    }

    if (releasedCount > 0) {
      console.log(`[HoldSweeper] Released ${releasedCount} expired seat hold(s).`);
    }
  } finally {
    isSweeping = false;
  }

  return releasedCount;
};

export const startHoldExpirySweeper = (intervalMs = 30_000) => {
  // Run once shortly after boot, then every 30s
  setTimeout(() => {
    releaseExpiredHolds().catch((err) =>
      console.error("[HoldSweeper] Startup sweep error:", err.message)
    );
  }, 5_000);

  return setInterval(() => {
    releaseExpiredHolds().catch((err) =>
      console.error("[HoldSweeper] Interval sweep error:", err.message)
    );
  }, intervalMs);
};
import { z } from "zod";
import { Event } from "../models/Event.js";
import { TicketPass } from "../models/TicketPass.js";
import { AppError, asyncHandler } from "../utils/AppError.js";
import { verifyQrToken } from "../utils/qrSecurity.js";
import { logActivity } from "../services/activityService.js";

const scanSchema = z
  .object({
    eventId: z.string().min(1, "Event ID is required"),
    qrToken: z.string().trim().optional().default(""),
    passCode: z.string().trim().optional().default(""),
  })
  .refine((data) => Boolean(data.qrToken || data.passCode), {
    message: "Provide either a scanned QR token or a pass code",
  });

const ensureEventAccess = async (eventId, user) => {
  const event = await Event.findById(eventId);
  if (!event) throw new AppError("Event not found", 404);

  const isOwner = event.organizer.toString() === user._id.toString();
  if (!isOwner && user.role !== "ADMIN") {
    throw new AppError(
      "Only this event's organizer can run gate check-in",
      403
    );
  }
  return event;
};

export const scanTicketPass = asyncHandler(async (req, res) => {
  const { eventId, qrToken, passCode } = scanSchema.parse(req.body);
  const event = await ensureEventAccess(eventId, req.user);

  let pass = null;

  if (qrToken) {
    // 1. Constant-time HMAC-SHA256 signature verification
    const verification = verifyQrToken(qrToken);
    if (!verification.valid) {
      return res.status(400).json({
        success: false,
        verdict: "INVALID_SIGNATURE",
        message: "Tampered or invalid QR signature. Entry denied.",
      });
    }

    // 2. Ensure ticket belongs to the currently selected gate event
    if (verification.eventId !== event._id.toString()) {
      return res.status(400).json({
        success: false,
        verdict: "WRONG_EVENT",
        message: "This QR pass belongs to a different event.",
      });
    }

    pass = await TicketPass.findOne({
      qrToken: qrToken.trim(),
      event: event._id,
    }).populate("checkedInBy", "name");
  } else {
    // Manual fallback by passCode (e.g., PF-2026-12C1AB)
    pass = await TicketPass.findOne({
      passCode: passCode.toUpperCase(),
      event: event._id,
    }).populate("checkedInBy", "name");
  }

  if (!pass) {
    return res.status(404).json({
      success: false,
      verdict: "NOT_FOUND",
      message: "No matching pass found for this event.",
    });
  }

  // 3. Atomic duplicate-entry guard: ONLY flips VALID -> CHECKED_IN once
  const admittedPass = await TicketPass.findOneAndUpdate(
    { _id: pass._id, status: "VALID" },
    {
      $set: {
        status: "CHECKED_IN",
        checkedInAt: new Date(),
        checkedInBy: req.user._id,
      },
    },
    { new: true }
  ).populate("checkedInBy", "name");

  if (admittedPass) {
    logActivity({
      userId: req.user._id,
      email: req.user.email,
      action: "PASS_CHECKED_IN",
      meta: {
        passCode: admittedPass.passCode,
        eventTitle: event.title,
        attendeeName: admittedPass.attendeeName,
        tierName: admittedPass.tierName,
      },
      req,
    });

    return res.status(200).json({
      success: true,
      verdict: "ADMITTED",
      message: `Welcome ${admittedPass.attendeeName}! Checked in cleanly.`,
      data: { pass: admittedPass },
    });
  }

  // Re-read current state to return exact rejection reason
  const latestPass = await TicketPass.findById(pass._id).populate(
    "checkedInBy",
    "name"
  );

  if (latestPass?.status === "CHECKED_IN") {
    return res.status(409).json({
      success: false,
      verdict: "ALREADY_CHECKED_IN",
      message: "Duplicate scan! This pass was already checked in.",
      data: { pass: latestPass },
    });
  }

  return res.status(400).json({
    success: false,
    verdict: "REVOKED",
    message: `Entry denied — pass status is ${latestPass?.status || "INVALID"}.`,
    data: { pass: latestPass },
  });
});

export const getEventCheckinSummary = asyncHandler(async (req, res) => {
  const event = await ensureEventAccess(req.params.eventId, req.user);

  const passes = await TicketPass.find({ event: event._id })
    .populate("checkedInBy", "name")
    .populate("booking", "bookingCode totalAmount promoCode paidAt")
    .sort({ checkedInAt: -1, createdAt: -1 });

  const activePasses = passes.filter(
    (p) => p.status === "VALID" || p.status === "CHECKED_IN"
  );
  const checkedInPasses = passes.filter((p) => p.status === "CHECKED_IN");

  const totalIssued = activePasses.length;
  const checkedInCount = checkedInPasses.length;
  const pendingCount = Math.max(0, totalIssued - checkedInCount);
  const checkInRate =
    totalIssued > 0 ? Math.round((checkedInCount / totalIssued) * 100) : 0;

  const tierBreakdown = event.tiers.map((tier) => {
    const tierPasses = activePasses.filter(
      (p) => p.tierId.toString() === tier._id.toString()
    );
    const tierCheckedIn = tierPasses.filter(
      (p) => p.status === "CHECKED_IN"
    ).length;

    return {
      tierId: tier._id,
      name: tier.name,
      price: tier.price,
      totalQuantity: tier.totalQuantity,
      soldQuantity: tier.soldQuantity,
      heldQuantity: tier.heldQuantity,
      issuedCount: tierPasses.length,
      checkedInCount: tierCheckedIn,
    };
  });

  const recentScans = checkedInPasses.slice(0, 12);

  res.status(200).json({
    success: true,
    data: {
      event: {
        _id: event._id,
        title: event.title,
        slug: event.slug,
        startDate: event.startDate,
        venue: event.venue,
        status: event.status,
      },
      metrics: {
        totalIssued,
        checkedInCount,
        pendingCount,
        checkInRate,
      },
      tierBreakdown,
      recentScans,
      passes,
    },
  });
});
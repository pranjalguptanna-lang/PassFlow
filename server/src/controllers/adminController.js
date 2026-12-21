import { z } from "zod";
import { User } from "../models/User.js";
import { Event } from "../models/Event.js";
import { Booking } from "../models/Booking.js";
import { TicketPass } from "../models/TicketPass.js";
import { PromoCode } from "../models/PromoCode.js";
import { ActivityLog } from "../models/ActivityLog.js";
import { AppError, asyncHandler } from "../utils/AppError.js";
import { logActivity } from "../services/activityService.js";

const LOGIN_ACTIONS = ["LOGIN", "GOOGLE_LOGIN", "EMAIL_VERIFIED"];

const buildDailySeries = (rows, days = 14) => {
  const map = new Map(rows.map((r) => [r._id, r.count]));
  const series = [];
  const now = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setUTCHours(0, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    series.push({ date: key, label, count: map.get(key) || 0 });
  }
  return series;
};

export const getAdminOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const last14d = new Date(now);
  last14d.setUTCHours(0, 0, 0, 0);
  last14d.setUTCDate(last14d.getUTCDate() - 13);

  const [
    totalUsers,
    verifiedUsers,
    attendees,
    organizers,
    admins,
    newUsersLast7d,
    activeUsersLast7d,
    loginSumAgg,
    authProvidersAgg,
    totalLoginsFromLog,
    loginsLast24h,
    loginsLast7d,
    failedLoginsLast24h,
    totalEvents,
    publishedEvents,
    draftEvents,
    cancelledEvents,
    eventsCapacityAgg,
    eventsByCategory,
    bookingStatsAgg,
    bookingRevenueAgg,
    totalPasses,
    checkedInPasses,
    validPasses,
    promoStatsAgg,
    dailyLoginsRaw,
    dailySignupsRaw,
    dailyBookingsRaw,
    topEventsRaw,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ isVerified: true }),
    User.countDocuments({ role: "ATTENDEE" }),
    User.countDocuments({ role: "ORGANIZER" }),
    User.countDocuments({ role: "ADMIN" }),
    User.countDocuments({ createdAt: { $gte: last7d } }),
    User.countDocuments({ lastLoginAt: { $gte: last7d } }),
    User.aggregate([
      { $group: { _id: null, total: { $sum: { $ifNull: ["$loginCount", 0] } } } },
    ]),
    User.aggregate([{ $group: { _id: "$authProvider", count: { $sum: 1 } } }]),
    ActivityLog.countDocuments({ action: { $in: LOGIN_ACTIONS } }),
    ActivityLog.countDocuments({
      action: { $in: LOGIN_ACTIONS },
      createdAt: { $gte: last24h },
    }),
    ActivityLog.countDocuments({
      action: { $in: LOGIN_ACTIONS },
      createdAt: { $gte: last7d },
    }),
    ActivityLog.countDocuments({
      action: "LOGIN_FAILED",
      createdAt: { $gte: last24h },
    }),
    Event.countDocuments(),
    Event.countDocuments({ status: "PUBLISHED" }),
    Event.countDocuments({ status: "DRAFT" }),
    Event.countDocuments({ status: "CANCELLED" }),
    Event.aggregate([
      { $unwind: "$tiers" },
      {
        $group: {
          _id: null,
          totalCapacity: { $sum: "$tiers.totalQuantity" },
          totalSold: { $sum: "$tiers.soldQuantity" },
          totalHeld: { $sum: "$tiers.heldQuantity" },
        },
      },
    ]),
    Event.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { status: "CONFIRMED" } },
      {
        $group: {
          _id: null,
          grossRevenue: { $sum: "$totalAmount" },
          totalDiscountGiven: { $sum: "$discountAmount" },
          confirmedTickets: { $sum: "$quantity" },
        },
      },
    ]),
    TicketPass.countDocuments(),
    TicketPass.countDocuments({ status: "CHECKED_IN" }),
    TicketPass.countDocuments({ status: "VALID" }),
    PromoCode.aggregate([
      {
        $group: {
          _id: null,
          totalPromos: { $sum: 1 },
          activePromos: {
            $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] },
          },
          totalPromoRedemptions: { $sum: "$usedCount" },
        },
      },
    ]),
    ActivityLog.aggregate([
      {
        $match: {
          action: { $in: LOGIN_ACTIONS },
          createdAt: { $gte: last14d },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    User.aggregate([
      { $match: { createdAt: { $gte: last14d } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { status: "CONFIRMED", createdAt: { $gte: last14d } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { status: "CONFIRMED" } },
      {
        $group: {
          _id: "$event",
          revenue: { $sum: "$totalAmount" },
          ticketsSold: { $sum: "$quantity" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { revenue: -1, ticketsSold: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "events",
          localField: "_id",
          foreignField: "_id",
          as: "event",
        },
      },
      { $unwind: "$event" },
      {
        $project: {
          _id: 1,
          title: "$event.title",
          slug: "$event.slug",
          category: "$event.category",
          city: "$event.venue.city",
          revenue: 1,
          ticketsSold: 1,
          orders: 1,
        },
      },
    ]),
  ]);

  const bookingMap = bookingStatsAgg.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});
  const totalBookings = Object.values(bookingMap).reduce((s, n) => s + n, 0);
  const confirmedBookings = bookingMap.CONFIRMED || 0;
  const heldBookings = bookingMap.HELD || 0;
  const expiredBookings = bookingMap.EXPIRED || 0;
  const cancelledBookings = bookingMap.CANCELLED || 0;

  const activePasses = validPasses + checkedInPasses;
  const checkInRate =
    activePasses > 0 ? Math.round((checkedInPasses / activePasses) * 100) : 0;
  const conversionRate =
    totalBookings > 0
      ? Math.round((confirmedBookings / totalBookings) * 100)
      : 0;

  const totalLogins = Math.max(loginSumAgg[0]?.total || 0, totalLoginsFromLog);

  res.status(200).json({
    success: true,
    data: {
      generatedAt: now.toISOString(),
      users: {
        totalUsers,
        verifiedUsers,
        unverifiedUsers: Math.max(0, totalUsers - verifiedUsers),
        attendees,
        organizers,
        admins,
        newUsersLast7d,
        activeUsersLast7d,
        authProviders: authProvidersAgg.map((p) => ({
          provider: p._id || "local",
          count: p.count,
        })),
      },
      logins: {
        totalLogins,
        loginsLast24h,
        loginsLast7d,
        failedLoginsLast24h,
      },
      events: {
        totalEvents,
        publishedEvents,
        draftEvents,
        cancelledEvents,
        totalCapacity: eventsCapacityAgg[0]?.totalCapacity || 0,
        totalSold: eventsCapacityAgg[0]?.totalSold || 0,
        totalHeld: eventsCapacityAgg[0]?.totalHeld || 0,
        byCategory: eventsByCategory.map((c) => ({
          category: c._id,
          count: c.count,
        })),
        topEvents: topEventsRaw,
      },
      bookings: {
        totalBookings,
        confirmedBookings,
        heldBookings,
        expiredBookings,
        cancelledBookings,
        grossRevenue: bookingRevenueAgg[0]?.grossRevenue || 0,
        totalDiscountGiven: bookingRevenueAgg[0]?.totalDiscountGiven || 0,
        confirmedTickets: bookingRevenueAgg[0]?.confirmedTickets || 0,
        conversionRate,
      },
      passes: {
        totalPasses,
        checkedInPasses,
        validPasses,
        checkInRate,
      },
      promos: {
        totalPromos: promoStatsAgg[0]?.totalPromos || 0,
        activePromos: promoStatsAgg[0]?.activePromos || 0,
        totalPromoRedemptions: promoStatsAgg[0]?.totalPromoRedemptions || 0,
      },
      trends: {
        dailyLogins: buildDailySeries(dailyLoginsRaw, 14),
        dailySignups: buildDailySeries(dailySignupsRaw, 14),
        dailyBookings: buildDailySeries(dailyBookingsRaw, 14),
      },
    },
  });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const { search = "", role = "ALL", limit = 60 } = req.query;
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 60));

  const filter = {};
  if (role && role !== "ALL" && ["ATTENDEE", "ORGANIZER", "ADMIN"].includes(role)) {
    filter.role = role;
  }
  if (search.trim()) {
    const regex = { $regex: search.trim(), $options: "i" };
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter)
    .select(
      "name email role authProvider isVerified loginCount lastLoginAt createdAt avatar"
    )
    .sort({ lastLoginAt: -1, createdAt: -1 })
    .limit(safeLimit);

  res.status(200).json({
    success: true,
    count: users.length,
    data: { users },
  });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = z
    .object({ role: z.enum(["ATTENDEE", "ORGANIZER", "ADMIN"]) })
    .parse(req.body);

  const targetUser = await User.findById(req.params.userId);
  if (!targetUser) {
    throw new AppError("User not found", 404);
  }

  if (
    targetUser._id.toString() === req.user._id.toString() &&
    role !== "ADMIN"
  ) {
    throw new AppError("You cannot remove ADMIN role from your own account", 400);
  }

  const previousRole = targetUser.role;
  targetUser.role = role;
  await targetUser.save();

  logActivity({
    userId: req.user._id,
    email: req.user.email,
    action: "ROLE_UPDATED",
    meta: {
      targetEmail: targetUser.email,
      from: previousRole,
      to: role,
    },
    req,
  });

  res.status(200).json({
    success: true,
    message: `Updated ${targetUser.email} to ${role}`,
    data: { user: targetUser.toPublicJSON() },
  });
});

export const getAdminActivity = asyncHandler(async (req, res) => {
  const { action = "ALL", limit = 60 } = req.query;
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 60));

  const filter = {};
  if (action && action !== "ALL") {
    filter.action = action;
  }

  const logs = await ActivityLog.find(filter)
    .populate("user", "name email role")
    .sort({ createdAt: -1 })
    .limit(safeLimit);

  res.status(200).json({
    success: true,
    count: logs.length,
    data: { logs },
  });
});

export const getAdminEvents = asyncHandler(async (req, res) => {
  const { limit = 60 } = req.query;
  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 60));

  const [events, revenueAgg] = await Promise.all([
    Event.find()
      .populate("organizer", "name email")
      .sort({ createdAt: -1 })
      .limit(safeLimit),
    Booking.aggregate([
      { $match: { status: "CONFIRMED" } },
      {
        $group: {
          _id: "$event",
          grossRevenue: { $sum: "$totalAmount" },
          confirmedOrders: { $sum: 1 },
        },
      },
    ]),
  ]);

  const revMap = new Map(
    revenueAgg.map((r) => [
      r._id.toString(),
      { grossRevenue: r.grossRevenue, confirmedOrders: r.confirmedOrders },
    ])
  );

  const enriched = events.map((ev) => {
    const rev = revMap.get(ev._id.toString()) || {
      grossRevenue: 0,
      confirmedOrders: 0,
    };
    return {
      ...ev.toJSON(),
      grossRevenue: rev.grossRevenue,
      confirmedOrders: rev.confirmedOrders,
    };
  });

  res.status(200).json({
    success: true,
    count: enriched.length,
    data: { events: enriched },
  });
});

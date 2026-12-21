import crypto from "crypto";
import { z } from "zod";
import { Event } from "../models/Event.js";
import { AppError, asyncHandler } from "../utils/AppError.js";
import { logActivity } from "../services/activityService.js";

const tierInputSchema = z.object({
  name: z.string().trim().min(2, "Tier name is required").max(60),
  description: z.string().trim().max(200).optional().default(""),
  price: z.coerce.number().min(0, "Price cannot be negative"),
  totalQuantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  maxPerOrder: z.coerce.number().int().min(1).max(20).optional().default(5),
});

const createEventSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(120),
  description: z.string().trim().min(10, "Add a brief event description").max(4000),
  category: z
    .enum(["Tech", "Music", "Workshop", "Conference", "Sports", "Comedy", "Other"])
    .default("Tech"),
  bannerUrl: z.string().trim().url("Banner must be a valid URL").or(z.literal("")).optional().default(""),
  venue: z.object({
    name: z.string().trim().min(2, "Venue name is required").max(120),
    address: z.string().trim().min(4, "Venue address is required").max(250),
    city: z.string().trim().min(2, "City is required").max(80),
  }),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional().default("PUBLISHED"),
  tiers: z.array(tierInputSchema).min(1, "Add at least one ticket tier"),
});

const updateEventSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(10).max(4000).optional(),
  category: z
    .enum(["Tech", "Music", "Workshop", "Conference", "Sports", "Comedy", "Other"])
    .optional(),
  bannerUrl: z.string().trim().url().or(z.literal("")).optional(),
  venue: z
    .object({
      name: z.string().trim().min(2).max(120),
      address: z.string().trim().min(4).max(250),
      city: z.string().trim().min(2).max(80),
    })
    .optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "CANCELLED"]).optional(),
});

const buildUniqueSlug = (title) => {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  const suffix = crypto.randomBytes(3).toString("hex");
  return `${base || "event"}-${suffix}`;
};

export const createEvent = asyncHandler(async (req, res) => {
  const payload = createEventSchema.parse(req.body);

  if (payload.endDate <= payload.startDate) {
    throw new AppError("End date must be after start date", 400);
  }

  const event = await Event.create({
    ...payload,
    organizer: req.user._id,
    slug: buildUniqueSlug(payload.title),
  });

  logActivity({
    userId: req.user._id,
    email: req.user.email,
    action: "EVENT_CREATED",
    meta: { eventId: event._id, title: event.title, category: event.category },
    req,
  });

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: { event },
  });
});

export const listPublishedEvents = asyncHandler(async (req, res) => {
  const { search = "", city = "", category = "", sort = "soonest" } = req.query;

  const filter = { status: "PUBLISHED" };

  if (category && category !== "All") {
    filter.category = category;
  }

  if (city.trim()) {
    filter["venue.city"] = { $regex: city.trim(), $options: "i" };
  }

  if (search.trim()) {
    const regex = { $regex: search.trim(), $options: "i" };
    filter.$or = [
      { title: regex },
      { description: regex },
      { "venue.name": regex },
      { "venue.city": regex },
    ];
  }

  const sortMap = {
    soonest: { startDate: 1 },
    newest: { createdAt: -1 },
  };

  const events = await Event.find(filter)
    .populate("organizer", "name avatar")
    .sort(sortMap[sort] || sortMap.soonest)
    .limit(50);

  res.status(200).json({
    success: true,
    count: events.length,
    data: { events },
  });
});

export const getEventBySlug = asyncHandler(async (req, res) => {
  const event = await Event.findOne({ slug: req.params.slug }).populate(
    "organizer",
    "name email avatar"
  );

  if (!event) {
    throw new AppError("Event not found", 404);
  }

  res.status(200).json({
    success: true,
    data: { event },
  });
});

export const getOrganizerEvents = asyncHandler(async (req, res) => {
  const events = await Event.find({ organizer: req.user._id }).sort({
    createdAt: -1,
  });

  const stats = events.reduce(
    (acc, ev) => {
      acc.totalEvents += 1;
      if (ev.status === "PUBLISHED") acc.publishedEvents += 1;
      for (const tier of ev.tiers) {
        acc.totalCapacity += tier.totalQuantity;
        acc.totalSold += tier.soldQuantity;
        acc.grossRevenue += tier.soldQuantity * tier.price;
      }
      return acc;
    },
    {
      totalEvents: 0,
      publishedEvents: 0,
      totalCapacity: 0,
      totalSold: 0,
      grossRevenue: 0,
    }
  );

  res.status(200).json({
    success: true,
    data: { events, stats },
  });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const payload = updateEventSchema.parse(req.body);
  const event = await Event.findById(req.params.id);

  if (!event) throw new AppError("Event not found", 404);

  const isOwner = event.organizer.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "ADMIN") {
    throw new AppError("You can only edit your own events", 403);
  }

  const nextStart = payload.startDate || event.startDate;
  const nextEnd = payload.endDate || event.endDate;
  if (nextEnd <= nextStart) {
    throw new AppError("End date must be after start date", 400);
  }

  Object.assign(event, payload);
  await event.save();

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: { event },
  });
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError("Event not found", 404);

  const isOwner = event.organizer.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "ADMIN") {
    throw new AppError("You can only delete your own events", 403);
  }

  const hasActivity = event.tiers.some(
    (t) => t.soldQuantity > 0 || t.heldQuantity > 0
  );
  if (hasActivity) {
    throw new AppError(
      "Cannot delete an event with sold or held tickets. Mark it as CANCELLED instead.",
      400
    );
  }

  await event.deleteOne();
  res.status(200).json({
    success: true,
    message: "Event deleted",
  });
});
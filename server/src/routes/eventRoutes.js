import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  getEventBySlug,
  getOrganizerEvents,
  listPublishedEvents,
  updateEvent,
} from "../controllers/eventController.js";
import {
  authorizeRoles,
  protect,
  requireVerified,
} from "../middlewares/authMiddleware.js";

const router = Router();

// Public discovery
router.get("/", listPublishedEvents);

// Organizer studio (must come BEFORE /:slug)
router.get(
  "/organizer/me",
  protect,
  authorizeRoles("ORGANIZER", "ADMIN"),
  getOrganizerEvents
);

router.get("/:slug", getEventBySlug);

// Protected Organizer mutations
router.post(
  "/",
  protect,
  requireVerified,
  authorizeRoles("ORGANIZER", "ADMIN"),
  createEvent
);

router.patch(
  "/:id",
  protect,
  requireVerified,
  authorizeRoles("ORGANIZER", "ADMIN"),
  updateEvent
);

router.delete(
  "/:id",
  protect,
  requireVerified,
  authorizeRoles("ORGANIZER", "ADMIN"),
  deleteEvent
);

export default router;
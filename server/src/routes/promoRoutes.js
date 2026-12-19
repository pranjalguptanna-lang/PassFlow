import { Router } from "express";
import {
  createPromoCode,
  getEventPromos,
  togglePromoStatus,
  validatePromoCode,
} from "../controllers/promoController.js";
import {
  authorizeRoles,
  protect,
  requireVerified,
} from "../middlewares/authMiddleware.js";

const router = Router();

// Attendee promo validation preview
router.post("/validate", protect, requireVerified, validatePromoCode);

// Organizer promo CRUD
router.post(
  "/",
  protect,
  requireVerified,
  authorizeRoles("ORGANIZER", "ADMIN"),
  createPromoCode
);

router.get(
  "/event/:eventId",
  protect,
  authorizeRoles("ORGANIZER", "ADMIN"),
  getEventPromos
);

router.patch(
  "/:id/toggle",
  protect,
  requireVerified,
  authorizeRoles("ORGANIZER", "ADMIN"),
  togglePromoStatus
);

export default router;
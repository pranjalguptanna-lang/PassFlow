import { Router } from "express";
import {
  cancelBookingHold,
  createBookingHold,
  getBookingById,
  getMyBookings,
} from "../controllers/bookingController.js";
import { protect, requireVerified } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/hold", protect, requireVerified, createBookingHold);
router.get("/me", protect, getMyBookings);
router.get("/:id", protect, getBookingById);
router.post("/:id/cancel", protect, cancelBookingHold);

export default router;
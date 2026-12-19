import { Router } from "express";
import {
  getMyPasses,
  getPassesByBooking,
} from "../controllers/passController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/me", protect, getMyPasses);
router.get("/booking/:bookingId", protect, getPassesByBooking);

export default router;
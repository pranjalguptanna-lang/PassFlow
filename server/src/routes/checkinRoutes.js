import { Router } from "express";
import {
  getEventCheckinSummary,
  scanTicketPass,
} from "../controllers/checkinController.js";
import {
  authorizeRoles,
  protect,
  requireVerified,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.post(
  "/scan",
  protect,
  requireVerified,
  authorizeRoles("ORGANIZER", "ADMIN"),
  scanTicketPass
);

router.get(
  "/event/:eventId/summary",
  protect,
  authorizeRoles("ORGANIZER", "ADMIN"),
  getEventCheckinSummary
);

export default router;
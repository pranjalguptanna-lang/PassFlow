import { Router } from "express";
import {
  getAdminActivity,
  getAdminEvents,
  getAdminOverview,
  getAdminUsers,
  updateUserRole,
} from "../controllers/adminController.js";
import {
  authorizeRoles,
  protect,
  requireVerified,
} from "../middlewares/authMiddleware.js";

const router = Router();

// Every admin route requires a verified ADMIN session
router.use(protect, requireVerified, authorizeRoles("ADMIN"));

router.get("/overview", getAdminOverview);
router.get("/users", getAdminUsers);
router.patch("/users/:userId/role", updateUserRole);
router.get("/activity", getAdminActivity);
router.get("/events", getAdminEvents);

export default router;

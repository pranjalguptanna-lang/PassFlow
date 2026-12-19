import { Router } from "express";
import {
  createPaymentOrder,
  verifyPayment,
} from "../controllers/paymentController.js";
import { protect, requireVerified } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/create-order", protect, requireVerified, createPaymentOrder);
router.post("/verify", protect, requireVerified, verifyPayment);

export default router;
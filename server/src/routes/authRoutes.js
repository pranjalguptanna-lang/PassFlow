import { Router } from "express";
import {
  forgotPassword,
  getMe,
  googleAuth,
  login,
  logout,
  refreshSession,
  register,
  resendOtp,
  resetPassword,
  selectRole,
  verifyEmailOtp,
} from "../controllers/authController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/verify-otp", verifyEmailOtp);
router.post("/resend-otp", resendOtp);
router.post("/login", login);
router.post("/google", googleAuth);
router.post("/refresh", refreshSession);
router.post("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

router.get("/me", protect, getMe);
router.patch("/select-role", protect, selectRole);

export default router;
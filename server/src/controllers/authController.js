import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
import { User } from "../models/User.js";
import { AppError, asyncHandler } from "../utils/AppError.js";
import {
  generateOtp,
  generateRandomToken,
  hashToken,
  refreshCookieOptions,
  signAccessToken,
  signRefreshToken,
} from "../utils/tokens.js";
import {
  sendPasswordResetEmail,
  sendVerificationOtpEmail,
  sendWelcomeEmail,
} from "../services/emailService.js";
import { logActivity } from "../services/activityService.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["ATTENDEE", "ORGANIZER"]).default("ATTENDEE"),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1, "Password is required"),
});

const verifyOtpSchema = z.object({
  email: z.string().trim().email(),
  otp: z.string().trim().length(6, "OTP must be 6 digits"),
});

const emailOnlySchema = z.object({
  email: z.string().trim().email(),
});

const resetPasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const issueSession = async (user, res) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  res.cookie("refreshToken", refreshToken, refreshCookieOptions);
  return { accessToken, user: user.toPublicJSON() };
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = registerSchema.parse(req.body);
  const normalizedEmail = email.toLowerCase();

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing && existing.isVerified) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const otp = generateOtp();
  const now = new Date();
  const otpExpiresAt = new Date(now.getTime() + 10 * 60 * 1000);

  let user;
  if (existing && !existing.isVerified) {
    existing.name = name;
    existing.passwordHash = passwordHash;
    existing.role = role;
    existing.otpHash = hashToken(otp);
    existing.otpExpiresAt = otpExpiresAt;
    existing.otpLastSentAt = now;
    user = await existing.save();
  } else {
    user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role,
      authProvider: "local",
      isVerified: false,
      otpHash: hashToken(otp),
      otpExpiresAt,
      otpLastSentAt: now,
    });
  }

  sendVerificationOtpEmail({ to: user.email, name: user.name, otp });
  logActivity({
    userId: user._id,
    email: user.email,
    action: "REGISTER",
    meta: { role: user.role },
    req,
  });

  res.status(201).json({
    success: true,
    message: "Account created. A 6-digit verification OTP has been sent to your email.",
    data: { email: user.email },
  });
});

export const verifyEmailOtp = asyncHandler(async (req, res) => {
  const { email, otp } = verifyOtpSchema.parse(req.body);

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+otpHash +otpExpiresAt"
  );
  if (!user) throw new AppError("Account not found", 404);
  if (user.isVerified) throw new AppError("Email is already verified", 400);

  if (!user.otpHash || !user.otpExpiresAt || user.otpExpiresAt < new Date()) {
    throw new AppError("OTP has expired. Please request a new code.", 400);
  }

  if (hashToken(otp) !== user.otpHash) {
    throw new AppError("Invalid verification code", 400);
  }

  user.isVerified = true;
  user.otpHash = undefined;
  user.otpExpiresAt = undefined;
  user.loginCount = (user.loginCount || 0) + 1;
  user.lastLoginAt = new Date();

  const session = await issueSession(user, res);
  sendWelcomeEmail({ to: user.email, name: user.name, role: user.role });
  logActivity({
    userId: user._id,
    email: user.email,
    action: "EMAIL_VERIFIED",
    meta: { role: user.role },
    req,
  });

  res.status(200).json({
    success: true,
    message: "Email verified successfully",
    data: session,
  });
});

export const resendOtp = asyncHandler(async (req, res) => {
  const { email } = emailOnlySchema.parse(req.body);
  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+otpLastSentAt"
  );

  if (!user) throw new AppError("Account not found", 404);
  if (user.isVerified) throw new AppError("Email is already verified", 400);

  const now = new Date();
  if (user.otpLastSentAt && now - user.otpLastSentAt < 60 * 1000) {
    const waitSeconds = Math.ceil((60 * 1000 - (now - user.otpLastSentAt)) / 1000);
    throw new AppError(`Please wait ${waitSeconds}s before requesting another OTP`, 429);
  }

  const otp = generateOtp();
  user.otpHash = hashToken(otp);
  user.otpExpiresAt = new Date(now.getTime() + 10 * 60 * 1000);
  user.otpLastSentAt = now;
  await user.save();

  sendVerificationOtpEmail({ to: user.email, name: user.name, otp });

  res.status(200).json({
    success: true,
    message: "A fresh 6-digit OTP has been sent to your email.",
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    "+passwordHash"
  );
  if (!user || !user.passwordHash) {
    logActivity({
      email: email.toLowerCase(),
      action: "LOGIN_FAILED",
      meta: { reason: "account_not_found" },
      req,
    });
    throw new AppError("Invalid email or password", 401);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    logActivity({
      userId: user._id,
      email: user.email,
      action: "LOGIN_FAILED",
      meta: { reason: "invalid_password" },
      req,
    });
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.isVerified) {
    throw new AppError("Please verify your email first", 403, {
      requiresVerification: true,
      email: user.email,
    });
  }

  user.loginCount = (user.loginCount || 0) + 1;
  user.lastLoginAt = new Date();
  const session = await issueSession(user, res);
  logActivity({
    userId: user._id,
    email: user.email,
    action: "LOGIN",
    meta: { role: user.role, provider: "local" },
    req,
  });
  res.status(200).json({ success: true, data: session });
});

export const googleAuth = asyncHandler(async (req, res) => {
  const { idToken } = z.object({ idToken: z.string().min(1) }).parse(req.body);

  if (!process.env.GOOGLE_CLIENT_ID) {
    throw new AppError("Google OAuth is not configured on the server yet", 500);
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch {
    throw new AppError("Invalid Google authentication token", 401);
  }

  if (!payload?.email || !payload.email_verified) {
    throw new AppError("Google account email is not verified", 400);
  }

  const email = payload.email.toLowerCase();
  let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] });
  let isNewUser = false;

  if (!user) {
    isNewUser = true;
    user = await User.create({
      name: payload.name || email.split("@")[0],
      email,
      googleId: payload.sub,
      avatar: payload.picture || "",
      authProvider: "google",
      isVerified: true,
      role: "ATTENDEE",
      needsRoleSelection: true,
    });
  } else {
    if (!user.googleId) {
      user.googleId = payload.sub;
      user.authProvider = user.authProvider === "local" ? "both" : "google";
    }
    if (!user.avatar && payload.picture) user.avatar = payload.picture;
    user.isVerified = true;
  }

  user.loginCount = (user.loginCount || 0) + 1;
  user.lastLoginAt = new Date();
  const session = await issueSession(user, res);
  if (isNewUser) {
    sendWelcomeEmail({ to: user.email, name: user.name, role: user.role });
  }
  logActivity({
    userId: user._id,
    email: user.email,
    action: "GOOGLE_LOGIN",
    meta: { role: user.role, isNewUser },
    req,
  });

  res.status(200).json({ success: true, data: session });
});

export const selectRole = asyncHandler(async (req, res) => {
  const { role } = z.object({ role: z.enum(["ATTENDEE", "ORGANIZER"]) }).parse(req.body);

  req.user.role = role;
  req.user.needsRoleSelection = false;
  await req.user.save();

  const accessToken = signAccessToken(req.user);
  res.status(200).json({
    success: true,
    message: `Account configured as ${role}`,
    data: { accessToken, user: req.user.toPublicJSON() },
  });
});

export const refreshSession = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) throw new AppError("No refresh session found", 401);

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    res.clearCookie("refreshToken", refreshCookieOptions);
    throw new AppError("Session expired. Please sign in again.", 401);
  }

  const user = await User.findById(payload.sub).select("+refreshTokenHash");
  if (!user || user.refreshTokenHash !== hashToken(token)) {
    res.clearCookie("refreshToken", refreshCookieOptions);
    throw new AppError("Session invalidated. Please sign in again.", 401);
  }

  const session = await issueSession(user, res);
  res.status(200).json({ success: true, data: session });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) {
    const existingUser = await User.findOneAndUpdate(
      { refreshTokenHash: hashToken(token) },
      { $unset: { refreshTokenHash: 1 } }
    );
    if (existingUser) {
      logActivity({
        userId: existingUser._id,
        email: existingUser.email,
        action: "LOGOUT",
        req,
      });
    }
  }
  res.clearCookie("refreshToken", refreshCookieOptions);
  res.status(200).json({ success: true, message: "Signed out cleanly" });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user.toPublicJSON() },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = emailOnlySchema.parse(req.body);
  const user = await User.findOne({ email: email.toLowerCase() });

  if (user) {
    const rawToken = generateRandomToken();
    user.resetPasswordTokenHash = hashToken(rawToken);
    user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const resetUrl = `${process.env.CLIENT_URL || "http://localhost:5173"}/reset-password/${rawToken}`;
    sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
  }

  res.status(200).json({
    success: true,
    message: "If an account exists for that email, a password reset link has been sent.",
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { password } = resetPasswordSchema.parse(req.body);
  const tokenHash = hashToken(req.params.token);

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select("+passwordHash");

  if (!user) {
    throw new AppError("Reset link is invalid or has expired", 400);
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  if (user.authProvider === "google") user.authProvider = "both";
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  user.refreshTokenHash = undefined; // force fresh login on all sessions
  await user.save();

  logActivity({
    userId: user._id,
    email: user.email,
    action: "PASSWORD_RESET",
    req,
  });

  res.clearCookie("refreshToken", refreshCookieOptions);
  res.status(200).json({
    success: true,
    message: "Password updated successfully. You can now sign in.",
  });
});
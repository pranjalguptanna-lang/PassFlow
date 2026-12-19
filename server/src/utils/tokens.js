import crypto from "crypto";
import jwt from "jsonwebtoken";

const isProd = process.env.NODE_ENV === "production";

export const hashToken = (value) =>
  crypto.createHash("sha256").update(String(value)).digest("hex");

export const generateOtp = () =>
  crypto.randomInt(100000, 1000000).toString();

export const generateRandomToken = () =>
  crypto.randomBytes(32).toString("hex");

export const signAccessToken = (user) =>
  jwt.sign(
    { sub: user._id.toString(), role: user.role, isVerified: user.isVerified },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m" }
  );

export const signRefreshToken = (user) =>
  jwt.sign(
    { sub: user._id.toString() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d" }
  );

export const refreshCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: "/",
};
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { AppError, asyncHandler } from "../utils/AppError.js";

export const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication required", 401);
  }

  const token = authHeader.split(" ")[1];
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch {
    throw new AppError("Invalid or expired access token", 401);
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    throw new AppError("User account no longer exists", 401);
  }

  req.user = user;
  next();
});

export const requireVerified = (req, res, next) => {
  if (!req.user?.isVerified) {
    return next(
      new AppError("Please verify your email address before continuing", 403)
    );
  }
  next();
};

export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(
      new AppError("You do not have permission to perform this action", 403)
    );
  }
  next();
};
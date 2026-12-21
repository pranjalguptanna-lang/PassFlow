import { ActivityLog } from "../models/ActivityLog.js";

/**
 * Records an application usage event without ever breaking the caller flow.
 * Never pass passwords, tokens, OTPs, or secrets into `meta`.
 */
export const logActivity = ({
  userId = null,
  email = "",
  action,
  meta = {},
  req = null,
}) => {
  const forwarded = req?.headers?.["x-forwarded-for"];
  const ip = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === "string"
    ? forwarded.split(",")[0].trim()
    : req?.ip || "";

  const userAgent = (req?.headers?.["user-agent"] || "").slice(0, 250);

  ActivityLog.create({
    user: userId,
    email: email ? String(email).toLowerCase().trim() : "",
    action,
    meta,
    ip,
    userAgent,
  }).catch((err) => {
    console.error("[ActivityLog] Write error:", err.message);
  });
};

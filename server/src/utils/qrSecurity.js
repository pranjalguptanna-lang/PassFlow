import crypto from "crypto";
import QRCode from "qrcode";

const getSecret = () => {
  const secret = process.env.QR_HMAC_SECRET || process.env.JWT_ACCESS_SECRET;
  if (!secret) {
    throw new Error("QR_HMAC_SECRET is not configured");
  }
  return secret;
};

export const generatePassCode = () =>
  `PF-${new Date().getFullYear()}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;

export const signQrToken = ({ passCode, eventId, bookingId }) => {
  const payload = `${passCode}.${eventId}.${bookingId}`;
  const signature = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex")
    .slice(0, 32);

  return `${payload}.${signature}`;
};

export const verifyQrToken = (token) => {
  if (typeof token !== "string") return { valid: false };
  const parts = token.trim().split(".");
  if (parts.length !== 4) return { valid: false };

  const [passCode, eventId, bookingId, providedSig] = parts;
  const payload = `${passCode}.${eventId}.${bookingId}`;
  const expectedSig = crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex")
    .slice(0, 32);

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }

  return { valid: true, passCode, eventId, bookingId };
};

export const generateQrDataUrl = async (qrToken) =>
  QRCode.toDataURL(qrToken, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 320,
    color: {
      dark: "#0F172A",
      light: "#FFFFFF",
    },
  });

export const generateQrPngBuffer = async (qrToken) =>
  QRCode.toBuffer(qrToken, {
    type: "png",
    errorCorrectionLevel: "M",
    margin: 2,
    width: 280,
    color: {
      dark: "#0F172A",
      light: "#FFFFFF",
    },
  });
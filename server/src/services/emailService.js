import nodemailer from "nodemailer";
import { generateQrPngBuffer } from "../utils/qrSecurity.js";

const createTransporter = () => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const wrapHtmlTemplate = ({ title, preheader, bodyHtml }) => `
<!DOCTYPE html>
<html>
<body style="margin:0;padding:32px 16px;background-color:#07090F;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#F8FAFC;">
  <div style="max-width:540px;margin:0 auto;background:#0F172A;border:1px solid rgba(255,255,255,0.12);border-radius:20px;padding:32px;">
    <div style="font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#FFFFFF;margin-bottom:8px;">
      PassFlow
    </div>
    <p style="margin:0 0 24px;font-size:12px;color:#94A3B8;">${preheader}</p>
    <h1 style="margin:0 0 16px;font-size:22px;font-weight:700;color:#FFFFFF;">${title}</h1>
    <div style="font-size:14px;line-height:1.6;color:#CBD5E1;">
      ${bodyHtml}
    </div>
    <hr style="border:none;border-top:1px solid rgba(255,255,255,0.1);margin:28px 0 16px;" />
    <p style="margin:0;font-size:12px;color:#64748B;">
      Sent securely by PassFlow · Event Ticketing & Live QR Check-in Platform
    </p>
  </div>
</body>
</html>
`;

const sendMail = async ({ to, subject, html, devFallbackText, attachments = [] }) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.log("\n================= DEV EMAIL PREVIEW =================");
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(devFallbackText);
    console.log("=====================================================\n");
    return;
  }

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to,
      subject,
      html,
      attachments,
    });
  } catch (err) {
    console.error(`[EmailService] Failed to send "${subject}" to ${to}:`, err.message);
  }
};

export const sendVerificationOtpEmail = async ({ to, name, otp }) => {
  await sendMail({
    to,
    subject: `${otp} is your PassFlow verification code`,
    devFallbackText: `Verification OTP for ${name}: ${otp} (expires in 10 mins)`,
    html: wrapHtmlTemplate({
      title: "Verify your email address",
      preheader: "Complete your PassFlow account setup",
      bodyHtml: `
        <p>Hi ${name},</p>
        <p>Enter the 6-digit code below to verify your PassFlow account. This code expires in <strong>10 minutes</strong>.</p>
        <div style="margin:24px 0;padding:18px;text-align:center;background:rgba(99,102,241,0.14);border:1px solid rgba(129,140,248,0.35);border-radius:14px;font-size:32px;font-weight:800;letter-spacing:0.3em;color:#FFFFFF;">
          ${otp}
        </div>
        <p style="font-size:12px;color:#94A3B8;">If you didn't request this, you can safely ignore this email.</p>
      `,
    }),
  });
};

export const sendWelcomeEmail = async ({ to, name, role }) => {
  const roleCopy =
    role === "ORGANIZER"
      ? "Your Organizer Studio is ready—start creating tiered events, promo codes, and live QR check-in gates."
      : "Your Attendee Pass Vault is ready—discover events, apply promo codes, and keep tamper-proof QR passes in one place.";

  await sendMail({
    to,
    subject: `Welcome to PassFlow, ${name}!`,
    devFallbackText: `Welcome ${name} (${role})! ${roleCopy}`,
    html: wrapHtmlTemplate({
      title: `Welcome aboard, ${name}`,
      preheader: `Your ${role.toLowerCase()} account is active`,
      bodyHtml: `
        <p>${roleCopy}</p>
        <p style="margin-top:20px;">
          <a href="${process.env.CLIENT_URL || "http://localhost:5173"}" style="display:inline-block;padding:12px 22px;background:#FFFFFF;color:#0F172A;font-weight:700;text-decoration:none;border-radius:999px;">
            Open PassFlow
          </a>
        </p>
      `,
    }),
  });
};

export const sendPasswordResetEmail = async ({ to, name, resetUrl }) => {
  await sendMail({
    to,
    subject: "Reset your PassFlow password",
    devFallbackText: `Password reset link for ${name} (15 mins): ${resetUrl}`,
    html: wrapHtmlTemplate({
      title: "Password Reset Request",
      preheader: "Valid for 15 minutes",
      bodyHtml: `
        <p>Hi ${name},</p>
        <p>Click the button below to choose a new password. This link expires in <strong>15 minutes</strong>.</p>
        <p style="margin:24px 0;">
          <a href="${resetUrl}" style="display:inline-block;padding:12px 22px;background:#6366F1;color:#FFFFFF;font-weight:700;text-decoration:none;border-radius:999px;">
            Reset Password
          </a>
        </p>
        <p style="font-size:12px;color:#94A3B8;">If you didn't request a password reset, no action is needed.</p>
      `,
    }),
  });
};

export const sendTicketConfirmationEmail = async ({
  to,
  name,
  booking,
  event,
  passes,
}) => {
  const attachments = [];
  const passCardsHtml = [];

  for (let i = 0; i < passes.length; i++) {
    const pass = passes[i];
    const cid = `qr_${i}_${pass.passCode.toLowerCase()}@passflow.app`;
    const pngBuffer = await generateQrPngBuffer(pass.qrToken);

    attachments.push({
      filename: `${pass.passCode}.png`,
      content: pngBuffer,
      contentType: "image/png",
      contentDisposition: "inline",
      cid,
    });

    passCardsHtml.push(`
      <div style="margin:18px 0;padding:18px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.12);border-radius:16px;text-align:center;">
        <div style="font-size:12px;color:#A5B4FC;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">
          ${pass.tierName} · Seat #${pass.seatNumber}
        </div>
        <div style="font-size:16px;font-weight:800;color:#FFFFFF;margin:6px 0 14px;font-family:monospace;">
          ${pass.passCode}
        </div>
        <div style="display:inline-block;background:#FFFFFF;padding:10px;border-radius:12px;">
          <img src="cid:${cid}" alt="${pass.passCode} QR" width="180" height="180" style="display:block;width:180px;height:180px;border:0;" />
        </div>
        <p style="margin:10px 0 0;font-size:11px;color:#94A3B8;">
          HMAC-SHA256 Signed · Present this QR at the venue gate
        </p>
      </div>
    `);
  }

  const eventDate = new Date(event.startDate).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  await sendMail({
    to,
    subject: `Confirmed! Your PassFlow tickets for ${event.title}`,
    devFallbackText: `Booking ${booking.bookingCode} confirmed for ${event.title}. Passes: ${passes
      .map((p) => p.passCode)
      .join(", ")}`,
    attachments,
    html: wrapHtmlTemplate({
      title: `You're going to ${event.title}!`,
      preheader: `Booking ${booking.bookingCode} confirmed · ${passes.length} pass(es) attached`,
      bodyHtml: `
        <p>Hi ${name},</p>
        <p>Your booking <strong>${booking.bookingCode}</strong> is confirmed. Here are your verified event details and QR passes:</p>
        <div style="margin:16px 0;padding:14px 16px;background:rgba(99,102,241,0.12);border:1px solid rgba(129,140,248,0.3);border-radius:12px;font-size:13px;">
          <div><strong>Date:</strong> ${eventDate}</div>
          <div style="margin-top:4px;"><strong>Venue:</strong> ${event.venue?.name}, ${event.venue?.address}, ${event.venue?.city}</div>
          <div style="margin-top:4px;"><strong>Amount Paid:</strong> ${
            booking.totalAmount === 0
              ? "Free"
              : `₹${Number(booking.totalAmount).toLocaleString("en-IN")}`
          }</div>
        </div>
        ${passCardsHtml.join("")}
        <p style="margin-top:20px;text-align:center;">
          <a href="${process.env.CLIENT_URL || "http://localhost:5173"}/passes" style="display:inline-block;padding:12px 24px;background:#FFFFFF;color:#0F172A;font-weight:700;text-decoration:none;border-radius:999px;">
            Open My Pass Vault
          </a>
        </p>
      `,
    }),
  });
};
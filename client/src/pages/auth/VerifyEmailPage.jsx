import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, KeyRound, RefreshCw } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialInput,
} from "../../components/spatial/SpatialPrimitives";

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { verifyOtp, resendOtp } = useAuth();
  const { isLight } = useTheme();

  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [cooldown, setCooldown] = useState(60);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => setCooldown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setSubmitting(true);

    try {
      await verifyOtp({ email, otp: otp.trim() });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired OTP");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setInfo("");
    try {
      const res = await resendOtp(email);
      setInfo(res.message);
      setCooldown(60);
    } catch (err) {
      setError(err.response?.data?.message || "Could not resend OTP");
    }
  };

  return (
    <div className="pb-20">
      <FloatingPillNav />

      <main className="mx-auto mt-12 max-w-md px-4">
        <GlassPanel tone="white" className="p-7 sm:p-8">
          <SpatialBadge tone="lime">Email Verification</SpatialBadge>
          <h1 className="mt-3 font-display text-3xl uppercase leading-none">
            Enter your 6-digit OTP
          </h1>
          <p
            className={`mt-2 text-sm ${
              isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
            }`}
          >
            Check your inbox for a verification code sent to{" "}
            <span className="font-bold text-[#5B1FD6]">
              {email || "your email"}
            </span>
            .
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#FFEBE3] px-4 py-3 text-xs font-bold text-[#C93600]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#A3E000] px-4 py-3 text-xs font-bold text-[#0F0F0F]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleVerify} className="mt-5 space-y-4">
            <SpatialInput
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <SpatialInput
              label="6-Digit Verification Code"
              icon={KeyRound}
              placeholder="123456"
              maxLength={6}
              inputMode="numeric"
              className="font-mono text-lg font-bold tracking-[0.35em]"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              required
            />

            <SpatialButton
              type="submit"
              variant="purple"
              size="lg"
              className="w-full"
              disabled={submitting || otp.length !== 6}
            >
              {submitting ? "Verifying..." : "Verify & Enter PassFlow"}
            </SpatialButton>
          </form>

          <div
            className={`mt-5 flex items-center justify-between text-xs font-medium ${
              isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
            }`}
          >
            <span>Didn&apos;t receive the code?</span>
            <button
              type="button"
              disabled={cooldown > 0 || !email}
              onClick={handleResend}
              className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-[#5B1FD6] hover:underline disabled:cursor-not-allowed disabled:opacity-45"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
            </button>
          </div>
        </GlassPanel>
      </main>
    </div>
  );
}

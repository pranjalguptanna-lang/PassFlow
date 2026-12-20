import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Mail } from "lucide-react";
import api from "../../lib/api";
import { useTheme } from "../../context/ThemeContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialInput,
} from "../../components/spatial/SpatialPrimitives";

export default function ForgotPasswordPage() {
  const { isLight } = useTheme();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMessage(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-20">
      <FloatingPillNav />

      <main className="mx-auto mt-12 max-w-md px-4">
        <GlassPanel tone="white" className="p-7 sm:p-8">
          <SpatialBadge tone="orange">Password Recovery</SpatialBadge>
          <h1 className="mt-3 font-display text-3xl uppercase leading-none">
            Forgot your password?
          </h1>
          <p
            className={`mt-2 text-sm ${
              isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
            }`}
          >
            Enter your account email and we&apos;ll send a 15-minute reset link.
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#FFEBE3] px-4 py-3 text-xs font-bold text-[#C93600]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#A3E000] px-4 py-3 text-xs font-bold text-[#0F0F0F]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{message}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <SpatialInput
              label="Account Email"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <SpatialButton
              type="submit"
              variant="accent"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? "Sending link..." : "Send Reset Link"}
            </SpatialButton>
          </form>

          <p
            className={`mt-5 text-center text-xs font-medium ${
              isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
            }`}
          >
            Remembered it?{" "}
            <Link
              to="/login"
              className="font-extrabold text-[#5B1FD6] hover:underline"
            >
              Back to Sign In
            </Link>
          </p>
        </GlassPanel>
      </main>
    </div>
  );
}

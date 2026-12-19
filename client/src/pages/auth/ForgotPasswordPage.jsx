import { useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Mail } from "lucide-react";
import api from "../../lib/api";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialInput,
} from "../../components/spatial/SpatialPrimitives";

export default function ForgotPasswordPage() {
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
        <GlassPanel level="elevated" className="p-7">
          <SpatialBadge tone="amber">Password Recovery</SpatialBadge>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
            Forgot your password?
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Enter your account email and we&apos;ll send a 15-minute reset link.
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {message && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-200">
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
              className="w-full"
              disabled={submitting}
            >
              {submitting ? "Sending link..." : "Send Reset Link"}
            </SpatialButton>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">
            Remembered it?{" "}
            <Link to="/login" className="font-semibold text-indigo-300 hover:text-indigo-200">
              Back to Sign In
            </Link>
          </p>
        </GlassPanel>
      </main>
    </div>
  );
}
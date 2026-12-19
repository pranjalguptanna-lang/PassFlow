import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Lock } from "lucide-react";
import api from "../../lib/api";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialInput,
} from "../../components/spatial/SpatialPrimitives";

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, {
        password,
      });
      setMessage(data.message);
      setTimeout(() => navigate("/login"), 1600);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid or expired reset link");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-20">
      <FloatingPillNav />

      <main className="mx-auto mt-12 max-w-md px-4">
        <GlassPanel level="elevated" className="p-7">
          <SpatialBadge tone="indigo">Set New Password</SpatialBadge>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
            Choose a fresh password
          </h1>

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
              label="New Password"
              type="password"
              icon={Lock}
              minLength={8}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <SpatialInput
              label="Confirm Password"
              type="password"
              icon={Lock}
              minLength={8}
              placeholder="Re-enter password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />

            <SpatialButton
              type="submit"
              variant="primary"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? "Updating..." : "Update Password"}
            </SpatialButton>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">
            <Link to="/login" className="font-semibold text-indigo-300 hover:text-indigo-200">
              Return to Sign In
            </Link>
          </p>
        </GlassPanel>
      </main>
    </div>
  );
}
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Lock, Mail } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialInput,
} from "../../components/spatial/SpatialPrimitives";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login({ email, password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      const details = err.response?.data?.details;
      if (details?.requiresVerification) {
        navigate(`/verify-email?email=${encodeURIComponent(details.email)}`);
        return;
      }
      setError(err.response?.data?.message || "Invalid email or password");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-20">
      <FloatingPillNav />

      <main className="mx-auto mt-12 max-w-md px-4">
        <GlassPanel level="elevated" className="p-7">
          <SpatialBadge tone="indigo">Welcome Back</SpatialBadge>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
            Sign in to PassFlow
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Access your QR ticket vault or organizer studio.
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <SpatialInput
              label="Email Address"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div>
              <SpatialInput
                label="Password"
                type="password"
                icon={Lock}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <div className="mt-1.5 text-right">
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-indigo-300 hover:text-indigo-200"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <SpatialButton
              type="submit"
              variant="primary"
              className="w-full"
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </SpatialButton>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">
            New to PassFlow?{" "}
            <Link
              to="/register"
              className="font-semibold text-indigo-300 hover:text-indigo-200"
            >
              Create an account
            </Link>
          </p>
        </GlassPanel>
      </main>
    </div>
  );
}
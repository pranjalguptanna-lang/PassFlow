import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Lock, Mail, QrCode } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  PopSticker,
  SpatialBadge,
  SpatialButton,
  SpatialInput,
} from "../../components/spatial/SpatialPrimitives";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { isLight } = useTheme();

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

      <main className="mx-auto mt-10 max-w-4xl px-4">
        <div className="grid gap-6 md:grid-cols-12">
          {/* Left Pop Brand Poster */}
          <GlassPanel
            tone="purple"
            className="hidden flex-col justify-between p-8 md:col-span-5 md:flex"
          >
            <div className="flex items-center justify-between">
              <SpatialBadge tone="lime">PassFlow Access</SpatialBadge>
              <QrCode className="h-6 w-6 text-[#A3E000]" />
            </div>

            <div>
              <h2 className="font-display text-5xl uppercase leading-[0.95] text-white">
                ZERO{" "}
                <PopSticker tone="orange" rotate="-rotate-2">
                  WAIT
                </PopSticker>{" "}
                AT THE GATE.
              </h2>
              <p className="mt-4 text-sm text-white/80">
                Access your HMAC-signed QR ticket vault or launch live events from Organizer Studio.
              </p>
            </div>
          </GlassPanel>

          {/* Right Form Card */}
          <GlassPanel tone="white" className="p-7 sm:p-9 md:col-span-7">
            <SpatialBadge tone="purple">Welcome Back</SpatialBadge>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl uppercase leading-none">
              Sign in to PassFlow
            </h1>
            <p
              className={`mt-2 text-sm ${
                isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
              }`}
            >
              Access your QR ticket vault or organizer studio.
            </p>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#FFEBE3] px-4 py-3 text-xs font-bold text-[#C93600]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
                <div className="mt-2 text-right">
                  <Link
                    to="/forgot-password"
                    className="text-xs font-bold text-[#5B1FD6] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>

              <SpatialButton
                type="submit"
                variant="accent"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? "Signing in..." : "Sign In"}
                <ArrowRight className="h-4 w-4" />
              </SpatialButton>
            </form>

            <p
              className={`mt-6 text-center text-xs font-medium ${
                isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
              }`}
            >
              New to PassFlow?{" "}
              <Link
                to="/register"
                className="font-extrabold text-[#5B1FD6] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </GlassPanel>
        </div>
      </main>
    </div>
  );
}

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Lock,
  Mail,
  Sparkles,
  Ticket,
  User,
} from "lucide-react";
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

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { isLight } = useTheme();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "ATTENDEE",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await register(form);
      navigate(`/verify-email?email=${encodeURIComponent(form.email)}`);
    } catch (err) {
      setError(
        err.response?.data?.details?.[0]?.message ||
          err.response?.data?.message ||
          "Could not create account. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pb-20">
      <FloatingPillNav />

      <main className="mx-auto mt-10 max-w-4xl px-4">
        <div className="grid gap-6 md:grid-cols-12">
          {/* Left Accent Poster */}
          <GlassPanel
            tone="lime"
            className="hidden flex-col justify-between p-8 text-[#0F0F0F] md:col-span-5 md:flex"
          >
            <div className="flex items-center justify-between">
              <SpatialBadge tone="ink">Join PassFlow</SpatialBadge>
              <Sparkles className="h-6 w-6 text-[#0F0F0F]" />
            </div>

            <div>
              <h2 className="font-display text-5xl uppercase leading-[0.95] text-[#0F0F0F]">
                BOLD{" "}
                <PopSticker tone="orange" rotate="-rotate-2">
                  LIVE
                </PopSticker>{" "}
                EVENTS START HERE.
              </h2>
              <p className="mt-4 text-sm font-medium text-[#0F0F0F]/80">
                Verify with a quick 6-digit OTP and unlock seamless booking or organizer tooling.
              </p>
            </div>
          </GlassPanel>

          {/* Right Form */}
          <GlassPanel tone="white" className="p-7 sm:p-9 md:col-span-7">
            <SpatialBadge tone="orange">Create PassFlow Account</SpatialBadge>
            <h1 className="mt-3 font-display text-3xl sm:text-4xl uppercase leading-none">
              Get started in seconds
            </h1>
            <p
              className={`mt-2 text-sm ${
                isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
              }`}
            >
              Choose how you want to use PassFlow. We&apos;ll send a 6-digit OTP to verify your email.
            </p>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl bg-[#FFEBE3] px-4 py-3 text-xs font-bold text-[#C93600]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Role Selector */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    id: "ATTENDEE",
                    label: "Attendee",
                    desc: "Book & store passes",
                    icon: Ticket,
                  },
                  {
                    id: "ORGANIZER",
                    label: "Organizer",
                    desc: "Host & scan events",
                    icon: Building2,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = form.role === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, role: item.id }))}
                      className={`cursor-pointer rounded-2xl border-2 p-3.5 text-left transition ${
                        active
                          ? "border-[#5B1FD6] bg-[#5B1FD6] text-white"
                          : isLight
                          ? "border-[#0F0F0F]/10 bg-[#F5F5F5] text-[#0F0F0F] hover:border-[#0F0F0F]"
                          : "border-white/10 bg-[#22222A] text-white hover:border-white/35"
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 ${
                          active ? "text-[#A3E000]" : "text-[#5B1FD6]"
                        }`}
                      />
                      <p className="mt-2 font-display text-lg uppercase">
                        {item.label}
                      </p>
                      <p
                        className={`text-[11px] ${
                          active ? "text-white/80" : "opacity-65"
                        }`}
                      >
                        {item.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              <SpatialInput
                label="Full Name"
                icon={User}
                placeholder="Aarav Sen"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                required
              />

              <SpatialInput
                label="Email Address"
                type="email"
                icon={Mail}
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
                required
              />

              <SpatialInput
                label="Password"
                type="password"
                icon={Lock}
                placeholder="Minimum 8 characters"
                value={form.password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, password: e.target.value }))
                }
                minLength={8}
                required
              />

              <SpatialButton
                type="submit"
                variant="purple"
                size="lg"
                className="mt-2 w-full"
                disabled={submitting}
              >
                {submitting ? "Sending OTP..." : "Create Account"}
                <ArrowRight className="h-4 w-4" />
              </SpatialButton>
            </form>

            <p
              className={`mt-5 text-center text-xs font-medium ${
                isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
              }`}
            >
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-extrabold text-[#5B1FD6] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </GlassPanel>
        </div>
      </main>
    </div>
  );
}

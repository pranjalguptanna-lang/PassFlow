import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Lock,
  Mail,
  Ticket,
  User,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialInput,
} from "../../components/spatial/SpatialPrimitives";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();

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

      <main className="mx-auto mt-10 max-w-md px-4">
        <GlassPanel level="elevated" className="p-7">
          <SpatialBadge tone="indigo">Create PassFlow Account</SpatialBadge>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
            Get started in seconds
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Choose how you want to use PassFlow. We&apos;ll send a 6-digit OTP to verify your email.
          </p>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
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
                    className={`cursor-pointer rounded-2xl border p-3 text-left transition ${
                      active
                        ? "border-indigo-400/60 bg-indigo-500/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                        : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${
                        active ? "text-indigo-300" : "text-slate-400"
                      }`}
                    />
                    <p className="mt-2 text-sm font-semibold text-white">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-slate-400">{item.desc}</p>
                  </button>
                );
              })}
            </div>

            <SpatialInput
              label="Full Name"
              icon={User}
              placeholder="Aarav Sen"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />

            <SpatialInput
              label="Email Address"
              type="email"
              icon={Mail}
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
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
              variant="accent"
              className="mt-2 w-full"
              disabled={submitting}
            >
              {submitting ? "Sending OTP..." : "Create Account"}
              <ArrowRight className="h-4 w-4" />
            </SpatialButton>
          </form>

          <p className="mt-5 text-center text-xs text-slate-400">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-indigo-300 hover:text-indigo-200">
              Sign in
            </Link>
          </p>
        </GlassPanel>
      </main>
    </div>
  );
}
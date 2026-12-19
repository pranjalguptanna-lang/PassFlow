import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Percent,
  Plus,
  Tag,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import api from "../../lib/api";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialInput,
  SpatialSkeleton,
} from "../../components/spatial/SpatialPrimitives";

export default function EventPromosPage() {
  const { eventId } = useParams();

  const [eventTitle, setEventTitle] = useState("");
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    code: "",
    discountType: "PERCENT",
    discountValue: 20,
    maxDiscount: 500,
    minOrderAmount: 0,
    maxUses: 50,
    expiresAt: "",
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [promosRes, studioRes] = await Promise.all([
        api.get(`/promos/event/${eventId}`),
        api.get("/events/organizer/me"),
      ]);
      setPromos(promosRes.data.data?.promos || []);
      const matched = (studioRes.data.data?.events || []).find(
        (e) => e._id === eventId
      );
      if (matched) setEventTitle(matched.title);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load promo codes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [eventId]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const payload = {
        eventId,
        code: form.code.trim().toUpperCase(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        maxDiscount:
          form.discountType === "PERCENT" && form.maxDiscount !== ""
            ? Number(form.maxDiscount)
            : null,
        minOrderAmount: Number(form.minOrderAmount || 0),
        maxUses: Number(form.maxUses),
        expiresAt: new Date(form.expiresAt).toISOString(),
      };

      const { data } = await api.post("/promos", payload);
      setSuccess(data.message);
      setForm((f) => ({ ...f, code: "" }));
      loadData();
    } catch (err) {
      setError(
        err.response?.data?.details?.[0]?.message ||
          err.response?.data?.message ||
          "Could not create promo code"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (promoId) => {
    setError("");
    try {
      await api.patch(`/promos/${promoId}/toggle`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to toggle promo status");
    }
  };

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-8 max-w-5xl space-y-6 px-4">
        <Link
          to="/organizer/studio"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Organizer Studio
        </Link>

        <div>
          <SpatialBadge tone="indigo">
            <Tag className="h-3.5 w-3.5" />
            Coupon &amp; Promo Engine
          </SpatialBadge>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white md:text-3xl">
            Promo Codes {eventTitle ? `· ${eventTitle}` : ""}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Create atomic usage-capped discount codes with percentage caps or flat ₹ reductions.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Left: Create Promo Form */}
          <GlassPanel level="elevated" className="p-6 lg:col-span-2">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Plus className="h-4 w-4 text-indigo-300" />
              New Promo Code
            </h2>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <SpatialInput
                label="Coupon Code"
                icon={Tag}
                placeholder="EARLYBIRD25"
                value={form.code}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    code: e.target.value.toUpperCase().replace(/\s/g, ""),
                  }))
                }
                required
              />

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium tracking-wide text-slate-300">
                    Type
                  </label>
                  <select
                    value={form.discountType}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, discountType: e.target.value }))
                    }
                    className="w-full rounded-2xl border border-white/[0.12] bg-slate-900/90 px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-indigo-400/60"
                  >
                    <option value="PERCENT">Percent (%)</option>
                    <option value="FLAT">Flat (₹ INR)</option>
                  </select>
                </div>

                <SpatialInput
                  label={form.discountType === "PERCENT" ? "Discount %" : "Flat ₹"}
                  icon={Percent}
                  type="number"
                  min="1"
                  max={form.discountType === "PERCENT" ? "100" : undefined}
                  value={form.discountValue}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, discountValue: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {form.discountType === "PERCENT" && (
                  <SpatialInput
                    label="Max Discount (₹)"
                    type="number"
                    min="0"
                    placeholder="500"
                    value={form.maxDiscount}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, maxDiscount: e.target.value }))
                    }
                  />
                )}

                <SpatialInput
                  label="Min Order (₹)"
                  type="number"
                  min="0"
                  value={form.minOrderAmount}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, minOrderAmount: e.target.value }))
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <SpatialInput
                  label="Max Uses"
                  type="number"
                  min="1"
                  value={form.maxUses}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, maxUses: e.target.value }))
                  }
                  required
                />

                <SpatialInput
                  label="Expires At"
                  icon={Calendar}
                  type="datetime-local"
                  value={form.expiresAt}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, expiresAt: e.target.value }))
                  }
                  required
                />
              </div>

              <SpatialButton
                type="submit"
                variant="accent"
                className="w-full"
                disabled={submitting}
              >
                {submitting ? "Creating..." : "Create Promo Code"}
              </SpatialButton>
            </form>
          </GlassPanel>

          {/* Right: Active Promo List */}
          <div className="space-y-4 lg:col-span-3">
            {loading ? (
              <div className="space-y-3">
                <SpatialSkeleton className="h-24 w-full rounded-3xl" />
                <SpatialSkeleton className="h-24 w-full rounded-3xl" />
              </div>
            ) : promos.length === 0 ? (
              <GlassPanel level="window" className="p-10 text-center">
                <Tag className="mx-auto h-9 w-9 text-indigo-300" />
                <h3 className="mt-3 text-base font-semibold text-white">
                  No promo codes yet
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Add your first code on the left to test instant discounts during checkout.
                </p>
              </GlassPanel>
            ) : (
              promos.map((promo) => {
                const expired = new Date(promo.expiresAt) <= new Date();
                const exhausted = promo.usedCount >= promo.maxUses;

                return (
                  <GlassPanel
                    key={promo._id}
                    level="window"
                    className="flex flex-wrap items-center justify-between gap-4 p-5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold tracking-wider text-white">
                          {promo.code}
                        </span>
                        <SpatialBadge
                          tone={
                            !promo.isActive || expired || exhausted
                              ? "rose"
                              : "emerald"
                          }
                        >
                          {expired
                            ? "Expired"
                            : exhausted
                            ? "Limit Reached"
                            : promo.isActive
                            ? "Active"
                            : "Paused"}
                        </SpatialBadge>
                      </div>

                      <p className="text-xs text-slate-300">
                        {promo.discountType === "PERCENT"
                          ? `${promo.discountValue}% OFF${
                              promo.maxDiscount ? ` (up to ₹${promo.maxDiscount})` : ""
                            }`
                          : `₹${promo.discountValue} FLAT OFF`}
                        {promo.minOrderAmount > 0
                          ? ` · Min order ₹${promo.minOrderAmount}`
                          : ""}
                      </p>

                      <p className="text-[11px] text-slate-400 tabular-nums">
                        Redeemed: {promo.usedCount} / {promo.maxUses} · Expires{" "}
                        {new Date(promo.expiresAt).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>

                    <SpatialButton
                      variant="glass"
                      size="sm"
                      onClick={() => handleToggle(promo._id)}
                    >
                      {promo.isActive ? (
                        <>
                          <ToggleRight className="h-4 w-4 text-emerald-300" />
                          Pause
                        </>
                      ) : (
                        <>
                          <ToggleLeft className="h-4 w-4 text-slate-400" />
                          Activate
                        </>
                      )}
                    </SpatialButton>
                  </GlassPanel>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
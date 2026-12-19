import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Tag,
  Ticket,
  User,
  X,
} from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialInput,
  SpatialSkeleton,
} from "../../components/spatial/SpatialPrimitives";

const formatINR = (amount) =>
  amount === 0 ? "Free" : `₹${Number(amount).toLocaleString("en-IN")}`;

export default function EventDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTierId, setSelectedTierId] = useState(null);
  const [quantity, setQuantity] = useState(1);

  // Promo state
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState("");
  const [validatingPromo, setValidatingPromo] = useState(false);

  // Hold state
  const [holding, setHolding] = useState(false);
  const [holdError, setHoldError] = useState("");

  useEffect(() => {
    const fetchEvent = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get(`/events/${slug}`);
        const ev = data.data.event;
        setEvent(ev);
        const firstAvailable = ev.tiers?.find((t) => t.availableQuantity > 0);
        if (firstAvailable) setSelectedTierId(firstAvailable._id);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load event");
      } finally {
        setLoading(false);
      }
    };
    fetchEvent();
  }, [slug]);

  const selectedTier = event?.tiers?.find((t) => t._id === selectedTierId);
  const maxSelectable = selectedTier
    ? Math.min(selectedTier.maxPerOrder || 5, selectedTier.availableQuantity)
    : 1;

  const subtotal = selectedTier ? selectedTier.price * quantity : 0;
  const discountAmount = appliedPromo ? appliedPromo.discountAmount : 0;
  const finalTotal = Math.max(0, subtotal - discountAmount);

  const resetPromo = () => {
    setAppliedPromo(null);
    setPromoError("");
  };

  const handleSelectTier = (tierId) => {
    setSelectedTierId(tierId);
    setQuantity(1);
    setHoldError("");
    resetPromo();
  };

  const handleQtyChange = (nextQty) => {
    setQuantity(nextQty);
    resetPromo();
  };

  const handleApplyPromo = async () => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (!promoInput.trim() || !selectedTier) return;

    setPromoError("");
    setValidatingPromo(true);
    try {
      const { data } = await api.post("/promos/validate", {
        eventId: event._id,
        tierId: selectedTier._id,
        quantity,
        code: promoInput.trim(),
      });
      setAppliedPromo(data.data);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err.response?.data?.message || "Invalid promo code");
    } finally {
      setValidatingPromo(false);
    }
  };

  const handleCreateHold = async () => {
    if (!selectedTier) return;
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    setHoldError("");
    setHolding(true);
    try {
      const { data } = await api.post("/bookings/hold", {
        eventId: event._id,
        tierId: selectedTier._id,
        quantity,
        promoCode: appliedPromo ? appliedPromo.code : "",
      });

      const bookingId = data.data.booking._id;
      navigate(`/checkout/${bookingId}`);
    } catch (err) {
      setHoldError(
        err.response?.data?.message ||
          "Could not lock seats right now. Please try again."
      );
    } finally {
      setHolding(false);
    }
  };

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-8 max-w-6xl space-y-6 px-4">
        <Link
          to="/explore"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore Events
        </Link>

        {loading ? (
          <div className="space-y-6">
            <SpatialSkeleton className="h-64 w-full rounded-3xl" />
            <div className="grid gap-6 lg:grid-cols-3">
              <SpatialSkeleton className="h-72 lg:col-span-2 rounded-3xl" />
              <SpatialSkeleton className="h-72 rounded-3xl" />
            </div>
          </div>
        ) : error || !event ? (
          <GlassPanel level="window" className="p-10 text-center">
            <p className="text-base font-semibold text-rose-200">
              {error || "Event not found"}
            </p>
            <div className="mt-4">
              <Link to="/explore">
                <SpatialButton variant="glass" size="sm">
                  Return to Explore
                </SpatialButton>
              </Link>
            </div>
          </GlassPanel>
        ) : (
          <>
            {/* Hero Banner Card */}
            <GlassPanel level="elevated" className="overflow-hidden">
              <div className="relative h-56 w-full md:h-72">
                {event.bannerUrl ? (
                  <img
                    src={event.bannerUrl}
                    alt={event.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500/40 via-cyan-500/20 to-slate-950">
                    <Sparkles className="h-14 w-14 text-white/25" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#07090F] via-[#07090F]/45 to-transparent" />

                <div className="absolute bottom-5 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap gap-2">
                      <SpatialBadge tone="indigo">{event.category}</SpatialBadge>
                      <SpatialBadge tone="emerald">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        HMAC-Signed QR Entry
                      </SpatialBadge>
                    </div>
                    <h1 className="mt-3 text-2xl font-bold tracking-tight text-white md:text-4xl">
                      {event.title}
                    </h1>
                  </div>
                </div>
              </div>
            </GlassPanel>

            {/* 2-Column Layout */}
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Left: Event Details */}
              <div className="space-y-6 lg:col-span-2">
                <GlassPanel level="window" className="grid gap-4 p-6 sm:grid-cols-2">
                  <div className="flex items-start gap-3">
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-2.5">
                      <Calendar className="h-5 w-5 text-indigo-300" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Starts</p>
                      <p className="mt-0.5 text-sm font-semibold text-white">
                        {new Date(event.startDate).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                        <Clock className="h-3 w-3" />
                        Ends{" "}
                        {new Date(event.endDate).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-2.5">
                      <MapPin className="h-5 w-5 text-cyan-300" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Venue</p>
                      <p className="mt-0.5 text-sm font-semibold text-white">
                        {event.venue?.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {event.venue?.address}, {event.venue?.city}
                      </p>
                    </div>
                  </div>
                </GlassPanel>

                <GlassPanel level="window" className="p-6">
                  <h2 className="text-base font-semibold text-white">
                    About this Event
                  </h2>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-300">
                    {event.description}
                  </p>

                  {event.organizer && (
                    <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-indigo-500/20 text-indigo-200">
                        <User className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400">Hosted by</p>
                        <p className="text-sm font-semibold text-white">
                          {event.organizer.name}
                        </p>
                      </div>
                    </div>
                  )}
                </GlassPanel>
              </div>

              {/* Right: Sticky Ticket Tier Selector + Promo + Atomic Hold */}
              <div>
                <GlassPanel level="elevated" className="sticky top-24 space-y-5 p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold tracking-tight text-white">
                      Select Passes
                    </h2>
                    <Ticket className="h-5 w-5 text-indigo-300" />
                  </div>

                  <div className="space-y-3">
                    {event.tiers.map((tier) => {
                      const soldOut = tier.availableQuantity <= 0;
                      const active = selectedTierId === tier._id;
                      return (
                        <button
                          key={tier._id}
                          type="button"
                          disabled={soldOut}
                          onClick={() => handleSelectTier(tier._id)}
                          className={`w-full cursor-pointer rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                            active
                              ? "border-indigo-400/70 bg-indigo-500/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                              : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-white">
                                {tier.name}
                              </p>
                              {tier.description && (
                                <p className="mt-0.5 text-xs text-slate-400">
                                  {tier.description}
                                </p>
                              )}
                            </div>
                            <span className="text-sm font-bold text-white tabular-nums">
                              {formatINR(tier.price)}
                            </span>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between text-[11px]">
                            <span
                              className={
                                soldOut ? "text-rose-300" : "text-emerald-300"
                              }
                            >
                              {soldOut
                                ? "Sold Out"
                                : `${tier.availableQuantity} of ${tier.totalQuantity} available`}
                            </span>
                            <span className="text-slate-400">
                              Max {tier.maxPerOrder}/order
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {selectedTier && (
                    <div className="space-y-4 border-t border-white/10 pt-4">
                      {/* Quantity Selector */}
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-300">
                          Quantity
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleQtyChange(Math.max(1, quantity - 1))}
                            className="cursor-pointer rounded-full border border-white/15 bg-white/5 p-1.5 text-white hover:bg-white/15"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold text-white tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleQtyChange(Math.min(maxSelectable, quantity + 1))
                            }
                            className="cursor-pointer rounded-full border border-white/15 bg-white/5 p-1.5 text-white hover:bg-white/15"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Promo Code Box */}
                      {selectedTier.price > 0 && (
                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <div className="flex-1">
                              <SpatialInput
                                icon={Tag}
                                placeholder="Promo code"
                                value={promoInput}
                                onChange={(e) =>
                                  setPromoInput(
                                    e.target.value.toUpperCase().replace(/\s/g, "")
                                  )
                                }
                              />
                            </div>
                            <SpatialButton
                              type="button"
                              variant="glass"
                              size="sm"
                              disabled={validatingPromo || !promoInput.trim()}
                              onClick={handleApplyPromo}
                            >
                              {validatingPromo ? "..." : "Apply"}
                            </SpatialButton>
                          </div>

                          {promoError && (
                            <p className="text-xs text-rose-300">{promoError}</p>
                          )}

                          {appliedPromo && (
                            <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200">
                              <span className="flex items-center gap-1.5 font-medium">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {appliedPromo.code} saved ₹{appliedPromo.discountAmount}
                              </span>
                              <button
                                type="button"
                                onClick={resetPromo}
                                className="cursor-pointer text-emerald-200 hover:text-white"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Price Breakdown */}
                      <div className="space-y-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-xs">
                        <div className="flex justify-between text-slate-400">
                          <span>
                            {quantity} × {selectedTier.name}
                          </span>
                          <span className="tabular-nums">{formatINR(subtotal)}</span>
                        </div>
                        {discountAmount > 0 && (
                          <div className="flex justify-between text-emerald-300">
                            <span>Promo ({appliedPromo.code})</span>
                            <span className="tabular-nums">
                              -₹{discountAmount.toLocaleString("en-IN")}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between border-t border-white/10 pt-2 text-sm font-bold text-white">
                          <span>Total Payable</span>
                          <span className="tabular-nums">{formatINR(finalTotal)}</span>
                        </div>
                      </div>

                      {holdError && (
                        <div className="flex items-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200">
                          <AlertCircle className="h-4 w-4 shrink-0" />
                          <span>{holdError}</span>
                        </div>
                      )}

                      <SpatialButton
                        variant="accent"
                        className="w-full"
                        disabled={holding}
                        onClick={handleCreateHold}
                      >
                        <Lock className="h-4 w-4" />
                        {holding
                          ? "Locking Seats..."
                          : isAuthenticated
                          ? "Lock Seats for 10 Min & Checkout"
                          : "Sign In to Lock Seats"}
                      </SpatialButton>
                    </div>
                  )}
                </GlassPanel>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
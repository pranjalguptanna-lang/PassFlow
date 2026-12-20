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
import { useTheme } from "../../context/ThemeContext";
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
  const { isLight } = useTheme();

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

      <main className="mx-auto mt-6 max-w-6xl space-y-6 px-4">
        <Link
          to="/explore"
          className={`inline-flex items-center gap-2 rounded-full border-[1.5px] px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
            isLight
              ? "border-[#0F0F0F]/15 bg-white text-[#0F0F0F] hover:border-[#0F0F0F]"
              : "border-white/15 bg-[#18181D] text-white hover:border-white/40"
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Explore
        </Link>

        {loading ? (
          <div className="space-y-6">
            <SpatialSkeleton className="h-72 w-full" />
            <div className="grid gap-6 lg:grid-cols-3">
              <SpatialSkeleton className="h-72 lg:col-span-2" />
              <SpatialSkeleton className="h-72" />
            </div>
          </div>
        ) : error || !event ? (
          <GlassPanel tone="white" className="p-10 text-center">
            <p className="text-base font-bold text-[#F54E0B]">
              {error || "Event not found"}
            </p>
            <div className="mt-4">
              <Link to="/explore">
                <SpatialButton variant="primary" size="sm">
                  Return to Explore
                </SpatialButton>
              </Link>
            </div>
          </GlassPanel>
        ) : (
          <>
            {/* Hero Banner Card with thick white frame style */}
            <GlassPanel tone="white" className="overflow-hidden p-3 sm:p-4">
              <div className="relative h-60 w-full overflow-hidden rounded-[1.35rem] bg-[#5B1FD6] md:h-80">
                {event.bannerUrl ? (
                  <img
                    src={event.bannerUrl}
                    alt={event.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#5B1FD6]">
                    <Sparkles className="h-16 w-16 text-[#A3E000]/80" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F0F0F]/85 via-[#0F0F0F]/25 to-transparent" />

                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4 sm:bottom-6 sm:left-6 sm:right-6">
                  <div>
                    <div className="flex flex-wrap gap-2">
                      <SpatialBadge tone="orange">{event.category}</SpatialBadge>
                      <SpatialBadge tone="lime">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        HMAC-Signed QR Entry
                      </SpatialBadge>
                    </div>
                    <h1 className="mt-3 font-display text-3xl sm:text-5xl uppercase leading-none text-white">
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
                <div className="grid gap-4 sm:grid-cols-2">
                  <GlassPanel tone="lime" className="flex items-start gap-3 p-5">
                    <div className="rounded-2xl bg-[#0F0F0F] p-2.5 text-[#A3E000]">
                      <Calendar className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F0F0F]/70">
                        Starts
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-[#0F0F0F]">
                        {new Date(event.startDate).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-xs font-medium text-[#0F0F0F]/75">
                        <Clock className="h-3 w-3" />
                        Ends{" "}
                        {new Date(event.endDate).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                  </GlassPanel>

                  <GlassPanel tone="purple" className="flex items-start gap-3 p-5">
                    <div className="rounded-2xl bg-[#A3E000] p-2.5 text-[#0F0F0F]">
                      <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-white/75">
                        Venue
                      </p>
                      <p className="mt-0.5 text-sm font-extrabold text-white">
                        {event.venue?.name}
                      </p>
                      <p className="mt-1 text-xs font-medium text-white/80">
                        {event.venue?.address}, {event.venue?.city}
                      </p>
                    </div>
                  </GlassPanel>
                </div>

                <GlassPanel tone="white" className="p-6 sm:p-7">
                  <h2 className="font-display text-2xl uppercase">
                    About This <span className="text-[#5B1FD6]">Event</span>
                  </h2>
                  <p
                    className={`mt-4 whitespace-pre-line text-sm leading-relaxed ${
                      isLight ? "text-[#383838]" : "text-[#D4D4D8]"
                    }`}
                  >
                    {event.description}
                  </p>

                  {event.organizer && (
                    <div
                      className={`mt-6 flex items-center gap-3 border-t pt-5 ${
                        isLight ? "border-[#0F0F0F]/10" : "border-white/10"
                      }`}
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F54E0B] text-white">
                        <User className="h-5 w-5" />
                      </div>
                      <div>
                        <p
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            isLight ? "text-[#737373]" : "text-[#9CA3AF]"
                          }`}
                        >
                          Hosted by
                        </p>
                        <p className="text-sm font-extrabold">
                          {event.organizer.name}
                        </p>
                      </div>
                    </div>
                  )}
                </GlassPanel>
              </div>

              {/* Right: Sticky Ticket Tier Selector + Promo + Atomic Hold */}
              <div>
                <GlassPanel tone="white" className="sticky top-24 space-y-5 p-6">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl uppercase">
                      Select Passes
                    </h2>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#A3E000] text-[#0F0F0F]">
                      <Ticket className="h-4 w-4" />
                    </span>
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
                          className={`w-full cursor-pointer rounded-2xl border-2 p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                            active
                              ? "border-[#5B1FD6] bg-[#5B1FD6] text-white"
                              : isLight
                              ? "border-[#0F0F0F]/10 bg-[#F5F5F5] text-[#0F0F0F] hover:border-[#0F0F0F]"
                              : "border-white/10 bg-[#22222A] text-white hover:border-white/35"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-extrabold">
                                {tier.name}
                              </p>
                              {tier.description && (
                                <p
                                  className={`mt-0.5 text-xs ${
                                    active
                                      ? "text-white/80"
                                      : isLight
                                      ? "text-[#6E6E6E]"
                                      : "text-[#A1A1AA]"
                                  }`}
                                >
                                  {tier.description}
                                </p>
                              )}
                            </div>
                            <span className="font-display text-xl tabular-nums">
                              {formatINR(tier.price)}
                            </span>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between text-[11px] font-bold">
                            <span
                              className={
                                soldOut
                                  ? "text-[#F54E0B]"
                                  : active
                                  ? "text-[#A3E000]"
                                  : "text-[#5B1FD6]"
                              }
                            >
                              {soldOut
                                ? "Sold Out"
                                : `${tier.availableQuantity} of ${tier.totalQuantity} left`}
                            </span>
                            <span className="opacity-70">
                              Max {tier.maxPerOrder}/order
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {selectedTier && (
                    <div
                      className={`space-y-4 border-t pt-4 ${
                        isLight ? "border-[#0F0F0F]/10" : "border-white/10"
                      }`}
                    >
                      {/* Quantity Selector */}
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider">
                          Quantity
                        </span>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              handleQtyChange(Math.max(1, quantity - 1))
                            }
                            className={`cursor-pointer rounded-full border-[1.5px] p-1.5 transition ${
                              isLight
                                ? "border-[#0F0F0F]/20 hover:bg-[#0F0F0F] hover:text-white"
                                : "border-white/20 hover:bg-white hover:text-[#0F0F0F]"
                            }`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center font-display text-xl tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleQtyChange(
                                Math.min(maxSelectable, quantity + 1)
                              )
                            }
                            className={`cursor-pointer rounded-full border-[1.5px] p-1.5 transition ${
                              isLight
                                ? "border-[#0F0F0F]/20 hover:bg-[#0F0F0F] hover:text-white"
                                : "border-white/20 hover:bg-white hover:text-[#0F0F0F]"
                            }`}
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
                                    e.target.value
                                      .toUpperCase()
                                      .replace(/\s/g, "")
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
                            <p className="text-xs font-semibold text-[#F54E0B]">
                              {promoError}
                            </p>
                          )}

                          {appliedPromo && (
                            <div className="flex items-center justify-between rounded-2xl bg-[#A3E000] px-3.5 py-2.5 text-xs font-bold text-[#0F0F0F]">
                              <span className="flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {appliedPromo.code} saved ₹
                                {appliedPromo.discountAmount}
                              </span>
                              <button
                                type="button"
                                onClick={resetPromo}
                                className="cursor-pointer hover:opacity-70"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Price Breakdown */}
                      <div
                        className={`space-y-1.5 rounded-2xl p-4 text-xs font-medium ${
                          isLight ? "bg-[#F4F4F4]" : "bg-[#22222A]"
                        }`}
                      >
                        <div className="flex justify-between opacity-75">
                          <span>
                            {quantity} × {selectedTier.name}
                          </span>
                          <span className="tabular-nums">
                            {formatINR(subtotal)}
                          </span>
                        </div>
                        {discountAmount > 0 && (
                          <div className="flex justify-between font-bold text-[#5B1FD6]">
                            <span>Promo ({appliedPromo.code})</span>
                            <span className="tabular-nums">
                              -₹{discountAmount.toLocaleString("en-IN")}
                            </span>
                          </div>
                        )}
                        <div
                          className={`flex items-baseline justify-between border-t pt-2.5 ${
                            isLight ? "border-[#0F0F0F]/10" : "border-white/10"
                          }`}
                        >
                          <span className="text-xs font-bold uppercase tracking-wider">
                            Total Payable
                          </span>
                          <span className="font-display text-2xl tabular-nums">
                            {formatINR(finalTotal)}
                          </span>
                        </div>
                      </div>

                      {holdError && (
                        <div className="flex items-center gap-2 rounded-2xl bg-[#FFEBE3] px-3.5 py-2.5 text-xs font-bold text-[#C93600]">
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

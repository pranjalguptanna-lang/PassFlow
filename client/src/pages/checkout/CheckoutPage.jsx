import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
  Ticket,
  XCircle,
} from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialSkeleton,
} from "../../components/spatial/SpatialPrimitives";

const formatINR = (amount) =>
  amount === 0 ? "Free" : `₹${Number(amount).toLocaleString("en-IN")}`;

const formatCountdown = (seconds) => {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
};

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function CheckoutPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isLight } = useTheme();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [processingPay, setProcessingPay] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [devOrder, setDevOrder] = useState(null);

  useEffect(() => {
    const fetchBooking = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/bookings/${bookingId}`);
        const b = data.data.booking;
        setBooking(b);
        const diffSec = Math.floor(
          (new Date(b.holdExpiresAt).getTime() - Date.now()) / 1000
        );
        setSecondsLeft(Math.max(0, diffSec));
      } catch (err) {
        setError(err.response?.data?.message || "Could not load booking hold");
      } finally {
        setLoading(false);
      }
    };
    fetchBooking();
  }, [bookingId]);

  useEffect(() => {
    if (!booking || booking.status !== "HELD" || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [booking, secondsLeft > 0]);

  const handleReleaseHold = async () => {
    setCancelling(true);
    setError("");
    try {
      await api.post(`/bookings/${bookingId}/cancel`);
      navigate(
        booking?.event?.slug ? `/events/${booking.event.slug}` : "/explore"
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to release hold");
      setCancelling(false);
    }
  };

  const handleStartPayment = async () => {
    setError("");
    setProcessingPay(true);

    try {
      const { data } = await api.post("/payments/create-order", { bookingId });
      const orderData = data.data;

      if (orderData.mode === "FREE_CONFIRMED") {
        navigate(`/passes?confirmed=${bookingId}`, { replace: true });
        return;
      }

      if (orderData.mode === "DEV_SIMULATED") {
        setDevOrder(orderData);
        setProcessingPay(false);
        return;
      }

      if (orderData.mode === "RAZORPAY") {
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          setError(
            "Could not load Razorpay SDK. Check your internet connection."
          );
          setProcessingPay(false);
          return;
        }

        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: "PassFlow",
          description: `${orderData.eventTitle} · ${orderData.bookingCode}`,
          order_id: orderData.orderId,
          prefill: {
            name: user?.name || "",
            email: user?.email || "",
          },
          theme: { color: "#5B1FD6" },
          modal: {
            ondismiss: () => setProcessingPay(false),
          },
          handler: async (response) => {
            try {
              await api.post("/payments/verify", {
                bookingId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              navigate(`/passes?confirmed=${bookingId}`, { replace: true });
            } catch (verifyErr) {
              setError(
                verifyErr.response?.data?.message ||
                  "Payment verification failed"
              );
              setProcessingPay(false);
            }
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on("payment.failed", (resp) => {
          setError(resp.error?.description || "Payment failed");
          setProcessingPay(false);
        });
        rzp.open();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Could not initiate payment");
      setProcessingPay(false);
    }
  };

  const handleCompleteDevPayment = async () => {
    if (!devOrder) return;
    setError("");
    setProcessingPay(true);

    try {
      const fakePaymentId = `pay_dev_${Date.now()}`;
      await api.post("/payments/verify", {
        bookingId,
        razorpay_order_id: devOrder.orderId,
        razorpay_payment_id: fakePaymentId,
        razorpay_signature: "DEV_SIMULATED_SIG",
      });
      navigate(`/passes?confirmed=${bookingId}`, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Payment verification failed");
      setProcessingPay(false);
    }
  };

  const isExpired =
    booking?.status === "EXPIRED" ||
    (booking?.status === "HELD" && secondsLeft <= 0);
  const isUrgent = secondsLeft > 0 && secondsLeft <= 120;

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-6 max-w-3xl space-y-6 px-4">
        <Link
          to={
            booking?.event?.slug ? `/events/${booking.event.slug}` : "/explore"
          }
          className={`inline-flex items-center gap-2 rounded-full border-[1.5px] px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
            isLight
              ? "border-[#0F0F0F]/15 bg-white text-[#0F0F0F] hover:border-[#0F0F0F]"
              : "border-white/15 bg-[#18181D] text-white hover:border-white/40"
          }`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Event
        </Link>

        {loading ? (
          <SpatialSkeleton className="h-96 w-full" />
        ) : error && !booking ? (
          <GlassPanel tone="white" className="p-10 text-center">
            <AlertCircle className="mx-auto h-9 w-9 text-[#F54E0B]" />
            <p className="mt-3 text-sm font-bold text-[#F54E0B]">{error}</p>
          </GlassPanel>
        ) : (
          <GlassPanel tone="white" className="space-y-6 p-6 sm:p-8">
            {/* Top Status & Live Timer */}
            <div
              className={`flex flex-wrap items-center justify-between gap-4 border-b pb-5 ${
                isLight ? "border-[#0F0F0F]/10" : "border-white/10"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <SpatialBadge tone="purple">
                    {booking.bookingCode}
                  </SpatialBadge>
                  <SpatialBadge
                    tone={
                      booking.status === "CONFIRMED"
                        ? "lime"
                        : isExpired || booking.status === "CANCELLED"
                        ? "orange"
                        : "ink"
                    }
                  >
                    {isExpired ? "HOLD EXPIRED" : booking.status}
                  </SpatialBadge>
                </div>
                <h1 className="mt-3 font-display text-3xl sm:text-4xl uppercase leading-none">
                  {booking.event?.title}
                </h1>
              </div>

              {booking.status === "HELD" && !isExpired && (
                <div
                  className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-white ${
                    isUrgent ? "bg-[#F54E0B]" : "bg-[#5B1FD6]"
                  }`}
                >
                  <Clock className="h-5 w-5 text-[#A3E000]" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                      Seat Hold Timer
                    </p>
                    <p className="font-display text-2xl leading-none tabular-nums">
                      {formatCountdown(secondsLeft)}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-2xl bg-[#FFEBE3] px-4 py-3 text-xs font-bold text-[#C93600]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Event Info */}
            <div
              className={`grid gap-3 rounded-2xl p-4 text-xs font-bold sm:grid-cols-2 ${
                isLight ? "bg-[#F4F4F4]" : "bg-[#22222A]"
              }`}
            >
              <p className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#F54E0B]" />
                <span>
                  {booking.event?.startDate
                    ? new Date(booking.event.startDate).toLocaleString(
                        "en-IN",
                        {
                          dateStyle: "medium",
                          timeStyle: "short",
                        }
                      )
                    : "TBA"}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#5B1FD6]" />
                <span>
                  {booking.event?.venue?.name}, {booking.event?.venue?.city}
                </span>
              </p>
            </div>

            {/* Order Summary */}
            <div
              className={`space-y-3 rounded-2xl border-2 p-5 text-sm ${
                isLight
                  ? "border-[#0F0F0F]/10 bg-white"
                  : "border-white/10 bg-[#22222A]"
              }`}
            >
              <div className="flex justify-between font-medium">
                <span>
                  {booking.quantity} × {booking.tierName} (
                  {formatINR(booking.unitPrice)})
                </span>
                <span className="font-bold tabular-nums">
                  {formatINR(booking.subtotal)}
                </span>
              </div>

              {booking.promoCode && (
                <div className="flex justify-between font-bold text-[#5B1FD6]">
                  <span className="flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" />
                    Promo ({booking.promoCode})
                  </span>
                  <span className="tabular-nums">
                    -₹{booking.discountAmount.toLocaleString("en-IN")}
                  </span>
                </div>
              )}

              <div
                className={`flex items-baseline justify-between border-t pt-3 ${
                  isLight ? "border-[#0F0F0F]/10" : "border-white/10"
                }`}
              >
                <span className="text-xs font-bold uppercase tracking-wider">
                  Total Amount
                </span>
                <span className="font-display text-3xl tabular-nums">
                  {formatINR(booking.totalAmount)}
                </span>
              </div>
            </div>

            {/* Action Area */}
            {booking.status === "CONFIRMED" ? (
              <div className="space-y-4 rounded-2xl bg-[#A3E000] p-6 text-center text-[#0F0F0F]">
                <CheckCircle2 className="mx-auto h-10 w-10" />
                <p className="text-sm font-bold">
                  Booking confirmed! Your HMAC-SHA256 QR passes are ready.
                </p>
                <Link to="/passes">
                  <SpatialButton variant="primary" size="md">
                    <Ticket className="h-4 w-4" />
                    Open My Pass Vault
                  </SpatialButton>
                </Link>
              </div>
            ) : isExpired ? (
              <div className="space-y-4 rounded-2xl bg-[#FFEBE3] p-6 text-center text-[#C93600]">
                <p className="text-sm font-bold">
                  Your 10-minute seat hold has expired and seats have been released back to the pool.
                </p>
                <Link to={`/events/${booking.event?.slug || ""}`}>
                  <SpatialButton variant="accent" size="md">
                    Select Seats Again
                  </SpatialButton>
                </Link>
              </div>
            ) : booking.status === "HELD" ? (
              <div className="space-y-4">
                <div
                  className={`flex items-center gap-2 text-xs font-medium ${
                    isLight ? "text-[#525252]" : "text-[#A1A1AA]"
                  }`}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#5B1FD6]" />
                  <span>
                    Seats are atomically locked for you. Confirm payment to mint tamper-proof QR passes &amp; receive your ticket email.
                  </span>
                </div>

                {devOrder ? (
                  <div className="space-y-4 rounded-2xl bg-[#5B1FD6] p-5 text-white">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <SpatialBadge tone="lime">
                        <Sparkles className="h-3.5 w-3.5" />
                        Local Dev Payment Simulator
                      </SpatialBadge>
                      <span className="font-mono text-[11px] text-white/80">
                        {devOrder.orderId}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-white/85">
                      Razorpay API keys aren&apos;t set in{" "}
                      <code className="rounded bg-white/15 px-1.5 py-0.5 text-[#A3E000]">
                        server/.env
                      </code>{" "}
                      yet, so PassFlow opened the local sandbox simulator. Clicking confirm executes the exact same ACID transaction, HMAC-SHA256 QR minting, and Gmail ticket delivery.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <SpatialButton
                        variant="lime"
                        className="flex-1"
                        disabled={processingPay}
                        onClick={handleCompleteDevPayment}
                      >
                        <Lock className="h-4 w-4" />
                        {processingPay
                          ? "Minting QR Passes..."
                          : `Simulate Paid (${formatINR(booking.totalAmount)}) & Mint Passes`}
                      </SpatialButton>
                      <SpatialButton
                        variant="white"
                        disabled={processingPay}
                        onClick={() => setDevOrder(null)}
                      >
                        Back
                      </SpatialButton>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-3">
                    <SpatialButton
                      variant="accent"
                      size="lg"
                      className="flex-1"
                      disabled={processingPay}
                      onClick={handleStartPayment}
                    >
                      <CreditCard className="h-4 w-4" />
                      {processingPay
                        ? "Initializing Checkout..."
                        : booking.totalAmount === 0
                        ? "Confirm Free Pass"
                        : `Pay ${formatINR(booking.totalAmount)} & Mint QR Passes`}
                    </SpatialButton>

                    <SpatialButton
                      variant="danger"
                      size="lg"
                      disabled={cancelling || processingPay}
                      onClick={handleReleaseHold}
                    >
                      <XCircle className="h-4 w-4" />
                      {cancelling ? "Releasing..." : "Cancel Hold"}
                    </SpatialButton>
                  </div>
                )}
              </div>
            ) : null}
          </GlassPanel>
        )}
      </main>
    </div>
  );
}

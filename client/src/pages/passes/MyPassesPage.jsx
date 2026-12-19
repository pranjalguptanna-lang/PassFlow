import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  MapPin,
  Maximize2,
  QrCode,
  ShieldCheck,
  Ticket,
  X,
} from "lucide-react";
import api from "../../lib/api";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialSkeleton,
} from "../../components/spatial/SpatialPrimitives";

const STATUS_TONES = {
  VALID: "emerald",
  CHECKED_IN: "indigo",
  CANCELLED: "rose",
  REFUNDED: "rose",
};

export default function MyPassesPage() {
  const [searchParams] = useSearchParams();
  const justConfirmedId = searchParams.get("confirmed");

  const [passes, setPasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePass, setActivePass] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    const fetchPasses = async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/passes/me");
        setPasses(data.data?.passes || []);
      } catch {
        setPasses([]);
      } finally {
        setLoading(false);
      }
    };
    fetchPasses();
  }, []);

  const handleDownloadQr = (pass) => {
    if (!pass?.qrDataUrl) return;
    const link = document.createElement("a");
    link.href = pass.qrDataUrl;
    link.download = `${pass.passCode}.png`;
    link.click();
  };

  const handleCopyToken = async (pass) => {
    try {
      await navigator.clipboard.writeText(pass.qrToken);
      setCopiedId(pass._id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-10 max-w-6xl space-y-7 px-4">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <SpatialBadge tone="emerald">
              <ShieldCheck className="h-3.5 w-3.5" />
              HMAC-SHA256 Signed Pass Vault
            </SpatialBadge>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
              My Passes
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Present any QR pass at the event check-in gate for instant cryptographic verification.
            </p>
          </div>

          <Link to="/explore">
            <SpatialButton variant="glass" size="sm">
              <Compass className="h-4 w-4" />
              Explore More Events
            </SpatialButton>
          </Link>
        </div>

        {/* Post-Checkout Confirmation Banner */}
        {justConfirmedId && (
          <GlassPanel
            level="elevated"
            className="flex flex-wrap items-center justify-between gap-4 border-emerald-400/30 bg-emerald-500/10 p-5"
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-300" />
              <div>
                <p className="text-sm font-semibold text-white">
                  Payment Verified &amp; Passes Minted!
                </p>
                <p className="text-xs text-emerald-200/80">
                  We&apos;ve also emailed your QR tickets to your inbox.
                </p>
              </div>
            </div>
            <SpatialBadge tone="emerald">Live in Vault</SpatialBadge>
          </GlassPanel>
        )}

        {/* Passes Grid */}
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2">
            <SpatialSkeleton className="h-64 w-full rounded-3xl" />
            <SpatialSkeleton className="h-64 w-full rounded-3xl" />
          </div>
        ) : passes.length === 0 ? (
          <GlassPanel level="window" className="p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
              <Ticket className="h-7 w-7 text-indigo-300" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-white">
              Your Pass Vault is empty
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Book tickets to any live event and your tamper-proof QR passes will appear right here.
            </p>
            <div className="mt-5">
              <Link to="/explore">
                <SpatialButton variant="accent" size="sm">
                  Browse Live Events
                </SpatialButton>
              </Link>
            </div>
          </GlassPanel>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {passes.map((pass) => (
              <motion.div
                key={pass._id}
                whileHover={{ y: -4, scale: 1.01 }}
                transition={{ type: "spring", stiffness: 280, damping: 22 }}
              >
                <GlassPanel
                  level="elevated"
                  className="relative overflow-hidden p-6"
                >
                  {/* Subtle Top Specular Glow */}
                  <div className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full bg-indigo-500/20 blur-3xl" />

                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    {/* Left: Pass Metadata */}
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <SpatialBadge tone={STATUS_TONES[pass.status] || "neutral"}>
                          {pass.status === "CHECKED_IN"
                            ? "Checked In"
                            : pass.status === "VALID"
                            ? "Valid Pass"
                            : pass.status}
                        </SpatialBadge>
                        <SpatialBadge tone="indigo">
                          {pass.tierName} · Seat #{pass.seatNumber}
                        </SpatialBadge>
                      </div>

                      <div>
                        <h3 className="truncate text-lg font-bold tracking-tight text-white">
                          {pass.event?.title || "PassFlow Event"}
                        </h3>
                        <p className="mt-0.5 font-mono text-xs text-indigo-300">
                          {pass.passCode}
                        </p>
                      </div>

                      <div className="space-y-1 text-xs text-slate-300">
                        {pass.event?.startDate && (
                          <p className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-300" />
                            <span>
                              {new Date(pass.event.startDate).toLocaleString(
                                "en-IN",
                                {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                }
                              )}
                            </span>
                          </p>
                        )}
                        {pass.event?.venue && (
                          <p className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                            <span className="truncate">
                              {pass.event.venue.name}, {pass.event.venue.city}
                            </span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <SpatialButton
                          variant="glass"
                          size="sm"
                          onClick={() => setActivePass(pass)}
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                          Expand QR
                        </SpatialButton>
                        <SpatialButton
                          variant="glass"
                          size="sm"
                          onClick={() => handleDownloadQr(pass)}
                        >
                          <Download className="h-3.5 w-3.5" />
                          PNG
                        </SpatialButton>
                        <SpatialButton
                          variant="glass"
                          size="sm"
                          onClick={() => handleCopyToken(pass)}
                        >
                          {copiedId === pass._id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-300" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Token
                            </>
                          )}
                        </SpatialButton>
                      </div>
                    </div>

                    {/* Right: Crisp White-Backed QR Code */}
                    <button
                      type="button"
                      onClick={() => setActivePass(pass)}
                      title="Tap to enlarge for gate scanning"
                      className="mx-auto shrink-0 cursor-pointer rounded-2xl border border-white/20 bg-white p-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.45)] transition hover:scale-105 sm:mx-0"
                    >
                      {pass.qrDataUrl ? (
                        <img
                          src={pass.qrDataUrl}
                          alt={`QR for ${pass.passCode}`}
                          className="h-28 w-28 object-contain"
                        />
                      ) : (
                        <div className="flex h-28 w-28 items-center justify-center text-slate-900">
                          <QrCode className="h-12 w-12" />
                        </div>
                      )}
                    </button>
                  </div>

                  {/* Footer Strip */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-400">
                    <span>Holder: {pass.attendeeName}</span>
                    {pass.checkedInAt ? (
                      <span className="text-indigo-300">
                        Scanned{" "}
                        {new Date(pass.checkedInAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    ) : (
                      <span className="text-emerald-300/90">
                        Ready for Gate Check-in
                      </span>
                    )}
                  </div>
                </GlassPanel>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* Fullscreen Gate QR Modal */}
      <AnimatePresence>
        {activePass && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActivePass(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xl"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm"
            >
              <GlassPanel level="elevated" className="relative p-6 text-center">
                <button
                  type="button"
                  onClick={() => setActivePass(null)}
                  className="absolute top-4 right-4 cursor-pointer rounded-full border border-white/15 bg-white/10 p-1.5 text-slate-200 hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </button>

                <SpatialBadge tone={STATUS_TONES[activePass.status] || "emerald"}>
                  {activePass.tierName} · Seat #{activePass.seatNumber}
                </SpatialBadge>
                <h2 className="mt-3 text-lg font-bold text-white">
                  {activePass.event?.title}
                </h2>
                <p className="mt-0.5 font-mono text-xs text-indigo-300">
                  {activePass.passCode}
                </p>

                <div className="mx-auto my-5 inline-block rounded-3xl bg-white p-4 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
                  <img
                    src={activePass.qrDataUrl}
                    alt={activePass.passCode}
                    className="h-60 w-60 object-contain"
                  />
                </div>

                <p className="text-xs text-slate-400">
                  Attendee: <span className="text-slate-200">{activePass.attendeeName}</span>
                </p>

                <div className="mt-5 flex justify-center gap-2">
                  <SpatialButton
                    variant="primary"
                    size="sm"
                    onClick={() => handleDownloadQr(activePass)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download QR PNG
                  </SpatialButton>
                  <SpatialButton
                    variant="glass"
                    size="sm"
                    onClick={() => handleCopyToken(activePass)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedId === activePass._id ? "Copied!" : "Copy Token"}
                  </SpatialButton>
                </div>
              </GlassPanel>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
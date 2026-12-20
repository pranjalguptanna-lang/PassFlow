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
import { useTheme } from "../../context/ThemeContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  PopSticker,
  SpatialBadge,
  SpatialButton,
  SpatialSkeleton,
} from "../../components/spatial/SpatialPrimitives";

const STATUS_TONES = {
  VALID: "lime",
  CHECKED_IN: "purple",
  CANCELLED: "orange",
  REFUNDED: "orange",
};

const PASS_STRIP_COLORS = ["bg-[#5B1FD6]", "bg-[#F54E0B]", "bg-[#A3E000]"];

export default function MyPassesPage() {
  const [searchParams] = useSearchParams();
  const justConfirmedId = searchParams.get("confirmed");
  const { isLight } = useTheme();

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

      <main className="mx-auto mt-8 max-w-6xl space-y-6 px-4">
        {/* Header Bento */}
        <GlassPanel tone="white" className="flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8">
          <div>
            <SpatialBadge tone="lime">
              <ShieldCheck className="h-3.5 w-3.5" />
              HMAC-SHA256 Signed Pass Vault
            </SpatialBadge>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl uppercase leading-none">
              MY{" "}
              <PopSticker tone="purple" rotate="-rotate-2">
                PASSES
              </PopSticker>
            </h1>
            <p
              className={`mt-2.5 text-sm ${
                isLight ? "text-[#525252]" : "text-[#A1A1AA]"
              }`}
            >
              Present any QR pass at the event check-in gate for instant cryptographic verification.
            </p>
          </div>

          <Link to="/explore">
            <SpatialButton variant="primary" size="md">
              <Compass className="h-4 w-4" />
              Explore More Events
            </SpatialButton>
          </Link>
        </GlassPanel>

        {/* Post-Checkout Confirmation Banner */}
        {justConfirmedId && (
          <GlassPanel
            tone="lime"
            className="flex flex-wrap items-center justify-between gap-4 p-5"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0F0F0F] text-[#A3E000]">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="font-display text-xl uppercase text-[#0F0F0F]">
                  Payment Verified &amp; Passes Minted!
                </p>
                <p className="text-xs font-medium text-[#0F0F0F]/80">
                  We&apos;ve also emailed your QR tickets to your inbox.
                </p>
              </div>
            </div>
            <SpatialBadge tone="ink">Live in Vault</SpatialBadge>
          </GlassPanel>
        )}

        {/* Passes Grid */}
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2">
            <SpatialSkeleton className="h-64 w-full" />
            <SpatialSkeleton className="h-64 w-full" />
          </div>
        ) : passes.length === 0 ? (
          <GlassPanel tone="white" className="p-12 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5B1FD6] text-white">
              <Ticket className="h-8 w-8" />
            </div>
            <h2 className="mt-5 font-display text-3xl uppercase">
              Your Pass Vault is empty
            </h2>
            <p
              className={`mx-auto mt-2 max-w-md text-sm ${
                isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
              }`}
            >
              Book tickets to any live event and your tamper-proof QR passes will appear right here.
            </p>
            <div className="mt-6">
              <Link to="/explore">
                <SpatialButton variant="accent" size="md">
                  Browse Live Events
                </SpatialButton>
              </Link>
            </div>
          </GlassPanel>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {passes.map((pass, idx) => (
              <motion.div
                key={pass._id}
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 320, damping: 24 }}
              >
                <GlassPanel tone="white" className="overflow-hidden">
                  {/* Bold Pop Top Strip */}
                  <div
                    className={`h-2.5 w-full ${
                      PASS_STRIP_COLORS[idx % PASS_STRIP_COLORS.length]
                    }`}
                  />

                  <div className="p-6">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                      {/* Left: Pass Metadata */}
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <SpatialBadge
                            tone={STATUS_TONES[pass.status] || "neutral"}
                          >
                            {pass.status === "CHECKED_IN"
                              ? "Checked In"
                              : pass.status === "VALID"
                              ? "Valid Pass"
                              : pass.status}
                          </SpatialBadge>
                          <SpatialBadge tone="neutral">
                            {pass.tierName} · Seat #{pass.seatNumber}
                          </SpatialBadge>
                        </div>

                        <div>
                          <h3 className="truncate font-display text-2xl uppercase leading-tight">
                            {pass.event?.title || "PassFlow Event"}
                          </h3>
                          <p className="mt-0.5 font-mono text-xs font-bold text-[#5B1FD6]">
                            {pass.passCode}
                          </p>
                        </div>

                        <div
                          className={`space-y-1 text-xs font-medium ${
                            isLight ? "text-[#525252]" : "text-[#A1A1AA]"
                          }`}
                        >
                          {pass.event?.startDate && (
                            <p className="flex items-center gap-2">
                              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#F54E0B]" />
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
                              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5B1FD6]" />
                              <span className="truncate">
                                {pass.event.venue.name}, {pass.event.venue.city}
                              </span>
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 pt-1">
                          <SpatialButton
                            variant="primary"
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
                                <Check className="h-3.5 w-3.5 text-[#5B1FD6]" />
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

                      {/* Right: Crisp Pure-White Scannable QR Box */}
                      <button
                        type="button"
                        onClick={() => setActivePass(pass)}
                        title="Tap to enlarge for gate scanning"
                        className="mx-auto shrink-0 cursor-pointer rounded-2xl border-2 border-[#0F0F0F]/15 bg-white p-2.5 transition hover:scale-105 sm:mx-0"
                      >
                        {pass.qrDataUrl ? (
                          <img
                            src={pass.qrDataUrl}
                            alt={`QR for ${pass.passCode}`}
                            className="h-28 w-28 object-contain"
                          />
                        ) : (
                          <div className="flex h-28 w-28 items-center justify-center text-[#0F0F0F]">
                            <QrCode className="h-12 w-12" />
                          </div>
                        )}
                      </button>
                    </div>

                    {/* Footer Strip */}
                    <div
                      className={`mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed pt-3 text-[11px] font-bold ${
                        isLight
                          ? "border-[#0F0F0F]/15 text-[#6E6E6E]"
                          : "border-white/15 text-[#9CA3AF]"
                      }`}
                    >
                      <span>Holder: {pass.attendeeName}</span>
                      {pass.checkedInAt ? (
                        <span className="text-[#5B1FD6]">
                          Scanned{" "}
                          {new Date(pass.checkedInAt).toLocaleTimeString(
                            "en-IN",
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </span>
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-wider ${
                            isLight
                              ? "bg-[#A3E000] text-[#0F0F0F]"
                              : "bg-[#A3E000] text-[#0F0F0F]"
                          }`}
                        >
                          Ready for Gate
                        </span>
                      )}
                    </div>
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F0F0F]/75 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ type: "spring", stiffness: 360, damping: 26 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm"
            >
              <GlassPanel
                tone="white"
                className="relative border-2 border-[#0F0F0F] p-6 text-center"
              >
                <button
                  type="button"
                  onClick={() => setActivePass(null)}
                  className="absolute top-4 right-4 cursor-pointer rounded-full border border-[#0F0F0F]/15 p-1.5 transition hover:bg-[#0F0F0F] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>

                <SpatialBadge
                  tone={STATUS_TONES[activePass.status] || "lime"}
                >
                  {activePass.tierName} · Seat #{activePass.seatNumber}
                </SpatialBadge>
                <h2 className="mt-3 font-display text-2xl uppercase">
                  {activePass.event?.title}
                </h2>
                <p className="mt-0.5 font-mono text-xs font-bold text-[#5B1FD6]">
                  {activePass.passCode}
                </p>

                {/* Pure white QR frame so camera scanners always work */}
                <div className="mx-auto my-5 inline-block rounded-3xl border-2 border-[#0F0F0F]/12 bg-white p-4">
                  <img
                    src={activePass.qrDataUrl}
                    alt={activePass.passCode}
                    className="h-60 w-60 object-contain"
                  />
                </div>

                <p className="text-xs font-semibold opacity-75">
                  Attendee: {activePass.attendeeName}
                </p>

                <div className="mt-5 flex justify-center gap-2">
                  <SpatialButton
                    variant="purple"
                    size="sm"
                    onClick={() => handleDownloadQr(activePass)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PNG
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

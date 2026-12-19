import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Html5Qrcode } from "html5-qrcode";
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Download,
  KeyRound,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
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

const VERDICT_STYLES = {
  ADMITTED: {
    border: "border-emerald-400/50 bg-emerald-500/15",
    badge: "emerald",
    label: "ENTRY GRANTED",
    icon: CheckCircle2,
    iconColor: "text-emerald-300",
  },
  ALREADY_CHECKED_IN: {
    border: "border-amber-400/50 bg-amber-500/15",
    badge: "amber",
    label: "DUPLICATE SCAN",
    icon: ShieldAlert,
    iconColor: "text-amber-300",
  },
  INVALID_SIGNATURE: {
    border: "border-rose-400/50 bg-rose-500/15",
    badge: "rose",
    label: "TAMPERED QR",
    icon: XCircle,
    iconColor: "text-rose-300",
  },
  WRONG_EVENT: {
    border: "border-rose-400/50 bg-rose-500/15",
    badge: "rose",
    label: "WRONG EVENT",
    icon: XCircle,
    iconColor: "text-rose-300",
  },
  NOT_FOUND: {
    border: "border-rose-400/50 bg-rose-500/15",
    badge: "rose",
    label: "PASS NOT FOUND",
    icon: AlertCircle,
    iconColor: "text-rose-300",
  },
  REVOKED: {
    border: "border-rose-400/50 bg-rose-500/15",
    badge: "rose",
    label: "PASS REVOKED",
    icon: XCircle,
    iconColor: "text-rose-300",
  },
};

export default function EventCheckinPage() {
  const { eventId } = useParams();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  // Scanner state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [manualInput, setManualInput] = useState("");
  const [scanning, setScanning] = useState(false);
  const [verdict, setVerdict] = useState(null);

  // Roster filter state
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const scannerRef = useRef(null);
  const lastScanRef = useRef({ token: "", ts: 0 });
  const scannerRegionId = "passflow-qr-reader";

  const loadSummary = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setPageError("");
      try {
        const { data } = await api.get(`/checkin/event/${eventId}/summary`);
        setSummary(data.data);
      } catch (err) {
        setPageError(
          err.response?.data?.message || "Could not load check-in analytics"
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [eventId]
  );

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const stopCamera = useCallback(async () => {
    if (!scannerRef.current) return;
    try {
      const state = scannerRef.current.getState?.();
      if (state === 2 || state === 3) {
        await scannerRef.current.stop();
      }
      await scannerRef.current.clear();
    } catch {
      // Safe cleanup ignore
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const submitScan = useCallback(
    async ({ qrToken = "", passCode = "" }) => {
      if (!qrToken && !passCode) return;
      setScanning(true);
      try {
        const { data } = await api.post("/checkin/scan", {
          eventId,
          qrToken,
          passCode,
        });
        setVerdict({
          verdict: data.verdict || "ADMITTED",
          message: data.message,
          pass: data.data?.pass || null,
          scannedAt: new Date(),
        });
        await loadSummary(true);
      } catch (err) {
        const resp = err.response?.data;
        setVerdict({
          verdict: resp?.verdict || "NOT_FOUND",
          message: resp?.message || "Verification failed",
          pass: resp?.data?.pass || null,
          scannedAt: new Date(),
        });
      } finally {
        setScanning(false);
      }
    },
    [eventId, loadSummary]
  );

  const startCamera = async () => {
    setCameraError("");
    if (cameraActive) return;

    try {
      setCameraActive(true);
      // Wait a tick for the scanner DOM container to mount
      await new Promise((r) => setTimeout(r, 80));

      const qrScanner = new Html5Qrcode(scannerRegionId);
      scannerRef.current = qrScanner;

      await qrScanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          const now = Date.now();
          const trimmed = decodedText.trim();
          // 2.5s cooldown on identical QR to prevent rapid-fire duplicate hits
          if (
            lastScanRef.current.token === trimmed &&
            now - lastScanRef.current.ts < 2500
          ) {
            return;
          }
          lastScanRef.current = { token: trimmed, ts: now };
          submitScan({ qrToken: trimmed });
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
    } catch (err) {
      setCameraError(
        err?.message ||
          "Camera permission denied or no webcam found. Use Manual Pass / Token verification below."
      );
      await stopCamera();
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    const trimmed = manualInput.trim();
    if (!trimmed) return;

    // Auto-detect full signed QR token (4 dot-separated segments) vs short passCode
    if (trimmed.split(".").length === 4) {
      await submitScan({ qrToken: trimmed });
    } else {
      await submitScan({ passCode: trimmed.toUpperCase() });
    }
    setManualInput("");
  };

  const handleExportCsv = () => {
    if (!summary?.passes?.length) return;

    const headers = [
      "Pass Code",
      "Attendee Name",
      "Attendee Email",
      "Tier",
      "Seat #",
      "Status",
      "Checked In At",
      "Booking Code",
    ];

    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const rows = summary.passes.map((p) => [
      p.passCode,
      p.attendeeName,
      p.attendeeEmail,
      p.tierName,
      p.seatNumber,
      p.status,
      p.checkedInAt ? new Date(p.checkedInAt).toISOString() : "",
      p.booking?.bookingCode || "",
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${summary.event?.slug || "event"}-attendees.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredPasses = (summary?.passes || []).filter((p) => {
    if (statusFilter !== "ALL" && p.status !== statusFilter) return false;
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      p.attendeeName?.toLowerCase().includes(q) ||
      p.attendeeEmail?.toLowerCase().includes(q) ||
      p.passCode?.toLowerCase().includes(q) ||
      p.tierName?.toLowerCase().includes(q)
    );
  });

  const activeStyle = verdict
    ? VERDICT_STYLES[verdict.verdict] || VERDICT_STYLES.NOT_FOUND
    : null;
  const VerdictIcon = activeStyle?.icon;

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-8 max-w-6xl space-y-6 px-4">
        {/* Top Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/organizer/studio"
              className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 transition hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Organizer Studio
            </Link>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <SpatialBadge tone="emerald">
                <ShieldCheck className="h-3.5 w-3.5" />
                Live Gate Check-in Console
              </SpatialBadge>
              {summary?.event?.venue?.city && (
                <SpatialBadge tone="neutral">
                  {summary.event.venue.name}, {summary.event.venue.city}
                </SpatialBadge>
              )}
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white md:text-3xl">
              {summary?.event?.title || "Event Gate Scanner"}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SpatialButton
              variant="glass"
              size="sm"
              onClick={() => loadSummary(true)}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </SpatialButton>
            <SpatialButton
              variant="primary"
              size="sm"
              disabled={!summary?.passes?.length}
              onClick={handleExportCsv}
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </SpatialButton>
          </div>
        </div>

        {pageError && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{pageError}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <SpatialSkeleton key={i} className="h-24 w-full rounded-3xl" />
              ))}
            </div>
            <SpatialSkeleton className="h-80 w-full rounded-3xl" />
          </div>
        ) : (
          summary && (
            <>
              {/* Live Check-in KPI Strip */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Issued Passes",
                    value: summary.metrics.totalIssued,
                    icon: QrCode,
                    tone: "text-indigo-300",
                  },
                  {
                    label: "Checked In",
                    value: summary.metrics.checkedInCount,
                    icon: CheckCircle2,
                    tone: "text-emerald-300",
                  },
                  {
                    label: "Pending Arrival",
                    value: summary.metrics.pendingCount,
                    icon: Clock,
                    tone: "text-amber-300",
                  },
                  {
                    label: "Check-in Rate",
                    value: `${summary.metrics.checkInRate}%`,
                    icon: Users,
                    tone: "text-cyan-300",
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <GlassPanel key={kpi.label} level="window" className="p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-slate-400">
                          {kpi.label}
                        </span>
                        <Icon className={`h-4 w-4 ${kpi.tone}`} />
                      </div>
                      <p className="mt-3 text-2xl font-bold text-white tabular-nums">
                        {kpi.value}
                      </p>
                    </GlassPanel>
                  );
                })}
              </div>

              {/* 2-Column Scanner & Live Verdict + Tier Analytics */}
              <div className="grid gap-6 lg:grid-cols-5">
                {/* Left: Camera + Manual Scanner */}
                <GlassPanel
                  level="elevated"
                  className="space-y-5 p-6 lg:col-span-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-white">
                        QR Gate Scanner
                      </h2>
                      <p className="text-xs text-slate-400">
                        Verify HMAC-SHA256 QR signatures via camera or manual lookup.
                      </p>
                    </div>

                    {cameraActive ? (
                      <SpatialButton
                        variant="danger"
                        size="sm"
                        onClick={stopCamera}
                      >
                        <CameraOff className="h-3.5 w-3.5" />
                        Stop Camera
                      </SpatialButton>
                    ) : (
                      <SpatialButton
                        variant="accent"
                        size="sm"
                        onClick={startCamera}
                      >
                        <Camera className="h-3.5 w-3.5" />
                        Start Camera
                      </SpatialButton>
                    )}
                  </div>

                  {/* Camera Viewport */}
                  <div className="overflow-hidden rounded-2xl border border-white/12 bg-slate-950/70">
                    {cameraActive ? (
                      <div id={scannerRegionId} className="w-full" />
                    ) : (
                      <div className="flex h-52 flex-col items-center justify-center p-6 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
                          <QrCode className="h-6 w-6 text-indigo-300" />
                        </div>
                        <p className="mt-3 text-sm font-medium text-slate-200">
                          Camera Scanner Ready
                        </p>
                        <p className="mt-1 max-w-xs text-xs text-slate-400">
                          Click <strong>Start Camera</strong> to scan attendee QR passes live, or paste a copied token/pass code below.
                        </p>
                      </div>
                    )}
                  </div>

                  {cameraError && (
                    <div className="flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/15 px-3.5 py-2.5 text-xs text-amber-100">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{cameraError}</span>
                    </div>
                  )}

                  {/* Manual Pass Code / Signed QR Token Fallback */}
                  <form
                    onSubmit={handleManualSubmit}
                    className="space-y-2 border-t border-white/10 pt-4"
                  >
                    <label className="block text-xs font-medium text-slate-300">
                      Manual Pass Code or Signed QR Token
                    </label>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <SpatialInput
                          icon={KeyRound}
                          placeholder="e.g. PF-2026-12C1AB or paste full QR token..."
                          value={manualInput}
                          onChange={(e) => setManualInput(e.target.value)}
                        />
                      </div>
                      <SpatialButton
                        type="submit"
                        variant="primary"
                        disabled={scanning || !manualInput.trim()}
                      >
                        {scanning ? "Checking..." : "Verify"}
                      </SpatialButton>
                    </div>
                  </form>
                </GlassPanel>

                {/* Right: Live Verdict + Tier Breakdown */}
                <div className="space-y-6 lg:col-span-2">
                  {/* Gate Verdict Card */}
                  <GlassPanel level="elevated" className="p-6">
                    <h2 className="text-sm font-semibold text-white">
                      Latest Gate Verdict
                    </h2>

                    <AnimatePresence mode="wait">
                      {verdict && activeStyle ? (
                        <motion.div
                          key={verdict.scannedAt?.getTime()}
                          initial={{ opacity: 0, y: 8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2 }}
                          className={`mt-4 space-y-3 rounded-2xl border p-4 ${activeStyle.border}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <SpatialBadge tone={activeStyle.badge}>
                              {activeStyle.label}
                            </SpatialBadge>
                            {VerdictIcon && (
                              <VerdictIcon
                                className={`h-5 w-5 ${activeStyle.iconColor}`}
                              />
                            )}
                          </div>

                          <p className="text-sm font-semibold text-white">
                            {verdict.message}
                          </p>

                          {verdict.pass && (
                            <div className="space-y-1 rounded-xl border border-white/10 bg-slate-950/40 p-3 text-xs text-slate-200">
                              <p className="font-semibold text-white">
                                {verdict.pass.attendeeName}
                              </p>
                              <p className="text-slate-400">
                                {verdict.pass.attendeeEmail}
                              </p>
                              <p className="font-mono text-[11px] text-indigo-300">
                                {verdict.pass.passCode} · {verdict.pass.tierName} ·
                                Seat #{verdict.pass.seatNumber}
                              </p>
                              {verdict.pass.checkedInAt && (
                                <p className="text-[11px] text-slate-400">
                                  Checked in at{" "}
                                  {new Date(
                                    verdict.pass.checkedInAt
                                  ).toLocaleTimeString("en-IN", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    second: "2-digit",
                                  })}
                                  {verdict.pass.checkedInBy?.name
                                    ? ` by ${verdict.pass.checkedInBy.name}`
                                    : ""}
                                </p>
                              )}
                            </div>
                          )}
                        </motion.div>
                      ) : (
                        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center text-xs text-slate-400">
                          Scan a QR code or enter a pass code to see real-time cryptographic verification results here.
                        </div>
                      )}
                    </AnimatePresence>
                  </GlassPanel>

                  {/* Tier Attendance Progress */}
                  <GlassPanel level="window" className="p-6 space-y-4">
                    <h2 className="text-sm font-semibold text-white">
                      Attendance by Tier
                    </h2>
                    <div className="space-y-3.5">
                      {summary.tierBreakdown.map((tier) => {
                        const pct =
                          tier.issuedCount > 0
                            ? Math.round(
                                (tier.checkedInCount / tier.issuedCount) * 100
                              )
                            : 0;
                        return (
                          <div key={tier.tierId} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-200">
                                {tier.name}
                              </span>
                              <span className="text-slate-400 tabular-nums">
                                {tier.checkedInCount} / {tier.issuedCount} in ({pct}
                                %)
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </GlassPanel>
                </div>
              </div>

              {/* Attendee Roster Table */}
              <GlassPanel level="window" className="p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-bold text-white">
                      Attendee Roster ({filteredPasses.length})
                    </h2>
                    <p className="text-xs text-slate-400">
                      Search issued tickets or manually admit verified attendees.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {["ALL", "VALID", "CHECKED_IN"].map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setStatusFilter(tab)}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                          statusFilter === tab
                            ? "border-indigo-400/60 bg-indigo-500/20 text-white"
                            : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
                        }`}
                      >
                        {tab === "ALL"
                          ? "All"
                          : tab === "VALID"
                          ? "Pending"
                          : "Checked In"}
                      </button>
                    ))}
                  </div>
                </div>

                <SpatialInput
                  icon={Search}
                  placeholder="Search by attendee name, email, pass code, or tier..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />

                {filteredPasses.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-400">
                    No matching passes found.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-slate-400">
                          <th className="pb-3 pr-4 font-medium">Pass Code</th>
                          <th className="pb-3 pr-4 font-medium">Attendee</th>
                          <th className="pb-3 pr-4 font-medium">Tier</th>
                          <th className="pb-3 pr-4 font-medium">Status</th>
                          <th className="pb-3 text-right font-medium">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {filteredPasses.map((pass) => (
                          <tr key={pass._id} className="text-slate-200">
                            <td className="py-3.5 pr-4 font-mono font-semibold text-indigo-300">
                              {pass.passCode}
                            </td>
                            <td className="py-3.5 pr-4">
                              <p className="font-semibold text-white">
                                {pass.attendeeName}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {pass.attendeeEmail}
                              </p>
                            </td>
                            <td className="py-3.5 pr-4">
                              {pass.tierName}{" "}
                              <span className="text-slate-400">
                                · #{pass.seatNumber}
                              </span>
                            </td>
                            <td className="py-3.5 pr-4">
                              <SpatialBadge
                                tone={
                                  pass.status === "CHECKED_IN"
                                    ? "indigo"
                                    : pass.status === "VALID"
                                    ? "emerald"
                                    : "rose"
                                }
                              >
                                {pass.status === "CHECKED_IN"
                                  ? `In · ${new Date(
                                      pass.checkedInAt
                                    ).toLocaleTimeString("en-IN", {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}`
                                  : pass.status === "VALID"
                                  ? "Pending"
                                  : pass.status}
                              </SpatialBadge>
                            </td>
                            <td className="py-3.5 text-right">
                              {pass.status === "VALID" ? (
                                <SpatialButton
                                  variant="glass"
                                  size="sm"
                                  disabled={scanning}
                                  onClick={() =>
                                    submitScan({ passCode: pass.passCode })
                                  }
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                                  Check In
                                </SpatialButton>
                              ) : (
                                <span className="text-[11px] text-slate-500">
                                  Admitted
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </GlassPanel>
            </>
          )
        )}
      </main>
    </div>
  );
}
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
import { useTheme } from "../../context/ThemeContext";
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
    container: "bg-[#A3E000] text-[#0F0F0F]",
    badge: "ink",
    label: "ENTRY GRANTED",
    icon: CheckCircle2,
    innerBox: "bg-[#0F0F0F]/10 text-[#0F0F0F]",
  },
  ALREADY_CHECKED_IN: {
    container: "bg-[#5B1FD6] text-white",
    badge: "lime",
    label: "DUPLICATE SCAN",
    icon: ShieldAlert,
    innerBox: "bg-[#4513AE] text-white",
  },
  INVALID_SIGNATURE: {
    container: "bg-[#F54E0B] text-white",
    badge: "ink",
    label: "TAMPERED QR",
    icon: XCircle,
    innerBox: "bg-[#0F0F0F]/20 text-white",
  },
  WRONG_EVENT: {
    container: "bg-[#F54E0B] text-white",
    badge: "ink",
    label: "WRONG EVENT",
    icon: XCircle,
    innerBox: "bg-[#0F0F0F]/20 text-white",
  },
  NOT_FOUND: {
    container: "bg-[#F54E0B] text-white",
    badge: "ink",
    label: "PASS NOT FOUND",
    icon: AlertCircle,
    innerBox: "bg-[#0F0F0F]/20 text-white",
  },
  REVOKED: {
    container: "bg-[#F54E0B] text-white",
    badge: "ink",
    label: "PASS REVOKED",
    icon: XCircle,
    innerBox: "bg-[#0F0F0F]/20 text-white",
  },
};

export default function EventCheckinPage() {
  const { eventId } = useParams();
  const { isLight } = useTheme();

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
      await new Promise((r) => setTimeout(r, 80));

      const qrScanner = new Html5Qrcode(scannerRegionId);
      scannerRef.current = qrScanner;

      await qrScanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          const now = Date.now();
          const trimmed = decodedText.trim();
          if (
            lastScanRef.current.token === trimmed &&
            now - lastScanRef.current.ts < 2500
          ) {
            return;
          }
          lastScanRef.current = { token: trimmed, ts: now };
          submitScan({ qrToken: trimmed });
        },
        () => {}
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

      <main className="mx-auto mt-6 max-w-6xl space-y-6 px-4">
        {/* Top Navigation Bar */}
        <GlassPanel
          tone="white"
          className="flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8"
        >
          <div>
            <Link
              to="/organizer/studio"
              className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide ${
                isLight ? "text-[#525252] hover:text-[#0F0F0F]" : "text-[#A1A1AA] hover:text-white"
              }`}
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Organizer Studio
            </Link>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <SpatialBadge tone="lime">
                <ShieldCheck className="h-3.5 w-3.5" />
                Live Gate Check-in Console
              </SpatialBadge>
              {summary?.event?.venue?.city && (
                <SpatialBadge tone="neutral">
                  {summary.event.venue.name}, {summary.event.venue.city}
                </SpatialBadge>
              )}
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl uppercase leading-none">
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
        </GlassPanel>

        {pageError && (
          <div className="flex items-center gap-2 rounded-2xl bg-[#FFEBE3] px-4 py-3 text-xs font-bold text-[#C93600]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{pageError}</span>
          </div>
        )}

        {loading ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <SpatialSkeleton key={i} className="h-28 w-full" />
              ))}
            </div>
            <SpatialSkeleton className="h-80 w-full" />
          </div>
        ) : (
          summary && (
            <>
              {/* Live Check-in KPI Strip (Our Impact Style) */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: "Issued Passes",
                    value: summary.metrics.totalIssued,
                    icon: QrCode,
                    tone: "purple",
                    sub: "text-white/80",
                    num: "text-white",
                    ic: "text-[#A3E000]",
                  },
                  {
                    label: "Checked In",
                    value: summary.metrics.checkedInCount,
                    icon: CheckCircle2,
                    tone: "lime",
                    sub: "text-[#0F0F0F]/70",
                    num: "text-[#0F0F0F]",
                    ic: "text-[#0F0F0F]",
                  },
                  {
                    label: "Pending Arrival",
                    value: summary.metrics.pendingCount,
                    icon: Clock,
                    tone: "orange",
                    sub: "text-white/85",
                    num: "text-white",
                    ic: "text-white",
                  },
                  {
                    label: "Check-in Rate",
                    value: `${summary.metrics.checkInRate}%`,
                    icon: Users,
                    tone: "ink",
                    sub: "text-white/75",
                    num: "text-[#A3E000]",
                    ic: "text-[#A3E000]",
                  },
                ].map((kpi) => {
                  const Icon = kpi.icon;
                  return (
                    <GlassPanel key={kpi.label} tone={kpi.tone} className="p-5">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-[11px] font-bold uppercase tracking-wider ${kpi.sub}`}
                        >
                          {kpi.label}
                        </span>
                        <Icon className={`h-4 w-4 ${kpi.ic}`} />
                      </div>
                      <p
                        className={`mt-4 font-display text-4xl leading-none tabular-nums ${kpi.num}`}
                      >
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
                  tone="white"
                  className="space-y-5 p-6 lg:col-span-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl uppercase leading-none">
                        QR Gate Scanner
                      </h2>
                      <p
                        className={`mt-1 text-xs ${
                          isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
                        }`}
                      >
                        Verify HMAC-SHA256 QR signatures via camera or manual lookup.
                      </p>
                    </div>

                    {cameraActive ? (
                      <SpatialButton
                        variant="accent"
                        size="sm"
                        onClick={stopCamera}
                      >
                        <CameraOff className="h-3.5 w-3.5" />
                        Stop Camera
                      </SpatialButton>
                    ) : (
                      <SpatialButton
                        variant="purple"
                        size="sm"
                        onClick={startCamera}
                      >
                        <Camera className="h-3.5 w-3.5" />
                        Start Camera
                      </SpatialButton>
                    )}
                  </div>

                  {/* Camera Viewport */}
                  <div className="overflow-hidden rounded-[1.35rem] border-2 border-[#0F0F0F]/10 bg-[#0F0F0F]">
                    {cameraActive ? (
                      <div id={scannerRegionId} className="w-full" />
                    ) : (
                      <div className="flex h-56 flex-col items-center justify-center p-6 text-center text-white">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#A3E000] text-[#0F0F0F]">
                          <QrCode className="h-7 w-7" />
                        </div>
                        <p className="mt-4 font-display text-xl uppercase tracking-wide">
                          Camera Scanner Ready
                        </p>
                        <p className="mt-1 max-w-xs text-xs text-white/70">
                          Click <strong>Start Camera</strong> to scan attendee QR passes live, or paste a token/pass code below.
                        </p>
                      </div>
                    )}
                  </div>

                  {cameraError && (
                    <div className="flex items-center gap-2 rounded-2xl bg-[#FFEBE3] px-4 py-3 text-xs font-bold text-[#C93600]">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{cameraError}</span>
                    </div>
                  )}

                  {/* Manual Pass Code / Signed QR Token Fallback */}
                  <form
                    onSubmit={handleManualSubmit}
                    className={`space-y-2 border-t pt-4 ${
                      isLight ? "border-[#0F0F0F]/10" : "border-white/10"
                    }`}
                  >
                    <label
                      className={`block text-[11px] font-bold uppercase tracking-wider ${
                        isLight ? "text-[#383838]" : "text-[#D4D4D8]"
                      }`}
                    >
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
                        variant="accent"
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
                  <GlassPanel tone="white" className="p-6">
                    <h2 className="font-display text-xl uppercase leading-none">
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
                          className={`mt-4 space-y-3 rounded-2xl p-4 ${activeStyle.container}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <SpatialBadge tone={activeStyle.badge}>
                              {activeStyle.label}
                            </SpatialBadge>
                            {VerdictIcon && <VerdictIcon className="h-5 w-5" />}
                          </div>

                          <p className="text-sm font-bold">{verdict.message}</p>

                          {verdict.pass && (
                            <div
                              className={`space-y-1 rounded-xl p-3 text-xs ${activeStyle.innerBox}`}
                            >
                              <p className="font-extrabold">
                                {verdict.pass.attendeeName}
                              </p>
                              <p className="opacity-80">
                                {verdict.pass.attendeeEmail}
                              </p>
                              <p className="font-mono text-[11px] font-bold">
                                {verdict.pass.passCode} ·{" "}
                                {verdict.pass.tierName} · Seat #
                                {verdict.pass.seatNumber}
                              </p>
                              {verdict.pass.checkedInAt && (
                                <p className="text-[11px] opacity-80">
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
                        <div
                          className={`mt-4 rounded-2xl p-5 text-center text-xs font-medium ${
                            isLight
                              ? "bg-[#F4F4F4] text-[#6E6E6E]"
                              : "bg-[#22222A] text-[#9CA3AF]"
                          }`}
                        >
                          Scan a QR code or enter a pass code to see real-time cryptographic verification results here.
                        </div>
                      )}
                    </AnimatePresence>
                  </GlassPanel>

                  {/* Tier Attendance Progress — Purple Annual Report Card style */}
                  <GlassPanel tone="purple" className="space-y-4 p-6 text-white">
                    <h2 className="font-display text-2xl uppercase leading-none">
                      Tier{" "}
                      <span className="text-[#A3E000]">Attendance</span>
                    </h2>
                    <div className="space-y-4">
                      {summary.tierBreakdown.map((tier, idx) => {
                        const pct =
                          tier.issuedCount > 0
                            ? Math.round(
                                (tier.checkedInCount / tier.issuedCount) * 100
                              )
                            : 0;
                        return (
                          <div key={tier.tierId} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold">
                              <span>{tier.name}</span>
                              <span className="text-[#A3E000] tabular-nums">
                                {tier.checkedInCount} / {tier.issuedCount} (
                                {pct}%)
                              </span>
                            </div>
                            <div className="h-3 w-full overflow-hidden rounded-full bg-[#4513AE]">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                  idx === 0 ? "bg-[#F54E0B]" : "bg-[#A3E000]"
                                }`}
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
              <GlassPanel tone="white" className="space-y-5 p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl uppercase leading-none">
                      Attendee Roster ({filteredPasses.length})
                    </h2>
                    <p
                      className={`mt-1 text-xs ${
                        isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
                      }`}
                    >
                      Search issued tickets or manually admit verified attendees.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {["ALL", "VALID", "CHECKED_IN"].map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setStatusFilter(tab)}
                        className={`cursor-pointer rounded-full border-[1.5px] px-3.5 py-1 text-xs font-bold uppercase tracking-wide transition ${
                          statusFilter === tab
                            ? "border-[#F54E0B] bg-[#F54E0B] text-white"
                            : isLight
                            ? "border-[#0F0F0F]/12 bg-[#F4F4F4] text-[#0F0F0F] hover:border-[#0F0F0F]"
                            : "border-white/12 bg-[#22222A] text-white hover:border-white/40"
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
                  <p
                    className={`py-8 text-center text-xs font-medium ${
                      isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
                    }`}
                  >
                    No matching passes found.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr
                          className={`border-b-2 text-[11px] font-bold uppercase tracking-wider ${
                            isLight
                              ? "border-[#0F0F0F]/12 text-[#6E6E6E]"
                              : "border-white/12 text-[#9CA3AF]"
                          }`}
                        >
                          <th className="pb-3 pr-4">Pass Code</th>
                          <th className="pb-3 pr-4">Attendee</th>
                          <th className="pb-3 pr-4">Tier</th>
                          <th className="pb-3 pr-4">Status</th>
                          <th className="pb-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody
                        className={`divide-y ${
                          isLight ? "divide-[#0F0F0F]/8" : "divide-white/8"
                        }`}
                      >
                        {filteredPasses.map((pass) => (
                          <tr key={pass._id}>
                            <td className="py-3.5 pr-4 font-mono font-extrabold text-[#5B1FD6]">
                              {pass.passCode}
                            </td>
                            <td className="py-3.5 pr-4">
                              <p className="font-bold">{pass.attendeeName}</p>
                              <p className="text-[11px] opacity-65">
                                {pass.attendeeEmail}
                              </p>
                            </td>
                            <td className="py-3.5 pr-4 font-medium">
                              {pass.tierName}{" "}
                              <span className="opacity-60">
                                · #{pass.seatNumber}
                              </span>
                            </td>
                            <td className="py-3.5 pr-4">
                              <SpatialBadge
                                tone={
                                  pass.status === "CHECKED_IN"
                                    ? "purple"
                                    : pass.status === "VALID"
                                    ? "lime"
                                    : "orange"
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
                                  variant="lime"
                                  size="sm"
                                  disabled={scanning}
                                  onClick={() =>
                                    submitScan({ passCode: pass.passCode })
                                  }
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Check In
                                </SpatialButton>
                              ) : (
                                <span className="text-[11px] font-bold uppercase tracking-wider opacity-50">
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

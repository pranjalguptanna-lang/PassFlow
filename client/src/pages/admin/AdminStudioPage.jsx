import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  IndianRupee,
  Lock,
  LogIn,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  Ticket,
  Users,
} from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  PopSticker,
  SpatialBadge,
  SpatialButton,
  SpatialInput,
  SpatialSkeleton,
} from "../../components/spatial/SpatialPrimitives";

const ACTION_BADGE_MAP = {
  LOGIN: { tone: "lime", label: "Login" },
  GOOGLE_LOGIN: { tone: "purple", label: "Google Login" },
  EMAIL_VERIFIED: { tone: "lime", label: "Verified" },
  LOGIN_FAILED: { tone: "orange", label: "Failed Login" },
  REGISTER: { tone: "purple", label: "Signup" },
  LOGOUT: { tone: "neutral", label: "Logout" },
  PASSWORD_RESET: { tone: "orange", label: "Pwd Reset" },
  EVENT_CREATED: { tone: "purple", label: "Event Created" },
  BOOKING_HOLD: { tone: "neutral", label: "Seat Hold" },
  BOOKING_CONFIRMED: { tone: "lime", label: "Booking Paid" },
  PASS_CHECKED_IN: { tone: "ink", label: "Gate Check-in" },
  ROLE_UPDATED: { tone: "orange", label: "Role Updated" },
};

const ACTIVITY_FILTERS = [
  { id: "ALL", label: "All Events" },
  { id: "LOGIN", label: "Logins" },
  { id: "LOGIN_FAILED", label: "Failed Logins" },
  { id: "REGISTER", label: "Signups" },
  { id: "BOOKING_CONFIRMED", label: "Bookings" },
  { id: "PASS_CHECKED_IN", label: "Check-ins" },
  { id: "EVENT_CREATED", label: "Events Created" },
];

const formatDateTime = (val) => {
  if (!val) return "Never";
  return new Date(val).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatINR = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

export default function AdminStudioPage() {
  const { user, isAuthenticated, authLoading } = useAuth();
  const { isLight } = useTheme();
  const isAdmin = user?.role === "ADMIN";

  const [tab, setTab] = useState("overview");
  const [trendMetric, setTrendMetric] = useState("dailyLogins");

  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [activity, setActivity] = useState([]);
  const [events, setEvents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Filters
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [activityFilter, setActivityFilter] = useState("ALL");
  const hasLoadedRef = useRef(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  const fetchDashboard = useCallback(
    async ({ silent = false } = {}) => {
      if (!isAdmin) return;
      if (silent || hasLoadedRef.current) setRefreshing(true);
      else setLoading(true);
      setError("");

      try {
        const [ovRes, usersRes, actRes, evRes] = await Promise.all([
          api.get("/admin/overview"),
          api.get("/admin/users", {
            params: { search: userSearch, role: roleFilter, limit: 100 },
          }),
          api.get("/admin/activity", {
            params: { action: activityFilter, limit: 80 },
          }),
          api.get("/admin/events", { params: { limit: 80 } }),
        ]);

        setOverview(ovRes.data.data);
        setUsers(usersRes.data.data.users || []);
        setActivity(actRes.data.data.logs || []);
        setEvents(evRes.data.data.events || []);
        hasLoadedRef.current = true;
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load admin analytics"
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [isAdmin, userSearch, roleFilter, activityFilter]
  );

  useEffect(() => {
    if (!authLoading && isAdmin) {
      fetchDashboard();
    }
  }, [authLoading, isAdmin, fetchDashboard]);

  const handleRoleChange = async (targetUserId, nextRole) => {
    setError("");
    try {
      const { data } = await api.patch(`/admin/users/${targetUserId}/role`, {
        role: nextRole,
      });
      showToast(data.message || "User role updated");
      fetchDashboard({ silent: true });
    } catch (err) {
      setError(err.response?.data?.message || "Could not update role");
    }
  };

  const handleExportUsersCsv = () => {
    if (!users.length) return;
    const headers = [
      "Name",
      "Email",
      "Role",
      "Verified",
      "Provider",
      "Login Count",
      "Last Login",
      "Joined",
    ];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = users.map((u) => [
      u.name,
      u.email,
      u.role,
      u.isVerified ? "Yes" : "No",
      u.authProvider,
      u.loginCount || 0,
      u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : "",
      u.createdAt ? new Date(u.createdAt).toISOString() : "",
    ]);
    const csv = [headers, ...rows].map((r) => r.map(esc).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "passflow-users-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  // Auth loading state
  if (authLoading) {
    return (
      <div className="pb-24">
        <FloatingPillNav />
        <main className="mx-auto mt-10 max-w-6xl px-4">
          <SpatialSkeleton className="h-64 w-full" />
        </main>
      </div>
    );
  }

  // Not signed in
  if (!isAuthenticated) {
    return (
      <div className="pb-24">
        <FloatingPillNav />
        <main className="mx-auto mt-14 max-w-lg px-4">
          <GlassPanel tone="white" className="p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5B1FD6] text-white">
              <Lock className="h-8 w-8" />
            </div>
            <h1 className="mt-5 font-display text-4xl uppercase leading-none">
              ADMIN <PopSticker tone="orange">STUDIO</PopSticker>
            </h1>
            <p
              className={`mt-3 text-sm ${
                isLight ? "text-[#525252]" : "text-[#A1A1AA]"
              }`}
            >
              Sign in with an administrator account to monitor logins, user growth, bookings, revenue, and live app activity.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link to="/login">
                <SpatialButton variant="accent" size="lg">
                  Sign In as Admin
                </SpatialButton>
              </Link>
              <Link to="/explore">
                <SpatialButton variant="glass" size="lg">
                  Back to App
                </SpatialButton>
              </Link>
            </div>
          </GlassPanel>
        </main>
      </div>
    );
  }

  // Signed in as non-ADMIN
  if (!isAdmin) {
    return (
      <div className="pb-24">
        <FloatingPillNav />
        <main className="mx-auto mt-14 max-w-xl px-4">
          <GlassPanel tone="white" className="p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F54E0B] text-white">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <h1 className="mt-5 font-display text-4xl uppercase leading-none">
              ADMIN ACCESS ONLY
            </h1>
            <p
              className={`mt-3 text-sm ${
                isLight ? "text-[#525252]" : "text-[#A1A1AA]"
              }`}
            >
              You are signed in as{" "}
              <strong className="text-[#5B1FD6]">{user?.email}</strong> with
              role <strong>{user?.role}</strong>. This route requires the{" "}
              <strong>ADMIN</strong> role.
            </p>
            <div
              className={`mt-5 rounded-2xl p-4 text-left text-xs ${
                isLight
                  ? "bg-[#F4F4F4] text-[#383838]"
                  : "bg-[#22222A] text-[#D4D4D8]"
              }`}
            >
              <p className="font-bold uppercase tracking-wider">
                To promote your account to Admin:
              </p>
              <code className="mt-2 block overflow-x-auto rounded-xl bg-[#0F0F0F] px-3 py-2 font-mono text-[#A3E000]">
                cd server &amp;&amp; node src/scripts/makeAdmin.js {user?.email}
              </code>
              <p className="mt-2 opacity-75">
                Then sign out and sign back in to refresh your session token.
              </p>
            </div>
            <div className="mt-6 flex justify-center gap-3">
              <Link to="/dashboard">
                <SpatialButton variant="primary" size="md">
                  Go to Dashboard
                </SpatialButton>
              </Link>
              <Link to="/explore">
                <SpatialButton variant="glass" size="md">
                  Explore Events
                </SpatialButton>
              </Link>
            </div>
          </GlassPanel>
        </main>
      </div>
    );
  }

  const activeSeries = overview?.trends?.[trendMetric] || [];
  const maxTrendValue = Math.max(1, ...activeSeries.map((d) => d.count));
  const peakIndex = activeSeries.reduce(
    (best, cur, i, arr) => (cur.count >= arr[best].count ? i : best),
    Math.max(0, activeSeries.length - 1)
  );

  const trendLabels = {
    dailyLogins: { title: "Daily Logins", barTone: "bg-[#5B1FD6]" },
    dailySignups: { title: "Daily Signups", barTone: "bg-[#A3E000]" },
    dailyBookings: { title: "Confirmed Bookings", barTone: "bg-[#F54E0B]" },
  };

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-6 max-w-6xl space-y-6 px-4">
        {/* Header Bento */}
        <GlassPanel
          tone="white"
          className="flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8"
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <SpatialBadge tone="lime">
                <ShieldCheck className="h-3.5 w-3.5" />
                Owner Monitor · /studio
              </SpatialBadge>
              {overview?.generatedAt && (
                <SpatialBadge tone="neutral">
                  Updated{" "}
                  {new Date(overview.generatedAt).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </SpatialBadge>
              )}
            </div>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl uppercase leading-none">
              ADMIN{" "}
              <PopSticker tone="purple" rotate="-rotate-2">
                STUDIO
              </PopSticker>
            </h1>
            <p
              className={`mt-2 text-sm ${
                isLight ? "text-[#525252]" : "text-[#A1A1AA]"
              }`}
            >
              Real-time monitoring for logins, user accounts, events, bookings, revenue, and QR check-ins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SpatialButton
              variant="glass"
              size="sm"
              disabled={refreshing}
              onClick={() => fetchDashboard({ silent: true })}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </SpatialButton>
            <SpatialButton
              variant="primary"
              size="sm"
              disabled={!users.length}
              onClick={handleExportUsersCsv}
            >
              <Download className="h-3.5 w-3.5" />
              Export Users CSV
            </SpatialButton>
          </div>
        </GlassPanel>

        {error && (
          <div className="flex items-center gap-2 rounded-2xl bg-[#FFEBE3] px-4 py-3 text-xs font-bold text-[#C93600]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {toast && (
          <div className="flex items-center gap-2 rounded-2xl bg-[#A3E000] px-4 py-3 text-xs font-bold text-[#0F0F0F]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {loading && !overview ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <SpatialSkeleton key={i} className="h-32 w-full" />
              ))}
            </div>
            <SpatialSkeleton className="h-72 w-full" />
          </div>
        ) : (
          overview && (
            <>
              {/* Primary Color-Blocked KPI Row */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <GlassPanel tone="purple" className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                      Total Logins
                    </span>
                    <LogIn className="h-5 w-5 text-[#A3E000]" />
                  </div>
                  <p className="mt-4 font-display text-5xl leading-none text-white tabular-nums">
                    {overview.logins.totalLogins}
                  </p>
                  <p className="mt-3 text-xs font-bold text-[#A3E000]">
                    {overview.logins.loginsLast24h} in 24h ·{" "}
                    {overview.logins.loginsLast7d} in 7d
                  </p>
                </GlassPanel>

                <GlassPanel tone="lime" className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0F0F0F]/70">
                      Total Users
                    </span>
                    <Users className="h-5 w-5 text-[#0F0F0F]" />
                  </div>
                  <p className="mt-4 font-display text-5xl leading-none text-[#0F0F0F] tabular-nums">
                    {overview.users.totalUsers}
                  </p>
                  <p className="mt-3 text-xs font-bold text-[#0F0F0F]/80">
                    {overview.users.verifiedUsers} verified · +
                    {overview.users.newUsersLast7d} this week
                  </p>
                </GlassPanel>

                <GlassPanel tone="orange" className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                      Gross Revenue
                    </span>
                    <IndianRupee className="h-5 w-5 text-white" />
                  </div>
                  <p className="mt-4 font-display text-4xl sm:text-5xl leading-none text-white tabular-nums">
                    {formatINR(overview.bookings.grossRevenue)}
                  </p>
                  <p className="mt-3 text-xs font-bold text-white/90">
                    {overview.bookings.confirmedBookings} paid ·{" "}
                    {overview.bookings.conversionRate}% conv.
                  </p>
                </GlassPanel>

                <GlassPanel tone="ink" className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/75">
                      QR Check-in Rate
                    </span>
                    <QrCode className="h-5 w-5 text-[#A3E000]" />
                  </div>
                  <p className="mt-4 font-display text-5xl leading-none text-[#A3E000] tabular-nums">
                    {overview.passes.checkInRate}%
                  </p>
                  <p className="mt-3 text-xs font-bold text-white/80">
                    {overview.passes.checkedInPasses} /{" "}
                    {overview.passes.totalPasses} passes scanned
                  </p>
                </GlassPanel>
              </div>

              {/* Secondary App Usage Metrics */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <GlassPanel tone="white" className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
                      Failed Logins (24h)
                    </span>
                    <ShieldAlert className="h-4 w-4 text-[#F54E0B]" />
                  </div>
                  <p className="mt-2 font-display text-3xl text-[#F54E0B] tabular-nums">
                    {overview.logins.failedLoginsLast24h}
                  </p>
                </GlassPanel>

                <GlassPanel tone="white" className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
                      Active Users (7d)
                    </span>
                    <Activity className="h-4 w-4 text-[#5B1FD6]" />
                  </div>
                  <p className="mt-2 font-display text-3xl tabular-nums">
                    {overview.users.activeUsersLast7d}
                  </p>
                </GlassPanel>

                <GlassPanel tone="white" className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
                      Live Events
                    </span>
                    <Calendar className="h-4 w-4 text-[#5B1FD6]" />
                  </div>
                  <p className="mt-2 font-display text-3xl tabular-nums">
                    {overview.events.publishedEvents} /{" "}
                    {overview.events.totalEvents}
                  </p>
                </GlassPanel>

                <GlassPanel tone="white" className="p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider opacity-65">
                      Promo Redemptions
                    </span>
                    <Tag className="h-4 w-4 text-[#F54E0B]" />
                  </div>
                  <p className="mt-2 font-display text-3xl tabular-nums">
                    {overview.promos.totalPromoRedemptions}{" "}
                    <span className="font-sans text-xs font-bold opacity-60">
                      ({overview.promos.activePromos} active)
                    </span>
                  </p>
                </GlassPanel>
              </div>

              {/* Tab Switcher */}
              <GlassPanel tone="white" className="flex flex-wrap items-center gap-2 p-3">
                {[
                  { id: "overview", label: "Overview", icon: Sparkles },
                  {
                    id: "activity",
                    label: `Activity (${activity.length})`,
                    icon: Activity,
                  },
                  { id: "users", label: `Users (${users.length})`, icon: Users },
                  {
                    id: "events",
                    label: `Events (${events.length})`,
                    icon: Ticket,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-wide transition ${
                        active
                          ? "bg-[#5B1FD6] text-white"
                          : isLight
                          ? "text-[#383838] hover:bg-[#EBEBEB]"
                          : "text-[#D4D4D8] hover:bg-white/10"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </GlassPanel>

              {/* TAB: OVERVIEW */}
              {tab === "overview" && (
                <div className="space-y-6">
                  {/* 14-Day Activity Bar Chart (Annual Progress Report block-bar style) */}
                  <GlassPanel tone="white" className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-3xl uppercase leading-none">
                          14-DAY{" "}
                          <span className="text-[#5B1FD6]">
                            {trendLabels[trendMetric].title}
                          </span>
                        </h2>
                        <p
                          className={`mt-1 text-xs ${
                            isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
                          }`}
                        >
                          UTC daily activity recorded directly from MongoDB.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {[
                          { id: "dailyLogins", label: "Logins" },
                          { id: "dailySignups", label: "Signups" },
                          { id: "dailyBookings", label: "Bookings" },
                        ].map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setTrendMetric(m.id)}
                            className={`cursor-pointer rounded-full border-[1.5px] px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
                              trendMetric === m.id
                                ? "border-[#F54E0B] bg-[#F54E0B] text-white"
                                : isLight
                                ? "border-[#0F0F0F]/12 bg-[#F4F4F4] text-[#0F0F0F] hover:border-[#0F0F0F]"
                                : "border-white/12 bg-[#22222A] text-white hover:border-white/40"
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-8 grid grid-cols-14 items-end gap-1.5 sm:gap-2.5 h-52">
                      {activeSeries.map((day, idx) => {
                        const pct = Math.max(
                          day.count > 0 ? 14 : 6,
                          Math.round((day.count / maxTrendValue) * 100)
                        );
                        const isPeak = idx === peakIndex && day.count > 0;
                        return (
                          <div
                            key={day.date}
                            title={`${day.label}: ${day.count}`}
                            className="group flex h-full flex-col items-center justify-end gap-2"
                          >
                            <span className="font-display text-xs sm:text-sm tabular-nums opacity-80">
                              {day.count > 0 ? day.count : ""}
                            </span>
                            <div
                              style={{ height: `${pct}%` }}
                              className={`w-full rounded-xl transition-all duration-300 ${
                                day.count === 0
                                  ? isLight
                                    ? "bg-[#EBEBEB]"
                                    : "bg-[#26262F]"
                                  : isPeak
                                  ? "bg-[#F54E0B]"
                                  : trendLabels[trendMetric].barTone
                              }`}
                            />
                            <span className="hidden truncate text-[10px] font-bold opacity-55 sm:block">
                              {day.label.split(" ")[0]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </GlassPanel>

                  {/* 2-Column Insights */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    {/* Top Events by Revenue */}
                    <GlassPanel tone="white" className="p-6 lg:col-span-7">
                      <h2 className="font-display text-2xl uppercase">
                        TOP <span className="text-[#F54E0B]">EVENTS</span>
                      </h2>
                      {overview.events.topEvents.length === 0 ? (
                        <p className="mt-4 text-xs opacity-65">
                          No confirmed ticket sales yet.
                        </p>
                      ) : (
                        <div
                          className={`mt-4 divide-y ${
                            isLight ? "divide-[#0F0F0F]/10" : "divide-white/10"
                          }`}
                        >
                          {overview.events.topEvents.map((ev, i) => (
                            <div
                              key={ev._id}
                              className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-sm ${
                                    i === 0
                                      ? "bg-[#F54E0B] text-white"
                                      : "bg-[#5B1FD6] text-white"
                                  }`}
                                >
                                  {i + 1}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-extrabold">
                                    {ev.title}
                                  </p>
                                  <p className="text-[11px] opacity-65">
                                    {ev.category} · {ev.city} ·{" "}
                                    {ev.ticketsSold} tickets · {ev.orders}{" "}
                                    orders
                                  </p>
                                </div>
                              </div>
                              <p className="font-display text-2xl text-[#5B1FD6] tabular-nums">
                                {formatINR(ev.revenue)}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </GlassPanel>

                    {/* Right: User & Booking Breakdown */}
                    <div className="space-y-6 lg:col-span-5">
                      <GlassPanel tone="purple" className="p-6 text-white">
                        <h2 className="font-display text-2xl uppercase">
                          USER <span className="text-[#A3E000]">ROLES</span>
                        </h2>
                        <div className="mt-4 grid grid-cols-3 gap-3">
                          {[
                            {
                              label: "Attendees",
                              val: overview.users.attendees,
                            },
                            {
                              label: "Organizers",
                              val: overview.users.organizers,
                            },
                            { label: "Admins", val: overview.users.admins },
                          ].map((r) => (
                            <div
                              key={r.label}
                              className="rounded-2xl bg-[#4513AE] p-3.5 text-center"
                            >
                              <p className="font-display text-3xl text-[#A3E000] tabular-nums">
                                {r.val}
                              </p>
                              <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-white/75">
                                {r.label}
                              </p>
                            </div>
                          ))}
                        </div>
                      </GlassPanel>

                      <GlassPanel tone="white" className="p-6">
                        <h2 className="font-display text-2xl uppercase">
                          BOOKING FUNNEL
                        </h2>
                        <div className="mt-4 space-y-2.5 text-xs font-bold">
                          {[
                            {
                              label: "Confirmed",
                              val: overview.bookings.confirmedBookings,
                              color: "bg-[#A3E000]",
                            },
                            {
                              label: "Active Holds",
                              val: overview.bookings.heldBookings,
                              color: "bg-[#5B1FD6]",
                            },
                            {
                              label: "Expired",
                              val: overview.bookings.expiredBookings,
                              color: "bg-[#F54E0B]",
                            },
                            {
                              label: "Cancelled",
                              val: overview.bookings.cancelledBookings,
                              color: "bg-[#0F0F0F]",
                            },
                          ].map((b) => {
                            const pct =
                              overview.bookings.totalBookings > 0
                                ? Math.round(
                                    (b.val / overview.bookings.totalBookings) *
                                      100
                                  )
                                : 0;
                            return (
                              <div key={b.label} className="space-y-1">
                                <div className="flex justify-between">
                                  <span>{b.label}</span>
                                  <span className="tabular-nums">
                                    {b.val} ({pct}%)
                                  </span>
                                </div>
                                <div
                                  className={`h-2.5 w-full overflow-hidden rounded-full ${
                                    isLight ? "bg-[#EBEBEB]" : "bg-[#26262F]"
                                  }`}
                                >
                                  <div
                                    className={`h-full rounded-full ${b.color}`}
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
                </div>
              )}

              {/* TAB: LIVE ACTIVITY FEED */}
              {tab === "activity" && (
                <GlassPanel tone="white" className="space-y-5 p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-3xl uppercase leading-none">
                        LIVE <span className="text-[#F54E0B]">ACTIVITY</span>
                      </h2>
                      <p
                        className={`mt-1 text-xs ${
                          isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
                        }`}
                      >
                        Chronological audit log of logins, signups, bookings, and check-ins.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {ACTIVITY_FILTERS.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setActivityFilter(f.id)}
                          className={`cursor-pointer rounded-full border-[1.5px] px-3 py-1 text-[11px] font-bold uppercase tracking-wide transition ${
                            activityFilter === f.id
                              ? "border-[#F54E0B] bg-[#F54E0B] text-white"
                              : isLight
                              ? "border-[#0F0F0F]/12 bg-[#F4F4F4] text-[#0F0F0F] hover:border-[#0F0F0F]"
                              : "border-white/12 bg-[#22222A] text-white hover:border-white/40"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {activity.length === 0 ? (
                    <p className="py-10 text-center text-xs opacity-65">
                      No activity records yet for this filter. Try logging in or creating an event!
                    </p>
                  ) : (
                    <div
                      className={`divide-y ${
                        isLight ? "divide-[#0F0F0F]/10" : "divide-white/10"
                      }`}
                    >
                      {activity.map((log) => {
                        const meta = ACTION_BADGE_MAP[log.action] || {
                          tone: "neutral",
                          label: log.action,
                        };
                        return (
                          <div
                            key={log._id}
                            className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center gap-3 min-w-0">
                              <SpatialBadge tone={meta.tone}>
                                {meta.label}
                              </SpatialBadge>
                              <div className="min-w-0">
                                <p className="font-bold">
                                  {log.user?.name || log.email || "Unknown User"}
                                  {log.user?.email && (
                                    <span className="ml-1.5 font-normal opacity-65">
                                      ({log.user.email})
                                    </span>
                                  )}
                                </p>
                                {log.meta &&
                                  Object.keys(log.meta).length > 0 && (
                                    <p className="mt-0.5 truncate text-[11px] opacity-65">
                                      {Object.entries(log.meta)
                                        .filter(
                                          ([, v]) =>
                                            v !== undefined &&
                                            v !== null &&
                                            v !== ""
                                        )
                                        .map(([k, v]) => `${k}: ${v}`)
                                        .join(" · ")}
                                    </p>
                                  )}
                              </div>
                            </div>

                            <div className="text-right text-[11px] opacity-65 tabular-nums">
                              <p className="font-bold">
                                {formatDateTime(log.createdAt)}
                              </p>
                              {log.ip && <p className="font-mono">{log.ip}</p>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </GlassPanel>
              )}

              {/* TAB: USERS DIRECTORY */}
              {tab === "users" && (
                <GlassPanel tone="white" className="space-y-5 p-6 sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 className="font-display text-3xl uppercase leading-none">
                      USER <span className="text-[#5B1FD6]">DIRECTORY</span>
                    </h2>

                    <div className="flex flex-wrap gap-1.5">
                      {["ALL", "ATTENDEE", "ORGANIZER", "ADMIN"].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRoleFilter(r)}
                          className={`cursor-pointer rounded-full border-[1.5px] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wide transition ${
                            roleFilter === r
                              ? "border-[#5B1FD6] bg-[#5B1FD6] text-white"
                              : isLight
                              ? "border-[#0F0F0F]/12 bg-[#F4F4F4] text-[#0F0F0F] hover:border-[#0F0F0F]"
                              : "border-white/12 bg-[#22222A] text-white hover:border-white/40"
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <SpatialInput
                    icon={Search}
                    placeholder="Search users by name or email..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                  />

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
                          <th className="pb-3 pr-4">User</th>
                          <th className="pb-3 pr-4">Logins</th>
                          <th className="pb-3 pr-4">Last Login</th>
                          <th className="pb-3 pr-4">Provider</th>
                          <th className="pb-3 pr-4">Verified</th>
                          <th className="pb-3 text-right">Role</th>
                        </tr>
                      </thead>
                      <tbody
                        className={`divide-y ${
                          isLight ? "divide-[#0F0F0F]/8" : "divide-white/8"
                        }`}
                      >
                        {users.map((u) => (
                          <tr key={u._id}>
                            <td className="py-3.5 pr-4">
                              <p className="font-bold">{u.name}</p>
                              <p className="text-[11px] opacity-65">
                                {u.email}
                              </p>
                            </td>
                            <td className="py-3.5 pr-4">
                              <span className="inline-flex rounded-full bg-[#5B1FD6] px-2.5 py-0.5 font-display text-sm text-white tabular-nums">
                                {u.loginCount || 0}
                              </span>
                            </td>
                            <td className="py-3.5 pr-4 tabular-nums opacity-75">
                              {formatDateTime(u.lastLoginAt)}
                            </td>
                            <td className="py-3.5 pr-4 uppercase font-bold opacity-70">
                              {u.authProvider}
                            </td>
                            <td className="py-3.5 pr-4">
                              <SpatialBadge
                                tone={u.isVerified ? "lime" : "orange"}
                              >
                                {u.isVerified ? "Yes" : "No"}
                              </SpatialBadge>
                            </td>
                            <td className="py-3.5 text-right">
                              <select
                                value={u.role}
                                onChange={(e) =>
                                  handleRoleChange(u._id, e.target.value)
                                }
                                disabled={u._id === user?.id}
                                className={`cursor-pointer rounded-full border-[1.5px] px-3 py-1 text-[11px] font-bold uppercase outline-none disabled:opacity-50 ${
                                  isLight
                                    ? "border-[#0F0F0F]/20 bg-[#F4F4F4] text-[#0F0F0F]"
                                    : "border-white/20 bg-[#22222A] text-white"
                                }`}
                              >
                                <option value="ATTENDEE">ATTENDEE</option>
                                <option value="ORGANIZER">ORGANIZER</option>
                                <option value="ADMIN">ADMIN</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </GlassPanel>
              )}

              {/* TAB: ALL EVENTS */}
              {tab === "events" && (
                <GlassPanel tone="white" className="space-y-5 p-6 sm:p-8">
                  <h2 className="font-display text-3xl uppercase leading-none">
                    ALL PLATFORM{" "}
                    <span className="text-[#F54E0B]">EVENTS</span>
                  </h2>

                  {events.length === 0 ? (
                    <p className="py-8 text-center text-xs opacity-65">
                      No events created yet.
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
                            <th className="pb-3 pr-4">Event</th>
                            <th className="pb-3 pr-4">Organizer</th>
                            <th className="pb-3 pr-4">Status</th>
                            <th className="pb-3 pr-4">Tickets</th>
                            <th className="pb-3 pr-4">Revenue</th>
                            <th className="pb-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody
                          className={`divide-y ${
                            isLight ? "divide-[#0F0F0F]/8" : "divide-white/8"
                          }`}
                        >
                          {events.map((ev) => (
                            <tr key={ev._id}>
                              <td className="py-3.5 pr-4">
                                <p className="font-bold">{ev.title}</p>
                                <p className="text-[11px] opacity-65">
                                  {ev.category} · {ev.venue?.city}
                                </p>
                              </td>
                              <td className="py-3.5 pr-4">
                                <p className="font-semibold">
                                  {ev.organizer?.name || "—"}
                                </p>
                                <p className="text-[11px] opacity-65">
                                  {ev.organizer?.email || ""}
                                </p>
                              </td>
                              <td className="py-3.5 pr-4">
                                <SpatialBadge
                                  tone={
                                    ev.status === "PUBLISHED"
                                      ? "lime"
                                      : ev.status === "DRAFT"
                                      ? "orange"
                                      : "ink"
                                  }
                                >
                                  {ev.status}
                                </SpatialBadge>
                              </td>
                              <td className="py-3.5 pr-4 font-bold tabular-nums">
                                {ev.totalSold} / {ev.totalCapacity}
                              </td>
                              <td className="py-3.5 pr-4 font-display text-lg text-[#5B1FD6] tabular-nums">
                                {formatINR(ev.grossRevenue)}
                              </td>
                              <td className="py-3.5 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <Link to={`/organizer/events/${ev._id}/checkin`}>
                                    <SpatialButton variant="purple" size="sm">
                                      <QrCode className="h-3 w-3" />
                                      Gate
                                    </SpatialButton>
                                  </Link>
                                  <Link to={`/events/${ev.slug}`}>
                                    <SpatialButton variant="glass" size="sm">
                                      <ExternalLink className="h-3 w-3" />
                                    </SpatialButton>
                                  </Link>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </GlassPanel>
              )}
            </>
          )
        )}
      </main>
    </div>
  );
}

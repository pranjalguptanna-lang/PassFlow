import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  ExternalLink,
  IndianRupee,
  Plus,
  QrCode,
  Sparkles,
  Tag,
  Ticket,
  Trash2,
  Users,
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

export default function OrganizerStudioPage() {
  const { isLight } = useTheme();
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState("");

  const loadStudio = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/events/organizer/me");
      setEvents(data.data.events || []);
      setStats(data.data.stats || null);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudio();
  }, []);

  const handleToggleStatus = async (event) => {
    setActionError("");
    const nextStatus = event.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    try {
      await api.patch(`/events/${event._id}`, { status: nextStatus });
      loadStudio();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleDelete = async (eventId) => {
    setActionError("");
    try {
      await api.delete(`/events/${eventId}`);
      loadStudio();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to delete event");
    }
  };

  const kpis = [
    {
      label: "Total Events",
      value: stats?.totalEvents ?? 0,
      icon: Calendar,
      tone: "purple",
      labelColor: "text-white/80",
      valueColor: "text-white",
      iconColor: "text-[#A3E000]",
    },
    {
      label: "Published Live",
      value: stats?.publishedEvents ?? 0,
      icon: Sparkles,
      tone: "lime",
      labelColor: "text-[#0F0F0F]/70",
      valueColor: "text-[#0F0F0F]",
      iconColor: "text-[#0F0F0F]",
    },
    {
      label: "Tickets Sold",
      value: `${stats?.totalSold ?? 0} / ${stats?.totalCapacity ?? 0}`,
      icon: Users,
      tone: "orange",
      labelColor: "text-white/85",
      valueColor: "text-white",
      iconColor: "text-white",
    },
    {
      label: "Gross Revenue",
      value: `₹${Number(stats?.grossRevenue ?? 0).toLocaleString("en-IN")}`,
      icon: IndianRupee,
      tone: "ink",
      labelColor: "text-white/75",
      valueColor: "text-[#A3E000]",
      iconColor: "text-[#A3E000]",
    },
  ];

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-8 max-w-6xl space-y-6 px-4">
        {/* Header Bento */}
        <GlassPanel tone="white" className="flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8">
          <div>
            <SpatialBadge tone="purple">
              <Sparkles className="h-3.5 w-3.5" />
              Organizer Command Center
            </SpatialBadge>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl uppercase leading-none">
              ORGANIZER{" "}
              <PopSticker tone="orange" rotate="-rotate-1">
                STUDIO
              </PopSticker>
            </h1>
            <p
              className={`mt-2.5 text-sm ${
                isLight ? "text-[#525252]" : "text-[#A1A1AA]"
              }`}
            >
              Launch events, manage promo codes, and run live QR gate check-ins.
            </p>
          </div>

          <Link to="/organizer/events/new">
            <SpatialButton variant="accent" size="md">
              <Plus className="h-4 w-4" />
              Create Event
            </SpatialButton>
          </Link>
        </GlassPanel>

        {/* Bold Color-Blocked KPI Strip (Our Impact style) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <GlassPanel key={kpi.label} tone={kpi.tone} className="p-6">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[11px] font-bold uppercase tracking-wider ${kpi.labelColor}`}
                  >
                    {kpi.label}
                  </span>
                  <Icon className={`h-5 w-5 ${kpi.iconColor}`} />
                </div>
                <p
                  className={`mt-5 font-display text-4xl uppercase leading-none tabular-nums ${kpi.valueColor}`}
                >
                  {loading ? "—" : kpi.value}
                </p>
              </GlassPanel>
            );
          })}
        </div>

        {actionError && (
          <div className="rounded-2xl bg-[#FFEBE3] px-4 py-3 text-xs font-bold text-[#C93600]">
            {actionError}
          </div>
        )}

        {/* Event List (Hairline Awards-and-Achievements Style) */}
        {loading ? (
          <div className="space-y-4">
            <SpatialSkeleton className="h-28 w-full" />
            <SpatialSkeleton className="h-28 w-full" />
          </div>
        ) : events.length === 0 ? (
          <GlassPanel tone="white" className="p-12 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#A3E000] text-[#0F0F0F]">
              <Ticket className="h-8 w-8" />
            </div>
            <h2 className="mt-5 font-display text-3xl uppercase">
              You haven&apos;t created any events yet
            </h2>
            <p
              className={`mx-auto mt-2 max-w-md text-sm ${
                isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
              }`}
            >
              Publish your first tiered event to see it live on PassFlow Explore.
            </p>
            <div className="mt-6">
              <Link to="/organizer/events/new">
                <SpatialButton variant="purple" size="md">
                  <Plus className="h-4 w-4" />
                  Create Event
                </SpatialButton>
              </Link>
            </div>
          </GlassPanel>
        ) : (
          <GlassPanel tone="white" className="p-6 sm:p-8">
            <div className="mb-4 flex items-baseline justify-between gap-4">
              <h2 className="font-display text-3xl uppercase leading-none">
                YOUR <span className="text-[#F54E0B]">EVENTS</span>
              </h2>
              <span
                className={`text-xs font-bold uppercase tracking-wider ${
                  isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
                }`}
              >
                {events.length} total
              </span>
            </div>

            <div
              className={`divide-y ${
                isLight ? "divide-[#0F0F0F]/12" : "divide-white/10"
              }`}
            >
              {events.map((ev) => (
                <div
                  key={ev._id}
                  className="flex flex-wrap items-center justify-between gap-4 py-5 first:pt-2 last:pb-1"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <SpatialBadge
                        tone={
                          ev.status === "PUBLISHED"
                            ? "lime"
                            : ev.status === "DRAFT"
                            ? "orange"
                            : "rose"
                        }
                      >
                        {ev.status}
                      </SpatialBadge>
                      <SpatialBadge tone="neutral">{ev.category}</SpatialBadge>
                    </div>
                    <h3 className="font-display text-2xl uppercase leading-tight">
                      {ev.title}
                    </h3>
                    <p
                      className={`text-xs font-medium ${
                        isLight ? "text-[#525252]" : "text-[#A1A1AA]"
                      }`}
                    >
                      {ev.venue?.name}, {ev.venue?.city} ·{" "}
                      {new Date(ev.startDate).toLocaleDateString("en-IN", {
                        dateStyle: "medium",
                      })}{" "}
                      · {ev.tiers.length} tier{ev.tiers.length > 1 ? "s" : ""} ·{" "}
                      <span className="font-extrabold text-[#5B1FD6] tabular-nums">
                        {ev.totalSold}/{ev.totalCapacity} sold
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/organizer/events/${ev._id}/checkin`}>
                      <SpatialButton variant="purple" size="sm">
                        <QrCode className="h-3.5 w-3.5" />
                        Gate Check-in
                      </SpatialButton>
                    </Link>
                    <Link to={`/organizer/events/${ev._id}/promos`}>
                      <SpatialButton variant="glass" size="sm">
                        <Tag className="h-3.5 w-3.5 text-[#F54E0B]" />
                        Promos
                      </SpatialButton>
                    </Link>
                    <Link to={`/events/${ev.slug}`}>
                      <SpatialButton variant="glass" size="sm">
                        <ExternalLink className="h-3.5 w-3.5" />
                        View
                      </SpatialButton>
                    </Link>
                    <SpatialButton
                      variant="glass"
                      size="sm"
                      onClick={() => handleToggleStatus(ev)}
                    >
                      {ev.status === "PUBLISHED" ? "Move to Draft" : "Publish"}
                    </SpatialButton>
                    <SpatialButton
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(ev._id)}
                      aria-label="Delete event"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </SpatialButton>
                  </div>
                </div>
              ))}
            </div>
          </GlassPanel>
        )}
      </main>
    </div>
  );
}

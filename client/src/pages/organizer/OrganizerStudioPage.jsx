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
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialSkeleton,
} from "../../components/spatial/SpatialPrimitives";

export default function OrganizerStudioPage() {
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

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-10 max-w-6xl space-y-8 px-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <SpatialBadge tone="indigo">
              <Sparkles className="h-3.5 w-3.5" />
              Organizer Command Center
            </SpatialBadge>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
              Organizer Studio
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Launch events, manage promo codes, and run live QR gate check-ins.
            </p>
          </div>

          <Link to="/organizer/events/new">
            <SpatialButton variant="accent">
              <Plus className="h-4 w-4" />
              Create Event
            </SpatialButton>
          </Link>
        </div>

        {/* KPI Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Total Events",
              value: stats?.totalEvents ?? 0,
              icon: Calendar,
              tone: "text-indigo-300",
            },
            {
              label: "Published Live",
              value: stats?.publishedEvents ?? 0,
              icon: Sparkles,
              tone: "text-emerald-300",
            },
            {
              label: "Tickets Sold",
              value: `${stats?.totalSold ?? 0} / ${stats?.totalCapacity ?? 0}`,
              icon: Users,
              tone: "text-cyan-300",
            },
            {
              label: "Gross Revenue",
              value: `₹${Number(stats?.grossRevenue ?? 0).toLocaleString("en-IN")}`,
              icon: IndianRupee,
              tone: "text-amber-300",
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
                  {loading ? "—" : kpi.value}
                </p>
              </GlassPanel>
            );
          })}
        </div>

        {actionError && (
          <div className="rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3 text-xs text-rose-200">
            {actionError}
          </div>
        )}

        {/* Event List */}
        {loading ? (
          <div className="space-y-4">
            <SpatialSkeleton className="h-28 w-full rounded-3xl" />
            <SpatialSkeleton className="h-28 w-full rounded-3xl" />
          </div>
        ) : events.length === 0 ? (
          <GlassPanel level="window" className="p-12 text-center">
            <Ticket className="mx-auto h-10 w-10 text-indigo-300" />
            <h2 className="mt-4 text-lg font-semibold text-white">
              You haven&apos;t created any events yet
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Publish your first tiered event to see it live on PassFlow Explore.
            </p>
            <div className="mt-5">
              <Link to="/organizer/events/new">
                <SpatialButton variant="primary" size="sm">
                  <Plus className="h-4 w-4" />
                  Create Event
                </SpatialButton>
              </Link>
            </div>
          </GlassPanel>
        ) : (
          <div className="space-y-4">
            {events.map((ev) => (
              <GlassPanel
                key={ev._id}
                level="window"
                className="flex flex-wrap items-center justify-between gap-4 p-5"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <SpatialBadge
                      tone={
                        ev.status === "PUBLISHED"
                          ? "emerald"
                          : ev.status === "DRAFT"
                          ? "amber"
                          : "rose"
                      }
                    >
                      {ev.status}
                    </SpatialBadge>
                    <SpatialBadge tone="neutral">{ev.category}</SpatialBadge>
                  </div>
                  <h3 className="text-lg font-bold text-white">{ev.title}</h3>
                  <p className="text-xs text-slate-400">
                    {ev.venue?.name}, {ev.venue?.city} ·{" "}
                    {new Date(ev.startDate).toLocaleDateString("en-IN", {
                      dateStyle: "medium",
                    })}{" "}
                    · {ev.tiers.length} tier{ev.tiers.length > 1 ? "s" : ""} ·{" "}
                    <span className="text-slate-200 tabular-nums">
                      {ev.totalSold}/{ev.totalCapacity} sold
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/organizer/events/${ev._id}/checkin`}>
                    <SpatialButton variant="primary" size="sm">
                      <QrCode className="h-3.5 w-3.5" />
                      Gate Check-in
                    </SpatialButton>
                  </Link>
                  <Link to={`/organizer/events/${ev._id}/promos`}>
                    <SpatialButton variant="glass" size="sm">
                      <Tag className="h-3.5 w-3.5 text-indigo-300" />
                      Promos
                    </SpatialButton>
                  </Link>
                  <Link to={`/events/${ev.slug}`}>
                    <SpatialButton variant="glass" size="sm">
                      <ExternalLink className="h-3.5 w-3.5" />
                      View Page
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
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </SpatialButton>
                </div>
              </GlassPanel>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
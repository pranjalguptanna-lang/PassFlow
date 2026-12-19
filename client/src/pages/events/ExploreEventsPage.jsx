import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Calendar,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Ticket,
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

const CATEGORIES = [
  "All",
  "Tech",
  "Music",
  "Workshop",
  "Conference",
  "Sports",
  "Comedy",
  "Other",
];

const CATEGORY_GRADIENTS = {
  Tech: "from-indigo-500/40 via-cyan-500/25 to-slate-900",
  Music: "from-fuchsia-500/40 via-violet-500/25 to-slate-900",
  Workshop: "from-emerald-500/35 via-teal-500/20 to-slate-900",
  Conference: "from-blue-500/40 via-indigo-500/25 to-slate-900",
  Sports: "from-amber-500/35 via-orange-500/25 to-slate-900",
  Comedy: "from-rose-500/35 via-pink-500/25 to-slate-900",
  Other: "from-slate-500/35 via-indigo-500/20 to-slate-900",
};

const formatDate = (dateStr) =>
  new Date(dateStr).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatINR = (amount) =>
  amount === 0 ? "Free" : `₹${Number(amount).toLocaleString("en-IN")}`;

export default function ExploreEventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (category !== "All") params.category = category;

        const { data } = await api.get("/events", {
          params,
          signal: controller.signal,
        });
        setEvents(data.data?.events || []);
      } catch (err) {
        if (err.name !== "CanceledError") {
          setEvents([]);
        }
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search, category]);

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-10 max-w-6xl space-y-8 px-4">
        {/* Hero Header */}
        <GlassPanel level="elevated" className="relative overflow-hidden p-7 md:p-10">
          <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <SpatialBadge tone="indigo">
                <Sparkles className="h-3.5 w-3.5" />
                Live Event Discovery
              </SpatialBadge>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-white md:text-5xl">
                Discover experiences built for seamless entry.
              </h1>
              <p className="mt-2.5 text-sm text-slate-300 md:text-base">
                Book verified tiered passes with instant HMAC-signed QR codes and zero gate delays.
              </p>
            </div>

            {user?.role === "ORGANIZER" || user?.role === "ADMIN" ? (
              <Link to="/organizer/events/new">
                <SpatialButton variant="accent" size="md">
                  <Plus className="h-4 w-4" />
                  Host an Event
                </SpatialButton>
              </Link>
            ) : (
              <Link to="/register">
                <SpatialButton variant="glass" size="md">
                  Become an Organizer
                </SpatialButton>
              </Link>
            )}
          </div>

          {/* Search & Category Pills */}
          <div className="mt-7 space-y-4">
            <SpatialInput
              icon={Search}
              placeholder="Search by event name, city, or venue..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-indigo-400/60 bg-indigo-500/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]"
                        : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.1] hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>
        </GlassPanel>

        {/* Events Grid */}
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <SpatialSkeleton key={i} className="h-80 w-full rounded-3xl" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <GlassPanel level="window" className="p-12 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/5">
              <Ticket className="h-7 w-7 text-indigo-300" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-white">
              No live events found
            </h2>
            <p className="mt-1.5 text-sm text-slate-400">
              {search || category !== "All"
                ? "Try clearing your search or switching categories."
                : "Be the first organizer to publish an event on PassFlow."}
            </p>
            {(user?.role === "ORGANIZER" || user?.role === "ADMIN") && (
              <div className="mt-5">
                <Link to="/organizer/events/new">
                  <SpatialButton variant="primary" size="sm">
                    <Plus className="h-4 w-4" />
                    Create Your First Event
                  </SpatialButton>
                </Link>
              </div>
            )}
          </GlassPanel>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => {
              const seatsLeft = event.tiers?.reduce(
                (sum, t) =>
                  sum + Math.max(0, t.totalQuantity - t.soldQuantity - t.heldQuantity),
                0
              );

              return (
                <Link key={event._id} to={`/events/${event.slug}`}>
                  <motion.div
                    whileHover={{ y: -5 }}
                    transition={{ type: "spring", stiffness: 300, damping: 24 }}
                    className="h-full"
                  >
                    <GlassPanel
                      level="window"
                      className="flex h-full flex-col overflow-hidden hover:border-white/[0.22] hover:bg-white/[0.08]"
                    >
                      {/* Banner */}
                      <div className="relative h-44 w-full overflow-hidden border-b border-white/10">
                        {event.bannerUrl ? (
                          <img
                            src={event.bannerUrl}
                            alt={event.title}
                            className="h-full w-full object-cover transition duration-500 hover:scale-105"
                          />
                        ) : (
                          <div
                            className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${
                              CATEGORY_GRADIENTS[event.category] ||
                              CATEGORY_GRADIENTS.Other
                            }`}
                          >
                            <Sparkles className="h-10 w-10 text-white/30" />
                          </div>
                        )}

                        <div className="absolute top-3 left-3">
                          <SpatialBadge tone="neutral">{event.category}</SpatialBadge>
                        </div>
                        <div className="absolute top-3 right-3">
                          <SpatialBadge tone={seatsLeft > 0 ? "emerald" : "rose"}>
                            {seatsLeft > 0 ? `${seatsLeft} left` : "Sold Out"}
                          </SpatialBadge>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="line-clamp-2 text-lg font-bold tracking-tight text-white">
                          {event.title}
                        </h3>

                        <div className="mt-3 space-y-1.5 text-xs text-slate-300">
                          <p className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-300" />
                            <span>{formatDate(event.startDate)}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                            <span className="truncate">
                              {event.venue?.name}, {event.venue?.city}
                            </span>
                          </p>
                        </div>

                        <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-4">
                          <div>
                            <p className="text-[11px] text-slate-400">Starts from</p>
                            <p className="text-base font-bold text-white tabular-nums">
                              {formatINR(event.minPrice)}
                            </p>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
                            View Passes
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </GlassPanel>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
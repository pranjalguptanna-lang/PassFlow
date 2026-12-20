import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Calendar,
  MapPin,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Ticket,
  Zap,
} from "lucide-react";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import FloatingPillNav from "../../components/spatial/FloatingPillNav";
import { GlassPanel } from "../../components/spatial/GlassPanel";
import {
  CircleArrow,
  PopSticker,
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

const CARD_ACCENTS = [
  { bg: "bg-[#5B1FD6]", ink: "text-white", sub: "text-white/75" },
  { bg: "bg-[#F54E0B]", ink: "text-white", sub: "text-white/80" },
  { bg: "bg-[#A3E000]", ink: "text-[#0F0F0F]", sub: "text-[#0F0F0F]/70" },
];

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
  const { isLight } = useTheme();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  const isOrganizer = user?.role === "ORGANIZER" || user?.role === "ADMIN";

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

      <main className="mx-auto mt-6 max-w-6xl space-y-6 px-4">
        {/* SIGNATURE HERO FRAME — Inspired by the Chuckle Pitch Deck Cover */}
        <section className="relative overflow-hidden rounded-[2rem] bg-[#0F0F0F] p-4 sm:p-6 md:p-8">
          {/* Playful bold color accents inside the dark frame */}
          <div className="pointer-events-none absolute -top-24 left-12 h-64 w-64 rounded-full bg-[#F54E0B]/90" />
          <div className="pointer-events-none absolute -bottom-24 right-10 h-72 w-72 rounded-full bg-[#5B1FD6]/90" />
          <div className="pointer-events-none absolute top-1/3 right-1/3 h-40 w-40 rounded-3xl rotate-12 bg-[#A3E000]/90" />

          {/* Crisp thick white cutout frame */}
          <div
            className={`relative z-10 flex min-h-[260px] sm:min-h-[310px] flex-col justify-between rounded-[1.5rem] border-[10px] sm:border-[14px] ${
              isLight ? "border-white" : "border-[#18181D]"
            }`}
          >
            {/* Top row: subtle date/tag + top-right white tab logo */}
            <div className="flex items-start justify-between gap-4">
              <div className="p-4 sm:p-6">
                <p className="text-[11px] font-bold uppercase tracking-widest text-white/85">
                  Live Event Ticketing
                </p>
                <p className="mt-0.5 text-xs font-medium text-white/70">
                  HMAC-SHA256 Signed Entry
                </p>
              </div>

              <div
                className={`-mr-[1px] -mt-[1px] rounded-bl-2xl px-4 pb-2.5 pt-1.5 sm:px-5 sm:pb-3 ${
                  isLight ? "bg-white" : "bg-[#18181D]"
                }`}
              >
                <span className="font-logo text-lg sm:text-2xl uppercase leading-none text-[#F54E0B]">
                  PASSFLOW
                </span>
              </div>
            </div>

            {/* Bottom row: massive bottom-left headline tab + CTA */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div
                className={`-mb-[1px] -ml-[1px] max-w-xl rounded-tr-[1.5rem] px-4 pb-2 pt-3 sm:px-7 sm:pb-3 sm:pt-4 ${
                  isLight ? "bg-white" : "bg-[#18181D]"
                }`}
              >
                <h1
                  className={`font-display text-4xl sm:text-6xl md:text-7xl uppercase leading-[0.92] ${
                    isLight ? "text-[#0F0F0F]" : "text-white"
                  }`}
                >
                  EVENT PASSES
                </h1>
              </div>

              <div className="p-4 sm:p-6">
                {isOrganizer ? (
                  <Link to="/organizer/events/new">
                    <SpatialButton variant="white" size="md">
                      <Plus className="h-4 w-4" />
                      Host an Event
                    </SpatialButton>
                  </Link>
                ) : (
                  <Link to="/register">
                    <SpatialButton variant="white" size="md">
                      Become an Organizer
                    </SpatialButton>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* BENTO ROW: "WHY PASSFLOW" + "OUR PLATFORM" */}
        <section className="grid gap-6 lg:grid-cols-12">
          {/* Left: White Card with tilted Lime sticker */}
          <GlassPanel tone="white" className="group flex flex-col justify-between p-6 sm:p-7 lg:col-span-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl uppercase leading-none">
                  WHY
                </h2>
                <div className="mt-1">
                  <PopSticker
                    tone="limePurple"
                    rotate="-rotate-2"
                    className="text-3xl sm:text-4xl"
                  >
                    PASSFLOW
                  </PopSticker>
                </div>
              </div>
              <a href="#live-events" aria-label="Jump to live events">
                <CircleArrow
                  size="lg"
                  tone={isLight ? "outline" : "outlineWhite"}
                />
              </a>
            </div>

            <p
              className={`mt-6 text-sm leading-relaxed ${
                isLight ? "text-[#383838]" : "text-[#D4D4D8]"
              }`}
            >
              Book verified tiered passes with atomic 10-minute seat locks, instant
              HMAC-signed QR codes, and zero gate delays—built for organizers and
              crowds who move fast.
            </p>
          </GlassPanel>

          {/* Right: Electric Purple Expertise Card */}
          <GlassPanel tone="purple" className="p-6 sm:p-7 lg:col-span-7">
            <h2 className="font-display text-3xl sm:text-4xl uppercase leading-none text-white">
              OUR <span className="text-[#A3E000]">PLATFORM</span>
            </h2>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                {
                  icon: ShieldCheck,
                  title: "Signed QR",
                  desc: "Tamper-proof HMAC-SHA256 entry tokens verified in real time.",
                },
                {
                  icon: Zap,
                  title: "Seat Locks",
                  desc: "Atomic 10-minute checkout holds so seats never oversell.",
                },
                {
                  icon: QrCode,
                  title: "Gate Scanner",
                  desc: "Instant camera check-in console with live tier analytics.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl bg-[#4513AE] p-4 text-white"
                  >
                    <Icon className="h-5 w-5 text-[#A3E000]" />
                    <p className="mt-3 font-display text-lg uppercase tracking-wide">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-white/80">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </GlassPanel>
        </section>

        {/* SEARCH & CATEGORY FILTER BAR */}
        <GlassPanel id="live-events" tone="white" className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-2xl sm:text-3xl uppercase leading-none">
                LIVE <span className="text-[#F54E0B]">EVENTS</span>
              </h2>
              <span className="rounded-full bg-[#F54E0B] px-3 py-1 text-xs font-extrabold text-white tabular-nums">
                {loading ? "…" : events.length}
              </span>
            </div>

            <div className="w-full sm:w-80">
              <SpatialInput
                icon={Search}
                placeholder="Search event, city, or venue..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`cursor-pointer rounded-full border-[1.5px] px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
                    active
                      ? "border-[#F54E0B] bg-[#F54E0B] text-white"
                      : isLight
                      ? "border-[#0F0F0F]/12 bg-[#F4F4F4] text-[#0F0F0F] hover:border-[#0F0F0F]"
                      : "border-white/12 bg-[#22222A] text-white hover:border-white/40"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </GlassPanel>

        {/* EVENTS GRID */}
        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <SpatialSkeleton key={i} className="h-96 w-full" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <GlassPanel tone="white" className="p-12 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#A3E000] text-[#0F0F0F]">
              <Ticket className="h-8 w-8" />
            </div>
            <h2 className="mt-5 font-display text-3xl uppercase">
              No live events found
            </h2>
            <p
              className={`mx-auto mt-2 max-w-md text-sm ${
                isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
              }`}
            >
              {search || category !== "All"
                ? "Try clearing your search or switching categories."
                : "Be the first organizer to publish an event on PassFlow."}
            </p>
            {isOrganizer && (
              <div className="mt-6">
                <Link to="/organizer/events/new">
                  <SpatialButton variant="purple" size="md">
                    <Plus className="h-4 w-4" />
                    Create Your First Event
                  </SpatialButton>
                </Link>
              </div>
            )}
          </GlassPanel>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event, idx) => {
              const seatsLeft = event.tiers?.reduce(
                (sum, t) =>
                  sum +
                  Math.max(0, t.totalQuantity - t.soldQuantity - t.heldQuantity),
                0
              );
              const accent = CARD_ACCENTS[idx % CARD_ACCENTS.length];

              return (
                <Link
                  key={event._id}
                  to={`/events/${event.slug}`}
                  className="group block h-full"
                >
                  <motion.div
                    whileHover={{ y: -5 }}
                    transition={{ type: "spring", stiffness: 360, damping: 24 }}
                    className="h-full"
                  >
                    <GlassPanel
                      tone="white"
                      className="flex h-full flex-col overflow-hidden p-3"
                    >
                      {/* Rounded Inset Banner */}
                      <div
                        className={`relative h-48 w-full overflow-hidden rounded-[1.25rem] ${accent.bg}`}
                      >
                        {event.bannerUrl ? (
                          <img
                            src={event.bannerUrl}
                            alt={event.title}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div
                            className={`flex h-full w-full flex-col items-center justify-center p-4 text-center ${accent.ink}`}
                          >
                            <Sparkles className="h-9 w-9 opacity-80" />
                            <p className="mt-2 font-display text-2xl uppercase tracking-wide opacity-95">
                              {event.category}
                            </p>
                          </div>
                        )}

                        <div className="absolute top-3 left-3">
                          <SpatialBadge tone="white">
                            {event.category}
                          </SpatialBadge>
                        </div>
                        <div className="absolute top-3 right-3">
                          <SpatialBadge tone={seatsLeft > 0 ? "lime" : "orange"}>
                            {seatsLeft > 0 ? `${seatsLeft} left` : "Sold Out"}
                          </SpatialBadge>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
                        <h3 className="line-clamp-2 font-display text-2xl uppercase leading-[1.02]">
                          {event.title}
                        </h3>

                        <div
                          className={`mt-3 space-y-1.5 text-xs font-medium ${
                            isLight ? "text-[#525252]" : "text-[#A1A1AA]"
                          }`}
                        >
                          <p className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#F54E0B]" />
                            <span>{formatDate(event.startDate)}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5B1FD6]" />
                            <span className="truncate">
                              {event.venue?.name}, {event.venue?.city}
                            </span>
                          </p>
                        </div>

                        <div
                          className={`mt-auto flex items-center justify-between border-t pt-4 ${
                            isLight
                              ? "border-[#0F0F0F]/10"
                              : "border-white/10"
                          }`}
                        >
                          <div>
                            <p
                              className={`text-[10px] font-bold uppercase tracking-wider ${
                                isLight ? "text-[#737373]" : "text-[#9CA3AF]"
                              }`}
                            >
                              Starts from
                            </p>
                            <p className="font-display text-2xl uppercase tabular-nums leading-tight">
                              {formatINR(event.minPrice)}
                            </p>
                          </div>
                          <CircleArrow
                            size="md"
                            tone={isLight ? "outline" : "outlineWhite"}
                          />
                        </div>
                      </div>
                    </GlassPanel>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        )}

        {/* BOLD ORANGE VISION BANNER — Direct nod to the orange statement card */}
        <GlassPanel tone="orange" className="px-6 py-12 text-center sm:py-16">
          <p className="text-xs font-bold uppercase tracking-widest text-white/85">
            Our Mission
          </p>
          <h2 className="mx-auto mt-4 max-w-3xl font-display text-3xl sm:text-5xl uppercase leading-[1.08] text-white">
            TO BE THE GO-TO{" "}
            <PopSticker tone="purple" rotate="-rotate-2">
              TICKETING
            </PopSticker>{" "}
            ENGINE FOR EVENTS THAT VALUE SPEED, TRUST, AND{" "}
            <PopSticker tone="lime" rotate="rotate-1">
              ZERO
            </PopSticker>{" "}
            GATE DELAYS.
          </h2>
        </GlassPanel>
      </main>
    </div>
  );
}

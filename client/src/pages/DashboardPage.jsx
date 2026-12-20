import { Link } from "react-router-dom";
import { Compass, Plus, ShieldCheck, Sparkles, Ticket } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import FloatingPillNav from "../components/spatial/FloatingPillNav";
import { GlassPanel } from "../components/spatial/GlassPanel";
import {
  CircleArrow,
  PopSticker,
  SpatialBadge,
  SpatialButton,
} from "../components/spatial/SpatialPrimitives";

export default function DashboardPage() {
  const { user } = useAuth();
  const { isLight } = useTheme();
  const isOrganizer = user?.role === "ORGANIZER" || user?.role === "ADMIN";

  return (
    <div className="pb-24">
      <FloatingPillNav />

      <main className="mx-auto mt-8 max-w-6xl space-y-6 px-4">
        {/* Top Welcome Bento Row */}
        <div className="grid gap-6 lg:grid-cols-12">
          <GlassPanel tone="white" className="p-7 sm:p-9 lg:col-span-8">
            <SpatialBadge tone="lime">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified {user?.role} Session
            </SpatialBadge>
            <h1 className="mt-4 font-display text-4xl sm:text-6xl uppercase leading-[0.98]">
              HEY{" "}
              <PopSticker tone="purple" rotate="-rotate-1">
                {user?.name?.split(" ")[0] || "THERE"}
              </PopSticker>
            </h1>
            <p
              className={`mt-3 text-sm font-medium ${
                isLight ? "text-[#525252]" : "text-[#A1A1AA]"
              }`}
            >
              {user?.email}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              {isOrganizer && (
                <>
                  <Link to="/organizer/studio">
                    <SpatialButton variant="purple">
                      Open Organizer Studio
                    </SpatialButton>
                  </Link>
                  <Link to="/organizer/events/new">
                    <SpatialButton variant="accent">
                      <Plus className="h-4 w-4" />
                      Create New Event
                    </SpatialButton>
                  </Link>
                </>
              )}
              <Link to="/passes">
                <SpatialButton variant={isOrganizer ? "glass" : "primary"}>
                  <Ticket className="h-4 w-4" />
                  My Pass Vault
                </SpatialButton>
              </Link>
              <Link to="/explore">
                <SpatialButton variant="glass">
                  <Compass className="h-4 w-4" />
                  Explore Live Events
                </SpatialButton>
              </Link>
            </div>
          </GlassPanel>

          {/* Role Accent Card */}
          <GlassPanel
            tone={isOrganizer ? "purple" : "orange"}
            className="flex flex-col justify-between p-7 lg:col-span-4"
          >
            <div className="flex items-start justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-white/80">
                Account Role
              </span>
              {isOrganizer ? (
                <Sparkles className="h-7 w-7 text-[#A3E000]" />
              ) : (
                <Ticket className="h-7 w-7 text-[#A3E000]" />
              )}
            </div>
            <div className="mt-8">
              <p className="font-display text-4xl uppercase text-white">
                {user?.role}
              </p>
              <p className="mt-2 text-xs text-white/80">
                {isOrganizer
                  ? "Publish events, manage promo codes, and run live QR gate check-ins."
                  : "Browse live events, lock tickets securely, and store HMAC-signed QR passes."}
              </p>
            </div>
          </GlassPanel>
        </div>

        {/* Quick Action Bento Cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Link to="/explore" className="group block">
            <GlassPanel tone="lime" className="flex h-full flex-col justify-between p-6">
              <div className="flex items-start justify-between">
                <Compass className="h-7 w-7 text-[#0F0F0F]" />
                <CircleArrow size="md" tone="outline" />
              </div>
              <div className="mt-8">
                <h2 className="font-display text-2xl uppercase text-[#0F0F0F]">
                  Explore Events
                </h2>
                <p className="mt-1 text-xs font-medium text-[#0F0F0F]/75">
                  Discover live concerts, summits, workshops, and more.
                </p>
              </div>
            </GlassPanel>
          </Link>

          <Link to="/passes" className="group block">
            <GlassPanel tone="white" className="flex h-full flex-col justify-between p-6">
              <div className="flex items-start justify-between">
                <Ticket className="h-7 w-7 text-[#5B1FD6]" />
                <CircleArrow
                  size="md"
                  tone={isLight ? "outline" : "outlineWhite"}
                />
              </div>
              <div className="mt-8">
                <h2 className="font-display text-2xl uppercase">
                  My Pass Vault
                </h2>
                <p
                  className={`mt-1 text-xs font-medium ${
                    isLight ? "text-[#525252]" : "text-[#A1A1AA]"
                  }`}
                >
                  Open fullscreen scannable QR codes and download PNG tickets.
                </p>
              </div>
            </GlassPanel>
          </Link>

          {isOrganizer && (
            <Link to="/organizer/studio" className="group block">
              <GlassPanel tone="ink" className="flex h-full flex-col justify-between p-6">
                <div className="flex items-start justify-between">
                  <Sparkles className="h-7 w-7 text-[#A3E000]" />
                  <CircleArrow size="md" tone="outlineWhite" />
                </div>
                <div className="mt-8">
                  <h2 className="font-display text-2xl uppercase text-white">
                    Organizer Studio
                  </h2>
                  <p className="mt-1 text-xs font-medium text-white/75">
                    Track revenue, tickets sold, promos, and live gate check-in.
                  </p>
                </div>
              </GlassPanel>
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}

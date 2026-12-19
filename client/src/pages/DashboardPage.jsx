import { Link } from "react-router-dom";
import { ArrowRight, Compass, Plus, ShieldCheck, Sparkles, Ticket } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import FloatingPillNav from "../components/spatial/FloatingPillNav";
import { GlassPanel } from "../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
} from "../components/spatial/SpatialPrimitives";

export default function DashboardPage() {
  const { user } = useAuth();
  const isOrganizer = user?.role === "ORGANIZER" || user?.role === "ADMIN";

  return (
    <div className="pb-20">
      <FloatingPillNav />

      <main className="mx-auto mt-10 max-w-5xl space-y-6 px-4">
        <GlassPanel level="elevated" className="p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <SpatialBadge tone="emerald">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified {user?.role} Session
              </SpatialBadge>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
                Welcome, {user?.name}
              </h1>
              <p className="mt-1 text-sm text-slate-400">{user?.email}</p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
              {isOrganizer ? (
                <Sparkles className="h-6 w-6 text-indigo-300" />
              ) : (
                <Ticket className="h-6 w-6 text-cyan-300" />
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {isOrganizer && (
              <>
                <Link to="/organizer/studio">
                  <SpatialButton variant="accent">
                    Open Organizer Studio
                    <ArrowRight className="h-4 w-4" />
                  </SpatialButton>
                </Link>
                <Link to="/organizer/events/new">
                  <SpatialButton variant="glass">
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
      </main>
    </div>
  );
}
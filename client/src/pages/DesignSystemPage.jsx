import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  QrCode,
  Search,
  ShieldCheck,
  Ticket,
  Wifi,
} from "lucide-react";
import api from "../lib/api";
import FloatingPillNav from "../components/spatial/FloatingPillNav";
import { GlassPanel } from "../components/spatial/GlassPanel";
import {
  SpatialBadge,
  SpatialButton,
  SpatialInput,
  SpatialModal,
  SpatialSkeleton,
} from "../components/spatial/SpatialPrimitives";

export default function DesignSystemPage() {
  const [apiStatus, setApiStatus] = useState("checking");
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    api
      .get("/health")
      .then((res) => {
        if (res.data?.success) setApiStatus("online");
      })
      .catch(() => setApiStatus("offline"));
  }, []);

  return (
    <div className="pb-20">
      <FloatingPillNav />

      <main className="mx-auto mt-10 max-w-5xl space-y-8 px-4">
        {/* Header & Live API Pill */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <SpatialBadge tone="indigo">Phase 1B · Spatial UI Kit</SpatialBadge>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-white md:text-4xl">
              PassFlow Spatial Design System
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Frosted glass Z-axis hierarchy, floating ornaments, and tactile spring physics.
            </p>
          </div>

          <SpatialBadge
            tone={
              apiStatus === "online"
                ? "emerald"
                : apiStatus === "offline"
                ? "rose"
                : "amber"
            }
          >
            <Wifi className="h-3.5 w-3.5" />
            {apiStatus === "online"
              ? "Express API :5001 Connected"
              : apiStatus === "offline"
              ? "Backend Offline"
              : "Connecting API..."}
          </SpatialBadge>
        </div>

        {/* Interactive Spatial Pass Preview + Controls */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Z-2 Interactive Ticket Pass */}
          <motion.div
            whileHover={{ rotateX: 3, rotateY: -4, y: -4 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            style={{ transformPerspective: 1000 }}
          >
            <GlassPanel level="elevated" className="relative overflow-hidden p-6">
              <div className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-indigo-500/25 blur-3xl" />

              <div className="flex items-start justify-between">
                <div>
                  <SpatialBadge tone="emerald">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    HMAC-SHA256 Verified Pass
                  </SpatialBadge>
                  <h2 className="mt-4 text-xl font-bold tracking-tight text-white">
                    Kolkata Tech Summit 2027
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Salt Lake Auditorium · VIP All-Access Tier
                  </p>
                </div>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                  <QrCode className="h-8 w-8 text-cyan-300" />
                </div>
              </div>

              <div className="my-5 border-t border-dashed border-white/15" />

              <div className="flex items-center justify-between text-xs">
                <div>
                  <p className="text-slate-400">PASS ID</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-100 tabular-nums">
                    PF-2027-8841A
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400">PAID VIA RAZORPAY</p>
                  <p className="mt-0.5 font-semibold text-emerald-300 tabular-nums">
                    ₹1,499.00
                  </p>
                </div>
              </div>
            </GlassPanel>
          </motion.div>

          {/* Z-1 Window: Primitives Showcase */}
          <GlassPanel level="window" className="space-y-5 p-6">
            <h3 className="text-base font-semibold tracking-tight text-white">
              Core Interactive Primitives
            </h3>

            <SpatialInput
              label="Promo Code / Event Search"
              placeholder="Try EARLYBIRD25 or Kolkata..."
              icon={Search}
            />

            <div className="flex flex-wrap gap-2.5">
              <SpatialButton variant="primary" onClick={() => setModalOpen(true)}>
                <Ticket className="h-4 w-4" />
                Open Spatial Modal
              </SpatialButton>
              <SpatialButton variant="accent">Accent CTA</SpatialButton>
              <SpatialButton variant="glass">Glass Secondary</SpatialButton>
              <SpatialButton variant="danger">Cancel Pass</SpatialButton>
            </div>

            <div className="flex flex-wrap gap-2">
              <SpatialBadge tone="emerald">
                <CheckCircle2 className="h-3 w-3" /> Checked In
              </SpatialBadge>
              <SpatialBadge tone="amber">Hold: 09:42</SpatialBadge>
              <SpatialBadge tone="rose">Refunded</SpatialBadge>
              <SpatialBadge tone="neutral">Early Bird</SpatialBadge>
            </div>
          </GlassPanel>
        </div>

        {/* Loading Skeleton Preview */}
        <GlassPanel level="window" className="p-6">
          <p className="mb-3 text-xs font-medium tracking-wide text-slate-400 uppercase">
            Spatial Loading Skeletons
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <SpatialSkeleton className="h-20 w-full" />
            <SpatialSkeleton className="h-20 w-full" />
            <SpatialSkeleton className="h-20 w-full" />
          </div>
        </GlassPanel>
      </main>

      <SpatialModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Spatial Modal Verified"
      >
        <p className="text-sm text-slate-300">
          Your translucent Spatial UI layer, Framer Motion spring transitions, and Express API bridge are ready for Phase 2 (MongoDB Atlas + Multi-Account Auth & Emails).
        </p>
        <div className="mt-5 flex justify-end">
          <SpatialButton variant="primary" size="sm" onClick={() => setModalOpen(false)}>
            Looks Great
          </SpatialButton>
        </div>
      </SpatialModal>
    </div>
  );
}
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
  CircleArrow,
  PopSticker,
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

      <main className="mx-auto mt-8 max-w-6xl space-y-6 px-4">
        {/* Header */}
        <GlassPanel
          tone="white"
          className="flex flex-wrap items-center justify-between gap-4 p-6 sm:p-8"
        >
          <div>
            <SpatialBadge tone="purple">PassFlow Pop-Editorial UI Kit</SpatialBadge>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl uppercase leading-none">
              DESIGN{" "}
              <PopSticker tone="limePurple" rotate="-rotate-2">
                SYSTEM
              </PopSticker>
            </h1>
            <p className="mt-2 text-sm opacity-70">
              High-contrast Bento blocks, tilted stickers, condensed display typography, and bold pop accents.
            </p>
          </div>

          <SpatialBadge
            tone={
              apiStatus === "online"
                ? "lime"
                : apiStatus === "offline"
                ? "orange"
                : "neutral"
            }
          >
            <Wifi className="h-3.5 w-3.5" />
            {apiStatus === "online"
              ? "Express API Connected"
              : apiStatus === "offline"
              ? "Backend Offline"
              : "Connecting API..."}
          </SpatialBadge>
        </GlassPanel>

        {/* Pass Preview + Primitives */}
        <div className="grid gap-6 md:grid-cols-2">
          <motion.div
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 320, damping: 22 }}
          >
            <GlassPanel tone="purple" className="p-7 text-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <SpatialBadge tone="lime">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    HMAC-SHA256 Verified Pass
                  </SpatialBadge>
                  <h2 className="mt-4 font-display text-3xl uppercase leading-tight">
                    Kolkata Tech Summit 2027
                  </h2>
                  <p className="mt-1 text-xs text-white/80">
                    Salt Lake Auditorium · VIP All-Access Tier
                  </p>
                </div>
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#A3E000] text-[#0F0F0F]">
                  <QrCode className="h-8 w-8" />
                </div>
              </div>

              <div className="my-5 border-t border-dashed border-white/25" />

              <div className="flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold uppercase tracking-wider text-white/65">
                    Pass ID
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-extrabold">
                    PF-2027-8841A
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold uppercase tracking-wider text-white/65">
                    Paid
                  </p>
                  <p className="mt-0.5 font-display text-2xl text-[#A3E000]">
                    ₹1,499
                  </p>
                </div>
              </div>
            </GlassPanel>
          </motion.div>

          <GlassPanel tone="white" className="space-y-5 p-7">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl uppercase">
                Core Primitives
              </h3>
              <CircleArrow size="md" tone="outline" />
            </div>

            <SpatialInput
              label="Promo Code / Event Search"
              placeholder="Try EARLYBIRD25 or Kolkata..."
              icon={Search}
            />

            <div className="flex flex-wrap gap-2.5">
              <SpatialButton
                variant="primary"
                onClick={() => setModalOpen(true)}
              >
                <Ticket className="h-4 w-4" />
                Open Modal
              </SpatialButton>
              <SpatialButton variant="accent">Orange CTA</SpatialButton>
              <SpatialButton variant="purple">Purple CTA</SpatialButton>
              <SpatialButton variant="lime">Lime CTA</SpatialButton>
            </div>

            <div className="flex flex-wrap gap-2">
              <SpatialBadge tone="lime">
                <CheckCircle2 className="h-3 w-3" /> Checked In
              </SpatialBadge>
              <SpatialBadge tone="orange">Hold: 09:42</SpatialBadge>
              <SpatialBadge tone="purple">Early Bird</SpatialBadge>
              <SpatialBadge tone="ink">VIP</SpatialBadge>
            </div>
          </GlassPanel>
        </div>

        {/* Color Block Palette Showcase */}
        <div className="grid gap-4 sm:grid-cols-4">
          <GlassPanel tone="purple" className="p-5">
            <p className="font-display text-3xl uppercase">#5B1FD6</p>
            <p className="mt-1 text-xs font-bold text-white/80">Electric Purple</p>
          </GlassPanel>
          <GlassPanel tone="orange" className="p-5">
            <p className="font-display text-3xl uppercase">#F54E0B</p>
            <p className="mt-1 text-xs font-bold text-white/85">Punchy Orange</p>
          </GlassPanel>
          <GlassPanel tone="lime" className="p-5">
            <p className="font-display text-3xl uppercase">#A3E000</p>
            <p className="mt-1 text-xs font-bold text-[#0F0F0F]/75">Acid Lime</p>
          </GlassPanel>
          <GlassPanel tone="ink" className="p-5">
            <p className="font-display text-3xl uppercase">#0F0F0F</p>
            <p className="mt-1 text-xs font-bold text-white/75">Ink Black</p>
          </GlassPanel>
        </div>

        <GlassPanel tone="white" className="p-6">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider opacity-60">
            Loading Skeletons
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
        title="Modal Verified"
      >
        <p className="text-sm opacity-80">
          PassFlow&apos;s bold neo-pop Bento UI layer is active with zero backend modifications.
        </p>
        <div className="mt-5 flex justify-end">
          <SpatialButton
            variant="accent"
            size="sm"
            onClick={() => setModalOpen(false)}
          >
            Looks Great
          </SpatialButton>
        </div>
      </SpatialModal>
    </div>
  );
}

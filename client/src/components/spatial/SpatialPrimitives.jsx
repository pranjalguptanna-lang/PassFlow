import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

export function SpatialButton({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  const variants = {
    primary:
      "bg-white text-slate-950 hover:bg-slate-100 shadow-[0_8px_30px_rgba(255,255,255,0.18)]",
    glass:
      "bg-white/[0.08] text-slate-100 border border-white/[0.16] hover:bg-white/[0.14] backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]",
    accent:
      "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white hover:brightness-110 shadow-[0_8px_28px_rgba(99,102,241,0.35)]",
    danger:
      "bg-rose-500/20 text-rose-200 border border-rose-400/30 hover:bg-rose-500/30",
  };

  const sizes = {
    sm: "px-3.5 py-1.5 text-xs",
    md: "px-5 py-2.5 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <motion.button
      whileHover={{ scale: 1.015 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-semibold tracking-tight transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function SpatialBadge({ children, tone = "neutral", className = "" }) {
  const tones = {
    neutral: "bg-white/[0.08] text-slate-200 border-white/[0.14]",
    emerald: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
    amber: "bg-amber-400/15 text-amber-300 border-amber-400/30",
    rose: "bg-rose-400/15 text-rose-300 border-rose-400/30",
    indigo: "bg-indigo-400/15 text-indigo-300 border-indigo-400/30",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-md ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function SpatialInput({ label, error, icon: Icon, className = "", ...props }) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label className="block text-xs font-medium tracking-wide text-slate-300">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        )}
        <input
          className={`w-full rounded-2xl border border-white/[0.12] bg-white/[0.05] px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 backdrop-blur-xl outline-none transition focus:border-indigo-400/60 focus:bg-white/[0.08] focus:ring-2 focus:ring-indigo-500/20 ${
            Icon ? "pl-10" : ""
          } ${error ? "border-rose-400/60" : ""} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-rose-300">{error}</p>}
    </div>
  );
}

export function SpatialModal({ isOpen, onClose, title, children }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/65 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative z-10 w-full max-w-md rounded-3xl border border-white/[0.16] bg-slate-950/80 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_30px_80px_rgba(0,0,0,0.65)] backdrop-blur-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold tracking-tight text-slate-50">
                {title}
              </h3>
              <button
                onClick={onClose}
                className="cursor-pointer rounded-full border border-white/10 bg-white/5 p-1.5 text-slate-400 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function SpatialSkeleton({ className = "h-24 w-full" }) {
  return (
    <div
      className={`animate-pulse rounded-2xl border border-white/[0.08] bg-white/[0.06] ${className}`}
    />
  );
}
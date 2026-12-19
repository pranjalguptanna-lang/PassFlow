import { motion } from "framer-motion";

const elevationStyles = {
  window:
    "bg-white/[0.05] backdrop-blur-2xl border border-white/[0.11] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_20px_50px_rgba(0,0,0,0.35)]",
  elevated:
    "bg-white/[0.08] backdrop-blur-3xl border border-white/[0.15] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_60px_rgba(0,0,0,0.48)]",
  ornament:
    "bg-slate-900/55 backdrop-blur-3xl border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_16px_40px_rgba(0,0,0,0.5)]",
};

export function GlassPanel({
  children,
  level = "window",
  hover = false,
  className = "",
  ...props
}) {
  return (
    <motion.div
      whileHover={hover ? { y: -3, transition: { type: "spring", stiffness: 320, damping: 26 } } : undefined}
      className={`rounded-3xl transition-colors duration-300 ${elevationStyles[level]} ${
        hover ? "hover:border-white/[0.22] hover:bg-white/[0.10]" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
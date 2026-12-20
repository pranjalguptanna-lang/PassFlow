import { motion } from "framer-motion";
import { useTheme } from "../../context/ThemeContext";

export function GlassPanel({
  children,
  level = "window",
  tone,
  hover = false,
  className = "",
  ...props
}) {
  const { isLight } = useTheme();

  const surfaceStyles = {
    white: isLight
      ? "bg-white text-[#0F0F0F] border border-[#0F0F0F]/[0.07]"
      : "bg-[#18181D] text-white border border-white/[0.1]",
    soft: isLight
      ? "bg-[#F5F5F5] text-[#0F0F0F] border border-[#0F0F0F]/[0.08]"
      : "bg-[#22222A] text-white border border-white/[0.1]",
    purple: "bg-[#5B1FD6] text-white border border-[#5B1FD6]",
    purpleDark: "bg-[#4513AE] text-white border border-white/10",
    orange: "bg-[#F54E0B] text-white border border-[#F54E0B]",
    lime: "bg-[#A3E000] text-[#0F0F0F] border border-[#0F0F0F]/[0.08]",
    ink: "bg-[#0F0F0F] text-white border border-[#0F0F0F]",
  };

  const defaultTone =
    level === "elevated" ? "white" : level === "ornament" ? "ink" : "white";
  const resolvedTone = tone || defaultTone;

  return (
    <motion.div
      whileHover={
        hover
          ? {
              y: -4,
              transition: { type: "spring", stiffness: 360, damping: 24 },
            }
          : undefined
      }
      className={`rounded-[1.75rem] transition-colors duration-200 ${
        surfaceStyles[resolvedTone] || surfaceStyles.white
      } ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}

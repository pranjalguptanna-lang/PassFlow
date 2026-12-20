import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, X } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export function SpatialButton({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}) {
  const { isLight } = useTheme();

  const variants = {
    primary: isLight
      ? "bg-[#0F0F0F] text-white hover:bg-[#262626] border border-[#0F0F0F]"
      : "bg-[#A3E000] text-[#0F0F0F] hover:bg-[#B4F000] border border-[#A3E000]",
    accent:
      "bg-[#F54E0B] text-white hover:bg-[#D94004] border border-[#F54E0B]",
    purple:
      "bg-[#5B1FD6] text-white hover:bg-[#4513AE] border border-[#5B1FD6]",
    lime:
      "bg-[#A3E000] text-[#0F0F0F] hover:bg-[#93CA00] border border-[#A3E000]",
    glass: isLight
      ? "bg-white text-[#0F0F0F] border-[1.5px] border-[#0F0F0F]/15 hover:border-[#0F0F0F] hover:bg-[#F5F5F5]"
      : "bg-[#22222A] text-white border border-white/15 hover:border-white/35 hover:bg-[#2B2B35]",
    white:
      "bg-white text-[#0F0F0F] border border-white hover:bg-[#F2F2F2]",
    danger: isLight
      ? "bg-[#FFEBE3] text-[#C93600] border border-[#F54E0B]/30 hover:bg-[#F54E0B] hover:text-white"
      : "bg-[#F54E0B]/20 text-[#FF8A5C] border border-[#F54E0B]/40 hover:bg-[#F54E0B] hover:text-white",
  };

  const sizes = {
    sm: "px-3.5 py-1.5 text-xs",
    md: "px-5 py-2.5 text-sm",
    lg: "px-7 py-3.5 text-base",
  };

  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 24 }}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-bold tracking-tight transition disabled:cursor-not-allowed disabled:opacity-45 ${
        variants[variant] || variants.primary
      } ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function SpatialBadge({ children, tone = "neutral", className = "" }) {
  const { isLight } = useTheme();

  const tones = {
    neutral: isLight
      ? "bg-[#F0F0F0] text-[#0F0F0F] border-[#0F0F0F]/10"
      : "bg-white/10 text-white border-white/15",
    emerald: "bg-[#A3E000] text-[#0F0F0F] border-[#0F0F0F]/10",
    lime: "bg-[#A3E000] text-[#0F0F0F] border-[#0F0F0F]/10",
    amber: "bg-[#F54E0B] text-white border-[#F54E0B]",
    orange: "bg-[#F54E0B] text-white border-[#F54E0B]",
    rose: isLight
      ? "bg-[#FFE5DC] text-[#C93600] border-[#F54E0B]/30"
      : "bg-[#F54E0B]/20 text-[#FF8A5C] border-[#F54E0B]/40",
    indigo: "bg-[#5B1FD6] text-white border-[#5B1FD6]",
    purple: "bg-[#5B1FD6] text-white border-[#5B1FD6]",
    white: "bg-white text-[#0F0F0F] border-[#0F0F0F]/10",
    ink: "bg-[#0F0F0F] text-white border-[#0F0F0F]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wide ${
        tones[tone] || tones.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}

export function PopSticker({
  children,
  tone = "purple",
  rotate = "-rotate-2",
  className = "",
}) {
  const tones = {
    purple: "bg-[#5B1FD6] text-white",
    lime: "bg-[#A3E000] text-[#0F0F0F]",
    limePurple: "bg-[#A3E000] text-[#5B1FD6]",
    orange: "bg-[#F54E0B] text-white",
    white: "bg-white text-[#0F0F0F]",
    ink: "bg-[#0F0F0F] text-white",
  };

  return (
    <span
      className={`pop-sticker inline-block align-baseline font-display uppercase ${
        tones[tone] || tones.purple
      } ${rotate} ${className}`}
    >
      {children}
    </span>
  );
}

export function CircleArrow({ size = "md", tone = "outline", className = "" }) {
  const sizes = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  };
  const iconSizes = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  };
  const tones = {
    outline: "border-[1.5px] border-[#0F0F0F] text-[#0F0F0F] bg-transparent",
    outlineWhite: "border-[1.5px] border-white text-white bg-transparent",
    solid: "bg-[#0F0F0F] text-white",
    orange: "bg-[#F54E0B] text-white",
    lime: "bg-[#A3E000] text-[#0F0F0F]",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:rotate-12 ${
        sizes[size]
      } ${tones[tone]} ${className}`}
    >
      <ArrowUpRight className={iconSizes[size]} strokeWidth={2} />
    </span>
  );
}

export function SpatialInput({
  label,
  error,
  icon: Icon,
  className = "",
  ...props
}) {
  const { isLight } = useTheme();

  return (
    <div className="space-y-1.5">
      {label && (
        <label
          className={`block text-[11px] font-bold uppercase tracking-wider ${
            isLight ? "text-[#383838]" : "text-[#D4D4D8]"
          }`}
        >
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            className={`pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 ${
              isLight ? "text-[#6E6E6E]" : "text-[#9CA3AF]"
            }`}
          />
        )}
        <input
          className={`w-full rounded-2xl border-[1.5px] px-4 py-3 text-sm font-medium outline-none transition ${
            isLight
              ? "border-[#0F0F0F]/15 bg-[#F8F8F8] text-[#0F0F0F] placeholder-[#8A8A8A] focus:border-[#5B1FD6] focus:bg-white focus:ring-2 focus:ring-[#5B1FD6]/15"
              : "border-white/15 bg-[#22222A] text-white placeholder-[#71717A] focus:border-[#A3E000] focus:ring-2 focus:ring-[#A3E000]/15"
          } ${Icon ? "pl-11" : ""} ${
            error ? "border-[#F54E0B]" : ""
          } ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-xs font-semibold text-[#F54E0B]">{error}</p>}
    </div>
  );
}

export function SpatialModal({ isOpen, onClose, title, children }) {
  const { isLight } = useTheme();

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0F0F0F]/65 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className={`relative z-10 w-full max-w-md rounded-[1.75rem] border-2 p-6 ${
              isLight
                ? "border-[#0F0F0F] bg-white text-[#0F0F0F]"
                : "border-white/20 bg-[#18181D] text-white"
            }`}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-2xl uppercase tracking-wide">
                {title}
              </h3>
              <button
                onClick={onClose}
                className={`cursor-pointer rounded-full border p-1.5 transition ${
                  isLight
                    ? "border-[#0F0F0F]/15 text-[#0F0F0F] hover:bg-[#0F0F0F] hover:text-white"
                    : "border-white/15 text-white hover:bg-white hover:text-[#0F0F0F]"
                }`}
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
  const { isLight } = useTheme();
  return (
    <div
      className={`animate-pulse rounded-[1.75rem] ${
        isLight ? "bg-[#DCDCDC]" : "bg-[#22222A]"
      } ${className}`}
    />
  );
}

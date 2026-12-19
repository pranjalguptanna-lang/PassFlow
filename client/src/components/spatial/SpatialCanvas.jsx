import { useTheme } from "../../context/ThemeContext";

export default function SpatialCanvas({ children }) {
  const { isLight } = useTheme();

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden transition-colors duration-300 ${
        isLight
          ? "bg-[#F6F1E9] text-[#241A14] selection:bg-[#2E2017]/15"
          : "bg-[#14100D] text-[#F8F2EA] selection:bg-[#D8AE7E]/25"
      }`}
    >
      {/* Subtle Warm Ambient Glows */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div
          className={`absolute -top-44 -left-32 h-[28rem] w-[28rem] rounded-full blur-[130px] transition-opacity duration-500 ${
            isLight ? "bg-[#DFCBB2]/40" : "bg-[#6B4A2E]/20"
          }`}
        />
        <div
          className={`absolute top-1/3 -right-36 h-[26rem] w-[26rem] rounded-full blur-[130px] transition-opacity duration-500 ${
            isLight ? "bg-[#E9DCC9]/45" : "bg-[#8F653E]/15"
          }`}
        />
        <div
          className={`absolute -bottom-44 left-1/3 h-[24rem] w-[24rem] rounded-full blur-[140px] transition-opacity duration-500 ${
            isLight ? "bg-[#D8C3A8]/30" : "bg-[#4A3321]/20"
          }`}
        />
      </div>

      <div className="relative z-10">{children}</div>
    </div>
  );
}
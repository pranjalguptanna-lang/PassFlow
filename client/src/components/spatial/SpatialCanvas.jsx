import { useTheme } from "../../context/ThemeContext";

export default function SpatialCanvas({ children }) {
  const { isLight } = useTheme();

  return (
    <div
      className={`relative min-h-screen w-full overflow-x-hidden transition-colors duration-200 ${
        isLight
          ? "bg-[#EBEBEB] text-[#0F0F0F] selection:bg-[#A3E000] selection:text-[#0F0F0F]"
          : "bg-[#0F0F12] text-[#F7F7F7] selection:bg-[#A3E000] selection:text-[#0F0F0F]"
      }`}
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
}

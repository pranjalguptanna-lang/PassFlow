import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Moon, Sun } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { SpatialButton } from "./SpatialPrimitives";

export default function FloatingPillNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { isLight, setTheme } = useTheme();

  const isOrganizer = user?.role === "ORGANIZER" || user?.role === "ADMIN";
  const isAdmin = user?.role === "ADMIN";

  const navLinks = [
    { label: "Explore", to: "/explore" },
    ...(isAuthenticated ? [{ label: "My Passes", to: "/passes" }] : []),
    ...(isOrganizer ? [{ label: "Studio", to: "/organizer/studio" }] : []),
    ...(isAdmin ? [{ label: "Admin", to: "/studio" }] : []),
    ...(isAuthenticated ? [{ label: "Dashboard", to: "/dashboard" }] : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-4 z-40 mx-auto max-w-6xl px-4">
      <nav
        className={`flex w-full items-center justify-between gap-3 rounded-full border-[1.5px] px-4 py-2 sm:px-5 sm:py-2.5 transition-colors duration-200 ${
          isLight
            ? "border-[#0F0F0F]/10 bg-white/95 backdrop-blur-md"
            : "border-white/12 bg-[#18181D]/95 backdrop-blur-md"
        }`}
      >
        {/* Chunky Chuckle-inspired Brand Wordmark */}
        <Link to="/explore" className="flex shrink-0 items-center gap-2">
          <span
            className={`font-logo text-[22px] sm:text-2xl uppercase leading-none tracking-tight ${
              isLight ? "text-[#F54E0B]" : "text-[#A3E000]"
            }`}
          >
            PASSFLOW
          </span>
        </Link>

        {/* Pill Navigation Links */}
        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const active =
              pathname === item.to ||
              (item.to === "/organizer/studio" &&
                pathname.startsWith("/organizer"));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
                  active
                    ? isLight
                      ? "bg-[#5B1FD6] text-white"
                      : "bg-[#A3E000] text-[#0F0F0F]"
                    : isLight
                    ? "text-[#383838] hover:bg-[#EBEBEB] hover:text-[#0F0F0F]"
                    : "text-[#D4D4D8] hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* Right Controls + Theme Switch */}
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Theme switcher"
            className={`inline-flex items-center rounded-full border p-0.5 ${
              isLight
                ? "border-[#0F0F0F]/10 bg-[#EBEBEB]"
                : "border-white/12 bg-[#22222A]"
            }`}
          >
            <button
              type="button"
              onClick={() => setTheme("light")}
              aria-label="Light mode"
              title="Light mode"
              className={`cursor-pointer rounded-full p-1.5 transition ${
                isLight
                  ? "bg-white text-[#0F0F0F]"
                  : "text-[#9CA3AF] hover:text-white"
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              aria-label="Dark mode"
              title="Dark mode"
              className={`cursor-pointer rounded-full p-1.5 transition ${
                !isLight
                  ? "bg-[#5B1FD6] text-white"
                  : "text-[#6E6E6E] hover:text-[#0F0F0F]"
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
            </button>
          </div>

          {isAuthenticated ? (
            <>
              <span
                className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide sm:inline-flex ${
                  isLight
                    ? "bg-[#A3E000] text-[#0F0F0F]"
                    : "bg-[#5B1FD6] text-white"
                }`}
              >
                <span>{user.name.split(" ")[0]}</span>
                <span className="opacity-45">·</span>
                <span>{user.role}</span>
              </span>
              <SpatialButton variant="glass" size="sm" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </SpatialButton>
            </>
          ) : (
            <>
              <Link to="/login">
                <SpatialButton variant="glass" size="sm">
                  Sign In
                </SpatialButton>
              </Link>
              <Link to="/register">
                <SpatialButton variant="accent" size="sm">
                  Get Started
                </SpatialButton>
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

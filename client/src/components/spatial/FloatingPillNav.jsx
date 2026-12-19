import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Moon, Sun, Ticket } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { SpatialButton } from "./SpatialPrimitives";

export default function FloatingPillNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const { isLight, setTheme } = useTheme();

  const isOrganizer = user?.role === "ORGANIZER" || user?.role === "ADMIN";

  const navLinks = [
    { label: "Explore", to: "/explore" },
    ...(isAuthenticated ? [{ label: "My Passes", to: "/passes" }] : []),
    ...(isOrganizer ? [{ label: "Studio", to: "/organizer/studio" }] : []),
    ...(isAuthenticated ? [{ label: "Dashboard", to: "/dashboard" }] : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-4 z-40 mx-auto flex max-w-6xl justify-center px-4">
      <nav
        className={`flex w-full items-center justify-between rounded-2xl border px-5 py-2.5 backdrop-blur-2xl transition-colors duration-300 ${
          isLight
            ? "border-[#E3D8C8] bg-[#FFFDF9]/90 shadow-[0_8px_28px_rgba(46,32,23,0.06)]"
            : "border-[#E8D0B6]/15 bg-[#1D1713]/85 shadow-[0_14px_38px_rgba(0,0,0,0.45)]"
        }`}
      >
        {/* Minimalist Ticket Brand */}
        <Link to="/explore" className="flex items-center gap-2.5">
          <Ticket
            className={`h-5 w-5 -rotate-12 ${
              isLight ? "text-[#5C4332]" : "text-[#D8AE7E]"
            }`}
          />
          <span
            className={`text-base font-bold tracking-tight ${
              isLight ? "text-[#241A14]" : "text-[#F8F2EA]"
            }`}
          >
            PassFlow
          </span>
        </Link>

        {/* Clean Underline Navigation Links */}
        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => {
            const active = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`relative rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                  active
                    ? isLight
                      ? "bg-[#EFE7DC]/70 text-[#241A14] font-semibold"
                      : "bg-[#D8AE7E]/12 text-[#F8F2EA] font-semibold"
                    : isLight
                    ? "text-[#6E5D50] hover:bg-[#EFE7DC]/45 hover:text-[#241A14]"
                    : "text-[#B8A89A] hover:bg-[#F8F2EA]/5 hover:text-[#F8F2EA]"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className={`absolute right-3 bottom-0 left-3 h-[2px] rounded-full ${
                      isLight ? "bg-[#2E2017]" : "bg-[#D8AE7E]"
                    }`}
                  />
                )}
              </Link>
            );
          })}
        </div>

        {/* Right Controls + Dual Sun/Moon Segmented Switch */}
        <div className="flex items-center gap-2.5">
          <div
            role="group"
            aria-label="Theme switcher"
            className={`inline-flex items-center rounded-full border p-0.5 transition ${
              isLight
                ? "border-[#DDD1C0] bg-[#F2EBE0]"
                : "border-[#E8D0B6]/15 bg-[#261F1A]"
            }`}
          >
            <button
              type="button"
              onClick={() => setTheme("light")}
              aria-label="Light mode"
              title="Light mode"
              className={`cursor-pointer rounded-full p-1.5 transition ${
                isLight
                  ? "bg-[#FFFDF9] text-[#2E2017] shadow-sm"
                  : "text-[#8A796B] hover:text-[#F8F2EA]"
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
                  ? "bg-[#3A2E25] text-[#D8AE7E] shadow-sm"
                  : "text-[#8F7E70] hover:text-[#241A14]"
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
            </button>
          </div>

          {isAuthenticated ? (
            <>
              <span
                className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium sm:inline-flex ${
                  isLight
                    ? "border-[#E3D8C8] bg-[#FAF6F0] text-[#4A3B31]"
                    : "border-[#E8D0B6]/15 bg-[#261F1A] text-[#DFCBB5]"
                }`}
              >
                <span className="font-semibold">
                  {user.name.split(" ")[0]}
                </span>
                <span className="opacity-45">·</span>
                <span className="text-[10px] tracking-wider uppercase opacity-80">
                  {user.role}
                </span>
              </span>
              <SpatialButton variant="glass" size="sm" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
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
                <SpatialButton variant="primary" size="sm">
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
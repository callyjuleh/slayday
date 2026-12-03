import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut, Menu, X, Settings } from "lucide-react";

import logo from "../assets/Glossy_Cherry_SlayDay_Wordmark.png";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { label: "Overview", to: "/" },
  { label: "Wardrobe", to: "/wardrobe" },
  { label: "Outfit Planner", to: "/schedule" },
  { label: "Outfit History", to: "/history" },
];

export default function Navbar({ onOpenSettings }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    setMenuOpen(false);
    navigate("/login");
  }

  const navClass = ({ isActive }) =>
    `block whitespace-nowrap rounded-full px-4 py-2 text-xs transition ${
      isActive
        ? "bg-white/15 font-semibold text-white shadow-lg"
        : "text-[#e0bdc7] hover:bg-white/10 hover:text-white"
    }`;

  const handleSettings = () => {
    setMenuOpen(false);
    onOpenSettings?.();
  };

  return (
    <header className="glass-navbar sticky top-0 z-50 text-white">
      <div className="mx-auto flex min-h-[68px] max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6">
        <Link
          to="/"
          aria-label="SlayDay Home"
          className="flex shrink-0 items-center"
        >
          <img
            src={logo}
            alt="SlayDay"
            className="w-[82px] object-contain sm:w-[105px]"
          />
        </Link>

        {user && (
          <nav
            aria-label="Main navigation"
            className="hidden flex-1 items-center justify-center gap-2 lg:flex"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={navClass}
              >
                {item.label}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={handleSettings}
              className="whitespace-nowrap rounded-full px-4 py-2 text-xs text-[#e0bdc7] transition hover:bg-white/10 hover:text-white"
            >
              Settings
            </button>
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {user && (
            <span className="hidden max-w-32 truncate text-xs text-[#e0bdc7] xl:inline">
              Hi, {user.full_name?.split(" ")[0]}
            </span>
          )}

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="rounded-full border border-white/15 bg-white/5 p-2.5 text-[#e0bdc7] shadow-lg transition hover:bg-white/15 hover:text-white"
            >
              <LogOut size={16} />
            </button>
          )}

          {user && (
            <button
              type="button"
              onClick={() => setMenuOpen((current) => !current)}
              aria-label="Toggle navigation"
              aria-expanded={menuOpen}
              className="rounded-xl border border-white/15 bg-white/5 p-2.5 lg:hidden"
            >
              {menuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          )}
        </div>
      </div>

      {user && menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-white/10 bg-[#24040A]/95 p-4 shadow-xl backdrop-blur-2xl lg:hidden"
        >
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                onClick={() => setMenuOpen(false)}
                className={navClass}
              >
                {item.label}
              </NavLink>
            ))}

            <button
              type="button"
              onClick={handleSettings}
              className="flex items-center gap-3 rounded-full px-4 py-3 text-left text-xs font-semibold text-white transition hover:bg-white/10"
            >
              <Settings size={16} />
              Settings
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
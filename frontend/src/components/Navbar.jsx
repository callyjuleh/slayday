
import { Link } from "react-router-dom";
import { Menu } from "lucide-react";
import SlayDayLogo from "./SlayDayLogo";
import { useAuth } from "../context/AuthContext";
import ThemeSwitcher from "./ThemeSwitcher";

export default function Navbar({ onMenuClick }) {
  const { user } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b bg-card">
      <div className="flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-4">
          {user && (
            <button
              type="button"
              onClick={onMenuClick}
              className="rounded-lg p-2 hover:bg-brand-soft"
              aria-label="Toggle sidebar"
            >
              <Menu size={24} />
            </button>
          )}

          <Link
            to="/"
            className="flex items-center gap-2 text-2xl font-bold text-accent"
          >
            <SlayDayLogo size={40} />
          </Link>
        </div>

        <div className="flex items-center gap-4">
          {user && (
            <span className="hidden text-sm text-muted sm:inline">
              Hi, {user.full_name}
            </span>
          )}

          <ThemeSwitcher />
        </div>
      </div>
    </header>
  );
}

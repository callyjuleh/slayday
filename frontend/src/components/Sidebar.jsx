
import { NavLink, useNavigate } from "react-router-dom";
import { CloudSun } from "lucide-react";

import {
  LayoutDashboard,
  Shirt,
  Sparkles,
  CalendarDays,
  History,
  LogOut,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Sidebar({ isOpen, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const links = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "My Wardrobe", path: "/wardrobe", icon: Shirt },
  { name: "Outfit Planner", path: "/schedule", icon: Sparkles },
  { name: "Outfit History", path: "/history", icon: History },
  { name: "Weather", path: "/weather", icon: CloudSun },
];

  function handleLogout() {
    logout();
    onClose();
    navigate("/login");
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r bg-card p-5 shadow-xl transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-xl font-bold text-accent">SlayDay Menu</h2>

          <button onClick={onClose} aria-label="Close menu">
            <X size={22} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-2">
          {links.map((link) => {
            const Icon = link.icon;

            return (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 transition ${
                    isActive
                      ? "bg-brand text-white"
                      : "text-muted hover:bg-brand-soft"
                  }`
                }
              >
                <Icon size={20} />
                {link.name}
              </NavLink>
            );
          })}
        </nav>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-lg px-4 py-3 text-red-500 hover:bg-red-50"
        >
          <LogOut size={20} />
          Logout
        </button>
      </aside>
    </>
  );
}

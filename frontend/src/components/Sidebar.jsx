
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Shirt,
  Sparkles,
  History,
  LogOut,
  X,
  Settings,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import logo from "../assets/Glossy_Cherry_SlayDay_Wordmark.png";

export default function Sidebar({ isOpen, onClose, onOpenSettings }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const links = [
    { name: "Dashboard", path: "/", icon: LayoutDashboard },
    { name: "My Wardrobe", path: "/wardrobe", icon: Shirt },
    { name: "Outfit Planner", path: "/schedule", icon: Sparkles },
    { name: "Outfit History", path: "/history", icon: History },
  ];

  const handleLogout = () => {
    logout();
    onClose();
    navigate("/login");
  };

  const handleSettings = () => {
    onOpenSettings();
    onClose();
  };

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
        {/* SIDEBAR HEADER */}
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-xl font-bold text-accent">
            SlayDay Menu
          </h2>

          <button type="button" onClick={onClose}>
            <X size={22} />
          </button>
        </div>

        {/* NAVIGATION LINKS */}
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

          {/* SETTINGS BUTTON */}
          <button
            type="button"
            onClick={handleSettings}
            className="flex items-center gap-3 rounded-lg px-4 py-3 text-muted transition hover:bg-brand-soft"
          >
            <Settings size={20} />
            Settings
          </button>
        </nav>

        {/* BOTTOM LOGO */}
        <div className="mb-4 flex justify-center border-t border-white/10 pt-5">
          <img
            src={logo}
            alt="SlayDay"
            className="w-32 object-contain opacity-90"
          />
        </div>

        {/* LOGOUT BUTTON */}
        <button
          type="button"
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

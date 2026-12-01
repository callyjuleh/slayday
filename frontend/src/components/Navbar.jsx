
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import logo from "../assets/Glossy_Cherry_SlayDay_Wordmark.png";

const navItems = [
  { name: "Overview", path: "/" },
  { name: "Wardrobe", path: "/wardrobe" },
  { name: "Outfit Planner", path: "/schedule" },
  { name: "Outfit History", path: "/history" },
  { name: "Settings", path: "/settings" },
];

export default function Navbar() {
  const { user } = useAuth();

  const navLinkClass = ({ isActive }) =>
    `shrink-0 whitespace-nowrap text-[11px] tracking-wide transition-colors duration-200 ${
      isActive
        ? "font-semibold text-white"
        : "text-[#c9aeb7] hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#6c3040]/50 bg-[#260008]/95 text-white shadow-[0_5px_24px_rgba(0,0,0,0.18)] backdrop-blur-xl">
      <div className="mx-auto flex h-[58px] max-w-[1600px] items-center justify-between gap-5 px-4 sm:px-6">
        <NavLink to="/" aria-label="SlayDay home" className="flex shrink-0 items-center">
          <img
            src={logo}
            alt="SlayDay"
            className="h-auto w-[82px] object-contain"
          />
        </NavLink>

        <nav
          aria-label="Main navigation"
          className="flex min-w-0 flex-1 items-center justify-center gap-5 overflow-x-auto px-1 [scrollbar-width:none] sm:gap-7 md:gap-10 [&::-webkit-scrollbar]:hidden"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
              className={navLinkClass}
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        {user && (
          <span className="hidden shrink-0 text-[11px] text-[#c9aeb7] xl:inline">
            Hi, {user.full_name?.split(" ")[0] || "there"}
          </span>
        )}
      </div>
    </header>
  );
}

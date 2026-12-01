
import { useTheme, themes } from "../context/ThemeContext";

const dots = {
  default: "#a51d45",
  dark: "#1d1016",
  men: "#647b92",
};

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="flex items-center gap-0.5 rounded-full border border-white/10 bg-[#1b080e] p-1"
      role="group"
      aria-label="Choose appearance"
    >
      {themes.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => setTheme(t.id)}
          title={`${t.label} theme`}
          aria-label={`${t.label} theme`}
          aria-pressed={theme === t.id}
          className={`flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium transition-colors ${
            theme === t.id
              ? "bg-[#a85b70] text-white"
              : "text-[#c9aeb7] hover:bg-white/10 hover:text-white"
          }`}
        >
          <span
            className="inline-block h-2.5 w-2.5 rounded-full border border-white/20"
            style={{ background: dots[t.id] }}
          />

          <span className="hidden sm:inline">
            {t.label}
          </span>
        </button>
      ))}
    </div>
  );
}

import { useTheme, themes } from "../context/ThemeContext";

const dots = { default: "#9f1239", dark: "#171c22", men: "#5d6f82" };

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="flex items-center gap-1 rounded-full border bg-card p-1"
      role="group"
      aria-label="Theme"
    >
      {themes.map((t) => (
        <button
          key={t.id}
          onClick={() => setTheme(t.id)}
          title={t.label}
          aria-label={`${t.label} theme`}
          aria-pressed={theme === t.id}
          className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
            theme === t.id ? "bg-brand text-white" : "text-muted hover:bg-brand-soft"
          }`}
        >
          <span
            className="inline-block h-3 w-3 rounded-full border"
            style={{ background: dots[t.id] }}
          />
          <span className="hidden sm:inline">{t.label}</span>
        </button>
      ))}
    </div>
  );
}
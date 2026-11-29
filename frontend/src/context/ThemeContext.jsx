import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext(null);

export const themes = [
  { id: "default", label: "Cherry" },
  { id: "dark", label: "Dark" },
  { id: "men", label: "Men's" },
];

function getSavedTheme() {
  try {
    const saved = localStorage.getItem("slayday_theme");
    return themes.some((t) => t.id === saved) ? saved : "default";
  } catch {
    return "default";
  }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getSavedTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem("slayday_theme", theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
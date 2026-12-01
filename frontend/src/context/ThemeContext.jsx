
import { createContext, useContext, useEffect } from "react";

const ThemeContext = createContext(null);

// SlayDay now uses one fixed Cherry Glossy appearance across the whole app.
export const themes = [{ id: "default", label: "Cherry" }];

export function ThemeProvider({ children }) {
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "default");

    try {
      localStorage.setItem("slayday_theme", "default");
    } catch {
      // Ignore unavailable local storage.
    }
  }, []);

  return (
    <ThemeContext.Provider
      value={{ theme: "default", setTheme: () => {} }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }

  return context;
}

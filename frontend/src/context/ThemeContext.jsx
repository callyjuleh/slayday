
import { createContext, useContext, useEffect } from "react";

const ThemeContext = createContext(null);

export const themes = [
  { id: "default", label: "Cherry Glossy" },
];

export function ThemeProvider({ children }) {
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "default");
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme: "default",
        setTheme: () => {},
      }}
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

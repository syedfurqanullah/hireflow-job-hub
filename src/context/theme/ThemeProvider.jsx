
import { useEffect, useMemo, useState } from "react";
import { ThemeContext } from "./ThemeContext";

const STORAGE_KEY = "hireflow-theme";
const SYSTEM_THEME_QUERY = "(prefers-color-scheme: dark)";

// Check whether a theme value is supported.
const isValidTheme = (theme) => {
  return theme === "dark" || theme === "light";
};

// Get the theme preference from the operating system.
const getSystemTheme = () => {
  const prefersDark = window.matchMedia?.(SYSTEM_THEME_QUERY)?.matches;

  return prefersDark ? "dark" : "light";
};

// Load the saved theme or fall back to the system preference.
const getInitialTheme = () => {
  try {
    const savedTheme = localStorage.getItem(STORAGE_KEY);

    if (isValidTheme(savedTheme)) {
      return savedTheme;
    }
  } catch {
    // Continue with the system preference if storage is unavailable.
  }

  return getSystemTheme();
};

const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(getInitialTheme);

  // Apply the selected theme to the document.
  useEffect(() => {
    const isDark = theme === "dark";

    document.documentElement.classList.toggle("dark", isDark);
    document.documentElement.style.colorScheme = theme;

    const themeColor = document.querySelector(
      'meta[name="theme-color"]'
    );

    themeColor?.setAttribute(
      "content",
      isDark ? "#0b1220" : "#f4f7fb"
    );
  }, [theme]);

  // Sync theme changes across browser tabs.
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== STORAGE_KEY) return;

      const newTheme = isValidTheme(event.newValue)
        ? event.newValue
        : getSystemTheme();

      setTheme(newTheme);
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Follow operating system theme changes when no saved preference exists.
  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY)) return;
    } catch {
      return;
    }

    const preference = window.matchMedia?.(SYSTEM_THEME_QUERY);

    if (!preference) return;

    const handlePreferenceChange = (event) => {
      setTheme(event.matches ? "dark" : "light");
    };

    preference.addEventListener?.("change", handlePreferenceChange);

    return () => {
      preference.removeEventListener?.("change", handlePreferenceChange);
    };
  }, []);

  // Provide theme state and toggle functionality to the application.
  const value = useMemo(
    () => ({
      theme,

      toggleTheme: () => {
        const nextTheme = theme === "dark" ? "light" : "dark";

        try {
          localStorage.setItem(STORAGE_KEY, nextTheme);
        } catch {
          // The theme can still change for the current session.
        }

        setTheme(nextTheme);
      },
    }),
    [theme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeProvider;

"use client";

import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";

const ThemeContext = createContext(undefined);

const emptySubscribe = () => () => {};

export function ThemeProvider({ children }) {
    // Lazy-init from localStorage (dark on the server / first paint)
    const [theme, setTheme] = useState(() => {
        if (typeof window === "undefined") return "dark";
        return localStorage.getItem("skillmatch-theme") || "dark";
    });
    // false during SSR/hydration, true once mounted on the client
    const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

    const applyTheme = useCallback((newTheme) => {
        const root = document.documentElement;

        // Remove existing theme classes
        root.classList.remove("light", "dark");

        // Add new theme class
        root.classList.add(newTheme);

        // Update data attribute for additional styling if needed
        root.setAttribute("data-theme", newTheme);

        // Force a repaint to ensure styles are applied
        root.style.colorScheme = newTheme;
    }, []);

    // Apply theme on mount and whenever theme state changes
    useEffect(() => {
        if (mounted) {
            applyTheme(theme);
        }
    }, [theme, mounted, applyTheme]);

    const toggleTheme = () => {
        const newTheme = theme === "light" ? "dark" : "light";
        setTheme(newTheme);
        localStorage.setItem("skillmatch-theme", newTheme);
    };

    // Return a loading state while mounting to prevent hydration issues
    const value = {
        theme,
        toggleTheme,
        mounted
    };

    return (
        <ThemeContext.Provider value={value}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (context === undefined) {
        throw new Error("useTheme must be used within ThemeProvider");
    }
    return context;
}

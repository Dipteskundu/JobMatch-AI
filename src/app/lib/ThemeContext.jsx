"use client";

import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext(undefined);

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState("dark"); // Default to dark mode
    const [mounted, setMounted] = useState(false);
    const [transitioning, setTransitioning] = useState(false);

    const applyTheme = (newTheme) => {
        const root = document.documentElement;

        root.classList.remove("light", "dark");
        root.classList.add(newTheme);
        root.setAttribute("data-theme", newTheme);
        root.style.colorScheme = newTheme;
    };

    useEffect(() => {
        const savedTheme = localStorage.getItem("skillmatch-theme");
        const initialTheme = savedTheme || "dark";

        setTimeout(() => {
            setTheme(initialTheme);
            applyTheme(initialTheme);
            setMounted(true);
        }, 0);
    }, []);

    useEffect(() => {
        if (mounted) {
            applyTheme(theme);
        }
    }, [theme, mounted]);

    const toggleTheme = () => {
        if (transitioning) return;

        const newTheme = theme === "light" ? "dark" : "light";
        localStorage.setItem("skillmatch-theme", newTheme);

        const root = document.documentElement;
        root.classList.add("theme-transitioning");

        // Show overlay with the outgoing theme first (theme state still old)
        setTransitioning(true);

        // Defer theme flip so transitioning=true renders before the bg swaps
        setTimeout(() => {
            setTheme(newTheme);
            applyTheme(newTheme);
        }, 0);

        const endTimer = setTimeout(() => {
            root.classList.remove("theme-transitioning");
            setTransitioning(false);
        }, 450);
    };

    const value = {
        theme,
        toggleTheme,
        mounted,
        transitioning,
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

"use client";

import { createContext, useContext, useEffect, useState } from "react";

const ThemeContext = createContext(undefined);

export function ThemeProvider({ children }) {
    const [theme, setTheme] = useState("dark"); // Default to dark mode
    const [mounted, setMounted] = useState(false);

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
        const newTheme = theme === "light" ? "dark" : "light";
        localStorage.setItem("skillmatch-theme", newTheme);
        setTheme(newTheme);
        applyTheme(newTheme);
    };

    const value = {
        theme,
        toggleTheme,
        mounted,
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

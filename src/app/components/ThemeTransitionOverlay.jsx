"use client";

import { useTheme } from "../lib/ThemeContext";

export default function ThemeTransitionOverlay() {
  const { transitioning, theme } = useTheme();

  if (!transitioning) return null;

  const bg =
    theme === "dark"
      ? "rgba(7, 10, 18, 0.95)"
      : "rgba(253, 253, 254, 0.95)";

  return (
    <div
      className="theme-transition-overlay"
      style={{
        backgroundColor: bg,
        opacity: transitioning ? 1 : 0,
      }}
      aria-hidden="true"
    />
  );
}

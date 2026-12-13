"use client";

import { AuthProvider } from "./lib/AuthContext";
import { ThemeProvider } from "./lib/ThemeContext";
import ThemeTransitionOverlay from "./components/ThemeTransitionOverlay";

export default function Providers({ children }) {
  return (
    <ThemeProvider>
      <ThemeTransitionOverlay />
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}

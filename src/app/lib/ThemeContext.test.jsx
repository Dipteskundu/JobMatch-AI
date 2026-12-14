// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useTheme } from "./ThemeContext";

const originalStartViewTransition = document.startViewTransition;

function ThemeHarness() {
  const { theme, mounted, toggleTheme } = useTheme();

  return (
    <>
      <button onClick={toggleTheme}>Toggle theme</button>
      <output>{mounted ? "ready" : "loading"}</output>
      <output>{theme}</output>
    </>
  );
}

function renderThemeHarness() {
  return render(
    <ThemeProvider>
      <ThemeHarness />
    </ThemeProvider>,
  );
}

beforeEach(() => {
  const storage = new Map();
  vi.stubGlobal("localStorage", {
    clear: () => storage.clear(),
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
  });
  document.startViewTransition = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  if (originalStartViewTransition) {
    document.startViewTransition = originalStartViewTransition;
  } else {
    delete document.startViewTransition;
  }
});

describe("ThemeProvider", () => {
  it("switches and persists the theme without a custom view transition", async () => {
    renderThemeHarness();
    await screen.findByText("ready");
    fireEvent.click(screen.getByRole("button", { name: "Toggle theme" }));

    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem("skillmatch-theme")).toBe("light");
    expect(document.startViewTransition).not.toHaveBeenCalled();
  });
});

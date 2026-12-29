// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  window.sessionStorage.clear();
});

describe("backend warm-up", () => {
  it("deduplicates startup calls and sends a credential-free health request", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, status: "starting", db: "connecting" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { startBackendWarmup } = await import("./backendWarmup.js");
    startBackendWarmup();
    startBackendWarmup();

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/health$/),
      expect.objectContaining({
        method: "GET",
        cache: "no-store",
        credentials: "omit",
      }),
    );
  });

  it("skips a ping after a successful health response for ten minutes", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, status: "ok", db: "up" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    let { wakeBackend } = await import("./backendWarmup.js");
    await wakeBackend();

    vi.resetModules();
    ({ wakeBackend } = await import("./backendWarmup.js"));
    await wakeBackend();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retries a failed health request and resolves when the backend responds", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, json: async () => null })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });
    vi.stubGlobal("fetch", fetchMock);

    const { wakeBackend } = await import("./backendWarmup.js");
    const warmup = wakeBackend();

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2), { timeout: 5000 });
    await expect(warmup).resolves.toBe(true);
  });
});

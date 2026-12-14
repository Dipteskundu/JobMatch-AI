import { afterEach, describe, expect, it, vi } from "vitest";

const originalApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;

afterEach(() => {
  if (originalApiBaseUrl === undefined) {
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
  } else {
    process.env.NEXT_PUBLIC_API_BASE_URL = originalApiBaseUrl;
  }
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("API client base URL", () => {
  it("sends Axios GET and POST paths to the configured backend origin", async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.com/";
    vi.resetModules();

    const { default: api, API_BASE } = await import("./apiClient.js");
    const expectedUrl = "https://api.example.com/api/jobs";

    expect(API_BASE).toBe("https://api.example.com");
    expect(api.defaults.baseURL).toBe(API_BASE);
    expect(api.getUri({ url: "/api/jobs", method: "get" })).toBe(expectedUrl);
    expect(api.getUri({ url: "/api/jobs", method: "post" })).toBe(expectedUrl);
  });

  it("sends apiFetch paths to the configured backend origin", async () => {
    process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.example.com";
    vi.resetModules();

    const { apiFetch } = await import("./apiClient.js");
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await apiFetch("/api/jobs", { method: "POST" });

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/api/jobs",
      expect.objectContaining({ method: "POST" }),
    );
  });
});

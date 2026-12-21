import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";

const configPath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../next.config.mjs",
);

function loadProductionRewrites(apiBaseUrl) {
  const env = { ...process.env, NODE_ENV: "production" };
  if (apiBaseUrl === undefined) {
    delete env.NEXT_PUBLIC_API_BASE_URL;
  } else {
    env.NEXT_PUBLIC_API_BASE_URL = apiBaseUrl;
  }

  const script = [
    `const { default: config } = await import(${JSON.stringify(pathToFileURL(configPath).href)});`,
    "console.log(JSON.stringify(await config.rewrites()));",
  ].join("\n");

  return spawnSync(process.execPath, ["--input-type=module", "-e", script], {
    env,
    encoding: "utf8",
  });
}

describe("production API rewrite", () => {
  it("uses the configured HTTPS backend origin", () => {
    const result = loadProductionRewrites("https://api.example.com/");

    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual([
      {
        source: "/api/:path*",
        destination: "https://api.example.com/api/:path*",
      },
    ]);
  });

  it.each([
    [undefined, /NEXT_PUBLIC_API_BASE_URL is required in production/],
    ["http://localhost:5001", /must be an HTTPS backend origin/],
    ["https://localhost.", /must be an HTTPS backend origin/],
    ["https://127.0.0.2", /must be an HTTPS backend origin/],
    ["https://[::1]", /must be an HTTPS backend origin/],
    ["https://api.example.com/backend", /must be an HTTPS backend origin/],
  ])("rejects an invalid production API origin: %s", (apiBaseUrl, errorMessage) => {
    const result = loadProductionRewrites(apiBaseUrl);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(errorMessage);
  });
});

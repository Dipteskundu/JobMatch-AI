import path from "path";
import { fileURLToPath } from "url";
import { isIP } from "node:net";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
const IS_PRODUCTION = process.env.NODE_ENV === "production";

function getProductionApiOrigin(value) {
  if (!value) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL is required in production. Set it in the Vercel project environment settings.",
    );
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("NEXT_PUBLIC_API_BASE_URL must be a valid HTTPS origin in production.");
  }

  const hostname = url.hostname
    .toLowerCase()
    .replace(/^\[|\]$/g, "")
    .replace(/\.$/, "");
  const isLoopback =
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    (isIP(hostname) === 4 && Number(hostname.split(".")[0]) === 127) ||
    (isIP(hostname) === 6 && hostname === "::1");

  if (
    url.protocol !== "https:" ||
    !url.host ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash ||
    isLoopback
  ) {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL must be an HTTPS backend origin without a path and must not point to localhost in production.",
    );
  }

  return url.origin;
}

const DEFAULT_API_BACKEND = "http://localhost:5001";
let API_BACKEND;
if (IS_PRODUCTION) {
  try {
    API_BACKEND = getProductionApiOrigin(API_BASE_URL);
  } catch (err) {
    console.warn(
      `[next.config] NEXT_PUBLIC_API_BASE_URL not configured for production: ${err.message}`
    );
    API_BACKEND = "";
  }
} else {
  API_BACKEND = (API_BASE_URL || DEFAULT_API_BACKEND).replace(/\/$/, "");
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactCompiler: true,
  images: {
    // Some remote hosts (e.g. free image CDNs) can block Next.js image optimizer requests,
    // causing noisy 500s on `/_next/image`. Serving images unoptimized is more reliable.
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "www.upwork.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "i.ibb.co",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_BACKEND}/api/:path*`,
      },
    ];
  },
  turbopack: {
    resolveAlias: {
      tailwindcss: path.resolve(__dirname, "node_modules/tailwindcss"),
    },
  },
};

export default nextConfig;

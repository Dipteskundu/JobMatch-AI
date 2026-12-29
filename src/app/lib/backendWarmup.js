import { API_BASE } from "./apiClient";

const READY_KEY = "jobmatch-backend-ready-at";
const READY_TTL_MS = 10 * 60 * 1000;
const TOTAL_BUDGET_MS = 90 * 1000;
const ATTEMPT_TIMEOUT_MS = 20 * 1000;

let inflight = null;
let started = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function recentlyReady() {
  try {
    const readyAt = Number(window.sessionStorage.getItem(READY_KEY));
    return Number.isFinite(readyAt) && readyAt > 0 && Date.now() - readyAt < READY_TTL_MS;
  } catch {
    return false;
  }
}

function markReady() {
  try {
    window.sessionStorage.setItem(READY_KEY, String(Date.now()));
  } catch {
    // Storage may be blocked; the in-flight promise still deduplicates this load.
  }
}

function waitUntilOnline() {
  return new Promise((resolve) => {
    window.addEventListener("online", resolve, { once: true });
  });
}

async function pingOnce() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ATTEMPT_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}/health`, {
      method: "GET",
      cache: "no-store",
      credentials: "omit",
      signal: controller.signal,
    });

    if (!response.ok) return false;
    const body = await response.json().catch(() => null);
    // The backend returns HTTP 200 while MongoDB connects or is degraded. The
    // purpose here is to wake the Render process, so a valid liveness response
    // is enough; database readiness remains the backend's responsibility.
    return body?.success === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

async function runWarmup() {
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let attempt = 0;

  while (Date.now() < deadline) {
    if (!navigator.onLine) {
      await waitUntilOnline();
      continue;
    }

    if (await pingOnce()) {
      markReady();
      return true;
    }

    attempt += 1;
    const backoff = Math.min(1500 * 1.5 ** attempt, 8000);
    await sleep(Math.min(backoff, Math.max(0, deadline - Date.now())));
  }

  return false;
}

export function wakeBackend() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (recentlyReady()) return Promise.resolve(true);

  if (!inflight) {
    inflight = runWarmup().finally(() => {
      inflight = null;
    });
  }

  return inflight;
}

export function startBackendWarmup() {
  if (started || typeof window === "undefined") return;
  started = true;

  if (navigator.webdriver) return;

  void wakeBackend();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && !recentlyReady()) {
      void wakeBackend();
    }
  });
}

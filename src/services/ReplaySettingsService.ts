const TOKEN_KEY = "bsr_replay_token";
const LAST_ORIGIN_KEY = "bsr_replay_last_origin";
const ENVIRONMENTS_KEY = "bsr_replay_environments";

// Hosts that are almost certainly served over plain http during development.
const DEV_HOST_RE = /^(localhost|127\.|0\.0\.0\.0|\[::1\]|10\.|192\.168\.)/i;

/**
 * An environment is just an origin ("https://hml.exemplo.com", "http://localhost:3000"): replaying swaps the
 * captured request's origin and keeps its route, query, method, headers and body. A bare host gets a scheme.
 */
function normalizeEnvironment(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const withScheme = raw.includes("://") ? raw : `${DEV_HOST_RE.test(raw) ? "http" : "https"}://${raw}`;
  try {
    const url = new URL(withScheme);
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

/**
 * Replay credentials live only in chrome.storage.local — isolated per-extension,
 * never synced, never written into a session's IndexedDB records, so it can't
 * leak through SessionStorageService exports (JSON/HTML reports).
 */
export const ReplaySettingsService = {
  normalizeEnvironment,

  async getToken(): Promise<string | null> {
    const stored = await chrome.storage.local.get(TOKEN_KEY);
    return (stored[TOKEN_KEY] as string | undefined) ?? null;
  },

  async setToken(token: string): Promise<void> {
    const trimmed = token.trim();
    if (!trimmed) {
      await chrome.storage.local.remove(TOKEN_KEY);
      return;
    }
    await chrome.storage.local.set({ [TOKEN_KEY]: trimmed });
  },

  async getLastOrigin(): Promise<string | null> {
    const stored = await chrome.storage.local.get(LAST_ORIGIN_KEY);
    return (stored[LAST_ORIGIN_KEY] as string | undefined) ?? null;
  },

  async setLastOrigin(origin: string): Promise<void> {
    await chrome.storage.local.set({ [LAST_ORIGIN_KEY]: origin });
  },

  /** Saved environments, in the order they were added. The first time, the last origin used before this list existed seeds it. */
  async getEnvironments(): Promise<string[]> {
    const stored = await chrome.storage.local.get(ENVIRONMENTS_KEY);
    const saved = stored[ENVIRONMENTS_KEY] as string[] | undefined;
    if (saved) return saved;

    const last = await this.getLastOrigin();
    const seeded = last ? [normalizeEnvironment(last)].filter((o): o is string => o !== null) : [];
    await chrome.storage.local.set({ [ENVIRONMENTS_KEY]: seeded });
    return seeded;
  },

  /** Returns the normalized origin, or null when the input isn't a usable http(s) address. */
  async addEnvironment(input: string): Promise<string | null> {
    const origin = normalizeEnvironment(input);
    if (!origin) return null;
    const current = await this.getEnvironments();
    if (!current.includes(origin)) await chrome.storage.local.set({ [ENVIRONMENTS_KEY]: [...current, origin] });
    return origin;
  },

  async removeEnvironment(origin: string): Promise<void> {
    const current = await this.getEnvironments();
    await chrome.storage.local.set({ [ENVIRONMENTS_KEY]: current.filter((o) => o !== origin) });
  },
};

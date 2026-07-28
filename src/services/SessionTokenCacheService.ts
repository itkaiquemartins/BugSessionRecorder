const PREFIX = "bsr_req_auth_";
const ACTIVE_FLAG_KEY = "bsr_site_token_active";

const BEARER_RE = /^Bearer\s+/i;

/**
 * Holds the real Authorization token captured from a request, in-memory only, for the
 * lifetime of the browser session — never written to chrome.storage.local (which is what
 * SessionStorageService/exports read from) and never synced. chrome.storage.session
 * survives service-worker unload (unlike a plain in-memory Map, which MV3 discards after
 * ~30s idle) but is cleared automatically when the browser closes.
 */
export const SessionTokenCacheService = {
  async captureFromHeaders(requestId: string, headers: Record<string, string>): Promise<void> {
    const entry = Object.entries(headers).find(([key]) => key.toLowerCase() === "authorization");
    if (!entry) return;
    const token = entry[1].replace(BEARER_RE, "").trim();
    if (!token) return;
    await chrome.storage.session.set({ [PREFIX + requestId]: token });
  },

  async getToken(requestId: string): Promise<string | null> {
    const key = PREFIX + requestId;
    const stored = await chrome.storage.session.get(key);
    return (stored[key] as string | undefined) ?? null;
  },

  /** Tracks whether a "use this site's token" override is currently checked, so Settings can reflect it. */
  async setActiveFlag(active: boolean): Promise<void> {
    if (active) await chrome.storage.session.set({ [ACTIVE_FLAG_KEY]: true });
    else await chrome.storage.session.remove(ACTIVE_FLAG_KEY);
  },

  async getActiveFlag(): Promise<boolean> {
    const stored = await chrome.storage.session.get(ACTIVE_FLAG_KEY);
    return Boolean(stored[ACTIVE_FLAG_KEY]);
  },
};

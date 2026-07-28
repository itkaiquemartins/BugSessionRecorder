const TOKEN_KEY = "bsr_replay_token";
const LAST_ORIGIN_KEY = "bsr_replay_last_origin";

/**
 * Replay credentials live only in chrome.storage.local — isolated per-extension,
 * never synced, never written into a session's IndexedDB records, so it can't
 * leak through SessionStorageService exports (JSON/HTML reports).
 */
export const ReplaySettingsService = {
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
};

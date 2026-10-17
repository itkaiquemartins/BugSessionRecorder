const STORAGE_KEY = "bsr_monitored_origins";

/** Exposed so UI hooks can react to changes made from another view via chrome.storage.onChanged. */
export const MONITORED_ORIGINS_STORAGE_KEY = STORAGE_KEY;

function normalizeOrigin(input: string): string | null {
  try {
    return new URL(input.includes("://") ? input : `https://${input}`).origin;
  } catch {
    return null;
  }
}

export const CaptureGateService = {
  async getMonitoredOrigins(): Promise<string[]> {
    const stored = await chrome.storage.local.get(STORAGE_KEY);
    return (stored[STORAGE_KEY] as string[] | undefined) ?? [];
  },

  async setMonitoredOrigins(origins: string[]): Promise<void> {
    const normalized = Array.from(new Set(origins.map(normalizeOrigin).filter((o): o is string => o !== null)));
    await chrome.storage.local.set({ [STORAGE_KEY]: normalized });
  },

  async addMonitoredOrigin(originOrUrl: string): Promise<void> {
    const origin = normalizeOrigin(originOrUrl);
    if (!origin) return;
    const current = await this.getMonitoredOrigins();
    if (!current.includes(origin)) {
      await this.setMonitoredOrigins([...current, origin]);
    }
  },

  async removeMonitoredOrigin(origin: string): Promise<void> {
    const current = await this.getMonitoredOrigins();
    await this.setMonitoredOrigins(current.filter((o) => o !== origin));
  },

  async isOriginMonitored(originOrUrl: string): Promise<boolean> {
    const origin = normalizeOrigin(originOrUrl);
    if (!origin) return false;
    const monitored = await this.getMonitoredOrigins();
    return monitored.includes(origin);
  },
};

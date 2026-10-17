const STORAGE_KEY = "bsr_hidden_request_rules";

/**
 * A rule is a URL pathname, e.g. "/collect". A trailing "*" turns it into a prefix
 * ("/api/track*" hides "/api/track/123" too). Rules match any method and any site, and only
 * affect what the timeline shows — the request is still captured and exported.
 */
function normalizeRule(input: string): string | null {
  let raw = input.trim();
  if (!raw) return null;

  if (raw.includes("://")) {
    try {
      raw = new URL(raw).pathname;
    } catch {
      return null;
    }
  }

  const wildcard = raw.endsWith("*");
  const path = raw.replace(/[?#].*$/, "").replace(/\*+$/, "");
  if (!path || path === "/") return null; // "/" or "/*" would hide every request

  return `${path.startsWith("/") ? path : `/${path}`}${wildcard ? "*" : ""}`;
}

function matchesRule(path: string, rule: string): boolean {
  return rule.endsWith("*") ? path.startsWith(rule.slice(0, -1)) : path === rule;
}

export const HiddenRequestsService = {
  normalizeRule,

  isHidden(path: string, rules: string[]): boolean {
    return rules.some((rule) => matchesRule(path, rule));
  },

  async getRules(): Promise<string[]> {
    const stored = await chrome.storage.local.get(STORAGE_KEY);
    return (stored[STORAGE_KEY] as string[] | undefined) ?? [];
  },

  /** Returns false when the input isn't a usable rule, so the UI can tell the user. */
  async addRule(input: string): Promise<boolean> {
    const rule = normalizeRule(input);
    if (!rule) return false;
    const current = await this.getRules();
    if (!current.includes(rule)) {
      await chrome.storage.local.set({ [STORAGE_KEY]: [...current, rule] });
    }
    return true;
  },

  async removeRule(rule: string): Promise<void> {
    const current = await this.getRules();
    await chrome.storage.local.set({ [STORAGE_KEY]: current.filter((r) => r !== rule) });
  },

  storageKey: STORAGE_KEY,
};

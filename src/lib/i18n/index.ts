import { detectLocale } from "./locale";
import { dictionaries } from "./dictionaries";
import type { Locale } from "./locale";

export type { Dictionary } from "./dictionaries";
export { detectLocale } from "./locale";
export type { Locale } from "./locale";

const STORAGE_KEY = "bsr_locale_override";

function isLocale(value: unknown): value is Locale {
  return value === "pt" || value === "en";
}

/**
 * Live binding: reassigned in place by applyLocale, so every `t.xxx` read
 * (side panel, background, content scripts) picks up the current language
 * without needing a page reload. Starts from the browser's language and is
 * upgraded to the user's saved override (if any) once storage resolves.
 */
export let t = dictionaries[detectLocale()];
let currentLocale: Locale = detectLocale();

type Listener = () => void;
const listeners = new Set<Listener>();

function applyLocale(locale: Locale): void {
  currentLocale = locale;
  t = dictionaries[locale];
  listeners.forEach((listener) => listener());
}

async function loadOverride(): Promise<void> {
  try {
    const stored = await chrome.storage?.local?.get(STORAGE_KEY);
    const override = stored?.[STORAGE_KEY];
    if (isLocale(override)) applyLocale(override);
  } catch {
    // Storage unavailable (e.g. very early during install) — keep the browser-detected default.
  }
}
void loadOverride();

// Keeps every open surface (side panel, already-injected content scripts) in sync
// the moment the user changes the language in Settings, without a reload.
try {
  chrome.storage?.onChanged?.addListener((changes, area) => {
    if (area !== "local" || !changes[STORAGE_KEY]) return;
    const next = changes[STORAGE_KEY].newValue;
    applyLocale(isLocale(next) ? next : detectLocale());
  });
} catch {
  // Not running in an extension context (e.g. the design preview) — no-op.
}

export function getCurrentLocale(): Locale {
  return currentLocale;
}

/** Returns the saved override, or null when following the browser's language automatically. */
export async function getLocaleOverride(): Promise<Locale | null> {
  try {
    const stored = await chrome.storage?.local?.get(STORAGE_KEY);
    const override = stored?.[STORAGE_KEY];
    return isLocale(override) ? override : null;
  } catch {
    return null;
  }
}

export async function setLocaleOverride(locale: Locale | "auto"): Promise<void> {
  if (locale === "auto") {
    await chrome.storage.local.remove(STORAGE_KEY);
    applyLocale(detectLocale());
  } else {
    await chrome.storage.local.set({ [STORAGE_KEY]: locale });
    applyLocale(locale);
  }
}

/** Lets React components re-render when the language changes (see useLocale). */
export function subscribeLocale(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

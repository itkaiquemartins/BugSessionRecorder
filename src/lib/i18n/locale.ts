export type Locale = "pt" | "en";

/** Framework/DOM-API-only (no chrome.* or React) so it works in the side panel AND content scripts. */
export function detectLocale(): Locale {
  const lang = typeof navigator !== "undefined" ? navigator.language ?? "" : "";
  return lang.toLowerCase().startsWith("pt") ? "pt" : "en";
}

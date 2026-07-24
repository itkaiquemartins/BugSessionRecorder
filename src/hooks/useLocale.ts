import { useEffect, useState } from "react";
import { getCurrentLocale, getLocaleOverride, setLocaleOverride, subscribeLocale } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";

/** Subscribing forces a re-render whenever the language changes, so `t.xxx` reads elsewhere refresh too. */
export function useLocale() {
  const [locale, setLocale] = useState<Locale>(getCurrentLocale());
  const [override, setOverride] = useState<Locale | "auto">("auto");

  useEffect(() => {
    const unsubscribe = subscribeLocale(() => setLocale(getCurrentLocale()));
    void getLocaleOverride().then((stored) => setOverride(stored ?? "auto"));
    return unsubscribe;
  }, []);

  const changeLocale = async (next: Locale | "auto") => {
    await setLocaleOverride(next);
    setOverride(next);
  };

  return { locale, override, setLocale: changeLocale };
}

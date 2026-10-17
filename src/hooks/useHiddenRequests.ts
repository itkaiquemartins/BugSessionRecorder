import { useCallback, useEffect, useState } from "react";
import { HiddenRequestsService } from "@/services/HiddenRequestsService";

/** Keeps every view that shows hidden-request rules (timeline, detail, settings) in sync via chrome.storage. */
export function useHiddenRequests() {
  const [rules, setRules] = useState<string[]>([]);

  useEffect(() => {
    void HiddenRequestsService.getRules().then(setRules);

    const onChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== "local") return;
      const change = changes[HiddenRequestsService.storageKey];
      if (change) setRules((change.newValue as string[] | undefined) ?? []);
    };
    chrome.storage.onChanged.addListener(onChanged);
    return () => chrome.storage.onChanged.removeListener(onChanged);
  }, []);

  const isHidden = useCallback((path: string) => HiddenRequestsService.isHidden(path, rules), [rules]);
  const addRule = useCallback((input: string) => HiddenRequestsService.addRule(input), []);
  const removeRule = useCallback((rule: string) => HiddenRequestsService.removeRule(rule), []);

  return { rules, isHidden, addRule, removeRule };
}

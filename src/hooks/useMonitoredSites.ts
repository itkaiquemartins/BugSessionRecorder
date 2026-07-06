import { useCallback, useEffect, useState } from "react";
import type { ExtensionMessage } from "@/types/messages";

async function sendMessage<T>(message: ExtensionMessage): Promise<T> {
  return chrome.runtime.sendMessage(message) as Promise<T>;
}

function originOf(url: string | undefined): string | null {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}

export function useMonitoredSites() {
  const [origins, setOrigins] = useState<string[]>([]);
  const [currentOrigin, setCurrentOrigin] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const [monitored, [tab]] = await Promise.all([
      sendMessage<string[]>({ kind: "get-monitored-sites" }),
      chrome.tabs.query({ active: true, currentWindow: true }),
    ]);
    setOrigins(monitored);
    setCurrentOrigin(originOf(tab?.url));
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();

    // The side panel persists across tab switches, so keep "site atual" in sync.
    const onActivated = () => void load();
    const onFocusChanged = (windowId: number) => {
      if (windowId !== chrome.windows.WINDOW_ID_NONE) void load();
    };
    chrome.tabs.onActivated.addListener(onActivated);
    chrome.windows.onFocusChanged.addListener(onFocusChanged);
    return () => {
      chrome.tabs.onActivated.removeListener(onActivated);
      chrome.windows.onFocusChanged.removeListener(onFocusChanged);
    };
  }, [load]);

  const addOrigin = useCallback(
    async (origin: string) => {
      const next = Array.from(new Set([...origins, origin]));
      await sendMessage({ kind: "set-monitored-sites", origins: next });
      setOrigins(next);
    },
    [origins],
  );

  const removeOrigin = useCallback(
    async (origin: string) => {
      const next = origins.filter((o) => o !== origin);
      await sendMessage({ kind: "set-monitored-sites", origins: next });
      setOrigins(next);
    },
    [origins],
  );

  const isCurrentMonitored = currentOrigin !== null && origins.includes(currentOrigin);

  return { origins, currentOrigin, isCurrentMonitored, loading, addOrigin, removeOrigin };
}

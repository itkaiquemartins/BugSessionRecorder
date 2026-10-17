import { useCallback, useEffect, useState } from "react";
import type { ExtensionMessage } from "@/types/messages";
import { MONITORED_ORIGINS_STORAGE_KEY } from "@/services/CaptureGateService";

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
    // The header and the Settings list each own an instance of this hook; storage is the shared source of truth.
    const onStorageChanged = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && MONITORED_ORIGINS_STORAGE_KEY in changes) void load();
    };
    chrome.tabs.onActivated.addListener(onActivated);
    chrome.windows.onFocusChanged.addListener(onFocusChanged);
    chrome.storage.onChanged.addListener(onStorageChanged);
    return () => {
      chrome.tabs.onActivated.removeListener(onActivated);
      chrome.windows.onFocusChanged.removeListener(onFocusChanged);
      chrome.storage.onChanged.removeListener(onStorageChanged);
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
  // chrome://, the Web Store and similar pages report an origin but can never be captured.
  const isCurrentSupported = currentOrigin !== null && /^https?:\/\//.test(currentOrigin);

  const setCurrentMonitored = useCallback(
    async (enabled: boolean) => {
      if (!currentOrigin || !isCurrentSupported) return;
      const next = enabled
        ? Array.from(new Set([...origins, currentOrigin]))
        : origins.filter((o) => o !== currentOrigin);
      await sendMessage({ kind: "set-monitored-sites", origins: next });
      setOrigins(next);
      // Capture is decided at page load, so a freshly enabled site records nothing until it reloads.
      if (enabled) {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (activeTab?.id !== undefined) chrome.tabs.reload(activeTab.id);
      }
    },
    [currentOrigin, isCurrentSupported, origins],
  );

  return {
    origins,
    currentOrigin,
    isCurrentMonitored,
    isCurrentSupported,
    loading,
    addOrigin,
    removeOrigin,
    setCurrentMonitored,
  };
}

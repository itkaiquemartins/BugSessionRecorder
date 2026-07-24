import { useEffect, useState, useCallback, useRef } from "react";
import type { ExtensionMessage, SessionSummary } from "@/types/messages";
import type { TimelineEvent } from "@/types/timeline-event";

const POLL_INTERVAL_MS = 1200;

async function sendMessage<T>(message: ExtensionMessage): Promise<T> {
  return chrome.runtime.sendMessage(message) as Promise<T>;
}

async function getActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

/**
 * Unlike a popup (which is tied to a single moment/tab), the side panel stays
 * open while the user switches tabs and navigates. So we re-detect the active
 * tab on tab activation / window focus / URL updates, and always poll whatever
 * tab is currently in front.
 */
export function useSession() {
  const [tab, setTab] = useState<chrome.tabs.Tab | undefined>(undefined);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const activeTabIdRef = useRef<number | undefined>(undefined);

  const refresh = useCallback(async (tabId: number) => {
    const [nextSummary, nextTimeline] = await Promise.all([
      sendMessage<SessionSummary>({ kind: "get-session-summary-for-tab", tabId }),
      sendMessage<TimelineEvent[]>({ kind: "get-timeline-for-tab", tabId }),
    ]);
    // Guard against races: only apply if this is still the active tab.
    if (tabId !== activeTabIdRef.current) return;
    setSummary(nextSummary);
    setTimeline(nextTimeline);
  }, []);

  const syncActiveTab = useCallback(async () => {
    const activeTab = await getActiveTab();
    activeTabIdRef.current = activeTab?.id;
    setTab(activeTab);
    if (activeTab?.id !== undefined) {
      await refresh(activeTab.id);
    } else {
      setSummary(null);
      setTimeline([]);
    }
    setLoading(false);
  }, [refresh]);

  useEffect(() => {
    void syncActiveTab();

    const onActivated = () => void syncActiveTab();
    const onFocusChanged = (windowId: number) => {
      if (windowId !== chrome.windows.WINDOW_ID_NONE) void syncActiveTab();
    };
    const onUpdated = (tabId: number, changeInfo: chrome.tabs.TabChangeInfo) => {
      if (tabId === activeTabIdRef.current && (changeInfo.url || changeInfo.status === "complete")) {
        void syncActiveTab();
      }
    };

    chrome.tabs.onActivated.addListener(onActivated);
    chrome.windows.onFocusChanged.addListener(onFocusChanged);
    chrome.tabs.onUpdated.addListener(onUpdated);

    const intervalId = setInterval(() => {
      const id = activeTabIdRef.current;
      if (id !== undefined) void refresh(id);
    }, POLL_INTERVAL_MS);

    return () => {
      chrome.tabs.onActivated.removeListener(onActivated);
      chrome.windows.onFocusChanged.removeListener(onFocusChanged);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      clearInterval(intervalId);
    };
  }, [refresh, syncActiveTab]);

  const exportSession = useCallback(async () => {
    if (!summary?.sessionId) return;
    setExporting(true);
    try {
      await sendMessage({ kind: "export-session", sessionId: summary.sessionId });
    } finally {
      setExporting(false);
    }
  }, [summary?.sessionId]);

  const captureScreenshot = useCallback(async () => {
    const tabId = activeTabIdRef.current;
    if (tabId === undefined) return false;
    const result = await sendMessage<{ ok: boolean }>({ kind: "capture-screenshot", tabId });
    return result?.ok ?? false;
  }, []);

  const clearSession = useCallback(async () => {
    const tabId = activeTabIdRef.current;
    if (tabId === undefined) return;
    await sendMessage({ kind: "clear-session", tabId });
    await refresh(tabId);
  }, [refresh]);

  return { tab, summary, timeline, loading, exporting, exportSession, captureScreenshot, clearSession };
}

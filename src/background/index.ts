import { handleMessage, clearTabState, clearContentScriptFlag } from "./messageRouter";
import type { ExtensionMessage } from "@/types/messages";

chrome.runtime.onMessage.addListener((message: ExtensionMessage, sender, sendResponse) => {
  handleMessage(message, sender)
    .then((result) => sendResponse(result))
    .catch((err) => {
      console.error("[bug-session-recorder] failed to handle message", message.kind, err);
      sendResponse(undefined);
    });
  return true; // keep the message channel open for the async response
});

chrome.tabs.onRemoved.addListener((tabId) => {
  clearTabState(tabId);
});

// A new page load means the content script has to re-inject and re-prove
// itself alive — reset the flag so a genuinely failed injection on the new
// page is correctly reported (without this, a stale "attached" from the
// previous page would mask a real failure on the next one).
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "loading" && changeInfo.url) {
    clearContentScriptFlag(tabId);
  }
});

// Clicking the toolbar icon opens the docked side panel (like DevTools).
chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel
    .setPanelBehavior({ openPanelOnActionClick: true })
    .catch((err) => console.error("[bug-session-recorder] setPanelBehavior failed", err));
});
// Also set on service-worker startup (not just install) so it survives SW restarts.
void chrome.sidePanel?.setPanelBehavior?.({ openPanelOnActionClick: true })?.catch(() => {
  // sidePanel API requires Chromium 114+; ignore on older versions.
});

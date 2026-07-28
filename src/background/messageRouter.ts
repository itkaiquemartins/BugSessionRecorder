import { SessionStorageService } from "@/services/SessionStorageService";
import { CaptureGateService } from "@/services/CaptureGateService";
import { SessionInfoService } from "@/services/SessionInfoService";
import { ExportService } from "@/services/ExportService";
import { ReplayService } from "@/services/ReplayService";
import { ReplaySettingsService } from "@/services/ReplaySettingsService";
import { SessionTokenCacheService } from "@/services/SessionTokenCacheService";
import { sanitizeBody, sanitizeHeaders } from "@/utils/sanitize";
import type { ExtensionMessage, SessionSummary } from "@/types/messages";
import type { SessionInfo } from "@/types/session";
import { t } from "@/lib/i18n";

interface TabSessionState {
  sessionId: string;
  eventCount: number;
  requestCount: number;
  errorCount: number;
  mainWorldReady: boolean;
  pendingRequests: Map<string, string>; // tempRequestKey -> requestId
}

const tabStates = new Map<number, TabSessionState>();

/**
 * Tracks which tabs have an actually-running content script, independent of
 * session data. "Limpar histórico" wipes tabStates/session data but the
 * content script keeps running on the page — it should NOT trigger the
 * "reload the page" prompt, which is only for when the script genuinely never
 * injected on the current page load. Cleared on tab close/navigation.
 */
const tabsWithLiveContentScript = new Set<number>();

function originOf(url: string | undefined): string {
  try {
    return url ? new URL(url).origin : "";
  } catch {
    return "";
  }
}

function safePathname(url: string, base: string | undefined): string {
  try {
    return new URL(url, base).pathname;
  } catch {
    return url;
  }
}

/**
 * captureVisibleTab only ever captures whichever tab is currently active/visible in
 * its window — there's no way to screenshot a background tab. Fails (returns
 * undefined) on restricted pages (chrome://, Web Store) or if the tab is gone.
 */
async function captureTabScreenshot(tabId: number | undefined): Promise<string | undefined> {
  if (tabId === undefined) return undefined;
  try {
    const tab = await chrome.tabs.get(tabId);
    return await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" });
  } catch {
    return undefined;
  }
}

async function ensureSession(
  tabId: number,
  url: string | undefined,
  title: string | undefined,
): Promise<TabSessionState | null> {
  const existing = tabStates.get(tabId);
  if (existing) return existing;

  const origin = originOf(url);
  const isMonitored = await CaptureGateService.isOriginMonitored(origin);
  if (!isMonitored) return null;

  const { browser, browserVersion } = SessionInfoService.detectBrowser();
  const session: SessionInfo = {
    id: SessionStorageService.makeId(),
    startedAt: Date.now(),
    endedAt: null,
    url: url ?? "",
    title: title ?? "",
    browser,
    browserVersion,
    os: SessionInfoService.detectOS(),
    resolution: "unknown",
    status: "recording",
  };
  await SessionStorageService.createSession(session);

  const state: TabSessionState = {
    sessionId: session.id,
    eventCount: 0,
    requestCount: 0,
    errorCount: 0,
    mainWorldReady: true,
    pendingRequests: new Map(),
  };
  tabStates.set(tabId, state);
  return state;
}

async function getSessionSummaryForTab(
  tabId: number,
  url: string | undefined,
  title?: string,
): Promise<SessionSummary> {
  const origin = originOf(url);
  const isMonitored = await CaptureGateService.isOriginMonitored(origin);
  if (!isMonitored) return emptySummary();
  const state = await ensureSession(tabId, url, title);
  if (!state) return emptySummary();
  const session = await SessionStorageService.getSession(state.sessionId);
  return {
    isMonitored: true,
    mainWorldReady: state.mainWorldReady,
    contentScriptAttached: tabsWithLiveContentScript.has(tabId),
    sessionId: state.sessionId,
    eventCount: state.eventCount,
    requestCount: state.requestCount,
    errorCount: state.errorCount,
    startedAt: session?.startedAt ?? null,
  };
}

export async function handleMessage(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender,
): Promise<unknown> {
  const tabId = sender.tab?.id;
  // sender.url is the URL of the frame that sent the message (the page URL for a
  // content script) and is more reliable than sender.tab.url.
  const senderUrl = sender.url ?? sender.tab?.url;
  const senderTitle = sender.tab?.title;

  // tabId is only defined for messages sent by a content script (the side panel
  // is an extension page with no sender.tab) — receiving any message from a tab
  // proves its content script is alive and running on the current page load.
  if (tabId !== undefined) {
    tabsWithLiveContentScript.add(tabId);
  }

  switch (message.kind) {
    case "get-session-summary": {
      if (tabId === undefined) return emptySummary();
      return getSessionSummaryForTab(tabId, senderUrl, senderTitle);
    }

    case "get-session-summary-for-tab": {
      const tab = await chrome.tabs.get(message.tabId).catch(() => undefined);
      return getSessionSummaryForTab(message.tabId, tab?.url, tab?.title);
    }

    case "capture-event": {
      if (tabId === undefined) return;
      const state = await ensureSession(tabId, senderUrl, senderTitle);
      if (!state) return;
      state.eventCount += 1;
      if (message.details?.reason === "main-world-not-injected") {
        state.mainWorldReady = false;
      }
      await SessionStorageService.addEvent({
        id: crypto.randomUUID(),
        sessionId: state.sessionId,
        timestamp: Date.now(),
        type: message.eventType,
        summary: message.summary,
        details: message.details,
      });
      if (message.eventType === "navigation" && typeof message.details?.resolution === "string") {
        const session = await SessionStorageService.getSession(state.sessionId);
        if (session && session.resolution === "unknown") {
          session.resolution = message.details.resolution;
          session.url = typeof message.details.url === "string" ? message.details.url : session.url;
          session.title = typeof message.details.title === "string" ? message.details.title : session.title;
          await SessionStorageService.updateSession(session);
        }
      }
      return;
    }

    case "capture-request": {
      if (tabId === undefined) return;
      const state = await ensureSession(tabId, senderUrl, senderTitle);
      if (!state) return;
      const requestId = crypto.randomUUID();
      state.pendingRequests.set(message.tempRequestKey, requestId);
      state.requestCount += 1;
      await SessionTokenCacheService.captureFromHeaders(requestId, message.request.headers);
      await SessionStorageService.addRequest({
        id: requestId,
        sessionId: state.sessionId,
        method: message.request.method,
        url: message.request.url,
        headers: sanitizeHeaders(message.request.headers),
        queryParams: message.request.queryParams,
        body: sanitizeBody(message.request.body),
        timestamp: message.request.timestamp,
      });
      const path = safePathname(message.request.url, senderUrl);
      // One timeline row per request, created "pending" (status null) and updated
      // in place when the response arrives. Deterministic id lets us find it later.
      await SessionStorageService.addEvent({
        id: `http-${requestId}`,
        sessionId: state.sessionId,
        timestamp: message.request.timestamp,
        type: "http",
        summary: `${message.request.method} ${path}`,
        requestId,
        http: {
          method: message.request.method,
          path,
          url: message.request.url,
          status: null,
        },
      });
      return;
    }

    case "capture-response": {
      if (tabId === undefined) return;
      const state = tabStates.get(tabId);
      if (!state) return;
      const requestId = state.pendingRequests.get(message.tempRequestKey);
      if (!requestId) return;
      state.pendingRequests.delete(message.tempRequestKey);
      await SessionStorageService.addResponse({
        id: crypto.randomUUID(),
        requestId,
        sessionId: state.sessionId,
        status: message.response.status,
        statusText: message.response.statusText,
        headers: sanitizeHeaders(message.response.headers),
        body: sanitizeBody(message.response.body),
        durationMs: message.response.durationMs,
        timestamp: message.response.timestamp,
      });
      if (message.response.status === 0 || message.response.status >= 400) {
        state.errorCount += 1;
      }
      // Update the existing pending row in place instead of adding a new event.
      const httpEvent = await SessionStorageService.getEvent(`http-${requestId}`);
      if (httpEvent?.http) {
        httpEvent.http = {
          ...httpEvent.http,
          status: message.response.status,
          statusText: message.response.statusText,
          durationMs: message.response.durationMs,
        };
        httpEvent.summary = `${httpEvent.http.method} ${httpEvent.http.path} → ${message.response.status} ${message.response.statusText}`;
        await SessionStorageService.updateEvent(httpEvent);
      }
      return;
    }

    case "capture-console": {
      if (tabId === undefined) return;
      const state = await ensureSession(tabId, senderUrl, senderTitle);
      if (!state) return;
      if (message.level === "error") state.errorCount += 1;
      await SessionStorageService.addConsoleEntry({
        id: crypto.randomUUID(),
        sessionId: state.sessionId,
        level: message.level,
        message: message.message,
        stack: message.stack,
        timestamp: Date.now(),
      });
      await SessionStorageService.addEvent({
        id: crypto.randomUUID(),
        sessionId: state.sessionId,
        timestamp: Date.now(),
        type: message.level === "error" ? "console-error" : "console-warn",
        summary:
          message.level === "error"
            ? t.domEvents.consoleError(message.message.slice(0, 120))
            : t.domEvents.consoleWarn(message.message.slice(0, 120)),
      });
      return;
    }

    case "main-world-ready": {
      if (tabId === undefined) return;
      const state = tabStates.get(tabId);
      if (state) state.mainWorldReady = true;
      return;
    }

    case "clear-session": {
      const state = tabStates.get(message.tabId);
      if (!state) return;
      await SessionStorageService.deleteSession(state.sessionId);
      tabStates.delete(message.tabId);
      return;
    }

    case "get-timeline-for-tab": {
      const state = tabStates.get(message.tabId);
      if (!state) return [];
      return SessionStorageService.getEvents(state.sessionId);
    }

    case "get-http-detail": {
      const [request, response] = await Promise.all([
        SessionStorageService.getRequest(message.requestId),
        SessionStorageService.getResponseByRequestId(message.requestId),
      ]);
      return { request: request ?? null, response: response ?? null };
    }

    case "get-monitored-sites":
      return CaptureGateService.getMonitoredOrigins();

    case "set-monitored-sites":
      await CaptureGateService.setMonitoredOrigins(message.origins);
      return;

    case "export-session": {
      // JSON is the raw data (tooling/automation); HTML is a self-contained
      // visual report a human can just open in a browser. saveAs is off here
      // so two downloads don't trigger two Save-As dialogs — both land in Downloads.
      const [json, html] = await Promise.all([
        ExportService.exportSessionAsJsonDataUrl(message.sessionId),
        ExportService.exportSessionAsHtmlDataUrl(message.sessionId),
      ]);
      if (!json) return null;
      await chrome.downloads.download({ url: json.url, filename: json.filename, saveAs: false });
      if (html) {
        await chrome.downloads.download({ url: html.url, filename: html.filename, saveAs: false });
      }
      return { json, html };
    }

    case "capture-screenshot": {
      const dataUrl = await captureTabScreenshot(message.tabId);
      if (!dataUrl) return { ok: false };
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      await chrome.downloads.download({ url: dataUrl, filename: `bug-screenshot-${timestamp}.png`, saveAs: false });
      return { ok: true };
    }

    case "export-request": {
      const result = await ExportService.exportRequestAsJsonDataUrl(message.requestId);
      if (!result) return null;
      await chrome.downloads.download({ url: result.url, filename: result.filename, saveAs: true });
      return result;
    }

    case "replay-request":
      return ReplayService.replay(message.requestId, message.targetOrigin, message.overrideToken);

    case "get-request-auth-token":
      return SessionTokenCacheService.getToken(message.requestId);

    case "set-site-token-active":
      await SessionTokenCacheService.setActiveFlag(message.active);
      return;

    case "get-site-token-active":
      return SessionTokenCacheService.getActiveFlag();

    case "get-replay-token":
      return ReplaySettingsService.getToken();

    case "set-replay-token":
      await ReplaySettingsService.setToken(message.token);
      return;

    case "get-replay-last-origin":
      return ReplaySettingsService.getLastOrigin();

    default:
      return;
  }
}

function emptySummary(): SessionSummary {
  return {
    isMonitored: false,
    mainWorldReady: false,
    contentScriptAttached: false,
    sessionId: null,
    eventCount: 0,
    requestCount: 0,
    errorCount: 0,
    startedAt: null,
  };
}

export function clearTabState(tabId: number): void {
  tabStates.delete(tabId);
  tabsWithLiveContentScript.delete(tabId);
}

/** Called on tab navigation/reload — the content script must re-prove itself alive on the new page load. */
export function clearContentScriptFlag(tabId: number): void {
  tabsWithLiveContentScript.delete(tabId);
}

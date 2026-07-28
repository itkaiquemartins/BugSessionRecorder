import type { TimelineEventType } from "./timeline-event";
import type { HttpRequestRecord, HttpResponseRecord } from "./http";

export interface HttpDetail {
  request: HttpRequestRecord | null;
  response: HttpResponseRecord | null;
}

export interface ReplayResult {
  ok: boolean;
  url?: string;
  status?: number;
  statusText?: string;
  headers?: Record<string, string>;
  body?: unknown;
  durationMs?: number;
  error?: string;
}

/**
 * Message contract between content scripts (isolated world), the MAIN-world
 * bridge, and the background service worker. Keep this the single source of
 * truth for the wire format so both sides stay in sync.
 */
export type ExtensionMessage =
  | { kind: "capture-event"; eventType: TimelineEventType; summary: string; details?: Record<string, unknown> }
  | { kind: "capture-request"; request: Omit<HttpRequestRecord, "id" | "sessionId">; tempRequestKey: string }
  | { kind: "capture-response"; tempRequestKey: string; response: Omit<HttpResponseRecord, "id" | "requestId" | "sessionId"> }
  | { kind: "capture-console"; level: "error" | "warn"; message: string; stack?: string }
  | { kind: "get-session-summary" }
  | { kind: "get-session-summary-for-tab"; tabId: number }
  | { kind: "get-timeline-for-tab"; tabId: number }
  | { kind: "get-http-detail"; requestId: string }
  | { kind: "export-request"; requestId: string }
  | { kind: "replay-request"; requestId: string; targetOrigin: string; overrideToken?: string }
  | { kind: "get-request-auth-token"; requestId: string }
  | { kind: "set-site-token-active"; active: boolean }
  | { kind: "get-site-token-active" }
  | { kind: "get-replay-token" }
  | { kind: "set-replay-token"; token: string }
  | { kind: "get-replay-last-origin" }
  | { kind: "get-monitored-sites" }
  | { kind: "set-monitored-sites"; origins: string[] }
  | { kind: "export-session"; sessionId: string }
  | { kind: "capture-screenshot"; tabId: number }
  | { kind: "clear-session"; tabId: number }
  | { kind: "main-world-ready" };

export interface SessionSummary {
  isMonitored: boolean;
  mainWorldReady: boolean;
  /** True once this tab's content script has sent at least one message on the current page load. */
  contentScriptAttached: boolean;
  sessionId: string | null;
  eventCount: number;
  requestCount: number;
  errorCount: number;
  startedAt: number | null;
}

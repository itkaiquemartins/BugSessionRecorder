export type TimelineEventType =
  | "navigation"
  | "route-change"
  | "click"
  | "submit"
  | "http"
  | "console-error"
  | "console-warn";

/**
 * Structured payload for an HTTP timeline row. A single row represents the whole
 * request→response lifecycle: it's created with status === null (pending) when
 * the request fires and updated in place when the response arrives.
 */
export interface HttpTimelineDetails {
  method: string;
  path: string;
  url: string;
  status: number | null;
  statusText?: string;
  durationMs?: number;
}

export interface TimelineEvent {
  id: string;
  sessionId: string;
  timestamp: number;
  type: TimelineEventType;
  summary: string;
  details?: Record<string, unknown>;
  /** Present when type === "http": links to the HttpRequest/HttpResponse pair. */
  requestId?: string;
  /** Present when type === "http": structured request/response data for rendering. */
  http?: HttpTimelineDetails;
}

import type { TimelineEvent } from "@/types/timeline-event";

/** A failed call (no response, or 4xx/5xx) or a console error. Pending requests are not errors yet. */
export function isErrorEvent(event: TimelineEvent): boolean {
  if (event.type === "console-error") return true;
  if (event.type === "http" && event.http) {
    const { status } = event.http;
    return status !== null && (status === 0 || status >= 400);
  }
  return false;
}

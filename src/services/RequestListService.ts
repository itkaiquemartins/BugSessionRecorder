import type { HttpTimelineDetails, TimelineEvent } from "@/types/timeline-event";

export type StatusGroup = "2xx" | "3xx" | "4xx" | "5xx" | "failed" | "pending";
export type RequestSort = "recent" | "oldest" | "slowest" | "status";

/** An HTTP timeline event whose structured `http` payload is guaranteed to be present. */
export type RequestRow = TimelineEvent & { http: HttpTimelineDetails };

/** Display order of the filter chips. */
export const STATUS_GROUPS: StatusGroup[] = ["2xx", "3xx", "4xx", "5xx", "failed", "pending"];

export function isRequestRow(event: TimelineEvent): event is RequestRow {
  return event.type === "http" && !!event.http;
}

export function statusGroupOf(status: number | null): StatusGroup {
  if (status === null) return "pending";
  if (status === 0) return "failed"; // network error / blocked: the browser never got a response
  if (status >= 500) return "5xx";
  if (status >= 400) return "4xx";
  if (status >= 300) return "3xx";
  return "2xx";
}

export function countByGroup(rows: RequestRow[]): Record<StatusGroup, number> {
  const counts: Record<StatusGroup, number> = { "2xx": 0, "3xx": 0, "4xx": 0, "5xx": 0, failed: 0, pending: 0 };
  for (const row of rows) counts[statusGroupOf(row.http.status)] += 1;
  return counts;
}

function matchesQuery(row: RequestRow, needle: string): boolean {
  const { method, path, url } = row.http;
  return [method, path, url].some((field) => field.toLowerCase().includes(needle));
}

/** `groups` empty means "no status filter". */
export function filterRequests(rows: RequestRow[], groups: ReadonlySet<StatusGroup>, query: string): RequestRow[] {
  const needle = query.trim().toLowerCase();
  return rows.filter((row) => {
    if (groups.size > 0 && !groups.has(statusGroupOf(row.http.status))) return false;
    return !needle || matchesQuery(row, needle);
  });
}

/** Rows without the sorted value (pending requests have no duration or status yet) always sink to the bottom. */
function compareOptionalDesc(a: number | null | undefined, b: number | null | undefined): number {
  const aMissing = a === null || a === undefined;
  const bMissing = b === null || b === undefined;
  if (aMissing && bMissing) return 0;
  if (aMissing) return 1;
  if (bMissing) return -1;
  return b - a;
}

/** Status 0 (no response at all) is the worst outcome, so it ranks above any HTTP status. */
function severityOf(status: number | null): number | null {
  return status === 0 ? Number.MAX_SAFE_INTEGER : status;
}

export function sortRequests(rows: RequestRow[], sort: RequestSort): RequestRow[] {
  const sorted = [...rows];
  switch (sort) {
    case "oldest":
      return sorted.sort((a, b) => a.timestamp - b.timestamp);
    case "slowest":
      return sorted.sort((a, b) => compareOptionalDesc(a.http.durationMs, b.http.durationMs) || b.timestamp - a.timestamp);
    case "status":
      return sorted.sort((a, b) => compareOptionalDesc(severityOf(a.http.status), severityOf(b.http.status)) || b.timestamp - a.timestamp);
    case "recent":
    default:
      return sorted.sort((a, b) => b.timestamp - a.timestamp);
  }
}

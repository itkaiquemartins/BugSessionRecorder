import type { TimelineEvent } from "@/types/timeline-event";
import { isErrorEvent } from "@/lib/timeline";
import { isRequestRow, sortRequests, statusGroupOf } from "@/services/RequestListService";
import type { RequestRow, RequestSort, StatusGroup } from "@/services/RequestListService";

/** What kind of thing happened. "Only errors" is a separate switch that cuts across every kind. */
export type FilterCategory = "requests" | "acoes" | "console";

export const FILTER_CATEGORIES: FilterCategory[] = ["requests", "acoes", "console"];

export function eventCategories(event: TimelineEvent): FilterCategory[] {
  if (event.type === "http") return ["requests"];
  if (event.type === "console-error" || event.type === "console-warn") return ["console"];
  if (event.type === "click" || event.type === "submit" || event.type === "navigation" || event.type === "route-change") return ["acoes"];
  return [];
}

export function countCategories(events: TimelineEvent[]): Record<FilterCategory, number> {
  const counts: Record<FilterCategory, number> = { requests: 0, acoes: 0, console: 0 };
  for (const event of events) for (const category of eventCategories(event)) counts[category] += 1;
  return counts;
}

export function countErrors(events: TimelineEvent[]): number {
  return events.filter(isErrorEvent).length;
}

/** Matches free-text search against the visible parts of an event (route, method, message). */
function matchesQuery(event: TimelineEvent, needle: string): boolean {
  if (event.summary.toLowerCase().includes(needle)) return true;
  if (!event.http) return false;
  const { method, path, url } = event.http;
  return [method, path, url].some((field) => field.toLowerCase().includes(needle));
}

export interface TimelineFilter {
  /** Empty = every kind of event. */
  categories: ReadonlySet<FilterCategory>;
  /** Failed requests (no response, 4xx/5xx) and console errors only. */
  onlyErrors: boolean;
  /** Empty = every status. Only HTTP events can satisfy a status filter. */
  statusGroups: ReadonlySet<StatusGroup>;
  query: string;
}

export function filterTimeline(events: TimelineEvent[], filter: TimelineFilter): TimelineEvent[] {
  const needle = filter.query.trim().toLowerCase();
  return events.filter((event) => {
    if (filter.categories.size > 0 && !eventCategories(event).some((c) => filter.categories.has(c))) return false;
    if (filter.onlyErrors && !isErrorEvent(event)) return false;
    if (filter.statusGroups.size > 0 && !(isRequestRow(event) && filter.statusGroups.has(statusGroupOf(event.http.status)))) return false;
    return !needle || matchesQuery(event, needle);
  });
}

/**
 * "oldest"/"recent" order every event by time. "slowest"/"status" only make sense for HTTP calls, so those
 * come first in that order and any other event follows, most recent first.
 */
export function sortTimeline(events: TimelineEvent[], sort: RequestSort): TimelineEvent[] {
  if (sort === "oldest") return [...events].sort((a, b) => a.timestamp - b.timestamp);
  if (sort === "recent") return [...events].sort((a, b) => b.timestamp - a.timestamp);

  const requests: RequestRow[] = [];
  const others: TimelineEvent[] = [];
  for (const event of events) (isRequestRow(event) ? requests : others).push(event as RequestRow);
  return [...sortRequests(requests, sort), ...others.sort((a, b) => b.timestamp - a.timestamp)];
}

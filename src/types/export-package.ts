import type { SessionInfo } from "./session";
import type { TimelineEvent } from "./timeline-event";
import type { HttpRequestRecord, HttpResponseRecord } from "./http";
import type { ConsoleEntryRecord } from "./console-entry";

export interface BugReport {
  generatedAt: number;
  session: SessionInfo;
  totals: {
    events: number;
    requests: number;
    errors: number;
    durationMs: number;
  };
}

export interface ExportPackage {
  report: BugReport;
  timeline: TimelineEvent[];
  session: SessionInfo;
  requests: HttpRequestRecord[];
  responses: HttpResponseRecord[];
  console: ConsoleEntryRecord[];
}

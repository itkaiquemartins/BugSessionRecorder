import { zipSync, strToU8 } from "fflate";
import { SessionStorageService } from "./SessionStorageService";
import { getExporter } from "@/exporters";
import type { ExportPackage, BugReport } from "@/types/export-package";

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/** Bodies are captured as strings; parse JSON ones into objects so exports read as real JSON, not escaped text. */
function parseBody(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (!trimmed || (trimmed[0] !== "{" && trimmed[0] !== "[")) return value;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

function withParsedBody<T extends { body: unknown }>(record: T): T {
  return { ...record, body: parseBody(record.body) };
}

export const ExportService = {
  async buildPackage(sessionId: string): Promise<ExportPackage | null> {
    const session = await SessionStorageService.getSession(sessionId);
    if (!session) return null;

    const [timeline, requests, responses, consoleEntries] = await Promise.all([
      SessionStorageService.getEvents(sessionId),
      SessionStorageService.getRequests(sessionId),
      SessionStorageService.getResponses(sessionId),
      SessionStorageService.getConsoleEntries(sessionId),
    ]);

    const errors = responses.filter((r) => r.status === 0 || r.status >= 400).length + consoleEntries.filter((c) => c.level === "error").length;
    const report: BugReport = {
      generatedAt: Date.now(),
      session,
      totals: {
        events: timeline.length,
        requests: requests.length,
        errors,
        durationMs: (session.endedAt ?? Date.now()) - session.startedAt,
      },
    };

    return {
      report,
      timeline,
      session,
      requests: requests.map(withParsedBody),
      responses: responses.map(withParsedBody),
      console: consoleEntries,
    };
  },

  /** Zips the JSON exporter's files and returns a data: URL ready for chrome.downloads.download. */
  async exportAsZipDataUrl(sessionId: string): Promise<{ url: string; filename: string } | null> {
    const pkg = await this.buildPackage(sessionId);
    if (!pkg) return null;

    const exporter = getExporter("json");
    const files = exporter.build(pkg);

    const zipInput: Record<string, Uint8Array> = {};
    for (const file of files) {
      zipInput[file.path] = strToU8(file.contents);
    }
    const zipped = zipSync(zipInput, { level: 6 });
    const base64 = toBase64(zipped);
    const timestamp = new Date(pkg.session.startedAt).toISOString().replace(/[:.]/g, "-");
    return { url: `data:application/zip;base64,${base64}`, filename: `bug-session-${timestamp}.zip` };
  },

  /** Exports the whole session as a single .json file: the ordered sequence of calls plus session/timeline/console. */
  async exportSessionAsJsonDataUrl(sessionId: string): Promise<{ url: string; filename: string } | null> {
    const pkg = await this.buildPackage(sessionId);
    if (!pkg) return null;

    const responsesByRequestId = new Map(pkg.responses.map((r) => [r.requestId, r]));
    const calls = pkg.requests
      .slice()
      .sort((a, b) => a.timestamp - b.timestamp)
      .map((request) => {
        const response = responsesByRequestId.get(request.id) ?? null;
        return {
          method: request.method,
          url: request.url,
          status: response?.status ?? null,
          durationMs: response?.durationMs ?? null,
          timestamp: request.timestamp,
          request,
          response,
        };
      });

    const doc = {
      exportedAt: new Date().toISOString(),
      session: pkg.session,
      totals: pkg.report.totals,
      timeline: pkg.timeline,
      calls,
      console: pkg.console,
    };

    const json = JSON.stringify(doc, null, 2);
    const url = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
    const timestamp = new Date(pkg.session.startedAt).toISOString().replace(/[:.]/g, "-");
    return { url, filename: `bug-session-${timestamp}.json` };
  },

  /** Renders the session as a single self-contained HTML file (opens in any browser, no tooling needed). */
  async exportSessionAsHtmlDataUrl(sessionId: string): Promise<{ url: string; filename: string } | null> {
    const pkg = await this.buildPackage(sessionId);
    if (!pkg) return null;

    const exporter = getExporter("html");
    const [file] = exporter.build(pkg);
    const url = `data:text/html;charset=utf-8,${encodeURIComponent(file.contents)}`;
    const timestamp = new Date(pkg.session.startedAt).toISOString().replace(/[:.]/g, "-");
    return { url, filename: `bug-session-${timestamp}.html` };
  },

  /** Exports a single request/response pair as a standalone .json file (handy for sharing one failing call). */
  async exportRequestAsJsonDataUrl(requestId: string): Promise<{ url: string; filename: string } | null> {
    const request = await SessionStorageService.getRequest(requestId);
    if (!request) return null;
    const response = await SessionStorageService.getResponseByRequestId(requestId);

    const report = {
      exportedAt: new Date().toISOString(),
      url: request.url,
      method: request.method,
      status: response?.status ?? null,
      durationMs: response?.durationMs ?? null,
      request: withParsedBody(request),
      response: response ? withParsedBody(response) : null,
    };

    const json = JSON.stringify(report, null, 2);
    const url = `data:application/json;charset=utf-8,${encodeURIComponent(json)}`;
    const timestamp = new Date(request.timestamp).toISOString().replace(/[:.]/g, "-");
    const statusPart = response?.status ?? "pending";
    const filename = `bug-request-${request.method}-${statusPart}-${timestamp}.json`;
    return { url, filename };
  },
};

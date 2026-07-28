import { SessionStorageService } from "@/services/SessionStorageService";
import { ReplaySettingsService } from "@/services/ReplaySettingsService";
import type { ReplayResult } from "@/types/messages";

const REDACTED = "[REDACTED]";

// Headers the Fetch spec forbids scripts from setting (browser strips/derives them anyway),
// plus Cookie/Proxy-Authorization which we can never recover once redacted at capture time.
const SKIP_HEADERS = new Set([
  "host",
  "cookie",
  "set-cookie",
  "content-length",
  "connection",
  "origin",
  "referer",
  "user-agent",
  "accept-encoding",
  "proxy-authorization",
]);

function splitPathAndQuery(originalUrl: string): { path: string; search: string } {
  // Requests captured from a relative fetch/XHR call (e.g. fetch("/api/users")) are
  // stored as-is, not resolved against the page origin — new URL() without a base
  // would throw on those, so fall back to splitting the raw string manually.
  try {
    const original = new URL(originalUrl);
    return { path: original.pathname, search: original.search };
  } catch {
    const [path, search] = originalUrl.split("?");
    return { path: path.startsWith("/") ? path : `/${path}`, search: search ? `?${search}` : "" };
  }
}

function buildTargetUrl(originalUrl: string, targetInput: string): string | null {
  try {
    const target = new URL(targetInput.includes("://") ? targetInput : `http://${targetInput}`);
    const original = splitPathAndQuery(originalUrl);
    // A bare origin (no path) reuses the captured request's path — the common case.
    // A pasted URL that already has its own path is respected verbatim instead, so a
    // route that differs from production (e.g. a reverse-proxy prefix stripped locally)
    // can be mapped explicitly. The query string always comes from the original request
    // unless the pasted target supplies its own.
    const path = target.pathname !== "/" ? target.pathname : original.path;
    const search = target.search || original.search;
    return `${target.origin}${path}${search}`;
  } catch {
    return null;
  }
}

function buildHeaders(original: Record<string, string>, token: string | null): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(original)) {
    const lower = key.toLowerCase();
    if (SKIP_HEADERS.has(lower)) continue;
    if (value === REDACTED) {
      if (lower === "authorization" && token) headers.set(key, `Bearer ${token}`);
      continue;
    }
    headers.set(key, value);
  }
  return headers;
}

function stringifyBody(body: unknown): BodyInit | undefined {
  if (body == null || body === "") return undefined;
  if (typeof body === "string") return body;
  try {
    return JSON.stringify(body);
  } catch {
    return undefined;
  }
}

async function parseResponseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function headersToRecord(headers: Headers): Record<string, string> {
  const record: Record<string, string> = {};
  headers.forEach((value, key) => {
    record[key] = value;
  });
  return record;
}

export const ReplayService = {
  async replay(requestId: string, targetOrigin: string, overrideToken?: string): Promise<ReplayResult> {
    const request = await SessionStorageService.getRequest(requestId);
    if (!request) return { ok: false, error: "Requisição não encontrada." };

    const url = buildTargetUrl(request.url, targetOrigin);
    if (!url) return { ok: false, error: "Origem de destino inválida." };

    await ReplaySettingsService.setLastOrigin(targetOrigin);

    const token = overrideToken?.trim() || (await ReplaySettingsService.getToken());
    const headers = buildHeaders(request.headers, token);
    const hasBody = !["GET", "HEAD"].includes(request.method.toUpperCase());

    const startedAt = Date.now();
    try {
      const response = await fetch(url, {
        method: request.method,
        headers,
        body: hasBody ? stringifyBody(request.body) : undefined,
      });
      const body = await parseResponseBody(response);
      return {
        ok: true,
        url,
        status: response.status,
        statusText: response.statusText,
        headers: headersToRecord(response.headers),
        body,
        durationMs: Date.now() - startedAt,
      };
    } catch (err) {
      return { ok: false, url, error: err instanceof Error ? err.message : "Falha ao conectar ao destino." };
    }
  },
};

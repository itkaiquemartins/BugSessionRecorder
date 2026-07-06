import { postBridgeMessage } from "./network-bridge";

/**
 * Runs in the MAIN world (page's own JS realm). Only from here can we see the
 * page's real fetch/XHR calls and its own console.error/warn — the ISOLATED
 * world gets its own copies of these globals and never observes page calls.
 * Requires Chromium 111+ for "world": "MAIN" content scripts.
 */

let requestCounter = 0;
function nextRequestKey(): string {
  requestCounter += 1;
  return `${Date.now()}-${requestCounter}`;
}

function parseQueryParams(url: string): Record<string, string> {
  try {
    const parsed = new URL(url, window.location.href);
    return Object.fromEntries(parsed.searchParams.entries());
  } catch {
    return {};
  }
}

function headersToObject(headers: HeadersInit | undefined): Record<string, string> {
  if (!headers) return {};
  if (headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers);
  }
  return { ...headers };
}

async function readBodySafely(body: unknown): Promise<unknown> {
  if (body == null) return null;
  if (typeof body === "string") return body;
  if (body instanceof URLSearchParams) return body.toString();
  if (body instanceof FormData) {
    return Object.fromEntries(body.entries());
  }
  try {
    return JSON.stringify(body);
  } catch {
    return "[unserializable body]";
  }
}

function patchFetch(): void {
  const originalFetch = window.fetch;
  window.fetch = async function patchedFetch(input: RequestInfo | URL, init?: RequestInit) {
    const requestKey = nextRequestKey();
    const url = typeof input === "string" || input instanceof URL ? input.toString() : input.url;
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");
    const headers = headersToObject(init?.headers ?? (input instanceof Request ? input.headers : undefined));
    const body = await readBodySafely(init?.body);
    const startedAt = performance.now();

    postBridgeMessage({
      channel: "__bsr_bridge__",
      kind: "request",
      requestKey,
      method,
      url,
      headers,
      queryParams: parseQueryParams(url),
      body,
      timestamp: Date.now(),
    });

    try {
      const response = await originalFetch(input, init);
      const clone = response.clone();
      const durationMs = performance.now() - startedAt;
      let responseBody: unknown = null;
      try {
        responseBody = await clone.text();
      } catch {
        responseBody = "[unreadable response body]";
      }
      postBridgeMessage({
        channel: "__bsr_bridge__",
        kind: "response",
        requestKey,
        status: response.status,
        statusText: response.statusText,
        headers: headersToObject(response.headers),
        body: responseBody,
        durationMs,
        timestamp: Date.now(),
      });
      return response;
    } catch (err) {
      const durationMs = performance.now() - startedAt;
      postBridgeMessage({
        channel: "__bsr_bridge__",
        kind: "response",
        requestKey,
        status: 0,
        statusText: err instanceof Error ? err.message : "network error",
        headers: {},
        body: null,
        durationMs,
        timestamp: Date.now(),
      });
      throw err;
    }
  };
}

function patchXhr(): void {
  const OriginalXhr = window.XMLHttpRequest;
  const originalOpen = OriginalXhr.prototype.open;
  const originalSend = OriginalXhr.prototype.send;
  const originalSetRequestHeader = OriginalXhr.prototype.setRequestHeader;

  interface XhrMeta {
    requestKey: string;
    method: string;
    url: string;
    headers: Record<string, string>;
    startedAt: number;
  }
  const metaMap = new WeakMap<XMLHttpRequest, XhrMeta>();

  OriginalXhr.prototype.open = function (this: XMLHttpRequest, method: string, url: string | URL, ...rest: unknown[]) {
    metaMap.set(this, {
      requestKey: nextRequestKey(),
      method,
      url: url.toString(),
      headers: {},
      startedAt: 0,
    });
    // @ts-expect-error - forwarding variadic args to the native implementation
    return originalOpen.call(this, method, url, ...rest);
  };

  OriginalXhr.prototype.setRequestHeader = function (this: XMLHttpRequest, name: string, value: string) {
    const meta = metaMap.get(this);
    if (meta) meta.headers[name] = value;
    return originalSetRequestHeader.call(this, name, value);
  };

  OriginalXhr.prototype.send = function (this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null) {
    const meta = metaMap.get(this);
    if (meta) {
      meta.startedAt = performance.now();
      readBodySafely(body).then((parsedBody) => {
        postBridgeMessage({
          channel: "__bsr_bridge__",
          kind: "request",
          requestKey: meta.requestKey,
          method: meta.method,
          url: meta.url,
          headers: meta.headers,
          queryParams: parseQueryParams(meta.url),
          body: parsedBody,
          timestamp: Date.now(),
        });
      });

      this.addEventListener("loadend", () => {
        const durationMs = performance.now() - meta.startedAt;
        let responseBody: unknown = null;
        try {
          responseBody = this.responseText;
        } catch {
          responseBody = "[unreadable response body]";
        }
        postBridgeMessage({
          channel: "__bsr_bridge__",
          kind: "response",
          requestKey: meta.requestKey,
          status: this.status,
          statusText: this.statusText,
          headers: parseRawHeaders(this.getAllResponseHeaders()),
          body: responseBody,
          durationMs,
          timestamp: Date.now(),
        });
      });
    }
    return originalSend.call(this, body);
  };
}

function parseRawHeaders(raw: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of raw.trim().split(/[\r\n]+/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    result[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return result;
}

function patchConsole(): void {
  // Only console.error is captured — console.warn is too noisy to be useful for bug repro.
  const originalError = console.error;

  console.error = function (...args: unknown[]) {
    postBridgeMessage({
      channel: "__bsr_bridge__",
      kind: "console",
      level: "error",
      message: args.map(stringifyArg).join(" "),
      stack: new Error().stack,
    });
    originalError.apply(console, args);
  };

  window.addEventListener("error", (event) => {
    postBridgeMessage({
      channel: "__bsr_bridge__",
      kind: "console",
      level: "error",
      message: event.message,
      stack: event.error instanceof Error ? event.error.stack : undefined,
    });
  });

  window.addEventListener("unhandledrejection", (event) => {
    postBridgeMessage({
      channel: "__bsr_bridge__",
      kind: "console",
      level: "error",
      message: `Unhandled rejection: ${stringifyArg(event.reason)}`,
    });
  });
}

function stringifyArg(arg: unknown): string {
  if (arg instanceof Error) return arg.stack ?? arg.message;
  if (typeof arg === "string") return arg;
  try {
    return JSON.stringify(arg);
  } catch {
    return String(arg);
  }
}

function init(): void {
  patchFetch();
  patchXhr();
  patchConsole();
  postBridgeMessage({ channel: "__bsr_bridge__", kind: "ready" });
}

init();

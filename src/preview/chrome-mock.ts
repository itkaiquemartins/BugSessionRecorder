/* eslint-disable @typescript-eslint/no-explicit-any */
// Dev-only stub of the chrome.* APIs the side panel uses, with rich fake data,
// so the UI can be designed/screenshotted in a normal browser tab. NOT bundled
// into the extension (only vite.config.preview.ts references this).
import type { SessionSummary } from "@/types/messages";
import type { TimelineEvent } from "@/types/timeline-event";

const now = Date.now();
const t = (secondsAgo: number) => now - secondsAgo * 1000;

const mockParseBody = (v: any) => {
  if (typeof v !== "string") return v;
  const s = v.trim();
  if (!s || (s[0] !== "{" && s[0] !== "[")) return v;
  try {
    return JSON.parse(s);
  } catch {
    return v;
  }
};

const http = (
  id: string,
  ts: number,
  method: string,
  path: string,
  status: number | null,
  statusText = "",
  durationMs?: number,
): TimelineEvent => ({
  id,
  sessionId: "s",
  timestamp: ts,
  type: "http",
  summary: `${method} ${path}`,
  requestId: id,
  http: { method, path, url: `https://qa.sellit.app.br${path}`, status, statusText, durationMs },
});

const FAKE_TIMELINE: TimelineEvent[] = [
  { id: "1", sessionId: "s", timestamp: t(512), type: "navigation", summary: "Página carregada" },
  http("r1", t(510), "GET", "/profile", 200, "OK", 142),
  { id: "4", sessionId: "s", timestamp: t(430), type: "click", summary: 'Clique "Clientes"' },
  { id: "5", sessionId: "s", timestamp: t(429), type: "route-change", summary: "Navegação para /clientes" },
  http("r2", t(428), "GET", "/clientes", 200, "OK", 318),
  { id: "8", sessionId: "s", timestamp: t(120), type: "click", summary: 'Clique "Novo Cliente"' },
  { id: "9", sessionId: "s", timestamp: t(60), type: "submit", summary: 'Envio de formulário "form-cliente"' },
  http("r3", t(59), "POST", "/clientes", 500, "Internal Server Error", 2103),
  { id: "12", sessionId: "s", timestamp: t(58), type: "console-error", summary: "Console erro: Uncaught TypeError: cannot read 'id' of undefined" },
  http("r4", t(2), "GET", "/notificacoes", null),
];

const FAKE_SUMMARY: SessionSummary = {
  isMonitored: true,
  mainWorldReady: true,
  contentScriptAttached: true,
  sessionId: "s",
  eventCount: FAKE_TIMELINE.length,
  requestCount: 4,
  errorCount: 2,
  startedAt: t(512),
};

const listeners = { fn: () => {} };
function fakeEvent() {
  return { addListener: (_f: any) => void 0, removeListener: (_f: any) => void 0 };
}

const storageListeners: Array<(changes: Record<string, { oldValue?: unknown; newValue?: unknown }>, area: string) => void> = [];

const FAKE_DETAILS: Record<string, any> = {
  r1: {
    request: {
      id: "r1", sessionId: "s", method: "GET", url: "https://qa.sellit.app.br/api/profile?include=roles",
      headers: { accept: "application/json", authorization: "[REDACTED]" },
      queryParams: { include: "roles" }, body: null, timestamp: t(510),
    },
    response: {
      id: "resp1", requestId: "r1", sessionId: "s", status: 200, statusText: "OK",
      headers: { "content-type": "application/json", "cache-control": "no-store" },
      body: '{"id":42,"name":"KM Back","email":"km@sellit.app.br","roles":["corretor","gestor"],"active":true}',
      durationMs: 142, timestamp: t(509),
    },
  },
  r3: {
    request: {
      id: "r3", sessionId: "s", method: "POST", url: "https://qa.sellit.app.br/api/clientes",
      headers: { "content-type": "application/json", authorization: "[REDACTED]" },
      queryParams: {},
      body: '{"nome":"Cliente Teste","cpf":"000.000.000-00","email":"cliente@teste.com","password":"[REDACTED]"}',
      timestamp: t(59),
    },
    response: {
      id: "resp3", requestId: "r3", sessionId: "s", status: 500, statusText: "Internal Server Error",
      headers: { "content-type": "application/json", "x-request-id": "abc-123-def" },
      body: '{"error":"NullReferenceException","message":"Object reference not set to an instance of an object","traceId":"00-a1b2c3-01"}',
      durationMs: 2103, timestamp: t(58),
    },
  },
  r4: {
    request: {
      id: "r4", sessionId: "s", method: "GET", url: "https://qa.sellit.app.br/api/notificacoes",
      headers: { accept: "application/json" }, queryParams: {}, body: null, timestamp: t(2),
    },
    response: null,
  },
};

const chromeMock = {
  runtime: {
    async sendMessage(message: any) {
      switch (message.kind) {
        case "get-session-summary":
        case "get-session-summary-for-tab":
          return FAKE_SUMMARY;
        case "get-timeline-for-tab":
          return FAKE_TIMELINE;
        case "get-monitored-sites":
          return ["https://qa.sellit.app.br"];
        case "get-http-detail":
          return FAKE_DETAILS[message.requestId] ?? { request: null, response: null };
        case "export-session": {
          const parseBody = mockParseBody;
          const calls = Object.values(FAKE_DETAILS)
            .filter((d) => d.request)
            .sort((a, b) => a.request.timestamp - b.request.timestamp)
            .map((d) => ({
              method: d.request.method,
              url: d.request.url,
              status: d.response?.status ?? null,
              durationMs: d.response?.durationMs ?? null,
              timestamp: d.request.timestamp,
              request: { ...d.request, body: parseBody(d.request.body) },
              response: d.response ? { ...d.response, body: parseBody(d.response.body) } : null,
            }));
          const doc = { exportedAt: new Date().toISOString(), timeline: FAKE_TIMELINE, calls };
          const blob = new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "bug-session.json";
          a.click();
          return { ok: true };
        }
        case "export-request": {
          const d = FAKE_DETAILS[message.requestId];
          if (!d?.request) return null;
          const parseBody = mockParseBody;
          const report = {
            exportedAt: new Date().toISOString(),
            url: d.request.url,
            method: d.request.method,
            status: d.response?.status ?? null,
            request: { ...d.request, body: parseBody(d.request.body) },
            response: d.response ? { ...d.response, body: parseBody(d.response.body) } : null,
          };
          const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
          const a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = `bug-request-${d.request.method}-${d.response?.status ?? "pending"}.json`;
          a.click();
          return { ok: true };
        }
        default:
          return undefined;
      }
    },
  },
  tabs: {
    async query() {
      return [{ id: 1, url: "https://qa.sellit.app.br/menu", title: "Sellit" }];
    },
    async get() {
      return { id: 1, url: "https://qa.sellit.app.br/menu", title: "Sellit" };
    },
    reload() {},
    onActivated: fakeEvent(),
    onUpdated: fakeEvent(),
  },
  windows: {
    WINDOW_ID_NONE: -1,
    onFocusChanged: fakeEvent(),
  },
  storage: {
    local: {
      async get(key: string) {
        const raw = localStorage.getItem(`chrome-mock:${key}`);
        return raw ? { [key]: JSON.parse(raw) } : {};
      },
      async set(items: Record<string, unknown>) {
        for (const [key, value] of Object.entries(items)) {
          const oldRaw = localStorage.getItem(`chrome-mock:${key}`);
          localStorage.setItem(`chrome-mock:${key}`, JSON.stringify(value));
          storageListeners.forEach((fn) =>
            fn({ [key]: { oldValue: oldRaw ? JSON.parse(oldRaw) : undefined, newValue: value } }, "local"),
          );
        }
      },
      async remove(key: string) {
        const oldRaw = localStorage.getItem(`chrome-mock:${key}`);
        localStorage.removeItem(`chrome-mock:${key}`);
        storageListeners.forEach((fn) => fn({ [key]: { oldValue: oldRaw ? JSON.parse(oldRaw) : undefined, newValue: undefined } }, "local"));
      },
    },
    onChanged: {
      addListener: (fn: (...args: any[]) => void) => storageListeners.push(fn),
      removeListener: (fn: (...args: any[]) => void) => {
        const i = storageListeners.indexOf(fn);
        if (i >= 0) storageListeners.splice(i, 1);
      },
    },
  },
};

void listeners;

export function installChromeMock() {
  (window as any).chrome = chromeMock;
}

/** Dev-only: simulates the timeline growing live, to test stick-to-bottom scrolling. */
export function startFakeLiveFeed() {
  let counter = 0;
  setInterval(() => {
    counter += 1;
    FAKE_TIMELINE.push(http(`live-${counter}`, Date.now(), "GET", `/ping/${counter}`, 200, "OK", 40 + counter));
    FAKE_SUMMARY.eventCount = FAKE_TIMELINE.length;
    FAKE_SUMMARY.requestCount += 1;
  }, 2000);
}

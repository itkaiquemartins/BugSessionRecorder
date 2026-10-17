/* eslint-disable @typescript-eslint/no-explicit-any */
// Dev-only stub of the chrome.* APIs the side panel uses, with rich fake data,
// so the UI can be designed/screenshotted in a normal browser tab. NOT bundled
// into the extension (only vite.config.preview.ts references this).
import type { SessionSummary } from "@/types/messages";
import type { TimelineEvent } from "@/types/timeline-event";
import { buildStoreDemo } from "./store-demo";
import type { DemoLang } from "./store-demo";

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
  http("r5", t(400), "GET", "/relatorios", 404, "Not Found", 95),
  http("r6", t(250), "PUT", "/clientes/42", 422, "Unprocessable Entity", 220),
  http("r7", t(150), "GET", "/dashboard/resumo", 200, "OK", 1840),
  http("r8", t(30), "GET", "/api/externo", 0, "network error", 5000),
  http("r9", t(380), "GET", "/legado", 301, "Moved Permanently", 52),
  http("c1", t(300), "POST", "/collect", 204, "No Content", 38),
  http("c2", t(200), "POST", "/collect", 204, "No Content", 41),
  http("c3", t(90), "POST", "/collect", 204, "No Content", 36),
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

let MOCK_ORIGIN = "https://qa.sellit.app.br";
let MOCK_TITLE = "Sellit";
let REPLAY_OK_BODY = '{"id":42,"saved":true,"message":"Cliente salvo com sucesso"}';
const MONITORED_KEY = "bsr_monitored_origins";

function readMonitoredOrigins(): string[] {
  const raw = localStorage.getItem(`chrome-mock:${MONITORED_KEY}`);
  return raw ? (JSON.parse(raw) as string[]) : [MOCK_ORIGIN];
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

// `?demo=en|pt` swaps the fake data for a generic fictional shop, used to produce Web Store screenshots.
const demoParam = new URLSearchParams(window.location.search).get("demo");
if (demoParam === "en" || demoParam === "pt") {
  const demo = buildStoreDemo(demoParam as DemoLang, now);
  MOCK_ORIGIN = demo.origin;
  MOCK_TITLE = demo.title;
  REPLAY_OK_BODY = demo.replayOk;
  FAKE_TIMELINE.splice(0, FAKE_TIMELINE.length, ...demo.timeline);
  for (const key of Object.keys(FAKE_DETAILS)) delete FAKE_DETAILS[key];
  Object.assign(FAKE_DETAILS, demo.details);
  FAKE_SUMMARY.eventCount = demo.timeline.length;
  FAKE_SUMMARY.requestCount = demo.timeline.filter((e) => e.type === "http").length;
  FAKE_SUMMARY.errorCount = demo.timeline.filter(
    (e) => e.type === "console-error" || (e.type === "http" && e.http?.status !== null && e.http !== undefined && (e.http.status === 0 || e.http.status >= 400)),
  ).length;
  FAKE_SUMMARY.startedAt = demo.startedAt;
}

const chromeMock = {
  runtime: {
    async sendMessage(message: any) {
      switch (message.kind) {
        case "get-session-summary":
        case "get-session-summary-for-tab":
          return { ...FAKE_SUMMARY, isMonitored: readMonitoredOrigins().includes(MOCK_ORIGIN) };
        case "get-timeline-for-tab":
          return FAKE_TIMELINE;
        case "get-request-auth-token":
          return ["r1", "r3", "r6"].includes(message.requestId) ? "fake-session-token" : null;
        case "replay-request": {
          await new Promise((resolve) => setTimeout(resolve, 600));
          const local = /localhost|127\.0\.0\.1/.test(message.targetOrigin);
          const detail = FAKE_DETAILS[message.requestId]?.request;
          const path = detail ? new URL(detail.url).pathname : "/";
          return local
            ? {
                ok: true, url: `${message.targetOrigin}${path}`, status: 200, statusText: "OK", headers: {},
                body: REPLAY_OK_BODY, durationMs: 87,
              }
            : { ok: true, url: `${message.targetOrigin}${path}`, status: 401, statusText: "Unauthorized", headers: {}, body: '{"error":"invalid_token"}', durationMs: 143 };
        }
        case "get-monitored-sites":
          return readMonitoredOrigins();
        case "set-monitored-sites":
          await chromeMock.storage.local.set({ [MONITORED_KEY]: message.origins });
          return;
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
      return [{ id: 1, url: `${MOCK_ORIGIN}/menu`, title: MOCK_TITLE }];
    },
    async get() {
      return { id: 1, url: `${MOCK_ORIGIN}/menu`, title: MOCK_TITLE };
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

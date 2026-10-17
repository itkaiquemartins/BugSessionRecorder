/* eslint-disable @typescript-eslint/no-explicit-any */
// Dev-only: generic demo data (a fictional shop) used to produce Chrome Web Store screenshots.
// Selected with `preview.html?demo=en` or `?demo=pt`. NOT bundled into the extension.
import type { TimelineEvent } from "@/types/timeline-event";

export type DemoLang = "en" | "pt";

const ORIGIN = "https://shop.example.com";

interface Copy {
  pageLoaded: string;
  clickOrders: string;
  routeOrders: string;
  clickCoupon: string;
  clickPlace: string;
  submitted: string;
  consoleError: string;
}

const COPY: Record<DemoLang, Copy> = {
  en: {
    pageLoaded: "Page loaded",
    clickOrders: 'Click "Orders"',
    routeOrders: "Navigated to /orders",
    clickCoupon: 'Click "Apply coupon"',
    clickPlace: 'Click "Place order"',
    submitted: 'Form submitted "checkout-form"',
    consoleError: "Console error: Uncaught TypeError: Cannot read properties of undefined (reading 'id')",
  },
  pt: {
    pageLoaded: "Página carregada",
    clickOrders: 'Clique "Pedidos"',
    routeOrders: "Navegação para /orders",
    clickCoupon: 'Clique "Aplicar cupom"',
    clickPlace: 'Clique "Finalizar pedido"',
    submitted: 'Envio de formulário "checkout-form"',
    consoleError: "Console erro: Uncaught TypeError: Cannot read properties of undefined (reading 'id')",
  },
};

export function buildStoreDemo(lang: DemoLang, now: number) {
  const c = COPY[lang];
  const t = (secondsAgo: number) => now - secondsAgo * 1000;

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
    http: { method, path, url: `${ORIGIN}${path}`, status, statusText, durationMs },
  });

  const ev = (id: string, ts: number, type: TimelineEvent["type"], summary: string): TimelineEvent => ({
    id,
    sessionId: "s",
    timestamp: ts,
    type,
    summary,
  });

  const timeline: TimelineEvent[] = [
    ev("e1", t(540), "navigation", c.pageLoaded),
    http("r1", t(538), "GET", "/api/session", 200, "OK", 118),
    ev("e2", t(480), "click", c.clickOrders),
    ev("e3", t(479), "route-change", c.routeOrders),
    http("r2", t(478), "GET", "/api/orders?status=open", 200, "OK", 312),
    http("c1", t(420), "POST", "/collect", 204, "No Content", 36),
    http("r3", t(300), "GET", "/api/orders/1042", 200, "OK", 188),
    http("r4", t(240), "GET", "/api/shipping/rates", 200, "OK", 1840),
    http("c2", t(200), "POST", "/collect", 204, "No Content", 41),
    ev("e4", t(150), "click", c.clickCoupon),
    http("r5", t(149), "POST", "/api/coupons/apply", 422, "Unprocessable Entity", 240),
    ev("e5", t(90), "click", c.clickPlace),
    ev("e6", t(89), "submit", c.submitted),
    http("r6", t(88), "POST", "/api/orders", 500, "Internal Server Error", 2103),
    ev("e7", t(87), "console-error", c.consoleError),
    http("r7", t(60), "GET", "/api/payments/status", 0, "network error", 5000),
    http("r8", t(2), "GET", "/api/notifications", null),
  ];

  const details: Record<string, any> = {
    r6: {
      request: {
        id: "r6", sessionId: "s", method: "POST", url: `${ORIGIN}/api/orders`,
        headers: { "content-type": "application/json", authorization: "[REDACTED]" },
        queryParams: {},
        body: '{"customer":{"name":"Jane Doe","email":"jane@example.com"},"items":[{"sku":"TSHIRT-M","qty":2}],"coupon":"SPRING10"}',
        timestamp: t(88),
      },
      response: {
        id: "resp6", requestId: "r6", sessionId: "s", status: 500, statusText: "Internal Server Error",
        headers: { "content-type": "application/json", "x-request-id": "9f3c2a1e" },
        body: '{"status":500,"error":"NullReferenceException","message":"Object reference not set to an instance of an object","path":"/api/orders","timestamp":"2026-10-16T22:41:07Z","traceId":"00-a1b2c3-01"}',
        durationMs: 2103, timestamp: t(86),
      },
    },
    r3: {
      request: {
        id: "r3", sessionId: "s", method: "GET", url: `${ORIGIN}/api/orders/1042`,
        headers: { accept: "application/json", authorization: "[REDACTED]" }, queryParams: {}, body: null, timestamp: t(300),
      },
      response: {
        id: "resp3", requestId: "r3", sessionId: "s", status: 200, statusText: "OK",
        headers: { "content-type": "application/json" },
        body: '{"id":1042,"status":"open","total":89.8,"items":2}',
        durationMs: 188, timestamp: t(299),
      },
    },
  };

  return {
    origin: ORIGIN,
    title: lang === "en" ? "Example Shop" : "Loja Exemplo",
    timeline,
    details,
    replayOk: '{"id":1043,"status":"created","total":89.8}',
    startedAt: t(540),
  };
}

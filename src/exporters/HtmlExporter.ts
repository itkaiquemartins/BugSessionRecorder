import type { Exporter, ExporterFile } from "./Exporter";
import type { ExportPackage } from "@/types/export-package";
import type { TimelineEvent } from "@/types/timeline-event";
import type { HttpRequestRecord, HttpResponseRecord } from "@/types/http";

function esc(value: unknown): string {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function formatClock(ts: number): string {
  return new Date(ts).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
}

function statusTone(status: number): string {
  if (status === 0 || status >= 500) return "danger";
  if (status >= 400) return "warning";
  if (status >= 300) return "blue";
  return "success";
}

function methodTone(method: string): string {
  if (method === "GET") return "blue";
  if (method === "POST") return "success";
  if (method === "PUT" || method === "PATCH") return "warning";
  if (method === "DELETE") return "danger";
  return "neutral";
}

const ICONS: Record<TimelineEvent["type"], string> = {
  navigation: "&#127760;",
  "route-change": "&#129517;",
  click: "&#128070;",
  submit: "&#128221;",
  http: "&#128257;",
  "console-error": "&#9940;",
  "console-warn": "&#9888;",
};

// ---- JSON pretty-print + syntax highlight (pre-rendered at export time, no client-side JS needed) ----

const JSON_TOKEN_RE = /("(?:\\.|[^"\\])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

function highlightJson(json: string): string {
  return esc(json).replace(JSON_TOKEN_RE, (match) => {
    let cls = "j-num";
    if (match.startsWith("&quot;")) cls = /:\s*$/.test(match) ? "j-key" : "j-str";
    else if (match === "true" || match === "false") cls = "j-bool";
    else if (match === "null") cls = "j-null";
    return `<span class="${cls}">${match}</span>`;
  });
}

function renderJsonBlock(value: unknown): string {
  if (value == null || value === "") {
    return `<p class="empty">— vazio</p>`;
  }
  let parsed: unknown = value;
  let isJson = true;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      isJson = false;
    }
  }
  if (!isJson) {
    return `<pre class="json-block"><code>${esc(String(value))}</code></pre>`;
  }
  const text = JSON.stringify(parsed, null, 2);
  return `<pre class="json-block"><code>${highlightJson(text)}</code></pre>`;
}

function renderKeyValues(data: Record<string, string> | undefined): string {
  const entries = Object.entries(data ?? {});
  if (entries.length === 0) return `<p class="empty">— nenhum</p>`;
  return `<dl class="kv">${entries.map(([k, v]) => `<div class="kv-row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
}

function renderDetailSection(title: string, bodyHtml: string): string {
  return `<div class="detail-section"><h3>${esc(title)}</h3>${bodyHtml}</div>`;
}

function renderHttpDetail(
  eventId: string,
  request: HttpRequestRecord | undefined,
  response: HttpResponseRecord | undefined,
): string {
  if (!request) {
    return `<li class="detail-row" id="detail-${esc(eventId)}"><div class="detail">Detalhes indisponíveis.</div></li>`;
  }
  const responseSection = response
    ? renderDetailSection("Response headers", renderKeyValues(response.headers)) +
      renderDetailSection("Response body", renderJsonBlock(response.body))
    : `<div class="detail-section"><h3>Response</h3><p class="empty">aguardando resposta…</p></div>`;

  return `
    <li class="detail-row" id="detail-${esc(eventId)}">
      <div class="detail">
        <p class="detail-url">${esc(request.url)}</p>
        ${renderDetailSection("Query params", renderKeyValues(request.queryParams))}
        ${renderDetailSection("Request headers", renderKeyValues(request.headers))}
        ${renderDetailSection("Request body", renderJsonBlock(request.body))}
        ${responseSection}
      </div>
    </li>`;
}

function renderHttpRow(event: TimelineEvent): string {
  const http = event.http!;
  const pending = http.status === null;
  const right = pending
    ? `<span class="pending">aguardando…</span>`
    : `${http.durationMs !== undefined ? `<span class="duration">${formatMs(http.durationMs)}</span>` : ""}<span class="pill pill-${statusTone(http.status as number)}">${esc(http.status)}</span>`;
  return `
    <div class="event-content http-row">
      <span class="chip chip-${methodTone(http.method)}">${esc(http.method)}</span>
      <span class="path">${esc(http.path)}</span>
      ${right}
    </div>`;
}

function renderEvent(
  event: TimelineEvent,
  requestsById: Map<string, HttpRequestRecord>,
  responsesByRequestId: Map<string, HttpResponseRecord>,
): string {
  const tone =
    event.type === "http" && event.http
      ? event.http.status === null
        ? "blue"
        : statusTone(event.http.status)
      : event.type === "console-error"
        ? "danger"
        : event.type === "console-warn"
          ? "warning"
          : event.type === "navigation" || event.type === "route-change"
            ? "blue"
            : "neutral";

  const content =
    event.type === "http" && event.http
      ? renderHttpRow(event)
      : `<div class="event-content"><p class="summary">${esc(event.summary)}</p></div>`;

  const expandable = event.type === "http" && !!event.requestId;
  const targetId = `detail-${esc(event.id)}`;

  const row = `
    <li class="event${expandable ? " expandable" : ""}"${expandable ? ` data-target="${targetId}" onclick="bsrToggle(this)"` : ""}>
      <span class="badge badge-${tone}">${ICONS[event.type] ?? "&#8226;"}</span>
      <div class="event-body">
        ${content}
        <span class="time">${formatClock(event.timestamp)}</span>
      </div>
      ${expandable ? `<span class="chevron">&#9656;</span>` : ""}
    </li>`;

  if (!expandable) return row;

  const detail = renderHttpDetail(event.id, requestsById.get(event.requestId!), responsesByRequestId.get(event.requestId!));
  return row + detail;
}

export const HtmlExporter: Exporter = {
  id: "html",
  label: "HTML",
  build(pkg: ExportPackage): ExporterFile[] {
    const { session, report, timeline, console: consoleEntries, requests, responses } = pkg;
    const ordered = [...timeline].sort((a, b) => a.timestamp - b.timestamp);
    const requestsById = new Map(requests.map((r) => [r.id, r]));
    const responsesByRequestId = new Map(responses.map((r) => [r.requestId, r]));

    const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>Bug Session — ${esc(session.url)}</title>
<style>
  :root {
    --bg: #0c0f16; --card: #12161f; --border: #232838; --border-strong: #303748;
    --fg: #e5e9f0; --muted: #8b93a7; --primary: #4d8dfa;
    --success: #34c77b; --warning: #f0ad4e; --danger: #f26464;
  }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 32px 16px; background: var(--bg); color: var(--fg); font-family: -apple-system, "Segoe UI", Inter, sans-serif; }
  .container { max-width: 720px; margin: 0 auto; }
  h1 { font-size: 15px; margin: 0 0 4px; }
  .subtitle { color: var(--muted); font-size: 12px; margin: 0 0 20px; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 16px; margin-bottom: 16px; }
  .session-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px 20px; font-size: 12px; }
  .session-grid dt { color: var(--muted); }
  .session-grid dd { margin: 0; font-family: ui-monospace, Menlo, monospace; word-break: break-all; }
  .totals { display: flex; gap: 12px; margin-bottom: 16px; }
  .stat { flex: 1; background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 12px; text-align: center; }
  .stat .n { font-size: 20px; font-weight: 700; }
  .stat .l { font-size: 11px; color: var(--muted); }
  .stat.danger .n { color: var(--danger); }
  ul.timeline { list-style: none; margin: 0; padding: 0; }
  li.event { display: flex; align-items: center; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border); }
  li.event:last-child { border-bottom: none; }
  li.event.expandable { cursor: pointer; }
  li.event.expandable:hover { background: rgba(255,255,255,.025); margin: 0 -8px; padding: 10px 8px; border-radius: 8px; }
  .badge { flex-shrink: 0; width: 26px; height: 26px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; }
  .badge-blue { background: rgba(77,141,250,.15); }
  .badge-neutral { background: rgba(139,147,167,.15); }
  .badge-success { background: rgba(52,199,123,.15); }
  .badge-warning { background: rgba(240,173,78,.15); }
  .badge-danger { background: rgba(242,100,100,.15); }
  .event-body { flex: 1; min-width: 0; }
  .event-content { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .summary { margin: 0; font-size: 13px; }
  .path { font-family: ui-monospace, Menlo, monospace; font-size: 13px; }
  .chip, .pill { font-family: ui-monospace, Menlo, monospace; font-weight: 700; border-radius: 4px; padding: 1px 6px; font-size: 10px; }
  .pill { padding: 3px 8px; border-radius: 6px; font-size: 12px; margin-left: auto; }
  .chip-blue, .pill-blue { background: rgba(77,141,250,.15); color: var(--primary); }
  .chip-neutral, .pill-neutral { background: rgba(139,147,167,.15); color: var(--muted); }
  .chip-success, .pill-success { background: rgba(52,199,123,.15); color: var(--success); }
  .chip-warning, .pill-warning { background: rgba(240,173,78,.2); color: var(--warning); }
  .chip-danger, .pill-danger { background: rgba(242,100,100,.2); color: var(--danger); }
  .duration { font-family: ui-monospace, monospace; font-size: 10px; color: var(--muted); margin-left: auto; }
  .pending { font-size: 11px; color: var(--muted); margin-left: auto; }
  .time { display: block; margin-top: 2px; font-family: ui-monospace, monospace; font-size: 10px; color: var(--muted); }
  h2 { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); margin: 0 0 10px; }
  .chevron { flex-shrink: 0; color: var(--muted); font-size: 10px; transition: transform .15s ease; }
  li.event.open .chevron { transform: rotate(90deg); }
  .detail-row { display: none; list-style: none; border-bottom: 1px solid var(--border); }
  .detail-row.open { display: block; }
  .detail { margin: 0 0 12px 38px; padding: 12px; background: var(--bg); border: 1px solid var(--border); border-radius: 8px; display: flex; flex-direction: column; gap: 10px; }
  .detail-url { margin: 0; font-family: ui-monospace, Menlo, monospace; font-size: 12px; word-break: break-all; color: var(--fg); }
  .detail-section h3 { margin: 0 0 6px; font-size: 10px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
  .kv { margin: 0; border: 1px solid var(--border); border-radius: 6px; overflow: hidden; }
  .kv-row { display: flex; gap: 10px; padding: 5px 8px; font-size: 11px; }
  .kv-row:not(:last-child) { border-bottom: 1px solid var(--border); }
  .kv-row dt { flex: 0 0 40%; color: var(--muted); font-family: ui-monospace, Menlo, monospace; }
  .kv-row dd { margin: 0; flex: 1; min-width: 0; word-break: break-all; font-family: ui-monospace, Menlo, monospace; }
  .empty { margin: 0; font-size: 11px; color: var(--muted); }
  .json-block { margin: 0; max-height: 240px; overflow: auto; background: var(--bg); border: 1px solid var(--border); border-radius: 6px; padding: 8px; font-family: ui-monospace, Menlo, monospace; font-size: 11px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
  .j-key { color: var(--primary); }
  .j-str { color: var(--success); }
  .j-num { color: var(--warning); }
  .j-bool { color: var(--danger); }
  .j-null { color: var(--muted); }
</style>
</head>
<body>
<div class="container">
  <h1>Bug Session Recorder</h1>
  <p class="subtitle">Exportado em ${esc(new Date(report.generatedAt).toLocaleString("pt-BR"))}</p>

  <div class="card">
    <dl class="session-grid">
      <dt>URL</dt><dd>${esc(session.url)}</dd>
      <dt>Título</dt><dd>${esc(session.title)}</dd>
      <dt>Navegador</dt><dd>${esc(session.browser)} ${esc(session.browserVersion)}</dd>
      <dt>Sistema</dt><dd>${esc(session.os)}</dd>
      <dt>Resolução</dt><dd>${esc(session.resolution)}</dd>
      <dt>Duração</dt><dd>${formatMs(report.totals.durationMs)}</dd>
    </dl>
  </div>

  <div class="totals">
    <div class="stat"><div class="n">${report.totals.events}</div><div class="l">eventos</div></div>
    <div class="stat"><div class="n">${report.totals.requests}</div><div class="l">requests</div></div>
    <div class="stat${report.totals.errors > 0 ? " danger" : ""}"><div class="n">${report.totals.errors}</div><div class="l">erros</div></div>
  </div>

  <div class="card">
    <h2>Timeline <span style="font-weight:400">(clique numa requisição para ver os detalhes)</span></h2>
    <ul class="timeline">
      ${ordered.map((e) => renderEvent(e, requestsById, responsesByRequestId)).join("\n")}
    </ul>
  </div>

  ${
    consoleEntries.length > 0
      ? `<div class="card"><h2>Console</h2><ul class="timeline">${consoleEntries
          .map(
            (c) =>
              `<li class="event"><span class="badge badge-${c.level === "error" ? "danger" : "warning"}">${c.level === "error" ? "&#9940;" : "&#9888;"}</span><div class="event-body"><p class="summary">${esc(c.message)}</p><span class="time">${formatClock(c.timestamp)}</span></div></li>`,
          )
          .join("\n")}</ul></div>`
      : ""
  }
</div>
<script>
  function bsrToggle(row) {
    var detail = document.getElementById(row.getAttribute('data-target'));
    if (!detail) return;
    row.classList.toggle('open');
    detail.classList.toggle('open');
  }
</script>
</body>
</html>`;

    return [{ path: "bug-session.html", contents: html }];
  },
};

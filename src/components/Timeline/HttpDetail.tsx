import { useEffect, useState } from "react";
import type { ExtensionMessage, HttpDetail as HttpDetailData, ReplayResult } from "@/types/messages";
import { JsonBlock } from "@/components/JsonBlock";
import { CopyButton } from "@/components/CopyButton";
import { Skeleton } from "@/components/Skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon, ShareIcon, CheckIcon, ChevronRightIcon, ClockIcon } from "@/components/icons";
import { cn, formatClock } from "@/lib/utils";
import { t } from "@/lib/i18n";

type Tone = "blue" | "neutral" | "success" | "warning" | "danger";

const CHIP_TONE: Record<Tone, string> = {
  blue: "bg-primary/12 text-primary",
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success/14 text-success",
  warning: "bg-warning/14 text-warning",
  danger: "bg-danger/14 text-danger",
};

function methodTone(method: string): Tone {
  if (method === "GET") return "blue";
  if (method === "POST") return "success";
  if (method === "PUT" || method === "PATCH") return "warning";
  if (method === "DELETE") return "danger";
  return "neutral";
}

function statusTone(status: number): Tone {
  if (status === 0 || status >= 500) return "danger";
  if (status >= 400) return "warning";
  if (status >= 300) return "blue";
  return "success";
}

function Chip({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={cn("shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none text-mono", CHIP_TONE[tone])}>
      {children}
    </span>
  );
}

const STATUS_PILL: Record<Tone, string> = {
  blue: "bg-primary/15 text-primary ring-1 ring-inset ring-primary/30",
  neutral: "bg-muted text-foreground ring-1 ring-inset ring-border-strong",
  success: "bg-success/15 text-success ring-1 ring-inset ring-success/30",
  warning: "bg-warning/20 text-warning ring-1 ring-inset ring-warning/40",
  danger: "bg-danger/20 text-danger ring-1 ring-inset ring-danger/45",
};

function StatusPill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={cn("shrink-0 rounded-md px-2 py-1 text-[12px] font-bold leading-none tabular-nums text-mono", STATUS_PILL[tone])}>
      {children}
    </span>
  );
}

function Section({
  title,
  meta,
  children,
  collapsible,
  defaultCollapsed,
}: {
  title: string;
  meta?: string;
  children: React.ReactNode;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
}) {
  const [collapsed, setCollapsed] = useState(!!collapsible && !!defaultCollapsed);
  const expanded = !collapsible || !collapsed;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        {collapsible ? (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronRightIcon className={cn("h-3 w-3 transition-transform", expanded && "rotate-90")} />
            {title}
          </button>
        ) : (
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
        )}
        {meta && <span className="text-mono text-[10px] text-muted-foreground/60">{meta}</span>}
      </div>
      {expanded && children}
    </section>
  );
}

function isBodyEmpty(value: unknown): boolean {
  return value == null || value === "";
}

function isRecordEmpty(data: Record<string, string> | undefined): boolean {
  return !data || Object.keys(data).length === 0;
}

function KeyValues({ data }: { data: Record<string, string> }) {
  const entries = Object.entries(data);
  if (entries.length === 0) {
    return <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">{t.httpDetail.none}</p>;
  }
  return (
    <dl className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-background/60">
      {entries.map(([key, value]) => (
        <div key={key} className="flex gap-3 px-3 py-1.5">
          <dt className="w-2/5 shrink-0 truncate text-mono text-[11px] text-muted-foreground">{key}</dt>
          <dd className="min-w-0 flex-1 break-words text-mono text-[11px] text-foreground/90">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function fetchDetail(requestId: string): Promise<HttpDetailData> {
  return chrome.runtime.sendMessage({ kind: "get-http-detail", requestId } satisfies ExtensionMessage) as Promise<HttpDetailData>;
}

async function fetchLastReplayOrigin(): Promise<string | null> {
  return chrome.runtime.sendMessage({ kind: "get-replay-last-origin" } satisfies ExtensionMessage) as Promise<string | null>;
}

async function sendReplay(requestId: string, targetOrigin: string, overrideToken?: string): Promise<ReplayResult> {
  return chrome.runtime.sendMessage({ kind: "replay-request", requestId, targetOrigin, overrideToken } satisfies ExtensionMessage) as Promise<ReplayResult>;
}

async function fetchSiteToken(requestId: string): Promise<string | null> {
  return chrome.runtime.sendMessage({ kind: "get-request-auth-token", requestId } satisfies ExtensionMessage) as Promise<string | null>;
}

export function HttpDetail({ requestId, onBack }: { requestId: string; onBack: () => void }) {
  const [detail, setDetail] = useState<HttpDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportState, setExportState] = useState<"idle" | "exporting" | "done">("idle");
  const [replayOrigin, setReplayOrigin] = useState("");
  const [replayState, setReplayState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [replayResult, setReplayResult] = useState<ReplayResult | null>(null);
  const [siteToken, setSiteToken] = useState<string | null>(null);
  const [useSiteToken, setUseSiteToken] = useState(false);

  useEffect(() => {
    void fetchLastReplayOrigin().then((origin) => {
      if (origin) setReplayOrigin(origin);
    });
  }, []);

  useEffect(() => {
    setSiteToken(null);
    setUseSiteToken(false);
    void fetchSiteToken(requestId).then(setSiteToken);
  }, [requestId]);

  // Not cleared on unmount: switching to the Settings tab unmounts this view too (sibling
  // tabs fully unmount each other), which would wipe the flag right before Settings reads it.
  useEffect(() => {
    void chrome.runtime.sendMessage({ kind: "set-site-token-active", active: useSiteToken } satisfies ExtensionMessage);
  }, [useSiteToken]);

  const runReplay = async () => {
    const target = replayOrigin.trim();
    if (!target) return;
    setReplayState("sending");
    setReplayResult(null);
    const result = await sendReplay(requestId, target, useSiteToken && siteToken ? siteToken : undefined);
    setReplayResult(result);
    setReplayState(result.ok ? "done" : "error");
  };

  const exportRequest = async () => {
    setExportState("exporting");
    try {
      await chrome.runtime.sendMessage({ kind: "export-request", requestId } satisfies ExtensionMessage);
      setExportState("done");
      setTimeout(() => setExportState("idle"), 2000);
    } catch {
      setExportState("idle");
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    // Poll briefly so a still-pending response fills in without leaving the view.
    const load = async () => {
      const data = await fetchDetail(requestId);
      if (cancelled) return;
      setDetail(data);
      setLoading(false);
    };
    void load();
    const id = setInterval(load, 1200);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [requestId]);

  const request = detail?.request ?? null;
  const response = detail?.response ?? null;

  return (
    <div className="flex flex-col gap-4 p-4 animate-fade-in">
      <button
        onClick={onBack}
        className="flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        {t.httpDetail.back}
      </button>

      {loading && !detail ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : !request ? (
        <p className="text-sm text-muted-foreground">{t.httpDetail.detailsUnavailable}</p>
      ) : (
        <>
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-card/60 p-3.5">
            <div className="flex items-center gap-2">
              <Chip tone={methodTone(request.method)}>{request.method}</Chip>
              {response ? (
                <StatusPill tone={statusTone(response.status)}>
                  {response.status || "ERR"} {response.statusText}
                </StatusPill>
              ) : (
                <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="h-3 w-3 animate-spin rounded-full border border-muted-foreground/30 border-t-primary" />
                  {t.httpDetail.waitingResponse}
                </span>
              )}
              <span className="ml-auto flex items-center gap-1.5 text-muted-foreground/60">
                <span className="flex items-center gap-1">
                  <ClockIcon className="h-3 w-3" />
                  <span className="text-mono text-[10px]">{formatClock(request.timestamp)}</span>
                </span>
                {response?.durationMs !== undefined && (
                  <>
                    <span className="text-muted-foreground/30">•</span>
                    <span className="text-mono text-[11px] text-muted-foreground/70">
                      {response.durationMs >= 1000 ? `${(response.durationMs / 1000).toFixed(1)}s` : `${Math.round(response.durationMs)}ms`}
                    </span>
                  </>
                )}
              </span>
            </div>
            <div className="flex items-start gap-1.5">
              <p className="min-w-0 flex-1 break-all text-mono text-[12px] leading-relaxed text-foreground/90">{request.url}</p>
              <CopyButton text={request.url} label={t.httpDetail.copyUrl} />
            </div>
            <Button size="sm" onClick={exportRequest}
              disabled={exportState === "exporting"}
              className="mt-1"
            >
              {exportState === "done" ? (
                <>
                  <CheckIcon className="h-3.5 w-3.5" />
                  {t.httpDetail.jsonDownloaded}
                </>
              ) : (
                <>
                  <ShareIcon className="h-3.5 w-3.5" />
                  {exportState === "exporting" ? t.httpDetail.exporting : t.httpDetail.shareRequest}
                </>
              )}
            </Button>
          </div>

          <Section
            title={t.httpDetail.queryParams}
            meta={isRecordEmpty(request.queryParams) ? t.httpDetail.none : undefined}
            collapsible
            defaultCollapsed={isRecordEmpty(request.queryParams)}
          >
            <KeyValues data={request.queryParams} />
          </Section>

          <Section
            title={t.httpDetail.requestHeaders}
            meta={isRecordEmpty(request.headers) ? t.httpDetail.none : undefined}
            collapsible
            defaultCollapsed
          >
            <KeyValues data={request.headers} />
          </Section>
          <Section
            title={t.httpDetail.requestBody}
            meta={isBodyEmpty(request.body) ? t.jsonBlock.empty : undefined}
            collapsible
            defaultCollapsed={isBodyEmpty(request.body)}
          >
            <JsonBlock value={request.body} />
          </Section>

          <Section
            title={t.httpDetail.responseHeaders}
            meta={response ? (isRecordEmpty(response.headers) ? t.httpDetail.none : undefined) : t.httpDetail.pending}
            collapsible
            defaultCollapsed
          >
            {response ? <KeyValues data={response.headers} /> : (
              <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">{t.httpDetail.waitingResponseBody}</p>
            )}
          </Section>
          <Section
            title={t.httpDetail.responseBody}
            meta={response && isBodyEmpty(response.body) ? t.jsonBlock.empty : undefined}
            collapsible
            defaultCollapsed={!response || isBodyEmpty(response.body)}
          >
            {response ? (
              <JsonBlock value={response.body} />
            ) : (
              <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">{t.httpDetail.waitingResponseBody}</p>
            )}
          </Section>

          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card/30 p-3.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{t.httpDetail.developersTitle}</span>
            <div className="flex flex-col gap-2">
              <span className="text-[13px] font-medium text-foreground">{t.httpDetail.replayTitle}</span>
              <p className="text-xs leading-relaxed text-muted-foreground">{t.httpDetail.replayDescription}</p>
              <div className="flex flex-col gap-2 rounded-lg border border-border bg-background/60 p-3">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={replayOrigin}
                    onChange={(e) => setReplayOrigin(e.target.value)}
                    placeholder={t.httpDetail.replayOriginPlaceholder}
                    className="min-w-0 flex-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-mono text-[12px] text-foreground outline-none focus:border-primary/50"
                  />
                  <Button size="sm" onClick={runReplay} disabled={replayState === "sending" || !replayOrigin.trim()} className="shrink-0">
                    {replayState === "sending" ? t.httpDetail.replaySending : t.httpDetail.replaySend}
                  </Button>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground/70">{t.httpDetail.replayPathHint}</p>
                {(request.headers.Authorization === "[REDACTED]" || request.headers.authorization === "[REDACTED]") && (
                  <div className="flex flex-col gap-1">
                    <label className="flex items-center gap-2 text-[11px] leading-relaxed text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={useSiteToken}
                        disabled={!siteToken}
                        onChange={(e) => setUseSiteToken(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-border accent-primary disabled:opacity-40"
                      />
                      {t.httpDetail.replayUseSiteToken}
                    </label>
                    <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                      {siteToken ? t.httpDetail.replayUseSiteTokenHint : t.httpDetail.replayMissingTokenHint}
                    </p>
                  </div>
                )}
                {replayResult && (
                  <div className="flex flex-col gap-2">
                    {replayResult.url && <p className="break-all text-mono text-[11px] text-muted-foreground/80">{replayResult.url}</p>}
                    {replayResult.ok ? (
                      <>
                        <div className="flex items-center gap-2">
                          <StatusPill tone={statusTone(replayResult.status ?? 0)}>
                            {replayResult.status || "ERR"} {replayResult.statusText}
                          </StatusPill>
                          {replayResult.durationMs !== undefined && (
                            <span className="text-mono text-[11px] text-muted-foreground/70">
                              {replayResult.durationMs >= 1000 ? `${(replayResult.durationMs / 1000).toFixed(1)}s` : `${Math.round(replayResult.durationMs)}ms`}
                            </span>
                          )}
                        </div>
                        <JsonBlock value={replayResult.body} />
                      </>
                    ) : (
                      <p className="text-xs text-danger">
                        {t.httpDetail.replayError}
                        {replayResult.error ? `: ${replayResult.error}` : ""}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

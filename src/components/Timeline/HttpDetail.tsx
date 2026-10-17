import { useEffect, useState } from "react";
import type { ExtensionMessage, HttpDetail as HttpDetailData } from "@/types/messages";
import { ReplayOutcomeCard, ReplayPanel } from "@/components/Timeline/ReplayPanel";
import { useReplay } from "@/hooks/useReplay";
import { JsonBlock } from "@/components/JsonBlock";
import { CopyButton } from "@/components/CopyButton";
import { Skeleton } from "@/components/Skeleton";
import { Button } from "@/components/ui/button";
import { useHiddenRequests } from "@/hooks/useHiddenRequests";
import { ArrowLeftIcon, DownloadIcon, CheckIcon, ClockIcon, EyeOffIcon } from "@/components/icons";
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

interface DataTab {
  key: string;
  label: string;
  /** Number of items inside (headers, params) — shown next to the label. */
  count?: number;
  /** Nothing to show: the tab stays reachable but dimmed, and never becomes the default. */
  empty: boolean;
  content: React.ReactNode;
}

/** One card per side of the exchange (request / response), with its body, headers and query as tabs. */
function DataCard({ title, tabs }: { title: string; tabs: DataTab[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  // Until the user picks a tab, follow the first one with content, so a response that arrives later takes over from "Headers".
  const defaultKey = (tabs.find((tab) => !tab.empty) ?? tabs[0]).key;
  const current = tabs.find((tab) => tab.key === (picked ?? defaultKey)) ?? tabs[0];

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card/40">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3.5 py-2.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
        <div role="tablist" aria-label={title} className="flex gap-0.5 rounded-lg border border-border bg-background/50 p-0.5">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={tab.key === current.key}
              onClick={() => setPicked(tab.key)}
              className={cn(
                "flex items-center gap-1 rounded-md px-2.5 py-1 text-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                tab.key === current.key
                  ? "bg-primary/15 text-primary shadow-sm"
                  : cn("hover:bg-muted hover:text-foreground", tab.empty ? "text-muted-foreground/50" : "text-muted-foreground"),
              )}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && <span className="tabular-nums opacity-70">{tab.count}</span>}
            </button>
          ))}
        </div>
      </div>
      <div className="border-t border-border px-3 py-3">{current.content}</div>
    </section>
  );
}

function Waiting() {
  return <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">{t.httpDetail.waitingResponseBody}</p>;
}

function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
}

/** Splits a captured URL into host and path+query; relative URLs (captured as-is from fetch("/api/x")) have no host. */
function splitUrl(url: string): { host: string | null; path: string } {
  try {
    const parsed = new URL(url);
    return { host: parsed.host, path: `${parsed.pathname}${parsed.search}` };
  } catch {
    return { host: null, path: url };
  }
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

export function HttpDetail({ requestId, onBack }: { requestId: string; onBack: () => void }) {
  const [detail, setDetail] = useState<HttpDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exportState, setExportState] = useState<"idle" | "exporting" | "done">("idle");
  const { addRule: hideRoute } = useHiddenRequests();
  const replay = useReplay(requestId);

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
  const isFailed = response !== null && (response.status === 0 || response.status >= 400);
  const target = request ? splitUrl(request.url) : { host: null, path: "" };
  const hidePath = target.path.replace(/[?#].*$/, "");
  // Authorization is stored redacted; seeing the marker means a real token existed and can be reused for a replay.
  const hasRedactedAuth = request?.headers.Authorization === "[REDACTED]" || request?.headers.authorization === "[REDACTED]";

  const hideThisRoute = async () => {
    if (await hideRoute(hidePath)) onBack();
  };

  return (
    <div className="flex flex-col gap-3 p-4 animate-fade-in">
      <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-1 border-b border-border bg-background/85 px-4 py-2.5 backdrop-blur">
        <button
          onClick={onBack}
          className="flex w-fit items-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          {t.httpDetail.back}
        </button>
      </div>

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
          <div
            className={cn(
              "flex flex-col gap-3 rounded-xl border p-3.5",
              isFailed ? "border-danger/30 bg-danger/[0.05]" : "border-border bg-card/60",
            )}
          >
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
              {response?.durationMs !== undefined && (
                <span className="ml-auto text-mono text-[12px] font-medium tabular-nums text-foreground/80">{formatMs(response.durationMs)}</span>
              )}
            </div>

            <div className="flex items-start gap-1.5">
              <div className="min-w-0 flex-1">
                <p className="break-all text-mono text-[13px] font-medium leading-snug text-foreground">{target.path}</p>
                <p className="mt-1 flex items-center gap-1.5 text-mono text-[11px] text-muted-foreground/70">
                  {target.host && <span className="truncate">{target.host}</span>}
                  {target.host && <span className="text-muted-foreground/30">•</span>}
                  <span className="flex shrink-0 items-center gap-1 tabular-nums">
                    <ClockIcon className="h-3 w-3" />
                    {formatClock(request.timestamp)}
                  </span>
                </p>
              </div>
              <CopyButton text={request.url} label={t.httpDetail.copyUrl} />
            </div>

            <ReplayPanel
              environments={replay.environments}
              running={replay.running}
              token={
                hasRedactedAuth
                  ? { available: replay.siteToken !== null, enabled: replay.useSiteToken, onChange: replay.setUseSiteToken }
                  : undefined
              }
              onRun={(origin) => void replay.run(origin)}
              onAdd={replay.addAndRun}
              onRemove={(origin) => void replay.remove(origin)}
            />

            <Button onClick={exportRequest} disabled={exportState === "exporting"} className="w-full rounded-full shadow-lg shadow-primary/20">
              {exportState === "done" ? (
                <>
                  <CheckIcon className="h-4 w-4" />
                  {t.httpDetail.jsonDownloaded}
                </>
              ) : (
                <>
                  <DownloadIcon className="h-4 w-4" />
                  {exportState === "exporting" ? t.httpDetail.exporting : t.httpDetail.shareRequest}
                </>
              )}
            </Button>
            <Button size="sm" variant="ghost" onClick={hideThisRoute} className="-mt-1 text-muted-foreground hover:text-foreground">
              <EyeOffIcon className="h-3.5 w-3.5" />
              {t.hidden.hideAction}
              <span className="text-mono text-[11px] text-muted-foreground/60">{hidePath}</span>
            </Button>
          </div>

          <ReplayOutcomeCard
            outcome={replay.outcome}
            running={replay.running}
            originalStatus={response ? response.status : null}
            onClose={replay.dismissOutcome}
          />

          <DataCard
            title={t.httpDetail.request}
            tabs={[
              {
                key: "body",
                label: t.httpDetail.tabBody,
                empty: isBodyEmpty(request.body),
                content: <JsonBlock value={request.body} />,
              },
              {
                key: "headers",
                label: t.httpDetail.tabHeaders,
                count: Object.keys(request.headers ?? {}).length,
                empty: isRecordEmpty(request.headers),
                content: <KeyValues data={request.headers} />,
              },
              ...(isRecordEmpty(request.queryParams)
                ? []
                : [
                    {
                      key: "query",
                      label: t.httpDetail.tabQuery,
                      count: Object.keys(request.queryParams).length,
                      empty: false,
                      content: <KeyValues data={request.queryParams} />,
                    },
                  ]),
            ]}
          />

          <DataCard
            title={t.httpDetail.response}
            tabs={[
              {
                key: "body",
                label: t.httpDetail.tabBody,
                empty: !response || isBodyEmpty(response.body),
                content: response ? <JsonBlock value={response.body} /> : <Waiting />,
              },
              {
                key: "headers",
                label: t.httpDetail.tabHeaders,
                count: Object.keys(response?.headers ?? {}).length,
                empty: !response || isRecordEmpty(response.headers),
                content: response ? <KeyValues data={response.headers} /> : <Waiting />,
              },
            ]}
          />
        </>
      )}
    </div>
  );
}

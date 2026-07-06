import { useEffect, useState } from "react";
import type { ExtensionMessage, HttpDetail as HttpDetailData } from "@/types/messages";
import { JsonBlock } from "@/components/JsonBlock";
import { Skeleton } from "@/components/Skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon, ShareIcon, CheckIcon } from "@/components/icons";
import { cn, formatClock } from "@/lib/utils";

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

function Section({ title, meta, children }: { title: string; meta?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</h3>
        {meta && <span className="text-mono text-[10px] text-muted-foreground/60">{meta}</span>}
      </div>
      {children}
    </section>
  );
}

function KeyValues({ data }: { data: Record<string, string> }) {
  const entries = Object.entries(data);
  if (entries.length === 0) {
    return <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">— nenhum</p>;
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
  const isError = response !== null && (response.status === 0 || response.status >= 400);

  return (
    <div className="flex flex-col gap-4 p-4 animate-fade-in">
      <button
        onClick={onBack}
        className="flex w-fit items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeftIcon className="h-4 w-4" />
        Voltar para a timeline
      </button>

      {loading && !detail ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : !request ? (
        <p className="text-sm text-muted-foreground">Detalhes não disponíveis para esta requisição.</p>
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
                  aguardando resposta
                </span>
              )}
              {response?.durationMs !== undefined && (
                <span className="ml-auto text-mono text-[11px] text-muted-foreground/70">
                  {response.durationMs >= 1000 ? `${(response.durationMs / 1000).toFixed(1)}s` : `${Math.round(response.durationMs)}ms`}
                </span>
              )}
            </div>
            <p className="break-all text-mono text-[12px] leading-relaxed text-foreground/90">{request.url}</p>
            <p className="text-mono text-[10px] text-muted-foreground/60">{formatClock(request.timestamp)}</p>
            <Button
              size="sm"
              variant={isError ? "default" : "outline"}
              onClick={exportRequest}
              disabled={exportState === "exporting"}
              className="mt-1"
            >
              {exportState === "done" ? (
                <>
                  <CheckIcon className="h-3.5 w-3.5" />
                  JSON baixado
                </>
              ) : (
                <>
                  <ShareIcon className="h-3.5 w-3.5" />
                  {exportState === "exporting" ? "Exportando..." : "Compartilhar requisição (JSON)"}
                </>
              )}
            </Button>
          </div>

          <Section title="Query params">
            <KeyValues data={request.queryParams} />
          </Section>

          <Section title="Request">
            <KeyValues data={request.headers} />
          </Section>
          <Section title="Request body">
            <JsonBlock value={request.body} />
          </Section>

          <Section title="Response" meta={response ? undefined : "pendente"}>
            {response ? <KeyValues data={response.headers} /> : (
              <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">Aguardando resposta…</p>
            )}
          </Section>
          <Section title="Response body">
            {response ? (
              <JsonBlock value={response.body} />
            ) : (
              <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">Aguardando resposta…</p>
            )}
          </Section>
        </>
      )}
    </div>
  );
}

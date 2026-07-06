import { useEffect, useMemo, useState } from "react";
import type { ComponentType, SVGProps } from "react";
import { useSession } from "@/hooks/useSession";
import { useStickToBottom } from "@/hooks/useStickToBottom";
import { TimelineList } from "@/components/Timeline/TimelineList";
import { HttpDetail } from "@/components/Timeline/HttpDetail";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { SessionViewSkeleton } from "@/components/Skeleton";
import { formatDuration, cn } from "@/lib/utils";
import type { TimelineEvent } from "@/types/timeline-event";
import {
  ActivityIcon,
  SwapIcon,
  AlertOctagonIcon,
  ClockIcon,
  ShareIcon,
  RefreshIcon,
  BugOctIcon,
  SearchIcon,
  XIcon,
  TrashIcon,
} from "@/components/icons";

function isErrorEvent(event: TimelineEvent): boolean {
  if (event.type === "console-error") return true;
  if (event.type === "http" && event.http) {
    const { status } = event.http;
    return status !== null && (status === 0 || status >= 400);
  }
  return false;
}

/** Matches free-text search against the visible parts of an event (route, method, message). */
function matchesQuery(event: TimelineEvent, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  if (event.summary.toLowerCase().includes(needle)) return true;
  if (event.http) {
    const { method, path, url } = event.http;
    if (method.toLowerCase().includes(needle) || path.toLowerCase().includes(needle) || url.toLowerCase().includes(needle)) {
      return true;
    }
  }
  return false;
}

function useElapsed(startedAt: number | null): string {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  if (!startedAt) return "00m 00s";
  return formatDuration(Date.now() - startedAt);
}

function StatCard({
  icon: Icon,
  value,
  label,
  accent,
  active,
  onClick,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  value: number;
  label: string;
  accent?: boolean;
  active?: boolean;
  onClick?: () => void;
}) {
  const clickable = !!onClick && value > 0;
  const Wrapper = clickable ? "button" : "div";

  return (
    <Wrapper
      type={clickable ? "button" : undefined}
      onClick={clickable ? onClick : undefined}
      className={cn(
        "flex flex-col gap-1.5 rounded-xl border p-3 text-left transition-colors",
        active ? "border-danger/50 bg-danger/[0.08]" : "border-border bg-card/60",
        clickable && !active && "hover:border-border-strong hover:bg-card/80",
        clickable && "cursor-pointer",
      )}
    >
      <div className="flex items-center justify-between">
        <Icon className={cn("h-4 w-4", accent && value > 0 ? "text-danger" : "text-muted-foreground")} />
        {active && <span className="h-1.5 w-1.5 rounded-full bg-danger" />}
      </div>
      <div>
        <div className={cn("text-xl font-semibold leading-none tabular-nums", accent && value > 0 ? "text-danger" : "text-foreground")}>
          {value}
        </div>
        <div className="mt-1 text-[11px] text-muted-foreground">{label}</div>
      </div>
    </Wrapper>
  );
}

export function SessionView() {
  const { tab, summary, timeline, loading, exporting, exportSession, clearSession } = useSession();
  const elapsed = useElapsed(summary?.startedAt ?? null);
  const [detailRequestId, setDetailRequestId] = useState<string | null>(null);
  const [showErrorsOnly, setShowErrorsOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmingClear, setConfirmingClear] = useState(false);

  // Requires a second click within 3s to confirm — cheap guard against an accidental
  // click wiping the captured session, without a jarring native confirm() dialog.
  const handleClearClick = () => {
    if (!confirmingClear) {
      setConfirmingClear(true);
      setTimeout(() => setConfirmingClear(false), 3000);
      return;
    }
    setConfirmingClear(false);
    void clearSession();
  };

  const visibleEvents = useMemo(() => {
    let events = timeline;
    if (showErrorsOnly) events = events.filter(isErrorEvent);
    if (searchQuery.trim()) events = events.filter((e) => matchesQuery(e, searchQuery));
    return events;
  }, [timeline, showErrorsOnly, searchQuery]);

  const { containerRef: timelineRef, onScroll: onTimelineScroll } = useStickToBottom(visibleEvents.length);

  const reloadTab = () => {
    if (tab?.id !== undefined) chrome.tabs.reload(tab.id);
  };

  if (loading) return <SessionViewSkeleton />;

  if (detailRequestId) {
    return <HttpDetail requestId={detailRequestId} onBack={() => setDetailRequestId(null)} />;
  }

  if (!summary?.isMonitored) {
    return (
      <div className="p-4">
        <EmptyState
          icon={BugOctIcon}
          title="Este site não está monitorado"
          description="Adicione este site em Configurações para gravar a sessão automaticamente."
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
          </span>
          <span className="text-sm font-semibold text-foreground">Gravando sessão</span>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-2.5 py-1">
          <ClockIcon className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-mono text-xs tabular-nums text-foreground">{elapsed}</span>
        </div>
      </div>

      {!summary.mainWorldReady && (
        <div className="rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-xs text-warning">
          Captura de rede/console indisponível nesta página.
        </div>
      )}

      {!summary.contentScriptAttached && summary.eventCount === 0 && (
        <div className="flex flex-col gap-2.5 rounded-xl border border-warning/25 bg-warning/[0.06] px-3.5 py-3">
          <p className="text-xs leading-relaxed text-foreground/90">
            A captura começa no carregamento da página. Recarregue para iniciar a gravação.
          </p>
          <Button size="sm" variant="outline" onClick={reloadTab}>
            <RefreshIcon className="h-3.5 w-3.5" />
            Recarregar página
          </Button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2.5">
        <StatCard icon={ActivityIcon} value={summary.eventCount} label="eventos" />
        <StatCard icon={SwapIcon} value={summary.requestCount} label="requests" />
        <StatCard
          icon={AlertOctagonIcon}
          value={summary.errorCount}
          label="erros"
          accent
          active={showErrorsOnly}
          onClick={() => setShowErrorsOnly((v) => !v)}
        />
      </div>

      <div className="rounded-xl border border-border bg-card/40">
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Timeline</span>
            {showErrorsOnly && (
              <button
                onClick={() => setShowErrorsOnly(false)}
                className="flex items-center gap-1 rounded-full bg-danger/12 px-2 py-0.5 text-[10px] font-medium text-danger transition-colors hover:bg-danger/20"
              >
                só erros
                <span aria-hidden>×</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-mono text-[11px] text-muted-foreground/70">{visibleEvents.length}</span>
            <button
              onClick={handleClearClick}
              disabled={summary.eventCount === 0}
              title={confirmingClear ? "Clique novamente para confirmar" : "Limpar histórico"}
              aria-label="Limpar histórico"
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-md transition-colors disabled:pointer-events-none disabled:opacity-30",
                confirmingClear ? "bg-danger/20 text-danger" : "text-muted-foreground hover:bg-muted hover:text-danger",
              )}
            >
              <TrashIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="border-b border-border px-3.5 py-2.5">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrar por rota, método, texto..."
              className="w-full rounded-lg border border-border bg-background/60 py-1.5 pl-8 pr-8 text-xs text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-primary/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label="Limpar filtro"
                className="absolute right-2 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
              >
                <XIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        <div
          ref={timelineRef}
          onScroll={onTimelineScroll}
          className="max-h-[calc(100vh-410px)] min-h-[120px] overflow-y-auto px-3.5 py-3"
        >
          {visibleEvents.length === 0 ? (
            <EmptyState
              icon={searchQuery ? SearchIcon : AlertOctagonIcon}
              title={searchQuery ? "Nada encontrado" : "Nenhum erro nesta sessão"}
              description={
                searchQuery
                  ? `Nenhum evento corresponde a "${searchQuery}".`
                  : "Ótimo sinal — nenhuma requisição ou console.error foi registrado."
              }
            />
          ) : (
            <TimelineList events={visibleEvents} onSelectHttp={setDetailRequestId} />
          )}
        </div>
      </div>

      <Button onClick={exportSession} disabled={exporting || summary.eventCount === 0} className="shadow-lg shadow-primary/20">
        {exporting ? (
          "Exportando..."
        ) : (
          <>
            <ShareIcon className="h-4 w-4" />
            Compartilhar Bug
          </>
        )}
      </Button>
    </div>
  );
}

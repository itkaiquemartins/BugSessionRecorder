import { useEffect, useMemo, useState } from "react";
import type { ComponentType, SVGProps } from "react";
import { useSession } from "@/hooks/useSession";
import { useScreenRecording } from "@/hooks/useScreenRecording";
import { useStickToBottom } from "@/hooks/useStickToBottom";
import { TimelineList } from "@/components/Timeline/TimelineList";
import { HttpDetail } from "@/components/Timeline/HttpDetail";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { SessionViewSkeleton } from "@/components/Skeleton";
import { formatDuration, cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import type { TimelineEvent } from "@/types/timeline-event";
import {
  ActivityIcon,
  SwapIcon,
  AlertOctagonIcon,
  PointerIcon,
  ConsoleIcon,
  ClockIcon,
  ShareIcon,
  CameraIcon,
  VideoIcon,
  PauseIcon,
  CheckIcon,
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

type FilterCategory = "requests" | "erros" | "acoes" | "console";

/** An event can belong to more than one category (e.g. a failed request is both "requests" and "erros"). */
function eventCategories(event: TimelineEvent): FilterCategory[] {
  if (event.type === "http") return isErrorEvent(event) ? ["requests", "erros"] : ["requests"];
  if (event.type === "console-error") return ["console", "erros"];
  if (event.type === "console-warn") return ["console"];
  if (event.type === "click" || event.type === "submit" || event.type === "navigation" || event.type === "route-change") return ["acoes"];
  return [];
}

type FilterDef = { key: FilterCategory; label: string; icon: ComponentType<SVGProps<SVGSVGElement>> };

/** Recomputed per render (not a module-level constant) so labels stay live when the language changes. */
function getFilterDefs(): FilterDef[] {
  return [
    { key: "requests", label: t.session.filters.requests, icon: SwapIcon },
    { key: "erros", label: t.session.filters.errors, icon: AlertOctagonIcon },
    { key: "acoes", label: t.session.filters.actions, icon: PointerIcon },
    { key: "console", label: t.session.filters.console, icon: ConsoleIcon },
  ];
}

const FILTER_TONE: Record<FilterCategory, string> = {
  requests: "border-primary/40 bg-primary/12 text-primary",
  erros: "border-danger/40 bg-danger/12 text-danger",
  acoes: "border-border-strong bg-muted text-foreground",
  console: "border-warning/40 bg-warning/12 text-warning",
};

function FilterChip({
  active,
  tone,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean;
  tone: FilterCategory;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
        active ? FILTER_TONE[tone] : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
      )}
    >
      <Icon className="h-3 w-3" />
      {label}
    </button>
  );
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

/** Purely informational — filtering now happens via the filter chips below, not by clicking a stat. */
function StatCard({
  icon: Icon,
  value,
  label,
  accent,
}: {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  value: number;
  label: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-card/60 p-2.5 text-left">
      <Icon className={cn("h-4 w-4 shrink-0", accent && value > 0 ? "text-danger" : "text-muted-foreground")} />
      <div className="min-w-0 leading-tight">
        <div className={cn("text-base font-semibold leading-none tabular-nums", accent && value > 0 ? "text-danger" : "text-foreground")}>
          {value}
        </div>
        <div className="mt-0.5 truncate text-[11px] text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

export function SessionView() {
  const { tab, summary, timeline, loading, exporting, exportSession, captureScreenshot, clearSession } = useSession();
  const elapsed = useElapsed(summary?.startedAt ?? null);
  const filterDefs = getFilterDefs();
  const [detailRequestId, setDetailRequestId] = useState<string | null>(null);
  const [activeFilters, setActiveFilters] = useState<Set<FilterCategory>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [screenshotState, setScreenshotState] = useState<"idle" | "capturing" | "done">("idle");
  const {
    recording: recordingScreen,
    elapsedMs: recordingElapsedMs,
    error: recordingError,
    start: startRecording,
    stop: stopRecording,
  } = useScreenRecording();

  const handleCaptureScreenshot = async () => {
    setScreenshotState("capturing");
    const ok = await captureScreenshot();
    setScreenshotState(ok ? "done" : "idle");
    if (ok) setTimeout(() => setScreenshotState("idle"), 1500);
  };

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

  const toggleFilter = (key: FilterCategory) => {
    setActiveFilters((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const visibleEvents = useMemo(() => {
    let events = timeline;
    if (activeFilters.size > 0) {
      events = events.filter((e) => eventCategories(e).some((c) => activeFilters.has(c)));
    }
    if (searchQuery.trim()) events = events.filter((e) => matchesQuery(e, searchQuery));
    return events;
  }, [timeline, activeFilters, searchQuery]);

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
        <EmptyState icon={BugOctIcon} title={t.session.notMonitoredTitle} description={t.session.notMonitoredDescription} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 px-4 py-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span
              className={cn(
                "absolute inline-flex h-full w-full animate-ping rounded-full opacity-70",
                recordingScreen ? "bg-danger" : "bg-success",
              )}
            />
            <span className={cn("relative inline-flex h-2 w-2 rounded-full", recordingScreen ? "bg-danger" : "bg-success")} />
          </span>
          <span className={cn("text-sm font-semibold", recordingScreen ? "text-danger" : "text-foreground")}>
            {recordingScreen ? t.session.recording : t.session.monitoring}
          </span>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-border bg-card/60 px-2.5 py-1">
          <ClockIcon className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="text-mono text-xs tabular-nums text-foreground">
            {recordingScreen ? formatDuration(recordingElapsedMs) : elapsed}
          </span>
        </div>
      </div>

      {!summary.mainWorldReady && (
        <div className="rounded-lg border border-warning/30 bg-warning/5 px-3 py-2 text-xs text-warning">{t.session.mainWorldWarning}</div>
      )}

      {!summary.contentScriptAttached && summary.eventCount === 0 && (
        <div className="flex flex-col gap-2.5 rounded-xl border border-warning/25 bg-warning/[0.06] px-3.5 py-3">
          <p className="text-xs leading-relaxed text-foreground/90">{t.session.reloadNeeded}</p>
          <Button size="sm" variant="outline" onClick={reloadTab}>
            <RefreshIcon className="h-3.5 w-3.5" />
            {t.session.reloadButton}
          </Button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2.5">
        <StatCard icon={ActivityIcon} value={summary.eventCount} label={t.session.stats.events} />
        <StatCard icon={SwapIcon} value={summary.requestCount} label={t.session.stats.requests} />
        <StatCard icon={AlertOctagonIcon} value={summary.errorCount} label={t.session.stats.errors} accent />
      </div>

      <div className="flex items-center gap-2">
        <Button onClick={exportSession} disabled={exporting || summary.eventCount === 0} size="sm" className="flex-1 shadow-lg shadow-primary/20">
          {exporting ? (
            t.session.exporting
          ) : (
            <>
              <ShareIcon className="h-3.5 w-3.5" />
              {t.session.shareTimeline}
            </>
          )}
        </Button>
        <Button
          type="button"
          variant={screenshotState === "done" ? "default" : "outline"}
          size="icon"
          onClick={handleCaptureScreenshot}
          disabled={screenshotState === "capturing"}
          aria-label={t.session.screenshotAria}
        >
          {screenshotState === "done" ? <CheckIcon className="h-4 w-4" /> : <CameraIcon className="h-4 w-4" />}
        </Button>
        <Button
          type="button"
          variant={recordingScreen ? "destructive" : "outline"}
          size="icon"
          onClick={recordingScreen ? stopRecording : startRecording}
          aria-label={recordingScreen ? t.session.pauseAria : t.session.recordAria}
        >
          {recordingScreen ? <PauseIcon className="h-4 w-4" /> : <VideoIcon className="h-4 w-4" />}
        </Button>
      </div>

      {recordingError && (
        <div className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">{recordingError}</div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {filterDefs.map((def) => (
          <FilterChip
            key={def.key}
            tone={def.key}
            icon={def.icon}
            label={def.label}
            active={activeFilters.has(def.key)}
            onClick={() => toggleFilter(def.key)}
          />
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card/40">
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t.session.timelineLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleClearClick}
              disabled={summary.eventCount === 0}
              aria-label={t.session.clearAria}
              className={cn(
                "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-30",
                confirmingClear
                  ? "border-danger/40 bg-danger/15 text-danger"
                  : "border-border text-muted-foreground hover:border-danger/30 hover:bg-danger/10 hover:text-danger",
              )}
            >
              <TrashIcon className="h-3 w-3" />
              {confirmingClear ? t.session.confirmClear : t.session.clear}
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
              placeholder={t.session.searchPlaceholder}
              className="w-full rounded-lg border border-border bg-background/60 py-1.5 pl-8 pr-8 text-xs text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-primary/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label={t.session.clearSearchAria}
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
              icon={
                searchQuery
                  ? SearchIcon
                  : activeFilters.size > 0
                    ? filterDefs.find((d) => activeFilters.has(d.key))!.icon
                    : ActivityIcon
              }
              title={
                searchQuery
                  ? t.session.emptyNothingFoundTitle
                  : activeFilters.size > 0
                    ? t.session.emptyFilteredTitle(
                        filterDefs.filter((d) => activeFilters.has(d.key))
                          .map((d) => d.label)
                          .join(" + "),
                      )
                    : t.session.emptyNoEventsTitle
              }
              description={
                searchQuery
                  ? t.session.emptyNothingFound(searchQuery)
                  : activeFilters.size > 0
                    ? t.session.emptyFilteredDescription
                    : t.session.emptyNoEventsDescription
              }
            />
          ) : (
            <TimelineList events={visibleEvents} onSelectHttp={setDetailRequestId} />
          )}
        </div>
      </div>
    </div>
  );
}

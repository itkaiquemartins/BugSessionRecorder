import { useCallback, useEffect, useMemo, useState } from "react";
import type { ComponentType, SVGProps } from "react";
import { useSession } from "@/hooks/useSession";
import { useScreenRecording } from "@/hooks/useScreenRecording";
import { useRecordingSettings } from "@/hooks/useRecordingSettings";
import { Switch } from "@/components/ui/switch";
import { useStickToBottom } from "@/hooks/useStickToBottom";
import { useHiddenRequests } from "@/hooks/useHiddenRequests";
import { HiddenRequestsPanel } from "@/components/HiddenRequestsControls";
import { TimelineList } from "@/components/Timeline/TimelineList";
import { DEFAULT_SORT, TimelineToolbar, categoryChipLabel, errorsChipLabel, statusGroupLabel } from "@/components/Timeline/TimelineToolbar";
import { HttpDetail } from "@/components/Timeline/HttpDetail";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { SessionViewSkeleton } from "@/components/Skeleton";
import { countByGroup, isRequestRow } from "@/services/RequestListService";
import type { RequestSort, StatusGroup } from "@/services/RequestListService";
import { FILTER_CATEGORIES, countCategories, countErrors, filterTimeline, sortTimeline } from "@/services/TimelineFilterService";
import type { FilterCategory } from "@/services/TimelineFilterService";
import { formatDuration, cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import type { TimelineEvent } from "@/types/timeline-event";
import {
  ActivityIcon,
  SwapIcon,
  AlertOctagonIcon,
  ClockIcon,
  DownloadIcon,
  CameraIcon,
  VideoIcon,
  PauseIcon,
  CheckIcon,
  RefreshIcon,
  BugOctIcon,
  SearchIcon,
  MicIcon,
} from "@/components/icons";

function useElapsed(startedAt: number | null): string {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  if (!startedAt) return "00m 00s";
  return formatDuration(Date.now() - startedAt);
}

/** Purely informational — filtering happens via the chips below, not by clicking a counter. */
function Counter({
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
  const danger = accent && value > 0;
  return (
    <span
      title={`${value} ${label}`}
      aria-label={`${value} ${label}`}
      className={cn("flex items-center gap-1 text-xs font-medium tabular-nums", danger ? "text-danger" : "text-muted-foreground")}
    >
      <Icon className="h-3.5 w-3.5" />
      {value}
    </span>
  );
}

function toggled<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set);
  if (next.has(value)) next.delete(value);
  else next.add(value);
  return next;
}

export function SessionView() {
  const { tab, summary, timeline, loading, exporting, exportSession, captureScreenshot, clearSession } = useSession();
  const elapsed = useElapsed(summary?.startedAt ?? null);
  const [detailRequestId, setDetailRequestId] = useState<string | null>(null);
  // Requests are what people open the panel for, so only they show until other chips are turned on.
  const [activeCategories, setActiveCategories] = useState<Set<FilterCategory>>(() => new Set<FilterCategory>(["requests"]));
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [activeGroups, setActiveGroups] = useState<Set<StatusGroup>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState<RequestSort>(DEFAULT_SORT);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [recordPanelOpen, setRecordPanelOpen] = useState(false);
  const { microphone, setMicrophone } = useRecordingSettings();
  const { rules: hiddenRules, isHidden, addRule: hideRoute, removeRule: unhideRoute } = useHiddenRequests();
  const [hiddenPanelOpen, setHiddenPanelOpen] = useState(false);
  const [showHidden, setShowHidden] = useState(false);
  const [screenshotState, setScreenshotState] = useState<"idle" | "capturing" | "done">("idle");
  const {
    recording: recordingScreen,
    elapsedMs: recordingElapsedMs,
    error: recordingError,
    microphoneOn,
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

  const isHiddenEvent = useCallback((e: TimelineEvent) => isRequestRow(e) && isHidden(e.http.path), [isHidden]);
  const hiddenEventCount = useMemo(() => timeline.filter(isHiddenEvent).length, [timeline, isHiddenEvent]);

  const baseEvents = useMemo(() => (showHidden ? timeline : timeline.filter((e) => !isHiddenEvent(e))), [timeline, showHidden, isHiddenEvent]);
  const categoryCounts = useMemo(() => countCategories(baseEvents), [baseEvents]);
  const errorCount = useMemo(() => countErrors(baseEvents), [baseEvents]);
  const groupCounts = useMemo(() => countByGroup(baseEvents.filter(isRequestRow)), [baseEvents]);

  const visibleEvents = useMemo(
    () =>
      sortTimeline(
        filterTimeline(baseEvents, { categories: activeCategories, onlyErrors, statusGroups: activeGroups, query: searchQuery }),
        sort,
      ),
    [baseEvents, activeCategories, onlyErrors, activeGroups, searchQuery, sort],
  );

  // Following new events only makes sense when the newest ones land at the bottom.
  const { containerRef: listRef, onScroll: onListScroll } = useStickToBottom(visibleEvents.length, sort === "oldest");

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

  const activeLabels = [
    ...FILTER_CATEGORIES.filter((c) => activeCategories.has(c)).map(categoryChipLabel),
    ...(onlyErrors ? [errorsChipLabel()] : []),
    ...[...activeGroups].map(statusGroupLabel),
  ];
  const filtering = activeLabels.length > 0;

  return (
    <div className="flex h-full min-h-[480px] flex-col">
      <div className="flex shrink-0 flex-col gap-3 px-4 pb-3 pt-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/60 px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="relative flex h-2 w-2 shrink-0">
              <span
                className={cn(
                  "absolute inline-flex h-full w-full animate-ping rounded-full opacity-70",
                  recordingScreen ? "bg-danger" : "bg-success",
                )}
              />
              <span className={cn("relative inline-flex h-2 w-2 rounded-full", recordingScreen ? "bg-danger" : "bg-success")} />
            </span>
            <span className={cn("truncate text-sm font-semibold", recordingScreen ? "text-danger" : "text-foreground")}>
              {recordingScreen ? t.session.recording : t.session.monitoring}
            </span>
            <span className="flex shrink-0 items-center gap-1 text-mono text-[11px] tabular-nums text-muted-foreground">
              <ClockIcon className="h-3 w-3" />
              {recordingScreen ? formatDuration(recordingElapsedMs) : elapsed}
            </span>
            {recordingScreen && microphoneOn && (
              <MicIcon className="h-3.5 w-3.5 shrink-0 text-danger" aria-label={t.recording.micOnAria} role="img" />
            )}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Counter icon={ActivityIcon} value={summary.eventCount} label={t.session.stats.events} />
            <Counter icon={SwapIcon} value={summary.requestCount} label={t.session.stats.requests} />
            <Counter icon={AlertOctagonIcon} value={summary.errorCount} label={t.session.stats.errors} accent />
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

        <div className="flex items-center gap-1.5">
          <Button
            onClick={exportSession}
            disabled={exporting || summary.eventCount === 0}
            className="min-w-0 flex-1 gap-1.5 rounded-full px-3 shadow-lg shadow-primary/20"
          >
            {exporting ? (
              t.session.exporting
            ) : (
              <>
                <DownloadIcon className="h-4 w-4" />
                <span className="truncate">{t.session.shareTimeline}</span>
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleCaptureScreenshot}
            disabled={screenshotState === "capturing"}
            aria-label={t.session.screenshotAria}
            title={t.session.screenshotAria}
            className={cn("shrink-0 gap-1.5 rounded-full px-2.5 text-xs", screenshotState === "done" && "border-success/40 text-success")}
          >
            {screenshotState === "done" ? <CheckIcon className="h-4 w-4" /> : <CameraIcon className="h-4 w-4" />}
            {screenshotState === "done" ? t.session.screenshotDone : t.session.screenshotLabel}
          </Button>
          <Button
            type="button"
            variant={recordingScreen ? "destructive" : "outline"}
            onClick={recordingScreen ? stopRecording : () => setRecordPanelOpen((open) => !open)}
            aria-expanded={recordingScreen ? undefined : recordPanelOpen}
            aria-label={recordingScreen ? t.session.pauseAria : t.session.recordAria}
            title={recordingScreen ? t.session.pauseAria : t.session.recordAria}
            className="shrink-0 gap-1.5 rounded-full px-2.5 text-xs"
          >
            {recordingScreen ? <PauseIcon className="h-4 w-4" /> : <VideoIcon className="h-4 w-4" />}
            {recordingScreen ? t.session.stopLabel : t.session.recordLabel}
          </Button>
        </div>

        {recordPanelOpen && !recordingScreen && (
          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-card/60 p-3 animate-fade-in">
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                <MicIcon className="h-4 w-4 text-muted-foreground" />
                {t.recording.micLabel}
                <Switch checked={microphone} onCheckedChange={(enabled) => void setMicrophone(enabled)} aria-label={t.recording.micLabel} />
              </label>
              <div className="flex items-center gap-1.5">
                <Button type="button" variant="ghost" size="sm" className="rounded-full" onClick={() => setRecordPanelOpen(false)}>
                  {t.recording.cancelButton}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="rounded-full"
                  onClick={() => {
                    setRecordPanelOpen(false);
                    void startRecording({ microphone });
                  }}
                >
                  <VideoIcon className="h-3.5 w-3.5" />
                  {t.recording.startButton}
                </Button>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground/80">{t.recording.audioHint}</p>
          </div>
        )}

        {recordingError && (
          <div className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-xs text-danger">{recordingError}</div>
        )}
      </div>

      <div className="shrink-0 border-y border-border bg-background/60 px-4 py-2.5">
        <TimelineToolbar
          query={searchQuery}
          onQueryChange={setSearchQuery}
          categoryCounts={categoryCounts}
          activeCategories={activeCategories}
          onToggleCategory={(category) => setActiveCategories((prev) => toggled(prev, category))}
          errorCount={errorCount}
          onlyErrors={onlyErrors}
          onToggleErrors={() => setOnlyErrors((v) => !v)}
          groupCounts={groupCounts}
          activeGroups={activeGroups}
          onToggleGroup={(group) => setActiveGroups((prev) => toggled(prev, group))}
          sort={sort}
          onSortChange={setSort}
          hiddenBadge={
            hiddenRules.length > 0
              ? { count: hiddenEventCount, open: hiddenPanelOpen, onToggle: () => setHiddenPanelOpen((open) => !open) }
              : undefined
          }
          clear={{ disabled: summary.eventCount === 0, confirming: confirmingClear, onClick: handleClearClick }}
        />
      </div>

      {hiddenPanelOpen && hiddenRules.length > 0 && (
        <div className="shrink-0">
          <HiddenRequestsPanel
            rules={hiddenRules}
            showHidden={showHidden}
            onShowHiddenChange={setShowHidden}
            onRemove={(rule) => void unhideRoute(rule)}
          />
        </div>
      )}

      <div ref={listRef} onScroll={onListScroll} className="min-h-[120px] flex-1 overflow-y-auto px-2 py-2">
        {visibleEvents.length === 0 ? (
          <div className="px-2 pt-2">
            <EmptyState
              icon={searchQuery ? SearchIcon : ActivityIcon}
              title={
                searchQuery
                  ? t.session.emptyNothingFoundTitle
                  : filtering
                    ? t.session.emptyFilteredTitle(activeLabels.join(" + "))
                    : t.session.emptyNoEventsTitle
              }
              description={
                searchQuery
                  ? t.session.emptyNothingFound(searchQuery)
                  : filtering
                    ? t.session.emptyFilteredDescription
                    : t.session.emptyNoEventsDescription
              }
            />
          </div>
        ) : (
          <TimelineList
            events={visibleEvents}
            onSelectHttp={setDetailRequestId}
            onHide={(path) => void hideRoute(path)}
            isHidden={showHidden ? isHiddenEvent : undefined}
          />
        )}
      </div>
    </div>
  );
}

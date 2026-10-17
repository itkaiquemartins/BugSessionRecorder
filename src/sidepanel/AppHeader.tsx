import { useMonitoredSites } from "@/hooks/useMonitoredSites";
import { Switch } from "@/components/ui/switch";
import { ArrowLeftIcon, GlobeIcon, SettingsIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

export type AppView = "session" | "settings";

function hostOf(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return origin;
  }
}

/** Always visible: which site the panel is about, whether it is recorded, and the way into Settings. */
export function AppHeader({ view, onViewChange }: { view: AppView; onViewChange: (view: AppView) => void }) {
  const { currentOrigin, isCurrentMonitored, isCurrentSupported, loading, setCurrentMonitored } = useMonitoredSites();

  if (view === "settings") {
    return (
      <header className="flex shrink-0 items-center gap-2 border-b border-border bg-background/85 px-4 py-3 backdrop-blur">
        <button
          type="button"
          onClick={() => onViewChange("session")}
          aria-label={t.header.backToSession}
          title={t.header.backToSession}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <ArrowLeftIcon className="h-4 w-4" />
        </button>
        <h1 className="text-sm font-semibold text-foreground">{t.header.settingsTitle}</h1>
      </header>
    );
  }

  const statusLabel = !isCurrentSupported ? t.header.unsupported : isCurrentMonitored ? t.header.monitored : t.header.notMonitored;
  const host = currentOrigin && isCurrentSupported ? hostOf(currentOrigin) : "—";

  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-border bg-background/85 px-4 py-3 backdrop-blur">
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
          isCurrentMonitored ? "bg-success/12 text-success" : "bg-muted text-muted-foreground",
        )}
      >
        <GlobeIcon className="h-4 w-4" />
      </span>

      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-semibold text-foreground">{host}</p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className={cn("h-1.5 w-1.5 rounded-full", isCurrentMonitored ? "bg-success" : "bg-muted-foreground/40")} />
          {statusLabel}
        </p>
      </div>

      <Switch
        checked={isCurrentMonitored}
        onCheckedChange={(enabled) => void setCurrentMonitored(enabled)}
        disabled={loading || !isCurrentSupported}
        aria-label={t.header.monitorThisSite}
        title={t.header.monitorThisSite}
      />

      <button
        type="button"
        onClick={() => onViewChange("settings")}
        aria-label={t.header.openSettings}
        title={t.header.openSettings}
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        <SettingsIcon className="h-4 w-4" />
      </button>
    </header>
  );
}

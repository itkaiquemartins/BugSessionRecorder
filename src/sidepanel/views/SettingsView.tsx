import { useMonitoredSites } from "@/hooks/useMonitoredSites";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { PlusIcon, TrashIcon, CheckIcon, GlobeIcon } from "@/components/icons";

function hostOf(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return origin;
  }
}

export function SettingsView() {
  const { origins, currentOrigin, isCurrentMonitored, loading, addOrigin, removeOrigin } = useMonitoredSites();

  if (loading) return null;

  // Capture is decided at page load, so reload the tab right after enabling it
  // for the current site — otherwise nothing is captured until a manual reload.
  const monitorCurrent = async () => {
    if (!currentOrigin) return;
    await addOrigin(currentOrigin);
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (activeTab?.id !== undefined) chrome.tabs.reload(activeTab.id);
  };

  return (
    <div className="flex flex-col gap-5 p-4">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-foreground">Sites monitorados</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          A gravação é automática nesses sites — sem iniciar ou pausar manualmente.
        </p>
      </div>

      {currentOrigin && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/60 px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <GlobeIcon className="h-4 w-4" />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="text-[11px] text-muted-foreground">Site atual</span>
              <span className="truncate text-sm font-medium text-foreground">{hostOf(currentOrigin)}</span>
            </div>
          </div>
          {isCurrentMonitored ? (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-success/12 px-2.5 py-1 text-[11px] font-medium text-success">
              <CheckIcon className="h-3.5 w-3.5" />
              Ativo
            </span>
          ) : (
            <Button size="sm" onClick={monitorCurrent} className="shrink-0">
              <PlusIcon className="h-3.5 w-3.5" />
              Monitorar
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Lista ({origins.length})
        </span>
        {origins.length === 0 ? (
          <EmptyState icon={GlobeIcon} title="Nenhum site monitorado" description="Adicione o site atual acima para começar." />
        ) : (
          <ul className="flex flex-col gap-1.5">
            {origins.map((origin) => (
              <li
                key={origin}
                className="group flex items-center justify-between gap-2 rounded-lg border border-border bg-card/40 px-3 py-2 transition-colors hover:border-border-strong"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                  <span className="truncate text-[13px] text-foreground">{hostOf(origin)}</span>
                  {origin === currentOrigin && (
                    <span className="shrink-0 rounded bg-primary/12 px-1.5 py-0.5 text-[10px] font-medium text-primary">atual</span>
                  )}
                </div>
                <button
                  onClick={() => removeOrigin(origin)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-all hover:bg-danger/12 hover:text-danger group-hover:opacity-100"
                  aria-label={`Remover ${origin}`}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

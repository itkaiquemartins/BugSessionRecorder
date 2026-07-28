import { useEffect, useState } from "react";
import { useMonitoredSites } from "@/hooks/useMonitoredSites";
import { useLocale } from "@/hooks/useLocale";
import { useReplayToken } from "@/hooks/useReplayToken";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { PlusIcon, TrashIcon, CheckIcon, GlobeIcon, HelpCircleIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n";
import type { ExtensionMessage } from "@/types/messages";

function hostOf(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return origin;
  }
}

/** Visual stand-in shown in the token field while a per-request session override is active — never a real value. */
const SITE_TOKEN_PLACEHOLDER_VALUE = "••••••••••••";

async function fetchSiteTokenActive(): Promise<boolean> {
  return chrome.runtime.sendMessage({ kind: "get-site-token-active" } satisfies ExtensionMessage) as Promise<boolean>;
}

export function SettingsView() {
  const { origins, currentOrigin, isCurrentMonitored, loading, addOrigin, removeOrigin } = useMonitoredSites();
  const { override: localeOverride, setLocale } = useLocale();
  const { token: replayToken, saveToken: saveReplayToken } = useReplayToken();
  const [tokenInput, setTokenInput] = useState("");
  const [tokenSaveState, setTokenSaveState] = useState<"idle" | "saved">("idle");
  const [showTokenHelp, setShowTokenHelp] = useState(false);
  const [siteTokenActive, setSiteTokenActive] = useState(false);
  const [dismissSiteTokenDisplay, setDismissSiteTokenDisplay] = useState(false);

  useEffect(() => {
    if (replayToken !== null) setTokenInput(replayToken);
  }, [replayToken]);

  useEffect(() => {
    void fetchSiteTokenActive().then((active) => {
      setSiteTokenActive(active);
      setDismissSiteTokenDisplay(false);
    });
  }, []);

  const handleSaveToken = async () => {
    await saveReplayToken(tokenInput);
    setTokenSaveState("saved");
    setTimeout(() => setTokenSaveState("idle"), 1500);
  };

  const handleClearToken = async () => {
    setTokenInput("");
    setDismissSiteTokenDisplay(true);
    await saveReplayToken("");
  };

  const languageOptions: { value: Locale | "auto"; label: string }[] = [
    { value: "auto", label: t.settings.languageAuto },
    { value: "pt", label: "Português" },
    { value: "en", label: "English" },
  ];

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
        <p className="text-sm font-semibold text-foreground">{t.settings.title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{t.settings.description}</p>
      </div>

      {currentOrigin && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card/60 px-3.5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <GlobeIcon className="h-4 w-4" />
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="text-[11px] text-muted-foreground">{t.settings.currentSite}</span>
              <span className="truncate text-sm font-medium text-foreground">{hostOf(currentOrigin)}</span>
            </div>
          </div>
          {isCurrentMonitored ? (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-success/12 px-2.5 py-1 text-[11px] font-medium text-success">
              <CheckIcon className="h-3.5 w-3.5" />
              {t.settings.active}
            </span>
          ) : (
            <Button size="sm" onClick={monitorCurrent} className="shrink-0">
              <PlusIcon className="h-3.5 w-3.5" />
              {t.settings.monitor}
            </Button>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t.settings.listLabel(origins.length)}</span>
        {origins.length === 0 ? (
          <EmptyState icon={GlobeIcon} title={t.settings.emptyTitle} description={t.settings.emptyDescription} />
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
                    <span className="shrink-0 rounded bg-primary/12 px-1.5 py-0.5 text-[10px] font-medium text-primary">{t.settings.currentBadge}</span>
                  )}
                </div>
                <button
                  onClick={() => removeOrigin(origin)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-all hover:bg-danger/12 hover:text-danger group-hover:opacity-100"
                  aria-label={t.settings.removeAria(origin)}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card/30 p-3.5">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t.settings.developersTitle}</span>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[13px] font-medium text-foreground">{t.settings.replayTokenTitle}</span>
            <button
              type="button"
              onClick={() => setShowTokenHelp((v) => !v)}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
              aria-label={t.settings.replayTokenHelpAria}
              aria-expanded={showTokenHelp}
            >
              <HelpCircleIcon className="h-3.5 w-3.5" />
            </button>
            {siteTokenActive && !dismissSiteTokenDisplay && (
              <span className="ml-auto flex shrink-0 items-center gap-1 rounded-full bg-success/12 px-2 py-0.5 text-[10px] font-medium text-success">
                <CheckIcon className="h-3 w-3" />
                {t.settings.sessionTokenActive}
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">{t.settings.replayTokenDescription}</p>
          {siteTokenActive && !dismissSiteTokenDisplay && (
            <p className="text-[11px] leading-relaxed text-success/90">{t.settings.sessionTokenActiveHint}</p>
          )}
          {showTokenHelp && (
            <div className="rounded-lg border border-warning/40 bg-warning/12 px-3 py-2 text-xs font-medium leading-relaxed text-warning">
              {t.settings.replayTokenHelpBody}
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              type="password"
              value={siteTokenActive && !dismissSiteTokenDisplay && !tokenInput ? SITE_TOKEN_PLACEHOLDER_VALUE : tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              readOnly={siteTokenActive && !dismissSiteTokenDisplay && !tokenInput}
              placeholder={t.settings.replayTokenPlaceholder}
              className="min-w-0 flex-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-mono text-[12px] text-foreground outline-none focus:border-primary/50"
            />
            <Button
              size="icon"
              variant="outline"
              onClick={handleClearToken}
              disabled={!tokenInput && !(siteTokenActive && !dismissSiteTokenDisplay)}
              className="shrink-0"
              aria-label={t.settings.replayTokenClear}
              title={t.settings.replayTokenClear}
            >
              <TrashIcon className="h-3.5 w-3.5" />
            </Button>
            <Button size="sm" onClick={handleSaveToken} className="shrink-0">
              {tokenSaveState === "saved" && <CheckIcon className="h-3.5 w-3.5" />}
              {tokenSaveState === "saved" ? t.settings.replayTokenSaved : t.settings.replayTokenSave}
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{t.settings.languageTitle}</span>
        <div className="flex flex-wrap gap-1.5">
          {languageOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setLocale(option.value)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                localeOverride === option.value
                  ? "border-primary/40 bg-primary/12 text-primary"
                  : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

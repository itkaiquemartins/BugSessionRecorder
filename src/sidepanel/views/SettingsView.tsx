import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useMonitoredSites } from "@/hooks/useMonitoredSites";
import { useLocale } from "@/hooks/useLocale";
import { useReplayToken } from "@/hooks/useReplayToken";
import { useHiddenRequests } from "@/hooks/useHiddenRequests";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { HiddenRulesList } from "@/components/HiddenRulesList";
import { TrashIcon, CheckIcon, GlobeIcon, HelpCircleIcon, EyeOffIcon } from "@/components/icons";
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
  const { origins, currentOrigin, loading, removeOrigin } = useMonitoredSites();
  const { override: localeOverride, setLocale } = useLocale();
  const { token: replayToken, saveToken: saveReplayToken } = useReplayToken();
  const [tokenInput, setTokenInput] = useState("");
  const [tokenSaveState, setTokenSaveState] = useState<"idle" | "saved">("idle");
  const [showTokenHelp, setShowTokenHelp] = useState(false);
  const [siteTokenActive, setSiteTokenActive] = useState(false);
  const [dismissSiteTokenDisplay, setDismissSiteTokenDisplay] = useState(false);
  const { rules: hiddenRules, addRule: addHiddenRule, removeRule: unhideRoute } = useHiddenRequests();
  const [hiddenInput, setHiddenInput] = useState("");
  const [hiddenInvalid, setHiddenInvalid] = useState(false);

  const submitHiddenRule = async () => {
    const ok = await addHiddenRule(hiddenInput);
    setHiddenInvalid(!ok);
    if (ok) setHiddenInput("");
  };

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

  return (
    <div className="flex flex-col gap-6 p-4">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-foreground">{t.settings.title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{t.settings.description}</p>
      </div>

      <SettingsSection label={t.settings.listLabel(origins.length)}>
        {origins.length === 0 ? (
          <EmptyState icon={GlobeIcon} title={t.settings.emptyTitle} description={t.settings.emptyDescription} />
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card/40">
            {origins.map((origin) => (
              <li key={origin} className="flex items-center justify-between gap-2 px-3.5 py-2.5 transition-colors hover:bg-muted/40">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-success" />
                  <span className="truncate text-[13px] text-foreground">{hostOf(origin)}</span>
                  {origin === currentOrigin && (
                    <span className="shrink-0 rounded bg-primary/12 px-1.5 py-0.5 text-[10px] font-medium text-primary">{t.settings.currentBadge}</span>
                  )}
                </div>
                <button
                  onClick={() => removeOrigin(origin)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground/60 transition-colors hover:bg-danger/12 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  aria-label={t.settings.removeAria(origin)}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>

      <SettingsSection label={t.hidden.title}>
        <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-card/40 p-3.5">
          <p className="text-xs leading-relaxed text-muted-foreground">{t.hidden.description}</p>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void submitHiddenRule();
            }}
          >
            <input
              type="text"
              value={hiddenInput}
              onChange={(e) => {
                setHiddenInput(e.target.value);
                setHiddenInvalid(false);
              }}
              placeholder={t.hidden.addPlaceholder}
              aria-invalid={hiddenInvalid}
              className={cn(
                "min-w-0 flex-1 rounded-md border bg-card px-2.5 py-1.5 text-mono text-[12px] text-foreground outline-none focus:border-primary/50",
                hiddenInvalid ? "border-danger/60" : "border-border",
              )}
            />
            <Button type="submit" size="sm" variant="outline" disabled={!hiddenInput.trim()} className="shrink-0">
              <EyeOffIcon className="h-3.5 w-3.5" />
              {t.hidden.add}
            </Button>
          </form>
          <p className={cn("text-[11px] leading-relaxed", hiddenInvalid ? "text-danger" : "text-muted-foreground/70")}>
            {hiddenInvalid ? t.hidden.invalidRule : t.hidden.addHint}
          </p>
          <HiddenRulesList rules={hiddenRules} onRemove={(rule) => void unhideRoute(rule)} />
        </div>
      </SettingsSection>

      <SettingsSection label={t.settings.developersTitle}>
        <div className="flex flex-col gap-2 rounded-xl border border-border bg-card/40 p-3.5">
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
      </SettingsSection>

      <SettingsSection label={t.settings.languageTitle}>
        <div role="radiogroup" className="grid grid-cols-3 gap-1 rounded-xl border border-border bg-card/40 p-1">
          {languageOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={localeOverride === option.value}
              onClick={() => setLocale(option.value)}
              className={cn(
                "rounded-lg px-2 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                localeOverride === option.value
                  ? "bg-primary/15 text-primary shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </SettingsSection>
    </div>
  );
}

function SettingsSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</h3>
      {children}
    </section>
  );
}

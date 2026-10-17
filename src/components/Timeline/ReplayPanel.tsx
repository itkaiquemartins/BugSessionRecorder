import { useState } from "react";
import { JsonBlock } from "@/components/JsonBlock";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { StatusPill, formatMs, statusTone } from "@/components/http-ui";
import { PlayIcon, PlusIcon, XIcon } from "@/components/icons";
import type { ReplayOutcome } from "@/hooks/useReplay";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

function hostOf(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return origin;
  }
}

function Spinner() {
  return <span className="h-3 w-3 shrink-0 animate-spin rounded-full border border-muted-foreground/30 border-t-primary" />;
}

function EnvironmentChip({
  origin,
  running,
  busy,
  onRun,
  onRemove,
}: {
  origin: string;
  running: boolean;
  /** Some environment is already running; the others wait. */
  busy: boolean;
  onRun: () => void;
  onRemove: () => void;
}) {
  const host = hostOf(origin);
  return (
    <span className="flex items-center rounded-full border border-border transition-colors focus-within:border-primary/40 hover:border-primary/40">
      <button
        type="button"
        onClick={onRun}
        disabled={busy}
        aria-label={t.httpDetail.replayRunAria(host)}
        title={t.httpDetail.replayRunAria(host)}
        className="flex items-center gap-1.5 rounded-full py-1 pl-2.5 pr-1.5 text-mono text-[11px] text-foreground/90 transition-colors hover:text-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
      >
        {running ? <Spinner /> : <PlayIcon className="h-3 w-3 shrink-0 text-primary" />}
        {host}
      </button>
      <button
        type="button"
        onClick={onRemove}
        disabled={busy}
        aria-label={t.httpDetail.replayRemoveAria(host)}
        title={t.httpDetail.replayRemoveAria(host)}
        className="mr-1 flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground/50 transition-colors hover:text-danger focus-visible:text-danger focus-visible:outline-none disabled:opacity-30"
      >
        <XIcon className="h-3 w-3" />
      </button>
    </span>
  );
}

/** "Executar em": one click on a saved environment replays the request there, keeping its route, query and body. */
export function ReplayPanel({
  environments,
  running,
  token,
  onRun,
  onAdd,
  onRemove,
}: {
  environments: string[];
  running: string | null;
  /** Present only when the captured request carried an Authorization header (stored redacted). */
  token?: { available: boolean; enabled: boolean; onChange: (enabled: boolean) => void };
  onRun: (origin: string) => void;
  onAdd: (input: string) => Promise<boolean>;
  onRemove: (origin: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [input, setInput] = useState("");
  const [invalid, setInvalid] = useState(false);

  const closeAdd = () => {
    setAdding(false);
    setInput("");
    setInvalid(false);
  };

  const submit = async () => {
    if (!input.trim()) return;
    const ok = await onAdd(input);
    if (ok) closeAdd();
    else setInvalid(true);
  };

  const busy = running !== null;

  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{t.httpDetail.replayRunIn}</span>
        {token && (
          <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground" title={t.httpDetail.replayUseSiteTokenHint}>
            {t.httpDetail.replayUseSiteToken}
            <Switch
              checked={token.enabled}
              disabled={!token.available}
              onCheckedChange={token.onChange}
              aria-label={t.httpDetail.replayUseSiteToken}
              className="h-4 w-7 [&>span]:h-3 [&>span]:w-3 [&>span.translate-x-4]:translate-x-3"
            />
          </label>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {environments.map((origin) => (
          <EnvironmentChip
            key={origin}
            origin={origin}
            running={running === origin}
            busy={busy}
            onRun={() => onRun(origin)}
            onRemove={() => onRemove(origin)}
          />
        ))}
        {!adding && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            aria-label={t.httpDetail.replayAddAria}
            title={t.httpDetail.replayAddAria}
            className={cn(
              "flex items-center justify-center gap-1 rounded-full border border-dashed border-border-strong text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
              environments.length === 0 ? "px-2.5 py-1" : "h-[26px] w-[26px]",
            )}
          >
            <PlusIcon className="h-3 w-3" />
            {environments.length === 0 && t.httpDetail.replayAddAria}
          </button>
        )}
      </div>

      {adding && (
        <form
          className="flex flex-col gap-1.5 animate-fade-in"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <div className="flex items-center gap-1.5">
            <input
              autoFocus
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setInvalid(false);
              }}
              placeholder={t.httpDetail.replayAddPlaceholder}
              aria-invalid={invalid}
              className={cn(
                "min-w-0 flex-1 rounded-full border bg-card px-3 py-1.5 text-mono text-[12px] text-foreground outline-none focus:border-primary/50",
                invalid ? "border-danger/60" : "border-border",
              )}
            />
            <Button type="submit" size="sm" className="shrink-0 rounded-full" disabled={!input.trim() || busy}>
              <PlayIcon className="h-3 w-3" />
              {t.httpDetail.replayAddRun}
            </Button>
            <button
              type="button"
              onClick={closeAdd}
              aria-label={t.httpDetail.replayCancelAdd}
              title={t.httpDetail.replayCancelAdd}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          </div>
          {invalid && <p className="text-[11px] text-danger">{t.httpDetail.replayInvalid}</p>}
        </form>
      )}

      {token && !token.available && <p className="text-[11px] leading-relaxed text-muted-foreground/70">{t.httpDetail.replayMissingTokenHint}</p>}
    </div>
  );
}

/** The response of a replay, shown right under the request card so the two can be compared without scrolling. */
export function ReplayOutcomeCard({
  outcome,
  running,
  originalStatus,
  onClose,
}: {
  outcome: ReplayOutcome | null;
  running: string | null;
  originalStatus: number | null;
  onClose: () => void;
}) {
  if (running) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border bg-card/40 px-3.5 py-3 text-xs text-muted-foreground animate-fade-in">
        <Spinner />
        {t.httpDetail.replayResultFrom(hostOf(running))}…
      </div>
    );
  }
  if (!outcome) return null;

  const { origin, data } = outcome;
  const changed = data.ok && originalStatus !== null && data.status !== originalStatus;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-card/40 p-3.5 animate-fade-in">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {t.httpDetail.replayResultFrom(hostOf(origin))}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.httpDetail.replayCloseResult}
          title={t.httpDetail.replayCloseResult}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <XIcon className="h-3.5 w-3.5" />
        </button>
      </div>

      {data.url && <p className="break-all text-mono text-[11px] text-muted-foreground/80">{data.url}</p>}

      {data.ok ? (
        <>
          <div className="flex items-center gap-2">
            <StatusPill tone={statusTone(data.status ?? 0)}>
              {data.status || "ERR"} {data.statusText}
            </StatusPill>
            {data.durationMs !== undefined && <span className="text-mono text-[11px] text-muted-foreground/70">{formatMs(data.durationMs)}</span>}
            {changed && originalStatus !== null && (
              <span className="ml-auto text-mono text-[11px] text-muted-foreground/70">
                {t.httpDetail.replayOriginalStatus(String(originalStatus || "ERR"))}
              </span>
            )}
          </div>
          <JsonBlock value={data.body} />
        </>
      ) : (
        <p className="text-xs text-danger">
          {t.httpDetail.replayError}
          {data.error ? `: ${data.error}` : ""}
        </p>
      )}
    </div>
  );
}

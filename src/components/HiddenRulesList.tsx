import { EyeIcon } from "@/components/icons";
import { t } from "@/lib/i18n";

/** The way back from "hidden": every rule gets its own unhide button. */
export function HiddenRulesList({ rules, onRemove }: { rules: string[]; onRemove: (rule: string) => void }) {
  if (rules.length === 0) {
    return <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">{t.hidden.empty}</p>;
  }

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-background/60">
      {rules.map((rule) => (
        <li key={rule} className="flex items-center justify-between gap-2 py-1.5 pl-3 pr-1.5">
          <span className="min-w-0 truncate text-mono text-[12px] text-foreground/90">{rule}</span>
          <button
            type="button"
            onClick={() => onRemove(rule)}
            aria-label={t.hidden.unhideAria(rule)}
            className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <EyeIcon className="h-3.5 w-3.5" />
            {t.hidden.unhide}
          </button>
        </li>
      ))}
    </ul>
  );
}

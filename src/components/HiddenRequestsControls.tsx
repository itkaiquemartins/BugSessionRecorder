import { HiddenRulesList } from "@/components/HiddenRulesList";
import { EyeOffIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

/** Header pill ("3 ocultas") that opens the panel where hidden routes can be listed and unhidden. */
export function HiddenBadgeButton({ count, open, onToggle }: { count: number; open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={cn(
        "flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors",
        open ? "border-primary/40 bg-primary/12 text-primary" : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
      )}
    >
      <EyeOffIcon className="h-3 w-3" />
      {t.hidden.badge(count)}
    </button>
  );
}

export function HiddenRequestsPanel({
  rules,
  showHidden,
  onShowHiddenChange,
  onRemove,
}: {
  rules: string[];
  showHidden: boolean;
  onShowHiddenChange: (show: boolean) => void;
  onRemove: (rule: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2.5 border-b border-border bg-muted/20 px-3.5 py-3 animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] leading-relaxed text-muted-foreground">{t.hidden.description}</p>
        <button
          type="button"
          role="switch"
          aria-checked={showHidden}
          onClick={() => onShowHiddenChange(!showHidden)}
          className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-foreground"
        >
          <span className={cn("relative h-4 w-7 rounded-full transition-colors", showHidden ? "bg-primary" : "bg-border-strong")}>
            <span className={cn("absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all", showHidden ? "left-3.5" : "left-0.5")} />
          </span>
          {t.hidden.showInTimeline}
        </button>
      </div>
      <HiddenRulesList rules={rules} onRemove={onRemove} />
    </div>
  );
}

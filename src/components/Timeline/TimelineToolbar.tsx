import { useState } from "react";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { HiddenBadgeButton } from "@/components/HiddenRequestsControls";
import { AlertOctagonIcon, ConsoleIcon, FiltersIcon, PointerIcon, SearchIcon, SwapIcon, TrashIcon, XIcon } from "@/components/icons";
import { STATUS_GROUPS } from "@/services/RequestListService";
import type { RequestSort, StatusGroup } from "@/services/RequestListService";
import { FILTER_CATEGORIES } from "@/services/TimelineFilterService";
import type { FilterCategory } from "@/services/TimelineFilterService";
import { cn } from "@/lib/utils";
import { t } from "@/lib/i18n";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

export const DEFAULT_SORT: RequestSort = "oldest";

const SORTS: RequestSort[] = ["oldest", "recent", "slowest", "status"];

const CATEGORY_ICON: Record<FilterCategory, IconType> = {
  requests: SwapIcon,
  acoes: PointerIcon,
  console: ConsoleIcon,
};

const CATEGORY_TONE: Record<FilterCategory, string> = {
  requests: "border-primary/40 bg-primary/12 text-primary",
  acoes: "border-border-strong bg-muted text-foreground",
  console: "border-warning/40 bg-warning/12 text-warning",
};

const ERRORS_TONE = "border-danger/40 bg-danger/12 text-danger";

const GROUP_TONE: Record<StatusGroup, string> = {
  "2xx": "border-success/40 bg-success/12 text-success",
  "3xx": "border-primary/40 bg-primary/12 text-primary",
  "4xx": "border-warning/40 bg-warning/12 text-warning",
  "5xx": "border-danger/40 bg-danger/12 text-danger",
  failed: "border-danger/40 bg-danger/12 text-danger",
  pending: "border-border-strong bg-muted text-foreground",
};

/** Labels are read at render time (not module-level constants) so they stay live when the language changes. */
export function categoryChipLabel(category: FilterCategory): string {
  const labels = t.session.filters;
  return { requests: labels.requests, acoes: labels.actions, console: labels.console }[category];
}

export function errorsChipLabel(): string {
  return t.session.filters.errors;
}

export function statusGroupLabel(group: StatusGroup): string {
  if (group === "failed") return t.requests.groups.failed;
  if (group === "pending") return t.requests.groups.pending;
  return group;
}

function Chip({
  active,
  tone,
  count,
  onClick,
  stretch = true,
  children,
}: {
  active: boolean;
  tone: string;
  count: number;
  onClick: () => void;
  /** Share the row's width equally (the main chip row); false keeps the chip at its natural size. */
  stretch?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-1 whitespace-nowrap rounded-full border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        stretch && "flex-1",
        active ? tone : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
      )}
    >
      {children}
      <span className="text-mono tabular-nums opacity-70">{count}</span>
    </button>
  );
}

export function TimelineToolbar({
  query,
  onQueryChange,
  categoryCounts,
  activeCategories,
  onToggleCategory,
  errorCount,
  onlyErrors,
  onToggleErrors,
  groupCounts,
  activeGroups,
  onToggleGroup,
  sort,
  onSortChange,
  hiddenBadge,
  clear,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  categoryCounts: Record<FilterCategory, number>;
  activeCategories: ReadonlySet<FilterCategory>;
  onToggleCategory: (category: FilterCategory) => void;
  errorCount: number;
  onlyErrors: boolean;
  onToggleErrors: () => void;
  groupCounts: Record<StatusGroup, number>;
  activeGroups: ReadonlySet<StatusGroup>;
  onToggleGroup: (group: StatusGroup) => void;
  sort: RequestSort;
  onSortChange: (sort: RequestSort) => void;
  hiddenBadge?: { count: number; open: boolean; onToggle: () => void };
  clear: { disabled: boolean; confirming: boolean; onClick: () => void };
}) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  // Status chips only exist for groups that have calls (or are already selected, so they can be turned off).
  const groupChips = STATUS_GROUPS.filter((group) => groupCounts[group] > 0 || activeGroups.has(group));
  // Things changed inside the panel; the button shows how many so a closed panel never hides an active filter.
  const advancedCount = activeGroups.size + (sort !== DEFAULT_SORT ? 1 : 0);

  const resetAdvanced = () => {
    for (const group of activeGroups) onToggleGroup(group);
    onSortChange(DEFAULT_SORT);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t.session.searchPlaceholder}
            className="w-full rounded-lg border border-border bg-card/60 py-1.5 pl-8 pr-8 text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground/60 focus:border-primary/50"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label={t.session.clearSearchAria}
              className="absolute right-2 top-1/2 flex h-4 w-4 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
            >
              <XIcon className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {hiddenBadge && <HiddenBadgeButton count={hiddenBadge.count} open={hiddenBadge.open} onToggle={hiddenBadge.onToggle} />}

        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          aria-label={t.requests.filtersButton}
          title={t.requests.filtersButton}
          className={cn(
            "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
            filtersOpen || advancedCount > 0
              ? "border-primary/40 bg-primary/12 text-primary"
              : "border-border text-muted-foreground hover:border-border-strong hover:text-foreground",
          )}
        >
          <FiltersIcon className="h-3.5 w-3.5" />
          {advancedCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-semibold leading-none text-primary-foreground">
              {advancedCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={clear.onClick}
          disabled={clear.disabled}
          aria-label={t.session.clearAria}
          title={t.session.clearAria}
          className={cn(
            "flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-30",
            clear.confirming
              ? "border-danger/40 bg-danger/15 text-danger"
              : "border-border text-muted-foreground hover:border-danger/30 hover:bg-danger/10 hover:text-danger",
          )}
        >
          <TrashIcon className="h-3.5 w-3.5" />
          {clear.confirming && t.session.confirmClear}
        </button>
      </div>

      <div className="flex flex-wrap gap-1">
        {FILTER_CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICON[category];
          return (
            <Chip
              key={category}
              active={activeCategories.has(category)}
              tone={CATEGORY_TONE[category]}
              count={categoryCounts[category]}
              onClick={() => onToggleCategory(category)}
            >
              <Icon className="h-3 w-3" />
              {categoryChipLabel(category)}
            </Chip>
          );
        })}
        <Chip active={onlyErrors} tone={ERRORS_TONE} count={errorCount} onClick={onToggleErrors}>
          <AlertOctagonIcon className="h-3 w-3" />
          {errorsChipLabel()}
        </Chip>
      </div>

      {filtersOpen && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card/40 p-3 animate-fade-in">
          {groupChips.length > 0 && (
            <section className="flex flex-col gap-1.5">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{t.requests.statusLabel}</h3>
              <div className="flex flex-wrap gap-1">
                {groupChips.map((group) => (
                  <Chip
                    key={group}
                    active={activeGroups.has(group)}
                    tone={GROUP_TONE[group]}
                    count={groupCounts[group]}
                    onClick={() => onToggleGroup(group)}
                    stretch={false}
                  >
                    {statusGroupLabel(group)}
                  </Chip>
                ))}
              </div>
            </section>
          )}

          <section className="flex flex-col gap-1.5">
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{t.requests.sortLabel}</h3>
            <div role="radiogroup" aria-label={t.requests.sortLabel} className="grid grid-cols-4 gap-0.5 rounded-lg border border-border bg-background/50 p-0.5">
              {SORTS.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={sort === option}
                  onClick={() => onSortChange(option)}
                  className={cn(
                    "truncate rounded-md px-1 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
                    sort === option ? "bg-primary/15 text-primary shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {t.requests.sort[option]}
                </button>
              ))}
            </div>
          </section>

          {advancedCount > 0 && (
            <button
              type="button"
              onClick={resetAdvanced}
              className="w-fit text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {t.requests.reset}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

import type { ComponentType, ReactNode, SVGProps } from "react";
import type { TimelineEvent, TimelineEventType } from "@/types/timeline-event";
import { formatClock, cn } from "@/lib/utils";
import { GlobeIcon, CompassIcon, PointerIcon, SendIcon, AlertOctagonIcon, AlertTriangleIcon, ClockIcon, EyeOffIcon } from "@/components/icons";
import { t } from "@/lib/i18n";
import { isErrorEvent } from "@/lib/timeline";
import { BADGE_TONE, MethodBadge, StatusPill, formatMs, statusTone } from "@/components/http-ui";
import type { Tone } from "@/components/http-ui";

type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const SLOW_REQUEST_MS = 1000;

const TYPE_META: Record<Exclude<TimelineEventType, "http">, { icon: IconType; tone: Tone }> = {
  navigation: { icon: GlobeIcon, tone: "blue" },
  "route-change": { icon: CompassIcon, tone: "blue" },
  click: { icon: PointerIcon, tone: "neutral" },
  submit: { icon: SendIcon, tone: "neutral" },
  "console-error": { icon: AlertOctagonIcon, tone: "danger" },
  "console-warn": { icon: AlertTriangleIcon, tone: "warning" },
};

/** Same footprint as the HTTP method badge, so every row lines up whatever its type. */
function IconBadge({ icon: Icon, tone }: { icon: IconType; tone: Tone }) {
  return (
    <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset", BADGE_TONE[tone])}>
      <Icon className="h-[15px] w-[15px]" />
    </span>
  );
}

function StatusColumn({ http, yieldToAction }: { http: NonNullable<TimelineEvent["http"]>; yieldToAction: boolean }) {
  const pending = http.status === null;
  const slow = http.durationMs !== undefined && http.durationMs >= SLOW_REQUEST_MS;
  return (
    <span className="flex shrink-0 flex-col items-end gap-1">
      {pending ? (
        <span className="flex h-6 items-center">
          <span className="h-3 w-3 animate-spin rounded-full border border-muted-foreground/30 border-t-primary" />
        </span>
      ) : (
        <StatusPill tone={statusTone(http.status as number)}>{http.status || "ERR"}</StatusPill>
      )}
      {http.durationMs !== undefined && (
        <span
          className={cn(
            "text-mono text-[10px] tabular-nums",
            slow ? "font-medium text-warning" : "text-muted-foreground/60",
            // On hover the "Ocultar" action takes this exact spot, so the two never overlap.
            yieldToAction && "transition-opacity group-hover:opacity-0",
          )}
        >
          {formatMs(http.durationMs)}
        </span>
      )}
    </span>
  );
}

/**
 * One row for every kind of event: a badge (HTTP method or an icon), the main text, the time underneath and —
 * for requests — status and duration on the right.
 */
export function TimelineItem({
  event,
  hidden,
  onSelect,
  onHide,
}: {
  event: TimelineEvent;
  /** True when the row matches a hide rule but is being shown anyway ("Mostrar na timeline"). */
  hidden?: boolean;
  onSelect?: (requestId: string) => void;
  /** Hides this request's route; offered on hover for HTTP rows. */
  onHide?: (path: string) => void;
}) {
  const { http } = event;
  const isHttp = event.type === "http" && !!http;
  const clickable = isHttp && !!event.requestId && !!onSelect;
  const isError = isErrorEvent(event);
  const canHide = isHttp && !!onHide && !hidden;

  let badge: ReactNode;
  let title: ReactNode;
  if (isHttp && http) {
    badge = <MethodBadge method={http.method} />;
    title = <span className="block truncate text-mono text-[13px] text-foreground/90">{http.path}</span>;
  } else {
    const meta = TYPE_META[event.type as Exclude<TimelineEventType, "http">];
    const clamp = event.type === "console-error" || event.type === "console-warn";
    badge = <IconBadge icon={meta.icon} tone={meta.tone} />;
    title = <span className={cn("block text-[13px] leading-snug text-foreground/90", clamp ? "line-clamp-2" : "truncate")}>{event.summary}</span>;
  }

  const content = (
    <>
      {badge}
      <span className="min-w-0 flex-1">
        {title}
        <span className="mt-0.5 flex items-center gap-1.5 text-mono text-[11px] tabular-nums text-muted-foreground/70">
          <ClockIcon className="h-3 w-3" />
          {formatClock(event.timestamp)}
          {hidden && (
            <span className="flex items-center gap-1 rounded bg-muted px-1 py-px text-[10px] text-muted-foreground">
              <EyeOffIcon className="h-2.5 w-2.5" />
              {t.hidden.hiddenTag}
            </span>
          )}
        </span>
      </span>
      {isHttp && http && <StatusColumn http={http} yieldToAction={canHide} />}
    </>
  );

  const rowClass = cn(
    "flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left transition-colors",
    isError ? "bg-danger/[0.07] ring-1 ring-inset ring-danger/25" : "",
    clickable && (isError ? "hover:bg-danger/[0.12]" : "hover:bg-muted/50"),
  );

  return (
    <li className={cn("group relative", hidden && "opacity-50")}>
      {clickable ? (
        <button
          type="button"
          onClick={() => onSelect!(event.requestId!)}
          className={cn(rowClass, "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50")}
        >
          {content}
        </button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}

      {canHide && http && onHide && (
        <button
          type="button"
          onClick={() => onHide(http.path)}
          aria-label={t.hidden.hideAria(http.path)}
          title={t.hidden.hideAria(http.path)}
          className="absolute bottom-[5px] right-2.5 flex h-4 items-center gap-1 rounded px-1 text-[10px] font-medium text-muted-foreground opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 group-hover:opacity-100"
        >
          <EyeOffIcon className="h-3 w-3" />
          {t.hidden.hideShort}
        </button>
      )}
    </li>
  );
}

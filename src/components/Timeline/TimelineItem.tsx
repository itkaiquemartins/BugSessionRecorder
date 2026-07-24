import type { ComponentType, ReactNode, SVGProps } from "react";
import type { TimelineEvent, TimelineEventType } from "@/types/timeline-event";
import { formatClock, cn } from "@/lib/utils";
import { GlobeIcon, CompassIcon, PointerIcon, SendIcon, AlertOctagonIcon, AlertTriangleIcon, ClockIcon } from "@/components/icons";

type Tone = "blue" | "neutral" | "success" | "warning" | "danger";
type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const TYPE_META: Record<Exclude<TimelineEventType, "http">, { icon: IconType; tone: Tone }> = {
  navigation: { icon: GlobeIcon, tone: "blue" },
  "route-change": { icon: CompassIcon, tone: "blue" },
  click: { icon: PointerIcon, tone: "neutral" },
  submit: { icon: SendIcon, tone: "neutral" },
  "console-error": { icon: AlertOctagonIcon, tone: "danger" },
  "console-warn": { icon: AlertTriangleIcon, tone: "warning" },
};

/** Methods long enough to overflow the fixed-size badge get shortened (DELETE -> DEL). */
function methodBadgeLabel(method: string): string {
  return method.length > 5 ? method.slice(0, 3) : method;
}

const BADGE_TONE: Record<Tone, string> = {
  blue: "bg-primary/12 text-primary ring-primary/20",
  neutral: "bg-muted text-muted-foreground ring-border-strong/60",
  success: "bg-success/12 text-success ring-success/20",
  warning: "bg-warning/12 text-warning ring-warning/25",
  danger: "bg-danger/12 text-danger ring-danger/25",
};

function methodTone(method: string): Tone {
  if (method === "GET") return "blue";
  if (method === "POST") return "success";
  if (method === "PUT" || method === "PATCH") return "warning";
  if (method === "DELETE") return "danger";
  return "neutral";
}

function statusTone(status: number): Tone {
  if (status === 0 || status >= 500) return "danger";
  if (status >= 400) return "warning";
  if (status >= 300) return "blue";
  return "success";
}

const STATUS_PILL: Record<Tone, string> = {
  blue: "bg-primary/15 text-primary ring-1 ring-inset ring-primary/30",
  neutral: "bg-muted text-foreground ring-1 ring-inset ring-border-strong",
  success: "bg-success/15 text-success ring-1 ring-inset ring-success/30",
  warning: "bg-warning/20 text-warning ring-1 ring-inset ring-warning/40",
  danger: "bg-danger/20 text-danger ring-1 ring-inset ring-danger/45",
};

/** A loud badge used specifically to make HTTP statuses stand out. */
function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-md px-2 py-1 text-[12px] font-bold leading-none tabular-nums text-mono",
        STATUS_PILL[tone],
      )}
    >
      {children}
    </span>
  );
}

function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
}

/** Renders an HTTP row: path on the left (method now lives in the badge), pending spinner or status pill on the right. */
function HttpRow({ http }: { http: NonNullable<TimelineEvent["http"]> }) {
  const pending = http.status === null;
  return (
    <div className="flex w-full items-center gap-2">
      <span className="min-w-0 flex-1 truncate text-mono text-[13px] text-foreground/90">{http.path}</span>
      {pending ? (
        <span className="flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground/70">
          <span className="h-3 w-3 animate-spin rounded-full border border-muted-foreground/30 border-t-primary" />
        </span>
      ) : (
        <span className="flex shrink-0 items-center gap-1.5">
          {http.durationMs !== undefined && (
            <span className="text-mono text-[10px] tabular-nums text-muted-foreground/60">{formatMs(http.durationMs)}</span>
          )}
          <StatusPill tone={statusTone(http.status as number)}>{http.status}</StatusPill>
        </span>
      )}
    </div>
  );
}

/** Resolves the badge tone/shape and rendered content. HTTP rows show the method (Swagger-style coloring) instead of an icon. */
function classify(event: TimelineEvent): { badge: ReactNode; badgeShape: "circle" | "pill"; tone: Tone; content: ReactNode } {
  if (event.type === "http") {
    const { http } = event;
    return {
      badge: (
        <span className="text-[10px] font-bold uppercase tracking-tight">
          {http ? methodBadgeLabel(http.method) : "?"}
        </span>
      ),
      badgeShape: "pill",
      tone: http ? methodTone(http.method) : "neutral",
      content: http ? <HttpRow http={http} /> : null,
    };
  }

  const base = TYPE_META[event.type];
  const clampable = event.type === "console-error" || event.type === "console-warn";
  return {
    badge: <base.icon className="h-[15px] w-[15px]" />,
    badgeShape: "circle",
    tone: base.tone,
    content: (
      <p className={cn("text-[13px] leading-snug text-foreground/90", clampable ? "line-clamp-2" : "truncate")}>
        {event.summary}
      </p>
    ),
  };
}

export function TimelineItem({
  event,
  isLast,
  onSelect,
}: {
  event: TimelineEvent;
  isLast: boolean;
  onSelect?: (requestId: string) => void;
}) {
  const { badge, badgeShape, tone, content } = classify(event);
  const clickable = event.type === "http" && !!event.requestId && !!onSelect;

  const body = (
    <>
      <div>{content}</div>
      <span className="mt-0.5 flex items-center gap-1 text-mono text-[11px] tabular-nums text-muted-foreground/70">
        <ClockIcon className="h-3 w-3" />
        {formatClock(event.timestamp)}
      </span>
    </>
  );

  return (
    <li className="group relative flex gap-3">
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center ring-1 ring-inset transition-transform group-hover:scale-105",
            badgeShape === "pill" ? "rounded-md" : "rounded-lg",
            BADGE_TONE[tone],
          )}
        >
          {badge}
        </span>
        {!isLast && <span className="my-1 w-px flex-1 bg-gradient-to-b from-border-strong/70 to-border/30" />}
      </div>
      {clickable ? (
        <button
          type="button"
          onClick={() => onSelect!(event.requestId!)}
          className="-mx-2 -mt-2 mb-3 min-w-0 flex-1 cursor-pointer rounded-md px-2 py-2 text-left transition-colors hover:bg-muted/50"
        >
          {body}
        </button>
      ) : (
        <div className="min-w-0 flex-1 pb-5">{body}</div>
      )}
    </li>
  );
}

import type { ComponentType, ReactNode, SVGProps } from "react";
import type { TimelineEvent, TimelineEventType } from "@/types/timeline-event";
import { formatClock, cn } from "@/lib/utils";
import {
  GlobeIcon,
  CompassIcon,
  PointerIcon,
  SendIcon,
  SwapIcon,
  AlertOctagonIcon,
  AlertTriangleIcon,
} from "@/components/icons";

type Tone = "blue" | "neutral" | "success" | "warning" | "danger";
type IconType = ComponentType<SVGProps<SVGSVGElement>>;

const TYPE_META: Record<TimelineEventType, { icon: IconType; tone: Tone }> = {
  navigation: { icon: GlobeIcon, tone: "blue" },
  "route-change": { icon: CompassIcon, tone: "blue" },
  click: { icon: PointerIcon, tone: "neutral" },
  submit: { icon: SendIcon, tone: "neutral" },
  http: { icon: SwapIcon, tone: "neutral" },
  "console-error": { icon: AlertOctagonIcon, tone: "danger" },
  "console-warn": { icon: AlertTriangleIcon, tone: "warning" },
};

const BADGE_TONE: Record<Tone, string> = {
  blue: "bg-primary/12 text-primary ring-primary/20",
  neutral: "bg-muted text-muted-foreground ring-border-strong/60",
  success: "bg-success/12 text-success ring-success/20",
  warning: "bg-warning/12 text-warning ring-warning/25",
  danger: "bg-danger/12 text-danger ring-danger/25",
};

const CHIP_TONE: Record<Tone, string> = {
  blue: "bg-primary/12 text-primary",
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success/14 text-success",
  warning: "bg-warning/14 text-warning",
  danger: "bg-danger/14 text-danger",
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

function Chip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span className={cn("shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold leading-none text-mono", CHIP_TONE[tone])}>
      {children}
    </span>
  );
}

const STATUS_PILL: Record<Tone, string> = {
  blue: "bg-primary/15 text-primary ring-1 ring-inset ring-primary/30",
  neutral: "bg-muted text-foreground ring-1 ring-inset ring-border-strong",
  success: "bg-success/15 text-success ring-1 ring-inset ring-success/30",
  warning: "bg-warning/20 text-warning ring-1 ring-inset ring-warning/40",
  danger: "bg-danger/20 text-danger ring-1 ring-inset ring-danger/45",
};

/** A louder version of Chip used specifically to make HTTP statuses stand out. */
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

/** Renders an HTTP row: method + path on the left, pending spinner or status pill on the right. */
function HttpRow({ http }: { http: NonNullable<TimelineEvent["http"]> }) {
  const pending = http.status === null;
  return (
    <div className="flex w-full items-center gap-2">
      <Chip tone={methodTone(http.method)}>{http.method}</Chip>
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

/** Resolves the icon-badge tone and rendered content, keeping the badge color in sync with HTTP method/status. */
function classify(event: TimelineEvent): { icon: IconType; tone: Tone; content: ReactNode } {
  const base = TYPE_META[event.type];

  if (event.type === "http" && event.http) {
    const { status } = event.http;
    // Pending rows stay blue; resolved rows take the status color (red on 5xx, etc).
    const tone: Tone = status === null ? "blue" : statusTone(status);
    return { icon: base.icon, tone, content: <HttpRow http={event.http} /> };
  }

  const clampable = event.type === "console-error" || event.type === "console-warn";
  return {
    icon: base.icon,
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
  const { icon: Icon, tone, content } = classify(event);
  const clickable = event.type === "http" && !!event.requestId && !!onSelect;

  const body = (
    <>
      <div>{content}</div>
      <span className="mt-0.5 block text-mono text-[11px] tabular-nums text-muted-foreground/70">
        {formatClock(event.timestamp)}
      </span>
    </>
  );

  return (
    <li className="group relative flex gap-3">
      <div className="flex flex-col items-center">
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset transition-transform group-hover:scale-105",
            BADGE_TONE[tone],
          )}
        >
          <Icon className="h-[15px] w-[15px]" />
        </span>
        {!isLast && <span className="my-1 w-px flex-1 bg-gradient-to-b from-border-strong/70 to-border/30" />}
      </div>
      {clickable ? (
        <button
          type="button"
          onClick={() => onSelect!(event.requestId!)}
          className="-mx-2 mb-4 min-w-0 flex-1 cursor-pointer rounded-lg px-2 py-1 text-left transition-colors hover:bg-muted/50"
        >
          {body}
        </button>
      ) : (
        <div className="min-w-0 flex-1 pb-4">{body}</div>
      )}
    </li>
  );
}

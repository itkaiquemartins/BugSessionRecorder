import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type Tone = "blue" | "neutral" | "success" | "warning" | "danger";

export const BADGE_TONE: Record<Tone, string> = {
  blue: "bg-primary/12 text-primary ring-primary/20",
  neutral: "bg-muted text-muted-foreground ring-border-strong/60",
  success: "bg-success/12 text-success ring-success/20",
  warning: "bg-warning/12 text-warning ring-warning/25",
  danger: "bg-danger/12 text-danger ring-danger/25",
};

export function methodTone(method: string): Tone {
  if (method === "GET") return "blue";
  if (method === "POST") return "success";
  if (method === "PUT" || method === "PATCH") return "warning";
  if (method === "DELETE") return "danger";
  return "neutral";
}

export function statusTone(status: number): Tone {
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
export function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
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

/** Methods long enough to overflow the fixed-size badge get shortened (DELETE -> DEL). */
export function methodBadgeLabel(method: string): string {
  return method.length > 5 ? method.slice(0, 3) : method;
}

/** Swagger-style colored method label, same size as the timeline's icon badges. */
export function MethodBadge({ method }: { method: string }) {
  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[10px] font-bold uppercase tracking-tight ring-1 ring-inset",
        BADGE_TONE[methodTone(method)],
      )}
    >
      {methodBadgeLabel(method)}
    </span>
  );
}

export function formatMs(ms: number): string {
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`;
}

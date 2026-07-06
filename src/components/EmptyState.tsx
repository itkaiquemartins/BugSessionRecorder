import type { ComponentType, SVGProps } from "react";

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border py-10 text-center">
      {Icon && (
        <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-muted/60 text-muted-foreground">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="max-w-[240px] text-xs leading-relaxed text-muted-foreground">{description}</p>
    </div>
  );
}

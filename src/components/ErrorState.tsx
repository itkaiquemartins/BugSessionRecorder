export function ErrorState({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 rounded-lg border border-danger/30 bg-danger/5 py-10 text-center">
      <p className="text-sm font-medium text-danger">{title}</p>
      <p className="max-w-[240px] text-xs text-muted-foreground">{description}</p>
    </div>
  );
}

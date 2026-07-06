import type { TimelineEvent } from "@/types/timeline-event";
import { TimelineItem } from "./TimelineItem";
import { EmptyState } from "@/components/EmptyState";
import { ActivityIcon } from "@/components/icons";

export function TimelineList({
  events,
  onSelectHttp,
}: {
  events: TimelineEvent[];
  onSelectHttp?: (requestId: string) => void;
}) {
  if (events.length === 0) {
    return (
      <EmptyState
        icon={ActivityIcon}
        title="Nenhum evento ainda"
        description="Interaja com a página para começar a gravar a sessão."
      />
    );
  }

  const ordered = [...events].sort((a, b) => a.timestamp - b.timestamp);

  return (
    <ul className="pl-0.5">
      {ordered.map((event, index) => (
        <TimelineItem
          key={event.id}
          event={event}
          isLast={index === ordered.length - 1}
          onSelect={onSelectHttp}
        />
      ))}
    </ul>
  );
}

import type { TimelineEvent } from "@/types/timeline-event";
import { TimelineItem } from "./TimelineItem";
import { EmptyState } from "@/components/EmptyState";
import { ActivityIcon } from "@/components/icons";
import { t } from "@/lib/i18n";

export function TimelineList({
  events,
  onSelectHttp,
}: {
  events: TimelineEvent[];
  onSelectHttp?: (requestId: string) => void;
}) {
  if (events.length === 0) {
    return (
      <EmptyState icon={ActivityIcon} title={t.session.emptyNoEventsTitle} description={t.session.emptyNoEventsDescription} />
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

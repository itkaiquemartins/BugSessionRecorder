import type { TimelineEvent } from "@/types/timeline-event";
import { TimelineItem } from "./TimelineItem";
import { EmptyState } from "@/components/EmptyState";
import { ActivityIcon } from "@/components/icons";
import { t } from "@/lib/i18n";

/** Renders events in the order given — the caller sorts. */
export function TimelineList({
  events,
  onSelectHttp,
  onHide,
  isHidden,
}: {
  events: TimelineEvent[];
  onSelectHttp?: (requestId: string) => void;
  onHide?: (path: string) => void;
  /** Marks rows that match a hide rule (only present in the list while "Mostrar na timeline" is on). */
  isHidden?: (event: TimelineEvent) => boolean;
}) {
  if (events.length === 0) {
    return (
      <EmptyState icon={ActivityIcon} title={t.session.emptyNoEventsTitle} description={t.session.emptyNoEventsDescription} />
    );
  }

  return (
    <ul className="flex flex-col gap-0.5">
      {events.map((event) => (
        <TimelineItem key={event.id} event={event} hidden={isHidden?.(event)} onSelect={onSelectHttp} onHide={onHide} />
      ))}
    </ul>
  );
}

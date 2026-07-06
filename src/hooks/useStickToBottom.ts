import { useCallback, useLayoutEffect, useRef } from "react";

const BOTTOM_THRESHOLD_PX = 32;

/**
 * Keeps a scrollable container pinned to the bottom as new content is appended —
 * like a chat/log view. Scrolling away from the bottom pauses auto-follow so the
 * user can read older entries in peace; scrolling back to the bottom resumes it.
 */
export function useStickToBottom<T>(dep: T) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stickRef = useRef(true);

  const onScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    stickRef.current = distanceFromBottom <= BOTTOM_THRESHOLD_PX;
  }, []);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || !stickRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [dep]);

  return { containerRef, onScroll };
}

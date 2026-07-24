import type { TimelineEventType } from "@/types/timeline-event";
import { t } from "@/lib/i18n";

export interface DomEventPayload {
  type: TimelineEventType;
  summary: string;
  details?: Record<string, unknown>;
}

type Emit = (payload: DomEventPayload) => void;

const MAX_SELECTOR_DEPTH = 4;

/**
 * Builds a short, human-readable CSS selector path for an element (e.g.
 * "form#cliente > div.card > button.save-btn"), stopping early at an id.
 * Not guaranteed globally unique — it's meant to help a developer locate the
 * element, not to be a robust query selector.
 */
function buildSelector(el: Element): string {
  const parts: string[] = [];
  let current: Element | null = el;
  for (let depth = 0; current && depth < MAX_SELECTOR_DEPTH; depth++) {
    let part = current.tagName.toLowerCase();
    if (current.id) {
      part += `#${current.id}`;
      parts.unshift(part);
      break;
    }
    const firstClass = current instanceof HTMLElement ? current.className.toString().trim().split(/\s+/)[0] : "";
    if (firstClass) part += `.${firstClass}`;
    parts.unshift(part);
    current = current.parentElement;
  }
  return parts.join(" > ");
}

function describeTarget(
  target: EventTarget | null,
  point?: { x: number; y: number },
): { label: string; details: Record<string, unknown> } {
  if (!(target instanceof Element)) {
    return { label: t.domEvents.genericElement, details: {} };
  }
  const clickable = target.closest("button, a, [role='button'], input[type='submit'], input[type='button']") ?? target;
  const text = (clickable.textContent ?? "").trim().slice(0, 80);
  const label = text || clickable.getAttribute("aria-label") || clickable.tagName.toLowerCase();
  return {
    label,
    details: {
      tag: clickable.tagName.toLowerCase(),
      id: clickable.id || undefined,
      className: clickable instanceof HTMLElement ? clickable.className || undefined : undefined,
      selector: buildSelector(clickable),
      position: point,
      page: window.location.pathname,
    },
  };
}

export function attachDomListeners(emit: Emit): () => void {
  const onClick = (event: MouseEvent) => {
    const { label, details } = describeTarget(event.target, { x: event.clientX, y: event.clientY });
    emit({ type: "click", summary: t.domEvents.clickLabel(label), details });
  };

  const onSubmit = (event: SubmitEvent) => {
    const form = event.target instanceof HTMLFormElement ? event.target : null;
    emit({
      type: "submit",
      summary: t.domEvents.submitLabel(form?.id),
      details: {
        formId: form?.id || undefined,
        action: form?.action || undefined,
        page: window.location.pathname,
      },
    });
  };

  emit({
    type: "navigation",
    summary: t.domEvents.pageLoaded,
    details: {
      url: window.location.href,
      title: document.title,
      resolution: `${window.screen.width}x${window.screen.height}`,
    },
  });

  let lastUrl = window.location.href;
  const notifyRouteChange = () => {
    if (window.location.href === lastUrl) return;
    lastUrl = window.location.href;
    emit({ type: "route-change", summary: t.domEvents.routeChange(window.location.pathname), details: { url: window.location.href } });
  };

  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;
  history.pushState = function (...args: Parameters<typeof history.pushState>) {
    originalPushState.apply(history, args);
    notifyRouteChange();
  };
  history.replaceState = function (...args: Parameters<typeof history.replaceState>) {
    originalReplaceState.apply(history, args);
    notifyRouteChange();
  };
  window.addEventListener("popstate", notifyRouteChange);

  document.addEventListener("click", onClick, { capture: true, passive: true });
  document.addEventListener("submit", onSubmit, { capture: true });

  return () => {
    document.removeEventListener("click", onClick, { capture: true });
    document.removeEventListener("submit", onSubmit, { capture: true });
    window.removeEventListener("popstate", notifyRouteChange);
    history.pushState = originalPushState;
    history.replaceState = originalReplaceState;
  };
}

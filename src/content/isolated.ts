import { attachDomListeners } from "./dom-events";
import { isBridgeMessage } from "./network-bridge";
import type { ExtensionMessage, SessionSummary } from "@/types/messages";
import { t } from "@/lib/i18n";

const MAIN_WORLD_HANDSHAKE_TIMEOUT_MS = 1500;

function sendToBackground(message: ExtensionMessage): void {
  chrome.runtime.sendMessage(message).catch(() => {
    // Background may not be ready yet (extension just installed/updated); safe to drop.
  });
}

async function isCurrentOriginMonitored(): Promise<boolean> {
  try {
    const summary = (await chrome.runtime.sendMessage({ kind: "get-session-summary" } satisfies ExtensionMessage)) as
      | SessionSummary
      | undefined;
    return summary?.isMonitored ?? false;
  } catch {
    return false;
  }
}

function waitForMainWorldReady(): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), MAIN_WORLD_HANDSHAKE_TIMEOUT_MS);
    const onMessage = (event: MessageEvent) => {
      if (isBridgeMessage(event.data) && event.data.kind === "ready") {
        clearTimeout(timer);
        window.removeEventListener("message", onMessage);
        resolve(true);
      }
    };
    window.addEventListener("message", onMessage);
  });
}

function bridgeRequestsToBackground(): void {
  window.addEventListener("message", (event) => {
    if (event.source !== window || !isBridgeMessage(event.data)) return;
    const data = event.data;

    if (data.kind === "request") {
      sendToBackground({
        kind: "capture-request",
        request: {
          method: data.method,
          url: data.url,
          headers: data.headers,
          queryParams: data.queryParams,
          body: data.body,
          timestamp: data.timestamp,
        },
        tempRequestKey: data.requestKey,
      });
    } else if (data.kind === "response") {
      sendToBackground({
        kind: "capture-response",
        tempRequestKey: data.requestKey,
        response: {
          status: data.status,
          statusText: data.statusText,
          headers: data.headers,
          body: data.body,
          durationMs: data.durationMs,
          timestamp: data.timestamp,
        },
      });
    } else if (data.kind === "console") {
      sendToBackground({ kind: "capture-console", level: data.level, message: data.message, stack: data.stack });
    }
  });
}

async function init(): Promise<void> {
  // Attach the bridge + handshake listeners synchronously, FIRST — before any
  // await. Main-world posts "ready" immediately at document_start; if our
  // listener isn't attached yet when that postMessage is delivered, the event
  // is dropped forever (never redelivered). The isCurrentOriginMonitored()
  // round-trip to the background is exactly the kind of async gap that can
  // lose it, causing a false "capture unavailable" warning even though
  // capture actually works fine afterwards. Background re-validates the
  // monitored origin on every message anyway, so it's safe to attach these
  // unconditionally before knowing the monitored status.
  const mainWorldReadyPromise = waitForMainWorldReady();
  bridgeRequestsToBackground();

  const monitored = await isCurrentOriginMonitored();
  if (!monitored) return;

  const mainWorldReady = await mainWorldReadyPromise;
  if (!mainWorldReady) {
    sendToBackground({
      kind: "capture-event",
      eventType: "console-warn",
      summary: t.session.mainWorldWarning,
      details: { reason: "main-world-not-injected" },
    });
  }

  attachDomListeners((payload) => {
    sendToBackground({ kind: "capture-event", eventType: payload.type, summary: payload.summary, details: payload.details });
  });
}

void init();

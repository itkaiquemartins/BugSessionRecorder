/**
 * Contract for postMessage traffic between the MAIN-world script (which can
 * see the page's real fetch/XHR/console) and the ISOLATED-world content
 * script (which can talk to the background service worker). Window messages
 * are the only channel available between the two worlds.
 */
export const BRIDGE_CHANNEL = "__bsr_bridge__";

export type BridgeMessage =
  | { channel: typeof BRIDGE_CHANNEL; kind: "ready" }
  | {
      channel: typeof BRIDGE_CHANNEL;
      kind: "request";
      requestKey: string;
      method: string;
      url: string;
      headers: Record<string, string>;
      queryParams: Record<string, string>;
      body: unknown;
      timestamp: number;
    }
  | {
      channel: typeof BRIDGE_CHANNEL;
      kind: "response";
      requestKey: string;
      status: number;
      statusText: string;
      headers: Record<string, string>;
      body: unknown;
      durationMs: number;
      timestamp: number;
    }
  | { channel: typeof BRIDGE_CHANNEL; kind: "console"; level: "error" | "warn"; message: string; stack?: string };

export function postBridgeMessage(message: BridgeMessage): void {
  window.postMessage(message, window.location.origin === "null" ? "*" : window.location.origin);
}

export function isBridgeMessage(data: unknown): data is BridgeMessage {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { channel?: unknown }).channel === BRIDGE_CHANNEL
  );
}

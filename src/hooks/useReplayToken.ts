import { useCallback, useEffect, useState } from "react";
import type { ExtensionMessage } from "@/types/messages";

async function sendMessage<T>(message: ExtensionMessage): Promise<T> {
  return chrome.runtime.sendMessage(message) as Promise<T>;
}

export function useReplayToken() {
  const [token, setTokenState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      const stored = await sendMessage<string | null>({ kind: "get-replay-token" });
      setTokenState(stored);
      setLoading(false);
    })();
  }, []);

  const saveToken = useCallback(async (next: string) => {
    await sendMessage({ kind: "set-replay-token", token: next });
    setTokenState(next.trim() || null);
  }, []);

  return { token, loading, saveToken };
}

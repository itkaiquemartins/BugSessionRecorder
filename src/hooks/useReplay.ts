import { useCallback, useEffect, useState } from "react";
import { ReplaySettingsService } from "@/services/ReplaySettingsService";
import type { ExtensionMessage, ReplayResult } from "@/types/messages";

export interface ReplayOutcome {
  origin: string;
  data: ReplayResult;
}

async function sendMessage<T>(message: ExtensionMessage): Promise<T> {
  return chrome.runtime.sendMessage(message) as Promise<T>;
}

/** Everything the "Executar em" block needs: saved environments, running one request against one, and the result. */
export function useReplay(requestId: string) {
  const [environments, setEnvironments] = useState<string[]>([]);
  const [running, setRunning] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ReplayOutcome | null>(null);
  const [siteToken, setSiteToken] = useState<string | null>(null);
  const [useSiteToken, setUseSiteToken] = useState(false);

  useEffect(() => {
    void ReplaySettingsService.getEnvironments().then(setEnvironments);
  }, []);

  useEffect(() => {
    setOutcome(null);
    setSiteToken(null);
    setUseSiteToken(false);
    void sendMessage<string | null>({ kind: "get-request-auth-token", requestId }).then((token) => setSiteToken(token ?? null));
  }, [requestId]);

  // Not cleared on unmount: leaving this view (e.g. to Settings) unmounts it, which would wipe the flag
  // right before Settings reads it.
  useEffect(() => {
    void sendMessage({ kind: "set-site-token-active", active: useSiteToken });
  }, [useSiteToken]);

  const run = useCallback(
    async (origin: string) => {
      setRunning(origin);
      setOutcome(null);
      try {
        const data = await sendMessage<ReplayResult>({
          kind: "replay-request",
          requestId,
          targetOrigin: origin,
          overrideToken: useSiteToken && siteToken ? siteToken : undefined,
        });
        setOutcome({ origin, data });
      } finally {
        setRunning(null);
      }
    },
    [requestId, useSiteToken, siteToken],
  );

  /** Saves a new environment and runs against it right away. Returns false when the address isn't valid. */
  const addAndRun = useCallback(
    async (input: string) => {
      const origin = await ReplaySettingsService.addEnvironment(input);
      if (!origin) return false;
      setEnvironments(await ReplaySettingsService.getEnvironments());
      void run(origin);
      return true;
    },
    [run],
  );

  const remove = useCallback(async (origin: string) => {
    await ReplaySettingsService.removeEnvironment(origin);
    setEnvironments(await ReplaySettingsService.getEnvironments());
    setOutcome((current) => (current?.origin === origin ? null : current));
  }, []);

  const dismissOutcome = useCallback(() => setOutcome(null), []);

  return { environments, running, outcome, siteToken, useSiteToken, setUseSiteToken, run, addAndRun, remove, dismissOutcome };
}

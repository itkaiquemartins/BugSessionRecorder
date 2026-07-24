import { useCallback, useRef, useState } from "react";
import { t } from "@/lib/i18n";

/**
 * Captures via navigator.mediaDevices.getDisplayMedia + MediaRecorder — chrome.tabCapture
 * doesn't work from a side panel (Chrome never grants activeTab to side panel
 * interactions, see crbug.com/40926394). getDisplayMedia shows Chrome's native
 * "share a tab/window" picker instead, but actually works here. Stopping finalizes
 * and downloads the recording as a single .webm — there's no resume-after-pause;
 * "pause" in the UI means "stop and save".
 */
export function useScreenRecording() {
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const intervalRef = useRef<number | null>(null);

  const teardown = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    recorderRef.current = null;
    setRecording(false);
    setElapsedMs(0);
  }, []);

  const start = useCallback(async () => {
    setError(null);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    } catch (err) {
      // User dismissed the "share a tab" picker — not a real error, just no-op.
      if (err instanceof Error && err.name === "NotAllowedError") return;
      setError(err instanceof Error ? err.message : t.recording.notCapturable);
      return;
    }
    streamRef.current = stream;
    chunksRef.current = [];

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.recording.startFailed);
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      return;
    }

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onerror = () => {
      setError(t.recording.interrupted);
      teardown();
    };
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: "video/webm" });
      const url = URL.createObjectURL(blob);
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      void chrome.downloads.download({ url, filename: `bug-recording-${timestamp}.webm`, saveAs: false });
      teardown();
    };
    recorderRef.current = recorder;
    recorder.start();

    // Covers the user stopping via Chrome's native "Stop sharing" bar instead of our button.
    stream.getVideoTracks()[0]?.addEventListener("ended", () => recorderRef.current?.stop());

    startedAtRef.current = Date.now();
    setElapsedMs(0);
    setRecording(true);
    intervalRef.current = window.setInterval(() => setElapsedMs(Date.now() - startedAtRef.current), 250);
  }, [teardown]);

  const stop = useCallback(() => {
    recorderRef.current?.stop();
  }, []);

  return { recording, elapsedMs, error, start, stop };
}

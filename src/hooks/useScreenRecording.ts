import { useCallback, useRef, useState } from "react";
import { t } from "@/lib/i18n";

async function acquireMicrophone(): Promise<MediaStream | null> {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
  } catch {
    return null;
  }
}

function pickMimeType(withAudio: boolean): string {
  const candidates = withAudio
    ? ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]
    : ["video/webm;codecs=vp9", "video/webm"];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "video/webm";
}

/**
 * The recorded stream is the screen's video plus ONE audio track. When both the tab's own sound and the
 * microphone are present they are mixed through an AudioContext, since MediaRecorder keeps only a single track.
 */
function buildRecordingStream(display: MediaStream, microphone: MediaStream | null): { stream: MediaStream; audioContext: AudioContext | null } {
  const video = display.getVideoTracks();
  const sources: MediaStream[] = [];
  if (display.getAudioTracks().length > 0) sources.push(new MediaStream(display.getAudioTracks()));
  if (microphone) sources.push(microphone);

  if (sources.length === 0) return { stream: new MediaStream(video), audioContext: null };
  if (sources.length === 1) return { stream: new MediaStream([...video, ...sources[0].getAudioTracks()]), audioContext: null };

  const audioContext = new AudioContext();
  const destination = audioContext.createMediaStreamDestination();
  for (const source of sources) audioContext.createMediaStreamSource(source).connect(destination);
  return { stream: new MediaStream([...video, ...destination.stream.getAudioTracks()]), audioContext };
}

/**
 * Captures via navigator.mediaDevices.getDisplayMedia + MediaRecorder — chrome.tabCapture
 * doesn't work from a side panel (Chrome never grants activeTab to side panel
 * interactions, see crbug.com/40926394). getDisplayMedia shows Chrome's native
 * "share a tab/window" picker instead, but actually works here. Its "share tab audio" checkbox
 * brings in the page's sound; the microphone (chosen each time a recording starts) adds the user's voice.
 * Stopping finalizes and downloads the recording as a single .webm — there's no
 * resume-after-pause; "pause" in the UI means "stop and save".
 */
export function useScreenRecording() {
  const [recording, setRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [microphoneOn, setMicrophoneOn] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const microphoneRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const intervalRef = useRef<number | null>(null);

  const teardown = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    microphoneRef.current?.getTracks().forEach((track) => track.stop());
    void audioContextRef.current?.close();
    streamRef.current = null;
    microphoneRef.current = null;
    audioContextRef.current = null;
    recorderRef.current = null;
    setRecording(false);
    setMicrophoneOn(false);
    setElapsedMs(0);
  }, []);

  const start = useCallback(async ({ microphone: withMicrophone }: { microphone: boolean }) => {
    setError(null);

    // Must run first: getDisplayMedia needs the click's user activation, which a microphone prompt would consume.
    let display: MediaStream;
    try {
      display = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    } catch (err) {
      // User dismissed the "share a tab" picker — not a real error, just no-op.
      if (err instanceof Error && err.name === "NotAllowedError") return;
      setError(err instanceof Error ? err.message : t.recording.notCapturable);
      return;
    }
    streamRef.current = display;
    chunksRef.current = [];

    let microphone: MediaStream | null = null;
    let micWarning: string | null = null;
    if (withMicrophone) {
      microphone = await acquireMicrophone();
      // The recording still works without a voice track; just tell the user why it's silent.
      if (!microphone) micWarning = t.recording.micUnavailable;
    }
    microphoneRef.current = microphone;

    const { stream, audioContext } = buildRecordingStream(display, microphone);
    audioContextRef.current = audioContext;

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: pickMimeType(stream.getAudioTracks().length > 0) });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.recording.startFailed);
      teardown();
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
    display.getVideoTracks()[0]?.addEventListener("ended", () => recorderRef.current?.stop());

    startedAtRef.current = Date.now();
    setElapsedMs(0);
    setRecording(true);
    setMicrophoneOn(microphone !== null);
    if (micWarning) setError(micWarning);
    intervalRef.current = window.setInterval(() => setElapsedMs(Date.now() - startedAtRef.current), 250);
  }, [teardown]);

  const stop = useCallback(() => {
    recorderRef.current?.stop();
  }, []);

  return { recording, elapsedMs, error, microphoneOn, start, stop };
}

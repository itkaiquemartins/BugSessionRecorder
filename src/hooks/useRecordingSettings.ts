import { useCallback, useEffect, useState } from "react";
import { RecordingSettingsService } from "@/services/RecordingSettingsService";

export function useRecordingSettings() {
  const [microphone, setMicrophoneState] = useState(false);

  useEffect(() => {
    void RecordingSettingsService.getMicrophone().then(setMicrophoneState);
  }, []);

  const setMicrophone = useCallback(async (enabled: boolean) => {
    setMicrophoneState(enabled);
    await RecordingSettingsService.setMicrophone(enabled);
  }, []);

  return { microphone, setMicrophone };
}

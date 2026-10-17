const MICROPHONE_KEY = "bsr_record_microphone";

/** Remembers the last microphone choice made when starting a recording. Off until the user opts in. */
export const RecordingSettingsService = {
  async getMicrophone(): Promise<boolean> {
    const stored = await chrome.storage.local.get(MICROPHONE_KEY);
    return (stored[MICROPHONE_KEY] as boolean | undefined) ?? false;
  },

  async setMicrophone(enabled: boolean): Promise<void> {
    await chrome.storage.local.set({ [MICROPHONE_KEY]: enabled });
  },
};

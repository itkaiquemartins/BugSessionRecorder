export type SessionStatus = "recording" | "stopped";

export interface SessionInfo {
  id: string;
  startedAt: number;
  endedAt: number | null;
  url: string;
  title: string;
  browser: string;
  browserVersion: string;
  os: string;
  resolution: string;
  status: SessionStatus;
}

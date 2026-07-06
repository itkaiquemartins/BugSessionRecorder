export interface ConsoleEntryRecord {
  id: string;
  sessionId: string;
  level: "error" | "warn";
  message: string;
  stack?: string;
  timestamp: number;
}

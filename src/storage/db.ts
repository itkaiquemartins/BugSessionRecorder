import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { SessionInfo } from "@/types/session";
import type { TimelineEvent } from "@/types/timeline-event";
import type { HttpRequestRecord, HttpResponseRecord } from "@/types/http";
import type { ConsoleEntryRecord } from "@/types/console-entry";

interface BugRecorderDB extends DBSchema {
  sessions: {
    key: string;
    value: SessionInfo;
    indexes: { "by-startedAt": number };
  };
  events: {
    key: string;
    value: TimelineEvent;
    indexes: { "by-sessionId": string };
  };
  requests: {
    key: string;
    value: HttpRequestRecord;
    indexes: { "by-sessionId": string };
  };
  responses: {
    key: string;
    value: HttpResponseRecord;
    indexes: { "by-sessionId": string; "by-requestId": string };
  };
  console: {
    key: string;
    value: ConsoleEntryRecord;
    indexes: { "by-sessionId": string };
  };
}

const DB_NAME = "bug-session-recorder";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<BugRecorderDB>> | null = null;

export function getDb(): Promise<IDBPDatabase<BugRecorderDB>> {
  if (!dbPromise) {
    dbPromise = openDB<BugRecorderDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const sessions = db.createObjectStore("sessions", { keyPath: "id" });
        sessions.createIndex("by-startedAt", "startedAt");

        const events = db.createObjectStore("events", { keyPath: "id" });
        events.createIndex("by-sessionId", "sessionId");

        const requests = db.createObjectStore("requests", { keyPath: "id" });
        requests.createIndex("by-sessionId", "sessionId");

        const responses = db.createObjectStore("responses", { keyPath: "id" });
        responses.createIndex("by-sessionId", "sessionId");
        responses.createIndex("by-requestId", "requestId");

        const consoleStore = db.createObjectStore("console", { keyPath: "id" });
        consoleStore.createIndex("by-sessionId", "sessionId");
      },
    });
  }
  return dbPromise;
}

export type { BugRecorderDB };

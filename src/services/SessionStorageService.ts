import type { IDBPTransaction } from "idb";
import { getDb, type BugRecorderDB } from "@/storage/db";
import type { SessionInfo } from "@/types/session";
import type { TimelineEvent } from "@/types/timeline-event";
import type { HttpRequestRecord, HttpResponseRecord } from "@/types/http";
import type { ConsoleEntryRecord } from "@/types/console-entry";

const MAX_RETAINED_SESSIONS = 20;

function makeId(): string {
  return crypto.randomUUID();
}

export const SessionStorageService = {
  makeId,

  async createSession(session: SessionInfo): Promise<void> {
    const db = await getDb();
    await db.put("sessions", session);
    await pruneOldSessions();
  },

  async updateSession(session: SessionInfo): Promise<void> {
    const db = await getDb();
    await db.put("sessions", session);
  },

  async getSession(id: string): Promise<SessionInfo | undefined> {
    const db = await getDb();
    return db.get("sessions", id);
  },

  async getLatestSession(): Promise<SessionInfo | undefined> {
    const db = await getDb();
    const all = await db.getAllFromIndex("sessions", "by-startedAt");
    return all.at(-1);
  },

  async addEvent(event: TimelineEvent): Promise<void> {
    const db = await getDb();
    await db.put("events", event);
  },

  async getEvent(id: string): Promise<TimelineEvent | undefined> {
    const db = await getDb();
    return db.get("events", id);
  },

  async updateEvent(event: TimelineEvent): Promise<void> {
    const db = await getDb();
    await db.put("events", event);
  },

  async getEvents(sessionId: string): Promise<TimelineEvent[]> {
    const db = await getDb();
    const events = await db.getAllFromIndex("events", "by-sessionId", sessionId);
    return events.sort((a, b) => a.timestamp - b.timestamp);
  },

  async addRequest(request: HttpRequestRecord): Promise<void> {
    const db = await getDb();
    await db.put("requests", request);
  },

  async getRequests(sessionId: string): Promise<HttpRequestRecord[]> {
    const db = await getDb();
    return db.getAllFromIndex("requests", "by-sessionId", sessionId);
  },

  async getRequest(id: string): Promise<HttpRequestRecord | undefined> {
    const db = await getDb();
    return db.get("requests", id);
  },

  async getResponseByRequestId(requestId: string): Promise<HttpResponseRecord | undefined> {
    const db = await getDb();
    return db.getFromIndex("responses", "by-requestId", requestId);
  },

  async addResponse(response: HttpResponseRecord): Promise<void> {
    const db = await getDb();
    await db.put("responses", response);
  },

  async getResponses(sessionId: string): Promise<HttpResponseRecord[]> {
    const db = await getDb();
    return db.getAllFromIndex("responses", "by-sessionId", sessionId);
  },

  async addConsoleEntry(entry: ConsoleEntryRecord): Promise<void> {
    const db = await getDb();
    await db.put("console", entry);
  },

  async getConsoleEntries(sessionId: string): Promise<ConsoleEntryRecord[]> {
    const db = await getDb();
    return db.getAllFromIndex("console", "by-sessionId", sessionId);
  },

  /** Deletes a session and all of its events/requests/responses/console entries (used by "limpar histórico"). */
  async deleteSession(sessionId: string): Promise<void> {
    const db = await getDb();
    const tx = db.transaction(["sessions", "events", "requests", "responses", "console"], "readwrite");
    await deleteSessionData(tx, sessionId);
    await tx.done;
  },
};

type WriteTx = IDBPTransaction<BugRecorderDB, ("sessions" | "events" | "requests" | "responses" | "console")[], "readwrite">;

async function deleteSessionData(tx: WriteTx, sessionId: string): Promise<void> {
  await tx.objectStore("sessions").delete(sessionId);
  for (const storeName of ["events", "requests", "responses", "console"] as const) {
    const store = tx.objectStore(storeName);
    const index = store.index("by-sessionId");
    let cursor = await index.openCursor(sessionId);
    while (cursor) {
      await cursor.delete();
      cursor = await cursor.continue();
    }
  }
}

async function pruneOldSessions(): Promise<void> {
  const db = await getDb();
  const allSessions = await db.getAllFromIndex("sessions", "by-startedAt");
  const excess = allSessions.length - MAX_RETAINED_SESSIONS;
  if (excess <= 0) return;

  const toDelete = allSessions.slice(0, excess);
  const tx = db.transaction(["sessions", "events", "requests", "responses", "console"], "readwrite");
  for (const session of toDelete) {
    await deleteSessionData(tx, session.id);
  }
  await tx.done;
}

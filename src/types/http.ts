export interface HttpRequestRecord {
  id: string;
  sessionId: string;
  method: string;
  url: string;
  headers: Record<string, string>;
  queryParams: Record<string, string>;
  body: unknown;
  timestamp: number;
}

export interface HttpResponseRecord {
  id: string;
  requestId: string;
  sessionId: string;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: unknown;
  durationMs: number;
  timestamp: number;
}

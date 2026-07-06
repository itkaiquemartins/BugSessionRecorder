const SENSITIVE_HEADER_NAMES = new Set(["authorization", "cookie", "set-cookie", "proxy-authorization"]);
const SENSITIVE_KEY_PATTERN = /password|token|secret|apikey|api_key/i;
const REDACTED = "[REDACTED]";

export function sanitizeHeaders(headers: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(headers)) {
    result[key] = SENSITIVE_HEADER_NAMES.has(key.toLowerCase()) ? REDACTED : value;
  }
  return result;
}

export function sanitizeBody(body: unknown): unknown {
  if (body == null) return body;
  if (typeof body === "string") {
    return sanitizeString(body);
  }
  if (Array.isArray(body)) {
    return body.map(sanitizeBody);
  }
  if (typeof body === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
      result[key] = SENSITIVE_KEY_PATTERN.test(key) ? REDACTED : sanitizeBody(value);
    }
    return result;
  }
  return body;
}

function sanitizeString(value: string): string {
  try {
    const parsed = JSON.parse(value);
    return JSON.stringify(sanitizeBody(parsed));
  } catch {
    return value;
  }
}

/** Redacts password-type inputs before a form/click payload is ever sent to the background. */
export function sanitizeFormFields(fields: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(fields)) {
    result[key] = SENSITIVE_KEY_PATTERN.test(key) ? REDACTED : value;
  }
  return result;
}

import { CopyButton } from "@/components/CopyButton";
import { t } from "@/lib/i18n";

function escapeHtml(input: string): string {
  return input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Pretty-prints a JSON string/object; returns null for empty and the raw string when it isn't JSON. */
function prettify(value: unknown): { text: string; isJson: boolean } | null {
  if (value == null || value === "") return null;

  let parsed: unknown = value;
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value);
    } catch {
      return { text: value, isJson: false };
    }
  }
  try {
    return { text: JSON.stringify(parsed, null, 2), isJson: true };
  } catch {
    return { text: String(value), isJson: false };
  }
}

const TOKEN_RE = /("(?:\\.|[^"\\])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

function highlight(json: string): string {
  return escapeHtml(json).replace(TOKEN_RE, (match) => {
    let cls = "text-warning"; // number
    if (/^&quot;|^"/.test(match) || match.startsWith("&quot;")) {
      cls = /:\s*$/.test(match) ? "text-primary" : "text-success";
    } else if (/^(true|false)$/.test(match)) {
      cls = "text-danger";
    } else if (match === "null") {
      cls = "text-muted-foreground";
    }
    return `<span class="${cls}">${match}</span>`;
  });
}

export function JsonBlock({ value }: { value: unknown }) {
  const result = prettify(value);

  if (!result) {
    return <p className="rounded-lg border border-border bg-background/60 px-3 py-2 text-xs text-muted-foreground">{t.jsonBlock.empty}</p>;
  }

  return (
    <div className="relative">
      <pre className="max-h-64 overflow-auto rounded-lg border border-border bg-background/60 p-3 pr-9 text-mono text-[11.5px] leading-relaxed text-foreground/90">
        {result.isJson ? (
          <code dangerouslySetInnerHTML={{ __html: highlight(result.text) }} />
        ) : (
          <code className="whitespace-pre-wrap break-words">{result.text}</code>
        )}
      </pre>
      <CopyButton text={result.text} label={t.jsonBlock.copyJson} className="absolute right-2 top-2" />
    </div>
  );
}

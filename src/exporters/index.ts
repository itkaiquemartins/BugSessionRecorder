import type { Exporter } from "./Exporter";
import { JsonExporter } from "./JsonExporter";
import { HtmlExporter } from "./HtmlExporter";

/**
 * Strategy registry. Add new formats here (HAR, Postman, Markdown, ...)
 * without touching ExportService or the exporters that already exist.
 */
export const exporterRegistry: Record<string, Exporter> = {
  [JsonExporter.id]: JsonExporter,
  [HtmlExporter.id]: HtmlExporter,
};

export function getExporter(id: string): Exporter {
  const exporter = exporterRegistry[id];
  if (!exporter) throw new Error(`Unknown exporter: ${id}`);
  return exporter;
}

export { JsonExporter, HtmlExporter };
export type { Exporter, ExporterFile } from "./Exporter";

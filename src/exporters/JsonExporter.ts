import type { Exporter, ExporterFile } from "./Exporter";
import type { ExportPackage } from "@/types/export-package";

export const JsonExporter: Exporter = {
  id: "json",
  label: "JSON",
  build(pkg: ExportPackage): ExporterFile[] {
    return [
      { path: "bug-session/report.json", contents: JSON.stringify(pkg.report, null, 2) },
      { path: "bug-session/timeline.json", contents: JSON.stringify(pkg.timeline, null, 2) },
      { path: "bug-session/session.json", contents: JSON.stringify(pkg.session, null, 2) },
      { path: "bug-session/requests.json", contents: JSON.stringify(pkg.requests, null, 2) },
      { path: "bug-session/responses.json", contents: JSON.stringify(pkg.responses, null, 2) },
      { path: "bug-session/console.json", contents: JSON.stringify(pkg.console, null, 2) },
    ];
  },
};

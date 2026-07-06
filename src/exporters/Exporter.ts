import type { ExportPackage } from "@/types/export-package";

export interface ExporterFile {
  path: string;
  contents: string;
}

/** Strategy interface: every export format implements this and gets registered in exporters/index.ts. */
export interface Exporter {
  readonly id: string;
  readonly label: string;
  build(pkg: ExportPackage): ExporterFile[];
}

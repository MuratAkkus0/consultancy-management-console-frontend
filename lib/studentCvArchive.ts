import PizZip from "pizzip";
import type { ApiDocument } from "@/lib/api/documents";

function safeName(name: string): string {
  return name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "_").trim().slice(0, 100) || "belge";
}

export async function createStudentCvArchive(
  pdf: ArrayBuffer,
  documents: ApiDocument[],
  loadDocument: (id: string) => Promise<ArrayBuffer>,
): Promise<ArrayBuffer> {
  const zip = new PizZip();
  zip.file("Lebenslauf.pdf", pdf);
  const used = new Set<string>();
  for (const document of documents) {
    const base = safeName(document.documentName || document.documentType?.name || document.id);
    let name = base;
    let counter = 2;
    while (used.has(name.toLowerCase())) name = `${counter++}-${base}`;
    used.add(name.toLowerCase());
    zip.file(`Belgeler/${name}`, await loadDocument(document.id));
  }
  return zip.generate({ type: "arraybuffer", compression: "DEFLATE" });
}

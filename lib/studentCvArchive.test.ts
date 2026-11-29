import PizZip from "pizzip";
import { createStudentCvArchive } from "./studentCvArchive";
import type { ApiDocument } from "./api/documents";

const bytes = (text: string) => Uint8Array.from(Buffer.from(text)).buffer;

function document(id: string, name: string): ApiDocument {
  return {
    id, documentName: name, studentId: "student-1", documentTypeId: "type-1",
    status: "approved", reviewStatus: "accepted", mimeType: "application/pdf",
    sizeBytes: 3, createdAt: "2026-10-15", updatedAt: "2026-10-15",
    documentType: { id: "type-1", code: "certificate", name: "Certificate" },
  };
}

it("puts the Lebenslauf and only the chosen files into the ZIP, preserving duplicate names", async () => {
  const loadDocument = jest.fn(async (id: string) => bytes(id));
  const archive = await createStudentCvArchive(
    bytes("PDF"),
    [document("one", "Zertifikat.pdf"), document("two", "Zertifikat.pdf")],
    loadDocument,
  );
  const zip = new PizZip(archive);
  expect(Object.keys(zip.files).filter((name) => !name.endsWith("/")).sort()).toEqual([
    "Belgeler/2-Zertifikat.pdf", "Belgeler/Zertifikat.pdf", "Lebenslauf.pdf",
  ]);
  expect(zip.file("Lebenslauf.pdf")?.asText()).toBe("PDF");
  expect(zip.file("Belgeler/Zertifikat.pdf")?.asText()).toBe("one");
  expect(zip.file("Belgeler/2-Zertifikat.pdf")?.asText()).toBe("two");
  expect(loadDocument).toHaveBeenCalledTimes(2);
});

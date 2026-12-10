"use client";

import { maskedPassport } from "./passport";
import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";
import { saveAs } from "file-saver";
import type { PreInterviewData } from "@/types/preInterview";
import { ORGANIZATION } from "@/lib/site-config";

const TEMPLATE_MAP: Record<string, string> = {
  yuksek_lisans: "/templates/yuksek-lisans.docx",
  lisans: "/templates/lisans.docx",
  berufskolleg_ausbildung: "/templates/ausbildung.docx",
  almanca_kursu_a1_a2: "/templates/kurs-a1-a2.docx",
  almanca_kursu_b1_b2: "/templates/kurs-b1-b2.docx",
};

const CONTRACT_TITLE_MAP: Record<string, string> = {
  yuksek_lisans: "Yüksek Lisans Sözleşmesi",
  lisans: "Lisans Sözleşmesi",
  berufskolleg_ausbildung: "Ausbildung Sözleşmesi",
  almanca_kursu_a1_a2: "Almanca A1-A2 Kurs Sözleşmesi",
  almanca_kursu_b1_b2: "Almanca B1-B2 Kurs Sözleşmesi",
};

const CONTRACT_SLUG_MAP: Record<string, string> = {
  yuksek_lisans: "yuksek-lisans",
  lisans: "lisans",
  berufskolleg_ausbildung: "ausbildung",
  almanca_kursu_a1_a2: "almanca-a1-a2-kurs",
  almanca_kursu_b1_b2: "almanca-b1-b2-kurs",
};

export const CONTRACT_TEMPLATE_KEYS = Object.keys(TEMPLATE_MAP);

export const CONTRACT_DOC_NAME_MAP: Record<string, string> = {
  yuksek_lisans: "sozlesme:yuksek-lisans",
  lisans: "sozlesme:lisans",
  berufskolleg_ausbildung: "sozlesme:ausbildung",
  almanca_kursu_a1_a2: "sozlesme:almanca-kurs-a1-a2",
  almanca_kursu_b1_b2: "sozlesme:almanca-kurs-b1-b2",
};

export function getContractTitle(educationType: string | undefined | null): string {
  if (educationType && CONTRACT_TITLE_MAP[educationType]) {
    return CONTRACT_TITLE_MAP[educationType];
  }
  return "Hizmet Sözleşmesi";
}

function formatDate(date: Date): string {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

export function contractFileName(
  data: PreInterviewData,
  ext: "pdf" | "docx",
  templateKey = data.targetEducationType
): string {
  const first = data.firstName?.trim() || "ogrenci";
  const last = data.lastName?.trim() || "";
  const slug = templateKey ? CONTRACT_SLUG_MAP[templateKey] ?? "" : "";
  const base = [first, last, slug, "sozlesme"].filter(Boolean).join("-");
  return `${base}.${ext}`;
}

export function getContractTemplatePath(educationType: string): string | null {
  return TEMPLATE_MAP[educationType] ?? null;
}

export async function buildContractDocxBlob(
  data: PreInterviewData,
  templateKey = data.targetEducationType
): Promise<Blob> {
  const templatePath = getContractTemplatePath(templateKey);
  if (!templatePath) {
    throw new Error(`Unsupported education type: ${templateKey}`);
  }

  const resp = await fetch(templatePath);
  if (!resp.ok) {
    throw new Error(`Failed to load template: ${resp.statusText}`);
  }

  const buffer = await resp.arrayBuffer();
  const zip = new PizZip(buffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
  });

  doc.render({
    adSoyad: `${data.firstName} ${data.lastName}`,
    dogumTarihi: data.birthDate || "-",
    // The API only has the last four characters; the full number is never
    // put into a generated document.
    pasaportNo: data.passportNumberSet ? maskedPassport(data.passportNumberLast4, true) : "-",
    telefon: data.phone || "-",
    eposta: data.email || "-",
    adres: `${data.country || ""} / ${data.city || ""}`,
    tarih: formatDate(new Date()),
    kurumAdi: ORGANIZATION.name || "-",
    kurumAdres: ORGANIZATION.address || "-",
    kurumYetkili: ORGANIZATION.representative || "-",
    kurumMahkeme: ORGANIZATION.jurisdiction || "-",
    bankaAdi: ORGANIZATION.bankName || "-",
    hesapSahibi: ORGANIZATION.accountHolder || "-",
    iban: ORGANIZATION.iban || "-",
    bic: ORGANIZATION.bic || "-",
  });

  return doc.getZip().generate({ type: "blob" });
}

export async function generateContractDocx(
  data: PreInterviewData,
  templateKey = data.targetEducationType
): Promise<void> {
  const blob = await buildContractDocxBlob(data, templateKey);
  saveAs(blob, contractFileName(data, "docx", templateKey));
}

export async function renderContractToContainer(
  blob: Blob,
  container: HTMLElement
): Promise<void> {
  const { renderAsync } = await import("docx-preview");
  await renderAsync(blob, container, undefined, {
    className: "contract-preview",
    inWrapper: true,
    ignoreWidth: false,
    useBase64URL: true,
    breakPages: true,
    renderHeaders: true,
    renderFooters: true,
    experimental: true,
  });
}

export async function captureContainerToPdfBlob(
  container: HTMLElement
): Promise<Blob> {
  const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);

  await new Promise((resolve) => setTimeout(resolve, 300));

  const sections = Array.from(
    container.querySelectorAll<HTMLElement>("section.contract-preview")
  );
  if (sections.length === 0) {
    throw new Error("Sözleşme sayfaları oluşturulamadı");
  }

  const pdf = new jsPDF({
      orientation: "p",
      unit: "mm",
      format: "a4",
      compress: true,
    });
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    let first = true;

    const addCanvasToPdf = (canvas: HTMLCanvasElement) => {
      const imgData = canvas.toDataURL("image/jpeg", 0.9);
      let imgWidth = pdfWidth;
      let imgHeight = (canvas.height * pdfWidth) / canvas.width;

      if (imgHeight > pdfHeight) {
        imgHeight = pdfHeight;
        imgWidth = (canvas.width * pdfHeight) / canvas.height;
      }

      const xOffset = (pdfWidth - imgWidth) / 2;
      const yOffset = (pdfHeight - imgHeight) / 2;

      if (!first) pdf.addPage();
      first = false;
      pdf.addImage(imgData, "JPEG", xOffset, yOffset, imgWidth, imgHeight);
    };

    if (sections.length > 1) {
      for (const section of sections) {
        section.style.boxShadow = "none";
        section.style.margin = "0";
        const canvas = await html2canvas(section, {
          scale: 1.5,
          useCORS: true,
          logging: false,
          backgroundColor: "#ffffff",
        });
        addCanvasToPdf(canvas);
      }
    } else {
      const section = sections[0];
      section.style.boxShadow = "none";
      section.style.margin = "0";

      const canvas = await html2canvas(section, {
        scale: 1.5,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      const cs = getComputedStyle(section);
      const pageWidthPx = canvas.width / 2;
      const pageHeightPx =
        parseFloat(cs.minHeight) || pageWidthPx * (297 / 210);
      const padTop = parseFloat(cs.paddingTop) || 0;
      const padBottom = parseFloat(cs.paddingBottom) || 0;
      const contentHeightPx = pageHeightPx - padTop - padBottom;

      const sectionTop = section.getBoundingClientRect().top;
      const scale = canvas.width / section.offsetWidth;
      const article = section.querySelector("article");
      const children = Array.from(
        (article ?? section).children
      ).filter((el) => (el as HTMLElement).offsetHeight > 0) as HTMLElement[];

      const bottoms = children.map(
        (el) => el.getBoundingClientRect().bottom - sectionTop
      );

      const cuts: number[] = [];
      let i = 0;
      let pageStart = padTop;
      while (i < children.length) {
        let j = i;
        while (j < children.length && bottoms[j] <= pageStart + contentHeightPx) {
          j++;
        }
        if (j === i) j = i + 1;
        cuts.push(bottoms[j - 1] * scale);
        i = j;
        pageStart = bottoms[j - 1];
      }
      if (cuts.length === 0) cuts.push(canvas.height);

      let prev = 0;
      for (const cut of cuts) {
        const sliceHeight = Math.max(1, cut - prev);
        const slice = document.createElement("canvas");
        slice.width = canvas.width;
        slice.height = Math.ceil(sliceHeight);
        const ctx = slice.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, slice.width, slice.height);
          ctx.drawImage(
            canvas,
            0,
            prev,
            canvas.width,
            sliceHeight,
            0,
            0,
            canvas.width,
            sliceHeight
          );
        }
        addCanvasToPdf(slice);
        prev = cut;
      }
    }

    return pdf.output("blob");
}

export async function buildContractPdfBlob(
  data: PreInterviewData,
  templateKey = data.targetEducationType
): Promise<Blob> {
  const blob = await buildContractDocxBlob(data, templateKey);

  const container = document.createElement("div");
  container.setAttribute("data-contract-pdf", "true");
  container.style.position = "fixed";
  container.style.left = "-10000px";
  container.style.top = "0";
  container.style.width = "794px";
  container.style.backgroundColor = "#ffffff";
  document.body.appendChild(container);

  try {
    await renderContractToContainer(blob, container);
    return await captureContainerToPdfBlob(container);
  } finally {
    container.remove();
  }
}

export async function generateContractPdf(
  data: PreInterviewData,
  templateKey = data.targetEducationType
): Promise<void> {
  const blob = await buildContractPdfBlob(data, templateKey);
  saveAs(blob, contractFileName(data, "pdf", templateKey));
}

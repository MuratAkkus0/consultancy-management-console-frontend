import AdmZip from "adm-zip";
import fs from "fs";
import path from "path";

const root = path.resolve(import.meta.dirname, "..");

const files = [
  {
    src: "ALMANYA YÜKSEK LİSANS.docx",
    dest: "public/templates/yuksek-lisans.docx",
  },
  {
    src: "ALMANYA AUSBILDUNG DANIŞMANLIĞI HİZMET SÖZLEŞMESİ.docx",
    dest: "public/templates/ausbildung.docx",
  },
  {
    src: "ALMANYA LİSANS EĞİTİM DANIŞMANLIĞI HİZMET SÖZLEŞMESİ.docx",
    dest: "public/templates/lisans.docx",
  },
];

for (const file of files) {
  const srcPath = path.join(root, file.src);
  const destPath = path.join(root, file.dest);

  if (!fs.existsSync(srcPath)) {
    console.error(`Source not found: ${srcPath}`);
    continue;
  }

  const zip = new AdmZip(srcPath);
  const entry = zip.getEntry("word/document.xml");
  if (!entry) {
    console.error(`word/document.xml not found in ${file.src}`);
    continue;
  }

  let xml = entry.getData().toString("utf8");

  // Replace fields where label + dots are in a single <w:t> element
  xml = xml.replace(
    /<w:t[^>]*>[^<]*Adres\s*:\s*\.{10,}[^<]*<\/w:t>/gi,
    (m) => m.replace(/\.{10,}/, "{adres}")
  );
  xml = xml.replace(
    /<w:t[^>]*>[^<]*Telefon\s*:\s*\.{10,}[^<]*<\/w:t>/gi,
    (m) => m.replace(/\.{10,}/, "{telefon}")
  );
  xml = xml.replace(
    /<w:t[^>]*>[^<]*E-posta\s*:\s*\.{10,}[^<]*<\/w:t>/gi,
    (m) => m.replace(/\.{10,}/, "{eposta}")
  );

  // Signature area: underscores patterns
  xml = xml.replace(
    /<w:t[^>]*>[^<]*Tarih\s*:\s*_{2,}\s*\/\s*_{2,}\s*\/\s*_{3,}[^<]*<\/w:t>/gi,
    (m) => m.replace(/_{2,}\s*\/\s*_{2,}\s*\/\s*_{3,}/, "{tarih}")
  );
  xml = xml.replace(
    /<w:t[^>]*>[^<]*Ad\s+Soyad\s*:\s*_{5,}[^<]*<\/w:t>/gi,
    (m) => m.replace(/_{5,}/, "{adSoyad}")
  );

  // Multi-element fields: dots are in a <w:t> that starts with ": ..."
  // Collect matches and apply in reverse order (to preserve indices)
  const dotFieldRE = /(<w:t[^>]*>)[^<]*:\s*(\.{10,})[^<]*(<\/w:t>)/gi;
  const replacements = [];
  let match;
  while ((match = dotFieldRE.exec(xml)) !== null) {
    replacements.push({
      index: match.index,
      length: match[0].length,
      dots: match[2],
      full: match[0],
    });
  }

  // Determine which field each dotted line belongs to by looking at
  // the text content of preceding sibling <w:t> elements
  for (const r of replacements) {
    // Get text from up to 400 chars before this match
    const before = xml.slice(Math.max(0, r.index - 400), r.index);
    const text = before.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

    let placeholder = null;
    if (/Ad\s*$/i.test(text) || /Ad\s+Soyad/i.test(text)) {
      placeholder = "{adSoyad}";
    } else if (/Tarihi\s*$/i.test(text) || /Tarihi\s*:/i.test(text) || /Doğum/i.test(text) || /Dogum/i.test(text)) {
      placeholder = "{dogumTarihi}";
    } else if (/No\s*$/i.test(text) || /No\s*:/i.test(text)) {
      placeholder = "{pasaportNo}";
    }

    if (placeholder) {
      r.placeholder = placeholder;
    }
  }

  // Apply replacements from end to start to preserve positions
  const validReplacements = replacements.filter(r => r.placeholder);
  validReplacements.sort((a, b) => b.index - a.index);
  for (const r of validReplacements) {
    const before = xml.slice(0, r.index);
    const after = xml.slice(r.index + r.length);
    const replaced = r.full.replace(r.dots, r.placeholder);
    xml = before + replaced + after;
  }

  zip.deleteFile("word/document.xml");
  zip.addFile("word/document.xml", Buffer.from(xml, "utf8"));
  zip.writeZip(destPath);

  console.log(`Created template: ${file.dest}`);
}

console.log("All templates prepared.");

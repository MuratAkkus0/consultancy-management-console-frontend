// Developer Console'a yapıştırıp çalıştırın (admin olarak giriş yapmış olmalısınız)
const DOCUMENTS_TO_ADD = [
  { code: "national_id", name: "Nüfus Cüzdanı / Kimlik" },
  { code: "biometric_photo", name: "Biyometrik Fotoğraf" },
  { code: "other_documents", name: "Diğer Belgeler" },
  { code: "high_school_diploma", name: "Lise Diploması" },
  { code: "high_school_transcript", name: "Lise Not Dökümü" },
  { code: "osym_result", name: "ÖSYM Sonucu" },
  { code: "university_certificate", name: "Üniversite Kayıt Belgesi" },
  { code: "university_transcript", name: "Üniversite Not Dökümü" },
  { code: "university_diploma", name: "Üniversite Diploması" },
  { code: "internship_docs", name: "Staj Belgeleri" },
  { code: "work_experience", name: "İş Deneyim Belgesi" },
  { code: "portfolio", name: "Portföy / Proje" },
  { code: "testas_result", name: "TestAS Sonucu" },
  { code: "bachelor_diploma", name: "Lisans Diploması" },
  { code: "bachelor_transcript", name: "Lisans Not Dökümü" },
  { code: "diploma_supplement", name: "Diploma Eki" },
  { code: "course_descriptions", name: "Ders Açıklamaları" },
  { code: "gre_gmat", name: "GRE / GMAT Sonucu" },
  { code: "masters_diploma", name: "Yüksek Lisans Diploması" },
  { code: "masters_transcript", name: "Yüksek Lisans Not Dökümü" },
  { code: "masters_thesis", name: "Yüksek Lisans Tezi" },
  { code: "research_proposal", name: "Araştırma Önerisi" },
  { code: "publication_list", name: "Yayın Listesi" },
  { code: "academic_cv", name: "Akademik CV" },
  { code: "health_report", name: "Sağlık Raporu" },
  { code: "visa_docs", name: "Vize Belgeleri" },
  { code: "acceptance_letter", name: "Kabul Mektubu" },
  { code: "ikametgah", name: "İkametgah Belgesi" },
  { code: "student_certificate", name: "Öğrenci Belgesi" },
  { code: "work_contract", name: "İş Sözleşmesi" },
  { code: "employer_letter", name: "İşveren Mektubu" },
  { code: "equivalency_application", name: "Denklik Başvurusu" },
  { code: "equivalency_result", name: "Denklik Sonucu" },
  { code: "marriage_certificate", name: "Evlilik Cüzdanı" },
  { code: "child_identity", name: "Çocuk Kimliği" },
  { code: "residence_permit", name: "Oturma İzni" },
];

(async () => {
  for (const doc of DOCUMENTS_TO_ADD) {
    try {
      const res = await fetch("/api/v1/document-types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(doc),
      });
      if (res.ok) {
        console.log("✅ Oluşturuldu:", doc.code);
      } else if (res.status === 409) {
        console.log("⏭️ Zaten var:", doc.code);
      } else {
        const err = await res.json().catch(() => ({}));
        console.log("❌ Hata:", doc.code, res.status, err);
      }
    } catch (e) {
      console.error("❌ İstek hatası:", doc.code, e);
    }
  }
  console.log("🎉 Tamamlandı!");
})();

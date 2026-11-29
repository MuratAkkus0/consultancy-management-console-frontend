import type { Locale } from "@/i18n/config";

export type PageKey =
  | "overview"
  | "students"
  | "applications"
  | "appointments"
  | "advisors"
  | "advisorsDetail"
  | "courses"
  | "coursesCreate"
  | "coursesDetail"
  | "payments"
  | "paymentsSend"
  | "kassenbuch"
  | "advisorOverview"
  | "advisorStudents"
  | "advisorStudentDetail"
  | "advisorApplications"
  | "advisorAppointments"
  | "advisorCourses"
  | "advisorMessages"
  | "memberOverview"
  | "memberApplications"
  | "memberDocuments"
  | "memberAppointments"
  | "memberMessages"
  | "memberPayments"
  | "memberCourses"
  | "memberProfile";

export type PageHelpEntry = {
  title: string;
  summary: string;
  whatYouCanDo: string[];
  notes?: string[];
};

export const PAGE_HELP: Record<PageKey, Record<Locale, PageHelpEntry>> = {
  overview: {
    tr: {
      title: "Genel Bakış",
      summary:
        "Bu sayfa, sistemin özet görünümüdür. Öğrenci ve danışman sayıları ile aylık kazançları tek ekranda izleyebilirsiniz.",
      whatYouCanDo: [
        "Toplam öğrenci ve danışman sayısını görme",
        "Aylık kazanç grafiğini inceleme",
        "Sistemin genel durumuna hızlıca göz atma",
      ],
      notes: ["Tüm istatistikler sistemdeki gerçek verilere göre hesaplanır."],
    },
    en: {
      title: "Overview",
      summary:
        "This is the summary view of the system. You can monitor student and advisor counts as well as monthly earnings on one screen.",
      whatYouCanDo: [
        "View total number of students and advisors",
        "Review the monthly earnings chart",
        "Get a quick overview of the system status",
      ],
      notes: ["All statistics are computed from real system data."],
    },
    de: {
      title: "Übersicht",
      summary:
        "Dies ist die Übersichtsseite des Systems. Sie können Schüler- und Beraterzahlen sowie monatliche Einnahmen auf einem Bildschirm verfolgen.",
      whatYouCanDo: [
        "Gesamtzahl der Schüler und Berater anzeigen",
        "Monatliche Einnahmen im Diagramm prüfen",
        "Schnellen Überblick über den Systemstatus erhalten",
      ],
      notes: ["Alle Statistiken werden aus echten Systemdaten berechnet."],
    },
  },
  students: {
    tr: {
      title: "Öğrenciler",
      summary:
        "Tüm öğrencileri listeler. Öğrencilere danışman atayabilir, atamayı kaldırabilir ve öğrenci arayabilirsiniz.",
      whatYouCanDo: [
        "Tüm öğrencileri listeleme",
        "Öğrenci adı veya e-posta ile arama",
        "Bir öğrenciye danışman atama",
        "Mevcut atamayı kaldırma",
        "Öğrenci detay sayfasına gitme",
      ],
      notes: [
        "Öğrenci adına tıkladığınızda öğrenci detay sayfası açılır.",
        "Atama değişiklikleri hemen kaydedilir.",
      ],
    },
    en: {
      title: "Students",
      summary:
        "Lists all students. You can assign advisors to students, remove assignments, and search for students.",
      whatYouCanDo: [
        "List all students",
        "Search by student name or email",
        "Assign an advisor to a student",
        "Remove an existing assignment",
        "Navigate to the student detail page",
      ],
      notes: [
        "Clicking a student name opens the student detail page.",
        "Assignment changes are saved immediately.",
      ],
    },
    de: {
      title: "Schüler",
      summary:
        "Listet alle Schüler auf. Sie können Schülern Berater zuweisen, Zuweisungen entfernen und nach Schülern suchen.",
      whatYouCanDo: [
        "Alle Schüler auflisten",
        "Nach Name oder E-Mail suchen",
        "Einem Schüler einen Berater zuweisen",
        "Eine bestehende Zuweisung entfernen",
        "Zur Detailseite eines Schülers navigieren",
      ],
      notes: [
        "Ein Klick auf den Schülernamen öffnet die Detailseite.",
        "Zuweisungsänderungen werden sofort gespeichert.",
      ],
    },
  },
  applications: {
    tr: {
      title: "Başvurular",
      summary:
        "Tüm danışmanların oluşturduğu başvuruları tek ekrandan izler. Bu sayfa salt okunurdur.",
      whatYouCanDo: [
        "Tüm başvuruları listeleme",
        "Duruma göre filtreleme (Beklemede / Onaylandı / Reddedildi)",
        "Danışman, öğrenci, üniversite veya program arama",
        "Başvuru sahibini ve ilgili danışmanı görme",
      ],
      notes: [
        "Bu sayfa salt okunurdur.",
        "Başvuru oluşturma, düzenleme ve durum güncelleme danışman tarafında yapılır.",
      ],
    },
    en: {
      title: "Applications",
      summary:
        "Monitors all applications created by every consultant on one screen. This page is read-only.",
      whatYouCanDo: [
        "List all applications",
        "Filter by status (Pending / Approved / Rejected)",
        "Search by consultant, student, university, or program",
        "View the applicant and the responsible consultant",
      ],
      notes: [
        "This page is read-only.",
        "Creating, editing, and updating application status is done by the consultant.",
      ],
    },
    de: {
      title: "Bewerbungen",
      summary:
        "Zeigt alle Bewerbungen aller Berater auf einem Bildschirm. Diese Seite ist nur lesend.",
      whatYouCanDo: [
        "Alle Bewerbungen auflisten",
        "Nach Status filtern (Ausstehend / Genehmigt / Abgelehnt)",
        "Nach Berater, Schüler, Universität oder Programm suchen",
        "Bewerber und zuständigen Berater anzeigen",
      ],
      notes: [
        "Diese Seite ist nur lesend.",
        "Erstellen, Bearbeiten und Statuswechsel erfolgen durch den Berater.",
      ],
    },
  },
  appointments: {
    tr: {
      title: "Randevular",
      summary:
        "Tüm danışmanların randevularını izler. Duruma göre filtreleyebilir ve arama yapabilirsiniz.",
      whatYouCanDo: [
        "Tüm randevuları listeleme",
        "Duruma göre filtreleme (Yaklaşan / Tamamlandı / İptal)",
        "Danışman, öğrenci veya başlığa göre arama",
      ],
      notes: [
        "Randevu oluşturma ve iptal işlemleri danışman veya öğrenci tarafında yapılır.",
      ],
    },
    en: {
      title: "Appointments",
      summary:
        "Monitors the appointments of all consultants. You can filter by status and search.",
      whatYouCanDo: [
        "List all appointments",
        "Filter by status (Upcoming / Completed / Cancelled)",
        "Search by consultant, student, or title",
      ],
      notes: [
        "Creating and cancelling appointments is done on the consultant or student side.",
      ],
    },
    de: {
      title: "Termine",
      summary:
        "Zeigt die Termine aller Berater. Sie können nach Status filtern und suchen.",
      whatYouCanDo: [
        "Alle Termine auflisten",
        "Nach Status filtern (Anstehend / Abgeschlossen / Storniert)",
        "Nach Berater, Schüler oder Titel suchen",
      ],
      notes: [
        "Das Erstellen und Stornieren von Terminen erfolgt durch Berater oder Schüler.",
      ],
    },
  },
  advisors: {
    tr: {
      title: "Danışmanlar",
      summary:
        "Tüm danışmanları yönetir. Yeni danışman ekleyebilir, bilgilerini düzenleyebilir, aktif/pasif yapabilir ve silebilirsiniz.",
      whatYouCanDo: [
        "Yeni danışman oluşturma",
        "Danışman bilgilerini düzenleme",
        "Danışmanı aktif veya pasif yapma",
        "Danışman silme",
        "Danışmanın öğrenci listesini görme",
      ],
    },
    en: {
      title: "Advisors",
      summary:
        "Manages all advisors. You can add new advisors, edit their information, activate or deactivate them, and delete them.",
      whatYouCanDo: [
        "Create a new advisor",
        "Edit advisor information",
        "Activate or deactivate an advisor",
        "Delete an advisor",
        "View the advisor's student list",
      ],
    },
    de: {
      title: "Berater",
      summary:
        "Verwaltet alle Berater. Sie können Berater anlegen, bearbeiten, aktivieren/deaktivieren und löschen.",
      whatYouCanDo: [
        "Neuen Berater anlegen",
        "Beraterdaten bearbeiten",
        "Berater aktivieren oder deaktivieren",
        "Berater löschen",
        "Schülerliste des Beraters anzeigen",
      ],
    },
  },
  advisorsDetail: {
    tr: {
      title: "Danışman Detayı",
      summary:
        "Bir danışmanın profil bilgilerini ve atanmış öğrencilerini görür. Danışmandan öğrenci kaldırabilirsiniz.",
      whatYouCanDo: [
        "Danışmanın iletişim bilgilerini görme",
        "Atanmış öğrencilerin listesini görme",
        "Bir öğrenciyi danışmandan kaldırma",
      ],
      notes: [
        "Öğrenci atamak için Öğrenciler sayfasını kullanın.",
      ],
    },
    en: {
      title: "Advisor Detail",
      summary:
        "View an advisor's profile and assigned students. You can remove students from the advisor.",
      whatYouCanDo: [
        "View the advisor's contact information",
        "View the list of assigned students",
        "Remove a student from the advisor",
      ],
      notes: ["Use the Students page to assign students."],
    },
    de: {
      title: "Beraterdetails",
      summary:
        "Zeigt Profil und zugewiesene Schüler eines Beraters. Sie können Schüler vom Berater entfernen.",
      whatYouCanDo: [
        "Kontaktdaten des Beraters anzeigen",
        "Liste der zugewiesenen Schüler anzeigen",
        "Einen Schüler vom Berater entfernen",
      ],
      notes: ["Verwenden Sie die Schülerseite zum Zuweisen von Schülern."],
    },
  },
  courses: {
    tr: {
      title: "Kurslar",
      summary:
        "Tüm kursları yönetir. Yeni kurs oluşturabilir, kurs düzenleyebilir ve silebilirsiniz.",
      whatYouCanDo: [
        "Tüm kursları listeleme",
        "Yeni kurs oluşturma",
        "Kursu düzenleme",
        "Kursu silme veya kalıcı olarak silme",
        "Kursa atanmış danışmanı görme",
      ],
      notes: [
        "Kalıcı silme geri alınamaz.",
      ],
    },
    en: {
      title: "Courses",
      summary:
        "Manages all courses. You can create new courses, edit courses, and delete them.",
      whatYouCanDo: [
        "List all courses",
        "Create a new course",
        "Edit a course",
        "Delete or permanently delete a course",
        "View the advisor assigned to a course",
      ],
      notes: ["Permanent deletion cannot be undone."],
    },
    de: {
      title: "Kurse",
      summary:
        "Verwaltet alle Kurse. Sie können neue Kurse anlegen, bearbeiten und löschen.",
      whatYouCanDo: [
        "Alle Kurse auflisten",
        "Neuen Kurs anlegen",
        "Kurs bearbeiten",
        "Kurs löschen oder dauerhaft löschen",
        "Zugewiesenen Berater eines Kurses anzeigen",
      ],
      notes: ["Eine dauerhafte Löschung kann nicht rückgängig gemacht werden."],
    },
  },
  coursesCreate: {
    tr: {
      title: "Yeni Kurs Oluştur",
      summary:
        "Öğrenciler için yeni bir kurs oluşturur. Kurs bilgilerini, seviyeyi, tarihleri ve varsa danışmanı belirleyin.",
      whatYouCanDo: [
        "Kurs adı ve açıklamasını girme",
        "Kurs seviyesi ve tarihlerini belirleme",
        "Kursa danışman atama",
        "Kursu kaydetme",
      ],
    },
    en: {
      title: "Create Course",
      summary:
        "Creates a new course for students. Set the course information, level, dates, and optionally the assigned advisor.",
      whatYouCanDo: [
        "Enter the course name and description",
        "Set the course level and dates",
        "Assign an advisor to the course",
        "Save the course",
      ],
    },
    de: {
      title: "Kurs erstellen",
      summary:
        "Erstellt einen neuen Kurs für Schüler. Legen Sie Kursinformationen, Stufe, Termine und optional den Berater fest.",
      whatYouCanDo: [
        "Kursname und Beschreibung eingeben",
        "Kursstufe und Termine festlegen",
        "Einen Berater zuweisen",
        "Kurs speichern",
      ],
    },
  },
  coursesDetail: {
    tr: {
      title: "Kurs Detayı",
      summary:
        "Bir kursun bilgilerini düzenler ve karta kayıtlı öğrencileri yönetir. Öğrenci ekleyebilir veya kaldırabilirsiniz.",
      whatYouCanDo: [
        "Kurs bilgilerini görme ve düzenleme",
        "Kursa kayıtlı öğrencileri listeleme",
        "Kursa öğrenci ekleme veya kaldırma",
        "Kursa danışman atama",
      ],
    },
    en: {
      title: "Course Detail",
      summary:
        "Edits a course's information and manages the students enrolled in it. You can add or remove students.",
      whatYouCanDo: [
        "View and edit course information",
        "List the students enrolled in the course",
        "Add or remove students from the course",
        "Assign an advisor to the course",
      ],
    },
    de: {
      title: "Kursdetails",
      summary:
        "Bearbeitet die Kursinformationen und verwaltet die eingeschriebenen Schüler. Sie können Schüler hinzufügen oder entfernen.",
      whatYouCanDo: [
        "Kursinformationen anzeigen und bearbeiten",
        "Eingeschriebene Schüler auflisten",
        "Schüler zum Kurs hinzufügen oder entfernen",
        "Einen Berater zuweisen",
      ],
    },
  },
  payments: {
    tr: {
      title: "Ödemeler",
      summary:
        "Tüm öğrencilerin ödemelerini görür ve yönetir. Filtreleyebilir, ödeme durumunu güncelleyebilir ve ödeme silebilirsiniz.",
      whatYouCanDo: [
        "Tüm ödemeleri listeleme",
        "Öğrenci, durum ve tarih aralığına göre filtreleme",
        "Ödeme durumunu Ödenmedi / Ödendi olarak güncelleme",
        "Ödeme kaydını silme",
      ],
      notes: ["Tarih filtresi en fazla 100 kayıt üzerinde çalışır."],
    },
    en: {
      title: "Payments",
      summary:
        "Views and manages payments from all students. You can filter, update payment status, and delete payments.",
      whatYouCanDo: [
        "List all payments",
        "Filter by student, status, and date range",
        "Update payment status to Unpaid / Paid",
        "Delete a payment record",
      ],
      notes: ["The date filter works on at most 100 records."],
    },
    de: {
      title: "Zahlungen",
      summary:
        "Zeigt und verwaltet Zahlungen aller Schüler. Sie können filtern, den Zahlungsstatus ändern und Zahlungen löschen.",
      whatYouCanDo: [
        "Alle Zahlungen auflisten",
        "Nach Schüler, Status und Datumsbereich filtern",
        "Zahlungsstatus auf Unbezahlt / Bezahlt setzen",
        "Zahlungsdatensatz löschen",
      ],
      notes: ["Der Datumsfilter gilt für höchstens 100 Datensätze."],
    },
  },
  paymentsSend: {
    tr: {
      title: "Ödeme Oluştur",
      summary:
        "Bir öğrenci için yeni ödeme kaydı oluşturur. Öğrenci, tutar, para birimi ve ödeme yöntemini belirleyin.",
      whatYouCanDo: [
        "Öğrenci seçme",
        "Tutar ve para birimini girme",
        "Ödeme yöntemini belirleme",
        "Ödeme kaydını kaydetme",
      ],
    },
    en: {
      title: "Create Payment",
      summary:
        "Creates a new payment record for a student. Select the student, amount, currency, and payment method.",
      whatYouCanDo: [
        "Select a student",
        "Enter the amount and currency",
        "Choose the payment method",
        "Save the payment record",
      ],
    },
    de: {
      title: "Zahlung erstellen",
      summary:
        "Erstellt einen neuen Zahlungsdatensatz für einen Schüler. Wählen Sie Schüler, Betrag, Währung und Zahlungsmethode.",
      whatYouCanDo: [
        "Schüler auswählen",
        "Betrag und Währung eingeben",
        "Zahlungsmethode wählen",
        "Zahlungsdatensatz speichern",
      ],
    },
  },
  kassenbuch: {
    tr: {
      title: "Kasa Defteri",
      summary:
        "Kasa hareketlerini (gelir/gider) kaydeder ve yönetir. Kayıt ekleyebilir, düzenleyebilir, silebilir ve PDF olarak dışa aktarabilirsiniz.",
      whatYouCanDo: [
        "Yeni gelir/gider kaydı ekleme",
        "Mevcut kayıtları düzenleme ve silme",
        "Yıl ve aya göre filtreleme",
        "Kayıtları PDF olarak dışa aktarma",
      ],
      notes: [
        "Sunucu hazır olana kadar kayıtlar ve belgeler bu cihazda tutulur. Sayfa açıkken veya yeniden açıldığında otomatik eşitlenir. Tarayıcı verilerini silmeyin.",
      ],
    },
    en: {
      title: "Cash Book",
      summary:
        "Records and manages cash movements (income/expenses). You can add, edit, delete records, and export them as PDF.",
      whatYouCanDo: [
        "Add a new income/expense record",
        "Edit and delete existing records",
        "Filter by year and month",
        "Export records as PDF",
      ],
      notes: [
        "Records and files stay on this device until the server is ready. They sync while this page is open or when reopened. Do not clear browser data.",
      ],
    },
    de: {
      title: "Kassenbuch",
      summary:
        "Erfasst und verwaltet Kassenvorgänge (Einnahmen/Ausgaben). Sie können Einträge anlegen, bearbeiten, löschen und als PDF exportieren.",
      whatYouCanDo: [
        "Neuen Einnahmen-/Ausgabeneintrag anlegen",
        "Bestehende Einträge bearbeiten und löschen",
        "Nach Jahr und Monat filtern",
        "Einträge als PDF exportieren",
      ],
      notes: [
        "Einträge und Belege bleiben auf diesem Gerät, bis der Server bereit ist. Sie werden bei geöffneter oder erneut geöffneter Seite synchronisiert. Löschen Sie die Browserdaten nicht.",
      ],
    },
  },
  advisorOverview: {
    tr: {
      title: "Genel Bakış",
      summary:
        "Bu sayfa, size özel genel bakış sayfasıdır. Öğrencileriniz, yaklaşan randevularınız ve son başvurularınızla ilgili özet bilgileri tek ekranda görürsünüz.",
      whatYouCanDo: [
        "Öğrenci, randevu ve başvuru sayılarını görme",
        "Yaklaşan randevularınızı görme",
        "Son başvurularınızı görme",
        "Sistemin genel durumuna hızlıca göz atma",
      ],
      notes: ["Tüm istatistikler sistemdeki gerçek verilere göre hesaplanır."],
    },
    en: {
      title: "Overview",
      summary:
        "This is your personal overview page. You can see a summary of your students, upcoming appointments, and recent applications on one screen.",
      whatYouCanDo: [
        "View your student, appointment, and application counts",
        "View your upcoming appointments",
        "View your recent applications",
        "Get a quick overview of your workload",
      ],
      notes: ["All statistics are computed from real system data."],
    },
    de: {
      title: "Übersicht",
      summary:
        "Dies ist Ihre persönliche Übersichtsseite. Sie sehen eine Zusammenfassung Ihrer Schüler, anstehenden Termine und letzten Bewerbungen auf einem Bildschirm.",
      whatYouCanDo: [
        "Anzahl Ihrer Schüler, Termine und Bewerbungen anzeigen",
        "Ihre anstehenden Termine anzeigen",
        "Ihre letzten Bewerbungen anzeigen",
        "Schnellen Überblick über Ihre Aufgaben erhalten",
      ],
      notes: ["Alle Statistiken werden aus echten Systemdaten berechnet."],
    },
  },
  advisorStudents: {
    tr: {
      title: "Öğrencilerim",
      summary:
        "Size atanmış öğrencileri listeler. Öğrenci arayabilir, duruma göre filtreleyebilir ve öğrenci detay sayfasına gidebilirsiniz.",
      whatYouCanDo: [
        "Size atanmış öğrencileri listeleme",
        "Öğrenci adı, e-posta veya ülkeye göre arama",
        "Son duruma göre filtreleme",
        "Öğrenci detay sayfasına gitme",
      ],
      notes: ["Bu sayfa yalnızca size atanmış öğrencileri gösterir."],
    },
    en: {
      title: "My Students",
      summary:
        "Lists the students assigned to you. You can search for students, filter by status, and open the student detail page.",
      whatYouCanDo: [
        "List the students assigned to you",
        "Search by student name, email, or country",
        "Filter by latest status",
        "Open the student detail page",
      ],
      notes: ["This page only shows students assigned to you."],
    },
    de: {
      title: "Meine Schüler",
      summary:
        "Listet die Ihnen zugewiesenen Schüler auf. Sie können nach Schülern suchen, nach Status filtern und die Detailseite öffnen.",
      whatYouCanDo: [
        "Ihre zugewiesenen Schüler auflisten",
        "Nach Name, E-Mail oder Land suchen",
        "Nach letztem Status filtern",
        "Die Detailseite eines Schülers öffnen",
      ],
      notes: ["Diese Seite zeigt nur die Ihnen zugewiesenen Schüler."],
    },
  },
  advisorStudentDetail: {
    tr: {
      title: "Öğrenci Detayı",
      summary:
        "Bir öğrencinin tüm bilgilerini tek sayfada görür ve yönetir. Başvurular, belgeler, randevular ve notlar sekmeler üzerinden yönetilir.",
      whatYouCanDo: [
        "Öğrencinin kişisel ve iletişim bilgilerini görme",
        "Başvuruları oluşturma, düzenleme ve durumunu güncelleme",
        "Belgeleri inceleme ve onaylama/reddetme",
        "Randevu oluşturma ve yönetme",
        "Danışman notu ekleme",
        "Sözleşmeyi önizleyip düzenleyerek PDF olarak indirme",
        "Düzenlenmiş sözleşmeyi öğrenciye belge olarak atama",
      ],
      notes: [
        "PDF sekmesinden 'Düzenle & İndir' butonuyla sözleşme açılır; istediğiniz yeri düzenleyip PDF oluşturabilirsiniz.",
        "Düzenlemeler yalnızca PDF için geçerlidir; öğrenci verisi değişmez.",
        "Danışman notları öğrenciye yapılan atamaya kaydedilir.",
        "Bazı bölümler (ör. ödemeler) danışman kapsamı dışındadır.",
      ],
    },
    en: {
      title: "Student Detail",
      summary:
        "Views and manages all information about a student on one page. Applications, documents, appointments, and notes are managed through tabs.",
      whatYouCanDo: [
        "View the student's personal and contact information",
        "Create, edit, and update application status",
        "Review documents and approve/reject them",
        "Create and manage appointments",
        "Add consultant notes",
        "Preview and edit the contract, then download as PDF",
        "Assign the edited contract as a student document",
      ],
      notes: [
        "Use the 'Edit & Download' button on the PDF tab to open and edit the contract before generating a PDF.",
        "Edits only affect the PDF; student data is not modified.",
        "Consultant notes are saved to the student's assignment.",
        "Some sections (e.g., payments) are outside the consultant scope.",
      ],
    },
    de: {
      title: "Schülerdetails",
      summary:
        "Zeigt und verwaltet alle Informationen eines Schülers auf einer Seite. Bewerbungen, Dokumente, Termine und Notizen werden über Registerkarten verwaltet.",
      whatYouCanDo: [
        "Persönliche und Kontaktdaten des Schülers anzeigen",
        "Bewerbungen erstellen, bearbeiten und Status ändern",
        "Dokumente prüfen und genehmigen/ablehnen",
        "Termine erstellen und verwalten",
        "Beraternotizen hinzufügen",
        "Vertrag bearbeiten und als PDF herunterladen",
        "Bearbeiteten Vertrag als Schülerdokument zuweisen",
      ],
      notes: [
        "Verwenden Sie die Schaltfläche 'Bearbeiten & Herunterladen' im PDF-Register, um den Vertrag vor der PDF-Erstellung zu öffnen und zu bearbeiten.",
        "Änderungen betreffen nur das PDF; Schülerdaten werden nicht geändert.",
        "Beraternotizen werden in der Zuweisung des Schülers gespeichert.",
        "Einige Bereiche (z. B. Zahlungen) liegen außerhalb des Beraterumfangs.",
      ],
    },
  },
  advisorApplications: {
    tr: {
      title: "Başvurular",
      summary:
        "Öğrencileriniz için üniversite başvurularını oluşturur ve yönetir. Başvuru ekleyebilir, düzenleyebilir, silebilir ve durumunu güncelleyebilirsiniz.",
      whatYouCanDo: [
        "Yeni başvuru oluşturma",
        "Mevcut başvuruyu düzenleme",
        "Başvuru silme",
        "Başvuru durumunu güncelleme (Beklemede / Onaylandı / Reddedildi)",
        "Başvuruları arama ve filtreleme",
      ],
    },
    en: {
      title: "Applications",
      summary:
        "Creates and manages university applications for your students. You can add, edit, delete applications, and update their status.",
      whatYouCanDo: [
        "Create a new application",
        "Edit an existing application",
        "Delete an application",
        "Update application status (Pending / Approved / Rejected)",
        "Search and filter applications",
      ],
    },
    de: {
      title: "Bewerbungen",
      summary:
        "Erstellt und verwaltet Hochschulbewerbungen für Ihre Schüler. Sie können Bewerbungen anlegen, bearbeiten, löschen und deren Status ändern.",
      whatYouCanDo: [
        "Neue Bewerbung anlegen",
        "Bestehende Bewerbung bearbeiten",
        "Bewerbung löschen",
        "Status der Bewerbung ändern (Ausstehend / Genehmigt / Abgelehnt)",
        "Bewerbungen suchen und filtern",
      ],
    },
  },
  advisorAppointments: {
    tr: {
      title: "Randevular",
      summary:
        "Öğrencilerinizle yapacağınız randevuları oluşturur ve yönetir. Randevu ekleyebilir, düzenleyebilir ve duruma göre filtreleyebilirsiniz.",
      whatYouCanDo: [
        "Yeni randevu oluşturma",
        "Mevcut randevuyu düzenleme",
        "Duruma göre filtreleme (Yaklaşan / Tamamlandı / İptal)",
        "Randevu durumunu güncelleme",
      ],
    },
    en: {
      title: "Appointments",
      summary:
        "Creates and manages appointments with your students. You can add, edit appointments, and filter them by status.",
      whatYouCanDo: [
        "Create a new appointment",
        "Edit an existing appointment",
        "Filter by status (Upcoming / Completed / Cancelled)",
        "Update the appointment status",
      ],
    },
    de: {
      title: "Termine",
      summary:
        "Erstellt und verwaltet Termine mit Ihren Schülern. Sie können Termine anlegen, bearbeiten und nach Status filtern.",
      whatYouCanDo: [
        "Neuen Termin anlegen",
        "Bestehenden Termin bearbeiten",
        "Nach Status filtern (Anstehend / Abgeschlossen / Storniert)",
        "Terminstatus ändern",
      ],
    },
  },
  advisorCourses: {
    tr: {
      title: "Kurslarım",
      summary:
        "Size atanmış kursları ve karta kayıtlı öğrencileri görüntüler. Kursa ait toplantı linkini düzenleyebilirsiniz.",
      whatYouCanDo: [
        "Size atanmış kursları görme",
        "Kursa kayıtlı öğrencileri görme",
        "Toplantı linkini ekleme veya düzenleme",
        "Toplantıyı yeni sekmede açma",
      ],
      notes: [
        "Bu sayfada yalnızca toplantı linki düzenlenebilir; kurs bilgileri yönetici tarafından yönetilir.",
      ],
    },
    en: {
      title: "My Courses",
      summary:
        "Displays the courses assigned to you and the students enrolled in them. You can edit the meeting link of a course.",
      whatYouCanDo: [
        "View the courses assigned to you",
        "View the students enrolled in a course",
        "Add or edit the meeting link",
        "Open the meeting in a new tab",
      ],
      notes: [
        "Only the meeting link can be edited on this page; course information is managed by the admin.",
      ],
    },
    de: {
      title: "Meine Kurse",
      summary:
        "Zeigt die Ihnen zugewiesenen Kurse und die eingeschriebenen Schüler. Sie können den Meeting-Link eines Kurses bearbeiten.",
      whatYouCanDo: [
        "Ihre zugewiesenen Kurse anzeigen",
        "Eingeschriebene Schüler anzeigen",
        "Meeting-Link hinzufügen oder bearbeiten",
        "Meeting in neuem Tab öffnen",
      ],
      notes: [
        "Auf dieser Seite kann nur der Meeting-Link bearbeitet werden; die Kursdaten verwaltet der Administrator.",
      ],
    },
  },
  advisorMessages: {
    tr: {
      title: "Mesajlar",
      summary: "Content is currently being edited.",
      whatYouCanDo: ["Content is currently being edited."],
    },
    en: {
      title: "Messages",
      summary: "Content is currently being edited.",
      whatYouCanDo: ["Content is currently being edited."],
    },
    de: {
      title: "Nachrichten",
      summary: "Content is currently being edited.",
      whatYouCanDo: ["Content is currently being edited."],
    },
  },
  memberOverview: {
    tr: {
      title: "Genel Bakış",
      summary:
        "Bu sayfa, öğrenci panelinizin ana ekranıdır. Danışmanınızı ve başvuru, belge, randevu, ödeme ile kurs durumlarınızı tek ekrandan takip edebilirsiniz.",
      whatYouCanDo: [
        "Atandığınız danışmanı görme",
        "Başvuru ve belge durumlarınızı takip etme",
        "Yaklaşan randevularınızı ve ödemelerinizi görme",
        "Menüden diğer bölümlere hızlı erişim sağlama",
      ],
    },
    en: {
      title: "Overview",
      summary:
        "This is the main screen of your student panel. You can follow your advisor and your application, document, appointment, payment and course status on one screen.",
      whatYouCanDo: [
        "View your assigned advisor",
        "Track your application and document status",
        "See your upcoming appointments and payments",
        "Quickly access other sections from the menu",
      ],
    },
    de: {
      title: "Übersicht",
      summary:
        "Dies ist der Hauptbildschirm Ihres Schülerbereichs. Sie können Ihren Berater sowie den Status Ihrer Bewerbungen, Dokumente, Termine, Zahlungen und Kurse auf einem Bildschirm verfolgen.",
      whatYouCanDo: [
        "Ihren zugewiesenen Berater anzeigen",
        "Status Ihrer Bewerbungen und Dokumente verfolgen",
        "Kommende Termine und Zahlungen anzeigen",
        "Über das Menü schnell auf andere Bereiche zugreifen",
      ],
    },
  },
  memberApplications: {
    tr: {
      title: "Başvurularım",
      summary:
        "Bu sayfada üniversite ve program başvurularınızı görüntüleyebilir, durumlarını takip edebilirsiniz.",
      whatYouCanDo: [
        "Tüm başvurularınızı listeleme",
        "Başvuru durumlarını (onaylandı, inceleniyor, reddedildi) görme",
        "Filtreleyerek başvurularınıza hızlıca göz atma",
      ],
    },
    en: {
      title: "My Applications",
      summary:
        "On this page you can view your university and program applications and track their status.",
      whatYouCanDo: [
        "List all your applications",
        "See application statuses (approved, in review, rejected)",
        "Quickly browse your applications with filters",
      ],
    },
    de: {
      title: "Meine Bewerbungen",
      summary:
        "Auf dieser Seite können Sie Ihre Hochschul- und Programmbewerbungen anzeigen und deren Status verfolgen.",
      whatYouCanDo: [
        "Alle Ihre Bewerbungen auflisten",
        "Bewerbungsstatus anzeigen (genehmigt, in Prüfung, abgelehnt)",
        "Bewerbungen mithilfe von Filtern schnell durchsuchen",
      ],
    },
  },
  memberDocuments: {
    tr: {
      title: "Belgelerim",
      summary:
        "Bu sayfada istenen belgelerinizi yükleyebilir, belgelerinizin onay durumunu ve danışmanınızın notlarını görebilirsiniz.",
      whatYouCanDo: [
        "İstenen belgeleri yükleme",
        "Belgelerin onay/red durumunu görme",
        "Danışmanınızın belge notlarını okuma",
        "Onaylanmış belgeleri indirme",
      ],
      notes: [
        "Reddedilen belgeleri düzelttikten sonra tekrar yükleyebilirsiniz.",
      ],
    },
    en: {
      title: "My Documents",
      summary:
        "On this page you can upload your required documents and see their approval status as well as your advisor's notes.",
      whatYouCanDo: [
        "Upload required documents",
        "See document approval/rejection status",
        "Read your advisor's notes on documents",
        "Download approved documents",
      ],
      notes: [
        "Rejected documents can be uploaded again after correction.",
      ],
    },
    de: {
      title: "Meine Dokumente",
      summary:
        "Auf dieser Seite können Sie Ihre erforderlichen Dokumente hochladen und den Genehmigungsstatus sowie Notizen Ihres Beraters einsehen.",
      whatYouCanDo: [
        "Erforderliche Dokumente hochladen",
        "Genehmigungs-/Ablehnungsstatus der Dokumente anzeigen",
        "Notizen Ihres Beraters zu Dokumenten lesen",
        "Genehmigte Dokumente herunterladen",
      ],
      notes: [
        "Abgelehnte Dokumente können nach Korrektur erneut hochgeladen werden.",
      ],
    },
  },
  memberAppointments: {
    tr: {
      title: "Randevularım",
      summary:
        "Bu sayfada danışmanınızla olan randevularınızı görüntüleyebilir ve toplantı bağlantınıza katılabilirsiniz.",
      whatYouCanDo: [
        "Yaklaşan ve geçmiş randevularınızı görme",
        "Randevu tarihi ve saatini görme",
        "Online toplantı bağlantısına katılma",
      ],
    },
    en: {
      title: "My Appointments",
      summary:
        "On this page you can view your appointments with your advisor and join your meeting links.",
      whatYouCanDo: [
        "View upcoming and past appointments",
        "See appointment dates and times",
        "Join online meeting links",
      ],
    },
    de: {
      title: "Meine Termine",
      summary:
        "Auf dieser Seite können Sie Ihre Termine mit Ihrem Berater anzeigen und an Besprechungslinks teilnehmen.",
      whatYouCanDo: [
        "Kommende und vergangene Termine anzeigen",
        "Datum und Uhrzeit der Termine sehen",
        "An Online-Besprechungslinks teilnehmen",
      ],
    },
  },
  memberMessages: {
    tr: {
      title: "Mesajlar",
      summary: "Content is currently being edited.",
      whatYouCanDo: ["Content is currently being edited."],
    },
    en: {
      title: "Messages",
      summary: "Content is currently being edited.",
      whatYouCanDo: ["Content is currently being edited."],
    },
    de: {
      title: "Nachrichten",
      summary: "Content is currently being edited.",
      whatYouCanDo: ["Content is currently being edited."],
    },
  },
  memberPayments: {
    tr: {
      title: "Ödemelerim",
      summary:
        "Bu sayfada ödeme geçmişinizi görüntüleyebilir, ödenmiş ve bekleyen ödemelerinizi takip edebilirsiniz.",
      whatYouCanDo: [
        "Tüm ödeme kayıtlarınızı görme",
        "Ödenmiş ve bekleyen ödemeleri takip etme",
        "Ödeme tutarı ve tarihini görme",
      ],
    },
    en: {
      title: "My Payments",
      summary:
        "On this page you can view your payment history and track your paid and pending payments.",
      whatYouCanDo: [
        "View all your payment records",
        "Track paid and pending payments",
        "See payment amounts and dates",
      ],
    },
    de: {
      title: "Meine Zahlungen",
      summary:
        "Auf dieser Seite können Sie Ihren Zahlungsverlauf anzeigen und bezahlte sowie ausstehende Zahlungen verfolgen.",
      whatYouCanDo: [
        "Alle Ihre Zahlungsdatensätze anzeigen",
        "Bezahlte und ausstehende Zahlungen verfolgen",
        "Beträge und Daten der Zahlungen sehen",
      ],
    },
  },
  memberCourses: {
    tr: {
      title: "Kurslarım",
      summary:
        "Bu sayfada kayıtlı olduğunuz kursları görüntüleyebilir, kurs detaylarına ve toplantı bağlantılarına ulaşabilirsiniz.",
      whatYouCanDo: [
        "Kayıtlı kurslarınızı listeleme",
        "Kurs başlangıç ve bitiş tarihlerini görme",
        "Kurs toplantı bağlantısına katılma",
      ],
    },
    en: {
      title: "My Courses",
      summary:
        "On this page you can view the courses you are enrolled in and access course details and meeting links.",
      whatYouCanDo: [
        "List the courses you are enrolled in",
        "See course start and end dates",
        "Join course meeting links",
      ],
    },
    de: {
      title: "Meine Kurse",
      summary:
        "Auf dieser Seite können Sie Ihre belegten Kurse anzeigen und auf Kursdetails sowie Besprechungslinks zugreifen.",
      whatYouCanDo: [
        "Ihre belegten Kurse auflisten",
        "Start- und Enddatum der Kurse anzeigen",
        "An Besprechungslinks der Kurse teilnehmen",
      ],
    },
  },
  memberProfile: {
    tr: {
      title: "Profilim",
      summary:
        "Bu sayfada kişisel bilgilerinizi, eğitim bilgilerinizi ve hedef bilgilerinizi görüntüleyip düzenleyebilirsiniz.",
      whatYouCanDo: [
        "Kişisel ve iletişim bilgilerinizi düzenleme",
        "Eğitim geçmişinizi güncelleme",
        "Hedef ülke ve program bilgilerinizi güncelleme",
        "Profilinizi PDF olarak indirme",
      ],
    },
    en: {
      title: "My Profile",
      summary:
        "On this page you can view and edit your personal information, education background and target information.",
      whatYouCanDo: [
        "Edit your personal and contact information",
        "Update your education background",
        "Update your target country and program information",
        "Download your profile as a PDF",
      ],
    },
    de: {
      title: "Mein Profil",
      summary:
        "Auf dieser Seite können Sie Ihre persönlichen Daten, Ihren Bildungshintergrund und Ihre Zielinformationen anzeigen und bearbeiten.",
      whatYouCanDo: [
        "Persönliche und Kontaktdaten bearbeiten",
        "Bildungshintergrund aktualisieren",
        "Ziel-Land- und Programm-Informationen aktualisieren",
        "Profil als PDF herunterladen",
      ],
    },
  },
};

export function getPageHelp(pageKey: PageKey, locale: Locale): PageHelpEntry {
  const entry = PAGE_HELP[pageKey];
  return entry[locale] ?? entry.tr;
}

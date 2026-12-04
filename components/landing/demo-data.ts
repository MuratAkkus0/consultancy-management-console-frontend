/**
 * Demo data shown inside the rendered product screens of the landing page.
 *
 * The content package (AKK-332 `landing-content` §4.1) asks for fictional
 * names only and for the product UI to be shown in German, whatever language
 * the page itself is in, so these strings are not translated. Nothing here is
 * a real person, customer or document.
 */
export const DEMO = {
  label: "Demodaten",
  nav: ["Übersicht", "Studierende", "Dokumente", "Termine", "Nachrichten"],
  student: { name: "Lea Schneider", initials: "LS", meta: "Master · Deutschland, Österreich" },
  advisor: { label: "Berater", name: "Can Yilmaz" },
  checklist: "Angeforderte Dokumente",
  docs: ["Reisepass", "Abiturzeugnis", "Notenspiegel", "Sprachzertifikat"],
  status: {
    pending: "Ausstehend",
    approved: "Freigegeben",
    rejected: "Abgelehnt",
    uploaded: "Hochgeladen",
    applied: "Beworben",
    accepted: "Zusage",
  },
  toast: { title: "Neues Dokument hochgeladen", text: "Lea Schneider hat den Notenspiegel hochgeladen." },
  appointment: { title: "Online-Beratung", meta: "30 Min. · Meeting-Link angehängt" },
  application: "Bewerbung",

  /** Problem section: where a case lives today, and the one checklist after. */
  chaosChips: ["WhatsApp-Gruppe", "Excel-Liste", "E-Mail-Kette", "Reisepass.pdf", "Zeugnis.jpg", "Haftnotizen"],
  orderTitle: "Checkliste · Lea Schneider",
  orderItems: ["Reisepass", "Abiturzeugnis", "Notenspiegel", "Sprachzertifikat", "Bewerbung", "Termin"],

  /** Solution section: one case list, seen by each role. */
  roleViews: {
    admin: "Alle Fälle",
    advisor: "Meine Studierenden",
    student: "Mein Fall",
  },
  cases: [
    { name: "Lea Schneider", initials: "LS", meta: "Master · Deutschland", status: "Dokumente prüfen", mine: true },
    { name: "Jonas Becker", initials: "JB", meta: "Bachelor · Österreich", status: "Beworben", mine: false },
    { name: "Elif Kaya", initials: "EK", meta: "Master · Niederlande", status: "Termin am Montag", mine: true },
    { name: "Mia Wagner", initials: "MW", meta: "Sprachkurs · Deutschland", status: "Zusage", mine: false },
    { name: "Omar Haddad", initials: "OH", meta: "Bachelor · Deutschland", status: "Aufnahmeformular", mine: true },
    { name: "Sofia Rossi", initials: "SR", meta: "Master · Schweiz", status: "Zahlung offen", mine: false },
  ],
  studentView: [
    { label: "Bewerbungen", value: "2 · 1 Zusage" },
    { label: "Termine", value: "Mo., 10:00 Uhr" },
    { label: "Zahlungen", value: "Bezahlt" },
    { label: "Kurse", value: "Deutsch B2" },
  ],

  /** Feature tiles. */
  capacity: "Kapazität",
  conflict: "Konflikt",
  chat: { student: "Ist mein Pass angekommen?", advisor: "Ja, schon freigegeben." },

  /** Security section: personal, short-lived download link. */
  vault: {
    file: "Reisepass.pdf",
    storage: "Privater Speicher",
    link: "Persönlicher Download-Link",
    expired: "abgelaufen",
    foreign: "Berater · nicht zugewiesen",
    foreignInitials: "TM",
    notFound: "nicht gefunden",
  },

  /** Own installation: fictional consultancy brands, clearly demo. */
  brands: [
    { name: "Nordlicht Studienberatung", from: "#0ea5e9", to: "#6366f1" },
    { name: "Bosporus Bildungsagentur", from: "#f97316", to: "#e11d48" },
    { name: "Elbe Study Consult", from: "#10b981", to: "#0d9488" },
  ],
  login: { title: "Anmelden", email: "E-Mail", password: "Passwort" },
  addToHome: "Zum Startbildschirm hinzufügen",
  push: { title: "Bewerbung: Zusage", text: "Deine Bewerbung wurde angenommen." },
} as const;

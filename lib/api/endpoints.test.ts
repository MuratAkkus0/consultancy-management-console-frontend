// Request contract of the thin API wrappers: path, method and JSON body that
// each function sends through apiFetch. A wrong path or verb here is a broken
// screen in production, so every wrapper is pinned.
import { apiFetch } from "./client";
import * as applications from "./applications";
import * as appointments from "./appointments";
import * as assignments from "./assignments";
import * as consultants from "./consultants";
import * as conversations from "./conversations";
import * as courses from "./courses";
import * as documents from "./documents";
import * as languages from "./languages";
import * as me from "./me";
import * as payments from "./payments";
import * as retention from "./retention";
import * as students from "./students";

jest.mock("./client", () => ({ apiFetch: jest.fn() }));

const fetchMock = apiFetch as jest.Mock;

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({});
});

type Case = [string, () => Promise<unknown>, string, RequestInit?];

const GET = undefined;
const DELETE = { method: "DELETE" };
const post = (body?: unknown): RequestInit =>
  body === undefined ? { method: "POST" } : { method: "POST", body: JSON.stringify(body) };
const patch = (body: unknown): RequestInit => ({ method: "PATCH", body: JSON.stringify(body) });

const put = (body: unknown): RequestInit => ({ method: "PUT", body: JSON.stringify(body) });

const cases: Case[] = [
  // retention (AKK-813)
  ["getRetentionSettings", () => retention.getRetentionSettings(), "/api/v1/admin/retention/settings", GET],
  ["updateRetentionSettings", () => retention.updateRetentionSettings({ documentsAfterCaseClosedDays: null, confirmDisable: true }), "/api/v1/admin/retention/settings", put({ documentsAfterCaseClosedDays: null, confirmDisable: true })],
  ["getRetentionUpcoming", () => retention.getRetentionUpcoming(), "/api/v1/admin/retention/upcoming", GET],
  ["getRetentionStatus", () => retention.getRetentionStatus(), "/api/v1/admin/retention/status", GET],
  ["closeCase", () => retention.closeCase("s1"), "/api/v1/students/s1/close-case", post()],
  ["reopenCase", () => retention.reopenCase("s1"), "/api/v1/students/s1/reopen-case", post()],
  ["keepCaseOpen", () => retention.keepCaseOpen("s1"), "/api/v1/students/s1/keep-open", post()],
  ["setRetentionHold", () => retention.setRetentionHold("s1", null), "/api/v1/students/s1/retention-hold", put({ until: null })],
  // applications
  ["getApplicationById", () => applications.getApplicationById("a1"), "/api/v1/applications/a1", GET],
  ["createApplication", () => applications.createApplication({ studentId: "s1", title: "TUM" }), "/api/v1/applications", post({ studentId: "s1", title: "TUM" })],
  ["updateApplication", () => applications.updateApplication("a1", { status: "accepted" }), "/api/v1/applications/a1", patch({ status: "accepted" })],
  ["deleteApplication", () => applications.deleteApplication("a1"), "/api/v1/applications/a1", DELETE],
  ["getMyApplications caps limit at 100", () => applications.getMyApplications(2, 500), "/api/v1/me/applications?page=2&limit=100", GET],
  // appointments
  ["getAppointmentById", () => appointments.getAppointmentById("p1"), "/api/v1/appointments/p1", GET],
  ["createAppointment", () => appointments.createAppointment({ studentId: "s1", title: "Call", scheduledAt: "2026-01-01T10:00:00Z" }), "/api/v1/appointments", post({ studentId: "s1", title: "Call", scheduledAt: "2026-01-01T10:00:00Z" })],
  ["updateAppointment", () => appointments.updateAppointment("p1", { status: "cancelled" }), "/api/v1/appointments/p1", patch({ status: "cancelled" })],
  ["deleteAppointment", () => appointments.deleteAppointment("p1"), "/api/v1/appointments/p1", DELETE],
  // assignments
  ["createAssignment", () => assignments.createAssignment({ consultantId: "c1", studentId: "s1" }), "/api/v1/assignments", post({ consultantId: "c1", studentId: "s1" })],
  ["updateAssignment", () => assignments.updateAssignment("x1", { adminNotes: "n" }), "/api/v1/assignments/x1", patch({ adminNotes: "n" })],
  ["updateMyAssignmentNotes", () => assignments.updateMyAssignmentNotes("s1", ["a", "b"]), "/api/v1/me/assignments/s1", patch({ consultantNotes: ["a", "b"] })],
  ["deleteAssignment", () => assignments.deleteAssignment("x1"), "/api/v1/assignments/x1", DELETE],
  ["permanentDeleteAssignment", () => assignments.permanentDeleteAssignment("x1"), "/api/v1/assignments/x1/permanent", DELETE],
  // consultants
  ["getConsultants", () => consultants.getConsultants(3, 50), "/api/v1/consultants?page=3&limit=50", GET],
  ["getConsultantById", () => consultants.getConsultantById("c1"), "/api/v1/consultants/c1", GET],
  ["createConsultant", () => consultants.createConsultant({ firstName: "A", lastName: "B", email: "a@b.c", password: "pw" }), "/api/v1/consultants", post({ firstName: "A", lastName: "B", email: "a@b.c", password: "pw" })],
  ["updateConsultant", () => consultants.updateConsultant("c1", { consultantProfile: { isAvailable: false } }), "/api/v1/consultants/c1", patch({ consultantProfile: { isAvailable: false } })],
  ["deleteConsultant", () => consultants.deleteConsultant("c1"), "/api/v1/consultants/c1", DELETE],
  ["permanentDeleteConsultant", () => consultants.permanentDeleteConsultant("c1"), "/api/v1/consultants/c1/permanent", DELETE],
  ["deactivateConsultant", () => consultants.deactivateConsultant("c1"), "/api/v1/consultants/c1/deactivate", post()],
  ["activateConsultant", () => consultants.activateConsultant("c1"), "/api/v1/consultants/c1/activate", post()],
  // conversations
  ["getConversations", () => conversations.getConversations(2, 10), "/api/v1/conversations?page=2&limit=10", GET],
  ["getConversation", () => conversations.getConversation("v1"), "/api/v1/conversations/v1", GET],
  ["startConversation", () => conversations.startConversation("u2"), "/api/v1/conversations", post({ otherUserId: "u2" })],
  ["getMessages", () => conversations.getMessages("v1", 3, 20), "/api/v1/conversations/v1/messages?page=3&limit=20", GET],
  ["sendMessage", () => conversations.sendMessage("v1", "hi"), "/api/v1/conversations/v1/messages", post({ body: "hi" })],
  ["editMessage", () => conversations.editMessage("v1", "m1", "edited"), "/api/v1/conversations/v1/messages/m1", patch({ body: "edited" })],
  ["deleteMessage", () => conversations.deleteMessage("v1", "m1"), "/api/v1/conversations/v1/messages/m1", DELETE],
  // courses
  ["getCourses with consultant", () => courses.getCourses(1, 500, "c1"), "/api/v1/courses?page=1&limit=100&consultantId=c1", GET],
  ["getCourseById", () => courses.getCourseById("k1"), "/api/v1/courses/k1", GET],
  ["createCourse", () => courses.createCourse({ title: "A1" } as never), "/api/v1/courses", post({ title: "A1" })],
  ["updateCourse", () => courses.updateCourse("k1", { title: "A2" } as never), "/api/v1/courses/k1", patch({ title: "A2" })],
  ["deleteCourse", () => courses.deleteCourse("k1"), "/api/v1/courses/k1", DELETE],
  ["permanentDeleteCourse", () => courses.permanentDeleteCourse("k1"), "/api/v1/courses/k1/permanent", DELETE],
  ["enrollStudent", () => courses.enrollStudent("k1", "s1"), "/api/v1/courses/k1/enrollments", post({ studentId: "s1" })],
  ["unenrollStudent", () => courses.unenrollStudent("k1", "s1"), "/api/v1/courses/k1/enrollments/s1", DELETE],
  ["getMyCourses", () => courses.getMyCourses(), "/api/v1/me/courses?page=1&limit=20", GET],
  // documents
  ["getDocumentTypes", () => documents.getDocumentTypes(), "/api/v1/document-types", GET],
  ["requireDocumentForStudent", () => documents.requireDocumentForStudent({ studentId: "s1", documentTypeId: "t1", note: "n" }), "/api/v1/required-documents", post({ studentId: "s1", documentTypeId: "t1", note: "n" })],
  ["getDocumentDownloadUrlForStudent", () => documents.getDocumentDownloadUrlForStudent("d1"), "/api/v1/documents/d1/download-url", GET],
  ["reviewDocument", () => documents.reviewDocument("d1", "accepted"), "/api/v1/documents/d1/review", patch({ reviewStatus: "accepted" })],
  ["deleteDocumentForStudent", () => documents.deleteDocumentForStudent("d1"), "/api/v1/documents/d1", DELETE],
  ["removeRequiredDocument", () => documents.removeRequiredDocument("r1"), "/api/v1/required-documents/r1", DELETE],
  ["getMyDocuments", () => documents.getMyDocuments(2, 50), "/api/v1/me/documents?page=2&limit=50", GET],
  ["getDocumentDownloadUrl", () => documents.getDocumentDownloadUrl("d1"), "/api/v1/me/documents/d1/download-url", GET],
  ["deleteMyDocument", () => documents.deleteMyDocument("d1"), "/api/v1/me/documents/d1", DELETE],
  ["confirmDocumentUpload", () => documents.confirmDocumentUpload("d1"), "/api/v1/me/documents/d1/confirm", post({ reviewStatus: "pending" })],
  ["confirmDocumentUploadForStudent", () => documents.confirmDocumentUploadForStudent("d1"), "/api/v1/documents/d1/confirm", post({ reviewStatus: "pending" })],
  // languages, me, students
  ["getLanguages", () => languages.getLanguages(), "/api/v1/languages", GET],
  ["getMe", () => me.getMe(), "/api/v1/me", GET],
  ["updateMe", () => me.updateMe({ user: { firstName: "A" } }), "/api/v1/me", patch({ user: { firstName: "A" } })],
  ["getMyConsultant", () => me.getMyConsultant(), "/api/v1/me/consultant", GET],
  ["getStudents caps limit at 100", () => students.getStudents(1, 1000), "/api/v1/students?page=1&limit=100", GET],
  ["getStudentById", () => students.getStudentById("s1"), "/api/v1/students/s1", GET],
  ["revealPassportNumber", () => students.revealPassportNumber("s1"), "/api/v1/students/s1/passport-number", GET],
  ["deleteStudent", () => students.deleteStudent("s1"), "/api/v1/students/s1", DELETE],
  ["permanentDeleteStudent", () => students.permanentDeleteStudent("s1"), "/api/v1/students/s1/permanent", DELETE],
  // payments
  ["getPayments with every filter", () => payments.getPayments(1, 20, "s1", "paidAt", "desc", "paid"), "/api/v1/payments?page=1&limit=20&studentId=s1&sortBy=paidAt&order=desc&status=paid", GET],
  ["getPaymentById", () => payments.getPaymentById("y1"), "/api/v1/payments/y1", GET],
  ["createPayment defaults currency to EUR", () => payments.createPayment({ studentId: "s1", amount: 10 }), "/api/v1/payments", post({ currency: "EUR", studentId: "s1", amount: 10 })],
  ["createPayment keeps an explicit currency", () => payments.createPayment({ studentId: "s1", amount: 10, currency: "TRY" }), "/api/v1/payments", post({ currency: "TRY", studentId: "s1", amount: 10 })],
  ["updatePayment", () => payments.updatePayment("y1", { status: "paid" }), "/api/v1/payments/y1", patch({ status: "paid" })],
  ["deletePayment", () => payments.deletePayment("y1"), "/api/v1/payments/y1", DELETE],
  ["getRevenue without filters", () => payments.getRevenue(), "/api/v1/payments/revenue", GET],
  ["getRevenue with filters", () => payments.getRevenue("month", 2026), "/api/v1/payments/revenue?period=month&year=2026", GET],
  ["getMyPayments", () => payments.getMyPayments(1, 20, "amount", "asc"), "/api/v1/me/payments?page=1&limit=20&sortBy=amount&order=asc", GET],
];

it.each(cases)("%s", async (_name, call, path, init) => {
  await call();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  if (init === undefined) {
    expect(fetchMock).toHaveBeenCalledWith(path);
  } else {
    expect(fetchMock).toHaveBeenCalledWith(path, init);
  }
});

it("encodes the student id in required-document and document queries", async () => {
  fetchMock.mockResolvedValue([]);
  await documents.getRequiredDocuments("a&b");
  await documents.getStudentDocuments("a&b");
  expect(fetchMock.mock.calls.map(([p]) => p)).toEqual([
    "/api/v1/required-documents?studentId=a%26b",
    "/api/v1/documents?studentId=a%26b&limit=100",
  ]);
});

it("passes the filtered query string for paged list endpoints", async () => {
  await applications.getApplicationsPage(1, 500, { studentId: "s1", consultantId: "c1", status: "applied" });
  await appointments.getAppointmentsPage(2, 10, { studentId: "s1", consultantId: "c1", from: "2026-01-01", to: "2026-02-01" });
  await assignments.getAssignments({ consultantId: "c1", studentId: "s1" });
  await assignments.getAssignments();

  expect(fetchMock.mock.calls.map(([p]) => p)).toEqual([
    "/api/v1/applications?page=1&limit=100&studentId=s1&consultantId=c1&status=applied",
    "/api/v1/appointments?page=2&limit=10&studentId=s1&consultantId=c1&from=2026-01-01&to=2026-02-01",
    "/api/v1/assignments?consultantId=c1&studentId=s1",
    "/api/v1/assignments",
  ]);
});

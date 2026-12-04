// adminStore keeps module-level caches, so each test loads a fresh copy.
const mockApi = {
  getPayments: jest.fn(),
  getStudents: jest.fn(),
  deleteStudent: jest.fn(),
  getConsultants: jest.fn(),
  getConsultantById: jest.fn(),
  deleteConsultant: jest.fn(),
  updateConsultant: jest.fn(),
  deactivateConsultant: jest.fn(),
  activateConsultant: jest.fn(),
  createConsultant: jest.fn(),
  getAssignments: jest.fn(),
  getAllAssignmentsPage: jest.fn(),
  createAssignment: jest.fn(),
  permanentDeleteAssignment: jest.fn(),
};

jest.mock("@/lib/api/payments", () => ({ getPayments: (...a: unknown[]) => mockApi.getPayments(...a) }));
jest.mock("@/lib/api/students", () => ({
  getStudents: (...a: unknown[]) => mockApi.getStudents(...a),
  deleteStudent: (...a: unknown[]) => mockApi.deleteStudent(...a),
}));
jest.mock("@/lib/api/consultants", () => ({
  getConsultants: (...a: unknown[]) => mockApi.getConsultants(...a),
  getConsultantById: (...a: unknown[]) => mockApi.getConsultantById(...a),
  deleteConsultant: (...a: unknown[]) => mockApi.deleteConsultant(...a),
  updateConsultant: (...a: unknown[]) => mockApi.updateConsultant(...a),
  deactivateConsultant: (...a: unknown[]) => mockApi.deactivateConsultant(...a),
  activateConsultant: (...a: unknown[]) => mockApi.activateConsultant(...a),
  createConsultant: (...a: unknown[]) => mockApi.createConsultant(...a),
}));
jest.mock("@/lib/api/assignments", () => ({
  getAssignments: (...a: unknown[]) => mockApi.getAssignments(...a),
  getAllAssignmentsPage: (...a: unknown[]) => mockApi.getAllAssignmentsPage(...a),
  createAssignment: (...a: unknown[]) => mockApi.createAssignment(...a),
  permanentDeleteAssignment: (...a: unknown[]) => mockApi.permanentDeleteAssignment(...a),
}));

import { ApiError } from "@/lib/api/client";

type Store = typeof import("./adminStore");

function load(): Store {
  let mod: Store | undefined;
  jest.isolateModules(() => {
    // Fresh module instance per test; isolateModules needs a synchronous require.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require("./adminStore");
  });
  return mod!;
}

const studentUser = (id: string) => ({
  id,
  firstName: `F${id}`,
  lastName: `L${id}`,
  email: `${id}@x`,
  phone: null,
  birthDate: null,
  status: "active",
  studentProfile: { id: `p-${id}`, nationality: "TR", currentEducationLevel: "bachelor", targetEducationLevel: "master", countryOfResidence: "DE" },
});

const consultant = (id: string, userId: string, isActive = true) => ({
  id,
  userId,
  firstName: "Can",
  lastName: "Demir",
  email: `${id}@x`,
  isActive,
});

beforeEach(() => {
  Object.values(mockApi).forEach((m) => m.mockReset());
  jest.spyOn(console, "error").mockImplementation(() => {});
  mockApi.getStudents.mockResolvedValue({ data: [studentUser("s1"), studentUser("s2")], pagination: { page: 1, limit: 100, total: 2 } });
  mockApi.getConsultants.mockResolvedValue({ data: [consultant("c1", "cu1")], pagination: { page: 1, limit: 100, total: 1 } });
  mockApi.getConsultantById.mockResolvedValue(consultant("c1", "cu1"));
  // s1 is assigned to consultant user cu1; s2 has no assignment.
  mockApi.getAllAssignmentsPage.mockResolvedValue({
    data: [{ id: "as1", studentId: "s1", consultantId: "cu1" }],
    pagination: { page: 1, limit: 100, total: 1 },
  });
  mockApi.getAssignments.mockImplementation(async ({ studentId }: { studentId: string }) =>
    studentId === "s1" ? [{ id: "as1", studentId: "s1", consultantId: "cu1" }] : []
  );
});

afterEach(() => jest.restoreAllMocks());

describe("loading", () => {
  it("resolves assignments from consultant user ids to consultant profile ids", async () => {
    const store = load();

    const students = await store.getAllStudents();

    expect(students.map((s) => [s.id, s.assignedAdvisorId, s.advisorName])).toEqual([
      ["s1", "c1", "Can Demir"],
      ["s2", "", "Atanmamış"],
    ]);
    expect(students[0].preInterview).toMatchObject({ firstName: "Fs1", educationStatus: "universite_mezunu", targetEducationType: "yuksek_lisans" });
    expect(store.getUnassignedStudents().map((s) => s.id)).toEqual(["s2"]);
    expect(store.getAdvisorStudents("c1").map((s) => s.id)).toEqual(["s1"]);
  });

  it("computes admin stats from the loaded caches", async () => {
    const store = load();
    await expect(store.getAdminStats()).resolves.toEqual({
      totalStudents: 2,
      totalAdvisors: 1,
      unassignedStudents: 1,
      pendingApplications: 0,
      upcomingAppointments: 0,
    });
  });

  it("lists advisors with their student counts", async () => {
    const store = load();
    const advisors = await store.loadAdvisors();
    expect(advisors).toEqual([
      expect.objectContaining({ id: "c1", userId: "cu1", avatar: "CD", isActive: true, studentCount: 1 }),
    ]);
    expect(store.getAdvisorById("c1")?.email).toBe("c1@x");
    expect(store.getAdvisorById("nope")).toBeNull();
  });

  it("maps the content permission and keeps the cache in step after a toggle", async () => {
    mockApi.getConsultants.mockResolvedValue({
      data: [
        { ...consultant("c1", "cu1"), consultantProfile: { canManageContent: true } },
        consultant("c2", "cu2"),
      ],
      pagination: { page: 1, limit: 100, total: 2 },
    });
    const store = load();
    const advisors = await store.loadAdvisors();
    expect(advisors.map((a) => [a.id, a.canManageContent])).toEqual([
      ["c1", true],
      ["c2", false],
    ]);

    store.setCachedAdvisorContentPermission("c2", true);
    store.setCachedAdvisorContentPermission("c1", false);

    expect(store.getAdvisorById("c1")?.canManageContent).toBe(false);
    expect(store.getAdvisorById("c2")?.canManageContent).toBe(true);
  });

  it("loads every student past 100 across pages with O(pages) requests, not O(students)", async () => {
    // 250 students (3 pages), 150 consultants (2 pages), 250 assignments (3 pages).
    const pageOf = <T,>(all: T[], total = all.length) => async (page: number, limit: number) => ({
      data: all.slice((page - 1) * limit, page * limit),
      pagination: { page, limit, total },
    });
    const students = Array.from({ length: 250 }, (_, i) => studentUser(`s${i}`));
    const consultants = Array.from({ length: 150 }, (_, i) => consultant(`c${i}`, `cu${i}`));
    const assignments = students.map((s, i) => ({ id: `as${i}`, studentId: s.id, consultantId: `cu${i % 150}` }));
    mockApi.getStudents.mockImplementation(pageOf(students));
    mockApi.getConsultants.mockImplementation(pageOf(consultants));
    mockApi.getAllAssignmentsPage.mockImplementation(pageOf(assignments));
    const store = load();

    const loaded = await store.getAllStudents();

    expect(loaded).toHaveLength(250);
    expect(loaded[249]).toMatchObject({ id: "s249", assignedAdvisorId: "c99" });
    expect(loaded[120]).toMatchObject({ id: "s120", assignedAdvisorId: "c120", advisorName: "Can Demir" });
    expect(store.getAllAdvisors()).toHaveLength(150);
    expect(mockApi.getStudents.mock.calls).toEqual([[1, 100], [2, 100], [3, 100]]);
    expect(mockApi.getConsultants).toHaveBeenCalledTimes(2);
    expect(mockApi.getAllAssignmentsPage).toHaveBeenCalledTimes(3);
    // No per-student or per-consultant requests any more.
    expect(mockApi.getAssignments).not.toHaveBeenCalled();
    expect(mockApi.getConsultantById).not.toHaveBeenCalled();
  });

  it("maps assignments straight to the consultant id when the list returns user ids", async () => {
    // The backend's consultant list returns user rows: `id` is the user id, no `userId`.
    mockApi.getConsultants.mockResolvedValue({
      data: [{ ...consultant("cu1", ""), userId: undefined }],
      pagination: { page: 1, limit: 100, total: 1 },
    });
    const store = load();

    const loaded = await store.getAllStudents();

    expect(loaded.map((s) => [s.id, s.assignedAdvisorId, s.advisorName])).toEqual([
      ["s1", "cu1", "Can Demir"],
      ["s2", "", "Atanmamış"],
    ]);
  });

  it("still lists every student, unassigned, when the assignment list fails", async () => {
    mockApi.getAllAssignmentsPage.mockRejectedValue(new Error("500"));
    const store = load();

    const loaded = await store.getAllStudents();

    expect(loaded.map((s) => [s.id, s.assignedAdvisorId])).toEqual([
      ["s1", ""],
      ["s2", ""],
    ]);
  });

  it("degrades to empty caches when the student or consultant list fails", async () => {
    mockApi.getStudents.mockRejectedValue(new Error("500"));
    mockApi.getConsultants.mockRejectedValue(new Error("500"));
    const store = load();
    await expect(store.getAdminStats()).resolves.toMatchObject({ totalStudents: 0, totalAdvisors: 0 });
  });
});

describe("getAdminEarnings", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 2, 15) }); // March 2026
  });
  afterEach(() => jest.useRealTimers());

  it("returns the last 12 months, paid by paidAt and pending by createdAt, across pages", async () => {
    mockApi.getPayments
      .mockResolvedValueOnce({
        data: [
          { id: "1", amount: "100", status: "paid", paidAt: "2026-03-02T10:00:00", createdAt: "2026-01-01T10:00:00" },
          { id: "2", amount: 50, status: "pending", createdAt: "2026-03-03T10:00:00" },
          { id: "3", amount: "abc", status: "paid", paidAt: "2026-03-03T10:00:00", createdAt: "2026-03-03T10:00:00" },
        ],
        pagination: { page: 1, limit: 100, total: 101 },
      })
      .mockResolvedValueOnce({
        data: [{ id: "4", amount: 25, status: "paid", paidAt: null, createdAt: "2026-02-10T10:00:00" }],
        pagination: { page: 2, limit: 100, total: 101 },
      });
    const store = load();

    const months = await store.getAdminEarnings();

    expect(mockApi.getPayments.mock.calls).toEqual([[1, 100], [2, 100]]);
    expect(months).toHaveLength(12);
    expect(months[0].month).toBe("2025-04");
    expect(months.at(-1)).toEqual({ month: "2026-03", revenue: 100, pending: 50 });
    expect(months.at(-2)).toEqual({ month: "2026-02", revenue: 25, pending: 0 });
  });
});

describe("assignment changes", () => {
  it("replaces existing assignments and assigns by consultant user id", async () => {
    const store = load();
    await store.getAllStudents();

    await store.assignStudentToAdvisor("s1", "c1");

    expect(mockApi.permanentDeleteAssignment).toHaveBeenCalledWith("as1");
    expect(mockApi.createAssignment).toHaveBeenCalledWith({ consultantId: "cu1", studentId: "s1", studentFeedback: "", adminNotes: "" });
    expect(store.getAdvisorStudents("c1").map((s) => s.id)).toEqual(["s1"]);
  });

  it("falls back to the profile id when the consultant lookup fails", async () => {
    const store = load();
    mockApi.getAssignments.mockRejectedValue(new Error("500"));
    mockApi.getConsultantById.mockRejectedValue(new Error("404"));

    await store.assignStudentToAdvisor("sX", "c9");

    expect(mockApi.createAssignment).toHaveBeenCalledWith(expect.objectContaining({ consultantId: "c9", studentId: "sX" }));
  });

  it("unassigns by deleting every assignment", async () => {
    const store = load();
    await store.getAllStudents();

    await store.unassignStudent("s1");

    expect(mockApi.permanentDeleteAssignment).toHaveBeenCalledWith("as1");
    expect(store.getUnassignedStudents().map((s) => s.id)).toEqual(["s1", "s2"]);
  });
});

describe("consultant changes", () => {
  it("creates a consultant with a 100 student limit and reloads the list", async () => {
    const store = load();
    await store.addAdvisor({ firstName: "A", lastName: "B", email: "a@b", password: "pw" });
    expect(mockApi.createConsultant).toHaveBeenCalledWith(expect.objectContaining({ email: "a@b", maxActiveStudents: 100 }));
    expect(mockApi.getConsultants).toHaveBeenCalled();
  });

  it("rethrows a failed create", async () => {
    mockApi.createConsultant.mockRejectedValue(new ApiError(409, "exists"));
    await expect(load().addAdvisor({ firstName: "A", lastName: "B", email: "a@b", password: "pw" })).rejects.toMatchObject({ status: 409 });
  });

  it("toggles activation through the consultant user id", async () => {
    const store = load();
    await store.loadAdvisors();

    await store.toggleAdvisorActive("c1", true);
    expect(mockApi.deactivateConsultant).toHaveBeenCalledWith("cu1");
    expect(store.getAdvisorById("c1")?.isActive).toBe(false);

    await store.toggleAdvisorActive("c1", false);
    expect(mockApi.activateConsultant).toHaveBeenCalledWith("cu1");
  });

  it("removes a deleted consultant, treating 404 as already gone but rethrowing other errors", async () => {
    const store = load();
    await store.loadAdvisors();

    mockApi.deleteConsultant.mockRejectedValueOnce(new ApiError(404, "gone"));
    await store.deleteAdvisor("c1");
    expect(store.getAdvisorById("c1")).toBeNull();

    mockApi.deleteConsultant.mockRejectedValueOnce(new ApiError(403, "forbidden"));
    await expect(store.deleteAdvisor("c2")).rejects.toMatchObject({ status: 403 });
  });

  it("updates a consultant and reloads", async () => {
    const store = load();
    await store.updateAdvisor("c1", { user: { firstName: "X" } });
    expect(mockApi.updateConsultant).toHaveBeenCalledWith("c1", { user: { firstName: "X" } });
    expect(mockApi.getConsultants).toHaveBeenCalled();
  });
});

describe("students and local payments", () => {
  it("deletes a student, tolerating 404", async () => {
    const store = load();
    await store.getAllStudents();
    mockApi.deleteStudent.mockRejectedValueOnce(new ApiError(404, "gone"));

    await store.deleteStudent("s1");

    expect(mockApi.deleteStudent).toHaveBeenCalledWith("s1");
    expect((await store.getAllStudents()).map((s) => s.id)).toEqual(["s2"]);

    mockApi.deleteStudent.mockRejectedValueOnce(new ApiError(500, "boom"));
    await expect(store.deleteStudent("s2")).rejects.toMatchObject({ status: 500 });
  });

  it("adds, updates and removes in-memory payment requests", async () => {
    const store = load();
    await store.getAllStudents();

    store.addPaymentRequest("s1", { title: "Fee", description: "Jan", amount: 100 });
    store.addPaymentRequest("missing", { title: "x", description: "", amount: 1 });
    let [s1] = await store.getAllStudents();
    expect(s1.payments).toEqual([expect.objectContaining({ description: "Fee — Jan", amount: 100, currency: "TRY", status: "pending" })]);

    const id = s1.payments[0].id;
    store.updatePaymentStatus("s1", id, "paid");
    [s1] = await store.getAllStudents();
    expect(s1.payments[0].status).toBe("paid");

    store.deletePayment("s1", id);
    [s1] = await store.getAllStudents();
    expect(s1.payments).toEqual([]);
  });

  it("returns static admin info", () => {
    expect(load().getAdminInfo()).toMatchObject({ id: "admin1", firstName: "Admin" });
  });
});

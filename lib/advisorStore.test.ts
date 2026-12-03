// advisorStore keeps module-level state, so each test loads a fresh copy.
const mockApi = {
  getStudentById: jest.fn(),
  getMyAssignments: jest.fn(),
  getMe: jest.fn(),
  getApplications: jest.fn(),
  createApplication: jest.fn(),
  updateApplication: jest.fn(),
  deleteApplication: jest.fn(),
  getAppointments: jest.fn(),
  createAppointment: jest.fn(),
  updateAppointment: jest.fn(),
  deleteAppointment: jest.fn(),
  getPayments: jest.fn(),
  createPayment: jest.fn(),
  updatePayment: jest.fn(),
};
const fwd = (name: keyof typeof mockApi) => (...a: unknown[]) => mockApi[name](...a);

jest.mock("@/lib/api/students", () => ({ getStudentById: fwd("getStudentById") }));
jest.mock("@/lib/api/assignments", () => ({ getMyAssignments: fwd("getMyAssignments") }));
jest.mock("@/lib/api/me", () => ({ getMe: fwd("getMe") }));
jest.mock("@/lib/api/applications", () => ({
  getApplications: fwd("getApplications"),
  createApplication: fwd("createApplication"),
  updateApplication: fwd("updateApplication"),
  deleteApplication: fwd("deleteApplication"),
}));
jest.mock("@/lib/api/appointments", () => ({
  getAppointments: fwd("getAppointments"),
  createAppointment: fwd("createAppointment"),
  updateAppointment: fwd("updateAppointment"),
  deleteAppointment: fwd("deleteAppointment"),
}));
jest.mock("@/lib/api/payments", () => ({
  getPayments: fwd("getPayments"),
  createPayment: fwd("createPayment"),
  updatePayment: fwd("updatePayment"),
}));

import type { Appointment, Payment } from "@/types/crm";

type Store = typeof import("./advisorStore");

function load(): Store {
  let mod: Store | undefined;
  jest.isolateModules(() => {
    // Fresh module instance per test; isolateModules needs a synchronous require.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require("./advisorStore");
  });
  return mod!;
}

// Ids are UUIDs; the store derives a numeric local id from the first 8 hex digits.
const APP_ID = "0000000a-0000-0000-0000-000000000000";
const APPT_ID = "0000000b-0000-0000-0000-000000000000";
const PAY_ID = "0000000c-0000-0000-0000-000000000000";

const studentResponse = {
  id: "user-1",
  firstName: "Ada",
  lastName: "Yilmaz",
  email: "ada@x",
  phone: "1",
  birthDate: "2000-01-02T00:00:00.000Z",
  status: "active",
  studentProfile: {
    id: "profile-1",
    userId: "user-1",
    nationality: "TR",
    currentEducationLevel: "bachelor",
    targetEducationLevel: "master",
    countryOfResidence: "DE",
    targetPrograms: [{ country: "DE", program: "CS" }],
  },
};

beforeEach(() => {
  Object.values(mockApi).forEach((m) => m.mockReset());
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
  mockApi.getMe.mockResolvedValue({ id: "me", firstName: "Can", lastName: "Demir", email: "can@x", consultantProfile: { id: "cp-1" } });
  mockApi.getMyAssignments.mockResolvedValue([{ studentId: "user-1" }]);
  mockApi.getStudentById.mockResolvedValue(studentResponse);
  mockApi.getApplications.mockResolvedValue([
    { id: APP_ID, title: "TUM", universityName: "TUM", targetProgram: "CS", targetCity: "München", targetState: "BY", status: "applied", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-02T00:00:00Z" },
  ]);
  mockApi.getAppointments.mockResolvedValue([
    { id: APPT_ID, title: "Call", scheduledAt: "2026-02-01T09:00:00", durationMinutes: 45, status: "upcoming", meetingLink: "https://meet", consultant: { firstName: "Can", lastName: "Demir" } },
  ]);
  mockApi.getPayments.mockResolvedValue({ data: [{ id: PAY_ID, amount: 100, currency: "EUR", status: "paid", paidAt: "2026-01-05T00:00:00Z", createdAt: "2026-01-01T00:00:00Z", note: "Fee" }] });
});

afterEach(() => jest.restoreAllMocks());

async function loaded() {
  const store = load();
  await store.getAdvisorStats();
  return store;
}

describe("initialisation", () => {
  it("loads the advisor and every assigned student with their sub-data", async () => {
    const store = await loaded();

    expect(store.getAdvisorInfo()).toMatchObject({ id: "me", avatar: "CD" });
    expect(mockApi.getStudentById).toHaveBeenCalledWith("user-1");
    expect(mockApi.getPayments).toHaveBeenCalledWith(1, 100, "user-1");

    const [s] = store.getAllStudentData();
    expect(s.id).toBe("profile-1");
    expect(s.userId).toBe("user-1");
    expect(s.preInterview).toMatchObject({ firstName: "Ada", educationStatus: "universite_mezunu", birthDate: "2000-01-02" });
    expect(s.applications).toEqual([
      expect.objectContaining({ id: 10, institution: "TUM", location: "München, BY", status: "pending", applicationDate: "2026-01-01" }),
    ]);
    expect(s.appointments).toEqual([
      expect.objectContaining({ id: 11, date: "2026-02-01", startTime: "09:00", endTime: "09:45", locationType: "zoom", advisorName: "Can Demir" }),
    ]);
    expect(s.payments).toEqual([expect.objectContaining({ id: 12, amount: 100, status: "paid", date: "2026-01-05", description: "Fee" })]);
  });

  it("summarises students and stats", async () => {
    const store = load();
    await expect(store.getAdvisorStats()).resolves.toEqual({
      totalStudents: 1,
      pendingApplications: 1,
      upcomingAppointments: 1,
      unreadMessages: 0,
    });
    await expect(store.getStudents()).resolves.toEqual([
      expect.objectContaining({ id: "profile-1", firstName: "Ada", applicationCount: 1, latestStatus: "pending", targetCountry: "DE" }),
    ]);
    expect(mockApi.getMe).toHaveBeenCalledTimes(1);
  });

  it("keeps the student when sub-data requests fail", async () => {
    mockApi.getApplications.mockRejectedValue(new Error("403"));
    mockApi.getAppointments.mockRejectedValue(new Error("403"));
    mockApi.getPayments.mockRejectedValue(new Error("403"));
    const store = await loaded();
    expect(store.getAllStudentData()[0]).toMatchObject({ applications: [], appointments: [], payments: [] });
  });

  it("returns null for a user without a student profile or a failing lookup", async () => {
    const store = load();
    mockApi.getStudentById.mockResolvedValueOnce({ id: "u9" });
    await expect(store.getStudentById("u9")).resolves.toBeNull();
    mockApi.getStudentById.mockRejectedValueOnce(new Error("404"));
    await expect(store.getStudentById("u8")).resolves.toBeNull();
  });

  it("ends up empty when /me fails", async () => {
    mockApi.getMe.mockRejectedValue(new Error("401"));
    const store = load();
    await expect(store.getAdvisorStats()).resolves.toMatchObject({ totalStudents: 0 });
  });
});

describe("applications", () => {
  it("creates against the student's user id and maps the status", async () => {
    const store = await loaded();
    mockApi.createApplication.mockResolvedValue({ id: "000000ff-0000-0000-0000-000000000000" });
    const app = { id: 0, institution: "LMU", program: "Math", location: "München", status: "approved" } as never;

    await store.addApplication("profile-1", app);

    expect(mockApi.createApplication).toHaveBeenCalledWith({
      studentId: "user-1",
      title: "LMU",
      universityName: "LMU",
      targetProgram: "Math",
      targetCity: "München",
      status: "accepted",
    });
    expect(store.getAllStudentData()[0].applications.at(-1)).toMatchObject({ id: 255, institution: "LMU" });
  });

  it("updates through the backend id and splits the location", async () => {
    const store = await loaded();
    await store.updateApplication("profile-1", 10, { status: "rejected", institution: "TUM", location: "München, Bayern" });

    expect(mockApi.updateApplication).toHaveBeenCalledWith(APP_ID, {
      status: "rejected",
      universityName: "TUM",
      targetProgram: undefined,
      targetCity: "München",
      targetState: "Bayern",
    });
    expect(store.getAllStudentData()[0].applications[0].status).toBe("rejected");
  });

  it("deletes locally even when the backend refuses", async () => {
    const store = await loaded();
    mockApi.deleteApplication.mockRejectedValue(new Error("403"));
    await store.deleteApplication("profile-1", 10);
    expect(mockApi.deleteApplication).toHaveBeenCalledWith(APP_ID);
    expect(store.getAllStudentData()[0].applications).toEqual([]);
  });
});

describe("appointments", () => {
  const appt = (over: Partial<Appointment> = {}) =>
    ({ id: 0, title: "Kickoff", date: "2026-03-01", startTime: "10:00", endTime: "11:30", notes: "n", meetingLink: "https://m", status: "upcoming", ...over }) as Appointment;

  it("creates with the duration, the student's user id and the advisor's consultant id", async () => {
    const store = await loaded();
    mockApi.createAppointment.mockResolvedValue({ id: "000000aa-0000-0000-0000-000000000000" });

    await store.addAppointment("profile-1", appt());

    expect(mockApi.createAppointment).toHaveBeenCalledWith({
      studentId: "user-1",
      title: "Kickoff",
      scheduledAt: new Date("2026-03-01T10:00:00").toISOString(),
      durationMinutes: 90,
      description: "n",
      meetingLink: "https://m",
      consultantId: "cp-1",
    });
    expect(store.getAllStudentData()[0].appointments.at(-1)?.id).toBe(170);
  });

  it("defaults to 30 minutes when the end is not after the start", async () => {
    const store = await loaded();
    mockApi.createAppointment.mockResolvedValue({ id: "000000ab-0000-0000-0000-000000000000" });
    await store.addAppointment("profile-1", appt({ endTime: "10:00" }));
    expect(mockApi.createAppointment.mock.calls[0][0].durationMinutes).toBe(30);
  });

  it("updates only the changed fields", async () => {
    const store = await loaded();
    await store.updateAppointment("profile-1", 11, { title: "New", date: "2026-02-02", startTime: "08:00" });
    expect(mockApi.updateAppointment).toHaveBeenCalledWith(APPT_ID, {
      title: "New",
      scheduledAt: new Date("2026-02-02T08:00:00").toISOString(),
    });
  });

  it("cancels (keeps, marked cancelled) and deletes (removes)", async () => {
    const store = await loaded();
    await store.cancelAppointment("profile-1", 11);
    expect(mockApi.deleteAppointment).toHaveBeenCalledWith(APPT_ID);
    expect(store.getAllStudentData()[0].appointments[0].status).toBe("cancelled");

    await store.deleteAppointment("profile-1", 11);
    expect(store.getAllStudentData()[0].appointments).toEqual([]);
  });
});

describe("payments", () => {
  it("creates a payment for the student's user id, which the backend validates", async () => {
    const store = await loaded();
    mockApi.createPayment.mockResolvedValue({ id: "000000bb-0000-0000-0000-000000000000" });
    const payment = { id: 0, description: "Fee", amount: 200, currency: "", date: "2026-03-01", status: "paid", category: "consulting" } as Payment;

    await store.addPayment("profile-1", payment);

    expect(mockApi.createPayment).toHaveBeenCalledWith({
      studentId: "user-1",
      amount: 200,
      currency: "EUR",
      note: "Fee",
      status: "paid",
      paidAt: "2026-03-01",
    });
    expect(store.getAllStudentData()[0].payments.at(-1)?.id).toBe(187);
  });

  it("marks a payment paid with a timestamp and back to pending without one", async () => {
    const store = await loaded();
    await store.updatePaymentStatus("profile-1", 12, "pending");
    expect(mockApi.updatePayment).toHaveBeenLastCalledWith(PAY_ID, { status: "pending", paidAt: null });

    await store.updatePaymentStatus("profile-1", 12, "paid");
    expect(mockApi.updatePayment).toHaveBeenLastCalledWith(PAY_ID, { status: "paid", paidAt: expect.any(String) });
    expect(store.getAllStudentData()[0].payments[0].status).toBe("paid");
  });
});

describe("in-memory documents and translations", () => {
  it("assigns, annotates, updates and removes documents", async () => {
    const store = await loaded();
    store.assignDocument("profile-1", { id: 1, name: "Passport", status: "missing" } as never);
    store.updateDocumentStatus("profile-1", 1, "approved");
    store.updateDocumentNote("profile-1", 1, "ok");
    expect(store.getAllStudentData()[0].documents[0]).toMatchObject({ status: "approved", advisorNote: "ok" });

    store.removeDocument("profile-1", 1);
    expect(store.getAllStudentData()[0].documents).toEqual([]);
  });

  it("completes a translation with a date", async () => {
    const store = await loaded();
    store.addTranslation("profile-1", { id: "t1", status: "pending" } as never);
    store.updateTranslationStatus("profile-1", "t1", "completed");
    expect(store.getAllStudentData()[0].translations[0]).toMatchObject({ status: "completed", completionDate: expect.any(String) });
  });
});

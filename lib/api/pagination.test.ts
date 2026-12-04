// Response-shape handling and multi-page loading of the list wrappers.
import { apiFetch } from "./client";
import { getAllMyApplications, getApplications } from "./applications";
import { getAppointments, getMyAppointments } from "./appointments";
import { getAssignments, getMyAssignments } from "./assignments";
import {
  getAllStudentDocuments,
  getMyRequiredDocuments,
  getRequiredDocuments,
  getStudentDocuments,
  approvalStateOf,
  isAdminOnlyDocumentType,
} from "./documents";
import { getConsultants } from "./users";
import { fetchAllPages, MAX_PAGES } from "./pagination";

jest.mock("./client", () => ({ apiFetch: jest.fn() }));

const fetchMock = apiFetch as jest.Mock;
const items = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}` }));
const page = (data: unknown[], total: number, p = 1) => ({ data, pagination: { page: p, limit: 100, total } });
const paths = () => fetchMock.mock.calls.map(([p]) => p as string);

beforeEach(() => fetchMock.mockReset());

describe("getApplications", () => {
  it("walks pages until the total is reached and keeps the filters", async () => {
    fetchMock
      .mockResolvedValueOnce(page(items("a", 100), 150, 1))
      .mockResolvedValueOnce(page(items("b", 50), 150, 2));

    const result = await getApplications({ studentId: "s1", status: "applied" });

    expect(result).toHaveLength(150);
    expect(paths()).toEqual([
      "/api/v1/applications?limit=100&studentId=s1&status=applied&page=1",
      "/api/v1/applications?limit=100&studentId=s1&status=applied&page=2",
    ]);
  });

  it("accepts a bare array response and stops", async () => {
    fetchMock.mockResolvedValueOnce(items("a", 3));
    await expect(getApplications()).resolves.toHaveLength(3);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("stops on an empty page even if the total says otherwise", async () => {
    fetchMock.mockResolvedValueOnce(page(items("a", 100), 500)).mockResolvedValueOnce(page([], 500));
    await expect(getApplications()).resolves.toHaveLength(100);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("stops when the response has no pagination block", async () => {
    fetchMock.mockResolvedValueOnce({ data: items("a", 100) });
    await expect(getApplications()).resolves.toHaveLength(100);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("getAllMyApplications", () => {
  it("requests 100 per page and collects all pages", async () => {
    fetchMock.mockResolvedValueOnce(page(items("a", 100), 101)).mockResolvedValueOnce(page(items("b", 1), 101, 2));

    await expect(getAllMyApplications()).resolves.toHaveLength(101);
    expect(paths()).toEqual([
      "/api/v1/me/applications?page=1&limit=100",
      "/api/v1/me/applications?page=2&limit=100",
    ]);
  });
});

describe("getAppointments", () => {
  it("passes date filters and stops at the total", async () => {
    fetchMock.mockResolvedValueOnce(page(items("p", 2), 2));

    await expect(
      getAppointments({ consultantId: "c1", from: "2026-01-01", to: "2026-01-31" })
    ).resolves.toHaveLength(2);
    expect(paths()).toEqual(["/api/v1/appointments?limit=100&consultantId=c1&from=2026-01-01&to=2026-01-31&page=1"]);
  });
});

describe("getMyAppointments", () => {
  it("starts at the requested page and follows the total", async () => {
    fetchMock.mockResolvedValueOnce(page(items("p", 100), 200, 3)).mockResolvedValueOnce(page(items("q", 100), 200, 4));

    await expect(getMyAppointments(3, 100, "2026-01-01", "2026-02-01")).resolves.toHaveLength(200);
    expect(paths()).toEqual([
      "/api/v1/me/appointments?limit=100&from=2026-01-01&to=2026-02-01&page=3",
      "/api/v1/me/appointments?limit=100&from=2026-01-01&to=2026-02-01&page=4",
    ]);
  });

  it("accepts a bare array", async () => {
    fetchMock.mockResolvedValueOnce(items("p", 1));
    await expect(getMyAppointments()).resolves.toEqual([{ id: "p0" }]);
  });
});

describe("list responses as array or { data }", () => {
  it.each([
    ["getAssignments", () => getAssignments()],
    ["getMyAssignments", () => getMyAssignments()],
    ["getRequiredDocuments", () => getRequiredDocuments("s1")],
    ["getMyRequiredDocuments", () => getMyRequiredDocuments()],
    ["getStudentDocuments", () => getStudentDocuments("s1")],
  ])("%s unwraps both shapes and tolerates a missing data field", async (_n, call) => {
    fetchMock.mockResolvedValueOnce([{ id: "x" }]);
    await expect(call()).resolves.toEqual([{ id: "x" }]);
    fetchMock.mockResolvedValueOnce({ data: [{ id: "y" }] });
    await expect(call()).resolves.toEqual([{ id: "y" }]);
    fetchMock.mockResolvedValueOnce({});
    await expect(call()).resolves.toEqual([]);
  });
});

describe("getAllStudentDocuments", () => {
  it("drops duplicates a backend returns across pages and stops when a page brings nothing new", async () => {
    fetchMock
      .mockResolvedValueOnce({ data: items("d", 100) })
      .mockResolvedValueOnce({ data: items("d", 100) });

    const result = await getAllStudentDocuments("s1");

    expect(result).toHaveLength(100);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("stops after a short page when there is no total", async () => {
    fetchMock.mockResolvedValueOnce(items("d", 5));
    await expect(getAllStudentDocuments("s1")).resolves.toHaveLength(5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("document helpers", () => {
  it.each([
    [null, "pending"],
    [{ reviewStatus: "accepted" }, "approved"],
    [{ reviewStatus: "rejected" }, "rejected"],
    [{ reviewStatus: "pending", status: "uploaded" }, "pending"],
  ])("approvalStateOf(%j) is %s", (doc, state) => {
    expect(approvalStateOf(doc)).toBe(state);
  });

  it("treats contract document types as admin-only, case-insensitively", () => {
    expect(isAdminOnlyDocumentType({ name: "SOZLESME:lisans" })).toBe(true);
    expect(isAdminOnlyDocumentType({ name: "passport" })).toBe(false);
    expect(isAdminOnlyDocumentType(null)).toBe(false);
  });
});

describe("users.getConsultants", () => {
  it("maps consultant profiles to user rows with an active flag", async () => {
    fetchMock.mockResolvedValueOnce({
      data: [
        { id: "c1", firstName: "A", lastName: "B", email: "a@x", isActive: true },
        { id: "c2", firstName: "C", lastName: "D", email: "c@x", isActive: false },
        { id: "c3", firstName: "E", lastName: "F", email: "e@x" },
      ],
      pagination: { page: 1, limit: 100, total: 3 },
    });

    const result = await getConsultants();

    expect(paths()).toEqual(["/api/v1/consultants?page=1&limit=100"]);
    expect(result.map((c) => [c.id, c.role, c.status])).toEqual([
      ["c1", "consultant", "active"],
      ["c2", "consultant", "inactive"],
      ["c3", "consultant", "active"],
    ]);
  });

  it("returns an empty list when the request fails", async () => {
    fetchMock.mockRejectedValueOnce(new Error("500"));
    await expect(getConsultants()).resolves.toEqual([]);
  });
});

describe("fetchAllPages", () => {
  const pager = (total: number, serverLimit?: number) =>
    jest.fn(async (p: number, limit: number) => {
      const size = serverLimit ?? limit;
      const start = (p - 1) * size;
      return { data: items("r", Math.max(0, Math.min(size, total - start))), pagination: { page: p, limit: size, total } };
    });

  it("loads every row across pages, one request per page", async () => {
    const fetchPage = pager(250);
    await expect(fetchAllPages(fetchPage)).resolves.toHaveLength(250);
    expect(fetchPage.mock.calls).toEqual([[1, 100], [2, 100], [3, 100]]);
  });

  it("stops when the total is reached on a full page, without an extra request", async () => {
    const fetchPage = pager(200);
    await expect(fetchAllPages(fetchPage)).resolves.toHaveLength(200);
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it("stops on an empty first page", async () => {
    const fetchPage = pager(0);
    await expect(fetchAllPages(fetchPage)).resolves.toEqual([]);
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it("uses the server's page limit when it clamps the requested size", async () => {
    const fetchPage = pager(45, 20);
    await expect(fetchAllPages(fetchPage)).resolves.toHaveLength(45);
    expect(fetchPage).toHaveBeenCalledTimes(3);
  });

  it("stops at maxPages and reports the cap", async () => {
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    const fetchPage = jest.fn(async (p: number, limit: number) => ({
      data: items("r", limit),
      pagination: { page: p, limit, total: Number.MAX_SAFE_INTEGER },
    }));

    await expect(fetchAllPages(fetchPage, { limit: 10, maxPages: 3 })).resolves.toHaveLength(30);
    expect(fetchPage).toHaveBeenCalledTimes(3);
    expect(error).toHaveBeenCalledWith(expect.stringContaining("3-page cap"));
    error.mockRestore();
  });

  it("defaults to MAX_PAGES", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    const fetchPage = jest.fn(async (p: number, limit: number) => ({
      data: items("r", limit),
      pagination: { page: p, limit, total: Number.MAX_SAFE_INTEGER },
    }));
    await fetchAllPages(fetchPage, { limit: 1 });
    expect(fetchPage).toHaveBeenCalledTimes(MAX_PAGES);
    jest.restoreAllMocks();
  });
});

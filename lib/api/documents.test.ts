import { getAllStudentDocuments, type ApiDocument } from "./documents";
import { apiFetch } from "./client";

jest.mock("./client", () => ({ apiFetch: jest.fn() }));

it("loads every page of a student's uploaded documents", async () => {
  const first = Array.from({ length: 100 }, (_, index) => ({ id: `doc-${index}` })) as ApiDocument[];
  const last = [{ id: "doc-100" }] as ApiDocument[];
  const fetchMock = apiFetch as jest.Mock;
  fetchMock.mockResolvedValueOnce({ data: first, pagination: { page: 1, limit: 100, total: 101 } });
  fetchMock.mockResolvedValueOnce({ data: last, pagination: { page: 2, limit: 100, total: 101 } });

  const result = await getAllStudentDocuments("student-1");
  expect(result).toHaveLength(101);
  expect(result.at(-1)?.id).toBe("doc-100");
  expect(fetchMock).toHaveBeenCalledWith("/api/v1/documents?studentId=student-1&page=2&limit=100");
});

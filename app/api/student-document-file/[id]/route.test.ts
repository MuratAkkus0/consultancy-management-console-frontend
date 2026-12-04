/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { GET } from "./route";

const STALE_MESSAGE =
  "The stored file no longer matches the confirmed upload. Please upload it again.";

let fetchMock: jest.Mock;
const originalBackend = process.env.NEXT_PUBLIC_BACKEND_URL;

beforeEach(() => {
  process.env.NEXT_PUBLIC_BACKEND_URL = "https://api.example.test";
  fetchMock = jest.fn();
  global.fetch = fetchMock;
});

afterAll(() => {
  process.env.NEXT_PUBLIC_BACKEND_URL = originalBackend;
});

const call = (id: string) =>
  GET(new NextRequest(`https://app.example.test/api/student-document-file/${id}`), {
    params: Promise.resolve({ id }),
  });

describe("student-document-file proxy", () => {
  it("passes a 409 from download-url through with the backend message", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: STALE_MESSAGE }, { status: 409 }));

    const res = await call("doc-1");

    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.test/api/v1/documents/doc-1/download-url",
      expect.anything()
    );
    expect(res.status).toBe(409);
    await expect(res.json()).resolves.toEqual({ error: STALE_MESSAGE });
  });

  it("falls back to the generic message when the backend body has none", async () => {
    fetchMock.mockResolvedValue(new Response("not json", { status: 404 }));

    const res = await call("doc-1");

    expect(res.status).toBe(404);
    await expect(res.json()).resolves.toEqual({ error: "Document is unavailable" });
  });
});

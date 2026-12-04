import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const backend = process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/+$/, "");
  if (!backend || !/^[a-zA-Z0-9_-]+$/.test(id)) {
    return NextResponse.json({ error: "Invalid document request" }, { status: 400 });
  }

  const cookie = request.headers.get("cookie") ?? "";
  const authorization = request.headers.get("authorization") ?? "";
  const metadataResponse = await fetch(`${backend}/api/v1/documents/${encodeURIComponent(id)}/download-url`, {
    headers: { cookie, ...(authorization ? { authorization } : {}) },
    cache: "no-store",
  });
  if (!metadataResponse.ok) {
    // Pass the backend status and message through (e.g. 409 "upload it
    // again") instead of collapsing every failure into one generic error.
    let message = "Document is unavailable";
    try {
      const body = await metadataResponse.json() as { error?: unknown };
      if (typeof body.error === "string" && body.error) message = body.error;
    } catch {}
    return NextResponse.json({ error: message }, { status: metadataResponse.status });
  }

  const { url } = await metadataResponse.json() as { url?: string };
  if (!url) return NextResponse.json({ error: "Download URL is missing" }, { status: 502 });
  let fileUrl: URL;
  try { fileUrl = new URL(url, backend); }
  catch { return NextResponse.json({ error: "Download URL is invalid" }, { status: 502 }); }
  if (fileUrl.protocol !== "https:" && fileUrl.protocol !== "http:") {
    return NextResponse.json({ error: "Download URL is invalid" }, { status: 502 });
  }

  const sameBackend = fileUrl.origin === new URL(backend).origin;
  const fileResponse = await fetch(fileUrl, {
    headers: sameBackend ? { cookie, ...(authorization ? { authorization } : {}) } : undefined,
    cache: "no-store",
  });
  if (!fileResponse.ok || !fileResponse.body) {
    return NextResponse.json({ error: "Document download failed" }, { status: fileResponse.ok ? 502 : fileResponse.status });
  }

  return new Response(fileResponse.body, {
    headers: {
      "Content-Type": fileResponse.headers.get("content-type") ?? "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

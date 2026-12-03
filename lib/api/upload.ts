// Direct-to-S3 uploads (AKK-138/2).
//
// The backend returns a presigned POST ({ upload: { url, fields } }) whose
// signed policy pins the key, the Content-Type, server-side encryption and
// content-length-range, so S3 itself refuses an oversize or wrongly typed file
// before anything is stored. During rollout the backend also still sends the
// deprecated presigned PUT (uploadUrl + uploadHeaders); a backend that does not
// send `upload` yet is served through that PUT.

export interface PresignedPost {
  url: string;
  fields: Record<string, string>;
}

// The upload part of a create response, in either backend version.
export interface UploadResponseFields {
  upload?: PresignedPost;
  uploadUrl?: string;
  uploadHeaders?: Record<string, string>;
}

export type UploadTarget =
  | { method: "POST"; url: string; fields: Record<string, string> }
  | { method: "PUT"; url: string; headers: Record<string, string> };

// Why S3 refused the file, for a user-facing message:
// - tooLarge: over the size limit (EntityTooLarge) or empty (EntityTooSmall)
// - rejected: the policy did not match (wrong file type) or the link expired
// - failed:   anything else (network, 5xx)
export type UploadFailure = "tooLarge" | "rejected" | "failed";

export type UploadResult =
  | { ok: true }
  | { ok: false; reason: UploadFailure; status: number };

export function toUploadTarget(
  res: UploadResponseFields,
  fallbackHeaders: Record<string, string> = {}
): UploadTarget {
  if (res.upload?.url) {
    return { method: "POST", url: res.upload.url, fields: res.upload.fields ?? {} };
  }
  return {
    method: "PUT",
    url: res.uploadUrl ?? "",
    headers: res.uploadHeaders ?? fallbackHeaders,
  };
}

// S3 reads the policy fields before the file and ignores every field after
// the file, so the order matters: all signed fields first, the file last.
export function buildUploadFormData(
  fields: Record<string, string>,
  file: Blob,
  fileName?: string
): FormData {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    form.append(name, value);
  }
  if (fileName !== undefined) {
    form.append("file", file, fileName);
  } else {
    form.append("file", file);
  }
  return form;
}

// S3 error bodies are XML: <Error><Code>EntityTooLarge</Code>…</Error>.
async function s3ErrorCode(res: Response): Promise<string | null> {
  try {
    const text = await res.text();
    return /<Code>([^<]+)<\/Code>/.exec(text)?.[1] ?? null;
  } catch {
    return null;
  }
}

export async function classifyUploadFailure(res: Response): Promise<UploadFailure> {
  if (res.status !== 400 && res.status !== 403) return "failed";
  const code = await s3ErrorCode(res);
  if (code === "EntityTooLarge" || code === "EntityTooSmall") return "tooLarge";
  // 403 AccessDenied ("Invalid according to Policy"): Content-Type or another
  // signed condition did not match, or the policy expired.
  return "rejected";
}

export async function uploadToStorage(
  target: UploadTarget,
  file: Blob,
  fileName?: string
): Promise<UploadResult> {
  let res: Response;
  try {
    res =
      target.method === "POST"
        ? await fetch(target.url, {
            method: "POST",
            body: buildUploadFormData(target.fields, file, fileName),
          })
        : await fetch(target.url, {
            method: "PUT",
            headers: target.headers,
            body: file,
          });
  } catch {
    return { ok: false, reason: "failed", status: 0 };
  }
  if (res.ok) return { ok: true };
  return { ok: false, reason: await classifyUploadFailure(res), status: res.status };
}

// i18n key under a page's `upload` namespace for a failure reason.
export function uploadFailureKey(reason: UploadFailure): string {
  switch (reason) {
    case "tooLarge":
      return "upload.tooLarge";
    case "rejected":
      return "upload.rejected";
    default:
      return "upload.uploadFailed";
  }
}

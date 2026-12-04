export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type UploadKind = "pdf" | "docx" | "txt" | "md" | "csv";

const EXT: Record<string, UploadKind> = { pdf: "pdf", docx: "docx", txt: "txt", md: "md", csv: "csv" };

export interface UploadCheck {
  ok: boolean;
  kind?: UploadKind;
  error?: string;
}

/** Validates by extension AND content signature — the client-supplied MIME type is never trusted. */
export function validateUpload(name: string, bytes: Uint8Array): UploadCheck {
  if (bytes.byteLength === 0) return { ok: false, error: "The file is empty." };
  if (bytes.byteLength > MAX_UPLOAD_BYTES) return { ok: false, error: `File is larger than ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.` };
  const ext = name.toLowerCase().split(".").pop() ?? "";
  const kind = EXT[ext];
  if (!kind) return { ok: false, error: "Unsupported file type. Upload PDF, DOCX, TXT, MD or CSV." };
  const head = bytes.subarray(0, 8);
  if (kind === "pdf") {
    const sig = String.fromCharCode(...bytes.subarray(0, 1024).slice(0, 1024)).includes("%PDF-");
    if (!sig) return { ok: false, error: "This file is not a valid PDF." };
  } else if (kind === "docx") {
    if (!(head[0] === 0x50 && head[1] === 0x4b)) return { ok: false, error: "This file is not a valid DOCX." };
  } else {
    // text formats: reject binary content (NUL bytes)
    const sample = bytes.subarray(0, 4096);
    if (sample.includes(0)) return { ok: false, error: "This file does not look like plain text." };
  }
  return { ok: true, kind };
}

export function safeFilename(name: string): string {
  return name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "document";
}

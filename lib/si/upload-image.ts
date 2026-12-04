/** Validates a base64 image by its bytes. The browser-declared type is ignored: only real PNG/JPEG/WebP up to 4 MB pass. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export function sniffImageType(b: Uint8Array): "image/png" | "image/jpeg" | "image/webp" | null {
  if (b.length > 12 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
}

export function decodeImage(base64: string): { mediaType: "image/png" | "image/jpeg" | "image/webp"; data: Uint8Array } | null {
  const clean = base64.replace(/^data:[^;]+;base64,/, "");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(clean)) return null;
  const buf = Buffer.from(clean, "base64");
  if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) return null;
  const mediaType = sniffImageType(buf);
  return mediaType ? { mediaType, data: new Uint8Array(buf) } : null;
}

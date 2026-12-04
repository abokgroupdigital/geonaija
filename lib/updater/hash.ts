import { createHash } from "node:crypto";

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Hash of normalised text so cosmetic whitespace changes don't look like content changes. */
export const contentHash = (s: string) => sha256(s.replace(/\s+/g, " ").trim());

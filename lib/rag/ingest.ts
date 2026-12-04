import Papa from "papaparse";
import prisma from "@/lib/prisma";
import { sha256 } from "@/lib/updater/hash";
import { chunkPages, type PageText } from "./chunker";
import { embedTexts } from "./embeddings";
import type { UploadKind } from "@/lib/security/upload";

export async function extractPages(kind: UploadKind, bytes: Uint8Array): Promise<PageText[]> {
  switch (kind) {
    case "pdf": {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(new Uint8Array(bytes));
      const { text } = await extractText(pdf, { mergePages: false });
      return (text as string[]).map((t, i) => ({ page: i + 1, text: t })).filter((p) => p.text.trim());
    }
    case "docx": {
      const mammoth = await import("mammoth");
      const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
      return [{ text: value }];
    }
    case "csv": {
      const parsed = Papa.parse<Record<string, string>>(Buffer.from(bytes).toString("utf8"), { header: true, skipEmptyLines: true });
      const rows = parsed.data;
      const pages: PageText[] = [];
      for (let i = 0; i < rows.length; i += 25) {
        pages.push({ page: Math.floor(i / 25) + 1, text: rows.slice(i, i + 25).map((r, j) => `Row ${i + j + 1}: ` + Object.entries(r).map(([k, v]) => `${k}=${v}`).join("; ")).join("\n\n") });
      }
      return pages;
    }
    default:
      return [{ text: Buffer.from(bytes).toString("utf8") }];
  }
}

export const MAX_CHUNKS_PER_DOC = 1500;
export const MAX_DOCS_PER_USER = 25;

export async function ingestUpload(ownerId: string, filename: string, kind: UploadKind, bytes: Uint8Array) {
  const count = await prisma.knowledgeDocument.count({ where: { ownerId } });
  if (count >= MAX_DOCS_PER_USER) throw new Error(`You can store up to ${MAX_DOCS_PER_USER} documents. Delete one first.`);

  const pages = await extractPages(kind, bytes);
  const chunks = chunkPages(pages).slice(0, MAX_CHUNKS_PER_DOC);
  if (chunks.length === 0) throw new Error("No readable text found. Scanned/image-only PDFs are not supported yet.");
  const embeddings = await embedTexts(chunks.map((c) => c.content));

  const doc = await prisma.knowledgeDocument.create({
    data: {
      ownerId, title: filename, kind: "USER_DOCUMENT", mimeType: kind, sizeBytes: bytes.byteLength, sha256: sha256(Buffer.from(bytes).toString("base64")),
      chunks: { create: chunks.map((c, i) => ({ chunkIndex: c.index, content: c.content, page: c.page, section: c.section, embedding: embeddings?.[i] ?? [] })) },
    },
    select: { id: true, title: true },
  });
  return { ...doc, chunks: chunks.length, embedded: Boolean(embeddings) };
}

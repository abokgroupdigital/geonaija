import { apiUser } from "@/lib/auth";
import { analyseCsv } from "@/lib/data/analyze";
import { clientKey, rateLimit, tooMany } from "@/lib/security/ratelimit";
import { validateUpload } from "@/lib/security/upload";

export async function POST(req: Request) {
  const user = await apiUser();
  const rl = rateLimit(`data:${clientKey(req, user?.id)}`, user ? 20 : 5, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Attach a CSV in the 'file' field" }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateUpload(file.name, bytes);
  if (!check.ok || check.kind !== "csv") return Response.json({ error: check.error ?? "Only CSV files are supported for analysis." }, { status: 400 });
  try {
    const groupBy = form?.get("groupBy"), compare = form?.get("compare");
    return Response.json(analyseCsv(Buffer.from(bytes).toString("utf8"), { groupBy: typeof groupBy === "string" ? groupBy : undefined, compare: typeof compare === "string" ? compare : undefined }));
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Could not analyse the file" }, { status: 422 });
  }
}

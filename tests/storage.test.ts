import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_IMAGE_BYTES, deleteStoredImage, objectPath, publicUrl, storageConfig, uploadImage, validateImage } from "../lib/storage";

const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const WEBP = new Uint8Array([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBPVP8 ")]);
const cfg = { url: "https://x.supabase.co", key: "sb_secret_abc", bucket: "geonaija-media" };

test("config: needs https URL + key; bucket default", () => {
  assert.equal(storageConfig({} as NodeJS.ProcessEnv), null);
  assert.equal(storageConfig({ SUPABASE_URL: "http://x", SUPABASE_SERVICE_ROLE_KEY: "k" } as unknown as NodeJS.ProcessEnv), null);
  assert.deepEqual(storageConfig({ SUPABASE_URL: "https://x.supabase.co/", SUPABASE_SERVICE_ROLE_KEY: " k " } as unknown as NodeJS.ProcessEnv), { url: "https://x.supabase.co", key: "k", bucket: "geonaija-media" });
});

test("validateImage trusts content, not the name", () => {
  assert.deepEqual(validateImage("a.jpg", JPG), { ok: true, ext: "jpg", contentType: "image/jpeg" });
  assert.deepEqual(validateImage("a.PNG", PNG), { ok: true, ext: "png", contentType: "image/png" });
  assert.deepEqual(validateImage("a.webp", WEBP), { ok: true, ext: "webp", contentType: "image/webp" });
  assert.deepEqual(validateImage("photo.png", JPG), { ok: true, ext: "jpg", contentType: "image/jpeg" }); // renamed JPG is stored as JPG
  assert.equal(validateImage("a.jpg", new TextEncoder().encode("<svg onload=alert(1)>")).ok, false);
  assert.equal(validateImage("a.svg", JPG).ok, false);
  assert.equal(validateImage("a.gif", JPG).ok, false);
  assert.equal(validateImage("a.jpg", new Uint8Array(0)).ok, false);
  assert.equal(validateImage("a.jpg", new Uint8Array(MAX_IMAGE_BYTES + 1).fill(0xff)).ok, false);
});

test("objectPath is safe and predictable", () => {
  const p = objectPath("State Images", "../../Kano Emir's Palace!!.JPG", "jpg", new Date("2026-11-24T00:00:00Z"), "abcd1234");
  assert.equal(p, "state-images/2026-11/abcd1234-kano-emir-s-palace.jpg");
  assert.ok(!objectPath("../x", "..", "png").includes(".."));
});

test("upload: sends apikey (and Bearer only for JWT keys), returns public URL", async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response("{}", { status: 200 }); }) as unknown as typeof fetch;
  const url = await uploadImage(cfg, "a/b.jpg", JPG, "image/jpeg", f);
  assert.equal(url, publicUrl(cfg, "a/b.jpg"));
  assert.equal(calls[0].url, "https://x.supabase.co/storage/v1/object/geonaija-media/a/b.jpg");
  const h = calls[0].init.headers as Record<string, string>;
  assert.equal(h.apikey, "sb_secret_abc"); assert.equal(h.Authorization, undefined); assert.equal(h["x-upsert"], "false");
  await uploadImage({ ...cfg, key: "eyJhbGciOi" }, "a.jpg", JPG, "image/jpeg", f);
  assert.equal((calls[1].init.headers as Record<string, string>).Authorization, "Bearer eyJhbGciOi");
});

test("upload: creates the bucket once if missing, then retries; other errors throw", async () => {
  const seen: string[] = [];
  let first = true;
  const f = (async (url: string, init: RequestInit) => {
    seen.push(`${init.method} ${url.replace(cfg.url, "")}`);
    if (url.includes("/object/") && first) { first = false; return new Response(JSON.stringify({ message: "Bucket not found" }), { status: 404 }); }
    return new Response("{}", { status: 200 });
  }) as unknown as typeof fetch;
  await uploadImage(cfg, "a.jpg", JPG, "image/jpeg", f);
  assert.deepEqual(seen, ["POST /storage/v1/object/geonaija-media/a.jpg", "POST /storage/v1/bucket", "POST /storage/v1/object/geonaija-media/a.jpg"]);
  const bad = (async () => new Response("no", { status: 500 })) as unknown as typeof fetch;
  await assert.rejects(uploadImage(cfg, "a.jpg", JPG, "image/jpeg", bad), /Upload failed \(500\)/);
});

test("delete only touches our own bucket", async () => {
  let n = 0;
  const f = (async () => { n++; return new Response("{}"); }) as unknown as typeof fetch;
  assert.equal(await deleteStoredImage(cfg, "https://evil.example/a.jpg", f), false);
  assert.equal(await deleteStoredImage(cfg, "/images/states/kano.jpg", f), false);
  assert.equal(await deleteStoredImage(cfg, publicUrl(cfg, "../secret"), f), false);
  assert.equal(n, 0);
  assert.equal(await deleteStoredImage(cfg, publicUrl(cfg, "a/b.jpg"), f), true);
  assert.equal(n, 1);
});

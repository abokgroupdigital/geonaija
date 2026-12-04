import type { ReactNode } from "react";

export const inputCls = "w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-sm text-ink outline-none focus:border-primary";
export const btnCls = "rounded-lg bg-primary px-4 py-1.5 text-sm font-semibold text-white hover:bg-primary-dark";
export const btnGhostCls = "rounded-lg border border-border px-3 py-1 text-xs font-semibold text-ink hover:bg-border-soft";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-medium text-body">
      {label}
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-0.5 block text-[11px] font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-white p-4">
      {title && <h2 className="mb-3 font-display font-semibold text-ink">{title}</h2>}
      {children}
    </section>
  );
}

export const PHOTO_HELP = "https:// address, or a file you put under public/images/ (e.g. /images/states/kano.jpg). Credit and licence are shown beside the photo on the site.";

export const UPLOAD_HELP = "Choose a JPG, PNG or WebP file (up to 4 MB) to upload it to storage. A chosen file replaces the address above. Credit and licence are still required.";

/** Photo upload box; shows a hint instead when Supabase Storage is not configured. */
export function UploadField({ name, enabled }: { name: string; enabled: boolean }) {
  if (!enabled) return <p className="text-xs text-muted">Uploads need SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example). Until then, paste a photo address.</p>;
  return (
    <Field label="Or upload a photo" hint={UPLOAD_HELP}>
      <input type="file" name={name} accept="image/jpeg,image/png,image/webp" className={`${inputCls} file:mr-3 file:rounded file:border-0 file:bg-mint file:px-2 file:py-1 file:text-xs`} />
    </Field>
  );
}

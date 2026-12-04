# GeoNaija Admin Dashboard additions

## Included
- Dynamic state cards use the existing `State.imageUrl` and `State.imageStatus` fields, with a dimmed image overlay and state name.
- Admin visual content manager for state banners and governor portraits.
- Admin attraction/institution upsert form using the existing `Place` model, extended with descriptive metadata.
- Supabase Storage-backed admin image upload endpoint and central `MediaItem` metadata records.
- News article database model, admin publishing form, public `/news` feed and `/news/[slug]` article pages.
- Branding configuration page for logo assets and site name; shared `SiteNav` reads the configured logo/name.
- New admin navigation entries.

## Required environment
Configure these server-side variables (never expose the service role key to the browser):

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SUPABASE_SERVICE_ROLE_KEY
SUPABASE_STORAGE_BUCKET=geonaija-media
```

Create a **public** Supabase Storage bucket named `geonaija-media` (or set another bucket name). The upload endpoint uses the service role key only on the server and restricts uploads to JPG, PNG, WebP and AVIF up to 8 MB.

## Database deployment
From the `geonaija/` project directory:

```bash
npx prisma migrate deploy
npx prisma generate
npm run typecheck
npm run build
```

The migration is `20261116000100_admin_news_media`. It adds the new news/media/branding tables and descriptive fields to the existing `places` table. It does not recreate `State` or `Place`, because those models already existed in this codebase.

## Operational notes
- Existing state and governor photo approval rules are preserved; admin-uploaded images are marked `APPROVED`.
- Image upload requires the Supabase bucket and environment variables above. Without them, the dashboard reports a clear configuration error.
- News is manual editorial publishing. No automated feed ingestion or unverified auto-publishing has been enabled.
- The `MediaItem` table records uploads. Deleting an asset from storage is intentionally not exposed in this first implementation to avoid deleting files still referenced by content.
- The existing state profile page remains the canonical source for detailed state content.

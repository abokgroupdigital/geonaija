import { requireAdmin } from "@/lib/auth";
import { storageConfig } from "@/lib/storage";
import { DEFAULTS, HOMEPAGE_CATEGORIES } from "@/lib/si/homepage-assets";
import { loadAssetRows, loadHomeCards } from "@/lib/si/homepage-db";
import HomepageImageManager, { type ManagerCard } from "./HomepageImageManager";

export const dynamic = "force-dynamic";

export default async function AdminSiHomepage() {
  await requireAdmin(); // the API route re-checks the role on every request as well
  const [rows, cards] = await Promise.all([loadAssetRows(), loadHomeCards()]);
  const items: ManagerCard[] = HOMEPAGE_CATEGORIES.map((category) => {
    const row = rows.find((r) => r.category === category);
    const shown = cards.find((c) => c.category === category)!;
    return {
      category, hint: DEFAULTS[category].adminHint,
      title: row?.title || DEFAULTS[category].title, description: row?.description || DEFAULTS[category].description,
      altText: row?.altText ?? "", imageCredit: row?.imageCredit ?? "", imageLicense: row?.imageLicense ?? "", sourceUrl: row?.sourceUrl ?? "",
      isActive: row?.isActive ?? true, hasOwnImage: !!row?.imageUrl,
      shownUrl: shown.image?.url ?? null, shownAlt: shown.image?.alt ?? "", shownFromLibrary: shown.fromLibrary,
    };
  });
  return (
    <div className="space-y-4 text-sm">
      <div>
        <h1 className="font-display text-xl font-bold text-ink">GeoNaija SI Homepage Management</h1>
        <p className="mt-1 text-muted">Homepage Discovery Images: the four cards under “Discover GeoNaija” on <a href="/si" target="_blank" rel="noopener noreferrer" className="text-primary underline">/si</a>. Upload a picture, add its credit, and save: the homepage updates straight away, with no code change.</p>
      </div>
      <HomepageImageManager items={items} storageReady={!!storageConfig()} />
    </div>
  );
}

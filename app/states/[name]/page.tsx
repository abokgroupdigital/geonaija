import Link from "next/link";
import { permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import { getAllStatesLite, getStateDetailsByName } from "../../actions";
import { BRAND } from "@/lib/seo";
import { buildStateSeo, stateUrl, type GeoRecord } from "@/lib/state-geography";
import { stateDisplayName } from "@/lib/state-profile";
import { publicSiteUrl } from "@/lib/admin-host";
import StateProfile from "../../components/state-profile/StateProfile";
import DbNotice from "../../components/DbNotice";
import { classifyDbError } from "@/lib/db-health";

// Incremental static regeneration: each state page is built once, then re-validated in the background
// (and immediately after an admin edit). Names not known at build time are rendered on first visit.
export const revalidate = 300;

export async function generateStaticParams() {
  try {
    return (await getAllStatesLite()).map((s) => ({ name: s.name }));
  } catch {
    return []; // database unavailable at build time: pages are simply rendered on first visit
  }
}

function safeDecode(v: string) {
  try { return decodeURIComponent(v); } catch { return v; }
}

/**
 * Title, description, canonical URL, Open Graph and Twitter card for each state, built from the state's own record (lib/state-geography.ts).
 * `title.absolute` keeps the title exactly as written (the site-wide " | GeoNaija" suffix would push it past a search result's width).
 * A name that is not a state gets no index. A lookup failure falls back to the site defaults rather than breaking the page.
 */
export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const { name } = await params;
  let state: Awaited<ReturnType<typeof getStateDetailsByName>> = null;
  try { state = await getStateDetailsByName(safeDecode(name)); } catch { return {}; }
  if (!state) return { title: "State not found", robots: { index: false, follow: true } };

  const { title, description } = buildStateSeo(state as GeoRecord);
  const url = stateUrl(publicSiteUrl(), state.name);
  const display = stateDisplayName(state.name);
  const hero = state.imageStatus === "APPROVED" && state.imageUrl ? { url: state.imageUrl, alt: state.imageAlt || `${display}: ${state.capital} and the surrounding landscape` } : null;
  const image = hero ?? { url: BRAND.ogImage.path, width: BRAND.ogImage.width, height: BRAND.ogImage.height, alt: BRAND.ogImage.alt };
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: { index: true, follow: true },
    openGraph: { type: "website", url, siteName: BRAND.name, title, description, locale: "en_NG", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: image.url, alt: image.alt }] },
  };
}

export default async function StateProfilePage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  let state;
  try {
    state = await getStateDetailsByName(safeDecode(name));
  } catch (e) {
    console.error("State profile: database error:", e);
    return <DbNotice issue={classifyDbError(e) as "OTHER"} />;
  }

  if (!state) {
    // /states/nasarawa and /states/NASARAWA are the same page: send them (permanently) to the one canonical address.
    try {
      const match = (await getAllStatesLite()).find((s) => s.name.toLowerCase() === safeDecode(name).trim().toLowerCase());
      if (match) permanentRedirect(`/states/${encodeURIComponent(match.name)}`);
    } catch (e) {
      if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
    }
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-6 text-center">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">
            No profile yet for {safeDecode(name)}
          </h1>
          <p className="mt-2 text-sm text-muted">More states are being added zone by zone.</p>
          <Link href="/states" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
            ← Back to all states
          </Link>
        </div>
      </main>
    );
  }

  return <StateProfile state={state as GeoRecord} />;
}
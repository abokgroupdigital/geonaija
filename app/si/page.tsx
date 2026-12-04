import SiWorkspace from "./SiWorkspace";
import type { SiUser } from "./Sidebar";
import prisma from "@/lib/prisma";
import { authEnabled, getCurrentUser } from "@/lib/auth";
import { usableModels } from "@/lib/si/config";
import { loadSiPageData } from "@/lib/si/glance";

export const metadata = { title: "GeoNaija SI — learn, research, explore, plan trips, create", description: "Learn, research, explore Nigeria, plan trips and create with GeoNaija System Intelligence." };
export const dynamic = "force-dynamic";

const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

export default async function SiPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const current = await getCurrentUser().catch(() => null);
  let visionAvailable = false;
  try { visionAvailable = usableModels().some((m) => m.capabilities?.includes("vision")); } catch { /* misconfigured env: the chat endpoint reports it */ }

  let user: SiUser | null = null;
  if (current) {
    const p = await prisma.profile.findUnique({ where: { id: current.id }, select: { fullName: true, email: true, avatarUrl: true, role: true } }).catch(() => null);
    const email = p?.email ?? current.email;
    user = { name: p?.fullName?.trim() || email.split("@")[0], role: titleCase(String(p?.role ?? current.role)), avatarUrl: p?.avatarUrl ?? null, isAdmin: current.role === "ADMIN" };
  }
  const data = await loadSiPageData();

  return (
    <main>
      <SiWorkspace initialQuery={q?.slice(0, 500)} authAvailable={authEnabled()} visionAvailable={visionAvailable} user={user} states={data.states} glance={data.glance} cards={data.cards} popular={data.popular} />
    </main>
  );
}

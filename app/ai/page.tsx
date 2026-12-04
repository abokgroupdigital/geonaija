import SiteNav from "@/app/components/geonaija/SiteNav";
import SiteFooter from "@/app/components/geonaija/SiteFooter";
import AiWorkspace from "./AiWorkspace";
import { authEnabled, getCurrentUser } from "@/lib/auth";

export const metadata = { title: "GeoNaija AI — learn, research, create, explore", description: "Learn, prepare for exams, research, work on projects, explore Nigeria and plan trips with GeoNaija AI." };
export const dynamic = "force-dynamic";

export default async function AiPage() {
  const user = await getCurrentUser().catch(() => null);
  return (
    <main className="min-h-screen bg-page pb-16 md:pb-0">
      <SiteNav active="/ai" />
      <AiWorkspace signedIn={Boolean(user)} authAvailable={authEnabled()} />
      <SiteFooter />
    </main>
  );
}

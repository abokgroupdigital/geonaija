import InstitutionManager from "../_institutions";

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  return <InstitutionManager section="universities" state={(await searchParams).state} />;
}

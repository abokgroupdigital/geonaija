import InstitutionManager from "../_institutions";

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  return <InstitutionManager section="schools" state={(await searchParams).state} />;
}

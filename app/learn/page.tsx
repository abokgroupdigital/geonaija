import { getCurriculumOverview } from "../actions";
import LearnClient from "./LearnClient";

export default async function LearnPage() {
  const subjects = await getCurriculumOverview();
  return <LearnClient subjects={subjects} />;
}
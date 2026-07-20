import { getAllResources } from "../actions";
import ResourcesClient from "./ResourcesClient";

export default async function ResourcesPage() {
  const resources = await getAllResources();
  return <ResourcesClient resources={resources} />;
}
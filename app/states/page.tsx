import { getAllStatesLite } from "../actions";
import StatesClient from "./StatesClient";

export default async function StatesPage() {
  const profiled = await getAllStatesLite();
  return <StatesClient profiledNames={profiled.map((s) => s.name)} />;
}
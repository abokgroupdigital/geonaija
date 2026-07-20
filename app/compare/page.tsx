import { getAllStatesLite, getStateDetails } from "../actions";
import CompareClient from "./CompareClient";

export default async function ComparePage() {
  const options = await getAllStatesLite();
  const defaultA = options.find((s) => s.id === "NG-LA")?.id ?? options[0]?.id ?? null;
  const defaultB = options.find((s) => s.id === "NG-KN")?.id ?? options[1]?.id ?? null;

  const [stateA, stateB] = await Promise.all([
    defaultA ? getStateDetails(defaultA) : null,
    defaultB ? getStateDetails(defaultB) : null,
  ]);

  return (
    <CompareClient
      options={options}
      initialIsoA={defaultA ?? ""}
      initialIsoB={defaultB ?? ""}
      initialStateA={stateA}
      initialStateB={stateB}
    />
  );
}
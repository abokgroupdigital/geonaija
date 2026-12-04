"use client";

import { useMemo } from "react";
import { prepareMathCached } from "@/lib/si/math-format";
import { buildMathHelp } from "@/lib/si/math-symbols";
import Markdown from "./Markdown";

/**
 * Collapsed "Maths help" under an answer: what each symbol used means in simple English, and the main equations read
 * aloud in plain words. Built by GeoNaija from the answer itself, so it is there whether or not the model explained the
 * notation. Shown only when the answer contains something to explain; closed by default so it never clutters the lesson.
 */
export default function MathHelp({ text }: { text: string }) {
  const help = useMemo(() => buildMathHelp(prepareMathCached(text)), [text]);
  if (!help.symbols.length && !help.readings.length) return null;
  return (
    <details className="mt-2 rounded-lg border border-si-line bg-si-soft px-3 py-2 text-xs text-si-muted">
      <summary className="cursor-pointer select-none font-medium text-si-body">Maths help: what the symbols mean</summary>
      {help.readings.length > 0 && (
        <div className="mt-2">
          <p className="font-semibold text-si-ink">How to read it</p>
          <ul className="mt-1 space-y-2">
            {help.readings.map((r) => (
              <li key={r.latex}>
                <Markdown>{`$${r.latex}$`}</Markdown>
                <p className="text-[13px] leading-5 text-si-body">{r.words}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {help.symbols.length > 0 && (
        <div className="mt-3">
          <p className="font-semibold text-si-ink">Symbols used</p>
          <dl className="mt-1 space-y-1.5">
            {help.symbols.map((s) => (
              <div key={s.id}>
                <dt className="inline font-semibold text-si-ink">{s.symbol} <span className="font-normal text-si-muted">({s.name})</span>: </dt>
                <dd className="inline text-[13px] leading-5 text-si-body">{s.meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </details>
  );
}

# GeoNaija 2.1.5 — Mathematics Teaching Fix

This update improves the existing GeoNaija SI teaching engine so beginner mathematics lessons explain each algebraic transformation instead of compressing several steps into one equation block.

## What changed

- `lib/si/teaching/prompt.ts`
  - Added a mathematics-specific explanation protocol, activated only when the lesson subject is Mathematics.
  - Requires one displayed equation per transformation, with plain-language reasoning between equations.
  - Adds an explicit worked explanation for factorisation by grouping, including dividing each term by its common factor.
  - Requires the follow-up question to assess the skill just taught.

- `lib/si/teaching/quality.ts`
  - Added a deterministic quality check for beginner and elementary lessons.
  - Detects multi-line display-math blocks (including LaTeX aligned/array forms) and requests regeneration with one equation per block and explanations between transformations.

- `tests/si-teaching.test.ts`
  - Added tests for the factorisation teaching rules.
  - Added a regression test that rejects compressed multi-line working.
  - Added a test that allows equations when each is separately explained.

## The example this addresses

For the transition from:

`(w² + 12w) + (-7w - 84) = 0`

to factored terms, SI is now instructed to explain the first group separately:

- Both terms contain `w`.
- `w² ÷ w = w`.
- `12w ÷ w = 12`.
- Therefore, `w² + 12w = w(w + 12)`.

Then it must explain the second group separately:

- Both terms can be divided by `-7`.
- `-7w ÷ -7 = w`.
- `-84 ÷ -7 = 12`.
- Therefore, `-7w - 84 = -7(w + 12)`.

Only after explaining both groups should it show the shared bracket and factorise the expression.

## Installation

1. Extract this ZIP.
2. Copy the contents of the `geonaija` folder into your existing GeoNaija project folder, allowing the three changed files to be replaced.
3. Do not replace your `.env` file or production environment variables.
4. Run:
   - `npm test`
   - `npm run typecheck`
   - `npm run lint`
   - `npm run build`

## Validation note

The source changes and regression cases are included. I could not complete the automated project test suite in this environment because dependency installation did not finish before the execution time limit. The local runtime is also older than the minimum Node.js version declared by some locked development dependencies. Run the checks above in your normal GeoNaija development environment before deployment.

This update changes the tutoring instructions and quality gate; it does not guarantee that every AI model will follow them perfectly. The new quality gate catches one specific failure mode and triggers one regeneration attempt through the existing orchestrator.

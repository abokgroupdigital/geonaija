# GeoNaija SI Math Rendering Hotfix

## Issue fixed
Some model responses wrap LaTeX in ordinary square brackets, for example:

`[ \\text{profit}=x^{2}+5x-6 ]`

Square brackets are not display-math delimiters in Markdown, so the renderer displayed the raw LaTeX source instead of typeset mathematics.

## Change
`lib/si/markdown-schema.ts` now normalises a standalone bracket-wrapped LaTeX equation into a `$$ ... $$` display-math block before `remark-math` and KaTeX process it. It also normalises standalone `\\[ ... \\]` blocks and keeps the existing one-line `$$...$$` handling. Ordinary bracketed prose is not converted.

A regression test was added to `tests/si-render.test.ts` for the exact reported `profit` expression and for ordinary bracketed prose.

## Deployment
Deploy this updated project to Vercel. The fix is in the Markdown rendering pipeline, so changing only the AI prompt or refreshing the browser will not install it. After deployment, reload the GeoNaija SI page and test the same profit expression.

## Verification limitation
A local test run could not be completed in this environment because dependency installation timed out. The normalization expression itself was checked with Node against the exact reported input. Run `npm test` and `npm run typecheck` in the project environment before production deployment.

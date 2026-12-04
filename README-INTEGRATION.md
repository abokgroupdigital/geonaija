# GeoNaija SI maths-rendering update — file bundle

This bundle contains the **complete new files** extracted from the supplied implementation notes.

## Included files
- `lib/si/math-format.ts`
- `lib/si/math-words.ts`
- `lib/si/math-symbols.ts`
- `lib/si/math-style.ts`
- `app/si/math.css`
- `app/si/MathHelp.tsx`
- `tests/si-math.test.ts`

## Important: this is not yet a complete drop-in replacement
The supplied notes only contained partial excerpts for these existing files, so they are deliberately **not** included as replacements:
- `app/si/Markdown.tsx`
- `app/si/MessageView.tsx`
- `lib/si/agents/definitions.ts`
- `lib/si/markdown-schema.ts` (the excerpt looks complete, but it still needs comparison with your current version)

Do not overwrite those existing files using snippets from the notes. Their changes must be merged into your actual project versions.

## Integration checklist
1. Copy the seven included files into the matching paths in your GeoNaija project.
2. Merge the math renderer into `app/si/Markdown.tsx`: import `remark-math`, `rehype-katex`, the shared schema/options/normalizer, `katex/dist/katex.min.css`, and `./math.css`; normalize the Markdown before rendering and add the KaTeX rehype plugin with the sanitiser schema.
3. Merge the `MathHelp` import and panel into `app/si/MessageView.tsx` under assistant answers. Preserve your current message layout and props.
4. Merge the `MATH_STYLE` import and `${MATH_STYLE}` into the Tutor and STEM system prompts in `lib/si/agents/definitions.ts`.
5. Merge the `normalizeMath`, `katexOptions`, and `markdownSchema` exports from the supplied implementation into your current `lib/si/markdown-schema.ts` rather than blindly replacing it.
6. Confirm `katex`, `rehype-katex`, `remark-math`, and `rehype-sanitize` are installed. Do not add duplicate dependencies if already present.
7. Run:
   - `node --import tsx --test tests/si-math.test.ts`
   - `npm test`
   - `npx tsc --noEmit`
   - `npm run build`

The original notes reported the unit tests and type-check passing in their environment, but also said the full production build and browser visual checks were not completed. Re-test in your own project before deploying.

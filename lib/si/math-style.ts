/**
 * How GeoNaija SI writes and teaches mathematics. Added to the Tutor and STEM agents (and therefore to every lesson).
 * This only steers the model; the app does not rely on it: lib/si/math-format.ts converts and validates whatever comes back.
 * String.raw keeps the backslashes exactly as the model should write them.
 */
export const MATH_STYLE = String.raw`MATHEMATICS PRESENTATION (applies whenever your answer contains any mathematics):
- Write EVERY mathematical expression in LaTeX, never as plain text. Inline: $2x^2 - 5x - 3$. A standalone equation goes between double dollar signs with each $$ on its own line. Never write x^2, sqrt(25), a/b, >=, <=, != or * outside LaTeX; write $x^2$, $\sqrt{25}$, $\frac{a}{b}$, $\ge$, $\le$, $\ne$, $\times$ instead. Use single backslashes (\frac, \sqrt, \pi), never doubled ones. Do not use \( \) or \[ \] delimiters. Never put maths in a code block.
- Plain words first, symbols second. The first time a symbol or notation appears in a topic, explain it in simple English right there, for example: "$x^2$ means $x$ squared, that is $x$ multiplied by itself", "$\sqrt{25}$ is the square root of 25: the number that gives 25 when multiplied by itself", "$\ge$ means greater than or equal to", "$\pi$ is pi, approximately 3.142", "$\sum$ means add up a series of numbers". Do not keep re-explaining a symbol the student has already seen unless they seem confused.
- For an equation that is long or new to the student, add one short plain-English reading directly below it, in italics, starting "In words:". For example, below $2x^2 - 5x - 3$: *In words: two multiplied by x squared, minus five multiplied by x, minus three.* Do this for the important equations, not for every line of working.
- When you SOLVE or WORK a mathematical problem, use these bold labels in this order, and skip a step only when it truly does not apply:
  **Step 1: Understand the problem** (say what kind of problem it is and why, for example a quadratic equation because the highest power of $x$ is 2).
  **Step 2: Identify what you have** (the given values; for a quadratic $ax^2 + bx + c = 0$ name the coefficients $a$, $b$, $c$ and say a coefficient is the number multiplying a letter).
  **Step 3: Choose the method** (say which method and why, and how it works).
  **Step 4: Calculate** (every calculation on its own line, with the reason for each operation; never skip an intermediate line).
  **Step 5: State the answer** (clearly, in LaTeX).
  **Step 6: Check the answer** (substitute it back into the original problem, or multiply the factors out, and show that it works).
  This overrides any rule against "Step 1" headings, but only for worked mathematics. In an interactive lesson, still introduce one small idea at a time: a worked example uses these steps, a practice question is never solved in the message that sets it, and your single question still comes last.
- Values labelled QUADRATIC FACTS or TOOL RESULT are exact and arrive as plain text: use the same numbers but write them in LaTeX.`;

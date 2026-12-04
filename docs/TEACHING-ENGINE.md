# GeoNaija SI Teaching Engine

How GeoNaija SI teaches (rather than just answers). Code lives in `lib/si/teaching/`; the orchestrator calls it for teaching requests only.

## 1. Architecture (before → after)

**Before.** One request in, one answer out. `classifier.ts` picked an agent from keywords; the tutor agent was one paragraph ("explain, then ask a check question"); nothing remembered the lesson between messages; a second AI model "verified" complex answers and prefixed a warning when it could not parse its own reply; `MasteryRecord` / `LearningProfile` existed but SI never used them.

**After.**

```
message ─► classifier (teaching intent first) ─► orchestrator
                                                   │  tutor + wantsLesson()?
                                                   ▼
                       teaching/engine.planTurn  ◄── lesson state (stored with the conversation, server-only)
                         · analyzeTurn   (answer / confused / give up / hint / continue / switch / question)
                         · grade by code (MCQ letters, numbers, fractions; misconception diagnosis)
                         · verified practice question from a bank (key computed by code)
                         · exact maths (BigInt rationals) for any equation given
                         · learner record (signed-in, tracking on)
                         · subject mode + level guidance + teaching protocol  ─► system prompt
                         · turn instruction (what to do THIS turn)            ─► user prompt
                                                   ▼
                                       AI model (any provider)
                                                   ▼
                    quality review (deterministic) ─► regenerate once if it breaks a rule
                                                   ▼
                       teaching/engine.completeTurn: strip hidden key block, append verified question,
                       attach graph, update lesson state, emit learning events ─► progress (MasteryRecord)
```

## 2. Why the original "Teach me quadratic equations" failed

1. The classifier tested for words like *equation* before *teach me*, so the request went to the **problem solver**, not the tutor.
2. That path was marked complex and sent to a verifier whose unparsable reply produced "I could not independently confirm this answer".
3. Nothing remembered a question had been asked, so the model could not wait for an answer; it solved its own practice question.
4. `provenanceNote` attached "not independently verified" to ordinary tutoring.

## 3. Files

New (`lib/si/teaching/`): `types`, `level`, `subjects`, `math`, `practice`, `grade`, `turn`, `protocol`, `prompt`, `quality`, `visuals`, `engine`, `detect`, `state`, `progress`.
New elsewhere: `app/api/si/learning/route.ts`, `app/si/LearningPanel.tsx`, `scripts/teaching-eval.ts`, migration `20261203000000_learning_tracking`, tests `si-teaching*.test.ts`.
Modified: `classifier.ts` (teaching intent before STEM; `lessonActive`), `orchestrator.ts` (plan → generate → review → complete; verification policy; exact quadratic facts for the solver), `agents/definitions.ts` (tutor and STEM prompts), `blocks.ts` (`choices`, `diagram`, `lessonInfo`; server-only `lesson`), `conversations.ts` (`loadLessonState`), `app/api/si/chat/route.ts`, `index.ts`, `MessageView.tsx`, `RightPanel.tsx`, `SiWorkspace.tsx`, `lib/education/mastery.ts` (`masteryLevel`), `prisma/schema.prisma`.

## 4. Database

One additive column: `learning_profiles.trackProgress BOOLEAN NOT NULL DEFAULT true` (the student's privacy switch; `LearningProfile` had nowhere to store it). Everything else reuses existing tables:
- **Lesson state** (topic, level, pending question + key, stats) is stored in the assistant message's `blocks.lesson` JSON. It is never copied to the browser (`sanitizeBlocks` drops it) and is deleted with the conversation. Works for anonymous browsers.
- **Learning progress** reuses `MasteryRecord`: a topic row (`Quadratic equations`) and a skill row (`Quadratic equations › calculate the discriminant`). "Often missed" = low-mastery skill rows; "revision" = due or weak topics; "completed" = mastery ≥ 85% over ≥ 3 answers.
- Only **signed-in** students are recorded; anonymous students get the full lesson but no cross-session memory.

Deploy: `npm run db:migrate` (applies `20261203000000_learning_tracking`).

## 5. Teaching behaviour

- **Levels**: beginner / elementary / intermediate / advanced / exam. A stated level is respected (and a saved profile level is used if none is stated). If none: start accessibly ("assumed"), then adapt from answers (3 right in a row raises it, 3 wrong lowers it); a stated level is never overridden.
- **Turn types** are detected by code: new lesson, answer, confused, give up, hint, continue, topic switch, side question. The model is told the result as fact ("GeoNaija checked it: INCORRECT; likely misconception …").
- **Grading is deterministic** for multiple-choice and numeric answers. Banked questions (currently quadratics) have keys computed in exact arithmetic and wrong options carry a misconception explanation, so a student is never marked wrong against a bad key and no second AI call is needed.
- **Model-written questions** (all other subjects) carry a hidden `<lesson>{…}</lesson>` key that is stripped before display and graded by code next turn. These keys are written by the model and are **not** independently verified.
- **Confusion**: never repeats the explanation; simpler words, smaller steps, a different example, a tiny check question; a second confusion steps back to the prerequisite.
- **Subject modes** (`subjects.ts`): mathematics, physics, chemistry, biology, geography, computer science, English, general. Adding a subject is one registry entry.
- **Visuals**: parabola graphs are drawn by code from numbers only and shown as `<img>` (cannot run script). Nothing is generated for questions that do not need one.
- **Quality control** (`quality.ts`, no AI call): rejects disclaimers, over-long replies for beginners, jargon in a beginner's first message, several questions, an exercise solved where it is set, and a revealed key. One regeneration with the problems named; stray disclaimers are stripped as a last resort.
- **Disclaimers**: ordinary teaching carries none. A verifier warning appears only when a verifier actually found a problem (and names it). Quadratics solved in code skip verification. A syllabus note appears only when a syllabus/course was named and not actually retrieved.
- **Curriculum honesty**: SI never says a lesson follows NERDC/WAEC/NECO/JAMB/NOUN unless a curriculum block or the student's document was retrieved. NOUN course codes (e.g. MTH102) are captured; with no material, SI says so once and teaches the standard content.

## 6. Cost control

A teaching turn is one AI call (plus one only if the quality check fails). Grading, level adaptation, verified practice questions, exact maths and graphs cost nothing. In-lesson replies skip database and web look-ups.

## 7. Evaluation

- `npm test`: 277 tests including full lesson simulations of the six acceptance scenarios, run with scripted models.
- `npm run teaching:eval` runs the same scenarios against your real models and prints transcripts and structural checks; `-- --mock` verifies the harness without API calls.

## 8. Known limitations

- Answer quality for real models has not been measured here (no API keys in the build environment). Run `teaching:eval` and read the transcripts.
- Verified banks exist only for quadratics. Other subjects rely on model-written questions and keys.
- Free-text answers are judged by the model, not by code.
- Curriculum coverage is whatever is seeded (NERDC-style topics); there is no NOUN, WAEC, NECO or JAMB syllabus data.
- Diagrams: parabolas only. Number lines, geometry and chemistry structures are not generated.
- The lesson outline (what to teach next) is defined only for the quadratic bank; other topics rely on the model choosing the next step.
- Anonymous students have no cross-session memory.

## 9. Recommended next steps

1. Add banks for linear equations, simultaneous equations, indices, Newton's laws and the mole concept.
2. Load real syllabi (WAEC/NECO/JAMB/NOUN) into `CurriculumTopic` so lessons can be marked "syllabus-checked".
3. Spaced-repetition prompts using `nextReviewAt`; a "daily revision" activity.
4. More diagrams (number lines, geometry, balanced equations).
5. Optional second-model review of model-written answer keys.

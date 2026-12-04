# Technical architecture

| File | Change | Reason |
| --- | --- | --- |
| `src/routes.ts`, `src/components/MobileNav.tsx`, `src/App.tsx` | Shared navigation, direct routes, and projections | Keep existing application entry points and reflect workouts in Today. |
| `src/components/gym/`, `src/components/CoachPanels.tsx` | Gym workspace, editor, live logging, history, charts, private measurements, profile | Reuse existing layout, modal and coaching conventions. |
| `src/engine/gym/workout.ts`, `src/data/exercises.ts` | Pure workout and metric functions, bilingual catalogue | Keep timers, readiness, records and progress deterministic. |
| `src/services/workoutService.ts`, `src/services/firebaseService.ts` | Account-scoped drafts and outbox, private history | Recover after reload and sync through Firebase transactions. |
| `firestore.rules` | Owner-only records and envelope validation | Protect workout data and enforce revision ordering. |
| `scripts/test-gym-*.mjs`, workout unit tests and emulator config | Repeatable tests | Verify authorization, actual activity flow and offline sync on demo Firebase. |

The Gym workspace is loaded on demand. The app derives a journal activity row and optional Fitness Quest credit directly from each eligible workout record. The resulting view updates with corrections and deletes. Gym EXP is a Health progression measure of 10 EXP per recorded active date. This count, participation achievements and rank derive from loaded records. The legacy character EXP, gold, competencies and business progress use their existing sources.

The Firestore collection has 30-item pages and no continuous history listener. Recent records load after account initialization and on reconnect. Manual refresh and older pages are available in History. The PWA bundled interface runs without AI. Pending cloud operations are isolated by account and retained until acknowledged.

# Testing report

Tested against origin/main baseline `41e30ce` and the Gym feature branch with Node 24.21, Chromium, and the Firebase Auth and Firestore emulators. The browser scenarios use a demo project and generated fixture credentials. No production data or service was used for these scenarios.

| Check | Expected | Actual | Status |
| --- | --- | --- | --- |
| Existing baseline tests | Existing tests pass before changes | 31 tests passed | PASS |
| Type check, frontend/PWA and backend build | Build artifacts and service worker compile | All commands completed successfully | PASS |
| Vitest | Timers, units, guided planning, readiness, records, EXP and replay behave deterministically | 37 tests passed across seven files | PASS |
| Express integration | Existing AI, wallet and ecosystem behavior | Three integration tests passed | PASS |
| Firestore rules | Owner can create/correct/tombstone. Staff and another UID are denied. Negative values, wallet changes and replay are rejected. | Emulator exercised all cases | PASS |
| Browser onboarding and re-entry | Sign in at `/gym`, preserve deep link, update profile and reopen draft after refresh and switching tabs | Mobile browser exercised the signed-in flow at 390 px | PASS |
| Browser workout and offline sync | Record loaded sets, start rest, pause/resume, save without network, reconnect and synchronize exactly one workout | Second browser context read the same doc from the Firestore emulator. An additional timed workout persisted an actual 360-second set | PASS |
| Browser progression and correction | Today reflects workout. A linked legacy quest displays completion. Wallet balance stays unchanged. History correction and tombstone reach Firestore. | Demo profile, workout document and both browser contexts checked | PASS |
| Browser localization | Indonesian and English fit mobile and desktop, respectively. | Actual application run at 390 and 1366 px | PASS |
| PWA outage | Running session survives network loss and draft survives browser reload | Offline save and online reload tested separately. Service worker artifacts compiled. | PARTIAL |
| Real phone and hosted staging | Device install, cold offline start and deployment validated | Awaiting separate environment and device run | NOT STARTED |
| Wallet issuance for new workouts | Award proven server-side, traceable, reversible and limited | Issuance held at the dependency gate | BLOCKED |

## Reproduce

```sh
npm run typecheck
npm test
npm run build:all
npm --prefix server test
npx playwright-core install chromium
firebase emulators:exec --only auth,firestore --project demo-levelup-gym 'npm run test:gym:rules && npm run test:gym:browser'
```

Set `GYM_BROWSER_PATH` to use an installed Chromium binary. Set `GYM_EVIDENCE_DIR` to choose the output directory for real Mobile Live, Desktop Gym, Desktop Summary and failure screenshots. The default is `/tmp/levelup-gym-evidence`.

The runtime dependency audit reported five high advisories in the Firebase dependency chain in both the baseline lockfile and the Gym branch. The branch adds two development-only test packages. The production build still emits a size warning for the Firebase chunk.

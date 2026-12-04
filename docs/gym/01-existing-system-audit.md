# Existing system audit and implementation plan

Baseline is origin/main at `41e30ce`. The audit covered App, routes, Header, MobileNav, CoachPanels, DashboardPanels, types, coaching, science, journal, Firebase and device storage, i18n, feature flags, Firestore rules and indexes, Functions, the Express V2 APIs, and the Level Up V2 architecture documents.

| Area | Finding | Implementation decision |
| --- | --- | --- |
| Navigation | App orchestrates auth, pathname handling for admin, desktop cards, five mobile tabs, and flag-gated V2 workspaces. Hosting already handles SPA deep links. | Add a shared five-item app navigation and map Gym to `/gym`. Keep Today tasks and preserve V2 eligibility checks. |
| Fitness and data | GymProfile, workoutPlan, FITNESS quests, optional workout feedback and readiness already work. Journal entries lack stable exercise IDs and actual loads. | Extend GymProfile additively, reuse readiness rules and retain legacy journal/quests. Use a private workout session collection for new detailed records. |
| Progression | Health maps to FITNESS. Legacy science awards EXP, streaks and client-managed reward coins. V2 Competency and Business require separate evidence. | Derive Gym EXP and rank from recorded participation. Show the documented workout in Today and reconcile explicitly linked compatible quests without replaying legacy completion. |
| Rewards | V2 wallet tracks stable keys, but the claim route accepts arbitrary workout target IDs and has no Gym evidence verification. Legacy gold is client writable. | Leave Session-to-wallet issuance gated. Keep both balances and existing quest behavior intact. |
| Privacy and AI | Journal and profile reads are owner-only. Consent governs staff-visible telemetry. Agnes routes and context controls differ across runtimes. Exercise details and sensitive notes need stricter isolation. | Keep the new collection owner-only and derive the Gym journal row locally. Use a deterministic coach, ready for later opt-in AI integration. |
| Tests | Vitest covers coaching, science, journal, homepage and V2 engines. The Express package has API tests. | Add Gym regression tests, emulator ownership checks and a full browser workflow. |

## Incremental plan

1. Add Gym navigation, deep links, profile setup, and a dashboard using actual logged activity. Validate legacy navigation and profile compatibility.
2. Add a bilingual exercise catalogue, program builder and a state machine with recoverable drafts and private session persistence. Derive History, Today, Fitness Quest reconciliation and progress from the same session. Validate retries and correction/deletion behavior.
3. Reuse that data for participation EXP, records, conservative recommendations and basic analytics. Leave wallet issuance, external health integrations and private AI context behind independent review gates.
4. Verify the branch locally. Production requires explicit approval.

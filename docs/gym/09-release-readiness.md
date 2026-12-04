# Release readiness

## Executive summary and phase status

Players can use Gym as a dedicated workspace, configure schedules, save favorites, track a workout in real time and review actual records. Sync and correction were verified with two independently signed-in browser contexts against local Firebase emulators.

| Phase | Status | Evidence | Remaining work |
| --- | --- | --- | --- |
| 0. Audit and design | PASS | Audit against latest origin/main, product map and schema | Review again before deployment |
| 1. Gym workspace | PASS | Bilingual five-item navigation, auth deep link, dashboard and profile in browser | Exercise walkthrough on a physical phone |
| 2. Tracking | PARTIAL | 54 exercises, deterministic and custom programs, live tracking, offline queue, cloud history, corrections and quest reconciliation tested | Server-verified workout reward issuance, licensed exercise demos, and later parity on hosted staging |
| 3. Physical RPG | PARTIAL | Date-based Gym EXP and ranks, traceable participation milestones and personal records | Cross-device all-time summaries, broader achievement catalogue, recovery-day adherence and wallet reconciliation |
| 4. Analytics and recovery | PARTIAL | Date filters, session duration, records, recovery and optional adult body measurements | Monthly and compare-by-exercise trends, synced measurements and consented progress photos |
| 5. Agnes Fitness Coach | NOT STARTED | Rules-based guidance available in recovery and program panels | Consent flow, API safety policy, quota review and validated reports |
| 6. Health ecosystem | NOT STARTED | Stable workout and exercise IDs, storage and release boundaries documented | Provider access and explicit consent for integrations |

See [Architecture and files](04-technical-architecture.md), [Database changes](05-database-schema.md), [Testing and screenshots](07-testing-report.md) and [Security review](08-security-and-privacy.md).

## Release decision

| Environment | Outcome | Reason |
| --- | --- | --- |
| Local Development | GO | Type check, builds, unit, emulator and browser scenarios passed. |
| Hosted staging deployment | NO-GO | An isolated Firebase staging project and staging device verification are pending. Firebase Hosting previews in an existing project can share its data and rules. |
| Production deployment | NO-GO | Requires explicit approval, hosted staging evidence and review of pre-existing Firebase dependency advisories. Gym wallet issuance has its own authorization gate. |

P0 is staging and wallet provenance. P1 is historical progression and reporting. P2 is licensed media and provider integration. See the [prioritized backlog](06-implementation-backlog.md).

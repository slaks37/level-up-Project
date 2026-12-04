# Implementation backlog

| Priority | Item | Dependency |
| --- | --- | --- |
| P0 | Verify signed-in flows in an isolated hosted staging project and test PWA installation on a real phone. | Staging project, release operator approval and mobile device. |
| P0 | Connect verified workout completions to the server wallet and reconcile corrections and deletes. | Evidence-verifying server endpoint, idempotent canonical award IDs and economics review. |
| P1 | Persist all-time Gym EXP and achievement provenance across pagination and devices. Expand adherence to scheduled recovery. | Backfilled or derived account summary with offline conflict handling. |
| P1 | Expand analytics to weekly and monthly aggregates and exercise trend charts with comparison categories. | Consistent metrics across paginated history. |
| P1 | Add reasoned recommendations with restricted input to the existing Agnes runtime. | Per-account opt-in, youth scope, privacy filter, quota enforcement and safety review. |
| P2 | Add approved exercise demonstrations and optional progress photo storage. | Licensed media and private storage deletion flow. |
| P2 | Apple Health, Health Connect, Garmin, Fitbit, Strava and trainer collaboration. | Platform approval, user consent, signed integrations and account unlink/deletion paths. |

Production release and monetizable rewards each require explicit approval.

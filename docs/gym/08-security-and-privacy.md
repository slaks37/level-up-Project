# Security and privacy

The new Workout Session collection enforces owner-only read and write access, including against staff accounts. The client validates daily logging options and individual numeric bounds. Firestore validates top-level fields, timing invariants, revisions and the compact syntax for each signed-in set value. Workout data stays out of admin telemetry. The legacy profile, journal consent rules and runtime access controls retain their existing paths.

Measurements and unfinished work stay in account-scoped device storage. Explicit deletion clears workout notes and metrics in cloud history. The remaining private tombstone prevents stale clients from replaying the same identity. Loading an empty application on a different device retrieves completed cloud records; drafts and favorites remain associated with their original device.

The Gym feature posts no ledger events. Existing wallet Rules reject browser writes, and the Earn API still needs workout provenance checks before use. User-authored fitness data cannot serve as authoritative monetary evidence. Local play and records are usable with Agnes disabled. In this release, Gym does not send session or body measurements to an AI service.

Physical ranks reflect recorded participation. Adult body measurements are a separate optional control. Programme suggestions use conservative exercise choices and apply the pre-existing readiness logic to reported pain, short sleep and fatigue.

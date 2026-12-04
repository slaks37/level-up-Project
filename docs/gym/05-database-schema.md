# Data schema

GymProfile retains its existing fields. Additive fields store location, equipment choices, per-session time, available weekdays, preferred exercise and a custom goal. Existing profiles use defaults and require no migration.

| Data | Location | Lifetime and ownership |
| --- | --- | --- |
| In-progress or paused session | `levelup_gym_v1:{uid}` in device storage | One live draft per account and browser, including start and pause timestamps, exercise entries and rest deadline |
| Programs and favorites | Same device record | User-editable plans with stable ID, targets and weekdays |
| Completed session | `users/{uid}/workoutSessions/{sessionId}` | Private to the UID, synchronized with a local outbox |
| Body measurement history | Account-scoped device storage | Optional adult entry, same-date overwrite, user deletion and no cloud upload |

The completed document contains schema version, title, local date key, UTC epoch timestamps, active elapsed seconds, revision, optional linked quest ID, fatigue, pain, notes and the set log. Example row `leg-press~l:40000:8;` records 40 kilograms and eight repetitions. Codes `r`, `t`, `d` and `h` store reps, duration, metres plus duration, and holds. Loads use integer grams and time uses seconds. Catalogue IDs anchor performance comparisons regardless of the display language.

Revisions are checked in a Firestore transaction. The same session ID addresses one canonical document. Corrections preserve session identity and logging date. Deletion clears exercise data, title, notes, pain, fatigue and quest linkage, retaining the ID and timing metadata as a private tombstone. The record is indexed by the default single-field `finishedAt` index. Existing historical check-ins and Fitness Quests keep their original shape. No exercise measurements are inferred for them. Deployment order is rules followed by Hosting. Rollback can serve the prior Hosting build while leaving the private workout documents available for a later release.

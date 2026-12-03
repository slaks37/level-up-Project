import { exerciseById, exercises, locationGear, type Equipment, type Tracking } from '../../data/exercises';
import type { GymProfile, Language, PlayerProfile, Quest, WorkoutFeedback } from '../../types';
import { workoutPlan } from '../coaching';
import { getJournalMoment, type DailyEvidence, type JournalEntry, type LoggedActivity } from '../journal';

export type ProgramStyle = 'full' | 'upper' | 'lower' | 'push' | 'pull' | 'legs' | 'cardio' | 'mobility' | 'home' | 'custom';
export const styles: Record<ProgramStyle, [string, string]> = {
  full:['Seluruh tubuh','Full body'], upper:['Tubuh atas','Upper body'], lower:['Tubuh bawah','Lower body'],
  push:['Dorong','Push'], pull:['Tarik','Pull'], legs:['Kaki','Legs'], cardio:['Kardio','Cardio'],
  mobility:['Mobilitas','Mobility'], home:['Latihan rumah','Home workout'], custom:['Program sendiri','Custom workout'],
};
export const MAX_EXERCISES = 10;
export const MAX_SETS = 10;
export const sessionLimitMs = 12 * 60 * 60 * 1000;
export const kgPerLb = 0.45359237;
export const toKg = (weight: number, unit: 'kg' | 'lb') => Math.round(weight * (unit === 'kg' ? 1000 : kgPerLb * 1000)) / 1000;
export const fromKg = (kg: number, unit: 'kg' | 'lb') => Math.round((unit === 'kg' ? kg : kg / kgPerLb) * 100) / 100;

export interface Metrics { reps: number; kg: number; seconds: number; metres: number }
export interface SetEntry { values: Metrics; done: boolean }
export interface ExerciseTarget { exerciseId: string; sets: number; reps: number; seconds: number }
export interface WorkoutTemplate { id: string; name: string; weekdays: number[]; targets: ExerciseTarget[] }
export interface WorkoutExercise extends ExerciseTarget { entries: SetEntry[]; skipped: boolean }
export interface WorkoutDraft {
  id: string; name: string; startedAt: number; runningSince: number | null; activeMs: number; restUntil: number | null;
  exercises: WorkoutExercise[]; selected: number; questId: string; unit: 'kg' | 'lb';
}

export interface WorkoutRecord {
  id: string; version: 1; title: string; dateKey: string; startedAt: number; finishedAt: number; durationSeconds: number;
  revision: number; baseQuestId: string; log: string; fatigue: WorkoutFeedback['fatigue'] | ''; pain: boolean; notes: string;
  status: 'completed' | 'deleted';
}

export function gymGear(profile: GymProfile, location = profile.location ?? (profile.equipment === 'gym' ? 'gym' : 'home')): Equipment[] {
  const available = locationGear[location] || locationGear.home;
  return !profile.availableGear ? available : available.filter(gear => gear === 'none' || profile.availableGear?.includes(gear));
}

export const defaultTarget = (exerciseId: string, sets = 2): ExerciseTarget => ({
  exerciseId, sets, reps: 8, seconds: exerciseById.get(exerciseId)?.category === 'cardio' ? 300 : 25,
});

export function generateProgram(player: PlayerProfile, evidence: DailyEvidence, records: JournalEntry[], style: ProgramStyle,
  lang: Language, history: WorkoutRecord[] = []): WorkoutTemplate | null {
  const profile = player.gym;
  const readiness = workoutPlan(player, evidence, records, lang);
  if (!profile || !readiness?.exercises.length) return null;
  const light = evidence.status === 'rest' || evidence.shortSleep || Boolean(profile.limitations.trim()) ||
    readiness.exercises.every(item => !item.sets && item.minutes === 10);
  const index = lang === 'id' ? 0 : 1;
  const duration = Math.min(90, Math.max(10, profile.sessionMinutes ?? 25));
  const ageRestricted = player.age < 18;
  const gear = gymGear(profile, style === 'home' ? 'home' : undefined);
  const latestRecord = history.find(item => item.status === 'completed');
  const recentSets = decodeLog(latestRecord?.log ?? '');
  const recentExerciseIds = new Set(recentSets.map(entry=>entry.exerciseId));
  const preferredIds = new Set(profile.preferredExercises ?? []);
  const split = {
    full:['legs','chest','back','core'], upper:['chest','back','shoulder','arms'], lower:['legs','legs','core'],
    push:['chest','shoulder','arms'], pull:['back','arms'], legs:['legs','legs','legs'], cardio:['cardio'], mobility:['mobility','stretch'],
    home:['legs','chest','back','core'], custom:['legs','core'],
  }[style];
  const gentle = light || style === 'mobility' || profile.goal === 'mobility';
  const endurance = style === 'cardio' || (profile.goal === 'endurance' && style === 'full');
  const groups = gentle ? (light ? ['mobility','cardio'] : ['mobility','stretch']) : endurance ? ['cardio'] : split;
  const candidates = exercises.filter(exercise => gear.includes(exercise.gear) && exercise.difficulty === 'beginner' &&
    !((ageRestricted || light) && exercise.tracking === 'load') && (!light || exercise.tracking !== 'distance'));
  const pick = (category: string, excluded: Set<string>) => candidates.filter(exercise => exercise.category === category && !excluded.has(exercise.id))
    .sort((a,b) => Number(preferredIds.has(b.id)) - Number(preferredIds.has(a.id)) +
      Number(recentExerciseIds.has(b.id)) - Number(recentExerciseIds.has(a.id)) +
      Number(profile.equipment === 'gym' && b.tracking === 'load') - Number(profile.equipment === 'gym' && a.tracking === 'load'))[0];
  const seen = new Set<string>();
  const targets: ExerciseTarget[] = [];
  const maxExercises = light ? 2 : Math.min(6, Math.max(2, Math.floor(duration / 6)));
  for (const category of groups) {
    const exercise = pick(category, seen);
    if (!exercise || targets.length >= maxExercises) continue;
    seen.add(exercise.id);
    const timed = exercise.tracking === 'time' || exercise.tracking === 'distance';
    const target = defaultTarget(exercise.id, gentle || timed ? 1 : profile.level === 'regular' && !ageRestricted && duration >= 35 ? 3 : 2);
    if (!timed && profile.goal==='muscle' && !light && !ageRestricted) target.reps=10;
    const lastReps=recentSets.filter(row=>row.exerciseId===exercise.id && row.metrics.reps>0).map(row=>row.metrics.reps);
    if (lastReps.length) target.reps=Math.min(target.reps,Math.max(...lastReps));
    if (timed) target.seconds = Math.min(light ? 8 : 25, Math.max(5, duration - 5)) * 60;
    targets.push(target);
  }
  const weekdays = profile.trainingWeekdays?.length ? profile.trainingWeekdays : [1, 3, 5, 6, 0].slice(0, readiness.weekly);
  return {id:'generated-' + style, name: styles[style][index], weekdays, targets};
}

export function startWorkout(program: WorkoutTemplate, id: string, now: number): WorkoutDraft {
  const targets = program.targets.filter(target => exerciseById.has(target.exerciseId)).slice(0, MAX_EXERCISES);
  if (!targets.length) throw Error('EMPTY_WORKOUT');
  return {id, name:program.name.trim().slice(0, 100), startedAt:now, runningSince:now, activeMs:0, restUntil:null,
    exercises:targets.map(exerciseForWorkout), selected:0, questId:'', unit:'kg'};
}

export const newSet = (target: ExerciseTarget): SetEntry => ({ done:false, values:{ reps:target.reps, kg:0, seconds:target.seconds, metres:0 } });
export const exerciseForWorkout = (target: ExerciseTarget): WorkoutExercise => ({
  ...target, skipped:false, entries:Array.from({ length:target.sets }, () => newSet(target)),
});
export const elapsedMs = (draft: WorkoutDraft, now: number) => Math.min(sessionLimitMs, draft.activeMs + (draft.runningSince === null ? 0 : Math.max(0, now - draft.runningSince)));
export const updatePause = (draft: WorkoutDraft, now: number): WorkoutDraft => draft.runningSince === null
  ? { ...draft, runningSince:now } : { ...draft, activeMs:elapsedMs(draft, now), runningSince:null, restUntil:null };
export const restRemaining = (draft: WorkoutDraft, now: number) => Math.max(0, Math.ceil(((draft.restUntil ?? now) - now) / 1000));

function positiveInt(n: number, max: number) { return Number.isInteger(n) && n > 0 && n <= max; }

export function validMetrics(tracking: Tracking, m: Metrics): boolean {
  if (tracking === 'load') return Number.isFinite(m.kg) && m.kg > 0 && m.kg <= 999 && positiveInt(m.reps, 999);
  if (tracking === 'reps') return positiveInt(m.reps, 999);
  if (tracking === 'distance') return positiveInt(m.seconds, 43200) && positiveInt(m.metres, 250000);
  return positiveInt(m.seconds, 43200);
}

export function encodeSet(exerciseId: string, metrics: Metrics): string {
  const exercise = exerciseById.get(exerciseId);
  if (!exercise || !validMetrics(exercise.tracking, metrics)) throw Error('INVALID_SET');
  const code = {
    load: 'l:' + Math.round(metrics.kg * 1000) + ':' + metrics.reps,
    reps: 'r:' + metrics.reps, distance: 'd:' + metrics.metres + ':' + metrics.seconds,
    time: 't:' + metrics.seconds, hold: 'h:' + metrics.seconds,
  }[exercise.tracking];
  if (exercise.tracking === 'load' && Math.round(metrics.kg * 1000) <= 0) throw Error('INVALID_SET');
  return exerciseId + '~' + code + ';';
}

export function decodeLog(log: string): Array<{ exerciseId: string; tracking: Tracking; metrics: Metrics }> {
  return log.split(';').filter(Boolean).flatMap(line => {
    const [exerciseId, values] = line.split('~');
    const exercise = exerciseById.get(exerciseId);
    if (!exercise || !values) return [];
    const [mode, x, y] = values.split(':');
    const metrics = { kg: mode === 'l' ? Number(x) / 1000 : 0, reps:mode === 'r' ? Number(x) : mode === 'l' ? Number(y) : 0,
      metres: mode === 'd' ? Number(x) : 0, seconds:mode === 'd' ? Number(y) : ['t','h'].includes(mode) ? Number(x) : 0 };
    const expected = {load:'l', reps:'r', distance:'d', time:'t', hold:'h'};
    return mode === expected[exercise.tracking] && validMetrics(exercise.tracking, metrics) ? [{exerciseId,tracking:exercise.tracking,metrics}] : [];
  });
}

export function completeWorkout(draft: WorkoutDraft, now: number, feedback: Pick<WorkoutRecord, 'notes' | 'fatigue' | 'pain'>): WorkoutRecord {
  const log = draft.exercises.flatMap(item => item.entries.filter(entry => entry.done).map(entry => encodeSet(item.exerciseId, entry.values))).join('');
  if (!log) throw Error('NO_COMPLETED_SETS');
  if (now < draft.startedAt || draft.exercises.length > MAX_EXERCISES || draft.exercises.some(item => item.entries.length > MAX_SETS)) throw Error('INVALID_WORKOUT');
  return { id:draft.id, version:1, title:draft.name, dateKey:getJournalMoment(new Date(now)).dateKey, startedAt:draft.startedAt,
    finishedAt:now, durationSeconds:Math.ceil(elapsedMs(draft, now) / 1000), revision:1, baseQuestId:draft.questId,
    log, notes:feedback.notes.trim().slice(0,500), fatigue:feedback.fatigue, pain:feedback.pain, status:'completed' };
}

export function sessionStats(record: WorkoutRecord) {
  const entries = decodeLog(record.log);
  const ids = new Set(entries.map(entry => entry.exerciseId));
  return { exercises:ids.size, sets:entries.length, reps:entries.reduce((n, entry) => n + entry.metrics.reps,0),
    volumeKg:Math.round(entries.reduce((n, entry) => n + entry.metrics.kg * entry.metrics.reps,0) * 1000) / 1000 };
}

export function toJournal(record: WorkoutRecord): LoggedActivity {
  return { id:record.dateKey + '-task-session-' + record.id, dateKey:record.dateKey, kind:'activity', title:record.title,
    minutes:Math.ceil(record.durationSeconds / 60), category:'FITNESS', updatedAt:record.finishedAt,
    ...(record.pain || record.fatigue ? { workout:{pain:record.pain,fatigue:record.fatigue || 'manageable',setReps:''} } : {}) };
}

export function matchesExerciseQuest(exerciseId: string, quest: Quest) {
  const exercise = exerciseById.get(exerciseId);
  return Boolean(exercise && Object.values(exercise.name).some(name => name.toLowerCase() === quest.title.trim().toLowerCase()));
}

export function matchingQuest(record: WorkoutRecord, quest: Quest) {
  if (record.status !== 'completed' || record.baseQuestId !== quest.id || quest.category !== 'FITNESS') return false;
  if (quest.unitType === 'MINUTES') return Math.floor(record.durationSeconds / 60) >= quest.defaultQty;
  const sets = decodeLog(record.log).filter(entry => matchesExerciseQuest(entry.exerciseId,quest));
  return sets.length >= (quest.workout?.sets ?? 1) && sets.reduce((sum,item)=>sum+item.metrics.reps,0)>=quest.defaultQty;
}

export function priorPerformance(records: WorkoutRecord[], exerciseId: string, before = Infinity) {
  return records.filter(record => record.status === 'completed' && record.finishedAt < before).sort((a,b)=>b.finishedAt-a.finishedAt)
    .map(record => decodeLog(record.log).filter(entry => entry.exerciseId === exerciseId)).find(entries => entries.length) ?? [];
}

export function recordsFor(records: WorkoutRecord[]) {
  const best = new Map<string, { value: number; unit: 'kg' | 'reps' | 'm' | 's'; sessionId: string }>();
  for (const record of [...records].filter(row=>row.status==='completed').sort((a,b)=>a.finishedAt-b.finishedAt)) {
    for (const set of decodeLog(record.log)) {
      const { metrics, exerciseId, tracking } = set;
      // Compare the same exercise and recorded metric, never a cross-exercise score.
      const unit = tracking === 'load' ? 'kg' : tracking === 'reps' ? 'reps' : tracking === 'distance' ? 'm' : 's';
      const value = unit === 'kg' ? metrics.kg : unit === 'reps' ? metrics.reps : unit === 'm' ? metrics.metres : metrics.seconds;
      if (value > (best.get(exerciseId)?.value ?? 0)) best.set(exerciseId, {value,unit,sessionId:record.id});
    }
  }
  return best;
}

export function fitnessProgress(records: WorkoutRecord[]) {
  const live = records.filter(record=>record.status==='completed');
  const days = new Set(live.map(record=>record.dateKey)).size;
  const thresholds = [0,5,10,25,50,100];
  const rank = ['E','D','C','B','A','S'][thresholds.filter(value=>days>=value).length-1];
  const achievements = [
    {id:'awakening',threshold:1}, {id:'iron-discipline',threshold:10}, {id:'rising-warrior',threshold:25},
  ].flatMap(award => {
    const session = [...live].sort((a,b)=>a.finishedAt-b.finishedAt)[award.threshold - 1];
    return session ? [{id:award.id,sessionId:session.id}] : [];
  });
  return { days, rank, xp:days * 10, achievements };
}

export function progressionAdvice(profile: GymProfile, evidence: DailyEvidence, history: WorkoutRecord[], exerciseId: string, lang: Language) {
  const id = lang === 'id';
  const latest = history.filter(record=>record.status==='completed').sort((a,b)=>b.finishedAt-a.finishedAt)[0];
  const recent = latest && Date.now() - latest.finishedAt < 48 * 3600000;
  if (profile.currentPain || (recent && latest.pain)) return id ? 'Tunda gerakan yang menimbulkan nyeri.' : 'Pause movements that cause pain.';
  if (evidence.status !== 'steady' || profile.limitations.trim() || (recent && latest.fatigue && latest.fatigue !== 'manageable')) {
    return id ? 'Pilih sesi ringan atau ulangi target yang nyaman.' : 'Choose an easier session or repeat a comfortable target.';
  }
  const previous = priorPerformance(history, exerciseId);
  if (previous.length >= 2 && previous.every(set => set.metrics.reps >= 8)) {
    return id ? 'Jika teknik tetap nyaman, pertimbangkan satu repetisi tambahan pada satu set.' : 'If your form stays comfortable, consider adding one repetition to one set.';
  }
  return id ? 'Pertahankan target yang nyaman dan catat hasilnya.' : 'Keep a comfortable target and record how it goes.';
}

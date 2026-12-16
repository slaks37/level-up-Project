import { it, expect } from 'vitest';
import type { PlayerProfile } from '../types';
import { recordGoalUpdate, goalGroups, type GoalUpdate } from './goalReview';
import { createDailyReflection } from './reflection';
import { getDailyEvidence } from './journal';

const player = {
  name: 'Maya',
  goal: 'Buka toko dan belajar gitar',
  dreamSteps: [
    { id: 'a', dreamGoal: 'Buka toko', completed: true },
    { id: 'b', dreamGoal: 'Buka toko', completed: true },
    { id: 'c', dreamGoal: 'Belajar gitar', completed: false },
  ],
  quests: [
    { id: 'ai_q_1', dreamStepId: 'a' },
    { id: 'own', dreamStepId: 'b' },
    { id: 'done', dreamStepId: 'a', completed: true },
    { id: 'other', dreamStepId: 'c' },
  ],
} as unknown as PlayerProfile;
const date = '2026-12-16';
const update: GoalUpdate = { date, status: 'blocked', result: 'Butuh tempat', next: 'Cek harga sewa' };
const reflection = (p: PlayerProfile, key = date) =>
  createDailyReflection({
    player: p,
    owner: 'demo',
    dateKey: key,
    now: Date.parse(key),
    events: [],
    lang: 'id',
    phase: 'morning',
    evidence: getDailyEvidence([], [], key, 22),
  });

it('keeps completed stages open for confirmation and replaces same-day answers', () => {
  const first = recordGoalUpdate(player, 'a', update);
  expect(goalGroups(first)).toHaveLength(2);
  const edited = recordGoalUpdate(first, 'a', { ...update, result: 'Cari lokasi' });
  expect(edited.dreamSteps[0].updates).toEqual([{ ...update, result: 'Cari lokasi' }]);
  expect(reflection(edited).question).toContain('kendala');
  expect(reflection(edited).url).toContain('bible/306/');
});
it('remembers the next step on the following day', () => {
  const p = recordGoalUpdate(player, 'c', update);
  expect(reflection(p, '2026-12-17').question).toContain(update.next);
});
it('requires a result, preserves independent goals, completed tasks and custom tasks', () => {
  expect(recordGoalUpdate(player, 'a', { ...update, status: 'achieved', result: ' ' })).toBe(player);
  const p = recordGoalUpdate(player, 'a', { ...update, status: 'achieved', result: 'Toko dibuka' });
  expect(goalGroups(p).map((g) => g.name)).toEqual(['Belajar gitar']);
  expect(p.quests.map((q) => q.id)).toEqual(['own', 'done', 'other']);
  expect(p.quests[0].dreamStepId).toBeNull();
  expect(reflection(p).message).toContain('Buka toko');
  expect(reflection(p, '2026-12-17').message).toContain('Belajar gitar');
  expect(recordGoalUpdate(p, 'a', update)).toBe(p);
});

it('keeps a single goal grouped for the coach and caps history at 14 updates', () => {
  let p: PlayerProfile = {
    ...player,
    goal: 'Belajar gitar',
    dreamSteps: player.dreamSteps.map(({ dreamGoal: _goal, ...step }) => step),
  };
  for (let i = 1; i <= 16; i++) {
    p = recordGoalUpdate(p, 'a', { ...update, date: '2026-12-' + String(i).padStart(2, '0') });
  }
  expect(p.dreamSteps[0].updates).toHaveLength(14);
  expect(p.dreamSteps.every(s => s.dreamGoal === undefined)).toBe(true);
  expect(goalGroups(p)).toHaveLength(1);
  expect(goalGroups(recordGoalUpdate(p, 'a', { ...update, status: 'achieved' }))).toHaveLength(0);
});

it.each(['id', 'en'] as const)('uses everyday language across all reflection themes in %s', lang => {
  const verses = new Set<string>();
  for (const mood of ['anxious', 'grateful', 'calm'] as const) {
    for (let day = 10; day < 14; day++) {
      const dateKey = '2026-12-' + day;
      const r = createDailyReflection({
        player, owner: 'demo', dateKey, lang, now: Date.parse(dateKey), phase: 'morning', events: [],
        evidence: { ...getDailyEvidence([], [], dateKey, 22), mood, status: 'unknown', shortSleep: false },
      });
      expect([r.message, r.question, r.prayer].join(' ')).not.toMatch(/\b(yesus|jesus|kristus|kristen|christian|christ)\b/i);
      verses.add(r.reference);
    }
  }
  expect(verses.size).toBe(10);
});

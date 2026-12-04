import { describe, expect, it } from 'vitest';
import { PROFESSIONS_DB } from '../data/professions';
import type { Quest } from '../types';
import { advanceDailyPlan, summarizeActivityDay } from './dailyPlan';
import { getDailyEvidence, type CheckIn, type LoggedActivity } from './journal';
import { applyQuestCompletion, computeDailyDurationBreakdown, createInitialPlayerProfile, DEFAULT_COIN_ECONOMY } from './science';

const date = '2026-12-04';
const next = '2026-12-05';

function player() {
  return { ...createInitialPlayerProfile({
    name: 'UAT', gender: 'male', age: 25, height: 170, weight: 65,
    city: 'Surabaya', rewardInterest: '', goal: 'Buat contoh karya', targetLevel: 10,
    dailyBudget: 90, selectedPreset: PROFESSIONS_DB[0], lang: 'id',
  }), dailyQuestDate: date };
}

const quest = (id: string, completed: boolean): Quest => ({
  id, title: 'Latih ' + id, category: 'STUDY', unitType: 'MINUTES', defaultQty: 20,
  skillTag: 'Catatan latihan', dreamStepId: null, exp: 20, gold: 1, completed,
});

describe('Daily plan and summary', () => {
  it('keeps the exact time budget throughout the supported range', () => {
    for (const minutes of [60, 65, 75, 80, 90, 150, 240, 480]) {
      for (const bio of [undefined, { bmi: 26, bmiCategory: '', bmr: 0, proteinTarget: 0 }]) {
        const result = computeDailyDurationBreakdown(minutes, bio);
        expect(result.total).toBe(minutes);
        expect(result.study + result.work + result.fitness).toBe(minutes);
        expect(result.work).toBeGreaterThan(0);
      }
    }
  });

  it('keeps completion through repeated summaries and reopens recurring tasks on the next date', () => {
    const current = {
      ...player(), quests: [quest('custom', true), quest('target-finished', true), quest('target-pending', false)],
      dailyDurationLog: { study: 20, work: 0, fitness: 0 },
    };
    const evidence = getDailyEvidence([], [], date, 25);
    const first = summarizeActivityDay(current, date, evidence, undefined, DEFAULT_COIN_ECONOMY);
    const second = summarizeActivityDay(first.nextPlayer, date, evidence, first.log, DEFAULT_COIN_ECONOMY);
    expect(second.log).toEqual(first.log);
    expect(second.nextPlayer).toEqual(first.nextPlayer);
    expect(first.nextPlayer.quests[0].completed).toBe(true);
    const rolled = advanceDailyPlan(second.nextPlayer, next);
    expect(rolled.quests.map((item) => [item.id, item.completed])).toEqual([['custom', false], ['target-pending', false]]);
    expect(rolled.dailyDurationLog).toEqual({ study: 0, work: 0, fitness: 0 });
    expect(rolled.gold).toBe(current.gold + 1);
  });

  it('only adds one EXP bonus even when no coins are configured', () => {
    const activity: LoggedActivity = { id: 'gym-log', kind: 'activity', category: 'FITNESS', dateKey: date, title: 'Jalan ringan', minutes: 12, updatedAt: 1 };
    const coins = { ...DEFAULT_COIN_ECONOMY, pointPerDayClear: 0 };
    const evidence = getDailyEvidence([activity], [], date, 25);
    const first = summarizeActivityDay(player(), date, evidence, undefined, coins);
    const second = summarizeActivityDay(first.nextPlayer, date, evidence, first.log, coins);
    expect(first.log).toMatchObject({ goldEarned: 0, expEarned: 15, completedTasks: 1, fitnessMinutes: 12 });
    expect(second.bonusExp).toBe(0);
    expect(second.nextPlayer.exp).toBe(first.nextPlayer.exp);
  });

  it('leaves cloud bonuses pending for an offline reflection', () => {
    const current = { ...player(), quests: [quest('custom', true)] };
    const result = summarizeActivityDay(current, date, getDailyEvidence([], [], date, 25), undefined, DEFAULT_COIN_ECONOMY, false);
    expect(result.log.expEarned).toBe(0);
    expect(result.nextPlayer.gold).toBe(current.gold);
  });

  it('awards XP and coins once per milestone even if it was reopened', () => {
    const current = player();
    const step = { ...current.dreamSteps[0], targetMinutes: 20, rewarded: true };
    const task = { ...quest('task', false), dreamStepId: step.id };
    const result = applyQuestCompletion({ ...current, quests: [task], dreamSteps: [step] }, task.id, 20, 8, 'id', DEFAULT_COIN_ECONOMY, date);
    expect(result.autoCompletedStepTitle).toBe(step.title);
    expect(result.milestoneGold).toBe(0);
    expect(result.nextPlayer.exp).toBe(result.result.expEarned);
  });

  it('treats an afternoon note as a plan until the player marks it done', () => {
    const note: CheckIn = {
      id: date + '-day', dateKey: date, kind: 'checkin', phase: 'day', note: 'Tinjau rapat',
      sleepHours: null, meal: '', mealNote: '', energy: '', extraMinutes: 0, updatedAt: 1,
    };
    const related: LoggedActivity = {
      id: 'task', dateKey: date, kind: 'activity', title: 'Tinjau rapat', minutes: 20, category: 'CAREER', updatedAt: 2,
    };
    expect(getDailyEvidence([note], [], date, 25).completedCount).toBe(0);
    expect(getDailyEvidence([{ ...note, noteCompleted: true }], [], date, 25).completed).toEqual(['Tinjau rapat']);
    expect(getDailyEvidence([{ ...note, noteCompleted: true }, related], [], date, 25).completedCount).toBe(1);
  });
});

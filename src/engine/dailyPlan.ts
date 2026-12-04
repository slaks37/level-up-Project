import type { CoinEconomyConfig, DailyLogEntry, PlayerProfile, Quest } from '../types';
import { deriveWellnessConditions, type DailyEvidence } from './journal';
import { advanceStreakCounter, applyExpAndLevelUp } from './science';

export const MAX_DAILY_QUESTS = 100;

export function advanceDailyPlan(player: PlayerProfile, dateKey: string): PlayerProfile {
  const previousDate = player.dailyQuestDate ||
    [player.lastTaskStreakDate, player.lastWorkoutStreakDate, player.lastActiveStreakDate].filter(Boolean).sort().at(-1);
  if (!previousDate || previousDate >= dateKey) return player;

  const quests = player.quests.flatMap((quest): Quest[] => {
    if (!quest.completed) return [quest];
    const linkedStep = player.dreamSteps.find((step) => step.id === quest.dreamStepId);
    if (/^(daily-plan-|target-|ai_q_|academy_|studio_|opp_q_)/.test(quest.id) ||
        linkedStep?.archived || linkedStep?.completedActions?.includes(quest.title)) return [];
    const { completedQty: _qty, completedRpe: _rpe, ...ready } = quest;
    return [{ ...ready, completed: false }];
  });
  return { ...player, dailyQuestDate: dateKey, quests, dailyDurationLog: { study: 0, work: 0, fitness: 0 } };
}

export function summarizeActivityDay(
  player: PlayerProfile,
  dateKey: string,
  evidence: DailyEvidence,
  previous: DailyLogEntry | undefined,
  coins: CoinEconomyConfig,
  canAward = true,
) {
  const current = advanceDailyPlan(player, dateKey);
  const completedTasks = Math.min(MAX_DAILY_QUESTS, Math.max(
    evidence.completedCount,
    current.quests.filter((quest) => quest.completed).length,
  ));
  const alreadyAwarded = Boolean(previous && (previous.expEarned > 0 || previous.goldEarned > 0));
  const earnsBonus = canAward && completedTasks > 0 && !alreadyAwarded;
  const bonusExp = earnsBonus ? 15 : 0;
  const bonusGold = earnsBonus ? Math.max(0, Math.round(coins.pointPerDayClear)) : 0;
  const streak = canAward && completedTasks > 0
    ? advanceStreakCounter(current.streak, current.longestStreak, current.lastActiveStreakDate, dateKey)
    : { count: current.streak, longest: current.longestStreak, lastDate: current.lastActiveStreakDate };
  const wellness = deriveWellnessConditions(evidence, current.sleepCondition, current.nutritionCondition);
  const base = {
    ...current,
    ...wellness,
    gold: current.gold + bonusGold,
    streak: streak.count,
    longestStreak: streak.longest,
    lastActiveStreakDate: streak.lastDate,
  };
  const { nextPlayer, levelUpGold } = bonusExp > 0
    ? applyExpAndLevelUp(base, bonusExp, coins)
    : { nextPlayer: base, levelUpGold: 0 };
  const log: DailyLogEntry = {
    dateKey,
    completedTasks,
    totalTasks: Math.max(completedTasks, current.quests.length),
    studyMinutes: Math.max(evidence.study, current.dailyDurationLog.study),
    workMinutes: Math.max(evidence.work, current.dailyDurationLog.work),
    fitnessMinutes: Math.max(evidence.fitness, current.dailyDurationLog.fitness),
    expEarned: (previous?.expEarned ?? 0) + bonusExp,
    goldEarned: (previous?.goldEarned ?? 0) + bonusGold,
    streakAfter: streak.count,
    ...wellness,
  };
  return { log, nextPlayer, bonusGold, levelUpGold, bonusExp };
}

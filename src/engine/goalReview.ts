import type { DreamStep, PlayerProfile } from '../types';

export interface GoalUpdate {
  date: string;
  status: 'progress' | 'blocked' | 'achieved';
  result: string;
  next: string;
}

export function goalGroups(player: PlayerProfile) {
  const groups = new Map<string, DreamStep[]>();
  for (const step of player.dreamSteps) {
    if (step.archived) continue;
    const name = step.dreamGoal || player.goal;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name)!.push(step);
  }
  return [...groups].map(([name, steps]) => ({
    name,
    steps,
    anchor: steps[0],
    pending: steps.find((s) => !s.completed),
    last: steps[0].updates?.at(-1),
  }));
}

export function recordGoalUpdate(player: PlayerProfile, anchorId: string, update: GoalUpdate): PlayerProfile {
  const group = goalGroups(player).find((g) => g.anchor.id === anchorId);
  if (!group || !update.result.trim()) return player;
  const achieved = update.status === 'achieved';
  const entry = {
    ...update,
    result: update.result.trim().slice(0, 240),
    next: achieved ? '' : update.next.trim().slice(0, 160),
  };
  const updates = [...(group.anchor.updates || []).filter((u) => u.date !== entry.date), entry].slice(-14);
  const ids = new Set(group.steps.map((s) => s.id));
  return {
    ...player,
    dreamSteps: player.dreamSteps.map((s) =>
      !ids.has(s.id)
        ? s
        : {
            ...s,
            ...(achieved ? { archived: true, dreamGoal: group.name } : {}),
            ...(s.id === anchorId ? { updates } : {}),
          },
    ),
    quests: achieved
      ? player.quests.flatMap((q) => {
          if (q.completed || !q.dreamStepId || !ids.has(q.dreamStepId)) return [q];
          return /^(daily-plan-|ai_q_|ds_study_|ds_work_)/.test(q.id) ? [] : [{ ...q, dreamStepId: null }];
        })
      : player.quests,
  };
}

import type { PlayerProfile } from '../types';

// The first outfit unlock is visual only. Later unlocks follow the career ranks.
export const avatarLevels = [1, 2, 5, 12, 20] as const;

export function avatarProgress({ level, exp, maxExp }: Pick<PlayerProfile, 'level' | 'exp' | 'maxExp'>) {
  const stage = avatarLevels.reduce<number>(
    (current, threshold, index) => (level >= threshold ? index : current),
    0,
  );
  return {
    stage,
    next: avatarLevels[stage + 1],
    fraction: Math.max(0, Math.min(1, exp / Math.max(1, maxExp))),
  };
}

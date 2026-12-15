import { expect, it } from 'vitest';
import { avatarProgress } from './avatarProgress';
import { applyExpAndLevelUp } from './science';
import type { PlayerProfile } from '../types';

it.each([
  [1, 0, 2],
  [2, 1, 5],
  [4, 1, 5],
  [5, 2, 12],
  [11, 2, 12],
  [12, 3, 20],
  [19, 3, 20],
  [20, 4, undefined],
  [999, 4, undefined],
])('shows the unlocked avatar at level %i', (level, stage, next) => {
  expect(avatarProgress({ level: level!, exp: 25, maxExp: 100 })).toEqual({ stage, next, fraction: 0.25 });
});
it('keeps the new appearance after EXP rolls over', () => {
  const before = { level: 1, exp: 95, maxExp: 100, gold: 0 } as PlayerProfile;
  const { nextPlayer } = applyExpAndLevelUp(before, 10);
  expect(avatarProgress(nextPlayer)).toEqual({ stage: 1, next: 5, fraction: 5 / 125 });
  expect(avatarProgress(before).stage).toBe(0);
});

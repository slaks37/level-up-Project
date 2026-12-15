import { expect, it } from 'vitest';
import { weeklyReport, weekQuestions, weeklySteps, readPulse } from './weeklyReflection';

it('requires explicit answers and covers every dimension twice', () => {
  expect(weeklyReport([], 'id')).toBeUndefined();
  expect(weeklyReport(Array(14).fill(8), 'id')).toBeUndefined();
  expect(weekQuestions).toHaveLength(14);
  const report = weeklyReport(Array(14).fill(3), 'id')!;
  expect(report).toHaveLength(7);
  expect(report.every((row) => row.total === 6 && row.indicators.length === 2 && !row.suggestion)).toBe(true);
});
it('distinguishes zero days from missing observations', () => {
  const answers = Array(14).fill(null);
  answers[0] = 0;
  expect(weeklyReport(answers, 'id')![0].total).toBeNull();
  answers[7] = 6;
  const physical = weeklyReport(answers, 'id')![0];
  expect(physical.total).toBe(6);
  expect(physical.suggestion).toContain('tidur');
});
it('parses both Bluetooth measurement widths, drops incomplete and lost-contact values', () => {
  const pulse = (...bytes: number[]) => readPulse(new DataView(Uint8Array.from(bytes).buffer));
  expect(pulse(0, 74)).toBe(74);
  expect(pulse(1, 2, 1)).toBe(258);
  expect(pulse(1, 50)).toBeUndefined();
  expect(pulse(4, 60)).toBeUndefined();
  expect(pulse(6, 60)).toBe(60);
});
it('counts only available days, excluding future and older entries and rejecting duplicates', () => {
  const parse = (rows: string) => weeklySteps('date,steps\n' + rows, '2026-12-15');
  expect(parse('2026-12-08,500\n2026-12-09,12\n2026-12-15,0\n2026-12-16,50')).toEqual({ days: 2, steps: 12 });
  expect(() => parse('2026-12-15,20\n2026-12-15,10')).toThrow();
  expect(() => parse('2026-12-12,-20')).toThrow();
  expect(() => parse('2026-12-01,40')).toThrow();
});

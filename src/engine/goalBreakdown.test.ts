import { describe, expect, it } from 'vitest';
import { analyzeGoalText, buildDigestedDreamSteps } from './goalBreakdown';
import { createDefaultDreamSteps } from './science';

const SAMPLE_BREAKDOWN = { total: 150, study: 45, work: 70, fitness: 35 };

describe('goalBreakdown — automatic goal digestion and roadmap generation', () => {
  it('digests a compound Indonesian goal with business + health metrics and timeframe into tailored 5 steps with actions', () => {
    const goal = 'Buka kedai kopi rumahan omzet 15 juta/bulan dan turun berat badan 5 kg dalam 3 bulan';
    const analysis = analyzeGoalText(goal, 'Pemilik UMKM', 'id');

    expect(analysis.subGoals.length).toBe(2);
    expect(analysis.domains).toEqual(['business', 'health']);
    expect(analysis.dimensions).toEqual(['BUSINESS', 'HEALTH']);
    expect(analysis.metrics.some((m) => /15 juta/i.test(m))).toBe(true);
    expect(analysis.metrics.some((m) => /5 kg/i.test(m))).toBe(true);
    expect(analysis.timeframe).toMatch(/dalam 3 bulan/i);

    const steps = buildDigestedDreamSteps(goal, 'Pemilik UMKM', 15, SAMPLE_BREAKDOWN, 'id');
    expect(steps).toHaveLength(5);
    expect(steps[0].dimension).toBe('BUSINESS');
    expect(steps[1].dimension).toBe('HEALTH');
    expect(steps.every((s) => Array.isArray(s.actions) && s.actions.length >= 3)).toBe(true);
    expect(steps[0].title.toLowerCase()).toContain('kedai kopi');
    expect(steps[1].title.toLowerCase()).toContain('berat badan');
  });

  it('digests financial and debt-free goals with Rp metrics into financial milestones', () => {
    const goal = 'Lunas utang Rp 20 juta dan punya dana darurat 6 bulan';
    const analysis = analyzeGoalText(goal, 'Karyawan', 'id');

    expect(analysis.primaryDomain).toBe('financial');
    expect(analysis.metrics.some((m) => /20 juta/i.test(m))).toBe(true);
    expect(analysis.timeframe).toMatch(/6 bulan/i);

    const steps = createDefaultDreamSteps(goal, 'Karyawan', 15, SAMPLE_BREAKDOWN, 'id');
    expect(steps).toHaveLength(5);
    expect(steps[0].dimension).toBe('FINANCIAL');
    expect(steps[0].actions && steps[0].actions.length >= 3).toBe(true);
  });

  it('digests wellbeing, burnout, and marriage goals accurately', () => {
    const goal = 'Kurangi burnout kerja sambil perbaiki relasi suami istri dan ikut Ride to Thrive 100 km';
    const analysis = analyzeGoalText(goal, 'Manager', 'id');

    expect(analysis.subGoals.length).toBe(3);
    expect(analysis.domains).toContain('wellbeing');
    expect(analysis.domains).toContain('relational');
    expect(analysis.domains).toContain('health');
    expect(analysis.metrics.some((m) => /100 km/i.test(m))).toBe(true);

    const steps = buildDigestedDreamSteps(goal, 'Manager', 20, SAMPLE_BREAKDOWN, 'id');
    expect(steps).toHaveLength(5);
    expect(steps.map((s) => s.dimension)).toContain('PURPOSE');
    expect(steps.map((s) => s.dimension)).toContain('IMPACT');
    expect(steps.map((s) => s.dimension)).toContain('HEALTH');
  });

  it('digests English career + study compound goals cleanly', () => {
    const goal = 'Become Senior Product Manager and pass IELTS 7.5 within 6 months';
    const analysis = analyzeGoalText(goal, 'Product Manager', 'en');

    expect(analysis.subGoals.length).toBe(2);
    expect(analysis.domains).toEqual(['career', 'study']);
    expect(analysis.metrics.some((m) => /ielts 7\.5/i.test(m))).toBe(true);
    expect(analysis.timeframe).toMatch(/within 6 months/i);

    const steps = buildDigestedDreamSteps(goal, 'Product Manager', 15, SAMPLE_BREAKDOWN, 'en');
    expect(steps).toHaveLength(5);
    expect(steps[0].phase).toMatch(/^Phase 1:/);
    expect(steps[0].actions && steps[0].actions.length >= 3).toBe(true);
  });
});

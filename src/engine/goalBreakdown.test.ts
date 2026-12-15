import { describe, expect, it } from 'vitest';
import { analyzeGoalText, buildDigestedDreamSteps, separateLegacySteps } from './goalBreakdown';
import { createDefaultDreamSteps } from './science';

const SAMPLE_BREAKDOWN = { total: 150, study: 45, work: 70, fitness: 35 };

describe('goalBreakdown — automatic goal digestion and roadmap generation', () => {
  it('digests a compound Indonesian goal with business + health metrics and timeframe into five steps per dream with actions', () => {
    const goal = 'Buka kedai kopi rumahan omzet 15 juta/bulan dan turun berat badan 5 kg dalam 3 bulan';
    const analysis = analyzeGoalText(goal, 'Pemilik UMKM', 'id');

    expect(analysis.subGoals.length).toBe(2);
    expect(analysis.domains).toEqual(['business', 'health']);
    expect(analysis.dimensions).toEqual(['BUSINESS', 'HEALTH']);
    expect(analysis.metrics.some((m) => /15 juta/i.test(m))).toBe(true);
    expect(analysis.metrics.some((m) => /5 kg/i.test(m))).toBe(true);
    expect(analysis.timeframe).toMatch(/dalam 3 bulan/i);

    const steps = buildDigestedDreamSteps(goal, 'Pemilik UMKM', 15, SAMPLE_BREAKDOWN, 'id');
    expect(steps).toHaveLength(10);
    expect(steps[0].dimension).toBe('BUSINESS');
    expect(steps[5].dimension).toBe('HEALTH');
    expect(steps.every((s) => Array.isArray(s.actions) && s.actions.length >= 3)).toBe(true);
    expect(steps[0].title.toLowerCase()).toContain('kedai kopi');
    expect(steps[5].title.toLowerCase()).toContain('berat badan');
  });

  it('digests financial and debt-free goals with Rp metrics into financial milestones', () => {
    const goal = 'Lunas utang Rp 20 juta dan punya dana darurat 6 bulan';
    const analysis = analyzeGoalText(goal, 'Karyawan', 'id');

    expect(analysis.primaryDomain).toBe('financial');
    expect(analysis.metrics.some((m) => /20 juta/i.test(m))).toBe(true);
    expect(analysis.timeframe).toMatch(/6 bulan/i);

    const steps = createDefaultDreamSteps(goal, 'Karyawan', 15, SAMPLE_BREAKDOWN, 'id');
    expect(steps).toHaveLength(10);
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
    expect(steps).toHaveLength(15);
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
    expect(steps).toHaveLength(10);
    expect(steps[0].phase).toMatch(/^Phase 1:/);
    expect(steps[0].actions && steps[0].actions.length >= 3).toBe(true);
  });
});

const compound = 'Punya Bisnis dengan Net Income 3M per bulan + 20% kenaikan per tahunnya dan badan yang kekar, serta anak 4';
it('preserves growth as a business metric and gives each dream its own actions', () => {
  const parts = analyzeGoalText(compound).subGoals;
  expect(parts.map(p => p.domain)).toEqual(['business', 'health', 'relational']);
  expect(parts[0].metrics).toEqual(['3M','20%']);
  const steps = createDefaultDreamSteps(compound,'Manager',15,SAMPLE_BREAKDOWN,'id');
  expect(new Set(steps.map(s => s.id)).size).toBe(15);
  expect(steps[0].actions?.[0]).toContain('laba bersih');
  expect(steps[4].actions?.[0]).toContain('20%');
  expect(steps[5].actions?.[0]).toContain('latihan');
  expect(steps[10].actions?.[0]).toContain('orang tua');
  expect(JSON.stringify(steps.slice(5))).not.toContain('3M');
});
it('handles separate lines, duplicates and more than four goals', () => {
  expect(analyzeGoalText('1. Beli mobil\n2. Belajar piano\n3. Beli rumah\n4. Berlari\n5. Menikah\nMenikah').subGoals).toHaveLength(5);
});
it('preserves progress, linked actions, IDs and archived history when separating old goals', () => {
  const original = createDefaultDreamSteps('Punya bisnis','Manager',15,SAMPLE_BREAKDOWN,'id');
  original[0].completedMinutes=75;
  original[0].rewarded=true;
  original[4].archived=true;
  const upgrade=(steps:typeof original)=>separateLegacySteps(steps,compound,'Manager',15,SAMPLE_BREAKDOWN,'id',new Set(['ds_2']));
  const next=upgrade(original);
  expect(next.find(s=>s.id==='ds_1')).toMatchObject(original[0]);
  expect(next.find(s=>s.id==='ds_2')).toMatchObject(original[1]);
  expect(next.find(s=>s.archived)).toEqual(original[4]);
  expect(upgrade(next)).toEqual(next);
});

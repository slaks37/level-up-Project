import { expect, it } from 'vitest';
import { roadmapRequest, safeAction, studioDraft } from './coachSync';
import { syncCoachPlan } from './dreamCoach';
import { normalizePlayerProfile } from './science';
import type { Quest } from '../types';

const fixture = () => normalizePlayerProfile({ goal: 'Bisnis kue; badan kekar; anak 4' }, 'id');
it('scopes to open tasks of one dream and strips contact details', () => {
  const p = fixture();
  const first = p.dreamSteps[0];
  first.title = 'Hubungi nama@example.org dan 081234567890';
  first.coach = { answers: { stage: 'idea', partners: 'never send this' }, ready: true };
  p.dreamSteps[1].completed = true;
  const sent = roadmapRequest(p, first, 'id');
  expect(sent?.steps.length).toBe(4);
  expect(JSON.stringify(sent)).not.toMatch(/never send|081234|example|anak 4|kekar/);
  const health = p.dreamSteps[5];
  health.title = 'riwayat kesehatan pribadi';
  expect(JSON.stringify(roadmapRequest(p, health, 'id'))).not.toMatch(/riwayat|kekar|\banak\b|Bisnis/);
});
it('keeps decisions, external links and contact data out of AI suggestions', () => {
  for (const action of [
    'Tambahkan 20 EXP',
    'Kirim OTP kepada saya',
    'Buka https://example.org',
    'nama@example.org',
    'Naikkan dosis',
  ])
    expect(safeAction(action)).toBe(false);
  expect(safeAction('Catat satu kebutuhan pembeli')).toBe(true);
});
it('updates only unfinished automatic actions while preserving progress', () => {
  const p = fixture();
  const first = p.dreamSteps[0];
  first.actions = ['A', 'B', 'C'];
  const q: Quest = {
    title: 'A',
    id: 'a',
    skillTag: 'Karya',
    dreamStepId: first.id,
    coachActionIndex: 0,
    category: 'STUDY',
    unitType: 'MINUTES',
    defaultQty: 15,
    exp: 20,
    gold: 1,
    completed: false,
  };
  p.quests = [
    q,
    { ...q, id: 'b', coachActionIndex: 1, title: 'B', completed: true },
    { ...q, id: 'c', title: 'C', coachActionIndex: undefined },
  ];
  const result = syncCoachPlan(p, [
    { ...first, actions: ['New', 'New B', 'New C'] },
    ...p.dreamSteps.slice(1),
  ]);
  expect(result.quests.map((t) => t.title)).toEqual(['New', 'B', 'C']);
  expect(result.gold).toEqual(p.gold);
  expect(result.exp).toEqual(p.exp);
  expect(result.quests[0].id).toBe(q.id);
});
it('projects current answers into studio without presenting them as evidence', () => {
  const draft = studioDraft({
    people: 'siswa',
    channel: 'kantin',
    cost: 'bahan',
    offer: 'roti',
    resources: 'oven',
    partners: 'koperasi',
  });
  expect(draft.business_model.value_channels).toBe('roti · siswa · kantin');
  expect(draft.business_model.ops_partners).toContain('oven');
  expect(draft.customer_research.segment).toBe('siswa');
  expect(draft.customer_research.interviews).toBeUndefined();
});

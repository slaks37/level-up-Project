import { expect, it } from 'vitest';
import {
  currentInterview,
  dreamInterview,
  personalActions,
  updateInterview,
  type Answers,
} from './dreamCoach';
import { normalizePlayerProfile } from './science';

const goal = 'Punya bisnis dengan net income 3M';
const business: Answers = {
  stage: 'running',
  offer: 'roti',
  people: 'mahasiswa',
  problem: 'sarapan',
  value: 'praktis',
  channel: 'kampus',
  relationship: 'pesan',
  revenue: 'Rp 15.000',
  work: 'kemas',
  resources: 'oven',
  partners: 'sendiri',
  cost: 'tepung',
  block: 'margin',
};

it('asks about business status before giving tasks, then branches based on experience', () => {
  expect(dreamInterview(goal, {}, 'id').next?.key).toBe('stage');
  expect(dreamInterview(goal, { stage: 'starting' }, 'id').next?.key).toBe('strength');
  expect(dreamInterview(goal, { stage: 'idea' }, 'id').next?.text).toContain('ide bisnis');
  expect(dreamInterview(goal, { stage: 'running' }, 'id').next?.text).toContain('paling sering dibeli');
  expect(dreamInterview(goal, { stage: 'other' }, 'id').next?.key).toBe('stage');
  expect(dreamInterview(goal, business, 'id').next).toBeUndefined();
  expect(personalActions('business', business, 'id')[0][0]).toContain('tepung');
  expect(personalActions('business', { ...business, block: 'delivery' }, 'id')[0][0]).toContain('kemas');
  expect(personalActions('business', { ...business, stage: 'starting' }, 'id')[0][0]).toContain('mahasiswa');
});

it.each(['badan yang kekar', 'anak 4', 'lulus IELTS', 'karier', 'dana darurat', 'buku', 'bebas stres'])(
  'creates a separate conversation for %s',
  (subject) => {
    const a: Answers = {};
    for (let i = 0; i < 10; i++) {
      const q = dreamInterview(subject, a, 'id').next;
      if (!q) break;
      a[q.key] = q.choices ? Object.keys(q.choices)[0] : 'contoh';
    }
    const { next, domain } = dreamInterview(subject, a, 'id');
    expect(next).toBeUndefined();
    expect(domain).not.toBe('business');
    expect(a).not.toHaveProperty('revenue');
    expect(JSON.stringify(personalActions(domain, a, 'id'))).not.toContain('undefined');
  },
);

it('keeps answers per goal, saves partial progress and preserves completed milestones', () => {
  const p = normalizePlayerProfile({ goal: goal + '; badan yang kekar' }, 'id');
  const first = p.dreamSteps[0];
  const draft = updateInterview(p, first.id, { answers: { stage: 'running' }, ready: true }, 'id');
  expect(currentInterview(draft, first, 'id')?.key).toBe('offer');
  expect(draft.dreamSteps[0].title).toBe(first.title);
  draft.dreamSteps[1].completed = true;
  const saved = updateInterview(draft, first.id, { answers: business, ready: true }, 'id');
  expect(saved.dreamSteps[0].title).toContain('tepung');
  expect(saved.dreamSteps[1]).toEqual(draft.dreamSteps[1]);
  expect(saved.dreamSteps.slice(5)).toEqual(p.dreamSteps.slice(5));
  expect(currentInterview(saved, saved.dreamSteps[2], 'id')).toBeUndefined();
  expect(currentInterview(saved, saved.dreamSteps[5], 'id')?.key).toBe('start');
});

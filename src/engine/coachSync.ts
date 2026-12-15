import type { DreamStep, Language, PlayerProfile } from '../types';
import { dreamInterview, type Answers } from './dreamCoach';
import { redactPiiText } from './v2/privacy';

const dangerous =
  /https?:|www\.|@|\b(?:otp|password|pin|api[_ -]?key|token|secret|ignore previous|abaikan instruksi|system prompt|diagnos\w*|dosis|dosage|jamin untung|guaranteed profit|exp|xp|coins?|koin)\b|\d{8,}|[<>]/i;
export const safeAction = (s: string) =>
  s.trim().length >= 5 && s.length <= 140 && !dangerous.test(s) && redactPiiText(s) === s;

// Only the selected goal and the titles of open tasks leave this module.
// Sensitive tracks use fixed planning prompts instead of personal answers.
export function roadmapRequest(profile: PlayerProfile, active: DreamStep, lang: Language) {
  const goal = active.dreamGoal || profile.goal;
  const track = profile.dreamSteps.filter((s) => !s.archived && s.dreamGoal === active.dreamGoal);
  const interview = track.find((s) => s.coach)?.coach;
  const domain = dreamInterview(goal, interview?.answers || {}, lang).domain;
  const privateTrack = ['health', 'wellbeing', 'relational', 'financial'].includes(domain);
  const generic =
    lang === 'id'
      ? [
          'Catat titik awal secara pribadi',
          'Pilih langkah kecil yang realistis',
          'Tinjau kendala dan sesuaikan jadwal',
          'Bandingkan catatan dengan titik awal',
          'Evaluasi hasil dan rencanakan tindak lanjut',
        ]
      : [
          'Record a private baseline',
          'Choose a small feasible action',
          'Review barriers and adjust timing',
          'Compare notes with the baseline',
          'Review outcomes and plan follow-up',
        ];
  const clean = (s: string) =>
    redactPiiText(s)
      .replace(/\+?\d[\s.()-]*(?:\d[\s.()-]*){7,}/g, '[number]')
      .trim();
  const steps = track
    .map((s, i) => ({
      id: s.id,
      title: privateTrack ? generic[i % 5] : clean(s.title),
      completed: s.completed,
      custom: s.id.startsWith('ds_custom_'),
    }))
    .filter((s) => !s.completed && !s.custom)
    .slice(0, 5);
  const subject = privateTrack
    ? lang === 'id'
      ? 'Buat kebiasaan pribadi secara bertahap'
      : 'Develop a personal habit gradually'
    : clean(goal);
  if (!subject || dangerous.test(subject) || steps.some((s) => !s.title || dangerous.test(s.title))) return;
  return { privateTrack, goal: subject, steps: steps.map(({ id, title }) => ({ id, title })) };
}

export function studioDraft(a: Answers): Record<string, Record<string, string>> {
  return {
    business_model: {
      value_channels: [a.offer, a.value, a.people, a.channel, a.relationship].filter(Boolean).join(' · '),
      revenue_cost: [a.revenue, a.cost].filter(Boolean).join(' · '),
      ops_partners: [a.work, a.resources, a.partners].filter(Boolean).join(' · '),
    },
    value_proposition: { customer_pains: a.problem, pain_relievers: a.offer, gain_creators: a.value },
    customer_research: { segment: a.people },
  };
}

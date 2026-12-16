import { goalGroups } from './goalReview';
import type { CalendarEvent } from '../services/googleCalendar';
import type { Language, PlayerProfile } from '../types';

import type { DailyEvidence, DayPhase } from './journal';

type Text = Record<Language, string>;

// Each reflection is an application of a specific passage, never a verbatim quotation.
const themes = {
  care: [
    [
      'MAT.11.28',
      'Matius 11:28',
      'Matthew 11:28',
      'saat kamu capek, Tuhan mengajakmu datang dan beristirahat. Kamu boleh cerita apa adanya dalam doa.',
      'when you’re worn out, God invites you to come and rest. Tell him honestly how you feel.',
    ],
    [
      '1PE.5.7',
      '1 Petrus 5:7',
      '1 Peter 5:7',
      'Tuhan peduli sama kamu. Coba sebut satu hal yang bikin kamu khawatir dan ceritakan itu kepada-Nya.',
      'God cares about you. Name one worry and bring it to him.',
    ],
    [
      'MAT.6.34',
      'Matius 6:34',
      'Matthew 6:34',
      'Tuhan mengingatkan kita untuk menjalani hari ini dulu. Urusan besok bisa kamu pikirkan saat waktunya tiba.',
      'God invites you to take today as it comes. Tomorrow can wait.',
    ],
  ],
  gratitude: [
    [
      '1TH.5.18',
      '1 Tesalonika 5:18',
      '1 Thessalonians 5:18',
      'di tengah apa pun yang kamu alami, coba ingat satu hal kecil yang bisa kamu syukuri hari ini.',
      'whatever today brought, take a moment to thank God for one small thing.',
    ],
    [
      'JAS.1.17',
      'Yakobus 1:17',
      'James 1:17',
      'hal baik yang kamu terima adalah pemberian Tuhan. Ingat satu orang yang membantumu sampai di sini. Coba ucapkan terima kasih kepadanya hari ini.',
      'good gifts come from God. Think of someone who helped you get this far. Take a moment to thank them today.',
    ],
    [
      'PSA.103.2',
      'Mazmur 103:2',
      'Psalm 103:2',
      'sebelum mengejar target berikutnya, ingat lagi kebaikan Tuhan yang kamu rasakan selama prosesnya.',
      'before chasing the next goal, remember how God has been good to you along the way.',
    ],
  ],
  faithfulness: [
    [
      'PRO.16.3',
      'Amsal 16:3',
      'Proverbs 16:3',
      'bawa rencanamu kepada Tuhan. Sebelum mulai, coba doakan keputusan yang perlu kamu ambil hari ini.',
      'bring your plans to God. Pray about one decision you need to make today.',
    ],
    [
      'GAL.6.9',
      'Galatia 6:9',
      'Galatians 6:9',
      'teruslah berbuat baik meski hasilnya belum kelihatan. Siapa yang bisa kamu bantu lewat pekerjaanmu hari ini?',
      'keep doing good even when you can’t see results yet. Who could benefit from your work today?',
    ],
    [
      'JAS.1.5',
      'Yakobus 1:5',
      'James 1:5',
      'kalau bingung harus mulai dari mana, kamu bisa minta hikmat kepada Tuhan. Keputusan apa yang paling perlu kamu pikirkan?',
      'when you’re unsure where to begin, ask God for wisdom. Which decision needs your attention?',
    ],
    [
      'LUK.16.10',
      'Lukas 16:10',
      'Luke 16:10',
      'jujur dan bisa dipercaya itu dimulai dari hal kecil. Janji sederhana apa yang bisa kamu tepati hari ini?',
      'honesty and reliability start with small things. Which promise can you keep today?',
    ],
  ],
} as const;

const questions: Text[] = [
  {
    id: 'Apa yang ingin kamu serahkan kepada Tuhan sekarang?',
    en: 'What would you like to entrust to God right now?',
  },
  {
    id: 'Kebaikan kecil apa yang bisa kamu teruskan hari ini?',
    en: 'What small kindness could you pass on today?',
  },
  {
    id: 'Apa yang layak kamu syukuri dari prosesmu akhir-akhir ini?',
    en: 'What about your recent progress is worth giving thanks for?',
  },
  {
    id: 'Apa satu hal yang bisa kamu jalani dengan lebih tenang?',
    en: 'What is one thing you can approach more calmly?',
  },
  {
    id: 'Siapa yang bisa kamu dengarkan atau kuatkan dalam agenda berikutnya?',
    en: 'Who could you listen to or encourage in what comes next?',
  },
  {
    id: 'Bagian mana yang bisa kamu kerjakan dengan setia hari ini?',
    en: 'Which part can you do faithfully today?',
  },
  { id: 'Dukungan apa yang ingin kamu minta hari ini?', en: 'What support would you like to ask for today?' },
  {
    id: 'Apa satu keputusan yang ingin kamu bawa dalam doa?',
    en: 'What is one decision you would like to bring to prayer?',
  },
  { id: 'Apa yang bisa memberi ruang untuk jeda hari ini?', en: 'What could make room for a pause today?' },
  {
    id: 'Siapa yang ingin kamu ingat dan doakan hari ini?',
    en: 'Who would you like to remember and pray for today?',
  },
  {
    id: 'Apa yang akan membantumu menutup hari dengan hati lapang?',
    en: 'What would help you close the day with an open heart?',
  },
];

const prayers: Text[] = [
  {
    id: 'Beri aku hikmat untuk memilih satu langkah dan hati yang sabar menjalaninya.',
    en: 'Give me wisdom to choose one step and patience as I take it.',
  },
  {
    id: 'Tolong aku menerima pertolongan dan memperlakukan orang lain dengan lembut.',
    en: 'Help me receive support and treat others with gentleness.',
  },
  {
    id: 'Ajari aku memberi perhatian penuh pada hal kecil yang ada di hadapanku.',
    en: 'Teach me to give my full attention to the small thing in front of me.',
  },
  {
    id: 'Tenangkan pikiranku saat rencana berubah dan tunjukkan apa yang masih bisa kulakukan.',
    en: 'Quiet my thoughts when plans change and show me what I can still do.',
  },
  {
    id: 'Beri aku keberanian untuk meminta masukan dan kerendahan hati untuk mendengarkan.',
    en: 'Give me courage to ask for advice and humility to listen.',
  },
];

const moodText: Record<Exclude<DailyEvidence['mood'], ''>, Text> = {
  calm: {
    id: 'Kamu merasa tenang hari ini. Gunakan ruang itu untuk mendengarkan dengan lebih saksama.',
    en: 'You feel calm today. Use that space to listen more closely.',
  },
  hopeful: {
    id: 'Ada harapan yang kamu rasakan hari ini. Bawa harapan itu ke satu langkah yang bisa kamu mulai.',
    en: 'You feel hopeful today. Let that hope guide one step you can begin.',
  },
  grateful: {
    id: 'Kamu mencatat rasa syukur hari ini. Ingat satu hal yang membuatmu merasakannya.',
    en: 'You noted that you feel grateful today. Recall one thing that brought it about.',
  },
  anxious: {
    id: 'Kamu merasa cemas hari ini. Beri ruang untuk menyebutkan apa yang paling mengusik pikiranmu.',
    en: 'You feel anxious today. Give yourself room to name what is on your mind.',
  },
  overwhelmed: {
    id: 'Kamu merasa kewalahan. Pilih satu hal untuk ditangani sekarang dan beri ruang bagi yang lain untuk menunggu.',
    en: 'You feel overwhelmed. Choose one thing to address now and let the rest wait.',
  },
  sad: {
    id: 'Kamu merasa sedih hari ini. Bawa perasaan itu dalam doa dan beri dirimu waktu untuk menjalaninya.',
    en: 'You feel sad today. Bring that feeling into prayer and give yourself time to sit with it.',
  },
  mixed: {
    id: 'Perasaanmu bercampur hari ini. Coba beri nama pada yang paling terasa saat ini.',
    en: 'You have mixed feelings today. Try naming the one that feels strongest right now.',
  },
  neutral: {
    id: 'Hari ini terasa biasa saja. Beri perhatian pada satu hal kecil yang berharga untukmu.',
    en: 'Today feels ordinary. Notice one small thing that matters to you.',
  },
};

export interface DailyReflection {
  reference: string;
  url: string;
  message: string;
  question: string;
  prayer: string;
}

const shortLine = (value?: string) => (value ?? '').split('\n')[0].trim().replace(/\s+/g, ' ').slice(0, 110);

function prayerForCalendar(events: CalendarEvent[], dateKey: string, now: number, lang: Language) {
  const today = new Date(dateKey + 'T00:00:00');
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const afterTomorrow = new Date(tomorrow);
  afterTomorrow.setDate(tomorrow.getDate() + 1);
  const timed = events
    .filter((event) => shortLine(event.title))
    .map((event) => {
      const start = Date.parse(event.allDay ? event.start.slice(0, 10) + 'T00:00:00' : event.start);
      const end = Date.parse(event.allDay ? event.end.slice(0, 10) + 'T00:00:00' : event.end);
      return {
        title: shortLine(event.title),
        start,
        end: Number.isFinite(end) ? end : start,
        allDay: event.allDay,
      };
    })
    .filter((event) => Number.isFinite(event.start))
    .sort((a, b) => a.start - b.start);
  const todaysEvents = timed.filter(
    (event) => event.start < +tomorrow && (event.end > +today || event.start >= +today),
  );
  const upcoming = todaysEvents.filter((event) => event.end > now || event.start >= now);
  const current = upcoming.find((event) => !event.allDay) ?? upcoming[0];
  const past = todaysEvents.at(-1);
  const next = timed.find((event) => event.start >= +tomorrow && event.start < +afterTomorrow);
  const id = lang === 'id';
  if (current)
    return id
      ? `Sertai aku dalam agenda “${current.title}” hari ini. Beri aku ketenangan, hikmat, dan perhatian kepada orang yang terlibat.`
      : `Be with me in today’s event “${current.title}.” Give me a calm mind, wisdom, and care for the people involved.`;
  if (past)
    return id
      ? `Aku membawa kembali agenda “${past.title}” kepada-Mu. Tunjukkan apa yang bisa kusyukuri dan apa yang perlu kutindaklanjuti.`
      : `I bring the event “${past.title}” back to You. Show me what I can give thanks for and what I should follow up on.`;
  if (next)
    return id
      ? `Sertai persiapanku untuk “${next.title}” besok. Tolong aku mempersiapkan yang perlu dengan tenang.`
      : `Be with me as I prepare for tomorrow’s “${next.title}.” Help me calmly get ready for what is needed.`;
  return '';
}

export function createDailyReflection({
  owner,
  player,
  evidence,
  events,
  dateKey,
  phase,
  now,
  lang,
}: {
  owner: string;
  player: PlayerProfile;
  evidence: DailyEvidence;
  events: CalendarEvent[];
  dateKey: string;
  phase: DayPhase;
  now: number;
  lang: Language;
}): DailyReflection {
  const id = lang === 'id';
  let seed = 2166136261;
  for (const char of owner) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619) >>> 0;
  const day = Math.floor(Date.parse(dateKey + 'T00:00:00Z') / 86400000);
  const mood = evidence.mood;
  const heavier = mood === 'anxious' || mood === 'overwhelmed' || mood === 'sad';
  const lowEnergy = evidence.status === 'rest' || evidence.shortSleep || evidence.meal === 'skipped';
  const groups = goalGroups(player);
  const win = player.dreamSteps.find(
    (s) => s.updates?.at(-1)?.status === 'achieved' && s.updates.at(-1)?.date === dateKey,
  );
  const focus = groups.find((g) => g.last?.date === dateKey) ?? groups.find((g) => g.pending) ?? groups[0];
  const update = focus?.last;
  const blocked = update?.status === 'blocked';
  const thankful = win || mood === 'grateful' || (phase === 'evening' && evidence.completedCount > 0);
  const bank =
    heavier || lowEnergy || (blocked && !win)
      ? themes.care
      : thankful
        ? themes.gratitude
        : themes.faithfulness;
  const [code, refId, refEn, textId, textEn] = bank[(day + seed) % bank.length];
  const message = id ? textId : textEn;
  let question = questions[(day + (seed >>> 8)) % questions.length][lang];
  let context = '';
  if (win) {
    context = id ? `Kamu sudah mencapai “${win.dreamGoal}”.` : `You reached “${win.dreamGoal}”.`;
    question = id ? 'Apa yang kamu pelajari selama perjalanan ini?' : 'What did this journey teach you?';
  } else if (focus) {
    const goal = shortLine(focus.name);
    context = id ? `Ingat lagi tujuanmu, “${goal}”.` : `Think about your goal, “${goal}”.`;
    if (update?.date === dateKey) {
      question = blocked
        ? id
          ? 'Siapa yang bisa kamu ajak bicara tentang kendala hari ini?'
          : 'Who could you talk to about today’s obstacle?'
        : id
          ? 'Apa yang paling kamu syukuri dari kemajuan hari ini?'
          : 'What are you grateful for in today’s progress?';
    } else if (update?.next) {
      question = id
        ? `Apa yang bisa membantumu menjalankan rencana “${shortLine(update.next)}” hari ini?`
        : `What would help you follow through on “${shortLine(update.next)}” today?`;
    } else if (heavier || lowEnergy || blocked) {
      question = id
        ? 'Apa yang bisa kamu tunda supaya punya waktu untuk pulih?'
        : 'What could wait while you rest?';
    } else {
      question = id
        ? 'Langkah kecil apa yang ingin kamu bawa dalam doa hari ini?'
        : 'Which small step would you like to pray about today?';
    }
  } else if (evidence.completed[0]) {
    context = id
      ? `Kamu sudah mencatat “${shortLine(evidence.completed[0])}”.`
      : `You recorded “${shortLine(evidence.completed[0])}”.`;
  }

  const condition = evidence.shortSleep
    ? id
      ? `Kamu mencatat tidur ${evidence.sleep} jam. Sisakan waktu untuk jeda.`
      : `You logged ${evidence.sleep} hours of sleep. Leave room for a pause.`
    : evidence.meal === 'skipped'
      ? id
        ? 'Kamu mencatat waktu makan yang terlewat. Luangkan waktu untuk merawat dirimu.'
        : 'You logged a missed meal. Make time to care for yourself.'
      : '';
  const personal = mood ? moodText[mood]?.[lang] : '';
  const calendarPrayer = prayerForCalendar(events, dateKey, now, lang);
  const startPrayer =
    heavier || lowEnergy
      ? id
        ? 'Tuhan, aku membawa apa yang memberatkan hari ini kepada-Mu.'
        : 'God, I bring what feels heavy today to You.'
      : id
        ? 'Tuhan, terima kasih untuk kesempatan menjalani hari ini.'
        : 'God, thank You for the chance to live this day.';
  const closingPrayer = calendarPrayer || prayers[(day + (seed >>> 16)) % prayers.length][lang];
  const name = shortLine(player.name);
  const opening = name ? `${name}, ${message}` : message[0].toUpperCase() + message.slice(1);
  return {
    reference: id ? refId : refEn,
    url: `https://www.bible.com/${id ? 'id/' : ''}bible/${id ? '306' : '111'}/${code}`,
    message: [opening, personal, condition, context].filter(Boolean).join(' '),
    question,
    prayer: `${startPrayer} ${closingPrayer}`,
  };
}

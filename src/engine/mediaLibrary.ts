import type { Language } from '../types';
import type { AmbientSoundscapeId } from '../services/ambientAudio';
import type { DevelopmentDimension } from './v2/dimensions';

export interface CompanionArticle {
  id: string;
  slug: string;
  titleId: string;
  titleEn: string;
  category: '7_dimensions' | 'burnout' | 'anger' | 'marriage' | 'physical' | 'spiritual' | 'thrive_at_work' | 'ride_to_thrive';
  dimension: DevelopmentDimension;
  readMinutes: number;
  author: string;
  summaryId: string;
  summaryEn: string;
  bodyId: string;
  bodyEn: string;
  reflectionTakeawayId: string;
  reflectionTakeawayEn: string;
  status: 'draft' | 'published';
  source: 'builtin' | 'cloud';
  updatedAt: number;
}

export interface CompanionSoundtrack {
  id: string;
  titleId: string;
  titleEn: string;
  moodId: string;
  moodEn: string;
  durationHint: string;
  soundscapeId?: AmbientSoundscapeId;
  externalUrl?: string;
  providerLabel: string;
}

export const STARTER_COMPANION_ARTICLES: readonly CompanionArticle[] = [
  {
    id: 'art-7d-foundation',
    slug: 'mengenal-7-dimensi-bertumbuh',
    titleId: 'Mengenal 7 Dimensi Bertumbuh Secara Utuh',
    titleEn: 'Understanding the 7 Dimensions of Whole-Person Growth',
    category: '7_dimensions',
    dimension: 'PURPOSE',
    readMinutes: 4,
    author: 'Tim Level Up & Thrive',
    summaryId: 'Mengapa pertumbuhan karier tanpa pemulihan fisik, relasi, dan akar spiritual sering berujung kelelahan.',
    summaryEn: 'Why career progress without physical recovery, healthy relationships, and spiritual roots often leads to burnout.',
    bodyId:
      'Banyak orang mengejar satu target besar sambil membiarkan dimensi hidup lainnya kosong. Padahal ke tujuh dimensi—fisik, spiritual, emosional, intelektual, karier, finansial, dan relasi—saling menopang.\n\nSaat tidur dan nutrisi terjaga, regulasi emosi lebih stabil. Saat akar spiritual dan tujuan hidup jernih, keputusan karier dan keuangan lebih tenang. Mulailah dengan memeriksa satu dimensi yang paling butuh perhatian minggu ini, lalu pilih satu kebiasaan mikro 10–15 menit.',
    bodyEn:
      'Many people chase one ambitious goal while neglecting the other dimensions of life. Yet all seven dimensions—physical, spiritual, emotional, intellectual, career, financial, and relational—reinforce each other.\n\nWhen sleep and nutrition are steady, emotional regulation improves. When spiritual grounding and purpose are clear, career and financial decisions become calmer. Start by noticing the one dimension that needs care this week and choosing a 10–15 minute micro-habit.',
    reflectionTakeawayId: 'Pilih 1 dimensi dengan skor terendah minggu ini dan jadwalkan 1 langkah kecil 15 menit.',
    reflectionTakeawayEn: 'Pick your lowest-scoring dimension this week and schedule one 15-minute step.',
    status: 'published',
    source: 'builtin',
    updatedAt: 1765000000000,
  },
  {
    id: 'art-burnout-reset',
    slug: 'jeda-sebelum-burnout',
    titleId: 'Mengenali Tanda Awal Burnout Sebelum Terlambat',
    titleEn: 'Spotting Early Burnout Signals Before Running Empty',
    category: 'burnout',
    dimension: 'HEALTH',
    readMinutes: 5,
    author: 'Tim Thrive at Work',
    summaryId: 'Tiga indikator kelelahan kronis di tempat kerja dan protokol pemulihan 24 jam yang realistis.',
    summaryEn: 'Three indicators of workplace exhaustion and a realistic 24-hour recovery reset.',
    bodyId:
      'Burnout jarang datang dalam semalam. Ia hadir perlahan lewat tiga tanda: kelelahan fisik-emosional yang tidak hilang walau sudah tidur, rasa sinis atau menjauh dari pekerjaan, dan menurunnya rasa bermakna.\n\nLangkah pertama bukan berhenti dari semua tanggung jawab, melainkan memutus kebocoran energi: tetapkan jam berhenti notifikasi kerja, kurangi rapat tanpa agenda, dan lindungi 20 menit jeda tanpa layar setiap malam.',
    bodyEn:
      'Burnout rarely arrives overnight. It builds through three signs: deep physical-emotional fatigue that lingers after sleep, growing cynicism or detachment, and reduced sense of meaning.\n\nThe first step is not abandoning every responsibility, but stopping energy leaks: enforce a work notification cutoff, trim agenda-less meetings, and protect 20 screen-free recovery minutes each evening.',
    reflectionTakeawayId: 'Catat 1 batas kerja sehat hari ini dan aktifkan pengingat jeda malam.',
    reflectionTakeawayEn: 'Set one healthy work boundary today and turn on an evening wind-down reminder.',
    status: 'published',
    source: 'builtin',
    updatedAt: 1765000000000,
  },
  {
    id: 'art-anger-90s',
    slug: 'aturan-jeda-90-detik-amarah',
    titleId: 'Aturan Jeda 90 Detik Saat Amarah Memuncak',
    titleEn: 'The 90-Second Pause Rule When Anger Rises',
    category: 'anger',
    dimension: 'PURPOSE',
    readMinutes: 3,
    author: 'Tim Refleksi Emosi',
    summaryId: 'Cara menenangkan sistem saraf terlebih dahulu agar batas sehat tersampaikan tanpa melukai relasi.',
    summaryEn: 'How to calm your nervous system first so healthy boundaries are communicated without damaging trust.',
    bodyId:
      'Saat pemicu emosi muncul, gelombang reaksi fisiologis tubuh umumnya memuncak sekitar 90 detik jika tidak terus dipanaskan oleh pikiran berulang. Menunda balasan pesan atau ucapan selama beberapa menit memberi kesempatan bagian otak rasional kembali memegang kendali.\n\nGunakan pola napas 4-4-6, beri nama emosinya, lalu sampaikan kebutuhan atau batas dengan kalimat “Saya merasa… ketika… dan saya berharap…”.',
    bodyEn:
      'When an emotional trigger hits, the initial physiological stress surge typically peaks and ebbs within roughly 90 seconds unless re-fueled by rumination. Delaying a reply for a few minutes lets your rational mind regain steering.\n\nUse 4-4-6 breathing, name the emotion, and express your boundary clearly using “I feel… when… and I need…”.',
    reflectionTakeawayId: 'Coba audio Napas Tenang 4-4-6 selama 2 menit saat mulai merasa tegang.',
    reflectionTakeawayEn: 'Try the 4-4-6 Calm Breathing pacer for 2 minutes whenever tension builds.',
    status: 'published',
    source: 'builtin',
    updatedAt: 1765000000000,
  },
  {
    id: 'art-marriage-ritual',
    slug: 'ritual-15-menit-relasi-pasangan',
    titleId: 'Ritual 15 Menit Menjaga Keintiman Suami Istri',
    titleEn: 'A 15-Minute Daily Ritual to Protect Marriage Connection',
    category: 'marriage',
    dimension: 'IMPACT',
    readMinutes: 4,
    author: 'Tim Relasi & Keluarga',
    summaryId: 'Tiga pertanyaan check-in hangat bersama pasangan tanpa distraksi layar.',
    summaryEn: 'Three warm screen-free check-in questions to stay emotionally connected with your spouse.',
    bodyId:
      'Kesibukan kerja dan urusan rumah sering membuat percakapan pasangan menyusut menjadi sekadar koordinasi logistik. Luangkan 15 menit tanpa ponsel untuk saling bertanya:\n1. Apa hal paling melelahkan atau menyenangkan yang kamu alami hari ini?\n2. Bagaimana aku bisa meringankan bebanmu minggu ini?\n3. Hal kecil apa darimu yang hari ini aku syukuri?\n\nKonsistensi percakapan hangat jauh lebih menjaga relasi daripada liburan mahal yang jarang terjadi.',
    bodyEn:
      'Busy schedules often reduce marriage conversations to household logistics. Protect 15 phone-free minutes to ask each other:\n1. What was the hardest or brightest part of your day?\n2. How can I lighten your load this week?\n3. What is one small thing about you I am grateful for today?\n\nConsistent warm check-ins protect trust far better than rare grand gestures.',
    reflectionTakeawayId: 'Ajak pasangan melakukan check-in 15 menit tanpa gadget malam ini.',
    reflectionTakeawayEn: 'Invite your spouse to a 15-minute phone-free check-in tonight.',
    status: 'published',
    source: 'builtin',
    updatedAt: 1765000000000,
  },
  {
    id: 'art-physical-rtt',
    slug: 'persiapan-fisik-ride-to-thrive',
    titleId: 'Membangun Daya Tahan Fisik & Persiapan Ride to Thrive',
    titleEn: 'Building Physical Endurance & Preparing for Ride to Thrive',
    category: 'ride_to_thrive',
    dimension: 'HEALTH',
    readMinutes: 4,
    author: 'Tim Ride to Thrive',
    summaryId: 'Panduan ritme latihan bertahap, hidrasi, tidur, dan pemulihan menuju event Ride to Thrive.',
    summaryEn: 'A progressive training, hydration, sleep, and recovery rhythm ahead of Ride to Thrive.',
    bodyId:
      'Daya tahan fisik dibangun lewat konsistensi zona aerobik ringan hingga sedang, bukan latihan ekstrem sesaat. Gabungkan 3 sesi kardio/sepeda atau latihan kekuatan terukur per minggu dengan tidur minimal 7 jam dan asupan protein serta cairan yang cukup.\n\nCatat latihanmu di tab Gym dan hubungkan komitmen mingguanmu di grup Ride to Thrive agar progres tetap terpantau bersama komunitas.',
    bodyEn:
      'Physical endurance is built through steady aerobic and strength consistency rather than sporadic all-out sessions. Combine 3 measured cardio/cycling or strength workouts per week with 7+ hours of sleep and steady hydration.\n\nLog sessions in the Gym tab and link your weekly commitment inside the Ride to Thrive circle to stay accountable together.',
    reflectionTakeawayId: 'Jadwalkan 3 sesi latihan mingguan dan daftar ke program Ride to Thrive.',
    reflectionTakeawayEn: 'Schedule 3 weekly training sessions and join the Ride to Thrive readiness track.',
    status: 'published',
    source: 'builtin',
    updatedAt: 1765000000000,
  },
];

export const COMPANION_SOUNDTRACKS: readonly CompanionSoundtrack[] = [
  {
    id: 'snd-rain',
    titleId: 'Hujan Tenang (Refleksi & Jurnal)',
    titleEn: 'Warm Rain (Reflection & Journaling)',
    moodId: 'Menenangkan pikiran saat menulis jurnal atau refleksi malam',
    moodEn: 'Calms racing thoughts during evening journaling or reflection',
    durationHint: 'Loop offline',
    soundscapeId: 'rain',
    providerLabel: 'Level Up Ambient (Offline)',
  },
  {
    id: 'snd-focus',
    titleId: 'Fokus Dalam 432Hz (Kerja & Bacaan)',
    titleEn: 'Deep Focus Harmonic Pad (Work & Reading)',
    moodId: 'Membantu fokus dalam saat membaca materi atau menyusun rencana',
    moodEn: 'Supports deep focus while reading or planning your day',
    durationHint: 'Loop offline',
    soundscapeId: 'focus_drone',
    providerLabel: 'Level Up Ambient (Offline)',
  },
  {
    id: 'snd-forest',
    titleId: 'Angin Pagi (Doa & Ketenangan)',
    titleEn: 'Morning Breeze (Prayer & Stillness)',
    moodId: 'Suasana lembut untuk jeda spiritual pagi dan rasa syukur',
    moodEn: 'Gentle atmosphere for morning stillness and gratitude',
    durationHint: 'Loop offline',
    soundscapeId: 'forest_breeze',
    providerLabel: 'Level Up Ambient (Offline)',
  },
  {
    id: 'snd-breath',
    titleId: 'Pemandu Napas Tenang 4-4-6 (Burnout & Amarah)',
    titleEn: 'Calm Breathing Pacer 4-4-6 (Burnout & Anger Reset)',
    moodId: 'Ritme audio lembut 14 detik untuk menenangkan napas saat stres',
    moodEn: 'Gentle 14-second audio rhythm to regulate breath during stress',
    durationHint: 'Loop offline',
    soundscapeId: 'breath_pacer',
    providerLabel: 'Level Up Breath Audio (Offline)',
  },
];

export function mergeArticles(cloudArticles: CompanionArticle[]): CompanionArticle[] {
  const map = new Map<string, CompanionArticle>();
  for (const item of STARTER_COMPANION_ARTICLES) {
    map.set(item.id, item);
  }
  for (const item of cloudArticles) {
    if (item.status === 'published') {
      map.set(item.id, { ...item, source: 'cloud' });
    }
  }
  return [...map.values()].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function articleText(article: CompanionArticle, lang: Language) {
  return {
    title: lang === 'id' ? article.titleId : article.titleEn,
    summary: lang === 'id' ? article.summaryId : article.summaryEn,
    body: lang === 'id' ? article.bodyId : article.bodyEn,
    takeaway: lang === 'id' ? article.reflectionTakeawayId : article.reflectionTakeawayEn,
  };
}

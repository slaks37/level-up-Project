import type { Language } from '../types';
import type { DevelopmentDimension } from './v2/dimensions';

export type HolisticDimensionId =
  | 'physical'
  | 'spiritual'
  | 'emotional'
  | 'intellectual'
  | 'vocational'
  | 'financial'
  | 'relational';

export type ThematicReflectionId = 'burnout' | 'anger' | 'marriage';

export interface HolisticDimensionSpec {
  id: HolisticDimensionId;
  mappedDimension: DevelopmentDimension;
  labelId: string;
  labelEn: string;
  taglineId: string;
  taglineEn: string;
  introPromptId: string;
  introPromptEn: string;
  deepStatus: 'flagship' | 'complete';
  deepTargetNoteId: string;
  deepTargetNoteEn: string;
  deepOverviewId: string;
  deepOverviewEn: string;
  deepPromptsId: string[];
  deepPromptsEn: string[];
  recommendedActionId: string;
  recommendedActionEn: string;
}

export interface ThematicReflectionModule {
  id: ThematicReflectionId;
  dimension: DevelopmentDimension;
  titleId: string;
  titleEn: string;
  subtitleId: string;
  subtitleEn: string;
  groundingCueId: string;
  groundingCueEn: string;
  safetyNoteId: string;
  safetyNoteEn: string;
  promptsId: string[];
  promptsEn: string[];
  suggestedCommitmentId: string;
  suggestedCommitmentEn: string;
}

export interface SavedReflectionEntry {
  id: string;
  kind: 'intro_7d' | 'thematic' | 'deep_dimension';
  moduleId: string;
  title: string;
  dateKey: string;
  dimension?: DevelopmentDimension;
  scores?: Record<HolisticDimensionId, number>;
  answers: Array<{ prompt: string; response: string }>;
  commitmentText: string;
  createdAt: number;
}

export const HOLISTIC_SEVEN_DIMENSIONS: readonly HolisticDimensionSpec[] = [
  {
    id: 'physical',
    mappedDimension: 'HEALTH',
    labelId: '1. Fisik & Vitalitas',
    labelEn: '1. Physical & Vitality',
    taglineId: 'Tubuh, tidur, nutrisi, gerak, dan pemulihan energi.',
    taglineEn: 'Body, sleep, nutrition, movement, and energy recovery.',
    introPromptId: 'Bagaimana kondisi tubuh, kualitas tidur, dan energimu minggu ini?',
    introPromptEn: 'How are your body, sleep quality, and daily energy this week?',
    deepStatus: 'flagship',
    deepTargetNoteId: 'Modul Mendalam Utama (Selesai)',
    deepTargetNoteEn: 'Flagship Deep Module (Complete)',
    deepOverviewId:
      'Tubuh adalah fondasi seluruh panggilan hidupmu. Refleksi mendalam fisik mengajakmu mendengar sinyal kelelahan, ritme istirahat, dan kebiasaan gerak dengan penuh tanggung jawab tanpa perfeksionisme.',
    deepOverviewEn:
      'Your body is the foundation of your calling. Deep physical reflection invites you to listen to fatigue signals, rest rhythms, and movement habits responsibly without perfectionism.',
    deepPromptsId: [
      'Sinyal tubuh apa yang paling sering kamu abaikan selama 14 hari terakhir (lelah, pegal, kurang tidur, telat makan)?',
      'Kebiasaan fisik kecil apa yang terbukti paling cepat mengembalikan energimu?',
      'Batas istirahat apa yang perlu kamu lindungi minggu ini agar tidak terus menguras cadangan tenaga?',
      'Satu komitmen fisik terukur apa yang realistis kamu jaga selama 7 hari ke depan?',
    ],
    deepPromptsEn: [
      'Which physical signals have you ignored most over the past 14 days (fatigue, tension, short sleep, skipped meals)?',
      'Which small physical habit consistently restores your energy fastest?',
      'What rest boundary do you need to protect this week so you stop draining your reserves?',
      'What single measurable physical commitment can you realistically keep for the next 7 days?',
    ],
    recommendedActionId: 'Tidur 30 menit lebih awal dan jalan kaki atau latihan 20 menit',
    recommendedActionEn: 'Sleep 30 minutes earlier and complete a 20-minute walk or workout',
  },
  {
    id: 'spiritual',
    mappedDimension: 'PURPOSE',
    labelId: '2. Spiritual & Makna Hidup',
    labelEn: '2. Spiritual & Purpose',
    taglineId: 'Hubungan dengan Tuhan, nilai inti, keheningan, dan arah hidup.',
    taglineEn: 'Relationship with God, core values, stillness, and life direction.',
    introPromptId: 'Seberapa terhubung kamu dengan makna hidup, rasa syukur, dan ketenangan batin hari ini?',
    introPromptEn: 'How connected do you feel to purpose, gratitude, and inner stillness today?',
    deepStatus: 'flagship',
    deepTargetNoteId: 'Modul Mendalam Utama (Selesai)',
    deepTargetNoteEn: 'Flagship Deep Module (Complete)',
    deepOverviewId:
      'Dimensi spiritual memelihara akar batin saat ritme hidup semakin cepat. Refleksi ini membantu membedakan kesibukan yang menguras dari panggilan yang menghidupkan.',
    deepOverviewEn:
      'The spiritual dimension tends your inner roots when life accelerates. This reflection helps distinguish draining busyness from life-giving calling.',
    deepPromptsId: [
      'Di momen mana minggu ini hatimu terasa paling damai, jujur, dan bersyukur?',
      'Kekhawatiran atau beban kendali apa yang sebenarnya ingin kamu serahkan dalam doa dan keheningan?',
      'Apakah jadwal harianmu saat ini mencerminkan nilai-nilai terdalam yang kamu yakini?',
      'Ritual jeda atau doa singkat apa (5–10 menit) yang ingin kamu hadirkan setiap hari minggu ini?',
    ],
    deepPromptsEn: [
      'In which moment this week did your heart feel most peaceful, honest, and grateful?',
      'What worry or need for control would you like to surrender in prayer and stillness?',
      'Does your current daily calendar reflect the deepest values you hold?',
      'What brief 5–10 minute stillness or prayer rhythm will you practice daily this week?',
    ],
    recommendedActionId: 'Luangkan 10 menit jeda hening, bacaan refleksi, dan doa syukur pagi',
    recommendedActionEn: 'Take 10 quiet minutes for morning reflection reading and gratitude prayer',
  },
  {
    id: 'emotional',
    mappedDimension: 'PURPOSE',
    labelId: '3. Emosional & Kesehatan Mental',
    labelEn: '3. Emotional & Mental Wellbeing',
    taglineId: 'Kesadaran emosi, regulasi stres, dan ketangguhan batin.',
    taglineEn: 'Emotional awareness, stress regulation, and inner resilience.',
    introPromptId: 'Emosi apa yang paling dominan muncul akhir-akhir ini, dan bagaimana kamu meresponsnya?',
    introPromptEn: 'Which emotions showed up most often recently, and how did you respond to them?',
    deepStatus: 'complete',
    deepTargetNoteId: 'Edisi Lengkap 7D (Siap Jan 2027)',
    deepTargetNoteEn: 'Full 7D Edition (Ready for Jan 2027)',
    deepOverviewId:
      'Mengenali emosi tanpa menghakimi membantumu merespons dengan bijak alih-alih bereaksi impulsif saat tekanan datang.',
    deepOverviewEn:
      'Naming emotions without self-judgment helps you respond wisely instead of reacting impulsively under pressure.',
    deepPromptsId: [
      'Situasi apa yang paling sering memicu rasa cemas, marah, atau kewalahan dalam dua minggu terakhir?',
      'Apa kebutuhan tersembunyi di balik emosi berat itu (misalnya butuh didengar, butuh istirahat, atau butuh kejelasan)?',
      'Cara sehat apa yang bisa menggantikan pola pelarian saat stres datang?',
      'Kepada siapa kamu bisa bercerita secara jujur tanpa harus berpura-pura kuat?',
    ],
    deepPromptsEn: [
      'Which situations most often triggered anxiety, frustration, or overwhelm over the last two weeks?',
      'What unmet need sits underneath that heavy emotion (being heard, rest, clarity)?',
      'What healthy habit can replace your default stress-escape pattern?',
      'Who is one trusted person you can share honestly with instead of carrying it alone?',
    ],
    recommendedActionId: 'Catat nama emosi dan 1 teknik napas 4-4-6 setiap kali tekanan meningkat',
    recommendedActionEn: 'Name the emotion and run one 4-4-6 breathing reset whenever pressure spikes',
  },
  {
    id: 'intellectual',
    mappedDimension: 'SKILLS',
    labelId: '4. Intelektual & Keterampilan',
    labelEn: '4. Intellectual & Skills',
    taglineId: 'Rasa ingin tahu, belajar terarah, dan pendalaman keahlian.',
    taglineEn: 'Curiosity, deliberate learning, and skill mastery.',
    introPromptId: 'Hal baru apa yang sedang kamu pelajari dan membuat pikiranmu bertumbuh?',
    introPromptEn: 'What new skill or idea are you learning that stretches your mind?',
    deepStatus: 'complete',
    deepTargetNoteId: 'Edisi Lengkap 7D (Siap Jan 2027)',
    deepTargetNoteEn: 'Full 7D Edition (Ready for Jan 2027)',
    deepOverviewId:
      'Pertumbuhan intelektual bukan sekadar konsumsi informasi, melainkan mengubah pengetahuan menjadi praktik nyata yang memperluas kapasitasmu.',
    deepOverviewEn:
      'Intellectual growth is not passive consumption; it turns knowledge into deliberate practice that expands your capability.',
    deepPromptsId: [
      'Satu keterampilan utama apa yang paling berdampak pada 6 bulan ke depan jika kamu latih konsisten?',
      'Distraksi informasi apa yang paling banyak menyita fokus belajarmu?',
      'Bagaimana kamu bisa mempraktikkan apa yang sudah kamu baca menjadi satu karya/hasil nyata minggu ini?',
    ],
    deepPromptsEn: [
      'Which single skill would create the biggest positive shift over the next 6 months if practiced steadily?',
      'Which information distraction steals the most deep-learning focus from you?',
      'How can you turn something you read into one concrete output this week?',
    ],
    recommendedActionId: 'Blokir 25 menit belajar terfokus tanpa distraksi untuk 1 skill utama',
    recommendedActionEn: 'Block 25 distraction-free minutes to practice one core skill',
  },
  {
    id: 'vocational',
    mappedDimension: 'CAREER',
    labelId: '5. Karier & Karya (Level Up Career)',
    labelEn: '5. Career & Work (Level Up Career)',
    taglineId: 'Kontribusi kerja, integritas profesional, dan batas kerja sehat.',
    taglineEn: 'Work contribution, professional integrity, and healthy boundaries.',
    introPromptId: 'Apakah pekerjaanmu saat ini memberi ruang bertumbuh sekaligus tetap menjaga ritme hidup yang sehat?',
    introPromptEn: 'Does your work currently give room to grow while preserving a healthy life rhythm?',
    deepStatus: 'complete',
    deepTargetNoteId: 'Edisi Lengkap 7D (Siap Jan 2027)',
    deepTargetNoteEn: 'Full 7D Edition (Ready for Jan 2027)',
    deepOverviewId:
      'Bertumbuh di tempat kerja (Level Up Career) berarti bekerja dengan keunggulan, kejelasan prioritas, dan keberanian menetapkan batas sehat.',
    deepOverviewEn:
      'Thriving at work means pursuing excellence with clear priorities and the courage to keep sustainable boundaries.',
    deepPromptsId: [
      'Bagian pekerjaan mana yang paling memberimu energi, dan mana yang paling cepat mengurasnya?',
      'Ekspektasi kerja apa yang perlu kamu komunikasikan ulang dengan atasan atau tim agar lebih realistis?',
      'Satu langkah konkret apa yang meningkatkan kualitas karyamu tanpa harus lembur berlebihan?',
    ],
    deepPromptsEn: [
      'Which parts of your work energize you most, and which drain you fastest?',
      'What work expectation needs a clear conversation with your manager or team?',
      'What concrete improvement raises your work quality without unnecessary overtime?',
    ],
    recommendedActionId: 'Tetapkan 3 prioritas kerja utama setiap pagi dan jam selesai kerja yang jelas',
    recommendedActionEn: 'Set 3 clear work priorities each morning and honor a firm shutdown time',
  },
  {
    id: 'financial',
    mappedDimension: 'FINANCIAL',
    labelId: '6. Finansial & Kemandirian',
    labelEn: '6. Financial & Stewardship',
    taglineId: 'Arus kas sehat, perencanaan bijak, bisnis berkelanjutan, dan kemurahan hati.',
    taglineEn: 'Healthy cash flow, wise planning, sustainable business, and generosity.',
    introPromptId: 'Seberapa tenang dan terkendali kondisi keuangan serta rencanamu bulan ini?',
    introPromptEn: 'How calm and in-control do your finances and plans feel this month?',
    deepStatus: 'complete',
    deepTargetNoteId: 'Edisi Lengkap 7D (Siap Jan 2027)',
    deepTargetNoteEn: 'Full 7D Edition (Ready for Jan 2027)',
    deepOverviewId:
      'Kesehatan finansial memberi ketenangan untuk berkarya dan berbagi. Refleksi ini membantu menilai kebiasaan belanja, dana darurat, dan nilai yang kamu ciptakan.',
    deepOverviewEn:
      'Financial stewardship creates calm space to build and give. This reflection reviews spending habits, safety margins, and value creation.',
    deepPromptsId: [
      'Keputusan finansial apa bulan ini yang membuatmu merasa paling tenang atau justru paling tertekan?',
      'Kebocoran pengeluaran kecil apa yang mudah kamu perbaiki minggu ini?',
      'Langkah kecil apa yang memperkuat dana darurat, arus kas usaha, atau kebiasaan menabungmu?',
    ],
    deepPromptsEn: [
      'Which financial decision this month brought the most peace—or the most stress?',
      'What small spending leak can you easily repair this week?',
      'What small step strengthens your emergency fund, business cash flow, or savings habit?',
    ],
    recommendedActionId: 'Audit arus kas 15 menit minggu ini dan pisahkan pos tabungan lebih dulu',
    recommendedActionEn: 'Run a 15-minute weekly cash-flow check and automate savings first',
  },
  {
    id: 'relational',
    mappedDimension: 'IMPACT',
    labelId: '7. Relasi, Keluarga & Komunitas',
    labelEn: '7. Relational, Family & Community',
    taglineId: 'Kualitas kehadiran bersama pasangan, keluarga, sahabat, dan dampak sosial.',
    taglineEn: 'Quality presence with partner, family, friends, and social impact.',
    introPromptId: 'Siapa orang terdekat yang paling butuh kehadiran dan perhatian penuh darimu minggu ini?',
    introPromptEn: 'Who in your close circle most needs your undivided presence this week?',
    deepStatus: 'complete',
    deepTargetNoteId: 'Edisi Lengkap 7D (Siap Jan 2027)',
    deepTargetNoteEn: 'Full 7D Edition (Ready for Jan 2027)',
    deepOverviewId:
      'Hidup yang bertumbuh selalu terhubung dalam relasi yang saling menguatkan. Dimensi ini menjaga kualitas komunikasi, empati, dan kontribusi sosial.',
    deepOverviewEn:
      'A thriving life grows inside supportive relationships. This dimension nurtures communication, empathy, and community contribution.',
    deepPromptsId: [
      'Relasi penting mana yang akhir-akhir ini hanya menerima “sisa energi” darimu?',
      'Apresiasi atau permintaan maaf apa yang sempat tertunda dan perlu kamu sampaikan dengan tulus?',
      'Bagaimana kamu ingin hadir secara konkret dalam komunitas atau keluarga minggu ini?',
    ],
    deepPromptsEn: [
      'Which important relationship has lately only received your leftover energy?',
      'What appreciation or apology has been delayed and deserves to be spoken sincerely?',
      'How do you want to show up concretely for your family or community this week?',
    ],
    recommendedActionId: 'Jadwalkan 30 menit percakapan berkualitas tanpa ponsel bersama orang terdekat',
    recommendedActionEn: 'Schedule 30 phone-free minutes of quality conversation with someone close',
  },
] as const;

export const THEMATIC_REFLECTIONS: readonly ThematicReflectionModule[] = [
  {
    id: 'burnout',
    dimension: 'HEALTH',
    titleId: 'Refleksi Burnout & Pemulihan',
    titleEn: 'Burnout & Recovery Reflection',
    subtitleId: 'Kenali tanda kelelahan kronis, potong kebocoran energi, dan bangun ulang ritme sehat.',
    subtitleEn: 'Spot chronic exhaustion early, stop energy leaks, and rebuild a sustainable rhythm.',
    groundingCueId: 'Tarik napas 4 detik, tahan 4 detik, hembuskan pelan 6 detik. Kamu tidak harus menyelesaikan semuanya hari ini.',
    groundingCueEn: 'Inhale 4s, hold 4s, exhale slowly 6s. You do not have to finish everything today.',
    safetyNoteId: 'Refleksi ini untuk kesadaran diri dan pencegahan kelelahan—bukan diagnosis medis. Jika kelelahan mengganggu fungsi harian berkepanjangan, pertimbangkan berkonsultasi dengan profesional kesehatan.',
    safetyNoteEn: 'This reflection supports self-awareness and recovery—not medical diagnosis. If exhaustion persists and impairs daily functioning, consider consulting a healthcare professional.',
    promptsId: [
      'Tanda kelelahan apa yang sedang terasa (sinis pada pekerjaan, sulit fokus, tidur tidak menyegarkan, atau emosi mudah habis)?',
      'Tugas atau komitmen mana minggu ini yang sebenarnya bisa ditunda, didelegasikan, atau disederhanakan?',
      'Apa satu batas tegas (jam berhenti kerja, notifikasi, atau jadwal istirahat) yang akan kamu pasang hari ini?',
      'Aktivitas pemulihan non-layar apa yang ingin kamu beri ruang 20–30 menit malam ini?',
    ],
    promptsEn: [
      'Which exhaustion signs are showing up (cynicism, brain fog, unrefreshing sleep, emotional depletion)?',
      'Which task or commitment this week can be postponed, delegated, or simplified?',
      'What single firm boundary (shutdown time, notifications, or rest window) will you set today?',
      'What 20–30 minute screen-free recovery activity will you protect tonight?',
    ],
    suggestedCommitmentId: 'Matikan notifikasi kerja pukul 19.00 dan lakukan 20 menit pemulihan tanpa layar',
    suggestedCommitmentEn: 'Mute work notifications at 19:00 and take 20 minutes of screen-free recovery',
  },
  {
    id: 'anger',
    dimension: 'PURPOSE',
    titleId: 'Refleksi Mengelola Amarah (Anger)',
    titleEn: 'Anger & Emotional Reset Reflection',
    subtitleId: 'Beri jeda 90 detik antara pemicu dan respons agar amarah berubah menjadi kejelasan yang konstruktif.',
    subtitleEn: 'Create a 90-second pause between trigger and response so anger turns into constructive clarity.',
    groundingCueId: 'Kendurkan bahu dan rahang. Rasakan telapak kaki menyentuh lantai. Beri jeda sebelum berbicara atau membalas pesan.',
    groundingCueEn: 'Unclench your jaw and drop your shoulders. Feel your feet on the floor. Pause before speaking or replying.',
    safetyNoteId: 'Amarah adalah sinyal bahwa ada batas atau nilai yang terasa terganggu. Tujuannya bukan memendam, melainkan merespons dengan tenang, jujur, dan tidak melukai.',
    safetyNoteEn: 'Anger signals that a boundary or value feels threatened. The goal is not suppression, but responding calmly, honestly, and safely.',
    promptsId: [
      'Peristiwa atau ucapan spesifik apa yang memicu amarahmu barusan (fakta objektif, bukan asumsi)?',
      'Di balik rasa marah itu, nilai atau batas apa yang terasa dilanggar (keadilan, rasa dihargai, kejujuran, keamanan)?',
      'Jika kamu merespons dengan kepala dingin 24 jam dari sekarang, kalimat singkat dan tegas seperti apa yang paling membangun?',
      'Langkah pendinginan tubuh apa yang akan kamu lakukan dulu (minum air, jalan 5 menit, napas 4-4-6) sebelum berdiskusi?',
    ],
    promptsEn: [
      'What specific event or statement triggered your anger (objective facts rather than assumptions)?',
      'Underneath the anger, which value or boundary felt violated (fairness, respect, honesty, safety)?',
      'If you respond calmly 24 hours from now, what clear, constructive sentence expresses your boundary best?',
      'What physical cool-down will you do first (water, 5-min walk, 4-4-6 breathing) before discussing?',
    ],
    suggestedCommitmentId: 'Terapkan jeda 10 menit dan napas 4-4-6 sebelum membalas situasi yang memicu emosi',
    suggestedCommitmentEn: 'Take a 10-minute pause and 4-4-6 breathing before replying in heated moments',
  },
  {
    id: 'marriage',
    dimension: 'IMPACT',
    titleId: 'Refleksi Relasi Suami Istri',
    titleEn: 'Marriage & Partnership Reflection',
    subtitleId: 'Rawat keintiman emosional, apresiasi tulus, dan komunikasi saling mendengar bersama pasangan.',
    subtitleEn: 'Nurture emotional connection, sincere appreciation, and attentive communication with your spouse.',
    groundingCueId: 'Ingat bahwa pasanganmu adalah rekan seperjalanan, bukan lawan. Mulai percakapan dari rasa syukur dan rasa ingin memahami.',
    groundingCueEn: 'Remember your spouse is your teammate, not your opponent. Begin from gratitude and curiosity to understand.',
    safetyNoteId: 'Modul ini bersifat opsional untuk refleksi komunikasi pasangan. Bila ada konflik berat atau situasi tidak aman, sangat dianjurkan mencari konselor pernikahan atau pendamping tepercaya.',
    safetyNoteEn: 'This optional module supports partner reflection. For persistent conflict or unsafe dynamics, please seek qualified marriage counseling or trusted support.',
    promptsId: [
      'Satu hal kecil apa yang pasanganmu lakukan minggu ini yang layak kamu apresiasi secara spesifik?',
      'Kebutuhan atau harapan apa yang sempat kamu simpan sendiri tanpa mengatakannya dengan lembut kepada pasangan?',
      'Apakah ada momen gesekan akhir-akhir ini di mana kamu bisa mengambil bagian tanggung jawab atau memulai rekonsiliasi lebih dulu?',
      'Ritual kebersamaan sederhana apa (ngopi berdua, jalan sore, doa bersama) yang ingin kamu ajak lakukan minggu ini?',
    ],
    promptsEn: [
      'What specific small thing did your spouse do this week that deserves genuine appreciation?',
      'What need or expectation have you kept unspoken instead of expressing gently?',
      'Is there a recent friction point where you can own your part or initiate repair first?',
      'What simple shared ritual (coffee together, evening walk, praying together) will you invite them to this week?',
    ],
    suggestedCommitmentId: 'Sampaikan 1 apresiasi spesifik hari ini dan luangkan 20 menit ngobrol tanpa gadget bersama pasangan',
    suggestedCommitmentEn: 'Share one specific appreciation today and spend 20 device-free minutes talking with your spouse',
  },
] as const;

export function calculateHolisticBalance(scores: Record<HolisticDimensionId, number>): {
  average: number;
  strongest: HolisticDimensionSpec;
  needsCare: HolisticDimensionSpec;
} {
  const entries = HOLISTIC_SEVEN_DIMENSIONS.map((dim) => ({
    dim,
    score: Math.max(1, Math.min(5, Math.round(scores[dim.id] ?? 3))),
  }));
  const sum = entries.reduce((acc, item) => acc + item.score, 0);
  const sorted = [...entries].sort((a, b) => b.score - a.score);
  return {
    average: Math.round((sum / entries.length) * 10) / 10,
    strongest: sorted[0].dim,
    needsCare: sorted[sorted.length - 1].dim,
  };
}

export function getDeepReflectionProgress(): { completed: number; total: number; flagshipCount: number } {
  const total = HOLISTIC_SEVEN_DIMENSIONS.length;
  const completed = HOLISTIC_SEVEN_DIMENSIONS.filter((d) => d.deepStatus === 'flagship' || d.deepStatus === 'complete').length;
  const flagshipCount = HOLISTIC_SEVEN_DIMENSIONS.filter((d) => d.deepStatus === 'flagship').length;
  return { completed, total, flagshipCount };
}

export function loadLocalReflections(owner: string): SavedReflectionEntry[] {
  try {
    const raw = localStorage.getItem(`levelup_reflections_v1:${owner}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedReflectionEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalReflections(owner: string, items: SavedReflectionEntry[]): void {
  try {
    localStorage.setItem(`levelup_reflections_v1:${owner}`, JSON.stringify(items.slice(0, 120)));
  } catch {
    // ignore storage quota errors
  }
}

export function getDimensionTitle(spec: HolisticDimensionSpec, lang: Language): string {
  return lang === 'id' ? spec.labelId : spec.labelEn;
}

import type { DailyBreakdown, DreamStep, Language } from '../types';
import type { DevelopmentDimension } from './v2/dimensions';

export type GoalDomain =
  | 'business'
  | 'financial'
  | 'career'
  | 'health'
  | 'study'
  | 'creative'
  | 'wellbeing'
  | 'relational';

export interface DigestedSubGoal {
  text: string;
  domain: GoalDomain;
  dimension: DevelopmentDimension;
  metrics: string[];
  timeframe: string | null;
}

export interface DigestedGoalAnalysis {
  rawGoal: string;
  cleanedGoal: string;
  subGoals: DigestedSubGoal[];
  primaryDomain: GoalDomain;
  domains: GoalDomain[];
  dimensions: DevelopmentDimension[];
  metrics: string[];
  timeframe: string | null;
  detectedSkills: string[];
  summaryLine: string;
}

interface DomainRule {
  domain: GoalDomain;
  dimension: DevelopmentDimension;
  labelId: string;
  labelEn: string;
  regex: RegExp;
  skillsId: string[];
  skillsEn: string[];
}

const DOMAIN_RULES: readonly DomainRule[] = [
  {
    domain: 'business',
    dimension: 'BUSINESS',
    labelId: 'Bisnis & Usaha',
    labelEn: 'Business & Venture',
    regex:
      /\b(usaha|bisnis|toko|kedai|kafe|cafe|warung|kopi|jualan|jual|produk|startup|omzet|omset|klien|pelanggan|customer|umkm|ekspor|export|franchise|brand|dagang|agency|agensi|reseller|dropship|laundry|catering|katering|kuliner|bakery|butik|online shop|olshop|marketplace|shop|store|venture|company|launch|business)\b/i,
    skillsId: ['Validasi Pelanggan & HPP', 'Penawaran & Pemasaran', 'Operasional & Arus Kas'],
    skillsEn: ['Customer Validation & Unit Economics', 'Offer & Marketing', 'Operations & Cash Flow'],
  },
  {
    domain: 'financial',
    dimension: 'FINANCIAL',
    labelId: 'Finansial & Kekayaan',
    labelEn: 'Financial & Stewardship',
    regex:
      /\b(keuangan|finansial|finance|tabung|menabung|tabungan|dana darurat|emergency fund|investasi|invest|saham|reksadana|crypto|utang|hutang|lunas|cicilan|kpr|gaji|penghasilan|income|pasif|passive|anggaran|budget|margin|bep|profit|laba|cash\s*flow|arus kas|rp\s*\d|juta|jt\b|miliar|ribu|usd|\$\d|beli rumah|beli mobil|dp rumah)\b/i,
    skillsId: ['Audit Arus Kas & Anggaran', 'Disiplin Tabungan & Dana Darurat', 'Optimalisasi Penghasilan'],
    skillsEn: ['Cash-Flow & Budget Audit', 'Savings & Emergency Reserve', 'Income Optimization'],
  },
  {
    domain: 'health',
    dimension: 'HEALTH',
    labelId: 'Kesehatan & Fisik',
    labelEn: 'Health & Physical',
    regex:
      /\b(kekar|berotot|muscular|sehat|kesehatan|fisik|berat badan|diet|turun\s+\d+|naik\s+\d+\s*kg|\d+\s*kg\b|kurus|langsing|otot|muscle|bulking|cutting|gym|workout|olahraga|lari|jogging|marathon|5k|10k|sepeda|gowes|cycling|ride to thrive|rtt|renang|tidur|stamina|bugar|kebugaran|fitness|push[\s-]?up|pull[\s-]?up|plank|yoga|pilates|kalori|protein|hidrasi|\d+\s*km\b)\b/i,
    skillsId: ['Konsistensi Latihan Fisik', 'Nutrisi & Pemulihan Tidur', 'Daya Tahan & Progresi Beban'],
    skillsEn: ['Consistent Physical Training', 'Nutrition & Sleep Recovery', 'Endurance & Progressive Overload'],
  },
  {
    domain: 'study',
    dimension: 'SKILLS',
    labelId: 'Belajar, Skill & Akademik',
    labelEn: 'Learning, Skills & Study',
    regex:
      /\b(belajar|study|kuliah|skripsi|tesis|disertasi|wisuda|lulus|s1|s2|s3|beasiswa|scholarship|ielts|toefl|bahasa|inggris|english|jepang|mandarin|korea|coding|ngoding|programming|python|javascript|typescript|react|data science|machine learning|ai\b|sertifikasi|certification|ujian|cpns|utbk|snbt|kursus|course|baca\s+\d*\s*buku|membaca|master|kuasai|menguasai|skill|keahlian|kompetensi)\b/i,
    skillsId: ['Belajar Terstruktur & Praktik', 'Latihan Soal / Proyek Nyata', 'Evaluasi & Retensi Materi'],
    skillsEn: ['Structured Deliberate Study', 'Applied Practice & Drills', 'Review & Mastery Testing'],
  },
  {
    domain: 'wellbeing',
    dimension: 'PURPOSE',
    labelId: 'Mental, Emosi & Spiritual',
    labelEn: 'Mental, Emotional & Spiritual',
    regex:
      /\b(burnout|stres|stress|cemas|anxiety|emosi|amarah|marah|anger|sabar|tenang|damai|mental|kesehatan mental|spiritual|rohani|iman|doa|berdoa|ibadah|alkitab|quran|ngaji|renungan|syukur|bersyukur|mindfulness|meditasi|kebiasaan|habit|disiplin|fokus|produktif|tidak menunda|anti prokrastinasi|bangun pagi|work[\s-]?life balance|seimbang|makna hidup|purpose)\b/i,
    skillsId: ['Kesadaran Diri & Regulasi Emosi', 'Ritual Jeda & Spiritual Harian', 'Batas Sehat & Konsistensi Kebiasaan'],
    skillsEn: ['Self-Awareness & Emotional Regulation', 'Daily Stillness & Spiritual Rhythm', 'Healthy Boundaries & Habit Consistency'],
  },
  {
    domain: 'relational',
    dimension: 'IMPACT',
    labelId: 'Relasi, Keluarga & Dampak Sosial',
    labelEn: 'Relationships, Family & Social Impact',
    regex:
      /\b(relasi|hubungan|pasangan|suami|istri|menikah|nikah|pernikahan|marriage|keluarga|family|orang tua|anak|parenting|sahabat|teman|komunitas|community|sosial|social|berbagi|donasi|yayasan|gereja|pelayanan|volunteer|relawan|mentor|membantu|dampak|impact|desa|petani|lingkungan)\b/i,
    skillsId: ['Kehadiran & Mendengar Aktif', 'Komunikasi Hangat & Apresiasi', 'Kontribusi Nyata di Komunitas'],
    skillsEn: ['Active Listening & Presence', 'Warm Communication & Appreciation', 'Concrete Community Contribution'],
  },
  {
    domain: 'career',
    dimension: 'CAREER',
    labelId: 'Karier & Profesional',
    labelEn: 'Career & Leadership',
    regex:
      /\b(karier|karir|career|kerja|pekerjaan|promosi|naik jabatan|jabatan|manajer|manager|senior|lead|director|direktur|head of|vp|ceo|cto|cmo|pindah kerja|resign|lamar kerja|wawancara|interview|cv|resume|linkedin|portofolio|portfolio|freelance|freelancer|remote work|kantor|thrive at work|kepemimpinan|leadership|presentasi|public speaking|negosiasi|sales|marketing|product manager|software engineer|developer|analyst|designer|konsultan)\b/i,
    skillsId: ['Portofolio & Dampak Kerja', 'Komunikasi & Kepemimpinan', 'Eksekusi Prioritas Karier'],
    skillsEn: ['Work Impact & Portfolio', 'Communication & Leadership', 'Career Priority Execution'],
  },
  {
    domain: 'creative',
    dimension: 'SKILLS',
    labelId: 'Karya, Konten & Produk Digital',
    labelEn: 'Creation, Content & Digital Build',
    regex:
      /\b(menulis|nulis|buku|novel|ebook|artikel|blog|konten|content|youtube|youtuber|tiktok|instagram|podcast|desain|design|ui\/ux|ilustrasi|musik|lagu|album|film|video|channel|subscriber|followers|aplikasi|app|website|web|saas|game|karya|publikasi|penerbit)\b/i,
    skillsId: ['Riset Konsep & Kerangka Karya', 'Produksi & Publikasi Rutin', 'Umpan Balik & Pertumbuhan Audiens'],
    skillsEn: ['Concept & Outline Design', 'Consistent Production & Shipping', 'Audience Feedback & Growth'],
  },
];

const METRIC_PATTERNS: readonly RegExp[] = [
  /\b(?:anak\s+\d+|\d+\s+anak)\b/gi,
  /(?:rp\.?\s*\d[\d.,]*\s*(?:juta|jt|miliar|m|ribu|rb)?)/gi,
  /(?:\$\s*\d[\d.,]*\s*[kKmMbB]?)/gi,
  /(?:\d+(?:[.,]\d+)?\s*(?:juta|jt|miliar|ribu|kg|gram|gr|km|meter|m\b|jam|menit|mnt|%|persen|klien|pelanggan|customer|order|transaksi|buku|halaman|video|konten|artikel|subscriber|followers|sesi|kali|x\/minggu|x\s+seminggu|x\/hari|x\s+sehari))/gi,
  /(?:(?:ielts|toefl|skor|score|ipk|gpa|level|lv\.?)\s*\d+(?:[.,]\d+)?)/gi,
];

const TIMEFRAME_PATTERNS: readonly RegExp[] = [
  /(?:dalam|selama|target|sampai|hingga|sebelum|in|within|by|for)\s+\d+\s*(?:hari|minggu|pekan|bulan|tahun|days?|weeks?|months?|years?)/i,
  /\b\d+\s*(?:hari|minggu|pekan|bulan|tahun|days?|weeks?|months?|years?)\b/i,
  /(?:awal|pertengahan|akhir|early|mid|end of)?\s*(?:jan(?:uari|uary)?|feb(?:ruari|ruary)?|mar(?:et|ch)?|apr(?:il)?|mei|may|jun(?:i|e)?|jul(?:i|y)?|agu(?:stus)?|aug(?:ust)?|sep(?:tember)?|okt(?:ober)?|oct(?:ober)?|nov(?:ember)?|des(?:ember)?|dec(?:ember)?)\s*20\d{2}/i,
  /(?:tahun|year|di|in|by)?\s*20\d{2}\b/i,
  /\b(?:akhir tahun|kuartal|semester|tahun ini|bulan ini|this year|end of year|next quarter)\b/i,
];

export function getGoalDomainLabel(domain: GoalDomain, lang: Language): string {
  const found = DOMAIN_RULES.find((r) => r.domain === domain);
  if (!found) return domain;
  return lang === 'id' ? found.labelId : found.labelEn;
}

function extractMetrics(text: string): string[] {
  const found: string[] = [];
  for (const pattern of METRIC_PATTERNS) {
    const matches = text.match(pattern);
    if (matches) {
      for (const m of matches) {
        const clean = m.replace(/\s+/g, ' ').trim();
        if (clean.length >= 2 && !found.some((existing) => existing.toLowerCase() === clean.toLowerCase())) {
          found.push(clean);
        }
      }
    }
  }
  return found.slice(0, 5);
}

function extractTimeframe(text: string): string | null {
  for (const pattern of TIMEFRAME_PATTERNS) {
    const match = text.match(pattern);
    if (match?.[0]) {
      return match[0].replace(/\s+/g, ' ').trim();
    }
  }
  return null;
}

function detectDomainForClause(text: string, profession = ''): DomainRule {
  let best: DomainRule | null = null;
  let bestScore = 0;

  for (const rule of DOMAIN_RULES) {
    const globalRegex = new RegExp(rule.regex.source, 'gi');
    const matches = text.match(globalRegex);
    const score = matches ? matches.length : 0;
    if (score > bestScore) {
      bestScore = score;
      best = rule;
    }
  }

  if (best) return best;

  // Fallback gently using user's profession if goal text is very abstract
  for (const rule of DOMAIN_RULES) {
    if (rule.regex.test(profession)) return rule;
  }

  return DOMAIN_RULES.find((r) => r.domain === 'career')!;
}

function splitCompoundGoal(cleanedGoal: string): string[] {
  const rawParts = cleanedGoal
    .replace(/(?:^|\n)\s*(?:[-•]|\d+[.)])\s+/g, '\n')
    .split(/\n+|[.]\s+|,\s*(?=(?:punya|badan|tubuh|anak|beli|belajar|menjadi|menikah|bangun|ingin|mau)\b)|;+|\s*\+\s*(?!\s*\d+(?:[.,]\d+)?\s*(?:%|persen))|\s+&\s+|\s+(?:sambil|serta|sekaligus|kemudian|lalu)\s+|\s*,\s*(?:dan|lalu|kemudian|serta|sambil|and|then|while|plus)\s+|\s+(?:dan|and|while|plus)\s+(?=(?:badan|tubuh|anak|keluarga|rumah|mobil|bisnis|menikah|memiliki|ingin|mau|bisa|punya|buka|bangun|buat|naik|turun|lancar|kuasai|belajar|lunas|beli|menulis|nulis|kurangi|perbaiki|ikut|mulai|raih|capai|jadi|menjadi|konsisten|fokus|jaga|lulus|dapat|dapatkan|berhenti|hilangkan|rawat|kembangkan|tingkatkan|siapkan|selesaikan|terbitkan|luncurkan|kumpulkan|nabung|menabung|investasi|olahraga|lari|sepeda|gowes|tidur|baca|tulis|doa|ibadah|build|launch|start|grow|lose|gain|learn|get|become|write|save|pay|reduce|improve|join|run|finish|complete|pass|achieve|reach|master|earn|ship|publish|create|stop|quit|fix|heal|maintain|keep|scale|sell)\b)/i)
    .map((part) => part.replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '').trim())
    .filter((part) => part.length >= 2);

  const unique: string[] = [];
  for (const part of rawParts) {
    const normalized = part.toLowerCase();
    if (!unique.some((u) => u.toLowerCase() === normalized)) {
      unique.push(part);
    }
  }
  return unique.length > 0 ? unique : [cleanedGoal];
}

function shortSubject(text: string, maxLen = 64): string {
  const trimmed = text.replace(/^(?:ingin|mau|saya ingin|aku ingin|target|tujuan|want to|i want to|to)\s+/i, '').trim();
  const base = trimmed || text.trim();
  return base.length <= maxLen ? base : `${base.slice(0, maxLen - 1).trim()}…`;
}

export function analyzeGoalText(goal: string, profession = '', lang: Language = 'id'): DigestedGoalAnalysis {
  const cleanedGoal = goal.replace(/\s+/g, ' ').trim();
  if (!cleanedGoal) {
    return {
      rawGoal: goal,
      cleanedGoal: '',
      subGoals: [],
      primaryDomain: 'career',
      domains: [],
      dimensions: [],
      metrics: [],
      timeframe: null,
      detectedSkills: [],
      summaryLine: '',
    };
  }

  const clauses = splitCompoundGoal(goal.trim());
  const overallMetrics = extractMetrics(cleanedGoal);
  const overallTimeframe = extractTimeframe(cleanedGoal);

  const subGoals: DigestedSubGoal[] = clauses.map((clause) => {
    const rule = detectDomainForClause(clause, profession);
    return {
      text: clause,
      domain: rule.domain,
      dimension: rule.dimension,
      metrics: extractMetrics(clause),
      timeframe: extractTimeframe(clause),
    };
  });

  const domains = [...new Set(subGoals.map((s) => s.domain))];
  const dimensions = [...new Set(subGoals.map((s) => s.dimension))];
  const primaryDomain = domains[0] || 'career';

  const detectedSkills: string[] = [];
  for (const domain of domains) {
    const rule = DOMAIN_RULES.find((r) => r.domain === domain);
    if (!rule) continue;
    const pool = lang === 'id' ? rule.skillsId : rule.skillsEn;
    for (const skill of pool) {
      if (!detectedSkills.includes(skill)) detectedSkills.push(skill);
    }
  }

  const domainLabels = domains.map((d) => getGoalDomainLabel(d, lang)).join(' + ');
  const summaryParts: string[] = [];
  if (lang === 'id') {
    summaryParts.push(
      subGoals.length > 1
        ? `Terdeteksi ${subGoals.length} fokus tujuan (${domainLabels})`
        : `Bidang impianmu · ${domainLabels}`
    );
    if (overallMetrics.length > 0) summaryParts.push(`target terukur: ${overallMetrics.slice(0, 2).join(', ')}`);
    if (overallTimeframe) summaryParts.push(`tenggat: ${overallTimeframe}`);
  } else {
    summaryParts.push(
      subGoals.length > 1
        ? `Detected ${subGoals.length} goal tracks (${domainLabels})`
        : `Primary focus understood under ${domainLabels}`
    );
    if (overallMetrics.length > 0) summaryParts.push(`targets: ${overallMetrics.slice(0, 2).join(', ')}`);
    if (overallTimeframe) summaryParts.push(`timeframe: ${overallTimeframe}`);
  }

  return {
    rawGoal: goal,
    cleanedGoal,
    subGoals,
    primaryDomain,
    domains,
    dimensions,
    metrics: overallMetrics,
    timeframe: overallTimeframe,
    detectedSkills: detectedSkills.slice(0, 5),
    summaryLine: summaryParts.join(' · '),
  };
}

interface DomainStageBlueprint {
  phaseId: string;
  phaseEn: string;
  titleId: (subj: string, metric: string, tf: string) => string;
  titleEn: (subj: string, metric: string, tf: string) => string;
  tipId: (subj: string, breakdown: DailyBreakdown, tf: string) => string;
  tipEn: (subj: string, breakdown: DailyBreakdown, tf: string) => string;
  skillId: string;
  skillEn: string;
  actionsId: (subj: string, metric: string, tf: string) => string[];
  actionsEn: (subj: string, metric: string, tf: string) => string[];
}

function getDomainBlueprints(domain: GoalDomain): DomainStageBlueprint[] {
  switch (domain) {
    case 'business':
      return [
        {
          phaseId: 'Tahap 1: Validasi & Hitungan Awal',
          phaseEn: 'Phase 1: Validation & Numbers',
          titleId: (s, m) => `Peta pasar, HPP & validasi ide untuk "${s}"${m ? ` (${m})` : ''}`,
          titleEn: (s, m) => `Map market, pricing & validate "${s}"${m ? ` (${m})` : ''}`,
          tipId: (_s, b) => `Pakai ${b.study} mnt/hari untuk validasi kebutuhan pembeli nyata sebelum keluar modal besar.`,
          tipEn: (_s, b) => `Use ${b.study}m/day to validate real buyer demand before spending big.`,
          skillId: 'Validasi Pasar & HPP',
          skillEn: 'Market Validation & Unit Economics',
          actionsId: (s, m) => [
            `Tulis profil 1 tipe pelanggan ideal dan masalah yang diselesaikan oleh "${s}" (15 mnt).`,
            `Hitung perkiraan modal awal, HPP, dan harga jual agar realistis${m ? ` menuju ${m}` : ''}.`,
            `Wawancarai 3 calon pelanggan atau teman dekat untuk cek minat & kisaran harga.`,
            `Susun daftar 1 produk/layanan paling sederhana yang bisa langsung dicoba minggu ini.`,
          ],
          actionsEn: (s, m) => [
            `Define 1 ideal customer profile and the core problem "${s}" solves (15 min).`,
            `Estimate startup cost, unit cost, and pricing${m ? ` toward ${m}` : ''}.`,
            `Talk to 3 potential customers to verify demand and price willingness.`,
            `Pick the smallest starter offer you can test this week.`,
          ],
        },
        {
          phaseId: 'Tahap 2: Produk & Fondasi Operasional',
          phaseEn: 'Phase 2: Offer & Operations Setup',
          titleId: (s) => `Siapkan prototipe penawaran & alur operasional "${s}"`,
          titleEn: (s) => `Prepare starter offer & operations workflow for "${s}"`,
          tipId: () => 'Fokus pada kualitas konsisten dan alur pemesanan yang mudah diikuti pelanggan.',
          tipEn: () => 'Focus on consistent quality and a frictionless ordering workflow.',
          skillId: 'Produksi & Operasional',
          skillEn: 'Product & Operations',
          actionsId: (s) => [
            `Buat versi sampel/prototipe pertama untuk "${s}" dan dokumentasikan foto/catatan kualitasnya.`,
            'Siapkan daftar supplier/alat utama dan SOP singkat dari pesanan sampai serah terima.',
            'Tulis pesan penawaran 3 kalimat (manfaat, harga, cara pesan) yang siap dibagikan.',
          ],
          actionsEn: (s) => [
            `Create the first working sample/prototype for "${s}" and document quality notes.`,
            'List key suppliers/tools and write a short order-to-delivery checklist.',
            'Draft a clear 3-sentence offer message (benefit, price, how to order).',
          ],
        },
        {
          phaseId: 'Tahap 3: Penjualan & Pelanggan Pertama',
          phaseEn: 'Phase 3: First Sales & Customers',
          titleId: (s) => `Dapatkan pelanggan & transaksi nyata pertama dari "${s}"`,
          titleEn: (s) => `Land first paying customers for "${s}"`,
          tipId: () => 'Transaksi pertama adalah bukti validasi terbaik; kumpulkan testimoni sejak awal.',
          tipEn: () => 'Your first real sales are the strongest validation; capture feedback immediately.',
          skillId: 'Penjualan & Pemasaran',
          skillEn: 'Sales & Marketing',
          actionsId: (s) => [
            `Hubungi 5–10 calon pembeli hangat dan tawarkan uji coba/pre-order "${s}".`,
            'Catat setiap pemasukan dan pengeluaran transaksi pertama dalam buku kas sederhana.',
            'Minta 1 masukan jujur dari setiap pembeli pertama untuk perbaikan produk.',
          ],
          actionsEn: (s) => [
            `Reach out to 5–10 warm prospects with a starter/pre-order offer for "${s}".`,
            'Record every revenue and expense line from initial orders in a simple ledger.',
            'Ask each early buyer for 1 honest improvement suggestion.',
          ],
        },
        {
          phaseId: 'Tahap 4: Evaluasi Margin & Repeat Order',
          phaseEn: 'Phase 4: Margin & Repeat Optimization',
          titleId: (_s, m) => `Evaluasi margin, tingkatkan repeat order${m ? ` menuju ${m}` : ''}`,
          titleEn: (_s, m) => `Review margins & boost repeat orders${m ? ` toward ${m}` : ''}`,
          tipId: () => 'Ukur saluran promosi yang paling banyak mendatangkan pembeli, hentikan yang boros.',
          tipEn: () => 'Double down on the channel bringing real buyers and trim what does not convert.',
          skillId: 'Optimasi Arus Kas & Retensi',
          skillEn: 'Cash-Flow & Retention Optimization',
          actionsId: (_s, m) => [
            `Bandingkan omzet & profit bersih mingguan saat ini terhadap target${m ? ` (${m})` : ''}.`,
            'Perbaiki 1 kendala terbesar dari keluhan/masukan pelanggan sebelumnya.',
            'Follow-up pelanggan lama dengan penawaran paket langganan atau referral.',
          ],
          actionsEn: (_s, m) => [
            `Compare current weekly revenue & net margin against your goal${m ? ` (${m})` : ''}.`,
            'Fix the single biggest friction point mentioned by early customers.',
            'Follow up with past buyers using a bundle or referral offer.',
          ],
        },
        {
          phaseId: 'Tahap 5: Skala & Sistem Berkelanjutan',
          phaseEn: 'Phase 5: Scale & Sustainable System',
          titleId: (s, m, tf) => `Stabilkan sistem & wujudkan "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''}`,
          titleEn: (s, m, tf) => `Stabilize systems & achieve "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''}`,
          tipId: (_s, b) => `Jaga stamina fisik (${b.fitness} mnt/hari) agar pertumbuhan usaha tidak memicu burnout.`,
          tipEn: (_s, b) => `Protect physical stamina (${b.fitness}m/day) so business growth stays burnout-free.`,
          skillId: 'Skalabilitas Bisnis',
          skillEn: 'Business Scaling',
          actionsId: (s, m) => [
            `Tetapkan target mingguan yang terukur untuk menjaga "${s}"${m ? ` di level ${m}` : ''}.`,
            'Dokumentasikan SOP harian agar tugas berulang bisa didelegasikan atau diotomasi.',
            'Jadwalkan evaluasi arus kas & strategi bulanan secara rutin.',
          ],
          actionsEn: (s, m) => [
            `Set a weekly scorecard to sustain "${s}"${m ? ` at ${m}` : ''}.`,
            'Document repeatable SOPs so routine tasks can be delegated or automated.',
            'Schedule a recurring monthly cash-flow and growth review.',
          ],
        },
      ];

    case 'health':
      return [
        {
          phaseId: 'Tahap 1: Baseline Tubuh & Ritme Awal',
          phaseEn: 'Phase 1: Body Baseline & Starting Rhythm',
          titleId: (s, m) => `Ukur kondisi awal & susun jadwal realistis untuk "${s}"${m ? ` (${m})` : ''}`,
          titleEn: (s, m) => `Measure baseline & set a realistic plan for "${s}"${m ? ` (${m})` : ''}`,
          tipId: (_s, b) => `Mulai dari intensitas aman (${b.fitness} mnt/hari) supaya sendi dan energi beradaptasi mulus.`,
          tipEn: (_s, b) => `Start at a safe pace (${b.fitness}m/day) so joints and energy adapt steadily.`,
          skillId: 'Baseline & Perencanaan Fisik',
          skillEn: 'Physical Baseline & Planning',
          actionsId: (s, m) => [
            `Catat angka awal saat ini (berat/durasi/jarak) sebagai titik ukur "${s}"${m ? ` menuju ${m}` : ''}.`,
            'Pilih 3 hari latihan tetap per minggu dan pasang pengingat di HP/smartwatch.',
            'Siapkan perlengkapan latihan dan target jam tidur minimal 7 jam malam ini.',
          ],
          actionsEn: (s, m) => [
            `Record your starting baseline (weight/pace/distance) for "${s}"${m ? ` toward ${m}` : ''}.`,
            'Pick 3 fixed workout days per week and enable phone/smartwatch reminders.',
            'Prep workout gear and set a 7+ hour sleep window tonight.',
          ],
        },
        {
          phaseId: 'Tahap 2: Fondasi Kebiasaan Gerak & Nutrisi',
          phaseEn: 'Phase 2: Movement & Nutrition Habits',
          titleId: (s) => `Bangun rutinitas gerak, asupan & hidrasi pendukung "${s}"`,
          titleEn: (s) => `Build steady movement, nutrition & hydration habits for "${s}"`,
          tipId: () => 'Konsistensi nutrisi harian dan cukup tidur menyumbang hasil paling besar dalam transformasi fisik.',
          tipEn: () => 'Daily nutrition and quality sleep drive the majority of physical progress.',
          skillId: 'Nutrisi & Kebiasaan Latihan',
          skillEn: 'Nutrition & Training Habits',
          actionsId: () => [
            'Selesaikan 1 sesi latihan dasar 15–25 menit di tab Gym dengan teknik terkontrol.',
            'Catat pola makan hari ini dan pastikan setiap porsi memuat sumber protein & sayur.',
            'Siapkan botol minum agar asupan air terpenuhi sepanjang hari.',
          ],
          actionsEn: () => [
            'Complete one 15–25 minute baseline session in the Gym tab with controlled form.',
            'Log today’s meals and include a protein + vegetable source at main meals.',
            'Keep a water bottle nearby to maintain steady hydration.',
          ],
        },
        {
          phaseId: 'Tahap 3: Progresi Terukur & Pemulihan',
          phaseEn: 'Phase 3: Measured Progression & Recovery',
          titleId: (s, m) => `Tingkatkan kapasitas latihan bertahap untuk "${s}"${m ? ` (${m})` : ''}`,
          titleEn: (s, m) => `Increase training capacity progressively for "${s}"${m ? ` (${m})` : ''}`,
          tipId: () => 'Naikkan durasi, jarak, atau repetisi 5–10% per minggu sambil memantau kelelahan/nyeri.',
          tipEn: () => 'Increase duration, distance, or reps by 5–10% per week while monitoring soreness.',
          skillId: 'Progresi Latihan & Pemulihan',
          skillEn: 'Progressive Overload & Recovery',
          actionsId: (s) => [
            `Tambah 5 menit durasi atau 1 set ekstra pada sesi latihan pendukung "${s}".`,
            'Lakukan peregangan/mobilitas 10 menit setelah latihan untuk mempercepat pemulihan.',
            'Cek log tidur & energi mingguan; ambil 1 hari istirahat aktif jika tubuh terasa berat.',
          ],
          actionsEn: (s) => [
            `Add 5 minutes of duration or 1 extra set to your session supporting "${s}".`,
            'Do 10 minutes of mobility/stretching post-workout to accelerate recovery.',
            'Review weekly sleep & energy logs; take an active recovery day if fatigued.',
          ],
        },
        {
          phaseId: 'Tahap 4: Evaluasi Progres & Penyesuaian',
          phaseEn: 'Phase 4: Progress Check & Calibration',
          titleId: (_s, m) => `Evaluasi hasil bulanan & perbaiki hambatan${m ? ` menuju ${m}` : ''}`,
          titleEn: (_s, m) => `Review monthly metrics & adjust obstacles${m ? ` toward ${m}` : ''}`,
          tipId: () => 'Bandingkan data minggu ke-1 dengan hari ini untuk melihat kemajuan nyata tanpa menebak.',
          tipEn: () => 'Compare week-1 metrics with today so progress stays objective.',
          skillId: 'Evaluasi Kebugaran',
          skillEn: 'Fitness Tracking & Calibration',
          actionsId: () => [
            'Ukur ulang indikator fisik (berat, lingkar, waktu tempuh, atau stamina) dan bandingkan dengan baseline.',
            'Identifikasi 1 pemicu yang paling sering membuat latihan/makan terlewat dan buat solusi praktisnya.',
            'Gabung atau check-in bersama grup komitmen fisik agar motivasi tetap terjaga.',
          ],
          actionsEn: () => [
            'Re-measure key indicators (weight, endurance, or strength) and compare with baseline.',
            'Identify the #1 trigger causing missed workouts or meals and design a simple fix.',
            'Check in with a fitness accountability circle to stay consistent.',
          ],
        },
        {
          phaseId: 'Tahap 5: Target Fisik Tercapai & Gaya Hidup',
          phaseEn: 'Phase 5: Physical Milestone & Lifestyle',
          titleId: (s, m, tf) => `Wujudkan "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''} & jaga gaya hidup sehat`,
          titleEn: (s, m, tf) => `Reach "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''} & sustain healthy habits`,
          tipId: () => 'Setelah target tercapai, ubah jadwal latihan menjadi ritme perawatan permanen.',
          tipEn: () => 'Once reached, convert your routine into an effortless maintenance rhythm.',
          skillId: 'Gaya Hidup Bugar Permanen',
          skillEn: 'Sustainable Fitness Lifestyle',
          actionsId: (s) => [
            `Lakukan tes/pencapaian puncak untuk membuktikan "${s}" tercapai.`,
            'Susun jadwal perawatan mingguan 2–3x latihan agar hasil tetap bertahan jangka panjang.',
            'Rayakan pencapaianmu secara sehat dan bagikan pengalamanmu untuk menginspirasi orang lain.',
          ],
          actionsEn: (s) => [
            `Complete your milestone check or event to verify "${s}".`,
            'Lock in a sustainable 2–3x/week maintenance schedule.',
            'Celebrate your milestone in a healthy way and share your journey.',
          ],
        },
      ];

    case 'financial':
      return [
        {
          phaseId: 'Tahap 1: Audit Arus Kas & Kondisi Awal',
          phaseEn: 'Phase 1: Cash-Flow Audit & Baseline',
          titleId: (s, m) => `Petakan pemasukan, pengeluaran & target "${s}"${m ? ` (${m})` : ''}`,
          titleEn: (s, m) => `Audit income, spending & map "${s}"${m ? ` (${m})` : ''}`,
          tipId: () => 'Kejelasan angka menghilangkan kecemasan finansial; mulai dari catatan 30 hari terakhir.',
          tipEn: () => 'Clear numbers reduce financial stress; start by reviewing the last 30 days.',
          skillId: 'Audit Arus Kas',
          skillEn: 'Cash-Flow Auditing',
          actionsId: (s, m) => [
            `Catat seluruh pemasukan tetap, pengeluaran rutin, dan posisi tabungan/utang saat ini.`,
            `Bagi target "${s}"${m ? ` (${m})` : ''} menjadi angka bulanan dan mingguan yang jelas.`,
            'Temukan 2 pos pengeluaran bocor yang bisa langsung dihemat minggu ini.',
          ],
          actionsEn: (s, m) => [
            'List fixed income, recurring expenses, and current savings/debt balances.',
            `Break "${s}"${m ? ` (${m})` : ''} down into clear monthly and weekly numbers.`,
            'Spot 2 spending leaks you can immediately trim this week.',
          ],
        },
        {
          phaseId: 'Tahap 2: Sistem Pos & Otomatisasi',
          phaseEn: 'Phase 2: Buckets & Automation',
          titleId: (s) => `Pisahkan rekening/pos khusus & jalankan disiplin "${s}"`,
          titleEn: (s) => `Set up dedicated buckets & automated discipline for "${s}"`,
          tipId: () => 'Sisihkan di awal saat menerima penghasilan, bukan dari sisa akhir bulan.',
          tipEn: () => 'Pay your goal first when income arrives rather than saving leftovers.',
          skillId: 'Manajemen Anggaran',
          skillEn: 'Budgeting Systems',
          actionsId: (s) => [
            `Buat pos atau rekening terpisah khusus untuk "${s}" agar tidak tercampur belanja harian.`,
            'Aktifkan transfer otomatis atau pengingat tanggal gajian untuk menyisihkan nominal target.',
            'Terapkan aturan jeda 48 jam sebelum melakukan pembelian non-kebutuhan.',
          ],
          actionsEn: (s) => [
            `Create a dedicated bucket or account for "${s}" separate from daily spending.`,
            'Set up an automated transfer or payday reminder for your target allocation.',
            'Use a 48-hour pause rule before discretionary purchases.',
          ],
        },
        {
          phaseId: 'Tahap 3: Tambah Nilai & Surplus',
          phaseEn: 'Phase 3: Grow Income & Surplus',
          titleId: (s) => `Perbesar surplus bulanan untuk mempercepat "${s}"`,
          titleEn: (s) => `Grow monthly surplus to accelerate "${s}"`,
          tipId: () => 'Menghemat ada batasnya, menambah nilai/skill membuka potensi surplus jauh lebih cepat.',
          tipEn: () => 'Cutting costs has a floor; increasing value and skills accelerates surplus.',
          skillId: 'Optimalisasi Penghasilan',
          skillEn: 'Income Optimization',
          actionsId: () => [
            'Identifikasi 1 proyek tambahan, peningkatan kinerja, atau aset menganggur yang bisa menambah pemasukan.',
            'Alokasikan minimal 50% dari pemasukan tambahan langsung ke target finansialmu.',
            'Lakukan pengecekan arus kas 15 menit di akhir minggu.',
          ],
          actionsEn: () => [
            'Identify 1 extra project, skill upgrade, or idle resource to boost income.',
            'Direct at least 50% of windfalls or extra earnings straight to your goal.',
            'Run a 15-minute weekly cash-flow check-in.',
          ],
        },
        {
          phaseId: 'Tahap 4: Evaluasi & Proteksi Risiko',
          phaseEn: 'Phase 4: Review & Risk Protection',
          titleId: (_s, m) => `Tinjau progres bulanan & jaga konsistensi${m ? ` menuju ${m}` : ''}`,
          titleEn: (_s, m) => `Review monthly progress & protect momentum${m ? ` toward ${m}` : ''}`,
          tipId: () => 'Cek deviasi anggaran tiap bulan dan sesuaikan strategi sebelum tertinggal jauh.',
          tipEn: () => 'Check budget variance monthly and recalibrate before drifting off track.',
          skillId: 'Perencanaan Keuangan',
          skillEn: 'Financial Planning',
          actionsId: () => [
            'Bandingkan saldo aktual bulan ini dengan rencana target.',
            'Evaluasi langganan atau biaya berkala yang tidak lagi memberi manfaat.',
            'Pastikan dana darurat dasar tetap aman dari pengeluaran mendadak.',
          ],
          actionsEn: () => [
            'Compare actual monthly balance against your target curve.',
            'Cancel any recurring subscriptions no longer bringing value.',
            'Verify your core emergency buffer stays protected.',
          ],
        },
        {
          phaseId: 'Tahap 5: Target Finansial Tercapai',
          phaseEn: 'Phase 5: Financial Milestone Achieved',
          titleId: (s, m, tf) => `Capai "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''} & bangun kemandirian`,
          titleEn: (s, m, tf) => `Achieve "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''} & build resilience`,
          tipId: () => 'Pertahankan ritme pengelolaan bijak dan tetapkan target tahap berikutnya.',
          tipEn: () => 'Maintain wise stewardship and map your next financial milestone.',
          skillId: 'Kemandirian Finansial',
          skillEn: 'Financial Stewardship',
          actionsId: (s) => [
            `Verifikasi pencapaian akhir "${s}" dan catat pelajaran terbaik dari prosesmu.`,
            'Tentukan alokasi lanjutan (investasi aman, pengembangan skill, atau kemurahan hati).',
            'Pertahankan ritual audit keuangan 15 menit setiap bulan.',
          ],
          actionsEn: (s) => [
            `Verify final completion of "${s}" and note your key lessons learned.`,
            'Set your next allocation step (long-term investing, learning, or giving).',
            'Keep a 15-minute monthly financial review ritual.',
          ],
        },
      ];

    case 'study':
      return [
        {
          phaseId: 'Tahap 1: Peta Materi & Target Belajar',
          phaseEn: 'Phase 1: Curriculum Map & Study Target',
          titleId: (s, m) => `Susun silabus ringkas & jadwal belajar untuk "${s}"${m ? ` (${m})` : ''}`,
          titleEn: (s, m) => `Build a focused study roadmap for "${s}"${m ? ` (${m})` : ''}`,
          tipId: (_s, b) => `Gunakan ${b.study} mnt/hari untuk sesi belajar aktif tanpa multitasking.`,
          tipEn: (_s, b) => `Use ${b.study}m/day for focused active recall without multitasking.`,
          skillId: 'Perencanaan Belajar',
          skillEn: 'Study Architecture',
          actionsId: (s, m) => [
            `Pecah materi "${s}" menjadi 5–7 topik inti dari yang paling dasar hingga lanjutan.`,
            `Pilih 1 sumber belajar utama agar tidak kebingungan oleh terlalu banyak referensi.`,
            `Lakukan tes diagnostik atau baca cepat 15 menit untuk tahu posisi awalmu${m ? ` menuju ${m}` : ''}.`,
          ],
          actionsEn: (s, m) => [
            `Break "${s}" into 5–7 core modules from fundamentals to advanced.`,
            'Pick 1 primary course/book to avoid resource overload.',
            `Run a 15-minute baseline check to see where you stand${m ? ` toward ${m}` : ''}.`,
          ],
        },
        {
          phaseId: 'Tahap 2: Fondasi & Latihan Aktif',
          phaseEn: 'Phase 2: Fundamentals & Active Practice',
          titleId: (s) => `Kuasai konsep inti "${s}" lewat catatan & praktik langsung`,
          titleEn: (s) => `Master core concepts of "${s}" through active practice`,
          tipId: () => 'Menulis ulang dengan bahasa sendiri dan langsung latihan jauh lebih efektif daripada sekadar membaca.',
          tipEn: () => 'Explaining concepts in your own words and practicing beats passive reading.',
          skillId: 'Praktik Terarah',
          skillEn: 'Deliberate Practice',
          actionsId: (s) => [
            `Pelajari 1 sub-topik "${s}" selama 25 menit lalu tulis ringkasan 5 poin tanpa melihat materi.`,
            'Kerjakan 1 latihan praktik / soal / contoh nyata dari topik hari ini.',
            'Catat bagian yang masih membingungkan untuk diulang besok.',
          ],
          actionsEn: (s) => [
            `Study 1 sub-topic of "${s}" for 25 min, then write a 5-point summary from memory.`,
            'Complete 1 hands-on drill, problem set, or live example.',
            'Log any unclear concepts to review tomorrow.',
          ],
        },
        {
          phaseId: 'Tahap 3: Proyek / Uji Coba Nyata',
          phaseEn: 'Phase 3: Applied Project & Mock Test',
          titleId: (s) => `Terapkan "${s}" dalam proyek mini atau simulasi nyata`,
          titleEn: (s) => `Apply "${s}" in a real mini-project or simulation`,
          tipId: () => 'Ubah pengetahuan menjadi bukti nyata yang bisa ditunjukkan atau diuji.',
          tipEn: () => 'Turn study into tangible proof you can demonstrate or test.',
          skillId: 'Aplikasi Nyata',
          skillEn: 'Real-World Application',
          actionsId: (s) => [
            `Buat 1 hasil nyata / latihan simulasi penuh untuk "${s}" dengan batas waktu jelas.`,
            'Minta umpan balik dari mentor, teman belajar, atau bandingkan dengan standar terbaik.',
            'Simpan hasilnya sebagai bagian dari portofolio belajarmu.',
          ],
          actionsEn: (s) => [
            `Complete 1 timed full mock test or real mini-project for "${s}".`,
            'Get feedback from a mentor, peer, or reference rubric.',
            'Archive your output as proof of progress.',
          ],
        },
        {
          phaseId: 'Tahap 4: Perbaikan Titik Lemah',
          phaseEn: 'Phase 4: Closing Weak Spots',
          titleId: (_s, m) => `Evaluasi kesalahan & perkuat area terlemah${m ? ` menuju ${m}` : ''}`,
          titleEn: (_s, m) => `Audit mistakes & close weak gaps${m ? ` toward ${m}` : ''}`,
          tipId: () => '80% kenaikan skor/kompetensi datang dari memperbaiki 20% kesalahan yang paling sering berulang.',
          tipEn: () => 'Most mastery gains come from fixing your most frequent recurring mistakes.',
          skillId: 'Evaluasi & Retensi',
          skillEn: 'Review & Retention',
          actionsId: () => [
            'Kumpulkan 3 kesalahan paling sering dari latihan sebelumnya dan latih ulang khusus bagian itu.',
            'Ajarkan atau jelaskan 1 konsep sulit secara lisan selama 5 menit untuk menguji pemahaman.',
            'Ulangi simulasi untuk memastikan skor/kecepatan meningkat.',
          ],
          actionsEn: () => [
            'List your top 3 recurring mistakes and drill those exact areas.',
            'Explain 1 difficult concept out loud in 5 minutes to test clarity.',
            'Re-run a timed check to confirm measurable improvement.',
          ],
        },
        {
          phaseId: 'Tahap 5: Pembuktian & Penguasaan',
          phaseEn: 'Phase 5: Mastery & Milestone Proof',
          titleId: (s, m, tf) => `Selesaikan & buktikan penguasaan "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''}`,
          titleEn: (s, m, tf) => `Complete & prove mastery of "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''}`,
          tipId: () => 'Jadikan hasil akhir sebagai batu loncatan untuk karya atau karier berikutnya.',
          tipEn: () => 'Turn your milestone into leverage for your next career or creative leap.',
          skillId: 'Penguasaan Kompetensi',
          skillEn: 'Verified Mastery',
          actionsId: (s) => [
            `Selesaikan ujian, sertifikasi, sidang, atau deliverable akhir untuk "${s}".`,
            'Dokumentasikan bukti pencapaian dan ringkasan pelajaran utama.',
            'Tentukan cara memakai skill ini di proyek nyata bulan depan.',
          ],
          actionsEn: (s) => [
            `Complete the final exam, defense, certification, or capstone for "${s}".`,
            'Document your proof and core takeaways.',
            'Decide how to deploy this skill in real work next month.',
          ],
        },
      ];

    case 'creative':
      return [
        {
          phaseId: 'Tahap 1: Konsep & Kerangka Karya',
          phaseEn: 'Phase 1: Concept & Creative Outline',
          titleId: (s, m) => `Rumuskan tema, audiens & kerangka utama "${s}"${m ? ` (${m})` : ''}`,
          titleEn: (s, m) => `Define theme, audience & core outline for "${s}"${m ? ` (${m})` : ''}`,
          tipId: () => 'Kejelasan audiens dan kerangka awal membuat proses berkarya jauh lebih ringan.',
          tipEn: () => 'A crisp audience and outline eliminate blank-page friction.',
          skillId: 'Konsep & Perancangan Karya',
          skillEn: 'Concept & Outline Design',
          actionsId: (s) => [
            `Tulis premis 2 kalimat dan siapa audiens utama yang akan terbantu oleh "${s}".`,
            'Susun kerangka besar (daftar bab, 5 ide episode/video, atau daftar fitur MVP).',
            'Kumpulkan 3 karya referensi terbaik dan catat 1 hal yang ingin kamu pelajari dari masing-masing.',
          ],
          actionsEn: (s) => [
            `Write a 2-sentence premise and define who benefits most from "${s}".`,
            'Draft a high-level outline (chapters, 5 content ideas, or MVP feature list).',
            'Gather 3 reference works and note 1 craft element to emulate from each.',
          ],
        },
        {
          phaseId: 'Tahap 2: Ritme Produksi Harian',
          phaseEn: 'Phase 2: Consistent Creation Rhythm',
          titleId: (s) => `Bangun kebiasaan produksi rutin tanpa perfeksionisme untuk "${s}"`,
          titleEn: (s) => `Build a steady shipping rhythm without perfectionism for "${s}"`,
          tipId: () => 'Draf pertama tidak harus sempurna—yang terpenting selesai ditulis/dibuat lebih dulu.',
          tipEn: () => 'First drafts only need to exist—editing comes after finishing.',
          skillId: 'Produksi Kreatif Rutin',
          skillEn: 'Consistent Creation',
          actionsId: (s) => [
            `Kerjakan 1 blok produksi fokus 25 menit untuk bagian pertama "${s}".`,
            'Siapkan template kerja agar setiap sesi bisa langsung mulai dalam 2 menit.',
            'Tentukan jadwal publikasi/target output mingguan yang realistis.',
          ],
          actionsEn: (s) => [
            `Complete one focused 25-minute creation block on part one of "${s}".`,
            'Prepare a reusable template so every session starts in under 2 minutes.',
            'Lock in a realistic weekly output cadence.',
          ],
        },
        {
          phaseId: 'Tahap 3: Rilis Versi Pertama',
          phaseEn: 'Phase 3: First Public Release',
          titleId: (s) => `Rilis karya/versi pertama "${s}" ke audiens nyata`,
          titleEn: (s) => `Ship the first public version of "${s}"`,
          tipId: () => 'Karya yang terbit menghasilkan umpan balik nyata; karya yang disimpan selamanya tidak.',
          tipEn: () => 'Published work generates real insight; unpublished drafts stay theoretical.',
          skillId: 'Publikasi & Distribusi',
          skillEn: 'Publishing & Distribution',
          actionsId: (s) => [
            `Selesaikan proses editing akhir dan terbitkan versi pertama "${s}".`,
            'Bagikan ke minimal 5 orang atau komunitas relevan untuk mendapat tanggapan awal.',
            'Catat respons, pertanyaan, atau bagian yang paling disukai audiens.',
          ],
          actionsEn: (s) => [
            `Finish final edits and publish version one of "${s}".`,
            'Share with at least 5 people or a relevant community for initial feedback.',
            'Log what resonated most and what questions came up.',
          ],
        },
        {
          phaseId: 'Tahap 4: Iterasi Kualitas & Pertumbuhan',
          phaseEn: 'Phase 4: Quality & Audience Growth',
          titleId: (_s, m) => `Tingkatkan kualitas karya & jangkauan${m ? ` menuju ${m}` : ''}`,
          titleEn: (_s, m) => `Level up craft & reach${m ? ` toward ${m}` : ''}`,
          tipId: () => 'Perbaiki 1 elemen kualitas di setiap edisi baru (hook, struktur, visual, atau storytelling).',
          tipEn: () => 'Improve 1 craft dimension on every new release (hook, pacing, visuals, or clarity).',
          skillId: 'Iterasi & Pengembangan Audiens',
          skillEn: 'Craft & Audience Iteration',
          actionsId: () => [
            'Analisis karya dengan respons terbaik dan ulangi pola yang berhasil.',
            'Perbaiki 1 kelemahan teknis terbesar berdasarkan umpan balik audiens.',
            'Bangun kolaborasi dengan 1 kreator/komunitas lain yang sefrekuensi.',
          ],
          actionsEn: () => [
            'Analyze your best-performing piece and double down on what worked.',
            'Upgrade 1 technical bottleneck flagged by audience feedback.',
            'Reach out to 1 peer creator or community for collaboration.',
          ],
        },
        {
          phaseId: 'Tahap 5: Portofolio Karya & Pencapaian',
          phaseEn: 'Phase 5: Body of Work & Milestone',
          titleId: (s, m, tf) => `Rampungkan & rayakan pencapaian "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''}`,
          titleEn: (s, m, tf) => `Complete & celebrate "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''}`,
          tipId: () => 'Kumpulkan seluruh karya ke dalam portofolio rapi yang membuka peluang baru.',
          tipEn: () => 'Curate your completed work into a showcase that unlocks new opportunities.',
          skillId: 'Karya & Portofolio',
          skillEn: 'Creative Portfolio',
          actionsId: (s) => [
            `Selesaikan milestone utama "${s}" dan arsipkan hasilnya secara rapi.`,
            'Refleksikan proses berkarya yang paling membuatmu bertumbuh.',
            'Rencanakan seri lanjutan atau monetisasi sehat dari karyamu.',
          ],
          actionsEn: (s) => [
            `Deliver the final milestone for "${s}" and archive it cleanly.`,
            'Reflect on the creative habits that worked best.',
            'Plan your next series or sustainable value path.',
          ],
        },
      ];

    case 'wellbeing':
    case 'relational':
      return [
        {
          phaseId: 'Tahap 1: Kesadaran Diri & Pemicu',
          phaseEn: 'Phase 1: Awareness & Triggers',
          titleId: (s) => `Kenali pola saat ini & kebutuhan inti di balik "${s}"`,
          titleEn: (s) => `Map current patterns & core needs behind "${s}"`,
          tipId: () => 'Mulai dengan kejujuran lembut tanpa menyalahkan diri sendiri.',
          tipEn: () => 'Begin with gentle honesty rather than self-criticism.',
          skillId: domain === 'relational' ? 'Kesadaran Relasi' : 'Kesadaran Diri & Emosi',
          skillEn: domain === 'relational' ? 'Relational Awareness' : 'Self & Emotional Awareness',
          actionsId: (s) => [
            `Lakukan refleksi pengenalan 7 dimensi atau refleksi tematik terkait "${s}" (10 mnt).`,
            'Catat 2 pemicu utama yang paling sering menguras ketenangan atau relasimu.',
            'Tentukan 1 perubahan kecil yang paling membawa kelegaan minggu ini.',
          ],
          actionsEn: (s) => [
            `Complete a 7-dimension or thematic reflection related to "${s}" (10 min).`,
            'Note the top 2 triggers that drain your peace or connection.',
            'Pick 1 gentle adjustment that brings the most relief this week.',
          ],
        },
        {
          phaseId: 'Tahap 2: Ritual Jeda & Batas Sehat',
          phaseEn: 'Phase 2: Daily Rhythm & Boundaries',
          titleId: (s) => `Bangun ritual harian & batas sehat untuk menjaga "${s}"`,
          titleEn: (s) => `Build a daily rhythm & healthy boundaries for "${s}"`,
          tipId: () => 'Ritual 10–15 menit yang konsisten jauh lebih memulihkan dibanding resolusi besar sesaat.',
          tipEn: () => 'A steady 10–15 minute daily ritual heals far more than sporadic grand gestures.',
          skillId: domain === 'relational' ? 'Kehadiran & Komunikasi' : 'Regulasi & Ritual Harian',
          skillEn: domain === 'relational' ? 'Presence & Communication' : 'Regulation & Daily Rhythm',
          actionsId: (s) => [
            `Pasang pengingat harian 10 menit khusus untuk ritual pendukung "${s}".`,
            'Gunakan audio Napas Tenang 4-4-6 atau jurnal suara saat hari terasa penuh.',
            domain === 'relational'
              ? 'Luangkan 15 menit percakapan hangat tanpa ponsel bersama orang terdekat hari ini.'
              : 'Tetapkan jam berhenti notifikasi kerja/layar setiap malam.',
          ],
          actionsEn: (s) => [
            `Set a daily 10-minute reminder dedicated to "${s}".`,
            'Use the 4-4-6 Breathing audio or voice journal when the day feels heavy.',
            domain === 'relational'
              ? 'Spend 15 phone-free minutes in warm conversation with someone close today.'
              : 'Set a firm evening cutoff for work notifications and screens.',
          ],
        },
        {
          phaseId: 'Tahap 3: Praktik Nyata di Momen Kunci',
          phaseEn: 'Phase 3: Practice in Key Moments',
          titleId: (s) => `Latih respons baru yang lebih tenang & membangun untuk "${s}"`,
          titleEn: (s) => `Practice calmer, constructive responses for "${s}"`,
          tipId: () => 'Keberhasilan diukur dari jeda yang kamu ambil saat emosi/kesibukan datang.',
          tipEn: () => 'Progress shows up in the pause you take when stress or friction hits.',
          skillId: domain === 'relational' ? 'Empati & Rekonsiliasi' : 'Ketangguhan Batin',
          skillEn: domain === 'relational' ? 'Empathy & Repair' : 'Inner Resilience',
          actionsId: () => [
            'Catat di jurnal malam 1 momen hari ini di mana kamu berhasil merespons lebih tenang.',
            domain === 'relational'
              ? 'Sampaikan 1 apresiasi spesifik dan tulus kepada pasangan, keluarga, atau rekan.'
              : 'Berhenti sejenak 3 menit di tengah hari untuk syukur, doa, dan cek energi tubuh.',
            'Bagikan komitmen mingguanmu di grup komunitas agar saling menguatkan.',
          ],
          actionsEn: () => [
            'Note in your evening journal 1 moment today where you responded more calmly.',
            domain === 'relational'
              ? 'Speak 1 specific, sincere appreciation to your partner, family, or friend.'
              : 'Take a 3-minute midday pause for gratitude, prayer, and an energy check.',
            'Share your weekly commitment inside a supportive community circle.',
          ],
        },
        {
          phaseId: 'Tahap 4: Evaluasi Keseimbangan 7 Dimensi',
          phaseEn: 'Phase 4: 7D Balance Review',
          titleId: (s) => `Evaluasi dampak perubahan terhadap "${s}" & seluruh dimensi`,
          titleEn: (s) => `Review how your new habits impact "${s}" across all dimensions`,
          tipId: () => 'Bandingkan skor 7 dimensi bulan ini dengan awal perjalananmu.',
          tipEn: () => 'Compare this month’s 7-dimension scores with where you started.',
          skillId: 'Refleksi Mendalam',
          skillEn: 'Deep Reflection',
          actionsId: () => [
            'Ulangi cek skor 7 dimensi dan lihat dimensi mana yang paling membaik.',
            'Sesuaikan batas jadwal atau kebiasaan yang masih terasa terlalu berat.',
            'Catat siapa orang atau komunitas yang paling mendukung pertumbuhanmu.',
          ],
          actionsEn: () => [
            'Re-score your 7 dimensions and observe which areas improved most.',
            'Adjust any boundary or habit that still feels overly rigid.',
            'Thank the person or community that supported your growth most.',
          ],
        },
        {
          phaseId: 'Tahap 5: Ritme Hidup Utuh & Berkelanjutan',
          phaseEn: 'Phase 5: Whole-Life Sustainability',
          titleId: (s, _m, tf) => `Hidupi "${s}" secara stabil${tf ? ` · ${tf}` : ''} dan bagikan dampak baik`,
          titleEn: (s, _m, tf) => `Live out "${s}" steadily${tf ? ` · ${tf}` : ''} and pass on encouragement`,
          tipId: () => 'Pertumbuhan batin dan relasi adalah perjalanan panjang yang dirawat dengan syukur.',
          tipEn: () => 'Inner and relational growth is a steady rhythm sustained by gratitude.',
          skillId: 'Keutuhan & Dampak Hidup',
          skillEn: 'Whole-Person Thriving',
          actionsId: (s) => [
            `Tulis surat refleksi singkat tentang perubahan nyata yang kamu rasakan dari "${s}".`,
            'Pertahankan 1 ritual harian non-negosiasi yang paling menjaga ketenanganmu.',
            'Dukung atau dengarkan 1 orang di komunitas yang sedang berjuang di fase awal.',
          ],
          actionsEn: (s) => [
            `Write a short reflection on the real shift you experienced through "${s}".`,
            'Protect the 1 daily non-negotiable ritual that keeps you grounded.',
            'Encourage or listen to 1 person in your community who is just starting out.',
          ],
        },
      ];

    case 'career':
    default:
      return [
        {
          phaseId: 'Tahap 1: Pemetaan Gap & Target Karier',
          phaseEn: 'Phase 1: Gap Analysis & Career Plan',
          titleId: (s, m) => `Petakan kriteria, gap skill & rencana untuk "${s}"${m ? ` (${m})` : ''}`,
          titleEn: (s, m) => `Map role criteria, skill gaps & plan for "${s}"${m ? ` (${m})` : ''}`,
          tipId: (_s, b) => `Gunakan ${b.study} mnt/hari belajar standar peran target dan ${b.work} mnt/hari eksekusi berdampak.`,
          tipEn: (_s, b) => `Spend ${b.study}m/day studying target-role standards and ${b.work}m/day on high-impact execution.`,
          skillId: 'Strategi & Peta Karier',
          skillEn: 'Career Strategy',
          actionsId: (s) => [
            `Tulis 3 kompetensi utama yang dibutuhkan untuk mencapai "${s}" dan tandai mana yang paling perlu ditingkatkan.`,
            'Tinjau pencapaian kerjamu 6 bulan terakhir dan pilih 2 hasil paling terukur.',
            'Jadwalkan 1 obrolan singkat dengan atasan, senior, atau mentor untuk menyelaraskan ekspektasi.',
          ],
          actionsEn: (s) => [
            `List the top 3 competencies required for "${s}" and highlight your biggest gap.`,
            'Audit your last 6 months of work and select 2 measurable wins.',
            'Book 1 brief chat with your manager, peer, or mentor to align expectations.',
          ],
        },
        {
          phaseId: 'Tahap 2: Penguatan Skill Inti',
          phaseEn: 'Phase 2: Core Skill Mastery',
          titleId: (s) => `Latih keterampilan utama & alur kerja kunci menuju "${s}"`,
          titleEn: (s) => `Build the core skills & workflows required for "${s}"`,
          tipId: () => 'Praktik langsung pada masalah nyata di pekerjaan mempercepat penguasaan 2x lipat.',
          tipEn: () => 'Applying new skills to live work problems doubles retention.',
          skillId: 'Kompetensi Inti Karier',
          skillEn: 'Core Role Mastery',
          actionsId: (s) => [
            `Latih 1 skill prioritas pendukung "${s}" selama 25 menit dan langsung pakai di tugas minggu ini.`,
            'Rapikan template kerja, catatan rapat, atau sistem prioritas harianmu.',
            'Catat 1 hambatan kerja yang paling sering berulang dan siapkan solusi konkretnya.',
          ],
          actionsEn: (s) => [
            `Practice 1 high-leverage skill for "${s}" for 25 min and apply it to this week’s work.`,
            'Tighten your daily workflow, meeting notes, or priority tracker.',
            'Identify 1 recurring workplace bottleneck and draft a concrete fix.',
          ],
        },
        {
          phaseId: 'Tahap 3: Proyek Berdampak & Portofolio',
          phaseEn: 'Phase 3: High-Impact Output & Portfolio',
          titleId: (s) => `Hasilkan 1 karya / proyek nyata yang membuktikan kesiapan "${s}"`,
          titleEn: (s) => `Deliver 1 visible project proving readiness for "${s}"`,
          tipId: () => 'Keputusan promosi atau rekrutmen selalu bertumpu pada bukti dampak nyata.',
          tipEn: () => 'Promotions and offers rely on clear, visible evidence of impact.',
          skillId: 'Eksekusi & Portofolio',
          skillEn: 'Impact & Portfolio',
          actionsId: (s) => [
            `Pilih 1 inisiatif nyata yang mendukung "${s}" dan tulis kriteria selesainya.`,
            'Selesaikan versi pertama proyek/studi kasus dan dokumentasikan angka dampaknya.',
            'Perbarui CV, LinkedIn, atau dokumen pencapaian kerja dengan bukti terbaru.',
          ],
          actionsEn: (s) => [
            `Pick 1 visible initiative supporting "${s}" and write its definition of done.`,
            'Deliver version one of the project/case study and capture measurable outcomes.',
            'Update your resume, LinkedIn, or brag document with concrete proof.',
          ],
        },
        {
          phaseId: 'Tahap 4: Visibilitas, Umpan Balik & Negosiasi',
          phaseEn: 'Phase 4: Visibility, Feedback & Calibration',
          titleId: (s) => `Perkuat komunikasi, minta umpan balik & buka peluang "${s}"`,
          titleEn: (s) => `Strengthen visibility, collect feedback & open opportunities for "${s}"`,
          tipId: () => 'Komunikasikan progres secara ringkas dan berbasis data agar kontribusimu terlihat.',
          tipEn: () => 'Share concise, metric-backed updates so your impact is visible.',
          skillId: 'Komunikasi & Kepemimpinan',
          skillEn: 'Communication & Leadership',
          actionsId: () => [
            'Presentasikan ringkasan hasil kerjamu secara singkat dalam rapat tim atau 1-on-1.',
            'Minta 1 masukan spesifik dari pengambil keputusan mengenai hal terakhir yang perlu ditingkatkan.',
            'Latih skenario wawancara, review performa, atau negosiasi peran selama 15 menit.',
          ],
          actionsEn: () => [
            'Share a concise summary of your impact in a team sync or 1-on-1.',
            'Ask a decision-maker for 1 specific gap left to close.',
            'Practice an interview, performance review, or negotiation script for 15 minutes.',
          ],
        },
        {
          phaseId: 'Tahap 5: Pencapaian Peran & Keberlanjutan',
          phaseEn: 'Phase 5: Target Achieved & Thriving',
          titleId: (s, m, tf) => `Wujudkan "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''} secara berkelanjutan`,
          titleEn: (s, m, tf) => `Achieve "${s}"${m ? ` (${m})` : ''}${tf ? ` · ${tf}` : ''} sustainably`,
          tipId: (_s, b) => `Jaga stamina fisik (${b.fitness} mnt/hari) dan batas kerja sehat agar terus bertumbuh tanpa burnout.`,
          tipEn: (_s, b) => `Protect physical stamina (${b.fitness}m/day) and healthy boundaries to thrive long term.`,
          skillId: 'Kepemimpinan Berkelanjutan',
          skillEn: 'Sustainable Leadership',
          actionsId: (s) => [
            `Ambil langkah penentu untuk mewujudkan "${s}" (ajukan evaluasi promosi, kirim lamaran terbaik, atau selesaikan target).`,
            'Susun rencana 30 hari pertama agar transisi ke level baru berjalan tenang.',
            'Pertahankan kebiasaan evaluasi mingguan dan keseimbangan kerja-hidup.',
          ],
          actionsEn: (s) => [
            `Take the decisive step for "${s}" (promotion review, targeted applications, or milestone close).`,
            'Draft a calm first-30-days plan for your next level.',
            'Keep weekly progress reviews and healthy work-life boundaries.',
          ],
        },
      ];
  }
}

export function buildDigestedDreamSteps(
  goal: string,
  profession: string,
  targetLevel: number,
  breakdown: DailyBreakdown,
  lang: Language
): DreamStep[] {
  const analysis = analyzeGoalText(goal, profession, lang);
  const lvl1 = Math.max(2, Math.round(targetLevel * 0.2));
  const lvl2 = Math.max(lvl1 + 1, Math.round(targetLevel * 0.4));
  const lvl3 = Math.max(lvl2 + 1, Math.round(targetLevel * 0.6));
  const lvl4 = Math.max(lvl3 + 1, Math.round(targetLevel * 0.8));
  const lvl5 = targetLevel;
  const levels = [lvl1, lvl2, lvl3, lvl4, lvl5];
  const multipliers = [2, 3, 3, 3, 4];

  const primarySub = analysis.subGoals[0];
  const fallbackSubject = shortSubject(analysis.cleanedGoal || (lang === 'id' ? 'Tujuan utamamu' : 'Your main goal'));

  if (analysis.subGoals.length > 1) {
    return analysis.subGoals.flatMap((sub, index) =>
      buildDigestedDreamSteps(sub.text, profession, targetLevel, breakdown, lang)
        .map(step => ({ ...step, dreamGoal: sub.text, id: 'track_' + index + '_' + step.id }))
    );
  }

  // Single focused goal: build a deeply specific 5-stage decomposition for its exact domain
  const domain = primarySub?.domain || analysis.primaryDomain;
  const dimension = primarySub?.dimension || analysis.dimensions[0] || 'CAREER';
  const blueprints = getDomainBlueprints(domain);
  const subj = primarySub ? shortSubject(primarySub.text) : fallbackSubject;
  const metric = analysis.metrics[0] || '';
  const tf = analysis.timeframe || '';

  return blueprints.slice(0, 5).map((bp, index) => {
    const phaseNum = index + 1;
    const title = lang === 'id' ? bp.titleId(subj, metric, tf) : bp.titleEn(subj, metric, tf);
    const actions = (lang === 'id' ? bp.actionsId(subj, metric, tf) : bp.actionsEn(subj, metric, tf)).map((a) =>
      a.slice(0, 140)
    );
    const plan = lang === 'id' && primarySub ? goalPrompts(primarySub) : undefined;
    const focus = plan?.[index];
    if (focus) {
      actions.splice(0, actions.length, ...focus.slice(1));
    }
    return {
      id: `ds_${phaseNum}`,
      phase: focus ? `Tahap ${phaseNum} · ${focus[0]}` : lang === 'id' ? bp.phaseId : bp.phaseEn,
      dimension,
      title: focus ? focus[1] : title.slice(0, 160),
      coachTip: focus ? focus[3] : lang === 'id' ? bp.tipId(subj, breakdown, tf) : bp.tipEn(subj, breakdown, tf),
      actions,
      targetLevel: levels[index],
      studyMinutes: breakdown.study,
      workMinutes: breakdown.work,
      targetMinutes: (breakdown.study + breakdown.work) * multipliers[index],
      completedMinutes: 0,
      skillName: lang === 'id' ? bp.skillId : bp.skillEn,
      completed: false,
    };
  });
}

function goalPrompts(sub: DigestedSubGoal) {
  if (sub.domain === 'business' && /net income|laba|profit|penghasilan bersih/i.test(sub.text)) {
    const growth = sub.metrics.find(m => /%|persen/.test(m));
    const target = sub.metrics.find(m => !/%|persen/.test(m)) || 'targetmu';
    return [
    ['Laba awal', 'Catat omzet dan semua biaya bulan lalu. Berapa laba bersihnya dan berapa selisihnya dari ' + target + '?', 'Pisahkan pendapatan, biaya tetap dan biaya per transaksi.', 'Simpan ringkasan laba sebagai pembanding bulan depan.'],
    ['Target transaksi', 'Hitung laba bersih per transaksi dan jumlah transaksi yang dibutuhkan untuk mencapai ' + target + '.', 'Hitung rata-rata laba dari tiga transaksi terakhir.', 'Cek apakah kapasitas tim cukup untuk jumlah transaksi tersebut.'],
    ['Uji penawaran', 'Uji satu penawaran ke tiga calon pelanggan. Catat penjualan dan biaya yang keluar.', 'Catat alasan calon pelanggan menerima atau menolak.', 'Perbaiki satu bagian penawaran berdasarkan respons mereka.'],
    ['Evaluasi bulanan', 'Bandingkan laba aktual bulan ini dengan target ' + target + '. Pilih satu biaya atau harga untuk diuji.', 'Ukur perubahan margin setelah percobaan.', 'Simpan perbandingan bulan ini dan bulan sebelumnya.'],
    ['Pertumbuhan tahunan', 'Bandingkan laba dengan periode yang sama tahun lalu' + (growth ? ' dan cek target pertumbuhan ' + growth : '') + '. Catat hasil dan langkah berikutnya.', 'Bandingkan periode dengan durasi yang sama.', 'Jika datanya belum cukup, jadwalkan evaluasi berikutnya.'],
    ];
  }
  if (sub.domain === 'health' && /kekar|berotot|otot/i.test(sub.text)) return [
    ['Titik awal', 'Catat latihan terakhir, beban dan jumlah repetisi sebagai titik awal.', 'Pilih gerakan yang bisa dibandingkan dari waktu ke waktu.', 'Simpan catatan pertama untuk evaluasi.'],
    ['Jadwal latihan', 'Pilih dua waktu latihan yang realistis minggu ini dan jadwalkan waktu istirahat.', 'Tentukan tempat dan perlengkapan yang tersedia.', 'Masukkan sesi pertama ke agenda.'],
    ['Rutinitas', 'Catat gerakan, beban, dan repetisi yang bisa kamu lakukan dengan nyaman.', 'Tandai sesi yang berhasil kamu jalani.', 'Catat kendala yang membuat sesi terlewat.'],
    ['Evaluasi latihan', 'Bandingkan catatan latihan dengan minggu pertama. Apa yang terasa lebih mudah?', 'Catat perubahan yang terlihat dari jurnal latihan.', 'Tentukan satu hal yang ingin dipertahankan.'],
    ['Tinjauan bulanan', 'Tinjau perkembangan kekuatan dan konsistensi bulan ini, lalu tentukan target berikutnya.', 'Pilih ukuran progres yang ingin kamu pantau.', 'Jadwalkan peninjauan kembali bulan depan.'],
  ];
  if (sub.domain === 'relational' && /\banak\b/i.test(sub.text)) return [
    ['Harapan keluarga', 'Tulis apa arti menjadi orang tua bagimu dan hal yang ingin kamu diskusikan dengan pasangan.', 'Tulis dua nilai yang ingin kamu bawa dalam keluarga.', 'Catat satu pertanyaan untuk dibicarakan bersama.'],
    ['Kesepakatan bersama', 'Bahas harapan tentang jumlah anak dan waktu yang nyaman bagi kalian berdua.', 'Dengarkan harapan dan kekhawatiran pasangan.', 'Catat kesepakatan dan hal yang masih terbuka.'],
    ['Kesiapan', 'Susun gambaran kebutuhan pengasuhan, waktu, biaya dan dukungan keluarga.', 'Daftar dukungan yang sudah tersedia.', 'Pilih satu kebutuhan yang bisa mulai disiapkan.'],
    ['Peran pengasuhan', 'Diskusikan pembagian tanggung jawab dan satu hal yang masih perlu disiapkan.', 'Buat contoh pembagian waktu dalam satu minggu.', 'Diskusikan pilihan saat salah satu orang tua perlu bantuan.'],
    ['Tinjauan bersama', 'Tinjau kembali kesiapan bersama dan sepakati langkah selanjutnya tanpa memaksakan tenggat.', 'Catat apa yang berubah sejak pembicaraan pertama.', 'Sepakati kapan kalian ingin membicarakannya kembali.'],
  ];
}


// Upgrade mixed roadmaps once. Retain existing identifiers for linked tasks and evidence.
export function separateLegacySteps(steps: DreamStep[], goal: string, profession: string, level: number,
  budget: DailyBreakdown, lang: Language, linked: Set<string>) {
  const live = steps.filter(s => !s.archived);
  if (!live.length || live.some(s => s.dreamGoal || s.pathwayId)) return steps;
  const parts = analyzeGoalText(goal, profession, lang).subGoals;
  if (parts.length < 2 || parts.length > 10) return steps;
  const fresh = buildDigestedDreamSteps(goal, profession, level, budget, lang);
  const extra: DreamStep[] = [];
  const used = new Set<string>();
  for (const old of live) {
    const match = parts.find(p => old.title.toLowerCase().includes(shortSubject(p.text).toLowerCase()))
      ?? parts.find(p => p.dimension === old.dimension) ?? parts[0];
    const slot = fresh.findIndex(s => s.dreamGoal === match.text && !used.has(s.id));
    const tagged = { ...old, dreamGoal: match.text };
    if (slot < 0 || old.id.startsWith('ds_custom_')) { extra.push(tagged); continue; }
    fresh[slot] = old.updates?.length || old.completed || old.rewarded || old.completedMinutes || old.completedActions?.length ||
      linked.has(old.id) || old.evidenceStatus ? tagged : { ...fresh[slot], id: old.id };
    used.add(old.id);
  }
  const result = [...fresh,...extra,...steps.filter(s => s.archived)];
  return result.length <= 50 && new Set(result.map(s=>s.id)).size === result.length ? result : steps;
}

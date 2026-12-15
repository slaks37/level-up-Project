import type { DreamStep, Language, PlayerProfile } from '../types';
import { analyzeGoalText, type GoalDomain } from './goalBreakdown';

export type Answers = Record<string, string>;
export type Interview = { answers: Answers; ready: boolean };
type Question = { key: string; text: string; choices?: Record<string, string> };

export function dreamInterview(goal: string, answers: Answers, lang: Language) {
  const t = (id: string, en: string) => (lang === 'id' ? id : en);
  const questions: Question[] = [];
  const ask = (key: string, id: string, en: string, choices?: Record<string, string>) =>
    questions.push({ key, text: t(id, en), choices });
  const domain: GoalDomain =
    /\b(bisnis|bisnisku|pengusaha|wirausaha|usahawan|entrepreneur|berbisnis|usaha|business|jualan|kedai|toko)\b/i.test(
      goal,
    )
      ? 'business'
      : analyzeGoalText(goal).primaryDomain;
  const a = answers;
  const brief = (v: string) => (v?.length > 40 ? v.slice(0, 39) + '…' : v);
  const running = a.stage === 'running';
  const family = /\b(anak|children|parent|kids?|keluarga|family)\b/i.test(goal);
  const fitness = /\b(kekar|otot|gym|fitness|workout|latihan|lari|olahraga|marathon|muscular)\b/i.test(goal);
  if (domain === 'business') {
    ask(
      'stage',
      'Kamu sudah punya bisnis yang berjalan, atau masih mencari ide?',
      'Are you already running a business or still exploring?',
      {
        starting: t('Masih mencari ide', 'Still exploring'),
        idea: t('Sudah ada ide, belum jualan', 'I have an idea'),
        running: t('Sudah berjalan', 'Already trading'),
      },
    );
    if (a.stage === 'starting')
      ask(
        'strength',
        'Biasanya orang minta bantuanmu untuk hal apa?',
        'What do people ask you for help with?',
      );
    if (running)
      ask(
        'offer',
        'Apa bisnismu? Ceritakan produk atau jasa yang paling sering dibeli.',
        'What do you sell most often?',
      );
    if (a.stage === 'idea')
      ask('offer', 'Apa ide bisnis yang ingin kamu coba?', 'What business idea would you like to test?');
    ask(
      'people',
      running
        ? 'Siapa pelanggan yang paling sering kembali? Kalau belum ada, siapa pembeli terakhirmu?'
        : 'Siapa yang paling mudah kamu ajak ngobrol tentang kebutuhan mereka?',
      running
        ? 'Who returns most often, or who was your last buyer?'
        : 'Who could you easily talk to about their needs?',
    );
    ask(
      'problem',
      `Apa yang paling merepotkan ${brief(a.people) || 'mereka'} saat ini?`,
      `What is the biggest hassle for ${brief(a.people) || 'them'} today?`,
    );
    if (a.stage === 'starting')
      ask(
        'offer',
        `Dengan kemampuanmu di “${brief(a.strength)}”, bantuan sederhana apa yang bisa kamu tawarkan?`,
        `Using “${brief(a.strength)}”, what simple help could you offer?`,
      );
    ask(
      'value',
      running
        ? 'Apa alasan pembeli memilihmu dibanding cara lain?'
        : 'Hasil apa yang akan membuat mereka mau mencoba tawaranmu?',
      running
        ? 'Why do buyers pick you over alternatives?'
        : 'What result would make someone try your offer?',
    );
    ask(
      'channel',
      running
        ? 'Dari mana pembeli terakhir menemukanmu?'
        : 'Di mana kamu bisa menemui calon pembeli pertama?',
      running ? 'How did your last buyer find you?' : 'Where could you meet a first buyer?',
    );
    ask(
      'relationship',
      'Setelah mereka mencoba, bagaimana kamu akan menanyakan pengalaman mereka?',
      'How will you follow up after they try it?',
    );
    ask(
      'revenue',
      running
        ? 'Biasanya pelanggan membayar berapa dan untuk apa?'
        : 'Untuk percobaan pertama, apa yang akan kamu jual dan berapa harga yang ingin diuji?',
      running ? 'What do customers pay for and how much?' : 'What would you charge for a first trial?',
    );
    ask(
      'work',
      'Kalau ada pesanan besok, apa yang harus kamu kerjakan sampai pelanggan menerima hasilnya?',
      'If an order came in tomorrow, how would you deliver it?',
    );
    ask(
      'resources',
      'Alat, waktu, atau bahan apa yang sudah tersedia?',
      'Which tools, time or materials do you already have?',
    );
    ask(
      'partners',
      'Bagian mana yang perlu bantuan orang lain? Boleh juga dijalankan sendiri.',
      'Where would you need help, if anywhere?',
    );
    ask(
      'cost',
      running
        ? 'Biaya apa yang paling terasa setiap menerima pesanan?'
        : 'Apa saja yang perlu dibayar untuk melayani satu pembeli?',
      running ? 'Which cost matters most per order?' : 'What would it cost to serve one buyer?',
    );
    if (running)
      ask('block', 'Apa yang paling menghambat bisnis sekarang?', 'What is holding the business back?', {
        traffic: t('Pembeli baru', 'Finding buyers'),
        repeat: t('Pembelian ulang', 'Repeat purchases'),
        margin: t('Laba', 'Profit'),
        delivery: t('Kapasitas', 'Capacity'),
      });
  } else {
    switch (domain) {
      case 'health':
        ask(
          'start',
          fitness ? 'Bagaimana kebiasaan latihanmu sekarang?' : 'Seperti apa rutinitasmu saat ini?',
          'Where are you starting from?',
          {
            new: t('Baru mulai', 'Starting out'),
            some: t('Sesekali', 'Sometimes'),
            regular: t('Sudah rutin', 'Regularly'),
          },
        );
        ask(
          'baseline',
          fitness
            ? a.start === 'new'
              ? 'Gerakan apa yang terasa nyaman dan bisa dilakukan di tempatmu?'
              : 'Latihan apa yang terakhir kamu lakukan?'
            : 'Kebiasaan kecil apa yang ingin kamu ubah?',
          fitness
            ? a.start === 'new'
              ? 'What movement feels comfortable where you are?'
              : 'What was your last workout?'
            : 'Which habit would you like to change?',
        );
        ask(
          'time',
          'Kapan kamu bisa menyisihkan waktu tanpa mengganggu istirahat?',
          'When could you make time without losing rest?',
        );
        ask(
          'limit',
          'Kendala apa yang perlu diperhitungkan agar rencanamu realistis?',
          'What limits should your plan take into account?',
        );
        break;
      case 'relational':
        ask(
          'start',
          family
            ? 'Kamu ingin mulai dari refleksi pribadi atau percakapan bersama?'
            : 'Bagaimana hubungan kalian sekarang?',
          family
            ? 'Would you prefer to reflect alone or talk together?'
            : 'Where does the relationship stand?',
          family
            ? { solo: t('Refleksi dulu', 'Reflect first'), together: t('Bicara bersama', 'Talk together') }
            : {
                solo: t('Masih menjaga jarak', 'Some distance'),
                together: t('Sudah bisa berdialog', 'Open to talking'),
              },
        );
        ask(
          'baseline',
          a.start === 'solo'
            ? 'Nilai apa yang paling penting untukmu dalam hubungan ini?'
            : family
              ? 'Harapan tentang keluarga apa yang sudah pernah kalian bicarakan?'
              : 'Hal apa yang sudah berjalan baik di antara kalian?',
          a.start === 'solo' ? 'What value matters most to you?' : 'What have you already discussed?',
        );
        ask(
          'limit',
          a.start === 'solo'
            ? 'Apa yang ingin kamu pahami tentang dirimu dulu?'
            : 'Topik apa yang ingin dibicarakan saat kalian sama-sama siap?',
          a.start === 'solo'
            ? 'What would you like to understand about yourself?'
            : 'What topic could you discuss when both ready?',
        );
        break;
      case 'financial':
        ask(
          'baseline',
          'Apa yang sudah kamu siapkan untuk target ini? Perkiraan saja cukup.',
          'What have you set aside so far? An estimate is enough.',
        );
        ask(
          'limit',
          'Pengeluaran rutin mana yang harus tetap dipenuhi?',
          'Which recurring expenses must stay covered?',
        );
        ask(
          'time',
          'Kapan kamu ingin meninjau catatanmu lagi?',
          'When would you like to review your records?',
        );
        break;
      case 'study':
        ask(
          'baseline',
          'Bagian mana yang sudah bisa kamu kerjakan tanpa bantuan?',
          'What can you already do independently?',
        );
        ask('limit', 'Topik atau jenis soal apa yang masih sulit?', 'Which topic or question is still hard?');
        ask(
          'time',
          'Kapan kamu punya waktu untuk satu sesi latihan?',
          'When can you fit in a practice session?',
        );
        break;
      case 'creative':
        ask(
          'baseline',
          'Karya apa yang ingin kamu buat atau sudah mulai kamu kerjakan?',
          'What have you started or want to create?',
        );
        ask('limit', 'Siapa yang ingin kamu jangkau lewat karya ini?', 'Who is the intended audience?');
        ask('time', 'Kapan draf pertama bisa kamu tunjukkan?', 'When could you share a draft?');
        break;
      case 'wellbeing':
        ask('baseline', 'Kapan kamu biasanya merasa lebih tenang?', 'When do you tend to feel calmer?');
        ask('limit', 'Apa yang paling sering menguras energimu?', 'What tends to drain your energy?');
        ask('time', 'Kapan ada ruang untuk jeda kecil?', 'When is there room for a pause?');
        break;
      default:
        ask(
          'baseline',
          'Pengalaman apa yang sudah kamu punya terkait impian ini?',
          'What experience do you already have?',
        );
        ask('limit', 'Kemampuan apa yang paling perlu kamu kembangkan?', 'What skill matters most next?');
        ask('time', 'Kapan kamu bisa membuat contoh hasil kerjamu?', 'When could you produce a work sample?');
    }
    ask(
      'measure',
      'Perubahan kecil apa yang ingin kamu lihat dalam dua minggu?',
      'What small change would you like to see in two weeks?',
    );
  }
  const next = questions.find((q) => !a[q.key]?.trim() || (q.choices && !Object.hasOwn(q.choices, a[q.key])));
  return { domain, questions, next };
}

export function currentInterview(player: PlayerProfile, step: DreamStep, lang: Language) {
  const group = player.dreamSteps.filter((s) => !s.archived && s.dreamGoal === step.dreamGoal);
  const saved = group.find((s) => s.coach)?.coach;
  if (saved?.ready || step.pathwayId || step.id.startsWith('ds_custom_')) return;
  return (
    dreamInterview(step.dreamGoal || player.goal, saved?.answers || {}, lang).next ?? {
      key: 'review',
      text:
        lang === 'id'
          ? 'Siap meninjau jawabanmu di Peta Impian?'
          : 'Ready to review your answers in the Dream Map?',
    }
  );
}

export function personalActions(domain: GoalDomain, answers: Answers, lang: Language): string[][] {
  const t = (id: string, en: string) => (lang === 'id' ? id : en);
  const a = Object.fromEntries(
    Object.entries(answers).map(([k, v]) => [k, v.length > 38 ? v.slice(0, 37) + '…' : v]),
  );
  if (domain === 'business') {
    const running = a.stage === 'running';
    const priorities: Answers = {
      traffic: t(
        `Telusuri tiga calon pembeli terakhir dari ${a.channel}. Di mana mereka berhenti?`,
        `Trace three leads from ${a.channel}. Where did they stop?`,
      ),
      repeat: t(
        `Hubungi pelanggan lama melalui ${a.relationship}. Tanyakan apa yang membuat mereka kembali.`,
        `Ask past buyers via ${a.relationship} what would bring them back.`,
      ),
      margin: t(
        `Bandingkan pembayaran “${a.revenue}” dengan biaya “${a.cost}” pada tiga transaksi terakhir.`,
        `Compare “${a.revenue}” with “${a.cost}” on three recent orders.`,
      ),
      delivery: t(
        `Ukur waktu untuk “${a.work}”. Tandai bagian yang paling lama.`,
        `Time “${a.work}” and identify the slowest part.`,
      ),
    };
    return [
      [
        running
          ? priorities[a.block]
          : t(
              `Ajak dua orang dari kelompok “${a.people}” bercerita tentang “${a.problem}”.`,
              `Ask two people from “${a.people}” about “${a.problem}”.`,
            ),
        t(
          'Catat cara mereka mengatasinya sekarang dan bagian yang masih sulit.',
          'Record their current workaround and remaining difficulty.',
        ),
      ],
      [
        t(
          `Buat contoh “${a.offer}” yang menunjukkan hasil “${a.value}”.`,
          `Prototype “${a.offer}” to demonstrate “${a.value}”.`,
        ),
        t(
          `Tawarkan lewat ${a.channel}. Catat respons dan keberatan pembeli.`,
          `Test through ${a.channel}. Record objections.`,
        ),
      ],
      [
        t(
          `Uji harga “${a.revenue}” dengan satu calon pelanggan.`,
          `Test “${a.revenue}” with a potential buyer.`,
        ),
        t(
          `Hitung sisa per pesanan setelah “${a.cost}” dan biaya lain.`,
          `Calculate the amount left after “${a.cost}” and other costs.`,
        ),
      ],
      [
        t(
          `Simulasikan “${a.work}” dengan sumber daya “${a.resources}”.`,
          `Rehearse “${a.work}” using “${a.resources}”.`,
        ),
        t(
          `Periksa kebutuhan bantuan untuk satu pesanan berdasarkan catatan “${a.partners}”.`,
          `Check support needed for one order based on “${a.partners}”.`,
        ),
      ],
      [
        t(
          `Minta umpan balik lewat “${a.relationship}”. Catat minat pembelian ulang.`,
          `Collect feedback via “${a.relationship}” and record repeat interest.`,
        ),
        t(
          'Bandingkan laba bersih aktual dengan target awal. Pilih satu perbaikan untuk bulan depan.',
          'Compare actual profit with the initial goal and choose one change for next month.',
        ),
      ],
    ];
  }
  const actions = {
    health: t(
      `Jadwalkan “${a.baseline}” pada ${a.time}. Pertimbangkan “${a.limit}”.`,
      `Plan “${a.baseline}” for ${a.time}, accounting for “${a.limit}”.`,
    ),
    relational:
      a.start === 'solo'
        ? t(
            `Tulis arti “${a.baseline}” bagimu dan refleksikan “${a.limit}”.`,
            `Reflect on “${a.baseline}” and “${a.limit}”.`,
          )
        : t(
            `Sepakati waktu untuk membahas “${a.limit}”. Mulai dari “${a.baseline}”.`,
            `Agree when to discuss “${a.limit}”, starting with “${a.baseline}”.`,
          ),
    financial: t(
      `Catat posisi awal “${a.baseline}” dan pisahkan kebutuhan “${a.limit}”.`,
      `Record “${a.baseline}” separately from “${a.limit}”.`,
    ),
    study: t(
      `Coba satu soal “${a.limit}” pada ${a.time}. Tandai bagian yang belum dipahami.`,
      `Try one “${a.limit}” exercise at ${a.time} and note gaps.`,
    ),
    creative: t(
      `Buat draf “${a.baseline}” untuk “${a.limit}” sebelum ${a.time}.`,
      `Draft “${a.baseline}” for “${a.limit}” by ${a.time}.`,
    ),
    career: t(
      `Buat contoh kecil “${a.limit}” dari pengalaman “${a.baseline}”.`,
      `Demonstrate “${a.limit}” using “${a.baseline}”.`,
    ),
    wellbeing: t(
      `Sisihkan jeda pada ${a.time}. Catat pengaruh “${a.limit}” pada energimu.`,
      `Pause at ${a.time} and note the effect of “${a.limit}”.`,
    ),
  };
  return [
    [actions[domain]],
    [t(`Catat titik awal untuk “${a.measure}”.`, `Record a baseline for “${a.measure}”.`)],
    [
      t(
        `Tinjau catatan “${a.limit}”. Pilih satu penyesuaian kecil.`,
        `Review “${a.limit}” and choose one adjustment.`,
      ),
    ],
    [
      t(
        `Bandingkan pengalaman minggu ini dengan titik awal “${a.baseline}”.`,
        `Compare this week with “${a.baseline}”.`,
      ),
    ],
    [
      t(
        `Setelah dua minggu, cek “${a.measure}”. Catat hasil dan pilih langkah lanjutan.`,
        `After two weeks check “${a.measure}” and choose the next step.`,
      ),
    ],
  ];
}

export function updateInterview(player: PlayerProfile, anchor: string, state: Interview, lang: Language) {
  const first = player.dreamSteps.find((s) => !s.archived && s.id === anchor);
  if (!first) return player;
  const info = dreamInterview(first.dreamGoal || player.goal, state.answers, lang);
  const ready = state.ready && !info.next;
  const plan = ready ? personalActions(info.domain, state.answers, lang) : [];
  let slot = 0;
  const dreamSteps = player.dreamSteps.map((s) => {
    if (s.archived || s.dreamGoal !== first.dreamGoal) return s;
    const saved = s.id === anchor ? { ...s, coach: { ...state, ready } } : s;
    if (!ready || s.pathwayId || s.id.startsWith('ds_custom_')) return saved;
    if (s.completed) {
      slot++;
      return saved;
    }
    const actions = plan[slot++];
    if (!actions) return saved;
    const linked = player.quests
      .filter((q) => q.dreamStepId === s.id && !q.completed && q.coachActionIndex === undefined)
      .map((q) => q.title);
    const phase =
      info.domain === 'business'
        ? (lang === 'id'
            ? ['Kenali kebutuhan', 'Uji penawaran', 'Harga dan biaya', 'Proses pesanan', 'Evaluasi hasil']
            : ['Discovery', 'Offer', 'Price and costs', 'Delivery', 'Review'])[slot - 1]
        : s.phase;
    return {
      ...saved,
      phase,
      aiSuggested: false,
      title: actions[0],
      actions: [...new Set([...actions, ...linked, ...(s.completedActions || [])])].slice(0, 6),
      coachTip:
        actions[1] ||
        (lang === 'id'
          ? 'Tinjau hasilnya sebelum menandai tahap ini selesai.'
          : 'Review your results before marking this stage complete.'),
    };
  });
  return ready ? syncCoachPlan(player, dreamSteps) : { ...player, dreamSteps };
}

// Reconcile only unfinished coach-created tasks. Never rewrite manual tasks or history.
export function syncCoachPlan(before: PlayerProfile, steps: DreamStep[]): PlayerProfile {
  const quests = before.quests.map((q) => {
    if (q.completed || !q.dreamStepId || q.coachActionIndex === undefined) return q;
    const next = steps.find((s) => s.id === q.dreamStepId);
    const old = before.dreamSteps.find((s) => s.id === q.dreamStepId);
    if (!next || next === old || next.archived || next.completed || !old?.actions?.includes(q.title))
      return q;
    const title = next.actions?.[q.coachActionIndex];
    if (
      !title ||
      next.completedActions?.includes(title) ||
      before.quests.some(
        (other) => other.id !== q.id && other.dreamStepId === q.dreamStepId && other.title === title,
      )
    )
      return q;
    return { ...q, title };
  });
  return { ...before, dreamSteps: steps, quests };
}

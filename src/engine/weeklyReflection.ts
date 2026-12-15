import { HOLISTIC_SEVEN_DIMENSIONS, type HolisticDimensionId } from './deepReflections';
import type { Language } from '../types';

function indicator(
  dimension: HolisticDimensionId,
  id: string,
  en: string,
  actionId: string,
  actionEn: string,
) {
  return { dimension, question: { id, en }, action: { id: actionId, en: actionEn } };
}

// Interleave dimensions so the respondent reports events rather than picking a category.
export const weekQuestions = [
  indicator(
    'physical',
    'kamu bangun dengan tubuh terasa segar?',
    'did you wake up feeling rested?',
    'Catat jam tidur dan bagaimana rasanya saat bangun.',
    'Note your bedtime and how you feel on waking.',
  ),
  indicator(
    'vocational',
    'kamu menyelesaikan satu prioritas kerja, studi, atau tanggung jawab di rumah?',
    'did you finish a priority at work, school or home?',
    'Pilih satu prioritas kecil dan kerjakan selama 15 menit.',
    'Spend 15 minutes on one small priority.',
  ),
  indicator(
    'relational',
    'kamu mendengarkan seseorang tanpa sambil membuka ponsel?',
    'did you listen to someone without checking your phone?',
    'Ajak seseorang mengobrol tanpa distraksi.',
    'Have a conversation without distractions.',
  ),
  indicator(
    'emotional',
    'kamu berhenti sejenak untuk mengenali apa yang kamu rasakan?',
    'did you pause to identify how you felt?',
    'Catat satu emosi dan apa yang terjadi sebelumnya.',
    'Write down one emotion and what happened before it.',
  ),
  indicator(
    'financial',
    'kamu tahu ke mana uangmu digunakan hari itu?',
    'did you know where your money went that day?',
    'Tinjau pengeluaran terakhir dan kelompokkan sesuai kebutuhan.',
    'Review and group your recent spending.',
  ),
  indicator(
    'spiritual',
    'kamu menyediakan waktu untuk berdoa, merenung, atau hening?',
    'did you make time for prayer, reflection or quiet?',
    'Sisihkan waktu hening untuk merenungkan satu hal yang berarti.',
    'Take a quiet moment to reflect on what matters.',
  ),
  indicator(
    'intellectual',
    'kamu mempelajari sesuatu yang belum kamu ketahui?',
    'did you learn something new?',
    'Cari jawaban untuk satu pertanyaan yang membuatmu penasaran.',
    'Explore one question you are curious about.',
  ),
  indicator(
    'physical',
    'kamu meluangkan waktu untuk bergerak sesuai kemampuanmu?',
    'did you make time for movement within your abilities?',
    'Pilih waktu yang nyaman untuk bergerak sesuai kemampuanmu.',
    'Plan time for movement that feels comfortable.',
  ),
  indicator(
    'financial',
    'pengeluaranmu sesuai rencana yang kamu buat?',
    'did your spending follow your plan?',
    'Tulis rencana pengeluaran untuk besok.',
    'Write a spending plan for tomorrow.',
  ),
  indicator(
    'emotional',
    'kamu memberi diri waktu untuk menenangkan pikiran?',
    'did you take time to unwind?',
    'Sisihkan jeda singkat tanpa layar.',
    'Take a short screen-free break.',
  ),
  indicator(
    'intellectual',
    'kamu mencoba menerapkan hal yang baru dipelajari?',
    'did you put something you learned into practice?',
    'Buat satu contoh dari hal yang baru kamu pelajari.',
    'Make one example of what you learned.',
  ),
  indicator(
    'spiritual',
    'kamu melakukan sesuatu karena sesuai dengan nilai yang kamu pegang?',
    'did you act on a personal value?',
    'Tulis satu nilai yang penting bagimu dan satu cara menjalankannya.',
    'Write down a personal value and one way to practice it.',
  ),
  indicator(
    'vocational',
    'kamu berhenti bekerja atau belajar pada waktu yang sudah direncanakan?',
    'did you stop working or studying at your planned time?',
    'Tentukan kapan kamu ingin selesai bekerja hari ini.',
    'Set a finish time for your work today.',
  ),
  indicator(
    'relational',
    'kamu menghubungi orang terdekat untuk menanyakan kabarnya?',
    'did you reach out to someone close to check in?',
    'Kirim satu pesan menanyakan kabar orang terdekat.',
    'Check in with someone close to you.',
  ),
];
export type Days = number | null | undefined;
export function weeklyReport(values: Days[], lang: Language) {
  if (
    !weekQuestions.every(
      (_, i) =>
        values[i] === null ||
        (Number.isInteger(values[i]) && Number(values[i]) >= 0 && Number(values[i]) <= 7),
    )
  )
    return;
  const rows = HOLISTIC_SEVEN_DIMENSIONS.map((dim) => {
    const indicators = weekQuestions.flatMap((q, i) =>
      q.dimension === dim.id
        ? [{ days: values[i] ?? null, label: q.question[lang], action: q.action[lang] }]
        : [],
    );
    const [a, b] = indicators;
    const total = a.days === null || b.days === null ? null : a.days + b.days;
    const suggestion =
      total === null || a.days === b.days ? undefined : Number(a.days) < Number(b.days) ? a.action : b.action;
    return { dim, indicators, total, suggestion };
  });
  return rows;
}
export function readPulse(data: DataView) {
  if (data.byteLength < 2) return;
  const flags = data.getUint8(0);
  if (flags & 4 && !(flags & 2)) return;
  const bpm = flags & 1 ? (data.byteLength >= 3 ? data.getUint16(1, true) : 0) : data.getUint8(1);
  return bpm > 0 ? bpm : undefined;
}

// One daily step total per calendar day. No raw file or identifying data retained.
export function weeklySteps(csv: string, today: string) {
  const end = Date.parse(today + 'T00:00:00Z');
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  if (!/^date[,;]steps$/i.test(header)) throw Error('header');
  const days = new Map<string, number>();
  for (const row of lines) {
    const match = /^(\d{4}-\d\d-\d\d)[,;](\d{1,6})$/.exec(row.trim());
    if (!match) throw Error('row');
    const [, date, count] = match;
    const time = Date.parse(date + 'T00:00:00Z');
    if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date || days.has(date))
      throw Error('date');
    if (time <= end && time > end - 7 * 86400000) days.set(date, Number(count));
  }
  if (!days.size) throw Error('empty');
  return { days: days.size, steps: [...days.values()].reduce((n, x) => n + x, 0) };
}

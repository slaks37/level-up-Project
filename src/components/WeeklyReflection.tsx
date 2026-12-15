import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { weekQuestions, weeklyReport, type Days } from '../engine/weeklyReflection';
import type { SavedReflectionEntry } from '../engine/deepReflections';
import { getTodayDateKey } from '../engine/science';
import type { Language } from '../types';
import { ReflectionDevice } from './ReflectionDevice';

export function WeeklyReflection({
  lang,
  save,
  active,
}: {
  active: boolean;
  lang: Language;
  save: (entry: SavedReflectionEntry, task: boolean) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const changeQuestion = (to: number) => {
    setIndex(to);
    requestAnimationFrame(() => panel.current?.scrollIntoView({ block: 'start' }));
  };
  const id = lang === 'id';
  const [values, setValues] = useState<Days[]>([]);
  const [index, setIndex] = useState(0);
  const [steps, setSteps] = useState('');
  const [saved, setSaved] = useState(false);
  const [commitment, setCommitment] = useState('');
  const count = weekQuestions.length;
  const question = weekQuestions[index];
  const report = index === count ? weeklyReport(values, lang) : undefined;
  const label = (days: Days) =>
    days == null
      ? id
        ? 'Belum tahu'
        : 'Unsure'
      : id
        ? days + ' hari'
        : days + (days === 1 ? ' day' : ' days');
  const prefix = id ? 'Dalam 7 hari terakhir, berapa hari ' : 'In the last 7 days, on how many days ';
  const action = report
    ?.filter((row) => row.total !== null)
    .flatMap((row) => row.indicators.map((item) => ({ ...item, dim: row.dim })))
    .filter((i) => i.days !== null && i.days < 7)
    .sort((a, b) => Number(a.days) - Number(b.days))[0];
  const persist = (task: boolean) => {
    if (!report || saved) return;
    const entry: SavedReflectionEntry = {
      kind: 'intro_7d',
      id: 'ref-week-' + crypto.randomUUID(),
      moduleId: 'weekly_habits_v1',
      title: id ? 'Refleksi 7D · Kebiasaan mingguan' : '7D · Weekly habits',
      createdAt: Date.now(),
      dateKey: getTodayDateKey(),
      answers: report.map((row) => ({
        prompt: id ? row.dim.labelId : row.dim.labelEn,
        response: row.indicators.map((i) => i.label + ' — ' + label(i.days)).join(' · '),
      })),
      commitmentText: commitment.trim(),
      ...(action && commitment.trim() ? { dimension: action.dim.mappedDimension } : {}),
    };
    save(entry, task);
    setSaved(true);
  };
  return (
    <div ref={panel} className="mx-auto max-w-4xl scroll-mt-20 py-2" data-weekly>
      {!report && question ? (
        <section className="rounded-3xl border border-teal-100 bg-gradient-to-br from-sky-50 via-white to-teal-50 p-5 sm:p-8">
          <div className="flex justify-between text-sm font-bold text-teal-800">
            <span>{id ? 'Kilasan minggu ini' : 'Your week'}</span>
            <span>
              {index + 1} / {count}
            </span>
          </div>
          <progress
            className="my-4 h-2 w-full accent-teal-600"
            aria-label={id ? 'Pertanyaan dijawab' : 'Questions answered'}
            value={values.length}
            max={count}
          />
          <p className="mb-3 text-sm text-slate-600">
            {id
              ? 'Ingat kejadian sehari-hari. Setelah 14 pertanyaan, kamu bisa melihat pola di tujuh dimensi.'
              : 'Think of daily events. After 14 questions, see patterns across seven dimensions.'}
          </p>
          <h3
            aria-live="polite"
            className="mb-6 max-w-2xl text-2xl font-bold leading-tight text-slate-900 sm:text-3xl"
          >
            {prefix}
            {question.question[lang]}
          </h3>
          <div className="grid grid-cols-2 gap-2 min-[370px]:grid-cols-4">
            {Array.from({ length: 8 }, (_, n) => (
              <button
                key={n}
                aria-pressed={values[index] === n}
                onClick={() => {
                  const next = [...values];
                  next[index] = n;
                  setValues(next);
                }}
                className="rounded-xl border border-slate-200 bg-white py-3 text-base font-bold text-slate-800 hover:border-teal-500 aria-pressed:border-teal-700 aria-pressed:bg-teal-700 aria-pressed:text-white"
              >
                {label(n)}
              </button>
            ))}
          </div>
          <button
            aria-pressed={values[index] === null}
            className="mt-3 rounded-xl border border-transparent px-3 py-2 text-sm text-slate-600 aria-pressed:border-teal-700 aria-pressed:bg-teal-100"
            onClick={() => {
              const next = [...values];
              next[index] = null;
              setValues(next);
            }}
          >
            {id ? 'Tidak ingat atau tidak berlaku' : 'Not sure or not applicable'}
          </button>
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <button
              disabled={!index}
              className="flex items-center gap-1 text-sm font-bold text-teal-800 disabled:opacity-40"
              onClick={() => changeQuestion(index - 1)}
            >
              <ArrowLeft size={16} />
              {id ? 'Kembali' : 'Back'}
            </button>
            <button
              disabled={values[index] === undefined}
              className="flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 font-bold text-white disabled:bg-slate-400"
              onClick={() => changeQuestion(index + 1)}
            >
              {index === count - 1 ? (id ? 'Lihat hasil' : 'See results') : id ? 'Lanjut' : 'Next'}
              <ArrowRight size={16} />
            </button>
          </div>
        </section>
      ) : (
        report && (
          <>
            <h3 className="text-2xl font-bold">
              {id ? 'Pola kebiasaanmu selama 7 hari' : 'Your habits over 7 days'}
            </h3>
            <p className="mt-2 text-sm">
              {id
                ? 'Setiap dimensi merangkum dua kebiasaan. Batang menunjukkan rata-rata hari dari keduanya. Hasil ini tidak menentukan apakah kamu sehat atau sakit.'
                : 'Each bar shows the average days for two habits. This does not determine whether you are healthy or ill.'}
            </p>
            <div className="my-4 grid gap-3 md:grid-cols-2">
              {report.map(({ dim, total, indicators, suggestion }) => (
                <article key={dim.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h4 className="font-bold text-slate-900">{id ? dim.labelId : dim.labelEn}</h4>
                  {total !== null && (
                    <p className="mt-2 text-sm text-slate-700">
                      {total === 0
                        ? id
                          ? 'Kedua kebiasaan belum dilakukan minggu ini.'
                          : 'Neither habit was recorded this week.'
                        : indicators.every((i) => Number(i.days) >= 4)
                          ? id
                            ? 'Kedua kebiasaan dilakukan setidaknya empat hari minggu ini.'
                            : 'Both habits were practiced on most days.'
                          : indicators.every((i) => Number(i.days) < 4)
                            ? id
                              ? 'Kedua kebiasaan dilakukan kurang dari separuh minggu.'
                              : 'Both habits occurred on fewer than half the days.'
                            : id
                              ? 'Satu kebiasaan sudah lebih rutin. Coba beri ruang untuk yang lain.'
                              : 'One habit was more regular. Make room for the other.'}
                    </p>
                  )}
                  {total === null ? (
                    <p className="text-sm text-slate-600">{id ? 'Data belum lengkap' : 'Incomplete data'}</p>
                  ) : (
                    <>
                      <p className="mt-2 text-sm font-bold text-teal-800">
                        {id ? 'Rata-rata ' : 'Average '}
                        {(total / 2).toLocaleString(id ? 'id-ID' : 'en')} / 7 {id ? 'hari' : 'days'}
                      </p>
                      <progress
                        className="h-2 w-full accent-teal-600"
                        aria-label={id ? dim.labelId : dim.labelEn}
                        value={total}
                        max={14}
                      />
                    </>
                  )}
                  {indicators.map((item) => (
                    <p key={item.label} className="mt-2 flex justify-between gap-3 text-sm text-slate-700">
                      <span className="first-letter:uppercase">{item.label.replace(/\?$/, '')}</span>
                      <strong className="shrink-0">{label(item.days)}</strong>
                    </p>
                  ))}
                  {dim.id === 'physical' && steps && (
                    <p className="mt-2 rounded-lg bg-sky-50 p-2 text-sm text-sky-900">
                      {id ? 'Data perangkat' : 'Device data'} · {steps}
                    </p>
                  )}
                  {suggestion && (
                    <p className="mt-3 rounded-lg bg-teal-50 p-2 text-sm text-teal-900">{suggestion}</p>
                  )}
                </article>
              ))}
            </div>
            {saved ? (
              <p role="status" className="font-bold text-teal-800">
                <CheckCircle2 size={18} className="inline" />{' '}
                {id ? 'Tersimpan di Riwayat' : 'Saved in History'}
              </p>
            ) : (
              <>
                {action && (
                  <div className="mb-4 rounded-2xl bg-amber-50 p-4">
                    <strong>{id ? 'Satu langkah yang bisa dicoba' : 'One step to try'}</strong>
                    <p className="my-2 text-sm">
                      {id
                        ? 'Berdasarkan salah satu kebiasaan yang paling jarang tercatat'
                        : 'Based on one of the least recorded habits'}{' '}
                      · {id ? action.dim.labelId : action.dim.labelEn} · {label(action.days)}
                    </p>
                    <label className="flex items-start gap-2">
                      <input
                        type="checkbox"
                        checked={!!commitment}
                        className="mt-1"
                        onChange={(e) => setCommitment(e.target.checked ? action.action : '')}
                      />
                      {action.action}
                    </label>
                    <p className="mt-1 text-xs">
                      {id
                        ? 'Centang untuk membuat komitmen dengan pengingat harian pukul 08.00.'
                        : 'Check to create a commitment with a daily 08:00 reminder.'}
                    </p>
                  </div>
                )}
                <div className="flex flex-wrap gap-3 text-sm font-bold">
                  <button
                    className="rounded-lg border px-4 py-3"
                    onClick={() => {
                      setCommitment('');
                      changeQuestion(count - 1);
                    }}
                  >
                    {id ? 'Periksa jawaban' : 'Review answers'}
                  </button>
                  <button
                    className="rounded-lg bg-teal-700 px-4 py-3 text-white"
                    onClick={() => persist(false)}
                  >
                    {id ? 'Simpan refleksi' : 'Save reflection'}
                  </button>
                  {commitment && (
                    <button
                      className="rounded-lg bg-sky-100 px-4 py-3 text-sky-900"
                      onClick={() => persist(true)}
                    >
                      {id ? 'Simpan dan tambah tugas hari ini' : 'Save and add task today'}
                    </button>
                  )}
                </div>
              </>
            )}
          </>
        )
      )}
      {active && <ReflectionDevice id={id} onSteps={setSteps} />}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { MessagesSquare, ArrowRight } from 'lucide-react';
import { dreamInterview, type Interview } from '../engine/dreamCoach';
import type { Language } from '../types';

export function DreamConversation({
  goal,
  lang,
  state: stored,
  canUseAI,
  save: persist,
}: {
  goal: string;
  lang: Language;
  state?: Interview;
  canUseAI: boolean;
  save: (s: Interview, useAI?: boolean) => void;
}) {
  // Keep rapid replies together while older Firestore snapshots are still arriving.
  const [pending, setPending] = useState<Interview>();
  const state = pending ?? stored;
  function save(value: Interview, useAI = false) {
    setPending(value);
    persist(value, useAI);
  }
  useEffect(() => {
    if (
      pending &&
      stored &&
      stored.ready === pending.ready &&
      Object.keys(stored.answers).length === Object.keys(pending.answers).length &&
      Object.entries(pending.answers).every(([key, value]) => stored.answers[key] === value) &&
      stored !== pending &&
      stored.answers !== pending.answers
    )
      setPending(undefined);
  }, [pending, stored]);
  const [input, setInput] = useState('');
  const id = lang === 'id';
  const answers = state?.answers || {};
  const { questions, next } = dreamInterview(goal, answers, lang);
  const count = next ? questions.indexOf(next) : questions.length;
  const done = questions.slice(0, count);
  const answer = (value: string) => {
    if (!next || !value.trim()) return;
    save({ answers: { ...answers, [next.key]: value.trim() }, ready: false });
    setInput('');
  };
  function back() {
    const last = done.at(-1);
    if (!last) return;
    setInput(last.choices ? '' : answers[last.key]);
    save({
      answers: Object.fromEntries(done.slice(0, -1).map((q) => [q.key, answers[q.key]])),
      ready: false,
    });
  }
  const history = done.map((q) => (
    <div key={q.key} className="mt-3">
      <p>{q.text}</p>
      <p className="ml-auto mt-1 w-fit max-w-[90%] rounded-xl bg-teal-100 px-3 py-2 text-teal-950">
        {q.choices?.[answers[q.key]] || answers[q.key]}
      </p>
    </div>
  ));
  return (
    <section className="dream-conversation mb-4 rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 to-sky-50 p-4 sm:p-6 text-sm text-slate-800 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-3 text-teal-800">
        <strong className="flex items-center gap-2">
          <MessagesSquare size={19} />
          Level Up Coach
        </strong>
        {state?.ready ? (
          <button type="button" className="underline" onClick={() => save({ answers, ready: false })}>
            {id ? 'Tinjau jawaban' : 'Review answers'}
          </button>
        ) : (
          <span>{id ? 'Obrolan tentang impianmu' : 'About your dream'}</span>
        )}
      </div>
      <p className="mt-2 font-semibold">{goal}</p>
      {!state?.ready && (
        <>
          {count > 0 && (
            <details className="my-3" open={!next}>
              <summary className="cursor-pointer text-teal-800">
                {count} {id ? 'jawaban tersimpan' : 'answers saved'}
              </summary>
              {history}
            </details>
          )}
          <div aria-live="polite" className="my-4 rounded-xl bg-white p-4 text-lg leading-snug font-bold">
            {next?.text ||
              (id
                ? 'Sudah sesuai? Aku bisa menyusun langkah dari jawabanmu.'
                : 'Ready to build a plan from your answers?')}
          </div>
          {next?.choices ? (
            <div className="flex flex-wrap gap-2">
              {Object.entries(next.choices).map(([key, text]) => (
                <button
                  type="button"
                  className="rounded-xl border border-teal-500 bg-white px-4 py-3 font-semibold text-teal-900 hover:bg-teal-100"
                  key={key}
                  onClick={() => answer(key)}
                >
                  {text}
                </button>
              ))}
            </div>
          ) : next ? (
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                answer(input);
              }}
            >
              <input
                aria-label={next.text}
                maxLength={180}
                className="min-w-0 grow rounded-xl border border-teal-300 bg-white px-3 py-3 text-base"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={id ? 'Ceritakan singkat di sini…' : 'Your answer…'}
              />
              <button
                disabled={!input.trim()}
                className="flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-3 font-bold text-white disabled:opacity-50"
              >
                {id ? 'Lanjut' : 'Next'} <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              {canUseAI && (
                <p className="w-full text-xs">
                  {id
                    ? 'Coach memakai satu permintaan AI untuk merinci tujuan dan judul tahap yang disusun dari jawabanmu. Periksa dulu agar tidak ada informasi rahasia.'
                    : 'Coach uses one AI request to break down the goal and stage titles derived from your answers. Review them for confidential details.'}
                </p>
              )}
              <button
                type="button"
                className="rounded-xl bg-teal-700 px-4 py-3 font-bold text-white"
                onClick={() => save({ answers, ready: true }, canUseAI)}
              >
                {id ? 'Susun langkahku' : 'Build my plan'}
              </button>
              {canUseAI && (
                <button type="button" className="underline" onClick={() => save({ answers, ready: true })}>
                  {id ? 'Susun tanpa AI' : 'Build without AI'}
                </button>
              )}
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span>
              {id
                ? 'Kamu bisa lanjut nanti. Hindari data pribadi atau rahasia.'
                : 'Resume anytime. Avoid sensitive details.'}
            </span>
            {count > 0 && (
              <button type="button" className="font-bold text-teal-800 underline" onClick={back}>
                {id ? 'Kembali satu pertanyaan' : 'Back one question'}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

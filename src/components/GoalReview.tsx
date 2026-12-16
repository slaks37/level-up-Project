import { GoalReminder } from './GoalReminder';
import { useEffect, useState } from 'react';
import type { Language, PlayerProfile } from '../types';
import { goalGroups, type GoalUpdate } from '../engine/goalReview';
import { getNextRoadmapAction } from '../engine/coaching';

type Props = {
  uid?: string;
  player: PlayerProfile;
  lang: Language;
  date: string;
  save: (anchor: string, update: GoalUpdate) => void;
  edit: () => void;
};

export function GoalReview(props: Props) {
  const { player, lang, date, edit } = props;
  const id = lang === 'id';
  useEffect(() => {
    const show = () => document.getElementById('goal-review')?.scrollIntoView({block:'center'});
    const open = (event: MessageEvent) => { if (event.data === 'open-goal-review') show(); };
    if (location.hash === '#goal-review') show();
    navigator.serviceWorker?.addEventListener('message', open);
    return () => navigator.serviceWorker?.removeEventListener('message', open);
  }, []);
  const groups = goalGroups(player);
  const [selected, select] = useState('');
  const group =
    groups.find((g) => g.anchor.id === selected) ??
    groups.find((g) => g.last?.date !== date && !g.pending) ??
    groups.find((g) => g.last?.date !== date) ??
    groups[0];
  const wins = player.dreamSteps.filter((s) => s.updates?.at(-1)?.status === 'achieved');
  const recent = wins.filter((s) => s.updates?.at(-1)?.date === date);
  return (
    <section id="goal-review" className="anime-panel space-y-3 p-4 sm:p-5 break-words">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-teal-800">
          Level Up Coach · {id ? 'Progres hari ini' : 'Daily progress'}
        </h2>
        {groups.length > 1 && (
          <select
            aria-label={id ? 'Pilih impian' : 'Choose a dream'}
            className="max-w-full rounded-lg border border-teal-200 bg-white p-2 text-sm"
            value={group.anchor.id}
            onChange={(e) => select(e.target.value)}
          >
            {groups.map((g) => (
              <option key={g.anchor.id} value={g.anchor.id}>
                {g.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {(recent.length > 0 || !group) && (
        <div className="rounded-xl bg-teal-50 p-4 text-teal-950">
          {wins.length > 0 && (
            <p className="font-bold">
              {id ? 'Selamat! Kamu sudah mencapai' : 'You achieved'} “
              {(recent.length ? recent : wins).map((s) => s.dreamGoal).join('”, “')}”.
            </p>
          )}
          <p>
            {wins.length
              ? id
                ? 'Ada hal lain yang ingin kamu capai?'
                : 'What else would you like to achieve?'
              : id
                ? 'Apa yang ingin kamu capai?'
                : 'What would you like to achieve?'}
          </p>
          <button className="mt-2 font-bold underline" onClick={edit}>
            {id ? 'Tambah impian' : 'Add a dream'}
          </button>
        </div>
      )}
      {wins.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-semibold text-teal-800">
            {id ? 'Riwayat pencapaian' : 'Achievements'} ({wins.length})
          </summary>
          {wins.map((s) => (
            <p key={s.id}>
              {s.updates?.at(-1)?.date} · {s.dreamGoal} — {s.updates?.at(-1)?.result}
            </p>
          ))}
        </details>
      )}
      {group && (
        <UpdateForm
          key={group.anchor.id + date + JSON.stringify(group.last)}
          {...props}
          group={group}
          save={(anchor, update) => {
            select(update.status === 'achieved' ? '' : anchor);
            props.save(anchor, update);
          }}
        />
      )}
      {props.uid && <GoalReminder uid={props.uid} lang={lang} />}
    </section>
  );
}

function UpdateForm({
  player,
  group,
  lang,
  date,
  save,
}: Props & { group: ReturnType<typeof goalGroups>[number] }) {
  const id = lang === 'id';
  const { anchor, pending, last, steps, name } = group;
  const today = last?.date === date ? last : undefined;
  const [editing, setEditing] = useState(!today);
  const [status, setStatus] = useState<GoalUpdate['status']>(today?.status ?? 'progress');
  const [result, setResult] = useState(today?.result ?? '');
  const [next, setNext] = useState(today?.next ?? '');
  const done = player.quests.filter((q) => q.completed && steps.some((s) => s.id === q.dreamStepId));
  const previous = anchor.updates?.filter((u) => u.date < date).at(-1);
  const action = pending && (getNextRoadmapAction(pending, lang) || pending.title);
  const win = status === 'achieved';
  const stuck = status === 'blocked';
  const input = 'mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm font-normal';
  return (
    <div className="space-y-2 text-sm text-slate-700">
      <h3 className="text-lg font-bold text-slate-950">{name}</h3>
      <p>
        {steps.filter((s) => s.completed).length}/{steps.length} {id ? 'tahap selesai' : 'stages complete'}
        {done.length > 0 &&
          (id ? ' · Hari ini kamu menyelesaikan ' : ' · Today you finished ') +
            done.map((q) => q.title).join(', ')}
      </p>
      {!editing && today ? (
        <div className="rounded-xl bg-sky-50 p-3">
          <strong>
            {stuck
              ? id
                ? 'Kendala hari ini'
                : 'Today’s blocker'
              : id
                ? 'Progres hari ini'
                : 'Today’s progress'}
          </strong>
          <p>{today.result}</p>
          {today.next && (
            <p>
              {id ? 'Besok kita cek lagi' : 'Tomorrow we’ll revisit'} “{today.next}”.
            </p>
          )}
          <button className="mt-2 font-bold text-sky-800 underline" onClick={() => setEditing(true)}>
            {id ? 'Perbarui progres' : 'Update progress'}
          </button>
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!result.trim()) return;
            save(anchor.id, { date, status, result, next });
            setEditing(false);
          }}
        >
          {previous && (
            <p>
              {previous.date} · {previous.result}
            </p>
          )}
          <p className="font-semibold text-teal-900">
            {previous?.next
              ? (id ? 'Bagaimana kelanjutan rencanamu' : 'How did this plan go') + ' “' + previous.next + '”?'
              : !pending
                ? id
                  ? 'Semua tahap selesai. Apakah hasil yang kamu inginkan sudah tercapai?'
                  : 'All stages are done. Have you reached the actual outcome?'
                : previous?.status === 'blocked'
                  ? id
                    ? 'Kendala terakhir masih terasa? Apa yang sudah berubah?'
                    : 'Is that still in your way? What changed?'
                  : done.length
                    ? id
                      ? 'Setelah tugas tadi, apa yang berubah untuk impianmu?'
                      : 'What changed for your goal after those tasks?'
                    : (id ? 'Bagaimana progresmu dengan' : 'How is this going') + ' “' + action + '”?'}
          </p>
          <div className="flex flex-wrap gap-2">
            {(['progress', 'blocked', 'achieved'] as const).map((v, i) => (
              <button
                key={v}
                type="button"
                aria-pressed={status === v}
                onClick={() => setStatus(v)}
                className="rounded-full border border-teal-200 px-3 py-2 text-teal-900 aria-pressed:bg-teal-700 aria-pressed:text-white"
              >
                {
                  (id
                    ? ['Ada kemajuan', 'Masih terkendala', 'Impian tercapai']
                    : ['Made progress', 'Stuck', 'Goal achieved'])[i]
                }
              </button>
            ))}
          </div>
          <label className="block font-semibold">
            {win
              ? id
                ? 'Hasil nyata apa yang sudah kamu capai?'
                : 'What outcome did you achieve?'
              : stuck
                ? id
                  ? 'Apa yang menghambatmu?'
                  : 'What got in the way?'
                : id
                  ? 'Apa yang berubah hari ini?'
                  : 'What changed today?'}
            <input
              required
              maxLength={240}
              className={input}
              value={result}
              onChange={(e) => setResult(e.target.value)}
            />
          </label>
          {!win && (
            <label className="block font-semibold">
              {stuck
                ? id
                  ? 'Langkah kecil apa yang bisa kamu coba besok?'
                  : 'What smaller step could you try tomorrow?'
                : id
                  ? 'Apa yang mau kamu lanjutkan besok?'
                  : 'What will you continue tomorrow?'}
              <input
                className={input}
                maxLength={160}
                value={next}
                onChange={(e) => setNext(e.target.value)}
              />
            </label>
          )}
          <small className="block text-slate-600">
            {id
              ? 'Catatan tersimpan di profil dan dapat dibaca staf yang berwenang.'
              : 'Updates are stored in your profile and visible to authorized staff.'}
          </small>
          {win && (
            <p>
              {id
                ? 'Setelah dikonfirmasi, impian ini masuk riwayat dan tugas otomatis yang belum selesai dihentikan.'
                : 'Confirming archives this dream and ends unfinished automatic tasks.'}
            </p>
          )}
          <button
            disabled={!result.trim()}
            className="rounded-lg bg-teal-700 px-4 py-2 font-bold text-white disabled:opacity-50"
          >
            {win
              ? id
                ? 'Konfirmasi pencapaian'
                : 'Confirm achievement'
              : id
                ? 'Simpan progres'
                : 'Save progress'}
          </button>
        </form>
      )}
      {!!anchor.updates?.length && (
        <details>
          <summary className="cursor-pointer text-teal-800">
            {id ? 'Riwayat 14 pembaruan terakhir' : 'Last 14 updates'}
          </summary>
          {[...anchor.updates].reverse().map((u) => (
            <p key={u.date}>
              {u.date} · {u.result} {u.next && '→ ' + u.next}
            </p>
          ))}
        </details>
      )}
    </div>
  );
}

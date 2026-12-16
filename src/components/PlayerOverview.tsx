import { useState } from 'react';
import {currentInterview} from '../engine/dreamCoach';
import {
  ArrowRight,
  Check,
  Compass,
  Flame,
  HeartPulse,
  ListChecks,
  Plus,
  Sparkles,
  Coins,
} from 'lucide-react';
import type { Language, PlayerProfile, Quest } from '../types';
import { avatarLevels, avatarProgress } from '../engine/avatarProgress';
import { getActiveStage, getEffectiveStreak } from '../engine/science';
import { getCurrentDreamSteps,getNextRoadmapAction } from '../engine/coaching';
import { LifeStage, milestoneImage } from './homepage/LifeStage';
import './player.css';

const looks = [
  ['Pelajar', 'Learner'],
  ['Penjelajah', 'Explorer'],
  ['Profesional', 'Professional'],
  ['Mobil impian', 'Dream car'],
  ['Keluarga', 'Family'],
];

const outfits = [
  {name: ['Sesuai level', 'By level'], cost: 0, tint: undefined},
  {name: ['Koral', 'Coral'], cost: 50, tint: 0xe25b4b},
  {name: ['Ungu', 'Violet'], cost: 150, tint: 0x7954ca},
  {name: ['Biru laut', 'Ocean'], cost: 300, tint: 0x1374cd},
];

interface Props {
  owner: string;
  onOutfit: (choice: number) => void;
  player: PlayerProfile;
  lang: Language;
  dateKey: string;
  coin: string;
  tasks: () => void;
  dream: () => void;
  add: () => void;
  checkIn: () => void;
  complete: (q: Quest) => void;
}
export function PlayerOverview({ owner, onOutfit, player, lang, dateKey, coin, tasks, dream, add, checkIn, complete }: Props) {
  const id = lang === 'id';
  const { stage, next, fraction } = avatarProgress(player);
  const female = player.gender === 'female';
  const storageKey = 'levelup:outfit:' + owner;
  const [legacyChoice, setChoice] = useState(() => {
    try { return Number(localStorage.getItem(storageKey)); } catch { return 0; }
  });
  const choice = player.outfit ?? legacyChoice;
  const selected = outfits[choice]?.cost <= player.gold ? choice : 0;
  const current = getActiveStage(player);
  const streak = getEffectiveStreak(player.streak, player.lastActiveStreakDate, dateKey);
  const list = player.quests;
  const pending = list.filter((q) => !q.completed);
  const done = list.length - pending.length;
  const allSteps = getCurrentDreamSteps(player);
  const active = allSteps.find(s => !s.completed);
  const prompt=active && currentInterview(player,active,lang);
  const focused = active?.dreamGoal;
  const steps = focused ? allSteps.filter(s => s.dreamGoal === focused) : allSteps;
  const finished = steps.filter((step) => step.completed).length;
  const date = new Date(dateKey + 'T12:00:00').toLocaleDateString(id ? 'id-ID' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return (
    <div className="player-overview">
      <section className="player-hero">
        <div className="player-intro">
          <small>{date}</small>
          <h1>
            {id ? 'Halo' : 'Hello'}, {player.name}!
          </h1>
          <p>
            {player.profession} · {current.title}
          </p>
          <div className="xp-row">
            <strong>Level {player.level}</strong>
            <span>
              {player.exp} / {player.maxExp} EXP
            </span>
          </div>
          <progress aria-label={id ? 'Progres level' : 'Level progress'} value={fraction} max={1} />
          <div className="profile-totals">
            <span>
              <Flame size={18} />
              {streak} {id ? 'hari beruntun' : 'day streak'}
            </span>
            <span>
              <Coins size={18} />
              {player.gold} {coin}
            </span>
          </div>
          <button className="checkin-action" onClick={checkIn}>
            <HeartPulse size={18} />
            {id ? 'Check-in hari ini' : 'Daily check-in'}
          </button>
        </div>
        <figure data-avatar-stage={stage}>
          <LifeStage key={player.gender} stage={stage} female={female} tint={outfits[selected].tint} />
          <figcaption aria-live="polite">
            <Sparkles size={15} />
            {looks[stage][id ? 0 : 1]}
          </figcaption>
        </figure>
        <details className="avatar-unlocks">
          <summary>
            {id ? 'Ubah pakaian · ' : 'Change outfit · '}
            {next
              ? (id ? 'Karakter berikutnya' : 'Next look') +
                ' · ' +
                looks[stage + 1][id ? 0 : 1] +
                ' · Lv. ' +
                next
              : id
                ? 'Semua tampilan terbuka'
                : 'All looks unlocked'}
          </summary>
          <p>
            {id
              ? 'Tampilan mengikuti level akun. Mobil dan keluarga adalah ilustrasi perjalanan karakter.'
              : 'Looks follow your account level. The car and family are illustrations of the character’s story.'}
          </p>
          <fieldset className="mb-4">
            <legend className="text-sm font-bold">{id ? 'Warna pakaian' : 'Outfit color'}</legend>
            <div className="flex flex-wrap gap-2 mt-2">
              {outfits.map(({name, cost, tint}, index) => (
                <button type="button" key={index} aria-pressed={selected === index}
                  disabled={cost > player.gold}
                  className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 aria-pressed:border-teal-700 aria-pressed:ring-1 aria-pressed:ring-teal-700 disabled:opacity-60"
                  onClick={() => {
                    setChoice(index);
                    onOutfit(index);
                    try { localStorage.setItem(storageKey, String(index)); } catch { /* Session only */ }
                  }}>
                  {tint && <span className="size-4 rounded-full" style={{backgroundColor: '#' + tint.toString(16)}} />}
                  {name[id ? 0 : 1]}{cost > player.gold && ' · ' + cost + ' ' + coin}
                </button>
              ))}
            </div>
            <small className="block mt-2">{id ? 'Pilihan mengikuti saldo tanpa memotong koin.' : 'Options follow your balance. No coins spent.'}</small>
          </fieldset>
          <ol>
            {avatarLevels.map((level, i) => (
              <li key={level} aria-current={stage === i ? 'step' : undefined}>
                <img loading="lazy" src={milestoneImage(i, female)} alt="" />
                <b>Lv. {level}</b>
                {looks[i][id ? 0 : 1]}
              </li>
            ))}
          </ol>
        </details>
      </section>
      <section className="today-board">
        <div className="today-heading">
          <h2>
            <ListChecks size={22} />
            {id ? 'Fokus hari ini' : 'Today’s focus'}
          </h2>
          <button onClick={add} aria-label={id ? 'Tambah tugas hari ini' : 'Add task for today'}>
            <Plus size={20} />
          </button>
        </div>
        {list.length > 0 ? (
          <>
            <p>
              {done} {id ? 'dari' : 'of'} {list.length} {id ? 'tugas selesai' : 'tasks completed'}
            </p>
            <ul>
              {[...pending, ...list.filter((q) => q.completed)].slice(0, 3).map((q) => (
                <li key={q.id}>
                  <button disabled={q.completed} onClick={() => complete(q)}>
                    <span>{q.completed && <Check size={15} />}</span>
                    <strong>{q.title}</strong>
                    <ArrowRight size={16} />
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="no-plan">
            <p>
              {id
                ? 'Belum ada tugas hari ini. Mulai dengan satu hal yang ingin kamu selesaikan.'
                : 'No tasks yet. Start with one thing you want to finish.'}
            </p>
            <button onClick={add}>
              <Plus size={17} />
              {id ? 'Buat tugas pertama' : 'Create your first task'}
            </button>
          </div>
        )}
        <button className="task-list-link" onClick={tasks}>
          {id ? 'Lihat semua tugas' : 'View all tasks'}
          <ArrowRight size={16} />
        </button>
        <button className="goal-link" onClick={dream}>
          <Compass />
          <span>
            <small>
              {prompt ? (id?'Lanjut ngobrol dengan Coach':'Continue with Coach') : id ? 'Peta Impian' : 'Dream Map'}
              {steps.length > 0 && ` · ${finished}/${steps.length}`}
            </small>
            <strong>{prompt?.text || (active && getNextRoadmapAction(active,lang)) || focused || (allSteps.length ? allSteps[0].dreamGoal || player.goal : '') || (id ? 'Tentukan tujuanmu' : 'Choose your goal')}</strong>
          </span>
          <ArrowRight size={17} />
        </button>
      </section>
    </div>
  );
}

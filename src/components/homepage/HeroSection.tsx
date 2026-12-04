import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Pause, Play, Video, X } from 'lucide-react';
import type { Language } from '../../types';
import { brandPhilosophy } from '../../data/brand';
import { HERO_PLAYER_EMBED_URL, HERO_YOUTUBE_WATCH_URL } from '../../data/homepageContent';
import { aspirations, localized } from '../../data/publicGrowthCopy';
import { trackHomepageEvent } from '../../services/homepageEvents';

export function HeroSection({ lang, onStartJourney }: { lang: Language; onStartJourney: () => void }) {
  const isId = lang === 'id';
  const video = useRef<HTMLDialogElement>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [phrase, setPhrase] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = (event: MediaQueryListEvent) => setPlaying(!event.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setPhrase((value) => (value + 1) % aspirations.length), 4800);
    return () => window.clearInterval(timer);
  }, [playing]);

  return (
    <section id="beranda" className="scroll-mt-20 border-b border-white/10 bg-[radial-gradient(ellipse_at_top_right,#243c36,transparent_58%)]">
      <div className="mx-auto grid max-w-7xl items-center gap-7 px-5 pb-8 pt-10 sm:px-8 sm:py-16 lg:grid-cols-[1.4fr_1fr] lg:gap-18">
        <div className="min-w-0 space-y-4 sm:space-y-6">
          <p lang="en" className="text-xs font-semibold tracking-[0.2em] text-emerald-200">YOUR PERSONAL GROWTH COMPANION</p>
          <h1 lang="en" className="max-w-3xl font-hud text-[clamp(2.9rem,7vw,6.1rem)] font-bold leading-[0.98] tracking-[-.045em] text-white">
            Become who you <span className="text-amber-200">want to be.</span>
          </h1>
          <p className="max-w-lg text-lg font-semibold leading-snug text-white sm:text-xl">
            {isId ? 'Satu langkah lebih dekat dengan dirimu yang kamu impikan.' : 'One step closer to the person you want to become.'}
          </p>
          <p className="max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
            {isId
              ? 'Wujudkan impianmu, bangun kebiasaan baik, kembangkan keterampilan, dan rawat dirimu lewat langkah kecil bersama Level Up.'
              : 'Make room for your goals, build habits, learn new skills, and take care of yourself one small step at a time with Level Up.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="growth-primary" onClick={() => {
              trackHomepageEvent('hero_cta_clicked', { location: 'hero', action: 'register' });
              onStartJourney();
            }}>
              {isId ? 'Mulai Perjalananku' : 'Start My Journey'} <ArrowRight size={17} aria-hidden />
            </button>
            <a className="growth-secondary" href="#how-it-works">
              {isId ? 'Lihat Cara Kerjanya' : 'See How It Works'} <ArrowDown size={17} aria-hidden />
            </a>
          </div>
          <p lang="en" className="text-sm text-slate-300">{brandPhilosophy}</p>
        </div>
        <div className="relative isolate overflow-hidden rounded-[2rem] border border-white/15 bg-[#18312b] px-6 py-8 text-white sm:min-h-64 sm:px-9">
          <div aria-hidden className="pointer-events-none absolute -right-24 -top-28 size-80 rounded-full border-[40px] border-emerald-100/8 ring-[32px] ring-emerald-100/5" />
          <div className="relative flex items-center justify-between gap-4">
            <p className="text-sm text-emerald-100">{isId ? 'Hari ini, aku ingin…' : 'Today, I want to…'}</p>
            <button type="button" onClick={() => setPlaying((value) => !value)}
              aria-label={playing ? (isId ? 'Jeda rotasi inspirasi' : 'Pause rotating aspirations') : (isId ? 'Putar inspirasi' : 'Play rotating aspirations')}
              className="grid size-10 shrink-0 place-items-center rounded-full border border-white/20 text-emerald-100 hover:bg-white/10">
              {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
            </button>
          </div>
          <div className="relative mt-3 grid min-h-[3.1em] items-start font-hud text-2xl font-bold leading-tight sm:text-4xl">
            {aspirations.map((item) => <span key={item[0]} className="invisible col-start-1 row-start-1" aria-hidden>{localized(lang, item)}.</span>)}
            <span className="col-start-1 row-start-1">{localized(lang, aspirations[phrase])}.</span>
          </div>
          <button type="button" onClick={() => { setVideoOpen(true); video.current?.showModal(); }}
            className="relative mt-5 inline-flex min-h-11 items-center gap-2 text-sm text-emerald-100 underline underline-offset-4">
            <Video size={17} aria-hidden /> {isId ? 'Tonton video perkenalan' : 'Watch the introduction'}
          </button>
        </div>
      </div>
      <dialog ref={video} onClose={() => setVideoOpen(false)} aria-label={isId ? 'Video perkenalan Level Up' : 'Level Up introduction'}
        className="m-auto w-11/12 max-w-4xl rounded-2xl bg-slate-950 p-4 text-white backdrop:bg-black/70">
        <div className="mb-2 flex items-center justify-between gap-3">
          <a href={HERO_YOUTUBE_WATCH_URL} target="_blank" rel="noopener noreferrer" className="text-sm underline">{isId ? 'Buka di YouTube' : 'Open on YouTube'}</a>
          <button type="button" className="grid size-10 place-items-center rounded-lg border border-white/25" aria-label={isId ? 'Tutup video' : 'Close video'} onClick={() => video.current?.close()}><X size={18} aria-hidden /></button>
        </div>
        {videoOpen && <iframe title={isId ? 'Video perkenalan Level Up' : 'Level Up introduction'} src={HERO_PLAYER_EMBED_URL} className="aspect-video w-full rounded-lg" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />}
      </dialog>
    </section>
  );
}

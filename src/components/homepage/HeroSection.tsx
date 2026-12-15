import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ExternalLink, Play, Pause } from 'lucide-react';
import type { Language } from '../../types';
import { HERO_PLAYER_EMBED_URL, HERO_YOUTUBE_WATCH_URL } from '../../data/homepageContent';
import { trackHomepageEvent } from '../../services/homepageEvents';

const chapters = {
  id: [
    [
      'Awal',
      'Become who you want to be.',
      'Semuanya berawal di kamar ini.',
      'Di buku ini kamu menggambar mobil impianmu. Sketsa itu menjadi awal portofolio yang membawamu ke pekerjaan pertama.',
    ],
    [
      'Kantor',
      'Hari pertama di kantor.',
      'Dari buku sketsa ke meja kerja.',
      'Sketsamu menarik perhatian sebuah studio. Kini kamu merancang kampanye untuk klien pertama dan menyiapkan presentasi bersama tim.',
    ],
    [
      'Karier',
      'Kini kamu memimpin.',
      'Dulu kamu duduk di antara peserta. Sekarang kamu yang mempresentasikan ide.',
      'Klien menyukai idemu. Setelah bertahun-tahun membangun studio bersama tim, kamu membuka lagi buku sketsa lama.',
    ],
    [
      'Mobil sport',
      'Di balik kemudi.',
      'Mobil yang dulu kamu gambar kini kamu kendarai.',
      'Kamu menyusuri pantai dalam perjalanan pulang. Di rumah, ada yang menunggu untuk mendengar cerita harimu.',
    ],
    [
      'Keluarga',
      'Waktunya pulang.',
      'Ada tangan kecil yang menunggumu.',
      'Sebelum berangkat membuka studio baru, kamu menutup laptop dan menghabiskan sore bersama keluarga.',
    ],
    [
      'Bandara',
      'Terbang lebih jauh.',
      'Jet pribadi sudah menunggu di landasan.',
      'Di dalam koper ada buku sketsa yang sama. Kamu membawanya untuk bertemu tim baru di kota berikutnya.',
    ],
    [
      'Di udara',
      'Dari kamar ke awan.',
      'Perjalananmu sendiri mau dibawa ke mana?',
      'Karier, keluarga, atau impian yang sama sekali berbeda. Pilih tujuan yang berarti bagimu dan mulai dari satu langkah kecil.',
    ],
  ],
  en: [
    [
      'Beginning',
      'Become who you want to be.',
      'It all starts in this room.',
      'You sketch your dream car. That drawing starts the portfolio that lands you your first job.',
    ],
    [
      'Office',
      'Your first day at work.',
      'From sketchbook to office desk.',
      'A studio noticed your sketches. Now you and your team are preparing a pitch for your first client.',
    ],
    [
      'Career',
      'Now you lead.',
      'You used to be in the audience. Today you are presenting.',
      'The client loves your idea. After years of building your studio, you open your old sketchbook again.',
    ],
    [
      'Sports car',
      'Behind the wheel.',
      'You’re driving the sports car you once drew.',
      'You follow the coast home. Someone is waiting to hear about your day.',
    ],
    [
      'Family',
      'Time to go home.',
      'A little hand is waiting for yours.',
      'Before leaving to open a new studio, you close your laptop and spend the afternoon with family.',
    ],
    [
      'Airport',
      'Going further.',
      'A private jet awaits on the runway.',
      'That same sketchbook is in your suitcase. You’re bringing it to meet your new team in another city.',
    ],
    [
      'In flight',
      'Above the clouds.',
      'Where will your own journey take you?',
      'Career, family, or a completely different dream. Choose a goal that matters to you and take one small step.',
    ],
  ],
};

function Teaser({ isId }: { isId: boolean }) {
  const box = useRef<HTMLElement>(null);
  const [play, setPlay] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPlay(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <section ref={box} id="teaser" className="film scroll-mt-16">
      <div>
        {play && (
          <iframe
            title={isId ? 'Teaser Level Up' : 'Level Up teaser'}
            src={HERO_PLAYER_EMBED_URL}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        )}
      </div>
      <footer className="growth-wrap flex justify-between py-4">
        <a href={HERO_YOUTUBE_WATCH_URL} target="_blank" rel="noopener noreferrer">
          YouTube <ExternalLink size={15} />
        </a>
        <a href="#preview">
          {isId ? 'Coba dasbor' : 'Try dashboard'} <ArrowDown size={16} />
        </a>
      </footer>
    </section>
  );
}

export function HeroSection({ lang, onStartJourney }: { lang: Language; onStartJourney: () => void }) {
  const isId = lang === 'id';
  const story = chapters[isId ? 'id' : 'en'];
  const [active, setActive] = useState(0);
  const [light, setLight] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (light) return;
    const surface = canvas.current!;
    let world: ReturnType<typeof import('./world').createWorld> | undefined;
    let frame = 0,
      visible = false,
      disposed = false,
      last = -100;
    function tick(now: number) {
      if (!visible || disposed || !world) return;
      if (now - last >= 32) {
        world.draw(progressRef.current, now / 1000);
        last = now;
        setReady(true);
      }
      frame = requestAnimationFrame(tick);
    }
    function lost() {
      setReady(false);
      setLight(true);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) frame = requestAnimationFrame(tick);
    });
    surface.addEventListener('webglcontextlost', lost);
    import('./world')
      .then(({ createWorld }) => {
        if (disposed) return;
        world = createWorld(surface);
        observer.observe(surface);
      })
      .catch(() => {
        if (!disposed) lost();
      });
    return () => {
      disposed = true;
      observer.disconnect();
      cancelAnimationFrame(frame);
      surface.removeEventListener('webglcontextlost', lost);
      world?.dispose();
    };
  }, [light]);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing || !ready || light) return;
    const pages = Array.from(root.current!.querySelectorAll('article'));
    const start = progressRef.current > 5.98 ? 0 : progressRef.current;
    let frame = 0,
      previous = performance.now(),
      elapsed = 0;
    const stop = () => setPlaying(false);
    function run(now: number) {
      if (!document.hidden) elapsed += Math.max(0, Math.min(150, now - previous));
      previous = now;
      const pos = elapsed / 4300 + start;
      const page = Math.min(Math.floor(pos), 6);
      const from = pages[page];
      const next = pages[page + 1];
      const y = from.getBoundingClientRect().top;
      const distance = next ? next.getBoundingClientRect().top - y : 0;
      const fraction = Math.max(0, (pos - page - 0.45) / 0.55);
      const delta = y - parseFloat(getComputedStyle(from).scrollMarginTop) + distance * fraction;
      window.scrollTo({ top: window.scrollY + delta, behavior: 'instant' });
      if (pos >= 6.52) {
        stop();
        return;
      }
      frame = requestAnimationFrame(run);
    }
    const interrupts = ['wheel', 'touchmove', 'keydown', 'pointerdown'];
    function interrupt(event: Event) {
      if (event.target instanceof Element && event.target.closest('.play-story')) return;
      stop();
    }
    interrupts.forEach((name) => window.addEventListener(name, interrupt, { passive: true }));
    frame = requestAnimationFrame(run);
    return () => {
      cancelAnimationFrame(frame);
      interrupts.forEach((name) => window.removeEventListener(name, interrupt));
    };
  }, [playing, ready, light]);
  const rail = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current!;
    const pages = Array.from(el.querySelectorAll('article'));
    let frame = 0;
    function update() {
      frame = 0;
      const margin = parseFloat(getComputedStyle(pages[0]).scrollMarginTop);
      const positions = pages.map((page) => page.getBoundingClientRect().top - margin);
      const index = Math.max(0, positions.filter((top) => top <= 0).length - 1);
      const distance = positions[index + 1] - positions[index];
      const progress = index + (distance ? Math.max(0, -positions[index] / distance) : 0);
      progressRef.current = progress;
      setActive(Math.round(progress));
      el.style.setProperty('--progress', (progress / (pages.length - 1)) * 100 + '%');
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    window.addEventListener('scroll', schedule, { passive: true });
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const nav = rail.current!;
    const button = nav.children[active] as HTMLElement;
    nav.scrollLeft = button.offsetLeft - (nav.clientWidth - button.offsetWidth) / 2;
  }, [active]);

  function jump(i: number) {
    setPlaying(false);
    root.current?.querySelectorAll('article')[i].scrollIntoView({ behavior: light ? 'instant' : 'smooth' });
  }
  function start() {
    trackHomepageEvent('hero_cta_clicked', { location: 'hero', action: 'register' });
    onStartJourney();
  }
  return (
    <>
      <section ref={root} id="beranda" className="journey scroll-mt-16">
        <div className="chapter-bar">
          <div className="growth-wrap">
            <nav ref={rail} aria-label={isId ? 'Bab perjalanan' : 'Chapters'}>
              {story.map(([name], i) => (
                <button key={i} aria-current={active === i ? 'step' : undefined} onClick={() => jump(i)}>
                  <b>0{i + 1}</b>
                  {name}
                </button>
              ))}
            </nav>
            <button
              onClick={() => {
                setReady(false);
                setLight(!light);
              }}
            >
              {light
                ? isId
                  ? 'Aktifkan animasi'
                  : 'Enable motion'
                : isId
                  ? 'Kurangi animasi'
                  : 'Reduce motion'}
            </button>
          </div>
        </div>
        <div className="growth-wrap journey-grid">
          <figure className={light ? 'still' : ''}>
            {(!ready || light) && <img alt={story[active][0]} src={`/journey-${active}.webp`} />}
            <canvas ref={canvas} aria-hidden style={{ opacity: ready && !light ? 1 : 0 }} />
            <figcaption>
              <b>0{active + 1}</b>
              {story[active][0]}
              <hr />
              {ready && !light ? (
                <button className="play-story" onClick={() => setPlaying((v) => !v)}>
                  {playing ? <Pause size={14} /> : <Play size={14} />}
                  {playing ? (isId ? 'Jeda' : 'Pause') : isId ? 'Putar perjalanan' : 'Play journey'}
                </button>
              ) : isId ? (
                'Ilustrasi'
              ) : (
                'Illustration'
              )}
            </figcaption>
          </figure>
          <div>
            {story.map(([name, title, lead, description], i) => {
              const Heading = i === 0 ? 'h1' : 'h2';
              return (
                <article key={i}>
                  <small>
                    {i === 0
                      ? isId
                        ? 'Perjalanan pengembangan diri'
                        : 'Personal growth journey'
                      : `Level 0${i + 1} · ${name}`}
                  </small>
                  <Heading>{title}</Heading>
                  <strong>{lead}</strong>
                  <p>{description}</p>
                  <div className="flex flex-wrap gap-2">
                    {(i === 0 || i === story.length - 1) && (
                      <button className="primary" onClick={start}>
                        {isId ? 'Mulai Perjalananku' : 'Start My Journey'}
                        <ArrowRight size={15} />
                      </button>
                    )}
                    {i < story.length - 1 ? (
                      <button onClick={() => jump(i + 1)}>
                        {i === 0 ? (isId ? 'Jelajahi perjalanan' : 'Explore journey') : story[i + 1][0]}
                        <ArrowDown size={15} />
                      </button>
                    ) : (
                      <a href="#teaser">
                        {isId ? 'Tonton teaser' : 'Watch teaser'} <ArrowDown size={15} />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
      <Teaser isId={isId} />
    </>
  );
}

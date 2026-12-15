import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ExternalLink, X, Compass, HeartPulse, PencilRuler, BriefcaseBusiness, Store, Wallet, HandHeart, ChevronDown, Sun, Sprout, Users, Rocket } from 'lucide-react';
import type { Language } from '../types';
import { brandName, brandPromise, sociopreneurPhilosophy } from '../data/brand';
import { ECOSYSTEM_NODES } from '../data/homepageContent';
import { growthDimensions, growthFaq, growthFeatures, growthPersonas, growthSteps, localized } from '../data/publicGrowthCopy';
import { trackHomepageEvent } from '../services/homepageEvents';
import { PublicNavbar } from './homepage/PublicNavbar';
import { HeroSection } from './homepage/HeroSection';
import { featureAvailability, ProductPreview } from './homepage/ProductPreview';
import './homepage/growth-home.css';

interface LandingHomepageProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onOpenAuth: (mode: 'login' | 'register', personaId?: string) => void;
}

const dimensionIcons=[Compass, HeartPulse, PencilRuler, BriefcaseBusiness, Store, Wallet, HandHeart]
const stepIcons=[Sun,Sprout,Rocket,Users]
type Information = 'partners' | 'privacy' | 'terms';

export function LandingHomepage({ lang, onChangeLang, onOpenAuth }: LandingHomepageProps) {
  const isId = lang === 'id';
  const [information, setInformation] = useState<Information>('partners');
  const dialog = useRef<HTMLDialogElement>(null);
  const links = ECOSYSTEM_NODES;
  const informationLabels = {
    partners: isId ? 'Kolaborasi & kemitraan' : 'Collaboration & partnerships',
    privacy: isId ? 'Kebijakan privasi' : 'Privacy policy',
    terms: isId ? 'Ketentuan penggunaan' : 'Terms of use',
  };
  const startLabel = isId ? 'Mulai Perjalananku' : 'Start My Journey';

  useEffect(() => {
    trackHomepageEvent('homepage_view', { lang });
  }, [lang]);

  function openInformation(type: Information) {
    setInformation(type);
    dialog.current?.showModal();
  }

  return (
    <div className="growth-home min-h-screen bg-white text-slate-900">
      <PublicNavbar lang={lang} onChangeLang={onChangeLang} onOpenAuth={(mode) => onOpenAuth(mode)} />
      <main>
        <HeroSection lang={lang} onStartJourney={() => onOpenAuth('register')} />
        <ProductPreview lang={lang} />

        <section id="tentang" className="growth-section bg-white text-slate-950">
          <div className="growth-wrap">
            <p className="mb-3 text-sm font-semibold text-emerald-900">{isId ? 'Apa yang ingin kamu kembangkan?' : 'What do you want to improve?'}</p>
            <h2 className="growth-heading">{isId ? 'Pilih arah pertumbuhanmu.' : 'Choose your focus.'}</h2>
            <p className="mt-4 max-w-2xl text-slate-700">{isId ? 'Pilih satu bagian kehidupan yang ingin kamu kembangkan. Kamu bisa mengeksplorasi yang lain kapan pun kamu siap.' : 'Choose one area you want to work on. Explore the others whenever you are ready.'}</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Object.entries(growthDimensions).map(([key, [titleId, titleEn, descriptionId, descriptionEn]],i) => {const Icon=dimensionIcons[i]; return (
                <li key={key}><Icon size={25} aria-hidden/><div>
                  <h3 className="font-hud text-xl font-bold text-emerald-950">{isId ? titleId : titleEn}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{isId ? descriptionId : descriptionEn}</p></div>
                </li>
              )})}
            </ul>
          </div>
        </section>

        <section id="how-it-works" className="growth-section bg-amber-50 text-slate-950">
          <div className="growth-wrap">
            <h2 lang="en" className="growth-heading">Big Dreams. Small Steps.</h2>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {growthSteps.map((step, index) => {const Icon=stepIcons[index];return (
                <li key={step.title[0]} className="rounded-2xl border border-emerald-950/15 bg-white/65 p-5">
                  <span className="grid size-9 place-items-center rounded-full bg-sky-50 text-sm font-semibold text-slate-900" aria-hidden><Icon size={23}/></span>
                  <h3 className="mt-4 font-hud text-xl font-bold">{localized(lang, step.title)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{localized(lang, step.description)}</p>
                </li>
              )})}
            </ol>
          </div>
        </section>

        <section id="fitur" className="growth-section bg-white text-slate-950">
          <div className="growth-wrap">
            <h2 className="growth-heading">{isId ? 'Alat untuk langkah berikutnya.' : 'Tools for your next step.'}</h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {growthFeatures.filter(({ id }) => id !== 'dashboard' && id !== 'progress').map((feature) => {
                const status = featureAvailability(lang, feature);
                return (
                  <details key={feature.id}>
                    <summary className="flex flex-wrap items-center gap-2">
                      <h3 className="font-hud text-xl font-bold text-emerald-950">{localized(lang, feature.title)}</h3>
                      {status && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-950">{status}</span>}
                    <ChevronDown size={18}/></summary>
                    <p className="mt-3 text-sm font-semibold">{localized(lang, feature.benefit)}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">{localized(lang, feature.description)}</p>
                  </details>
                );
              })}
            </div>
          </div>
        </section>

        <section id="perjalanan" className="growth-section border-y border-white/10 bg-sky-50">
          <div className="growth-wrap grid gap-8 lg:grid-cols-[1fr_0.8fr] lg:items-center">
            <div>
              <h2 className="growth-heading">{isId ? 'Apa yang ingin kamu coba?' : 'There is still so much you can do.'}</h2>
              <p className="mt-4 max-w-xl leading-relaxed text-slate-700">{isId ? 'Mungkin ada hal yang belum sempat kamu mulai di tengah kesibukan. Kemampuan yang ingin kamu latih, waktu istirahat yang ingin kamu jaga, atau ide lama yang ingin kamu coba. Satu langkah kecil bisa menjadi awalnya.' : 'Between everyday commitments, there may be something you have wanted to start. A skill to practice, time to rest, or an idea you have kept on the shelf. One small step can be a beginning.'}</p>
              <button type="button" className="growth-primary mt-6" onClick={() => {
                trackHomepageEvent('journey_cta_clicked', { location: 'growth_journey' });
                onOpenAuth('register');
              }}>{startLabel} <ArrowRight size={17} aria-hidden /></button>
            </div>
            <ul className="divide-y divide-sky-100 rounded-3xl border border-white/15 bg-white px-5 sm:px-7">
              {[
                ['Potensi apa yang ingin aku kembangkan?', 'What part of myself do I want to develop?'],
                ['Kemampuan apa yang ingin aku pelajari?', 'What skill would I like to learn?'],
                ['Kehidupan seperti apa yang ingin aku bangun?', 'What kind of life do I want to build?'],
                ['Apa yang selama ini ingin aku ciptakan?', 'What have I wanted to create?'],
                ['Hal baik apa yang ingin aku bagikan?', 'What good thing would I like to share?'],
              ].map(([id, en]) => <li key={id} className="py-4 text-sm leading-relaxed text-slate-700">{isId ? id : en}</li>)}
            </ul>
          </div>
        </section>

        <section className="growth-section bg-white text-slate-950">
          <div className="growth-wrap">
            <h2 className="growth-heading">{isId ? 'Mulai dari peranmu hari ini.' : 'Made for your life.'}</h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {growthPersonas.map((persona) => (
                <article key={persona.id} className="flex flex-col items-start rounded-2xl border border-emerald-950/12 bg-white p-5">
                  <h3 className="font-hud text-xl font-bold text-emerald-950">{localized(lang, persona.title)}</h3>
                  <p className="mb-4 mt-2 text-sm leading-relaxed text-slate-700">{localized(lang, persona.description)}</p>
                  <button type="button" className="mt-auto inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-emerald-900 underline-offset-4 hover:underline" onClick={() => {
                    trackHomepageEvent('persona_selected', { persona_id: persona.preset ?? persona.id, persona_title: localized(lang, persona.title) });
                    onOpenAuth(persona.returning ? 'login' : 'register', persona.preset);
                  }}>
                    {persona.returning ? (isId ? 'Masuk kembali' : 'Sign back in') : (isId ? 'Mulai dari sini' : 'Start here')} <ArrowRight size={15} aria-hidden />
                    <span className="sr-only"> · {localized(lang, persona.title)}</span>
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="growth-section bg-amber-50 text-slate-950">
          <div className="growth-wrap">
            <h2 lang="en" className="growth-heading">When you grow, good things can grow with you.</h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-slate-700">{isId ? 'Keterampilan yang kamu pelajari bisa membantu timmu. Ide kecilmu bisa menjawab kebutuhan seseorang. Kalau ingin berbagi manfaat, kamu bisa mulai dari sesuatu yang kamu sukai.' : 'A skill you learn could help your team. A small idea might meet someone’s need. If you want to give back, you can start with something you enjoy.'}</p>
            <p lang="en" className="mt-4 text-sm font-semibold text-emerald-950">{sociopreneurPhilosophy}</p>
          </div>
        </section>

        <section id="ekosistem" className="growth-section bg-white text-slate-950">
          <div className="growth-wrap">
            <h2 className="growth-heading">{isId ? 'Ekosistem Sociopreneur' : 'The Sociopreneur ecosystem'}</h2>
            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              <article className="rounded-2xl border border-emerald-950/12 bg-white p-5">
                <h3 className="font-hud text-xl font-bold">Level Up</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{isId ? 'Teman untuk perkembangan pribadimu.' : 'A companion for your personal growth.'}</p>
              </article>
              {links.map((link, index) => (
                <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="block rounded-2xl border border-emerald-950/12 bg-white p-5 hover:border-emerald-800" onClick={() => trackHomepageEvent('ecosystem_clicked', { platform: link.name })}>
                  <h3 className="flex items-center gap-2 font-hud text-xl font-bold">{link.name} <ExternalLink size={15} aria-hidden /></h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{index === 0
                    ? (isId ? 'Jelajahi kewirausahaan sosial dan peluang usaha.' : 'Explore social entrepreneurship and business opportunities.')
                    : (isId ? 'Jelajahi pelayanan, iman, dan kesempatan berkontribusi.' : 'Explore service, faith, and ways to contribute.')}</p>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section id="kolaborasi" className="growth-section border-y border-emerald-950/12 bg-sky-50 text-slate-950">
          <div className="growth-wrap grid gap-6 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
            <div>
              <h2 className="growth-heading">{isId ? 'Mari berkolaborasi.' : 'Make room for more people to grow.'}</h2>
              <p className="mt-4 max-w-2xl leading-relaxed text-slate-700">{isId ? 'Kami mengundang sekolah, perusahaan, komunitas, mentor, dan organisasi sosial untuk menjajaki cara mendukung pembelajaran dan peluang kerja. Kami ingin memahami hasilnya lewat praktik yang berulang, karya yang dibuat, dan kesempatan yang terbuka.' : 'We invite schools, employers, communities, mentors, and nonprofits to explore ways to support learning and work opportunities. We want to understand the results through continued practice, work people create, and opportunities that open up.'}</p>
            </div>
            <div className="lg:justify-self-end"><button className="growth-primary" type="button" onClick={() => {
              trackHomepageEvent('partnership_cta_clicked', { location: 'partnership_section' });
              openInformation('partners');
            }}>{isId ? 'Jajaki kemitraan' : 'Explore a partnership'} <ArrowRight size={17} aria-hidden /></button></div>
          </div>
        </section>

        <section id="faq" className="growth-section bg-white text-slate-950">
          <div className="growth-wrap">
            <h2 className="growth-heading">{isId ? 'Pertanyaan umum' : 'Frequently asked questions'}</h2>
            <div className="mt-7 max-w-3xl divide-y divide-emerald-950/15 rounded-2xl border border-emerald-950/15 bg-white px-5">
              {growthFaq.map(({ q, a }) => <details key={q[0]} className="py-4">
                <summary className="cursor-pointer font-semibold">{localized(lang, q)}</summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{localized(lang, a)}</p>
              </details>)}
            </div>
          </div>
        </section>

        <section className="growth-section finish bg-sky-50">
          <div className="growth-wrap">
            <h2 lang="en" className="growth-heading">Your next chapter starts here.</h2>
            <p className="mt-4 max-w-xl text-slate-700">{isId ? 'Pilih tujuanmu. Temukan ritmemu. Nikmati perjalananmu.' : 'Choose your goal. Find your pace. Enjoy the journey.'}</p>
            <button className="growth-primary mt-6" type="button" onClick={() => {
              trackHomepageEvent('final_cta_clicked', { location: 'final_cta', action: 'register' });
              onOpenAuth('register');
            }}>{startLabel} <ArrowRight size={17} aria-hidden /></button>
            <p lang="en" className="mt-4 text-sm text-slate-600">Small steps today. Meaningful possibilities tomorrow.</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/15">
        <div className="growth-wrap flex flex-wrap items-center justify-between gap-5 py-7 text-sm text-slate-700">
          <div><p className="font-semibold">© {new Date().getFullYear()} {brandName}</p><p lang="en" className="mt-1 text-xs text-slate-600">{brandPromise}</p></div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <a className="underline-offset-4 hover:underline" href="#faq">FAQ</a>
            {(Object.keys(informationLabels) as Information[]).map((type) => (
              <button key={type} type="button" className="underline-offset-4 hover:underline" onClick={() => openInformation(type)}>{informationLabels[type]}</button>
            ))}
          </div>
        </div>
      </footer>

      <dialog ref={dialog} aria-labelledby="growth-info-title" className="m-auto max-h-[85dvh] w-[min(34rem,calc(100%-2rem))] rounded-2xl border border-slate-200 bg-white p-5 text-slate-950 shadow-2xl backdrop:bg-slate-950/70 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <h2 id="growth-info-title" className="font-hud text-xl font-bold">{informationLabels[information]}</h2>
          <button type="button" className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200" aria-label={isId ? 'Tutup dialog' : 'Close dialog'} onClick={() => dialog.current?.close()}><X size={18} aria-hidden /></button>
        </div>
        {information === 'partners' && (
          <div className="mt-4 space-y-3 text-sm leading-relaxed">
            <p>{isId ? 'Untuk kemitraan, program pelatihan, komunitas, atau menjadi mentor, gunakan portal resmi berikut.' : 'For partnerships, training programs, community, or mentoring, use these official portals.'}</p>
            {links.map((link) => <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 font-semibold hover:border-emerald-800" onClick={() => trackHomepageEvent('partnership_cta_clicked', { channel: link.name })}>{link.name} <ExternalLink size={15} aria-hidden /></a>)}
          </div>
        )}
        {information === 'privacy' && (
          <div className="mt-4 space-y-3 text-sm leading-relaxed">
            <p>{isId ? 'Catatan jurnal, refleksi, mood, tidur, dan jadwal kalender adalah data pribadi akunmu. Data ini tidak dibagikan secara otomatis kepada mentor, admin, atau platform lain.' : 'Journal entries, reflections, mood, sleep, and calendar details are private to your account. They are not automatically shared with mentors, administrators, or other platforms.'}</p>
            <p>{isId ? 'Kamu bisa meninjau batas akses data Level Up Coach melalui Pengaturan → Privasi setelah masuk.' : 'After you sign in, you can review what data Level Up Coach can access under Settings → Privacy.'}</p>
          </div>
        )}
        {information === 'terms' && (
          <div className="mt-4 space-y-3 text-sm leading-relaxed">
            <p>{isId ? 'Pengguna bertanggung jawab atas keakuratan informasi akun dan bukti karya yang diunggah ke portofolio.' : 'You are responsible for the accuracy of your account information and the work evidence you upload to your portfolio.'}</p>
            <p>{isId ? 'Growth Coins dan poin aktivitas merupakan alat gamifikasi dalam aplikasi. Ketentuan untuk hadiah atau penukaran yang tersedia ditampilkan pada fitur terkait.' : 'Growth Coins and activity points are in-app gamification tools. Terms for available rewards or redemptions are shown in the relevant feature.'}</p>
          </div>
        )}
      </dialog>
    </div>
  );
}

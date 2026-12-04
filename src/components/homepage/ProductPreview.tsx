import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { Language } from '../../types';
import { growthFeatures, localized, previewActivities } from '../../data/publicGrowthCopy';
import { calculateHppAndPricing } from '../../engine/v2/studioCalculators';
import { trackHomepageEvent } from '../../services/homepageEvents';

const modules = ['dashboard', 'dream', 'daily', 'progress', 'gym', 'agnes', 'academy', 'studio'];

export function featureAvailability(lang: Language, feature: (typeof growthFeatures)[number]) {
  if (feature.planned) return localized(lang, ['Segera Hadir', 'Coming soon']);
  if (feature.flag) return localized(lang, ['Akses sesuai peluncuran', 'Rollout-dependent access']);
  return null;
}

export function ProductPreview({ lang }: { lang: Language }) {
  const [selected, setSelected] = useState('dashboard');
  const [cost, setCost] = useState(18000);
  const [margin, setMargin] = useState(35);
  const [done, setDone] = useState<number[]>([]);
  const feature = growthFeatures.find(({ id }) => id === selected) ?? growthFeatures[0];
  const status = featureAvailability(lang, feature);
  const isId = lang === 'id';
  const pricing = calculateHppAndPricing({ batchUnits: 1, directMaterials: [{ name: 'sample', amountIdr: cost }], directLabor: [], overheadCosts: [], targetMarginPct: margin });
  const money = new Intl.NumberFormat(isId ? 'id-ID' : 'en-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
  const sample: Record<string, [string, string]> = {
    dream: ['Impian: punya waktu untuk membaca. Langkah awal: pilih satu buku dan tandai waktu yang terasa pas.', 'Goal: make time to read. First step: choose a book and find a time that works.'],
    gym: ['Contoh catatan latihan: jalan santai 20 menit, lalu catat bagaimana tubuhmu terasa.', 'Sample session: take a 20-minute walk, then note how your body feels.'],
    agnes: ['Contoh pemecahan langkah: pilih satu buku, baca beberapa halaman, lalu catat satu hal yang kamu ingat.', 'Sample breakdown: choose one book, read a few pages, and note one thing you remember.'],
    academy: ['Contoh pembelajaran: pilih topik, kerjakan latihan, dan catat hal yang bisa kamu terapkan.', 'Sample learning flow: choose a topic, practice, and note what you could apply.'],
    studio: ['Contoh uji ide: tanya satu calon pelanggan tentang kebutuhan mereka sebelum membuat prototipe.', 'Sample idea test: ask a potential customer about their needs before building a prototype.'],
  };

  return (
    <section id="preview" className="growth-section bg-[#edf2e9] text-slate-900">
      <div className="growth-wrap">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <h2 className="growth-heading">{isId ? 'Lihat seperti apa langkah pertamamu.' : 'See what a first step can look like.'}</h2>
          <p className="text-sm text-slate-600">{isId ? 'Pratinjau interaktif · Contoh aktivitas' : 'Interactive preview · Sample activities'}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-[15rem_1fr]">
          <div role="group" aria-label={isId ? 'Pilih tampilan pratinjau' : 'Choose a preview'} className="grid content-start grid-cols-2 gap-2 md:grid-cols-1">
            {growthFeatures.filter(({ id }) => modules.includes(id)).map((item) => (
              <button key={item.id} type="button" aria-pressed={selected === item.id} onClick={() => {
                setSelected(item.id);
                trackHomepageEvent('feature_clicked', { location: 'product_preview', feature: item.id });
              }} className={`flex min-h-11 items-center justify-between gap-1 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold ${selected === item.id ? 'border-[#15352c] bg-[#15352c] text-white' : 'border-emerald-950/12 bg-white text-slate-800 hover:border-emerald-800'}`}>
                {localized(lang, item.title)} {selected === item.id && <ArrowRight size={15} className="shrink-0" aria-hidden />}
              </button>
            ))}
          </div>
          <div className="min-h-85 rounded-3xl border border-emerald-950/12 bg-white p-5 sm:p-8">
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-hud text-2xl font-bold">{localized(lang, feature.title)}</h3>
              {status && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-950">{status}</span>}
            </div>
            <p className="mt-2 text-slate-700">{localized(lang, feature.description)}</p>
            {(selected === 'daily' || selected === 'dashboard') && (
              <div className="mt-5 grid gap-2">
                {previewActivities.map((activity, index) => (
                  <label key={activity[0]} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm hover:bg-emerald-50">
                    <input type="checkbox" checked={done.includes(index)} className="size-4 accent-emerald-700"
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setDone((previous) => checked ? [...previous, index] : previous.filter((item) => item !== index));
                      }} />
                    {localized(lang, activity)}
                  </label>
                ))}
              </div>
            )}
            {selected === 'progress' && (
              <div className="mt-6 rounded-xl bg-emerald-50 p-4">
                <p className="flex items-center gap-2 font-semibold"><Check size={18} aria-hidden />{isId ? `${done.length} dari ${previewActivities.length} contoh aktivitas dicatat` : `${done.length} of ${previewActivities.length} sample activities logged`}</p>
                <progress aria-label={isId ? 'Progres contoh' : 'Sample progress'} value={done.length} max={previewActivities.length} className="mt-3 w-full accent-emerald-700" />
                <button type="button" className="mt-3 text-sm text-emerald-900 underline underline-offset-4" onClick={() => setSelected('daily')}>{isId ? 'Coba catat aktivitas' : 'Try logging an activity'}</button>
              </div>
            )}
            {selected === 'studio' && (
              <div className="mt-5 grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
                <label className="grid gap-2 text-sm font-semibold">{isId ? 'Contoh biaya per unit (Rp)' : 'Sample unit cost (IDR)'}
                  <input type="number" min={0} step={1000} value={cost} onChange={(event) => setCost(Math.max(0, Number(event.target.value) || 0))} className="w-full rounded-lg border border-slate-300 p-2" />
                </label>
                <label className="grid gap-2 text-sm font-semibold">{isId ? 'Target margin kotor' : 'Target gross margin'} · {margin}%
                  <input type="range" min={10} max={70} value={margin} onChange={(event) => setMargin(Number(event.target.value))} className="w-full accent-emerald-700" />
                </label>
                <p className="text-sm text-slate-800">{isId ? 'Perkiraan harga jual' : 'Estimated selling price'} <strong>{money.format(pricing.sellingPriceIdr)}</strong></p>
                <p className="text-sm text-slate-800">{isId ? 'Perkiraan laba kotor per unit' : 'Estimated gross profit per unit'} <strong>{money.format(pricing.grossProfitPerUnitIdr)}</strong></p>
              </div>
            )}
            {sample[selected] && <p className="mt-6 rounded-xl bg-emerald-50 p-4 leading-relaxed text-emerald-950">{localized(lang, sample[selected])}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

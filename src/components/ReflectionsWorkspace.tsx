import {WeeklyReflection} from './WeeklyReflection';
import React, { useEffect, useMemo, useState } from 'react';
import {
  BookHeart,
  CheckCircle2,
  Compass,
  Flame,
  HeartHandshake,
  History,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Language, Quest } from '../types';
import {
  getDeepReflectionProgress,
  HOLISTIC_SEVEN_DIMENSIONS,
  loadLocalReflections,
  saveLocalReflections,
  THEMATIC_REFLECTIONS,
  type HolisticDimensionId,
  type SavedReflectionEntry,
  type ThematicReflectionId,
} from '../engine/deepReflections';
import { fetchUserReflections, saveUserReflectionToCloud } from '../services/platformService';
import { ambientAudio } from '../services/ambientAudio';
import { getTodayDateKey } from '../engine/science';
import type { DevelopmentDimension } from '../engine/v2/dimensions';

interface ReflectionsWorkspaceProps {
  owner: string;
  uid?: string;
  lang: Language;
  onCreateCommitment: (title: string, dimension: DevelopmentDimension, note?: string) => void;
  onAddQuest: (quest: Omit<Quest, 'id' | 'completed'>) => void;
  onNotify: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

type ReflectionSubTab = 'intro7d' | 'thematic' | 'deep7d' | 'history';

export const ReflectionsWorkspace: React.FC<ReflectionsWorkspaceProps> = ({
  owner,
  uid,
  lang,
  onCreateCommitment,
  onAddQuest,
  onNotify,
}) => {
  const id = lang === 'id';
  const [subTab, setSubTab] = useState<ReflectionSubTab>('intro7d');
  const [history, setHistory] = useState<SavedReflectionEntry[]>(() => loadLocalReflections(owner));

  // Thematic state
  const [selectedTheme, setSelectedTheme] = useState<ThematicReflectionId>('burnout');
  const [themeAnswers, setThemeAnswers] = useState<Record<string, string>>({});
  const [themeCommitment, setThemeCommitment] = useState('');
  const [breathingOn, setBreathingOn] = useState(() => ambientAudio.getActiveId() === 'breath_pacer');

  // Deep 7D state
  const [selectedDim, setSelectedDim] = useState<HolisticDimensionId>('physical');
  const [deepAnswers, setDeepAnswers] = useState<Record<string, string>>({});
  const [deepCommitment, setDeepCommitment] = useState('');

  useEffect(() => {
    setHistory(loadLocalReflections(owner));
    if (!uid) return;
    let active = true;
    void fetchUserReflections(uid).then((cloud) => {
      if (!active || cloud.length === 0) return;
      setHistory((prev) => {
        const map = new Map<string, SavedReflectionEntry>();
        for (const item of prev) map.set(item.id, item);
        for (const item of cloud) map.set(item.id, item);
        const merged = [...map.values()].sort((a, b) => b.createdAt - a.createdAt);
        saveLocalReflections(owner, merged);
        return merged;
      });
    });
    return () => {
      active = false;
    };
  }, [owner, uid]);

  const deepProgress = useMemo(() => getDeepReflectionProgress(), []);
  const activeTheme = THEMATIC_REFLECTIONS.find((t) => t.id === selectedTheme) || THEMATIC_REFLECTIONS[0];
  const activeDeepDim = HOLISTIC_SEVEN_DIMENSIONS.find((d) => d.id === selectedDim) || HOLISTIC_SEVEN_DIMENSIONS[0];

  const persistReflection = (entry: SavedReflectionEntry, alsoAddTask: boolean) => {
    const next = [entry, ...history].slice(0, 120);
    setHistory(next);
    saveLocalReflections(owner, next);
    if (uid) {
      void saveUserReflectionToCloud(uid, entry).catch(() => onNotify(id?'Riwayat belum tersinkron ke akun.':'History has not synced to your account.', 'warning'));
    }
    if (entry.commitmentText.trim()) {
      onCreateCommitment(entry.commitmentText.trim(), entry.dimension || 'PURPOSE', entry.title);
      if (alsoAddTask) {
        onAddQuest({
          dreamStepId: null,
          title: entry.commitmentText.trim().slice(0, 120),
          category: entry.dimension === 'HEALTH' ? 'FITNESS' : entry.dimension === 'CAREER' ? 'CAREER' : 'STUDY',
          dimension: entry.dimension || 'PURPOSE',
          unitType: 'MINUTES',
          defaultQty: 15,
          estMinutes: 15,
          skillTag: entry.title.slice(0, 40),
          exp: 20,
          gold: 1,
        });
      }
    }
    onNotify(
      id ? 'Refleksi tersimpan ke riwayat pribadimu.' : 'Reflection saved to your private history.',
      'success'
    );
  };

  const toggleBreathAudio = () => {
    if (breathingOn) {
      ambientAudio.stop();
      setBreathingOn(false);
    } else {
      const ok = ambientAudio.play('breath_pacer', 0.35);
      setBreathingOn(ok);
      if (!ok) {
        onNotify(id ? 'Audio browser tidak tersedia di perangkat ini.' : 'Browser audio is unavailable here.', 'info');
      }
    }
  };

  const handleSaveTheme = (alsoAddTask: boolean) => {
    const prompts = id ? activeTheme.promptsId : activeTheme.promptsEn;
    const answers = prompts.map((prompt, idx) => ({
      prompt,
      response: (themeAnswers[`${activeTheme.id}-${idx}`] || '').trim(),
    })).filter((a) => a.response.length > 0);
    if (answers.length === 0) {
      onNotify(id ? 'Isi minimal satu jawaban refleksi terlebih dahulu.' : 'Please fill in at least one reflection prompt first.', 'warning');
      return;
    }
    const suggested = id ? activeTheme.suggestedCommitmentId : activeTheme.suggestedCommitmentEn;
    persistReflection(
      {
        id: `ref-theme-${activeTheme.id}-${Date.now()}`,
        kind: 'thematic',
        moduleId: activeTheme.id,
        title: id ? activeTheme.titleId : activeTheme.titleEn,
        dateKey: getTodayDateKey(),
        dimension: activeTheme.dimension,
        answers,
        commitmentText: themeCommitment.trim() || suggested,
        createdAt: Date.now(),
      },
      alsoAddTask
    );
    setThemeAnswers({});
    setThemeCommitment('');
  };

  const handleSaveDeep = (alsoAddTask: boolean) => {
    const prompts = id ? activeDeepDim.deepPromptsId : activeDeepDim.deepPromptsEn;
    const answers = prompts.map((prompt, idx) => ({
      prompt,
      response: (deepAnswers[`${activeDeepDim.id}-${idx}`] || '').trim(),
    })).filter((a) => a.response.length > 0);
    if (answers.length === 0) {
      onNotify(id ? 'Tulis minimal satu jawaban refleksi mendalam.' : 'Write at least one deep reflection response.', 'warning');
      return;
    }
    const suggested = id ? activeDeepDim.recommendedActionId : activeDeepDim.recommendedActionEn;
    persistReflection(
      {
        id: `ref-deep-${activeDeepDim.id}-${Date.now()}`,
        kind: 'deep_dimension',
        moduleId: activeDeepDim.id,
        title: `${id ? 'Refleksi Mendalam' : 'Deep Reflection'}: ${id ? activeDeepDim.labelId : activeDeepDim.labelEn}`,
        dateKey: getTodayDateKey(),
        dimension: activeDeepDim.mappedDimension,
        answers,
        commitmentText: deepCommitment.trim() || suggested,
        createdAt: Date.now(),
      },
      alsoAddTask
    );
    setDeepAnswers({});
    setDeepCommitment('');
  };

  return (
    <div className="space-y-4">
      <section className="anime-panel overflow-hidden">
        <div className="blender-bar flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <BookHeart className="size-4 text-indigo-700" />
            <h2 className="font-hud text-sm font-bold text-slate-900">
              {id ? 'REFLEKSI 7 DIMENSI & TEMATIK' : '7-DIMENSION & THEMATIC REFLECTIONS'}
            </h2>
          </div>
          <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-900">
            {id
              ? `Refleksi Mendalam: ${deepProgress.completed}/${deepProgress.total} Dimensi Siap`
              : `Deep Reflections: ${deepProgress.completed}/${deepProgress.total} Dimensions Ready`}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          {([
            ['intro7d', id ? 'Refleksi mingguan' : 'Weekly reflection', Compass],
            ['thematic', id ? 'Tematik (Burnout, Amarah, Relasi)' : 'Thematic (Burnout, Anger, Marriage)', Flame],
            ['deep7d', id ? 'Refleksi Mendalam (7/7)' : 'Deep Reflections (7/7)', Sparkles],
            ['history', `${id ? 'Riwayat' : 'History'} (${history.length})`, History],
          ] as const).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold ${
                subTab === key
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Icon className="size-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="p-4">
          <div hidden={subTab !== 'intro7d'}>
            <WeeklyReflection key={owner} lang={lang} save={persistReflection} active={subTab==='intro7d'} />
          </div>
          {subTab === 'thematic' && (
            <div className="space-y-4">
              <div className="grid gap-2 sm:grid-cols-3">
                {THEMATIC_REFLECTIONS.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSelectedTheme(theme.id)}
                    className={`rounded-lg border p-3 text-left transition ${
                      selectedTheme === theme.id
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-950'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <HeartHandshake className="size-3.5 text-indigo-600" />
                      {id ? theme.titleId : theme.titleEn}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">{id ? theme.subtitleId : theme.subtitleEn}</p>
                  </button>
                ))}
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-emerald-950 font-medium">
                  <strong>{id ? 'Jeda sejenak: ' : 'Pause first: '}</strong>
                  {id ? activeTheme.groundingCueId : activeTheme.groundingCueEn}
                </p>
                <button
                  type="button"
                  onClick={toggleBreathAudio}
                  className="flex items-center gap-1.5 rounded border border-emerald-400 bg-white px-2.5 py-1.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
                >
                  {breathingOn ? <VolumeX className="size-3.5" /> : <Volume2 className="size-3.5" />}
                  {breathingOn ? (id ? 'Hentikan Audio Napas' : 'Stop Breath Audio') : (id ? 'Putar Napas 4-4-6' : 'Play 4-4-6 Breath Audio')}
                </button>
              </div>

              <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-950">
                {id ? activeTheme.safetyNoteId : activeTheme.safetyNoteEn}
              </p>

              <div className="space-y-3">
                {(id ? activeTheme.promptsId : activeTheme.promptsEn).map((prompt, idx) => (
                  <label key={`${activeTheme.id}-${idx}`} className="block space-y-1 text-xs font-semibold text-slate-800">
                    <span>{idx + 1}. {prompt}</span>
                    <textarea
                      rows={2}
                      value={themeAnswers[`${activeTheme.id}-${idx}`] || ''}
                      onChange={(e) =>
                        setThemeAnswers((prev) => ({ ...prev, [`${activeTheme.id}-${idx}`]: e.target.value }))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                      placeholder={id ? 'Tulis dengan jujur, catatan ini bersifat pribadi…' : 'Write honestly — this stays private…'}
                    />
                  </label>
                ))}
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                <label className="block text-xs font-bold text-slate-900">
                  {id ? 'Langkah komitmen tindak lanjut' : 'Follow-up commitment step'}
                </label>
                <input
                  type="text"
                  value={themeCommitment}
                  onChange={(e) => setThemeCommitment(e.target.value)}
                  placeholder={id ? activeTheme.suggestedCommitmentId : activeTheme.suggestedCommitmentEn}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveTheme(false)}
                    className="rounded bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    {id ? 'Simpan Refleksi Tematik' : 'Save Thematic Reflection'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveTheme(true)}
                    className="rounded border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    {id ? 'Simpan + Tambah ke Tugas Harian' : 'Save + Add to Daily Tasks'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {subTab === 'deep7d' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {HOLISTIC_SEVEN_DIMENSIONS.map((dim) => (
                  <button
                    key={dim.id}
                    type="button"
                    onClick={() => setSelectedDim(dim.id)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs font-bold ${
                      selectedDim === dim.id
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{id ? dim.labelId : dim.labelEn}</span>
                    {dim.deepStatus === 'flagship' && (
                      <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[9px] text-emerald-900">
                        CORE
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-hud text-sm font-bold text-indigo-950">
                    {id ? activeDeepDim.labelId : activeDeepDim.labelEn}
                  </h3>
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-800">
                    {id ? activeDeepDim.deepTargetNoteId : activeDeepDim.deepTargetNoteEn}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-indigo-950">
                  {id ? activeDeepDim.deepOverviewId : activeDeepDim.deepOverviewEn}
                </p>
              </div>

              <div className="space-y-3">
                {(id ? activeDeepDim.deepPromptsId : activeDeepDim.deepPromptsEn).map((prompt, idx) => (
                  <label key={`${activeDeepDim.id}-${idx}`} className="block space-y-1 text-xs font-semibold text-slate-800">
                    <span>{idx + 1}. {prompt}</span>
                    <textarea
                      rows={3}
                      value={deepAnswers[`${activeDeepDim.id}-${idx}`] || ''}
                      onChange={(e) =>
                        setDeepAnswers((prev) => ({ ...prev, [`${activeDeepDim.id}-${idx}`]: e.target.value }))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                      placeholder={id ? 'Luangkan waktu sejenak untuk menjawab dengan tenang…' : 'Take a calm moment to write your reflection…'}
                    />
                  </label>
                ))}
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                <label className="block text-xs font-bold text-slate-900">
                  {id ? 'Komitmen nyata dari refleksi dimensi ini' : 'Concrete commitment from this dimension'}
                </label>
                <input
                  type="text"
                  value={deepCommitment}
                  onChange={(e) => setDeepCommitment(e.target.value)}
                  placeholder={id ? activeDeepDim.recommendedActionId : activeDeepDim.recommendedActionEn}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveDeep(false)}
                    className="rounded bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    {id ? 'Simpan Refleksi Mendalam' : 'Save Deep Reflection'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveDeep(true)}
                    className="rounded border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
                  >
                    {id ? 'Simpan + Jadikan Tugas Harian' : 'Save + Add to Daily Tasks'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {subTab === 'history' && (
            <div className="space-y-3">
              {history.length === 0 ? (
                <p className="rounded border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
                  {id ? 'Belum ada refleksi tersimpan. Mulai dari Refleksi mingguan atau Refleksi Tematik.' : 'No saved reflections yet. Start with Weekly reflection or Thematic Reflections.'}
                </p>
              ) : (
                history.map((item) => (
                  <article key={item.id} className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-slate-900">{item.title}</h3>
                      <span className="font-mono text-[11px] text-slate-500">{item.dateKey}</span>
                    </div>
                    <div className="space-y-1 text-xs text-slate-700">
                      {item.answers.map((ans, idx) => (
                        <p key={idx}>
                          <strong className="text-slate-900">{ans.prompt}:</strong> {ans.response}
                        </p>
                      ))}
                    </div>
                    {item.commitmentText && (
                      <p className="flex items-center gap-1.5 rounded bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-900">
                        <CheckCircle2 className="size-3.5 shrink-0" />
                        {id ? 'Komitmen: ' : 'Commitment: '}{item.commitmentText}
                      </p>
                    )}
                  </article>
                ))
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

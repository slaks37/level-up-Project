import React, { useEffect, useMemo, useState } from 'react';
import {
  Bike,
  BookOpen,
  Briefcase,
  CheckCircle2,
  FileText,
  Headphones,
  Pause,
  Play,
  Plus,
  Volume2,
} from 'lucide-react';
import type { Language, PlayerProfile, Quest } from '../types';
import {
  articleText,
  COMPANION_SOUNDTRACKS,
  mergeArticles,
  type CompanionArticle,
} from '../engine/mediaLibrary';
import { ambientAudio, type AmbientSoundscapeId } from '../services/ambientAudio';
import {
  fetchPlatformDocs,
  fetchPublishedArticles,
  fetchRttIntegrationConfig,
  submitProgramRegistration,
} from '../services/platformService';
import {
  DEFAULT_RTT_CONFIG,
  STARTER_PLATFORM_DOCS,
  type PlatformDocumentationItem,
  type ProgramSlug,
  type RttIntegrationConfig,
} from '../engine/platformAdmin';

interface WellbeingLibraryWorkspaceProps {
  player: PlayerProfile;
  uid?: string;
  userEmail?: string;
  lang: Language;
  onAddQuest: (quest: Omit<Quest, 'id' | 'completed'>) => void;
  onNotify: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

type LibraryTab = 'readings' | 'music' | 'programs';

// Normalize legacy CMS copy while retaining registration identifiers.
function programCopy(text: string) {
  return text.replace(/Thrive at Work/gi, 'Level Up Career')
    .replace(/Level Up Cycling|Ride to Thrive(?: \(RTT\))?|\bRTT\b/gi, 'Level Up Health');
}

export const WellbeingLibraryWorkspace: React.FC<WellbeingLibraryWorkspaceProps> = ({
  player,
  uid,
  userEmail,
  lang,
  onAddQuest,
  onNotify,
}) => {
  const id = lang === 'id';
  const [tab, setTab] = useState<LibraryTab>('readings');
  const [articles, setArticles] = useState<CompanionArticle[]>(() => mergeArticles([]));
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);
  const [docs, setDocs] = useState<PlatformDocumentationItem[]>([...STARTER_PLATFORM_DOCS]);
  const [rttConfig, setRttConfig] = useState<RttIntegrationConfig>({ ...DEFAULT_RTT_CONFIG });

  // Ambient music player state
  const [playingId, setPlayingId] = useState<AmbientSoundscapeId | null>(() => ambientAudio.getActiveId());
  const [volume, setVolume] = useState(0.35);
  const [timerMinutes, setTimerMinutes] = useState(15);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  // Program registration form (Level Up)
  const [program, setProgram] = useState<ProgramSlug>('thrive_at_work');
  const [applicantName, setApplicantName] = useState(player.name || '');
  const [applicantEmail, setApplicantEmail] = useState(userEmail || '');
  const [orgName, setOrgName] = useState('');
  const [roleTitle, setRoleTitle] = useState(player.profession || '');
  const [teamSize, setTeamSize] = useState('10');
  const [healthGoal, setHealthGoal] = useState('');
  const [notes, setNotes] = useState('');
  const [submittingReg, setSubmittingReg] = useState(false);
  const [submittedOk, setSubmittedOk] = useState(false);

  useEffect(() => {
    let active = true;
    void fetchPublishedArticles().then((list) => { if (active) setArticles(list); });
    void fetchPlatformDocs(false).then((list) => { if (active) setDocs(list.filter((d) => d.audience === 'public')); });
    void fetchRttIntegrationConfig().then((cfg) => { if (active) setRttConfig(cfg); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!playingId || remainingSeconds <= 0) return;
    const handle = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          ambientAudio.stop();
          setPlayingId(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(handle);
  }, [playingId, remainingSeconds]);

  const filteredArticles = useMemo(
    () => (categoryFilter === 'all' ? articles : articles.filter((a) => a.category === categoryFilter)),
    [articles, categoryFilter]
  );

  const selectedArticle = articles.find((a) => a.id === activeArticleId) || filteredArticles[0] || null;

  const toggleSoundscape = (soundId: AmbientSoundscapeId) => {
    if (playingId === soundId) {
      ambientAudio.stop();
      setPlayingId(null);
      setRemainingSeconds(0);
      return;
    }
    const ok = ambientAudio.play(soundId, volume);
    if (!ok) {
      onNotify(id ? 'Pemutar audio Web Audio tidak tersedia di browser ini.' : 'Web Audio playback is not available in this browser.', 'warning');
      return;
    }
    setPlayingId(soundId);
    setRemainingSeconds(timerMinutes * 60);
  };

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applicantName.trim() || !applicantEmail.trim()) {
      onNotify(id ? 'Nama dan email wajib diisi.' : 'Name and email are required.', 'warning');
      return;
    }
    setSubmittingReg(true);
    try {
      await submitProgramRegistration(
        {
          id: `reg-${program}-${Date.now()}`,
          program,
          applicantUid: uid,
          applicantName: applicantName.trim(),
          applicantEmail: applicantEmail.trim(),
          organizationName: orgName.trim() || (id ? 'Individu' : 'Individual'),
          roleTitle: roleTitle.trim() || player.profession,
          ...(program === 'thrive_at_work' ? { teamSize: Math.max(1, Number(teamSize) || 1) } : {}),
          notes: [program === 'ride_to_thrive' && healthGoal.trim(), notes.trim()].filter(Boolean).join('\n'),
          status: 'pending',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        },
        uid
      );
      setSubmittedOk(true);
      setNotes('');
      setHealthGoal('');
      onNotify(
        id ? 'Pendaftaran program berhasil dikirim ke tim admin!' : 'Program registration submitted to the admin team!',
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setSubmittingReg(false);
    }
  };

  const formatClock = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-4">
      <section className="anime-panel overflow-hidden">
        <div className="blender-bar flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <BookOpen className="size-4 text-sky-700" />
            <h2 className="font-hud text-sm font-bold text-slate-900">
              {id ? 'BACAAN, MUSIK PENDAMPING & PROGRAM' : 'READINGS, COMPANION MUSIC & PROGRAMS'}
            </h2>
          </div>
          {playingId && (
            <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-900">
              ♪ {id ? 'Sedang diputar' : 'Playing'} · {formatClock(remainingSeconds)}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          {([
            ['readings', id ? 'Bacaan & Artikel' : 'Readings & Articles', BookOpen],
            ['music', id ? 'Musik & Audio Pendamping' : 'Companion Music & Audio', Headphones],
            ['programs', id ? 'Program & Panduan Level Up' : 'Level Up Programs & Guides', Briefcase],
          ] as const).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold ${
                tab === key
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
          {tab === 'readings' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {[
                  ['all', id ? 'Semua' : 'All'],
                  ['7_dimensions', '7 Dimensi'],
                  ['burnout', 'Burnout'],
                  ['anger', id ? 'Amarah' : 'Anger'],
                  ['marriage', id ? 'Suami Istri' : 'Marriage'],
                  ['ride_to_thrive', 'Level Up Health'],
                  ['thrive_at_work', 'Level Up Career'],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCategoryFilter(val)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      categoryFilter === val
                        ? 'bg-sky-700 text-white'
                        : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 lg:grid-cols-12">
                <div className="space-y-2 lg:col-span-5">
                  {filteredArticles.map((art) => {
                    const copy = articleText(art, lang);
                    const isSelected = selectedArticle?.id === art.id;
                    return (
                      <button
                        key={art.id}
                        type="button"
                        onClick={() => setActiveArticleId(art.id)}
                        className={`w-full rounded-lg border p-3 text-left transition ${
                          isSelected
                            ? 'border-sky-500 bg-sky-50'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                            {art.readMinutes} {id ? 'mnt baca' : 'min read'}
                          </span>
                          <span className="text-[10px] text-slate-500">{art.author}</span>
                        </div>
                        <p className="mt-1 text-xs font-bold text-slate-900">{copy.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-2">{copy.summary}</p>
                      </button>
                    );
                  })}
                </div>

                {selectedArticle && (
                  <article className="rounded-lg border border-slate-200 bg-white p-4 space-y-3 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div>
                        <h3 className="font-hud text-base font-bold text-slate-900">
                          {articleText(selectedArticle, lang).title}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {selectedArticle.author} · {selectedArticle.readMinutes} {id ? 'menit' : 'min'}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2 whitespace-pre-line text-xs leading-relaxed text-slate-800">
                      {articleText(selectedArticle, lang).body}
                    </div>
                    <div className="rounded border border-indigo-200 bg-indigo-50 p-3 space-y-2">
                      <p className="text-xs font-semibold text-indigo-950">
                        <strong>{id ? 'Langkah praktik: ' : 'Practice step: '}</strong>
                        {articleText(selectedArticle, lang).takeaway}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onAddQuest({
                            title: articleText(selectedArticle, lang).takeaway.slice(0, 120),
                            category: selectedArticle.dimension === 'HEALTH' ? 'FITNESS' : 'STUDY',
                            dimension: selectedArticle.dimension,
                            unitType: 'MINUTES',
                            defaultQty: 15,
                            estMinutes: 15,
                            skillTag: articleText(selectedArticle, lang).title.slice(0, 40),
                            exp: 20,
                            gold: 1,
                          });
                          onNotify(id ? 'Langkah bacaan ditambahkan ke Tugas Harian!' : 'Reading action added to Daily Tasks!', 'success');
                        }}
                        className="flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                      >
                        <Plus className="size-3.5" />
                        {id ? 'Jadikan Tugas Hari Ini' : 'Turn into Today’s Task'}
                      </button>
                    </div>
                  </article>
                )}
              </div>
            </div>
          )}

          {tab === 'music' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <label className="flex items-center gap-2 font-semibold text-slate-800">
                  <Volume2 className="size-4 text-sky-700" />
                  <span>{id ? 'Volume' : 'Volume'} ({Math.round(volume * 100)}%)</span>
                  <input
                    type="range"
                    min="0.05"
                    max="1"
                    step="0.05"
                    value={volume}
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setVolume(next);
                      ambientAudio.setVolume(next);
                    }}
                  />
                </label>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-700">{id ? 'Timer:' : 'Timer:'}</span>
                  {[5, 10, 15, 30].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => {
                        setTimerMinutes(mins);
                        if (playingId) setRemainingSeconds(mins * 60);
                      }}
                      className={`rounded px-2 py-1 font-mono text-[11px] font-bold ${
                        timerMinutes === mins
                          ? 'bg-sky-700 text-white'
                          : 'border border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {COMPANION_SOUNDTRACKS.map((track) => {
                  const isPlaying = Boolean(track.soundscapeId && playingId === track.soundscapeId);
                  return (
                    <div
                      key={track.id}
                      className={`rounded-lg border p-4 flex items-start justify-between gap-3 ${
                        isPlaying ? 'border-emerald-400 bg-emerald-50/70' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-bold text-slate-900">{id ? track.titleId : track.titleEn}</p>
                        <p className="text-[11px] text-slate-600">{id ? track.moodId : track.moodEn}</p>
                        <p className="font-mono text-[10px] text-slate-500">
                          {track.providerLabel} · {track.durationHint}
                        </p>
                      </div>
                      {track.soundscapeId && (
                        <button
                          type="button"
                          onClick={() => toggleSoundscape(track.soundscapeId!)}
                          className={`flex shrink-0 items-center gap-1 rounded px-3 py-2 text-xs font-bold ${
                            isPlaying
                              ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          {isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                          {isPlaying ? (id ? 'Hentikan' : 'Stop') : (id ? 'Putar' : 'Play')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {playingId === 'breath_pacer' && (
                <div className="rounded-lg border border-sky-200 bg-sky-50 p-4 text-center space-y-1">
                  <p className="font-hud text-sm font-bold text-sky-950">
                    {id ? 'Ritme Napas 4 – 4 – 6 Aktif' : '4 – 4 – 6 Breathing Rhythm Active'}
                  </p>
                  <p className="text-xs text-sky-900">
                    {id
                      ? 'Ikuti alunan nada: Tarik napas pelan 4 detik → Tahan lembut 4 detik → Hembuskan perlahan 6 detik.'
                      : 'Follow the gentle wave: Inhale 4s → Hold softly 4s → Exhale slowly 6s.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {tab === 'programs' && (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-6">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 space-y-1">
                  <div className="flex items-center gap-2">
                    <Bike className="size-4 text-emerald-700" />
                    <h3 className="text-xs font-bold text-emerald-950">
                      Level Up Health · {id ? 'Target Launching' : 'Launch Target'}: {rttConfig.launchTargetDate}
                    </h3>
                  </div>
                  <p className="text-xs text-emerald-900">{programCopy(rttConfig.announcement)}</p>
                </div>

                <form onSubmit={(e) => void handleSubmitRegistration(e)} className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
                  <h3 className="font-hud text-sm font-bold text-slate-900">
                    {id ? 'Pendaftaran Program Level Up' : 'Level Up Registration'}
                  </h3>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { setProgram('thrive_at_work'); setSubmittedOk(false); }}
                      className={`rounded border px-3 py-2 text-xs font-bold ${
                        program === 'thrive_at_work'
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-950'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      Level Up Career
                    </button>
                    <button
                      type="button"
                      onClick={() => { setProgram('ride_to_thrive'); setSubmittedOk(false); }}
                      className={`rounded border px-3 py-2 text-xs font-bold ${
                        program === 'ride_to_thrive'
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      Level Up Health
                    </button>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="block space-y-1 text-xs font-semibold">
                      {id ? 'Nama lengkap' : 'Full name'}
                      <input
                        required
                        value={applicantName}
                        onChange={(e) => setApplicantName(e.target.value)}
                        className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    </label>
                    <label className="block space-y-1 text-xs font-semibold">
                      Email
                      <input
                        required
                        type="email"
                        value={applicantEmail}
                        onChange={(e) => setApplicantEmail(e.target.value)}
                        className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    </label>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="block space-y-1 text-xs font-semibold">
                      {id ? 'Organisasi / Komunitas' : 'Organization / Community'}
                      <input
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        placeholder={program === 'thrive_at_work' ? 'PT / Komunitas / Gereja' : (id ? 'Komunitas / Individu' : 'Community / Individual')}
                        className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                    </label>
                    {program === 'thrive_at_work' ? (
                      <label className="block space-y-1 text-xs font-semibold">
                        {id ? 'Perkiraan ukuran tim' : 'Estimated team size'}
                        <input
                          type="number"
                          min="1"
                          value={teamSize}
                          onChange={(e) => setTeamSize(e.target.value)}
                          className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </label>
                    ) : (
                      <label className="block space-y-1 text-xs font-semibold">
                        {id ? 'Kebiasaan sehat yang ingin kamu bangun' : 'Health habit you want to build'}
                        <input
                          maxLength={180}
                          placeholder={id ? 'Misalnya, berjalan kaki 3 kali seminggu' : 'For example, take a walk three times a week'}
                          value={healthGoal}
                          onChange={(e) => setHealthGoal(e.target.value)}
                          className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </label>
                    )}
                  </div>

                  <label className="block space-y-1 text-xs font-semibold">
                    {id ? 'Peran / profesi' : 'Role / profession'}
                    <input
                      value={roleTitle}
                      onChange={(e) => setRoleTitle(e.target.value)}
                      className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold">
                    {id ? 'Harapan atau catatan tambahan' : 'Goals or notes'}
                    <textarea
                      rows={2}
                      maxLength={1819}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                  </label>

                  {submittedOk && (
                    <p className="flex items-center gap-1.5 rounded bg-emerald-50 p-2 text-xs font-semibold text-emerald-900">
                      <CheckCircle2 className="size-4" />
                      {id ? 'Pendaftaranmu sudah tercatat dan akan ditinjau fasilitator.' : 'Your registration is recorded for facilitator review.'}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submittingReg}
                    className="rounded bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {submittingReg
                      ? (id ? 'Mengirim…' : 'Submitting…')
                      : (id ? 'Kirim Pendaftaran Program' : 'Submit Program Registration')}
                  </button>
                </form>
              </div>

              <div className="space-y-3 lg:col-span-6">
                <h3 className="flex items-center gap-1.5 font-hud text-sm font-bold text-slate-900">
                  <FileText className="size-4 text-sky-700" />
                  {id ? 'Dokumentasi & Panduan Platform' : 'Platform Documentation & Guides'}
                </h3>
                {docs.map((docItem) => (
                  <details key={docItem.id} className="rounded-lg border border-slate-200 bg-white p-3" open={docItem.id === 'doc-thrive-at-work'}>
                    <summary className="cursor-pointer text-xs font-bold text-slate-900">
                      {programCopy(docItem.title)}
                    </summary>
                    <p className="mt-1 text-[11px] text-slate-600">{programCopy(docItem.summary)}</p>
                    <p className="mt-2 whitespace-pre-line rounded bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-800">
                      {programCopy(docItem.content)}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

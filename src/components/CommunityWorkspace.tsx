import React, { useEffect, useState } from 'react';
import { CheckCircle2, Heart, Plus, Send, Users } from 'lucide-react';
import type { Language, PlayerProfile } from '../types';
import {
  generateInviteCode,
  loadLocalCommunityCircles,
  type CircleCheckIn,
  type CommunityCircle,
} from '../engine/community';
import { DEVELOPMENT_DIMENSIONS, type DevelopmentDimension } from '../engine/v2/dimensions';
import {
  fetchCommunityCircles,
  postCircleCheckIn,
  saveCommunityCircle,
} from '../services/platformService';
import { getTodayDateKey } from '../engine/science';

interface CommunityWorkspaceProps {
  owner: string;
  uid?: string;
  player: PlayerProfile;
  lang: Language;
  onNotify: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const CommunityWorkspace: React.FC<CommunityWorkspaceProps> = ({
  owner,
  uid,
  player,
  lang,
  onNotify,
}) => {
  const id = lang === 'id';
  const actorId = uid || owner;
  const [circles, setCircles] = useState<CommunityCircle[]>(() => loadLocalCommunityCircles(owner));
  const [selectedId, setSelectedId] = useState<string>(() => loadLocalCommunityCircles(owner)[0]?.id || '');
  const [inviteInput, setInviteInput] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  // Create circle form
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newGoal, setNewGoal] = useState('');
  const [newSchedule, setNewSchedule] = useState('Setiap hari · 08:00');
  const [newDim, setNewDim] = useState<DevelopmentDimension>('PURPOSE');
  const [newProgramTag, setNewProgramTag] = useState<CommunityCircle['programTag']>('general');

  // Check-in composer
  const [checkInText, setCheckInText] = useState('');
  const [checkInDone, setCheckInDone] = useState(false);

  useEffect(() => {
    setCircles(loadLocalCommunityCircles(owner));
    let active = true;
    void fetchCommunityCircles(owner, uid).then((list) => {
      if (!active) return;
      setCircles(list);
      setSelectedId((prev) => (list.some((c) => c.id === prev) ? prev : list[0]?.id || ''));
    });
    return () => {
      active = false;
    };
  }, [owner, uid]);

  const activeCircle = circles.find((c) => c.id === selectedId) || circles[0] || null;
  const isMember = Boolean(activeCircle?.memberIds.includes(actorId));

  const handleJoinCircle = (circle: CommunityCircle) => {
    if (circle.memberIds.includes(actorId)) return;
    const updated: CommunityCircle = {
      ...circle,
      memberIds: [...circle.memberIds, actorId],
      memberCount: circle.memberCount + 1,
    };
    const next = circles.map((c) => (c.id === updated.id ? updated : c));
    setCircles(next);
    void saveCommunityCircle(owner, updated, next, uid);
    onNotify(id ? `Kamu bergabung ke grup ${circle.name}!` : `Joined ${circle.name}!`, 'success');
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const input = inviteInput.trim().toUpperCase();
    const code = input === 'THRIVE-2027' ? 'CAREER-2027' : input === 'RTT-RIDE27' ? 'HEALTH-2027' : input;
    if (!code) return;
    const found = circles.find((c) => c.inviteCode.toUpperCase() === code);
    if (!found) {
      onNotify(id ? 'Kode grup tidak ditemukan.' : 'Invite code not found.', 'warning');
      return;
    }
    setSelectedId(found.id);
    handleJoinCircle(found);
    setInviteInput('');
  };

  const handleCreateCircle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newGoal.trim()) {
      onNotify(id ? 'Isi nama grup dan komitmen bersama.' : 'Please enter group name and shared goal.', 'warning');
      return;
    }
    const created: CommunityCircle = {
      id: `circle-${Date.now()}`,
      name: newName.trim().slice(0, 80),
      description: newDesc.trim().slice(0, 240) || newGoal.trim(),
      dimension: newDim,
      programTag: newProgramTag,
      scheduleLabel: newSchedule.trim() || 'Fleksibel',
      sharedGoal: newGoal.trim().slice(0, 220),
      inviteCode: generateInviteCode(newName),
      facilitatorName: player.name,
      memberIds: [actorId],
      memberCount: 1,
      checkIns: [],
      createdAt: Date.now(),
      source: uid ? 'cloud' : 'starter',
    };
    const next = [created, ...circles];
    setCircles(next);
    setSelectedId(created.id);
    setShowCreate(false);
    setNewName('');
    setNewDesc('');
    setNewGoal('');
    void saveCommunityCircle(owner, created, next, uid);
    onNotify(id ? `Grup "${created.name}" berhasil dibuat! Kode undangan: ${created.inviteCode}` : `Circle "${created.name}" created! Invite code: ${created.inviteCode}`, 'success');
  };

  const handlePostCheckIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCircle || !checkInText.trim()) return;
    const entry: CircleCheckIn = {
      id: `ci-${Date.now()}`,
      circleId: activeCircle.id,
      authorUid: actorId,
      authorName: player.name,
      dateKey: getTodayDateKey(),
      commitmentText: checkInText.trim().slice(0, 320),
      completed: checkInDone,
      cheers: 0,
      createdAt: Date.now(),
    };
    const ensuredMemberIds = activeCircle.memberIds.includes(actorId)
      ? activeCircle.memberIds
      : [...activeCircle.memberIds, actorId];
    const updated: CommunityCircle = {
      ...activeCircle,
      memberIds: ensuredMemberIds,
      memberCount: activeCircle.memberIds.includes(actorId) ? activeCircle.memberCount : activeCircle.memberCount + 1,
      checkIns: [entry, ...activeCircle.checkIns].slice(0, 40),
    };
    const next = circles.map((c) => (c.id === updated.id ? updated : c));
    setCircles(next);
    setCheckInText('');
    setCheckInDone(false);
    void saveCommunityCircle(owner, updated, next, uid);
    void postCircleCheckIn(owner, updated, entry, next, uid);
    onNotify(id ? 'Komitmen dibagikan ke grup!' : 'Commitment shared with your circle!', 'success');
  };

  const handleCheer = (checkIn: CircleCheckIn) => {
    if (!activeCircle) return;
    const updatedCheckIn: CircleCheckIn = { ...checkIn, cheers: checkIn.cheers + 1 };
    const updated: CommunityCircle = {
      ...activeCircle,
      checkIns: activeCircle.checkIns.map((ci) => (ci.id === checkIn.id ? updatedCheckIn : ci)),
    };
    const next = circles.map((c) => (c.id === updated.id ? updated : c));
    setCircles(next);
    void postCircleCheckIn(owner, updated, updatedCheckIn, next, uid);
  };

  return (
    <section className="anime-panel overflow-hidden">
      <div className="blender-bar flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="flex items-center gap-2">
          <Users className="size-4 text-emerald-700" />
          <h2 className="font-hud text-sm font-bold text-slate-900">
            {id ? 'GRUP KOMUNITAS & KOMITMEN BERSAMA' : 'COMMUNITY CIRCLES & SHARED COMMITMENTS'}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
        >
          <Plus className="size-3.5" />
          {id ? 'Buat Grup Baru' : 'New Circle'}
        </button>
      </div>

      <div className="p-4 space-y-4">
        <form onSubmit={handleJoinByCode} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
          <input
            value={inviteInput}
            onChange={(e) => setInviteInput(e.target.value)}
            placeholder={id ? 'Punya kode undangan? Misal HEALTH-2027' : 'Have an invite code? e.g. HEALTH-2027'}
            className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs"
          />
          <button type="submit" className="rounded border border-sky-400 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-900 hover:bg-sky-100">
            {id ? 'Gabung via Kode' : 'Join by Code'}
          </button>
        </form>

        {showCreate && (
          <form onSubmit={handleCreateCircle} className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
            <h3 className="text-xs font-bold text-indigo-950">{id ? 'Buat Grup Komitmen Bersama' : 'Create a Shared Commitment Circle'}</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={id ? 'Nama grup (mis. Tim Pagi Sehat)' : 'Circle name'}
                className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <select
                value={newDim}
                onChange={(e) => setNewDim(e.target.value as DevelopmentDimension)}
                className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                {DEVELOPMENT_DIMENSIONS.map((d) => (
                  <option key={d.id} value={d.id}>{id ? d.labelId : d.labelEn}</option>
                ))}
              </select>
            </div>
            <input
              required
              value={newGoal}
              onChange={(e) => setNewGoal(e.target.value)}
              placeholder={id ? 'Komitmen bersama (mis. Olahraga 3x seminggu & jurnal malam)' : 'Shared weekly commitment'}
              className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                value={newSchedule}
                onChange={(e) => setNewSchedule(e.target.value)}
                placeholder={id ? 'Jadwal kegiatan' : 'Activity schedule'}
                className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"
              />
              <select
                value={newProgramTag}
                onChange={(e) => setNewProgramTag(e.target.value as CommunityCircle['programTag'])}
                className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="general">{id ? 'Komunitas Umum' : 'General Community'}</option>
                <option value="thrive_at_work">Level Up Career</option>
                <option value="ride_to_thrive">Level Up Health</option>
                <option value="reflection_7d">{id ? 'Refleksi 7 Dimensi' : '7D Reflection'}</option>
              </select>
            </div>
            <textarea
              rows={2}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder={id ? 'Deskripsi singkat grup (opsional)' : 'Short circle description (optional)'}
              className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs"
            />
            <div className="flex gap-2">
              <button type="submit" className="rounded bg-slate-900 px-3 py-1.5 text-xs font-bold text-white">
                {id ? 'Simpan Grup' : 'Create Circle'}
              </button>
              <button type="button" onClick={() => setShowCreate(false)} className="rounded border border-slate-300 bg-white px-3 py-1.5 text-xs">
                {id ? 'Batal' : 'Cancel'}
              </button>
            </div>
          </form>
        )}

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            {circles.map((circle) => {
              const selected = activeCircle?.id === circle.id;
              const joined = circle.memberIds.includes(actorId);
              return (
                <button
                  key={circle.id}
                  type="button"
                  onClick={() => setSelectedId(circle.id)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    selected ? 'border-emerald-500 bg-emerald-50/70' : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{circle.name}</span>
                    {joined && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-900">
                        {id ? 'Tergabung' : 'Joined'}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">{circle.description}</p>
                  <p className="mt-1.5 font-mono text-[10px] text-slate-500">
                    {circle.memberCount} {id ? 'anggota' : 'members'} · {circle.scheduleLabel}
                  </p>
                </button>
              );
            })}
          </div>

          {activeCircle && (
            <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-hud text-base font-bold text-slate-900">{activeCircle.name}</h3>
                  <p className="text-xs text-slate-600">{activeCircle.description}</p>
                  <p className="mt-1 font-mono text-[11px] text-slate-500">
                    {id ? 'Fasilitator:' : 'Facilitator:'} {activeCircle.facilitatorName} · {id ? 'Kode:' : 'Code:'} <strong>{activeCircle.inviteCode}</strong>
                  </p>
                </div>
                {!isMember && (
                  <button
                    type="button"
                    onClick={() => handleJoinCircle(activeCircle)}
                    className="rounded bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    {id ? 'Gabung Grup' : 'Join Circle'}
                  </button>
                )}
              </div>

              <div className="rounded border border-sky-200 bg-sky-50 p-3 text-xs text-sky-950">
                <strong>{id ? 'Komitmen Bersama: ' : 'Shared Goal: '}</strong>
                {activeCircle.sharedGoal}
              </div>

              <form onSubmit={handlePostCheckIn} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <textarea
                  rows={2}
                  value={checkInText}
                  onChange={(e) => setCheckInText(e.target.value)}
                  placeholder={id ? 'Bagikan komitmen atau progres kegiatanmu hari ini di grup…' : 'Share today’s commitment or progress with the circle…'}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={checkInDone}
                      onChange={(e) => setCheckInDone(e.target.checked)}
                    />
                    {id ? 'Tandai sudah dijalankan hari ini' : 'Mark as completed today'}
                  </label>
                  <button
                    type="submit"
                    className="flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <Send className="size-3.5" />
                    {id ? 'Kirim Check-in' : 'Post Check-in'}
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <h4 className="font-mono text-[11px] font-bold text-slate-600">
                  {id ? 'AKTIVITAS KOMITMEN TERBARU' : 'RECENT COMMITMENT CHECK-INS'}
                </h4>
                {activeCircle.checkIns.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    {id ? 'Belum ada check-in. Jadilah yang pertama membagikan komitmen hari ini!' : 'No check-ins yet. Be the first to share today’s commitment!'}
                  </p>
                ) : (
                  activeCircle.checkIns.map((ci) => (
                    <div key={ci.id} className="rounded border border-slate-200 p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 flex items-center gap-1">
                          {ci.authorName}
                          {ci.completed && <CheckCircle2 className="size-3.5 text-emerald-600" />}
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">{ci.dateKey}</span>
                      </div>
                      <p className="text-slate-800">{ci.commitmentText}</p>
                      <button
                        type="button"
                        onClick={() => handleCheer(ci)}
                        className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-800 hover:bg-rose-100"
                      >
                        <Heart className="size-3" />
                        {id ? 'Semangat!' : 'Encourage'} ({ci.cheers})
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

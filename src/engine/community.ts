import type { DevelopmentDimension } from './v2/dimensions';

export interface CircleCheckIn {
  id: string;
  circleId: string;
  authorUid: string;
  authorName: string;
  dateKey: string;
  commitmentText: string;
  completed: boolean;
  cheers: number;
  createdAt: number;
}

export interface CommunityCircle {
  id: string;
  name: string;
  description: string;
  dimension: DevelopmentDimension;
  programTag: 'general' | 'thrive_at_work' | 'ride_to_thrive' | 'reflection_7d';
  scheduleLabel: string;
  sharedGoal: string;
  inviteCode: string;
  facilitatorName: string;
  memberIds: string[];
  memberCount: number;
  checkIns: CircleCheckIn[];
  createdAt: number;
  source: 'starter' | 'cloud';
}

export const STARTER_COMMUNITY_CIRCLES: readonly CommunityCircle[] = [
  {
    id: 'circle-thrive-at-work',
    name: 'Level Up Career Circle',
    description: 'Komunitas praktisi kerja sehat untuk menjaga ritme fokus, batas jam kerja, dan pencegahan burnout bersama.',
    dimension: 'CAREER',
    programTag: 'thrive_at_work',
    scheduleLabel: 'Senin–Jumat · Check-in 08:30 & 17:30',
    sharedGoal: 'Tutup jam kerja tepat waktu dan selesaikan 3 prioritas utama tanpa burnout.',
    inviteCode: 'CAREER-2027',
    facilitatorName: 'Fasilitator Level Up Career',
    memberIds: ['seed-facilitator-1'],
    memberCount: 24,
    checkIns: [
      {
        id: 'ci-seed-1',
        circleId: 'circle-thrive-at-work',
        authorUid: 'seed-facilitator-1',
        authorName: 'Tim Fasilitator',
        dateKey: '2026-12-14',
        commitmentText: 'Hari ini fokus 2 sesi deep work 45 menit dan berhenti cek pesan kerja pukul 19:00.',
        completed: true,
        cheers: 6,
        createdAt: 1765700000000,
      },
    ],
    createdAt: 1765000000000,
    source: 'starter',
  },
  {
    id: 'circle-ride-to-thrive',
    name: 'Level Up Health',
    description: 'Grup komitmen bergerak aktif, menjaga pola tidur, dan membangun kebiasaan sehat bersama.',
    dimension: 'HEALTH',
    programTag: 'ride_to_thrive',
    scheduleLabel: '3x Seminggu · Latihan & Check-in Fisik',
    sharedGoal: 'Akumulasi 120 menit latihan aerobik/kekuatan mingguan + tidur minimal 7 jam.',
    inviteCode: 'HEALTH-2027',
    facilitatorName: 'Koordinator Level Up Health',
    memberIds: ['seed-rtt-1'],
    memberCount: 31,
    checkIns: [
      {
        id: 'ci-seed-2',
        circleId: 'circle-ride-to-thrive',
        authorUid: 'seed-rtt-1',
        authorName: 'Komunitas Level Up Health',
        dateKey: '2026-12-14',
        commitmentText: 'Selesai 35 menit jalan pagi + peregangan pemulihan 10 menit.',
        completed: true,
        cheers: 9,
        createdAt: 1765710000000,
      },
    ],
    createdAt: 1765000000000,
    source: 'starter',
  },
  {
    id: 'circle-7d-reflection',
    name: 'Refleksi 7 Dimensi & Rasa Syukur',
    description: 'Ruang hangat untuk menjaga konsistensi jurnal harian, keheningan spiritual, dan refleksi 7 dimensi.',
    dimension: 'PURPOSE',
    programTag: 'reflection_7d',
    scheduleLabel: 'Setiap Hari · Jeda Pagi & Malam',
    sharedGoal: 'Tulis 1 catatan syukur & 1 refleksi dimensi setiap minggu.',
    inviteCode: 'REFLEKSI-7D',
    facilitatorName: 'Pendamping Refleksi 7D',
    memberIds: ['seed-ref-1'],
    memberCount: 19,
    checkIns: [
      {
        id: 'ci-seed-3',
        circleId: 'circle-7d-reflection',
        authorUid: 'seed-ref-1',
        authorName: 'Pendamping 7D',
        dateKey: '2026-12-14',
        commitmentText: 'Menyelesaikan refleksi dimensi Spiritual dan mencatat 3 hal yang disyukuri hari ini.',
        completed: true,
        cheers: 5,
        createdAt: 1765720000000,
      },
    ],
    createdAt: 1765000000000,
    source: 'starter',
  },
];

export function generateInviteCode(name: string): string {
  const prefix = name
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6) || 'CIRCLE';
  const suffix = Math.random().toString(36).toUpperCase().slice(2, 6);
  return `${prefix}-${suffix}`;
}

export function mergeCommunityCircles(localCircles: CommunityCircle[], cloudCircles: CommunityCircle[]): CommunityCircle[] {
  const map = new Map<string, CommunityCircle>();
  for (const starter of STARTER_COMMUNITY_CIRCLES) {
    map.set(starter.id, starter);
  }
  for (const local of localCircles) {
    map.set(local.id, local);
  }
  for (const cloud of cloudCircles) {
    const existing = map.get(cloud.id);
    map.set(cloud.id, {
      ...existing,
      ...cloud,
      checkIns: cloud.checkIns.length > 0 ? cloud.checkIns : existing?.checkIns || [],
      source: 'cloud',
    });
  }
  // Update built-in groups without overwriting members or their check-ins.
  for (const starter of STARTER_COMMUNITY_CIRCLES) {
    const existing = map.get(starter.id);
    if (existing && ['THRIVE-2027', 'RTT-RIDE27'].includes(existing.inviteCode)) {
      map.set(starter.id, { ...existing, name: starter.name, description: starter.description,
        inviteCode: starter.inviteCode, facilitatorName: starter.facilitatorName });
    }
  }
  return [...map.values()].sort((a, b) => b.createdAt - a.createdAt);
}

export function loadLocalCommunityCircles(owner: string): CommunityCircle[] {
  try {
    const raw = localStorage.getItem(`levelup_community_v1:${owner}`);
    if (!raw) return [...STARTER_COMMUNITY_CIRCLES];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? mergeCommunityCircles(parsed as CommunityCircle[], [])
      : [...STARTER_COMMUNITY_CIRCLES];
  } catch {
    return [...STARTER_COMMUNITY_CIRCLES];
  }
}

export function saveLocalCommunityCircles(owner: string, circles: CommunityCircle[]): void {
  try {
    localStorage.setItem(`levelup_community_v1:${owner}`, JSON.stringify(circles.slice(0, 40)));
  } catch {
    // ignore quota errors
  }
}

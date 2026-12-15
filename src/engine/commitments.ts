import type { DevelopmentDimension } from './v2/dimensions';

export type CommitmentCadence = 'daily' | 'weekdays' | 'weekly';

export interface PersonalCommitment {
  id: string;
  title: string;
  note: string;
  dimension: DevelopmentDimension;
  cadence: CommitmentCadence;
  reminderTime: string; // HH:mm
  reminderEnabled: boolean;
  sendToSmartwatch: boolean;
  targetDaysPerWeek: number;
  completedDates: string[]; // YYYY-MM-DD
  createdAt: number;
  updatedAt: number;
}

export type WearableBrand = 'amazfit' | 'garmin' | 'apple_watch';

export interface WearableDeviceConfig {
  primaryBrand: WearableBrand;
  amazfitEnabled: boolean;
  amazfitDeviceModel: string;
  amazfitPairTokenMasked: string;
  mirrorViaPwaPush: boolean;
  quietHoursStart: string; // HH:mm
  quietHoursEnd: string;   // HH:mm
  lastSyncAt: number | null;
}

export const DEFAULT_WEARABLE_CONFIG: WearableDeviceConfig = {
  primaryBrand: 'amazfit',
  amazfitEnabled: true,
  amazfitDeviceModel: 'Amazfit Balance / GTR / GTS (Zepp OS 3+)',
  amazfitPairTokenMasked: '',
  mirrorViaPwaPush: true,
  quietHoursStart: '22:00',
  quietHoursEnd: '06:00',
  lastSyncAt: null,
};

export interface WearableBrandSupport {
  brand: WearableBrand;
  name: string;
  status: 'active' | 'research';
  channelId: string;
  channelEn: string;
  detailId: string;
  detailEn: string;
}

export const WEARABLE_SUPPORT_MATRIX: readonly WearableBrandSupport[] = [
  {
    brand: 'amazfit',
    name: 'Amazfit (Zepp OS)',
    status: 'active',
    channelId: 'Zepp OS Custom App + PWA Push Mirroring',
    channelEn: 'Zepp OS Custom App + PWA Push Mirroring',
    detailId: 'Dipilih sebagai integrasi awal karena Zepp OS mendukung pengembangan mini-app kustom secara terbuka. Pengingat komitmen & refleksi dikirim ke jam melalui endpoint companion dan notifikasi HP.',
    detailEn: 'Chosen first because Zepp OS openly supports custom mini-app development. Commitment and reflection reminders sync to the watch via the companion endpoint and phone push mirroring.',
  },
  {
    brand: 'garmin',
    name: 'Garmin (Connect IQ)',
    status: 'research',
    channelId: 'PWA Push Mirroring aktif · Connect IQ sedang dipelajari',
    channelEn: 'PWA Push Mirroring active · Connect IQ under study',
    detailId: 'Notifikasi pengingat sudah otomatis muncul di jam Garmin lewat notifikasi HP. Pengembangan app Connect IQ & sinkronisasi aktivitas sedang dipelajari.',
    detailEn: 'Reminder notifications already appear on Garmin watches via phone notifications. Native Connect IQ app and activity sync are under evaluation.',
  },
  {
    brand: 'apple_watch',
    name: 'Apple Watch (watchOS)',
    status: 'research',
    channelId: 'PWA Push Mirroring aktif · watchOS/HealthKit sedang dipelajari',
    channelEn: 'PWA Push Mirroring active · watchOS/HealthKit under study',
    detailId: 'Notifikasi PWA iOS otomatis muncul di Apple Watch. Integrasi native watchOS & Apple HealthKit memerlukan companion iOS native yang sedang dipelajari.',
    detailEn: 'iOS PWA notifications already mirror to Apple Watch. Native watchOS & HealthKit sync requires a native iOS companion currently under study.',
  },
];

export function normalizeHHMM(input: string, fallback = '08:00'): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(input.trim());
  return match ? `${match[1]}:${match[2]}` : fallback;
}

export function isWithinQuietHours(hhmm: string, start: string, end: string): boolean {
  const toMinutes = (val: string) => {
    const [h, m] = normalizeHHMM(val, '00:00').split(':').map(Number);
    return h * 60 + m;
  };
  const nowMin = toMinutes(hhmm);
  const startMin = toMinutes(start);
  const endMin = toMinutes(end);
  if (startMin === endMin) return false;
  if (startMin < endMin) return nowMin >= startMin && nowMin < endMin;
  return nowMin >= startMin || nowMin < endMin;
}

export function computeCommitmentStreak(completedDates: string[], todayDateKey: string): number {
  const unique = new Set(completedDates);
  if (unique.size === 0) return 0;
  const cursor = new Date(`${todayDateKey}T00:00:00`);
  if (!unique.has(todayDateKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while (streak < 365) {
    const y = cursor.getFullYear();
    const m = String(cursor.getMonth() + 1).padStart(2, '0');
    const d = String(cursor.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    if (!unique.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getWeeklyCompletionCount(completedDates: string[], todayDateKey: string): number {
  const today = new Date(`${todayDateKey}T00:00:00`);
  const cutoff = new Date(today);
  cutoff.setDate(today.getDate() - 6);
  const cutoffMs = cutoff.getTime();
  const todayMs = today.getTime();
  return [...new Set(completedDates)].filter((dateKey) => {
    const ms = Date.parse(`${dateKey}T00:00:00`);
    return Number.isFinite(ms) && ms >= cutoffMs && ms <= todayMs;
  }).length;
}

export function getDueReminders(
  commitments: PersonalCommitment[],
  now: Date,
  wearable: WearableDeviceConfig
): PersonalCommitment[] {
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (isWithinQuietHours(hhmm, wearable.quietHoursStart, wearable.quietHoursEnd)) {
    return [];
  }
  const dayOfWeek = now.getDay(); // 0=Sun..6=Sat
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return commitments.filter((item) => {
    if (!item.reminderEnabled) return false;
    if (item.completedDates.includes(todayKey)) return false;
    if (normalizeHHMM(item.reminderTime) !== hhmm) return false;
    if (item.cadence === 'weekdays' && (dayOfWeek === 0 || dayOfWeek === 6)) return false;
    return true;
  });
}

export function buildCommitmentsIcs(commitments: PersonalCommitment[], dateKey: string): string {
  const cleanDate = dateKey.replace(/-/g, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Level Up//Commitments & Smartwatch Reminders//EN',
  ];
  for (const item of commitments.filter((c) => c.reminderEnabled)) {
    const [hh, mm] = normalizeHHMM(item.reminderTime).split(':');
    const rrule =
      item.cadence === 'weekdays'
        ? 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR'
        : item.cadence === 'weekly'
          ? 'RRULE:FREQ=WEEKLY'
          : 'RRULE:FREQ=DAILY';
    lines.push(
      'BEGIN:VEVENT',
      `UID:levelup-commitment-${item.id}@levelup.sociopreneur.online`,
      `DTSTART:${cleanDate}T${hh}${mm}00`,
      `SUMMARY:[Level Up] ${item.title.replace(/[\r\n]/g, ' ')}`,
      `DESCRIPTION:${(item.note || 'Komitmen pribadi Level Up').replace(/[\r\n]/g, ' ')}`,
      rrule,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${item.title.replace(/[\r\n]/g, ' ')}`,
      'TRIGGER:-PT0M',
      'END:VALARM',
      'END:VEVENT'
    );
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function loadLocalCommitments(owner: string): PersonalCommitment[] {
  try {
    const raw = localStorage.getItem(`levelup_commitments_v1:${owner}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PersonalCommitment[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalCommitments(owner: string, items: PersonalCommitment[]): void {
  try {
    localStorage.setItem(`levelup_commitments_v1:${owner}`, JSON.stringify(items.slice(0, 80)));
  } catch {
    // ignore quota errors
  }
}

export function loadLocalWearableConfig(owner: string): WearableDeviceConfig {
  try {
    const raw = localStorage.getItem(`levelup_wearable_v1:${owner}`);
    if (!raw) return { ...DEFAULT_WEARABLE_CONFIG };
    return { ...DEFAULT_WEARABLE_CONFIG, ...(JSON.parse(raw) as Partial<WearableDeviceConfig>) };
  } catch {
    return { ...DEFAULT_WEARABLE_CONFIG };
  }
}

export function saveLocalWearableConfig(owner: string, cfg: WearableDeviceConfig): void {
  try {
    localStorage.setItem(`levelup_wearable_v1:${owner}`, JSON.stringify(cfg));
  } catch {
    // ignore quota errors
  }
}

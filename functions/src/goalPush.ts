export type Preferences = { time: string; zone: string; lang: 'id' | 'en'; details: boolean };
type Update = { date: string; status: string; next?: string };
type Step = { id: string; archived?: boolean; completed?: boolean; dreamGoal?: string; updates?: Update[] };
export type Profile = {
  goal: string;
  dreamSteps: Step[];
  dailyQuestDate?: string;
  quests?: { completed: boolean; dreamStepId?: string }[];
};

export function localClock(ms: number, zone: string) {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(ms);
  const fields = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    date: fields.year + '-' + fields.month + '-' + fields.day,
    time: fields.hour + ':' + fields.minute,
  };
}

// Recompute after each delivery so a DST change never shifts tomorrow's reminder.
export function nextDue(ms: number, pref: Preferences, lastDate = '') {
  const now = localClock(ms, pref.zone);
  let delta = Date.parse(now.date + 'T' + pref.time + 'Z') - Date.parse(now.date + 'T' + now.time + 'Z');
  if (delta <= 0 || now.date === lastDate) delta += 86400000;
  let candidate = Math.floor(ms / 60000) * 60000 + delta;
  const target = new Date(Date.parse(now.date + 'T' + now.time + 'Z') + delta).toISOString().slice(0, 16);
  for (let i = 0; i < 2; i++) {
    const c = localClock(candidate, pref.zone);
    const diff = Date.parse(target + 'Z') - Date.parse(c.date + 'T' + c.time + 'Z');
    if (!diff) break;
    // A nonexistent spring-forward time uses the later of the two possible slots.
    if (i === 1) return Math.max(candidate, candidate + diff);
    candidate += diff;
  }
  return candidate;
}

const short = (text: unknown, n: number) =>
  typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, n) : '';
export function reminder(profile: Profile, pref: Preferences, date: string) {
  const id = pref.lang === 'id';
  const steps = profile.dreamSteps || [];
  const groups = new Map<string, Step[]>();
  for (const s of steps) {
    if (s.archived) continue;
    const name = s.dreamGoal || profile.goal;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name)!.push(s);
  }
  const win = steps.find((s) => s.updates?.at(-1)?.status === 'achieved' && s.updates.at(-1)?.date === date);
  if (win)
    return id
      ? 'Selamat atas pencapaianmu! Ada hal lain yang ingin kamu capai?'
      : 'Congratulations! What else would you like to achieve?';
  if (!groups.size)
    return steps.some((s) => s.updates?.at(-1)?.status === 'achieved')
      ? id
        ? 'Sudah siap menentukan impian berikutnya?'
        : 'Ready to choose your next goal?'
      : null;
  const pending = [...groups].filter(([, g]) => g[0].updates?.at(-1)?.date !== date);
  if (!pending.length) return null;
  const [name, g] =
    pending.find(([, items]) => items.every((s) => s.completed)) ??
    pending.find(([, items]) => items[0].updates?.at(-1)?.next) ??
    pending[0];
  const last = g[0].updates?.at(-1);
  const goal = pref.details ? short(name, 48) : '';
  const prefix = goal ? goal + ' · ' : '';
  const plan = pref.details && short(last?.next, 72);
  if (g.every((s) => s.completed))
    return (
      prefix +
      (id
        ? 'Semua tahap selesai. Apakah impianmu sudah tercapai?'
        : 'All steps are done. Did you reach your goal?')
    );
  if (plan)
    return (
      prefix +
      (id ? 'Bagaimana kelanjutan rencanamu “' + plan + '”?' : 'How did your plan “' + plan + '” go?')
    );
  if (last?.status === 'blocked')
    return (
      prefix +
      (id
        ? 'Kendala terakhir masih ada? Yuk, cari langkah yang lebih ringan.'
        : 'Still stuck? Let’s find a smaller step.')
    );
  if (
    profile.dailyQuestDate === date &&
    profile.quests?.some((q) => q.completed && g.some((s) => s.id === q.dreamStepId))
  )
    return (
      prefix +
      (id
        ? 'Tugasmu sudah selesai. Apa hasilnya untuk impianmu?'
        : 'You finished a task. What changed for your goal?')
    );
  if (last?.next) return id ? 'Bagaimana rencana yang terakhir kamu buat?' : 'How did your last plan go?';
  return (
    prefix +
    (id
      ? 'Bagaimana progresmu hari ini? Yuk, ceritakan ke Level Up Coach.'
      : 'How is your goal going today? Check in with Level Up Coach.')
  );
}

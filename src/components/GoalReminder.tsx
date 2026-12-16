import { useState, useEffect } from 'react';
import { Bell } from 'lucide-react';
import type { Language } from '../types';
import { canPush, disablePush, enablePush, savedPush } from '../services/goalPush';

export function GoalReminder({ uid, lang }: { uid: string; lang: Language }) {
  const id = lang === 'id';
  const [active, setActive] = useState(() => {
    const saved = savedPush();
    return saved?.uid === uid && canPush() && Notification.permission === 'granted' ? saved : null;
  });
  const [time, setTime] = useState(active?.time || '19:00');
  const [details, setDetails] = useState(active?.details || false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  useEffect(() => {
    if (!active) return;
    let live = true;
    void navigator.serviceWorker
      .getRegistration()
      .then((sw) => sw?.pushManager.getSubscription())
      .then((sub) => {
        if (live && !sub) setActive(null);
      })
      .catch(() => {
        if (live) setActive(null);
      });
    return () => {
      live = false;
    };
  }, [active]);
  async function change(off: boolean) {
    setBusy(true);
    setMessage('');
    try {
      if (off) {
        await disablePush();
        setActive(null);
        setMessage(id ? 'Pengingat dinonaktifkan.' : 'Reminders disabled.');
      } else {
        setActive(await enablePush(uid, time, details, lang));
        setMessage(id ? 'Jadwal tersimpan untuk perangkat ini.' : 'Schedule saved for this device.');
      }
    } catch {
      setMessage(
        Notification.permission === 'denied'
          ? id
            ? 'Izinkan notifikasi di pengaturan situs lalu coba lagi.'
            : 'Allow notifications in site settings and retry.'
          : id
            ? 'Perubahan belum tersimpan. Periksa koneksi dan coba lagi.'
            : 'Could not save changes. Check your connection and retry.',
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-slate-800">
      <summary className="cursor-pointer font-semibold text-sky-900">
        <Bell className="mx-1 inline" size={16} />
        {id ? 'Pengingat harian' : 'Daily reminders'} ·{' '}
        {active ? active.time + ' ' + active.zone : id ? 'Nonaktif' : 'Off'}
      </summary>
      {!canPush() ? (
        <p className="mt-2">
          {id
            ? 'Gunakan browser yang mendukung notifikasi. Di iPhone, tambahkan Level Up ke Layar Utama lalu buka dari ikonnya.'
            : 'Use a browser with push support. On iPhone, add Level Up to your Home Screen and open it there.'}
        </p>
      ) : (
        <fieldset disabled={busy} className="mt-3 space-y-3">
          <p>
            {id
              ? 'Coach akan mengingatkanmu meski aplikasi ditutup. Kalau semua impian aktif sudah kamu perbarui hari ini, pengingat rutin dilewati.'
              : 'Coach can remind you even when the app is closed. Daily reminders are skipped when all active goals have updates today.'}
          </p>
          <label className="block">
            {id ? 'Jam pengingat' : 'Reminder time'} · {zone}
            <select
              className="ml-2 rounded-lg border bg-white p-2"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            >
              {Array.from({ length: 96 }, (_, i) => {
                const value =
                  String(Math.floor(i / 4)).padStart(2, '0') + ':' + String((i % 4) * 15).padStart(2, '0');
                return <option key={value}>{value}</option>;
              })}
            </select>
          </label>
          <label className="flex items-start gap-2">
            <input
              className="mt-1"
              type="checkbox"
              checked={details}
              onChange={(e) => setDetails(e.target.checked)}
            />
            {id
              ? 'Tampilkan impian dan rencana terakhir di notifikasi, termasuk di layar terkunci.'
              : 'Show my goal and last plan in notifications, including on the lock screen.'}
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded-lg bg-sky-700 px-4 py-2 font-bold text-white"
              onClick={() => change(false)}
            >
              {active
                ? id
                  ? 'Simpan jadwal'
                  : 'Save schedule'
                : id
                  ? 'Aktifkan notifikasi'
                  : 'Enable notifications'}
            </button>
            {active && (
              <button type="button" className="font-semibold underline" onClick={() => change(true)}>
                {id ? 'Matikan' : 'Turn off'}
              </button>
            )}
          </div>
        </fieldset>
      )}
      <p role="status">{message}</p>
    </details>
  );
}

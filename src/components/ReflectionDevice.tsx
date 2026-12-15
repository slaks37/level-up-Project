import { useRef, useState, useEffect } from 'react';
import { Watch } from 'lucide-react';
import { readPulse, weeklySteps } from '../engine/weeklyReflection';
import { getTodayDateKey } from '../engine/science';

interface Sensor extends EventTarget {
  value?: DataView;
  startNotifications(): Promise<unknown>;
}
interface Device extends EventTarget {
  gatt?: {
    disconnect(): void;
    connect(): Promise<{
      getPrimaryService(name: string): Promise<{ getCharacteristic(name: string): Promise<Sensor> }>;
    }>;
  };
}
interface Bluetooth {
  requestDevice(options: { filters: { services: string[] }[] }): Promise<Device>;
}

export function ReflectionDevice({ id, onSteps }: { id: boolean; onSteps: (text: string) => void }) {
  const bluetooth = (navigator as Navigator & { bluetooth?: Bluetooth }).bluetooth;
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [steps, setMessageSteps] = useState('');
  const setSteps = (text: string, valid = true) => {
    setMessageSteps(text);
    onSteps(valid ? text : '');
  };
  const cleanup = useRef(() => {});
  const live = useRef(0);
  useEffect(
    () => () => {
      live.current++;
      cleanup.current();
      onSteps('');
    },
    [onSteps],
  );
  const connect = async () => {
    if (!bluetooth) return;
    const attempt = ++live.current;
    setBusy(true);
    setMessage(id ? 'Pilih perangkat…' : 'Choose a device…');
    let device: Device | undefined;
    let sensor: Sensor | undefined;
    let timer: number;
    function stop(text: string) {
      if (live.current !== attempt) return;
      live.current++;
      cleanup.current();
      setBusy(false);
      setMessage(text);
    }
    const disconnected = () => stop(id ? 'Koneksi terputus.' : 'Disconnected.');
    const stale = () => setMessage(id ? 'Menunggu pembacaan baru…' : 'Waiting for a fresh reading…');
    const update = () => {
      if (live.current !== attempt) return;
      const pulse = sensor?.value && readPulse(sensor.value);
      if (!pulse) {
        stale();
        return;
      }
      setMessage(pulse + ' BPM · ' + new Date().toLocaleTimeString());
      window.clearTimeout(timer);
      timer = window.setTimeout(stale, 10000);
    };
    cleanup.current = () => {
      window.clearTimeout(timer);
      sensor?.removeEventListener('characteristicvaluechanged', update);
      device?.removeEventListener('gattserverdisconnected', disconnected);
      device?.gatt?.disconnect();
    };
    try {
      device = await bluetooth.requestDevice({ filters: [{ services: ['heart_rate'] }] });
      if (attempt !== live.current) return;
      if (!device.gatt) throw Error();
      device.addEventListener('gattserverdisconnected', disconnected);
      const server = await device.gatt.connect();
      if (attempt !== live.current) {
        device.gatt.disconnect();
        return;
      }
      const service = await server.getPrimaryService('heart_rate');
      sensor = await service.getCharacteristic('heart_rate_measurement');
      if (attempt !== live.current) return;
      stale();
      sensor.addEventListener('characteristicvaluechanged', update);
      await sensor.startNotifications();
    } catch (e) {
      stop(
        e instanceof Error && e.name === 'NotFoundError'
          ? id
            ? 'Pemilihan dibatalkan.'
            : 'Selection cancelled.'
          : id
            ? 'Tidak dapat membaca sensor. Cek izin dan mode siaran detak jantung.'
            : 'Check permissions and heart rate broadcast mode.',
      );
    }
  };
  return (
    <details
      className="mt-5 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-950"
      onToggle={(e) => {
        if (!e.currentTarget.open && busy) {
          live.current++;
          cleanup.current();
          setBusy(false);
          setMessage('');
        }
      }}
    >
      <summary className="cursor-pointer font-bold">
        <Watch className="inline" size={18} />{' '}
        {id ? 'Hubungkan jam atau sensor · opsional' : 'Connect watch or sensor · optional'}
      </summary>
      <p className="my-3">
        {id
          ? 'Aktifkan siaran detak jantung Bluetooth LE pada jam atau sensor yang mendukungnya. Data hanya tampil di perangkat ini, tidak disimpan, dikirim ke AI, atau dihitung sebagai skor kesehatan.'
          : 'Enable Bluetooth LE heart rate broadcast on a compatible device. Measurements stay on this screen and are never saved, sent to AI or scored.'}
      </p>
      {bluetooth && window.isSecureContext ? (
        <button
          className="rounded-lg bg-sky-700 px-4 py-2 font-bold text-white"
          onClick={() => {
            if (!busy) void connect();
            else {
              live.current++;
              cleanup.current();
              setBusy(false);
              setMessage('');
            }
          }}
        >
          {busy ? (id ? 'Putuskan' : 'Disconnect') : id ? 'Hubungkan Bluetooth' : 'Connect Bluetooth'}
        </button>
      ) : (
        <p>
          {id
            ? 'Bluetooth web tidak tersedia di browser ini. Gunakan impor langkah.'
            : 'Web Bluetooth unavailable. Import steps instead.'}
        </p>
      )}
      <p role="status" className="mt-2 font-bold">
        {message}
      </p>
      <label className="mt-4 block border-t border-sky-200 pt-4">
        {id ? 'Impor jumlah langkah harian dari jam (CSV)' : 'Import daily steps (CSV)'}
        <br />
        <code>date,steps</code> · {id ? 'contoh baris' : 'sample row'} <code>{getTodayDateKey()},4500</code>
        <input
          className="mt-2 block w-full file:mr-2 file:rounded-lg file:bg-white file:p-2"
          type="file"
          accept=".csv,text/csv"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            e.target.value = '';
            try {
              if (file.size > 500000) throw Error();
              const data = weeklySteps(await file.text(), getTodayDateKey());
              setSteps(
                id
                  ? `${data.steps.toLocaleString('id-ID')} langkah · ${data.days} dari 7 hari tercatat`
                  : `${data.steps} steps · ${data.days} of 7 days recorded`,
              );
            } catch {
              setSteps(
                id
                  ? 'Periksa format CSV, tanggal unik dalam 7 hari terakhir dan ukuran maksimal 500 KB.'
                  : 'Check CSV, unique dates in the last week and 500 KB limit.',
                false,
              );
            }
          }}
        />
      </label>
      <p role="status" className="font-bold">
        {steps}
      </p>
    </details>
  );
}

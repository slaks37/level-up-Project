import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, ArrowRight } from 'lucide-react';
import { HERO_VIDEO, HERO_YOUTUBE_WATCH_URL } from '../data/homepageContent';
import { loadSavedLanguage } from '../services/storageService';

const key = 'levelup:welcome:qKaItH9jcpc';

export function WelcomeTeaser() {
  const [open, setOpen] = useState(() => {
    try { return !localStorage.getItem(key); } catch { return true; }
  });
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [failed, setFailed] = useState(false);
  const id = loadSavedLanguage() === 'id';

  useEffect(() => {
    const modal = dialog.current;
    if (!modal || !open) return;
    const previous = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    modal.showModal();
    return () => {
      modal.close();
      document.documentElement.style.overflow = previous;
    };
  }, [open]);

  function finish() {
    try { localStorage.setItem(key, 'seen'); } catch { /* Storage may be disabled. */ }
    setOpen(false);
  }

  if (!open) return null;
  return (
    <dialog ref={dialog} onCancel={finish} aria-label="Level Up"
      className="m-auto rounded-3xl bg-white text-slate-900 shadow-xl backdrop:bg-sky-100/95"
      style={{ width: 'min(94vw, 46dvh, 480px)', maxHeight: '96dvh' }}>
      <video ref={player} src={HERO_VIDEO} autoPlay muted={muted} playsInline controls
        className="block w-full aspect-[9/16] bg-sky-50" style={{ maxHeight: 'calc(95dvh - 76px)' }}
        onEnded={finish} onError={() => setFailed(true)}
        onVolumeChange={e => setMuted(e.currentTarget.muted)} />
      <div className="flex items-center justify-between gap-1 p-2 text-sm font-bold">
        {failed ? <a className="p-3 text-sky-800" href={HERO_YOUTUBE_WATCH_URL} target="_blank" rel="noreferrer">YouTube ↗</a> :
          <button className="flex items-center gap-2 p-3 text-sky-800" onClick={() => {
            const video = player.current!;
            video.muted = !video.muted;
            if (video.paused) void video.play().catch(() => {});
          }}>
            {muted ? <Volume2 size={18}/> : <VolumeX size={18}/>}
            {muted ? (id ? 'Nyalakan suara' : 'Sound on') : (id ? 'Bisukan' : 'Mute')}
          </button>}
        <button className="flex items-center gap-1 rounded-full bg-sky-700 px-4 py-3 text-white" onClick={finish}>
          {id ? 'Lewati' : 'Skip'} <ArrowRight size={16}/>
        </button>
      </div>
    </dialog>
  );
}

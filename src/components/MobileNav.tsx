import { Award, CalendarDays, Compass, Dumbbell, Menu } from 'lucide-react';
import type { Language, MobileTab } from '../types';
import { appTabPaths } from '../routes';

const items = [
  { id:'status', label:['Hari Ini','Today'], icon:CalendarDays },
  { id:'dream', label:['Impian','Dream'], icon:Compass },
  { id:'gym', label:['Gym','Gym'], icon:Dumbbell },
  { id:'skills', label:['Tumbuh','Growth'], icon:Award },
  { id:'perks', label:['Lainnya','More'], icon:Menu },
] as const;

export function MobileNav({ activeTab, onSelectTab, pendingTasksCount, lang }: {
  activeTab: MobileTab; onSelectTab: (tab: MobileTab) => void; pendingTasksCount: number; lang: Language;
}) {
  return <nav aria-label={lang === 'id' ? 'Navigasi utama' : 'Primary navigation'}
    className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-300 bg-white/95 shadow-sm backdrop-blur lg:static lg:rounded-lg lg:border">
    <div className="mx-auto grid max-w-xl grid-cols-5">
      {items.map(({ id, label, icon:Icon }) => {
        const active = activeTab === id || (id === 'status' && activeTab === 'tasks');
        return <a key={id} href={appTabPaths[id]} aria-current={active ? 'page' : undefined}
          onClick={event=>{if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) { event.preventDefault(); onSelectTab(id); }}}
          className={`relative flex min-h-12 flex-col items-center justify-center gap-0.5 px-1 py-2 text-xs font-bold focus-visible:outline-2 lg:flex-row lg:gap-2 ${active ? 'bg-sky-50 text-sky-900' : 'text-slate-600 hover:bg-slate-50'}`}>
          <Icon aria-hidden="true" className="size-5" />
          {label[lang === 'id' ? 0 : 1]}
          {id === 'status' && pendingTasksCount > 0 && <span className="sr-only"> · {pendingTasksCount}</span>}
        </a>;
      })}
    </div>
  </nav>;
}

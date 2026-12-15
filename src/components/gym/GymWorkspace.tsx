import { BodyMeasurements } from './BodyMeasurements';
import { useEffect, useState, type ReactNode } from 'react';
import { Activity, ArrowDown, ArrowUp, Dumbbell, Flame, History, ListChecks, Timer, Trophy } from 'lucide-react';
import { alternatives, categories, categoryNames, equipmentNames, exerciseById, exercises, locationGear, type Exercise, type GymLocation } from '../../data/exercises';
import { completeWorkout, decodeLog, encodeSet, defaultTarget, elapsedMs, exerciseForWorkout, fitnessProgress, fromKg, generateProgram, MAX_EXERCISES, MAX_SETS,
  matchesExerciseQuest, matchingQuest, newSet, priorPerformance, progressionAdvice, recordsFor, restRemaining, sessionStats, startWorkout, styles, toKg, updatePause, validMetrics,
  type Metrics, type ProgramStyle, type WorkoutDraft, type WorkoutRecord, type WorkoutTemplate } from '../../engine/gym/workout';
import { workoutPlan } from '../../engine/coaching';
import { getJournalMoment, type DailyEvidence, type JournalEntry } from '../../engine/journal';
import { getEffectiveStreak } from '../../engine/science';
import type { useWorkoutData } from '../../services/workoutService';
import type { Language, PlayerProfile } from '../../types';
import { ModalShell } from '../Modals';

const action = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-sky-50 disabled:opacity-50';
const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-sky-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-900 disabled:opacity-50';
const field = 'min-h-11 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm';
const panel = 'anime-panel rounded-xl p-4 sm:p-5';
const sectionHeading = 'font-hud text-lg font-bold text-slate-900';
const local = (lang:Language, id:string, en:string) => lang === 'id' ? id : en;
const clock = (seconds:number) => [Math.floor(seconds / 60), seconds % 60].map(n=>String(n).padStart(2,'0')).join(':');

function ExerciseInfo({ exercise, lang, onChoose }: {exercise:Exercise; lang:Language; onChoose?:(exercise:Exercise)=>void}) {
  const i = lang === 'id' ? 0 : 1;
  return <details className="rounded-lg border border-slate-200 bg-white p-3">
    <summary className="cursor-pointer font-bold">{exercise.name[lang]}</summary>
    <div className="mt-2 space-y-2 text-sm text-slate-700">
      <p>{categoryNames[exercise.category][i]} · {equipmentNames[exercise.gear][i]} · {exercise.difficulty === 'beginner' ? local(lang,'Pemula','Beginner') : local(lang,'Menengah','Intermediate')}</p>
      <p>{local(lang,'Target otot','Muscle focus')} · {[exercise.primary,...exercise.secondary.filter(item=>item!==exercise.primary)].map(item=>categoryNames[item][i]).join(', ')}</p>
      <p>{exercise.cue[lang]}</p>
      <p>{local(lang,'Gunakan jangkauan yang nyaman dan hentikan gerakan jika terasa nyeri.','Use a comfortable range and stop the movement if it hurts.')}</p>
      {alternatives(exercise).length > 0 && <p>{local(lang,'Alternatif','Alternatives')} · {alternatives(exercise).map(item=>item.name[lang]).join(', ')}</p>}
      {onChoose && <button className={action} type="button" onClick={()=>onChoose(exercise)}>{local(lang,'Pilih latihan','Choose exercise')}</button>}
    </div>
  </details>;
}

function ExerciseLibrary({ lang, onChoose }: { lang:Language; onChoose?:(exercise:Exercise)=>void }) {
  const [search,setSearch] = useState('');
  const [category,setCategory] = useState('');
  const [muscle,setMuscle] = useState('');
  const [gear,setGear] = useState('');
  const [difficulty,setDifficulty] = useState('');
  const [location,setLocation] = useState('');
  const i = lang === 'id' ? 0 : 1;
  const found = exercises.filter(exercise => (!search || Object.values(exercise.name).join(' ').toLowerCase().includes(search.trim().toLowerCase())) &&
    (!gear || exercise.gear === gear) && (!category || exercise.category === category) &&
    (!muscle || [exercise.primary,...exercise.secondary].some(item=>item===muscle)) &&
    (!difficulty || exercise.difficulty===difficulty) && (!location || locationGear[location as GymLocation].includes(exercise.gear)));
  return <section className={panel}>
    <h2 className={sectionHeading}>{local(lang,'Perpustakaan latihan','Exercise library')}</h2>
    <div className="my-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
      <input className={field + ' col-span-2 sm:col-span-1'} aria-label={local(lang,'Cari latihan','Search exercises')} placeholder={local(lang,'Cari latihan','Search exercises')} value={search} onChange={event=>setSearch(event.target.value)} />
      <select className={field} aria-label={local(lang,'Kategori','Category')} value={category} onChange={e=>setCategory(e.target.value)}>
        <option value="">{local(lang,'Semua kategori','All categories')}</option>{categories.map(key=><option key={key} value={key}>{categoryNames[key][i]}</option>)}
      </select>
      <select className={field} aria-label={local(lang,'Otot','Muscle')} value={muscle} onChange={e=>setMuscle(e.target.value)}>
        <option value="">{local(lang,'Semua otot','All muscles')}</option>{categories.slice(0,7).map(key=><option key={key} value={key}>{categoryNames[key][i]}</option>)}
      </select>
      <select className={field} aria-label={local(lang,'Peralatan','Equipment')} value={gear} onChange={e=>setGear(e.target.value)}>
        <option value="">{local(lang,'Semua peralatan','All equipment')}</option>{Object.entries(equipmentNames).map(([key,names])=><option key={key} value={key}>{names[i]}</option>)}
      </select>
      <select className={field} aria-label={local(lang,'Tingkat kesulitan','Difficulty')} value={difficulty} onChange={e=>setDifficulty(e.target.value)}>
        <option value="">{local(lang,'Semua level','All levels')}</option><option value="beginner">{local(lang,'Pemula','Beginner')}</option><option value="intermediate">{local(lang,'Menengah','Intermediate')}</option>
      </select>
      <select className={field} aria-label={local(lang,'Lokasi','Location')} value={location} onChange={e=>setLocation(e.target.value)}>
        <option value="">{local(lang,'Semua lokasi','All locations')}</option><option value="home">{local(lang,'Rumah','Home')}</option>
        <option value="equipped">{local(lang,'Rumah dengan alat','Home with equipment')}</option><option value="gym">Gym</option><option value="outdoor">{local(lang,'Luar ruangan','Outdoors')}</option>
      </select>
    </div>
    <p className="mb-2 text-xs text-slate-600">{found.length} {local(lang,'latihan','exercises')}</p>
    <div className="grid gap-2 sm:grid-cols-2">{found.map(exercise=><ExerciseInfo key={exercise.id} exercise={exercise} lang={lang} onChoose={onChoose}/>)}</div>
  </section>;
}

function ProgramEditor({ template, lang, onEdit, onStart, onSave, canStart }: {
  template:WorkoutTemplate; lang:Language; onEdit:(template:WorkoutTemplate)=>void; onStart:()=>void; onSave:()=>void; canStart:boolean;
}) {
  const [selection,setSelection] = useState('');
  const days = lang === 'id' ? ['Min','Sen','Sel','Rab','Kam','Jum','Sab'] : ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const targets = template.targets;
  const replaceTargets = (next:WorkoutTemplate['targets']) => onEdit({...template,targets:next});
  const reorder = (index:number, target:number) => {
    const next = [...targets];
    [next[index],next[target]] = [next[target],next[index]];
    replaceTargets(next);
  };
  const available = exercises.filter(item=> !targets.some(target=>target.exerciseId===item.id));
  return <form className="space-y-4" onSubmit={e=>{e.preventDefault();onSave();}}>
    <label className="block text-sm font-semibold">{local(lang,'Nama program','Program name')}
      <input className={field} required maxLength={100} value={template.name} onChange={e=>onEdit({...template,name:e.target.value})}/>
    </label>
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">{local(lang,'Jadwal latihan','Training schedule')}</legend>
      <div className="flex flex-wrap gap-1">{days.map((day,index)=><label className="flex min-h-11 items-center gap-1 rounded border border-slate-200 px-2 text-sm" key={day}>
        <input type="checkbox" checked={template.weekdays.includes(index)} onChange={e=>onEdit({...template,weekdays:e.target.checked
          ? [...template.weekdays,index] : template.weekdays.filter(item=>item!==index)})}/>{day}
      </label>)}</div>
    </fieldset>
    <ol className="space-y-2">{targets.map((target,index)=>{
      const exercise = exerciseById.get(target.exerciseId)!;
      const timed = ['time','hold','distance'].includes(exercise.tracking);
      return <li key={target.exerciseId} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong>{exercise.name[lang]}</strong>
          <div className="flex gap-1">
            <button type="button" className={action} disabled={index===0} aria-label={local(lang,'Naikkan latihan','Move exercise up')} onClick={()=>reorder(index,index-1)}><ArrowUp size={16}/></button>
            <button type="button" className={action} disabled={index===targets.length-1} aria-label={local(lang,'Turunkan latihan','Move exercise down')} onClick={()=>reorder(index,index+1)}><ArrowDown size={16}/></button>
            <button type="button" className={action} onClick={()=>replaceTargets(targets.filter((_,i)=>i!==index))}>{local(lang,'Hapus','Remove')}</button>
          </div>
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          <label className="text-xs font-semibold">{local(lang,'Ganti latihan','Replace exercise')}
            <select value={target.exerciseId} className={field} onChange={e=>replaceTargets(targets.map((item,i)=>i===index?defaultTarget(e.target.value):item))}>
              <option value={target.exerciseId}>{exercise.name[lang]}</option>{available.map(item=><option key={item.id} value={item.id}>{item.name[lang]}</option>)}
            </select>
          </label>
          <label className="text-xs font-semibold">Set
            <input className={field} type="number" min={1} max={MAX_SETS} value={target.sets} onChange={e=>replaceTargets(targets.map((item,i)=>i===index?{...item,sets:Math.max(1,Math.min(MAX_SETS,+e.target.value))}:item))}/>
          </label>
          <label className="text-xs font-semibold">{timed ? local(lang,'Target detik','Target seconds') : local(lang,'Target repetisi','Target reps')}
            <input className={field} type="number" min={1} max={timed?7200:200} value={timed?target.seconds:target.reps}
              onChange={e=>replaceTargets(targets.map((item,i)=>i===index?{...item,[timed?'seconds':'reps']:Math.max(1,Math.min(timed?7200:200,+e.target.value))}:item))}/>
          </label>
        </div>
      </li>;
    })}</ol>
    <div className="flex flex-wrap gap-2"><select aria-label={local(lang,'Latihan untuk ditambahkan','Exercise to add')} className={field+' max-w-sm'} value={selection} onChange={e=>setSelection(e.target.value)}>
      <option value="">{local(lang,'Pilih latihan','Choose an exercise')}</option>{available.map(item=><option key={item.id} value={item.id}>{item.name[lang]}</option>)}
    </select>
    <button type="button" className={action} disabled={!selection || targets.length>=MAX_EXERCISES} onClick={()=>{replaceTargets([...targets,defaultTarget(selection)]);setSelection('');}}>
      {local(lang,'Tambah latihan','Add exercise')}
    </button></div>
    <div className="flex flex-wrap gap-2">
      <button type="submit" className={action} disabled={!template.name.trim() || !targets.length}>{local(lang,'Simpan sebagai favorit','Save as favorite')}</button>
      <button type="button" className={primary} disabled={!canStart || !template.name.trim() || !targets.length} onClick={onStart}>{local(lang,'Mulai latihan','Start training')}</button>
    </div>
  </form>;
}

function WeightInput({ kg, unit, lang, disabled, onChange }: {
  kg:number;unit:'kg'|'lb';lang:Language;disabled:boolean;onChange:(kg:number)=>void;
}) {
  const [display,setDisplay] = useState(kg ? String(fromKg(kg,unit)) : '');
  return <label className="text-xs font-semibold">{local(lang,'Beban','Weight')} ({unit})
    <input className={field} disabled={disabled} type="text" inputMode="decimal" value={display} onChange={event=>{
      const text=event.target.value;
      if (!/^[0-9]{0,5}([.,][0-9]{0,3})?$/.test(text)) return;
      setDisplay(text);
      onChange(toKg(Number(text.replace(',','.')) || 0,unit));
    }}/>
  </label>;
}

function LiveWorkout({ draft, lang, history, player, onChange, onComplete, onCancel }: {
  draft:WorkoutDraft; lang:Language; history:WorkoutRecord[]; player:PlayerProfile; onChange:(draft:WorkoutDraft)=>void;
  onComplete:(feedback:Pick<WorkoutRecord,'fatigue'|'pain'|'notes'>)=>void; onCancel:()=>void;
}) {
  const [now,setNow] = useState(Date.now);
  const [rest,setRest] = useState(60);
  const [choice,setChoice] = useState('');
  const [finish,setFinish] = useState(false);
  const [fatigue,setFatigue] = useState<WorkoutRecord['fatigue']>('');
  const [pain,setPain] = useState(false);
  const [notes,setNotes] = useState('');
  const [confirm,setConfirm] = useState<{ label:string; action:()=>void }|null>(null);
  useEffect(()=>{
    const refresh = ()=>setNow(Date.now());
    const interval = window.setInterval(refresh,1000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{window.clearInterval(interval);document.removeEventListener('visibilitychange',refresh);};
  },[]);
  const active = draft.exercises[draft.selected];
  const exercise = exerciseById.get(active.exerciseId)!;
  const previous = priorPerformance(history, exercise.id);
  const setCount = draft.exercises.reduce((total,item)=>total+item.entries.filter(entry=>entry.done).length,0);
  const paused = draft.runningSince === null;
  const patchActive = (next: typeof active) => onChange({...draft,exercises:draft.exercises.map((item,index)=>index===draft.selected?next:item)});
  const setValue = (index:number,key:keyof Metrics,value:number) => patchActive({...active,entries:active.entries.map((entry,i)=>
    i===index ? {...entry,values:{...entry.values,[key]:value}} : entry)});
  const timed = ['time','hold','distance'].includes(exercise.tracking);
  const moves = exercises.filter(item=>!draft.exercises.some(existing=>existing.exerciseId===item.id));
  const eligible = player.quests.filter(item=>!item.completed && item.category==='FITNESS' && (item.unitType==='MINUTES' || draft.exercises.some(exercise=>matchesExerciseQuest(exercise.exerciseId,item))) &&
    !history.some(record=>record.dateKey===getJournalMoment().dateKey && matchingQuest(record,item)));
  return <section className={panel+' space-y-4'}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className={sectionHeading}>{draft.name}</h2><p className="text-sm text-slate-700">{setCount} {local(lang,'set tercatat','sets recorded')}</p></div>
      <div className="flex items-center gap-2">
        <output aria-label={local(lang,'Waktu latihan','Elapsed workout time')} className="font-mono text-xl font-bold text-sky-950">{clock(Math.floor(elapsedMs(draft,now)/1000))}</output>
        <button type="button" className={action} onClick={()=>{const time=Date.now();setNow(time);onChange(updatePause(draft,time));}}>{paused ? local(lang,'Lanjutkan','Resume') : local(lang,'Jeda','Pause')}</button>
      </div>
    </div>
    <div className="flex flex-wrap gap-1.5" aria-label={local(lang,'Urutan latihan','Exercise sequence')}>
      {draft.exercises.map((item,index)=><button key={item.exerciseId} className={action} type="button" aria-pressed={index===draft.selected} onClick={()=>onChange({...draft,selected:index})}>
        {index+1}. {exerciseById.get(item.exerciseId)?.name[lang]}{item.skipped ? ' ↷' : ''}
      </button>)}
    </div>
    <h3 className={sectionHeading}>{exercise.name[lang]}</h3>
    <p className="text-sm text-slate-700">{exercise.cue[lang]}</p>
    <p className="text-sm">{local(lang,'Target','Target')} · {active.sets} set × {timed ? active.seconds+' s' : active.reps+' reps'}</p>
    {exercise.tracking==='load' && <label className="flex items-center gap-2 text-sm font-semibold">{local(lang,'Satuan beban','Weight unit')}
      <select className={field+' w-24'} value={draft.unit} onChange={e=>onChange({...draft,unit:e.target.value as 'kg'|'lb'})}><option>kg</option><option>lb</option></select>
    </label>}
    {active.skipped ? <button type="button" className={action} onClick={()=>patchActive({...active,skipped:false})}>{local(lang,'Aktifkan kembali latihan','Restore exercise')}</button> :
      <div className="space-y-2">{active.entries.map((entry,index)=><fieldset className="rounded-lg border border-slate-200 bg-slate-50 p-2.5" key={index}>
        <legend className="px-1 text-sm font-bold">Set {index+1}{entry.done ? ' ✓' : ''}</legend>
        {previous[index] && <p className="mb-1 text-xs text-slate-600">{local(lang,'Sebelumnya','Previous')} · {formatMetrics(previous[index].metrics,exercise,draft.unit)}</p>}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {exercise.tracking==='load' && <WeightInput key={exercise.id+':'+draft.unit+':'+index} kg={entry.values.kg}
            unit={draft.unit} lang={lang} disabled={entry.done} onChange={kg=>setValue(index,'kg',kg)}/>}
          {!timed && <label className="text-xs font-semibold">{local(lang,'Repetisi','Reps')}<input className={field} type="number" inputMode="numeric" min={1} disabled={entry.done}
            value={entry.values.reps||''} onChange={e=>setValue(index,'reps',+e.target.value)}/></label>}
          {timed && <label className="text-xs font-semibold">{local(lang,'Durasi (detik)','Duration (seconds)')}<input className={field} type="number" min={1} inputMode="numeric" disabled={entry.done}
            value={entry.values.seconds||''} onChange={e=>setValue(index,'seconds',+e.target.value)}/></label>}
          {exercise.tracking==='distance' && <label className="text-xs font-semibold">{local(lang,'Jarak (meter)','Distance (metres)')}<input className={field} type="number" min={1} inputMode="numeric" disabled={entry.done}
            value={entry.values.metres||''} onChange={e=>setValue(index,'metres',+e.target.value)}/></label>}
          <button type="button" className={entry.done?action:primary} disabled={!entry.done && (paused || !validMetrics(exercise.tracking,entry.values))}
            onClick={()=>patchActive({...active,entries:active.entries.map((row,i)=>i===index?{...row,done:!row.done}:row)})}>
            {entry.done?local(lang,'Edit set','Edit set'):local(lang,'Selesaikan set','Complete set')}
          </button>
          <button type="button" className={action} disabled={active.entries.length<=1} onClick={()=>setConfirm({
            label:local(lang,'Hapus set ini?','Delete this set?'),action:()=>patchActive({...active,entries:active.entries.filter((_,i)=>i!==index)}),
          })}>{local(lang,'Hapus set','Delete set')}</button>
        </div>
      </fieldset>)}</div>}
    <div className="flex flex-wrap gap-2">
      <button type="button" className={action} disabled={active.skipped || active.entries.length>=MAX_SETS} onClick={()=>patchActive({...active,entries:[...active.entries,newSet(active)]})}>{local(lang,'Tambah set','Add set')}</button>
      <button type="button" className={action} disabled={active.skipped} onClick={()=>onChange({...draft,selected:Math.min(draft.selected+1,draft.exercises.length-1),
        exercises:draft.exercises.map((item,index)=>index===draft.selected?{...item,skipped:true}:item)})}>{local(lang,'Lewati latihan','Skip exercise')}</button>
    </div>
    <div className="rounded-lg border border-sky-200 bg-sky-50 p-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs font-bold">{local(lang,'Jeda (detik)','Rest (seconds)')}
          <input className={field+' block w-24'} type="number" inputMode="numeric" min={15} max={900} value={rest} onChange={e=>setRest(+e.target.value)}/>
        </label>
        <button type="button" className={action} disabled={paused || rest<15 || rest>900} onClick={()=>{const time=Date.now();setNow(time);onChange({...draft,restUntil:time+rest*1000});}}><Timer size={16}/>{local(lang,'Mulai timer','Start rest timer')}</button>
        <output aria-label={local(lang,'Sisa waktu jeda','Rest remaining')} className="p-2 font-mono font-bold">{clock(restRemaining(draft,now))}</output>
      </div>
    </div>
    <details className="rounded border border-slate-200 p-3"><summary className="cursor-pointer font-semibold">{local(lang,'Ubah urutan sesi','Adjust this session')}</summary>
      <div className="mt-2 flex flex-wrap gap-2">
        <select aria-label={local(lang,'Latihan baru','New exercise')} className={field+' max-w-sm'} value={choice} onChange={e=>setChoice(e.target.value)}>
          <option value="">{local(lang,'Pilih latihan','Choose exercise')}</option>{moves.map(item=><option key={item.id} value={item.id}>{item.name[lang]}</option>)}
        </select>
        <button type="button" className={action} disabled={!choice || draft.exercises.length>=MAX_EXERCISES} onClick={()=>{onChange({...draft,exercises:[...draft.exercises,exerciseForWorkout(defaultTarget(choice))]});setChoice('');}}>{local(lang,'Tambah latihan','Add exercise')}</button>
        <button type="button" className={action} disabled={!choice || active.entries.some(entry=>entry.done)} onClick={()=>{patchActive(exerciseForWorkout(defaultTarget(choice)));setChoice('');}}>{local(lang,'Ganti latihan aktif','Replace current exercise')}</button>
      </div>
    </details>
    <label className="block text-sm font-semibold">{local(lang,'Hubungkan ke tugas kebugaran (opsional)','Link a fitness task (optional)')}
      <select className={field} value={draft.questId} onChange={e=>onChange({...draft,questId:e.target.value})}>
        <option value="">{local(lang,'Tanpa tugas','No task')}</option>{eligible.map(item=><option key={item.id} value={item.id}>{item.title} · {item.defaultQty} {item.unitType==='MINUTES'?'min':'reps'}</option>)}
      </select>
    </label>
    <div className="sticky bottom-14 z-10 flex justify-between gap-2 rounded-lg border border-slate-200 bg-white p-2 shadow-lg lg:bottom-2">
      <button type="button" className={action} onClick={()=>setConfirm({label:local(lang,'Batalkan dan hapus sesi yang belum selesai?','Cancel and discard the unfinished session?'),action:onCancel})}>{local(lang,'Batalkan','Cancel')}</button>
      <button type="button" className={primary} disabled={!setCount} onClick={()=>setFinish(true)}>{local(lang,'Selesaikan latihan','Finish workout')}</button>
    </div>
    {confirm && <ModalShell title={confirm.label} icon={<Activity size={18}/>} onClose={()=>setConfirm(null)}>
      <div className="flex justify-end gap-2"><button className={action} type="button" onClick={()=>setConfirm(null)}>{local(lang,'Kembali','Back')}</button>
        <button className={primary} type="button" onClick={()=>{confirm.action();setConfirm(null);}}>{local(lang,'Ya, lanjutkan','Yes, continue')}</button></div>
    </ModalShell>}
    {finish && <ModalShell title={local(lang,'Ringkasan & catatan sesi','Session summary & notes')} icon={<Dumbbell size={18}/>} onClose={()=>setFinish(false)}>
      <form className="space-y-3" onSubmit={e=>{e.preventDefault();onComplete({fatigue,pain,notes});}}>
        <p>{setCount} {local(lang,'set tercatat','sets recorded')}</p>
        <label className="block text-sm">{local(lang,'Kelelahan (opsional)','Fatigue (optional)')}
          <select className={field} value={fatigue} onChange={e=>setFatigue(e.target.value as WorkoutRecord['fatigue'])}>
            <option value="">{local(lang,'Lewati','Skip')}</option><option value="manageable">{local(lang,'Terasa nyaman','Manageable')}</option>
            <option value="tired">{local(lang,'Capek','Tired')}</option><option value="very_tired">{local(lang,'Sangat capek','Very tired')}</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={pain} onChange={e=>setPain(e.target.checked)}/>{local(lang,'Ada nyeri baru atau bertambah','New or worsening pain')}</label>
        <label className="block text-sm">{local(lang,'Catatan pribadi (opsional)','Private notes (optional)')}
          <textarea className={field} maxLength={500} value={notes} onChange={e=>setNotes(e.target.value)}/>
        </label>
        <button className={primary} type="submit">{local(lang,'Simpan sesi selesai','Save completed workout')}</button>
      </form>
    </ModalShell>}
  </section>;
}

function formatMetrics(m:Metrics, exercise:Exercise, unit:'kg'|'lb'='kg') {
  if (exercise.tracking==='load') return fromKg(m.kg,unit) + ' ' + unit + ' × ' + m.reps;
  if (exercise.tracking==='reps') return m.reps + ' reps';
  return (exercise.tracking==='distance' ? m.metres + ' m · ' : '') + m.seconds + ' s';
}

function WorkoutHistory({ records, lang, onOpen }: {records:WorkoutRecord[];lang:Language;onOpen:(record:WorkoutRecord)=>void}) {
  const [search,setSearch] = useState('');
  const [date,setDate] = useState('');
  const [month,setMonth] = useState(new Date().toISOString().slice(0,7));
  const [view,setView] = useState<'list'|'calendar'>('list');
  const [year,monthNumber] = month.split('-').map(Number);
  const monthDays = new Date(year,monthNumber,0).getDate();
  const offset = new Date(year,monthNumber-1,1).getDay();
  const distinct = new Set(records.map(item=>item.dateKey));
  const visible = records.filter(item=>(!date || item.dateKey===date) &&
    (!search.trim() || item.title.toLowerCase().includes(search.toLowerCase()) ||
      decodeLog(item.log).some(set=>exerciseById.get(set.exerciseId)?.name[lang].toLowerCase().includes(search.toLowerCase()))));
  return <section className={panel+' space-y-3'}>
    <h2 className={sectionHeading}>{local(lang,'Riwayat latihan','Workout history')}</h2>
    <div className="flex gap-2">
      <button className={action} type="button" aria-pressed={view==='list'} onClick={()=>{setDate('');setView('list');}}>{local(lang,'Daftar','List')}</button>
      <button className={action} type="button" aria-pressed={view==='calendar'} onClick={()=>setView('calendar')}>{local(lang,'Kalender','Calendar')}</button>
    </div>
    {view==='calendar' && <div className="space-y-2 rounded border border-slate-200 p-2">
      <input className={field+' max-w-56'} type="month" aria-label={local(lang,'Bulan latihan','Workout month')} value={month} onChange={e=>{if(e.target.value){setMonth(e.target.value);setDate('');}}}/>
      <div className="grid grid-cols-7 gap-1 text-center">
        {(lang==='id'?['Min','Sen','Sel','Rab','Kam','Jum','Sab']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat']).map(day=><span key={day} className="text-[10px]">{day}</span>)}
        {Array.from({length:offset},(_,i)=><span key={'empty-'+i}/>)}
        {Array.from({length:monthDays},(_,i)=>{
          const key=month+'-'+String(i+1).padStart(2,'0');
          return <button className={`min-h-11 rounded border text-xs ${date===key?'border-sky-700 bg-sky-100':'border-slate-100'} ${distinct.has(key)?'font-bold text-sky-900':'text-slate-600'}`}
            type="button" key={key} aria-label={key+(distinct.has(key)?local(lang,' · Ada latihan',' · Has workout'):'')} aria-pressed={date===key} onClick={()=>setDate(date===key?'':key)}>{i+1}{distinct.has(key)?' •':''}</button>;
        })}
      </div>
    </div>}
    <input className={field} aria-label={local(lang,'Cari riwayat','Search history')} placeholder={local(lang,'Nama sesi atau latihan','Session or exercise name')} value={search} onChange={e=>setSearch(e.target.value)}/>
    {visible.length===0 && <p className="text-sm text-slate-600">{local(lang,'Belum ada sesi yang cocok.','No matching sessions yet.')}</p>}
    <ul className="space-y-2">{visible.map(record=>{
      const stats=sessionStats(record);
      return <li key={record.id}><button className={action+' w-full justify-between text-left'} type="button" onClick={()=>onOpen(record)}>
        <span className="min-w-0 break-words">{record.title}<span className="block text-xs font-normal text-slate-600">{record.dateKey} · {stats.sets} set · {clock(record.durationSeconds)}</span></span>
        <span aria-hidden="true">›</span>
      </button></li>;
    })}</ul>
  </section>;
}

function WorkoutDetail({ record, records, lang, onClose, onRepeat, onSave, onDelete, result }: {
  record:WorkoutRecord; records:WorkoutRecord[]; lang:Language; onClose:()=>void; onRepeat:()=>void;
  onSave:(record:WorkoutRecord)=>void; onDelete:()=>void; result:boolean;
}) {
  const entries = decodeLog(record.log);
  const [title,setTitle] = useState(record.title);
  const [note,setNote] = useState(record.notes);
  const [pain,setPain] = useState(record.pain);
  const [deleteConfirm,setDeleteConfirm] = useState(false);
  const [editing,setEditing] = useState(false);
  const [draftSets,setDraftSets] = useState(entries);
  const stats=sessionStats(record);
  const personal=recordsFor(records);
  const pr=[...personal].filter(([,value])=>value.sessionId===record.id);
  const credited = !records.some(item=>item.status==='completed' && item.dateKey===record.dateKey &&
    (item.finishedAt<record.finishedAt || (item.finishedAt===record.finishedAt && item.id<record.id)));
  const editValid = draftSets.length>0 && draftSets.every(entry=>validMetrics(entry.tracking,entry.metrics));
  return <ModalShell title={result?local(lang,'Latihan tersimpan','Workout saved'):record.title} icon={<Trophy size={18}/>} onClose={onClose}>
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2 rounded bg-sky-50 p-3 text-sm sm:grid-cols-3">
        {[
          [local(lang,'Durasi','Duration'),clock(record.durationSeconds)],[local(lang,'Latihan','Exercises'),stats.exercises],
          ['Set',stats.sets],[local(lang,'Repetisi','Reps'),stats.reps],[local(lang,'Volume beban','Load volume'),stats.volumeKg+' kg'],
          ['Gym EXP',credited?10:0],
        ].map(([label,value])=><div key={label}><dt className="text-xs text-slate-600">{label}</dt><dd className="font-bold">{value}</dd></div>)}
      </dl>
      {pr.length>0 && <p className="text-sm font-bold text-emerald-800">{local(lang,'Rekor saat ini','Current personal records')} · {pr.map(([id])=>exerciseById.get(id)?.name[lang]).join(', ')}</p>}
      {records.filter(r=>r.status==='completed' && r.finishedAt<=record.finishedAt).length===1 && <p className="font-bold">{local(lang,'Pencapaian · Latihan pertama','Achievement · First workout')}</p>}
      {record.pain && <p className="rounded bg-amber-50 p-2 text-sm">{local(lang,'Nyeri tercatat. Tunda gerakan yang memicu nyeri.','Pain noted. Pause movements that caused it.')}</p>}
      {!editing && <ul className="space-y-1">{entries.map((entry,index)=>{
        const exercise=exerciseById.get(entry.exerciseId)!;
        return <li className="rounded bg-slate-50 p-2 text-sm" key={index}><strong>{exercise.name[lang]}</strong> · {formatMetrics(entry.metrics,exercise)}</li>;
      })}</ul>}
      {record.notes && !editing && <p className="break-words text-sm">{record.notes}</p>}
      {editing && <form className="space-y-2" onSubmit={event=>{
        event.preventDefault();
        if (editValid && title.trim()) onSave({...record,revision:record.revision+1,title:title.trim(),notes:note.trim(),pain,
          log:draftSets.map(entry=>encodeSet(entry.exerciseId,entry.metrics)).join('')});
      }}>
        <label className="block text-xs font-bold">{local(lang,'Nama sesi','Workout name')}<input className={field} value={title} onChange={e=>setTitle(e.target.value)} maxLength={100} required/></label>
        <label className="block text-xs font-bold">{local(lang,'Catatan','Notes')}<textarea className={field} value={note} onChange={e=>setNote(e.target.value)} maxLength={500}/></label>
        <label className="flex gap-2 text-xs"><input type="checkbox" checked={pain} onChange={e=>setPain(e.target.checked)}/>{local(lang,'Ada nyeri','Pain noted')}</label>
        {draftSets.map((entry,index)=>{
          const names: Record<keyof Metrics,string>={kg:'kg',reps:local(lang,'Repetisi','Reps'),seconds:local(lang,'Detik','Seconds'),metres:local(lang,'Meter','Metres')};
          const fields: Array<keyof Metrics> = entry.tracking==='load'?['kg','reps']:entry.tracking==='distance'?['seconds','metres']:entry.tracking==='reps'?['reps']:['seconds'];
          return <fieldset key={index} className="grid grid-cols-2 gap-2 rounded border border-slate-200 p-2">
            <legend className="text-xs font-bold">{exerciseById.get(entry.exerciseId)?.name[lang]} · {index+1}</legend>
            {fields.map(key=><label key={key} className="text-xs">{names[key]}<input className={field} type="number" step={key==='kg'?0.001:1} min={key==='kg'?0.001:1}
              value={entry.metrics[key]} onChange={e=>setDraftSets(list=>list.map((item,i)=>i===index?{...item,metrics:{...item.metrics,[key]:+e.target.value}}:item))}/></label>)}
            <button className={action} disabled={draftSets.length<=1} type="button" onClick={()=>setDraftSets(list=>list.filter((_,i)=>i!==index))}>{local(lang,'Buang set','Remove set')}</button>
          </fieldset>;
        })}
        <button className={primary} disabled={!editValid} type="submit">{local(lang,'Simpan koreksi','Save correction')}</button>
      </form>}
      {!editing && !deleteConfirm && <div className="flex flex-wrap gap-2">
        <button className={primary} type="button" onClick={onRepeat}>{local(lang,'Ulangi program ini','Repeat this workout')}</button>
        <button className={action} type="button" onClick={()=>setEditing(true)}>{local(lang,'Koreksi catatan','Correct workout')}</button>
        <button className={action} type="button" onClick={()=>setDeleteConfirm(true)}>{local(lang,'Hapus sesi','Delete session')}</button>
      </div>}
      {deleteConfirm && <div className="rounded border border-amber-200 bg-amber-50 p-3">
        <p className="mb-2 text-sm">{local(lang,'Hapus hasil, catatan, dan kontribusi sesi ini terhadap progres?','Delete this session’s results, notes, and contribution to progress?')}</p>
        <button className={action} type="button" onClick={()=>setDeleteConfirm(false)}>{local(lang,'Kembali','Back')}</button>{' '}
        <button className={primary} type="button" onClick={onDelete}>{local(lang,'Hapus sesi ini','Delete this session')}</button>
      </div>}
    </div>
  </ModalShell>;
}

export function GymWorkspace({ player, evidence, lang, journal, data, onEditProfile, onCheckIn, legacyPanel, owner }: {
  player:PlayerProfile; evidence:DailyEvidence; lang:Language; journal:JournalEntry[]; data:ReturnType<typeof useWorkoutData>;
  onEditProfile:()=>void; onCheckIn:()=>void; legacyPanel:ReactNode; owner:string;
}) {
  type Tab = 'overview'|'program'|'library'|'history'|'progress'|'recovery';
  const [tab,setTab] = useState<Tab>('overview');
  const [style,setStyle] = useState<ProgramStyle>('full');
  const [custom,setCustom] = useState<WorkoutTemplate>();
  const [detail,setDetail] = useState<{id:string;result:boolean}>();
  const [range,setRange] = useState('30');
  const [error,setError] = useState('');
  const [notice,setNotice] = useState('');
  const nav: Array<[Tab,string,string]> = [['overview','Ringkasan','Overview'],['program','Program','Program'],['library','Latihan','Exercises'],['history','Riwayat','History'],['progress','Progres','Progress'],['recovery','Pemulihan','Recovery']];
  const profile = player.gym;
  const readiness = workoutPlan(player,evidence,journal,lang);
  const records = data.records.filter(item=>item.status==='completed');
  const weekStart = new Date(); weekStart.setHours(0,0,0,0); weekStart.setDate(weekStart.getDate()-(weekStart.getDay()+6)%7);
  const recent = records.filter(item=>item.finishedAt>=+weekStart);
  const gymDays = [...new Set(records.map(record=>record.dateKey))].sort().reverse();
  const streakDates = new Set(gymDays);
  if (player.lastWorkoutStreakDate) {
    const date=new Date(player.lastWorkoutStreakDate + 'T12:00:00');
    for (let index=0;index<Math.min(400,player.workoutStreak??0);index++) {
      streakDates.add(getJournalMoment(date).dateKey); date.setDate(date.getDate()-1);
    }
  }
  const recentStreak = (()=> {
    const date=new Date();
    if (!streakDates.has(getJournalMoment(date).dateKey)) date.setDate(date.getDate()-1);
    let total=0;
    while (streakDates.has(getJournalMoment(date).dateKey)) {total++;date.setDate(date.getDate()-1);}
    return Math.max(total,getEffectiveStreak(player.workoutStreak,player.lastWorkoutStreakDate));
  })();
  const program = profile ? generateProgram(player,evidence,journal,style,lang,records) : null;
  const template = custom ?? program;
  const progress = fitnessProgress(records);
  const personal = recordsFor(records);
  const selected = detail && records.find(item=>item.id===detail.id);
  const canStart = Boolean(readiness?.exercises.length);
  const i = lang==='id'?0:1;
  const weekdays = i===0?['Min','Sen','Sel','Rab','Kam','Jum','Sab']:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const plannedThisWeek = template?.weekdays ?? [];
  const adherence = new Set(recent.filter(record=>plannedThisWeek.includes(new Date(record.dateKey+'T12:00:00').getDay())).map(record=>record.dateKey)).size;
  const recordError = () => setError(local(lang,'Sesi belum dapat disimpan. Periksa ruang penyimpanan perangkat.','Could not save the workout. Check device storage.'));
  const start = (workout:WorkoutTemplate) => {
    if (!canStart || data.draft || !workout.targets.length || !workout.name.trim()) return;
    if (!data.saveDraft(startWorkout(workout,crypto.randomUUID(),Date.now()))) recordError();
  };
  const historical = journal.filter(entry=>entry.kind==='activity' && entry.category==='FITNESS' && !entry.id.includes('-task-session-'));
  const chartRecords = records.filter(record=>range==='all' || record.finishedAt >= Date.now()-(+range*86400000));
  return <div className="space-y-4">
    {data.draft ? <h1 className="font-hud text-lg font-bold text-slate-900">{local(lang,'Gym · Latihan aktif','Gym · Active workout')}</h1> :
    <section className="overflow-hidden rounded-xl border border-sky-100 bg-gradient-to-r from-sky-50 to-emerald-50 p-5 text-sky-950 sm:p-7">
      <Dumbbell className="mb-2 size-7 text-sky-700" aria-hidden="true"/>
      <h1 className="font-hud text-3xl font-bold">{local(lang,'Gym & Kesehatan','Gym & Wellness')}</h1>
      <p className="mt-1 text-sm text-slate-700">{local(lang,'Sedikit lebih kuat setiap hari. Catat set dan repetisi, lalu sesuaikan latihan dengan perasaan tubuhmu.','A little stronger every day. Log sets and reps, then adjust your training to how your body feels.')}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {!profile ? <button className={primary} type="button" onClick={onEditProfile}>{local(lang,'Isi profil latihan','Set up workout profile')}</button> :
          <><button className={primary} type="button" onClick={()=>data.draft?setTab('overview'):template&&start(template)} disabled={!data.draft && (!canStart || !template?.targets.length)}>
            {data.draft?local(lang,'Buka sesi aktif','Open active session'):local(lang,'Mulai latihan','Start training')}
          </button>
          <button className={action+' text-slate-900'} type="button" onClick={()=>setTab('program')}>{local(lang,'Lihat program latihan','View workout program')}</button></>}
      </div>
    </section>}
    {data.draft ? <LiveWorkout draft={data.draft} lang={lang} history={records} player={player}
      onChange={draft=>{if(!data.saveDraft(draft))recordError();}} onCancel={()=>{if(!data.saveDraft(null))recordError();}}
      onComplete={feedback=>{
        try {
          const record=completeWorkout(data.draft!,Date.now(),feedback);
          if (!data.saveRecord(record)) {recordError();return;}
          setTab('history');setDetail({id:record.id,result:true});
        } catch {setError(local(lang,'Periksa data set sebelum menyimpan.','Check the set values before saving.'));}
      }}/> :
      <nav aria-label={local(lang,'Menu Gym','Gym sections')} className="flex flex-wrap gap-1.5">
        {nav.map(([id,ind,en])=><button className={tab===id?primary:action} type="button" key={id} aria-pressed={tab===id} onClick={()=>{setTab(id);setNotice('');}}>{local(lang,ind,en)}</button>)}
      </nav>}
    {error && <p role="alert" className="rounded bg-amber-50 p-2 text-sm">{error}</p>}
    {notice && <p role="status" className="rounded bg-emerald-50 p-2 text-sm">{notice}</p>}
    {!data.draft && tab==='overview' && <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          [local(lang,'Level Gym di aplikasi','In-app Gym level'),progress.rank+' · '+progress.xp+' EXP',Trophy],
          [local(lang,'Target minggu ini','Weekly target'),(readiness?.activeDays??0)+' / '+(readiness?.weekly??0),ListChecks],
          [local(lang,'Sesi Gym tercatat','Logged Gym sessions'),records.length,History],
          [local(lang,'Konsistensi latihan','Training consistency'),recentStreak,Flame],
          [local(lang,'Durasi minggu ini','Gym time this week'),clock(recent.reduce((a,row)=>a+row.durationSeconds,0)),Timer],
          [local(lang,'Rekor pribadi','Personal records'),personal.size,Trophy],
          [local(lang,'STR · VIT · AGI (game)','STR · VIT · AGI (game)'),[player.stats.str,player.stats.vit,player.stats.agi].map(n=>Math.round(n)).join(' · '),Activity],
          [local(lang,'Pencapaian Gym','Gym achievements'),progress.achievements.length,Trophy],
        ].map(([label,value,Icon])=>{const MetricIcon=Icon as typeof Dumbbell;return <div key={String(label)} className={panel}>
          <MetricIcon aria-hidden="true" className="mb-2 size-4 text-sky-800"/><p className="text-xs text-slate-600">{String(label)}</p><strong className="font-hud text-lg">{String(value)}</strong>
        </div>;})}
      </div>
      {profile && <section className={panel+' space-y-2'}>
        <h2 className={sectionHeading}>{local(lang,'Latihan yang disarankan','Recommended workout')}</h2>
        <p className="text-sm text-slate-700">{readiness?.readinessText}</p>
        {evidence.status === 'rest' && <p className="text-sm text-slate-700">{local(lang,'Hari istirahat juga bagian dari perjalanan kesehatanmu.','Rest days are part of caring for your health.')}</p> }
        {plannedThisWeek.length>0 && <p className="text-sm text-slate-600">{local(lang,'Jadwal','Schedule')} · {plannedThisWeek.map(day=>weekdays[day]).join(', ')} ·
          {' '}{adherence}/{plannedThisWeek.length} {local(lang,'hari terjadwal sudah latihan','scheduled days trained')}.</p>}
        <ul className="flex flex-wrap gap-2">{program?.targets.map(item=><li key={item.exerciseId} className="rounded bg-sky-50 px-2 py-1 text-xs">{exerciseById.get(item.exerciseId)?.name[lang]}</li>)}</ul>
        <button className={action} type="button" onClick={onEditProfile}>{local(lang,'Edit profil latihan','Edit workout profile')}</button>
      </section>}
      {historical.length > 0 && <p className="text-sm text-slate-600">{historical.length} {local(lang,'catatan latihan sebelumnya tersedia di jurnal.','previous workouts remain available in your journal.')}</p>}
    </>}
    {!data.draft && tab==='program' && <section className={panel+' space-y-3'}>
      <h2 className={sectionHeading}>{local(lang,'Program & favorit','Programs & favorites')}</h2>
      {!profile && <button type="button" className={primary} onClick={onEditProfile}>{local(lang,'Isi profil latihan','Set up workout profile')}</button>}
      {profile && <>
        <div className="flex flex-wrap gap-2">
          <select className={field+' max-w-64'} aria-label={local(lang,'Tipe program','Program type')} value={style} onChange={e=>setStyle(e.target.value as ProgramStyle)}>
            {Object.entries(styles).map(([value,names])=><option key={value} value={value}>{names[i]}</option>)}
          </select>
          <button type="button" className={action} disabled={!program && style!=='custom'} onClick={()=>{setCustom(style==='custom'?
            {id:crypto.randomUUID(),name:styles.custom[i],weekdays:profile.trainingWeekdays??[],targets:[]}:program??undefined);}}>
            {local(lang,'Susun program','Build program')}
          </button>
        </div>
        {!canStart && <p className="text-sm">{readiness?.readinessText}</p>}
        {template && <ProgramEditor template={template} lang={lang} onEdit={setCustom} canStart={canStart} onStart={()=>start(template)} onSave={()=>{
          const saved={...template,name:template.name.trim(),id:template.id.startsWith('generated-')?crypto.randomUUID():template.id};
          if(data.saveTemplate(saved)){setCustom(saved);setNotice(local(lang,'Favorit tersimpan di perangkat ini.','Favorite saved on this device.'));}else recordError();
        }}/>}
        {data.templates.map(item=><div key={item.id} className="flex flex-wrap items-center gap-2 rounded border border-slate-200 p-2">
          <strong className="min-w-0 flex-1 break-words text-sm">{item.name}</strong>
          <button className={action} type="button" onClick={()=>setCustom(item)}>{local(lang,'Buka favorit','Open favorite')}</button>
          <button className={action} type="button" onClick={()=>data.removeTemplate(item.id)}>{local(lang,'Hapus favorit','Remove favorite')}</button>
        </div>)}
      </>}
    </section>}
    {!data.draft && tab==='program' && profile && <details className={panel}>
      <summary className="cursor-pointer text-sm font-semibold">{local(lang,'Tugas latihan klasik','Legacy workout quests')}</summary>
      <div className="mt-2">{legacyPanel}</div>
    </details>}
    {!data.draft && tab==='library' && <ExerciseLibrary lang={lang} onChoose={profile?exercise=>{
      const next=template??{id:crypto.randomUUID(),name:styles.custom[i],weekdays:[],targets:[]};
      if(next.targets.some(item=>item.exerciseId===exercise.id) || next.targets.length>=MAX_EXERCISES){
        setNotice(local(lang,'Latihan sudah dipilih atau daftar sudah penuh.','The exercise is already selected or the list is full.'));return;
      }
      setCustom({...next,targets:[...next.targets,defaultTarget(exercise.id)]});setTab('program');
    }:undefined}/>}
    {!data.draft && tab==='history' && <>
      <WorkoutHistory records={records} lang={lang} onOpen={record=>setDetail({id:record.id,result:false})}/>
      <button className={action} type="button" disabled={data.loading} onClick={data.refresh}>{local(lang,'Segarkan riwayat','Refresh history')}</button>
      {data.hasMore && <button className={action} type="button" disabled={data.loading} onClick={data.loadMore}>{local(lang,'Muat sesi lebih lama','Load older workouts')}</button>}
    </>}
    {!data.draft && tab==='progress' && <section className={panel+' space-y-3'}>
      <h2 className={sectionHeading}>{local(lang,'Progres fisik','Physical progress')}</h2>
      <label className="block text-sm">{local(lang,'Periode latihan','Training period')}
        <select className={field+' block max-w-52'} value={range} onChange={e=>setRange(e.target.value)}>
          {[7,30,90,182,365].map(day=><option key={day} value={day}>{day} {local(lang,'hari','days')}</option>)}<option value="all">{local(lang,'Semua riwayat yang dimuat','All loaded history')}</option>
        </select>
      </label>
      <p className="text-sm">{chartRecords.length} {local(lang,'sesi','sessions')} · {clock(chartRecords.reduce((n,r)=>n+r.durationSeconds,0))} · {local(lang,'Peringkat RPG','RPG rank')} {progress.rank}</p>
      {chartRecords.length>0 && <div className="space-y-1" aria-label={local(lang,'Durasi tiap sesi','Duration per workout')}>{chartRecords.slice(0,14).map(record=><div key={record.id} className="grid grid-cols-[6rem_1fr_3rem] items-center gap-2 text-xs">
        <span>{record.dateKey}</span><progress className="w-full accent-sky-700" max={Math.max(1,...chartRecords.map(item=>item.durationSeconds))} value={record.durationSeconds}/><span>{clock(record.durationSeconds)}</span>
      </div>)}</div>}
      <h3 className="font-bold">{local(lang,'Rekor per gerakan','Records by exercise')}</h3>
      <ul className="space-y-1">{[...personal].map(([id,item])=><li className="rounded bg-slate-50 p-2 text-sm" key={id}>{exerciseById.get(id)?.name[lang]} · <strong>{item.value} {item.unit}</strong>
        {profile && <span className="block text-xs text-slate-600">{progressionAdvice(profile,evidence,records,id,lang)}</span>}</li>)}</ul>
      <h3 className="font-bold">{local(lang,'Pencapaian partisipasi','Participation achievements')}</h3>
      <ul className="list-inside list-disc text-sm">{progress.achievements.map(item=><li key={item.id}>{item.id==='awakening'?local(lang,'Latihan pertama','First workout'):item.id==='iron-discipline'?local(lang,'10 sesi tercatat','10 workouts logged'):local(lang,'25 sesi tercatat','25 workouts logged')}</li>)}</ul>
    </section>}
    {!data.draft && tab==='progress' && player.age>=18 && <BodyMeasurements owner={owner} lang={lang} />}
    {!data.draft && tab==='recovery' && <section className={panel+' space-y-3'}>
      <h2 className={sectionHeading}>{local(lang,'Pemulihan & kesiapan','Recovery and readiness')}</h2>
      <p className="text-sm">{readiness?.readinessText??local(lang,'Tambahkan profil latihan untuk mendapat saran latihan.','Set up a workout profile to get training guidance.')}</p>
      <p className="text-sm">{local(lang,'Tidur terakhir','Last sleep')} · {evidence.sleep===null?local(lang,'Belum dicatat','Not logged'):evidence.sleep+' '+local(lang,'jam','hours')}</p>
      {records[0]?.fatigue && <p className="text-sm">{local(lang,'Sesi terakhir','Last session')} · {records[0].fatigue === 'manageable' ? local(lang,'Terasa nyaman','Manageable') :
        records[0].fatigue === 'tired' ? local(lang,'Capek','Tired') : local(lang,'Sangat capek','Very tired')}</p>}
      <p className="text-xs text-slate-600">{local(lang,'Saran berdasarkan catatan yang tersedia.','Guidance reflects your recorded information.')}</p>
      <button className={action} type="button" onClick={onCheckIn}>{local(lang,'Buka check-in harian','Open daily check-in')}</button>
    </section>}
    {data.syncError && <p role="status" className="rounded bg-amber-50 p-2 text-sm">
      {data.syncError==='conflict'?local(lang,'Riwayat berubah di perangkat lain. Versi Cloud dimuat.','History changed on another device. The cloud version was loaded.'):
      local(lang,'Penyimpanan atau sinkronisasi belum selesai.','Saving or sync is still pending.')}
    </p>}
    {!data.syncError && Object.keys(data.pending).length>0 && <p role="status" className="text-sm text-slate-600">{local(lang,'Tersimpan di perangkat · Menunggu sinkronisasi','Saved on device · Awaiting sync')}</p>}
    {selected && <WorkoutDetail key={selected.id+':'+selected.revision} record={selected} records={records} result={Boolean(detail?.result)} lang={lang} onClose={()=>setDetail(undefined)}
      onRepeat={()=>{
        const byExercise=new Map<string,ReturnType<typeof decodeLog>>();
        for(const item of decodeLog(selected.log)) byExercise.set(item.exerciseId,[...(byExercise.get(item.exerciseId)??[]),item]);
        setCustom({id:crypto.randomUUID(),name:selected.title,weekdays:[],targets:[...byExercise].map(([id,sets])=>({
          exerciseId:id,sets:sets.length,reps:sets[0].metrics.reps||8,seconds:sets[0].metrics.seconds||25,
        }))});setDetail(undefined);setTab('program');
      }}
      onSave={record=>{if(data.saveRecord(record)){setDetail(undefined);setNotice(local(lang,'Koreksi tersimpan.','Correction saved.'));}else recordError();}}
      onDelete={()=>{if(data.saveRecord({...selected,revision:selected.revision+1,status:'deleted',log:'',title:'',notes:'',baseQuestId:'',fatigue:'',pain:false})){
        setDetail(undefined);setNotice(local(lang,'Sesi dihapus.','Workout deleted.'));
      }else recordError();}}/>}
  </div>;
}

import { useState } from 'react';
import { getJournalMoment } from '../../engine/journal';
import type { Language } from '../../types';

const fields = [
  ['height','Tinggi','Height','cm',100,250],['weight','Berat','Weight','kg',25,350],
  ['waist','Pinggang','Waist','cm',25,250],['chest','Dada','Chest','cm',25,250],
  ['arm','Lengan','Arm','cm',10,100],['thigh','Paha','Thigh','cm',10,150],
] as const;
type Values = Partial<Record<typeof fields[number][0],number>>;
type Measurement = { date:string; values:Values };

export function BodyMeasurements({ owner, lang }: {owner:string;lang:Language}) {
  const key = 'levelup_gym_measurements_v1:' + owner;
  const id=lang==='id';
  const [records,setRecords] = useState<Measurement[]>(()=>{
    try { const input=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(input)?input:[]; }
    catch { return []; }
  });
  const [values,setValues] = useState<Values>({});
  const [editingDate,setEditingDate] = useState<string>();
  const [error,setError]=useState(false);
  const [deleting,setDeleting]=useState<string>();
  const save=(next:Measurement[])=>{
    try { localStorage.setItem(key,JSON.stringify(next));setRecords(next);setError(false);return true; }
    catch { setError(true);return false; }
  };
  return <details className="anime-panel space-y-3 rounded-xl p-4">
    <summary className="cursor-pointer font-hud font-bold">{id?'Ukuran tubuh pribadi':'Private body measurements'}</summary>
    <p className="text-sm text-slate-700">{id?'Opsional. Catatan disimpan di perangkat ini dan tidak memengaruhi rank.':'Optional. Measurements stay on this device and do not affect your rank.'}</p>
    <form className="space-y-3" onSubmit={event=>{
      event.preventDefault();
      const measured=Object.fromEntries(fields.flatMap(([name,,,,min,max])=> {
        const v=values[name];return typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max?[[name,v]]:[];
      }));
      if (!Object.keys(measured).length) return;
      const date=editingDate ?? getJournalMoment().dateKey;
      const prior=editingDate ? {} : records.find(item=>item.date===date)?.values;
      const next=[{date,values:{...prior,...measured}},...records.filter(item=>item.date!==date)];
      if (save(next.sort((left,right)=>right.date.localeCompare(left.date)).slice(0,120))) {
        setValues({});setEditingDate(undefined);
      }
    }}>
      {editingDate && <p className="text-xs">{id?'Mengedit catatan':'Editing measurement'} · {editingDate}</p>}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{fields.map(([name,idName,enName,unit,min,max])=><label className="text-xs font-semibold" key={name}>
        {id?idName:enName} ({unit})
        <input type="number" className="block min-h-11 w-full rounded border border-slate-300 bg-white p-2" min={min} max={max} step={0.1}
          value={values[name]??''} onChange={e=>setValues({...values,[name]:e.target.value?Number(e.target.value):undefined})}/>
      </label>)}</div>
      <button className="min-h-11 rounded border border-sky-300 bg-sky-50 px-3 text-sm font-bold text-sky-900" type="submit" disabled={!Object.values(values).some(value=>value!==undefined)}>{id?'Simpan ukuran pribadi':'Save private measurement'}</button>
      {editingDate && <button type="button" className="min-h-11 px-2 text-sm" onClick={()=>{setEditingDate(undefined);setValues({});}}>{id?'Batal':'Cancel'}</button>}
    </form>
    {error && <p role="alert" className="text-sm text-red-700">{id?'Catatan belum tersimpan.':'Measurements could not be saved.'}</p>}
    <ul className="space-y-2">{records.map(record=><li key={record.date} className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-50 p-2 text-sm">
      <div><strong>{record.date}</strong><p>{fields.flatMap(([name,idName,enName,unit])=>record.values[name]===undefined?[]:
        [(id?idName:enName)+' '+record.values[name]+' '+unit]).join(' · ')}</p></div>
      <button type="button" className="min-h-11 px-2 text-sm font-bold text-sky-800" onClick={()=>{setEditingDate(record.date);setValues(record.values);}}>{id?'Edit':'Edit'}</button>
      <button type="button" className="min-h-11 px-2 text-sm font-bold text-red-800"  onClick={()=>{
        if(deleting===record.date){save(records.filter(item=>item.date!==record.date));setDeleting(undefined);}
        else setDeleting(record.date);
      }}>{deleting===record.date?(id?'Konfirmasi hapus':'Confirm deletion'):(id?'Hapus':'Delete')}</button>
    </li>)}</ul>
  </details>;
}

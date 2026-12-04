import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, doc, getDocs, limit, onSnapshot, orderBy, query, runTransaction, startAfter, type QueryDocumentSnapshot } from 'firebase/firestore';
import { getPlayerFirestore } from './firebaseService';
import type { WorkoutDraft, WorkoutRecord, WorkoutTemplate } from '../engine/gym/workout';

interface GymData {
  draft: WorkoutDraft | null;
  records: WorkoutRecord[];
  templates: WorkoutTemplate[];
  pending: Record<string, number>;
}
const initial: GymData = { draft:null, records:[], templates:[], pending:{} };
const pageSize = 30;

function load(key: string): GymData {
  try { return { ...initial, ...JSON.parse(localStorage.getItem(key) ?? '{}') } as GymData; }
  catch { return initial; }
}

function mergeRecords(left: WorkoutRecord[], right: WorkoutRecord[], pending: GymData['pending']) {
  const map = new Map(left.map(item => [item.id, item]));
  for (const item of right) {
    const previous = map.get(item.id);
    if (pending[item.id] === undefined && (!previous || item.revision >= previous.revision)) map.set(item.id,item);
  }
  return [...map.values()].sort((a,b)=>b.finishedAt-a.finishedAt);
}

export function applyLocalRecord(data: GymData, record: WorkoutRecord, cloud: boolean): GymData {
  const previous = data.records.find(item=>item.id===record.id);
  if (previous && (previous.revision >= record.revision || previous.status === 'deleted')) return data;
  return { ...data, records:mergeRecords([record], data.records.filter(item=>item.id!==record.id), {}),
    pending: cloud ? { ...data.pending, [record.id]:data.pending[record.id] ?? previous?.revision ?? 0 } : data.pending,
    draft:data.draft?.id === record.id ? null : data.draft };
}

function recordFromDoc(snapshot: QueryDocumentSnapshot): WorkoutRecord {
  return { ...snapshot.data(), id:snapshot.id } as WorkoutRecord;
}

export function useWorkoutData(uid?: string, enabled = true) {
  const key = 'levelup_gym_v1:' + (uid || 'guest');
  const [snapshot, setSnapshot] = useState(() => ({ key, data:load(key) }));
  const visible = snapshot.key === key ? snapshot.data : load(key);
  const [syncError, setSyncError] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const cursor = useRef<{ key:string; after:QueryDocumentSnapshot } | null>(null);
  const writing = useRef(new Set<string>());

  const write = useCallback((action: (data:GymData) => GymData) => {
    const next = action(load(key));
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setSnapshot({key,data:next});
      return true;
    } catch { setSyncError('storage'); return false; }
  },[key]);

  const refresh = useCallback(async (more = false) => {
    const db = getPlayerFirestore();
    if (!db || !uid || !enabled || !navigator.onLine) return;
    const base = collection(db,'users',uid,'workoutSessions');
    const after = cursor.current?.key === key ? cursor.current.after : undefined;
    if (more && !after) return;
    setLoading(true);
    try {
      const result = await getDocs(more && after
        ? query(base,orderBy('finishedAt','desc'),startAfter(after),limit(pageSize))
        : query(base,orderBy('finishedAt','desc'),limit(pageSize)));
      write(data=>({...data,records:mergeRecords(data.records,result.docs.map(recordFromDoc),data.pending)}));
      const last = result.docs.at(-1);
      cursor.current = last ? { key, after:last } : null;
      setHasMore(result.size === pageSize);
    } catch { setSyncError('cloud'); }
    finally { setLoading(false); }
  },[enabled,key,uid,write]);

  const flush = useCallback(async () => {
    const db = getPlayerFirestore();
    if (!db || !uid || !enabled || !navigator.onLine || writing.current.has(key)) return;
    writing.current.add(key);
    try {
      for (;;) {
        const data = load(key);
        const id = Object.keys(data.pending)[0];
        if (!id) break;
        const item = data.records.find(record=>record.id===id);
        if (!item) break;
        const ref = doc(db,'users',uid,'workoutSessions',id);
        const outcome = await runTransaction(db, async tx => {
          const existing = await tx.get(ref);
          const remote = existing.exists() ? { ...existing.data(), id } as WorkoutRecord : null;
          if ((remote?.revision ?? 0) !== data.pending[id]) return remote;
          if (remote?.status === 'deleted') return remote;
          const { id: _id, ...fields } = item;
          tx.set(ref,fields);
          return item;
        });
        const conflict = !outcome || outcome.revision !== item.revision || outcome.status !== item.status ||
          outcome.log !== item.log || outcome.notes !== item.notes || outcome.title !== item.title ||
          outcome.pain !== item.pain || outcome.fatigue !== item.fatigue;
        if (conflict) setSyncError('conflict');
        const saved = write(current => {
          const pending = { ...current.pending };
          const latest = current.records.find(record=>record.id===id);
          if (latest && latest.revision > item.revision && outcome && !conflict) {
            pending[id] = outcome.revision;
            return {...current,pending};
          }
          delete pending[id];
          return {...current,pending,records:mergeRecords(current.records.filter(record=>record.id!==id),outcome?[outcome]:[],{})};
        });
        if (!saved) break;
      }
    } catch { setSyncError('cloud'); }
    finally { writing.current.delete(key); }
  },[enabled,key,uid,write]);

  useEffect(() => {
    setSnapshot({key,data:load(key)}); setSyncError(''); setHasMore(false);
    if (!enabled) return;
    const db = getPlayerFirestore();
    let unsubscribe: (() => void) | undefined;
    if (db && uid) {
      const recent = query(collection(db, 'users', uid, 'workoutSessions'), orderBy('finishedAt', 'desc'), limit(pageSize));
      unsubscribe = onSnapshot(recent, (result) => {
        write((data) => ({ ...data, records: mergeRecords(data.records, result.docs.map(recordFromDoc), data.pending) }));
        if (cursor.current?.key !== key) {
          const last = result.docs.at(-1);
          cursor.current = last ? { key, after: last } : null;
          setHasMore(result.size === pageSize);
        }
      }, () => setSyncError('cloud'));
    }
    const retry = () => { void flush(); };
    const external = (event: StorageEvent) => { if (event.key === key) setSnapshot({ key, data: load(key) }); };
    retry();
    window.addEventListener('online', retry);
    window.addEventListener('storage', external);
    return () => {
      unsubscribe?.();
      window.removeEventListener('online', retry);
      window.removeEventListener('storage', external);
    };
  }, [key, enabled, flush, uid, write]);

  return {
    ...visible, syncError, hasMore, loading,
    refresh:() => { setSyncError(''); void refresh(); void flush(); }, loadMore:() => void refresh(true),
    saveDraft:(draft: WorkoutDraft | null) => write(data=>({...data,draft})),
    saveTemplate:(template: WorkoutTemplate) => write(data=>({...data,templates:[template,...data.templates.filter(item=>item.id!==template.id)].slice(0,20)})),
    removeTemplate:(id: string) => write(data=>({...data,templates:data.templates.filter(item=>item.id!==id)})),
    saveRecord:(record: WorkoutRecord) => {
      const saved = write(data=>applyLocalRecord(data,record,Boolean(uid)));
      if (saved) void flush();
      return saved;
    },
  };
}

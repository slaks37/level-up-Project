import { expect, it } from 'vitest';
import { exercises } from '../../data/exercises';
import { applyLocalRecord } from '../../services/workoutService';
import { normalizePlayerProfile } from '../science';
import { getDailyEvidence, getJournalMoment } from '../journal';
import { appTabForPath } from '../../routes';
import {
  completeWorkout, decodeLog, defaultTarget, elapsedMs, encodeSet, fitnessProgress, fromKg, generateProgram,
  matchingQuest, progressionAdvice, recordsFor, restRemaining, sessionStats, startWorkout, toJournal, toKg, updatePause,
} from './workout';

const time = new Date(2026,11,3,10).getTime();
const id = 'f3e27330-cc32-451c-ba97-4c66161bd01e';
const make = (moves=['leg-press']) => startWorkout({id:'template',name:'QA',weekdays:[1,4],targets:moves.map(move=>defaultTarget(move))},id,time);
const data = {reps:10,kg:32,seconds:60,metres:200};
const feedback = {notes:'',pain:false,fatigue:''} as const;
const complete = () => {
  const draft=make();
  draft.exercises[0].entries[0]={values:data,done:true};
  return completeWorkout(draft,time+65000,feedback);
};

it('opens primary Gym and preserves bookmarked tasks and direct paths',()=>{
  expect(appTabForPath('/gym/')).toBe('gym');
  expect(appTabForPath('/tasks')).toBe('tasks');
  expect(appTabForPath('/skills')).toBe('skills');
  expect(appTabForPath('/admin/dashboard')).toBe('status');
});

it('has 50 or more uniquely named bilingual exercises and five tracking modes',()=>{
  expect(exercises.length).toBeGreaterThanOrEqual(50);
  expect(new Set(exercises.map(item=>item.id)).size).toEqual(exercises.length);
  expect(exercises.every(item=>item.cue.id && item.cue.en && item.name.en && item.name.id)).toBe(true);
  expect(new Set(exercises.map(item=>item.tracking)).size).toBe(5);
});

it('restores paused and running timers from saved timestamps',()=>{
  const paused=updatePause({...make(),restUntil:time+35000},time+20000);
  expect(restRemaining(paused,time+100000)).toBe(0);
  expect(elapsedMs(paused,time+100000)).toBe(20000);
  const resumed=JSON.parse(JSON.stringify(updatePause(paused,time+100000)));
  expect(elapsedMs(resumed,time+130000)).toBe(50000);
  expect(restRemaining({...resumed,restUntil:time+190000},time+130000)).toBe(60);
  expect(restRemaining(resumed,time+290000)).toBe(0);
});

it('converts pounds and logs weight, reps, duration, distance and holds without mixing units',()=>{
  expect(toKg(100,'lb')).toBeCloseTo(45.359,3);
  expect(fromKg(45.359,'lb')).toBe(100);
  const moves=['leg-press','wall-push','easy-walk','walk','side-knee-plank'];
  const log=moves.map(move=>encodeSet(move,data)).join('');
  const record={...complete(),log};
  expect(decodeLog(log).map(item=>item.tracking)).toEqual(['load','reps','time','distance','hold']);
  expect(sessionStats(record)).toEqual({exercises:5,sets:5,reps:20,volumeKg:320});
  expect(()=>encodeSet('leg-press',{...data,kg:-1})).toThrow('INVALID_SET');
  expect(decodeLog('leg-press~l:-20:10;')).toHaveLength(0);
  expect(()=>completeWorkout(make(),time+2000,feedback)).toThrow('NO_COMPLETED_SETS');
});

it('is idempotent on replay, reconciles exact tasks, and removes progress on deletion',()=>{
  const saved=complete();
  const quest={id:'strength',title:'Leg press',category:'FITNESS',unitType:'REPS',defaultQty:10,completed:false,
    skillTag:'Strength',exp:0,gold:0} as const;
  const linked={...saved,baseQuestId:quest.id};
  expect(matchingQuest(linked,quest)).toBe(true);
  expect(matchingQuest(linked,{...quest,title:'Squat'})).toBe(false);
  const base={draft:make(),records:[],templates:[],pending:{}};
  const written=applyLocalRecord(base,linked,true);
  expect(written.draft).toBeNull();
  expect(applyLocalRecord(written,linked,true)).toEqual(written);
  expect(fitnessProgress([saved,{...saved,id:'other'}]).xp).toBe(10);
  expect(fitnessProgress([saved]).achievements[0].sessionId).toBe(saved.id);
  expect(recordsFor([saved]).get('leg-press')?.value).toBe(32);
  const deleted={...saved,revision:2,status:'deleted' as const,log:''};
  const reconciled=applyLocalRecord(written,deleted,true);
  expect(reconciled.pending[saved.id]).toBe(0);
  expect(fitnessProgress(reconciled.records).xp).toBe(0);
  expect(recordsFor(reconciled.records).size).toBe(0);
  expect(toJournal(saved)).toMatchObject({category:'FITNESS',minutes:2,dateKey:getJournalMoment(new Date(time)).dateKey});
});

it('adapts to equipment, age, fatigue and pain without inventing legacy results',()=>{
  const evidence=getDailyEvidence([],[],'2026-12-03',20);
  const player=normalizePlayerProfile({age:20,gym:{goal:'strength',level:'regular',equipment:'gym',days:3,limitations:'',currentPain:false}},'en');
  const normal=generateProgram(player,evidence,[],'full','en')!;
  expect(normal.targets.find(item=>item.exerciseId==='leg-press')).toBeDefined();
  expect(generateProgram({...player,age:15},evidence,[],'full','en')?.targets.every(item=>!['leg-press','chest-press','cable-row'].includes(item.exerciseId))).toBe(true);
  const pain={...player,gym:{...player.gym!,currentPain:true}};
  expect(generateProgram(pain,evidence,[],'full','en')).toBeNull();
  expect(progressionAdvice(pain.gym,evidence,[],'leg-press','en')).toMatch(/Pause/);
  const tired=getDailyEvidence([{id:'sleep',kind:'checkin',phase:'morning',dateKey:'2026-12-03',updatedAt:time,
    meal:'skipped',energy:'tired',sleepHours:4,mealNote:'',note:'',extraMinutes:0}],[],'2026-12-03',20);
  expect(generateProgram(player,tired,[],'full','en')?.targets.every(item=>item.sets===1)).toBe(true);
  expect(recordsFor([]).size).toBe(0);
});

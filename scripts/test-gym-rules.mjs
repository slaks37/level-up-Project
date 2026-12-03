import assert from 'node:assert/strict';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, runTransaction, setDoc, updateDoc } from 'firebase/firestore';
import { readFile } from 'node:fs/promises';

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Run against a Firestore emulator.');
const projectId=process.env.GCLOUD_PROJECT || 'demo-levelup-gym';
const env=await initializeTestEnvironment({projectId,firestore:{rules:await readFile('firestore.rules','utf8')}});
try {
  const owner=env.authenticatedContext('owner').firestore();
  const staff=env.authenticatedContext('staff',{email:'qa-staff@example.test',email_verified:true}).firestore();
  const outsider=env.authenticatedContext('outsider').firestore();
  await env.withSecurityRulesDisabled(context=>setDoc(doc(context.firestore(),'adminEmails/qa-staff@example.test'),{email:'qa-staff@example.test',role:'admin'}));
  const id='f3e27330-cc32-451c-ba97-4c66161bd01e';
  const path='users/owner/workoutSessions/'+id;
  const record={version:1,title:'Gym QA',dateKey:'2026-12-03',startedAt:1796263200000,finishedAt:1796263500000,
    durationSeconds:270,revision:1,baseQuestId:'',log:'leg-press~l:40000:8;walk~d:200:60;',fatigue:'',pain:false,notes:'Private',status:'completed'};
  const owned=doc(owner,path);
  await assertFails(setDoc(doc(staff,path),record));
  await assertFails(setDoc(doc(outsider,path),record));
  await assertFails(setDoc(owned,{...record,log:'leg-press~l:-40000:8;'}));
  await assertFails(setDoc(owned,{...record,durationSeconds:-60}));
  await assertFails(setDoc(owned,{...record,durationSeconds:401}));
  const create=()=>runTransaction(owner,async tx=>{
    if ((await tx.get(owned)).exists()) return false;
    tx.set(owned,record);return true;
  });
  assert.equal(await assertSucceeds(create()),true);
  assert.equal(await assertSucceeds(create()),false);
  await assertFails(setDoc(owned,record));
  await assertSucceeds(getDoc(owned));
  await assertFails(getDoc(doc(staff,path)));
  await assertFails(getDocs(collection(staff,'users/owner/workoutSessions')));
  await assertFails(getDoc(doc(outsider,path)));
  await assertFails(updateDoc(owned,{revision:2,coins:5}));
  await assertSucceeds(updateDoc(owned,{revision:2,log:'leg-press~l:40000:10;'}));
  await assertFails(updateDoc(owned,{revision:3,finishedAt:record.finishedAt+1000}));
  await assertSucceeds(updateDoc(owned,{revision:3,status:'deleted',log:'',notes:'',title:''}));
  await assertFails(setDoc(owned,{...record,revision:4}));
  await assertFails(deleteDoc(owned));
  await assertFails(setDoc(doc(owner,'users/owner/wallet/main'),{balance:10}));
  console.log('PASS private workout validation, replay, correction, tombstone, and wallet isolation');
} finally { await env.cleanup(); }

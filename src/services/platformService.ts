import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { getCurrentUserIdToken, getPlayerFirestore } from './firebaseService';
import type { SavedReflectionEntry } from '../engine/deepReflections';
import type { PersonalCommitment, WearableDeviceConfig } from '../engine/commitments';
import {
  DEFAULT_WEARABLE_CONFIG,
  loadLocalCommitments,
  loadLocalWearableConfig,
  saveLocalCommitments,
  saveLocalWearableConfig,
} from '../engine/commitments';
import type { CircleCheckIn, CommunityCircle } from '../engine/community';
import { loadLocalCommunityCircles, mergeCommunityCircles, saveLocalCommunityCircles } from '../engine/community';
import type { CompanionArticle } from '../engine/mediaLibrary';
import { mergeArticles } from '../engine/mediaLibrary';
import type {
  AdminAiIntegrationTokenRecord,
  AdminAiScopeRole,
  PlatformDocumentationItem,
  PlatformFacilitator,
  PlatformOrganization,
  ProgramRegistration,
  RttIntegrationConfig,
} from '../engine/platformAdmin';
import { DEFAULT_RTT_CONFIG, STARTER_PLATFORM_DOCS } from '../engine/platformAdmin';

function resolveApiBase(proxyBaseUrl?: string): string {
  const clean = (proxyBaseUrl || '').trim().replace(/\/+$/, '');
  return clean || '';
}

async function authedFetch<T>(proxyBaseUrl: string, path: string, init: RequestInit = {}): Promise<T> {
  const token = await getCurrentUserIdToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${resolveApiBase(proxyBaseUrl)}${path}`, { ...init, headers });
  const text = await res.text();
  const parsed = text ? JSON.parse(text) : {};
  if (!res.ok) {
    throw new Error(parsed?.error || `HTTP ${res.status}`);
  }
  return parsed as T;
}

// =========================================================================
// 1. DEEP & THEMATIC REFLECTIONS (PER-USER CLOUD + LOCAL)
// =========================================================================
export async function fetchUserReflections(uid?: string): Promise<SavedReflectionEntry[]> {
  const db = getPlayerFirestore();
  if (!db || !uid) return [];
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'reflections'), orderBy('createdAt', 'desc'), limit(100))
    );
    return snap.docs.map((d) => ({ ...(d.data() as SavedReflectionEntry), id: d.id }));
  } catch {
    return [];
  }
}

export async function saveUserReflectionToCloud(uid: string, entry: SavedReflectionEntry): Promise<void> {
  const db = getPlayerFirestore();
  if (!db) return;
  await setDoc(doc(db, 'users', uid, 'reflections', entry.id), {
    ...entry,
    updatedAt: serverTimestamp(),
  });
}

// =========================================================================
// 2. PERSONAL COMMITMENTS & WEARABLE CONFIG (PER-USER CLOUD + LOCAL)
// =========================================================================
export async function fetchUserCommitments(owner: string, uid?: string): Promise<PersonalCommitment[]> {
  const local = loadLocalCommitments(owner);
  const db = getPlayerFirestore();
  if (!db || !uid) return local;
  try {
    const snap = await getDocs(
      query(collection(db, 'users', uid, 'commitments'), orderBy('updatedAt', 'desc'), limit(80))
    );
    const cloud = snap.docs.map((d) => ({ ...(d.data() as PersonalCommitment), id: d.id }));
    const merged = new Map<string, PersonalCommitment>();
    for (const item of local) merged.set(item.id, item);
    for (const item of cloud) {
      if ((merged.get(item.id)?.updatedAt ?? -1) <= item.updatedAt) merged.set(item.id, item);
    }
    const list = [...merged.values()].sort((a, b) => b.updatedAt - a.updatedAt);
    saveLocalCommitments(owner, list);
    return list;
  } catch {
    return local;
  }
}

export async function saveUserCommitment(
  owner: string,
  commitment: PersonalCommitment,
  allNext: PersonalCommitment[],
  uid?: string
): Promise<void> {
  saveLocalCommitments(owner, allNext);
  const db = getPlayerFirestore();
  if (!db || !uid) return;
  await setDoc(doc(db, 'users', uid, 'commitments', commitment.id), {
    ...commitment,
    updatedAtServer: serverTimestamp(),
  }).catch(() => {});
}

export async function deleteUserCommitment(
  owner: string,
  commitmentId: string,
  allNext: PersonalCommitment[],
  uid?: string
): Promise<void> {
  saveLocalCommitments(owner, allNext);
  const db = getPlayerFirestore();
  if (!db || !uid) return;
  await deleteDoc(doc(db, 'users', uid, 'commitments', commitmentId)).catch(() => {});
}

export async function fetchUserWearableConfig(owner: string, uid?: string): Promise<WearableDeviceConfig> {
  const local = loadLocalWearableConfig(owner);
  const db = getPlayerFirestore();
  if (!db || !uid) return local;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'wearableConfig', 'settings'));
    if (!snap.exists()) return local;
    const merged = { ...DEFAULT_WEARABLE_CONFIG, ...local, ...(snap.data() as Partial<WearableDeviceConfig>) };
    saveLocalWearableConfig(owner, merged);
    return merged;
  } catch {
    return local;
  }
}

export async function saveUserWearableConfig(
  owner: string,
  cfg: WearableDeviceConfig,
  uid?: string
): Promise<void> {
  saveLocalWearableConfig(owner, cfg);
  const db = getPlayerFirestore();
  if (!db || !uid) return;
  await setDoc(doc(db, 'users', uid, 'wearableConfig', 'settings'), {
    ...cfg,
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function issueAmazfitPairToken(proxyBaseUrl: string, deviceModel: string): Promise<{
  token: string;
  tokenMasked: string;
  feedUrl: string;
  ackUrl: string;
}> {
  return authedFetch(proxyBaseUrl, '/v1/wearables/amazfit/pair-token', {
    method: 'POST',
    body: JSON.stringify({ deviceModel }),
  });
}

export async function syncCommitmentsToWearableBridge(
  proxyBaseUrl: string,
  commitments: PersonalCommitment[],
  wearable: WearableDeviceConfig
): Promise<{ syncedCount: number }> {
  return authedFetch(proxyBaseUrl, '/v1/wearables/reminders/sync', {
    method: 'POST',
    body: JSON.stringify({ commitments, wearable }),
  });
}

// =========================================================================
// 3. ARTICLES, DOCUMENTATION & COMMUNITY CIRCLES
// =========================================================================
export async function fetchPublishedArticles(): Promise<CompanionArticle[]> {
  const db = getPlayerFirestore();
  if (!db) return mergeArticles([]);
  try {
    const snap = await getDocs(
      query(collection(db, 'articles'), where('status', '==', 'published'), limit(80))
    );
    const cloud = snap.docs.map((d) => ({ ...(d.data() as CompanionArticle), id: d.id, source: 'cloud' as const }));
    return mergeArticles(cloud);
  } catch {
    return mergeArticles([]);
  }
}

export async function fetchAllArticlesForAdmin(): Promise<CompanionArticle[]> {
  const db = getPlayerFirestore();
  if (!db) return mergeArticles([]);
  try {
    const snap = await getDocs(query(collection(db, 'articles'), orderBy('updatedAt', 'desc'), limit(120)));
    const cloud = snap.docs.map((d) => ({ ...(d.data() as CompanionArticle), id: d.id, source: 'cloud' as const }));
    const map = new Map<string, CompanionArticle>();
    for (const item of mergeArticles([])) map.set(item.id, item);
    for (const item of cloud) map.set(item.id, item);
    return [...map.values()].sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return mergeArticles([]);
  }
}

export async function saveArticleByAdmin(actor: User, article: CompanionArticle): Promise<void> {
  const db = getPlayerFirestore();
  if (!db) throw new Error('Firestore belum siap.');
  await setDoc(doc(db, 'articles', article.id), {
    ...article,
    source: 'cloud',
    updatedBy: actor.uid,
    updatedAt: Date.now(),
    updatedAtServer: serverTimestamp(),
  });
}

export async function deleteArticleByAdmin(articleId: string): Promise<void> {
  const db = getPlayerFirestore();
  if (!db) throw new Error('Firestore belum siap.');
  await deleteDoc(doc(db, 'articles', articleId));
}

export async function fetchPlatformDocs(includeDrafts = false): Promise<PlatformDocumentationItem[]> {
  const db = getPlayerFirestore();
  const map = new Map<string, PlatformDocumentationItem>();
  for (const docItem of STARTER_PLATFORM_DOCS) map.set(docItem.id, docItem);
  if (!db) return [...map.values()];
  try {
    const docsQuery = includeDrafts
      ? query(collection(db, 'documentation'), orderBy('updatedAt', 'desc'), limit(80))
      : query(
          collection(db, 'documentation'),
          where('status', '==', 'published'),
          where('audience', '==', 'public'),
          limit(80)
        );
    const snap = await getDocs(docsQuery);
    for (const item of snap.docs) {
      const data = { ...(item.data() as PlatformDocumentationItem), id: item.id };
      if (includeDrafts || (data.status === 'published' && data.audience === 'public')) {
        map.set(data.id, data);
      }
    }
  } catch {
    // keep starter docs
  }
  return [...map.values()].sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function savePlatformDocByAdmin(actor: User, item: PlatformDocumentationItem): Promise<void> {
  const db = getPlayerFirestore();
  if (!db) throw new Error('Firestore belum siap.');
  await setDoc(doc(db, 'documentation', item.id), {
    ...item,
    updatedBy: actor.uid,
    updatedAt: Date.now(),
    updatedAtServer: serverTimestamp(),
  });
}

export async function fetchCommunityCircles(owner: string, uid?: string): Promise<CommunityCircle[]> {
  const local = loadLocalCommunityCircles(owner);
  const db = getPlayerFirestore();
  if (!db || !uid) return local;
  try {
    const snap = await getDocs(query(collection(db, 'communityCircles'), orderBy('createdAt', 'desc'), limit(40)));
    const cloud: CommunityCircle[] = await Promise.all(
      snap.docs.map(async (d) => {
        const data = d.data() as Omit<CommunityCircle, 'id' | 'checkIns' | 'source'>;
        let checkIns: CircleCheckIn[] = [];
        try {
          const ciSnap = await getDocs(
            query(collection(db, 'communityCircles', d.id, 'checkins'), orderBy('createdAt', 'desc'), limit(25))
          );
          checkIns = ciSnap.docs.map((c) => ({ ...(c.data() as CircleCheckIn), id: c.id }));
        } catch {
          checkIns = [];
        }
        return {
          ...data,
          id: d.id,
          memberIds: Array.isArray(data.memberIds) ? data.memberIds : [],
          memberCount: typeof data.memberCount === 'number' ? data.memberCount : 1,
          checkIns,
          source: 'cloud' as const,
        };
      })
    );
    const merged = mergeCommunityCircles(local, cloud);
    saveLocalCommunityCircles(owner, merged);
    return merged;
  } catch {
    return local;
  }
}

export async function saveCommunityCircle(
  owner: string,
  circle: CommunityCircle,
  allCircles: CommunityCircle[],
  uid?: string
): Promise<void> {
  saveLocalCommunityCircles(owner, allCircles);
  const db = getPlayerFirestore();
  if (!db || !uid) return;
  const { checkIns: _ignored, ...circleMeta } = circle;
  await setDoc(doc(db, 'communityCircles', circle.id), {
    ...circleMeta,
    source: 'cloud',
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

export async function postCircleCheckIn(
  owner: string,
  circle: CommunityCircle,
  checkIn: CircleCheckIn,
  allCircles: CommunityCircle[],
  uid?: string
): Promise<void> {
  saveLocalCommunityCircles(owner, allCircles);
  const db = getPlayerFirestore();
  if (!db || !uid) return;
  await setDoc(doc(db, 'communityCircles', circle.id, 'checkins', checkIn.id), {
    ...checkIn,
    updatedAt: serverTimestamp(),
  }).catch(() => {});
}

// =========================================================================
// 4. B2B ORGANIZATIONS, FACILITATORS, PROGRAM REGISTRATIONS & RTT
// =========================================================================
export async function submitProgramRegistration(
  registration: ProgramRegistration,
  uid?: string
): Promise<void> {
  try {
    const key = 'levelup_program_registrations_local_v1';
    const existing = JSON.parse(localStorage.getItem(key) || '[]') as ProgramRegistration[];
    localStorage.setItem(key, JSON.stringify([registration, ...existing.filter((r) => r.id !== registration.id)].slice(0, 30)));
  } catch {
    // ignore
  }
  const db = getPlayerFirestore();
  if (!db || !uid) return;
  await setDoc(doc(db, 'programRegistrations', registration.id), {
    ...registration,
    applicantUid: uid,
    createdAtServer: serverTimestamp(),
  });
}

export async function fetchOrganizationsForAdmin(): Promise<PlatformOrganization[]> {
  const db = getPlayerFirestore();
  if (!db) return [];
  try {
    const snap = await getDocs(query(collection(db, 'organizations'), orderBy('updatedAt', 'desc'), limit(100)));
    return snap.docs.map((d) => ({ ...(d.data() as PlatformOrganization), id: d.id }));
  } catch {
    return [];
  }
}

export async function saveOrganizationByAdmin(actor: User, org: PlatformOrganization): Promise<void> {
  const db = getPlayerFirestore();
  if (!db) throw new Error('Firestore belum siap.');
  await setDoc(doc(db, 'organizations', org.id), {
    ...org,
    updatedBy: actor.email || actor.uid,
    updatedAt: Date.now(),
    updatedAtServer: serverTimestamp(),
  });
}

export async function fetchFacilitatorsForAdmin(): Promise<PlatformFacilitator[]> {
  const db = getPlayerFirestore();
  if (!db) return [];
  try {
    const snap = await getDocs(query(collection(db, 'facilitators'), orderBy('updatedAt', 'desc'), limit(100)));
    return snap.docs.map((d) => ({ ...(d.data() as PlatformFacilitator), id: d.id }));
  } catch {
    return [];
  }
}

export async function saveFacilitatorByAdmin(actor: User, facilitator: PlatformFacilitator): Promise<void> {
  const db = getPlayerFirestore();
  if (!db) throw new Error('Firestore belum siap.');
  await setDoc(doc(db, 'facilitators', facilitator.id), {
    ...facilitator,
    updatedBy: actor.email || actor.uid,
    updatedAt: Date.now(),
    updatedAtServer: serverTimestamp(),
  });
}

export async function fetchProgramRegistrationsForAdmin(): Promise<ProgramRegistration[]> {
  const db = getPlayerFirestore();
  if (!db) return [];
  try {
    const snap = await getDocs(query(collection(db, 'programRegistrations'), orderBy('createdAt', 'desc'), limit(120)));
    return snap.docs.map((d) => ({ ...(d.data() as ProgramRegistration), id: d.id }));
  } catch {
    return [];
  }
}

export async function updateRegistrationStatusByAdmin(
  actor: User,
  registrationId: string,
  status: ProgramRegistration['status']
): Promise<void> {
  const db = getPlayerFirestore();
  if (!db) throw new Error('Firestore belum siap.');
  await updateDoc(doc(db, 'programRegistrations', registrationId), {
    status,
    reviewedBy: actor.email || actor.uid,
    updatedAt: Date.now(),
    updatedAtServer: serverTimestamp(),
  });
}

export async function fetchRttIntegrationConfig(): Promise<RttIntegrationConfig> {
  const db = getPlayerFirestore();
  if (!db) return { ...DEFAULT_RTT_CONFIG };
  try {
    const snap = await getDoc(doc(db, 'appConfig', 'rttIntegration'));
    if (!snap.exists()) return { ...DEFAULT_RTT_CONFIG };
    return { ...DEFAULT_RTT_CONFIG, ...(snap.data() as Partial<RttIntegrationConfig>) };
  } catch {
    return { ...DEFAULT_RTT_CONFIG };
  }
}

export async function saveRttIntegrationConfig(actor: User, cfg: RttIntegrationConfig): Promise<void> {
  const db = getPlayerFirestore();
  if (!db) throw new Error('Firestore belum siap.');
  await setDoc(doc(db, 'appConfig', 'rttIntegration'), {
    ...cfg,
    updatedBy: actor.email || actor.uid,
    updatedAt: Date.now(),
    updatedAtServer: serverTimestamp(),
  });
}

// =========================================================================
// 5. ADMIN AI OPS (CHATGPT OPENAPI / CLAUDE MCP / IN-APP DRAFT ASSISTANT)
// =========================================================================
export async function listAdminAiTokens(proxyBaseUrl: string): Promise<{
  tokens: AdminAiIntegrationTokenRecord[];
  mcpEndpoint: string;
  openApiUrl: string;
}> {
  return authedFetch(proxyBaseUrl, '/v1/admin-ai/tokens', { method: 'GET' });
}

export async function createAdminAiToken(
  proxyBaseUrl: string,
  payload: { label: string; provider: 'chatgpt' | 'claude' | 'custom_mcp'; role: AdminAiScopeRole; draftOnly: boolean }
): Promise<{ token: string; record: AdminAiIntegrationTokenRecord }> {
  return authedFetch(proxyBaseUrl, '/v1/admin-ai/tokens', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function revokeAdminAiToken(proxyBaseUrl: string, tokenId: string): Promise<{ ok: boolean }> {
  return authedFetch(proxyBaseUrl, `/v1/admin-ai/tokens/${encodeURIComponent(tokenId)}/revoke`, {
    method: 'POST',
  });
}

export async function generateAdminContentDraft(
  proxyBaseUrl: string,
  payload: {
    kind: 'article' | 'reflection' | 'documentation' | 'announcement';
    topic: string;
    dimension: string;
    language: 'id' | 'en';
  }
): Promise<{ title: string; summary: string; body: string; takeaway: string; mode: 'ai' | 'template' }> {
  return authedFetch(proxyBaseUrl, '/v1/admin-ai/draft', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

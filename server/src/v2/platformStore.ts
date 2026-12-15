import crypto from 'node:crypto';
import type admin from 'firebase-admin';

export type AdminAiScopeRole = 'admin' | 'operator' | 'content_editor' | 'facilitator' | 'auditor';

export interface StoredAiToken {
  id: string;
  label: string;
  provider: 'chatgpt' | 'claude' | 'custom_mcp';
  role: AdminAiScopeRole;
  tokenHash: string;
  tokenPrefix: string;
  draftOnly: boolean;
  revoked: boolean;
  createdBy: string;
  createdAt: number;
  lastUsedAt: number | null;
}

export interface StoredAdminAiAudit {
  id: string;
  tokenId: string;
  provider: string;
  role: AdminAiScopeRole;
  toolName: string;
  ok: boolean;
  summary: string;
  createdAt: number;
}

export interface StoredWearableLink {
  uid: string;
  tokenHash: string;
  tokenMasked: string;
  deviceModel: string;
  quietHoursStart: string;
  quietHoursEnd: string;
  commitments: Array<{
    id: string;
    title: string;
    note: string;
    dimension: string;
    cadence: string;
    reminderTime: string;
    reminderEnabled: boolean;
    sendToSmartwatch: boolean;
    completedDates: string[];
  }>;
  updatedAt: number;
}

export interface PlatformBackendStore {
  // Wearable methods
  saveWearablePairToken: (params: {
    uid: string;
    tokenHash: string;
    tokenMasked: string;
    deviceModel: string;
  }) => Promise<void>;
  syncWearableCommitments: (params: {
    uid: string;
    commitments: StoredWearableLink['commitments'];
    quietHoursStart: string;
    quietHoursEnd: string;
    deviceModel?: string;
  }) => Promise<number>;
  findWearableByTokenHash: (tokenHash: string) => Promise<StoredWearableLink | null>;
  ackWearableCommitment: (uid: string, commitmentId: string, dateKey: string) => Promise<boolean>;

  // Admin AI Token & Audit methods
  createAiToken: (record: StoredAiToken) => Promise<void>;
  listAiTokens: () => Promise<StoredAiToken[]>;
  findAiTokenByHash: (tokenHash: string) => Promise<StoredAiToken | null>;
  touchAiToken: (tokenId: string) => Promise<void>;
  revokeAiToken: (tokenId: string) => Promise<boolean>;
  recordAiAdminAudit: (entry: StoredAdminAiAudit) => Promise<void>;
  listAiAdminAudits: (limit?: number) => Promise<StoredAdminAiAudit[]>;

  // Platform CMS / B2B / RTT methods
  listCollection: (col: 'articles' | 'documentation' | 'organizations' | 'facilitators' | 'programRegistrations') => Promise<Array<Record<string, unknown>>>;
  upsertDoc: (col: 'articles' | 'documentation' | 'organizations' | 'facilitators' | 'programRegistrations', id: string, data: Record<string, unknown>) => Promise<Record<string, unknown>>;
  getRttConfig: () => Promise<Record<string, unknown>>;
  saveRttConfig: (data: Record<string, unknown>) => Promise<Record<string, unknown>>;
  getUserCount: () => Promise<number>;
}

export function sha256Hex(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function createPlatformBackendStore(db: admin.firestore.Firestore | null): PlatformBackendStore {
  const wearableByUid = new Map<string, StoredWearableLink>();
  const uidByWearableHash = new Map<string, string>();
  const aiTokens = new Map<string, StoredAiToken>();
  const aiAudits: StoredAdminAiAudit[] = [];
  const collections: Record<string, Map<string, Record<string, unknown>>> = {
    articles: new Map(),
    documentation: new Map(),
    organizations: new Map(),
    facilitators: new Map(),
    programRegistrations: new Map(),
  };
  let rttConfig: Record<string, unknown> = {
    enabled: true,
    launchTargetDate: '2027-01-15',
    syncWorkoutsToRtt: true,
    syncCommitmentsToRtt: true,
    challengeGoalKm: 100,
    announcement: 'Ride to Thrive integration active in launch readiness mode.',
    updatedAt: Date.now(),
  };

  return {
    async saveWearablePairToken({ uid, tokenHash, tokenMasked, deviceModel }) {
      const prev = wearableByUid.get(uid);
      if (prev?.tokenHash) uidByWearableHash.delete(prev.tokenHash);
      const next: StoredWearableLink = {
        uid,
        tokenHash,
        tokenMasked,
        deviceModel,
        quietHoursStart: prev?.quietHoursStart || '22:00',
        quietHoursEnd: prev?.quietHoursEnd || '06:00',
        commitments: prev?.commitments || [],
        updatedAt: Date.now(),
      };
      wearableByUid.set(uid, next);
      uidByWearableHash.set(tokenHash, uid);
      if (db) {
        await db.doc(`wearableBridges/${uid}`).set(next, { merge: true }).catch(() => {});
      }
    },

    async syncWearableCommitments({ uid, commitments, quietHoursStart, quietHoursEnd, deviceModel }) {
      const prev = wearableByUid.get(uid);
      const next: StoredWearableLink = {
        uid,
        tokenHash: prev?.tokenHash || '',
        tokenMasked: prev?.tokenMasked || '',
        deviceModel: deviceModel || prev?.deviceModel || 'Amazfit (Zepp OS)',
        quietHoursStart,
        quietHoursEnd,
        commitments,
        updatedAt: Date.now(),
      };
      wearableByUid.set(uid, next);
      if (db) {
        await db.doc(`wearableBridges/${uid}`).set(next, { merge: true }).catch(() => {});
      }
      return commitments.filter((c) => c.reminderEnabled && c.sendToSmartwatch).length;
    },

    async findWearableByTokenHash(tokenHash) {
      const cachedUid = uidByWearableHash.get(tokenHash);
      if (cachedUid && wearableByUid.has(cachedUid)) {
        return wearableByUid.get(cachedUid) || null;
      }
      if (db) {
        const snap = await db.collection('wearableBridges').where('tokenHash', '==', tokenHash).limit(1).get().catch(() => null);
        if (snap && !snap.empty) {
          const data = snap.docs[0].data() as StoredWearableLink;
          wearableByUid.set(data.uid, data);
          uidByWearableHash.set(tokenHash, data.uid);
          return data;
        }
      }
      return null;
    },

    async ackWearableCommitment(uid, commitmentId, dateKey) {
      const link = wearableByUid.get(uid);
      if (!link) return false;
      let matched = false;
      link.commitments = link.commitments.map((c) => {
        if (c.id !== commitmentId) return c;
        matched = true;
        const dates = c.completedDates.includes(dateKey) ? c.completedDates : [...c.completedDates, dateKey];
        return { ...c, completedDates: dates };
      });
      link.updatedAt = Date.now();
      if (db && matched) {
        await db.doc(`wearableBridges/${uid}`).set(link, { merge: true }).catch(() => {});
        await db.doc(`users/${uid}/commitments/${commitmentId}`).set(
          { completedDates: link.commitments.find((c) => c.id === commitmentId)?.completedDates || [dateKey], updatedAt: Date.now() },
          { merge: true }
        ).catch(() => {});
      }
      return matched;
    },

    async createAiToken(record) {
      aiTokens.set(record.id, record);
      if (db) {
        await db.doc(`adminAiTokens/${record.id}`).set(record).catch(() => {});
      }
    },

    async listAiTokens() {
      if (db) {
        const snap = await db.collection('adminAiTokens').orderBy('createdAt', 'desc').limit(50).get().catch(() => null);
        if (snap) {
          snap.docs.forEach((d) => aiTokens.set(d.id, d.data() as StoredAiToken));
        }
      }
      return [...aiTokens.values()].sort((a, b) => b.createdAt - a.createdAt);
    },

    async findAiTokenByHash(tokenHash) {
      for (const token of aiTokens.values()) {
        if (token.tokenHash === tokenHash && !token.revoked) return token;
      }
      if (db) {
        const snap = await db
          .collection('adminAiTokens')
          .where('tokenHash', '==', tokenHash)
          .where('revoked', '==', false)
          .limit(1)
          .get()
          .catch(() => null);
        if (snap && !snap.empty) {
          const item = snap.docs[0].data() as StoredAiToken;
          aiTokens.set(item.id, item);
          return item;
        }
      }
      return null;
    },

    async touchAiToken(tokenId) {
      const existing = aiTokens.get(tokenId);
      const now = Date.now();
      if (existing) existing.lastUsedAt = now;
      if (db) {
        await db.doc(`adminAiTokens/${tokenId}`).set({ lastUsedAt: now }, { merge: true }).catch(() => {});
      }
    },

    async revokeAiToken(tokenId) {
      const existing = aiTokens.get(tokenId);
      if (existing) existing.revoked = true;
      if (db) {
        await db.doc(`adminAiTokens/${tokenId}`).set({ revoked: true }, { merge: true }).catch(() => {});
        return true;
      }
      return Boolean(existing);
    },

    async recordAiAdminAudit(entry) {
      aiAudits.unshift(entry);
      if (aiAudits.length > 200) aiAudits.length = 200;
      if (db) {
        await db.doc(`adminAiAuditLogs/${entry.id}`).set(entry).catch(() => {});
      }
    },

    async listAiAdminAudits(limitCount = 40) {
      if (db) {
        const snap = await db.collection('adminAiAuditLogs').orderBy('createdAt', 'desc').limit(limitCount).get().catch(() => null);
        if (snap) {
          return snap.docs.map((d) => d.data() as StoredAdminAiAudit);
        }
      }
      return aiAudits.slice(0, limitCount);
    },

    async listCollection(col) {
      if (db) {
        const snap = await db.collection(col).limit(100).get().catch(() => null);
        if (snap) {
          snap.docs.forEach((d) => collections[col].set(d.id, { ...d.data(), id: d.id }));
        }
      }
      return [...collections[col].values()];
    },

    async upsertDoc(col, id, data) {
      const next = { ...data, id, updatedAt: Date.now() };
      collections[col].set(id, next);
      if (db) {
        await db.doc(`${col}/${id}`).set(next, { merge: true }).catch(() => {});
      }
      return next;
    },

    async getRttConfig() {
      if (db) {
        const snap = await db.doc('appConfig/rttIntegration').get().catch(() => null);
        if (snap?.exists) {
          rttConfig = { ...rttConfig, ...snap.data() };
        }
      }
      return rttConfig;
    },

    async saveRttConfig(data) {
      rttConfig = { ...rttConfig, ...data, updatedAt: Date.now() };
      if (db) {
        await db.doc('appConfig/rttIntegration').set(rttConfig, { merge: true }).catch(() => {});
      }
      return rttConfig;
    },

    async getUserCount() {
      if (db) {
        const snap = await db.collection('users').count().get().catch(() => null);
        if (snap) return snap.data().count;
      }
      return 0;
    },
  };
}

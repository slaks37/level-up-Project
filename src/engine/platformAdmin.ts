import type { CompanionArticle } from './mediaLibrary';
import type { DevelopmentDimension } from './v2/dimensions';

export type ProgramSlug = 'thrive_at_work' | 'ride_to_thrive';

export interface PlatformOrganization {
  id: string;
  name: string;
  sector: string;
  program: ProgramSlug;
  seatQuota: number;
  activeMembers: number;
  contactEmail: string;
  status: 'active' | 'onboarding' | 'paused';
  updatedAt: number;
}

export interface PlatformFacilitator {
  id: string;
  name: string;
  email: string;
  organizationId: string;
  organizationName: string;
  specialties: DevelopmentDimension[];
  status: 'active' | 'training' | 'inactive';
  bio: string;
  updatedAt: number;
}

export interface ProgramRegistration {
  id: string;
  program: ProgramSlug;
  applicantUid?: string;
  applicantName: string;
  applicantEmail: string;
  organizationName: string;
  roleTitle: string;
  teamSize?: number;
  notes: string;
  status: 'pending' | 'approved' | 'waitlisted' | 'completed';
  rttTargetKm?: number;
  createdAt: number;
  updatedAt: number;
}

export interface PlatformDocumentationItem {
  id: string;
  slug: string;
  title: string;
  category: 'onboarding' | 'facilitator_guide' | 'thrive_at_work' | 'ride_to_thrive' | 'ai_ops' | 'wearable';
  audience: 'public' | 'facilitator' | 'admin';
  summary: string;
  content: string;
  status: 'draft' | 'published';
  updatedBy: string;
  updatedAt: number;
}

export type AdminAiScopeRole = 'admin' | 'operator' | 'content_editor' | 'facilitator' | 'auditor';

export interface AdminAiIntegrationTokenRecord {
  id: string;
  label: string;
  provider: 'chatgpt' | 'claude' | 'custom_mcp';
  role: AdminAiScopeRole;
  tokenPrefix: string;
  draftOnly: boolean;
  revoked: boolean;
  createdBy: string;
  createdAt: number;
  lastUsedAt: number | null;
}

export interface RttIntegrationConfig {
  enabled: boolean;
  launchTargetDate: string;
  apiBaseUrl: string;
  syncWorkoutsToRtt: boolean;
  syncCommitmentsToRtt: boolean;
  challengeGoalKm: number;
  announcement: string;
  updatedAt: number;
}

export const DEFAULT_RTT_CONFIG: RttIntegrationConfig = {
  enabled: true,
  launchTargetDate: '2027-01-15',
  apiBaseUrl: '',
  syncWorkoutsToRtt: true,
  syncCommitmentsToRtt: true,
  challengeGoalKm: 100,
  announcement: 'Integrasi Ride to Thrive aktif dalam mode persiapan peluncuran. Sesi latihan Gym & komitmen fisik sudah siap disinkronkan.',
  updatedAt: 1765700000000,
};

export const STARTER_PLATFORM_DOCS: readonly PlatformDocumentationItem[] = [
  {
    id: 'doc-thrive-at-work',
    slug: 'panduan-thrive-at-work',
    title: 'Panduan Program Thrive at Work untuk Organisasi',
    category: 'thrive_at_work',
    audience: 'public',
    summary: 'Alur pendaftaran organisasi, penugasan fasilitator, dan ritme refleksi 7 dimensi mingguan.',
    content:
      '1. Daftarkan organisasi lewat formulir Thrive at Work.\n2. Admin menetapkan kuota kursi dan fasilitator pendamping.\n3. Peserta mengikuti refleksi pengenalan 7 dimensi, jurnal harian, serta circle komitmen mingguan.\n4. Statistik agregat (tanpa membuka isi jurnal pribadi) membantu organisasi memantau risiko burnout.',
    status: 'published',
    updatedBy: 'system',
    updatedAt: 1765700000000,
  },
  {
    id: 'doc-rtt-guide',
    slug: 'integrasi-ride-to-thrive',
    title: 'Panduan Integrasi Ride to Thrive (RTT)',
    category: 'ride_to_thrive',
    audience: 'public',
    summary: 'Cara menghubungkan pendaftaran RTT, latihan fisik Gym, dan komunitas persiapan.',
    content:
      'Peserta Ride to Thrive dapat mendaftar langsung di tab Bacaan & Program, bergabung ke circle Ride to Thrive Preparation, serta menyinkronkan komitmen olahraga & pengingat smartwatch Amazfit.',
    status: 'published',
    updatedBy: 'system',
    updatedAt: 1765700000000,
  },
  {
    id: 'doc-ai-admin-mcp',
    slug: 'panduan-integrasi-chatgpt-claude-admin',
    title: 'Menghubungkan ChatGPT / Claude ke Backend Admin Level Up',
    category: 'ai_ops',
    audience: 'admin',
    summary: 'Konfigurasi OpenAPI Action (ChatGPT) dan MCP JSON-RPC Endpoint (Claude) sesuai role tim.',
    content:
      'Setiap anggota tim mendapat token AI ber-scope sesuai role (admin, operator, content_editor, facilitator, auditor).\n- Claude / MCP client: arahkan ke POST /v1/admin-ai/mcp dengan header Authorization: Bearer <token>.\n- ChatGPT Custom GPT Actions: impor skema GET /v1/admin-ai/openapi.json.\nSemua aksi otomatis dicatat ke audit log dan mendukung mode draft-only.',
    status: 'published',
    updatedBy: 'system',
    updatedAt: 1765700000000,
  },
  {
    id: 'doc-amazfit-zepp',
    slug: 'panduan-smartwatch-amazfit-zepp-os',
    title: 'Panduan Pengingat Smartwatch Amazfit (Zepp OS)',
    category: 'wearable',
    audience: 'public',
    summary: 'Cara mengaktifkan pengingat komitmen ke jam Amazfit dan fallback notifikasi untuk Garmin & Apple Watch.',
    content:
      '1. Aktifkan notifikasi PWA di tab Komitmen & Jam.\n2. Buat token pairing Amazfit lalu tempel di companion app Zepp OS (folder wearable/amazfit-zepp-app).\n3. Pengguna Garmin dan Apple Watch tetap menerima seluruh pengingat komitmen secara otomatis lewat mirroring notifikasi ponsel.',
    status: 'published',
    updatedBy: 'system',
    updatedAt: 1765700000000,
  },
];

export interface PlatformSnapshotStats {
  totalUsers: number;
  activeOrganizations: number;
  activeFacilitators: number;
  publishedArticles: number;
  publishedDocs: number;
  pendingRegistrations: number;
  thriveAtWorkRegistrations: number;
  rideToThriveRegistrations: number;
  deepDimensionsReady: number;
  deepDimensionsTotal: number;
}

export function computePlatformStats(params: {
  totalUsers: number;
  organizations: PlatformOrganization[];
  facilitators: PlatformFacilitator[];
  articles: CompanionArticle[];
  docs: PlatformDocumentationItem[];
  registrations: ProgramRegistration[];
}): PlatformSnapshotStats {
  return {
    totalUsers: params.totalUsers,
    activeOrganizations: params.organizations.filter((o) => o.status === 'active').length,
    activeFacilitators: params.facilitators.filter((f) => f.status === 'active').length,
    publishedArticles: params.articles.filter((a) => a.status === 'published').length,
    publishedDocs: params.docs.filter((d) => d.status === 'published').length,
    pendingRegistrations: params.registrations.filter((r) => r.status === 'pending').length,
    thriveAtWorkRegistrations: params.registrations.filter((r) => r.program === 'thrive_at_work').length,
    rideToThriveRegistrations: params.registrations.filter((r) => r.program === 'ride_to_thrive').length,
    deepDimensionsReady: 7,
    deepDimensionsTotal: 7,
  };
}

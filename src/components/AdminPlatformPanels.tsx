import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bike,
  BookOpen,
  Bot,
  Building2,
  ClipboardCheck,
  Copy,
  FileText,
  KeyRound,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  UserCog,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { Language } from '../types';
import type { CompanionArticle } from '../engine/mediaLibrary';
import { DEVELOPMENT_DIMENSIONS, type DevelopmentDimension } from '../engine/v2/dimensions';
import {
  computePlatformStats,
  DEFAULT_RTT_CONFIG,
  type AdminAiIntegrationTokenRecord,
  type AdminAiScopeRole,
  type PlatformDocumentationItem,
  type PlatformFacilitator,
  type PlatformOrganization,
  type ProgramRegistration,
  type ProgramSlug,
  type RttIntegrationConfig,
} from '../engine/platformAdmin';
import {
  createAdminAiToken,
  deleteArticleByAdmin,
  fetchAllArticlesForAdmin,
  fetchFacilitatorsForAdmin,
  fetchOrganizationsForAdmin,
  fetchPlatformDocs,
  fetchProgramRegistrationsForAdmin,
  fetchRttIntegrationConfig,
  generateAdminContentDraft,
  listAdminAiTokens,
  revokeAdminAiToken,
  saveArticleByAdmin,
  saveFacilitatorByAdmin,
  saveOrganizationByAdmin,
  savePlatformDocByAdmin,
  saveRttIntegrationConfig,
  updateRegistrationStatusByAdmin,
} from '../services/platformService';

interface AdminPlatformPanelsProps {
  lang: Language;
  cloudUser: User | null;
  proxyBaseUrl: string;
  totalUsers: number;
  canConfigure: boolean;
  canOperate: boolean;
  onNotify: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

type PlatformAdminTab = 'stats' | 'registrations' | 'orgs' | 'content' | 'ai_ops';

export const AdminPlatformPanels: React.FC<AdminPlatformPanelsProps> = ({
  lang,
  cloudUser,
  proxyBaseUrl,
  totalUsers,
  canConfigure,
  canOperate,
  onNotify,
}) => {
  const id = lang === 'id';
  const [tab, setTab] = useState<PlatformAdminTab>('stats');
  const [loading, setLoading] = useState(false);

  const [organizations, setOrganizations] = useState<PlatformOrganization[]>([]);
  const [facilitators, setFacilitators] = useState<PlatformFacilitator[]>([]);
  const [articles, setArticles] = useState<CompanionArticle[]>([]);
  const [docs, setDocs] = useState<PlatformDocumentationItem[]>([]);
  const [registrations, setRegistrations] = useState<ProgramRegistration[]>([]);
  const [rttConfig, setRttConfig] = useState<RttIntegrationConfig>({ ...DEFAULT_RTT_CONFIG });

  // External AI (ChatGPT / Claude MCP) token management
  const [aiTokens, setAiTokens] = useState<AdminAiIntegrationTokenRecord[]>([]);
  const [mcpEndpoint, setMcpEndpoint] = useState('');
  const [openApiUrl, setOpenApiUrl] = useState('');
  const [newTokenLabel, setNewTokenLabel] = useState('Tim Konten ChatGPT');
  const [newTokenProvider, setNewTokenProvider] = useState<'chatgpt' | 'claude' | 'custom_mcp'>('chatgpt');
  const [newTokenRole, setNewTokenRole] = useState<AdminAiScopeRole>('content_editor');
  const [newTokenDraftOnly, setNewTokenDraftOnly] = useState(true);
  const [issuedRawToken, setIssuedRawToken] = useState('');

  // Quick forms: Organization & Facilitator
  const [orgName, setOrgName] = useState('');
  const [orgSector, setOrgSector] = useState('Corporate');
  const [orgProgram, setOrgProgram] = useState<ProgramSlug>('thrive_at_work');
  const [orgQuota, setOrgQuota] = useState('30');
  const [orgEmail, setOrgEmail] = useState('');

  const [facName, setFacName] = useState('');
  const [facEmail, setFacEmail] = useState('');
  const [facOrgName, setFacOrgName] = useState('');
  const [facDim, setFacDim] = useState<DevelopmentDimension>('PURPOSE');
  const [facBio, setFacBio] = useState('');

  // Quick forms: Article & Documentation + AI Draft Assistant
  const [artTitle, setArtTitle] = useState('');
  const [artCategory, setArtCategory] = useState<CompanionArticle['category']>('7_dimensions');
  const [artDimension, setArtDimension] = useState<DevelopmentDimension>('PURPOSE');
  const [artSummary, setArtSummary] = useState('');
  const [artBody, setArtBody] = useState('');
  const [artTakeaway, setArtTakeaway] = useState('');
  const [artStatus, setArtStatus] = useState<'draft' | 'published'>('published');
  const [draftingAi, setDraftingAi] = useState(false);

  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] = useState<PlatformDocumentationItem['category']>('thrive_at_work');
  const [docAudience, setDocAudience] = useState<PlatformDocumentationItem['audience']>('public');
  const [docSummary, setDocSummary] = useState('');
  const [docContent, setDocContent] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [orgs, facs, arts, docList, regs, rtt] = await Promise.all([
        fetchOrganizationsForAdmin(),
        fetchFacilitatorsForAdmin(),
        fetchAllArticlesForAdmin(),
        fetchPlatformDocs(true),
        fetchProgramRegistrationsForAdmin(),
        fetchRttIntegrationConfig(),
      ]);
      setOrganizations(orgs);
      setFacilitators(facs);
      setArticles(arts);
      setDocs(docList);
      setRegistrations(regs);
      setRttConfig(rtt);
      if (canConfigure) {
        try {
          const tokenRes = await listAdminAiTokens(proxyBaseUrl);
          setAiTokens(tokenRes.tokens || []);
          setMcpEndpoint(tokenRes.mcpEndpoint || '');
          setOpenApiUrl(tokenRes.openApiUrl || '');
        } catch {
          const fallbackBase = (proxyBaseUrl || window.location.origin).replace(/\/+$/, '');
          setMcpEndpoint(`${fallbackBase}/v1/admin-ai/mcp`);
          setOpenApiUrl(`${fallbackBase}/v1/admin-ai/openapi.json`);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [proxyBaseUrl, canConfigure]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const stats = useMemo(
    () =>
      computePlatformStats({
        totalUsers,
        organizations,
        facilitators,
        articles,
        docs,
        registrations,
      }),
    [totalUsers, organizations, facilitators, articles, docs, registrations]
  );

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUser || !orgName.trim()) return;
    try {
      const item: PlatformOrganization = {
        id: `org-${Date.now()}`,
        name: orgName.trim(),
        sector: orgSector.trim() || 'General',
        program: orgProgram,
        seatQuota: Math.max(1, Number(orgQuota) || 25),
        activeMembers: 0,
        contactEmail: orgEmail.trim(),
        status: 'active',
        updatedAt: Date.now(),
      };
      await saveOrganizationByAdmin(cloudUser, item);
      setOrganizations((prev) => [item, ...prev]);
      setOrgName('');
      setOrgEmail('');
      onNotify(id ? 'Organisasi disimpan.' : 'Organization saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const handleSaveFacilitator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUser || !facName.trim() || !facEmail.trim()) return;
    try {
      const item: PlatformFacilitator = {
        id: `fac-${Date.now()}`,
        name: facName.trim(),
        email: facEmail.trim().toLowerCase(),
        organizationId: '',
        organizationName: facOrgName.trim() || 'Level Up',
        specialties: [facDim],
        status: 'active',
        bio: facBio.trim(),
        updatedAt: Date.now(),
      };
      await saveFacilitatorByAdmin(cloudUser, item);
      setFacilitators((prev) => [item, ...prev]);
      setFacName('');
      setFacEmail('');
      setFacBio('');
      onNotify(id ? 'Fasilitator ditambahkan.' : 'Facilitator added.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const handleDraftWithAi = async () => {
    const topic = artTitle.trim() || 'Mengelola Burnout & Refleksi 7 Dimensi';
    setDraftingAi(true);
    try {
      const res = await generateAdminContentDraft(proxyBaseUrl, {
        kind: 'article',
        topic,
        dimension: artDimension,
        language: lang,
      });
      setArtTitle(res.title);
      setArtSummary(res.summary);
      setArtBody(res.body);
      setArtTakeaway(res.takeaway);
      onNotify(
        id
          ? `Draf konten dibuat (${res.mode === 'ai' ? 'AI' : 'Template Terstruktur'}). Silakan tinjau sebelum terbit.`
          : `Content draft generated (${res.mode}). Review before publishing.`,
        'success'
      );
    } catch {
      setArtSummary(`Ringkasan terstruktur tentang ${topic} untuk penguatan dimensi ${artDimension}.`);
      setArtBody(`## ${topic}\n\n1. Kenali pola saat ini secara jujur.\n2. Pilih satu langkah mikro 10–15 menit yang realistis minggu ini.\n3. Evaluasi dampaknya bersama grup komitmen.`);
      setArtTakeaway(`Praktikkan 1 langkah kecil dari "${topic}" selama 15 menit hari ini.`);
      onNotify(id ? 'Draf template lokal disiapkan untuk ditinjau.' : 'Local editorial draft prepared for review.', 'info');
    } finally {
      setDraftingAi(false);
    }
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUser || !artTitle.trim() || !artBody.trim()) return;
    try {
      const nowTs = Date.now();
      const slug = artTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || `art-${nowTs}`;
      const item: CompanionArticle = {
        id: `art-${nowTs}`,
        slug,
        titleId: artTitle.trim(),
        titleEn: artTitle.trim(),
        category: artCategory,
        dimension: artDimension,
        readMinutes: Math.max(2, Math.round(artBody.trim().split(/\s+/).length / 180)),
        author: cloudUser.displayName?.trim() || 'Tim Level Up',
        summaryId: artSummary.trim() || artBody.trim().slice(0, 140),
        summaryEn: artSummary.trim() || artBody.trim().slice(0, 140),
        bodyId: artBody.trim(),
        bodyEn: artBody.trim(),
        reflectionTakeawayId: artTakeaway.trim() || 'Pilih satu langkah kecil hari ini.',
        reflectionTakeawayEn: artTakeaway.trim() || 'Choose one small step today.',
        status: artStatus,
        source: 'cloud',
        updatedAt: nowTs,
      };
      await saveArticleByAdmin(cloudUser, item);
      setArticles((prev) => [item, ...prev]);
      setArtTitle('');
      setArtSummary('');
      setArtBody('');
      setArtTakeaway('');
      onNotify(id ? 'Artikel disimpan ke CMS!' : 'Article saved to CMS!', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUser || !docTitle.trim() || !docContent.trim()) return;
    try {
      const nowTs = Date.now();
      const item: PlatformDocumentationItem = {
        id: `doc-${nowTs}`,
        slug: docTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) || `doc-${nowTs}`,
        title: docTitle.trim(),
        category: docCategory,
        audience: docAudience,
        summary: docSummary.trim() || docContent.trim().slice(0, 140),
        content: docContent.trim(),
        status: 'published',
        updatedBy: cloudUser.email || cloudUser.uid,
        updatedAt: nowTs,
      };
      await savePlatformDocByAdmin(cloudUser, item);
      setDocs((prev) => [item, ...prev]);
      setDocTitle('');
      setDocSummary('');
      setDocContent('');
      onNotify(id ? 'Dokumentasi platform disimpan.' : 'Platform documentation saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const handleSaveRtt = async () => {
    if (!cloudUser) return;
    try {
      await saveRttIntegrationConfig(cloudUser, rttConfig);
      onNotify(id ? 'Konfigurasi integrasi Level Up Health disimpan.' : 'Level Up Health integration config saved.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const handleCreateAiToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTokenLabel.trim()) return;
    try {
      const res = await createAdminAiToken(proxyBaseUrl, {
        label: newTokenLabel.trim(),
        provider: newTokenProvider,
        role: newTokenRole,
        draftOnly: newTokenDraftOnly,
      });
      setIssuedRawToken(res.token);
      setAiTokens((prev) => [res.record, ...prev]);
      onNotify(id ? 'Token AI Admin berhasil diterbitkan!' : 'Scoped Admin AI token issued!', 'success');
    } catch (err) {
      onNotify(
        id
          ? `Server proxy perlu aktif untuk menerbitkan token AI: ${err instanceof Error ? err.message : String(err)}`
          : `Proxy server required to issue AI tokens: ${err instanceof Error ? err.message : String(err)}`,
        'warning'
      );
    }
  };

  const handleRevokeAiToken = async (tokenId: string) => {
    try {
      await revokeAdminAiToken(proxyBaseUrl, tokenId);
      setAiTokens((prev) => prev.map((t) => (t.id === tokenId ? { ...t, revoked: true } : t)));
      onNotify(id ? 'Token AI dicabut.' : 'AI token revoked.', 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  return (
    <section className="anime-panel overflow-hidden border-2 border-indigo-200">
      <div className="blender-bar px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-indigo-50/70">
        <div className="flex items-center gap-2">
          <Building2 className="size-4 text-indigo-700" />
          <h2 className="font-hud text-sm font-bold text-slate-900">
            {id
              ? 'PENGELOLAAN PLATFORM: LEVEL UP CAREER, LEVEL UP HEALTH, ORGANISASI, FASILITATOR, CMS & AI OPS'
              : 'PLATFORM OPERATIONS: LEVEL UP CAREER, LEVEL UP HEALTH, ORGS, FACILITATORS, CMS & AI OPS'}
          </h2>
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1 rounded border border-indigo-300 bg-white px-2.5 py-1 text-xs font-bold text-indigo-900 hover:bg-indigo-100"
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          {id ? 'Muat Ulang' : 'Refresh'}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        {([
          ['stats', id ? 'Statistik & Roadmap' : 'Stats & Readiness', BarChart3],
          ['registrations', `${id ? 'Pendaftaran & Level Up Health' : 'Registrations & Level Up Health'} (${registrations.length})`, ClipboardCheck],
          ['orgs', `${id ? 'Organisasi & Fasilitator' : 'Orgs & Facilitators'} (${organizations.length}/${facilitators.length})`, UserCog],
          ['content', `${id ? 'Artikel & Dokumentasi' : 'Articles & Docs'} (${articles.length}/${docs.length})`, BookOpen],
          ['ai_ops', id ? 'Integrasi ChatGPT / Claude' : 'ChatGPT / Claude AI Ops', Bot],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-bold ${
              tab === key
                ? 'bg-slate-900 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        ))}
      </div>

      <div className="p-4">
        {tab === 'stats' && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: id ? 'Total Peserta' : 'Total Users', value: stats.totalUsers, tone: 'bg-sky-50 border-sky-200 text-sky-950' },
                { label: id ? 'Organisasi Aktif' : 'Active Organizations', value: stats.activeOrganizations, tone: 'bg-indigo-50 border-indigo-200 text-indigo-950' },
                { label: id ? 'Fasilitator Aktif' : 'Active Facilitators', value: stats.activeFacilitators, tone: 'bg-emerald-50 border-emerald-200 text-emerald-950' },
                { label: id ? 'Artikel & Dokumentasi' : 'Published Articles / Docs', value: `${stats.publishedArticles} / ${stats.publishedDocs}`, tone: 'bg-slate-50 border-slate-200 text-slate-900' },
                { label: 'Level Up Career Reg.', value: stats.thriveAtWorkRegistrations, tone: 'bg-amber-50 border-amber-200 text-amber-950' },
                { label: 'Level Up Health Reg.', value: stats.rideToThriveRegistrations, tone: 'bg-teal-50 border-teal-200 text-teal-950' },
                { label: id ? 'Pendaftaran Menunggu' : 'Pending Review', value: stats.pendingRegistrations, tone: 'bg-rose-50 border-rose-200 text-rose-950' },
                { label: id ? 'Refleksi Mendalam 7D' : 'Deep 7D Modules', value: `${stats.deepDimensionsReady}/${stats.deepDimensionsTotal}`, tone: 'bg-emerald-50 border-emerald-200 text-emerald-950' },
              ].map((card) => (
                <div key={card.label} className={`rounded-lg border p-3 ${card.tone}`}>
                  <p className="font-mono text-[10px] font-bold uppercase opacity-80">{card.label}</p>
                  <p className="mt-1 font-hud text-2xl font-bold">{card.value}</p>
                </div>
              ))}
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950 space-y-1">
              <p className="font-bold">
                {id ? 'Status Kesiapan Target 2027' : '2027 Launch Readiness Tracker'}
              </p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>{id ? 'Refleksi mendalam 7 dimensi: 7/7 modul aktif (Fisik & Spiritual sebagai Core + 5 dimensi lengkap siap Jan 2027).' : 'Deep 7-dimension reflections: 7/7 active (Physical & Spiritual Core + 5 full dimensions ready for Jan 2027).'}</li>
                <li>{id ? `Integrasi Level Up Health: siap sinkronisasi pendaftaran, latihan fisik, & webhook (Target: ${rttConfig.launchTargetDate}).` : `Level Up Health integration: ready for registration, workout sync & webhooks (Target: ${rttConfig.launchTargetDate}).`}</li>
                <li>{id ? 'Jalur AI Admin (ChatGPT OpenAPI + Claude MCP): siap dipakai tim berdasarkan role dengan audit log & mode draft-only.' : 'Admin AI Ops (ChatGPT OpenAPI + Claude MCP): ready for role-scoped team use with audit logs & draft-only guard.'}</li>
              </ul>
            </div>
          </div>
        )}

        {tab === 'registrations' && (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <h3 className="text-xs font-bold text-slate-900">
                {id ? 'Daftar Pendaftaran Level Up Career & Level Up Health' : 'Level Up Career & Level Up Health Registrations'}
              </h3>
              {registrations.length === 0 ? (
                <p className="rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  {id ? 'Belum ada pendaftaran masuk di Firestore.' : 'No registrations submitted yet.'}
                </p>
              ) : (
                registrations.map((reg) => (
                  <div key={reg.id} className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-900 mr-1.5">
                          {reg.program === 'ride_to_thrive' ? 'Level Up Health' : 'LEVEL UP CAREER'}
                        </span>
                        <strong className="text-slate-900">{reg.applicantName}</strong> ({reg.applicantEmail})
                      </div>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                        {reg.status}
                      </span>
                    </div>
                    <p className="text-slate-600">
                      {reg.organizationName} · {reg.roleTitle}
                      {reg.teamSize ? ` · ${reg.teamSize} org` : ''}
                      {reg.rttTargetKm ? ` · Target ${reg.rttTargetKm} km` : ''}
                    </p>
                    {reg.notes && <p className="text-slate-700">{reg.notes}</p>}
                    {canOperate && cloudUser && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(['approved', 'waitlisted', 'completed'] as const).map((nextStatus) => (
                          <button
                            key={nextStatus}
                            type="button"
                            onClick={async () => {
                              try {
                                await updateRegistrationStatusByAdmin(cloudUser, reg.id, nextStatus);
                                setRegistrations((prev) =>
                                  prev.map((item) => (item.id === reg.id ? { ...item, status: nextStatus } : item))
                                );
                                onNotify(`Status → ${nextStatus}`, 'success');
                              } catch (err) {
                                onNotify(err instanceof Error ? err.message : String(err), 'error');
                              }
                            }}
                            className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-[11px] font-bold hover:bg-slate-200"
                          >
                            {nextStatus}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 lg:col-span-5">
              <div className="flex items-center gap-2">
                <Bike className="size-4 text-emerald-700" />
                <h3 className="text-xs font-bold text-emerald-950">
                  {id ? 'Konfigurasi Integrasi Level Up Health' : 'Level Up Health Integration Config'}
                </h3>
              </div>
              <label className="block space-y-1 text-xs font-semibold">
                {id ? 'Target tanggal peluncuran Level Up Health' : 'Level Up Health launch target date'}
                <input
                  type="date"
                  value={rttConfig.launchTargetDate}
                  onChange={(e) => setRttConfig((prev) => ({ ...prev, launchTargetDate: e.target.value }))}
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                {id ? 'Target jarak tantangan default (km)' : 'Default challenge distance (km)'}
                <input
                  type="number"
                  min="5"
                  value={rttConfig.challengeGoalKm}
                  onChange={(e) => setRttConfig((prev) => ({ ...prev, challengeGoalKm: Number(e.target.value) || 100 }))}
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </label>
              <label className="block space-y-1 text-xs font-semibold">
                {id ? 'Pengumuman status Level Up Health untuk peserta' : 'Participant Level Up Health announcement'}
                <textarea
                  rows={3}
                  value={rttConfig.announcement}
                  onChange={(e) => setRttConfig((prev) => ({ ...prev, announcement: e.target.value }))}
                  className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={rttConfig.syncWorkoutsToRtt}
                  onChange={(e) => setRttConfig((prev) => ({ ...prev, syncWorkoutsToRtt: e.target.checked }))}
                />
                {id ? 'Sinkronkan latihan fisik Gym ke progres Level Up Health' : 'Sync Gym workouts to Level Up Health progress'}
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={rttConfig.syncCommitmentsToRtt}
                  onChange={(e) => setRttConfig((prev) => ({ ...prev, syncCommitmentsToRtt: e.target.checked }))}
                />
                {id ? 'Sinkronkan komitmen fisik & smartwatch ke Level Up Health' : 'Sync physical commitments & smartwatch to Level Up Health'}
              </label>
              <p className="font-mono text-[10px] text-emerald-900 break-all">
                Webhook: POST /v1/admin-ai/rtt/webhook
              </p>
              {canConfigure && (
                <button
                  type="button"
                  onClick={() => void handleSaveRtt()}
                  className="flex items-center gap-1.5 rounded bg-emerald-800 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-900"
                >
                  <Save className="size-3.5" />
                  {id ? 'Simpan Konfigurasi Level Up Health' : 'Save Level Up Health Config'}
                </button>
              )}
            </div>
          </div>
        )}

        {tab === 'orgs' && (
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Organizations */}
            <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-bold text-slate-900">{id ? 'Organisasi Mitra' : 'Partner Organizations'}</h3>
              {canOperate && (
                <form onSubmit={(e) => void handleSaveOrg(e)} className="space-y-2 rounded bg-slate-50 p-3 text-xs">
                  <input required value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder={id ? 'Nama organisasi / perusahaan' : 'Organization name'} className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <div className="grid grid-cols-3 gap-2">
                    <input value={orgSector} onChange={(e) => setOrgSector(e.target.value)} placeholder={id ? 'Sektor' : 'Sector'} className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                    <select value={orgProgram} onChange={(e) => setOrgProgram(e.target.value as ProgramSlug)} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                      <option value="thrive_at_work">Level Up Career</option>
                      <option value="ride_to_thrive">Level Up Health</option>
                    </select>
                    <input type="number" min="1" value={orgQuota} onChange={(e) => setOrgQuota(e.target.value)} placeholder="Kuota" className="rounded border border-slate-300 bg-white px-2 py-1.5" />
                  </div>
                  <input type="email" value={orgEmail} onChange={(e) => setOrgEmail(e.target.value)} placeholder="Email PIC organisasi" className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <button type="submit" className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 font-bold text-white">
                    <Plus className="size-3.5" /> {id ? 'Tambah Organisasi' : 'Add Organization'}
                  </button>
                </form>
              )}
              <div className="space-y-2">
                {organizations.map((org) => (
                  <div key={org.id} className="rounded border border-slate-200 p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <strong>{org.name}</strong>
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] text-indigo-800">{org.program === 'ride_to_thrive' ? 'Level Up Health' : org.program === 'thrive_at_work' ? 'Level Up Career' : org.program}</span>
                    </div>
                    <p className="text-[11px] text-slate-600">{org.sector} · Kuota {org.seatQuota} kursi · {org.contactEmail || '-'}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Facilitators */}
            <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-bold text-slate-900">{id ? 'Direktori Fasilitator' : 'Facilitator Directory'}</h3>
              {canOperate && (
                <form onSubmit={(e) => void handleSaveFacilitator(e)} className="space-y-2 rounded bg-slate-50 p-3 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <input required value={facName} onChange={(e) => setFacName(e.target.value)} placeholder={id ? 'Nama fasilitator' : 'Facilitator name'} className="rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                    <input required type="email" value={facEmail} onChange={(e) => setFacEmail(e.target.value)} placeholder="Email" className="rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input value={facOrgName} onChange={(e) => setFacOrgName(e.target.value)} placeholder={id ? 'Organisasi / tim' : 'Organization'} className="rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                    <select value={facDim} onChange={(e) => setFacDim(e.target.value as DevelopmentDimension)} className="rounded border border-slate-300 bg-white px-2.5 py-1.5">
                      {DEVELOPMENT_DIMENSIONS.map((d) => <option key={d.id} value={d.id}>{id ? d.labelId : d.labelEn}</option>)}
                    </select>
                  </div>
                  <input value={facBio} onChange={(e) => setFacBio(e.target.value)} placeholder={id ? 'Keahlian / catatan singkat' : 'Specialty / short bio'} className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <button type="submit" className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 font-bold text-white">
                    <Plus className="size-3.5" /> {id ? 'Tambah Fasilitator' : 'Add Facilitator'}
                  </button>
                </form>
              )}
              <div className="space-y-2">
                {facilitators.map((fac) => (
                  <div key={fac.id} className="rounded border border-slate-200 p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <strong>{fac.name}</strong>
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] text-emerald-900">{fac.status}</span>
                    </div>
                    <p className="text-[11px] text-slate-600">{fac.email} · {fac.organizationName} · {fac.specialties.join(', ')}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'content' && (
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Articles CMS + In-App AI Draft Assistant */}
            <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-900">{id ? 'CMS Artikel & Bacaan Pendamping' : 'Companion Articles CMS'}</h3>
                {canOperate && (
                  <button
                    type="button"
                    disabled={draftingAi}
                    onClick={() => void handleDraftWithAi()}
                    className="inline-flex items-center gap-1 rounded border border-indigo-300 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-900 hover:bg-indigo-100"
                  >
                    <Sparkles className="size-3.5" />
                    {draftingAi ? (id ? 'Menyusun draf…' : 'Drafting…') : (id ? 'Bantu Draf dengan AI' : 'AI Draft Assistant')}
                  </button>
                )}
              </div>
              {canOperate && (
                <form onSubmit={(e) => void handleSaveArticle(e)} className="space-y-2 rounded bg-slate-50 p-3 text-xs">
                  <input required value={artTitle} onChange={(e) => setArtTitle(e.target.value)} placeholder={id ? 'Judul artikel (isi lalu klik Bantu Draf dengan AI bila perlu)' : 'Article title'} className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <div className="grid grid-cols-3 gap-2">
                    <select value={artCategory} onChange={(e) => setArtCategory(e.target.value as CompanionArticle['category'])} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                      <option value="7_dimensions">7 Dimensi</option>
                      <option value="burnout">Burnout</option>
                      <option value="anger">Anger</option>
                      <option value="marriage">Suami Istri</option>
                      <option value="physical">Fisik</option>
                      <option value="spiritual">Spiritual</option>
                      <option value="thrive_at_work">Level Up Career</option>
                      <option value="ride_to_thrive">Level Up Health</option>
                    </select>
                    <select value={artDimension} onChange={(e) => setArtDimension(e.target.value as DevelopmentDimension)} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                      {DEVELOPMENT_DIMENSIONS.map((d) => <option key={d.id} value={d.id}>{d.id}</option>)}
                    </select>
                    <select value={artStatus} onChange={(e) => setArtStatus(e.target.value as 'draft' | 'published')} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                  <input value={artSummary} onChange={(e) => setArtSummary(e.target.value)} placeholder={id ? 'Ringkasan singkat' : 'Summary'} className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <textarea required rows={4} value={artBody} onChange={(e) => setArtBody(e.target.value)} placeholder={id ? 'Isi bacaan pendamping…' : 'Article body…'} className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <input value={artTakeaway} onChange={(e) => setArtTakeaway(e.target.value)} placeholder={id ? 'Langkah praktik / refleksi penutup' : 'Actionable reflection takeaway'} className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <button type="submit" className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 font-bold text-white">
                    <Save className="size-3.5" /> {id ? 'Simpan Artikel' : 'Save Article'}
                  </button>
                </form>
              )}
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {articles.map((art) => (
                  <div key={art.id} className="flex items-center justify-between gap-2 rounded border border-slate-200 p-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold truncate">{art.titleId}</p>
                      <p className="font-mono text-[10px] text-slate-500">{art.category} · {art.status} · {art.source}</p>
                    </div>
                    {canConfigure && art.source === 'cloud' && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteArticleByAdmin(art.id);
                            setArticles((prev) => prev.filter((item) => item.id !== art.id));
                          } catch (err) {
                            onNotify(err instanceof Error ? err.message : String(err), 'error');
                          }
                        }}
                        className="rounded p-1 text-slate-400 hover:text-rose-700"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Platform Documentation CMS */}
            <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <FileText className="size-3.5 text-sky-700" />
                {id ? 'Dokumentasi Platform & Panduan Fasilitator' : 'Platform Documentation & Guides'}
              </h3>
              {canOperate && (
                <form onSubmit={(e) => void handleSaveDoc(e)} className="space-y-2 rounded bg-slate-50 p-3 text-xs">
                  <input required value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder={id ? 'Judul dokumentasi' : 'Documentation title'} className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={docCategory} onChange={(e) => setDocCategory(e.target.value as PlatformDocumentationItem['category'])} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                      <option value="thrive_at_work">Level Up Career</option>
                      <option value="ride_to_thrive">Level Up Health</option>
                      <option value="facilitator_guide">Facilitator Guide</option>
                      <option value="ai_ops">AI Ops</option>
                      <option value="wearable">Smartwatch</option>
                      <option value="onboarding">Onboarding</option>
                    </select>
                    <select value={docAudience} onChange={(e) => setDocAudience(e.target.value as PlatformDocumentationItem['audience'])} className="rounded border border-slate-300 bg-white px-2 py-1.5">
                      <option value="public">Public</option>
                      <option value="facilitator">Facilitator</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <input value={docSummary} onChange={(e) => setDocSummary(e.target.value)} placeholder={id ? 'Ringkasan' : 'Summary'} className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <textarea required rows={4} value={docContent} onChange={(e) => setDocContent(e.target.value)} placeholder={id ? 'Isi panduan / SOP…' : 'Guide / SOP content…'} className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <button type="submit" className="inline-flex items-center gap-1 rounded bg-slate-900 px-3 py-1.5 font-bold text-white">
                    <Save className="size-3.5" /> {id ? 'Simpan Dokumentasi' : 'Save Documentation'}
                  </button>
                </form>
              )}
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {docs.map((item) => (
                  <div key={item.id} className="rounded border border-slate-200 p-2 text-xs">
                    <p className="font-bold">{item.title}</p>
                    <p className="font-mono text-[10px] text-slate-500">{item.category} · {item.audience} · {item.status}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'ai_ops' && (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-3 text-xs space-y-1.5">
                <p className="font-bold text-sky-950">ChatGPT Custom GPT Actions (OpenAPI 3.1)</p>
                <p className="text-sky-900">
                  {id
                    ? 'Impor URL skema OpenAPI ini di ChatGPT → Configure → Actions, lalu masukkan Bearer Token sesuai role tim.'
                    : 'Import this OpenAPI URL in ChatGPT Actions with a role-scoped Bearer token.'}
                </p>
                <div className="flex items-center gap-1.5">
                  <code className="flex-1 truncate rounded bg-white px-2 py-1 font-mono text-[10px]">{openApiUrl || '/v1/admin-ai/openapi.json'}</code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(openApiUrl || '/v1/admin-ai/openapi.json');
                      onNotify(id ? 'URL OpenAPI disalin!' : 'OpenAPI URL copied!', 'success');
                    }}
                    className="rounded border border-sky-300 bg-white p-1"
                  >
                    <Copy className="size-3.5" />
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-3 text-xs space-y-1.5">
                <p className="font-bold text-indigo-950">Claude / MCP JSON-RPC 2.0 Endpoint</p>
                <p className="text-indigo-900">
                  {id
                    ? 'Sambungkan Claude atau klien MCP ke endpoint ini. Daftar tools otomatis dibatasi sesuai role token.'
                    : 'Connect Claude or any MCP client to this endpoint. Available tools are automatically scoped by token role.'}
                </p>
                <div className="flex items-center gap-1.5">
                  <code className="flex-1 truncate rounded bg-white px-2 py-1 font-mono text-[10px]">{mcpEndpoint || '/v1/admin-ai/mcp'}</code>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(mcpEndpoint || '/v1/admin-ai/mcp');
                      onNotify(id ? 'URL MCP disalin!' : 'MCP URL copied!', 'success');
                    }}
                    className="rounded border border-indigo-300 bg-white p-1"
                  >
                    <Copy className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {canConfigure && (
              <form onSubmit={(e) => void handleCreateAiToken(e)} className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3 text-xs">
                <p className="font-bold text-slate-900 flex items-center gap-1.5">
                  <KeyRound className="size-4 text-indigo-700" />
                  {id ? 'Terbitkan Token Akses AI Tim (Berbasis Role)' : 'Issue Role-Scoped Team AI Token'}
                </p>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input required value={newTokenLabel} onChange={(e) => setNewTokenLabel(e.target.value)} placeholder="Label (mis. Tim Editor Claude)" className="rounded border border-slate-300 bg-white px-2.5 py-1.5" />
                  <select value={newTokenProvider} onChange={(e) => setNewTokenProvider(e.target.value as 'chatgpt' | 'claude' | 'custom_mcp')} className="rounded border border-slate-300 bg-white px-2.5 py-1.5">
                    <option value="chatgpt">ChatGPT Actions</option>
                    <option value="claude">Claude MCP</option>
                    <option value="custom_mcp">Custom MCP Client</option>
                  </select>
                  <select value={newTokenRole} onChange={(e) => setNewTokenRole(e.target.value as AdminAiScopeRole)} className="rounded border border-slate-300 bg-white px-2.5 py-1.5">
                    <option value="content_editor">content_editor (Artikel & Docs)</option>
                    <option value="operator">operator (Registrasi, Org, Fasilitator)</option>
                    <option value="facilitator">facilitator (Baca Program & Org)</option>
                    <option value="auditor">auditor (Read-only Statistik)</option>
                    <option value="admin">admin (Penuh)</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 font-semibold text-slate-800">
                  <input type="checkbox" checked={newTokenDraftOnly} onChange={(e) => setNewTokenDraftOnly(e.target.checked)} />
                  {id ? 'Mode Draft-Only (Direkomendasikan: AI hanya bisa simpan draf, publikasi tetap ditinjau admin)' : 'Draft-Only Mode (Recommended: AI saves drafts only; admins approve publishing)'}
                </label>
                <button type="submit" className="rounded bg-slate-900 px-3 py-2 font-bold text-white hover:bg-slate-800">
                  {id ? 'Buat Token AI Scoped' : 'Issue Scoped AI Token'}
                </button>

                {issuedRawToken && (
                  <div className="rounded border border-emerald-300 bg-emerald-50 p-3 space-y-1">
                    <p className="font-bold text-emerald-950">
                      {id ? 'Token baru (salin sekarang — hanya ditampilkan sekali):' : 'New token (copy now — displayed once):'}
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 truncate rounded bg-white px-2 py-1 font-mono text-[11px]">{issuedRawToken}</code>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(issuedRawToken);
                          onNotify(id ? 'Token disalin!' : 'Token copied!', 'success');
                        }}
                        className="rounded border border-emerald-400 bg-white px-2 py-1 font-bold"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                )}
              </form>
            )}

            <div className="space-y-2">
              <h3 className="font-mono text-[11px] font-bold text-slate-600">
                {id ? 'TOKEN AI TERDAFTAR' : 'ISSUED AI TOKENS'}
              </h3>
              {aiTokens.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {id ? 'Belum ada token AI eksternal yang diterbitkan.' : 'No external AI tokens issued yet.'}
                </p>
              ) : (
                aiTokens.map((tok) => (
                  <div key={tok.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-white p-2.5 text-xs">
                    <div>
                      <strong>{tok.label}</strong> · <span className="font-mono text-[11px]">{tok.provider}</span> · <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-900">{tok.role}</span>
                      {tok.draftOnly && <span className="ml-1 rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] text-amber-900">draft-only</span>}
                      <p className="font-mono text-[10px] text-slate-500">{tok.tokenPrefix} · {tok.revoked ? 'REVOKED' : 'ACTIVE'}</p>
                    </div>
                    {canConfigure && !tok.revoked && (
                      <button
                        type="button"
                        onClick={() => void handleRevokeAiToken(tok.id)}
                        className="rounded border border-rose-300 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-800 hover:bg-rose-100"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

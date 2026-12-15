import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { initializeApp, deleteApp } from 'firebase/app';
import { applyActionCode, connectAuthEmulator, createUserWithEmailAndPassword, getAuth, sendEmailVerification, signInWithEmailAndPassword } from 'firebase/auth';
import { assertFails, initializeTestEnvironment } from '@firebase/rules-unit-testing';

const projectId = process.env.GCLOUD_PROJECT || 'demo-levelup-uat';
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
if (!projectId.startsWith('demo-') || !authHost || !firestoreHost) {
  throw new Error('This UAT requires a demo project with Firebase Auth and Firestore emulators.');
}

const output = process.env.LEVEL_UP_UAT_DIR || '/tmp/level-up-uat';
const url = 'http://127.0.0.1:4183';
const email = 'player-uat@example.test';
const adminEmail = 'admin-uat@example.test';
const auditorEmail = 'auditor-uat@example.test';
const password = 'synthetic-uat-passphrase';
const today = '2026-12-04';
const morning = new Date(`${today}T10:00:00+07:00`);
const afternoon = new Date(`${today}T14:00:00+07:00`);
const evening = new Date(`${today}T19:00:00+07:00`);
const tomorrow = new Date('2026-12-05T10:00:00+07:00');
const goal = 'Uji portofolio desain untuk komunitas';
const meeting = 'Review Sprint Komunitas UAT';
const manual = 'Sudah rangkum keputusan bersama tim UAT';
const planned = 'Siapkan proposal minggu depan UAT';
const evidenceTitle = 'Bukti Prototipe UAT';
const evidenceSummary = 'Saya meminta dua peserta uji mencoba satu prototipe. Keduanya menemukan bagian yang perlu dipersingkat.';
const reviewFeedback = 'Bukti jelas. Pertahankan hasil dan jadikan masukan untuk iterasi berikutnya.';
const plannedFitness = 'Push-up 3×8';
const plannedCareer = 'Review sprint 1 jam 30 menit';
const plannedStudy = 'Belajar desain portofolio 15 menit';
const recurring = 'Baca ulang catatan tim UAT';
const skillName = 'Wawancara pelanggan UAT';
const academyQuest = 'Isi Social Problem Canvas dari 1 pengamatan lapangan nyata';

const results = [];
const completedVideos = new Set();
const contexts = new Map();
let browser;
let rules;
let fixtureApp;
let fixtureAuth;
let server;
let lastPage;
const jsErrors = [];

function report(label) {
  console.log('PASS', label);
  results.push(label);
}

async function until(check, message) {
  for (let attempt = 0; attempt < 52; attempt++) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(message);
}

async function readFromEmulator(read) {
  let result;
  await rules.withSecurityRulesDisabled(async (context) => { result = await read(context.firestore()); });
  return result;
}

const document = (path) => readFromEmulator(async (db) => (await db.doc(path).get()).data());
const entries = (path) => readFromEmulator(async (db) =>
  (await db.collection(path).get()).docs.map((item) => ({ id: item.id, ...item.data() })),
);

async function verifyTestAccount(userEmail) {
  const { user } = await createUserWithEmailAndPassword(fixtureAuth, userEmail, password);
  await sendEmailVerification(user);
  const response = await fetch(`http://${authHost}/emulator/v1/projects/${projectId}/oobCodes`);
  if (!response.ok) throw new Error('Auth emulator email codes are unavailable.');
  const { oobCodes } = await response.json();
  const code = oobCodes.find((item) => item.email === userEmail)?.oobCode;
  assert.ok(code, 'The emulator did not issue verification.');
  await applyActionCode(fixtureAuth, code);
  return user.uid;
}

function button(page, name) {
  return page.getByRole('button', { name, exact: typeof name === 'string' });
}

function navigation(page, label) {
  return page.getByRole('navigation', { name: 'Navigasi utama' })
    .getByRole('link', { name: new RegExp(`^${label}(?: ·|$)`) });
}

async function section(page, label, pause = 900) {
  lastPage = page;
  await page.evaluate((copy) => {
    let banner = document.getElementById('playwright-uat-caption');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'playwright-uat-caption';
      banner.setAttribute('aria-hidden', 'true');
      Object.assign(banner.style, {
        background: '#102820', color: 'white', font: 'bold 12px system-ui',
        position: 'fixed', top: '5px', left: '50%', transform: 'translateX(-50%)',
        padding: '7px 12px', borderRadius: '12px', maxWidth: '82%', width: 'max-content',
        zIndex: 10000, pointerEvents: 'none', boxShadow: '0 1px 5px #0004',
      });
      document.body.append(banner);
    }
    banner.textContent = 'UAT · ' + copy;
  }, label);
  if (pause) await page.waitForTimeout(pause);
}

async function newPage(videoName, { mobile = false, date = morning, record = true } = {}) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1366, height: 890 };
  const context = await browser.newContext({
    viewport, isMobile: mobile, hasTouch: mobile, timezoneId: 'Asia/Jakarta',
    reducedMotion: 'reduce', serviceWorkers: 'block',
    ...(record ? { recordVideo: { dir: join(output, 'raw'), size: viewport } } : {}),
  });
  await context.route(`${url}/api/health`, (route) => route.fulfill({ json: {
    ok: true, proxyMode: 'uat-fixture', sharedAiConfigured: true, enabled: true, model: 'uat-fixture', dailyLimit: 1000,
  } }));
  const page = await context.newPage();
  contexts.set(context, { page, videoName });
  lastPage = page;
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => jsErrors.push(error.message));
  await page.clock.setFixedTime(date);
  return { context, page };
}

async function finishVideo(context) {
  const entry = contexts.get(context);
  if (!entry) return;
  const video = entry.page.video();
  await context.close();
  contexts.delete(context);
  if (video) {
    await video.saveAs(join(output, entry.videoName + '.webm'));
    await video.delete();
    completedVideos.add(entry.videoName + '.webm');
  }
}

async function signIn(page, account, path = '/gym') {
  await page.goto(url + path);
  await page.getByLabel('Email', { exact: true }).fill(account);
  await page.getByLabel('Kata sandi', { exact: true }).fill(password);
  await button(page, 'MASUK DENGAN EMAIL').click();
}

async function assertFits(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Horizontal overflow');
}

const questRow = (page, title) => page.getByText(title, { exact: true }).filter({visible:true})
  .locator('xpath=ancestor::div[button[@title]][1]').first();

async function logQuest(page, title, duration) {
  const row = questRow(page, title);
  await row.getByTitle('Verifikasi & selesaikan tugas').click();
  const modal = page.getByRole('dialog');
  if (duration) await modal.getByLabel('Durasi aktual (menit)').fill(String(duration));
  await button(modal, 'Simpan progres').click();
  await row.getByTitle('Sudah selesai hari ini').waitFor();
}

async function goTasks(page) {
  await navigation(page, 'Hari Ini').click();
  await button(page, 'Tugas').click();
}

async function saveSummary(page) {
  await button(page, 'Refleksi hari ini').click();
  await button(page.getByRole('dialog'), 'Simpan perjalanan hari ini').click();
  await page.getByText(/Rekap hari ini tersimpan/).first().waitFor();
}

try {
  await mkdir(output, { recursive: true });
  rules = await initializeTestEnvironment({ projectId });
  fixtureApp = initializeApp({ projectId, authDomain: 'localhost', apiKey: 'demo-uat-key' });
  fixtureAuth = getAuth(fixtureApp);
  connectAuthEmulator(fixtureAuth, 'http://' + authHost, { disableWarnings: true });

  const adminUid = await verifyTestAccount(adminEmail);
  const auditorUid = await verifyTestAccount(auditorEmail);
  await rules.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    const batch = db.batch();
    batch.set(db.doc(`adminEmails/${adminEmail}`), { email: adminEmail, role: 'admin', grantedBy: adminUid, createdAt: new Date() });
    batch.set(db.doc('appConfig/featureFlags'), {
      awakeningV2: false, pathways: false, academy: true, businessStudio: true, agnesV2: true,
      serverWallet: false, myValueRedemption: false, ecosystemSync: false, cohortAllowlist: [],
    });
    batch.set(db.doc('appConfig/aiPublic'), {
      enabled: true, providerName: 'Agnes test', model: 'uat-fixture', dailyLimit: 1000,
      proxyConfigured: true, maintenanceNotice: '',
    });
    await batch.commit();
  });

  const env = {
    ...process.env,
    VITE_FIREBASE_API_KEY: 'demo-uat-key',
    VITE_FIREBASE_PROJECT_ID: projectId,
    VITE_FIREBASE_APP_ID: '1:12345:web:uat',
    VITE_FIREBASE_AUTH_DOMAIN: 'localhost',
    VITE_LOCAL_AUTH_EMULATOR: authHost,
    VITE_LOCAL_FIRESTORE_EMULATOR: firestoreHost,
    VITE_ADMIN_EMAIL: adminEmail,
    VITE_AI_PROXY_URL: url,
    VITE_AI_API_KEY: '',
    VITE_GOOGLE_OAUTH_CLIENT_ID: '',
    VITE_CALENDAR_OAUTH_ENABLED: 'false',
  };
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4183', '--strictPort'], { env, stdio: 'inherit' });
  await until(() => fetch(url).then((response) => response.ok).catch(() => false), 'Local UAT app did not start');

  browser = await chromium.launch({ executablePath: process.env.GYM_BROWSER_PATH || undefined, slowMo: 75 });
  const desktop = await newPage('01-pemain-desktop');
  const { page } = desktop;
  const aiRequests = [];
  let aiUnavailable = false;
  await desktop.context.route('**/api/ai/chat', async (route) => {
    const body = route.request().postDataJSON();
    aiRequests.push(body);
    if (aiUnavailable) return route.fulfill({ status: 503, json: { error: 'UAT mock unavailable' } });
    const steps = body.breakdown.tasks.map(({ id }) => ({ id, actions: [
      'Tulis satu hasil yang ingin diuji',
      'Minta masukan dari peserta uji',
      'Ringkas satu perbaikan berikutnya',
    ] }));
    await route.fulfill({ json: { model: 'uat-fixture', content: JSON.stringify({ steps }) } });
  });

  await page.goto(url);
  await page.getByRole('heading', { level: 1, name: 'Become who you want to be.' }).waitFor();
  await page.getByText('Level Up Coach', { exact: true }).first().waitFor();
  assert.equal(await page.getByText(/Agnes AI/i).filter({ visible: true }).count(), 0);
  await section(page, '1. Beranda, pendaftaran, dan profil pemain');
  await page.getByLabel('Membaca selama 15 menit').check();
  await button(page, 'Progresku').click();
  await page.getByText('1 dari 4 contoh aktivitas dicatat').waitFor();
  await page.getByRole('main').getByRole('button', { name: 'Mulai Perjalananku', exact: true }).first().click();
  await page.getByLabel('Nama Panggilan').fill('Pemain UAT');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(password);
  await page.getByLabel('Ulangi kata sandi', { exact: true }).fill(password);
  await button(page, 'Buat akun').click();
  await page.getByPlaceholder('Contoh: Raka / Sinta').fill('Pemain UAT');
  await page.getByLabel('3. Apa yang ingin kamu wujudkan?').fill(goal);
  await button(page, 'Mulai Perjalananku').click();
  const checkIn = page.getByRole('dialog');
  await checkIn.getByLabel('Berapa jam kamu tidur semalam?').waitFor();

  const loginFixture = await signInWithEmailAndPassword(fixtureAuth, email, password);
  const uid = loginFixture.user.uid;
  const profilePath = `users/${uid}/profile/main`;
  const journalPath = `users/${uid}/journal`;
  const logPath = `users/${uid}/dailyLogs/${today}`;
  await until(async () => (await document(profilePath))?.goal === goal, 'Profile did not reach Firestore');
  assert.deepEqual((await document(profilePath)).shadows, []);
  report('Registrasi UI menghasilkan profil akun yang tersimpan di Firestore dan koleksi skill baru kosong.');

  await section(page, '2. Check-in membuat rencana, target waktu, dan set');
  await checkIn.getByLabel('Berapa jam kamu tidur semalam?').fill('7.5');
  await checkIn.getByLabel('Bagaimana mood kamu hari ini?').selectOption('hopeful');
  await checkIn.getByLabel('Target & rencana hari ini').fill(`${plannedFitness}\n${plannedCareer}\n${plannedStudy}`);
  await button(checkIn, 'Simpan catatan').click();
  await until(async () => (await document(profilePath))?.quests.length >= 3, 'Check-in plan did not persist');
  const savedPlan = (await document(profilePath)).quests;
  assert.deepEqual(savedPlan.find((quest) => quest.title === plannedFitness).workout, { sets: 3, reps: 8 });
  assert.equal(savedPlan.find((quest) => quest.title === plannedCareer).defaultQty, 90);
  assert.equal((await document(`${journalPath}/${today}-morning`)).mood, 'hopeful');
  report('Rencana dari jurnal menyimpan 3×8, 90 menit, dan mood ke akun.');

  await goTasks(page);
  await section(page, '3. Agenda akun memberi persiapan kerja dan bahan doa');
  const ics = ['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT','UID:uat-sprint@fixture.test','DTSTAMP:20261204T010000Z','DTSTART:20261204T090000Z','DTEND:20261204T100000Z',`SUMMARY:${meeting}`,'END:VEVENT','END:VCALENDAR'].join('\r\n');
  await page.getByLabel('Impor agenda .ics').setInputFiles({ name: 'agenda-uat.ics', mimeType: 'text/calendar', buffer: Buffer.from(ics) });
  await page.getByText(meeting, { exact: true }).waitFor();
  await button(page, 'Jadikan tugas persiapan').click();
  await button(page, 'Jadikan tugas persiapan').click();
  await until(async () => (await document(profilePath))?.quests.some((item) => item.title === `Siapkan bahan dan keputusan untuk ${meeting}`), 'Agenda task did not persist');
  assert.equal((await document(profilePath)).quests.filter((item) => item.title === `Siapkan bahan dan keputusan untuk ${meeting}`).length, 1);
  assert.equal((await document(`users/${uid}/calendar/latest`)).source, 'ics');
  await navigation(page, 'Hari Ini').click();
  await page.getByText(/Sertai aku dalam agenda/).filter({ hasText: meeting }).waitFor();
  report('Agenda .ics tersimpan, dipakai dalam refleksi, dan rekomendasi yang sama hanya membuat satu tugas.');

  await navigation(page, 'Impian').click();
  await section(page, '4. Peta Impian bekerja dengan pemecahan langkah dan fallback');
  const conversation=page.locator('.dream-conversation');
  for (const reply of ['Draf portofolio','Komunitas desain','Sabtu','Satu draf selesai']) {
    await conversation.getByRole('textbox').fill(reply);
    await button(conversation,'Lanjut').click();
  }
  await button(conversation,'Susun langkahku').click();
  const micro = page.getByText('Tulis satu hasil yang ingin diuji', { exact: false }).first();
  await page.getByText('Lihat langkah kecil', { exact: true }).first().click();
  await micro.waitFor();
  assert.ok(aiRequests.length > 0);
  for (const sent of aiRequests) {
    assert.deepEqual(Object.keys(sent).sort(), ['breakdown', 'feature']);
    assert.deepEqual(Object.keys(sent.breakdown).sort(), ['goal', 'language', 'tasks']);
    assert.ok(sent.breakdown.tasks.every((task) => Object.keys(task).sort().join() === 'id,title'));
    assert.equal(JSON.stringify(sent).includes(meeting), false);
  }
  aiUnavailable = true;
  await button(page, 'Rinci langkah dengan Level Up Coach').click();
  await page.getByText(/Level Up Coach belum tersedia/).waitFor();
  await micro.waitFor();
  report('Peta Impian memakai respons mock, membatasi payload tujuan dan judul, serta mempertahankan langkah saat proxy gagal.');

  await goTasks(page);
  await button(page, 'Tambah aktivitas').click();
  await page.getByRole('dialog').getByPlaceholder(/Belajar TypeScript/).fill(recurring);
  await button(page.getByRole('dialog'), 'Simpan aktivitas').click();
  await section(page, '5. Selesaikan aktivitas dan simpan rekap berulang');
  await logQuest(page, recurring, 20);
  await until(async () => (await entries(journalPath)).some((entry) => entry.title === recurring && entry.minutes === 20), 'Completion was not recorded in journal');
  await saveSummary(page);
  const firstLog = await document(logPath);
  const firstScore = await document(profilePath);
  assert.equal(firstLog.expEarned, 15);
  assert.equal(firstLog.workMinutes, 20);
  await saveSummary(page);
  assert.equal((await document(logPath)).goldEarned, firstLog.goldEarned);
  assert.equal((await document(logPath)).expEarned, 15);
  assert.equal((await document(logPath)).workMinutes, 20);
  assert.equal((await document(profilePath)).gold, firstScore.gold);
  await questRow(page, recurring).getByTitle('Sudah selesai hari ini').waitFor();
  assert.equal((await entries(journalPath)).filter((entry) => entry.title === recurring).length, 1);
  assert.equal((await entries(`users/${uid}/coinTransactions`)).filter((entry) => entry.source === 'day_clear').length, 1);
  report('Rekap ulang mempertahankan menit dan status selesai. Bonus rekap dan ledger hanya tercatat sekali.');

  await page.clock.setFixedTime(afternoon);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await checkIn.getByText('Bagaimana harimu sejauh ini?', { exact: false }).waitFor();
  await section(page, '6. Catatan rencana dan pencapaian dipisahkan');
  await checkIn.getByPlaceholder('Tulis satu aktivitas atau target per baris').fill(planned);
  await button(checkIn, 'Simpan catatan').click();
  await until(async () => (await document(`${journalPath}/${today}-day`))?.note === planned, 'Afternoon plan was not saved');
  assert.equal((await document(`${journalPath}/${today}-day`)).noteCompleted, false);
  await navigation(page, 'Hari Ini').click();
  assert.equal(await page.getByText(`Kamu sudah mencatat “${planned}”`, { exact: false }).filter({visible:true}).count(), 0);
  await button(page, 'Check-in').click();
  await checkIn.getByPlaceholder('Tulis satu aktivitas atau target per baris').fill(manual);
  await checkIn.getByLabel('Aktivitas di catatan ini sudah saya kerjakan').check();
  await button(checkIn, 'Simpan catatan').click();
  await until(async () => (await document(`${journalPath}/${today}-day`))?.noteCompleted === true, 'Explicit completion was not saved');
  assert.equal((await document(profilePath)).quests.some((item) => item.title === manual), false);
  report('Rencana tidak dianggap pencapaian. Catatan yang dikonfirmasi selesai tidak ditambahkan kembali ke daftar.');

  await page.clock.setFixedTime(evening);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await checkIn.getByText(/^Selamat malam, Pemain UAT$/i).waitFor();
  await checkIn.getByText(recurring, { exact: true }).waitFor();
  await checkIn.getByText(manual, { exact: true }).waitFor();
  await checkIn.getByLabel('Bagaimana mood kamu hari ini?').selectOption('grateful');
  await checkIn.getByText(/Kamu mencatat rasa syukur hari ini/).waitFor();
  await section(page, '7. Check-in malam merangkum aktivitas dan menanggapi mood');
  await button(checkIn, 'Simpan catatan').click();
  await until(async () => (await document(`${journalPath}/${today}-evening`))?.mood === 'grateful', 'Evening check-in did not reach the account');
  report('Check-in siang dan malam muncul setelah check-in pagi. Check-in malam membaca aktivitas yang tercatat dan mood baru.');

  await navigation(page, 'Tumbuh').click();
  await button(page, 'Tambah keterampilan').click();
  const skillDialog = page.getByRole('dialog');
  await skillDialog.getByPlaceholder(/Public Speaking/).fill(skillName);
  await button(skillDialog, 'SIMPAN KE KOLEKSI SKILL').click();
  const skill = page.locator('details').filter({ has: page.getByText(skillName, { exact: true }) });
  await skill.locator('summary').click();
  await skill.getByText('0 sesi · 0 menit tercatat', { exact: true }).waitFor();
  await navigation(page, 'Lainnya').click();
  await button(page, 'Level Up Coach').click();
  await page.getByText('Level Up Coach · Panduan untuk langkah berikutnya', { exact: true }).waitFor();
  assert.equal(await page.getByText(/Agnes AI/i).filter({ visible: true }).count(), 0);
  await button(page, 'Hadiah & berita').click();
  await page.getByRole('heading', { name: `Buktikan skill ${skillName}` }).waitFor();
  await page.getByText(`Aktivitas terakhir: ${recurring}.`, { exact: false }).waitFor();
  await page.getByRole('heading', { name: 'BERITA PROMO HARIAN' }).waitFor();
  report('Detail skill bisa dibuka. Peluang memakai skill yang dicatat dan aktivitas terbaru.');

  await navigation(page, 'Tumbuh').click();
  await button(page, 'Level Up Academy').click();
  await button(page, 'DAFTAR KURSUS GRATIS').click();
  await section(page, '8. Academy menilai kuis dan membuat satu tugas praktik');
  await button(page, 'Tambahkan ke rencana belajarku').click();
  await button(page, 'Tambahkan ke rencana belajarku').click();
  await until(async () => (await document(profilePath))?.quests.some((quest) => quest.title === academyQuest), 'Academy practice did not reach the plan');
  assert.equal((await document(profilePath)).quests.filter((quest) => quest.title === academyQuest).length, 1);
  await button(page, /Kuis Pemahaman: Validasi Masalah & Wawancara/).click();
  await page.getByRole('radio', { name: /Menurut Anda ide bisnis sosial kami bagus tidak/ }).check();
  await button(page, 'PERIKSA JAWABAN KUIS').click();
  await page.getByText(/Skor 0%.*minimal 70%/).waitFor();
  await page.getByRole('radio', { name: /Ceritakan terakhir kali Anda kesulitan/ }).check();
  await page.getByRole('radio', { name: /output AI berstatus Asumsi/ }).check();
  await button(page, 'PERIKSA JAWABAN KUIS').click();
  await page.getByText(/Lulus Kuis! Skor 100%/).waitFor();
  await page.getByText('33%', { exact: true }).first().waitFor();
  await page.getByRole('radio', { name: /Menurut Anda ide bisnis sosial kami bagus tidak/ }).check();
  await button(page, 'PERIKSA JAWABAN KUIS').click();
  await page.getByText(/Skor 50%.*minimal 70%/).waitFor();
  await page.getByText('33%', { exact: true }).first().waitFor();
  assert.equal(await page.getByText(/Kode penyelesaian latihan lokal/).count(), 0);
  report('Academy menilai kuis dengan batas 70%, mempertahankan progres saat percobaan ulang, dan hanya menambah satu tugas praktik.');

  await button(page, 'Business Studio').click();
  await section(page, '9. Tes kalkulator usaha dan penukaran hadiah pribadi');
  await button(page, '3. Finance & Ops (5)').click();
  await page.getByLabel('Target Margin Kotor (%)').fill('30');
  await page.getByText('Rp 40.000', { exact: true }).first().waitFor();
  await navigation(page, 'Lainnya').click();
  await button(page, 'Tambah hadiah').click();
  const rewardModal = page.getByRole('dialog');
  await rewardModal.getByPlaceholder(/Main Game/).fill('Jeda teh UAT');
  await rewardModal.getByRole('spinbutton').fill('1');
  await button(rewardModal, 'SIMPAN HADIAH').click();
  const beforeRedeeming = (await document(profilePath)).gold;
  const rewardCard = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Jeda teh UAT', exact: true }) });
  await button(rewardCard, 'Tukar hadiah').click();
  await until(async () => (await document(profilePath)).gold === beforeRedeeming - 1, 'Reward cost did not reach the profile');
  await until(async () => (await entries(`users/${uid}/coinTransactions`)).some((entry) => entry.source === 'self_reward' && entry.amount === -1), 'Reward ledger entry missing');
  report('Kalkulator memberi Rp40.000 dari HPP Rp28.000 dan margin 30%. Hadiah pribadi mengurangi saldo dan menulis ledger.');
  await navigation(page, 'Impian').click();
  await section(page, '10. Simpan draf privat dan kirim bukti untuk ditinjau');
  await button(page, /Kirim Bukti|Log Proof/i).first().click();
  const evidenceDialog = page.getByRole('dialog');
  const draftTitle = 'Draf observasi UAT';
  await evidenceDialog.getByLabel(/Ceritakan pencapaianmu/).fill(draftTitle);
  await evidenceDialog.getByLabel(/Ringkasan Fakta/).fill(evidenceSummary);
  await button(evidenceDialog, 'Simpan Draft').click();
  await page.getByText('Draf bukti tersimpan.', { exact: true }).waitFor();
  const draft = (await entries(`users/${uid}/evidence`)).find((item) => item.title === draftTitle);
  assert.ok(draft);
  assert.equal(await document(`submissions/${draft.id}`), undefined);
  const adminDb = rules.authenticatedContext(adminUid, { email: adminEmail, email_verified: true }).firestore();
  await assertFails(adminDb.doc(`users/${uid}/evidence/${draft.id}`).get());
  await assertFails(adminDb.doc(`${journalPath}/${today}-evening`).get());
  await button(page, /Kirim Bukti|Log Proof/i).first().click();
  await evidenceDialog.getByLabel(/Ceritakan pencapaianmu/).fill(evidenceTitle);
  await evidenceDialog.getByLabel(/Ringkasan Fakta/).fill(evidenceSummary);
  await button(evidenceDialog, 'Kirim bukti untuk ditinjau').click();
  await page.getByText('Bukti terkirim dan menunggu tinjauan.', { exact: true }).waitFor();
  const evidenceRows = await entries(`users/${uid}/evidence`);
  const evidence = evidenceRows.find((item) => item.title === evidenceTitle);
  assert.ok(evidence);
  assert.equal((await document(`submissions/${evidence.id}`)).status, 'submitted');
  report('Draf bukti dan jurnal privat tidak dapat dibaca dari peran admin. Draf tidak membuat antrean review.');

  const admin = await newPage('03-admin-rbac-dan-review');
  await admin.page.goto(url + '/admin');
  await admin.page.getByRole('heading', { name: 'Akses admin Level Up' }).waitFor();
  assert.equal(await button(admin.page, 'DAFTAR').count(), 0);
  await section(admin.page, '1. Portal admin dan akses berbasis peran');
  await signIn(admin.page, adminEmail, '/admin');
  await admin.page.getByRole('heading', { name: 'PERAN & IZIN ADMIN' }).waitFor();
  await admin.page.getByLabel('Email untuk akses admin').fill(auditorEmail);
  await admin.page.getByLabel('Pilih peran', { exact: true }).selectOption('auditor');
  await button(admin.page, 'Simpan peran').click();
  await until(async () => (await document(`adminEmails/${auditorEmail}`))?.role === 'auditor', 'Auditor grant did not persist');
  const audit = await newPage('auditor-check', { record: false });
  await signIn(audit.page, auditorEmail, '/admin');
  await audit.page.getByText(/DIREKTORI PESERTA/).first().waitFor();
  assert.equal(await audit.page.getByRole('heading', { name: 'PERAN & IZIN ADMIN' }).count(), 0);
  assert.equal(await button(audit.page, 'Setujui').count(), 0);
  const auditorDb = rules.authenticatedContext(auditorUid, { email: auditorEmail, email_verified: true }).firestore();
  await assertFails(auditorDb.doc(`submissions/${evidence.id}`).update({ status: 'graded' }));
  await finishVideo(audit.context);
  report('Admin dapat memberi peran auditor. Auditor dapat membuka direktori dengan kontrol admin dan review tersembunyi.');

  await section(admin.page, '2. Bukti pemain masuk antrean dan mendapat umpan balik');
  const reviewRow = admin.page.getByText(evidenceTitle, { exact: true })
    .locator('xpath=ancestor::div[.//input[@aria-label="Rubric score"]][1]');
  await reviewRow.getByText(evidenceSummary, { exact: true }).waitFor();
  await reviewRow.getByPlaceholder('Catatan umpan balik mentor...').fill(reviewFeedback);
  await button(reviewRow, 'Setujui').click();
  await until(async () => (await document(`submissions/${evidence.id}`))?.status === 'graded', 'Mentor decision did not persist');
  await reviewRow.waitFor({ state: 'hidden' });
  await finishVideo(admin.context);
  await button(page, /Bukti disetujui|Bukti menunggu tinjauan|Proof approved|Proof awaiting review/i).first().click();
  await page.getByRole('dialog').getByText(reviewFeedback, { exact: true }).waitFor();
  await page.getByRole('dialog').getByText('Disetujui', { exact: true }).waitFor();
  await section(page, '11. Status dan umpan balik muncul kembali ke pemain');
  await button(page.getByRole('dialog'), 'Close').click();
  report('Bukti dan antrean tersambung. Putusan review muncul pada akun pemain tanpa login ulang.');

  const mobile = await newPage('02-pemain-ponsel-dan-sinkron', { mobile: true, date: afternoon });
  await signIn(mobile.page, email);
  await mobile.page.getByRole('heading', { name: 'Gym & Kesehatan' }).waitFor();
  await section(mobile.page, '1. Perangkat baru membaca profil, kalender, dan jurnal akun');
  await goTasks(mobile.page);
  await mobile.page.getByText(meeting, { exact: true }).waitFor();
  await questRow(mobile.page, recurring).getByTitle('Sudah selesai hari ini').waitFor();
  await navigation(mobile.page, 'Hari Ini').click();
  await button(mobile.page, 'Check-in').click();
  await mobile.page.getByRole('dialog').getByPlaceholder('Tulis satu aktivitas atau target per baris').waitFor();
  assert.equal(await mobile.page.getByRole('dialog').getByPlaceholder('Tulis satu aktivitas atau target per baris').inputValue(), manual);
  assert.equal(await mobile.page.getByLabel('Aktivitas di catatan ini sudah saya kerjakan').isChecked(), true);
  await button(mobile.page.getByRole('dialog'), 'Nanti').click();
  await navigation(mobile.page, 'Impian').click();
  await mobile.page.getByText(goal, { exact: true }).first().waitFor();
  report('Konteks ponsel baru membaca agenda, aktivitas selesai, dan isi jurnal akun yang sama.');

  await mobile.page.clock.setFixedTime(tomorrow);
  await mobile.page.reload();
  const nextDayCheck = mobile.page.getByRole('dialog');
  await button(nextDayCheck, 'Nanti').click();
  await section(mobile.page, '2. Hari baru membuka ulang rutinitas tanpa menghapus riwayat');
  await goTasks(mobile.page);
  await questRow(mobile.page, recurring).getByTitle('Verifikasi & selesaikan tugas').waitFor();
  assert.equal((await document(logPath)).workMinutes, 20);
  await assertFits(mobile.page);
  await finishVideo(mobile.context);
  report('Rutinitas kembali tersedia pada tanggal berikutnya. Rekap tanggal sebelumnya tetap utuh.');

  await assertFits(page);
  await finishVideo(desktop.context);
  assert.deepEqual(jsErrors, []);
  report('Tidak ada exception JavaScript dan tidak ada overflow di viewport yang diperiksa.');
} catch (error) {
  if (lastPage && !lastPage.isClosed()) {
    await lastPage.screenshot({ path: join(output, 'uat-debug.png'), fullPage: true }).catch(() => {});
  }
  throw error;
} finally {
  for (const [context] of contexts) {
    try { await finishVideo(context); } catch { /* Preserve the original error. */ }
  }
  await writeFile(join(output, 'hasil-playwright.json'), JSON.stringify({ passed: results, videos: [...completedVideos], jsErrors }, null, 2) + '\n');
  await browser?.close();
  server?.kill();
  await rules?.cleanup();
  if (fixtureApp) await deleteApp(fixtureApp);
}

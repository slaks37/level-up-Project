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
const goal = 'Punya Bisnis dengan Net Income 3M per bulan + 20% kenaikan per tahunnya dan badan yang kekar, serta anak 4';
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

async function newPage(videoName, { mobile = false, date = morning, record = false } = {}) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1366, height: 890 };
  const context = await browser.newContext({
    viewport, isMobile: mobile, hasTouch: mobile, timezoneId: 'Asia/Jakarta',
    reducedMotion: 'no-preference', serviceWorkers: 'block',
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

  browser = await chromium.launch({ executablePath: process.env.GYM_BROWSER_PATH || undefined, slowMo: 10, args:["--enable-unsafe-swiftshader"] });
  const desktop = await newPage('01-pemain-desktop');
  const { page } = desktop;
  const aiRequests = [];
  let aiUnavailable = false;
  await desktop.context.route('**/api/ai/chat', async (route) => {
    const body = route.request().postDataJSON();
    assert.ok(route.request().headers().authorization?.startsWith('Bearer '))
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
  await page.locator(".journey h1").waitFor();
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
  await until(async()=> (await document(`${journalPath}/${today}-morning`))?.mood==='hopeful','journal mood missing');
  report('Rencana dari jurnal menyimpan 3×8, 90 menit, dan mood ke akun.');


  await page.evaluate(()=>document.getElementById('playwright-uat-caption')?.remove())
  const shot=async(name)=>{await page.waitForTimeout(850);await page.screenshot({path:'/tmp/p-'+name+'.png',fullPage:true});await assertFits(page)}
  await page.waitForSelector('[data-avatar-stage="0"] canvas[style*="opacity: 1"]')
  await page.waitForTimeout(3100)
  if (process.env.LEVEL_UP_REVIEW_UAT === '1') {
    await page.setViewportSize({width:390,height:844})
    await button(page,'Masih terkendala').click()
    await page.getByLabel('Apa yang menghambatmu?').fill('Masih mencari pelanggan')
    await page.getByLabel('Langkah kecil apa yang bisa kamu coba besok?').fill('Hubungi tiga toko')
    await button(page,'Simpan progres').click()
    await until(async()=> (await document(profilePath)).dreamSteps[0].updates?.[0]?.next==='Hubungi tiga toko','progress missing')
    await page.clock.setFixedTime(new Date('2026-12-05T10:00:00+07:00'))
    await page.reload({waitUntil:'domcontentloaded'})
    await page.getByText(/Bagaimana kelanjutan rencanamu.*Hubungi tiga toko/).waitFor()
    await button(page.getByRole('dialog'),'Nanti').click()
    await shot('followup')
    await button(page,'Impian tercapai').click()
    await page.getByLabel('Hasil nyata apa yang sudah kamu capai?').fill('Target usaha tercapai')
    await button(page,'Konfirmasi pencapaian').click()
    await page.getByText('Ada hal lain yang ingin kamu capai?').waitFor()
    await until(async()=> (await document(profilePath)).dreamSteps[0].archived,'achievement missing')
    await page.reload({waitUntil:'domcontentloaded'})
    await page.getByText('Ada hal lain yang ingin kamu capai?').waitFor()
    await page.getByText('Sumber renungan',{exact:true}).first().click()
    await page.locator('a[href*="bible.com"]').first().waitFor()
    await button(page,'Tambah impian').first().click()
    const goalInput=page.getByRole('dialog').locator('textarea').first()
    assert.equal(await goalInput.inputValue(),'')
    await goalInput.fill('Belajar gitar')
    await button(page.getByRole('dialog'),'SIMPAN PERUBAHAN').click()
    await until(async()=>{
      const steps=(await document(profilePath)).dreamSteps
      return steps.some(s=>s.archived && s.updates?.at(-1)?.status==='achieved') &&
        steps.some(s=>!s.archived && s.dreamGoal==='Belajar gitar') &&
        steps.some(s=>!s.archived && s.dreamGoal==='badan yang kekar')
    },'new goal or history missing')
    console.log('PASS GOAL FOLLOWUP')
  } else if (process.env.LEVEL_UP_HEALTH_UAT === '1') {
    await rules.withSecurityRulesDisabled(async ctx=>ctx.firestore().doc(profilePath).update({gender:'female',gold:50}))
    await page.reload({waitUntil:'domcontentloaded'})
    await page.setViewportSize({width:390,height:844})
    await page.locator('.avatar-unlocks summary').click()
    await page.waitForSelector('img[src="/milestone-female-0.webp"]')
    await button(page,'Koral').click()
    await until(async()=> (await document(profilePath)).outfit===1,'outfit missing')
    await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('levelup:outfit:')).forEach(k=>localStorage.removeItem(k)))
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('.avatar-unlocks summary').click()
    await page.waitForSelector('button[aria-pressed=true]:has-text("Koral")')
    await shot('outfit')
    console.log('PASS OUTFIT')
    await navigation(page,'Lainnya').click()
    await button(page,'Bacaan & Musik').click()
    await button(page,'Program & Panduan Level Up').click()
    await button(page,'Level Up Health').click()
    await page.getByLabel('Kebiasaan sehat yang ingin kamu bangun').fill('Jalan pagi')
    await shot('health')
    await button(page,'Kirim Pendaftaran Program').click()
    await page.getByText(/Pendaftaranmu sudah tercatat/).waitFor({timeout:6000})
    console.log('PASS HEALTH')
  } else {
  await shot('start')
  await rules.withSecurityRulesDisabled(async ctx=>ctx.firestore().doc(profilePath).update({level:1,exp:99,maxExp:100}))
  await page.reload({waitUntil:'domcontentloaded'})
  await page.getByText('99 / 100 EXP').first().waitFor({timeout:9500})
  console.log('before', await page.locator('.player-overview').innerText())
  await page.locator('.today-board li button:enabled').filter({hasText:'Belajar'}).first().click()
  await button(page.getByRole('dialog'),'Simpan progres').click()
  await page.waitForTimeout(1300)
  console.log('after',await page.locator('.player-overview').innerText())
  const saved=await document(profilePath)
  assert.equal(saved.level,2)
  await page.waitForSelector('[data-avatar-stage="1"] canvas[style*="opacity: 1"]',{timeout:9000})
  await shot('earned')
  console.log('task saved',saved.exp,saved.level)
  for(const [level,index] of [[2,1],[5,2],[12,3],[20,4]]){
    await rules.withSecurityRulesDisabled(async ctx=>ctx.firestore().doc(profilePath).update({level,exp:42,maxExp:150}))
    await page.reload({waitUntil:'domcontentloaded'})
    await page.waitForSelector('[data-avatar-stage="'+index+'"]',{timeout:8500})
    await page.waitForSelector('.player-overview canvas[style*="opacity: 1"]')
    await shot(level)
    if(level===5||level===12){
      await page.setViewportSize({width:390,height:844});await shot(level+'m')
      await page.setViewportSize({width:1366,height:890})
    }
  }
  await page.locator('.avatar-unlocks summary').click()
  await shot('all')
  await page.locator('.task-list-link').click()
  await shot('tasks')
  await navigation(page,'Impian').click()
  await shot('dream')
  assert.equal(await page.locator('.dream-choice').count(),3)
  const chat=page.locator('.dream-conversation')
  await chat.getByText('Masih mencari ide',{exact:true}).click()
  const reply=async value=>{
    await chat.getByRole('textbox').fill(value)
    await chat.getByRole('button',{name:'Lanjut',exact:true}).click()
  }
  await reply('membuat kue')
  await until(async()=> (await document(profilePath)).dreamSteps[0].coach?.answers.strength==='membuat kue','answer missing')
  await page.reload({waitUntil:'domcontentloaded'})
  await chat.getByText(/Siapa yang paling mudah/).waitFor()
  for(const value of ['pekerja kantor','sulit mencari camilan','paket kue','hemat waktu','kantin','pesan singkat','Rp 25000','memanggang','oven','sendiri','tepung']) await reply(value)
  await until(async()=> (await document(profilePath)).dreamSteps[0].coach?.answers.cost==='tepung','cost missing')
  assert.equal((await document(profilePath)).dreamSteps[0].coach.answers.people,'pekerja kantor')
  assert.equal(aiRequests.length,0)
  await chat.getByText('Susun langkahku',{exact:true}).click()
  await until(async()=> (await document(profilePath)).dreamSteps[0].coach?.ready,'plan missing')
  assert.equal((await document(profilePath)).dreamSteps[0].completedMinutes,0)
  await until(async()=> (await document(profilePath)).dreamSteps[0].aiSuggested,'AI suggestion not saved')
  assert.equal(aiRequests.length,1)
  const sent=aiRequests[0]
  assert.equal(sent.feature,'roadmap')
  assert.deepEqual(Object.keys(sent.breakdown).sort(),['goal','language','tasks'])
  assert.equal(sent.breakdown.tasks.length,5)
  assert(!/badan yang kekar|anak 4|membuat kue|hopeful|Push-up|answers|@example/.test(JSON.stringify(sent)))
  await shot('plan')
  await navigation(page,'Hari Ini').click()
  await page.locator('.goal-link').getByText(/Tulis satu hasil/).waitFor()
  await page.locator('.player-reflection').getByText(/Tulis satu hasil/).first().waitFor()
  await page.locator('.goal-link').click()
  await button(page,'+ Mulai Sekarang').first().click()
  await until(async()=> (await document(profilePath)).quests.some(q=>q.coachActionIndex===0),'coach task missing')
  aiUnavailable=true
  await button(page,'Rinci langkah dengan Level Up Coach').click()
  await page.getByText(/Level Up Coach belum tersedia/).first().waitFor()
  assert.equal((await document(profilePath)).dreamSteps[0].actions[0],'Tulis satu hasil yang ingin diuji')
  await chat.getByText('Tinjau jawaban').click()
  await chat.getByText('Susun tanpa AI').click()
  await until(async()=> (await document(profilePath)).dreamSteps[0].aiSuggested===false,'local fallback missing')
  assert.equal(aiRequests.length,2)
  await until(async()=> (await document(profilePath)).quests.some(q=>q.coachActionIndex===0 && q.title.includes('pekerja kantor')),'task not updated')
  await shot('local-plan')
  await page.locator('.dream-choice').filter({hasText:'badan yang kekar'}).click()
  await until(async()=> (await document(profilePath)).dreamSteps[0].dreamGoal==='badan yang kekar','focus missing')
  await page.reload({waitUntil:'domcontentloaded'})
  await navigation(page,'Hari Ini').click()
  await page.locator('.player-reflection').getByText(/Bagaimana kebiasaan latihanmu/).first().waitFor({timeout:10000})
  await shot('focus')
  await navigation(page,'Impian').click()
  await page.locator('.dream-choice').filter({hasText:'anak 4'}).click()
  await chat.getByText(/refleksi pribadi/).waitFor()
  await page.setViewportSize({width:390,height:844})
  await shot('family')
  await page.setViewportSize({width:1366,height:890})
  await navigation(page,'Gym').click()
  await shot('gym')
  await navigation(page,'Lainnya').click()
  await button(page,'Refleksi 7D').click()
  const weekly=page.locator('[data-weekly]')
  await weekly.locator('h3').waitFor()
  assert(await button(weekly,'Lanjut').isDisabled())
  await page.getByText(/Check-in tersimpan!/).first().waitFor({state:'hidden'})
  await shot('weekly')
  await page.setViewportSize({width:390,height:844})
  await shot('weekly-phone')
  await weekly.locator('summary').click()
  await page.evaluate(()=>{
    const sensor=Object.assign(new EventTarget(),{value:new DataView(Uint8Array.from([0,78]).buffer),
      startNotifications:async()=>sensor.dispatchEvent(new Event('characteristicvaluechanged'))})
    const device=Object.assign(new EventTarget(),{gatt:{disconnect:()=>{window.testClosed=true},
      connect:async()=>({getPrimaryService:async()=>({getCharacteristic:async()=>sensor})})}})
    Object.defineProperty(navigator.bluetooth,'requestDevice',{configurable:true,value:async()=>device})
  })
  await button(weekly,'Hubungkan Bluetooth').click()
  await weekly.getByText(/78 BPM/).waitFor()
  await button(weekly,'Putuskan').click()
  assert(await page.evaluate(()=>window.testClosed))
  await weekly.locator('input[type=file]').setInputFiles({name:'steps.csv',mimeType:'text/csv',buffer:Buffer.from('date,steps\n2026-12-04,4500')})
  await weekly.getByText(/1 dari 7 hari tercatat/).waitFor()
  await page.evaluate(()=>window.scrollTo(0,0))
  await shot('weekly-device')
  await weekly.locator('summary').click()
  for(let n=0;n<14;n++){
    await button(weekly,n===9?'Tidak ingat atau tidak berlaku':(n===7?4:n%7)+' hari').click()
    await button(weekly,n===13?'Lihat hasil':'Lanjut').click()
  }
  assert.equal(await weekly.locator('article').count(),7)
  await weekly.getByText('Data belum lengkap').waitFor()
  await shot('weekly-results-phone')
  await page.setViewportSize({width:1366,height:890})
  await page.evaluate(()=>window.scrollTo(0,0))
  await shot('weekly-results')
  await button(weekly,'Simpan refleksi').click()
  await until(async()=> (await entries('users/'+uid+'/reflections')).some(e=>e.moduleId==='weekly_habits_v1'&&e.answers.length===7&&!JSON.stringify(e).includes('4500')),'Weekly reflection missing')
  await button(page,/Riwayat \(1\)/).click()
  await page.getByText(/7. Relasi, Keluarga/).filter({visible:true}).first().waitFor()
  console.log('PASS WEEKLY')
  assert.deepEqual(jsErrors,[])
  console.log('PASS AVATAR')
  }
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

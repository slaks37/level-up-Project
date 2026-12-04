import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { initializeApp, deleteApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';

const projectId = process.env.GCLOUD_PROJECT || 'demo-levelup-gym';
const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST;
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
if (!projectId.startsWith('demo-') || !authHost || !firestoreHost) {
  throw new Error('Run with demo Firebase Auth and Firestore emulators.');
}

const url = 'http://127.0.0.1:4181';
const evidenceDir = process.env.COPY_EVIDENCE_DIR || '/tmp/level-up-copywriting-evidence';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '4181', '--strictPort'], {
  env: {
    ...process.env,
    VITE_FIREBASE_API_KEY: 'demo-key',
    VITE_FIREBASE_PROJECT_ID: projectId,
    VITE_FIREBASE_APP_ID: '1:12345:web:copy',
    VITE_FIREBASE_AUTH_DOMAIN: 'localhost',
    VITE_LOCAL_AUTH_EMULATOR: authHost,
    VITE_LOCAL_FIRESTORE_EMULATOR: firestoreHost,
    VITE_AI_PROXY_URL: '',
    VITE_AI_API_KEY: '',
  },
  stdio: 'inherit',
});
const scenarios = [
  { key: 'student', label: 'Pelajar & mahasiswa', english: false, goal: 'Belajar menggambar sebelum lulus' },
  { key: 'professional', label: 'Busy professionals', english: true, goal: 'Prepare one agenda before the next sprint' },
  { key: 'fitness', label: 'Baru mulai berolahraga', english: false, goal: 'Jalan kaki dengan nyaman dua kali seminggu' },
  { key: 'entrepreneur', label: 'Entrepreneurs', english: true, goal: 'Test a small product with one customer' },
  { key: 'rest', label: 'Butuh waktu istirahat', english: false, goal: 'Sisihkan waktu untuk pulih dan beristirahat' },
  { key: 'impact', label: 'Community builders', english: true, goal: 'Interview a community member about a real need' },
];
const password = 'copy-fixture-password';
const suffix = Date.now();
const nav = (page, name) => page.getByRole('link', { name, exact: true });
const button = (page, name) => page.getByRole('button', { name, exact: true });
let browser;
let testEnvironment;

async function openHomepage(options) {
  const context = await browser.newContext({ timezoneId: 'Asia/Jakarta', reducedMotion: 'reduce', serviceWorkers: 'block', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  await page.getByRole('heading', { level: 1, name: 'Become who you want to be.' }).waitFor();
  return { context, page, errors };
}

async function languageToEnglish(page, mobile) {
  if (mobile) await button(page, 'Buka menu').click();
  await button(page, 'EN').click();
  if (mobile) await button(page, 'Close menu').click();
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
}

async function assertWidth(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Page overflows horizontally');
}

async function fillSignIn(page, email, english) {
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel(english ? 'Password' : 'Kata sandi', { exact: true }).fill(password);
}

async function waitForApp(page, english, dismissCheckIn = true) {
  await page.getByText(english ? 'Your journey so far' : 'Perjalananmu sejauh ini', { exact: true }).waitFor();
  const later = button(page, english ? 'Later' : 'Nanti');
  if (dismissCheckIn && await later.isVisible()) await later.click();
}

try {
  for (let attempt = 0; attempt < 48; attempt++) {
    if (await fetch(url).then((response) => response.ok).catch(() => false)) break;
    if (attempt === 47) throw new Error('Local app did not start.');
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  await mkdir(evidenceDir, { recursive: true });
  browser = await chromium.launch({ executablePath: process.env.GYM_BROWSER_PATH || undefined });
  testEnvironment = await initializeTestEnvironment({ projectId });
  const desktop = await openHomepage({ viewport: { width: 1440, height: 990 } });
  await assertWidth(desktop.page);
  await desktop.page.screenshot({ path: join(evidenceDir, 'desktop-home-id.png') });
  await nav(desktop.page, 'Lihat Cara Kerjanya').click();
  await desktop.page.waitForURL(/#how-it-works$/);
  await desktop.page.getByLabel('Membaca selama 15 menit').check();
  await button(desktop.page, 'Progresku').click();
  await desktop.page.getByText('1 dari 4 contoh aktivitas dicatat').waitFor();
  await button(desktop.page, 'Business Studio').click();
  await desktop.page.getByText('Akses sesuai peluncuran', { exact: true }).first().waitFor();
  await desktop.page.getByLabel('Contoh biaya per unit (Rp)').fill('24000');
  assert.match(await desktop.page.getByText('Perkiraan harga jual').textContent(), /36[.,]924/);
  await desktop.page.locator('#preview').screenshot({ path: join(evidenceDir, 'desktop-preview-id.png') });
  await button(desktop.page, 'Jajaki kemitraan').click();
  const partners = desktop.page.getByRole('dialog', {name:'Kolaborasi & kemitraan'});
  await partners.getByRole('link', { name: 'Sociopreneur.online', exact: true }).waitFor();
  await desktop.page.keyboard.press('Escape');
  assert.equal(await partners.isVisible(), false);
  await languageToEnglish(desktop.page, false);
  await desktop.page.getByText('Can I use every feature right away?').click();
  await desktop.page.getByText(/Academy and Business Studio access depends on rollout/).waitFor();
  assert.deepEqual(desktop.errors, []);
  await desktop.context.close();
  console.log('PASS bilingual homepage, preview, sample calculation, navigation and partnership dialog');

  const mobile = await openHomepage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await assertWidth(mobile.page);
  await mobile.page.screenshot({ path: join(evidenceDir, 'mobile-home-id.png') });
  await languageToEnglish(mobile.page, true);
  await assertWidth(mobile.page);
  await mobile.page.screenshot({ path: join(evidenceDir, 'mobile-home-en.png') });
  assert.deepEqual(mobile.errors, []);
  await mobile.context.close();

  for (const scenario of scenarios) {
    const { context, page, errors } = await openHomepage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const { english } = scenario;
    if (english) await languageToEnglish(page, true);
    await page.getByRole('article').filter({ has: page.getByRole('heading', { name: scenario.label, exact: true }) })
      .getByRole('button', { name: english ? /Start here/ : /Mulai dari sini/ }).click();
    const email = `copy-${scenario.key}-${suffix}@example.test`;
    await page.getByLabel(english ? 'Display Name' : 'Nama Panggilan').fill(`QA ${scenario.key}`);
    await fillSignIn(page, email, english);
    const confirm = page.getByLabel(english ? 'Confirm Password' : 'Ulangi kata sandi', { exact: true });
    if (scenario.key === 'student') {
      await confirm.fill('mismatched-fixture');
      await button(page, 'Buat akun').click();
      await page.getByText('Konfirmasi password tidak cocok.', { exact: true }).waitFor();
    }
    await confirm.fill(password);
    await button(page, english ? 'Create account' : 'Buat akun').click();
    const goal = page.getByLabel(english ? '3. What would you like to make happen?' : '3. Apa yang ingin kamu wujudkan?');
    try {
      await goal.waitFor({ timeout: 20_000 });
    } catch (error) {
      await page.screenshot({ path: join(evidenceDir, `onboarding-${scenario.key}-failure.png`) });
      throw error;
    }
    await goal.fill(scenario.goal);
    await page.getByPlaceholder(english ? 'Example: Alex / Maya' : 'Contoh: Raka / Sinta').fill(`QA ${scenario.key}`);
    if (scenario.key === 'student') {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.screenshot({ path: join(evidenceDir, 'mobile-onboarding-id.png') });
    }
    await button(page, english ? 'Start My Journey' : 'Mulai Perjalananku').click();
    await waitForApp(page, english);
    if (scenario.key === 'rest') {
      await button(page, 'Check-in').click();
      const checkIn = page.getByRole('dialog');
      await checkIn.getByLabel('Berapa jam kamu tidur semalam?').fill('4');
      await checkIn.getByLabel('Bagaimana energimu?').selectOption('tired');
      await checkIn.getByRole('button', { name: 'Simpan catatan', exact: true }).click();
      await page.getByText('Beri ruang untuk istirahat', { exact: true }).waitFor();
    }
    await nav(page, english ? 'Dream' : 'Impian').click();
    await page.getByText(scenario.goal, { exact: true }).first().waitFor();
    await page.getByRole('link', { name: english ? /^Today(?: ·|$)/ : /^Hari Ini(?: ·|$)/ }).click();
    await button(page, english ? 'Tasks' : 'Tugas').click();
    await page.getByText(english ? 'Daily Quest' : 'Langkah Hari Ini', { exact: true }).first().waitFor();
    if (scenario.key === 'student' || scenario.key === 'professional') {
      await button(page, english ? 'Add activity' : 'Tambah aktivitas').click();
      const activity = page.getByRole('dialog');
      const activityName = `Copy QA ${scenario.key}`;
      await activity.getByPlaceholder(english ? /Study TypeScript/ : /Belajar TypeScript/).fill(activityName);
      await activity.getByRole('button', { name: english ? 'Save activity' : 'Simpan aktivitas', exact: true }).click();
      const row = page.getByText(activityName, { exact: true }).locator('xpath=ancestor::div[button[@title]][1]');
      await row.getByRole('button', { name: english ? 'Verify & complete task' : 'Verifikasi & selesaikan tugas' }).click();
      await page.getByRole('dialog').getByRole('button', { name: english ? 'Save progress' : 'Simpan progres', exact: true }).click();
      await page.getByRole('button', { name: english ? 'Completed today' : 'Sudah selesai hari ini' }).first().waitFor();
      await button(page, english ? 'Reflect on Today' : 'Refleksi hari ini').click();
      await page.getByRole('dialog').getByRole('button', { name: english ? 'Save today’s journey' : 'Simpan perjalanan hari ini', exact: true }).click();
      await page.getByText(english ? /Today’s summary was saved/ : /Rekap hari ini tersimpan/).first().waitFor();
    }
    await assertWidth(page);
    assert.deepEqual(errors, []);
    console.log(`PASS ${scenario.key}: persona entry, registration, onboarding, Dream Map and activities`);
    await context.close();
  }

  const fixtureApp = initializeApp({ projectId, apiKey: 'demo-key', authDomain: 'localhost' });
  const fixtureAuth = getAuth(fixtureApp);
  connectAuthEmulator(fixtureAuth, 'http://' + authHost, { disableWarnings: true });
  const studentEmail = `copy-student-${suffix}@example.test`;
  try {
    const student = await signInWithEmailAndPassword(fixtureAuth, studentEmail, password);
    await testEnvironment.withSecurityRulesDisabled(async (testContext) => {
      const profile = testContext.firestore().doc(`users/${student.user.uid}/profile/main`);
      await profile.update({ streak: 4, longestStreak: 4, lastActiveStreakDate: '2026-01-01' });
    });
  } finally {
    await deleteApp(fixtureApp);
  }
  const returning = await openHomepage({ viewport: { width: 1366, height: 950 } });
  await returning.page.getByRole('button', { name: /Masuk kembali.*Kembali setelah jeda/ }).click();
  await fillSignIn(returning.page, studentEmail, false);
  await button(returning.page, 'MASUK DENGAN EMAIL').click();
  await waitForApp(returning.page, false, false);
  await button(returning.page, 'Nanti').click();
  await returning.page.getByText(/Konsistensi yang sudah kamu bangun tetap berarti/).waitFor();
  await returning.page.screenshot({ path: join(evidenceDir, 'desktop-returning-id.png') });
  assert.deepEqual(returning.errors, []);
  await returning.context.close();
  console.log('PASS returning user signs into the same saved profile from a fresh browser and sees ended streak copy');

  const pwa = await browser.newContext({ serviceWorkers: 'allow' });
  const pwaPage = await pwa.newPage();
  await pwaPage.goto(url);
  await pwaPage.waitForFunction(async () => Boolean((await navigator.serviceWorker.getRegistration())?.active));
  const manifestHref = await pwaPage.locator('link[rel=manifest]').getAttribute('href');
  const manifest = await fetch(new URL(manifestHref, url)).then((response) => response.json());
  assert.equal(manifest.short_name, 'Level Up');
  assert.match(manifest.name, /Become Who You Want to Be/);
  assert.equal(manifest.start_url, '/');
  console.log('PASS development service worker and manifest metadata');
  await pwa.close();
} finally {
  await browser?.close();
  await testEnvironment?.cleanup();
  server.kill('SIGTERM');
}

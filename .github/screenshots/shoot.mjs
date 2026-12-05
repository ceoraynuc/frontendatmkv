// Temporary: screenshots of the running app (frontend :3000, API :4000, seeded DB).
import { chromium } from 'playwright';
import fs from 'node:fs';

const WEB = 'http://localhost:3000';
const API = 'http://localhost:4000/api';
const PASS = 'ChangeMe123';
fs.mkdirSync('shots', { recursive: true });

async function apiLogin(email) {
  const r = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: PASS }) });
  return (await r.json()).data.accessToken;
}
async function apiGet(token, path) {
  const r = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  return (await r.json()).data;
}

const browser = await chromium.launch();
let n = 0;
async function shot(page, name, opts = {}) {
  n += 1;
  await page.waitForTimeout(opts.wait ?? 1500);
  const file = `shots/${String(n).padStart(2, '0')}-${name}.jpg`;
  await page.screenshot({ path: file, type: 'jpeg', quality: 72, fullPage: opts.full ?? false });
  console.log('shot', file);
}
async function safe(label, fn) {
  try { await fn(); } catch (e) { console.log('FAILED', label, e.message.split('\n')[0]); }
}
async function loginAs(email) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  const page = await ctx.newPage();
  await page.goto(`${WEB}/login`);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(PASS);
  await page.getByRole('button', { name: /log in/i }).click();
  await page.waitForURL(/\/dashboard\//, { timeout: 20000 });
  return { ctx, page };
}

// Public pages
await safe('public', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 } });
  const page = await ctx.newPage();
  await page.goto(`${WEB}/`); await shot(page, 'landing');
  await page.goto(`${WEB}/login`); await shot(page, 'login');
  await page.goto(`${WEB}/register`); await shot(page, 'register');
  await page.goto(`${WEB}/design-system`); await shot(page, 'design-system', { full: true });
  await ctx.close();
});

// Student
await safe('student', async () => {
  const token = await apiLogin('student@mkv.local');
  const subjects = (await apiGet(token, '/subjects')).items;
  const physics = subjects.find((s) => s.name === 'Physics') ?? subjects[0];
  const quizzes = await apiGet(token, '/quizzes');
  const quiz = quizzes.available.find((q) => q.subjectName === physics.name) ?? quizzes.available[0];

  const { ctx, page } = await loginAs('student@mkv.local');
  await shot(page, 'student-home', { wait: 2500 });
  await page.goto(`${WEB}/dashboard/student/subjects`); await shot(page, 'student-subjects');
  await page.goto(`${WEB}/dashboard/student/subjects/${physics.id}`); await shot(page, 'student-subject-detail');
  await page.goto(`${WEB}/dashboard/student/subjects/${physics.id}/1`); await shot(page, 'student-chapter', { full: true, wait: 2500 });
  await safe('mark complete', async () => {
    await page.getByRole('button', { name: /mark.*complete/i }).first().click();
    await page.waitForTimeout(1500);
  });
  await page.goto(`${WEB}/dashboard/student/quizzes`); await shot(page, 'student-quizzes');
  await page.goto(`${WEB}/dashboard/student/quizzes/${quiz.id}`); await shot(page, 'student-quiz-intro');
  await safe('take quiz', async () => {
    await page.getByRole('button', { name: /start|resume/i }).first().click();
    await shot(page, 'student-quiz-question');
    // answer: first option / type text, then next
    for (let i = 0; i < 3; i++) {
      const radios = page.getByRole('radio');
      if (await radios.count()) await radios.first().check({ force: true });
      else {
        const box = page.getByRole('textbox').first();
        if (await box.count()) await box.fill('1');
      }
      const next = page.getByRole('button', { name: /^next/i });
      if (i < 2 && (await next.count())) await next.first().click();
      await page.waitForTimeout(400);
    }
    await page.getByRole('button', { name: /submit/i }).first().click();
    await page.waitForTimeout(600);
    const confirm = page.getByRole('dialog').getByRole('button', { name: /submit/i });
    if (await confirm.count()) await confirm.first().click();
    await page.waitForURL(/attempts\//, { timeout: 15000 });
    await shot(page, 'student-quiz-result', { full: true, wait: 2000 });
  });
  await page.goto(`${WEB}/dashboard/student/progress`); await shot(page, 'student-progress', { full: true });
  await page.goto(`${WEB}/dashboard/student/downloads`); await shot(page, 'student-downloads');
  await page.goto(`${WEB}/dashboard/student/questions`); await shot(page, 'student-questions');
  await page.goto(`${WEB}/dashboard/profile`); await shot(page, 'profile');
  await ctx.close();

  // Mobile + dark mode
  const m = await browser.newContext({ ...(await import('playwright')).devices['iPhone 13'] });
  const mp = await m.newPage();
  await mp.goto(`${WEB}/login`);
  await mp.getByLabel('Email').fill('student@mkv.local');
  await mp.getByLabel('Password', { exact: true }).fill(PASS);
  await mp.getByRole('button', { name: /log in/i }).click();
  await mp.waitForURL(/\/dashboard\//, { timeout: 20000 });
  await mp.waitForTimeout(1500);
  await mp.getByRole('button', { name: /switch to dark mode/i }).click();
  await shot(mp, 'mobile-dark-student-home', { wait: 1500 });
  await safe('drawer', async () => {
    await mp.getByRole('button', { name: /open menu/i }).click();
    await shot(mp, 'mobile-dark-menu', { wait: 800 });
  });
  await m.close();
});

// Volunteer
await safe('volunteer', async () => {
  const { ctx, page } = await loginAs('volunteer@mkv.local');
  await shot(page, 'volunteer-home', { wait: 2500 });
  await page.goto(`${WEB}/dashboard/volunteer/uploads`); await shot(page, 'volunteer-uploads');
  await page.goto(`${WEB}/dashboard/volunteer/videos`); await shot(page, 'volunteer-videos');
  await page.goto(`${WEB}/dashboard/volunteer/quizzes`); await shot(page, 'volunteer-quizzes');
  await page.goto(`${WEB}/dashboard/volunteer/quizzes/new`); await shot(page, 'volunteer-quiz-builder', { full: true });
  await page.goto(`${WEB}/dashboard/volunteer/students`); await shot(page, 'volunteer-students');
  await ctx.close();
});

// Admin
await safe('admin', async () => {
  const { ctx, page } = await loginAs('admin@mkv.local');
  await shot(page, 'admin-analytics', { full: true, wait: 2500 });
  await page.goto(`${WEB}/dashboard/admin/users`); await shot(page, 'admin-users');
  await page.goto(`${WEB}/dashboard/admin/subjects`); await shot(page, 'admin-subjects');
  await page.goto(`${WEB}/dashboard/admin/content`); await shot(page, 'admin-content');
  await page.goto(`${WEB}/dashboard/admin/announcements`); await shot(page, 'admin-announcements');
  await page.goto(`${WEB}/dashboard/admin/settings`); await shot(page, 'admin-settings');
  await page.goto(`${WEB}/dashboard/admin/audit-logs`); await shot(page, 'admin-audit-log');
  await page.goto(`${WEB}/dashboard/admin`);
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /switch to dark mode/i }).click();
  await shot(page, 'admin-analytics-dark', { full: true });
  await ctx.close();
});

await browser.close();

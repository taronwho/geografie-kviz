// Uvítání „Mudrlant na tebe čekal“ (app.js welcomeBack): hlášení 1. 12. 2026 – ukázalo „Naposledy jsi hrál před 9 dny“, i když hráč
// včera hrál Kvíz dne. Den poslední hry je teď nejnovější z odpovědí (counters.lastDay), dohraných her (nestGame → markPlayed) a Kvízu dne
// z tohoto zařízení i z účtu.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const nav = require('./nav.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const startServer = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        const file = path.join(ROOT, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' };
        if (file.endsWith('.html')) headers['content-security-policy'] = CSP;
        response.writeHead(200, headers);
        response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});

const DAY = '2026-12-01';
const progress = (lastDay) => JSON.stringify({ xp: 500, badges: {}, counters: { answered: 50, correct: 30, days: 20, lastDay } });

test('uvítání po pauze: ne po včerejším Kvízu dne, ano po skutečné pauze', { skip: !chromium && 'Playwright není k dispozici' }, async () => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch();
    const open = async (entries) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' });
        await context.addInitScript(({ entries }) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            localStorage.setItem('mudrlant.account', JSON.stringify('host'));
            localStorage.setItem('mudrlant.variant', 'choices');
            localStorage.setItem('mudrlant.tutorial', JSON.stringify({ how: 'done' }));
            localStorage.setItem('mudrlant.tips', JSON.stringify({ off: true }));
            for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
        }, { entries });
        await context.route('**/*', route => (new URL(route.request().url()).origin === origin ? route.fallback() : route.abort()));
        const tab = await context.newPage();
        await tab.clock.setSystemTime(new Date(`${DAY}T08:00:00Z`));
        await tab.goto(`${origin}/`);
        await nav.waitForHome(tab);
        await tab.waitForTimeout(600);
        const text = await tab.evaluate(() => document.body.textContent);
        await context.close();
        return /na tebe čekal/i.test(text);
    };
    try {
        assert.equal(await open({ 'mudrlant.progress': progress('2026-11-22') }), true, 'po 9 dnech bez hry uvítání je');
        const quiz = JSON.stringify({ v: 1, days: { '2026-11-30': { answered: 10, correct: 7, points: 7, done: true, xp: true } }, attempt: null });
        assert.equal(await open({ 'mudrlant.progress': progress('2026-11-22'), 'mudrlant.dailyQuiz': quiz }), false, 'včerejší Kvíz dne se počítá');
    } finally {
        await browser.close();
        server.close();
    }
});

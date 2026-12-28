// Časové souvislosti v prohlížeči (time-questions.js): otázka se ukáže jako obyčejná otázka se čtyřmi možnostmi (i ve variantě psaní),
// v panelu osobnost či čtyři položky, nápověda s osou nic neprozradí, po odpovědi vysvětlení s roky a osa všech možností (visuals.js chronology).
// Bez posouvání na 360×640 a 390×780 ve světlém i tmavém režimu, bez chyb CSP; do chyb ani opakování otázka nejde. Fotka osobnosti má rozměr
// a „i“ v jejím rohu nepřekryje text (i na 412×915), nenačtená fotka ukáže ikonu bez „i“. SCREENSHOT_DIR=složka uloží snímky.
const test = require('node:test');
const assert = require('node:assert/strict');
const nav = require('./nav.js');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}

const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SCREENSHOT_DIR || '';
const CSP = fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const PHOTO = fs.readFileSync(path.join(ROOT, 'icons/topics/historie.webp'));

// Stejné kontroly rozhraní jako tests/e2e-ui-audit.test.js (vodorovný posun, zakrytí, malé dotykové plochy, kontrast, uříznutý text)
const INSPECT = (() => {
    const source = fs.readFileSync(path.join(__dirname, 'e2e-ui-audit.test.js'), 'utf8');
    const start = source.indexOf('const inspect = () => {');
    const end = source.indexOf('\ntest(', start);
    return start >= 0 && end > start ? source.slice(start + 'const inspect = '.length, end).trim().replace(/;$/, '') : null;
})();
const audit = async (tab, scene) => {
    if (!INSPECT) return;
    await tab.evaluate(() => { const card = document.getElementById('celebration'); if (card) card.remove(); });
    await tab.waitForTimeout(150);
    const found = await tab.evaluate(`(${INSPECT})()`);
    // Štítek tématu a kategorie v hlavičce aplikace („Chemie · Chemické prvky“) se zkracuje záměrně, s otázkou nesouvisí
    found.clipped = found.clipped.filter(text => !/^„(Fyzika|Chemie|Hudba|Film|Historie|Literatura) · /.test(text));
    for (const kind of Object.keys(found)) assert.deepEqual(found[kind], [], `${scene}: ${kind}`);
};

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

test('Časové souvislosti v prohlížeči', { skip: !chromium && 'Playwright není nainstalovaný' }, async (t) => {
    const server = await startServer();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    t.after(async () => { await browser.close(); server.close(); });

    // force = druh otázky (meet, order…), categories = kategorie tématu (výběr položky)
    // photos = false: obrázky z Commons se nenačtou (bez sítě, chyba serveru)
    const open = async ({ width = 360, height = 640, colorScheme = 'light', variant = 'choices', topic = 'fyzika', categories = ['fyzici'], force = 'meet', photos = true } = {}) => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height }, colorScheme });
        await context.clock.setFixedTime(new Date('2026-11-04T12:00:00'));
        const seed = {
            'mudrlant.account': 'host', 'mudrlant.variant': variant, 'mudrlant.tutorial': { how: 'done' }, 'mudrlant.tips': { off: true },
            'mudrlant.settings': { tier: 'known', categories: { [topic]: categories }, seen: [topic] }
        };
        await context.addInitScript((values) => {
            // Jen Časové souvislosti (číselné otázky vypnuté, druh otázky vynucený níž)
            window.MUDRLANT_NUMERIC_RATE = 0;
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            for (const [key, value] of Object.entries(values)) localStorage.setItem(key, key === 'mudrlant.variant' ? value : JSON.stringify(value));
        }, seed);
        await context.route(/^https:\/\//, route => {
            const url = new URL(route.request().url());
            if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: {} } } });
            if (url.hostname === 'upload.wikimedia.org' && photos) return route.fulfill({ contentType: 'image/webp', body: PHOTO });
            return route.abort();
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy|Uncaught/i.test(message.text())) problems.push(message.text()); });
        await tab.goto(`${origin}/`);
        await tab.waitForFunction(() => Boolean(window.MudrlantTime));
        await tab.evaluate((kind) => { window.MudrlantTime.force = kind; }, force);
        await nav.topic(tab, topic);
        // Na nízkém displeji se panel se čtyřmi položkami skryje (obrázky jsou přímo u možností), v HTML ale zůstává
        await tab.waitForSelector('[data-time-lead]', { state: 'attached', timeout: 30000 });
        return { context, tab, problems };
    };
    const read = (tab, key) => tab.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
    const overflow = async (tab) => { await tab.waitForTimeout(700); return tab.evaluate(() => { const content = document.getElementById('app-content'); return content.scrollHeight - content.clientHeight; }); };
    const inView = (tab, selector, over = 1) => tab.evaluate(([sel, over]) => {
        const element = document.querySelector(sel);
        if (!element) return false;
        const box = element.getBoundingClientRect();
        const bar = document.querySelector('[data-action="next"]');
        const bottom = bar ? bar.getBoundingClientRect().top : window.innerHeight;
        return box.top >= 0 && box.bottom <= bottom + over && box.height > 0;
    }, [selector, over]);
    const shot = async (tab, name) => {
        if (!SHOTS) return;
        await tab.waitForTimeout(600);
        await tab.evaluate(() => { const celebration = document.getElementById('celebration'); if (celebration) celebration.remove(); });
        await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) });
    };
    const session = (tab) => read(tab, 'mudrlant.session');

    await t.test('Mohli se potkat na 360×640: osobnost v panelu, nápověda s osou, vysvětlení a osa po odpovědi', async () => {
        const { context, tab, problems } = await open();
        const { data } = await session(tab);
        assert.equal(data.question.type, 'time');
        assert.equal(data.time.type, 'meet');
        assert.equal(data.question.title, 'Kdo z nich mohl potkat tuto osobnost?');
        assert.equal(await tab.textContent('[data-header-label]').then(text => text.trim()), 'Časové souvislosti');
        assert.equal((await tab.textContent('[data-time-subject]')).trim(), data.time.subject.name);
        // Roky osobnosti před nápovědou vidět nejsou (ty jsou nápovědou)
        assert.ok(!(await tab.textContent('[data-time-lead]')).includes(String(data.time.subject.from)));
        assert.equal(await tab.locator('[data-action="choice"]').count(), 4);
        assert.ok(await overflow(tab) <= 1, 'otázka bez posouvání na 360×640');
        await shot(tab, 'cas-otazka-360');
        await audit(tab, 'otázka Mohli se potkat (360×640)');
        // Nápověda 1: osa jen s osobností (žádný rok možnosti), nápověda 2: roky jedné nesprávné možnosti
        await tab.click('[data-action="hint"]');
        await tab.waitForSelector('#hint-visual svg');
        const hint = (await session(tab)).data.hints[0];
        assert.equal(hint.kind, 'visual');
        assert.deepEqual(hint.spec.spans.map(span => [span.from, span.to]), [[data.time.subject.from, data.time.subject.to]]);
        assert.ok(await overflow(tab) <= 1, 'ani s osou se nic neposune');
        await shot(tab, 'cas-napoveda-osa-360');
        await tab.click('[data-action="hint"]');
        const facts = await tab.textContent('#hint-tab-panel');
        const correct = data.question.choices.find(choice => choice.correct);
        assert.ok(!facts.includes(correct.label), 'nápověda neprozradí správnou možnost');
        // Špatná odpověď: vysvětlení s pěti řádky (osobnost + 4 možnosti) a osa jako první záložka výsledku
        const wrongIndex = data.question.choices.findIndex(choice => !choice.correct);
        await tab.click(`[data-action="choice"][data-index="${wrongIndex}"]`);
        await tab.waitForSelector('[data-time-explain]');
        assert.equal(await tab.locator('[data-time-explain] li').count(), 5);
        const explain = await tab.textContent('[data-time-explain]');
        for (const row of data.time.rows) assert.ok(explain.includes(row.years), `roky ${row.name}`);
        assert.match(explain, /současně \d+ (let|roky|rok)/);
        await tab.waitForSelector('#result-visual svg');
        assert.equal(await tab.getAttribute('[data-action="result-tab"][aria-selected="true"]', 'data-step') ?? 'visual', 'visual');
        assert.equal(await tab.locator('#result-visual svg text').count() >= 5, true, 'popisky všech řádků na ose');
        await shot(tab, 'cas-vysledek-360');
        // Otázka je náhodná: s pěti dvouřádkovými jmény naráz smí poslední řádek zajet pod tlačítko (posune se)
        assert.ok(await inView(tab, '[data-time-explain]', 24), 'vysvětlení je vidět bez posouvání');
        await audit(tab, 'výsledek Mohli se potkat (360×640)');
        assert.ok(await inView(tab, '[data-verdict]'));
        // Do chyb ani opakování se otázka nepočítá, body nula, XP za pokus
        const mistakes = (await read(tab, 'mudrlant.mistakes')) || [];
        assert.ok(!mistakes.some(key => key.endsWith(`:${data.id}`)), 'není v chybách');
        const round = (await session(tab)).round;
        assert.equal(round.correct, false);
        assert.equal(round.points, 0);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Co bylo dřív na 390×780 v tmavém režimu: čtyři položky v panelu, správná odpověď za plné body', async () => {
        const { context, tab, problems } = await open({ width: 390, height: 780, colorScheme: 'dark', topic: 'chemie', categories: ['prvky'], force: 'order' });
        const { data } = await session(tab);
        assert.equal(data.time.type, 'order');
        assert.match(data.question.title, /^Který prvek byl objeven (nejdřív|nejpozději)\?$/);
        assert.equal(await tab.locator('[data-time-lead="items"] li').count(), 4);
        assert.ok(await overflow(tab) <= 1, 'otázka bez posouvání na 390×780');
        await shot(tab, 'cas-poradi-390-tmavy');
        await audit(tab, 'otázka Co bylo dřív (390×780, tmavý)');
        const correctIndex = data.question.choices.findIndex(choice => choice.correct);
        await tab.click(`[data-action="choice"][data-index="${correctIndex}"]`);
        await tab.waitForSelector('[data-time-explain]');
        const round = (await session(tab)).round;
        assert.equal(round.correct, true);
        assert.equal(round.points, 4);
        assert.equal(await tab.locator('[data-time-explain] li').count(), 4, 'u otázky bez osobnosti jen čtyři možnosti');
        await tab.waitForSelector('#result-visual svg');
        assert.ok(await inView(tab, '[data-time-explain]'));
        await shot(tab, 'cas-poradi-vysledek-390-tmavy');
        await audit(tab, 'výsledek Co bylo dřív (390×780, tmavý)');
        const progress = await read(tab, 'mudrlant.progress');
        assert.equal(progress.counters.timeAnswered, 1, 'počítadlo pro tip Mudrlanta');
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Kdo se narodil nejdřív a Co bylo dřív na 360×640: panel s jmény možnosti neopakuje, obrázky a popisy jsou v možnostech', async () => {
        for (const [topic, categories, force, colorScheme] of [['literatura', ['spisovatele'], 'born', 'light'], ['film', ['filmy'], 'order', 'dark'], ['hudba', ['skladatele'], 'oldest', 'dark']]) {
            const { context, tab, problems } = await open({ topic, categories, force, colorScheme });
            const { data } = await session(tab);
            assert.equal(data.time.type, force);
            const look = await tab.evaluate(() => {
                const lead = document.querySelector('[data-time-lead="items"]');
                return { shown: Boolean(lead.offsetParent), inner: lead.scrollHeight - lead.clientHeight, thumbs: document.querySelectorAll('[data-action="choice"] [data-time-photo]').length, slot: Boolean([...document.querySelectorAll('[data-photo-group] [data-photo-slot]')].some(element => element.offsetParent)) };
            });
            // Panel nad možnostmi by ukazoval čtyři jména podruhé, na nízkém displeji přijde až s nápovědou
            assert.ok(look.inner <= 1, `${force}: panel se neposouvá uvnitř (${look.inner} px)`);
            assert.equal(look.shown, false, `${force}: jména jsou jen v možnostech`);
            // Obrázky u všech čtyř možností, nebo u žádné
            if (!data.time.rows.every(row => row.photo)) assert.equal(look.thumbs, 0, `${force}: jeden obrázek chybí, žádný se neukáže`);
            else {
                assert.equal(look.thumbs, 4, `${force}: obrázky jsou přímo u možností`);
                assert.ok(look.slot, `${force}: „i“ se zdroji obrázků je u možností`);
            }
            assert.ok(await overflow(tab) <= 1, `${force}: bez posouvání stránky`);
            assert.ok(data.question.choices.filter(choice => choice.detail).length >= 3, `${force}: popisy v možnostech`);
            await shot(tab, `cas-${force}-360-${colorScheme}`);
            await audit(tab, `otázka ${force} (360×640, ${colorScheme})`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    // Dlouhé slovo ve jméně nebo popisu (Rabíndranáth, Elektromagnetická) se vedle miniatury nerozdělí: všechny čtyři možnosti dostanou stejný
    // krok (data-krok). Možnosti jsou pevně dané, ať to nezáleží na náhodně vybrané otázce
    await t.test('dlouhá slova v možnostech s obrázkem: žádné se nerozdělí, všechny čtyři možnosti vypadají stejně, bez posouvání (360×640, 320×568, 390×780)', async () => {
        const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/souvislosti.json'), 'utf8'));
        const entries = [...index.people, ...index.dated].map(entry => ({ label: entry.t || entry.n, detail: [entry.ty, entry.by].filter(Boolean).join(' · ') }));
        const longest = (text) => Math.max(0, ...text.split(/[\s\-–·/]+/).map(word => [...word].length));
        const top = (key) => [...entries].sort((x, y) => longest(y[key]) - longest(x[key]) || y[key].length - x[key].length);
        const names = top('label');
        const details = top('detail');
        const short = { label: 'Homér', detail: 'básník' };
        // Čtyři nejdelší slova pohromadě, jedno dlouhé mezi krátkými, nejdelší popisy a případ, na kterém test 26. 12. 2026 napoprvé spadl
        const sets = [[{ label: 'Rabíndranáth Thákur', detail: 'spisovatel' }, short, short, short], [names[0], short, short, short]];
        for (let i = 0; i < 24; i += 4) sets.push(names.slice(i, i + 4));
        for (let i = 0; i < 8; i += 4) sets.push(details.slice(i, i + 4));
        for (const [width, height, colorScheme] of [[360, 640, 'light'], [320, 568, 'dark'], [390, 780, 'light']]) {
            // Obrázky jsou u všech čtyř možností, nebo u žádné: když vylosovaná otázka obrázky nemá, otevře se jiná
            let opened = null;
            for (let i = 0; i < 6; i++) {
                opened = await open({ width, height, colorScheme, topic: 'literatura', categories: ['spisovatele'], force: 'born' });
                if (await opened.tab.locator('[data-time-choices] [data-time-photo]').count() === 4) break;
                await opened.context.close();
                opened = null;
            }
            assert.ok(opened, 'otázka s obrázky');
            const { context, tab, problems } = opened;
            const { data } = await session(tab);
            for (const [number, set] of sets.entries()) {
                const look = await tab.evaluate((choices) => {
                    const boxes = [...document.querySelectorAll('[data-time-choices] [data-choice-text]')];
                    boxes.forEach((box, at) => {
                        box.textContent = choices[at].label;
                        const detail = document.createElement('span');
                        detail.className = 'mt-0.5 block text-[11px] font-semibold leading-tight text-slate-500 dark:text-slate-300';
                        detail.textContent = choices[at].detail;
                        box.append(detail);
                    });
                    window.MudrlantTime.mount(document.getElementById('app-content'));
                    const split = [];
                    const walker = document.createTreeWalker(document.querySelector('[data-time-choices]'), NodeFilter.SHOW_TEXT);
                    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                        for (const match of node.textContent.matchAll(/[^\s\-–·/[\]]{4,}/gu)) {
                            const range = document.createRange();
                            range.setStart(node, match.index);
                            range.setEnd(node, match.index + match[0].length);
                            if (new Set([...range.getClientRects()].filter(rect => rect.width > 0).map(rect => Math.round(rect.top))).size > 1) split.push(match[0]);
                        }
                    }
                    const buttons = [...document.querySelectorAll('[data-time-choices] > button')];
                    const styles = new Set(buttons.map(button => `${getComputedStyle(button).flexDirection} ${getComputedStyle(button).fontSize}`));
                    const wide = boxes.filter(box => box.getBoundingClientRect().right > box.closest('button').getBoundingClientRect().right).length;
                    return { split, styles: [...styles], wide, step: document.querySelector('[data-time-choices]').dataset.krok };
                }, set);
                const what = `${width}×${height}, ${set.map(item => item.label).join(' | ')} (krok ${look.step})`;
                assert.deepEqual(look.split, [], `rozdělené slovo: ${what}`);
                assert.equal(look.styles.length, 1, `stejný vzhled všech možností: ${what}`);
                assert.equal(look.wide, 0, `text v tlačítku: ${what}`);
                if (height > 600) assert.ok(await tab.evaluate(() => { const content = document.getElementById('app-content'); return content.scrollHeight - content.clientHeight; }) <= 1, `bez posouvání: ${what}`);
                if (number < 3) await shot(tab, `cas-dlouhe-${number}-${width}-${colorScheme}`);
            }
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    // Přání uživatele 26. 12. 2026: obrázek u možností jen tehdy, když ho mají všechny čtyři. Nenačtené obrázky zmizí celé (žádná ikona ani
    // prázdná plocha), jména jsou na střed a výška odpovědí se nezmění, i po další nápovědě
    await t.test('obrázky možností se nenačtou: zůstanou jen jména na střed a věta v panelu, nic neuskočí (360×640, 390×844)', async () => {
        for (const [width, height, colorScheme] of [[360, 640, 'light'], [390, 844, 'dark']]) {
            const scene = `${width}×${height}, ${colorScheme}`;
            let opened = null;
            for (let attempt = 0; attempt < 8 && !opened; attempt++) {
                const candidate = await open({ width, height, colorScheme, topic: 'historie', categories: ['osobnosti'], force: 'born', photos: false });
                if ((await session(candidate.tab)).data.time.rows.every(row => row.photo)) opened = candidate; else await candidate.context.close();
            }
            assert.ok(opened, `${scene}: otázka s obrázky v datech`);
            const { context, tab, problems } = opened;
            const state = () => tab.evaluate(() => ({
                photos: [...document.querySelectorAll('[data-time-photo]')].filter(element => element.getClientRects().length).length,
                infos: [...document.querySelectorAll('[data-photo-info]')].filter(element => element.getClientRects().length).length,
                note: [...document.querySelectorAll('[data-time-lead="items"] p')].some(p => p.getClientRects().length && /podle roku narození/.test(p.textContent)),
                lead: [...document.querySelectorAll('[data-time-lead="items"]')].some(lead => lead.offsetParent),
                off: Math.max(...[...document.querySelectorAll('[data-time-choices] > button')].map(button => {
                    const box = button.getBoundingClientRect();
                    const range = document.createRange();
                    range.selectNodeContents(button.querySelector('[data-choice-text]'));
                    const text = range.getBoundingClientRect();
                    return Math.abs((text.left + text.right) / 2 - (box.left + box.right) / 2);
                })),
                low: Math.min(...[...document.querySelectorAll('[data-time-choices] > button')].map(button => button.getBoundingClientRect().height))
            }));
            await tab.waitForFunction(() => 'bezObrazku' in document.querySelector('[data-time-choices]').dataset, null, { timeout: 20000 });
            const check = (look, when) => {
                assert.equal(look.photos + look.infos, 0, `${scene}, ${when}: žádné obrázky ani „i“`);
                assert.equal(look.lead, look.note, `${scene}, ${when}: v panelu věta`);
                assert.ok(look.off < 4, `${scene}, ${when}: jména na střed (${look.off} px)`);
                assert.ok(look.low >= 48, `${scene}, ${when}: výška tlačítek ${look.low} px`);
            };
            check(await state(), 'otázka');
            await shot(tab, `cas-bez-obrazku-${width}-${colorScheme}`);
            await audit(tab, `možnosti bez načtených obrázků (${scene})`);
            await tab.click('[data-action="hint"]');
            await tab.waitForTimeout(400);
            check(await state(), 'po nápovědě');
            await tab.click('[data-action="hint-tab"][data-step="text"]');
            await tab.waitForSelector('[data-time-lead="items"]');
            const back = await state();
            assert.ok(back.note, `${scene}: záložka Možnosti po nápovědě ukáže větu`);
            check(back, 'záložka Možnosti');
            assert.ok(await overflow(tab) <= 1, `${scene}: bez posouvání`);
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('ve variantě psaní jsou u Časových souvislostí možnosti (body jako u psaní, jako u číselných otázek)', async () => {
        const { context, tab, problems } = await open({ variant: 'typed', topic: 'hudba', categories: ['skladatele'], force: 'after' });
        const { data } = await session(tab);
        assert.equal(data.time.type, 'after');
        assert.match(data.question.title, /až po smrti této osobnosti\?$/);
        assert.equal(await tab.locator('#answer-input').count(), 0, 'bez pole pro psaní');
        assert.equal(await tab.locator('[data-action="choice"]').count(), 4);
        assert.match(await tab.textContent('#app-content'), /Za 6 bodů/);
        // Panel s osobností nahoře, možnosti pod ním (pole pro psaní nahoru kvůli klávesnici tu není)
        const lead = await tab.locator('[data-time-lead]').boundingBox();
        const choice = await tab.locator('[data-action="choice"]').first().boundingBox();
        assert.ok(lead.y < choice.y);
        assert.ok(await overflow(tab) <= 1);
        await shot(tab, 'cas-za-zivota-psani-360');
        await tab.click(`[data-action="choice"][data-index="${data.question.choices.findIndex(choice => choice.correct)}"]`);
        await tab.waitForSelector('[data-time-explain]');
        const round = (await session(tab)).round;
        assert.equal(round.correct, true);
        assert.equal(round.points, 6);
        assert.equal(round.typed, false, 'odpověď z možností (odznak za psaní se nepočítá)');
        assert.match(await tab.textContent('[data-time-explain]'), /po smrti/);
        assert.deepEqual(problems, []);
        await context.close();
    });

    await t.test('Kolik let bylo: čísla jako možnosti, vysvětlení s výpočtem', async () => {
        const { context, tab, problems } = await open({ topic: 'film', categories: ['filmy'], force: 'age' });
        const { data } = await session(tab);
        assert.equal(data.time.type, 'age');
        assert.match(data.question.title, /^Kolik let bylo (režisérovi|režisérce), když měl tento film premiéru\?$/);
        const labels = data.question.choices.map(choice => Number.parseInt(choice.label, 10));
        assert.deepEqual([...labels].sort((a, b) => a - b), labels, 'věky vzestupně');
        assert.ok(labels.every((value, i) => i === 0 || value - labels[i - 1] >= 5));
        assert.ok(await overflow(tab) <= 1);
        await tab.click('[data-action="give-up"]');
        await tab.waitForSelector('[data-time-explain]');
        assert.match(await tab.textContent('[data-time-explain]'), /\d{4} − \d{4} = \d+/);
        await shot(tab, 'cas-vek-vysledek-360');
        assert.deepEqual(problems, []);
        await context.close();
    });

    // Chyba z 22. 12. 2026 (Kvíz dne, Řehoř XIII.): miniatura osobnosti v obalu pro „i“ neměla rozměr, fotka nebyla vidět a „i“ leželo
    // přes první písmeno jména. Fotka má rozměr, „i“ je jen v jejím rohu a nepřekryje žádný text; nenačtená fotka ukáže ikonu bez „i“
    await t.test('Osobnost s fotkou: fotka vidět, „i“ v rohu fotky mimo text (360×640, 390×780, 412×915, světlý i tmavý)', async () => {
        const geometry = (tab) => tab.evaluate(() => {
            const box = (rect) => ({ left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height });
            const lead = document.querySelector('[data-time-lead="subject"]');
            const thumb = lead.querySelector('[data-time-photo]');
            const info = lead.querySelector('[data-photo-info]');
            const dot = info && !info.classList.contains('hidden') ? info.firstElementChild : null;
            // Řádky textu (jméno, popis, poznámka): skutečné obdélníky písmen, ne celé odstavce
            const texts = Array.from(lead.querySelectorAll('p')).filter(p => p.offsetParent && p.textContent.trim()).flatMap(p => {
                const range = document.createRange();
                range.selectNodeContents(p);
                return Array.from(range.getClientRects()).filter(rect => rect.width > 0).map(rect => ({ text: p.textContent.trim(), ...box(rect) }));
            });
            return { thumb: box(thumb.getBoundingClientRect()), background: thumb.style.backgroundImage, dot: dot ? box(dot.getBoundingClientRect()) : null, texts };
        });
        const overlaps = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
        for (const [width, height] of [[360, 640], [390, 780], [412, 915]]) {
            for (const colorScheme of ['light', 'dark']) {
                const scene = `${width}×${height}, ${colorScheme}`;
                let opened = null;
                for (let attempt = 0; attempt < 5 && !opened; attempt++) {
                    const candidate = await open({ width, height, colorScheme });
                    if ((await session(candidate.tab)).data.time.subject.photo) opened = candidate; else await candidate.context.close();
                }
                assert.ok(opened, `${scene}: osobnost s fotkou`);
                const { context, tab, problems } = opened;
                await tab.waitForSelector('[data-time-lead="subject"] [data-photo-info]:not(.hidden)', { timeout: 15000 });
                const found = await geometry(tab);
                assert.ok(found.thumb.width >= 40 && found.thumb.height >= 40, `${scene}: fotka má rozměr (${found.thumb.width} × ${found.thumb.height})`);
                assert.match(found.background, /upload\.wikimedia\.org/, `${scene}: fotka jako pozadí`);
                assert.ok(found.dot, `${scene}: „i“ vidět`);
                assert.ok(found.dot.left >= found.thumb.left - 1 && found.dot.right <= found.thumb.right + 1 && found.dot.top >= found.thumb.top - 1 && found.dot.bottom <= found.thumb.bottom + 1, `${scene}: „i“ v rohu fotky`);
                assert.ok(found.texts.length >= 2, `${scene}: jméno a popis`);
                for (const text of found.texts) assert.ok(!overlaps(found.dot, text), `${scene}: „i“ přes text „${text.text}“`);
                await shot(tab, `cas-osobnost-${width}-${colorScheme}`);
                await audit(tab, `osobnost s fotkou (${scene})`);
                assert.deepEqual(problems, []);
                await context.close();
            }
        }
    });

    await t.test('Osobnost s fotkou, která se nenačte: místo prázdné plochy ikona, žádné „i“ (360×640 světlý, 412×915 tmavý)', async () => {
        for (const [width, height, colorScheme] of [[360, 640, 'light'], [412, 915, 'dark']]) {
            const scene = `${width}×${height}, ${colorScheme}`;
            let opened = null;
            for (let attempt = 0; attempt < 5 && !opened; attempt++) {
                const candidate = await open({ width, height, colorScheme, photos: false });
                if ((await session(candidate.tab)).data.time.subject.photo) opened = candidate; else await candidate.context.close();
            }
            assert.ok(opened, `${scene}: osobnost s fotkou v datech`);
            const { context, tab, problems } = opened;
            await tab.waitForSelector('[data-time-lead="subject"] [data-time-nophoto].contents', { timeout: 15000 });
            const state = await tab.evaluate(() => {
                const lead = document.querySelector('[data-time-lead="subject"]');
                const fallback = lead.querySelector('[data-time-nophoto]').firstElementChild.getBoundingClientRect();
                return {
                    infos: lead.querySelectorAll('[data-photo-info]').length,
                    host: lead.querySelector('[data-photo-host]').getBoundingClientRect().width,
                    fallback: { width: fallback.width, height: fallback.height },
                    icon: Boolean(lead.querySelector('[data-time-nophoto] svg'))
                };
            });
            assert.equal(state.infos, 0, `${scene}: bez „i“`);
            assert.equal(state.host, 0, `${scene}: prázdná plocha po fotce skrytá`);
            assert.ok(state.fallback.width >= 40 && state.fallback.height >= 40 && state.icon, `${scene}: ikona místo fotky`);
            await shot(tab, `cas-osobnost-bez-fotky-${width}-${colorScheme}`);
            await audit(tab, `osobnost bez načtené fotky (${scene})`);
            // Chyby načtení obrázků (zrušené požadavky) nejsou chyby stránky ani CSP
            assert.deepEqual(problems, []);
            await context.close();
        }
    });

    await t.test('Kvíz dne (od 14. 11. 2026): Časová souvislost na pozici ze semínka dne, jen s výběrem, s vysvětlením', async () => {
        const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 640 } });
        await context.addInitScript((values) => {
            if (sessionStorage.getItem('seeded')) return;
            sessionStorage.setItem('seeded', '1');
            for (const [key, value] of Object.entries(values)) localStorage.setItem(key, key === 'mudrlant.variant' ? value : JSON.stringify(value));
        }, { 'mudrlant.account': 'host', 'mudrlant.variant': 'typed', 'mudrlant.tutorial': { how: 'done' }, 'mudrlant.tips': { off: true } });
        await context.route(/^https:\/\//, route => {
            const url = new URL(route.request().url());
            if (url.hostname === 'cs.wikipedia.org') return route.fulfill({ json: { query: { pages: {} } } });
            if (url.hostname === 'upload.wikimedia.org') return route.fulfill({ contentType: 'image/webp', body: PHOTO });
            return route.abort();
        });
        const tab = await context.newPage();
        const problems = [];
        tab.on('pageerror', error => problems.push(error.message));
        tab.on('console', message => { if (/Content Security Policy|Uncaught/i.test(message.text())) problems.push(message.text()); });
        await tab.clock.setFixedTime(new Date('2026-11-20T10:00:00Z'));
        await tab.goto(`${origin}/`);
        await tab.waitForSelector('#dnes-all', { timeout: 30000 });
        await nav.dnesGame(tab, 'quiz');
        await tab.waitForSelector('#quiz-intro');
        await tab.click('[data-action="quiz-start"]');
        let found = null;
        for (let index = 0; index < 10 && !found; index++) {
            await tab.waitForSelector('[data-action="choice"]', { timeout: 60000 });
            const { data } = await session(tab);
            if (data.question.type === 'time') { found = { index, data }; break; }
            await tab.click('[data-action="choice"][data-index="0"]');
            await tab.waitForSelector('[data-action="next"]');
            await tab.click('[data-action="next"]');
        }
        assert.ok(found, 'v Kvízu dne je Časová souvislost');
        assert.ok(found.index >= 2, 'ne mezi prvními dvěma (nejsnazšími) otázkami');
        assert.equal(await tab.locator('#answer-input').count(), 0, 'jen výběr z možností');
        assert.ok(await overflow(tab) <= 1, 'otázka Kvízu dne bez posouvání');
        await shot(tab, 'cas-kviz-dne-360');
        await tab.click(`[data-action="choice"][data-index="${found.data.question.choices.findIndex(choice => choice.correct)}"]`);
        await tab.waitForSelector('[data-time-explain]');
        const quiz = await read(tab, 'mudrlant.dailyQuiz');
        const attempt = quiz.attempt || quiz;
        const result = (attempt.results || [])[found.index];
        assert.ok(result && result.correct && result.points === 4, 'v Kvízu dne nejvýš 4 body');
        assert.deepEqual(problems, []);
        await context.close();
    });
});

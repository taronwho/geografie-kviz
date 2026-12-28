// Karetní duel: hraní přetažením (duel-tahani-ui.js, docs/sovicka/85-karetni-duel.md oddíl 85.30) skutečnými dotyky v prohlížeči.
// Karta na pole, Pomůcka na cíl, útok šipkou, puštění mimo, zrušený dotyk, dva prsty, listování rukou, výběr cíle po položení
// a jednorázová ukázka gesta. Rozhodování bez obrazovky hlídá tests/duel-tahani.test.js. Potřebuje Playwright (viz tests/e2e.test.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const Duel = require('../duel.js');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const SHOTS = process.env.SHOTS_DIR || '';
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const shot = async (tab, name) => { if (SHOTS) await tab.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };

// Můj tah v zadané pozici
// hurt: { druh: výdrž } = tvorové, kterým zbývá jen pár životů
const position = ({ mine = [], their = [], hand = [], mana = 6, hurt = {} }) => (st0) => {
    let st = P.toMain(st0);
    st.p.forEach(p => { p.board = []; p.hand = []; p.secrets = []; });
    for (const id of mine) st = Duel.place(st, 0, { id }, { ready: true }).state;
    for (const id of their) st = Duel.place(st, 1, { id }, { ready: true }).state;
    for (const id of hand) st = Duel.giveCard(st, 0, { id }).state;
    for (const c of [...st.p[0].board, ...st.p[1].board]) if (hurt[c.id]) c.h = hurt[c.id];
    st.n = [4, 3];
    st.p[0].mana = mana; st.p[0].cap = mana; st.p[0].hp = 18; st.p[1].hp = 15;
    return st;
};
const HAND = '[data-du="ruka"]';
const FIELD = '[data-du="pole"]';
const FOE_FIELD = '[data-du-board="1"]';

// Otevřená hra s prstem: finger.down/move/up/cancel posílá skutečné dotyky, u(…) najde číslo karty nebo tvora
const table = async (browser, pos, options = {}) => {
    const nest = P.nestOf(6);
    const save = P.gameSave(nest, { change: position(pos) });
    if (options.tips) save.tips = options.tips;
    const page = await P.open(browser, { viewport: { width: 390, height: 780 }, nest, save, ...options });
    const { tab, context } = page;
    await P.openDuel(tab);
    await tab.waitForSelector('.du-h');
    await tab.waitForFunction(() => !document.querySelector('.du').dataset.locked);
    const cdp = await context.newCDPSession(tab);
    const points = new Map();
    const send = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...points].map(([id, p]) => ({ id, ...p })) });
    const finger = {
        down: (x, y, id = 1) => { points.set(id, { x, y }); return send('touchStart'); },
        // Pohyb po krocích jako skutečný prst
        move: async (x, y, id = 1, steps = 6) => { const a = points.get(id); for (let i = 1; i <= steps; i++) { points.set(id, { x: a.x + (x - a.x) * i / steps, y: a.y + (y - a.y) * i / steps }); await send('touchMove'); } await tab.waitForTimeout(60); },
        // touchEnd zvedne všechny prsty, jeden z více se zvedne tím, že v dalším pohybu chybí
        up: (id = 1) => { points.delete(id); return send(points.size ? 'touchMove' : 'touchEnd'); },
        cancel: () => { points.clear(); return send('touchCancel'); }
    };
    const state = async () => (await P.saved(tab)).game.st;
    const u = async (side, id) => { const st = await state(); return (side === 'ruka' ? st.p[0].hand : st.p[side].board).find(c => c.id === id).u; };
    // Poloha až po dojetí: karty v ruce se při změně počtu ještě chvíli posouvají
    const box = (selector) => tab.evaluate(async s => { const el = document.querySelector(s); await Promise.all(el.getAnimations().map(a => a.finished.catch(() => {}))); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, top: r.top, bottom: r.bottom }; }, selector);
    const card = async (id) => box(`.du-h[data-u="${await u('ruka', id)}"]`);
    const unit = async (side, id) => box(`.du-c[data-u="${await u(side, id)}"]`);
    // Hra dopřehrála akci a nic po tahu nezůstalo viset
    const calm = async () => {
        await tab.waitForFunction(() => { const d = document.querySelector('.du'); return d && !d.dataset.locked && !d.dataset.tah && !document.querySelector('.du-tah, .du-fly, .du-slot, .du-away, .du-hot'); }, null, { timeout: 20000 });
        return state();
    };
    const drag = async (from, to, { release = true } = {}) => { await finger.down(from.x, from.y); await finger.move(to.x, to.y); if (release) await finger.up(); };
    const panel = () => tab.$eval('[data-du-panel]', el => el.textContent.trim());
    // Věta pro čtečku je stejná jako v panelu a na rozdíl od něj po chvíli nezmizí
    const said = () => tab.$eval('[data-du-live]', el => el.textContent.trim());
    return { ...page, finger, state, u, box, card, unit, calm, drag, panel, said };
};
const ids = (list) => list.map(c => c.id);

test('Duel tažením: karta na pole a útok šipkou na třech velikostech telefonu, i bez pohybu', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const [width, height, reducedMotion, colorScheme] of [[360, 640, 'no-preference', 'light'], [390, 780, 'reduce', 'dark'], [412, 915, 'no-preference', 'light']]) {
        const name = `${width}x${height}`;
        const g = await table(browser, { mine: ['kachna', 'labut'], their: ['sykora', 'vrabec'], hand: ['vrabec', 'louka', 'ostruzini', 'sisky', 'kalous', 'vyr'] }, { viewport: { width, height }, reducedMotion, colorScheme });
        const { tab } = g;
        const field = await g.box(FIELD);
        const u = await g.u('ruka', 'kalous');
        await g.drag(await g.card('kalous'), { x: width / 2, y: field.y + 40 }, { release: false });
        // Během tahu: karta je v prstech, její místo v ruce je prázdné, pole svítí a řada uhnula
        const now = await tab.evaluate((u) => {
            const card = document.querySelector('.du-tah').getBoundingClientRect();
            return { tah: document.querySelector('.du').dataset.tah, over: document.querySelector('.du').dataset.over, away: getComputedStyle(document.querySelector(`.du-h[data-u="${u}"]`)).opacity, gap: document.querySelector('[data-du="pole"]').dataset.gap, slot: Boolean(document.querySelector('.du-slot-field')), foe: Number(getComputedStyle(document.querySelector('[data-du-board="1"] .du-c > .dk')).opacity), bottom: card.bottom, scroll: [window.scrollX, window.scrollY] };
        }, u);
        assert.deepEqual({ tah: now.tah, over: now.over, away: now.away, gap: now.gap, slot: now.slot, scroll: now.scroll }, { tah: 'field', over: '1', away: '0', gap: '1', slot: true, scroll: [0, 0] }, name);
        assert.ok(now.foe < 0.95, `${name}: soupeřovo pole ztmavlo`);
        assert.ok(now.bottom < field.y + 60, `${name}: karta je nad prstem, ne pod ním`);
        await shot(tab, `tazeni-pole-${name}`);
        await g.finger.up();
        let st = await g.calm();
        assert.deepEqual(ids(st.p[0].board), ['kachna', 'labut', 'kalous'], name);
        assert.deepEqual(ids(st.p[0].hand), ['vrabec', 'louka', 'ostruzini', 'sisky', 'vyr'], name);
        // Prostředí na pařez, Lest na své místo, Pomůcka na soupeřova tvora
        await g.drag(await g.card('louka'), await g.box('[data-du="stred"]'));
        st = await g.calm();
        assert.equal(st.env && st.env.id, 'louka', name);
        const before = st.p[1].board.find(c => c.id === 'vrabec').h;
        await g.drag(await g.card('sisky'), await g.unit(1, 'vrabec'));
        st = await g.calm();
        const hit = st.p[1].board.find(c => c.id === 'vrabec');
        assert.ok(!hit || hit.h < before, name);
        assert.ok(!ids(st.p[0].hand).includes('sisky'), name);
        // Útok: šipka z Labutě, soupeřův tvor pod prstem svítí
        const foeHp = st.p[1].hp;
        const victim = await g.unit(1, 'sykora');
        await g.drag(await g.unit(0, 'labut'), victim, { release: false });
        assert.deepEqual(await tab.evaluate(() => ({ tah: document.querySelector('.du').dataset.tah, arrow: Boolean(document.querySelector('.du-arrow-head')), hot: document.querySelectorAll('.du-hot').length })), { tah: 'utok', arrow: true, hot: 1 }, name);
        await shot(tab, `tazeni-utok-${name}`);
        await g.finger.up();
        st = await g.calm();
        assert.ok(!st.p[1].board.some(c => c.id === 'sykora') || st.p[1].board.find(c => c.id === 'sykora').h < 3, name);
        // Útok na hrdinu
        await g.drag(await g.unit(0, 'kachna'), await g.box('[data-du-hero="1"]'));
        st = await g.calm();
        assert.ok(st.p[1].hp < foeHp, name);
        assert.deepEqual(g.problems, [], name);
        await g.context.close();
    }
});

test('Duel tažením: co zahrát nejde, vrátí se do ruky a hra se nezmění', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const g = await table(browser, { mine: ['kachna', 'labut'], their: ['pustik', 'sykora'], hand: ['kalous', 'vitaminy', 'fenix', 'louka'], mana: 4 });
    const { tab, finger } = g;
    const start = JSON.stringify(await g.state());
    const same = async (what) => { assert.equal(JSON.stringify(await g.calm()), start, what); assert.equal(await tab.$$eval('.du-h', list => list.filter(el => getComputedStyle(el).opacity === '1').length), 4, `${what}: v ruce jsou vidět všechny karty`); };
    const field = await g.box(FIELD);
    // Puštění na soupeřovo pole, zpátky nad ruku a Pomůcky na soupeřova tvora
    await g.drag(await g.card('kalous'), await g.box(FOE_FIELD));
    await same('tvor na soupeřově poli');
    const home = await g.card('kalous');
    await g.drag(home, { x: field.x, y: field.y }, { release: false });
    await finger.move(home.x, home.y);
    await finger.up();
    await same('karta vrácená nad ruku');
    await g.drag(await g.card('vitaminy'), await g.unit(1, 'sykora'));
    assert.match(await g.said(), /použít nejde/);
    await same('Pomůcka na špatného tvora');
    // Málo luceren: karta se nezvedne a věta řekne proč
    await g.drag(await g.card('fenix'), field, { release: false });
    assert.equal(await tab.$('.du-tah'), null);
    assert.match(await g.said(), /chybí 1 lucerna/);
    await finger.up();
    await same('málo luceren');
    // Hlídka: útok kolem ní neprojde
    await g.drag(await g.unit(0, 'kachna'), await g.unit(1, 'sykora'));
    assert.match(await g.said(), /Hlíd/);
    await same('útok kolem Hlídky');
    // Šipka puštěná do prázdna jen zmizí
    await g.drag(await g.unit(0, 'kachna'), { x: 30, y: field.top - 30 });
    await same('útok do prázdna');
    // Zrušený dotyk (gesto Zpět, hovor) a otočení displeje uprostřed tahu
    await g.drag(await g.card('kalous'), field, { release: false });
    assert.ok(await tab.$('.du-tah'));
    await finger.cancel();
    await same('zrušený dotyk');
    await g.drag(await g.card('kalous'), field, { release: false });
    await tab.setViewportSize({ width: 392, height: 760 });
    await tab.waitForFunction(() => !document.querySelector('.du-tah'));
    await finger.up();
    await same('změna velikosti displeje');
    // Dva prsty: druhá karta se nezvedne a druhý prst nic nezahraje
    const other = await g.card('vitaminy');
    await g.drag(await g.card('kalous'), field, { release: false });
    await finger.down(other.x, other.y, 2);
    await finger.move(field.x, field.y, 2);
    assert.equal(await tab.$$eval('.du-tah', list => list.length), 1);
    await finger.up(2);
    assert.ok(await tab.$('.du-tah'), 'první karta je pořád v prstech');
    await finger.up(1);
    const st = await g.calm();
    assert.deepEqual(ids(st.p[0].hand), ['vitaminy', 'fenix', 'louka']);
    assert.deepEqual(ids(st.p[0].board), ['kachna', 'labut', 'kalous']);
    assert.deepEqual(g.problems, []);
    await g.context.close();
});

test('Duel tažením: listování rukou, klepnutí jako druhá cesta, výběr cíle po položení a ukázka gesta jen jednou', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const g = await table(browser, { mine: ['kachna', 'labut'], their: ['sykora'], hand: ['kalous', 'kos', 'louka', 'vrabec'] }, { tips: {} });
    const { tab, finger } = g;
    // Ukázka gesta: jednou, první dotyk ji ukončí a hra se nezmění
    // Text se přečte ve chvíli, kdy je vidět: ukázka po pár vteřinách sama zmizí a na vytíženém stroji by ji druhý dotaz nezastihl
    const demo = await tab.waitForFunction(() => { const el = document.querySelector('.du-ukazka-text'); return el && el.innerText.trim() ? el.innerText.replace(/\s+/g, ' ').trim() : null; });
    assert.equal(await demo.jsonValue(), 'Přetáhni kartu do pole');
    assert.equal((await P.saved(tab)).tips.tazeni, 1);
    const start = JSON.stringify(await g.state());
    await tab.touchscreen.tap(195, 320);
    await tab.waitForFunction(() => !document.querySelector('.du-ukazka-text, .du-ukazka, .du-ukazka-ruka, .du-slot'));
    assert.equal(JSON.stringify(await g.state()), start);
    // Listování: tah do strany po ruce, karta pod prstem vykoukne a po puštění je vybraná
    const a = await g.card('kalous');
    const b = await g.card('louka');
    await g.drag(a, { x: b.x, y: a.y }, { release: false });
    assert.equal(await tab.$eval('.du-peek', el => Number(el.dataset.u)), await g.u('ruka', 'louka'));
    await finger.up();
    assert.equal(await tab.$eval('.du-h.du-sel', el => Number(el.dataset.u)), await g.u('ruka', 'louka'));
    assert.ok(await tab.$('[data-duel-act="use"]'), 'vybraná karta má tlačítko Zahrát');
    // Klepnutí dál vybírá a tlačítko hraje
    const c = await g.card('kalous');
    await tab.touchscreen.tap(c.x, c.y);
    // Klepnutí (událost click) prohlížeč pošle až po zvednutí prstu, na vytíženém stroji o chvíli později
    await tab.waitForFunction(u => { const el = document.querySelector('.du-h.du-sel'); return el && Number(el.dataset.u) === u; }, await g.u('ruka', 'kalous'), { timeout: 5000 });
    await tab.click('[data-duel-act="use"]');
    let st = await g.calm();
    assert.deepEqual(ids(st.p[0].board), ['kachna', 'labut', 'kalous']);
    // Kos působí na vlastního tvora: položí se, počká na výběr cíle, jiný výběr ho vrátí
    const field = await g.box(FIELD);
    await g.drag(await g.card('kos'), field);
    await tab.waitForSelector('.du-tah-ceka');
    assert.equal(await tab.$$eval('.du-c.du-target-own', list => list.length), 3);
    assert.match(await g.panel(), /Klepni na svého tvora/);
    assert.deepEqual(ids((await g.state()).p[0].board), ['kachna', 'labut', 'kalous'], 'zahraje se až s cílem');
    await shot(tab, 'tazeni-ceka-na-cil');
    const d = await g.card('vrabec');
    await tab.touchscreen.tap(d.x, d.y);
    await tab.waitForFunction(() => !document.querySelector('.du-tah, .du-away'));
    await tab.touchscreen.tap(d.x, d.y);
    await g.drag(await g.card('kos'), field);
    await tab.waitForSelector('.du-tah-ceka');
    const target = await g.unit(0, 'labut');
    const hp = (await g.state()).p[0].board.find(x => x.id === 'labut').h;
    await tab.touchscreen.tap(target.x, target.y);
    st = await g.calm();
    assert.deepEqual(ids(st.p[0].board), ['kachna', 'labut', 'kalous', 'kos']);
    assert.equal(st.p[0].board.find(x => x.id === 'labut').h, hp + 1);
    // Myší to jde stejně a klepnutí, které prohlížeč pošle po puštění, nic nevybere
    const m = await g.card('louka');
    const mid = await g.box('[data-du="stred"]');
    await tab.mouse.move(m.x, m.y);
    await tab.mouse.down();
    await tab.mouse.move(m.x, m.y - 40, { steps: 4 });
    await tab.mouse.move(mid.x, mid.y, { steps: 6 });
    assert.equal(await tab.$eval('.du', el => el.dataset.tah), 'mid');
    await tab.mouse.up();
    st = await g.calm();
    assert.equal(st.env && st.env.id, 'louka');
    assert.equal(await tab.$('.du-sel'), null);
    // Podržení na místě dál ukáže celou kartu
    const e = await g.card('vrabec');
    await finger.down(e.x, e.y);
    await tab.waitForSelector('[data-du-modal] > *', { timeout: 5000 });
    await finger.up();
    assert.equal(await tab.$('.du-tah'), null);
    assert.deepEqual(g.problems, []);
    await g.context.close();
});

test('Duel: plovoucí čísla se nepřekrývají se sousedním tvorem a nejsou uříznutá okrajem displeje', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const g = await table(browser, { mine: ['kachna', 'labut', 'kalous', 'vyr'], their: ['kos'], hand: ['vitaminy', 'louka'] }, { viewport: { width: 360, height: 640 }, tempo: 1 });
    const { tab } = g;
    // Měří se rozvržení bez právě běžící animace, zvětšení při naskočení je 1,22
    const pops = async (count) => {
        await tab.waitForFunction(n => document.querySelectorAll('.du-pop').length >= n, count, { timeout: 20000 });
        return tab.$$eval('.du-pop', list => list.map(el => ({ text: el.innerText.trim().replace(/\s+/g, ' '), x: el.offsetLeft, w: el.offsetWidth })).sort((a, b) => a.x - b.x));
    };
    await g.drag(await g.card('vitaminy'), await g.unit(0, 'kachna'));
    const buff = await pops(2);
    assert.deepEqual(buff.map(p => p.text), ['+1 útok +1 výdrž', '+1 útok +1 výdrž']);
    assert.ok(buff[0].x + buff[0].w / 2 <= buff[1].x - buff[1].w / 2, `popisky sousedů se překrývají ${JSON.stringify(buff)}`);
    await g.calm();
    await tab.waitForFunction(() => !document.querySelector('.du-pop'));
    await g.drag(await g.unit(0, 'labut'), await g.box('[data-du-hero="1"]'));
    const [hit] = await pops(1);
    assert.match(hit.text, /^−\d výdrž[eí]?$/);
    assert.ok(hit.x - hit.w * 0.61 >= 0, `číslo u hrdiny je uříznuté ${JSON.stringify(hit)}`);
    await g.calm();
    assert.deepEqual(g.problems, []);
    await g.context.close();
});

test('Duel: popisek Poražený stojí celou dobu nad poraženým a řada se posune až potom, i při dvou poražených najednou', { skip }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    for (const reducedMotion of ['no-preference', 'reduce']) {
        const g = await table(browser, { mine: ['sycek', 'sykora', 'kos'], their: ['vrabec', 'brhlik', 'holub'], hand: ['vichrice'], hurt: { sykora: 1, brhlik: 1, vrabec: 2 } }, { viewport: { width: 360, height: 640 }, tempo: 1, reducedMotion });
        const { tab } = g;
        // Každý snímek: kde stojí tvorové (v rozvržení plochy, bez otřesu) a nad kým zrovna visí popisek
        const watch = () => tab.evaluate(() => {
            const seen = [];
            window.__seen = seen;
            const base = document.querySelector('[data-du-fx]').getBoundingClientRect.bind(document.querySelector('[data-du-fx]'));
            const step = () => {
                if (window.__seen !== seen) return;
                const o = base();
                const at = (el) => { const r = el.getBoundingClientRect(); return Math.round((r.left - o.left + r.width / 2) * 10) / 10; };
                const row = Object.fromEntries([...document.querySelectorAll('.du-c[data-u]')].map(el => [el.dataset.u, at(el)]));
                seen.push({ row, pops: [...document.querySelectorAll('.du-pop')].filter(el => /Poražen/.test(el.textContent)).map(el => parseFloat(el.style.left)) });
                requestAnimationFrame(step);
            };
            step();
        });
        // Tvorové u v místech from a zůstali na místě ve všech snímcích s popiskem
        const check = async (dead, others, what) => {
            const seen = await tab.evaluate(() => { const list = window.__seen; window.__seen = null; return list; });
            const from = seen[0].row;
            const shown = seen.filter(s => s.pops.length);
            assert.ok(shown.length > 5, `${what}: popisek je vidět, snímků ${shown.length}`);
            assert.equal(Math.max(...shown.map(s => s.pops.length)), dead.length, `${what}: popisků`);
            for (const s of shown) {
                for (const x of s.pops) assert.ok(dead.some(u => Math.abs(from[u] - x) < 3), `${what}: popisek stojí na ${x}, poražení na ${dead.map(u => from[u])}`);
                for (const u of others) assert.ok(Math.abs(s.row[u] - from[u]) < 3, `${what}: tvor ${u} se s popiskem na ploše posunul z ${from[u]} na ${s.row[u]}`);
            }
            const last = seen[seen.length - 1].row;
            assert.ok(others.some(u => Math.abs(last[u] - from[u]) > 10), `${what}: řada se nakonec srovnala`);
        };
        const u = {};
        for (const [side, id] of [[0, 'sycek'], [0, 'sykora'], [0, 'kos'], [1, 'vrabec'], [1, 'brhlik'], [1, 'holub']]) u[id] = await g.u(side, id);
        // Výměna útoků: padnou oba, každý ve své řadě
        const [a, b] = [await g.unit(0, 'sykora'), await g.unit(1, 'brhlik')];
        await watch();
        await g.drag(a, b);
        let st = await g.calm();
        await tab.waitForTimeout(400);
        assert.deepEqual([ids(st.p[0].board), ids(st.p[1].board)], [['sycek', 'kos'], ['vrabec', 'holub']]);
        await check([u.sykora, u.brhlik], [u.sycek, u.kos, u.vrabec, u.holub], `výměna (${reducedMotion})`);
        // Zásah všem: padne jeden, druhý zraněný zůstane
        const [card, field] = [await g.card('vichrice'), await g.box(FIELD)];
        await watch();
        await g.drag(card, field);
        st = await g.calm();
        await tab.waitForTimeout(400);
        assert.deepEqual(ids(st.p[1].board), ['holub']);
        await check([u.vrabec], [u.holub], `zásah všem (${reducedMotion})`);
        assert.deepEqual(g.problems, []);
        await g.context.close();
    }
});

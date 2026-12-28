// Karetní duel proti lidem (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.21): dvě okna aplikace proti skutečné logice funkce duel nad
// databází v paměti (tests/duel-lide-prohlizec.js). Pozvánka, celá partie, obrazovka čekajícího podle 98.8, obnovení stránky, výpadek,
// druhé zařízení a vzdání. Obrazovky se vejdou na 360×640 i 390×780, světle i tmavě. Snímky: SHOTS_DIR=složka.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const P = require('./duel-prohlizec.js');
const W = require('./duel-lide-prohlizec.js');
const { nav } = W;

let chromium = null;
try { ({ chromium } = require('playwright')); } catch (e) {}
const skip = !chromium && 'Playwright není nainstalovaný';
const launch = () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const { KAREL, JANA, SHOTS, looks, giveUp } = W;
const glue = (text) => text.replace(/\u00a0/g, ' ');

test('Duel proti lidem: kdo ho nemá povolený, nic nevidí a nic se mu nestáhne', { skip, timeout: 120000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [KAREL], { access: [W.B] });
    const [{ tab, requests, problems }] = w.windows;
    await P.openDuel(tab);
    await tab.waitForSelector('[data-duel="vyber"]');
    await tab.waitForTimeout(1200);
    assert.equal(await tab.$$eval('[data-duel-act="tab"]', list => list.length), 0, 'jen boti, bez záložek');
    assert.equal(await tab.$$eval('[data-duel-act="foe"]', list => list.length), 9);
    assert.deepEqual(requests.filter(file => /duel-(lide|server|verze)/.test(file)), []);
    // Dlaždice se ptá na pozvánky a duel při otevření na přístup, po odmítnutí už nic (98.31)
    assert.ok(w.calls.length >= 1 && w.calls.length <= 2 && w.calls.every(call => call === '0:duel_home'), w.calls.join(', '));
    assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.duelLide')), null);
    assert.deepEqual(problems, []);
});

test('Duel proti lidem: pozvánka a celá partie ve dvou oknech až do výsledku, i s obnovením stránky uprostřed', { skip, timeout: 420000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [KAREL, JANA]);
    const tabs = w.windows.map(x => x.tab);
    const hra = await W.startGame(w, {
        lide: (tab) => looks(tab, 'lide'), balicek: (tab) => looks(tab, 'balicek'), ceka: (tab) => looks(tab, 'ceka'), pozvanka: (tab) => looks(tab, 'pozvanka'), chysta: (tab) => looks(tab, 'chysta')
    });
    assert.equal(hra.status, 'hraje');
    let steps = 0;
    let quiet = Date.now();
    let reloaded = 0;
    const foeCards = new Set(); // vlastní karty soupeře, které hráč na poli viděl
    for (;;) {
        const now = await Promise.all(tabs.map(W.wants));
        if (now[0] === 'konec' && now[1] === 'konec') break;
        assert.ok(Date.now() - quiet < 60000, `hra stojí (${now.join(', ')}, krok ${steps})`);
        const i = now.findIndex(x => x && x !== 'konec');
        if (i < 0) { await tabs[0].waitForTimeout(50); continue; }
        // Jeden z hráčů uprostřed hry obnoví stránku, jednou když je na tahu a jednou když čeká: vrátí se do hry sám
        if ((steps === 12 && now[i] === 'hra') || (steps > 20 && reloaded === 1)) {
            const at = reloaded ? 1 - i : i;
            reloaded += 1;
            await tabs[at].reload();
            await tabs[at].waitForSelector('.du', { timeout: 20000 });
            quiet = Date.now();
            if (at === i) continue;
        } else if (steps === 12 && !reloaded) steps -= 1;
        // Zahraná karta soupeře má jeho styl (karta z alba), ne jen náhradní obrázek (hlášení uživatele 28. 12. 2026)
        if (now[i] === 'hra') {
            await tabs[i].waitForFunction(() => [...document.querySelectorAll('.du-c [data-alb$="|soupere"]')].every(el => el.querySelector('.dk-alb') || el.closest('.du-c-vejce')), null, { timeout: 8000 });
            for (const key of await tabs[i].$$eval('.du-c [data-alb$="|soupere"]', list => list.map(el => el.dataset.alb))) foeCards.add(key);
            if (W.SHOTS && foeCards.size) await tabs[i].screenshot({ path: `${W.SHOTS}/karty-soupere-${foeCards.size}.png` });
        }
        await W.play(tabs[i], now[i], { good: steps % 4 !== 0 }).catch(async (error) => { if (await W.wants(tabs[i]) === now[i]) throw error; }); // čas mezitím vypršel
        steps += 1;
        quiet = Date.now();
    }
    assert.equal(reloaded, 2);
    assert.ok(foeCards.size > 0, 'vlastní karty soupeře jsou na poli vidět');
    assert.ok(steps > 20, `kroků ${steps}`);
    const results = await Promise.all(tabs.map(tab => tab.getAttribute('[data-duel-result]', 'data-duel-result')));
    assert.equal(hra.status, 'konec');
    assert.deepEqual([...results].sort(), hra.win === -1 ? ['draw', 'draw'] : ['loss', 'win']);
    if (hra.win >= 0) assert.equal(results[hra.players[hra.win].uid === W.A ? 0 : 1], 'win', 'vyhrál ten, koho určil server');
    // Oba telefony počítaly celou dobu stejně jako server a odměna přišla jednou oběma
    assert.deepEqual(await Promise.all(tabs.map(tab => tab.evaluate(() => window.__opravy || 0))), [0, 0]);
    for (const [i, tab] of tabs.entries()) {
        await tab.waitForFunction(() => JSON.parse(localStorage.getItem('mudrlant.duelXp') || 'null'), null, { timeout: 8000 });
        const xp = { win: 100, draw: 50, loss: 10 }[results[i]];
        assert.equal(await tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.duelXp')).xp), xp, 'XP');
        assert.equal(await tab.evaluate(() => localStorage.getItem('mudrlant.duelHraje')), null, 'do dohrané hry se telefon nevrací');
        await tab.waitForFunction(() => !document.querySelector('.level-up, [data-levelup]'), null, { timeout: 15000 }).catch(() => {});
        await looks(tab, `vysledek-${results[i]}`);
    }
    assert.deepEqual(hra.players.map(p => p.claimed), [true, true]);
    // Zpátky k přátelům: přítele jde hned pozvat znovu
    await tabs[0].click('[data-duel-act="net-back"]');
    await tabs[0].waitForSelector('[data-duel-act="lide-pozvat"]');
    for (const x of w.windows) assert.deepEqual(x.problems, []);
    assert.deepEqual(w.server.log, []);
});

const QUESTION = { id: 'Q1', title: 'Která řeka protéká Vídní, Bratislavou a Budapeští?', clue: [{ label: 'Délka', value: '2 850 km' }], labels: ['Rýn', 'Dunaj', 'Labe', 'Visla'], ok: 1 };
const PHOTO = { id: 'Q2', title: 'Které zvíře je na obrázku?', image: { url: 'icons/zviratka/vydra.webp', label: 'Zvíře' }, labels: ['Bobr evropský', 'Vydra říční', 'Nutrie říční', 'Norek evropský'], ok: 1 };
const LONG = { id: 'Q3', title: 'Který z těchto prezidentů stál v čele země v době, kdy skončila druhá světová válka v Evropě?', text: 'Americký politik, který byl prezidentem Spojených států amerických. Do úřadu nastoupil po smrti svého předchůdce v dubnu 1945.', labels: ['Franklin Delano Roosevelt', 'Harry S. Truman, třiatřicátý prezident', 'Dwight David Eisenhower, generál', 'Herbert Clark Hoover'], ok: 1 };

test('Duel proti lidem: čekající hráč pozná, že jen čeká (98.8), i s obrázkem, dlouhou otázkou a dlouhým jménem', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const names = { [W.A]: 'Severomoravský Kryštofek', [W.B]: 'Jana' };
    const w = await W.world(browser, [{ ...KAREL, name: names[W.A] }, JANA]);
    await W.startGame(w);
    for (const { tab } of w.windows) await W.play(tab, 'vymena');
    for (const [n, question] of [QUESTION, PHOTO, LONG].entries()) {
        const { me, he } = await W.whoStarts(w);
        const name = names[me.uid];
        await W.plant(me.tab, question);
        // Okruh vybírá soupeř: čekající vidí, na co se čeká
        await he.tab.waitForSelector('.dx[data-stav="topic"]', { timeout: 10000 });
        assert.match(glue(await he.tab.textContent('.dx')), new RegExp(`^${name} vybírá okruh.*Teď čekáš`));
        await W.play(me.tab, 'okruh');
        await W.until(me.tab, 'otazka');
        await he.tab.waitForSelector('.dx-opts', { timeout: 10000 });
        const seen = await he.tab.evaluate(() => {
            const panel = document.querySelector('.dx');
            const text = (el) => (el ? el.textContent.replace(/\u00a0/g, ' ').trim() : '');
            return {
                head: text(panel.querySelector('.dx-who b')), wait: text(panel.querySelector('.dx-who strong')), time: text(panel.querySelector('.dx-time')), title: text(panel.querySelector('.dx-title')),
                options: [...panel.querySelectorAll('.dx-opts span')].map(text), buttons: [...panel.querySelectorAll('button')].map(b => b.getAttribute('aria-label')), answers: document.querySelectorAll('.du-ans, [data-duel-q]').length,
                live: text(document.querySelector('[data-du-live]')), hand: document.querySelectorAll('.du-h').length, borders: [...panel.querySelectorAll('.dx-opts span')].filter(x => { const s = getComputedStyle(x); return s.borderTopWidth !== '0px' || s.boxShadow !== 'none' || s.backgroundColor !== 'rgba(0, 0, 0, 0)'; }).length
            };
        });
        assert.equal(seen.head, `Odpovídá ${name}`);
        assert.equal(seen.wait, 'Teď čekáš');
        assert.match(seen.time, name.length > 12 ? /^má ještě\d+ s$/ : new RegExp(`^${name} má ještě\\d+ s$`), 'odpočet patří soupeři');
        assert.equal(seen.title, question.title, 'otázka je vidět hned celá');
        assert.deepEqual(seen.options, question.labels);
        assert.deepEqual([seen.answers, seen.borders], [0, 0], 'možnosti nejsou tlačítka');
        assert.deepEqual(seen.buttons, question.image ? ['Zvětšit obrázek otázky'] : [], 'klepnout jde jen na obrázek');
        assert.ok(seen.live.startsWith(`Odpovídá ${name}. Ty teď čekáš.`) && question.labels.every(label => seen.live.includes(label)), `odečítač: ${seen.live}`);
        assert.ok(seen.hand >= 3, 'plocha a ruka zůstávají vidět');
        // Správnou odpověď čekající telefon před odpovědí nemá
        assert.ok(!JSON.stringify((await W.game(he.tab)).q).includes('spravna'));
        await Promise.all([looks(me.tab, `otazka-${n}`), looks(he.tab, `ceka-na-odpoved-${n}`, async (label) => {
            const box = await he.tab.evaluate(() => { const p = document.querySelector('.dx'); const b = p.getBoundingClientRect(); return { part: b.height / window.innerHeight, top: b.top - document.querySelector('.du-top').getBoundingClientRect().bottom, scroll: p.scrollHeight - p.clientHeight, font: parseFloat(getComputedStyle(p).fontSize) }; });
            assert.ok(box.part <= 0.34 && Math.abs(box.top) < 8, `${label}: nízký panel pod hrdinou soupeře (${JSON.stringify(box)})`);
            assert.ok(box.font >= 10.5 && box.scroll <= 1, `${label}: celá otázka bez posouvání (${JSON.stringify(box)})`);
        })]);
        if (question.image) {
            await he.tab.click('.dx-photo');
            await he.tab.waitForSelector('[data-dx-big]');
            assert.match(glue(await he.tab.textContent('.dx-photo-box')), new RegExp(`Tuhle otázku má ${name}. Teď čekáš.`));
            await P.assertFits(he.tab, 'zvětšený obrázek');
        }
        // Výsledek je v okně vidět jen chvíli: text se zapamatuje, jakmile se objeví
        const result = he.tab.evaluate(() => new Promise(done => { const look = () => { const r = document.querySelector('.dx-result'); if (r) done({ text: r.textContent.replace(/\u00a0/g, ' '), state: r.dataset.dxResult, photo: Boolean(document.querySelector('[data-dx-big]')) }); else requestAnimationFrame(look); }; look(); }));
        const good = n !== 0;
        await W.play(me.tab, 'otazka', { good });
        assert.deepEqual(await result, { state: good ? 'ok' : 'bad', photo: false, text: good ? `${name} odpovídá ${question.labels[1]}.Správně, má lucernu navíc.` : `${name} odpovídá ${question.labels[2]}.Špatně, správná odpověď je ${question.labels[1]}.` });
        await W.until(me.tab, 'hra');
        await he.tab.waitForSelector('.dx-chip-foe:not([hidden])', { timeout: 10000 });
        assert.match(await me.tab.textContent('.dx-chip-me'), /^0:5\d$/);
        if (!n) await Promise.all([looks(me.tab, 'hraje'), looks(he.tab, 'hraje-souper')]);
        await he.tab.evaluate(() => { document.querySelector('.dx').innerHTML = ''; });
        await W.endTurn(me.tab);
    }
    for (const x of w.windows) assert.deepEqual(x.problems, []);
});

test('Duel proti lidem: obnovení stránky v každé části tahu, výpadek, jiné zařízení, nepřipojený soupeř a vzdání', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [KAREL, JANA]);
    const hra = await W.startGame(w);
    const [a, b] = w.windows;
    await a.tab.reload();
    await W.until(a.tab, 'vymena');
    await W.play(a.tab, 'vymena');
    await W.play(b.tab, 'vymena');
    const { me, he } = await W.whoStarts(w);
    await me.tab.reload();
    await W.until(me.tab, 'okruh');
    await W.play(me.tab, 'okruh');
    await W.until(me.tab, 'otazka');
    const title = () => me.tab.textContent('[data-duel-q] h2');
    const before = await title();
    await me.tab.reload();
    await W.until(me.tab, 'otazka');
    assert.equal(await title(), before, 'po obnovení je to stejná otázka');
    assert.ok(Number.isInteger(hra.state.q.ok));
    await W.play(me.tab, 'otazka', { good: false, ok: hra.state.q.ok });
    await W.until(me.tab, 'hra');
    await me.tab.reload();
    await W.until(me.tab, 'hra');
    assert.ok(await me.tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.duelHraje')).kept.log.length), 'záznam tahů přežije obnovení stránky');
    await he.tab.reload();
    await he.tab.waitForSelector('.dx-chip-foe:not([hidden])', { timeout: 20000 });
    // Výpadek: hráč hraje dál, telefon to dožene
    me.net.off = true;
    await W.play(me.tab, 'hra');
    await me.tab.waitForSelector('[data-dx-strip]:not([hidden])', { timeout: 20000 });
    assert.equal(glue(await me.tab.textContent('[data-dx-strip]')), 'Spojení vypadlo. Hra běží dál.');
    await looks(me.tab, 'vypadek');
    me.net.off = false;
    await me.tab.waitForSelector('[data-dx-strip]', { state: 'hidden', timeout: 20000 });
    // Hru převzal jiný telefon
    const side = hra.players.findIndex(p => p.uid === he.uid);
    hra.players[side].device = 'druhy-telefon';
    await he.tab.waitForSelector('[data-duel-act="lide-tady"]', { timeout: 20000 });
    await looks(he.tab, 'jine-zarizeni');
    await he.tab.click('[data-duel-act="lide-tady"]');
    await he.tab.waitForSelector('.du [data-du-hero]', { timeout: 20000 });
    assert.notEqual(hra.players[side].device, 'druhy-telefon');
    // Kdo ze hry odejde, má ji první v řádku Čeká na tebe a jedním klepnutím je zpátky. Obnovená stránka ho do ní sama nevrátí
    await he.tab.click('[data-duel-act="menu"]');
    await he.tab.click('[data-duel-act="leave"]');
    await he.tab.waitForSelector('#duel-tile, #dnes, [data-nav]', { timeout: 10000 });
    await he.tab.reload();
    await nav.go(he.tab, 'souperi');
    assert.match(glue(await he.tab.textContent('#waiting-section [data-wait="duel"]')), new RegExp(`Rozehraný duel\\s*Soupeř je ${me.name}\\s*Hrát dál`));
    if (SHOTS) await he.tab.screenshot({ path: path.join(SHOTS, 'ceka-na-tebe.png') });
    await he.tab.click('#waiting-section [data-wait="duel"]');
    await he.tab.waitForSelector('.du [data-du-hero]', { timeout: 20000 });
    // Soupeř zavřel aplikaci: po 22 sekundách je to vidět
    if (await W.wants(me.tab) === 'hra') await W.endTurn(me.tab);
    await W.until(he.tab, 'okruh');
    he.net.off = true;
    await me.tab.waitForSelector('[data-dx-silent]:not([hidden])', { timeout: 40000 });
    assert.match(glue(await me.tab.textContent('[data-dx-silent]')), /^Soupeř není připojený\. Jeho tah skončí za \d:\d\d\.$/);
    await looks(me.tab, 'neni-pripojeny');
    he.net.off = false;
    await me.tab.waitForSelector('[data-dx-silent]', { state: 'hidden', timeout: 20000 });
    // Vzdát se jde i na tahu soupeře. Druhý hráč má právě obnovenou stránku a výsledek uvidí po návratu
    await he.tab.reload();
    await me.tab.click('[data-duel-act="menu"]');
    await looks(me.tab, 'nabidka');
    await me.tab.click('[data-duel-act="concede"]');
    await me.tab.click('[data-duel-act="concede-yes"]');
    await W.until(me.tab, 'konec');
    await W.until(he.tab, 'konec');
    assert.match(glue(await he.tab.textContent('[data-duel-result]')), new RegExp(`Výhra.*${me.name} vzdává hru\\..*Odměna i liga jsou jen za hru, ve které oba odehrají aspoň 4 tahy\\.`, 's'));
    assert.match(glue(await me.tab.textContent('[data-duel-result]')), /Prohra.*Vzdaná hra je prohra bez odměny\..*Tvoje správné odpovědi0 z 1/s);
    for (const x of w.windows) assert.deepEqual(x.problems, []);
    assert.deepEqual(w.server.log, []);
});

// Zkouška 24. 12. 2026: hráči došel čas na karty a jeho obrazovka zůstala stát s časem 0:00, i když telefon byl připojený a hra běžela dál
test('Duel proti lidem: když dojde čas na karty, hra jede dál, i když poslední karta dorazí na server pozdě', { skip, timeout: 300000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [KAREL, JANA]);
    const hra = await W.startGame(w);
    for (const x of w.windows) await W.play(x.tab, 'vymena');
    const { me, he } = await W.whoStarts(w);
    const toCards = async (x) => { await W.until(x.tab, 'okruh'); await W.play(x.tab, 'okruh'); await W.until(x.tab, 'otazka'); await W.play(x.tab, 'otazka'); await W.until(x.tab, 'hra'); };
    const left = (x) => x.tab.evaluate(() => window.__hra.clock.until - Date.now());
    const turnOf = (x) => x.tab.getAttribute('.du', 'data-turn');
    // 1. Hráč nestihne Konec tahu: po konci času je na tahu soupeř a je to vidět na obou telefonech
    await toCards(me);
    await me.tab.waitForTimeout(Math.max(0, await left(me)));
    await me.tab.waitForFunction(() => document.querySelector('.dx-chip-me:not([hidden])')?.textContent === '0:00' || document.querySelector('.du').dataset.turn !== 'me', null, { timeout: 5000 });
    await me.tab.waitForFunction(() => document.querySelector('.du').dataset.turn !== 'me' && window.__hra.waiting() === false, null, { timeout: 12000 });
    await me.tab.waitForSelector('.dx-chip-me', { state: 'hidden', timeout: 3000 }); // vlastní čas po konci tahu zmizí
    // 2. Soupeř zahraje kartu těsně před koncem a spojení vypadne: karta propadne a obrazovka se srovná podle serveru
    await toCards(he);
    const turn = hra.state.st.turn;
    await he.tab.waitForTimeout(Math.max(0, await left(he) - 6000));
    he.net.off = true;
    await W.play(he.tab, 'hra');
    await he.tab.waitForTimeout(Math.max(0, await left(he) + 5000));
    he.net.off = false;
    await W.until(me.tab, 'okruh', 20000);
    await he.tab.waitForFunction(() => document.querySelector('.du').dataset.turn !== 'me' && !window.__hra.pending(), null, { timeout: 12000 });
    assert.notEqual(hra.state.st.turn, turn);
    // 3. Hráč může v dalším tahu normálně hrát a hra se dohraje
    await toCards(me);
    await W.endTurn(me.tab);
    await W.until(he.tab, 'okruh');
    assert.equal(await turnOf(he), 'me');
    await W.giveUp(me.tab, he.tab);
    assert.equal(hra.status, 'konec');
    assert.deepEqual(w.server.log, []);
    for (const x of w.windows) assert.deepEqual(x.problems, []);
});

// Nová aplikace proti databázi před aktualizací 103 (nejdřív se nasazuje aplikace): Odveta bez míchání. Míchání má e2e-duel-michani.test.js
test('Duel proti lidem: Odveta se starší databází začne, až ji zmáčknou oba, i když první mezitím odejde k přátelům', { skip, timeout: 240000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [KAREL, JANA]);
    w.db.set('schema', 102);
    const hra = await W.startGame(w);
    const [a, b] = w.windows.map(x => x.tab);
    for (const tab of [a, b]) await W.play(tab, 'vymena');
    const button = (tab) => tab.evaluate(() => { const x = document.querySelector('[data-dx-odveta]'); return x && [x.dataset.dxOdveta, x.textContent.replace(/\u00a0/g, ' ').replace(/\d+ s/, 'N s')]; });
    await W.whoStarts(w);
    await giveUp(a, b);
    assert.deepEqual(await button(a), ['jde', 'OdvetaZbývá na ni N s.']);
    await a.click('[data-duel-act="net-odveta"]');
    await a.waitForSelector('[data-dx-odveta="ceka"]');
    await b.waitForSelector('.dx-again-on', { timeout: 10000 });
    assert.deepEqual(await button(b), ['jde', 'OdvetaSoupeř ji chce. Zbývá N s.']);
    await Promise.all([looks(a, 'odveta-ceka'), looks(b, 'odveta-souper-chce')]);
    // Kdo Odvetu zmáčkl a odešel k přátelům, toho telefon do nové hry vrátí sám
    await a.click('[data-duel-act="net-back"]');
    await a.waitForSelector('[data-duel-act="lide-pozvat"]');
    await b.click('[data-duel-act="net-odveta"]');
    await Promise.all([W.until(a, 'vymena'), W.until(b, 'vymena')]);
    const next = w.db.games.get(hra.next);
    assert.equal(w.db.games.size, 2);
    assert.equal(next.first, 1 - hra.first, 'začíná ten druhý');
    assert.deepEqual(next.players.map(p => p.setup), hra.players.map(p => p.setup), 'stejné balíčky');
    // Nová hra jde normálně hrát a po obnovení stránky se do ní hráč vrátí
    await W.play(a, 'vymena');
    await b.reload();
    await W.until(b, 'vymena');
    await W.play(b, 'vymena');
    const { me, he } = await W.whoStarts(w);
    await W.play(me.tab, 'okruh');
    await W.until(me.tab, 'otazka');
    await giveUp(he.tab, me.tab);
    for (const x of w.windows) assert.deepEqual(x.problems, []);
    assert.deepEqual(w.server.log, []);
});

test('Duel proti lidem: výpadek sítě uprostřed každé části tahu hru nezastaví a nic se neprovede dvakrát', { skip, timeout: 240000 }, async (t) => {
    const browser = await launch();
    t.after(() => browser.close());
    const w = await W.world(browser, [KAREL, JANA]);
    const hra = await W.startGame(w);
    const [a, b] = w.windows;
    // Hráč klepne bez sítě, ta se vrátí až po dvou nepovedených pokusech
    const cut = async (x, step) => { x.net.off = true; await step(); await x.tab.waitForTimeout(2500); x.net.off = false; };
    await cut(a, () => W.play(a.tab, 'vymena'));
    await cut(b, () => W.play(b.tab, 'vymena'));
    for (let turn = 0; turn < 2; turn++) {
        const { me, he } = await W.whoStarts(w);
        await cut(me, () => W.play(me.tab, 'okruh'));
        await W.until(me.tab, 'otazka');
        await he.tab.waitForSelector('.dx-opts', { timeout: 15000 });
        // Čekající hráč je bez sítě zrovna ve chvíli, kdy soupeř odpovídá: výsledek uvidí po návratu
        he.net.off = true;
        await cut(me, () => W.play(me.tab, 'otazka'));
        await he.tab.waitForTimeout(1500);
        he.net.off = false;
        await W.until(me.tab, 'hra');
        await cut(me, () => W.play(me.tab, 'hra'));
        if (hra.turn === hra.players.findIndex(p => p.uid === me.uid)) {
            for (let i = 0; i < 200 && await W.wants(me.tab) !== 'hra' && await W.wants(he.tab) !== 'okruh'; i++) await me.tab.waitForTimeout(80);
            if (await W.wants(me.tab) === 'hra') await cut(me, () => W.endTurn(me.tab));
        }
        await W.until(he.tab, 'okruh');
    }
    // Každý tah má na serveru jednu odpověď a oba telefony ukazují totéž co server
    const answers = await Promise.all([a, b].map(x => x.tab.evaluate(() => JSON.parse(localStorage.getItem('mudrlant.duelHraje')).kept.count.asked)));
    assert.deepEqual(answers, [1, 1]);
    for (const x of [a, b]) {
        await x.tab.waitForFunction(() => !window.__hra.pending() && !window.__hra.waiting(), null, { timeout: 20000 });
        assert.equal(await x.tab.evaluate(() => window.__opravy || 0), 0, `${x.name}: nic se nesrovnávalo`);
        assert.equal(await x.tab.isHidden('[data-dx-strip]'), true);
        assert.deepEqual(x.problems, []);
    }
    assert.deepEqual(w.server.log, []);
});

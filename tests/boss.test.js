// Boss týdne (boss.js): rotace bossů po týdnech v pražském čase, hlášky (úplné, genderově neutrální), plán otázek ze semínka,
// poškození s bonusem za rychlost, čas na otázku a schválnosti, stupně bosse podle životů, pokusy, výhra a emblémy, uložený stav,
// dlaždice na úvodu a HTML bez inline stylů. Souboj v prohlížeči: tests/e2e-boss.test.js, server: tests/sql-boss.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Boss = require('../boss.js');
const Core = require('../quiz-core.js');

const ROOT = path.join(__dirname, '..');
// Okamžik v Praze (zimní čas UTC+1, letní UTC+2)
const at = (iso) => new Date(iso).getTime();

test('týdny v pražském čase: pondělí ISO týdne, přelom neděle a pondělí, změna času', () => {
    assert.equal(Boss.weekOf(at('2026-11-12T12:00:00Z')), '2026-11-09');
    // Neděle 23:59 v Praze je ještě starý týden, pondělí 0:00 nový (22:59 a 23:00 UTC)
    assert.equal(Boss.weekOf(at('2026-11-15T22:59:00Z')), '2026-11-09');
    assert.equal(Boss.weekOf(at('2026-11-15T23:00:00Z')), '2026-11-16');
    // Letní čas: neděle 29. 3. 2026 ve 23:30 (21:30 UTC) je ještě týden 23. 3., pondělí 0:30 (22:30 UTC) už 30. 3.
    assert.equal(Boss.weekOf(at('2026-03-29T21:30:00Z')), '2026-03-23');
    assert.equal(Boss.weekOf(at('2026-03-29T22:30:00Z')), '2026-03-30');
    assert.equal(Boss.weekOf(at('2027-01-01T10:00:00Z')), '2026-12-28', 'přes přelom roku');
    assert.ok(Boss.isWeek('2026-11-09'));
    assert.ok(!Boss.isWeek('2026-11-10'), 'úterý není začátek týdne');
    assert.ok(!Boss.isWeek('2026-13-01'));
    assert.equal(Boss.addWeeks('2026-11-09', 1), '2026-11-16');
    assert.equal(Boss.addWeeks('2026-11-09', -1), '2026-11-02');
    assert.equal(Boss.weekLabel('2026-11-09'), '9.–15. 11.');
    assert.equal(Boss.weekLabel('2026-11-30'), '30. 11. – 6. 12.');
});

test('rotace: osm bossů po sobě, každý týden jiný, stejná pro všechny; proběhlé týdny se nemění', () => {
    // První úsek rotace (od Kapitána 9. 11. 2026) zůstává navždy, jak byl
    assert.deepEqual(Boss.ROTATION[0], { from: Boss.ROTATION_START, ids: ['kapitan', 'rytir', 'alchymista', 'amper', 'maestro', 'druid', 'olympan', 'reziser'] });
    assert.equal(Boss.bossForWeek(Boss.ROTATION_START).id, 'kapitan');
    // Už proběhlé a běžící týdny (k 23. 11. 2026): boss se nesmí změnit, ani když přibudou noví bossové
    const played = { '2026-11-02': 'reziser', '2026-11-09': 'kapitan', '2026-11-16': 'rytir', '2026-11-23': 'alchymista' };
    for (const [week, id] of Object.entries(played)) assert.equal(Boss.bossForWeek(week).id, id, week);
    const first = Boss.ROTATION[1] ? Boss.ROTATION[1].from : '2099-01-05';
    const ids = Array.from({ length: 16 }, (_, i) => Boss.addWeeks(Boss.ROTATION_START, i)).filter(week => week < first).map(week => Boss.bossForWeek(week).id);
    assert.deepEqual(ids, [...Boss.ROTATION[0].ids, ...Boss.ROTATION[0].ids].slice(0, ids.length), 'v prvním úseku po osmi týdnech znovu od začátku');
    assert.equal(Boss.bossForWeek(Boss.addWeeks(Boss.ROTATION_START, -1)).id, 'reziser', 'i před začátkem rotace');
    for (let i = 1; i < 300; i++) assert.notEqual(Boss.bossForWeek(Boss.addWeeks('2026-01-05', i)).id, Boss.bossForWeek(Boss.addWeeks('2026-01-05', i - 1)).id);
    // Úseky rotace: po sobě, každý od pondělí, jen bossové ze soupisky, každý úsek má každého bosse jednou a obsahuje všechny dřívější
    Boss.ROTATION.forEach((segment, index) => {
        assert.ok(Boss.isWeek(segment.from) && (!index || segment.from > Boss.ROTATION[index - 1].from), segment.from);
        assert.equal(new Set(segment.ids).size, segment.ids.length);
        assert.ok(segment.ids.every(id => Boss.ROSTER_BY_ID[id]));
        if (index) assert.ok(Boss.ROTATION[index - 1].ids.every(id => segment.ids.includes(id)), 'bossové z rotace nemizí');
    });
    assert.ok(Boss.ROTATION.slice(1).every(segment => segment.from > '2026-11-23'), 'nový úsek až od týdne po 23. 11. 2026');
    // Každý týden má bosse ze hry
    for (let i = -10; i < 200; i++) assert.ok(Boss.BY_ID[Boss.bossForWeek(Boss.addWeeks(Boss.ROTATION_START, i)).id]);
});

test('noví bossové: v rotaci až od budoucího týdne, proběhlé týdny beze změny, střídají se s dosavadními', () => {
    const base = [Boss.ROTATION[0]];
    const added = ['herold', 'permonik', 'stavitel', 'malir', 'kronikar', 'trener', 'vynalezce', 'sefkuchar'];
    const from = '2026-11-30';
    const next = Boss.extendRotation(base, added, from);
    assert.deepEqual(next[0], base[0], 'první úsek beze změny');
    assert.equal(next.length, 2);
    // Před začátkem nového úseku je boss každého týdne stejný jako dřív
    for (let i = -60; i < 3; i++) {
        const week = Boss.addWeeks(Boss.ROTATION_START, i);
        assert.ok(week < from);
        assert.equal(Boss.rotationIdFor(next, week), Boss.rotationIdFor(base, week), week);
    }
    // Od nového úseku hned nový boss, každý týden jiný, v každém kole všech šestnáct a boss minulého týdne až na konci kola
    assert.equal(Boss.rotationIdFor(next, from), 'herold');
    const round = Array.from({ length: 16 }, (_, i) => Boss.rotationIdFor(next, Boss.addWeeks(from, i)));
    assert.equal(new Set(round).size, 16);
    assert.equal(round[15], Boss.rotationIdFor(base, Boss.addWeeks(from, -1)));
    assert.deepEqual(round.filter((_, i) => i % 2 === 0), added, 'noví se střídají s dosavadními');
    assert.deepEqual(round.filter((_, i) => i % 2 === 1), Array.from({ length: 8 }, (_, i) => Boss.rotationIdFor(base, Boss.addWeeks(from, i))), 'dosavadní v pořadí, jak by šli');
    for (let i = 1; i < 100; i++) assert.notEqual(Boss.rotationIdFor(next, Boss.addWeeks(from, i)), Boss.rotationIdFor(next, Boss.addWeeks(from, i - 1)));
    assert.deepEqual(Array.from({ length: 16 }, (_, i) => Boss.rotationIdFor(next, Boss.addWeeks(from, 16 + i))), round, 'další kolo stejně');
    // Po jednom: další úsek zase jen do budoucna, dřívější zůstanou
    const one = Boss.extendRotation(base, ['trener'], from);
    assert.deepEqual(one[1].ids, ['trener', ...Array.from({ length: 8 }, (_, i) => Boss.rotationIdFor(base, Boss.addWeeks(from, i)))]);
    const two = Boss.extendRotation(one, ['herold'], '2027-01-04');
    for (let i = 0; i < 20; i++) { const week = Boss.addWeeks('2026-11-02', i); if (week < '2027-01-04') assert.equal(Boss.rotationIdFor(two, week), Boss.rotationIdFor(one, week), week); }
    assert.equal(Boss.rotationIdFor(two, '2027-01-04'), 'herold');
    // Chyby: ne pondělí, ne po začátku posledního úseku, nic nového, neznámý boss
    assert.throws(() => Boss.extendRotation(base, added, '2026-12-01'), /pondělí/);
    assert.throws(() => Boss.extendRotation(base, added, Boss.ROTATION_START), /po 2026-11-09/);
    assert.throws(() => Boss.extendRotation(one, ['herold'], from), /po 2026-11-30/);
    assert.throws(() => Boss.extendRotation(base, ['kapitan'], from), /Žádný nový/);
    assert.throws(() => Boss.extendRotation(base, ['neznamy'], from), /Neznámí/);
});

test('bossové: témata, povahy, obrázky stupňů a emblémy v quiz-core', () => {
    const topics = fs.readdirSync(path.join(ROOT, 'topics')).map(file => file.replace(/\.js$/, ''));
    // Soupiska: osm původních a osm dalších, každé téma má právě jednoho bosse
    assert.deepEqual(Boss.ROSTER.map(boss => [boss.id, boss.topic]), [['kapitan', 'zemepis'], ['rytir', 'historie'], ['alchymista', 'chemie'], ['amper', 'fyzika'],
        ['maestro', 'hudba'], ['druid', 'biologie'], ['olympan', 'mytologie'], ['reziser', 'film'],
        ['herold', 'vlajky'], ['permonik', 'geologie'], ['stavitel', 'architektura'], ['malir', 'umeni'], ['kronikar', 'literatura'], ['trener', 'sport'],
        ['vynalezce', 'technika'], ['sefkuchar', 'jidlo']]);
    assert.deepEqual(Boss.ROSTER.map(boss => boss.topic).sort(), [...topics].sort(), 'boss pro každé téma');
    assert.deepEqual([...Boss.BOSSES, ...Boss.PENDING].map(boss => boss.id).sort(), Boss.ROSTER.map(boss => boss.id).sort());
    assert.deepEqual(Boss.BOSSES.slice(0, 8).map(boss => boss.id), Boss.ROTATION[0].ids, 'původní bossové napřed');
    for (const boss of Boss.ROSTER) {
        assert.ok(boss.name && boss.whom && boss.epithet && /^Přemožitel /.test(boss.title), boss.id);
        // Krátké jméno do mřížky Síně bossů (čtyři v řadě i na 360×640): jedno slovo z celého jména, nejvýš 10 znaků
        assert.match(boss.short, /^\p{Lu}\p{Ll}{1,9}$/u, `${boss.id}: krátké jméno`);
        assert.ok(boss.name.toLocaleLowerCase('cs').includes(boss.short.toLocaleLowerCase('cs')), `${boss.id}: krátké jméno z celého`);
        assert.match(boss.id, /^[a-z]+$/, `${boss.id}: id do odznaku boss-<id>`);
        assert.deepEqual(Boss.artNames(boss.id), [...Boss.ART[boss.id], Boss.ART.arena[boss.id]]);
        assert.equal(Boss.ART[boss.id].length, 4, `${boss.id}: obrázek pro každý stupeň`);
    }
    // Ve hře je boss jen se všemi obrázky (čtyři stupně a aréna); kdo je nemá, čeká mimo rotaci, Síň bossů i emblémy
    for (const boss of Boss.BOSSES) {
        for (const name of Boss.artNames(boss.id)) assert.ok(fs.existsSync(path.join(ROOT, 'icons', 'topics', `${name}.webp`)), `${boss.id}: ${name}.webp`);
        assert.notEqual(Boss.artFor(boss.id, 4), Boss.artFor(boss.id, 1), `${boss.id}: poražený má vlastní obrázek`);
        assert.ok(topics.includes(boss.topic), `${boss.id}: téma ${boss.topic}`);
    }
    for (const boss of Boss.PENDING) {
        assert.ok(!Boss.BY_ID[boss.id] && !Boss.isBossBadge(Boss.badgeId(boss.id)) && !Core.BADGE_BY_ID[Boss.badgeId(boss.id)], `${boss.id} čeká mimo hru`);
        for (let i = 0; i < 400; i++) assert.notEqual(Boss.bossForWeek(Boss.addWeeks(Boss.ROTATION_START, i)).id, boss.id);
    }
    // Emblémy: odznaky boss-<id> se stejnými jmény a tituly, v databázi v katalogu odznaků (i čekající bossové, ať je server uloží hned)
    assert.deepEqual(Core.BOSS_EMBLEMS.map(([id, name, whom, title]) => ({ id, name, whom, title })), Boss.BOSSES.map(({ id, name, whom, title }) => ({ id, name, whom, title })));
    const sql = fs.readFileSync(path.join(ROOT, 'supabase', 'schema.sql'), 'utf8');
    for (const boss of Boss.BOSSES) {
        const badge = Core.BADGE_BY_ID[Boss.badgeId(boss.id)];
        assert.ok(badge && badge.title === boss.title, `odznak ${boss.id}`);
        assert.ok(Boss.isBossBadge(badge.id) && Core.isBossBadge(badge.id));
        assert.equal(Boss.bossOfBadge(badge.id), boss);
    }
    for (const boss of Boss.ROSTER) {
        assert.ok(sql.includes(`'${Boss.badgeId(boss.id)}'`), `${Boss.badgeId(boss.id)} v badge_catalog()`);
        assert.ok(sql.includes(`('${Boss.badgeId(boss.id)}', array['${Boss.badgeId(boss.id)}'])`), `${Boss.badgeId(boss.id)} v badge_tiers()`);
    }
    // Mezipaměť (sw.js): obrázky přesně bossů ve hře (chybějící soubor by rozbil instalaci service workeru)
    const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const cached = /\.\.\.\[([^\]]*)\]\.flatMap\(id => \[`boss-\$\{id\}`/.exec(sw)[1].match(/'([a-z]+)'/g).map(id => id.slice(1, -1));
    assert.deepEqual(cached, Boss.BOSSES.map(boss => boss.id));
    assert.ok(!Boss.isBossBadge('boss-neznamy') && !Boss.isBossBadge('detektiv'));
    // Zástupný obrázek ve stupni 2 a 3 dostane filtr (do dodání ilustrací)
    assert.equal(Boss.isStandIn('kapitan', 1), false);
    assert.equal(Boss.isStandIn('kapitan', 2), Boss.artFor('kapitan', 2) === Boss.artFor('kapitan', 1));
    assert.equal(Boss.isStandIn('kapitan', 4), false);
    // Barvy bosse (boss-theme-<id>) má v CSS každý ze soupisky
    const css = fs.readFileSync(path.join(ROOT, 'src', 'input.css'), 'utf8');
    for (const boss of Boss.ROSTER) assert.match(css, new RegExp(`\\.boss-theme-${boss.id} \\{ --boss: \\d+ \\d+ \\d+; --boss-2: \\d+ \\d+ \\d+; \\}`), boss.id);
});

test('hlášky: všechny skupiny a varianty, čeština bez oslovení v minulém čase, bez opakování (i u bossů, kteří čekají na obrázky)', () => {
    const all = [];
    for (const boss of Boss.ROSTER) {
        assert.equal(boss.intro.length, 3, `${boss.id}: tři úvodní řeči`);
        assert.ok(boss.hit.length >= 2, `${boss.id}: zásahy`);
        for (const stage of [1, 2, 3]) assert.ok(boss.taunt[stage].length >= 2, `${boss.id}: posměšky ve stupni ${stage}`);
        for (const stage of [2, 3]) assert.equal(boss.stage[stage].length, 2, `${boss.id}: dvě hlášky při přechodu do stupně ${stage}`);
        assert.equal(boss.defeat.length, 2, `${boss.id}: porážka`);
        assert.equal(boss.win.length, 2, `${boss.id}: výhra bosse`);
        const lines = [...boss.intro, ...boss.hit, ...boss.taunt[1], ...boss.taunt[2], ...boss.taunt[3], ...boss.stage[2], ...boss.stage[3], ...boss.defeat, ...boss.win];
        for (const line of lines) {
            assert.ok(line.length >= 8 && line.length <= 170, `${boss.id}: délka „${line}“`);
            assert.match(line, /[.!?…]$/u, `${boss.id}: interpunkce na konci „${line}“`);
            assert.ok(!/ {2}|\s[,.!?]/u.test(line), `${boss.id}: mezery „${line}“`);
            // Hráč se neoslovuje v minulém čase (rod): „jsi hrál“, „sis spletl“, „ses trefil“
            assert.ok(!/\b(jsi|sis|ses)\s+\p{L}+l\b/iu.test(line) && !/\p{L}+l\s+(jsi|sis|ses)\b/iu.test(line), `${boss.id}: rod hráče „${line}“`);
            assert.ok(!/["']/.test(line), `${boss.id}: uvozovky „${line}“`);
        }
        all.push(...lines);
    }
    assert.equal(new Set(all).size, all.length, 'žádná hláška se neopakuje');
    // Výběr hlášky: z dané skupiny, bez zopakování té poslední
    const kapitan = Boss.BY_ID.kapitan;
    assert.ok(kapitan.taunt[2].includes(Boss.lineFor(kapitan, 'taunt', 2, () => 0.99)));
    assert.ok(kapitan.stage[3].includes(Boss.lineFor('kapitan', 'stage', 3, () => 0)));
    assert.notEqual(Boss.lineFor(kapitan, 'hit', 1, () => 0, kapitan.hit[0]), kapitan.hit[0]);
    assert.equal(Boss.lineFor('neznamy', 'hit'), '');
});

test('poškození: 80 za správnou odpověď a bonus za rychlost (plný do 6 s, do 20 s k nule)', () => {
    assert.deepEqual([0, 3000, 6000, 6001, 13000, 19999, 20000, 45000].map(Boss.speedBonus), [30, 30, 30, 30, 15, 0, 0, 0]);
    assert.equal(Boss.damageFor(true, 1000), 110);
    assert.equal(Boss.damageFor(true, 13000), 95);
    assert.equal(Boss.damageFor(true, 30000), 80);
    assert.equal(Boss.damageFor(false, 1000), 0);
    // Bonus klesá plynule
    for (let ms = 6000; ms < 20000; ms += 500) assert.ok(Boss.speedBonus(ms) >= Boss.speedBonus(ms + 500));
});

test('čas na otázku a schválnosti: psaní u 4. a 8. otázky, poslední tři poloviční čas', () => {
    assert.deepEqual(Array.from({ length: 10 }, (_, slot) => Boss.timeLimit(slot) / 1000), [30, 30, 30, 40, 30, 30, 30, 20, 15, 15]);
    assert.deepEqual(Array.from({ length: 10 }, (_, slot) => Boss.trickOf(slot)), [null, null, null, 'typed', null, null, null, 'both', 'half', 'half']);
    assert.match(Boss.trickHtml(3), /data-boss-trick="typed"/);
    assert.equal(Boss.trickHtml(0), '');
});

test('souboj: životy, srdce, výhra, prohra a stupně bosse podle zbývajících životů', () => {
    const fast = { correct: true, ms: 1000 };
    const wrong = { correct: false, ms: 5000 };
    assert.deepEqual(Boss.fightStatus([]), { hp: 700, hearts: 3, heartsMax: 3, correct: 0, answered: 0, damage: 0, max: 700, won: false, over: false, stage: 1, percent: 100 });
    // 7 rychlých správných = 770 → boss padne v 7. otázce
    const win = Boss.fightStatus(Array(9).fill(fast));
    assert.equal(win.answered, 7);
    assert.equal(win.hp, 0);
    assert.ok(win.won && win.over);
    assert.equal(win.stage, 4);
    assert.equal(win.damage, 700);
    // 6 rychlých nestačí (660)
    assert.equal(Boss.fightStatus(Array(6).fill(fast)).hp, 40);
    // Tři chyby = konec
    const lost = Boss.fightStatus([fast, wrong, wrong, wrong, fast]);
    assert.ok(lost.over && !lost.won);
    assert.equal(lost.hearts, 0);
    assert.equal(lost.answered, 4, 'po třetí chybě se dál nepočítá');
    assert.equal(lost.damage, 110);
    // Došly otázky
    const out = Boss.fightStatus([wrong, wrong, ...Array(8).fill({ correct: true, ms: 19000 })]);
    assert.ok(out.over && !out.won && out.answered === 10);
    // Stupně: 100–67 % Plná síla, 66–34 % Zraněný, 33–1 % V koncích, 0 Poražený
    assert.deepEqual([700, 469, 467, 462, 238, 237, 231, 1, 0].map(hp => Boss.stageOf(hp)), [1, 1, 1, 2, 2, 2, 3, 3, 4]);
    assert.deepEqual([700, 462, 1, 0].map(hp => Boss.hpPercent(hp)), [100, 66, 1, 0]);
    assert.deepEqual([1, 2, 3, 4].map(Boss.stageName), ['Plná síla', 'Zraněný', 'V koncích', 'Poražený']);
});

test('plán otázek: stejný pro všechny v týdnu a pokusu, jiný v dalším pokusu, bez opakování, těžší třetiny známých položek', () => {
    const items = [];
    for (const c of ['a', 'b']) for (let i = 0; i < 30; i++) items.push({ q: `Q${c}${i}`, n: `Položka ${c}${i}`, c, k: i < 24 ? 1 : 0 });
    const tiers = Boss.tiersOf(items);
    assert.equal(tiers.get('Qa0'), 0);
    assert.equal(tiers.get('Qa23'), 2);
    assert.ok(!tiers.has('Qa25'), 'méně známé položky nejsou v těžkých otázkách');
    const first = Boss.candidatesFor('2026-11-09', 1, 0, items, ['a', 'b']);
    assert.deepEqual(first.map(item => item.q), Boss.candidatesFor('2026-11-09', 1, 0, items, ['a', 'b']).map(item => item.q), 'stejné semínko, stejné pořadí');
    assert.equal(tiers.get(first[0].q), Boss.TIERS[0], 'první otázky ze střední třetiny');
    assert.equal(tiers.get(Boss.candidatesFor('2026-11-09', 1, 9, items, ['a', 'b'])[0].q), 2, 'pozdější z nejméně známé třetiny');
    const other = Boss.candidatesFor('2026-11-09', 2, 0, items, ['a', 'b']);
    assert.notDeepEqual(other.slice(0, 5).map(item => item.q), first.slice(0, 5).map(item => item.q), 'jiný pokus, jiné otázky');
    const used = [first[0].q, first[1].q];
    assert.ok(!Boss.candidatesFor('2026-11-09', 1, 0, items, ['a', 'b'], used).some(item => used.includes(item.q)), 'bez položek z dřívějších otázek');
    assert.equal(new Set(first.map(item => item.q)).size, first.length);
    assert.deepEqual(Boss.candidatesFor('2026-11-09', 1, 0, [], []), []);
    assert.notEqual(Boss.seedFor('2026-11-09', 1), Boss.seedFor('2026-11-09', 2));
    assert.notEqual(Boss.questionSeed('2026-11-09', 1, 0), Boss.questionSeed('2026-11-09', 1, 0, 1));
});

test('pokusy: tři za týden, počítá se nejlepší, po výhře konec; emblém a první výhra', () => {
    const week = '2026-11-09';
    let state = Boss.emptyState();
    state = Boss.startAttempt(state, week, { now: 1, owner: 'host' });
    assert.equal(state.open.n, 1);
    assert.equal(Boss.attemptsUsed(state, week), 1, 'rozehraný souboj se počítá');
    assert.equal(Boss.startAttempt(state, week), null, 'druhý souboj naráz nejde');
    const slow = { correct: true, ms: 15000 };
    for (const row of [slow, slow, { correct: false, ms: 1 }, { correct: false, ms: 1 }, { correct: false, ms: 1 }]) state = { ...state, open: Boss.addResult(state.open, row) };
    let done = Boss.finishAttempt(state, 5);
    state = done.state;
    assert.equal(state.open, null);
    assert.equal(done.firstWin, false);
    assert.deepEqual(state.weeks[week].attempts.map(row => [row.n, row.damage, row.defeated, row.correct, row.hearts, row.synced]), [[1, 182, false, 2, 0, false]]);
    assert.equal(Boss.bestDamage(state, week), 182);
    // Server ví o dalším pokusu z jiného zařízení (2 použité): třetí pokus je poslední
    state = Boss.startAttempt(state, week, { server: { attempts: 2, best_damage: 300, defeated: false } });
    assert.equal(state.open.n, 3);
    for (let i = 0; i < 9; i++) state = { ...state, open: Boss.addResult(state.open, { correct: true, ms: 100 }) };
    // Odpověď po konci souboje se nezapíše
    assert.equal(Boss.addResult(state.open, { correct: true, ms: 1 }).results.length, 7);
    done = Boss.finishAttempt(state, 6);
    state = done.state;
    assert.equal(done.firstWin, true);
    assert.equal(done.status.won, true);
    assert.equal(state.emblems.kapitan, week);
    assert.ok(Boss.isDefeated(state, week));
    assert.equal(Boss.startAttempt(state, week), null, 'poražený boss: další souboj už ne');
    assert.deepEqual(Boss.emblemsOf(state), { kapitan: week });
    assert.deepEqual(Boss.emblemsOf(Boss.emptyState(), { 'boss-rytir': '2026-11-01' }), { rytir: true }, 'emblém z odznaků účtu');
    // Pokusy došly bez výhry
    let out = Boss.emptyState();
    for (let n = 0; n < 3; n++) out = Boss.finishAttempt(Boss.startAttempt(out, week), n).state;
    assert.equal(Boss.attemptsUsed(out, week), 3);
    assert.equal(Boss.startAttempt(out, week), null);
    assert.equal(Boss.startAttempt(Boss.emptyState(), week, { server: { attempts: 3, best_damage: 0, defeated: false } }), null, 'server: pokusy došly');
    assert.equal(Boss.startAttempt(Boss.emptyState(), week, { server: { attempts: 1, best_damage: 700, defeated: true } }), null, 'server: poraženo jinde');
});

test('uložený stav: čištění, starý rozehraný souboj se po týdnu uzavře, otázka na obrazovce zůstane', () => {
    assert.deepEqual(Boss.parseState(null), Boss.emptyState());
    assert.deepEqual(Boss.parseState('nesmysl'), Boss.emptyState());
    const raw = {
        weeks: { '2026-11-09': { boss: 'kapitan', attempts: [{ n: 1, damage: 9999, correct: 4, hearts: 0, at: 1, owner: 'u-1', synced: true, idx: 0 }, null, 'x'], xp: true, bonus: 'claimed' },
            '2026-11-10': { boss: 'kapitan', attempts: [] }, 'nesmysl': {} },
        emblems: { kapitan: '2026-11-09', neznamy: '2026-11-09', rytir: 'včera' },
        claims: { 'u-1': '2026-11-02', 'u-2': 'x' },
        open: { week: '2026-11-09', boss: 'kapitan', n: 2, owner: 'host', at: 5, results: [{ correct: true, ms: 1200, answer: 'Praha' }], plan: [{ topic: 'zemepis', q: 'Q1' }, { topic: 'zemepis', q: 'Q2' }],
            shown: { slot: 1, at: 7, data: { question: { title: 'Co je to?' } } } }
    };
    const state = Boss.parseState(raw);
    assert.deepEqual(Object.keys(state.weeks), ['2026-11-09'], 'jen platné týdny (pondělí)');
    assert.equal(state.weeks['2026-11-09'].attempts.length, 1);
    assert.equal(state.weeks['2026-11-09'].attempts[0].damage, 1000, 'poškození nejvýš 1000');
    assert.equal(state.weeks['2026-11-09'].attempts[0].defeated, true);
    assert.deepEqual(state.emblems, { kapitan: '2026-11-09' });
    assert.deepEqual(state.claims, { 'u-1': '2026-11-02' });
    assert.equal(state.open.shown.slot, 1);
    assert.equal(state.open.results[0].answer, 'Praha');
    assert.equal(state.open.shown.hint, undefined, 'bez odemčené nápovědy');
    // Odemčené nápovědy otázky na obrazovce (round.hintLevel) se pamatují, nesmysl ne
    assert.equal(Boss.parseState({ ...raw, open: { ...raw.open, shown: { ...raw.open.shown, hint: 3 } } }).open.shown.hint, 3);
    for (const hint of [1, 0, -2, 'x', 2.5e9]) assert.ok([undefined, 20].includes(Boss.parseState({ ...raw, open: { ...raw.open, shown: { ...raw.open.shown, hint } } }).open.shown.hint), `hint ${hint}`);
    // Otázka na obrazovce jen pro další nezodpovězenou
    assert.equal(Boss.parseState({ ...raw, open: { ...raw.open, shown: { ...raw.open.shown, slot: 0 } } }).open.shown, null);
    // Nový týden: rozehraný souboj se uzavře, jak stál
    const next = Boss.rollover(state, '2026-11-16');
    assert.equal(next.open, null);
    assert.deepEqual(next.weeks['2026-11-09'].attempts.map(row => [row.n, row.damage]), [[1, 1000], [2, 110]]);
    assert.equal(Boss.rollover(state, '2026-11-09'), state, 'stejný týden beze změny');
});

test('dlaždice na úvodu: 3 pokusy, souboj běží, zbývající životy, poraženo; obrázek podle stupně', () => {
    const week = '2026-11-09';
    const fresh = Boss.homeTile({ week });
    assert.equal(fresh.text, '3 pokusy');
    assert.ok(fresh.fresh);
    assert.equal(fresh.stage, 1);
    assert.equal(fresh.art, Boss.artFor('kapitan', 1));
    assert.match(fresh.label, /Kapitán Mudrlant/);
    assert.equal(Boss.homeTile({ week, used: 1, open: true }).text, 'Souboj běží');
    const played = Boss.homeTile({ week, used: 1, best: 266 });
    assert.equal(played.text, '❤ 62 %');
    assert.equal(played.stage, 2);
    assert.match(played.label, /Zbývá mu 62 % životů, zbývají 2 pokusy/);
    assert.ok(!played.fresh);
    assert.equal(Boss.homeTile({ week, used: 3, best: 600 }).stage, 3);
    assert.match(Boss.homeTile({ week, used: 3, best: 600 }).label, /pokusy na tento týden došly/);
    const won = Boss.homeTile({ week, used: 2, best: 700, defeated: true });
    assert.equal(won.text, 'Poraženo!');
    assert.equal(won.art, Boss.artFor('kapitan', 4));
    for (const tile of [fresh, played, won]) assert.ok(tile.text.length <= 14, tile.text);
    assert.equal(Boss.attemptsLeftText(1), 'zbývá 1 pokus');
    assert.equal(Boss.attemptsLeftText(2), 'zbývají 2 pokusy');
    assert.equal(Boss.attemptsLeftText(0), 'zbývá 0 pokusů');
});

test('odměny a společná lišta: 150 XP za výhru, bonus 50 XP při aspoň polovině', () => {
    assert.equal(Boss.winXp().total, 150);
    assert.equal(Boss.communityXp().total, 50);
    assert.equal(Boss.communityReached({ players: 10, defeated: 5 }), true);
    assert.equal(Boss.communityReached({ players: 10, defeated: 4 }), false);
    assert.equal(Boss.communityReached({ players: 0, defeated: 0 }), false);
    assert.match(Boss.communityHtml({ stats: { players: 10, defeated: 3 }, signedIn: true }), /Bosse tento týden porazilo 30 % hráčů/);
    assert.match(Boss.communityHtml({ stats: { players: 4, defeated: 2 }, signedIn: true }), /Zatím splněno! Když to vydrží do neděle/);
    assert.match(Boss.communityHtml({ stats: { players: 4, defeated: 2 }, signedIn: true, over: true }), /Cíl splněn!/);
    assert.match(Boss.communityHtml({ stats: { players: 0, defeated: 0 }, signedIn: true }), /Zatím to nikdo nezkusil/);
    assert.match(Boss.communityHtml({ signedIn: false, canLogin: true }), /data-action="boss-login"/);
    assert.match(Boss.communityHtml({ signedIn: true, loading: true }), /Načítám/);
});

test('HTML: úvod, souboj, výsledek a síň bez inline stylů, texty escapované', () => {
    const boss = Boss.BY_ID.kapitan;
    const status = Boss.fightStatus([{ correct: true, ms: 1 }]);
    const html = [
        Boss.introHtml({ boss, week: '2026-11-09', speech: '<b>Ahoj</b>', community: '', next: Boss.BY_ID.rytir, topicTitle: 'Zeměpis' }),
        Boss.introHtml({ boss, week: '2026-11-09', used: 3, best: 300, community: '' }),
        Boss.stripHtml({ boss, status, slot: 1 }),
        Boss.resultHtml({ boss, status: Boss.fightStatus(Array(9).fill({ correct: true, ms: 1 })), n: 1, used: 1, emblemNew: true, line: 'x', emblemHtml: '' }, { xpLine: () => '' }),
        Boss.resultHtml({ boss, status, n: 2, used: 2, best: 80, line: 'y', share: true }),
        Boss.hallHtml({ week: '2026-11-09', emblems: { kapitan: '2026-11-09' } }, { medal: () => '<span></span>', topicTitle: () => 'Téma' }),
        Boss.rulesHtml(boss, 'Zeměpis'),
        Boss.bubbleHtml(boss, 'Ha!', 'taunt'),
        Boss.heartsHtml(1, 1)
    ].join('');
    assert.ok(!/\sstyle=/.test(html), 'žádné inline styly (CSP)');
    // Pravidla: otázky a nápovědy jako v běžné hře (popis z Wikipedie), nápověda stojí jen čas
    assert.match(Boss.rulesHtml(boss, 'Zeměpis'), /Popis z Wikipedie a nápovědy jako v běžné hře, čas ale běží dál/);
    assert.ok(!html.includes('<b>Ahoj</b>') && html.includes('&lt;b&gt;Ahoj&lt;/b&gt;'));
    assert.match(Boss.introHtml({ boss, week: '2026-11-09', community: '' }), /data-action="boss-start"[^>]*>[\s\S]*Do souboje/);
    assert.match(Boss.introHtml({ boss, week: '2026-11-09', used: 3, community: '', next: Boss.BY_ID.rytir }), /V pondělí přijde Rytíř Mudrlant/);
    assert.match(Boss.resultHtml({ boss, status, n: 1, used: 1, best: 80, line: '' }), /data-action="boss-again"/);
    assert.ok(!/data-action="boss-again"/.test(Boss.resultHtml({ boss, status, n: 3, used: 3, best: 80, line: '' })), 'bez pokusů už ne');
    assert.equal((Boss.hallHtml({ week: '2026-11-09' }, {}).match(/data-boss-hall=/g) || []).length, Boss.BOSSES.length, 'v Síni jen bossové ve hře');
    // Síň bossů: nahoře karta bosse tohoto týdne, pod ní mřížka po čtyřech s krátkými jmény (celé jméno a stav v title a pro čtečku)
    const hall = Boss.hallHtml({ week: '2026-11-09', emblems: { kapitan: '2026-11-09', rytir: true } }, { medal: () => '', topicTitle: () => 'Téma' });
    assert.match(hall, /data-boss-hall-week="kapitan"[\s\S]*Boss tohoto týdne[\s\S]*Kapitán Mudrlant[\s\S]*Téma · Mořský vlk[\s\S]*Poražen 9\. 11\. · titul „Přemožitel Kapitána“/);
    assert.match(hall, /class="grid grid-cols-4[^"]*">\s*<li data-boss-hall="kapitan"/);
    assert.match(hall, /data-boss-hall="rytir" data-have="true" title="Rytíř Mudrlant · Téma\. Poražen · titul „Přemožitel Rytíře“"[\s\S]*?>Rytíř<\/span>/);
    assert.match(hall, /data-boss-hall="alchymista" data-have="false" title="Alchymista · Téma\. Zatím neporažen"/);
    assert.match(Boss.hallHtml({ week: '2026-11-09' }, {}), /Za výhru titul „Přemožitel Kapitána“/);
    assert.doesNotMatch(hall, /truncate|…/, 'krátká jména se nezkracují třemi tečkami');
    // Všechny obrázky bosse se nepřebarví podle obleku Mudrlanta (data-keep)
    assert.ok([...html.matchAll(/<img [^>]*>/g)].every(match => match[0].includes('data-keep')));
});

test('sdílení výsledku: tlačítko na výhře i prohře (jen když sdílení jde), vstup obrázku a krátký neutrální text s adresou', () => {
    const boss = Boss.BY_ID.amper;
    const won = Boss.fightStatus(Array(9).fill({ correct: true, ms: 1 }), '2026-12-14');
    const lost = Boss.fightStatus([{ correct: true, ms: 1 }, { correct: false }, { correct: false }, { correct: false }], '2026-12-14');
    // Tlačítko Sdílet výsledek pod verdiktem (v hlavičce vedle bosse), jen s view.share
    for (const status of [won, lost]) {
        const html = Boss.resultHtml({ boss, status, n: 1, used: 1, best: 80, line: 'x', share: true }, { xpLine: () => '' });
        assert.match(html, /data-boss-verdict[\s\S]*<button type="button" data-action="boss-share"[^>]*><i data-lucide="share-2"[^>]*><\/i>Sdílet výsledek<\/button>[\s\S]*boss-speech/);
        assert.doesNotMatch(Boss.resultHtml({ boss, status, n: 1, used: 1, best: 80, line: 'x' }, { xpLine: () => '' }), /boss-share/);
    }
    // Vstup obrázku: výhra s poraženým bossem, emblémem a titulem, prohra podle stupně
    const card = Boss.shareCard({ boss, status: won, week: '2026-12-14', n: 1, line: 'Vybitý!', name: '  Jana ', robe: 'modra', url: 'https://x.test/app/', appName: 'Mudrlant' });
    assert.deepEqual([card.kind, card.boss, card.won, card.kicker, card.headline, card.detail, card.title], ['boss', 'amper', true, 'Boss poražen', 'Vítězství!', 'Profesor Ampér padl!', 'Přemožitel Profesora Ampéra']);
    assert.deepEqual([card.art, card.emblem, card.arena, card.name, card.week, card.weekText], ['boss-amper-porazeny', 'boss-amper', 'arena-amper', 'Jana', '2026-12-14', '14.–20. 12. 2026']);
    assert.deepEqual([card.hp, card.damage, card.correct, card.answered, card.hearts, card.heartsMax], [0, won.damage, 9, 9, 3, 3]);
    const loss = Boss.shareCard({ boss, status: lost, week: '2026-12-14', n: 3, line: 'Ha!' });
    assert.deepEqual([loss.won, loss.kicker, loss.headline, loss.detail, loss.title, loss.art, loss.hp, loss.percent], [false, '3. pokus · Boss týdne', 'Boss odolal', 'Profesor Ampér vydržel s 88 % životů.', '', 'boss-amper', lost.hp, 88]);
    assert.equal(Boss.shareCard({ boss, status: lost, week: 'x' }).weekText, '', 'neplatný týden bez data');
    assert.equal(Boss.shareCard({ boss: { id: 'neznamy' }, status: lost }), null);
    assert.equal(Boss.shareCard({ boss, status: null }), null);
    // Text: krátký, neutrální (bez „Porazil(a)“), skóre a adresa hry na dalším řádku; nekončí třemi tečkami
    assert.equal(Boss.shareText(card, 'https://x.test/app/'), `Boss týdne v Mudrlantovi: Profesor Ampér poražen, 9 z 9 správně, ${won.damage} poškození. Zvládneš to taky?\nhttps://x.test/app/`);
    assert.equal(Boss.shareText(loss), 'Boss týdne v Mudrlantovi: Profesor Ampér vydržel s 88 % životů, 1 z 4 správně, 110 poškození. Zvládneš víc?');
    for (const text of [Boss.shareText(card), Boss.shareText(loss)]) assert.doesNotMatch(text, /\(a\)|…|\.\.\./);
});

test('Moje odpovědi (boss-odpovedi.js): tlačítko vedle Sdílet na výsledku a dole na úvodu, jen když jsou odpovědi uložené', () => {
    const boss = Boss.BY_ID.kapitan;
    const won = Boss.fightStatus(Array(9).fill({ correct: true, ms: 1 }), '2026-12-14');
    const lost = Boss.fightStatus([{ correct: true, ms: 1 }, { correct: false }, { correct: false }, { correct: false }], '2026-12-14');
    for (const status of [won, lost]) {
        // Obě tlačítka v jednom řádku vedle bosse: u sdílení je vidět jen „Sdílet“ (celý název pro čtečku), výška obrazovky se nemění
        const both = Boss.resultHtml({ boss, status, n: 1, used: 1, best: 80, line: 'x', share: true, answers: true }, { xpLine: () => '' });
        assert.match(both, /data-boss-verdict[\s\S]*<div data-boss-result-actions class="mt-1 flex flex-wrap gap-1\.5"><button type="button" data-action="boss-share"[^>]*><i data-lucide="share-2"[^>]*><\/i>Sdílet<span class="sr-only"> výsledek<\/span><\/button><button type="button" data-action="boss-answers"[^>]*><i data-lucide="list-ordered"[^>]*><\/i>Moje odpovědi<\/button><\/div>[\s\S]*boss-speech/);
        // Bez sdílení celé tlačítko Moje odpovědi; bez uložených odpovědí žádné
        const alone = Boss.resultHtml({ boss, status, n: 1, used: 1, best: 80, line: 'x', answers: true }, { xpLine: () => '' });
        assert.match(alone, /data-boss-result-actions[^>]*><button type="button" data-action="boss-answers"[^>]*gap-1\.5 px-3 text-\[13px\]/);
        assert.doesNotMatch(alone, /boss-share/);
        assert.doesNotMatch(Boss.resultHtml({ boss, status, n: 1, used: 1, best: 80, line: 'x', share: true }, { xpLine: () => '' }), /boss-answers/);
        assert.doesNotMatch(Boss.resultHtml({ boss, status, n: 1, used: 1, best: 80, line: 'x' }, { xpLine: () => '' }), /data-boss-result-actions/);
    }
    // Úvod (i po znovuotevření aplikace): Zpět, Moje odpovědi a Síň bossů v jednom řádku, užší tlačítka
    const intro = Boss.introHtml({ boss, week: '2026-12-14', used: 1, best: 80, community: '', answers: true });
    assert.match(intro, /data-action="boss-home" class="[^"]*gap-1 [^"]*px-2 [^"]*"[\s\S]*?<\/button>\s*<button type="button" data-action="boss-answers"[^>]*><i data-lucide="list-ordered"[^>]*><\/i> Moje odpovědi<\/button>\s*<button type="button" data-action="boss-hall"/);
    const plain = Boss.introHtml({ boss, week: '2026-12-14', used: 1, best: 80, community: '' });
    assert.doesNotMatch(plain, /boss-answers/);
    assert.match(plain, /data-action="boss-home" class="[^"]*gap-1\.5 [^"]*px-3 /);
    assert.doesNotMatch(intro + plain, /\sstyle=/);
});

test('životy bosse: do 22. 11. 2026 vždy 700, pak 700 až 1000 po 50, většinou kolem 850, stejné pro všechny', () => {
    assert.equal(Boss.hpForWeek('2026-11-09'), 700);
    assert.equal(Boss.hpForWeek('2026-11-16'), 700);
    assert.equal(Boss.hpForWeek(''), 700);
    const counts = {};
    for (let n = 2; n < 2000; n++) {
        const day = new Date(Date.UTC(2026, 10, 9) + n * 7 * 86400000).toISOString().slice(0, 10);
        const hp = Boss.hpForWeek(day);
        assert.ok(hp >= 700 && hp <= 1000 && hp % 50 === 0, `${day}: ${hp}`);
        assert.equal(hp, Boss.hpForWeek(day), 'stejný týden, stejné životy');
        counts[hp] = (counts[hp] || 0) + 1;
    }
    assert.ok(counts[850] > counts[750] && counts[850] > counts[950] && counts[750] > counts[700] && counts[950] > counts[1000], JSON.stringify(counts));
    assert.ok(counts[700] > 0 && counts[1000] > 0 && counts[700] < 100 && counts[1000] < 100, 'krajní hodnoty zřídka');
    // Stav souboje počítá s životy týdne
    const status = Boss.fightStatus([{ correct: true, ms: 1000 }], '2026-11-23');
    assert.equal(status.max, Boss.hpForWeek('2026-11-23'));
    assert.equal(status.hp, status.max - 110);
});

test('bossové otázky od týdne 30. 11. 2026: kategorie podle odmocniny z počtu položek, dřívější týdny po starém', () => {
    const items = [...Array.from({ length: 4 }, (_, i) => ({ q: `Qs${i}`, n: `S${i}`, c: 'mala', k: 1 })), ...Array.from({ length: 400 }, (_, i) => ({ q: `Qv${i}`, n: `V${i}`, c: 'velka', k: 1 }))];
    const share = (from) => {
        let small = 0;
        for (let n = 0; n < 100; n++) {
            const week = new Date(Date.UTC(from.year, from.month, from.day + 7 * n)).toISOString().slice(0, 10);
            if (Boss.candidatesFor(week, 1, 0, items, ['mala', 'velka'])[0].c === 'mala') small++;
        }
        return small / 100;
    };
    assert.ok(Math.abs(share({ year: 2024, month: 5, day: 1 }) - 0.5) < 0.15, 'dřív rovnoměrně');
    assert.ok(share({ year: 2026, month: 10, day: 30 }) < 0.2, 'nově malá kategorie asi 1 : 10');
});

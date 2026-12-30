// Hádej, obrazovky (hadej-ui.js, hadej-co-ui.js, hadej-kde-ui.js): HTML úvodu, hry a výsledku obou her bez inline stylů a bez „…“,
// nabídka otázek (Co jsi zač? zlatě, po odhalení otázky k druhu s příchodem po krocích), zápis stop nejnovější nahoře, kompas se
// střelkou až od třetího špatného tipu, zamčená další nápověda, napsaný tip mimo data hry jako špatný tip, spis a pohlednice
// s fotkou z Commons a razítkem, archiv, okno s pravidly napoprvé a otazník v hlavičce Hádej, co jsem. Obrázky hry existují, jsou
// v precache a třídy z HTML mají vzhled v src/input.css.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../quiz-core.js');
const H = require('../hadej.js');
const Co = require('../hadej-co.js');
const Kde = require('../hadej-kde.js');
const U = require('../hadej-ui.js');
const CoUi = require('../hadej-co-ui.js');
const KdeUi = require('../hadej-kde-ui.js');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const coData = Co.prepare(JSON.parse(read('data/hadej-co.json')));
const kdeData = Kde.prepare(JSON.parse(read('data/hadej-kde.json')));
const DAY = '2026-12-21';
const ui = (extra = {}) => ({
    uiArt: (name, cls) => `<span class="${cls}" data-art="${name}"></span>`,
    style: { button: 'bg-brand-700', text: 'text-brand-700', on: 'border-brand-600' }, card: 'card', cardTitle: 'title',
    day: DAY, core, streak: 0, xpLeft: 60, archive: true, rankHtml: '', msg: '', confirm: false, xpHtml: '', celebrate: false, ...extra
});
const clean = (html, label) => {
    assert.doesNotMatch(html, /style="/, `${label}: bez inline stylů`);
    assert.doesNotMatch(html, /…|\.\.\./, `${label}: bez tří teček`);
    assert.doesNotMatch(html, /undefined|NaN|\[object/, `${label}: bez prázdných hodnot`);
};
const classesOf = (html) => new Set([...html.matchAll(/class="([^"]*)"/g)].flatMap(m => m[1].split(/\s+/)).filter(name => name.startsWith('hadej-')));

test('Úvod obou her: hádanka dne se scénou, archiv, úrovně volné hry, pravidla; po dohrání Ukázat', () => {
    for (const [Game, Ui] of [[Co, CoUi], [Kde, KdeUi]]) {
        const state = Game.parse(null);
        const html = U.introHtml(Ui.GAME, state, ui());
        clean(html, Ui.GAME.id);
        assert.match(html, new RegExp(`data-hadej="intro" data-hadej-game="${Ui.GAME.id}"`));
        assert.match(html, new RegExp(`src="icons/hadej/${Ui.GAME.hero}\\.webp"`));
        assert.match(html, new RegExp(`data-action="${Ui.GAME.id}-daily"`));
        assert.match(html, new RegExp(`data-action="archiv-open" data-archiv-game="${Ui.GAME.id}"`));
        assert.equal((html.match(new RegExp(`data-action="${Ui.GAME.id}-level"`, 'g')) || []).length, 3);
        assert.match(html, /aria-pressed="true"/);
        assert.doesNotMatch(html, /-resume"/, 'bez rozehrané hry není Rozehraná');
        assert.doesNotMatch(U.introHtml(Ui.GAME, state, ui({ archive: false })), /archiv-open/);
        const done = { ...state, daily: { [DAY]: { won: true, points: 3, ms: 41000 } } };
        const shown = U.introHtml(Ui.GAME, done, ui());
        assert.match(shown, /Ukázat/);
        assert.ok(shown.includes(`Vyřešeno · ${U.esc(Ui.GAME.unit(3))}`));
        assert.match(shown, /41 s · stejné pro všechny/);
        assert.match(U.introHtml(Ui.GAME, state, ui({ xpLeft: 0 })), /Dnešní strop 60 XP/);
    }
});

test('Hádej, co jsem: nabídka bez otázek, jejichž odpověď už plyne z odpovědí (data hry v ui)', () => {
    const item = coData.items.find(entry => entry.kind === 'dejiny' && entry.a.odkud === 'EU');
    let round = { ...Co.dailyRound(coData, '2026-12-22'), item };
    round = Co.ask(Co.ask(round, 'clovek'), 'zaco');
    round = Co.ask(round, 'odkud');
    const html = CoUi.questionsHtml(round, { data: coData });
    for (const id of ['clovek', 'zvire', 'mapa', 'stavba', 'dilo', 'jidlo', 'evropa', 'odkud']) assert.doesNotMatch(html, new RegExp(`data-q="${id}"`), id);
    assert.match(html, /data-q="obor"|data-q="zena"/);
    assert.match(CoUi.playHtml(round, Co.history(round, coData), ui({ data: coData })), /data-q="zena"/);
});

test('Hádej, co jsem: nabídka otázek, karta s poslední odpovědí, zápis stop a tip', () => {
    for (const id of Object.keys(Co.QUESTIONS)) assert.ok(CoUi.SHORT[id], `krátký štítek ${id}`);
    assert.equal(CoUi.toneOf('Ano.'), 'yes');
    assert.equal(CoUi.toneOf('Ne, je menší.'), 'no');
    assert.equal(CoUi.toneOf('Asie'), 'word');
    let round = Co.dailyRound(coData, DAY);
    let list = Co.history(round, coData);
    let html = CoUi.playHtml(round, list, ui());
    clean(html, 'začátek');
    assert.match(html, /data-hadej-tag[^>]*>hádanka dne · okruh je tajný</);
    assert.match(html, /hadej-chip hadej-chip-zaco/);
    assert.doesNotMatch(html, /hadej-chip-kind/, 'otázky k druhu až po Co jsi zač?');
    assert.match(html, /hadej-clues-empty/);
    assert.match(html, /data-hadej-form/);
    assert.match(html, /role="combobox"/);
    assert.match(html, /data-action="hadej-co-giveup"/);
    round = Co.ask(round, 'zaco');
    list = Co.history(round, coData);
    html = CoUi.playHtml(round, list, ui({ fresh: true, unlocked: true }));
    clean(html, 'po odhalení');
    assert.match(html, new RegExp(`Jsem ${Co.KINDS[round.item.kind].label}`));
    assert.doesNotMatch(html, /data-q="zaco"/, 'Co jsi zač? jen jednou');
    assert.match(html, /hadej-chip hadej-chip-kind hadej-chip-in hadej-d0/);
    assert.match(html, /hadej-flip/);
    assert.match(html, /hadej-sweep/);
    // Další otázka: v zápisu nejnovější nahoře, karta ukazuje poslední odpověď
    const next = Co.questionsFor(round).find(q => !q.asked && q.kind);
    round = Co.ask(round, next.id);
    list = Co.history(round, coData);
    html = CoUi.playHtml(round, list, ui());
    const last = list[list.length - 1];
    assert.equal(last.question, next.text);
    assert.match(CoUi.lastCardHtml(round, list), new RegExp(U.esc(last.answer).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    const clues = CoUi.cluesHtml(list);
    assert.ok(clues.indexOf(U.esc(next.text)) < clues.indexOf('Co jsi zač?'), 'nejnovější stopa nahoře');
    assert.doesNotMatch(html, /hadej-chip-in/, 'příchod jen při odemčení');
    // Špatný tip: karta Ne, to nejsem, v zápisu tip
    const wrong = coData.items.find(item => item.q !== round.item.q);
    round = Co.guess(round, wrong.q);
    list = Co.history(round, coData);
    html = CoUi.playHtml(round, list, ui({ confirm: true }));
    assert.match(html, /Ne, to nejsem\./);
    assert.match(html, new RegExp(`<small>Tip</small><b>${U.esc(wrong.n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</b>`));
    assert.match(html, /Opravdu\?/);
    assert.match(html, new RegExp(`data-hadej-points>${round.points}<`));
});

// Nový vzhled (21. 12. 2026, docs/sovicka/79-hadej-vzhled.md): hlavička s pruhem pracovny nebo cestovatelského stolu a Mudrlantem
// v medailonu ve hře i ve výsledku, v archivu i ve staré podobě hry (do 21. 12.), štítky s cenou mají žeton jen tam, kde cena existuje
test('Nový vzhled: hlavička s Mudrlantem v medailonu, žetony ceny jen u hry po stupních', () => {
    const co = Co.dailyRound(coData, DAY);
    const kde = Kde.dailyRound(kdeData, DAY);
    const views = [
        ['co hra', CoUi.playHtml(co, Co.history(co, coData), ui()), 'co', 'sova-detektiv-hlava'],
        ['co výsledek', CoUi.doneHtml(Co.giveUp(co), Co.history(co, coData), ui()), 'co', 'sova-detektiv-hlava'],
        ['co archiv', CoUi.playHtml(Co.archiveRound(coData, DAY), [], ui({ data: coData })), 'co', 'sova-detektiv-hlava'],
        ['kde hra', KdeUi.playHtml(kde, Kde.guesses(kde, kdeData), ui()), 'kde', 'sova-cestovatel-hlava'],
        ['kde výsledek', KdeUi.doneHtml(Kde.giveUp(kde), Kde.guesses(kde, kdeData), ui({ data: kdeData })), 'kde', 'sova-cestovatel-hlava']
    ];
    for (const [label, html, game, art] of views) {
        clean(html, label);
        assert.match(html, new RegExp(`<div data-hadej-head class="hadej-head hadej-head-${game} `), `${label}: hlavička s pruhem`);
        assert.match(html, new RegExp(`<span class="hadej-avatar" aria-hidden="true"><img src="icons/hadej/${art}\\.webp" alt="" draggable="false"></span>`), `${label}: medailon`);
    }
    // Stará podoba (hádanka 21. 12. 2026): štítky bez ceny, žádný žeton
    const old = CoUi.playHtml(co, Co.history(co, coData), ui());
    assert.match(old, /hadej-chip hadej-chip-zaco/);
    assert.doesNotMatch(old, /hadej-cena/);
    // Po stupních: každý štítek má žeton s cenou (bronz 1, stříbro 2, zlato 4 podle stupně v CSS)
    const tiers = Co.ask(Co.dailyRound(coData, '2026-12-22'), 'zaco');
    const offer = CoUi.playHtml(tiers, Co.history(tiers, coData), ui({ data: coData }));
    const chips = [...offer.matchAll(/data-cena="(\d)"[^>]*class="hadej-chip hadej-chip-t(\d)[^"]*">.*?<span class="hadej-cena" aria-hidden="true">(\d)<\/span><\/button>/g)];
    assert.equal(chips.length, 5);
    for (const [, cena, tier, coin] of chips) {
        assert.equal(coin, cena);
        assert.equal(Number(cena), Co.TIER_COST[Number(tier)]);
    }
    const css = read('src/input.css');
    for (const [tier, metal] of [[1, 'bronz'], [2, 'stribro'], [3, 'zlato']]) {
        assert.match(css, new RegExp(`\\.hadej-chip-t${tier} \\.hadej-cena, \\.hadej-cena\\.hadej-cena-t${tier} \\{ background-image: url\\(icons/hadej/zeton-${metal}\\.webp\\)`), `žeton ${metal} (i v okně s pravidly)`);
    }
});

test('Hádej, co jsem od 22. 12. 2026 a v archivu: pět otázek po stupních s cenou v kroužku, tip bez našeptávače, pravidla a nápověda podle dne', () => {
    const NEW = '2026-12-22';
    let round = Co.dailyRound(coData, NEW);
    let html = CoUi.playHtml(round, Co.history(round, coData), ui({ data: coData, day: NEW }));
    clean(html, 'začátek po stupních');
    const chips = [...html.matchAll(/<button type="button" data-action="hadej-co-ask" data-q="([a-zA-Z0-9]+)" data-cena="(\d)" aria-label="([^"]+)"[^>]*class="hadej-chip hadej-chip-t(\d)[^"]*">/g)];
    assert.deepEqual(chips.map(m => m[1]), ['clovek', 'zvire', 'mapa', 'stavba', 'zaco']);
    assert.deepEqual(chips.map(m => m[2]), ['1', '1', '1', '1', '4']);
    assert.deepEqual(chips.map(m => m[4]), ['1', '1', '1', '1', '3']);
    assert.equal(chips[0][3], 'Jsi člověk? Stojí 1\u00a0bod.');
    assert.equal(chips[4][3], 'Co jsi zač? Velká otázka, prozradí druh věci. Stojí 4\u00a0body.');
    assert.equal((html.match(/<span class="hadej-cena" aria-hidden="true">\d<\/span>/g) || []).length, 5);
    assert.match(html, /data-hadej-offer role="group" aria-label="Otázky pro Mudrlanta: obecné za 1\u00a0bod, navádějící za 2\u00a0body, velká za 4\u00a0body"/);
    assert.doesNotMatch(html, /hadej-chip-kind|hadej-chip-zaco/, 'štítky po stupních, ne podle druhu');
    assert.ok(html.includes(CoUi.TIERS_HINT), 'nápověda k cenám na začátku');
    // Tip bez našeptávače: žádný seznam návrhů ani combobox, obyčejné textové pole
    assert.match(html, /<form data-hadej-form data-hadej-typed class="hadej-guess/);
    assert.doesNotMatch(html, /data-hadej-suggest|role="combobox"|aria-autocomplete|role="listbox"/);
    assert.match(html, /data-hadej-input type="text" inputmode="text"/);
    // Hra z archivu (i za den před 22. 12.) také po stupních a bez našeptávače
    const archived = Co.archiveRound(coData, DAY);
    const archivedHtml = CoUi.playHtml(archived, [], ui({ data: coData }));
    clean(archivedHtml, 'archiv po stupních');
    assert.match(archivedHtml, /data-hadej-offer/);
    assert.match(archivedHtml, /data-hadej-typed/);
    assert.doesNotMatch(archivedHtml, /data-hadej-suggest/);
    // Po Co jsi zač?: velká otázka druhu nebo jména, nové štítky s příchodem, nápověda zmizí
    const before = Co.offerFor(round, coData).map(q => q.id);
    round = Co.ask(round, 'zaco');
    html = CoUi.playHtml(round, Co.history(round, coData), ui({ data: coData, day: NEW, prevOffer: before }));
    clean(html, 'po Co jsi zač? po stupních');
    assert.doesNotMatch(html, /data-q="zaco"/);
    assert.equal((html.match(/hadej-chip-t3/g) || []).length, 1, 'jedna velká otázka');
    assert.match(html, /hadej-chip hadej-chip-t3 hadej-chip-in hadej-d\d/);
    assert.ok(!html.includes(CoUi.TIERS_HINT));
    assert.match(html, new RegExp(`data-hadej-points>${round.points}<`));
    assert.equal(round.points, 4);
    // Hádanka dne 21. 12. 2026 beze změny: všechny otázky, Co jsi zač? zlatě, bez cen
    const old = CoUi.playHtml(Co.dailyRound(coData, DAY), [], ui({ data: coData }));
    assert.match(old, /hadej-chip hadej-chip-zaco/);
    assert.doesNotMatch(old, /hadej-cena|data-hadej-offer/);
    assert.match(old, /data-hadej-suggest/, 'hra dne 21. 12. s našeptávačem');
    assert.doesNotMatch(old, /data-hadej-typed/);
    // Pravidla v úvodu podle dne
    const introNew = U.introHtml(CoUi.GAME, Co.parse(null), ui({ day: NEW }));
    clean(introNew, 'úvod od 22. 12.');
    for (const [, text] of CoUi.rulesTiers({ mode: 'daily', day: NEW })) assert.ok(introNew.includes(U.esc(text)), text);
    assert.match(introNew, /Každá otázka stojí 1, 2 nebo 4\s?body\./);
    // Krátké řádky (na 360×640 s dolní lištou se vejdou jen čtyři), vše vysvětlí okno Jak se hraje
    for (const day of [NEW, '2026-12-23', '2026-12-26', '2027-01-04']) assert.ok(CoUi.rulesTiers({ mode: 'daily', day }).every(([, text], i) => text.length <= (i < 2 ? 46 : 62)), day);
    assert.match(introNew, /Do 20 bodů XP navíc/);
    // Od 23. 12. 2026 dražší navádějící a velká otázka (přání hráče 22. 12.) a levné otázky na druh, hranice XP navíc 28 bodů
    const introV2 = U.introHtml(CoUi.GAME, Co.parse(null), ui({ day: '2026-12-23' }));
    assert.match(introV2, /Každá otázka stojí 1, 3 nebo 6\s?bodů\./);
    assert.match(introV2, /Do 28 bodů XP navíc/);
    assert.match(introV2, /Druh věci prozradí otázka Co jsi zač\?/);
    assert.match(introNew, /Druh věci prozradí otázka Co jsi zač\?/);
    const introOld = U.introHtml(CoUi.GAME, Co.parse(null), ui());
    for (const [, text] of CoUi.RULES_OLD) assert.ok(introOld.includes(U.esc(text)), text);
    assert.match(introOld, /Do 8 bodů XP navíc/);
    // Výsledek: XP navíc a jiskry podle nových hranic (12 bodů je od 22. 12. skvělé pátrání)
    let won = Co.dailyRound(coData, NEW);
    won = Co.setTime(Co.guess(['clovek', 'zvire', 'mapa', 'stavba', 'zaco'].reduce((r, id) => Co.ask(r, id), won), won.item.q), 30000);
    const verdict = CoUi.verdictHtml(won, ui());
    assert.equal(won.points, 8);
    assert.match(verdict, /Mistrovská dedukce/);
    assert.match(verdict, /border-emerald-200/);
});

// Přání hráče 22. 12. 2026: napoprvé jasná a stručná pravidla v okně (hra se často otevírá rovnou z karty na Dnes, bez úvodu)
test('Hádej, co jsem: okno s pravidly napoprvé (pravidla podle kódu, žetony cen, Rozumím) a otazník v hlavičce hry po stupních', () => {
    // Bez kola (a ve volné hře, v hádance dne od 23. 12.) ceny 1, 3 a 6, v hádance 22. 12. ceny 1, 2 a 4
    const html = CoUi.rulesHtml(ui());
    clean(html, 'okno s pravidly');
    const practice = { mode: 'practice', day: '2026-12-23' };
    const dialog = CoUi.rulesDialog(practice);
    assert.match(html, /^<div data-hadej-pravidla /);
    assert.equal(CoUi.RULES_TITLE, 'Jak se hraje');
    // 4 až 5 krátkých řádků s ikonkou, bez středníků a tří teček, genderově neutrálně (žádné sám, sama, uhodl, uhodla)
    assert.ok(dialog.length >= 4 && dialog.length <= 5);
    const icons = read('icons.js');
    for (const [icon, text] of dialog) {
        assert.ok(icons.includes(`"${icon}":`), `ikona ${icon}`);
        assert.ok(html.includes(`data-lucide="${icon}"`), `ikona ${icon} v okně`);
        assert.ok(html.includes(U.esc(text)), text);
        assert.doesNotMatch(text, /;|…|\.\.\./, text);
        assert.doesNotMatch(text, /\b(sám|sama|uhodl|uhodla|ptal|ptala)\b/i, `${text}: genderově neutrálně`);
        assert.ok(text.length <= 110, `${text}: stručně`);
    }
    const all = dialog.map(([, text]) => text).join(' ');
    // Okruhy podle dat: osobnost, zvíře, místo (stát, město, hora, jezero, ostrov), stavba, dílo, jídlo a chemický prvek
    const kinds = new Set(Object.values(Co.KINDS).map(kind => kind.group));
    assert.deepEqual([...kinds].sort(), ['dilo', 'jidlo', 'osobnost', 'priroda', 'stavba', 'zeme', 'zvire']);
    for (const word of ['osobnost', 'zvíře', 'místo', 'stavbu', 'dílo', 'jídlo', 'chemický prvek']) assert.ok(all.includes(word), word);
    assert.ok(Object.values(Co.KINDS).some(kind => kind.label === 'chemický prvek'));
    // Ceny na žetonech podle Co.costsOf kola (pro čtečku i větou), velká otázka je Co jsi zač?
    const coinsOf = (text) => [...text.matchAll(/<span class="hadej-cena hadej-cena-t(\d)">(\d)<\/span>(obecná|navádějící|velká)/g)].map(([, tier, cost, label]) => [Number(tier), Number(cost), label]);
    assert.deepEqual(coinsOf(html), [[1, 1, 'obecná'], [2, 3, 'navádějící'], [3, 6, 'velká']]);
    assert.equal(CoUi.rulesPricesText(practice), 'Obecná otázka stojí 1\u00a0bod, navádějící 3\u00a0body, velká 6\u00a0bodů.');
    assert.ok(html.includes(`<span class="sr-only">${U.esc(CoUi.rulesPricesText(practice))}</span><span class="hadej-pravidla-ceny" aria-hidden="true">`));
    const daily22 = Co.dailyRound(coData, '2026-12-22');
    const html22 = CoUi.rulesHtml(ui({ round: daily22 }));
    assert.deepEqual(coinsOf(html22), [[1, 1, 'obecná'], [2, 2, 'navádějící'], [3, 4, 'velká']]);
    assert.ok(html22.includes(U.esc('Obecná otázka stojí 1\u00a0bod, navádějící 2\u00a0body, velká 4\u00a0body.')));
    assert.ok(html22.includes(`Do ${Co.pointsText(20)} XP navíc.`));
    assert.match(read('hadej-co-ui.js'), /deps\.showDialog\(RULES_TITLE, rulesHtml\(\{ style: deps\.style, round \}\)\)/, 'okno ve hře podle kola');
    assert.equal(Co.tierOf('zaco'), 3);
    assert.ok(all.includes(`Velká otázka ${Co.QUESTIONS.zaco.text} prozradí druh věci`));
    // Špatný tip stojí bod, napsaný tip v hře po stupních (bez našeptávače), méně bodů je lepší, XP navíc do hranice kola
    const round = Co.dailyRound(coData, '2026-12-22');
    assert.equal(Co.guessText(round, 'Nesmysl').points, round.points + 1);
    // Skoro správný tip nic nestojí: ve volné hře hned, v hádance dne od 26. 12. 2026
    assert.ok(all.includes('Špatný tip stojí bod, skoro správný nic.'));
    assert.ok(CoUi.rulesHtml(ui({ round })).includes('Špatný tip stojí bod.'));
    assert.ok(CoUi.rulesHtml(ui({ round: { ...round, day: '2026-12-26' } })).includes('Špatný tip stojí bod, skoro správný nic.'));
    assert.ok(all.includes(`Do ${Co.pointsText(Co.LIMITS_V2.bonus)} XP navíc.`));
    assert.equal(Co.LIMITS_TIERS.bonus, 20);
    assert.equal(Co.LIMITS_V2.bonus, 28);
    assert.ok(Co.rankValue({ ...round, points: 3, won: true, ms: 90000 }) < Co.rankValue({ ...round, points: 4, won: true, ms: 1000 }), 'méně bodů je lepší');
    assert.ok(Co.rankValue({ ...round, points: 3, won: true, ms: 20000 }) < Co.rankValue({ ...round, points: 3, won: true, ms: 30000 }), 'při shodě rozhodne čas');
    // Rozumím zavře okno jako ostatní okna aplikace (data-close) a má fokus
    assert.match(html, /<button type="button" data-close data-autofocus class="btn-3d [^"]*bg-brand-700"><i data-lucide="check" class="h-5 w-5"><\/i> Rozumím<\/button>/);
    // Vlastní klíč v úložišti (stav hry čte Co.parse, které neznámá pole zahodí), verze pravidel
    assert.equal(CoUi.RULES_KEY, 'mudrlant.hadejCo.pravidla');
    assert.notEqual(CoUi.RULES_KEY, Co.KEY);
    assert.equal(CoUi.RULES_VERSION, 2, 'dražší otázky: okno se ukáže znovu');
    assert.deepEqual(Co.parse({ ...Co.savePlay(Co.parse(null), round), pravidla: 1 }).play.q, round.item.q);
    // Otazník v hlavičce: jen ve hře po stupních (hádanka od 22. 12., volná hra, archiv) a jen s oknem aplikace (ui.help)
    const help = /<button type="button" data-action="hadej-co-pravidla" aria-label="Pravidla hry" title="Pravidla hry" class="hadej-help [^"]*"><i data-lucide="circle-help" class="h-5 w-5"><\/i><\/button>/;
    assert.match(CoUi.playHtml(round, [], ui({ data: coData, help: true })), help);
    assert.match(CoUi.playHtml(Co.archiveRound(coData, DAY), [], ui({ data: coData, help: true })), help);
    assert.match(CoUi.playHtml(Co.practiceRound(coData, 'easy', 'abc', [], '2026-12-22'), [], ui({ data: coData, help: true })), help);
    assert.doesNotMatch(CoUi.playHtml(round, [], ui({ data: coData })), /hadej-co-pravidla/, 'bez okna aplikace bez otazníku');
    assert.doesNotMatch(CoUi.playHtml(Co.dailyRound(coData, DAY), [], ui({ data: coData, help: true })), /hadej-co-pravidla/, 'hádanka 21. 12. po staru bez otazníku');
    assert.doesNotMatch(CoUi.doneHtml(Co.giveUp(round), [], ui({ help: true })), /hadej-co-pravidla/, 'výsledek bez otazníku');
    assert.doesNotMatch(KdeUi.playHtml(Kde.dailyRound(kdeData, DAY), [], ui({ help: true })), /pravidla/, 'Hádej, kde jsem bez otazníku');
    // Na úzkém displeji (do 400 px) je s otazníkem Vzdát jen ikona, ať se název vejde na jeden řádek
    assert.match(read('src/input.css'), /@media \(max-width: 400px\) \{\s*\.hadej-head:has\(\.hadej-help\) \[data-action\$="-giveup"\]:not\(\.bg-rose-600\) \{ width: 2\.25rem;[^}]*font-size: 0; \}/);
    // Ovladač: okno při prvním vstupu do kola s novými pravidly, zápis po zavření, čas při otevřeném okně stojí, otazník ho otevře znovu
    const source = read('hadej-co-ui.js');
    assert.match(source, /if \(view === 'play' && Co\.usesTiers\(round\) && !rulesSeen\(\)\) showRules\(\);/);
    assert.match(source, /const runClock = \(\) => \{ if \(!startedAt && round && !round\.done && view === 'play' && !rulesOpen\) startedAt = Date\.now\(\); \};/);
    assert.match(source, /\[`\$\{ID\}-pravidla`\]: \(\) => showRules\(\)/);
    assert.match(read('app.js'), /const hadejDeps = \(game\) => \(\{[\s\S]*?\n        showDialog,\n/);
});

test('Hádej, co jsem: spis s razítkem a připíchnutou fotkou (jen když ji věc má), výsledek, archiv', () => {
    let round = Co.dailyRound(coData, DAY);
    round = Co.setTime(Co.guess(Co.ask(round, 'zaco'), round.item.q), 64000);
    const list = Co.history(round, coData);
    const html = CoUi.doneHtml(round, list, ui({ celebrate: true, rankHtml: '<div data-mg-strip></div>' }));
    clean(html, 'výsledek');
    assert.match(html, /data-hadej="done"/);
    assert.match(html, /hadej-stamp hadej-stamp-ok hadej-stamp-in/);
    assert.match(html, />Vyřešeno</);
    assert.match(html, new RegExp(`data-hadej-answer[^>]*>${U.esc(round.item.n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}<`));
    assert.match(html, /data-mg-strip/, 'pořadí dne u hádanky dne');
    assert.match(html, /1\u00a0min 4\u00a0s/);
    assert.match(html, /data-action="hadej-co-start"[^>]*>.*Hrát volně/s);
    if (round.item.im) {
        assert.match(html, /<img data-hadej-photo src="https:\/\/upload\.wikimedia\.org\/[^"]+" data-alt-src="https:\/\/upload\.wikimedia\.org\//);
    }
    const lost = Co.giveUp(Co.dailyRound(coData, DAY));
    const archive = CoUi.doneHtml({ ...lost, archive: true }, Co.history(lost, coData), ui());
    assert.match(archive, />Nevyřešeno</);
    assert.match(archive, /hadej-stamp-no/);
    assert.match(archive, /data-action="archiv-back" data-archiv-day="2026-12-21"/);
    assert.match(archive, /archiv 21\. 12\./);
    assert.doesNotMatch(archive, /hadej-stamp-in/);
    // S fotkou: nahoře na spisu připíchnutá připínáčkem (za textem, vpravo), ve výsledku se snese na spis
    const photo = { ...round.item, im: 'Impala male.jpg', ih: '54' };
    const pinned = CoUi.caseHtml({ ...round, item: photo }, ui({ celebrate: true }));
    assert.match(pinned, /class="hadej-case hadej-case-photo /);
    assert.match(pinned, /data-hadej-photo-box class="hadej-pinned relative shrink-0 hadej-pinned-in"/);
    assert.match(pinned, /<img data-hadej-photo src="https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/5\/54\/Impala_male\.jpg\/330px-Impala_male\.jpg" data-alt-src=/);
    assert.match(pinned, /<span class="hadej-pin" aria-hidden="true"><\/span>/);
    assert.ok(pinned.indexOf('data-hadej-answer') < pinned.indexOf('data-hadej-photo-box'), 'fotka vpravo za textem');
    assert.doesNotMatch(CoUi.caseHtml({ ...round, item: photo }, ui()), /hadej-pinned-in/, 'bez oslavy bez snesení');
    // Bez fotky: jen text, žádné místo pro fotku ani náhradní obrázek
    const noPhoto = CoUi.caseHtml({ ...round, item: { ...round.item, im: '', ih: '' } }, ui());
    assert.doesNotMatch(noPhoto, /data-hadej-photo|hadej-pinned|hadej-pin|hadej-case-photo|spis\.webp/);
});

test('Hádej, kde jsem: kompas, nápovědy, tipy se vzdáleností a směrem od třetího špatného tipu', () => {
    let round = Kde.dailyRound(kdeData, DAY);
    let list = Kde.guesses(round, kdeData);
    let html = KdeUi.playHtml(round, list, ui());
    clean(html, 'začátek');
    assert.match(html, /hadej-needle hadej-needle-idle/);
    // Hádej, kde jsem má našeptávač dál (i od 22. 12. 2026), bez našeptávače je jen Hádej, co jsem
    for (const day of [DAY, '2026-12-22']) {
        const bar = KdeUi.playHtml(Kde.dailyRound(kdeData, day), [], ui({ day }));
        assert.match(bar, /data-hadej-suggest/);
        assert.match(bar, /role="combobox"/);
        assert.doesNotMatch(bar, /data-hadej-typed/);
    }
    assert.match(html, /Čti nápovědy a tipni si místo\./);
    assert.equal((html.match(/class="hadej-hint hadej-papir-\d"/g) || []).length, Kde.START_HINTS);
    assert.match(html, /hadej-hint-locked/);
    assert.match(html, new RegExp(`hádanka dne · nápověda ${Kde.START_HINTS} z ${round.hints.length}`));
    for (const letter of ['s', 'v', 'j', 'z']) assert.match(html, new RegExp(`hadej-at-${letter}`));
    // Tři špatné tipy daleko od místa (města z jiného konce světa)
    const far = kdeData.cities.filter(city => city.q !== round.item.q && H.num(city.la) !== null).slice(0, 400)
        .sort((a, b) => Math.abs(b.la - round.item.la) - Math.abs(a.la - round.item.la)).slice(0, 3);
    for (const [index, city] of far.entries()) {
        round = Kde.guess(round, city.q, kdeData);
        list = Kde.guesses(round, kdeData);
        html = KdeUi.playHtml(round, list, ui({ fresh: true, freshHint: Kde.shownHints(round) - 1 }));
        clean(html, `tip ${index + 1}`);
        assert.match(html, /data-hadej-km data-km="\d+"/);
        assert.match(html, /hadej-hint hadej-papir-\d hadej-hint-in/);
        assert.equal((html.match(/class="hadej-pill/g) || []).length, index + 1);
        if (index < Kde.DIRECTION_FROM - 1) assert.match(html, /hadej-needle-idle/, 'směr ještě ne');
    }
    assert.doesNotMatch(html, /hadej-needle-idle/, 'od třetího špatného tipu střelka ukazuje');
    assert.match(html, /aria-label="Kompas: místo leží od posledního tipu /);
    assert.match(html, /hadej-pill hadej-pill-in/);
});

test('Částečný tip (přání hráče 22. 12. 2026): medvěd u Medvěda ušatého je zlatá karta Ano, ale buď přesnější, Medvěd hnědý škrtnutý s Blízko', () => {
    const bear = coData.items.find(item => item.n === 'Medvěd ušatý');
    const brown = coData.items.find(item => item.n === 'Medvěd hnědý');
    for (const day of ['2026-12-22', '2026-12-23']) {
        let round = Co.guessText({ ...Co.dailyRound(coData, day), item: bear }, 'medvěd');
        let list = CoUi.historyOf(round, coData);
        assert.equal(list[0].close, 'part');
        let html = CoUi.playHtml(round, list, ui({ data: coData, day, fresh: true }));
        clean(html, 'Co jsem po částečném tipu');
        assert.match(CoUi.lastCardHtml(round, list), /hadej-tone-word[\s\S]*Tip: medvěd<\/p><p data-hadej-verdict="part"[^>]*text-gold-800[^>]*>Ano, ale buď přesnější!/);
        assert.match(html, /hadej-clue hadej-tone-word[^"]*"><i data-lucide="search"[^>]*><\/i><span class="min-w-0 flex-1"><small>Tip, část názvu sedí<\/small><b>medvěd<\/b>/);
        assert.equal(round.points, 1, 'částečný tip stojí bod jako špatný tip');
        round = Co.guess(round, brown.q);
        list = CoUi.historyOf(round, coData);
        assert.equal(list[1].close, 'kin');
        html = CoUi.playHtml(round, list, ui({ data: coData, day }));
        clean(html, 'Co jsem po blízkém druhu');
        assert.match(CoUi.lastCardHtml(round, list), /hadej-tone-miss[\s\S]*Tip: Medvěd hnědý<\/p><p data-hadej-verdict="kin"[^>]*text-rose-700[^>]*>Blízko, ale jiný druh\./);
        assert.match(html, /<small>Tip, blízko, jiný druh<\/small><b>Medvěd hnědý<\/b>/);
        const done = CoUi.doneHtml(Co.guess(round, bear.q), CoUi.historyOf(Co.guess(round, bear.q), coData), ui({ day })) + CoUi.cluesHtml(CoUi.historyOf(Co.guess(round, bear.q), coData)); // zápis je v okně
        clean(done, 'Co jsem výsledek s částečným tipem');
        assert.match(done, /<small>Tip, část názvu sedí<\/small><b>medvěd<\/b>/);
    }
    // Stará hra s našeptávačem (do 21. 12. 2026) se nevyhodnocuje: obyčejný špatný tip
    const old = Co.guessText({ ...Co.dailyRound(coData, DAY), item: bear }, 'medvěd');
    const oldList = CoUi.historyOf(old, coData);
    assert.equal(oldList[0].close, undefined);
    assert.match(CoUi.lastCardHtml(old, oldList), /text-rose-700[^>]*>Ne, to nejsem\./);
    for (const text of [...Object.values(CoUi.CLOSE_LABEL)]) assert.doesNotMatch(text, /…|\.\.\.|;/);
});

test('Rodové jméno v hádance dne (od 23. 12. 2026): karta tipu Tip: Volavka a Ano, je to Volavka rusohlavá!, celé jméno beze změny', () => {
    const heron = coData.items.find(item => item.n === 'Volavka rusohlavá');
    const start = Co.ask({ ...Co.dailyRound(coData, '2026-12-23'), item: heron }, 'zvire');
    const won = Co.guess(start, heron.q, true);
    const list = CoUi.historyOf(won, coData);
    assert.equal(list.at(-1).genus, true);
    assert.match(CoUi.lastCardHtml(won, list), /hadej-tone-yes[\s\S]*Tip: Volavka<\/p><p data-hadej-verdict="genus"[^>]*text-emerald-800[^>]*>Ano, je to Volavka rusohlavá!/);
    const done = CoUi.doneHtml(won, list, ui({ day: '2026-12-23' })) + CoUi.cluesHtml(list);
    clean(done, 'Co jsem výsledek s rodovým jménem');
    assert.match(done, /<li class="hadej-clue hadej-tone-yes" data-hadej-genus><i data-lucide="check"[^>]*><\/i><span class="min-w-0 flex-1"><small>Tip: Volavka<\/small><b>Ano, je to Volavka rusohlavá!<\/b>/);
    assert.match(done, /data-hadej-answer[^>]*>Volavka rusohlavá</);
    // Celé jméno: karta jako dřív
    const full = Co.guess(start, heron.q);
    const fullList = CoUi.historyOf(full, coData);
    assert.match(CoUi.lastCardHtml(full, fullList), /Tip: Volavka rusohlavá<\/p><p data-hadej-verdict="right"[^>]*>Ano, to jsem já!/);
    assert.match(CoUi.doneHtml(full, fullList, ui({ day: '2026-12-23' })) + CoUi.cluesHtml(fullList), /<small>Tip<\/small><b>Volavka rusohlavá<\/b>/);
    assert.doesNotMatch(CoUi.doneHtml(full, fullList, ui({ day: '2026-12-23' })) + CoUi.cluesHtml(fullList), /data-hadej-genus/);
});

test('Otázky na druh (od 23. 12. 2026): štítky Město?, Ostrov?, po odhalení Jsem ostrov a otázky druhu, výjimka se žlutou značkou', () => {
    const Druhy = require('../hadej-co-druhy.js');
    const gotland = coData.items.find(item => item.n === 'Gotland');
    const day = '2026-12-23';
    let round = ['zvire', 'mapa', 'stavba'].reduce((r, id) => Co.ask(r, id), { ...Co.dailyRound(coData, day), item: gotland });
    let html = CoUi.playHtml(round, Co.history(round, coData), ui({ data: coData, day }));
    clean(html, 'Co jsem s otázkami na druh');
    assert.match(html, /data-q="jeMesto"[\s\S]*>Město\?</);
    assert.match(html, /data-q="zaco"/);
    // Okruh hráč z odpovědí zná (Ano na mapě), hlavička ho ukáže, druh ještě ne
    assert.match(html, /data-hadej-circle[^>]*>Jsem místo na mapě</);
    assert.doesNotMatch(html, /data-hadej-kind/);
    assert.match(CoUi.playHtml(Co.dailyRound(coData, day), [], ui({ data: coData, day })), /okruh je tajný/);
    // Hráč se ptá otázkami na druh z nabídky (Jsi stát?, Jsi město?, Jsi hora?, Jsi ostrov?), až druh zná
    let before = [];
    while (!round.revealed) {
        before = Co.offerFor(round, coData).map(q => q.id);
        round = Co.ask(round, before.find(id => id.startsWith('je')));
    }
    assert.equal(round.log[round.log.length - 1][1], 'jeOstrov');
    html = CoUi.playHtml(round, Co.history(round, coData), ui({ data: coData, day, prevOffer: before }));
    clean(html, 'Co jsem po odhalení druhu otázkami');
    assert.match(html, /data-hadej-kind[^>]*>Jsem ostrov</);
    assert.doesNotMatch(html, /data-q="zaco"/, 'Co jsi zač? po odhalení zmizí');
    assert.match(html, /hadej-chip-in/, 'otázky druhu přijedou');
    assert.match(CoUi.lastCardHtml(round, Co.history(round, coData)), /hadej-tone-yes[\s\S]*Jsi ostrov\?[\s\S]*Ano\./);
    // Výjimka: Baťův mrakodrap je v datech stavba, Jsi věž nebo mrakodrap? řekne obojí se žlutou značkou
    const bata = coData.items.find(item => item.n === 'Baťův mrakodrap');
    const bent = Co.ask(['mapa', 'stavba'].reduce((r, id) => Co.ask(r, id), { ...Co.dailyRound(coData, day), item: bata }), 'jeVez');
    const list = Co.history(bent, coData);
    assert.equal(list[list.length - 1].answer, Druhy.BENT.jinam);
    assert.equal(CoUi.toneOf(Druhy.BENT.jinam), 'word');
    assert.equal(CoUi.toneOf(Druhy.BENT.sem), 'word');
    assert.match(CoUi.cluesHtml(list), /hadej-clue hadej-tone-word[^"]*"><i data-lucide="quote"/);
    // Hádanka 22. 12. beze změny: bez otázek na druh
    const old = ['zvire', 'mapa', 'stavba'].reduce((r, id) => Co.ask(r, id), { ...Co.dailyRound(coData, '2026-12-22'), item: gotland });
    assert.doesNotMatch(CoUi.playHtml(old, Co.history(old, coData), ui({ data: coData, day: '2026-12-22' })), /data-q="je[A-Z]/);
    for (const id of Druhy.NEW_IDS) assert.doesNotMatch(CoUi.SHORT[id], /…|\.\.\.|;/, id);
});

test('Napsaný tip mimo data hry: Co jsem jako špatný tip (Ne, to nejsem), Kde jsem Tady nejsem bez vzdálenosti, nikde neznám', () => {
    const typed = 'Eduard <Bass>';
    let co = Co.ask(Co.dailyRound(coData, DAY), 'zaco');
    co = Co.guessText(co, typed);
    const coList = Co.history(co, coData);
    const coHtml = CoUi.playHtml(co, coList, ui({ fresh: true }));
    clean(coHtml, 'Co jsem po napsaném tipu');
    assert.match(CoUi.lastCardHtml(co, coList), /Tip: Eduard &lt;Bass&gt;<\/p><p[^>]*text-rose-700[^>]*>Ne, to nejsem\./);
    assert.match(coHtml, /hadej-tone-miss/);
    assert.match(coHtml, /<small>Tip<\/small><b>Eduard &lt;Bass&gt;<\/b>/);
    assert.match(coHtml, new RegExp(`data-hadej-points>${co.points}<`));
    assert.equal(co.points, 2);
    co = Co.setTime(Co.guess(co, co.item.q), 20000);
    const coDone = CoUi.doneHtml(co, Co.history(co, coData), ui()) + CoUi.cluesHtml(Co.history(co, coData));
    clean(coDone, 'Co jsem výsledek s napsaným tipem');
    assert.match(coDone, /<small>Tip<\/small><b>Eduard &lt;Bass&gt;<\/b>/);
    assert.match(coDone, /špatné tipy: 1/);
    let kde = Kde.dailyRound(kdeData, DAY);
    kde = Kde.guessText(kde, typed);
    let kdeList = Kde.guesses(kde, kdeData);
    let kdeHtml = KdeUi.playHtml(kde, kdeList, ui({ fresh: true, freshHint: Kde.shownHints(kde) - 1 }));
    clean(kdeHtml, 'Kde jsem po napsaném tipu');
    assert.match(kdeHtml, /Tip: Eduard &lt;Bass&gt;/);
    assert.match(kdeHtml, /data-hadej-typed[^>]*>Tady nejsem\./);
    assert.match(kdeHtml, /Vzdálenost ukáže tip z nabídky\./);
    assert.doesNotMatch(kdeHtml, /data-hadej-km/, 'bez vzdálenosti');
    assert.match(kdeHtml, /hadej-needle-idle/, 'bez směru');
    assert.match(kdeHtml, /<li class="hadej-pill hadej-pill-in"><b>Eduard &lt;Bass&gt;<\/b><\/li>/);
    assert.equal((kdeHtml.match(/class="hadej-hint hadej-papir-\d(?: hadej-hint-in)?"/g) || []).length, Kde.START_HINTS + 1, 'přibyla nápověda');
    // Po tipu z nabídky karta zase ukáže vzdálenost, štítek napsaného tipu zůstane bez ní
    const far = kdeData.cities.find(city => city.q !== kde.item.q && city.co !== kde.item.q && city.q !== kde.item.co);
    kde = Kde.guess(kde, far.q, kdeData);
    kdeList = Kde.guesses(kde, kdeData);
    kdeHtml = KdeUi.playHtml(kde, kdeList, ui());
    assert.match(kdeHtml, /data-hadej-km data-km="\d+"/);
    assert.equal((kdeHtml.match(/class="hadej-pill/g) || []).length, 2);
    kde = Kde.giveUp(kde);
    const kdeDone = KdeUi.doneHtml(kde, Kde.guesses(kde, kdeData), ui({ data: kdeData })) + KdeUi.guessesHtml(Kde.guesses(kde, kdeData)); // tipy jsou v okně Mapa tipů
    clean(kdeDone, 'Kde jsem výsledek s napsaným tipem');
    assert.match(kdeDone, /<b>Eduard &lt;Bass&gt;<\/b><\/li>/);
    for (const html of [coHtml, coDone, kdeHtml, kdeDone]) assert.doesNotMatch(html, /neznám/i);
    assert.doesNotMatch(read('hadej-ui.js'), /neznám/i, 'řádek s tipem neříká, že tip nezná');
});

test('Hádej, kde jsem: pohlednice s fotkou, razítko, všechny nápovědy, archiv', () => {
    let round = Kde.dailyRound(kdeData, DAY);
    round = Kde.setTime(Kde.guess(round, round.item.q, kdeData), 23000);
    const list = Kde.guesses(round, kdeData);
    const html = KdeUi.doneHtml(round, list, ui({ data: kdeData, celebrate: true }));
    clean(html, 'výsledek');
    assert.match(html, /hadej-postcard hadej-postcard-in/);
    assert.match(html, />Nalezeno</);
    assert.match(html, />Pozdrav</);
    assert.match(html, /hadej-stamp-in/);
    // Nápovědy jsou od 30. 12. 2026 v okně pod tlačítkem, ne jako proužek na výsledku
    assert.doesNotMatch(html, /data-hadej-hints/);
    assert.match(html, /data-action="hadej-kde-napovedy"/);
    const hints = KdeUi.hintsHtml(round, { all: true });
    assert.equal((hints.match(/<li class="hadej-hint/g) || []).length, round.hints.length, 'v okně všechny nápovědy');
    assert.doesNotMatch(hints, /hadej-hint-locked/);
    assert.match(html, /Trefa na první pokus/);
    assert.match(html, /1\stip/);
    const label = KdeUi.labelOf(round.item, kdeData);
    assert.ok(label.length > 2, `popisek místa: ${label}`);
    const lost = Kde.giveUp(Kde.dailyRound(kdeData, DAY));
    const archive = KdeUi.doneHtml({ ...lost, archive: true }, Kde.guesses(lost, kdeData), ui({ data: kdeData }));
    clean(archive, 'archiv');
    assert.match(archive, />Nenalezeno</);
    assert.match(archive, /data-action="archiv-back"/);
});

test('Obrázky, precache a vzhled: každý obrázek hry existuje a je v sw.js, třídy z HTML jsou v CSS', () => {
    // Seznam předem ukládaných souborů (APP_SHELL) přímo ze sw.js
    const sandbox = { self: { location: { origin: 'https://app.test' }, addEventListener: () => {} }, caches: {}, URL, Request: class {}, Response: {}, fetch: () => {} };
    require('node:vm').runInNewContext(`${read('sw.js')}\n;this.SHELL = APP_SHELL;`, sandbox);
    const shell = sandbox.SHELL;
    const css = read('src/input.css');
    // Nový vzhled (docs/obrazky/88-hadej-vzhled.md): papíry, pečeti, žetony, ozdoby, nástěnka, mapa, pruhy hlaviček, razítka a sovy
    const look = [...['svitek', 'pergamen', 'kartoteka', 'listek', 'telegram', 'denik', 'vystrizek', 'letenka', 'stitek', 'mapa', 'jizdenka', 'obalka', 'zapisnik', 'desky'].map(id => `papir-${id}`),
        'pecet-zelena', 'pecet-cervena', 'pecet-zlata', 'pecet-modra', 'zeton-bronz', 'zeton-stribro', 'zeton-zlato', 'spendlik-cerveny', 'spendlik-zluty', 'spendlik-modry',
        'sponka', 'paska', 'obalka-zavrena', 'korek', 'korek-ram', 'mapa-podklad', 'pas-pracovna', 'pas-cesta', 'razitko-zelene', 'razitko-cervene', 'razitko-zrno',
        'sova-detektiv', 'sova-detektiv-hlava', 'sova-cestovatel-hlava'];
    for (const name of look) assert.ok(css.includes(`icons/hadej/${name}.webp`) || [CoUi.GAME.headArt, KdeUi.GAME.headArt].includes(name), `${name} se používá`);
    // Každý obrázek z icons/hadej, na který CSS odkazuje, existuje a je v precache
    const inCss = [...new Set([...css.matchAll(/url\(icons\/hadej\/([\w-]+)\.webp\)/g)].map(m => m[1]))];
    for (const name of [...new Set(['detektiv', 'cestovatel', 'kompas', 'strelka', 'lupa', 'pohlednice', 'spis', ...look, ...inCss])]) {
        assert.ok(fs.existsSync(path.join(ROOT, `icons/hadej/${name}.webp`)), `obrázek ${name}`);
        assert.ok(shell.includes(`icons/hadej/${name}.webp`), `precache ${name}`);
    }
    for (const art of [Co.ART, Kde.ART]) assert.ok(fs.existsSync(path.join(ROOT, `icons/topics/${art}.webp`)), `ikona ${art}`);
    // Třídy hadej-* z HTML obou her mají pravidlo v CSS (kromě značek pro skripty a tónů bez vlastního vzhledu)
    let co = Co.dailyRound(coData, DAY);
    co = Co.ask(co, 'zaco');
    let kde = Kde.dailyRound(kdeData, DAY);
    const kdePlay = KdeUi.playHtml(kde, Kde.guesses(kde, kdeData), ui({ fresh: true, freshHint: 1 }));
    kde = Kde.guess(kde, kde.item.q, kdeData);
    // Hádanka po stupních (od 22. 12. 2026): štítky s cenou
    const tiers = Co.ask(Co.ask(Co.dailyRound(coData, '2026-12-22'), 'clovek'), 'zaco');
    const html = [
        U.introHtml(CoUi.GAME, Co.parse(null), ui()), CoUi.playHtml(co, Co.history(co, coData), ui({ fresh: true, unlocked: true })),
        CoUi.playHtml(tiers, Co.history(tiers, coData), ui({ data: coData, prevOffer: [] })),
        CoUi.doneHtml(Co.guess(co, co.item.q), Co.history(co, coData), ui({ celebrate: true })), kdePlay,
        CoUi.caseHtml({ ...Co.guess(co, co.item.q), item: { ...co.item, im: 'Foto.jpg', ih: 'ab' } }, ui({ celebrate: true })),
        KdeUi.doneHtml(kde, Kde.guesses(kde, kdeData), ui({ data: kdeData, celebrate: true })), U.suggestItemsHtml([{ q: 'Q1', n: 'Praha', label: 'město' }], 0),
        // Okno s pravidly napoprvé a otazník v hlavičce hry po stupních
        CoUi.rulesHtml(ui()), CoUi.playHtml(tiers, Co.history(tiers, coData), ui({ data: coData, help: true }))
    ].join('');
    const MARKS = new Set(['hadej-hero-co', 'hadej-guess', 'hadej-tone-start']);
    const missing = [...classesOf(html)].filter(name => !MARKS.has(name) && !new RegExp(`\\.${name}(?![\\w-])`).test(css));
    assert.deepEqual(missing, []);
    // Ikony Lucide z HTML (i pravidla v úvodu obou her a značky stop) jsou v icons.js
    const icons = read('icons.js');
    const used = new Set([...html.matchAll(/data-lucide="([a-z0-9-]+)"/g)].map(m => m[1]));
    U.introHtml(KdeUi.GAME, Kde.parse(null), ui()).replace(/data-lucide="([a-z0-9-]+)"/g, (m, name) => used.add(name));
    for (const tone of ['Ano.', 'Ne.', 'Asie']) used.add(CoUi.cluesHtml([{ type: 'q', question: 'x', answer: tone }]).match(/data-lucide="([a-z0-9-]+)"/)[1]);
    assert.deepEqual([...used].filter(name => !icons.includes(`"${name}":`)), []);
});

test('Pomocníci: popisek dne, počítadlo bez prohlížeče nic nedělá, data se po chybě načtou znovu', async () => {
    assert.equal(U.dayLabel('2026-12-05'), '5. 12.');
    assert.doesNotThrow(() => U.countUp(null, 100));
    assert.doesNotThrow(() => U.sparks(null, false));
    let calls = 0;
    const load = U.dataLoader(() => { calls++; if (calls === 1) throw new Error('síť'); return { items: [] }; }, (raw) => ({ ...raw, ready: true }));
    await assert.rejects(load());
    assert.deepEqual(await load(), { items: [], ready: true });
    assert.equal(await load(), await load(), 'podruhé z paměti');
    assert.equal(calls, 2);
    const items = U.suggestItemsHtml([{ q: 'Q1', n: 'A <b>', label: '' }, { q: 'Q2', n: 'B', label: 'stát' }], 1);
    assert.match(items, /A &lt;b&gt;/);
    assert.match(items, /aria-selected="true" data-q="Q2" class="hadej-option hadej-option-on"/);
    // Název ve výsledku: písmo se zmenšuje, dokud se nejdelší slovo nevejde (šířka slova úměrná velikosti), zalomení kdekoli až pod 10 px
    const answer = (chars) => {
        let size = 17;
        const classes = new Set();
        const el = { clientWidth: 100, get scrollWidth() { return Math.max(100, Math.round(chars * size * 0.62)); },
            style: { setProperty: (name, value) => { size = parseFloat(value); } }, classList: { add: (name) => classes.add(name) } };
        const prev = global.getComputedStyle;
        global.getComputedStyle = () => ({ fontSize: '17px' });
        try { U.fitAnswer({ querySelector: () => el }); } finally { global.getComputedStyle = prev; }
        return { size, wrap: classes.has('wrap-anywhere') };
    };
    assert.deepEqual(answer(8), { size: 17, wrap: false }, 'Almaty se nemění');
    assert.deepEqual(answer(12), { size: 13, wrap: false }, 'Yamoussoukro se zmenší');
    assert.deepEqual(answer(19), { size: 10, wrap: true }, 'RheinEnergieStadion se na úzké pohlednici zalomí');
    assert.doesNotThrow(() => U.fitAnswer(null));
});

// Liga duelu proti lidem v aplikaci (duel-liga-ui.js, docs/sovicka/98-duel-proti-lidem.md oddíl 98.24): věty okna výsledku, okno Liga duelu,
// kdo ji smí vidět a co se stane bez připojení nebo se starší databází. Vzhled a cesty mezi okny hlídá tests/e2e-duel-liga.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const Liga = require('../duel-liga-ui.js');
const Server = require('../duel-server.js');

const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const over = (vysledek, more = {}) => ({ vysledek, proc: 'hp', pocita: true, xp: 25, ...more });
const raw = (more = {}) => ({ rating: 1064, liga: 'bronz', her: 6, vyhry: 4, prohry: 1, remizy: 1, month: '2026-12', seasons: [{ month: '2026-12', league: 'bronz', peak: 1088, games: 6, finished: false }], best: null, ...more });
const helpers = { esc: (x) => x, frameAvatar: (frame) => `<i data-frame="${frame}"></i>`, frameTitle: (frame) => ({ 'duel-stribro': 'Stříbrná karta', 'duel-zlato': 'Zlatá karta', 'duel-platina': 'Platinová karta', 'duel-diamant': 'Diamantová karta', 'duel-mistr': 'Karta Mistra' }[frame] || '') };
const noFrames = { ...helpers, frameTitle: () => '' };

test('okno výsledku: změna v lize, postup a sestup', () => {
    const win = Liga.endView(over('win'), { zmena: 14, rating: 1064, nad_limit: false });
    assert.deepEqual([win.kind, win.league.id, plain(win.left)], ['zmena', 'bronz', 'zbývá 36 do Stříbra']);
    assert.ok(win.from < win.to, 'pruh jede od starého stavu nahoru');
    assert.equal(plain(Liga.endHtml(over('win'), { zmena: 14, rating: 1064 })), 'Bronz +14 Liga duelu 1064, zbývá 36 do Stříbra');
    const up = Liga.endView(over('win'), { zmena: 14, rating: 1104 });
    assert.deepEqual([up.kind, up.league.id, up.from], ['postup', 'stribro', 0]);
    assert.match(plain(Liga.endHtml(over('win'), { zmena: 14, rating: 1104 })), /^Postup do Stříbra! \+14 Liga duelu 1104, zbývá 146 do Zlata$/);
    const down = Liga.endView(over('loss'), { zmena: -12, rating: 1092 });
    assert.deepEqual([down.kind, down.league.id, down.from], ['sestup', 'bronz', 1]);
    assert.match(plain(Liga.endHtml(over('loss'), { zmena: -12, rating: 1092 })), /^Sestup do Bronzu −12 /);
    assert.match(plain(Liga.endHtml(over('draw'), { zmena: 0, rating: 1720 })), /^Mistr ±0 Liga duelu 1720, nejvyšší liga$/);
    // Přesně na hranici je hráč už ve vyšší lize
    assert.equal(Liga.endView(over('win'), { zmena: 10, rating: 1100 }).kind, 'postup');
    assert.equal(Liga.endView(over('win'), { zmena: 10, rating: 1110 }).kind, 'zmena');
});
test('okno výsledku: hra, která se do ligy nepočítá, to řekne', () => {
    const text = (o, liga, owed) => Liga.endView(o, liga, owed).text.replace(/\u00a0/g, ' ');
    assert.equal(text({ vysledek: 'zrusena', proc: 'zrusena', pocita: false, xp: 0 }, null), 'Zrušená hra se do ligy nepočítá.');
    const short = { pocita: false, xp: 0 };
    assert.match(text({ ...short, vysledek: 'win', proc: 'concede' }, null), new RegExp(`^Odměna i liga jsou jen za hru, ve které oba odehrají aspoň ${Server.MIN_TURNS} tahy\\.$`));
    // Vzdaná hra má větu o odměně už v důvodu konce, tady stačí liga
    for (const proc of ['concede', 'idle']) assert.match(text({ ...short, vysledek: 'loss', proc }, null), /^Do ligy se počítá jen hra/);
    assert.equal(text(over('win'), { zmena: 0, rating: 1064, nad_limit: true }), 'Tahle hra se do ligy nepočítá. S jedním soupeřem platí nejvýš 3 hry za 7 dní.');
    assert.equal(text(over('win'), null), 'Tahle hra se do ligy nepočítá.');
    assert.equal(Liga.TURNS, Server.MIN_TURNS, 'počet tahů je stejný jako u rozhodčího');
});
test('okno výsledku: server se neozval', () => {
    assert.equal(Liga.endView(over('win'), undefined, true).text, Liga.LATE_BOTH);
    assert.equal(Liga.endView(over('loss', { xp: 0 }), undefined).text, Liga.LATE);
    assert.equal(Liga.endHtml(null), '');
    assert.equal(plain(Liga.endSpeech(over('win'), { zmena: 14, rating: 1104 })), 'Liga duelu: Postup do Stříbra, plus 14, zbývá 146 do Zlata.');
});
test('okno Liga duelu: rating, bilance, cíl sezóny, rámečky a minulé sezóny', () => {
    const now = new Date('2026-12-23T18:00:00Z');
    const text = plain(Liga.windowHtml({ data: Liga.clean(raw()), now }, helpers));
    for (const part of ['Bronz · 1064', 'zbývá 36 do Stříbra', '4 výhry · 1 remíza · 1 prohra', 'Dosáhni Stříbra do konce prosince a získáš rámeček Stříbrná karta.', 'Rámečky za vrchol sezóny', 'Minulé sezóny']) assert.ok(text.includes(part), `${part}\n${text}`);
    // Vrchol měsíce už na rámeček stačí, i když rating zase klesl
    const sure = Liga.clean(raw({ seasons: [{ month: '2026-12', league: 'stribro', peak: 1108, games: 6, finished: false }] }));
    assert.equal(Liga.goalText(sure, helpers).replace(/\u00a0/g, ' '), 'Rámeček Stříbrná karta máš jistý, dostaneš ho 1. ledna. Dosáhni Zlata do konce prosince a získáš rámeček Zlatá karta.');
    // Rámeček ze skončené sezóny je získaný a sezóna jde vybrat
    const past = Liga.clean(raw({ seasons: [{ month: '2026-11', league: 'zlato', peak: 1290, games: 21, finished: true }], best: { league: 'zlato', month: '2026-11' } }));
    const html = Liga.windowHtml({ data: past, now, selected: '2026-11' }, helpers);
    assert.equal((html.match(/data-earned/g) || []).length, 2, 'Stříbro a Zlato');
    assert.match(plain(html), /listopad 2026 : Zlato, nejvýš 1290, 21 her/);
    assert.equal(Liga.goalText(Liga.clean(raw({ seasons: [], best: { league: 'mistr', month: '2026-11' } })), helpers), 'Mistra můžeš obhajovat každý měsíc.');
    // Aplikace bez rámečků ligy duelu je neslibuje
    const bare = plain(Liga.windowHtml({ data: Liga.clean(raw()), now }, noFrames));
    assert.ok(!/rámeč/i.test(bare), bare);
    assert.ok(!/rámeč/i.test(Liga.helpPoints(false).flat().join(' ')) && /rámeček/.test(Liga.helpPoints(true).flat().join(' ')));
    // Skrytá úroveň karet se nikde neukazuje
    assert.ok(!/úroveň|síla balíčku/i.test(text));
});
test('texty: bez středníků, tří teček a pomlček na konci', () => {
    const data = Liga.clean(raw());
    const all = [plain(Liga.windowHtml({ data }, helpers)), Liga.stripHtml({ rating: 1064, her: 3 }), Liga.stripHtml({ rating: 1000, her: 0 }), ...Object.values(Liga.NOT_COUNTED), Liga.LATE, Liga.LATE_BOTH, ...Liga.helpPoints(true).flat()].map(plain);
    for (const text of all) assert.ok(!/;|…|\.\.\./.test(text), text);
    assert.ok(!/style=/.test(Liga.windowHtml({ data }, helpers) + Liga.endHtml(over('win'), { zmena: 1, rating: 1064 }) + Liga.stripHtml({ rating: 1064, her: 3 })));
});

// Ovladač s falešnou aplikací: answers = odpovědi funkcí Social, known = účet, kterému server hru proti lidem otevřel
const control = ({ uid = 'u1', known = 'u1', league = () => raw(), balance = () => ({ win: 3, loss: 1, draw: 0 }), store = {} } = {}) => {
    const log = { asked: [], painted: 0, windows: [] };
    const state = { uid, known, store };
    const ctl = Liga.create({
        uid: () => state.uid, known: () => state.known, read: (key) => state.store[key], write: (key, value) => { state.store[key] = JSON.parse(JSON.stringify(value)); },
        api: { duelLeague: async (id) => { log.asked.push(['league', id]); return league(id); }, duelBalance: async (id) => { log.asked.push(['balance', id]); return balance(id); } },
        showDialog: (title, html) => { log.windows.push(plain(html)); return null; }, title: () => 'Liga duelu', backButton: () => '', go: () => {}, board: () => {}, help: () => {}, changed: () => { log.painted += 1; }, helpers
    });
    return { ctl, log, state };
};
test('bez přístupu: nic se neukáže a server se nikdo neptá', async () => {
    const { ctl, log } = control({ known: '', store: { [Liga.KEY]: { v: 1, u: 'u1', data: raw() } } });
    await ctl.refresh();
    await ctl.open();
    ctl.note({ pristup: false });
    ctl.note(null);
    assert.deepEqual([ctl.allowed(), ctl.mine(), ctl.tabs('vyzvy'), await ctl.player('u2')], [false, null, '', null]);
    assert.deepEqual([log.asked, log.windows, log.painted], [[], [], 0]);
});
test('s přístupem: liga se načte, zapamatuje v zařízení a po odhlášení zmizí', async () => {
    const { ctl, log, state } = control();
    await ctl.refresh();
    assert.equal(ctl.mine().rating, 1064);
    assert.equal(state.store[Liga.KEY].u, 'u1');
    await ctl.refresh();
    assert.equal(log.asked.length, 1, 'podruhé až za 5 minut');
    state.uid = 'u2';
    assert.equal(ctl.mine(), null, 'jiný účet cizí ligu nevidí');
    state.uid = 'u1';
    assert.equal(ctl.mine().rating, 1064, 'po návratu ze zařízení');
});
test('odpověď duel_home: nový rating platí hned a sezóny se dočtou', async () => {
    let now = raw();
    const { ctl, log } = control({ known: '', league: () => now });
    ctl.note({ pristup: true, ja: { id: 'u1', rating: 1064, liga: 'bronz', her: 6 } });
    assert.equal(ctl.allowed(), true, 'přístup platí hned, než ho zapíše zařízení');
    await new Promise(setImmediate);
    assert.equal(ctl.mine().rating, 1064);
    ctl.note({ pristup: true, ja: { id: 'u1', rating: 1064, liga: 'bronz', her: 6 } });
    assert.equal(log.asked.length, 1, 'beze změny se neptá');
    now = raw({ rating: 1104, her: 7, vyhry: 5 });
    ctl.note({ pristup: true, ja: { id: 'u1', rating: 1104, liga: 'stribro', her: 7 } });
    assert.equal(ctl.mine().rating, 1104);
    await new Promise(setImmediate);
    assert.equal(ctl.mine().vyhry, 5);
    ctl.note({ pristup: false });
    assert.equal(ctl.mine(), null, 'přístup skončil');
});
test('starší databáze a chyba spojení: nic nespadne', async () => {
    const old = control({ league: () => null, balance: () => null });
    await old.ctl.refresh();
    assert.deepEqual([old.ctl.mine(), await old.ctl.player('u2')], [null, null]);
    await old.ctl.open();
    assert.match(old.log.windows.at(-1), /Liga se nenačetla/);
    old.ctl.note({ pristup: true, ja: { id: 'u1', display_name: 'Já' } }); // duel_home bez ratingu
    assert.equal(Liga.stripHtml({ id: 'u1', rating: null }), '');
    const off = control({ league: () => { throw new Error('síť'); } });
    await off.ctl.refresh();
    assert.equal(await off.ctl.player('u2'), null);
    // Bez připojení se ukáže liga zapamatovaná v zařízení
    const kept = control({ league: () => { throw new Error('síť'); }, store: { [Liga.KEY]: { v: 1, u: 'u1', data: raw() } } });
    await kept.ctl.open();
    assert.match(kept.log.windows.at(-1), /Bronz · 1064/);
});
test('profil hráče: liga a bilance jen u toho, kdo už v lize hrál', async () => {
    const { ctl } = control();
    assert.deepEqual(await ctl.player('u2'), { rating: 1064, her: 6, balance: { wins: 3, losses: 1, draws: 0 } });
    assert.equal(await control({ league: () => raw({ her: 0 }) }).ctl.player('u2'), null);
    assert.equal((await control({ balance: () => ({ win: 0, loss: 0, draw: 0 }) }).ctl.player('u2')).balance, null);
});

// Profil tvora jen pro čtení (Burza, docs/SOVICKA.md oddíly 31 a 34): nest-profile.js opts.readOnly ukáže jen to, co nabídka nese.
// Bez akcí, Další, péče, místa a data „Máš ho od“, bez Učit se a tečky na Kartách; vejce neprozradí druh; dole jen Zpět s data-x-back.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Profile = require('../nest-profile.js');

const DAY = '2026-11-20';
const NOW = 1764000000000;
const ago = (n) => Nest.addDays(DAY, -n);
const EGG = { s: 'ovalne-hladke', c: 'kremova' };
const state = () => {
    const c = {
        mlady: { eg: EGG, sp: 'sycek', got: ago(27), hatched: ago(20), grown: Array.from({ length: 15 }, (_, i) => ago(15 - i)), gn: 7, boost: [], done: { hlad: ago(1), cistota: ago(1), nalada: ago(1), odpocinek: ago(1), voda: ago(1) }, sick: {}, cured: {}, name: 'Pírko', nameAt: 1, pet: '', w: 'nest', at: 1 },
        mistr: { eg: EGG, sp: 'sycek', got: ago(120), hatched: ago(113), grown: [], gn: 70, boost: [], done: {}, sick: {}, cured: {}, name: 'Jiskra', nameAt: 1, pet: '', w: 'forest', at: 2, adult: ago(40), kp: { historie: 600 }, ob: ['historie'], sb: {}, skd: ago(50), zn: 'prvorozeny', no: 'SYC-26-3333' },
        vejce: { eg: { s: 'kulate-kropenate', c: 'kremova' }, sp: 'pustik', got: ago(3), grown: [], gn: 0, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'sklad', st: ago(3), at: 3 }
    };
    return Nest.settle(Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: ago(150), offer: { n: 0, next: '' }, c, x: {}, g: { 'test|start': { d: ago(2), f: 100 } }, dev: {}, sits: {}, base: { before: '', f: 0, i: {}, better: '' }, me: 'dtest', play: { d: '', n: 0 } }), DAY, NOW).state;
};
const html = (s, id, tab, ro) => Profile.profileHtml(s, id, DAY, { tab, readOnly: ro, trade: true });

test('profil jen pro čtení: bez akcí a Další, jen Zpět s data-x-back; vlastní profil akce má', () => {
    const s = state();
    for (const id of ['mlady', 'mistr', 'vejce']) {
        for (const tab of ['o', 's', 'k']) {
            const ro = html(s, id, tab, true);
            assert.match(ro, /data-profile-readonly/, `${id} ${tab}`);
            assert.doesNotMatch(ro, /data-profile-act=|data-profile-menu|data-profile-more-menu|data-card-do=|data-owl-learn|data-profile-roles/, `${id} ${tab}`);
            assert.match(ro, /<button type="button" data-profile-back data-x-back[^>]*>.*Zpět<\/button>/, `${id} ${tab}`);
            assert.doesNotMatch(ro, /style=|…|\.\.\./, `${id} ${tab}`);
        }
    }
    assert.match(html(s, 'mistr', 'o', false), /data-profile-act="pt"/);
    assert.match(html(s, 'mistr', 'o', false), /data-profile-act="more"/);
    assert.doesNotMatch(html(s, 'mistr', 'o', false), /data-profile-back/);
});

test('profil jen pro čtení: bez místa, data „Máš ho od“, péče a dnešního růstu; fáze bez místa, moudrost bez Učit se', () => {
    const s = state();
    const young = html(s, 'mlady', 'o', true) + html(s, 'mlady', 's', true);
    assert.doesNotMatch(young, /data-grows|data-obory-note|postaráš|v hnízdě|Dnes poroste/);
    assert.match(html(s, 'mlady', 'o', false) + html(s, 'mlady', 's', false), /data-grows/);
    const adult = html(s, 'mistr', 'o', true);
    assert.match(adult, /data-owl-wisdom="\d+"/);
    assert.doesNotMatch(adult, /Učit se|data-owl-learn-done|v Sovím lese|data-profile-roles/);
    assert.match(adult, /data-profile-phase[^>]*>Dospěl[áý]<\/p>/);
    assert.match(adult, /Číslo tvora <b[^>]*>SYC-26-3333/);
    // Znamení jen názvem: věta „u tebe“ patří prvnímu majiteli
    assert.match(adult, /data-sign="prvorozeny"[^>]*>Prvorozen[áý]<\/b>\./);
    assert.doesNotMatch(adult, /u tebe/);
    assert.match(html(s, 'mistr', 'o', false), /u tebe/);
    const egg = html(s, 'vejce', 'o', true);
    assert.doesNotMatch(egg, /Kde je|Máš ho od|Líhnutí|ve skladu|data-profile-phase/i);
    assert.match(html(s, 'vejce', 'o', false), /Kde je[\s\S]*Máš ho od/);
});

test('profil jen pro čtení: rodné jméno ano, zvykání na nové jméno ne (oddíl 41); vlastní profil ukáže obojí', () => {
    const s = state();
    assert.equal(s.c.mistr.rn, 'Jiskra', 'dospělý se jménem má rodné jméno');
    // Stejné rodné jméno jako současné: řádek se neukáže v žádném profilu
    assert.doesNotMatch(html(s, 'mistr', 'o', true) + html(s, 'mistr', 'o', false), /data-name-born|data-name-next/);
    // Tvor z Burzy s jiným rodným jménem: řádek Rodné jméno
    s.c.mistr.name = 'Bubu';
    assert.match(html(s, 'mistr', 'o', true), /Rodné jméno[\s\S]*data-name-born="Jiskra"/);
    // Zvykání (nz) zůstává starému majiteli: v profilu jen pro čtení se neukáže, ani když je u tvora
    s.c.mistr.nz = { n: 'Kometa', d: ago(3) };
    const ro = html(s, 'mistr', 'o', true);
    assert.match(ro, /data-name-born="Jiskra"/);
    assert.doesNotMatch(ro, /data-name-next|Zvyká si|Kometa/);
    assert.match(html(s, 'mistr', 'o', false), /data-name-next="Kometa"[^>]*data-name-left="11"/);
    // Bez rodného jména odlišného od jména a se zvykáním: vlastní profil řádek Jméno se zvykáním, jen pro čtení nic
    s.c.mistr.rn = 'Bubu';
    assert.doesNotMatch(html(s, 'mistr', 'o', true), /data-name-born|data-name-next|Zvyká si/);
    assert.match(html(s, 'mistr', 'o', false), /Zvyká si na jméno Kometa/);
});

test('profil: vejce od páru z lesa neprozradí druh jen pro čtení ani přijaté od jiného hráče, vejce od vlastního páru ano', () => {
    const s = state();
    s.c.vejce.rd = { z: 'par', d: ago(3), h: Nest.seedMark(s), p: [] };
    const sp = Nest.SPECIES.pustik;
    const own = html(s, 'vejce', 'o', false);
    assert.match(own, /Vylíhne se z něj/);
    const ro = html(s, 'vejce', 'o', true) + html(s, 'vejce', 'k', true);
    assert.doesNotMatch(ro, new RegExp(`${sp.short}|${sp.name}|Vylíhne se z něj|rodokmen`, 'i'));
    assert.match(ro, /Co se z vejce vylíhne, je vždycky překvapení\./);
    // Vejce od páru jiného hráče (dárek, výměna, Burza): i ve vlastním profilu překvapení
    for (const change of [{ dr: ago(1), od: 'Kamarád' }, { rd: { ...s.c.vejce.rd, h: 'jinyh1' } }]) {
        const got = { ...s, c: { ...s.c, vejce: { ...s.c.vejce, ...change } } };
        const text = html(got, 'vejce', 'o', false) + html(got, 'vejce', 'k', false);
        assert.doesNotMatch(text, new RegExp(`${sp.short}|${sp.name}|Vylíhne se z něj`, 'i'));
        assert.match(text, /Co se z vejce vylíhne, je vždycky překvapení\./);
    }
});

test('profil jen pro čtení: karta fáze, kterou jde uložit, je jen „Zatím neuložená“, bez tečky na záložce a bez nástrojů', () => {
    const s = state();
    const list = Profile.series(s, 'mlady', DAY);
    const now = list.find(x => x.state === 'now' || x.state === 'wait');
    assert.ok(now, 'mladý tvor má kartu fáze k uložení');
    const ro = Profile.series(s, 'mlady', DAY, true);
    assert.equal(ro.find(x => x.kind === now.kind).state, 'open');
    assert.ok(!ro.some(x => x.state === 'now' || x.state === 'wait'));
    const cards = html(s, 'mlady', 'k', true);
    assert.doesNotMatch(cards, /data-profile-dot|data-profile-now|data-card-tools|phase-save|Uložit kartu/);
    assert.match(cards, new RegExp(`data-profile-slot="${now.kind}" data-state="open"`));
    const pick = Profile.profileHtml(s, 'mlady', DAY, { tab: 'k', pick: now.kind, readOnly: true });
    assert.match(pick, /Karta tohoto věku zatím není uložená\./);
    if (now.state === 'now') assert.match(html(s, 'mlady', 'k', false), /data-profile-dot/);
});

test('Karty nesvítí tečkou, když se karta fáze ukládá sama (hráč 30. 12. 2026)', () => {
    const c = { eg: EGG, sp: 'sycek', got: '2026-12-10', hatched: '2026-12-17', grown: [], gn: 12, boost: [], done: {}, sick: {}, cured: {}, name: '', nameAt: 0, pet: '', w: 'nest', st: '', at: 2 };
    const s = Nest.parse({ v: Nest.VERSION, seed: 'testseed', start: '2026-12-01', offer: { n: 0, next: '' }, c: { mlady: c }, x: {}, g: {}, dev: {}, sits: {} });
    const page = Profile.profileHtml(s, 'mlady', '2026-12-30', { tab: 'k' });
    assert.match(page, /Uloží se sama/);
    assert.doesNotMatch(page, /data-profile-dot/);
});

// Výběr hrdiny duelu (duel-hrdina-ui.js, docs/sovicka/85-karetni-duel.md oddíl 85.38): dlaždice se vždy vejdou, texty říkají, co se
// opravdu stane, a volba jde do uložení duelu. Pravdivost tří řádků proti enginu hlídá tests/duel-hnizdo.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const Nest = require('../nest.js');
const Hnizdo = require('../duel-hnizdo.js');
const Hrdina = require('../duel-hrdina-ui.js');
const Texty = require('../duel-texty.js');
const Vyber = require('../duel-vyber-ui.js');
const P = require('./duel-prohlizec.js');

const plain = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const S = Nest.parse(P.nestOf(6));
const list = Hnizdo.heroes(S, P.DAY);

test('dlaždice: všichni tvorové se vejdou do plochy, nebo se listuje po stránkách a nikdo nechybí', () => {
    // Plocha pro dlaždice změřená v okně: 312×263 na 360×640 a 342×305 na 390×780 (hrdina s obory na dvou řádcích), zbytek je rezerva
    for (const [width, height] of [[312, 263], [342, 305], [312, 279], [342, 322], [312, 180]]) {
        for (let count = 2; count <= 90; count++) {
            const g = Hrdina.tiles(count, width, height);
            const label = `${count} tvorů na ${width}×${height}`;
            assert.ok(g.w >= 58, `${label}: dlaždice ${g.w}`);
            assert.ok(g.cols * g.w + (g.cols - 1) * 7 <= width, `${label}: šířka`);
            assert.ok(g.rows * g.h + (g.rows - 1) * 7 + (g.pages > 1 ? 50 : 24) <= height || g.rows === 1, `${label}: výška`);
            assert.ok(g.per * g.pages >= count && g.per * (g.pages - 1) < count, `${label}: ${g.pages} stránek`);
        }
    }
    assert.equal(Hrdina.tiles(6, 312, 263).pages, 1, 'pár tvorů je vidět najednou');
    assert.equal(Hrdina.tiles(40, 312, 263).per, 8);
    assert.equal(Hrdina.tiles(40, 342, 305).per, 10);
});

test('okno: portrét, tři řádky, věta o parťákovi a tlačítko Vybrat', () => {
    const [partner, other] = list;
    const html = Hrdina.windowHtml(list, partner);
    assert.match(plain(html), /^Tvůj hrdina|Hůhů/);
    assert.ok(plain(html).includes('Tvůj parťák z Hnízda') && plain(html).includes('Co hrdina ovlivňuje'));
    assert.deepEqual([...html.matchAll(/data-hr-row="(\w+)"/g)].map(m => m[1]), ['vydrz', 'rady', 'obory']);
    assert.match(html, /data-duel-act="hrdina-ok">Vybrat</);
    assert.equal(Hrdina.whoText(other, partner, list.length), `Jen pro duel. Parťákem v Hnízdě zůstane ${partner.name}.`);
    // Bez parťáka je výchozí Mudrlant a volba ho nahradí
    const owl = Hnizdo.heroFromNest(Nest.parse(P.nestOf(0)), P.DAY);
    assert.equal(Hrdina.whoText(other, owl, 3), 'Jen pro duel. V Hnízdě se nic nezmění.');
    assert.equal(Hrdina.whoText(owl, owl, 3), 'Hraje za tebe, když nemáš parťáka.');
    // Kdo nemá z koho vybírat, nemá dlaždice ani Vybrat, jen vysvětlení
    for (const hero of [owl, partner]) {
        const alone = Hrdina.windowHtml([hero], hero);
        assert.doesNotMatch(alone, /data-hr-list|hrdina-ok/);
        assert.match(alone, /data-hr-row="rady"/);
    }
    for (const text of [html, Hrdina.windowHtml([owl], owl), Hrdina.tileHtml(other, { on: true, partner: false }), Hrdina.buttonHtml(true), Hrdina.infoHtml(owl)]) assert.doesNotMatch(text, / style=|…|\.\.\.|;(?!&)[^"]*<|undefined|NaN/);
    assert.match(Hrdina.buttonHtml(true), /Změnit/);
    assert.match(Hrdina.buttonHtml(false), /Co umí/);
});

test('dlaždice tvora: čísla jako v okně, vybraný a parťák jsou poznat i čtečkou', () => {
    for (const [i, hero] of list.entries()) {
        const { hp, advice } = Hnizdo.heroStats(hero);
        const html = Hrdina.tileHtml(hero, { on: i === 1, partner: i === 0 });
        assert.match(html, new RegExp(`aria-label="${hero.name}, výdrž ${hp}, ${Texty.rady(advice)} za hru${i ? '' : ', tvůj parťák z Hnízda'}"`));
        assert.match(html, new RegExp(`aria-checked="${i === 1}"`));
        assert.equal(/<em[^>]*>Parťák</.test(html), i === 0);
        assert.match(plain(html), new RegExp(`${hp} ${advice}`));
    }
});

test('příprava hry: zvolený hrdina jde do hry s podobou, bez volby a po jeho odchodu parťák', () => {
    const prep = { seed: 'hrdina', foe: 'oriska', step: 'prehled', picks: [], others: [] };
    const other = list[1].ref;
    assert.equal(Vyber.plan(S, P.DAY, prep).hero.ref, list[0].ref);
    const p = Vyber.plan(S, P.DAY, prep, other);
    assert.equal(p.hero.ref, other);
    assert.equal(p.hero.look, Nest.lookOf(S.c[other]));
    assert.deepEqual(p.own.map(c => c.id), Vyber.plan(S, P.DAY, prep).own.map(c => c.id), 'balíček se hrdinou nemění');
    assert.equal(Vyber.plan(S, P.DAY, prep, 'neni').hero.ref, list[0].ref);
});

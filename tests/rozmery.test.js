// Rozměry děl pro Váhy (scripts/lib/rozmery.mjs, doplňuje scripts/doplnit-rozmery.mjs): plocha obrazů (cm, m2), počet stran knih
// (pages) a délka skladeb, alb a oper (sec) – pole jen v kategoriích tématu a na konci f, rozumné hodnoty, známé příklady a pravidla
// výběru hodnoty z výroků Wikidat
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const load = (topic) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', `${topic}.json`), 'utf8')).items;
const FIELDS = {
    umeni: { categories: ['obrazy'], keys: ['cm', 'm2'], value: 'm2' },
    literatura: { categories: ['dila', 'hry', 'pohadky'], keys: ['pages'], value: 'pages' },
    hudba: { categories: ['dila', 'opery', 'tance'], keys: ['sec'], value: 'sec' }
};

test('rozměry: jen v kategoriích tématu, na konci f, u položek s aspoň dvěma jinými údaji, dost položek i známých', () => {
    for (const [topic, { categories, keys, value }] of Object.entries(FIELDS)) {
        const items = load(topic);
        const withValue = items.filter(item => item.f && value in item.f);
        assert.ok(withValue.length >= 300, `${topic}: ${withValue.length} položek`);
        assert.ok(withValue.filter(item => item.k === 1).length >= 90, `${topic}: známých`);
        for (const item of items) {
            const own = Object.keys(item.f || {});
            const added = own.filter(key => keys.includes(key));
            if (!added.length) continue;
            assert.ok(categories.includes(item.c), `${item.n}: ${added} mimo ${categories}`);
            assert.deepEqual(added, keys, `${item.n}: všechna pole`);
            assert.deepEqual(own.slice(-keys.length), keys, `${item.n}: pole na konci f`);
            // Tajemná otázka vybírá podle počtu údajů (víc než jeden): nový údaj chudé položce nepřibude
            assert.ok(own.length - keys.length >= 2, `${item.n}: málo jiných údajů`);
        }
    }
});

test('rozměry: hodnoty v rozumných mezích a jednotkách', () => {
    for (const item of load('umeni').filter(entry => entry.f.m2 !== undefined)) {
        const [height, width] = item.f.cm;
        assert.ok(item.f.cm.length === 2 && height >= 1 && width >= 1 && height <= 5000 && width <= 5000, `${item.n}: ${item.f.cm}`);
        assert.ok(Math.abs(item.f.m2 - height * width / 10000) / item.f.m2 < 0.006, `${item.n}: plocha ${item.f.m2}`);
        assert.equal(Number(item.f.m2.toPrecision(3)), item.f.m2, `${item.n}: tři platné číslice`);
    }
    for (const item of load('literatura').filter(entry => entry.f.pages !== undefined)) {
        assert.ok(Number.isInteger(item.f.pages) && item.f.pages >= 8 && item.f.pages <= 3000, `${item.n}: ${item.f.pages} stran`);
    }
    for (const item of load('hudba').filter(entry => entry.f.sec !== undefined)) {
        assert.ok(Number.isInteger(item.f.sec) && item.f.sec >= 10 && item.f.sec <= 36000, `${item.n}: ${item.f.sec} s`);
    }
});

test('rozměry: známá díla mají údaje, které sedí, chybné hodnoty z Wikidat chybí', () => {
    const umeni = new Map(load('umeni').map(item => [item.q, item]));
    const literatura = new Map(load('literatura').map(item => [item.q, item]));
    const hudba = new Map(load('hudba').map(item => [item.q, item]));
    const near = (value, expected, slack) => Math.abs(value - expected) <= slack;
    // Mona Lisa asi 77 × 53 cm, Noční hlídka 3,63 × 4,37 m, Guernica 3,49 × 7,77 m
    assert.ok(near(umeni.get('Q12418').f.m2, 0.41, 0.03), 'Mona Lisa');
    assert.ok(near(umeni.get('Q219831').f.m2, 15.9, 0.3), 'Noční hlídka');
    assert.ok(near(umeni.get('Q175036').f.m2, 27.1, 0.3), 'Guernica');
    assert.ok(near(literatura.get('Q161531').f.pages, 1400, 150), 'Vojna a mír');
    assert.ok(near(literatura.get('Q25338').f.pages, 100, 30), 'Malý princ');
    assert.ok(near(hudba.get('Q44320').f.sec, 2539, 30), 'Thriller 42:19');
    // Vynechané po kontrole (VYNECHAT): Fidelio 4 h, Proměna 201 stran, Božská komedie 190 stran
    for (const [map, qid, key] of [[hudba, 'Q193778', 'sec'], [literatura, 'Q184222', 'pages'], [literatura, 'Q40185', 'pages']]) {
        assert.equal(map.get(qid).f[key], undefined, qid);
    }
});

test('rozměry: výběr hodnoty z výroků Wikidat', async () => {
    const { paintingSize, pageCount, durationSeconds } = await import('../scripts/lib/rozmery.mjs');
    const row = (s, prop, amount, unit, extra = {}) => ({ s, prop, amount: String(amount), unit, rank: 'NormalRank', ...extra });
    // Upřednostněný výrok vyhraje, zastaralý se nebere, jiná jednotka (palce) se převede
    assert.deepEqual(paintingSize([row('a', 'h', 73.7, 'Q174728', { norm: '0.737' }), row('b', 'w', 92.1, 'Q174728', { norm: '0.921', rank: 'PreferredRank' }),
        row('c', 'w', 36.25, 'Q218593'), row('d', 'h', 10, 'Q11573', { rank: 'DeprecatedRank' })]), { cm: [73.7, 92.1], m2: 0.679 });
    // Rám (P518) se nebere, plátno ano; výroky, které si odporují, nedají nic
    assert.deepEqual(paintingSize([row('a', 'h', 62.8, 'Q174728', { part: 'Q860792' }), row('b', 'h', 43, 'Q174728', { part: 'Q4259259' }),
        row('c', 'w', 53, 'Q174728', { part: 'Q4259259' })]), { cm: [43, 53], m2: 0.228 });
    assert.equal(paintingSize([row('a', 'h', 50, 'Q174728'), row('b', 'w', 157, 'Q174728'), row('c', 'w', 670, 'Q174728')]), null);
    // Stránky: medián vydání v původním jazyce (aspoň tři), jinak všech; nesmyslné hodnoty a dvě moc rozdílné se neberou
    const ed = (id, pages, edlang = 'Q1860') => ({ ed: id, pages: String(pages), edlang });
    assert.equal(pageCount([{ lang: 'Q1860' }], [ed(1, 300), ed(2, 320), ed(3, 340), ed(4, 900, 'Q150'), ed(5, 950, 'Q150')]), 320);
    assert.equal(pageCount([{ lang: 'Q1860' }, { pages: '940512' }], [ed(1, 400, 'Q150'), ed(2, 500, 'Q150')]), 450);
    assert.equal(pageCount([], [ed(1, 100), ed(2, 600)]), null);
    assert.equal(pageCount([], [ed(1, 12), ed(1, 411)]), 411);
    // Délka: hodiny a minuty ve dvou výrocích se sečtou, verze, které se moc liší, nedají nic
    const dur = (s, amount, unit, norm) => ({ s, amount: String(amount), unit, rank: 'NormalRank', ...(norm ? { norm: String(norm) } : {}) });
    assert.equal(durationSeconds([dur('a', 1, 'Q25235', 3600), dur('b', 45, 'Q7727', 2700)]), 6300);
    assert.equal(durationSeconds([dur('a', 3, 'Q25235', 10800), dur('b', 3.5, 'Q25235', 12600)]), null);
    assert.equal(durationSeconds([dur('a', 2539, 'Q11574', 2539)]), 2539);
    assert.equal(durationSeconds([{ ...dur('a', 191, 'Q11574'), part: 'Q1' }, { ...dur('b', 239, 'Q11574'), part: 'Q2' }]), null);
});

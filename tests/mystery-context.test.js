// Tajemná otázka dne (mystery.js): věta vytržená z článku nebo popisu, jejíž smysl stojí na předchozí větě, se od CONTEXT_FROM
// (14. 12. 2026) neukáže. Hlášení 13. 12. 2026 (Sport, Roberto Baggio): 4. nápověda „Z článku · Souvislost“ ukázala jen
// „[***] později označil tento moment za nejhorší ve své kariéře.“ a „Souvisí s: Juventus FC“ – „4 nápověda je nic neříkající“.
// Předchozí věta (nepromění penaltu ve finále MS 1994) v úryvku z článku nebyla. Den 13. 12. se nemění (hráči ho už rozehráli).
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../mystery.js');
const BAGGIO = require('./mystery-baggio-round.json');
const FROZEN = require('./mystery-frozen-rounds.json').rounds;

const SENTENCE = '[***] později označil tento moment za nejhorší ve své kariéře.';
const texts = (clues) => clues.flatMap(clue => clue.parts.filter(part => part.type === 'text').map(part => part.text));

test('needsContext: věta s odkazem na předchozí větu × věta, která dává smysl sama', () => {
    assert.equal(M.CONTEXT_FROM, '2026-12-14');
    const dependent = [
        SENTENCE,
        'Roberto Baggio později označil tento moment za nejhorší ve své kariéře.',
        'Tato událost otřásla celým fotbalovým světem.',
        'Ten zápas Itálie prohrála.',
        'Po tomto neúspěchu ukončil kariéru.',
        'Tehdy překonalo rekordní prodeje.',
        'To vedlo k teorii zachování energie.',
        'Proto bylo považováno za větší než Pluto.',
        'Vydána byla téhož roku i jako singl.',
        'Joy Division se rozpadla poté, co její zpěvák spáchal v tomto roce sebevraždu.',
        'Toto jsou dva nejčastější ionty ve zředěném roztoku.',
        'Díky tomu se model [***] T stal prvním cenově dostupným vozem pro širokou veřejnost.'
    ];
    const standalone = [
        '[***] je bývalý italský fotbalista, který hrával na postu útočníka.',
        'Nastupoval za přední týmy italské nejvyšší ligové soutěže.',
        // Ukazovací zájmeno se slovem, které mluví o hledané věci, ne o dřívější události
        'Tento druh žije v Africe.',
        'Tato skladba patří mezi nejznámější.',
        // Odkaz vyřešený ve stejné větě
        'Nachází se na albu z roku 1975 a vydána byla téhož roku i jako singl.',
        'Od doby svého vzniku si získal mnoho příznivců, z toho důvodu byl zařazen na olympijské hry.',
        'Pro startovní povely platí totéž co pro hladké běhy.',
        'To, co dnes známe jako fotbal, vzniklo v Anglii.',
        'Firma rychle rostla, díky tomu se stal milionářem.'
    ];
    dependent.forEach(text => assert.equal(M.needsContext(text, 'fotbalista'), true, text));
    standalone.forEach(text => assert.equal(M.needsContext(text, 'druh ptáka'), false, text));
    // Slovo druhu hledané věci (typeLabel): „tato válka“ u války mluví o odpovědi
    assert.equal(M.needsContext('Tato válka trvala šest let.', 'válka'), false);
    assert.equal(M.needsContext('Tato válka trvala šest let.', 'panovník'), true);
});

test('Roberto Baggio 13. 12. 2026: ten den beze změny, od CONTEXT_FROM bez věty „tento moment“', () => {
    assert.equal(BAGGIO.day, '2026-12-13');
    assert.equal(BAGGIO.data.name, 'Roberto Baggio');
    const before = M.buildClues(BAGGIO.data, { topicTitle: BAGGIO.topicTitle, day: BAGGIO.day });
    // Jak to hráči 13. 12. viděli (hlášení): 4. nápověda „Z článku · Souvislost“ s vytrženou větou
    assert.deepEqual(before.map(clue => clue.title), BAGGIO.titles);
    assert.equal(M.hash32(JSON.stringify(before)), BAGGIO.hash, '13. 12. jiné nápovědy než před změnou');
    assert.equal(before[3].title, 'Z článku · Souvislost');
    assert.deepEqual(before[3].parts.map(part => part.text || part.name), [SENTENCE, 'Juventus FC']);
    const clues = M.buildClues(BAGGIO.data, { topicTitle: BAGGIO.topicTitle, day: M.CONTEXT_FROM });
    assert.ok(!texts(clues).some(text => /tento moment/.test(text)), texts(clues).join(' | '));
    assert.ok(!clues.some(clue => clue.title.startsWith('Z článku')), clues.map(clue => clue.title).join(' / '));
    // Souvislost zůstane a nápověd je pořád osm, poslední dvě fotky
    assert.equal(clues.length, 8);
    assert.ok(clues.some(clue => clue.parts.some(part => part.type === 'related' && part.name === 'Juventus FC')));
    assert.deepEqual(clues.slice(-2).map(clue => clue.title), ['Rozmazaná fotka', 'Ostrá fotka']);
    assert.ok(clues.every(clue => clue.parts.length));
});

test('úryvek z článku: závislá věta jen hned za větou, ze které vychází (spojí se do jedné nápovědy)', () => {
    const excerpt = (text) => ({ ...BAGGIO.data, hints: BAGGIO.data.hints.map(hint => (hint.kind === 'excerpt' ? { ...hint, text } : hint)) });
    const shown = (text) => texts(M.buildClues(excerpt(text), { topicTitle: BAGGIO.topicTitle, day: M.CONTEXT_FROM }));
    const linked = 'Na mistrovství světa neproměnil ve finále rozhodující pokutový kop. Tento moment později označil za nejhorší ve své kariéře.';
    assert.ok(shown(linked).includes(linked), shown(linked).join(' | '));
    // Sama, nebo za větou, která v nápovědě není, ne
    assert.ok(!shown('Tento moment později označil za nejhorší ve své kariéře.').some(text => /Tento moment/.test(text)));
    assert.ok(!shown(`Hrál za národní tým. ${linked}`).some(text => /Tento moment/.test(text)));
});

test('zamrzlé otázky 24. 11. – 8. 12. 2026: pravidlo CONTEXT_FROM je nezmění', () => {
    for (const round of FROZEN) {
        const clues = M.buildClues(round.data, { topicTitle: round.topicTitle, day: round.day });
        assert.equal(M.hash32(JSON.stringify(clues)), round.hash, `${round.day} ${round.data.name}`);
    }
});

// Hlášení 30. 12. 2026: 4. nápověda „Nejde o odlišnou odrůdu.“ – „je nic neříkající“. Od HOLLOW_FROM se taková věta neukáže
test('isHollow: věta, která jen popírá nebo srovnává, × věta, která něco řekne', () => {
    assert.equal(M.HOLLOW_FROM, '2026-12-31');
    for (const text of ['Nejde o odlišnou odrůdu.', 'Nejedná se o samostatný druh.', 'Není to jediný případ.', 'Mají stejný původ.', 'Jiné prameny mlčí.', 'Podobná je i chuť.']) assert.equal(M.isHollow(text), true, text);
    for (const text of ['Nejde o strom, ale o keř.', 'Nejde o ovoce, nýbrž o zeleninu.', 'Žije v Africe.', 'Má dlouhý ocas.', 'Je to šelma.', 'Tvarem je podobný hrušce, slupka je tuhá a zelená.', 'Podobný je Eiffelově věži.', 'Má stejnou výšku jako 12 slonů.', 'Kromě zelených [***], které se sklízejí na podzim, existují i tmavé [***] sklízené začátkem prosince.']) assert.equal(M.isHollow(text), false, text);
    const data = (extra) => ({ name: 'Vzorek', topic: 'jidlo', typeLabel: 'plod', questionText: `${extra} Vzorek se nakládá do soli a lisuje se z něj olej. Stromy rostou velmi pomalu a dožívají se vysokého věku.`, facts: [] });
    const shown = (day) => texts(M.buildClues(data('Nejde o odlišnou odrůdu.'), { topicTitle: 'Jídlo', day }));
    assert.ok(shown('2026-12-30').some(text => /odlišnou/.test(text)), 'starší den beze změny');
    assert.ok(!shown(M.HOLLOW_FROM).some(text => /odlišnou/.test(text)));
});

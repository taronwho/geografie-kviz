// Ruční opravy dat témat s datem (docs/sovicka/127-kviz-dne-zname-veci.md): chyby z Wikidat, které by nové sestavení dat vrátilo.
// Po novém sestavení dat témat pustit znovu: node scripts/oprava-dat.mjs (opakované spuštění nic nezmění), pak kalendář řetězů
// (scripts/build-retezovka-kalendar.mjs). Do dne DAY mají denní hry původní hodnoty (pole pu a ks, quiz-core.js itemsAsOf), ať se
// odehrané dny nezmění. null = pole smazat, KNOWN = od toho dne mezi známými (k: 1).
// od = oprava platí až od jiného dne než DAY (ať se nezmění den, který už někdo hraje).
import fs from 'node:fs';

const DAY = '2026-12-28';
// Pozdější opravy mají vlastní den (day u opravy), vždy pár dní po nasazení, ať mají ten den všichni stejná data
const DAY_2027 = '2027-01-01';
const NO_QUESTION = { nq: 1 };
// Hmotnost vejce, mláděte nebo gramy místo kilogramů: bez údaje je to lepší než „Hmotnost: až 7,3 g“ u žluvy
const WRONG_MASS = `Q35694 Q25311 Q29995 Q44299 Q122069 Q46212 Q26423 Q159857 Q190516 Q185385 Q192029 Q147267 Q599672 Q468500 Q214633 Q131907 Q242419 Q504488
    Q194516 Q15083 Q133006 Q159426 Q132072 Q95036 Q28358 Q25334 Q25388 Q25273 Q25354 Q25352 Q25418 Q25392 Q25393 Q79915 Q25421 Q25377 Q26026 Q170718 Q121221
    Q160488 Q26114 Q26017 Q26205 Q26444 Q26742 Q143284 Q161829 Q244813 Q200339 Q26431 Q27075785 Q170466 Q171655 Q26657 Q26552 Q191096 Q220328 Q26671 Q603875
    Q170251 Q215250 Q368495 Q755719 Q203033 Q219565 Q270098 Q1052814 Q752691 Q431981 Q215332`.split(/\s+/);
const year = (value) => ({ f: { year: value, y: value } });
const script = (...names) => ({ f: { scr: names } });
const FIXES = {
    biologie: Object.fromEntries(WRONG_MASS.map(q => [q, { f: { mass: null } }])),
    chemie: {
        Q26075: { f: { formula: 'HCN', plain: 'HCN' } }, Q412399: { f: { formula: 'CaC₂O₄', plain: 'CaC2O4' } },
        Q408810: { f: { formula: 'K₃[Fe(CN)₆]', plain: 'K3[Fe(CN)6]' } }, Q422017: { f: { formula: 'K₄[Fe(CN)₆]', plain: 'K4[Fe(CN)6]' } },
        Q180623: { f: { formula: 'C₇H₁₆NO₂⁺', plain: 'C7H16NO2⁺' } }
    },
    fyzika: { Q211569: { f: { unit: 'farad na metr' } }, Q186300: { f: { unit: 'radián za sekundu na druhou' } } },
    zemepis: { Q216875: { f: { len: 1100 }, g: ['asie'] }, Q49650: { od: '2027-01-02', f: { len: 37, depth: 230 } }, Q583: { od: '2027-01-02', f: { elev: 4807 } } },
    // Vznik díla, ne rok prvního tisku (Shakespearovy hry vyšly v souboru až 1623)
    literatura: {
        Q464928: year(1913), Q246732: year(60), Q1044767: year(170), Q130283: year(1606), Q86440: year(1611), Q743194: year(1611), Q221211: year(1601),
        Q237572: year(1599), Q606830: year(1607), Q463126: year(1608), Q665446: year(1604), Q284641: year(1606), Q506865: year(1605), Q730212: year(1610),
        Q672059: year(1613), Q643236: year(1591), Q26833: year(1604), Q181598: year(1606), Q83186: year(1595),
        // Článek o románu z roku 1930, popsaný jako divadelní hra (hra je z roku 1890)
        Q22121483: NO_QUESTION,
        // Písmo, kterým se jazyk píše dnes (Wikidata mají u kazaštiny, tamilštiny nebo romštiny na prvním místě jiné)
        Q9292: script('latinka', 'cyrilice', 'arabské písmo'), Q5885: script('tamilské písmo'), Q9252: script('cyrilice', 'latinka', 'arabské písmo'),
        Q36368: script('latinka', 'arabské písmo', 'cyrilice'), Q9264: script('latinka', 'cyrilice', 'arabské písmo'),
        Q9246: script('cyrilice', 'mongolské písmo'), Q58635: script('gurmukhí', 'arabské písmo'), Q9255: script('cyrilice', 'arabské písmo'),
        Q13201: script('latinka', 'cyrilice'), Q9260: script('cyrilice', 'arabské písmo'), Q13389: script('cyrilice'), Q33350: script('cyrilice'),
        Q9267: script('latinka', 'cyrilice', 'arabské písmo'), Q56475: script('latinka', 'arabské písmo'), Q27776: script('cyrilice'),
        Q33457: script('latinka', 'cyrilice'), Q34239: script('dévanágarí', 'latinka'), Q33638: script('mandžuské písmo'),
        Q35499: script('hlaholice', 'cyrilice')
    },
    umeni: { Q321303: { f: { y: 1500 } }, Q1572966: NO_QUESTION, Q298920: { n: 'Charles Schulz' }, Q128910: { f: { cm: [460, 880], m2: 40.5 } } },
    film: {
        Q984022: { f: { born: 1899 } }, Q102438: { f: { len: 152 } }, Q131074: { f: { len: 201 } }, Q39071378: { n: 'Bluey' }, Q3013: { n: 'iCarly' },
        Q213326: { d: 'americký animovaný film z roku 2004' }, Q11934: { od: '2027-01-02', ...year(1928) }
    },
    historie: { Q6050: NO_QUESTION, Q156502: 'KNOWN', Q456174: 'KNOWN' },
    architektura: { Q9188: { od: '2027-01-02', f: { h: 443 } }, Q170123: { d: 'kostel v Berlíně, Německo' }, Q736587: { d: 'katedrála v Petrohradě' } },
    jidlo: {
        Q275508: { g: null, f: { land: 'Mexiko', co: 'Q96', cuisine: null } }, Q503129: { f: { land: 'Spojené státy americké', co: 'Q30' } },
        Q178143: { f: { land: null } }, Q158382: { g: ['ceska-kuchyne'], f: { land: 'Česko, Rakousko, Německo' } }, Q371879: { f: { land: 'Česko' } },
        Q116007203: { f: { land: null } }, Q945096: { f: { land: 'Bosna a Hercegovina, Srbsko', mat: ['hovězí maso', 'vepřové maso', 'pepř'] } },
        Q749593: { f: { land: null, co: null } }, Q470519: { n: 'Mochi' }
    }
};
// Zvířata, která zná skoro každý, a přesto byla mezi méně známými
for (const q of ['Q245305', 'Q270098', 'Q307157', 'Q752691', 'Q203033', 'Q649549', 'Q262307', 'Q368495', 'Q3699044', 'Q379732', 'Q26913', 'Q220271', 'Q752436', 'Q193182', 'Q180035'])
    FIXES.biologie[q] = { ...(FIXES.biologie[q] || {}), known: true };
// Brachiosaurus: 22 m a 46,9 t (Natural History Museum, Dino Directory; Wikipedia 18 až 22 m a 28,3 až 46,9 t, ověřeno 27. 12. 2026).
// Dřívějších 30 m a 58 t je horní odhad, 58 t jen jedna studie s velkou nejistotou
FIXES.biologie.Q14397 = { f: { len: 22, mass: 46900 }, day: DAY_2027 };
// Diplodocus 26 m a 15 t, Argentinosaurus 35 m a 70 t (Natural History Museum, Dino Directory; Wikipedie 24 až 26 m a 12 až 14,8 t, 30 až 35 m a 65 až 80 t, ověřeno 28. 12. 2026).
// Dřívějších 113 t u diplodoka byl omyl ve zdrojových datech
FIXES.biologie.Q14330 = { f: { len: 26, mass: 15000 }, day: DAY_2027 };
FIXES.biologie.Q130859 = { f: { mass: 70000 }, day: DAY_2027 };

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const patch = (target, changes) => {
    const out = { ...target };
    for (const [key, value] of Object.entries(changes)) if (value === null) delete out[key]; else out[key] = value;
    return out;
};
for (const [topic, items] of Object.entries(FIXES)) {
    const file = new URL(`../data/${topic}.json`, import.meta.url);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const found = new Set();
    let changed = 0;
    data.items = data.items.map(item => {
        const fix = items[item.q] === 'KNOWN' ? { known: true } : items[item.q];
        if (!fix) return item;
        found.add(item.q);
        const { f, known, od, day = od || DAY, ...own } = fix;
        let next = patch(item, own);
        if (f) next.f = patch(item.f || {}, f);
        const old = {};
        for (const key of Object.keys({ ...own, ...(f ? { f } : {}) })) if (!same(item[key], next[key])) old[key] = item[key] === undefined ? null : item[key];
        // Dřívější oprava téže položky s jiným datem: původní hodnoty dnů před ní by se ztratily
        if (Object.keys(old).length && item.pu && item.pu.do !== day) throw new Error(`${topic} ${item.n}: položka už má opravu od ${item.pu.do}`);
        if (Object.keys(old).length) next.pu = { ...(item.pu || { do: day }), ...Object.fromEntries(Object.entries(old).filter(([key]) => !(item.pu && key in item.pu))) };
        if (known && item.k !== 1) { next = { ...next, k: 1, ks: day }; delete next.x; }
        if (!same(item, next)) changed++;
        return next;
    });
    for (const q of Object.keys(items)) if (!found.has(q)) console.warn(`${topic}: ${q} v datech není`);
    if (changed) fs.writeFileSync(file, JSON.stringify(data));
    console.log(`${topic}: ${changed} oprav`);
}
// Osoby časových otázek (data/souvislosti.json) mají vlastní kopii roku narození
const contextFile = new URL('../data/souvislosti.json', import.meta.url);
const context = fs.readFileSync(contextFile, 'utf8');
const fixedContext = context.replace(/("q": ?"Q984022"[^}]*?"b": ?)1894/, (all, head) => `${head}1899`);
if (fixedContext !== context) { fs.writeFileSync(contextFile, fixedContext); console.log('souvislosti: 1 oprava'); }

// Víkendový kvíz od 1. 1. 2027 (přání hráče 27. 12. 2026, docs/sovicka/148-vikendovy-kviz-zname-veci.md): okruhy, které hráč hned chápe,
// opravdu známé věci a hlavně pestré otázky. Každý víkend = jeden okruh, deset otázek: většina ručně psaných (scripts/vikend/<téma>.txt →
// data/vikend/<téma>.json, stáhne se až při hraní), k nim Seřaď, mapa, otázka na název a zvláštní druhy tématu. Stejné znění nejvýš
// třikrát, stejný druh nikdy dvakrát po sobě, od snadnějších po těžší. Vše určuje jen pátek víkendu a data, takže to mají všichni stejně.
// Starší víkendy vybírá weekend-quiz.js jako dosud. Čistá logika bez DOMu a sítě. Testy: tests/vikend-vyber.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = isNode ? factory(require('./weekend.js')) : factory(root.MudrlantWeekend);
    if (isNode) module.exports = api;
    else root.MudrlantVikendVyber = api;
})(typeof self !== 'undefined' ? self : this, (Weekend) => {
    'use strict';
    const FROM = '2027-01-01';
    const QUESTIONS = 10;
    // Okruhy tématu v pořadí víkendů: klíč (v datech) a název, který hráč vidí. Další okruh se přidává na konec, pořadí se nemění:
    // kolikátý víkend tématu od FROM to je, takový okruh platí (po posledním zase od prvního, téma přijde asi po 15 týdnech)
    const okruhy = (text) => text.split(';').map(part => { const [key, label] = part.split('|').map(one => one.trim()); return { key, label }; });
    const OKRUHY = {
        geologie: okruhy('drahokamy|Nerosty a drahé kameny; sopky|Sopky a zemětřesení; pocasi|Počasí a podnebí; krajina|Skály, jeskyně a kaňony; horniny|Horniny a suroviny; voda|Ledovce, vodopády a gejzíry; dejiny|Dějiny Země'),
        literatura: okruhy('pohadky|Pohádky a jejich postavy; ceska|Česká literatura; detektivky|Detektivky, fantasy a sci-fi; svetova|Světoví klasici; divadlo|Divadelní hry; deti|Knihy pro děti; jazyky|Jazyky a písma'),
        sport: okruhy('zimni|Zimní sporty; fotbal|Fotbal; olympiada|Olympijské hry; desky|Šachy a deskové hry; videohry|Videohry; mice|Tenis a míčové hry; legendy|Slavní sportovci'),
        vlajky: okruhy('evropa|Vlajky Evropy; meny|Měny a bankovky; asie|Vlajky Asie; znaky|Znaky a symboly států; amerika|Vlajky Ameriky; afrika|Vlajky Afriky a Oceánie; cesko|Znaky českých měst a krajů'),
        historie: okruhy('cesi|České dějiny; starovek|Starověk; valka|Druhá světová válka; stredovek|Středověk a rytíři; objevitele|Mořeplavci, objevitelé a piráti; panovnici|Králové, královny a císaři; dvacate|Dvacáté století'),
        chemie: okruhy('prvky|Chemické prvky; kuchyne|Chemie v kuchyni a domácnosti; kovy|Kovy a slitiny; plyny|Plyny a vzduch; materialy|Materiály kolem nás; pokusy|Reakce a pokusy; objevy|Slavní chemici a objevy'),
        zemepis: okruhy('mesta|Hlavní města; reky|Řeky a jezera; cesko|Místa v Česku; hory|Hory; ostrovy|Ostrovy a moře; staty|Státy světa; divy|Slavná místa světa'),
        film: okruhy('ceske|České filmy; animovane|Animované filmy; serialy|Seriály; svetove|Slavné světové filmy; vecernicky|Večerníčky a televizní pořady; komiks|Komiksoví hrdinové; herci|Herci a herečky'),
        biologie: okruhy('savci|Savci; telo|Lidské tělo; more|Moře a jeho obyvatelé; ptaci|Ptáci; les|Stromy, květiny a houby; hmyz|Hmyz a další drobní živočichové; mazlicci|Psi, kočky a hospodářská zvířata'),
        mytologie: okruhy('recke|Řecké báje; ceske|České pověsti; bytosti|Bájné bytosti; svatky|Svátky a světci; bohove|Bohové Egypta a severu; vira|Náboženství a Bible'),
        umeni: okruhy('obrazy|Slavné obrazy; sochy|Sochy a sochaři; maliri|Slavní malíři; moda|Móda a šperky; ceske|České umění; slohy|Umělecké směry, design a písmo'),
        architektura: okruhy('vyskove|Mrakodrapy a věže; mosty|Mosty a tunely; chramy|Chrámy a katedrály; divy|Divy světa a slavné památky; architekti|Architekti a slohy; hrady|Hrady a zámky Česka'),
        fyzika: okruhy('jevy|Fyzika každého dne; lety|Lety do vesmíru; vynalezy|Vynálezy a přístroje; soustava|Sluneční soustava; vedci|Slavní vědci; jednotky|Jednotky a měření'),
        jidlo: okruhy('ceska|Česká kuchyně; sladke|Dorty, dezerty a sladkosti; svet|Jídla z celého světa; ovoce|Ovoce a zelenina; napoje|Nápoje; syry|Sýry a koření'),
        hudba: okruhy('rock|Rock a pop; vazna|Vážná hudba; ceska|Česká hudba; opery|Opery, muzikály a balet; zpevaci|Zpěváci a zpěvačky; hity|Hity sedmdesátých až devadesátých let'),
        technika: okruhy('auta|Auta a automobilky; doprava|Letadla, lodě a vlaky; vynalezci|Vynálezci; pocitace|Počítače a internet; firmy|Značky a firmy; stavby|Stroje a velké stavby')
    };
    // Druhy ručně psaných otázek (scripts/vikend): na co se otázka ptá. Podle nich se otázky víkendu střídají
    const KINDS = { co: 'Co to je', kdo: 'Kdo to byl', kde: 'Kde to je', kdy: 'Kdy to bylo', kolik: 'Kolik', proc: 'Proč', jak: 'Jak to funguje', slovo: 'Co znamená', nej: 'Nejvíc', vetrelec: 'Co sem nepatří', pravda: 'Co je pravda', dvojice: 'Co k sobě patří' };
    // Kolik otázek z dat smí víkend mít. Ručně psaných je aspoň 6, když je okruh má, jinak doplní zbytek otázky z dat
    const MAX = { rada: 1, mapa: 2, nazev: 2, special: 2 };
    const FILL = { mapa: 3, nazev: 3, special: 3 };
    const OWN = 6;
    // Věc z víkendu nemají Kvíz dne ani Dnešní otázky tolik dní před pátkem a po něm (celý týden víkendu i ten další)
    const APART = 9;

    const applies = (friday) => typeof friday === 'string' && friday >= FROM;
    const addDays = (day, count) => new Date(Date.parse(`${day}T00:00:00Z`) + count * 86400000).toISOString().slice(0, 10);
    // Kolikátý víkend svého tématu od FROM to je (0 = první)
    const turnOf = (friday, topic = Weekend.topicOf(friday)) => {
        let count = 0;
        for (let day = FROM, guard = 0; day < friday && guard < 6000; day = addDays(day, 7), guard++) if (Weekend.topicOf(day) === topic) count += 1;
        return count;
    };
    const okruhOf = (friday, topic = Weekend.topicOf(friday)) => {
        const list = OKRUHY[topic];
        if (!list || !applies(friday)) return null;
        const turn = turnOf(friday, topic);
        return { ...list[turn % list.length], round: Math.floor(turn / list.length) };
    };
    const labelOf = (topic, key) => { const found = (OKRUHY[topic] || []).find(entry => entry.key === key); return found ? found.label : ''; };

    const hashText = (text) => { let h = 2166136261; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };

    // Okruh se vrátí až asi za dva roky: podruhé začne tam, kde minule skončil, a teprve po projití všech jde znovu od začátku.
    const turned = (list, start) => (list.length ? [...list.slice(start % list.length), ...list.slice(0, start % list.length)] : []);
    // Střídavě snadná a těžší: do víkendu se tak dostanou obě půlky okruhu, ne jen ty snadné ze začátku souboru
    const mixed = (rows) => {
        const easy = rows.filter(row => row.level === 1);
        const hard = rows.filter(row => row.level !== 1);
        return Array.from({ length: Math.max(easy.length, hard.length) }, (_, i) => [easy[i], hard[i]]).flat().filter(Boolean);
    };
    // Pořadí: od snadnějších po těžší a stejný druh nikdy dvakrát po sobě (když to jde). Zkouší se první vhodná, při slepé uličce se vrací
    const arrange = (rows, seed) => {
        const sorted = rows.map(row => ({ row, rank: (row.level - 1) * 2 ** 33 + hashText(`${seed}|${row.key}`) })).sort((a, b) => a.rank - b.rank).map(entry => entry.row);
        let steps = 0;
        const step = (left, out) => {
            if (!left.length) return out;
            if (steps++ > 4000) return null;
            const last = out[out.length - 1];
            for (const row of left) {
                if (last && last.kind === row.kind) continue;
                const done = step(left.filter(other => other !== row), [...out, row]);
                if (done) return done;
            }
            return null;
        };
        return step(sorted, []) || sorted;
    };
    // Plán víkendu: deset řádků { slot, kind, level, q, own }. kind = druh ručně psané otázky, 'rada' (ručně psané Seřaď), 'mapa', 'nazev' nebo
    // zvláštní druh tématu (author, location …). bank = data/vikend/<téma>.json, banned = Set Q-id, které má v okolních dnech Kvíz dne
    // nebo Dnešní otázky: berou se, jen kdyby jinak deset otázek nevyšlo
    const planFor = (friday, topic, bank, banned = new Set()) => {
        const okruh = okruhOf(friday, topic);
        const source = okruh && bank && bank.okruhy ? bank.okruhy[okruh.key] : null;
        if (!source) return null;
        const round = okruh.round;
        const isRada = (row) => row.k === 'rada';
        const own = turned(mixed(source.otazky.filter(row => !isRada(row)).map(row => ({ key: row.i, kind: row.k, level: row.l, q: row.q, own: row }))), round * OWN);
        const rada = turned(source.otazky.filter(isRada).map(row => ({ key: row.i, kind: 'rada', level: row.l, q: row.q, ids: row.r.map(one => one[2]).filter(Boolean), own: row })), round);
        const data = Object.entries(source.data).map(([kind, rows]) => ({ kind, rows: turned(rows.map(([q, level]) => ({ key: `${kind}|${q}`, kind, level, q })), round * 2) }));
        const used = new Set();
        const picked = [];
        const isFree = (row) => (row.ids || [row.q]).every(q => !banned.has(q));
        // Otázka z dat se neptá na věc, kterou má víkend už v ručně psané otázce nebo v Seřaď (dvě ručně psané o jedné věci smí být, ptají se
        // na něco jiného). free = jen věci, které teď nemá Kvíz dne ani Dnešní otázky
        const add = (rows, count, free = true) => {
            for (const row of rows) {
                if (count <= 0 || picked.length >= QUESTIONS || used.has(row.own ? row.key : row.q) || (free && !isFree(row))) continue;
                for (const id of [row.key, row.q, ...(row.ids || [])]) if (id) used.add(id);
                picked.push(row);
                count -= 1;
            }
        };
        const limitOf = (table, kind) => (source.max && source.max[kind]) || (table[kind] === undefined ? table.special : table[kind]);
        add(own, OWN);
        add(rada, MAX.rada);
        // Z dat: mapa, název a zvláštní druhy po jedné, dokud není deset, a pak zbylé ručně psané
        const fill = (table, free) => {
            for (let turn = 1; turn <= 3; turn++) for (const { kind, rows } of data) if (picked.filter(row => row.kind === kind).length < Math.min(turn, limitOf(table, kind))) add(rows, 1, free);
            add(own, QUESTIONS, free);
        };
        for (const [table, free] of [[MAX, true], [FILL, true], [FILL, false]]) if (picked.length < QUESTIONS) fill(table, free);
        return { okruh, plan: arrange(picked, `mudrlant-vikend-${friday}`).map((row, slot) => ({ slot, topic, ...row })) };
    };

    return { FROM, QUESTIONS, OKRUHY, KINDS, OWN, MAX, APART, applies, turnOf, okruhOf, labelOf, planFor, arrange };
});

// Karetní duel: dvě hrané lekce (docs/sovicka/85-karetni-duel.md, oddíl 85.24). Čistá logika bez DOMu: připravené hry, kroky, co se
// v kterém kroku smí, tahy soupeře, okruhy a otázky. Bublinu a zlatý rámeček kreslí duel-lekce-ui.js, hru vede duel-ui.js (openGuided).
// - Základy: jeden celý tah, tah soupeře a výhra. Taktika: rozehraná hra s Hlídkou, Pomůckou, Prostředím, Lstmi, radou parťáka
//   a odkrytým tvorem soupeře, na kterého hráč zaútočí právě zahranou kartou (oddíl 85.44).
// - Karty mají pevné pořadí (nic se nemíchá) a výdrž hrdinů je daná, takže lekce vždy skončí výhrou, ať hráč odpoví jakkoli.
// - Čísla v textech se berou z katalogu, pravidel a stavu hry, ostatní tvrzení ověřuje tests/duel-lekce.test.js proti enginu.
// - Krok: { id, title, turn, act, who, on, show, text }. turn = kolikátý můj tah, act = akce, na kterou krok čeká ('topic', 'answer',
//   'advice', 'play', 'attack', 'end'), who a on = druh karty a cíl. Bez act je to jen vysvětlení s tlačítkem Dál, s first: true ještě
//   před výběrem okruhu. show = co je v rámečku: 'tvor:sycek', 'karta:sykora', 'hrdina:0' nebo jméno prvku plochy (data-du).
//   room = co ještě zůstane vidět bez rámečku (doprostřed plochy přijde po klepnutí na kartu tlačítko Zahrát, u rady je to otázka),
//   touch = na kartu v rámečku jde klepnout a podržet ji, i když krok na nic nečeká.
// - Krok, jehož chvíle ve hře už minula, se přeskočí, takže se lekce nemůže zaseknout.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelLekce = api;
})(typeof self !== 'undefined' ? self : this, (K, Duel, Texty) => {
    'use strict';
    const R = K.RULES;
    const ME = 0;
    const FOE = 1;
    const FOE_ID = 'oriska';
    const { vydrze } = Texty;
    const LOSS = R.ODKRYTI.loss;
    const BOOST = `tvoji tvorové na poli mají do konce tahu útok o ${R.ODKRYTI.atk} vyšší`;
    const cost = (id) => { const { c } = Duel.rules.def(id); return `${c} ${c === 1 ? 'lucernu' : c < 5 ? 'lucerny' : 'luceren'}`; };

    // Snadná otázka k okruhu: správná možnost přijde na místo `at` mezi špatné
    const ask = (t, k, title, right, wrong, at) => ({ t, k, title, choices: [...wrong.slice(0, at), right, ...wrong.slice(at)].map(label => ({ label, correct: label === right })) });

    const LESSONS = {
        zaklady: {
            title: 'Základy', hint: 'duelZaklady', turn: 2, foeHp: 4,
            // Balíčky v pevném pořadí: co leží na poli, co je v ruce, a balíček shora. Karty do ruky jsou drahé, ať hráč v lekci nemá
            // co zahrát jiného
            me: { board: ['sycek'], hand: ['sykora', 'labut'], deck: ['virginsky', 'pelikan', 'vyr', 'cap', 'kos', 'kachna', 'kalous', 'pustik', 'vrabec', 'vitaminy', 'decka', 'sisky', 'mapa', 'dub', 'ostruzini'] },
            foe: { board: ['vlastovka'], hand: ['sisky', 'pelikan'], deck: ['vyr', 'cap', 'kos', 'kachna', 'sykora', 'pustovka', 'vrabec', 'plamenak', 'tukan', 'kakadu', 'vitaminy', 'lampicka', 'rybicka', 'louka', 'mlha'] },
            questions: {
                2: [
                    ask('biologie', 'savci', 'Který savec umí létat?', 'Netopýr', ['Krtek', 'Vydra', 'Zajíc'], 1),
                    ask('zemepis', 'stat', 'Který stát má tvar boty?', 'Itálie', ['Polsko', 'Norsko', 'Egypt'], 2),
                    ask('fyzika', 'vesmir', 'Která planeta je známá svými prstenci?', 'Saturn', ['Merkur', 'Venuše', 'Mars'], 0)
                ],
                3: [
                    ask('biologie', 'ptaci', 'Který pták neumí létat?', 'Tučňák', ['Vlaštovka', 'Čáp', 'Sýkora'], 3),
                    ask('zemepis', 'reka', 'Která řeka protéká Prahou?', 'Vltava', ['Dunaj', 'Odra', 'Dyje'], 1),
                    ask('biologie', 'hmyz', 'Který hmyz vyrábí med?', 'Včela', ['Komár', 'Vážka', 'Moucha'], 0)
                ]
            },
            moves: [{ type: 'play', id: 'sisky', on: 'sykora' }],
            steps: [
                { id: 'hrdina', title: 'Tvůj hrdina', turn: 2, first: true, show: ['hrdina:0'], text: () => 'Tohle je tvůj hrdina. Číslo v srdci je jeho výdrž. Když o všechnu přijde, prohraješ.' },
                { id: 'souper', title: 'Soupeř', turn: 2, first: true, show: ['hrdina:1'], text: ({ st }) => `Tohle je hrdina soupeře, Veverka Oříška. Už jí zbývají jen ${vydrze(st.p[FOE].hp)}. Když přijde i o ně, vyhraješ.` },
                { id: 'okruh', title: 'Okruh', turn: 2, act: 'topic', show: ['okruhy'], text: () => 'Každý tvůj tah začíná otázkou. Vyber si okruh, kterému rozumíš.' },
                { id: 'otazka', title: 'Otázka', turn: 2, act: 'answer', show: ['otazka'], text: () => `Odpověz na otázku. Teď máš času dost, ve hře je to ${R.ANSWER_SECONDS} sekund.` },
                { id: 'lucerny', title: 'Lucerny', turn: 2, show: ['lucerny'], text: ({ correct }) => `Lucernami platíš za karty. ${correct ? 'Za správnou odpověď' : 'Když odpovíš správně,'} máš o 1 lucernu víc a ${BOOST}.` },
                { id: 'zahrani', title: 'Zahraj kartu', turn: 2, act: 'play', who: 'sykora', demo: true, show: ['karta:sykora', 'pole'], room: ['stred'], text: () => `Sýkora stojí ${cost('sykora')}. Přetáhni ji do pole, nebo na ni klepni a potom klepni na Zahrát.` },
                { id: 'bonus', title: 'Bonus', turn: 2, touch: true, show: ({ correct }) => (correct ? ['karta:'] : ['tvor:sykora']), text: ({ correct }) => (correct ? 'Sýkora má bonus za správnou odpověď, proto máš v ruce o 1 kartu víc. Co karta umí, uvidíš, když ji podržíš.' : 'Sýkora má i bonus. Když v tom tahu odpovíš správně, dá ti 1 kartu z balíčku. Co karta umí, uvidíš, když ji podržíš.') },
                { id: 'utok', title: 'Zaútoč', turn: 2, act: 'attack', who: 'sycek', on: 'vlastovka', show: ['tvor:sycek', 'tvor:vlastovka'], text: () => 'Sýček už zaútočit smí, sýkora až ve tvém příštím tahu. Táhni prstem od sýčka na vlaštovku, nebo klepni na sýčka a potom na vlaštovku.' },
                { id: 'porazeny', title: 'Poražený tvor', turn: 2, show: ['tvor:sycek', 'pole-souper'], text: () => `V boji ztratí výdrž oba. Vlaštovka přišla o všechnu, proto je poražená a zmizela z pole. Oříška za ni ztratila ${vydrze(LOSS)}.` },
                { id: 'konec', title: 'Konec tahu', turn: 2, act: 'end', show: ['konec'], text: () => 'Víc teď udělat nemůžeš. Klepni na Konec tahu. Potom hraje Oříška.' },
                { id: 'novy', title: 'Nový tah', turn: 3, act: 'topic', show: ['okruhy'], text: () => 'Teď hraješ zase ty. I tenhle tah začíná otázkou, vyber si okruh.' },
                { id: 'vyhra', title: 'Výhra', turn: 3, act: 'attack', who: 'sykora', on: 'hero', show: ['tvor:sykora', 'hrdina:1'], text: ({ st }) => `Teď už smí zaútočit i sýkora. Táhni prstem od sýkory na Oříšku. Ubere jí poslední ${vydrze(st.p[FOE].hp)} a vyhraješ.` }
            ]
        },
        taktika: {
            title: 'Taktika', hint: 'duelTaktika', turn: 4, foeHp: 14, middle: true,
            me: { board: ['cap', 'kachna'], hand: ['sisky', 'jezirko'], deck: ['ostruzini', 'sykora', 'pelikan', 'husa', 'kos', 'sycek', 'kalous', 'pustik', 'vrabec', 'papuchalk', 'virginsky', 'vitaminy', 'decka', 'mapa'] },
            foe: { board: ['vlastovka', 'labut', 'vazka'], hand: ['varovne-barvy', 'krahujova'], deck: ['vyr', 'cap', 'kos', 'kachna', 'sykora', 'vrabec', 'plamenak', 'tukan', 'vitaminy', 'lampicka', 'rybicka', 'louka', 'sisky'] },
            questions: {
                5: [
                    ask('zemepis', 'mesto', 'Jak se jmenuje hlavní město Francie?', 'Paříž', ['Lyon', 'Marseille', 'Nice'], 2),
                    ask('biologie', 'pravek', 'Který pravěký tvor měl na hlavě tři rohy?', 'Triceratops', ['Mamut', 'Stegosaurus', 'Tyranosaurus'], 1),
                    ask('fyzika', 'vesmir', 'Kolem které hvězdy obíhá Země?', 'Slunce', ['Polárka', 'Sirius', 'Vega'], 3)
                ]
            },
            moves: [{ type: 'play', id: 'varovne-barvy' }, { type: 'play', id: 'krahujova' }, { type: 'attack', id: 'krahujova', on: 'hero' }, { type: 'attack', id: 'vlastovka', on: 'hero' }],
            steps: [
                { id: 'hlidka', title: 'Hlídka', turn: 4, act: 'attack', who: 'cap', on: 'labut', show: ['tvor:cap', 'tvor:labut'], text: () => 'Labuť soupeře má Hlídku. Dokud je na poli, smíš útočit jen na ni. Zaútoč na ni čápem.' },
                { id: 'pomucka', title: 'Pomůcka', turn: 4, act: 'play', who: 'sisky', on: 'labut', show: ['karta:sisky', 'tvor:labut'], text: ({ st }) => `Šišky jsou Pomůcka. Zapůsobí hned a potom zmizí. Přetáhni je na labuť a ta ztratí poslední ${vydrze((unit(st, 'labut') || { h: 0 }).h)}.` },
                { id: 'silnejsi', title: 'Kdo je na koho silnější', turn: 4, act: 'attack', who: 'kachna', on: 'vazka', show: ['tvor:kachna', 'tvor:vazka'], text: ({ st }) => { const a = Duel.rules.atkOf(st, unit(st, 'kachna')); return `Ptáci jsou silnější proti bezobratlým. Kachna má útok ${a}, vážce ale ubere ${vydrze(a + 1)}. Zaútoč na ni kachnou.`; } },
                { id: 'prostredi', title: 'Prostředí', turn: 4, act: 'play', who: 'jezirko', show: ['karta:jezirko', 'stred'], text: () => 'Lesní jezírko je Prostředí. Zvýší kachně útok o 1. Platí pro obě strany, dokud někdo nezahraje jiné. Přetáhni ho doprostřed.' },
                { id: 'lest', title: 'Tvoje Lest', turn: 4, act: 'play', who: 'ostruzini', show: ['karta:ostruzini', 'stred'], text: () => 'Ostružiní je Lest. Zahraj ji a v tahu soupeře se sama spustí, jakmile jeho tvor zaútočí.' },
                { id: 'konec', title: 'Konec tahu', turn: 4, act: 'end', show: ['konec'], text: () => 'Klepni na Konec tahu a dívej se, co tvoje Lest udělá.' },
                { id: 'lest-soupere', title: 'Lest soupeře', turn: 5, first: true, show: ['lest-soupere'], text: () => 'Oříška nastražila Lest. Která to je, uvidíš, až se ve tvém tahu spustí.' },
                { id: 'rada', title: 'Rada', turn: 5, act: 'advice', show: ['rada'], room: ['otazka'], text: ({ hero }) => `Když nevíš, zeptej se na radu. Poradí ti ${hero}. Někdy se splete a počet rad ve hře je omezený.` },
                { id: 'hrdina-soupere', title: 'Útok na hrdinu', turn: 5, act: 'attack', who: 'cap', on: 'hero', show: ['tvor:cap', 'hrdina:1'], text: () => 'Oříška nemá na poli tvora s Hlídkou, proto smíš zaútočit přímo na ni. Zaútoč na ni čápem. Její Lest se přitom spustí.' },
                { id: 'odkryta', title: 'Odkrytý tvor', turn: 5, show: ['tvor:vlastovka'], text: () => 'Vlaštovka zaútočila na tvého hrdinu, proto je odkrytá. Do svého dalšího tahu se nebrání, takže kdo na ni zaútočí, neztratí nic.' },
                { id: 'sykora', title: 'Zahraj sýkoru', turn: 5, act: 'play', who: 'sykora', show: ['karta:sykora', 'pole'], room: ['stred'], text: () => 'Na odkrytého tvora smí hned zaútočit i právě zahraný tvor. Zahraj sýkoru.' },
                { id: 'na-odkrytou', title: 'Zaútoč na vlaštovku', turn: 5, act: 'attack', who: 'sykora', on: 'vlastovka', show: ['tvor:sykora', 'tvor:vlastovka'], text: () => 'Na hrdinu smí sýkora zaútočit až ve tvém příštím tahu, na vlaštovku smí hned. Zaútoč na ni.' },
                { id: 'vyhra', title: 'Výhra', turn: 5, act: 'attack', who: 'kachna', on: 'hero', show: ['tvor:kachna', 'hrdina:1'], text: () => `Za poraženou vlaštovku ztratila Oříška ${vydrze(LOSS)}. Zaútoč na ni kachnou a vyhraješ.` }
            ]
        }
    };
    const IDS = Object.keys(LESSONS);

    // --- Karty a akce podle druhu (v lekci je na poli a v ruce každý druh nejvýš jednou) ---
    const unit = (st, id) => [...st.p[ME].board, ...st.p[FOE].board].find(c => c.id === id) || null;
    // Číslo prvku pro rámeček: 'tvor:sycek' → u tvora, 'karta:sykora' → u karty v ruce, 'karta:' → poslední karta v ruce
    const find = (st, kind, id) => { const list = kind === 'karta' ? st.p[ME].hand : [...st.p[ME].board, ...st.p[FOE].board]; const hit = id ? list.find(c => c.id === id) : list[list.length - 1]; return hit ? hit.u : 0; };
    // Akce, které krok dovolí (v podobě akcí enginu)
    const actionsOf = (step, st) => {
        if (step.act === 'topic') return st.q ? st.q.opts.map((o, i) => ({ type: 'topic', i })) : [];
        if (step.act === 'answer') return [{ type: 'answer', correct: true }, { type: 'answer', correct: false }];
        if (step.act === 'play' || step.act === 'attack') {
            const u = find(st, step.act === 'play' ? 'karta' : 'tvor', step.who);
            const target = step.on === 'hero' ? 'hero' : step.on ? find(st, 'tvor', step.on) : undefined;
            return u && target !== 0 ? [{ type: step.act, u, ...(target === undefined ? {} : { target }) }] : [];
        }
        return step.act ? [{ type: step.act }] : [];
    };
    const same = (a, b) => ['type', 'i', 'u', 'target'].every(key => a[key] === b[key]);

    // --- Připravená hra ---
    // Balíček musí být platný (hlídá Duel.newGame), jen se karty po zamíchání a výměně srovnají do pevného pořadí
    const build = (lesson, hero) => {
        const sets = [lesson.me, lesson.foe];
        const deck = (set) => [...set.board, ...set.hand, ...set.deck].map(id => ({ id, st: 1, own: false }));
        // Jméno a obrázek hrdiny má hráč svoje, výdrž a počet rad jsou v lekci vždy stejné
        const mine = { ...hero, name: (hero && hero.name) || 'Mudrlant', hp: R.HERO_HP };
        const his = { name: K.BOTS[FOE_ID].name, hp: R.HERO_HP };
        let st = Duel.newGame({ seed: `lekce|${lesson.title}`, first: ME, me: { name: mine.name, hero: mine, deck: deck(lesson.me), advice: 1 }, opponent: { name: his.name, hero: his, deck: deck(lesson.foe) } });
        const go = (action) => { st = Duel.apply(st, action).state; };
        for (const side of [ME, FOE]) go({ type: 'mulligan', side, cards: [] });
        st.p.forEach((p, s) => {
            const all = [...p.hand, ...p.deck];
            const pick = (ids) => ids.map(id => all.find(card => card.id === id));
            Object.assign(p, { hand: pick(sets[s].hand), deck: pick(sets[s].deck), max0: R.HERO_HP, hp: s === ME ? R.HERO_HP : lesson.foeHp });
        });
        for (const s of [ME, FOE]) for (const id of sets[s].board) st = Duel.place(st, s, { id }).state;
        st.n = [lesson.turn, lesson.turn - 1];
        // Lekce začíná uprostřed tahu: otázka je zodpovězená (špatně, ať je luceren jen podle čísla tahu)
        if (lesson.middle) { go({ type: 'topic', i: 0 }); go({ type: 'answer', correct: false }); }
        return withTopics(lesson, st);
    };
    // Nabídku okruhů v mém tahu nahradí připravené, ke každému je v lekci otázka
    const withTopics = (lesson, st) => {
        const rows = lesson.questions[st.n[ME]];
        if (st.phase !== 'topic' || st.cur !== ME || !rows) return st;
        const opts = rows.map(({ t, k }) => ({ t, k, n: Duel.OKRUHY.find(o => o.t === t && o.k === k).n, key: `${t}:${k}`, src: 'nahoda' }));
        return { ...st, q: { ...st.q, opts } };
    };

    // --- Průběh lekce ---
    // Pořadí chvil v jednom tahu: vysvětlení před okruhem, okruh, otázka, hra. Soupeřův tah už je za celým mým tahem
    const placeOf = (step) => step.turn * 10 + (step.first ? 0 : { topic: 1, answer: 2, advice: 2 }[step.act] || 3);
    const momentOf = (st) => { const [from, to] = st.cur !== ME || st.phase === 'over' ? [9, 9] : { topic: [0, 1], question: [2, 2] }[st.phase] || [3, 3]; return [st.n[ME] * 10 + from, st.n[ME] * 10 + to]; };

    // hero = hrdina hráče (jméno a podoba parťáka). Vrací běžící lekci: state je začátek hry, ostatní funkce berou její současný stav
    const create = (id, { hero = null } = {}) => {
        const lesson = LESSONS[id];
        const steps = lesson.steps;
        const state = build(lesson, hero);
        let at = 0;
        let correct = false;
        // Krok, který patří k téhle chvíli hry, nebo null (hraje soupeř, nebo hráč hraje bez vedení)
        const step = (st) => {
            const [from, to] = momentOf(st);
            while (at < steps.length && placeOf(steps[at]) < from) at += 1;
            return at < steps.length && placeOf(steps[at]) <= to ? steps[at] : null;
        };
        return {
            id, title: lesson.title, hint: lesson.hint, foe: FOE_ID, state, total: steps.length,
            // Krok hotový k vykreslení, demo = číslo karty, na které jde ukázat tažení
            view: (st) => {
                const s = step(st);
                if (!s) return null;
                const ctx = { st, correct, hero: state.p[ME].hero.name };
                const place = (name) => { const [kind, what] = name.split(':'); return kind === 'tvor' || kind === 'karta' ? { name: kind, u: find(st, kind, what) } : { name: kind, u: what === undefined ? undefined : Number(what) }; };
                const show = (typeof s.show === 'function' ? s.show(ctx) : s.show).map(place);
                return { id: s.id, n: at + 1, total: steps.length, title: s.title, text: s.text(ctx), show, room: (s.room || []).map(place), act: s.act || '', on: s.on || '', touch: Boolean(s.touch), demo: s.demo ? find(st, 'karta', s.who) : 0 };
            },
            actions: (st) => { const s = step(st); return s ? actionsOf(s, st) : []; },
            // Dál u vysvětlení. true = posunulo se
            next: (st) => { const s = step(st); if (!s || s.act) return false; at += 1; return true; },
            // Výběr okruhu počká, dokud hráč nedočte vysvětlení před ním
            hold: (st) => { const s = step(st); return Boolean(s && s.first); },
            // Smí hráč tuhle akci? true, nebo věta proč ne
            allow: (action, st) => {
                const s = st.phase === 'main' ? step(st) : null;
                if (!s) return true;
                if (!s.act) return 'Nejdřív klepni na Dál.';
                return actionsOf(s, st).some(a => same(a, action)) ? true : 'Teď jde udělat jen to, co je ve zlatém rámečku.';
            },
            // Hráčova akce proběhla: krok, který na ni čekal, je hotový
            after: (action) => {
                if (action.type === 'answer') correct = action.correct;
                if (at < steps.length && steps[at].act === action.type) at += 1;
            },
            // Nový stav po akci: v mém tahu připravené okruhy
            turn: (st) => withTopics(lesson, st),
            // Tah soupeře podle toho, kolik akcí v něm už udělal (view = Duel.view jeho strany): okruh, špatná odpověď, připravené tahy
            opponent: (view) => {
                if (view.phase === 'topic') return { type: 'topic', i: 0 };
                if (view.phase === 'question') return { type: 'answer', correct: false };
                const move = lesson.moves[view.ac - 2];
                if (!move) return { type: 'end' };
                const { u } = (move.type === 'play' ? view.p[FOE].hand : view.p[FOE].board).find(c => c.id === move.id);
                return { type: move.type, u, ...(move.on ? { target: move.on === 'hero' ? 'hero' : unit(view, move.on).u } : {}) };
            },
            // want = Duel.questionTopic vybraného okruhu
            question: (want) => {
                const row = Object.values(lesson.questions).flat().find(q => `${q.t}:${q.k}` === want.key);
                return { topic: row.t, id: `lekce-${row.k}`, title: row.title, text: '', image: null, facts: [], clue: [], choices: row.choices.map(c => ({ ...c })) };
            },
            // Rada je v lekci vždy správná
            advice: (question) => { const i = question.choices.findIndex(c => c.correct); return { type: 'L', text: `Myslím, že správně je ${question.choices[i].label}.`, picks: [i], out: -1, mark: 'lean', hit: true }; }
        };
    };

    return { IDS, LESSONS, create };
});

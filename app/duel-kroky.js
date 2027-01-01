// Karetní duel: tah krok za krokem a záznam hry (docs/sovicka/85-karetni-duel.md, oddíl 85.30). Čistá logika bez DOMu.
// Engine vrátí celou akci najednou (události a snímek stavu po každé z nich, Duel.apply s { trace: true }). plan() z ní udělá kroky:
// jeden krok = jedna příčina (zahraná karta, útok, schopnost jednoho tvora, Lest, Prostředí) a všechno, co způsobila. Přehrává je
// duel-pohyb-ui.js, takže se na ploše nikdy nezmění číslo, aniž by bylo vidět, kdo to udělal.
// - Krok: { type, side, was, to, end, changes, dead … }. was = stav před krokem, to = po změně čísel (poražení ještě stojí na poli),
//   end = po odchodu poražených. Konec jednoho kroku je začátek dalšího a konec posledního je nový stav hry.
// - changes = [{ key, u, hero, side, lines: [{ text, sub, tone, art, say }] }], key: t<u> tvor, h<strana> hrdina, l<strana> lucerny,
//   r<strana> ruka, s<strana> Lsti. text je číslice nad cílem, say totéž do věty záznamu.
// - CASY jsou všechny délky na jednom místě (v ms), moje vlastní akce jedou v poměru CASY.MOJE.
// - Záznam: record(log, kroky, jména) přidá věty po tazích. Věta má vždy podmět a cíl („Soupeřův Roháč zaútočil na tvou Ježuru“).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(
        isNode ? require('./duel-katalog.js') : root.MudrlantDuelKatalog,
        isNode ? require('./duel.js') : root.MudrlantDuel,
        isNode ? require('./duel-karta-ui.js') : root.MudrlantDuelKarta,
        isNode ? require('./duel-texty.js') : root.MudrlantDuelTexty
    );
    if (isNode) module.exports = api;
    else root.MudrlantDuelKroky = api;
})(typeof self !== 'undefined' ? self : this, (K, Duel, Karta, Texty) => {
    'use strict';

    // --- Časy přehrávání (ms) ---
    const CASY = {
        PRUH: 1050, // pruh „Na tahu je Jezevec Brumla“ a „Jsi na tahu“
        HLASKA: 800, // soupeř odpovídá, soupeřova odpověď
        PRILET: 380, // karta letí z ruky soupeře do středu
        KARTA: 1800, // velká karta s větou stojí uprostřed
        LEST: 1000, // nastražená Lest (vidět je jen rub)
        ODLET: 420, // karta letí ze středu na své místo
        MIRENI: 660, // zvýrazněný útočník a šipka na cíl
        VYPAD: 340, // výpad k cíli
        POPIS: 750, // zvýrazněná příčina a její popis, než začne působit
        PAPRSEK: 380, // jiskry od příčiny k cíli
        ZMENA: 600, // čísla změny, než hra pokračuje (samy doznívají ještě chvíli)
        ODCHOD: 520, // poražený tvor opouští pole
        PORAZENI: 860, // popisek Poražený nebo Rozbité stojí na svém místě, sousedé se posunou až potom
        KYMACENI: 600, // vejce se zakymácí na poli, než vyletí doprostřed
        PUKANI: 840, // praskání: tři otřesy, po každém víc světla
        VYLIHNUTI: 460, // skořápky odletí a místo vejce naskočí karta tvora
        VYLIHLY: 1500, // karta vylíhlého tvora s větou stojí uprostřed
        LIZNUTI: 340, // nová karta letí do ruky
        KLID: 460, // pauza mezi kroky
        MOJE: 0.5 // moje vlastní akce v tomhle poměru
    };

    // --- Skloňování jmen: 4. pád a rod (m, f, n). Nový druh sem patří také, hlídá tests/duel-kroky.test.js ---
    const NAMES = {
        sycek: ['Sýčka', 'm'], pustik: ['Puštíka', 'm'], palena: ['Sovu pálenou', 'f'], kalous: ['Kalouse', 'm'], pustovka: ['Pustovku', 'f'],
        vyrecek: ['Výrečka', 'm'], kulisek: ['Kulíška', 'm'], rousny: ['Sýce rousného', 'm'], belavy: ['Puštíka bělavého', 'm'],
        krahujova: ['Sovici krahujovou', 'f'], snezna: ['Sovici sněžnou', 'f'], bradaty: ['Puštíka bradatého', 'm'], vyr: ['Výra', 'm'],
        blakiston: ['Výra Blakistonova', 'm'], trpaslici: ['Kulíška trpasličího', 'm'], sykora: ['Sýkoru', 'f'], kos: ['Kosa', 'm'],
        vrabec: ['Vrabce', 'm'], cap: ['Čápa', 'm'], vlastovka: ['Vlaštovku', 'f'], kachna: ['Kachnu', 'f'], lednacek: ['Ledňáčka', 'm'],
        tukan: ['Tukana', 'm'], plamenak: ['Plameňáka', 'm'], papuchalk: ['Papuchalka', 'm'], kivi: ['Kivi', 'm'], pav: ['Páva', 'm'],
        kolibrik: ['Kolibříka', 'm'], husa: ['Husu', 'f'], labut: ['Labuť', 'f'], pelikan: ['Pelikána', 'm'], kakadu: ['Kakadu', 'm'],
        ara: ['Aru', 'm'], tucnak: ['Tučňáka', 'm'], albatros: ['Albatrosa', 'm'], slepice: ['Slepici', 'f'], pstros: ['Pštrosa', 'm'],
        cervenka: ['Červenku', 'f'], stehlik: ['Stehlíka', 'm'], sojka: ['Sojku', 'f'], straka: ['Straku', 'f'], strakapoud: ['Strakapouda', 'm'],
        holub: ['Holuba', 'm'], brhlik: ['Brhlíka', 'm'], postolka: ['Poštolku', 'f'], havran: ['Havrana', 'm'], modrinka: ['Modřinku', 'f'], penkava: ['Pěnkavu', 'f'], parukarka: ['Parukářku', 'f'], mlynarik: ['Mlynaříka', 'm'], zvonek: ['Zvonka', 'm'], cizek: ['Čížka', 'm'], dlask: ['Dlaska', 'm'], krivka: ['Křivku', 'f'], brkoslav: ['Brkoslava', 'm'], kralicek: ['Králíčka', 'm'], kane: ['Káni', 'f'], orel: ['Orla', 'm'], leguan: ['Leguána', 'm'], rosnicka: ['Rosničku', 'f'], zluva: ['Žluvu', 'f'], spacek: ['Špačka', 'm'], strizlik: ['Střízlíka', 'm'], krkavec: ['Krkavce', 'm'],
        alkoun: ['Alkouna', 'm'], tlustozoby: ['Tlustozobého', 'm'], kvesal: ['Kvesala', 'm'], mandelik: ['Mandelíka', 'm'], mandarinka: ['Mandarinku', 'f'], drozd: ['Drozda', 'm'], cetie: ['Cetii', 'f'], emu: ['Emu', 'm'], tinama: ['Tinamu', 'f'], sokol: ['Sokola', 'm'], kulik: ['Kulíka', 'm'], vlhovec: ['Vlhovce', 'm'], dudek: ['Dudka', 'm'], vlha: ['Vlhu', 'f'],
        hyl: ['Hýlka', 'm'], kralici: ['Sýčka králičího', 'm'], virginsky: ['Výra virginského', 'm'], brylaty: ['Puštíka brýlatého', 'm'],
        americky: ['Výrečka amerického', 'm'], chameleon: ['Chameleona', 'm'], jesterka: ['Ještěrku', 'f'], uzovka: ['Užovku', 'f'], varan: ['Varana', 'm'], gekon: ['Gekona', 'm'], agama: ['Agamu', 'f'], kareta: ['Karetu', 'f'],
        zelvicka: ['Želvičku', 'f'], koi: ['Kapra koi', 'm'], krevetka: ['Krevetku', 'f'],
        triceratops: ['Triceratopse', 'm'], stegosaurus: ['Stegosaura', 'm'], brachiosaurus: ['Brachiosaura', 'm'], archaeopteryx: ['Archaeopteryxe', 'm'], raptor: ['Raptora', 'm'], pterodaktyl: ['Pterodaktyla', 'm'], axolotl: ['Axolotla', 'm'],
        beruska: ['Berušku', 'f'], vazka: ['Vážku', 'f'], svetluska: ['Světlušku', 'f'], tarantule: ['Tarantuli', 'f'], rohac: ['Roháče', 'm'],
        snek: ['Šneka', 'm'], rumenice: ['Ruměnici', 'f'], tesarik: ['Tesaříka', 'm'], golias: ['Goliáše', 'm'], chobotnice: ['Chobotnici', 'f'], dracek: ['Dráčka', 'm'],
        fenix: ['Fénixe', 'm'], robot: ['Robota Šroubka', 'm'], noh: ['Ptáka Noha', 'm'], hipogryf: ['Hipogryfa', 'm'], krtnik: ['Krtníka', 'm'],
        naga: ['Nágu', 'f'], salamandra: ['Salamandru', 'f'], kokatrice: ['Kokatrici', 'f'], wyverna: ['Wyvernu', 'f'],
        amfisbaena: ['Amfisbaenu', 'f'], garuda: ['Garudu', 'm'], aruna: ['Arunu', 'm'], cikavac: ['Cikavce', 'm'], lochneska: ['Lochnesku', 'f'], jednorozec: ['Jednorožce', 'm'], yatagarasu: ['Yatagarasu', 'm'], hydra: ['Hydru', 'f'], bazilisek: ['Baziliška', 'm'], ohnivak: ['Ohniváka', 'm'], cinskydrak: ['Čínského draka', 'm'], bennu: ['Bennu', 'm'], origami: ['Origami ptáčka', 'm'], dodo: ['Dodo', 'm'], motyl: ['Obsidiánového motýla', 'm'], ptakopysk: ['Ptakopyska', 'm'], jezura: ['Ježuru', 'f'],
        konik: ['Mořského koníka', 'm'], mlok: ['Mloka', 'm'], strasna: ['Pralesničku strašnou', 'f'], dvoubarva: ['Pralesničku dvoubarevnou', 'f'], barvirska: ['Pralesničku barvířskou', 'f'], trojbarva: ['Pralesničku trojbarvou', 'f'], rohatka: ['Rohatku', 'f'], vrabcik: ['Vrabce z hejna', 'm'], kure: ['Kuřátko', 'n'],
        ...Object.fromEntries(K.EGG_IDS.map(id => [id, [K.EGGS[id].name, 'n']]))
    };
    const FOE_SEX = { oriska: 'f', lstivka: 'f', mudrlatko: 'n' }; // ostatní soupeři jsou mužského rodu
    const sexOf = (id) => (NAMES[id] || ['', 'm'])[1];
    const accOf = (id) => (NAMES[id] || [Karta.nameOf(id)])[0];
    const by3 = (sex, m, f, n) => (sex === 'f' ? f : sex === 'n' ? n : m);
    const past = (sex, stem) => `${stem}${by3(sex, '', 'a', 'o')}`; // zahrál, zahrála, zahrálo
    // Co soupeř udělal: „Lstivka zahrála“. U skutečného hráče (who.human, oddíl 98.21) hra rod nezná, proto přítomný čas: „Karel hraje“
    const PRESENT = { zahrál: 'hraje', nastražil: 'nastražuje', odpověděl: 'odpovídá', použil: 'používá' };
    const did = (who, stem) => (who.human ? PRESENT[stem] : past(FOE_SEX[who.foe] || 'm', stem));
    const signed = (n) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
    const count = (n, one, few, many) => `${n} ${n === 1 ? one : n > 1 && n < 5 ? few : many}`;
    const lanternsText = (n) => count(n, 'lucernu', 'lucerny', 'luceren');
    const higher = (n) => `o ${Math.abs(n)} ${n > 0 ? 'vyšší' : 'nižší'}`;

    // Naučená schopnost z Hnízda (oddíl 136): události nesou why = 'umi-' a písmeno schopnosti
    const LEARNED = /^umi-(\w)$/;

    // --- Popisky změn u cíle: text je číslo se slovem nad cílem, say celá část věty do záznamu, stejnými slovy jako na kartách (85.31) ---
    const drawn = (side, n) => `${side ? 'soupeř si bere' : 'bereš si'} ${Texty.karty(n)} z balíčku`;
    const linesFor = (e, id) => {
        const sex = sexOf(id);
        const adj = (stem) => by3(sex, `${stem}ý`, `${stem}á`, `${stem}é`);
        if (e.type === 'hit') {
            const less = (e.pancir || 0) + (e.svine || 0) + (e.skala || 0) + (e.ochrana || 0); // o kolik méně kvůli vlastnosti, Pískovcové skále nebo Ochraně
            const lost = past(sex, 'ztratil');
            const art = e.hero || e.kind !== 'boj' ? 'efekt-zasah' : 'efekt-drap';
            const none = past(sex, 'neztratil');
            if (e.why === 'ztrata') return [{ text: `−${Texty.vydrze(e.n)}`, sub: 'za poraženého tvora', tone: 'hit', art, say: `ztratil ${Texty.vydrze(e.n)}` }];
            if (e.ocas) return [{ text: 'Neztrácí nic', sub: 'jen poprvé', tone: 'shield', art: 'efekt-stit', say: `poprvé ${none} nic` }];
            if (e.ochrana && !e.n) return [{ text: 'Neztrácí nic', sub: 'štít zmizel', tone: 'shield', art: 'efekt-stit', say: `díky štítu ${none} nic` }];
            if (e.jed && !e.n) return [{ text: 'Výdrž 0', sub: 'boj s beruškou', tone: 'poison', art: 'efekt-dym', say: `${past(sex, 'přišel')} v boji s beruškou o všechnu výdrž` }];
            if (!e.n) return [{ text: 'Neztrácí nic', sub: less ? `místo ${e.base}` : '', tone: 'shield', art: 'efekt-stit', say: `${none} žádnou výdrž` }];
            const instead = less ? `místo ${e.base}` : '';
            // Jed: kolik ubral útok a kolik vzal jed navíc. Bez toho by tvor se 7 výdržemi zmizel po ztrátě 2 a vypadalo by to jako chyba
            const rest = e.left ? `i ${e.left === 1 ? 'zbylou' : e.left < 5 ? 'zbylé' : 'zbylých'} ${e.left}` : '';
            const poison = !rest ? '' : e.ptaci ? 'boj s beruškou' : `jed vzal ${rest}`;
            return [{
                text: `−${Texty.vydrze(e.n)}`, sub: [instead, poison].filter(Boolean).join(', '), tone: rest ? 'poison' : 'hit', art,
                say: `${lost} ${Texty.vydrze(e.n)}${instead ? ` ${instead}` : ''}${rest ? ` a ${e.ptaci ? 'v boji s beruškou' : 'kvůli jedu'} ${rest}` : ''}`,
                ...(e.jed ? { gone: true } : {}), ...(rest && !e.ptaci ? { jed: true } : {})
            }];
        }
        if (e.type === 'heal') return [{ text: `+${Texty.vydrze(e.n)}`, sub: e.over ? 'bonus za odpověď' : '', tone: 'heal', art: 'efekt-leceni', say: e.over ? `má výdrž ${higher(e.n)}` : `${past(sex, 'získal')} zpět ${Texty.vydrze(e.n)}` }];
        const earned = e.why === 'vedeni' || LEARNED.test(e.why || '') ? { sub: 'bonus za odpověď' } : {};
        if (e.type === 'shield') return [{ text: 'Má štít', ...earned, tone: 'shield', say: 'má štít' }];
        if (e.type === 'rush') return [{ text: 'Smí hned útočit', ...earned, tone: 'buff', say: 'smí hned zaútočit' }];
        if (e.type === 'buff') return [e.a ? { text: `${signed(e.a)} útok`, ...(e.h ? {} : earned), tone: e.a > 0 ? 'buff' : 'down', say: `má útok ${higher(e.a)}` } : null, e.h ? { text: `${e.h > 0 ? '+' : '−'}${Texty.vydrze(Math.abs(e.h))}`, ...earned, tone: e.h > 0 ? 'buff' : 'down', say: `má výdrž ${higher(e.h)}` } : null].filter(Boolean);
        if (e.type === 'freeze') return [{ text: 'Nesmí útočit', sub: 'v příštím tahu', tone: 'sleep', art: 'efekt-dym', say: 'nesmí v příštím tahu útočit' }];
        if (e.type === 'stealth') return [{ text: adj('Skryt'), tone: 'shield', say: `je znovu ${adj('skryt')}` }];
        if (e.type === 'stealth-off') return [{ text: adj('Odhalen'), tone: 'down', say: `už není ${adj('skryt')}` }];
        if (e.type === 'feign') return [{ text: 'Zůstává na poli', sub: 's 1 výdrží', tone: 'shield', art: 'efekt-stit', say: 'zůstává na poli s 1 výdrží' }];
        if (e.type === 'rebirth') return [{ text: 'Je zpět', sub: 'plná výdrž', tone: 'heal', art: 'efekt-jiskry', say: `${by3(sex, 'se vrátil', 'se vrátila', 'se vrátilo')} na pole s plnou výdrží` }];
        if (e.type === 'again') return [{ text: 'Útočí znovu', tone: 'buff', say: 'smí v tomhle tahu zaútočit ještě jednou' }];
        if (e.type === 'miss') return [{ text: 'Mine cíl', tone: 'shield', art: 'efekt-dym', say: `${past(sex, 'minul')} cíl` }];
        if (e.type === 'return') return [{ text: 'Zpět do ruky', tone: 'shield', say: `${by3(sex, 'se vrátil', 'se vrátila', 'se vrátilo')} do ruky` }];
        if (e.type === 'mana-bonus' || e.type === 'clover') return [{ text: '+1 lucerna', tone: 'buff', say: '1 lucerna navíc' }];
        if (e.type === 'mana-next') return [{ text: '+1 lucerna', sub: 'v příštím tahu', tone: 'buff', say: 'v příštím tahu 1 lucerna navíc' }];
        if (e.type === 'draw') return [{ text: '+1 karta', tone: 'buff', say: drawn(e.side, 1), card: 1 }];
        if (e.type === 'secret-open') return [{ text: 'Odhalená Lest', sub: Karta.nameOf(e.id), tone: 'down', say: `odhalila se Lest ${Karta.nameOf(e.id)}` }];
        if (e.type === 'fatigue') return [{ text: `−${Texty.vydrze(e.n)}`, sub: 'prázdný balíček', tone: 'hit', art: 'efekt-zasah', say: `ztratil ${Texty.vydrze(e.n)}` }];
        return [];
    };
    const keyOf = (e) => {
        if (e.hero || e.type === 'fatigue') return `h${e.side}`;
        if (['mana-bonus', 'mana-next', 'clover'].includes(e.type)) return `l${e.side}`;
        if (e.type === 'draw') return `r${e.side}`;
        if (e.type === 'secret-open') return `s${e.side}`;
        return `t${e.u}`;
    };

    // --- Kdo je kdo na snímku ---
    const onBoard = (st, u) => { for (const side of [0, 1]) { const c = st.p[side].board.find(x => x.u === u); if (c) return { c, side }; } return null; };
    const creatureIn = (step, u) => onBoard(step.to, u) || onBoard(step.was, u) || onBoard(step.end, u);

    // Na konci tahu končí jen posila za správnou odpověď: žádná karta tvory neposílila, stačí krátce ukázat čísla
    const onlyAnswer = (st, side) => Boolean(st.od && st.p[side].correct && st.p[side].board.every(c => !c.tmp || c.tmp === st.od.atk));

    // Číselný bonus za správnou odpověď slovy: „výdrž o 1 vyšší“
    const bonusText = (step) => step.changes.map(x => (x.hero ? `${heroName(x.side)} ${sayAll(x.lines)}` : sayAll(x.lines).replace(/^má /, ''))).join(', ');

    // --- Události → kroky ---
    // before = stav před akcí, events a frames z Duel.apply(…, { trace: true }) (events smí být zkrácené přes eventsFor), after = nový stav
    const plan = ({ before, events, frames, after }) => {
        const steps = [];
        let cur = null;
        let last = before;
        let attack = null;
        let reply = null; // krok s odpovědí: počet luceren je známý až po schopnostech na začátku tahu
        const open = (type, data) => {
            if (cur) last = cur.end;
            cur = { type, was: last, to: last, end: last, changes: [], dead: [], back: [], born: [], ...data };
            steps.push(cur);
            return cur;
        };
        const change = (e, id = '') => {
            const key = keyOf(e);
            let item = cur.changes.find(x => x.key === key);
            if (!item) { item = { key, u: e.u, hero: Boolean(e.hero) || e.type === 'fatigue', side: e.side, lines: [] }; cur.changes.push(item); }
            for (const line of linesFor(e, id)) {
                const same = line.card && item.lines.find(x => x.card);
                if (!same) { item.lines.push(line); continue; }
                same.card += 1;
                same.text = `+${count(same.card, 'karta', 'karty', 'karet')}`;
                same.say = drawn(e.side, same.card);
            }
        };
        const idAt = (st, u) => { const x = onBoard(st, u); return x ? x.c.id : ''; };
        const ability = (e, frame) => {
            // Naučená schopnost patří ke stejné odpovědi jako číselný bonus téhož tvora: jeden krok s jedním popiskem. said = číselný bonus
            const learned = LEARNED.exec(e.why || '');
            if (learned) {
                if (cur && cur.type === 'vedeni' && cur.u === e.by && cur.sk === learned[1]) return;
                if (!(cur && cur.type === 'vedeni' && cur.u === e.by)) open('vedeni', { u: e.by, side: (onBoard(frame, e.by) || { side: e.side }).side, card: (onBoard(frame, e.by) || onBoard(last, e.by) || {}).c || null });
                cur.said = bonusText(cur);
                cur.sk = learned[1];
                cur.alone = e.type === 'buff' && e.u === e.by;
                cur.healed = e.type === 'heal' ? e.n : 0;
                return;
            }
            if (cur && cur.type === 'schopnost' && cur.u === e.by && cur.why === (e.why || '')) return;
            const owner = onBoard(frame, e.by) || onBoard(cur ? cur.to : last, e.by);
            open('schopnost', { u: e.by, why: e.why || '', side: owner ? owner.side : e.side, card: owner ? { ...owner.c } : null });
        };
        const strike = (e) => { if (cur && cur.type === 'uder') return; open('uder', { side: attack ? attack.side : e.side, u: attack ? attack.u : e.u, target: attack ? attack.target : e.target, lov: 0 }); };
        events.forEach((e, i) => {
            const frame = frames[i] || after;
            const settle = () => { if (!cur) return; cur.to = frame; cur.end = frame; };
            const known = () => idAt(frame, e.u) || (cur ? idAt(cur.to, e.u) : '') || idAt(last, e.u);
            switch (e.type) {
                case 'turn': open('tah', { side: e.side, n: e.n }); settle(); return;
                case 'answer': reply = open('odpoved', { side: e.side, correct: e.correct }); settle(); return;
                case 'mana': if (cur !== reply || !cur) open('lucerny', { side: e.side }); if (reply) reply.mana = e.n; settle(); return;
                case 'play': open('karta', { side: e.side, u: e.u, card: { id: e.id || '', u: e.u }, kind: e.kind, target: e.target, first: frame }); settle(); return;
                // Za poražené tvory ztratí výdrž jejich hrdina: vlastní krok, až když tvor z pole zmizel (85.44)
                case 'hit': if (e.why !== 'ztrata') break; if (!cur || cur.type !== 'ztrata') { const { dead = [] } = cur || {}; open('ztrata', { side: e.side, gone: dead.filter(d => K.SPECIES[d.id]) }); } change(e); settle(); return;
                case 'secret-set': case 'env': case 'env-off': if (cur) settle(); return;
                case 'summon': {
                    const c = onBoard(frame, e.u);
                    if (e.by !== undefined) { ability(e, frame); cur.born.push({ u: e.u, id: e.id }); } else if (e.token) cur.born.push({ u: e.u, id: e.id });
                    else if (c) cur.card = { ...(c.c.card || {}), ...c.c, card: c.c.card };
                    settle();
                    return;
                }
                // Vylíhlý tvor stojí na místě svého vejce (stejné u). Proti stavu před krokem se nic neporovnává, je to jiná karta
                case 'hatch': open('lihnuti', { side: e.side, u: e.u, egg: e.egg, card: { ...(onBoard(frame, e.u) || { c: { id: e.id } }).c } }); settle(); return;
                case 'secret': open('lest', { side: e.side, card: { id: e.id }, u: e.u, stops: e.id2 || '' }); settle(); return;
                case 'attack': attack = { side: e.side, u: e.u, target: e.target }; open('mireni', { ...attack }); settle(); return;
                case 'redirect': attack = { side: e.side, u: e.u, target: e.target }; strike(e); cur.moved = true; settle(); return;
                case 'lov': strike(e); cur.lov = e.n; settle(); return;
                case 'knowledge':
                    if (cur && cur.type === 'karta' && cur.u === e.u && cur.kind === 'pomucka') { cur.ved = true; return; }
                    open('vedeni', { u: e.u, side: e.side, card: (onBoard(frame, e.u) || {}).c || { id: e.id } });
                    settle();
                    return;
                case 'clover': open('ctyrlistek', { side: e.side }); change(e); settle(); return;
                case 'fatigue': open('unava', { side: e.side, n: e.n }); change(e); settle(); return;
                case 'burn': open('plna-ruka', { side: e.side, card: e.card || { id: '' } }); settle(); return;
                case 'death': { if (!cur) open('jine', { side: e.side }); cur.dead.push({ u: e.u, id: e.id, side: e.side }); cur.end = frame; return; }
                case 'rebirth': { if (!cur) open('jine', { side: e.side }); cur.back.push({ u: e.u, side: e.side, lines: linesFor(e, known()) }); cur.end = frame; return; }
                case 'question': case 'mulligan': case 'topic': case 'advice': case 'win': return;
                case 'end': cur = null; last = before; return;
                case 'draw':
                    if (e.by !== undefined) ability(e, frame);
                    // Líznutí na začátku tahu a do ruky při výměně: jen karta přiletí, nic se nevysvětluje
                    else if (!cur || !['karta', 'vedeni', 'lest', 'schopnost'].includes(cur.type)) { if (!cur || cur.type !== 'liznuti' || cur.side !== e.side) open('liznuti', { side: e.side, n: 0 }); cur.n += 1; settle(); return; }
                    change(e);
                    settle();
                    return;
                default:
            }
            if (!['hit', 'heal', 'buff', 'freeze', 'rush', 'shield', 'stealth', 'stealth-off', 'feign', 'again', 'miss', 'return', 'mana-bonus', 'mana-next', 'secret-open'].includes(e.type)) return;
            // Zraněný Puštík bělavý vrací úder už s větším útokem a Škrcení platí hned: patří do stejného úderu
            if (cur && cur.type === 'uder' && ['enrage', 'skrceni'].includes(e.why)) { change(e, known()); settle(); return; }
            // Správná odpověď posílí naráz všechny tvory na poli
            if (e.why === 'odpoved') { if (!cur || cur.type !== 'posila') open('posila', { side: e.side }); }
            else if (e.why === 'temp-end') { if (!cur || cur.type !== 'konec-posil') open('konec-posil', { side: e.side, short: onlyAnswer(last, e.side) }); }
            else if (e.type === 'hit' && (e.why === 'attack' || (e.kind === 'boj' && e.why !== 'jedptaci'))) strike(e);
            else if (['hit', 'heal'].includes(e.type) && e.kind === 'prostredi') { if (!cur || cur.type !== 'prostredi') open('prostredi', { side: e.side, card: { id: (last.env || frame.env || {}).id || '' } }); }
            else if (e.by !== undefined) ability(e, frame);
            else if (!cur) open('jine', { side: e.side });
            const id = e.hero ? '' : known();
            change(e, id);
            if (e.type === 'return') { cur.returned = [...(cur.returned || []), { u: e.u, id: e.id, side: e.side }]; cur.end = frame; return; }
            settle();
        });
        if (steps.length) steps[steps.length - 1].end = after;
        steps.forEach((step, i) => { if (i) step.was = steps[i - 1].end; rest(step); });
        return steps;
    };
    // Změny čísel bez vlastní události (Prostředí mění útok, posila zvedne i útok): co se na kartě změní, musí být vidět u příčiny
    const shown = (item, word) => (item ? item.lines.reduce((sum, line) => { const m = new RegExp(`^([+−])(\\d+) ${word}`).exec(line.text); return m ? sum + (m[1] === '+' ? 1 : -1) * Number(m[2]) : sum; }, 0) : 0);
    const rest = (step) => {
        for (const side of [0, 1]) for (const c of step.to.p[side].board) {
            const old = step.was.p[side].board.find(x => x.u === c.u);
            if (!old || old.id !== c.id) continue;
            const item = step.changes.find(x => x.key === `t${c.u}`);
            const skipH = item && item.lines.some(line => line.gone || /s 1 výdrží/.test(line.sub || '') || line.text === 'Výdrž 0');
            const da = Duel.rules.atkOf(step.to, c) - Duel.rules.atkOf(step.was, old) - shown(item, 'útok');
            const dh = skipH ? 0 : c.h - old.h - shown(item, 'výdrž');
            const more = linesFor({ type: 'buff', a: da, h: dh }, c.id);
            if (!more.length) continue;
            if (item) item.lines.push(...more); else step.changes.push({ key: `t${c.u}`, u: c.u, hero: false, side, lines: more });
        }
    };

    // „má útok o 1 vyšší a výdrž o 1 vyšší“: opakované „má“ jen jednou, poslední část se připojí spojkou
    const sayAll = (lines) => {
        const list = lines.map(line => line.say).map((text, i, all) => (i && text.startsWith('má ') && all[i - 1].startsWith('má ') ? text.slice(3) : text));
        return list.length > 1 ? `${list.slice(0, -1).join(', ')} a ${list[list.length - 1]}` : list.join('');
    };

    // --- Popis příčiny vedle zvýrazněné karty: { name, text } ---
    const captionOf = (step) => {
        const id = step.card && step.card.id;
        if (!id) return { name: '', text: '' };
        const foe = step.side === 1;
        const name = Karta.nameOf(id);
        if (step.type === 'vedeni') {
            const learned = step.sk && Texty.skillDone(step.sk, id, foe, step.alone, step.healed);
            const said = learned ? step.said : bonusText(step) || 'platí';
            return { name, text: [said && `Bonus za správnou odpověď: ${said}.`, learned && `${learned.name}${said ? '' : ' za správnou odpověď'}: ${learned.text}.`].filter(Boolean).join(' ') };
        }
        if (step.type === 'lihnuti') return { name, text: `${past(sexOf(id), 'Vylíhl')} se z ${foe ? 'vejce soupeře' : 'tvého vejce'}.` };
        if (step.type === 'schopnost' && Texty.TRAITS[step.why]) return { name, text: Texty.say(Texty.TRAITS[step.why].s, id, foe) };
        return { name, text: Karta.lineOf({ id, kw: [] }, { foe }) };
    };

    // --- Věty záznamu ---
    // who = { foe: id soupeře, name: jeho celé jméno }
    const possessive = (side, id) => (side === 0 ? by3(sexOf(id), 'tvůj', 'tvoje', 'tvoje') : by3(sexOf(id), 'soupeřův', 'soupeřova', 'soupeřovo'));
    const subject = (side, id) => `${possessive(side, id)} ${Karta.nameOf(id)}`;
    const object = (actor, side, id) => `${actor === side ? by3(sexOf(id), 'svého', 'svou', 'svoje') : side === 0 ? by3(sexOf(id), 'tvého', 'tvou', 'tvoje') : by3(sexOf(id), 'soupeřova', 'soupeřovu', 'soupeřovo')} ${accOf(id)}`;
    const heroName = (side) => (side === 0 ? 'tvůj hrdina' : 'hrdina soupeře');
    const heroObject = (actor, side) => (side === 0 ? (actor === 0 ? 'svého hrdinu' : 'tvého hrdinu') : actor === 1 ? 'svého hrdinu' : 'hrdinu soupeře');
    const targetText = (step, actor, target) => {
        if (target === 'hero') return heroObject(actor, 1 - actor);
        const x = creatureIn(step, target);
        return x ? object(actor, x.side, x.c.id) : '';
    };
    // „Ježura ztratila 2 výdrže, Roháč ztratil 4 výdrže“. Když mají dva tvorové stejné jméno, přidá se čí jsou
    const changesText = (step) => {
        const named = step.changes.map(item => ({ item, x: item.key[0] === 't' ? creatureIn(step, item.u) : null }));
        const names = named.filter(n => n.x).map(n => n.x.c.id);
        const parts = named.map(({ item, x }) => {
            const say = sayAll(item.lines);
            if (item.key[0] === 'h') return `${heroName(item.side)} ${say}`;
            if (item.key[0] !== 't') return say;
            if (!x) return '';
            const twice = names.filter(id => id === x.c.id).length > 1;
            return `${twice ? subject(x.side, x.c.id) : Karta.nameOf(x.c.id)} ${say}`;
        });
        const born = step.born.map(x => x.id);
        for (const id of new Set(born)) { const n = born.filter(x => x === id).length; parts.push(n > 1 ? (id === 'kure' ? `na pole přišla ${n} kuřátka` : `na pole přiletěli ${n} vrabci`) : `na pole ${by3(sexOf(id), 'přišel', 'přišla', 'přišlo')} ${Karta.nameOf(id)}`); }
        for (const back of step.back) { const x = creatureIn(step, back.u); if (x) parts.push(`${Karta.nameOf(x.c.id)} ${back.lines.map(line => line.say).join(', ')}`); }
        return parts.filter(Boolean).join(', ');
    };
    // Kdo koho porazil. Útok: „Roháč porazil Ježuru.“ (když rozhodl jed, „Jedovatý Ptakopysk porazil Ježuru.“), jinak „Ježura je poražená.“. Vejce není tvor, takže ho Roháč rozbil
    const defeatText = (step, attack) => step.dead.map(d => {
        const foe = attack && (d.u === attack.u ? attack.target : attack.u);
        const x = foe && foe !== 'hero' ? onBoard(step.to, foe) || onBoard(step.was, foe) : null;
        const byPoison = step.changes.some(item => item.u === d.u && item.lines.some(line => line.jed));
        if (x) return `${byPoison ? `${by3(sexOf(x.c.id), 'Jedovatý', 'Jedovatá', 'Jedovaté')} ` : ''}${Karta.nameOf(x.c.id)} ${past(sexOf(x.c.id), K.EGGS[d.id] ? 'rozbil' : 'porazil')} ${accOf(d.id)}.`;
        return `${Karta.nameOf(d.id)} je ${by3(sexOf(d.id), 'poražený', 'poražená', 'poražené')}.`;
    }).join(' ');
    const sentence = (step, who, { attack = null } = {}) => {
        const foe = step.side === 1;
        const changes = changesText(step);
        const tail = changes ? `. ${Karta.cap(changes)}.` : '.';
        const id = step.card && step.card.id;
        if (step.type === 'karta') {
            const on = step.target !== undefined && step.kind !== 'tvor' ? ` na ${targetText(step, step.side, step.target)}` : '';
            const ved = step.ved ? ' s bonusem za správnou odpověď' : '';
            if (step.kind === 'lest') return foe ? `${who.name} ${did(who, 'nastražil')} Lest.` : `Nastražuješ Lest ${Karta.nameOf(id)}.`;
            if (step.kind === 'prostredi') return `${foe ? `${who.name} ${did(who, 'zahrál')}` : 'Hraješ'} Prostředí ${Karta.nameOf(id)}${tail}`;
            const n = step.kind === 'tvor' ? Karta.numbersOf(step.card) : null;
            if (step.kind === 'vejce') return `${foe ? `${who.name} ${did(who, 'zahrál')}` : 'Hraješ'} kartu ${Karta.nameOf(id)}, výdrž ${step.card.h}${tail}`;
            return `${foe ? `${who.name} ${did(who, 'zahrál')}` : 'Hraješ'} kartu ${Karta.nameOf(id)}${n ? `, útok ${n.a} a výdrž ${n.h}` : ''}${on}${ved}${tail}`;
        }
        if (step.type === 'lihnuti') return `Z ${foe ? 'vejce soupeře' : 'tvého vejce'} se ${past(sexOf(id), 'vylíhl')} ${Karta.nameOf(id)}, útok ${Duel.rules.atkOf(step.to, step.card)} a výdrž ${step.card.h}.`;
        if (step.type === 'mireni') { const x = creatureIn(step, step.u); return x ? `${Karta.cap(subject(step.side, x.c.id))} ${past(sexOf(x.c.id), 'zaútočil')} na ${targetText(step, step.side, step.target)}${step.target === 'hero' && step.to.od && !x.c.op ? ` a ${past(sexOf(x.c.id), 'odkryl')} se` : ''}` : ''; }
        if (step.type === 'uder') return `${step.moved ? `Útok místo hrdiny zasáhl ${targetText(step, step.side, step.target)}` : 'Útok pokračuje'}. ${changes ? Karta.cap(changes) : 'Nikdo neztratil výdrž'}. ${defeatText(step, attack)}`.trim();
        if (step.type === 'schopnost') return id ? `${Karta.cap(subject(step.side, id))} ${past(sexOf(id), 'použil')} svou schopnost${tail}` : '';
        if (step.type === 'vedeni') return `${foe ? `${who.name} má` : 'Máš'} bonus za správnou odpověď${step.sk && id ? `, ${Karta.nameOf(id)} ${past(sexOf(id), 'použil')} schopnost ${Texty.skillDone(step.sk, id, foe).name}` : ''}${tail}`;
        if (step.type === 'lest') return `Spustila se ${foe ? 'soupeřova' : 'tvoje'} Lest ${Karta.nameOf(id)}${step.stops ? `. Karta ${Karta.nameOf(step.stops)} nemá žádný účinek.` : tail}`;
        if (step.type === 'prostredi') return `Působí Prostředí ${Karta.nameOf(id)}${tail}`;
        // „Hrdina soupeře za ni ztratil 2 výdrže.“ Když padli oba, přijdou o výdrž oba hrdinové
        if (step.type === 'ztrata') {
            const lost = (item) => sayAll(item.lines).replace(/^ztratil /, '');
            if (step.changes.length > 1) return lost(step.changes[0]) === lost(step.changes[1]) ? `Oba hrdinové za to ztratili ${lost(step.changes[0])}.` : `${step.changes.map((item, i) => (i ? `${heroName(item.side)} ${lost(item)}` : `${Karta.cap(heroName(item.side))} za to ztratil ${lost(item)}`)).join(' a ')}.`;
            return `${Karta.cap(heroName(step.side))} za ${step.gone.length === 1 ? by3(sexOf(step.gone[0].id), 'něj', 'ni', 'něj') : 'ně'} ztratil ${lost(step.changes[0])}.`;
        }
        if (step.type === 'posila') return `Za správnou odpověď mají ${foe ? 'soupeřovi' : 'tvoji'} tvorové na poli do konce tahu útok o ${step.to.od.atk} vyšší.`;
        if (step.type === 'konec-posil') return `Útok zvýšený jen na tenhle tah je zase normální${tail}`;
        if (step.type === 'odpoved') return foe ? `${who.name} ${did(who, 'odpověděl')} ${step.correct ? 'správně' : 'špatně'}. Má ${lanternsText(step.mana || 0)}.` : `Tvoje odpověď je ${step.correct ? 'správná' : 'špatná'}. Máš ${lanternsText(step.mana || 0)}.`;
        if (step.type === 'ctyrlistek') return foe ? `${who.name} ${did(who, 'použil')} Čtyřlístek a má o 1 lucernu víc.` : 'Používáš Čtyřlístek a máš o 1 lucernu víc.';
        if (step.type === 'unava') return `${foe ? 'Soupeř už nemá' : 'Už nemáš'} v balíčku žádnou kartu, proto ${heroName(step.side)} ztratil ${Texty.vydrze(step.n)}.`;
        if (step.type === 'plna-ruka') return `${foe ? `${who.name} má` : 'Máš'} v ruce ${K.RULES.HAND_MAX} karet a víc se nevejde. ${id && !foe ? `Karta ${Karta.nameOf(id)}` : 'Další karta'} se zahodila.`;
        return '';
    };

    // --- Záznam hry: [{ s: strana, n: číslo tahu, i: [{ k: druh, a: kdo, t: cíl, s: věta }] }] ---
    // a a t jsou obrázky do pásu: { id, look, phase } tvor nebo karta, { hero: strana }, { lest: 1 } rub
    const face = (c) => { const own = c.card || c; return { id: c.id, ...(own.look && own.look !== c.id ? { look: own.look } : {}), ...(own.phase && own.phase < 5 ? { phase: own.phase } : {}) }; };
    const faceOf = (step, target) => {
        if (target === undefined) return null;
        if (target === 'hero') return { hero: 1 - step.side };
        const x = creatureIn(step, target);
        return x ? face(x.c) : null;
    };
    const record = (log, steps, who, turn) => {
        const out = [...(log || [])];
        const group = () => { if (!out.length) out.push({ s: turn ? turn.side : steps[0].side, n: turn ? turn.n : 1, i: [] }); return out[out.length - 1]; };
        const add = (k, a, t, s) => { const g = group(); const item = { k, ...(a ? { a } : {}), ...(t ? { t } : {}), s }; out[out.length - 1] = { ...g, i: [...g.i, item] }; return item; };
        let hit = null; // rozepsaná věta o útoku, úder ji dokončí
        let attack = null;
        for (const step of steps) {
            if (step.type === 'tah') { out.push({ s: step.side, n: step.n, i: [] }); hit = null; continue; }
            if (step.type === 'mireni') { attack = { u: step.u, target: step.target }; const x = creatureIn(step, step.u); hit = add('utok', x ? face(x.c) : null, faceOf(step, step.target), sentence(step, who)); if (step.dead.length) hit.s += `. ${defeatText(step, null)}`; continue; }
            if (step.type === 'uder' && hit && !step.moved) {
                const text = changesText(step);
                hit.s = `${hit.s}. ${text ? Karta.cap(text) : 'Nikdo neztratil výdrž'}. ${defeatText(step, attack)}`.trim();
                hit = null;
                continue;
            }
            if (hit) { if (!/\.$/.test(hit.s)) hit.s += '.'; hit = null; }
            // Ztráta za poraženého tvora patří do věty o tom, kdo ho porazil
            const g = out[out.length - 1];
            if (step.type === 'ztrata' && g && g.i.length) { const item = g.i[g.i.length - 1]; out[out.length - 1] = { ...g, i: [...g.i.slice(0, -1), { ...item, s: `${item.s} ${sentence(step, who)}` }] }; continue; }
            if (step.type === 'konec-posil' && step.short) continue;
            const text = sentence(step, who, { attack: step.type === 'uder' ? { u: step.u, target: step.target } : attack });
            if (!text) continue;
            const dead = step.type === 'uder' || !step.dead.length ? '' : ` ${defeatText(step, null)}`;
            const main = step.type === 'karta' ? 'karta' : step.type === 'lest' ? 'lest' : step.type === 'lihnuti' ? 'lihnuti' : ['schopnost', 'prostredi', 'vedeni'].includes(step.type) ? 'schopnost' : 'text';
            // Líhnutí v pásu: vejce → tvor, který z něj vyšel
            const actor = main === 'lihnuti' ? { id: step.egg } : step.type === 'karta' && step.kind === 'lest' && step.side === 1 ? { lest: 1 } : step.card && step.card.id ? face(step.card) : null;
            const first = step.changes.find(x => x.key[0] === 't' && x.u !== step.u) || step.changes.find(x => x.hero);
            const target = main === 'lihnuti' ? face(step.card) : step.type === 'karta' ? faceOf(step, step.target) : ['schopnost', 'vedeni', 'lest', 'prostredi'].includes(step.type) && first ? (first.hero ? { hero: first.side } : faceOf(step, first.u)) : null;
            add(main, main === 'text' ? null : actor, target, `${text}${dead}`);
        }
        if (hit && !/\.$/.test(hit.s)) hit.s += '.';
        return out;
    };
    // Pás po tahu soupeře: jeho kroky v pořadí (karty, útoky, Lsti a schopnosti). Schopnost při příchodu patří ke své kartě
    const strip = (log) => {
        const list = [...(log || [])].reverse();
        const at = list.findIndex(g => g.s === 1);
        if (at < 0 || at > 1) return [];
        const out = [];
        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        for (const x of list[at].i) {
            if (x.k === 'text' || !x.a) continue;
            const card = out[out.length - 1];
            if (x.k === 'schopnost' && card && card.k === 'karta' && same(card.a, x.a) && (!card.t || !x.t || same(card.t, x.t))) { out[out.length - 1] = { ...card, t: card.t || x.t, s: `${card.s} ${x.s}` }; continue; }
            out.push(x);
        }
        return out;
    };

    return { CASY, NAMES, FOE_SEX, sexOf, accOf, past, did, linesFor, plan, captionOf, sentence, changesText, defeatText, record, strip, creatureIn };
});

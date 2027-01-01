// Hádej, co jsem (logika hadej-co.js): obrazovky úvod, hra a výsledek. Mudrlant je detektiv s lupou (scéna icons/hadej/detektiv.webp
// v úvodu). Ve hře nahoře karta s poslední odpovědí (při nové odpovědi se otočí a přejede ji lupa), pod ní zápis stop (otázky
// s odpověďmi, nejnovější nahoře, i špatné tipy), dole nabídka otázek jako krátké štítky (plné znění je v popisku) a řádek s tipem
// (do 21. 12. 2026 s našeptávačem, od 22. 12. a v archivu bez něj: tip pozná hadej-co-tip.js, hodně blízko nic nestojí). Otázka „Co jsi zač?“ prozradí druh a přidá otázky k němu. Od hádanky 22. 12. 2026 je v nabídce naráz pět otázek
// po stupních s cenou na žetonu (2 obecné za 1 bod, 2 návodná za 2, 1 velká za 4, ve volné hře a od 23. 12. 2026 za 1, 3 a 6,
// docs/sovicka/74-hadej-stupne.md). Od 23. 12. 2026 i otázky na druh za bod (Jsi město?, štítky v SHORT), druh odhalený otázkami
// dostane razítko jako po Co jsi zač?. Výsledek: uzavřený spis s fotkou věci z Commons a razítkem
// Vyřešeno nebo Nevyřešeno, XP, pořadí dne a celý zápis. Vzhled od 21. 12. 2026 (docs/sovicka/79-hadej-vzhled.md): stopy na papírech na korkové
// nástěnce s pečetí tónu, karta poslední odpovědi jako svitek, žetony ceny, spis v deskách s razítkem, Mudrlant detektiv v hlavičce a v prázdném
// spisu. Při „omezit pohyb“ bez animací. Pravidla napoprvé (od 22. 12. 2026): při prvním vstupu do kola po stupních vyskočí okno
// Jak se hraje (showDialog z app.js, klíč mudrlant.hadejCo.pravidla), čas hry při otevřeném okně stojí, znovu ho otevře otazník
// v hlavičce hry (docs/sovicka/74-hadej-stupne.md). Čisté HTML nahoře (testy v Node: tests/hadej-ui.test.js), ovladač dole.
// Vzhled: src/input.css (oddíl Hádej a Hádej: nový vzhled). Popis: docs/sovicka/66-hadej.md.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./hadej-co.js') : root.MudrlantHadejCo, isNode ? require('./hadej-ui.js') : root.MudrlantHadejUi, isNode ? require('./hadej.js') : root.MudrlantHadej,
        isNode ? require('./hadej-co-tip.js') : root.MudrlantHadejCoTip);
    if (isNode) module.exports = api;
    else root.MudrlantHadejCoUi = api;
})(typeof self !== 'undefined' ? self : this, (Co, U, H, Tip) => {
    'use strict';
    const { esc } = U;
    const ID = 'hadej-co';

    // Krátké štítky otázek do nabídky (plné znění je v popisku a v zápisu stop)
    const SHORT = {
        zaco: 'Co jsi zač?', clovek: 'Člověk?', zvire: 'Zvíře?', mapa: 'Místo na mapě?', stavba: 'Stavba?', dilo: 'Film, kniha, obraz?',
        jidlo: 'Jídlo, pití?', dnes: 'Ještě dnes?', stari: 'Před rokem 1900?', evropa: 'Z Evropy?', pismeno: 'První písmeno', slova: 'Počet slov',
        zena: 'Žena?', odkud: 'Kontinent původu', rodiste: 'Stát rodiště', stoleti: 'Století narození', nobel: 'Nobelova cena?',
        oscar: 'Oscar za výkon?', sport: 'Sport', rad: 'Řád', celed: 'Čeleď', velky: 'Větší než člověk?', ohrozeny: 'Ohrožený?',
        kontinent: 'Kontinent', stat: 'Stát', more: 'U moře?', obyv10: 'Přes 10 milionů lidí?', vetsiCesko: 'Větší než Česko?',
        hlavniPismeno: 'Hlavní město na písmeno', jazyk: 'Úřední jazyk', hlavni: 'Hlavní město?', milion: 'Přes milion lidí?',
        vyska4: 'Přes 4 000 m?', hloubka: 'Hlubší než 100 m?', mesto: 'Město', vyska100: 'Přes 100 m?', desetileti: 'Desetiletí',
        zeme: 'Země původu', delka: 'Přes dvě hodiny?', oscarFilm: 'Oscar za film?', stoletiDila: 'Století', jazykDila: 'Původní jazyk',
        sbirka: 'Kde k vidění', technika: 'Technika', mleko: 'Mléko', skupenstvi: 'Skupenství', kov: 'Kov?', z20: 'Protonové číslo nad 20?',
        znacka: 'Značka na písmeno',
        // Od 22. 12. 2026 (hadej-co.js QUESTIONS_V2_FROM)
        cesko: 'Z Česka?', pismeno2: 'Druhé slovo na písmeno', desetiletiNar: 'Desetiletí narození', stoletiUmrti: 'Století úmrtí', vek50: 'Přes 50 let?', vek80: 'Přes 80 let?',
        umrtiJinde: 'Úmrtí v cizině?', statUmrti: 'Stát úmrtí', obor: 'Čím je jméno známé', politika: 'Politika?', valka: 'Válečnictví?',
        vira: 'Víra a církev?', objevy: 'Objevitelské cesty?', oblast: 'Oblast techniky', titul: 'Titul', rod: 'Rod', stoletiVlady: 'Století vlády', vlada20: 'Vláda přes 20 let?',
        urad: 'Úřad', desetiletiUradu: 'Desetiletí úřadu', filmDesetileti: 'Desetiletí filmu', obdobi: 'Hudební období', zanrHudby: 'Hudební žánr',
        jazykPsani: 'Jazyk psaní', zanrLit: 'Literární žánr', smer: 'Umělecký směr', post: 'Post', priroda: 'V české přírodě?', domaci: 'Domácí zvíře?',
        dinosaurus: 'Dinosaurus?', delka10: 'Přes 10 m?', domov: 'Kontinent', nalez: 'Kontinent nálezů', letani: 'Umíš létat?', kg1: 'Přes 1 kg?',
        architekt: 'Kdo tě navrhl?', vyska300: 'Přes 300 m?', delka1000: 'Přes 1 km?', region: 'Část státu', obyvatele: 'Počet obyvatel', severPraha: 'Severněji než Praha?',
        vychodPraha: 'Východněji než Praha?', vyska500: 'Výš než 500 m?', vyska2: 'Přes 2 000 m?', rozloha1000: 'Přes 1 000 km²?', eu: 'V Evropské unii?',
        soused: 'Soused Česka?', typStavby: 'Druh stavby', sloh: 'Sloh', kapacita40: 'Přes 40 000 diváků?', sportStadionu: 'Sport', zanr: 'Žánr',
        rezie: 'Režie', studio: 'Studio', stanice: 'Stanice', rady5: 'Přes 5 řad?', autor: 'Kdo tě napsal?', druhKnihy: 'Literární druh', malir: 'Kdo tě namaloval?',
        druhJidla: 'Druh jídla, pití', skupinaPrvku: 'Skupina prvků', z50: 'Protonové číslo nad 50?', stoletiObjevu: 'Století objevu',
        // Další otázky od 22. 12. 2026 (scripts/lib/hadej-co-dalsi.mjs)
        jih: 'Jižní polokoule?', tropy: 'V tropech?', praha: 'V Praze?', pred1500: 'Před rokem 1500?', vekUmrti: 'Věk při úmrtí',
        zimni: 'Zimní sport?', zenaAutor: 'Napsala žena?', autorZije: 'Žije, kdo tě napsal?', rezieZije: 'Žije, kdo tě režíroval?',
        obrazM2: 'Přes 1 m²?', naVysku: 'Na výšku, nebo šířku?', dilu100: 'Přes 100 dílů?', ohrozeni: 'Ohrožení druhu', selma: 'Šelma?',
        pevec: 'Pěvec?', piti: 'Nápoj?', hustota: 'Hustší než voda?', radioaktivni: 'Radioaktivní?', perioda: 'Perioda',
        // Otázky na druh od 23. 12. 2026 (hadej-co-druhy.js)
        jePrvek: 'Chemický prvek?', osKultura: 'Kultura a umění?', osDejiny: 'Dějiny, politika?', osVeda: 'Věda, filozofie?', osSport: 'Ze sportu?',
        osLiteratura: 'Literatura?', osHudba: 'Hudba?', osFilm: 'Z filmu?', osUmeni: 'Výtvarné umění?', osHerectvi: 'Herectví?', osSkladba: 'Skládání hudby?',
        osFyzika: 'Fyzika?', osFilozofie: 'Filozofie?', osTechnika: 'Technika, vynálezy?', osAstronomie: 'Astronomie, vesmír?', osChemie: 'Chemie?',
        osPanovnik: 'Vládce, vládkyně?', osHlava: 'Hlava státu, vlády?', jeSavec: 'Savec?', jePtak: 'Pták?', jeRyba: 'Ryba?', jePlaz: 'Plaz?', jeHmyz: 'Hmyz?',
        jeObojzivelnik: 'Obojživelník?', jePravek: 'Pravěký plaz?', jeMesto: 'Město?', jeStat: 'Stát?', jeHora: 'Hora?', jeOstrov: 'Ostrov?', jeJezero: 'Jezero?',
        jeChram: 'Náboženská stavba?', jeStadion: 'Stadion, aréna?', jeHrad: 'Hrad, zámek?', jeVez: 'Věž, mrakodrap?', jeMost: 'Most?', jePalac: 'Palác?',
        jeFilm: 'Film?', jeKniha: 'Kniha?', jeSerial: 'Seriál?', jeObraz: 'Obraz?', jeAnimak: 'Animovaný film?', jeSladkost: 'Sladkost, pečivo?', jeSyr: 'Sýr?',
        jeAlkohol: 'Alkohol?',
        // Otázky o jídle a pití od 28. 12. 2026 (hadej-co-jidlo.js)
        ...Co.FOOD_SHORT
    };
    const shortOf = (id) => SHORT[id] || Co.QUESTIONS[id].text;
    // Druh odpovědi podle věty: ano, ne, slovo (barva značky v zápisu)
    const toneOf = (answer) => (/^Ano[., ]/.test(answer) ? 'yes' : /^Ne[., ]/.test(answer) ? 'no' : 'word');
    const TONE_ICON = { yes: 'check', no: 'x', word: 'quote', miss: 'x' };
    // Popisek špatného tipu v zápisu stop podle vyhodnocení (hadej-co-tip.js closeness)
    const CLOSE_LABEL = { part: 'Tip, část názvu sedí', kin: 'Tip, blízko, jiný druh' };
    // Okruh, který hráč zná z odpovědí (Ano na Jsi stavba?), i když druh ještě ne (dřív hlavička dál tvrdila, že je tajný)
    const CIRCLE_TEXT = {
        clovek: 'osobnost', zvire: 'zvíře', misto: 'místo na mapě', stavba: 'stavba', dilo: 'film, kniha nebo obraz', jidlo: 'jídlo nebo pití', 'misto|stavba': 'místo nebo stavba'
    };
    // Co vyplynulo vyloučením (Co.newsOf): věta na svitku a vlastní papírek na nástěnce, ať hráč hned vidí, co už ví (hlášení 27. 12. 2026)
    const NEWS_TEXT = { ...CIRCLE_TEXT, misto: 'stát, město, hora, jezero nebo ostrov', dilo: 'film, seriál, kniha nebo obraz' };
    // Druhy, u kterých by samotný název jen zopakoval, co hráč už slyšel (Jsi stavba? Ano., Jsi film? Ano., Jsi plaz? Ano.)
    const NEWS_KIND = {
        budova: 'jiný druh stavby', film: 'film, ale ne animovaný', plaz: 'plaz, ale ne pravěký', hudebnik: 'osobnost z hudby, hlavně zpěv nebo hra na nástroj',
        dejiny: 'osobnost z dějin, ale ne vládce ani státník'
    };
    const newsText = ({ kind, circle }) => {
        const known = kind ? NEWS_KIND[kind] || Co.KINDS[kind].label.replace(/^zvíře, /, '') : NEWS_TEXT[circle];
        return known ? `Takže jsem ${known}.` : '';
    };
    // Zápis pro obrazovku: u kola po stupních (od 22. 12. 2026 a v archivu) se špatný tip vyhodnotí (částečný, blízký druh)
    const historyOf = (round, data) => {
        const list = Co.history(round, data);
        if (!Co.usesTiers(round)) return list;
        const news = Co.newsOf(round);
        return list.map((entry, index) => (news.has(index) ? { ...entry, news: newsText(news.get(index)) } : entry.type === 'g' && !entry.right ? { ...entry, close: Tip.closeness(data, round.item, entry) } : entry));
    };

    const RULES_OLD = [
        ['circle-help', 'Ptej se z nabídky. Každá otázka stojí bod, špatný tip taky.'],
        ['search', '„Co jsi zač?“ prozradí druh věci a odemkne otázky k němu.'],
        ['trophy', `Méně bodů vyhrává, při shodě rychlejší čas. Do ${Co.LIMITS_OLD.bonus} bodů XP navíc.`]
    ];
    // Ceny a hranice podle kola (Co.costsOf, Co.limitsOf): ve volné hře a v hádance dne od 23. 12. 2026 návodná 3 body a velká 6,
    // starší hádanky dne (i z archivu) 2 a 4 body
    // V úvodu jen tři krátké řádky (na 360×640 s dolní lištou se delší nevešly, 24. 12. 2026), všechno vysvětlí okno Jak se hraje
    const rulesTiers = (round) => {
        const cost = Co.costsOf(round);
        return [
            ['circle-help', `Každá otázka stojí ${cost[1]}, ${cost[2]} nebo ${Co.pointsText(cost[3])}.`],
            ['search', 'Druh věci prozradí otázka „Co jsi zač?“'],
            ['trophy', `Špatný tip stojí bod${Co.freeNear(round) ? ', skoro správný nic' : ''}. Do ${Co.limitsOf(round).bonus} bodů XP navíc.`]
        ];
    };
    // Nápověda pod nabídkou na začátku hry s cenami (zmizí po první otázce nebo tipu)
    const TIERS_HINT = 'Číslo u otázky říká, kolik bodů stojí.';
    // Okno s pravidly napoprvé (přání hráče 22. 12. 2026): hra se často otevírá rovnou z karty na záložce Dnes, takže pravidla
    // v úvodu hráč nevidí. Při prvním vstupu do kola s novými pravidly (usesTiers: hádanka dne, volná hra i archiv) vyskočí okno,
    // po zavření se zapíše do vlastního klíče (stav hry v Co.KEY čte parse, které neznámá pole zahodí) a samo se už neukáže.
    // Znovu ho otevře otazník v hlavičce hry. Čas hry při otevřeném okně stojí. Vyšší RULES_VERSION ukáže okno všem znovu
    // (2: dražší návodná a velká otázka od 22. 12. 2026 večer).
    const RULES_KEY = 'mudrlant.hadejCo.pravidla';
    const RULES_VERSION = 2;
    const RULES_TITLE = 'Jak se hraje';
    // Řádky okna: [ikona, text]. Pod řádkem s cenou jsou žetony jako na štítcích (RULES_PRICES, ceny z Co.costsOf podle kola).
    const rulesDialog = (round) => [
        ['globe', 'Mudrlant si myslí věc z celého světa: osobnost, zvíře, místo, stavbu, dílo, jídlo nebo chemický prvek.'],
        ['circle-help', 'Ptej se otázkami z nabídky dole. Číslo u otázky říká, kolik bodů stojí. Místo položené otázky se ukáže další.'],
        // Od 23. 12. 2026 (Co.usesV3) zjistí druh i levné otázky na druh (hadej-co-druhy.js)
        ['search', `Velká otázka „Co jsi zač?“ prozradí druh věci a odemkne další otázky.${Co.usesV3(round) ? ' Levnější je ptát se třeba „Jsi město?“' : ''}`],
        ['pen-line', `Tip napiš do pole dole, drobný překlep nevadí. Špatný tip stojí bod${Co.freeNear(round) ? ', skoro správný nic' : ''}.`],
        ['trophy', `Méně bodů je lepší, při shodě rozhodne čas. Do ${Co.pointsText(Co.limitsOf(round).bonus)} XP navíc.`]
    ];
    const RULES_PRICES = [[1, 'obecná'], [2, 'návodná'], [3, 'velká']];
    const rulesPricesText = (round) => {
        const cost = Co.costsOf(round);
        return `Obecná otázka stojí ${Co.pointsText(cost[1])}, návodná ${Co.pointsText(cost[2])}, velká ${Co.pointsText(cost[3])}.`;
    };
    // Záře žetonu vybrané otázky před překreslením (ms, jen bez omezeného pohybu)
    const ASK_GLOW_MS = 200;
    const GAME = {
        id: ID, title: 'Hádej, co jsem', lead: 'Mudrlant si myslí věc. Ptej se a uhodni ji.', art: Co.ART, hero: 'detektiv', heroClass: 'hadej-hero-co', headArt: 'sova-detektiv-hlava',
        loadingArt: 'spis', guessIcon: 'search', levels: Co.LEVELS, xp: Co.XP, unit: (n) => Co.pointsText(n),
        dailyNote: 'Věc z celého světa', levelNotes: { easy: 'slavné věci', medium: 'známé věci', hard: 'méně známé' },
        // Pravidla podle dne (ui.day): do 21. 12. 2026 otázka za bod, od 22. 12. 2026 nabídka po stupních s cenou
        rules: (ui) => (Co.usesTiers({ day: ui && ui.day }) ? rulesTiers({ mode: 'daily', day: ui.day }) : RULES_OLD)
    };

    // --- HTML ---
    const counterHtml = (round) => `<i data-lucide="search" class="h-4 w-4"></i><b data-hadej-points>${round.points}</b>`;
    const kindLine = (round) => {
        const known = round.revealed ? Co.KINDS[round.item.kind].label : Co.usesTiers(round) ? CIRCLE_TEXT[Co.circlesFor(round).join('|')] : '';
        return known ? `<span ${round.revealed ? 'data-hadej-kind' : 'data-hadej-circle'} class="hadej-kind font-bold text-gold-800 dark:text-gold-200">Jsem ${esc(known)}</span>` : 'okruh je tajný';
    };
    // Karta s poslední odpovědí (otázka, odpověď; po špatném tipu tip a Ne)
    const lastCardHtml = (round, list, { fresh = false } = {}) => {
        const last = list[list.length - 1];
        let body;
        let tone = 'start';
        if (!last) body = `<p class="text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Mudrlant si myslí něco z celého světa.${round.mode === 'practice' && round.level === 'hard' ? ' U\u00a0zvířat chce celé jméno.' : ''}</p><p class="text-[17px] font-black leading-tight text-slate-800 dark:text-slate-50">Ptej se, nebo rovnou tipni.</p>`;
        else if (last.type === 'g') {
            // Částečný tip (close 'part', medvěd u Medvěda ušatého): zlatá pečeť a Ano, ale buď přesnější. Blízký druh ('kin'): škrtnutý s komentářem.
            // Správný tip rodovým jménem (genus, hádanka dne od 23. 12. 2026): Tip: Volavka, Ano, je to Volavka rusohlavá!
            tone = last.right ? 'yes' : last.close === 'part' ? 'word' : 'miss';
            const genus = last.right && last.genus;
            const verdict = genus ? Tip.genusText(round.item) : last.right ? 'Ano, to jsem já!' : Tip.CLOSE_TEXT[last.close] || 'Ne, to nejsem.';
            const color = last.right ? 'text-emerald-800 dark:text-emerald-200' : last.close === 'part' ? 'text-gold-800 dark:text-gold-200' : 'text-rose-700 dark:text-rose-300';
            body = `<p class="text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Tip: ${esc(genus ? Tip.genusLabel(round.item) || last.name : last.name)}${last.free ? ' · bez bodu' : ''}</p><p data-hadej-verdict="${genus ? 'genus' : last.right ? 'right' : last.close || 'miss'}" class="text-[17px] font-black leading-tight ${color}">${esc(verdict)}</p>`;
        } else if (last.type === 'q') {
            tone = toneOf(last.answer);
            body = `<p class="text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(last.question)}</p><p class="wrap-anywhere text-[17px] font-black leading-tight text-slate-800 dark:text-slate-50">${esc(last.answer)}</p>${last.news ? `<p data-hadej-news class="hadej-news">${esc(last.news)}</p>` : ''}`;
        } else body = '<p class="text-[17px] font-black leading-tight text-slate-800 dark:text-slate-50">Spis je uzavřený.</p>';
        return `<div data-hadej-last aria-live="polite" class="hadej-note hadej-tone-${tone}${fresh ? ' hadej-flip' : ''} relative flex shrink-0 items-center gap-2.5 overflow-hidden rounded-2xl px-3 py-2">
            <img src="${U.ICONS}lupa.webp" alt="" class="hadej-lupa${fresh ? ' hadej-sweep' : ''} h-11 w-auto shrink-0" draggable="false">
            <div class="min-w-0 flex-1">${body}</div>
        </div>`;
    };
    // Zápis stop: nejnovější nahoře, poslední položka s animací příchodu. Správný tip rodovým jménem (genus): Tip: Volavka
    // a Ano, je to Volavka rusohlavá! (rodové jméno z názvu, entry.name je celý název hledané věci)
    const clueHtml = (entry, fresh) => {
        if (entry.type === 'g') {
            const tone = entry.right ? 'yes' : entry.close === 'part' ? 'word' : 'miss';
            const genus = entry.right && entry.genus ? Tip.genusLabel({ n: entry.name, group: 'zvire' }) : '';
            const label = genus ? `Tip: ${genus}` : entry.right ? 'Tip' : `${CLOSE_LABEL[entry.close] || 'Tip'}${entry.free ? ', bez bodu' : ''}`;
            const text = genus ? Tip.genusText({ n: entry.name }) : entry.name;
            return `<li class="hadej-clue hadej-tone-${tone}${fresh ? ' hadej-clue-in' : ''}"${genus ? ' data-hadej-genus' : ''}><i data-lucide="${entry.right ? 'check' : entry.close === 'part' ? 'search' : 'x'}" class="hadej-clue-icon"></i><span class="min-w-0 flex-1"><small>${esc(label)}</small><b>${esc(text)}</b></span></li>`;
        }
        if (entry.type === 'q') {
            const tone = toneOf(entry.answer);
            const clue = `<li class="hadej-clue hadej-tone-${tone}${fresh ? ' hadej-clue-in' : ''}"><i data-lucide="${TONE_ICON[tone]}" class="hadej-clue-icon"></i><span class="min-w-0 flex-1"><small>${esc(entry.question)}</small><b>${esc(entry.answer)}</b></span></li>`;
            // Zápis se obrací (nejnovější nahoře), proto je závěr v HTML před odpovědí, ze které vyplynul
            return entry.news ? `<li data-hadej-news class="hadej-clue hadej-tone-yes${fresh ? ' hadej-clue-in' : ''}"><i data-lucide="lightbulb" class="hadej-clue-icon"></i><span class="min-w-0 flex-1"><small>Z odpovědí je jasné</small><b>${esc(entry.news)}</b></span></li>${clue}` : clue;
        }
        return '';
    };
    const cluesHtml = (list, { fresh = false, label = 'Stopy' } = {}) => {
        const shown = list.filter(entry => entry.type !== 'x');
        if (!shown.length) return `<div data-hadej-clues class="hadej-clues hadej-clues-empty flex min-h-0 flex-1 items-center justify-center rounded-2xl px-4 text-center text-[12.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400"><p>Odpovědi se tu budou skládat jako stopy v detektivním spisu.</p></div>`;
        return `<ol data-hadej-clues aria-label="${esc(label)}" class="hadej-clues flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto rounded-2xl p-1.5">${shown.map((entry, index) => clueHtml(entry, fresh && index === shown.length - 1)).reverse().join('')}</ol>`;
    };
    // Nabídka otázek: Co jsi zač? zlatě, po odhalení nejdřív otázky k druhu (nově odemčené s příchodem po krocích). Otázky, jejichž
    // odpověď už plyne z dosavadních odpovědí, se nenabízí (hadej-co.js offerFor, data = připravená data hry kvůli tabulkám stát → kontinent)
    // Od 22. 12. 2026: pět míst po stupních (Co.offerFor), cena na žetonu (bronz, stříbro, zlato) a slovy v popisku; nově přišlé štítky (nejsou v prev,
    // nabídce před poslední otázkou) s příchodem
    const priceText = (cost) => `Stojí ${Co.pointsText(cost)}.`;
    const offerHtml = (round, { data = null, prev = null } = {}) => {
        const offer = Co.offerFor(round, data);
        let step = 0;
        const chip = (q) => {
            const fresh = prev && !prev.includes(q.id) ? ` hadej-chip-in hadej-d${Math.min(9, step++)}` : '';
            const zaco = q.id === 'zaco';
            const label = zaco ? `Co jsi zač? Velká otázka, prozradí druh věci. ${priceText(q.cost)}` : `${q.text} ${priceText(q.cost)}`;
            return `<button type="button" data-action="hadej-co-ask" data-q="${q.id}" data-cena="${q.cost}" aria-label="${esc(label)}" title="${esc(q.text)}" class="hadej-chip hadej-chip-t${q.tier}${fresh}">${zaco ? '<i data-lucide="search" class="h-3.5 w-3.5 shrink-0"></i>' : ''}<span class="hadej-chip-text">${esc(shortOf(q.id))}</span><span class="hadej-cena" aria-hidden="true">${q.cost}</span></button>`;
        };
        return `<div data-hadej-questions data-hadej-offer role="group" aria-label="Otázky pro Mudrlanta: obecné za ${esc(Co.pointsText(Co.costsOf(round)[1]))}, návodná za ${esc(Co.pointsText(Co.costsOf(round)[2]))}, velká za ${esc(Co.pointsText(Co.costsOf(round)[3]))}" class="hadej-questions hadej-offer flex shrink-0 flex-wrap gap-1.5">
            ${offer.map(chip).join('')}
            ${!offer.length ? '<p class="text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">Otázky došly. Teď už jen tipnout.</p>' : ''}
        </div>`;
    };
    const questionsHtml = (round, { unlocked = false, data = null, prev = null } = {}) => {
        if (Co.usesTiers(round)) return offerHtml(round, { data, prev });
        const open = Co.offerFor(round, data);
        const ordered = [...open.filter(q => q.kind), ...open.filter(q => !q.kind && q.id !== 'zaco')];
        const zaco = open.find(q => q.id === 'zaco');
        let step = 0;
        const chip = (q) => {
            const delay = unlocked && q.kind ? ` hadej-chip-in hadej-d${Math.min(9, step++)}` : '';
            return `<button type="button" data-action="hadej-co-ask" data-q="${q.id}" aria-label="${esc(q.text)}" title="${esc(q.text)}" class="hadej-chip${q.kind ? ' hadej-chip-kind' : ''}${delay}">${esc(shortOf(q.id))}</button>`;
        };
        return `<div data-hadej-questions role="group" aria-label="Otázky pro Mudrlanta" class="hadej-questions flex shrink-0 flex-wrap gap-1.5 overflow-y-auto">
            ${zaco ? `<button type="button" data-action="hadej-co-ask" data-q="zaco" aria-label="Co jsi zač? Prozradí druh věci a odemkne otázky k němu" class="hadej-chip hadej-chip-zaco"><i data-lucide="search" class="h-3.5 w-3.5"></i> Co jsi zač?</button>` : ''}
            ${ordered.map(chip).join('')}
            ${!ordered.length && !zaco ? '<p class="text-[12.5px] font-semibold text-slate-500 dark:text-slate-400">Otázky došly. Teď už jen tipnout.</p>' : ''}
        </div>`;
    };
    // Okno s pravidly (tělo pro showDialog z app.js): řádky s ikonou v bílé kartě jako v okně Zlaté otázky, pod řádkem s cenou žetony
    // jako na štítcích nabídky (pro čtečku obrazovky věta rulesPricesText), tlačítko Rozumím zavře okno (data-close jako jinde)
    // ui.round: kolo, pro které se pravidla ukazují (ceny a hranice), bez kola nová pravidla volné hry
    const rulesHtml = (ui) => {
        const round = ui.round || { mode: 'practice', day: Co.COST_V2_FROM };
        const cost = Co.costsOf(round);
        const prices = `<span class="sr-only">${esc(rulesPricesText(round))}</span><span class="hadej-pravidla-ceny" aria-hidden="true">${RULES_PRICES.map(([tier, label]) => `<span class="hadej-pravidla-cena"><span class="hadej-cena hadej-cena-t${tier}">${cost[tier]}</span>${esc(label)}</span>`).join('')}</span>`;
        return `<div data-hadej-pravidla class="flex flex-col gap-3 short:gap-2">
            <ul class="flex flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70 short:gap-1.5 short:py-2.5 dark:bg-slate-800 dark:ring-slate-700/70">
                ${rulesDialog(round).map(([icon, text], index) => `<li class="flex items-start gap-2.5 text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200"><i data-lucide="${icon}" class="mt-px h-[1.125rem] w-[1.125rem] shrink-0 ${ui.style.text}"></i><span class="min-w-0">${esc(text)}${index === 1 ? prices : ''}</span></li>`).join('')}
            </ul>
            <button type="button" data-close data-autofocus class="btn-3d flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}"><i data-lucide="check" class="h-5 w-5"></i> Rozumím</button>
        </div>`;
    };
    const playHtml = (round, list, ui) => `
        <div data-hadej="play" data-hadej-game="${ID}" class="fade-in flex h-full min-h-full w-full flex-col gap-2 bg-slate-50 p-3 short:gap-1.5 short:py-2 dark:bg-slate-900">
            ${U.headHtml(GAME, round, { counter: counterHtml(round), counterLabel: `Body: ${Co.pointsText(round.points)}`, giveUp: true, confirm: ui.confirm, extra: kindLine(round), help: Boolean(ui.help) && Co.usesTiers(round) })}
            ${lastCardHtml(round, list, { fresh: ui.fresh })}
            ${cluesHtml(list, { fresh: ui.fresh })}
            ${questionsHtml(round, { unlocked: ui.unlocked, data: ui.data, prev: ui.prevOffer || null })}
            <p data-hadej-msg aria-live="polite" class="min-h-[1rem] shrink-0 text-center text-[12px] font-semibold leading-tight text-slate-600 dark:text-slate-300">${esc(ui.msg || (Co.usesTiers(round) && !round.log.length ? TIERS_HINT : ''))}</p>
            ${U.guessBarHtml(GAME, ui, { placeholder: 'Tipni si, co jsem', label: 'Tvůj tip: co si Mudrlant myslí', suggest: !Co.usesTiers(round) })}
        </div>`;

    // Výsledek: uzavřený spis s razítkem. Má-li věc fotku (Wikimedia Commons), je nahoře na spisu připíchnutá připínáčkem,
    // lehce natočená. Bez fotky (nebo když se nenačte, hadej-ui.js wirePhotos) zůstane jen text bez prázdného místa.
    const pinnedHtml = (round, ui) => {
        const photo = U.photoHtml(round.item, ui.core, { cls: 'hadej-photo', width: 330, alt: round.item.n });
        return photo ? `<div data-hadej-photo-box class="hadej-pinned relative shrink-0${ui.celebrate ? ' hadej-pinned-in' : ''}">
                ${photo}
                <span class="hadej-pin" aria-hidden="true"></span>
            </div>` : '';
    };
    const caseHtml = (round, ui) => {
        const won = round.won;
        const pinned = pinnedHtml(round, ui);
        return `<div data-hadej-case class="hadej-case${pinned ? ' hadej-case-photo' : ''} relative flex shrink-0 items-center gap-3 rounded-2xl p-2.5 pr-3">
            <div class="hadej-case-text relative min-w-0 flex-1">
                <p class="text-[11px] font-black uppercase tracking-wider text-gold-800">Spis uzavřen</p>
                <h3 data-hadej-answer class="hadej-answer text-xl font-black leading-tight text-slate-900">${esc(round.item.n)}</h3>
                <p class="text-[12.5px] font-bold leading-tight text-gold-900">${esc(Co.KINDS[round.item.kind].label)}</p>
                <span class="hadej-stamp ${won ? 'hadej-stamp-ok' : 'hadej-stamp-no'}${ui.celebrate ? ' hadej-stamp-in' : ''}" aria-hidden="true">${won ? 'Vyřešeno' : 'Nevyřešeno'}</span>
            </div>
            ${pinned}
            <div class="vahy-sparks hadej-sparks" data-hadej-sparks></div>
        </div>`;
    };
    const timeText = (ms) => { const s = Math.max(1, Math.round(ms / 1000)); return s >= 60 ? `${Math.floor(s / 60)}\u00a0min ${s % 60}\u00a0s` : `${s}\u00a0s`; };
    const verdictHtml = (round, ui) => {
        const good = Co.isBonus(round);
        const art = !round.won ? 'sova-premysleni' : Co.isMaster(round) ? 'sova-vitez' : 'sova-radost';
        const streak = round.mode === 'daily' && !round.archive && ui.streak > 1 ? ` · série ${ui.streak} dní` : '';
        const facts = round.won ? `Otázky: ${round.questions} · špatné tipy: ${round.wrong} · ${timeText(round.ms)}` : `Otázky: ${round.questions} · tipy: ${round.wrong}`;
        return `<div data-verdict tabindex="-1" class="sort-pop flex shrink-0 items-center gap-2.5 rounded-2xl border px-3 py-1.5 outline-none ${good ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/30' : 'border-gold-200 bg-gold-50 dark:border-gold-800 dark:bg-gold-900/30'}">
            ${ui.uiArt(art, 'h-11 w-11 -my-1')}
            <div class="min-w-0 flex-1">
                <p class="font-black leading-tight ${good ? 'text-emerald-800 dark:text-emerald-200' : 'text-gold-900 dark:text-gold-100'}">${esc(Co.resultTitle(round))}${round.won ? ` <span class="text-[13px]">· ${esc(Co.pointsText(round.points))}${esc(streak)}</span>` : ''}</p>
                <p class="text-[12px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(facts)}</p>
                ${ui.xpHtml || ''}
            </div>
        </div>`;
    };
    const doneHtml = (round, list, ui) => `
        <div data-hadej="done" data-hadej-game="${ID}" class="fade-in flex h-full min-h-full w-full flex-col gap-2 bg-slate-50 p-3 short:gap-1.5 short:py-2 dark:bg-slate-900">
            ${U.headHtml(GAME, round, { counter: counterHtml(round), counterLabel: `Body: ${Co.pointsText(round.points)}` })}
            ${caseHtml(round, ui)}
            ${verdictHtml(round, ui)}
            ${round.mode === 'daily' && ui.rankHtml ? ui.rankHtml : ''}
            <div data-hadej-okna class="hadej-okna flex shrink-0 gap-2">${list.length ? `<button type="button" data-action="${ID}-zapis" class="hadej-mapa-btn btn-3d-light"><i data-lucide="search" class="h-4 w-4 shrink-0"></i> Zápis hádanky</button>` : ''}${U.wikiHtml(round.item)}</div>
            <div class="mt-auto flex shrink-0 gap-2">
                ${round.archive ? `<button type="button" data-action="archiv-back" data-archiv-day="${esc(round.day)}" class="btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-4 text-base font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="calendar-range" class="h-5 w-5"></i> Archiv</button>`
                    : `<button type="button" data-action="${ID}-intro" class="btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-4 text-base font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="search" class="h-5 w-5"></i> Výběr</button>`}
                <button type="button" data-action="${ID}-start" class="btn-3d flex min-h-[3rem] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}"><i data-lucide="shuffle" class="h-5 w-5"></i> ${round.mode === 'daily' ? 'Hrát volně' : 'Další hádanka'}</button>
            </div>
        </div>`;

    // --- Ovladač (prohlížeč) ---
    // deps: appContent, setScreen, getScreen, renderHome, renderIcons, updateControlsUI, closePlaceInfo, uiArt, readJson, writeJson,
    // getDayKey, xpLine, isLoading, awardXp(xp) → xp, style, card, cardTitle, sound, rank (minigame-rank.js), archive (dnes-archiv),
    // loadData(url) → Promise s JSON, core (MudrlantCore: commonsPhotoUrl, commonsFileUrl), reducedMotion, showDialog(title, body, opts)
    // (okno aplikace pro pravidla napoprvé; bez něj se okno neukáže a otazník v hlavičce chybí)
    const createController = (deps) => {
        let view = null; // 'intro' | 'loading' | 'play' | 'done' | 'error'
        let round = null;
        let data = null;
        let token = 0;
        let fromHome = false;
        let startedAt = 0;
        let msg = '';
        let msgTimer = 0;
        let confirm = false;
        let confirmTimer = 0;
        let xpHtml = '';
        let celebrate = false;
        let guessUi = null;
        let askTimer = 0; // překreslení po záři žetonu vybrané otázky (ask)
        let rulesOpen = false; // okno s pravidly je otevřené (čas hry stojí)
        let rulesWatch = null; // hlídá zavření okna s pravidly (křížek, Rozumím, klepnutí vedle, Escape, Zpět v telefonu)
        const calm = () => U.calmOf(deps);
        const load = () => Co.parse(deps.readJson(Co.KEY));
        const save = (state) => deps.writeJson(Co.KEY, state);
        const today = () => deps.getDayKey();
        const loadData = U.dataLoader(() => deps.loadData(Co.DATA_URL), Co.prepare);
        const sound = (name) => { if (deps.sound) deps.sound.play(name); };
        const q = (sel) => deps.appContent.querySelector(sel);
        const rankHtml = () => (deps.rank && round && round.mode === 'daily' && view === 'done' ? deps.rank.strip(ID, round.day, { archive: Boolean(round.archive) }) : '');
        const ui = (extra = {}) => {
            const state = load();
            return {
                uiArt: deps.uiArt, style: deps.style, card: deps.card, cardTitle: deps.cardTitle, day: today(), core: deps.core,
                streak: Co.dailyStreak(state, today()), xpLeft: Co.xpLeftToday(state, today()), archive: Boolean(deps.archive && deps.archive.has(ID)),
                rankHtml: rankHtml(), msg, confirm, xpHtml, celebrate, data, help: Boolean(deps.showDialog), ...extra
            };
        };
        const history = () => (round && data ? historyOf(round, data) : []);

        // Čas hry: běží jen na obrazovce hry při viditelné stránce a bez otevřeného okna s pravidly
        const keep = () => { if (round && !round.done && !round.archive) save(Co.savePlay(load(), round)); };
        // Kolo může být v tu chvíli už hotové (finishNow po správném tipu): poslední úsek se připočítá taky, jinak by hra dohraná
        // na jeden zátah měla v pořadí 0 s (hlášení hráče 23. 12. 2026). keep() hotové kolo neukládá, uloží ho finishNow.
        const pauseClock = () => { if (startedAt && round) { round = Co.setTime(round, round.ms + (Date.now() - startedAt)); keep(); } startedAt = 0; };
        const runClock = () => { if (!startedAt && round && !round.done && view === 'play' && !rulesOpen) startedAt = Date.now(); };
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) pauseClock(); else runClock(); });

        const paint = (html, { focus = null, top = true, keepScroll = false } = {}) => {
            deps.setScreen(ID);
            if (deps.closePlaceInfo) deps.closePlaceInfo();
            const kept = view === 'play' && U.swapPlay(deps.appContent, html, { keepScroll });
            if (!kept) deps.appContent.innerHTML = html;
            deps.renderIcons(deps.appContent);
            if (top) deps.appContent.scrollTo(0, 0);
            deps.updateControlsUI();
            const wrap = deps.appContent.firstElementChild;
            if (!wrap) return;
            if (!kept) guessUi = null;
            if (view === 'play') {
                // Nabídka po stupních se neposouvá, vyblednutí spodku je jen pro starší delší seznam otázek
                U.watchMore(wrap.querySelector('[data-hadej-questions]:not([data-hadej-offer])'));
                // Od 22. 12. 2026 (a v archivu) bez našeptávače: hra tip pozná sama (hadej-co-tip.js), hodně blízko nic nestojí
                if (!kept) guessUi = round && Co.usesTiers(round) ? U.attachTyped(wrap.querySelector('[data-hadej-form]'), {
                    read: (text) => {
                        if (!round || !data) return { reject: Tip.MESSAGES.empty };
                        const tip = Tip.read(data, round, text);
                        // Hodně blízko (zkomolené jméno): lupa na kartě zakývá, jako by Mudrlant váhal
                        if (tip.reject === 'near' || tip.reject === 'cele') hmm();
                        return tip.reject ? { reject: Tip.MESSAGES[tip.reject] } : tip;
                    },
                    // Tip rodovým jménem v hádance dne od 23. 12. 2026 (tip.genus): uhodnutí se značkou pro kartu tipu
                    onGuess: (qid, tip) => guessNow(qid, '', Boolean(tip && tip.genus)),
                    onText: (text) => guessNow('', text),
                    onReject: (text) => note(text),
                    calm
                }) : U.attachGuess(wrap.querySelector('[data-hadej-form]'), {
                    getIndex: () => (data ? data.index : []),
                    skip: () => new Set(round ? round.log.filter(entry => entry[0] === 'g').map(entry => entry[1]) : []),
                    said: () => H.textKeys(round ? round.log : []),
                    onGuess: (qid) => guessNow(qid),
                    onText: (text) => guessNow('', text),
                    onReject: (text) => note(text),
                    calm
                });
            }
            if (view === 'done') {
                U.wirePhotos(wrap);
                U.fitAnswer(wrap);
                const verdict = wrap.querySelector('[data-verdict]');
                if (verdict) verdict.focus({ preventScroll: true });
                if (round && round.mode === 'daily' && deps.rank) deps.rank.sync(ID, round.day, { value: Co.rankValue(round), variant: Co.rankVariant(round) }, { archive: Boolean(round.archive) });
            }
            if (focus) { const el = wrap.querySelector(focus); if (el) el.focus({ preventScroll: true }); }
        };
        const render = (options = {}, extra = {}) => {
            if (view !== 'play') pauseClock();
            if (view === 'intro') paint(U.introHtml(GAME, load(), ui()), options);
            else if (view === 'loading') paint(U.loadingHtml(GAME, ui(), 'Zakládám spis'), options);
            else if (view === 'error') paint(U.errorHtml(GAME, ui()), options);
            else if (view === 'done' && round) paint(doneHtml(round, history(), ui(extra)), options);
            else if (round) { paint(playHtml(round, history(), ui(extra)), { top: false, ...options }); runClock(); }
        };
        // Skoro správný tip: lupa na kartě poslední odpovědi zakývá (CSS hadej-lupa-hmm, jen při no-preference)
        const hmm = () => {
            const lupa = q('[data-hadej-last] .hadej-lupa');
            if (!lupa || calm()) return;
            lupa.classList.remove('hadej-sweep', 'hadej-lupa-hmm');
            void lupa.offsetWidth;
            lupa.classList.add('hadej-lupa-hmm');
        };
        const note = (text) => {
            msg = text;
            const el = q('[data-hadej-msg]');
            if (el) el.textContent = text;
            if (msgTimer) clearTimeout(msgTimer);
            msgTimer = text ? setTimeout(() => { msg = ''; const again = q('[data-hadej-msg]'); if (again) again.textContent = ''; }, 2800) : 0;
        };

        // Okno s pravidly: napoprvé při vstupu do kola s novými pravidly, pak otazníkem v hlavičce. Čas hry stojí, dokud je okno
        // otevřené. Zavření kterýmkoli způsobem (Rozumím, křížek, klepnutí vedle, Escape, Zpět v telefonu, jiné okno místo něj)
        // pozná MutationObserver: okno zmizí z dokumentu, nebo v něm už pravidla nejsou. Pak se zapíše, že je hráč viděl, a čas běží dál.
        const rulesSeen = () => Number(deps.readJson(RULES_KEY)) >= RULES_VERSION;
        const markRulesSeen = () => { if (!rulesSeen()) deps.writeJson(RULES_KEY, RULES_VERSION); };
        const rulesShown = () => Boolean(document.querySelector('#dialog-overlay [data-hadej-pravidla]'));
        const rulesClosed = () => {
            if (rulesWatch) { rulesWatch.disconnect(); rulesWatch = null; }
            if (!rulesOpen) return;
            rulesOpen = false;
            markRulesSeen();
            runClock();
        };
        const showRules = () => {
            if (!deps.showDialog || typeof document === 'undefined' || view !== 'play' || !round || round.done || rulesOpen) return;
            pauseClock();
            rulesOpen = true;
            const overlay = deps.showDialog(RULES_TITLE, rulesHtml({ style: deps.style, round }));
            if (!overlay || !rulesShown() || typeof MutationObserver !== 'function') { rulesClosed(); return; }
            rulesWatch = new MutationObserver(() => { if (!rulesShown()) rulesClosed(); });
            rulesWatch.observe(document.body, { childList: true });
            rulesWatch.observe(overlay, { childList: true });
        };

        const open = () => { pauseClock(); fromHome = false; view = 'intro'; round = null; render(); };
        const leave = () => { pauseClock(); token++; fromHome = false; view = null; round = null; confirm = false; deps.renderHome(); };
        const back = () => {
            if (round && round.archive && view !== 'intro') { const day = round.day; leave(); if (deps.archive) deps.archive.back(day); return; }
            if (view === 'intro' || view === null || fromHome) leave(); else open();
        };
        const begin = (made) => {
            round = made;
            msg = '';
            confirm = false;
            xpHtml = '';
            celebrate = false;
            view = round.done ? 'done' : 'play';
            render();
            if (view === 'play' && !round.log.length) sound('hadej-karta');
            // Nová pravidla poprvé: okno s pravidly (i když hra přišla rovnou z karty na Dnes nebo z archivu, bez úvodu)
            if (view === 'play' && Co.usesTiers(round) && !rulesSeen()) showRules();
            // Tvary jmen pro psaný tip (hadej-co-tip.js) se spočítají předem, když prohlížeč nic nedělá (první tip pak nečeká)
            if (view === 'play' && Co.usesTiers(round) && data) {
                const ready = data;
                const idle = typeof requestIdleCallback === 'function' ? (fn) => requestIdleCallback(fn, { timeout: 2000 }) : (fn) => setTimeout(fn, 400);
                idle(() => Tip.indexOf(ready));
            }
        };
        // archiveDay = minulý den z archivu: stejná věc jako ten den, vždy od začátku a podle nových pravidel, nic se neukládá
        const startDaily = async (archiveDay = '') => {
            const day = archiveDay || today();
            const mine = ++token;
            view = 'loading';
            render();
            try {
                data = await loadData();
                if (mine !== token) return;
                const made = archiveDay ? Co.archiveRound(data, day) : Co.dailyRound(data, day);
                if (!made) throw new Error('Hádanku dne nejde sestavit');
                if (archiveDay) { begin(made); return; }
                const state = load();
                const done = Co.dailyDone(state, day);
                const shown = done ? Co.doneRound(done, data, day) : null;
                if (done && shown) begin(shown);
                else begin(Co.resumeRound(state, data, day) || made);
            } catch (error) {
                if (mine !== token) return;
                view = 'error';
                render();
            }
        };
        const startPractice = async (resume = false) => {
            fromHome = false;
            const mine = ++token;
            view = 'loading';
            render();
            try {
                data = await loadData();
                if (mine !== token) return;
                const state = load();
                const made = (resume && state.play && state.play.mode === 'practice' ? Co.resumeRound(state, data, today()) : null)
                    || Co.practiceRound(data, state.last.level, H.practiceSeed(), state.recent, today());
                if (!made) throw new Error('Hádanku nejde sestavit');
                begin(made);
                keep();
            } catch (error) {
                if (mine !== token) return;
                view = 'error';
                render();
            }
        };

        // Konec hry: zápis, XP (archiv jen do archivu), výsledek s razítkem
        const finishNow = () => {
            pauseClock();
            const archived = round.archive;
            const outcome = archived ? null : Co.finish(deps.readJson(Co.KEY), round, today());
            if (outcome) save(outcome.state);
            const bonus = Co.isBonus(round);
            const xp = archived
                ? (deps.archive ? deps.archive.finish(ID, round.day, { base: round.won ? Co.XP.daily + (bonus ? Co.XP.bonus : 0) : Co.XP.giveUp, note: round.won ? `${Co.resultTitle(round)} · ${Co.pointsText(round.points)}` : 'Nevyřešeno', ok: round.won }) : { total: 0, parts: [], note: '' })
                : outcome.xp.total || outcome.xp.note ? deps.awardXp(outcome.xp, round.mode === 'daily' ? round.day : '') : outcome.xp;
            xpHtml = U.xpHtmlOf(deps, xp);
            celebrate = !calm();
            view = 'done';
            render();
            sound(round.won ? 'hadej-uhodnuto' : 'wrong');
            if (bonus) U.sparks(q('[data-hadej-sparks]'), calm());
            celebrate = false;
        };
        const ask = (id) => {
            if (!round || round.done || view !== 'play' || !Co.canAsk(round, id)) return;
            // Od 22. 12. 2026 jen otázka z nabídky (pět míst po stupních)
            const tiers = Co.usesTiers(round);
            const before = tiers ? Co.offerFor(round, data).map(entry => entry.id) : null;
            if (tiers && !before.includes(id)) return;
            const wasRevealed = round.revealed;
            round = Co.ask(round, id);
            keep();
            confirm = false;
            msg = '';
            const asked = round;
            const show = () => {
                askTimer = 0;
                if (round !== asked || view !== 'play') return;
                // Druh odhalený Co jsi zač? nebo od 23. 12. 2026 otázkami na druh: otázky druhu přijedou jedna po druhé
                render({ focus: null }, { fresh: !calm(), unlocked: round.revealed && !wasRevealed && !calm(), prevOffer: calm() ? null : before });
                // Zvuk s kartičkou odpovědi: ano, ne, jiná odpověď (Jsem kapalina.) jako nová nápověda
                const reply = String((history().pop() || {}).answer || '');
                sound(/^Ano[., ]/.test(reply) ? 'hadej-ano' : /^Ne[., ]/.test(reply) ? 'hadej-ne' : 'hadej-karta');
                const counter = q('[data-hadej-counter]');
                if (counter && !calm()) { counter.classList.remove('hadej-bump'); void counter.offsetWidth; counter.classList.add('hadej-bump'); }
            };
            // Otázka s cenou: žeton vybraného štítku nejdřív zazáří (hadej-cena-glow) a nová stopa přijde asi o 200 ms později;
            // stav hry je uložený hned, při omezeném pohybu se překreslí bez čekání
            const coin = tiers && !calm() ? q(`[data-hadej-offer] [data-q="${id}"] .hadej-cena`) : null;
            if (askTimer) clearTimeout(askTimer);
            if (!coin) { show(); return; }
            coin.classList.add('hadej-cena-glow');
            askTimer = setTimeout(show, ASK_GLOW_MS);
        };
        // Tip: qid = věc z dat hry, text = napsaný tip mimo data hry (špatný tip jako každý jiný), genus = správný tip rodovým jménem
        const guessNow = (qid, text = '', genus = false) => {
            if (!round || round.done || view !== 'play') return;
            const before = round.points;
            // Ano, ale buď přesnější: skoro správný tip bod nestojí (Co.freeNear)
            const other = qid && data ? data.byQ.get(qid) : null;
            const near = qid !== round.item.q && Co.freeNear(round) && Tip.closeness(data, round.item, { q: qid || '', name: text || (other && other.n) || '', right: false }) === 'part';
            round = near ? Co.guessNear(round, qid, text) : text ? Co.guessText(round, text) : Co.guess(round, qid, genus);
            if (round.done) { finishNow(); return; }
            keep();
            confirm = false;
            msg = '';
            render({}, { fresh: !calm() });
            // Částečný tip (Ano, ale buď přesnější) dostane razítko a karta se neotřese
            const last = history().pop();
            const part = Boolean(last && last.close === 'part');
            sound(part ? 'stamp' : 'wrong');
            if (round.points > before && !part && !calm()) {
                const card = q('[data-hadej-last]');
                if (card) card.classList.add('hadej-shake');
            }
        };
        const giveUpNow = () => {
            if (!round || round.done || view !== 'play') return;
            if (!confirm) {
                confirm = true;
                render({ focus: `[data-action="${ID}-giveup"]`, keepScroll: true });
                if (confirmTimer) clearTimeout(confirmTimer);
                confirmTimer = setTimeout(() => { if (confirm && view === 'play') { confirm = false; render({ keepScroll: true }); } }, 3500);
                return;
            }
            confirm = false;
            round = Co.giveUp(round);
            finishNow();
        };

        const actions = {
            [`${ID}-open`]: () => { if (!deps.isLoading || !deps.isLoading()) open(); },
            [`${ID}-intro`]: () => open(),
            [`${ID}-daily`]: () => startDaily(),
            // Řádek na záložce Dnes: rovnou hádanka dne (nebo výsledek), Zpět vede zpátky na Dnes
            [`${ID}-today`]: () => { if (deps.isLoading && deps.isLoading()) return; fromHome = true; startDaily(); },
            [`${ID}-start`]: () => startPractice(false),
            [`${ID}-resume`]: () => startPractice(true),
            [`${ID}-level`]: (button) => {
                if (!Co.LEVELS[button.dataset.level]) return;
                const state = load();
                save({ ...state, last: { ...state.last, level: button.dataset.level } });
                render({ focus: `[data-level="${button.dataset.level}"]`, top: false });
            },
            [`${ID}-ask`]: (button) => ask(button.dataset.q),
            [`${ID}-giveup`]: () => giveUpNow(),
            // Otázky a odpovědi celé hádanky v okně (dřív proužek seznamu, který se na výsledku posouval sám)
            [`${ID}-zapis`]: () => {
                if (view === 'done' && round && deps.showDialog) deps.showDialog('Zápis hádanky', `<div class="hadej-okno flex flex-col" data-hadej-game="${ID}">${cluesHtml(history(), { label: 'Zápis hádanky' })}</div>`);
            },
            // Otazník v hlavičce hry: pravidla znovu
            [`${ID}-pravidla`]: () => showRules()
        };
        return {
            actions, open, leave, back,
            today: () => ({ ...Co.homeView(load(), today()), action: `${ID}-today` }),
            startArchive: (day) => { if (deps.isLoading && deps.isLoading()) return; pauseClock(); fromHome = false; startDaily(day); },
            isPlaying: () => deps.getScreen() === ID && (view === 'play' || view === 'loading'),
            place: () => ({ icon: 'search', art: Co.ART, text: round && view !== 'intro' && round.archive && deps.archive ? deps.archive.label(round.day) : 'Hádej, co jsem' }),
            games: () => load().games,
            // Jen pro testy
            debug: () => ({ view, round, data, guess: guessUi ? guessUi.debug() : null, rulesOpen, clock: Boolean(startedAt) })
        };
    };

    return { GAME, RULES_OLD, rulesTiers, TIERS_HINT, RULES_KEY, RULES_VERSION, RULES_TITLE, rulesDialog, rulesPricesText, rulesHtml, SHORT, shortOf, toneOf, CLOSE_LABEL, historyOf, lastCardHtml, cluesHtml, offerHtml, questionsHtml, playHtml, caseHtml, verdictHtml, doneHtml, createController };
});

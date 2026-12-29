// Dobývání: hry o mapu pro 2–8 hráčů (lobby, Rychlá hra, vlastní hry s nastavením). Čistá logika bez DOMu a sítě: pravidla (zrcadlo
// serveru, supabase/schema.sql blok „21: Dobývání“), barvy a znaky hráčů, mapa (sousedé, regiony, zobrazení bodů), otázky o území
// z dat témat (otázky Mudrlanta o stavbách, osobnostech, dílech, místech a událostech území: popis se zakrytým názvem, fakta, obrázek,
// letopočet; k tomu krátké otázky z conquest-otazky.js, bod na mapě, odhad čísla, vlajka, hlavní město, soused a přes 40 vztahových rodin),
// kronika tažení, přehrání a odměny.
// Vykreslení jako HTML a SVG (mapa na pergamenu, šrafy hráčů, vlaječky se znaky, opevnění, poklady, ozdoby). Ovládání v prohlížeči
// (přiblížení, animace, okna) je v conquest-ui.js. Mapy: data/dobyvani-<mapa>.json (scripts/build-dobyvani.js). Testy: tests/conquest.test.js.
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    // Tvary názvů států („ve Francii“, „z Francie“) a národnosti v popisech má chain.js; v prohlížeči se načítá až za tímto
    // skriptem, proto se vezme až při první otázce (bez něj otázky o osobnostech a dílech nejsou a státy mají „ve státě X“)
    const chain = () => (isNode ? require('./chain.js') : root.MudrlantChain || null);
    const api = factory(isNode ? require('./quiz-core.js') : root.MudrlantCore, chain, isNode ? require('./conquest-odmena.js') : root.MudrlantConquestOdmena,
        isNode ? require('./conquest-otazky.js') : root.MudrlantConquestOtazky);
    if (isNode) module.exports = api;
    else root.MudrlantConquest = api;
})(typeof self !== 'undefined' ? self : this, (core, chainModule, Odmena, Otazky) => {
    'use strict';

    // --- Obrázky (docs/OBRAZKY.md): do dodání existující obrázky nebo kresby SVG; po dodání stačí doplnit název souboru ---
    const ART = {
        card: 'dobyvani',         // č. 234 sova dobyvatel s helmou a mapou (karta, tip)
        // Stavby na mapě: icons/stavby/<název>.webp + <název>-barva.webp (střechy a vlaječky v barvě hráče, scripts/building-art.py)
        palisade: 'palisada',     // č. 260 opevnění 1 (null = kresba SVG, ICON_SHAPES)
        wall: 'hradba',           // č. 239 opevnění 2
        fortress: 'pevnost',      // č. 261 opevnění 3 (jen domovské území)
        castle: 'hrad-domov',     // č. 262 domovské území (karta tipu bere icons/topics/hrad-domov.webp)
        castle1: 'hrad-domov-1',  // č. 275 domovský hrad s palisádou
        castle2: 'hrad-domov-2',  // č. 276 domovský hrad s hradbami
        castle3: 'hrad-domov-3',  // č. 277 domovský hrad jako pevnost (citadela s korunou)
        treasure: 'poklad',       // č. 263 truhla s pokladem
        // Stavby na území a ozdoby (blok 41, docs/DOBYVANI-STAVBY.md): strážní věž, důl, zřícenina (bez vrstvy -barva), tábor obléhatelů
        // (praporky v barvě útočníka) a pomník vítěze (praporek v barvě vítěze)
        tower: 'vez',             // č. 409
        mine: 'dul',              // č. 410
        ruins: 'zricenina',       // č. 411
        camp: 'tabor',            // č. 412
        monument: 'pomnik',       // č. 413
        compass: 'vetrna-ruzice', // č. 235
        ship: 'plachetnice',      // č. 238
        monster: 'morska-prisera', // č. 237
        cartouche: 'kartuse',     // č. 236 kartuše s názvem mapy v liště hry (větší náhled icons/topics/kartuse-sirka.webp, .cq-cartouche-art)
        // Textury (icons/textury/<název>.webp): pergamen je background-image ve třídě .cq-paper (src/input.css), moře vzor v SVG
        paper: 'textura-pergamen', // č. 232
        sea: 'textura-more',      // č. 233
        watercolor: 'textura-akvarel', // č. 264 šedá akvarelová lazura násobená přes barvu obsazených území
        seal: 'pecet',            // č. 265 prázdná šedá pečeť, sealSvg ji přebarví (scripts/conquest-art.py)
        laurel: 'vavrin',         // č. 266 vavřínový věnec vítěze (stupně vítězů, kartuše konce tažení)
        victory: 'sova-dobyvatel', // č. 267 sova s vlajkou na hradbě (vítězství)
        frame: 'dobyvatel'        // č. 240 rámeček Dobyvatel (icons/frames, look.js ART_FRAMES s badge: 'dobyvatel')
    };
    const artUrl = (name) => `icons/topics/${name}.webp`;

    // --- Pravidla (stejná jako na serveru) ---
    const MAPS = [
        { id: 'evropa', title: 'Evropa', icon: 'castle' },
        { id: 'afrika', title: 'Afrika', icon: 'sun' },
        { id: 'asie', title: 'Asie', icon: 'mountain' },
        { id: 'amerika', title: 'Amerika', icon: 'compass' },
        { id: 'cesko', title: 'Česko', icon: 'house', kraje: true }
    ];
    const MAP_BY_ID = Object.fromEntries(MAPS.map(map => [map.id, map]));
    // Délka hry v hodinách (hry na hodiny a dny; server je zná od začátku)
    const DURATIONS = [6, 12, 24, 48, 72, 120, 168];
    // Tempo hry (blok 26): délka kola (období) a délka hry v minutách. Kola po 5 a 10 minutách jsou pro rychlé hry na desítky minut.
    const PERIODS = ['min5', 'min10', 'hour', 'day'];
    const PERIOD_MINUTES = { min5: 5, min10: 10, hour: 60, day: 1440 };
    // Délky hry podle kola (minuty), vždy aspoň 3 kola
    const LENGTHS = { min5: [20, 30, 45, 60], min10: [30, 60, 90, 120], hour: [360, 720, 1440, 2880], day: [4320, 7200, 10080] };
    // Předvolby tempa na obrazovce Založit hru (tahy za kolo jdou upravit zvlášť)
    const TEMPOS = [
        { id: 'blesk', name: 'Blesk', icon: 'zap', period: 'min5', minutes: 20, actions: 5 },
        { id: 'rychlovka', name: 'Rychlovka', icon: 'timer', period: 'min10', minutes: 60, actions: 5 },
        { id: 'odpoledne', name: 'Odpoledne', icon: 'sun', period: 'hour', minutes: 360, actions: 3 },
        { id: 'tazeni', name: 'Tažení', icon: 'castle', period: 'day', minutes: 4320, actions: 5 }
    ];
    // Výchozí délka hry pro kolo: jako v předvolbě s tím kolem
    const defaultMinutes = (period) => (TEMPOS.find(tempo => tempo.period === period) || { minutes: LENGTHS[period][0] }).minutes;
    const tempoOf = (period, minutes) => TEMPOS.find(tempo => tempo.period === period && tempo.minutes === minutes) || null;
    const MIN_PLAYERS = 2;
    const MAX_PLAYERS = 8;
    const MAX_ACTIONS = 10;
    const MAX_GAMES = 6;
    const MAX_OWN_LOBBIES = 2;
    const REGION_POINTS = 2;
    const LEVELS = [
        { level: 0, name: 'Bez opevnění', short: '' },
        { level: 1, name: 'Palisáda', acc: 'Palisádu' },
        { level: 2, name: 'Hradba', acc: 'Hradbu' },
        { level: 3, name: 'Pevnost', acc: 'Pevnost' }
    ];
    const maxLevel = (home) => (home ? 3 : 2);
    // Odměny po konci hry (XP, odznak Dobyvatel, denní strop, podíl podle botů, vyplacení jednou) jsou v conquest-odmena.js
    const { REWARD_XP, rewardFor, botShare: botXpShare } = Odmena;
    // Boti (blok 42, docs/DOBYVANI-BOTI.md): tři obtížnosti s krátkým popisem a podílem XP za hru. BOT_ART = Robosova obtížnosti
    // (icons/avatars/<id>.webp, docs/OBRAZKY.md §37, č. 459–461): obrázek ve štítku bota a v kartách okna Boti; tvář bota na mapě
    // a v pořadí dává robotOf (níž).
    const BOT_LEVELS = [
        { id: 'easy', name: 'Mudrlátko', text: 'Správně asi v polovině otázek, přemýšlí dlouho, útočí skoro náhodně.', xp: Odmena.BOT_XP.easy },
        { id: 'medium', name: 'Mudrlant', text: 'Správně asi ve dvou třetinách otázek, útočí s rozmyslem a občas staví.', xp: Odmena.BOT_XP.medium },
        { id: 'hard', name: 'Super Mudrlant', text: 'Skoro vždy správně a rychle. Dokončuje regiony a brání se věžemi.', xp: Odmena.BOT_XP.hard }
    ];
    const BOT_BY_ID = Object.fromEntries(BOT_LEVELS.map(level => [level.id, level]));
    const BOT_ART = { easy: 'rmudra', medium: 'rmudrl', hard: 'rsuper' };
    // Robosova obtížnosti jako obrázek (cls = velikost); bez obrázku ikona Lucide bot
    const botLevelArt = (level, cls) => (BOT_ART[level]
        ? `<img src="icons/avatars/${BOT_ART[level]}.webp" alt="" aria-hidden="true" draggable="false" class="pointer-events-none ${cls} shrink-0 select-none object-contain">`
        : `<i data-lucide="bot" class="${cls} shrink-0"></i>`);
    // Pomůcky (blok 30 ve schema.sql): vzácné, do zásoby (strop max, stejně player_item_cap na serveru); Tah navíc a 50/50 jednou za hru.
    // icon + mark = pečeť pomůcky z ikon Lucide (do dodání obrázků č. 309, 310 a 361 v docs/OBRAZKY.md, pak art = název souboru v icons/topics).
    // Záchrana navíc (blok 37) patří do Řetězovky dne (place 'chain', chain.js), ne do Dobývání: ITEM_IDS jsou jen pomůcky do Dobývání.
    // Ankh vzkříšení (blok 39) vrátí do hry hráče, kterému nezbylo žádné území (místo automatického Návratu do hry); jde použít pokaždé, když
    // hráč přijde o všechno, a bez značky (mark prázdná).
    const ITEMS = {
        extra_move: { id: 'extra_move', name: 'Tah navíc', max: 1, icon: 'zap', mark: '+1', art: 'tah-navic', // č. 309 tah-navic
            what: 'O 1 tah víc v tomto kole. Jednou za hru, ne v posledním kole.',
            how: 'Poražený Boss týdne (první výhra v týdnu) a 15. stupeň Sezóny Mudrlanta.' },
        fifty: { id: 'fifty', name: '50/50', max: 2, icon: 'scale', mark: '½', art: 'pul-na-pul', // č. 310 pul-na-pul
            what: 'U otázky se 4 možnostmi odebere dvě špatné. Jednou za hru, i v bitvě.',
            how: 'Kvíz dne bez chyby a celá Řetězovka (obojí jednou za týden), výhra v Dobývání, 5. stupeň Sezóny Mudrlanta a vzácně Truhla Mudrlanta.' },
        chain_rescue: { id: 'chain_rescue', name: 'Záchrana navíc', max: 1, icon: 'shield-plus', mark: '+1', art: 'zachrana-navic', place: 'chain', // č. 360 zachrana-navic
            what: 'V Řetězovce dne zachrání řetěz ještě jednou, když už je Záchrana použitá: dostaneš jinou otázku na stejný článek, za 0 bodů.',
            how: 'Milníky Řetězovky dne (10, 30, 100 a 365 dohraných dní, 5, 15, 30 a 60 celých řetězů bez Záchrany), 12. stupeň Sezóny Mudrlanta, společná výhra nad Bossem týdne a vzácně Truhla Mudrlanta nebo Zlatá truhla.' },
        revive: { id: 'revive', name: 'Ankh vzkříšení', max: 3, icon: 'heart-pulse', mark: '', art: 'vzkriseni', // č. 361 vzkriseni
            what: 'Když ti nezbude žádné území, vrátí tě do hry: vybereš si volné nebo neopevněné území (ne domovský hrad) a hraješ dál. Na 60 s je chráněné.',
            how: 'Jeden na začátek, dohraná započítaná hra Dobývání s body, série Kvízu dne (7, 30, 100 a 365 dní), 8. stupeň Sezóny Mudrlanta a vzácně Truhla Mudrlanta nebo Zlatá truhla.' }
    };
    // Pomůcky do souboje s Bossem týdne (blok 49, boss.js, docs/BOSS-PREDMETY.md): place 'boss', takže se v Dobývání nenabízejí. Před soubojem
    // si hráč vezme nejvýš dvě; Dvojitý úder, Zmrazení času, Srdce navíc a Nápověda zdarma padají za každý dohraný pokus (los), Další pokus za první výhru.
    Object.assign(ITEMS, {
        double_hit: { id: 'double_hit', name: 'Dvojitý úder', max: 2, icon: 'swords', mark: '×2', art: 'boss-dvojity-uder', place: 'boss',
            what: 'V souboji s Bossem týdne ho zapneš před odpovědí: správná odpověď ubere dvojnásobek. Při chybě se spotřebuje.',
            how: 'Za každý dohraný souboj s Bossem týdne (los mezi čtyřmi pomůckami do souboje).' },
        freeze: { id: 'freeze', name: 'Zmrazení času', max: 2, icon: 'hourglass', mark: '10 s', art: 'boss-zmrazeni', place: 'boss',
            what: 'U otázky v souboji s Bossem týdne zastaví čas na 10 sekund. Bonus za rychlost se počítá bez nich.',
            how: 'Za každý dohraný souboj s Bossem týdne (los mezi čtyřmi pomůckami do souboje).' },
        heart: { id: 'heart', name: 'Srdce navíc', max: 1, icon: 'heart', mark: '+1', art: 'boss-srdce', place: 'boss',
            what: 'V souboji s Bossem týdne máš čtyři srdce místo tří.',
            how: 'Za každý dohraný souboj s Bossem týdne (los mezi čtyřmi pomůckami do souboje).' },
        free_hint: { id: 'free_hint', name: 'Nápověda zdarma', max: 2, icon: 'lightbulb', mark: '+', art: 'boss-napoveda', place: 'boss',
            what: 'U otázky v souboji s Bossem týdne odemkne další nápovědu a vrátí ti 5 sekund, takže bonus za rychlost neklesne.',
            how: 'Za každý dohraný souboj s Bossem týdne (los mezi čtyřmi pomůckami do souboje).' },
        attempt: { id: 'attempt', name: 'Další pokus', max: 1, icon: 'repeat', mark: '+1', art: 'boss-pokus', place: 'boss',
            what: 'Čtvrtý pokus na Bosse týdne, když tři základní došly a boss ještě stojí.',
            how: 'První výhra nad Bossem týdne (jednou za týden).' }
    });
    const ITEM_IDS = Object.keys(ITEMS).filter(kind => !ITEMS[kind].place);
    // Pomůcky do Dobývání, které databáze zná: Ankh vzkříšení jen se schématem 39 (zásoba má revive)
    const itemIdsFor = (items) => ITEM_IDS.filter(kind => kind !== 'revive' || (items && typeof items.revive === 'number'));
    // 50/50 jde u otázky se 4 textovými nebo obrázkovými možnostmi (ne mapa, letopočet ani odhad čísla; stejně kontroluje server v bitvě)
    const fiftyAllowed = (question) => Boolean(question && Array.isArray(question.choices) && question.choices.length === 4 && !['map', 'year', 'number'].includes(question.kind));
    // Dvě nesprávné možnosti k odebrání u otázky, kterou zná aplikace (bez bitvy): podle příznaku correct; rng = los (testy pevný)
    const fiftyPick = (question, rng = Math.random) => {
        if (!fiftyAllowed(question)) return null;
        const right = question.choices.findIndex(choice => choice && choice.correct === true);
        if (right < 0) return null;
        const wrong = question.choices.map((_, i) => i).filter(i => i !== right);
        const out = [];
        while (out.length < 2 && wrong.length) out.push(wrong.splice(Math.min(wrong.length - 1, Math.floor(rng() * wrong.length)), 1)[0]);
        return out.sort((a, b) => a - b);
    };
    // Zásoba pomůcky jako „1/2“ a jako věta pro čtečku („1 ze 2“)
    const stockText = (items, kind) => `${items ? items[kind] || 0 : 0}/${ITEMS[kind].max}`;
    const stockLabel = (items, kind) => `${items ? items[kind] || 0 : 0} ${ITEMS[kind].max === 1 ? 'z' : 'ze'} ${ITEMS[kind].max}`;
    // Zisk pomůcky (Boss, Kvíz dne, Řetězovka, výhra, sezóna, truhla): co aplikace hráči řekne. { kind: 'new' | 'full' | null, title, text }
    // Záchrana navíc (blok 37): oslava „Nová pomůcka: Záchrana navíc“, u milníku Řetězovky (grant.source, grant.at) i za co
    const MILESTONE_TEXT = { 'chain-days': (n) => `Za ${n} dohraných Řetězovek dne.`, 'chain-clean': (n) => `Za ${n} celých řetězů bez Záchrany.`,
        'daily-streak': (n) => `Za ${n} dní Kvízu dne v řadě.` };
    const grantNews = (grant) => {
        if (!grant || !ITEMS[grant.kind] || grant.already) return { kind: null };
        const item = ITEMS[grant.kind];
        // Pomůcky do souboje s Bossem týdne (blok 49)
        if (item.place === 'boss') {
            if (grant.granted) return { kind: 'new', title: `Nová pomůcka: ${item.name}`, text: `${item.what} Máš ${grant.count} z ${item.max}. Do souboje ji vezmeš před jeho začátkem.` };
            if (grant.full) return { kind: 'full', text: `${item.name} už máš naplno, tahle propadla.` };
            return { kind: null };
        }
        if (grant.kind === 'chain_rescue') {
            const why = grant.source && MILESTONE_TEXT[grant.source] && grant.at ? `${MILESTONE_TEXT[grant.source](grant.at)} ` : '';
            if (grant.granted) return { kind: 'new', title: `Nová pomůcka: ${item.name}`, text: `${why}V Řetězovce dne zachrání řetěz ještě jednou, když už je Záchrana použitá.` };
            if (grant.full) return { kind: 'full', text: 'Záchranu navíc už máš. Víc než jednu mít nejde, tahle propadla.' };
            return { kind: null };
        }
        // Ankh vzkříšení (blok 39): u milníku Kvízu dne i za co
        if (grant.kind === 'revive') {
            const why = grant.source && MILESTONE_TEXT[grant.source] && grant.at ? ` ${MILESTONE_TEXT[grant.source](grant.at)}` : '';
            if (grant.granted) return { kind: 'new', title: 'Nová pomůcka do Dobývání', text: `${item.name} (${grant.count}/${item.max}).${why} Vrátí tě do hry, když přijdeš o všechna území.` };
            if (grant.full) return { kind: 'full', text: 'Ankh vzkříšení už máš třikrát, víc jich mít nejde.' };
            return { kind: null };
        }
        if (grant.granted) return { kind: 'new', title: 'Nová pomůcka do Dobývání', text: `${item.name} (${grant.count}/${item.max})` };
        if (grant.full) return { kind: 'full', text: grant.kind === 'extra_move' ? 'Tah navíc už máš, víc jich mít nejde.' : '50/50 už máš dvakrát, víc jich mít nejde.' };
        return { kind: null };
    };
    const PRESET_NAMES = { 'evropa-3d': 'Rychlá hra', 'cesko-12h': 'Rychlá hra', 'afrika-7d': 'Rychlá hra', 'blesk-20m': 'Blesk' };

    // --- Barvy hráčů (stejný seznam má server: conquest_colors) ---
    // Jen devět co nejodlišnějších barev (hráčů je nejvýš osm), aby se na mapě nepletly; speciální vzory můžou přibýt jako odměny
    const COLORS = [
        ['cervena', 'Červená', '#d7263d'], ['oranzova', 'Oranžová', '#ec7012'], ['zluta', 'Žlutá', '#f5cc12'], ['zelena', 'Zelená', '#2c9a3c'],
        ['tyrkysova', 'Tyrkysová', '#0fa8b0'], ['nebeska', 'Nebeská', '#7ec8f2'], ['modra', 'Modrá', '#2152d0'], ['fialova', 'Fialová', '#8530c4'],
        ['ruzova', 'Růžová', '#ec4fa3'], ['hneda', 'Hnědá', '#7b4f2b'], ['bila', 'Bílá', '#f4f1ea'], ['cerna', 'Černá', '#262422']
    ].map(([id, name, hex]) => ({ id, name, hex }));
    // Barvy z dřívější nabídky: vybrat už nejdou, rozehrané hry je ale dál vykreslí
    const LEGACY_COLORS = [
        ['karminova', 'Karmínová', '#9e1b2c'], ['malinova', 'Malinová', '#b0207e'], ['cihlova', 'Cihlová', '#b8512e'], ['jantarova', 'Jantarová', '#d99a0b'],
        ['olivova', 'Olivová', '#7d8a22'], ['limetkova', 'Limetková', '#7cbf2a'], ['lesni', 'Lesní', '#1d6331'], ['smaragdova', 'Smaragdová', '#0aa37a'],
        ['petrolejova', 'Petrolejová', '#0d7280'], ['azurova', 'Azurová', '#2d97e6'], ['namornicka', 'Námořnická', '#1c2a6b'], ['indigova', 'Indigová', '#4b39b8'],
        ['levandulova', 'Levandulová', '#9f84e6'], ['bridlicova', 'Břidlicová', '#4f5a68']
    ].map(([id, name, hex]) => ({ id, name, hex }));
    const COLOR_BY_ID = Object.fromEntries([...COLORS, ...LEGACY_COLORS].map(color => [color.id, color]));
    const hexRgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    const rgbHex = (rgb) => `#${rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
    const mix = (hex, other, amount) => { const a = hexRgb(hex), b = hexRgb(other); return rgbHex(a.map((v, i) => v + (b[i] - v) * amount)); };
    const luminance = (hex) => { const [r, g, b] = hexRgb(hex).map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    // Inkoust (okraj vlastních území, vlaječka) a barva znaku na vlaječce (bílá, na světlé barvě tmavá)
    const colorOf = (id) => COLOR_BY_ID[id] || COLORS[0];
    // Bílá: násobení pergamen nezmění, proto se kreslí krycí lazurou (isLight) a s tmavším inkoustem, ať je území i okraj vidět
    const isLight = (id) => luminance(colorOf(id).hex) > 0.7;
    const inkOf = (id) => mix(colorOf(id).hex, '#1a1008', isLight(id) ? 0.6 : 0.38);
    const emblemInk = (id) => (luminance(colorOf(id).hex) > 0.42 ? '#2a1d10' : '#ffffff');

    // --- Znaky (stejný seznam má server: conquest_emblems). Kresby 24 × 24 jednou barvou (c), čitelné i na malé vlaječce ---
    const P = (d, c, extra = '') => `<path d="${d}" fill="${c}"${extra}/>`;
    const S = (d, c, width, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
    const O = (cx, cy, r, c) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>`;
    const EVEN = ' fill-rule="evenodd"';
    // Cesta zrcadlená podle svislé osy x = 12 (jen absolutní příkazy M, L, H, V, C, Q, A, Z)
    const mirror = (d) => {
        const flip = (x) => String(Number((24 - Number(x)).toFixed(2)));
        return d.replace(/([MLHVCQAZ])([^MLHVCQAZ]*)/gi, (m, cmd, args) => {
            const n = (args.match(/-?\d*\.?\d+/g) || []);
            if (cmd === 'H') return `H${n.map(flip).join(' ')}`;
            if (cmd === 'A') return `A${n.map((v, i) => (i % 7 === 5 ? flip(v) : i % 7 === 4 ? String(1 - Number(v)) : v)).join(' ')}`;
            if (cmd === 'V' || cmd === 'Z') return `${cmd}${n.join(' ')}`;
            return `${cmd}${n.map((v, i) => (i % 2 === 0 ? flip(v) : v)).join(' ')}`;
        });
    };
    const starPath = (cx, cy, outer, inner, points, turn = -90) => {
        let d = '';
        for (let i = 0; i < points * 2; i++) {
            const r = i % 2 ? inner : outer;
            const a = (turn + i * 180 / points) * Math.PI / 180;
            d += `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
        }
        return `${d}Z`;
    };
    const circlePath = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
    // Kruh opačným směrem: v jedné cestě s pravidlem nonzero vyřízne díru
    const circlePathReverse = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
    const ellipsePath = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
    const EAGLE_WING = 'M13.4 9.2L20.6 2.6L20.4 6.1L22.6 6.2L21 9L23 9.8L20.4 12.3L21.6 13.6L17 15.2L13.6 13.6Z';
    const LILY_SIDE = 'M12.9 14.2C15.6 14.4 19.6 13.2 20.4 10C21 7.6 19.6 5.9 17.8 6.4C19.2 7.3 19 9.6 17.3 10.6C15.8 11.6 14 11.8 12.9 12.4Z';
    const ANTLER = 'M13.8 9.6C15 7 16.6 4.9 18.4 2.4M16.1 6.1L19.6 5.4M17.2 4.4L16.4 1.8M14.9 7.8L17.7 8.4';
    const EMBLEMS = [
        // Hříva z kulatých kadeří kolem hlavy (ne paprsky jako slunce) s mezerou kolem tváře, uši, oči, nos a tlama
        ['lev', 'Lev', (c) => P([circlePath(12, 12.4, 8.4), ...Array.from({ length: 11 }, (_, i) => { const a = (i * 360 / 11 - 90) * Math.PI / 180; return circlePath(Number((12 + Math.cos(a) * 9.3).toFixed(2)), Number((12.4 + Math.sin(a) * 9.3).toFixed(2)), 2.3); }),
            circlePathReverse(12, 12.4, 6.8)].join(''), c)
            + P([circlePath(7.7, 8.1, 1.8), circlePath(16.3, 8.1, 1.8)].join(''), c)
            + P([circlePath(12, 12.9, 5.8), ellipsePath(9.7, 11.7, 1.05, 0.8), ellipsePath(14.3, 11.7, 1.05, 0.8), 'M10.3 13.9H13.7L12 16Z', 'M9.8 17Q12 18.7 14.2 17L14 18Q12 19.5 10 18Z'].join(''), c, EVEN)],
        ['orel', 'Orel', (c) => P([EAGLE_WING, mirror(EAGLE_WING), ellipsePath(12, 12.6, 2.7, 5.6), 'M12 16.5L15.6 22H8.4Z', circlePath(12, 6.3, 2.3), 'M13.8 5.6L16.4 6.8L13.9 7.6Z'].join(''), c)],
        ['sova', 'Sova', (c) => P(['M12 22C7 22 4.6 18 4.6 13.6V3.6L8.3 7.4C9.4 6.9 10.6 6.7 12 6.7C13.4 6.7 14.6 6.9 15.7 7.4L19.4 3.6V13.6C19.4 18 17 22 12 22Z',
            circlePath(9.1, 11.6, 2.5), circlePath(14.9, 11.6, 2.5), 'M11 14.6H13L12 16.4Z', 'M9.4 18.4L10.6 19.6L11.8 18.4M12.2 18.4L13.4 19.6L14.6 18.4'].join(''), c, EVEN)
            + O(9.1, 11.6, 1.1, c) + O(14.9, 11.6, 1.1, c)],
        ['drak', 'Drak', (c) => S('M7.2 6.6C10.2 5.6 11.6 8.6 10.6 11.4C9.4 14.8 12.4 17.4 16.2 15.8C18.6 14.8 20.2 16.2 21 18.8', c, 2.9)
            + P(['M2.2 6.4L6.8 3.6L8.6 6.6L6.4 8.6L3.6 8.2Z', 'M6.8 3.6L6.2 0.9L8.6 3Z', 'M10.6 9.4L13.6 2.8L14.8 5.9L17.6 4.2L17.3 7.8L20.2 8L12.2 12.2Z', 'M21 18.8L23.4 21.8L19.6 21.6Z'].join(''), c)],
        ['koruna', 'Koruna', (c) => P(['M3 18L4.4 7.6L8.9 11.8L12 5.6L15.1 11.8L19.6 7.6L21 18Z', 'M3 19.6H21V22.2H3Z'].join(''), c) + O(4.4, 6.6, 1.5, c) + O(12, 4.4, 1.6, c) + O(19.6, 6.6, 1.5, c)],
        ['mec', 'Meč', (c) => P(['M12 1.2L13.5 3.8V15H10.5V3.8Z', 'M6 15H18V17.2H6Z', 'M10.9 17.2H13.1V21H10.9Z'].join(''), c) + O(12, 22, 1.6, c)],
        ['kotva', 'Kotva', (c) => `<circle cx="12" cy="4.4" r="2" fill="none" stroke="${c}" stroke-width="1.9"/>` + S('M12 6.6V20.6M7.6 9.6H16.4M4.4 13.8C5.4 18.4 8.4 20.6 12 20.6S18.6 18.4 19.6 13.8', c, 2.3)
            + P('M2.4 15.2L4.4 11.4L7.2 14.6ZM21.6 15.2L19.6 11.4L16.8 14.6Z', c)],
        ['strom', 'Strom', (c) => O(12, 7.6, 5.6, c) + O(7.4, 11.4, 4.4, c) + O(16.6, 11.4, 4.4, c) + O(12, 12.6, 4.6, c) + P('M10.6 14H13.4L14 22H10Z', c)],
        ['hvezda', 'Hvězda', (c) => P(starPath(12, 12.8, 10.6, 4.4, 5), c)],
        ['slunce', 'Slunce', (c) => O(12, 12, 4.8, c) + P(starPath(12, 12, 11.4, 6.4, 12, -90), c) + `<circle cx="12" cy="12" r="5.8" fill="none" stroke="${c}" stroke-width="1"/>`],
        ['mesic', 'Měsíc', (c) => P('M15.2 2.4A9.8 9.8 0 1 0 21.6 17.2A8 8 0 1 1 15.2 2.4Z', c) + P(starPath(18.2, 8.2, 2.6, 1.1, 4, -90), c)],
        ['blesk', 'Blesk', (c) => P('M14.6 1.6L4.6 13.4H11L8.8 22.4L19.4 9.8H13Z', c)],
        ['vez', 'Věž', (c) => P(['M5.6 22.4V9.4H4.4V3.4H7.6V5.8H10.2V3.4H13.8V5.8H16.4V3.4H19.6V9.4H18.4V22.4Z', 'M9.8 22.4V17.4A2.2 2.2 0 0 1 14.2 17.4V22.4Z', 'M11.2 10.6H12.8V14H11.2Z'].join(''), c, EVEN)],
        ['klic', 'Klíč', (c) => `<circle cx="7.2" cy="7.2" r="4.4" fill="none" stroke="${c}" stroke-width="2.6"/>` + S('M10.4 10.4L21 21M15.6 15.6L18.2 13M18.6 18.6L21 16.2', c, 2.5)],
        ['kladivo', 'Kladivo', (c) => P(['M3.6 3.2H20.4V9.6H3.6Z', 'M10.6 9.6H13.4V20.4H10.6Z'].join(''), c) + O(12, 21.2, 1.8, c)],
        ['lod', 'Loď', (c) => P(['M2.6 15.4H21.4L18 20.8H6Z', 'M11.3 2.4H12.7V15.4H11.3Z', 'M12.7 3.6L19.4 13.6H12.7Z', 'M11.3 6L5.4 13.6H11.3Z', 'M12.7 2.4L16 3.4L12.7 4.4Z'].join(''), c)],
        ['jelen', 'Jelen', (c) => P(['M9.8 9.4H14.2L15.2 14L13.2 21H10.8L8.8 14Z', 'M9.4 10.2L5.2 8.6L8.8 12.4Z', mirror('M9.4 10.2L5.2 8.6L8.8 12.4Z'), ellipsePath(10.7, 13.2, 0.55, 0.8), ellipsePath(13.3, 13.2, 0.55, 0.8)].join(''), c, EVEN)
            + S(`${ANTLER}${mirror(ANTLER)}`, c, 1.5)],
        ['medved', 'Medvěd', (c) => P([circlePath(6, 6.6, 3.2), circlePath(6, 6.6, 1.3)].join(''), c, EVEN) + P([circlePath(18, 6.6, 3.2), circlePath(18, 6.6, 1.3)].join(''), c, EVEN)
            + P([circlePath(12, 13.4, 8), ellipsePath(12, 16.6, 3.6, 2.8), circlePath(8.9, 11.8, 1.05), circlePath(15.1, 11.8, 1.05)].join(''), c, EVEN) + P(ellipsePath(12, 15.7, 1.5, 1), c)],
        ['vlk', 'Vlk', (c) => P(['M12 22L8.2 17.4L5.2 12.2L4.2 2.8L9 7.8H15L19.8 2.8L18.8 12.2L15.8 17.4Z', 'M8.2 11L10.8 12L8.6 12.8Z', mirror('M8.2 11L10.8 12L8.6 12.8Z'),
            'M10.6 17.8H13.4L12 19.6Z', 'M5.8 5.6L8 8.6L6.4 9.8Z', mirror('M5.8 5.6L8 8.6L6.4 9.8Z')].join(''), c, EVEN)],
        ['lilie', 'Lilie', (c) => P(['M12 1.6C14.4 4.4 15.2 7.6 13.2 11.6L12 14.2L10.8 11.6C8.8 7.6 9.6 4.4 12 1.6Z', LILY_SIDE, mirror(LILY_SIDE), 'M6.8 13.8H17.2V16.2H6.8Z',
            'M12 16.2L13.4 19C14 20.6 15.8 21.4 17 20.4C15.4 20.2 14.6 19.2 14.4 17.8V16.2Z', mirror('M12 16.2L13.4 19C14 20.6 15.8 21.4 17 20.4C15.4 20.2 14.6 19.2 14.4 17.8V16.2Z'), 'M11 16.2H13L12 22Z'].join(''), c)],
        ['stit', 'Štít', (c) => P(['M12 1.8L20.8 5V11.2C20.8 16.8 17 20.6 12 22.4C7 20.6 3.2 16.8 3.2 11.2V5Z', 'M3.2 9.6H20.8V12.4H3.2Z'].join(''), c, EVEN)],
        ['srdce', 'Srdce', (c) => P('M12 21.4C5 15.8 2 12.2 2 8.2C2 5.2 4.4 3 7.2 3C9.2 3 11 4.2 12 6C13 4.2 14.8 3 16.8 3C19.6 3 22 5.2 22 8.2C22 12.2 19 15.8 12 21.4Z', c)],
        ['plamen', 'Plamen', (c) => P(['M12 1.6C13 5.8 18.4 8.4 18.4 14.2C18.4 18.6 15.4 22.4 12 22.4C8.6 22.4 5.6 18.6 5.6 14.6C5.6 11.6 7.4 9.6 8.8 8.4C8.8 11 9.8 12.6 11.2 13.2C10.4 9.2 10.8 5 12 1.6Z',
            'M12 21C13.8 21 15 19.4 15 17.4C15 15.2 13.2 14 12.4 12C11.6 14.2 9 15 9 17.6C9 19.6 10.2 21 12 21Z'].join(''), c, EVEN)],
        ['kosatka', 'Kosatka', (c) => P(['M1.6 13.4C3.4 9.6 8.6 8.2 13.4 9L15.4 2.8L17.6 9.6C19.4 10.4 20.8 11.6 21.6 13L23.4 10.6V16.6L21.6 14.6C18.8 17.8 12 18.8 6.4 16.8C3.8 15.9 2.2 15 1.6 13.4Z',
            ellipsePath(6, 11.6, 1.7, 0.85), 'M4.2 15.2C7.4 16.6 11.6 16.8 14.6 15.6C11.6 15.2 7.6 15 4.2 15.2Z'].join(''), c, EVEN) + P('M9.6 16.6L8.2 20.2L11.6 17.2Z', c)]
    ].map(([id, name, draw]) => ({ id, name, draw }));
    // Jedinečná id pro <mask> a <pattern> uvnitř jednoho SVG (vzácné znaky a vzory; stejné id ve dvou SVG by vzalo definici z prvního)
    let uidSeq = 0;
    const nextUid = (prefix) => `${prefix}${(++uidSeq).toString(36)}`;
    // Obrys znaku (podklad v barvě hráče pod znakem na barevném vzoru): tatáž kresba s tahem kolem
    const strokeHalo = (draw) => (c) => `<g stroke="${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${draw(c)}</g>`;
    EMBLEMS.forEach(emblem => { emblem.halo = strokeHalo(emblem.draw); });

    // --- Vzácné znaky (docs/ODMENY-DOBYVANI.md oddíl 2, obrázky č. 285–296): černé siluety převedené na masku (scripts/conquest-art.py
    // → icons/znaky/<art>.webp, bílá s průhledností, a <art>-obrys.webp pro podklad na barevném vzoru). Tisknou se jednou barvou jako
    // kresby výš (SVG <mask> s obrázkem, barva je výplň obdélníku, takže jde i currentColor). art: null = obrázek ještě nedorazil, kreslí se
    // základní znak fallback. stat a need = kdy se odemkne (statistika ze serveru, supabase/schema.sql conquest_look_catalog, blok 38);
    // vybrat jde jen odemčený (lookHtml, server conquest_check_style).
    const RARE_EMBLEMS = [
        ['gryf', 'Gryf', 'Vyhraj na mapě Evropa', 'gryf', 'drak', 'win_evropa', 1],
        ['sfinga', 'Sfinga', 'Vyhraj na mapě Afrika', 'sfinga', 'lev', 'win_afrika', 1],
        ['cinsky-drak', 'Čínský drak', 'Vyhraj na mapě Asie', 'cinsky-drak', 'drak', 'win_asie', 1],
        ['orel-belohlavy', 'Orel bělohlavý', 'Vyhraj na mapě Amerika', 'orel-belohlavy', 'orel', 'win_amerika', 1],
        ['dvouocasy-lev', 'Dvouocasý lev', 'Vyhraj na mapě Česko', 'dvouocasy-lev', 'lev', 'win_cesko', 1],
        ['pegas', 'Pegas', 'Vyhraj Blesk (hru na 20 minut)', 'pegas', 'blesk', 'win_blesk', 1],
        ['fenix', 'Fénix', 'Vyhraj hru po Ankhu vzkříšení', 'fenix', 'plamen', 'win_comeback', 1],
        ['kraken', 'Kraken', 'Dobuď 40 území přes námořní cestu', 'kraken', 'kotva', 'sea', 40],
        ['jednorozec', 'Jednorožec', 'Dohraj 5 her bez ztráty domovského hradu', 'jednorozec', 'hvezda', 'safe_home', 5],
        ['dvouhlavy-orel', 'Dvouhlavý orel', 'Vyhraj 50 bitev o území', 'dvouhlavy-orel', 'orel', 'battles', 50],
        ['svatovaclavska-koruna', 'Svatováclavská koruna', 'Vyhraj 25 her', 'svatovaclavska-koruna', 'koruna', 'wins', 25],
        ['sova-mudrlant', 'Sova Mudrlant', 'Dosáhni úrovně 50', 'sova-mudrlant', 'sova', 'level', 50]
    ].map(([id, name, how, art, fallback, stat, need]) => ({ id, name, how, art, fallback, stat, need, rare: true }));
    const emblemMask = (file) => (c) => {
        const id = nextUid('cqm');
        return `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><image href="${file}" width="24" height="24"/></mask>`
            + `<rect width="24" height="24" fill="${c}" mask="url(#${id})"/>`;
    };
    const emblemArtUrl = (art, halo = false) => `icons/znaky/${art}${halo ? '-obrys' : ''}.webp`;
    const EMBLEM_BY_ID = Object.fromEntries(EMBLEMS.map(emblem => [emblem.id, emblem]));
    RARE_EMBLEMS.forEach(emblem => {
        const base = EMBLEM_BY_ID[emblem.fallback];
        emblem.draw = emblem.art ? emblemMask(emblemArtUrl(emblem.art)) : base.draw;
        emblem.halo = emblem.art ? emblemMask(emblemArtUrl(emblem.art, true)) : base.halo;
    });
    const RARE_EMBLEM_BY_ID = Object.fromEntries(RARE_EMBLEMS.map(emblem => [emblem.id, emblem]));
    const emblemOf = (id) => EMBLEM_BY_ID[id] || RARE_EMBLEM_BY_ID[id] || EMBLEMS[0];

    // --- Výplně území (vzory, docs/ODMENY-DOBYVANI.md oddíl 1): čím hráč vyplní svá území na mapě Dobývání. Šedé textury (č. 278–284,
    // scripts/conquest-art.py → icons/vzory/<id>.webp, bezešvé 512 × 512) se násobí barvou hráče, takže území mají pořád jeho barvu;
    // barevné (colored: Zlatý brokát, Duha, Zlatá fólie, Hermelín) se použijí jak jsou a barvu hráče nese sytý lem podél hranice území.
    // Šachovnice, Pokosy, Vlnky a Hermelín jsou kresby SVG (draw(t) = celá dlaždice o straně t). tile: dlaždice ve vzorku v okně Barva a znak
    // (jednotky vzorku 48 × 36), mapTile: dlaždice na mapě v jednotkách mapy (mapa má asi 1000 jednotek na šířku), aby motiv byl vidět
    // od celé mapy po přiblížení. Praporec, pečeť a vlaječky zůstávají v barvě hráče.
    // stat a need = kdy se vzor odemkne (blok 38, conquest_look_catalog); hráč s polem pattern (conquest_players.pattern) se vykreslí ve vzoru.
    const PATTERNS = [
        { id: 'sachovnice', name: 'Šachovnice', how: 'Dohraj 5 her v Dobývání', stat: 'games', need: 5, tile: 12, mapTile: 22,
            draw: (t) => `<path d="M0 0H${t / 2}V${t / 2}H0ZM${t / 2} ${t / 2}H${t}V${t}H${t / 2}Z" fill="#000000" fill-opacity="0.24"/>` },
        { id: 'pokosy', name: 'Pokosy', how: 'Drž na konci her celkem 10 celých regionů', stat: 'regions', need: 10, tile: 10, mapTile: 20,
            draw: (t) => `<path d="M0 ${t}L${t} 0M${-t / 2} ${t / 2}L${t / 2} ${-t / 2}M${t / 2} ${t * 1.5}L${t * 1.5} ${t / 2}" stroke="#000000" stroke-opacity="0.24" stroke-width="${t / 4}"/>` },
        { id: 'vlnky', name: 'Vlnky', how: 'Dobuď 15 území přes námořní cestu', stat: 'sea', need: 15, tile: 12, mapTile: 26,
            draw: (t) => `<path d="M0 ${t * 0.3}q${t / 4} ${-t / 5} ${t / 2} 0t${t / 2} 0M0 ${t * 0.8}q${t / 4} ${-t / 5} ${t / 2} 0t${t / 2} 0" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="${t / 12}" stroke-linecap="round"/>` },
        { id: 'hermelin', name: 'Hermelín', how: 'Vyhraj hru se 4 a více hráči', stat: 'wins4', need: 1, tile: 12, mapTile: 26, colored: true,
            draw: (t) => `<rect width="${t}" height="${t}" fill="#fbf7ec"/>${[[t * 0.25, t * 0.2], [t * 0.75, t * 0.7]].map(([x, y]) => `<path d="M${x} ${y}l${-t / 10} ${t / 4}l${t / 10} ${-t / 14}l${t / 10} ${t / 14}Z" fill="#1d1712"/><circle cx="${x}" cy="${y}" r="${t / 22}" fill="#1d1712"/><circle cx="${x - t / 14}" cy="${y - t / 14}" r="${t / 28}" fill="#1d1712"/><circle cx="${x + t / 14}" cy="${y - t / 14}" r="${t / 28}" fill="#1d1712"/>`).join('')}` },
        { id: 'plameny', name: 'Plameny', how: 'Vyhraj 10 bitev o území', stat: 'battles', need: 10, art: 'vzory/plameny', tile: 70, mapTile: 110 },
        { id: 'mramor', name: 'Mramor', how: 'Poraz Bosse týdne 4×', stat: 'boss', need: 4, art: 'vzory/mramor', tile: 56, mapTile: 150 },
        { id: 'hvezdna-noc', name: 'Hvězdná noc', how: 'Série 30 dní v Kvízu dne', stat: 'daily_streak', need: 30, art: 'vzory/hvezdna-noc', tile: 60, mapTile: 120, pop: 0.9 },
        { id: 'listi', name: 'Listí', how: 'Řetězovka: 15 celých řetězů (7 z 7)', stat: 'chains', need: 15, art: 'vzory/listi', tile: 80, mapTile: 140 },
        { id: 'led', name: 'Ledové krystaly', how: 'Zimní Sezóna Mudrlanta (prosinec–únor): 15. stupeň', stat: 'winter15', need: 1, art: 'vzory/led', tile: 70, mapTile: 130, pop: 0.5 },
        { id: 'zlato', name: 'Zlatá fólie', how: 'Zlatá otázka: 10 správně zodpovězených (odznak Zlatokop)', stat: 'gold', need: 10, art: 'textury/textura-zlato', tile: 40, mapTile: 110, colored: true },
        { id: 'brokat', name: 'Zlatý brokát', how: 'Vyhraj 10 her v Dobývání', stat: 'wins', need: 10, art: 'vzory/brokat', tile: 34, mapTile: 90, colored: true },
        { id: 'duha', name: 'Duha', how: 'Vzácnost z Truhly Mudrlanta', stat: 'chest', need: 1, art: 'vzory/duha', tile: 40, mapTile: 180, colored: true }
    ];
    const PATTERN_BY_ID = Object.fromEntries(PATTERNS.map(pattern => [pattern.id, pattern]));
    // Barevné výplně (nebarví se barvou hráče) smí mít ve hře jen jeden hráč (server conquest_colored_patterns, conquest_check_fill)
    const COLORED_PATTERNS = PATTERNS.filter(pattern => pattern.colored).map(pattern => pattern.id);
    const patternOf = (id) => (id && PATTERN_BY_ID[id]) || null;

    // --- Sady hradů (docs/ODMENY-DOBYVANI.md oddíl 3, obrázky č. 297–308 a 362–367): jiný styl domovského hradu (stupně 0–3,
    // icons/stavby/hrad-<id>-<stupeň>.webp) a opevnění ostatních území (Palisáda a Hradba, opevneni-<id>-1 a -2), každý obrázek s vrstvou
    // -barva (střechy a praporky v barvě hráče, scripts/building-art.py). Bez sady (null) základní hrad-domov…, palisada a hradba.
    // stat a need = kdy se sada odemkne (blok 40, conquest_look_catalog druhu 'castle'); hráč s polem castle (conquest_players.castle) má
    // na mapě stavby ze své sady (levelIcon). Na rozdíl od barevných výplní ji ve hře může mít víc hráčů.
    const CASTLE_SETS = [
        { id: 'goticky', name: 'Gotický hrad', how: 'Postav Pevnost na domovském hradu 10×', stat: 'home_fortress', need: 10 },
        { id: 'orientalni', name: 'Orientální palác', how: 'Vyhraj 25 bitev o území', stat: 'battles', need: 25 },
        { id: 'japonsky', name: 'Japonský hrad', how: 'Sezóna Mudrlanta: 15. stupeň ve 3 různých sezónách', stat: 'season15', need: 3 },
        // Další sady (blok 41, obrázky č. 414–437)
        { id: 'pernikovy', name: 'Perníkový hrad', how: 'Kvíz dne: série 100 dní', stat: 'daily_streak', need: 100 },
        { id: 'parostrojni', name: 'Parostrojní pevnost', how: 'Vyhraj 100 bitev o území', stat: 'battles', need: 100 },
        { id: 'ledovy', name: 'Ledový palác', how: 'Poraz Bosse týdne 10×', stat: 'boss', need: 10 }
    ];
    const CASTLE_SET_BY_ID = Object.fromEntries(CASTLE_SETS.map(set => [set.id, set]));
    const castleSetOf = (id) => (id && CASTLE_SET_BY_ID[id]) || null;
    const patternUrl = (pattern) => `icons/${pattern.art}.webp`;
    // Násobení šedé textury barvou hráče (feColorMatrix; vstup je šedý, R = G = B = t). Medián textury je kolem 0,85, proto barva o desetinu
    // světlejší, ať praporec nevyjde tmavší než území. Na černé by násobení nebylo vidět: tam kresba zesvětluje (c + 0,5 · (1 − t)).
    // pop: světla vzoru (hvězdy, jinovatka) navíc zesvětlí k bílé (lineárně kolem jasu 0,8: a = c · 1,12 + pop, b = −0,8 · pop)
    const patternTint = (colorId, pop = 0) => patternTintRows(colorId, pop).map(([a, b]) => `${a.toFixed(3)} 0 0 0 ${b.toFixed(3)}`).join(' ') + ' 0 0 0 1 0';
    // Koeficienty patternTint jako čísla: [[a, b] pro R, G, B] (out = a · t + b); conquest-ui.js podle nich předbarví dlaždici v canvasu
    const patternTintRows = (colorId, pop = 0) => {
        const hex = colorOf(colorId).hex;
        const rgb = hexRgb(hex).map(value => value / 255);
        return luminance(hex) < 0.03 ? rgb.map(c => [-0.5, c + 0.5]) : rgb.map(c => [Math.min(1.3, c * 1.12) + pop, -0.8 * pop]);
    };
    // Klíč předbarvené dlaždice (šedý vzor v barvě hráče): conquest-ui.js ji vyrobí jednou (canvas → blob:) a pošle v tiles
    const tileKey = (patternId, colorId) => `${patternId}|${colorOf(colorId).id}`;
    // <pattern> pro výplň v barvě hráče; dlaždice size s počátkem v (x, y). Šedý vzor: předbarvená dlaždice z tiles (bez filtru), jinak
    // obrázek s jedním filtrem na dlaždici (ne na každém území); barevný jak je; kresba SVG na podkladu barvy hráče (barevná bez něj).
    const patternDefs = (id, pattern, colorId, size, x = 0, y = 0, tiles = null) => {
        const at = `x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${size}" height="${size}" patternUnits="userSpaceOnUse"`;
        if (!pattern.art) {
            const base = pattern.colored ? '' : `<rect width="${size}" height="${size}" fill="${colorOf(colorId).hex}"/>`;
            return `<pattern id="${id}" ${at}>${base}${pattern.draw(size)}</pattern>`;
        }
        if (pattern.colored) return `<pattern id="${id}" ${at}><image href="${patternUrl(pattern)}" width="${size}" height="${size}" preserveAspectRatio="none"/></pattern>`;
        const ready = tiles && tiles[tileKey(pattern.id, colorId)];
        if (ready) return `<pattern id="${id}" ${at}><image href="${ready}" width="${size}" height="${size}" preserveAspectRatio="none"/></pattern>`;
        return `<filter id="${id}f" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${patternTint(colorId, pattern.pop || 0)}"/></filter>`
            + `<pattern id="${id}" ${at}><image href="${patternUrl(pattern)}" width="${size}" height="${size}" preserveAspectRatio="none" filter="url(#${id}f)"/></pattern>`;
    };
    // Vzorek výplně území (okno Barva a znak, oslava, truhla): kus „státu“ na pergamenu vyplněný jako na mapě – výplň (nebo barva),
    // sytý lem barvy podél hranice a inkoustový obrys
    const SWATCH = 'M5 9.5C7.5 4.5 13 5.8 16.5 3.4C20.5 0.8 25 4.6 29.5 3.2C34.5 1.6 39.5 3.6 41.6 8.2C44 13 41.2 16.6 43.4 21.4C45.6 26.4 41.6 31.6 36 31.4C31 31.2 28 34.4 22.6 33.2C17 32 14 34.2 9.4 31.4C4.6 28.4 6.4 23.4 4.2 19.6C2 15.8 3 13.4 5 9.5Z';
    const fillSwatchSvg = (colorId, patternId, cls = 'h-9 w-12') => {
        const color = colorOf(colorId);
        const vzor = patternOf(patternId);
        const id = nextUid('cqs');
        const fill = vzor ? `url(#${id})` : color.hex;
        return `<svg viewBox="0 0 48 36" class="${cls} shrink-0" aria-hidden="true" focusable="false"><defs>${vzor ? patternDefs(id, vzor, colorId, vzor.colored || !vzor.art ? vzor.tile : 34, 0, 0) : ''}<clipPath id="${id}c"><path d="${SWATCH}"/></clipPath></defs>`
            + `<path d="${SWATCH}" fill="${fill}" fill-opacity="${vzor ? 0.9 : 0.55}"/><path d="${SWATCH}" fill="none" stroke="${color.hex}" stroke-width="${vzor && vzor.colored ? 6 : 4}" stroke-opacity="${vzor && vzor.colored ? 0.9 : 0.6}" clip-path="url(#${id}c)"/>`
            + `<path d="${SWATCH}" fill="none" stroke="${inkOf(colorId)}" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
    };

    // --- Pomocné ---
    const esc = core && core.escapeHtml ? core.escapeHtml : (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
    const plural = (count, one, few, many) => `${count} ${count === 1 ? one : count >= 2 && count <= 4 ? few : many}`;
    const movesWord = (count) => plural(count, 'tah', 'tahy', 'tahů');
    const playersWord = (count) => plural(count, 'hráč', 'hráči', 'hráčů');
    const pointsWord = (count) => plural(count, 'bod', 'body', 'bodů');
    const territoriesWord = (count) => plural(count, 'území', 'území', 'území');
    const regionsWord = (count) => plural(count, 'region', 'regiony', 'regionů');
    const hash32 = (text) => {
        let hash = 2166136261;
        for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
        hash ^= hash >>> 16; hash = Math.imul(hash, 0x85ebca6b); hash ^= hash >>> 13;
        return hash >>> 0;
    };
    const seededRandom = (seed) => (core && core.createSeededRandom ? core.createSeededRandom(seed) : (() => { let s = hash32(seed); return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })());
    const shuffle = (list, rng) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };

    // „20 min“, „1 h 30 min“, „6 h“, „3 dny“, „7 dní“
    const minutesLabel = (minutes) => (minutes < 60 ? `${minutes} min` : minutes < 1440 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}` : plural(Math.round(minutes / 1440), 'den', 'dny', 'dní'));
    const durationLabel = (hours) => minutesLabel(hours * 60);
    // Délka hry v minutách (server od bloku 26 posílá minutes, starší hry jen hours)
    const gameMinutes = (game) => (Number(game && game.minutes) > 0 ? Number(game.minutes) : Number(game && game.hours) * 60 || 0);
    const periodLabel = (period) => ({ min5: 'za 5 min', min10: 'za 10 min', hour: 'za hodinu' }[period] || 'za den');
    // Délka kola: „5 min“, „10 min“, „1 h“, „1 den“
    const roundLabel = (period) => ({ min5: '5 min', min10: '10 min', hour: '1 h' }[period] || '1 den');
    const actionsLabel = (actions, period) => `${movesWord(actions)} ${periodLabel(period)}`;
    // Zbývající čas: „2 d 5 h“, „3 h 20 min“, „12 min“, „méně než minuta“
    const timeLeft = (ms) => {
        const minutes = Math.max(0, Math.floor(ms / 60000));
        if (minutes < 1) return 'méně než minuta';
        const days = Math.floor(minutes / 1440), hours = Math.floor((minutes % 1440) / 60), mins = minutes % 60;
        if (days) return `${days} d${hours ? ` ${hours} h` : ''}`;
        if (hours) return `${hours} h${mins ? ` ${mins} min` : ''}`;
        return `${mins} min`;
    };
    const parseTime = (value) => { const time = Date.parse(value || ''); return Number.isFinite(time) ? time : null; };

    // --- Mapa: rejstřík, sousedé, regiony, zobrazení bodů z dat témat ---
    const indexes = new WeakMap();
    const indexMap = (data) => {
        if (!data) return null;
        if (indexes.has(data)) return indexes.get(data);
        const byId = new Map(data.t.map(item => [item.id, item]));
        const neighbours = new Map(data.t.map(item => [item.id, new Set(item.nb)]));
        const regionOf = new Map(data.t.map(item => [item.id, item.reg]));
        const regionById = new Map(data.regions.map(region => [region.id, region]));
        const sea = new Set(data.sea.map(([a, b]) => (a < b ? `${a}|${b}` : `${b}|${a}`)));
        const index = { data, byId, neighbours, regionOf, regionById, sea, rings: new Map() };
        indexes.set(data, index);
        return index;
    };
    // Prstence území z cesty SVG (M x y l dx dy … z), pro „bod v území“ a hledání na mapě
    const parseRings = (d) => {
        const rings = [];
        for (const part of String(d || '').split(/z/i)) {
            const match = /^\s*M\s*(-?[\d.]+)[ ,]?(-?[\d.]+)\s*l?([\s\S]*)$/i.exec(part);
            if (!match) continue;
            let x = Number(match[1]), y = Number(match[2]);
            const ring = [[x, y]];
            const numbers = (match[3].match(/-?\d*\.?\d+/g) || []).map(Number);
            for (let i = 0; i + 1 < numbers.length; i += 2) { x += numbers[i]; y += numbers[i + 1]; ring.push([x, y]); }
            if (ring.length >= 3) rings.push(ring);
        }
        return rings;
    };
    const ringsOf = (index, id) => {
        if (!index.rings.has(id)) index.rings.set(id, parseRings((index.byId.get(id) || {}).d));
        return index.rings.get(id);
    };
    const pointInRings = (x, y, rings) => {
        let inside = false;
        for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [xi, yi] = ring[i], [xj, yj] = ring[j];
            if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
    };
    // --- Název území uvnitř území (conquest-ui.js updateDetail) ---
    // Vodorovné úseky uvnitř území na řádku y (pravidlo sudý–lichý, jako pointInRings)
    const spansAt = (rings, y) => {
        const xs = [];
        for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [xi, yi] = ring[i], [xj, yj] = ring[j];
            if ((yi > y) !== (yj > y)) xs.push(xi + (y - yi) * (xj - xi) / (yj - yi));
        }
        xs.sort((a, b) => a - b);
        const spans = [];
        for (let i = 0; i + 1 < xs.length; i += 2) spans.push([xs[i], xs[i + 1]]);
        return spans;
    };
    const crossSpans = (a, b) => {
        const out = [];
        for (const [a0, a1] of a) for (const [b0, b1] of b) { const lo = Math.max(a0, b0), hi = Math.min(a1, b1); if (hi > lo) out.push([lo, hi]); }
        return out;
    };
    // Výška písma nad účařím a pod ním (kurzíva Georgia: velká písmena ~0,72 em, ocásky y, j ~0,22 em) a okraj od hranice
    const LABEL_UP = 0.74, LABEL_DOWN = 0.24, LABEL_PAD = 0.22;
    // Kam dát název velikosti size (jednotky mapy; ratio = šířka textu / velikost písma): pás textu celý uvnitř území, vodorovně
    // co nejblíž středu území (bod a), svisle pod značkami (vlaječka a stavba stojí nad bodem a), když se tam vejde, jinak co nejblíž
    // středu. Bez místa null.
    const labelSpot = (item, rings, ratio, size, marked = false) => {
        const [ax, ay] = item.a;
        const [, top, , bottom] = item.b || [0, ay - 40, 0, ay + 40];
        const width = ratio * size + 2 * LABEL_PAD * size;
        const step = Math.max(0.4, (bottom - top) / 48);
        let best = null;
        for (let y = top + LABEL_UP * size; y <= bottom - LABEL_DOWN * size + 1e-6; y += step) {
            let spans = null;
            for (let k = 0; k <= 4; k++) {
                const line = spansAt(rings, y - LABEL_UP * size + (k / 4) * (LABEL_UP + LABEL_DOWN) * size);
                spans = spans ? crossSpans(spans, line) : line;
                if (!spans.length) break;
            }
            for (const [lo, hi] of spans || []) {
                if (hi - lo < width) continue;
                const x = Math.min(Math.max(ax, lo + width / 2), hi - width / 2);
                const below = y - LABEL_UP * size >= ay + 2;
                const mid = y - (LABEL_UP - LABEL_DOWN) * size / 2;
                // Pod značkami přednost (u území se značkou), pak vzdálenost od středu území
                const score = (marked && !below ? 1e6 : 0) + Math.abs(mid - (marked ? ay + 2 + (LABEL_UP + LABEL_DOWN) * size / 2 : ay)) + Math.abs(x - ax) * 0.5;
                if (!best || score < best.score) best = { x, y, size, score };
            }
        }
        return best ? { x: best.x, y: best.y, size } : null;
    };
    // Největší velikost písma (jednotky mapy), se kterou se název celý vejde do území
    const labelMax = (item, rings, ratio, cap = 80) => {
        let lo = 0, hi = cap;
        if (labelSpot(item, rings, ratio, hi)) return hi;
        for (let i = 0; i < 12; i++) {
            const mid = (lo + hi) / 2;
            if (labelSpot(item, rings, ratio, mid)) lo = mid; else hi = mid;
        }
        return lo;
    };
    // Název velikosti size, když je známá největší velikost, která se vejde (max): do max celý uvnitř, větší (nejmenší čitelná
    // velikost u malého území) na stejném místě se stejným středem – vyčnívá jen co nejméně (hráč si mapu přiblíží)
    const labelAt = (item, rings, ratio, size, max, marked = false) => {
        if (size <= max + 1e-6) {
            const spot = labelSpot(item, rings, ratio, size, marked) || labelSpot(item, rings, ratio, size);
            if (spot) return { ...spot, inside: true };
        }
        const base = max > 0 ? labelSpot(item, rings, ratio, max, marked) || labelSpot(item, rings, ratio, max) : null;
        const [ax, ay] = item.a;
        const center = base ? base.y - (LABEL_UP - LABEL_DOWN) * max / 2 : ay;
        return { x: base ? base.x : ax, y: center + (LABEL_UP - LABEL_DOWN) * size / 2, size, inside: false };
    };
    // Název území: co největší do maxSize (jednotky mapy), ale celý uvnitř; nejméně minSize
    const labelFit = (item, rings, ratio, minSize, maxSize, marked = false) => {
        const max = labelMax(item, rings, ratio, Math.max(maxSize, minSize));
        return labelAt(item, rings, ratio, Math.max(minSize, Math.min(maxSize, max)), max, marked);
    };

    // Zobrazení mapy (Lambertovo azimutální stejnoploché, jako scripts/build-dobyvani.js): [šířka, délka] → [x, y] v jednotkách mapy
    const project = (data, lat, lon) => {
        const RAD = Math.PI / 180;
        const [lat0, lon0] = data.proj.c;
        const sin0 = Math.sin(lat0 * RAD), cos0 = Math.cos(lat0 * RAD);
        const phi = lat * RAD, dl = (((lon - lon0 + 540) % 360) - 180) * RAD;
        const k = Math.sqrt(2 / Math.max(1e-12, 1 + sin0 * Math.sin(phi) + cos0 * Math.cos(phi) * Math.cos(dl)));
        const x = k * Math.cos(phi) * Math.sin(dl), y = k * (cos0 * Math.sin(phi) - sin0 * Math.cos(phi) * Math.cos(dl));
        return [(x - data.proj.x0) * data.proj.k, (data.proj.y1 - y) * data.proj.k];
    };
    // Území, ve kterém leží bod mapy (x, y), nebo null
    const territoryAtPoint = (data, x, y) => {
        const index = indexMap(data);
        for (const item of data.t) {
            const [x0, y0, x1, y1] = item.b;
            if (x < x0 || x > x1 || y < y0 || y > y1) continue;
            if (pointInRings(x, y, ringsOf(index, item.id))) return item.id;
        }
        return null;
    };
    // Území, ve kterém leží bod (šířka, délka), nebo null
    const territoryAt = (data, lat, lon) => { const [x, y] = project(data, lat, lon); return territoryAtPoint(data, x, y); };
    const isAdjacent = (data, a, b) => { const index = indexMap(data); return Boolean(index && index.neighbours.get(a) && index.neighbours.get(a).has(b)); };

    // --- Stav hry (ze serveru) jako pohled: hráči s barvami, území, sousedé, regiony, body, pořadí ---
    // state = conquest_state; data = mapa; meId = přihlášený hráč
    const viewOf = (state, data, meId) => {
        const index = indexMap(data);
        const players = (state.players || []).map(player => ({ ...player, color: colorOf(player.flag_color), emblemId: emblemOf(player.emblem).id }));
        const bySeat = new Map(players.map(player => [player.seat, player]));
        const byId = new Map(players.map(player => [player.id, player]));
        const me = players.find(player => player.me || player.id === meId) || null;
        const owners = new Map();
        // s = konec ochrany po Ankhu vzkříšení (blok 39, čas serveru; jen dokud trvá)
        // b = stavba (blok 41: 'wall' opevnění, 'tower' strážní věž, 'mine' důl); starší databáze ji nepošle: opevnění podle úrovně
        for (const row of state.territories || []) owners.set(row.t, { owner: row.o || null, level: row.l || 0, home: Boolean(row.h), treasure: Boolean(row.p), shield: row.s || null,
            building: row.h ? null : BUILDING_KINDS.includes(row.b) ? row.b : (row.l > 0 ? 'wall' : null) });
        const ownerOf = (id) => (owners.get(id) || {}).owner || null;
        // Celé regiony podle hráčů
        const regionsOf = (playerId) => data.regions.filter(region => region.t.every(id => ownerOf(id) === playerId)).map(region => region.id);
        const territoriesOf = (playerId) => data.t.filter(item => ownerOf(item.id) === playerId).map(item => item.id);
        // Body: území, důl +1 (blok 41), celý region +2
        const minesOf = (playerId) => territoriesOf(playerId).filter(id => owners.get(id).building === 'mine').length;
        const scoreOf = (playerId) => territoriesOf(playerId).length + MINE_POINTS * minesOf(playerId) + REGION_POINTS * regionsOf(playerId).length;
        const mine = me ? new Set(territoriesOf(me.id)) : new Set();
        const targets = new Set();
        for (const id of mine) for (const next of index.neighbours.get(id) || []) if (!mine.has(next)) targets.add(next);
        const ranking = rank(players.map(player => ({ ...player, score: Number.isFinite(player.score) ? player.score : scoreOf(player.id) })));
        // Otevřené bitvy o území (blok 25; conquest_state a conquest_pulse: sieges). battles = databáze bitvy umí (jinak útok postaru).
        const sieges = new Map((Array.isArray(state.sieges) ? state.sieges : []).filter(siege => siege && siege.status !== 'resolved' && index.byId.has(siege.territory)).map(siege => [siege.territory, siege]));
        const running = state.status === 'running';
        return { state, data, index, players, bySeat, byId, me, owners, ownerOf, regionsOf, territoriesOf, minesOf, scoreOf, mine, targets, ranking, sieges, battles: Array.isArray(state.sieges),
            running, finished: state.status === 'finished', budget: state.budget || null, offset: 0,
            ruins: running ? ruinsOf(state, owners, byId) : new Map(), monument: state.status === 'finished' ? monumentOf(state, ranking) : null };
    };
    // --- Stavby na území a ozdoby (blok 41, docs/DOBYVANI-STAVBY.md) ---
    const BUILDING_KINDS = ['wall', 'tower', 'mine'];
    // Důl: území s dolem má na konci hry 2 body místo 1
    const MINE_POINTS = 1;
    // Zříceniny: území, kde v tomto kole padlo opevnění nebo strážní věž (tahy kola s b 'wall'/'tower') a od té doby na něm nic nestojí.
    // Mapa { území: sada hradů toho, komu stavba padla } (zřícenina v jeho stylu)
    const ruinsOf = (state, owners, byId) => {
        const period = state.budget && Number.isInteger(state.budget.period) ? state.budget.period : null;
        const ruins = new Map();
        if (period === null) return ruins;
        for (const move of state.moves || []) {
            if (move.n !== period || !['wall', 'tower'].includes(move.b) || !['capture', 'breach', 'respawn'].includes(move.r)) continue;
            if (move.r === 'breach' && move.l > 0) continue;
            const info = owners.get(move.t);
            if (!info || info.home || info.building) continue;
            ruins.set(move.t, (byId.get(move.v) || {}).castle || null);
        }
        return ruins;
    };
    // Pomník vítěze: domovské území hráče na 1. místě (dohraná hra), pokud ho drží; jinak null
    const monumentOf = (state, ranking) => {
        const winner = ranking.find(player => player.place === 1);
        if (!winner) return null;
        const home = (state.territories || []).find(row => row.h && row.o === winner.id);
        return home ? { t: home.t, owner: winner } : null;
    };
    // Co jde na vlastním území postavit (Postavit): Opevnit (Palisáda), Strážní věž, Důl; effect = jednořádkový účinek do listu území
    const BUILD_OPTIONS = [
        { id: 'fortify', icon: 'palisade', name: 'Palisáda', effect: 'Útok ji jen pobourá' },
        { id: 'tower', icon: 'tower', name: 'Strážní věž', effect: 'Bráníš i zdaleka' },
        { id: 'mine', icon: 'mine', name: 'Důl', effect: '2 body místo 1' }
    ];
    const BUILDING_NAMES = { tower: 'Strážní věž', mine: 'Důl' };
    // Databáze stavby zná (blok 41: území ve stavu hry mají b), jinak jen opevnění postaru
    const buildsOn = (view) => Boolean(view && view.state && Array.isArray(view.state.territories) && view.state.territories.some(row => row && 'b' in row));
    // --- Ankh vzkříšení (blok 39) ---
    // Databáze Ankh vzkříšení zná (stav hry má items.can_revive); jinak se hráč bez území vrátí sám (Návrat do hry do schématu 38)
    const reviveOn = (view) => Boolean(view && view.state && view.state.items && typeof view.state.items.can_revive === 'boolean');
    // Hráč běžící hry, kterému nezbylo žádné území
    const outOfGame = (view) => Boolean(view && view.running && view.me && view.mine.size === 0);
    // Kolik ms ještě trvá ochrana území po Ankhu vzkříšení (≤ 0 = netrvá); view.offset = čas serveru − čas zařízení (conquest-ui.js)
    const shieldLeft = (view, id, now = Date.now()) => {
        const info = view.owners.get(id);
        const until = info && info.owner ? parseTime(info.shield) : null;
        return until === null ? 0 : until - (view.offset || 0) - now;
    };
    const shieldSeconds = (ms) => Math.max(1, Math.ceil(ms / 1000));
    // Proč na území Ankh vzkříšení nejde (stejná pravidla jako server conquest_revive_targets a conquest_use_revive), nebo '' když jde
    const reviveWhy = (view, id, now = Date.now()) => {
        const info = view.owners.get(id);
        if (!info) return 'Tohle území na mapě není.';
        if (view.sieges && view.sieges.has(id)) return 'Na území právě probíhá bitva. Vyber jiné.';
        if (!info.owner) return '';
        if (view.me && info.owner === view.me.id) return 'Tohle území už je tvoje.';
        if (info.home) return 'Domovský hrad Ankhem vzkříšení vzít nejde. Vyber volné nebo neopevněné území.';
        if (info.level > 0) return 'Opevněné území Ankhem vzkříšení vzít nejde. Vyber volné nebo neopevněné území.';
        const left = shieldLeft(view, id, now);
        if (left > 0) return `Území je chráněné po vzkříšení ještě ${shieldSeconds(left)} s.`;
        return '';
    };
    // Území, na která jde teď Ankh vzkříšení použít (neutrální, nebo cizí neopevněné mimo domovské hrady, bitvy a chráněná území)
    const reviveTargets = (view, now = Date.now()) => new Set(view.data.t.map(item => item.id).filter(id => !reviveWhy(view, id, now)));
    // Pořadí: body, při shodě dřív dosažené (score_at), místa se sdílí při úplné shodě; hráči bez bodů (bez území, blok 39) podle toho,
    // kdo vydržel déle (o poslední území přišel později). Po konci hry platí místo ze serveru (place): conquest_finish při stejných bodech
    // i čase rozhodne podle vyhraných bitev (schéma 109)
    const rank = (players) => {
        const at = (player) => { const time = parseTime(player.score_at) ?? Infinity; return player.score > 0 ? time : (time === Infinity ? Infinity : -time); };
        const sorted = [...players].sort((a, b) => (a.place && b.place ? a.place - b.place : 0) || b.score - a.score || at(a) - at(b) || a.seat - b.seat);
        return sorted.map(player => ({ ...player, place: player.place || 1 + sorted.filter(other => other.score > player.score || (other.score === player.score && at(other) < at(player))).length }));
    };
    // Zdroje útoku: moje území sousedící s cílem, nejbližší (podle bodu popisku) první
    const sourcesFor = (view, target) => {
        const item = view.index.byId.get(target);
        if (!item) return [];
        return [...view.mine].filter(id => view.index.neighbours.get(id).has(target))
            .map(id => ({ id, d: Math.hypot(view.index.byId.get(id).a[0] - item.a[0], view.index.byId.get(id).a[1] - item.a[1]) }))
            .sort((a, b) => a.d - b.d).map(entry => entry.id);
    };
    // Co jde s územím udělat: { attack, fortify, reason }
    const actionsFor = (view, id) => {
        const info = view.owners.get(id) || { owner: null, level: 0, home: false };
        const left = view.budget ? view.budget.left : 0;
        if (!view.running || !view.me) return { attack: false, fortify: false, reason: view.finished ? 'Hra skončila.' : '' };
        // Obléhané území: majitel ho neopevní, ostatní se jen přidají do bitvy (okno bitvy v sheetHtml)
        if (view.sieges && view.sieges.has(id)) return { attack: false, fortify: false, siege: true, reason: info.owner === view.me.id ? (info.home || !buildsOn(view) ? 'Obléhané území teď nejde opevnit.' : 'Na obléhaném území teď stavět nejde.') : '' };
        if (info.owner === view.me.id) {
            // Strážní věž a důl (blok 41) jsou jednoúrovňové a na území patří jen jedna stavba
            if (!info.home && BUILDING_NAMES[info.building]) return { attack: false, fortify: false, reason: `Na území stojí ${BUILDING_NAMES[info.building] === 'Důl' ? 'důl' : 'strážní věž'}. Na jedno území patří jen jedna stavba.` };
            const max = maxLevel(info.home);
            if (info.level >= max) return { attack: false, fortify: false, reason: info.home ? 'Domovské území je opevněné naplno (Pevnost).' : 'Území je opevněné naplno (Hradba). Pevnost jde postavit jen na domovském území.' };
            // Území bez stavby mimo domov: Postavit (Palisáda, Strážní věž, Důl), jinak jen opevnit o úroveň
            const build = !info.home && !info.building && buildsOn(view);
            return { attack: false, fortify: left > 0 && !build, ...(left > 0 && build ? { build: true } : {}), reason: left > 0 ? '' : 'Tahy na tohle období už nemáš.', ...(left > 0 ? {} : { spent: true }) };
        }
        if (!view.targets.has(id)) {
            if (view.mine.size) return { attack: false, fortify: false, reason: 'Útočit jde jen na území, které sousedí s tvým.' };
            // Bez území: do schématu 38 Návrat do hry v dalším období, od bloku 39 jen Ankhem vzkříšení
            if (!reviveOn(view)) return { attack: false, fortify: false, reason: 'Nemáš žádné území. V dalším období dostaneš nové.' };
            return { attack: false, fortify: false, out: true, reason: view.state.items.can_revive ? 'Všechna tvá území padla. Vrať se do hry pomůckou Ankh vzkříšení.'
                : view.state.items.revive ? `Všechna tvá území padla. ${view.state.items.revive_block || 'Ankh vzkříšení teď použít nejde.'}` : 'Všechna tvá území padla. Bez Ankhu vzkříšení hru už jen sleduješ.' };
        }
        // Chráněné území po Ankhu vzkříšení (blok 39): 60 s na něj nikdo nezaútočí
        const shielded = shieldLeft(view, id);
        if (shielded > 0) return { attack: false, fortify: false, shielded: true, reason: `Území je chráněné po vzkříšení ještě ${shieldSeconds(shielded)} s.` };
        return { attack: left > 0, fortify: false, reason: left > 0 ? '' : 'Tahy na tohle období už nemáš.', ...(left > 0 ? {} : { spent: true }) };
    };

    // --- Otázky o území (4 možnosti, jedna správná) ---
    // topics = { zemepis, vlajky, architektura, historie, literatura, hudba, umeni, film, sport, fyzika, chemie, biologie, mytologie }
    // (pole položek z data/<téma>.json; chybějící téma znamená jen méně druhů otázek). Tah se ptá ve formách (FORMS níž: otázky
    // Mudrlanta o položkách území, mapa, odhad, vlajka, hlavní město, soused); položky území dávají rodiny (FAMILIES), ze kterých jsou
    // i vztahové otázky („Která z těchto staveb stojí ve Francii?“, záloha). Rodina patří do oboru (DOMAINS): zeměpis (hlavní město,
    // vlajka nebo znak, soused, mapa, místa podle druhu, řeky, regiony, čísla), historie (panovníci, osobnosti politiky, historické
    // osobnosti, bitvy, události), kultura (literatura, hudba, opery, výtvarné umění, sochy, architekti, film, herectví), věda (fyzika,
    // astronomie, chemie, vynálezy), sport (sportovci, kluby, sportoviště, olympiády) a příroda s mytologií (plemena psů podle původu,
    // postavy mytologií, které k území jednoznačně patří).
    // Rodina pro otázku jako by se losovala napřed podle oboru (podle podílu v DOMAINS) a pak v něm (podle vah): obor, který pro území nejde,
    // svůj podíl předá ostatním a žádná rodina nedostane víc než FAMILY_CAP otázek území (zbytek připadne ostatním).
    // Obtížnost roste s úrovní opevnění cíle (0–3): nízko známější položky a nesprávné možnosti z dálky, výš méně známé a z okolí.
    // Známost: na úrovni 0–1 jsou odpověď i nesprávné možnosti známé (k = 1), výš i méně známé, ale nikdy pro znalce (x = 1);
    // rodina mimo zeměpis, která pro území nemá dost známých odpovědí (minKnown), se pro ně neptá vůbec (ani výš). Místa jsou
    // mírnější (lenient u factReady): území bez známé řeky nebo hory dostane nejznámější ze svých.
    // Jednoznačnost: nesprávná možnost vazbu nesplňuje (ani dvojí národností, řekou přes víc států, popisem, který cíl zmiňuje),
    // stejně pojmenované položky se vyřadí a odpověď neprozradí název území, jeho hlavní ani krajské město.
    // Náhled z Commons ve standardní šířce (jinou šířku Wikimedia odmítne); fallback = původní soubor, když náhled nejde
    const THUMB = 250;
    const flagUrl = (fl, width = THUMB) => (fl && core && core.commonsPhotoUrl ? core.commonsPhotoUrl(fl[0], fl[1], width) : '');
    const flagFallback = (fl) => (fl && core && core.commonsFileUrl ? core.commonsFileUrl(fl[0], fl[1]) : '');
    const isKraje = (data) => Boolean(MAP_BY_ID[data.id] && MAP_BY_ID[data.id].kraje);
    const chainApi = () => { try { return (chainModule && chainModule()) || null; } catch (error) { return null; } };
    const countryWords = (name) => { const api = chainApi(); return (api && api.COUNTRY_WORDS && api.COUNTRY_WORDS[name]) || null; };
    const nationalitiesIn = (text) => { const api = chainApi(); return api && api.nationalitiesIn ? api.nationalitiesIn(text) : []; };
    // Tvary názvu území v otázce: in „ve Francii“ / „v Jihočeském kraji“, from „z Francie“, of 2. pád „Francie“, adj kmen přídavného
    // jména „francouzsk“ (jen státy z tabulky chain.js), with 7. pád se „s“ („se Středočeským krajem“, „se státem Mali“)
    const ZE = /^[sSzZšŠžŽ][^aáeéěiíoóuúůyý]/;
    // Státy, které tabulka chain.js nemá, a 7. pád všech států (conquest-otazky.js)
    const withPhrase = (item) => {
        if (!item.loc) return Otazky.WITH[item.n] || `se státem ${item.n}`;
        if (item.n === 'Praha') return 's Prahou';
        if (/^Kraj /.test(item.n)) return `s Krajem ${item.n.slice(5)}`;
        const adjective = item.n.split(' ')[0].replace(/ý$/, 'ým');
        return `${ZE.test(adjective) ? 'se' : 's'} ${adjective} krajem`;
    };
    const formsOf = (item) => {
        if (item.loc) { const of = item.gen || item.n; return { in: item.loc, of, from: `${ZE.test(of) ? 'ze' : 'z'} ${of}`, adj: '', with: withPhrase(item) }; }
        const words = Otazky.FROM_IN[item.n] || countryWords(item.n);
        if (words) return { in: words[1], from: words[0], of: words[0].replace(/^ze? /, ''), adj: words[2] || '', with: withPhrase(item) };
        return { in: `ve státě ${item.n}`, from: `ze státu ${item.n}`, of: `státu ${item.n}`, adj: '', with: withPhrase(item) };
    };
    const inPhrase = (item) => formsOf(item).in;
    const verbHas = (item) => (item.g === 'p' ? 'mají' : 'má');

    // --- Prozrazení odpovědi a zmínky v popisu ---
    const namePlain = (text) => (core && core.normalizeAnswer ? core.normalizeAnswer(text) : String(text).toLowerCase());
    const distinctLabels = (choices) => new Set(choices.map(choice => namePlain(choice.label))).size === choices.length;
    const revealCache = new Map();
    const memo = (key, compute) => { if (!revealCache.has(key)) revealCache.set(key, compute()); return revealCache.get(key); };
    // Jméno v textu i skloněné nebo jako přídavné jméno (core.censorName); rychlé síto: text obsahuje začátek některého slova jména
    const revealsName = (text, name) => Boolean(text && name) && memo(`n\u0001${text}\u0001${name}`, () => {
        const folded = namePlain(text);
        if (!namePlain(name).split(' ').filter(word => word.length >= 3).some(word => folded.includes(word.slice(0, 3)))) return false;
        return Boolean(core && core.censorName) && core.censorName(String(text), String(name)).includes('[***]');
    });
    // Stejný začátek slova (Lucemburk – Lucembursko, Plzeň – Plzeňský kraj): aspoň 5 písmen, kratší slovo celé; nebo slovo
    // názvu uvnitř jiného slova (Antilibanon – Libanon); obecná slova ne
    const GENERIC_WORDS = new Set(['kraj', 'kraje', 'republika', 'demokraticka', 'spojene', 'staty', 'americke', 'kralovstvi', 'severni', 'jizni', 'vychodni', 'zapadni',
        'stredni', 'nova', 'novy', 'nove', 'velka', 'velky', 'rovnikova', 'arabske', 'emiraty', 'ostrovy', 'svaty', 'svata', 'ceske', 'cesky', 'ceska', 'horni', 'dolni',
        'mala', 'maly', 'male', 'stara', 'stary', 'stare']);
    const wordsOf = (text) => namePlain(text).split(/[^a-z0-9]+/).filter(word => word.length >= 4 && !GENERIC_WORDS.has(word));
    const prefixLength = (a, b) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };
    const stemHit = (text, name) => {
        const names = wordsOf(name);
        return names.length > 0 && wordsOf(text).some(a => names.some(b => prefixLength(a, b) >= Math.min(5, a.length, b.length) || (b.length >= 5 && a.includes(b))));
    };
    // Další názvy států v názvech míst, klubů a osobností (původní jazyk, části státu)
    const TERRITORY_ALIASES = {
        Q974: ['Kongo'], Q971: ['Kongo'], Q96: ['México', 'Mexico'], Q30: ['USA', 'Amerika', 'America', 'American'], Q145: ['Británie', 'Britain', 'British', 'Anglie', 'England', 'English', 'Skotsko', 'Scotland', 'Wales', 'Severní Irsko', 'UK'],
        Q183: ['Deutschland', 'Deutsch', 'German', 'Germany'], Q142: ['France', 'French'], Q38: ['Italia', 'Italy', 'Italian'], Q29: ['España', 'Spain', 'Spanish'], Q55: ['Holandsko', 'Holland', 'Netherlands', 'Nederland', 'Dutch'],
        Q36: ['Polska', 'Poland', 'Polish'], Q213: ['Čechy', 'Morava', 'Czech', 'Bohemia', 'Československo'], Q214: ['Slovakia', 'Slovak', 'Československo'], Q40: ['Österreich', 'Austria'], Q28: ['Magyar', 'Hungary', 'Uhry'],
        Q159: ['Russia', 'Rossija'], Q212: ['Ukraine'], Q41: ['Hellas', 'Greece', 'Hellenic'], Q43: ['Türkiye', 'Turkey'], Q17: ['Japan', 'Nippon'], Q148: ['China'], Q668: ['India', 'Bhárat'], Q16: ['Canada'], Q155: ['Brasil', 'Brazil'],
        Q39: ['Swiss', 'Suisse', 'Schweiz', 'Helvetia'], Q31: ['Belgique', 'België'], Q20: ['Norge', 'Norway'], Q34: ['Sverige', 'Sweden', 'Swedish'], Q35: ['Danmark', 'Denmark', 'Danish'], Q33: ['Suomi', 'Finland'],
        Q189: ['Iceland'], Q27: ['Ireland', 'Éire', 'Irish'], Q884: ['Korea'], Q423: ['Korea'], Q865: ['Taiwan'], Q1246: ['Kosova'], Q225: ['Bosna', 'Hercegovina'], Q236: ['Montenegro'], Q221: ['Makedonie', 'Macedonia']
    };
    // Původní názvy hlavních měst (Paris Saint-Germain, Wiener Staatsoper)
    const CAPITAL_FORMS = { 'Paříž': ['Paris'], 'Řím': ['Roma', 'Rome'], 'Vídeň': ['Wien', 'Vienna', 'Wiener'], 'Londýn': ['London'], 'Lisabon': ['Lisboa', 'Lisbon'], 'Kodaň': ['København', 'Copenhagen'],
        'Moskva': ['Moscow'], 'Varšava': ['Warszawa', 'Warsaw'], 'Bělehrad': ['Beograd', 'Belgrade'], 'Záhřeb': ['Zagreb'], 'Athény': ['Athens', 'Athína'], 'Kyjev': ['Kyiv', 'Kiev'],
        'Bukurešť': ['București', 'Bucharest'], 'Budapešť': ['Budapest'], 'Praha': ['Prague', 'Prag'], 'Brusel': ['Bruxelles', 'Brussel', 'Brussels'], 'Peking': ['Beijing'], 'Soul': ['Seoul'],
        'Tokio': ['Tokyo'], 'Ciudad de México': ['Mexico City'], 'Washington, D.C.': ['Washington'], 'Káhira': ['Cairo'], 'Havana': ['La Habana'], 'Bogotá': ['Bogota'] };
    // Názvy, které odpověď prozradí: název území (i jinak), hlavní nebo krajské město, národnost
    const territoryNames = (item) => [item.n, ...(TERRITORY_ALIASES[item.id] || [])];
    const capitalNames = (item, pools) => { const capital = item.loc ? item.seat : pools.capitals.get(item.id); return capital ? [capital, ...(CAPITAL_FORMS[capital] || [])] : []; };
    const hitsAny = (label, names) => names.some(name => revealsName(label, name) || stemHit(label, name));
    const revealsTerritory = (label, item, pools) => memo(`t\u0001${label}\u0001${item.id}`, () =>
        hitsAny(label, territoryNames(item)) || hitsAny(label, capitalNames(item, pools)) || nationalitiesIn(label).includes(item.n));
    // Popis položky zmiňuje území („řeka v Indii a Bangladéši“)
    const mentions = (text, item) => Boolean(text) && memo(`m\u0001${text}\u0001${item.id}`, () =>
        territoryNames(item).some(name => revealsName(text, name)) || nationalitiesIn(text).includes(item.n));
    // Název připomíná jiné území mapy („Britská Kolumbie“, „Makedonie“): u regionů a ostrovů by mátl
    const revealsOther = (label, home, data, pools) => data.t.some(other => !home.includes(other.id) && revealsTerritory(label, other, pools));

    // --- Státy z dat témat: země osobností a děl (f.land), historické státy pro vyloučení z nesprávných možností ---
    const SOVIET = ['Q159', 'Q212', 'Q184', 'Q217', 'Q211', 'Q37', 'Q191', 'Q230', 'Q399', 'Q227', 'Q232', 'Q265', 'Q874', 'Q863', 'Q813'];
    const YUGOSLAV = ['Q403', 'Q224', 'Q215', 'Q225', 'Q236', 'Q221', 'Q1246'];
    const HABSBURG = ['Q40', 'Q28', 'Q213', 'Q214', 'Q215', 'Q224', 'Q225', 'Q36', 'Q212', 'Q218', 'Q38', 'Q403'];
    // Země, která je dnešním státem (část státu, starší název téhož státu)
    // (německé země a italské státy celé uvnitř dnešního Německa a Itálie: Württembersko, Bavorsko, Toskánsko, Florencie…)
    const CLEAN_LANDS = { USA: 'Q30', Anglie: 'Q145', Skotsko: 'Q145', Wales: 'Q145', 'Severní Irsko': 'Q145', 'Království Velké Británie': 'Q145', 'Západní Německo': 'Q183',
        'Německá demokratická republika': 'Q183', 'Italské království': 'Q38', 'Nizozemské království': 'Q55', 'Rumunské království': 'Q218', 'Protektorát Čechy a Morava': 'Q213',
        'Württemberské království': 'Q183', 'Bavorské království': 'Q183', 'Saské království': 'Q183', 'Hesenské velkovévodství': 'Q183', 'Hesensko-Kasselsko': 'Q183', Hamburk: 'Q183',
        'Sasko-výmarsko-eisenašské vévodství': 'Q183', 'Toskánské velkovévodství': 'Q38', 'Florentská republika': 'Q38', Florencie: 'Q38', 'Neapolské království': 'Q38', 'Sicilské království': 'Q38',
        'Spojené provincie nizozemské': 'Q55', 'Gdaňsk': 'Q36', 'starověký Egypt': 'Q79', 'Ptolemaiovský Egypt': 'Q79' };
    // Historický stát → dnešní státy na jeho území (osobnost, dílo nebo olympiáda s ním nesmí být nesprávnou možností žádného z nich);
    // osobnost z historického státu pochází z dnešního státu, jen když ho potvrdí jediná národnost v popisu (Bismarck: Pruské
    // království a „německý politik“ = z Německa), jinak správnou odpovědí není
    const HRE = ['Q183', 'Q40', 'Q213', 'Q39', 'Q31', 'Q55', 'Q32', 'Q38', 'Q142', 'Q36', 'Q215', 'Q224'];
    const HISTORIC_LANDS = {
        'Československo': ['Q213', 'Q214'], 'Sovětský svaz': SOVIET, 'Ruské impérium': [...SOVIET, 'Q33', 'Q36'], 'Ruské carství': SOVIET, 'Ruská sovětská federativní socialistická republika': ['Q159'],
        'Jugoslávie': YUGOSLAV, 'Socialistická federativní republika Jugoslávie': YUGOSLAV, 'Srbsko a Černá Hora': ['Q403', 'Q236', 'Q1246'], 'Rakousko-Uhersko': HABSBURG, 'Rakouské císařství': HABSBURG,
        'Habsburská monarchie': [...HABSBURG, 'Q29', 'Q31', 'Q55'], 'Předlitavsko': ['Q40', 'Q213', 'Q215', 'Q36', 'Q212', 'Q38'], 'Pruské království': ['Q183', 'Q36', 'Q159', 'Q37'],
        'Německé císařství': ['Q183', 'Q36', 'Q142', 'Q35', 'Q159'], 'nacistické Německo': ['Q183', 'Q40', 'Q36', 'Q213'], 'Spojené království Velké Británie a Irska': ['Q145', 'Q27'],
        'Britské impérium': ['Q145'], 'Anglické království': ['Q145'], 'Skotské království': ['Q145'], 'Flandry': ['Q31', 'Q55', 'Q142'], 'Vlámsko': ['Q31'], 'Starověké Řecko': ['Q41'],
        'Starověký Řím': ['Q38'], 'starověký Řím': ['Q38'], 'České království': ['Q213'], 'Francouzské království': ['Q142'], 'Portugalské království': ['Q45'],
        // Dánsko-norské království, Skåne a Island patřily k Dánsku
        'Dánské království': ['Q35', 'Q20', 'Q34', 'Q189'], 'Výmarská republika': ['Q183', 'Q36', 'Q159', 'Q37'], 'Německá říše': ['Q183', 'Q36', 'Q142', 'Q35', 'Q159', 'Q37', 'Q40', 'Q213'],
        'Svatá říše římská': HRE, 'Rýnský spolek': ['Q183', 'Q36'], 'Saské kurfiřtství': ['Q183', 'Q36'], 'Papežský stát': ['Q38', 'Q142'], 'Milánské vévodství': ['Q38', 'Q39'],
        'Benátská republika': ['Q38', 'Q224', 'Q215', 'Q236', 'Q41', 'Q229'], 'Janovská republika': ['Q38', 'Q142'], 'Habsburské Nizozemí': ['Q31', 'Q32', 'Q55', 'Q142'],
        'Polské království': ['Q36', 'Q37', 'Q184', 'Q212'], 'Polsko-litevská unie': ['Q36', 'Q37', 'Q184', 'Q212', 'Q211', 'Q159'], 'Syrakusy': ['Q38', 'Q41'], 'Athény': ['Q41'],
        'Britská Indie': ['Q668', 'Q843', 'Q902', 'Q836'], 'Čínská republika': ['Q148', 'Q865', 'Q711'], Persie: ['Q794', 'Q889', 'Q863', 'Q265', 'Q874'],
        // Čínské dynastie (čínský císař z dynastie Čching = v čele Číny; mongolský chán dynastie Jüan ne)
        'Čching': ['Q148', 'Q711', 'Q865'], 'Jüan': ['Q148', 'Q711'], 'Čchin': ['Q148'], 'Ming': ['Q148'], 'Chan': ['Q148'], 'Tchang': ['Q148'], 'Sung': ['Q148']
    };
    // Města, u kterých „ve státě“ není samozřejmé (zámořská území, zvláštní správní oblasti; jako chain.js)
    const SKIP_CITIES = new Set(['Gibraltar', 'Hongkong', 'Macao', 'Nuuk', 'Ciudad de la Paz']);
    // Sporná území (komu patří, záleží na tom, koho se ptáte): ani správnou, ani nesprávnou možností
    const DISPUTED = /Krym|Kuril|Golan|Kašmír|Senkak|Spratl|Paracel|Falkland|Malvín|Abcház|Osetie|Karabach|Podněstř|Západní Sahar|Essequib|Esequib|Aksai|Arunáčal|Gibraltar|Tchaj-wan|Ajún|Dachla|Smara|Sevastopol|Simferopol|Jalta|Kerč/i;
    // Státy, kde „hlavní město“ není jednoznačné (víc hlavních měst, sídlo vlády jinde, sporné; jako chain.js)
    const UNCLEAR_CAPITAL = new Set(['Jihoafrická republika', 'Bolívie', 'Izrael', 'Srí Lanka', 'Pobřeží slonoviny', 'Benin', 'Tanzanie', 'Burundi', 'Malajsie', 'Nizozemsko', 'Svazijsko', 'Rovníková Guinea']);
    // Obecné názvy staveb, které stojí v mnoha městech (Národní divadlo, Stará radnice, Olympijský stadion) a zasvěcení bez místa
    // (Kostel svatého Jakuba, Notre-Dame): nejde poznat, který je myšlen
    const GENERIC_LABEL = /^(?:Národní|Olympijsk\p{L}*|Městsk\p{L}*|Centrální|Hlavní|Královsk\p{L}*|Státní|Velk\p{L}*|Nov\p{L}*|Star\p{L}*|Zimní|Letní|Sportovní|Fotbalov\p{L}*|Biskupsk\p{L}*|Arcibiskupsk\p{L}*|Prezidentsk\p{L}*)(?:\s+[\p{Ll}\d][\p{L}\d-]*)+$/u;
    const DEDICATION = /(?:^|\s)(?:svat\p{L}*|sv\.|Panny Marie|Nejsvětější\p{L}*|Notre[- ]Dame|Santa|San|Saint|Sainte|St\.|Nanebevzetí|Narození|Božího|Matky Boží)(?:\s|$)/u;
    const PLACE_IN_NAME = /\s(?:v|ve|na|u|nad|pod|při)\s/;
    const genericBuilding = (label) => GENERIC_LABEL.test(label) || (DEDICATION.test(label) && !PLACE_IN_NAME.test(label));
    // Dvojí národnost v popisu („kanadsko-srílanský prozaik“, „polsko-česká zpěvačka“): tabulka kmenů ji nemusí poznat celou
    const COMPOUND_NATION = /\p{L}{3,}(?:sko|cko|ko)-\p{L}{3,}/u;
    // Regiony se španělským členem nebo světcem (La Libertad, San Martín, Santa Cruz) mívají jmenovce v sousedních státech
    const COMMON_REGION_NAME = /^(?:San|Santa|Santo|São|La|El|Los|Las)\s/;
    // Olympiády, které se konaly i jinde, než říkají data (jezdecké soutěže LOH 1956 ve Stockholmu)
    const GAMES_ALSO = { 'Letní olympijské hry 1956': ['Q34'] };
    // Druhy z dat témat pro rodiny míst
    const SKIP_BUILDING_TYPES = new Set(['archeologická lokalita', 'starověké město', 'náměstí', 'posvátné místo', 'průplav', 'ulice', 'park', 'zahrada', 'kromlech']);
    const CASTLE_TYPES = /^(?:hrad|zámek|zřícenina hradu|skalní hrad|tvrz|hrádek|zámeček|lovecký zámek|vodní hrad|vodní tvrz)$/;
    const LAKE_TYPES = new Set(['jezero', 'přehradní nádrž', 'rybník']);
    const ISLAND_TYPES = new Set(['ostrov', 'souostroví']);
    const PAINT_TYPES = new Set(['obraz', 'freska', 'triptych', 'oltářní obraz', 'nástěnná malba']);
    const OPERA_TYPES = new Set(['opera', 'opereta']);
    // Vynálezy, které patří i k jinému státu, než mají v datech (Fermiho reaktor: Ital v Chicagu): správnou odpovědí nejsou
    // a nesprávnou ani pro ten stát
    const INVENTION_ALSO = { 'Jaderný reaktor': ['Q30'] };
    // Druhy panovníků, které stát potvrdí samy (faraon = v čele Egypta; perští králové s druhem faraon mají v datech Persii)
    const RULER_TITLES = { faraon: 'Q79', faraonka: 'Q79' };
    const EMPEROR = /(?:^|[^\p{L}])(?:císař\p{L}*|imperátor\p{L}*|car|carevna)(?:[^\p{L}]|$)/iu;
    const TOPIC_IDS = ['zemepis', 'vlajky', 'architektura', 'historie', 'literatura', 'hudba', 'umeni', 'film', 'sport', 'fyzika', 'chemie', 'biologie', 'mytologie'];
    // Osobnost politiky z Historie: státník, nebo osobnost s druhem politik či revolucionář a politikou v popisu (Dante je
    // v datech „politik“, ale popis říká „italský básník“: zůstane mezi historickými osobnostmi)
    const POLITICS = /politi|státní|diplomat|revolucion|prezident|premiér|kancléř|ministr|diktátor/i;
    // Manželky a manželé panovníků („francouzská císařovna“ Marie Luisa z Vídně, „norská královna“ Maud z Londýna): titul není
    // původ (historické osobnosti a politika) ani vláda (u panovníků jen výslovná manželka nebo choť)
    const CONSORT = /manžel|choť|chotí|provdan|vévodkyn|princezn|kněžn|arcivévodkyn|hraběnk|císařovn|carevn|královn/i;
    const SPOUSE = /manžel|choť|chotí/i;
    const isPolitician = (item) => item.c === 'statnik' || (item.c === 'osobnost' && /^(?:politik|revolucionář|diplomat)$/.test(item.ty || '') && POLITICS.test(item.d || ''));
    // Známé osobnosti narozené jinde, než říká jejich národnost v datech (Rilke a Stifter z Čech, Tesla z dnešního Chorvatska,
    // Lagrange z Turína): patří ke dvěma zemím, takže nejsou správnou odpovědí ani nesprávnou možností pro žádnou z nich
    const PERSON_ALSO = { 'Rainer Maria Rilke': ['Q213'], 'Adalbert Stifter': ['Q213'], 'Nikola Tesla': ['Q224'], 'Joseph-Louis Lagrange': ['Q38'] };
    // Osobnosti podle oboru: rodina, téma, kategorie, výběr; confirm = správnou ani nesprávnou možností jen s národností v popisu
    // (u historických osobností bývá v datech země úmrtí nebo exilu: Trockij „z Mexika“)
    const PEOPLE = [
        ['writer', 'literatura', ['spisovatele']], ['musician', 'hudba', ['skladatele', 'hudebnici']], ['band', 'hudba', ['kapely']],
        ['artist', 'umeni', ['umelci', 'fotografove', 'ilustratori']], ['architect', 'architektura', ['architekti']], ['filmmaker', 'film', ['reziseri']], ['actor', 'film', ['herci']],
        ['athlete', 'sport', ['sportovci']], ['ruler', 'historie', ['statnik', 'panovnik']], ['politician', 'historie', ['statnik', 'osobnost'], isPolitician, true],
        ['historic', 'historie', ['osobnost'], (item) => !isPolitician(item), true], ['physicist', 'fyzika', ['fyzici']], ['astronomer', 'fyzika', ['astronomove']], ['chemist', 'chemie', ['chemici']]
    ];
    // Události z Historie: kategorie události a z válek jen to, co se odehrálo na jednom místě (revoluce, povstání, obléhání…)
    const EVENT_WAR_TYPES = new Set(['revoluce', 'povstání', 'obléhání', 'útok', 'letecké bombardování města', 'občanská válka']);
    // Názvy událostí, které nesou i jiné známé události (Krvavá neděle v Petrohradu 1905 i v Derry 1972)
    const EVENT_AMBIGUOUS = new Set(['Krvavá neděle']);
    // Mytologie (Mytologie: f.myk, české pověsti, artušovské legendy) → území, kam jednoznačně patří, a příbuzné kultury
    // (jejich postavy nejsou nesprávnou možností: Jupiter je řeckému Diovi protějškem, artušovské legendy vycházejí z keltských);
    // slovanská, mayská, kanaánská a biblická mytologie k jednomu území nepatří: jen nesprávné možnosti jinde
    const MYTHS = {
        recka: { lands: ['Q41'], name: 'do řecké mytologie', near: ['rimska'] }, rimska: { lands: ['Q38'], name: 'do římské mytologie', near: ['recka'] },
        egyptska: { lands: ['Q79'], name: 'do egyptské mytologie' }, severska: { lands: ['Q20', 'Q34', 'Q35', 'Q189'], name: 'do severské mytologie' },
        keltska: { lands: ['Q27'], name: 'do keltské mytologie', near: ['artus'] }, artus: { lands: ['Q145'], name: 'do artušovských legend', near: ['keltska'] },
        ceske: { lands: ['Q213'], name: 'do českých pověstí', near: ['slovanska'] }, slovanska: { lands: [], near: ['ceske'] },
        indicka: { lands: ['Q668'], name: 'do indické mytologie', near: ['perska'] }, perska: { lands: ['Q794'], name: 'do perské mytologie', near: ['indicka', 'mezopotamska'] },
        cinska: { lands: ['Q148'], name: 'do čínské mytologie', near: ['japonska'] }, japonska: { lands: ['Q17'], name: 'do japonské mytologie', near: ['cinska'] },
        aztecka: { lands: ['Q96'], name: 'do aztécké mytologie', near: ['mayska'] }, mayska: { lands: [], near: ['aztecka'] }, incka: { lands: ['Q419'], name: 'do incké mytologie' },
        mezopotamska: { lands: ['Q796'], name: 'do mezopotámské mytologie', near: ['kanaanska', 'biblicka', 'perska'] },
        kanaanska: { lands: [], near: ['mezopotamska', 'biblicka'] }, biblicka: { lands: [], near: ['mezopotamska', 'kanaanska'] }
    };
    const MYTH_CATEGORIES = new Set(['recka', 'egyptska', 'severska', 'keltska', 'slovanska', 'indicka', 'orient', 'vychod', 'amerika', 'bytosti']);
    const mythCulture = (item) => {
        const f = item.f || {};
        if (f.myk) return MYTHS[f.myk] ? f.myk : null;
        return f.my === 'české pověsti' ? 'ceske' : f.my === 'artušovské legendy' ? 'artus' : null;
    };

    // --- Zásoby otázek pro mapu (z dat témat; pamatují se pro dvojici témata + mapa) ---
    const questionPools = new WeakMap();
    // Města pro „Najdi na mapě“ a hlavní města (u států podle státu položky, u krajů podle polohy)
    // Státy, které jsou u řeky v datech kvůli povodí nebo přítokům, ale řeka toho jména jimi neteče
    const RIVER_BASIN = {
        Nil: ['Q967', 'Q1037', 'Q115'], 'Bílý Nil': ['Q974', 'Q1036', 'Q1037', 'Q924'], Kongo: ['Q953'], 'Šebeli': ['Q986'], 'Jordán': ['Q858', 'Q822'],
        Brahmaputra: ['Q837'], Syrdarja: ['Q813'], Logone: ['Q929'], Hangang: ['Q423']
    };
    // Ostrov, na kterém celý stát leží, „neleží na Haiti“
    const ISLAND_AROUND = { Hispaniola: ['Q790', 'Q786'], Borneo: ['Q921'] };
    const PLACE_CATEGORIES = new Set(['mesto', 'hora', 'jezero', 'ostrov', 'priroda', 'stavba', 'stavby', 'hrady', 'mosty', 'mrakodrapy']);
    // Stavby Architektury jsou ve čtyřech kategoriích (stavby, hrady a zámky, mosty a tunely, mrakodrapy)
    const BUILDING_CATEGORIES = new Set(['stavba', 'stavby', 'hrady', 'mosty', 'mrakodrapy']);
    const placesOf = (data, topics) => poolsOf(data, topics).places;
    const poolsOf = (data, topics) => {
        if (!questionPools.has(topics)) questionPools.set(topics, new WeakMap());
        const cache = questionPools.get(topics);
        if (!cache.has(data)) cache.set(data, buildPools(data, topics));
        return cache.get(data);
    };
    const buildPools = (data, topics) => {
        const kraje = isKraje(data);
        const ids = new Set(data.t.map(item => item.id));
        // Území, která nejsou státem (Grónsko, Francouzská Guyana: of = stát, ke kterému patří v datech témat): položka toho státu
        // (nebo bez státu) s polohou v území patří území (Cayenne, Gunnbjørn), ne státu; ostatní položky beze změny
        const parts = kraje ? [] : data.t.filter(item => item.of);
        const ofPart = (item) => {
            const co = item.co || [];
            if (!Number.isFinite(item.la) || !Number.isFinite(item.lo) || !parts.some(part => !co.length || co.includes(part.of))) return item;
            const [x, y] = project(data, item.la, item.lo);
            const part = parts.find(entry => (!co.length || co.includes(entry.of)) && x >= entry.b[0] && x <= entry.b[2] && y >= entry.b[1] && y <= entry.b[3]);
            if (!part || territoryAtPoint(data, x, y) !== part.id) return item;
            return { ...item, co: [...co.filter(q => q !== part.of), part.id] };
        };
        const lists = new Map();
        const list = (topic) => {
            if (!lists.has(topic)) {
                const raw = topics && Array.isArray(topics[topic]) ? topics[topic] : [];
                lists.set(topic, parts.length ? raw.map(ofPart) : raw);
            }
            return lists.get(topic);
        };
        // Poloha → území; u krajů se bod blíž než asi 2,5 km k hranici jiného kraje nebere (Černošice těsně u Prahy)
        const located = (item) => {
            if (!Number.isFinite(item.la) || !Number.isFinite(item.lo)) return null;
            const [x, y] = project(data, item.la, item.lo);
            const at = territoryAtPoint(data, x, y);
            if (!at || !kraje) return at;
            const r = Math.max(data.w, data.h) * 0.005;
            for (let i = 0; i < 8; i++) {
                const other = territoryAtPoint(data, x + r * Math.cos(i * Math.PI / 4), y + r * Math.sin(i * Math.PI / 4));
                if (other && other !== at) return null;
            }
            return at;
        };
        // Kraj obce podle Vlajek a znaků (f.kraj), stejně pojmenované obce ve dvou krajích = null; jinak podle polohy
        const krajByName = new Map();
        const krajIds = new Map(kraje ? data.t.map(item => [item.n, item.id]) : []);
        if (kraje) {
            const byName = new Map(data.t.map(item => [item.n, item.id]));
            for (const item of list('vlajky')) {
                const kraj = item.c === 'cesko' && item.n ? byName.get((item.f || {}).kraj) : null;
                if (!kraj) continue;
                const key = namePlain(item.n);
                krajByName.set(key, krajByName.has(key) && krajByName.get(key) !== kraj ? null : kraj);
            }
        }
        const krajOf = (item) => {
            if (!(item.co || []).includes('Q213')) return null;
            const key = namePlain(item.n);
            if (item.c === 'mesto' && krajByName.has(key)) return krajByName.get(key);
            const named = Otazky.krajFromText(item.d);
            return (named && krajIds.get(named)) || located(item);
        };
        // Známost: pořadí v kategorii (data jsou seřazená podle známosti), známé (k = 1) před ostatními; 0 = nejznámější, < 1 známé
        const fame = new Map();
        for (const topic of TOPIC_IDS) {
            const counts = new Map();
            const seen = new Map();
            const group = (item) => `${item.c}|${item.k === 1 ? 1 : 0}`;
            list(topic).forEach(item => counts.set(group(item), (counts.get(group(item)) || 0) + 1));
            list(topic).forEach(item => { const i = seen.get(group(item)) || 0; seen.set(group(item), i + 1); fame.set(item, (item.k === 1 ? 0 : 1) + i / counts.get(group(item))); });
        }
        const fameOf = (item) => (fame.has(item) ? fame.get(item) : 1.5);
        // Společná pole položky rodiny: název, známost (fame k řazení, known = k 1, expert = x 1), téma a položka z dat podle tématu
        // (srcs: otázky Mudrlanta berou položku i nesprávné možnosti ze stejného tématu)
        const about = (item, topic) => ({ label: item.n, q: item.q, fame: fameOf(item), known: item.k === 1 && item.x !== 1, expert: item.x === 1, topic, srcs: { [topic]: item } });
        // Státy podle názvu (osobnosti a díla mají zemi názvem)
        const stateByName = new Map(Object.entries(CLEAN_LANDS));
        const capitals = new Map();
        // Rovníková Guinea hlavní město stěhuje (dekret z 2. 1. 2026): neptáme se na něj
        const MOVING_CAPITAL = new Set(['Q983']);
        const stats = new Map();
        for (const item of list('zemepis')) {
            if (item.c !== 'stat' || !item.q) continue;
            stateByName.set(item.n, item.q);
            const f = item.f || {};
            if (f.cap && !MOVING_CAPITAL.has(item.q)) capitals.set(item.q, f.cap);
            if (f.pop > 0 && f.area > 0) stats.set(item.q, { pop: f.pop, area: f.area });
        }
        // Území, která nejsou státem, mají hlavní město, obyvatele a rozlohu v datech mapy (scripts/build-dobyvani.js EXTRA)
        for (const part of parts) {
            if (part.cap && !capitals.has(part.id)) capitals.set(part.id, part.cap);
            if (part.pop > 0 && part.area > 0 && !stats.has(part.id)) stats.set(part.id, { pop: part.pop, area: part.area });
        }
        if (kraje) capitals.clear();
        // Dnešní státy (Q z Zeměpisu): ostatní státy v datech míst a událostí jsou historické (Sovětský svaz, Anglické království)
        const modernStates = new Set(list('zemepis').filter(item => item.c === 'stat' && item.q).map(item => item.q));
        const nationQ = (text) => nationalitiesIn(text).map(name => stateByName.get(name)).filter(Boolean);
        const landsOf = (raw) => {
            const names = (Array.isArray(raw) ? raw : String(raw || '').split(/,\s*/)).map(name => String(name).trim()).filter(Boolean);
            const clean = new Set();
            const rel = new Set();
            let bad = !names.length;
            for (const name of names) {
                const q = stateByName.get(name);
                if (q) { clean.add(q); rel.add(q); } else if (HISTORIC_LANDS[name]) HISTORIC_LANDS[name].forEach(other => rel.add(other));
                else bad = true;
            }
            return { clean, rel, bad };
        };
        // Názvy míst a jejich území (stejně pojmenované místo v cíli nesmí být nesprávnou možností: Córdoba ve Španělsku i v Argentině)
        const placeNames = new Map();
        const nameAt = (name, territory) => { const key = namePlain(name); if (!key || !territory) return; if (!placeNames.has(key)) placeNames.set(key, new Set()); placeNames.get(key).add(territory); };
        for (const topic of ['zemepis', 'architektura', 'vlajky']) {
            for (const item of list(topic)) {
                if (!item.n || item.c === 'stat' || item.c === 'vlajka' || item.c === 'znak' || item.c === 'uzemi' || item.c === 'historie' || item.c === 'slohy' || item.c === 'prvky' || item.c === 'architekti' || item.c === 'meny') continue;
                if (kraje) nameAt(item.n, item.c === 'cesko' ? krajByName.get(namePlain(item.n)) || located({ ...item, co: ['Q213'] }) : krajOf(item));
                else (item.co || []).forEach(q => nameAt(item.n, q));
            }
        }
        // Obce se stejným názvem ve dvou krajích (Hranice na Moravě a u Aše)
        if (kraje) for (const [key, kraj] of krajByName) if (kraj === null) { if (!placeNames.has(key)) placeNames.set(key, new Set()); placeNames.get(key).add('?'); }
        // Rodiny: položky { label, key, q, fame, home (území mapy, kam patří), ok (pro která je správnou odpovědí), rel (státy nebo kraje,
        // pro které nesmí být nesprávnou možností), text (popis), multi (víc států), clean (název nesmí připomínat jiné území) }
        const families = new Map();
        const add = (id, entry) => {
            if (!entry.label || /[()]/.test(entry.label) || !entry.home.length) return;
            entry.key = namePlain(entry.label);
            if (!entry.key) return;
            if (!families.has(id)) families.set(id, { entries: [], byQ: new Map() });
            const family = families.get(id);
            // Stejná položka z druhého tématu (stavba v Zeměpisu i v Architektuře): jen doplní státy a položku tématu
            if (entry.q && family.byQ.has(entry.q)) {
                const known = family.byQ.get(entry.q);
                entry.rel.forEach(at => known.rel.add(at));
                if (entry.srcs) known.srcs = { ...entry.srcs, ...known.srcs };
                return;
            }
            if (entry.q) family.byQ.set(entry.q, entry);
            family.entries.push(entry);
        };
        // Místa (Zeměpis a Architektura)
        const geoFamily = (item) => {
            const ty = item.ty || '';
            if (item.c === 'mesto') return 'city';
            if (BUILDING_CATEGORIES.has(item.c)) return SKIP_BUILDING_TYPES.has(ty) ? null : kraje && CASTLE_TYPES.test(ty) ? 'castle' : 'building';
            if (item.c === 'hora') return /ostrov/i.test(item.n) ? null : 'mountain';
            if (item.c === 'jezero') return LAKE_TYPES.has(ty) ? 'lake' : null;
            if (item.c === 'ostrov') return ISLAND_TYPES.has(ty) ? 'island' : null;
            if (item.c === 'priroda') return 'nature';
            if (item.c === 'reka') return !kraje && ty === 'řeka' ? 'river' : null;
            return null;
        };
        const places = { byTerritory: new Map(data.t.map(item => [item.id, []])), capitals };
        for (const topic of ['zemepis', 'architektura']) {
            for (const item of list(topic)) {
                const id = geoFamily(item);
                if (!id || !item.n || DISPUTED.test(item.n) || (id === 'city' && SKIP_CITIES.has(item.n)) || ((id === 'building' || id === 'castle') && genericBuilding(item.n))) continue;
                const co = (item.co || []).filter(Boolean);
                let home;
                if (kraje) { const at = krajOf(item); home = at ? [at] : []; } else home = (id === 'city' || id === 'building') && co.length !== 1 ? [] : co.filter(q => ids.has(q));
                if (!home.length) continue;
                // Řeka teče i státy mimo co (pole ca: pramen, hraniční úsek, povodí – Garonna pramení ve Španělsku): pro ně není
                // správnou odpovědí ani nesprávnou možností (scripts/lib/zemepis-reky.mjs)
                const also = kraje ? [] : (item.ca || []).filter(Boolean);
                // Povodí není tok (Nil v Burundi, Kongo v Zambii): řeka tu není odpovědí, ale ani nesprávnou možností
                if (id === 'river' && !kraje) home = home.filter(q => !(RIVER_BASIN[item.n] || []).includes(q));
                if (id === 'island' && !kraje) home = home.filter(q => !(ISLAND_AROUND[item.n] || []).includes(q));
                if (!home.length) continue;
                const multi = !kraje && co.length + also.length > 1;
                // Místo přes víc než tři státy (Sahara, Africký roh) k žádnému z nich nepatří natolik, aby bylo odpovědí (řeky a pohoří ano)
                const wide = !kraje && co.length > 3 && id !== 'river' && id !== 'mountain';
                add(id, { ...about(item, topic), home, ok: wide ? [] : home, rel: new Set(kraje ? home : [...co, ...also, ...nationQ(item.d)]), text: kraje ? '' : item.d || '', multi, sub: item.ty || '', place: true });
                // Najdi na mapě: město v území (u států jen v jednom státě)
                if (PLACE_CATEGORIES.has(item.c) && !multi && !(item.ty && /moře|oceán|záliv|zátoka|průliv/.test(item.ty))) places.byTerritory.get(home[0]).push({ item, topic });
            }
        }
        // Velká města pro „Které z těchto měst má nejvíc obyvatel?“
        const cities = new Map();
        for (const item of list('zemepis')) {
            if (item.c !== 'mesto' || !item.n || !((item.f || {}).pop > 0) || DISPUTED.test(item.n)) continue;
            const co = item.co || [];
            const at = kraje ? krajOf(item) : co.length === 1 && ids.has(co[0]) && !SKIP_CITIES.has(item.n) ? co[0] : null;
            if (!at) continue;
            if (!cities.has(at)) cities.set(at, []);
            cities.get(at).push({ label: item.n, key: namePlain(item.n), pop: item.f.pop, k: item.k });
        }
        for (const [at, found] of cities) {
            const counts = new Map();
            found.forEach(city => counts.set(city.key, (counts.get(city.key) || 0) + 1));
            cities.set(at, found.filter(city => counts.get(city.key) === 1 && !/[()]/.test(city.label)).sort((a, b) => b.pop - a.pop));
        }
        if (!kraje) {
            // Regiony států (Vlajky a znaky: kraje, spolkové země, provincie)
            for (const item of list('vlajky')) {
                if (item.c !== 'regiony' || (item.co || []).length !== 1 || !ids.has(item.co[0]) || !item.n || DISPUTED.test(item.n) || COMMON_REGION_NAME.test(item.n)) continue;
                add('region', { ...about(item, 'vlajky'), home: [item.co[0]], ok: [item.co[0]], rel: new Set(item.co), text: item.d || '', clean: true, place: true });
            }
            // Osobnosti: země původu z dat; popis s jinou národností nebo dvě země = správnou odpovědí není, nesprávnou ani pro jednu z nich
            const people = new Map();
            // Osobnosti podle jména (vynálezce, autor sochy): jméno → Q všech osobností toho jména, Q → přijatá osobnost
            const nameQs = new Map();
            const personByQ = new Map();
            const nameOfQ = new Map([...stateByName].filter(([name]) => !CLEAN_LANDS[name]).map(([name, q]) => [q, name]));
            for (const [id, topic, categories, pickOf, confirm] of PEOPLE) {
                for (const item of list(topic)) {
                    if (!categories.includes(item.c) || !item.n) continue;
                    const nameKey = namePlain(item.n);
                    if (!nameQs.has(nameKey)) nameQs.set(nameKey, new Set());
                    nameQs.get(nameKey).add(item.q);
                    if (pickOf && !pickOf(item)) continue;
                    const f = item.f || {};
                    const text = `${item.ty || ''} ${item.d || ''}`;
                    const land = landsOf(f.land);
                    if (land.bad || COMPOUND_NATION.test(text)) continue;
                    const nations = nationQ(text);
                    // „Československý“ není „český“ (Husák, Dubček): o původu rozhoduje národnost bez něj, nesprávnou možností
                    // osobnost nebude pro žádný ze dvou států
                    const own = nationQ(text.replace(/československ\p{L}*/giu, ''));
                    // Historický stát (Pruské království, Sovětský svaz): dnešní stát podle jediné národnosti v popisu, leží-li na jeho území
                    if (!land.clean.size && own.length === 1 && land.rel.has(own[0])) land.clean.add(own[0]);
                    if (!land.clean.size || (confirm && (!nations.length || CONSORT.test(text))) || (id === 'ruler' && SPOUSE.test(text))) continue;
                    // Kapela vzniklá jinde, než je její země (Kinto Sol: mexická skupina z Wisconsinu)
                    const cityLands = f.city ? [...(placeNames.get(namePlain(f.city)) || [])] : [];
                    const person = { clean: land.clean, rel: new Set([...land.rel, ...nations, ...cityLands, ...(PERSON_ALSO[item.n] || [])]),
                        pure: land.clean.size === 1 && own.every(q => land.clean.has(q)) && (!cityLands.length || cityLands.some(q => land.clean.has(q))) && !PERSON_ALSO[item.n] };
                    people.set(`${topic}:${item.q}`, person);
                    if (!personByQ.has(item.q)) personByQ.set(item.q, person);
                    if (nationalitiesIn(item.n).length) continue;
                    let ok = person.pure;
                    let noWrong = false;
                    if (id === 'ruler') {
                        // V čele státu: druh („britská královna“, „prezident Turecka“) musí stát potvrdit; císaři vládli víc zemím
                        const landName = nameOfQ.get([...land.clean][0]) || '';
                        const words = countryWords(landName);
                        const type = String(item.ty || '').toLocaleLowerCase('cs');
                        if (!((words && type.startsWith(words[2])) || revealsName(item.ty, landName) || RULER_TITLES[type] === [...land.clean][0])) continue;
                        noWrong = EMPEROR.test(`${item.ty || ''} ${item.d || ''}`);
                    }
                    const home = [...land.clean].filter(q => ids.has(q));
                    add(id, { ...about(item, topic), home, ok: ok ? home : [], rel: person.rel, text: item.d || '', noWrong, sub: item.ty || '' });
                }
            }
            // Díla: země autora (dílo jiné země než autor, nebo s popisem jiné národnosti, správnou odpovědí není)
            const work = (id, item, topic, author, raw) => {
                if (!author || !item.n || nationalitiesIn(item.n).length || COMPOUND_NATION.test(item.d || '')) return;
                const land = raw === undefined || raw === null || raw === '' || (Array.isArray(raw) && !raw.length) ? null : landsOf(raw);
                if (land && land.bad) return;
                // Země díla patří i k autorovi (Kafkova Proměna je v datech z Rakouska: Kafka pak není nesprávnou možností pro Rakousko)
                if (land) land.rel.forEach(q => author.rel.add(q));
                const nations = nationQ(item.d || '');
                const own = [...author.clean][0];
                // Země díla souhlasí s autorem: tentýž dnešní stát, nebo historický stát, na jehož území autorův stát leží
                const sameLand = !land || (land.rel.size === 1 && land.clean.has(own)) || (!land.clean.size && land.rel.has(own));
                const pure = author.pure && sameLand && nations.every(q => q === own);
                const home = [...author.clean].filter(q => ids.has(q));
                add(id, { ...about(item, topic), home, ok: pure ? home : [], rel: new Set([...author.rel, ...(land ? land.rel : []), ...nations]), text: item.d || '', sub: item.ty || '' });
            };
            // Osobnost podle jména (undefined = v datech není, null = nejasná: víc osobností toho jména, nebo bez jasné země)
            const personNamed = (name) => { const qs = nameQs.get(namePlain(name || '')); return !qs ? undefined : qs.size === 1 ? personByQ.get([...qs][0]) || null : null; };
            for (const item of list('literatura')) if (item.c === 'dila') work('book', item, 'literatura', people.get(`literatura:${(item.f || {}).byq}`), (item.f || {}).land);
            // Hudební díla (alba, písně, muzikály) a zvlášť opery s operetami (podle skladatele)
            for (const item of list('hudba')) {
                if (item.c !== 'dila' && item.c !== 'opery') continue;
                const id = item.c === 'opery' && OPERA_TYPES.has(item.ty) ? 'opera' : 'music-work';
                work(id, item, 'hudba', people.get(`hudba:${(item.f || {}).byq}`), (item.f || {}).land);
            }
            // Malíř a sochař podle Q z Umění, jinak z jiného tématu (Michelangelo má zemi jen mezi architekty)
            const artistOf = (q) => people.get(`umeni:${q}`) || personByQ.get(q);
            for (const item of list('umeni')) if (item.c === 'obrazy' && PAINT_TYPES.has(item.ty)) work('painting', item, 'umeni', artistOf((item.f || {}).bq), (item.f || {}).land);
            // Sochy podle sochaře (jediný autor: Q, jinak jméno); pravěké sošky bez autora ne („vytvořil sochař z …“)
            for (const item of list('umeni')) {
                const f = item.f || {};
                if (item.c !== 'sochy' || !f.by || /\sa\s|,/.test(f.by)) continue;
                const author = (f.bq ? artistOf(f.bq) : personNamed(f.by)) || null;
                work('sculpture', item, 'umeni', author, f.land);
            }
            for (const item of list('film')) if (item.c === 'filmy' || item.c === 'animovane') work('film', item, 'film', people.get(`film:${(item.f || {}).dirq}`), (item.f || {}).land || []);
            // Vynálezy (Fyzika): země vynálezu; sporné prvenství (f.xn: vynalezli i jiní) ani dva vynálezci ne; vynálezce mezi
            // osobnostmi musí pocházet z téže země (jinak vynález správnou odpovědí není a nesprávnou ani pro jeho zemi)
            for (const item of list('fyzika')) {
                const f = item.f || {};
                if (item.c !== 'vynalezy' || !item.n || (f.xn || []).length || nationalitiesIn(item.n).length || COMPOUND_NATION.test(item.d || '')) continue;
                const land = landsOf(f.land);
                if (land.bad || land.clean.size !== 1) continue;
                const q = [...land.clean][0];
                const inventor = f.by && !/\sa\s|,/.test(f.by) ? personNamed(f.by) : undefined;
                const nations = nationQ(item.d || '');
                const pure = inventor !== null && (!inventor || (inventor.pure && inventor.clean.has(q))) && nations.every(other => other === q) && !INVENTION_ALSO[item.n];
                add('invention', { ...about(item, 'fyzika'), home: [q].filter(at => ids.has(at)), ok: pure ? [q] : [],
                    rel: new Set([...land.rel, ...nations, ...(inventor ? inventor.rel : []), ...(INVENTION_ALSO[item.n] || [])]), text: item.d || '' });
            }
            // Plemena psů (Biologie) podle země původu; název s národností („Německý ovčák“) odpověď prozradí. Kočky ne: známá
            // plemena mají zemi v názvu (perská, britská, ruská, norská…) a ostatních je na otázku málo
            for (const item of list('biologie')) {
                const f = item.f || {};
                if (item.c !== 'plemena' || f.kind !== 'pes' || !item.n || nationalitiesIn(item.n).length || COMPOUND_NATION.test(item.d || '')) continue;
                const land = landsOf(f.land);
                if (land.bad || land.clean.size !== 1) continue;
                const q = [...land.clean][0];
                const nations = nationQ(item.d || '');
                add('dog', { ...about(item, 'biologie'), home: [q].filter(at => ids.has(at)), ok: nations.every(other => other === q) ? [q] : [], rel: new Set([...land.rel, ...nations]), text: item.d || '' });
            }
            // Olympijské hry (pořadatelský stát; historický stát v datech vyloučí i dnešní státy na jeho území)
            for (const item of list('sport')) {
                if (item.c !== 'olympiady' || (item.co || []).length !== 1 || !ids.has(item.co[0])) continue;
                const f = item.f || {};
                const rel = new Set([...item.co, ...(HISTORIC_LANDS[f.land] || []), ...(GAMES_ALSO[item.n] || [])]);
                add('olympics', { ...about(item, 'sport'), home: [item.co[0]], ok: [item.co[0]], rel, text: '' });
            }
        }
        // Sportovní kluby a sportoviště (země z dat, poloha musí ležet v ní), bitvy (stát a poloha souhlasí)
        for (const item of list('sport')) {
            if ((item.c !== 'kluby' && item.c !== 'sportoviste') || !item.n || genericBuilding(item.n)) continue;
            const land = landsOf((item.f || {}).land);
            if (land.bad || land.clean.size !== 1) continue;
            const q = [...land.clean][0];
            const id = item.c === 'kluby' ? 'club' : 'venue';
            if (kraje) {
                const at = q === 'Q213' ? located(item) : null;
                if (at) add(id, { ...about(item, 'sport'), home: [at], ok: [at], rel: new Set([at]), text: '' });
                continue;
            }
            if (!ids.has(q) || (Number.isFinite(item.la) && located(item) !== q)) continue;
            const nations = nationQ(item.d || '');
            const cityLands = (item.f || {}).city ? [...(placeNames.get(namePlain(item.f.city)) || [])] : [];
            add(id, { ...about(item, 'sport'), home: [q], ok: nations.every(other => other === q) ? [q] : [], rel: new Set([...land.rel, ...nations, ...cityLands]), text: item.d || '' });
        }
        for (const item of list('historie')) {
            if (item.c !== 'bitva' || item.ty !== 'bitva' || (item.co || []).length !== 1 || !item.n) continue;
            const at = located(item);
            if (!at || (kraje ? item.co[0] !== 'Q213' : item.co[0] !== at)) continue;
            add('battle', { ...about(item, 'historie'), home: [at], ok: [at], rel: new Set(kraje ? [at] : [...item.co, ...nationQ(item.d || '')]), text: kraje ? '' : item.d || '' });
        }
        // Události (smlouvy, konference, katastrofy, revoluce…): mezi státy v datech jediný dnešní a poloha leží v něm (historické
        // státy jako Sovětský svaz u Černobylu nevadí); celostátní nebo vícestátní události (Pražské jaro, Holokaust) ne
        for (const item of list('historie')) {
            const event = item.c === 'udalosti' || (item.c === 'bitva' && EVENT_WAR_TYPES.has(item.ty || ''));
            if (!event || !item.n || DISPUTED.test(item.n) || EVENT_AMBIGUOUS.has(item.n)) continue;
            const modern = (item.co || []).filter(q => modernStates.has(q));
            if (modern.length !== 1) continue;
            const at = located(item);
            if (!at || (kraje ? modern[0] !== 'Q213' : modern[0] !== at)) continue;
            add('event', { ...about(item, 'historie'), home: [at], ok: [at], rel: new Set(kraje ? [at] : [...modern, ...nationQ(item.d || '')]), text: kraje ? '' : item.d || '' });
        }
        if (kraje) {
            // Osobnosti podle kraje narození (topics.dobyvani.rodaci: kraj → Q osobností)
            const born = new Map(Object.entries((topics && topics.dobyvani && topics.dobyvani.rodaci) || {}).flatMap(([at, qs]) => (ids.has(at) ? qs.map(q => [q, at]) : [])));
            if (born.size) {
                for (const [id, topic, categories, pickOf] of PEOPLE) {
                    if (id === 'band') continue;
                    for (const item of list(topic)) {
                        const at = categories.includes(item.c) && item.n ? born.get(item.q) : null;
                        if (at && (!pickOf || pickOf(item))) add(id, { ...about(item, topic), home: [at], ok: [at], rel: new Set([at]), text: '', sub: item.ty || '' });
                    }
                }
            }
            // Kapely podle města vzniku (město v Česku podle Zeměpisu)
            const czechCities = new Map();
            for (const item of list('zemepis')) if (item.c === 'mesto' && (item.co || []).includes('Q213')) czechCities.set(item.n, czechCities.has(item.n) ? null : item);
            for (const item of list('hudba')) {
                const f = item.f || {};
                if (item.c !== 'kapely' || !/^(?:Česko|Československo)$/.test(f.land || '') || !czechCities.get(f.city)) continue;
                const at = krajOf(czechCities.get(f.city));
                if (at) add('band', { ...about(item, 'hudba'), home: [at], ok: [at], rel: new Set([at]), text: '' });
            }
        }
        // Stejně pojmenované položky v rodině (Birmingham v Anglii i v USA) nejsou ani správnou, ani nesprávnou možností;
        // místo, jehož jméno nese i místo v jiném státě nebo kraji (Córdoba, Victoria, Hranice), také ne
        for (const family of families.values()) {
            const counts = new Map();
            family.entries.forEach(entry => counts.set(entry.key, (counts.get(entry.key) || 0) + 1));
            family.byTerritory = new Map();
            for (const entry of family.entries) {
                if (counts.get(entry.key) > 1) continue;
                if (entry.place && [...(placeNames.get(entry.key) || [])].some(at => !entry.rel.has(at))) continue;
                for (const at of entry.home) { if (!family.byTerritory.has(at)) family.byTerritory.set(at, []); family.byTerritory.get(at).push(entry); }
            }
            // Kolik má území správných odpovědí známých (k = 1) a použitelných (ne pro znalce): rozhoduje, jestli rodina pro území jde
            family.ready = new Map();
            for (const [at, found] of family.byTerritory) {
                found.sort((a, b) => a.fame - b.fame);
                const own = found.filter(entry => entry.ok.includes(at));
                family.ready.set(at, { known: own.filter(entry => entry.known).length, usable: own.filter(entry => !entry.expert).length });
            }
        }
        // Kmeny jmen měst a území (Poznań u Lecha i Warty Poznań) a druhů položek (vodní nádrž, rašeliniště): dvě různé věci je
        // sdílet smějí (quiz-core sameNameStem)
        const types = [...families.values()].flatMap(family => family.entries.map(entry => entry.sub || ''));
        const placeStems = new Set([...list('zemepis').filter(item => item.c === 'mesto' && item.n).map(item => item.n), ...data.t.map(item => item.n), ...types]
            .flatMap(name => namePlain(name).split(' ')).filter(word => word.length >= 5).map(word => word.slice(0, 5)));
        return { families, places, capitals, cities, stats, placeNames, placeStems, myths: mythPools(list('mytologie'), fameOf) };
    };
    // Postavy mytologií podle kultury (nezávisle na mapě), od nejznámější; stejně pojmenované postavy dvou kultur ne
    const mythPools = (list, fameOf) => {
        const counts = new Map();
        list.forEach(item => { if (item.n) counts.set(namePlain(item.n), (counts.get(namePlain(item.n)) || 0) + 1); });
        const byCulture = new Map();
        for (const item of list) {
            const culture = MYTH_CATEGORIES.has(item.c) ? mythCulture(item) : null;
            if (!culture || !item.n || /[()]/.test(item.n) || counts.get(namePlain(item.n)) > 1 || nationalitiesIn(item.n).length) continue;
            if (!byCulture.has(culture)) byCulture.set(culture, []);
            byCulture.get(culture).push({ label: item.n, key: namePlain(item.n), culture, fame: fameOf(item), known: item.k === 1 && item.x !== 1, expert: item.x === 1 });
        }
        for (const found of byCulture.values()) found.sort((a, b) => a.fame - b.fame);
        return byCulture;
    };

    // --- Výběr podle úrovně ---
    // Území podle vzdálenosti od cíle (sousedé napřed), bez cíle
    const nearbyTerritories = (data, id) => {
        const index = indexMap(data);
        const from = index.byId.get(id);
        return data.t.filter(item => item.id !== id)
            .map(item => ({ item, d: Math.hypot(item.a[0] - from.a[0], item.a[1] - from.a[1]) * (index.neighbours.get(id).has(item.id) ? 0.5 : 1) }))
            .sort((a, b) => a.d - b.d).map(entry => entry.item);
    };
    // Odkud brát nesprávné možnosti: na nízké úrovni z dálky (snazší), na vyšší z okolí; near = false: ne od sousedů (hory, řeky
    // a přírodní místa u hranice by mohly ležet i v cíli)
    const wrongTerritories = (data, item, level, rng, near = true) => {
        const neighbours = indexMap(data).neighbours.get(item.id);
        const all = nearbyTerritories(data, item.id).filter(other => near || !neighbours.has(other.id));
        if (level <= 0) return [...shuffle(all.slice(3, 18), rng), ...all.slice(0, 3), ...all.slice(18)];
        if (level === 1) return [...shuffle(all.slice(0, 12), rng), ...all.slice(12)];
        return [...shuffle(all.slice(0, 5), rng), ...all.slice(5)];
    };
    // Správná odpověď podle úrovně ze seznamu seřazeného od nejznámější
    const levelWindow = (found, level) => {
        const n = found.length;
        if (level <= 0) { const known = found.filter(entry => entry.fame < 1); const base = known.length ? known : found; return base.slice(0, Math.max(1, Math.min(12, Math.ceil(base.length * 0.4)))); }
        if (level === 1) return found.slice(0, Math.max(1, Math.min(30, Math.ceil(n * 0.65))));
        return found.slice(Math.min(n - 1, Math.floor(n * (level === 2 ? 0.2 : 0.45))));
    };
    // Pořadí nesprávných možností v území: nízko nejznámější, výš podobně známé jako odpověď
    const wrongScore = (entry, pick, level, rng) => (level <= 0 ? entry.fame + rng() * 0.6 : level === 1 ? entry.fame * 0.5 + rng() : Math.abs(entry.fame - pick.fame) + rng() * (level === 2 ? 0.8 : 0.4));
    const options = (correct, wrong, rng) => {
        if (wrong.length < 3) return null;
        const choices = shuffle([{ ...correct, correct: true }, ...wrong.slice(0, 3).map(choice => ({ ...choice, correct: false }))], rng);
        return distinctLabels(choices) ? choices : null;
    };
    // Známost podle úrovně: na 0–1 jen známé položky (odpověď i nesprávné možnosti), výš i méně známé, nikdy pro znalce
    const usable = (entry, level) => (level <= 1 ? entry.known : !entry.expert);
    // Rodina jde pro území, když má dost známých správných odpovědí (minKnown) a na této úrovni aspoň jednu použitelnou.
    // Místa (lenient: řeky, hory, města…) jdou i bez známé odpovědi: území bez známé řeky dostane nejznámější ze svých
    // (ne pro znalce) a nesprávné možnosti zůstanou na úrovni 0–1 známé, takže jde odpovědět i vyloučením
    const factReady = (ctx, spec) => {
        const family = ctx.pools.families.get(spec.pool || spec.id);
        const count = family && family.ready.get(ctx.item.id);
        if (!count) return false;
        if (spec.lenient) return count.usable > 0;
        return count.known >= (spec.minKnown || 1) && (ctx.level <= 1 ? count.known : count.usable) > 0;
    };
    // Možnosti jednoho druhu: hory a sopky zvlášť od pohoří, ostrovy od souostroví (Mount Rushmore vedle And odpověď napoví)
    const PEAK_TYPES = new Set(['hora', 'sopka', 'stratovulkán', 'kopec']);
    const sortOf = (id, entry) => (id === 'mountain' ? (PEAK_TYPES.has(entry.sub) ? 'hora' : 'pohoří') : id === 'island' ? entry.sub : '');
    // Otázka „Která z těchto … (vazba na území)?“ z rodiny položek
    const factQuestion = (spec, ctx) => {
        const { data, item, level, rng, pools } = ctx;
        const family = pools.families.get(spec.pool || spec.id);
        if (!family) return null;
        const neighbours = indexMap(data).neighbours.get(item.id);
        // Název nesmí prozradit cíl (ani připomínat jiné území mapy, u regionů)
        const fine = (entry) => !revealsTerritory(entry.label, item, pools) && !(entry.clean && revealsOther(entry.label, entry.home, data, pools));
        const mine = (family.byTerritory.get(item.id) || []).filter(entry => entry.ok.includes(item.id));
        let own = mine.filter(entry => usable(entry, level));
        if (!own.length && spec.lenient) own = mine.filter(entry => !entry.expert);
        if (!own.length) return null;
        const names = pools.placeNames;
        // Nesprávná možnost: vazbu nesplňuje ani podle popisu, stejně pojmenované místo v cíli není, u přírody ne od sousedů
        const fits = (entry, pick) => sortOf(spec.id, entry) === sortOf(spec.id, pick);
        const wrongOk = (entry) => usable(entry, level) && !entry.noWrong && !entry.home.includes(item.id) && !entry.rel.has(item.id)
            && (spec.near !== false || (!entry.home.some(at => neighbours.has(at)) && ![...entry.rel].some(at => neighbours.has(at))))
            && !(spec.places && names.has(entry.key) && names.get(entry.key).has(item.id)) && !mentions(entry.text, item) && fine(entry);
        const order = wrongTerritories(data, item, level, rng, spec.near !== false);
        // Odpověď podle úrovně (když okno nevyjde, kterákoli jiná), nejvýš čtyři pokusy
        const picks = [...new Set([...shuffle(levelWindow(own, level), rng), ...shuffle(own, rng)])];
        let tries = 0;
        for (const pick of picks.slice(0, 16)) {
            if (tries >= 4) break;
            if (!fine(pick)) continue;
            tries += 1;
            const used = new Set([pick.key]);
            const wrong = [];
            // Z každého území jedna nesprávná možnost; když území s položkami rodiny nestačí (herci jen z USA, Kanady
            // a Mexika), ve druhém kole i další ze stejných území
            for (let round = 0; round < 3 && wrong.length < 3; round++) {
                for (const other of order) {
                    const found = family.byTerritory.get(other.id);
                    if (!found) continue;
                    const ranked = found.map(entry => ({ entry, score: wrongScore(entry, pick, level, rng) })).sort((a, b) => a.score - b.score);
                    // Ani druhé jméno odpovědi nebo jiné možnosti (stejné místo, stejný výrazný kmen jména)
                    const hit = ranked.find(({ entry }) => !used.has(entry.key) && wrongOk(entry) && fits(entry, pick)
                        && ![pick, ...wrong].some(other => clash(other.label, entry.label) || nearDuplicate(other, entry, spec.id, ctx, spec.kind === 'person' && spec.id !== 'band')));
                    if (!hit) continue;
                    used.add(hit.entry.key);
                    wrong.push(hit.entry);
                    if (wrong.length >= 3) break;
                }
            }
            const choices = options({ label: pick.label }, wrong.map(entry => ({ label: entry.label })), rng);
            if (!choices) continue;
            const prompt = spec.prompt(ctx.forms, item, [pick, ...wrong]);
            if (!prompt) return null;
            return { kind: spec.kind, prompt, choices, topic: pick.topic };
        }
        return null;
    };

    // --- Čísla: obyvatelé a rozloha státu, velikost měst ---
    // Zaokrouhlení na 2 platné číslice a čeština: „68 milionů“, „4,4 milionu“, „2 miliony“, „620 tisíc“, „9 300“
    const twoDigits = (value) => { if (!(value > 0)) return 0; const step = 10 ** (Math.floor(Math.log10(value)) - 1); return Math.round(value / step) * step; };
    const decimalText = (value) => (Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10).replace('.', ','));
    const unitWord = (value, [one, few, many, part]) => `${decimalText(value)} ${!Number.isInteger(value) ? part : value === 1 ? one : value >= 2 && value <= 4 ? few : many}`;
    const numberText = (raw) => {
        const value = twoDigits(raw);
        if (value >= 1e9) return unitWord(Math.round(value / 1e8) / 10, ['miliarda', 'miliardy', 'miliard', 'miliardy']);
        if (value >= 1e6) return unitWord(Math.round(value / 1e5) / 10, ['milion', 'miliony', 'milionů', 'milionu']);
        if (value >= 1e4) return unitWord(Math.round(value / 1e2) / 10, ['tisíc', 'tisíce', 'tisíc', 'tisíce']);
        return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    };
    const NUMBER_SPECS = {
        population: { field: 'pop', format: numberText, ask: (item) => `Kolik obyvatel ${verbHas(item)} přibližně ${item.n}?`,
            compare: (item, more) => `Který z těchto států má ${more ? 'víc' : 'méně'} obyvatel než ${item.n}?` },
        area: { field: 'area', format: (value) => `${numberText(value)} km²`, ask: (item) => `Jakou rozlohu ${verbHas(item)} přibližně ${item.n}?`,
            compare: (item, more) => `Který z těchto států má ${more ? 'větší' : 'menší'} rozlohu než ${item.n}?` }
    };
    const numberQuestion = (field, ctx) => {
        const { data, item, level, rng, pools } = ctx;
        const spec = NUMBER_SPECS[field];
        const own = pools.stats.get(item.id);
        if (!own) return null;
        const value = own[spec.field];
        const ladder = () => {
            // Čtyři hodnoty po násobcích (nízko 3×, výš 2×), správná na náhodném místě
            const ratio = [3, 2.5, 2, 2][level];
            // Víc lidí než v Číně ani větší stát než Rusko není: takové možnosti se nenabízejí; u rekordmanů jen srovnání
            const lowest = Math.max(0, 3 - Math.max(0, Math.floor(Math.log((field === 'area' ? 17.2e6 : 1.45e9) / value) / Math.log(ratio))));
            if (lowest >= 3) return null;
            const at = lowest + Math.floor(rng() * (4 - lowest));
            const choices = [0, 1, 2, 3].map(i => ({ label: spec.format(value * ratio ** (i - at)), correct: i === at }));
            return distinctLabels(choices) ? { kind: 'number', prompt: spec.ask(item), choices } : null;
        };
        const compare = (more) => {
            // Jeden stát jasně nad cílem, tři jasně pod ním (nebo naopak); nízko velký rozdíl
            const gap = [2, 1.6, 1.35, 1.25][level];
            const order = wrongTerritories(data, item, level, rng, true).filter(other => pools.stats.has(other.id) && !sameNamed(other, item) && !other.of);
            const valueOf = (other) => pools.stats.get(other.id)[spec.field];
            const right = order.find(other => (more ? valueOf(other) >= value * gap : valueOf(other) <= value / gap));
            const wrong = order.filter(other => (more ? valueOf(other) <= value / gap : valueOf(other) >= value * gap)).slice(0, 3);
            if (!right) return null;
            const choices = options({ label: right.n }, wrong.map(other => ({ label: other.n })), rng);
            return choices && { kind: 'number', prompt: spec.compare(item, more), choices };
        };
        const more = rng() < 0.5;
        const variants = rng() < 0.5 ? [ladder, () => compare(more), () => compare(!more)] : [() => compare(more), () => compare(!more), ladder];
        for (const variant of variants) { const question = variant(); if (question) return question; }
        return null;
    };
    const cityQuestion = (ctx) => {
        const { item, level, rng, pools, forms } = ctx;
        const capital = item.loc ? item.seat : pools.capitals.get(item.id);
        const all = (pools.cities.get(item.id) || []).filter(city => (!capital || namePlain(city.label) !== namePlain(capital)) && !revealsTerritory(city.label, item, pools));
        const top = all.slice(0, [8, 12, 18, 30][level]);
        if (top.length < 4) return null;
        // Mezi státy velký rozdíl (počet obyvatel města bez předměstí a s nimi se liší: Marseille – Lyon), u českých obcí menší
        const gap = item.loc ? [1.6, 1.45, 1.3, 1.25][level] : 2;
        const most = rng() < 0.6;
        for (let attempt = 0; attempt < 10; attempt++) {
            const picked = shuffle(top, rng).slice(0, 4).sort((a, b) => b.pop - a.pop);
            if (most ? picked[0].pop < picked[1].pop * gap : picked[2].pop < picked[3].pop * gap) continue;
            const answer = most ? picked[0] : picked[3];
            const choices = options({ label: answer.label }, picked.filter(city => city !== answer).map(city => ({ label: city.label })), rng);
            if (choices) return { kind: 'number', prompt: `Které z těchto měst ${forms.in} má ${most ? 'nejvíc' : 'nejméně'} obyvatel?`, choices };
        }
        return null;
    };

    // --- Hlavní město, vlajka, soused, mapa ---
    const capitalQuestion = ({ data, item, level, rng, pools, forms }) => {
        const capitalOf = (other) => (other.loc ? other.seat : pools.capitals.get(other.id));
        const own = capitalOf(item);
        if (!own || UNCLEAR_CAPITAL.has(item.n)) return null;
        // Hlavní město, které název území prozradí (Lucemburk, Tunis, Plzeň, Ústí nad Labem), nemá smysl
        const first = (text) => namePlain(text).split(' ').find(word => word.length >= 3 && !GENERIC_WORDS.has(word)) || '';
        if (hitsAny(own, territoryNames(item)) || nationalitiesIn(own).includes(item.n) || (item.loc && first(own).slice(0, 3) === first(item.n).slice(0, 3))) return null;
        const wrong = [];
        const seen = new Set([namePlain(own)]);
        for (const other of wrongTerritories(data, item, level, rng)) {
            const name = capitalOf(other);
            if (!name || seen.has(namePlain(name))) continue;
            seen.add(namePlain(name));
            wrong.push({ label: name });
            if (wrong.length >= 3) break;
        }
        const choices = options({ label: own }, wrong, rng);
        return choices && { kind: 'capital', prompt: item.loc ? `Které město je krajským městem ${item.gen}?` : `Které město je hlavním městem ${forms.of}?`, choices };
    };
    const flagQuestion = ({ data, item, level, rng, kraje }) => {
        if (!item.fl) return null;
        const wrong = wrongTerritories(data, item, level, rng).filter(other => other.fl).slice(0, 3);
        const choice = (other) => ({ label: other.n, image: flagUrl(other.fl), fallback: flagFallback(other.fl) });
        const choices = options(choice(item), wrong.map(choice), rng);
        return choices && { kind: 'flag', prompt: kraje ? `Který znak má ${item.n}?` : `Kterou vlajku má ${item.n}?`, choices, images: true };
    };
    // Stát se jménem cíle (Guinea – Guinea-Bissau, Súdán – Jižní Súdán, Niger – Nigérie) by odpověď napověděl
    // (kraje se jménem nepřekrývají, jen slovem „kraj“, které by censorName vzal za shodu)
    const sameNamed = (other, item) => !item.loc && (hitsAny(other.n, territoryNames(item)) || hitsAny(item.n, territoryNames(other)));
    const neighbourQuestion = ({ data, item, level, rng, kraje, forms, topics }) => {
        const index = indexMap(data);
        const near = index.neighbours.get(item.id);
        // Jen soused po souši: námořní spojení mapy (Saúdská Arábie – Írán) sousedství není, ostrov bez sousedů se na ně neptá
        // Otázka je na státy: území, které státem není (Francouzská Guyana), správnou ani nesprávnou možností není, jde-li to jinak
        const named = [...near].filter(other => !sameNamed(index.byId.get(other), item));
        const states = named.filter(other => kraje || !index.byId.get(other).of);
        // Skuteční sousedé (topics.dobyvani.sousede): i státy mimo mapu, správná odpověď mezi nimi je a nesprávná není
        const real = kraje ? null : ((topics && topics.dobyvani && topics.dobyvani.sousede) || {})[item.id] || null;
        const land = (states.length ? states : named).filter(other => !index.sea.has(item.id < other ? `${item.id}|${other}` : `${other}|${item.id}`) && (!real || real.includes(other)));
        const correct = shuffle(land, rng)[0];
        if (!correct) return null;
        const far = nearbyTerritories(data, item.id).filter(other => !near.has(other.id) && !sameNamed(other, item) && !other.of && !(real && real.includes(other.id)));
        // Nízko státy z dálky, výš nejbližší (nesousedí, ale leží hned vedle)
        const pool = level <= 0 && far.length >= 7 ? far.slice(4, 14) : far.slice(0, level <= 1 ? 9 : 5);
        const choices = options({ label: index.byId.get(correct).n }, shuffle(pool, rng).map(other => ({ label: other.n })), rng);
        return choices && { kind: 'neighbour', prompt: kraje ? `Který z těchto krajů sousedí ${forms.with}?` : `Který z těchto států sousedí ${forms.with}?`, choices };
    };
    // Najdi na mapě: obrys území a čtyři body (A–D); správný je skutečná poloha města, ostatní jiná místa v území
    const mapQuestion = ({ data, item, level, rng, pools, forms }) => {
        const index = indexMap(data);
        const rings = ringsOf(index, item.id);
        const [x0, y0, x1, y1] = item.b;
        const span = Math.hypot(x1 - x0, y1 - y0);
        const all = (pools.places.byTerritory.get(item.id) || []).filter(entry => Number.isFinite(entry.item.la))
            .map(entry => ({ ...entry, xy: project(data, entry.item.la, entry.item.lo) })).filter(entry => pointInRings(entry.xy[0], entry.xy[1], rings));
        // Města, výš i hory, jezera, příroda a stavby (v Praze jen stavby: město je celé území)
        const fine = all.filter(entry => (level <= 1 ? entry.item.k === 1 : entry.item.x !== 1) && namePlain(entry.item.n) !== namePlain(item.n) && !/[()]/.test(entry.item.n));
        const towns = fine.filter(entry => entry.item.c === 'mesto');
        const others = fine.filter(entry => entry.item.c !== 'mesto' && !(entry.topic === 'architektura' && item.n !== 'Praha'));
        const targets = [...(towns.length && (!others.length || rng() < 0.7) ? shuffle(towns, rng) : []), ...shuffle(others, rng), ...shuffle(towns, rng)];
        for (const pick of targets.slice(0, 3)) {
            const points = [pick.xy];
            for (const other of shuffle(all, rng)) {
                if (points.length >= 4) break;
                if (points.every(point => Math.hypot(point[0] - other.xy[0], point[1] - other.xy[1]) > span * 0.16)) points.push(other.xy);
            }
            if (points.length < 4) continue;
            const letters = ['A', 'B', 'C', 'D'];
            const order = shuffle([0, 1, 2, 3], rng);
            const choices = order.map((source, slot) => ({ label: letters[slot], correct: source === 0, point: points[source] }));
            return { kind: 'map', prompt: `Kde ${forms.in} ${BUILDING_CATEGORIES.has(pick.item.c) ? 'stojí' : 'leží'} ${pick.item.n}?`, choices, territory: item.id, answerLabel: pick.item.n };
        }
        return null;
    };

    // --- Mytologie: „Která z těchto postav patří do řecké mytologie?“ (nesprávné možnosti z nepříbuzných kultur) ---
    // Kultura jde pro území, má-li aspoň MYTH_MIN_KNOWN známých postav
    const MYTH_MIN_KNOWN = 3;
    const mythCulturesFor = ({ item, pools, level }) => Object.keys(MYTHS).filter(culture => {
        const found = pools.myths.get(culture) || [];
        return MYTHS[culture].name && MYTHS[culture].lands.includes(item.id) && found.filter(entry => entry.known).length >= MYTH_MIN_KNOWN && found.some(entry => usable(entry, level));
    });
    const mythQuestion = (ctx) => {
        const { item, level, rng, pools } = ctx;
        for (const culture of shuffle(mythCulturesFor(ctx), rng)) {
            const related = new Set([culture, ...(MYTHS[culture].near || [])]);
            const own = pools.myths.get(culture).filter(entry => usable(entry, level) && !revealsTerritory(entry.label, item, pools));
            const others = [...pools.myths.keys()].filter(other => !related.has(other));
            for (const pick of shuffle(levelWindow(own, level), rng).slice(0, 4)) {
                // Nesprávné možnosti ze tří různých nepříbuzných kultur (Zeus, Thór, Anubis, Šiva)
                const used = new Set([pick.key]);
                const wrong = [];
                for (const other of shuffle(others, rng)) {
                    const found = pools.myths.get(other).filter(entry => usable(entry, level) && !used.has(entry.key));
                    if (!found.length) continue;
                    const hit = found[Math.floor(rng() * found.length)];
                    used.add(hit.key);
                    wrong.push(hit);
                    if (wrong.length >= 3) break;
                }
                const choices = options({ label: pick.label }, wrong.map(entry => ({ label: entry.label })), rng);
                if (choices) return { kind: 'myth', prompt: `Která z těchto postav patří ${MYTHS[culture].name}?`, choices, topic: 'mytologie' };
            }
        }
        return null;
    };

    // --- Rodiny otázek ---
    // Obory a jejich podíl na otázkách (obor, který pro území nejde, svůj podíl rozdělí mezi ostatní); rodina nejvýš FAMILY_CAP
    const DOMAINS = { geo: 0.2, history: 0.2, culture: 0.24, life: 0.12, science: 0.08, sport: 0.11, nature: 0.05 };
    const FAMILY_CAP = 0.12;
    // w = váhy rodiny v oboru podle úrovně 0–3 (snadné rodiny nízko víc, mapa a čísla výš víc); states / kraje = na které mapě
    // rodina je; ready(ctx, spec) = jde pro území (bez ready vždy, jen může otázku nesložit). Fakta: prompt(forms, item, choices),
    // near = false: nesprávné možnosti ne od sousedů, places: hlídat stejný název místa v cíli, minKnown: kolik známých odpovědí
    // území potřebuje, lenient: místa (zeměpis) jdou i bez známé odpovědi (factReady)
    const fact = (id, domain, kind, prompt, extra = {}) => ({ id, domain, kind, w: [1, 1, 1, 1], states: true, kraje: kind === 'person', minKnown: 1, lenient: domain === 'geo',
        ready: factReady, build: (ctx, spec) => factQuestion(spec, ctx), ...extra,
        // V kraji rozhoduje místo narození („Která z těchto osobností se narodila v Libereckém kraji?“)
        prompt: kind === 'person' && id !== 'band' ? (f, item, found) => { const text = prompt(f, item, found); return item.loc ? text.replace(/ pochází .*$/, ` se narodila ${f.in}?`) : text; } : prompt });
    // „Která z těchto osobností astronomie (a kosmonautiky) …“ podle toho, kdo mezi možnostmi je
    const astronomyWord = (found) => {
        const kinds = new Set(found.map(entry => (/^kosmonaut/.test(entry.sub) ? 'kosmonautiky' : 'astronomie')));
        return kinds.size > 1 ? 'astronomie a kosmonautiky' : [...kinds][0];
    };
    const FAMILIES = [
        // Zeměpis
        { id: 'capital', domain: 'geo', w: [1.15, 1, 0.8, 0.5], states: true, kraje: true, build: capitalQuestion },
        { id: 'flag', domain: 'geo', w: [1.15, 1, 0.8, 0.5], states: true, kraje: true, build: flagQuestion },
        { id: 'neighbour', domain: 'geo', w: [1.1, 1, 0.8, 0.6], states: true, kraje: true, build: neighbourQuestion },
        { id: 'map', domain: 'geo', w: [0.7, 1, 1.2, 1.3], states: true, kraje: true, build: mapQuestion },
        fact('city', 'geo', 'place', (f) => `Které z těchto měst leží ${f.in}?`, { kraje: true, places: true }),
        fact('building', 'geo', 'place', (f) => `Která z těchto staveb stojí ${f.in}?`, { kraje: true, places: true }),
        fact('castle', 'geo', 'place', (f) => `Který z těchto hradů a zámků stojí ${f.in}?`, { states: false, kraje: true, places: true }),
        fact('mountain', 'geo', 'place', (f, item, found) => `${found.every(entry => !PEAK_TYPES.has(entry.sub)) ? 'Které z těchto pohoří' : 'Která z těchto hor'} leží ${f.in}?`, { kraje: true, near: false, places: true }),
        fact('lake', 'geo', 'place', (f, item, found) => (found.every(entry => entry.sub === 'jezero') ? `Které z těchto jezer leží ${f.in}?` : `Která z těchto vodních ploch leží ${f.in}?`), { kraje: true, near: false, places: true }),
        fact('island', 'geo', 'place', (f) => `Který z těchto ostrovů leží ${f.in}?`, { near: false, places: true, w: [0.8, 1, 1, 1] }),
        fact('nature', 'geo', 'place', (f) => `Které z těchto přírodních míst leží ${f.in}?`, { kraje: true, near: false, places: true }),
        fact('river', 'geo', 'place', (f) => `Která z těchto řek teče ${f.in}?`, { near: false, places: true }),
        fact('region', 'geo', 'place', (f) => `Který z těchto regionů leží ${f.in}?`, { near: false, places: true, w: [0.8, 1, 1.1, 1.1] }),
        { id: 'population', domain: 'geo', w: [0.8, 1, 1.1, 1.1], states: true, kraje: false, build: (ctx) => numberQuestion('population', ctx) },
        { id: 'area', domain: 'geo', w: [0.8, 1, 1.1, 1.1], states: true, kraje: false, build: (ctx) => numberQuestion('area', ctx) },
        { id: 'bigcity', domain: 'geo', w: [0.8, 1, 1.1, 1.1], states: true, kraje: true, build: cityQuestion },
        // Historie
        fact('ruler', 'history', 'person', (f) => `Která z těchto osobností stála v čele ${f.of}?`),
        fact('politician', 'history', 'person', (f) => `Která z těchto osobností politiky pochází ${f.from}?`),
        fact('historic', 'history', 'person', (f) => `Která z těchto osobností pochází ${f.from}?`, { w: [0.7, 0.8, 0.8, 0.8] }),
        fact('battle', 'history', 'history', (f) => `Která z těchto bitev se odehrála ${f.in}?`, { kraje: true, w: [0.8, 1, 1, 1] }),
        // Události v krajích ne: v datech jsou jen čtyři (tři v Praze s Prahou v názvu), na čtyři možnosti nestačí
        fact('event', 'history', 'history', (f) => `Která z těchto událostí se odehrála ${f.in}?`),
        // Kultura
        fact('writer', 'culture', 'person', (f) => `Která z těchto literárních osobností pochází ${f.from}?`),
        fact('book', 'culture', 'work', (f) => `Které z těchto literárních děl pochází ${f.from}?`),
        fact('musician', 'culture', 'person', (f) => `Která z těchto hudebních osobností pochází ${f.from}?`),
        fact('band', 'culture', 'person', (f, item) => (item.loc ? `Která z těchto kapel vznikla ${f.in}?` : `Která z těchto kapel pochází ${f.from}?`), { kraje: true, w: [0.8, 0.8, 0.8, 0.8] }),
        fact('music-work', 'culture', 'work', (f) => `Které z těchto hudebních děl pochází ${f.from}?`, { w: [0.8, 0.8, 0.8, 0.8] }),
        // Opera „z Itálie“ by mohla znamenat i operu, která se v Itálii odehrává (Carmen ve Španělsku): proto podle skladatele
        fact('opera', 'culture', 'work', (f, item, found) => `Kterou z těchto ${found.every(entry => entry.sub === 'opera') ? 'oper' : 'oper a operet'} složil skladatel nebo skladatelka ${f.from}?`, { w: [0.8, 0.8, 0.8, 0.8] }),
        fact('artist', 'culture', 'person', (f) => `Která z těchto osobností výtvarného umění pochází ${f.from}?`),
        // Obraz „z Francie“ by mohl znamenat i obraz v Louvru nebo namalovaný v Paříži cizincem: proto podle malíře (a socha podle sochaře)
        fact('painting', 'culture', 'work', (f) => `Který z těchto obrazů namaloval malíř nebo malířka ${f.from}?`, { w: [0.8, 0.8, 0.8, 0.8] }),
        fact('sculpture', 'culture', 'work', (f) => `Kterou z těchto soch vytvořil sochař nebo sochařka ${f.from}?`, { w: [0.7, 0.7, 0.7, 0.7] }),
        fact('architect', 'culture', 'person', (f) => `Která z těchto osobností architektury pochází ${f.from}?`, { w: [0.6, 0.7, 0.8, 0.8] }),
        fact('filmmaker', 'culture', 'person', (f) => `Která z těchto osobností filmové režie pochází ${f.from}?`, { w: [0.8, 0.8, 0.8, 0.8] }),
        fact('actor', 'culture', 'person', (f) => `Která z těchto hereckých osobností pochází ${f.from}?`),
        fact('film', 'culture', 'work', (f) => `Který z těchto filmů pochází ${f.from}?`),
        // Věda
        fact('physicist', 'science', 'person', (f) => `Která z těchto osobností fyziky pochází ${f.from}?`),
        fact('astronomer', 'science', 'person', (f, item, found) => `Která z těchto osobností ${astronomyWord(found)} pochází ${f.from}?`),
        fact('chemist', 'science', 'person', (f) => `Která z těchto osobností chemie pochází ${f.from}?`),
        fact('invention', 'science', 'work', (f) => `Který z těchto vynálezů pochází ${f.from}?`),
        // Sport
        fact('athlete', 'sport', 'person', (f) => `Která z těchto sportovních osobností pochází ${f.from}?`),
        fact('club', 'sport', 'sport', (f) => `Který z těchto sportovních klubů sídlí ${f.in}?`, { kraje: true }),
        fact('venue', 'sport', 'sport', (f) => `Které z těchto sportovišť se nachází ${f.in}?`, { kraje: true, w: [0.8, 0.9, 1, 1] }),
        fact('olympics', 'sport', 'sport', (f) => `Které z těchto olympijských her se konaly ${f.in}?`),
        // Příroda a mytologie
        fact('dog', 'nature', 'nature', (f) => `Které z těchto plemen psů pochází ${f.from}?`),
        { id: 'myth', domain: 'nature', kind: 'myth', w: [1, 1, 1, 1], states: true, kraje: false, ready: (ctx) => mythCulturesFor(ctx).length > 0, build: mythQuestion }
    ];
    const FAMILY_IDS = FAMILIES.map(family => family.id);
    const FAMILY_DOMAIN = Object.fromEntries(FAMILIES.map(family => [family.id, family.domain]));
    // Rodiny dostupné na mapě (states / kraje) seřazené podle váhy pro úroveň
    const kindsFor = (level, kraje = false) => {
        const lv = Math.max(0, Math.min(3, Math.round(Number(level) || 0)));
        return FAMILIES.filter(family => (kraje ? family.kraje : family.states)).sort((a, b) => b.w[lv] - a.w[lv]).map(family => family.id);
    };
    // Podíly rodin pro území: obor podle DOMAINS (podíly chybějících oborů se rozdělí mezi přítomné), v oboru podle vah úrovně;
    // rodina nad FAMILY_CAP dostane FAMILY_CAP a přebytek se rozdělí mezi ostatní (u území s málo rodinami jen tolik, kolik jde)
    const familyShares = (families, level) => {
        const inDomain = {};
        families.forEach(family => { inDomain[family.domain] = (inDomain[family.domain] || 0) + family.w[level]; });
        const total = Object.keys(inDomain).reduce((sum, domain) => sum + DOMAINS[domain], 0);
        const shares = families.map(family => (DOMAINS[family.domain] / total) * (family.w[level] / inDomain[family.domain]));
        const capped = new Set();
        for (let round = 0; round < families.length; round++) {
            const over = shares.map((share, i) => (!capped.has(i) && share > FAMILY_CAP ? i : -1)).filter(i => i >= 0);
            if (!over.length) break;
            let excess = 0;
            over.forEach(i => { excess += shares[i] - FAMILY_CAP; shares[i] = FAMILY_CAP; capped.add(i); });
            const free = shares.reduce((sum, share, i) => sum + (capped.has(i) ? 0 : share), 0);
            if (!(free > 0)) break;
            shares.forEach((share, i) => { if (!capped.has(i)) shares[i] = share * (free + excess) / free; });
        }
        return shares;
    };
    // Pořadí rodin pro tah: náhodně podle podílů (Efraimidis–Spirakis); rodina, která otázku nesloží, předá tah další v pořadí
    const weightedOrder = (families, shares, rng) => families.map((family, i) => ({ family, key: rng() ** (1 / Math.max(1e-6, shares[i])) })).sort((a, b) => b.key - a.key).map(entry => entry.family);
    const contextOf = (data, item, level, topics, rng) => ({ data, item, level, rng, kraje: isKraje(data), topics, pools: poolsOf(data, topics || {}), forms: formsOf(item) });
    const readyFamilies = (ctx) => FAMILIES.filter(entry => (ctx.kraje ? entry.kraje : entry.states) && (!entry.ready || entry.ready(ctx, entry)));
    // Plán otázek území na úrovni: rodiny, které jdou, a jejich podíly (pro testy a ladění)
    const familyPlan = ({ data, territory, level = 0, topics = {} }) => {
        const item = indexMap(data).byId.get(territory);
        if (!item) return [];
        const ctx = contextOf(data, item, Math.max(0, Math.min(3, Math.round(Number(level) || 0))), topics, () => 0.5);
        const families = readyFamilies(ctx);
        const shares = familyShares(families, ctx.level);
        return families.map((family, i) => ({ id: family.id, domain: family.domain, share: shares[i] }));
    };
    // --- Otázky Mudrlanta o položkách území: formy a skupiny ---
    // Tah se ptá jako hlavní hra na věci, které k území patří (stavby, osobnosti, díla, místa, události): popis se zakrytým názvem,
    // fakta, obrázek, letopočet. Záhlaví („Útok na Francii“) území prozradí, proto jsou všechny čtyři možnosti ze stejného území,
    // rodiny a tématu (u osob i stejného pohlaví, popis ho prozradí tvarem slov): podle národnosti ani druhu nejde nic vyloučit.
    // Položka, ke které se tři takové možnosti nenajdou (se známostí podle úrovně: na 0–1 jen známé, výš i méně známé, nikdy pro
    // znalce), se neptá; rodina bez takové položky také ne. Skupiny: mudrlant (asi 70 %: popis, fakta, letopočet, obrázek – jeden
    // obrázek a čtyři možnosti textem), formy (asi 15 %: bod na mapě, odhad čísla) a stát (asi 15 %: vlajka, hlavní město, soused). Dvě
    // jména téže věci (stejné místo, stejný výrazný kmen jména) mezi možnostmi nejsou (nearDuplicate). Území bez položek pro skupinu mudrlant
    // dostane její podíl vztahovými rodinami („Která z těchto staveb stojí ve Francii?“); jinak jsou jen poslední zálohou.
    // Popis a obrázek potřebují síť: buildQuestion vrátí rozpracovanou otázku (pending: možnosti už jsou dané) a prepareQuestion ji
    // doplní přes roundFor (app.js: createRoundData jako v hlavní hře); když roundFor selže, nevrátí, co forma potřebuje, nebo
    // nestihne ROUND_TIMEOUT, přijde místní otázka ze stejného semínka (local: bez forem, které potřebují síť).
    const cached = (ctx, key, compute) => {
        if (!ctx.memo) ctx.memo = new Map();
        if (!ctx.memo.has(key)) ctx.memo.set(key, compute());
        return ctx.memo.get(key);
    };
    // ask = otázka u popisu a faktů, photo = otázka u obrázku: jeden obrázek a čtyři možnosti textem, u každé rodiny, jejíž obrázek
    // název nenese (stavby, místa, osoby, díla výtvarného umění, plemena); rodina bez ní na obrázek nejde: obal knihy, plakát filmu,
    // znak klubu a emblém olympiády nesou název, bitva, událost a vynález mívají obraz scény, tabuli nebo nákres s popiskem;
    // photoOf = obrázek jen u druhu, který jde z fotky poznat (řeky, jezera, ostrovy a pohoří bez obrázku), noText = text před odpovědí téma neukazuje (regiony), person = osoby
    const PERSON_ASK = { ask: 'Kdo to je?', photo: 'Kdo je na obrázku?', person: true };
    // Hory a sopky, nebo pohoří (podle toho, co mezi možnostmi je)
    const mountainWord = (found) => (found.every(entry => PEAK_TYPES.has(entry.sub)) ? 'Která hora' : found.every(entry => entry.sub === 'pohoří') ? 'Které pohoří' : 'Která hora nebo pohoří');
    // Příroda, kterou jde z fotky poznat (rezervace, parky a pouště ne)
    const SIGHT_TYPES = new Set(['vodopád', 'jeskyně', 'kaňon', 'skála', 'skalní útvar', 'skalní suk', 'ledovec', 'kráter']);
    const MUDRLANT = {
        city: { ask: 'Které město to je?', photo: 'Které město je na fotce?' },
        building: { ask: 'Která stavba to je?', photo: 'Co je to za stavbu?' },
        castle: { ask: 'Který hrad nebo zámek to je?', photo: 'Který hrad nebo zámek je na fotce?' },
        mountain: { ask: (src, found) => `${mountainWord(found)} to je?`, photoOf: (src) => PEAK_TYPES.has(src.ty), photo: (src, found) => `${mountainWord(found)} je na fotce?` },
        lake: { ask: (src, found) => (found.every(entry => entry.sub === 'jezero') ? 'Které jezero to je?' : 'Která vodní plocha to je?') },
        island: { ask: (src) => (src.ty === 'souostroví' ? 'Které souostroví to je?' : 'Který ostrov to je?') },
        nature: { ask: (src, found) => (found.every(entry => entry.sub === 'národní park') ? 'Který národní park to je?' : 'Které přírodní místo to je?'), photoOf: (src) => SIGHT_TYPES.has(src.ty), photo: 'Které přírodní místo je na fotce?' },
        river: { ask: 'Která řeka to je?' },
        region: { ask: 'Který region to je?', noText: true, photo: (src) => (src.it === 'v' ? 'Kterému regionu patří tato vlajka?' : 'Kterému regionu patří tento znak?') },
        band: { ask: 'Která kapela to je?', photo: 'Která kapela je na fotce?' },
        book: { ask: 'Které dílo to je?' },
        'music-work': { ask: (src, found) => (found.every(entry => (entry.srcs.hudba.f || {}).kind === 'album') ? 'Které album to je?' : 'Které hudební dílo to je?') },
        opera: { ask: (src, found) => (found.every(entry => entry.sub === 'opera') ? 'Která opera to je?' : 'Která opera nebo opereta to je?') },
        painting: { ask: 'Který obraz to je?', photo: 'Který obraz to je?' },
        sculpture: { ask: 'Která socha to je?', photo: 'Která socha to je?' },
        film: { ask: 'Který film to je?' },
        invention: { ask: 'Který vynález to je?' },
        club: { ask: 'Který sportovní klub to je?' },
        venue: { ask: 'Které sportoviště to je?', photo: 'Které sportoviště je na fotce?' },
        battle: { ask: 'Která bitva to je?' },
        event: { ask: 'Která událost to je?' },
        dog: { ask: 'Které plemeno psa to je?', photo: 'Které plemeno psa je na fotce?' }
    };
    PEOPLE.forEach(([id]) => { if (!MUDRLANT[id]) MUDRLANT[id] = PERSON_ASK; });
    const MUDRLANT_IDS = Object.keys(MUDRLANT);
    const srcOf = (entry, topic = entry.topic) => entry.srcs[topic];
    // Obrázek, který otázka na obrázek opravdu ukáže (app.js conquestRound jako hlavní hra): u staveb Architektury, obrazů a soch
    // Umění a vlajek a znaků obrázek otázky, jinak jen skutečná fotka (.jpg, .webp; kresbu, mapu ani .png či .tif hlavní hra
    // za fotku nebere a otázka by skončila místní zálohou); jen druhy, které jde z fotky poznat (photoOf)
    const SHOWN_IMAGE = { architektura: (src) => BUILDING_CATEGORIES.has(src.c), umeni: (src) => src.c === 'obrazy' || src.c === 'sochy', vlajky: () => true };
    const hasImage = (entry, spec = null) => {
        const src = srcOf(entry);
        if (!src || !src.im || !src.ih || (spec && spec.photoOf && !spec.photoOf(src))) return false;
        const shown = SHOWN_IMAGE[entry.topic];
        return Boolean(shown && shown(src)) || !(core && core.isRealPhoto) || core.isRealPhoto(src.im);
    };
    // Položky rodiny, pro které je území správnou odpovědí (vazba bez dvojí národnosti, jmenovců a sporů) a které jdou na této
    // úrovni, od nejznámější
    const ownEntries = (ctx, id) => cached(ctx, `own|${id}`, () => {
        const family = ctx.pools.families.get(id);
        const found = family && family.byTerritory ? family.byTerritory.get(ctx.item.id) : null;
        return found ? found.filter(entry => entry.ok.includes(ctx.item.id) && usable(entry, ctx.level)) : [];
    });
    // Možnosti otázky Mudrlanta o místech na úrovni 0–1: správná odpověď je známé místo, nesprávné možnosti napřed známá místa, a když
    // jich v území není dost, i méně známá (ne pro znalce) – místa jsou mírnější jako u vztahových rodin. Území s malým počtem známých
    // míst (Afrika: Keňa má jedno známé jezero a tři méně známá, Alžírsko tři známá pohoří) tak mají popis, fakta i obrázek, ne jen
    // letopočet; poznat je potřeba jen známé místo. Osoby a díla zůstávají na úrovni 0–1 jen známé
    const PLACE_FAMILIES = new Set(['city', 'building', 'castle', 'mountain', 'lake', 'island', 'nature', 'river', 'region', 'venue']);
    const choiceEntries = (ctx, id) => cached(ctx, `choices|${id}`, () => {
        if (ctx.level > 1 || !PLACE_FAMILIES.has(id)) return ownEntries(ctx, id);
        const family = ctx.pools.families.get(id);
        const found = family && family.byTerritory ? family.byTerritory.get(ctx.item.id) : null;
        return found ? found.filter(entry => entry.ok.includes(ctx.item.id) && !entry.expert) : [];
    });
    // Rodiny, ze kterých jde pro území otázka Mudrlanta v dané formě: položka použitelná jako odpověď (u obrázku s obrázkem) a aspoň
    // čtyři možnosti jejího tématu; jako rodiny pro losování podle oborů (familyShares)
    const mudrlantFamilies = (ctx, form) => cached(ctx, `mudrlant|${form}`, () => MUDRLANT_IDS.filter(id => {
        const spec = MUDRLANT[id];
        if ((form === 'photo' && !spec.photo) || (form === 'text' && spec.noText)) return false;
        const pool = choiceEntries(ctx, id);
        const answers = pool.filter(entry => usable(entry, ctx.level) && (form !== 'photo' || hasImage(entry, spec)));
        return answers.some(answer => pool.filter(entry => entry.srcs[answer.topic]).length >= 4);
    }).map(id => ({ id, domain: FAMILY_DOMAIN[id], w: [1, 1, 1, 1] })));
    // Tři nesprávné možnosti k položce: ze stejného území, rodiny i tématu, osoby stejného pohlaví; napřed stejná kategorie a druh
    // (ke katedrále katedrály: druh je u otázky vidět a popis ho říká), nízko nejznámější, výš podobně známé; názvy různé a žádný není
    // částí jiného (Louvre – Palais du Louvre) ani jen jiným tvarem téhož (Pařížská mírová smlouva – Pařížské mírové smlouvy)
    const sexOf = (src) => (src && src.sx === 'f' ? 'f' : 'm');
    const stemsOf = (text) => namePlain(text).split(' ').filter(Boolean).map(word => (word.length >= 5 ? word.slice(0, word.length - 2) : word));
    const sameStems = (a, b) => { const x = stemsOf(a); const y = stemsOf(b); return x.length === y.length && x.every((stem, i) => stem === y[i]); };
    const clash = (a, b) => namePlain(a) === namePlain(b) || sameStems(a, b) || Boolean(core && core.isNamePart && core.isNamePart(a, b));
    // Dvě jména téže věci (Puskás Aréna a Stadion Ference Puskáse: nový a starý stadion na stejném místě, dvě katedrály na jednom
    // místě s jiným názvem): stavby, sportoviště a místa blíž než NEAR_KM od sebe, nebo jména se stejným výrazným kmenem (aspoň
    // 5 písmen bez diakritiky). Kmen se nepočítá u obecných slov druhu a zasvěcení (stadion, katedrála, Saint, svatého), běžných
    // přídavných jmen názvů (Městský, Národní) a jmen měst a území (Lech Poznań – Warta Poznań); u osob jen příjmení (ne Václav)
    const NEAR_KM = 1;
    const COORD_FAMILIES = new Set(['city', 'building', 'castle', 'mountain', 'lake', 'island', 'nature', 'venue']);
    const coordsOf = (entry) => {
        for (const src of Object.values(entry.srcs || {})) if (Number.isFinite(src.la) && Number.isFinite(src.lo)) return { la: src.la, lo: src.lo };
        return null;
    };
    const distanceKm = (a, b) => (core && core.distanceKm ? core.distanceKm(a, b) : Math.hypot(a.la - b.la, (a.lo - b.lo) * Math.cos(a.la * Math.PI / 180)) * 111.2);
    // Jmenovci s jiným pořadovým číslem (Přemysl Otakar I. a II., Fridrich Vilém I. a III.) jsou dvě různé osoby (quiz-core sameNameStem)
    const nearDuplicate = (a, b, family, ctx, person = false) => {
        // Položky téhož článku Wikipedie (Boson W a Boson Z → Bosony W a Z) nebo ze společného článku („X a Y“): popis sedí na obě
        const x = a && a.srcs ? a.srcs[a.topic] : null;
        const y = b && b.srcs ? b.srcs[b.topic] : null;
        if (x && y && core && core.sameArticle && core.sameArticle(x, y)) return true;
        if (COORD_FAMILIES.has(family)) {
            const x = coordsOf(a);
            const y = coordsOf(b);
            if (x && y && distanceKm(x, y) < NEAR_KM) return true;
        }
        return core.sameNameStem(a.label, b.label, { person, places: (ctx.pools && ctx.pools.placeStems) || new Set() });
    };
    const distractorsFor = (pick, own, spec, ctx, family = '') => {
        const topic = pick.topic;
        const src = srcOf(pick);
        const ranked = own.filter(entry => entry !== pick && entry.srcs[topic] && sortOf(family, entry) === sortOf(family, pick) && (!spec.person || sexOf(entry.srcs[topic]) === sexOf(src)))
            .map(entry => {
                const other = entry.srcs[topic];
                const fame = ctx.level <= 1 ? entry.fame : Math.abs(entry.fame - pick.fame);
                return { entry, score: (other.c === src.c ? 0 : 4) + (other.ty && other.ty === src.ty ? 0 : 3) + fame + ctx.rng() * 0.8 };
            }).sort((a, b) => a.score - b.score);
        const chosen = [];
        for (const { entry } of ranked) {
            if ([pick, ...chosen].some(other => clash(other.label, entry.label) || nearDuplicate(other, entry, family, ctx, Boolean(spec.person)))) continue;
            chosen.push(entry);
            if (chosen.length === 3) break;
        }
        return chosen.length === 3 ? chosen : null;
    };
    // Rodiny bez oborů posledních otázek a bez druhů, které hráč nedávno měl (ctx.skip, nastavuje buildQuestion)
    const freshFamilies = (ctx, form, families) => (ctx.skip ? families.filter(family => !ctx.skip.domains.has(family.domain) && !ctx.skip.kinds.has(`${form}:${family.id}`)) : families);
    // Otázka Mudrlanta (popis, fakta, obrázek): rodina podle oborů, položka podle úrovně, možnosti z území; obsah doplní prepareQuestion
    const mudrlantQuestion = (ctx, form, used) => {
        const { level, rng } = ctx;
        const families = freshFamilies(ctx, form, mudrlantFamilies(ctx, form));
        for (const family of weightedOrder(families, familyShares(families, level), rng).slice(0, 8)) {
            const spec = MUDRLANT[family.id];
            const own = choiceEntries(ctx, family.id);
            const fresh = own.filter(entry => !used.has(entry.key) && usable(entry, level) && (form !== 'photo' || hasImage(entry, spec)));
            const picks = [...new Set([...shuffle(levelWindow(fresh, level), rng), ...shuffle(fresh, rng)])].slice(0, 6);
            for (const pick of picks) {
                const wrong = distractorsFor(pick, own, spec, ctx, family.id);
                const choices = wrong && options({ label: pick.label }, wrong.map(entry => ({ label: entry.label })), rng);
                if (!choices) continue;
                const ask = form === 'photo' ? spec.photo : spec.ask;
                // Štítek druhu („katedrála“) se ukáže, jen když ho mají všechny čtyři možnosti (jinak by odpověď napověděl)
                const sameType = wrong.every(entry => (srcOf(entry, pick.topic).ty || '') === (srcOf(pick).ty || ''));
                return {
                    kind: 'mudrlant', form, family: family.id, prompt: typeof ask === 'function' ? ask(srcOf(pick), [pick, ...wrong]) : ask, choices, topic: pick.topic,
                    answerItem: pick.label, sameType, pending: true, request: { form, topic: pick.topic, q: pick.q, wrong: wrong.map(entry => entry.q) }
                };
            }
        }
        return null;
    };

    // --- Letopočet: „V jakém roce se narodil Victor Hugo?“ (položka území, čtyři roky po stejném kroku, správný na náhodném místě) ---
    // field = pole z dat (první, které položka má), min = nejstarší rok (stavby až od roku 1800: u starších data míchají začátek
    // a konec stavby), latest = nejpozdější rok mezi možnostmi, when = jen některé názvy. Název s letopočtem (olympiády) ne
    // Názvy děl v uvozovkách; název s otazníkem, vykřičníkem nebo uvozovkami (Co dělat?) se do otázky nedává
    const TITLED = new Set(['book', 'music-work', 'opera', 'painting', 'sculpture', 'film']);
    const YEARS = {
        book: { field: 'year', ask: (label) => `Kdy vzniklo dílo „${label}“?` },
        'music-work': { field: 'year', from: 1500, ask: (label, src) => ((src.f || {}).kind === 'album' ? `Kdy vyšlo album „${label}“?` : (src.f || {}).kind === 'pisen' ? `Kdy vznikla píseň „${label}“?` : `Kdy vznikla skladba „${label}“?`) },
        opera: { field: 'year', from: 1600, ask: (label, src) => `Kdy vznikla ${src.ty === 'opereta' ? 'opereta' : 'opera'} „${label}“?` },
        painting: { field: 'year', ask: (label) => `Kdy vznikl obraz „${label}“?` },
        sculpture: { field: 'year', ask: (label) => `Kdy vznikla socha „${label}“?` },
        film: { field: 'year', from: 1900, ask: (label) => `Kdy měl premiéru film „${label}“?` },
        band: { field: 'from', from: 1950, ask: (label) => `Kdy vznikla kapela ${label}?` },
        club: { field: 'from', from: 1850, ask: (label) => `Kdy vznikl klub ${label}?` },
        venue: { field: 'opened', from: 1850, ask: (label, src) => (src.ty === 'stadion' ? `Kdy se otevřel ${/stadion/i.test(label) ? '' : 'stadion '}${label}?` : `Od kterého roku slouží sportu ${label}?`) },
        battle: { field: 'year', when: (label) => /^Bitva /.test(label), ask: (label) => `Kdy se odehrála ${label.charAt(0).toLocaleLowerCase('cs')}${label.slice(1)}?` },
        // Události, které trvaly roky (Holokaust, epidemie, krize), jedno datum nemají
        event: { field: 'year', skip: /^(?:epidemie|krize|hladomor|expedice|proces|protest)$/, skipLabel: /Holokaust/, ask: (label) => `Kdy to bylo: ${label}?` },
        building: { field: ['year', 'y'], min: 1800, from: 1700, ask: (label) => `Ze kterého roku je ${label}?` }
    };
    const THIS_YEAR = new Date().getFullYear();
    // Osoby: rok narození (žádná možnost mladší než 16 let)
    PEOPLE.forEach(([id]) => { if (MUDRLANT[id] === PERSON_ASK) YEARS[id] = { field: 'born', latest: THIS_YEAR - 16, ask: (label, src) => `Kdy se ${src.sx === 'f' ? 'narodila' : 'narodil'} ${label}?` }; });
    // Krok mezi roky podle doby (u dávných dějin větší) a úrovně (nízko daleko od sebe)
    const YEAR_STEP = [3, 2.2, 1.6, 1.2];
    const yearGap = (value) => (value >= 1950 ? 6 : value >= 1900 ? 9 : value >= 1700 ? 15 : value >= 1400 ? 30 : 60);
    const yearText = (value) => (core && core.formatYear ? core.formatYear(value) : String(value));
    const yearOf = (id, entry) => {
        const spec = YEARS[id];
        if (spec.when && !spec.when(entry.label)) return null;
        if (/\d{3,4}/.test(entry.label) || (TITLED.has(id) && /[?!.…„“]/.test(entry.label)) || (spec.skipLabel && spec.skipLabel.test(entry.label)) || (spec.skip && spec.skip.test(entry.sub || srcOf(entry).ty || ''))) return null;
        for (const src of Object.values(entry.srcs)) {
            for (const key of [].concat(spec.field)) {
                const value = (src.f || {})[key];
                if (Number.isInteger(value) && value >= (spec.min || 1000) && value <= (spec.latest || THIS_YEAR)) return value;
            }
        }
        return null;
    };
    const yearEntries = (ctx) => cached(ctx, 'years', () => Object.keys(YEARS).flatMap(id => ownEntries(ctx, id).map(entry => ({ id, entry, value: yearOf(id, entry) })).filter(row => row.value !== null)));
    // Čtyři roky po kroku, žádný v budoucnosti (ani po latest) ani dřív, než dává smysl (from: kapela z roku 1875 ne). U nedávného
    // roku se krok zmenší tak, aby aspoň jedna možnost mohla být pozdější: poslední rok by jinak byl vždycky správný
    const yearChoices = (year, level, rng, latest = THIS_YEAR, from = 0) => {
        const after = latest - year;
        const before = Math.max(0, year - from);
        let step = Math.max(2, Math.round(yearGap(year) * YEAR_STEP[level]));
        if (after >= 3) step = Math.min(step, after);
        step = Math.max(2, Math.min(step, Math.floor((latest - from) / 3)));
        const lowest = Math.max(0, 3 - Math.floor(after / step));
        const highest = Math.max(lowest, Math.min(3, Math.floor(before / step)));
        const at = lowest + Math.floor(rng() * (highest - lowest + 1));
        const choices = [0, 1, 2, 3].map(i => ({ label: yearText(year + step * (i - at)), correct: i === at }));
        return distinctLabels(choices) ? choices : null;
    };
    // Položka podle rodin (losování podle oborů, ať nepřeváží spisovatelé) a úrovně
    const pickByFamily = (ctx, rows, form) => {
        const families = freshFamilies(ctx, form, [...new Set(rows.map(row => row.id))].map(id => ({ id, domain: FAMILY_DOMAIN[id] || 'geo', w: [1, 1, 1, 1] })));
        const family = weightedOrder(families, familyShares(families, ctx.level), ctx.rng)[0];
        if (!family) return null;
        const own = rows.filter(row => row.id === family.id);
        const pick = shuffle(levelWindow(own.map(row => row.entry), ctx.level), ctx.rng)[0];
        return own.find(row => row.entry === pick) || null;
    };
    const yearQuestion = (ctx, used) => {
        const row = pickByFamily(ctx, yearEntries(ctx).filter(other => !used.has(other.entry.key)), 'year');
        // Politik ani zpěvačka narození po roce 2000 by byli zjevně špatně (u sportovců ne)
        const latest = row && YEARS[row.id].field === 'born' && row.id !== 'athlete' ? Math.min(YEARS[row.id].latest, Math.max(row.value + 3, 2000)) : row && YEARS[row.id].latest;
        const choices = row && yearChoices(row.value, ctx.level, ctx.rng, latest, YEARS[row.id].from);
        if (!choices) return null;
        const src = Object.values(row.entry.srcs).find(other => other.sx) || srcOf(row.entry);
        return { kind: 'year', form: 'year', family: row.id, prompt: YEARS[row.id].ask(row.entry.label, src), choices, topic: row.entry.topic, answerItem: row.entry.label };
    };

    // --- Odhad čísla: výška hory nebo věže, délka řeky, rozloha ostrova či jezera, kapacita stadionu, obyvatelé české obce; jinak
    // obyvatelé a rozloha státu nebo největší město (rodiny population, area, bigcity). Čtyři hodnoty po násobcích (nízko daleko od sebe),
    // zaokrouhlené na 2 platné číslice; max = víc nemá smysl nabízet (hora nad Mount Everestem)
    const TOWER_TYPES = new Set(['mrakodrap', 'rozhledna', 'věž', 'vysílač', 'televizní věž', 'šikmá věž']);
    const MAGNITUDES = [
        { id: 'mountain', field: 'elev', unit: ' m', min: 300, max: 8900, when: (src) => PEAK_TYPES.has(src.ty), ask: (label) => `Jakou nadmořskou výšku přibližně má ${label}?` },
        { id: 'river', field: 'len', unit: ' km', min: 80, max: 7000, ask: (label) => `Jak dlouhá je přibližně řeka ${label}?` },
        { id: 'building', field: 'h', unit: ' m', min: 100, max: 900, when: (src) => TOWER_TYPES.has(src.ty), ask: (label) => `Kolik metrů přibližně měří ${label}?` },
        { id: 'island', field: 'area', unit: ' km²', min: 20, when: (src) => src.ty === 'ostrov', ask: (label) => `Jakou rozlohu přibližně má ${/ostrov/i.test(label) ? '' : 'ostrov '}${label}?` },
        { id: 'lake', field: 'area', unit: ' km²', min: 5, when: (src) => src.ty === 'jezero', ask: (label) => `Jakou rozlohu přibližně má ${/jezero|nádrž|moře|rybník|pleso/i.test(label) ? '' : 'jezero '}${label}?` },
        { id: 'venue', field: 'capacity', unit: '', min: 5000, max: 130000, when: (src) => /^(?:stadion|aréna)$/.test(src.ty || ''), ask: (label) => `Kolik diváků přibližně pojme ${label}?` },
        // Počet obyvatel měst jen u českých obcí (u velkoměst světa záleží na tom, co se za město počítá)
        { id: 'city', field: 'pop', unit: '', min: 3000, czech: true, ask: (label) => `Kolik obyvatel přibližně má ${label}?` }
    ];
    const MAGNITUDE_RATIO = [1.8, 1.55, 1.35, 1.25];
    const magnitudeEntries = (ctx) => cached(ctx, 'magnitudes', () => MAGNITUDES.flatMap(spec => {
        if (spec.czech && !(ctx.kraje || ctx.item.id === 'Q213')) return [];
        return ownEntries(ctx, spec.id).map(entry => {
            const src = Object.values(entry.srcs).find(other => Number.isFinite((other.f || {})[spec.field]) && (!spec.when || spec.when(other)));
            const value = src ? src.f[spec.field] : 0;
            return value >= spec.min && !(spec.max && value > spec.max) && !/\d/.test(entry.label) ? { id: spec.id, spec, entry, value } : null;
        }).filter(Boolean);
    }));
    const magnitudeQuestion = (ctx, used) => {
        const { level, rng } = ctx;
        const row = pickByFamily(ctx, magnitudeEntries(ctx).filter(other => !used.has(other.entry.key)), 'estimate');
        if (!row) return null;
        const ratio = MAGNITUDE_RATIO[level];
        const room = row.spec.max ? Math.floor(Math.log(row.spec.max / row.value) / Math.log(ratio)) : 3;
        const lowest = Math.max(0, 3 - Math.max(0, room));
        const at = lowest + Math.floor(rng() * (4 - lowest));
        const choices = [0, 1, 2, 3].map(i => ({ label: `${numberText(row.value * ratio ** (i - at))}${row.spec.unit}`, correct: i === at }));
        return distinctLabels(choices) ? { kind: 'number', form: 'estimate', family: row.id, prompt: row.spec.ask(row.entry.label), choices, topic: row.entry.topic, answerItem: row.entry.label } : null;
    };
    // Odhad: napůl čísla položek území, napůl čísla státu (obyvatelé, rozloha, největší město)
    const estimateQuestion = (ctx, used) => {
        const own = (question, family) => (question && !used.has(answerKey(question)) ? { ...question, family } : null);
        const variants = shuffle([() => magnitudeQuestion(ctx, used), () => magnitudeQuestion(ctx, used), () => own(numberQuestion('population', ctx), 'population'),
            () => own(numberQuestion('area', ctx), 'area'), () => own(cityQuestion(ctx), 'bigcity')], ctx.rng);
        for (const variant of variants) { const question = variant(); if (question) return question; }
        return null;
    };

    // --- Formy otázek ---
    // Vztahové rodiny („Která z těchto staveb stojí ve Francii?“): podíl skupiny mudrlant, když ta pro území nejde, jinak záloha
    const RELATIONAL = new Set(FAMILY_IDS.filter(id => !['capital', 'flag', 'neighbour', 'map', 'population', 'area', 'bigcity'].includes(id)));
    // Až tři pokusy o otázku s odpovědí, která ve hře ještě nebyla (used prázdné = bez hlídání)
    const retried = (used, build) => {
        for (let attempt = 0; attempt < (used.size ? 3 : 1); attempt++) {
            const question = build();
            if (!question) return null;
            if (!used.has(answerKey(question))) return question;
        }
        return null;
    };
    const relationalQuestion = (ctx, used) => {
        const families = freshFamilies(ctx, 'relational', readyFamilies(ctx).filter(family => RELATIONAL.has(family.id)));
        for (const family of weightedOrder(families, familyShares(families, ctx.level), ctx.rng)) {
            const question = retried(used, () => family.build(ctx, family));
            if (question) return { ...question, family: family.id };
        }
        return null;
    };
    const simple = (family, build) => (ctx, used) => { const question = retried(used, () => build(ctx)); return question && { ...question, family }; };
    // Skupiny a jejich podíl na otázkách území (skupina, která pro území nejde, svůj podíl rozdělí mezi ostatní)
    // Skupina mudrlant: popis, fakta, letopočet a obrázek (jeden obrázek, čtyři možnosti textem); kviz: krátké otázky s jednou
    // správnou odpovědí (měna, autor, dřívější název, co neleží v území…; conquest-otazky.js); formy: bod na mapě a odhad čísla;
    // stát: vlajka, hlavní město a soused; relational: „Která z těchto staveb stojí ve Francii?“
    const GROUPS = { mudrlant: 0.42, kviz: 0.34, forms: 0.08, state: 0.09, relational: 0.07 };
    const KVIZ = Otazky.create({
        namePlain, shuffle, options, clash, levelWindow, revealsTerritory, revealsName, stemHit, hitsAny, territoryNames, indexMap, nearbyTerritories, ownEntries, choiceEntries, numberText,
        accusativeOf: (item) => accusativeOf(item), domainOf: (id) => FAMILY_DOMAIN[id] || 'geo', seeded: seededRandom,
        revealsCapital: (label, city) => hitsAny(label, CAPITAL_FORMS[city] || []),
        // Položky jiných území, které do cíle nepatří ani podle popisu (na otázku „Které z těchto měst neleží ve Francii?“)
        strangers: (ctx, id) => cached(ctx, `strangers|${id}`, () => {
            const family = ctx.pools.families.get(id);
            const near = new Set(nearbyTerritories(ctx.data, ctx.item.id).slice(0, 14).map(other => other.id));
            return !family ? [] : [...new Set([...family.byTerritory].filter(([at]) => near.has(at)).flatMap(([at, found]) => found.filter(entry => entry.ok.includes(at))))]
                .filter(entry => usable(entry, ctx.level) && !entry.noWrong && !entry.rel.has(ctx.item.id) && !entry.home.includes(ctx.item.id) && !mentions(entry.text, ctx.item)
                    && !(ctx.pools.placeNames.has(entry.key) && ctx.pools.placeNames.get(entry.key).has(ctx.item.id))
                    && !revealsOther(entry.label, [], ctx.data, ctx.pools));
        })
    });
    // w = váha formy ve skupině podle úrovně 0–3: výš víc popisu a faktů, méně obrázků a letopočtů (obrázek asi čtvrtina otázek
    // skupiny mudrlant, výš asi pětina); remote = potřebuje síť (roundFor)
    const FORMS = [
        { id: 'text', group: 'mudrlant', w: [0.31, 0.33, 0.35, 0.37], remote: true, ready: (ctx) => mudrlantFamilies(ctx, 'text').length > 0, build: (ctx, used) => mudrlantQuestion(ctx, 'text', used) },
        { id: 'facts', group: 'mudrlant', w: [0.23, 0.24, 0.26, 0.28], remote: true, ready: (ctx) => mudrlantFamilies(ctx, 'facts').length > 0, build: (ctx, used) => mudrlantQuestion(ctx, 'facts', used) },
        { id: 'year', group: 'mudrlant', w: [0.23, 0.21, 0.19, 0.17], ready: (ctx) => yearEntries(ctx).length > 0, build: yearQuestion },
        { id: 'photo', group: 'mudrlant', w: [0.28, 0.26, 0.23, 0.2], remote: true, ready: (ctx) => mudrlantFamilies(ctx, 'photo').length > 0, build: (ctx, used) => mudrlantQuestion(ctx, 'photo', used) },
        ...KVIZ,
        { id: 'map', group: 'forms', w: [0.25, 0.28, 0.32, 0.35], build: simple('map', mapQuestion) },
        { id: 'estimate', group: 'forms', w: [0.3, 0.32, 0.36, 0.4], build: estimateQuestion,
            ready: (ctx) => magnitudeEntries(ctx).length > 0 || ctx.pools.stats.has(ctx.item.id) || (ctx.pools.cities.get(ctx.item.id) || []).length >= 4 },
        { id: 'flag', group: 'state', w: [1, 1, 1, 1], ready: (ctx) => Boolean(ctx.item.fl), build: simple('flag', flagQuestion) },
        { id: 'capital', group: 'state', w: [1, 1, 1, 1], ready: (ctx) => Boolean(ctx.item.loc ? ctx.item.seat : ctx.pools.capitals.get(ctx.item.id)), build: simple('capital', capitalQuestion) },
        { id: 'neighbour', group: 'state', w: [1, 1, 1, 1], build: simple('neighbour', neighbourQuestion) },
        { id: 'relational', group: 'relational', w: [1, 1, 1, 1], ready: (ctx) => readyFamilies(ctx).some(family => RELATIONAL.has(family.id)), build: relationalQuestion }
    ];
    const FORM_IDS = FORMS.map(form => form.id);
    const FORM_BY_ID = Object.fromEntries(FORMS.map(form => [form.id, form]));
    // Forma otázky staré rodiny (only = rodina)
    const FORM_OF_FAMILY = { capital: 'capital', flag: 'flag', neighbour: 'neighbour', map: 'map', population: 'estimate', area: 'estimate', bigcity: 'estimate' };
    const readyForms = (ctx, local) => FORMS.filter(form => !(local && form.remote) && (!form.ready || form.ready(ctx)));
    // Podíly forem: podíl skupiny podle vah forem úrovně (u skupiny kviz jen mezi formami, které pro území jdou, nejvýš KVIZ_CAP
    // jedna). Podíl forem skupiny mudrlant, které pro území nejdou (málo známých položek, bez sítě), převezmou z poloviny vztahové
    // rodiny (také otázky na položky území), ale nejvýš do RELATIONAL_CAP otázek; zbytek a podíl ostatních chybějících forem se
    // rozdělí mezi všechny přítomné formy
    const RELATIONAL_CAP = 0.18;
    const KVIZ_CAP = 0.1;
    const formShares = (forms, level) => {
        const ready = new Set(forms.map(form => form.id));
        const weights = (group) => (group === 'kviz' ? forms : FORMS).filter(other => other.group === group).reduce((sum, other) => sum + other.w[level], 0);
        const total = Object.fromEntries(Object.keys(GROUPS).map(group => [group, weights(group)]));
        const base = (form) => { const share = GROUPS[form.group] * form.w[level] / total[form.group]; return form.group === 'kviz' ? Math.min(KVIZ_CAP, share) : share; };
        const missing = FORMS.filter(form => form.group === 'mudrlant' && !ready.has(form.id)).reduce((sum, form) => sum + base(form), 0);
        const others = forms.filter(form => form.group !== 'relational').reduce((sum, form) => sum + base(form), 0);
        const relational = !(others > 0) ? 1 : ready.has('relational') ? Math.min(RELATIONAL_CAP, GROUPS.relational + missing / 2) : 0;
        return forms.map(form => (form.group === 'relational' ? relational : (1 - relational) * base(form) / others));
    };
    const clampLevel = (level) => Math.max(0, Math.min(3, Math.round(Number(level) || 0)));
    // Plán forem území na úrovni: formy, které jdou, a jejich podíly (pro testy a ladění); local = bez forem, které potřebují síť
    const formPlan = ({ data, territory, level = 0, topics = {}, local = false }) => {
        const item = indexMap(data).byId.get(territory);
        if (!item) return [];
        const ctx = contextOf(data, item, clampLevel(level), topics, () => 0.5);
        const forms = readyForms(ctx, local);
        const shares = formShares(forms, ctx.level);
        return forms.map((form, i) => ({ id: form.id, group: form.group, share: shares[i] }));
    };

    // Správná odpověď otázky (pro hlídání opakování): položka, na kterou se otázka ptá (i u letopočtu a odhadu), u mapy název místa,
    // jinak popisek správné možnosti
    const answerKey = (question) => namePlain(question.answerItem || (question.kind === 'map' ? question.answerLabel : ((question.choices || []).find(choice => choice.correct) || {}).label) || '');
    // Druh otázky pro střídání: forma a rodina („text:city“, „autor:autor-book“)
    const questionKind = (question) => `${question.form || ''}:${question.family || ''}`;
    // Otázka pro tah: semínko = hra, území, druh tahu a pořadí tahu (stejná otázka i po zavření aplikace). avoid = co hráč už dostal
    // (conquest-pamet.js): { answers: [klíče odpovědí v této hře], recent: [klíče odpovědí z posledních her], forms, domains, kinds:
    // [formy, obory a druhy posledních otázek, nejnovější na konci] }. Pravidla se uvolňují postupně, když pro území otázka nejde:
    // 1. ne obor posledních dvou otázek, ne forma posledních FORM_GAP, ne druh posledních KIND_GAP a ne odpověď z minulých her,
    // 2. ne obor ani forma poslední otázky a ne odpověď z minulých her, 3. ne forma poslední otázky, 4. aspoň nová odpověď v této hře.
    // local = jen formy bez sítě; only = jen tato forma nebo stará rodina (testy a ladění)
    const FORM_GAP = 4;
    const KIND_GAP = 10;
    const buildQuestion = ({ data, territory, level = 0, topics = {}, seed = '', only = null, avoid = null, local = false }) => {
        const item = indexMap(data).byId.get(territory);
        if (!item) return null;
        const lv = clampLevel(level);
        const rng = seededRandom(`dobyvani|${seed}|${territory}|${level}`);
        const ctx = contextOf(data, item, lv, topics, rng);
        const finish = (question) => {
            const form = question.form || FORM_OF_FAMILY[question.family] || 'relational';
            return { ...question, form, group: (FORM_BY_ID[form] || FORM_BY_ID.relational).group, domain: question.domain || FAMILY_DOMAIN[question.family] || 'geo', level, difficulty: Math.min(3, Math.max(1, level + 1)) };
        };
        // Jedna stará rodina (testy a ladění)
        if (only && !FORM_BY_ID[only]) {
            const family = readyFamilies(ctx).find(entry => entry.id === only);
            const question = family && family.build(ctx, family);
            return question ? finish({ ...question, family: family.id }) : null;
        }
        const formsFor = (from) => { const forms = readyForms(from, local).filter(form => !only || form.id === only); return weightedOrder(forms, formShares(forms, lv), rng); };
        const order = formsFor(ctx);
        const lastOf = (list, count) => (count > 0 && Array.isArray(list) ? list.slice(-count) : []);
        const used = new Set(((avoid && avoid.answers) || []).map(namePlain));
        const usedLong = new Set([...used, ...((avoid && avoid.recent) || []).map(namePlain)]);
        const forms = (avoid && (avoid.forms || avoid.families)) || [];
        const none = new Set();
        const rule = (formGap, domainGap, kindGap) => ({ forms: new Set(lastOf(forms, formGap)), domains: new Set(lastOf(avoid && avoid.domains, domainGap)), kinds: new Set(lastOf(avoid && avoid.kinds, kindGap)) });
        // Jeden průchod formami území: skip = odpovědi, které už padly, limits = formy, obory a druhy, které teď nejdou
        const pick = (from, list, skip, limits = null) => {
            const at = limits ? { ...from, skip: limits, memo: from.memo || (from.memo = new Map()) } : from;
            for (const form of list) {
                if (limits && limits.forms.has(form.id) && list.length > 1) continue;
                const question = form.build(at, skip);
                if (!question) continue;
                const done = finish({ ...question, form: question.form || form.id });
                if (limits && (limits.domains.has(done.domain) || limits.kinds.has(questionKind(done)))) continue;
                if (skip.size && skip.has(answerKey(done))) continue;
                return done;
            }
            return null;
        };
        if (!avoid) return pick(ctx, order, none);
        const strict = rule(FORM_GAP, 2, KIND_GAP);
        const mild = rule(2, 1, 3);
        const loose = rule(1, 0, 0);
        const passes = (from, list, long, short) => pick(from, list, long, strict) || pick(from, list, long, mild) || pick(from, list, short, mild) || pick(from, list, short, loose) || pick(from, list, short);
        const fresh = passes(ctx, order, usedLong, used);
        if (fresh) return fresh;
        // Malé území (Gambie, Katar) má jen pár odpovědí: než by se některá opakovala, přijde otázka ze sousedního území (near = jeho
        // název do záhlaví otázky). Odpovědí nesmí být napadené území, to by záhlaví prozradilo
        const own = namePlain(item.n);
        const around = [...(item.nb || [])].map(id => [rng(), indexMap(data).byId.get(id)]).filter(row => row[1]).sort((a, b) => a[0] - b[0]);
        for (const [, near] of around) {
            const nearCtx = contextOf(data, near, lv, topics, rng);
            const question = passes(nearCtx, formsFor(nearCtx), new Set([...usedLong, own]), new Set([...used, own]));
            if (question) return { ...question, near: near.n };
        }
        return pick(ctx, order, none);
    };

    // --- Doplnění otázky Mudrlanta obsahem z hlavní hry ---
    // roundFor({ form, topic, q, wrong, seed }) → { text, origin ('article' = úvod článku z Wikipedie), facts: [{ label, value }],
    // typeLabel, image } nebo null; app.js ho staví z createRoundData (popis se zakrytým názvem a jmény nesprávných možností, fakta
    // bez prozrazení odpovědi a bez hodnot, které mají všechny možnosti, ověřený obrázek bez napsané odpovědi)
    const ROUND_TIMEOUT = 4000;
    const MIN_TEXT_WORDS = (core && core.MIN_DESCRIPTION_WORDS) || 14;
    const realWords = (text) => String(text || '').replace(/\[\*\*\*\]/g, ' ').split(/\s+/).filter(word => /\p{L}{2,}/u.test(word)).length;
    // Podíl zakrytých míst mezi slovy popisu: nad MAX_MASK_SHARE je popis z velké části zakrytý a hráči nic neřekne
    const MAX_MASK_SHARE = 0.34;
    const maskShare = (text) => { const marks = (String(text || '').match(/\[\*\*\*\]/g) || []).length; const total = marks + realWords(text); return total ? marks / total : 1; };
    // Popis musí být z článku a dost dlouhý; jinak (krátký popis z Wikidat) aspoň se dvěma fakty. Fakta aspoň dvě, obrázek načtený.
    // Otázka na fakta, ke které jich je málo, se zeptá popisem (když předchozí otázka nebyla popis: last = forma předchozí otázky)
    // Jednoznačnost: popis a fakta, která otázka ukáže, musí vyvrátit všechny tři nesprávné možnosti (data.unique z quiz-core.js
    // uniqueInfo: které možnosti vyvrací popis, každý fakt a rozlišující údaje). Když nevyvrátí, přidá se rozlišující údaj (clue),
    // který vyvrací zbylé (nebo dva spolu); když žádný není, otázka nejde (místní otázka). Bez data.unique (starší app.js) beze změny.
    const uniqueClue = (content, data, facts) => {
        const unique = data.unique;
        if (!unique || !Array.isArray(unique.wrong) || !unique.wrong.length) return [];
        const covered = new Set([...(content.text && Array.isArray(unique.text) ? unique.text : []),
            ...(content.facts || []).flatMap(fact => (facts.find(entry => entry.label === fact.label) || {}).excludes || [])]);
        const open = unique.wrong.filter(id => !covered.has(id));
        if (!open.length) return [];
        const clues = (Array.isArray(unique.clues) ? unique.clues : []).filter(clue => clue && clue.label && clue.value && Array.isArray(clue.excludes));
        const single = clues.find(clue => open.every(id => clue.excludes.includes(id)));
        if (single) return [{ label: String(single.label), value: String(single.value) }];
        for (const first of clues) {
            const rest = open.filter(id => !first.excludes.includes(id));
            const second = clues.find(clue => clue !== first && rest.length && rest.every(id => clue.excludes.includes(id)));
            if (second) return [first, second].map(clue => ({ label: String(clue.label), value: String(clue.value) }));
        }
        return null;
    };
    // Fakta, která jsou jen číslem nebo datem (completeQuestion)
    const DRY_FACTS = /^(?:Počet obyvatel|Rozloha|Nadmořská výška|Délka|Výška|Narození|Úmrtí|Vznik|Kapacita|Státy|Plocha|Hloubka)$/;
    const completeQuestion = (question, data, last = null) => {
        if (!question || !question.pending || !data) return null;
        const seen = new Set();
        const facts = (Array.isArray(data.facts) ? data.facts : []).filter(fact => fact && fact.label && (typeof fact.value === 'string' || typeof fact.value === 'number'))
            .map(fact => ({ label: String(fact.label), value: String(fact.value), excludes: Array.isArray(fact.excludes) ? fact.excludes : [] }))
            .filter(fact => !seen.has(fact.label) && seen.add(fact.label));
        const shownFacts = (list) => list.map(({ label, value }) => ({ label, value }));
        // Poslední pojistka: slovo správné možnosti, které nesprávné nemají (Poznani u Městského stadionu v Poznani), v popisu
        // nezůstane (core.sealAnswerWords, stejně jako v hlavní hře); popis, který je pak z velké části zakrytý nebo ve kterém
        // nezávislá kontrola (core.answerWordsLeft) takové slovo přesto najde, se nepoužije: otázka dostane fakta, jinak místní otázku
        const raw = String(data.text || '').trim();
        const keep = [question.prompt, data.typeLabel || ''];
        const isGeneric = (word) => Boolean(core && core.isGenericWord && core.isGenericWord(word));
        const text = raw && core && core.sealAnswerWords ? core.sealAnswerWords(raw, question.choices, { isGeneric, keep }) : raw;
        const leaks = text && core && core.answerWordsLeft ? core.answerWordsLeft(text, question.choices, { isGeneric, keep }) : [];
        // Samá čísla (obyvatelé, rozloha, výška) nebo jen data života: hráč jen hádá, taková fakta sama otázku neudělají
        const telling = facts.some(fact => !DRY_FACTS.test(fact.label));
        const readable = Boolean(text) && !leaks.length && maskShare(text) <= MAX_MASK_SHARE;
        const article = readable && (data.origin === 'article' || data.origin === 'zajimavost') && realWords(text) >= MIN_TEXT_WORDS;
        let content = null;
        if (question.form === 'text') {
            if (article) content = { text };
            else if (readable && facts.length >= 2) content = { text, facts: shownFacts(facts.slice(0, 3)) };
            // Popis po zakrytí skoro samé [***] nebo žádný: otázka na fakta (když předchozí otázka nebyla na fakta), jinak místní otázka
            else if (last !== 'facts' && facts.length >= 2 && telling) return completeQuestion({ ...question, form: 'facts' }, { ...data, text: '' }, last);
        } else if (question.form === 'facts') {
            if (facts.length >= 2 && telling) content = { facts: shownFacts(facts.slice(0, 4)) };
            else if (last !== 'text' && article) return completeQuestion({ ...question, form: 'text' }, { ...data, facts: [] });
        } else if (question.form === 'photo' && data.image) content = { image: String(data.image) };
        if (!content) return null;
        // Rozlišující údaj (jen u popisu a faktů; obrázek otázky ukazuje věc samu)
        const clue = content.image ? [] : uniqueClue(content, data, facts);
        if (!clue) return null;
        if (clue.length) content.clue = clue;
        const { pending, request, sameType, ...rest } = question;
        return { ...rest, content: { ...content, type: question.sameType ? String(data.typeLabel || '') : '' } };
    };
    // Otázka pro tah i s obsahem: rozpracovanou otázku doplní roundFor, při chybě nebo po timeout ms místní otázka (fallback: true)
    const prepareQuestion = async ({ roundFor = null, timeout = ROUND_TIMEOUT, ...args }) => {
        const question = buildQuestion(args);
        if (!question || !question.pending) return question;
        let data = null;
        if (typeof roundFor === 'function') {
            let timer = null;
            try {
                data = await Promise.race([
                    Promise.resolve().then(() => roundFor({ ...question.request, seed: `${args.seed || ''}|${args.territory}` })),
                    new Promise(resolve => { timer = setTimeout(() => resolve(null), timeout); })
                ]);
            } catch (error) { data = null; } finally { clearTimeout(timer); }
        }
        const done = completeQuestion(question, data, ((args.avoid && (args.avoid.forms || args.avoid.families)) || []).slice(-1)[0] || null);
        if (done) return done;
        // Místní otázka; jen jedna forma, která potřebuje síť (only, testy), se pro zálohu neuplatní
        const local = buildQuestion({ ...args, only: FORM_BY_ID[args.only] && FORM_BY_ID[args.only].remote ? null : args.only, local: true });
        return local && { ...local, fallback: true };
    };
    // Otázka přes celou obrazovku hry (Mudrlant s popisem, fakty nebo obrázkem); ostatní ve spodním listu
    const isFullQuestion = (question) => Boolean(question && cleanContent(question.content));
    // 4. pád názvu území („Útok na Francii“, „na Saúdskou Arábii“, „na Guineu-Bissau“): mění se jen ženský rod (přídavné jméno -á → -ou,
    // podstatné jméno -ie/-ye → -ii/-yi, -a → -u; u spojovníku jen první část)
    const accusativeOf = (item) => {
        if (!item) return '';
        if (item.g !== 'f') return item.n;
        const word = (part) => (/[ýí]$/.test(part) ? part : /á$/.test(part) ? `${part.slice(0, -1)}ou` : /[iy]e$/.test(part) ? `${part.slice(0, -1)}i` : /a$/.test(part) ? `${part.slice(0, -1)}u` : part);
        return item.n.split(' ').map(part => (part.length < 2 ? part : part.includes('-') ? part.replace(/^[^-]+/, word) : word(part))).join(' ');
    };
    // Záhlaví otázky tahu: „Útok na Francii“, „Opevnění Francie“
    // Stavby (blok 41): „Strážní věž · Francie“, „Důl · Francie“
    const moveTitle = (kind, item) => (kind === 'fortify' ? `Opevnění ${formsOf(item).of}` : BUILDING_NAMES[kind] ? `${BUILDING_NAMES[kind]} · ${item ? item.n : ''}` : `Útok na ${accusativeOf(item)}`);

    // --- Kronika tažení a přehrání ---
    const PARTICIPLE = { n: ['dobyto', 'opevněno'], f: ['dobyta', 'opevněna'], m: ['dobyt', 'opevněn'], p: ['dobyty', 'opevněny'] };
    // „dobyto“, „dobyta“, „dobyt“, „dobyty“ podle rodu názvu území
    const capturedWord = (item) => (PARTICIPLE[(item && item.g) || 'n'] || PARTICIPLE.n)[0];
    // Záznamy kroniky od nejnovějšího: { id, icon, tone, title, text, actor, victim, at }
    const feedItems = (moves, view) => {
        const index = view.index;
        const name = (id) => (index.byId.get(id) || { n: id }).n;
        const genderOf = (id) => (index.byId.get(id) || {}).g || 'n';
        const player = (id) => view.byId.get(id) || null;
        const items = [];
        for (const move of moves || []) {
            const actor = player(move.u);
            const victim = move.v ? player(move.v) : null;
            const t = move.t;
            const first = items.length;
            if (move.r === 'home') items.push({ icon: 'flag', tone: 'neutral', title: name(t), text: 'Výprava začíná', actor });
            // Pomůcka Tah navíc (blok 30): bez území, kdo ji použil a v kterém kole
            else if (move.k === 'extra') items.push({ icon: ITEMS.extra_move.icon, tone: 'gold', title: ITEMS.extra_move.name, text: `+1 tah v ${(move.n || 0) + 1}. kole`, actor, item: 'extra_move' });
            // Ankh vzkříšení (blok 39): hráč bez území si vzal toto území (victim = kdo o něj přišel); respawn = Návrat do hry do schématu 38
            else if (move.k === 'revive') items.push({ icon: ITEMS.revive.icon, tone: 'revive', title: name(t), text: 'Ankh vzkříšení', actor, victim, item: 'revive' });
            else if (move.r === 'respawn') items.push({ icon: 'repeat', tone: 'neutral', title: name(t), text: 'Návrat do hry', actor });
            else if (move.r === 'capture') {
                const word = PARTICIPLE[genderOf(t)][0];
                items.push({ icon: move.h ? 'castle' : 'flag', tone: 'capture', title: name(t), text: move.h ? 'Domovský hrad dobyt' : `${word.charAt(0).toUpperCase()}${word.slice(1)}`, actor, victim });
                if (move.p) items.push({ icon: 'gem', tone: 'gold', title: name(t), text: 'Poklad nalezen', actor });
                // Stavby (blok 41): věž dobytím padne, důl dobyvatel získá
                if (move.b === 'tower') items.push({ icon: 'hammer', tone: 'breach', title: name(t), text: 'Strážní věž padla', actor, victim });
                if (move.b === 'mine') items.push({ icon: 'pickaxe', tone: 'gold', title: name(t), text: 'Důl získán', actor, victim });
            } else if (move.r === 'breach') items.push({ icon: 'hammer', tone: 'breach', title: name(t), text: `${LEVELS[move.l + 1] ? LEVELS[move.l + 1].name : 'Opevnění'} pobořena`, actor, victim });
            else if (move.r === 'fortify' && move.b === 'tower') items.push({ icon: 'eye', tone: 'fortify', title: name(t), text: 'Strážní věž postavena', actor });
            else if (move.r === 'fortify' && move.b === 'mine') items.push({ icon: 'pickaxe', tone: 'fortify', title: name(t), text: 'Důl postaven', actor });
            else if (move.r === 'fortify') items.push({ icon: 'shield', tone: 'fortify', title: name(t), text: `${PARTICIPLE[genderOf(t)][1].charAt(0).toUpperCase()}${PARTICIPLE[genderOf(t)][1].slice(1)} na ${LEVELS[move.l].acc}`, actor });
            // Obrana strážní věží (blok 41): majitel odpověděl nejrychleji
            else if (move.k === 'defend' && move.r === 'repel') items.push({ icon: 'shield-check', tone: 'defend', title: name(t), text: 'Útok odražen', actor });
            else if (move.k === 'defend') items.push({ icon: 'eye', tone: 'neutral', title: name(t), text: 'Obrana nevyšla', actor });
            else if (move.r === 'fail' && move.k === 'attack' && move.v) items.push({ icon: 'shield-check', tone: 'defend', title: name(t), text: 'Útok odražen', actor, victim });
            // Bitva o území (blok 25): správně, ale pomaleji než vítěz
            else if (move.r === 'outrun') items.push({ icon: 'swords', tone: 'neutral', title: name(t), text: 'Prohraná bitva', actor, victim });
            else continue;
            items.slice(first).forEach((entry, i) => { entry.id = `${move.id}${i ? `-${i}` : ''}`; entry.at = move.at; });
        }
        return items.reverse();
    };
    // Přehrání: kroky podle období (domovy, dobytí, návraty), každý krok = seznam změn { t, owner }
    const replaySteps = (history) => {
        const steps = [];
        let current = null;
        for (const move of history || []) {
            if (!['home', 'respawn', 'capture'].includes(move.r)) continue;
            if (!current || current.period !== move.n) { current = { period: move.n, changes: [] }; steps.push(current); }
            current.changes.push({ t: move.t, owner: move.u });
        }
        return steps;
    };

    // --- Kresby ikon na mapě (do dodání obrázků č. 239, 260–263): jednotky = výška ikony 24 ---
    const ICON_SHAPES = {
        palisade: '<path d="M3 22V9l2-3 2 3v13zM8.5 22V7l2-3 2 3v15zM14 22V8l2-3 2 3v14zM19 22V10l2-3 2 3v12z" fill="#8a5a2b" stroke="#4a2c12" stroke-width="1"/><path d="M2 14h21M2 18h21" stroke="#4a2c12" stroke-width="1.2"/>',
        wall: '<path d="M2 22V10h3V7h3v3h3V7h3v3h3V7h3v3h3v12z" fill="#b9ad97" stroke="#4d4233" stroke-width="1.1" stroke-linejoin="round"/><path d="M2 14h20M2 18h20M7 10v4M12 14v4M17 10v4M7 18v4M17 18v4" stroke="#4d4233" stroke-width="0.9"/>',
        fortress: '<path d="M7 22V6H5V2h2.5v1.6h2V2h2v1.6h2V2H16v4h-2v16z" fill="#a89c86" stroke="#3d3428" stroke-width="1"/><path d="M1.5 22v-9h2.4v-2h2.2v2H7v9zM16 22v-9h1.2v-2h2.2v2h2.4v9z" fill="#b9ad97" stroke="#3d3428" stroke-width="1"/><path d="M10 22v-4a1.6 1.6 0 0 1 3.2 0v4z" fill="#3d3428"/><path d="M10.6 8.4h1.8v3h-1.8z" fill="#3d3428"/>',
        castle: '<path d="M11.4 1v4.2" stroke="#3d3428" stroke-width="0.9"/><path d="M11.4 1l4 1.3-4 1.3z" fill="#c8102e"/><path d="M4 22V11H2.4V7.6h2v1.6h1.6V7.6h2V11H7.4v3h9.2v-3h-.6V7.6h2v1.6h1.6V7.6h2V11H20v11z" fill="#d8c9a8" stroke="#3d3428" stroke-width="1"/><path d="M8.6 14V6.4H7.6V4.2h1.6v1.2h1.4V4.2h1.6v1.2h1.4V4.2h1.6v2.2h-1v7.6z" fill="#e6d8b8" stroke="#3d3428" stroke-width="1"/><path d="M10 22v-4.4a2 2 0 0 1 4 0V22z" fill="#3d3428"/>',
        treasure: '<path d="M3 11h18v10H3z" fill="#9a5b22" stroke="#3a210b" stroke-width="1.1"/><path d="M3 11c0-4 3.6-6.4 9-6.4S21 7 21 11z" fill="#b8722e" stroke="#3a210b" stroke-width="1.1"/><path d="M3 13.6h18M7 4.9V21M17 4.9V21" stroke="#e8b923" stroke-width="1.6"/><rect x="10.2" y="12" width="3.6" height="4.2" rx="0.8" fill="#f2cf4d" stroke="#3a210b" stroke-width="0.8"/>',
        chestLid: '<path d="M3 11c0-4 3.6-6.4 9-6.4S21 7 21 11z" fill="#b8722e" stroke="#3a210b" stroke-width="1.1"/><path d="M7 4.9V11M17 4.9V11" stroke="#e8b923" stroke-width="1.6"/>'
    };
    // Stavby: základ a nad ním vrstva střech a vlaječek, kterou filtr cqb-<barva> (buildingTint v defs mapy) vynásobí barvou majitele.
    // Sady hradů (CASTLE_SETS, blok 40) mají vlastní druhy <základ>-<sada> (castle-goticky … castle3-goticky, palisade-goticky,
    // wall-goticky): domovský hrad hrad-<sada>-<stupeň>, opevnění ostatních území opevneni-<sada>-1 (Palisáda) a -2 (Hradba).
    // Strážní věž, důl a zřícenina (blok 41) jsou v každé sadě hradů (vez-<sada>, dul-<sada>, zricenina-<sada>); tábor a pomník jsou pro všechny stejné
    const BUILDINGS = ['palisade', 'wall', 'fortress', 'castle', 'castle1', 'castle2', 'castle3', 'tower', 'mine', 'ruins', 'camp', 'monument'];
    const SET_BUILDINGS = { castle: 'hrad-%-0', castle1: 'hrad-%-1', castle2: 'hrad-%-2', castle3: 'hrad-%-3', palisade: 'opevneni-%-1', wall: 'opevneni-%-2',
        tower: 'vez-%', mine: 'dul-%', ruins: 'zricenina-%' };
    // Zřícenina je bez barvy majitele (nemá vrstvu -barva)
    const UNTINTED = (kind) => kind === 'ruins' || kind.startsWith('ruins-');
    const BUILDING_ART = Object.fromEntries([
        ...BUILDINGS.filter(kind => ART[kind]).map(kind => [kind, ART[kind]]),
        ...CASTLE_SETS.flatMap(set => Object.entries(SET_BUILDINGS).map(([kind, file]) => [`${kind}-${set.id}`, file.replace('%', set.id)]))
    ]);
    const buildingUrl = (name, layer = '') => `icons/stavby/${name}${layer}.webp`;
    // filterId: vlastní filtr barvy (náhled sady v okně Barva a znak), jinak cqb-<barva> z defs mapy
    // tiles: předbarvené obrázky staveb z aplikace (conquest-ui.js, canvas) – bez SVG filtru; filtr na každé stavbě stojí na telefonu
    // při přiblížení mnoho času (každý filtr je zvláštní vrstva) a s počtem dobytých území roste, proto se použije, jen dokud obrázek nevznikne
    const buildingTileKey = (name, colorId) => `b:${name}:${colorOf(colorId).id}`;
    const iconMarkup = (kind, colorId = null, filterId = null, tiles = null) => {
        if (BUILDING_ART[kind]) {
            const name = BUILDING_ART[kind];
            const tinted = colorId && !UNTINTED(kind);
            const ready = tinted && !filterId && tiles && tiles[buildingTileKey(name, colorId)];
            if (ready) return `<image data-b="${name}" href="${ready}" x="0" y="0" width="24" height="24"/>`;
            const tint = tinted ? `<image class="cq-tint" data-bb="${name}" data-bc="${colorOf(colorId).id}" href="${buildingUrl(name, '-barva')}" x="0" y="0" width="24" height="24" filter="url(#${filterId || `cqb-${colorOf(colorId).id}`})"/>` : '';
            return `<image data-b="${name}" href="${buildingUrl(name)}" x="0" y="0" width="24" height="24"/>${tint}`;
        }
        if (kind === 'treasure' && ART.treasure) return `<image href="${artUrl(ART.treasure)}" x="0" y="0" width="24" height="24"/>`;
        return ICON_SHAPES[kind] || ICON_SHAPES[kind.replace(/\d$/, '')];
    };
    // Domovský hrad roste s opevněním (palisáda, hradby, pevnost); bez obrázku úrovně zůstane základní hrad s kamínky úrovně.
    // set = sada hradů majitele (conquest_players.castle): domov i opevnění ostatních území v jejím stylu (Pevnost je jen na domově)
    const levelIcon = (level, home, set = null) => setIcon(home ? (level && ART[`castle${level}`] ? `castle${level}` : 'castle') : ['', 'palisade', 'wall', 'fortress'][level] || '', set);
    // Druh značky v sadě hradů majitele (castle-goticky, tower-ledovy…), jinak základní
    const setIcon = (base, set = null) => {
        const sada = castleSetOf(set);
        return base && sada && BUILDING_ART[`${base}-${sada.id}`] ? `${base}-${sada.id}` : base;
    };
    // Značka stavby na území: domovský hrad a opevnění podle úrovně, strážní věž a důl (blok 41) ve stylu sady majitele
    const territoryIcon = (info, set = null) => (!info.home && (info.building === 'tower' || info.building === 'mine') ? setIcon(info.building, set) : levelIcon(info.level, info.home, set));
    // Filtr barvy majitele pro střechy a vlaječky: šedá vrstva (prostřední jas 0,78) × barva × 1,28 = plná barva, světlá strana
    // střechy světlejší, stinná tmavší. Tmavé barvy (černá) se zesvětlí, jinak by střecha splynula s obrysem.
    const buildingFactors = (colorId) => {
        let rgb = hexRgb(colorOf(colorId).hex).map(value => value / 255);
        if (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114 < 0.2) rgb = rgb.map(value => value + (1 - value) * 0.32);
        return rgb.map(value => value * 1.28);
    };
    const buildingTint = (colorId, id = null) => {
        const color = colorOf(colorId);
        const [r, g, b] = buildingFactors(colorId).map(value => value.toFixed(3));
        return `<filter id="${id || `cqb-${color.id}`}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0"/></filter>`;
    };
    // Náhled sady hradů (okno Barva a znak, oznámení nového hradu): domovský hrad (stupeň 0) a vedle něj Palisáda, střechy a praporky
    // v barvě hráče (vlastní filtr v každém SVG, ať nezávisí na mapě); setId null = základní hrad a palisáda
    const castlePreviewSvg = (colorId, setId, cls = 'h-12 w-20') => {
        const sada = castleSetOf(setId);
        const fid = nextUid('cqh');
        const [home, wall] = sada ? [`castle-${sada.id}`, `palisade-${sada.id}`] : ['castle', 'palisade'];
        return `<svg viewBox="0 0 38 24" class="${cls} shrink-0" aria-hidden="true" focusable="false"><defs>${buildingTint(colorId, fid)}</defs>`
            + `<g transform="translate(19.5 7.5) scale(0.6875)">${iconMarkup(wall, colorId, fid)}</g><g transform="translate(0.5 0)">${iconMarkup(home, colorId, fid)}</g></svg>`;
    };
    // Náhled nahoře v okně Barva a znak se sadou hradů: kus území jako na mapě (výplň, nebo jen barva) a na něm domovský hrad ze sady
    const territoryCastleSvg = (colorId, patternId, setId, cls = 'h-12 w-16') => {
        const sada = castleSetOf(setId);
        const fid = nextUid('cqh');
        return `<svg viewBox="0 0 48 36" class="${cls} shrink-0" aria-hidden="true" focusable="false"><defs>${buildingTint(colorId, fid)}</defs>${fillSwatchSvg(colorId, patternId, '')}`
            + `<g transform="translate(8.6 0) scale(1.3)">${iconMarkup(sada ? `castle-${sada.id}` : 'castle', colorId, fid)}</g></svg>`;
    };

    // --- Vlaječka hráče se znakem (SVG): na mapě i v HTML ---
    // Praporec 0–30 × 0–22 (cíp vpravo), znak uprostřed
    const PENNANT = 'M0 0H30L24 11L30 22H0Z';
    const pennantGroup = (colorId, emblemId, { ink = true } = {}) => {
        const color = colorOf(colorId);
        return `<path d="${PENNANT}" fill="${color.hex}"${ink ? ` stroke="${inkOf(colorId)}" stroke-width="1.6" stroke-linejoin="round"` : ''}/>`
            + `<g transform="translate(3.6 1.6) scale(0.78)">${emblemOf(emblemId).draw(emblemInk(colorId))}</g>`;
    };
    // Vlaječka jako samostatný obrázek v HTML (seznamy hráčů, lobby, výběr)
    const pennantSvg = (colorId, emblemId, cls = 'h-6 w-8') => `<svg viewBox="-1 -1 32 24" class="${cls} shrink-0" aria-hidden="true" focusable="false">${pennantGroup(colorId, emblemId)}</svg>`;
    // Znak samotný (výběr znaku)
    const emblemSvg = (emblemId, color = 'currentColor', cls = 'h-6 w-6') => `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true" focusable="false">${emblemOf(emblemId).draw(color)}</svg>`;

    // --- Šrafy hráčů (podle pořadí ve hře): barva není jediné rozlišení ---
    const HATCH = 12;
    const hatchPattern = (seat, colorId, prefix = 'cq') => {
        const ink = inkOf(colorId);
        const line = (d, w = 1.8) => `<path d="${d}" stroke="${ink}" stroke-width="${w}" stroke-opacity="0.5" fill="none"/>`;
        const dot = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${ink}" fill-opacity="0.5"/>`;
        const shapes = [
            line(`M0 ${HATCH}L${HATCH} 0M-3 3L3 -3M${HATCH - 3} ${HATCH + 3}L${HATCH + 3} ${HATCH - 3}`),
            line(`M0 0L${HATCH} ${HATCH}M-3 ${HATCH - 3}L3 ${HATCH + 3}M${HATCH - 3} -3L${HATCH + 3} 3`),
            line(`M0 ${HATCH / 2}H${HATCH}`),
            line(`M${HATCH / 2} 0V${HATCH}`),
            line(`M0 ${HATCH}L${HATCH} 0M0 0L${HATCH} ${HATCH}`, 1.2),
            dot(HATCH / 2, HATCH / 2, 1.8),
            `<circle cx="${HATCH / 2}" cy="${HATCH / 2}" r="3" fill="none" stroke="${ink}" stroke-width="1.2" stroke-opacity="0.5"/>`,
            line(`M0 ${HATCH * 0.7}L${HATCH / 4} ${HATCH * 0.3}L${HATCH / 2} ${HATCH * 0.7}L${HATCH * 0.75} ${HATCH * 0.3}L${HATCH} ${HATCH * 0.7}`, 1.4)
        ];
        return `<pattern id="${prefix}-hatch-${seat}" width="${HATCH}" height="${HATCH}" patternUnits="userSpaceOnUse">${shapes[seat % shapes.length]}</pattern>`;
    };

    // --- Ozdoby mapy (do dodání obrázků č. 235, 237, 238): kresby sépiovým inkoustem ---
    const compassRose = (x, y, r) => {
        const big = (angle) => { const a = angle * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
        const small = (angle, k) => { const a = angle * Math.PI / 180; return [Math.cos(a) * r * k, Math.sin(a) * r * k]; };
        let points = '';
        for (let i = 0; i < 4; i++) {
            const angle = -90 + i * 90;
            const [tx, ty] = big(angle), [lx, ly] = small(angle - 45, 0.22), [rx, ry] = small(angle + 45, 0.22);
            points += `<path d="M0 0L${tx.toFixed(1)} ${ty.toFixed(1)}L${lx.toFixed(1)} ${ly.toFixed(1)}Z" fill="#5b3a1e"/><path d="M0 0L${tx.toFixed(1)} ${ty.toFixed(1)}L${rx.toFixed(1)} ${ry.toFixed(1)}Z" fill="#e9d9b4" stroke="#5b3a1e" stroke-width="0.6"/>`;
            const [dx, dy] = small(angle + 45, 0.62), [ax, ay] = small(angle + 45 - 45, 0.16), [bx, by] = small(angle + 45 + 45, 0.16);
            points += `<path d="M0 0L${dx.toFixed(1)} ${dy.toFixed(1)}L${ax.toFixed(1)} ${ay.toFixed(1)}Z" fill="#8b6b45"/><path d="M0 0L${dx.toFixed(1)} ${dy.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}Z" fill="#f1e5c6" stroke="#5b3a1e" stroke-width="0.5"/>`;
        }
        return `<g class="cq-deco" transform="translate(${x} ${y})"><circle r="${(r * 0.78).toFixed(1)}" fill="none" stroke="#6b4a2a" stroke-width="0.8" stroke-dasharray="2 2.4"/>`
            + `<circle r="${(r * 0.7).toFixed(1)}" fill="none" stroke="#6b4a2a" stroke-width="0.5"/>${points}<circle r="${(r * 0.07).toFixed(1)}" fill="#e9d9b4" stroke="#5b3a1e" stroke-width="0.6"/>`
            + `<text y="${(-r * 1.08).toFixed(1)}" text-anchor="middle" class="cq-deco-letter" font-size="${(r * 0.3).toFixed(1)}">S</text></g>`;
    };
    const SHIP = '<path d="M-20 4H20L14 13H-14Z" fill="#7a5233" stroke="#3b2412" stroke-width="1.2"/><path d="M-1 4V-26M-12 4V-16M10 4V-18" stroke="#3b2412" stroke-width="1.4"/>'
        + '<path d="M-1 -24C7 -19 7 -9 -1 -4ZM-12 -15C-5 -11 -5 -5 -12 -2ZM10 -17C16 -13 16 -6 10 -3Z" fill="#f4ead2" stroke="#3b2412" stroke-width="1"/><path d="M-1 -26L7 -24L-1 -22Z" fill="#a23b2a"/>'
        + '<path d="M-26 15Q-21 12 -16 15T-6 15T4 15T14 15T24 15" fill="none" stroke="#45677a" stroke-width="1.2" stroke-linecap="round"/>';
    const MONSTER = '<path d="M-30 8C-26 -6 -18 -6 -14 8M-6 8C-2 -10 8 -10 12 8" fill="none" stroke="#2f5d57" stroke-width="5" stroke-linecap="round"/>'
        + '<path d="M18 8C20 -6 26 -12 32 -10C37 -8 36 -2 31 -2C27 -2 27 -6 24 -4" fill="none" stroke="#2f5d57" stroke-width="5" stroke-linecap="round"/>'
        + '<circle cx="31.5" cy="-7" r="1.4" fill="#f4ead2"/><path d="M-21 -2L-19 -7L-16 -2ZM1 -5L3 -10L6 -5Z" fill="#3e7a6f"/>'
        + '<path d="M-36 11Q-31 7 -26 11T-16 11T-6 11T4 11T14 11T24 11T34 11" fill="none" stroke="#45677a" stroke-width="1.2" stroke-linecap="round"/>';
    const decoMarkup = (kind, [x, y, r]) => {
        const size = Math.min(r * 0.75, 70);
        if (kind === 'compass') return ART.compass ? `<image class="cq-deco" href="${artUrl(ART.compass)}" x="${x - size}" y="${y - size}" width="${size * 2}" height="${size * 2}"/>` : compassRose(x, y, size);
        const scale = size / 34;
        const art = ART[kind];
        if (art) return `<image class="cq-deco" href="${artUrl(art)}" x="${x - size}" y="${y - size}" width="${size * 2}" height="${size * 2}"/>`;
        // Kresba je široká asi 74 jednotek (× měřítko): celá zůstane uvnitř rámu mapy
        const cx = Math.max(x, 37 * scale + 12);
        return `<g transform="translate(${cx.toFixed(1)} ${y}) scale(${scale.toFixed(2)})"><g class="cq-deco cq-bob">${kind === 'ship' ? SHIP : MONSTER}</g></g>`;
    };

    // --- Mapa SVG ---
    // view = viewOf(...) nebo null (náhled bez hry); opts.idPrefix odliší víc map na stránce
    const mapSvg = (data, view, opts = {}) => {
        const prefix = opts.idPrefix || 'cq';
        const { w, h } = data;
        const index = indexMap(data);
        const players = view ? view.players : [];
        const defs = [];
        // Moře: vlnky starých map; po dodání textury obrázek (č. 233)
        defs.push(`<pattern id="${prefix}-waves" width="40" height="22" patternUnits="userSpaceOnUse"><path d="M2 8q4.5-4 9 0t9 0M22 19q4.5-4 9 0t9 0" fill="none" stroke="#3f6a7d" stroke-width="1" stroke-opacity="0.3" stroke-linecap="round"/></pattern>`);
        // Dlaždice textury ~ třetina šířky mapy (vlnky zůstanou čitelné i bez přiblížení); průsvitná, ať moře prosvítá pergamenem
        const tile = Math.round(Math.max(w, h) / 3);
        if (ART.sea) defs.push(`<pattern id="${prefix}-seatex" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse"><image href="icons/textury/${ART.sea}.webp" width="${tile}" height="${tile}" class="cq-seatex"/></pattern>`);
        players.forEach(player => defs.push(hatchPattern(player.seat, player.flag_color, prefix)));
        // Výplň území (blok 38): jeden <pattern> na hráče se vzorem; předbarvené dlaždice z conquest-ui.js (view.tiles), jinak filtr na dlaždici
        const tiles = opts.tiles || (view && view.tiles) || null;
        const filled = new Map();
        players.forEach(player => {
            const vzor = patternOf(player.pattern);
            if (!vzor) return;
            filled.set(player.seat, vzor);
            defs.push(patternDefs(`${prefix}-fill-${player.seat}`, vzor, player.flag_color, vzor.mapTile, 0, 0, tiles));
        });
        [...new Set(players.map(player => colorOf(player.flag_color).id))].forEach(colorId => defs.push(buildingTint(colorId)));
        const kraje = MAP_BY_ID[data.id] && MAP_BY_ID[data.id].kraje;
        // U krajů je „mořem“ cizina kolem Česka (pozadí dat je celý výřez)
        const allLand = kraje ? data.t.map(item => item.d).join('') : `${data.land}${data.t.map(item => item.d).join('')}`;
        const seaPath = `M-50 -50H${w + 50}V${h + 50}H-50Z${allLand}`;
        if (seaPath) defs.push(`<clipPath id="${prefix}-sea-clip"><path d="${seaPath}" clip-rule="evenodd"/></clipPath>`);
        const parts = [];
        if (kraje) {
            defs.push(`<pattern id="${prefix}-abroad" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 5H10" stroke="#7a5a32" stroke-width="1" stroke-opacity="0.25"/></pattern>`);
            parts.push(`<path class="cq-abroad" d="${seaPath}" fill-rule="evenodd"/><path d="${seaPath}" fill="url(#${prefix}-abroad)" fill-rule="evenodd" pointer-events="none"/>`);
            parts.push(`<g clip-path="url(#${prefix}-sea-clip)" pointer-events="none"><path class="cq-coast cq-frontier-2" d="${allLand}"/><path class="cq-coast cq-frontier-1" d="${allLand}"/></g>`);
        } else {
            parts.push(`<path class="cq-sea" d="${seaPath}" fill-rule="evenodd"/>`);
            parts.push(`<path d="${seaPath}" fill="url(#${prefix}-${ART.sea ? 'seatex' : 'waves'})" fill-rule="evenodd" pointer-events="none"/>`);
            // Pobřežní linky starých map: obrysy pevniny tahem do moře
            parts.push(`<g clip-path="url(#${prefix}-sea-clip)" pointer-events="none"><path class="cq-coast cq-coast-3" d="${allLand}"/><path class="cq-coast cq-coast-2" d="${allLand}"/><path class="cq-coast cq-coast-1" d="${allLand}"/></g>`);
            if (data.land) parts.push(`<path class="cq-bgland" d="${data.land}" pointer-events="none"/>`);
        }
        // Ozdoby na moři
        if (!opts.thumb && data.deco) ['compass', 'ship', 'monster'].forEach((kind, i) => { if (data.deco[i]) parts.push(decoMarkup(kind, data.deco[i])); });
        // Území: neutrální jen pergamen; obsazené jako ručně kolorovaná stará mapa: světlá lazura barvou hráče, sytý pruh barvy podél
        // hranice uvnitř území (ořezaný obrysem území), šrafa a inkoustová linka (vše násobením, pergamen prosvítá)
        const washes = [], lights = [], hatches = [], inks = [];
        for (const item of data.t) {
            const info = view ? view.owners.get(item.id) : null;
            const owner = info && info.owner ? view.byId.get(info.owner) : null;
            if (owner) {
                // Se vzorem: výplň místo lazury (šrafa odpadá, vzor je sám rozlišením); u barevných vzorů sytější lem v barvě hráče
                const vzor = filled.get(owner.seat);
                defs.push(`<clipPath id="${prefix}-in-${item.id}"><path d="${item.d}" clip-rule="evenodd"/></clipPath>`);
                (isLight(owner.flag_color) ? lights : washes).push(`<path class="cq-wash${vzor ? ' cq-wash-fill' : ''}" data-wash="${item.id}" d="${item.d}" fill="${vzor ? `url(#${prefix}-fill-${owner.seat})` : owner.color.hex}"/>`
                    + `<path class="cq-band${vzor && vzor.colored ? ' cq-band-strong' : ''}" data-band="${item.id}" d="${item.d}" stroke="${owner.color.hex}" clip-path="url(#${prefix}-in-${item.id})"/>`);
                if (!vzor) hatches.push(`<path data-hatch="${item.id}" d="${item.d}" fill="url(#${prefix}-hatch-${owner.seat})"/>`);
                inks.push(`<path class="cq-ink${owner.me ? ' cq-ink-me' : ''}" data-ink="${item.id}" d="${item.d}" stroke="${inkOf(owner.flag_color)}"/>`);
            }
        }
        // Akvarelová lazura (č. 264): šedá textura řídí, jak silně barva hráče na území drží (maska) – kde se v textuře barva slila
        // (tmavší skvrny), je lazura plná, jinde o čtvrtinu slabší; barva tak zůstane čistá a jen nerovnoměrná jako skutečný akvarel
        let aqua = '';
        if (ART.watercolor && (washes.length || lights.length)) {
            const tile = Math.round(Math.max(w, h) / 2.4);
            defs.push(`<pattern id="${prefix}-aqua" width="${tile}" height="${tile}" patternUnits="userSpaceOnUse"><image href="icons/textury/${ART.watercolor}.webp" width="${tile}" height="${tile}"/></pattern>`
                + `<filter id="${prefix}-aqua-f" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="-1 0 0 0 1.75 -1 0 0 0 1.75 -1 0 0 0 1.75 0 0 0 1 0"/></filter>`
                + `<mask id="${prefix}-aqua-m" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#${prefix}-aqua)" filter="url(#${prefix}-aqua-f)"/></mask>`);
            aqua = ` mask="url(#${prefix}-aqua-m)"`;
        }
        parts.push(`<g class="cq-washes" pointer-events="none"${aqua}>${washes.join('')}</g>`
            + (lights.length ? `<g class="cq-washes cq-washes-light" pointer-events="none"${aqua}>${lights.join('')}</g>` : '')
            + `<g pointer-events="none">${hatches.join('')}</g>`);
        // Celé regiony: zlatá záře obrysu (pod hranicemi)
        if (view) for (const region of data.regions) {
            const owner = view.ownerOf(region.t[0]);
            if (owner && region.t.every(id => view.ownerOf(id) === owner)) parts.push(`<path class="cq-region-glow" data-region="${region.id}" d="${region.d}"/>`);
        }
        parts.push(`<g class="cq-borders" pointer-events="none">${data.t.map(item => `<path d="${item.d}"/>`).join('')}</g>`);
        // Rám mapy (dvojitá linka jako u tištěných map)
        if (!opts.thumb) parts.push(`<rect class="cq-neat" x="0" y="0" width="${w}" height="${h}" pointer-events="none"/><rect class="cq-neat-inner" x="6" y="6" width="${w - 12}" height="${h - 12}" pointer-events="none"/>`);
        parts.push(`<g class="cq-inks" pointer-events="none">${inks.join('')}</g>`);
        // Námořní spoje: tečkovaný oblouk mezi body popisků
        if (!opts.thumb) {
            const routes = data.sea.map(([a, b]) => {
                const pa = index.byId.get(a).a, pb = index.byId.get(b).a;
                const mx = (pa[0] + pb[0]) / 2, my = (pa[1] + pb[1]) / 2, dx = pb[0] - pa[0], dy = pb[1] - pa[1];
                const bend = 0.18;
                return `<path d="M${pa[0]} ${pa[1]}Q${(mx - dy * bend).toFixed(1)} ${(my + dx * bend).toFixed(1)} ${pb[0]} ${pb[1]}"/>`;
            });
            parts.push(`<g class="cq-routes" pointer-events="none">${routes.join('')}</g>`);
        }
        // Klepací plochy území (nahoře, průhledné), zvýraznění vybraného
        parts.push(`<g class="cq-hits">${data.t.map(item => `<path class="cq-hit" data-t="${item.id}" d="${item.d}"/>`).join('')}</g>`);
        if (!opts.thumb) {
            parts.push('<g class="cq-select" pointer-events="none"></g>');
            // Obléhaná území: rudý přerušovaný lem, který obíhá kolem hranice (značka se zkříženými meči je u značek území)
            if (view && view.sieges.size) parts.push(`<g class="cq-sieges" pointer-events="none">${[...view.sieges.keys()].map(id => `<path class="cq-siege-zone" data-siege-zone="${id}" d="${index.byId.get(id).d}"/>`).join('')}</g>`);
            parts.push(`<g class="cq-marks" pointer-events="none">${view ? data.t.map(item => marksFor(item, view)).join('') : ''}</g>`);
            // Popisky: na mapě nejsou (názvy států by napovídaly), ukáže se jen název území, na které hráč klepne; conquest-ui.js
            // updateDetail ho položí doprostřed území a zvětší, jak jen se do území vejde (labelAt). Nad značkami, ať je celý čitelný
            const labels = data.t.map(item => {
                const size = Math.max(7, Math.min(30, item.r * 0.5));
                return `<text class="cq-label cq-hide" data-label="${item.id}" data-size="${size.toFixed(1)}" x="${item.a[0]}" y="${(item.a[1] + size * 1.25).toFixed(1)}" font-size="${size.toFixed(1)}">${esc(item.n)}</text>`;
            });
            parts.push(`<g class="cq-labels" pointer-events="none">${labels.join('')}</g>`);
            parts.push('<g class="cq-fx" pointer-events="none"></g>');
        }
        const cls = `cq-svg${opts.thumb ? ' cq-thumb-svg' : ''}`;
        return `<svg viewBox="0 0 ${w} ${h}" class="${cls}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(opts.label || `Mapa ${data.title}`)}"><defs>${defs.join('')}</defs>${parts.join('')}</svg>`;
    };
    // Značky na území: opevnění nebo domovský hrad, poklad, vlaječka majitele (velikost 24 jednotek mapy; aplikace je při přiblížení zmenšuje)
    const MARK = 22;
    const ICON_SCALE = { castle: 1.3, castle1: 1.34, castle2: 1.38, castle3: 1.44, fortress: 1.25, wall: 1.18, palisade: 1.16, treasure: 0.7,
        // Stavby a ozdoby (blok 41): věž a důl jako opevnění, zřícenina nízká a široká, tábor u pečeti bitvy menší (ozdoba), pomník jako hrad
        tower: 1.22, mine: 1.2, ruins: 1.14, camp: 0.82, monument: 1.05 };
    // Sady hradů: stejná velikost jako základní stavby téhož stupně (obrázky mají stejný rámeček 192 × 192 a stojí na stejné čáře);
    // výjimka je nízká japonská hradba (zeď s bránou jen ve spodní polovině obrázku), ta je o kus větší, ať na mapě nezanikne
    const SET_SCALE = { 'wall-japonsky': 1.36, 'ruins-japonsky': 1.4 };
    CASTLE_SETS.forEach(set => Object.keys(SET_BUILDINGS).forEach(kind => { ICON_SCALE[`${kind}-${set.id}`] = SET_SCALE[`${kind}-${set.id}`] || ICON_SCALE[kind]; }));
    const marksFor = (item, view) => {
        const info = view.owners.get(item.id);
        if (!info) return '';
        const owner = info.owner ? view.byId.get(info.owner) : null;
        const [x, y] = item.a;
        let inner = '';
        const siege = view.sieges && view.sieges.get(item.id);
        // Zřícenina (blok 41): území bez stavby, kde v tomto kole padlo opevnění nebo věž (ve stylu sady toho, komu padla)
        const ruin = view.ruins && view.ruins.has(item.id) && !territoryIcon(info) ? setIcon('ruins', view.ruins.get(item.id)) : '';
        const icon = territoryIcon(info, owner ? owner.castle : null) || ruin;
        // Hrad a opevnění větší, poklad menší (je to jen bonus, ne stavba); spodní okraj ikon zůstává na stejné čáře
        const iconAt = (k, left) => `translate(${(left * k * MARK).toFixed(2)} ${(-(k - 0.05) * MARK).toFixed(2)}) scale(${(k * MARK / 24).toFixed(3)})`;
        if (icon) inner += `<g class="cq-icon" data-icon="${icon}" transform="${iconAt(ICON_SCALE[icon] || 1, -0.05)}">${iconMarkup(icon, owner && icon !== ruin ? owner.flag_color : null, null, view.tiles)}${icon === 'castle' && info.level ? levelPips(info.level) : ''}</g>`;
        // Tábor obléhatelů (blok 41): vpravo od stavby na stejné zemi, praporky v barvě útočníka (kdo bitvu začal)
        if (siege) {
            const attacker = view.byId.get(siege.started_by) || siege.participants.find(player => !player.defender) || null;
            const k = ICON_SCALE[icon] || 1;
            inner += `<g class="cq-icon cq-camp" data-icon="camp" transform="translate(${((icon ? 0.9 * k : 0.35) * MARK).toFixed(2)} ${(-(ICON_SCALE.camp - 0.05) * MARK).toFixed(2)}) scale(${(ICON_SCALE.camp * MARK / 24).toFixed(3)})">${iconMarkup('camp', attacker ? attacker.flag_color : null, null, view.tiles)}</g>`;
        }
        // Pomník vítěze (blok 41): na domovském území vítěze po konci hry, vpravo od hradu na stejné zemi (bitvy už neběží)
        if (view.monument && view.monument.t === item.id) {
            inner += `<g class="cq-icon cq-monument" data-icon="monument" transform="translate(${((icon ? 0.86 * (ICON_SCALE[icon] || 1) : 0.35) * MARK).toFixed(2)} ${(-(ICON_SCALE.monument - 0.05) * MARK).toFixed(2)}) scale(${(ICON_SCALE.monument * MARK / 24).toFixed(3)})">${iconMarkup('monument', view.monument.owner.flag_color, null, view.tiles)}</g>`;
        }
        if (info.treasure && !owner) inner += `<g class="cq-icon cq-treasure" data-icon="treasure" transform="${iconAt(ICON_SCALE.treasure, -0.5)}">${iconMarkup('treasure')}</g>`;
        if (view.sieges && view.sieges.has(item.id)) inner += siegeBadge(view.sieges.get(item.id), view, icon);
        const shieldLeftMs = owner && info.shield && !(view.sieges && view.sieges.has(item.id)) ? shieldLeft(view, item.id) : 0;
        if (owner) inner += `<g class="cq-pin" data-pin="${item.id}" transform="translate(${icon ? -MARK * 0.55 : -MARK * 0.1} 0)"><path d="M0 2V${-MARK * 1.25}" stroke="#3b2a1a" stroke-width="1.6" stroke-linecap="round"/><circle cx="0" cy="${-MARK * 1.25}" r="1.6" fill="#c9a227"/>`
            + `<g transform="translate(0.8 ${-MARK * 1.22}) scale(${(MARK * 0.75 / 30).toFixed(3)})">${pennantGroup(owner.flag_color, owner.emblem)}</g></g>`;
        // Štít ochrany po Ankhu vzkříšení nad vlaječkou (vpravo od žerdi), ať ho nic nepřekryje
        if (shieldLeftMs > 0) inner += shieldBadge(item.id, Date.now() + shieldLeftMs, icon);
        return `<g class="cq-mark" data-mark="${item.id}" transform="translate(${x} ${y})"><g class="cq-mark-scale">${inner}</g></g>`;
    };
    // Bitva na území: pečeť se zkříženými meči nad značkou (pulzující kruh) a pod ní praporky účastníků (nejvýš 4)
    const SWORDS = '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5L18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>';
    const siegeBadge = (siege, view, icon) => {
        const flags = siege.participants.slice(0, 4).map((player, i) => {
            const known = view.byId.get(player.id) || player;
            return `<g transform="translate(${(i * 7 - (Math.min(siege.participants.length, 4) - 1) * 3.5 - 4).toFixed(1)} 6.5) scale(0.27)">${pennantGroup(known.flag_color, known.emblem)}</g>`;
        }).join('');
        return `<g class="cq-siege-badge" data-siege="${siege.territory}" transform="translate(${icon ? (MARK * 0.62).toFixed(1) : (MARK * 0.3).toFixed(1)} ${(-MARK * 1.55).toFixed(1)})">`
            + `<circle class="cq-siege-pulse" r="9.5"/><circle class="cq-siege-seal" r="8.5"/>`
            + `<g class="cq-siege-swords" transform="translate(-6.6 -6.6) scale(0.55)">${SWORDS}</g>${flags}</g>`;
    };
    // Ochrana po Ankhu vzkříšení (blok 39): modrozlatý štít nad značkou (pulzuje) a pod ním zbývající sekundy; conquest-ui.js je každou sekundu
    // přepíše (data-cq-shield-at = místní čas konce v ms) a po konci ochrany mapu překreslí
    const SHIELD_PATH = 'M0 -7.2L5.8 -5V-0.6C5.8 3.2 3.3 6 0 7.6C-3.3 6 -5.8 3.2 -5.8 -0.6V-5Z';
    const shieldBadge = (id, until, icon) => `<g class="cq-shield-badge" data-shield="${id}" transform="translate(${icon ? (MARK * 0.95).toFixed(1) : (MARK * 0.85).toFixed(1)} ${(-MARK * 0.95).toFixed(1)})">`
        + `<g class="cq-shield-pop"><circle class="cq-shield-pulse" r="10"/><circle class="cq-shield-seal" r="8.5"/><path class="cq-shield-icon" d="${SHIELD_PATH}"/>`
        + `<text class="cq-shield-text" y="19" text-anchor="middle" data-cq-shield-at="${Math.round(until)}">${shieldSeconds(until - Date.now())} s</text></g></g>`;
    // Úroveň opevnění domovského hradu: kamínky pod hradem
    const levelPips = (level) => Array.from({ length: level }, (_, i) => `<rect x="${7 + i * 3.6}" y="23" width="2.8" height="2.8" rx="0.6" fill="#c9a227" stroke="#3d3428" stroke-width="0.6"/>`).join('');
    // Malá mapa (náhled hry): území podle majitelů (owners = { území: místo hráče }); highlightSeat = moje barva výrazně
    // seatPatterns = { pořadí: vzor } – výplň území jako na mapě (dlaždice větší, ať je v malém náhledu vidět)
    // monument = území s pomníkem vítěze (dohraná hra, blok 41: conquest_lobby), praporek v barvě vítěze
    const thumbSvg = (data, owners = {}, seatColors = {}, cls = 'h-12 w-14', seatPatterns = {}, monument = null) => {
        const defs = [];
        const ids = {};
        for (const [seat, patternId] of Object.entries(seatPatterns || {})) {
            const vzor = patternOf(patternId);
            if (!vzor || !seatColors[seat]) continue;
            ids[seat] = nextUid('cqf');
            defs.push(patternDefs(ids[seat], vzor, seatColors[seat], Math.round(vzor.mapTile * 2.2)));
        }
        const parts = data.t.map(item => {
            const seat = owners[item.id];
            const color = seat !== undefined && seatColors[seat] ? colorOf(seatColors[seat]).hex : null;
            return `<path d="${item.d}" class="${color ? 'cq-thumb-owned' : 'cq-thumb-land'}"${color ? ` fill="${ids[seat] ? `url(#${ids[seat]})` : color}"` : ''}/>`;
        });
        const spot = monument && indexMap(data).byId.get(monument);
        if (spot && seatColors[owners[monument]]) {
            const size = Math.max(data.w, data.h) * 0.2;
            const fid = nextUid('cqh');
            defs.push(buildingTint(seatColors[owners[monument]], fid));
            parts.push(`<g class="cq-thumb-monument" data-icon="monument" transform="translate(${(spot.a[0] - size / 2).toFixed(1)} ${(spot.a[1] - size * 0.92).toFixed(1)}) scale(${(size / 24).toFixed(3)})">${iconMarkup('monument', seatColors[owners[monument]], fid)}</g>`);
        }
        return `<svg viewBox="0 0 ${data.w} ${data.h}" class="${cls} cq-thumb" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${defs.length ? `<defs>${defs.join('')}</defs>` : ''}<path class="cq-thumb-bg" d="${data.land}"/>${parts.join('')}</svg>`;
    };

    // --- HTML ---
    const LABEL = 'text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400';
    const CARD = 'rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800 dark:ring-slate-700/70';
    const BUTTON = 'flex min-h-[2.5rem] min-w-0 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-black active:scale-95 disabled:opacity-50';
    const BRAND_BUTTON = `${BUTTON} btn-3d bg-brand-700 text-white`;
    const GOLD_BUTTON = `${BUTTON} btn-3d bg-gradient-to-b from-gold-400 to-gold-600 text-brand-950`;
    const LIGHT_BUTTON = `${BUTTON} btn-3d-light bg-white text-slate-800 dark:bg-slate-800 dark:text-slate-100`;
    const DANGER_BUTTON = `${BUTTON} bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900`;
    const art = (name, cls) => `<img src="${artUrl(name)}" alt="" class="${cls} shrink-0 object-contain drop-shadow-sm">`;
    const chip = (text, icon = '') => `<span class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200/80 dark:bg-amber-900/30 dark:text-amber-100 dark:ring-amber-700/60">${icon ? `<i data-lucide="${icon}" class="h-3 w-3"></i>` : ''}${esc(text)}</span>`;
    const mapTitle = (id) => (MAP_BY_ID[id] ? MAP_BY_ID[id].title : id);
    const paramChips = (game) => [chip(mapTitle(game.map), 'map'), chip(minutesLabel(gameMinutes(game)), 'hourglass'), chip(`${(game.players || []).length}/${game.max_players}`, 'users'),
        chip(actionsLabel(game.actions, game.period), 'swords'), ...(game.visibility === 'private' ? [chip('Soukromá', 'lock')] : [])].join('');
    // --- Pomůcky (blok 30): pečeť pomůcky, pruh se zásobou v rozcestníku, okno Pomůcky, nabídka Tahu navíc, tlačítko 50/50 ---
    // Pečeť: zlatá pergamenová medaile s ikonou a značkou (+1, ½); empty = zásoba je prázdná (zašedlá); mark = třída velikosti značky
    const itemSealHtml = (kind, cls = 'h-8 w-8', { empty = false, mark = 'text-[9px]' } = {}) => {
        const item = ITEMS[kind];
        if (!item) return '';
        const face = item.art ? `<img src="${artUrl(item.art)}" alt="" class="h-full w-full object-contain">` : `<i data-lucide="${item.icon}" class="h-[52%] w-[52%]"></i>`;
        const badge = item.mark ? `<span class="cq-item-mark absolute -bottom-[3px] -right-[5px] rounded-full px-[3px] ${mark} font-black leading-[1.15]">${item.mark}</span>` : '';
        return `<span class="cq-item-seal cq-item-${kind}${empty ? ' cq-item-empty' : ''} relative inline-flex ${cls} shrink-0 items-center justify-center rounded-full" aria-hidden="true">${face}${badge}</span>`;
    };
    // Pruh v rozcestníku (Moje hry): pomůcky do Dobývání a kolik jich je; klepnutí otevře okno Pomůcky (co dělají a jak je získat).
    // S Ankhem vzkříšení (blok 39) tři, na úzkém displeji názvy zkrácené
    const itemsStripHtml = (items) => {
        if (!items) return '';
        const kinds = itemIdsFor(items);
        const tile = (kind) => `<span class="flex min-w-0 items-center gap-1.5" data-cq-item="${kind}">${itemSealHtml(kind, 'h-7 w-7', { empty: !items[kind] })}<span class="flex min-w-0 flex-col leading-none"><span class="wrap-anywhere text-[11px] font-black">${esc(ITEMS[kind].name)}</span><span class="mt-0.5 text-[12.5px] font-black tabular-nums">${stockText(items, kind)}</span></span></span>`;
        const label = `Pomůcky: ${kinds.map(kind => `${ITEMS[kind].name} ${stockLabel(items, kind)}`).join(', ')}. Co dělají a jak je získat`;
        return `<button type="button" data-cq="items" data-cq-items class="cq-items flex min-h-[2.75rem] w-full items-center gap-2 rounded-2xl px-2.5 py-1 text-left" aria-label="${esc(label)}">
            <span class="cq-ledger-title shrink-0${kinds.length > 2 ? ' max-[400px]:hidden' : ''}">Pomůcky</span>
            <span class="flex min-w-0 flex-1 items-center justify-end ${kinds.length > 2 ? 'gap-2' : 'gap-3'}">${kinds.map(tile).join('')}</span>
            <i data-lucide="info" class="h-4 w-4 shrink-0 opacity-70"></i></button>`;
    };
    // Okno Pomůcky: každá pomůcka s pečetí, zásobou, co dělá a jak ji získat; ve hře (game) i co jde použít teď (Tah navíc s tlačítkem,
    // nebo proč ne; 50/50 se použije u otázky)
    const itemsDialogHtml = (items, { game = false } = {}) => {
        const have = items || { extra_move: 0, fifty: 0 };
        const card = (kind) => {
            const item = ITEMS[kind];
            let status = '';
            if (game && kind === 'extra_move') {
                status = have.extra_used ? '<p class="cq-item-note">V této hře už je použitý.</p>'
                    : have.can_extra ? `<button type="button" data-cq="extra-use" class="${GOLD_BUTTON} mt-1 w-full"><i data-lucide="${item.icon}" class="h-4 w-4"></i> Použít Tah navíc</button>`
                        : have.extra_move && have.extra_block ? `<p class="cq-item-note">${esc(have.extra_block)}</p>` : '';
            } else if (game && kind === 'fifty') {
                status = have.fifty_used ? '<p class="cq-item-note">V této hře už je použitá.</p>'
                    : have.fifty ? '<p class="cq-item-note">Použiješ ji u otázky: tlačítko ½ vedle hvězdiček.</p>' : '';
            } else if (game && kind === 'revive') {
                status = have.can_revive ? `<button type="button" data-cq="revive-use" class="${GOLD_BUTTON} mt-1 w-full"><i data-lucide="${item.icon}" class="h-4 w-4"></i> Použít Ankh vzkříšení</button>`
                    : have.revive && have.revive_block && !/nezbylo žádné území/.test(have.revive_block) ? `<p class="cq-item-note">${esc(have.revive_block)}</p>`
                        : have.revive ? '<p class="cq-item-note">Nabídne se sám, když přijdeš o všechna území.</p>' : '';
            }
            return `<li class="cq-item-card flex gap-2.5 rounded-2xl p-2" data-cq-item-card="${kind}">
                ${itemSealHtml(kind, 'h-12 w-12', { empty: !have[kind], mark: 'text-[12px]' })}
                <div class="min-w-0 flex-1">
                    <div class="flex items-baseline justify-between gap-2"><b class="cq-ledger-title text-[15px]">${esc(item.name)}</b><span class="shrink-0 text-[13px] font-black tabular-nums" aria-label="Máš ${stockLabel(have, kind)}">${stockText(have, kind)}</span></div>
                    <p class="text-[12.5px] font-semibold leading-snug">${esc(item.what)}</p>
                    <p class="mt-0.5 text-[12px] font-semibold leading-snug opacity-80"><b>Jak získat:</b> ${esc(item.how)}</p>
                    ${status}
                </div></li>`;
        };
        // Mimo hru (rozcestník) i pomůcky do jiných módů, které databáze zná (Záchrana navíc do Řetězovky, blok 37: items.chain_rescue):
        // jen krátký řádek (pečeť, název, kam patří, zásoba), ať se okno vejde i na malý displej
        const otherRow = (kind) => {
            const item = ITEMS[kind];
            return `<li class="cq-item-card flex items-center gap-2.5 rounded-2xl px-2 py-1.5" data-cq-item-card="${kind}">
                ${itemSealHtml(kind, 'h-9 w-9', { empty: !have[kind], mark: 'text-[10px]' })}
                <div class="min-w-0 flex-1 leading-tight"><b class="cq-ledger-title text-[14px]">${esc(item.name)}</b><span class="block text-[11.5px] font-semibold opacity-80">Do Řetězovky dne: zachrání řetěz ještě jednou.</span></div>
                <span class="shrink-0 text-[13px] font-black tabular-nums" aria-label="Máš ${stockLabel(have, kind)}">${stockText(have, kind)}</span></li>`;
        };
        const others = game ? [] : Object.keys(ITEMS).filter(kind => ITEMS[kind].place && typeof have[kind] === 'number');
        const kinds = itemIdsFor(have);
        const note = kinds.includes('revive')
            ? `Pomůcky jsou vzácné. Tah navíc a 50/50 jdou v jedné hře použít jen jednou. Najednou můžeš mít nejvýš ${ITEMS.extra_move.max}× Tah navíc, ${ITEMS.fifty.max}× 50/50 a ${ITEMS.revive.max}× Ankh vzkříšení.`
            : `Pomůcky jsou vzácné a každou jde v jedné hře použít jen jednou. Najednou můžeš mít nejvýš ${ITEMS.extra_move.max}× Tah navíc a ${ITEMS.fifty.max}× 50/50.`;
        return `<div class="flex flex-col gap-2" data-cq-items-dialog>
            <ul class="flex flex-col gap-2">${kinds.map(card).join('')}</ul>
            <p class="px-1 text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">${esc(note)}</p>
            ${others.length ? `<ul class="flex flex-col gap-2">${others.map(otherRow).join('')}</ul>` : ''}
        </div>`;
    };
    // Potvrzení Tahu navíc (vzácná pomůcka: klepnutí a potvrzení); hlavní akce vpravo jako v ostatních dvojicích (Zpět | Použít)
    const extraConfirmHtml = (items) => `<div class="flex flex-col items-center gap-2.5 text-center" data-cq-extra-confirm>
            ${itemSealHtml('extra_move', 'h-16 w-16', { mark: 'text-[14px]' })}
            <p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">V tomto kole budeš mít o 1 tah víc. V jedné hře jde Tah navíc použít jen jednou a ostatní ho uvidí v kronice tažení.</p>
            <p class="text-[12px] font-bold text-slate-500 dark:text-slate-400">Máš ${stockLabel(items, 'extra_move')}.</p>
            <div class="grid w-full grid-cols-2 gap-2"><button type="button" data-cq="extra-cancel" class="${LIGHT_BUTTON} py-2.5">Zpět</button><button type="button" data-cq="extra-confirm" class="${GOLD_BUTTON} py-2.5"><i data-lucide="${ITEMS.extra_move.icon}" class="h-4 w-4"></i> Použít</button></div>
        </div>`;
    // Jde teď použít Tah navíc? (server: items.can_extra)
    const extraReady = (view) => Boolean(view && view.running && view.state.items && view.state.items.can_extra);
    // Nabídka Tahu navíc, když hráči došly tahy (list území, okno Kolo dohráno): pečeť, název a zásoba
    const extraOfferHtml = (view, cls = '') => (extraReady(view) ? `<button type="button" data-cq="extra-use" class="cq-extra-offer flex min-h-[2.75rem] w-full items-center gap-2 rounded-xl px-2 py-1 text-left ${cls}">
            ${itemSealHtml('extra_move', 'h-8 w-8')}<span class="min-w-0 flex-1 leading-tight"><span class="block text-[13.5px] font-black">Použít Tah navíc</span><span class="block text-[11.5px] font-semibold opacity-80">+1 tah v tomto kole · máš ${stockLabel(view.state.items, 'extra_move')}</span></span><i data-lucide="chevron-right" class="h-4 w-4 shrink-0"></i></button>` : '');
    // Nabídka Ankh vzkříšení v listu území, když hráči nezbylo žádné území (blok 39)
    const reviveRowHtml = (view) => (reviveOn(view) && outOfGame(view) && view.state.items.can_revive ? `<button type="button" data-cq="revive-use" class="cq-extra-offer flex min-h-[2.75rem] w-full items-center gap-2 rounded-xl px-2 py-1 text-left">
            ${itemSealHtml('revive', 'h-8 w-8')}<span class="min-w-0 flex-1 leading-tight"><span class="block text-[13.5px] font-black">Použít Ankh vzkříšení</span><span class="block text-[11.5px] font-semibold opacity-80">vyber si území na mapě · máš ${stockLabel(view.state.items, 'revive')}</span></span><i data-lucide="chevron-right" class="h-4 w-4 shrink-0"></i></button>` : '');
    // Štítek dole na mapě, když hráči došly tahy a Tah navíc jde použít
    const extraChipHtml = (view) => (extraReady(view) && view.budget && view.budget.left <= 0 ? `<button type="button" data-cq="extra-use" class="cq-extra-chip pointer-events-auto flex max-w-full items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-[12.5px] font-black">${itemSealHtml('extra_move', 'h-6 w-6', { mark: 'text-[8px]' })}<span class="min-w-0 wrap-anywhere">Tah navíc</span></button>` : '');
    // --- Ankh vzkříšení (blok 39): okno po ztrátě všech území, výběr území na mapě, štítek dole na mapě ---
    // Okno „Všechna tvá území padla“: s Ankhem vzkříšení nabídka (Použít → výběr území), bez něj jak ho získat; jinak proč teď nejde.
    // quit = hráč smí hru opustit (schéma 109): tlačítko dole; battle = je v rozehrané bitvě, výhra ho vrátí i bez Ankhu
    const quitButton = (quit) => (quit ? `<button type="button" data-cq="quit" class="${DANGER_BUTTON} w-full"><i data-lucide="log-out" class="h-4 w-4"></i> Opustit hru</button>` : '');
    const reviveOfferHtml = (items, { quit = false, battle = false } = {}) => {
        const have = items || {};
        const head = `${itemSealHtml('revive', 'h-16 w-16', { empty: !have.revive })}<p class="text-[15px] font-black leading-snug text-slate-900 dark:text-white">Všechna tvá území padla.</p>`;
        if (have.can_revive) {
            return `<div class="flex flex-col items-center gap-2 text-center" data-cq-revive-offer>${head}
                <p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Použít Ankh vzkříšení? Vybereš si volné nebo neopevněné území (ne domovský hrad), dostaneš ho a hraješ dál se zbytkem tahů v kole. Na 60 s bude chráněné před útoky. Domovské nebude.</p>
                <p class="text-[12px] font-bold text-slate-500 dark:text-slate-400">Máš ${stockLabel(have, 'revive')}.</p>
                <div class="grid w-full grid-cols-2 gap-2"><button type="button" data-cq="revive-later" class="${LIGHT_BUTTON} py-2.5">Teď ne</button><button type="button" data-cq="revive-start" class="${GOLD_BUTTON} py-2.5"><i data-lucide="${ITEMS.revive.icon}" class="h-4 w-4"></i> Použít</button></div>
                ${quitButton(quit)}
            </div>`;
        }
        const why = have.revive ? (have.revive_block || 'Ankh vzkříšení teď použít nejde.') : `Ankh vzkříšení nemáš, hru teď jen sleduješ. Vrátíš se, když ho ještě získáš${battle ? ', nebo když vyhraješ bitvu, ve které teď jsi' : ''}.`;
        return `<div class="flex flex-col items-center gap-2 text-center" data-cq-revive-none>${head}
            <p class="text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(why)}</p>
            <p class="cq-item-card w-full rounded-xl px-2.5 py-1.5 text-left text-[12px] font-semibold leading-snug"><b>Jak získat Ankh vzkříšení:</b> ${esc(ITEMS.revive.how)} Nejvýš ${ITEMS.revive.max}.</p>
            <button type="button" data-cq="revive-later" class="${LIGHT_BUTTON} w-full py-2.5">Rozumím</button>
            ${quitButton(quit)}
        </div>`;
    };
    // Výběr území: pruh nahoře na mapě (co dělat, Zrušit) a zlatá záře platných území (vrstva .cq-fx)
    const reviveBarHtml = (count) => `<div class="cq-revive-bar pointer-events-auto flex max-w-full items-center gap-2 rounded-xl py-1 pl-1.5 pr-1" role="status" data-cq-revive-bar>
            ${itemSealHtml('revive', 'h-7 w-7')}<span class="min-w-0 flex-1 text-[13px] font-black leading-tight">Klepni na zářící území<span class="block text-[11px] font-semibold opacity-80">${esc(territoriesWord(count))} k výběru</span></span>
            <button type="button" data-cq="revive-cancel" class="flex h-9 shrink-0 items-center rounded-lg px-2.5 text-[12.5px] font-black cq-revive-cancel">Zrušit</button></div>`;
    const reviveLayerHtml = (view, targets) => {
        const { w, h } = view.data;
        return `<rect class="cq-dimmer cq-dimmer-in" data-cq-revive-layer x="${-w}" y="${-h}" width="${w * 3}" height="${h * 3}"/>`
            + [...targets].map(id => view.index.byId.get(id)).filter(Boolean).map(item => `<path class="cq-revive-target" data-cq-revive-target="${item.id}" d="${item.d}"/>`).join('');
    };
    // Štítek dole na mapě, když hráči nezbylo žádné území: Ankh vzkříšení (jde použít), nebo Mimo hru (okno s tím, jak ho získat)
    const reviveChipHtml = (view) => {
        if (!reviveOn(view) || !outOfGame(view)) return '';
        const items = view.state.items;
        return items.can_revive
            ? `<button type="button" data-cq="revive-use" class="cq-extra-chip cq-revive-chip pointer-events-auto flex max-w-full items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-[12.5px] font-black">${itemSealHtml('revive', 'h-6 w-6')}<span class="min-w-0 wrap-anywhere">Ankh vzkříšení ${stockText(items, 'revive')}</span></button>`
            : `<button type="button" data-cq="revive-how" class="cq-out-chip pointer-events-auto flex max-w-full items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-[12.5px] font-black">${itemSealHtml('revive', 'h-6 w-6', { empty: true })}<span class="min-w-0 wrap-anywhere">Mimo hru · jak se vrátit</span></button>`;
    };
    // Tlačítko 50/50 v záhlaví otázky: nabídka (offer), potvrzení (confirm: druhé klepnutí použije) nebo použito (used)
    const fiftyButtonHtml = (fifty) => {
        if (!fifty || !fifty.state) return '';
        if (fifty.state === 'used') return '<span class="cq-fifty cq-fifty-used flex h-7 shrink-0 items-center gap-1 rounded-full px-2 text-[11.5px] font-black" data-cq-fifty-used><span class="cq-half-glyph">½</span>použito</span>';
        const confirm = fifty.state === 'confirm';
        return `<button type="button" data-cq="fifty" class="cq-fifty${confirm ? ' cq-fifty-confirm' : ''} flex h-7 shrink-0 items-center gap-1 rounded-full pl-1 pr-2 text-[11.5px] font-black" aria-label="${confirm ? 'Opravdu použít 50/50? Klepni znovu' : `50/50: odebere dvě špatné odpovědi (máš ${esc(stockLabel(fifty.items, 'fifty'))})`}"><span class="cq-half-glyph flex h-5 w-5 items-center justify-center rounded-full">½</span>${confirm ? 'Opravdu?' : '50/50'}</button>`;
    };
    // „½“ u hráče, který v bitvě použil 50/50 (účastníci, čekání, výsledek)
    const halfBadge = (player) => (player && player.fifty ? '<span class="cq-half-badge flex h-4 shrink-0 items-center rounded-full px-1 text-[10.5px] font-black leading-none" title="Pomůcka 50/50" aria-label="s pomůckou 50/50">½</span>' : '');
    const playerDots = (game) => `<span class="flex -space-x-1">${(game.players || []).map(player => `<span title="${esc(player.display_name)}" class="flex h-6 w-6 items-center justify-center rounded-full bg-white ring-1 ring-slate-200 dark:bg-slate-700 dark:ring-slate-600">${pennantSvg(player.flag_color, player.emblem, 'h-4 w-5')}</span>`).join('')}</span>`;

    // --- Pozvánky přátel (blok 24 ve schema.sql) ---
    // Obrázek hráče: app.js předá avatarHtml (postavička, sova, rámeček, barva); bez něj (testy) emoji v kolečku
    const avatarFn = (avatar) => (typeof avatar === 'function' ? avatar
        : (player, cls) => `<span aria-hidden="true" class="flex shrink-0 items-center justify-center rounded-full bg-amber-100 dark:bg-slate-700 ${cls}">${esc((player && player.avatar) || '🦊')}</span>`);
    // Několik obrázků přes sebe (vybraní přátelé ve formuláři Založit hru)
    const avatarStack = (players, avatar, cls = 'h-7 w-7 text-sm', max = 2) => `<span class="flex shrink-0 -space-x-2.5">${players.slice(0, max)
        .map(player => `<span class="rounded-full ring-2 ring-white dark:ring-slate-800">${avatarFn(avatar)(player, cls)}</span>`).join('')}</span>`;
    // Pozvaní přátelé v řádku formuláře: celá jména (nikdy zkrácená třemi tečkami), víc než dva jako „Jana, Petr +3“
    const inviteNames = (invites) => {
        const names = invites.map(friend => String(friend.display_name || 'Hráč').trim());
        return names.length <= 2 ? names.join(', ') : `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
    };
    const inviterName = (invite) => (invite && invite.invited_by && invite.invited_by.display_name) || 'Kamarád';
    const inviteFacts = (invite) => `${mapTitle(invite.map)} · ${minutesLabel(gameMinutes(invite))} · ${(invite.players || []).length}/${invite.max_players}`;
    // „Petr Svoboda tě zve do hry“, „Pozvánka od Petr Svoboda“: dlouhé jméno se zkrátí, zbytek věty zůstane vidět
    const nameLine = (invite, { before = '', after = '', cls = '' } = {}) => `<span class="flex min-w-0 ${cls}">${before ? `<span class="shrink-0 whitespace-pre">${esc(before)}</span>` : ''}<span class="wrap-anywhere">${esc(inviterName(invite))}</span>${after ? `<span class="shrink-0 whitespace-pre">${esc(after)}</span>` : ''}</span>`;
    // „Pozvánka od Petr Svoboda“; bez toho, kdo zve (smazaný účet), jen „Pozvánka do hry“ (ne „od Kamarád“)
    const fromLine = (invite, cls) => (invite && invite.invited_by && invite.invited_by.display_name ? nameLine(invite, { before: 'Pozvánka od ', cls })
        : `<span class="wrap-anywhere ${cls}">Pozvánka do hry</span>`);

    // Moje hra v rozcestníku (lobby: owners = { území: místo hráče }), ve které mi nezbylo žádné území (blok 39), a kolik tahů v ní můžu hrát
    const gameOut = (game) => {
        const me = game && game.status === 'running' && game.owners && (game.players || []).find(player => player.me);
        return Boolean(me) && !Object.values(game.owners).includes(me.seat);
    };
    const movesLeft = (game) => (gameOut(game) ? 0 : (game.budget || { left: 0 }).left);
    // Řádek Dobývání v části Čeká na tebe (záložka Soupeři): moje rozehraná hra (náhled, zbývá, tahy) nebo pozvánka do lobby; pozvánka od přítele (invites) jako
    // hlavní obsah karty, nebo s rozehranou hrou jako proužek pod ní, vždy s tlačítkem Přidat se (barva a znak, pak do hry)
    // Tlačítko akce v řádku na záložce Soupeři: stejná šířka, výška a rozložení jako ostatní tlačítka řádků (app.js CTA_BRAND)
    const HOME_CTA = 'btn-3d flex h-10 w-[6rem] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-brand-700 pl-2.5 pr-1.5 text-[13px] font-black leading-none text-white short:h-9';
    const HOME_CARD = 'rounded-[1.15rem] bg-white shadow-sm ring-1 ring-slate-200/80 dark:bg-slate-800/80 dark:ring-slate-700/70';
    const homeCardHtml = ({ games = null, invites = [], maps = {}, now = Date.now(), loading = false, avatar = null }) => {
        const running = (games || []).filter(game => game.status === 'running');
        const waiting = (games || []).filter(game => game.status === 'lobby');
        const first = running[0];
        const invite = (invites || [])[0] || null;
        const moreInvites = (invites || []).length > 1 ? ` · +${invites.length - 1}` : '';
        const draw = avatarFn(avatar);
        // Pozvánky od přátel: zlatý odznak s počtem u názvu karty
        const count = (invites || []).length;
        const badge = count ? `<span data-cq-invite-badge aria-label="${esc(count === 1 ? 'Pozvánka do hry' : `Pozvánky do her: ${count}`)}" class="flex h-5 min-w-[1.25rem] items-center justify-center gap-0.5 rounded-full bg-gold-500 px-1.5 text-[11px] font-black leading-none text-brand-950 shadow-sm"><i data-lucide="user-plus" class="h-3 w-3" aria-hidden="true"></i><span aria-hidden="true">${count}</span></span>` : '';
        const head = `<span class="flex min-w-0 flex-1 flex-col"><span class="flex items-center gap-1.5 text-[14px] font-black leading-tight text-slate-800 dark:text-slate-100">Dobývání${badge}</span>`;
        if (first) {
            const data = maps[first.map];
            const meSeat = (first.players.find(player => player.me) || {}).seat;
            const seatColors = Object.fromEntries(first.players.map(player => [player.seat, player.flag_color]));
            const seatPatterns = Object.fromEntries(first.players.filter(player => player.pattern).map(player => [player.seat, player.pattern]));
            const budget = first.budget || { left: 0, total: first.actions };
            const more = running.length > 1 ? ` · +${running.length - 1}` : '';
            const row = `<button type="button" data-action="conquest-open" class="flex min-w-0 flex-1 items-center gap-2.5 text-left" aria-label="Otevřít Dobývání">
                    <span class="cq-thumb-frame flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl">${data ? thumbSvg(data, first.owners || {}, seatColors, 'h-12 w-14', seatPatterns, first.status === 'finished' ? first.monument : null) : art(ART.card, 'h-10 w-10')}</span>
                    ${head}<span class="wrap-anywhere text-[11.5px] font-bold text-slate-600 dark:text-slate-300">${esc(mapTitle(first.map))} · zbývá ${esc(timeLeft((parseTime(first.ends_at) || now) - now))}${esc(more)}</span>
                    <span class="flex items-center gap-1 text-[11.5px] font-black text-brand-800 dark:text-gold-200" data-conquest-moves>${meSeat !== undefined ? pennantSvg(first.players.find(p => p.me).flag_color, first.players.find(p => p.me).emblem, 'h-3.5 w-4') : ''}Tahy ${budget.left}/${budget.total}</span></span>
                </button>
                <button type="button" data-action="conquest-play" data-game="${esc(first.id)}" data-cta class="${HOME_CTA}"><i data-lucide="play" class="h-4 w-4 shrink-0"></i><span data-cta-label class="min-w-0 flex-1 text-center">Hrát</span></button>`;
            if (!invite) return `<div id="conquest-card" class="flex items-center gap-2.5 ${HOME_CARD} cq-card-paper p-2 pr-3 max-[379px]:pr-2.5">${row}</div>`;
            return `<div id="conquest-card" class="flex flex-col gap-1.5 ${HOME_CARD} cq-card-paper p-2 pr-3 max-[379px]:pr-2.5">
                <div class="flex items-center gap-2.5">${row}</div>
                <div data-cq-card-invite="${esc(invite.id)}" class="flex items-center gap-2 border-t border-amber-900/15 pt-1.5 dark:border-gold-200/15">
                    ${draw(invite.invited_by || {}, 'h-8 w-8 text-base')}
                    <span class="flex min-w-0 flex-1 flex-col leading-tight">${fromLine(invite, 'text-[12px] font-bold text-slate-700 dark:text-slate-200')}<span class="wrap-anywhere text-[11px] font-semibold text-slate-500 dark:text-slate-400">${esc(mapTitle(invite.map))} · ${esc(minutesLabel(gameMinutes(invite)))}${esc(moreInvites)}</span></span>
                    <button type="button" data-action="conquest-invite" data-game="${esc(invite.id)}" data-cta class="${HOME_CTA}"><i data-lucide="user-plus" class="h-4 w-4 shrink-0"></i><span data-cta-label class="min-w-0 flex-1 text-center">Přidat se</span></button>
                </div>
            </div>`;
        }
        if (invite) {
            return `<div id="conquest-card" class="flex items-center gap-2.5 ${HOME_CARD} cq-card-paper p-2 pr-3 max-[379px]:pr-2.5">
                <button type="button" data-action="conquest-open" class="flex min-w-0 flex-1 items-center gap-2.5 text-left" aria-label="Otevřít Dobývání">
                    <span class="relative shrink-0">${art(ART.card, 'h-11 w-11 -my-1')}<span class="absolute -bottom-1.5 -right-1.5 rounded-full ring-2 ring-white dark:ring-slate-800">${draw(invite.invited_by || {}, 'h-6 w-6 text-xs')}</span></span>
                    ${head}${fromLine(invite, 'text-[12px] font-bold text-slate-600 dark:text-slate-300')}
                    <span class="wrap-anywhere text-[11px] font-semibold text-slate-500 dark:text-slate-400">${esc(mapTitle(invite.map))} · ${esc(minutesLabel(gameMinutes(invite)))}${esc(moreInvites)}</span></span>
                </button>
                <button type="button" data-action="conquest-invite" data-game="${esc(invite.id)}" data-cta class="${HOME_CTA}"><i data-lucide="user-plus" class="h-4 w-4 shrink-0"></i><span data-cta-label class="min-w-0 flex-1 text-center">Přidat se</span></button>
            </div>`;
        }
        const text = loading && !games ? 'Načítám hry' : waiting.length ? (waiting.length === 1 ? 'Tvoje hra čeká na další hráče' : `Tvoje hry čekají na další hráče (${waiting.length})`) : 'Najdi hru nebo založ vlastní';
        return `<div id="conquest-card" class="flex items-center gap-2.5 ${HOME_CARD} cq-card-paper p-2 pr-3 max-[379px]:pr-2.5">
            <button type="button" data-action="conquest-open" class="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                ${art(ART.card, 'h-11 w-11 -my-1')}${head}<span class="wrap-anywhere text-[12px] font-bold text-slate-600 dark:text-slate-300">${esc(text)}</span></span>
            </button>
            <button type="button" data-action="conquest-open" class="${BRAND_BUTTON} shrink-0"><i data-lucide="swords" class="h-4 w-4"></i> Otevřít</button>
        </div>`;
    };

    // Dlaždice Dobývání na záložce Soupeři: krátký stav (běžící hra a zbývající tahy, pozvánka, hra čekající na hráče) a počet věcí,
    // které čekají na hráče (pozvánky a běžící hry, ve kterých má ještě tahy). html = stav bezpečně pro vložení do stránky.
    const homeTile = ({ games = null, invites = [], now = Date.now(), loading = false } = {}) => {
        const running = (games || []).filter(game => game.status === 'running');
        const waiting = (games || []).filter(game => game.status === 'lobby');
        const count = (invites || []).length;
        const movable = running.filter(game => movesLeft(game) > 0).length;
        const first = running.find(game => movesLeft(game) > 0) || running[0];
        let html;
        if (first) {
            const budget = first.budget || { left: 0, total: first.actions };
            const more = running.length > 1 ? ` · +${running.length - 1}` : '';
            html = `${esc(mapTitle(first.map))} · <span data-conquest-moves class="font-black text-brand-800 dark:text-gold-200">Tahy ${budget.left}/${budget.total}</span> · zbývá ${esc(timeLeft((parseTime(first.ends_at) || now) - now))}${esc(more)}`;
        } else if (count) {
            const from = invites[0] && invites[0].invited_by && invites[0].invited_by.display_name;
            html = esc(count === 1 ? (from ? `Zve tě ${from}` : 'Máš pozvánku do hry') : `Pozvánky do her: ${count}`);
        } else {
            html = esc(loading && !games ? 'Načítám hry' : waiting.length ? (waiting.length === 1 ? 'Tvoje hra čeká na další hráče' : `Tvoje hry čekají na další hráče (${waiting.length})`) : 'Najdi hru nebo založ vlastní');
        }
        return { html, badge: count + movable, waits: count > 0 || movable > 0 };
    };

    // Rozcestník Dobývání: záložky Moje hry / Lobby / Založit hru
    const HUB_TABS = [['mine', 'Moje hry', 'flag'], ['lobby', 'Lobby', 'users'], ['create', 'Založit hru', 'plus']];
    // invites = počet čekajících pozvánek (zlatý odznak na záložce Moje hry, kde pozvánky jsou)
    const hubHtml = ({ tab = 'mine', body = '', invites = 0 }) => `
        <div id="conquest-hub" class="flex min-h-full flex-col gap-2.5 p-3 short:gap-2 short:p-2">
            <div class="flex items-center gap-2.5">
                ${art(ART.card, 'h-12 w-12 -my-1 short:h-10 short:w-10')}
                <div class="min-w-0 flex-1"><h1 class="text-[18px] font-black leading-tight text-slate-800 dark:text-slate-100">Dobývání</h1>
                <p class="text-[12px] font-semibold leading-snug text-slate-500 short:hidden dark:text-slate-400">Dobývej území otázkami a opevňuj je. Kdo má na konci nejvíc bodů, vyhrává.</p></div>
                <button type="button" data-cq="help" class="cq-help-btn btn-3d flex h-10 shrink-0 items-center justify-center gap-1 rounded-xl bg-gold-400 px-2.5 text-[13px] font-black text-brand-950 active:scale-95" aria-label="Jak se Dobývání hraje" title="Jak se hraje"><i data-lucide="book-open" class="h-4 w-4"></i><span>Jak hrát</span></button>
            </div>
            <div role="tablist" class="flex shrink-0 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">${HUB_TABS.map(([id, label, icon]) => `
                <button type="button" role="tab" data-cq-tab="${id}" aria-selected="${tab === id}" class="flex min-h-[2.5rem] flex-1 items-center justify-center gap-1.5 rounded-xl px-1 text-[12.5px] font-black ${tab === id ? 'btn-3d bg-brand-700 text-white' : 'text-slate-600 dark:text-slate-300'}"><i data-lucide="${icon}" class="h-4 w-4 shrink-0"></i>${label}${id === 'mine' && invites > 0 ? `<span data-cq-invite-count class="-ml-0.5 flex h-[1.125rem] min-w-[1.125rem] shrink-0 items-center justify-center rounded-full bg-gold-400 px-1 text-[10.5px] font-black leading-none text-brand-950"><span class="sr-only">Pozvánky: </span>${invites}</span>` : ''}</button>`).join('')}
            </div>
            <div data-cq-body class="flex flex-col gap-2">${body}</div>
        </div>`;
    const note = (text, owl = '') => `<div class="flex items-center gap-3 ${CARD} p-2.5">${owl ? art(owl, 'h-12 w-12') : ''}<p class="min-w-0 text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(text)}</p></div>`;
    // Řádek hry v seznamu (Moje hry, Lobby)
    const gameRowHtml = (game, { maps = {}, now = Date.now(), mine = false } = {}) => {
        const data = maps[game.map];
        const seatColors = Object.fromEntries((game.players || []).map(player => [player.seat, player.flag_color]));
        const seatPatterns = Object.fromEntries((game.players || []).filter(player => player.pattern).map(player => [player.seat, player.pattern]));
        const me = (game.players || []).find(player => player.me);
        let status = '';
        let button = '';
        if (game.status === 'running') {
            const budget = game.budget || { left: 0, total: game.actions };
            const left = movesLeft(game);
            status = `Zbývá ${timeLeft((parseTime(game.ends_at) || now) - now)} · ${gameOut(game) ? 'všechna tvá území padla' : `Tahy ${budget.left}/${budget.total}`}`;
            button = `<button type="button" data-cq-play="${esc(game.id)}" class="${left ? GOLD_BUTTON : LIGHT_BUTTON} shrink-0"><i data-lucide="${left ? 'play' : 'map'}" class="h-4 w-4"></i>${left ? 'Hrát' : 'Mapa'}</button>`;
            // Vyřazený hráč může hru opustit a uvolnit si místo (schéma 109)
            if (mine && game.can_quit) button = `<span class="flex shrink-0 flex-col gap-1">${button}<button type="button" data-cq="quit" data-game="${esc(game.id)}" class="flex min-h-[2.25rem] items-center justify-center gap-1 rounded-xl px-2 text-[12.5px] font-black text-rose-700 active:scale-95 dark:text-rose-300" aria-label="Opustit hru ${esc(mapTitle(game.map))}"><i data-lucide="log-out" class="h-4 w-4"></i>Opustit</button></span>`;
        } else if (game.status === 'lobby') {
            const ready = (game.players || []).filter(player => player.ready).length;
            status = mine ? `Čeká na hráče · připraveno ${ready}/${(game.players || []).length}` : `${playersWord((game.players || []).length)} z ${game.max_players}`;
            button = mine ? `<button type="button" data-cq-lobby="${esc(game.id)}" class="${LIGHT_BUTTON} shrink-0"><i data-lucide="users" class="h-4 w-4"></i>Otevřít</button>`
                : `<button type="button" data-cq-join="${esc(game.id)}" class="${BRAND_BUTTON} shrink-0"><i data-lucide="user-plus" class="h-4 w-4"></i>Přidat se</button>`;
        } else {
            status = me && me.place ? `Konec · ${me.place}. místo · ${pointsWord(me.score)}` : 'Konec hry';
            button = `<button type="button" data-cq-play="${esc(game.id)}" class="${LIGHT_BUTTON} shrink-0"><i data-lucide="trophy" class="h-4 w-4"></i>Výsledky</button>`;
        }
        return `<li data-cq-game="${esc(game.id)}" class="flex items-center gap-2 ${CARD} p-1.5">
            <span class="cq-thumb-frame flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl">${data ? thumbSvg(data, game.owners || {}, seatColors, 'h-12 w-14', seatPatterns, game.status === 'finished' ? game.monument : null) : ''}</span>
            <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="flex min-w-0 items-center gap-1.5"><span class="wrap-anywhere text-[14px] font-black leading-tight text-slate-800 dark:text-slate-100">${esc(mapTitle(game.map))}</span>${game.preset ? chip(PRESET_NAMES[game.preset] || 'Rychlá hra', 'zap') : ''}${game.visibility === 'private' ? '<i data-lucide="lock" class="h-3.5 w-3.5 shrink-0 text-slate-400"></i>' : ''}</span>
                <span class="wrap-anywhere text-[11px] font-semibold text-slate-500 dark:text-slate-400">${esc(game.status === 'lobby' ? `${minutesLabel(gameMinutes(game))} · ${actionsLabel(game.actions, game.period)}` : status)}</span>
                <span class="flex min-w-0 items-center gap-1.5">${playerDots(game)}${game.status === 'lobby' ? `<span class="wrap-anywhere text-[11px] font-bold text-slate-600 dark:text-slate-300">${esc(status)}</span>` : ''}</span>
            </span>
            ${button}
        </li>`;
    };
    const codeRow = () => `<button type="button" data-cq="code" class="flex min-h-[2.5rem] items-center justify-center gap-1.5 rounded-xl text-[13px] font-black text-brand-700 dark:text-cream"><i data-lucide="hash" class="h-4 w-4"></i> Mám kód hry</button>`;
    // Pozvánka od přítele (Moje hry, nahoře): kdo zve, mapa, délka a obsazenost, náhled mapy; Odmítnout a vpravo hlavní Přidat se (barva a znak, pak do hry)
    const inviteCardHtml = (invite, { maps = {}, avatar = null } = {}) => {
        const data = maps[invite.map];
        const seatColors = Object.fromEntries((invite.players || []).map(player => [player.seat, player.flag_color]));
        return `<li data-cq-invite="${esc(invite.id)}" class="flex flex-col gap-1.5 ${CARD} cq-card-paper p-1.5 ring-2 ring-gold-400/70 dark:ring-gold-500/50">
            <div class="flex items-center gap-2">
                ${avatarFn(avatar)(invite.invited_by || {}, 'h-10 w-10 text-xl')}
                <span class="flex min-w-0 flex-1 flex-col gap-0.5">${nameLine(invite, { after: ' tě zve do hry', cls: 'text-[14px] font-black leading-tight text-slate-800 dark:text-slate-100' })}
                    <span class="flex min-w-0 items-center gap-1 text-[12px] font-bold text-slate-600 dark:text-slate-300"><span class="wrap-anywhere">${esc(inviteFacts(invite))}</span>${invite.visibility === 'private' ? '<i data-lucide="lock" class="h-3.5 w-3.5 shrink-0 text-slate-400"></i>' : ''}</span></span>
                <span class="cq-thumb-frame flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl">${data ? thumbSvg(data, {}, seatColors, 'h-10 w-12') : ''}</span>
            </div>
            <div class="flex gap-1.5">
                <button type="button" data-cq-decline="${esc(invite.id)}" class="${LIGHT_BUTTON} shrink-0"><i data-lucide="x" class="h-4 w-4"></i> Odmítnout</button>
                <button type="button" data-cq-accept="${esc(invite.id)}" class="${GOLD_BUTTON} min-w-0 flex-1"><i data-lucide="user-plus" class="h-4 w-4"></i> Přidat se</button>
            </div>
        </li>`;
    };
    // „Evropa · Rychlá hra“, u vlastní hry „Asie · 1 den“
    const inviteLine = (invite) => `${mapTitle(invite.map)} · ${invite.preset ? PRESET_NAMES[invite.preset] || 'Rychlá hra' : minutesLabel(gameMinutes(invite))}`;
    // Okno po otevření aplikace (conquest-ui.js promptInvites): kdo zve a do jaké hry, Přijmout / Odmítnout / Později. Ukáže se jednou
    // za pozvánku i bez upozornění; vejde se na 360×640
    const invitePromptHtml = (invite, { maps = {}, avatar = null } = {}) => {
        const data = maps[invite.map];
        const seatColors = Object.fromEntries((invite.players || []).map(player => [player.seat, player.flag_color]));
        const who = invite.invited_by && invite.invited_by.display_name ? invite.invited_by.display_name : 'Kamarád';
        return `<div data-cq-invite-prompt="${esc(invite.id)}" class="flex flex-col gap-3">
            <div class="flex items-center gap-3 ${CARD} cq-card-paper p-2.5">
                <span class="relative shrink-0">${avatarFn(avatar)(invite.invited_by || {}, 'h-12 w-12 text-2xl')}${art(ART.card, 'absolute -bottom-2 -right-2 h-7 w-7')}</span>
                <p class="min-w-0 flex-1 text-[15px] font-bold leading-snug text-slate-800 dark:text-slate-100"><span class="font-black">${esc(who)}</span> tě zve do Dobývání: <span class="font-black">${esc(inviteLine(invite))}</span></p>
                ${data ? `<span class="cq-thumb-frame hidden h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl min-[380px]:flex">${thumbSvg(data, {}, seatColors)}</span>` : ''}
            </div>
            <p class="text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">S přáteli soupeříte o mapu a každé území dobudeš správnou odpovědí. ${esc(`${(invite.players || []).length}/${invite.max_players} hráčů`)}${invite.visibility === 'private' ? ', soukromá hra' : ''}.</p>
            <button type="button" data-cq-prompt="accept" class="${GOLD_BUTTON} w-full"><i data-lucide="user-plus" class="h-4 w-4"></i> Přijmout</button>
            <div class="grid grid-cols-2 gap-2">
                <button type="button" data-cq-prompt="decline" class="${LIGHT_BUTTON}"><i data-lucide="x" class="h-4 w-4"></i> Odmítnout</button>
                <button type="button" data-cq-prompt="later" class="${LIGHT_BUTTON}"><i data-lucide="clock" class="h-4 w-4"></i> Později</button>
            </div>
        </div>`;
    };
    const invitesHtml = (invites, opts) => (invites && invites.length ? `<section aria-label="Pozvánky" class="flex flex-col gap-1.5">
        <p class="flex items-center gap-1.5 px-1 ${LABEL}"><span class="h-2 w-2 rounded-full bg-gold-500"></span>Pozvánky od přátel</p>
        <ul class="flex flex-col gap-1.5">${invites.map(invite => inviteCardHtml(invite, opts)).join('')}</ul></section>` : '');
    // Moje hry: nahoře pozvánky od přátel, pod nimi moje hry (bez her a bez pozvánek rada, kde hru najít)
    // Dohrané hry: nejnovější nahoře (podle konce hry), ukáže se prvních FINISHED_PAGE a další se přidají, až hráč doscrolluje na konec
    const FINISHED_PAGE = 5;
    const orderedGames = (games, limit = FINISHED_PAGE) => {
        const ended = (game) => parseTime(game.ends_at) || 0;
        const active = games.filter(game => game.status !== 'finished');
        const finished = games.filter(game => game.status === 'finished').sort((a, b) => ended(b) - ended(a));
        return { list: [...active, ...finished.slice(0, limit)], more: Math.max(0, finished.length - limit) };
    };
    const mineHtml = ({ games, invites = [], maps = {}, now = Date.now(), error = '', avatar = null, items = null, finishedLimit = FINISHED_PAGE, rewardsLeft = null }) => {
        // Pozvánky nahoře, pod nimi pruh pomůcek (blok 30) a kolik her s odměnou dnes zbývá (schéma 109, jinak null); rada bez her jen tehdy, když nečeká ani pozvánka
        const invited = invitesHtml(invites, { maps, avatar });
        const top = invited + itemsStripHtml(items) + Odmena.leftHtml(rewardsLeft);
        if (games === null) return `${top}${note(error || 'Načítám tvoje hry', 'sova-ceka')}`;
        if (!games.length) return `${top}${invited ? '' : note('Zatím nehraješ žádnou hru. Přidej se k Rychlé hře v Lobby, nebo založ vlastní.', 'sova-dalekohled')}
            <div class="grid grid-cols-2 gap-2"><button type="button" data-cq-tab="lobby" class="${BRAND_BUTTON}"><i data-lucide="users" class="h-4 w-4"></i> Lobby</button><button type="button" data-cq-tab="create" class="${LIGHT_BUTTON}"><i data-lucide="plus" class="h-4 w-4"></i> Založit hru</button></div>${codeRow()}`;
        const { list, more } = orderedGames(games, finishedLimit);
        const loader = more ? `<li data-cq-more aria-label="Načítají se další dohrané hry" class="flex items-center justify-center gap-1.5 py-2 text-[12px] font-bold text-slate-500 dark:text-slate-400"><i data-lucide="loader" class="h-4 w-4"></i>Další dohrané hry (${more})</li>` : '';
        return `${top}<ul class="flex flex-col gap-1.5">${list.map(game => gameRowHtml(game, { maps, now, mine: true })).join('')}${loader}</ul>${codeRow()}`;
    };
    const lobbyHtml = ({ games, maps, now, error = '' }) => {
        if (games === null) return note(error || 'Načítám lobby', 'sova-ceka');
        const open = games.filter(game => !game.mine);
        return `${open.length ? `<ul class="flex flex-col gap-1.5">${open.map(game => gameRowHtml(game, { maps, now })).join('')}</ul>` : note('Teď tu žádná otevřená hra není. Založ vlastní a počkej na ostatní.', 'sova-ceka')}${codeRow()}`;
    };

    // Formulář Založit hru: mapa, délka, hráči a tahy (krokování), období a kdo se může přidat, barva a znak; nahoře živý náhled
    const segment = (name, value, options, current, extra = '') => `<div role="radiogroup" aria-label="${esc(name)}" class="flex gap-1 ${extra}">${options.map(([id, label, disabled]) => `
        <button type="button" role="radio" aria-checked="${String(id) === String(current)}" data-cq-set="${value}" data-value="${esc(id)}" ${disabled ? 'disabled' : ''} class="min-h-[2.5rem] min-w-0 flex-1 rounded-xl px-1 text-[12.5px] font-black leading-tight disabled:opacity-35 ${String(id) === String(current) ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700'}">${esc(label)}</button>`).join('')}</div>`;
    const stepper = (name, key, value, min, max) => `<div class="flex items-center justify-between gap-1 rounded-xl bg-white p-0.5 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700" role="group" aria-label="${esc(name)}">
        <button type="button" data-cq-step="${key}" data-delta="-1" ${value <= min ? 'disabled' : ''} class="flex h-9 w-10 items-center justify-center rounded-lg text-slate-700 active:scale-95 disabled:opacity-30 dark:text-slate-200" aria-label="${esc(name)}: méně"><i data-lucide="minus" class="h-4 w-4"></i></button>
        <output class="min-w-[1.75rem] text-center text-[16px] font-black text-slate-800 dark:text-slate-100" data-cq-value="${key}">${value}</output>
        <button type="button" data-cq-step="${key}" data-delta="1" ${value >= max ? 'disabled' : ''} class="flex h-9 w-10 items-center justify-center rounded-lg text-slate-700 active:scale-95 disabled:opacity-30 dark:text-slate-200" aria-label="${esc(name)}: víc"><i data-lucide="plus" class="h-4 w-4"></i></button></div>`;
    const field = (label, inner, extra = '') => `<div class="flex min-w-0 flex-col gap-0.5 ${extra}"><span class="px-1 text-[10px] font-black uppercase leading-3 tracking-widest text-slate-500 dark:text-slate-400">${esc(label)}</span>${inner}</div>`;
    // Řádek-tlačítko formuláře (popisek a hodnota); half = polovina šířky vedle Pozvat přátele (bez tužky, popisek se zkrátí, hodnota
    // hustěji a na nízkém displeji menším písmem: vzhled s výplní a sadou hradů má tři řádky a formulář se i tak vejde na 360×640 s lištou)
    const pickRow = (action, icon, label, value, half) => `<button type="button" data-cq="${action}" class="cq-pick flex min-h-[2.75rem] min-w-0 short:min-h-[2.5rem] items-center gap-2 ${CARD} ${half ? 'px-2' : 'px-2.5'} text-left">${icon}<span class="min-w-0 flex-1"><span class="block wrap-anywhere text-[10px] font-black uppercase leading-3 ${half ? 'tracking-wider' : 'tracking-widest'} text-slate-500 dark:text-slate-400">${esc(label)}</span><span class="block wrap-anywhere text-[13px] font-bold ${half ? 'leading-tight short:text-[12px]' : ''} text-slate-700 dark:text-slate-200">${esc(value)}</span></span>${half ? '' : '<i data-lucide="pencil" class="h-4 w-4 text-brand-700 dark:text-cream"></i>'}</button>`;
    const lookRow = (draft, half) => pickRow('look', pennantSvg(draft.color, draft.emblem, 'h-7 w-9'), 'Barva a znak', `${colorOf(draft.color).name} · ${emblemOf(draft.emblem).name}${patternOf(draft.pattern) ? ` · ${patternOf(draft.pattern).name}` : ''}${castleSetOf(draft.castle) ? ` · ${castleSetOf(draft.castle).name}` : ''}`, half);
    const inviteRow = (invites, avatar) => pickRow('invite-pick', invites.length ? avatarStack(invites, avatar)
        : '<span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold-100 text-gold-800 dark:bg-gold-900/40 dark:text-gold-200"><i data-lucide="user-plus" class="h-4 w-4"></i></span>',
        invites.length ? `Pozvánky (${invites.length})` : 'Pozvat přátele', invites.length ? inviteNames(invites) : 'Zatím nikoho', true);
    // Prvky formuláře Založit hru: nadpis skupiny (kapitálky), řada voleb jako segmenty a krokování počtu
    const formLabel = (text, extra = '') => `<span class="cq-form-label flex items-center justify-between gap-2 px-0.5">${esc(text)}${extra}</span>`;
    const optionRow = (name, key, options, current, cls = '') => `<div role="radiogroup" aria-label="${esc(name)}" class="grid gap-1 ${cls}">${options.map(([id, label]) => `
        <button type="button" role="radio" aria-checked="${String(id) === String(current)}" data-cq-set="${key}" data-value="${esc(id)}" class="cq-opt flex min-h-[2.125rem] min-w-0 items-center justify-center rounded-lg px-1 text-[13px] font-black">${esc(label)}</button>`).join('')}</div>`;
    const formStepper = (name, key, value, min, max, unit) => `<div class="cq-opt-box flex items-center justify-between gap-1 rounded-lg p-0.5" role="group" aria-label="${esc(name)}">
        <button type="button" data-cq-step="${key}" data-delta="-1" ${value <= min ? 'disabled' : ''} class="flex h-8 w-9 items-center justify-center rounded-md disabled:opacity-30" aria-label="Méně"><i data-lucide="minus" class="h-4 w-4"></i></button>
        <span class="min-w-0 wrap-anywhere text-center text-[13px] font-black"><output class="text-[16px]" data-cq-value="${key}">${value}</output> ${esc(unit)}</span>
        <button type="button" data-cq-step="${key}" data-delta="1" ${value >= max ? 'disabled' : ''} class="flex h-8 w-9 items-center justify-center rounded-md disabled:opacity-30" aria-label="Víc"><i data-lucide="plus" class="h-4 w-4"></i></button></div>`;
    // Robotí postavičky botů (docs/OBRAZKY.md §37, scripts/avatar-icons.py): Robosova Mudrlátko a Super Mudrlant mají svou, střední boti
    // jednoho z robotů podle id; barva plátování podle barvy vlajky (jinak profilu) bota. Robot bez vrstvy barvy 1 má vínovou jako základ.
    // Robosova Mudrlant (rmudrl) je obrázek obtížnosti Mudrlant (BOT_ART) a odměna za všechny roboty, tvář středních botů ale zůstává
    // robot ze sbírky: jinak by se roboti ve hrách neukázali a nešlo by je porážet a sbírat (rewards.js noteRobots).
    const ROBOT_POOL = ['rliska', 'rmedv', 'rkocka', 'rzelva', 'rchobo', 'rdrak', 'rkudla', 'rslon', 'rbouri', 'rstras', 'rpanen', 'rhodin', 'rzubar', 'rhlub', 'rcert',
        'rmor', 'rlout', 'rpauk', 'rklaun', 'rbrouk', 'rhrub', 'rlekar', 'rpest', 'rmask', 'rrez', 'rblaz', 'rtucn'];
    const ROBOT_NO_RED = new Set(['rdrak', 'rmudra', 'rslon', 'rlout', 'rbrouk', 'rlekar', 'rpest', 'rmask', 'rrez', 'rblaz']);
    const ROBOT_FLAG_COLORS = { cervena: 1, oranzova: 2, zluta: 3, zelena: 4, tyrkysova: 5, nebeska: 6, modra: 6, fialova: 7, ruzova: 8, hneda: 2, bila: 9, cerna: 9 };
    const ROBOT_PROFILE_COLORS = { emerald: 4, sky: 6, violet: 7, rose: 8, amber: 3, teal: 5, orange: 2, indigo: 6 };
    const botHash = (text) => [...String(text || '')].reduce((sum, letter) => (Math.imul(sum, 31) + letter.charCodeAt(0)) >>> 0, 7);
    const robotOf = (player) => {
        const key = botHash(player && (player.id || player.display_name || player.name));
        const id = player && player.bot === 'easy' ? 'rmudra' : player && player.bot === 'hard' ? 'rsuper' : ROBOT_POOL[key % ROBOT_POOL.length];
        let color = ROBOT_FLAG_COLORS[player && player.flag_color] || ROBOT_PROFILE_COLORS[player && player.color] || 1 + (key >>> 3) % 9;
        if (color === 1 && ROBOT_NO_RED.has(id)) color = 0;
        return { id, color };
    };
    const botFaceHtml = (player, cls = 'h-8 w-8') => {
        if (!player || !(player.bot || player.avatar === '🤖')) return '';
        const { id, color } = robotOf(player);
        const sources = [`icons/avatars/${id}.webp`, ...(color ? [`icons/avatars/${id}-1${color}.webp`] : [])];
        return `<span data-bot-face="${id}" aria-hidden="true" class="grid shrink-0 ${cls}">${sources.map((src, index) => `<img src="${src}" alt=""${index ? ' data-avatar-layer' : ''} draggable="false" class="pointer-events-none h-full w-full select-none object-contain [grid-area:1/1]">`).join('')}</span>`;
    };
    // Roboti poražení ve skončené hře (hráč skončil před nimi): id robotů z ROBOT_POOL (Robosovy se počítají až za všechny), každý jednou;
    // players = hráči hry s place a score (server), myPlace = místo hráče
    const defeatedRobots = (players, myPlace) => {
        const place = Number(myPlace);
        if (!Number.isFinite(place) || place < 1) return [];
        const ranked = rank((players || []).map(player => ({ ...player, score: Number.isFinite(player.score) ? player.score : 0 })));
        return [...new Set(ranked.filter(player => player.bot && player.place > place).map(player => robotOf(player).id).filter(id => ROBOT_POOL.includes(id)))];
    };
    // Štítek bota (blok 42): ikona robota a obtížnost; short = jen ikona (úzké řádky pořadí), jméno obtížnosti zůstane pro čtečku
    const botBadgeHtml = (level, { short = false, cls = '' } = {}) => {
        const item = BOT_BY_ID[level];
        if (!item) return '';
        return `<span class="cq-bot-badge cq-bot-${item.id} inline-flex shrink-0 items-center gap-0.5 rounded-full ${short ? 'p-0.5' : 'py-px pl-1 pr-1.5'} text-[10.5px] font-black leading-tight ${cls}" title="Bot: ${esc(item.name)}" data-cq-bot-badge="${item.id}">${botLevelArt(item.id, '-my-0.5 h-3.5 w-3.5')}${short ? `<span class="sr-only">Bot ${esc(item.name)}</span>` : `<span class="sr-only">Bot </span>${esc(item.name)}`}</span>`;
    };
    // Štítek správce lobby (schéma 43): kdo smí přidávat a odebírat boty, od schématu 109 i odebrat hráče, který ještě nechce hrát
    const adminBadgeHtml = () => '<span class="cq-admin-badge inline-flex shrink-0 items-center gap-0.5 rounded-full py-px pl-1 pr-1.5 text-[10.5px] font-black leading-tight" data-cq-admin title="Správce lobby: přidává a odebírá boty a může odebrat hráče, který nechce hrát"><i data-lucide="shield-check" class="h-3 w-3 shrink-0"></i>správce lobby</span>';
    // Počty botů podle obtížnosti { easy, medium, hard } (formulář Založit hru, okno Boti) a jejich obtížnosti jako seznam
    const botCounts = (value) => Object.fromEntries(BOT_LEVELS.map(level => [level.id, Math.max(0, Math.min(7, Math.floor(Number(value && value[level.id]) || 0)))]));
    const botLevelsOf = (counts) => { const now = botCounts(counts); return BOT_LEVELS.flatMap(level => Array.from({ length: now[level.id] }, () => level.id)); };
    const botsSummary = (counts) => {
        const now = botCounts(counts);
        const list = BOT_LEVELS.filter(level => now[level.id] > 0).map(level => `${now[level.id]}× ${level.name}`);
        return list.length ? list.join(', ') : 'Bez botů';
    };
    // Okno Boti (Založit hru i lobby): tři obtížnosti jako karty s popisem a krokováním počtu; max = kolik botů se ještě vejde,
    // have = obtížnosti botů, kteří už ve hře jsou (XP za hru je průměr i s nimi); friends = kolik míst drží pozvaní přátelé;
    // lobby = tlačítko Přidat boty místo Hotovo
    const botsDialogHtml = ({ counts, max, have = [], friends = 0, lobby = false, busy = false, error = '' }) => {
        const now = botCounts(counts);
        const total = BOT_LEVELS.reduce((sum, level) => sum + now[level.id], 0);
        const share = botXpShare([...have, ...botLevelsOf(now)]);
        return `<div data-cq-bots class="flex flex-col gap-2">
            <p class="text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Boti hrají jako lidé: tahy si rozloží do kola, chvíli přemýšlí, útočí a přidávají se do bitev. Obtížnosti jde míchat.</p>
            <ul class="flex flex-col gap-1.5">${BOT_LEVELS.map(level => `<li class="cq-bot-card flex items-center gap-2 rounded-2xl p-1.5 pl-2" data-cq-bot-level="${level.id}">
                <span class="cq-bot-face cq-bot-${level.id} flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">${botLevelArt(level.id, 'h-9 w-9')}</span>
                <span class="min-w-0 flex-1"><span class="flex items-center gap-1.5"><span class="wrap-anywhere text-[14px] font-black text-slate-800 dark:text-slate-100">${esc(level.name)}</span><span class="shrink-0 text-[11px] font-black text-slate-500 dark:text-slate-400">XP ${level.xp} %</span></span>
                    <span class="block text-[11.5px] font-semibold leading-tight text-slate-600 dark:text-slate-300">${esc(level.text)}</span></span>
                <span class="cq-bot-stepper flex shrink-0 flex-col items-center rounded-xl" role="group" aria-label="${esc(level.name)}: počet">
                    <button type="button" data-cq-bot-step="${level.id}" data-delta="1" ${total >= max ? 'disabled' : ''} class="flex h-7 w-9 items-center justify-center rounded-t-xl disabled:opacity-30" aria-label="${esc(level.name)}: víc"><i data-lucide="plus" class="h-4 w-4"></i></button>
                    <output class="text-[15px] font-black leading-none" data-cq-bot-count="${level.id}">${now[level.id]}</output>
                    <button type="button" data-cq-bot-step="${level.id}" data-delta="-1" ${now[level.id] <= 0 ? 'disabled' : ''} class="flex h-7 w-9 items-center justify-center rounded-b-xl disabled:opacity-30" aria-label="${esc(level.name)}: méně"><i data-lucide="minus" class="h-4 w-4"></i></button></span></li>`).join('')}</ul>
            <p class="flex items-center justify-between gap-2 px-0.5 text-[12px] font-bold text-slate-600 dark:text-slate-300"><span data-cq-bots-room>${max > 0 ? `Místa pro boty: ${total}/${max}${friends ? `, pozvaní: ${friends}` : ''}` : friends ? 'Volná místa čekají na pozvané přátele.' : 'Pro boty už tu není místo.'}</span><span class="cq-xp-share shrink-0 rounded-full px-2 py-0.5 font-black" data-cq-bots-xp>XP za hru: ${share} %</span></p>
            <button type="button" data-cq-bots-done ${busy || (lobby && !total) ? 'disabled' : ''} class="${GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="${lobby ? 'user-plus' : 'check'}" class="h-5 w-5"></i> ${lobby ? (busy ? 'Přidávám' : total > 1 ? `Přidat boty (${total})` : 'Přidat bota') : 'Hotovo'}</button>
            ${error ? `<p class="text-[13px] font-semibold text-rose-700 dark:text-rose-400" role="status">${esc(error)}</p>` : ''}
        </div>`;
    };
    // Založit hru ve stylu map Dobývání: pergamenová karta se shrnutím nahoře a nastavení v plastických skupinách: Mapa a tempo
    // (mapy jako segmenty, předvolby tempa jako dlaždice, nebo Vlastní: délka kola a hry), Hráči (místa, tahy za kolo, boti s obtížností
    // a XP za hru, kdo se přidá) a pod nimi barva a znak a pozvánky; Založit hru dole přes celou šířku (lepí se ke spodku, kdyby se
    // formulář nevešel). Vejde se na 360×640 bez posouvání. draft = { map, period, minutes, players, actions, visibility, color, emblem,
    // custom, bots: { easy, medium, hard } }; invites = vybraní přátelé (pozvou se hned po založení), invitable = databáze pozvánky
    // zná (blok 24); avatar = obrázek hráče z app.js
    const createHtml = ({ draft, maps = {}, busy = false, error = '', invites = [], invitable = false, avatar = null, rewardsLeft = null }) => {
        const map = MAP_BY_ID[draft.map] || MAPS[0];
        const data = maps[map.id];
        const maxPlayers = data ? data.maxPlayers : MAX_PLAYERS;
        const players = Math.min(draft.players, maxPlayers);
        const period = PERIODS.includes(draft.period) ? draft.period : 'day';
        const minutes = LENGTHS[period].includes(Number(draft.minutes)) ? Number(draft.minutes) : defaultMinutes(period);
        const tempo = draft.custom ? null : tempoOf(period, minutes);
        const custom = !tempo;
        const rounds = Math.floor(minutes / PERIOD_MINUTES[period]);
        const bots = botCounts(draft.bots);
        const botTotal = botLevelsOf(bots).length;
        const share = botXpShare(botLevelsOf(bots));
        // Kdy hra odměnu nedá (hra ve dvou, vyčerpané odměny dne)
        const note = Odmena.note({ max: players, minutes, left: rewardsLeft });
        const xpText = note && note.tone === 'warn' ? 'Bez odměny' : `XP za hru: ${share} %`;
        const strongest = bots.hard ? 'hard' : bots.medium ? 'medium' : bots.easy ? 'easy' : 'none';
        const summary = `<div class="flex items-center gap-2.5 px-0.5">
                <span class="cq-thumb-frame flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl short:h-9 short:w-12">${data ? thumbSvg(data, {}, {}, 'h-11 w-14 short:h-9 short:w-12') : ''}</span>
                <span class="min-w-0 flex-1">
                    <span class="flex min-w-0 items-center gap-1.5"><span class="cq-ledger-title wrap-anywhere text-[16px] leading-tight">${esc(map.title)}</span><span class="cq-tempo-badge inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-px text-[11px] font-black"><i data-lucide="${tempo ? tempo.icon : 'settings-2'}" class="h-3 w-3"></i>${esc(tempo ? tempo.name : 'Vlastní')}</span></span>
                    <span class="block wrap-anywhere text-[12px] font-bold text-amber-950/80 dark:text-gold-100/85" data-cq-summary>Hra ${esc(minutesLabel(minutes))} · ${esc(plural(rounds, 'kolo', 'kola', 'kol'))} po ${esc(roundLabel(period))}</span>
                    <span class="block wrap-anywhere text-[12px] font-semibold text-amber-950/65 short:hidden dark:text-gold-100/65">${esc(movesWord(draft.actions))} za kolo · až ${players} hráčů${botTotal ? ` · ${esc(plural(botTotal, 'bot', 'boti', 'botů'))}` : ''}</span>
                </span></div>`;
        // Tempo: Vlastní (řádky Kolo a Hra), nebo dlaždice předvoleb s ikonou, názvem a délkou hry; na nízkém displeji je ikona
        // v řádku s délkou (dlaždice o řádek nižší, ať se formulář vejde na 360×640 i s delším vzhledem a pozvanými)
        const tempos = custom
            ? `<div class="flex items-center gap-1"><span class="cq-form-label w-9 shrink-0" aria-hidden="true">Kolo</span>${optionRow('Délka kola', 'period', PERIODS.map(id => [id, roundLabel(id)]), period, 'min-w-0 flex-1 grid-cols-4')}</div>
               <div class="flex items-center gap-1"><span class="cq-form-label w-9 shrink-0" aria-hidden="true">Hra</span>${optionRow('Délka hry', 'minutes', LENGTHS[period].map(value => [value, minutesLabel(value)]), minutes, `min-w-0 flex-1 ${LENGTHS[period].length === 3 ? 'grid-cols-3' : 'grid-cols-4'}`)}</div>`
            : `<div role="radiogroup" aria-label="Tempo" class="grid grid-cols-4 gap-1">${TEMPOS.map(item => `<button type="button" role="radio" aria-checked="${item.id === tempo.id}" data-cq-tempo="${item.id}" class="cq-opt cq-tempo flex min-w-0 flex-col items-center justify-center rounded-lg px-0.5 py-0.5">
                <i data-lucide="${item.icon}" class="h-4 w-4 short:hidden"></i><span class="max-w-full wrap-anywhere text-[12.5px] font-black leading-tight">${esc(item.name)}</span><span class="flex max-w-full items-center justify-center gap-0.5 text-[11px] font-bold leading-tight"><i data-lucide="${item.icon}" class="hidden h-3 w-3 shrink-0 short:block"></i><span class="min-w-0 wrap-anywhere opacity-80">${esc(minutesLabel(item.minutes))}</span></span></button>`).join('')}</div>`;
        const toggle = `<button type="button" data-cq="tempo-custom" class="cq-form-link flex items-center gap-0.5 normal-case tracking-normal short:-my-0.5">${custom ? '<i data-lucide="chevron-left" class="h-3.5 w-3.5"></i>Předvolby' : 'Vlastní<i data-lucide="chevron-right" class="h-3.5 w-3.5"></i>'}</button>`;
        const botRow = `<button type="button" data-cq="bots-pick" class="cq-opt flex min-h-[2.5rem] min-w-0 short:min-h-[2.25rem] items-center gap-1.5 rounded-lg px-1.5 text-left" aria-label="Boti: ${esc(botsSummary(bots))}, ${esc(xpText.replace(':', ''))}">
                <span class="cq-bot-face cq-bot-${strongest} flex h-7 w-7 shrink-0 items-center justify-center rounded-lg">${botLevelArt(strongest, 'h-6 w-6')}</span>
                <span class="min-w-0 flex-1 leading-tight"><span class="block wrap-anywhere text-[12.5px] font-black">${botTotal ? esc(plural(botTotal, 'bot', 'boti', 'botů')) : 'Bez botů'}</span><span class="block wrap-anywhere text-[10.5px] font-bold opacity-80" data-cq-xp-share>${esc(xpText)}</span></span>
                <i data-lucide="plus" class="h-4 w-4 shrink-0 opacity-70"></i></button>`;
        const visibility = `<div role="radiogroup" aria-label="Kdo se přidá" class="grid grid-cols-2 gap-1">${[['public', 'Kdokoli', 'Kdokoli z Lobby', 'globe'], ['private', 'S kódem', 'Jen s kódem', 'lock']].map(([id, label, full, icon]) => `
                <button type="button" role="radio" aria-checked="${draft.visibility === id}" aria-label="${full}" data-cq-set="visibility" data-value="${id}" class="cq-opt flex min-h-[2.5rem] min-w-0 short:min-h-[2.25rem] flex-col items-center justify-center rounded-lg px-0.5 text-[12px] font-black leading-tight"><i data-lucide="${icon}" class="h-3.5 w-3.5"></i><span class="max-w-full wrap-anywhere">${label}</span></button>`).join('')}</div>`;
        return `<form data-cq-form class="cq-form flex flex-col gap-1.5 rounded-2xl p-2 short:gap-1 short:p-1.5" autocomplete="off">
            ${summary}
            <section class="cq-group flex flex-col gap-[5px] rounded-xl p-1.5 short:gap-1 short:p-1" aria-label="Mapa a tempo">
                <span class="short:hidden">${formLabel('Mapa')}</span>${optionRow('Mapa', 'map', MAPS.map(item => [item.id, item.title]), map.id, 'grid-cols-5')}
                ${formLabel(custom ? 'Vlastní tempo' : 'Tempo', toggle)}${tempos}
            </section>
            <section class="cq-group grid grid-cols-2 gap-x-1.5 gap-y-[5px] rounded-xl p-1.5 short:gap-y-1 short:p-1" aria-label="Hráči a boti">
                <div class="flex min-w-0 flex-col gap-[5px] short:gap-1">${formLabel('Nejvýš hráčů')}${formStepper('Nejvýš hráčů', 'players', players, MIN_PLAYERS, maxPlayers, plural(players, 'hráč', 'hráči', 'hráčů').replace(/^\d+ /, ''))}</div>
                <div class="flex min-w-0 flex-col gap-[5px] short:gap-1">${formLabel('Tahů za kolo')}${formStepper('Tahů za kolo', 'actions', draft.actions, 1, MAX_ACTIONS, plural(draft.actions, 'tah', 'tahy', 'tahů').replace(/^\d+ /, ''))}</div>
                <div class="flex min-w-0 flex-col gap-[5px] short:gap-1">${formLabel('Boti')}${botRow}</div>
                <div class="flex min-w-0 flex-col gap-[5px] short:gap-1">${formLabel('Kdo se přidá')}${visibility}</div>
                ${Odmena.noteHtml(note, 'col-span-2')}
            </section>
            <div class="grid ${invitable ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5">${lookRow(draft, invitable)}${invitable ? inviteRow(invites, avatar) : ''}</div>
            <button type="submit" ${busy ? 'disabled' : ''} class="${GOLD_BUTTON} cq-create-go sticky bottom-1 z-10 w-full py-2.5 text-[15px] short:py-2"><i data-lucide="flag" class="h-5 w-5"></i> ${busy ? 'Zakládám' : 'Založit hru'}</button>
            ${error ? `<p class="text-[13px] font-semibold text-rose-700 dark:text-rose-400" role="status">${esc(error)}</p>` : ''}
        </form>`;
    };

    // Vosková pečeť v barvě hráče s vytlačeným znakem (výběr barvy v okně Barva a znak): nepravidelný okraj s kapkami vosku, stín,
    // vtlačený kruh a znak tmavší barvou s jemným světlým okrajem (vypadá vytlačeně). Do dodání obrázku pečeti (č. 265) jen SVG.
    const SEAL_EDGE = (() => {
        const points = [];
        for (let i = 0; i < 48; i++) {
            const angle = i / 48 * Math.PI * 2;
            const r = 20 + 1.3 * Math.sin(angle * 9) + 0.7 * Math.sin(angle * 5 + 1.3) + (i % 11 === 3 ? 1.6 : 0);
            points.push(`${(24 + r * Math.cos(angle)).toFixed(2)} ${(24 + r * Math.sin(angle)).toFixed(2)}`);
        }
        return `M${points.join('L')}Z`;
    })();
    const sealDrawn = (colorId, emblemId, cls = 'h-14 w-14') => {
        const hex = colorOf(colorId).hex;
        const dark = mix(hex, '#000000', 0.38), deep = mix(hex, '#000000', 0.55), light = mix(hex, '#ffffff', 0.38);
        const emblem = emblemOf(emblemId);
        return `<svg viewBox="0 0 48 50" class="${cls}" aria-hidden="true" focusable="false">`
            + `<path d="${SEAL_EDGE}" fill="${deep}" transform="translate(0 2)" opacity="0.55"/>`
            + `<path d="${SEAL_EDGE}" fill="${hex}" stroke="${dark}" stroke-width="1.2" stroke-linejoin="round"/>`
            + `<circle cx="24" cy="24" r="14.2" fill="${mix(hex, '#000000', 0.12)}" stroke="${dark}" stroke-width="1.4"/>`
            + `<circle cx="24" cy="24" r="12.4" fill="none" stroke="${light}" stroke-width="0.7" stroke-opacity="0.55"/>`
            + `<path d="M10.5 17.5A15.5 15.5 0 0 1 20 9.2" fill="none" stroke="#ffffff" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round"/>`
            + `<g transform="translate(14.6 15.2) scale(0.78)">${emblem.draw(light)}</g><g transform="translate(14.6 14.6) scale(0.78)">${emblem.draw(deep)}</g></svg>`;
    };
    // Pečeť z obrázku (č. 265): šedý vosk se přebarví násobením barvou hráče (feColorMatrix, světlejší o pětinu, aby šedý vosk nebyl
    // tmavší než barva) a do vtlačeného kruhu (poloměr asi 0,23 strany) se vytiskne znak. Bez obrázku SVG kresba výš.
    const sealSvg = (colorId, emblemId, cls = 'h-14 w-14') => {
        if (!ART.seal) return sealDrawn(colorId, emblemId, cls);
        const color = colorOf(colorId);
        const hex = color.hex;
        const [r, g, b] = hexRgb(hex).map(value => Math.min(1.4, value / 255 * 1.22).toFixed(3));
        const emblem = emblemOf(emblemId);
        const deep = mix(hex, '#000000', 0.55), light = mix(hex, '#ffffff', 0.45);
        return `<svg viewBox="0 0 48 48" class="${cls}" aria-hidden="true" focusable="false"><defs><filter id="cqt-${color.id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${r} 0 0 0 0 0 ${g} 0 0 0 0 0 ${b} 0 0 0 0 0 1 0"/></filter></defs>`
            + `<image href="${artUrl(ART.seal)}" x="0" y="0" width="48" height="48" filter="url(#cqt-${color.id})"/>`
            + `<g transform="translate(15.6 16.2) scale(0.7)">${emblem.draw(light)}</g><g transform="translate(15.6 15.6) scale(0.7)">${emblem.draw(deep)}</g></svg>`;
    };
    // Výplně území a vzácné znaky (blok 38) a sady hradů (blok 40): looks = { patterns, emblems, castles (odemčené id; castles null = databáze
    // bez bloku 40), new, stats } ze serveru, null = databáze bez bloku 38 (nabídka jen barev a základních znaků). Zamčené věci jsou v nabídce
    // zašedlé se zámkem; klepnutí na ně ukáže jen „Jak získat“ s postupem (info = { kind, id } posledního klepnutí na zamčenou věc).
    const LOOK_KINDS = { pattern: ['patterns', PATTERN_BY_ID], emblem: ['emblems', RARE_EMBLEM_BY_ID], castle: ['castles', CASTLE_SET_BY_ID] };
    const lookItem = (kind, id) => (LOOK_KINDS[kind] && LOOK_KINDS[kind][1][id]) || null;
    const lookOwned = (looks, kind, id) => Boolean(looks && LOOK_KINDS[kind] && Array.isArray(looks[LOOK_KINDS[kind][0]]) && looks[LOOK_KINDS[kind][0]].includes(id));
    const emblemAllowed = (looks, id) => Boolean(EMBLEM_BY_ID[id]) || lookOwned(looks, 'emblem', id);
    const patternAllowed = (looks, id) => !id || lookOwned(looks, 'pattern', id);
    // Sady hradů zná databáze od bloku 40 (looks.castles je seznam); null = základní hrad
    const castlesOn = (looks) => Boolean(looks && Array.isArray(looks.castles));
    const castleAllowed = (looks, id) => !id || lookOwned(looks, 'castle', id);
    // Postup k odemčení: { have (nejvýš need), need }; u věcí na jedno splnění (need 1) bez čísel
    const lookProgress = (looks, item) => ({ have: Math.min(item.need, Math.max(0, Math.floor(Number(looks && looks.stats ? looks.stats[item.stat] : 0) || 0))), need: item.need });
    const lookHowText = (looks, item) => {
        const { have, need } = lookProgress(looks, item);
        return `${item.how}${need > 1 ? ` (${have}/${need})` : ''}`;
    };
    // Nově odemčené (looks.new) jako oznámení: { kind, id, title, name, text } (neznámé položky vypadnou); vzor = výplň území, castle = sada hradů
    const lookNews = (looks) => (looks && Array.isArray(looks.new) ? looks.new : []).map(entry => {
        const item = entry && lookItem(entry.kind, entry.item);
        if (!item) return null;
        if (entry.kind === 'castle') {
            return { kind: 'castle', id: item.id, at: entry.at || null, name: item.name, title: 'Nový hrad do Dobývání',
                text: `${item.name}. Najdeš ho v okně Barva a znak na záložce Hrad.` };
        }
        const pattern = entry.kind === 'pattern';
        return { kind: entry.kind, id: item.id, at: entry.at || null, name: item.name, title: pattern ? 'Nová výplň území' : 'Nový vzácný znak',
            text: `${item.name}. Najdeš ${pattern ? 'ji' : 'ho'} v okně Barva a znak.` };
    }).filter(Boolean);
    // Obrázek oznámení: výplň na vzorku území v barvě hráče, vzácný znak v pečeti, sada hradů jako hrad s palisádou v barvě hráče
    const lookNewsArt = (news, color, emblem, cls = 'h-16 w-20') => (news.kind === 'pattern' ? fillSwatchSvg(color, news.id, cls)
        : news.kind === 'castle' ? castlePreviewSvg(color, news.id, cls) : sealSvg(color, news.id, 'h-16 w-16'));
    const lockMark = '<i data-lucide="lock" class="cq-seal-lock absolute bottom-0.5 right-0.5 h-3 w-3"></i>';
    // Okno Barva a znak ve stylu map Dobývání: pergamen, náhled praporce (a výplně území, na ní hrad ze sady), přepínač Barva / Znak / Výplň
    // / Hrad jako kožené záložky. Barvy jako voskové pečeti 4 × 3 (obsazené jiným hráčem zašedlé a nejdou), znaky jako razítka na pergamenu
    // 6 × 4 a pod nimi vzácné znaky 6 × 2, výplně území jako vzorky 5 × 3 (první Jen barva), sady hradů jako dlaždice 2 × 2 (první Základní;
    // zamčené s postupem „3/10“; záložka Hrad jen s databází, která sady zná, blok 40)
    // takenPatterns = barevné výplně, které ve hře už má jiný hráč (jen jednou ve hře, blok 38): zašedlé a nejdou
    const lookHtml = ({ color, emblem, pattern = null, castle = null, taken = [], takenPatterns = [], tab = 'color', error = '', looks = null, info = null }) => {
        const tabs = [['color', 'Barva', 'palette'], ['emblem', 'Znak', 'shield'], ...(looks ? [['pattern', 'Výplň', 'brush']] : []), ...(castlesOn(looks) ? [['castle', 'Hrad', 'castle']] : [])];
        const current = looks && tab === 'pattern' ? 'pattern' : castlesOn(looks) && tab === 'castle' ? 'castle' : tab === 'emblem' ? 'emblem' : 'color';
        const vzor = patternOf(pattern);
        const sada = castlesOn(looks) ? castleSetOf(castle) : null;
        const infoItem = info && lookItem(info.kind, info.id);
        const infoLine = (text, locked) => `<p data-cq-look-info class="flex min-h-[2.1rem] items-center gap-1.5 text-[12px] font-semibold leading-snug text-amber-900/85 dark:text-gold-200/85" role="status">${locked ? '<i data-lucide="lock" class="h-3.5 w-3.5 shrink-0"></i>' : '<i data-lucide="sparkles" class="h-3.5 w-3.5 shrink-0"></i>'}<span class="min-w-0">${text}</span></p>`;
        const lockedInfo = (kind) => (infoItem && info.kind === kind ? infoLine(`<b>${esc(infoItem.name)}</b> · ${esc(lookHowText(looks, infoItem))}`, true) : '');
        let body;
        if (current === 'color') {
            body = `<div role="radiogroup" aria-label="Barva" class="grid grid-cols-4 gap-1">${COLORS.map(item => {
                const off = taken.includes(item.id) && item.id !== color;
                return `<button type="button" role="radio" aria-checked="${item.id === color}" aria-label="${esc(item.name)}${off ? ' (má jiný hráč)' : ''}" data-cq-color="${item.id}" ${off ? 'disabled' : ''} class="cq-seal-pick relative flex h-[4.25rem] items-center justify-center rounded-xl">${sealSvg(item.id, emblem, 'h-14 w-14')}${off ? '<i data-lucide="lock" class="cq-seal-lock absolute bottom-1 right-2 h-4 w-4"></i>' : ''}</button>`;
            }).join('')}</div>`;
        } else if (current === 'emblem') {
            const stamp = (item, locked) => `<button type="button" role="radio" aria-checked="${item.id === emblem}" aria-label="${esc(item.name)}${locked ? ' (zamčený)' : ''}" title="${esc(item.name)}" data-cq-emblem="${item.id}"${locked ? ' data-cq-locked="emblem"' : ''} class="cq-stamp${locked ? ' cq-look-locked' : ''} relative flex ${looks ? 'h-8' : 'h-11'} items-center justify-center rounded-lg">${item.id === emblem ? sealSvg(color, item.id, looks ? 'h-[1.875rem] w-[1.875rem]' : 'h-10 w-10') : emblemSvg(item.id, 'currentColor', 'h-6 w-6 text-[#5a3416] dark:text-[#e2cfa4]')}${locked ? lockMark : ''}</button>`;
            body = `<div role="radiogroup" aria-label="Znak" class="flex flex-col gap-1"><div class="grid grid-cols-6 gap-1">${EMBLEMS.map(item => stamp(item, false)).join('')}</div>`
                + (looks ? `<p class="cq-ledger-title mt-0.5 text-[12px]">Vzácné znaky</p><div class="grid grid-cols-6 gap-1" data-cq-rare>${RARE_EMBLEMS.map(item => stamp(item, !lookOwned(looks, 'emblem', item.id))).join('')}</div>` : '')
                + '</div>'
                + (looks ? (lockedInfo('emblem') || (RARE_EMBLEM_BY_ID[emblem] ? infoLine(`Vzácný znak <b>${esc(emblemOf(emblem).name)}</b>`, false) : infoLine('Vzácné znaky získáš za výhry a úspěchy v Dobývání.', false))) : '');
        } else if (current === 'castle') {
            const tile = (item, locked) => {
                const id = item ? item.id : '';
                const name = item ? item.name : 'Základní';
                const { have, need } = item ? lookProgress(looks, item) : { have: 0, need: 0 };
                return `<button type="button" role="radio" aria-checked="${(id || null) === (sada ? sada.id : null)}" aria-label="${esc(name)}${locked ? ` (zamčený, ${have} z ${need})` : ''}" title="${esc(name)}" data-cq-castle="${id}"${locked ? ' data-cq-locked="castle"' : ''} class="cq-stamp${locked ? ' cq-look-locked' : ''} relative flex min-h-[4.6rem] min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1">`
                    + `${castlePreviewSvg(color, id || null, 'h-8 w-[3.2rem]')}<span class="max-w-full text-center text-[10.5px] font-black leading-[1.15] tracking-tight text-amber-950 dark:text-gold-100">${esc(name)}</span>`
                    + (locked ? `<span class="flex items-center gap-0.5 text-[10.5px] font-black leading-none text-amber-900/80 dark:text-gold-200/80"><i data-lucide="lock" class="h-3 w-3"></i>${have}/${need}</span>` : '')
                    + '</button>';
            };
            // Základní a 6 sad (blok 41) ve čtyřech sloupcích (dva řádky), ať se okno vejde i na 360×640
            body = `<div role="radiogroup" aria-label="Hrad" class="grid grid-cols-4 gap-1" data-cq-castles>${tile(null, false)}${CASTLE_SETS.map(item => tile(item, !lookOwned(looks, 'castle', item.id))).join('')}</div>`
                + (lockedInfo('castle') || infoLine(sada ? `Sada <b>${esc(sada.name)}</b>: domovský hrad i opevnění tvých území` : 'Sady hradů získáš v Dobývání a v Sezóně Mudrlanta.', false));
        } else {
            const swatch = (id, name, locked) => {
                const off = !locked && Boolean(id) && takenPatterns.includes(id) && id !== (vzor ? vzor.id : null);
                return `<button type="button" role="radio" aria-checked="${(id || null) === (vzor ? vzor.id : null)}" aria-label="${esc(name)}${locked ? ' (zamčená)' : off ? ' (má jiný hráč)' : ''}" title="${esc(name)}${off ? ' – už má jiný hráč' : ''}" data-cq-pattern="${id}"${locked ? ' data-cq-locked="pattern"' : ''}${off ? ' disabled data-cq-taken="pattern"' : ''} class="cq-stamp${locked || off ? ' cq-look-locked' : ''} relative flex h-12 items-center justify-center rounded-lg">${fillSwatchSvg(color, id || null, 'h-9 w-12')}${locked || off ? lockMark : ''}</button>`;
            };
            body = `<div role="radiogroup" aria-label="Výplň území" class="grid grid-cols-5 gap-1" data-cq-patterns>${swatch('', 'Jen barva', false)}${PATTERNS.map(item => swatch(item.id, item.name, !lookOwned(looks, 'pattern', item.id))).join('')}</div>`
                + (lockedInfo('pattern') || infoLine(vzor ? `Výplň území <b>${esc(vzor.name)}</b>` : takenPatterns.some(id => PATTERN_BY_ID[id]) ? `${esc(takenPatterns.map(id => PATTERN_BY_ID[id]).filter(Boolean).map(item => item.name).join(', '))} už má jiný hráč.` : 'Výplně území získáš v Dobývání i v ostatních módech.', false));
        }
        return `
        <div class="cq-look cq-card-paper flex flex-col gap-2 rounded-2xl p-2.5" data-cq-look>
            <div class="flex items-center justify-center gap-3">${sada ? territoryCastleSvg(color, vzor ? vzor.id : null, sada.id, 'h-12 w-16') : vzor ? fillSwatchSvg(color, vzor.id, 'h-12 w-16') : ''}${pennantSvg(color, emblem, 'h-12 w-16')}<span class="flex min-w-0 flex-col"><span class="cq-ledger-title text-[16px] leading-tight">${esc(colorOf(color).name)} · ${esc(emblemOf(emblem).name)}${vzor ? ` · ${esc(vzor.name)}` : ''}</span><span class="text-[11.5px] font-semibold leading-snug text-amber-900/75 dark:text-gold-200/80">${sada || vzor ? 'Takhle tě uvidí ostatní' : 'Takhle tě uvidí ostatní na mapě'}</span></span></div>
            <div role="tablist" class="cq-look-tabs flex gap-1 rounded-xl p-1">${tabs.map(([id, label, icon]) => `<button type="button" role="tab" aria-selected="${current === id}" data-cq-look-tab="${id}" class="cq-look-tab flex min-h-[2.5rem] flex-1 items-center justify-center gap-1.5 rounded-lg text-[13px] font-black"><i data-lucide="${icon}" class="h-4 w-4"></i>${label}</button>`).join('')}</div>
            ${body}
            <button type="button" data-cq="look-done" class="${GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="check" class="h-5 w-5"></i> Hotovo</button>
            ${error ? `<p class="text-[13px] font-semibold text-rose-700 dark:text-rose-400" role="status">${esc(error)}</p>` : ''}
        </div>`;
    };

    // Okno Pozvat přátele ve stylu map Dobývání (pergamen jako okno Barva a znak): seznam přátel s obrázkem a jménem, víc jich jde vybrat
    // (seznam se posouvá uvnitř okna), kdo už hraje nebo pozvánku má, je zašedlý; dole Pozvat (N). friends = přijatí přátelé
    // (null = nenačetli se), loading = načítají se; limit = kolik jich ještě jde pozvat (volná místa bez čekajících pozvánek);
    // create = výběr do formuláře Založit hru (pozvánky odejdou po založení, tlačítko jde i bez výběru: Hotovo)
    const friendsPickerHtml = ({ friends = null, loading = false, selected = [], joined = [], invited = [], limit = 0, avatar = null, busy = false, error = '', create = false }) => {
        const draw = avatarFn(avatar);
        const chosen = new Set(selected);
        const count = chosen.size;
        const any = Boolean(friends && friends.length);
        let list;
        if (loading) list = '<p class="px-1 py-5 text-center text-[13px] font-semibold text-amber-900/75 dark:text-gold-200/80">Načítám přátele</p>';
        else if (!friends) list = `<div class="flex items-center gap-3 px-1">${art('sova-ceka', 'h-12 w-12')}<p class="min-w-0 text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Přátele se nepodařilo načíst. Zkontroluj připojení a zkus to znovu.</p></div>`;
        else if (!any) list = `<div data-cq-no-friends class="flex items-center gap-3 px-1">${art('sova-dalekohled', 'h-12 w-12')}<p class="min-w-0 text-[13px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Zatím nemáš přátele. Najdeš je na záložce Soupeři: u Přátel klepni na plus.</p></div>`;
        else list = `<ul data-cq-friend-list role="group" aria-label="Přátelé" class="-mx-1 flex max-h-[min(19rem,46dvh)] flex-col gap-1 overflow-y-auto px-1 py-0.5">${friends.map(friend => {
            const status = joined.includes(friend.id) ? 'Už hraje' : invited.includes(friend.id) ? 'Pozváno' : '';
            const on = chosen.has(friend.id) && !status;
            const off = Boolean(status) || (!on && count >= limit);
            return `<li><button type="button" role="checkbox" aria-checked="${on}" data-cq-friend="${esc(friend.id)}" ${off ? 'disabled' : ''} class="cq-friend flex min-h-[2.75rem] w-full items-center gap-2 rounded-xl px-1.5 py-1 text-left disabled:opacity-50">
                ${draw(friend, 'h-9 w-9 text-lg')}<span class="min-w-0 flex-1 wrap-anywhere text-[14px] font-bold text-slate-800 dark:text-slate-100">${esc(friend.display_name || 'Hráč')}</span>
                ${status ? `<span class="shrink-0 text-[11.5px] font-black text-amber-900/75 dark:text-gold-200/75">${status}</span>` : `<span class="cq-check flex h-6 w-6 shrink-0 items-center justify-center rounded-md">${on ? '<i data-lucide="check" class="h-4 w-4"></i>' : ''}</span>`}</button></li>`;
        }).join('')}</ul>`;
        const hint = !any || loading ? '' : limit <= 0 ? 'Volná místa ve hře už čekají na pozvané přátele.'
            : `Volná místa: ${limit}. ${count ? `Vybráno: ${count}.` : create ? 'Pozvánky odejdou, hned jak hru založíš.' : 'Vyber, koho pozveš.'}`;
        const label = count ? `Pozvat (${count})` : create ? 'Hotovo' : 'Pozvat';
        return `<div class="cq-look cq-card-paper flex flex-col gap-2 rounded-2xl p-2.5" data-cq-invite-picker>
            ${hint ? `<p data-cq-invite-hint class="px-1 text-[12px] font-bold leading-snug text-amber-900/85 dark:text-gold-200/85">${esc(hint)}</p>` : ''}
            ${list}
            ${any && !loading ? `<button type="button" data-cq="invite-done" ${busy || (!create && !count) ? 'disabled' : ''} class="${GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="${count ? 'send' : 'check'}" class="h-5 w-5"></i> ${busy ? 'Posílám pozvánky' : label}</button>` : ''}
            ${error ? `<p class="text-[13px] font-semibold text-rose-700 dark:text-rose-400" role="status">${esc(error)}</p>` : ''}
        </div>`;
    };

    // Detail otevřené hry (lobby): hráči, Chci hrát, Odejít, kód a pozvánka
    // Lišta vývojáře (vývojářský režim, účet v dev_admins; blok 22 ve schema.sql): v lobby boti do hry, ve hře jejich tahy hned a další období
    const DEV_CHIP = 'rounded-lg bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-900 active:scale-95 disabled:opacity-50 dark:bg-amber-900/50 dark:text-amber-100';
    const devBarHtml = ({ kind, free = 0 }) => {
        const buttons = kind === 'lobby'
            ? [['dev-bot', '+1 bot', free >= 1], ['dev-bots-full', `Doplnit boty (${free})`, free >= 2]]
            : [['dev-play', 'Boti odehrají tahy', true], ['dev-period', 'Další období', true]];
        const shown = buttons.filter(([, , show]) => show);
        if (!shown.length) return '';
        return `<div data-cq-dev class="flex shrink-0 flex-wrap items-center gap-1 rounded-xl border-2 border-dashed border-amber-400/70 px-2 py-1">
            <span class="mr-0.5 text-[10px] font-black uppercase tracking-widest text-amber-700 dark:text-amber-400">Vývojář</span>
            ${shown.map(([action, label]) => `<button type="button" data-cq="${action}" class="${DEV_CHIP}">${esc(label)}</button>`).join('')}
        </div>`;
    };
    // Pozvaní přátelé, kteří se ještě nepřidali (game.invited, jen hráčům hry): zašedlé řádky s čárkovaným okrajem „Pozváno“.
    // invitable = databáze pozvánky zná (blok 24): hráč má Pozvat přátele (jen když jsou volná místa), sdílení odkazu je vedle něj.
    // Hráč i bot: obrázek profilu a v rohu vlaječka. Boti (blok 42): u bota štítek s obtížností, správce lobby ho může odebrat (křížek); správce s volným místem má řádek Přidat bota
    // s podílem XP za hru (botsOn = databáze boty pro všechny zná). Boti chtějí hrát hned. Správce lobby (schéma 43, game.admin a player.admin):
    // zakladatel, v Rychlé hře kdo je v lobby nejdéle; jeho řádek má štítek „správce lobby“. Starší databáze bez admin: jen zakladatel vlastní hry.
    // Od schématu 109 může správce odebrat i hráče, který ještě nechce hrát (player.can_kick), a řádek pod hráči řekne, kdy hra odměnu nedá
    // (Odmena.note: hra ve dvou, vyčerpané odměny dne; rewardsLeft = kolik jich dnes zbývá).
    const lobbyDetailHtml = ({ game, maps = {}, busy = false, error = '', dev = false, invitable = false, avatar = null, botsOn = false, rewardsLeft = null }) => {
        const data = maps[game.map];
        const me = (game.players || []).find(player => player.me);
        const draw = avatarFn(avatar);
        const owner = Boolean(me && botsOn && (game.admin !== undefined ? game.admin : game.creator && !game.preset));
        const rows = (game.players || []).map(player => `<li class="flex items-center gap-2 rounded-2xl bg-white p-1.5 pr-2.5 shadow-sm short:py-1 dark:bg-slate-800 ${player.me ? 'ring-2 ring-brand-600 dark:ring-brand-400' : ''}" ${player.bot ? `data-cq-bot-row="${esc(player.id)}"` : ''}>
                ${player.bot ? `<span class="relative h-8 w-9 shrink-0">${botFaceHtml(player, 'h-8 w-8')}${pennantSvg(player.flag_color, player.emblem, 'absolute -bottom-0.5 -right-0.5 h-3.5 w-[1.15rem]')}</span>` : `<span class="relative h-8 w-9 shrink-0" data-cq-player-face>${draw(player, 'h-8 w-8 text-base')}${pennantSvg(player.flag_color, player.emblem, 'absolute -bottom-0.5 -right-0.5 h-3.5 w-[1.15rem]')}</span>`}<span class="flex min-w-0 flex-1 items-center gap-1.5"><span class="min-w-0 wrap-anywhere text-[13.5px] font-bold text-slate-800 dark:text-slate-100">${esc(player.display_name || 'Hráč')}${player.me ? ' (ty)' : ''}</span>${botBadgeHtml(player.bot)}${player.admin && !player.bot ? adminBadgeHtml() : ''}</span>
                <span class="flex shrink-0 items-center gap-1 text-[11.5px] font-black ${player.ready ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-slate-400'}"><i data-lucide="${player.ready ? 'circle-check' : 'clock'}" class="h-4 w-4"></i>${player.bot ? '<span class="sr-only">Chce hrát</span>' : player.ready ? 'Chce hrát' : 'Čeká'}</span>
                ${player.bot && owner ? `<button type="button" data-cq="bot-remove" data-bot="${esc(player.id)}" class="-my-1 -mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 active:scale-95 dark:text-slate-400" aria-label="Odebrat bota ${esc(player.display_name || '')}"><i data-lucide="x" class="h-4 w-4"></i></button>` : ''}${player.can_kick && !player.bot && !player.me ? `<button type="button" data-cq="player-kick" data-player="${esc(player.id)}" class="-my-1 -mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-rose-700 active:scale-95 dark:text-rose-300" aria-label="Odebrat ze hry: ${esc(player.display_name || 'Hráč')}"><i data-lucide="user-minus" class="h-4 w-4"></i></button>` : ''}</li>`).join('');
        const invitedRows = (me ? game.invited || [] : []).map(friend => `<li data-cq-invited="${esc(friend.id)}" class="flex items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 p-0.5 pl-1.5 pr-2 dark:border-slate-600">
                <span class="flex w-9 shrink-0 justify-center opacity-60 grayscale">${draw(friend, 'h-6 w-6 text-xs')}</span><span class="min-w-0 flex-1 wrap-anywhere text-[13.5px] font-bold text-slate-500 dark:text-slate-400">${esc(friend.display_name || 'Hráč')}</span>
                <span class="flex shrink-0 items-center gap-1 text-[11.5px] font-black text-slate-500 dark:text-slate-400"><i data-lucide="send" class="h-4 w-4"></i>Pozváno</span></li>`).join('');
        const empty = Math.max(0, game.max_players - (game.players || []).length);
        const canInvite = Boolean(me && invitable && empty > 0);
        const share = botXpShare((game.players || []).map(player => player.bot));
        const note = Odmena.note({ players: (game.players || []).length, max: game.max_players, minutes: gameMinutes(game), left: Number.isInteger(game.rewards_left) ? game.rewards_left : rewardsLeft, rule: game.reward_rule || null });
        const xpText = note && note.tone === 'warn' ? '' : `XP za hru: ${share} %`;
        // Tlačítka po dvou v řadě (liché poslední přes celou šířku): Pozvat přátele, sdílení odkazu, Barva a znak, Odejít
        const buttons = [
            canInvite ? `<button type="button" data-cq="invite-pick" class="${LIGHT_BUTTON}"><i data-lucide="user-plus" class="h-4 w-4"></i> Pozvat přátele</button>` : '',
            `<button type="button" data-cq="share" class="${LIGHT_BUTTON}"><i data-lucide="share-2" class="h-4 w-4"></i> ${canInvite ? 'Sdílet odkaz' : 'Pozvat'}</button>`,
            me ? `<button type="button" data-cq="look" class="${LIGHT_BUTTON}"><i data-lucide="palette" class="h-4 w-4"></i> Barva a znak</button>` : '',
            me ? `<button type="button" data-cq="leave" class="${DANGER_BUTTON}"><i data-lucide="log-out" class="h-4 w-4"></i> ${busy === 'leave' ? 'Opravdu odejít?' : 'Odejít'}</button>` : ''
        ].filter(Boolean).map((html, i, all) => (all.length % 2 && i === all.length - 1 ? html.replace('class="', 'class="col-span-2 ') : html));
        // Na nízkém displeji (short:) menší mezery a bez odkazu Moje hry (stejná záložka je hned nahoře), ať se vejdou i pozvaní
        return `<div data-cq-lobby-detail="${esc(game.id)}" class="flex flex-col gap-2 short:gap-1.5">
            <div class="flex items-center gap-2 ${CARD} cq-card-paper p-1.5 ${owner ? 'short:p-1' : ''}">
                <span class="cq-thumb-frame flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl ${owner ? 'short:h-10 short:w-12' : ''}">${data ? thumbSvg(data, {}, {}, `h-14 w-16 ${owner ? 'short:h-10 short:w-12' : ''}`) : ''}</span>
                <span class="flex min-w-0 flex-1 flex-wrap gap-1">${paramChips(game)}${share < 100 && xpText && !(owner && empty) ? `<span class="cq-xp-share inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11.5px] font-black" data-cq-lobby-xp>${xpText}</span>` : ''}</span>
            </div>
            <ul class="flex flex-col gap-1.5 short:gap-1">${rows}${invitedRows}${owner && empty ? `<li><button type="button" data-cq="bot-add" class="cq-bot-add flex min-h-[2.75rem] w-full short:min-h-[2.375rem] items-center gap-2 rounded-2xl border-2 border-dashed p-1 pl-1.5 pr-2.5 text-left active:scale-[0.99]">
                    <span class="cq-bot-face cq-bot-none flex h-8 w-9 shrink-0 items-center justify-center rounded-xl"><i data-lucide="bot" class="h-5 w-5"></i></span><span class="min-w-0 flex-1 wrap-anywhere text-[13.5px] font-black">Přidat bota</span>
                    ${xpText ? `<span class="cq-xp-share shrink-0 rounded-full px-2 py-0.5 text-[11.5px] font-black" data-cq-lobby-xp>${xpText}</span>` : ''}</button></li>` : ''}${empty ? `<li class="px-2 text-[12px] font-semibold text-slate-500 dark:text-slate-400 ${owner ? 'short:hidden' : ''}">Volná místa: ${empty}. Hra začne, až bude plná, nebo až budou chtít hrát všichni (aspoň dva).</li>` : ''}</ul>
            ${me ? Odmena.noteHtml(note) : ''}
            ${dev && me ? devBarHtml({ kind: 'lobby', free: empty }) : ''}
            ${me ? `<button type="button" role="switch" aria-checked="${Boolean(me.ready)}" data-cq="ready" ${busy ? 'disabled' : ''} class="${me.ready ? BRAND_BUTTON : GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="${me.ready ? 'square-check-big' : 'square'}" class="h-5 w-5"></i> Chci hrát${me.ready ? ': ano' : ''}</button>` : ''}
            <div class="grid grid-cols-2 gap-2">${buttons.join('')}</div>
            ${game.code ? `<p class="px-1 text-center text-[12px] font-semibold text-slate-500 dark:text-slate-400">Kód hry <b class="font-mono text-[14px] tracking-[0.2em] text-slate-800 dark:text-slate-100">${esc(game.code)}</b></p>` : ''}
            <button type="button" data-cq-tab="mine" class="flex min-h-[2.5rem] items-center justify-center gap-1 rounded-xl text-[13px] font-bold text-slate-500 short:hidden dark:text-slate-400"><i data-lucide="chevron-left" class="h-4 w-4"></i> Moje hry</button>
            ${error ? `<p class="text-[13px] font-semibold text-rose-700 dark:text-rose-400" role="status">${esc(error)}</p>` : ''}
        </div>`;
    };

    // Obrazovka hry: lišta (zpět, kartuše s mapou a časem, tahy, kronika), mapa (výška podle tvaru mapy, nastaví conquest-ui.js), pod ní
    // hráči a poslední události; spodní list (území, otázka, výsledek) přes spodek obrazovky. Pořadí je vidět celé: panel pod mapou
    // je aspoň tak vysoký jako ono (--cq-rank-h nastaví conquest-ui.js fitRanking), vysoká mapa (Amerika) se kvůli němu zmenší
    const gameScreenHtml = (view, { now = Date.now(), dev = false } = {}) => {
        const game = view.state;
        const budget = view.budget;
        const end = parseTime(game.ends_at);
        const status = view.finished ? 'Hra skončila' : end ? `zbývá ${timeLeft(end - servedNow(view, now))}` : '';
        return `<div id="conquest-game" data-game="${esc(game.id)}" class="cq-screen relative flex h-full min-h-0 flex-col gap-1.5 overflow-hidden p-2 short:gap-1 short:p-1.5">
            <div class="flex shrink-0 items-center gap-1.5">
                <button type="button" data-cq="hub" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl btn-3d-light bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-200" aria-label="Moje hry"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                <div class="flex min-w-0 flex-1 justify-center">
                    <div class="${ART.cartouche ? `cq-cartouche-art aspect-[29/10] h-[4rem] max-w-full px-[15%] ${roundsInfo(game) ? 'cq-cartouche-rounds' : 'pt-px'}` : 'cq-cartouche min-h-10 w-full rounded-xl px-2 py-0.5'} flex min-w-0 flex-col items-center justify-center text-center">
                        <span class="cq-cartouche-title max-w-full wrap-anywhere">${esc(mapTitle(game.map))}</span>
                        <span class="max-w-full wrap-anywhere text-[10.5px] font-bold leading-3 text-amber-900/80" data-cq-clock>${esc(status)}</span>
                        ${roundsHtml(game)}
                    </div>
                </div>
                ${budget ? `<button type="button" data-cq="items" data-cq-budget class="relative flex h-10 shrink-0 items-center gap-1 rounded-xl bg-white px-2 text-[13px] font-black text-slate-800 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700" title="${esc(budgetTitle(budget))}">${budgetInnerHtml(budget)}</button>` : ''}
                <button type="button" data-cq="feed" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl btn-3d-light bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-200" aria-label="Kronika tažení"><i data-lucide="scroll-text" class="h-5 w-5"></i></button>
            </div>
            <div data-cq-wrap class="cq-map-wrap relative min-h-0 w-full shrink overflow-hidden rounded-2xl">
                <div data-cq-map class="cq-paper cq-map absolute inset-0 touch-none select-none">${mapSvg(view.data, view)}</div>
                <div class="cq-vignette pointer-events-none absolute inset-0 rounded-2xl"></div>
                <button type="button" data-cq="zoom-reset" class="absolute right-1.5 top-1.5 hidden h-10 w-10 items-center justify-center rounded-xl bg-white/90 text-slate-700 shadow ring-1 ring-black/10 dark:bg-slate-800/90 dark:text-slate-200" aria-label="Celá mapa"><i data-lucide="expand" class="h-4 w-4"></i></button>
                <div data-cq-banner class="pointer-events-none absolute inset-x-0 top-2 flex justify-center px-2"></div>
                <div data-cq-revive class="pointer-events-none absolute inset-x-0 top-1.5 z-10 flex justify-center px-1.5"></div>
                <div data-cq-chips class="pointer-events-none absolute bottom-1.5 left-1.5 right-1.5 flex flex-col items-start gap-1">${view.sieges.size ? siegeChipsHtml(view, { offset: view.offset || 0, now }) : ''}</div>
            </div>
            <div data-cq-round class="pointer-events-none absolute inset-0 z-30 hidden"></div>
            <div data-cq-panel class="flex min-h-[max(2.25rem,var(--cq-rank-h,0px))] flex-1 flex-col gap-1.5 overflow-hidden short:min-h-[max(14rem,var(--cq-rank-h,0px))] short:gap-1">
                <section data-cq-players class="cq-ledger shrink-0 rounded-2xl px-2 pb-1.5 pt-1 short:pb-1" aria-label="Pořadí">${playersStripHtml(view, { now })}</section>
                <button type="button" data-cq="feed" data-cq-recent class="cq-ledger flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl px-2 pb-1 pt-1 text-left">${recentHtml(view, { now })}</button>
                ${dev && !view.finished ? devBarHtml({ kind: 'game' }) : ''}
            </div>
            <div data-cq-sheet class="absolute inset-x-0 bottom-0 z-20"></div>
        </div>`;
    };
    // Kolo pod časem v kartuši (v posledním kole zvýrazněné); conquest-ui.js updateClock ho obnovuje
    const roundsHtml = (state) => {
        const info = roundsInfo(state);
        return `<span data-cq-rounds class="cq-rounds${info && info.last ? ' cq-rounds-last' : ''}${info ? '' : ' hidden'} max-w-full wrap-anywhere">${esc(roundsText(state))}</span>`;
    };
    // Počítadlo tahů v liště hry (3/5); po ztrátě domovského hradu (server: budget.penalty) navíc červené „−1“ s hradem
    // Klepnutí na počítadlo otevře okno Pomůcky; s použitým Tahem navíc (budget.extra, blok 30) zlaté „+1“ v rohu
    const budgetTitle = (budget) => `Tahy v tomto období${budget && budget.penalty ? ' (o 1 méně kvůli ztracenému hradu)' : ''}${budget && budget.extra ? ' (včetně tahu navíc)' : ''}. Klepni pro pomůcky`;
    const budgetInnerHtml = (budget) => `<i data-lucide="swords" class="h-4 w-4 text-brand-700 dark:text-gold-300"></i><span class="sr-only">Tahy </span>${budget.left}/${budget.total}${budget.penalty
        ? '<span data-cq-penalty class="flex items-center text-[11px] font-black text-rose-700 dark:text-rose-300"><i data-lucide="castle" class="h-3.5 w-3.5"></i><span aria-hidden="true">−1</span><span class="sr-only">, o 1 méně kvůli ztracenému hradu</span></span>' : ''}${budget.extra
        ? '<span data-cq-extra class="cq-plus-badge absolute -right-1.5 -top-1.5 rounded-full px-1 text-[9.5px] font-black leading-[1.35]"><span aria-hidden="true">+1</span><span class="sr-only">, včetně tahu navíc</span></span>' : ''}`;
    // Toast na začátku období (Začal 3. den hry.) a po otevření hry v období, kdy hráč kvůli ztracenému hradu má o tah méně
    const PENALTY_TEXT = 'Kvůli ztracenému hradu máš v tomto období o tah méně.';
    const periodStartText = (state) => {
        const budget = state && state.budget;
        if (!budget) return 'Začalo další období.';
        const number = budget.period + 1;
        const start = state.period === 'min5' || state.period === 'min10' ? `Začalo ${number}. kolo.` : state.period === 'hour' ? `Začala ${number}. hodina hry.` : `Začal ${number}. den hry.`;
        return budget.penalty ? `${start} Kvůli ztracenému hradu máš o tah méně.` : start;
    };
    // Začátek dalšího období (nové tahy), pokud ještě do konce hry nějaké přijde
    // Kolo může začít dřív (Chci další kolo, blok 26): server pošle konec kola v round.ends_at, jinak se spočítá od začátku hry
    const nextPeriodAt = (state) => {
        const start = parseTime(state.started_at), end = parseTime(state.ends_at);
        if (start === null || !state.budget) return null;
        const served = state.round ? parseTime(state.round.ends_at) : null;
        const at = served !== null ? served : start + (state.budget.period + 1) * (PERIOD_MINUTES[state.period] || 1440) * 60e3;
        return end !== null && at >= end ? null : at;
    };
    // Kolo hry v kartuši: „kolo 3 z 8“, v posledním „poslední kolo“. Kolo může začít dřív (Chci další kolo), další kola pak jdou po
    // délce kola od jeho konce až do konce hry (poslední může být kratší): celkem = toto kolo + kolik se jich vejde do konce hry
    const roundsInfo = (state) => {
        if (!state || state.status !== 'running' || !state.budget) return null;
        const end = parseTime(state.ends_at);
        const length = (PERIOD_MINUTES[state.period] || 1440) * 60e3;
        if (end === null || parseTime(state.started_at) === null) return null;
        const current = state.budget.period + 1;
        const next = nextPeriodAt(state);
        const left = next === null || (state.round && state.round.last) ? 0 : Math.max(1, Math.ceil((end - next) / length - 1e-6));
        return { current, total: current + left, left, last: left === 0 };
    };
    const roundsText = (state) => { const info = roundsInfo(state); return !info ? '' : info.last ? 'poslední kolo' : `kolo ${info.current} z ${info.total}`; };
    const fastPeriod = (period) => period === 'min5' || period === 'min10';
    // Jak dávno se událost stala (kronika)
    const agoLabel = (at, now) => {
        const time = parseTime(at);
        if (time === null) return '';
        const minutes = Math.max(0, Math.floor((now - time) / 60000));
        if (minutes < 1) return 'teď';
        if (minutes < 60) return `před ${minutes} min`;
        if (minutes < 1440) return `před ${Math.floor(minutes / 60)} h`;
        return `před ${Math.floor(minutes / 1440)} d`;
    };
    // now = čas zařízení (i v dalších pohledech); proti serverovým časům se srovná posunem hodin view.offset (conquest-ui.js viewFor)
    const servedNow = (view, now) => now + (Number.isFinite(view.offset) ? view.offset : 0);
    const periodLine = (view, deviceNow) => {
        if (view.finished) return 'Konečné pořadí';
        const now = servedNow(view, deviceNow);
        // Dohrané poslední kolo počká na vyřazeného hráče s Ankhem (schéma 109)
        const wait = view.running && view.state.round ? parseTime(view.state.round.wait_until) : null;
        if (wait !== null && wait > now) return `Konec, když se nikdo nevrátí · ${clockText(wait - now)}`;
        const next = view.running ? nextPeriodAt(view.state) : null;
        // Poslední kolo (roundsInfo jako kartuše; blok 42): hra skončí, jakmile ho všichni dohrají, nejpozději po čase
        const info = view.running ? roundsInfo(view.state) : null;
        if (view.running && (!next || (info && info.last))) return `${fastPeriod(view.state.period) ? 'Poslední kolo' : 'Poslední období'} · konec po dohrání`;
        if (next && fastPeriod(view.state.period)) return `Další kolo za ${clockText(next - now)}`;
        return next ? `Nové tahy za ${timeLeft(next - now)}` : '';
    };
    // Pořadí pod mapou: místo (medaile pro první tři), praporec, jméno, kolik území a regionů drží, podíl na mapě v barvě hráče a body.
    // Do tří hráčů po řádcích, víc hráčů ve dvou sloupcích (vejde se i osm na nejmenší displej)
    // Tahy hráče v tomto kole (schéma 27: state.budgets) jako „⚔ 3/5“; kdo je dohrál, má je zašedlé
    const movesChip = (view, player, small = false) => {
        const budget = view.running && view.state.budgets ? view.state.budgets[player.id] : null;
        if (!budget || !Number.isFinite(budget.total)) return '';
        const left = Math.max(0, budget.left);
        // Tah navíc (blok 30): zlaté „+1“ v rohu, vidí ho všichni
        const extra = budget.extra ? `<span class="cq-plus-badge absolute -right-1.5 -top-1.5 rounded-full px-[3px] text-[8.5px] font-black leading-[1.3]" aria-hidden="true">+1</span>` : '';
        return `<span class="cq-moves${left ? '' : ' cq-moves-done'}${extra ? ' relative' : ''} flex shrink-0 items-center gap-0.5 rounded-full ${small ? 'px-1 text-[10.5px]' : 'px-1.5 text-[11.5px]'} font-black tabular-nums" title="Tahy v tomto kole: zbývá ${left} z ${budget.total}${extra ? ' (včetně tahu navíc)' : ''}" aria-label="tahy ${left} z ${budget.total}${extra ? ', včetně tahu navíc' : ''}"${extra ? ' data-cq-moves-extra' : ''}><i data-lucide="swords" class="${small ? 'h-2.5 w-2.5' : 'h-3 w-3'}"></i>${left}/${budget.total}${extra}</span>`;
    };
    // Bot má v pořadí jen malý štítek s ikonou v barvě obtížnosti (celý název obtížnosti je v lobby), ať se jméno bota na 360 px nezkracuje
    const playersStripHtml = (view, { now = Date.now() } = {}) => {
        const total = view.data.t.length || 1;
        const compact = view.ranking.length > 3;
        const rows = view.ranking.map(player => {
            const count = view.territoriesOf(player.id).length;
            const regions = view.regionsOf(player.id).length;
            const share = Math.round(count / total * 1000) / 10;
            const name = player.me ? 'Ty' : player.display_name || 'Hráč';
            const medal = `<span class="cq-medal cq-medal-${player.place <= 3 ? player.place : 'x'} flex ${compact ? 'h-5 w-5 text-[10.5px]' : 'h-6 w-6 text-[12px]'} shrink-0 items-center justify-center rounded-full font-black" aria-hidden="true">${player.place}</span>`;
            const bar = `<span class="cq-bar mt-0.5 block h-1 overflow-hidden rounded-full" aria-hidden="true"><svg viewBox="0 0 100 1" preserveAspectRatio="none" class="block h-full w-full"><rect width="${count ? Math.max(2, share) : 0}" height="1" fill="${player.color.hex}"/></svg></span>`;
            const label = `${player.place}. ${name}: ${pointsWord(player.score)}, ${territoriesWord(count)}${regions ? `, ${regionsWord(regions)}` : ''}`;
            if (compact) {
                return `<li class="cq-rank-row${player.me ? ' cq-rank-me' : ''} flex min-w-0 items-center gap-1.5 rounded-lg px-1 py-0.5" aria-label="${esc(label)}">${medal}${player.bot ? botFaceHtml(player, 'h-5 w-5') : pennantSvg(player.flag_color, player.emblem, 'h-4 w-5 shrink-0')}
                    <span class="min-w-0 flex-1"><span class="flex items-center gap-1"><span class="min-w-0 flex-1 wrap-anywhere text-[12px] font-bold text-slate-800 dark:text-slate-100">${esc(name)}</span>${botBadgeHtml(player.bot, { short: true })}${movesChip(view, player, true)}<b class="shrink-0 text-[13px] font-black text-slate-900 dark:text-white">${player.score}</b></span>${bar}</span></li>`;
            }
            const detail = `${territoriesWord(count)}${regions ? ` · ${regionsWord(regions)}` : ''}`;
            return `<li class="cq-rank-row${player.me ? ' cq-rank-me' : ''} flex min-w-0 items-center gap-2 rounded-xl px-1.5 py-1 short:py-0.5" aria-label="${esc(label)}">${medal}${player.bot ? botFaceHtml(player, 'h-6 w-[1.6rem]') : pennantSvg(player.flag_color, player.emblem, 'h-5 w-[1.6rem] shrink-0')}
                <span class="min-w-0 flex-1"><span class="flex items-center gap-1.5"><span class="min-w-0 wrap-anywhere text-[13.5px] font-black text-slate-800 dark:text-slate-100">${esc(name)}</span>${botBadgeHtml(player.bot, { short: true })}<span class="min-w-0 flex-1 wrap-anywhere text-[11px] font-semibold text-slate-500 dark:text-slate-400">${esc(detail)}</span>${movesChip(view, player)}</span>${bar}</span>
                <span class="flex w-9 shrink-0 flex-col items-end leading-none"><b class="text-[17px] font-black text-slate-900 dark:text-white">${player.score}</b><span class="mt-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500 short:hidden dark:text-slate-400">${esc(pointsWord(player.score).replace(/^\d+ /, ''))}</span></span></li>`;
        }).join('');
        return `<div class="flex items-baseline justify-between gap-2"><h2 class="cq-ledger-title">Pořadí</h2><span data-cq-next class="wrap-anywhere text-[11px] font-bold text-amber-900/75 dark:text-gold-200/80">${esc(periodLine(view, now))}</span></div>
            <ol class="mt-0.5 ${compact ? 'grid grid-cols-2 gap-x-1.5 gap-y-0.5' : 'flex flex-col gap-0.5'}">${rows}</ol>`;
    };
    // Poslední události pod mapou (klepnutí otevře celou kroniku); karta vyplní zbytek obrazovky, kolik se vejde, tolik je vidět.
    // Na nízkém displeji (short:) je každá událost na jednom řádku (co · kde vlevo, kdo a kdy vpravo), ať jsou vidět aspoň tři
    const recentHtml = (view, { now = Date.now() } = {}) => {
        const items = feedItems(view.state.moves || [], view).slice(0, 8);
        const head = `<span class="flex w-full shrink-0 items-baseline justify-between gap-2"><span class="cq-ledger-title">Kronika tažení</span>${items.length ? '<span class="flex items-center gap-0.5 text-[11px] font-bold text-amber-900/75 dark:text-gold-200/80">Celá kronika<i data-lucide="chevron-right" class="h-3.5 w-3.5"></i></span>' : ''}</span>`;
        if (!items.length) return `${head}<span class="flex min-h-0 flex-1 items-center justify-center px-2 text-center text-[12px] font-semibold text-slate-500 dark:text-slate-400">Zatím je klid. Každé dobytí, opevnění i odražený útok se zapíše sem.</span>`;
        // Dva řádky: území a co se stalo vlevo, vpravo kdo (jméno, za ním praporec, praporce pod sebou v jednom sloupci) a kdy
        const rows = items.map(item => `<span class="cq-feed-row flex min-w-0 shrink-0 items-center gap-2 py-1 short:py-[3px]">
                <span class="cq-tone cq-tone-${item.tone} flex h-6 w-6 shrink-0 items-center justify-center rounded-full short:h-5 short:w-5"><i data-lucide="${item.icon}" class="h-3.5 w-3.5"></i></span>
                <span class="min-w-0 flex-1 leading-tight short:flex short:items-baseline short:gap-1"><b class="block wrap-anywhere text-[12.5px] font-black text-slate-900 short:max-w-[60%] short:shrink-0 dark:text-white">${esc(item.title)}</b><span class="block wrap-anywhere text-[11.5px] font-semibold text-slate-600 short:min-w-0 short:flex-1 dark:text-slate-300">${esc(item.text)}</span></span>
                <span class="flex min-w-0 max-w-[45%] shrink-0 flex-col items-end leading-tight short:flex-row short:items-center short:gap-1.5">${item.actor ? `<span class="flex min-w-0 max-w-full items-center gap-1 text-[11.5px] font-bold text-slate-700 dark:text-slate-200"><span class="min-w-0 wrap-anywhere">${esc(item.actor.me ? 'ty' : item.actor.display_name)}</span>${pennantSvg(item.actor.flag_color, item.actor.emblem, 'h-3 w-4')}</span>` : ''}
                    <span class="text-[10.5px] font-semibold tabular-nums text-slate-400 dark:text-slate-500">${esc(agoLabel(item.at, servedNow(view, now)))}</span></span></span>`).join('');
        return `${head}<span class="cq-feed-list flex min-h-0 w-full flex-1 flex-col overflow-hidden">${rows}</span>`;
    };

    // Spodní list území: majitel, opevnění, region, poklad; Zaútočit (s výběrem, odkud) / Opevnit
    // Region území v listu: název a kdo ho drží celý, jinak kolik jeho území je moje (celý region = +1 tah za období a body navíc)
    const regionLine = (view, region, regionOwner) => {
        const me = (view.state.players || []).find(player => player.me);
        const mine = me ? region.t.filter(t => view.ownerOf(t) === me.id).length : 0;
        const status = regionOwner ? (regionOwner.me ? 'celý je tvůj' : `celý drží ${regionOwner.display_name || 'soupeř'}`)
            : mine ? `tvoje ${mine} z ${region.t.length} území` : `${territoriesWord(region.t.length)}`;
        return `Region ${region.n} · ${status}`;
    };
    // --- Bitvy o území (blok 25) ---
    // Odpočet m:ss (zbývající milisekundy); conquest-ui.js ho každou sekundu přepíše u prvků s data-cq-until (místní čas konce v ms)
    const clockText = (ms) => { const total = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`; };
    // Místní čas (ms) ze serverového času: offset = čas serveru − čas zařízení
    const localTime = (value, offset = 0) => { const time = parseTime(value); return time === null ? null : time - offset; };
    const fighterName = (view, player) => { const known = view.byId.get(player.id) || player; return known.me || player.me ? 'ty' : known.display_name || 'Hráč'; };
    const fighterFlag = (view, player, cls = 'h-3.5 w-[1.15rem]') => { const known = view.byId.get(player.id) || player; return pennantSvg(known.flag_color, known.emblem, cls); };
    const seconds = (ms) => `${(Math.max(0, ms) / 1000).toLocaleString('cs-CZ', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`;
    const RISK_TEXT = 'Riskantní: všichni dostanou stejnou otázku a 60 s. Území získá nejrychlejší správná odpověď. Kdo odpoví správně, ale pomaleji, nezíská nic a tah ztratí.';
    // Obrana strážní věží (blok 41)
    const DEFEND_TEXT = 'Strážní věž hlásí útok. Bránit jde jen chvíli: 15 s v rychlé hře, jinak 30 s. Pak dostaneš stejnou otázku a 60 s. Odpovíš-li správně a nejrychleji, útok odrazíš. Obrana stojí 1 tah.';
    // Okno bitvy v listu území: kdo bojuje, kolik zbývá na přidání, Přidat se do bitvy (s varováním), nebo proč to nejde
    const siegeBoxHtml = (view, id, siege, { offset = 0, now = Date.now() } = {}) => {
        const info = view.owners.get(id) || {};
        const mineOwner = view.me && info.owner === view.me.id;
        // Majitel se strážní věží se může bránit jen do defend_until (blok 42: 15 s v rychlé hře, jinak 30 s od začátku útoku)
        const joinUntil = localTime(mineOwner && siege.defend_until ? siege.defend_until : siege.join_until, offset);
        const open = joinUntil !== null && joinUntil > now;
        const fighters = siege.participants.map(player => `<span class="flex items-center gap-1">${fighterFlag(view, player)}${esc(fighterName(view, player))}${botBadgeHtml(player.bot || (view.byId.get(player.id) || {}).bot, { short: true })}</span>`).join('');
        let action = '';
        if (siege.mine && !siege.answered) action = `<button type="button" data-cq="siege-resume" class="${GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="swords" class="h-5 w-5"></i> Vrátit se do bitvy</button>`;
        else if (siege.mine) action = '<p class="text-[12.5px] font-semibold text-slate-600 dark:text-slate-300">Odpověď máš odeslanou. Výsledek přijde, až odpoví ostatní.</p>';
        // Strážní věž (blok 41): majitel se přidá jako obránce odkudkoli
        else if (mineOwner && siege.can_defend && open) action = `<p class="cq-risk flex gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-semibold leading-snug"><i data-lucide="eye" class="mt-px h-3.5 w-3.5 shrink-0"></i><span>${esc(DEFEND_TEXT)}</span></p>`
            + `<button type="button" data-cq="siege-join" data-defend="1" class="${GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="shield-check" class="h-5 w-5"></i> Bránit</button>`;
        else if (mineOwner && info.building === 'tower' && open && !siege.mine) action = `<p class="text-[12.5px] font-semibold text-slate-600 dark:text-slate-300">${esc((view.budget ? view.budget.left : 0) > 0 ? 'Bránit se teď nejde.' : 'Bránit by šlo, ale tahy na tohle kolo už nemáš.')}</p>`;
        else if (mineOwner) action = `<p class="text-[12.5px] font-semibold text-slate-600 dark:text-slate-300">${info.home || !buildsOn(view) ? 'Tvoje území je obléhané. Opevnit ho teď nejde, výsledek uvidíš na mapě.' : 'Tvoje území je obléhané. Stavět na něm teď nejde, výsledek uvidíš na mapě.'}</p>`;
        else if (siege.can_join && open) action = `<p class="cq-risk flex gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-semibold leading-snug"><i data-lucide="zap" class="mt-px h-3.5 w-3.5 shrink-0"></i><span>${esc(RISK_TEXT)}</span></p>`
            + `<button type="button" data-cq="siege-join" class="${GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="swords" class="h-5 w-5"></i> Přidat se do bitvy</button>`;
        else {
            const left = view.budget ? view.budget.left : 0;
            const why = !open ? 'Přidat se do bitvy už nejde.' : !view.targets.has(id) ? 'Přidat se může jen ten, komu území sousedí s jeho vlastním.' : left <= 0 ? 'Tahy na tohle období už nemáš.' : 'Přidat se teď nejde.';
            action = `<p class="text-[12.5px] font-semibold text-slate-600 dark:text-slate-300">${esc(why)}</p>`;
        }
        return `<div class="cq-siege-box rounded-xl px-2.5 py-2" data-cq-siege-box="${esc(siege.id)}">
            <div class="flex items-center gap-1.5"><i data-lucide="swords" class="h-4 w-4 shrink-0"></i><span class="min-w-0 flex-1 wrap-anywhere text-[13px] font-black">Probíhá bitva</span>
                ${open && !siege.mine && (!mineOwner || siege.can_defend) ? `<span class="shrink-0 text-[12px] font-black tabular-nums">${mineOwner ? 'bránit' : 'přidat se'}: <span data-cq-until="${joinUntil}">${clockText(joinUntil - now)}</span></span>` : ''}</div>
            <div class="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[12px] font-bold">${fighters}</div>
        </div>${action}`;
    };
    // Postavit (blok 41): tři stavby jako dlaždice (obrázek ve stylu sady hráče, název, účinek, cena 1 tah)
    const buildArtSvg = (kind, set, colorId) => {
        const icon = setIcon(kind, set);
        const fid = nextUid('cqh');
        return `<svg viewBox="0 0 24 24" class="h-11 w-11 shrink-0" aria-hidden="true" focusable="false"><defs>${colorId ? buildingTint(colorId, fid) : ''}</defs>${iconMarkup(icon, colorId, fid)}</svg>`;
    };
    const buildHtml = (set, colorId) => `<div class="cq-build flex flex-col gap-1" data-cq-build-options>
            <span class="text-[11.5px] font-black uppercase tracking-wider text-amber-900 dark:text-amber-200">Postavit</span>
            <div class="grid grid-cols-3 gap-1.5">${BUILD_OPTIONS.map(option => `<button type="button" data-cq="build" data-build="${option.id}" class="cq-build-option btn-3d-light flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 pb-1.5 pt-1 text-center active:scale-95">
                ${buildArtSvg(option.icon, set, colorId)}<b class="w-full wrap-anywhere text-[12.5px] font-black leading-tight text-slate-900 dark:text-white">${esc(option.name)}</b>
                <span class="w-full wrap-anywhere text-[10.5px] font-semibold leading-tight text-slate-600 dark:text-slate-300">${esc(option.effect)}</span>
                <span class="cq-build-cost mt-0.5 rounded-full px-1.5 text-[10.5px] font-black leading-[1.35]">1 tah</span></button>`).join('')}</div></div>`;
    const sheetHtml = (view, id, { source = null, offset = 0, now = Date.now() } = {}) => {
        const item = view.index.byId.get(id);
        const info = view.owners.get(id) || { owner: null, level: 0, home: false, treasure: false };
        const owner = info.owner ? view.byId.get(info.owner) : null;
        const region = view.index.regionById.get(item.reg);
        const regionOwner = region && region.t.every(t => view.ownerOf(t) && view.ownerOf(t) === view.ownerOf(region.t[0])) ? view.byId.get(view.ownerOf(region.t[0])) : null;
        const actions = actionsFor(view, id);
        const sources = actions.attack || view.targets.has(id) ? sourcesFor(view, id) : [];
        // Odkud útok vede, na výsledek ani otázku vliv nemá (jen kudy vede šipka na mapě): z nejbližšího vlastního území, bez volby
        const from = source && sources.includes(source) ? source : sources[0];
        const levelName = info.level ? LEVELS[info.level].name : 'Bez opevnění';
        // Stavba (blok 41): strážní věž, důl (+1 bod), jinak opevnění; zřícenina z tohoto kola
        const buildingFact = !info.home && info.building === 'tower' ? '<span class="flex items-center gap-1" data-cq-building="tower"><i data-lucide="eye" class="h-4 w-4"></i>Strážní věž</span>'
            : !info.home && info.building === 'mine' ? '<span class="flex items-center gap-1 text-amber-700 dark:text-amber-300" data-cq-building="mine"><i data-lucide="pickaxe" class="h-4 w-4"></i>Důl: +1 bod</span>'
                : `<span class="flex items-center gap-1"><i data-lucide="${info.home ? 'castle' : 'shield'}" class="h-4 w-4"></i>${esc(info.home ? `Domov · ${levelName}` : view.ruins && view.ruins.has(id) ? 'Zřícenina' : levelName)}</span>`;
        const facts = [
            `<span class="flex items-center gap-1">${owner ? pennantSvg(owner.flag_color, owner.emblem, 'h-4 w-5') : '<i data-lucide="map-pin" class="h-4 w-4"></i>'}${esc(owner ? (owner.me ? 'Tvoje území' : owner.display_name) : 'Neutrální území')}</span>`,
            buildingFact,
            region ? `<span class="flex items-center gap-1" data-cq-region><i data-lucide="map" class="h-4 w-4"></i>${esc(regionLine(view, region, regionOwner))}</span>` : '',
            info.treasure && !owner ? '<span class="flex items-center gap-1 text-amber-700 dark:text-amber-300"><i data-lucide="gem" class="h-4 w-4"></i>Poklad: +1 tah</span>' : ''
        ].filter(Boolean).join('');
        // Chráněné po Ankhu vzkříšení (blok 39): zašedlé Zaútočit a odpočet (conquest-ui.js přepisuje data-cq-shield-at)
        const until = actions.shielded ? Math.round(now + shieldLeft(view, id, now)) : 0;
        const buttons = actions.build ? buildHtml(owner ? owner.castle : null, owner ? owner.flag_color : null)
            : actions.fortify
            ? `<button type="button" data-cq="fortify" class="${GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="castle" class="h-5 w-5"></i> Opevnit na ${esc(LEVELS[info.level + 1].acc)}</button>`
            : actions.attack ? `<button type="button" data-cq="attack" data-source="${esc(from || '')}" class="${GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="swords" class="h-5 w-5"></i> Zaútočit</button>`
                : actions.shielded ? `<button type="button" disabled data-cq-shielded class="${LIGHT_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="shield" class="h-5 w-5"></i> Zaútočit</button>` : '';
        const hint = actions.shielded ? `<p class="cq-shield-note flex items-center gap-1.5 text-[12.5px] font-semibold leading-snug"><i data-lucide="shield-check" class="h-4 w-4 shrink-0"></i><span>Území je chráněné po vzkříšení ještě <b data-cq-shield-at="${until}">${shieldSeconds(until - now)} s</b>. Pak na něj půjde zaútočit.</span></p>`
            : !buttons && actions.reason && !(actions.siege && (view.sieges.get(id) || {}).can_defend) ? `<p class="text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(actions.reason)}</p>${actions.spent ? extraOfferHtml(view) : ''}${actions.out ? reviveRowHtml(view) : ''}` : '';
        const harder = actions.attack && info.level ? `<p class="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">Opevněné území: správná odpověď opevnění jen pobourá o jednu úroveň, otázka je těžší.</p>` : '';
        const siege = view.sieges && view.sieges.get(id);
        const battle = siege ? siegeBoxHtml(view, id, siege, { offset, now }) : '';
        // Útok s bitvami: ostatní se můžou přidat, vyhraje nejrychlejší správná odpověď
        const race = actions.attack && view.battles ? '<p class="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">Na odpověď máš 60 s. Kdo s územím sousedí, může se k bitvě přidat; vyhraje nejrychlejší správná odpověď.</p>' : '';
        return `<div class="cq-sheet cq-sheet-in rounded-t-2xl p-2.5 pb-3" role="dialog" aria-label="${esc(item.n)}">
            <div class="flex items-start gap-2"><div class="min-w-0 flex-1"><h2 class="wrap-anywhere text-[17px] font-black leading-tight text-slate-900 dark:text-white">${esc(item.n)}</h2>
                <div class="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12px] font-semibold text-slate-600 dark:text-slate-300">${facts}</div></div>
                <button type="button" data-cq="sheet-close" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400" aria-label="Zavřít"><i data-lucide="x" class="h-5 w-5"></i></button></div>
            <div class="mt-2 flex flex-col gap-1.5">${battle}${harder}${race}${buttons}${hint}</div>
        </div>`;
    };

    // Otázka tahu: ve spodním listu, otázka Mudrlanta s obsahem (popis, fakta, obrázek) přes celou obrazovku hry (fullQuestionHtml).
    // Bitva (blok 25): battle = { deadline (místní ms), now, fighters: [hráč] } ukáže odpočet 60 s a účastníky; correctIndex = správná
    // možnost od serveru (kdo se do bitvy přidal, ji v otázce nemá); answered = -1: čas vypršel; compact = čekání v bitvě: místo možností
    // jen moje odpověď (a správná), aby se pod otázku vešlo, kdo ještě odpovídá (footer). Pomůcka 50/50 (blok 30): fifty = { state:
    // 'offer' | 'confirm' | 'used', items } pro tlačítko v záhlaví, removed = indexy odebraných možností (zůstanou přeškrtnuté a vypnuté),
    // fresh = odebraly se právě teď (přeškrtnutí a zmizení s animací). photos = hotové adresy blob: obrázků otázky ({ content, 0…3 },
    // conquest-ui.js questionPhotos): adresa z Commons nese název souboru (Flag of Serbia.svg) a ten je odpovědí, proto do HTML nejde
    // nikdy; obrázek bez hotového blobu je zatím neviditelný a doplní ho conquest-ui.js (mountPhotos)
    // Místo pro „i“ (zdroj obrázku, photo-source.js) u vlajek a znaků v možnostech: tlačítka možností jsou sama tlačítkem, proto jedno
    // „i“ pro všechny čtyři v záhlaví listu (doplní conquest-ui.js mountSources, obrázek otázky Mudrlanta má své vlevo dole)
    const SOURCE_SLOT = '<span data-cq-source class="flex shrink-0 items-center"></span>';
    const photoImg = (key, src, cls, alt = '') => `<img data-cq-img="${esc(key)}"${src && /^blob:/.test(src) ? ` src="${esc(src)}"` : ''} alt="${esc(alt)}" class="${cls}${src && /^blob:/.test(src) ? '' : ' invisible'}" referrerpolicy="no-referrer">`;
    const starsHtml = (difficulty) => '<span class="flex shrink-0 gap-0.5" role="img" aria-label="Obtížnost ' + difficulty + ' ze 3">' + [1, 2, 3].map(n => `<i data-lucide="star" class="h-3.5 w-3.5 ${n <= difficulty ? 'fill-gold-400 text-gold-500' : 'text-slate-300 dark:text-slate-600'}"></i>`).join('') + '</span>';
    // right = index správné možnosti (null: zatím ji nezná ani aplikace, jen server → vybraná možnost bez verdiktu)
    const choiceState = (i, answered, right) => (answered === null ? '' : right === null ? (answered === i ? ' cq-choice-picked' : ' opacity-60') : right === i ? ' cq-choice-ok' : answered === i ? ' cq-choice-bad' : ' opacity-60');
    // Možnost odebraná pomůckou 50/50: přeškrtnutá a vypnutá (gone = množina indexů)
    const goneState = (i, gone, fresh) => (gone.has(i) ? ` cq-choice-gone${fresh ? ' cq-choice-gone-in' : ''}` : '');
    const rightIndex = (question, correctIndex) => {
        if (correctIndex !== null && correctIndex !== undefined) return correctIndex;
        const flagged = question.choices.findIndex(choice => choice && choice.correct === true);
        return flagged >= 0 ? flagged : null;
    };
    // Bitva v záhlaví otázky: pruh odpočtu (conquest-ui.js ho posouvá) a praporky účastníků; místo pro „Do bitvy vstupuje…“
    const battleBarHtml = (battle, view) => (battle ? `<div class="mt-1 flex shrink-0 items-center gap-2"><div class="cq-timer relative h-2 min-w-0 flex-1 overflow-hidden rounded-full"><div class="cq-timer-fill absolute inset-0" data-cq-timer></div></div>
                <span class="w-9 shrink-0 text-right text-[12.5px] font-black tabular-nums text-slate-800 dark:text-slate-100" data-cq-timer-text>${clockText(battle.deadline - battle.now)}</span></div>
            <div class="mt-1 flex min-w-0 shrink-0 items-center gap-1.5 text-[11.5px] font-bold text-slate-600 dark:text-slate-300" data-cq-fighters>${fightersHtml(view, battle.fighters)}</div>` : '');
    const joinedSlot = (top = '-top-11') => `<div data-cq-joined class="pointer-events-none absolute inset-x-2 ${top} z-10 flex justify-center" aria-live="polite"></div>`;
    // Otázka bitvy přichází od jiného hráče: vykreslí se jen to, co má správný tvar (mapa s body v číslech, fakta s popiskem a hodnotou),
    // ať cizí nebo poškozená otázka neshodí okno
    const cleanFacts = (list) => (Array.isArray(list) ? list : []).filter(fact => fact && typeof fact === 'object' && fact.label && ['string', 'number'].includes(typeof fact.value));
    const cleanContent = (content) => {
        if (!content || typeof content !== 'object') return null;
        const facts = cleanFacts(content.facts), clue = cleanFacts(content.clue);
        const next = { type: typeof content.type === 'string' ? content.type : '', ...(typeof content.image === 'string' && content.image ? { image: content.image } : {}),
            ...(typeof content.text === 'string' && content.text ? { text: content.text } : {}), ...(facts.length ? { facts } : {}), ...(clue.length ? { clue } : {}) };
        return next.image || next.text || next.facts || next.clue ? next : null;
    };
    const cleanQuestion = (question) => {
        const text = (value) => (typeof value === 'string' || typeof value === 'number' ? String(value) : '');
        const choices = (Array.isArray(question.choices) ? question.choices : []).map(choice => (choice && typeof choice === 'object' ? { ...choice, label: text(choice.label) } : { label: text(choice) }));
        const mapped = Boolean(choices.length) && choices.every(choice => Array.isArray(choice.point) && Number.isFinite(choice.point[0]) && Number.isFinite(choice.point[1]));
        return { ...question, prompt: text(question.prompt), difficulty: [1, 2, 3].includes(question.difficulty) ? question.difficulty : 1, choices, content: cleanContent(question.content), kind: question.kind === 'map' && !mapped ? 'text' : question.kind };
    };
    const questionHtml = (question, { title, item, data, answered = null, kind = 'attack', correctIndex = null, battle = null, view = null, footer = '', compact = false, fifty = null, removed = null, fresh = false, photos = {} }) => {
        question = cleanQuestion(question);
        // Otázka ze sousedního území (malé území už nemá novou odpověď): záhlaví řekne kterého a mapová otázka ukáže jeho mapu
        if (typeof question.near === 'string' && question.near) title = `${title} · soused: ${question.near}`;
        if (question.territory && data) item = indexMap(data).byId.get(question.territory) || item;
        const right = rightIndex(question, correctIndex);
        const gone = new Set(removed || []);
        const stars = starsHtml(question.difficulty);
        if (compact) {
            const label = (choice) => esc(choice && (choice.label || choice.answerLabel) || '');
            const mine = answered !== null && answered >= 0 ? question.choices[answered] : null;
            const ok = mine && right === answered;
            const solved = right !== null ? question.choices[right] : null;
            const lines = [
                mine ? `<span class="flex items-center gap-1 ${right === null ? '' : ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}"><i data-lucide="${right === null ? 'hourglass' : ok ? 'circle-check' : 'circle-x'}" class="h-4 w-4 shrink-0"></i>Tvoje odpověď: ${label(mine)}</span>` : '<span class="text-rose-700 dark:text-rose-300">Bez odpovědi: čas vypršel.</span>',
                solved && !ok ? `<span class="flex items-center gap-1 text-emerald-700 dark:text-emerald-300"><i data-lucide="circle-check" class="h-4 w-4 shrink-0"></i>Správně: ${label(solved)}</span>` : ''
            ].join('');
            return `<div class="cq-sheet relative rounded-t-2xl p-2.5 pb-3" role="dialog" aria-label="Otázka">
                ${joinedSlot()}
                <div class="flex items-center gap-2"><span class="min-w-0 flex-1 wrap-anywhere text-[11.5px] font-black uppercase tracking-wider text-amber-900 dark:text-amber-200">${esc(title)}</span>${stars}</div>
                <p class="mt-1 wrap-anywhere text-[13.5px] font-bold leading-snug text-slate-700 dark:text-slate-200">${esc(question.prompt)}</p>
                <div class="mt-1 flex flex-col gap-0.5 text-[13px] font-black">${lines}</div>
                ${footer}
            </div>`;
        }
        if (isFullQuestion(question)) return fullQuestionHtml(question, { title, answered, kind, right, battle, view, fifty, gone, fresh, photos });
        let visual = '';
        if (question.kind === 'map') {
            const [x0, y0, x1, y1] = item.b;
            const pad = Math.max(x1 - x0, y1 - y0) * 0.12;
            const r = Math.max(x1 - x0, y1 - y0) * 0.035;
            const dots = question.choices.map((choice, i) => {
                const state = answered === null ? '' : right === null ? (answered === i ? ' cq-dot-picked' : '') : right === i ? ' cq-dot-ok' : answered === i ? ' cq-dot-bad' : '';
                return `<g class="cq-dot${state}"><circle cx="${choice.point[0].toFixed(1)}" cy="${choice.point[1].toFixed(1)}" r="${r.toFixed(1)}"/><text x="${choice.point[0].toFixed(1)}" y="${(choice.point[1] + r * 0.42).toFixed(1)}" font-size="${(r * 1.25).toFixed(1)}" text-anchor="middle">${esc(choice.label)}</text></g>`;
            }).join('');
            visual = `<svg viewBox="${(x0 - pad).toFixed(1)} ${(y0 - pad).toFixed(1)} ${(x1 - x0 + pad * 2).toFixed(1)} ${(y1 - y0 + pad * 2).toFixed(1)}" class="cq-qmap cq-paper mx-auto h-32 w-full rounded-xl short:h-24" aria-hidden="true"><path d="${item.d}" class="cq-qmap-land"/>${dots}</svg>`;
        }
        // Krátké možnosti (letopočty, čísla) ve dvou sloupcích
        const grid = question.images || question.kind === 'year' || question.kind === 'number' ? 'grid grid-cols-2 gap-1.5' : question.kind === 'map' ? 'grid grid-cols-4 gap-1.5' : 'grid grid-cols-1 gap-1.5';
        const options = question.choices.map((choice, i) => {
            // Náhled z Commons jako blob (conquest-ui.js mountPhotos; když náhled nejde, původní soubor)
            const inner = question.images ? `${photoImg(String(i), (photos || {})[i], 'h-12 w-full object-contain short:h-10')}<span class="sr-only">Možnost ${i + 1}</span>` : esc(choice.label);
            return `<button type="button" data-cq-answer="${i}" ${answered !== null || gone.has(i) ? 'disabled' : ''}${gone.has(i) ? ' data-cq-gone' : ''} class="cq-choice${choiceState(i, answered, right)}${goneState(i, gone, fresh)} flex min-h-[2.75rem] items-center justify-center rounded-xl px-2 py-1 text-center text-[14px] font-bold leading-tight text-slate-800 dark:text-slate-100">${inner}</button>`;
        }).join('');
        const solved = right !== null ? question.choices[right] : null;
        const after = [
            answered === -1 ? '<p class="text-center text-[12.5px] font-black text-rose-700 dark:text-rose-300">Čas vypršel.</p>' : '',
            answered === null || !solved ? '' : question.kind === 'map' ? `<p class="text-center text-[12.5px] font-bold text-slate-600 dark:text-slate-300">${esc(question.answerLabel)} je bod ${esc(solved.label)}.</p>`
                : question.images ? `<p class="text-center text-[12.5px] font-bold text-slate-600 dark:text-slate-300">Správně: ${esc(solved.label)}</p>` : ''
        ].join('');
        // Po odpovědi se list jen překreslí (bez nového vyjetí)
        return `<div class="cq-sheet${answered === null ? ' cq-sheet-in' : ''} relative rounded-t-2xl p-2.5 pb-3" role="dialog" aria-label="Otázka">
            ${battle ? joinedSlot() : ''}
            <div class="flex items-center gap-2"><span class="min-w-0 flex-1 wrap-anywhere text-[11.5px] font-black uppercase tracking-wider text-amber-900 dark:text-amber-200">${esc(title)}</span>${fiftyButtonHtml(fifty)}${stars}${question.images ? SOURCE_SLOT : ''}</div>
            ${battleBarHtml(battle, view)}
            <p class="mt-1 text-[15px] font-black leading-snug text-slate-900 dark:text-white">${esc(question.prompt)}</p>
            ${visual ? `<div class="mt-1.5">${visual}</div>` : ''}
            <div class="mt-2 ${grid}">${options}</div>
            ${after ? `<div class="mt-1.5">${after}</div>` : ''}
            ${footer}
        </div>`;
    };
    // Účastníci bitvy v otázce: praporky a jména (já = „ty“)
    const fightersHtml = (view, fighters = []) => `<i data-lucide="swords" class="h-3.5 w-3.5 shrink-0 text-rose-700 dark:text-rose-300"></i><span class="sr-only">V bitvě: </span>`
        + fighters.map(player => `<span class="flex min-w-0 items-center gap-1" data-cq-fighter="${esc(player.id)}">${view ? fighterFlag(view, player, 'h-3 w-4') : ''}<span class="wrap-anywhere">${esc(view ? fighterName(view, player) : player.display_name || 'Hráč')}</span>${halfBadge(player)}</span>`).join('<span aria-hidden="true">·</span>');
    // Vyskakovací zpráva během otázky: kdo se k bitvě právě přidal
    const joinedHtml = (view, player) => `<div class="cq-joined cq-joined-in flex max-w-full items-center gap-1.5 rounded-xl px-3 py-1.5 text-[13.5px]" role="status"><i data-lucide="swords" class="h-4 w-4 shrink-0"></i>${fighterFlag(view, player, 'h-4 w-5')}<span class="min-w-0 wrap-anywhere">Do bitvy vstupuje ${esc(fighterName(view, player))}!</span></div>`;
    // Čekání po odpovědi: moje odpověď (správně a čas, nebo špatně), ostatní (odpovězeno, nebo kolik jim zbývá) a co teď rozhodne
    const battleWaitHtml = (view, siege, { correct = false, answerMs = null, late = false, offset = 0, now = Date.now() } = {}) => {
        const rows = siege.participants.map(player => {
            const mine = player.me || (view.me && player.id === view.me.id);
            const deadline = localTime(player.deadline, offset);
            const status = mine ? (correct ? `<span class="text-emerald-700 dark:text-emerald-300">správně${answerMs !== null ? ` · ${seconds(answerMs)}` : ''}</span>` : `<span class="text-rose-700 dark:text-rose-300">${late ? 'pozdě' : 'špatně'}</span>`)
                : player.answered ? '<span class="flex items-center gap-0.5"><i data-lucide="check" class="h-3.5 w-3.5"></i>odpovězeno</span>'
                    : `<span class="flex items-center gap-0.5"><i data-lucide="hourglass" class="h-3.5 w-3.5"></i>přemýšlí${deadline !== null ? ` · <span class="tabular-nums" data-cq-until="${deadline}">${clockText(deadline - now)}</span>` : ''}</span>`;
            return `<li class="flex items-center gap-1.5">${fighterFlag(view, player)}<span class="min-w-0 wrap-anywhere">${esc(fighterName(view, player))}</span>${halfBadge(player)}<span class="flex-1"></span><span class="shrink-0">${status}</span></li>`;
        }).join('');
        const text = correct ? 'Teď rozhoduje čas: území získá nejrychlejší správná odpověď.' : 'Tuhle bitvu už nevyhraješ. Výsledek uvidíš, jakmile skončí.';
        // Proč se čeká: někdo ještě odpovídá, majitel věže se může bránit, nebo se ještě mohou přidat boti (prvních 10 s od začátku; lidé
        // se po odpovědi útočníků už přidat nemůžou)
        const info = view.owners && view.owners.get(siege.territory);
        const thinking = siege.participants.filter(player => !(player.me || (view.me && player.id === view.me.id)) && !player.answered);
        const defendAt = info && info.building === 'tower' && siege.defend_until ? localTime(siege.defend_until, offset) : null;
        const joinAt = siege.started_at ? localTime(siege.started_at, offset) + 10000 : null;
        const until = (at) => ` (ještě <span class="tabular-nums" data-cq-until="${at}">${clockText(at - now)}</span>)`;
        const why = thinking.length ? `Ještě odpovídá: ${thinking.map(player => esc(fighterName(view, player))).join(', ')}.`
            : defendAt !== null && defendAt > now ? `Majitel území se strážní věží se může ještě přidat a bránit${until(defendAt)}.`
                : joinAt !== null && joinAt > now && (view.players || []).some(player => player.bot) ? `Do bitvy se ještě můžou přidat boti${until(joinAt)}.`
                    : 'Bitva se právě vyhodnocuje.';
        return `<div class="cq-wait mt-2 rounded-xl px-2.5 py-2" data-cq-wait>
            <div class="flex items-center gap-1.5 text-[12.5px] font-black"><i data-lucide="hourglass" class="h-4 w-4 shrink-0"></i><span class="min-w-0 flex-1">Čeká se na ostatní</span>
                <button type="button" data-cq="battle-hide" class="-my-1 flex h-8 shrink-0 items-center rounded-lg px-2 text-[11.5px] font-black underline">Zavřít</button></div>
            <ul class="mt-1 flex flex-col gap-0.5 text-[12px] font-bold">${rows}</ul>
            <p data-cq-wait-why class="mt-1 text-[12px] font-bold leading-snug">${why}</p>
            <p class="mt-0.5 text-[11.5px] font-semibold leading-snug opacity-80">${esc(text)}</p></div>`;
    };
    // Výsledek bitvy s více účastníky: kdo vyhrál (a s jakým časem), kdo byl pomalejší, kdo odpověděl špatně
    const battleResultHtml = (view, siege) => {
        const item = view.index.byId.get(siege.territory);
        const order = (player) => (player.winner ? 0 : player.result === 'outrun' ? 1 : player.answered ? 2 : 3);
        const fighters = [...siege.participants].sort((a, b) => order(a) - order(b) || (a.answer_ms ?? Infinity) - (b.answer_ms ?? Infinity));
        const winner = fighters.find(player => player.winner) || null;
        const meWon = winner && fighterName(view, winner) === 'ty';
        const outcome = !winner ? 'Nikdo neodpověděl správně, útok je odražen.'
            : siege.outcome === 'repel' ? (meWon ? 'Útok je odražen, území i věž zůstávají tvoje.' : `Obrana vyšla: ${fighterName(view, winner)} útok odráží.`)
            : siege.outcome === 'breach' ? (meWon ? 'Vyhráváš: opevnění je pobořené.' : `Vyhrává ${fighterName(view, winner)}: opevnění je pobořené.`)
                : meWon ? 'Vyhráváš a území je tvoje.' : `Vyhrává ${fighterName(view, winner)} a získává území.`;
        const label = (player) => (player.winner ? `<span class="flex items-center gap-0.5 text-amber-700 dark:text-gold-300"><i data-lucide="crown" class="h-3.5 w-3.5"></i>vítězství${player.answer_ms !== null && player.answer_ms !== undefined ? ` · ${seconds(player.answer_ms)}` : ''}</span>`
            : player.result === 'outrun' ? `<span class="text-slate-600 dark:text-slate-300">správně, pomaleji${player.answer_ms !== null && player.answer_ms !== undefined ? ` · ${seconds(player.answer_ms)}` : ''}</span>`
                : `<span class="text-rose-700 dark:text-rose-300">${player.answered ? 'špatně' : 'bez odpovědi'}</span>`);
        return `<div class="cq-sheet cq-sheet-in rounded-t-2xl p-2.5 pb-3" role="dialog" aria-label="Výsledek bitvy">
            <div class="flex items-start gap-2"><div class="min-w-0 flex-1"><span class="block text-[11.5px] font-black uppercase tracking-wider text-amber-900 dark:text-amber-200">Výsledek bitvy</span>
                <h2 class="wrap-anywhere text-[17px] font-black leading-tight text-slate-900 dark:text-white">${esc(item ? item.n : '')}</h2></div>
                <button type="button" data-cq="sheet-close" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400" aria-label="Zavřít"><i data-lucide="x" class="h-5 w-5"></i></button></div>
            <p class="mt-1 text-[13px] font-bold leading-snug text-slate-700 dark:text-slate-200">${esc(outcome)}</p>
            <ol class="cq-ledger mt-1.5 flex flex-col gap-0.5 rounded-xl px-2 py-1.5 text-[12.5px] font-bold">${fighters.map(player => `<li class="flex items-center gap-1.5" data-cq-result-player="${esc(player.id)}">${fighterFlag(view, player, 'h-4 w-5')}<span class="min-w-0 wrap-anywhere">${esc(fighterName(view, player))}</span>${halfBadge(player)}<span class="flex-1"></span><span class="shrink-0">${label(player)}</span></li>`).join('')}</ol>
        </div>`;
    };
    // Bitvy, do kterých se můžu přidat (nebo se do své vrátit), jako štítky dole na mapě; klepnutí otevře list území s oknem bitvy
    const siegeChipsHtml = (view, { offset = 0, now = Date.now() } = {}) => [...view.sieges.values()]
        .filter(siege => (siege.mine && !siege.answered) || ((siege.can_join || siege.can_defend) && !siege.mine && (localTime(siege.can_defend && siege.defend_until ? siege.defend_until : siege.join_until, offset) || 0) > now))
        .slice(0, 2).map(siege => {
            const item = view.index.byId.get(siege.territory);
            const until = siege.mine ? localTime(siege.deadline, offset) : localTime(siege.can_defend && siege.defend_until ? siege.defend_until : siege.join_until, offset);
            return `<button type="button" data-cq-siege-open="${esc(siege.territory)}" class="cq-siege-chip pointer-events-auto flex max-w-full items-center gap-1.5 rounded-full py-1 pl-2 pr-2.5 text-[12.5px] font-black">
                <i data-lucide="${siege.can_defend && !siege.mine ? 'shield-check' : 'swords'}" class="h-4 w-4 shrink-0"></i><span class="min-w-0 wrap-anywhere">${esc(siege.mine ? 'Vrátit se do bitvy' : siege.can_defend ? `Bránit: ${item.n}` : `Bitva o ${accusativeOf(item)}`)}</span>
                ${until !== null ? `<span class="shrink-0 tabular-nums opacity-80" data-cq-until="${until}">${clockText(until - now)}</span>` : ''}</button>`;
        }).join('');
    // --- Další kolo (blok 26): když všichni odehrají své tahy, okno s hráči a políčky; kdo chce další kolo hned, má fajfku. Až ji mají
    // všichni, server spustí odpočet 10 s (round.next_at) a pak další kolo. round = { period, started_at, ends_at, done, ready: [id],
    // next_at, can_ready } z conquest_state a conquest_pulse; offset = čas serveru − čas zařízení
    const ROUND_COUNTDOWN = 10;
    const roundHtml = (view, round, { avatar = null, now = Date.now(), offset = 0 } = {}) => {
        const ready = new Set(round.ready || []);
        const players = [...view.players].sort((a, b) => a.seat - b.seat);
        const count = players.filter(player => ready.has(player.id)).length;
        const mine = Boolean(view.me && ready.has(view.me.id));
        const next = localTime(round.next_at, offset);
        const ends = localTime(round.ends_at, offset);
        const people = `<ul class="cq-round-players grid ${players.length > 4 ? 'grid-cols-4' : `grid-cols-${Math.max(2, players.length)}`} gap-1.5" aria-label="Hráči">${players.map(player => {
            const on = ready.has(player.id) || next !== null;
            return `<li class="flex min-w-0 flex-col items-center gap-0.5" data-cq-round-player="${esc(player.id)}">
                <span class="relative">${avatarFn(avatar)(player, 'h-11 w-11 text-xl')}<span class="absolute -bottom-1 -left-1">${pennantSvg(player.flag_color, player.emblem, 'h-3.5 w-[1.15rem]')}</span>
                    <span class="cq-tick ${on ? 'cq-tick-on' : 'cq-tick-off'} absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-md" aria-label="${on ? 'chce další kolo' : 'zatím ne'}">${on ? '<i data-lucide="check" class="h-3.5 w-3.5"></i>' : ''}</span></span>
                <span class="max-w-full wrap-anywhere text-[11.5px] font-black leading-tight">${esc(player.me ? 'Ty' : player.display_name || 'Hráč')}</span></li>`;
        }).join('')}</ul>`;
        if (next !== null) {
            const left = Math.max(0, Math.ceil((next - now) / 1000));
            return `<div class="cq-round-card cq-round-in flex w-full max-w-[20rem] flex-col items-center gap-2 rounded-2xl p-3 text-center" role="dialog" aria-label="Další kolo">
                <span class="cq-ledger-title text-[16px]">Další kolo začíná</span>
                <span class="cq-countdown relative flex h-28 w-28 items-center justify-center" aria-live="polite">
                    <svg viewBox="0 0 100 100" class="absolute inset-0 h-full w-full" aria-hidden="true"><circle cx="50" cy="50" r="44" class="cq-count-track"/><circle cx="50" cy="50" r="44" pathLength="100" class="cq-count-ring" data-cq-count-ring/></svg>
                    <span class="cq-count-num relative" data-cq-count data-cq-count-at="${next}">${Math.min(ROUND_COUNTDOWN, left)}</span></span>
                ${people}</div>`;
        }
        return `<div class="cq-round-card cq-round-in relative flex w-full max-w-[20rem] flex-col gap-2 rounded-2xl p-3" role="dialog" aria-label="Kolo dohráno">
            <button type="button" data-cq="round-close" class="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-xl text-amber-900/70 dark:text-gold-200/70" aria-label="Zavřít"><i data-lucide="x" class="h-5 w-5"></i></button>
            <div class="flex flex-col items-center gap-0.5 px-8 text-center"><span class="cq-ledger-title text-[17px]">Kolo ${round.period + 1} dohráno</span>
                <span class="text-[12.5px] font-semibold leading-snug text-amber-950/75 dark:text-gold-100/75">Všichni odehráli své tahy. Až budou fajfky u všech, další kolo začne za ${ROUND_COUNTDOWN} s.</span></div>
            ${people}
            ${round.can_ready === false && !mine ? '' : mine ? `<div class="flex flex-col items-center gap-1"><span class="cq-round-wait flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-[14px] font-black"><i data-lucide="hourglass" class="h-4 w-4"></i>Čekáš na ostatní · ${count}/${players.length}</span>
                <button type="button" data-cq="round-unready" class="cq-form-link px-2 py-1">Ještě ne</button></div>`
                : `<button type="button" data-cq="round-ready" class="${GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="check" class="h-5 w-5"></i> Chci další kolo</button>`}
            ${extraOfferHtml(view, 'cq-extra-offer-round')}
            ${ends !== null ? `<span class="text-center text-[11.5px] font-semibold text-amber-950/60 dark:text-gold-100/60">Jinak začne samo za <span class="tabular-nums" data-cq-until="${ends}">${clockText(ends - now)}</span></span>` : ''}
        </div>`;
    };
    // Štítek na mapě po zavření okna: Další kolo? (kolik hráčů už chce)
    const roundChipHtml = (view, round) => {
        if (!round || !round.done || round.next_at || round.last) return '';
        const ready = new Set(round.ready || []);
        return `<button type="button" data-cq="round-open" class="cq-siege-chip cq-round-chip pointer-events-auto flex max-w-full items-center gap-1.5 rounded-full py-1 pl-2 pr-2.5 text-[12.5px] font-black"><i data-lucide="repeat" class="h-4 w-4 shrink-0"></i><span class="min-w-0 wrap-anywhere">Další kolo?</span><span class="shrink-0 tabular-nums opacity-80">${view.players.filter(player => ready.has(player.id)).length}/${view.players.length}</span></button>`;
    };
    // Otázka Mudrlanta na pergamenu: záhlaví s tahem a hvězdami, otázka, rámeček s popisem, fakty nebo obrázkem a štítkem druhu, pod ním
    // čtyři možnosti ve dvou sloupcích; po odpovědi správná možnost. Popis a fakta: list je vysoký podle obsahu (krátký popis = list
    // dole, nad ním je vidět mapa), nejvýš přes celou obrazovku hry, delší text se pak posouvá ve svém rámečku. Obrázek: celá obrazovka.
    const fullQuestionHtml = (question, { title, answered, kind, right = null, battle = null, view = null, fifty = null, gone = new Set(), fresh = false, photos = {} }) => {
        const content = question.content;
        const type = content.type ? `<span class="cq-qtype mb-1.5 inline-flex max-w-full items-center gap-1 rounded-lg px-2 py-0.5 text-[11.5px] font-black"><i data-lucide="tag" class="h-3.5 w-3.5 shrink-0"></i><span class="wrap-anywhere">${esc(content.type)}</span></span>` : '';
        // Rozlišující údaj (content.clue) je první fakt seznamu
        const clueCount = (content.clue || []).length;
        const facts = (list, marked = false) => `<dl class="flex flex-col gap-1" aria-label="Fakta">${list.map((fact, i) => `<div${marked && i < clueCount ? ' data-cq-clue' : ''} class="cq-fact flex items-baseline gap-2 rounded-lg px-2 py-1"><dt class="w-[36%] shrink-0 text-[11px] font-black uppercase leading-tight tracking-wide text-amber-900/80 dark:text-gold-200/80">${esc(fact.label)}</dt><dd class="min-w-0 break-words text-[14px] font-bold leading-snug text-slate-900 dark:text-white">${esc(fact.value)}</dd></div>`).join('')}</dl>`;
        let body;
        if (content.image) {
            body = `<div class="cq-qimg relative min-h-0 flex-1 overflow-hidden rounded-xl">${photoImg('content', (photos || {}).content, 'absolute inset-0 h-full w-full object-contain', 'Obrázek k otázce')}${content.type ? `<div class="absolute left-1.5 top-1.5 max-w-[80%]">${type}</div>` : ''}</div>`;
        } else if (content.text) {
            body = `<div data-cq-qtext class="min-h-0 overflow-y-auto overscroll-contain px-3 py-2.5">${type ? `<div>${type}</div>` : ''}<p class="text-[15px] font-medium italic leading-snug text-slate-800 dark:text-slate-100">„${esc(content.text)}“</p>${content.facts || content.clue ? `<div class="mt-2">${facts([...(content.clue || []), ...(content.facts || [])], true)}</div>` : ''}</div>`;
        } else {
            body = `<div class="flex min-h-0 flex-col overflow-y-auto overscroll-contain px-2.5 py-2">${type ? `<div>${type}</div>` : ''}${facts([...(content.clue || []), ...(content.facts || [])], true)}</div>`;
        }
        const options = question.choices.map((choice, i) => `<button type="button" data-cq-answer="${i}" ${answered !== null || gone.has(i) ? 'disabled' : ''}${gone.has(i) ? ' data-cq-gone' : ''} class="cq-choice${choiceState(i, answered, right)}${goneState(i, gone, fresh)} flex min-h-[3rem] min-w-0 items-center justify-center break-words rounded-xl px-2 py-1 text-center text-[13.5px] font-bold leading-tight text-slate-800 short:min-h-[2.75rem] dark:text-slate-100">${esc(choice.label)}</button>`).join('');
        const solved = right !== null ? question.choices[right] : null;
        const fortify = kind !== 'attack';
        const icon = kind === 'tower' ? 'eye' : kind === 'mine' ? 'pickaxe' : fortify ? 'castle' : 'swords';
        const after = answered === null || (!solved && answered !== -1) ? '' : `<p class="mt-1.5 shrink-0 text-center text-[12.5px] font-bold text-slate-600 dark:text-slate-300">${answered === -1 ? `Čas vypršel.${solved ? ` Správně: ${esc(solved.label)}` : ''}` : right === answered ? 'Správně!' : `Správně: ${esc(solved.label)}`}</p>`;
        const tall = Boolean(content.image);
        return `<div data-cq-full class="cq-sheet cq-qfull${answered === null ? ' cq-sheet-in' : ''} pointer-events-auto relative flex ${tall ? 'h-full' : 'max-h-full'} flex-col rounded-t-2xl p-2.5 pb-3 short:p-2" role="dialog" aria-label="Otázka">
            ${battle ? joinedSlot('top-11') : ''}
            <div class="flex shrink-0 items-center gap-2"><span class="cq-tone cq-tone-${fortify ? 'fortify' : 'capture'} flex h-7 w-7 shrink-0 items-center justify-center rounded-full"><i data-lucide="${icon}" class="h-4 w-4"></i></span>
                <h2 class="cq-ledger-title min-w-0 flex-1 wrap-anywhere">${esc(title)}</h2>${fiftyButtonHtml(fifty)}${starsHtml(question.difficulty)}</div>
            ${battleBarHtml(battle, view)}
            <p class="mt-1.5 shrink-0 text-[16px] font-black leading-snug text-slate-900 dark:text-white">${esc(question.prompt)}</p>
            <div class="cq-qbox mt-1.5 flex min-h-0 ${tall ? 'flex-1' : 'shrink'} flex-col overflow-hidden rounded-xl">${body}</div>
            <div class="mt-2 grid shrink-0 grid-cols-2 gap-1.5">${options}</div>
            ${after}
        </div>`;
    };

    // Kronika tažení (okno)
    const feedHtml = (items, { avatarHtml = null } = {}) => {
        if (!items.length) return '<p class="py-4 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">Zatím se nic nestalo.</p>';
        const TONES = { capture: 'text-rose-700 dark:text-rose-300', breach: 'text-orange-700 dark:text-orange-300', fortify: 'text-emerald-700 dark:text-emerald-300', defend: 'text-sky-700 dark:text-sky-300', gold: 'text-amber-700 dark:text-amber-300', revive: 'text-orange-600 dark:text-orange-300', neutral: 'text-slate-600 dark:text-slate-300' };
        return `<ol class="flex flex-col gap-1">${items.map(item => `<li class="flex items-center gap-2 rounded-xl bg-white px-2 py-1.5 shadow-sm dark:bg-slate-800">
            <i data-lucide="${item.icon}" class="h-4 w-4 shrink-0 ${TONES[item.tone] || ''}"></i>
            <span class="min-w-0 flex-1"><span class="block wrap-anywhere text-[13px] font-black leading-tight text-slate-800 dark:text-slate-100">${esc(item.title)}: ${esc(item.text)}</span>
            <span class="flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">${item.actor ? `${esc(item.actor.me ? 'ty' : item.actor.display_name)}${botBadgeHtml(item.actor.bot, { short: true })}${pennantSvg(item.actor.flag_color, item.actor.emblem, 'h-3 w-4')}` : ''}${item.victim && item.victim !== item.actor ? ` · dosud ${esc(item.victim.me ? 'ty' : item.victim.display_name)}` : ''}${item.at ? ` · ${esc(clock(item.at))}` : ''}</span></span></li>`).join('')}</ol>`;
    };
    const clock = (at) => {
        const time = parseTime(at);
        if (time === null) return '';
        try { return new Intl.DateTimeFormat('cs-CZ', { timeZone: 'Europe/Prague', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(time)); } catch (e) { return new Date(time).toISOString().slice(5, 16).replace('T', ' '); }
    };

    // Výsledek: stupně vítězů a celé pořadí
    // Výsledek ve stylu map: stupně vítězů jako kamenné podstavce s praporci na žerdích (vítěz s vavřínovým věncem), odměna jako zlatá
    // pečeť, celé pořadí v kartě jako ve hře (medaile, území, regiony, podíl na mapě, body) a pravidla bodování
    const ROMAN = ['I', 'II', 'III'];
    const LAUREL = (() => {
        const leaves = [];
        for (let side = -1; side <= 1; side += 2) {
            for (let i = 0; i < 7; i++) {
                const angle = (200 - i * 22) * Math.PI / 180;
                const x = 30 + side * 24 * Math.cos(angle), y = 30 + 24 * Math.sin(angle) * -1;
                const rotate = side * (i * 22 - 70);
                leaves.push(`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5.2" ry="2.4" transform="rotate(${rotate.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`);
            }
        }
        return `<svg viewBox="0 0 60 60" class="cq-laurel" aria-hidden="true" focusable="false"><path d="M12 46Q30 58 48 46" fill="none" stroke-width="2"/><g>${leaves.join('')}</g></svg>`;
    })();
    const resultHtml = (view, { reward = null, item } = {}) => {
        const podium = [1, 0, 2].map(i => view.ranking[i]).map((player, slot) => {
            if (!player) return '<span class="flex-1"></span>';
            const height = ['h-14 short:h-10', 'h-[4.75rem] short:h-[3.25rem]', 'h-10 short:h-8'][slot];
            const first = player.place === 1;
            const flag = `<span class="relative flex h-16 w-16 items-end justify-center">${first ? (ART.laurel ? `<img src="${artUrl(ART.laurel)}" alt="" class="cq-laurel-art">` : LAUREL) : ''}<svg viewBox="0 0 40 52" class="relative h-14 w-11" aria-hidden="true" focusable="false"><path d="M4 2V50" stroke="#4a2f16" stroke-width="2.4" stroke-linecap="round"/><circle cx="4" cy="2.5" r="2.4" fill="#d69725" stroke="#7a461b" stroke-width="0.8"/><g class="cq-wave" transform="translate(5 4) scale(1.05)">${pennantGroup(player.flag_color, player.emblem)}</g></svg></span>`;
            return `<div class="cq-podium-step flex min-w-0 flex-1 flex-col items-center" data-place="${player.place}">${flag}
                <span class="cq-ledger-title max-w-full wrap-anywhere text-[13px]">${esc(player.me ? 'Ty' : player.display_name || 'Hráč')}</span>
                <span class="text-[11px] font-black text-amber-900/80 dark:text-gold-200/80">${esc(pointsWord(player.score))}</span>
                <span class="cq-pedestal cq-pedestal-${player.place <= 3 ? player.place : 'x'} mt-0.5 flex w-full ${height} items-start justify-center rounded-t-lg pt-1">${player.place <= 3 ? ROMAN[player.place - 1] : player.place}</span></div>`;
        }).join('');
        // Odměna, nebo proč ji hra nedala
        const prize = Odmena.cardHtml(reward, { seal: sealSvg('zluta', 'koruna', 'h-11 w-11 shrink-0'), place: view.me ? (view.ranking.find(player => player.me) || {}).place : null, players: view.ranking.length, item });
        // (na nízkém displeji nižší stupně a bez pravidel bodování, která jsou v nápovědě: celý list se vejde bez posouvání i s odměnou do Hnízda)
        return `<div class="flex flex-col gap-2 short:gap-1.5" data-cq-result>
            <div class="cq-podium flex items-end gap-1.5 px-1 pt-1">${podium}</div>
            ${prize}
            <section class="cq-ledger rounded-2xl px-2 pb-1.5 pt-1" aria-label="Konečné pořadí">${playersStripHtml(view)}</section>
            <p class="px-1 short:hidden text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Body: 1 za každé území (s dolem 2) a ${REGION_POINTS} za celý region. Při shodě vyhrává, kdo svých bodů dosáhl dřív, pak víc vyhraných bitev.</p>
            <button type="button" data-cq="replay" class="${GOLD_BUTTON} w-full py-2.5 text-[15px]"><i data-lucide="repeat" class="h-5 w-5"></i> Přehrát celé tažení</button></div>`;
    };

    // Jak se hraje (okno)
    // Jak se hraje: šest záložek (každá se vejde na 360×640 bez posouvání), dole tlačítko na další záložku
    // Návod „Jak se hraje Dobývání“: jen to, co hráč potřebuje ke hře, souvislými krátkými větami (o odměnách jediná věta na konci záložky Body)
    const HELP_TABS = [['zaklady', 'Základy'], ['utok', 'Útok'], ['stavby', 'Stavby'], ['konec', 'Body'], ['pomucky', 'Pomůcky']];
    const HELP_PAGES = {
        zaklady: [
            'Cílem je mít na konci hry co nejvíc bodů. Body dostaneš za území, která na konci hry držíš.',
            'Každý hráč začíná s jedním domovským územím, na kterém stojí jeho hrad. Ostatní území jsou na začátku volná.',
            'Hra se hraje na kola. V každém kole máš několik tahů. Kolik ti jich zbývá, ukazuje počítadlo s meči nahoře.',
            'Jeden tah je vždy jedna otázka. Tahem můžeš zaútočit, postavit stavbu, nebo bránit své území.',
            'Nevyužité tahy na konci kola propadnou. Když všichni dohrají dřív, klepnete na „Chci další kolo“ a další kolo začne hned.',
            'Na volná místa ve hře jde přidat boty. Přidává je správce lobby: ten, kdo hru založil, v rychlé hře ten, kdo je v lobby nejdéle. Ve hře na den boti od 23 do 7 hodin spí.'
        ],
        utok: [
            'Zaútočit můžeš jen na území, které sousedí s některým tvým územím. Sousední jsou i území spojená tečkovanou cestou přes moře.',
            'Klepni na území a pak na „Zaútočit“. Dostaneš otázku, která se většinou týká právě toho území.',
            'Do bitvy se může přidat každý, kdo s územím také sousedí, ale jen dokud někdo z útočníků neodpověděl. Všichni dostanou stejnou otázku a na odpověď mají 60 sekund.',
            'Území získá ten, kdo odpoví správně a nejrychleji. Kdo odpoví správně, ale pomaleji, nezíská nic a tah ztratí.',
            'Když má území opevnění, vyhraná bitva ho jen o jeden stupeň zbourá. Území dobudeš teprve tehdy, až opevnění zmizí úplně.'
        ],
        stavby: [
            'Na svém území můžeš za jeden tah postavit jednu stavbu: palisádu, strážní věž, nebo důl. Na území, o které se právě bojuje, stavět nejde.',
            'Palisáda je opevnění a později ji můžeš zvýšit na hradbu. Útočník pak potřebuje víc vyhraných bitev. Domovský hrad můžeš opevnit až na pevnost.',
            'Strážní věž ti dovolí bránit území odkudkoli, když máš hru otevřenou. Při útoku klepni na „Bránit“. V rychlé hře na to máš 15 sekund, jinak 30. Když odpovíš správně a nejrychleji, útok odrazíš. Když vyhraje útočník, věž zmizí.',
            'Důl území nebrání, ale na konci hry má území s dolem 2 body místo 1. Když území s dolem někdo dobude, důl mu zůstane.',
            'Kdo přijde o domovský hrad, má v příštím kole o jeden tah méně. Domov se proto vyplatí opevnit.'
        ],
        konec: [
            'Za každé území, které na konci hry držíš, dostaneš 1 bod. Území s dolem má 2 body.',
            `Území patří do regionů. Když držíš celý region, má zlatý okraj, přidá ti tah v každém kole a na konci hry ${REGION_POINTS} body.`,
            'Tah navíc dostaneš hned za dobytí území s truhlou. Za dobytí domovského hradu soupeře máš o tah víc v příštím kole. Pevnost na tvém domovském hradu ti přidá tah v každém kole.',
            'Hra končí po nastaveném čase, nebo dřív, když všichni dohrají poslední kolo. Při shodě vyhraje, kdo bodů dosáhl dřív, a pak víc vyhraných bitev.',
            'Když přijdeš o všechna území, vrátí tě do hry pomůcka Ankh vzkříšení, nebo výhra v bitvě, ve které už jsi. Jinak hru jen sleduješ, nebo ji můžeš opustit.',
            'První tři místa nosí peříčka a věci do Hnízda, nejvýš 3× denně. Poslední místo nic nenosí.'
        ],
        pomucky: [
            'Pomůcky máš v zásobě a kolik jich máš, ukazuje rozcestník Dobývání. Tah navíc a 50/50 jdou v jedné hře použít jen jednou.',
            'Tah navíc ti dá v tomto kole o jeden tah víc. Nabídne se sám, když ti tahy dojdou. V posledním kole hry ho použít nejde.',
            '50/50 odebere u otázky se čtyřmi možnostmi dvě špatné odpovědi. Použiješ ho tlačítkem ½ u otázky, i v bitvě.',
            'Ankh vzkříšení se nabídne, když přijdeš o všechna území. Vybereš si volné nebo neopevněné území, dostaneš ho a hraješ dál. Prvních 60 sekund na něj nikdo nemůže zaútočit.'
        ]
    };
    const helpHtml = (tab = 'zaklady') => {
        const current = HELP_PAGES[tab] ? tab : 'zaklady';
        const index = HELP_TABS.findIndex(([id]) => id === current);
        const next = HELP_TABS[index + 1];
        return `<div data-cq-help="${current}" class="flex flex-col gap-2.5">
            <div role="tablist" class="grid grid-cols-5 gap-0.5 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">${HELP_TABS.map(([id, label]) => `<button type="button" role="tab" aria-selected="${id === current}" data-cq-help-tab="${id}" class="flex min-h-[2.5rem] min-w-0 items-center justify-center rounded-xl px-0 text-[11px] font-black tracking-tight ${id === current ? 'btn-3d bg-brand-700 text-white' : 'text-slate-600 dark:text-slate-300'}">${label}</button>`).join('')}</div>
            <div class="flex flex-col gap-2 text-[13px] leading-snug text-slate-700 dark:text-slate-200">${HELP_PAGES[current].map(text => `<p>${text}</p>`).join('')}</div>
            ${next ? `<button type="button" data-cq-help-tab="${next[0]}" class="${LIGHT_BUTTON} w-full">Dál: ${next[1]} <i data-lucide="chevron-right" class="h-4 w-4"></i></button>` : ''}
        </div>`;
    };

    return {
        ART, MAPS, MAP_BY_ID, DURATIONS, PERIODS, PERIOD_MINUTES, LENGTHS, TEMPOS, tempoOf, defaultMinutes, minutesLabel, gameMinutes, roundLabel, MIN_PLAYERS, MAX_PLAYERS, MAX_ACTIONS, MAX_GAMES, MAX_OWN_LOBBIES, REGION_POINTS, LEVELS, REWARD_XP, BOT_LEVELS, BOT_BY_ID, BOT_ART, botXpShare, botBadgeHtml, botCounts, botLevelsOf, botsSummary, botsDialogHtml,
        COLORS, COLOR_BY_ID, EMBLEMS, EMBLEM_BY_ID, RARE_EMBLEMS, RARE_EMBLEM_BY_ID, PATTERNS, PATTERN_BY_ID, patternOf, emblemArtUrl, patternUrl, colorOf, emblemOf,
        CASTLE_SETS, CASTLE_SET_BY_ID, castleSetOf, castlesOn, castleAllowed, castlePreviewSvg, territoryCastleSvg, BUILDING_ART, ICON_SCALE,
        // Stavby a ozdoby (blok 41)
        BUILD_OPTIONS, BUILDING_KINDS, BUILDING_NAMES, MINE_POINTS, DEFEND_TEXT, setIcon, territoryIcon, ruinsOf, monumentOf, buildHtml,
        buildingUrl, buildingTileKey, buildingFactors, lookItem, lookOwned, emblemAllowed, patternAllowed, lookProgress, lookHowText, lookNews, lookNewsArt, fillSwatchSvg, patternTintRows, tileKey, COLORED_PATTERNS, inkOf, isLight, emblemInk, luminance, maxLevel, rewardFor,
        durationLabel, periodLabel, actionsLabel, timeLeft, movesWord, pointsWord, playersWord, territoriesWord, regionsWord, nextPeriodAt, agoLabel, periodLine, roundsInfo, roundsText, roundsHtml,
        budgetTitle, budgetInnerHtml, periodStartText, PENALTY_TEXT,
        indexMap, parseRings, pointInRings, spansAt, labelSpot, labelMax, labelAt, labelFit, project, territoryAt, isAdjacent, viewOf, rank, sourcesFor, actionsFor,
        // Pomůcky (blok 30)
        ITEMS, ITEM_IDS, itemIdsFor, fiftyAllowed, fiftyPick, stockText, stockLabel, grantNews, itemSealHtml, itemsStripHtml, itemsDialogHtml, extraConfirmHtml, extraReady, extraOfferHtml,
        extraChipHtml, fiftyButtonHtml, halfBadge,
        // Ankh vzkříšení (blok 39)
        reviveOn, outOfGame, shieldLeft, shieldSeconds, reviveWhy, reviveTargets, reviveOfferHtml, reviveBarHtml, reviveLayerHtml, reviveChipHtml, reviveRowHtml, gameOut, movesLeft,
        buildQuestion, prepareQuestion, completeQuestion, isFullQuestion, moveTitle, accusativeOf, ROUND_TIMEOUT, formPlan, FORM_IDS, GROUPS, RELATIONAL_CAP, MUDRLANT_IDS, nearDuplicate,
        answerKey, familyPlan, kindsFor, placesOf, poolsOf, formsOf, FAMILY_IDS, FAMILY_DOMAIN, DOMAINS, FAMILY_CAP, flagUrl, flagFallback, THUMB, feedItems, replaySteps, capturedWord, hatchPattern, levelIcon, iconMarkup,
        robotOf, defeatedRobots, pennantSvg, pennantGroup, emblemSvg, sealSvg, mapSvg, thumbSvg, marksFor, clockText, localTime, roundHtml, roundChipHtml, ROUND_COUNTDOWN, fastPeriod, battleWaitHtml, battleResultHtml, joinedHtml, fightersHtml, siegeChipsHtml, RISK_TEXT, homeCardHtml, homeTile, hubHtml, mineHtml, FINISHED_PAGE, botFaceHtml, lobbyHtml, createHtml, lookHtml, lobbyDetailHtml,
        gameScreenHtml, playersStripHtml, recentHtml, sheetHtml, devBarHtml, questionHtml, feedHtml, resultHtml, helpHtml, HELP_TABS, mapTitle, paramChips,
        // Pozvánky přátel (blok 24)
        friendsPickerHtml, inviteCardHtml, inviteLine, invitePromptHtml
    };
});

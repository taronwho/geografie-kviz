// Zvuky Hnízda (oddíl 96): jaký hlas nebo zvuk pohybu má který tvor, které soubory zvuky/ Hnízdo má a kdy zazní. Přehrává je sound.js
// přes zvuky.js (FILES odtud). Soubory se stahují po částech: základ při otevření Hnízda, hlas jen u tvora, který je na obrazovce.
// Než je soubor stažený, zazní dosavadní tón (tone). Vypnuté zvuky v nastavení vypnou i tyhle (sound.js).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestHlasy = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Hlas druhu zvuky/hlas-<druh>.mp3: [hlasitost, délka v sekundách]. Hlasitosti srovnávají nahrávky na stejnou úroveň
    const HLASY = {
        sycek: [0.4, 0.9], pustik: [0.49, 2.6], palena: [0.34, 2.3], kalous: [0.55, 2.3], pustovka: [0.33, 1.3], vyrecek: [0.55, 1.7],
        kulisek: [0.39, 1.6], kralici: [0.59, 2.4], virginsky: [0.57, 3.1], brylaty: [0.67, 3.2], americky: [0.4, 1.5], rousny: [0.57, 2],
        belavy: [0.57, 1.5], krahujova: [0.52, 1.8], snezna: [0.75, 2.8], bradaty: [0.47, 1.3], vyr: [0.55, 0.8], blakiston: [0.64, 1.7],
        trpaslici: [0.45, 1.4], sykora: [0.39, 1], kos: [0.59, 3.2], vrabec: [0.62, 1.9], cap: [0.48, 2.4], vlastovka: [0.49, 2.3],
        kachna: [0.58, 2.5], cervenka: [0.43, 2.4], stehlik: [0.41, 1.6], sojka: [0.3, 1.9], straka: [0.3, 1], strakapoud: [0.39, 0.8],
        holub: [0.51, 2], brhlik: [0.7, 1.6], postolka: [0.46, 1.9], havran: [0.36, 2.7], lednacek: [0.75, 2.1], tukan: [0.65, 2],
        plamenak: [0.57, 2.1], papuchalk: [0.39, 3.1], kivi: [0.35, 3.8], pav: [0.42, 3.2], kolibrik: [0.39, 1.7], husa: [0.5, 2.1],
        labut: [0.72, 2.2], pelikan: [0.45, 2.4], kakadu: [0.31, 2.8], ara: [0.66, 2.2], krkavec: [0.49, 1.7], alkoun: [0.33, 1.6],
        drozd: [0.46, 2.5], cetie: [0.35, 2.5], emu: [0.57, 2.5], tinama: [0.57, 2.1], sokol: [0.29, 3.1], kulik: [0.51, 2],
        vlhovec: [0.64, 1.4], tucnak: [0.37, 1], albatros: [0.45, 2.9], slepice: [0.64, 1.9], pstros: [0.6, 3], hyl: [0.55, 2.7],
        dracek: [0.42, 1.9], fenix: [0.3, 2.2], robot: [0.4, 1.6], raptor: [0.51, 2], pterodaktyl: [0.53, 1.3], noh: [0.35, 2],
        hipogryf: [0.52, 2], krtnik: [0.71, 1.5], naga: [0.64, 2.2], salamandra: [0.75, 1.8], kokatrice: [0.35, 2.2], wyverna: [0.75, 1],
        amfisbaena: [0.34, 2], garuda: [0.36, 1.5], aruna: [0.4, 1.9], cikavac: [0.37, 1.9], lochneska: [0.75, 1.8],
        jednorozec: [0.48, 1.7], yatagarasu: [0.41, 2.2], triceratops: [0.71, 2.6], stegosaurus: [0.54, 2.1], brachiosaurus: [0.57, 2.1],
        archaeopteryx: [0.32, 2.1], tesarik: [0.57, 1.7], jezura: [0.64, 2.1], strasna: [0.3, 2.9], dvoubarva: [0.3, 1.7],
        barvirska: [0.38, 2.2], trojbarva: [0.48, 1.9], rohatka: [0.43, 1.8]
    };
    // Tvorové bez hlasu mají společný zvuk pohybu zvuky/pohyb-<skupina>.mp3: [hlasitost, délka, druhy]
    const POHYB = {
        listi: [0.75, 1.5, 'jesterka chameleon zelvicka'],
        plizeni: [0.75, 1.7, 'snek mlok'],
        cupitani: [0.75, 1.4, 'tarantule rumenice gekon leguan'],
        vazka: [0.64, 1, 'vazka'],
        kridla: [0.75, 1.1, 'svetluska beruska motyl'],
        brouk: [0.49, 1.4, 'rohac golias cheprer'],
        bublinky: [0.75, 1.3, 'axolotl chobotnice konik krevetka'],
        splouch: [0.75, 0.8, 'kareta koi ptakopysk'],
        syceni: [0.46, 1.9, 'uzovka varan agama']
    };
    // Druh bez vlastní nahrávky půjčuje hlas jiného druhu (není to jeho skutečný hlas a nikde se tak neuvádí): dudek volá hluboké měkké
    // „hup hup hup“, nejblíž mu je krátké houkání puštíka bělavého
    // Hydra má hluboký vodní hlas Lochnesky, bazilišek hlas Nágy: podobní bájní tvorové
    const PUJCENE = { dudek: 'belavy', vlha: 'lednacek', hydra: 'lochneska', bazilisek: 'naga', rosnicka: 'dvoubarva',
        // Ohnivák volá jako páv, čínský drak hluboce jako wyverna, Bennu jako plameňák, dodo jako holub (jeho příbuzný), papírový ptáček tence jako stehlík
        ohnivak: 'pav', cinskydrak: 'wyverna', bennu: 'plamenak', dodo: 'holub', origami: 'stehlik', modrinka: 'sykora',
        // Pchan-ku bručí hluboce jako triceratops, Velký Kejhal kejhá jako husa
        pchanku: 'triceratops', kejhal: 'husa', penkava: 'stehlik', parukarka: 'sykora',
        // Alkoun tlustozobý má hlas svého nejbližšího příbuzného, mandarinka tichý hlas kachny, kvesal měkce houká, mandelík drsně volá jako sojka
        tlustozoby: 'alkoun', mandarinka: 'kachna', kvesal: 'belavy', mandelik: 'sojka', mlynarik: 'sykora', zvonek: 'stehlik', cizek: 'stehlik', dlask: 'stehlik', krivka: 'stehlik', brkoslav: 'drozd', kralicek: 'sykora', kane: 'postolka', orel: 'postolka', zluva: 'kos', spacek: 'stehlik', strizlik: 'cetie' };
    // Zvuky dějů: tone = tón ze sound.js, než se soubor stáhne (null = ticho), gain, rank a takes jako v zvuky.js, s = délka,
    // kanal = zvuky, které se navzájem nehromadí (tentýž zazní znovu, až dozní)
    const DEJE = {
        'hnizdo-krmeni': { tone: 'nest', gain: 0.75, rank: 2, kanal: 'pece', s: 2 },
        'hnizdo-piti': { tone: 'nest', gain: 0.74, rank: 2, kanal: 'pece', s: 1.6 },
        'hnizdo-koupel': { tone: 'nest', gain: 0.61, rank: 2, kanal: 'pece', s: 1.7 },
        'hnizdo-uklid': { tone: 'nest', gain: 0.44, rank: 2, kanal: 'pece', s: 2.2 },
        'hnizdo-hracka': { tone: 'nest', gain: 0.55, rank: 2, kanal: 'pece', s: 1.9 },
        'hnizdo-decka': { tone: 'nest', gain: 0.75, rank: 2, kanal: 'pece', s: 2 },
        'hnizdo-lek': { tone: 'nest', gain: 0.75, rank: 2, kanal: 'pece', s: 1.2 },
        'hnizdo-spanek': { tone: 'nest', gain: 0.55, rank: 2, kanal: 'pece', s: 3.6 },
        'hnizdo-lampa': { tone: null, gain: 0.5, rank: 1, kanal: 'lampa', s: 1.1 },
        'hnizdo-hlazeni': { tone: null, gain: 0.5, rank: 1, kanal: 'dotek', s: 2 },
        'hnizdo-kychnuti': { tone: 'nestSneeze', gain: 0.62, rank: 2, kanal: 'hlas', s: 0.7 },
        'hnizdo-kridla': { tone: 'nest', gain: 0.57, rank: 2, kanal: 'kridla', s: 1.9 },
        'hnizdo-stavba': { tone: 'nest', gain: 0.65, rank: 2, kanal: 'stavba', s: 1.9, takes: 2 },
        'hnizdo-rust': { tone: 'nestHatch', gain: 0.55, rank: 3, kanal: 'rust', s: 3.3 },
        'pirka': { tone: 'nest', gain: 0.35, rank: 2, kanal: 'pirka', s: 1.4 },
        'vejce-tuk': { tone: 'nestPet', gain: 0.75, rank: 2, kanal: 'vejce', s: 1.2 },
        'vejce-prasklina': { tone: null, gain: 0.62, rank: 2, kanal: 'vejce', s: 0.6, takes: 2, vary: true },
        'vejce-lihnuti': { tone: 'nestHatch', gain: 0.75, rank: 3, kanal: 'lihnuti', s: 3, takes: 2 },
        'vejce-lihnuti-vzacne': { tone: 'nestHatch', gain: 0.6, rank: 3, kanal: 'lihnuti', s: 3, takes: 2 },
        'vejce-lesteni': { tone: null, gain: 0.49, rank: 2, kanal: 'vejce', s: 2.4 },
        'vejce-nater': { tone: null, gain: 0.75, rank: 2, kanal: 'vejce', s: 2.4 },
        'darek-rozbal': { tone: 'badge', gain: 0.4, rank: 3, kanal: 'darek', s: 2.3 },
        'darek-padak': { tone: 'nestNotes', gain: 0.62, rank: 2, kanal: 'darek', s: 0.9 },
        'karta-otoc': { tone: 'nest', gain: 0.5, rank: 2, kanal: 'karta', s: 0.2, vary: true },
        'karta-vzacna': { tone: 'nestPet', gain: 0.32, rank: 3, kanal: 'karta', s: 2.8 },
        'balicek-otevri': { tone: 'nest', gain: 0.41, rank: 2, kanal: 'karta', s: 1.2 },
        'burza-prodej': { tone: 'nest', gain: 0.42, rank: 2, kanal: 'nakup', s: 0.8 },
        // Prostředí zážitku (nest-zazitek-ui.js), stahuje se jen k tvorovi, který takový zážitek má
        'zazitek-vitr': { tone: null, gain: 0.5, rank: 1, kanal: 'zazitek', s: 3.7 },
        'zazitek-dest': { tone: null, gain: 0.5, rank: 1, kanal: 'zazitek', s: 3.7 },
        'zazitek-louka': { tone: null, gain: 0.42, rank: 1, kanal: 'zazitek', s: 3.7 },
        'zazitek-slunce': { tone: null, gain: 0.36, rank: 1, kanal: 'zazitek', s: 3.7 }
    };
    const VSE = {
        ...DEJE,
        ...Object.fromEntries(Object.entries(HLASY).map(([sp, [gain, s]]) => [`hlas-${sp}`, { tone: null, gain, rank: 2, kanal: 'hlas', s }])),
        ...Object.fromEntries(Object.entries(POHYB).map(([id, [gain, s]]) => [`pohyb-${id}`, { tone: null, gain, rank: 2, kanal: 'hlas', s }]))
    };
    // Soubory pro zvuky.js. Náhradní tón hraje play níž, ať se pozná, jestli zazněl soubor
    const FILES = Object.fromEntries(Object.entries(VSE).map(([name, { gain, rank, takes = 1, vary = false }]) => [name, { tone: null, gain, rank, takes, vary }]));
    const SKUPINA = Object.fromEntries(Object.entries(POHYB).flatMap(([id, [, , druhy]]) => druhy.split(' ').map(sp => [sp, id])));
    // Podoba tvora (druh nebo druh~barva) → jméno jeho zvuku
    const nameOf = (look) => {
        const sp = String(look || '').split('~')[0];
        const own = PUJCENE[sp] || sp;
        return HLASY[own] ? `hlas-${own}` : SKUPINA[sp] ? `pohyb-${SKUPINA[sp]}` : '';
    };
    // Co se stáhne s otevřením Hnízda (vejce až s vejcem na obrazovce)
    const ZAKLAD = ['hnizdo', 'pirka', 'karta', 'balicek', 'burza', 'darek'];
    // Péče (nest-ui.js CARE_FX, EXTRA_FX) → zvuk. Hraní bez hračky je pohlazení
    const PECE = { feed: 'hnizdo-krmeni', drink: 'hnizdo-piti', bath: 'hnizdo-koupel', play: 'hnizdo-hracka', sleep: 'hnizdo-spanek', warm: 'hnizdo-decka', sweep: 'hnizdo-uklid', snow: 'hnizdo-uklid', cure: 'hnizdo-lek' };
    const NELETI = ['kivi', 'emu', 'pstros', 'tucnak'];
    const JINY = 0.25; // jiný zvuk na stejném kanálu smí začít nejdřív po téhle době (s)
    const JINY_HLAS = 0.8;

    // env = { sound: () => MudrlantSound nebo null, feathered: (druh) => má křídla s peřím, now: () => ms }
    const create = ({ sound, feathered = () => false, now = () => Date.now() }) => {
        const kanaly = {}; // kanál → { name, at } naposledy zahraného souboru
        const call = (name) => { const player = sound(); return player ? player.play(name) : undefined; };
        // Zvuk se nehromadí: tentýž znovu až po doznění, jiný na stejném kanálu až po krátké chvilce
        const play = (name, tone) => {
            try {
                const file = VSE[name];
                if (!file) { call(name); return; }
                const last = kanaly[file.kanal];
                const wait = !last ? 0 : last.name === name ? file.s : file.kanal === 'hlas' ? JINY_HLAS : JINY;
                if (last && now() - last.at < wait * 1000) return;
                if (call(name) !== false) { kanaly[file.kanal] = { name, at: now() }; return; }
                const spare = tone === undefined ? file.tone : tone;
                if (spare) call(spare);
            } catch (error) { /* bez zvuku */ }
        };
        const prepare = (group) => { try { const player = sound(); if (player && player.prepare) player.prepare(group); } catch (error) { /* zazní tón */ } };
        const hush = (name, fade) => { try { const player = sound(); if (player && player.hush) player.hush(name, fade); if (VSE[name]) delete kanaly[VSE[name].kanal]; } catch (error) { /* dozní sám */ } };
        const prepareVoice = (look) => { const name = nameOf(look); if (name) prepare(name); };
        // Hlas tvora (bez podoby, třeba u vejce, jen tón)
        const voice = (look, tone = 'nestPet') => { const name = nameOf(look); if (name) play(name, tone); else if (tone) play(tone); };
        // Pohlazení: šustnutí peří a hlas
        const touch = (look, tone) => { play('hnizdo-hlazeni'); voice(look, tone); };
        const care = (fx, itemId, look) => {
            if (!PECE[fx] || (fx === 'play' && !itemId)) { touch(look); return; }
            play(PECE[fx]);
            if (itemId === 'lampicka') play('hnizdo-lampa');
        };
        // Reakce na klepnutí (Nest.petReaction): tone = tón reakce, asleep = tvor spí
        const pet = (look, { id, tone, asleep = false }) => {
            if (id === 'kychnuti') play('hnizdo-kychnuti', tone);
            else if (id === 'rozespala' || asleep) play('hnizdo-spanek', tone);
            else if (id === 'kridla' && leti(look)) play('hnizdo-kridla', tone);
            else if (id === 'otravena') voice(look, tone);
            else touch(look, tone);
        };
        const leti = (look) => { const sp = String(look || '').split('~')[0]; return Boolean(sp) && feathered(sp) && !NELETI.includes(sp); };
        // Tvor se stěhuje: pták zamává křídly, ostatní se ozvou
        const move = (look) => { if (leti(look)) play('hnizdo-kridla'); else voice(look, 'nest'); };
        const hatch = (rare) => play(rare ? 'vejce-lihnuti-vzacne' : 'vejce-lihnuti');
        // Obrazovka Hnízda se vykreslila: stáhne se základ a zvuky toho, kdo je na ní vidět
        const scene = (el) => {
            ZAKLAD.forEach(prepare);
            if (!el || !el.querySelectorAll) return;
            if (el.querySelector('[data-nest-creature="egg"]')) prepare('vejce');
            new Set([...el.querySelectorAll('[data-owl]')].map(owl => nameOf(owl.dataset.owl.split('|')[0])).filter(Boolean)).forEach(prepare);
        };
        return { play, hush, prepare, prepareVoice, voice, touch, care, pet, move, hatch, scene };
    };

    return { HLASY, POHYB, PUJCENE, DEJE, VSE, FILES, ZAKLAD, PECE, NELETI, nameOf, create };
});

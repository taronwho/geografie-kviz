// Učení v Hnízdě (docs/sovicka/128-uceni-otazky.md, dřív oddíly 22 a 26), část ovladače nest-ui.js: výběr otázky pro mládě doma
// i dospělého v Sovím lese z vlastní sady nest-uceni-otazky.js (bez sítě, hned po ruce) a paměť položených otázek. Otázka se
// neopakuje, dokud hráč neprojde celou sadu, a nikdy nepřijde dvakrát po sobě. Zhruba každá čtvrtá je z přírody blízké druhu
// tvora (pták → ptáci, bájný tvor → báje), ostatní náhodně ze všech témat. Tvor doma i sovy v lese berou z jedné paměti.
// Bez DOMu, testy tests/nest-uceni.test.js.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestUceniUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const Nest = typeof module === 'object' && module.exports ? require('./nest.js') : root.MudrlantNest;
    const Otazky = typeof module === 'object' && module.exports ? require('./nest-uceni-otazky.js') : root.MudrlantNestUceniOtazky;
    const MEMORY_KEY = 'mudrlant.nestLearn';
    // Podíl otázek z tématu blízkého druhu tvora
    const NEAR = 0.25;
    // Po projití celé sady začne nové kolo, posledních TAIL položených otázek v něm ještě počká
    const TAIL = 30;
    // Do 26. 12. 2026 mělo Učení osm záložních otázek (nest.js LEARN_BANK) a paměť bank s jejich pořadím: stejné otázky v nové sadě
    const OLD_BANK = ['pt1', 'sa1', 'pt11', 'pt8', 'vy1', 'pt2', 'pt37', 'pl29'];
    // Téma sady blízké druhu tvora ('' = žádné, otázky jen náhodně)
    const NEAR_OWN = {
        tucnak: 'pt', albatros: 'pt', slepice: 'pt', pstros: 'pt', hyl: 'pt', zelvicka: 'pl', axolotl: 'pl', salamandra: 'pl', chobotnice: 'mo', konik: 'mo',
        raptor: 'pr', pterodaktyl: 'pr', ptakopysk: 'sa', jezura: 'sa', krtnik: 'sa', robot: 'vy',
        dracek: 'ba', fenix: 'ba', noh: 'ba', hipogryf: 'ba', naga: 'ba', kokatrice: 'ba', wyverna: 'ba', amfisbaena: 'ba', garuda: 'ba', aruna: 'ba',
        cikavac: 'ba', lochneska: 'ba', jednorozec: 'ba', yatagarasu: 'ba', hydra: 'ba', bazilisek: 'ba', ohnivak: 'ba', cinskydrak: 'ba', bennu: 'ba', dodo: 'pt', origami: 'vy', pchanku: 'ba', kejhal: 'ba', cheprer: 'ba', motyl: 'ba',
        triceratops: 'pr', stegosaurus: 'pr', brachiosaurus: 'pr', archaeopteryx: 'pr', koi: 'mo', krevetka: 'mo'
    };
    const nearTheme = (sp) => (Object.prototype.hasOwnProperty.call(NEAR_OWN, sp) ? NEAR_OWN[sp]
        : Nest.isBugSp(sp) ? 'hm' : Nest.isReptileSp(sp) ? 'pl' : Nest.isBirdSp(sp) || Nest.isOwlSp(sp) ? 'pt' : '');
    // Paměť v úložišti aplikace: { used: id otázek položených v tomto kole, poslední je naposledy položená }. Stará paměť
    // ({ ids: položky z kvízu, bank: záložní otázky }) se převede: bank na stejné otázky v nové sadě, ids už nejsou k ničemu
    const cleanMemory = (raw) => {
        const known = new Set(Otazky.all().map(item => item.id));
        const old = raw && !Array.isArray(raw.used) && Array.isArray(raw.bank) ? raw.bank.map(n => OLD_BANK[n]) : [];
        const used = raw && Array.isArray(raw.used) ? raw.used : old;
        // Dvakrát zapsané id platí naposledy (sloučení paměti hosta a účtu), smazané otázky se zahodí
        return { used: [...new Set(used.filter(id => known.has(id)).reverse())].reverse() };
    };
    const readMemory = (readJson) => { try { return cleanMemory(readJson(MEMORY_KEY)); } catch (error) { return cleanMemory(null); } };
    const shuffled = (list, random) => {
        const out = [...list];
        for (let i = out.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [out[i], out[k]] = [out[k], out[i]]; }
        return out;
    };
    // Další otázka: { q: { id, title, choices: [{ label, correct }] zamíchané, fact, topic }, memory (s touto otázkou) }
    const next = (memory, sp = '', random = Math.random) => {
        const all = Otazky.all();
        let { used } = cleanMemory(memory);
        if (used.length >= all.length) used = used.slice(-TAIL);
        const gone = new Set(used);
        const free = all.filter(item => !gone.has(item.id));
        const theme = nearTheme(sp);
        const near = theme && random() < NEAR ? free.filter(item => item.theme === theme) : [];
        const from = near.length ? near : free;
        const item = from[Math.floor(random() * from.length)];
        const choices = shuffled(item.choices.map((label, i) => ({ label, correct: i === 0 })), random);
        return { q: { id: item.id, title: item.q, choices, fact: item.fact, topic: item.topic }, memory: { used: [...used, item.id] } };
    };
    return { MEMORY_KEY, NEAR, TAIL, OLD_BANK, nearTheme, cleanMemory, readMemory, next };
});

// Zvuky ze souborů (zvuky/<jméno>.mp3, oddíl 96): skutečné zvuky místo tónů skládaných v sound.js. Tahle část jen ví, které soubory
// jsou, stáhne je na pozadí (prepare), rozbalí a přehraje. Dokud soubor není, nebo se nenačte, sound.js zahraje náhradní tón (tone).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantZvuky = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // takes = kolik podob soubor má (jedna: <jméno>.mp3, víc: <jméno>-1.mp3, <jméno>-2.mp3), tone = náhradní tón ze sound.js (null = ticho),
    // gain = hlasitost, rank = důležitost (hraje jich nejvýš MAX naráz, slabší ustoupí), vary = při každém přehrání trochu jiná výška
    const FILES = {
        'duel-muj-tah': { tone: 'nestMhm', gain: 0.5, rank: 2 },
        'duel-lizni': { tone: null, gain: 0.45, rank: 1, vary: true },
        'duel-dopad': { tone: 'stamp', gain: 0.6, rank: 2, vary: true },
        'duel-utok': { tone: null, gain: 0.4, rank: 1, vary: true },
        'duel-zasah': { tone: 'snap', gain: 0.6, rank: 3, vary: true },
        'duel-porazeny': { tone: 'nestHmpf', gain: 0.5, rank: 2, vary: true },
        'duel-legenda': { tone: null, gain: 0.6, rank: 3 },
        'duel-vyhra': { tone: 'record', gain: 0.6, rank: 4 }
    };
    // Zvuky Hnízda (nest-hlasy.js): hlasy tvorů, péče, vejce, karty a dárky
    const Hnizdo = typeof module === 'object' && module.exports ? require('./nest-hlasy.js') : self.MudrlantNestHlasy;
    if (Hnizdo) Object.assign(FILES, Hnizdo.FILES);

    const MAX = 3;
    const VARY = 0.05;
    const DIR = 'zvuky/';
    const pathsOf = (name) => {
        const { takes = 1 } = FILES[name];
        return takes > 1 ? Array.from({ length: takes }, (_, i) => `${DIR}${name}-${i + 1}.mp3`) : [`${DIR}${name}.mp3`];
    };
    const namesOf = (group) => Object.keys(FILES).filter(name => name === group || name.startsWith(`${group}-`));

    // env: { fetch, random } (testy podstrčí vlastní)
    const create = (env = {}) => {
        const load = env.fetch || (typeof fetch === 'function' ? (url) => fetch(url) : null);
        const random = env.random || Math.random;
        const raw = {}; // cesta → stažená data čekající na rozbalení
        const ready = {}; // cesta → rozbalený zvuk
        const asked = new Set();
        const last = {}; // jméno → naposledy zahraná podoba, ať nezazní dvakrát po sobě
        let playing = [];

        // Rozbalit jde až s probuzeným zvukem (po prvním klepnutí), proto zvlášť od stažení
        const unpack = (ctx) => {
            for (const path of Object.keys(raw)) {
                const data = raw[path];
                delete raw[path];
                try { Promise.resolve(ctx.decodeAudioData(data)).then(buffer => { if (buffer) ready[path] = buffer; }).catch(() => {}); } catch (error) { /* zůstane náhradní tón */ }
            }
        };
        // Stáhne zvuky skupiny (duel, hnizdo). Co se nepovedlo, zkusí příště znovu
        const prepare = (group, getCtx) => Promise.all(namesOf(group).flatMap(pathsOf).filter(path => load && !asked.has(path)).map(async (path) => {
            asked.add(path);
            try {
                const response = await load(path);
                if (!response.ok) throw new Error(String(response.status));
                raw[path] = await response.arrayBuffer();
                const ctx = getCtx();
                if (ctx) unpack(ctx);
            } catch (error) { asked.delete(path); }
        }));
        const pick = (name) => {
            const paths = pathsOf(name).filter(path => ready[path]);
            const other = paths.length > 1 ? paths.filter(path => path !== last[name]) : paths;
            return other[Math.floor(random() * other.length)] || null;
        };
        // Zahraje hned (patří k pohybu na ploše, do fronty tónů se nestaví). false = soubor ještě není, ať zazní náhradní tón
        const play = (name, ctx, out) => {
            const file = FILES[name];
            const path = pick(name);
            if (!path) return false;
            playing = playing.filter(x => x.end > ctx.currentTime);
            if (playing.length >= MAX) {
                const weakest = playing.reduce((a, b) => (b.rank < a.rank ? b : a));
                if (weakest.rank > file.rank) return true;
                try { weakest.source.stop(); } catch (error) { /* už dohrál */ }
                playing = playing.filter(x => x !== weakest);
            }
            const source = ctx.createBufferSource();
            const gain = ctx.createGain();
            const rate = file.vary ? 1 + (random() * 2 - 1) * VARY : 1;
            source.buffer = ready[path];
            if (source.playbackRate) source.playbackRate.value = rate;
            gain.gain.value = file.gain;
            source.connect(gain);
            gain.connect(out);
            source.start(0);
            last[name] = path;
            playing.push({ source, rank: file.rank, end: ctx.currentTime + ready[path].duration / rate });
            return true;
        };
        return { has: (name) => name in FILES, toneOf: (name) => FILES[name].tone, prepare, unpack, play };
    };

    return { FILES, MAX, pathsOf, namesOf, create };
});

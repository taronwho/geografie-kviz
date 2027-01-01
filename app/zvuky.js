// Zvuky ze souborů (zvuky/<jméno>.mp3, oddíly 96 a 165): skutečné zvuky místo tónů skládaných v sound.js. Tahle část jen ví, které soubory
// jsou, stáhne je na pozadí (prepare), rozbalí a přehraje. Dokud soubor není, nebo se nenačte, sound.js zahraje náhradní tón (tone).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantZvuky = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // takes = kolik podob soubor má (jedna: <jméno>.mp3, víc: <jméno>-1.mp3, <jméno>-2.mp3), tone = náhradní tón ze sound.js (null = ticho),
    // gain = hlasitost, rank = důležitost (hraje jich nejvýš MAX naráz, slabší ustoupí), vary = při každém přehrání trochu jiná výška.
    // Pořadí je i pořadí stahování: nejdřív karty, pak věci na stole a konec hry (oddíl 165)
    const GAIN = 0.7;
    const card = (rank, takes, tone = null) => ({ tone, gain: GAIN, rank, takes, vary: true });
    const one = (rank, tone = null) => ({ tone, gain: GAIN, rank });
    const FILES = {
        // Karty na stole
        'duel-lizni': card(2, 3), 'duel-dopad': card(3, 3, 'stamp'), 'duel-otoc': card(3, 2, 'snap'), 'duel-utok': card(3, 3), 'duel-zasah': card(4, 3, 'snap'), 'duel-porazeny': card(4, 2, 'nestHmpf'),
        'duel-zvedni': card(2, 6, 'snap'), 'duel-zpet': card(2, 2), 'duel-prejeti': card(1, 3), 'duel-lest': card(3, 1, 'snap'), 'duel-vymena': one(3), 'duel-michani': one(2), 'duel-vyber': card(2, 2, 'snap'),
        // Tahy, zásahy a efekty
        'duel-muj-tah': one(3, 'nestMhm'), 'duel-souper-tah': one(3, 'nestHoot'), 'duel-zasah-velky': card(4, 1, 'snap'), 'duel-hrdina': card(4, 1, 'snap'), 'duel-stit': one(3, 'gold'), 'duel-odraz': card(4, 1, 'gold'),
        'duel-lucerna': one(1), 'duel-lucerna-pryc': one(1), 'duel-leceni': one(2, 'nestPet'), 'duel-posila': one(2, 'gold'), 'duel-jed': one(2, 'gold'), 'duel-spanek': one(2, 'gold'), 'duel-pomucka': one(2), 'duel-vichrice': one(2),
        'duel-lest-odhal': one(4, 'bossStage'), 'duel-legenda': one(3), 'duel-nejde': one(2, 'wrong'), 'duel-rada': one(3, 'nestHoot'),
        // Vejce
        'duel-prasklina': card(3, 3, 'snap'), 'duel-lihnuti': card(4, 2, 'gold'), 'duel-lihnuti-vzacne': one(4, 'puzzle'), 'duel-rozbite': one(4, 'stamp'),
        // Konec hry, soupeř a odpovědi
        'duel-vyhra': one(5, 'record'), 'duel-prohra': one(5, 'nestHoot'), 'duel-remiza': one(5, 'nestHoot'), 'duel-odmena': one(4, 'record'), 'duel-nalezeno': one(5, 'title'), 'duel-odveta': one(4, 'snap'),
        'kviz-spravne': one(5, 'correct'), 'kviz-spatne': one(5, 'wrong'), 'kviz-odpocet': one(2, 'tick'), 'kviz-konec': one(3, 'tickLast'),
        // Prostředí (nálada místa pod dopadem karty)
        ...Object.fromEntries(['louka', 'jezirko', 'prales', 'zidka', 'dub', 'skala', 'kra', 'sopka'].map(id => [`duel-${id}`, one(1)]))
    };
    // Zvuky Hnízda (nest-hlasy.js): hlasy tvorů, péče, vejce, karty a dárky
    const Hnizdo = typeof module === 'object' && module.exports ? require('./nest-hlasy.js') : self.MudrlantNestHlasy;
    if (Hnizdo) Object.assign(FILES, Hnizdo.FILES);

    const MAX = 3;
    const VARY = 0.05;
    const FAR = { gain: 0.6, cut: 2800 }; // karta soupeře na druhé straně stolu: tišší a bez výšek
    const YIELD = 0.06; // slabší zvuk se za tuhle dobu ztiší, ať neskončí useknutě
    const LOADERS = 6; // kolik souborů se stahuje naráz
    const DIR = 'zvuky/';
    const pathsOf = (name) => {
        const { takes = 1 } = FILES[name];
        return takes > 1 ? Array.from({ length: takes }, (_, i) => `${DIR}${name}-${i + 1}.mp3`) : [`${DIR}${name}.mp3`];
    };
    const namesOf = (group) => Object.keys(FILES).filter(name => name === group || name.startsWith(`${group}-`));

    // --- Zvuky kvízů, výsledků a her (oddíl 170), skupina = část jména před pomlčkou: stahuje se, až když je potřeba (app.js pripravZvuky) ---
    // tah = drobný zvuk k pohybu ruky (slabší, při opakování trochu jiná výška), vec = děj ve hře, sláva = výsledek nebo oslava
    const tah = (tone = null, takes = 1) => ({ tone, gain: 0.6, rank: 2, takes, vary: true });
    const vec = (tone = null, takes = 1) => ({ tone, gain: 0.7, rank: 3, takes });
    const slava = (tone = null, takes = 1) => ({ tone, gain: 0.7, rank: 5, takes });
    Object.assign(FILES, {
        'otazky-napoveda': tah(), 'otazky-serie3': vec(), 'otazky-serie5': vec(),
        'vysledky-uroven': slava('level'), 'vysledky-titul': slava('title'), 'vysledky-odznak': slava('badge'), 'vysledky-rekord': slava('record'), 'vysledky-medaile': slava('badge'),
        'vysledky-truhla': slava('record'), 'vysledky-strepek': vec('shard'), 'vysledky-serie-dne': slava(), 'vysledky-ochrana': slava(),
        'retez-clanek': vec(), 'retez-praskne': vec(), 'retez-hotovy': slava(), 'retez-zachrana': vec(),
        'razeni-zvedni': tah(null, 2), 'razeni-poloz': tah(null, 2), 'razeni-spravne': slava('correct'),
        'vahy-zavazi': tah('snap', 2), 'vahy-naklon': vec('stamp', 2), 'vahy-rovnovaha': vec('correct'),
        'hadej-karta': vec('stamp', 2), 'hadej-ano': vec('correct'), 'hadej-ne': vec('correct'), 'hadej-uhodnuto': slava('correct'),
        'mapa-spendlik': tah(), 'mapa-odkryti': vec(),
        'skladacka-zvedni': tah(), 'skladacka-zapadne': tah('snap'), 'skladacka-hotovo': slava('puzzle'),
        'tajemna-napoveda': vec(), 'tajemna-rozlusteni': slava('correct'),
        'boss-prichod': slava('bossRoar', 2), 'boss-zasah': vec('bossHit', 2), 'boss-zasah-velky': vec('bossStage', 2), 'boss-smich': vec('bossLaugh', 2), 'boss-porazen': slava('bossDown', 2), 'boss-vyhra': slava('record', 2),
        'dobyvani-utok': vec(), 'dobyvani-dobyto': vec(), 'dobyvani-ubraneno': vec(), 'dobyvani-zasah-hradu': vec(), 'dobyvani-pad-hradu': slava(), 'dobyvani-muj-tah': vec(), 'dobyvani-zacatek': slava(), 'dobyvani-konec': slava(),
        'sazky-zlata-otazka': vec('gold'), 'sazky-vklad': vec(null, 2), 'sazky-vyhra': slava('coins', 2),
        'turnaj-postup': slava(), 'turnaj-vyrazeni': slava(), 'turnaj-vitez': slava(),
        'pulnoc-hodiny': slava(), 'pulnoc-ohnostroj': vec(),
        'pas-razitko': vec('stamp', 2), 'pas-stranka': tah(null, 2), 'pas-letadlo': vec(null, 2),
        'den-hra-hotova': slava(), 'den-vse-hotovo': slava(), 'den-oslava': slava(null, 2),
        'pratele-vyzva': slava()
    });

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
        // Stáhne zvuky skupiny (duel, kviz) po několika naráz v pořadí FILES. Co se nepovedlo, zkusí příště znovu
        const prepare = (group, getCtx) => {
            const queue = namesOf(group).flatMap(pathsOf).filter(path => load && !asked.has(path));
            queue.forEach(path => asked.add(path));
            const worker = async () => { while (queue.length) await fetchOne(queue.shift(), getCtx); };
            return Promise.all(Array.from({ length: Math.min(LOADERS, queue.length) }, worker));
        };
        const fetchOne = async (path, getCtx) => {
            try {
                const response = await load(path);
                if (!response.ok) throw new Error(String(response.status));
                raw[path] = await response.arrayBuffer();
                const ctx = getCtx();
                if (ctx) unpack(ctx);
            } catch (error) { asked.delete(path); }
        };
        const pick = (name) => {
            const paths = pathsOf(name).filter(path => ready[path]);
            const other = paths.length > 1 ? paths.filter(path => path !== last[name]) : paths;
            return other[Math.floor(random() * other.length)] || null;
        };
        const quiet = ({ source, gain }, ctx, fade = YIELD) => {
            try {
                if (gain.gain.setTargetAtTime) gain.gain.setTargetAtTime(0, ctx.currentTime, fade / 4);
                source.stop(ctx.currentTime + fade);
            } catch (error) { /* už dohrál */ }
        };
        // Zahraje hned (patří k pohybu na ploše, do fronty tónů se nestaví). far = karta soupeře, ozve se z druhé strany stolu.
        // false = soubor ještě není, ať zazní náhradní tón
        const play = (name, ctx, out, { far = false } = {}) => {
            const file = FILES[name];
            const path = pick(name);
            if (!path) return false;
            playing = playing.filter(x => x.end > ctx.currentTime);
            if (playing.length >= MAX) {
                const weakest = playing.reduce((a, b) => (b.rank < a.rank ? b : a));
                if (weakest.rank > file.rank) return true;
                quiet(weakest, ctx);
                playing = playing.filter(x => x !== weakest);
            }
            const source = ctx.createBufferSource();
            const gain = ctx.createGain();
            const rate = file.vary ? 1 + (random() * 2 - 1) * VARY : 1;
            source.buffer = ready[path];
            if (source.playbackRate) source.playbackRate.value = rate;
            gain.gain.value = file.gain * (far ? FAR.gain : 1);
            const muffle = far && ctx.createBiquadFilter ? ctx.createBiquadFilter() : null;
            if (muffle) { muffle.type = 'lowpass'; muffle.frequency.value = FAR.cut; source.connect(muffle); muffle.connect(gain); } else source.connect(gain);
            gain.connect(out);
            source.start(0);
            last[name] = path;
            playing.push({ name, source, gain, rank: file.rank, end: ctx.currentTime + ready[path].duration / rate });
            return true;
        };
        // Zvuk, který ještě hraje, se za fade sekund ztiší a skončí (dlouhý šum prostředí s koncem animace)
        const stop = (name, ctx, fade = 0.3) => {
            for (const x of playing.filter(item => item.name === name && item.end > ctx.currentTime)) quiet(x, ctx, fade);
            playing = playing.filter(item => item.name !== name);
        };
        // Kdy (čas zvukového kontextu) skoro dozní zvuky, které teď hrají a nejsou jen drobnost: podle toho se řadí další (sound.js follow)
        const TAIL = 0.4;
        const freeAt = () => playing.filter(x => x.rank >= 3).reduce((max, x) => Math.max(max, x.end - x.source.buffer.duration * TAIL), 0);
        return { has: (name) => name in FILES, toneOf: (name) => FILES[name].tone, freeAt, prepare, unpack, play, stop };
    };

    return { FILES, MAX, FAR, pathsOf, namesOf, create };
});

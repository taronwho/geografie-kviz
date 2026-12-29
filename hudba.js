// Hudba na pozadí v Karetním duelu a v Dobývání (docs/sovicka/173-hudba.md): seznam skladeb, zamíchané pořadí a přehrávač. Hraje potichu
// jen během partie, skladby se stahují až při ní (vždy jen ta, co hraje, a následující) a hra na hudbu nikdy nečeká.
// Přehrává se přes Web Audio stejně jako zvuky (sound.js), ne prvkem audio: ten by na telefonu zastavil hudbu, kterou hráč poslouchá
// v jiné aplikaci, a na zamčené obrazovce by ukázal přehrávač. Rozbalená je v paměti vždy jen jedna skladba (mono 32 kHz, asi 15 MB).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantHudba = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const DIR = 'hudba/';
    // Obrazovka hry (screen v app.js) → její skladby. Další skladba = soubor hudba/<jméno>.mp3, jméno sem a řádek na stránku licencí
    const SONGS = {
        duel: ['duel-a', 'duel-b', 'duel-c', 'duel-d', 'duel-e', 'duel-f'],
        conquest: ['dob-a', 'dob-b', 'dob-c', 'dob-d', 'dob-e', 'dob-f']
    };
    const LEVEL = 0.2; // skladby mají −20 LUFS, takže hrají asi o 10 dB tišeji než zvuky hry
    const DUCK = { level: 0.35, hold: 1.2, rank: 4 }; // při důležitém zvuku (rank ze zvuky.js) se hudba na chvíli ztiší
    const LOUD = new Set(['level', 'title', 'badge', 'record', 'bossStage']); // důležité tóny, které soubor nemají
    const FADE = { start: 2, back: 0.6, pause: 0.25, end: 2.5 }; // s: první skladba, návrat, vypnutí a odchod, konec partie
    const GAP = 2500; // ms ticha mezi skladbami
    const AHEAD = 20000; // ms: následující skladba se stahuje, až když tahle chvíli hraje (krátká návštěva hry stáhne jen jednu)
    const RETRY = 30000; // ms: nepovedlo se stáhnout, zkusí se další skladba
    const TICK = 500;
    const RATE = 32000;

    // Zamíchané pořadí: všechny skladby jednou, další kolo znovu a nikdy nezačne skladbou, která hrála naposled
    const shuffled = (songs, last, random) => {
        const list = songs.slice();
        for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
        if (list.length > 1 && list[0] === last) list.push(list.shift());
        return list;
    };
    // Co ještě v tomhle kole nezaznělo (smazané skladby pryč). Prázdné kolo = nové zamíchání
    const upcoming = (songs, saved, random) => {
        const { rest, last } = saved || {};
        const left = (Array.isArray(rest) ? rest : []).filter((id, i, all) => songs.includes(id) && all.indexOf(id) === i && id !== last);
        return left.length ? left : shuffled(songs, last, random);
    };

    // ctx: Sound (sound.js), playing() = hra, ve které právě běží partie, nebo '', on(hra) = hráč v ní chce hudbu, load() a save(stav) =
    // uložené pořadí { hra: { rest, last } }, ranks = zvuky.js FILES. Testy podstrčí fetch, decode, random, now, doc, win a časovače
    const create = (ctx) => {
        const { Sound } = ctx;
        const doc = ctx.doc || (typeof document !== 'undefined' ? document : null);
        const win = ctx.win || (typeof window !== 'undefined' ? window : null);
        const random = ctx.random || Math.random;
        const now = ctx.now || (() => performance.now());
        const every = ctx.setInterval || ((fn, ms) => setInterval(fn, ms));
        const stopEvery = ctx.clearInterval || ((id) => clearInterval(id));
        const load = ctx.fetch || ((url) => fetch(url));
        // Rozbalení v nižší kvalitě vzorků šetří paměť. Starší Safari tu nižší kvalitu nezná, tam se rozbalí běžně
        const decode = ctx.decode || ((audio, data) => {
            let target = audio;
            try { target = new (win.OfflineAudioContext || win.webkitOfflineAudioContext)(1, 1, RATE); } catch (error) { /* běžná kvalita */ }
            return new Promise((done, fail) => { const job = target.decodeAudioData(data, done, fail); if (job && job.then) job.then(done, fail); });
        });
        let set = null; // partie: { game, song, buffer, at (odkud pokračovat, s), voice, busy, wait (do kdy je ticho), since }
        let ahead = null; // { song, data } následující skladba, stažená předem
        let quietUntil = 0; // do kdy se ztišuje konec minulé partie

        const queue = (game) => {
            const all = ctx.load() || {};
            const rest = upcoming(SONGS[game], all[game], random);
            return { rest, keep: (left, last) => ctx.save({ ...all, [game]: { rest: left, last } }), last: (all[game] || {}).last || '' };
        };
        const take = (game) => { const { rest, keep } = queue(game); keep(rest.slice(1), rest[0]); return rest[0]; };
        const peek = (game) => { const { rest, keep, last } = queue(game); keep(rest, last); return rest[0]; };
        const bytes = async (song) => {
            const response = await load(`${DIR}${song}.mp3`);
            if (!response.ok) throw new Error(String(response.status));
            return response.arrayBuffer();
        };

        const ramp = (gain, audio, to, sec) => {
            const at = audio.currentTime;
            gain.cancelScheduledValues(at);
            gain.setValueAtTime(gain.value, at);
            gain.linearRampToValueAtTime(to, at + sec);
        };
        const start = (audio, fade) => {
            const mine = set;
            const source = audio.createBufferSource();
            const gain = audio.createGain();
            source.buffer = mine.buffer;
            gain.gain.value = 0;
            source.connect(gain);
            gain.connect(audio.destination);
            const voice = { source, gain, audio, from: audio.currentTime - mine.at };
            mine.voice = voice;
            source.onended = () => {
                if (mine.voice !== voice) return; // zastavená schválně
                Object.assign(mine, { voice: null, song: '', buffer: null, at: 0, wait: now() + GAP });
            };
            source.start(0, mine.at);
            ramp(gain.gain, audio, LEVEL, fade);
            if (!mine.since) mine.since = now();
        };
        // Zastaví, co hraje. Místo ve skladbě si pamatuje, ať se dá pokračovat
        const stop = (fade) => {
            const { voice } = set || {};
            if (!voice) return;
            const { source, gain, audio, from } = voice;
            set.at = Math.max(0, Math.min(audio.currentTime - from, set.buffer.duration - 0.1));
            set.voice = null;
            const running = audio.state === 'running' && Sound.prefs().sound && !(doc && doc.hidden);
            try {
                if (running) { ramp(gain.gain, audio, 0, fade); source.stop(audio.currentTime + fade + 0.05); } else { gain.gain.value = 0; source.stop(); gain.disconnect(); }
            } catch (error) { /* už dohrála */ }
            if (running) quietUntil = now() + fade * 1000;
        };
        const fill = async (audio) => {
            const mine = set;
            mine.busy = true;
            try {
                mine.song = take(mine.game);
                const kept = ahead && ahead.song === mine.song ? ahead.data : null;
                ahead = null;
                const data = (kept && await kept) || await bytes(mine.song);
                if (set !== mine) return; // partie mezitím skončila, nic se nerozbaluje
                mine.buffer = await decode(audio, data);
                mine.at = 0;
            } catch (error) {
                mine.song = '';
                mine.wait = now() + RETRY;
            } finally {
                mine.busy = false;
                if (set === mine) sync();
            }
        };
        const fetchAhead = () => {
            const song = peek(set.game);
            if (ahead && ahead.song === song) return;
            ahead = { song, data: bytes(song).catch(() => null) };
        };

        // Srovná hudbu s tím, co se děje: volá se při každé změně obrazovky a volby a během hry každou půl vteřinu
        let clock = 0;
        const sync = () => {
            const game = ctx.playing();
            const mine = SONGS[game] ? game : '';
            if (set && set.game !== mine) { stop(ctx.here(set.game) ? FADE.end : FADE.pause); set = null; ahead = null; }
            const watch = Object.keys(SONGS).some(name => ctx.here(name));
            if (watch && !clock) clock = every(sync, TICK);
            if (!watch && clock) { stopEvery(clock); clock = 0; }
            if (!mine) return;
            if (!set) set = { game: mine, song: '', buffer: null, at: 0, voice: null, busy: false, wait: 0, since: 0 };
            if (!ctx.on(mine) || !Sound.prefs().sound || (doc && doc.hidden)) { stop(FADE.pause); return; }
            const audio = Sound.audio(); // zvuk se probudí až klepnutím, do té doby se nic nestahuje
            if (!audio) return;
            if (set.voice) { if (set.since && now() - set.since > AHEAD) fetchAhead(); return; }
            if (set.busy || now() < set.wait || now() < quietUntil) return;
            if (set.buffer) start(audio, set.at ? FADE.back : FADE.start); else fill(audio);
        };
        const safe = () => { try { sync(); } catch (error) { set = null; /* hra běží dál bez hudby */ } };
        const heard = (name) => {
            const voice = set && set.voice;
            const file = (ctx.ranks || {})[name];
            if (!voice || !(file ? file.rank >= DUCK.rank : LOUD.has(name))) return;
            const { gain } = voice.gain;
            const at = voice.audio.currentTime;
            ramp(gain, voice.audio, LEVEL * DUCK.level, 0.12);
            gain.setValueAtTime(LEVEL * DUCK.level, at + DUCK.hold);
            gain.linearRampToValueAtTime(LEVEL, at + DUCK.hold + 0.8);
        };
        if (Sound.listen) Sound.listen(heard);
        if (doc && doc.addEventListener) {
            doc.addEventListener('visibilitychange', safe);
            for (const type of ['click', 'touchend', 'keydown']) doc.addEventListener(type, () => { if (clock) safe(); }, { passive: true });
        }
        if (win && win.addEventListener) win.addEventListener('pagehide', () => { stop(0); });
        // state = pro testy a okno zvuku: co opravdu hraje
        return { sync: safe, state: () => (set ? { game: set.game, song: set.song, playing: Boolean(set.voice), at: set.at } : null) };
    };

    return { DIR, SONGS, LEVEL, DUCK, GAP, AHEAD, RETRY, TICK, FADE, shuffled, upcoming, create };
});

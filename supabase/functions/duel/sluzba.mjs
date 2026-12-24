// Karetní duel proti lidem: co dělá Edge Function duel (docs/sovicka/98-duel-proti-lidem.md, oddíl 98.20). Čistá logika bez Deno, bez sítě
// a bez vlastního času: spojení s databází, ověření hráče, stahování a náhodu dostane zvenčí (index.ts), testy ji pouští v Node
// (tests/sql-duel-server.test.js).
// - Hru počítá rozhodčí z balíku duel-motor-<otisk>.js. Nová hra ho stáhne z naší stránky, ověří otisk a uloží do databáze (duel_motory).
//   Rozehraná hra si ho bere z databáze podle otisku, takže se dohraje na své verzi, i když mezitím vyjdou nové karty nebo stránka vypadne.
// - Balíček hráče skládá balík duel-priprava-<otisk>.js z Hnízda v účtu. Skrytá úroveň jde jen do databáze, nikdy do odpovědi.
// - Volání = POST s { co, … } a přihlášením hráče:
//     probud                                          jen funkci probudí a řekne, která verze karet platí
//     balicek { motor, priprava, volba }              ověří a uloží balíček na příští hru
//     hra     { hra, zarizeni }                       založí hru, dořeší vypršelé termíny a vrátí hotový stav
//     tah     { hra, ver, akce, klic, zarizeni }      provede akci nebo dávku akcí
// - Odpověď: { ok, stav, strana, ver, zprava, vysledek, opakovane, chyba: { kod, text } }. I s chybou může přijít zpráva s platným stavem.
//   Kódy: prihlas, zavreno, plno, verze, balicek, cizi, neni, jinde (hraje se na jiném zařízení), ceka (soupeř ještě nepotvrdil),
//   posun (hra je dál, než telefon ví), tah (akce neplatí), dotaz (nesmyslný dotaz), server
// - Zápis projde jen se stejným číslem verze, jaké se načetlo. Když mezitím přišel druhý hráč nebo druhý telefon, načte se hra znovu.

// Co kód z balíku nesmí vidět: tajný klíč funkce, síť ani proces. Balíky jsou naše, tohle je pojistka. Stejný seznam má scripts/duel-motor.js
export const HIDDEN = ['module', 'exports', 'require', 'process', 'Deno', 'fetch', 'window', 'document', 'navigator', 'caches', 'WebSocket', 'Worker'];
export const loadBox = (code) => { const box = {}; new Function('self', 'globalThis', ...HIDDEN, code)(box, box); return box; };

const OTISK = /^[0-9a-f]{32}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KEY = /^[\w-]{4,60}$/;
const is = (shape, x) => typeof x === 'string' && shape.test(x);
const TRIES = 5; // kolikrát se zápis zopakuje, když mezitím hru změnil někdo jiný
const INDEX_MS = 60000; // jak dlouho si funkce pamatuje, která verze karet platí
const ENGINES = 3; // kolik verzí enginu drží v paměti
const TEXT = {
    prihlas: 'Přihlas se.', dotaz: 'Neplatný dotaz.', verze: 'Vyšly nové karty. Zavři aplikaci, otevři ji a hraj.', cizi: 'Tahle hra není tvoje.', neni: 'Tahle hra už neexistuje.',
    jinde: 'Hraješ na jiném zařízení.', ceka: 'Čeká se na soupeře.', posun: 'Hra už je dál.', balicek: 'Balíček se mezitím změnil. Sestav ho znovu.', server: 'Server teď neodpovídá. Zkus to za chvíli.'
};
const STATUS = { prihlas: 401, dotaz: 400, cizi: 403, zavreno: 403, server: 503 };

class Chyba extends Error { constructor(kod, text) { super(text || TEXT[kod]); this.kod = kod; } }

// rpc(funkce, parametry) = funkce databáze pod tajným klíčem, chyba nese code, message a details
// whoami(token) = id hráče nebo null, download(cesta) = text souboru z naší stránky, sha256(text) = otisk hexadecimálně, token() = 32 náhodných znaků,
// random() = silná náhoda 0 až 1, clock() = ms jen pro mezipaměť (hra se řídí časem databáze)
export const create = ({ rpc, whoami, download, sha256, token, random, clock = () => Date.now(), log = (_text) => {} }) => {
    // --- Balíky ---
    const engines = new Map(); // otisk → slib s { Server, Duel }
    const stored = new Set(); // otisky, které už v databázi jsou
    let index = null; // { motor, priprava, at }
    let prep = null; // { otisk, box }
    const verified = async (kind, otisk, code) => { if ((await sha256(code)).slice(0, 32) !== otisk) throw new Error(`Balík ${kind} nesedí na otisk ${otisk}`); return code; };
    const fetchBundle = async (kind, otisk) => verified(kind, otisk, await download(`duel-${kind}-${otisk}.js`));
    const getIndex = async (fresh = false) => {
        if (index && !fresh && clock() - index.at < INDEX_MS) return index;
        const raw = JSON.parse(await download(`duel-motor.json?t=${clock()}`));
        if (!is(OTISK, raw.motor) || !is(OTISK, raw.priprava)) throw new Error('Neplatný duel-motor.json');
        index = { motor: raw.motor, priprava: raw.priprava, at: clock() };
        return index;
    };
    const remember = (otisk, load) => {
        let engine = engines.get(otisk);
        if (engine) engines.delete(otisk); // naposledy použitý jde na konec
        else {
            engine = load().then(code => loadBox(code).MudrlantDuelServer.create());
            engine.catch(() => engines.delete(otisk));
        }
        engines.set(otisk, engine);
        while (engines.size > ENGINES) engines.delete(engines.keys().next().value);
        return engine;
    };
    // Engine rozehrané hry: jen z databáze, stránka k tomu není potřeba
    const engineFor = (otisk) => remember(otisk, async () => {
        const code = await rpc('duel_motor_get', { p_otisk: otisk });
        if (!code) throw new Error(`Engine ${otisk} v databázi není`);
        return verified('motor', otisk, code);
    });
    const storeEngine = async (otisk) => {
        if (stored.has(otisk)) return;
        if (!(await rpc('duel_motor_get', { p_otisk: otisk }))) await rpc('duel_motor_put', { p_otisk: otisk, p_kod: await fetchBundle('motor', otisk) });
        stored.add(otisk);
    };
    const prepare = async (otisk) => {
        if (!prep || prep.otisk !== otisk) prep = { otisk, box: fetchBundle('priprava', otisk).then(code => loadBox(code).MudrlantDuelPriprava) };
        const mine = prep;
        try { return await mine.box; } catch (e) { if (prep === mine) prep = null; throw e; }
    };

    // --- Balíček na příští hru ---
    const balicek = async (user, body) => {
        if (!is(OTISK, body.motor)) throw new Chyba('dotaz');
        let live = await getIndex();
        if (live.motor !== body.motor) live = await getIndex(true); // stránka se mohla nasadit před chvílí
        if (live.motor !== body.motor) throw new Chyba('verze');
        const [offer, Priprava] = await Promise.all([rpc('duel_prep_load', { p_user: user }), prepare(live.priprava), storeEngine(live.motor)]);
        const check = (box) => box.prepare(offer.hnizdo, offer.den, offer.seminko, body.volba);
        let result = check(Priprava);
        // Balíček nesedí a telefon má jinou přípravu než stránka: buď se stránka právě nasadila a server má ještě starou, nebo je starý telefon
        if (result.error && body.priprava !== live.priprava) {
            const fresh = await getIndex(true);
            if (fresh.motor !== live.motor) throw new Chyba('verze');
            if (fresh.priprava !== live.priprava) result = check(await prepare(fresh.priprava));
            if (result.error && body.priprava !== fresh.priprava) throw new Chyba('verze');
        }
        const { side, level, error } = result;
        if (error) throw new Chyba('balicek', error);
        const save = () => rpc('duel_prep_save', { p_user: user, p_seed: offer.seminko, p_motor: live.motor, p_side: side, p_level: level });
        let saved;
        try { saved = await save(); } catch (e) {
            // Úklid mezitím smazal dlouho nepoužitý engine: uloží se znovu
            if (!stored.delete(live.motor) || e.details) throw e;
            await storeEngine(live.motor);
            saved = await save();
        }
        if (!saved) throw new Chyba('balicek');
        return { ok: true };
    };

    // --- Hra ---
    const commit = (id, user, ver, game, out, answers, klic) => rpc('duel_commit', {
        p_game: id, p_user: user, p_ver: ver, p_data: {
            hra: game, zpravy: out, tah: game.over || game.st.phase === 'mulligan' ? null : game.st.cur, termin: game.cl ? game.cl.end : null, zacina: game.st.first,
            odpovedi: answers || [], konec: game.over, klic: klic || null
        }
    });
    // Jedno volání hráče. actions = null jen dořeší termíny a vrátí stav
    const hra = async (user, body, actions = null) => {
        const { hra: id, klic, zarizeni } = body;
        if (!is(UUID, id) || (zarizeni !== undefined && !is(KEY, zarizeni)) || (actions && (!is(KEY, klic) || !Number.isInteger(body.ver)))) throw new Chyba('dotaz');
        for (let n = 0; n < TRIES; n++) {
            const d = await rpc('duel_load', { p_game: id, p_user: user, p_device: zarizeni || null });
            if (!d) throw new Chyba('cizi');
            if (d.jinde) throw new Chyba('jinde');
            const base = { ok: true, stav: d.stav, strana: d.strana, ver: d.ver };
            if (d.stav === 'ceka') { if (actions) throw new Chyba('ceka'); return base; }
            if (d.stav === 'konec' || d.stav === 'zrusena') return { ...base, zprava: d.zprava, ...(actions ? (d.klic === klic ? { opakovane: true } : { ok: false, chyba: { kod: 'posun', text: 'Hra už skončila.' } }) : {}) };
            const S = await engineFor(d.motor);
            const now = d.ted;
            // Kdo přijde první, hru založí. Druhému se nepovede zápis a načte si ji
            if (d.stav === 'nova') {
                const first = d.zacina === 0 || d.zacina === 1 ? d.zacina : random() < 0.5 ? 0 : 1;
                const { game, out } = S.newGame({ seed: token(), random, kind: d.druh, sides: d.strany, first, now });
                const saved = await commit(id, user, 0, game, out);
                if (!saved) continue;
                return { ...base, stav: 'hraje', ver: saved.ver, zprava: out[d.strana], ...(actions ? { ok: false, chyba: { kod: 'posun', text: TEXT.posun } } : {}) };
            }
            const state = () => ({ ...base, zprava: S.look(d.hra, d.strana, now) });
            if (actions) {
                if (d.klic === klic) return { ...state(), opakovane: true };
                // Vyměnit karty a vzdát hru jde i se starším číslem: soupeř mezitím mohl vyměnit ty svoje nebo hrát
                const free = actions.length === 1 && actions[0] && (actions[0].type === 'concede' || (actions[0].type === 'mulligan' && d.hra.st.phase === 'mulligan'));
                if (body.ver !== d.ver && !free) return { ...state(), ok: false, chyba: { kod: 'posun', text: TEXT.posun } };
            }
            const r = S.act(d.hra, d.strana, actions || [], now, { heard: d.slyset, seed: token() });
            const chyba = r.error ? { ok: false, chyba: { kod: 'tah', text: r.error } } : {};
            if (!r.changed) return { ...state(), ...chyba };
            const saved = await commit(id, user, d.ver, r.game, r.out, r.answers, r.error ? null : klic);
            if (!saved) continue;
            return { ...base, stav: r.game.over ? (r.game.over.side === null ? 'zrusena' : 'konec') : 'hraje', ver: saved.ver, zprava: r.out[d.strana], ...(saved.vysledek ? { vysledek: saved.vysledek } : {}), ...chyba };
        }
        throw new Chyba('server');
    };

    // Vrací { status, body }. Hráče ověřuje whoami z přihlášení, na nic z těla dotazu se v tom nespoléhá
    const handle = async (bearer, body) => {
        try {
            if (!body || typeof body !== 'object') throw new Chyba('dotaz');
            if (body.co === 'probud') { const live = await getIndex(); await prepare(live.priprava); return { status: 200, body: { ok: true, motor: live.motor } }; }
            const user = bearer ? await whoami(bearer) : null;
            if (!user) throw new Chyba('prihlas');
            if (body.co === 'balicek') return { status: 200, body: await balicek(user, body) };
            if (body.co === 'hra') return { status: 200, body: await hra(user, body) };
            if (body.co === 'tah') {
                const actions = Array.isArray(body.akce) ? body.akce : [body.akce];
                return { status: 200, body: await hra(user, body, actions) };
            }
            throw new Chyba('dotaz');
        } catch (e) {
            // Chyba z databáze pro hráče má v detailu krátký kód (blok 102 ve schema.sql). Ostatní se jen zapíšou, hráč dostane obecnou větu
            const kod = e instanceof Chyba ? e.kod : is(/^[a-z]{3,12}$/, e.details) ? e.details : e.code === '42501' ? 'prihlas' : 'server';
            if (kod === 'server') log(`duel ${body && body.co}: ${e.message}`);
            return { status: STATUS[kod] || 200, body: { ok: false, chyba: { kod, text: kod === 'server' ? TEXT.server : e.message } } };
        }
    };
    return { handle };
};

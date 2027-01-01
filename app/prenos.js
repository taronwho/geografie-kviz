// Převod hry ze staré adresy (taronwho.github.io) na novou (mudrlant.eu), logika bez DOMu (docs/sovicka/158-prevod-na-novou-adresu.md).
// Postup je v úložišti prohlížeče a to nové adrese nic nevydá. Stará adresa ho proto zabalí, zašifruje v telefonu a na 48 hodin odloží na
// server (schéma 125), nová ho podle kódu vyzvedne, rozšifruje a zapíše k sobě.
// - Kód má 12 znaků bez snadno zaměnitelných. Klíč šifry i název balíku na serveru se z něj počítají pomalu (PBKDF2), takže server ani kopie
//   databáze kód neprozradí a hádat se nevyplatí. Kód ani klíč se nikam neposílají.
// - Přihlášení se nepřenáší: obnovovací token je na jedno použití a obě adresy by se navzájem odhlašovaly.
// - Zápis je úplný, nebo žádný: nejdřív se celý balík ověří, pak se uloží jako rozdělaný převod (JOURNAL) a teprve potom se přepisuje. Když
//   nestačí místo, vrátí se původní stav, a když se aplikace zavře uprostřed, dokončí se to při dalším otevření.
// Obrazovky a napojení na aplikaci jsou v prenos-ui.js. Načítá se v index.html za postup-klice.js.
(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(node ? require('./postup-klice.js') : root.MudrlantPostupKlice, node ? globalThis : root);
    if (node) module.exports = api;
    else root.MudrlantPrenos = api;
})(typeof self !== 'undefined' ? self : this, (Klice, root) => {
    'use strict';
    const { P, OWNER, BUNDLE, kindOf } = Klice;
    // Stav převodu na téhle adrese. Stará: { v, kod, id: balík, at: kdy se uložil, do: do kdy platí, otisk: co v něm je, ceka: 1 = ještě ho nikdo
    // nepřevzal, prevzato: kdy hru převzala nová adresa, tady: den, kdy se hráč rozhodl hrát ještě tady, okno: den poslední nabídky }.
    // Nová: { v, prijato: kdy, id: balík, potvrdit: 1 = server to ještě neví, uid, jmeno, mail: komu hra patří, push: 1 = upozornění byla zapnutá,
    // odber: adresa odběru staré adresy, kterou je potřeba smazat, kod, do: pro ikonu na ploše iPhonu, plocha: 1 = rada o ploše už
    // stačila, jiny: účet, ve kterém hráč vědomě zůstal, i když mu převedená hra nepatří }
    const KEY = `${P}prenos`;
    const JOURNAL = `${P}prenosZapis`; // rozdělaný zápis na nové adrese { v, b: balík, k: klíč, s: stav po převzetí }
    const TICKET = `${P}prenosKod`; // sessionStorage: kód z odkazu, než ho hráč převezme (obnovení stránky)
    const PROBE = `${P}prenosMisto`; // zkouška, jestli je v úložišti místo (hned se zase maže)
    const TRIAL = `${P}prenosZkouska`; // převod si tu zkouší vývojář (stupeň zkouska a parametr v adrese)
    const HASH = '#prevod';
    const OWN_KEYS = [KEY, JOURNAL, TICKET, PROBE, TRIAL];
    const HOURS = 48;

    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const obj = (value) => (isObject(value) ? value : {});
    const text = (value) => (typeof value === 'string' ? value : '');
    const num = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
    const parse = (raw) => { try { return typeof raw === 'string' ? JSON.parse(raw) : null; } catch (error) { return null; } };
    const has = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
    // Chyba s druhem, podle kterého obrazovka vybere vysvětlení
    class PrenosError extends Error { constructor(kind, message = kind) { super(message); this.kind = kind; } }

    // --- Kód: 12 znaků po čtyřech, bez dvojic, které se při opisování pletou (O a 0, I a 1 a L, S a 5, Z a 2, B a 8, G a 6, U a V) ---
    const ALPHABET = 'ACDEFGHJKMNPQRTVWXY3479';
    const LENGTH = 12;
    const cryptoOf = () => root.crypto || null;
    const subtle = () => { const api = cryptoOf(); return api && api.subtle ? api.subtle : null; };
    const newCode = (random = (n) => cryptoOf().getRandomValues(new Uint8Array(n))) => {
        let code = '';
        // Bajty nad posledním celým násobkem abecedy se zahazují, ať je každý znak stejně častý
        const top = 256 - (256 % ALPHABET.length);
        while (code.length < LENGTH) for (const byte of random(24)) if (byte < top && code.length < LENGTH) code += ALPHABET[byte % ALPHABET.length];
        return code;
    };
    const formatCode = (code) => String(code).match(/.{1,4}/g).join('-');
    // Co hráč napsal nebo vložil (i celý odkaz, malá písmena, mezery): { code } nebo { error: 'prazdny' | 'znak' | 'delka', char, left }
    const readCode = (input) => {
        let raw = String(input === null || input === undefined ? '' : input);
        const at = raw.lastIndexOf(`${HASH}=`);
        if (at >= 0) raw = raw.slice(at + HASH.length + 1);
        raw = raw.toUpperCase().replace(/[\s\-‐-―_.,]/g, '');
        if (!raw) return { error: 'prazdny' };
        const char = [...raw].find(one => !ALPHABET.includes(one));
        if (char) return { error: 'znak', char };
        return raw.length === LENGTH ? { code: raw } : { error: 'delka', left: LENGTH - raw.length };
    };

    // --- Bajty a text ---
    const bytesOf = (value) => new TextEncoder().encode(value);
    const textOf = (bytes) => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const toBase64 = (bytes) => {
        let out = '';
        for (let i = 0; i < bytes.length; i += 24576) out += btoa(String.fromCharCode.apply(null, bytes.subarray(i, i + 24576)));
        return out;
    };
    const fromBase64 = (value) => { const binary = atob(value); const out = new Uint8Array(binary.length); for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i); return out; };
    const hex = (bytes) => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    const collect = async (stream, limit) => {
        const reader = stream.getReader();
        const parts = [];
        let size = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            size += value.length;
            if (size > limit) { await reader.cancel().catch(() => {}); throw new PrenosError('poskozeny', 'Rozbalený balík je moc velký'); }
            parts.push(value);
        }
        const out = new Uint8Array(size);
        let at = 0;
        for (const part of parts) { out.set(part, at); at += part.length; }
        return out;
    };
    const through = (bytes, stream, limit) => collect(new Blob([bytes]).stream().pipeThrough(stream), limit);

    // --- Klíč a název balíku z kódu ---
    // Jeden pomalý výpočet dá 64 bajtů: první polovina je klíč šifry, druhá název balíku na serveru. Rychlý otisk kódu by šlo z databáze
    // zkoušet miliardkrát za vteřinu, tenhle ne
    const SALT = 'mudrlant-prenos-v1';
    const ROUNDS = 210000;
    const derive = async (code, rounds = ROUNDS) => {
        const api = subtle();
        if (!api) throw new PrenosError('sifra', 'Prohlížeč neumí šifrovat (stránka není přes https)');
        const base = await api.importKey('raw', bytesOf(code), 'PBKDF2', false, ['deriveBits']);
        const bits = new Uint8Array(await api.deriveBits({ name: 'PBKDF2', hash: 'SHA-512', salt: bytesOf(SALT), iterations: rounds }, base, 512));
        return { key: bits.slice(0, 32), id: hex(bits.slice(32)) };
    };

    // --- Balík: písmena MP, verze, příznak komprese, 12 bajtů náhody a zašifrovaný obsah s podpisem (AES-GCM) ---
    const HEAD = 4;
    const IV = 12;
    const MAX_PACK = 3 * 1024 * 1024; // stejně jako server
    const MAX_PLAIN = 16 * 1024 * 1024;
    const aes = (key, use) => subtle().importKey('raw', key, 'AES-GCM', false, [use]);
    const seal = async (content, key, { zip = typeof root.CompressionStream === 'function' } = {}) => {
        const plain = bytesOf(JSON.stringify(content));
        const body = zip ? await through(plain, new root.CompressionStream('gzip'), Infinity) : plain;
        const head = Uint8Array.of(77, 80, 1, zip ? 1 : 0);
        const iv = cryptoOf().getRandomValues(new Uint8Array(IV));
        const secret = new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: head }, await aes(key, 'encrypt'), body));
        const out = new Uint8Array(HEAD + IV + secret.length);
        out.set(head); out.set(iv, HEAD); out.set(secret, HEAD + IV);
        if (out.length > MAX_PACK) throw new PrenosError('velke', 'Postup je na převod moc velký');
        return out;
    };
    // Rozšifruje a celý zkontroluje. Vrací { at, keys: { klíč: text }, info }. Poškozený nebo cizí balík skončí chybou, nic se nezapisuje
    const open = async (bytes, key) => {
        if (!bytes || bytes.length < HEAD + IV + 17 || bytes[0] !== 77 || bytes[1] !== 80) throw new PrenosError('poskozeny');
        if (bytes[2] !== 1 || bytes[3] > 1) throw new PrenosError('novejsi', 'Balík je z novější verze aplikace');
        if (!subtle()) throw new PrenosError('sifra');
        let body = null;
        try {
            body = new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: bytes.slice(HEAD, HEAD + IV), additionalData: bytes.slice(0, HEAD) }, await aes(key, 'decrypt'), bytes.slice(HEAD + IV)));
        } catch (error) { throw new PrenosError('poskozeny'); }
        if (bytes[3] === 1) {
            if (typeof root.DecompressionStream !== 'function') throw new PrenosError('stary', 'Prohlížeč neumí balík rozbalit');
            try { body = await through(body, new root.DecompressionStream('gzip'), MAX_PLAIN); } catch (error) { throw error instanceof PrenosError ? error : new PrenosError('poskozeny'); }
        }
        let content = null;
        try { content = parse(textOf(body)); } catch (error) { content = null; }
        if (!isObject(content) || content.v !== 1 || !isObject(content.keys)) throw new PrenosError('poskozeny');
        const keys = Object.fromEntries(Object.entries(content.keys).filter(([key, raw]) => carried(key) && typeof raw === 'string'));
        // Každý klíč s postupem je JSON. Kdyby některý nebyl, balík je špatně sestavený a zapsat se nesmí ani jeho část
        for (const [key, raw] of Object.entries(keys)) if (kindOf(key) !== 'PHONE' && parse(raw) === null && raw !== 'null') throw new PrenosError('poskozeny', `Klíč ${key} nejde přečíst`);
        return { at: num(content.at), keys, info: obj(content.info) };
    };

    // --- Co se přenáší ---
    // Všechno, co patří hráčům (i odložené postupy dalších účtů v telefonu), a z věcí telefonu jen to, co si hráč sám vybral nebo už viděl.
    // Nikdy přihlášení (SIGN) a zkouška vývojáře (TEST), a to ani z cizího balíku: filtr platí při balení i při převzetí
    const PHONE_TAKE = new Set(`variant sound reviewOn tutorial tips account news history dnesHry hrajDal mapGap fakt pohyb zvukTurnaj zvukHry conquestZvuky mystery-zare nestAlbumBig
        nestBurzaDruh nestProfileTab nestSpinTip nestPetTip nestUkazatele hadejCo.pravidla vahy.pravidla quizSkipIntro tourPromo turnajPripominka`.trim().split(/\s+/).map(name => P + name));
    // Rozehraný duel proti člověku má svoje zařízení, nabídka upozornění se má na nové adrese ukázat znovu a návrat z přihlášení patří staré adrese
    const LEAVE = new Set(['duelHraje', 'pushOffer', 'nickPending', 'quizLogin', 'weekendLogin'].map(name => P + name));
    const carried = (key) => {
        if (LEAVE.has(key) || OWN_KEYS.includes(key)) return false;
        const kind = kindOf(key);
        return ['SWAP', 'OWN', 'INSIDE', 'MANY', 'WAIT'].includes(kind) || (kind === 'PHONE' && PHONE_TAKE.has(key));
    };
    // Všechny klíče aplikace v úložišti { klíč: text }
    const snapshot = (storage) => {
        const names = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter(key => typeof key === 'string' && key.startsWith(P));
        return Object.fromEntries(names.map(key => [key, storage.getItem(key)]).filter(([, raw]) => typeof raw === 'string'));
    };
    const picked = (all) => Object.fromEntries(Object.entries(all).filter(([key]) => carried(key)));
    // Otisk obsahu: změnilo se od posledního uložení něco? (klíče seřazené, ať nezáleží na pořadí v úložišti)
    const printOf = (keys) => { let h = 5381; for (const key of Object.keys(keys).sort()) { const line = `${key}=${keys[key]};`; for (let i = 0; i < line.length; i++) h = (h * 33 ^ line.charCodeAt(i)) >>> 0; } return h.toString(36); };

    // --- Úpravy při převzetí ---
    // Nová adresa je pro server i pro slučování s účtem další zařízení. Kdyby obě počítala pod stejným číslem, přepisovaly by si útraty v Hnízdě
    // a odehrané hry. Hnízdo si při první útratě založí nové číslo samo (me), počítadla dostanou značku copy (bonus-sync.js copied)
    const copyMeta = (meta) => (isObject(meta) && typeof meta.device === 'string' && meta.device ? { ...meta, copy: true } : meta);
    const freshNest = (nest) => { if (!isObject(nest)) return nest; const { me, ...rest } = nest; return rest; };
    const change = (keys, key, make) => { if (!has(keys, key)) return; const value = parse(keys[key]); if (isObject(value)) keys[key] = JSON.stringify(make(value)); };
    const META = `${P}bonussync`;
    const adapt = (taken) => {
        const keys = { ...taken };
        change(keys, META, copyMeta);
        change(keys, `${P}bonusUcty`, all => Object.fromEntries(Object.entries(all).map(([id, share]) => [id, isObject(share) && share.d ? { ...share, k: true } : share])));
        change(keys, `${P}hnizdo`, freshNest);
        change(keys, `${P}hnizdoUcty`, all => Object.fromEntries(Object.entries(all).map(([id, nest]) => [id, freshNest(nest)])));
        for (const key of Object.keys(keys)) if (key.startsWith(BUNDLE)) change(keys, key, bundle => (isObject(bundle.data) && isObject(bundle.data[META]) ? { ...bundle, data: { ...bundle.data, [META]: copyMeta(bundle.data[META]) } } : bundle));
        // Přihlášení se nepřenáší: místo uvítání nového hráče se rovnou otevře jeho hra a o přihlášení si řekne karta (prenos-ui.js)
        keys[`${P}account`] = '"host"';
        return keys;
    };
    // Balí se na staré adrese: hra bez účtu ještě číslo zařízení nemá. Dostane ho teď, ať po přihlášení na obou adresách účet pozná, že jde o
    // stejné odehrané hry, a nespočítá je dvakrát. Vrací nový text klíče bonussync, nebo null, když se nic nemění
    const named = (raw, makeDevice) => { const meta = obj(parse(raw)); return meta.device ? null : JSON.stringify({ v: 1, ...meta, device: makeDevice() }); };

    // --- Souhrn postupu pro hráče ---
    // Komu postup patří: účet z OWNER ('' = hra bez účtu), jméno z posledního známého profilu
    const ownerOf = (keys) => { const uid = text(obj(parse(keys[OWNER])).uid); return uid === Klice.GUEST ? '' : uid; };
    const summary = (keys, { levelOf = () => 0 } = {}) => {
        const at = (name) => obj(parse(keys[P + name]));
        const progress = at('progress');
        const counters = obj(progress.counters);
        const profile = at('profileSnapshot');
        const uid = ownerOf(keys);
        const others = new Set(Object.keys(keys).filter(key => key.startsWith(BUNDLE)).map(key => key.slice(BUNDLE.length).split('.')[0]).filter(id => id !== uid));
        const xp = num(progress.xp);
        return {
            xp, level: levelOf(xp), days: num(counters.days), last: /^\d{4}-\d{2}-\d{2}$/.test(counters.lastDay) ? counters.lastDay : '',
            answered: num(counters.answered), badges: Object.keys(obj(progress.badges)).length, animals: Object.keys(obj(at('hnizdo').c)).length,
            uid, name: uid && profile.id === uid ? text(profile.display_name).slice(0, 40) : '', others: others.size
        };
    };
    // Je tu něco, o co by hráč mohl přijít?
    const used = (keys) => {
        const values = Object.fromEntries(Object.entries(keys).filter(([key]) => ['SWAP', 'OWN'].includes(kindOf(key))).map(([key, raw]) => [key, parse(raw)]));
        const nest = obj(values[`${P}hnizdo`]);
        return Klice.used(values) || ['c', 'x'].some(part => Object.keys(obj(nest[part])).length > 0) || Object.keys(keys).some(key => key.startsWith(BUNDLE)) || Object.keys(obj(values[`${P}hnizdoUcty`])).length > 0;
    };

    // --- Zápis na nové adrese ---
    // Klíče, které po převzetí nemají zůstat: všechno, co patřilo dosavadní hře tady
    const cleared = (key) => ['SWAP', 'OWN', 'INSIDE', 'MANY', ''].includes(kindOf(key)) && !OWN_KEYS.includes(key);
    // Přepíše úložiště hrou z balíku. signOut = přihlášený účet je jiný, než komu hra patří. Povede se celé, nebo se vrátí, co tu bylo.
    // Klíče WAIT (třeba výzva, kvůli které hráč přišel) mají přednost ty, které už tu čekají
    const write = (storage, taken, { signOut = false } = {}) => {
        const before = snapshot(storage);
        const next = Object.fromEntries(Object.entries(adapt(taken)).filter(([key]) => !(kindOf(key) === 'WAIT' && has(before, key))));
        try {
            for (const key of Object.keys(before)) if ((cleared(key) || (signOut && key === `${P}auth`)) && !has(next, key)) storage.removeItem(key);
            // Nejdřív se uvolní místo po starých hodnotách, pak se píšou nové
            for (const key of Object.keys(next)) if (has(before, key) && before[key] !== next[key]) storage.removeItem(key);
            for (const [key, raw] of Object.entries(next)) if (storage.getItem(key) !== raw) storage.setItem(key, raw);
            for (const [key, raw] of Object.entries(next)) if (storage.getItem(key) !== raw) throw new PrenosError('misto', `Klíč ${key} se nezapsal`);
            return true;
        } catch (error) {
            const now = snapshot(storage);
            for (const key of Object.keys(now)) if (!has(before, key)) storage.removeItem(key);
            for (const key of Object.keys(before)) if (now[key] !== undefined && now[key] !== before[key]) storage.removeItem(key);
            for (const [key, raw] of Object.entries(before)) if (storage.getItem(key) !== raw) storage.setItem(key, raw);
            throw error instanceof PrenosError ? error : new PrenosError('misto', String(error && error.message));
        }
    };
    // Celé převzetí: rozdělaný převod do JOURNAL, zápis, stav. Zavře-li se aplikace kdykoli mezitím, resume() ho dokončí
    const take = async (storage, { pack, key, state }) => {
        const content = await open(pack, key);
        try { storage.setItem(JOURNAL, JSON.stringify({ v: 1, b: toBase64(pack), k: toBase64(key), s: state })); } catch (error) { dropJournal(storage); throw new PrenosError('misto'); }
        return finish(storage, content, state);
    };
    const dropJournal = (storage) => { try { storage.removeItem(JOURNAL); } catch (error) { /* úložiště nejde ani číst */ } };
    const finish = (storage, content, state) => {
        const uid = ownerOf(content.keys);
        const signed = text(obj(obj(parse(storage.getItem(`${P}auth`))).user).id);
        const remember = () => { try { storage.setItem(KEY, JSON.stringify(state)); return true; } catch (error) { return false; } };
        try {
            write(storage, content.keys, { signOut: Boolean(uid && signed && signed !== uid) });
        } catch (error) {
            // Nepovedlo se: původní hra je zpátky a převod se sám od sebe opakovat nemá, rozhodne hráč
            dropJournal(storage);
            throw error;
        }
        // Nevejde-li se stav vedle rozdělaného převodu, po jeho smazání už ano
        const kept = remember();
        dropJournal(storage);
        if (!kept) remember();
        return content;
    };
    const pending = (storage) => { try { return storage.getItem(JOURNAL) !== null; } catch (error) { return false; } };
    // Dokončí zápis přerušený zavřením aplikace. Nejde-li přečíst ani rozdělaný převod, jen se uklidí
    const resume = async (storage) => {
        const journal = parse(storage.getItem(JOURNAL));
        let content = null;
        try { content = await open(fromBase64(text(obj(journal).b)), fromBase64(text(obj(journal).k))); } catch (error) { dropJournal(storage); throw error instanceof PrenosError ? error : new PrenosError('poskozeny'); }
        return finish(storage, content, obj(journal.s));
    };

    // --- Adresy a stupně zapnutí (config.js prenos) ---
    const STAGES = ['vypnuto', 'zkouska', 'vsem'];
    const configOf = (config) => {
        const raw = obj(obj(config).prenos);
        const url = (value) => { try { const parsed = new URL(text(value)); return parsed.origin + parsed.pathname; } catch (error) { return ''; } };
        return { stage: STAGES.includes(raw.stupen) ? raw.stupen : 'vypnuto', from: url(raw.stara), to: url(raw.nova) };
    };
    // Kde aplikace běží: 'stara', 'nova', nebo '' (jinde se převod neděje). Rozhoduje původ a složka aplikace
    const roleOf = (href, { from, to }) => {
        let here = null;
        try { here = new URL(href); } catch (error) { return ''; }
        const inside = (base) => { if (!base) return false; const { origin, pathname } = new URL(base); return here.origin === origin && here.pathname.startsWith(pathname.replace(/[^/]*$/, '')); };
        return inside(to) ? 'nova' : inside(from) ? 'stara' : '';
    };
    // Odkaz na novou adresu. Kód je za #, takže ho prohlížeč nikam neposílá
    const linkTo = (to, code) => `${to}${HASH}=${formatCode(code)}`;
    // Část adresy za # patřící převodu: null = nic, jinak { code } nebo { error }, holé #prevod = { error: 'prazdny' }
    const readHash = (hash) => { const value = text(hash); return value === HASH || value.startsWith(`${HASH}=`) ? readCode(value.slice(HASH.length + 1)) : null; };
    // Odkazy do hry (výzva, skupina, Dobývání, pozvánka, upozornění), které má převedený hráč otevřít rovnou na nové adrese
    const LINKS = ['vyzva', 'skupina', 'dobyvani', 'pritel', 'duel', 'hnizdo', 'tab'];
    const forward = (search, to) => {
        const params = new URLSearchParams(text(search));
        return LINKS.some(name => params.has(name)) ? `${to}?${params}` : '';
    };

    // --- Server (schéma 125) ---
    // Volá se veřejným klíčem i u přihlášeného: převod na účtu nestojí a přihlášení může být zrovna prošlé.
    // Vrací odpověď funkce. Chyby: 'sit' = bez spojení, 'chybi' = databáze převod ještě neumí, 'server' = jiná chyba
    const server = ({ url, key, fetch = root.fetch && root.fetch.bind(root), wait = 20000 }) => {
        const call = async (name, body, limit = wait) => {
            const stop = typeof AbortController === 'function' ? new AbortController() : null;
            const timer = stop ? setTimeout(() => stop.abort(), limit) : 0;
            let response = null;
            let answer = null;
            try {
                response = await fetch(`${String(url).replace(/\/+$/, '')}/rest/v1/rpc/${name}`, {
                    method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), ...(stop ? { signal: stop.signal } : {})
                });
                if (response.ok) answer = await response.json();
            } catch (error) { throw new PrenosError('sit'); } finally { clearTimeout(timer); }
            if (response.status === 404) throw new PrenosError('chybi');
            if (!response.ok) throw new PrenosError('server', `Server odpověděl ${response.status}`);
            return answer;
        };
        return {
            save: async (id, pack) => {
                // Velký postup přes pomalé mobilní připojení potřebuje víc času než dotaz na stav
                const answer = obj(await call('prenos_ulozit', { p_id: id, p_data: toBase64(pack) }, wait * 5));
                if (answer.ok) return { until: num(answer.do) };
                if (answer.duvod === 'prevzato') return { taken: num(answer.prevzato) || Date.now() };
                throw new PrenosError(['plno', 'velke', 'casto'].includes(answer.duvod) ? answer.duvod : 'server');
            },
            // null = kód server nezná, nebo už neplatí
            load: async (id) => { const answer = await call('prenos_vyzvednout', { p_id: id }, wait * 5); return isObject(answer) && answer.data ? { pack: fromBase64(answer.data), saved: num(answer.ulozeno), until: num(answer.do) } : null; },
            confirm: async (id) => Boolean(await call('prenos_potvrdit', { p_id: id })),
            state: async (id) => { const answer = await call('prenos_stav', { p_id: id }); return isObject(answer) ? { valid: Boolean(answer.platne), until: num(answer.do), taken: num(answer.prevzato) } : null; },
            // Umí databáze převod? Zeptá se na balík, který neexistuje
            ready: async () => { try { await call('prenos_stav', { p_id: '0'.repeat(64) }); return true; } catch (error) { if (error.kind === 'chybi') return false; throw error; } }
        };
    };

    return {
        KEY, JOURNAL, TICKET, PROBE, TRIAL, HASH, HOURS, ALPHABET, LENGTH, ROUNDS, MAX_PACK, META, LINKS, PrenosError,
        newCode, formatCode, readCode, derive, seal, open, toBase64, fromBase64, carried, snapshot, picked, printOf, adapt, named, ownerOf, summary, used, write, take, resume, pending,
        configOf, roleOf, linkTo, readHash, forward, server
    };
});

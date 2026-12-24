// Postup podle účtu (docs/sovicka/113-postup-podle-uctu.md): na telefonu, kde se střídá víc účtů, má každý jen svůj. Který klíč komu patří,
// je v postup-klice.js. Pod klíči SWAP leží vždy postup toho, kdo je na řadě, a čtou ho všechny části aplikace beze změny. Čí je, říká
// OWNER. Postup ostatních je odložený v balíčcích (BUNDLE + číslo účtu + pořadí střídání, platí poslední).
// - Střídá se jen při startu aplikace (start), dřív než cokoli postup přečte. Přihlásí-li se jiný účet za běhu, aplikace se jednou načte
//   znovu (check). Rozehraná hra tak nikdy nedrží v paměti postup jednoho hráče nad daty druhého.
// - Pořadí: založit balíček nového, odložit balíček starého, zapsat značku `to`, vyměnit klíče, zapsat majitele, smazat vyzvednutý balíček.
//   Od značky jsou v balíčcích oba celí, takže se výměna dá kdykoli zopakovat. Chybí-li balíček a značka je zapsaná, dokončila to jiná karta.
// - Karta, která ještě běží s účtem, jenž už na řadě není, čte a píše do jeho balíčku (read, write).
// - Po odhlášení zůstane na řadě poslední účet. Co se nahraje bez účtu na novém telefonu, dostane první přihlášený.
// Načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory(typeof module === 'object' && module.exports ? require('./postup-klice.js') : root.MudrlantPostupKlice);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPostupUcty = api;
})(typeof self !== 'undefined' ? self : this, (Klice) => {
    'use strict';
    const { P, OWNER, BUNDLE, SWAP, kindOf } = Klice;
    const PROGRESS = `${P}progress`;
    // Mezipaměť, kterou si aplikace stáhne znovu: maže se, jen když na výměnu nestačí místo
    const CACHE = /^mudrlant\.(answerStats\.topic\.|wiki$)/;
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const has = (object, key) => isObject(object) && Object.prototype.hasOwnProperty.call(object, key);
    const parse = (raw) => { try { return raw === null ? null : JSON.parse(raw); } catch (error) { return null; } };
    const text = (value) => (typeof value === 'string' ? value : '');
    const hash = (value) => { let h = 5381; for (let i = 0; i < value.length; i++) h = (h * 33 ^ value.charCodeAt(i)) >>> 0; return `${h.toString(36)}.${value.length}`; };

    // --- Balíček: { v, keys: [klíče, o kterých rozhoduje], data: { klíč: hodnota }, raw: { klíč: text }, host? } ---
    // raw = hodnota, kterou by JSON nevrátil znak po znaku stejnou. Klíč z keys, který v data ani raw není, v telefonu nebyl
    // Postup v balíčku je podepsaný majitelem (u), viz tend: podle toho se pozná, že mezitím běžela starší verze aplikace
    const signed = (values, id) => (isObject(values[PROGRESS]) ? { ...values, [PROGRESS]: { ...values[PROGRESS], u: id } } : values);
    const pack = (values, keys) => {
        const bundle = { v: 1, keys: [...keys], data: {}, raw: {} };
        for (const [key, raw] of Object.entries(values)) {
            const value = parse(raw);
            if (JSON.stringify(value) === raw) bundle.data[key] = value; else bundle.raw[key] = raw;
        }
        return bundle;
    };
    const unpack = (bundle, key) => (has(bundle.raw, key) ? bundle.raw[key] : has(bundle.data, key) ? JSON.stringify(bundle.data[key]) : null);
    const valuesOf = (bundle) => ({ ...bundle.data, ...Object.fromEntries(Object.entries(bundle.raw).map(([key, raw]) => [key, parse(raw)]).filter(([, value]) => value !== null)) });
    const bundleFrom = (id, values, keys, more = {}) => ({ v: 1, keys: [...keys], data: signed(values, id), raw: {}, ...more });

    // storage() = localStorage, uid() = účet z uloženého přihlášení ('' = nikdo), frozen() = běží zkouška vývojáře (postup v telefonu je
    // zkušební a nesmí se odložit), settle(účet) = srovná oddělení, která mají vlastní pravidla (počítadla, ochrany série), aby v telefonu
    // patřila tomuhle účtu, false = nepovedlo se. bonus a rewards = spojení s hostem (postup-klice.js join), today() = dnešní den
    // (kopie pro druhý účet je bez dneška v denních hrách), reload() = načíst aplikaci znovu
    const create = ({ storage, uid, frozen = () => false, settle = () => true, bonus = null, rewards = null, today = () => '', reload = () => {} }) => {
        const get = (key) => { try { return storage().getItem(key); } catch (error) { return null; } };
        const put = (key, raw) => {
            try {
                if (raw === null) storage().removeItem(key); else if (storage().getItem(key) !== raw) storage().setItem(key, raw);
                return true;
            } catch (error) { return false; }
        };
        const names = () => { try { const box = storage(); return Array.from({ length: box.length }, (_, i) => box.key(i)).filter(key => typeof key === 'string'); } catch (error) { return []; } };
        // Zápis, na kterém výměna stojí: když není místo, smaže se nejdřív mezipaměť
        const keep = (key, raw) => put(key, raw) || (names().filter(name => CACHE.test(name)).forEach(name => put(name, null)), put(key, raw));

        // --- Majitel { v, uid, n: kolikrát se střídalo, keys: klíče, které se střídají, m: postup v telefonu nese podpis
        // majitele (jen když je účtů víc), to: rozdělané střídání gone: účet uid se právě maže } ---
        let seen = { raw: null, rec: null };
        const stored = () => {
            const raw = get(OWNER);
            if (raw !== seen.raw) {
                const rec = parse(raw);
                seen = { raw, rec: isObject(rec) && typeof rec.uid === 'string' ? { v: 1, uid: rec.uid, n: Number.isFinite(rec.n) ? rec.n : 0, keys: Array.isArray(rec.keys) ? rec.keys.filter(swappable) : [], ...(rec.m ? { m: 1 } : {}), ...(typeof rec.to === 'string' && rec.to ? { to: rec.to } : {}), ...(rec.gone ? { gone: 1 } : {}) } : null };
            }
            return seen.rec;
        };
        // Než si postup začal majitele pamatovat: účet, který se s telefonem sloučil naposledy. Má-li balíček, v telefonu není ten jeho
        const last = () => text((parse(get(`${P}bonussync`)) || {}).user) || text((parse(get(`${P}hnizdoUcet`)) || {}).uid);
        const owner = () => { const rec = stored(); if (rec) return rec; const id = last(); return { v: 1, uid: id && !nameOf(id) ? id : '', n: 0, keys: [] }; };
        const swappable = (key) => typeof key === 'string' && key.startsWith(P) && ['SWAP', ''].includes(kindOf(key));
        const signedNow = (id) => { const progress = readName('progress'); return !isObject(progress) || progress.u === id; };
        const setOwner = (rec) => { const { to, m, ...rest } = rec; return keep(OWNER, JSON.stringify({ ...rest, keys: [...new Set([...SWAP, ...rec.keys])], ...(parked().length && signedNow(rec.uid) ? { m: 1 } : {}), ...(to ? { to } : {}) })); };

        // Název balíčku nese pořadí střídání, při kterém vznikl. Smazání vyzvednutého tak nikdy nesmaže novější, který mezitím odložila jiná
        // karta. Všechny balíčky: [{ id, n, key }] od nejstaršího
        const parked = () => names().filter(key => key.startsWith(BUNDLE)).map(key => { const [id, n] = key.slice(BUNDLE.length).split('.'); return { id, n: Number(n) || 0, key }; }).sort((a, b) => a.n - b.n);
        const nameOf = (id) => { const mine = parked().filter(entry => entry.id === id); return mine.length ? mine[mine.length - 1].key : ''; };
        const newName = (id, rec) => `${BUNDLE}${id}.${rec.n}`;
        // Účty s odloženým postupem (bez toho, kdo je na řadě)
        const bundles = () => { const rec = stored(); return [...new Set(parked().map(entry => entry.id))].filter(id => !rec || rec.to !== undefined || rec.uid !== id); };
        const bundleOf = (id) => {
            const key = nameOf(id);
            const raw = key ? parse(get(key)) : null;
            return isObject(raw) ? { ...raw, keys: Array.isArray(raw.keys) ? raw.keys.filter(swappable) : [], data: isObject(raw.data) ? raw.data : {}, raw: isObject(raw.raw) ? raw.raw : {} } : null;
        };
        const keysOf = (...lists) => [...new Set([...SWAP, ...lists.flat()])];
        const phone = (keys) => Object.fromEntries(keys.map(key => [key, get(key)]).filter(([, raw]) => raw !== null));
        const readName = (name) => parse(get(P + name));
        const copyFor = (id) => Klice.copy(readName, id, today());
        // Účty, které na telefonu už hrály. Hnízdo, počítadla a ochrany je znají až od 24. 12. 2026, starší přihlášení prozradí jen otázka na
        // přezdívku a obrázek, dárky a připsaná XP
        const known = () => {
            const at = (name) => { const value = readName(name); return isObject(value) ? value : {}; };
            const ids = (name) => { const value = readName(name); return Array.isArray(value) ? value : []; };
            const met = at('hnizdoUcet').met;
            const maps = ['bonusUcty', 'ochranaUcty', 'duelUcty', 'giftSeen', 'pushOffer', 'tourXpClaim', 'conquestPaid'].flatMap(name => Object.keys(at(name)));
            return [...new Set([...(Array.isArray(met) ? met : []), ...maps, ...ids('nickAsked'), ...ids('avatarAsked'), ...Object.keys(isObject(at('bets').users) ? at('bets').users : {})])]
                .filter(id => typeof id === 'string' && !['', 'to', 'host'].includes(id));
        };

        // Klíče, které se začaly střídat až po odložení balíčku (starší verze aplikace je měla společné): účet dostane kopii jako při přechodu.
        // own = v telefonu leží jeho vlastní, vezme si je celé
        const widen = (id, keys, own = false) => {
            const bundle = bundleOf(id);
            const missing = bundle ? keys.filter(key => !bundle.keys.includes(key)) : [];
            if (!missing.length) return true;
            const extra = own ? pack(phone(missing), []) : { data: copyFor(id), raw: {} };
            for (const key of missing) for (const part of ['data', 'raw']) if (has(extra[part], key)) bundle[part][key] = extra[part][key];
            return keep(nameOf(id), JSON.stringify({ ...bundle, keys: [...bundle.keys, ...missing] }));
        };

        // --- Výměna ---
        let stuck = false; // na výměnu nestačilo místo: na obrazovce zůstane postup předchozího účtu a nic se nikam neposílá
        const replace = (keys, valueOf) => { for (const key of keys) if (valueOf(key) === null) put(key, null); return keys.every(key => { const raw = valueOf(key); return raw === null || keep(key, raw); }); };
        // Druhá půlka: účet rec.to na řadu. intact = klíče v telefonu jsou celé předchozího majitele (ne z přerušené výměny)
        const finish = (rec, intact) => {
            const { to, ...rest } = rec;
            const taken = nameOf(to);
            const next = bundleOf(to);
            if (!next) return setOwner({ ...rest, uid: to, n: rec.n + 1 });
            const keys = keysOf(rec.keys, next.keys);
            const back = rec.uid ? bundleOf(rec.uid) : null;
            const before = back ? (key) => unpack(back, key) : intact ? ((all) => (key) => (has(all, key) ? all[key] : null))(phone(keys)) : null;
            if (replace(keys, key => unpack(next, key)) && setOwner({ ...rest, keys, uid: to, n: rec.n + 1 })) { put(taken, null); return true; }
            // Nevešlo se to: předchozí postup zpátky. Kdyby nešel vrátit ani ten, zůstane značka a oba balíčky, zkusí se to při dalším startu
            if (before && replace(keys, before) && setOwner(rest) && back) put(nameOf(rec.uid), null);
            return false;
        };
        // Vystřídá účet id. true = hotovo, false = nevešlo se, null = mezitím střídala jiná karta, zkusit znovu
        const swap = (rec, id) => {
            const moved = () => { const now = owner(); return now.uid !== rec.uid || now.n !== rec.n || now.to !== undefined; };
            const waiting = bundleOf(id);
            if (!rec.uid) {
                // Host u telefonu, kde má účet balíček (jiný účet se tu smazal): co host nahrál, se k účtu přidá, právě jednou (host = otisk)
                const guest = phone(keysOf(rec.keys));
                const values = valuesOf(pack(guest, []));
                const print = hash(JSON.stringify(guest));
                if (Klice.used(values) && waiting.host !== print) {
                    const joined = Klice.join(valuesOf(waiting), values, { add: !waiting.host, bonus, rewards });
                    if (!keep(nameOf(id), JSON.stringify(bundleFrom(id, joined, keysOf(waiting.keys), { host: print })))) return false;
                }
            } else {
                if (!settle(rec.uid)) return false;
                if (!waiting && !keep(newName(id, rec), JSON.stringify(bundleFrom(id, known().includes(id) ? copyFor(id) : Klice.blank(), keysOf(rec.keys))))) return false;
                const keys = keysOf(rec.keys);
                const bundle = pack(phone(keys), keys);
                const mine = JSON.stringify({ ...bundle, data: signed(bundle.data, rec.uid) });
                if (moved()) return null;
                if (!keep(newName(rec.uid, rec), mine)) return false;
            }
            const marked = { ...rec, to: id };
            return setOwner(marked) && finish(marked, true);
        };

        // --- Údržba balíčků před střídáním ---
        const tend = (rec) => {
            // Balíčky, které už někdo vyzvedl (aplikace se zavřela dřív, než je smazala)
            for (const { id, n, key } of parked()) if (id === rec.uid ? n < rec.n : key !== nameOf(id)) put(key, null);
            const waiting = bundles();
            // Mezitím běžela starší verze aplikace (podpis majitele z postupu smaže): kdo v ní hrál, má svoje dny a rekordy mezi klíči v telefonu
            const older = Boolean((stored() || {}).m) && !signedNow(rec.uid);
            const played = older ? [last(), text((readName('hnizdoUcet') || {}).uid), uid(), ...Object.keys(readName('bonusUcty') || {})] : [];
            for (const id of waiting) {
                widen(id, keysOf(rec.keys));
                const bundle = played.includes(id) ? bundleOf(id) : null;
                if (!bundle) continue;
                const values = Klice.join(valuesOf(bundle), copyFor(id));
                put(nameOf(id), JSON.stringify({ ...bundle, data: values, raw: Object.fromEntries(Object.entries(bundle.raw).filter(([key]) => !has(values, key))) }));
            }
            // Přechod: druhý účet, který tu už hrál, dostane kopii hned, ne až to, co mezitím nahraje ten první
            if (rec.uid) for (const id of known()) if (id !== rec.uid && !waiting.includes(id)) put(newName(id, rec), JSON.stringify(bundleFrom(id, copyFor(id), keysOf(rec.keys))));
        };

        // --- Tahle karta ---
        let page = null; // { uid, n } = čí postup karta ukazuje
        let leaving = false;
        const onTurn = () => { const rec = stored(); return !page || (rec ? rec.to === undefined && (rec.uid === page.uid || (!page.uid && rec.n === page.n)) : !page.uid); };
        const swapped = new Set(SWAP);
        const slot = (key) => (page && swapped.has(key) && !onTurn() ? page.uid : null);
        // Čtení a zápis klíče (text) pro tuhle kartu. write vrací false, když se zápis nepovedl
        const read = (key) => { const id = slot(key); if (id === null) return get(key); const bundle = id ? bundleOf(id) : null; return bundle ? unpack(bundle, key) : null; };
        const write = (key, raw) => {
            const id = slot(key);
            if (id === null) return put(key, raw);
            const bundle = id ? bundleOf(id) : null;
            if (!bundle) return false;
            delete bundle.data[key]; delete bundle.raw[key];
            if (raw !== null) { const one = pack({ [key]: raw }, []); Object.assign(bundle.data, one.data); Object.assign(bundle.raw, one.raw); }
            return put(nameOf(id), JSON.stringify(bundle));
        };
        // Postup s podpisem majitele (jen když je na telefonu víc účtů): starší verze aplikace ho při uložení zahodí a tak se pozná (tend)
        const sign = (progress) => { const rec = stored(); return rec && rec.m && page ? { ...progress, u: page.uid } : progress; };

        const start = () => {
            page = null;
            stuck = false;
            if (stored() && stored().gone) wipe(stored().uid);
            if (!frozen()) {
                for (let tries = 0; tries < 4; tries++) {
                    let rec = owner();
                    if (rec.to !== undefined) {
                        const keys = keysOf(rec.keys);
                        if (!widen(rec.uid, keys, true) || !widen(rec.to, keys) || !finish(rec, false)) { stuck = true; break; }
                        rec = owner();
                    }
                    // Majitel se zapíše dřív než první balíček: přeruší-li se přechod, ví se, čí postup v telefonu leží
                    if (rec.uid && !stored() && !setOwner(rec)) { stuck = Boolean(uid()) && uid() !== rec.uid; break; }
                    tend(rec);
                    const id = uid();
                    if (!id || id === rec.uid) { if (rec.uid) setOwner(rec); break; }
                    // Nový telefon: co se nahrálo bez účtu, patří prvnímu přihlášenému
                    if (!rec.uid && !nameOf(id)) { setOwner({ ...rec, uid: id }); break; }
                    const done = swap(rec, id);
                    if (done === null) continue;
                    stuck = !done;
                    break;
                }
                const rec = stored();
                if (rec && rec.uid && rec.to === undefined) {
                    settle(rec.uid);
                    if (parked().length && !(rec.m && signedNow(rec.uid))) {
                        if (!signedNow(rec.uid)) put(PROGRESS, JSON.stringify({ ...readName('progress'), u: rec.uid }));
                        setOwner(rec);
                    }
                }
            }
            const rec = stored() || { uid: '', n: 0 };
            page = { uid: rec.uid || rec.to || '', n: rec.n };
            return page.uid;
        };
        const leave = () => { if (!leaving) { leaving = true; reload(); } return true; };
        // Po přihlášení, po změně v jiné kartě a po návratu do aplikace. true = postup v telefonu patří někomu jinému, aplikace se načte znovu
        const check = () => {
            if (!page || stuck || frozen()) return false;
            if (leaving || !onTurn()) return leave();
            const rec = stored() || { v: 1, uid: '', n: 0, keys: [] };
            page.uid = rec.uid;
            const id = uid();
            if (!id || id === rec.uid) return false;
            if (rec.uid || nameOf(id)) return leave();
            if (setOwner({ ...rec, uid: id })) page.uid = id;
            return false;
        };
        // Patří postup v telefonu účtu id (nebo zatím nikomu)? Jinak se nic nesmí odeslat ani připsat
        const mine = (id) => { const rec = stored(); return (onTurn() && (!rec || !rec.uid || rec.uid === id)) || frozen(); };

        // --- Export a smazání ---
        // Klíče telefonu jen s tím, co patří účtu id: { klíč: hodnota }. Odložené postupy ostatních a cizí záznamy v nich nejsou. Hnízdo a duel
        // vybírá aplikace (mají vlastní oddělení)
        const exported = (id, all) => {
            const out = {};
            const here = mine(id) && !frozen();
            for (const [key, value] of Object.entries(all)) {
                const kind = kindOf(key);
                if (kind === 'OWN' && ![`${P}hnizdo`, `${P}duel`].includes(key)) continue;
                if (kind === 'MANY') { const part = Klice.MANY[key].mine(value, id); if (part !== null) out[key] = part; continue; }
                if (kind === 'INSIDE') { const who = Klice.INSIDE[key](value); if (!who || who === id || who === 'host') out[key] = value; continue; }
                if (kind === 'SWAP' && !here) continue;
                const own = Klice.prune(key, value, who => who !== id && who !== 'host');
                if (own !== null || value === null) out[key] = own;
            }
            return out;
        };
        // Balíček jiného účtu bez záznamů smazaného id (z doby, kdy byl postup společný)
        const cleaned = (raw, id) => {
            const bundle = raw && raw.includes(id) ? parse(raw) : null;
            if (!isObject(bundle) || !isObject(bundle.data)) return raw;
            const data = Object.fromEntries(Object.entries(bundle.data).map(([key, value]) => [key, Klice.prune(key, value, who => who === id)]).filter(([, value]) => value !== null));
            return JSON.stringify({ ...bundle, data });
        };
        // Smazaný účet id pryč z telefonu, ostatní zůstanou: { klíč: text, nebo null = smazat }. Bez dalšího účtu zmizí všechno jako dřív,
        // s ním zůstanou i věci telefonu
        const without = (id) => {
            const shared = bundles().some(other => other !== id);
            const all = names().filter(key => key.startsWith(P) || key.startsWith('geoQuiz') || key === 'geoSessionState');
            const out = Object.fromEntries(all.map(key => [key, null]));
            const keepValue = (key, value) => { if (value !== null && value !== undefined) out[key] = JSON.stringify(value); };
            const others = (key) => { const { [id]: gone, to, ...rest } = isObject(parse(get(key))) ? parse(get(key)) : {}; return rest; };
            for (const key of all) {
                const kind = kindOf(key);
                if (key === OWNER) continue;
                if (key.startsWith(BUNDLE)) { if (!key.startsWith(`${BUNDLE}${id}.`)) out[key] = cleaned(get(key), id); continue; }
                if (kind === 'MANY') keepValue(key, Klice.MANY[key].rest(parse(get(key)), id));
                if (kind === 'INSIDE') { const who = Klice.INSIDE[key](parse(get(key))); if (who && who !== id && who !== 'host') out[key] = get(key); }
                if (kind === 'PHONE' && shared) out[key] = get(key);
            }
            // Klíče s vlastním oddělením: jen odložené díly ostatních
            for (const key of [`${P}ochranaUcty`, `${P}bonusUcty`, `${P}duelUcty`]) { const rest = others(key); if (Object.keys(rest).length) keepValue(key, rest); }
            const duel = readName('duel');
            if (isObject(duel) && duel.uid && duel.uid !== id) out[`${P}duel`] = get(`${P}duel`);
            const nests = others(`${P}hnizdoUcty`);
            const nest = isObject(readName('hnizdoUcet')) ? readName('hnizdoUcet') : {};
            if (nest.uid && nest.uid !== id && readName('hnizdo')) nests[nest.uid] = readName('hnizdo');
            if (Object.keys(nests).length) {
                const rest = (list) => (Array.isArray(list) ? list.filter(other => other !== id) : []);
                keepValue(`${P}hnizdoUcty`, nests);
                keepValue(`${P}hnizdoUcet`, { v: 1, uid: '', met: rest(nest.met), one: rest(nest.one) });
            }
            return out;
        };
        // Přeruší-li se mazání, dokončí ho další start (značka gone). Nejdřív se zapíše, co zůstane ostatním, pak se maže zbytek
        const wipe = (id) => {
            if (!id) return;
            keep(OWNER, JSON.stringify({ v: 1, uid: id, n: 0, keys: [], gone: 1 }));
            const plan = Object.entries(without(id));
            const late = (key) => (key === `${P}hnizdoUcet` ? 1 : 0);
            for (const [key, raw] of plan) if (raw !== null && !late(key)) keep(key, raw);
            for (const [key, raw] of plan) if (raw === null && key !== OWNER) put(key, null);
            for (const [key, raw] of plan) if (raw !== null && late(key)) keep(key, raw);
            put(OWNER, null);
            // Do načtení stránky už tahle karta nic nezapíše
            page = { uid: '-', n: -1 };
        };
        return { start, check, mine, read, write, sign, exported, wipe, owner: () => (page ? page.uid : owner().uid), stuck: () => stuck, bundles, bundleOf };
    };
    return { OWNER, BUNDLE, pack, unpack, valuesOf, create };
});

// Postup podle účtu (docs/sovicka/113-postup-podle-uctu.md): na telefonu, kde se střídá víc účtů, má každý jen svůj. Který klíč komu patří,
// je v postup-klice.js. Pod klíči SWAP leží vždy postup toho, kdo je na řadě, a čtou ho všechny části aplikace beze změny. Čí je, říká
// OWNER. Postup ostatních je odložený v balíčcích (BUNDLE + číslo účtu + pořadí střídání, platí poslední).
// - Střídá se jen při startu aplikace (start), dřív než cokoli postup přečte. Přihlásí-li se jiný účet za běhu, aplikace se jednou načte
//   znovu (check). Rozehraná hra tak nikdy nedrží v paměti postup jednoho hráče nad daty druhého.
// - Pořadí: založit balíček nového, odložit balíček starého, zapsat značku `to`, vyměnit klíče, zapsat majitele, smazat vyzvednutý balíček.
//   Od značky jsou v balíčcích oba celí, takže se výměna dá kdykoli zopakovat. Chybí-li balíček a značka je zapsaná, dokončila to jiná karta.
// - Karta, která ještě běží s účtem, jenž už na řadě není, čte a píše do jeho balíčku (read, write).
// - Po odhlášení zůstane na řadě poslední účet. Co se nahraje bez účtu na novém telefonu, dostane první přihlášený.
// - Hraje tu někdo jiný (offer, guest): odhlášený telefon se vystřídá na hru bez účtu (GUEST). Dostane ji účet, který tu ještě nebyl. Přihlásí-li
//   se účet, který tu postup má, hra bez účtu se odloží jako každý jiný hráč a tlačítko ji zase vrátí. Nikdy se nespojí.
// Načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory(typeof module === 'object' && module.exports ? require('./postup-klice.js') : root.MudrlantPostupKlice);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPostupUcty = api;
})(typeof self !== 'undefined' ? self : this, (Klice) => {
    'use strict';
    const { P, OWNER, BUNDLE, GUEST, SWAP, kindOf } = Klice;
    const PROGRESS = `${P}progress`;
    const USED = [PROGRESS, `${P}learned`, `${P}stats`]; // podle čeho se pozná, že tu někdo hrál (postup-klice.js used)
    // Mezipaměť, kterou si aplikace stáhne znovu: maže se, jen když na výměnu nestačí místo
    const CACHE = /^mudrlant\.(answerStats\.topic\.|wiki$)/;
    // Kopie ze společného postupu, na kterou její účet ještě nesáhl, se pozná podle začátku balíčku. Číslo = pořadí, v jakém vznikla (první jsou
    // účty se stopou po hře). Vedle kopií zůstává volných aspoň RESERVE znaků, jinak by se nevešlo ani přihlášení
    const COPIED = /^\{"v":1,"copy":(\d+),/;
    const PROBE = `${P}misto`;
    const RESERVE = 100000;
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
    const bundleFrom = (id, values, keys, more = {}) => ({ v: 1, ...(more.copy ? { copy: more.copy } : {}), keys: [...keys], data: signed(values, id), raw: {}, ...more });

    // storage() = localStorage, uid() = účet z uloženého přihlášení ('' = nikdo), frozen() = běží zkouška vývojáře (postup v telefonu je
    // zkušební a nesmí se odložit), settle(účet) = srovná oddělení, která mají vlastní pravidla (počítadla, ochrany série), aby v telefonu
    // patřila tomuhle účtu, false = nepovedlo se. depart(účet) = ať si účet, který jde z řady, odnese i to, co má vlastní oddělení a hrálo se bez
    // přihlášení. guest = { out() = tahle oddělení na hru bez účtu, false = nevešlo se, clean() = její dřívější díl pryč, take() = vzal si ji nový
    // účet, kept() = je v dřívějším dílu něco rozehraného }. bonus a rewards = spojení s hostem (postup-klice.js join), today() = dnešní den
    // (kopie pro druhý účet je bez dneška v denních hrách), reload() = načíst aplikaci znovu
    const create = ({ storage, uid, frozen = () => false, settle = () => true, depart = () => true, guest: parts = {}, bonus = null, rewards = null, today = () => '', reload = () => {} }) => {
        const get = (key) => { try { return storage().getItem(key); } catch (error) { return null; } };
        const put = (key, raw) => {
            try {
                if (raw === null) storage().removeItem(key); else if (storage().getItem(key) !== raw) storage().setItem(key, raw);
                return true;
            } catch (error) { return false; }
        };
        const names = () => { try { const box = storage(); return Array.from({ length: box.length }, (_, i) => box.key(i)).filter(key => typeof key === 'string'); } catch (error) { return []; } };
        // Není-li místo, smaže se mezipaměť a pak se po jedné vyprázdní kopie, na které jejich účet ještě nesáhl, od poslední založené (blank:
        // účet začne tím, co má na serveru). Balíček s vlastním hraním ani účet, který se právě střídá, nikdy. fits() = zkusit to
        const blank = (id) => JSON.stringify(bundleFrom(id, id === GUEST ? {} : Klice.blank(), keysOf(owner().keys)));
        const spare = () => {
            const rec = stored() || {};
            const copies = parked().filter(({ id }) => id !== uid() && id !== rec.to).map(entry => ({ ...entry, copy: Number((text(get(entry.key)).match(COPIED) || [])[1]) || 0 }));
            return copies.filter(({ copy }) => copy).sort((a, b) => b.copy - a.copy);
        };
        const sweep = () => names().filter(name => CACHE.test(name)).forEach(name => put(name, null));
        const shed = (fits) => {
            if (fits()) return true;
            sweep();
            for (const { id, key } of spare()) { if (fits()) return true; put(key, blank(id)); }
            return fits();
        };
        const room = () => { const fits = put(PROBE, 'x'.repeat(RESERVE)); put(PROBE, null); return fits; };
        // Zápis, na kterém výměna stojí
        const keep = (key, raw) => shed(() => put(key, raw));

        // --- Majitel { v, uid, n: kolikrát se střídalo, keys: klíče, které se střídají, m: postup v telefonu nese podpis
        // majitele (jen když je účtů víc), to: rozdělané střídání, gone: účet uid se právě maže,
        // next: po načtení aplikace přijde na řadu hra bez účtu ('back' = i ta dřívější, 'new' = načisto), c: společný
        // postup z dřívějška už se rozdělil, [účty, na které nezbylo místo ani na prázdný balíček] } ---
        let seen = { raw: null, rec: null };
        const stored = () => {
            const raw = get(OWNER);
            if (raw !== seen.raw) {
                const rec = parse(raw);
                seen = { raw, rec: isObject(rec) && typeof rec.uid === 'string' ? { v: 1, uid: rec.uid, n: Number.isFinite(rec.n) ? rec.n : 0, keys: Array.isArray(rec.keys) ? rec.keys.filter(swappable) : [], ...(rec.m ? { m: 1 } : {}), ...(Array.isArray(rec.c) ? { c: rec.c } : {}), ...(typeof rec.to === 'string' && rec.to ? { to: rec.to } : {}), ...(rec.gone ? { gone: 1 } : {}), ...(['new', 'back'].includes(rec.next) ? { next: rec.next } : {}) } : null };
            }
            return seen.rec;
        };
        // Bez záznamu majitele (starší verze aplikace, nebo se na něj nenašlo místo): podpis postupu, jinak účet, který se s telefonem sloučil
        // naposledy. twice = ten účet má i balíček, záznam se tedy ztratil a v telefonu jsou dvě kopie téhož hráče
        const SEEN = ['bonussync', 'hnizdoUcet', 'profileSnapshot'];
        const idIn = (value) => { const { user, uid: owned, id } = value || {}; return text(user) || text(owned) || text(id); };
        const last = () => SEEN.map(name => idIn(readName(name))).find(Boolean) || '';
        const owner = () => {
            const rec = stored();
            if (rec && (rec.uid || rec.to !== undefined)) return rec;
            const sign = text((readName('progress') || {}).u);
            if (rec && !sign) return rec; // jiný účet se tu smazal a hraje se bez účtu
            const id = sign || last();
            return { v: 1, n: 0, keys: [], ...(rec || {}), guess: 1, uid: id && !nameOf(id) ? id : '', ...(id && nameOf(id) ? { twice: id } : {}) };
        };
        const swappable = (key) => typeof key === 'string' && key.startsWith(P) && ['SWAP', ''].includes(kindOf(key));
        const signedNow = (id) => { const progress = readName('progress'); return !isObject(progress) || progress.u === id; };
        const setOwner = (rec) => { const { to, m, twice, guess, next, ...rest } = rec; return keep(OWNER, JSON.stringify({ ...rest, keys: [...new Set([...SWAP, ...rec.keys])], ...(parked().length && signedNow(rec.uid) ? { m: 1 } : {}), ...(to ? { to } : {}) })); };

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
        // Účty, které se na telefonu přihlásily, i když stopa po hře chybí, od naposledy viděného: poslední sloučení, Hnízdo, otázka na
        // přezdívku a obrázek, dárky a nabídka upozornění
        const visitors = () => {
            const lists = [(readName('hnizdoUcet') || {}).met, readName('nickAsked'), readName('avatarAsked')].flatMap(ids => (Array.isArray(ids) ? [...ids].reverse() : []));
            const maps = ['giftSeen', 'pushOffer'].flatMap(name => (isObject(readName(name)) ? Object.keys(readName(name)) : []));
            return [...SEEN.map(name => idIn(readName(name))), ...lists, ...maps].filter(id => typeof id === 'string' && !['', 'to', 'host'].includes(id));
        };

        // Klíče, které se začaly střídat až po odložení balíčku (starší verze aplikace je měla společné): účet dostane kopii jako při přechodu.
        // own = v telefonu leží jeho vlastní, vezme si je celé
        const widen = (id, keys, own = false) => {
            const bundle = bundleOf(id);
            const missing = bundle ? keys.filter(key => !bundle.keys.includes(key)) : [];
            if (!missing.length) return true;
            const extra = own ? pack(phone(missing), []) : { data: id === GUEST ? {} : copyFor(id), raw: {} };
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
        // Odložené balíčky hry bez účtu pryč, kromě except
        const drop = (except = '') => { for (const { id, key } of parked()) if (id === GUEST && key !== except) put(key, null); };
        // Vystřídá účet id (clean = hra bez účtu načisto). true = hotovo, false = nevešlo se, null = mezitím střídala jiná karta, zkusit znovu
        const swap = (rec, id, clean = false) => {
            const moved = () => { const now = owner(); return now.uid !== rec.uid || now.n !== rec.n || now.to !== undefined; };
            const waiting = clean ? null : bundleOf(id);
            if (!rec.uid) {
                // Host u telefonu, kde má účet balíček (jiný účet se tu smazal): co host nahrál, se k účtu přidá, právě jednou (host = otisk)
                const guest = phone(keysOf(rec.keys));
                const values = valuesOf(pack(guest, []));
                const print = hash(JSON.stringify(guest));
                // Balíček, který nejde přečíst, nemá co přidat: postup hosta zůstane v telefonu a účet si ho vezme
                if (waiting && Klice.used(values) && waiting.host !== print) {
                    const joined = Klice.join(valuesOf(waiting), values, { add: !waiting.host, bonus, rewards });
                    if (!keep(nameOf(id), JSON.stringify(bundleFrom(id, joined, keysOf(waiting.keys), { host: print })))) return false;
                }
            } else {
                if (!settle(rec.uid)) return false;
                if (!waiting && !keep(newName(id, rec), blank(id))) return false;
                const keys = keysOf(rec.keys);
                const bundle = pack(phone(keys), keys);
                const mine = JSON.stringify({ ...bundle, data: signed(bundle.data, rec.uid) });
                if (moved()) return null;
                // Hra bez účtu nesmí vidět nic cizího: oddělení s vlastními pravidly (Hnízdo) jdou na ni ještě před značkou. Přeruší-li se to,
                // žádost (next) platí dál a zopakuje se to, nevejde-li se to, vrátí je start (settle)
                const left = depart(rec.uid);
                const fits = (id !== GUEST || (left && (!parts.out || parts.out()))) && keep(newName(rec.uid, rec), mine);
                if (!fits) { if (clean) put(newName(id, rec), null); return false; }
                // Načisto: dřívější hra bez účtu se maže, až když je na všechno místo
                if (clean) { drop(newName(id, rec)); if (parts.clean) parts.clean(); }
            }
            const marked = { ...rec, to: id };
            return setOwner(marked) && finish(marked, true);
        };

        // --- Údržba balíčků před střídáním ---
        const noOne = (rec) => !rec.uid || rec.uid === GUEST; // hraje se bez účtu
        const tend = (rec) => {
            // Balíčky, které už někdo vyzvedl (aplikace se zavřela dřív, než je smazala)
            for (const { id, n, key } of parked()) if (id === rec.uid ? n < rec.n : key !== nameOf(id)) put(key, null);
            const waiting = bundles();
            // Mezitím běžela starší verze aplikace (podpis majitele z postupu smaže): kdo v ní hrál, má svoje dny a rekordy mezi klíči v telefonu
            const older = Boolean((stored() || {}).m) && !signedNow(rec.uid);
            const played = older ? [last(), text((readName('hnizdoUcet') || {}).uid), uid(), ...Object.keys(readName('bonusUcty') || {})].filter(id => id !== GUEST) : [];
            for (const id of waiting) {
                widen(id, keysOf(rec.keys));
                const bundle = played.includes(id) ? bundleOf(id) : null;
                if (!bundle) continue;
                const values = Klice.join(valuesOf(bundle), copyFor(id));
                put(nameOf(id), JSON.stringify({ ...bundle, copy: undefined, data: values, raw: Object.fromEntries(Object.entries(bundle.raw).filter(([key]) => !has(values, key))) }));
            }
            if (noOne(rec)) return rec;
            // Přechod ze společného postupu (jednou): každý účet, který tu kdy byl, dostane kopii hned, ne až to, co mezitím nahraje ten první.
            // Nejdřív ten, kdo se právě přihlásil, pak účty se stopou po hře. Kopie, vedle které by nezbylo dost místa, se nezaloží. Po přechodu může stopa bez balíčku zůstat
            // jen po účtu, který tu hrál poprvé ve starší verzi aplikace
            const others = [...new Set([...Klice.players(readName), ...(rec.c ? [] : visitors())])].filter(id => id !== rec.uid && !waiting.includes(id) && !(rec.c || []).includes(id)).sort((a, b) => (b === uid()) - (a === uid()));
            const missed = others.filter((id, i) => {
                const key = newName(id, rec);
                const copied = () => put(key, JSON.stringify(bundleFrom(id, copyFor(id), keysOf(rec.keys), { copy: waiting.length + i + 1 }))) && room();
                return !copied() && (sweep(), !copied()) && !put(key, blank(id));
            });
            if (!others.length && spare().length) shed(room);
            return { ...rec, c: [...(rec.c || []), ...missed] };
        };

        // Záznam majitele se ztratil a jeho postup leží v telefonu i v balíčku: spojí se jako dvě kopie téhož hráče (nic se nesčítá) a z
        // balíčku si je vezme zpátky dokončená výměna
        const mend = ({ twice, ...rec }) => {
            const bundle = bundleOf(twice);
            const keys = keysOf(rec.keys, bundle ? bundle.keys : []);
            const joined = Klice.join(bundle ? valuesOf(bundle) : {}, valuesOf(pack(phone(keys), [])));
            return keep(nameOf(twice), JSON.stringify(bundleFrom(twice, bundle ? joined : valuesOf(pack(phone(keys), [])), keys))) && setOwner({ ...rec, to: twice });
        };

        // --- Tahle karta ---
        let page = null; // { uid, n } = čí postup karta ukazuje
        let halted = false; // příprava postupu skončila chybou: aplikace běží, ale nic se neposílá a účty se nestřídají (halt)
        let leaving = false;
        let denied = false; // hra bez účtu se nevešla: zůstal postup účtu, který byl na řadě
        // (hra bez účtu nemá jméno: jestli je to pořád ta z téhle karty, nebo už jiná začatá načisto, se pozná podle pořadí střídání)
        const onTurn = () => { const rec = stored(); return !page || (rec ? rec.to === undefined && ((page.uid !== GUEST && rec.uid === page.uid) || (noOne(page) && rec.n === page.n)) : !page.uid); };
        const shownBundle = (id) => (id && (id !== GUEST || nameOf(id) === newName(id, page)) ? bundleOf(id) : null);
        const swapped = new Set(SWAP);
        const slot = (key) => (page && swapped.has(key) && !onTurn() ? page.uid : null);
        // Čtení a zápis klíče (text) pro tuhle kartu. write vrací false, když se zápis nepovedl
        const read = (key) => { const id = slot(key); if (id === null) return get(key); const bundle = shownBundle(id); return bundle ? unpack(bundle, key) : null; };
        const write = (key, raw) => {
            const id = slot(key);
            if (id === null) return put(key, raw) || (spare().length > 0 && keep(key, raw));
            const bundle = shownBundle(id);
            if (!bundle) return false;
            delete bundle.data[key]; delete bundle.raw[key]; delete bundle.copy;
            if (raw !== null) { const one = pack({ [key]: raw }, []); Object.assign(bundle.data, one.data); Object.assign(bundle.raw, one.raw); }
            return put(nameOf(id), JSON.stringify(bundle));
        };
        // Postup s podpisem majitele (jen když je na telefonu víc účtů): starší verze aplikace ho při uložení zahodí a tak se pozná (tend)
        const sign = (progress) => { const rec = stored(); return rec && rec.m && page ? { ...progress, u: page.uid } : progress; };

        // Karta ukazuje postup toho, kdo je na řadě
        const show = () => { const rec = stored() || { uid: '', n: 0 }; page = { uid: rec.uid || rec.to || '', n: rec.n }; return page.uid; };
        // Hru bez účtu si vezme účet id, a jen on: žádný její zbytek tu nezůstane, takže se tlačítkem nedá přidat ještě dalšímu účtu
        // Pořadí se posune, aby se načetly znovu i ostatní karty, které hru bez účtu ještě ukazují (jinak by duel zapsaly zase pod ni)
        const take = (rec, id) => {
            const guest = rec.uid === GUEST;
            if (guest) { drop(); if (parts.take) parts.take(); }
            return setOwner({ ...rec, uid: id, n: guest ? rec.n + 1 : rec.n });
        };
        const start = () => {
            page = null;
            stuck = false;
            halted = false;
            denied = false;
            if (get(PROBE) !== null) put(PROBE, null);
            if (stored() && stored().gone) wipe(stored().uid);
            if (!frozen()) {
                for (let tries = 0; tries < 4; tries++) {
                    let rec = owner();
                    if (rec.twice) { if (!mend(rec)) { stuck = true; break; } rec = owner(); }
                    if (rec.to !== undefined) {
                        const keys = keysOf(rec.keys);
                        if (!widen(rec.uid, keys, true) || !widen(rec.to, keys) || !finish(rec, false)) { stuck = true; break; }
                        rec = owner();
                    }
                    // Majitel se zapíše dřív než první balíček: přeruší-li se přechod, ví se, čí postup v telefonu leží
                    if (rec.guess && rec.uid && !(stored() || {}).uid && !setOwner(rec)) { stuck = Boolean(uid()) && uid() !== rec.uid; break; }
                    rec = tend(rec);
                    // Odhlášený telefon vystřídá jen hra bez účtu: na žádost, nebo když tu po smazaném účtu nikdo jiný není
                    const id = uid() || (rec.next || (!rec.uid && nameOf(GUEST)) ? GUEST : '');
                    if (!id || id === rec.uid) { if (rec.uid) setOwner(rec); break; }
                    // Co se nahrálo bez účtu, patří prvnímu přihlášenému, který tu ještě nebyl
                    if (noOne(rec) && id !== GUEST && !nameOf(id)) { stuck = !take(rec, id) && !mine(id); break; }
                    const done = swap(rec, id, id === GUEST && rec.next === 'new');
                    if (done === null) continue;
                    if (id === GUEST) { denied = !done; if (!done && stored() && stored().next) setOwner(rec); } else stuck = !done;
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
            return show();
        };
        // Start skončil chybou (volá app.js): co je v telefonu, zůstane, jak je. Zkusí se to znovu při dalším otevření aplikace
        const halt = () => { halted = true; show(); };
        const leave = () => { if (!leaving) { leaving = true; reload(); } return true; };
        // Po přihlášení, po změně v jiné kartě a po návratu do aplikace. true = postup v telefonu patří někomu jinému, aplikace se načte znovu
        const check = () => {
            if (!page || stuck || halted || frozen()) return false;
            if (leaving || !onTurn()) return leave();
            const rec = owner();
            page.uid = stored() ? rec.uid : '';
            const id = uid();
            if (!id || id === rec.uid) return false;
            if (!noOne(rec) || nameOf(id)) return leave();
            if (take(rec, id)) page = { uid: id, n: owner().n };
            return false;
        };
        // Hraje tu někdo jiný: co se smí nabídnout? null = nic (někdo je přihlášený, hraje se bez účtu, běží zkouška), { back: false } = začne
        // načisto, { back: true, xp, day } = čeká tu dřívější hra bez účtu, kolik má XP a kdy se hrála naposledy
        const offer = () => {
            if (!page || uid() || frozen() || stuck || halted || leaving || !onTurn() || noOne(owner())) return null;
            const was = bundleOf(GUEST);
            const values = was ? valuesOf(was) : {};
            if (!was || !(Klice.used(values) || (parts.kept && parts.kept()))) return { back: false };
            const { xp, counters } = values[PROGRESS] || {};
            return { back: true, xp: Number.isFinite(xp) ? xp : 0, day: text((counters || {}).lastDay) };
        };
        // Začne hru bez účtu, clean = načisto a dřívější hra bez účtu se smaže. Vystřídá se až při načtení aplikace (start). false = teď to nejde
        const guest = (clean = false) => Boolean(offer()) && keep(OWNER, JSON.stringify({ ...owner(), next: clean ? 'new' : 'back' })) && leave();
        // Patří postup v telefonu účtu id? Jinak se nic nesmí odeslat ani připsat. Když se záznam majitele nevešel, rozhodne poslední známý účet,
        // a není-li ani ten, smí se posílat jen z telefonu, kde ještě nikdo nic neodehrál (nebo úložiště nejde ani číst)
        const mine = (id) => {
            if (halted) return false;
            if (frozen()) return true;
            const rec = owner();
            return onTurn() && (rec.uid === id || (!rec.uid && !rec.twice && !Klice.used(valuesOf(pack(phone(USED), [])))));
        };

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
            const others = (key) => { const { [id]: gone, [`${id}+`]: second, '': loose, to, ...rest } = isObject(parse(get(key))) ? parse(get(key)) : {}; return rest; };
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
            const { n, keys, c = [] } = owner();
            keep(OWNER, JSON.stringify({ v: 1, uid: id, n, keys, c, gone: 1 }));
            const plan = Object.entries(without(id));
            const late = (key) => (key === `${P}hnizdoUcet` ? 1 : 0);
            for (const [key, raw] of plan) if (raw !== null && !late(key)) keep(key, raw);
            for (const [key, raw] of plan) if (raw === null && key !== OWNER) put(key, null);
            for (const [key, raw] of plan) if (raw !== null && late(key)) keep(key, raw);
            // Zůstal-li tu někdo další, ví se dál, kolikrát se střídalo a že se společný postup už rozdělil. Čistý telefon záznam nemá
            put(OWNER, plan.some(([key, raw]) => raw !== null && key !== OWNER) ? JSON.stringify({ v: 1, uid: '', n, keys, c }) : null);
            // Do načtení stránky už tahle karta nic nezapíše
            page = { uid: '-', n: -1 };
        };
        return { start, halt, check, offer, guest, denied: () => denied, mine, read, write, sign, exported, wipe, owner: () => (page && (page.uid || stored()) ? page.uid : owner().uid), stuck: () => stuck, halted: () => halted, bundles, bundleOf };
    };
    return { OWNER, BUNDLE, pack, unpack, valuesOf, create };
});

// Profil hráče a výzvy (Supabase REST přes pravidla řádků). Všechno vyžaduje přihlášení (auth.js).
// Výzva = téma (nebo mix), semínko a počet otázek; otázky se z něj losují stejně všem hráčům, takže stačí sdílet kód.
// Otázku sestavenou poprvé si server zapamatuje (zamrzlé otázky, schéma 17), takže ji ostatní dostanou stejnou i po změně dat.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantSocial = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Sprostá slova v přezdívce (slova.js), totéž hlídá databáze
    const Slova = typeof module === 'object' && module.exports ? require('./slova.js') : root.MudrlantSlova;
    // Obrázek profilu: emoji a barva (bez nahrávání fotek – bez moderace a bez cizích adres v CSP)
    // Základní obrázky (pro každého); další se odemykají úrovní (MudrlantLook.AVATARS, look.js se načítá až po tomto souboru, proto se čte až při použití)
    const AVATARS = ['🦊', '🐼', '🐸', '🦉', '🐙', '🦄', '🐯', '🐵', '🐨', '🐧', '🦋', '🐢', '🐬', '🐝', '🦔', '🐳', '🐰', '🐱', '🐶', '🦦'];
    // Zvířátka: základní obrázky se ukazují jako obrázky ve stylu postaviček (icons/zviratka/<id>.webp, docs/OBRAZKY.md oddíl 92,
    // scripts/zviratka-icons.py). Uložená hodnota zůstává emoji (databáze, starší aplikace, přátelé), mění se jen vykreslení.
    const ANIMALS = {
        '🦊': ['liska', 'Liška'], '🐼': ['panda', 'Panda'], '🐸': ['zaba', 'Žába'], '🦉': ['sova', 'Sova'], '🐙': ['chobotnice', 'Chobotnice'],
        '🦄': ['jednorozec', 'Jednorožec'], '🐯': ['tygr', 'Tygr'], '🐵': ['opice', 'Opice'], '🐨': ['koala', 'Koala'], '🐧': ['tucnak', 'Tučňák'],
        '🦋': ['motyl', 'Motýl'], '🐢': ['zelva', 'Želva'], '🐬': ['delfin', 'Delfín'], '🐝': ['vcela', 'Včela'], '🦔': ['jezek', 'Ježek'],
        '🐳': ['velryba', 'Velryba'], '🐰': ['kralik', 'Králík'], '🐱': ['kocka', 'Kočka'], '🐶': ['pes', 'Pes'], '🦦': ['vydra', 'Vydra']
    };
    // Obrázek zvířátka k uložené hodnotě: { emoji, id, title, src }, nebo null (postavička, sova, neznámá hodnota)
    const animalArt = (value) => {
        if (typeof value !== 'string' || !Object.prototype.hasOwnProperty.call(ANIMALS, value)) return null;
        const [id, title] = ANIMALS[value];
        return { emoji: value, id, title, src: `icons/zviratka/${id}.webp` };
    };
    const lookModule = () => root.MudrlantLook || globalThis.MudrlantLook || null;
    const unlockableAvatars = () => { const look = lookModule(); return look && look.AVATARS ? look.AVATARS.map(item => item.id) : []; };
    const allAvatars = () => [...AVATARS, ...unlockableAvatars().filter(id => !AVATARS.includes(id))];
    // Obrázek k uložení: základní emoji, odměna z katalogu, nebo postavička s barvami částí ('krecek3', přísně podle look.js);
    // staré emoji odměny se zapíše jako postavička, která ho nahradila. Cokoli jiného se neuloží (místo toho základní liška).
    const cleanAvatar = (avatar) => {
        const look = lookModule();
        if (typeof avatar !== 'string') return AVATARS[0];
        if (AVATARS.includes(avatar)) return avatar;
        const code = look && look.avatarCode ? look.avatarCode(avatar) : null;
        if (code) return code;
        return unlockableAvatars().includes(avatar) ? avatar : AVATARS[0];
    };
    const COLORS = ['emerald', 'sky', 'violet', 'rose', 'amber', 'teal', 'orange', 'indigo', 'cerna'];
    const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const COUNTS = [5, 10, 15];
    const NAME_MAX = 24;

    const config = () => root.MUDRLANT_CONFIG || {};
    const baseUrl = () => String(config().supabaseUrl || '').replace(/\/+$/, '');
    const auth = () => root.MudrlantAuth;

    class SocialError extends Error {
        constructor(message, status, code = '') { super(message); this.status = status; this.code = code; }
    }

    // owner = účet, kterému data patří: přihlásil-li se mezitím (v jiné kartě) jiný, požadavek se pod ním nepošle
    const request = async (method, path, { body, prefer, owner } = {}, retried = false) => {
        const mine = () => { if (owner && (auth().getState().user || {}).id !== owner) throw new SocialError('Mezitím se přihlásil jiný účet.', 409); };
        mine();
        const token = await auth().accessToken(retried);
        if (!token) throw new SocialError('Chybí přihlášení.', 401);
        mine();
        const response = await fetch(`${baseUrl()}/rest/v1/${path}`, {
            method,
            headers: { apikey: config().supabaseAnonKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
            body: body === undefined ? undefined : JSON.stringify(body)
        });
        // Čas serveru z odpovědi: pozná špatné datum v zařízení (cas-serveru.js)
        if (root.MudrlantCas) root.MudrlantCas.fromResponse(response);
        // Server token odmítl (vypršel nebo byl zneplatněn): jednou se obnoví a požadavek se zopakuje
        if (response.status === 401 && !retried) return request(method, path, { body, prefer, owner }, true);
        if (!response.ok) {
            // Zpráva z databáze (např. od kontroly témat výzvy), když ji server pošle
            let detail = '';
            let code = '';
            try { const data = await response.json(); detail = String(data.message || ''); code = String(data.code || ''); } catch (e) { /* bez těla odpovědi */ }
            throw new SocialError(detail || `Server odpověděl ${response.status}`, response.status, code);
        }
        const text = await response.text();
        return text ? JSON.parse(text) : null;
    };

    const cleanName = (name) => String(name || '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
    // Přezdívka: 2–24 znaků, písmena (i s diakritikou), číslice, mezera, tečka, podtržítko a pomlčka
    const NAME_PATTERN = /^[\p{L}\p{N} _.\-]{2,24}$/u;
    const isValidName = (name) => NAME_PATTERN.test(cleanName(name));
    const newCode = () => {
        const bytes = new Uint8Array(6);
        (root.crypto || require('node:crypto').webcrypto).getRandomValues(bytes);
        return Array.from(bytes, byte => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
    };
    // Kód z textu nebo z odkazu (…?vyzva=ABC234); malá písmena, mezery a zaměnitelné znaky (0/O, 1/I) se opraví
    const parseCode = (text) => {
        const raw = String(text || '');
        const fromLink = raw.match(/[?&#]vyzva=([A-Za-z0-9]+)/);
        const code = (fromLink ? fromLink[1] : raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
        return /^[A-Z0-9]{6}$/.test(code) && [...code].every(char => CODE_ALPHABET.includes(char)) ? code : '';
    };

    // Sloupce frame (rámeček) a title_pref (titul u jména) přibyly pozdější verzí schématu. Dokud je databáze nemá, požadavek s nimi
    // skončí chybou 400 – pak se zopakuje bez nich a dál se už o ně nežádá (po novém načtení stránky se zkusí znovu).
    // Stupeň prestiže (sloupec prestige, blok 32; medailon u obrázku hráče) je o stupeň novější: bez něj se nejdřív zkusí jen bez prestiže.
    // run(extras): 2 = i s prestiží, 1 = s rámečkem, titulem a sovou, 0 = jen základ (profileFields(extras) vybere sloupce).
    let extrasMissing = false;
    let prestigeMissing = false;
    const withExtras = async (run) => {
        if (!extrasMissing) {
            if (!prestigeMissing) {
                try { return await run(2); } catch (error) {
                    if (error.status !== 400) throw error;
                }
            }
            try {
                const result = await run(1);
                prestigeMissing = true;
                return result;
            } catch (error) {
                if (error.status !== 400) throw error;
            }
            const result = await run(0);
            extrasMissing = true;
            return result;
        }
        return run(0);
    };
    const profileFields = (extras) => extras ? `id,display_name,avatar,color,frame,title_pref,owl${extras === 2 ? ',prestige' : ''}` : 'id,display_name,avatar,color';
    // Rámeček a titul z cizího řádku: jen tvarově platné hodnoty (znáte-li katalog, jen jeho položky)
    const cleanFrame = (value, known = null) => typeof value === 'string' && /^[a-z0-9-]{1,24}$/.test(value) && (!known || known.includes(value)) ? value : null;
    // Sova jako obrázek: jen tvarově platný text (id z katalogu zkontroluje až vykreslení, MudrlantOwl.parseOwl)
    // Barva pozadí profilovky: jedna z pojmenovaných, nebo vlastní odstín h<stupně> (násobek 5, 0–355) z posuvníku
    const NAMED_HUE = { emerald: 160, sky: 200, violet: 262, rose: 350, amber: 40, teal: 175, orange: 25, indigo: 240 };
    const customHue = (value) => { const m = typeof value === 'string' && /^h(\d{1,3})$/.exec(value); const hue = m ? Number(m[1]) : NaN; return hue >= 0 && hue <= 355 && hue % 5 === 0 ? hue : null; };
    const cleanColor = (value) => COLORS.includes(value) || customHue(value) !== null ? value : COLORS[0];
    // Nejbližší pojmenovaná barva (databáze ze starého schématu vlastní odstíny nepřijme)
    const nearestColor = (value) => {
        const hue = customHue(value);
        if (hue === null) return COLORS.includes(value) ? value : COLORS[0];
        const gap = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
        return COLORS.filter(name => NAMED_HUE[name] !== undefined).reduce((best, name) => gap(NAMED_HUE[name], hue) < gap(NAMED_HUE[best], hue) ? name : best, COLORS[0]);
    };
    // Sova titulu (část pose=…) jen titul-1 … titul-11; jiná póza se z textu vynechá, zbytek sovy (oblek, doplňky) platí dál
    const POSE_PART = /^pose=titul-(?:[1-9]|1[01])$/;
    const cleanOwl = (value) => {
        if (typeof value !== 'string' || !/^[a-z0-9=.;-]{1,200}$/.test(value)) return null;
        const text = value.split(';').filter(part => !part.startsWith('pose=') || POSE_PART.test(part)).join(';');
        return text || null;
    };
    const cleanTitlePref = (value) => typeof value === 'string' && /^[a-z0-9-]{1,40}$/.test(value) ? value : null;
    // Stupeň prestiže hráče (medailon u obrázku): celé číslo 0–99, cokoli jiného (i chybějící údaj ze starší databáze) je 0
    const cleanPrestigeLevel = (value) => (value !== null && value !== '' && Number.isFinite(Number(value)) ? Math.max(0, Math.min(99, Math.floor(Number(value)))) : 0);
    const getProfile = async (userId) => (await withExtras(extras => request('GET', `profiles?id=eq.${encodeURIComponent(userId)}&select=${profileFields(extras)}`)) || [])[0] || null;
    // Rámeček a titul u jména do účtu; bez nových sloupců v databázi se potichu nic neuloží
    const saveLook = async (userId, { frame, title }) => {
        if (extrasMissing) return false;
        try {
            await request('PATCH', `profiles?id=eq.${encodeURIComponent(userId)}`, { body: { frame: cleanFrame(frame), title_pref: cleanTitlePref(title) }, prefer: 'return=minimal' });
            return true;
        } catch (error) {
            if (error.status !== 400) throw error;
            extrasMissing = true;
            return false;
        }
    };
    // Jen sova (po změně doplňků nebo barvy obleku se obrázek profilu přeuloží sám); bez sloupce v databázi se potichu nic neuloží
    const saveOwl = async (userId, owl) => {
        if (extrasMissing) return false;
        try {
            await request('PATCH', `profiles?id=eq.${encodeURIComponent(userId)}`, { body: { owl: cleanOwl(owl) }, prefer: 'return=minimal' });
            return true;
        } catch (error) {
            if (error.status !== 400) throw error;
            extrasMissing = true;
            return false;
        }
    };
    // Jen obrázek a barva pozadí (náhodné zvířátko nového účtu a výzva k výběru obrázku, profilovka-vyzva.js): přezdívka ani sova se nemění.
    // Vrátí uložený řádek (obrázek a barva podle serveru), nebo null, když řádek profilu ještě není.
    const saveAvatar = async (userId, { avatar, color }) => {
        const body = { avatar: cleanAvatar(avatar), color: cleanColor(color) };
        const rows = await request('PATCH', `profiles?id=eq.${encodeURIComponent(userId)}`, { body, prefer: 'return=representation' });
        const row = Array.isArray(rows) && rows[0] ? rows[0] : null;
        return row ? { avatar: cleanAvatar(row.avatar), color: cleanColor(row.color) } : null;
    };
    // before = dosavadní přezdívka: sprostá slova se hlídají jen u nové, dřív uložená nebrání změně obrázku
    const saveProfile = async (userId, { name, avatar, color, owl, before }) => {
        const patch = { display_name: cleanName(name), avatar: cleanAvatar(avatar), color: cleanColor(color) };
        // Sova (sloupec owl) je v pozdější verzi schématu: nejdřív s ní, při 400 (sloupec chybí) bez ní; obrázek avatar zůstává jako záloha
        const cleanedOwl = cleanOwl(owl);
        if (cleanedOwl) patch.avatar = AVATARS.includes('🦉') ? '🦉' : patch.avatar;
        if (!isValidName(patch.display_name)) throw new SocialError('Přezdívka má mít 2 až 24 znaků: písmena, číslice, mezeru, tečku, podtržítko nebo spojovník (-).', 400);
        if (before !== undefined && patch.display_name !== cleanName(before) && Slova.bad(patch.display_name)) throw new SocialError(Slova.MESSAGE, 400);
        const send = (body) => request('PATCH', `profiles?id=eq.${encodeURIComponent(userId)}`, { body, prefer: 'return=representation' });
        let rows;
        try {
            try {
                rows = await send(extrasMissing ? patch : { ...patch, owl: cleanedOwl });
            } catch (error) {
                if (error.status !== 400) throw error;
                // Starší schéma neumí vlastní odstín barvy: uloží se nejbližší pojmenovaná
                const fallback = { ...patch, color: nearestColor(patch.color) };
                const custom = fallback.color !== patch.color;
                if (extrasMissing) {
                    if (!custom) throw error;
                    rows = await send(fallback);
                } else {
                    // 400 může být i špatná přezdívka: zkusí se bez nových sloupců, a jen když projde, ví se, že sloupec chybí
                    try {
                        rows = await send(patch);
                        extrasMissing = true;
                    } catch (second) {
                        if (second.status !== 400 || !custom) throw second;
                        rows = await send({ ...fallback, owl: cleanedOwl });
                    }
                }
            }
        } catch (error) {
            // Přezdívka je jedinečná: databáze odmítne tu, kterou už někdo má
            if (error.status === 409) throw new SocialError('Tuhle přezdívku už má jiný hráč.', 409);
            throw error;
        }
        return rows && rows[0] ? rows[0] : { id: userId, ...patch, owl: extrasMissing ? null : cleanedOwl };
    };

    // Založí výzvu a vrátí ji (kód vybírá klient; při srážce s existujícím kódem zkusí jiný)
    // Obtížnost: level 1 Základní, 2 Mudrlant, 3 Mudrlant Expert (sloupec level od schématu 16; include_hard = aspoň Mudrlant
    // pro starší klienty). Bez sloupce level (starší databáze) se Expert založí jako Mudrlant.
    let levelMissing = false;
    // Konec semínka nové výzvy: výzva smí mít otázky „Ukaž na mapě“ (question-map.js MULTIPLAYER_SEED_MARK); výzvy starších verzí aplikace
    // ho nemají a zůstanou bez mapy na všech zařízeních
    const CHALLENGE_SEED_MARK = '.mapa';
    // Střední část semínka nové výzvy: kategorie se losují podle odmocniny z počtu položek (app.js challengeBalanced); starší výzvy ji nemají
    const CHALLENGE_BALANCED_MARK = '.kat';
    // Odpovídání ve výzvě je vždy výběr z možností (psaní jen ve hře pro jednoho hráče; psanou výzvu databáze od schématu 31 odmítne)
    const createChallenge = async (userId, { topic, count, invitedId = null, includeHard = false, level = null, categories = [] }) => {
        if (!COUNTS.includes(count)) throw new SocialError('Neplatný počet otázek.', 400);
        const wanted = [1, 2, 3].includes(level) ? level : includeHard ? 2 : 1;
        for (let attempt = 0; attempt < 4; attempt++) {
            const id = newCode();
            const body = { id, creator_id: userId, topic, seed: `vyzva-${id}-${Date.now().toString(36)}${CHALLENGE_BALANCED_MARK}${CHALLENGE_SEED_MARK}`, count, invited_id: invitedId, include_hard: wanted >= 2, categories: (categories || []).slice(0, 20), variant: 'choices' };
            try {
                const rows = await request('POST', 'challenges', { body: wanted === 3 && !levelMissing ? { ...body, level: 3 } : body, prefer: 'return=representation' });
                return rows[0];
            } catch (error) {
                if (error.status === 400 && wanted === 3 && !levelMissing) { levelMissing = true; attempt--; continue; }
                if (error.status !== 409) throw error;
            }
        }
        throw new SocialError('Výzvu se nepodařilo založit.', 409);
    };
    const getChallenge = async (code) => {
        const run = async () => (await withExtras(extras => request('GET', `challenges?id=eq.${encodeURIComponent(code)}&select=id,topic,seed,count,created_at,include_hard,${levelMissing ? '' : 'level,'}categories,variant,creator:profiles!creator_id(${profileFields(extras)}),invited:profiles!invited_id(${profileFields(extras)})`)) || [])[0] || null;
        try { return await run(); } catch (error) {
            // Databáze bez sloupce level (před schématem 16): výzva bez úrovně Expert
            if (error.status !== 400 || levelMissing) throw error;
            levelMissing = true;
            return run();
        }
    };
    // Pořadí ve výzvě: víc bodů, při shodě víc správných (stejně jako MudrlantRating.compareResults a databáze)
    const compareResults = (a, b) => ((Number(a.points) || 0) - (Number(b.points) || 0)) || ((Number(a.correct) || 0) - (Number(b.correct) || 0));
    // Výsledky hráčů ve výzvě, nejlepší první (víc bodů, pak víc správných, pak dřív hotové)
    const getResults = async (code) => {
        const rows = await withExtras(extras => request('GET', `challenge_results?challenge_id=eq.${encodeURIComponent(code)}&select=correct,points,finished_at,user_id,player:profiles!user_id(${profileFields(extras)})`)) || [];
        return rows.sort((a, b) => compareResults(b, a) || String(a.finished_at).localeCompare(String(b.finished_at)));
    };
    // První výsledek platí (ignoruje se opakovaný zápis), ať si nejde skóre vylepšit hraním znovu
    // Celé číslo v rozsahu 0..max (NaN, záporné a nesmyslně velké hodnoty by databáze stejně odmítla a výsledek by se ztratil)
    const wholeNumber = (value, max) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(max, Math.floor(Number(value)))) : 0;
    const submitResult = (userId, code, { correct, points }) => request('POST', 'challenge_results?on_conflict=challenge_id,user_id', {
        body: { challenge_id: code, user_id: userId, correct: wholeNumber(correct, 20), points: wholeNumber(points, 80) }, prefer: 'resolution=ignore-duplicates,return=minimal'
    });
    // Moje výzvy, nejnovější první, s mým výsledkem a výsledky ostatních
    // before = finished_at nejstarší už načtené výzvy: další (starší) stránka pro nekonečný seznam Posledních výzev
    const myChallenges = async (userId, limit = 8, before = null) => {
        const older = before && !Number.isNaN(Date.parse(before)) ? `&finished_at=lt.${encodeURIComponent(new Date(before).toISOString())}` : '';
        const mine = await withExtras(extras => request('GET', `challenge_results?user_id=eq.${encodeURIComponent(userId)}${older}&select=challenge_id,correct,points,finished_at,challenge:challenges(id,topic,count,creator:profiles!creator_id(${profileFields(extras)}))&order=finished_at.desc&limit=${Math.max(1, Math.min(50, wholeNumber(limit, 50)))}`)) || [];
        if (!mine.length) return [];
        const ids = mine.map(row => row.challenge_id).join(',');
        const others = await withExtras(extras => request('GET', `challenge_results?challenge_id=in.(${ids})&user_id=neq.${encodeURIComponent(userId)}&select=challenge_id,correct,points,player:profiles!user_id(${profileFields(extras)})`)) || [];
        return mine.map(row => ({ ...row, others: others.filter(other => other.challenge_id === row.challenge_id) }));
    };

    // Úroveň (XP) a odznaky v účtu; sloupce přibyly pozdější verzí schématu, bez nich volající chybu ignoruje
    // Kamarádské sázky (schéma 21): se XP i součty vyhraných a prohraných XP ze sázek (bet_won, bet_lost), ať je zařízení sladí ve stejném
    // okamžiku jako XP (bets.js reconcile); databáze bez nich odpoví 400 a dál se o ně nežádá
    let betTotalsMissing = false;
    const getProgress = async (userId) => {
        const run = () => withExtras(extras => request('GET', `profiles?id=eq.${encodeURIComponent(userId)}&select=xp,badges${extras ? ',title_pref' : ''}${betTotalsMissing ? '' : ',bet_won,bet_lost'}`));
        try { return ((await run()) || [])[0] || null; } catch (error) {
            if (error.status !== 400 || betTotalsMissing) throw error;
            betTotalsMissing = true;
            return ((await run()) || [])[0] || null;
        }
    };
    const saveProgress = (userId, { xp, badges }) => request('PATCH', `profiles?id=eq.${encodeURIComponent(userId)}`, {
        body: { xp: wholeNumber(xp, 500000), badges: badges.filter(id => typeof id === 'string' && /^[a-z0-9-]{1,40}$/.test(id)).slice(0, 200) }, prefer: 'return=minimal'
    });

    // Rating (ELO) a týdenní žebříček: sloupec a funkce přibyly pozdější verzí schématu. Dokud je databáze nemá (404/400),
    // vrací se prázdný výsledek a dál se o ně nežádá (po novém načtení stránky se zkusí znovu); jiné chyby (síť) se vyhodí.
    let ratingMissing = false;
    const guardRating = async (run, empty) => {
        if (ratingMissing) return empty;
        try { return await run(); } catch (error) {
            if (error.status === 400 || error.status === 404) { ratingMissing = true; return empty; }
            throw error;
        }
    };
    const cleanRatingNumber = (value) => Number.isFinite(Number(value)) ? Math.max(100, Math.min(5000, Math.floor(Number(value)))) : null;
    // Rating a počet ohodnocených výzev hráče; null, když rating v databázi ještě není
    const getRating = (userId) => guardRating(async () => {
        const row = (await request('GET', `profiles?id=eq.${encodeURIComponent(userId)}&select=rating,rated_games`) || [])[0];
        const rating = row ? cleanRatingNumber(row.rating) : null;
        return rating === null ? null : { rating, games: Math.max(0, Math.floor(Number(row.rated_games) || 0)) };
    }, null);
    // Změna ratingu hráče po výzvě (zapsal ji server po dohrání obou hráčů); null = výzva se nehodnotila (sám, třetí hráč…)
    const getRatingChange = (userId, code) => guardRating(async () => {
        const row = (await request('GET', `rating_history?challenge_id=eq.${encodeURIComponent(code)}&user_id=eq.${encodeURIComponent(userId)}&select=delta,rating_after,outcome,capped`) || [])[0];
        return row ? { delta: Math.floor(Number(row.delta) || 0), after: cleanRatingNumber(row.rating_after), outcome: row.outcome, capped: Boolean(row.capped) } : null;
    }, null);
    // Top hráči aktuálního týdne (veřejné údaje); null, když funkce v databázi ještě není
    const cleanWeekly = (rows) => (rows || []).map(row => ({ ...row, frame: cleanFrame(row.frame), title_pref: cleanTitlePref(row.title_pref), owl: cleanOwl(row.owl), prestige: cleanPrestigeLevel(row.prestige), rating: cleanRatingNumber(row.rating) || 1000, week_delta: Math.floor(Number(row.week_delta) || 0), week_wins: Math.floor(Number(row.week_wins) || 0), week_games: Math.floor(Number(row.week_games) || 0) }));
    const weeklyLeaderboard = () => guardRating(async () => cleanWeekly(await request('POST', 'rpc/weekly_leaderboard', { body: {} })), null);

    // Týdenní turnaje (tabulky a funkce přibyly pozdější verzí schématu). Dokud je databáze nemá (404), vracejí se prázdné výsledky
    // (karta turnaje se neukáže) a dál se o ně nežádá (po novém načtení stránky se zkusí znovu); jiné chyby (síť) se vyhodí.
    let tournamentsMissing = false;
    const guardTournaments = async (run, empty) => {
        if (tournamentsMissing) return empty;
        try { return await run(); } catch (error) {
            if (error.status === 404) { tournamentsMissing = true; return empty; }
            throw error;
        }
    };
    const isTournamentId = (value) => typeof value === 'string' && /^[0-9a-fA-F-]{32,36}$/.test(value);
    const needTournamentId = (value, what = 'turnaj') => { if (!isTournamentId(value)) throw new SocialError(`Neplatný ${what}.`, 400); return value; };
    // Hlášky serveru jsou česky; cokoli jiného (síť, 500, anglická hláška databáze) se nahradí srozumitelným textem
    const CZECH_MESSAGE = /[ěščřžýáíéúůďťňĚŠČŘŽÝÁÍÉÚŮĎŤŇ]|^(Kolo|Turnaj|Zápas)\b/;
    const tournamentCall = async (name, body, fallback) => {
        if (tournamentsMissing) throw new SocialError('Turnaje zatím nejsou k dispozici.', 404);
        try {
            return await request('POST', `rpc/${name}`, { body });
        } catch (error) {
            if (error instanceof SocialError && error.status === 404) { tournamentsMissing = true; throw new SocialError('Turnaje zatím nejsou k dispozici.', 404); }
            if (error instanceof SocialError && error.status === 401) throw new SocialError('Chybí přihlášení.', 401);
            if (error instanceof SocialError && error.status < 500 && CZECH_MESSAGE.test(error.message)) throw error;
            throw new SocialError(fallback, error && error.status);
        }
    };
    const wholeOrNull = (value) => { const number = Math.floor(Number(value)); return Number.isFinite(number) ? number : null; };
    // Speciální turnaj na téma (schéma 31): kind 'special', id tématu, název, začátek (ISO) a délka kola v minutách; týdenní Mix je má prázdné
    const cleanTournament = (row) => {
        const special = row.kind === 'special' && Number.isFinite(Date.parse(row.starts_at)) && wholeOrNull(row.round_minutes) > 0;
        return {
            id: String(row.id), topic: String(row.topic || 'mix'), week_start: String(row.week_start || '').slice(0, 10), started_on: row.started_on ? String(row.started_on).slice(0, 10) : null,
            capacity: wholeOrNull(row.capacity) || 128, status: ['open', 'running', 'finished', 'cancelled'].includes(row.status) ? row.status : 'finished',
            size: wholeOrNull(row.size), rounds: wholeOrNull(row.rounds), seed: String(row.seed || ''),
            kind: special ? 'special' : 'weekly',
            ...(special ? { theme: /^[a-z0-9-]{1,40}$/.test(String(row.theme || '')) ? String(row.theme) : '', title: String(row.title || '').replace(/[<>]/g, '').trim().slice(0, 60),
                starts_at: new Date(Date.parse(row.starts_at)).toISOString(), round_minutes: Math.min(1440, Math.max(10, wholeOrNull(row.round_minutes))) } : {})
        };
    };
    // Sloupce turnaje; se schématem bez speciálních turnajů (starší než 31, odpověď 400) se ptá jen na ty dřívější a dál o ně nežádá
    const TOURNAMENT_FIELDS = 'id,topic,week_start,started_on,capacity,status,size,rounds,seed';
    let specialMissing = false;
    const withSpecial = async (run) => {
        if (specialMissing) return run(TOURNAMENT_FIELDS);
        try { return await run(`${TOURNAMENT_FIELDS},kind,theme,title,starts_at,round_minutes`); } catch (error) {
            if (error.status !== 400) throw error;
            specialMissing = true;
            return run(TOURNAMENT_FIELDS);
        }
    };
    // Posune turnaje (přihlášky na příští týden, start v pondělí, další kolo); true, když turnaje v databázi jsou, jinak null
    const tournamentTick = () => guardTournaments(async () => { await request('POST', 'rpc/tournament_tick', { body: {} }); return true; }, null);
    // Otevřené, běžící a poslední skončené turnaje, nejnovější první; null = databáze turnaje nemá
    const getTournaments = () => guardTournaments(async () => {
        const rows = await withSpecial(fields => request('GET', `tournaments?status=in.(open,running,finished)&order=week_start.desc&limit=6&select=${fields}`)) || [];
        return rows.map(cleanTournament);
    }, null);
    // Hlasování o tématu dalšího speciálního turnaje (schéma 31): stav (otevřené hlasování se 4 tématy, můj hlas a po hlasování počty) a hlas.
    // null = databáze hlasování nemá (starší schéma), nebo ho správce nezveřejnil (schéma 34: visible); hlášky serveru jsou česky.
    let pollMissing = false;
    const cleanPoll = (row) => {
        if (!row || typeof row !== 'object' || !Array.isArray(row.options)) return null;
        const counted = row.total !== null && row.total !== undefined;
        return {
            id: wholeOrNull(row.id), closed: row.closed === true, visible: row.visible === true, mine: typeof row.mine === 'string' && /^[a-z0-9-]{1,40}$/.test(row.mine) ? row.mine : null,
            total: counted ? wholeNumber(row.total, 10000000) : null, changes_left: wholeNumber(row.changes_left, 10),
            options: row.options.filter(option => option && /^[a-z0-9-]{1,40}$/.test(String(option.id))).slice(0, 4).map(option => ({
                id: String(option.id), title: String(option.title || option.id).replace(/[<>]/g, '').slice(0, 60), votes: counted ? wholeNumber(option.votes, 10000000) : null }))
        };
    };
    const pollCall = async (name, body) => {
        if (pollMissing) return null;
        try { return cleanPoll(await request('POST', `rpc/${name}`, { body })); } catch (error) {
            if (error.status === 404) { pollMissing = true; return null; }
            if (error instanceof SocialError && error.status < 500 && CZECH_MESSAGE.test(error.message)) throw error;
            throw new SocialError(name === 'tournament_vote' ? 'Hlas se nepodařilo uložit. Zkontroluj připojení a zkus to znovu.' : 'Hlasování se nepodařilo načíst.', error && error.status);
        }
    };
    const tournamentPoll = () => pollCall('tournament_poll_state', {});
    const voteTournamentTheme = (poll, theme) => pollCall('tournament_vote', { poll: wholeNumber(poll, Number.MAX_SAFE_INTEGER), theme: String(theme || '').slice(0, 40) });
    // Archiv turnajů: skončené turnaje od nejnovějšího po stránkách (offset, limit nejvýš 20; zrušené se nehrály, v archivu nejsou). Ke každému
    // vítěz (přihláška s 1. místem; kde místa chybí, vítěz finále) a moje přihláška (místo, stav). Jen čtení přes pravidla řádků, bez funkce
    // v databázi: [{ tournament, winner: { user_id, player } | null, mine: { place, status } | null }]; null = databáze turnaje nemá
    const ARCHIVE_PAGE = 10;
    const tournamentArchive = (userId, offset = 0, limit = ARCHIVE_PAGE) => guardTournaments(async () => {
        const count = Math.max(1, Math.min(20, wholeOrNull(limit) || ARCHIVE_PAGE));
        const from = Math.max(0, wholeOrNull(offset) || 0);
        const rows = await withSpecial(fields => request('GET', `tournaments?status=eq.finished&order=week_start.desc,id.desc&limit=${count}&offset=${from}&select=${fields}`)) || [];
        const list = rows.filter(row => row && isTournamentId(row.id)).map(cleanTournament);
        if (!list.length) return [];
        const ids = list.map(item => item.id).join(',');
        const me = encodeURIComponent(String(userId || ''));
        const entries = await withExtras(extras => request('GET', `tournament_entries?tournament_id=in.(${ids})&or=(place.eq.1,user_id.eq.${me})&limit=${count * 4}&select=tournament_id,user_id,status,place,player:profiles!user_id(${profileFields(extras)})`)) || [];
        const of = (tid) => entries.filter(row => row && row.tournament_id === tid);
        return Promise.all(list.map(async (tournament) => {
            const own = of(tournament.id).find(row => row.user_id === userId) || null;
            let winner = of(tournament.id).find(row => wholeOrNull(row.place) === 1) || null;
            // Místa nevyplněná (starší data): vítěz finále
            if (!winner && tournament.rounds) {
                const finals = await withExtras(extras => request('GET', `tournament_matches?tournament_id=eq.${encodeURIComponent(tournament.id)}&round=eq.${tournament.rounds}&third=is.false&limit=1&select=winner,player:profiles!winner(${profileFields(extras)})`)).catch(() => []) || [];
                const final = finals[0];
                if (final && final.winner) winner = { user_id: String(final.winner), player: final.player || null };
            }
            return {
                tournament,
                winner: winner ? { user_id: String(winner.user_id), player: winner.player || null } : null,
                mine: own ? { place: wholeOrNull(own.place), status: String(own.status || '') } : null
            };
        }));
    }, null);
    // Přihlášky s profilem hráče, v pořadí přihlášení
    const getTournamentEntries = (tid) => guardTournaments(async () => {
        const rows = await withExtras(extras => request('GET', `tournament_entries?tournament_id=eq.${encodeURIComponent(needTournamentId(tid))}&order=joined_at.asc&limit=300&select=user_id,joined_at,status,place,player:profiles!user_id(${profileFields(extras)})`)) || [];
        return rows.map(row => ({ ...row, place: wholeOrNull(row.place) }));
    }, []);
    // Jsem přihlášený do turnaje? (levný dotaz na jeden řádek; null = databáze turnaje nemá)
    const inTournament = (tid, userId) => guardTournaments(async () => {
        const rows = await request('GET', `tournament_entries?tournament_id=eq.${encodeURIComponent(needTournamentId(tid))}&user_id=eq.${encodeURIComponent(userId)}&select=user_id&limit=1`);
        return Array.isArray(rows) && rows.length > 0;
    }, null);
    // Zápasy turnaje s výsledky (cizí výsledek ukáže server až po rozhodnutí zápasu)
    const getTournamentMatches = (tid) => guardTournaments(async () => {
        const rows = await request('GET', `tournament_matches?tournament_id=eq.${encodeURIComponent(needTournamentId(tid))}&order=round.asc,slot.asc&limit=300&select=id,round,slot,third,p1,p2,winner,decided_by,results:tournament_results(user_id,started_at,finished_at,correct,points,time_ms)`) || [];
        return rows.map(row => ({ ...row, third: Boolean(row.third), results: Array.isArray(row.results) ? row.results : [] }));
    }, []);
    const joinTournament = (tid) => tournamentCall('tournament_join', { tid: needTournamentId(tid) }, 'Přihlášení se nepodařilo. Zkus to znovu.');
    const leaveTournament = (tid) => tournamentCall('tournament_leave', { tid: needTournamentId(tid) }, 'Odhlášení se nepodařilo. Zkus to znovu.');
    // Server od teď měří čas zápasu; až po úspěchu se smí hrát
    const startTournamentMatch = (mid) => tournamentCall('tournament_start_match', { mid: needTournamentId(mid, 'zápas') }, 'Zápas se nepodařilo zahájit. Zkontroluj připojení a zkus to znovu.');
    const finishTournamentMatch = (mid, correct, points) => tournamentCall('tournament_finish_match', { mid: needTournamentId(mid, 'zápas'), correct_count: wholeNumber(correct, 10), point_count: wholeNumber(points, 100) }, 'Výsledek se nepodařilo odeslat. Zkontroluj připojení.');

    // Průběh výzvy a zápasu turnaje na serveru (schéma 3): odpovědi po otázkách v pořadí, ať rozehranou výzvu nejde po smazání dat hrát znovu
    // od první otázky a dohrát jde i na jiném zařízení. Starší databáze bez tabulek a funkcí (404): načtení vrací null a uložení null
    // (aplikace se pak chová jako dřív) a dál se o ně nežádá; chyba spojení se vyhodí, odmítnutí serverem (4xx) také (s hláškou serveru).
    const answersMissing = { challenge: false, tournament: false };
    const guardAnswers = async (kind, run) => {
        if (answersMissing[kind]) return null;
        try { return await run(); } catch (error) {
            if (error.status === 404) { answersMissing[kind] = true; return null; }
            throw error;
        }
    };
    // Podrobnosti odpovědi do Rozpisu otázek (schéma 10): text odpovědi (nejvýš 120 znaků, bez řídicích a neviditelných znaků), nápovědy 0–4
    // a čas v ms (nejvýš hodina); co chybí nebo nedává smysl, je null
    const ANSWER_MAX = 120;
    // eslint-disable-next-line no-control-regex
    const HIDDEN_CHARS = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff<>]/g;
    const cleanAnswerLabel = (value) => {
        if (typeof value !== 'string') return null;
        const text = value.replace(HIDDEN_CHARS, ' ').replace(/\s+/g, ' ').trim();
        return text ? Array.from(text).slice(0, ANSWER_MAX).join('').trim() : null;
    };
    const optionalWhole = (value, max) => (value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) || Number(value) < 0 ? null : Math.min(max, Math.floor(Number(value))));
    const cleanDetails = (row) => ({ answer: cleanAnswerLabel(row && row.answer), hints: optionalWhole(row && row.hints, 4), ms: optionalWhole(row && row.ms, 3600000) });
    // Jen souvislá řada odpovědí od první otázky (server jinou neuloží): [{ correct, points, answer, hints, ms }]
    const cleanAnswers = (rows, count, maxPoints) => {
        const list = [];
        (Array.isArray(rows) ? rows : []).map(row => ({ idx: Math.floor(Number(row && row.idx)), correct: Boolean(row && row.correct), points: wholeNumber(row && row.points, maxPoints), ...cleanDetails(row) }))
            .sort((a, b) => a.idx - b.idx)
            .forEach(row => { if (row.idx === list.length && list.length < count) list.push({ correct: row.correct && row.points > 0, points: row.correct ? row.points : 0, answer: row.answer, hints: row.hints, ms: row.ms }); });
        return list;
    };
    // Databáze bez podrobností (schéma starší než 10): sloupce chybí (400) a funkce s nimi neexistuje (404). Pak se načítá a ukládá jen
    // správně a body jako dřív a o podrobnosti se dál nežádá (po novém načtení stránky se zkusí znovu).
    let detailsMissing = false;
    const withDetails = async (run) => {
        if (!detailsMissing) {
            try { return await run(true); } catch (error) {
                if (error.status !== 400 && error.status !== 404) throw error;
            }
            const result = await run(false);
            detailsMissing = true;
            return result;
        }
        return run(false);
    };
    const answerColumns = (details) => `idx,correct,points${details ? ',answer,hints,ms' : ''}`;
    const answerBody = (base, row, details) => {
        if (!details) return base;
        const extra = cleanDetails(row);
        return { ...base, answer: extra.answer, hints: extra.hints, ms: extra.ms };
    };
    // Kód výzvy tak, jak ho drží databáze (šest znaků A–Z a 0–9)
    const needCode = (code) => { const clean = String(code || ''); if (!/^[A-Z0-9]{6}$/.test(clean)) throw new SocialError('Neplatný kód výzvy.', 400); return clean; };
    const challengeProgress = (userId, code, count = 20) => guardAnswers('challenge', async () => cleanAnswers(await withDetails(details =>
        request('GET', `challenge_progress?challenge_id=eq.${needCode(code)}&user_id=eq.${encodeURIComponent(userId)}&select=${answerColumns(details)}&order=idx.asc&limit=20`)), count, 8));
    // true = uloženo (nebo server stejnou odpověď už měl), null = databáze průběh neeviduje; správná odpověď má vždy aspoň bod (jinak by ji server odmítl)
    const saveChallengeProgress = (code, idx, row) => guardAnswers('challenge', async () => {
        const { correct, points } = row || {};
        const base = { code: needCode(code), idx: wholeNumber(idx, 19), correct: Boolean(correct), points: correct ? Math.max(1, wholeNumber(points, 8)) : 0 };
        await withDetails(details => request('POST', 'rpc/challenge_progress_save', { body: answerBody(base, row, details) }));
        return true;
    });
    const tournamentAnswers = (userId, mid) => guardAnswers('tournament', async () => cleanAnswers(await withDetails(details =>
        request('GET', `tournament_answers?match_id=eq.${encodeURIComponent(needTournamentId(mid, 'zápas'))}&user_id=eq.${encodeURIComponent(userId)}&select=${answerColumns(details)}&order=idx.asc&limit=10`)), 10, 4));
    const saveTournamentAnswer = (mid, idx, row) => guardAnswers('tournament', async () => {
        const { correct, points } = row || {};
        const base = { mid: needTournamentId(mid, 'zápas'), idx: wholeNumber(idx, 9), correct: Boolean(correct), points: correct ? Math.max(1, wholeNumber(points, 4)) : 0 };
        await withDetails(details => request('POST', 'rpc/tournament_answer_save', { body: answerBody(base, row, details) }));
        return true;
    });
    // Rozpis otázek po dohrání (schéma 10): odpovědi hráčů po otázkách { [userId]: [{ correct, points, answer, hints, ms } | null, …] }.
    // Cizí odpovědi server vrátí, až když volající sám dohrál (výzvu: i soupeř ji dohrál nebo vypršela; zápas: dohráli oba nebo je rozhodnutý).
    // null = databáze rozpis nemá (starší schéma); odmítnutí (403, ještě nedohráno) a chyba spojení se vyhodí.
    const cleanBreakdown = (rows, count, maxPoints) => {
        const players = {};
        (Array.isArray(rows) ? rows : []).forEach(row => {
            const userId = row && typeof row.user_id === 'string' && /^[0-9a-fA-F-]{32,36}$/.test(row.user_id) ? row.user_id : null;
            const idx = Math.floor(Number(row && row.idx));
            if (!userId || !(idx >= 0 && idx < count)) return;
            if (!players[userId]) players[userId] = Array.from({ length: count }, () => null);
            const points = wholeNumber(row.points, maxPoints);
            const correct = Boolean(row.correct) && points > 0;
            players[userId][idx] = { correct, points: correct ? points : 0, ...cleanDetails(row) };
        });
        return players;
    };
    const breakdownCall = async (fn, body, count, maxPoints) => {
        try {
            return cleanBreakdown(await request('POST', `rpc/${fn}`, { body }), count, maxPoints);
        } catch (error) {
            if (error.status === 404) return null;
            throw error;
        }
    };
    const challengeDetails = (code, count = 20) => breakdownCall('challenge_details', { code: needCode(code) }, Math.max(1, wholeNumber(count, 20)), 8);
    const tournamentDetails = (mid) => breakdownCall('tournament_details', { mid: needTournamentId(mid, 'zápas') }, 10, 4);
    // Zamrzlé otázky (schéma 17): otázka výzvy, zápasu turnaje a Kvízu dne se při prvním sestavení uloží na server a platí pro všechny hráče,
    // i když mají jinou verzi dat. claimQuestion(seed, data) ji uloží (když pro semínko ještě žádná není) a vrátí tu uloženou (první zápis platí);
    // questionSnapshots(seeds) vrátí uložené otázky k semínkům ({ [semínko]: data }, chybějící semínka v něm nejsou). Databáze bez nich (404):
    // null a dál se o ně nežádá (aplikace pak otázky skládá jen v zařízení jako dřív); chyba spojení a odmítnutí serverem (4xx) se vyhodí.
    let snapshotsMissing = false;
    const SNAPSHOT_SEED = /^[A-Za-z0-9._:-]{1,200}$/;
    const isSnapshotSeed = (value) => typeof value === 'string' && SNAPSHOT_SEED.test(value);
    const isSnapshotData = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const guardSnapshots = async (run) => {
        if (snapshotsMissing) return null;
        try { return await run(); } catch (error) {
            if (error.status === 404) { snapshotsMissing = true; return null; }
            throw error;
        }
    };
    const claimQuestion = (seed, data) => {
        if (!isSnapshotSeed(seed) || !isSnapshotData(data)) return Promise.reject(new SocialError('Neplatná otázka.', 400));
        return guardSnapshots(async () => {
            const stored = await request('POST', 'rpc/question_snapshot_claim', { body: { seed, data } });
            return isSnapshotData(stored) ? stored : null;
        });
    };
    const questionSnapshots = (seeds) => guardSnapshots(async () => {
        const list = [...new Set((Array.isArray(seeds) ? seeds : []).filter(isSnapshotSeed))].slice(0, 200);
        const found = Object.create(null);
        if (!list.length) return found;
        const rows = await request('POST', 'rpc/question_snapshots_get', { body: { seeds: list } });
        (Array.isArray(rows) ? rows : []).forEach(row => { if (row && list.includes(row.seed) && isSnapshotData(row.data)) found[row.seed] = row.data; });
        return found;
    });
    // Zamrzlé denní módy (schéma 33): uložené otázky Kvízu dne, Dnešních otázek, Řetězovky, Tajemné otázky a Bosse týdne čte i nepřihlášený
    // (daily_snapshots_get s veřejným klíčem); přihlášený se ptá se svým přihlášením. Databáze bez funkce (404): null a dál se neptá.
    let dailySnapshotsMissing = false;
    const DAILY_SEED = /^mudrlant-(?:kviz-dne|dnes|retezovka|tajemna|boss|vikend)-[A-Za-z0-9._:-]{1,120}$/;
    const dailySnapshots = async (seeds) => {
        if (dailySnapshotsMissing || !baseUrl() || !config().supabaseAnonKey) return null;
        const list = [...new Set((Array.isArray(seeds) ? seeds : []).filter(seed => typeof seed === 'string' && DAILY_SEED.test(seed)))].slice(0, 100);
        const found = Object.create(null);
        if (!list.length) return found;
        const token = auth() && auth().hasSession && auth().hasSession() ? await auth().accessToken().catch(() => null) : null;
        const response = await fetch(`${baseUrl()}/rest/v1/rpc/daily_snapshots_get`, {
            method: 'POST',
            headers: { apikey: config().supabaseAnonKey, Authorization: `Bearer ${token || config().supabaseAnonKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ seeds: list })
        });
        if (response.status === 404) { dailySnapshotsMissing = true; return null; }
        if (!response.ok) throw new SocialError(`Server odpověděl ${response.status}`, response.status);
        const rows = await response.json().catch(() => []);
        (Array.isArray(rows) ? rows : []).forEach(row => { if (row && list.includes(row.seed) && isSnapshotData(row.data)) found[row.seed] = row.data; });
        return found;
    };
    // XP za vyhrané zápasy turnaje (schéma 3): server zapíše dosud nevyplacené výhry a vrátí je ([{ id, round }]); retryKey = klíč zařízení,
    // se kterým opakované volání (ztracená odpověď) vrátí tytéž zápasy znovu. null = databáze vyplácení neeviduje (starší schéma).
    let claimMissing = false;
    const claimTournamentXp = async (retryKey) => {
        if (claimMissing || tournamentsMissing) return null;
        try {
            const rows = await request('POST', 'rpc/claim_tournament_xp', { body: { retry_key: /^[A-Za-z0-9_-]{8,64}$/.test(String(retryKey || '')) ? retryKey : null } });
            if (!Array.isArray(rows)) return null;
            return rows.filter(row => row && isTournamentId(row.id)).map(row => ({ id: String(row.id), round: Math.max(1, wholeNumber(row.round, 20)) }));
        } catch (error) {
            if (error.status === 404) { claimMissing = true; return null; }
            throw error;
        }
    };
    // Vývojářské nástroje turnajů (boti): jen pro účet zapsaný v dev_admins; chyba serveru se předá tak, jak je
    // Speciální turnaje a hlasování (schéma 31): založit turnaj (téma, začátek, délka kola), smazat nezačatý, uzavřít hlasování;
    // schéma 34: témata hlasování a jeho zobrazení hráčům (dev_tournament_poll_set)
    const devTournament = async (name, body = {}) => {
        const allowed = ['dev_tournament_add_bots', 'dev_tournament_start_now', 'dev_tournament_next_round', 'dev_tournament_bots_play', 'dev_tournament_clear_bots', 'dev_tournament_reset',
            'dev_special_tournament_create', 'dev_special_tournament_delete', 'dev_tournament_poll_close', 'dev_tournament_poll_set'];
        if (!allowed.includes(name)) throw new SocialError('Neznámý nástroj.', 400);
        try { return await request('POST', `rpc/${name}`, { body }); } catch (error) {
            if (error.status === 404) throw new SocialError('Vývojářské nástroje turnajů v databázi chybí: spusť znovu supabase/schema.sql.', 404);
            if (error.status === 401 || error.status === 403 || /dev_admins/.test(String(error.message))) throw new SocialError('Tenhle účet není v dev_admins (návod v docs/SUPABASE.md).', 403);
            throw error;
        }
    };
    // Chyby z provozu (monitor.js → tabulka client_errors): posledních 50 seskupených podle otisku; jen pro účet v dev_admins
    const devClientErrors = async () => {
        try { return (await request('POST', 'rpc/dev_client_errors', { body: {} })) || []; } catch (error) {
            if (error.status === 404) throw new SocialError('Sběr chyb v databázi chybí: spusť znovu supabase/schema.sql.', 404);
            if (error.status === 401 || error.status === 403 || /dev_admins/.test(String(error.message))) throw new SocialError('Tenhle účet není v dev_admins (návod v docs/SUPABASE.md).', 403);
            throw error;
        }
    };
    // Je přihlášený hráč správce (dev_admins)? Starší databáze bez funkce: false
    const isDevAdmin = async () => {
        try { return (await request('POST', 'rpc/dev_is_admin', { body: {} })) === true; } catch (error) {
            if (error.status === 404) return false;
            throw error;
        }
    };
    // Verze schématu v databázi (schema_version() na konci supabase/schema.sql); null = databáze funkci nemá (schéma je starší než verze 1),
    // undefined = odpověď nejde přečíst (nic se nehlásí)
    const schemaVersion = async () => {
        try {
            const value = Math.floor(Number(await request('POST', 'rpc/schema_version', { body: {} })));
            return Number.isFinite(value) ? value : undefined;
        } catch (error) {
            if (error.status === 404) return null;
            throw error;
        }
    };
    // Moje turnajové údaje do odznaků: { best, wins, played }; null, když turnaje v databázi nejsou
    const myTournamentStats = () => guardTournaments(async () => {
        const result = await request('POST', 'rpc/my_tournament_stats', { body: {} });
        const row = Array.isArray(result) ? result[0] : result;
        return row ? { best: wholeNumber(row.best, 6), wins: wholeNumber(row.wins, 100000), played: wholeNumber(row.played, 100000) } : { best: 0, wins: 0, played: 0 };
    }, null);
    // Nepřečtené zprávy o turnajích (nejstarší první)
    const tournamentNotices = (userId) => guardTournaments(async () => {
        const rows = await request('GET', `tournament_notices?user_id=eq.${encodeURIComponent(userId)}&seen=eq.false&order=created_at.asc,id.asc&limit=20&select=id,tournament_id,kind,detail,created_at`) || [];
        return rows.filter(row => Number.isFinite(Number(row.id)));
    }, []);
    const tournamentNoticesSeen = (ids) => guardTournaments(async () => {
        const clean = ids.map(Number).filter(Number.isFinite);
        if (clean.length) await request('POST', 'rpc/tournament_notices_seen', { body: { ids: clean } });
    }, undefined);

    // Profil hráče pro cizí oči: počet her, úspěšnost, nejlepší výsledek a (u cizího hráče) vzájemná bilance s přihlášeným
    // a nastavení poslední společné výzvy, ať jde snadno vyzvat k odvetě. Vše se počítá z uložených výsledků výzev.
    const playerStats = async (meId, otherId) => {
        const theirs = await request('GET', `challenge_results?user_id=eq.${encodeURIComponent(otherId)}&select=challenge_id,correct,points,challenge:challenges(id,count)&order=finished_at.desc&limit=100`) || [];
        const answered = theirs.reduce((sum, row) => sum + (row.challenge ? row.challenge.count : 0), 0);
        const correct = theirs.reduce((sum, row) => sum + row.correct, 0);
        const best = theirs.reduce((top, row) => {
            const count = row.challenge ? row.challenge.count : 0;
            return count && (!top || row.correct / count > top.correct / top.count) ? { correct: row.correct, count } : top;
        }, null);
        const stats = { games: theirs.length, correct, answered, best, versus: null, last: null };
        if (meId === otherId || !theirs.length) return stats;
        const ids = theirs.map(row => row.challenge_id).join(',');
        const mine = await request('GET', `challenge_results?user_id=eq.${encodeURIComponent(meId)}&challenge_id=in.(${ids})&select=challenge_id,correct,points`) || [];
        const mineById = new Map(mine.map(row => [row.challenge_id, row]));
        const versus = { wins: 0, losses: 0, draws: 0 };
        for (const row of theirs) {
            const own = mineById.get(row.challenge_id);
            if (!own) continue;
            const diff = compareResults(own, row);
            if (diff > 0) versus.wins++; else if (diff < 0) versus.losses++; else versus.draws++;
        }
        stats.versus = versus;
        if (mine.length) {
            const shared = await request('GET', `challenges?id=in.(${mine.map(row => row.challenge_id).join(',')})&select=id,topic,count,include_hard,categories,variant&order=created_at.desc&limit=1`) || [];
            stats.last = shared[0] || null;
        }
        return stats;
    };

    // Hledání hráčů podle přezdívky (část jména, na velikosti písmen nezáleží), bez mě a bez blokovaných (funkce search_players v databázi;
    // starší databáze bez ní hledá přímo v profilech)
    let searchRpcMissing = false;
    const searchPlayers = async (userId, query) => {
        const term = String(query || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, NAME_MAX);
        if (term.length < 2) return [];
        if (!searchRpcMissing) {
            try {
                const rows = await request('POST', 'rpc/search_players', { body: { term } });
                return (Array.isArray(rows) ? rows : []).map(row => ({ id: row.id, display_name: row.display_name, avatar: row.avatar, color: row.color, frame: cleanFrame(row.frame), title_pref: cleanTitlePref(row.title_pref), owl: cleanOwl(row.owl), prestige: cleanPrestigeLevel(row.prestige) }));
            } catch (error) {
                if (error.status !== 404) throw error;
                searchRpcMissing = true;
            }
        }
        return await withExtras(extras => request('GET', `profiles?display_name=ilike.${encodeURIComponent(`*${term}*`)}&id=neq.${encodeURIComponent(userId)}&select=${profileFields(extras)}&order=display_name&limit=8`)) || [];
    };
    // Náhodný jiný hráč (funkce v databázi); null, když tu zatím nikdo další není
    // wanted = témata výzvy (hráč, který je nepřijímá, se přeskočí), wantsMix = výzva je Mix (přeskočí hráče bez Mixu);
    // starší databáze bez parametrů volá funkci s menší výbavou
    const randomOpponent = async (wanted = [], wantsMix = false) => {
        const attempts = [{ wanted, wants_mix: wantsMix }, { wanted }, {}];
        let rows;
        for (let i = 0; i < attempts.length; i++) {
            try {
                rows = await request('POST', 'rpc/random_opponent', { body: attempts[i] });
                break;
            } catch (error) {
                if ((error.status !== 404 && error.status !== 400) || i === attempts.length - 1) throw error;
            }
        }
        return (rows || [])[0] || null;
    };
    // Co hráč přijímá: témata, ze kterých výzvy nepřijímá, a zda přijímá Mix všech témat; bez sloupců (starší schéma) přijímá vše
    const getAccepts = async (userId) => {
        try {
            const row = (await request('GET', `profiles?id=eq.${encodeURIComponent(userId)}&select=blocked_topics,accepts_mix`) || [])[0];
            return { blocked: row && Array.isArray(row.blocked_topics) ? row.blocked_topics : [], mix: !row || row.accepts_mix !== false };
        } catch (error) {
            return { blocked: [], mix: true };
        }
    };
    const saveAccepts = (userId, { blocked, mix }) => request('PATCH', `profiles?id=eq.${encodeURIComponent(userId)}`, { body: { blocked_topics: [...new Set(blocked)].slice(0, 30), accepts_mix: Boolean(mix) }, prefer: 'return=minimal' });
    // Výzvy pro mě, které jsem ještě nehrál, nejnovější první
    const incomingChallenges = async (userId, limit = 10) => {
        const invites = await withExtras(extras => request('GET', `challenges?invited_id=eq.${encodeURIComponent(userId)}&select=id,topic,count,created_at,creator:profiles!creator_id(${profileFields(extras)})&order=created_at.desc&limit=${limit}`)) || [];
        if (!invites.length) return [];
        const ids = invites.map(row => row.id).join(',');
        const played = await request('GET', `challenge_results?user_id=eq.${encodeURIComponent(userId)}&challenge_id=in.(${ids})&select=challenge_id`) || [];
        const done = new Set(played.map(row => row.challenge_id));
        return invites.filter(row => !done.has(row.id));
    };

    // Hlášení chyb v otázkách: hráč pošle vlastní (databáze hlídá délku a denní limit), čtou a mažou je jen dev_admins
    const reportQuestion = (userId, report) => request('POST', 'question_reports', { body: { ...report, user_id: userId }, prefer: 'return=minimal' });
    const getQuestionReports = async (limit = 100) => {
        try {
            return await request('GET', `question_reports?select=id,user_id,topic,item_id,question_type,reason,note,title,answer,created_at,author:profiles!user_id(display_name)&order=created_at.desc&limit=${Math.max(1, Math.min(200, Number(limit) || 100))}`) || [];
        } catch (error) {
            if (error.status === 404) throw new SocialError('Hlášení otázek v databázi chybí: spusť znovu supabase/schema.sql.', 404);
            throw error;
        }
    };
    const deleteQuestionReport = (id) => request('DELETE', `question_reports?id=eq.${encodeURIComponent(Number(id))}`);

    // Moje data: export všeho, co o hráči leží na serveru (JSON), a smazání účtu (profil i přihlašovací záznam).
    // Hlášky serveru jsou česky (turnaj); chybějící funkce (schema.sql ještě nespuštěno) dostane srozumitelný text.
    const accountCall = async (name, fallback) => {
        try {
            return await request('POST', `rpc/${name}`, { body: {} });
        } catch (error) {
            if (error instanceof SocialError && error.status === 404) throw new SocialError('Tato funkce na serveru zatím není zapnutá. Napiš nám na podpora@mudrlant.eu.', 404);
            if (error instanceof SocialError && error.status === 401) throw new SocialError('Chybí přihlášení.', 401);
            if (error instanceof SocialError && error.status < 500 && /hraješ turnaj/.test(error.message)) throw error;
            throw new SocialError(fallback, error && error.status);
        }
    };
    // Věk a podmínky (vstup-ucet.js): verze, kterou účet přijal, null = ještě žádnou, undefined = server to zatím neumí
    const myTerms = async () => {
        try {
            const row = await request('POST', 'rpc/my_terms', { body: {} });
            return row && typeof row === 'object' && 'version' in row ? row.version : undefined;
        } catch (error) { if (error && error.status === 404) return undefined; throw error; }
    };
    const acceptTerms = (version) => request('POST', 'rpc/accept_terms', { body: { p_version: version, p_age_ok: true } });
    const exportMyData = () => accountCall('export_my_data', 'Data se nepodařilo stáhnout, zkus to znovu.');
    // true = smazáno úplně; false = data smazána, ale přihlašovací záznam u poskytovatele zůstal (smaže ho správce)
    const deleteMyAccount = async () => (await accountCall('delete_my_account', 'Účet se nepodařilo smazat, zkus to znovu.')) !== false;

    // ===== Sociální vrstva: přátelé, reakce po zápase, blokování a nahlášení (tabulky a funkce přibyly pozdější verzí schématu) =====
    // Dokud je databáze nemá (404), vrací se prázdný výsledek / null a dál se o ně nežádá (po novém načtení stránky se zkusí znovu); jiné chyby se vyhodí.
    let socialMissing = false;
    const guardSocial = async (run, empty) => {
        if (socialMissing) return empty;
        try { return await run(); } catch (error) {
            if (error.status === 404) { socialMissing = true; return empty; }
            throw error;
        }
    };
    // Hlášky databáze jsou česky (triggery); cokoli jiného se nahradí srozumitelným textem
    const socialCall = async (run, fallback) => {
        if (socialMissing) throw new SocialError('Tahle část zatím není k dispozici (databáze potřebuje nejnovější schema.sql).', 404);
        try { return await run(); } catch (error) {
            if (error instanceof SocialError && error.status === 404) { socialMissing = true; throw new SocialError('Tahle část zatím není k dispozici (databáze potřebuje nejnovější schema.sql).', 404); }
            if (error instanceof SocialError && error.status === 401) throw new SocialError('Chybí přihlášení.', 401);
            if (error instanceof SocialError && error.status < 500 && CZECH_MESSAGE.test(error.message)) throw error;
            throw new SocialError(fallback, error && error.status);
        }
    };
    const isUuid = (value) => typeof value === 'string' && /^[0-9a-zA-Z-]{1,40}$/.test(value);
    const needId = (value) => { if (!isUuid(value)) throw new SocialError('Neplatný hráč.', 400); return value; };
    // Poslední aktivita: nejvýš jednou za 5 minut z klienta (server si to hlídá taky)
    let seenAt = 0;
    const touchSeen = () => {
        if (Date.now() - seenAt < 5 * 60 * 1000) return Promise.resolve(false);
        seenAt = Date.now();
        return guardSocial(async () => { await request('POST', 'rpc/touch_seen', { body: {} }); return true; }, null);
    };
    const cleanFriend = (row) => ({
        id: String(row.id), display_name: String(row.display_name || 'Hráč'), avatar: row.avatar, color: row.color, frame: cleanFrame(row.frame), title_pref: cleanTitlePref(row.title_pref), owl: cleanOwl(row.owl), prestige: cleanPrestigeLevel(row.prestige),
        rating: cleanRatingNumber(row.rating), last_seen: row.last_seen ? String(row.last_seen) : null, status: row.status === 'accepted' ? 'accepted' : 'pending', direction: row.direction === 'in' ? 'in' : 'out',
        since: row.since ? String(row.since) : null, wins: wholeNumber(row.wins, 100000), losses: wholeNumber(row.losses, 100000), draws: wholeNumber(row.draws, 100000)
    });
    // Výměny v Hnízdě (docs/SOVICKA.md oddíl 33, blok 55 ve schema.sql, zatím nenasazený): dar vejce nebo dospělého tvora příteli.
    // Chybějící funkce (404) vypne jen výměny, ne ostatní sociální části; hlášky serveru v češtině se předají, jinak obecná věta.
    const GIFT_ROW_ID = /^[0-9a-f-]{8,64}$/i;
    const WRAP_ID = /^[a-z-]{1,24}$/;
    // Naplánovaný dárek od Mudrlanta (schéma 104): den a čas doručení v pražském čase RRRR-MM-DDTHH:MM
    const GIFT_WHEN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
    const cleanWhen = (row) => (row && GIFT_WHEN.test(String(row.when || '')) ? { when: row.when, planned: row.planned === true } : {});
    // Kolikrát a kdy správce dárek upravil (schéma 106); edits je zároveň verze, kterou úprava posílá zpátky
    const cleanEdits = (row) => ({ edits: Number.isInteger(row && row.edits) && row.edits >= 0 ? row.edits : 0, edited_at: String((row && row.edited_at) || '') });
    // Scény rozbalení dárku, které tahle aplikace umí (schéma 106): 1 = vánoční (vanocni-darek.js). Server dárek v obalu s novější scénou
    // starší aplikaci neukáže, dokud se nenačte nová verze. S další scénou se číslo zvýší tady i v nest_gift_wrap_app
    const GIFT_APP = 1;
    // Dárek s ochranou série či pomůckami (schéma 105): full = co se hráči teď nevejde ({ druh: počet }), stuck = teď nejde přijmout nic,
    // rest = zbytek dárku, který se dřív nevešel
    const cleanFull = (full) => Object.fromEntries(Object.entries(full && typeof full === 'object' && !Array.isArray(full) ? full : {}).filter(([kind, n]) => /^[a-z_]{1,16}$/.test(kind) && Number.isInteger(n) && n > 0 && n < 10).slice(0, 20));
    const cleanRoom = (row) => ({ ...(row.full && typeof row.full === 'object' ? { full: cleanFull(row.full), stuck: row.stuck === true } : {}), ...(row.rest === true ? { rest: true } : {}) });
    const cleanGift = (row) => (row && typeof row === 'object' && GIFT_ROW_ID.test(String(row.id || '')) ? {
        id: String(row.id).toLowerCase(), key: String(row.key || '').slice(0, 60), creature: String(row.creature || '').slice(0, 40),
        kind: ['egg', 'mlady', 'karta', 'balicek'].includes(row.kind) ? row.kind : 'tvor', status: ['sent', 'claimed', 'declined', 'returned', 'expired', 'cancelled'].includes(row.status) ? row.status : 'sent',
        from: cleanName(row.from) || 'Hráč', to: cleanName(row.to) || 'Hráč', from_id: String(row.from_id || ''), to_id: String(row.to_id || ''),
        from_avatar: row.from_avatar, from_color: row.from_color, created_at: String(row.created_at || ''), done_at: String(row.done_at || ''),
        payload: row.payload && typeof row.payload === 'object' ? row.payload : null, dup: row.dup === true,
        // Dárek od Mudrlanta (blok 60, docs/sovicka/34b-mudrlant.md): system, poznámka správce, young = mladý tvor; obal (blok 70,
        // docs/sovicka/34c-rozbaleni-darku.md), neznámý tvar = Obyčejný (aplikace obal ještě ověří, Nest.cleanWrap)
        ...(row.system === true ? { system: true, note: typeof row.note === 'string' ? row.note.slice(0, 200) : '', wrap: WRAP_ID.test(String(row.wrap || '')) ? row.wrap : 'mudrlant', ...cleanRoom(row) } : {}),
        ...(row.young === true ? { young: true } : {})
    } : null);
    const giftCall = async (name, body, fallback) => {
        try { return await request('POST', `rpc/${name}`, { body }); } catch (error) {
            if (error instanceof SocialError && error.status === 404) throw new SocialError('Výměny zatím na serveru nejsou.', 404);
            if (error instanceof SocialError && error.status === 401) throw new SocialError('Chybí přihlášení.', 401);
            if (error instanceof SocialError && error.status < 500 && CZECH_MESSAGE.test(error.message)) throw error;
            throw new SocialError(fallback, error && error.status);
        }
    };
    const nestGiftSend = async ({ to, key, creature }) => {
        if (!/^[a-z0-9-]{1,60}$/.test(String(key || '')) || !/^[a-z0-9-]{1,40}$/.test(String(creature || ''))) throw new SocialError('Neplatný dárek.', 400);
        const row = cleanGift(await giftCall('nest_gift_send', { p_to: needId(to), p_key: key, p_creature: creature }, 'Dárek se nepodařilo poslat. Zkus to znovu.'));
        if (!row) throw new SocialError('Dárek se nepodařilo poslat. Zkus to znovu.', 500);
        return row;
    };
    const nestGiftInbox = async () => {
        const fail = 'Dárky se nepodařilo načíst. Zkus to znovu.';
        // Databáze před schématem 106 číslo scén nezná (404): schránka bez něj
        const data = (await giftCall('nest_gift_inbox', { p_app: GIFT_APP }, fail).catch(error => { if (error.status !== 404) throw error; return giftCall('nest_gift_inbox', {}, fail); })) || {};
        const list = (name) => (Array.isArray(data[name]) ? data[name] : []).map(cleanGift).filter(Boolean).slice(0, 200);
        return { in: list('in'), got: list('got'), out: list('out'), back: list('back'), today: wholeNumber(data.today, 1000), limit: wholeNumber(data.limit, 1000) || 3 };
    };
    const nestGiftClaim = async (id) => {
        if (!GIFT_ROW_ID.test(String(id || ''))) throw new SocialError('Neplatný dárek.', 400);
        const data = await giftCall('nest_gift_claim', { p_id: id }, 'Dárek se nepodařilo přijmout. Zkus to znovu.');
        // left = zbytek dárku, který se nevešel a čeká ve schránce jako další dárek (schéma 105)
        const left = data && data.left ? cleanGift(data.left) : null;
        const row = cleanGift(data);
        return row && left ? { ...row, left } : row;
    };
    const nestGiftDecline = async (id) => {
        if (!GIFT_ROW_ID.test(String(id || ''))) throw new SocialError('Neplatný dárek.', 400);
        return cleanGift(await giftCall('nest_gift_decline', { p_id: id }, 'Dárek se nepodařilo odmítnout. Zkus to znovu.'));
    };
    // Výměna dvou tvorů (oddíl 33, blok 56, zatím nenasazený): nabídka, přijetí s vlastním tvorem, odmítnutí či zrušení, přehled
    const TRADE_KEY = /^[a-z0-9-]{1,60}$/;
    const TRADE_CREATURE = /^[a-z0-9-]{1,40}$/;
    const cleanTrade = (row) => (row && typeof row === 'object' && GIFT_ROW_ID.test(String(row.id || '')) ? {
        id: String(row.id).toLowerCase(), key: String(row.key || '').slice(0, 60), creature: String(row.creature || '').slice(0, 40),
        kind: row.kind === 'egg' ? 'egg' : 'tvor', want: TRADE_CREATURE.test(String(row.want || '')) ? String(row.want) : '',
        status: ['offered', 'accepted', 'declined', 'cancelled', 'expired'].includes(row.status) ? row.status : 'offered',
        from: cleanName(row.from) || 'Hráč', to: cleanName(row.to) || 'Hráč', from_id: String(row.from_id || ''), to_id: String(row.to_id || ''),
        from_avatar: row.from_avatar, from_color: row.from_color, created_at: String(row.created_at || ''), done_at: String(row.done_at || ''),
        payload: row.payload && typeof row.payload === 'object' ? row.payload : null,
        back_key: String(row.back_key || '').slice(0, 60), back_creature: String(row.back_creature || '').slice(0, 40),
        back_payload: row.back_payload && typeof row.back_payload === 'object' ? row.back_payload : null, dup: row.dup === true
    } : null);
    const nestTradeItems = async (friend) => {
        const rows = await giftCall('nest_trade_items', { p_friend: needId(friend) }, 'Tvory kamaráda se nepodařilo načíst. Zkus to znovu.');
        return (Array.isArray(rows) ? rows : []).filter(row => row && TRADE_CREATURE.test(String(row.id || '')) && row.payload && typeof row.payload === 'object')
            .slice(0, 40).map(row => ({ id: String(row.id), kind: row.kind === 'egg' ? 'egg' : 'tvor', payload: row.payload }));
    };
    const nestTradeOffer = async ({ to, key, creature, want = '' }) => {
        if (!TRADE_KEY.test(String(key || '')) || !TRADE_CREATURE.test(String(creature || '')) || (want && !TRADE_CREATURE.test(String(want)))) throw new SocialError('Neplatná výměna.', 400);
        const row = cleanTrade(await giftCall('nest_trade_offer', { p_to: needId(to), p_key: key, p_creature: creature, p_want: want || null }, 'Výměnu se nepodařilo nabídnout. Zkus to znovu.'));
        if (!row) throw new SocialError('Výměnu se nepodařilo nabídnout. Zkus to znovu.', 500);
        return row;
    };
    const nestTradeInbox = async () => {
        const data = (await giftCall('nest_trade_inbox', {}, 'Výměny se nepodařilo načíst. Zkus to znovu.')) || {};
        const list = (name) => (Array.isArray(data[name]) ? data[name] : []).map(cleanTrade).filter(Boolean).slice(0, 200);
        return { in: list('in'), out: list('out'), acc: list('acc'), today: wholeNumber(data.today, 1000), open: wholeNumber(data.open, 1000), limit: wholeNumber(data.limit, 1000) || 3 };
    };
    const nestTradeAccept = async ({ id, key, creature }) => {
        if (!GIFT_ROW_ID.test(String(id || '')) || !TRADE_KEY.test(String(key || '')) || !TRADE_CREATURE.test(String(creature || ''))) throw new SocialError('Neplatná výměna.', 400);
        const row = cleanTrade(await giftCall('nest_trade_accept', { p_id: id, p_key: key, p_creature: creature }, 'Výměnu se nepodařilo přijmout. Zkus to znovu.'));
        if (!row) throw new SocialError('Výměnu se nepodařilo přijmout. Zkus to znovu.', 500);
        return row;
    };
    const nestTradeClose = async (id) => {
        if (!GIFT_ROW_ID.test(String(id || ''))) throw new SocialError('Neplatná výměna.', 400);
        return cleanTrade(await giftCall('nest_trade_close', { p_id: id }, 'Zkus to znovu.'));
    };
    // Výměna karet (oddíl 33b, blok 59, zatím nenasazený): karty přítele, nabídka karty, přijetí vlastní kartou, odmítnutí či zrušení, přehled
    const CARD_REF = /^(sb:((liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}#[0-4]|burza\|[0-9a-f-]{36}|vymk\|[a-z0-9-]{8,64}#0)|kr:[a-z0-9-]{1,40}:[a-z0-9-]{2,24})$/;
    const cardRef = (v) => (CARD_REF.test(String(v || '')) ? String(v) : '');
    const cleanCardTrade = (row) => (row && typeof row === 'object' && GIFT_ROW_ID.test(String(row.id || '')) ? {
        id: String(row.id).toLowerCase(), key: String(row.key || '').slice(0, 60), card: cardRef(row.card), want: cardRef(row.want),
        status: ['offered', 'accepted', 'declined', 'cancelled', 'expired'].includes(row.status) ? row.status : 'offered',
        from: cleanName(row.from) || 'Hráč', to: cleanName(row.to) || 'Hráč', from_id: String(row.from_id || ''), to_id: String(row.to_id || ''),
        from_avatar: row.from_avatar, from_color: row.from_color, created_at: String(row.created_at || ''), done_at: String(row.done_at || ''),
        payload: row.payload && typeof row.payload === 'object' ? row.payload : null,
        back_key: String(row.back_key || '').slice(0, 60), back_card: cardRef(row.back_card),
        back_payload: row.back_payload && typeof row.back_payload === 'object' ? row.back_payload : null, dup: row.dup === true, kind: 'card'
    } : null);
    const nestCardItems = async (friend) => {
        const rows = await giftCall('nest_card_items', { p_friend: needId(friend) }, 'Karty kamaráda se nepodařilo načíst. Zkus to znovu.');
        return (Array.isArray(rows) ? rows : []).filter(row => row && cardRef(row.card) && row.payload && typeof row.payload === 'object')
            .slice(0, 120).map(row => ({ card: String(row.card), payload: row.payload }));
    };
    const nestCardOffer = async ({ to, key, card, want = '' }) => {
        if (!TRADE_KEY.test(String(key || '')) || !cardRef(card) || (want && !cardRef(want))) throw new SocialError('Neplatná výměna.', 400);
        const row = cleanCardTrade(await giftCall('nest_card_offer', { p_to: needId(to), p_key: key, p_card: card, p_want: want || null }, 'Výměnu karty se nepodařilo nabídnout. Zkus to znovu.'));
        if (!row) throw new SocialError('Výměnu karty se nepodařilo nabídnout. Zkus to znovu.', 500);
        return row;
    };
    const nestCardInbox = async () => {
        const data = (await giftCall('nest_card_inbox', {}, 'Výměny karet se nepodařilo načíst. Zkus to znovu.')) || {};
        const list = (name) => (Array.isArray(data[name]) ? data[name] : []).map(cleanCardTrade).filter(Boolean).slice(0, 200);
        return { in: list('in'), out: list('out'), acc: list('acc'), today: wholeNumber(data.today, 1000), open: wholeNumber(data.open, 1000), limit: wholeNumber(data.limit, 1000) || 3 };
    };
    const nestCardAccept = async ({ id, key, card }) => {
        if (!GIFT_ROW_ID.test(String(id || '')) || !TRADE_KEY.test(String(key || '')) || !cardRef(card)) throw new SocialError('Neplatná výměna.', 400);
        const row = cleanCardTrade(await giftCall('nest_card_accept', { p_id: id, p_key: key, p_card: card }, 'Výměnu karty se nepodařilo přijmout. Zkus to znovu.'));
        if (!row) throw new SocialError('Výměnu karty se nepodařilo přijmout. Zkus to znovu.', 500);
        return row;
    };
    const nestCardClose = async (id) => {
        if (!GIFT_ROW_ID.test(String(id || ''))) throw new SocialError('Neplatná výměna.', 400);
        return cleanCardTrade(await giftCall('nest_card_close', { p_id: id }, 'Zkus to znovu.'));
    };
    // Výměna čehokoliv (oddíl 44, blok 69): balíček { f, i, c, k } za balíček, nebo dárek. Řádek nese give, want a back s náhledy
    const SWAP_STATUS = ['offered', 'accepted', 'declined', 'cancelled', 'expired'];
    const swapSide = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
    const cleanSwap = (row) => (row && typeof row === 'object' && GIFT_ROW_ID.test(String(row.id || '')) ? {
        id: String(row.id).toLowerCase(), key: String(row.key || '').slice(0, 60), give: swapSide(row.give) || {}, want: swapSide(row.want) || {}, back: swapSide(row.back),
        status: SWAP_STATUS.includes(row.status) ? row.status : 'offered',
        from: cleanName(row.from) || 'Hráč', to: cleanName(row.to) || 'Hráč', from_id: String(row.from_id || ''), to_id: String(row.to_id || ''),
        from_avatar: row.from_avatar, from_color: row.from_color, created_at: String(row.created_at || ''), done_at: String(row.done_at || ''),
        dup: row.dup === true, kind: 'swap'
    } : null);
    const nestSwapOffer = async ({ to, key, give, want }) => {
        if (!TRADE_KEY.test(String(key || '')) || !swapSide(give)) throw new SocialError('Neplatná výměna.', 400);
        const row = cleanSwap(await giftCall('nest_swap_offer', { p_to: needId(to), p_key: key, p_give: give, p_want: swapSide(want) || {} }, 'Výměnu se nepodařilo nabídnout. Zkus to znovu.'));
        if (!row) throw new SocialError('Výměnu se nepodařilo nabídnout. Zkus to znovu.', 500);
        return row;
    };
    const nestSwapInbox = async () => {
        const data = (await giftCall('nest_swap_inbox', {}, 'Výměny se nepodařilo načíst. Zkus to znovu.')) || {};
        const list = (name) => (Array.isArray(data[name]) ? data[name] : []).map(cleanSwap).filter(Boolean).slice(0, 200);
        return { in: list('in'), out: list('out'), acc: list('acc'), today: wholeNumber(data.today, 1000), open: wholeNumber(data.open, 1000), limit: wholeNumber(data.limit, 1000) || 3 };
    };
    const nestSwapAccept = async ({ id, back }) => {
        if (!GIFT_ROW_ID.test(String(id || '')) || !swapSide(back)) throw new SocialError('Neplatná výměna.', 400);
        const row = cleanSwap(await giftCall('nest_swap_accept', { p_id: id, p_back: back }, 'Výměnu se nepodařilo přijmout. Zkus to znovu.'));
        if (!row) throw new SocialError('Výměnu se nepodařilo přijmout. Zkus to znovu.', 500);
        return row;
    };
    const nestSwapClose = async (id) => {
        if (!GIFT_ROW_ID.test(String(id || ''))) throw new SocialError('Neplatná výměna.', 400);
        return cleanSwap(await giftCall('nest_swap_close', { p_id: id }, 'Zkus to znovu.'));
    };
    // Burza (oddíl 34, bloky 57 a 58, zatím nenasazené): nabídky všech hráčů (tvorové i karty, pevná cena i dražba), vystavení, koupě,
    // příhoz, stažení, moje nabídky, koupě a příhozy, historie
    const MARKET_STATUS = ['open', 'sold', 'cancelled', 'expired'];
    const MARKET_CLS = ['bezne', 'vzacne', 'super', 'season', 'legend', 'karta'];
    // 'pack' = balíček karet od Mudrlanta (blok 67), 'balicek' = balíček věcí od Mudrlanta (blok 68, i překvapení; vzácnost 'balicek',
    // filtr vzácnosti ho nehledá)
    const MARKET_KIND = ['egg', 'tvor', 'mlady', 'karta', 'pack', 'balicek'];
    const MARKET_ROW_CLS = [...MARKET_CLS, 'balicek'];
    const MARKET_ROLES = ['sold', 'bought', 'won', 'lost', 'back'];
    const MARKET_F_MAX = 1000000;
    const MARKET_N_MAX = 9999;
    const cleanMarketPrice = (raw) => {
        const out = {};
        if (!raw || typeof raw !== 'object') return out;
        if (Number.isInteger(raw.f) && raw.f > 0) out.f = Math.min(raw.f, MARKET_F_MAX);
        if (raw.i && typeof raw.i === 'object') {
            const i = {};
            for (const [id, n] of Object.entries(raw.i).slice(0, 10)) if (/^[a-z-]{1,40}$/.test(id) && Number.isInteger(n) && n > 0) i[id] = Math.min(n, MARKET_N_MAX);
            if (Object.keys(i).length) out.i = i;
        }
        return out;
    };
    const MARKET_CARD_SB = /^((liga|mistr|serie|dnes-serie|zlata)\|[a-z0-9-]{1,40}#[0-4]|burza\|[0-9a-f-]{36}|vymk\|[a-z0-9-]{8,64}#0)$/;
    const cleanMarketCard = (raw) => (!raw || typeof raw !== 'object' ? null
        : typeof raw.sb === 'string' && MARKET_CARD_SB.test(raw.sb) ? { sb: raw.sb }
            : TRADE_CREATURE.test(String(raw.c || '')) && /^[a-z0-9-]{1,40}$/.test(String(raw.s || '')) ? { c: raw.c, s: raw.s } : null);
    const marketTime = (value) => (typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value.slice(0, 40) : '');
    const cleanMarket = (row) => (row && typeof row === 'object' && GIFT_ROW_ID.test(String(row.id || '')) ? {
        id: String(row.id).toLowerCase(), key: String(row.key || '').slice(0, 60), creature: String(row.creature || '').slice(0, 40),
        kind: MARKET_KIND.includes(row.kind) ? row.kind : 'tvor', cls: MARKET_ROW_CLS.includes(row.cls) ? row.cls : 'bezne',
        mode: row.mode === 'auction' ? 'auction' : 'fixed', ends_at: marketTime(row.ends_at),
        bid: wholeNumber(row.bid, MARKET_F_MAX), bids: wholeNumber(row.bids, 100000), leading: row.leading === true, mine: row.mine === true,
        ...(Number.isInteger(row.my_bid) && row.my_bid > 0 ? { my_bid: Math.min(row.my_bid, MARKET_F_MAX) } : {}),
        ...(cleanMarketCard(row.card) ? { card: cleanMarketCard(row.card) } : {}),
        status: MARKET_STATUS.includes(row.status) ? row.status : 'open', price: cleanMarketPrice(row.price),
        payload: row.payload && typeof row.payload === 'object' ? row.payload : null,
        seller: cleanName(row.seller) || 'Hráč', buyer: cleanName(row.buyer) || '', created_at: marketTime(row.created_at), done_at: marketTime(row.done_at),
        dup: row.dup === true,
        // Nabídka Mudrlanta (blok 60): prodávající je hra; pevná cena bez časového omezení (ends_at null, blok 63), dražba do ends_at
        ...(row.system === true ? { system: true } : {}),
        // Verze nabídky (blok 68): úprava Mudrlanta ji zvýší, koupě a příhoz ji posílají (p_rev)
        ...(Number.isInteger(row.rev) && row.rev >= 0 ? { rev: Math.min(row.rev, 1000000) } : {})
    } : null);
    // Hledání a Jen co si můžu dovolit (blok 66, nest-burza-filtr-ui.js queryOf): q + seznamy id (sp, eg, i, k, pt = typy balíčků karet z bloku 67, od bloku 104 všech 12),
    // bs = balíčky překvapení (blok 68), n = slova hledání bez diakritiky pro jméno tvora (blok 68, nejvýš 5 po 16 znacích) a af = zásoba
    // { f, i }; null = bez filtru
    const MARKET_FIND_ID = /^[a-z0-9-]{1,40}(~[a-z0-9-]{1,40})?$/;
    const findWords = (list) => (Array.isArray(list) ? [...new Set(list.filter(w => typeof w === 'string' && /^[a-z0-9]{1,16}$/.test(w)))].slice(0, 5) : []);
    const findIds = (list, max) => (Array.isArray(list) ? [...new Set(list.filter(id => typeof id === 'string' && MARKET_FIND_ID.test(id)))].slice(0, max) : []);
    const cleanMarketFind = (find) => {
        if (!find || typeof find !== 'object') return null;
        const out = {};
        if (find.q === true) Object.assign(out, { q: true, sp: findIds(find.sp, 300), eg: findIds(find.eg, 400), i: findIds(find.i, 300), k: findIds(find.k, 6), pt: findIds(find.pt, 12), ...(find.bs === true ? { bs: true } : {}), ...(findWords(find.n).length ? { n: findWords(find.n) } : {}) });
        // Druh nabídky a styly karet vybrané vzácnosti (blok 70): A ZÁROVEŇ s hledáním
        if (Array.isArray(find.t)) out.t = findIds(find.t, 6).filter(k => MARKET_KIND.includes(k));
        if (Array.isArray(find.ks)) out.ks = findIds(find.ks, 200);
        if (find.af && typeof find.af === 'object') {
            const i = {};
            for (const [id, n] of Object.entries(find.af.i && typeof find.af.i === 'object' ? find.af.i : {}).slice(0, 300)) if (MARKET_FIND_ID.test(id) && Number.isInteger(n) && n > 0) i[id] = Math.min(n, MARKET_F_MAX);
            out.af = { f: wholeNumber(find.af.f, MARKET_F_MAX), i };
        }
        return Object.keys(out).length ? out : null;
    };
    // Databáze bez nest_market_find (starší než blok 66): server vrátí stránku bez filtru a aplikace filtruje jen ji (local). Databáze
    // s nest_market_find, ale bez bloku 70, druh (t) a styly karet (ks) nezná a nevrátí "t": true: i pak filtruje stránku aplikace.
    let marketFindMissing = false;
    const nestMarketList = async ({ cls = '', page = 0, find = null } = {}) => {
        const body = { p_cls: MARKET_CLS.includes(cls) ? cls : null, p_page: Math.max(0, Math.min(1000, Math.floor(Number(page) || 0))) };
        const p = cleanMarketFind(find);
        let data = null;
        if (p && !marketFindMissing) {
            try { data = (await giftCall('nest_market_find', { ...body, p_find: p }, 'Nabídky se nepodařilo načíst. Zkus to znovu.')) || {}; } catch (error) {
                if (!(error instanceof SocialError) || error.status !== 404) throw error;
                marketFindMissing = true;
            }
        }
        const local = Boolean(p) && (!data || (Boolean(p.t || p.ks) && data.t !== true));
        if (!data) data = (await giftCall('nest_market_list', body, 'Nabídky se nepodařilo načíst. Zkus to znovu.')) || {};
        return { rows: (Array.isArray(data.rows) ? data.rows : []).map(cleanMarket).filter(Boolean).slice(0, 20), total: wholeNumber(data.total, 100000), size: wholeNumber(data.size, 100) || 2, ...(local ? { local: true } : {}) };
    };
    const nestMarketMine = async () => {
        const data = (await giftCall('nest_market_mine', {}, 'Burzu se nepodařilo načíst. Zkus to znovu.')) || {};
        const list = (name) => (Array.isArray(data[name]) ? data[name] : []).map(cleanMarket).filter(Boolean).slice(0, 500);
        return { mine: list('mine'), bought: list('bought'), bids: list('bids'), today: wholeNumber(data.today, 1000), open: wholeNumber(data.open, 1000), buys: wholeNumber(data.buys, 1000) };
    };
    // Vystavit tvora ({ creature, kind, cls }) nebo kartu ({ card, kind 'karta' }); mode 'auction' s days 1, 3 nebo 7
    const nestMarketOffer = async ({ key, kind = '', creature = '', card = null, price, cls = '', mode = 'fixed', days = 0 }) => {
        const isCard = kind === 'karta';
        const src = isCard ? cleanMarketCard(card) : null;
        const auction = mode === 'auction';
        if (!TRADE_KEY.test(String(key || '')) || !MARKET_KIND.includes(kind) || kind === 'pack' || kind === 'balicek' || (isCard ? !src : (!TRADE_CREATURE.test(String(creature || '')) || !MARKET_CLS.includes(cls) || cls === 'karta'))
            || (auction && ![1, 3, 7].includes(days))) throw new SocialError('Neplatná nabídka.', 400);
        const row = cleanMarket(await giftCall('nest_market_offer', {
            p_key: key, p_kind: kind, p_creature: isCard ? null : creature, p_card: src, p_price: cleanMarketPrice(price), p_cls: isCard ? null : cls,
            p_mode: auction ? 'auction' : 'fixed', p_days: auction ? days : null
        }, 'Vystavit se nepodařilo. Zkus to znovu.'));
        if (!row) throw new SocialError('Vystavit se nepodařilo. Zkus to znovu.', 500);
        return row;
    };
    // Koupě a příhoz s verzí nabídky, kterou hráč viděl (rev, blok 68): server je odmítne větou „Nabídka se mezitím změnila.“, když ji
    // Mudrlant mezitím upravil. Řádek bez rev (databáze před blokem 68) jde postaru bez p_rev.
    const marketRev = (rev) => (Number.isInteger(rev) && rev >= 0 && rev <= 1000000 ? { p_rev: rev } : {});
    const nestMarketBuy = async (id, rev) => {
        if (!GIFT_ROW_ID.test(String(id || ''))) throw new SocialError('Neplatná nabídka.', 400);
        const row = cleanMarket(await giftCall('nest_market_buy', { p_id: id, ...marketRev(rev) }, 'Koupit se nepodařilo. Zkus to znovu.'));
        if (!row) throw new SocialError('Koupit se nepodařilo. Zkus to znovu.', 500);
        return row;
    };
    const nestMarketBid = async (id, amount, rev) => {
        if (!GIFT_ROW_ID.test(String(id || '')) || !Number.isInteger(amount) || amount <= 0 || amount > MARKET_F_MAX) throw new SocialError('Neplatný příhoz.', 400);
        const row = cleanMarket(await giftCall('nest_market_bid', { p_id: id, p_amount: amount, ...marketRev(rev) }, 'Přihodit se nepodařilo. Zkus to znovu.'));
        if (!row) throw new SocialError('Přihodit se nepodařilo. Zkus to znovu.', 500);
        return row;
    };
    const nestMarketCancel = async (id) => {
        if (!GIFT_ROW_ID.test(String(id || ''))) throw new SocialError('Neplatná nabídka.', 400);
        return cleanMarket(await giftCall('nest_market_cancel', { p_id: id }, 'Stáhnout se nepodařilo. Zkus to znovu.'));
    };
    // Historie burzy: { rows: [{ id, role, at, kind, mode, payload, price, my_bid, who }], total, size }
    const nestMarketHistory = async (page = 0) => {
        const data = (await giftCall('nest_market_history', { p_page: Math.max(0, Math.min(10000, Math.floor(Number(page) || 0))) }, 'Historii se nepodařilo načíst. Zkus to znovu.')) || {};
        const rows = (Array.isArray(data.rows) ? data.rows : []).slice(0, 20).filter(r => r && GIFT_ROW_ID.test(String(r.id || '')) && MARKET_ROLES.includes(r.role)).map(r => ({
            id: String(r.id).toLowerCase(), role: r.role, at: marketTime(r.at), kind: MARKET_KIND.includes(r.kind) ? r.kind : 'tvor', mode: r.mode === 'auction' ? 'auction' : 'fixed',
            payload: r.payload && typeof r.payload === 'object' ? r.payload : null, price: cleanMarketPrice(r.price),
            my_bid: wholeNumber(r.my_bid, MARKET_F_MAX), who: cleanName(r.who) || ''
        }));
        return { rows, total: wholeNumber(data.total, 1000000), size: wholeNumber(data.size, 100) || 4 };
    };
    // Dárek a nabídky od Mudrlanta (blok 60, docs/sovicka/34b-mudrlant.md): jen účet v dev_admins. Obsah (payload) jde na server tak,
    // jak ho správce zadal ({ v: 1, c: tvor } nebo { v: 1, k: karta }); server ho přísně ověří a vrátí českou větu, co je špatně.
    const MUDRLANT_KINDS = ['egg', 'tvor', 'mlady', 'karta'];
    const devMudrlant = async (name, body, fallback, missing = '') => {
        try { return await request('POST', `rpc/${name}`, { body }); } catch (error) {
            if (error instanceof SocialError && error.status === 404) throw new SocialError(missing || 'Dárky od Mudrlanta v databázi chybí: spusť znovu supabase/schema.sql.', 404);
            if (error.status === 401 || error.status === 403 || /dev_admins/.test(String(error.message))) throw new SocialError('Tenhle účet není v dev_admins (návod v docs/SUPABASE.md).', 403);
            if (error instanceof SocialError && error.status < 500 && CZECH_MESSAGE.test(error.message)) throw error;
            throw new SocialError(fallback, error && error.status);
        }
    };
    // Balíček věcí (blok 64) jako dárek i na burzu (blok 68, na burze i jako překvapení "s": 1); balíček karet (blok 67, kind 'pack') jen na burzu
    const mudrlantPayload = (kind, payload, gift = false) => {
        if (!(MUDRLANT_KINDS.includes(kind) || kind === 'balicek' || (!gift && kind === 'pack')) || !payload || typeof payload !== 'object' || Array.isArray(payload) || JSON.stringify(payload).length > 16384) throw new SocialError('Neplatný obsah.', 400);
        return payload;
    };
    const mudrlantNote = (note) => String(note || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    // Dárek od Mudrlanta do účtu to (i vlastního): { to, kind: egg | tvor | mlady | karta | balicek, payload, note, wrap (obal, blok 70),
    // when (schéma 104: den a čas doručení v pražském čase, '' = hned) }; vrací dárek jako ve schránce, naplánovaný i s when a planned.
    // Bez when jde volání bez p_when, takže poslat hned jde i se starší databází
    const devNestGrant = async ({ to, kind, payload, note = '', wrap = 'mudrlant', when = '' }) => {
        if (when && !GIFT_WHEN.test(String(when))) throw new SocialError('Vyber den a čas, kdy má dárek přijít.', 400);
        const body = { p_to: needId(to), p_kind: kind, p_payload: mudrlantPayload(kind, payload, true), p_note: mudrlantNote(note), p_wrap: WRAP_ID.test(String(wrap || '')) ? wrap : 'mudrlant', ...(when ? { p_when: when } : {}) };
        const data = await devMudrlant('dev_nest_grant', body, 'Dárek se nepodařilo poslat. Zkus to znovu.', when ? 'Naplánovat dárek databáze zatím neumí. Pošli ho hned, nebo aktualizuj databázi.' : '');
        const row = cleanGift(data);
        if (!row) throw new SocialError('Dárek se nepodařilo poslat. Zkus to znovu.', 500);
        return { ...row, ...cleanWhen(data) };
    };
    // Úprava nepřijatého dárku (schéma 106): { id, edits (verze, kterou správce upravuje), kind, payload, note, wrap } a u naplánovaného when
    // (den a čas, '' = přijde hned). Bez when čas zůstane. Vrací dárek jako přehled
    const devNestGrantEdit = async ({ id, edits = 0, kind, payload, note = '', wrap = 'mudrlant', when = null }) => {
        if (!GIFT_ROW_ID.test(String(id || ''))) throw new SocialError('Neplatný dárek.', 400);
        if (when && !GIFT_WHEN.test(String(when))) throw new SocialError('Vyber den a čas, kdy má dárek přijít.', 400);
        const body = { p_id: id, p_edits: Number.isInteger(edits) ? edits : 0, p_kind: kind, p_payload: mudrlantPayload(kind, payload, true), p_note: mudrlantNote(note),
            p_wrap: WRAP_ID.test(String(wrap || '')) ? wrap : 'mudrlant', p_when: when === null ? null : String(when) };
        const data = await devMudrlant('dev_nest_grant_edit', body, 'Uložit se nepodařilo. Zkus to znovu.', 'Upravit dárek databáze zatím neumí. Zkus to za chvíli.');
        const row = cleanGift(data);
        if (!row) throw new SocialError('Uložit se nepodařilo. Zkus to znovu.', 500);
        return { ...row, ...cleanWhen(data), ...cleanEdits(data) };
    };
    const devNestGrantCancel = async (id) => {
        if (!GIFT_ROW_ID.test(String(id || ''))) throw new SocialError('Neplatný dárek.', 400);
        return cleanGift(await devMudrlant('dev_nest_grant_cancel', { p_id: id }, 'Dárek se nepodařilo zrušit. Zkus to znovu.'));
    };
    // Nabídka Mudrlanta na burze: { kind, payload, price, mode: fixed | auction, hours 1–336 (0 = server: dražba 72, pevná cena 336), note }
    const devMarketSystemOffer = async ({ kind, payload, price, mode = 'fixed', hours = 0, note = '' }) => {
        const h = Math.floor(Number(hours) || 0);
        if (h < 0 || h > 336) throw new SocialError('Platnost dražby je 1 až 336 hodin.', 400);
        // Pevná cena od Mudrlanta je bez časového omezení (blok 63): platnost se posílá jen u dražby
        const row = cleanMarket(await devMudrlant('dev_market_system_offer', {
            p_kind: kind, p_payload: mudrlantPayload(kind, payload), p_price: cleanMarketPrice(price), p_mode: mode === 'auction' ? 'auction' : 'fixed',
            p_hours: mode === 'auction' && h ? h : null, p_note: mudrlantNote(note)
        }, 'Vystavit se nepodařilo. Zkus to znovu.'));
        if (!row) throw new SocialError('Vystavit se nepodařilo. Zkus to znovu.', 500);
        return row;
    };
    // Úprava vystavené nabídky Mudrlanta (blok 68): { id, rev (verze, kterou správce upravuje), note } a s obsahem navíc { kind, payload,
    // price, mode, hours (jen dražba, 0 = konec zůstane) }; bez obsahu jen poznámka (dražba s příhozem). Vrací nabídku jako přehled.
    const devMarketSystemEdit = async ({ id, rev, kind = '', payload = null, price = null, mode = '', hours = 0, note = '' }) => {
        if (!GIFT_ROW_ID.test(String(id || '')) || !Number.isInteger(rev) || rev < 0) throw new SocialError('Neplatná nabídka.', 400);
        const h = Math.floor(Number(hours) || 0);
        if (h < 0 || h > 336) throw new SocialError('Platnost dražby je 1 až 336 hodin.', 400);
        const content = Boolean(kind);
        const body = { p_id: id, p_rev: rev, p_kind: content ? kind : null, p_payload: content ? mudrlantPayload(kind, payload) : null,
            p_price: content ? cleanMarketPrice(price) : null, p_mode: content ? (mode === 'auction' ? 'auction' : 'fixed') : null,
            p_hours: content && mode === 'auction' && h ? h : null, p_note: mudrlantNote(note) };
        const data = await devMudrlant('dev_market_system_edit', body, 'Uložit se nepodařilo. Zkus to znovu.');
        const row = cleanMarket(data);
        if (!row) throw new SocialError('Uložit se nepodařilo. Zkus to znovu.', 500);
        return { ...row, note: typeof data.note === 'string' ? data.note.slice(0, 200) : '' };
    };
    const devMarketSystemCancel = async (id) => {
        if (!GIFT_ROW_ID.test(String(id || ''))) throw new SocialError('Neplatná nabídka.', 400);
        return cleanMarket(await devMudrlant('dev_market_system_cancel', { p_id: id }, 'Nabídku se nepodařilo zrušit. Zkus to znovu.'));
    };
    // Přehled pro správce: grants (dárky, admin = kdo poslal, naplánované s when a planned jsou nahoře), offers (nabídky, note, admin, buyer, bidder), dnešní počty a limity
    // Přání nových tvorů (blok 113, docs/sovicka/119-prani-tvoru.md): hráč { items: [{ id, text, status }] }, správce řádky podle tvora
    const WISH_STATUS = ['open', 'plan', 'done', 'no'];
    const wishStatus = (value) => (WISH_STATUS.includes(value) ? value : 'open');
    const wishText = (value) => (typeof value === 'string' ? value.slice(0, 40) : '');
    const wishCall = async (name, body, fallback) => {
        try { return await request('POST', `rpc/${name}`, { body }); } catch (error) {
            if (error instanceof SocialError && error.status === 404) throw new SocialError('Přání zatím na serveru nejsou.', 404);
            if (error instanceof SocialError && error.status < 500 && CZECH_MESSAGE.test(error.message)) throw error;
            throw new SocialError(fallback, error && error.status);
        }
    };
    const cleanWishes = (data) => {
        if (!data || !Array.isArray(data.items)) throw new SocialError('Přání se nepodařilo načíst. Zkus to znovu.', 502);
        return { open: data.open !== false, items: data.items.slice(0, 20).filter(row => row && Number.isSafeInteger(row.id) && wishText(row.text)).map(row => ({ id: row.id, text: wishText(row.text), status: wishStatus(row.status) })) };
    };
    const nestWishes = async () => cleanWishes(await wishCall('nest_wishes_mine', {}, 'Přání se nepodařilo načíst. Zkus to znovu.'));
    const nestWishAdd = async (text) => cleanWishes(await wishCall('nest_wish_add', { p_text: String(text || '').slice(0, 40) }, 'Přání se nepodařilo uložit. Zkus to znovu.'));
    const nestWishRemove = async (id) => {
        if (!Number.isSafeInteger(id)) throw new SocialError('Neplatné přání.', 400);
        return cleanWishes(await wishCall('nest_wish_remove', { p_id: id }, 'Přání se nepodařilo smazat. Zkus to znovu.'));
    };
    const cleanWishRows = (rows) => (Array.isArray(rows) ? rows : []).slice(0, 300).filter(row => row && typeof row.key === 'string' && wishText(row.text)).map(row => ({
        key: row.key.slice(0, 60), text: wishText(row.text), n: wholeNumber(row.n, 1000000), status: wishStatus(row.status),
        who: (Array.isArray(row.who) ? row.who : []).slice(0, 20).map(p => ({ id: String((p && p.id) || ''), name: cleanName(p && p.name) || 'Hráč' })).filter(p => p.id)
    }));
    const devNestWishes = async () => cleanWishRows(await devMudrlant('dev_nest_wishes', {}, 'Přání se nepodařilo načíst. Zkus to znovu.'));
    const devNestWishSet = async ({ key, status, from = null, user = null }) => cleanWishRows(await devMudrlant('dev_nest_wish_set', { p_key: String(key), p_status: wishStatus(status), p_from: from, p_user: user }, 'Stav se nepodařilo uložit. Zkus to znovu.'));
    const devNestMudrlant = async () => {
        const data = (await devMudrlant('dev_nest_mudrlant', {}, 'Přehled se nepodařilo načíst. Zkus to znovu.')) || {};
        const name = (row) => cleanName(row && row.admin) || '';
        const limits = data.limits && typeof data.limits === 'object' ? data.limits : {};
        return {
            grants: (Array.isArray(data.grants) ? data.grants : []).slice(0, 200).map(row => { const g = cleanGift(row); return g && { ...g, ...cleanWhen(row), ...cleanEdits(row), status: ['sent', 'claimed', 'declined', 'cancelled'].includes(row.status) ? row.status : 'sent', admin: name(row) }; }).filter(Boolean),
            offers: (Array.isArray(data.offers) ? data.offers : []).slice(0, 100).map(row => { const m = cleanMarket(row); return m && { ...m, note: typeof row.note === 'string' ? row.note.slice(0, 200) : '', admin: name(row), buyer: cleanName(row.buyer) || '', bidder: cleanName(row.bidder) || '',
                // Úpravy (blok 68): kdo naposledy upravil, kdy a kolikrát
                editor: cleanName(row.editor) || '', edited_at: marketTime(row.edited_at), edits: wholeNumber(row.edits, 100000) }; }).filter(Boolean),
            today_grants: wholeNumber(data.today_grants, 1000), today_offers: wholeNumber(data.today_offers, 1000), open_offers: wholeNumber(data.open_offers, 100000),
            limits: { grants_day: wholeNumber(limits.grants_day, 1000), pending: wholeNumber(limits.pending, 1000), offers_day: wholeNumber(limits.offers_day, 1000), offers_open: wholeNumber(limits.offers_open, 100000) }
        };
    };
    // Karetní duel proti lidem (blok 102): smí ho tenhle účet hrát a kdo ho zve. null = databáze ho ještě nemá
    const duelCall = async (name, body, clean = (x) => x) => { try { return clean(await request('POST', `rpc/${name}`, { body })); } catch (error) { if (error.status === 404) return null; throw error; } };
    const duelHome = () => duelCall('duel_home', { p_motor: null });
    // Liga duelu (duel-liga-ui.js): rating a sezóny hráče (bez hráče moje), týdenní žebříček a bilance s jiným hráčem
    const duelLeague = (playerId = null) => duelCall('duel_league', playerId ? { p_player: needId(playerId) } : {});
    const duelWeekly = () => duelCall('duel_weekly_leaderboard', {}, cleanWeekly);
    const duelBalance = (playerId) => duelCall('duel_balance', { p_player: needId(playerId) });
    // Přátelé a žádosti oběma směry; null = databáze přátele nemá
    const friendsList = () => guardSocial(async () => ((await request('POST', 'rpc/friends_list', { body: {} })) || []).map(cleanFriend), null);
    const addFriend = (userId, otherId) => socialCall(() => request('POST', 'friendships', { body: { user_id: userId, friend_id: needId(otherId), status: 'pending' }, prefer: 'return=minimal,resolution=ignore-duplicates' }), 'Žádost se nepodařilo odeslat. Zkus to znovu.');
    const acceptFriend = (userId, otherId) => socialCall(() => request('PATCH', `friendships?user_id=eq.${encodeURIComponent(needId(otherId))}&friend_id=eq.${encodeURIComponent(userId)}`, { body: { status: 'accepted' }, prefer: 'return=minimal' }), 'Přijetí se nepodařilo. Zkus to znovu.');
    const removeFriend = (userId, otherId) => socialCall(() => request('DELETE', `friendships?or=(and(user_id.eq.${encodeURIComponent(userId)},friend_id.eq.${encodeURIComponent(needId(otherId))}),and(user_id.eq.${encodeURIComponent(otherId)},friend_id.eq.${encodeURIComponent(userId)}))`, { prefer: 'return=minimal' }), 'Zrušení se nepodařilo. Zkus to znovu.');
    // Reakce po zápase: target = { challengeId } nebo { matchId }; opakovaná reakce tu první přepíše
    // Základní reakce a ty, které se odemykají (friends.js EXTRA_REACTIONS; server přijme jen odemčenou, blok 32)
    const REACTIONS = ['👍', '🔥', '😅', '🤝', '😮', '🧠', '🦉', '🙌', '🎯', '💪', '🎉', '👑', '🤗'];
    const react = (userId, target, toId, emoji) => socialCall(() => {
        if (!REACTIONS.includes(emoji)) throw new SocialError('Neznámá reakce.', 400);
        const body = { from_id: userId, to_id: needId(toId), emoji, challenge_id: target.challengeId ? parseCode(target.challengeId) || null : null, match_id: target.matchId ? needTournamentId(target.matchId, 'zápas') : null };
        if (!body.challenge_id && !body.match_id) throw new SocialError('Neplatný zápas.', 400);
        return request('POST', 'match_reactions?on_conflict=challenge_id,match_id,from_id', { body, prefer: 'return=minimal,resolution=merge-duplicates' });
    }, 'Reakci se nepodařilo poslat. Zkus to znovu.');
    const cleanReaction = (row) => ({ id: row.id, challenge_id: row.challenge_id || null, match_id: row.match_id || null, from_id: String(row.from_id), to_id: String(row.to_id), emoji: REACTIONS.includes(row.emoji) ? row.emoji : null, created_at: String(row.created_at || '') });
    // Reakce k zápasům (poslané i přijaté); challengeIds = kódy výzev, matchIds = zápasy turnaje
    const reactionsFor = ({ challengeIds = [], matchIds = [] }) => guardSocial(async () => {
        const codes = challengeIds.map(parseCode).filter(Boolean);
        const mids = matchIds.filter(isTournamentId);
        if (!codes.length && !mids.length) return [];
        const filter = codes.length && mids.length ? `or=(challenge_id.in.(${codes.join(',')}),match_id.in.(${mids.join(',')}))` : codes.length ? `challenge_id=in.(${codes.join(',')})` : `match_id=in.(${mids.join(',')})`;
        return ((await request('GET', `match_reactions?${filter}&select=id,challenge_id,match_id,from_id,to_id,emoji,created_at&limit=200`)) || []).map(cleanReaction);
    }, []);
    // Poslední reakce, kterou mi hráč poslal; null = žádná (nebo databáze reakce nemá)
    const lastReactionFrom = (userId, otherId) => guardSocial(async () => {
        const rows = (await request('GET', `match_reactions?from_id=eq.${encodeURIComponent(needId(otherId))}&to_id=eq.${encodeURIComponent(userId)}&select=id,challenge_id,match_id,from_id,to_id,emoji,created_at&order=created_at.desc&limit=1`)) || [];
        return rows[0] ? cleanReaction(rows[0]) : null;
    }, null);
    // Blokování: zablokovaní hráči s profilem; null = databáze bloky nemá
    const blockedPlayers = (userId) => guardSocial(async () => {
        const rows = await withExtras(extras => request('GET', `player_blocks?blocker=eq.${encodeURIComponent(userId)}&select=blocked,created_at,player:profiles!blocked(${profileFields(extras)})&order=created_at.desc&limit=500`)) || [];
        return rows.filter(row => row.player).map(row => ({ id: String(row.blocked), created_at: String(row.created_at || ''), player: row.player }));
    }, null);
    const blockPlayer = (userId, otherId) => socialCall(() => request('POST', 'player_blocks', { body: { blocker: userId, blocked: needId(otherId) }, prefer: 'return=minimal,resolution=ignore-duplicates' }), 'Zablokování se nepodařilo. Zkus to znovu.');
    const unblockPlayer = (userId, otherId) => socialCall(() => request('DELETE', `player_blocks?blocker=eq.${encodeURIComponent(userId)}&blocked=eq.${encodeURIComponent(needId(otherId))}`, { prefer: 'return=minimal' }), 'Odblokování se nepodařilo. Zkus to znovu.');
    // Nahlášení hráče: důvod z REPORT_REASONS, poznámka nejvýš 300 znaků
    const REPORT_REASONS = [
        { id: 'prezdivka', label: 'Nevhodná přezdívka' }, { id: 'obrazek', label: 'Nevhodný obrázek' }, { id: 'jmeno', label: 'Jméno tvora' }, { id: 'podvadeni', label: 'Podvádění' },
        { id: 'obtezovani', label: 'Obtěžování' }, { id: 'jine', label: 'Jiné' }
    ];
    const reportPlayer = (userId, otherId, reason, note = '') => socialCall(() => {
        if (!REPORT_REASONS.some(item => item.id === reason)) throw new SocialError('Vyber důvod nahlášení.', 400);
        const text = String(note || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300);
        return request('POST', 'player_reports', { body: { reporter: userId, reported: needId(otherId), reason, note: text || null }, prefer: 'return=minimal' });
    }, 'Nahlášení se nepodařilo odeslat. Zkus to znovu.');
    // Správce (dev_admins): seznam nahlášení a označení za vyřešené; chyba serveru se předá tak, jak je
    const devReports = async () => {
        try { return ((await request('POST', 'rpc/dev_player_reports', { body: {} })) || []).map(row => ({ ...row, id: Number(row.id), reason: REPORT_REASONS.some(item => item.id === row.reason) ? row.reason : 'jine' })); } catch (error) {
            if (error.status === 404) throw new SocialError('Nahlášení v databázi chybí: spusť znovu supabase/schema.sql.', 404);
            if (error.status === 401 || error.status === 403 || /dev_admins/.test(String(error.message))) throw new SocialError('Tenhle účet není v dev_admins (návod v docs/SUPABASE.md).', 403);
            throw error;
        }
    };
    // Správce: přezdívky a názvy skupin se sprostým slovem uložené dřív, než se hlídaly (od schématu 102, bez něj prázdné)
    const devBadNames = async () => {
        try {
            const data = (await request('POST', 'rpc/dev_spatna_jmena', { body: {} })) || {};
            const list = (rows) => (Array.isArray(rows) ? rows : []).map(row => ({ id: String(row.id), name: String(row.jmeno || ''), owner: String(row.vlastnik || '') }));
            return { nicknames: list(data.prezdivky), groups: list(data.skupiny) };
        } catch (error) { return { nicknames: [], groups: [] }; }
    };
    const devResolveReport = (id) => request('POST', 'rpc/dev_report_resolve', { body: { rid: wholeNumber(id, Number.MAX_SAFE_INTEGER) } });

    // --- Kvíz dne (schéma 7): stav dnešního pokusu, začátek, odpověď po otázkách, pořadí dne a přátel ---
    // Databáze bez funkcí (404): vrací se null a dál se o ně nežádá (aplikace pak hraje jen v zařízení, bez pořadí); jiné chyby se vyhodí
    let quizMissing = false;
    const guardQuiz = async (run) => {
        if (quizMissing) return null;
        try { return await run(); } catch (error) {
            if (error.status === 404) { quizMissing = true; return null; }
            throw error;
        }
    };
    const cleanDay = (value) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null);
    // item = pomůcka do Dobývání za kvíz bez chyby (blok 30, jen u odpovědi, která kvíz dohrála; cleanItemGrant)
    const cleanQuizState = (row) => (row && typeof row === 'object' ? {
        day: cleanDay(row.day), started: Boolean(row.started), answered: wholeNumber(row.answered, 10), correct: wholeNumber(row.correct, 10), score: wholeNumber(row.score, 40),
        time_ms: wholeNumber(row.time_ms, 3000000), bitmap: wholeNumber(row.bitmap, 1023), finished: Boolean(row.finished), streak: wholeNumber(row.streak, 100000), best_streak: wholeNumber(row.best_streak, 100000),
        ...(row.item ? { item: cleanItemGrant(row.item) } : {}),
        // Ankh vzkříšení do Dobývání za milník série Kvízu dne (blok 39)
        ...(row.revive_item ? { revive_item: cleanItemGrant(row.revive_item) } : {})
    } : null);
    const cleanQuizRow = (row) => ({
        rank: wholeNumber(row.rank, 10000000) || 1, id: String(row.id), display_name: String(row.display_name || 'Hráč'), avatar: row.avatar, color: row.color,
        frame: cleanFrame(row.frame), title_pref: cleanTitlePref(row.title_pref), owl: cleanOwl(row.owl), prestige: cleanPrestigeLevel(row.prestige),
        score: wholeNumber(row.score, 40), correct: wholeNumber(row.correct, 10), time_ms: wholeNumber(row.time_ms, 3000000), me: row.me === true
    });
    const dailyQuizState = () => guardQuiz(async () => cleanQuizState(await request('POST', 'rpc/daily_quiz_state', { body: {} })));
    const dailyQuizStart = () => guardQuiz(async () => cleanQuizState(await request('POST', 'rpc/daily_quiz_start', { body: {} })));
    // row = { correct, points, ms, answer?, hints? }: body za správnou 1–4, za špatnou 0, čas na otázku v ms (server ho ověří); text odpovědi
    // a nápovědy pro rozpis (schéma 15) – starší databáze funkci s nimi nezná (404/400), pak se pošle jen základ a podrobnosti už ne
    let quizDetailsMissing = false;
    const dailyQuizAnswer = (day, idx, row) => guardQuiz(async () => {
        const base = { for_day: cleanDay(day), idx: wholeNumber(idx, 9), is_correct: Boolean(row && row.correct), points: row && row.correct ? Math.max(1, wholeNumber(row.points, 4)) : 0, ms: wholeNumber(row && row.ms, 3600000) };
        if (!quizDetailsMissing) {
            const extra = cleanDetails(row);
            try { return cleanQuizState(await request('POST', 'rpc/daily_quiz_answer', { body: { ...base, answer: extra.answer, hints: extra.hints } })); } catch (error) {
                if (error.status !== 400 && error.status !== 404) throw error;
                quizDetailsMissing = true;
            }
        }
        return cleanQuizState(await request('POST', 'rpc/daily_quiz_answer', { body: base }));
    });
    // Odpovědi hráčů z pořadí dne po otázkách ({ [userId]: [...] }); null = databáze rozpis Kvízu dne nezná (starší schéma)
    const dailyQuizDetails = (day, players) => breakdownCall('daily_quiz_details', { for_day: cleanDay(day), players: (players || []).map(String).slice(0, 10) }, 10, 4);
    const dailyQuizBoard = (day = null, top = 50) => guardQuiz(async () => {
        const data = (await request('POST', 'rpc/daily_quiz_board', { body: { for_day: cleanDay(day), top_n: wholeNumber(top, 100) || 50 } })) || {};
        const me = data.me && typeof data.me === 'object' ? { rank: wholeNumber(data.me.rank, 10000000) || 1, score: wholeNumber(data.me.score, 40), correct: wholeNumber(data.me.correct, 10), time_ms: wholeNumber(data.me.time_ms, 3000000), bitmap: wholeNumber(data.me.bitmap, 1023), answered: wholeNumber(data.me.answered, 10) } : null;
        return { day: cleanDay(data.day), total: wholeNumber(data.total, 10000000), top: (Array.isArray(data.top) ? data.top : []).map(cleanQuizRow), me, streak: wholeNumber(data.streak, 100000), best_streak: wholeNumber(data.best_streak, 100000) };
    });
    const dailyQuizFriends = (day = null) => guardQuiz(async () => {
        const data = (await request('POST', 'rpc/daily_quiz_friends', { body: { for_day: cleanDay(day) } })) || {};
        return { day: cleanDay(data.day), friends: wholeNumber(data.friends, 100000), rows: (Array.isArray(data.rows) ? data.rows : []).map(cleanQuizRow) };
    });
    // Moje výsledky Kvízu dne po dnech od from (přehled série, quiz-streak.js): řádky daily_quiz_results čte hráč sám (RLS jen vlastní, schéma 7);
    // null = databáze Kvíz dne nemá (404)
    const dailyQuizHistory = (userId, from) => guardQuiz(async () => {
        const since = cleanDay(from);
        const rows = await request('GET', `daily_quiz_results?user_id=eq.${encodeURIComponent(userId)}${since ? `&day=gte.${since}` : ''}&select=day,answered,correct,score,time_ms,started_at,last_at,finished_at&order=day.asc&limit=400`);
        return (Array.isArray(rows) ? rows : []).filter(row => row && cleanDay(row.day)).map(row => ({
            day: cleanDay(row.day), answered: wholeNumber(row.answered, 10), correct: wholeNumber(row.correct, 10), score: wholeNumber(row.score, 40), time_ms: wholeNumber(row.time_ms, 3000000),
            started_at: typeof row.started_at === 'string' ? row.started_at : null, last_at: typeof row.last_at === 'string' ? row.last_at : null, finished_at: typeof row.finished_at === 'string' ? row.finished_at : null
        }));
    });
    // --- Víkendový kvíz (schéma 73, weekend-quiz.js): stav, začátek, odpověď po otázkách, pořadí víkendu a přátel ---
    // Den pokusu je pátek víkendu (friday); mimo víkend s kvízem vrací stav friday null. Databáze bez funkcí (404): null, hraje se jen v zařízení
    let weekendMissing = false;
    const guardWeekend = async (run) => {
        if (weekendMissing) return null;
        try { return await run(); } catch (error) {
            if (error.status === 404) { weekendMissing = true; return null; }
            throw error;
        }
    };
    const cleanWeekendState = (row) => (row && typeof row === 'object' ? {
        day: cleanDay(row.friday), friday: cleanDay(row.friday), started: Boolean(row.started), answered: wholeNumber(row.answered, 10), correct: wholeNumber(row.correct, 10),
        score: wholeNumber(row.score, 40), time_ms: wholeNumber(row.time_ms, 3000000), bitmap: wholeNumber(row.bitmap, 1023), finished: Boolean(row.finished)
    } : null);
    const weekendQuizState = () => guardWeekend(async () => cleanWeekendState(await request('POST', 'rpc/weekend_quiz_state', { body: {} })));
    const weekendQuizStart = () => guardWeekend(async () => cleanWeekendState(await request('POST', 'rpc/weekend_quiz_start', { body: {} })));
    // row = { correct, points, ms }: body za správnou 1–4, za špatnou 0, čas na otázku v ms (server ho ověří)
    const weekendQuizAnswer = (friday, idx, row) => guardWeekend(async () => cleanWeekendState(await request('POST', 'rpc/weekend_quiz_answer', { body: {
        for_friday: cleanDay(friday), idx: wholeNumber(idx, 9), is_correct: Boolean(row && row.correct), points: row && row.correct ? Math.max(1, wholeNumber(row.points, 4)) : 0, ms: wholeNumber(row && row.ms, 3600000)
    } })));
    const weekendQuizBoard = (friday, top = 50) => guardWeekend(async () => {
        const data = (await request('POST', 'rpc/weekend_quiz_board', { body: { for_friday: cleanDay(friday), top_n: wholeNumber(top, 100) || 50 } })) || {};
        const me = data.me && typeof data.me === 'object' ? { rank: wholeNumber(data.me.rank, 10000000) || 1, score: wholeNumber(data.me.score, 40), correct: wholeNumber(data.me.correct, 10), time_ms: wholeNumber(data.me.time_ms, 3000000), bitmap: wholeNumber(data.me.bitmap, 1023), answered: wholeNumber(data.me.answered, 10) } : null;
        return { friday: cleanDay(data.friday), total: wholeNumber(data.total, 10000000), top: (Array.isArray(data.top) ? data.top : []).map(cleanQuizRow), me };
    });
    const weekendQuizFriends = (friday) => guardWeekend(async () => {
        const data = (await request('POST', 'rpc/weekend_quiz_friends', { body: { for_friday: cleanDay(friday) } })) || {};
        return { friday: cleanDay(data.friday), friends: wholeNumber(data.friends, 100000), rows: (Array.isArray(data.rows) ? data.rows : []).map(cleanQuizRow) };
    });

    // --- Tajemná otázka dne (schéma 19, mystery.js): můj stav, tip, statistiky dne a výsledky přátel ---
    // Databáze bez funkcí (404): vrací se null a dál se o ně nežádá (aplikace hraje jen v zařízení, bez výsledků ostatních); jiné chyby se vyhodí
    let mysteryMissing = false;
    const guardMystery = async (run) => {
        if (mysteryMissing) return null;
        try { return await run(); } catch (error) {
            if (error.status === 404) { mysteryMissing = true; return null; }
            throw error;
        }
    };
    const clockText = (value) => (typeof value === 'string' && /^\d{1,2}:\d{2}$/.test(value) ? value : null);
    const cleanMysteryState = (row) => (row && typeof row === 'object' ? {
        day: cleanDay(row.day), guesses: wholeNumber(row.guesses, 3), solved: row.solved === true, clues: wholeNumber(row.clues, 8), points: wholeNumber(row.points, 10),
        solved_at: clockText(row.solved_at), finished: row.finished === true, clues_now: wholeNumber(row.clues_now, 8)
    } : null);
    const mysteryState = () => guardMystery(async () => cleanMysteryState(await request('POST', 'rpc/mystery_state', { body: {} })));
    // Tip idx (0–2) na dnešní otázku: správně / špatně a kolik nápověd hráč viděl (body počítá server)
    const mysteryGuess = (day, idx, correct, clues) => guardMystery(async () => cleanMysteryState(await request('POST', 'rpc/mystery_guess', {
        body: { for_day: cleanDay(day), idx: wholeNumber(idx, 2), is_correct: Boolean(correct), clues: Math.max(1, wholeNumber(clues, 8)) }
    })));
    const mysteryStats = (day = null) => guardMystery(async () => {
        const data = (await request('POST', 'rpc/mystery_stats', { body: { for_day: cleanDay(day) } })) || {};
        if (data.hidden) return { day: cleanDay(data.day), hidden: true };
        const avg = Number(data.avg_clues);
        // ranked = server umí pořadí dne (schéma 122), rank = moje místo (0 = neuhodl/a jsem)
        return { day: cleanDay(data.day), hidden: false, players: wholeNumber(data.players, 10000000), solved: wholeNumber(data.solved, 10000000), solved_pct: wholeNumber(data.solved_pct, 100),
            ranked: 'rank' in data, rank: wholeNumber(data.rank, 10000000), fastest: clockText(data.fastest), avg_clues: Number.isFinite(avg) && avg > 0 ? Math.round(Math.min(8, avg) * 10) / 10 : null,
            me: data.me && typeof data.me === 'object' ? { solved: data.me.solved === true, clues: wholeNumber(data.me.clues, 8), guesses: wholeNumber(data.me.guesses, 3), points: wholeNumber(data.me.points, 10), solved_at: clockText(data.me.solved_at) } : null };
    });
    const cleanMysteryRow = (row) => ({
        rank: wholeNumber(row.rank, 10000000) || 1, id: String(row.id), display_name: String(row.display_name || 'Hráč'), avatar: row.avatar, color: row.color,
        frame: cleanFrame(row.frame), title_pref: cleanTitlePref(row.title_pref), owl: cleanOwl(row.owl), prestige: cleanPrestigeLevel(row.prestige),
        solved: row.solved === true, clues: wholeNumber(row.clues, 8), guesses: wholeNumber(row.guesses, 3), points: wholeNumber(row.points, 10), solved_at: clockText(row.solved_at), me: row.me === true
    });
    const mysteryFriends = (day = null) => guardMystery(async () => {
        const data = (await request('POST', 'rpc/mystery_friends', { body: { for_day: cleanDay(day) } })) || {};
        if (data.hidden) return { day: cleanDay(data.day), hidden: true, friends: 0, rank: null, rows: [] };
        const rows = (Array.isArray(data.rows) ? data.rows : []).map(cleanMysteryRow);
        return { day: cleanDay(data.day), hidden: false, friends: wholeNumber(data.friends, 100000), rank: wholeNumber(data.rank, 100000) || null, rows };
    });
    // Pořadí dne mezi všemi, kdo uhodli (schéma 122, okno v mystery-poradi.js). Chyba (i chybějící funkce) se jen vyhodí: hru samotnou nevypne
    const mysteryBoard = async (day = null, top = 10) => {
        const data = (await request('POST', 'rpc/mystery_board', { body: { for_day: cleanDay(day), top_n: Math.max(1, wholeNumber(top, 100)) } })) || {};
        if (data.hidden) return { day: cleanDay(data.day), hidden: true };
        const me = data.me && typeof data.me === 'object' ? data.me : null;
        return { day: cleanDay(data.day), hidden: false, players: wholeNumber(data.players, 10000000), solved: wholeNumber(data.solved, 10000000), top: (Array.isArray(data.top) ? data.top : []).map(cleanMysteryRow),
            me: me ? { rank: wholeNumber(me.rank, 10000000) || 1, solved: true, clues: wholeNumber(me.clues, 8), guesses: wholeNumber(me.guesses, 3), points: wholeNumber(me.points, 10), solved_at: clockText(me.solved_at) } : null };
    };
    // --- Boss týdne (schéma 21, boss.js): odeslání dohraného souboje, společná lišta týdne a společný bonus za skončený týden ---
    // Databáze bez funkcí (404): vrací se null a dál se o ně nežádá (aplikace hraje jen v zařízení, bez společné lišty); jiné chyby se vyhodí
    let bossMissing = false;
    const guardBoss = async (run) => {
        if (bossMissing) return null;
        try { return await run(); } catch (error) {
            if (error.status === 404) { bossMissing = true; return null; }
            throw error;
        }
    };
    const cleanWeek = (value) => (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null);
    // item = pomůcka Tah navíc za první výhru v týdnu (blok 30, cleanItemGrant)
    const cleanBossMe = (row) => (row && typeof row === 'object' ? {
        week: cleanWeek(row.week), attempts: wholeNumber(row.attempts, 4), best_damage: wholeNumber(row.best_damage, 1000), defeated: row.defeated === true,
        bonus_claimed: row.bonus_claimed === true, first_win: row.first_win === true, extra: row.extra === true,
        ...(row.item ? { item: cleanItemGrant(row.item) } : {}), ...(row.att_item ? { att_item: cleanItemGrant(row.att_item) } : {}),
        ...(row.win_item ? { win_item: cleanItemGrant(row.win_item) } : {}), ...(row.items ? { items: cleanItems(row.items) } : {})
    } : null);
    // Dohraný souboj: týden (pondělí), idx = kolikátý pokus (0–2), poškození 0–700, výhra; vrátí můj stav týdne s first_win
    const bossSubmit = (week, idx, damage, defeated) => guardBoss(async () => cleanBossMe(await request('POST', 'rpc/boss_submit', {
        body: { for_week: cleanWeek(week), idx: wholeNumber(idx, 3), damage: wholeNumber(damage, 1000), is_defeated: Boolean(defeated) }
    })));
    // Výbava do souboje (blok 49): vybrané pomůcky (nejvýš dvě) se odečtou ze zásoby; vrátí { kinds, already, items }
    const bossEquip = (week, idx, kinds) => guardBoss(async () => {
        const data = (await request('POST', 'rpc/boss_equip', { body: { for_week: cleanWeek(week), idx: wholeNumber(idx, 3), kinds: (Array.isArray(kinds) ? kinds : []).filter(kind => ['double_hit', 'fifty', 'freeze', 'heart', 'free_hint'].includes(kind)).slice(0, 2) } })) || {};
        return { kinds: (Array.isArray(data.kinds) ? data.kinds : []).filter(kind => ['double_hit', 'fifty', 'freeze', 'heart', 'free_hint'].includes(kind)), already: data.already === true, items: cleanItems(data.items) };
    });
    // Další pokus (blok 49): odemkne čtvrtý pokus v týdnu; vrátí můj stav týdne (extra) a zásobu (items)
    const bossUseAttempt = (week) => guardBoss(async () => cleanBossMe(await request('POST', 'rpc/boss_use_attempt', { body: { for_week: cleanWeek(week) } })));
    // Společná lišta týdne (null = běžící týden): hráči, kteří to zkusili, kolik bosse porazilo, splněná polovina, konec týdne a můj stav
    const bossWeekStats = (week = null) => guardBoss(async () => {
        const data = (await request('POST', 'rpc/boss_week_stats', { body: { for_week: cleanWeek(week) } })) || {};
        return { week: cleanWeek(data.week), players: wholeNumber(data.players, 10000000), defeated: wholeNumber(data.defeated, 10000000), defeated_pct: wholeNumber(data.defeated_pct, 100),
            reached: data.reached === true, over: data.over === true, me: cleanBossMe(data.me) };
    });
    // Společný bonus za skončený týden: { xp (kolik si připsat), reached, played, claimed, item (pomůcka Záchrana navíc, blok 37; cleanItemGrant) }
    const bossClaimBonus = (week) => guardBoss(async () => {
        const data = (await request('POST', 'rpc/boss_claim_bonus', { body: { for_week: cleanWeek(week) } })) || {};
        const item = data.item ? cleanItemGrant(data.item) : null;
        return { week: cleanWeek(data.week), xp: Math.min(50, wholeNumber(data.xp, 50)), reached: data.reached === true, played: data.played === true, claimed: data.claimed === true,
            ...(item ? { item } : {}) };
    });
    // --- Řetězovka dne (blok 21 ve schema.sql, chain.js): odeslání výsledku dne a pořadí dne ---
    // Databáze bez funkcí (404): vrací se null a dál se o ně nežádá (hraje se jen v zařízení, bez pořadí); jiné chyby se vyhodí
    let chainMissing = false;
    const guardChain = async (run) => {
        if (chainMissing) return null;
        try { return await run(); } catch (error) {
            if (error.status === 404) { chainMissing = true; return null; }
            throw error;
        }
    };
    // item = pomůcka 50/50 za celý řetěz (blok 30, jen u nově uloženého výsledku; cleanItemGrant), extra = hráč ten den použil Záchranu
    // navíc, rescue_item = Záchrana navíc za milník Řetězovky (blok 37)
    const cleanChainMe = (row) => (row && typeof row === 'object'
        ? { links: wholeNumber(row.links, 7), score: wholeNumber(row.score, 28), rescued: row.rescued === true, rank: wholeNumber(row.rank, 10000000) || null,
            ...(row.extra === true ? { extra: true } : {}), ...(row.item ? { item: cleanItemGrant(row.item) } : {}), ...(row.rescue_item ? { rescue_item: cleanItemGrant(row.rescue_item) } : {}) } : null);
    // Výsledek dne (články, body, Záchrana); server přijme jen první výsledek dne a vrátí ten uložený. Se Záchranou navíc (blok 37) se posílá
    // totéž: že ji hráč ten den použil, ví server sám
    const chainSubmit = (day, links, score, rescued) => guardChain(async () => cleanChainMe(await request('POST', 'rpc/chain_submit', {
        body: { for_day: cleanDay(day), links: wholeNumber(links, 7), score: wholeNumber(score, 28), rescued: Boolean(rescued) }
    })));
    // Pomůcka Záchrana navíc v Řetězovce dne (blok 37): { used, already (téhož dne už použitá), items (zásoba) }. Databáze bez bloku 37 (404):
    // null a dál se o ni nežádá; „Záchranu navíc teď nemáš.“ a jiné zprávy serveru se vyhodí (status 400)
    let chainRescueMissing = false;
    const chainUseRescue = async (day) => {
        if (chainRescueMissing) return null;
        try {
            const data = (await request('POST', 'rpc/chain_use_rescue', { body: { for_day: cleanDay(day) } })) || {};
            return { used: data.used === true, already: data.already === true, items: cleanItems(data.items) };
        } catch (error) {
            if (error.status === 404) { chainRescueMissing = true; return null; }
            if (error instanceof SocialError && error.status < 500 && error.status !== 401 && CZECH_MESSAGE.test(error.message)) throw error;
            throw new SocialError('Záchranu navíc se nepodařilo použít. Zkus to znovu.', error && error.status);
        }
    };
    // Hráči dne, podíl celých řetězů, nejlepší výsledek, moje místo a nejlepší hráči (top)
    const chainDayStats = (day = null) => guardChain(async () => {
        const data = (await request('POST', 'rpc/chain_day_stats', { body: { for_day: cleanDay(day) } })) || {};
        const top = (Array.isArray(data.top) ? data.top : []).filter(row => row && row.id).map(row => ({
            rank: wholeNumber(row.rank, 10000000) || 1, id: String(row.id), display_name: String(row.display_name || 'Hráč'), avatar: row.avatar, color: row.color,
            frame: cleanFrame(row.frame), title_pref: cleanTitlePref(row.title_pref), owl: cleanOwl(row.owl), prestige: cleanPrestigeLevel(row.prestige),
            links: wholeNumber(row.links, 7), score: wholeNumber(row.score, 28), rescued: row.rescued === true, me: row.me === true
        }));
        return { day: cleanDay(data.day), players: wholeNumber(data.players, 10000000), full: wholeNumber(data.full, 10000000), full_pct: wholeNumber(data.full_pct, 100),
            best: wholeNumber(data.best, 28), me: cleanChainMe(data.me), top };
    });
    // Odznaky Řetězovky (blok 36): kolik dní mám v Řetězovce dohraných a kolik celých řetězů bez Záchrany (všechna zařízení, celá historie).
    // Starší databáze bez funkce (404): null a dál se o ni nežádá (odeslání výsledku a pořadí dne tím nevypne)
    let chainCountsMissing = false;
    const chainBadgeCounts = async () => {
        if (chainCountsMissing) return null;
        try {
            const data = (await request('POST', 'rpc/chain_badge_counts', { body: {} })) || {};
            return { days: wholeNumber(data.days, 100000), clean: wholeNumber(data.clean, 100000) };
        } catch (error) {
            if (error.status === 404) { chainCountsMissing = true; return null; }
            throw error;
        }
    };
    // --- Čistý den (blok 92, cisty-den.js, docs/sovicka/77-cisty-den.md): zápis dne s odměnou a čisté dny pro kalendář ---
    // Databáze bez funkcí (starší schéma, 404): null a dál se o ně nežádá; jiné chyby (den mimo okno, nedohraný Kvíz dne) se vyhodí
    let cleanDayMissing = false;
    const guardCleanDay = async (run) => {
        if (cleanDayMissing) return null;
        try { return await run(); } catch (error) {
            if (error.status === 404) { cleanDayMissing = true; return null; }
            throw error;
        }
    };
    // Peříčka dne: 20 / 30 / 40 (blok 92), od bloku 96 10 / 15 / 20 a předměty (i: { id: kusy }) a balíček dne (k)
    const CLEAN_F = [10, 15, 20, 30, 40];
    const CLEAN_ITEMS = ['vetvicky', 'mech', 'vlna', 'vitaminy', 'zlaty-pamlsek', 'teply-kamen', 'lekarnicka', 'pomocnik-babicka-sova', 'ozdoba'];
    const CLEAN_PACKS = ['karty', 'm60', 'm120', 'm360'];
    const cleanCleanItems = (raw) => {
        const out = {};
        if (raw && typeof raw === 'object' && !Array.isArray(raw)) for (const id of CLEAN_ITEMS) { const n = Number(raw[id]); if (Number.isInteger(n) && n >= 1 && n <= 9) out[id] = n; }
        return out;
    };
    const cleanCleanRow = (row) => {
        if (!row || typeof row !== 'object' || !cleanDay(row.d || row.day)) return null;
        const f = Number(row.f !== undefined ? row.f : row.feathers);
        const items = cleanCleanItems(row.i !== undefined ? row.i : row.items);
        const k = row.k !== undefined ? row.k : row.pk;
        return { d: cleanDay(row.d || row.day), f: CLEAN_F.includes(f) ? f : 0, s: wholeNumber(row.s !== undefined ? row.s : row.streak, 100000),
            p: (row.p !== undefined ? row.p : row.pack) === true, ...(Object.keys(items).length ? { i: items } : {}), ...(CLEAN_PACKS.includes(k) ? { k } : {}) };
    };
    // { day, feathers, streak, pack, fresh, items, pk } nebo null (items {} a pk '' u dnů schématu 92)
    const cleanDayClaim = (day) => guardCleanDay(async () => {
        const raw = await request('POST', 'rpc/claim_clean_day', { body: { p_day: cleanDay(day) } });
        const row = cleanCleanRow(raw);
        return row ? { day: row.d, feathers: row.f, streak: row.s, pack: row.p, fresh: raw.fresh === true, items: row.i || {}, pk: row.k || '' } : null;
    });
    // { today, streak, days: [{ d, f, s, p[, i][, k] }] } nebo null
    const cleanDaysList = (from, to) => guardCleanDay(async () => {
        const data = (await request('POST', 'rpc/clean_days_list', { body: { p_from: cleanDay(from), p_to: cleanDay(to) } })) || {};
        return { today: cleanDay(data.today) || '', streak: wholeNumber(data.streak, 100000), days: (Array.isArray(data.days) ? data.days : []).slice(0, 401).map(cleanCleanRow).filter(Boolean) };
    });
    // --- Minihry dne (blok 53, minigame-rank.js): odeslání výsledku a pořadí dne (Všichni / Přátelé) ---
    // game = 'sorting' (value = pokusy, variant = vlastnost dne) | 'puzzle' (value = tahy, variant = 'flag:Q…' / 'outline:Q…')
    // | 'vahy' (blok 87) | 'hadej-co', 'hadej-kde' (blok 90, value z hadej.js rankValue, variant = věc nebo místo dne Q…).
    // Databáze bez funkcí (starší schéma, 404): null a dál se o ně nežádá (srovnání se neukáže); jiné chyby se vyhodí
    let minigameMissing = false;
    const guardMinigame = async (run) => {
        if (minigameMissing) return null;
        try { return await run(); } catch (error) {
            if (error.status === 404) { minigameMissing = true; return null; }
            throw error;
        }
    };
    // Hry a nejvyšší hodnota výsledku (meze jako na serveru: minigame_results_values). Váhy dne (blok 87) a hádanky dne (blok 90) mají
    // hodnotu větší než 2000 a výsledek 0 je platný (dřív se Váhy posílaly jako Řazení s hodnotou oříznutou na 2000 a server je odmítl)
    const MINIGAMES = { sorting: 2000, puzzle: 2000, vahy: 100003999, 'hadej-co': 1999999, 'hadej-kde': 1999999 };
    const cleanGame = (game) => (Object.prototype.hasOwnProperty.call(MINIGAMES, game) ? game : 'sorting');
    const valueMax = (game) => MINIGAMES[cleanGame(game)];
    const hasValue = (value) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
    const cleanMinigameMe = (row, game) => (row && typeof row === 'object' && hasValue(row.value)
        ? { value: wholeNumber(row.value, valueMax(game)), rank: wholeNumber(row.rank, 10000000) || null, variant: typeof row.variant === 'string' ? row.variant.slice(0, 40) : '' } : null);
    const cleanMinigameRow = (row, game) => ({
        rank: wholeNumber(row.rank, 10000000) || 1, id: String(row.id), display_name: String(row.display_name || 'Hráč'), avatar: row.avatar, color: row.color,
        frame: cleanFrame(row.frame), title_pref: cleanTitlePref(row.title_pref), owl: cleanOwl(row.owl), prestige: cleanPrestigeLevel(row.prestige),
        value: wholeNumber(row.value, valueMax(game)), me: row.me === true
    });
    const minigameSubmit = (game, day, value, variant) => guardMinigame(async () => cleanMinigameMe(await request('POST', 'rpc/minigame_submit', {
        body: { p_game: cleanGame(game), for_day: cleanDay(day), p_value: wholeNumber(value, valueMax(game)), p_variant: String(variant || '').slice(0, 40) }
    }), game));
    const minigameBoard = (game, day = null) => guardMinigame(async () => {
        const data = (await request('POST', 'rpc/minigame_board', { body: { p_game: cleanGame(game), for_day: cleanDay(day) } })) || {};
        return { day: cleanDay(data.day), players: wholeNumber(data.players, 10000000), other: wholeNumber(data.other, 10000000), first: wholeNumber(data.first, 10000000),
            first_pct: wholeNumber(data.first_pct, 100), best: hasValue(data.best) ? wholeNumber(data.best, valueMax(game)) : null, me: cleanMinigameMe(data.me, game),
            top: (Array.isArray(data.top) ? data.top : []).filter(row => row && row.id).map(row => cleanMinigameRow(row, game)) };
    });
    const minigameFriends = (game, day = null) => guardMinigame(async () => {
        const data = (await request('POST', 'rpc/minigame_friends', { body: { p_game: cleanGame(game), for_day: cleanDay(day) } })) || {};
        return { day: cleanDay(data.day), friends: wholeNumber(data.friends, 100000), other: wholeNumber(data.other, 100000),
            rows: (Array.isArray(data.rows) ? data.rows : []).filter(row => row && row.id).map(row => cleanMinigameRow(row, game)) };
    });
    // --- Skupiny (schéma 8, groups.js): moje skupiny, detail s pořadím, založení, přidání kódem a správa zakladatelem ---
    // Databáze bez funkcí (404): seznam vrací null (aplikace Skupiny nenabídne) a dál se o ně nežádá; ostatní volání skončí srozumitelnou chybou.
    // Hlášky databáze jsou česky (limit skupin, plná skupina, jen zakladatel…) a předají se dál; jiné chyby nahradí obecný text.
    let groupsMissing = false;
    const GROUPS_MISSING = 'Skupiny zatím nejsou k dispozici (databáze potřebuje nejnovější schema.sql).';
    const groupsCall = async (name, body, fallback) => {
        if (groupsMissing) throw new SocialError(GROUPS_MISSING, 404);
        try { return await request('POST', `rpc/${name}`, { body }); } catch (error) {
            if (error instanceof SocialError && error.status === 404) { groupsMissing = true; throw new SocialError(GROUPS_MISSING, 404); }
            if (error instanceof SocialError && error.status === 401) throw new SocialError('Chybí přihlášení.', 401);
            if (error instanceof SocialError && error.status < 500 && CZECH_MESSAGE.test(error.message)) throw error;
            throw new SocialError(fallback, error && error.status);
        }
    };
    const GROUP_CODE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;
    const needGroup = (value) => { if (!isUuid(value)) throw new SocialError('Neplatná skupina.', 400); return value; };
    const cleanGroupCode = (value) => { const code = String(value || '').toUpperCase().replace(/[\s-]/g, ''); return GROUP_CODE.test(code) ? code : ''; };
    const cleanGroupPlayer = (row) => row && typeof row === 'object' && row.id ? {
        id: String(row.id), display_name: String(row.display_name || 'Hráč'), avatar: row.avatar, color: row.color, frame: cleanFrame(row.frame), title_pref: cleanTitlePref(row.title_pref), owl: cleanOwl(row.owl), prestige: cleanPrestigeLevel(row.prestige)
    } : null;
    const cleanGroup = (row) => row && typeof row === 'object' && isUuid(row.id) ? {
        id: String(row.id), name: String(row.name || 'Skupina').slice(0, 40), icon: typeof row.icon === 'string' ? row.icon.slice(0, 8) : '🦉', code: cleanGroupCode(row.code),
        owner_id: row.owner_id ? String(row.owner_id) : null, is_owner: row.is_owner === true, members: wholeNumber(row.members, 1000),
        played_today: row.played_today === true,
        leader: row.leader ? { ...cleanGroupPlayer(row.leader), score: wholeNumber(row.leader.score, 40), time_ms: wholeNumber(row.leader.time_ms, 3000000), me: row.leader.me === true } : null
    } : null;
    const cleanGroupRow = (row) => ({
        ...cleanGroupPlayer(row), owner: row.owner === true, me: row.me === true, joined_at: row.joined_at ? String(row.joined_at) : null,
        today: row.today && typeof row.today === 'object' ? { score: wholeNumber(row.today.score, 40), correct: wholeNumber(row.today.correct, 10), time_ms: wholeNumber(row.today.time_ms, 3000000) } : null,
        week_score: wholeNumber(row.week_score, 280), week_correct: wholeNumber(row.week_correct, 70), week_time_ms: wholeNumber(row.week_time_ms, 21000000),
        week_days: wholeNumber(row.week_days, 7), week_xp: wholeNumber(row.week_xp, 100000)
    });
    const cleanGroupChallenge = (row) => row && typeof row === 'object' && parseCode(row.id) ? {
        id: parseCode(row.id), topic: String(row.topic || 'mix'), count: wholeNumber(row.count, 20), created_at: row.created_at ? String(row.created_at) : null, creator: cleanGroupPlayer(row.creator),
        results: (Array.isArray(row.results) ? row.results : []).map(item => ({ user_id: String(item.user_id), correct: wholeNumber(item.correct, 20), points: wholeNumber(item.points, 160) }))
    } : null;
    // Moje skupiny s dnešním vedoucím Kvízu dne; null = databáze skupiny nemá
    const myGroups = async () => {
        if (groupsMissing) return null;
        try {
            const rows = await groupsCall('my_groups', {}, 'Skupiny se nepodařilo načíst.');
            return (Array.isArray(rows) ? rows : []).map(cleanGroup).filter(Boolean);
        } catch (error) {
            if (error.status === 404) return null;
            throw error;
        }
    };
    const groupDetail = async (groupId) => {
        const data = await groupsCall('group_detail', { gid: needGroup(groupId) }, 'Skupinu se nepodařilo načíst. Zkontroluj připojení.');
        const group = cleanGroup(data);
        if (!group) throw new SocialError('Skupinu se nepodařilo načíst.', 500);
        return { ...group, day: cleanDay(data.day), week_start: cleanDay(data.week_start), rows: (Array.isArray(data.rows) ? data.rows : []).filter(row => row && row.id).map(cleanGroupRow), challenge: cleanGroupChallenge(data.challenge) };
    };
    const groupCreate = async (name, icon) => cleanGroup(await groupsCall('group_create', { group_name: String(name || '').slice(0, 80), group_icon: String(icon || '') }, 'Skupinu se nepodařilo založit. Zkus to znovu.'));
    // Náhled a přidání kódem: null = skupina s tímhle kódem není
    const groupPreview = async (code) => {
        const clean = cleanGroupCode(code);
        if (!clean) return null;
        const data = await groupsCall('group_preview', { join_code: clean }, 'Skupinu se nepodařilo najít. Zkontroluj připojení.');
        return data && isUuid(data.id) ? { id: String(data.id), name: String(data.name || 'Skupina').slice(0, 40), icon: typeof data.icon === 'string' ? data.icon.slice(0, 8) : '🦉', code: clean, members: wholeNumber(data.members, 1000), owner: cleanGroupPlayer(data.owner), member: data.member === true } : null;
    };
    const groupJoin = async (code) => {
        const clean = cleanGroupCode(code);
        if (!clean) return null;
        return cleanGroup(await groupsCall('group_join', { join_code: clean }, 'Přidání do skupiny se nepodařilo. Zkus to znovu.'));
    };
    const groupLeave = (groupId) => groupsCall('group_leave', { gid: needGroup(groupId) }, 'Skupinu se nepodařilo opustit. Zkus to znovu.');
    const groupUpdate = async (groupId, name, icon) => cleanGroup(await groupsCall('group_update', { gid: needGroup(groupId), group_name: String(name || '').slice(0, 80), group_icon: String(icon || '') }, 'Změnu se nepodařilo uložit. Zkus to znovu.'));
    const groupNewCode = async (groupId) => cleanGroupCode(await groupsCall('group_regenerate_code', { gid: needGroup(groupId) }, 'Nový kód se nepodařilo vytvořit. Zkus to znovu.'));
    const groupRemoveMember = (groupId, memberId) => groupsCall('group_remove_member', { gid: needGroup(groupId), member_id: needId(memberId) }, 'Člena se nepodařilo odebrat. Zkus to znovu.');
    const groupDelete = (groupId) => groupsCall('group_delete', { gid: needGroup(groupId) }, 'Skupinu se nepodařilo smazat. Zkus to znovu.');
    // Výzva skupině: kód výzvy pro kohokoli (createChallenge bez soupeře) se připojí ke skupině
    const groupSetChallenge = (groupId, code) => {
        const clean = parseCode(code);
        if (!clean) throw new SocialError('Neplatná výzva.', 400);
        return groupsCall('group_set_challenge', { gid: needGroup(groupId), challenge_code: clean }, 'Výzvu se nepodařilo poslat skupině. Zkus to znovu.');
    };
    // ===== Jak odpověděli ostatní (schéma 6, answer-stats.js): dávka odpovědí po hře, souhrn tématu, podezřelé otázky pro dev_admins =====
    // Starší databáze bez funkcí (404): odeslání i stažení vrací null a dál se o ně nežádá (po novém načtení stránky se zkusí znovu); jiné chyby se vyhodí.
    let answerStatsMissing = false;
    const answerStatsCall = async (name, body) => {
        if (answerStatsMissing) return null;
        try { return await request('POST', `rpc/${name}`, { body }); } catch (error) {
            if (error.status === 404) { answerStatsMissing = true; return null; }
            throw error;
        }
    };
    // answers = [{ t, q, k, v, c, w? }] z MudrlantAnswerStats (nejvýš 30); vrací počet započtených, null = databáze statistiky neumí
    const submitAnswerStats = async (answers) => {
        const list = (Array.isArray(answers) ? answers : []).slice(0, 30);
        if (!list.length) return 0;
        const counted = await answerStatsCall('answer_stats_submit', { answers: list });
        return counted === null ? null : wholeNumber(counted, 30);
    };
    // Souhrn tématu [[položka, druh, 'c' | 't', zobrazeno, správně], …]; null = databáze statistiky neumí
    const answerStatsTopic = async (topic) => {
        if (!/^[a-z0-9-]{1,24}$/.test(String(topic || ''))) throw new SocialError('Neplatné téma.', 400);
        const rows = await answerStatsCall('answer_stats_topic', { topic_id: topic });
        return rows === null ? null : (Array.isArray(rows) ? rows : []);
    };
    const devSuspiciousQuestions = async () => {
        try { return (await request('POST', 'rpc/dev_suspicious_questions', { body: {} })) || []; } catch (error) {
            if (error.status === 404) throw new SocialError('Statistiky odpovědí v databázi chybí: spusť znovu supabase/schema.sql (verze 6).', 404);
            if (error.status === 401 || error.status === 403 || /dev_admins/.test(String(error.message))) throw new SocialError('Tenhle účet není v dev_admins (návod v docs/SUPABASE.md).', 403);
            throw error;
        }
    };

    // ===== Odměny (schéma 9, rewards.js): věci z Truhly Mudrlanta, ochrany série a diplomy v profiles.rewards =====
    // Sloupec přibyl schématem 9: dokud ho databáze nemá (400), vrací se null a dál se o něj nežádá (po novém načtení se zkusí znovu)
    let rewardsMissing = false;
    const guardRewards = async (run) => {
        if (rewardsMissing) return null;
        try { return await run(); } catch (error) {
            if (error.status === 400 || error.status === 404) { rewardsMissing = true; return null; }
            throw error;
        }
    };
    // { rewards: objekt nebo null } (řádek bez sloupce = null)
    const getRewards = (userId) => guardRewards(async () => {
        const row = ((await request('GET', `profiles?id=eq.${encodeURIComponent(userId)}&select=rewards`)) || [])[0];
        return row ? { rewards: row.rewards && typeof row.rewards === 'object' && !Array.isArray(row.rewards) ? row.rewards : null } : null;
    });
    const saveRewards = (userId, rewards) => guardRewards(async () => {
        await request('PATCH', `profiles?id=eq.${encodeURIComponent(userId)}`, { body: { rewards }, prefer: 'return=minimal' });
        return true;
    });

    // ===== Postup bonusových funkcí (schéma 52, bonus-sync.js): jeden dokument na účet v bonus_progress, zápis jen ke stejné verzi =====
    // Dokud databáze tabulku nebo funkci nemá (starší schéma: 404, případně 400), vrací se null a dál se o ně nežádá (po novém načtení zkusí znovu).
    let bonusMissing = false;
    const guardBonus = async (run) => {
        if (bonusMissing) return null;
        try { return await run(); } catch (error) {
            if (error.status === 400 || error.status === 404) { bonusMissing = true; return null; }
            throw error;
        }
    };
    // { data: objekt (bez řádku prázdný), rev: verze řádku (bez řádku 0) }, nebo null bez tabulky
    const getBonusProgress = (userId) => guardBonus(async () => {
        const row = ((await request('GET', `bonus_progress?user_id=eq.${encodeURIComponent(userId)}&select=data,rev`)) || [])[0];
        const rev = row && Number.isInteger(row.rev) && row.rev >= 0 ? row.rev : 0;
        return { data: row && row.data && typeof row.data === 'object' && !Array.isArray(row.data) ? row.data : {}, rev };
    });
    // Zápis k verzi rev: { rev: nová verze } | { conflict: true } (mezitím zapsalo jiné zařízení) | { tooBig: true } (dokument přes limit
    // serveru, taky 400, ale tabulka existuje) | null (bez funkce v databázi)
    // userId = čí postup to je (zápis jde na účet podle tokenu)
    const saveBonusProgress = (data, rev, userId) => guardBonus(async () => {
        let result = null;
        try { result = await request('POST', 'rpc/bonus_progress_save', { body: { p_data: data, p_rev: rev }, owner: userId }); } catch (error) {
            if (error.status === 400 && /příliš velk/i.test(error.message)) return { tooBig: true };
            throw error;
        }
        return Number.isInteger(result) && result > 0 ? { rev: result } : { conflict: true };
    });

    // ===== Ligové sezóny a vitrína v profilu (schéma 18, league-seasons.js a showcase.js) =====
    // Dokud je databáze nemá (funkce 404, sloupec 400), vrací se null (aplikace sezóny a vitrínu neukáže) a dál se o ně nežádá
    // (po novém načtení stránky se zkusí znovu); jiné chyby (síť) se vyhodí.
    let seasonsMissing = false;
    // Sezóny přihlášeného hráče, nebo cizího (playerId): { month, seasons, best } jak je vrací league_seasons; čistí league-seasons.js
    const leagueSeasons = async (playerId = null) => {
        if (seasonsMissing) return null;
        try {
            const data = await request('POST', 'rpc/league_seasons', { body: playerId ? { player: needId(playerId) } : {} });
            return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
        } catch (error) {
            // Funkce chybí (PostgREST odpoví 404); jiná chyba (síť, špatný hráč) sezóny nevypne
            if (error.status === 404) { seasonsMissing = true; return null; }
            throw error;
        }
    };
    // Položky vitríny: stejný tvar jako showcase.js a showcase_format_ok() v databázi, bez opakování, nejvýš 3
    const SHOWCASE_ENTRY = /^(?:b:[a-z0-9-]{1,40}|d:[a-z0-9-]{1,24}|l:\d{4}-(?:0[1-9]|1[0-2]):(?:bronz|stribro|zlato|platina|diamant|mistr)|t:[a-z0-9-]{1,40}|s:(?:frames|avatars|accessories):[a-z0-9-]{1,30})$/;
    const cleanShowcase = (value) => [...new Set((Array.isArray(value) ? value : []).filter(item => typeof item === 'string' && SHOWCASE_ENTRY.test(item)))].slice(0, 3);
    let showcaseMissing = false;
    // Vitrína hráče (cizího i vlastní); null = databáze vitrínu nemá
    const getShowcase = async (userId) => {
        if (showcaseMissing) return null;
        try {
            const row = ((await request('GET', `profiles?id=eq.${encodeURIComponent(needId(userId))}&select=showcase`)) || [])[0];
            return row ? cleanShowcase(row.showcase) : [];
        } catch (error) {
            if (error.status === 400 || error.status === 404) { showcaseMissing = true; return null; }
            throw error;
        }
    };
    // Uloží moji vitrínu a vrátí, co server přijal (odznak, který v účtu není, nebo sezónu, která nebyla, tiše vyřadí); null = vitrína v databázi není
    const saveShowcase = async (userId, list) => {
        if (showcaseMissing) return null;
        const clean = cleanShowcase(list);
        try {
            const rows = await request('PATCH', `profiles?id=eq.${encodeURIComponent(needId(userId))}&select=showcase`, { body: { showcase: clean }, prefer: 'return=representation' });
            return Array.isArray(rows) && rows[0] ? cleanShowcase(rows[0].showcase) : clean;
        } catch (error) {
            // Tvar čistí cleanShowcase, takže 400 znamená chybějící sloupec (starší schéma)
            if (error.status === 400 || error.status === 404) { showcaseMissing = true; return null; }
            throw error;
        }
    };

    // ===== Dobývání (schéma 21, conquest.js a conquest-ui.js): lobby, založení, přidání, Chci hrát, odchod, stav, tah a odměna =====
    // Databáze bez funkcí (404 PGRST202): srozumitelná chyba a CONQUEST_OFF_MS se o ně nežádá, pak se zkusí znovu (databáze funkci na chvíli
    // nezná i těsně po aktualizaci). Jiná odpověď 404 (brána, výpadek) je jen přechodná chyba. České hlášky databáze (plná hra, obsazená
    // barva, limity, tahy na období) se předají dál, jiné chyby nahradí obecný text.
    const CONQUEST_OFF_MS = 60000;
    const functionMissing = (error) => error instanceof SocialError && error.status === 404 && (error.code === 'PGRST202' || /could not find the function/i.test(error.message));
    const CONQUEST_MISSING = 'Dobývání zatím není k dispozici (databáze potřebuje nejnovější schema.sql).';
    // Části, které přibyly později (part): pozvánky přátel (blok 24), bitvy o území (blok 25) a rychlé hry s dalším kolem (blok 26).
    // Databáze bez nich (404) Dobývání nevypne, jen ta část nejde (chyba se status 404) a chvíli se o ni nežádá. Přibyly i boti (blok 42)
    // a opuštění hry, odebrání hráče a potvrzení odměny (schéma 109).
    const PART_MISSING = {
        invites: 'Pozvánky do Dobývání zatím nejdou (databáze potřebuje nejnovější schema.sql).',
        sieges: 'Bitvy o území zatím nejdou (databáze potřebuje nejnovější schema.sql).',
        rounds: 'Rychlé hry a další kolo zatím nejdou (databáze potřebuje nejnovější schema.sql).',
        items: 'Pomůcky do Dobývání zatím nejdou (databáze potřebuje nejnovější schema.sql).',
        looks: 'Výplně území a vzácné znaky zatím nejdou (databáze potřebuje nejnovější schema.sql).',
        revive: 'Ankh vzkříšení zatím nejde (databáze potřebuje nejnovější schema.sql).',
        bots: 'Boti do Dobývání zatím nejdou (databáze potřebuje nejnovější schema.sql).',
        lobby: 'Tohle zatím nejde (databáze potřebuje nejnovější schema.sql).',
        claims: 'Odměnu zatím nejde potvrdit (databáze potřebuje nejnovější schema.sql).'
    };
    // Do kdy je Dobývání ('conquest') nebo jeho část vypnutá (čas v ms)
    const conquestOffUntil = {};
    const conquestOff = (part) => (conquestOffUntil[part] || 0) > Date.now();
    // Odpověď, která nepřijde do CONQUEST_WAIT_MS (slabý signál), se bere jako výpadek: hráč jinak zůstane u otázky bez možnosti cokoli dělat
    // a conquest-ui.js si pak sám ověří, jestli server tah zapsal
    const CONQUEST_WAIT_MS = 15000;
    const inTime = (work) => { let timer = 0; return Promise.race([work, new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('timeout')), CONQUEST_WAIT_MS); })]).finally(() => clearTimeout(timer)); };
    const conquestCall = async (name, body, fallback, part = null) => {
        if (conquestOff('conquest')) throw new SocialError(CONQUEST_MISSING, 404);
        if (part && conquestOff(part)) throw new SocialError(PART_MISSING[part], 404);
        try { return await inTime(request('POST', `rpc/${name}`, { body })); } catch (error) {
            if (functionMissing(error)) {
                conquestOffUntil[part || 'conquest'] = Date.now() + CONQUEST_OFF_MS;
                throw new SocialError(part ? PART_MISSING[part] : CONQUEST_MISSING, 404);
            }
            if (error instanceof SocialError && error.status === 404) throw new SocialError(fallback, 503);
            if (error instanceof SocialError && error.status === 401) throw new SocialError('Chybí přihlášení.', 401);
            if (error instanceof SocialError && error.status < 500 && CZECH_MESSAGE.test(error.message)) throw error;
            throw new SocialError(fallback, error && error.status);
        }
    };
    const conquestId = (value) => { if (!isUuid(value)) throw new SocialError('Neplatná hra.', 400); return value; };
    const conquestText = (value, max = 24) => String(value || '').slice(0, max);
    // Kolo (blok 26): { period, started_at, ends_at (začátek dalšího kola, nejpozději konec hry), done (všichni dohráli), ready: [id hráčů,
    // kteří chtějí další kolo, i boti], next_at (začátek dalšího kola během odpočtu, jinak null), can_ready (můžu chtít další kolo), last
    // (poslední kolo hry), auto (jen rychlá hra od schématu 129: další kolo začne samo, jakmile všichni dohrají), hold_until (dohrané kolo
    // rychlé hry počká do té doby na vyřazeného s Ankhem) }; bez kola (hra neběží, starší databáze) null
    const conquestRound = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? {
        period: wholeNumber(value.period, 1000000), started_at: value.started_at ? String(value.started_at) : null, ends_at: value.ends_at ? String(value.ends_at) : null,
        done: value.done === true, ready: Array.isArray(value.ready) ? [...new Set(value.ready.filter(isUuid))] : [],
        next_at: value.next_at ? String(value.next_at) : null, can_ready: value.can_ready === true, last: value.last === true,
        // Dohrané poslední kolo čeká na Ankh vyřazeného hráče do tohoto času (schéma 109)
        ...(value.auto === true ? { auto: true } : {}), ...(value.hold_until ? { hold_until: String(value.hold_until) } : {}),
        ...(value.wait_until ? { wait_until: String(value.wait_until) } : {}) } : null);
    // Stav nebo puls běžící hry bez kola = databáze bez bloku 26 (conquestRoundsMissing); s kolem ho databáze zná
    const noteRound = (data) => { if (data && typeof data === 'object' && data.status === 'running') conquestOffUntil.rounds = 'round' in data ? 0 : Infinity; };
    // invited = čekající pozvaní přátelé (blok 24, jen hráčům hry); starší databáze ho nemá. Délka hry: minutes (blok 26, každá hra), hours
    // jen u her na hodiny a dny; round = kolo (jen stav běžící hry)
    // items = moje pomůcky v této hře (blok 30, cleanGameItems; jen stav hry, jinak null)
    const conquestGame = (value) => (value && typeof value === 'object' && isUuid(value.id) ? { ...value, players: Array.isArray(value.players) ? value.players.filter(row => row && row.id) : [],
        invited: Array.isArray(value.invited) ? value.invited.filter(row => row && row.id) : [], round: conquestRound(value.round), items: cleanGameItems(value.items) } : null);
    // Výplně území (vzory) a vzácné znaky (blok 38) a sady hradů (blok 40): { patterns: [id], emblems: [id], castles: [id] (odemčené; databáze
    // bez bloku 40 castles null = bez záložky Hrad), new: [{ kind, item, at }] (ještě neohlášené), stats: { klíč: číslo } (postup) };
    // databáze bez bloku 38 null (nabídka jen barev a základních znaků)
    const LOOK_ID = /^[a-z][a-z-]{1,23}$/;
    const cleanLooks = (value) => {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
        const ids = (list) => [...new Set((Array.isArray(list) ? list : []).filter(id => typeof id === 'string' && LOOK_ID.test(id)))].slice(0, 40);
        const stats = {};
        if (value.stats && typeof value.stats === 'object') for (const [key, count] of Object.entries(value.stats)) if (/^[a-z_0-9]{1,24}$/.test(key)) stats[key] = wholeNumber(count, 1000000);
        return { patterns: ids(value.patterns), emblems: ids(value.emblems), castles: Array.isArray(value.castles) ? ids(value.castles) : null, stats,
            new: (Array.isArray(value.new) ? value.new : []).filter(row => row && ['pattern', 'emblem', 'castle'].includes(row.kind) && typeof row.item === 'string' && LOOK_ID.test(row.item))
                .slice(0, 30).map(row => ({ kind: row.kind, item: row.item, at: row.at ? String(row.at) : null })) };
    };
    const cleanLeft = (value) => (Number.isInteger(value) && value >= 0 ? Math.min(value, 99) : null);
    // { open: [hra], mine: [hra s budget, owners, claimed], items: zásoba pomůcek (blok 30, cleanItems; starší databáze null),
    // looks: vzory a vzácné znaky (blok 38, cleanLooks; starší databáze null). Schéma 109: rewards_left = kolik her s odměnou dnes zbývá
    // (starší databáze null), unclaimed = id dohraných her s nevyzvednutou odměnou, kicked = hry, ze kterých hráče odebral správce lobby
    // za posledních 24 hodin [{ id, map, at }] }
    const conquestLobby = async () => {
        const data = (await conquestCall('conquest_lobby', {}, 'Hry se nepodařilo načíst. Zkontroluj připojení.')) || {};
        return { open: (Array.isArray(data.open) ? data.open : []).map(conquestGame).filter(Boolean), mine: (Array.isArray(data.mine) ? data.mine : []).map(conquestGame).filter(Boolean),
            items: cleanItems(data.items), looks: cleanLooks(data.looks), rewards_left: cleanLeft(data.rewards_left),
            unclaimed: [...new Set((Array.isArray(data.unclaimed) ? data.unclaimed : []).filter(isUuid))].slice(0, 30),
            kicked: (Array.isArray(data.kicked) ? data.kicked : []).filter(row => row && isUuid(row.id) && row.map).slice(0, 10)
                .map(row => ({ id: row.id, map: conquestText(row.map), at: row.at ? String(row.at) : '' })) };
    };
    // Výplň území (vzor) a vzácný znak se posílají jen s databází, která je zná (blok 38): pattern_id jen, když hráč vzor vybral (aplikace
    // ho nabídne jen s looks z lobby), takže starší databáze dostane volání postaru
    const withPattern = (body, pattern) => (pattern ? { ...body, pattern_id: conquestText(pattern) } : body);
    // Sada hradů (blok 40) stejně: castle_id jen vybraná (aplikace ji nabídne jen s looks.castles z lobby)
    const withCastle = (body, castle) => (castle ? { ...body, castle_id: conquestText(castle) } : body);
    // Založení: období (period) 'day' nebo 'hour' s délkou v hodinách (hours), rychlá hra s kolem 'min10' nebo 'min5' s délkou v minutách
    // (minutes, blok 26; jinak null). Databáze bez bloku 26 (404): obyčejná hra se založí postaru (bez minutes), rychlá hra nejde.
    const conquestCreate = async ({ map, players, hours, minutes = null, period, actions, visibility, color, emblem, pattern = null, castle = null }) => {
        const body = withCastle(withPattern({
            map_id: conquestText(map), players: wholeNumber(players, 8), hours: wholeNumber(hours, 168), per: conquestText(period, 8), actions_per: wholeNumber(actions, 10),
            vis: conquestText(visibility, 8), colour: conquestText(color), emblem_id: conquestText(emblem),
            minutes: minutes === null || minutes === undefined || minutes === '' ? null : wholeNumber(minutes, 10080)
        }, pattern), castle);
        const fallback = 'Hru se nepodařilo založit. Zkus to znovu.';
        try { return conquestGame(await conquestCall('conquest_create', body, fallback, 'rounds')); } catch (error) {
            if (!(error instanceof SocialError) || error.status !== 404 || !conquestOff('rounds') || body.minutes !== null) throw error;
            const older = { ...body };
            delete older.minutes;
            return conquestGame(await conquestCall('conquest_create', older, fallback));
        }
    };
    // Přidání: veřejná hra podle id, soukromá kódem; pattern = výplň území (blok 38) nebo null, castle = sada hradů (blok 40) nebo null
    const conquestJoin = async ({ game = null, code = '', color, emblem, pattern = null, castle = null }) => conquestGame(await conquestCall('conquest_join', withCastle(withPattern({
        game: game ? conquestId(game) : null, join_code: conquestText(code, 12), colour: conquestText(color), emblem_id: conquestText(emblem)
    }, pattern), castle), 'Přidat se do hry se nepodařilo. Zkus to znovu.'));
    // Změna vzhledu v lobby; withLooks = databáze zná vzory (blok 38): pak se pattern_id posílá vždy (null = bez vzoru), jinak postaru;
    // withCastles = databáze zná sady hradů (blok 40): castle_id vždy (null = základní hrad)
    const conquestSetLook = async (game, color, emblem, pattern = null, withLooks = false, castle = null, withCastles = false) => conquestGame(await conquestCall('conquest_set_look', {
        game: conquestId(game), colour: conquestText(color), emblem_id: conquestText(emblem), ...(withLooks || pattern ? { pattern_id: pattern ? conquestText(pattern) : null } : {}),
        ...(withCastles || castle ? { castle_id: castle ? conquestText(castle) : null } : {})
    }, 'Barvu a znak se nepodařilo uložit.'));
    // Vzory a vzácné znaky (blok 38): stav (cleanLooks) a ohlášení nových do času upto (čas posledního ukázaného)
    const conquestLooks = async () => cleanLooks(await conquestCall('conquest_looks', {}, 'Vzory se nepodařilo načíst.', 'looks'));
    const conquestLooksSeen = (upto) => conquestCall('conquest_looks_seen', { upto: upto ? String(upto).slice(0, 40) : null }, 'Nepodařilo se.', 'looks');
    const conquestReady = async (game, ready) => conquestGame(await conquestCall('conquest_ready', { game: conquestId(game), is_ready: Boolean(ready) }, 'Nepodařilo se. Zkus to znovu.'));
    const conquestLeave = (game) => conquestCall('conquest_leave', { game: conquestId(game) }, 'Odejít ze hry se nepodařilo. Zkus to znovu.');
    const conquestState = async (game) => {
        const data = await conquestCall('conquest_state', { game: conquestId(game) }, 'Hru se nepodařilo načíst. Zkontroluj připojení.');
        noteRound(data);
        return conquestGame(data);
    };
    // Tah: kind = 'attack' | 'fortify' | 'tower' | 'mine' (stavby, blok 41), correct = odpověď na otázku, source = vlastní území, odkud útok vede
    const conquestMove = async (game, territory, kind, correct, source = null) => conquestGame(await conquestCall('conquest_move', {
        game: conquestId(game), target: conquestText(territory, 16), move_kind: ['fortify', 'tower', 'mine'].includes(kind) ? kind : 'attack', is_correct: Boolean(correct), source: source ? conquestText(source, 16) : null
    }, 'Tah se nepodařilo uložit. Zkontroluj připojení.'));
    // Vývojářští boti v Dobývání (blok 22, jen účet v dev_admins a jen ve hře, kterou sám hraje): boti do lobby, jejich tahy hned, další období
    const devConquest = async (name, body) => {
        try { return await request('POST', `rpc/${name}`, { body }); } catch (error) {
            if (error.status === 404) throw new SocialError('Boti pro Dobývání v databázi chybí: spusť znovu supabase/schema.sql.', 404);
            if (error.status === 401 || error.status === 403 || /dev_admins/.test(String(error.message))) throw new SocialError('Tenhle účet není v dev_admins (návod v docs/SUPABASE.md).', 403);
            throw error;
        }
    };
    const devConquestAddBots = async (game, count) => conquestGame(await devConquest('dev_conquest_add_bots', { game: conquestId(game), how_many: Math.max(1, wholeNumber(count, 7)) }));
    const devConquestBotsPlay = async (game) => wholeNumber(await devConquest('dev_conquest_bots_play', { game: conquestId(game) }), 1000);
    const devConquestNextPeriod = async (game) => conquestGame(await devConquest('dev_conquest_next_period', { game: conquestId(game) }));
    // Boti pro všechny (blok 42): správce lobby (zakladatel, v Rychlé hře kdo je v lobby nejdéle; schéma 43) přidá how_many botů obtížnosti 'easy' (Mudrlátko), 'medium' (Mudrlant) nebo 'hard'
    // (Super Mudrlant) a odebere bota; vrací souhrn hry (plná hra může začít)
    const BOT_LEVELS = ['easy', 'medium', 'hard'];
    const conquestAddBots = async (game, count, level) => conquestGame(await conquestCall('conquest_add_bots', {
        game: conquestId(game), how_many: Math.max(1, wholeNumber(count, 7)), difficulty: BOT_LEVELS.includes(level) ? level : 'medium'
    }, 'Bota se nepodařilo přidat. Zkus to znovu.', 'bots'));
    const conquestRemoveBot = async (game, bot) => {
        if (!isUuid(bot)) throw new SocialError('Neplatný bot.', 400);
        return conquestGame(await conquestCall('conquest_remove_bot', { game: conquestId(game), bot }, 'Bota se nepodařilo odebrat. Zkus to znovu.', 'bots'));
    };
    // Správce lobby odebere hráče, který ještě nechce hrát (schéma 109, can_kick u hráče); vrací souhrn hry
    const conquestKick = async (game, player) => {
        if (!isUuid(player)) throw new SocialError('Neplatný hráč.', 400);
        return conquestGame(await conquestCall('conquest_kick', { game: conquestId(game), player }, 'Hráče se nepodařilo odebrat. Zkus to znovu.', 'lobby'));
    };
    // Vyřazený hráč opustí běžící hru a uvolní si místo (schéma 109, can_quit v souhrnu hry); odměnu případně dostane po konci hry
    const conquestQuit = (game) => conquestCall('conquest_quit', { game: conquestId(game) }, 'Hru se nepodařilo opustit. Zkus to znovu.', 'lobby');
    // item = pomůcka 50/50 za výhru (blok 30, jen s claimed_now; cleanItemGrant); looks = vzory a vzácné znaky po hře (blok 38, cleanLooks);
    // revive_item = Ankh vzkříšení za započítanou hru s body (blok 39). Schéma 109 (confirm: true): dokud aplikace výsledek nepotvrdí
    // (conquestClaimAck), vrací server pořád totéž s klíčem key; reward = dá hra odměnu, reason = proč ne ('limit', 'kratka', 'nic', 'malo'),
    // xp = konečný počet XP, items = pole zisků pomůcek, rewards_left = kolik her s odměnou dnes ještě zbývá. Databáze před schématem 109
    // parametr confirm nezná (404) a pole nepošle: výsledek vydá jednou (claimed_now) a aplikace ho vyplatí postaru
    const claimCall = async (id) => {
        const fallback = 'Výsledek se nepodařilo načíst.';
        try { return await conquestCall('conquest_claim', { game: id, confirm: true }, fallback, 'claims'); } catch (error) {
            if (!(error instanceof SocialError) || error.status !== 404 || !conquestOff('claims')) throw error;
            return conquestCall('conquest_claim', { game: id }, fallback);
        }
    };
    const CLAIM_REASONS = ['limit', 'kratka', 'nic', 'malo'];
    const conquestClaim = async (game) => {
        const data = (await claimCall(conquestId(game))) || {};
        // xp_share (blok 42): kolik procent XP hra s boty dává (starší databáze ho nepošle: 100)
        const share = Number(data.xp_share);
        return { place: wholeNumber(data.place, 8) || null, players: wholeNumber(data.players, 8), score: wholeNumber(data.score, 1000), eligible: data.eligible === true, claimed_now: data.claimed_now === true,
            xp_share: Number.isFinite(share) && share >= 0 && share <= 100 ? Math.round(share) : 100,
            ...(data.item ? { item: cleanItemGrant(data.item) } : {}), ...(data.revive_item ? { revive_item: cleanItemGrant(data.revive_item) } : {}),
            ...(data.looks ? { looks: cleanLooks(data.looks) } : {}),
            ...(typeof data.reward === 'boolean' ? { reward: data.reward, reason: data.reward ? '' : CLAIM_REASONS.includes(data.reason) ? data.reason : 'jina', xp: wholeNumber(data.xp, 1000) } : {}),
            ...(typeof data.key === 'string' && data.key ? { key: data.key.slice(0, 80) } : {}),
            ...(Array.isArray(data.items) ? { items: data.items.map(cleanItemGrant).filter(Boolean) } : {}),
            ...(cleanLeft(data.rewards_left) !== null ? { rewards_left: cleanLeft(data.rewards_left) } : {}) };
    };
    // Potvrzení, že je odměna uložená v zařízení (schéma 109); opakovat jde bez škody
    const conquestClaimAck = (game) => conquestCall('conquest_claim_ack', { game: conquestId(game) }, 'Odměnu se nepodařilo potvrdit.', 'claims');
    // Pozvánky přátel do hry (blok 24): pozvat (vrací souhrn hry s pozvanými), moje čekající pozvánky, odmítnout
    const conquestInvite = async (game, friends) => {
        const ids = [...new Set((Array.isArray(friends) ? friends : []).filter(isUuid))].slice(0, 7);
        if (!ids.length) throw new SocialError('Vyber, koho chceš pozvat.', 400);
        return conquestGame(await conquestCall('conquest_invite', { game: conquestId(game), friends: ids }, 'Pozvánky se nepodařilo poslat. Zkus to znovu.', 'invites'));
    };
    const cleanInviter = (row) => (row && typeof row === 'object' && isUuid(row.id) ? { id: String(row.id), display_name: String(row.display_name || 'Kamarád'), avatar: row.avatar, color: row.color,
        frame: cleanFrame(row.frame), title_pref: cleanTitlePref(row.title_pref), owl: cleanOwl(row.owl), prestige: cleanPrestigeLevel(row.prestige) } : null);
    // [hra s code, invited_by (kdo zve) a invited_at]; databáze bez pozvánek vyhodí chybu se status 404
    const conquestInvitesMine = async () => {
        const data = await conquestCall('conquest_invites_mine', {}, 'Pozvánky se nepodařilo načíst. Zkontroluj připojení.', 'invites');
        return (Array.isArray(data) ? data : []).map(row => {
            const game = conquestGame(row);
            return game ? { ...game, code: conquestText(row.code, 12), invited_by: cleanInviter(row.invited_by), invited_at: row.invited_at ? String(row.invited_at) : null } : null;
        }).filter(Boolean);
    };
    const conquestDeclineInvite = (game) => conquestCall('conquest_decline_invite', { game: conquestId(game) }, 'Pozvánku se nepodařilo odmítnout. Zkus to znovu.', 'invites');

    // Bitvy o území (blok 25): útok začne obléhání, sousedé se přidají, všichni dostanou stejnou otázku a odpověď vyhodnotí server.
    // Databáze bez bloku 25 hlásí chybu se status 404 a conquestSiegesMissing() pak vrací true (aplikace útočí postaru přes conquestMove).
    // Časy (now, joined_at, deadline, join_until, ends_at) jsou serverové: aplikace si z now spočítá posun proti svým hodinám.
    const siegeId = (value) => { if (!isUuid(value)) throw new SocialError('Neplatná bitva.', 400); return value; };
    // Bitva: { id, game, territory, status: 'open' | 'resolved', started_by, started_at, join_until, ends_at, resolved_at, winner, outcome,
    // mine, answered, joined_at, deadline, participants: [hráč s seat, flag_color, emblem, source, joined_at, deadline, answered, me
    // (po vyhodnocení i correct, answer_ms, result, winner, move)], can_join (puls), question/answer/correct_choice/result/move (účastník) }
    const conquestSiege = (value) => (value && typeof value === 'object' && isUuid(value.id)
        ? { ...value, participants: Array.isArray(value.participants) ? value.participants.filter(row => row && row.id) : [] } : null);
    // Otázka k odeslání: kopie bez příznaků správnosti a index správné možnosti (correct, jinak podle příznaku correct u možností).
    // answerItem (na co se otázka ptá) se pošle, jen když není mezi možnostmi (letopočet a odhad ho mají v zadání), jinak by soupeřům
    // prozradil odpověď; null, když otázka nejde poslat (2–8 možností, nejvýš 40 kB jako na serveru)
    const SIEGE_QUESTION_MAX = 40000;
    const siegeQuestion = (question, correct = null) => {
        if (!question || typeof question !== 'object' || !Array.isArray(question.choices)) return null;
        const choices = question.choices;
        const index = correct === null || correct === undefined ? choices.findIndex(choice => choice && choice.correct === true) : Number(correct);
        if (choices.length < 2 || choices.length > 8 || !Number.isInteger(index) || index < 0 || index >= choices.length) return null;
        const strip = (item) => { const copy = { ...item }; delete copy.correct; delete copy.correct_choice; return copy; };
        if (question.answerItem && choices.some(choice => choice && String(choice.label || '').trim() === String(question.answerItem).trim())) { question = { ...question }; delete question.answerItem; }
        const clean = { ...strip(question), choices: choices.map(choice => (choice && typeof choice === 'object' ? strip(choice) : choice)) };
        let size = Infinity;
        try { size = new TextEncoder().encode(JSON.stringify(clean)).length; } catch (error) { return null; }
        return size <= SIEGE_QUESTION_MAX ? { question: clean, correct: index } : null;
    };
    // Začátek obléhání: question = otázka tahu (jak ji sestaví conquest.js; příznaky correct se před odesláním zahodí), correct = index
    // správné možnosti (nepovinné), source = vlastní území, odkud útok vede. Vrací bitvu (účastník) s budget.
    const conquestSiegeBegin = async (game, territory, question, correct = null, source = null) => {
        const prepared = siegeQuestion(question, correct);
        if (!prepared) throw new SocialError('Otázku k bitvě se nepodařilo připravit.', 400);
        return conquestSiege(await conquestCall('conquest_siege_begin', {
            game: conquestId(game), target: conquestText(territory, 16), question: prepared.question, correct: prepared.correct, source: source ? conquestText(source, 16) : null
        }, 'Útok se nepodařilo zahájit. Zkontroluj připojení.', 'sieges'));
    };
    // Přidání do bitvy: vrací bitvu s otázkou (bez správné odpovědi), joined_at, deadline a budget; kdo už v bitvě je, dostane totéž znovu.
    // question = otázka pro bitvu bota, která ji ještě nemá (blok 42, siege.needs_question): pošle se jako u začátku obléhání
    const conquestSiegeJoin = async (siege, source = null, question = null) => {
        const body = { siege: siegeId(siege), source: source ? conquestText(source, 16) : null };
        if (question) {
            const prepared = siegeQuestion(question);
            if (!prepared) throw new SocialError('Otázku k bitvě se nepodařilo připravit.', 400);
            body.question = prepared.question;
            body.correct = prepared.correct;
        }
        return conquestSiege(await conquestCall('conquest_siege_join', body, 'Přidat se do bitvy se nepodařilo. Zkontroluj připojení.', 'sieges'));
    };
    // Odpověď: choice = index možnosti (null = bez odpovědi, třeba po vypršení času). Vrací { correct, status: 'waiting' | 'resolved', late,
    // answer_ms, correct_choice, siege, now } a po vyhodnocení i move (můj tah) a state (stav hry jako conquestState)
    const conquestSiegeAnswer = async (siege, choice) => {
        const pick = Number.isInteger(choice) && choice >= 0 && choice < 8 ? choice : null;
        const data = (await conquestCall('conquest_siege_answer', { siege: siegeId(siege), choice: pick }, 'Odpověď se nepodařilo odeslat. Zkontroluj připojení.', 'sieges')) || {};
        return { ...data, correct: data.correct === true, status: data.status === 'resolved' ? 'resolved' : 'waiting', late: data.late === true,
            answer_ms: Number.isFinite(Number(data.answer_ms)) && data.answer_ms !== null ? Number(data.answer_ms) : null,
            correct_choice: Number.isInteger(data.correct_choice) ? data.correct_choice : null,
            siege: conquestSiege(data.siege), move: data.move && typeof data.move === 'object' ? data.move : null, state: conquestGame(data.state) };
    };
    // Stav bitvy (účastník: i otázka, moje odpověď a po vyhodnocení výsledek); bitvu po termínu server napřed vyhodnotí
    const conquestSiegeStatus = async (siege) => conquestSiege(await conquestCall('conquest_siege_status', { siege: siegeId(siege) }, 'Stav bitvy se nepodařilo načíst. Zkontroluj připojení.', 'sieges'));
    // Puls hry (každé 1,5–3 s): { now, status, ends_at, version (když se změní, načíst conquestState), sieges: otevřené bitvy s can_join,
    // results: moje bitvy vyhodnocené v posledních 2 minutách, round: kolo (blok 26, conquestRound; null, když hra neběží) }
    const conquestPulse = async (game) => {
        const data = (await conquestCall('conquest_pulse', { game: conquestId(game) }, 'Hru se nepodařilo obnovit. Zkontroluj připojení.', 'sieges')) || {};
        noteRound(data);
        return { ...data, version: String(data.version || ''), sieges: (Array.isArray(data.sieges) ? data.sieges : []).map(conquestSiege).filter(Boolean),
            results: (Array.isArray(data.results) ? data.results : []).map(conquestSiege).filter(Boolean), round: conquestRound(data.round) };
    };
    // Chybí v databázi bitvy (blok 25)? Zjistí se až prvním voláním (třeba conquestPulse), do té doby false.
    const conquestSiegesMissing = () => conquestOff('sieges');

    // Chci další kolo (blok 26): až všichni dohráli kolo (round.done), každý hráč může chtít další kolo (ready = true), nebo přestat (false,
    // jen dokud neběží odpočet). Když chtějí všichni, další kolo začne za 5 s (round.next_at). Vrací kolo (conquestRound).
    const conquestRoundReady = async (game, ready = true) => conquestRound(await conquestCall('conquest_round_ready', { game: conquestId(game), ready: ready !== false },
        'Nepodařilo se. Zkus to znovu.', 'rounds'));
    // Chybí v databázi rychlé hry a další kolo (blok 26)? Zjistí se prvním voláním (Chci další kolo, rychlá hra) nebo stavem či pulsem
    // běžící hry bez kola, do té doby false.
    const conquestRoundsMissing = () => conquestOff('rounds');

    // ===== Pomůcky (blok 30, 37 a 39): Tah navíc (nejvýš 1), 50/50 (nejvýš 2) a Ankh vzkříšení (nejvýš 3) do Dobývání, Záchrana navíc (nejvýš 1)
    // do Řetězovky =====
    // Zásoba je na serveru. Zisk za Bosse týdne, Kvíz dne bez chyby, celou Řetězovku, milníky Řetězovky a výhru v Dobývání vrací jejich funkce
    // jako item (rescue_item); Sezónu Mudrlanta, Truhlu Mudrlanta a Zlatou truhlu počítá aplikace a o pomůcku si řekne přes playerItemsClaim.
    // Databáze bez bloku 30 (404): chyba se status 404 a conquestItemsMissing() pak vrací true.
    // Pomůcky do souboje s Bossem týdne (blok 49): double_hit, freeze, heart, free_hint a attempt (Další pokus)
    const BOSS_ITEM_KINDS = ['double_hit', 'freeze', 'heart', 'free_hint', 'attempt'];
    const ITEM_KINDS = ['extra_move', 'fifty', 'chain_rescue', 'revive', ...BOSS_ITEM_KINDS];
    const ITEM_MAX = { extra_move: 1, fifty: 2, chain_rescue: 1, revive: 3, double_hit: 2, freeze: 2, heart: 1, free_hint: 2, attempt: 1 };
    // Zásoba { extra_move, fifty, chain_rescue, revive, max }, nebo null; chain_rescue chybí, když ji databáze nezná (bez bloku 37), revive
    // bez bloku 39
    const cleanItems = (value) => (value && typeof value === 'object' && !Array.isArray(value)
        ? { extra_move: wholeNumber(value.extra_move, ITEM_MAX.extra_move), fifty: wholeNumber(value.fifty, ITEM_MAX.fifty),
            ...(value.chain_rescue !== undefined && value.chain_rescue !== null ? { chain_rescue: wholeNumber(value.chain_rescue, ITEM_MAX.chain_rescue) } : {}),
            ...(value.revive !== undefined && value.revive !== null ? { revive: wholeNumber(value.revive, ITEM_MAX.revive) } : {}),
            ...Object.fromEntries(BOSS_ITEM_KINDS.filter(kind => value[kind] !== undefined && value[kind] !== null).map(kind => [kind, wholeNumber(value[kind], ITEM_MAX[kind])])),
            max: { ...ITEM_MAX } } : null);
    // Pomůcky ve hře: zásoba a v této hře extra_used, fifty_used, can_extra (Tah navíc jde použít teď) a extra_block (proč ne, česky);
    // Ankh vzkříšení (blok 39, jen když ho databáze zná): can_revive, revive_block (proč ne, česky) a revive_used
    const cleanGameItems = (value) => {
        const items = cleanItems(value);
        return items ? { ...items, extra_used: value.extra_used === true, fifty_used: value.fifty_used === true, can_extra: value.can_extra === true,
            extra_block: typeof value.extra_block === 'string' ? value.extra_block.slice(0, 200) : null,
            ...(typeof value.can_revive === 'boolean' ? { can_revive: value.can_revive, revive_block: typeof value.revive_block === 'string' ? value.revive_block.slice(0, 200) : null,
                revive_used: wholeNumber(value.revive_used, 1000) } : {}) } : null;
    };
    // Zisk pomůcky: { kind, granted (přibyla), full (zásoba už byla plná), already (zdroj už jednou započítaný), count, max, lucky (truhla),
    // source a at (milník Řetězovky: 'chain-days' | 'chain-clean' a počet, blok 37) }
    const cleanItemGrant = (value) => (value && typeof value === 'object' && ITEM_KINDS.includes(value.kind) ? {
        kind: value.kind, granted: value.granted === true, full: value.full === true, already: value.already === true,
        count: wholeNumber(value.count, ITEM_MAX[value.kind]), max: ITEM_MAX[value.kind], ...(typeof value.lucky === 'boolean' ? { lucky: value.lucky } : {}),
        ...(['chain-days', 'chain-clean', 'daily-streak'].includes(value.source) ? { source: value.source, at: wholeNumber(value.at, 1000) } : {}) } : null);
    const itemsCall = async (name, body, fallback) => conquestCall(name, body, fallback, 'items');
    // Moje zásoba pomůcek
    const playerItemsMine = async () => cleanItems(await itemsCall('player_items_mine', {}, 'Pomůcky se nepodařilo načíst.'));
    // Pomůcka ze Sezóny Mudrlanta (source 'season', key season:RRRR-MM:5, :12 nebo :15), z Truhly Mudrlanta (source 'chest', key chest:RRRR-Wtt)
    // nebo ze Zlaté truhly (source 'gold', key gold:RRRR-Wtt, blok 37); los dělá server: zisk (cleanItemGrant) a zásoba (items)
    const playerItemsClaim = async (source, key) => {
        const data = (await itemsCall('player_items_claim', { source: conquestText(source, 12), key: conquestText(key, 40) }, 'Pomůcku se nepodařilo vyzvednout.')) || {};
        const grant = cleanItemGrant(data);
        // Truhla Mudrlanta se vzácnou výplní území Duha (blok 38)
        return grant ? { ...grant, items: cleanItems(data.items), ...(data.pattern === 'duha' ? { pattern: 'duha' } : {}) } : null;
    };
    // Tah navíc v běžící hře (jednou za hru, ne v posledním kole): vrací stav hry (conquestState) s used
    const conquestUseExtra = async (game) => conquestGame(await itemsCall('conquest_use_extra', { game: conquestId(game) }, 'Tah navíc se nepodařilo použít. Zkus to znovu.'));
    // 50/50 u otázky (jednou za hru): siege = bitva (server vybere dvě nesprávné možnosti: removed), jinak target = území tahu (možnosti
    // vybere aplikace). Vrací { removed: [i, j] | null, items, fifty_used }
    const conquestUseFifty = async (game, { siege = null, target = null } = {}) => {
        const data = (await itemsCall('conquest_use_fifty', { game: conquestId(game), siege: siege ? siegeId(siege) : null, target: target ? conquestText(target, 16) : null },
            '50/50 se nepodařilo použít. Zkus to znovu.')) || {};
        const removed = Array.isArray(data.removed) ? data.removed.filter(index => Number.isInteger(index) && index >= 0 && index < 8).slice(0, 2) : null;
        return { removed: removed && removed.length === 2 ? removed : null, items: cleanItems(data.items), fifty_used: data.fifty_used === true };
    };
    // Ankh vzkříšení (blok 39) na území target, když hráči nezbylo žádné území: stav hry (conquestState) s used, territory a shield_until
    // (konec ochrany, čas serveru). Databáze bez bloku 39 (404): chyba se status 404
    const conquestUseRevive = async (game, target) => {
        const data = await conquestCall('conquest_use_revive', { game: conquestId(game), target: conquestText(target, 16) }, 'Ankh vzkříšení se nepodařilo použít. Zkus to znovu.', 'revive');
        const state = conquestGame(data);
        return state ? { ...state, used: data.used === 'revive' ? 'revive' : null, territory: typeof data.territory === 'string' ? data.territory.slice(0, 16) : null,
            shield_until: data.shield_until ? String(data.shield_until) : null } : null;
    };
    const conquestItemsMissing = () => conquestOff('items');

    // ===== Motivace (blok 32): prestiž, pozvánky kamarádů a vítězný efekt =====
    // Dokud je databáze nemá (funkce 404, sloupec 400), vrací se null (aplikace je jen nenabídne) a dál se o ně nežádá; jiné chyby se vyhodí.
    // U funkcí (rpc) je 400 chyba ze serveru (např. „Takový kód přítele neexistuje.“), ne chybějící blok: vyhodí se se zprávou serveru.
    let motivaceMissing = false;
    const motivace = async (run, empty = null, { rpc = false } = {}) => {
        if (motivaceMissing) return empty;
        try { return await run(); } catch (error) {
            if (error.status === 404 || (!rpc && error.status === 400)) { motivaceMissing = true; return empty; }
            throw error;
        }
    };
    const cleanPrestige = (row) => (row && Number.isFinite(Number(row.prestige)) ? { prestige: Math.max(0, Math.min(99, Math.floor(Number(row.prestige)))), prestige_xp: Math.max(0, Math.floor(Number(row.prestige_xp) || 0)) } : null);
    // Prestiž hráče (svého i cizího): { prestige, prestige_xp } nebo null
    const getPrestige = (userId) => motivace(async () => cleanPrestige(((await request('GET', `profiles?id=eq.${encodeURIComponent(needId(userId))}&select=prestige,prestige_xp`)) || [])[0]));
    // Přechod do další prestiže (server ověří XP v účtu); vrací { prestige, prestige_xp }, při nedostatku XP SocialError se zprávou serveru
    const prestigeUp = () => motivace(async () => cleanPrestige(await request('POST', 'rpc/prestige_up', { body: {} })), null, { rpc: true });
    // Pozvi kamarády: stav (kód, kdo mě pozval, pozvaní, odměny), použití kódu a vyzvednutí odměn (pole klíčů)
    const referralStatus = () => motivace(() => request('POST', 'rpc/referral_status', { body: {} }), null, { rpc: true });
    const referralJoin = (code) => motivace(() => request('POST', 'rpc/referral_join', { body: { code: String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) } }), null, { rpc: true });
    const referralClaim = () => motivace(async () => { const data = await request('POST', 'rpc/referral_claim', { body: {} }); return Array.isArray(data) ? data.filter(key => typeof key === 'string') : []; }, [], { rpc: true });
    // Vítězný efekt (friends.js VICTORY_EFFECTS): hráčů podle id ({ id: efekt }), uložení vlastního (vrací, co server přijal; null = sloupec chybí)
    const FX = /^[a-z0-9-]{1,24}$/;
    const victoryFx = (ids) => motivace(async () => {
        const list = [...new Set((ids || []).filter(isUuid))].slice(0, 20);
        if (!list.length) return {};
        const rows = (await request('GET', `profiles?id=in.(${list.join(',')})&select=id,victory_fx`)) || [];
        return Object.fromEntries(rows.filter(row => row && isUuid(row.id) && typeof row.victory_fx === 'string' && FX.test(row.victory_fx)).map(row => [row.id, row.victory_fx]));
    }, {});
    const saveVictoryFx = (userId, fx) => motivace(async () => {
        const rows = await request('PATCH', `profiles?id=eq.${encodeURIComponent(needId(userId))}&select=victory_fx`, { body: { victory_fx: typeof fx === 'string' && FX.test(fx) ? fx : null }, prefer: 'return=representation' });
        const row = Array.isArray(rows) ? rows[0] : null;
        return row && typeof row.victory_fx === 'string' ? row.victory_fx : '';
    });

    return { CHALLENGE_BALANCED_MARK, AVATARS, ANIMALS, animalArt, allAvatars, cleanAvatar, cleanColor, customHue, nearestColor, cleanFrame, cleanOwl, saveOwl, cleanTitlePref, cleanPrestigeLevel, saveLook, COLORS, COUNTS, NAME_MAX, SocialError, cleanName, isValidName, newCode, parseCode, getProfile, saveProfile, saveAvatar, createChallenge, getChallenge, getResults, submitResult, myChallenges, searchPlayers, randomOpponent, incomingChallenges, playerStats, getProgress, saveProgress, getRating, getRatingChange, weeklyLeaderboard, getAccepts, saveAccepts,
        tournamentTick, getTournaments, tournamentArchive, tournamentPoll, voteTournamentTheme, ARCHIVE_PAGE, inTournament, devTournament, devClientErrors, isDevAdmin, schemaVersion, reportQuestion, getQuestionReports, deleteQuestionReport, myTerms, acceptTerms, exportMyData, deleteMyAccount, getTournamentEntries, getTournamentMatches, joinTournament, leaveTournament, startTournamentMatch, finishTournamentMatch, myTournamentStats, tournamentNotices, tournamentNoticesSeen,
        challengeProgress, saveChallengeProgress, tournamentAnswers, saveTournamentAnswer, claimTournamentXp, cleanAnswerLabel,
        // Rozpis otázek (schéma 10)
        challengeDetails, tournamentDetails,
        // Zamrzlé otázky (schéma 17)
        claimQuestion, questionSnapshots, dailySnapshots,
        nestWishes, nestWishAdd, nestWishRemove, devNestWishes, devNestWishSet,
        nestGiftSend, nestGiftInbox, nestGiftClaim, nestGiftDecline, devNestGrant, devNestGrantCancel, devNestGrantEdit, devMarketSystemOffer, devMarketSystemEdit, devMarketSystemCancel, devNestMudrlant, nestTradeItems, nestTradeOffer, nestTradeInbox, nestTradeAccept, nestTradeClose, nestCardItems, nestCardOffer, nestCardInbox, nestCardAccept, nestCardClose, nestSwapOffer, nestSwapInbox, nestSwapAccept, nestSwapClose, nestMarketList, nestMarketMine, nestMarketOffer, nestMarketBuy, nestMarketBid, nestMarketCancel, nestMarketHistory,
        touchSeen, duelHome, duelLeague, duelWeekly, duelBalance, friendsList, addFriend, acceptFriend, removeFriend, REACTIONS, react, reactionsFor, lastReactionFrom, blockedPlayers, blockPlayer, unblockPlayer, REPORT_REASONS, reportPlayer, devReports, devBadNames, devResolveReport,
        submitAnswerStats, answerStatsTopic, devSuspiciousQuestions,
        // Kvíz dne (schéma 7)
        dailyQuizState, dailyQuizStart, dailyQuizAnswer, dailyQuizDetails, dailyQuizBoard, dailyQuizFriends, dailyQuizHistory,
        weekendQuizState, weekendQuizStart, weekendQuizAnswer, weekendQuizBoard, weekendQuizFriends,
        mysteryState, mysteryGuess, mysteryStats, mysteryFriends, mysteryBoard,
        // Skupiny (schéma 8)
        myGroups, groupDetail, groupCreate, groupPreview, groupJoin, groupLeave, groupUpdate, groupNewCode, groupRemoveMember, groupDelete, groupSetChallenge,
        // Odměny (schéma 9)
        getRewards, saveRewards,
        // Postup bonusových funkcí (schéma 52)
        getBonusProgress, saveBonusProgress,
        // Ligové sezóny a vitrína (schéma 18)
        leagueSeasons, SHOWCASE_ENTRY, cleanShowcase, getShowcase, saveShowcase,
        // Boss týdne (schéma 21)
        bossSubmit, bossEquip, bossUseAttempt, bossWeekStats, bossClaimBonus,
        // Dobývání (schéma 21)
        conquestLobby, conquestCreate, conquestJoin, conquestSetLook, conquestLooks, conquestLooksSeen, cleanLooks, conquestReady, conquestLeave, conquestState, conquestMove, conquestClaim, conquestClaimAck, conquestKick, conquestQuit,
        // Pozvánky přátel do Dobývání (blok 24)
        conquestInvite, conquestInvitesMine, conquestDeclineInvite,
        // Bitvy o území v Dobývání (blok 25)
        conquestSiegeBegin, conquestSiegeJoin, conquestSiegeAnswer, conquestSiegeStatus, conquestPulse, conquestSiegesMissing,
        // Rychlé hry a další kolo v Dobývání (blok 26)
        conquestRoundReady, conquestRoundsMissing,
        // Pomůcky do Dobývání (blok 30)
        ITEM_MAX, cleanItems, cleanItemGrant, playerItemsMine, playerItemsClaim, conquestUseExtra, conquestUseFifty, conquestUseRevive, conquestItemsMissing,
        // Vývojářští boti v Dobývání (blok 22)
        devConquestAddBots, devConquestBotsPlay, devConquestNextPeriod,
        // Boti pro všechny (blok 42)
        conquestAddBots, conquestRemoveBot,
        // Řetězovka dne (blok 21) a Záchrana navíc (blok 37)
        chainSubmit, chainDayStats, chainBadgeCounts, chainUseRescue, cleanDayClaim, cleanDaysList, minigameSubmit, minigameBoard, minigameFriends,
        // Motivace (blok 32): prestiž, pozvánky kamarádů, vítězný efekt
        getPrestige, prestigeUp, referralStatus, referralJoin, referralClaim, victoryFx, saveVictoryFx };
});

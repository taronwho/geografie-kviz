// Komu patří který klíč v telefonu (docs/sovicka/113-postup-podle-uctu.md). Používá ho postup-ucty.js (střídání účtů), export dat a smazání
// účtu v app.js. Klíč, který tu není, shodí tests/postup-klice.test.js: u každého nového se musí rozhodnout, čí je.
// - SWAP: postup hráče. Při střídání účtů se odloží a vymění. Nový klíč ve SWAP potřebuje i řádek v COPY, když je jen v telefonu,
//   a v PRUNE, když v něm může být číslo účtu.
// - OWN: má vlastní oddělení podle účtu (Hnízdo, duel, počítadla, ochrany série).
// - INSIDE: jeden účet a jeho číslo je uvnitř. MANY: víc účtů v jednom klíči.
// - PHONE: patří telefonu. WAIT: čeká na přihlášení, dostane ho, kdo se přihlásí. TEST: zkouška vývojáře.
// Načítá se v index.html před postup-ucty.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPostupKlice = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const P = 'mudrlant.';
    const names = (text) => text.trim().split(/\s+/).map(name => P + name);
    const OWNER = `${P}postupUcet`;
    const BUNDLE = `${P}ucet.`;
    // Hra bez účtu začatá tlačítkem „Hraje tu někdo jiný“ se střídá jako účet s tímhle číslem
    const GUEST = 'host';
    const SWAP = names(`progress learned passport obor goals week rewards prestige prestige-seen perks tourXp freezeLog
        stats daily dailyQuiz chain boss modes gold statistiky skladacka sorting snack duelXp bonussync
        look lookUcet looks ageSeen avatarColor avatarParts owlAvatar settings session openChallenges finishedChallenges
        mystery weekendQuiz vahy hadej-co hadej-kde mapaHra archiv bossOdpovedi cistyDen answerStats.queue
        review mistakes pulnoc nestLearn nestSklad leagueSeasons conquest conquestFinale conquestAsked conquestInvitesSeen conquestKicked`);
    const OWN = names('hnizdo hnizdoUcet hnizdoUcty ochranaUcty bonusUcty duel duelUcty');
    const PHONE = names(`variant sound reviewOn tutorial tips account news schemaSeen errors cas casRekl history dnesHry hrajDal mapGap
        fakt wiki pohyb misto zvukTurnaj zvukHry conquestZvuky hnizdo-predem duelZarizeni cq.lite mystery-zare nestAlbumBig nestBurzaDruh nestProfileTab nestSpinTip nestPetTip nestUkazatele zazitekRady zazitekLite
        hadejCo.pravidla vahy.pravidla quizSkipIntro tourPromo turnajPripominka startZnovu
        vstup prenos prenosZapis prenosKod prenosMisto prenosZkouska`);
    const WAIT = names('pendingChallenge pendingConquest pendingGroup referral nickPending quizLogin weekendLogin');
    const TEST = names('dev avatarTest faktTest framesTest giftPopupTest newsTest');
    const SIGN = names('auth nav accountDeleted prihlaseni');
    const PREFIX = { [`${P}dev.`]: 'TEST', [`${P}answerStats.topic.`]: 'PHONE', [BUNDLE]: 'OWN' };

    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
    const obj = (value) => (isObject(value) ? value : {});
    const list = (value) => (Array.isArray(value) ? value : []);
    const size = (value) => (isObject(value) ? Object.keys(value).length : 0);

    // Klíč s jedním účtem: kde je v něm jeho číslo
    const INSIDE = Object.fromEntries(Object.entries({
        quizAccount: 'userId', profileSnapshot: 'id', duelLiga: 'u', duelHraje: 'uid', duelRamecky: 'u', giftNotice: 'u', duelUcet: '', duelLide: ''
    }).map(([name, field]) => [P + name, (value) => { const id = field ? obj(value)[field] : value; return typeof id === 'string' ? id : ''; }]));
    // Klíč s víc účty: část účtu id (mine) a co zbude ostatním (rest); null = nic
    const map = {
        mine: (value, id) => (Object.prototype.hasOwnProperty.call(obj(value), id) ? { [id]: value[id] } : null),
        rest: (value, id) => { const { [id]: gone, ...others } = obj(value); return size(others) ? others : null; }
    };
    const ids = {
        mine: (value, id) => (list(value).includes(id) ? [id] : null),
        rest: (value, id) => { const others = list(value).filter(x => x !== id); return others.length ? others : null; }
    };
    const some = (value) => (value.length ? value : null);
    const MANY = Object.fromEntries(Object.entries({
        giftSeen: map, pushOffer: map, tourXpClaim: map, conquestPaid: map, nickAsked: ids, avatarAsked: ids, vstupUcty: map,
        // Vyrovnané sázky: součty podle účtu. Kódy už ukázaných výsledků účet nenesou, zůstávají telefonu
        bets: {
            mine: (value, id) => { const users = map.mine(obj(value).users, id); return users ? { users } : null; },
            rest: (value, id) => { const users = map.rest(obj(value).users, id); const shown = list(obj(value).shown); return users || shown.length ? { ...value, users: users || {} } : null; }
        },
        reports: { mine: (value, id) => some(list(value).filter(row => obj(row).user === id)), rest: (value, id) => some(list(value).filter(row => obj(row).user !== id)) },
        // Otázky výzvy, které čekají na odeslání: { semínko: { data, owner, at } }
        pendingSnapshots: {
            mine: (value, id) => { const rows = Object.entries(obj(value)).filter(([, row]) => obj(row).owner === id); return rows.length ? Object.fromEntries(rows) : null; },
            rest: (value, id) => { const rows = Object.entries(obj(value)).filter(([, row]) => obj(row).owner !== id); return rows.length ? Object.fromEntries(rows) : null; }
        }
    }).map(([name, part]) => [P + name, part]));

    const KIND = {};
    for (const [kind, keys] of Object.entries({ SWAP, OWN: [...OWN, OWNER], PHONE, WAIT, TEST, SIGN, INSIDE: Object.keys(INSIDE), MANY: Object.keys(MANY) })) for (const key of keys) KIND[key] = kind;
    // Druh klíče, '' = neznámý
    const kindOf = (key) => KIND[key] || (Object.entries(PREFIX).find(([prefix]) => key.startsWith(prefix)) || ['', ''])[1];

    // Klíče postupu, ve kterých z doby společného telefonu můžou být i záznamy jiného účtu. drop(účet) = záznam pryč. Vrací hodnotu bez nich,
    // null = nezbylo nic
    const PRUNE = Object.fromEntries(Object.entries({
        dailyQuiz: (value, drop) => (drop(obj(value.attempt).owner) ? { ...value, attempt: null } : value),
        chain: (value, drop) => (drop(obj(value.attempt).owner) ? { ...value, attempt: null } : value),
        boss: (value, drop) => ({
            ...value, open: drop(obj(value.open).owner) ? null : value.open,
            weeks: Object.fromEntries(Object.entries(obj(value.weeks)).map(([week, row]) => [week, { ...obj(row), attempts: list(obj(row).attempts).filter(attempt => !drop(obj(attempt).owner)) }]).filter(([week, row]) => row.attempts.length || !list(obj(value.weeks[week]).attempts).length)),
            claims: Object.fromEntries(Object.entries(obj(value.claims)).filter(([id]) => !drop(id)))
        }),
        session: (value, drop) => (drop(obj(value.challenge).owner) ? null : value),
        openChallenges: (value, drop) => (Array.isArray(value) ? some(value.filter(challenge => !drop(obj(challenge).owner))) : value),
        weekendQuiz: (value, drop) => (drop(obj(value.attempt).owner) ? { ...value, attempt: null } : value),
        cistyDen: (value, drop) => (drop(value.u) ? null : value),
        'answerStats.queue': (value, drop) => (drop(value.user) ? null : value),
        leagueSeasons: (value, drop) => (drop(value.user) ? null : value)
    }).map(([name, prune]) => [P + name, prune]));
    const prune = (key, value, drop) => (PRUNE[key] && value && typeof value === 'object' ? PRUNE[key](value, (id) => typeof id === 'string' && id !== '' && drop(id)) : value);

    // Kdo na telefonu prokazatelně hrál: stopa po hře, ne jen po přihlášení (otázka na přezdívku, nabídka upozornění)
    const players = (read) => {
        const at = (name) => obj(read(name));
        const who = (attempt) => obj(attempt).owner;
        const boss = at('boss');
        const found = [
            ...['bonusUcty', 'ochranaUcty', 'duelUcty', 'hnizdoUcty', 'tourXpClaim', 'conquestPaid'].flatMap(name => Object.keys(at(name))), ...Object.keys(obj(at('bets').users)),
            ...Object.keys(obj(boss.claims)), who(boss.open), ...Object.values(obj(boss.weeks)).flatMap(row => list(obj(row).attempts).map(who)),
            ...['dailyQuiz', 'chain', 'weekendQuiz'].map(name => who(at(name).attempt)), who(at('session').challenge), ...list(read('openChallenges')).map(who), ...Object.values(at('pendingSnapshots')).map(who),
            ...list(read('reports')).map(row => obj(row).user), at('answerStats.queue').user, at('cistyDen').u, at('duelHraje').uid, at('duel').uid
        ];
        return [...new Set(found)].filter(id => typeof id === 'string' && !['', 'to', 'host'].includes(id));
    };

    // --- Kopie pro druhý účet, který na telefonu už hrál (rozhodnutí 2) ---
    // Dostane, co je jen v telefonu. XP, odznaky, sbírky a odměny si vezme ze svého účtu a z oddělených počítadel, pokusy v denních hrách
    // jen vlastní. fresh = XP a snímek týdenních cílů se s účtem ještě nepotkaly (postup-ucty.js)
    const whole = (value) => value;
    const lists = (make) => Object.assign(make, { list: true });
    // Rozehraná výzva účtu id. Bez majitele (starší uložení) můžou pokračovat oba, stejnou výzvu od každého přijme server jednou
    const openFor = (challenge, id) => isObject(challenge) && (!challenge.owner || challenge.owner === id);
    const mineOnly = (attempt, id) => (obj(attempt).owner === id ? attempt : null);
    // Dny denní hry, ve které není napsané, kdo ji hrál. Minulé jsou jen k prohlížení, dostanou je oba. Dnešek patří tomu, čí je postup:
    // druhý účet si ho zahraje sám a výsledek ani neodeslaný tip prvního se pod ním neodešle. Bez známého dneška se nekopíruje nic
    const before = (value, today) => Object.fromEntries(Object.entries(obj(value)).filter(([day]) => day < today));
    // Hra s jedním pokusem denně a jeho majitelem. Dnešek hotový cizím pokusem se nekopíruje. Víkendový kvíz má den = pátek a trvá do neděle
    const attempts = (from = day => day) => (value, id, read, today) => {
        const attempt = mineOnly(value.attempt, id);
        return { ...value, attempt, days: attempt ? obj(value.days) : before(value.days, from(today)) };
    };
    const friday = (today) => { const at = Date.parse(today); return Number.isFinite(at) ? new Date(at - 2 * 86400000).toISOString().slice(0, 10) : ''; };
    // Váhy a Hádej: bez dnešního stropu XP a bez rozehrané hry dne prvního
    const minigame = (value, id, read, today) => ({ ...value, day: '', xp: 0, daily: before(value.daily, today), play: obj(value.play).mode === 'daily' ? null : value.play || null });
    const COPY = {
        progress: (value) => ({ xp: 0, badges: {}, counters: obj(obj(value).counters), fresh: true }),
        // Kolik nových položek hráč tenhle týden poznal, zůstane: poznané položky přijdou z účtu a snímek se o ně posune
        goals: (value, id, read) => {
            const known = Object.values(obj(read('learned'))).reduce((sum, items) => sum + list(items).length, 0);
            const was = obj(obj(value).snapshot);
            return { ...value, snapshot: { ...was, learned: Math.min(0, (Number.isFinite(was.learned) ? was.learned : known) - known) }, fresh: true };
        },
        stats: whole, daily: whole, modes: whole, gold: whole, week: whole, freezeLog: whole, looks: whole, ageSeen: whole, avatarParts: whole, settings: whole, tourXp: whole,
        dailyQuiz: attempts(), chain: attempts(), weekendQuiz: attempts(friday),
        boss: (value, id) => ({
            ...value, open: mineOnly(value.open, id), claims: map.mine(value.claims, id) || {},
            weeks: Object.fromEntries(Object.entries(obj(value.weeks)).map(([week, row]) => [week, { ...row, attempts: list(obj(row).attempts).filter(attempt => mineOnly(attempt, id)) }]).filter(([, row]) => row.attempts.length))
        }),
        // Rámeček, titul a sova titulu jsou v profilu účtu, odtud by se do něj zapsaly cizí
        look: (value) => { const { frame, title, pose, ...rest } = value; return rest; },
        duelXp: (value) => ({ paid: list(value.paid) }),
        session: (value, id) => (openFor(value.challenge, id) ? value : null),
        openChallenges: lists((value, id) => some(value.filter(challenge => openFor(challenge, id)))),
        finishedChallenges: whole,
        // Tajemná otázka: rounds jsou zadání dnů, stejná pro všechny
        mystery: (value, id, read, today) => ({ ...value, days: before(value.days, today) }),
        vahy: minigame, 'hadej-co': minigame, 'hadej-kde': minigame, mapaHra: whole,
        archiv: (value) => ({ ...value, xp: {} }),
        // Odpovědi ze soubojů s bossem jsou podle čísla pokusu, čí byl, ví boss
        bossOdpovedi: (value, id, read) => {
            const boss = obj(read('boss'));
            const tries = [...list(obj(obj(boss.weeks)[value.week]).attempts), obj(boss.open)].filter(attempt => mineOnly(attempt, id)).map(attempt => String(attempt.n));
            const own = Object.entries(obj(value.attempts)).filter(([n]) => tries.includes(n));
            return own.length ? { ...value, attempts: Object.fromEntries(own) } : null;
        },
        cistyDen: (value, id) => (value.u === id ? value : null),
        'answerStats.queue': (value, id) => (value.user === id ? value : null),
        review: whole, mistakes: whole, pulnoc: whole, nestLearn: whole, nestSklad: whole,
        // Nejlepší liga jen vlastní: ta zapamatovaná může být z druhého účtu, v odpovědi serveru je ta pravá
        leagueSeasons: (value, id) => (value.user === id ? { ...value, best: obj(obj(value.data).best).league || null, bestMonth: obj(obj(value.data).best).month || null, own: 1 } : null),
        conquest: whole, conquestFinale: whole, conquestAsked: whole, conquestInvitesSeen: whole, conquestKicked: whole
    };
    // read(jméno bez předpony) = hodnota v telefonu, today = dnešní den ('' = neznámý). Vrací { klíč: hodnota }
    const copy = (read, id, today = '') => {
        const out = {};
        for (const [name, make] of Object.entries(COPY)) {
            const value = read(name);
            if (value === null || value === undefined) continue;
            // Poškozenou hodnotu nemá smysl kopírovat, chybějící si každá část aplikace založí sama
            if (make !== whole && !(make.list ? Array.isArray(value) : isObject(value))) continue;
            const own = make(value, id, read, today);
            if (own !== null) out[P + name] = own;
        }
        if (!out[`${P}progress`]) out[`${P}progress`] = COPY.progress({});
        if (!out[`${P}goals`]) out[`${P}goals`] = { fresh: true };
        return out;
    };
    // Účet, který je na telefonu poprvé
    const blank = () => ({ [`${P}progress`]: COPY.progress({}), [`${P}goals`]: { fresh: true } });

    // --- Spojení dvou postupů jednoho hráče ---
    // mine = balíček účtu, other = co se k němu přidá. sum = hrálo se zvlášť (host a účet), počty se sečtou. Jinak jsou to dvě kopie s
    // částí her společnou (hrálo se ve starší verzi aplikace) a platí větší číslo. Nikdy nic neubere: množiny se sjednotí, u rozporu platí mine
    const RECORD = /best|streak|run$|^top$/i;
    const num = (value) => (Number.isFinite(value) ? value : 0);
    const join2 = (mine, other, add) => {
        if (mine === undefined || mine === null) return other;
        if (other === undefined || other === null) return mine;
        if (typeof mine === 'number' && typeof other === 'number') return add ? mine + other : Math.max(mine, other);
        if (typeof mine === 'boolean' && typeof other === 'boolean') return mine || other;
        if (Array.isArray(mine) && Array.isArray(other)) { const have = new Set(mine.map(item => JSON.stringify(item))); return [...mine, ...other.filter(item => !have.has(JSON.stringify(item)))]; }
        if (isObject(mine) && isObject(other)) {
            const out = { ...mine };
            for (const [key, value] of Object.entries(other)) if (key !== '__proto__') out[key] = join2(mine[key], value, add && key !== 'v' && !RECORD.test(key));
            return out;
        }
        return mine;
    };
    const joinCounters = (mine, other, add) => ({ ...join2(obj(mine), obj(other), add), lastDay: [obj(mine).lastDay, obj(other).lastDay].filter(day => typeof day === 'string').sort().pop() || '' });
    // Denní strop { day, xp… }: novější den, ve stejný den dohromady
    const byDay = (keys) => (mine, other, add) => {
        const all = join2(mine, other, add);
        const [a, b] = [String(mine.day || ''), String(other.day || '')];
        if (a !== b) for (const key of ['day', ...keys]) { const from = a > b ? mine : other; if (from[key] === undefined) delete all[key]; else all[key] = from[key]; }
        return all;
    };
    const days = (mine, other) => ({ ...mine, days: { ...obj(other.days), ...obj(mine.days) } });
    const newerAttempt = (mine, other) => ({ ...days(mine, other), attempt: mine.attempt && !(obj(other.attempt).day > mine.attempt.day) ? mine.attempt : other.attempt || mine.attempt || null });
    // Minihra dne: výsledek každého dne platí jeden
    const joinGame = (mine, other, add) => ({ ...byDay(['xp'])(mine, other, add), daily: { ...obj(other.daily), ...obj(mine.daily) }, play: mine.play || other.play || null, last: mine.last || other.last });
    const sameOwner = (field, make) => (mine, other) => (mine[field] === other[field] ? make(mine, other) : mine);
    const over = (mine, other) => ({ ...obj(other), ...obj(mine) });
    const JOIN = {
        progress: (mine, other, add) => ({ ...mine, xp: Math.max(num(mine.xp), num(other.xp)), badges: { ...obj(other.badges), ...obj(mine.badges) }, counters: joinCounters(mine.counters, other.counters, add) }),
        stats: (mine, other, add) => ({
            ...mine, practice: join2(obj(mine.practice), obj(other.practice), add),
            daily: Object.fromEntries([...new Set([...Object.keys(obj(other.daily)), ...Object.keys(obj(mine.daily))])].map(topic => [topic, { ...obj(obj(other.daily)[topic]), ...obj(obj(mine.daily)[topic]) }]))
        }),
        daily: (mine, other) => { const out = { ...mine }; for (const [topic, row] of Object.entries(other)) if (!out[topic] || String(obj(row).date) > String(obj(out[topic]).date)) out[topic] = row; return out; },
        week: (mine, other, add) => ({ ...mine, days: join2(obj(mine.days), obj(other.days), add) }),
        modes: byDay(['xp', 'bonus']),
        gold: (mine, other, add) => ({ ...join2(mine, other, add), since: mine.since, last: [mine.last, other.last].map(day => String(day || '')).sort().pop() }),
        dailyQuiz: newerAttempt,
        chain: newerAttempt,
        boss: (mine, other) => {
            const weeks = { ...obj(other.weeks) };
            for (const [week, row] of Object.entries(obj(mine.weeks))) weeks[week] = weeks[week] ? { ...weeks[week], ...row, attempts: join2(list(row.attempts), list(weeks[week].attempts)), xp: Boolean(row.xp || weeks[week].xp) } : row;
            const emblems = { ...obj(other.emblems) };
            for (const [id, week] of Object.entries(obj(mine.emblems))) emblems[id] = emblems[id] && emblems[id] < week ? emblems[id] : week;
            return { ...mine, weeks, emblems, claims: { ...obj(other.claims), ...obj(mine.claims) }, open: mine.open || other.open || null };
        },
        prestige: (mine, other) => (num(other.n) > num(mine.n) ? other : mine),
        freezeLog: (mine, other) => (Array.isArray(mine) && Array.isArray(other) ? join2(mine, other).sort((a, b) => num(obj(a).at) - num(obj(b).at)) : mine),
        session: (mine, other) => (num(other.timestamp) > num(mine.timestamp) ? other : mine),
        // Tatáž výzva na obou stranách: platí ta s víc odpověďmi. Přidané jsou novější, aplikace nabízí poslední
        openChallenges: (mine, other) => {
            if (!Array.isArray(mine) || !Array.isArray(other)) return mine;
            const code = (c) => (obj(obj(c).tournament).mid ? `t:${c.tournament.mid}` : `c:${obj(c).code}`);
            const done = (c) => list(obj(c).results).length;
            const out = mine.map(c => other.filter(x => code(x) === code(c)).reduce((best, x) => (done(x) > done(best) ? x : best), c));
            return [...out, ...other.filter(x => !mine.some(c => code(c) === code(x)))].slice(-6);
        },
        finishedChallenges: (mine, other) => (Array.isArray(mine) && Array.isArray(other) ? [...new Set([...mine, ...other])].slice(-60) : mine),
        // Tipy jednoho dne se nemíchají, server má jen jedny: platí mine, když v ní nějaké jsou
        mystery: (mine, other) => {
            const days = { ...obj(other.days), ...obj(mine.days) };
            for (const [day, entry] of Object.entries(obj(other.days))) if (list(obj(entry).tips).length && !list(obj(days[day]).tips).length) days[day] = entry;
            return { ...mine, days, rounds: { ...obj(other.rounds), ...obj(mine.rounds) } };
        },
        weekendQuiz: newerAttempt, vahy: joinGame, 'hadej-co': joinGame, 'hadej-kde': joinGame,
        // Na mapě: lepší rekord (podle podílu bodů, mapa-hra.js) a rozehraná výprava z téhle strany
        mapaHra: (mine, other, add) => {
            const share = (state) => num(obj(state.best).points) / (num(obj(state.best).max) || 1);
            return { ...mine, best: share(other) > share(mine) ? other.best : mine.best || other.best || null, games: add ? num(mine.games) + num(other.games) : Math.max(num(mine.games), num(other.games)),
                ...(mine.play ? {} : { play: other.play || null, open: other.open || null }) };
        },
        archiv: (mine, other, add) => ({
            ...mine, xp: byDay(['games'])(obj(mine.xp), obj(other.xp), add),
            days: Object.fromEntries([...new Set([...Object.keys(obj(other.days)), ...Object.keys(obj(mine.days))])].map(day => [day, over(obj(mine.days)[day], obj(other.days)[day])]))
        }),
        bossOdpovedi: (mine, other) => (mine.week === other.week ? { ...mine, attempts: over(mine.attempts, other.attempts) } : String(other.week) > String(mine.week) ? other : mine),
        // Den potvrzený serverem má přednost před dnem, který na zápis čeká
        cistyDen: sameOwner('u', (mine, other) => ({ ...mine, seen: [mine.seen, other.seen].map(day => String(day || '')).sort().pop(), days: Object.fromEntries(Object.entries(over(mine.days, other.days)).map(([day, row]) => [day, obj(row).srv ? row : obj(other.days)[day] || row])) })),
        'answerStats.queue': sameOwner('user', (mine, other) => ({ ...mine, list: join2(list(mine.list), list(other.list)) })),
        review: (mine, other) => {
            if (!Array.isArray(mine) || !Array.isArray(other)) return mine;
            const id = (card) => `${obj(card).topic}:${obj(card).q}`;
            const have = new Set(mine.map(id));
            return [...other.filter(card => !have.has(id(card))), ...mine];
        },
        mistakes: join2, nestLearn: join2, nestSklad: join2, conquestFinale: join2, conquestKicked: join2, conquest: over, conquestInvitesSeen: over,
        pulnoc: (mine, other, add) => {
            const all = join2(mine, other, add);
            for (const [year, row] of Object.entries(obj(all.seasons))) if (isObject(row)) row.xp = Math.max(num(obj(obj(mine.seasons)[year]).xp), num(obj(obj(other.seasons)[year]).xp));
            // Rozehraná hra jde vcelku, dvě se nemíchají
            const bezi = obj(mine).bezi || obj(other).bezi;
            if (isObject(all)) { if (bezi) all.bezi = bezi; else delete all.bezi; }
            return all;
        },
        // Paměť otázek jedné hry v Dobývání: platí novější, co už bylo zodpovězené, se neztratí
        conquestAsked: (mine, other) => {
            const out = over(mine, other);
            for (const [id, row] of Object.entries(mine)) if (isObject(row) && isObject(other[id])) { const last = num(other[id].t) > num(row.t) ? other[id] : row; out[id] = { ...last, a: join2(list(row.a), list(other[id].a)) }; }
            return out;
        },
        perks: join2, tourXp: join2, looks: join2, ageSeen: (mine, other) => Math.max(mine, other), avatarParts: over
    };
    // Snímek týdenních cílů: počítadla i poznané položky se spojením změní, splněný díl cíle ale zůstane, jaký hráč měl (sečtený z obou)
    const metric = (counters, learned) => ({ ...counters, learned });
    const joinGoals = (mine, other, metrics, add) => {
        const week = [mine, other].map(state => String(obj(state).week || '')).sort().pop();
        const live = [[mine, metrics.mine], [other, metrics.other]].filter(([state]) => obj(state).week === week && isObject(state.snapshot));
        if (!week || !live.length) return mine || other;
        const [main] = live[0];
        const at = (joined, pick) => {
            const out = {};
            for (const [key, value] of Object.entries(joined)) {
                if (typeof value !== 'number') continue;
                const done = live.map(([state, now]) => Math.max(0, num(pick(now)[key]) - num(pick(state.snapshot)[key])));
                out[key] = value - (add ? done.reduce((sum, n) => sum + n, 0) : Math.max(...done));
            }
            return out;
        };
        const snapshot = { ...at(metrics.joined, x => obj(x)), topics: at(obj(metrics.joined.topics), x => obj(obj(x).topics)) };
        const fresh = live.some(([state]) => state.fresh);
        return { ...main, snapshot, claimed: join2(list(main.claimed), live.flatMap(([state]) => list(state.claimed))), bonus: live.some(([state]) => state.bonus === true), ...(fresh ? { fresh } : {}) };
    };
    const countOf = (learned) => Object.values(obj(learned)).reduce((sum, items) => sum + list(items).length, 0);
    // mine, other = { klíč: hodnota }. bonus = spojení počítadel a sbírek (bonus-sync.js join), rewards = spojení odměn (rewards.js merge);
    // obojí jen s add, při dvou kopiích platí mine (sbírky a odměny jsou v účtu)
    const join = (mine, other, { add = false, bonus = null, rewards = null } = {}) => {
        const at = (from, name) => { const value = from[P + name]; return value === undefined ? null : value; };
        const out = { ...mine };
        for (const [key, value] of Object.entries(other)) {
            const name = key.slice(P.length);
            if (out[key] === undefined || out[key] === null) { if (add || COPY[name]) out[key] = value; continue; }
            if (JOIN[name] && typeof out[key] === typeof value && isObject(out[key]) === isObject(value)) out[key] = JOIN[name](out[key], value, add);
        }
        if (add && rewards && at(mine, 'rewards') && at(other, 'rewards')) {
            // Začátek sezóny je v XP: posune se o tolik, o kolik je po spojení XP víc (season.js shift), jinak by se XP druhé strany do sezóny počítalo
            const xpOf = (from) => num(obj(at(from, 'progress')).xp);
            out[`${P}rewards`] = { ...rewards(at(mine, 'rewards'), at(other, 'rewards'), { mine: xpOf(out) - xpOf(mine), other: xpOf(out) - xpOf(other) }), ucet: at(mine, 'rewards').ucet };
        }
        if (add && bonus) Object.assign(out, bonus(mine, other));
        const metrics = Object.fromEntries([['mine', mine], ['other', other], ['joined', out]].map(([id, from]) => [id, metric(obj(obj(at(from, 'progress')).counters), countOf(at(from, 'learned')))]));
        if (at(mine, 'goals') && at(other, 'goals')) out[`${P}goals`] = joinGoals(at(mine, 'goals'), at(other, 'goals'), metrics, add);
        return out;
    };
    // Je v postupu něco odehrané? (samotné nastavení a prázdný týden ne)
    const used = (values) => {
        const progress = obj(values[`${P}progress`]);
        return num(progress.xp) > 0 || size(progress.badges) > 0 || Object.entries(obj(progress.counters)).some(([, value]) => num(value) > 0) || countOf(values[`${P}learned`]) > 0
            || size(obj(values[`${P}stats`]).daily) > 0;
    };

    return { P, OWNER, BUNDLE, GUEST, SWAP, OWN, PHONE, WAIT, TEST, SIGN, INSIDE, MANY, COPY, prune, kindOf, players, copy, blank, join, used };
});

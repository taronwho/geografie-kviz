// Tajemná otázka dne: každý den (pražský čas) jedna tajemná položka (místo, osobnost, věc) pro všechny hráče. Nápovědy se odkrývají
// během dne podle hodin (1. o půlnoci, 2. v 7:00, pak každé dvě hodiny do 17:00 a 8. ve 20:00); poslední je nejsilnější (ostrá fotka,
// od KNOWN_LAST_FROM za ní ještě čím je položka známá: Známé dílo: telefon).
// Hráč má na celý den 3 tipy (psaná odpověď, v poslední nápovědě i výběr z možností). Body: uhodnuto s 1. nápovědou 10 bodů, s každou
// další o bod méně (s 8. 3 body), každý předchozí špatný tip ubere bod (nejméně 1). Druhý den se na úvodu ukáže odpověď a jak si vedli ostatní.
// Nápovědy jsou hlavně krátké a netextové: ano/ne, vzdálenost a směr od Prahy, doba (desetiletí, století), indicie a související jméno
// z dat položky (riddleOf), pak fakta, slepá mapa a jen málo přísně zakrytého textu; nakonec rozmazaná a ostrá fotka. Žádná hodina není
// prázdná ani neopakuje dřívější nápovědu: když materiál dojde, doplní ho záložní nápovědy (FILL_FROM) – z dat (fakta, nejbližší známé
// místo, indicie, ano/ne, co to není), až nakonec počet písmen a první písmeno.
// Čistá logika bez DOMu a sítě (výběr položky ze semínka dne, rozvrh nápověd v pražském čase i při změně času, body, XP, uložený stav, text
// ke sdílení bez prozrazení) a vykreslení jako HTML; app.js napojí data témat (createRoundData), server (social.js, schéma 19) a klepnutí.
// Testy: tests/mystery.test.js, tests/mystery-fill.test.js (všechny položky, které tajemná otázka může vybrat), tests/mystery-known.test.js,
// tests/mystery-opakovani.test.js (položka se v tématu neopakuje), tests/mystery-zname.test.js (známé věci a revize nápověd od ZNAME_FROM).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantMystery = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const CLUES = 8;
    // Hodina (pražský čas), od které je nápověda n (index n - 1) vidět; stejné pole má server (mystery_clues_at v supabase/schema.sql)
    const CLUE_HOURS = [0, 7, 9, 11, 13, 15, 17, 20];
    const MAX_TIPS = 3;
    const MAX_POINTS = 10;
    // XP za vyřešení: základ a 2 XP za každý bod (10 bodů = 30 XP jako dokončený Kvíz dne, 3 body = 16 XP)
    const XP_BASE = 10;
    const XP_PER_POINT = 2;
    const KEY = 'mudrlant.mystery';
    const HISTORY_DAYS = 40;

    // --- Dny a hodiny (Praha) ---
    const DAY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
    const isDay = (day) => DAY_PATTERN.test(String(day || '')) && Number.isFinite(Date.parse(`${day}T00:00:00Z`));
    const dayOf = (time) => new Date(time).toISOString().slice(0, 10);
    const addDays = (day, count) => dayOf(Date.parse(`${day}T00:00:00Z`) + count * 86400000);
    const dayNumber = (day) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000);
    let pragueFormat = null;
    try {
        pragueFormat = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    } catch (error) { /* bez Intl se počítá v UTC */ }
    // Pražské datum a čas okamžiku: { day: 'RRRR-MM-DD', minutes: minuty od pražské půlnoci, wall: pražský čas jako by byl v UTC (ms) }
    const pragueClock = (now = Date.now()) => {
        const time = now instanceof Date ? now.getTime() : Number(now);
        if (pragueFormat) {
            const parts = {};
            pragueFormat.formatToParts(new Date(time)).forEach(part => { parts[part.type] = part.value; });
            const hour = Number(parts.hour) % 24;
            const day = `${parts.year}-${parts.month}-${parts.day}`;
            if (isDay(day)) {
                return { day, minutes: hour * 60 + Number(parts.minute), wall: Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), hour, Number(parts.minute), Number(parts.second)) };
            }
        }
        const date = new Date(time);
        return { day: dayOf(time), minutes: date.getUTCHours() * 60 + date.getUTCMinutes(), wall: time - (time % 1000) };
    };
    const pragueDay = (now = Date.now()) => pragueClock(now).day;
    // Okamžik (ms UTC), kdy je v Praze den day a hodina hour:00. Hodiny nápověd (0, 4–16) nejsou v hodině, která se při změně času
    // přeskočí nebo zopakuje (2:00–3:00), takže je převod jednoznačný.
    const pragueTime = (day, hour, minute = 0) => {
        const [y, m, d] = day.split('-').map(Number);
        const target = Date.UTC(y, m - 1, d, hour, minute);
        let guess = target;
        for (let i = 0; i < 3; i++) guess = target - (pragueClock(guess).wall - guess);
        return guess;
    };
    // Kolik nápověd je v okamžiku now vidět (1–8)
    const cluesAt = (now = Date.now()) => {
        const { minutes } = pragueClock(now);
        return Math.max(1, CLUE_HOURS.filter(hour => hour * 60 <= minutes).length);
    };
    const clueTime = (day, n) => pragueTime(day, CLUE_HOURS[Math.max(1, Math.min(CLUES, n)) - 1]);
    const hourLabel = (n) => `${CLUE_HOURS[n - 1]}:00`;
    // Další nápověda dnes: { n, label: '14:00' } nebo null (všech osm je venku)
    const nextClue = (now = Date.now()) => {
        const shown = cluesAt(now);
        return shown < CLUES ? { n: shown + 1, label: hourLabel(shown + 1) } : null;
    };
    // Čas okamžiku v Praze „9:41“
    const formatClock = (time) => {
        const { minutes } = pragueClock(time);
        return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
    };
    // „12. 11.“ a „12. 11. 2026“
    const formatDay = (day, withYear = false) => {
        const match = DAY_PATTERN.exec(String(day || ''));
        return match ? `${Number(match[3])}. ${Number(match[2])}.${withYear ? ` ${match[1]}` : ''}` : '';
    };
    const plural = (count, one, few, many) => `${count} ${count === 1 ? one : count >= 2 && count <= 4 ? few : many}`;
    const pointsWord = (count) => plural(count, 'bod', 'body', 'bodů');
    const tipsWord = (count) => plural(count, 'tip', 'tipy', 'tipů');
    // „zbývá 1 tip“, „zbývají 2 tipy“, „zbývá 5 tipů“
    const leftWord = (count) => `${count >= 2 && count <= 4 ? 'zbývají' : 'zbývá'} ${tipsWord(count)}`;
    // „s 1 nápovědou“, „s 3 nápovědami“
    const withClues = (count) => `s ${String(count).replace('.', ',')} ${count === 1 ? 'nápovědou' : 'nápovědami'}`;
    // „1 nápověda“, „3 nápovědy“, „5 nápověd“, „3,4 nápovědy“
    const cluesWord = (count) => {
        if (!Number.isInteger(count)) return `${String(count).replace('.', ',')} nápovědy`;
        return plural(count, 'nápověda', 'nápovědy', 'nápověd');
    };

    // --- Náhoda ze semínka (stejná pro všechny hráče, jako v daily-quiz.js) ---
    const hash32 = (text) => {
        let hash = 2166136261;
        for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
        hash ^= hash >>> 16; hash = Math.imul(hash, 0x85ebca6b); hash ^= hash >>> 13; hash = Math.imul(hash, 0xc2b2ae35); hash ^= hash >>> 16;
        return hash >>> 0;
    };
    const seededRandom = (seedText) => {
        let state = hash32(seedText);
        return () => {
            state = (state + 0x6D2B79F5) >>> 0;
            let t = state;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    };
    const shuffle = (list, rng) => {
        const result = [...list];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    };
    const seedFor = (day) => `mudrlant-tajemna-${day}`;

    // --- Výběr tajemné položky ---
    // Téma dne: témata se střídají v blocích (každé téma jednou za tolik dní, kolik je témat) v pořadí zamíchaném pro blok;
    // na přelomu bloků se téma nezopakuje dva dny po sobě
    const blockOrder = (block, ids) => shuffle(ids, seededRandom(`mudrlant-tajemna-blok-${block}`));
    // Pořadí témat v bloku (první téma bloku se prohodí s druhým, když bylo poslední v předchozím bloku)
    const blockTopics = (block, ids) => {
        const order = blockOrder(block, ids);
        const previous = blockOrder(block - 1, ids);
        if (order[0] === previous[previous.length - 1]) [order[0], order[1]] = [order[1], order[0]];
        return order;
    };
    const topicIdsOf = (topicIds) => [...new Set(topicIds || [])].filter(Boolean).sort();
    const blockTopicForDay = (day, ids) => {
        const number = dayNumber(day);
        const order = blockTopics(Math.floor(number / ids.length), ids);
        return order[((number % ids.length) + ids.length) % ids.length];
    };

    // --- Plán od PLAN_FROM (přání hráče 22. 12. 2026, docs/sovicka/73-tajemna-otazka-archiv.md) ---
    // Okruh dne podle zásoby místo bloků: okruh přijde na řadu poměrně k počtu svých kandidátů, takže všechny okruhy projdou zásobu
    // zhruba stejně rychle (dřív Vlajky se 13 kandidáty stejně často jako Biologie s 347). Plánování podle kroku (stride scheduling):
    // každý okruh má krok STRIDE / váha a pořadník (pass); den dostane okruh s nejmenším pořadníkem, který nebyl včera, a jeho pořadník
    // se posune o krok. Okruh, který nebyl MAX_GAP − 1 dní, přijde přednostně (pojistka, s dnešními váhami nikdy nenastane: nejmenší
    // okruh chodí asi jednou za 31 dní). Váhy jsou pevná tabulka s datem (počty kandidátů k tomu dni), ne živý počet z dat, aby nová
    // data nepřeházela naplánované dny. Nový okruh nebo nové váhy = nový řádek TOPIC_PLANS s pozdějším datem: dřívější dny zůstanou.
    // Okruh, který v tabulce není (zkušební témata), dostane průměrnou váhu; okruh z tabulky, který v seznamu není, se vynechá.
    const PLAN_FROM = '2026-12-24';
    // Od ZNAME_FROM (přání hráče 26. 12. 2026: hledaná věc má být docela známá, hádanka zůstává těžká) se vybírá jen z ručně
    // sestaveného seznamu známých věcí (mystery-zname.js, scripts/build-mystery-zname.js, docs/sovicka/124-tajemna-otazka-zname-veci.md)
    const ZNAME_FROM = '2026-12-28';
    const TOPIC_PLANS = [{
        from: PLAN_FROM,
        weights: {
            architektura: 175, biologie: 389, chemie: 179, film: 231, fyzika: 210, geologie: 130, historie: 328, hudba: 197,
            jidlo: 108, literatura: 249, mytologie: 158, sport: 221, technika: 116, umeni: 144, vlajky: 108, zemepis: 365
        }
    }, {
        // Známé věci (ZNAME_FROM): počty ručně vybraných položek z mystery-zname.js, jen Film a Vlajky srovnané (412 → 400, 66 → 105),
        // aby okruh přišel nejčastěji asi jednou za 9 dní a nejvzácněji jednou za 35 dní
        from: ZNAME_FROM,
        weights: {
            architektura: 191, biologie: 387, chemie: 164, film: 400, fyzika: 156, geologie: 131, historie: 271, hudba: 279,
            jidlo: 276, literatura: 272, mytologie: 147, sport: 229, technika: 206, umeni: 163, vlajky: 105, zemepis: 309
        }
    }];
    const MAX_GAP = 60;
    const STRIDE = 1e8;
    const scheduleCache = new Map();
    const planIndexOf = (day) => {
        let index = -1;
        TOPIC_PLANS.forEach((plan, i) => { if (day >= plan.from) index = i; });
        return index;
    };
    // Plán jednoho řádku TOPIC_PLANS pro seznam témat: topics[i] = okruh dne start + i; počítá se jednou a prodlužuje podle potřeby
    const scheduleOf = (planIndex, ids) => {
        const key = `${planIndex}|${ids.join(',')}`;
        let memo = scheduleCache.get(key);
        if (!memo) {
            const plan = TOPIC_PLANS[planIndex];
            const listed = Object.values(plan.weights);
            const fallback = Math.max(1, Math.round(listed.reduce((sum, value) => sum + value, 0) / Math.max(1, listed.length)));
            const start = dayNumber(plan.from);
            const before = dayOf((start - 1) * 86400000);
            const steps = new Map(ids.map(id => [id, Math.round(STRIDE / Math.max(1, Number(plan.weights[id]) || fallback))]));
            // Začátek pořadníku: část kroku podle otisku (stejně pro všechny), aby okruhy se stejnou vahou nešly v abecedě
            const pass = new Map(ids.map(id => [id, Math.floor(steps.get(id) * (hash32(`mudrlant-tajemna-plan-${plan.from}|${id}`) / 4294967296))]));
            const last = new Map(ids.map(id => [id, start - 1]));
            memo = { start, topics: [], pass, steps, last, previous: planIndex > 0 && before >= TOPIC_PLANS[planIndex - 1].from ? topicForDay(before, ids) : blockTopicForDay(before, ids) };
            scheduleCache.set(key, memo);
        }
        return memo;
    };
    const plannedTopic = (number, planIndex, ids) => {
        const memo = scheduleOf(planIndex, ids);
        while (memo.start + memo.topics.length <= number) {
            const today = memo.start + memo.topics.length;
            const open = ids.filter(id => id !== memo.previous);
            const overdue = open.filter(id => today - memo.last.get(id) >= MAX_GAP);
            const pool = overdue.length ? overdue : open;
            let best = null;
            for (const id of pool) {
                if (best === null) { best = id; continue; }
                const late = overdue.length ? memo.last.get(id) - memo.last.get(best) : 0;
                const ahead = memo.pass.get(id) - memo.pass.get(best);
                if (late < 0 || (late === 0 && (ahead < 0 || (ahead === 0 && id < best)))) best = id;
            }
            memo.topics.push(best);
            memo.pass.set(best, memo.pass.get(best) + memo.steps.get(best));
            memo.last.set(best, today);
            memo.previous = best;
        }
        return memo.topics[number - memo.start];
    };
    const topicForDay = (day, topicIds) => {
        const ids = topicIdsOf(topicIds);
        if (!ids.length) return null;
        if (ids.length === 1) return ids[0];
        const planIndex = isDay(day) ? planIndexOf(day) : -1;
        return planIndex >= 0 ? plannedTopic(dayNumber(day), planIndex, ids) : blockTopicForDay(day, ids);
    };
    // Dny tématu od from (včetně) do before (bez něj): do PLAN_FROM v každém bloku právě jeden (stačí projít bloky), od PLAN_FROM z plánu
    const topicDays = (topicId, topicIds, from, before) => {
        const ids = topicIdsOf(topicIds);
        if (!ids.includes(topicId) || !isDay(from) || !isDay(before)) return [];
        const first = dayNumber(from);
        const last = dayNumber(before) - 1;
        const planStart = dayNumber(PLAN_FROM);
        const days = [];
        const blockLast = Math.min(last, planStart - 1);
        for (let block = Math.floor(first / ids.length); block * ids.length <= blockLast; block++) {
            const number = block * ids.length + (ids.length === 1 ? 0 : blockTopics(block, ids).indexOf(topicId));
            if (number >= first && number <= blockLast) days.push(dayOf(number * 86400000));
        }
        for (let number = Math.max(first, planStart); number <= last; number++) {
            const day = dayOf(number * 86400000);
            if (topicForDay(day, ids) === topicId) days.push(day);
        }
        return days;
    };
    // Skutečná fotka z Commons (ne vlajka, mapa či znak ve formátu SVG/PNG)
    const hasPhoto = (item) => Boolean(item && item.ih && /\.(jpe?g|webp)$/i.test(String(item.im || '')));
    const factCount = (item) => (item && item.f && typeof item.f === 'object' ? Object.keys(item.f).length : 0);
    // Kandidáti: známé položky (k: 1), na které se dá ptát, s fotkou a aspoň dvěma fakty, z první čtvrtiny kategorie
    // (data témat jsou v kategorii seřazená podle známosti – tajemná otázka má být hádanka na to nejznámější, ne na podrobnosti);
    // bez nich postupně volnější výběr
    // Od 13. 11. 2026 jen nejznámější čtvrtina kategorie a aspoň dva fakty; dřívější dny (už rozehrané) zůstávají, jak byly
    const EASY_FROM = '2026-11-13';
    const POOL_FROM = '2026-11-24';
    const MIN_POOL = 12;
    // Kategorie přidané později, které tajemná otázka nebere (měny ve Vlajkách a znacích mají fotky bankovek – vlajky žádné, takže
    // by vytlačily celý dosavadní výběr tématu a změnily rozehrané dny; na bankovce je navíc název měny napsaný)
    const SKIPPED_CATEGORIES = new Set(['meny']);
    const candidatesOf = (items, day = EASY_FROM) => {
        const easy = String(day) >= EASY_FROM;
        const list = (items || []).filter(item => item && item.q && item.n && !SKIPPED_CATEGORIES.has(item.c));
        const known = list.filter(item => item.k === 1 && !item.nq);
        const byCategory = new Map();
        known.forEach(item => { if (!byCategory.has(item.c)) byCategory.set(item.c, []); byCategory.get(item.c).push(item); });
        const famous = new Set();
        byCategory.forEach(group => group.slice(0, Math.max(1, Math.ceil(group.length / (easy ? 4 : 2)))).forEach(item => famous.add(item.q)));
        const tiers = [
            ...(easy ? [known.filter(item => famous.has(item.q) && hasPhoto(item) && factCount(item) > 1)] : []),
            known.filter(item => famous.has(item.q) && hasPhoto(item) && factCount(item) > 0),
            known.filter(item => hasPhoto(item) && factCount(item) > 0),
            known.filter(item => hasPhoto(item)),
            known,
            list.filter(item => !item.nq),
            list
        ];
        // Od 24. 11. 2026 aspoň MIN_POOL kandidátů (u vlajek bez fotek jich byly jen tři, tajemná otázka se pořád opakovala): jinak volnější výběr
        return (String(day) >= POOL_FROM && tiers.slice(0, 5).find(tier => tier.length >= MIN_POOL)) || tiers.find(tier => tier.length) || [];
    };
    // Položka dne v tématu: nejmenší otisk (semínko dne + id), takže nová data změní výběr jen tam, kde nová položka vyhraje
    // Kategorie rozšíření, které do tajemné otázky nepatří (nové položky by změnily už naplánované dny): Mytologie – náboženství,
    // světci a záhady (24. 11. 2026)
    const SKIP_CATEGORIES = { mytologie: new Set(['nabozenstvi', 'svetci', 'zahady']) };
    // Kandidáti od PLAN_FROM: fotka už není podmínkou (přání hráče 22. 12. 2026: ne vždy je obrázek nápověda, Film měl 59 kandidátů
    // a skoro žádný film, protože filmy a seriály fotku nemají). Známá položka z nejznámější části kategorie stačí, když má z čeho
    // poskládat hádanku: s fotkou aspoň dva fakty, bez fotky aspoň tři. Podíl kategorie je CATEGORY_SHARE (dělitel: 4 = nejznámější
    // čtvrtina jako dřív, 2 = polovina, 1 = všechny známé). Širší jen u malých okruhů, kde i druhá čtvrtina jsou známé věci (Pyrit,
    // Stalaktit, Pandora, Íkaros, Železo, Teflon, Sirius, Telefon). Ve Vlajkách a znacích jen vlajky států (ONLY_CATEGORIES): obrázkem
    // je vlajka, všechny známé státy; ne znaky a vlajky českých obcí (jejich užití potřebuje souhlas obce) ani historické vlajky.
    const CATEGORY_SHARE = {
        'vlajky:vlajka': 1,
        'geologie:*': 2,
        'mytologie:*': 2, 'mytologie:keltska': 4, 'mytologie:orient': 4, 'mytologie:amerika': 4,
        'chemie:prvky': 2, 'chemie:materialy': 2, 'chemie:latky': 3,
        'fyzika:veliciny': 2, 'fyzika:jednotky': 2, 'fyzika:vesmir': 2, 'fyzika:vynalezy': 2, 'fyzika:mise': 2, 'fyzika:rakety': 2, 'fyzika:fyzici': 3
    };
    const ONLY_CATEGORIES = { vlajky: new Set(['vlajka']) };
    const shareOf = (topicId, category) => CATEGORY_SHARE[`${topicId}:${category}`] || CATEGORY_SHARE[`${topicId}:*`] || 4;
    const planCandidates = (topicId, items) => {
        const only = ONLY_CATEGORIES[topicId];
        const known = (items || []).filter(item => item && item.q && item.n && item.k === 1 && !item.nq && !SKIPPED_CATEGORIES.has(item.c) && (!only || only.has(item.c)));
        const byCategory = new Map();
        known.forEach(item => { if (!byCategory.has(item.c)) byCategory.set(item.c, []); byCategory.get(item.c).push(item); });
        const result = [];
        byCategory.forEach((group, category) => group.slice(0, Math.max(1, Math.ceil(group.length / shareOf(topicId, category))))
            .forEach(item => { if (factCount(item) >= (hasPhoto(item) ? 2 : 3)) result.push(item); }));
        return result;
    };
    // Kandidáti od ZNAME_FROM: ručně vybrané známé věci okruhu se stejnými podmínkami jako planCandidates (známá, dá se na ni ptát,
    // s fotkou dva fakty, bez fotky tři). SKIP_CATEGORIES tu neplatí (Vánoce, Bible, Svatý Martin jsou v seznamu schválně).
    // Bez modulu, u okruhu mimo seznam nebo s méně než ZNAME_MIN kandidáty platí dosavadní pravidlo.
    const ZNAME_MIN = 25;
    const znameApi = () => {
        try { if (typeof module === 'object' && module.exports && typeof require === 'function') return require('./mystery-zname.js'); } catch (error) { /* bez seznamu dosavadní pravidlo */ }
        return (typeof self !== 'undefined' && self.MudrlantMysteryZname) || null;
    };
    const znameCandidates = (topicId, items) => {
        const api = znameApi();
        const listed = api && api.KNOWN && api.KNOWN[topicId];
        if (!listed) return [];
        return (items || []).filter(item => item && listed.has(item.q) && item.n && item.k === 1 && !item.nq && factCount(item) >= (hasPhoto(item) ? 2 : 3));
    };
    const topicCandidates = (day, topicId, items) => {
        if (String(day) >= ZNAME_FROM) {
            const known = znameCandidates(topicId, items);
            if (known.length >= ZNAME_MIN) return known;
        }
        const skip = SKIP_CATEGORIES[topicId];
        const list = skip ? (items || []).filter(item => !(item && skip.has(item.c))) : items;
        if (String(day) >= PLAN_FROM) {
            const planned = planCandidates(topicId, list);
            if (planned.length >= MIN_POOL) return planned;
        }
        return candidatesOf(list, day);
    };
    const smallestHash = (day, topicId, list) => {
        let best = null;
        let bestHash = Infinity;
        for (const item of list) {
            const value = hash32(`${seedFor(day)}|${topicId}|${item.q}`);
            if (value < bestHash || (value === bestHash && String(item.q) < String(best.q))) { best = item; bestHash = value; }
        }
        return best;
    };
    // Bez opakování (hlášení hráče 22. 12. 2026: Richard Feynman ve Fyzice 7. 12. i 22. 12.; dřív každý den nezávisle nejmenší otisk,
    // takže se z pár desítek kandidátů položka vrátila klidně po dvou týdnech): od NO_REPEAT_FROM se v tématu vybírá jen z kandidátů,
    // které téma od HISTORY_FROM ještě nemělo, a z nich zase ten s nejmenším otiskem (vyhrál by i dřív, mění se jen dny, kdy by vyšlo
    // opakování). Když téma vyčerpá zásobu, přijde položka nejdéle nepoužitá. Dřívější výběry tématu se počítají jeho dny od HISTORY_FROM
    // (17. 11. 2026, první den Tajemné otázky v Archivu denních her) z dat, jak vypadala v ten den (quiz-core itemsAsOf), takže výsledek
    // je pořád jen ze semínka dne a dat, stejný pro všechny a nezávislý na pořadí položek. Dny před NO_REPEAT_FROM zůstávají, jak byly
    // (archiv, uložené výsledky). Jen v tématu: stejná položka v jiném tématu (Tádž Mahal v Zeměpisu i Architektuře) by vyžadovala
    // stáhnout data všech témat a je vzácná (docs/sovicka/73-tajemna-otazka-archiv.md).
    const NO_REPEAT_FROM = '2026-12-23';
    const HISTORY_FROM = '2026-11-17';
    const pickFresh = (day, topicId, candidates, lastUsed) => {
        const fresh = candidates.filter(item => !lastUsed.has(item.q));
        if (fresh.length) return smallestHash(day, topicId, fresh);
        const oldest = candidates.reduce((min, item) => (min === null || lastUsed.get(item.q) < min ? lastUsed.get(item.q) : min), null);
        return smallestHash(day, topicId, candidates.filter(item => lastUsed.get(item.q) === oldest));
    };
    // Výběry tématu v jeho dřívějších dnech (den → id položky), pro pole dat a seznam témat; počítá se jednou a prodlužuje podle potřeby,
    // takže archiv ani další den nepočítají historii znovu
    const historyCache = typeof WeakMap === 'function' ? new WeakMap() : null;
    const itemsOn = (all, day) => {
        const core = coreApi();
        return core && typeof core.itemsAsOf === 'function' ? core.itemsAsOf(all, day) : all;
    };
    const usedBefore = (day, topicId, topicIds, all) => {
        const ids = topicIdsOf(topicIds);
        const key = `${topicId}|${ids.join(',')}`;
        let byKey = historyCache ? historyCache.get(all) : null;
        if (!byKey) { byKey = new Map(); if (historyCache) historyCache.set(all, byKey); }
        let memo = byKey.get(key);
        if (!memo) { memo = { picks: [], until: HISTORY_FROM }; byKey.set(key, memo); }
        if (day > memo.until) {
            const lastUsed = new Map(memo.picks.map(pick => [pick.q, pick.day]));
            // Kandidáti závisí na dni jen přes data dne (itemsAsOf vrací pro dny bez změn úrovní stejné pole) a hranice pravidel (rule).
            // Jakmile itemsAsOf vrátí celá data, žádná změna úrovní už nečeká a vrátil by je i pro všechny další dny (dny jdou po sobě),
            // takže se dál nevolá (u velkých témat stojí asi milisekundu na den)
            const pools = new Map();
            let settled = false;
            const candidatesOn = (past) => {
                const items = settled ? all : itemsOn(all, past);
                if (items === all) settled = true;
                const rule = `${past >= EASY_FROM}|${past >= POOL_FROM}|${past >= PLAN_FROM}|${past >= ZNAME_FROM}`;
                if (!pools.has(items)) pools.set(items, new Map());
                const byRule = pools.get(items);
                if (!byRule.has(rule)) byRule.set(rule, topicCandidates(past, topicId, items));
                return byRule.get(rule);
            };
            for (const past of topicDays(topicId, ids, memo.until, day)) {
                const candidates = candidatesOn(past);
                const item = past < NO_REPEAT_FROM ? smallestHash(past, topicId, candidates) : pickFresh(past, topicId, candidates, lastUsed);
                if (!item) continue;
                memo.picks.push({ day: past, q: item.q });
                lastUsed.set(item.q, past);
            }
            memo.until = day;
        }
        const lastUsed = new Map();
        for (const pick of memo.picks) {
            if (pick.day >= day) break;
            lastUsed.set(pick.q, pick.day);
        }
        return lastUsed;
    };
    // history = { topicIds, all } (seznam témat jako u topicForDay a celá data tématu bez úprav podle dne): od NO_REPEAT_FROM bez opakování.
    // Bez history (a pro dny před NO_REPEAT_FROM) původní výběr jen ze dne.
    const pickItem = (day, topicId, items, history = null) => {
        if (!history || !isDay(day) || day < NO_REPEAT_FROM) return smallestHash(day, topicId, topicCandidates(day, topicId, items));
        const all = Array.isArray(history.all) ? history.all : (items || []);
        return pickFresh(day, topicId, topicCandidates(day, topicId, items), usedBefore(day, topicId, history.topicIds, all));
    };

    // --- Nápovědy ---
    const MARK = '[***]';
    // Přísné zakrytí textových nápověd (Tajemná otázka má být těžká): kromě odpovědi zmizí i státy a národnosti (kmeny z chain.js,
    // „německé“, „Německa“), vlastní jména uprostřed věty („Západní [***]“ → „[***]“) a letopočty („1961–1989“ → „****–****“).
    // Zůstane, o jaký druh věci jde a co se o ní ví obecně; sousední zakrytá slova se slijí do jednoho [***]. Od NAMES_FROM zůstanou
    // vidět jména souvisejících osob z dat, která odpověď neprozradí (rodiče, manželka, děti, autor – riddle.names, shownNamesOf).
    // Od OPEN_TEXT_FROM (1. 12. 2026) přísné zakrytí jen určuje výběr a pořadí nápověd; hráč vidí text zakrytý jen kvůli odpovědi (openText).
    const chainApi = () => {
        try { if (typeof module === 'object' && module.exports && typeof require === 'function') return require('./chain.js'); } catch (error) { /* bez řetězovky jen vlastní jména */ }
        return (typeof self !== 'undefined' && self.MudrlantChain) || null;
    };
    // Jádro (quiz-core.js) pro kontinent a zakrytí odpovědi v indiciích; v prohlížeči je načtené před tímto skriptem
    const coreApi = () => {
        try { if (typeof module === 'object' && module.exports && typeof require === 'function') return require('./quiz-core.js'); } catch (error) { /* bez jádra bez indicií */ }
        return (typeof self !== 'undefined' && self.MudrlantCore) || null;
    };
    let nationalityRe;
    const nationalityPattern = () => {
        if (nationalityRe !== undefined) return nationalityRe;
        const api = chainApi();
        // I množné číslo s měkčením (řecký → řečtí, český → čeští, nizozemský → nizozemští)
        const soft = (stem) => [stem, stem.replace(/ck$/, 'čt').replace(/sk$/, 'št')];
        const stems = api && api.COUNTRY_WORDS ? [...new Set(Object.values(api.COUNTRY_WORDS).flatMap(words => words.slice(2)).flatMap(soft))] : [];
        nationalityRe = stems.length ? new RegExp(`(?<![\\p{L}])(?:${stems.sort((a, b) => b.length - a.length).join('|')})\\p{L}*`, 'giu') : null;
        return nationalityRe;
    };
    const hasNationality = (text) => { const pattern = nationalityPattern(); if (!pattern) return false; pattern.lastIndex = 0; return pattern.test(String(text || '')); };
    // Vlastní jméno uprostřed věty: slovo s velkým písmenem, které nezačíná větu (ani po uvozovce či závorce na začátku věty)
    const PROPER_WORD = /\p{Lu}[\p{L}\-']*/gu;
    const midSentence = (whole, offset) => {
        const before = whole.slice(0, offset).replace(/[„"“(‚'\s]+$/u, '');
        return Boolean(before) && !/[.!?:]$/.test(before);
    };
    // keep = vlastní jména, která zůstanou vidět (riddle.names: jména souvisejících osob z dat, která odpověď neprozradí – rodiče,
    // manželka, děti; od NAMES_FROM)
    // land = národnosti a státy, které zůstanou vidět (od LAND_TEXT_FROM, landShown): { nation(word) – přídavné jméno národnosti,
    // places – celé tvary názvů států („ve Francii“ → Francii, Spojené království) }
    const strongMask = (text, keep = null, land = null) => {
        let out = String(text || '');
        // Názvy států, které zůstanou, se schovají před zakrytím vlastních jmen a pak vrátí (víceslovný název celý)
        const places = [];
        if (land && land.places && land.places.length) {
            const pattern = new RegExp(`(?<![\\p{L}])(?:${land.places.map(escapeRe).join('|')})(?![\\p{L}])`, 'gu');
            out = out.replace(pattern, (word) => { places.push(word); return `\u0001${places.length - 1}\u0002`; });
        }
        const nat = nationalityPattern();
        if (nat) out = out.replace(nat, (word) => (land && land.nation && land.nation(word) ? word : MARK));
        out = out.replace(PROPER_WORD, (word, offset, whole) => (!midSentence(whole, offset) || (keep && keep.has(word)) ? word : MARK));
        out = out.replace(/(?<![\d])(1\d{3}|20\d{2})(?![\d])/g, '****');
        if (places.length) out = out.replace(/\u0001(\d+)\u0002/g, (match, index) => places[Number(index)]);
        // Sousední zakrytá místa jako jedno (i přes spojku „a“ ne – ta zůstane, ať je věta čitelná)
        return out.replace(/\[\*\*\*\](?:\s+\[\*\*\*\])+/g, MARK);
    };
    const escapeRe = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const realWords = (text) => String(text || '').replace(/\[\*\*\*\]/g, ' ').split(/\s+/).filter(word => /\p{L}/u.test(word)).length;
    const sentencesOf = (text) => String(text || '').split(/(?<=[.!?])\s+(?=\p{Lu}|\d)/u).map(part => part.trim()).filter(part => realWords(part) >= 3);
    // Nanejvýš dvě věty a asi 240 znaků (první věta vždy celá) – textová nápověda nemá být stěna textu
    const briefText = (sentences, max = 240) => sentences.slice(0, 2).reduce((text, sentence) => (!text ? sentence : text.length + sentence.length < max ? `${text} ${sentence}` : text), '');
    // „M _ _ _ _ _ _ _ _ _“: první písmeno, ostatní písmena jako podtržítka, slova oddělená mezerou navíc; count = kolik písmen je vidět
    // (první, poslední, druhé, předposlední…)
    const answerPattern = (name, count = 1) => {
        const words = String(name || '').trim().split(/\s+/).filter(Boolean);
        const spots = words.flatMap((word, wi) => [...word].map((char, ci) => ({ key: `${wi}:${ci}`, char })).filter(({ char }) => /[\p{L}\p{N}]/u.test(char)));
        const order = spots.flatMap((spot, i) => [i, spots.length - 1 - i]).filter((index, i, all) => all.indexOf(index) === i).slice(1, Math.max(1, count));
        const open = new Set(order.map(index => spots[index].key));
        return words.map((word, wi) => [...word].map((char, ci) => (wi === 0 && ci === 0 ? char.toLocaleUpperCase('cs') : open.has(`${wi}:${ci}`) ? char : /[\p{L}\p{N}]/u.test(char) ? '_' : char)).join(' ')).join('   ');
    };
    // Jak moc nápověda prozrazuje odpověď (zhruba 0 = skoro nic, 1 = skoro jistě). Věta popisu: zakryté výskyty odpovědi (každý dává
    // kontext, třeba „Západní [***]“), vlastní jména uprostřed věty, letopočty a délka; fakt: vlastní jméno nebo letopočet v hodnotě
    // prozradí víc než číslo; obrázek tématu (slepá mapa, osa) je uprostřed. Text i po přísném zakrytí napoví víc než fakta a mapa
    // (souvislosti jako „symbol studené války“), proto má přirážku a textové nápovědy přicházejí až po nich.
    const YEAR = /(?<![\d.,])(1\d{3}|20\d{2})(?![\d.,])/g;
    const textScore = (text) => {
        const plain = String(text || '');
        const masks = (plain.match(/\[\*\*\*\]/g) || []).length;
        const words = plain.replace(/\[\*\*\*\]/g, ' ').split(/\s+/).filter(word => /\p{L}/u.test(word));
        const proper = words.filter((word, i) => i > 0 && /^\p{Lu}/u.test(word.replace(/^[„"“(‚']+/u, ''))).length;
        const years = (plain.match(YEAR) || []).length;
        return 0.2 + Math.min(0.32, masks * 0.08) + Math.min(0.42, proper * 0.07) + Math.min(0.3, years * 0.1) + Math.min(0.2, words.length / 120);
    };
    // Související jméno (krátká nápověda): osobnost, místo nebo dílo z faktů, od středně silných (architekt, autor, rodiče, klub)
    // po silné (slavné dílo, kapela, hlavní město, protějšek boha), které přijdou až před fotkou
    const RELATED_LABELS = ['Architekt', 'Autor', 'Libreto', 'Objevitel', 'Vynálezce', 'Pojmenován po', 'Pojmenována po', 'Pojmenováno po', 'Otec', 'Matka', 'Rodiče',
        'Partner', 'Partnerka', 'Partnerky', 'Partneři', 'Sourozenec', 'Sourozenci', 'Klub', 'Kluby', 'Domácí tým', 'Domácí týmy', 'Domácí aréna', 'Soutěž', 'Zahájil',
        'Součást', 'Rod', 'Ústí do', 'Provozovatel', 'Odrůda nerostu', 'Naleziště v Česku', 'Typické příklady', 'Architekti',
        'Město', 'Sbírka', 'Místo', 'Místo vzniku', 'Pořadatel', 'Umístění', 'Na obrázku', 'Slavná stavba', 'Slavné stavby', 'Kapela', 'Členové', 'Postavy', 'Dílo', 'Film', 'Filmy',
        'Slavné dílo', 'Slavná díla', 'Olympijští vítězové', 'Hlavní město', 'Protějšek v římské mytologii', 'Protějšek v řecké mytologii'];
    const STRONG_RELATED = new Set(RELATED_LABELS.slice(RELATED_LABELS.indexOf('Město')));
    // Fakt, který říká, kde to je nebo odkud to je (stát, město, kraj), nebo jméno, se kterým to souvisí, prozradí víc než číslo:
    // přijde až po mapě; slavné dílo, kapela nebo hlavní město skoro až před fotkou
    const PLACE_LABELS = new Set(['Stát', 'Státy', 'Země', 'Země původu', 'Země vynálezce', 'Místo', 'Místo vzniku', 'Město', 'Kraj', 'Hlavní město', 'Pořadatel', 'Umístění', 'Naleziště v Česku', 'Známá naleziště']);
    // Od PLACE_ORDER_FROM (28. 11. 2026, zpětná vazba hráče: „nejdřív jen ten směr a vzdálenost a pak až ty státy“; dřívější dny,
    // rozehrané nebo zamrzlé na serveru, zůstávají, jak byly): fakt o poloze (stát, země, kraj, pohoří…) se nespojí do jedné nápovědy
    // se vzdáleností a směrem od Prahy – dohromady by místo skoro určily – a fakt, který odpověď zúží na pár možností (stát, země,
    // kraj, město, pohoří, země původu nebo kuchyně jídla), dostane přirážku, ať přijde až po kompasu a slabších nápovědách. Kontinent,
    // moře a ústí řeky jsou hrubé (kompas je stejně napoví): přirážku nemají, jen se s kompasem nespojí. Oblast bohů (nebe, moře) polohou není.
    const PLACE_ORDER_FROM = '2026-11-28';
    const LOCATION_LABELS = new Set([...PLACE_LABELS, 'Kontinent', 'Krajské město', 'Správní centrum', 'Sídlo', 'Patří k', 'Kde', 'Kde to je', 'Kde je dnes', 'Kde vzniklo',
        'Pohoří', 'Ostrov', 'Region', 'Moře', 'Oceán', 'Ústí do']);
    const NARROW_LABELS = new Set(['Stát', 'Státy', 'Země', 'Země původu', 'Země vynálezce', 'Místo', 'Místo vzniku', 'Město', 'Kraj', 'Krajské město', 'Hlavní město',
        'Správní centrum', 'Sídlo', 'Umístění', 'Pořadatel', 'Patří k', 'Kde', 'Kde to je', 'Kde je dnes', 'Kde vzniklo', 'Pohoří', 'Ostrov', 'Region', 'Kuchyně']);
    const PLACE_BOOST = 0.35;
    // Od MAP_LATE_FROM (1. 12. 2026, zpětná vazba hráče u Pyšel: „Slepá mapa by asi měla být až po kraji, je to větší nápověda“;
    // dřívější dny, rozehrané nebo zamrzlé na serveru, zůstávají, jak byly): slepá mapa s tečkou ukáže místo přesněji než kraj nebo
    // stát, takže dostane přirážku a přijde až po faktech o poloze (ty mají PLACE_BOOST)
    const MAP_LATE_FROM = '2026-12-01';
    const MAP_LATE_BOOST = 0.4;
    // Od LAND_TEXT_FROM (29. 11. 2026, zpětná vazba hráče u Christiana Diora: „[***] byl jedním z nejvlivnějších [***] i světových módních
    // návrhářů.“ – „Bez toho slova to totiž není žádná nápověda.“; dřívější dny, rozehrané nebo zamrzlé na serveru, zůstávají, jak byly):
    // přídavné jméno národnosti (francouzských, japonského) a název státu, který je zároveň faktem otázky (Země: Francie, Kuchyně:
    // japonská kuchyně → v Japonsku), se v textové nápovědě nezakrývají – zakryté byly jen proto, že stát je i samostatná nápověda.
    // Věta s nimi dostane přirážku jako fakt o státu, přijde nejdřív spolu s ním (ne před ním) a nespojí se s kompasem. Zakryté zůstane
    // vše, co patří k odpovědi (Francouzská revoluce, francouzská trikolóra u Francie), národnost jako část vlastního jména uprostřed
    // věty (Německé demokratické republiky) a ostatní místa. Věta, ze které po zakrytí nezbude žádný údaj („Její vzorec je [***].“,
    // quiz-core isBareText), se neukáže a nahradí ji jiná nápověda.
    const LAND_TEXT_FROM = '2026-11-29';
    // Fakta o státu, se kterými se věta s národností řadí (ne dřív než ona)
    const LAND_LABELS = new Set(['Stát', 'Státy', 'Země', 'Země původu', 'Země vynálezce', 'Kuchyně', 'Patří k', 'Pořadatel']);
    let stemCountries;
    // Kmen národnosti (i měkčený v množném čísle) → stát (chain.js COUNTRY_WORDS)
    const stemCountryOf = (word) => {
        if (!stemCountries) {
            const api = chainApi();
            const soft = (stem) => [stem, stem.replace(/ck$/, 'čt').replace(/sk$/, 'št')];
            stemCountries = api && api.COUNTRY_WORDS ? Object.entries(api.COUNTRY_WORDS).flatMap(([country, words]) => words.slice(2).flatMap(soft).map(stem => [stem, country]))
                .sort((a, b) => b[0].length - a[0].length) : [];
        }
        const plain = String(word || '').toLocaleLowerCase('cs');
        const hit = stemCountries.find(([stem]) => plain.startsWith(stem));
        return hit ? hit[1] : '';
    };
    // Tvary názvu státu v textu: 1., 2. a 6. pád z chain.js („z Francie“, „ve Francii“) a obvyklý 4. a 7. pád
    const countryForms = (country) => {
        const api = chainApi();
        const words = api && api.COUNTRY_WORDS ? api.COUNTRY_WORDS[country] : null;
        if (!words) return [];
        const strip = (phrase) => String(phrase).replace(/^(?:ze?|ve?|na)\s+/u, '');
        const forms = [country, strip(words[0]), strip(words[1])];
        if (!/\s/.test(country)) {
            if (/ie$/.test(country)) forms.push(country.replace(/e$/, 'í'));
            else if (/o$/.test(country)) forms.push(country.replace(/o$/, 'em'));
            else if (/a$/.test(country)) forms.push(country.replace(/a$/, 'u'), country.replace(/a$/, 'ou'));
            else forms.push(`${country}em`);
        }
        return [...new Set(forms.filter(Boolean))];
    };
    // Co z národností a států smí v textech otázky (data z createRoundData) zůstat vidět: nic, co sdílí začátek slova se jménem
    // odpovědi nebo přijímanou odpovědí (Francie × francouzský, Francouzská revoluce × francouzské), z názvů států jen ty z faktů otázky
    const landShown = (data, facts = []) => {
        const answers = [data && data.name, ...((data && data.question && Array.isArray(data.question.accepted)) ? data.question.accepted : [])]
            .filter(value => typeof value === 'string' && value);
        const answerStems = new Set(answers.flatMap(value => fold(value).split(/[^\p{L}]+/u)).filter(word => word.length >= 4).map(word => word.slice(0, 4)));
        const sharesAnswer = (text) => fold(text).split(/[^\p{L}]+/u).some(word => word.length >= 4 && answerStems.has(word.slice(0, 4)));
        const api = chainApi();
        const known = (name) => Boolean(api && api.COUNTRY_WORDS && api.COUNTRY_WORDS[name]);
        const countries = new Set(facts.filter(fact => fact && LAND_LABELS.has(fact.label))
            .flatMap(fact => [...listOf(fact.value), ...(api && api.nationalitiesIn ? api.nationalitiesIn(fact.value) : [])]).filter(known));
        const places = [...countries].filter(country => !sharesAnswer(country)).flatMap(countryForms).filter(form => !sharesAnswer(form))
            .sort((a, b) => b.length - a.length);
        const nation = (word) => { const country = stemCountryOf(word); return Boolean(country) && !sharesAnswer(word) && !sharesAnswer(country); };
        const placeRe = places.length ? new RegExp(`(?<![\\p{L}])(?:${places.map(escapeRe).join('|')})(?![\\p{L}])`, 'u') : null;
        // Obsahuje (už zakrytý) text národnost nebo stát, které zůstaly vidět?
        const shows = (text) => {
            const value = String(text || '');
            if (placeRe && placeRe.test(value)) return true;
            const nat = nationalityPattern();
            return Boolean(nat) && [...value.matchAll(nat)].some(match => nation(match[0]));
        };
        return { nation, places, shows };
    };
    // Od OPEN_TEXT_FROM (1. 12. 2026, hlášení hráče u Robina van Persieho: „Naposledy hrál za klub [***].“ a „Nyní působí v klubu [***]
    // jako asistent trenéra a hlavní trenér [***]16.“ – „V tajemné otázce nemůžou být zakryté zásadní věci, které jsou kořenem nápovědy,
    // ty týmy tam právě musí být vidět. Obecně to tak musí být.“; dřívější dny, rozehrané nebo zamrzlé na serveru, zůstávají, jak byly):
    // v textových nápovědách se zakrývá jen to, co prozrazuje odpověď – jméno či název odpovědi a jeho tvary, přezdívky a přijímané
    // odpovědi, části víceslovného názvu a přímé odvozeniny (to zakryje už quiz-core hideAnswer při sestavení otázky, tady je jen pojistka:
    // vlastní jméno nebo národnost se stejným začátkem jako výrazné slovo odpovědi, francouzský u Francie). Kluby, týmy, místa, díla,
    // letopočty, související osoby a národnosti zůstanou vidět – jsou smyslem nápovědy; když fakt zazní i jinde (Kluby: Feyenoord),
    // věta ho prostě zopakuje. Nic se nezakrývá napůl (dřív „Feyenoord U16“ → „[***]16“: velké U se vzalo jako vlastní jméno).
    // Výběr a pořadí nápověd se dál počítají z přísně zakrytého textu (strongMask) – přísné zakrytí je jen odhad síly nápovědy –, takže
    // i rozehraný den 1. 12. má tytéž nápovědy ve stejných hodinách, jen bez zbytečně zakrytých slov (openText: zobrazený text se
    // dohledá v textech otázky zakrytých jen kvůli odpovědi). Server ukládá data otázky (popis a úryvky už bez odpovědi), ne texty
    // nápověd: nápovědy z nich sestaví buildClues v zařízení při každém zobrazení, takže oprava platí i pro uloženou dnešní otázku.
    const OPEN_TEXT_FROM = '2026-12-01';
    // Kmeny výrazných slov odpovědi a přijímaných odpovědí (bez obecných slov názvu: Most u Karlova mostu není odpovědí; bareName je
    // definovaná níž, volá se až při sestavení nápověd)
    const answerStemsOf = (data) => {
        const core = coreApi();
        const answers = [data && data.name, ...((data && data.question && Array.isArray(data.question.accepted)) ? data.question.accepted : [])]
            .filter(value => typeof value === 'string' && value);
        // Závorka je jen rozlišení (Pieta (Michelangelo)): Michelangela v textu odpověď neprozradí
        return new Set(answers.flatMap(value => bareName(value).split(/[^\p{L}]+/u))
            .filter(word => word.length >= 4 && !(core && core.isGenericWord && core.isGenericWord(word))).map(word => fold(word).slice(0, 4)));
    };
    // Text otázky (už bez odpovědi z quiz-core) jen s pojistkou proti tvarům a odvozeninám odpovědi; nic jiného se nezakrývá
    const openMask = (text, stems) => {
        const hit = (word) => { const plain = fold(word); return plain.length >= 4 && stems.has(plain.slice(0, 4)); };
        let out = String(text || '');
        const nat = nationalityPattern();
        if (nat) out = out.replace(nat, (word) => (hit(word) ? MARK : word));
        // Vlastní jméno jen uprostřed věty (na začátku věty bývá velkým písmenem i druh: „Dalekohled na oběžné dráze…“)
        out = out.replace(/(?<![\p{L}\p{N}])\p{Lu}[\p{L}\-']*/gu, (word, offset, whole) => (midSentence(whole, offset) && hit(word) ? MARK : word));
        return out.replace(/\[\*\*\*\](?:\s+\[\*\*\*\])+/g, MARK);
    };
    // Zobrazený text nápovědy: přísně zakrytý text (celé věty, případně spojené mezerou) se dohledá v textech otázky (sources: popis
    // a úryvky, odpověď zakrytá už quiz-core) – každé [***] a **** přísného zakrytí odpovídá úseku textu – a ukáže se nalezený úsek
    // zakrytý jen pojistkou proti odpovědi (openMask); když se nenajde, zůstane, jak byl
    const openText = (strict, sources, stems = new Set()) => {
        const value = String(strict || '');
        if (!value.includes(MARK) && !value.includes('****')) return value;
        const pieces = value.split(/(\[\*\*\*\]|\*{4})/);
        const source = pieces.map((piece, i) => {
            if (i % 2 === 0) return piece.split(/\s+/).map(escapeRe).join('\\s+');
            // Zakrytý úsek končí na konci slova, pokud za ním hned nenavazuje písmeno či číslice (zbytek „16“)
            const next = pieces[i + 1] || '';
            return /^[\p{L}\p{N}]/u.test(next) ? '(.+?)' : '(.+?)(?![\\p{L}\\p{N}])';
        }).join('');
        const pattern = new RegExp(source, 'uy');
        for (const open of sources) {
            const starts = [0, ...[...open.matchAll(/[.!?]["“”)]?\s+/gu)].map(match => match.index + match[0].length)];
            for (const start of starts) {
                pattern.lastIndex = start;
                const match = pattern.exec(open);
                if (match && (match.index + match[0].length === open.length || /^\s/u.test(open.slice(match.index + match[0].length)))) return openMask(match[0], stems);
            }
        }
        return value;
    };
    // Od WORDS_FROM (29. 11. 2026, zpětná vazba hráče k Tajemné otázce 28. 11. – módní návrhář, 6. nápověda z 8 „Odpověď má 2 slova.“:
    // „Počet slov je slabší nápověda, takže by měla být někde ze začátku, navíc u jména to není žádná nápověda vlastně“; dřívější dny,
    // rozehrané nebo zamrzlé na serveru, zůstávají, jak byly): počet slov odpovědi je slabá nápověda (WORDS_SCORE), přijde brzy (u otázky
    // s dost materiálem spojená se sousední slabou nápovědou, ne s textem), ale jen když něco říká. Počet slov, který má v kategorii nejvíc
    // položek nebo aspoň USUAL_SHARE z nich (jméno a příjmení osobnosti, rodové a druhové jméno živočicha či rostliny, jednoslovný prvek),
    // se neukáže (riddle.usualWords z dat tématu, riddleOf; u otázky sestavené bez nich jsou obvyklá jedno a dvě slova), název se závorkou
    // také ne. Tvar názvu z dat tématu (počet slov, první písmeno – SHAPE_LABELS) mezi fakty nebude. Počet písmen (zúží hodně) zůstane
    // záložní nápovědou, poslední před fotkou (prázdné hodiny před ním). Chudou otázku doplní nejdřív slabší existující materiál: fakta
    // z plánu nápověd otázky na název, která vypadla jen kvůli možnostem (mají je všechny čtyři – tajemná otázka možnosti neukazuje;
    // riddle.spare), další věty popisu, fakta a otázky ano/ne po jednom; vše seřazené od nejslabšího. První střední nápovědou nebude stát,
    // kraj ani kuchyně, když je po ruce jiná, a suroviny jídla napoví stejně jako kuchyně (přirážka PLACE_BOOST), takže nejsou v první.
    const WORDS_FROM = '2026-11-29';
    const WORDS_SCORE = 0.15;
    const USUAL_SHARE = 0.4;
    const USUAL_FALLBACK = [1, 2];
    const SHAPE_LABELS = new Set(['Název', 'Název má', 'Jméno']);
    const INGREDIENT_LABELS = new Set(['Suroviny']);
    const SPARE_FACTS = 8;
    // Název bez závorky na konci (Vítězný oblouk (Paříž) – v závorce je jen rozlišení, odpověď ji nemá)
    const bareName = (name) => String(name || '').replace(/\s*\([^()]*\)\s*$/u, '').trim() || String(name || '').trim();
    // Typické počty slov názvu v kategorii položky: nejčastější a každý, který má aspoň USUAL_SHARE položek kategorie
    const usualWordsOf = (item, items) => {
        const counts = new Map();
        (items || []).forEach(other => { if (other && other.c === item.c && other.n) { const n = wordCount(bareName(other.n)); counts.set(n, (counts.get(n) || 0) + 1); } });
        const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
        if (!total) return [];
        const top = Math.max(...counts.values());
        return [...counts].filter(([, count]) => count === top || count >= total * USUAL_SHARE).map(([n]) => n).sort((a, b) => a - b);
    };
    // Čím je položka známá (Známé dílo: žárovka, fonograf) a suroviny jídla – i malými písmeny silné, chudou otázku nedoplní
    const KNOWN_FOR_LABELS = new Set(['Známé dílo', 'Známé objevy a díla', 'Cesty a objevy', 'Díla', 'Rekord']);
    // Fakta z plánu nápověd otázky na název (topic.hints, jinak topic.facts), kterými se doplní chudá otázka: bez tvaru názvu, bez faktů,
    // které odpověď prozradí, a jen slabá – bez vlastních jmen (díla, osoby, kluby) a bez údajů, které už říká popis (texts) a které
    // přísné zakrytí v popisu schová (Tesla, SpaceX; letopočet; město). Stát a kuchyně (LAND_LABELS) smí i tak: národnost nechá popis
    // od LAND_TEXT_FROM vidět, fakt ji jen řekne dřív; ostatní místa (kraj, pohoří) s velkým písmenem, když je popis neříká.
    const spareFactsOf = (item, ctx, question, reveals, { core = null, texts = [], typeLabel = '' } = {}) => {
        try {
            const type = (question && question.type) || 'name';
            const plan = (ctx.topic.hints && ctx.topic.hints(item, ctx, type)) || (ctx.topic.facts ? [{ kind: 'facts', facts: ctx.topic.facts(item, ctx, type) }] : []);
            const said = [typeLabel, ...(Array.isArray(texts) ? texts : [])].filter(text => typeof text === 'string' && text).join(' · ');
            const visible = (fact) => { try { return Boolean(said) && Boolean(core && core.isFactVisible) && core.isFactVisible(fact.value, said, fact.label); } catch (error) { return true; } };
            const seen = new Set();
            return (Array.isArray(plan) ? plan : []).filter(step => step && step.kind === 'facts' && Array.isArray(step.facts)).flatMap(step => step.facts)
                .filter(fact => fact && typeof fact.label === 'string' && fact.value !== undefined && fact.value !== null && String(fact.value).trim())
                .map(fact => ({ label: fact.label.trim(), value: String(fact.value).trim() }))
                .filter(fact => fact.label.length <= 30 && fact.value.length <= 80 && !SHAPE_LABELS.has(fact.label) && !KNOWN_FOR_LABELS.has(fact.label)
                    && !INGREDIENT_LABELS.has(fact.label) && !reveals(fact.value))
                .filter(fact => LAND_LABELS.has(fact.label) || (!visible(fact) && (LOCATION_LABELS.has(fact.label) || !/\p{Lu}/u.test(fact.value))))
                .filter(fact => { const key = `${fact.label}|${fact.value}`; if (seen.has(key)) return false; seen.add(key); return true; })
                .slice(0, SPARE_FACTS);
        } catch (error) {
            return [];
        }
    };
    // Vědecký a latinský název bývá odpovědi podobný (Canis familiaris, Hydrogenium, Origanum vulgare = oregano): u známé položky silný
    // fakt (až za větami popisu jako značka), u méně známé slabší
    const NAME_LABELS = new Set(['Vědecký název', 'Latinsky']);
    // Vzorec nebo značka (Ag, NaCl): jak moc prozradí odpověď, záleží na tom, jak je krátký a jestli je položka známá. Značka prvku nebo
    // jednoduchý vzorec známé věci ji skoro řekne (přijde až za větami popisu), u nepříliš známé věci nebo dlouhého vzorce minerálu
    // (Al₂Si₂O₅(OH)₄) nikomu nic neřekne, takže to je slabý fakt a může přijít dřív
    const SYMBOL_LABELS = new Set(['Vzorec', 'Značka']);
    const symbolStrength = (value, known = true) => {
        const length = String(value).replace(/[\s_{}]/g, '').length;
        return length <= 2 ? (known ? 1.2 : 0.5) : length <= 5 ? (known ? 1 : 0.45) : (known ? 0.5 : 0.25);
    };
    const labelScore = (label, fact = null) => (SYMBOL_LABELS.has(label) ? (fact ? symbolStrength(fact.value, fact.known !== false) : 1.2) : STRONG_RELATED.has(label) ? 1 : NAME_LABELS.has(label) ? (fact && fact.known === false ? 0.45 : 1) : PLACE_LABELS.has(label) || RELATED_LABELS.includes(label) ? 0.2 : label === 'Kontinent' ? 0.05 : 0);
    const factScore = (fact) => 0.12 + (/\p{Lu}/u.test(fact.value) ? 0.12 : 0) + ((String(fact.value).match(YEAR) || []).length ? 0.06 : 0) + labelScore(fact.label, fact);
    // Nejsilnější fakt, který ještě smí být v první nápovědě (číslo, rok, obecné slovo nebo jedno jméno – ne stát, dílo ani rodiče)
    const OPENER_MAX = 0.3;
    // Krátké nápovědy jsou slabé (hrubá doba, ano/ne, vzdálenost u míst v Česku), indicie a vzdálenost do světa uprostřed, související
    // jméno (autor, architekt, rodiče) až mezi větami popisu a silné (slavné dílo, kapela, hlavní město) úplně nakonec před fotkou
    const partScore = (part) => {
        if (part.type === 'facts') return part.facts.reduce((total, fact) => total + factScore(fact), 0);
        if (part.type === 'text') return 0.35 + textScore(part.text);
        if (part.type === 'visual') return 0.55;
        if (part.type === 'yesno') return 0.1 + 0.03 * part.items.length;
        if (part.type === 'era') return 0.2;
        if (part.type === 'compass') return part.km <= COMPASS_NEAR_KM ? 0.18 : 0.42;
        if (part.type === 'keywords') return 0.4 + 0.03 * part.words.length;
        if (part.type === 'related') return part.strong ? 1.4 : 0.9;
        // Počet slov odpovědi (od WORDS_FROM): slabá nápověda, slabší než doba
        if (part.type === 'note' && part.words) return WORDS_SCORE;
        // Záložní nápovědy (od FILL_FROM): co to není uprostřed, nejbližší známé místo jako související jméno, počet písmen a vzor
        // s písmeny nakonec
        if (part.type === 'others') return OTHERS_SCORE;
        // Jména postav díla (od STORY_FROM)
        if (part.type === 'cast') return CAST_SCORE;
        if (part.type === 'near') return NEAR_SCORE;
        if (part.type === 'note' && part.letters) return LETTERS_SCORE;
        if (part.type === 'pattern') return PATTERN_SCORE + 0.1 * Math.max(0, (part.shown || 1) - 1);
        if (part.type === 'photo' && part.heavy) return HAZE_SCORE;
        return 0.3;
    };
    const revealScore = (clue) => clue.parts.reduce((sum, part) => sum + partScore(part), 0);

    // --- Krátké nápovědy z dat (místo dlouhých textů): vzdálenost a směr od Prahy, ano/ne, doba, indicie a související jméno ---
    const NBSP = '\u00a0';
    const num = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
    const groupDigits = (value) => String(value).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
    const fold = (text) => String(text || '').toLocaleLowerCase('cs').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

    // Vzdálenost a směr od Prahy (Staroměstské náměstí). Vzdálenost po povrchu Země (haversine), zaokrouhlená podle velikosti
    // (do 100 km na 10 km, do 1 000 km na 50 km, dál na 100 km); směr jako na mapě (loxodroma, stálý kurz): Tokio je na východ
    // a New York na západ, ne „na severovýchod“ a „na severozápad“ podle nejkratší cesty přes sever
    const PRAGUE = { lat: 50.0875, lon: 14.4213 };
    const DIRECTIONS = ['na sever', 'na severovýchod', 'na východ', 'na jihovýchod', 'na jih', 'na jihozápad', 'na západ', 'na severozápad'];
    const COMPASS_MIN_KM = 10;
    // Do této vzdálenosti je to „u nás“ (Česko a těsné okolí): silná, ale brzká nápověda
    const COMPASS_NEAR_KM = 300;
    const RAD = Math.PI / 180;
    const haversineKm = (a, b) => {
        const dLat = (b.lat - a.lat) * RAD;
        const dLon = (b.lon - a.lon) * RAD;
        const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon / 2) ** 2;
        return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
    };
    const bearingDeg = (a, b) => {
        let dLon = (b.lon - a.lon) * RAD;
        if (Math.abs(dLon) > Math.PI) dLon -= Math.sign(dLon) * 2 * Math.PI;
        const clamp = (lat) => Math.max(-89, Math.min(89, lat)) * RAD;
        const dPsi = Math.log(Math.tan(Math.PI / 4 + clamp(b.lat) / 2) / Math.tan(Math.PI / 4 + clamp(a.lat) / 2));
        return (Math.atan2(dLon, dPsi) / RAD + 360) % 360;
    };
    const roundKm = (km) => (km < 100 ? Math.round(km / 10) * 10 : km < 1000 ? Math.round(km / 50) * 50 : Math.round(km / 100) * 100);
    const validCoords = (coords) => Boolean(coords) && Number.isFinite(Number(coords.lat)) && Number.isFinite(Number(coords.lon))
        && Math.abs(Number(coords.lat)) <= 90 && Math.abs(Number(coords.lon)) <= 180;
    // { km, deg (0 = sever, po 45°), dir: 'na sever', text: 'Asi 300 km na sever od Prahy' }; v Praze (do 10 km) bez směru
    const compassOf = (coords) => {
        if (!validCoords(coords)) return null;
        const point = { lat: Number(coords.lat), lon: Number(coords.lon) };
        const km = haversineKm(PRAGUE, point);
        if (km < COMPASS_MIN_KM) return { km: 0, deg: 0, dir: '', text: `Méně než ${COMPASS_MIN_KM} km od středu Prahy` };
        const index = Math.round(bearingDeg(PRAGUE, point) / 45) % 8;
        const rounded = roundKm(km);
        return { km: rounded, deg: index * 45, dir: DIRECTIONS[index], text: `Asi ${groupDigits(rounded)} km ${DIRECTIONS[index]} od Prahy` };
    };
    // Kdy vzdálenost nedává smysl: řeka (souřadnice jsou jen jeden bod dlouhého toku), Česko samo a odpověď s Prahou v názvu
    // (Pražský hrad, Praha 5 – „od Prahy“ by ji prozradilo)
    const compassFor = (data) => {
        if (!data || !validCoords(data.coords)) return null;
        if (data.topic === 'zemepis' && data.category === 'reka') return null;
        if (data.category === 'stat' && data.isCzech) return null;
        if (/(?<![\p{L}])pra(?:h|z)/u.test(fold(data.name))) return null;
        return compassOf(data.coords);
    };

    // Doba jako hrubý údaj: od roku 1800 desetiletí („60. léta 20. století“), od roku 1000 polovina století, dřív století, před rokem
    // 1000 př. n. l. tisíciletí. Století se počítá přesně (1900 je ještě 19. století: „přelom 19. a 20. století“).
    const centuryOf = (year) => (year > 0 ? Math.ceil(year / 100) : -Math.ceil(-year / 100));
    const centuryText = (century) => (century > 0 ? `${century}. století` : `${-century}. století př. n. l.`);
    const inCentury = (year) => ((year % 100) + 100) % 100;
    const halfOf = (year) => (inCentury(year) === 0 || inCentury(year) > 50 ? 2 : 1);
    const decadeOf = (year) => (year >= 1800 && inCentury(year) >= 10 ? inCentury(year) - (inCentury(year) % 10) : null);
    const eraOfYear = (year) => {
        if (!Number.isInteger(year) || year === 0 || year < -10000) return '';
        if (year >= 1000 && inCentury(year) === 0) return `přelom ${centuryOf(year)}. a ${centuryOf(year) + 1}. století`;
        if (year >= 1800) return decadeOf(year) !== null ? `${decadeOf(year)}. léta ${centuryOf(year)}. století` : `začátek ${centuryOf(year)}. století`;
        if (year >= 1000) return `${halfOf(year)}. polovina ${centuryOf(year)}. století`;
        if (year > -1000) return centuryText(centuryOf(year));
        return `${Math.ceil(-year / 1000)}. tisíciletí př. n. l.`;
    };
    // Rozpětí (doba působení, vlády, války): jedno desetiletí nebo dvě sousední, polovina století, století, nebo „19.–20. století“
    const eraOfSpan = (from, to) => {
        if (!Number.isInteger(from) || !Number.isInteger(to) || from === 0 || to === 0) return '';
        if (to < from) [from, to] = [to, from];
        if (from === to) return eraOfYear(from);
        const first = centuryOf(from);
        const last = centuryOf(to);
        if (first === last) {
            const a = decadeOf(from);
            const b = decadeOf(to);
            if (a !== null && b !== null && a === b) return `${a}. léta ${first}. století`;
            if (a !== null && b !== null && b - a === 10) return `${a}. a ${b}. léta ${first}. století`;
            if (first > 0 && halfOf(from) === halfOf(to)) return `${halfOf(from)}. polovina ${first}. století`;
            return centuryText(first);
        }
        if (first > 0) return `${first}.–${last}. století`;
        if (last < 0) return `${-first}.–${-last}. století př. n. l.`;
        return `${centuryText(first)} – ${last}. století n. l.`;
    };

    // Co znamená rok u věci nebo události podle tématu: pole s rokem vzniku (a konce), druh (made = věc, event = událost,
    // found = objev, invent = vynález) a kategorie, kde rok opravdu je rokem vzniku (u hory nebo parku znamená něco jiného)
    const MADE = {
        zemepis: { cats: ['mesto', 'stavba'], keys: ['year'], kind: 'made' },
        architektura: { cats: ['stavby', 'hrady', 'mosty', 'mrakodrapy'], keys: ['y'], kind: 'made' },
        historie: { cats: ['bitva', 'udalosti', 'rise'], keys: ['year', 'from'], ends: ['end', 'to'], kind: 'event' },
        hudba: { cats: ['kapely', 'opery', 'dila'], keys: ['year', 'from'], kind: 'made' },
        literatura: { cats: ['dila', 'hry'], keys: ['year'], kind: 'made' },
        umeni: { cats: ['sochy', 'obrazy'], keys: ['year'], kind: 'made' },
        film: { cats: ['filmy', 'animovane', 'serialy', 'porady', 'vecernicky', 'komiksy'], keys: ['year'], ends: ['end'], kind: 'made' },
        sport: { cats: ['olympiady', 'kluby', 'sportoviste', 'souteze', 'sporty', 'deskove', 'videohry'], keys: ['year', 'opened', 'from'], kind: 'made', events: ['olympiady'] },
        fyzika: { cats: ['vesmir', 'vynalezy', 'mise', 'pojmy'], keys: ['year'], kind: 'found', inventions: ['vynalezy'], events: ['mise'] },
        chemie: { cats: ['prvky'], keys: ['year'], kind: 'found' },
        technika: { cats: ['vynalezy', 'auta', 'vlaky', 'letadla', 'lode', 'elektronika', 'software', 'stavby', 'firmy'], keys: ['year', 'from'], kind: 'made', inventions: ['vynalezy'] },
        jidlo: { cats: ['pokrmy', 'sladkosti', 'syry', 'napoje', 'alkohol'], keys: ['year'], kind: 'made' }
    };
    const ERA_LABELS = { made: 'Doba vzniku', event: 'Doba', found: 'Doba objevu', invent: 'Doba vzniku' };
    const madeOf = (item, topicId) => {
        const rule = MADE[topicId];
        const f = item.f || {};
        if (!rule || !rule.cats.includes(item.c) || num(f.born) !== null) return null;
        const key = rule.keys.find(name => Number.isInteger(f[name]) && f[name] !== 0);
        if (!key) return null;
        const endKey = (rule.ends || []).find(name => Number.isInteger(f[name]) && f[name] !== 0 && f[name] >= f[key]);
        const kind = (rule.events || []).includes(item.c) ? 'event' : (rule.inventions || []).includes(item.c) ? 'invent' : rule.kind;
        return { from: f[key], to: endKey ? f[endKey] : f[key], kind, label: topicId === 'historie' && item.c === 'rise' ? 'Doba trvání' : ERA_LABELS[kind] };
    };
    // Doba působení osobnosti: od úřadu, vlády nebo kariéry (from), jinak od dvaceti let; do konce (to), smrti, nebo dodnes
    // (kdo se narodil před víc než sto lety a smrt v datech nemá, nežije – pak jen do roku, kterým ho data připomínají)
    const personSpan = (f, year) => {
        const born = num(f.born);
        const died = num(f.died);
        if (born === null) return null;
        let start = num(f.from);
        if (start === null) start = died !== null && died - born < 25 ? born : born + 20;
        let end = num(f.to);
        if (end === null) end = died !== null ? died : born >= year - 100 ? year : Math.max(start, num(f.y) || start);
        start = Math.round(Math.min(start, year));
        end = Math.round(Math.min(Math.max(start, end), year));
        // Dlouhé působení, které do dalšího století jen nakoukne (Verdi 1833–1901), patří do jednoho století, ne „19.–20. století“
        if (end - start >= 20 && start > 0) {
            if (inCentury(end) >= 1 && inCentury(end) <= 3) end -= inCentury(end);
            if (inCentury(start) >= 97) start += 101 - inCentury(start);
        }
        return { from: start, to: end };
    };
    const eraOf = (item, topicId, year) => {
        const f = item.f || {};
        if (topicId === 'geologie' || topicId === 'biologie' || topicId === 'mytologie') return null;
        const life = personSpan(f, year);
        if (life) {
            const value = eraOfSpan(life.from, life.to);
            return value ? { label: topicId === 'historie' && item.c === 'panovnik' ? 'Doba vlády' : 'Doba působení', value } : null;
        }
        const made = madeOf(item, topicId);
        if (!made || made.from > year) return null;
        const value = made.to !== made.from ? eraOfSpan(made.from, made.to) : eraOfYear(made.from);
        return value ? { label: made.label, value } : null;
    };

    // Ano/ne: jen výroky, které z dat platí jistě (hranice „víc než X“ není těsně u hodnoty – data bývají zaokrouhlená)
    const pickStep = (value, steps, margin = 0.06, gap = 0) => {
        let best = null;
        for (const step of steps) {
            if (Math.abs(value - step) <= Math.max(step * margin, gap)) continue;
            const distance = Math.abs(Math.log(value / step));
            if (!best || distance < best.distance) best = { step, distance };
        }
        return best ? best.step : null;
    };
    const AGE_STEPS = [10, 20, 50, 100, 200, 500, 1000, 2000];
    // Doba osobnosti (od PERSON_ERA_FROM) sahá i do starověku: faraoni od 3 000 let, stavitelé pyramid přes 4 000
    const PERSON_STEPS = [100, 200, 500, 1000, 2000, 3000, 4000];
    const AGE_QUESTIONS = { made: (step) => `Je to starší než ${groupDigits(step)} let?`, event: (step) => `Stalo se to před víc než ${groupDigits(step)} lety?`,
        found: (step) => `Je objev starší než ${groupDigits(step)} let?`, invent: (step) => `Je vynález starší než ${groupDigits(step)} let?`,
        person: (step) => `Pochází z doby před víc než ${groupDigits(step)} lety?` };
    const ageStatement = (made, year, steps = AGE_STEPS) => {
        const oldest = year - made.from;
        const newest = year - made.to;
        if (newest < 3) return null;
        const step = pickStep((oldest + newest) / 2, steps, 0.06, 2);
        if (!step) return null;
        if (newest > step + Math.max(2, step * 0.06)) return { q: AGE_QUESTIONS[made.kind](step), a: true };
        if (oldest < step - Math.max(2, step * 0.06)) return { q: AGE_QUESTIONS[made.kind](step), a: false };
        return null;
    };
    const HEIGHT_STEPS = { hora: [500, 1000, 1500, 2000, 3000, 4000, 5000, 6000, 7000, 8000], stavba: [10, 20, 50, 100, 200, 300, 500] };
    const POP_STEPS = [[1e4, `10${NBSP}000`], [1e5, `100${NBSP}000`], [1e6, 'milion'], [1e7, `10${NBSP}milionů`], [1e8, `100${NBSP}milionů`], [1e9, 'miliardu']];
    const MASS_STEPS = [[0.01, `10${NBSP}g`], [0.1, `100${NBSP}g`], [1, `1${NBSP}kg`], [10, `10${NBSP}kg`], [100, `100${NBSP}kg`], [1000, 'tunu']];
    const LENGTH_STEPS = [100, 200, 500, 1000, 2000, 3000, 5000];
    const CZECHIA = 'Q213';
    const CZECHIA_AREA = 78871;
    // Státy na pomezí Evropy a Asie (Turecko, Gruzie, Ázerbájdžán, Arménie, Kypr, Kazachstán) a Rusko jako celek: „Je to v Evropě?“
    // by nemělo jednu odpověď
    const BORDER_STATES = new Set(['Q43', 'Q230', 'Q227', 'Q399', 'Q229', 'Q232']);
    const RUSSIA = 'Q159';
    const METALS = new Set(['alkalicke-kovy', 'kovy-alkalickych-zemin', 'ostatni-kovy', 'prechodne-kovy', 'lanthanoidy', 'aktinoidy']);
    const NONMETALS = new Set(['nekovy', 'vzacne-plyny', 'halogeny']);
    // Jak daleko od středu sahá velké místo (stát, ostrov, pohoří): poloměr kruhu stejné plochy, nebo polovina délky, s rezervou
    // na protáhlý tvar; „Je to na jižní polokouli?“ se ptá, jen když je celé místo jistě na jedné straně rovníku
    const extentDeg = (item) => {
        const f = item.f || {};
        const area = num(f.area);
        const length = num(f.len);
        const radius = Math.max(area ? Math.sqrt(area / Math.PI) : 0, length ? length / 2 : 0);
        return (item.c === 'stat' || item.c === 'ostrov' ? 3 : 1) + 1.5 * radius / 111;
    };
    // all = všechny výroky (od čtvrtého jsou záložní nápovědou chudé otázky, riddle.extra), jinak nanejvýš tři
    // Od PERSON_ERA_FROM (20. 12. 2026, hlášení hráče k Tajemné otázce 19. 12. – faraon s nápovědou „Žije ještě? Ne“: „Zrovna u faraona
    // je jasné, že už nežije“; dřívější dny zůstávají, jak byly): u osobnosti, která by dnes nemohla žít (narozená před víc než 110 lety),
    // je „Žije ještě?“ jasné už z druhu (faraon, římský císař, antický filozof). Místo ní přijde doba („Pochází z doby před víc než
    // 3 000 lety?“, od narození do smrti, bez data smrti 60 let), u osobnosti z posledních 200 let, kde doba vyjde těsně u hranice, zůstane
    // „Žije ještě?“ a u starší nic. Žijící a zemřelí v posledních 110 letech mají „Žije ještě?“ dál (odpověď z druhu jasná není).
    const PERSON_ERA_FROM = '2026-12-20';
    const yesNoOf = (item, { topicId, coords, continent, year, typeLabel = '', all = false, day = '' }) => {
        const f = item.f || {};
        const groups = new Set(item.g || []);
        const where = [];
        const when = [];
        const what = [];
        // Kde: kontinent a polokoule (jen u míst). V okolí Prahy je Evropa jasná, tam se neptá.
        if (validCoords(coords) && continent) {
            const states = item.co || [];
            const border = states.some(id => BORDER_STATES.has(id)) || (item.c === 'stat' && item.q === RUSSIA);
            if (!border && haversineKm(PRAGUE, coords) > 600) where.push({ q: 'Je to v Evropě?', a: continent === 'EU' });
            if (continent !== 'EU' && !(topicId === 'zemepis' && item.c === 'reka') && Math.abs(coords.lat) > extentDeg(item)) {
                where.push({ q: 'Je to na jižní polokouli?', a: coords.lat < 0 });
            }
        }
        if ((topicId === 'zemepis' || topicId === 'vlajky') && groups.has('hlavni-mesta') && !fold(typeLabel).includes('hlavni mesto')) where.push({ q: 'Je to hlavní město státu?', a: true });
        // Kdy: osobnost nežije, věc nebo událost je starší než…
        if (num(f.born) !== null) {
            const born = num(f.born);
            const died = num(f.died);
            if (String(day) >= PERSON_ERA_FROM && born < year - 110) {
                const era = ageStatement({ from: born, to: died !== null && died >= born ? died : born + 60, kind: 'person' }, year, PERSON_STEPS);
                if (era) when.push(era);
                else if (born >= year - 200) when.push({ q: 'Žije ještě?', a: false });
            } else if (died !== null || born < year - 110) when.push({ q: 'Žije ještě?', a: false });
        } else {
            const made = madeOf(item, topicId);
            // Od ZNAME_FROM se u filmu, pořadu, hry a programu neptá na 100 a víc let (Je to starší než 100 let? u seriálu nic neřekne)
            const young = String(day) >= ZNAME_FROM && (topicId === 'film' || ['videohry', 'elektronika', 'software'].includes(item.c));
            const statement = made && ageStatement(made, year, young ? AGE_STEPS.filter(step => step < 100) : AGE_STEPS);
            if (statement) when.push(statement);
        }
        // Co: velikost, ocenění a vlastnosti, které data uvádějí přesně
        const more = (q, value, step) => { if (step !== null) what.push({ q, a: value > step }); };
        if (topicId === 'zemepis') {
            const height = item.c === 'hora' ? num(f.elev) : item.c === 'stavba' ? num(f.h) : null;
            if (height !== null && height > 0) { const step = pickStep(height, HEIGHT_STEPS[item.c]); more(`Je vyšší než ${groupDigits(step)} m?`, height, step); }
            const pop = ['mesto', 'stat', 'ostrov'].includes(item.c) ? num(f.pop) : null;
            if (pop !== null && pop > 0) {
                const step = pickStep(pop, POP_STEPS.map(([value]) => value), 0.08);
                if (step !== null) more(`Má víc než ${POP_STEPS.find(([value]) => value === step)[1]} obyvatel?`, pop, step);
            }
            const area = ['stat', 'ostrov', 'jezero'].includes(item.c) ? num(f.area) : null;
            if (area !== null && area >= 5000 && item.q !== CZECHIA && Math.abs(area / CZECHIA_AREA - 1) > 0.08) what.push({ q: 'Je větší než Česko?', a: area > CZECHIA_AREA });
            const length = item.c === 'reka' ? num(f.len) : null;
            if (length !== null && length > 0) { const step = pickStep(length, LENGTH_STEPS); more(`Je delší než ${groupDigits(step)} km?`, length, step); }
        }
        if (f.unesco || ((topicId === 'zemepis' || topicId === 'architektura') && groups.has('unesco'))) what.push({ q: 'Je na seznamu UNESCO?', a: true });
        if (topicId === 'biologie') {
            if (['VU', 'EN', 'CR'].includes(f.iucn)) what.push({ q: 'Je to ohrožený druh?', a: true });
            else if (f.iucn === 'LC') what.push({ q: 'Je to ohrožený druh?', a: false });
            else if (f.iucn === 'EX' || f.iucn === 'EW') what.push({ q: 'Je to vyhynulý druh?', a: true });
            // Od ZNAME_FROM bez hmotnosti divokých zvířat: data míchají mláďata a dospělé (MIXED_SIZES)
            const mass = String(day) >= ZNAME_FROM && MIXED_SIZES.has(item.c) ? null : num(f.mass);
            if (mass !== null && mass > 0) {
                const step = pickStep(mass, MASS_STEPS.map(([value]) => value), 0.1);
                if (step !== null) more(`Může vážit víc než ${MASS_STEPS.find(([value]) => value === step)[1]}?`, mass, step);
            }
            if (groups.has('nase-priroda')) what.push({ q: 'Vyskytuje se v naší přírodě?', a: true });
            if (groups.has('domaci-zvirata')) what.push({ q: 'Je to domácí zvíře?', a: true });
        }
        if (topicId === 'chemie' && item.c === 'prvky') {
            if (METALS.has(f.fam)) what.push({ q: 'Je to kov?', a: true });
            else if (NONMETALS.has(f.fam)) what.push({ q: 'Je to kov?', a: false });
            const melt = num(f.melt);
            const boil = num(f.boil);
            if (f.fam === 'vzacne-plyny' || (boil !== null && boil < 10)) what.push({ q: 'Je za pokojové teploty plyn?', a: true });
            else if ((boil !== null && boil > 30) || (melt !== null && melt > 30)) what.push({ q: 'Je za pokojové teploty plyn?', a: false });
        }
        if (topicId === 'geologie' && Array.isArray(f.h) && f.h.length === 2 && f.h.every(value => num(value) !== null)) {
            // Mohsova stupnice: nehet má tvrdost asi 2,5, sklo asi 5,5
            if (f.h[1] <= 2) what.push({ q: 'Dá se poškrábat nehtem?', a: true });
            else if (f.h[0] >= 3) what.push({ q: 'Dá se poškrábat nehtem?', a: false });
            if (f.h[0] >= 6) what.push({ q: 'Je tvrdší než sklo?', a: true });
            else if (f.h[1] <= 5) what.push({ q: 'Je tvrdší než sklo?', a: false });
        }
        if (num(f.gold) > 0) what.push({ q: 'Má olympijské zlato?', a: true });
        if (f.nobel) what.push({ q: 'Má Nobelovu cenu?', a: true });
        if (f.osc && num(f.born) !== null) what.push({ q: 'Má Oscara?', a: true });
        // Nanejvýš tři (s all všechny), střídavě kde, kdy a co
        const result = [];
        const rounds = all ? Math.max(where.length, when.length, what.length) : 3;
        const room = () => all || result.length < 3;
        for (let i = 0; room() && i < rounds; i++) [where, when, what].forEach(list => { if (list[i] && room()) result.push(list[i]); });
        return result;
    };

    // Indicie: krátká slova ze strukturovaných faktů (sloh, směr, žánr, materiál, řád, oblast boha…) a okruhů položky. Nikdy z volného
    // textu; slovo nesmí prozradit odpověď, stát ani národnost (přísné zakrytí ho nechá beze změny) a nesmí opakovat druh položky.
    const KEYWORD_LABELS = ['Sloh', 'Směr', 'Období', 'Žánr', 'Jazyk', 'Materiál', 'Technika', 'Sport', 'Post', 'Disciplína', 'Vybavení', 'Řád', 'Čeleď', 'Jedlost',
        'Skupina FCI', 'Oblast', 'Symboly', 'Skupina', 'Složení', 'Využití', 'Druh', 'Veličina', 'Život'];
    // Okruhy, které už řekla nápověda ano/ne
    const YESNO_GROUPS = new Set(['hlavni-mesta', 'unesco', 'nase-priroda', 'domaci-zvirata']);
    const CONTINENT_WORD = /(?<![\p{L}])(?:evrop|asi[ei]|asij|afri|ameri|austral|oceani|antarkt)/u;
    // Okruh podle doby (Šedesátá léta, Středověk, Literatura 19. století) by jen opakoval nápovědu Doba
    const ERA_WORD = /(?<![\p{L}])(?:leta?|stoleti|tisicileti|pravek|starovek|stredovek|novovek)(?![\p{L}])/u;
    const wordsOf = (text) => fold(text).split(/[^\p{L}]+/u).filter(word => word.length >= 4);
    // Společný začátek slova (most × Mosty a přehrady, tenis × tenistka); size = kolik písmen se porovná
    const sharesStem = (text, others, size = 4) => wordsOf(text).some(word => word.length >= size && others.some(other => other.length >= size && other.slice(0, size) === word.slice(0, size)));
    // Dvě indicie se stejným slovem (pop rock × Rock a punk, sci-fi × Sci-fi a fantasy) nebo jedna uvnitř druhé (elektropop × Pop)
    const overlaps = (a, b) => {
        const words = (text) => fold(text).split(/[^\p{L}]+/u).filter(word => word.length >= 3);
        const left = words(a);
        const right = words(b);
        return left.some(word => right.includes(word)) || (left.length === 1 && fold(b).includes(left[0])) || (right.length === 1 && fold(a).includes(right[0]));
    };
    const listOf = (value) => String(value || '').split(/,\s+/).map(part => part.trim()).filter(Boolean);
    // Jména souvisejících osob v textových nápovědách (od NAMES_FROM; dřívější dny, už rozehrané nebo zamrzlé na serveru, zůstávají
    // celé zakryté): „Byl synem krále Átrea a jeho manželky Áeropé, manžel Klytaimnéstry…“ místo „synem krále [***] a … [***]“.
    // Vidět zůstane jen jméno osoby, kterou data znají: osoba tématu (kategorie „Kdo to je?“, ne místo s polohou), příbuzný či tvůrce
    // z faktů položky nebo příbuzný osoby zmíněné v textu (Chrysothemis ze sourozenců Oresta). Zakryté zůstane vše, co odpověď
    // prozradí (tvar jména, společný kořen, zkratka – answerGuard), státy, národnosti a světadíly, místa a ostatní vlastní jména.
    const NAMES_FROM = '2026-11-25';
    const MAX_NAMES = 24;
    // Koncovka pádu za kmenem jména (Átre-a, Klytaimnéstr-y, Orest-ovi, Aigisth-em, Ífigene-iu, Klytaimnéstr-ou)
    const CASE_TAIL = /^(?:[aeiouy]{0,3}|[aeiouy]?(?:m|mi|ch|ho|mu|ovi|ov[aeiouy]|ovou))$/;
    const PERSON_LABELS = new Set(['Architekt', 'Architekti', 'Autor', 'Libreto', 'Objevitel', 'Vynálezce', 'Otec', 'Matka', 'Rodiče', 'Partner', 'Partnerka',
        'Partnerky', 'Partneři', 'Sourozenec', 'Sourozenci', 'Děti', 'Členové']);
    const personValues = (facts) => (facts || []).filter(fact => fact && PERSON_LABELS.has(fact.label))
        .flatMap(fact => listOf(fact.value)).flatMap(value => value.split(/\s+a\s+/)).map(value => value.trim()).filter(value => /^\p{Lu}/u.test(value));
    // Mezi křestním jménem a příjmením smí být jen mezera nebo předložka jména (Leonarda da Vinciho)
    const ROMAN = /^[IVXLC]+$/;
    // Přídomky a tituly ve jménech osob (Erik IX. Svatý, Karel Veliký) samy jménem nejsou (Svaté říše římské)
    const NAME_TITLES = new Set(['svaty', 'svata', 'svate', 'veliky', 'velika', 'velky', 'velka', 'starsi', 'mladsi', 'dobry', 'hrozny', 'krasny', 'slavny', 'smely',
        'saint', 'sankt', 'san', 'santa', 'sir', 'lord', 'lady', 'king', 'queen', 'don', 'dona', 'mistr', 'papez', 'kral', 'kralovna', 'cisar', 'knize', 'princ', 'princezna']);
    const NAME_GAP = /^[ \u00a0]+(?:(?:da|de|di|del|della|van|von|der|den|la|le|du|z|ze|al|el|ibn|bin)[ \u00a0]+)*$/u;
    const shownNamesOf = (item, { ctx, core, facts, texts, reveals, namesCountry }) => {
        // Vlastní jména uprostřed vět (co by přísné zakrytí zakrylo), v pořadí; joined = navazuje na předchozí jméno (Franka Herberta)
        const runs = texts.map(text => {
            let value = String(text || '');
            const nat = nationalityPattern();
            if (nat) value = value.replace(nat, MARK);
            // Zakrytá odpověď ([***]) vedle jména patří k němu: „[***] Joliot-Curieové“ se neodkryje napůl
            const found = [...value.matchAll(/\[\*\*\*\]|\p{Lu}[\p{L}\-']*/gu)].filter(match => match[0] === MARK || midSentence(value, match.index));
            return found.map((match, i) => ({ word: match[0], joined: i > 0 && NAME_GAP.test(value.slice(found[i - 1].index + found[i - 1][0].length, match.index)) }));
        });
        if (!runs.some(run => run.some(entry => entry.word !== MARK))) return [];
        const extra = core.genericWordsOf ? core.genericWordsOf(ctx) : null;
        const isGeneric = (word) => (core.isGenericWord ? core.isGenericWord(word, extra) : false);
        const personCategories = new Set((ctx.topic.categories || []).filter(entry => /^Kdo\b/.test(entry.question || '')).map(entry => entry.key));
        const placeOf = (other) => Boolean(ctx.topic.coords && validCoords(ctx.topic.coords(other, ctx)));
        const people = (ctx.items || []).filter(other => other && other !== item && other.q !== item.q && other.n && personCategories.has(other.c) && !placeOf(other));
        // Slova jména (velkým písmenem, bez obecných slov a římských číslic) jako kmeny: Átreus → atre (Átrea), Orestés → orest (Oresta),
        // Klytaimnéstra → klytaimnestr (Klytaimnéstry); slovo textu je tvarem jména jen s běžnou pádovou koncovkou (Tróje není Trojan)
        const partsOf = (name) => String(name || '').split(/[^\p{L}\-']+/u).filter(part => part.length >= 3 && /^\p{Lu}/u.test(part) && !ROMAN.test(part) && !isGeneric(part) && !NAME_TITLES.has(fold(part)))
            .map(part => { const plain = fold(part); const bare = plain.replace(/(?:os|us|es|as)$/, ''); return { plain, stems: [...new Set([plain, bare, bare.replace(/[aeiouy]+$/, '')])].filter(stem => stem.length >= 4) }; });
        const formOf = (word, part) => { const plain = fold(word); return plain === part.plain || part.stems.some(stem => plain.startsWith(stem) && CASE_TAIL.test(plain.slice(stem.length))); };
        // Slova textu, která jsou tvarem jména: příjmení (poslední slovo), křestní jméno jen těsně před ním – samotné křestní jméno
        // (Zlata, Emma) by odkrylo i Zlatého glóbu nebo cenu Emmy
        const matches = (names) => {
            const hit = new Set();
            for (const parts of names) {
                if (!parts.length) continue;
                const last = parts[parts.length - 1];
                const given = parts.slice(0, -1);
                runs.forEach(run => run.forEach((entry, i) => {
                    if (!formOf(entry.word, last)) return;
                    hit.add(entry.word);
                    for (let j = i; j > 0 && run[j].joined && given.some(part => formOf(run[j - 1].word, part)); j--) hit.add(run[j - 1].word);
                }));
            }
            return hit;
        };
        // Osoby tématu zmíněné v textu přidají své příbuzné (sourozenci Oresta = dcery Agamemnóna)
        const mentioned = people.filter(other => matches([partsOf(other.n)]).size);
        const relatives = mentioned.slice(0, 12).flatMap(other => { try { return personValues(ctx.topic.facts(other, ctx, 'result')); } catch (error) { return []; } });
        const found = matches([...new Set([...mentioned.map(other => other.n), ...personValues(facts), ...relatives])].map(partsOf));
        const shown = new Set([...found].filter(word => word.length >= 3 && !hasNationality(word) && !namesCountry(word) && !CONTINENT_WORD.test(fold(word)) && !isGeneric(word) && !reveals(word)));
        // Víceslovné vlastní jméno jen celé: „[***] Yorku“ (New York × Thom Yorke) ani „Lee [***]“ (Lee Ranaldo) by nic neřekly, nebo
        // by napověděly místo; římská číslice za jménem panovníka (Leopolda I.) zůstane s ním
        const blocked = new Set();
        const numerals = new Set();
        runs.forEach(run => {
            let segment = [];
            const close = () => {
                const names = segment.filter(word => !ROMAN.test(word));
                if (names.some(word => shown.has(word))) {
                    if (names.some(word => !shown.has(word))) names.forEach(word => blocked.add(word));
                    else segment.filter(word => ROMAN.test(word)).forEach(word => numerals.add(word));
                }
                segment = [];
            };
            run.forEach(entry => { if (!entry.joined) close(); segment.push(entry.word); });
            close();
        });
        return [...[...shown].filter(word => !blocked.has(word)), ...numerals].slice(0, MAX_NAMES);
    };
    // Jména souvisejících osob pro už sestavenou otázku dne bez riddle.names (otázka z doby před NAMES_FROM, zamrzlá na serveru):
    // app.js je spočítá při otevření z dat otázky a kontextu tématu a buildClues je jen ukáže (pořadí nápověd se nezmění).
    // Od SHOWN_NAMES_FROM (24. 11. 2026, hlášení hráče – změna i pro rozehraný den se souhlasem; tipy, body ani statistiky na textu
    // nápověd nezávisí)
    const SHOWN_NAMES_FROM = '2026-11-24';
    const relatedNames = (item, { ctx, question, facts = [], texts = [] } = {}) => {
        try {
            const core = coreApi();
            if (!item || !ctx || !ctx.topic || !core || !question || !Array.isArray(texts) || !texts.length) return [];
            const reveals = answerGuard(core, question, item, ctx);
            const countryNames = Object.values(ctx.countries || {}).map(country => fold(country && country.name)).filter(name => name.length >= 3);
            const namesCountry = (text) => { const value = ` ${fold(text).replace(/[^\p{L}]+/gu, ' ')} `; return countryNames.some(name => value.includes(` ${name.replace(/[^\p{L}]+/gu, ' ')} `)); };
            const list = Array.isArray(facts) ? facts.filter(fact => fact && fact.label && fact.value !== undefined && fact.value !== '') : [];
            return shownNamesOf(item, { ctx, core, facts: list, texts, reveals, namesCountry });
        } catch (error) {
            return [];
        }
    };
    // Texty otázky dne, ve kterých se jména hledají (popis a úryvky z článku) – stejné při sestavení (app.js) i dodatečně
    const roundTexts = (data) => [data && data.questionText, ...((data && Array.isArray(data.hints) ? data.hints : [])
        .filter(hint => hint && (hint.kind === 'excerpt' || hint.kind === 'text') && hint.text).map(hint => hint.text))].filter(text => typeof text === 'string' && text);

    // Od FILL_FROM (30. 11. 2026, zpětná vazba hráče k Tajemné otázce 30. 11. – znak Pyšel, 5. nápověda „Bez nové nápovědy“: „Vždycky musí
    // být nějaká nápověda.“, dřív už 18. 11. „Chci nápovědy vždy, aspoň malé, cokoliv“): každá hodina má skutečnou novou nápovědu, žádná
    // není prázdná ani neopakuje dřívější. Když materiál otázky dojde, doplní ho záložní nápovědy, nejdřív z dat: další fakta položky, nejbližší
    // známé místo, další indicie a výroky ano/ne (riddle.extra z dat tématu; u otázky sestavené dřív data.extra, app.js je spočítá při otevření),
    // co to není (nesprávné možnosti, které tajemná otázka jinak neukazuje); až nakonec počet písmen a první písmeno, poslední před fotkou.
    // Od FILL_ORDER_FROM se záložní nápovědy řadí mezi ostatní podle síly (revealScore); 30. 11. byl den už rozehraný, odkryté nápovědy se
    // nemění a záložní přijdou až za ně. Dřívější dny: prázdné hodiny nahradí záložní nápovědy na stejném místě, ostatní zůstanou.
    const FILL_FROM = '2026-11-30';
    const FILL_ORDER_FROM = '2026-12-01';
    const EXTRA_FACTS = 8;
    const EXTRA_YESNO = 4;
    const EXTRA_WORDS = 2;
    const OTHERS_SCORE = 0.6;
    const NEAR_SCORE = 1;
    const LETTERS_SCORE = 1.2;
    const PATTERN_SCORE = 1.6;
    const HAZE_SCORE = 0.5;
    const VOWELS = 'aáeéěiíoóuúůyý';
    // Čím je položka známá (Známé dílo) prozradí skoro všechno: jako záložní nápověda až na konci
    const KNOWN_FOR_BOOST = 0.8;
    // Fakta položky (výsledek tématu) jako záložní nápovědy: bez tvaru názvu, bez faktů, které odpověď prozradí, a bez hodnot, které
    // jen opakují druh (Chod: dezert u dezertu)
    const extraFactsOf = (list, { reveals, kinds }) => {
        const seen = new Set();
        return (list || []).map(fact => ({ label: String(fact.label).trim(), value: String(fact.value).trim() }))
            .filter(fact => fact.label && fact.value && fact.label.length <= 30 && fact.value.length <= 80 && !SHAPE_LABELS.has(fact.label) && !reveals(fact.value))
            .filter(fact => { const plain = wordsOf(fact.value); return !plain.length || !plain.every(word => kinds.some(kind => kind.slice(0, 4) === word.slice(0, 4))); })
            .filter(fact => { const key = `${fact.label}|${fact.value}`; if (seen.has(key)) return false; seen.add(key); return true; })
            .slice(0, EXTRA_FACTS);
    };
    // Nejbližší známé místo: jiná známá položka téže kategorie tématu (město u města, hora u hory, stavba u stavby), bodová (ne stát,
    // kraj, pohoří ani moře), u míst s počtem obyvatel aspoň stejně velká, do NEAR_MAX_KM; jméno nesmí prozradit odpověď ani stát
    const NEAR_CATEGORIES = { zemepis: new Set(['mesto', 'hora', 'priroda', 'stavba', 'dedictvi']), vlajky: new Set(['cesko', 'mesta']), architektura: null,
        sport: new Set(['kluby', 'sportoviste']), technika: new Set(['stavby']) };
    const AREA_TYPE = /(?<![\p{L}])(?:kraj|země|region|oblast|stát|provincie|část|moře|pohoří|souostroví|park|krajina|metro(?!pol)|rezervace|údolí|poloostrov)/u;
    const POINT_EXTENT = 1.3;
    const NEAR_MIN_KM = 0.3;
    const NEAR_MAX_KM = 300;
    const pointLike = (entry) => !AREA_TYPE.test(String(entry.ty || '').toLocaleLowerCase('cs')) && extentDeg(entry) <= POINT_EXTENT;
    const nearOf = (item, { ctx, point, reveals, namesCountry }) => {
        const allowed = NEAR_CATEGORIES[ctx.topic.id];
        if (!point || allowed === undefined || (allowed && !allowed.has(item.c)) || !ctx.topic.coords || !pointLike(item)) return null;
        const pop = num((item.f || {}).pop);
        let best = null;
        for (const other of ctx.items || []) {
            if (!other || other.q === item.q || other.c !== item.c || other.k !== 1 || !other.n || !pointLike(other)) continue;
            const otherPop = num((other.f || {}).pop);
            if (pop !== null && otherPop !== null && otherPop < pop) continue;
            const where = ctx.topic.coords(other, ctx);
            if (!validCoords(where)) continue;
            const km = haversineKm(point, { lat: Number(where.lat), lon: Number(where.lon) });
            if (km < NEAR_MIN_KM || km > NEAR_MAX_KM || (best && km >= best.km)) continue;
            if (namesCountry(other.n) || CONTINENT_WORD.test(fold(other.n)) || hasNationality(other.n) || reveals(other.n)) continue;
            best = { name: other.n, km };
        }
        return best ? { name: best.name, km: best.km < 1 ? 0 : best.km < 10 ? Math.round(best.km) : roundKm(best.km) } : null;
    };
    // Záložní nápovědy z uložených dat (localStorage, server): jen v očekávaném tvaru
    const cleanExtra = (raw) => {
        if (!raw || typeof raw !== 'object') return { yesno: [], facts: [], words: [], near: null };
        const yesno = (Array.isArray(raw.yesno) ? raw.yesno : []).filter(entry => entry && shortText(entry.q) && typeof entry.a === 'boolean').slice(0, EXTRA_YESNO)
            .map(entry => ({ q: shortText(entry.q), a: entry.a }));
        const facts = (Array.isArray(raw.facts) ? raw.facts : []).filter(fact => fact && shortText(fact.label, 30) && shortText(fact.value, 80) && !SHAPE_LABELS.has(shortText(fact.label, 30)))
            .slice(0, EXTRA_FACTS).map(fact => ({ label: shortText(fact.label, 30), value: shortText(fact.value, 80) }));
        const words = (Array.isArray(raw.words) ? raw.words : []).map(word => shortText(word, 32)).filter(Boolean).slice(0, EXTRA_WORDS);
        const near = raw.near && shortText(raw.near.name, 60) && Number.isInteger(raw.near.km) && raw.near.km >= 0 && raw.near.km <= 1000
            ? { name: shortText(raw.near.name, 60), km: raw.near.km } : null;
        return { yesno, facts, words, near };
    };
    const hasExtra = (extra) => Boolean(extra && (extra.yesno.length || extra.facts.length || extra.words.length || extra.near));
    // Vlajka státu (od PLAN_FROM): barvy z barevného podpisu sg (mřížka 12 × 6 z scripts/build-vlajky.mjs, písmena podle PALETTE; barva
    // aspoň na FLAG_MIN_CELLS políčkách, od nejčastější) a co na vlajce je podle sbírek položky (g). Hvězda a půlměsíc bývají malé,
    // takže se v mřížce barvou neprojeví, ale ve sbírce jsou
    const FLAG_COLORS = { W: 'bílá', S: 'šedá', K: 'černá', R: 'červená', M: 'vínová', O: 'oranžová', Y: 'žlutá', G: 'zelená', B: 'modrá', L: 'světle modrá', N: 'hnědá' };
    const FLAG_MOTIFS = { hvezdy: 'hvězdy', pulmesic: 'půlměsíc', slunce: 'slunce', 'skandinavske-krize': 'skandinávský kříž', 'britska-vlajka': 'britská vlajka v rohu', trikolory: 'tři pruhy' };
    const FLAG_MIN_CELLS = 3;
    const FLAG_COLORS_SCORE = 0.16;
    const FLAG_MOTIFS_SCORE = 0.45;
    const flagOf = (item, day) => {
        if (String(day) < PLAN_FROM || !item || item.c !== 'vlajka' || typeof item.sg !== 'string') return null;
        const counts = new Map();
        for (const letter of item.sg) if (FLAG_COLORS[letter]) counts.set(letter, (counts.get(letter) || 0) + 1);
        const colors = [...counts].filter(([, count]) => count >= FLAG_MIN_CELLS).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([letter]) => FLAG_COLORS[letter]).slice(0, 5);
        const motifs = (item.g || []).map(group => FLAG_MOTIFS[group]).filter(Boolean).slice(0, 3);
        return colors.length || motifs.length ? { colors, motifs } : null;
    };
    // Známost položky (od PLAN_FROM): pořadí mezi známými položkami kategorie (data jsou v kategorii seřazená podle známosti), 0 = nejznámější
    const fameOf = (item, items) => {
        const peers = (items || []).filter(other => other && other.c === item.c && other.k === 1 && !other.nq);
        const at = peers.findIndex(other => other.q === item.q);
        return at >= 0 ? { fame: Math.round((1000 * at) / peers.length) / 1000 } : {};
    };
    const riddleOf = (item, { ctx, question, typeLabel = '', facts = [], year = new Date().getUTCFullYear(), day = '', texts = [] } = {}) => {
        try {
            if (!item || !ctx || !ctx.topic) return null;
            const core = coreApi();
            const topicId = ctx.topic.id;
            const coords = ctx.topic.coords ? ctx.topic.coords(item, ctx) : null;
            const continent = core && ctx.countries && (item.co || []).length ? core.getContinent(item, ctx.countries) : '';
            const reveals = answerGuard(core, question, item, ctx);
            const countryNames = Object.values(ctx.countries || {}).map(country => fold(country && country.name)).filter(name => name.length >= 3);
            const namesCountry = (text) => { const value = ` ${fold(text).replace(/[^\p{L}]+/gu, ' ')} `; return countryNames.some(name => value.includes(` ${name.replace(/[^\p{L}]+/gu, ' ')} `)); };
            const category = (ctx.topic.categories || []).find(entry => entry.key === item.c) || {};
            const kinds = [typeLabel, item.ty, category.one, category.label, ctx.topic.title].flatMap(wordsOf);
            const list = Array.isArray(facts) ? facts.filter(fact => fact && fact.label && fact.value !== undefined && fact.value !== '') : [];
            const factValues = (label) => list.filter(fact => fact.label === label).flatMap(fact => listOf(fact.value));
            // Indicie: nejdřív první hodnota každého faktu, pak okruhy, pak druhé hodnoty faktů
            const sources = KEYWORD_LABELS.map(factValues).filter(values => values.length);
            const collections = new Map((ctx.collections || []).map(entry => [entry.id, entry.label]));
            // Okruh jako výčet („Kostely, kláštery a mešity“) nebo podle doby indicií není
            const groupLabels = (item.g || []).filter(id => !YESNO_GROUPS.has(id)).map(id => collections.get(id))
                .filter(label => label && !label.includes(',') && !ERA_WORD.test(fold(label)));
            const candidates = [...sources.map(values => values[0]), ...groupLabels, ...sources.map(values => values[1]).filter(Boolean)];
            // Jméno z faktů (Sbírka: Louvre, Město: Praha) indicií není, je to související jméno; Prahu už říká vzdálenost od Prahy
            const names = new Set(RELATED_LABELS.flatMap(factValues).map(fold));
            // Nanejvýš tři indicie; další (nebo jediná, ta sama indicií není) jsou záložní nápovědou (riddle.extra.words)
            const keywords = [];
            for (const raw of candidates) {
                const word = String(raw).trim();
                if (keywords.length >= 3 + EXTRA_WORDS) break;
                if (word.length < 3 || word.length > 28 || word.split(/\s+/).length > 4 || /\d/.test(word) || !/\p{L}/u.test(word)) continue;
                if (strongMask(word) !== word || CONTINENT_WORD.test(fold(word)) || namesCountry(word) || sharesStem(word, kinds)) continue;
                if (names.has(fold(word)) || /(?<![\p{L}])pra[hz]/u.test(fold(word))) continue;
                // Dvě indicie o tomtéž (šelmy z řádu i z okruhu, rock a „Rock a punk“) by jen zabraly místo
                if (keywords.some(other => fold(other) === fold(word) || sharesStem(word, wordsOf(other), 5) || overlaps(word, other))) continue;
                if (reveals(word)) continue;
                keywords.push(word);
            }
            const clues = keywords.slice(0, 3);
            let related = null;
            for (const label of RELATED_LABELS) {
                const value = factValues(label)[0];
                if (!value || value.length > 48 || !/\p{L}/u.test(value) || namesCountry(value) || CONTINENT_WORD.test(fold(value))) continue;
                // Národnost (české stavovské povstání) by prozradila zemi stejně jako v textu
                if (hasNationality(value)) continue;
                if (clues.some(word => fold(word) === fold(value)) || reveals(value)) continue;
                related = { name: value, strong: STRONG_RELATED.has(label) };
                break;
            }
            const shown = core && String(day) >= NAMES_FROM && Array.isArray(texts) && texts.length
                ? relatedNames(item, { ctx, question, facts: list, texts }) : [];
            // Pro nápovědy od WORDS_FROM: typické počty slov názvu v kategorii a fakta, kterými se doplní chudá otázka
            const usualWords = usualWordsOf(item, ctx.items);
            const spare = spareFactsOf(item, ctx, question, reveals, { core, texts, typeLabel });
            const point = validCoords(coords) ? { lat: Number(coords.lat), lon: Number(coords.lon) } : null;
            const statements = yesNoOf(item, { topicId, coords: point, continent, year, typeLabel, all: true, day });
            // Záložní nápovědy (od FILL_FROM): další výroky ano/ne, další indicie, fakta z dat a nejbližší známé místo
            const extra = cleanExtra({
                yesno: statements.slice(3),
                words: keywords.length >= 2 ? keywords.slice(3) : keywords,
                facts: extraFactsOf(list, { reveals, kinds }),
                near: nearOf(item, { ctx, point, reveals, namesCountry })
            });
            return {
                yesno: statements.slice(0, 3),
                era: eraOf(item, topicId, year),
                keywords: keywords.length >= 2 ? clues : [],
                related,
                ...(shown.length ? { names: shown } : {}),
                ...(usualWords.length ? { usualWords } : {}),
                ...(spare.length ? { spare } : {}),
                ...(hasExtra(extra) ? { extra } : {}),
                ...(topicId === 'vlajky' && flagOf(item, day) ? { flag: flagOf(item, day) } : {}),
                ...(String(day) >= PLAN_FROM ? fameOf(item, ctx.items) : {})
            };
        } catch (error) {
            return null;
        }
    };
    // Záložní nápovědy pro otázku dne sestavenou bez riddle.extra (před FILL_FROM, i zamrzlou na serveru): app.js je spočítá při otevření
    // z dat otázky a kontextu tématu a buildClues je jen použije (data.extra); tipy, body ani statistiky na textu nápověd nezávisí
    const extraOf = (item, options = {}) => {
        const riddle = riddleOf(item, { ...options, day: '' });
        return riddle && riddle.extra ? riddle.extra : null;
    };
    // Prozrazuje text odpověď? Stejné zakrytí jako popis otázky (hideAnswer) a stejná kontrola jako fakta nápověd (factRevealsAnswer:
    // tvar jména, společný kořen, zkratka); bez jádra je podezřelé všechno
    const answerGuard = (core, rawQuestion, item, ctx) => {
        if (!core || !rawQuestion || !core.hideAnswer) return () => true;
        // Možnosti tajemná otázka neukazuje: zakrývá se jen odpověď, ne jména nesprávných možností (kočkovití × Kočka bažinná)
        const question = { ...rawQuestion, choices: (rawQuestion.choices || []).filter(choice => choice && choice.correct) };
        const answers = core.answerNamesFor(question, item, ctx);
        const extra = core.genericWordsOf(ctx);
        const rootNames = answers.length ? core.specificWords(answers, extra) : '';
        return (text) => {
            const value = String(text || '');
            if (!value.trim()) return true;
            try {
                return core.hideAnswer(value, question, item, ctx).includes(MARK)
                    || core.factRevealsAnswer({ value }, answers, { isGeneric: (word) => core.isGenericWord(word, extra), rootNames });
            } catch (error) {
                return true;
            }
        };
    };
    const letterCount = (name) => (String(name || '').match(/[\p{L}\p{N}]/gu) || []).length;
    const wordCount = (name) => String(name || '').trim().split(/\s+/).filter(Boolean).length;
    // Uložená otázka dne pochází z localStorage: krátké nápovědy jen v očekávaném tvaru (starší otázka je nemá vůbec)
    const shortText = (value, max = 80) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
    const cleanRiddle = (raw) => {
        if (!raw || typeof raw !== 'object') return { yesno: [], era: null, keywords: [], related: null, names: [], usualWords: [], spare: [], extra: cleanExtra(null) };
        const yesno = (Array.isArray(raw.yesno) ? raw.yesno : []).filter(entry => entry && shortText(entry.q) && typeof entry.a === 'boolean').slice(0, 3).map(entry => ({ q: shortText(entry.q), a: entry.a }));
        const era = raw.era && shortText(raw.era.label, 30) && shortText(raw.era.value, 60) ? { label: shortText(raw.era.label, 30), value: shortText(raw.era.value, 60) } : null;
        const keywords = (Array.isArray(raw.keywords) ? raw.keywords : []).map(word => shortText(word, 32)).filter(Boolean).slice(0, 3);
        const related = raw.related && shortText(raw.related.name, 60) ? { name: shortText(raw.related.name, 60), strong: Boolean(raw.related.strong) } : null;
        const names = (Array.isArray(raw.names) ? raw.names : []).filter(word => typeof word === 'string' && word.length <= 40 && /^\p{Lu}[\p{L}\-']*$/u.test(word)).slice(0, MAX_NAMES);
        const usualWords = (Array.isArray(raw.usualWords) ? raw.usualWords : []).filter(count => Number.isInteger(count) && count >= 1 && count <= 40).slice(0, 6);
        const spare = (Array.isArray(raw.spare) ? raw.spare : []).filter(fact => fact && shortText(fact.label, 30) && shortText(fact.value, 80) && !SHAPE_LABELS.has(shortText(fact.label, 30)))
            .slice(0, SPARE_FACTS).map(fact => ({ label: shortText(fact.label, 30), value: shortText(fact.value, 80) }));
        const words = (list, max) => (Array.isArray(list) ? list : []).map(word => shortText(word, 32)).filter(Boolean).slice(0, max);
        const flag = raw.flag && typeof raw.flag === 'object' ? { colors: words(raw.flag.colors, 5), motifs: words(raw.flag.motifs, 3) } : null;
        return { yesno, era, keywords: keywords.length >= 2 ? keywords : [], related, names, usualWords, spare, extra: cleanExtra(raw.extra), ...(flag && (flag.colors.length || flag.motifs.length) ? { flag } : {}),
            ...(typeof raw.fame === 'number' && raw.fame >= 0 && raw.fame <= 1 ? { fame: raw.fame } : {}) };
    };
    // Přesný fakt přijde až po hrubé nápovědě, která o něm mluví (počet obyvatel po „Má víc než milion obyvatel?“, rok po době vzniku),
    // a nebude ani v první nápovědě – jinak by ano/ne a doba nic nepřidaly
    const COVERS = [
        [/obyvatel/, ['Počet obyvatel']], [/větší než Česko/, ['Rozloha']], [/vyšší než/, ['Nadmořská výška', 'Výška']], [/delší než/, ['Délka']],
        [/ohrožený|vyhynulý/, ['Ohrožení']], [/vážit/, ['Hmotnost']], [/kov\?/, ['Skupina prvků']], [/nehtem|sklo/, ['Tvrdost']],
        [/Nobelovu/, ['Nobelova cena']], [/Oscara/, ['Oscar']], [/olympijské zlato/, ['Olympijské zlato']], [/Žije ještě|Pochází z doby/, ['Úmrtí', 'Život']],
        [/starší než|před víc než/, ['Vznik', 'Objeven', 'Objeveno', 'Premiéra', 'Rok', 'Založena', 'Založen', 'Otevřeno', 'Od roku', 'Doba']]
    ];
    const ERA_COVERS = ['Vznik', 'Objeven', 'Objeveno', 'Premiéra', 'Rok', 'Založena', 'Založen', 'Otevřeno', 'Od roku', 'Doba', 'Doba trvání',
        'Narození', 'Úmrtí', 'Život', 'Vláda', 'V úřadu', 'Kariéra', 'Termín'];
    // Od YESNO_FROM (9. 12. 2026, hlášení hráče k Tajemné otázce 8. 12. – Královský hrad, 2. nápověda „Ano, nebo ne · Doba“ s „Je to starší
    // než 2 000 let? Ne“ a pod tím „Doba vzniku: 1. polovina 11. století“: „Ta otázka ‚starší než 2000‘ tím ztrácí smysl, když je ve stejné
    // nápovědě přesné časové období.“; dřívější dny, rozehrané nebo zamrzlé na serveru, zůstávají, jak byly): otázka ano/ne je hrubá
    // a dřívější nápověda. Údaj, který na ni odpoví, přijde až v některé pozdější nápovědě, nikdy ve stejné ani v dřívější: doba, rok,
    // století a časová osa po otázce na stáří („Je to starší než 100 let?“, „Stalo se to před víc než 200 lety?“, „Žije ještě?“), stát,
    // kontinent, mapa, vzdálenost od Prahy a vlastní jména míst po „Je to v Evropě?“, přesné číslo po „Je vyšší než 1 000 m?“ a podobně
    // (YESNO_ANSWERS). Výrok ano/ne se proto nespojí s údajem, který na něj odpoví, přijde před ním, první nápověda (nejslabší fakt) ho
    // neprozradí a výrok, na který odpoví už druh („Hledáme: plemeno psa“ × „Je to domácí zvíře?“), se neukáže.
    const YESNO_FROM = '2026-12-09';
    // Od CONTEXT_FROM (14. 12. 2026, hlášení hráče k Tajemné otázce 13. 12. – Roberto Baggio, 4. nápověda „Z článku · Souvislost“ s větou
    // „[***] později označil tento moment za nejhorší ve své kariéře.“: „4 nápověda je nic neříkající“; dřívější dny zůstávají, jak byly):
    // věta vytržená z článku nebo popisu, jejíž smysl stojí na předchozí větě, se neukáže a místo ní přijde jiná nápověda. Předchozí věta
    // v nápovědě často není (úryvek ji vynechal), proto se věta nespojuje, ale vynechá. Závislá věta: ukazovací zájmeno s obecným slovem
    // o události nebo čase („tento moment“, „tato událost“, „ten zápas“, „toho roku“, „v této době“), „téhož/tentýž“, „zmíněný“,
    // a věta, která začíná odkazem („To…“, „Tehdy…“, „Proto…“, „Ten…“, „Tímto…“). „Tento druh“ či „tato válka“, když jde o druh hledané
    // věci (typeLabel), smysl má: mluví o odpovědi.
    const CONTEXT_FROM = '2026-12-14';
    // Od STORY_FROM (15. 12. 2026, hlášení hráče k Tajemné otázce 14. 12. – Zimní pohádka: „V podstatě tři nápovědy za sebou říkají jen
    // to, že je to Shakespeare… Plus teda datum, ale první polovina 17. století byla už druhá nápověda… A ta rozmazaná fotka je až moc
    // rozmazaná, je to nápověda k ničemu… Určitě musí být v popisu víc věcí, které mohly sloužit jako nápovědy, třeba úryvky z děje, jména
    // postav, zápletka“; dřívější dny, rozehrané nebo zamrzlé na serveru, zůstávají, jak byly):
    // - každá nápověda přinese něco nového: indicie se stejným kmenem jako související jméno (Shakespearovy hry × William Shakespeare)
    //   se neukáže a věta popisu či článku, ve které po odečtení toho, co říkají ostatní nápovědy (druh, téma, zadání, indicie, související
    //   jméno, jména, doba, fakta), plnicích slov definice (napsaná, pravděpodobně, v roce) a letopočtů, které pokryje doba, nezbude
    //   žádné nové obsahové slovo, také ne („[***] je hra Williama Shakespearea, napsaná pravděpodobně v roce 1610 nebo 1611.“);
    // - u děl s příběhem (knihy, hry, pohádky, filmy, seriály, opery; data.story z mystery-story.js) přibudou nápovědy Postavy (jména ze
    //   seznamu postav v článku) a Z děje (začátek příběhu, dvakrát nanejvýš dvě věty, které jdou po sobě), po souvisejícím jménu;
    // - rozmazaná fotka je rozmazaná méně (6 px místo 16 px): je poznat, co na ní zhruba je (postavy, lůžko, květ), podrobnosti ne.
    const STORY_FROM = '2026-12-15';
    const STORY_LINES = 8;
    const STORY_CLUE_LENGTH = 240;
    const CAST_SCORE = 1;
    const STORY_SCORE = 1.15;
    const STORY_NEXT_SCORE = 1.3;
    // Děj z uložených dat (localStorage, server): jen v očekávaném tvaru
    const cleanStory = (raw) => {
        if (!raw || typeof raw !== 'object') return { lines: [], cast: [] };
        const lines = (Array.isArray(raw.lines) ? raw.lines : [])
            .filter(line => line && Number.isInteger(line.at) && line.at >= 0 && Number.isInteger(line.p) && line.p >= 0 && typeof line.text === 'string' && line.text.trim())
            .slice(0, STORY_LINES).map(line => ({ at: line.at, p: line.p, text: line.text.trim().slice(0, 260) }));
        const cast = (Array.isArray(raw.cast) ? raw.cast : []).filter(name => typeof name === 'string' && name.length <= 40 && /^\p{Lu}/u.test(name.trim()))
            .map(name => name.trim()).slice(0, 3);
        return { lines, cast };
    };
    // Plnicí slova definice díla nebo věci (po quiz-core contentWords: malá písmena bez diakritiky), která nic nového neřeknou
    const FILLER_WORD = /^(?:napsa\p{L}*|napis\p{L}*|vyda[nl]\p{L}*|vznikl\p{L}*|pravdepodobn\p{L}*|priblizn\p{L}*|zrejm\p{L}*|udajn\p{L}*|roce|roku|rok|let|leta|letech|stoleti|desetileti|tisicileti|nejznamejsi\p{L}*|znam[aeyiou]\p{L}*|slavn\p{L}*|povazovan\p{L}*|patri\p{L}*|autor\p{L}*|dilo|dila|dilem|dile|poprve|uveden\p{L}*|uvedl\p{L}*|puvodne|nazev|nazvem|nazyva\p{L}*|oznacovan\p{L}*|takzvan\p{L}*|naprikla\p{L}*|dalsi\p{L}*|zhruba|asi|kolem|okolo)$/u;
    // Letopočet v textu (ne rozměr, výška, počet: 1500×1250 km, 1200 m, 2000 obyvatel; jako TIME_TEXT)
    const YEAR_IN_TEXT = /(?<![\d.,×])(1\d{3}|20\d{2})(?![\d,×x]|\.\d|\s?(?:m|km|cm|mm|m²|km²|kg|g|t|l|%|°C|K|Kč|metr\p{L}*|kilometr\p{L}*|obyv\p{L}*|lidí|osob|stran|kusů|mil\p{L}*|tis\p{L}*)(?![\p{L}\d]))/gu;
    const keyOf = (word) => (/^\d+$/.test(word) ? word : word.slice(0, Math.max(3, Math.min(5, word.length - 2))));
    const CONTEXT_POINTER = '(?:ten|ta|to|toho|tomu|tom|tím|tu|té|ti|ty|těch|těm|těmi|tento|tato|toto|tito|tyto|tohoto|této|tomuto|tomto|tímto|tuto|těchto|těmto|těmito)';
    const CONTEXT_NOUN = /^(?:moment|okamžik|chvíl|událost|krok|čin(?:u|em|y|ů)?$|zápas|utkání|rozhodnutí|porážk|prohr[aěuy]|vítězstv|výhr[aěuy]|úspěch|neúspěch|výkon|incident|případ|situac|období|dob[aěuo]$|dobách$|rok(?:u|em|y|ů)?$|roce$|dn[eiy]$|dnech$|den$|večer|sezón|turnaj|finál(?:e|ech)?$|závod|akc[eií]$|změn|gól|trest|skandál|spor(?:u|em|y|ů)?$|konflikt|zážit|zkušenost|zranění|nehod|epizod|chyb[aěuy]$|omyl|pokus|plán(?:u|em|y|ů)?$|myšlenk|nápad|názor|výrok|slov[oaěu]?$|tvrzení|důvod|účel|smysl|způsob|kontext|souvislost|fakt(?:u|em|y|ů)?$|skutečnost|stav(?:u|em|y|ů)?$|počin|gest(?:o|a|u|em)?$|akt(?:u|em|y|ů)?$|vystoupení|koncert|představení|premiér|setkání|návštěv|cest[aěuyo]?$|let$|letech$|bitv|válk|povstání|vzpour|převrat|revoluc|reform|zákon(?:a|u|em|y|ů)?$|smlouv|dohod|nabídk|přestup|odchod|návrat|příchod|kon(?:ec|ci|cem)$|začát|počát)/u;
    // Ukazovací zájmeno a jedno nebo dvě další slova (tento moment, tento nešťastný moment); druhé slovo jen u „tento, tato…“
    const CONTEXT_PHRASE = new RegExp(`(?<![\\p{L}])(${CONTEXT_POINTER})\\s+(\\p{Ll}+)(?:\\s+(\\p{Ll}+))?`, 'giu');
    const CONTEXT_WORD = /(?<![\p{L}])(?:téhož|tentýž|tatáž|totéž|týž|tutéž|témže|tomtéž|zmíněn(?:ý|á|é|í|ého|ému|ém|ým|ou|ých|ými)|výše uveden\p{L}*|uveden\p{L}* výše)(?![\p{L}])(?!\s+(?:co|jako)(?![\p{L}]))/iu;
    // Údaj o čase, ke kterému se „téhož roku“ či „toho dne“ vztáhne už ve stejné větě (rok, „****“ po přísném zakrytí)
    const CONTEXT_TIME_NOUN = /^(?:rok|roce|dn[eiy]$|dnech$|den$|let$|letech$|večer)/u;
    const CONTEXT_YEAR = /\d{3,4}|\*{4}/;
    // Na začátku věty: krátké zájmeno, „tímto“, „tehdy“, „proto“, „Díky tomu…“ a „tento, tato…“ hned se slovesem („Toto jsou…“);
    // „Tento park nabízí…“ nebo „Tato skladba patří…“ mluví nejspíš o odpovědi, a tak smysl má (posoudí ho až slovo o události, CONTEXT_PHRASE)
    const CONTEXT_START = /^(?:(?:to|ten|ta|ti|ty|toho|tomu|tom|tím|tímto|tu|té|tehdy|proto|zde|tam|odtud|přesto|nicméně|však)(?![\p{L}])(?!\s*,)|(?:tento|tato|toto|tito|tyto)\s+(?:je|jsou|byl|byla|bylo|byli|byly|se|si|bude|budou|má|mají|měl|měla|mělo)(?![\p{L}])|(?:díky|kvůli|navzdory|kromě|oproti|vzhledem\s+k|v\s+důsledku|na\s+základě)\s+(?:tomu|toho|tomuto|tohoto)(?![\p{L}]))/iu;
    // Závisí věta na předchozí? known = druh hledané věci (typeLabel): ukazovací zájmeno se slovem druhu mluví o odpovědi
    const needsContext = (text, known = '') => {
        const sentence = String(text || '').trim();
        if (CONTEXT_START.test(sentence)) return true;
        // Odkaz, který se vyřeší už ve stejné větě, smysl má: rok před „téhož roku“, stejné slovo dřív ve větě („Od doby… v této době“)
        // a odkaz za čárkou („Od doby svého vzniku si získal příznivců, z toho důvodu…“, „…vynalezl olejomalbu, ačkoli toto tvrzení…“);
        // za čárkou neplatí jen „v tomto roce“ bez letopočtu („Skupina se rozpadla poté, co zpěvák v tomto roce zemřel.“)
        const word = sentence.match(CONTEXT_WORD);
        if (word && !CONTEXT_YEAR.test(sentence.slice(0, word.index)) && !sentence.slice(0, word.index).includes(',')) return true;
        const kinds = fold(known).split(/[^\p{L}]+/u).filter(part => part.length >= 3).map(part => part.slice(0, 4));
        const stem = (part) => fold(part).slice(0, part.length > 4 ? 4 : 3);
        return [...sentence.matchAll(CONTEXT_PHRASE)].some(match => {
            const long = /^t\p{L}*(?:to|mto|chto|mito)$/u.test(match[1].toLocaleLowerCase('cs'));
            const noun = [match[2], long ? match[3] : null].find(part => part && CONTEXT_NOUN.test(part.toLocaleLowerCase('cs')));
            if (!noun || kinds.includes(fold(noun).slice(0, 4))) return false;
            const before = sentence.slice(0, match.index);
            if (CONTEXT_TIME_NOUN.test(noun) && CONTEXT_YEAR.test(before)) return false;
            if (before.split(/[^\p{L}]+/u).some(part => part.length >= 3 && stem(part) === stem(noun))) return false;
            return !before.includes(',') || (long && CONTEXT_TIME_NOUN.test(noun.toLocaleLowerCase('cs')));
        });
    };
    // Od HOLLOW_FROM (31. 12. 2026, hlášení hráče k Tajemné otázce 30. 12., 4. nápověda „Nejde o odlišnou odrůdu.“: „je nic neříkající“;
    // dřívější dny zůstávají, jak byly) se neukáže ani věta, která jen popírá nebo srovnává něco, co zaznělo dřív:
    // - začíná popřením bez podmětu („Nejde o…“, „Nejedná se o…“, „Není to…“) a neřekne, co tedy platí („…, ale o keř“, „…, nýbrž…“),
    // - krátká věta (do tří významových slov) se srovnáním bez toho, s čím srovnává („Mají stejný původ.“), bez jména a čísla.
    const HOLLOW_FROM = '2026-12-31';
    const HOLLOW_START = /^(?:(?:Nejde|Nejednalo se|Nejedná se|Nešlo)(?:\s+(?:jen|pouze))?\s+o|Není to|Nejsou to|Nebyl[ao]? to|Nebyly to)(?![\p{L}])/u;
    const HOLLOW_TURN = /,\s*(?:ale|nýbrž|avšak|spíše?|protože|neboť)(?![\p{L}])|(?<![\p{L}])(?:ale|nýbrž)(?![\p{L}])/iu;
    const HOLLOW_COMPARE = /(?<![\p{L}])(?:(?:odlišn|rozdíln|stejn|totožn|obdobn|podobn|opačn)\p{L}*|jin(?:ý|á|é|í|ého|ém|ou|ých|ými|ým)|obojí|ostatní(?:ch|m|mi)?|naopak|rovněž|také|taktéž)(?![\p{L}])/iu;
    const SMALL_WORD = /^(?:je|jsou|byl[aioy]?|být|má|mají|měl[aioy]?|se|si|by|i|a|o|v|ve|na|z|ze|s|se|k|ke|do|od|po|pro|při|za|u|to|ten|ta|ty|jde|není|nejsou|také|rovněž|taktéž|však)$/iu;
    const isHollow = (text) => {
        const sentence = String(text || '').trim();
        if (HOLLOW_TURN.test(sentence)) return false;
        if (HOLLOW_START.test(sentence)) return true;
        if (!HOLLOW_COMPARE.test(sentence) || /\d|\*{3,4}/.test(sentence)) return false;
        const words = sentence.split(/[^\p{L}]+/u).filter(Boolean);
        return !words.slice(1).some(word => /^\p{Lu}/u.test(word)) && words.filter(word => !SMALL_WORD.test(word) && !HOLLOW_COMPARE.test(word)).length <= 2;
    };
    // Údaj o době: letopočet (ne délka, počet ani výška: 1200 m, 1500 obyvatel), století, tisíciletí nebo rok s „n. l.“
    const TIME_TEXT = /(?<![\d.,])(?:1\d{3}|20\d{2})(?![\d.,]|\s?(?:m|km|cm|mm|m²|km²|kg|g|t|l|%|°C|K|Kč|metr\p{L}*|kilometr\p{L}*|obyv\p{L}*|lidí|osob|stran|kusů|mil\p{L}*|tis\p{L}*)(?![\p{L}\d]))|století|tisíciletí|n\. l\./u;
    const TIME_LABELS = new Set([...ERA_COVERS, 'Století', 'Založení', 'Poprvé', 'Uvedení na trh', 'Výroba od', 'V provozu od', 'První let', 'Na olympiádě od']);
    const PLACE_ANSWER_LABELS = new Set([...LOCATION_LABELS, 'Úřední jazyk', 'Úřední jazyky', 'Domácí tým', 'Domácí týmy', 'Domácí aréna']);
    // Text, který napoví, kde to je: národnost, světadíl nebo vlastní jméno uprostřed věty (místo, řeka, osoba)
    const namesPlace = (text) => {
        const value = String(text || '');
        return hasNationality(value) || CONTINENT_WORD.test(fold(value)) || [...value.matchAll(PROPER_WORD)].some(match => midSentence(value, match.index));
    };
    const visualOf = (part, type) => part.type === 'visual' && Boolean(part.spec) && part.spec.type === type;
    const textHas = (pattern) => (text) => pattern.test(String(text || ''));
    // Co odpoví na otázku ano/ne: labels = popisky faktů, value = hodnota faktu, text = text nápovědy, indicie i druh, part = jiná nápověda
    // (u faktů jen popisek a výrazná slova hodnoty: „Délka: 516 m“ na „Je vyšší než 100 m?“ neodpoví)
    const YESNO_ANSWERS = [
        { q: /starší než|před víc než|Žije ještě/, labels: TIME_LABELS, value: textHas(TIME_TEXT), text: textHas(TIME_TEXT),
            part: (part) => part.type === 'era' || visualOf(part, 'timeline') || visualOf(part, 'chronology') },
        { q: /v Evropě|jižní polokouli/, labels: PLACE_ANSWER_LABELS, text: namesPlace,
            part: (part) => ['compass', 'near', 'related'].includes(part.type) || visualOf(part, 'map') || (visualOf(part, 'image') && /map|globe/.test(String(part.spec.icon || ''))) },
        { q: /hlavní město/, labels: new Set(['Hlavní město']), value: textHas(/hlavn\p{L}* měst/iu), text: textHas(/hlavn\p{L}* měst/iu) },
        { q: /obyvatel/, labels: new Set(['Počet obyvatel']), text: (text) => /obyvatel/.test(String(text || '')) && /\d/.test(String(text || '')) },
        { q: /větší než Česko/, labels: new Set(['Rozloha']), text: textHas(/km²|km2|čtverečn/u) },
        { q: /vyšší než/, labels: new Set(['Nadmořská výška', 'Výška']), text: textHas(/\d\s?m(?![\p{L}²])|metr/u) },
        { q: /delší než/, labels: new Set(['Délka']), text: textHas(/\d\s?km(?![\p{L}²])|kilometr/u) },
        { q: /UNESCO/, labels: new Set(['Zápis do UNESCO']), value: textHas(/UNESCO/u), text: textHas(/UNESCO|světov\p{L}* (?:\p{L}+ )?dědictví/u) },
        { q: /ohrožený|vyhynulý/, labels: new Set(['Ohrožení']), text: textHas(/ohrožen|vyhynul|vymřel|vyhuben/iu) },
        { q: /vážit/, labels: new Set(['Hmotnost']), text: textHas(/\d\s?(?:kg|g|t)(?![\p{L}])|kilogram|(?<![\p{L}])tun/u) },
        { q: /naší přírodě/, labels: new Set(), text: textHas(/v Česk|v České republi|u nás|ve střední Evrop/iu), part: (part) => visualOf(part, 'image') && /map|globe/.test(String(part.spec.icon || '')) },
        { q: /domácí zvíře/, labels: new Set(['Skupina FCI']), text: textHas(/domácí|plemen|domestik/iu) },
        { q: /kov\?/, labels: new Set(['Skupina prvků']), text: textHas(/kov|plyn/iu), part: (part) => visualOf(part, 'periodic') },
        { q: /plyn\?/, labels: new Set(['Skupina prvků', 'Hustota', 'Skupenství', 'Teplota varu', 'Teplota tání']), text: textHas(/plyn|kapalin|kov/iu), part: (part) => visualOf(part, 'periodic') },
        { q: /nehtem|sklo/, labels: new Set(['Tvrdost']), text: textHas(/tvrdost/iu), part: (part) => visualOf(part, 'scale') && part.spec.name === 'tvrdost' },
        { q: /olympijské zlato/, labels: new Set(['Olympijské zlato']), text: textHas(/olympijsk/iu) },
        { q: /Nobelovu/, labels: new Set(['Nobelova cena']), value: textHas(/Nobelov/u), text: textHas(/Nobelov/u) },
        { q: /Oscara/, labels: new Set(['Oscar']), value: textHas(/Oscar/u), text: textHas(/Oscar/u) }
    ];
    // Odpoví nápověda part (fakta, text, doba, mapa a další, nebo druh { type: 'type', label }) na otázku ano/ne q?
    const answersYesNo = (q, part) => {
        const rule = YESNO_ANSWERS.find(entry => entry.q.test(String(q || '')));
        if (!rule || !part || part.type === 'yesno') return false;
        if (part.type === 'type') return Boolean(rule.text && part.label && rule.text(part.label));
        if (part.type === 'facts') return (part.facts || []).some(fact => rule.labels.has(fact.label) || Boolean(rule.value && rule.value(fact.value)));
        if (rule.part && rule.part(part)) return true;
        if (!rule.text) return false;
        if (part.type === 'text') return rule.text(part.text);
        if (part.type === 'keywords') return part.words.some(word => rule.text(word));
        return false;
    };
    const yesNoItemsOf = (entry) => ((entry && entry.parts) || []).filter(part => part.type === 'yesno').flatMap(part => part.items);
    // Odpoví něco z nápovědy entry na některý výrok ano/ne z nápovědy asking?
    const spoilsYesNo = (entry, asking) => yesNoItemsOf(asking).some(item => ((entry && entry.parts) || []).some(part => answersYesNo(item.q, part)));
    // Výroky ano/ne přijdou před nápovědou, která na ně odpoví (pořadí ostatních zůstane); spoils(entry, asking) = odpoví entry na asking?
    const yesNoFirst = (list, spoils = spoilsYesNo) => {
        const result = [...list];
        for (let j = 1; j < result.length; j++) {
            if (!yesNoItemsOf(result[j]).length) continue;
            const i = result.findIndex((entry, index) => index < j && spoils(entry, result[j]));
            if (i >= 0) result.splice(i, 0, ...result.splice(j, 1));
        }
        return result;
    };
    // Od KNOWN_LAST_FROM (22. 12. 2026, zpětná vazba hráče k Tajemné otázce 21. 12. – Alexander Graham Bell, 1. nápověda „Co hledáme“
    // s faktem „Známé dílo: telefon“: „Je blbý dát hned do první nápovědy telefon, hlavní věc proč je Bell známý“ a „To měla být úplně
    // poslední nápověda spíš“; dřívější dny, rozehrané nebo zamrzlé na serveru, zůstávají, jak byly): čím je položka známá (dílo, objev,
    // cesta, rekord, slavná stavba, filmy; KNOWN_LAST_LABELS) nebude v první ani v žádné dřívější nápovědě a je úplně poslední nápovědou,
    // i za ostrou fotkou – fotka slavné osoby nebo věci prozradí méně než její hlavní dílo. Malá písmena („telefon“) ji dřív dělala
    // slabým faktem (factScore), a tak šla do první nápovědy. Všechna taková fakta položky jsou spolu v jedné poslední nápovědě „Čím je to
    // známé“ (z faktů otázky, ze záložních faktů z dat, i „Rekord“, který jinak jen doplňuje chudou otázku); ostatní nápovědy se posunou
    // o jedno místo dřív a počet nápověd (CLUES) zůstane. Související jméno, které je tímto dílem (Souvislost: Proměna u Franze Kafky),
    // se samo neukáže. Věta popisu nebo článku, fakt, indicie, související jméno a jméno postavy, které dílo prozradí, se v dřívějších
    // nápovědách neukáže a místo nich přijde jiná nápověda: dílo prozradí text se všemi obsahovými slovy názvu (u názvu s víc než dvěma
    // slovy aspoň s polovinou, nejméně dvěma), bez slov druhu a tématu a plnicích slov (FILLER_WORD). Položka bez takového faktu se nemění.
    const KNOWN_LAST_FROM = '2026-12-22';
    // Ke štítkům KNOWN_FOR_LABELS přibudou stejná fakta z dalších témat: slavné dílo autora, skladatele, malíře a kapely (literatura,
    // hudba, umění), dílo literární postavy, slavná stavba architekta, filmy herce a režiséra a díla módních návrhářů a tvůrců písem
    const KNOWN_LAST_LABELS = new Set([...KNOWN_FOR_LABELS, 'Slavné dílo', 'Slavná díla', 'Dílo', 'Slavná stavba', 'Film', 'Filmy', 'Módní domy', 'Písma a díla']);
    // Fakta „čím je to známé“ otázky dne a test, jestli je text prozradí: { facts, related (související jméno je tímto dílem), mentions(text) }.
    // facts = fakta otázky (leadFacts, nápovědy), záložní fakta z dat (extra) a související jméno, které je dílem (riddle.related z faktů
    // výsledku); každý štítek jen jednou, první vyhrává
    const knownLastOf = (data, riddle, extra, hints, topicTitle = '') => {
        const pool = [...((data && data.leadFacts) || []), ...hints.filter(hint => hint.kind === 'facts').flatMap(hint => hint.facts || []), ...extra.facts]
            .filter(fact => fact && KNOWN_LAST_LABELS.has(String(fact.label).trim()) && fact.value !== undefined && fact.value !== null && String(fact.value).trim())
            .map(fact => ({ label: String(fact.label).trim(), value: String(fact.value).trim() }));
        const facts = [];
        pool.forEach(fact => { if (!facts.some(other => other.label === fact.label || fold(other.value) === fold(fact.value))) facts.push(fact); });
        const named = (fact, name) => fold(fact.value) === fold(name) || listOf(fact.value).some(part => fold(part) === fold(name));
        let related = false;
        if (riddle.related) {
            const results = Array.isArray(data && data.resultFacts) ? data.resultFacts.filter(fact => fact && KNOWN_LAST_LABELS.has(String(fact.label).trim()) && fact.value) : [];
            const source = [...facts, ...results.map(fact => ({ label: String(fact.label).trim(), value: String(fact.value).trim() }))].find(fact => named(fact, riddle.related.name));
            if (source) {
                related = true;
                if (!facts.some(fact => named(fact, riddle.related.name))) facts.push({ label: source.label, value: riddle.related.name });
            }
        }
        const core = coreApi();
        const words = (text) => (core && core.contentWords ? core.contentWords(text) : wordsOf(text));
        const kinds = new Set(words([data && data.typeLabel, topicTitle].filter(Boolean).join(' ')).map(keyOf));
        // Klíče slov každého díla z výčtu (Mona Lisa, Poslední večeře) a kolik jich text musí mít
        // Rekord prozradí už jeho 2. stupeň („nejvyšší hora světa“ × „Nejvyšší hora na Zemi.“, „nejdelší pohoří na souši“ × „…je nejdelší
        // horské pásmo na světě.“): popis jinými slovy říká totéž
        const works = facts.flatMap(fact => listOf(fact.value)).map(work => [...new Set(words(work).filter(word => !FILLER_WORD.test(word)).map(keyOf))].filter(key => !kinds.has(key)))
            .filter(keys => keys.length).map(keys => ({ keys, need: keys.length <= 2 ? keys.length : Math.max(2, Math.ceil(keys.length / 2)), most: keys.filter(key => key.startsWith('nej')) }));
        const mentions = (text) => {
            if (!works.length || !text) return false;
            const keys = new Set(words(String(text)).map(keyOf));
            return works.some(work => work.most.some(key => keys.has(key)) || work.keys.filter(key => keys.has(key)).length >= work.need);
        };
        return { facts, related, mentions };
    };
    // Osm nápověd z dat otázky (tvar createRoundData v app.js): data = { typeLabel, questionText, hints, leadFacts, photoUrl, questionImage,
    // name, coords, topic, category, isCzech, riddle, question: { choices } }. 1. druh a téma (a nejslabší fakt), pak krátké nápovědy
    // (ano/ne, vzdálenost a směr od Prahy, doba, indicie, související jméno, od WORDS_FROM počet slov), fakta, obrazová nápověda tématu
    // (slepá mapa, osa…) a věty popisu (odpověď i vlastní jména zakrytá) – seřazené od nejslabší; předposlední rozmazaná fotka; poslední
    // ostrá fotka. Každá nápověda: { n, hour, title, icon, parts: [{ type: 'type' | 'facts' | 'text' | 'visual' | 'photo' | 'yesno' | 'compass'
    // | 'era' | 'keywords' | 'related' | 'pattern' (shown: kolik písmen je vidět) | 'choices' | 'note' (počet slov s words: počet, počet písmen
    // s letters) | 'others' (co to není: names) | 'near' (nejbližší známé místo: name, km), … }] }; photo s heavy = hodně rozmazaná fotka
    // day = den otázky (pravidla podle dne, PLACE_ORDER_FROM, LAND_TEXT_FROM, WORDS_FROM); bez dne jako dřív
    // strictText = text nápověd přísně zakrytý jako před OPEN_TEXT_FROM (pro porovnání v testech: nápovědy se jinak neliší)
    // Obecná fotka (od GENERIC_PHOTO_FROM): kategorie, u kterých fotka odpověď skoro neprozradí (látka, pojem, jev, sloh…). Taková fotka
    // přijde hned jako druhá nápověda a ostrá; poslední nápovědou jsou pak další věty popisu nebo nejsilnější záložní nápověda.
    const GENERIC_PHOTO_FROM = '2026-12-07';
    const GENERIC_PHOTO = new Set([
        'chemie:prvky', 'chemie:latky', 'chemie:reakce', 'chemie:pojmy', 'chemie:materialy',
        'fyzika:veliciny', 'fyzika:jednotky', 'fyzika:pojmy', 'fyzika:castice', 'fyzika:astronomie',
        'biologie:telo', 'biologie:nemoci', 'biologie:lekarstvi', 'biologie:psychologie',
        'geologie:nerosty', 'geologie:horniny', 'geologie:obdobi', 'geologie:utvary', 'geologie:klima', 'geologie:pocasi',
        'architektura:prvky', 'architektura:slohy', 'umeni:smery', 'umeni:pisma', 'literatura:jazyky', 'hudba:tance'
    ]);
    const genericPhoto = (data, day) => String(day) >= GENERIC_PHOTO_FROM && Boolean(data) && GENERIC_PHOTO.has(`${data.topic}:${data.category}`);
    // Kolik obrázek prozradí (od PLAN_FROM, přání hráče 22. 12. 2026: ne vždy je obrázek největší nápověda). Jedna tabulka podle okruhu
    // a kategorie (okruh:* = celý okruh), bez zápisu 'konec':
    // - 'konec': obrázek je sám odpovědí nebo ji skoro řekne (vlajka, stavba, místo, zvíře, rostlina, jídlo, obraz, auto, sport):
    //   rozmazaný předposlední, ostrý poslední jako dřív;
    // - číslo: obrázek pomůže, ale sám to neřekne. Portrét (1) pozná jen ten, kdo tvář zná, výjev nebo ukázka (0,8: dobový obraz bitvy,
    //   malba boha, sonda, stadion) a fotka typického vzorku (0,6: drahý kámen, řeka, jezero) ještě méně. Ostrý obrázek je pak jednou ze
    //   středních nápověd se silou na stupnici revealScore (0,4 indicie, 0,5 až 0,8 věty popisu, 0,9 související jméno, 1,4 slavné dílo),
    //   takže u každé položky přijde tam, kde jsou její nápovědy podobně silné; poslední je pak další věta popisu nebo nejsilnější
    //   záložní nápověda;
    // - 'brzy' (GENERIC_PHOTO): obrázek skoro nic neřekne (bílý prášek látky, pojem, jev, sloh, nerost z vitríny): hned druhá nápověda;
    // - 'ne': obrázek se neukáže (IMAGE_NOT_COMMERCIAL). Položka bez obrázku (filmy, seriály) má jen fakta a indicie, bez prázdného místa.
    const PORTRAIT = 1;
    const SCENE = 0.8;
    const SAMPLE = 0.6;
    const IMAGE_REVEAL = {
        'architektura:architekti': PORTRAIT, 'biologie:lekari': PORTRAIT, 'chemie:chemici': PORTRAIT, 'fyzika:fyzici': PORTRAIT,
        'fyzika:astronomove': PORTRAIT, 'historie:statnik': PORTRAIT, 'historie:osobnost': PORTRAIT, 'historie:panovnik': PORTRAIT,
        'hudba:skladatele': PORTRAIT, 'hudba:hudebnici': PORTRAIT, 'hudba:kapely': PORTRAIT, 'jidlo:kuchari': PORTRAIT,
        'literatura:spisovatele': PORTRAIT, 'literatura:filozofove': PORTRAIT, 'sport:sportovci': PORTRAIT, 'technika:vynalezci': PORTRAIT,
        'umeni:umelci': PORTRAIT, 'umeni:fotografove': PORTRAIT, 'umeni:ilustratori': PORTRAIT, 'film:herci': PORTRAIT, 'film:reziseri': PORTRAIT,
        'historie:*': SCENE, 'mytologie:*': SCENE, 'geologie:utvary': SCENE, 'geologie:zkameneliny': SCENE, 'fyzika:vesmir': SCENE,
        'fyzika:mise': SCENE, 'fyzika:rakety': SCENE, 'sport:kluby': SCENE, 'sport:souteze': SCENE, 'sport:olympiady': SCENE, 'technika:firmy': SCENE,
        'geologie:kameny': SAMPLE, 'geologie:katastrofy': SAMPLE, 'zemepis:reka': SAMPLE, 'zemepis:jezero': SAMPLE
    };
    // Obrázky kandidátů od PLAN_FROM, které hra může jednou užít komerčně jen s potížemi: licence jen GFDL nebo GPL (data/licenses.json)
    // a loga. Hádanka se poskládá bez nich; tests/mystery-plan.test.js hlídá, že tu jsou všechny. Položky s GFDL a GPL mají od 22. 12. 2026
    // v datech náhradu s povolenou licencí, nebo obrázek nemají (docs/sovicka/83-licence-komercni.md). Seznam ale zůstává, aby se hádanky
    // naplánované od 24. 12. nezměnily
    const IMAGE_NOT_COMMERCIAL = new Set([
        'Q233678', // Džama Masdžíd (GFDL 1.2)
        'Q42569', // Lama krotká (GFDL 1.2)
        'Q23501', // Rajče jedlé, Rajče (Biologie a Jídlo, GFDL 1.2)
        'Q81602', // Meloun cukrový (GFDL 1.2)
        'Q18845', // Kukačka obecná (GFDL 1.2)
        'Q166111', // Moucha domácí (GFDL 1.2)
        'Q161437', // Oftalmologie (GFDL 1.2)
        'Q560', // Helium (GFDL 1.2)
        'Q44432', // Teplo (GFDL 1.2)
        'Q126065', // Íránská islámská revoluce (GFDL)
        'Q164621', // The Fame Monster (logo alba)
        'Q167545', // Happy Birthday to You (GFDL)
        'Q689950', // Nán (GFDL)
        'Q10978', // Hroznové víno (GFDL 1.2)
        'Q4261', // Michel Platini (GFDL 1.2)
        'Q17243', // Monopoly (GFDL 1.2)
        'Q151384', // Eurofighter Typhoon (GFDL 1.2)
        'Q8691', // Letiště London Heathrow (GFDL 1.2)
        'Q213048', // Times New Roman (GFDL)
        'Q12630', // Mexický záliv (GPL)
        'Q7348', // Indus (GFDL)
        'Q131210' // Dněstr (GFDL 1.2)
    ]);
    // Tvář, kterou zná skoro každý (Einstein, Marie Curie, Mozart): nejznámější desetina kategorie (riddle.fame), portrét na konec
    const FAMOUS_FACE = 0.1;
    // Tváře, které lidé znají z plátna, pódia, hřiště, televize nebo z politiky (přání hráče 28. 12. 2026: u známých herců má být fotka
    // až na konci). Od FACE_LAST_FROM mají portrét vždy na konci, vědce, malíře nebo panovníka pozná podle tváře málokdo, tam se nic nemění
    const FACE_LAST_FROM = '2026-12-29';
    const FACE_LAST = new Set(['film:herci', 'film:reziseri', 'hudba:hudebnici', 'hudba:kapely', 'sport:sportovci', 'historie:statnik', 'jidlo:kuchari']);
    // Před PLAN_FROM jako dřív: obecná fotka brzy (od GENERIC_PHOTO_FROM), jinak na konec
    const imageRevealOf = (data, day, riddle = null) => {
        if (!data) return 'konec';
        if (String(day) < PLAN_FROM) return genericPhoto(data, day) ? 'brzy' : 'konec';
        if (IMAGE_NOT_COMMERCIAL.has(data.id)) return 'ne';
        if (GENERIC_PHOTO.has(`${data.topic}:${data.category}`)) return 'brzy';
        const value = IMAGE_REVEAL[`${data.topic}:${data.category}`];
        const whole = IMAGE_REVEAL[`${data.topic}:*`];
        const level = value !== undefined ? value : whole !== undefined ? whole : 'konec';
        const fame = riddle && typeof riddle.fame === 'number' ? riddle.fame : data.riddle && typeof data.riddle.fame === 'number' ? data.riddle.fame : null;
        const knownFace = String(day) >= FACE_LAST_FROM && FACE_LAST.has(`${data.topic}:${data.category}`);
        return level === PORTRAIT && (knownFace || (fame !== null && fame < FAMOUS_FACE)) ? 'konec' : level;
    };
    // --- Revize nápověd od ZNAME_FROM (docs/sovicka/124-tajemna-otazka-zname-veci.md; dřívější dny beze změny) ---
    // Druh v první nápovědě: podle seznamu známých věcí, když ho data říkají zavádějícím nebo prozrazujícím slovem (večerníček, ne
    // animovaný seriál; prezident, ne prezident Polska)
    const kindOf = (data) => {
        const api = znameApi();
        return (data && api && api.kindOf && api.kindOf(data.topic, data.category, data.id)) || (data && data.typeLabel) || '';
    };
    // Fakta, která věc skoro pojmenují (autor, zakladatel, představitelé, k čemu to je, z čeho se to vyrábí, kdy se to slaví): nepatří do
    // první nápovědy a dostanou přirážku NAMING_BOOST, takže přijdou až za hrubými nápovědami. První tři nápovědy zůstávají obecné (generalFirst)
    const NAMING_LABELS = new Set(['Architekti', 'Architekt', 'Zakladatel', 'Zakladatelé', 'Tvůrce', 'Tvůrci', 'Vydavatel', 'Vývojář', 'Moderace', 'Hlas', 'Hlasy', 'Spojeno se jménem', 'Album',
        'Představitelé', 'Uloženo', 'Ústřední postava', 'Ústřední postavy', 'Vychází z učení', 'Kdy se slaví', 'Kdy', 'Zapsal', 'Navrhl', 'Objevil', 'Symboly', 'Souhvězdí', 'Souvislost',
        'Využití', 'Výroba', 'Složení', 'Původ', 'Typické znaky', 'Zajímavost', 'Jak vzniká', 'Druh jevu', 'Měří', 'Léčí', 'Léčí třeba', 'Veličina', 'Jednotka SI', 'Surovina', 'Suroviny',
        'Píše se jím', 'Kde to je', 'Atributy', 'Hrají', 'Libreto']);
    const NAMING_BOOST = 0.5;
    // Údaje o čase, které časová osa ukazuje taky (Narození: 1820 vedle osy 1820–1871)
    const TIMELINE_LABELS = new Set(['Narození', 'Úmrtí', 'Život', 'Vláda', 'V úřadu', 'Doba trvání', 'Doba', 'Vznik', 'Rok', 'Premiéra']);
    const FULL_YEAR = /(?<![\d\u00a0.,])(?:1\d{3}|20\d{2})(?![\d\u00a0,])/;
    // Míry zvířat v datech míchají mláďata a dospělé (jaguár 800 g, tučňák císařský 425 g)
    const MIXED_SIZES = new Set(['savci', 'ptaci', 'plazi', 'ryby']);
    const SIZE_LABELS = new Set(['Hmotnost', 'Délka', 'Výška']);
    // Věty, které jen opakují druh (Státní symbol českého státu u vlajky)
    const EMPTY_TEXT = /^(?:Státní symbol|Historický státní útvar)(?![\p{L}])/u;
    // Má text slovo se stejným začátkem (5 písmen) jako výrazné slovo odpovědi? (Buddha u Buddhismu, sacharidy u Sacharózy)
    const nameSaid = (data) => {
        const core = coreApi();
        const stems = new Set(fold(bareName((data && data.name) || '')).split(/[^\p{L}]+/u).filter(word => word.length >= 5 && !(core && core.isGenericWord && core.isGenericWord(word))).map(word => word.slice(0, 5)));
        return (text) => fold(text).split(/[^\p{L}]+/u).some(word => word.length >= 5 && stems.has(word.slice(0, 5)));
    };
    // Fakt tak, jak ho nápověda ukáže, nebo null, když nic nepřidá: neúplná hodnota (… majalis), údaj, který už říká ano/ne, vzdálenost od
    // Prahy nebo časová osa, nespolehlivá míra zvířete a hodnota se stejným kmenem jako odpověď (Siddhártha Gautama (Buddha) u Buddhismu)
    const factReview = (data, { yesno = [], near = false, hints = [] } = {}) => {
        const asked = (pattern) => yesno.some(entry => pattern.test(entry.q));
        const years = new Set(hints.filter(hint => hint.kind === 'visual' && hint.spec && hint.spec.type === 'timeline')
            .flatMap(hint => [...(hint.spec.spans || []).flatMap(span => [span.from, span.to]), ...(hint.spec.points || [])]).filter(Number.isFinite).map(Math.abs));
        const says = nameSaid(data);
        return (fact) => {
            const { label, value } = fact;
            if (/(?:^|\s)…/.test(value) || /^chybí údaje$/i.test(value)) return null;
            if (data.topic === 'biologie' && MIXED_SIZES.has(data.category) && SIZE_LABELS.has(label)) return null;
            if (label === 'Ohrožení' && value === 'málo dotčený' && asked(/ohrožený druh/)) return null;
            if (label === 'Kontinent' && value === 'Evropa' && (near || asked(/v Evropě/))) return null;
            const said = TIMELINE_LABELS.has(label) ? (value.match(/\d{2,4}/g) || []).map(Number) : [];
            if (said.length && said.every(year => years.has(year))) return null;
            if (says(value)) return null;
            // Zaokrouhlená délka stavby (Délka: 0,1 km) nic neříká
            return /^0(?:,\d)?\s?km$/.test(value) ? null : fact;
        };
    };
    // Silná nápověda, která mezi první tři nepatří, když je po ruce slabší: související jméno, místo na mapě, text, obrázek, písmena odpovědi
    // a fakta z NAMING_LABELS nebo s vědeckým názvem
    const strongEntry = (entry) => entry.parts.some(part => ['related', 'near', 'text', 'cast', 'pattern'].includes(part.type) || (part.type === 'photo' && !part.heavy)
        || (part.type === 'visual' && part.spec && part.spec.type === 'map') || (part.type === 'facts' && part.facts.some(fact => NAMING_LABELS.has(fact.label) || NAME_LABELS.has(fact.label))));
    const buildClues = (given, { topicTitle = '', day = '', strictText = false } = {}) => {
        const znameDay = String(day) >= ZNAME_FROM;
        const data = znameDay && given ? { ...given, typeLabel: kindOf(given) } : given;
        const placeOrder = String(day) >= PLACE_ORDER_FROM;
        const landText = String(day) >= LAND_TEXT_FROM;
        const wordsDay = String(day) >= WORDS_FROM;
        const fillDay = String(day) >= FILL_FROM;
        const fillOrder = String(day) >= FILL_ORDER_FROM;
        const openDay = String(day) >= OPEN_TEXT_FROM && !strictText;
        const yesnoDay = String(day) >= YESNO_FROM;
        const hints = (data && Array.isArray(data.hints)) ? data.hints : [];
        const riddle = cleanRiddle(data && data.riddle);
        const extra = cleanExtra((data && data.riddle && data.riddle.extra) || (data && data.extra));
        // Od KNOWN_LAST_FROM čím je položka známá (Známé dílo: telefon) až úplně nakonec: související jméno, které je tímto dílem nebo ho
        // prozradí, a indicie, která ho prozradí, se neukážou (knownLastOf)
        const knownLast = String(day) >= KNOWN_LAST_FROM ? knownLastOf(data, riddle, extra, hints, topicTitle) : null;
        const knownFacts = knownLast ? knownLast.facts : [];
        const knownSays = (text) => Boolean(knownLast) && knownLast.mentions(text);
        if (knownLast) {
            if (riddle.related && (knownLast.related || knownSays(riddle.related.name))) riddle.related = null;
            riddle.keywords = riddle.keywords.filter(word => !knownSays(word));
        }
        if (znameDay) {
            const says = nameSaid(data);
            riddle.keywords = riddle.keywords.filter(word => !says(word));
            extra.words = extra.words.filter(word => !says(word));
        }
        // Od STORY_FROM se indicie se stejným kmenem jako související jméno (Shakespearovy hry × William Shakespeare) neukáže: nic nepřidá
        const storyDay = String(day) >= STORY_FROM;
        const sameWords = storyDay && riddle.related ? riddle.keywords.filter(word => sharesStem(word, wordsOf(riddle.related.name), 5)) : [];
        if (sameWords.length) riddle.keywords = riddle.keywords.filter(word => !sameWords.includes(word));
        // Od YESNO_FROM se výrok ano/ne, na který odpoví už druh v první nápovědě (Hledáme: plemeno psa), neukáže
        const typePart = { type: 'type', label: (data && data.typeLabel) || '' };
        if (yesnoDay) riddle.yesno = riddle.yesno.filter(entry => !answersYesNo(entry.q, typePart));
        // Odpoví nápověda (nebo skupina nápověd) na některý výrok ano/ne z jiné? (jen od YESNO_FROM) Text se posuzuje tak, jak ho hráč uvidí
        // (openText: letopočty a místa vidět), i když se nápovědy sestavují z přísně zakrytého textu – a stejně se strictText
        const openStems = yesnoDay ? answerStemsOf(data) : null;
        const openSources = yesnoDay ? roundTexts(data) : [];
        const openTexts = new Map();
        const seenPart = (part) => {
            if (part.type !== 'text') return part;
            if (!openTexts.has(part.text)) openTexts.set(part.text, openText(part.text, openSources, openStems));
            return { ...part, text: openTexts.get(part.text) };
        };
        const spoils = (entry, asking) => yesnoDay && spoilsYesNo({ parts: ((entry && entry.parts) || []).map(seenPart) }, asking);
        // Pojistka (od YESNO_FROM): výrok ano/ne, na který přesto odpoví údaj ve stejné nebo dřívější nápovědě, vypadne (nápověda bez
        // jiného obsahu zůstane, jak je)
        const yesNoClean = (list) => {
            if (!yesnoDay) return list;
            const said = [];
            return list.map(clue => {
                const others = clue.parts.filter(part => part.type !== 'yesno').map(seenPart);
                said.push(...others);
                if (!clue.parts.some(part => part.type === 'yesno')) return clue;
                const parts = clue.parts.map(part => (part.type === 'yesno' ? { ...part, items: part.items.filter(item => !said.some(other => answersYesNo(item.q, other))) } : part))
                    .filter(part => part.type !== 'yesno' || part.items.length);
                if (!parts.length) return clue;
                const title = parts.some(part => part.type === 'yesno') ? clue.title : clue.title.split(' · ').filter(name => name !== 'Ano, nebo ne').join(' · ') || clue.title;
                return { ...clue, title, parts };
            });
        };
        // Fakt, ze kterého je indicie, odpadne celý (indicie je jeho hádankovou podobou); související jméno z výčtu ve faktu chybí
        // (Kluby: Juventus FC bez Realu Madrid); dobu nahradí i fakt „Století“
        const clueWords = new Set([...riddle.keywords, ...sameWords].map(fold));
        // Od ZNAME_FROM: Je to ohrožený druh? Ne říká totéž co Ohrožení: málo dotčený; výrok zůstane, jen když by bez něj ano/ne chybělo
        if (znameDay && riddle.yesno.length > 1) riddle.yesno = riddle.yesno.filter(entry => entry.a || !/ohrožený druh/.test(entry.q));
        const review = znameDay && data ? factReview(data, { yesno: riddle.yesno, near: data.category !== 'vlajka' && Boolean(compassFor(data)), hints }) : (fact) => fact;
        const used = new Set([...clueWords, ...(riddle.related ? [fold(riddle.related.name)] : [])]);
        // Od YESNO_FROM po době i další přesné údaje o čase (Založení: 1937, Uvedení na trh: 2013 – rok před „30. léta 20. století“ by dobu prozradil)
        const covered = new Set([...COVERS.filter(([pattern]) => riddle.yesno.some(entry => pattern.test(entry.q))).flatMap(([, labels]) => labels),
            ...(riddle.era ? [...ERA_COVERS, 'Století', ...(yesnoDay ? TIME_LABELS : [])] : [])]);
        const seen = new Set();
        const cleanFacts = (list, known = seen) => list
            .filter(fact => fact && fact.label && fact.value !== undefined && fact.value !== '')
            .filter(fact => { const key = `${fact.label}|${fact.value}`; if (known.has(key)) return false; known.add(key); return true; })
            .map(fact => ({ label: String(fact.label), value: String(fact.value), ...(data && data.known === false ? { known: false } : {}) })).map(review).filter(Boolean)
            .filter(fact => !listOf(fact.value).some(part => clueWords.has(fold(part))))
            // Výčet (Kluby: Real Madrid CF, Juventus FC) bez jména, které už je souvisejícím jménem
            .map(fact => (listOf(fact.value).length > 1 && listOf(fact.value).some(part => used.has(fold(part))) ? { ...fact, value: listOf(fact.value).filter(part => !used.has(fold(part))).join(', ') } : fact))
            .filter(fact => fact.value && !used.has(fold(fact.value)) && !(riddle.era && fact.label === 'Století'))
            // Od WORDS_FROM bez tvaru názvu (počet slov a první písmeno z dat tématu)
            .filter(fact => !(wordsDay && SHAPE_LABELS.has(fact.label)));
        // Od KNOWN_LAST_FROM bez faktů „čím je to známé“ (ty jsou poslední nápovědou) a bez faktů, které takové dílo prozradí
        const notKnown = (fact) => !knownLast || !fact || (!KNOWN_LAST_LABELS.has(String(fact.label).trim()) && !knownSays(fact.value));
        const facts = cleanFacts([...((data && data.leadFacts) || []), ...hints.filter(hint => hint.kind === 'facts').flatMap(hint => hint.facts || [])].filter(notKnown));
        // Fakta na doplnění chudé otázky (od WORDS_FROM, riddle.spare): jen ta, jejichž popisek ani hodnota mezi fakty otázky nejsou,
        // a stát jen jiný, než už fakta říkají (Země původu: Itálie vedle Kuchyně: italská kuchyně nic nepřidá)
        const countriesOf = (fact) => {
            const api = chainApi();
            if (!LAND_LABELS.has(fact.label) || !api || !api.COUNTRY_WORDS) return [];
            return [...listOf(fact.value), ...(api.nationalitiesIn ? api.nationalitiesIn(fact.value) : [])].filter(name => api.COUNTRY_WORDS[name]);
        };
        const factCountries = new Set(wordsDay ? facts.flatMap(countriesOf) : []);
        const spareFacts = wordsDay ? cleanFacts(riddle.spare.filter(notKnown)).filter(fact => !facts.some(other => other.label === fact.label || fold(other.value) === fold(fact.value)))
            .filter(fact => { const lands = countriesOf(fact); return !lands.length || lands.some(name => !factCountries.has(name)); }) : [];
        // Od ZNAME_FROM je po době každý fakt s letopočtem (Vysílání: 1994–2004, Olympijské hry: LOH 2008), dřív by dobu prozradil
        if (znameDay && riddle.era) [...facts, ...spareFacts, ...extra.facts].filter(fact => FULL_YEAR.test(fact.value)).forEach(fact => covered.add(fact.label));
        const naming = (fact) => (znameDay && NAMING_LABELS.has(fact.label) ? NAMING_BOOST : 0);
        const narrow = (fact) => placeOrder && NARROW_LABELS.has(fact.label);
        // Suroviny jídla zúží odpověď jako kuchyně nebo země původu (od WORDS_FROM)
        const ingredient = (fact) => wordsDay && INGREDIENT_LABELS.has(fact.label);
        const weight = (fact) => factScore(fact) + (covered.has(fact.label) ? 0.15 : 0) + (narrow(fact) || ingredient(fact) ? PLACE_BOOST : 0) + naming(fact);
        // Jména souvisejících osob, která zůstanou vidět (riddle.names, od NAMES_FROM)
        const keepNames = riddle.names.length ? new Set(riddle.names) : null;
        // Dodatečná jména (data.shownNames: otázka sestavená bez riddle.names) se jen ukážou: pořadí nápověd se počítá z textu
        // zakrytého jako dřív a ve výsledku se věty zakryté postaru vymění za věty se jmény
        const extraNames = !openDay && !keepNames && Array.isArray(data && data.shownNames)
            ? new Set(data.shownNames.filter(word => typeof word === 'string' && word.length <= 40 && /^\p{Lu}[\p{L}\-']*$/u.test(word)).slice(0, MAX_NAMES)) : null;
        const display = new Map();
        // Národnosti a státy z faktů, které zůstanou vidět (od LAND_TEXT_FROM, landShown)
        const land = landText ? landShown(data, facts) : null;
        const masker = (text, keep = null) => strongMask(text, keep, land);
        const mask = (text) => {
            const masked = masker(text, keepNames);
            if (extraNames && extraNames.size) {
                // Věta po větě, aby se dala najít i ve spojeném textu (úryvek ze dvou vět, poslední nápověda)
                sentencesOf(text).forEach(sentence => { const before = masker(sentence); const after = masker(sentence, extraNames); if (before !== after) display.set(before, after); });
                const after = masker(text, extraNames);
                if (after !== masked) display.set(masked, after);
            }
            return masked;
        };
        // Věta bez údaje (quiz-core isBareText: po zakrytí nezbudou aspoň dvě obsahová slova mimo druh a téma, číslo ani vlastní jméno)
        // se od LAND_TEXT_FROM neukáže – místo ní přijde jiná nápověda
        const core = landText ? coreApi() : null;
        const knownWords = [data && data.typeLabel, topicTitle].filter(Boolean).join(' ');
        const informative = (text) => !core || !core.isBareText || !core.isBareText(String(text).replace(/\*{4}/g, MARK), { known: knownWords });
        // Od CONTEXT_FROM ani věta, jejíž smysl stojí na předchozí větě („[***] později označil tento moment za nejhorší…“, needsContext)
        const contextDay = String(day) >= CONTEXT_FROM;
        // a od HOLLOW_FROM ani věta, která jen popírá nebo srovnává („Nejde o odlišnou odrůdu.“, isHollow)
        const hollowDay = String(day) >= HOLLOW_FROM;
        const standalone = (text) => informative(text) && !(contextDay && needsContext(text, data && data.typeLabel)) && !(hollowDay && isHollow(text));
        const reveal = (text) => [...display.keys()].sort((a, b) => b.length - a.length).reduce((result, before) => result.split(before).join(display.get(before)), text);
        // Od STORY_FROM ani věta, která nic nového neřekne: po odečtení slov, která říkají ostatní nápovědy (druh, téma, zadání, indicie,
        // související jméno, doba, fakta), plnicích slov definice a letopočtů pokrytých dobou nezbude žádné obsahové slovo. Posuzuje
        // se text, jak ho hráč uvidí (openText: jména a letopočty vidět)
        const contentWords = storyDay ? (coreApi() || {}).contentWords : null;
        const knownKeys = contentWords ? new Set(contentWords([data && data.typeLabel, topicTitle, data && data.question && data.question.title, ...riddle.keywords, ...sameWords,
            riddle.related && riddle.related.name, riddle.era && riddle.era.label, riddle.era && riddle.era.value, ...facts.flatMap(fact => [fact.label, fact.value])]
            .filter(value => typeof value === 'string' && value).join(' · ')).map(keyOf)) : null;
        const timeKnown = Boolean(riddle.era) || facts.some(fact => TIME_LABELS.has(fact.label));
        const fresh = (text) => {
            if (znameDay && EMPTY_TEXT.test(String(text || ''))) return false;
            if (!knownKeys && !knownLast) return true;
            const open = openSources.length ? openText(text, openSources, openStems) : String(text || '');
            // Od KNOWN_LAST_FROM ani věta, která prozradí, čím je položka známá (to je až poslední nápověda)
            if (knownSays(open)) return false;
            if (!knownKeys) return true;
            // Letopočty (ne rozměry ani počty: 1500×1250 km, 1200 m), když dobu už říká jiná nápověda
            const years = timeKnown ? new Set([...open.matchAll(YEAR_IN_TEXT)].map(match => match[1])) : new Set();
            return contentWords(open).some(word => !FILLER_WORD.test(word) && !knownKeys.has(keyOf(word)) && !years.has(word));
        };
        const sentences = sentencesOf(data && data.questionText).map(mask).filter(part => realWords(part) >= 3).filter(standalone).filter(fresh);
        // Úryvek z článku bez vět, které už jsou v popisu (článek často začíná stejně), nanejvýš dvě věty
        const said = new Set(sentences.map(text => text.toLocaleLowerCase('cs')));
        // Od CONTEXT_FROM závislá věta úryvku jen jako druhá hned za první, se kterou se v nápovědě spojí („Používali ji Řekové a Římané.
        // Ti ji nazývali…“); briefText dá do nápovědy nanejvýš první dvě věty
        const excerptSentences = (text) => {
            const kept = [];
            sentencesOf(mask(text)).forEach((sentence, i) => {
                const fine = !said.has(sentence.toLocaleLowerCase('cs')) && informative(sentence) && fresh(sentence);
                kept.push(fine && (standalone(sentence) || (i === 1 && kept[0] !== false)) ? sentence : false);
            });
            return kept.filter(Boolean);
        };
        const extraTexts = hints.filter(hint => (hint.kind === 'excerpt' || hint.kind === 'text') && hint.text)
            .map(hint => briefText(excerptSentences(hint.text))).filter(text => realWords(text) >= 3);
        const visuals = hints.filter(hint => hint.kind === 'visual' && hint.spec && !(String(day) >= PLAN_FROM && data && data.topic === 'vlajky' && data.category === 'vlajka' && hint.spec.highlightIso)).map(hint => ({ spec: hint.spec, label: hint.label || 'obrázek', icon: hint.icon || 'map' }));
        const anyPhoto = (data && data.questionImage && data.questionImage.url) || (hints.some(hint => hint.kind === 'photo') && data.photoUrl) || null;
        // Obecná fotka jde brzy (early), jinak na konec (photo: rozmazaná předposlední, ostrá poslední); od PLAN_FROM podle IMAGE_REVEAL
        // i mezi středními nápovědami (midPhoto, síla imageLevel), nebo vůbec
        const imageLevel = imageRevealOf(data, day, riddle);
        const early = anyPhoto && imageLevel === 'brzy' ? anyPhoto : null;
        const midPhoto = anyPhoto && typeof imageLevel === 'number' ? anyPhoto : null;
        const photo = anyPhoto && imageLevel === 'konec' ? anyPhoto : null;
        // Vlajka státu (od PLAN_FROM): hádá se, čí je vlajka, takže nápovědy jsou hlavně o vlajce (barvy, co na ní je, rok přijetí);
        // slepá mapa se zvýrazněným státem a vzdálenost od Prahy by stát řekly dřív než vlajka, takže se neukážou
        const flagDay = String(day) >= PLAN_FROM && Boolean(data) && data.topic === 'vlajky' && data.category === 'vlajka';
        const flag = flagDay && riddle.flag ? riddle.flag : null;
        const imageWords = flagDay ? ['Rozmazaná vlajka', 'Vlajka'] : ['Rozmazaná fotka', 'Ostrá fotka'];
        const name = (data && data.name) || '';
        // Od KNOWN_LAST_FROM je čím je položka známá úplně poslední nápovědou: středních nápověd je o jednu méně
        const knownClue = knownFacts.length ? { title: 'Čím je to známé', icon: 'star', parts: [{ type: 'facts', facts: knownFacts.map(fact => ({ ...fact })) }] } : null;
        const middle = (photo || early ? CLUES - 3 : CLUES - 2) - (knownClue ? 1 : 0);
        // První nápověda: druh a nejslabší fakt (ne ten, o kterém mluví ano/ne nebo doba); ostatní fakta od nejslabšího
        const ranked = facts.map((fact, index) => ({ fact, index })).sort((a, b) => weight(a.fact) - weight(b.fact) || a.index - b.index).map(entry => entry.fact);
        // Od YESNO_FROM ani fakt, který odpoví na výrok ano/ne (Kontinent: Asie × Je to v Evropě?, Založení: 1916 × Je to starší než 100 let?)
        const yesnoEntry = { parts: [{ type: 'yesno', items: riddle.yesno }] };
        const opener = ranked.find(fact => !covered.has(fact.label) && weight(fact) <= OPENER_MAX && !spoils({ parts: [{ type: 'facts', facts: [fact] }] }, yesnoEntry)) || null;
        // Střední nápovědy: krátké nápovědy, fakta, věty popisu (každá zvlášť), obrázky tématu (slepá mapa, osa…) a úryvek z článku;
        // seřadí se podle toho, jak moc odpověď prozrazují (revealScore), od nejslabší. Popis s letopočty, vlastními jmény a několika
        // zakrytými výskyty odpovědi („Západní [***]… Východního [***]“) tak přijde až po slepé mapě, krátká obecná věta naopak brzy.
        // keep = co se nechá, když je materiálu víc, než se vejde (nejdřív vypadne úryvek a další věty – textu má být málo)
        const queue = [];
        const factQueue = ranked.filter(fact => fact !== opener);
        const takeFacts = (count, keep) => {
            const part = factQueue.splice(0, count);
            if (part.length) queue.push({ title: 'Fakta', icon: 'info', keep, bonus: part.filter(fact => covered.has(fact.label)).length * 0.15 + part.filter(fact => narrow(fact) || ingredient(fact)).length * PLACE_BOOST + part.reduce((sum, fact) => sum + naming(fact), 0), parts: [{ type: 'facts', facts: part }] });
        };
        if (riddle.yesno.length) queue.push({ title: 'Ano, nebo ne', icon: 'circle-check', keep: 0, parts: [{ type: 'yesno', items: riddle.yesno }] });
        const compass = flagDay ? null : compassFor(data);
        if (compass) queue.push({ title: 'Od Prahy', icon: 'compass', keep: 0, parts: [{ type: 'compass', ...compass }] });
        if (riddle.era) queue.push({ title: 'Doba', icon: 'hourglass', keep: 0, parts: [{ type: 'era', label: riddle.era.label, value: riddle.era.value }] });
        if (riddle.keywords.length) queue.push({ title: 'Indicie', icon: 'lightbulb', keep: 0, parts: [{ type: 'keywords', words: riddle.keywords }] });
        if (riddle.related) queue.push({ title: 'Souvislost', icon: 'network', keep: 0, parts: [{ type: 'related', name: riddle.related.name, strong: riddle.related.strong }] });
        // Děj díla (od STORY_FROM, data.story z mystery-story.js): jména postav a začátek příběhu po souvisejícím jménu, s pevnou silou
        // (text děje má vlastní jména a podle textScore by šel až na konec). Postava, kterou už říká jiná nápověda, se neukáže; nápověda
        // Z děje začne větou, která nestojí na předchozí, a připojí nanejvýš jednu další, která jde hned po ní ve stejném odstavci
        if (storyDay) {
            const story = cleanStory(data && data.story);
            const cast = story.cast.filter(person => !wordsOf(person).length || !knownKeys || wordsOf(person).some(word => !knownKeys.has(keyOf(word)))).filter(person => !knownSays(person));
            if (cast.length) queue.push({ title: 'Postavy', icon: 'users', keep: 2, fixed: CAST_SCORE, parts: [{ type: 'cast', names: cast }] });
            const plots = [];
            story.lines.forEach((line, i) => {
                if (plots.length >= 2 || plots.some(group => group.includes(line)) || needsContext(line.text, data && data.typeLabel)) return;
                const next = story.lines[i + 1];
                const group = next && next.at === line.at + 1 && next.p === line.p && line.text.length + next.text.length < STORY_CLUE_LENGTH ? [line, next] : [line];
                if (fresh(group.map(part => part.text).join(' '))) plots.push(group);
            });
            plots.forEach((group, i) => queue.push({ title: 'Z děje', icon: 'scroll-text', keep: i ? 3 : 1, fixed: i ? STORY_NEXT_SCORE : STORY_SCORE, ...(i ? { storyMore: true } : {}), parts: [{ type: 'text', text: group.map(part => part.text).join(' ') }] }));
        }
        // Počet slov (od WORDS_FROM): slabá nápověda brzy, jen když se liší od obvyklého počtu v kategorii; když je materiálu víc, než se
        // vejde, vypadne první (keep 5), jinak se může spojit s jinou slabou nápovědou. Název se závorkou (C/2020 F3 (NEOWISE)) ho nemá:
        // není jasné, co z něj hráč napíše
        const spoken = wordsDay ? bareName(name) : name;
        const words = wordCount(spoken);
        if (wordsDay && words > 0 && !/[()]/.test(name) && !(riddle.usualWords.length ? riddle.usualWords : USUAL_FALLBACK).includes(words)) {
            queue.push({ title: 'Délka odpovědi', icon: 'ruler', keep: 5, parts: [{ type: 'note', text: `Odpověď má ${plural(words, 'slovo', 'slova', 'slov')}.`, words }] });
        }
        takeFacts(1, 1);
        // Úvodní věta popisu je definice („X je …“) a prozradí nejvíc: dostane přirážku, ať přijde až po ostatních větách
        sentences.slice(0, 3).forEach((text, i) => queue.push({ title: 'Z popisu', icon: 'quote', sentence: true, lead: i === 0, keep: i === 0 ? 1 : i === 1 ? 2 : 4, parts: [{ type: 'text', text }] }));
        takeFacts(2, 2);
        // Obrázek tématu (slepá mapa, osa) není text: zůstane vždy
        const mapLate = String(day) >= MAP_LATE_FROM;
        visuals.slice(0, 2).forEach((visual, i) => queue.push({ title: visual.label.charAt(0).toUpperCase() + visual.label.slice(1), icon: visual.icon, keep: i === 0 ? 0 : 3, ...(mapLate && visual.icon === 'map' ? { bonus: MAP_LATE_BOOST } : {}), parts: [{ type: 'visual', spec: visual.spec }] }));
        extraTexts.slice(0, 1).forEach(text => queue.push({ title: 'Z článku', icon: 'book-open', keep: 4, parts: [{ type: 'text', text }] }));
        while (factQueue.length) takeFacts(2, 3);
        // Vlajka (od PLAN_FROM): barvy slabě hned po úvodu, co na vlajce je (hvězdy, půlměsíc, kříž) uprostřed
        if (flag && flag.colors.length) queue.push({ title: 'Hlavní barvy vlajky', icon: 'palette', keep: 0, fixed: FLAG_COLORS_SCORE, parts: [{ type: 'keywords', words: flag.colors }] });
        if (flag && flag.motifs.length) queue.push({ title: 'Na vlajce', icon: 'flag', keep: 0, fixed: FLAG_MOTIFS_SCORE, parts: [{ type: 'keywords', words: flag.motifs }] });
        // Obrázek, který odpověď sám neřekne (od PLAN_FROM): ostrý mezi středními nápovědami se silou z IMAGE_REVEAL
        if (midPhoto) queue.push({ title: (data.questionImage && data.questionImage.url && data.questionImage.label) || 'Fotka', icon: 'image', keep: 0, fixed: imageLevel, parts: [{ type: 'photo', url: midPhoto, blur: false }] });
        queue.forEach((entry, index) => { entry.order = index; entry.score = entry.fixed !== undefined ? entry.fixed : revealScore(entry) + (entry.lead ? 0.35 : 0) + (entry.bonus || 0); });
        // Věta s národností nebo státem (od LAND_TEXT_FROM): přirážka jako fakt o státu a nejdřív spolu s ním (ne před ním)
        if (land) {
            const landFacts = queue.filter(entry => entry.parts.some(part => part.type === 'facts' && part.facts.some(fact => LAND_LABELS.has(fact.label))));
            const floor = landFacts.length ? Math.max(...landFacts.map(entry => entry.score)) : -Infinity;
            queue.filter(entry => entry.parts.some(part => part.type === 'text' && land.shows(part.text)))
                .forEach(entry => { entry.land = true; entry.score = entry.fixed !== undefined ? Math.max(entry.score, floor + 0.01) : Math.max(entry.score + PLACE_BOOST, floor + 0.01); });
        }
        // Do pěti (šesti) nápověd se vejde nanejvýš osm (devět) kousků, víc by byla zase stěna textu
        const budget = middle + 3;
        const kept = new Set([...queue].sort((a, b) => a.keep - b.keep || a.order - b.order).slice(0, budget));
        // Druhá nápověda Z děje (od STORY_FROM) jen na vlastní místo: když by se musela spojit s jinou, neukáže se (stěna textu)
        if (kept.size > middle) queue.filter(entry => entry.storyMore && kept.has(entry)).forEach(entry => kept.delete(entry));
        const sorted = queue.filter(entry => kept.has(entry)).sort((a, b) => a.score - b.score || a.order - b.order);
        // Od YESNO_FROM výrok ano/ne vždy před údajem, který na něj odpoví
        const chosen = yesnoDay ? yesNoFirst(sorted, spoils) : sorted;
        const landEntries = new Set(chosen.filter(entry => entry.land));
        // Další věty popisu (od from) a článku (každá zvlášť, zakryté), které v entries ještě nezazněly
        const moreTexts = (entries, from) => {
            const shown = new Set(entries.flatMap(entry => entry.parts.filter(part => part.type === 'text').map(part => part.text.toLocaleLowerCase('cs'))));
            const more = [...sentences.slice(from).map(text => ({ text, title: 'Další věta popisu', icon: 'book-open', sentence: true })),
                ...hints.filter(hint => (hint.kind === 'excerpt' || hint.kind === 'text') && hint.text)
                    .flatMap(hint => sentencesOf(mask(hint.text)).filter(standalone).filter(fresh).map(text => ({ text, title: 'Z článku', icon: 'book-open' })))];
            const result = [];
            for (const item of more) {
                const key = item.text.toLocaleLowerCase('cs');
                if (shown.has(key) || [...shown].some(text => text.includes(key) || key.includes(text))) continue;
                shown.add(key);
                result.push(item);
            }
            return result;
        };
        // Záložní nápovědy (od FILL_FROM; dřív jen místo prázdných hodin) v pořadí, ve kterém se berou: nejdřív z dat (fakta položky,
        // nejbližší známé místo, další indicie a výroky ano/ne, co to není), pak počet písmen a první písmeno; jen když ani to nestačí
        // (otázka skoro bez dat), hodně rozmazaná fotka a další písmena (celá odpověď nikdy). Žádná neopakuje, co už říkají nápovědy
        // entries a první nápověda. Vrátí [{ entry, score (síla jako revealScore), letters (hra s písmeny) }]
        const accepted = (data && data.question && Array.isArray(data.question.accepted)) ? data.question.accepted.filter(value => typeof value === 'string') : [];
        const answerParts = [name, ...accepted].flatMap(value => fold(value).split(/[^\p{L}\d]+/u)).filter(word => word.length >= 3);
        const nameLike = (text) => fold(text).split(/[^\p{L}\d]+/u).some(word => word.length >= 3
            && answerParts.some(part => part === word || (part.length >= 4 && word.length >= 4 && part.slice(0, 4) === word.slice(0, 4))));
        // Nesprávné možnosti otázky (tajemná otázka je neukazuje): podobné položky, které to nejsou; bez těch, které sdílí slovo s odpovědí
        const others = ((data && data.question && Array.isArray(data.question.choices)) ? data.question.choices : [])
            .filter(choice => choice && !choice.correct && typeof choice.label === 'string' && choice.label.trim() && choice.label.length <= 60 && !choice.label.includes(MARK))
            .map(choice => choice.label.trim()).filter(label => !nameLike(label)).slice(0, 3);
        const total = letterCount(spoken);
        const lettersText = words > 1 ? `Slova mají ${String(spoken).trim().split(/\s+/).map(letterCount).join(', ')} písmen.` : `Odpověď má ${plural(total, 'písmeno', 'písmena', 'písmen')}.`;
        const openerParts = opener ? [{ type: 'facts', facts: [opener] }] : [];
        const partText = (part) => (part.type === 'text' || part.type === 'note' || part.type === 'pattern' || part.type === 'compass' ? part.text || ''
            : part.type === 'facts' ? part.facts.map(fact => fact.value).join(' · ') : part.type === 'yesno' ? part.items.map(entry => entry.q).join(' · ')
                : part.type === 'keywords' ? part.words.join(' · ') : part.type === 'related' || part.type === 'near' ? part.name
                    : part.type === 'others' || part.type === 'cast' ? part.names.join(' · ') : part.type === 'era' ? part.value : '');
        // Bez čehokoli dalšího (jen teoreticky: otázka bez dat, fotky i možností s názvem o pár písmenech) aspoň počet slov
        const lengthNote = () => ({ title: 'Délka odpovědi', icon: 'ruler', parts: [{ type: 'note', text: `Odpověď má ${plural(words, 'slovo', 'slova', 'slov')}.` }] });
        // sorted = záložní nápovědy se pak seřadí podle síly mezi ostatní (výrok ano/ne přijde před údaj, který na něj odpoví)
        const fillersFor = (entries, { sorted = false } = {}) => {
            const parts = [...openerParts, ...entries.flatMap(entry => entry.parts || [])];
            const shownFacts = parts.filter(part => part.type === 'facts').flatMap(part => part.facts);
            const labels = new Set(shownFacts.map(fact => fact.label));
            const values = new Set(shownFacts.flatMap(fact => [fold(fact.value), ...listOf(fact.value).map(fold)]));
            const said = [data && data.typeLabel, topicTitle, ...parts.map(partText)].filter(Boolean).join(' · ');
            const plainSaid = fold(said);
            const asked = new Set(parts.filter(part => part.type === 'yesno').flatMap(part => part.items.map(entry => entry.q)));
            const factCore = coreApi();
            const visible = (fact) => { try { return Boolean(factCore && factCore.isFactVisible) && factCore.isFactVisible(fact.value, said, fact.label); } catch (error) { return false; } };
            const list = [];
            const add = (entry, score, letters = false) => list.push({ entry, score, letters });
            cleanFacts(extra.facts.filter(notKnown), new Set(shownFacts.map(fact => `${fact.label}|${fact.value}`)))
                .filter(fact => !labels.has(fact.label) && !values.has(fold(fact.value)) && !visible(fact))
                .forEach(fact => add({ title: 'Fakta', icon: 'info', parts: [{ type: 'facts', facts: [fact] }] }, weight(fact) + (KNOWN_FOR_LABELS.has(fact.label) ? KNOWN_FOR_BOOST : 0)));
            if (extra.near && !plainSaid.includes(fold(extra.near.name)) && !values.has(fold(extra.near.name))) {
                add({ title: 'Nejbližší známé místo', icon: 'map-pin', parts: [{ type: 'near', name: extra.near.name, km: extra.near.km }] }, NEAR_SCORE);
            }
            const freshWords = extra.words.filter(word => !values.has(fold(word)) && !clueWords.has(fold(word)) && !plainSaid.includes(fold(word)) && !knownSays(word));
            if (freshWords.length) { const part = { type: 'keywords', words: freshWords }; add({ title: 'Indicie', icon: 'lightbulb', parts: [part] }, partScore(part)); }
            // Od YESNO_FROM bez výroku, na který už odpoví první nápověda, nebo (záložní nápověda na pevném místě) jiná nápověda
            const spoiled = (entry) => spoils({ parts: [typePart, ...(sorted ? openerParts : parts)] }, { parts: [{ type: 'yesno', items: [entry] }] });
            extra.yesno.filter(entry => !asked.has(entry.q) && !spoiled(entry)).forEach(entry => { const part = { type: 'yesno', items: [entry] }; add({ title: 'Ano, nebo ne', icon: 'circle-check', parts: [part] }, partScore(part)); });
            const freshOthers = others.filter(label => !plainSaid.includes(fold(label)));
            if (freshOthers.length) add({ title: 'Co to není', icon: 'circle-x', parts: [{ type: 'others', names: freshOthers }] }, OTHERS_SCORE);
            // Hra s písmeny: počet písmen, první písmeno a v nouzi další písmena (vzor s písmeny počet písmen už říká)
            const shownLetters = Math.max(0, ...parts.filter(part => part.type === 'pattern').map(part => part.shown || 1));
            if (!shownLetters && total >= 2 && !parts.some(part => part.type === 'note' && part.text === lettersText)) {
                add({ title: 'Počet písmen', icon: 'type', parts: [{ type: 'note', text: lettersText, letters: total }] }, LETTERS_SCORE, true);
            }
            // Když nestačí ani první písmeno: fotka rozmazaná tak, že ukáže jen barvy a obrys (slabší než rozmazaná fotka před ostrou)
            const haze = photo && !parts.some(part => part.type === 'photo')
                ? { entry: { title: 'Hodně rozmazaná fotka', icon: 'image', parts: [{ type: 'photo', url: photo, blur: true, heavy: true }] }, score: HAZE_SCORE, letters: true } : null;
            // Víc než polovina písmen jen u otázky skoro bez dat (bez fotky a možností); celá odpověď nikdy
            for (let count = shownLetters + 1; count < total; count++) {
                add({ title: count === 1 ? 'První písmeno' : 'Další písmena', icon: 'type', parts: [{ type: 'pattern', text: answerPattern(spoken, count), letters: total, shown: count }] },
                    PATTERN_SCORE + 0.1 * (count - 1), true);
            }
            if (haze) {
                const more = list.findIndex(filler => filler.entry.parts.some(part => part.type === 'pattern' && part.shown > 1));
                list.splice(more >= 0 ? more : list.length, 0, haze);
            }
            // Úplně poslední možnost (otázka bez dat, fotky i možností s krátkým názvem): samohlásky odpovědi
            const vowels = [...new Set([...String(spoken).toLocaleLowerCase('cs')].filter(char => VOWELS.includes(char)))];
            const vowelsText = `Samohlásky v odpovědi: ${vowels.join(', ')}.`;
            if (vowels.length && !parts.some(part => part.type === 'note' && part.text === vowelsText)) add({ title: 'Samohlásky', icon: 'type', parts: [{ type: 'note', text: vowelsText }] }, PATTERN_SCORE, true);
            return list;
        };
        // need nápověd: z dat, kolik jich je, zbytek hrou s písmeny; po jedné, ať ani vybrané spolu nic neopakují (nejbližší místo mezi
        // nesprávnými možnostmi). Seřazené od nejslabší, hra s písmeny za nápovědami z dat
        const pickFillers = (entries, need, options = {}) => {
            const picked = [];
            for (let i = 0; i < need; i++) {
                const list = fillersFor([...entries, ...picked.map(filler => filler.entry)], options);
                const next = list.find(filler => !filler.letters) || list[0];
                if (!next) break;
                picked.push(next);
            }
            const bySize = (a, b) => a.score - b.score;
            return [...picked.filter(filler => !filler.letters).sort(bySize), ...picked.filter(filler => filler.letters).sort(bySize)];
        };
        // Chudá otázka od WORDS_FROM: místo záložních nápověd nejdřív slabší existující materiál – fakta z plánu otázky na název (od
        // nejslabšího), další věty (bez vět poslední nápovědy, když chybí fotka) a dvojice faktů po jednom; vše se seřadí podle síly
        let filled = null;
        if (wordsDay && chosen.length < middle) {
            const pool = chosen.map(entry => ({ entry, score: entry.score }));
            const room = () => middle - pool.length;
            spareFacts.map((fact, index) => ({ fact, index })).sort((a, b) => weight(a.fact) - weight(b.fact) || a.index - b.index).slice(0, Math.max(0, room()))
                .forEach(({ fact }) => pool.push({ entry: { title: 'Fakta', icon: 'info', parts: [{ type: 'facts', facts: [fact] }] }, score: weight(fact) }));
            moreTexts(chosen, photo ? 3 : 5).slice(0, Math.max(0, room())).forEach(item => {
                const entry = { title: item.title, icon: item.icon, ...(item.sentence ? { sentence: true } : {}), parts: [{ type: 'text', text: briefText([item.text], 200) }] };
                const shows = Boolean(land) && land.shows(item.text);
                if (shows) landEntries.add(entry);
                pool.push({ entry, score: revealScore(entry) + (shows ? PLACE_BOOST : 0) });
            });
            // Dvojice faktů a otázky ano/ne po jedné (každý kousek zvlášť je slabší nápověda)
            const split = (type, key, scoreOf) => {
                while (room() > 0) {
                    const index = pool.findIndex(({ entry }) => entry.parts.length === 1 && entry.parts[0].type === type && entry.parts[0][key].length > 1);
                    if (index < 0) return;
                    const { entry } = pool[index];
                    const [first, ...rest] = entry.parts[0][key];
                    pool.splice(index, 1, ...[[first], rest].map(list => ({ entry: { ...entry, parts: [{ ...entry.parts[0], [key]: list }] }, score: scoreOf(list) })));
                }
            };
            split('facts', 'facts', (list) => list.reduce((sum, fact) => sum + weight(fact), 0));
            split('yesno', 'items', (list) => partScore({ type: 'yesno', items: list }));
            // Zbylé hodiny (od FILL_FROM) dostanou záložní nápovědy: ty z dat seřazené podle síly mezi ostatní (od FILL_ORDER_FROM; 30. 11.
            // až za ně), hra s písmeny vždy až za všemi
            if (fillDay && room() > 0) {
                const picked = pickFillers(pool.map(item => item.entry), room(), { sorted: true });
                const above = () => Math.max(0, ...pool.map(item => item.score)) + 1;
                const floor = fillOrder ? 0 : above();
                picked.filter(filler => !filler.letters).forEach(filler => pool.push({ entry: filler.entry, score: floor + filler.score }));
                const last = above();
                picked.filter(filler => filler.letters).forEach(filler => pool.push({ entry: filler.entry, score: last + filler.score }));
            }
            filled = pool.map((item, index) => ({ ...item, index })).sort((a, b) => a.score - b.score || a.index - b.index).map(item => item.entry);
            if (yesnoDay) filled = yesNoFirst(filled, spoils);
        }
        // První zobrazená věta je „Z popisu“, další „Další věta popisu“
        let sentenceSeen = false;
        (filled || chosen).forEach(entry => { if (entry.sentence) { if (sentenceSeen) { entry.title = 'Další věta popisu'; entry.icon = 'book-open'; } else if (filled) { entry.title = 'Z popisu'; entry.icon = 'quote'; } sentenceSeen = true; } ['sentence', 'lead', 'order', 'score', 'keep', 'bonus', 'land', 'fixed', 'storyMore'].forEach(key => delete entry[key]); });
        // Málo materiálu (do WORDS_FROM): nejdřív další věty popisu a článku, až pak počet slov a písmen (žádná písmena ani konce odpovědi –
        // hádanka má zůstat hádankou)
        const spare = !filled && chosen.length < middle
            ? moreTexts(chosen, 3).slice(0, middle - chosen.length).map(item => ({ title: item.title, icon: item.icon, parts: [{ type: 'text', text: briefText([item.text], 200) }] })) : [];
        // Téma a druh už říká první nápověda (Co hledáme); záložní je počet písmen ve slovech (bez písmen samotných), do WORDS_FROM před ním
        // počet slov
        const letters = { title: 'Počet písmen', icon: 'type', parts: [{ type: 'note', text: words > 1
            ? `Slova mají ${String(spoken).trim().split(/\s+/).map(letterCount).join(', ')} písmen.` : `Odpověď má ${plural(letterCount(spoken), 'písmeno', 'písmena', 'písmen')}.` }] };
        const fallbacks = wordsDay ? [letters] : [{ title: 'Délka odpovědi', icon: 'ruler', parts: [{ type: 'note', text: `Odpověď má ${plural(words, 'slovo', 'slova', 'slov')}.` }] }, letters];
        const slots = [];
        // Od WORDS_FROM nebude první střední nápovědou stát, kraj, město ani kuchyně (Kuchyně: italská kuchyně u pizzy), když je po ruce
        // jiná nápověda bez místa: ta nejslabší z nich přijde před ně (u jídel s málo podklady by jinak zemi řekla hned 2. nápověda)
        const placeFirst = () => {
            const place = (entry) => landEntries.has(entry) || entry.parts.some(part => (part.type === 'facts' && part.facts.some(narrow)) || (part.type === 'text' && Boolean(land) && land.shows(part.text)));
            if (!wordsDay || slots.length < 2 || !place(slots[0])) return;
            // Počet a vzor písmen (záložní nápovědy) zůstanou až nakonec; od YESNO_FROM nepředběhne výrok ano/ne, na který odpoví
            const index = slots.findIndex((entry, i) => i > 0 && !place(entry) && !entry.parts.some(part => part.type === 'pattern' || part.letters)
                && !slots.slice(0, i).some(other => spoils(entry, other)));
            if (index <= 0) return;
            slots.unshift(...slots.splice(index, 1));
            // První zobrazená věta popisu je pořád „Z popisu“
            let sentenceSeen = false;
            slots.forEach(entry => {
                if (entry.title === 'Z popisu' || entry.title === 'Další věta popisu') Object.assign(entry, sentenceSeen ? { title: 'Další věta popisu', icon: 'book-open' } : { title: 'Z popisu', icon: 'quote' });
                if (/Z popisu|Další věta popisu/.test(entry.title)) sentenceSeen = true;
            });
        };
        // Od ZNAME_FROM první tři nápovědy obecné: silnou (strongEntry) na jejich místě předběhne nejbližší slabší, když je (nepředběhne výrok
        // ano/ne, na který odpoví); pořadí ostatních zůstane
        const generalFirst = () => {
            if (!znameDay) return;
            for (let i = 0; i < 2 - (early ? 1 : 0); i++) {
                if (!slots[i] || !strongEntry(slots[i])) continue;
                const index = slots.findIndex((entry, j) => j > i && !strongEntry(entry) && !slots.slice(i, j).some(other => spoils(entry, other)));
                if (index > i) slots.splice(i, 0, ...slots.splice(index, 1));
            }
        };
        if (chosen.length <= middle) {
            slots.push(...(filled || [...chosen, ...spare]));
            placeFirst();
            // Na co nezbude materiál ani záložní nápovědy (velmi krátká odpověď), zůstane místo (gap); od WORDS_FROM je počet písmen (silná
            // nápověda) až poslední před fotkou a místa před ním. Od FILL_FROM jsou záložní nápovědy už mezi ostatními (filled)
            const gap = () => ({ gap: true, parts: [] });
            if (wordsDay) {
                const missing = Math.max(0, middle - slots.length);
                const tail = fillDay ? [] : fallbacks.slice(0, missing);
                slots.push(...Array.from({ length: missing - tail.length }, gap), ...tail);
            }
            for (let i = 0; slots.length < middle; i++) slots.push(fallbacks[i] || gap());
            // Místa bez nápovědy (dřív „Bez nové nápovědy“) dostanou záložní nápovědy, na stejném místě a od nejslabší; počet písmen
            // přijde před vzorem s písmeny (ten ho už říká)
            const gaps = slots.map((entry, index) => (entry.gap ? index : -1)).filter(index => index >= 0);
            if (gaps.length) {
                const fill = pickFillers(slots.filter(entry => !entry.gap), gaps.length);
                gaps.forEach((index, i) => { slots[index] = fill[i] ? fill[i].entry : lengthNote(); });
                const counted = slots.findIndex(entry => entry === letters);
                const pattern = slots.findIndex(entry => entry.parts.some(part => part.type === 'pattern'));
                if (pattern >= 0 && counted > pattern) slots.splice(pattern, 0, ...slots.splice(counted, 1));
            }
        } else {
            // Víc materiálu než míst: sousední kousky se spojí, nejdřív ty nejmenší (krátké nápovědy k sobě, delší text zůstane sám),
            // nanejvýš dva do jedné nápovědy; přesný fakt se nespojí s hrubou nápovědou o něm (rok vedle doby vzniku by ji prozradil)
            const sizeOf = (group) => group.reduce((sum, entry) => sum + entry.parts.reduce((total, part) => total + (part.type === 'text' ? 1 + part.text.length / 120
                : part.type === 'visual' ? 2.5 : part.type === 'yesno' ? 1 + 0.2 * part.items.length : part.type === 'facts' ? 0.6 + 0.4 * part.facts.length : 1), 0), 0);
            const coarse = (group) => group.some(entry => entry.parts.some(part => part.type === 'yesno' || part.type === 'era'));
            const exact = (group) => group.some(entry => entry.parts.some(part => part.type === 'facts' && part.facts.some(fact => covered.has(fact.label))));
            // Od PLACE_ORDER_FROM ani vzdálenost a směr od Prahy s faktem o poloze (stát, země, kraj…)
            const compassIn = (group) => placeOrder && group.some(entry => entry.parts.some(part => part.type === 'compass'));
            // Od LAND_TEXT_FROM ani věta s národností či státem
            const located = (group) => placeOrder && group.some(entry => landEntries.has(entry) || entry.parts.some(part => part.type === 'facts' && part.facts.some(fact => LOCATION_LABELS.has(fact.label))));
            // Od PLAN_FROM obrázek mezi středními nápovědami zůstane sám
            const pictured = (group) => String(day) >= PLAN_FROM && group.some(entry => entry.parts.some(part => part.type === 'photo'));
            const clash = (a, b) => (coarse(a) && exact(b)) || (exact(a) && coarse(b)) || (compassIn(a) && located(b)) || (located(a) && compassIn(b)) || pictured(a) || pictured(b);
            // Od YESNO_FROM se výrok ano/ne nespojí s údajem, který na něj odpoví (ani v nouzi)
            const spoiled = (a, b) => [[a, b], [b, a]].some(([one, two]) => one.some(entry => two.some(other => spoils(entry, other))));
            // Dva texty spolu jen v nouzi (byla by z nich zase stěna textu)
            const texts = (group) => group.filter(entry => entry.parts.some(part => part.type === 'text')).length;
            const groups = chosen.map(entry => [entry]);
            // Počet slov (od WORDS_FROM) se nejdřív přidá k sousední slabé nápovědě, ne k textu (ostatní se spojí, jako by nebyl)
            const wordsAt = groups.findIndex(group => group[0].parts.some(part => part.type === 'note' && part.words));
            if (wordsAt >= 0 && groups.length > middle) {
                const near = [wordsAt + 1, wordsAt - 1].filter(i => i >= 0 && i < groups.length && !texts(groups[i]) && !clash(groups[i], groups[wordsAt]) && !spoiled(groups[i], groups[wordsAt]))
                    .sort((a, b) => sizeOf(groups[a]) - sizeOf(groups[b]));
                if (near.length) {
                    const at = Math.min(near[0], wordsAt);
                    groups.splice(at, 2, [...groups[at], ...groups[at + 1]]);
                }
            }
            while (groups.length > middle) {
                let best = -1;
                let bestSize = Infinity;
                // Poslední možnost (null) jen kdyby se jinak spojit nedalo: výrok, na který údaj odpoví, pak vypadne (yesNoClean)
                for (const strict of [true, false, null]) {
                    for (let i = 0; i + 1 < groups.length; i++) {
                        const merged = [...groups[i], ...groups[i + 1]];
                        if (strict && (merged.length > 2 || clash(groups[i], groups[i + 1]))) continue;
                        if (strict !== null && spoiled(groups[i], groups[i + 1])) continue;
                        const size = sizeOf(merged) + (texts(merged) > 1 ? 2 : 0);
                        // Při shodě pozdější dvojice: později smí být nápověda větší
                        if (size <= bestSize) { best = i; bestSize = size; }
                    }
                    if (best >= 0) break;
                }
                groups.splice(best, 2, [...groups[best], ...groups[best + 1]]);
            }
            groups.forEach(group => slots.push(group.length === 1 ? group[0] : { title: group.map(entry => (entry.title === 'Další věta popisu' ? 'Z popisu' : entry.title)).filter((title, index, all) => all.indexOf(title) === index).join(' · '), icon: group[group.length - 1].icon, parts: group.flatMap(entry => entry.parts) }));
            placeFirst();
        }
        generalFirst();
        const first = { title: 'Co hledáme', icon: 'telescope', parts: [{ type: 'type', topic: topicTitle, label: (data && data.typeLabel) || '' }, ...(opener ? [{ type: 'facts', facts: [opener] }] : [])] };
        // Od STORY_FROM rozmazaná méně (soft: 6 px místo 16 px), ať je poznat, co na fotce zhruba je
        const blurred = photo ? [{ title: imageWords[0], icon: 'image', parts: [{ type: 'photo', url: photo, blur: true, ...(storyDay ? { soft: true } : {}), ...(flagDay ? { label: imageWords[0] } : {}) }] }] : [];
        // Poslední nápověda: ostrá fotka (bez možností a bez písmen – ty hádanku úplně prozradily); bez fotky další věty popisu, a když
        // nejsou, nejsilnější záložní nápověda, která ještě nezazněla (dřív poznámka, že víc nebude – i u dřívějších dnů)
        const lastFillers = !photo && sentences.length <= 3 ? fillersFor([first, ...slots]) : [];
        const strongest = [...lastFillers.filter(filler => !filler.letters), ...lastFillers.filter(filler => filler.letters).slice(0, 1)].sort((a, b) => b.score - a.score)[0] || null;
        const final = photo ? { title: imageWords[1], icon: 'image', parts: [{ type: 'photo', url: photo, blur: false }] }
            : sentences.length > 3 ? { title: 'Poslední nápověda', icon: 'sparkles', parts: [{ type: 'text', text: sentences.slice(3, 5).join(' ') }] }
                : strongest ? strongest.entry : lengthNote();
        const shown = early ? [{ title: 'Fotka', icon: 'image', parts: [{ type: 'photo', url: early, blur: false }] }] : [];
        const clues = yesNoClean([first, ...shown, ...slots, ...blurred, final, ...(knownClue ? [knownClue] : [])].map((clue, index) => ({ ...clue, n: index + 1, hour: CLUE_HOURS[index] })));
        // Od OPEN_TEXT_FROM se ukáže text zakrytý jen kvůli odpovědi (openText); nápovědy i jejich pořadí zůstanou stejné
        if (openDay) {
            const stems = answerStemsOf(data);
            const sources = roundTexts(data);
            return clues.map(clue => ({ ...clue, parts: clue.parts.map(part => (part.type === 'text' ? { ...part, text: openText(part.text, sources, stems) } : part)) }));
        }
        return display.size ? clues.map(clue => ({ ...clue, parts: clue.parts.map(part => (part.type === 'text' ? { ...part, text: reveal(part.text) } : part)) })) : clues;
    };

    // --- Body a XP ---
    // clues = kolik nápověd bylo vidět při správném tipu, wrong = kolik špatných tipů bylo předtím
    const pointsFor = (clues, wrong = 0) => Math.max(1, MAX_POINTS + 1 - Math.max(1, Math.min(CLUES, clues)) - Math.max(0, wrong));
    const xpFor = (points) => (points > 0 ? XP_BASE + XP_PER_POINT * Math.min(MAX_POINTS, points) : 0);

    // --- Uložený stav v zařízení (mudrlant.mystery) ---
    // days: { den: { topic, q, tips: [{ text, correct, clues, at }], solved, clues, points, at (čas vyřešení), xp, synced, dismissed, seen } }
    // rounds: { den: data otázky } = otázka dne pro nápovědy (stejná po celý den, i když se změní data nebo Wikipedie); jen poslední dva dny
    const whole = (value, max) => (Number.isFinite(Number(value)) ? Math.max(0, Math.min(max, Math.floor(Number(value)))) : 0);
    const cleanTip = (tip) => (tip && typeof tip === 'object' ? { text: String(tip.text || '').slice(0, 80), correct: Boolean(tip.correct), clues: Math.max(1, whole(tip.clues, CLUES)), at: whole(tip.at, 1e14) } : null);
    // Tip, který je blízko (překlep, část názvu, jinak složený název), se nepočítá, ať ho hráč zkusí kolikrát chce (28. 12. 2026,
    // docs/sovicka/156-psany-tip.md; dřív nejvýš dvakrát za den). V záznamu dne se jen počítá, kolikrát to bylo
    const NEAR_MISSES = 99;
    const cleanEntry = (raw) => {
        if (!raw || typeof raw !== 'object') return null;
        const tips = [];
        for (const tip of (Array.isArray(raw.tips) ? raw.tips : []).slice(0, MAX_TIPS)) {
            const clean = cleanTip(tip);
            if (!clean) break;
            tips.push(clean);
            if (clean.correct) break;
        }
        const solvedTip = tips.find(tip => tip.correct);
        return {
            topic: typeof raw.topic === 'string' ? raw.topic.slice(0, 40) : '', q: typeof raw.q === 'string' ? raw.q.slice(0, 40) : '',
            name: typeof raw.name === 'string' ? raw.name.slice(0, 120) : '',
            tips, solved: Boolean(solvedTip), clues: solvedTip ? solvedTip.clues : tips.length ? tips[tips.length - 1].clues : 0,
            points: solvedTip ? pointsFor(solvedTip.clues, tips.indexOf(solvedTip)) : 0, at: solvedTip ? solvedTip.at : 0,
            xp: whole(raw.xp, 1000), synced: Number.isInteger(raw.synced) ? Math.max(0, Math.min(raw.synced, tips.length)) : 0,
            dismissed: Boolean(raw.dismissed), seen: whole(raw.seen, CLUES),
            // Kolikrát dnes zaznělo, že je hráč blízko (tip se nepočítal)
            near: whole(raw.near, NEAR_MISSES)
        };
    };
    const parseState = (raw) => {
        const state = { v: 1, days: {}, rounds: {} };
        if (!raw || typeof raw !== 'object') return state;
        if (raw.days && typeof raw.days === 'object' && !Array.isArray(raw.days)) {
            Object.keys(raw.days).filter(isDay).sort().slice(-HISTORY_DAYS).forEach(day => {
                const entry = cleanEntry(raw.days[day]);
                if (entry) state.days[day] = entry;
            });
        }
        if (raw.rounds && typeof raw.rounds === 'object' && !Array.isArray(raw.rounds)) {
            const valid = (round) => Boolean(round && typeof round === 'object' && round.question && Array.isArray(round.question.accepted));
            Object.keys(raw.rounds).filter(day => isDay(day) && valid(raw.rounds[day])).sort().slice(-2).forEach(day => { state.rounds[day] = raw.rounds[day]; });
        }
        return state;
    };
    const newEntry = (pick = {}) => cleanEntry({ topic: pick.topic, q: pick.q, name: pick.name, tips: [] });
    const statusOf = (entry) => (!entry ? 'new' : entry.solved ? 'solved' : entry.tips.length >= MAX_TIPS ? 'failed' : entry.tips.length ? 'open' : 'new');
    const tipsLeft = (entry) => (entry && !entry.solved ? Math.max(0, MAX_TIPS - entry.tips.length) : entry && entry.solved ? 0 : MAX_TIPS);
    // Tip hráče: vrátí nový záznam (nic nemění, když je hotovo)
    const addTip = (entry, { text, correct, clues, at }) => {
        const status = statusOf(entry);
        if (status === 'solved' || status === 'failed') return entry;
        return cleanEntry({ ...entry, tips: [...entry.tips, { text, correct, clues, at }] });
    };
    const wrongTips = (entry) => (entry ? entry.tips.filter(tip => !tip.correct).length : 0);

    // --- Minulé dny v Archivu denních her (dnes-archiv.js, docs/sovicka/73-tajemna-otazka-archiv.md) ---
    // Výsledky ostatních (mystery_stats, mystery_friends) dává server jen za posledních STATS_DAYS dní (mystery_visible, jinak chyba)
    const STATS_DAYS = 30;
    const statsOpen = (day, today) => isDay(day) && isDay(today) && day <= today && day >= addDays(today, -STATS_DAYS);
    // Kolo v archivu (den, který hráč v ten den nehrál): nápovědy se neodkrývají podle hodin, ale tlačítkem Další nápověda (začíná se 1.),
    // 3 tipy a body jako v běžné hře. Nic se neukládá do mudrlant.mystery: kolo je { shown, entry, near } jen v paměti
    const archiveRound = (pick = {}) => ({ shown: 1, entry: newEntry(pick), near: 0 });
    const archiveDone = (round) => Boolean(round && round.entry) && ['solved', 'failed'].includes(statusOf(round.entry));
    const archiveClue = (round) => (archiveDone(round) || round.shown >= CLUES ? round : { ...round, shown: Math.max(1, round.shown) + 1 });
    const archiveTip = (round, { text, correct, at }) => ({ ...round, entry: addTip(round.entry, { text, correct, clues: round.shown, at }) });
    // Základ XP jako v běžné hře (archiv z něj dá polovinu, DnesArchiv.half); nevyřešeno 0
    const archiveBase = (entry) => (entry && entry.solved ? xpFor(entry.points) : 0);
    // Poznámka k záznamu v mudrlant.archiv
    const archiveNote = (entry) => (entry && entry.solved ? `Vyřešeno ${withClues(entry.clues)} · ${pointsWord(entry.points)}` : 'Nevyřešeno');

    // --- Sdílení (bez odpovědi) ---
    // 🔍 za každou nápovědu, která byla vidět navíc před správným tipem, ❌ za špatný tip, ✅ za správný
    const shareGrid = (entry) => {
        if (!entry || !entry.tips.length) return '';
        const lastClues = entry.tips[entry.tips.length - 1].clues;
        return `${'🔍'.repeat(Math.max(0, lastClues - 1))}${entry.tips.map(tip => (tip.correct ? '✅' : '❌')).join('')}`;
    };
    const shareText = ({ appName = 'Mudrlant', day, entry, url = '' }) => [
        `${appName} · Tajemná otázka ${formatDay(day)}`,
        shareGrid(entry),
        entry && entry.solved ? `${entry.clues}. nápověda · ${pointsWord(entry.points)}` : 'tentokrát nevyřešeno',
        url
    ].filter(Boolean).join(' · ');
    // Karta obrázku ke sdílení (share-card.js): mřížka = tipy (správně / špatně), nic z odpovědi
    const cardInput = ({ day, entry, robe, url, appName }) => ({
        kicker: 'Tajemná otázka dne', headline: entry.solved ? 'Vyřešeno!' : 'Tentokrát ne',
        detail: entry.solved ? `${entry.clues}. nápověda · ${pointsWord(entry.points)}` : `${tipsWord(entry.tips.length)} bez úspěchu`,
        // Kdo obrázek dostane, už to rychleji uhodnout nemůže (nápovědy se odkrývají během dne): místo výzvy čas, kdy hráč uhodl
        grid: entry.tips.map(tip => tip.correct), note: entry.solved ? `Uhodnuto v ${formatClock(entry.at)}${entry.clues <= 2 ? ' · detektivní instinkt!' : ''}` : 'Zvládneš to ty?',
        day, robe, pose: entry.solved ? (entry.points >= 8 ? 'vitez' : 'radost') : 'premysleni', url, appName
    });

    // --- Pohyb na obrazovce (třídy mys-* a gold-rain ze src/input.css, blok „Tajemná otázka: pohyb“) ---
    // Čerstvý tip (mladší než MOTION_FRESH podle tip.at) se rozehraje: vyřešení zaostří rozmazanou fotku, vymění sovu, vyskočí jméno
    // a za 1. nebo 2. nápovědu krátce zaprší zlato; špatný tip zatřese hláškou a nový čip tipu vyskočí. Nápověda, která přibyla od
    // poslední návštěvy, jednou zazáří. Pohyb je funkcí času od prvního vykreslení (monotónní hodiny, ne Date.now), takže překreslení
    // během pohybu ho jen dovede dál (třída mys-skip-N posune začátek o N × 100 ms) a pozdější překreslení ukáže rovnou konečný stav.
    // Konečný stav (jméno, souhrn, tipy) je v HTML hned; při „omezit pohyb“ se žádné třídy pohybu nepřidají.
    const G = typeof globalThis !== 'undefined' ? globalThis : {};
    const MOTION_FRESH = 4000;
    const MOTION_MS = 1600;
    const SKIP_STEP = 100;
    const GLOW_KEY = 'mudrlant.mystery-zare';
    const monotonic = () => (G.performance && typeof G.performance.now === 'function' ? G.performance.now() : Date.now());
    const calmMotion = () => { try { return Boolean(G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (error) { return false; } };
    const motionStarts = new Map(); // klíč pohybu → okamžik prvního vykreslení
    // Kolik ms pohyb běží (0 = začíná teď), nebo null, když už doběhl
    const motionPhase = (key) => {
        const now = monotonic();
        if (!motionStarts.has(key)) {
            motionStarts.set(key, now);
            if (motionStarts.size > 40) motionStarts.delete(motionStarts.keys().next().value);
        }
        const elapsed = now - motionStarts.get(key);
        return elapsed >= 0 && elapsed < MOTION_MS ? elapsed : null;
    };
    const skipClass = (elapsed) => {
        const steps = Math.min(Math.round((elapsed || 0) / SKIP_STEP), MOTION_MS / SKIP_STEP);
        return steps > 0 ? ` mys-skip-${steps}` : '';
    };
    // Která nápověda už zazářila (den a číslo); v zařízení, ať se po návratu na obrazovku nebo restartu aplikace neopakuje
    let glowMemory = null;
    const readGlow = () => {
        try { if (G.localStorage) return JSON.parse(G.localStorage.getItem(GLOW_KEY) || 'null'); } catch (error) { /* bez úložiště jen v paměti */ }
        return glowMemory;
    };
    const writeGlow = (value) => {
        glowMemory = value;
        try { if (G.localStorage) G.localStorage.setItem(GLOW_KEY, JSON.stringify(value)); } catch (error) { /* bez úložiště jen v paměti */ }
    };
    const glowPhase = (view) => {
        // V archivu nic nezáří (paměť záře patří dnešní otázce)
        if (view.past || view.finished || view.archive || !(view.shown >= 1)) return null;
        const key = `glow|${view.day}|${view.shown}`;
        if (!motionStarts.has(key)) {
            const done = readGlow();
            if (done && done.day === view.day && Number(done.n) >= view.shown) return null;
            writeGlow({ day: view.day, n: view.shown });
        }
        return motionPhase(key);
    };
    // { tip: ms od začátku pohybu tipu | null, solve, miss, rain, glow: ms | null }
    const motionOf = (view, entry, status) => {
        const none = { tip: null, solve: false, miss: false, rain: false, glow: null };
        if (calmMotion()) return none;
        const glow = glowPhase(view);
        const index = entry.tips.length - 1;
        const last = index >= 0 ? entry.tips[index] : null;
        const age = last ? Date.now() - last.at : Infinity;
        const tip = !view.past && last && age > -1000 && age < MOTION_FRESH ? motionPhase(`tip|${view.day}|${index}|${last.at}`) : null;
        const solve = tip !== null && last.correct && status === 'solved';
        return { tip, solve, miss: tip !== null && !last.correct, rain: solve && entry.clues <= 2, glow };
    };
    // Sova se vymění (dalekohled zmizí, oslava vyskočí) a zpoza ní krátce zaprší zlato
    const RAIN_SPARKS = 14;
    const owlSwapHtml = (rain) => `<div data-mystery-owl class="relative mx-auto h-16 w-16 short:h-12 short:w-12">
                        ${rain ? `<div data-mystery-rain class="gold-rain" aria-hidden="true">${'<i class="gold-rain-spark"></i>'.repeat(RAIN_SPARKS)}</div>` : ''}
                        <img src="icons/topics/sova-dalekohled.webp" alt="" class="mys-owl-old absolute inset-0 h-full w-full object-contain drop-shadow-sm">
                        <img src="icons/topics/sova-oslava.webp" alt="" class="mys-owl-new absolute inset-0 h-full w-full object-contain drop-shadow-sm">
                    </div>`;

    // --- Vykreslení (HTML; h = pomocné funkce z app.js: topicIcon, photoFrame, visualFrame, avatarHtml, xpLine) ---
    const esc =(value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
    const art = (name, cls) => `<img src="icons/topics/${name}.webp" alt="" class="${cls} shrink-0 object-contain drop-shadow-sm">`;
    const ART = 'sova-dalekohled';
    const LABEL = 'text-[11px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400';
    const SECONDARY = 'flex min-w-0 items-center justify-center gap-1.5 rounded-2xl btn-3d-light bg-white px-2 py-2.5 text-sm font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-100';
    const PRIMARY = 'flex w-full items-center justify-center gap-2 rounded-2xl btn-3d bg-brand-700 px-4 py-3 text-base font-black text-white disabled:opacity-50';

    // Stav pro kartu na úvodu: view = { kind: 'today' | 'reveal', status, shown, next, entry, name, stats }
    const homeText = (view) => {
        if (view.kind === 'reveal') {
            const stats = view.stats && view.stats.players ? ` · uhodlo ${view.stats.solved_pct} %` : '';
            return `Odpověď: ${view.name || '?'}${stats}`;
        }
        if (view.status === 'solved') return `Vyřešeno v ${view.solvedAt} ${withClues(view.entry.clues)}`;
        if (view.status === 'failed') return 'Tentokrát ne · odpověď zítra';
        return `Nápověda ${view.shown}/${CLUES}${view.next ? ` · další v ${view.next.label}` : ` · ${leftWord(tipsLeft(view.entry))}`}`;
    };
    const factsHtml = (facts) => `<dl class="grid grid-cols-2 gap-1.5">${facts.map(fact => `<div class="rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900/60"><dt class="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">${esc(fact.label)}</dt><dd class="text-[14px] font-bold leading-snug text-slate-800 dark:text-slate-100">${esc(fact.value)}</dd></div>`).join('')}</dl>`;
    // Malá růžice: světové strany (S, V, J, Z) a šipka z Prahy (tečka uprostřed) ve směru místa; otočení je atribut SVG, ne inline styl
    const compassSvg = (part) => `<svg viewBox="-30 -30 60 60" class="h-16 w-16 shrink-0" aria-hidden="true">
            <circle r="28" stroke-width="2" class="fill-violet-50 stroke-violet-200 dark:fill-violet-950 dark:stroke-violet-800"></circle>
            ${[['S', 0, -20], ['V', 20, 0], ['J', 0, 20], ['Z', -20, 0]].map(([letter, x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" class="fill-slate-500 text-[9px] font-black dark:fill-slate-400">${letter}</text>`).join('')}
            ${part.dir ? `<path transform="rotate(${Number(part.deg) || 0})" d="M0 -15 L5.5 -5 L1.8 -5 L1.8 3 L-1.8 3 L-1.8 -5 L-5.5 -5 Z" class="fill-violet-700 dark:fill-violet-300"></path>` : ''}
            <circle r="3.2" stroke-width="1.2" class="fill-gold-400 stroke-white dark:stroke-slate-900"></circle>
        </svg>`;
    const partHtml = (part, clue, h, view) => {
        if (part.type === 'type') {
            return `<p class="flex flex-wrap items-center gap-1.5 text-[14px] font-bold text-slate-700 dark:text-slate-200">${part.topic ? `<span class="rounded-lg bg-violet-100 px-2 py-0.5 text-[12px] font-black text-violet-800 dark:bg-violet-900/60 dark:text-violet-100">${esc(part.topic)}</span>` : ''}${part.label ? `<span>Hledáme: <b class="text-slate-900 dark:text-white">${esc(part.label)}</b></span>` : ''}</p>`;
        }
        if (part.type === 'facts') return factsHtml(part.facts);
        // Ano/ne: otázka a odpověď jako odznak (zelené Ano, červené Ne)
        if (part.type === 'yesno') {
            return `<ul data-mystery-yesno class="flex flex-col gap-1">${part.items.map(entry => `<li class="flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900/60"><span class="min-w-0 flex-1 text-[14px] font-bold leading-snug text-slate-800 dark:text-slate-100">${esc(entry.q)}</span><span class="flex shrink-0 items-center gap-1 rounded-lg px-2 py-0.5 text-[12px] font-black ${entry.a ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-100' : 'bg-rose-100 text-rose-800 dark:bg-rose-900/70 dark:text-rose-100'}"><i data-lucide="${entry.a ? 'check' : 'x'}" class="h-3.5 w-3.5"></i>${entry.a ? 'Ano' : 'Ne'}</span></li>`).join('')}</ul>`;
        }
        if (part.type === 'compass') {
            const [head, ...rest] = part.dir ? [`Asi ${groupDigits(part.km)} km`, part.dir, 'od Prahy'] : [`Do ${COMPASS_MIN_KM} km`, 'od středu Prahy'];
            return `<div data-mystery-compass class="flex items-center gap-3">${compassSvg(part)}<p class="min-w-0 flex-1 leading-tight"><span class="block text-[22px] font-black text-slate-900 dark:text-white">${esc(head)}</span><span class="block text-[14px] font-bold text-slate-600 dark:text-slate-300">${esc(rest.join(' '))}</span></p></div>`;
        }
        if (part.type === 'era') {
            return `<p data-mystery-era class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900/60"><span class="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">${esc(part.label)}</span><b class="text-[15px] font-black leading-snug text-slate-800 dark:text-slate-100">${esc(part.value)}</b></p>`;
        }
        if (part.type === 'keywords') {
            return `<ul data-mystery-keywords class="flex flex-wrap gap-1.5">${part.words.map(word => `<li class="rounded-full bg-violet-100 px-3 py-1 text-[14px] font-black leading-snug text-violet-900 dark:bg-violet-900/60 dark:text-violet-50">${esc(word)}</li>`).join('')}</ul>`;
        }
        // Jména postav díla (od STORY_FROM)
        if (part.type === 'cast') {
            return `<ul data-mystery-cast class="flex flex-wrap gap-1.5">${part.names.map(person => `<li class="rounded-full bg-slate-100 px-3 py-1 text-[14px] font-black leading-snug text-slate-900 dark:bg-slate-900/70 dark:text-white">${esc(person)}</li>`).join('')}</ul>`;
        }
        if (part.type === 'related') {
            return `<p data-mystery-related class="flex flex-wrap items-baseline gap-x-2 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900/60"><span class="text-[13px] font-bold text-slate-600 dark:text-slate-300">Souvisí s:</span><b class="text-[16px] font-black leading-snug text-slate-900 dark:text-white">${esc(part.name)}</b></p>`;
        }
        // Nejbližší známé místo (záložní nápověda): jméno a vzdálenost
        if (part.type === 'near') {
            const distance = part.km ? `asi ${groupDigits(part.km)}${NBSP}km odtud` : `méně než 1${NBSP}km odtud`;
            return `<p data-mystery-near class="flex flex-wrap items-baseline gap-x-2 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900/60"><b class="text-[16px] font-black leading-snug text-slate-900 dark:text-white">${esc(part.name)}</b> <span class="text-[13px] font-bold text-slate-600 dark:text-slate-300">${esc(distance)}</span></p>`;
        }
        // Co to není (záložní nápověda): podobné položky z nesprávných možností – „Není to Eiger, Mont Blanc ani Ortler.“
        if (part.type === 'others') {
            const names = part.names.map(label => `<b class="text-slate-900 dark:text-white">${esc(label)}</b>`);
            const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} ani ${names[names.length - 1]}` : names[0];
            return `<p data-mystery-others class="rounded-xl bg-slate-50 px-2.5 py-1.5 text-[14px] font-bold leading-snug text-slate-700 dark:bg-slate-900/60 dark:text-slate-200">Není to ${list}.</p>`;
        }
        if (part.type === 'text') return `<p class="text-[14px] font-medium italic leading-snug text-slate-700 dark:text-slate-200">„${esc(part.text)}“</p>`;
        if (part.type === 'note') return `<p class="text-[14px] font-bold leading-snug text-slate-700 dark:text-slate-200">${esc(part.text)}</p>`;
        if (part.type === 'pattern') {
            const shown = [...String(part.text)].filter(char => char !== '_' && char.trim());
            const label = (part.shown || 1) > 1 ? `Vidět jsou písmena ${shown.join(', ')}, celkem ${plural(part.letters, 'písmeno', 'písmena', 'písmen')}` : `První písmeno ${part.text.charAt(0)}, ${plural(part.letters, 'písmeno', 'písmena', 'písmen')}`;
            return `<p data-mystery-pattern aria-label="${esc(label)}" class="break-words rounded-xl bg-violet-50 px-3 py-2 text-center font-mono text-lg font-black tracking-wider text-violet-900 dark:bg-violet-950/60 dark:text-violet-100">${esc(part.text)}</p>`;
        }
        if (part.type === 'visual') return h.visualFrame ? h.visualFrame(part.spec, `mystery-visual-${clue.n}`) : '';
        if (part.type === 'photo') {
            // Ostrá fotka, až když je odkrytá i poslední nápověda; dřív (a v rozmazané nápovědě) rozmazaná
            // Hodně rozmazaná (heavy, záložní nápověda) ukáže jen barvy a obrys
            const blur = part.blur && !view.finished;
            // Právě vyřešeno: dřív rozmazaná fotka se plynule zaostří (z rozmazání, jaké hráč viděl)
            const focus = !blur && part.blur && view.motion && view.motion.solve;
            const sharp = h.photoFrame ? h.photoFrame(`id="mystery-photo-${clue.n}" data-mystery-photo="sharp" data-url="${esc(part.url)}"`) : '';
            if (focus) return `<div class="relative h-44 overflow-hidden rounded-2xl"><div data-mystery-focus class="mys-focus${part.heavy ? ' mys-focus-heavy' : part.soft ? ' mys-focus-soft' : ''} absolute inset-0">${sharp}</div></div>`;
            return `<div class="relative h-44 overflow-hidden rounded-2xl">${blur ?`<div data-mystery-photo="blur" data-url="${esc(part.url)}" class="absolute -inset-4 scale-110 bg-cover bg-center ${part.heavy ? 'blur-xl' : part.soft ? 'blur-[6px]' : 'blur-lg'}" aria-hidden="true"></div><span class="absolute bottom-2 left-2 rounded-lg bg-black/60 px-2 py-0.5 text-[11px] font-bold text-white">${esc(part.heavy ? 'Hodně rozmazaná fotka' : part.label || 'Rozmazaná fotka')}</span>` : h.photoFrame ? h.photoFrame(`id="mystery-photo-${clue.n}" data-mystery-photo="sharp" data-url="${esc(part.url)}"`) : ''}</div>`;
        }
        if (part.type === 'choices') {
            if (!view.canGuess) return '';
            return `<div data-mystery-choices class="grid grid-cols-2 gap-1.5">${part.choices.map((label, index) => `<button type="button" data-action="mystery-choice" data-index="${index}" class="btn-3d-light min-h-[2.75rem] rounded-xl bg-white px-2 py-1.5 text-sm font-bold leading-tight text-slate-700 dark:bg-slate-700 dark:text-slate-100">${esc(label)}</button>`).join('')}</div>`;
        }
        return '';
    };
    const clueHtml = (clue, view, h) => {
        const open = clue.n <= view.shown;
        if (!open) {
            return `<li data-mystery-clue="${clue.n}" data-locked class="flex items-center gap-2.5 rounded-2xl border-2 border-dashed border-slate-300 px-3 py-2 text-[13px] font-bold text-slate-500 dark:border-slate-600 dark:text-slate-400"><i data-lucide="lock" class="h-4 w-4 shrink-0"></i><span class="min-w-0 flex-1">${clue.n}. nápověda</span><span class="shrink-0">v ${esc(hourLabel(clue.n))}</span></li>`;
        }
        const newest = clue.n === view.shown && !view.finished;
        // Nápověda, která přibyla od poslední návštěvy, jednou zazáří
        const glow = newest && view.motion && view.motion.glow !== null ? ` mys-glow${skipClass(view.motion.glow)}` : '';
        return `
            <li data-mystery-clue="${clue.n}" class="flex flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ${newest ? 'ring-2 ring-violet-500 dark:ring-violet-400' : 'ring-slate-200/70 dark:ring-slate-700/70'} dark:bg-slate-800/70${glow}">
                <h3 class="flex items-center gap-2 text-[12px] font-black uppercase tracking-wider text-violet-800 dark:text-violet-200"><i data-lucide="${clue.icon}" class="h-4 w-4"></i><span class="min-w-0 flex-1">${clue.n}. ${esc(clue.title)}</span>${view.hours === false ? '' : `<span class="shrink-0 font-bold normal-case tracking-normal text-slate-500 dark:text-slate-400">${esc(hourLabel(clue.n))}</span>`}</h3>
                ${clue.parts.map(part => partHtml(part, clue, h, view)).join('')}
            </li>`;
    };
    // Komunita: stats = null (načítá se), false (nedostupné), { hidden } (až po vyřešení), nebo { players, solved, solved_pct, fastest, avg_clues };
    // friends = { rows, friends, rank } nebo null/false
    // statsOld = den starší než STATS_DAYS (server výsledky ostatních nevrací); past = minulý den (u nikoho „Ten den nikdo z hráčů nehrál.“)
    const statsHtml = ({ stats, friends, guest = false, canLogin = false, statsOld = false, past = false }, h) => {
        let body;
        if (statsOld) body = `<p data-mystery-old class="text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Výsledky ostatních jsou jen za posledních ${STATS_DAYS} dní.</p>`;
        else if (guest) {
            body = `<p class="text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${canLogin ? 'Po přihlášení uvidíš, kolik hráčů tajemnou otázku uhodlo a jak si vedli tvoji přátelé.' : 'Výsledky ostatních jsou jen pro přihlášené hráče.'}</p>${canLogin ? `<button type="button" data-action="mystery-login" class="${SECONDARY} w-full"><i data-lucide="log-in" class="h-4 w-4"></i> Přihlásit se přes Google</button>` : ''}`;
        } else if (stats === null || stats === undefined) body = '<p class="text-[13px] font-semibold text-slate-500 dark:text-slate-400">Načítám, jak si vedli ostatní</p>';
        else if (stats === false) body = '<p class="text-[13px] font-semibold text-slate-500 dark:text-slate-400">Výsledky ostatních teď nejsou k dispozici.</p>';
        else if (stats.hidden) body = '<p class="text-[13px] font-semibold text-slate-500 dark:text-slate-400">Jak si vedli ostatní, uvidíš po vyřešení (nebo zítra).</p>';
        else if (!stats.players) body = `<p class="text-[13px] font-semibold text-slate-500 dark:text-slate-400">${past ? 'Ten den nikdo z hráčů nehrál.' : 'Zatím nikdo netipoval. Budeš první!'}</p>`;
        else {
            const line = [`Uhodlo ${stats.solved_pct} % hráčů`, stats.fastest ? `nejrychlejší v ${stats.fastest}` : '', stats.solved && stats.avg_clues ? `průměrně ${withClues(stats.avg_clues)}` : ''].filter(Boolean).join(', ');
            // Server umí pořadí dne (schéma 122): místo mezi všemi a tlačítko Pořadí, přátelé jsou v okně (mystery-poradi.js)
            const band = h.rankBand ? h.rankBand({ stats, friends, line, past }) : '';
            const rows = friends && Array.isArray(friends.rows) && friends.rows.length ? `
                <ol data-mystery-friends class="flex flex-col gap-1">
                    ${friends.rows.map(row => `<li data-mystery-row="${esc(row.id)}" class="flex items-center gap-2 rounded-xl px-1.5 py-1 ${row.me ? 'bg-violet-50 ring-1 ring-violet-300 dark:bg-violet-950/50 dark:ring-violet-700' : ''}"><span class="w-6 shrink-0 text-center text-[12px] font-black text-slate-500 dark:text-slate-400">${row.rank}.</span>${h.avatarHtml ? h.avatarHtml(row, 'h-7 w-7 text-sm', !row.me) : ''}<span data-player-name class="min-w-0 flex-1 wrap-anywhere text-[13px] font-bold text-slate-800 dark:text-slate-100">${esc(row.display_name || 'Hráč')}${row.me ? ' (ty)' : ''}</span><span class="flex shrink-0 flex-col items-end text-right text-[11px] font-bold leading-tight text-slate-600 dark:text-slate-300">${row.solved ? `<span>${esc(pointsWord(row.points))} · ${row.clues}. nápověda</span>${row.solved_at ? `<span data-mystery-time class="font-black text-violet-700 dark:text-violet-300">uhodnuto v ${esc(row.solved_at)}</span>` : ''}` : 'nevyřešeno'}</span></li>`).join('')}
                </ol>` : friends && friends.friends === 0 ? '<p class="text-[12px] font-semibold text-slate-500 dark:text-slate-400">Přátele si přidáš v profilu hráče.</p>' : '';
            const rank = friends && friends.rank && friends.rows && friends.rows.length > 1 ? `<p data-mystery-friend-rank class="text-[13px] font-black text-violet-800 dark:text-violet-200">Mezi přáteli ${friends.rank}. z ${friends.rows.length}</p>` : '';
            body = band || `<p data-mystery-community class="text-[14px] font-bold leading-snug text-slate-800 dark:text-slate-100">${esc(line)}</p>${rank}${rows}`;
        }
        return `<section id="mystery-stats" class="flex flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800/70 dark:ring-slate-700/70"><h2 class="${LABEL}">Jak si vedli ostatní</h2>${body}</section>`;
    };
    // Obrazovka: view = { day, past, shown, next, clues, entry, name, info ({ topic, id } položky pro popis po vyřešení), canGuess, finished, guest,
    // canLogin, stats, friends, statsOld, xp, xpNote, placeholder, pointsNow, pastLink, archive, settled }
    // archive = { play } ve hře z Archivu denních her: play = den hraný v archivu (nápovědy tlačítkem Další nápověda, bez hodin), jinak výsledek
    // dne, který hráč v ten den hrál nebo otevřel; dole tlačítko Archiv. pastLink = odkaz Minulé dny (archiv jen Tajemné otázky).
    // settled = překreslení bez najetí obrazovky (archiv po Další nápovědě)
    const MINULE = 'data-action="archiv-open" data-archiv-game="mystery"';
    const PRIMARY_ROW = 'flex min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl btn-3d bg-brand-700 px-4 py-3 text-base font-black text-white';
    const screenHtml = (view, h) => {
        const entry = view.entry || newEntry();
        const status = statusOf(entry);
        const left = tipsLeft(entry);
        const archive = view.archive || null;
        const playing = Boolean(archive && archive.play);
        const over = status === 'solved' || status === 'failed';
        const header = archive ? `Archiv · Tajemná otázka · ${formatDay(view.day)}` : view.past ? `Tajemná otázka · ${formatDay(view.day, true)}` : `Tajemná otázka dne · ${formatDay(view.day, true)}`;
        // V archivu se hraje mimo hodiny dne: u vyřešení bez času
        const summary = status === 'solved' ? (playing ? `Vyřešeno ${withClues(entry.clues)} · ${pointsWord(entry.points)}` : `Vyřešeno v ${formatClock(entry.at)} ${withClues(entry.clues)} · ${pointsWord(entry.points)}`)
            : status === 'failed' ? (view.past || playing ? 'Tentokrát nevyřešeno' : 'Tipy došly. Odpověď se dozvíš zítra.')
                : view.past ? 'Nevyřešeno' : `Nápověda ${view.shown}/${CLUES}${view.next ? ` · další v ${view.next.label}` : ''}`;
        const motion = motionOf(view, entry, status);
        // Nový čip tipu vyskočí (u vyřešení až po jménu odpovědi)
        const chipMotion = (index) => (motion.tip !== null && index === entry.tips.length - 1 ? ` mys-chip-pop${motion.solve ? ' mys-chip-late' : ''}` : '');
        const tips = entry.tips.length ? `<ul data-mystery-tips class="flex flex-wrap justify-center gap-1.5">${entry.tips.map((tip, index) => `<li class="flex items-center gap-1 rounded-lg ${tip.correct ? 'bg-emerald-400/25' : 'bg-rose-400/25'} px-2 py-0.5 text-[12px] font-bold text-white${chipMotion(index)}"><i data-lucide="${tip.correct ? 'check' : 'x'}" class="h-3.5 w-3.5"></i>${esc(tip.text || 'tip')}</li>`).join('')}</ul>` : '';
        // Odpověď (vyřešená dnes, minulý den, nebo dohraný den v archivu) a k ní popis z Wikipedie s fotkou v okně položky (app.js item-info),
        // jako po odpovědi v běžné hře
        const info = view.info && view.info.topic && view.info.id ? `<button type="button" data-action="item-info" data-mystery-info data-topic="${esc(view.info.topic)}" data-id="${esc(view.info.id)}" class="mt-1.5 inline-flex min-h-[2.5rem] items-center gap-1.5 rounded-xl bg-white/15 px-3 text-[13px] font-bold text-white ring-1 ring-white/25 hover:bg-white/25"><i data-lucide="book-open" class="h-4 w-4"></i> Popis z Wikipedie</button>` : '';
        const answered = view.past || status === 'solved' || (playing && over);
        const reveal = answered && view.name ? `<p data-mystery-answer class="mt-1 text-2xl font-black leading-tight text-gold-200${motion.solve ? ' mys-answer-pop' : ''}">${esc(view.name)}</p>${info}` : '';
        const form = view.canGuess ? `
            <form id="mystery-form" class="taj-form flex flex-col gap-1.5 bg-slate-50 dark:bg-slate-900" autocomplete="off">
                <label for="mystery-input" class="${LABEL} px-1">Tvůj tip · ${esc(tipsWord(left))}${playing ? '' : ' na celý den'} · teď za ${esc(pointsWord(view.pointsNow))}</label>
                <div class="flex gap-2">
                    <input id="mystery-input" type="search" inputmode="text" enterkeyhint="send" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(view.placeholder || 'Co to je?')}" class="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[16px] text-slate-800 placeholder:text-slate-500 focus:border-violet-400 focus:outline-none focus:ring-2 focus:ring-violet-400/30 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400">
                    <button type="submit" aria-label="Odeslat tip" class="btn-3d flex items-center justify-center rounded-xl bg-violet-700 px-4 text-white shadow-md"><i data-lucide="send" class="h-5 w-5"></i></button>
                </div>
            </form>` : '';
        // Další nápověda v archivu (dnešní otázka je odkrývá podle hodin)
        const more = playing && view.canGuess && view.shown < CLUES ? `<button type="button" data-action="mystery-archiv-clue" class="${SECONDARY} w-full"><i data-lucide="lightbulb" class="h-4 w-4 shrink-0"></i> Další nápověda <span class="font-semibold text-slate-500 dark:text-slate-400">${view.shown + 1}/${CLUES}</span></button>` : '';
        const moving = { ...view, motion, hours: !playing };
        const clues = (view.clues || []).slice().sort((a, b) => b.n - a.n).filter(clue => clue.n <= view.shown);
        const locked = view.past || view.finished || playing ? [] : (view.clues || []).filter(clue => clue.n > view.shown).slice(0, 1);
        // Obrazovka najede jen při otevření: překreslení po tipu nebo hlášce (a dočtení výsledků ostatních hned po něm) stojí
        const settled = Boolean(view.notice) || Boolean(view.settled) || entry.tips.some(tip => Math.abs(Date.now() - tip.at) < MOTION_FRESH);
        const results = over || view.past;
        const pastButton = (extra = '') => `<button type="button" ${MINULE} class="${SECONDARY}${extra}"><i data-lucide="calendar-range" class="h-4 w-4 shrink-0"></i> Minulé dny</button>`;
        const home = (cls) => `<button type="button" data-action="mystery-home" class="${cls}"><i data-lucide="house" class="h-5 w-5"></i> Zpět domů</button>`;
        const bar = archive
            ? `<div class="flex gap-2"><button type="button" data-action="archiv-back" data-archiv-day="${esc(view.day)}" class="${SECONDARY} shrink-0 px-4"><i data-lucide="calendar-range" class="h-4 w-4 shrink-0"></i> Archiv</button>${home(PRIMARY_ROW)}</div>`
            : view.past
                ? `<div class="grid ${view.pastLink ? 'grid-cols-2' : 'grid-cols-1'} gap-2">${view.pastLink ? pastButton() : ''}<button type="button" data-action="mystery-open" class="${SECONDARY}"><i data-lucide="telescope" class="h-4 w-4 shrink-0"></i> Dnešní otázka</button></div>${home(PRIMARY)}`
                : view.pastLink ? `<div class="flex gap-2">${pastButton(' shrink-0 px-3')}${home(PRIMARY_ROW)}</div>` : home(PRIMARY);
        return `
            <div id="mystery-screen" data-mystery-status="${status}"${archive ? ` data-mystery-archiv="${playing ? 'play' : 'day'}"` : ''} class="${settled ? '' : 'fade-in '}flex min-h-full w-full flex-col gap-2.5 bg-slate-50 p-4 pb-6 short:gap-2 short:p-3 dark:bg-slate-900${skipClass(motion.tip)}">
                <div class="${motion.rain ? 'shrink-0 overflow-hidden ' : ''}taj-hero rounded-[1.5rem] bg-gradient-to-br from-indigo-950 via-violet-900 to-indigo-900 px-4 pb-3 pt-3 text-center text-white shadow-lg short:pt-2">
                    ${motion.solve ? owlSwapHtml(motion.rain) : art(status === 'solved' ? 'sova-oslava' : ART, 'taj-hero-art mx-auto h-16 w-16 short:h-12 short:w-12')}
                    <p class="taj-hero-head mt-1 text-[11px] font-black uppercase tracking-widest text-gold-300">${esc(header)}</p>
                    ${reveal}
                    <p data-mystery-summary class="mt-0.5 text-[14px] font-bold text-violet-100">${esc(summary)}</p>
                    ${tips ? `<div class="mt-2">${tips}</div>` : ''}
                    ${view.xp ? h.xpLine(view.xp) : ''}
                    ${view.xpNote ? `<p data-archiv-note class="mt-0.5 text-[12px] font-semibold text-violet-100">${esc(view.xpNote)}</p>` : ''}
                </div>
                ${view.notice ? `<p data-mystery-notice role="status" class="${motion.miss ? 'mys-shake ' : ''}rounded-2xl px-3 py-2 text-center text-[13px] font-bold ring-1 ${view.noticeClose ? 'bg-amber-50 text-amber-900 ring-amber-300 dark:bg-amber-950/50 dark:text-amber-100 dark:ring-amber-700' : 'bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-100 dark:ring-rose-800'}">${esc(view.notice)}</p>` : ''}
                ${form}
                ${more}
                ${results && !archive ? `
                    <div class="grid grid-cols-2 gap-2">
                        <button type="button" data-action="mystery-share" class="${SECONDARY}"><i data-lucide="share-2" class="h-4 w-4 shrink-0"></i> Sdílet výsledek</button>
                        <button type="button" data-action="mystery-share-image" class="${SECONDARY}"><i data-lucide="image" class="h-4 w-4 shrink-0"></i> Sdílet obrázek</button>
                    </div>` : ''}
                ${results ? statsHtml({ ...view, past: view.past || Boolean(archive) }, h) : ''}
                <ol class="flex flex-col gap-2" aria-label="Nápovědy">${clues.map(clue => clueHtml(clue, moving, h)).join('')}${locked.map(clue => clueHtml(clue, moving, h)).join('')}</ol>
                ${playing && !over ? `<p class="px-1 text-[12px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Tajemná otázka z ${esc(formatDay(view.day))}, stejná jako ten den. Nápovědy odkrývá tlačítko Další nápověda. Čím dřív uhodneš, tím víc bodů: s 1. nápovědou ${MAX_POINTS}, s každou další o bod méně a každý špatný tip bod ubere. Když je tip blízko, hra to řekne a nepočítá ho. Archiv dá polovinu XP.</p>` : ''}
                ${!view.past && !view.finished && !archive ? `<p class="px-1 text-[12px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Stejná tajemná otázka pro všechny. Nápovědy přibývají během dne (${CLUE_HOURS.map(hour => `${hour}:00`).join(', ')}). Čím dřív uhodneš, tím víc bodů: s 1. nápovědou ${MAX_POINTS}, s každou další o bod méně a každý špatný tip bod ubere. Když je tip blízko, hra to řekne a nepočítá ho. V pořadí dne je výš ten, kdo má víc bodů, při shodě ten, kdo uhodl dřív.</p>` : ''}
                <div class="taj-bar sticky bottom-0 z-10 -mx-4 -mb-6 mt-auto flex flex-col gap-2 bg-slate-50/95 px-4 pb-6 pt-2 backdrop-blur short:-mx-3 short:px-3 dark:bg-slate-900/95">
                    ${bar}
                </div>
            </div>`;
    };

    return {
        CLUES, CLUE_HOURS, FACE_LAST_FROM, FACE_LAST, MAP_LATE_FROM, MAX_TIPS, NEAR_MISSES, MAX_POINTS, XP_BASE, XP_PER_POINT, KEY, ART,
        isDay, addDays, pragueClock, pragueDay, pragueTime, cluesAt, clueTime, hourLabel, nextClue, formatClock, formatDay, pointsWord, tipsWord, withClues, cluesWord,
        hash32, seededRandom, seedFor, topicForDay, topicDays, hasPhoto, candidatesOf, pickItem, NO_REPEAT_FROM, HISTORY_FROM, PLAN_FROM, ZNAME_FROM, ZNAME_MIN, znameCandidates, TOPIC_PLANS, MAX_GAP, CATEGORY_SHARE, planCandidates, topicCandidates, leftWord,
        sentencesOf, answerPattern, letterCount, strongMask, openMask, openText, answerStemsOf, OPEN_TEXT_FROM, NAMES_FROM, SHOWN_NAMES_FROM, PLACE_ORDER_FROM, LAND_TEXT_FROM, WORDS_FROM, usualWordsOf, landShown, shownNamesOf, relatedNames, roundTexts, cleanRiddle, textScore, revealScore, buildClues, pointsFor, xpFor,
        PRAGUE, haversineKm, bearingDeg, roundKm, compassOf, compassFor, eraOfYear, eraOfSpan, eraOf, yesNoOf, riddleOf, answerGuard,
        FILL_FROM, FILL_ORDER_FROM, GENERIC_PHOTO_FROM, GENERIC_PHOTO, IMAGE_REVEAL, IMAGE_NOT_COMMERCIAL, FAMOUS_FACE, imageRevealOf, flagOf, fameOf, YESNO_FROM, CONTEXT_FROM, needsContext, HOLLOW_FROM, isHollow, extraOf, cleanExtra, STORY_FROM, cleanStory,
        KNOWN_LAST_FROM, KNOWN_LAST_LABELS,
        parseState, newEntry, cleanEntry, statusOf, tipsLeft, addTip, wrongTips, shareGrid, shareText, cardInput,
        STATS_DAYS, statsOpen, archiveRound, archiveDone, archiveClue, archiveTip, archiveBase, archiveNote,
        homeText, statsHtml, screenHtml, MARK, MOTION_FRESH, MOTION_MS, GLOW_KEY
    };
});

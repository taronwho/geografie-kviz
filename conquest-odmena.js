// Dobývání: odměna za hru (docs/ODMENY-DOBYVANI.md, schéma 108). Čistá logika bez DOMu a sítě, používá ji conquest.js i conquest-ui.js.
// - XP za 1. až 3. místo (REWARD_XP), s boty podle průměru jejich podílů (botShare). Poslední místo XP nedostane.
// - Kdy odměna není: 4. a další hra dne (limit), hra ve dvou kratší než DUO_MINUTES (kratka), hra bez jediného dobytí (nic), skoro
//   neodehraná hra (malo). Lobby a formulář to řeknou předem (note), výsledek potom (resultHtml).
// - Vyplacení (createPayer): server vrací stejný výsledek s klíčem (key), dokud ho aplikace nepotvrdí. Klíč se zapíše do knihy v zařízení
//   zároveň s připsáním XP a teprve potom se pošle potvrzení, takže ztracená odpověď ani zavřená aplikace odměnu nevezme ani nezdvojí.
//   Databáze před schématem 108 klíč nepošle: vyplácí se postaru podle claimed_now.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantConquestOdmena = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const REWARD_XP = [150, 100, 50];
    const BOT_XP = { easy: 20, medium: 50, hard: 100 };
    const DAILY = 3; // her s odměnou za den
    const DUO_MINUTES = 20; // hra dvou hráčů dá odměnu, když opravdu trvala aspoň tolik
    const LONG_MINUTES = 720; // hra aspoň na 12 hodin se do tří her denně nepočítá
    const OLD_DUO_MINUTES = 1440; // pravidlo databáze před schématem 108: hra ve dvou jen aspoň na den
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
    const games = (count) => (count === 1 ? '1 hra' : count < 5 ? `${count} hry` : `${count} her`);

    // Podíl XP podle botů ve hře: průměr jejich podílů na celá procenta (stejně conquest_xp_share na serveru), bez botů 100 %
    const botShare = (levels) => {
        const list = (levels || []).filter(level => BOT_XP[level]);
        return list.length ? Math.round(list.reduce((sum, level) => sum + BOT_XP[level], 0) / list.length) : 100;
    };
    const cleanShare = (value) => (Number.isFinite(Number(value)) ? Math.max(0, Math.min(100, Math.round(Number(value)))) : 100);

    // Odměna z výsledku conquest_claim: { badge, xp, share? (jen pod 100 %), reason? (proč nic není), left? (kolik odměn dnes zbývá) }.
    // Se schématem 108 rozhoduje server (reward, xp, reason), starší databáze pošle jen eligible, místo a podíl
    const rewardFor = (result) => {
        const { place, players, eligible } = result;
        const share = cleanShare(result.xp_share ?? 100);
        const fresh = typeof result.reward === 'boolean';
        const left = Number.isInteger(result.rewards_left) ? { left: result.rewards_left } : {};
        if (fresh ? !result.reward : !eligible || !place) return { badge: false, xp: 0, ...left, reason: fresh ? result.reason || 'jina' : 'stara' };
        const xp = fresh && Number.isInteger(result.xp) ? result.xp
            : place <= 3 && (place === 1 || place < players) ? Math.round(REWARD_XP[place - 1] * share / 100) : 0;
        return { badge: place === 1, xp, ...(share < 100 ? { share } : {}), ...left };
    };

    // Proč hra odměnu nedala (výsledek hry)
    const WHY = {
        limit: `Dnes už máš odměnu za ${DAILY} hry. Další dostaneš zítra.`,
        kratka: `Hra ve dvou dá odměnu, jen když trvá aspoň ${DUO_MINUTES} minut.`,
        nic: 'Odměnu dá jen hra, ve které aspoň jednou něco dobudeš.',
        malo: 'Odměnu dá jen hra, ve které odehraješ aspoň tři tahy a na konci máš body.',
        stara: 'Odměnu dá hra aspoň tří hráčů nebo hra aspoň na den, ve které odehraješ tři tahy a na konci máš body.',
        jina: 'Za tuhle hru odměna není.'
    };
    // Bez XP, i když hra odměnu dává: poslední a další místa
    const placeWhy = (place, players) => (place && players && place >= players ? 'Za poslední místo XP nejsou.' : place > 3 ? 'XP jsou za první tři místa.' : '');

    // Co říct o odměně předem, když hráč hru zakládá, čeká v lobby: { tone: 'warn' (odměna nebude) | 'info' (záleží na délce), text }, nebo
    // null (nic zvláštního). players = kolik hráčů ve hře je (méně než 2 = počítá se s max), minutes = délka hry, left a rule = rewards_left
    // a reward_rule ze serveru (null = databáze před schématem 108, platí její starší pravidlo)
    const note = ({ players = 0, max = 2, minutes = 0, left = null, rule = null }) => {
        const duo = rule ? rule !== 'ok' : (players >= 2 ? players : max) === 2;
        if (!Number.isInteger(left) && !rule) return duo && minutes < OLD_DUO_MINUTES ? { tone: 'warn', text: 'Ve dvou je odměna, jen když je hra aspoň na den.' } : null;
        if (left === 0 && minutes < LONG_MINUTES) return { tone: 'warn', text: `Dnes už máš odměnu za ${DAILY} hry. Když hra skončí dnes, bude bez ní.` };
        if (rule === 'kratka') return { tone: 'warn', text: `Bez odměny: hra ve dvou musí trvat aspoň ${DUO_MINUTES} minut.` };
        return duo ? { tone: 'info', text: `Ve dvou je odměna, jen když hra potrvá aspoň ${DUO_MINUTES} minut.` } : null;
    };
    const leftText = (left) => (left > 0 ? `Dnes ještě ${games(left)} s odměnou` : `Dnešní ${DAILY} hry s odměnou už máš`);
    const noteHtml = (value, cls = '') => (value ? `<p data-cq-reward-note="${value.tone}" class="cq-reward-note cq-reward-${value.tone} flex items-center gap-1.5 rounded-xl px-2 py-1 text-[11.5px] font-bold leading-tight ${cls}"><i data-lucide="${value.tone === 'warn' ? 'ban' : 'award'}" class="h-3.5 w-3.5 shrink-0"></i><span class="min-w-0">${esc(value.text)}</span></p>` : '');
    // Rozcestník: kolik her s odměnou dnes zbývá (tři tečky a věta); null = databáze to neví
    const leftHtml = (left) => (Number.isInteger(left) ? `<p data-cq-rewards-left="${left}" class="cq-rewards-left flex items-center gap-2 px-1.5 text-[12px] font-bold leading-tight text-slate-600 dark:text-slate-300"><span class="flex shrink-0 gap-1" aria-hidden="true">${Array.from({ length: DAILY }, (x, i) => `<span class="cq-reward-dot${i < left ? ' cq-reward-dot-on' : ''}"></span>`).join('')}</span><span class="min-w-0">${esc(leftText(left))}${left > 0 ? '' : ', hrát jde dál bez ní'}</span></p>` : '');

    // Karta odměny ve výsledku hry: odznak a XP, nebo proč odměna není. seal = pečeť (conquest.js), place a players = moje umístění
    const cardHtml = (reward, { seal = '', place = null, players = 0 } = {}) => {
        if (!reward) return '';
        const left = Number.isInteger(reward.left) && reward.reason !== 'limit' ? `${leftText(reward.left)}.` : '';
        const small = (text, attr = '') => `<span class="block text-[11.5px] font-bold leading-tight text-amber-900/75 dark:text-gold-200/80"${attr}>${text}</span>`;
        if (reward.badge || reward.xp) {
            return `<div class="cq-reward flex items-center gap-2.5 rounded-2xl px-2.5 py-1.5" data-cq-reward>${seal}<span class="min-w-0 flex-1"><span class="block text-[11px] font-black uppercase tracking-wider text-amber-900/75 dark:text-gold-200/80">Odměna za tažení</span>
                <span class="block text-[14.5px] font-black text-slate-900 dark:text-white">${reward.badge ? 'Odznak Dobyvatel' : ''}${reward.badge && reward.xp ? ' · ' : ''}${reward.xp ? `+${reward.xp} XP` : ''}</span>${reward.share ? small(`Hra s boty: ${reward.share} % XP`, ' data-cq-reward-share') : ''}${left ? small(esc(left), ' data-cq-reward-left') : ''}</span></div>`;
        }
        const why = reward.reason ? WHY[reward.reason] || WHY.jina : placeWhy(place, players);
        return why ? `<div class="cq-reward cq-reward-none flex items-center gap-2.5 rounded-2xl px-2.5 py-1.5" data-cq-no-reward="${esc(reward.reason || 'misto')}"><i data-lucide="${reward.reason ? 'ban' : 'award'}" class="h-6 w-6 shrink-0 opacity-70"></i><span class="min-w-0 flex-1"><span class="block text-[14px] font-black leading-tight text-slate-900 dark:text-white">${reward.reason ? 'Bez odměny' : 'Bez XP'}</span>${small(esc(why))}${left ? small(esc(left), ' data-cq-reward-left') : ''}</span></div>` : '';
    };

    // --- Kniha vyplacených odměn v zařízení: { účet: [{ k: klíč, x: XP, b: odznak, s: podíl, r: důvod }] }, nejnovější na konci ---
    const PAID_KEY = 'mudrlant.conquestPaid';
    const PAID_MAX = 60;
    const cleanBook = (raw) => Object.fromEntries(Object.entries(raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}).filter(([, list]) => Array.isArray(list)).slice(-6)
        .map(([uid, list]) => [uid, list.filter(row => row && typeof row.k === 'string' && row.k).slice(-PAID_MAX)]));
    const rowOf = (key, reward) => ({ k: key, x: reward.xp || 0, ...(reward.badge ? { b: 1 } : {}), ...(reward.share ? { s: reward.share } : {}), ...(reward.reason ? { r: reward.reason } : {}) });
    const rewardOfRow = (row) => ({ badge: Boolean(row.b), xp: Number(row.x) || 0, ...(row.s ? { share: row.s } : {}), ...(row.r ? { reason: String(row.r) } : {}) });
    // deps: { read(), write(kniha), userId(), claim(hra) = conquest_claim, ack(hra) = conquest_claim_ack }.
    // settle(hra, pay) vrátí { result, reward, fresh (připsalo se právě teď), acked }; pay(result, reward) XP připíše a uloží
    const createPayer = ({ read, write, userId, claim, ack }) => {
        // Bez úložiště (soukromé okno) platí aspoň kniha v paměti
        const memory = new Map();
        const keyOf = (id) => `dobyvani|${id}`;
        const find = (uid, key) => memory.get(`${uid}|${key}`) || (cleanBook(read())[uid] || []).find(row => row.k === key) || null;
        const note = (uid, key, reward) => {
            const row = rowOf(key, reward);
            memory.set(`${uid}|${key}`, row);
            const { [uid]: mine = [], ...rest } = cleanBook(read());
            write({ ...rest, [uid]: [...mine.filter(old => old.k !== key), row].slice(-PAID_MAX) });
        };
        const settle = async (id, pay) => {
            const uid = userId();
            const result = await claim(id);
            // Mezitím se přihlásil někdo jiný: jeho postup se nemění a server výsledek vydá znovu
            if (!uid || userId() !== uid) return { result, reward: null, fresh: false, acked: false };
            const reward = rewardFor(result);
            const known = result.key ? find(uid, result.key) : null;
            const fresh = result.key ? !known : Boolean(result.claimed_now);
            // Nejdřív zápis, pak XP: obojí v jednom kroku, takže zavřená aplikace nic nerozdělí a chyba nic nezdvojí
            if (fresh) { note(uid, result.key || keyOf(id), reward); await pay(result, reward); }
            let acked = !result.key;
            if (result.key) { try { await ack(id); acked = true; } catch (error) { acked = false; } }
            return { result, reward: known ? rewardOfRow(known) : reward, fresh, acked };
        };
        // Odměna, kterou zařízení za hru připsalo (výsledek otevřený později); null = neví
        const paid = (id) => { const uid = userId(); const row = uid ? find(uid, keyOf(id)) : null; return row ? rewardOfRow(row) : null; };
        return { settle, paid };
    };

    return { REWARD_XP, BOT_XP, DAILY, DUO_MINUTES, LONG_MINUTES, WHY, PAID_KEY, PAID_MAX, botShare, rewardFor, note, noteHtml, leftText, leftHtml, cardHtml, placeWhy, cleanBook, createPayer };
});

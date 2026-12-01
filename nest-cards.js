// Karty tvorů z Hnízda: jak padají a jak se vylepšují (docs/SOVICKA.md oddíl 24). Čistá logika bez DOMu: vzácnosti stylů, zařazení
// stylů do vzácností (STYLE_TIER, jediná tabulka), šance podle vzácnosti tvora, pojistka proti smůle, leštění, album stylů a sloučení.
// Kreslení stylů má nest-card.js (a nest-card-styles.js); nest.js sem volá při dospělosti, milníku, sloučení a čištění stavu.
//
// Každý tvor má jednu kartu. Mění se jen styl (vzhled): čistě kosmetický, nic nepřidává a v soutěžích nehraje roli. Žádné placení,
// žádné balíčky; los je ze semínka hráče a id tvora (stejný na všech zařízeních, nedá se přelosovat novým načtením), šance jsou
// vidět v okně a leštění je jisté (hráč vybere ze tří stylů).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestCards = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Vzácnosti stylů od nejběžnější; barva = záblesk před otočením karty a štítek v okně (světle i tmavě čitelné s tmavým písmem)
    const TIERS = [
        { id: 'zakladni', name: 'Základní', color: '#9aa3ad' },
        { id: 'obycejna', name: 'Obyčejná', color: '#eef2f6' },
        { id: 'neobvykla', name: 'Neobvyklá', color: '#4cc26a' },
        { id: 'vzacna', name: 'Vzácná', color: '#4f9bff' },
        { id: 'epicka', name: 'Epická', color: '#b07cff' },
        { id: 'legendarni', name: 'Legendární', color: '#ffc23d' },
        { id: 'extremni', name: 'Extrémně vzácná', color: '#ff6fb5' },
        { id: 'neuveritelna', name: 'Neuvěřitelně vzácná', color: '#36e0d0' },
        // Mega vzácná (1. 12. 2026, přání hráče): nad vším, štítek duhový přechod (src/input.css .hn-tier-mega), odhalení nejdramatičtější
        { id: 'mega', name: 'Mega vzácná', color: '#ffd36a' }
    ];
    const TIER_IDS = TIERS.map(t => t.id);
    const tierIndex = (id) => TIER_IDS.indexOf(id);
    const tierName = (id) => (TIERS[tierIndex(id)] || TIERS[0]).name;
    // Rub karty podle vzácnosti (přání hráče 1. 12. 2026, docs/OBRAZKY.md č. 1960–1968): rub napoví vzácnost už při příletu. Jediné
    // místo, kde se rub vybírá: id obrázku, CSS třídy (src/input.css .hn-card-back-<id>) a cesta. Od Legendární jemný třpyt
    // (.hn-card-back-shine). Neznámá vzácnost = starý společný rub karta-rub.webp (č. 1581).
    const BACK_SHINE = ['legendarni', 'extremni', 'neuveritelna', 'mega'];
    const backOf = (tier) => {
        if (!TIER_IDS.includes(tier)) return { id: 'karta-rub', cls: 'hn-card-back', src: 'icons/textury/karta-rub.webp', shine: false };
        const shine = BACK_SHINE.includes(tier);
        return { id: `karta-rub-${tier}`, cls: `hn-card-back hn-card-back-${tier}${shine ? ' hn-card-back-shine' : ''}`, src: `icons/textury/karta-rub-${tier}.webp`, shine };
    };

    // ===== Zařazení stylů do vzácností: JEDINÁ tabulka. Přesun stylu = přepsat jeho vzácnost tady (nic jiného se nemění; šance platí
    // pro vzácnost, ne pro styl, a uvnitř vzácnosti mají styly stejnou šanci). Číslo v komentáři = číslo návrhu. =====
    const STYLE_TIER = {
        les: 'zakladni', // 21 Základní · Les
        louka: 'zakladni', // 22 Základní · Louka
        nebe: 'zakladni', // 23 Základní · Nebe
        drevo: 'zakladni', // 24 Základní · Dřevo
        papir: 'zakladni', // 25 Základní · Papír
        list: 'obycejna', // 1 Přírodovědný list
        znamka: 'obycejna', // 6 Poštovní známka
        sesit: 'obycejna', // 7 Sešit s pastelkami
        noviny: 'obycejna', // 8 Mimořádné vydání
        kolaz: 'obycejna', // 9 Papírová koláž
        cokolada: 'neobvykla', // 2 Obrázek z čokolády
        pas: 'neobvykla', // 10 Cestovní pas
        mapa: 'neobvykla', // 11 Stará mapa
        linoryt: 'neobvykla', // 12 Linoryt
        vysivka: 'neobvykla', // 13 Výšivka
        kronika: 'vzacna', // 4 Lesní kronika
        akvarel: 'vzacna', // 14 Akvarel
        akvarium: 'vzacna', // 15 Říční akvárium
        mraz: 'vzacna', // 16 Mráz na skle
        souhvezdi: 'epicka', // 3 Karta souhvězdí
        vitraz: 'epicka', // 17 Vitráž
        mozaika: 'epicka', // 18 Mozaika
        folie: 'legendarni', // 5 Duhová fólie
        hologram: 'legendarni', // 19 Hologram
        razba: 'legendarni', // 20 Zlatá ražba
        polarni: 'extremni', // 26 Polární záře
        jantar: 'extremni', // 27 Jantar
        geoda: 'extremni', // 28 Geoda
        klenot: 'neuveritelna', // 29 Kosmický klenot
        koruna: 'neuveritelna', // 30 Sluneční koruna
        mlhovina: 'mega', // 31 Kosmická mlhovina
        zrcadla: 'mega', // 32 Zrcadlový labyrint
        bourka: 'mega', // 33 Bouřkové nebe
        vodopad: 'mega', // 34 Duhový vodopád
        strom: 'mega' // 35 Strom života
    };
    // Pořadí stylů (číslo návrhu): stejné pořadí na všech zařízeních pro los uvnitř vzácnosti a pro album
    const STYLE_NO = {
        list: 1, cokolada: 2, souhvezdi: 3, kronika: 4, folie: 5, znamka: 6, sesit: 7, noviny: 8, kolaz: 9, pas: 10, mapa: 11, linoryt: 12, vysivka: 13,
        akvarel: 14, akvarium: 15, mraz: 16, vitraz: 17, mozaika: 18, hologram: 19, razba: 20, les: 21, louka: 22, nebe: 23, drevo: 24, papir: 25,
        polarni: 26, jantar: 27, geoda: 28, klenot: 29, koruna: 30, mlhovina: 31, zrcadla: 32, bourka: 33, vodopad: 34, strom: 35
    };
    const STYLE_IDS = Object.keys(STYLE_NO).sort((a, b) => STYLE_NO[a] - STYLE_NO[b]);
    const tierOf = (style) => (TIER_IDS.includes(STYLE_TIER[style]) ? STYLE_TIER[style] : 'zakladni');
    const stylesIn = (tier) => STYLE_IDS.filter(id => tierOf(id) === tier);

    // Šance v % podle vzácnosti tvora (každý sloupec = 100 %), pořadí jako TIERS. Mega vzácná (1. 12. 2026): sova běžná 1 : 20 000,
    // sova vzácná 1 : 5 000, super tvor 1 : 2 500, vzácná barva 1 : 1 250, třpytivá barva či vzor 1 : 333; ubrala se jen Extrémně vzácné
    const CLASSES = {
        sova: { name: 'Sova běžná', chances: [55, 25, 12, 5, 2.3, 0.6, 0.075, 0.02, 0.005] },
        sovaVzacna: { name: 'Sova vzácná', chances: [35, 28, 20, 10, 5, 1.6, 0.28, 0.1, 0.02] },
        super: { name: 'Super tvor, běžná barva', chances: [20, 25, 25, 16, 9.5, 3.6, 0.66, 0.2, 0.04] },
        barva: { name: 'Super tvor, vzácná barva', chances: [10, 18, 25, 24, 15, 6.5, 1.12, 0.3, 0.08] },
        trpyt: { name: 'Třpytivá barva nebo vzor', chances: [0, 5, 20, 30, 25, 15, 3.2, 1.5, 0.3] }
    };
    // Vzácnost tvora: druh (bezne, vzacne, super) a u super tvora barva dospělého (bezne, vzacne, trpytiva, vzor); sova v Měsíční
    // barvě (třpytivá, docs/SOVICKA.md oddíl 27) jako třpytivý super tvor, přirozená forma sovy (forma) vzácnost nemění
    const classOf = (spTier, colTier = '') => {
        if (spTier !== 'super') return colTier === 'trpytiva' ? 'trpyt' : spTier === 'vzacne' ? 'sovaVzacna' : 'sova';
        return colTier === 'vzacne' ? 'barva' : colTier === 'trpytiva' || colTier === 'vzor' ? 'trpyt' : 'super';
    };
    // Pojistka proti smůle (ukázaná otevřeně): nejpozději každá 8. karta je aspoň Vzácná, každá 25. aspoň Epická. Na tři nejvyšší
    // vzácnosti (Extrémně, Neuvěřitelně a Mega vzácná) pojistka není: jejich šance se s ní nemění. Počítají se losy (dospělost, milník, první karta po vydání), ne leštění.
    const PITY = [{ tier: 'vzacna', every: 8 }, { tier: 'epicka', every: 25 }];
    // Leštění o jeden stupeň: peříčka podle cílové vzácnosti a úkol (3 dny se správnou odpovědí v kvízu, kdy je tvor parťák nebo doma),
    // nejvýš jednou za 7 dní; tři nejvyšší vzácnosti (Extrémně, Neuvěřitelně a Mega vzácná) leštěním nejdou
    const POLISH_COST = { obycejna: 20, neobvykla: 40, vzacna: 80, epicka: 150, legendarni: 300 };
    const POLISH_TOP = 'legendarni';
    const POLISH_DAYS = 7;
    const QUEST_DAYS = 3;
    const OPTIONS = 3;

    // ----- Pomůcky (stejný hash jako nest.js: FNV-1a s promícháním) -----
    const DAY = /^\d{4}-\d{2}-\d{2}$/;
    const isDay = (v) => typeof v === 'string' && DAY.test(v);
    const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
    const hash = (text) => {
        let h = 2166136261;
        for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
        h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
        return h >>> 0;
    };
    const rand = (seed, key) => hash(`${seed}|${key}`) / 4294967296;
    const dayNum = (day) => Math.round(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) / 86400000);
    const addDays = (day, n) => new Date((dayNum(day) + n) * 86400000).toISOString().slice(0, 10);
    const minDay = (a, b) => (!a ? b || '' : !b ? a : a < b ? a : b);
    const maxDay = (a, b) => (a > b ? a : b) || '';
    const isStyle = (id) => typeof id === 'string' && Object.prototype.hasOwnProperty.call(STYLE_NO, id);
    const KINDS = ['d', 'g', 'm'];

    // ----- Čištění záznamu karty tvora c.kr (data ze zařízení i z účtu jsou cizí vstup) -----
    // s = styly, které karta kdy měla (styl → den; nic se neztratí, výměna je předá s tvorem), r = losy { k: d dospělost | g první karta
    // po vydání | m milník, d den, s styl, t vzácnost v době losu, p pojistka 1 = Vzácná, 2 = Epická }, l = leštění { d, s, t },
    // q = dny úkolu k leštění, v = kolik losů hráč už viděl odhalit, wa = kdy hráč naposledy zvolil nasazený styl (c.card)
    const cleanRoll = (raw) => {
        if (!isObject(raw) || !KINDS.includes(raw.k) || !isDay(raw.d) || !isStyle(raw.s) || !TIER_IDS.includes(raw.t)) return null;
        const out = { k: raw.k, d: raw.d, s: raw.s, t: raw.t };
        if (raw.p === 1 || raw.p === 2) out.p = raw.p;
        return out;
    };
    // ----- Póza tvora na kartě (c.kr.o): další náhodná vlastnost karty, ze semínka hráče a id tvora (stejná na všech zařízeních),
    // leštění ji nemění a jde s kartou do účtu i při budoucí výměně. Kombinace jsou nezávislé:
    // e oči: otevřené (bez klíče) asi 88 %, 'z' zavřené asi 10 %, 'm' mrknutí asi 2 %;
    // a moment: asi 5 % karet, 'k' roztažená křídla (druh s křídly), jinak 's' šťastné oči nebo 'v' velké lesklé oči;
    // f zrcadlově (kouká na druhou stranu) asi 15 %; z větší tvor asi 8 %; t mírně nakloněný asi 6 % (levné zvláštnosti bez obrázků).
    const POSE_EYES = ['z', 'm'];
    const POSE_MOMENTS = ['k', 's', 'v'];
    const POSE_CHANCE = { m: 0.02, z: 0.10, a: 0.05, f: 0.15, zoom: 0.08, tilt: 0.06 };
    const poseOf = (seed, id, wings = true) => {
        const r = (key) => rand(seed, `${id}|poza|${key}`);
        const out = {};
        const e = r('oci');
        if (e < POSE_CHANCE.m) out.e = 'm';
        else if (e < POSE_CHANCE.m + POSE_CHANCE.z) out.e = 'z';
        if (r('moment') < POSE_CHANCE.a) out.a = wings ? 'k' : (r('vyraz') < 0.5 ? 's' : 'v');
        if (r('zrcadlo') < POSE_CHANCE.f) out.f = 1;
        if (r('vetsi') < POSE_CHANCE.zoom) out.z = 1;
        if (r('naklon') < POSE_CHANCE.tilt) out.t = 1;
        return out;
    };
    const cleanPose = (raw) => {
        if (!isObject(raw)) return null;
        const out = {};
        if (POSE_EYES.includes(raw.e)) out.e = raw.e;
        if (POSE_MOMENTS.includes(raw.a)) out.a = raw.a;
        for (const key of ['f', 'z', 't']) if (raw[key] === 1) out[key] = 1;
        return out;
    };
    // Výraz, který se kreslí přes tělo ('' = otevřené oči): moment s výrazem má přednost před očima
    const poseExpr = (pose) => {
        const p = pose || {};
        if (p.a === 's') return 'stastne';
        if (p.a === 'v') return 'velke';
        return p.e === 'z' ? 'zavrene' : p.e === 'm' ? 'mrk' : '';
    };
    // Jedna krátká věta pro nováčka jen u vzácných póz (mrknutí, moment)
    const poseNote = (pose, fem = false) => {
        const p = pose || {};
        if (p.e === 'm' && p.a !== 's' && p.a !== 'v') return 'Mrká na tebe! Taková karta je vzácná.';
        if (p.a === 'k') return `${fem ? 'Roztáhla' : 'Roztáhl'} křídla! Taková karta je vzácná.`;
        if (p.a === 's') return 'Má radostný výraz! Taková karta je vzácná.';
        if (p.a === 'v') return 'Kouká velkýma očima! Taková karta je vzácná.';
        return '';
    };
    const clean = (raw) => {
        if (!isObject(raw)) return null;
        const out = {};
        const o = cleanPose(raw.o);
        if (o) out.o = o;
        const s = {};
        if (isObject(raw.s)) for (const [id, day] of Object.entries(raw.s)) if (isStyle(id) && isDay(day)) s[id] = day;
        if (Object.keys(s).length) out.s = s;
        const r = [];
        if (Array.isArray(raw.r)) for (const item of raw.r.slice(0, 6)) { const roll = cleanRoll(item); if (roll && !r.some(x => x.k === roll.k)) r.push(roll); }
        if (r.length) out.r = r.sort((a, b) => KINDS.indexOf(a.k) - KINDS.indexOf(b.k));
        const l = [];
        if (Array.isArray(raw.l)) for (const item of raw.l.slice(-12)) if (isObject(item) && isDay(item.d) && isStyle(item.s) && TIER_IDS.includes(item.t) && !l.some(x => x.d === item.d && x.s === item.s)) l.push({ d: item.d, s: item.s, t: item.t });
        if (l.length) out.l = l.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.s < b.s ? -1 : 1));
        const q = Array.isArray(raw.q) ? [...new Set(raw.q.filter(isDay))].sort().slice(-12) : [];
        if (q.length) out.q = q;
        if (Number.isInteger(raw.v) && raw.v > 0 && raw.v <= 6) out.v = raw.v;
        if (typeof raw.wa === 'number' && raw.wa > 0 && raw.wa < 1e13) out.wa = Math.floor(raw.wa);
        // Každý styl z losu a leštění je i ve sbírce stylů karty
        for (const item of [...(out.r || []), ...(out.l || [])]) { out.s = out.s || {}; out.s[item.s] = minDay(out.s[item.s], item.d); }
        return Object.keys(out).length ? out : null;
    };
    // Sloučení dvou zařízení: nic se neztratí. Styly sjednocené (dřívější den), losy po druzích (stejný druh je ze semínka stejný;
    // kdyby se lišil kvůli pojistce, vyhraje dřívější a pak menší zápis, ať je výsledek všude stejný), leštění sjednocená, dny úkolu
    // sjednocené, viděné losy na maximum, nasazený styl z novější volby (wa) – to řeší nest.js u c.card
    const merge = (x, y) => {
        if (!x && !y) return null;
        if (!x || !y) return clean(x || y);
        const s = { ...(y.s || {}) };
        for (const [id, day] of Object.entries(x.s || {})) s[id] = minDay(s[id], day);
        const r = [];
        for (const k of KINDS) {
            const pair = [...(x.r || []), ...(y.r || [])].filter(item => item.k === k).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : JSON.stringify(a) < JSON.stringify(b) ? -1 : 1));
            if (pair.length) r.push(pair[0]);
        }
        return clean({ o: x.o || y.o, s, r, l: [...(x.l || []), ...(y.l || [])], q: [...(x.q || []), ...(y.q || [])], v: Math.max(x.v || 0, y.v || 0), wa: Math.max(x.wa || 0, y.wa || 0) });
    };

    // ----- Pojistka: počítadlo losů hráče (ze všech tvorů, i ze vzpomínek; seřazené podle dne, id tvora a druhu losu) -----
    const rollsOf = (creatures) => {
        const out = [];
        for (const [id, c] of Object.entries(creatures || {})) for (const roll of (c && c.kr && c.kr.r) || []) out.push({ ...roll, id });
        return out.sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : KINDS.indexOf(a.k) - KINDS.indexOf(b.k)));
    };
    // { since: [od poslední aspoň Vzácné, od poslední aspoň Epické], left: [za kolik losů nejpozději, ...], floor: vzácnost, kterou
    // pojistka zaručí příštímu losu (nebo '') }
    const pityOf = (creatures) => {
        const since = PITY.map(() => 0);
        for (const roll of rollsOf(creatures)) PITY.forEach((p, i) => { since[i] = tierIndex(roll.t) >= tierIndex(p.tier) ? 0 : since[i] + 1; });
        const left = PITY.map((p, i) => Math.max(1, p.every - since[i]));
        let floor = '';
        PITY.forEach((p, i) => { if (since[i] >= p.every - 1) floor = p.tier; });
        return { since, left, floor, total: rollsOf(creatures).length };
    };
    // Šance pro tvora (v %, pořadí TIERS); s pojistkou se šance vzácností pod zaručenou přičtou zaručené (tři nejvyšší se nemění).
    // Vzácnost bez stylů (kdyby je tabulka všechny přesunula) se přičte nejbližší nižší se styly, jinak vyšší.
    const chancesFor = (cls, floor = '') => {
        const base = (CLASSES[cls] || CLASSES.sova).chances.slice();
        const at = floor ? tierIndex(floor) : -1;
        if (at > 0) for (let i = 0; i < at; i++) { base[at] += base[i]; base[i] = 0; }
        for (let i = 0; i < base.length; i++) {
            if (!base[i] || stylesIn(TIER_IDS[i]).length) continue;
            let to = -1;
            for (let j = i - 1; j >= Math.max(0, at); j--) if (stylesIn(TIER_IDS[j]).length) { to = j; break; }
            if (to < 0) for (let j = i + 1; j < base.length; j++) if (stylesIn(TIER_IDS[j]).length) { to = j; break; }
            if (to >= 0) { base[to] += base[i]; base[i] = 0; }
        }
        return base.map(v => Math.round(v * 1000) / 1000);
    };
    // Los ze semínka: vzácnost podle šancí, styl uvnitř vzácnosti se stejnou šancí. kind = d | g | m.
    const roll = (seed, id, kind, cls, floor, day) => {
        const chances = chancesFor(cls, floor);
        const total = chances.reduce((a, b) => a + b, 0);
        let at = rand(seed, `${id}|karta|${kind}`) * total;
        let tier = TIER_IDS[0];
        for (let i = 0; i < TIERS.length; i++) { if (!chances[i]) continue; tier = TIER_IDS[i]; if (at < chances[i]) break; at -= chances[i]; }
        const list = stylesIn(tier);
        const style = list[Math.floor(rand(seed, `${id}|karta|${kind}|styl`) * list.length)] || STYLE_IDS[0];
        const out = { k: kind, d: day, s: style, t: tier };
        const rawBase = (CLASSES[cls] || CLASSES.sova).chances;
        // p = pojistka opravdu pomohla (bez ní by padla nižší vzácnost)
        if (floor && rand(seed, `${id}|karta|${kind}`) * 100 < rawBase.slice(0, tierIndex(floor)).reduce((a, b) => a + b, 0)) out.p = floor === 'epicka' ? 2 : 1;
        return out;
    };
    // Výchozí styl z doby před losováním (rozhodnutí 30. 11. 2026; první karta po vydání ho tvorovi nechá ve sbírce): sova Přírodovědný
    // list, super tvor v běžné barvě Obrázek z čokolády, vzácná barva Karta souhvězdí, třpytivá barva a vzory Duhová fólie
    const legacyStyle = (spTier, colTier = '') => {
        if (spTier !== 'super') return colTier === 'trpytiva' ? 'folie' : 'list';
        return colTier === 'vzacne' ? 'souhvezdi' : colTier === 'trpytiva' || colTier === 'vzor' ? 'folie' : 'cokolada';
    };
    // Náhled karty mláděte (karta ještě nepadla): jeden ze Základních stylů podle id tvora
    const previewStyle = (id) => { const list = stylesIn('zakladni'); return list.length ? list[hash(`${id}|nahled`) % list.length] : 'les'; };
    // Nejvyšší vzácnost, kterou karta tvora má (podle dnešní tabulky)
    const bestTier = (kr) => Object.keys((kr && kr.s) || {}).reduce((best, id) => (tierIndex(tierOf(id)) > tierIndex(best) ? tierOf(id) : best), 'zakladni');
    // Neviděné losy (okno odhalení): losy za počtem viděných
    const unseen = (kr) => ((kr && kr.r) || []).slice((kr && kr.v) || 0);

    // ----- Leštění -----
    // Stav leštění tvora: { can, reason, from, to, cost, quest { have, need }, next (den, odkdy znovu), wait (kolik dní ještě čekat),
    // short (kolik peříček chybí), options (3 styly). Texty důvodů jsou pro nováčka: krátce, bez interních pojmů.
    const polishInfo = (seed, id, c, today, feathers) => {
        const kr = c && c.kr;
        if (!kr || !kr.r || !kr.r.length) return { can: false, reason: 'Kartu dostane tvor v dospělosti.', options: [] };
        const from = bestTier(kr);
        const fromAt = tierIndex(from);
        if (fromAt >= tierIndex(POLISH_TOP)) return { can: false, top: true, from, reason: fromAt > tierIndex(POLISH_TOP) ? 'Tahle karta je tak vzácná, že se už leštit nedá.' : 'Legendární karta je nejvýš, kam jde vyleštit.', options: [] };
        const to = TIER_IDS[fromAt + 1];
        const last = (kr.l || []).reduce((m, x) => maxDay(m, x.d), '');
        const start = maxDay(last, (kr.r[0] && kr.r[0].d) || '');
        const have = (kr.q || []).filter(d => d > start && d <= today).length;
        const next = last ? addDays(last, POLISH_DAYS) : '';
        const cost = POLISH_COST[to];
        const owned = new Set(Object.keys(kr.s || {}));
        // Tři styly cílové vzácnosti: nejdřív ty, které karta ještě nemá, v pořadí ze semínka (stejné na všech zařízeních)
        const pool = stylesIn(to).sort((a, b) => (owned.has(a) - owned.has(b)) || rand(seed, `${id}|lesk|${to}|${a}`) - rand(seed, `${id}|lesk|${to}|${b}`));
        const options = pool.slice(0, OPTIONS);
        const wait = next && today < next ? Math.round((Date.parse(`${next}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 864e5) : 0;
        const short = Math.max(0, cost - feathers);
        const days = (n) => `${n} ${n === 1 ? 'den' : n <= 4 ? 'dny' : 'dní'}`;
        let reason = '';
        if (wait) reason = `Další leštění půjde za ${days(wait)}.`;
        else if (have < QUEST_DAYS) reason = 'Nejdřív splň úkol.';
        else if (short) reason = `Chybí ti ${short} ${short === 1 ? 'peříčko' : short <= 4 ? 'peříčka' : 'peříček'}.`;
        else if (!options.length) reason = 'Teď tu není žádný styl na výběr.';
        return { can: !reason, reason, from, to, cost, quest: { have: Math.min(have, QUEST_DAYS), need: QUEST_DAYS }, next, wait, short, options };
    };
    // Album stylů hráče: styl → { day, id } (kdy a u kterého tvora ho hráč poprvé měl); ka = trvalý záznam ve stavu
    const ALBUM_KEY = /^[a-z]{2,12}$/;
    const cleanAlbum = (raw) => {
        const out = {};
        if (isObject(raw)) for (const [id, day] of Object.entries(raw)) if (ALBUM_KEY.test(id) && isStyle(id) && isDay(day)) out[id] = day;
        return out;
    };
    const albumOf = (creatures, ka = {}) => {
        const out = {};
        for (const [style, day] of Object.entries(ka || {})) if (isStyle(style)) out[style] = { day, id: '' };
        for (const [id, c] of Object.entries(creatures || {})) {
            for (const [style, day] of Object.entries((c && c.kr && c.kr.s) || {})) {
                const mine = out[style];
                if (!mine || day < mine.day || (!mine.id && day <= mine.day)) out[style] = { day, id };
                else if (!mine.id) mine.id = id;
            }
        }
        return out;
    };
    const fmt = (v) => `${String(v).replace('.', ',')} %`;
    return {
        TIERS, TIER_IDS, tierIndex, tierName, backOf, BACK_SHINE, STYLE_TIER, STYLE_NO, STYLE_IDS, tierOf, stylesIn, CLASSES, classOf, PITY, POLISH_COST, POLISH_TOP, POLISH_DAYS, QUEST_DAYS,
        OPTIONS, POSE_CHANCE, poseOf, cleanPose, poseExpr, poseNote, clean, merge, rollsOf, pityOf, chancesFor, roll, legacyStyle, previewStyle, bestTier, unseen, polishInfo, cleanAlbum, albumOf, isStyle, fmt, hash
    };
});

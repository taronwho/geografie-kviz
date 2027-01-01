// Váhy (logika vahy.js): obrazovky úvod, hra a výsledek. Scéna: tržní stánek s Mudrlantem jako obchodníkem (vahy-stanek-ui.js),
// na pultu váha složená z dílů (stojan, vahadlo, dvě misky, icons/vahy/*.webp, docs/obrazky/81-vahy.md), aby se vahadlo mohlo
// naklánět a misky houpat. Na levé misce stojí královské závaží s názvem cíle, karty jsou závaží různých vzhledů se štítkem (název)
// na dvou policích pod váhou. Hráč je přetahuje prstem na pravou misku a zpátky (klepnutí a klávesnice fungují taky): závaží
// přeletí obloukem, miska pod ním pruží. Vahadlo je mezi zváženími zajištěné (vodorovně), zvážení ho uvolní: tlumený kmit k náklonu
// podle rozdílu (vahy.js tilt), při skoro stejné váze jen zachvění, misky se při pohybu zhoupnou. Mudrlant v bublině řekne, která
// miska je těžší. Hotovo: vahadlo se naposledy nakloní, štítky se otočí a ukážou čísla, nejlepší kombinace dostane hvězdičku,
// trefa zlatý déšť. Rozměry scény počítá sceneGeometry z místa, které na obrazovce zbyde (telefon 360×640 i větší); polohy se
// nastavují přes style.setProperty (přísné CSP: žádné inline styly v HTML). Při „omezit pohyb“ vše hned, bez letu a kmitání.
// Čistá logika (geometrie, pohyb vahadla, věty Mudrlanta, vzhledy závaží) a HTML nahoře (testy v Node: tests/vahy-ui.test.js),
// ovladač s přetahováním dole. Vzhled: src/input.css (oddíl Váhy).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(isNode ? require('./vahy.js') : root.MudrlantVahy, isNode ? require('./vahy-stanek-ui.js') : root.VahyStanekUi);
    if (isNode) module.exports = api;
    else root.MudrlantVahyUi = api;
})(typeof self !== 'undefined' ? self : this, (V, Stanek) => {
    'use strict';
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const ICONS = 'icons/vahy/';
    const ZAVAZI = 'icons/topics/vahy-zavazi.webp';

    // --- Vzhledy závaží (icons/vahy/zavazi-<vzhled>.webp, štítek na místě podle třídy vahy-w-<vzhled> v CSS) ---
    // Karty kola dostanou různé vzhledy v pořadí podle semínka (stejné zadání = stejná závaží), cíl vždy královské
    const LOOKS = ['mosazne', 'litinove', 'sudove', 'kamenne', 'patinove', 'stribrne', 'bronzove', 'cervene', 'pohary', 'zelezne', 'pytel'];
    const TARGET_LOOK = 'kralovske';
    const hashOf = (text) => { let h = 2166136261; for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
    const looksFor = (seed, count) => {
        const list = [...LOOKS];
        let h = hashOf(seed) || 1;
        for (let i = list.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1); [list[i], list[j]] = [list[j], list[i]]; }
        return Array.from({ length: count }, (_, index) => list[index % list.length]);
    };
    // Velikost písma štítku podle délky názvu (dlouhé názvy se zmenší, ať se vejdou na dva řádky)
    const plaqueSize = (name) => { const n = String(name || '').length; return n > 18 ? 'vahy-xs' : n > 11 ? 'vahy-sm' : ''; };

    // --- Geometrie scény ---
    // Obrázek stánku 960×644: pult (kam stojan dosedne) ve výšce 66,5 %, Mudrlantův obličej asi na 72 % šířky a 40 % výšky.
    // Pozadí se zvětší tak, aby pult byl FOOT px nad spodním okrajem scény, a vystředí se; nejvýš MAX_ZOOM, ať Mudrlant zůstane ve scéně.
    const BG = { w: 960, h: 644, counter: 0.665 };
    const FOOT = 14;
    const MAX_ZOOM = 1.68;
    // Díly váhy (px obrázků): stojan 160×391 s čepem v 5 % výšky, vahadlo 600×63 s očky na koncích (±46,5 % šířky od středu),
    // miska 300×403 visí za očko nahoře uprostřed (2,5 % výšky), náklad stojí v 88,5 % výšky: uvnitř misky za předním okrajem
    // (miska-okraj.webp = přední okraj misky, kreslí se přes spodek závaží, takže závaží leží v misce)
    const STAND = { w: 160, h: 391, pivot: 0.05 };
    const BEAM = { w: 600, h: 63, arm: 0.465 };
    const PAN = { w: 300, h: 403, hook: 0.025, load: 0.115 };
    const maxSceneHeight = (width) => Math.round(FOOT + BG.counter * (BG.h / BG.w) * Math.max(200, Number(width) || 0) * MAX_ZOOM);
    const sceneGeometry = (width, height) => {
        const W = Math.max(200, Number(width) || 0);
        const H = Math.max(120, Math.min(Number(height) || 0, maxSceneHeight(W)));
        const foot = H - FOOT;
        const zoom = Math.min(MAX_ZOOM, Math.max(1, foot / (BG.counter * (BG.h / BG.w) * W)));
        const bgW = W * zoom;
        const bgH = bgW * BG.h / BG.w;
        const bg = { w: bgW, h: bgH, left: -(bgW - W) / 2, top: foot - BG.counter * bgH };
        const standH = 0.66 * H;
        const stand = { h: standH, w: standH * STAND.w / STAND.h };
        const beamW = Math.min(0.6 * W, 1.5 * standH);
        const beam = { w: beamW, h: beamW * BEAM.h / BEAM.w };
        const arm = BEAM.arm * beamW;
        const panW = 0.36 * beamW;
        const pan = { w: panW, h: panW * PAN.h / PAN.w };
        const cx = 0.03 * W + panW / 2 + arm;
        const pivot = { x: cx, y: foot - standH + STAND.pivot * standH };
        stand.left = cx - stand.w / 2;
        stand.top = foot - standH;
        beam.left = cx - beamW / 2;
        beam.top = pivot.y - beam.h / 2;
        const face = { x: bg.left + 0.72 * bgW, y: bg.top + 0.4 * bgH };
        return { W, H, foot, zoom, bg, stand, beam, arm, pan, pivot, face, loadBottom: PAN.load * pan.h };
    };
    // Kde visí misky při náklonu angle (stupně, kladný = pravá dolů): levá [0] a pravá [1] (bod závěsu a levý horní roh misky)
    const panPlaces = (geo, angle) => {
        const t = (Number(angle) || 0) * Math.PI / 180;
        return [-1, 1].map(side => {
            const x = geo.pivot.x + side * geo.arm * Math.cos(t);
            const y = geo.pivot.y + side * geo.arm * Math.sin(t);
            return { x, y, left: x - geo.pan.w / 2, top: y - PAN.hook * geo.pan.h };
        });
    };

    // --- Pohyb vahadla ---
    // motion = { from, to, tremble }: tlumený kmit z from do to (t v sekundách); zachvění = rychlé slábnoucí chvění kolem to.
    // Za SETTLE sekund je vahadlo v klidu (angleAt vrátí přesně to).
    const SETTLE = 2.4;
    const OMEGA = 7;
    const DAMP = 0.3;
    const angleAt = (motion, t) => {
        const { from = 0, to = 0, tremble = false } = motion || {};
        if (!(t > 0)) return from;
        if (t >= SETTLE) return to;
        if (tremble) return to + (from - to) * Math.exp(-6 * t) + 2.2 * Math.exp(-2.4 * t) * Math.sin(2 * Math.PI * 4.5 * t);
        const wd = OMEGA * Math.sqrt(1 - DAMP * DAMP);
        return to + (from - to) * Math.exp(-DAMP * OMEGA * t) * (Math.cos(wd * t) + (DAMP / Math.sqrt(1 - DAMP * DAMP)) * Math.sin(wd * t));
    };
    // Napětí před výsledkem vážení: vahadlo se z náklonu from srovná a dvakrát se zakolébá na obě strany, stejně při každém vážení
    const TEASE = 0.9;
    const teaseAt = (from, t) => {
        const u = Math.max(0, Math.min(1, t / TEASE));
        return (Number(from) || 0) * (1 - u) ** 3 + 5.5 * Math.sin(u * 4 * Math.PI) * Math.sin(u * Math.PI);
    };
    // Zhoupnutí misky (stupně) podle rychlosti vahadla (stupně za sekundu): miska zůstává pozadu, nejvýš ±SWING_MAX
    const SWING_MAX = 9;
    const swingOf = (velocity) => Math.max(-SWING_MAX, Math.min(SWING_MAX, -0.045 * (Number(velocity) || 0)));

    // --- Mudrlant v bublině ---
    const tiltSpeech = (tilt, empty = false) => {
        if (!tilt) return '';
        if (empty) return 'Prázdná miska nic neváží.';
        if (tilt.tremble) return 'Skoro stejně!';
        const size = Math.abs(tilt.angle);
        const side = tilt.angle > 0 ? 'Pravá' : 'Levá';
        if (size >= 13) return `${side} miska je mnohem těžší.`;
        if (size >= 6) return `${side} miska je těžší.`;
        return `${side} miska je o kousek těžší.`;
    };
    const GRADE_SPEECH = { trefa: 'Přesně na gram!', skoro: 'Skoro přesně!', blizko: 'To bylo blízko!', odhad: 'Slušný odhad.', priste: 'Příště to vyjde.' };
    const START_SPEECH = 'Přetáhni závaží na pravou misku.';
    // Okno Jak se hraje (docs/sovicka/151): samo se ukáže jen hráči, který Váhy ještě nikdy nedohrál, pak ho otevře otazník v hlavičce.
    // Čas hry při otevřeném okně stojí. Že ho hráč viděl, se pamatuje jen v zařízení
    const RULES_KEY = 'mudrlant.vahy.pravidla';
    const RULES_TITLE = 'Jak se hraje';
    const RULES = [
        ['target', 'Na pravou misku dej závaží, která dají dohromady stejné číslo jako levá miska. Čísla nevidíš, odhaduješ je.'],
        ['scale', `Zvážit prozradí, která miska je těžší. Máš jen ${V.WEIGHINGS} vážení.`],
        ['check', 'Hotovo hru ukončí a ukáže všechna čísla. Čím blíž jsi levé misce, tím lepší výsledek.']
    ];
    const rulesHtml = (ui) => `<div data-vahy-pravidla class="flex flex-col gap-3 short:gap-2">
            <ul class="flex flex-col gap-2.5 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200/70 dark:bg-slate-800 dark:ring-slate-700/70">
                ${RULES.map(([icon, text]) => `<li class="flex items-start gap-2.5 text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200"><i data-lucide="${icon}" class="mt-px h-[1.125rem] w-[1.125rem] shrink-0 ${ui.style.text}"></i><span class="min-w-0">${esc(text)}</span></li>`).join('')}
            </ul>
            <button type="button" data-close data-autofocus class="btn-3d flex min-h-[3rem] w-full items-center justify-center gap-2 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}"><i data-lucide="check" class="h-5 w-5"></i> Rozumím</button>
        </div>`;

    // --- HTML ---
    const weightImg = (look, cls = '') => `<img src="${ICONS}zavazi-${look}.webp" alt="" class="${cls}" draggable="false">`;
    // Štítek: název, po potvrzení i číslo (otočí se, vahy-flip se zpožděním)
    const plaqueHtml = (name, value = '', delay = -1) => `<span class="vahy-plaque ${plaqueSize(name)}${value ? ` vahy-flip vahy-d${Math.max(0, Math.min(11, delay))}` : ''}"><b>${esc(name)}</b>${value ? `<small>${esc(value)}</small>` : ''}</span>`;
    // Závaží na pravé misce (bez štítku, menší); arriving = právě letí (zatím neviditelné)
    const panWeightsHtml = (round, looks, arriving = -1) => {
        const list = round.done && round.result ? round.result.picks : round.pan;
        if (!list.length) return '';
        // Od sedmi závaží menší, ať se kupka vejde pod vahadlo (tři řady místo čtyř)
        return `<span class="vahy-onpan${list.length >= 7 ? ' vahy-many' : ''}">${list.slice(0, 10).map(index => `<span data-vahy-pw="${index}" class="vahy-pw${index === arriving ? ' vahy-arriving' : ''}">${weightImg(looks[index])}</span>`).join('')}</span>`;
    };
    const LIP = `<img class="vahy-lip" src="${ICONS}miska-okraj.webp" alt="" draggable="false">`;
    const sceneHtml = (round, looks, { speech = '', arriving = -1 } = {}) => {
        const done = Boolean(round.done && round.result);
        const sum = done ? `<span class="vahy-sum vahy-flip vahy-d1">${esc(round.result.picks.length ? round.result.label : 'Prázdná miska')}</span>` : '';
        return `
            <div data-vahy-scene class="vahy-scene" aria-hidden="true">
                ${Stanek.stallHtml(done ? Stanek.afterResult(round.result.grade) : 'klid')}
                <img class="vahy-part" data-vahy-stand src="${ICONS}stojan.webp" alt="" draggable="false">
                <div class="vahy-pan" data-vahy-pan="0"><span class="vahy-pan-in"><img class="vahy-bowl" src="${ICONS}miska.webp" alt="" draggable="false"><span class="vahy-load" data-vahy-load="0"><span class="vahy-target vahy-w-${TARGET_LOOK}">${weightImg(TARGET_LOOK)}${plaqueHtml(round.target.name, done ? round.target.label : '', 0)}</span></span>${LIP}</span></div>
                <div class="vahy-pan" data-vahy-pan="1"><span class="vahy-pan-in"><img class="vahy-bowl" src="${ICONS}miska.webp" alt="" draggable="false"><span class="vahy-load" data-vahy-load="1">${panWeightsHtml(round, looks, arriving)}${sum}</span>${LIP}</span></div>
                <img class="vahy-part vahy-beam" data-vahy-beam src="${ICONS}rameno.webp" alt="" draggable="false">
                <p class="vahy-bubble${speech ? '' : ' vahy-hidden'}" data-vahy-bubble>${esc(speech)}</p>
                <div class="vahy-sparks" data-vahy-sparks></div>
            </div>`;
    };
    // Tři závaží = zkušební zvážení: nepoužité ikona závaží, použité ukazuje výsledek (šipka ke klesající misce, rovnítko = skoro stejně);
    // klepnutím na použité se jeho závaží vrátí na misku a váha ukáže jeho náklon znovu (zdarma)
    const weightsHtml = (round) => `<div data-vahy-weights class="flex shrink-0 items-center gap-1" role="group" aria-label="Zkušební zvážení: zbývá ${V.weighingsLeft(round)} ze ${V.WEIGHINGS}">
        ${Array.from({ length: V.WEIGHINGS }, (_, index) => {
            const entry = round.weighings[index];
            if (!entry) return `<img src="${ZAVAZI}" alt="" class="vahy-token h-7 w-7" draggable="false">`;
            const glyph = entry.tremble ? '≈' : entry.angle > 0 ? '↘' : '↙';
            const what = entry.tremble ? 'skoro stejně' : entry.angle > 0 ? 'pravá miska těžší' : 'levá miska těžší';
            const tone = entry.tremble ? 'bg-emerald-100 text-emerald-800 ring-emerald-300 dark:bg-emerald-900/60 dark:text-emerald-200 dark:ring-emerald-700'
                : 'bg-gold-100 text-gold-800 ring-gold-300 dark:bg-gold-900/60 dark:text-gold-200 dark:ring-gold-700';
            return `<button type="button" data-action="vahy-recall" data-index="${index}" aria-label="${esc(`${index + 1}. zvážení: ${what}, závaží ${entry.pan.length}. Vrátit je na misku`)}" class="vahy-token flex h-8 w-8 items-center justify-center rounded-full ring-1 text-[17px] font-black leading-none ${tone}"><span aria-hidden="true">${glyph}</span></button>`;
        }).join('')}
    </div>`;
    // Otázka ve hře je nahoře a velká, to, co leží na levé misce, je v ní zvýrazněné (hráč 30. 12. 2026: „trvá dlouho, než si všimnu, co vlastně vážím“)
    const questionHtml = (round) => {
        const name = round.target.name;
        const at = round.question.lastIndexOf(name);
        if (at < 0) return esc(round.question);
        return `${esc(round.question.slice(0, at))}<span data-vahy-co class="text-brand-700 dark:text-gold-300">${esc(name)}</span>${esc(round.question.slice(at + name.length))}`;
    };
    const HELP = '<button type="button" data-action="vahy-pravidla" aria-label="Jak se hraje" title="Jak se hraje" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 ring-1 ring-slate-300 dark:text-slate-300 dark:ring-slate-600"><i data-lucide="circle-help" class="h-5 w-5"></i></button>';
    const taskHtml = (round) => {
        const note = round.archive ? `archiv ${Number(round.day.slice(8, 10))}. ${Number(round.day.slice(5, 7))}.` : round.mode === 'practice' ? V.LEVELS[round.level].title : '';
        return `
        <div class="flex items-center gap-2">
            <p class="min-w-0 flex-1 wrap-anywhere text-[12.5px] font-bold leading-tight text-slate-500 dark:text-slate-400">${esc(round.title)}${note ? ` · <span${round.archive ? ' data-archiv-day' : ' data-vahy-uroven'} class="whitespace-nowrap">${esc(note)}</span>` : ''}</p>
            ${weightsHtml(round)}
            ${HELP}
        </div>
        <h2 data-vahy-question class="wrap-anywhere text-balance text-center text-[19px] font-black leading-tight tracking-tight text-slate-800 short:text-[17px] dark:text-slate-50">${questionHtml(round)}</h2>`;
    };
    const headHtml = (round) => `
        <div class="flex items-center gap-2">
            <div class="min-w-0 flex-1">
                <h2 class="text-lg font-black leading-tight tracking-tight text-slate-800 dark:text-slate-50">${round.mode === 'daily' ? 'Váhy dne' : 'Váhy'}${round.archive ? ` <span data-archiv-day class="text-[12px] font-bold text-sky-700 dark:text-sky-300">archiv ${Number(round.day.slice(8, 10))}. ${Number(round.day.slice(5, 7))}.</span>` : ''}${round.mode === 'practice' ? ` <span class="text-[12px] font-bold text-slate-500 dark:text-slate-400">${esc(V.LEVELS[round.level].title)}</span>` : ''}</h2>
                <p class="wrap-anywhere text-[12.5px] font-semibold leading-tight text-slate-500 dark:text-slate-400">${esc(round.title)}</p>
            </div>
        </div>`;
    // Police se závažími: dvě řady (6 → 3 + 3, 10 → 5 + 5), každá stojí na prkně. Závaží na misce zůstane na polici jako stín.
    const rowsOf = (count) => { const first = Math.ceil(count / 2); return [Array.from({ length: first }, (_, i) => i), Array.from({ length: count - first }, (_, i) => first + i)]; };
    const shelfWeightHtml = (round, looks, index, { deal = false, returning = -1 } = {}) => {
        const card = round.cards[index];
        const on = round.pan.includes(index);
        const label = `${card.name}${card.detail ? `, ${card.detail}` : ''}: ${on ? 'na misce, klepnutím sundat' : 'klepnutím nebo přetažením položit na misku'}`;
        return `<button type="button" data-vahy-weight="${index}" aria-pressed="${on}" aria-label="${esc(label)}" class="vahy-weight vahy-w-${looks[index]}${on ? ' vahy-away' : ''}${index === returning ? ' vahy-arriving' : ''}${deal ? ` vahy-deal vahy-d${index}` : ''}">
            <span class="vahy-wbox">${weightImg(looks[index])}${plaqueHtml(card.name)}</span>
        </button>`;
    };
    const shelfHtml = (round, looks, options = {}) => `<div data-vahy-shelf class="vahy-shelf" role="group" aria-label="Závaží na polici">
        ${rowsOf(round.cards.length).map(row => `<div class="vahy-row">${row.map(index => shelfWeightHtml(round, looks, index, options)).join('')}</div>`).join('')}
    </div>`;
    const actionsHtml = (round, ui) => {
        const left = V.weighingsLeft(round);
        const can = left > 0 && !V.sameAsLastWeighing(round);
        return `<div data-vahy-actions class="flex gap-2">
            <button type="button" data-action="vahy-weigh" ${can ? '' : 'disabled'} aria-label="${esc(left ? `Zvážit, zbývá ${left}` : 'Zvážení došla')}" class="btn-3d-light flex min-h-[3rem] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white px-3 text-base font-black text-brand-700 disabled:opacity-50 dark:bg-slate-800 dark:text-cream">
                <img src="${ZAVAZI}" alt="" class="h-6 w-6" draggable="false"> ${left ? `Zvážit · ${left}` : 'Zvážení došla'}
            </button>
            <button type="button" data-action="vahy-confirm" class="btn-3d flex min-h-[3rem] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 text-base font-black text-white ${ui.style.button}">
                <i data-lucide="check" class="h-5 w-5"></i> Hotovo
            </button>
        </div>`;
    };
    const hintText = (round) => {
        if (V.sameAsLastWeighing(round) && V.weighingsLeft(round) > 0 && round.weighings.length) return 'Tohle už je zvážené. Vyměň závaží, nebo klepni na Hotovo.';
        if (round.weighings.length && !V.weighingsLeft(round)) return 'Zvážení došla. Dolaď misku a klepni na Hotovo.';
        return 'Dej na pravou misku závaží, která váhu vyrovnají.';
    };
    const playHtml = (round, looks, ui) => `
        <div data-vahy="play" class="fade-in flex h-full min-h-full w-full flex-col gap-2 bg-slate-50 p-3 short:gap-1.5 short:py-2 dark:bg-slate-900">
            ${taskHtml(round)}
            <div data-vahy-stage class="relative flex min-h-[150px] flex-1 flex-col">${sceneHtml(round, looks, { speech: ui.speech })}</div>
            <p data-vahy-hint class="min-h-[2.1rem] text-center text-[12.5px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(ui.hint || hintText(round))}</p>
            ${shelfHtml(round, looks, { deal: ui.deal })}
            <p data-vahy-live class="sr-only" aria-live="polite">${esc(ui.live || '')}</p>
            ${actionsHtml(round, ui)}
        </div>`;

    // Výsledek: hodnocení a police s čísly (zlatá záře = závaží na misce, hvězdička = nejlepší kombinace), pořadí dne
    const resultWeightHtml = (round, looks, index, delay) => {
        const card = round.cards[index];
        const mine = round.result.picks.includes(index);
        const best = round.best.picks.includes(index);
        const label = `${card.name}: ${card.label}${mine ? ', na tvé misce' : ''}${best ? ', v nejlepší kombinaci' : ''}`;
        return `<li aria-label="${esc(label)}" class="vahy-weight vahy-w-${looks[index]}${mine ? ' vahy-mine' : ''}">
            <span class="vahy-wbox">${weightImg(looks[index])}${plaqueHtml(card.name, card.short, delay)}${best ? '<span class="vahy-star" aria-hidden="true"><i data-lucide="star" class="h-3 w-3"></i></span>' : ''}</span>
        </li>`;
    };
    const verdictHtml = (round, ui) => {
        const r = round.result;
        const good = r.trefa || r.grade === 'skoro';
        const art = r.trefa ? 'sova-vitez' : r.grade === 'priste' ? 'sova-premysleni' : 'sova-radost';
        const sameBest = r.picks.length && r.picks.join() === round.best.picks.join();
        const bestText = sameBest ? 'Lépe to s těmito závažími nešlo.' : `Nejlépe šlo ${V.percentText(round.best.dev)} (hvězdičky).`;
        const streak = round.mode === 'daily' && !round.archive && ui.streak > 1 ? ` · série ${ui.streak} dní` : '';
        return `<div data-verdict tabindex="-1" class="sort-pop flex items-center gap-2.5 rounded-2xl border px-3 py-1.5 outline-none ${good ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/30' : 'border-gold-200 bg-gold-50 dark:border-gold-800 dark:bg-gold-900/30'}">
            ${ui.uiArt(art, 'h-11 w-11 -my-1')}
            <div class="min-w-0 flex-1">
                <p class="font-black leading-tight ${good ? 'text-emerald-800 dark:text-emerald-200' : 'text-gold-900 dark:text-gold-100'}">${esc(r.gradeTitle)} <span class="text-[13px]">· odchylka ${esc(V.percentText(r.dev))}${esc(streak)}</span></p>
                <p class="text-[12px] font-semibold leading-snug text-slate-600 dark:text-slate-300">${esc(bestText)} Zvážení: ${r.weighings}.</p>
                ${ui.xpHtml || ''}
            </div>
        </div>`;
    };
    const doneHtml = (round, looks, ui) => {
        let delay = 2;
        const order = rowsOf(round.cards.length);
        return `
        <div data-vahy="done" class="fade-in flex h-full min-h-full w-full flex-col gap-2 bg-slate-50 p-3 short:gap-1.5 short:py-2 dark:bg-slate-900">
            ${headHtml(round)}
            <div data-vahy-stage class="relative flex min-h-[130px] flex-1 flex-col">${sceneHtml(round, looks, { speech: ui.speech })}</div>
            ${verdictHtml(round, ui)}
            <ul data-vahy-shelf class="vahy-shelf vahy-shelf-done" aria-label="Závaží s čísly">${order.map(row => `<li class="vahy-row"><ul class="contents">${row.map(index => resultWeightHtml(round, looks, index, delay++)).join('')}</ul></li>`).join('')}</ul>
            ${round.mode === 'daily' && ui.rankHtml ? ui.rankHtml : ''}
            <div class="flex gap-2">
                ${round.archive ? `<button type="button" data-action="archiv-back" data-archiv-day="${esc(round.day)}" class="btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-4 text-base font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="calendar-range" class="h-5 w-5"></i> Archiv</button>`
                    : '<button type="button" data-action="vahy-intro" class="btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-4 text-base font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="scale" class="h-5 w-5"></i> Výběr</button>'}
                <button type="button" data-action="vahy-start" class="btn-3d flex min-h-[3rem] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}"><i data-lucide="shuffle" class="h-5 w-5"></i> ${round.mode === 'daily' ? 'Hrát volně' : 'Další kolo'}</button>
            </div>
        </div>`;
    };

    // Úvod: Váhy dne a volná hra (téma, vlastnost, obtížnost)
    const introHtml = (state, ui) => {
        const day = ui.day;
        const done = V.dailyDone(state, day);
        const prop = V.PROP_BY_ID.get(V.dailySpecId(day));
        const playing = state.play && state.play.mode === 'daily' && state.play.day === day && !done;
        const practice = state.play && state.play.mode === 'practice' ? state.play : null;
        const streak = V.dailyStreak(state, day);
        const settings = state.last;
        const options = (list, selected) => list.map(([value, label]) => `<option value="${esc(value)}"${value === (selected || '') ? ' selected' : ''}>${esc(label)}</option>`).join('');
        const topicList = [['mix', 'Všechna témata'], ...ui.topics.map(topic => [topic.id, topic.title])];
        const specList = [['', 'Náhodná vlastnost'], ...(settings.topic === 'mix' ? [] : V.propsFor(settings.topic).map(one => [one.id, one.title]))];
        const left = V.xpLeftToday(state, day);
        const select = 'min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[15px] font-bold text-slate-800 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-400/30 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100';
        const grade = done ? (V.GRADES.find(one => one.id === done.grade) || V.GRADES[V.GRADES.length - 1]) : null;
        return `
        <div data-vahy="intro" class="fade-in flex min-h-full w-full flex-col gap-2.5 bg-slate-50 p-3 short:gap-2 dark:bg-slate-900">
            <div class="flex items-center gap-3">
                ${ui.uiArt(V.ART, 'h-12 w-12 -my-1')}
                <div class="min-w-0">
                    <h1 class="text-2xl font-black leading-tight tracking-tight text-slate-800 dark:text-slate-50">Váhy</h1>
                    <p class="text-[13px] font-semibold leading-snug text-slate-600 dark:text-slate-300">Vyrovnej váhu závažími. Čísla uvidíš až na konci.</p>
                </div>
            </div>
            <section class="${ui.card} shrink-0 overflow-hidden p-3" aria-labelledby="vahy-daily-title">
                <img src="${ICONS}trh.webp" alt="" class="vahy-hero" draggable="false">
                <div class="flex items-center gap-3">
                    <div class="min-w-0 flex-1">
                        <h2 id="vahy-daily-title" class="${ui.cardTitle}"><i data-lucide="calendar-days" class="h-4 w-4 ${ui.style.text}"></i> Váhy dne${streak > 1 ? ` <span class="rounded-md bg-gold-100 px-1.5 py-0.5 text-[10px] text-gold-800 dark:bg-gold-900/50 dark:text-gold-200">série ${streak}</span>` : ''}</h2>
                        <p class="mt-0.5 wrap-anywhere text-[15px] font-bold leading-tight text-slate-800 dark:text-slate-100">${esc(prop ? prop.title : '')}</p>
                        <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">${done ? `${esc(grade.title)} · odchylka ${esc(V.percentText(done.dev))}` : `${V.dailyLevel(day).cards} závaží · stejné pro všechny`}</p>
                        ${ui.archive ? '<button type="button" data-action="archiv-open" data-archiv-game="vahy" class="-mb-1.5 -ml-1 mt-0.5 flex min-h-[2rem] items-center gap-1 rounded-lg px-1 text-[13px] font-bold text-slate-600 underline-offset-2 hover:underline dark:text-slate-300"><i data-lucide="calendar-range" class="h-4 w-4"></i> Minulé dny</button>' : ''}
                    </div>
                    <button type="button" data-action="vahy-daily" class="${done ? 'btn-3d-light bg-white text-slate-700 dark:bg-slate-700 dark:text-slate-100' : `btn-3d text-white ${ui.style.button}`} flex min-h-[2.75rem] shrink-0 items-center gap-1.5 rounded-2xl px-4 text-sm font-black">
                        <i data-lucide="${done ? 'check' : 'play'}" class="h-4 w-4"></i> ${done ? 'Ukázat' : playing ? 'Pokračovat' : 'Hrát'}
                    </button>
                </div>
            </section>
            <section class="${ui.card} flex shrink-0 flex-col gap-2 p-3 short:gap-1.5 short:py-2.5" aria-labelledby="vahy-free-title">
                <h2 id="vahy-free-title" class="${ui.cardTitle}"><i data-lucide="shuffle" class="h-4 w-4 ${ui.style.text}"></i> Volná hra</h2>
                <label class="flex items-center gap-2"><span class="w-[4.5rem] shrink-0 text-xs font-bold leading-tight text-slate-600 dark:text-slate-300">Téma</span>
                    <select id="vahy-topic" class="${select}">${options(topicList, settings.topic)}</select></label>
                <label class="flex items-center gap-2"><span class="w-[4.5rem] shrink-0 text-xs font-bold leading-tight text-slate-600 dark:text-slate-300">Podle čeho</span>
                    <select id="vahy-spec" class="${select}" ${settings.topic === 'mix' ? 'disabled' : ''}>${options(specList, settings.topic === 'mix' ? '' : settings.spec)}</select></label>
                <div role="group" aria-label="Obtížnost" class="grid grid-cols-3 gap-1.5">
                    ${V.LEVEL_IDS.map(id => `<button type="button" data-action="vahy-level" data-level="${id}" aria-pressed="${settings.level === id}" title="${esc(V.LEVELS[id].note)}" class="flex min-h-[2.75rem] flex-col items-center justify-center rounded-xl border-2 px-1 py-1 text-center ${settings.level === id ? ui.style.on : 'border-slate-200 bg-white text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200'}"><span class="text-sm font-black leading-tight">${V.LEVELS[id].title}</span><span class="text-[11px] font-semibold leading-tight opacity-80">${V.LEVELS[id].cards} závaží</span></button>`).join('')}
                </div>
                <div class="flex gap-2">
                    ${practice ? '<button type="button" data-action="vahy-resume" class="btn-3d-light flex min-h-[3rem] shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-white px-3 text-base font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-100"><i data-lucide="undo-2" class="h-5 w-5"></i> Rozehraná</button>' : ''}
                    <button type="button" data-action="vahy-start" class="btn-3d flex min-h-[3rem] min-w-0 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-base font-black text-white ${ui.style.button}"><i data-lucide="play" class="h-5 w-5"></i> Hrát</button>
                </div>
            </section>
            <p class="text-center text-[11px] font-semibold leading-snug text-slate-500 dark:text-slate-400">${left > 0 ? `Váhy dne ${V.DAILY_XP} XP, za trefu +${V.DAILY_BONUS_XP} XP · volná hra dnes ještě až ${left} XP` : `Dnešní strop ${V.DAILY_XP_CAP} XP za volnou hru je vyčerpaný, Váhy dne XP dají.`}</p>
        </div>`;
    };
    const loadingHtml = (ui) => `
        <div data-vahy="loading" class="flex min-h-full w-full flex-col items-center justify-center gap-3 bg-slate-50 p-6 dark:bg-slate-900">
            ${ui.uiArt(V.ART, 'bob h-20 w-20')}
            <p class="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Chystám váhu</p>
        </div>`;
    const errorHtml = (ui) => `
        <div data-vahy="error" class="fade-in flex min-h-full flex-col items-center justify-center gap-2 bg-slate-50 p-8 text-center dark:bg-slate-900">
            ${ui.uiArt('sova-bez-signalu', 'mb-1 h-28 w-28')}
            <h2 class="text-xl font-bold text-slate-700 dark:text-slate-200">Váhu se nepodařilo připravit</h2>
            <p class="mb-3 text-slate-500 dark:text-slate-400">Zkontroluj připojení k internetu a zkus to znovu.</p>
            <button type="button" data-action="vahy-intro" class="btn-3d rounded-2xl px-6 py-3 font-bold text-white ${ui.style.button}">Zpět na výběr</button>
        </div>`;

    // --- Ovladač (prohlížeč) ---
    // deps: appContent, setScreen, getScreen, renderHome, renderIcons, updateControlsUI, closePlaceInfo, uiArt, topics, loadTopic,
    // readJson, writeJson, getDayKey, xpLine, isLoading, awardXp(xp) → xp, style, card, cardTitle, sound, rank (minigame-rank.js), reducedMotion
    const DRAG_START = 7; // px, od kdy je pohyb prstu přetažení (ne klepnutí)
    const FLY_MS = 430;
    const createController = (deps) => {
        let view = null; // 'intro' | 'loading' | 'play' | 'done' | 'error'
        let round = null;
        let looks = [];
        let live = '';
        let speech = '';
        let hint = '';
        let hintTimer = 0;
        let xpHtml = '';
        let token = 0;
        let fromHome = false; // Váhy dne otevřené ze záložky Dnes: Zpět vede zpátky tam
        let busy = false; // Hotovo: vahadlo se naposledy naklání, pak výsledek
        let weighToken = 0; // zvážení, jehož větu Mudrlant ještě řekne (změna misky během kmitání ji zruší)
        let flying = 0; // kolik závaží právě letí
        let deal = false; // první vykreslení kola: závaží dopadnou na police
        let startedAt = 0;
        let rulesOpen = false; // otevřené okno Jak se hraje
        let rulesWatch = null;
        let drag = null;
        let draggedAt = -1000;
        const motion = { angle: 0, from: 0, to: 0, tremble: false, start: 0, raf: 0, prev: 0, swing: 0 };
        let geo = null;
        let resizeOff = null;
        const calm = () => Boolean(deps.reducedMotion ? deps.reducedMotion() : (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches));
        const load = () => V.parse(deps.readJson(V.KEY));
        const save = (state) => deps.writeJson(V.KEY, state);
        const today = () => deps.getDayKey();
        const topics = () => deps.topics().filter(topic => V.TOPIC_IDS.includes(topic.id));
        // Archiv (deps.archive, dnes-archiv.js): Váhy minulého dne, pořadí toho dne jen ke čtení
        const rankHtml = () => (deps.rank && round && round.mode === 'daily' && view === 'done' ? deps.rank.strip('vahy', round.day, { archive: Boolean(round.archive) }) : '');
        const ui = () => ({ uiArt: deps.uiArt, style: deps.style, card: deps.card, cardTitle: deps.cardTitle, live, speech, hint, deal, xpHtml, day: today(), topics: topics(), streak: V.dailyStreak(load(), today()), rankHtml: rankHtml(), archive: Boolean(deps.archive && deps.archive.has('vahy')) });
        const root = () => deps.appContent.firstElementChild;
        const q = (sel) => deps.appContent.querySelector(sel);
        const sound = (name) => { if (deps.sound) deps.sound.play(name); };

        // Čas hry: běží jen na obrazovce hry a při viditelné stránce; při odchodu se přičte do kola a uloží
        // Kolo z archivu se neukládá (dnešní rozehrané Váhy zůstanou)
        const keep = () => { if (round && !round.done && !round.archive) save(V.savePlay(load(), round)); };
        const pauseClock = () => { if (startedAt && round && !round.done) { round = V.setTime(round, round.ms + (Date.now() - startedAt)); startedAt = 0; keep(); } startedAt = 0; };
        const runClock = () => { if (!startedAt && !rulesOpen && round && !round.done && view === 'play') startedAt = Date.now(); };
        if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) pauseClock(); else runClock(); });

        // --- Scéna: rozměry a pohyb vahadla ---
        const setBox = (el, box) => {
            if (!el) return;
            for (const [prop, value] of [['left', box.left], ['top', box.top], ['width', box.w], ['height', box.h]]) el.style.setProperty(prop, `${value}px`);
        };
        const drawBeam = () => {
            if (!geo) return;
            const beam = q('[data-vahy-beam]');
            if (beam) beam.style.setProperty('transform', `rotate(${motion.angle}deg)`);
            panPlaces(geo, motion.angle).forEach((place, index) => {
                const pan = q(`[data-vahy-pan="${index}"]`);
                if (!pan) return;
                pan.style.setProperty('left', `${place.left}px`);
                pan.style.setProperty('top', `${place.top}px`);
                pan.style.setProperty('transform', `rotate(${motion.swing}deg)`);
            });
        };
        // Vysoký displej: místo, které by scéna nevyužila (je vyšší než největší scéna), dostanou závaží na polici
        const fitShelf = (stage) => {
            const shelf = q('[data-vahy-shelf]');
            const box = shelf && shelf.querySelector('.vahy-wbox');
            const wrap = root();
            if (!box || !wrap) return;
            wrap.style.removeProperty('--fit-wh');
            const spare = stage.clientHeight - maxSceneHeight(stage.clientWidth);
            if (spare <= 12) return;
            const rows = shelf.querySelectorAll('.vahy-row').length || 1;
            const perRow = Math.max(...[...shelf.querySelectorAll('.vahy-row')].map(row => row.querySelectorAll('.vahy-weight').length), 1);
            const base = box.offsetHeight;
            const size = Math.min(base + (spare - 12) / rows, (shelf.clientWidth / perRow) * 0.98, 104);
            if (size > base + 1) wrap.style.setProperty('--fit-wh', `${Math.round(size)}px`);
        };
        // Ve výsledku má pravá miska cedulku se součtem: bublina ustoupí nad ni (nebo zmizí, když nahoře není místo), ať číslo nezakryje
        const placeBubble = () => {
            const bubble = q('[data-vahy-bubble]');
            const sum = q('.vahy-sum');
            const scene = q('[data-vahy-scene]');
            if (!geo || !bubble) return;
            const base = geo.H - geo.face.y + 0.09 * geo.bg.h;
            let bottom = base;
            if (sum && scene) {
                const frame = scene.getBoundingClientRect();
                const plate = sum.getBoundingClientRect();
                const right = frame.right - (Number.parseFloat(bubble.style.right) || 0);
                const under = frame.bottom - base;
                if (plate.right + 6 > right - bubble.offsetWidth && plate.left < right && plate.bottom + 4 > under - bubble.offsetHeight && plate.top - 10 < under) bottom = frame.bottom - plate.top + 10;
            }
            bubble.style.setProperty('bottom', `${bottom}px`);
            bubble.classList.toggle('vahy-hidden', !bubble.textContent || bottom + bubble.offsetHeight > geo.H - 2);
        };
        const layout = () => {
            const stage = q('[data-vahy-stage]');
            const scene = q('[data-vahy-scene]');
            if (!stage || !scene) { geo = null; return; }
            fitShelf(stage);
            geo = sceneGeometry(stage.clientWidth, stage.clientHeight);
            scene.style.setProperty('height', `${geo.H}px`);
            scene.style.setProperty('--pan', `${geo.pan.w}px`);
            setBox(q('[data-vahy-bg]'), geo.bg);
            stall.place(((geo.W - geo.bg.left) / geo.bg.w) * 100);
            setBox(q('[data-vahy-stand]'), geo.stand);
            setBox(q('[data-vahy-beam]'), geo.beam);
            deps.appContent.querySelectorAll('[data-vahy-pan]').forEach(pan => {
                pan.style.setProperty('width', `${geo.pan.w}px`);
                pan.style.setProperty('height', `${geo.pan.h}px`);
                const loadEl = pan.querySelector('[data-vahy-load]');
                if (loadEl) loadEl.style.setProperty('bottom', `${geo.loadBottom}px`);
            });
            const bubble = q('[data-vahy-bubble]');
            if (bubble) {
                bubble.style.setProperty('right', `${Math.max(4, geo.W - geo.face.x - 0.14 * geo.W)}px`);
                bubble.style.setProperty('bottom', `${geo.H - geo.face.y + 0.09 * geo.bg.h}px`);
                bubble.style.setProperty('max-width', `${0.34 * geo.W}px`);
            }
            drawBeam();
            placeBubble();
        };
        const stall = Stanek.createController({ q, calm });
        const stopMotion = () => { if (motion.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(motion.raf); motion.raf = 0; };
        // tease = před výsledkem se vahadlo chvíli kolébá na obě strany (Zvážit a Hotovo), pak teprve klesne
        const moveBeam = (to, { tremble = false, done = null, tease = false } = {}) => {
            stopMotion();
            motion.from = motion.angle;
            motion.to = to;
            motion.tremble = tremble;
            if (calm() || typeof requestAnimationFrame !== 'function') {
                motion.angle = to;
                motion.swing = 0;
                drawBeam();
                placeBubble();
                if (done) setTimeout(done, calm() ? 250 : 0);
                return;
            }
            motion.start = 0;
            const frame = (now) => {
                if (!motion.start) { motion.start = now; motion.prev = now; }
                const t = (now - motion.start) / 1000 - (tease ? TEASE : 0);
                const angle = t < 0 ? teaseAt(motion.from, t + TEASE) : angleAt(tease ? { ...motion, from: 0 } : motion, t);
                const dt = Math.max(0.001, (now - motion.prev) / 1000);
                motion.swing += (swingOf((angle - motion.angle) / dt) - motion.swing) * 0.25;
                motion.prev = now;
                motion.angle = angle;
                if (t >= SETTLE) motion.swing = 0;
                drawBeam();
                if (t < SETTLE) motion.raf = requestAnimationFrame(frame);
                else { motion.raf = 0; placeBubble(); if (done) done(); }
            };
            motion.raf = requestAnimationFrame(frame);
        };
        // Pružení misky, když na ni dopadne závaží (nebo z ní zmizí)
        const bump = (index = 1) => {
            const inner = q(`[data-vahy-pan="${index}"] .vahy-pan-in`);
            if (!inner || calm()) return;
            inner.classList.remove('vahy-bump');
            void inner.offsetWidth;
            inner.classList.add('vahy-bump');
        };
        const say = (text) => {
            speech = text;
            const bubble = q('[data-vahy-bubble]');
            if (!bubble) return;
            bubble.textContent = text;
            bubble.classList.toggle('vahy-hidden', !text);
            if (text) { bubble.classList.remove('vahy-pop'); void bubble.offsetWidth; bubble.classList.add('vahy-pop'); }
        };
        // Krátká rada pod váhou (popisek závaží, třeba země u řeky); po chvíli zase otázka
        const showHint = (text) => {
            hint = text;
            const el = q('[data-vahy-hint]');
            if (el) el.textContent = text || (round ? hintText(round) : '');
            if (hintTimer) clearTimeout(hintTimer);
            hintTimer = text ? setTimeout(() => { hint = ''; const again = q('[data-vahy-hint]'); if (again && round && !round.done) again.textContent = hintText(round); }, 2600) : 0;
        };
        // Zlatý déšť při trefě
        const sparks = () => {
            const box = q('[data-vahy-sparks]');
            if (!box || calm()) return;
            if (geo) { box.style.setProperty('left', `${geo.pivot.x}px`); box.style.setProperty('top', `${geo.pivot.y + 0.3 * geo.stand.h}px`); }
            box.innerHTML = Array.from({ length: 22 }, () => '<i class="vahy-spark"></i>').join('');
            box.querySelectorAll('.vahy-spark').forEach((el, index) => {
                const angle = (index / 22) * Math.PI * 2 + Math.random() * 0.3;
                const dist = 60 + Math.random() * 70;
                el.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
                el.style.setProperty('--dy', `${Math.sin(angle) * dist - 40}px`);
                el.style.setProperty('animation-delay', `${Math.round(Math.random() * 180)}ms`);
            });
        };

        const paint = (html, { focus = null, top = true } = {}) => {
            deps.setScreen('vahy');
            if (deps.closePlaceInfo) deps.closePlaceInfo();
            stopMotion();
            stopDrag(true);
            deps.appContent.innerHTML = html;
            deps.renderIcons(deps.appContent);
            if (top) deps.appContent.scrollTo(0, 0);
            deps.updateControlsUI();
            const wrap = root();
            if (!wrap) return;
            if (view === 'intro') wrap.addEventListener('change', onChange);
            if (view === 'play') {
                wrap.addEventListener('pointerdown', onDown);
                wrap.addEventListener('click', onClick);
            }
            if (view === 'play' || view === 'done') {
                layout();
                if (!resizeOff && typeof window !== 'undefined') {
                    const onResize = () => { if (view === 'play' || view === 'done') layout(); };
                    window.addEventListener('resize', onResize);
                    resizeOff = () => { window.removeEventListener('resize', onResize); resizeOff = null; };
                }
                // Pořadí dne a peříčka se do výsledku doplní až po chvíli a scéně uberou místo: přepočítá se, ať přes ni panel výsledku nepřečnívá
                if (view === 'done' && typeof ResizeObserver === 'function') {
                    const stage = wrap.querySelector('[data-vahy-stage]');
                    const size = () => `${stage.clientWidth}x${stage.clientHeight}`;
                    let last = size();
                    const watch = new ResizeObserver(() => {
                        if (!stage.isConnected) { watch.disconnect(); return; }
                        if (size() === last) return;
                        layout();
                        last = size();
                    });
                    watch.observe(stage);
                }
            }
            if (focus) { const el = wrap.querySelector(focus); if (el) el.focus({ preventScroll: true }); }
            if (view === 'done') {
                const verdict = wrap.querySelector('[data-verdict]');
                if (verdict) verdict.focus({ preventScroll: true });
                if (round && round.mode === 'daily' && deps.rank && round.result) deps.rank.sync('vahy', round.day, { value: round.result.value, variant: round.result.variant }, { archive: Boolean(round.archive) });
            }
        };
        const render = (options = {}) => {
            if (view !== 'play') pauseClock();
            if (view === 'intro') paint(introHtml(load(), ui()), options);
            else if (view === 'loading') paint(loadingHtml(ui()), options);
            else if (view === 'error') paint(errorHtml(ui()), options);
            else if (view === 'done' && round) paint(doneHtml(round, looks, ui()), options);
            else if (round) { paint(playHtml(round, looks, ui()), { top: false, ...options }); runClock(); deal = false; }
        };
        // Po změně misky: police, závaží na misce, tlačítka, zvážení a rada (scéna a vahadlo zůstanou)
        const refresh = ({ arriving = -1, returning = -1, focus = null } = {}) => {
            const shelf = q('[data-vahy-shelf]');
            if (shelf) shelf.outerHTML = shelfHtml(round, looks, { returning });
            const actionsEl = q('[data-vahy-actions]');
            if (actionsEl) actionsEl.outerHTML = actionsHtml(round, ui());
            const weights = q('[data-vahy-weights]');
            if (weights) weights.outerHTML = weightsHtml(round);
            const right = q('[data-vahy-load="1"]');
            if (right) right.innerHTML = panWeightsHtml(round, looks, arriving);
            if (!hint) { const hintEl = q('[data-vahy-hint]'); if (hintEl) hintEl.textContent = hintText(round); }
            const liveEl = q('[data-vahy-live]');
            if (liveEl) liveEl.textContent = live;
            deps.renderIcons(root());
            if (focus) { const el = q(focus); if (el) el.focus({ preventScroll: true }); }
        };

        // --- Let závaží (polička ↔ miska): klon nad obrazovkou letí obloukem z jednoho obdélníku do druhého ---
        const ghostOf = (index) => {
            const box = q(`[data-vahy-weight="${index}"] .vahy-wbox`);
            if (!box || typeof document === 'undefined') return null;
            const rect = box.getBoundingClientRect();
            const ghost = document.createElement('div');
            ghost.className = `vahy-ghost vahy-w-${looks[index]}`;
            ghost.setAttribute('aria-hidden', 'true');
            ghost.appendChild(box.cloneNode(true));
            ghost.style.setProperty('width', `${rect.width}px`);
            ghost.style.setProperty('height', `${rect.height}px`);
            document.body.appendChild(ghost);
            return { el: ghost, w: rect.width, h: rect.height };
        };
        const placeGhost = (ghost, x, y, scale = 1, rotate = 0) => {
            ghost.el.style.setProperty('transform', `translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${scale})`);
        };
        // Z obdélníku from (left, top, width, height) do to; done po dopadu
        const fly = (ghost, from, to, done) => {
            const s0 = from.height / ghost.h;
            const s1 = to.height / ghost.h;
            const x0 = from.left + from.width / 2 - ghost.w / 2;
            const y0 = from.top + from.height / 2 - ghost.h / 2;
            const x1 = to.left + to.width / 2 - ghost.w / 2;
            const y1 = to.top + to.height / 2 - ghost.h / 2;
            const lift = Math.min(70, 30 + Math.abs(y1 - y0) * 0.25);
            const frames = [
                { transform: `translate(${x0}px, ${y0}px) scale(${s0})` },
                { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - lift}px) rotate(${x1 > x0 ? 8 : -8}deg) scale(${(s0 + s1) / 2 * 1.08})`, offset: 0.5 },
                { transform: `translate(${x1}px, ${y1}px) scale(${s1})` }
            ];
            flying++;
            const finish = () => { ghost.el.remove(); flying = Math.max(0, flying - 1); done(); };
            if (typeof ghost.el.animate !== 'function') { finish(); return; }
            const anim = ghost.el.animate(frames, { duration: FLY_MS, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)', fill: 'forwards' });
            anim.onfinish = finish;
            anim.oncancel = finish;
        };
        const rectOf = (el) => (el ? el.getBoundingClientRect() : null);
        // Na misku: z poličky (nebo z místa, kde prst závaží pustil) do volného místa na misce
        const putOnPan = (index, { ghost = null, from = null } = {}) => {
            if (!round || round.done || round.pan.includes(index)) { if (ghost) ghost.el.remove(); return; }
            const source = from || rectOf(q(`[data-vahy-weight="${index}"] .vahy-wbox`));
            round = V.addCard(round, index);
            keep();
            afterChange(index, true);
            stall.set('zira', 1300);
            const card = round.cards[index];
            live = `${card.name} na misce. Na misce ${round.pan.length}.`;
            if (calm() || !source) { if (ghost) ghost.el.remove(); refresh(); bump(); stall.thud(); sound('vahy-zavazi'); return; }
            refresh({ arriving: index });
            const target = rectOf(q(`[data-vahy-pw="${index}"]`));
            const g = ghost || ghostOf(index);
            if (!g || !target) { if (g) g.el.remove(); const pw = q(`[data-vahy-pw="${index}"]`); if (pw) pw.classList.remove('vahy-arriving'); return; }
            fly(g, source, target, () => {
                const pw = q(`[data-vahy-pw="${index}"]`);
                if (pw) { pw.classList.remove('vahy-arriving'); pw.classList.add('vahy-land'); }
                bump();
                stall.thud();
                sound('vahy-zavazi');
            });
        };
        // Z misky zpátky na poličku
        const takeOff = (index, { ghost = null, from = null } = {}) => {
            if (!round || round.done || !round.pan.includes(index)) { if (ghost) ghost.el.remove(); return; }
            const source = from || rectOf(q(`[data-vahy-pw="${index}"]`));
            round = V.removeCard(round, index);
            keep();
            afterChange(index, false);
            const card = round.cards[index];
            live = `${card.name} zpátky na polici. Na misce ${round.pan.length}.`;
            if (calm() || !source) { if (ghost) ghost.el.remove(); refresh(); sound('tick'); return; }
            refresh({ returning: index });
            const slot = q(`[data-vahy-weight="${index}"]`);
            const target = rectOf(slot && slot.querySelector('.vahy-wbox'));
            const g = ghost || ghostOf(index);
            if (!g || !target) { if (g) g.el.remove(); if (slot) slot.classList.remove('vahy-arriving'); return; }
            bump();
            fly(g, source, target, () => {
                const back = q(`[data-vahy-weight="${index}"]`);
                if (back) back.classList.remove('vahy-arriving');
                sound('tick');
            });
        };
        // Po změně misky: vahadlo se zase zajistí (vodorovně) a Mudrlant mlčí; stejná závaží jako při posledním zvážení ukážou jeho náklon
        const afterChange = (index, added) => {
            weighToken++;
            const card = round.cards[index];
            if (added && card && card.detail) showHint(`${card.name} · ${card.detail}`);
            const lastWeighing = round.weighings[round.weighings.length - 1];
            if (lastWeighing && V.sameAsLastWeighing(round)) { moveBeam(lastWeighing.angle, { tremble: lastWeighing.tremble }); say(tiltSpeech(lastWeighing, !round.pan.length)); }
            else { if (motion.angle !== 0 || motion.raf) moveBeam(0); say(''); }
        };

        // --- Přetahování (Pointer Events) ---
        const onPan = (x, y) => {
            const scene = q('[data-vahy-scene]');
            if (!scene || !geo) return false;
            const rect = scene.getBoundingClientRect();
            return x >= rect.left + geo.pivot.x - 6 && x <= rect.right + 12 && y >= rect.top - 12 && y <= rect.bottom + 18;
        };
        const stopDrag = (silent = false) => {
            if (!drag) return;
            if (typeof window !== 'undefined') {
                window.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onCancel);
            }
            if (silent && drag.ghost) drag.ghost.el.remove();
            const pan = q('[data-vahy-pan="1"]');
            if (pan) pan.classList.remove('vahy-ready');
            if (drag.source) drag.source.classList.remove('vahy-lifted');
            drag = null;
        };
        const onDown = (event) => {
            if (drag || busy || !round || round.done || (event.button !== undefined && event.button > 0)) return;
            const shelfItem = event.target.closest('[data-vahy-weight]');
            const panItem = event.target.closest('[data-vahy-pw]');
            const item = shelfItem || panItem;
            if (!item) return;
            const index = Number(shelfItem ? shelfItem.dataset.vahyWeight : panItem.dataset.vahyPw);
            const fromPan = Boolean(panItem) || round.pan.includes(index);
            drag = { index, fromPan, source: shelfItem || panItem, x0: event.clientX, y0: event.clientY, ghost: null, started: false, lastX: event.clientX };
            window.addEventListener('pointermove', onMove, { passive: false });
            window.addEventListener('pointerup', onUp);
            window.addEventListener('pointercancel', onCancel);
        };
        const onMove = (event) => {
            if (!drag) return;
            const dx = event.clientX - drag.x0;
            const dy = event.clientY - drag.y0;
            if (!drag.started) {
                if (Math.hypot(dx, dy) < DRAG_START) return;
                drag.started = true;
                const ghost = ghostOf(drag.index);
                if (!ghost) { stopDrag(true); return; }
                const box = drag.fromPan ? rectOf(drag.source) : rectOf(drag.source.querySelector('.vahy-wbox'));
                drag.ghost = ghost;
                drag.scale = drag.fromPan && box ? box.height / ghost.h : 1;
                drag.offX = ghost.w / 2;
                drag.offY = ghost.h * 0.55;
                drag.source.classList.add('vahy-lifted');
                const card = round.cards[drag.index];
                if (card && card.detail) showHint(`${card.name} · ${card.detail}`);
                sound('tick');
            }
            event.preventDefault();
            drag.scale += (1.12 - drag.scale) * 0.3;
            const tilt = Math.max(-14, Math.min(14, (event.clientX - drag.lastX) * 1.2));
            drag.lastX = event.clientX;
            placeGhost(drag.ghost, event.clientX - drag.offX, event.clientY - drag.offY, drag.scale, tilt);
            const pan = q('[data-vahy-pan="1"]');
            if (pan) pan.classList.toggle('vahy-ready', onPan(event.clientX, event.clientY));
        };
        const onUp = (event) => {
            if (!drag) return;
            const current = drag;
            if (!current.started) { stopDrag(); return; }
            draggedAt = performance.now();
            const over = onPan(event.clientX, event.clientY);
            const from = current.ghost.el.getBoundingClientRect();
            const ghost = current.ghost;
            ghost.el.style.setProperty('transform', '');
            stopDrag();
            if (over && !current.fromPan) putOnPan(current.index, { ghost, from });
            else if (!over && current.fromPan) takeOff(current.index, { ghost, from });
            else {
                // Zpátky, odkud se vzalo
                const back = current.fromPan ? rectOf(q(`[data-vahy-pw="${current.index}"]`)) : rectOf(q(`[data-vahy-weight="${current.index}"] .vahy-wbox`));
                if (!back || calm()) ghost.el.remove();
                else fly(ghost, from, back, () => {});
            }
        };
        const onCancel = () => stopDrag(true);
        // Klepnutí (i Enter / mezerník na závaží na polici): na misku a zpět
        const onClick = (event) => {
            const shelfItem = event.target.closest('[data-vahy-weight]');
            const panItem = event.target.closest('[data-vahy-pw]');
            if (!shelfItem && !panItem) return;
            if (performance.now() - draggedAt < 400 || busy || !round || round.done) return;
            const index = Number(shelfItem ? shelfItem.dataset.vahyWeight : panItem.dataset.vahyPw);
            const keyboard = event.detail === 0;
            if (round.pan.includes(index)) takeOff(index);
            else putOnPan(index);
            if (keyboard) { const el = q(`[data-vahy-weight="${index}"]`); if (el) el.focus({ preventScroll: true }); }
        };

        const open = () => { pauseClock(); fromHome = false; view = 'intro'; round = null; speech = ''; render(); };
        const leave = () => { pauseClock(); stopMotion(); stopDrag(true); if (resizeOff) resizeOff(); token++; fromHome = false; view = null; round = null; busy = false; deps.renderHome(); };
        // Ze hry v archivu Zpět do okna archivu
        const back = () => {
            if (round && round.archive && view !== 'intro') { const day = round.day; leave(); if (deps.archive) deps.archive.back(day); return; }
            if (view === 'intro' || view === null || fromHome) leave(); else open();
        };
        const loadItems = async (topicId) => { const ctx = await deps.loadTopic(topicId); return { items: ctx.items, ctx }; };

        // Začátek kola: závaží dopadnou na police, vahadlo vodorovně (nebo v náklonu posledního zvážení, pokud miska sedí)
        const begin = (made, fresh = true) => {
            round = made;
            looks = looksFor(round.seed, round.cards.length);
            busy = false;
            live = '';
            hint = '';
            const lastWeighing = round.weighings[round.weighings.length - 1];
            const same = lastWeighing && V.sameAsLastWeighing(round);
            motion.angle = same ? lastWeighing.angle : 0;
            motion.swing = 0;
            speech = same ? tiltSpeech(lastWeighing, !round.pan.length) : START_SPEECH;
            deal = fresh && !calm();
            view = 'play';
            render();
            if (deal || fresh) sound('stamp');
            if (deps.readJson(RULES_KEY) === null && !load().games) showRules();
        };
        // Okno Jak se hraje: napoprvé samo, pak otazníkem. Zavření jakýmkoli způsobem pozná MutationObserver (okno zmizí z dokumentu,
        // nebo v něm už pravidla nejsou)
        const rulesShown = () => Boolean(document.querySelector('#dialog-overlay [data-vahy-pravidla]'));
        const rulesClosed = () => {
            if (rulesWatch) { rulesWatch.disconnect(); rulesWatch = null; }
            if (!rulesOpen) return;
            rulesOpen = false;
            deps.writeJson(RULES_KEY, 1);
            runClock();
        };
        const showRules = () => {
            if (!deps.showDialog || typeof document === 'undefined' || view !== 'play' || !round || round.done || rulesOpen) return;
            pauseClock();
            rulesOpen = true;
            const overlay = deps.showDialog(RULES_TITLE, rulesHtml({ style: deps.style }));
            if (!overlay || !rulesShown() || typeof MutationObserver !== 'function') { rulesClosed(); return; }
            rulesWatch = new MutationObserver(() => { if (!rulesShown()) rulesClosed(); });
            rulesWatch.observe(document.body, { childList: true });
            rulesWatch.observe(overlay, { childList: true });
        };
        const showDone = (made, entry) => {
            // Záznam z jiných dat (závaží už nesedí): výsledek ze záznamu bez závaží
            let shown = V.doneRound(entry, made);
            if (!shown) {
                const empty = V.confirm({ ...made, pan: [] }, entry.ms);
                const grade = V.GRADES.find(one => one.id === entry.grade) || V.GRADES[V.GRADES.length - 1];
                shown = { ...empty, result: { ...empty.result, dev: entry.dev, grade: grade.id, gradeTitle: grade.title, trefa: grade.id === 'trefa', weighings: entry.weighings, score: entry.score, value: V.rankValue(entry.score, entry.ms), variant: V.entryVariant(entry) } };
            }
            round = shown;
            looks = looksFor(round.seed, round.cards.length);
            motion.angle = V.tilt(shown.result.sum, shown.target.value).angle;
            speech = GRADE_SPEECH[shown.result.grade] || '';
            xpHtml = '';
            view = 'done';
            render();
        };
        // archiveDay = minulý den z archivu: stejná závaží jako ten den, vždy od začátku, nic se neukládá
        const startDaily = async (archiveDay = '') => {
            const day = archiveDay || today();
            const mine = ++token;
            view = 'loading';
            render();
            try {
                const made = await V.dailyRound(day, loadItems);
                if (mine !== token) return;
                if (!made) throw new Error('Váhy dne nejde sestavit');
                if (archiveDay) { xpHtml = ''; begin({ ...made, archive: true }, true); return; }
                const state = load();
                const done = V.dailyDone(state, day);
                if (done) showDone(made, done);
                else { const restored = V.restorePlay(state, made); begin(restored, restored === made || !restored.pan.length); }
            } catch (error) {
                if (mine !== token) return;
                view = 'error';
                render();
            }
        };
        let previous = ''; // vlastnost minulého volného kola: další kolo vezme jiné téma
        const startPractice = async (resume = false) => {
            fromHome = false;
            const state = load();
            const mine = ++token;
            view = 'loading';
            render();
            try {
                let made = resume ? await V.resumeRound(state, loadItems, today()) : null;
                const resumed = Boolean(made);
                for (let attempt = 0; attempt < 4 && !made; attempt++) {
                    const settings = state.last;
                    made = await V.practiceRound({ topic: settings.topic, spec: attempt === 0 ? settings.spec : '', level: settings.level, avoid: previous, loadItems, day: today() });
                }
                if (mine !== token) return;
                if (!made) throw new Error('Váhu nejde sestavit');
                previous = made.spec;
                begin(made, !resumed);
                keep();
            } catch (error) {
                if (mine !== token) return;
                view = 'error';
                render();
            }
        };

        const recall = (index) => {
            if (!round || round.done || busy || flying) return;
            const entry = round.weighings[index];
            if (!entry) return;
            round = { ...round, pan: [...entry.pan] };
            keep();
            weighToken++;
            showHint('');
            const text = tiltSpeech(entry, !entry.pan.length);
            live = `${index + 1}. zvážení: závaží zpátky na misce. ${text}`;
            refresh({ focus: `[data-action="vahy-recall"][data-index="${index}"]` });
            bump();
            moveBeam(entry.angle, { tremble: entry.tremble });
            say(text);
        };
        const weighNow = () => {
            if (!round || round.done || busy || flying || !V.canWeigh(round) || V.sameAsLastWeighing(round)) return;
            const weighed = V.weigh(round);
            if (!weighed) return;
            round = weighed.round;
            keep();
            const mine = ++weighToken;
            showHint('');
            say('');
            const text = tiltSpeech(weighed.tilt, !round.pan.length);
            live = `${round.weighings.length}. zvážení: ${text}`;
            refresh({ focus: '[data-action="vahy-confirm"]' });
            const token3 = q(`[data-vahy-weights] [data-index="${round.weighings.length - 1}"]`);
            if (token3 && !calm()) token3.classList.add('vahy-pop');
            // Nakloněné misky vrznou hned, rovnováha zazní, až se vahadlo ustálí
            if (!weighed.tilt.tremble) sound('vahy-naklon');
            stall.set('zira');
            moveBeam(weighed.tilt.angle, {
                tremble: weighed.tilt.tremble, tease: true,
                done: () => { if (mine === weighToken) { say(text); if (weighed.tilt.tremble) sound('vahy-rovnovaha'); } }
            });
            setTimeout(() => {
                if (mine !== weighToken || view !== 'play' || !round || round.done) return;
                say(text);
                stall.set(round.pan.length ? Stanek.afterWeighing(weighed.tilt) : 'klid', Stanek.HOLD);
            }, calm() ? 0 : 700 + TEASE * 1000);
        };
        const confirmNow = () => {
            if (!round || round.done || busy || flying) return;
            pauseClock();
            weighToken++;
            round = V.confirm(round, round.ms);
            busy = true;
            say('Tak se podíváme!');
            const final = V.tilt(round.result.sum, round.target.value);
            if (!final.tremble) sound('vahy-naklon');
            stall.set('zira');
            moveBeam(final.angle, {
                tremble: final.tremble, tease: true,
                done: () => {
                    busy = false;
                    // Archiv: XP a záznam jen do archivu (dnes-archiv.js), statistiky Vah a Váhy dne zůstanou
                    const archived = round.archive;
                    const outcome = archived ? null : V.finish(deps.readJson(V.KEY), round, today());
                    if (outcome) save(outcome.state);
                    const xp = archived ? (deps.archive ? deps.archive.finish('vahy', round.day, { base: V.DAILY_XP + (round.result.bonus ? V.DAILY_BONUS_XP : 0), note: `${round.result.gradeTitle} · odchylka ${V.percentText(round.result.dev)}`, ok: Boolean(round.result.trefa) }) : { total: 0, parts: [], note: '' })
                        : outcome.xp.total || outcome.xp.note ? deps.awardXp(outcome.xp, round.mode === 'daily' ? round.day : '') : outcome.xp;
                    xpHtml = deps.xpLine(xp, 'text-emerald-800 dark:text-emerald-300') + (xp.note ? `<p class="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">${esc(xp.note)}</p>` : '');
                    speech = GRADE_SPEECH[round.result.grade] || '';
                    view = 'done';
                    render();
                    sound(round.result.trefa ? 'vahy-rovnovaha' : round.result.grade === 'priste' ? 'wrong' : 'correct');
                    if (round.result.trefa) sparks();
                }
            });
        };

        const onChange = (event) => {
            const state = load();
            if (event.target.id === 'vahy-topic') save({ ...state, last: { ...state.last, topic: event.target.value, spec: '' } });
            else if (event.target.id === 'vahy-spec') save({ ...state, last: { ...state.last, spec: event.target.value } });
            else return;
            render({ focus: `#${event.target.id}`, top: false });
        };

        const actions = {
            'vahy-open': () => { if (!deps.isLoading || !deps.isLoading()) open(); },
            'vahy-intro': () => open(),
            'vahy-daily': () => startDaily(),
            // Řádek Vah dne na záložce Dnes: rovnou kolo (nebo výsledek), bez úvodu
            'vahy-today': () => { if (deps.isLoading && deps.isLoading()) return; fromHome = true; startDaily(); },
            'vahy-start': () => startPractice(false),
            'vahy-resume': () => startPractice(true),
            'vahy-level': (button) => {
                const state = load();
                if (!V.LEVELS[button.dataset.level]) return;
                save({ ...state, last: { ...state.last, level: button.dataset.level } });
                render({ focus: `[data-level="${button.dataset.level}"]`, top: false });
            },
            'vahy-recall': (button) => recall(Number(button.dataset.index)),
            'vahy-pravidla': () => showRules(),
            'vahy-weigh': () => weighNow(),
            'vahy-confirm': () => confirmNow()
        };
        return {
            actions, open, leave, back,
            today: () => ({ ...V.homeView(load(), today()), action: 'vahy-today' }),
            // Archiv denních her: Váhy minulého dne (Zpět vede do okna archivu)
            startArchive: (day) => { if (deps.isLoading && deps.isLoading()) return; pauseClock(); fromHome = false; startDaily(day); },
            isPlaying: () => deps.getScreen() === 'vahy' && (view === 'play' || view === 'loading'),
            place: () => ({ icon: 'scale', art: V.ART, text: round && view !== 'intro' && round.archive && deps.archive ? deps.archive.label(round.day) : round && view !== 'intro' && round.mode === 'daily' ? 'Váhy dne' : 'Váhy' }),
            games: () => load().games,
            // Jen pro testy: stav kola a vahadla
            debug: () => ({ view, round, angle: motion.angle, busy, flying, speech, looks })
        };
    };

    return {
        LOOKS, TARGET_LOOK, BG, STAND, BEAM, PAN, FOOT, MAX_ZOOM, SETTLE, SWING_MAX, GRADE_SPEECH, START_SPEECH,
        looksFor, plaqueSize, rowsOf, maxSceneHeight, sceneGeometry, panPlaces, angleAt, TEASE, teaseAt, swingOf, tiltSpeech,
        RULES_KEY, RULES, rulesHtml, sceneHtml, shelfHtml, playHtml, doneHtml, introHtml, createController
    };
});

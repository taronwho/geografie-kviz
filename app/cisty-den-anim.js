// Čistý den: animace oslavy (hráč za den dohrál všechny hry dne, splnil potřeby tvorů v Hnízdě a odklikl všechna upozornění).
// Samostatný modul jen s animacemi. Logiku, server a zapojení do záložky Dnes má jiný modul, ten volá:
//   CistyDenAnim.pick(day, prevKind[, { creatures }]) → druh oslavy pro pražský den 'RRRR-MM-DD'. Svátky mají svůj druh (Vánoce
//     20.–26. 12. sníh, Silvestr a Nový rok ohňostroj, Velikonoční neděle a pondělí vajíčka), jinak deterministicky podle data jeden
//     z běžných druhů, nikdy stejný jako prevKind. S { creatures: [] } (hráč nemá vylíhnutého tvora) se průvod nevybere.
//   CistyDenAnim.play({ kind, root, creatures, reward, reduced[, day, note] }) → Promise, vyřeší se po zavření (hodnota = druh, který
//     se opravdu hrál: průvod bez tvorů nahradí dopis). reward je { kind: 'feathers', amount }, { kind: 'item', id, n, name, art, label }
//     (předmět do Hnízda), { kind: 'pack', title[, egg, look] }, pole takových odměn nebo null (host: „Odměny se ukládají po přihlášení.“,
//     s note místo toho text note). Oslava trvá 3,4 až
//     4,3 s, pak zůstane karta Čistý den s odměnou a tlačítkem Hurá. Klepnutí kamkoli dřív přeskočí na kartu, Escape zavře. reduced
//     (nebo prefers-reduced-motion): bez pohybu, scéna v klidu a karta. Sníh a padáky: dárky na padácích (cisty-den-darky.js), karta
//     přijde až po rozbalení všech dárků nebo po Rozbalit vše; přeskočení během pádu dárky rovnou posadí.
// Obrázky icons/cisty-den/ (docs/obrazky/89-cisty-den.md), tvorové z icons/hnizdo/ přes MudrlantNest.owlArt, vzhled .cdn-* v src/input.css.
// Výchozí CSS stav každého prvku scény je jeho klidová poloha na konci: pohyb (Web Animations API, fill both) vede z výchozí polohy
// do ní, takže přeskočení (finish) i klidný režim (žádná animace) skončí ve stejném obrázku. Ohňostroj, sníh a konfety kreslí canvas.
// Žádné inline styly (CSP): rozměry přes style.setProperty a element.animate. Čisté funkce (pick, cardHtml, sceneHtml…) testuje Node.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.CistyDenAnim = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const ART = 'icons/cisty-den';
    const NEST_ART = 'icons/hnizdo';
    const KINDS = ['dopis', 'pruvod', 'ohnostroj', 'duha', 'padaky', 'snih', 'ohnostroj-silvestr', 'vajicka'];
    const BOOM_MS = 1400;
    const REGULAR = ['dopis', 'pruvod', 'ohnostroj', 'duha', 'padaky'];
    const HOLIDAYS = ['snih', 'ohnostroj-silvestr', 'vajicka'];
    // Průvod bez tvorů nahradí dopis
    const FALLBACK = 'dopis';
    const MAX_CREATURES = 6;
    // Kdy se ukáže karta (ms od začátku pohybu); delší je jen silvestrovský ohňostroj s velkým finále
    // U sněhu a padáků je to chvíle, kdy dosedne poslední dárek (karta až po rozbalení dárků, cisty-den-darky.js)
    const CARD_AT = { dopis: 3750, pruvod: 3500, ohnostroj: 3800, duha: 3800, padaky: 3290, snih: 3290, 'ohnostroj-silvestr': 4300, vajicka: 3600 };
    // Jak dlouho po kartě ještě běží canvas (sníh, ohňostroj nad kartou), pak se ztiší
    const FX_TAIL = 5500;
    const KICKER = {
        dopis: 'Dopis od Mudrlanta', pruvod: 'Tvorové slaví s tebou', ohnostroj: 'Ohňostroj nad Sovím lesem', duha: 'Duha nad Hnízdem',
        padaky: 'Dárky z nebe', snih: 'Krásné Vánoce', 'ohnostroj-silvestr': 'Šťastný nový rok', vajicka: 'Veselé Velikonoce',
    };
    const TITLE = 'Čistý den';
    const TEXT = 'Hry dne, péče o tvory i upozornění: všechno hotovo.';
    const GUEST = 'Odměny se ukládají po přihlášení.';

    // ----- Datum a výběr druhu (čisté funkce) -----
    const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
    const pad = (n) => String(n).padStart(2, '0');
    const isoUtc = (ms) => { const d = new Date(ms); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
    const parseDay = (day) => { const m = DAY_RE.exec(String(day || '')); return m ? { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) } : null; };
    // Velikonoční neděle v gregoriánském kalendáři (algoritmus Meeus, Jones, Butcher)
    const easter = (year) => {
        const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
        const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
        return `${year}-${pad(month)}-${pad(day)}`;
    };
    const easterMonday = (year) => { const p = parseDay(easter(year)); return isoUtc(Date.UTC(p.y, p.m - 1, p.d + 1)); };
    // Svátkový druh dne, jinak ''
    const holidayKind = (day) => {
        const p = parseDay(day);
        if (!p) return '';
        if (p.m === 12 && p.d >= 20 && p.d <= 26) return 'snih';
        if ((p.m === 12 && p.d === 31) || (p.m === 1 && p.d === 1)) return 'ohnostroj-silvestr';
        if (day === easter(p.y) || day === easterMonday(p.y)) return 'vajicka';
        return '';
    };
    // Rok, který se přeje na Silvestra a na Nový rok
    const newYearOf = (day) => { const p = parseDay(day); return p ? (p.m === 12 ? p.y + 1 : p.y) : new Date().getFullYear(); };
    // Stálé „náhodné“ číslo podle textu (FNV-1a a promíchání bitů jako v MurmurHash3, ať se druhy střídají rovnoměrně):
    // stejný den = stejný druh na všech zařízeních
    const hash = (text) => {
        let h = 2166136261;
        for (let i = 0; i < text.length; i += 1) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
        h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
        return h >>> 0;
    };
    // Tvorové, kteří můžou jít v průvodu: druh a fáze 1 až 5 (vejce ne), nejvýš šest
    const usable = (list) => (Array.isArray(list) ? list : [])
        .filter(c => c && typeof c.species === 'string' && /^[a-z0-9]+$/.test(c.species) && Number(c.phase) >= 1)
        .slice(0, MAX_CREATURES);
    const pick = (day, prevKind, opts) => {
        const holiday = holidayKind(day);
        if (holiday) return holiday;
        const noParade = Boolean(opts && typeof opts === 'object' && 'creatures' in opts && !usable(opts.creatures).length);
        const list = REGULAR.filter(kind => kind !== prevKind && !(noParade && kind === 'pruvod'));
        return list[hash(`cisty-den:${day}`) % list.length];
    };

    // ----- HTML (čisté funkce) -----
    const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const plural = (n, one, few, many) => (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
    const img = (src, cls, alt = '') => `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" draggable="false" decoding="async">`;
    // Obrázek tvora v aktuální fázi a barvě: stejná cesta jako v Hnízdě (MudrlantNest.owlArt), bez Hnízda (testy) podle stejného vzoru.
    // fallback = obrázek původní barvy, kdyby barevný nebyl (mladší fáze mají jen některé barvy)
    const creatureArt = (c, Nest) => {
        const sp = String(c.species);
        const phase = Math.max(1, Math.min(5, Math.round(Number(c.phase)) || 1));
        const col = typeof c.color === 'string' && /^[a-z]+$/.test(c.color) && c.color !== 'puvodni' ? c.color : '';
        const plain = `${NEST_ART}/hnizdo-${sp}-${phase}.webp`;
        let src = '';
        try { if (Nest && Nest.owlArt) src = Nest.owlArt(col ? `${sp}~${col}` : sp, phase); } catch (e) { src = ''; }
        if (!src) src = col && phase >= 2 ? `${NEST_ART}/barvy/hnizdo-${sp}-${phase}-${col}.webp` : plain;
        return { src, fallback: plain };
    };
    // Dárky na padácích (cisty-den-darky.js): v prohlížeči globální CistyDenDarky, v Node přes require
    const darky = () => root.CistyDenDarky || (typeof module === 'object' && module.exports && typeof require === 'function' ? require('./cisty-den-darky.js') : null);
    const GIFT_KINDS = ['snih', 'padaky'];
    // Odměna jako seznam (jeden objekt i pole) a součet peříček
    const rewards = (reward) => {
        const D = darky();
        if (D) return D.rewardList(reward);
        return (Array.isArray(reward) ? reward : reward ? [reward] : []).filter(r => r && (r.kind === 'pack' || (r.kind === 'feathers' && Number(r.amount) > 0)
            || (r.kind === 'item' && typeof r.name === 'string' && /^icons\/hnizdo\/[a-z0-9-]+\.webp$/.test(String(r.art || '')))));
    };
    const feathersOf = (reward) => rewards(reward).reduce((sum, r) => sum + (r.kind === 'feathers' ? Math.round(Number(r.amount)) : 0), 0);
    const feathersText = (n) => `+${n} ${plural(n, 'peříčko', 'peříčka', 'peříček')}`;
    const rewardText = (reward, note) => {
        const list = rewards(reward);
        if (!list.length) return note || GUEST;
        const n = feathersOf(list);
        const things = list.filter(r => r.kind === 'item').map(itemText);
        const packs = list.filter(r => r.kind === 'pack').map(r => (r.title ? String(r.title) : 'Balíček karet'));
        const parts = (n ? [feathersText(n)] : []).concat(things, packs);
        return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} a ${parts[parts.length - 1]}` : parts.join('');
    };
    const itemText = (r) => `${r.name}${r.n > 1 ? ` ${r.n}×` : ''}`;
    const rewardRow = (type, pic, label, text) => `<div data-cdn-reward="${type}" class="cdn-reward">${pic}<span class="cdn-reward-body"><span class="cdn-reward-label">${label}</span><span class="cdn-reward-n">${esc(text)}</span></span></div>`;
    // Obal balíčku v barvě balíčku (look, třídy z nest-pack.js), jinak původní obal
    const packPic = (r) => (r.look && /^[a-z0-9-]{1,20}$/.test(r.look)
        ? `<span class="hn-pack-icon hn-pack-tint-${r.look} inline-block cdn-reward-img cdn-reward-pack" aria-hidden="true">${img(`${NEST_ART}/balicek-obal.webp`, '')}<span class="hn-pack-paint"></span></span>`
        : img(`${NEST_ART}/balicek-obal.webp`, 'cdn-reward-img cdn-reward-pack'));
    // Řádky karty: peříčka, předměty do Hnízda v jednom řádku (obrázek prvního), každý balíček (bez vejce s poznámkou); od tří řádků menší
    const rewardHtml = (reward, note) => {
        const list = rewards(reward);
        if (!list.length) return `<p data-cdn-reward="guest" class="cdn-guest">${esc(note || GUEST)}</p>`;
        const n = feathersOf(list);
        const things = list.filter(r => r.kind === 'item');
        const rows = (n ? [rewardRow('feathers', img(`${NEST_ART}/pericko.webp`, 'cdn-reward-img'), 'Odměna', feathersText(n))] : [])
            .concat(things.length ? [rewardRow('items', img(things[0].art, 'cdn-reward-img'), 'Do Hnízda', things.map(itemText).join(', '))] : [])
            .concat(list.filter(r => r.kind === 'pack').map(r => rewardRow('pack', packPic(r), r.egg === false ? 'Balíček: jen karty do Sbírky' : 'Odměna: balíček', r.title || 'Balíček karet')));
        return rows.length > 1 ? `<div class="cdn-rewards" data-cdn-rewards data-n="${rows.length}">${rows.join('')}</div>` : rows[0];
    };
    const kickerOf = (kind, day) => (kind === 'ohnostroj-silvestr' ? `${KICKER[kind]} ${newYearOf(day)}` : KICKER[kind] || '');
    const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    const cardHtml = (kind, reward, day, note) => `<div class="cdn-card-wrap" data-cdn-card-wrap>
            <div class="cdn-card hn-panel" data-cdn-card>
                <span class="cdn-medal" aria-hidden="true">${CHECK}</span>
                <p class="cdn-kicker">${esc(kickerOf(kind, day))}</p>
                <h2 id="cdn-title" class="cdn-title">${esc(TITLE)}</h2>
                <p class="cdn-text">${esc(TEXT)}</p>
                ${rewardHtml(reward, note)}
                <button type="button" data-cdn-close class="cdn-close btn-3d flex min-h-[2.75rem] w-full items-center justify-center gap-1.5 rounded-2xl bg-brand-700 px-3 text-[15px] font-black text-white">Hurá</button>
            </div>
        </div>`;
    const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
    // Prověšený provázek praporků a drát světýlek (kvadratická křivka; praporky a žárovky na ní mají polohy v src/input.css)
    const LINE = '<svg class="cdn-line" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 1 Q50 12 100 1" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>';
    const FEATHERS = 12;
    const sceneHtml = (kind, creatures, reward, Nest) => {
        if (kind === 'dopis') {
            return `<div class="cdn-owl" data-cdn-owl>${img(`${ART}/mudrlant-leti.webp`, 'cdn-owl-img')}</div>
                <div class="cdn-env" data-cdn-env><div class="cdn-env-in" data-cdn-env-in>
                    ${img(`${ART}/obalka-zavrena.webp`, 'cdn-env-closed')}
                    <div class="cdn-env-open" data-cdn-env-open>
                        ${img(`${ART}/obalka-otevrena.webp`, 'cdn-env-back')}
                        <div class="cdn-letter-box"><div class="cdn-letter" data-cdn-letter><i></i><i></i><i></i><b></b></div></div>
                        ${img(`${ART}/obalka-predek.webp`, 'cdn-env-front')}
                    </div>
                    <span class="cdn-burst" data-cdn-burst>${many(10, () => '<i></i>')}</span>
                </div></div>`;
        }
        if (kind === 'pruvod') {
            const list = usable(creatures);
            const one = (c) => {
                const art = creatureArt(c, Nest);
                return `<div class="cdn-cr" data-cdn-cr><span class="cdn-cr-shadow"></span><div class="cdn-cr-in"><img src="${esc(art.src)}" data-cdn-fallback="${esc(art.fallback)}" alt="" class="cdn-cr-img" draggable="false" decoding="async"></div></div>`;
            };
            // Jedna řada; od čtyř tvorů cik cak: každý druhý stojí vzadu (menší, výš), takže se vejdou větší (src/input.css)
            return `<div class="cdn-flags" data-cdn-flags>${LINE}${many(11, () => '<i></i>')}</div>
                <span class="cdn-meadow" data-cdn-meadow></span>
                <div class="cdn-row" data-cdn-row data-n="${list.length}">${list.map(one).join('')}</div>`;
        }
        if (kind === 'ohnostroj' || kind === 'ohnostroj-silvestr') {
            return `<div class="cdn-stars">${many(16, () => '<i></i>')}</div><span class="cdn-moon" data-cdn-moon></span>
                ${img(`${ART}/les.webp`, 'cdn-forest')}`;
        }
        if (kind === 'duha') {
            const n = feathersOf(reward);
            const chip = n > 0 ? `<div class="cdn-chip hn-chip" data-cdn-chip>${img(`${NEST_ART}/pericko.webp`, 'cdn-chip-img')}<span data-cdn-count class="tabular-nums">+${n}</span></div>` : '';
            return `<span class="cdn-sun" data-cdn-sun></span><span class="cdn-hill cdn-hill-back" data-cdn-hill></span><span class="cdn-hill cdn-hill-front" data-cdn-hill></span>
                <div class="cdn-rainbow-wrap"><span class="cdn-rainbow" data-cdn-rainbow></span>
                    ${img(`${ART}/mrak-velky.webp`, 'cdn-cloud cdn-cloud-l')}${img(`${ART}/mrak-maly.webp`, 'cdn-cloud cdn-cloud-r')}</div>
                ${many(FEATHERS, () => img(`${NEST_ART}/pericko.webp`, 'cdn-fe'))}${chip}`;
        }
        if (kind === 'snih') {
            const orns = ['ozdoba-cervena', 'ozdoba-hvezda', 'ozdoba-modra', 'ozdoba-zlata'];
            return `<div class="cdn-lights" data-cdn-lights>${LINE}${many(10, () => '<i></i>')}</div>
                <div class="cdn-orns">${orns.map(name => `<div class="cdn-orn" data-cdn-orn><span class="cdn-str"></span>${img(`${ART}/${name}.webp`, 'cdn-orn-img')}</div>`).join('')}</div>
                <span class="cdn-drift" data-cdn-drift></span>`;
        }
        if (kind === 'padaky') {
            // Soví les za soumraku, mraky a louka, na kterou dosednou dárky (dárky a padáky jsou v cisty-den-darky.js)
            return `<span class="cdn-sun" data-cdn-sun></span>
                ${img(`${ART}/mrak-velky.webp`, 'cdn-pd-cloud cdn-pd-cloud-l')}${img(`${ART}/mrak-maly.webp`, 'cdn-pd-cloud cdn-pd-cloud-r')}
                ${img(`${ART}/les.webp`, 'cdn-forest')}<span class="cdn-meadow" data-cdn-meadow></span>`;
        }
        if (kind === 'vajicka') {
            const eggs = ['kraslice-zluta', 'kraslice-modra', 'kraslice-cervena', 'kraslice-zelena'].map(name => `${ART}/${name}.webp`);
            eggs.splice(2, 0, `${NEST_ART}/vejce-velikonocni.webp`);
            return `<span class="cdn-sun" data-cdn-sun></span><span class="cdn-hill" data-cdn-hill></span>
                <div class="cdn-flowers">${many(9, () => '<i></i>')}</div>
                <div class="cdn-eggs">${eggs.map(src => `<span class="cdn-egg${src.startsWith(NEST_ART) ? ' cdn-egg-nest' : ''}" data-cdn-egg>${img(src, 'cdn-egg-img')}</span>`).join('')}</div>`;
        }
        return '';
    };
    // Obrázky druhu (k přednačtení, např. když už chybí poslední krok ke Čistému dni)
    const images = (kind, creatures, Nest) => {
        const D = darky();
        const gifts = D && GIFT_KINDS.includes(kind) ? D.playHtml(D.contents([{ kind: 'feathers', amount: 3 }, { kind: 'pack' }], { kind }), { esc, img }) : '';
        const html = sceneHtml(kind, kind === 'pruvod' ? creatures : [], { kind: 'feathers', amount: 1 }, Nest || root.MudrlantNest) + gifts;
        return [...new Set([...html.matchAll(/src="([^"]+)"/g)].map(m => m[1].replace(/&amp;/g, '&')))];
    };
    const preload = (kind, creatures) => {
        if (typeof Image === 'undefined') return;
        images(kind, creatures).forEach((src) => { const im = new Image(); im.decoding = 'async'; im.src = src; });
    };

    // ----- Canvas: ohňostroj, sníh a konfety -----
    const PALETTES = {
        ohnostroj: [['#ff6b9a', '#ffd3e2'], ['#5fe0ff', '#dcf8ff'], ['#ffd45a', '#fff2c2'], ['#a68bff', '#e6dcff'], ['#7ef08a', '#e2ffe5'], ['#ff9548', '#ffe1c9']],
        'ohnostroj-silvestr': [['#ffd45a', '#fff6d8'], ['#f4f4f4', '#ffe7a3'], ['#ffbf5a', '#ffffff'], ['#e9c46a', '#fffaf0'], ['#ffe08a', '#ffd0d8']],
    };
    const CONFETTI = {
        dopis: ['#f6c544', '#e85d75', '#7cc6fe', '#8bd17c', '#b28dff', '#ffffff'],
        pruvod: ['#f6c544', '#e85d75', '#7cc6fe', '#8bd17c', '#b28dff', '#ff9548'],
        duha: ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#818cf8'],
        snih: ['#ffffff', '#e11d48', '#facc15', '#22c55e', '#e2e8f0'],
        padaky: ['#f6c544', '#e85d75', '#7cc6fe', '#8bd17c', '#ff9548', '#ffffff'],
        vajicka: ['#fda4af', '#fde68a', '#a7f3d0', '#bfdbfe', '#ddd6fe', '#fdba74'],
    };
    const rand = (a, b) => a + Math.random() * (b - a);
    const makeFx = (canvas) => {
        const g = canvas && canvas.getContext ? canvas.getContext('2d') : null;
        const fx = { parts: [], flakes: [], snowing: false, raf: 0, last: 0, W: 0, H: 0, dead: false };
        const size = () => {
            if (!g) return;
            const dpr = Math.min(2, root.devicePixelRatio || 1);
            fx.W = canvas.clientWidth || root.innerWidth || 360;
            fx.H = canvas.clientHeight || root.innerHeight || 640;
            canvas.width = Math.round(fx.W * dpr);
            canvas.height = Math.round(fx.H * dpr);
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        const scale = () => Math.max(0.75, Math.min(1.35, Math.min(fx.W, fx.H) / 420));
        // Raketa vyletí z lesa (y0) do výšky y1 a rozprskne se; willow = zlatá vrba (pomalejší, delší, třpytivá)
        const rocket = (x, y0, y1, pal, opts = {}) => {
            fx.parts.push({ t: 'r', x, y: y0, x0: x, y0, y1, age: 0, dur: opts.dur || rand(0.62, 0.8), pal, willow: Boolean(opts.willow), big: Boolean(opts.big), trail: [] });
            wake();
        };
        // Výbuch: koule jisker (dvě vrstvy rychlostí = plná pivoňka), u vrby zlaté pomalé jiskry s dlouhým ohonem; jiskry se kreslí
        // jako čárky ve směru letu (s odporem vzduchu se zkracují v tečky) a sčítají se do záře (lighter)
        const burst = (x, y, pal, opts = {}) => {
            const k = scale() * (opts.big ? 1.3 : 1);
            const n = Math.round((opts.willow ? 90 : 84) * (opts.big ? 1.3 : 1));
            const ring = !opts.willow && Math.random() < 0.35;
            for (let i = 0; i < n; i += 1) {
                const ang = (i / n) * Math.PI * 2 + rand(-0.05, 0.05);
                const inner = !ring && i % 3 === 2;
                const sp = (opts.willow ? rand(120, 230) : ring ? rand(270, 300) : inner ? rand(110, 190) : rand(230, 330)) * k;
                fx.parts.push({ t: 's', x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, age: 0, life: opts.willow ? rand(2, 2.6) : rand(1.2, 1.7), col: inner || i % 4 === 0 ? pal[1] : pal[0], size: opts.willow ? rand(1.8, 2.6) : rand(2.2, 3.2), tw: opts.willow || Math.random() < 0.3, g: opts.willow ? 110 : 80, tail: opts.willow ? 0.12 : 0.05 });
            }
            fx.parts.push({ t: 'flash', x, y, age: 0, life: 0.22, r: 54 * k, col: pal[1] });
            wake();
            if (fx.onBurst) fx.onBurst();
        };
        const confetti = (x, y, colors, n = 70) => {
            const k = scale();
            for (let i = 0; i < n; i += 1) {
                const ang = -Math.PI / 2 + rand(-1.15, 1.15);
                const sp = rand(280, 640) * k;
                fx.parts.push({ t: 'c', x: x + rand(-30, 30), y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, age: 0, life: rand(2.2, 3.2), col: colors[i % colors.length], w: rand(6, 10), h: rand(9, 15), rot: rand(0, 6.28), vr: rand(-9, 9), flip: rand(0, 6.28), vf: rand(6, 13) });
            }
            wake();
        };
        // Vločka: blízké větší a rychlejší, vzdálené malé a pomalé
        const flake = (top) => { const near = Math.random(); return { x: rand(0, fx.W), y: top ? rand(-40, -4) : rand(0, fx.H), r: 1.3 + near * 3.4, vy: 34 + near * 70, sw: rand(8, 26), fq: rand(0.5, 1.4), ph: rand(0, 6.28), a: 0.55 + near * 0.45 }; };
        // Sněží hned po celé obrazovce (polovina vloček už padá), další přibývají shora
        const snow = (on) => {
            fx.snowing = on;
            if (on && !fx.flakes.length) {
                const n = Math.min(190, Math.round((fx.W * fx.H) / 2200));
                for (let i = 0; i < n; i += 1) { const f = flake(false); if (i % 2) f.y = rand(-fx.H * 0.6, 0); fx.flakes.push(f); }
            }
            wake();
        };
        const draw = (dt) => {
            g.clearRect(0, 0, fx.W, fx.H);
            g.lineCap = 'round';
            // Částice vzniklé během snímku (výbuch rakety) se přidají do fx.parts a vykreslí až v dalším snímku
            const list = fx.parts;
            fx.parts = [];
            const keep = [];
            for (const p of list) {
                p.age += dt;
                if (p.t === 'r') {
                    const q = Math.min(1, p.age / p.dur);
                    const e = 1 - (1 - q) * (1 - q);
                    p.trail.push([p.x, p.y]);
                    if (p.trail.length > 10) p.trail.shift();
                    p.x = p.x0 + Math.sin(q * 3) * 6;
                    p.y = p.y0 + (p.y1 - p.y0) * e;
                    p.trail.forEach(([tx, ty], i) => { g.globalAlpha = (i + 1) / 10; g.fillStyle = p.pal[1]; g.beginPath(); g.arc(tx + rand(-1, 1), ty, 1.4, 0, Math.PI * 2); g.fill(); });
                    g.globalAlpha = 1;
                    g.fillStyle = '#fff8e0';
                    g.beginPath(); g.arc(p.x, p.y, 2.2, 0, Math.PI * 2); g.fill();
                    if (q >= 1) { burst(p.x, p.y, p.pal, { willow: p.willow, big: p.big }); continue; }
                } else if (p.t === 's') {
                    if (p.age >= p.life) continue;
                    const drag = Math.exp(-2.2 * dt);
                    p.vx *= drag; p.vy = p.vy * drag + p.g * dt;
                    p.x += p.vx * dt; p.y += p.vy * dt;
                    const fade = 1 - p.age / p.life;
                    const a = Math.max(0, p.tw && p.age > 0.5 ? fade * (0.5 + 0.5 * Math.sin(p.age * 34 + p.x)) : fade);
                    g.globalCompositeOperation = 'lighter';
                    g.globalAlpha = a;
                    g.strokeStyle = p.col;
                    g.lineWidth = p.size * (0.6 + 0.4 * fade);
                    g.beginPath(); g.moveTo(p.x - p.vx * p.tail, p.y - p.vy * p.tail); g.lineTo(p.x, p.y); g.stroke();
                    g.globalCompositeOperation = 'source-over';
                } else if (p.t === 'flash') {
                    if (p.age >= p.life) continue;
                    const q = p.age / p.life;
                    const grad = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
                    grad.addColorStop(0, 'rgba(255,255,255,0.9)');
                    grad.addColorStop(1, 'rgba(255,255,255,0)');
                    g.globalCompositeOperation = 'lighter';
                    g.globalAlpha = 0.5 * (1 - q);
                    g.fillStyle = grad;
                    g.beginPath(); g.arc(p.x, p.y, p.r * (0.6 + 0.4 * q), 0, Math.PI * 2); g.fill();
                    g.globalCompositeOperation = 'source-over';
                } else if (p.t === 'c') {
                    if (p.age >= p.life || p.y > fx.H + 30) continue;
                    const drag = Math.exp(-1.6 * dt);
                    p.vx *= drag; p.vy = p.vy * drag + 620 * dt;
                    if (p.vy > 170) p.vy = 170 + (p.vy - 170) * 0.9;
                    p.x += (p.vx + Math.sin(p.age * 5 + p.flip) * 30) * dt; p.y += p.vy * dt;
                    p.rot += p.vr * dt; p.flip += p.vf * dt;
                    g.globalAlpha = Math.min(1, (p.life - p.age) * 2);
                    g.save();
                    g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.abs(Math.cos(p.flip)) * 0.85 + 0.15);
                    g.fillStyle = p.col;
                    g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
                    g.restore();
                }
                keep.push(p);
            }
            fx.parts = keep.concat(fx.parts);
            if (fx.flakes.length) {
                g.fillStyle = '#ffffff';
                const next = [];
                for (const f of fx.flakes) {
                    f.y += f.vy * dt; f.ph += f.fq * dt * 6.28;
                    if (f.y > fx.H + 6) { if (fx.snowing) next.push(flake(true)); continue; }
                    g.globalAlpha = f.a;
                    g.beginPath(); g.arc(f.x + Math.sin(f.ph) * f.sw, f.y, f.r, 0, Math.PI * 2); g.fill();
                    next.push(f);
                }
                fx.flakes = next;
            }
            g.globalAlpha = 1;
        };
        const frame = (now) => {
            fx.raf = 0;
            if (fx.dead || !g) return;
            const dt = Math.min(0.05, fx.last ? (now - fx.last) / 1000 : 0.016);
            fx.last = now;
            draw(dt);
            if (fx.parts.length || fx.flakes.length) fx.raf = root.requestAnimationFrame(frame);
            else { fx.last = 0; g.clearRect(0, 0, fx.W, fx.H); }
        };
        function wake() { if (!fx.raf && !fx.dead && g && root.requestAnimationFrame) fx.raf = root.requestAnimationFrame(frame); }
        // Klidný režim: jeden nehybný snímek (vločky, tři rozkvetlé ohňostroje)
        const still = (kind) => {
            if (!g) return;
            g.clearRect(0, 0, fx.W, fx.H);
            if (kind === 'snih') {
                const n = Math.min(150, Math.round((fx.W * fx.H) / 3000));
                g.fillStyle = '#ffffff';
                for (let i = 0; i < n; i += 1) { const f = flake(false); g.globalAlpha = f.a; g.beginPath(); g.arc(f.x, f.y, f.r, 0, Math.PI * 2); g.fill(); }
            }
            if (PALETTES[kind]) {
                const pals = PALETTES[kind];
                [[0.22, 0.14], [0.78, 0.12], [0.5, 0.06]].forEach(([fxp, fyp], j) => {
                    const cx = fx.W * fxp, cy = fx.H * fyp + 40, r = 46 * scale();
                    for (let i = 0; i < 36; i += 1) {
                        const a = (i / 36) * Math.PI * 2;
                        g.globalAlpha = 0.85;
                        g.fillStyle = pals[j % pals.length][i % 3 === 0 ? 1 : 0];
                        for (let s = 0.45; s <= 1; s += 0.275) g.fillRect(cx + Math.cos(a) * r * s - 1.2, cy + Math.sin(a) * r * s - 1.2, 2.4, 2.4);
                    }
                });
            }
            g.globalAlpha = 1;
        };
        const stop = () => { fx.dead = true; if (fx.raf && root.cancelAnimationFrame) root.cancelAnimationFrame(fx.raf); fx.raf = 0; fx.parts = []; fx.flakes = []; };
        return { size, rocket, burst, confetti, snow, still, stop, set onBurst(run) { fx.onBurst = run; }, get W() { return fx.W; }, get H() { return fx.H; } };
    };

    // ----- Choreografie druhů (Web Animations API; výchozí CSS stav = klidová poloha na konci) -----
    // ctx = { el, W, H, anim(node, frames, opts), at(ms, fn), fx, reward, kind }
    const qs = (el, sel) => el.querySelector(sel);
    const qsa = (el, sel) => Array.from(el.querySelectorAll(sel));
    const box = (node) => { const r = node.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
    // Kde jsou drápy Mudrlanta v obrázku (podíl šířky a výšky) a kde v rámečku otevřené obálky začíná zavřená (scripts/cisty-den-art.py)
    const TALON = [0.39, 0.86];
    const CLOSED_TOP = 0.301;
    const rot = (x, y, deg) => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
    const RUN = {
        dopis(ctx) {
            const { el, W, H, anim, at } = ctx;
            const owl = qs(el, '[data-cdn-owl]');
            const env = qs(el, '[data-cdn-env]');
            const o = box(owl), e = box(env);
            const s = 0.42;
            // Let Mudrlanta: [čas ms, posun x, posun y, otočení, zmenšení]
            const path = [[0, -(W / 2 + o.w * 0.75), H * 0.08, -12, 1], [1150, 0, 0, -3, 1], [1350, 0, -H * 0.014, 2, 1], [1750, W * 0.1, -H * 0.05, -4, 0.95], [2700, W / 2 + o.w * 0.8, -H * 0.24, -12, 0.8]];
            const T = 2700;
            const flyEase = 'cubic-bezier(.22,.75,.35,1)';
            anim(owl, path.map(([t, x, y, r, k], i) => ({ offset: t / T, transform: `translate(${x}px, ${y}px) rotate(${r}deg) scale(${k})`, opacity: 1, easing: i === 0 ? flyEase : 'ease-in-out' }))
                .concat([{ offset: 1, transform: `translate(${path[4][1]}px, ${path[4][2]}px) rotate(-12deg) scale(.8)`, opacity: 0 }]), { duration: T, easing: 'linear' });
            // Obálka visí v drápech: střed horní hrany zavřené obálky pod drápy (vektor od středu sovy se otáčí se sovou)
            const carried = (x, y, r) => {
                const [tx, ty] = rot((TALON[0] - 0.5) * o.w, (TALON[1] - 0.5) * o.h, r);
                const cy = o.y + y + ty + s * (0.5 - CLOSED_TOP) * e.h;
                return [o.x + x + tx - e.x, cy - e.y];
            };
            const [x0, y0] = carried(path[0][1], path[0][2], path[0][3]);
            const [x1, y1] = carried(0, 0, path[1][3]);
            const TE = 2650;
            anim(env, [
                { offset: 0, transform: `translate(${x0}px, ${y0}px) rotate(${path[0][3]}deg) scale(${s})`, easing: flyEase },
                { offset: 1150 / TE, transform: `translate(${x1}px, ${y1}px) rotate(${path[1][3]}deg) scale(${s})`, easing: 'linear' },
                { offset: 1300 / TE, transform: `translate(${x1}px, ${y1 + H * 0.01}px) rotate(0deg) scale(${s})`, easing: 'cubic-bezier(.45,0,.85,.55)' },
                { offset: 2000 / TE, transform: 'translate(0px, 0px) rotate(7deg) scale(1)', easing: 'ease-out' },
                { offset: 2180 / TE, transform: `translate(0px, ${-H * 0.03}px) rotate(-3deg) scale(1)`, easing: 'ease-in' },
                { offset: 2380 / TE, transform: 'translate(0px, 0px) rotate(1.5deg) scale(1)', easing: 'ease-out' },
                { offset: 1, transform: 'translate(0px, 0px) rotate(0deg) scale(1)' },
            ], { duration: TE, easing: 'linear' });
            // Otevření: pečeť praskne (jiskry), zavřená obálka se prolne do otevřené, dopis vyjede z kapsy
            anim(qs(el, '.cdn-env-closed'), [{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: 2700 });
            anim(qs(el, '[data-cdn-env-open]'), [{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 2700 });
            anim(qs(el, '[data-cdn-env-in]'), [{ transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 420, delay: 2680, fill: 'none' });
            qsa(el, '[data-cdn-burst] i').forEach((spark, i) => anim(spark, [{ transform: 'translateY(0) scale(.4)', opacity: 1 }, { transform: `translateY(${-(46 + (i % 3) * 14)}px) scale(1)`, opacity: 0 }], { duration: 620, delay: 2700, easing: 'cubic-bezier(.2,.8,.3,1)' }));
            anim(qs(el, '[data-cdn-letter]'), [{ transform: 'translateY(58%)' }, { transform: 'translateY(0)' }], { duration: 720, delay: 2950, easing: 'cubic-bezier(.2,.8,.25,1.12)' });
            at(0, () => el.classList.add('cdn-flying'));
            at(2700, () => el.classList.remove('cdn-flying'));
        },
        pruvod(ctx) {
            const { el, W, anim } = ctx;
            const row = qs(el, '[data-cdn-row]');
            const r = box(row);
            anim(qs(el, '[data-cdn-meadow]'), [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 600, easing: 'ease-out' });
            anim(row, [{ transform: `translateX(${-(W / 2 + r.w / 2 + 24)}px)` }, { transform: 'translateX(0)' }], { duration: 2300, easing: 'cubic-bezier(.25,.8,.35,1)' });
            qsa(el, '[data-cdn-cr] .cdn-cr-in').forEach((cr, i) => {
                // Sudí poskakují, lichí mávají (kolébají se ze strany na stranu a poskočí menší)
                const hop = i % 2 === 0
                    ? [{ transform: 'translateY(0) scale(1.06, .94)' }, { transform: 'translateY(-20%) scale(.96, 1.04)', offset: 0.5 }, { transform: 'translateY(0) scale(1.06, .94)' }]
                    : [{ transform: 'translateY(0) rotate(-9deg)' }, { transform: 'translateY(-9%) rotate(0deg)', offset: 0.5 }, { transform: 'translateY(0) rotate(9deg)' }];
                anim(cr, hop, { duration: 380 + (i % 3) * 30, iterations: 6, direction: i % 2 ? 'alternate' : 'normal', delay: i * 60, easing: 'ease-in-out', fill: 'none' });
                // Mexická vlna na konci: jeden po druhém vyskočí
                anim(cr, [{ transform: 'translateY(0) rotate(0deg)' }, { transform: `translateY(-42%) rotate(${i % 2 ? 7 : -7}deg)`, offset: 0.45 }, { transform: 'translateY(0) scale(1.05, .95)', offset: 0.85 }, { transform: 'translateY(0) rotate(0deg)' }],
                    { duration: 560, delay: 2450 + i * 110, easing: 'ease-out', fill: 'none' });
            });
            // Konfetové dělo z obou stran luk při vlně
            ctx.at(2400, () => { ctx.fx.confetti(W * 0.08, ctx.H * 0.8, CONFETTI.pruvod, 40); ctx.fx.confetti(W * 0.92, ctx.H * 0.8, CONFETTI.pruvod, 40); });
            qsa(el, '[data-cdn-flags] i').forEach((flag, i) => anim(flag, [{ transform: 'translateY(-140%) rotate(-12deg)' }, { transform: 'translateY(8%) rotate(6deg)', offset: 0.7 }, { transform: 'translateY(0) rotate(0deg)' }], { duration: 640, delay: 120 + i * 45, easing: 'ease-out' }));
        },
        ohnostroj(ctx) { fireworks(ctx, false); },
        'ohnostroj-silvestr'(ctx) { fireworks(ctx, true); },
        duha(ctx) {
            const { el, W, H, anim, at } = ctx;
            anim(qs(el, '[data-cdn-sun]'), [{ transform: 'translateY(40px) scale(.6)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 900, easing: 'ease-out' });
            qsa(el, '[data-cdn-hill]').forEach((hill, i) => anim(hill, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 650, delay: i * 120, easing: 'ease-out' }));
            anim(qs(el, '[data-cdn-rainbow]'), [{ clipPath: 'inset(0 100% 0 0)', opacity: 0.4 }, { clipPath: 'inset(0 0% 0 0)', opacity: 1 }], { duration: 1200, delay: 350, easing: 'cubic-bezier(.45,.05,.35,1)' });
            anim(qs(el, '.cdn-cloud-l'), [{ transform: 'translateX(-70vw)' }, { transform: 'translateX(0)' }], { duration: 800, delay: 100, easing: 'cubic-bezier(.2,.8,.3,1)' });
            anim(qs(el, '.cdn-cloud-r'), [{ transform: 'translateX(70vw)' }, { transform: 'translateX(0)' }], { duration: 800, delay: 1250, easing: 'cubic-bezier(.2,.8,.3,1)' });
            const chip = qs(el, '[data-cdn-chip]');
            const count = chip && qs(chip, '[data-cdn-count]');
            const target = chip ? box(chip) : null;
            const amount = feathersOf(ctx.reward);
            const feathers = qsa(el, '.cdn-fe');
            const size = feathers[0] ? feathers[0].offsetWidth || 34 : 34;
            if (chip) {
                anim(chip, [{ transform: 'translateY(-160%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 420, delay: 1500, easing: 'cubic-bezier(.2,.8,.3,1.2)' });
                count.textContent = '+0';
            }
            let arrived = 0;
            feathers.forEach((fe, i) => {
                const x = W * (0.08 + ((i * 7) % FEATHERS) / FEATHERS * 0.84) - size / 2;
                const y0 = -size - rand(10, 80);
                const y1 = H * rand(0.36, 0.62);
                const sway = rand(26, 46) * (i % 2 ? 1 : -1);
                const start = 800 + i * 70;
                const fall = [
                    { offset: 0, transform: `translate(${x}px, ${y0}px) rotate(${-30 + i * 9}deg)`, opacity: 1 },
                    { offset: 0.2, transform: `translate(${x + sway}px, ${y0 + (y1 - y0) * 0.3}px) rotate(${20 + i * 5}deg)`, opacity: 1 },
                    { offset: 0.42, transform: `translate(${x - sway * 0.6}px, ${y0 + (y1 - y0) * 0.65}px) rotate(${-18 + i * 4}deg)`, opacity: 1 },
                    { offset: 0.6, transform: `translate(${x + sway * 0.4}px, ${y1}px) rotate(${12 - i * 3}deg)`, opacity: 1 },
                ];
                if (target) {
                    // Peříčka se slétnou do počítadla nahoře; každé přičte svůj díl odměny a čip poskočí
                    const tx = target.x - target.w / 2 + 18 - size / 2, ty = target.y - size / 2;
                    anim(fe, fall.concat([{ offset: 0.92, transform: `translate(${tx}px, ${ty}px) rotate(0deg) scale(.55)`, opacity: 1, easing: 'cubic-bezier(.5,0,.75,.4)' }, { offset: 1, transform: `translate(${tx}px, ${ty}px) rotate(0deg) scale(.4)`, opacity: 0 }]), { duration: 2200, delay: start, easing: 'linear' });
                    at(start + 2200 * 0.92, () => {
                        arrived += 1;
                        count.textContent = `+${Math.round((amount * arrived) / FEATHERS)}`;
                        anim(chip, [{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 260, fill: 'none' });
                    });
                } else {
                    anim(fe, fall.concat([{ offset: 1, transform: `translate(${x - sway}px, ${H + size}px) rotate(${-40 + i * 7}deg)`, opacity: 0.2 }]), { duration: 2600, delay: start, easing: 'linear' });
                }
            });
        },
        snih(ctx) {
            const { el, anim, fx } = ctx;
            fx.snow(true);
            anim(qs(el, '[data-cdn-lights]'), [{ transform: 'translateY(-60px)' }, { transform: 'translateY(0)' }], { duration: 500, easing: 'ease-out' });
            qsa(el, '[data-cdn-orn]').forEach((orn, i) => anim(orn, [
                { transform: 'translateY(-105%) rotate(0deg)', easing: 'cubic-bezier(.3,0,.6,1)' }, { transform: 'translateY(3%) rotate(8deg)', offset: 0.4, easing: 'ease-in-out' },
                { transform: 'translateY(0) rotate(-6deg)', offset: 0.58, easing: 'ease-in-out' }, { transform: 'translateY(0) rotate(3.5deg)', offset: 0.74, easing: 'ease-in-out' },
                { transform: 'translateY(0) rotate(-1.5deg)', offset: 0.88, easing: 'ease-in-out' }, { transform: 'translateY(0) rotate(0deg)' },
            ], { duration: 2300, delay: 250 + i * 170, easing: 'linear' }));
            anim(qs(el, '[data-cdn-drift]'), [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 700, delay: 150, easing: 'ease-out' });
        },
        padaky(ctx) {
            const { el, anim } = ctx;
            anim(qs(el, '[data-cdn-sun]'), [{ transform: 'translateY(60%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 1100, easing: 'ease-out' });
            anim(qs(el, '.cdn-forest'), [{ transform: 'translateY(30%)' }, { transform: 'translateY(0)' }], { duration: 700, easing: 'ease-out' });
            anim(qs(el, '[data-cdn-meadow]'), [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 650, delay: 120, easing: 'ease-out' });
            anim(qs(el, '.cdn-pd-cloud-l'), [{ transform: 'translateX(-70vw)' }, { transform: 'translateX(0)' }], { duration: 1400, delay: 100, easing: 'cubic-bezier(.2,.8,.3,1)' });
            anim(qs(el, '.cdn-pd-cloud-r'), [{ transform: 'translateX(70vw)' }, { transform: 'translateX(0)' }], { duration: 1400, delay: 400, easing: 'cubic-bezier(.2,.8,.3,1)' });
        },
        vajicka(ctx) {
            const { el, H, anim } = ctx;
            anim(qs(el, '[data-cdn-sun]'), [{ transform: 'translateY(40px) scale(.6)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 900, easing: 'ease-out' });
            anim(qs(el, '[data-cdn-hill]'), [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 650, easing: 'ease-out' });
            const order = [2, 0, 4, 1, 3];
            qsa(el, '[data-cdn-egg]').forEach((egg, i) => {
                const delay = 380 + order.indexOf(i) * 220;
                anim(egg, [
                    { offset: 0, transform: `translateY(${-H * 0.85}px) rotate(${i % 2 ? 24 : -24}deg)`, easing: 'cubic-bezier(.5,0,.9,.5)' },
                    { offset: 0.6, transform: 'translateY(0) rotate(3deg) scale(1.1, .86)', easing: 'ease-out' },
                    { offset: 0.8, transform: 'translateY(-16%) rotate(-3deg) scale(.96, 1.04)', easing: 'ease-in' },
                    { offset: 1, transform: 'translateY(0) rotate(0deg) scale(1)' },
                ], { duration: 1000, delay, easing: 'linear' });
                anim(egg, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-11deg)', offset: 0.25 }, { transform: 'rotate(9deg)', offset: 0.55 }, { transform: 'rotate(-4deg)', offset: 0.8 }, { transform: 'rotate(0deg)' }], { duration: 640, delay: 2650 + i * 90, fill: 'none' });
            });
            qsa(el, '.cdn-flowers i').forEach((fl, i) => anim(fl, [{ transform: 'scale(0)' }, { transform: 'scale(1.25)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: 420, delay: 1700 + i * 90, easing: 'ease-out' }));
        },
    };
    // Ohňostroj nad Sovím lesem: rakety z lesa, na Silvestra zlato a stříbro, zlaté vrby a velké finále
    function fireworks(ctx, silvestr) {
        const { el, H, anim, at, fx } = ctx;
        const forest = qs(el, '.cdn-forest');
        anim(forest, [{ transform: 'translateY(30%)' }, { transform: 'translateY(0)' }], { duration: 700, easing: 'ease-out' });
        anim(qs(el, '[data-cdn-moon]'), [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 900, easing: 'ease-out' });
        const pals = PALETTES[silvestr ? 'ohnostroj-silvestr' : 'ohnostroj'];
        const top = forest ? box(forest).y - box(forest).h * 0.15 : H * 0.8;
        // Odpaly (ms); na Silvestra po rozjezdu velké finále: tři velké rakety naráz a dvě vrby po nich
        const FINALE = 2700;
        const times = silvestr ? [100, 380, 650, 900, 1150, 1400, 1650, 1900, 2150, 2400, FINALE, FINALE, FINALE, FINALE + 250, FINALE + 250] : [100, 420, 700, 1000, 1250, 1500, 1800, 2050, 2350, 2600, 2900, 3150];
        let finaleI = 0;
        times.forEach((t, i) => at(t, () => {
            const finale = silvestr && t >= FINALE;
            const x = fx.W * (finale ? [0.5, 0.2, 0.8, 0.33, 0.67][finaleI % 5] : 0.14 + ((i * 37) % 72) / 100);
            if (finale) finaleI += 1;
            fx.rocket(x, top, fx.H * (finale ? rand(0.1, 0.22) : rand(0.1, 0.38)), pals[i % pals.length], { willow: silvestr && (i % 3 === 1 || t > FINALE), big: finale && t === FINALE });
        }));
    }

    // ----- Okno oslavy -----
    let current = null;
    const reduceMedia = () => Boolean(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const today = () => {
        try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { return isoUtc(Date.now()); }
    };
    const play = (opts = {}) => new Promise((resolve) => {
        if (typeof document === 'undefined') { resolve(''); return; }
        if (current) current.close();
        const creatures = usable(opts.creatures);
        let kind = KINDS.includes(opts.kind) ? opts.kind : FALLBACK;
        if (kind === 'pruvod' && !creatures.length) kind = FALLBACK;
        const D = darky();
        if (kind === 'padaky' && !D) kind = FALLBACK;
        const still = Boolean(opts.reduced) || reduceMedia();
        const day = parseDay(opts.day) ? opts.day : today();
        // Věta místo „Odměny se ukládají po přihlášení.“ (třeba přihlášený hráč bez spojení)
        const note = typeof opts.note === 'string' && opts.note.trim() ? opts.note.trim() : '';
        const items = D && GIFT_KINDS.includes(kind) ? D.contents(opts.reward, { kind, day, note }) : null;
        const host = opts.root && opts.root.appendChild ? opts.root : document.body;
        const Nest = root.MudrlantNest;
        const el = document.createElement('div');
        el.className = `cdn cdn-k-${kind} cdn-wait`;
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-labelledby', 'cdn-title');
        el.setAttribute('aria-label', TITLE);
        el.tabIndex = -1;
        el.dataset.cdnKind = kind;
        el.dataset.cdnPhase = 'anim';
        if (still) el.dataset.cdnStill = '1';
        el.innerHTML = `<div class="cdn-bg" aria-hidden="true"></div>
            <div class="cdn-scene" aria-hidden="true">${sceneHtml(kind, creatures, opts.reward, Nest)}</div>
            <canvas class="cdn-fx" aria-hidden="true"></canvas>
            ${items ? D.playHtml(items, { esc, img }) : ''}
            ${cardHtml(kind, opts.reward, day, note)}`;
        const o = { el, kind, timers: [], anims: [], back: document.activeElement, done: false };
        const later = (ms, fn) => { o.timers.push(setTimeout(fn, ms)); };
        const anim = (node, frames, options) => {
            if (!node || !node.animate) return null;
            const a = node.animate(frames, Object.assign({ fill: 'both', easing: 'ease-out' }, options));
            o.anims.push(a);
            return a;
        };
        const fx = makeFx(qs(el, '.cdn-fx'));
        // Zvuky: dárek přilétá (s kartou, dárky na padácích se začátkem letu) jednou, výbuchy ohňostroje nejvýš jeden za BOOM_MS
        const sound = opts.sound || null;
        let cheered = false;
        const cheer = () => { if (sound && !cheered) { cheered = true; sound.play('den-oslava'); } };
        let boomAt = 0;
        fx.onBurst = () => { const now = Date.now(); if (sound && PALETTES[kind] && now - boomAt >= BOOM_MS) { boomAt = now; sound.play('pulnoc-ohnostroj'); } };
        // Tvor bez obrázku v barvě: původní barva; bez obrázku vůbec zmizí z průvodu
        qsa(el, '[data-cdn-fallback]').forEach((im) => im.addEventListener('error', () => {
            const alt = im.dataset.cdnFallback;
            if (alt && im.getAttribute('src') !== alt) im.setAttribute('src', alt);
            else { const cr = im.closest('[data-cdn-cr]'); if (cr) cr.hidden = true; }
        }));
        const card = qs(el, '[data-cdn-card]');
        const button = qs(el, '[data-cdn-close]');
        const focus = (node) => { try { node.focus({ preventScroll: true }); } catch (e) { /* bez fokusu */ } };
        const showCard = (skipped) => {
            if (o.done || el.dataset.cdnPhase === 'card') return;
            o.timers.forEach(t => clearTimeout(t));
            o.timers = [];
            el.classList.remove('cdn-flying');
            el.dataset.cdnPhase = 'card';
            cheer();
            // Počítadlo peříček (duha, dárky) ukáže celou odměnu, i když se oslava přeskočila
            const total = feathersOf(opts.reward);
            qsa(el, '[data-cdn-count], [data-cdn-tray-count]').forEach((count) => { if (total) count.textContent = `+${total}`; });
            focus(button);
            if (still) return;
            // Karta vyroste z dopisu (dopis), jinak vyskočí; konfety (u ohňostroje velký výbuch nad kartou)
            const c = box(card);
            const letter = kind === 'dopis' ? qs(el, '[data-cdn-letter]') : null;
            const from = letter && !skipped ? box(letter) : null;
            anim(card, from
                ? [{ transform: `translate(${from.x - c.x}px, ${from.y - c.y}px) scale(${Math.max(0.2, from.w / c.w)})`, opacity: 0.4 }, { transform: 'translate(0, 0) scale(1.04)', opacity: 1, offset: 0.75 }, { transform: 'translate(0, 0) scale(1)', opacity: 1 }]
                : [{ transform: 'translateY(18px) scale(.86)', opacity: 0 }, { transform: 'translateY(0) scale(1.03)', opacity: 1, offset: 0.7 }, { transform: 'translateY(0) scale(1)', opacity: 1 }],
            { duration: from ? 520 : 380, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
            if (letter) anim(letter, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
            if (PALETTES[kind]) {
                const pals = PALETTES[kind];
                [0, 350, 700].forEach((t, i) => later(t, () => fx.burst(fx.W * [0.25, 0.75, 0.5][i], Math.max(60, c.y - c.h / 2 - 70 + i * 10), pals[(i + 2) % pals.length], { big: true })));
                [1500, 2700, 3900].forEach((t, i) => later(t, () => fx.rocket(fx.W * [0.2, 0.8, 0.45][i], fx.H * 0.86, Math.max(50, c.y - c.h / 2 - rand(40, 110)), pals[i % pals.length], { willow: kind === 'ohnostroj-silvestr' && i === 1 })));
            } else {
                fx.confetti(c.x, c.y - c.h / 2 + 20, CONFETTI[kind] || CONFETTI.dopis);
            }
            later(FX_TAIL, () => fx.snow(false));
        };
        // Dárky na padácích (sníh, padáky): karta až po rozbalení všech dárků
        const gifts = items ? D.create({ el, items, still, anim, later, fx, h: { esc, img }, focus, closed: () => o.done || current !== o, colors: CONFETTI[kind] || CONFETTI.dopis, onAllOpen: () => showCard(false) }) : null;
        // Přeskočení: všechno doběhne do klidové polohy; dárky rovnou dosednou a lákají ke klepnutí, jinak hned karta
        const skip = (byKey) => {
            if (el.dataset.cdnPhase !== 'anim') return;
            o.anims.forEach((a) => { try { a.finish(); } catch (e) { a.cancel(); } });
            if (gifts) { o.timers.forEach(t => clearTimeout(t)); o.timers = []; gifts.land(byKey === true); return; }
            showCard(true);
        };
        const onKey = (event) => {
            if (current !== o) return;
            if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); o.close(); return; }
            const phase = el.dataset.cdnPhase;
            if (event.key === 'Tab') {
                // Fokus z okna neuteče: na kartě Hurá, u dárků nerozbalené dárky a Rozbalit vše
                event.preventDefault();
                if (phase === 'card') { focus(button); return; }
                const list = phase === 'gifts' && gifts ? gifts.focusables() : [];
                if (!list.length) { focus(el); return; }
                const at = list.indexOf(document.activeElement);
                focus(list[event.shiftKey ? (at <= 0 ? list.length - 1 : at - 1) : (at + 1) % list.length]);
                return;
            }
            if ((event.key === 'Enter' || event.key === ' ') && phase === 'anim') { event.preventDefault(); skip(true); }
        };
        const onResize = () => fx.size();
        o.close = () => {
            if (o.done) return;
            o.done = true;
            o.timers.forEach(t => clearTimeout(t));
            document.removeEventListener('keydown', onKey, true);
            root.removeEventListener('resize', onResize);
            if (current === o) current = null;
            const finish = () => {
                fx.stop();
                o.anims.forEach((a) => { try { a.cancel(); } catch (e) { /* už skončila */ } });
                el.remove();
                if (o.back && o.back.focus && document.contains(o.back)) focus(o.back);
                resolve(kind);
            };
            if (still || !el.animate) { finish(); return; }
            const out = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
            out.onfinish = finish;
            setTimeout(finish, 400);
        };
        el.addEventListener('click', (event) => {
            if (event.target.closest('[data-cdn-close]')) { o.close(); return; }
            const phase = el.dataset.cdnPhase;
            if (phase === 'anim') { skip(); return; }
            if (phase !== 'gifts' || !gifts) return;
            const gift = event.target.closest('[data-cdn-gift]');
            // Klepnutí z klávesnice (Enter, mezerník na tlačítku) má detail 0: fokus pak přejde na další dárek
            if (gift) gifts.open(Number(gift.dataset.cdnGift), event.detail === 0);
            else if (event.target.closest('[data-cdn-all]')) gifts.openAll();
        });
        document.addEventListener('keydown', onKey, true);
        root.addEventListener('resize', onResize);
        host.appendChild(el);
        current = o;
        focus(el);
        fx.size();
        const ctx = { el, W: root.innerWidth || fx.W, H: root.innerHeight || fx.H, anim, at: later, fx, reward: opts.reward, kind };
        // Pozadí se ukáže hned, scéna až s načtenými obrázky (nejdéle 1,2 s), aby Mudrlant nebo obálka nepřiletěli prázdní
        if (!still && el.animate) anim(qs(el, '.cdn-bg'), [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
        const start = () => {
            if (o.done || current !== o) return;
            el.classList.remove('cdn-wait');
            if (still || !el.animate) {
                if (still) fx.still(kind);
                if (gifts) { cheer(); gifts.ready(); } else showCard(true);
                return;
            }
            // Přeskočeno ještě před začátkem: scéna zůstane v klidové poloze
            if (el.dataset.cdnPhase !== 'anim') return;
            const run = RUN[kind];
            if (run) run(ctx);
            if (gifts) { cheer(); gifts.fall(); } else later(CARD_AT[kind] || 3800, () => showCard(false));
        };
        // Začne se po načtení všech obrázků scény, nebo po pojistce 1,2 s (podruhé už nic)
        let started = false;
        const begin = () => { if (started) return; started = true; start(); };
        const pics = qsa(el, '.cdn-scene img, .cdn-play img').filter(im => !im.complete);
        if (still || !pics.length) { begin(); return; }
        let left = pics.length;
        const one = () => { left -= 1; if (left <= 0) begin(); };
        pics.forEach((im) => { im.addEventListener('load', one, { once: true }); im.addEventListener('error', one, { once: true }); });
        later(1200, begin);
    });
    const close = () => { if (current) current.close(); };

    return { KINDS, REGULAR, HOLIDAYS, GIFT_KINDS, FALLBACK, CARD_AT, TITLE, TEXT, GUEST, KICKER, rewards, feathersOf, easter, easterMonday, holidayKind, newYearOf, pick, usable, creatureArt, rewardText, rewardHtml, cardHtml, sceneHtml, images, preload, play, close, isOpen: () => Boolean(current) };
});

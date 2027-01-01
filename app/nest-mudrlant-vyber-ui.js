// Hnízdo: skládačka Od Mudrlanta z obrázků (docs/sovicka/34b-mudrlant.md a 53-karta-v-dospelosti.md), část okna nest-mudrlant-ui.js.
// Dlaždice s obrázkem jdou podle cesty tvora: nahoře to, co hráč dostane hned (vejce, kdo se z něj vylíhne, fáze, barva, karta, póza,
// jméno), dole v rámečku Až tvor dospěje jeho barva, karta a póza na ní, které hráč předem nevidí. Klepnutí na dlaždici otevře v témže okně výběr
// z obrázků (vejce po skupinách s barvou z koleček, druhy s hledáním, barvy na dospělém tvorovi, karty po vzácnostech jako skutečné karty,
// pózy, fáze, balíčky karet podle obalu), první je vždy Náhodná (u druhu Podle vejce, u karty tvora Bez karty). Mřížky jsou společné s oknem
// Vývojář (nest-mrizka-ui.js). Obsah skládá Nest.mudrlantBuild; tady je jen formulář (apply a cleanForm jsou čisté funkce, hlídá
// tests/nest-mudrlant-vyber-ui.test.js) a HTML. Obsluhu klepnutí má nest-mudrlant-ui.js. Žádné inline styly (CSP).
(function (root, factory) {
    const api = factory(typeof module === 'object' && module.exports ? require('./nest-mrizka-ui.js') : root.MudrlantNestMrizkaUi);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestMudrlantVyberUi = api;
})(typeof self !== 'undefined' ? self : this, (Mrizka) => {
    'use strict';
    // Póza karty v jednom výběru: oči (e) nebo moment (a), jako Cards.cleanPose
    const POSES = [['', 'Bez pózy'], ['m', 'Mrknutí'], ['z', 'Zavřené oči'], ['k', 'Křídla'], ['s', 'Šťastné oči'], ['v', 'Velké oči']];
    // Jednorožec nemá křídla, stejná póza u něj zvedne nohu
    const poseText = (Nest, id, text, sp) => (id === 'k' && Nest.hasLeg(sp) ? 'Zvednutá noha' : text);
    const poseOf = (id) => (id === 'm' || id === 'z' ? { e: id } : ['k', 's', 'v'].includes(id) ? { a: id } : {});
    // Póza karty v dospělosti (form.dp, schéma 120, oddíl 143): null = náhodná jako ve hře, jinak { e, a, f, z, t } jako Cards.cleanPose
    // ({} = obyčejná). Volí se po částech: oči, křídla (jednorožec noha) a tři přepínače. Šťastné a velké oči jsou ve hře místo křídel
    // (obojí je a), proto se s nimi vylučují, a tak u nich nevznikne póza, kterou by hráč jinak dostat nemohl.
    const POSE_EYES = [['', 'Otevřené'], ['m', 'Mrknutí'], ['z', 'Zavřené'], ['s', 'Šťastné'], ['v', 'Velké']];
    const POSE_MORE = [['f', 'Zrcadlově'], ['z', 'Větší'], ['t', 'Náklon']];
    const isPose = (dp) => Boolean(dp) && typeof dp === 'object';
    const poseEyes = (dp) => (dp.a === 's' || dp.a === 'v' ? dp.a : dp.e || '');
    // id: '' = náhodná, 'o:<oči>', 'k:1' či 'k:0' (křídla), 'f', 'z', 't' (přepne)
    const poseSet = (dp, id) => {
        if (!id) return null;
        const o = isPose(dp) ? { ...dp } : {};
        const [part, value] = String(id).split(':');
        if (part === 'o') {
            delete o.e;
            if (o.a !== 'k' || value === 's' || value === 'v') delete o.a;
            if (value === 's' || value === 'v') o.a = value; else if (value) o.e = value;
        } else if (part === 'k') { if (value === '1') o.a = 'k'; else if (o.a === 'k') delete o.a; } else if (o[part]) delete o[part]; else o[part] = 1;
        return o;
    };
    const poseId = (dp) => (isPose(dp) ? Object.entries(dp).map(pair => pair.join(':')).sort().join(',') || 'obycejna' : '');
    // Slovy: „Mrknutí, roztažená křídla, zrcadlově“, {} „Obyčejná“, null „Náhodná“
    const poseWords = (Nest, dp, sp) => {
        if (!isPose(dp)) return 'Náhodná';
        const eyes = { m: 'mrknutí', z: 'zavřené oči', s: 'šťastné oči', v: 'velké oči' }[poseEyes(dp)];
        const parts = [eyes, dp.a === 'k' ? (Nest.hasLeg(sp) ? 'zvednutá noha' : 'roztažená křídla') : '', dp.f ? 'zrcadlově' : '', dp.z ? 'větší' : '', dp.t ? 'náklon' : ''].filter(Boolean);
        const text = parts.join(', ') || 'obyčejná';
        return text[0].toUpperCase() + text.slice(1);
    };
    const CLS_LABEL = { bezne: 'Běžné', vzacne: 'Vzácné', super: 'Super vzácné', season: 'Sváteční', legend: 'Legendární' };
    // Nátěr skutečného vejce druhu (Nest.MUDRLANT_PAINTS): kdo a kdy ho vybere
    const PAINTS = [['hrac', 'Hráč si vybere sám'], ['prirodni', 'Přírodní'], ['nater', 'Náhodný nátěr']];
    const PAINT_SUB = { hrac: 'nátěr vybere hráč', prirodni: 'přírodní', nater: 'náhodný nátěr' };
    // Záložky výběru vejce, ve stejném pořadí jako v okně Vývojář, nabarvená (starší typ) až poslední
    const EGG_TABS = [['real', 'Skutečná vejce'], ['super', 'Super a legendární'], ['season', 'Sváteční'], ['paint', 'Nabarvená']];
    const TITLES = {
        egg: 'Vyber vejce', sp: 'Vyber druh', ac: 'Barva v dospělosti', dk: 'Karta v dospělosti', dp: 'Póza karty v dospělosti', col: 'Barva tvora', card: 'Karta', pose: 'Póza karty', phase: 'Fáze tvora', pt: 'Balíček karet', pom: 'Vyber pomůcku', odds: 'Šance v balíčku'
    };

    // Druh ve formuláři: nabarvené vejce má svůj (esp, '' = Podle vejce), ostatní vždy hotový druh (sp)
    const spFor = (Nest, form, kind) => (kind === 'egg' ? (Nest.isReadySp(form.esp) ? form.esp : '') : Nest.isReadySp(form.sp) ? form.sp : Nest.READY_IDS[0]);
    const adultSp = (Nest, form, kind) => Nest.mudrlantAdultSp({ ...form, kind, sp: spFor(Nest, form, kind) });
    const adultCols = (Nest, sp) => (sp && Nest.hasColors(sp) ? Nest.colorsFor(sp) : []);
    // Skutečné vejce: nátěr drží zvlášť (nat = { s, ec }), ať se nepřepíše tvar a barva nabarveného vejce
    const natOf = (form) => (form.nat && form.nat.s ? form.nat : {});
    const eggTabOf = (Nest, form) => (Nest.REAL_IDS.includes(form.re) ? 'real' : !(Nest.EGG_SHAPES[form.s] || {}).sp ? 'paint' : Nest.EGG_SHAPES[form.s].season ? 'season' : 'super');
    const pomOf = (Nest, form) => (Nest.isPomucka(form.pom) ? form.pom : Nest.POMUCKA_IDS[0]);
    // Po změně druhu či vejce nezůstane barva ani póza, kterou nový tvor nemá (styl karty umí každý druh)
    const cleanForm = (Nest, form, kind) => {
        const f = { ...form };
        if ((kind === 'egg' || kind === 'mlady') && f.ac && !adultCols(Nest, adultSp(Nest, f, kind)).includes(f.ac)) f.ac = '';
        if ((kind === 'egg' || kind === 'mlady') && isPose(f.dp) && f.dp.a === 'k') {
            const grown = adultSp(Nest, f, kind);
            if (grown && !Nest.wingArt(grown, 5)) { f.dp = { ...f.dp }; delete f.dp.a; }
        }
        if (kind !== 'egg') {
            const sp = spFor(Nest, f, kind);
            if (!Nest.colorsFor(sp).includes(f.col)) f.col = 'puvodni';
            if (!f.card && kind !== 'karta') f.pose = '';
            if (f.pose === 'k' && !Nest.wingArt(sp, 5)) f.pose = '';
        }
        // Pomůcka: počet nejvýš tolik, kolik jich hráč může mít naráz
        if (kind === 'pomucka') { f.pom = pomOf(Nest, f); f.pn = Math.max(1, Math.min(Nest.POMUCKY[f.pom].max, Math.floor(Number(f.pn)) || 1)); }
        return f;
    };
    // Vybraná hodnota do formuláře: what = dlaždice (klíče TITLES), ec (barva vejce) nebo nt (nátěr); id z mřížky (vejce 'real:<druh>'
    // nebo tvar). Náhodný nátěr se hned vylosuje a další klepnutí vylosuje jiný.
    const apply = (Nest, form, kind, what, id, rnd = Math.random) => {
        const f = { ...form };
        if (what === 'egg') {
            const real = String(id).startsWith('real:') ? String(id).slice(5) : '';
            if (real) { if (real !== f.re || !natOf(f).s) f.nat = Nest.mudrlantPaint(real, rnd); f.re = real; } else { f.re = ''; f.s = id; }
        } else if (what === 'nt') {
            f.nt = id;
            const was = JSON.stringify(natOf(f));
            for (let tries = 0; id === 'nater' && tries < 9 && (!tries || JSON.stringify(f.nat) === was); tries++) f.nat = Nest.mudrlantPaint(f.re, rnd);
        } else if (what === 'dp') f.dp = poseSet(f.dp, id);
        else f[what === 'sp' && kind === 'egg' ? 'esp' : what] = what === 'phase' ? Math.max(1, Math.min(4, Number(id) || 1)) : id;
        return cleanForm(Nest, f, kind);
    };
    // Formulář z obsahu vystavené nabídky (Nest.mudrlantForm): bez re je to nabarvené či super vejce
    const fromOffer = (form, f) => ({ ...form, dp: null, re: '', nt: 'hrac', nat: f.re ? { s: f.s, ec: f.ec } : {}, ...f, ...(f.re ? { s: form.s, ec: form.ec } : {}), ...(f.kind === 'egg' ? { sp: form.sp, esp: f.sp || '' } : {}) });

    // ctx = { BalickyUi, Card, eggImg, esc, img, INPUT, KartaUi, Nest, thumb, today }
    const create = (ctx) => {
        const { BalickyUi, Card, eggImg, esc, img, INPUT, KartaUi, Nest, thumb, today } = ctx;
        const H = { field: INPUT, title: 'hn-ink-2 mb-1 px-0.5 text-[11px] font-black uppercase tracking-wide', hint: 'hn-ink-2 px-1 text-[11.5px] font-semibold leading-snug' };
        const mrizka = Mrizka.create({ eggImg: eggImg || (() => ''), esc, h: H, Nest });
        const styleName = (s) => (Card && Card.CARD_STYLES && Card.CARD_STYLES[s] ? Card.CARD_STYLES[s].name : s);
        const tierName = (s) => Nest.Cards.tierName(Nest.Cards.tierOf(s));
        const short = (sp) => (Nest.SPECIES[sp] ? Nest.SPECIES[sp].short : '');
        const lower = (text) => String(text).toLowerCase();

        // ----- Obsah z formuláře: buildAs(form, kind) = { kind, payload } pro server; creature = tvor či vejce k nakreslení -----
        const buildAs = (form, kind) => {
            const f = cleanForm(Nest, form, kind);
            return Nest.mudrlantBuild({ ...f, ...(kind === 'egg' && f.re ? natOf(f) : {}), re: kind === 'egg' ? f.re : '', kind, sp: spFor(Nest, f, kind), pose: poseOf(f.pose) }, today());
        };
        const creature = (form, kind) => { const b = buildAs(form, kind); const v = b && Nest.marketView(b.payload, b.kind); return v ? v.c : null; };
        const pet = (sp, col = 'puvodni') => creature({ sp, col, card: '', name: '', pose: '' }, 'tvor');
        const lazyThumb = (c, cls) => (c ? thumb(c, cls).replace(/<img /g, '<img loading="lazy" ') : '');

        // ----- Karta: skutečná karta (nest-burza-karta-ui.js); open = velký náhled s vodoznakem Náhled, klepnutím se zvětší, jinak jen obrázek
        // v dlaždici (bez vodoznaku, na malé kartě by zakryl to, co se vybírá) -----
        const cardKey = (card) => `nahled|${card.sp}|${card.s}|${card.c || ''}|${card.o ? Object.entries(card.o).join(',') : ''}`;
        const cardPic = (card, cls, open = false, still = false) => (KartaUi
            ? KartaUi.thumb({ key: `${cardKey(card)}${open ? '|velka' : ''}`, card, mark: open ? 'nahled' : '' }, cls, { open, still, label: `${short(card.sp)}, ${styleName(card.s)}`, attrs: `data-mudr-card="${esc(card.s)}"` })
            : `<span data-mudr-card="${esc(card.s)}" class="hn-mcard hn-tier-${esc(Nest.Cards.tierOf(card.s))} ${cls} relative flex shrink-0 items-end justify-center overflow-hidden rounded-md" aria-hidden="true">${img(Nest.owlArt(card.c && card.c !== 'puvodni' ? `${card.sp}~${card.c}` : card.sp, 5), 'h-[84%] w-[94%] object-contain')}</span>`);
        // Karta, kterou dlaždice či mřížka ukazuje: dk = karta v dospělosti (barva dospělého a póza dp, náhodná se neukazuje), card = karta hned. Vejce, které svůj
        // druh teprve vylosuje, nemá koho na kartě ukázat: zastoupí ho první sova
        const cardOf = (form, kind, what, s, pose = form.pose) => {
            const grown = what === 'dk';
            const sp = grown ? adultSp(Nest, form, kind) || Nest.READY_IDS[0] : spFor(Nest, form, kind);
            const col = grown ? form.ac : kind === 'mlady' ? '' : form.col;
            const o = grown ? (isPose(form.dp) ? form.dp : {}) : poseOf(pose);
            return { sp, s, ...(col && col !== 'puvodni' && Nest.colorsFor(sp).includes(col) ? { c: col } : {}), ...(Object.keys(o).length ? { o } : {}) };
        };

        // ----- Dlaždice skládačky: obrázek, popisek (co to je), hodnota a podrobnost; off = určené něčím jiným (klepnout nejde) -----
        const icon = (name) => `<i data-lucide="${name}" class="h-6 w-6 opacity-70"></i>`;
        const slot = (what, o) => `<button type="button" data-mudr-slot="${what}" data-mudr-value="${esc(o.id)}" ${o.off ? 'disabled ' : ''}aria-label="${esc(`${o.label}: ${o.value}${o.sub ? `, ${o.sub}` : ''}`)}" class="hn-slot hn-panel ${o.off ? 'hn-slot-off' : ''}"><span class="hn-slot-pic" aria-hidden="true">${o.pic}</span><span class="min-w-0 flex-1"><span class="hn-slot-label">${esc(o.label)}${o.off ? '' : '<i data-lucide="chevron-right" class="hn-slot-go"></i>'}</span><span class="hn-slot-value">${esc(o.value)}</span>${o.sub ? `<span class="hn-slot-sub">${esc(o.sub)}</span>` : ''}</span></button>`;
        const FULL = 'absolute inset-0 h-full w-full';
        const eggSlot = (form) => {
            const c = creature(form, 'egg');
            const tab = eggTabOf(Nest, form);
            const rarity = CLS_LABEL[Nest.marketClass(c)] || '';
            const sub = tab === 'real' ? `${rarity}, ${PAINT_SUB[form.nt] || PAINT_SUB.hrac}` : tab === 'paint' ? `${rarity}, ${lower(Nest.eggLookName(form.s))}` : rarity;
            return slot('egg', { id: form.re ? `real:${form.re}` : form.s, label: 'Vejce', value: tab === 'real' ? short(form.re) : tab === 'paint' ? Nest.EGG_COLORS[form.ec] : Nest.eggName(c), sub, pic: thumb(c, FULL) });
        };
        const spSlot = (form, kind) => {
            const fixed = kind === 'egg' ? form.re || (Nest.EGG_SHAPES[form.s] || {}).sp || '' : '';
            const sp = fixed || spFor(Nest, form, kind);
            if (!sp) return slot('sp', { id: '', label: 'Vylíhne se', value: 'Podle vejce', sub: 'rozhodne líhnutí', pic: icon('dices') });
            return slot('sp', { id: sp, off: Boolean(fixed), label: kind === 'egg' ? 'Vylíhne se' : 'Druh', value: short(sp), sub: fixed ? 'určuje vejce' : '', pic: thumb(pet(sp), FULL) });
        };
        const colSlot = (form, kind) => {
            const sp = spFor(Nest, form, kind);
            const cols = Nest.colorsFor(sp);
            const col = cols.includes(form.col) ? form.col : 'puvodni';
            return slot('col', { id: col, off: cols.length < 2, label: 'Barva', value: Nest.COLORS[col].name, sub: cols.length < 2 ? 'jiná není' : Nest.COLOR_TIERS[Nest.COLORS[col].tier] || '', pic: thumb(pet(sp, col), FULL) });
        };
        const acSlot = (form, kind) => {
            const sp = adultSp(Nest, form, kind);
            const cols = adultCols(Nest, sp);
            if (!sp) return slot('ac', { id: '', off: true, label: 'Barva', value: 'Náhodná', sub: 'nejdřív vyber druh', pic: icon('dices') });
            if (cols.length < 2) return slot('ac', { id: '', off: true, label: 'Barva', value: 'Původní', sub: 'jiná není', pic: thumb(pet(sp), FULL) });
            const col = cols.includes(form.ac) ? form.ac : '';
            return slot('ac', { id: col, label: 'Barva', value: col ? Nest.COLORS[col].name : 'Náhodná', sub: col ? Nest.COLOR_TIERS[Nest.COLORS[col].tier] || '' : 'jako ve hře', pic: col ? thumb(pet(sp, col), FULL) : icon('dices') });
        };
        const cardSlot = (form, kind, what) => {
            const s = Nest.Cards.isCardStyle(form[what]) ? form[what] : kind === 'karta' ? Nest.Cards.STYLE_IDS[0] : '';
            const label = what === 'dk' ? 'Karta' : kind === 'karta' ? 'Styl karty' : kind === 'mlady' ? 'Karta hned' : 'Karta';
            return slot(what, { id: s, label, value: s ? styleName(s) : what === 'dk' ? 'Náhodná' : 'Bez karty', sub: s ? lower(tierName(s)) : what === 'dk' ? 'jako ve hře' : '', pic: s ? cardPic(cardOf(form, kind, what, s), 'hn-slot-card') : icon(what === 'dk' ? 'dices' : 'x') });
        };
        const poseSlot = (form, kind) => {
            const has = kind === 'karta' || Nest.Cards.isCardStyle(form.card);
            const p = POSES.find(([id]) => id === form.pose) || POSES[0];
            const s = Nest.Cards.isCardStyle(form.card) ? form.card : Nest.Cards.STYLE_IDS[0];
            return slot('pose', { id: has ? p[0] : '', off: !has, label: 'Póza karty', value: has ? p[1] : 'Bez pózy', sub: has ? '' : 'nejdřív vyber kartu', pic: has ? cardPic(cardOf(form, kind, 'card', s, p[0]), 'hn-slot-card') : icon('x') });
        };
        // Póza karty v dospělosti: řádek přes celou šířku pod barvou a kartou. Mladý tvor, který má kartu hned i s pózou, si ji nechá i
        // v dospělosti, když se tu nic nevybere
        const samePose = (form, kind) => kind === 'mlady' && Nest.Cards.isCardStyle(form.card) && Boolean(form.pose);
        const adultPoseText = (form, kind) => (!isPose(form.dp) && samePose(form, kind) ? 'Stejná jako na kartě hned' : poseWords(Nest, form.dp, adultSp(Nest, form, kind)));
        const adultPoseSlot = (form, kind) => {
            const text = adultPoseText(form, kind);
            return `<button type="button" data-mudr-slot="dp" data-mudr-value="${esc(poseId(form.dp))}" aria-label="${esc(`Póza karty: ${text}`)}" class="hn-slot hn-panel hn-slot-wide hn-slot-row col-span-2"><span class="min-w-0 flex-1"><span class="hn-slot-label shrink-0">Póza karty</span><span class="hn-slot-value min-w-0 flex-1">${esc(text)}</span><i data-lucide="chevron-right" class="hn-slot-go hn-ink-2"></i></span></button>`;
        };
        const phaseSlot = (form) => {
            const sp = spFor(Nest, form, 'mlady');
            return slot('phase', { id: form.phase, label: 'Fáze', value: Nest.phaseNames(sp)[form.phase], sub: `${form.phase} z 5`, pic: thumb(creature(form, 'mlady'), FULL) });
        };
        const nameSlot = (form, wide = false) => `<label class="hn-slot hn-panel ${wide ? 'hn-slot-wide col-span-2' : 'hn-slot-field'}"><span class="min-w-0 flex-1"><span class="hn-slot-label">Jméno</span><input id="mudr-name" data-mudr-field="name" maxlength="16" autocomplete="off" value="${esc(form.name)}" placeholder="Dá mu hráč" aria-label="Jméno (nepovinné)" class="${INPUT} w-full"></span></label>`;
        // Ochrana série či pomůcka (nest-pomucky.js) a kolik jich hráč dostane (nejvýš, kolik jich může mít naráz)
        const pomPic = (id) => img(Nest.pomuckaArt(id), 'h-full w-full object-contain');
        const pomHtml = (raw) => {
            const form = cleanForm(Nest, raw, 'pomucka');
            const { name, max, what } = Nest.POMUCKY[form.pom];
            const count = max > 1 ? mrizka.radio('data-mudr-pn', Array.from({ length: max }, (x, n) => [String(n + 1), `${n + 1}×`]), String(form.pn), 'Počet', max > 2 ? 'grid-cols-3' : 'grid-cols-2')
                : '<span class="hn-slot-value">1×</span><span class="hn-slot-sub">víc jich mít nejde</span>';
            return section('hned', 'Hráč dostane', '', `${slot('pom', { id: form.pom, label: 'Pomůcka', value: name, sub: Nest.pomuckaGroup(form.pom), pic: pomPic(form.pom) })}<div class="hn-slot hn-panel hn-slot-field"><span class="min-w-0 flex-1"><span class="hn-slot-label">Počet</span>${count}</span></div>`)
                + `<p data-mudr-pom-hint class="${H.hint}">${esc(what)} Najednou jde mít ${max === 1 ? 'jen 1' : `nejvýš ${max}`}. Co se nevejde, počká ve schránce.</p>`;
        };
        const section = (key, title, side, body) => `<section data-mudr-group="${key}" class="hn-slots ${key === 'pozdeji' ? 'hn-slots-later' : ''}"><h3 class="hn-ink flex items-baseline justify-between gap-2 px-1 text-[11.5px] font-black leading-tight"><span>${esc(title)}</span>${side ? `<span class="hn-ink-2 text-right text-[10.5px] font-bold">${esc(side)}</span>` : ''}</h3><div class="grid grid-cols-2 gap-1">${body}</div></section>`;
        // Skládačka druhu kind: vejce, tvor (dospělý), mlady, karta. data-mudr-preview = co se posílá (obrázky v dlaždicích jsou náhled)
        const composerHtml = (form, kind) => {
            const rarity = (c) => (c ? CLS_LABEL[Nest.marketClass(c)] || '' : '');
            const later = () => section('pozdeji', 'Až tvor dospěje', 'hráč to předem neuvidí', `${acSlot(form, kind)}${cardSlot(form, kind, 'dk')}${adultPoseSlot(form, kind)}`);
            let body = '';
            if (kind === 'egg') {
                const paint = form.re ? `<div class="col-span-2">${mrizka.radio('data-mudr-paint', PAINTS, form.nt || 'hrac', 'Nátěr vejce', 'grid-cols-3')}</div>` : '';
                body = section('hned', 'Hráč dostane', '', `${eggSlot(form)}${spSlot(form, kind)}${paint}`) + later();
            } else if (kind === 'mlady') {
                body = section('hned', 'Hráč dostane', rarity(creature(form, kind)), `${spSlot(form, kind)}${phaseSlot(form)}${cardSlot(form, kind, 'card')}${nameSlot(form)}`) + later();
            } else if (kind === 'karta') {
                const card = cardOf(form, kind, 'card', Nest.Cards.isCardStyle(form.card) ? form.card : Nest.Cards.STYLE_IDS[0]);
                const color = card.c ? Nest.COLORS[card.c].name : '';
                body = `<div class="hn-panel flex items-center gap-3 rounded-2xl p-1.5">${cardPic(card, 'hn-vyber-big', true)}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">Karta: ${esc(short(card.sp))}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc([tierName(card.s), styleName(card.s), color].filter(Boolean).join(' · '))}</span><span class="hn-ink-2 block text-[11px] font-semibold leading-snug">Klepnutím kartu zvětšíš.</span></span></div>`
                    + section('hned', 'Hráč dostane do Sbírky karet', '', `${spSlot(form, kind)}${colSlot(form, kind)}${cardSlot(form, kind, 'card')}${poseSlot(form, kind)}`);
            } else if (kind === 'pomucka') body = pomHtml(form);
            else body = section('hned', 'Hráč dostane dospělého', rarity(creature(form, 'tvor')), `${spSlot(form, kind)}${colSlot(form, kind)}${cardSlot(form, kind, 'card')}${poseSlot(form, kind)}${nameSlot(form, true)}`);
            return `<div data-mudr-preview="${kind}" data-mudr-fields class="flex flex-col gap-1.5">${body}</div>`;
        };

        // ----- Výběr z obrázků (podokno): nadpis, případné přepínače, mřížka, která se posouvá uvnitř; eggTab = záložka vajec -----
        let eggTab = '';
        const optAttrs = (id) => `data-mudr-opt="${esc(id)}"`;
        const random = (label) => ({ id: '', name: label, label });
        const lead = (item, pic) => ({ title: '', items: [item], pic: () => pic, cols: 'grid-cols-1', cls: 'hn-vyber-lead' });
        const gridOf = (key, groups, pic, current, opts = {}) => mrizka.grid(`mudr-${key}`, groups, optAttrs, pic, { current, box: 'data-burza-scroll', boxCls: 'hn-burza-scroll min-h-0 flex-1', ...opts });
        const cardGrid = (form, kind, what) => {
            const none = what === 'dk' ? 'Náhodná' : kind === 'karta' ? '' : 'Bez karty';
            const current = Nest.Cards.isCardStyle(form[what]) ? form[what] : kind === 'karta' ? Nest.Cards.STYLE_IDS[0] : '';
            const groups = Nest.Cards.TIERS.map(tier => ({ title: tier.name, items: Nest.Cards.stylesIn(tier.id).map(s => ({ id: s, name: `${styleName(s)}, ${lower(tier.name)}`, label: styleName(s) })) }));
            const now = current ? cardOf(form, kind, what, current) : null;
            const guess = what === 'dk' && !adultSp(Nest, form, kind) ? 'Druh určí až líhnutí, sova na kartách je jen na ukázku.' : '';
            // Vybraná karta velká, klepnutím se zvětší a otáčí; mladý má u karty i pózu (dospělý a karta na ni mají vlastní dlaždici)
            const pose = what === 'card' && kind === 'mlady' && current ? `<select id="mudr-pose" data-mudr-field="pose" aria-label="Póza karty" class="${INPUT} hn-mudr-sel mt-1 w-full">${POSES.filter(([id]) => id !== 'k' || Nest.wingArt(spFor(Nest, form, kind), 5)).map(([id, text]) => `<option value="${id}"${id === form.pose ? ' selected' : ''}>${esc(poseText(Nest, id, text, spFor(Nest, form, kind)))}</option>`).join('')}</select>` : '';
            const head = now ? `<div data-mudr-now class="hn-panel flex shrink-0 items-center gap-3 rounded-2xl p-1.5">${cardPic(now, 'hn-vyber-big', true)}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">Teď: ${esc(styleName(current))}</span><span class="hn-ink-2 block text-[11px] font-semibold leading-snug">${esc(tierName(current))}. Klepnutím kartu zvětšíš.</span>${pose}</span></div>` : '';
            return `${head}${guess ? `<p data-mudr-guess class="${H.hint}">${esc(guess)}</p>` : ''}${gridOf(what, [...(none ? [lead(random(none), icon(what === 'dk' ? 'dices' : 'x'))] : []), ...groups], (s) => (s ? cardPic(cardOf(form, kind, what, s), 'hn-vyber-card', false, true) : ''), current, { cols: 'grid-cols-3', cls: 'hn-vyber-tall', find: 'Hledat styl karty' })}`;
        };
        const colorGrid = (form, kind, what) => {
            const sp = what === 'ac' ? adultSp(Nest, form, kind) : spFor(Nest, form, kind);
            const groups = Object.entries(Nest.COLOR_TIERS).map(([tier, name]) => ({ title: name, items: Nest.colorsFor(sp).filter(col => Nest.COLORS[col].tier === tier).map(col => ({ id: col, name: Nest.COLORS[col].name, label: Nest.COLORS[col].name })) }));
            const current = Nest.colorsFor(sp).includes(form[what]) ? form[what] : what === 'ac' ? '' : 'puvodni';
            return gridOf(what, [...(what === 'ac' ? [lead(random('Náhodná'), icon('dices'))] : []), ...groups], (col) => lazyThumb(pet(sp, col), FULL), current, { cols: 'grid-cols-3', cls: 'hn-vyber-mid' });
        };
        const eggGrid = (form) => {
            const tab = eggTab || eggTabOf(Nest, form);
            const tabs = mrizka.radio('data-mudr-egg-tab', EGG_TABS, tab, 'Jaké vejce', 'shrink-0 grid-cols-4');
            const now = form.re ? `real:${form.re}` : form.s;
            const real = Mrizka.realGroups(Nest).map(g => ({ ...g, items: g.items.map(x => ({ ...x, id: `real:${x.id}` })) }));
            const grid = tab === 'real' ? gridOf('real', real, (id) => mrizka.realPic(id.slice(5)), now, { cls: 'hn-dev-egg', find: 'Hledat druh' })
                : tab === 'super' ? gridOf('super', Mrizka.superGroups(Nest), mrizka.ownPic, now, { cls: 'hn-dev-egg', find: 'Hledat tvora nebo vejce' })
                    : tab === 'season' ? gridOf('season', Mrizka.seasonGroups(Nest), mrizka.ownPic, now, { cols: 'grid-cols-2', cls: 'hn-dev-egg' })
                        : `${mrizka.colorRow('data-mudr-ec', form.ec)}${gridOf('paint', Mrizka.paintGroups(Nest), (s) => mrizka.paintPic(s, form.ec), now, { cols: 'grid-cols-6', cls: 'hn-dev-bare' })}`;
            return `${tabs}${grid}`;
        };
        const speciesGrid = (form, kind) => gridOf('sp', [...(kind === 'egg' ? [lead(random('Podle vejce'), icon('dices'))] : []), ...Mrizka.speciesGroups(Nest)], (sp) => mrizka.lazy(Nest.owlArt(sp, 5)), spFor(Nest, form, kind), { find: 'Hledat tvora' });
        const phaseGrid = (form) => {
            const names = Nest.phaseNames(spFor(Nest, form, 'mlady'));
            return gridOf('phase', [{ title: '', items: [1, 2, 3, 4].map(n => ({ id: String(n), name: names[n], label: names[n] })) }], (n) => thumb(creature({ ...form, phase: Number(n) }, 'mlady'), FULL), String(form.phase), { cols: 'grid-cols-2', cls: 'hn-vyber-mid' });
        };
        const poseGrid = (form, kind) => {
            const s = Nest.Cards.isCardStyle(form.card) ? form.card : Nest.Cards.STYLE_IDS[0];
            const poses = POSES.filter(([id]) => id !== 'k' || Nest.wingArt(spFor(Nest, form, kind), 5));
            return gridOf('pose', [{ title: '', items: poses.map(([id, text]) => [id, poseText(Nest, id, text, spFor(Nest, form, kind))]).map(([id, name]) => ({ id, name, label: name })) }], (id) => cardPic(cardOf(form, kind, 'card', s, id), 'hn-vyber-card'), form.pose || '', { cols: 'grid-cols-3', cls: 'hn-vyber-tall' });
        };
        // Póza karty v dospělosti po částech: nahoře velká karta, která se mění s každým klepnutím, první volba Náhodná. Okno zůstává
        // otevřené (volí se víc věcí), zpátky vede Zpět
        const adultPoseGrid = (form, kind) => {
            const sp = adultSp(Nest, form, kind);
            const on = isPose(form.dp);
            const s = Nest.Cards.isCardStyle(form.dk) ? form.dk : Nest.Cards.STYLE_IDS[0];
            const wings = !sp || Boolean(Nest.wingArt(sp, 5));
            const leg = Nest.hasLeg(sp);
            const cell = (id, text, checked, role = 'radio') => `<button type="button" role="${role}" data-mudr-poza="${id}" aria-checked="${checked}" class="hn-dev-radio">${esc(text)}</button>`;
            const row = (label, cols, cells, role = 'radiogroup') => `<div role="${role}" aria-label="${esc(label)}"><p class="${H.title}" aria-hidden="true">${esc(label)}</p><div class="grid gap-1 ${cols}">${cells}</div></div>`;
            const none = samePose(form, kind) ? 'Stejná jako na kartě hned' : 'Náhodná jako ve hře';
            const about = [!sp ? 'Druh určí až líhnutí, sova je tu jen na ukázku.' : '', Nest.Cards.isCardStyle(form.dk) ? '' : 'Styl karty padne náhodně, tenhle je jen na ukázku.'].filter(Boolean).join(' ') || 'Klepnutím kartu zvětšíš.';
            return `<div data-mudr-now class="hn-panel flex shrink-0 items-center gap-3 rounded-2xl p-1.5">${cardPic(cardOf(form, kind, 'dk', s), 'hn-vyber-big', true)}<span class="min-w-0 flex-1"><span data-mudr-poza-now class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">${esc(adultPoseText(form, kind))}</span><span class="hn-ink-2 block text-[11px] font-semibold leading-snug">${esc(about)}</span></span></div>
                <div data-burza-scroll class="hn-burza-scroll flex min-h-0 flex-1 flex-col gap-2 px-px pb-px">
                <div role="radiogroup" aria-label="Póza" class="grid">${cell('', none, !on)}</div>
                ${row('Oči', 'grid-cols-3', POSE_EYES.map(([id, text]) => cell(`o:${id}`, text, on && poseEyes(form.dp) === id)).join(''))}
                ${wings ? row(leg ? 'Přední noha' : 'Křídla', 'grid-cols-2', cell('k:0', leg ? 'Na zemi' : 'Složená', on && form.dp.a !== 'k') + cell('k:1', leg ? 'Zvednutá' : 'Roztažená', on && form.dp.a === 'k')) : ''}
                ${row('Navíc', 'grid-cols-3', POSE_MORE.map(([id, text]) => cell(id, text, on && Boolean(form.dp[id]), 'checkbox')).join(''), 'group')}
                ${wings ? `<p class="${H.hint}">Šťastné a velké oči jdou jen ${leg ? 's nohou na zemi' : 'se složenými křídly'}.${sp ? '' : ' Křídla roztáhne jen tvor, který je má.'}</p>` : ''}</div>`;
        };
        // Balíčky karet podle obalu, zvlášť ty, ze kterých si hráč vybere i vejce
        const packGrid = (form) => gridOf('pt', [[true, 'Karty a jedno vejce na výběr'], [false, 'Jen karty, bez vejce']].map(([egg, title]) => ({ title, items: Nest.PACK_TYPES.filter(t => Nest.packTypeEggs(t) === egg).map(t => ({ id: t, name: `${Nest.packTypeName(t)}, ${Nest.packTypeText(t)}`, label: Nest.packTypeName(t) })) })), (t) => (BalickyUi ? BalickyUi.thumbHtml(t, 'hn-vyber-card') : ''), form.pt, { cols: 'grid-cols-3', cls: 'hn-vyber-tall' });
        // Pomůcky podle toho, kde se používají; do balíčku věcí (kind 'balicek') se vybraná rovnou přidá
        const pomGrid = (form, kind) => gridOf('pom', Object.entries(Nest.POMUCKA_GROUPS).map(([group, title]) => ({ title, items: Nest.POMUCKA_IDS.filter(id => Nest.POMUCKY[id].group === group).map(id => ({ id, name: `${Nest.POMUCKY[id].name}, ${Nest.POMUCKY[id].what}`, label: Nest.POMUCKY[id].name })) })), pomPic, kind === 'pomucka' ? pomOf(Nest, form) : '', { cols: 'grid-cols-3', cls: 'hn-vyber-mid' });
        // Šance v balíčku karet: jen čísla (nest-balicky-ui.js oddsBody), nic se nevybírá
        const oddsView = (form) => `<div class="hn-panel flex items-center gap-2.5 rounded-2xl p-1.5">${BalickyUi.thumbHtml(form.pt, 'h-14 w-10')}<span class="hn-ink text-[14px] font-black leading-tight">${esc(Nest.packTypeName(form.pt))}</span></div>
            <div data-burza-scroll data-pack-odds="${esc(form.pt)}" class="hn-burza-scroll hn-panel min-h-0 rounded-2xl px-3 py-2">${BalickyUi.oddsBody(Nest, form.pt)}</div>`;
        const GRIDS = {
            egg: eggGrid, sp: speciesGrid, ac: (f, k) => colorGrid(f, k, 'ac'), col: (f, k) => colorGrid(f, k, 'col'), dk: (f, k) => cardGrid(f, k, 'dk'), dp: adultPoseGrid, card: (f, k) => cardGrid(f, k, 'card'), pose: poseGrid, phase: phaseGrid, pt: packGrid, pom: pomGrid, odds: oddsView
        };
        const title = (kind, what) => (what === 'sp' && kind === 'egg' ? 'Kdo se vylíhne' : what === 'card' && kind === 'karta' ? 'Styl karty' : what === 'card' && kind === 'mlady' ? 'Karta, kterou má hned' : TITLES[what]);
        const pickHtml = (form, kind, what) => `<div data-mudr-pick="${esc(what)}" class="hn-vyber flex min-h-0 flex-1 flex-col gap-1.5">${GRIDS[what](form, kind)}</div>`;
        // Po vykreslení podokna: hledané slovo platí dál a mřížka se posune k tomu, co je vybrané (jen poprvé, první = true)
        const sync = (scope, first = false) => {
            const box = scope && scope.querySelector('[data-mudr-pick] [data-dev-keep]');
            if (!box) return;
            const key = box.dataset.devKeep;
            if (scope.querySelector(`[data-dev-search="${key}"]`)) mrizka.filter(scope, key);
            const on = first ? box.querySelector('[data-dev-tile][aria-pressed="true"]') : null;
            if (on) box.scrollTop += on.getBoundingClientRect().top - box.getBoundingClientRect().top - (box.clientHeight - on.clientHeight) / 2;
        };
        // Hledání a záložky vajec: true = vyřízeno na místě, 'draw' = okno překreslit
        const input = (event, scope) => {
            const search = event.target.closest('[data-dev-search]');
            if (!search) return false;
            mrizka.find[search.dataset.devSearch] = search.value;
            mrizka.filter(scope, search.dataset.devSearch);
            return true;
        };
        const click = (event) => {
            const tab = event.target.closest('[data-mudr-egg-tab]');
            if (!tab) return false;
            eggTab = tab.dataset.mudrEggTab;
            return 'draw';
        };
        const opened = () => { eggTab = ''; for (const key of Object.keys(mrizka.find)) delete mrizka.find[key]; };

        return { buildAs, cardPic, click, composerHtml, creature, input, opened, pickHtml, styleName, sync, title };
    };
    return { adultSp, apply, cleanForm, CLS_LABEL, pomOf, create, eggTabOf, EGG_TABS, fromOffer, PAINTS, poseId, poseOf, POSES, poseSet, poseWords, spFor, TITLES };
});

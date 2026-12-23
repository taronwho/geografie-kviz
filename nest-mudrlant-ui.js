// Hnízdo: okno Od Mudrlanta (jen účet v dev_admins, docs/sovicka/34b-mudrlant.md), část ovladače nest-ui.js. Skládačka obsahu
// (vejce, dospělý, mladý tvor, karta) s náhledem, Dárek (komu: můj účet, přítel, id účtu; poznámka; Poslat), Burza (cena v peříčkách
// a věcech, pevná cena bez časového omezení či dražba s platností v hodinách; Vystavit) a Přehled dárků a nabídek se Stáhnout. Ve Vývojáři navíc Poslat do
// mého účtu ze zkušebního Hnízda (obsah bez údajů o péči). Server obsah přísně ověří (blok 60) a vrátí českou větu. createController
// v nest-ui.js volá create(ctx); kroky okna se vejdou bez posouvání. Žádné inline styly (CSP). Blok 67: na Burzu i balíček karet
// zvoleného typu s rozbalovací „Šancí v balíčku“ (nest-balicky-ui.js) a v dárku Balíček i vejce, karty a balíčky karet (záložky).
// Blok 68: na Burzu i balíček věcí (stejná skládačka jako dárek Balíček) se zaškrtávátkem Balíček překvapení a v Přehledu u živé
// nabídky Upravit: stejná skládačka předvyplněná z nabídky (Nest.mudrlantForm), Uložit ji změní na místě (dražba s příhozem jen poznámku).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestMudrlantUi = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Póza karty v jednom výběru: oči (e) nebo moment (a), jako Cards.cleanPose
    const POSES = [['', 'Bez pózy'], ['m', 'Mrknutí'], ['z', 'Zavřené oči'], ['k', 'Křídla'], ['s', 'Šťastné oči'], ['v', 'Velké oči']];
    const poseOf = (id) => (id === 'm' || id === 'z' ? { e: id } : ['k', 's', 'v'].includes(id) ? { a: id } : {});
    // Balíček (peříčka, předměty, vejce, karty a balíčky karet, bloky 64 a 67) jako dárek; na Burzu balíček karet (pack, blok 67)
    // a balíček věcí (blok 68, i jako balíček překvapení), proto tam oba s celým názvem
    const KINDS = [['egg', 'Vejce'], ['tvor', 'Dospělý'], ['mlady', 'Mladý'], ['karta', 'Karta'], ['balicek', 'Balíček']];
    const MARKET_KINDS = [['egg', 'Vejce'], ['tvor', 'Dospělý'], ['mlady', 'Mladý'], ['karta', 'Karta'], ['pack', 'Balíček karet'], ['balicek', 'Balíček věcí']];
    const LOCKED = 'Dražba už má příhoz, změnit jde jen poznámka.';
    const CLS_LABEL = { bezne: 'Běžné', vzacne: 'Vzácné', super: 'Super vzácné', season: 'Sváteční', legend: 'Legendární' };
    const GRANT_STATUS = { sent: 'Čeká ve schránce', claimed: 'Přijato', declined: 'Odmítnuto', cancelled: 'Staženo' };
    const OFFER_STATUS = { open: 'Na burze', sold: 'Prodáno', expired: 'Vypršelo', cancelled: 'Staženo' };
    const LIST_PAGE = 4;
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const NOT_ADMIN = 'Tenhle účet není v dev_admins (návod v docs/SUPABASE.md).';

    const create = (ctx) => {
        const { BalicekUi, BalickyUi, BTN, BTN_SOFT, Card, deps, esc, feather, img, KartaUi, load, Nest, ObsahUi, plural, RozbaleniUi, thumb, tint, today } = ctx;
        const SEL = 'hn-soft hn-ink hn-mudr-sel min-h-[2.25rem] w-full min-w-0 rounded-xl px-1.5 text-[12.5px] font-bold';
        const INPUT = 'hn-soft hn-ink min-h-[2.25rem] min-w-0 rounded-xl px-2 text-[12.5px] font-bold';
        const mApi = () => (deps.trade && deps.trade.mudrlant) || null;
        const signed = () => Boolean(deps.trade && deps.trade.signed && deps.trade.signed());
        const me = () => { const m = mApi(); try { return String((m && m.me && m.me()) || ''); } catch (e) { return ''; } };

        // ----- Je účet v dev_admins? Server se ptá jednou za přihlášený účet (dev_is_admin); bez spojení se zeptá příště znovu -----
        let admin = { who: '', ok: null, ask: null };
        const adminState = () => { const who = me(); if (admin.who !== who) admin = { who, ok: who ? null : false, ask: null }; return admin; };
        const adminNow = () => Boolean(mApi()) && signed() && adminState().ok === true;
        const adminKnown = () => !mApi() || !signed() || adminState().ok !== null;
        const checkAdmin = () => {
            const m = mApi();
            if (!m || !signed()) return Promise.resolve(false);
            const a = adminState();
            if (a.ok !== null) return Promise.resolve(a.ok);
            if (!a.ask) a.ask = Promise.resolve().then(() => m.admin()).then(v => { a.ok = v === true; return a.ok; }, () => { a.ask = null; return false; });
            return a.ask;
        };

        // ----- Skládačka obsahu (pamatuje se mezi otevřeními okna): Nest.mudrlantBuild složí obsah, který projde kontrolou serveru -----
        // pt: typ balíčku karet (Burza › Balíček a záložka Balíčky v dárku), odds: rozbalená Šance v balíčku
        // ac: barva dospělého u vejce a mladého tvora ('' = náhodná, schéma 70)
        let form = { kind: 'egg', s: 'ovalne-kropenate', ec: 'kremova', sp: '', col: 'puvodni', ac: '', dk: '', phase: 2, name: '', card: '', pose: '', pt: 'liga', odds: false };
        // Balíček: obsah { f, i, e (vejce), k (karty), p (typy balíčků karet) }, záložka tab (i, e, k, p), vybraný předmět a počet kusů (BalicekUi.addItem)
        let pack = { box: { f: 0, i: {}, e: [], k: [], p: [] }, tab: 'i', item: '', n: 1, error: '' };
        const boxH = () => ({ esc, img, feather, Nest, SEL, INPUT, BTN_SOFT });
        // Vejce bez druhu = druh podle vejce; ostatní vždy s hotovým druhem
        const spFor = (kind) => (kind === 'egg' ? (Nest.isReadySp(form.sp) ? form.sp : '') : Nest.isReadySp(form.sp) ? form.sp : Nest.READY_IDS[0]);
        const spOf = () => spFor(form.kind);
        const ptOf = () => (Nest.isPackType && Nest.isPackType(form.pt) ? form.pt : 'liga');
        // Křídla jen u druhu, který má obrázek s roztaženými křídly (jako Cards.poseOf)
        const buildAs = (kind) => Nest.mudrlantBuild({ ...form, kind, sp: spFor(kind), pt: ptOf(), pose: poseOf(form.pose === 'k' && !Nest.wingArt(spFor(kind), 5) ? '' : form.pose) }, today());
        // Vejce do Balíčku: bez karty v dospělosti (záložka Vejce v Balíčku by se s ní na 360 × 640 nevešla, oddíl 53)
        const boxEgg = () => { const c = { ...buildAs('egg').payload.c }; delete c.dk; return c; };
        // Balíček překvapení jen na Burze (záložka Burza a úprava nabídky), dárek ho nezná
        const surpriseOn = () => Boolean(win && win.surprise && (win.tab === 'market' || win.edit));
        const build = () => (form.kind === 'balicek' ? Nest.boxBuild(pack.box, surpriseOn()) : buildAs(form.kind));
        const styleName = (s) => (Card && Card.CARD_STYLES && Card.CARD_STYLES[s] ? Card.CARD_STYLES[s].name : s);
        // Balíček: jako dárek (Balíček od Mudrlanta), na Burze jako nabídka (Balíček věcí, Balíček překvapení)
        const viewOf = (b, market = false) => (!b ? null : b.kind === 'balicek' && !market ? Nest.giftRowView({ ...b, system: true }) : Nest.marketView(b.payload, b.kind));
        const packPic = (t, cls) => (BalickyUi ? BalickyUi.thumbHtml(t, cls) : '');
        const look = (card) => (card.c && card.c !== 'puvodni' ? `${card.sp}~${card.c}` : card.sp);
        // Malá karta: skutečná karta (nest-burza-karta-ui.js) s vodoznakem (Náhled ve skládačce, Na prodej u nabídek v Přehledu),
        // klepnutí ji zvětší a jde s ní otáčet; bez modulu karet zástupce s tvorem
        const cardMini = (card, tier, cls, mark = 'nahled', key = '') => (KartaUi
            ? KartaUi.thumb({ key: key || `nahled|${card.sp}|${card.s}|${card.c || ''}|${card.o ? Object.entries(card.o).join(',') : ''}`, card, mark }, cls,
                { label: `${Nest.SPECIES[card.sp] ? Nest.SPECIES[card.sp].short : ''}, ${styleName(card.s)}`, attrs: `data-mudr-card="${esc(card.s)}"` })
            : cardStub(card, tier, cls));
        // Karta tvora ve skládačce (dospělý či mladý s kartou): karta tvora tak, jak ji hráč uvidí, s vodoznakem Náhled
        const creatureCard = (c) => (KartaUi && c && c.card && Nest.Cards.isCardStyle(c.card)
            ? KartaUi.thumb({ key: `nahled|tvor|${Nest.Cards.hash(JSON.stringify(c))}`, creature: c, card: { sp: c.sp, s: c.card, c: c.col, o: c.kr && c.kr.o }, mark: 'nahled' }, 'h-14 w-10',
                { label: `${c.name || Nest.SPECIES[c.sp].short}, ${styleName(c.card)}`, attrs: `data-mudr-card="${esc(c.card)}" data-mudr-tvor-card` })
            : '');
        const cardStub = (card, tier, cls) => `<span data-mudr-card="${esc(card.s)}" class="hn-mcard hn-tier-${esc(tier)} ${cls} relative flex shrink-0 items-end justify-center overflow-hidden rounded-md" aria-hidden="true">${img(Nest.owlArt(look(card), 5), 'h-[84%] w-[94%] object-contain')}</span>`;
        const poseText = (o) => { const id = (o && (o.a || o.e)) || ''; const p = POSES.find(([k]) => k === id); return id && p ? ` · ${p[1].toLowerCase()}` : ''; };
        // Barva dospělého a karta v dospělosti předem zvolené u vejce či mladého tvora (Nest.presetCol, Nest.presetCard, blok 72):
        // „ · v dospělosti Půlnoční, karta Zlato“. Vidí je jen správce tady v okně Mudrlanta; hráči je okno rozbalení, Burza ani Historie
        // neprozradí (překvapení až v dospělosti)
        const grownText = (c) => {
            const col = Nest.presetCol ? Nest.presetCol(c) : '';
            const dk = Nest.presetCard ? Nest.presetCard(c) : '';
            const parts = [col ? Nest.COLORS[col].name : '', dk ? `karta ${styleName(dk)}` : ''].filter(Boolean);
            return parts.length ? ` · v dospělosti ${parts.join(', ')}` : '';
        };
        // Náhled: obrázek, co to je a podrobnosti (vzácnost, fáze, barva, karta)
        const previewHtml = (b) => {
            const v = viewOf(b);
            if (!v) return `<p data-mudr-preview class="hn-panel hn-ink-2 rounded-2xl px-3 py-3 text-[12.5px] font-semibold">Tohle složit nejde.</p>`;
            if (v.pack) return BalickyUi ? BalickyUi.previewHtml(Nest, v.pack, form.odds, ptSelect('id="mudr-pt" data-mudr-field="pt"')) : '';
            const c = b.payload.c;
            const pic = v.card ? cardMini(v.card, v.tier, 'h-14 w-10') : thumb(v.c, 'h-14 w-14 shrink-0');
            const cardPart = c && c.card ? ` · karta ${styleName(c.card)}${poseText(c.kr && c.kr.o)}` : '';
            const title = v.card ? `Karta: ${v.title}` : (c.name || (c.hatched ? Nest.SPECIES[c.sp].name : Nest.eggName(c)));
            const sub = v.card ? `${Nest.Cards.tierName(v.tier)} · ${styleName(v.card.s)}${v.card.c ? ` · ${Nest.COLORS[v.card.c].name}` : ''}${poseText(v.card.o)}`
                : b.kind === 'egg' ? `Vejce · ${CLS_LABEL[v.cls] || ''}${c.sp ? ` · vylíhne se ${Nest.SPECIES[c.sp].short}` : ''}${grownText(c)}`
                    : b.kind === 'mlady' ? `${Nest.phaseNames(c.sp)[Nest.phaseOf(v.c)]} · ${CLS_LABEL[v.cls] || ''}${grownText(c)}${cardPart}`
                        : `Dospělý · ${CLS_LABEL[v.cls] || ''}${c.col && c.col !== 'puvodni' ? ` · ${Nest.COLORS[c.col].name}` : ''}${cardPart}`;
            const side = v.card ? '' : creatureCard(c);
            return `<div data-mudr-preview="${b.kind}" class="hn-panel flex items-center gap-2.5 rounded-2xl p-1.5">${pic}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[14px] font-black leading-tight">${esc(title)}</span><span class="hn-ink-2 block wrap-anywhere text-[11.5px] font-semibold leading-snug">${esc(sub)}</span></span>${side}</div>`;
        };
        const opt = (value, label, current) => `<option value="${esc(value)}"${String(value) === String(current) ? ' selected' : ''}>${esc(label)}</option>`;
        const select = (field, label, options, cls = '') => `<select id="mudr-${field}" data-mudr-field="${field}" aria-label="${esc(label)}" class="${SEL} ${cls}">${options}</select>`;
        const shapeLabel = (s) => {
            const shape = Nest.EGG_SHAPES[s];
            if (shape.sp) return `${shape.name || s} (${Nest.SPECIES[shape.sp].short}${shape.season ? ', sváteční' : ''})`;
            return `${s.replace('-', ' ')} (${shape.tier === 'vzacne' ? 'vzácné' : 'běžné'})`;
        };
        const styleOpts = (current, none) => `${none ? opt('', none, current) : ''}${Nest.Cards.TIERS.map(tier => `<optgroup label="${esc(tier.name)}">${Nest.Cards.stylesIn(tier.id).map(s => opt(s, styleName(s), current)).join('')}</optgroup>`).join('')}`;
        // Pole skládačky podle druhu (vejce a karta i v záložkách dárku Balíček)
        const fieldsHtml = (kind, inBox = false) => {
            const sp = spFor(kind);
            const spOpts = (none) => `${none ? opt('', none, kind === 'egg' ? sp : '') : ''}${Nest.READY_IDS.map(id => opt(id, `${Nest.SPECIES[id].name}${Nest.isSuperSp(id) ? ' (super)' : ''}`, sp)).join('')}`;
            const cols = sp ? Nest.colorsFor(sp) : [];
            const colSel = select('col', 'Barva', cols.map(col => opt(col, Nest.COLORS[col].name, cols.includes(form.col) ? form.col : 'puvodni')).join(''));
            const poses = POSES.filter(([id]) => id !== 'k' || Nest.wingArt(sp, 5));
            const poseSel = select('pose', 'Póza karty', poses.map(([id, label]) => opt(id, label, form.pose)).join(''));
            const nameInput = `<input id="mudr-name" data-mudr-field="name" maxlength="16" autocomplete="off" value="${esc(form.name)}" placeholder="Jméno" aria-label="Jméno (nepovinné)" class="${INPUT} w-full">`;
            const shapeSp = Nest.EGG_SHAPES[form.s] && Nest.EGG_SHAPES[form.s].sp;
            // Barva dospělého (vejce a mladý tvor): Náhodná jako dřív, nebo barva z colorsFor; jen u známého druhu, který barvy má
            const grownSp = kind === 'egg' ? shapeSp || sp : sp;
            const acSel = (cls = '') => (grownSp && Nest.hasColors(grownSp) ? select('ac', 'Barva dospělého', [['', 'náhodná'], ...Nest.colorsFor(grownSp).map(col => [col, Nest.COLORS[col].name])]
                .map(([col, name]) => opt(col, `V dospělosti: ${name}`, Nest.colorsFor(grownSp).includes(form.ac) ? form.ac : '')).join(''), cls) : '');
            // Karta v dospělosti (vejce a mladý tvor, blok 72): Náhodná = los jako dřív, jinak styl karty, který v dospělosti padne místo losu.
            // Přes celou šířku „Karta v dospělosti: …“, v půlce řádku vedle barvy dospělého či druhu jen „Karta: …“ (vejce nemá jinou kartu)
            const dk = Nest.Cards.isCardStyle(form.dk) ? form.dk : '';
            const dkSel = (cls = '') => {
                const pre = cls ? 'Karta v dospělosti' : 'Karta';
                return select('dk', 'Karta v dospělosti', `${opt('', `${pre}: náhodná`, dk)}${Nest.Cards.TIERS.map(tier => `<optgroup label="${esc(tier.name)}">${Nest.Cards.stylesIn(tier.id).map(s => opt(s, `${pre}: ${styleName(s)}`, dk)).join('')}</optgroup>`).join('')}`, cls);
            };
            if (kind === 'egg') {
                // Druh (není-li daný tvarem), barva dospělého (má-li druh barvy) a karta v dospělosti po dvou v řádku, lichá poslední přes celou šířku
                const cells = [!shapeSp && ((cls) => select('sp', 'Druh, který se vylíhne', spOpts('Druh podle vejce'), cls)), grownSp && Nest.hasColors(grownSp) && acSel, !inBox && dkSel].filter(Boolean);
                return `${select('s', 'Tvar a vzor vejce', Object.keys(Nest.EGG_SHAPES).filter(s => !Nest.EGG_SHAPES[s].old || s === form.s).map(s => opt(s, shapeLabel(s), form.s)).join(''))}
                    ${select('ec', 'Barva vejce', Object.entries(Nest.EGG_COLORS).map(([c, label]) => opt(c, label, form.ec)).join(''))}
                    ${cells.map((cell, n) => cell(cells.length % 2 && n === cells.length - 1 ? 'col-span-2' : '')).join('')}`;
            }
            if (kind === 'karta') return `${select('sp', 'Druh', spOpts(''))}${colSel}${select('card', 'Styl karty', styleOpts(Nest.Cards.STYLE_IDS.includes(form.card) ? form.card : Nest.Cards.STYLE_IDS[0], ''))}${poseSel}`;
            const phases = [1, 2, 3, 4].map(n => opt(n, Nest.phaseNames(sp)[n], form.phase)).join('');
            return `${select('sp', 'Druh', spOpts(''))}${kind === 'tvor' ? colSel : `${select('phase', 'Fáze', phases)}${acSel()}`}${nameInput}${select('card', 'Karta tvora', styleOpts(form.card, 'Bez karty'))}${form.card ? poseSel : ''}${kind === 'mlady' ? dkSel('col-span-2') : ''}`;
        };
        const ptSelect = (attrs) => (BalickyUi ? BalickyUi.typeSelectHtml(Nest, ptOf(), attrs, SEL) : '');
        // Záložky dárku Balíček: Věci (peříčka a předměty), Vejce a Karty (stejná pole jako dárek vejce či karta, náhled, +), Balíčky karet
        const boxTabHtml = () => {
            const box = pack.box;
            if (pack.tab === 'e') {
                const c = boxEgg();
                const chosen = box.e.map(e => ({ art: thumb(e, 'h-8 w-8'), name: Nest.eggName(e) }));
                return `<div data-mudr-fields class="grid grid-cols-2 gap-1">${fieldsHtml('egg', true)}</div>
                    ${BalicekUi.addRowHtml(boxH(), { key: 'egg', pic: thumb(c, 'h-10 w-10 shrink-0'), title: Nest.eggName(c), sub: `${c.sp ? `Vylíhne se ${Nest.SPECIES[c.sp].short}` : 'Druh podle vejce'}${grownText(c)}`, full: box.e.length >= Nest.BOX_EGG_MAX, label: 'Přidat vejce do balíčku' })}
                    ${BalicekUi.chosenHtml(boxH(), 'egg', chosen, `Nejvýš ${Nest.BOX_EGG_MAX} vajec. Klepnutím na vejce ho z balíčku zase odebereš.`)}`;
            }
            if (pack.tab === 'k') {
                const card = buildAs('karta').payload.k;
                const tier = Nest.Cards.tierOf(card.s);
                const chosen = box.k.map((k, n) => ({ art: KartaUi ? KartaUi.thumb({ key: `nahled|balicek|${n}|${k.sp}|${k.s}|${k.c || ''}|${k.o ? Object.entries(k.o).join(',') : ''}`, card: k, mark: 'nahled' }, 'h-9 w-[1.6rem]', { open: false, label: Nest.SPECIES[k.sp].short }) : cardStub(k, Nest.Cards.tierOf(k.s), 'h-9 w-[1.6rem]'), name: `karta ${Nest.SPECIES[k.sp].short}, ${styleName(k.s)}` }));
                return `<div data-mudr-fields class="grid grid-cols-2 gap-1">${fieldsHtml('karta')}</div>
                    ${BalicekUi.addRowHtml(boxH(), { key: 'card', pic: cardMini(card, tier, 'h-12 w-[2.15rem]'), title: `Karta: ${Nest.SPECIES[card.sp].short}`, sub: `${Nest.Cards.tierName(tier)} · ${styleName(card.s)}${card.c ? ` · ${Nest.COLORS[card.c].name}` : ''}${poseText(card.o)}`, full: box.k.length >= Nest.BOX_CARD_MAX, label: 'Přidat kartu do balíčku' })}
                    ${BalicekUi.chosenHtml(boxH(), 'card', chosen, `Nejvýš ${Nest.BOX_CARD_MAX} karet. Klepnutím na kartu ji z balíčku zase odebereš.`)}`;
            }
            if (pack.tab === 'p') {
                const t = ptOf();
                const chosen = box.p.map(x => ({ art: packPic(x, 'h-9 w-[1.6rem]'), name: Nest.packTypeName(x) }));
                return `${ptSelect('id="mudr-pt" data-mudr-field="pt"')}
                    ${BalicekUi.addRowHtml(boxH(), { key: 'pack', pic: packPic(t, 'h-12 w-[2.15rem]'), title: Nest.packTypeName(t), sub: 'Balíček karet: 5 karet, jedno vejce', full: box.p.length >= Nest.BOX_PACK_MAX, label: 'Přidat balíček karet do balíčku' })}
                    ${BalicekUi.chosenHtml(boxH(), 'pack', chosen, `Nejvýš ${Nest.BOX_PACK_MAX} balíčky karet. Klepnutím na balíček ho zase odebereš.`)}`;
            }
            return BalicekUi.composerHtml(boxH(), pack);
        };
        // Balíček překvapení (blok 68, jen na Burze): obsah hráči uvidí až po koupi či vyhrané dražbě. Zaškrtávátko je v náhledu místo
        // názvu (druh říká záložka Balíček věcí), věta pod obsahem; samostatný řádek by se na 360×640 nevešel
        const surpriseHtml = () => ({
            head: `<label data-mudr-surprise class="flex cursor-pointer items-center gap-1.5"><input type="checkbox" id="mudr-surprise" data-mudr-surprise-check ${win && win.surprise ? 'checked' : ''} aria-describedby="mudr-surprise-hint" class="hn-burza-check h-4 w-4 shrink-0"><span data-box-title class="hn-ink min-w-0 wrap-anywhere text-[13px] font-black leading-tight">${esc(Nest.BOX_SURPRISE_TITLE)}</span></label>`,
            foot: '<span id="mudr-surprise-hint" data-mudr-surprise-hint class="hn-ink-2 block text-[11px] font-semibold leading-snug">Obsah nebude na Burze vidět</span>'
        });
        const composerHtml = (b, market) => {
            const kinds = market ? MARKET_KINDS : KINDS;
            // Na Burze šest druhů (balíček karet i balíček věcí): menší písmo, název balíčku na dva řádky
            const kindTabs = `<div role="group" aria-label="Co" class="hn-tabs grid shrink-0 ${market ? 'grid-cols-6' : 'grid-cols-5'} gap-1 rounded-2xl p-1">${kinds.map(([id, label]) => `<button type="button" data-mudr-kind="${id}" aria-pressed="${form.kind === id}" class="${form.kind === id ? 'hn-tab-on' : 'hn-tab'} min-h-[2.25rem] min-w-0 rounded-xl px-0.5 ${market ? 'text-[11px] leading-[1.1]' : 'text-[12px]'} font-black">${label}</button>`).join('')}</div>`;
            if (form.kind === 'balicek') {
                return `${kindTabs}${BalicekUi.previewHtml(boxH(), b ? Nest.boxOf(b.payload) : null, '', market ? surpriseHtml() : null)}${BalicekUi.tabsHtml ? BalicekUi.tabsHtml(boxH(), pack.box, pack.tab) : ''}${boxTabHtml()}`;
            }
            // Balíček karet na Burzu: obal s výběrem typu a šance
            if (form.kind === 'pack') return `${kindTabs}${previewHtml(b)}`;
            return `${kindTabs}${previewHtml(b)}<div data-mudr-fields class="grid grid-cols-2 gap-1">${fieldsHtml(form.kind)}</div>`;
        };

        // ----- Okno: win = { tab: gift | market | list, to: me | <id přítele> | other, other, note, price, item, n (předmět do ceny), mode, hours, mnote, friends,
        // busy, error, status, back (Zpět do Vývojáře), list: { data, sub: grants | offers, page, busy (id), error } } -----
        let win = null;
        const shown = () => typeof document !== 'undefined' && Boolean(document.querySelector('#dialog-overlay [data-mudrlant]'));
        const TABS = [['gift', 'Dárek'], ['market', 'Burza'], ['list', 'Přehled']];
        const note = (text, attrs = '') => `<p ${attrs} class="hn-panel hn-ink-2 rounded-2xl px-3 py-2 text-[12.5px] font-semibold leading-snug">${esc(text)}</p>`;
        const loading = (text) => `<p data-mudr-loading class="hn-ink-2 flex items-center justify-center gap-2 py-6 text-[13px] font-semibold"><i data-lucide="loader" class="h-4 w-4 motion-safe:animate-spin"></i>${esc(text)}</p>`;
        const goodName = (id) => (Nest.ITEMS[id] ? Nest.ITEMS[id].name : id);
        const priceText = (price) => [price.f ? plural(price.f, 'peříčko', 'peříčka', 'peříček') : '', ...Object.entries(price.i || {}).map(([id, n]) => `${goodName(id)} ${n}×`)].filter(Boolean).join(', ');
        const whenText = (value) => { const t = new Date(value); return Number.isFinite(t.getTime()) ? `${t.getDate()}. ${t.getMonth() + 1}. ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}` : ''; };
        const toName = (w) => (w.to === 'me' ? 'tvůj účet' : w.to === 'other' ? `účet ${w.other.slice(0, 8)}` : ((w.friends || []).find(p => p.id === w.to) || {}).display_name || 'přítel');
        const giftHtml = () => {
            const w = win;
            const friends = w.friends || [];
            const toSel = `<select id="mudr-to" data-mudr-to aria-label="Komu" class="${SEL}">${opt('me', 'Můj účet', w.to)}${friends.map(p => opt(p.id, p.display_name, w.to)).join('')}${opt('other', 'Jiný účet (id)', w.to)}</select>`;
            const other = w.to === 'other' ? `<input id="mudr-other" data-mudr-other autocomplete="off" spellcheck="false" value="${esc(w.other)}" placeholder="id účtu (uuid)" aria-label="Id účtu" class="${INPUT} col-span-2 w-full">` : '';
            // Vzhled dárku (oddíl 34c): obal, ve kterém dárek přijde a rozbalí se; výchozí podle dne (Nest.wrapForDay), malý obrázek vedle.
            // V nabídce jen název (Vánoční, Narozeninový): s „obal“ by se na 360 px uřízl, obrázek vedle říká, že jde o obal
            const wrap = Nest.cleanWrap(w.wrap);
            const wrapSel = `<div class="flex min-w-0 items-center gap-1"><span data-mudr-wrap-art="${esc(wrap)}" class="flex h-9 w-9 shrink-0 items-center justify-center">${img(Nest.wrapArt(wrap), 'hn-wrap-art h-9 w-9 object-contain')}</span><select id="mudr-wrap" data-mudr-wrap aria-label="Vzhled dárku" class="${SEL}">${Nest.WRAP_IDS.map(id => opt(id, Nest.WRAPS[id].name, wrap)).join('')}</select></div>`;
            return `<div data-mudr-gift class="grid grid-cols-2 gap-1"><div class="min-w-0">${toSel}</div>${wrapSel}${other}
                <input id="mudr-note" data-mudr-note maxlength="${Nest.MUDRLANT_NOTE_MAX}" autocomplete="off" value="${esc(w.note)}" placeholder="Poznámka pro hráče (nepovinná)" aria-label="Poznámka pro hráče" class="${INPUT} col-span-2 w-full"></div>`;
        };
        // Cena: peříčka a kterýkoli předmět z Hnízda (BalicekUi.pickerHtml, nejvýš MARKET_KINDS_MAX druhů); způsob prodeje a poznámka
        // v jednom řádku, aby se okno vešlo i s vybranými věcmi
        const hoursLeft = (row) => { const t = Date.parse(row && row.ends_at); return Number.isFinite(t) ? Math.max(1, Math.ceil((t - Date.now()) / 3600000)) : 72; };
        const marketHtml = () => {
            const w = win;
            const p = w.price;
            // Úprava dražby: prázdné hodiny = konec zůstane (v poli šedě, kolik hodin zbývá); zapsané = nová délka od teď
            const keep = w.edit && w.edit.row.mode === 'auction' && w.mode === 'auction';
            const hoursHint = keep ? String(hoursLeft(w.edit.row)) : '72';
            const modes = `<div role="group" aria-label="Způsob prodeje" class="hn-tabs grid min-w-0 flex-1 grid-cols-2 gap-0.5 rounded-xl p-0.5">${[['fixed', 'Pevná'], ['auction', 'Dražba']].map(([id, label]) => `<button type="button" data-mudr-mode="${id}" aria-pressed="${w.mode === id}" class="${w.mode === id ? 'hn-tab-on' : 'hn-tab'} min-h-[2rem] rounded-lg px-0.5 text-[11.5px] font-black">${label}</button>`).join('')}</div>`;
            const goods = BalicekUi.pickerHtml(boxH(), {
                key: 'mudr-cena', items: p.i, item: w.item, n: w.n, nMax: Nest.MARKET_N_MAX, kindsMax: Nest.MARKET_KINDS_MAX, add: 'Přidat k ceně', clear: 'Bez věcí',
                lead: `<label class="hn-ink flex shrink-0 items-center gap-0.5">${feather('h-5 w-5')}<input id="mudr-f" data-mudr-f type="number" inputmode="numeric" min="0" max="${Nest.MARKET_F_MAX}" step="1" value="${p.f}" aria-label="Peříčka" class="${INPUT} w-[4.5rem] text-center tabular-nums"></label>`
            });
            return `<div data-mudr-market class="flex flex-col gap-1">
                ${goods}
                <div class="flex items-center gap-1">${modes}${w.mode === 'auction' ? `<label class="hn-ink-2 flex shrink-0 items-center gap-0.5 text-[11px] font-black"><input id="mudr-hours" data-mudr-hours type="number" inputmode="numeric" min="1" max="336" step="1" value="${esc(w.hours)}" placeholder="${hoursHint}" aria-label="${keep ? `Platnost dražby v hodinách (prázdné: konec zůstane, zbývá ${hoursHint} h)` : 'Platnost dražby v hodinách'}" class="${INPUT} w-[3.4rem] text-center tabular-nums">h</label>` : '<span data-mudr-forever title="Pevná cena od Mudrlanta platí, dokud se neprodá nebo ji nestáhneš" class="hn-ink-2 shrink-0 text-[11px] font-black">Neomezeně</span>'}
                    <input id="mudr-mnote" data-mudr-mnote maxlength="${Nest.MUDRLANT_NOTE_MAX}" autocomplete="off" value="${esc(w.mnote)}" placeholder="Poznámka" aria-label="Poznámka pro správce (nepovinná)" class="${INPUT} w-[38%] shrink-0"></div>
            </div>`;
        };
        const rowView = (row, grant) => (grant ? Nest.giftRowView(row) : Nest.marketView(row.payload, row.kind));
        // Přehled: karta v dárku bez vodoznaku (klíč jako po přijetí, burza|<id>), karta v nabídce s vodoznakem Na prodej
        const rowPic = (v, row, grant) => (!v ? '' : v.kind === 'balicek' ? BalicekUi.thumbHtml({ img }, 'h-10 w-10 shrink-0') : v.pack ? packPic(v.pack, 'h-10 w-7') : v.card ? cardMini(v.card, v.tier, 'h-10 w-7', grant ? '' : 'prodej', `burza|${String(row.id).toLowerCase()}`) : thumb(v.c, 'h-10 w-10 shrink-0'));
        // Obsah balíčku (nest-balicek-obsah-ui.js): v Přehledu řádek ikon s počty (i u balíčku překvapení, správce obsah zná), klepnutím
        // okno Obsah balíčku s úplným seznamem; karta pod klíčem, pod kterým ji hráč dostane (u nabídky s vodoznakem Na prodej)
        const obsahH = (grant) => ({ esc, img, feather, Nest, thumb, styleName, cardThumb: KartaUi ? (key, card, cls) => cardMini(card, '', cls, grant ? '' : 'prodej', key) : null });
        const boxStrip = (v, row, grant) => (ObsahUi && v && v.kind === 'balicek' && v.box ? `<span class="mt-1 block">${ObsahUi.stripHtml(obsahH(grant), v.box, String(row.id).toLowerCase())}</span>` : '');
        const peekHtml = () => {
            const p = win.peek;
            const d = win.list.data;
            const row = d ? (p.grants ? d.grants : d.offers).find(r => String(r.id).toLowerCase() === p.id) : null;
            const v = row ? rowView(row, p.grants) : null;
            if (!v || !v.box) return note('Obsah balíčku se nepodařilo přečíst.', 'data-mudr-peek-error');
            const h = obsahH(p.grants);
            return `<div data-box-peekbox="${esc(p.id)}" class="flex min-h-0 flex-1 flex-col gap-2">${ObsahUi.headHtml(h, v.box, p.grants ? 'Balíček od Mudrlanta' : v.title)}
                <div data-burza-scroll data-box-list class="hn-burza-scroll flex min-h-0 flex-1 flex-col gap-2">${ObsahUi.listHtml(h, v.box, p.id)}</div></div>`;
        };
        const lineTitle = (v, grants) => (!v ? 'Neznámý obsah' : v.card ? `Karta: ${v.title}, ${styleName(v.card.s)}` : v.kind === 'balicek' ? `${grants ? 'Balíček' : v.title}: ${v.text}` : v.title);
        const listHtml = () => {
            const l = win.list;
            const d = l.data;
            const grants = l.sub === 'grants';
            const rows = d ? (grants ? d.grants : d.offers) : [];
            const pages = Math.max(1, Math.ceil(rows.length / LIST_PAGE));
            l.page = Math.min(l.page, pages - 1);
            const subs = `<div role="tablist" aria-label="Přehled" class="hn-tabs grid shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">${[['grants', 'Dárky'], ['offers', 'Nabídky']].map(([id, label]) => `<button type="button" role="tab" data-mudr-sub="${id}" aria-selected="${l.sub === id}" class="${l.sub === id ? 'hn-tab-on' : 'hn-tab'} min-h-[2.25rem] rounded-xl text-[12.5px] font-black">${label}${d ? ` ${(id === 'grants' ? d.grants : d.offers).length}` : ''}</button>`).join('')}</div>`;
            const line = (row) => {
                const v = rowView(row, grants);
                const title = lineTitle(v, grants);
                const open = grants ? row.status === 'sent' : row.status === 'open';
                const status = grants ? `Pro: ${row.to} · ${GRANT_STATUS[row.status] || row.status}`
                    : `${row.mode === 'auction' ? 'Dražba' : 'Pevná cena'} · ${OFFER_STATUS[row.status] || row.status}${row.buyer ? `: ${row.buyer}` : row.bidder ? ` · vede ${row.bidder} (${row.bid})` : ''}${open && row.ends_at ? ` do ${whenText(row.ends_at)}` : open && row.mode !== 'auction' ? ' · neomezeně' : ''}`;
                // Nabídka: cena, poznámka a kdy naposledy upravená (blok 68)
                const extra = grants ? (row.note ? `„${row.note}“` : '') : [priceText(row.price || {}), row.note, row.edits ? `upraveno ${whenText(row.edited_at)}`.trim() : ''].filter(Boolean).join(' · ');
                const busy = l.busy === row.id;
                // Živá nabídka: Upravit (skládačka umí obsah přečíst) nad Stáhnout
                const editable = open && !grants && Boolean(Nest.mudrlantForm(row.kind, row.payload));
                const small = `${BTN_SOFT} ${editable ? '!min-h-[2rem]' : '!min-h-[2.25rem]'} shrink-0 !px-2 !text-[12px]`;
                const cancel = `<button type="button" data-mudr-cancel="${esc(row.id)}" ${l.busy ? 'disabled' : ''} class="${small}"><i data-lucide="${busy ? 'loader' : 'undo-2'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>Stáhnout</button>`;
                const edit = editable ? `<button type="button" data-mudr-edit="${esc(row.id)}" ${l.busy ? 'disabled' : ''} class="${small}"><i data-lucide="pencil" class="h-4 w-4"></i>Upravit</button>` : '';
                const actions = !open ? '' : edit ? `<span data-mudr-row-actions class="flex shrink-0 flex-col gap-1">${edit}${cancel}</span>` : cancel;
                return `<div data-mudr-row="${esc(row.id)}" data-mudr-state="${esc(row.status)}" class="hn-panel flex items-center gap-2 rounded-2xl p-1.5">${rowPic(v, row, grants)}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[12.5px] font-black leading-tight">${esc(title)}</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">${esc(status)}</span>${extra ? `<span class="hn-ink-2 block wrap-anywhere text-[10.5px] font-semibold leading-snug">${esc(extra)}</span>` : ''}${boxStrip(v, row, grants)}</span>${actions}</div>`;
            };
            const pager = pages > 1 ? `<div data-mudr-pager class="flex items-center justify-center gap-2">
                <button type="button" data-mudr-page="${l.page - 1}" ${l.page ? '' : 'disabled'} aria-label="Předchozí stránka" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                <span class="hn-ink-2 min-w-[3.5rem] text-center text-[12px] font-black tabular-nums">${l.page + 1} / ${pages}</span>
                <button type="button" data-mudr-page="${l.page + 1}" ${l.page < pages - 1 ? '' : 'disabled'} aria-label="Další stránka" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button></div>` : '';
            const body = l.error ? note(l.error, 'data-mudr-list-error role="alert"') : !d ? loading('Načítám přehled')
                : !rows.length ? note(grants ? 'Mudrlant zatím nic neposlal.' : 'Mudrlant zatím nic nevystavil.', 'data-mudr-list-empty')
                    : `<div data-mudr-rows class="flex flex-col gap-1">${rows.slice(l.page * LIST_PAGE, (l.page + 1) * LIST_PAGE).map(line).join('')}</div>${pager}`;
            const lim = d ? `<p data-mudr-limits class="hn-ink-2 px-1 text-[11px] font-semibold leading-snug">Dnes dárků ${d.today_grants} z ${d.limits.grants_day}, nabídek ${d.today_offers} z ${d.limits.offers_day}. Na burze ${d.open_offers} z ${d.limits.offers_open}.</p>` : '';
            return `${subs}${body}${lim}`;
        };
        // Úprava dražby s příhozem: nabídka, věta proč jen poznámka a poznámka
        const lockedHtml = (e) => {
            const v = rowView(e.row, false);
            return `<div data-mudr-locked class="flex flex-col gap-1.5">
                <div class="hn-panel flex items-center gap-2 rounded-2xl p-1.5">${rowPic(v, e.row, false)}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[13px] font-black leading-tight">${esc(lineTitle(v, false))}</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">${esc(`Dražba · ${priceText(e.row.price || {})}${e.row.bidder ? ` · vede ${e.row.bidder} (${e.row.bid})` : ''}`)}</span></span></div>
                ${note(LOCKED, 'data-mudr-locked-note')}
                <input id="mudr-mnote" data-mudr-mnote maxlength="${Nest.MUDRLANT_NOTE_MAX}" autocomplete="off" value="${esc(win.mnote)}" placeholder="Poznámka" aria-label="Poznámka pro správce (nepovinná)" class="${INPUT} w-full">
            </div>`;
        };
        const spin = (busy, icon) => `<i data-lucide="${busy ? 'loader' : icon}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>`;
        const draw = () => {
            const w = win;
            const e = w.edit;
            // Balíček karet sám jen na Burzu; dárek Balíček jde i na Burzu jako balíček věcí (blok 68)
            if (!e && w.tab === 'gift' && form.kind === 'pack') form = { ...form, kind: 'balicek' };
            const b = build();
            // Při úpravě místo záložek řádek Úprava nabídky (Zpět vede do Přehledu)
            const peek = Boolean(w.peek && w.tab === 'list' && !e && ObsahUi);
            const tabs = peek ? `<p data-mudr-peeking class="hn-panel hn-ink flex min-h-[2.25rem] shrink-0 items-center gap-1.5 rounded-2xl px-3 text-[12.5px] font-black"><i data-lucide="eye" class="h-4 w-4 shrink-0"></i>Obsah balíčku</p>`
                : e ? `<p data-mudr-editing class="hn-panel hn-ink flex min-h-[2.25rem] shrink-0 items-center gap-1.5 rounded-2xl px-3 text-[12.5px] font-black"><i data-lucide="pencil" class="h-4 w-4 shrink-0"></i>Úprava nabídky na Burze</p>`
                : `<div role="tablist" aria-label="Od Mudrlanta" class="hn-tabs grid shrink-0 grid-cols-3 gap-1 rounded-2xl p-1">${TABS.map(([id, label]) => `<button type="button" role="tab" data-mudr-tab="${id}" aria-selected="${w.tab === id}" class="${w.tab === id ? 'hn-tab-on' : 'hn-tab'} min-h-[2.25rem] rounded-xl text-[12.5px] font-black">${label}</button>`).join('')}</div>`;
            const blocked = !mApi() || !signed() ? 'Jen s přihlášeným účtem v dev_admins.' : adminState().ok === false ? NOT_ADMIN : '';
            const main = peek ? peekHtml() : e ? (e.locked ? lockedHtml(e) : `${composerHtml(b, true)}${marketHtml()}`)
                : w.tab === 'list' ? listHtml() : `${composerHtml(b, w.tab === 'market')}${w.tab === 'gift' ? giftHtml() : marketHtml()}`;
            const action = peek ? '' : e ? `<button type="button" data-mudr-save ${e.busy || blocked ? 'disabled' : ''} class="${BTN}">${spin(e.busy, 'check')}${e.busy ? 'Ukládám' : 'Uložit'}</button>`
                : w.tab === 'gift' ? `<button type="button" data-mudr-send ${w.busy || blocked ? 'disabled' : ''} class="${BTN}"><i data-lucide="${w.busy ? 'loader' : 'send'}" class="h-4 w-4${w.busy ? ' motion-safe:animate-spin' : ''}"></i>${w.busy ? 'Posílám' : 'Poslat'}</button>`
                    : w.tab === 'market' ? `<button type="button" data-mudr-offer ${w.busy || blocked ? 'disabled' : ''} class="${BTN}"><i data-lucide="${w.busy ? 'loader' : 'tag'}" class="h-4 w-4${w.busy ? ' motion-safe:animate-spin' : ''}"></i>${w.busy ? 'Posílám' : 'Vystavit'}</button>` : '';
            const back = peek ? `<button type="button" data-mudr-peek-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`
                : e ? `<button type="button" data-mudr-edit-back data-x-back ${e.busy ? 'disabled' : ''} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`
                : w.back ? `<button type="button" data-mudr-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>` : '';
            const actions = back && action ? `<div class="grid shrink-0 grid-cols-2 gap-2">${back}${action}</div>` : back || action ? `<div class="grid shrink-0 gap-2">${back || action}</div>` : '';
            const body = `<div data-mudrlant="${peek ? 'peek' : e ? 'edit' : w.tab}" class="flex flex-col gap-1.5">
                ${tabs}
                ${blocked ? note(blocked, 'data-mudr-blocked role="alert"') : ''}
                ${main}
                ${pack.error && form.kind === 'balicek' && (w.tab !== 'list' || (e && !e.locked)) ? note(pack.error, 'data-box-error role="alert"') : ''}
                ${w.error ? note(w.error, 'data-mudr-error role="alert"') : ''}
                ${w.status && !w.error ? `<p data-mudr-status role="status" class="px-1 text-[12px] font-bold leading-snug text-emerald-700 dark:text-emerald-300">${esc(w.status)}</p>` : ''}
                ${actions}
            </div>`;
            const overlay = deps.showDialog('Od Mudrlanta', body, { onClick, onInput });
            if (overlay && overlay.firstElementChild) overlay.firstElementChild.classList.add('hn-burza-panel');
            tint(overlay);
            if (KartaUi) KartaUi.paint(overlay);
            if (RozbaleniUi) RozbaleniUi.fallback(overlay);
        };
        const loadFriends = async (w) => {
            let rows = [];
            try { rows = (deps.trade && deps.trade.friends && signed() ? await deps.trade.friends() : []) || []; } catch (e) { rows = []; }
            if (win !== w) return;
            w.friends = rows.filter(p => p && p.status === 'accepted');
            if (w.tab === 'gift' && shown() && w.friends.length) draw();
        };
        const loadList = async (w) => {
            const m = mApi();
            if (!m) return;
            w.list.error = '';
            try { w.list.data = await m.overview(); } catch (e) { w.list.error = (e && e.message) || 'Přehled se nepodařilo načíst. Zkus to znovu.'; }
            if (win === w && w.tab === 'list' && shown()) draw();
        };
        // opts.back: Zpět (a křížek) vede zpátky, třeba do okna Vývojář
        const openMudrlant = (opts = {}) => {
            // Okno zavřené uprostřed úpravy: skládačka se vrátí, jak byla před ní, a okno otevře Přehled
            const editing = Boolean(win && win.edit);
            if (editing) endEdit(win);
            // Vzhled dárku: obal podle dne; ručně změněný (wrapSet) zůstane do zavření aplikace
            const wrapSet = Boolean(win && win.wrapSet);
            const w = { tab: editing ? 'list' : (win && win.tab) || 'gift', to: 'me', other: '', note: '', wrap: wrapSet ? win.wrap : Nest.wrapForDay(today()), wrapSet, price: { f: 50, i: {} }, item: '', n: 1, mode: 'fixed', hours: '', mnote: '', surprise: Boolean(win && win.surprise), edit: null, friends: null, busy: false, error: '', status: '', back: typeof opts.back === 'function' ? opts.back : null, list: { data: null, sub: editing ? 'offers' : 'grants', page: 0, busy: '', error: '' } };
            win = w;
            draw();
            loadFriends(w);
            if (w.tab === 'list') loadList(w);
            if (!adminKnown()) checkAdmin().then(() => { if (win === w && shown()) draw(); });
        };
        const sendGift = async () => {
            const w = win;
            const m = mApi();
            if (!w || w.busy || !m) return;
            const to = w.to === 'me' ? me() : w.to === 'other' ? w.other.trim().toLowerCase() : w.to;
            if (!UUID.test(to)) { w.error = w.to === 'other' ? 'Zadej id účtu (uuid).' : 'Chybí přihlášení.'; w.status = ''; draw(); return; }
            const b = build();
            const v = viewOf(b);
            if (!v) { w.error = form.kind === 'balicek' ? 'Balíček je prázdný: přidej peříčka, předměty, vejce, karty nebo balíčky karet.' : 'Tohle složit nejde.'; draw(); return; }
            w.busy = true; w.error = ''; w.status = '';
            draw();
            try {
                await m.grant({ to, kind: b.kind, payload: b.payload, note: Nest.mudrlantNote(w.note), wrap: Nest.cleanWrap(w.wrap) });
                w.status = `Posláno: ${v.kind === 'balicek' ? `balíček (${v.text})` : v.card ? `karta ${v.title}` : (b.payload.c.name || v.title)} pro ${toName(w)}.${w.to === 'me' ? ' Najdeš to v Burze › Kamarádi › Dárky.' : ''}`;
                w.list.data = null;
                deps.showToast('Dárek je na cestě');
            } catch (e) {
                w.error = (e && e.message) || 'Dárek se nepodařilo poslat. Zkus to znovu.';
            }
            w.busy = false;
            if (win === w && shown()) draw();
        };
        // Cena, způsob a obsah nabídky (Vystavit i Uložit úpravy): { price, hours, b, v, fail }
        const offerOf = () => {
            const w = win;
            const price = Nest.cleanPrice(w.price);
            // Platnost jen u dražby; pevná cena od Mudrlanta je bez časového omezení (blok 63)
            const hours = w.mode === 'auction' && String(w.hours).trim() !== '' ? Math.floor(Number(w.hours)) : 0;
            const b = build();
            const v = viewOf(b, true);
            const fail = !price ? 'Nastav cenu: peříčka nebo aspoň jednu věc.'
                : w.mode === 'auction' && !((price.f || 0) >= Nest.AUCTION_START_MIN) ? `Dražba začíná aspoň na ${Nest.AUCTION_START_MIN} peříčkách.`
                    : hours && !(hours >= 1 && hours <= 336) ? 'Platnost dražby je 1 až 336 hodin.'
                        : !v ? (form.kind === 'balicek' ? 'Balíček je prázdný: přidej peříčka, předměty, vejce, karty nebo balíčky karet.' : 'Tohle složit nejde.') : '';
            return { price, hours, b, v, fail };
        };
        const sendOffer = async () => {
            const w = win;
            const m = mApi();
            if (!w || w.busy || !m) return;
            const { price, hours, b, v, fail } = offerOf();
            if (fail) { w.error = fail; w.status = ''; draw(); return; }
            w.busy = true; w.error = ''; w.status = '';
            draw();
            try {
                const row = await m.offer({ kind: b.kind, payload: b.payload, price, mode: w.mode, hours, note: Nest.mudrlantNote(w.mnote) });
                const until = row && row.ends_at ? whenText(row.ends_at) : '';
                w.status = `Na burze: ${v.card ? `karta ${v.title}` : v.title}, ${w.mode === 'auction' ? 'dražba' : 'pevná cena'}${until ? ` do ${until}` : w.mode === 'auction' ? '' : ' bez časového omezení'}.`;
                w.list.data = null;
                deps.showToast('Nabídka je na burze');
            } catch (e) {
                w.error = (e && e.message) || 'Vystavit se nepodařilo. Zkus to znovu.';
            }
            w.busy = false;
            if (win === w && shown()) draw();
        };
        const cancelRow = async (id) => {
            const w = win;
            const m = mApi();
            const l = w && w.list;
            if (!l || l.busy || !l.data || !m) return;
            const grants = l.sub === 'grants';
            l.busy = id;
            draw();
            try {
                const row = grants ? await m.grantCancel(id) : await m.offerCancel(id);
                const list = grants ? l.data.grants : l.data.offers;
                const i = list.findIndex(r => r.id === id);
                // Server stáhl (jinak by hodil chybu); stav Staženo platí, i kdyby odpověď stav neuvedla
                if (i >= 0) list[i] = { ...list[i], ...(row || {}), status: 'cancelled' };
                deps.showToast('Staženo');
            } catch (e) {
                deps.showToast((e && e.message) || 'Stáhnout se nepodařilo. Zkus to znovu.');
            }
            l.busy = '';
            if (win === w && shown()) draw();
        };
        // ----- Úprava vystavené nabídky (blok 68): skládačka předvyplněná z obsahu nabídky (Nest.mudrlantForm), Uložit ji změní na místě
        // (stejné id, dev_market_system_edit s verzí rev). Dražba s příhozem jen poznámku. Skládačka a pole okna se potom vrátí, jak byly. -----
        const startEdit = (id) => {
            const w = win;
            const l = w && w.list;
            const row = l && l.data && !l.busy ? l.data.offers.find(r => r.id === id) : null;
            if (!row || row.status !== 'open') return;
            const f = Nest.mudrlantForm(row.kind, row.payload);
            if (!f) { deps.showToast('Tenhle obsah upravit nejde.'); return; }
            const price = Nest.cleanPrice(row.price) || { f: 0 };
            w.edit = { id: row.id, rev: Number.isInteger(row.rev) ? row.rev : 0, row, locked: row.mode === 'auction' && row.bids > 0, busy: false,
                snap: { form, pack, price: w.price, item: w.item, n: w.n, mode: w.mode, hours: w.hours, mnote: w.mnote, surprise: w.surprise } };
            form = { ...form, ...f.form };
            if (f.box) pack = { box: { f: f.box.f, i: { ...f.box.i }, e: [...f.box.e], k: [...f.box.k], p: [...f.box.p] }, tab: 'i', item: '', n: 1, error: '' };
            Object.assign(w, { price: { f: price.f || 0, i: { ...(price.i || {}) } }, item: '', n: 1, mode: row.mode === 'auction' ? 'auction' : 'fixed', hours: '', mnote: row.note || '', surprise: f.surprise, error: '', status: '' });
            draw();
        };
        const endEdit = (w) => {
            const e = w && w.edit;
            if (!e) return;
            form = e.snap.form;
            pack = e.snap.pack;
            Object.assign(w, { price: e.snap.price, item: e.snap.item, n: e.snap.n, mode: e.snap.mode, hours: e.snap.hours, mnote: e.snap.mnote, surprise: e.snap.surprise, edit: null, tab: 'list' });
            w.list.sub = 'offers';
        };
        const saveEdit = async () => {
            const w = win;
            const m = mApi();
            const e = w && w.edit;
            if (!e || e.busy || !m || !m.offerEdit) return;
            let body = { id: e.id, rev: e.rev, note: Nest.mudrlantNote(w.mnote) };
            let v = rowView(e.row, false);
            if (!e.locked) {
                const o = offerOf();
                if (o.fail) { w.error = o.fail; w.status = ''; draw(); return; }
                v = o.v;
                body = { ...body, kind: o.b.kind, payload: o.b.payload, price: o.price, mode: w.mode, hours: o.hours };
            }
            e.busy = true; w.error = ''; w.status = '';
            draw();
            try {
                const row = await m.offerEdit(body);
                const list = w.list.data ? w.list.data.offers : [];
                const i = list.findIndex(r => r.id === e.id);
                if (i >= 0 && row) list[i] = { ...list[i], ...row, edits: (list[i].edits || 0) + 1, edited_at: new Date().toISOString() };
                endEdit(w);
                w.status = `Upraveno: ${v && v.card ? `karta ${v.title}` : (v && v.title) || 'nabídka'}.`;
                deps.showToast('Nabídka je upravená');
            } catch (err) {
                e.busy = false;
                w.error = (err && err.message) || 'Uložit se nepodařilo. Zkus to znovu.';
                // Nabídka se mezitím změnila, prodala, skončila či zmizela: zpátky do Přehledu, který se načte znovu
                if (/mezitím změnila|Prodanou|neexistuje/.test(w.error)) endEdit(w);
            }
            if (win !== w) return;
            if (shown()) draw();
            if (!w.edit) loadList(w);
        };
        const onClick = (event) => {
            const w = win;
            if (!w) return;
            const t = event.target;
            // Obsah balíčku v Přehledu: otevřít a Zpět
            const peekBtn = t.closest('[data-box-peek]');
            if (peekBtn && w.tab === 'list' && !w.edit) { w.peek = { id: String(peekBtn.dataset.boxPeek).toLowerCase(), grants: w.list.sub === 'grants' }; draw(); return; }
            if (t.closest('[data-mudr-peek-back]')) { w.peek = null; draw(); return; }
            const editBack = t.closest('[data-mudr-edit-back]');
            if (editBack) { if (w.edit && !w.edit.busy) { endEdit(w); w.error = ''; w.status = ''; draw(); } return; }
            if (t.closest('[data-mudr-save]')) { saveEdit(); return; }
            const editRow = t.closest('[data-mudr-edit]');
            if (editRow && !editRow.disabled) { startEdit(editRow.dataset.mudrEdit); return; }
            if (t.closest('[data-mudr-back]')) { const back = w.back; win = null; if (back) back(); else deps.closeDialog(); return; }
            const tab = t.closest('[data-mudr-tab]');
            if (tab) { w.peek = null; w.tab = tab.dataset.mudrTab; w.error = ''; w.status = ''; draw(); if (w.tab === 'list' && !w.list.data) loadList(w); return; }
            const kind = t.closest('[data-mudr-kind]');
            if (kind) { form = { ...form, kind: kind.dataset.mudrKind }; w.error = ''; draw(); return; }
            // Balíček: přidat, odebrat, vyprázdnit, Překvapení
            if (t.closest('[data-box-add]')) { pack = BalicekUi.addItem(Nest, pack); w.error = ''; w.status = ''; draw(); return; }
            const del = t.closest('[data-box-del]');
            if (del) { pack = BalicekUi.delItem(pack, del.dataset.boxDel); draw(); return; }
            if (t.closest('[data-box-clear]')) { pack = { ...pack, box: { ...pack.box, f: 0, i: {} }, error: '' }; draw(); return; }
            // Překvapení přepíše jen peříčka a předměty, vejce, karty a balíčky karet zůstanou
            if (t.closest('[data-box-surprise]')) { pack = { ...pack, box: { ...pack.box, ...Nest.boxSurprise() }, error: '' }; w.error = ''; w.status = ''; draw(); return; }
            // Záložky balíčku a vejce, karty, balíčky karet (přidat podle polí, klepnutím pryč)
            const boxTab = t.closest('[data-box-tab]');
            if (boxTab) { pack = { ...pack, tab: boxTab.dataset.boxTab, error: '' }; draw(); return; }
            const addEgg = t.closest('[data-box-add-egg]');
            if (addEgg && !addEgg.disabled) { pack = BalicekUi.addTo(pack, 'e', boxEgg(), Nest.BOX_EGG_MAX, 'vajec'); w.error = ''; w.status = ''; draw(); return; }
            const addCard = t.closest('[data-box-add-card]');
            if (addCard && !addCard.disabled) { pack = BalicekUi.addTo(pack, 'k', buildAs('karta').payload.k, Nest.BOX_CARD_MAX, 'karet'); w.error = ''; w.status = ''; draw(); return; }
            const addPack = t.closest('[data-box-add-pack]');
            if (addPack && !addPack.disabled) { pack = BalicekUi.addTo(pack, 'p', ptOf(), Nest.BOX_PACK_MAX, 'balíčky karet'); w.error = ''; w.status = ''; draw(); return; }
            const delBox = t.closest('[data-box-del-egg], [data-box-del-card], [data-box-del-pack]');
            if (delBox) {
                const key = delBox.hasAttribute('data-box-del-egg') ? 'e' : delBox.hasAttribute('data-box-del-card') ? 'k' : 'p';
                const n = Number(delBox.getAttribute(key === 'e' ? 'data-box-del-egg' : key === 'k' ? 'data-box-del-card' : 'data-box-del-pack'));
                pack = BalicekUi.delFrom(pack, key, n);
                draw();
                return;
            }
            // Šance v balíčku: rozbalení se pamatuje (klepnutí ho přepne až po této obsluze)
            const odds = t.closest('[data-pack-odds-toggle]');
            if (odds) { const d = odds.closest('details'); form = { ...form, odds: Boolean(d && !d.open) }; return; }
            const mode = t.closest('[data-mudr-mode]');
            if (mode) { w.mode = mode.dataset.mudrMode === 'auction' ? 'auction' : 'fixed'; w.error = ''; draw(); return; }
            // Cena v okně Burza: přidat předmět (výběr a počet z polí), odebrat klepnutím, vše pryč
            if (t.closest('[data-mudr-cena-add]')) {
                const r = BalicekUi.pickAdd(Nest, w.price.i, w.item, w.n, Nest.MARKET_KINDS_MAX, Nest.MARKET_N_MAX);
                w.price = { ...w.price, i: r.items }; w.item = r.item; w.n = r.n; w.error = r.error;
                draw();
                return;
            }
            const goodDel = t.closest('[data-mudr-cena-del]');
            if (goodDel) { w.price = { ...w.price, i: BalicekUi.pickDel(w.price.i, goodDel.dataset.mudrCenaDel) }; w.error = ''; draw(); return; }
            if (t.closest('[data-mudr-cena-clear]')) { w.price = { ...w.price, i: {} }; w.error = ''; draw(); return; }
            const sub = t.closest('[data-mudr-sub]');
            if (sub) { w.list.sub = sub.dataset.mudrSub === 'offers' ? 'offers' : 'grants'; w.list.page = 0; draw(); return; }
            const page = t.closest('[data-mudr-page]');
            if (page && !page.disabled) { w.list.page = Math.max(0, Number(page.dataset.mudrPage) || 0); draw(); return; }
            const cancel = t.closest('[data-mudr-cancel]');
            if (cancel && !cancel.disabled) { cancelRow(cancel.dataset.mudrCancel); return; }
            if (t.closest('[data-mudr-send]')) { sendGift(); return; }
            if (t.closest('[data-mudr-offer]')) sendOffer();
        };
        // Výběr (select) složí obsah znovu a překreslí náhled; psaní do pole se jen zapamatuje (kurzor zůstane)
        const onInput = (event) => {
            const w = win;
            if (!w) return;
            const t = event.target;
            if (t.matches('[data-mudr-field]')) {
                const key = t.dataset.mudrField;
                form = { ...form, [key]: key === 'phase' ? Number(t.value) || 1 : t.value };
                if (key === 'card' && !t.value) form.pose = '';
                if (t.tagName === 'SELECT') draw();
                return;
            }
            if (t.matches('[data-mudr-to]')) { w.to = t.value; w.error = ''; draw(); return; }
            if (t.matches('[data-mudr-wrap]')) { w.wrap = Nest.cleanWrap(t.value); w.wrapSet = true; draw(); return; }
            if (t.matches('[data-mudr-surprise-check]')) { w.surprise = t.checked; w.error = ''; draw(); return; }
            if (t.matches('[data-box-item]')) { pack = { ...pack, item: t.value, error: '' }; draw(); return; }
            if (t.matches('[data-box-n]')) { pack = { ...pack, n: t.value }; return; }
            if (t.matches('[data-mudr-cena-item]')) { w.item = t.value; return; }
            if (t.matches('[data-mudr-cena-n]')) { w.n = t.value; return; }
            // Peříčka: náhled se obnoví bez překreslení (kurzor zůstane v poli)
            if (t.matches('[data-box-f]')) {
                pack = BalicekUi.setFeathers(Nest, pack, t.value);
                const text = t.closest('[data-mudrlant]') && t.closest('[data-mudrlant]').querySelector('[data-box-text]');
                const b = Nest.boxBuild(pack.box, surpriseOn());
                if (text) text.textContent = (b && Nest.boxText(Nest.boxOf(b.payload))) || 'Zatím prázdný';
                return;
            }
            if (t.matches('[data-mudr-other]')) { w.other = t.value; return; }
            if (t.matches('[data-mudr-note]')) { w.note = t.value; return; }
            if (t.matches('[data-mudr-mnote]')) { w.mnote = t.value; return; }
            if (t.matches('[data-mudr-hours]')) { w.hours = t.value; return; }
            if (t.matches('[data-mudr-f]')) w.price = { ...w.price, f: Math.max(0, Math.min(Nest.MARKET_F_MAX, Math.floor(Number(t.value) || 0))) };
        };

        // ----- Ve Vývojáři: oddíl Od Mudrlanta (otevřít okno) a Poslat do mého účtu ze zkoušky. h = { button, opt, sel } z okna Vývojář -----
        let sendRef = '';
        let sending = false;
        const KIND_WORD = { egg: 'Vejce', tvor: 'Dospělý', mlady: 'Mladý', karta: 'Karta' };
        const itemLabel = (item) => `${KIND_WORD[item.kind]}: ${item.title}${item.kind === 'karta' ? `, ${styleName(item.s)}` : ''}`;
        const devText = (text, attrs = '') => `<p ${attrs} class="text-[11.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">${esc(text)}</p>`;
        // Oddíl jen pro přihlášený účet; než server odpoví, čeká se, a když účet v dev_admins není, oddíl zmizí
        const devInner = (h) => {
            const a = adminState();
            if (!mApi() || !signed() || a.ok === false) return '';
            if (a.ok === null) return devText('Ověřuji dev_admins', 'data-mudrlant-dev-wait');
            const open = h.button('data-nest-dev="mudrlant"', 'Dárek a burza od Mudrlanta', '!bg-amber-700 !text-white w-full');
            if (!(deps.devTrial && deps.devTrial())) return `${open}${devText('Poslat do mého účtu jde ze zkoušky: nejdřív použij některý nástroj.')}`;
            const items = Nest.mudrlantItems(load());
            if (!items.length) return `${open}${devText('Ve zkoušce zatím není tvor, vejce ani karta.')}`;
            const ref = items.some(i => i.ref === sendRef) ? sendRef : items[0].ref;
            return `${open}<div class="flex gap-1"><select data-mudrlant-ref aria-label="Co poslat do mého účtu" class="${h.sel}">${items.map(i => h.opt(i.ref, itemLabel(i), ref)).join('')}</select>${h.button('data-nest-dev="mudrlant-send"', 'Poslat do mého účtu')}</div>`;
        };
        const devHtml = (h) => { const inner = devInner(h); return inner ? `<div data-mudrlant-dev class="flex flex-col gap-1">${inner}</div>` : ''; };
        // Ověření dev_admins doběhne později: oddíl se doplní na místě (okno se nepřekreslí, posun zůstane), bez práv zmizí
        const devFill = (overlay, h) => {
            if (adminKnown() || !overlay) return;
            checkAdmin().then(() => {
                const box = overlay.querySelector('[data-mudrlant-dev]');
                if (!box || !box.isConnected) return;
                const inner = devInner(h);
                if (inner) box.innerHTML = inner; else (box.closest('section') || box).remove();
            });
        };
        const sendMine = async (button) => {
            const m = mApi();
            const to = me();
            if (!m || !UUID.test(to) || !adminNow()) { deps.showToast(NOT_ADMIN); return; }
            const box = button.closest('[data-mudrlant-dev]');
            const sel = box && box.querySelector('[data-mudrlant-ref]');
            sendRef = sel ? sel.value : '';
            const item = Nest.mudrlantItem(load(), sendRef);
            if (!item.ok) { deps.showToast(item.reason); return; }
            if (sending) return;
            sending = true;
            button.disabled = true;
            try {
                await m.grant({ to, kind: item.kind, payload: item.payload, note: 'Ze zkoušky' });
                deps.showToast('Posláno do tvého účtu. Najdeš to v Burze › Kamarádi › Dárky.');
            } catch (e) {
                deps.showToast((e && e.message) || 'Dárek se nepodařilo poslat. Zkus to znovu.');
            }
            sending = false;
            if (button.isConnected) button.disabled = false;
        };

        return { adminKnown, adminNow, checkAdmin, devFill, devHtml, openMudrlant, sendMine };
    };
    return { create, POSES, poseOf };
});

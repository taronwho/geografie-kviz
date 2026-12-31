// Hnízdo: okno Od Mudrlanta (jen účet v dev_admins, docs/sovicka/34b-mudrlant.md), část ovladače nest-ui.js. Skládačka obsahu
// z obrázků (vejce, dospělý, mladý tvor, karta, balíček karet, balíček věcí; dlaždice a výběry kreslí nest-mudrlant-vyber-ui.js),
// Dárek (komu: můj účet, přítel, kterýkoli hráč podle přezdívky, nest-mudrlant-komu-ui.js; kdy: hned, nebo den a čas, nest-mudrlant-kdy-ui.js; poznámka; Poslat), Burza (cena v peříčkách
// a věcech, pevná cena bez časového omezení či dražba s platností v hodinách; Vystavit) a Přehled dárků a nabídek (Zrušit, Vzít zpět). Ve Vývojáři navíc Poslat do
// mého účtu ze zkušebního Hnízda (obsah bez údajů o péči). Server obsah přísně ověří (blok 60) a vrátí českou větu. createController
// v nest-ui.js volá create(ctx); kroky okna se vejdou bez posouvání. Žádné inline styly (CSP). Blok 67: na Burzu i balíček karet
// zvoleného typu s rozbalovací „Šancí v balíčku“ (nest-balicky-ui.js) a v dárku Balíček i vejce, karty a balíčky karet (záložky).
// Blok 68: na Burzu i balíček věcí (stejná skládačka jako dárek Balíček) se zaškrtávátkem Balíček překvapení a v Přehledu u živé
// nabídky Upravit: stejná skládačka předvyplněná z nabídky (Nest.mudrlantForm), Uložit ji změní na místě (dražba s příhozem jen poznámku).
// Schéma 104: naplánovaný dárek (v Přehledu nahoře s dnem a časem doručení, jde zrušit), samotný balíček karet i jako dárek a tvorové
// v balíčku věcí. Schéma 106: nepřijatý dárek jde v Přehledu i Upravit (obsah, poznámka, obal, u naplánovaného den a čas), dokud si ho
// hráč nevezme. Podokna okna: win.pick (výběr z obrázků), win.add (vejce, karta či tvor do balíčku věcí), win.peek (obsah balíčku),
// win.who (hledání hráče podle přezdívky).
(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(node ? require('./nest-mudrlant-vyber-ui.js') : root.MudrlantNestMudrlantVyberUi, node ? require('./nest-mudrlant-kdy-ui.js') : root.MudrlantNestMudrlantKdyUi, node ? require('./nest-mudrlant-komu-ui.js') : root.MudrlantNestMudrlantKomuUi, node ? require('./nest-mudrlant-prani-ui.js') : root.MudrlantNestMudrlantPraniUi);
    if (node) module.exports = api;
    else root.MudrlantNestMudrlantUi = api;
})(typeof self !== 'undefined' ? self : this, (Vyber, Kdy, Komu, PraniUi) => {
    'use strict';
    const { POSES, poseOf } = Vyber;
    // Druhy obsahu, stejné pro dárek i Burzu: balíček karet je jeden balíček karet, balíček věcí skládá peříčka, předměty, vejce, karty,
    // tvory i balíčky karet; pomůcka (i ochrana série, schéma 105) jde jen darovat, na Burze ani v ní balíček věcí pomůcky nemá
    const KINDS = [['egg', 'Vejce'], ['tvor', 'Dospělý'], ['mlady', 'Mladý'], ['karta', 'Karta'], ['pack', 'Balíček karet'], ['balicek', 'Balíček věcí'], ['pomucka', 'Pomůcka']];
    // Co se skládá do balíčku věcí (win.add): záložka skládačky, klíč obsahu, nejvýš kusů a slovo do hlášky
    const ADD = { egg: ['e', 'BOX_EGG_MAX', 'vajec', 'Vejce do balíčku'], karta: ['k', 'BOX_CARD_MAX', 'karet', 'Karta do balíčku'], tvor: ['t', 'BOX_BEING_MAX', 'tvory', 'Tvor do balíčku'], mlady: ['t', 'BOX_BEING_MAX', 'tvory', 'Tvor do balíčku'] };
    const EMPTY = 'Balíček je prázdný: přidej peříčka, předměty, vejce, karty, tvora nebo balíček karet.';
    const NO_TOOLS = 'pomůcky na Burzu nejdou';
    const LOCKED = 'Dražba už má příhoz, změnit jde jen poznámka.';
    const GRANT_STATUS = { sent: 'Čeká ve schránce', claimed: 'Přijato', declined: 'Odmítnuto', cancelled: 'Vzato zpět' };
    const OFFER_STATUS = { open: 'Na burze', sold: 'Prodáno', expired: 'Vypršelo', cancelled: 'Zrušeno' };
    // Řádků na stránce Přehledu: velký balíček má v dárku navíc den doručení a poznámku, proto jich je na stránce míň
    const LIST_PAGE = { grants: 3, offers: 4 };
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const NOT_ADMIN = 'Tenhle účet není v dev_admins (návod v docs/SUPABASE.md).';

    const create = (ctx) => {
        const { BalicekUi, BalickyUi, BTN, BTN_SOFT, Card, deps, eggImg, esc, feather, img, KartaUi, load, Nest, ObsahUi, plural, PomuckyUi, RozbaleniUi, thumb, tint, today } = ctx;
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
        // re: druh skutečného vejce ('' = nabarvené či super vejce podle s a ec), nt a nat: jeho nátěr, esp: druh z nabarveného vejce,
        // sp: druh tvora; pt: typ balíčku karet; ac a dk: barva a karta v dospělosti u vejce a mladého tvora ('' = náhodná, schémata 70 a 72),
        // dp: póza té karty (null = náhodná, schéma 120)
        let form = { kind: 'egg', re: Nest.REAL_IDS[0], nt: 'hrac', nat: Nest.mudrlantPaint(Nest.REAL_IDS[0]), s: 'ovalne-kropenate', ec: 'kremova', esp: '', sp: '', col: 'puvodni', ac: '', dk: '', dp: null, phase: 2, name: '', card: '', pose: '', pt: 'liga', pom: 'serie', pn: 1 };
        // Balíček věcí: obsah { f, i, e (vejce), k (karty), p (typy balíčků karet), t (tvorové), u (pomůcky) }, záložka tab, vybraný předmět a počet
        // kusů (BalicekUi.addItem)
        const emptyBox = () => ({ f: 0, i: {}, e: [], k: [], p: [], t: [], u: {} });
        let pack = { box: emptyBox(), tab: 'i', item: '', n: 1, error: '' };
        const vyber = Vyber.create({ BalickyUi, Card, eggImg, esc, img, INPUT, KartaUi, Nest, thumb, today });
        const boxH = () => ({ esc, img, feather, Nest, SEL, INPUT, BTN_SOFT });
        const ptOf = () => (Nest.isPackType(form.pt) ? form.pt : 'liga');
        // Druh, který se právě skládá: v podokně balíčku věcí to, co se do něj přidává
        const kindNow = () => (win && win.add) || kindOn();
        // Pomůcka jde jen darovat: na Burze je místo ní první druh a z balíčku věcí se tam vynechá (v dárku zůstane)
        const marketNow = () => Boolean(win && (win.tab === 'market' || (win.edit && !win.edit.gift)));
        const kindOn = () => (form.kind === 'pomucka' && marketNow() ? 'egg' : form.kind);
        const boxNow = () => (marketNow() ? { ...pack.box, u: {} } : pack.box);
        const tabNow = () => (pack.tab === 'u' && marketNow() ? 'i' : pack.tab);
        const buildAs = (kind) => (kind === 'pack' ? Nest.packBuild(ptOf()) : kind === 'pomucka' ? Nest.mudrlantGift({ ...form, kind }, today()) : vyber.buildAs(form, kind));
        // Balíček překvapení jen na Burze (záložka Burza a úprava nabídky), dárek ho nezná
        const surpriseOn = () => Boolean(win && win.surprise && marketNow());
        const build = () => (kindOn() === 'balicek' ? Nest.boxBuild(boxNow(), surpriseOn()) : buildAs(kindOn()));
        // Obsah dárku: samotný balíček karet jde do schránky jako balíček s jediným balíčkem karet (Nest.mudrlantGift)
        const buildGift = () => (form.kind === 'pack' ? Nest.mudrlantGift({ kind: 'pack', pt: ptOf() }, today()) : build());
        const styleName = (s) => (Card && Card.CARD_STYLES && Card.CARD_STYLES[s] ? Card.CARD_STYLES[s].name : s);
        // Balíček: jako dárek (Balíček od Mudrlanta), na Burze jako nabídka (Balíček věcí, Balíček překvapení)
        const viewOf = (b, market = false) => (!b ? null : b.kind === 'balicek' && !market ? Nest.giftRowView({ ...b, system: true }) : Nest.marketView(b.payload, b.kind));
        const packPic = (t, cls) => (BalickyUi ? BalickyUi.thumbHtml(t, cls) : '');
        // Karta v Přehledu: skutečná karta (nest-burza-karta-ui.js), klepnutí ji zvětší a jde s ní otáčet; bez modulu karet zástupce s tvorem
        const cardMini = (card, cls, mark, key) => (KartaUi
            ? KartaUi.thumb({ key, card, mark }, cls, { label: `${Nest.SPECIES[card.sp] ? Nest.SPECIES[card.sp].short : ''}, ${styleName(card.s)}`, attrs: `data-mudr-card="${esc(card.s)}"` })
            : vyber.cardPic(card, cls));
        // Barva dospělého, karta v dospělosti a její póza předem zvolené u vejce či mladého tvora (Nest.presetCol, presetCard, presetPose):
        // „ · v dospělosti Půlnoční, karta Zlato“. Vidí je jen správce tady v okně Mudrlanta; hráči je okno rozbalení, Burza ani Historie
        // neprozradí (překvapení až v dospělosti)
        const grownText = (c) => {
            const col = Nest.presetCol ? Nest.presetCol(c) : '';
            const dk = Nest.presetCard ? Nest.presetCard(c) : '';
            const dp = Nest.presetPose ? Nest.presetPose(c) : null;
            const parts = [col ? Nest.COLORS[col].name : '', dk ? `karta ${styleName(dk)}` : '', dp ? `póza ${Vyber.poseWords(Nest, dp, c.sp || (c.re && c.re.f ? c.re.s : '')).toLowerCase()}` : ''].filter(Boolean);
            return parts.length ? ` · v dospělosti ${parts.join(', ')}` : '';
        };
        const opt = (value, label, current) => `<option value="${esc(value)}"${String(value) === String(current) ? ' selected' : ''}>${esc(label)}</option>`;
        // Záložky balíčku věcí: Věci (peříčka a předměty) rovnou, vejce, karty, tvorové a balíčky karet tlačítkem Přidat, které otevře
        // stejnou skládačku či výběr z obrázků jako samostatný dárek; dlaždice pod ním = co už v balíčku je (klepnutím pryč)
        const chosenCard = (k) => (KartaUi ? KartaUi.thumb({ key: `nahled|balicek|${k.sp}|${k.s}|${k.c || ''}|${k.o ? Object.entries(k.o).join(',') : ''}`, card: k, mark: 'nahled' }, 'h-9 w-[1.6rem]', { open: false, label: Nest.SPECIES[k.sp].short }) : vyber.cardPic(k, 'h-9 w-[1.6rem]'));
        const BOX_ADD = {
            e: ['egg', 'Přidat vejce', 'BOX_EGG_MAX', 'vajec', 'Klepnutím na vejce ho z balíčku zase odebereš.', (c) => ({ art: thumb(c, 'h-8 w-8'), name: `${Nest.eggName(c)}${grownText(c)}` })],
            k: ['karta', 'Přidat kartu', 'BOX_CARD_MAX', 'karet', 'Klepnutím na kartu ji z balíčku zase odebereš.', (k) => ({ art: chosenCard(k), name: `karta ${Nest.SPECIES[k.sp].short}, ${styleName(k.s)}` })],
            t: ['tvor', 'Přidat tvora', 'BOX_BEING_MAX', 'tvory', 'Dospělý přijde do krajiny, mladý do volného hnízda.', (c) => ({ art: thumb(BalickyUi ? BalickyUi.beingLook(Nest, c) : c, 'h-8 w-8'), name: `${c.name || Nest.SPECIES[c.sp].short}${grownText(c)}` })],
            u: ['pomucka', 'Přidat pomůcku', '', '', 'Nejvýš tolik, kolik jich hráč může mít. Klepnutím na pomůcku ji zase odebereš.', ([id, n]) => ({ art: `${PomuckyUi ? PomuckyUi.picHtml({ img, Nest }, id, 'h-8 w-8') : ''}<span class="hn-chip absolute -right-1 -top-1.5 rounded-full px-1 text-[9.5px] font-black tabular-nums">${n}</span>`, name: `${Nest.POMUCKY[id].name} ${n}×` })],
            p: ['pack', 'Přidat balíček karet', 'BOX_PACK_MAX', 'balíčky karet', 'Klepnutím na balíček ho zase odebereš.', (t) => ({ art: packPic(t, 'h-9 w-[1.6rem]'), name: Nest.packTypeName(t) })]
        };
        const boxTabHtml = () => {
            const add = BOX_ADD[tabNow()];
            if (!add) return BalicekUi.composerHtml(boxH(), pack);
            const [key, label, maxKey, word, hint, view] = add;
            const tools = tabNow() === 'u';
            const list = tools ? Nest.POMUCKA_IDS.filter(id => pack.box.u[id]).map(id => [id, pack.box.u[id]]) : pack.box[tabNow()] || [];
            const max = tools ? Infinity : Nest[maxKey];
            return `<button type="button" data-box-new="${key}" ${list.length >= max ? 'disabled' : ''} class="${BTN_SOFT} w-full !text-[13px]"><i data-lucide="plus" class="h-4 w-4"></i>${label}</button>
                ${BalicekUi.chosenHtml(boxH(), key, list.map(view), tools ? hint : `Nejvýš ${max} ${word}. ${hint}`)}`;
        };
        // Balíček překvapení (blok 68, jen na Burze): obsah hráči uvidí až po koupi či vyhrané dražbě. Zaškrtávátko je v náhledu místo
        // názvu (druh říká záložka Balíček věcí), věta pod obsahem; samostatný řádek by se na 360×640 nevešel
        const surpriseHtml = () => ({
            head: `<label data-mudr-surprise class="flex cursor-pointer items-center gap-1.5"><input type="checkbox" id="mudr-surprise" data-mudr-surprise-check ${win && win.surprise ? 'checked' : ''} aria-describedby="mudr-surprise-hint" class="hn-burza-check h-4 w-4 shrink-0"><span data-box-title class="hn-ink min-w-0 wrap-anywhere text-[13px] font-black leading-tight">${esc(Nest.BOX_SURPRISE_TITLE)}</span></label>`,
            without: Object.keys(pack.box.u).length ? NO_TOOLS : '',
            foot: '<span id="mudr-surprise-hint" data-mudr-surprise-hint class="hn-ink-2 block text-[11px] font-semibold leading-snug">Obsah nebude na Burze vidět</span>'
        });
        const composerHtml = (b, market) => {
            const kinds = KINDS.filter(([id]) => !market || id !== 'pomucka');
            // Šest až sedm druhů v řádku: menší písmo, názvy balíčků na dva řádky, šířka podle délky slova
            const kindTabs = `<div role="group" aria-label="Co" class="hn-tabs grid shrink-0 ${market ? 'grid-cols-6 gap-1' : 'grid-cols-[62fr_86fr_69fr_63fr_78fr_78fr_96fr] gap-0.5'} rounded-2xl p-1">${kinds.map(([id, label]) => `<button type="button" data-mudr-kind="${id}" aria-pressed="${kindOn() === id}" class="${kindOn() === id ? 'hn-tab-on' : 'hn-tab'} min-h-[2.25rem] min-w-0 rounded-xl px-0 ${market ? 'text-[11px]' : 'text-[10.5px]'} font-black leading-[1.1] tracking-tight">${label}</button>`).join('')}</div>`;
            if (kindOn() === 'balicek') {
                return `${kindTabs}${BalicekUi.previewHtml(boxH(), b ? Nest.boxOf(b.payload) : null, '', market ? surpriseHtml() : null)}${BalicekUi.tabsHtml(boxH(), pack.box, tabNow(), market)}${boxTabHtml()}`;
            }
            // Balíček karet: obal (klepnutím výběr ze všech obalů) a šance (podokno)
            if (kindOn() === 'pack') return `${kindTabs}${BalickyUi ? BalickyUi.previewHtml(Nest, ptOf(), 'data-mudr-slot="pt"', 'data-mudr-slot="odds"') : ''}`;
            return `${kindTabs}${vyber.composerHtml(form, kindOn())}`;
        };
        // Podokno Přidat do balíčku: stejné dlaždice jako samostatný dárek, u tvora přepínač Dospělý a Mladý
        const addHtml = () => {
            const kind = win.add;
            const beings = kind === 'tvor' || kind === 'mlady'
                ? `<div role="group" aria-label="Jaký tvor" class="hn-tabs grid shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">${[['tvor', 'Dospělý'], ['mlady', 'Mladý']].map(([id, label]) => `<button type="button" data-mudr-add-kind="${id}" aria-pressed="${kind === id}" class="${kind === id ? 'hn-tab-on' : 'hn-tab'} min-h-[2.25rem] rounded-xl text-[12px] font-black">${label}</button>`).join('')}</div>` : '';
            return `${beings}${vyber.composerHtml(form, kind)}`;
        };

        // ----- Okno: win = { tab: gift | market | list, to: me | <id hráče>, found (nalezení podle přezdívky), who (hledání: { q, rows, error }), note, plan (null = hned, jinak { d, t }), wrap, wrapSet, price,
        // item, n (předmět do ceny), mode, hours, mnote, friends, pick (otevřený výběr z obrázků), pickNew (právě otevřený), add (co se přidává
        // do balíčku věcí), busy, error, status, back (Zpět do Vývojáře), list: { data, sub: grants | offers, page, busy (id), error } } -----
        let win = null;
        const shown = () => typeof document !== 'undefined' && Boolean(document.querySelector('#dialog-overlay [data-mudrlant]'));
        const TABS = [['gift', 'Dárek'], ['market', 'Burza'], ['list', 'Přehled'], ['prani', 'Přání']];
        const note = (text, attrs = '') => `<p ${attrs} class="hn-panel hn-ink-2 rounded-2xl px-3 py-2 text-[12.5px] font-semibold leading-snug">${esc(text)}</p>`;
        const loading = (text) => `<p data-mudr-loading class="hn-ink-2 flex items-center justify-center gap-2 py-6 text-[13px] font-semibold"><i data-lucide="loader" class="h-4 w-4 motion-safe:animate-spin"></i>${esc(text)}</p>`;
        const goodName = (id) => (Nest.ITEMS[id] ? Nest.ITEMS[id].name : id);
        const priceText = (price) => [price.f ? plural(price.f, 'peříčko', 'peříčka', 'peříček') : '', ...Object.entries(price.i || {}).map(([id, n]) => `${goodName(id)} ${n}×`)].filter(Boolean).join(', ');
        const whenText = (value) => { const t = new Date(value); return Number.isFinite(t.getTime()) ? `${t.getDate()}. ${t.getMonth() + 1}. ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}` : ''; };
        const toName = (w) => (w.to === 'me' ? 'tvůj účet' : Komu.nameOf(w.to, w.friends, w.found));
        const whoH = () => ({ esc, INPUT, opt, ROW: 'hn-panel flex min-h-[2.75rem] w-full items-center gap-2.5 rounded-2xl px-2.5 py-1 text-left', avatar: (deps.trade && deps.trade.avatar) || null });
        const giftHtml = () => {
            const w = win;
            const toSel = `<select id="mudr-to" data-mudr-to aria-label="Komu" class="${SEL}">${Komu.optionsHtml(whoH(), w.to, w.friends, w.found)}</select>`;
            // Vzhled dárku (oddíl 34c): obal, ve kterém dárek přijde a rozbalí se; výchozí podle dne doručení (Nest.wrapForDay)
            // Úprava dárku (schéma 106): komu jde, se nemění; den a čas jen u naplánovaného, doručenému se čas změnit nedá
            const e = w.edit;
            const first = e ? `<p data-mudr-edit-to class="hn-ink min-w-0 flex-1 wrap-anywhere px-1 text-[12.5px] font-black leading-tight">Pro: ${esc(e.row.to)}${e.when ? '' : '<span class="hn-ink-2 block text-[11px] font-semibold leading-snug">Dárek už má ve schránce, zatím nepřijatý.</span>'}</p>${e.when ? Kdy.tabsHtml(w.plan) : ''}`
                : `<label for="mudr-to" class="hn-ink-2 w-10 shrink-0 px-1 text-[11.5px] font-black">Komu</label><div class="min-w-0 flex-1">${toSel}</div>${Kdy.tabsHtml(w.plan)}`;
            return `<div data-mudr-gift class="flex flex-col gap-1"><div class="flex items-center gap-1">${first}</div>
                ${Kdy.fieldsHtml({ esc, INPUT }, w.plan)}
                <div class="flex items-center gap-1"><span data-mudr-wrap-box class="flex w-[45%] shrink-0 items-center gap-1">${wrapHtml()}</span>
                <input id="mudr-note" data-mudr-note maxlength="${Nest.MUDRLANT_NOTE_MAX}" autocomplete="off" value="${esc(w.note)}" placeholder="Poznámka pro hráče" aria-label="Poznámka pro hráče (nepovinná)" class="${INPUT} min-w-0 flex-1"></div></div>`;
        };
        // Obal s malým obrázkem; v nabídce jen název (Vánoční, Narozeninový), obrázek vedle říká, že jde o obal
        const wrapHtml = () => {
            const wrap = Nest.cleanWrap(win.wrap);
            return `<span data-mudr-wrap-art="${esc(wrap)}" class="flex h-9 w-9 shrink-0 items-center justify-center">${img(Nest.wrapArt(wrap), 'hn-wrap-art h-9 w-9 object-contain')}</span><select id="mudr-wrap" data-mudr-wrap aria-label="Vzhled dárku" class="${SEL}">${Nest.WRAP_IDS.map(id => opt(id, Nest.WRAPS[id].name, wrap)).join('')}</select>`;
        };
        // Tlačítko říká, kdy dárek přijde: Poslat hned, nebo Naplánovat na 24. 12. v 18:00
        const sendLabel = () => { const at = win.plan ? Kdy.text(Kdy.join(win.plan)) : ''; return win.busy ? 'Posílám' : !win.plan ? 'Poslat hned' : at ? `Naplánovat na ${at}` : 'Naplánovat'; };
        const sendInner = () => `<i data-lucide="${win.busy ? 'loader' : win.plan ? 'clock' : 'send'}" class="h-4 w-4 shrink-0${win.busy ? ' motion-safe:animate-spin' : ''}"></i><span>${esc(sendLabel())}</span>`;
        // Den doručení řídí obal, dokud ho správce sám nezmění
        const autoWrap = () => { const w = win; if (!w.wrapSet) w.wrap = Nest.wrapForDay((w.plan && w.plan.d) || today()); };
        // Změna dne či času jen doplní obal a tlačítko (pole zůstanou, výběr dne v telefonu se nezavře)
        const syncPlan = (scope) => {
            autoWrap();
            const box = scope.querySelector('[data-mudr-wrap-box]');
            if (box) box.innerHTML = wrapHtml();
            const send = scope.querySelector('[data-mudr-send]');
            if (send) { send.innerHTML = sendInner(); if (deps.renderIcons) deps.renderIcons(send); }
            if (RozbaleniUi) RozbaleniUi.fallback(scope);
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
        const rowPic = (v, row, grant) => (!v ? '' : v.pack ? packPic(v.pack, 'h-10 w-7') : v.pomucka && PomuckyUi ? PomuckyUi.picHtml({ img, Nest }, v.pomucka, 'h-10 w-10 shrink-0') : v.kind === 'balicek' ? BalicekUi.thumbHtml({ img }, 'h-10 w-10 shrink-0') : v.card ? cardMini(v.card, 'h-10 w-7', grant ? '' : 'prodej', `burza|${String(row.id).toLowerCase()}`) : thumb(v.c, 'h-10 w-10 shrink-0'));
        // Obsah balíčku (nest-balicek-obsah-ui.js): v Přehledu řádek ikon s počty (i u balíčku překvapení, správce obsah zná), klepnutím
        // okno Obsah balíčku s úplným seznamem; karta pod klíčem, pod kterým ji hráč dostane (u nabídky s vodoznakem Na prodej)
        const obsahH = (grant) => ({ esc, img, feather, Nest, thumb, styleName, cardThumb: KartaUi ? (key, card, cls) => cardMini(card, '', cls, grant ? '' : 'prodej', key) : null });
        // Samotný balíček karet ho nepotřebuje, co v něm je, říká jeho název
        const boxStrip = (v, row, grant) => (ObsahUi && v && v.kind === 'balicek' && v.box && !v.pack && !v.pomucka ? `<span class="mt-1 block w-full">${ObsahUi.stripHtml(obsahH(grant), v.box, String(row.id).toLowerCase(), undefined, 4)}</span>` : '');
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
        const lineTitle = (v, grants) => (!v ? 'Neznámý obsah' : v.card ? `Karta: ${v.title}, ${styleName(v.card.s)}` : v.pack || v.pomucka ? v.title : v.kind === 'balicek' ? `${grants ? 'Balíček' : v.title}: ${v.text}` : v.title);
        const listHtml = () => {
            const l = win.list;
            const d = l.data;
            const grants = l.sub === 'grants';
            const rows = d ? (grants ? d.grants : d.offers) : [];
            const size = LIST_PAGE[grants ? 'grants' : 'offers'];
            const pages = Math.max(1, Math.ceil(rows.length / size));
            l.page = Math.min(l.page, pages - 1);
            const subs = `<div role="tablist" aria-label="Přehled" class="hn-tabs grid shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">${[['grants', 'Dárky'], ['offers', 'Nabídky']].map(([id, label]) => `<button type="button" role="tab" data-mudr-sub="${id}" aria-selected="${l.sub === id}" class="${l.sub === id ? 'hn-tab-on' : 'hn-tab'} min-h-[2.25rem] rounded-xl text-[12.5px] font-black">${label}${d ? ` ${(id === 'grants' ? d.grants : d.offers).length}` : ''}</button>`).join('')}</div>`;
            const line = (row) => {
                const v = rowView(row, grants);
                const title = lineTitle(v, grants);
                // Balíček: co v něm je, ukazuje řádek ikon přes celou šířku pod textem, v názvu se proto neopakuje
                const strip = boxStrip(v, row, grants);
                const name = strip ? (grants ? 'Balíček' : v.title) : title;
                const open = grants ? row.status === 'sent' : row.status === 'open';
                // Naplánovaný dárek (schéma 104): na vlastním řádku den a čas, kdy přijde, pod ním komu; hráč o něm do té doby neví
                const planned = open && grants && row.planned && row.when ? Kdy.text(row.when) : '';
                const status = grants ? `Pro: ${row.to}${planned ? '' : ` · ${row.status === 'cancelled' && row.when ? 'Zrušeno' : row.rest && row.status === 'sent' ? 'Zbytek dárku, čeká na místo' : GRANT_STATUS[row.status] || row.status}`}`
                    : `${row.mode === 'auction' ? 'Dražba' : 'Pevná cena'} · ${OFFER_STATUS[row.status] || row.status}${row.buyer ? `: ${row.buyer}` : row.bidder ? ` · vede ${row.bidder} (${row.bid})` : ''}${open && row.ends_at ? ` do ${whenText(row.ends_at)}` : open && row.mode !== 'auction' ? ' · neomezeně' : ''}`;
                // Nabídka: cena, poznámka a kdy naposledy upravená (blok 68)
                const extra = [grants ? (row.note ? `„${row.note}“` : '') : priceText(row.price || {}), grants ? '' : row.note, row.edits ? `upraveno ${whenText(row.edited_at)}`.trim() : ''].filter(Boolean).join(' · ');
                const busy = l.busy === row.id;
                // Živá nabídka a nepřijatý dárek: Upravit (skládačka umí obsah přečíst) nad Zrušit; dárek ve schránce má místo Zrušit Vzít zpět
                const editable = open && Boolean(Nest.mudrlantForm(row.kind, row.payload));
                const small = `${BTN_SOFT} ${editable ? '!min-h-[2rem]' : '!min-h-[2.25rem]'} shrink-0 !px-2 !text-[12px]`;
                const word = grants && !planned ? 'Vzít zpět' : 'Zrušit';
                const cancel = `<button type="button" data-mudr-cancel="${esc(row.id)}" ${l.busy ? 'disabled' : ''} aria-label="${esc(`${word} ${grants ? 'dárek' : 'nabídku'}: ${title}`)}" class="${small}"><i data-lucide="${busy ? 'loader' : grants && !planned ? 'undo-2' : 'x'}" class="h-4 w-4${busy ? ' motion-safe:animate-spin' : ''}"></i>${word}</button>`;
                const edit = editable ? `<button type="button" data-mudr-edit="${esc(row.id)}" ${l.busy ? 'disabled' : ''} aria-label="${esc(`Upravit ${grants ? 'dárek' : 'nabídku'}: ${title}`)}" class="${small}"><i data-lucide="pencil" class="h-4 w-4"></i>Upravit</button>` : '';
                const actions = !open ? '' : edit ? `<span data-mudr-row-actions class="flex shrink-0 flex-col gap-1">${edit}${cancel}</span>` : cancel;
                return `<div data-mudr-row="${esc(row.id)}" data-mudr-state="${esc(row.status)}"${planned ? ` data-mudr-planned="${esc(row.when)}"` : ''} class="hn-panel rounded-2xl p-1.5"><div class="flex items-center gap-2">${rowPic(v, row, grants)}<span class="min-w-0 flex-1"><span class="hn-ink block wrap-anywhere text-[12.5px] font-black leading-tight">${esc(name)}</span>${planned ? `<span data-mudr-comes class="hn-ink flex items-center gap-1 text-[11.5px] font-black leading-snug"><i data-lucide="clock" class="h-3.5 w-3.5 shrink-0"></i>Přijde ${esc(planned)}</span>` : ''}<span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">${esc(status)}</span>${extra ? `<span class="hn-ink-2 block wrap-anywhere text-[10.5px] font-semibold leading-snug">${esc(extra)}</span>` : ''}</span>${actions}</div>${strip}</div>`;
            };
            const pager = pages > 1 ? `<div data-mudr-pager class="flex items-center justify-center gap-2">
                <button type="button" data-mudr-page="${l.page - 1}" ${l.page ? '' : 'disabled'} aria-label="Předchozí stránka" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-left" class="h-5 w-5"></i></button>
                <span class="hn-ink-2 min-w-[3.5rem] text-center text-[12px] font-black tabular-nums">${l.page + 1} / ${pages}</span>
                <button type="button" data-mudr-page="${l.page + 1}" ${l.page < pages - 1 ? '' : 'disabled'} aria-label="Další stránka" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-40"><i data-lucide="chevron-right" class="h-5 w-5"></i></button></div>` : '';
            const body = l.error ? note(l.error, 'data-mudr-list-error role="alert"') : !d ? loading('Načítám přehled')
                : !rows.length ? note(grants ? 'Mudrlant zatím nic neposlal.' : 'Mudrlant zatím nic nevystavil.', 'data-mudr-list-empty')
                    : `<div data-mudr-rows class="flex flex-col gap-1">${rows.slice(l.page * size, (l.page + 1) * size).map(line).join('')}</div>${pager}`;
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
            const b = build();
            // Při úpravě místo záložek řádek Úprava nabídky (Zpět vede do Přehledu)
            const peek = Boolean(w.peek && w.tab === 'list' && !e && ObsahUi);
            // Podokno skládačky: výběr z obrázků, pod ním případně podokno Přidat do balíčku
            const pick = !peek && (w.tab !== 'list' || e) ? w.pick : '';
            const add = !peek && !pick && (w.tab !== 'list' || e) ? w.add : '';
            const who = !peek && !pick && !add && !e && w.tab === 'gift' ? w.who : null;
            const head = (icon, text, attrs) => `<p ${attrs} class="hn-panel hn-ink flex min-h-[2.25rem] shrink-0 items-center gap-1.5 rounded-2xl px-3 text-[12.5px] font-black"><i data-lucide="${icon}" class="h-4 w-4 shrink-0"></i>${esc(text)}</p>`;
            const tabs = pick ? head('sparkles', vyber.title(kindNow(), pick), 'data-mudr-pick-title') : add ? head('package', ADD[add][3], 'data-mudr-add-title') : who ? head('search', 'Komu poslat dárek', 'data-mudr-who-title')
                : peek ? `<p data-mudr-peeking class="hn-panel hn-ink flex min-h-[2.25rem] shrink-0 items-center gap-1.5 rounded-2xl px-3 text-[12.5px] font-black"><i data-lucide="eye" class="h-4 w-4 shrink-0"></i>Obsah balíčku</p>`
                // Chyba při úpravě dárku stojí v hlavičce místo názvu: skládačka s dnem a časem nemá na nízkém telefonu volný řádek
                : e && e.gift && w.error ? `<p data-mudr-editing data-mudr-error role="alert" class="hn-panel flex min-h-[2.25rem] shrink-0 items-center gap-1.5 rounded-2xl px-3 text-[12.5px] font-black leading-tight text-red-700 dark:text-red-300"><i data-lucide="info" class="h-4 w-4 shrink-0"></i><span class="min-w-0 wrap-anywhere">${esc(w.error)}</span></p>`
                : e ? `<p data-mudr-editing class="hn-panel hn-ink flex min-h-[2.25rem] shrink-0 items-center gap-1.5 rounded-2xl px-3 text-[12.5px] font-black"><i data-lucide="pencil" class="h-4 w-4 shrink-0"></i>${e.gift ? 'Úprava dárku' : 'Úprava nabídky na Burze'}</p>`
                : `<div role="tablist" aria-label="Od Mudrlanta" class="hn-tabs grid shrink-0 grid-cols-4 gap-1 rounded-2xl p-1">${TABS.map(([id, label]) => `<button type="button" role="tab" data-mudr-tab="${id}" aria-selected="${w.tab === id}" class="${w.tab === id ? 'hn-tab-on' : 'hn-tab'} min-h-[2.25rem] rounded-xl text-[12.5px] font-black">${label}</button>`).join('')}</div>`;
            const blocked = !mApi() || !signed() ? 'Jen s přihlášeným účtem v dev_admins.' : adminState().ok === false ? NOT_ADMIN : '';
            const main = pick ? vyber.pickHtml(form, kindNow(), pick) : add ? addHtml() : peek ? peekHtml() : who ? Komu.findHtml(whoH(), who, w.friends) : e ? (e.gift ? `${composerHtml(b, false)}${giftHtml()}` : e.locked ? lockedHtml(e) : `${composerHtml(b, true)}${marketHtml()}`)
                : w.tab === 'prani' ? PraniUi.html({ esc, known: (text) => PraniUi.known(Nest, text), INPUT, loading, note, plural }, w.wish) : w.tab === 'list' ? listHtml() : `${composerHtml(b, w.tab === 'market')}${w.tab === 'gift' ? giftHtml() : marketHtml()}`;
            const action = peek || pick || who ? '' : add ? `<button type="button" data-mudr-add-yes class="${BTN}"><i data-lucide="plus" class="h-4 w-4"></i>Přidat</button>` : e ? `<button type="button" data-mudr-save ${e.busy || blocked ? 'disabled' : ''} class="${BTN}">${spin(e.busy, 'check')}${e.busy ? 'Ukládám' : 'Uložit'}</button>`
                : w.tab === 'gift' ? `<button type="button" data-mudr-send ${w.busy || blocked ? 'disabled' : ''} class="${BTN}">${sendInner()}</button>`
                    : w.tab === 'market' ? `<button type="button" data-mudr-offer ${w.busy || blocked ? 'disabled' : ''} class="${BTN}"><i data-lucide="${w.busy ? 'loader' : 'tag'}" class="h-4 w-4${w.busy ? ' motion-safe:animate-spin' : ''}"></i>${w.busy ? 'Posílám' : 'Vystavit'}</button>` : '';
            const back = pick || add || who ? `<button type="button" ${pick ? 'data-mudr-pick-back' : add ? 'data-mudr-add-back' : 'data-mudr-who-back'} data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>` : peek ? `<button type="button" data-mudr-peek-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`
                : e ? `<button type="button" data-mudr-edit-back data-x-back ${e.busy ? 'disabled' : ''} class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>`
                : w.back ? `<button type="button" data-mudr-back data-x-back class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět</button>` : '';
            const actions = back && action ? `<div class="grid shrink-0 ${w.tab === 'gift' && !e && !add ? 'grid-cols-[auto_1fr]' : 'grid-cols-2'} gap-2">${back}${action}</div>` : back || action ? `<div class="grid shrink-0 gap-2">${back || action}</div>` : '';
            // Den a čas je řádek navíc: na nízkém telefonu se skládačka o kousek stáhne (data-mudr-tight v src/input.css)
            const tight = (e ? e.gift : w.tab === 'gift') && w.plan && !pick && !add && !peek && !who;
            const body = `<div data-mudrlant="${pick ? 'pick' : add ? 'add' : peek ? 'peek' : who ? 'who' : e ? 'edit' : w.tab}" ${tight ? 'data-mudr-tight ' : ''}class="flex flex-col gap-1.5">
                ${tabs}
                ${blocked ? note(blocked, 'data-mudr-blocked role="alert"') : ''}
                ${main}
                ${pack.error && kindOn() === 'balicek' && !pick && !who && (w.tab !== 'list' || (e && !e.locked)) ? note(pack.error, 'data-box-error role="alert"') : ''}
                ${w.error && !(e && e.gift) && !pick && !add && !who ? `<p data-mudr-error role="alert" class="px-1 text-[12px] font-bold leading-snug text-red-700 dark:text-red-300">${esc(w.error)}</p>` : ''}
                ${w.status && !w.error && !pick && !add && !who ? `<p data-mudr-status role="status" class="px-1 text-[12px] font-bold leading-snug text-emerald-700 dark:text-emerald-300">${esc(w.status)}</p>` : ''}
                ${actions}
            </div>`;
            const overlay = deps.showDialog('Od Mudrlanta', body, { onClick, onInput });
            if (overlay && overlay.firstElementChild) overlay.firstElementChild.classList.add('hn-burza-panel');
            tint(overlay);
            if (pick) { vyber.sync(overlay, w.pickNew); w.pickNew = false; }
            if (who) { const field = overlay && overlay.querySelector('[data-mudr-who-q]'); if (field) field.focus(); }
            if (KartaUi) KartaUi.paint(overlay);
            if (RozbaleniUi) RozbaleniUi.fallback(overlay);
        };
        const loadFriends = async (w) => {
            let rows = [];
            try { rows = (deps.trade && deps.trade.friends && signed() ? await deps.trade.friends() : []) || []; } catch (e) { rows = []; }
            if (win !== w) return;
            w.friends = rows.filter(p => p && p.status === 'accepted');
            if (w.tab === 'gift' && shown() && w.friends.length && !w.pick && !w.add && !w.who) draw();
        };
        // Hledání hráče při psaní: překreslí se jen výsledky, pole zůstane (kurzor i klávesnice). Starší odpověď novou nepřepíše (whoAsk)
        let whoAsk = 0;
        let whoTimer = 0;
        const drawWho = (w) => {
            const box = win === w && w.who && shown() ? document.querySelector('#dialog-overlay [data-mudr-who-list]') : null;
            if (box) box.innerHTML = Komu.resultsHtml(whoH(), w.who, w.friends);
        };
        const findWho = (w, q) => {
            const ask = ++whoAsk;
            w.who = { ...Komu.empty(), q };
            drawWho(w);
            clearTimeout(whoTimer);
            const term = Komu.term(q);
            if (!term) return;
            whoTimer = setTimeout(async () => {
                let rows = [];
                let error = '';
                try { rows = (await mApi().find(term)) || []; } catch (e) { error = 'Hledání se nepodařilo. Zkontroluj připojení a zkus to znovu.'; }
                if (ask !== whoAsk || win !== w || !w.who) return;
                w.who = { q, rows, error };
                drawWho(w);
            }, 280);
        };
        const loadList = async (w) => {
            const m = mApi();
            if (!m) return;
            w.list.error = '';
            try { w.list.data = await m.overview(); } catch (e) { w.list.error = (e && e.message) || 'Přehled se nepodařilo načíst. Zkus to znovu.'; }
            if (win === w && w.tab === 'list' && shown()) draw();
        };
        // Přání hráčů (schéma 113): seznam a změna stavu, server vrací vždy celý seznam
        const loadWish = async (w, change = null) => {
            const m = mApi();
            if (!m || !m.wishes || w.wish.busy) return;
            w.wish.busy = true; w.wish.error = '';
            if (change) draw();
            try { w.wish.rows = await (change ? m.wishSet(change) : m.wishes()); } catch (e) { w.wish.error = (e && e.message) || 'Přání se nepodařilo načíst. Zkus to znovu.'; }
            w.wish.busy = false;
            if (win === w && w.tab === 'prani' && shown()) draw();
        };
        // opts.back: Zpět (a křížek) vede zpátky, třeba do okna Vývojář
        const openMudrlant = (opts = {}) => {
            // Okno zavřené uprostřed úpravy: skládačka se vrátí, jak byla před ní, a okno otevře Přehled
            const editing = Boolean(win && win.edit);
            const editSub = editing && !win.edit.gift ? 'offers' : 'grants';
            if (editing) endEdit(win);
            // Vzhled dárku: obal podle dne; ručně změněný (wrapSet) zůstane do zavření aplikace
            const wrapSet = Boolean(win && win.wrapSet);
            const w = { tab: editing ? 'list' : (win && win.tab) || 'gift', to: 'me', found: (win && win.found) || [], who: null, wish: PraniUi.empty(), note: '', plan: null, pick: '', pickNew: false, add: '', wrap: wrapSet ? win.wrap : Nest.wrapForDay(today()), wrapSet, price: { f: 50, i: {} }, item: '', n: 1, mode: 'fixed', hours: '', mnote: '', surprise: Boolean(win && win.surprise), edit: null, friends: null, busy: false, error: '', status: '', back: typeof opts.back === 'function' ? opts.back : null, list: { data: null, sub: editSub, page: 0, busy: '', error: '' } };
            win = w;
            draw();
            loadFriends(w);
            if (w.tab === 'list') loadList(w);
            if (w.tab === 'prani') loadWish(w);
            if (!adminKnown()) checkAdmin().then(() => { if (win === w && shown()) draw(); });
        };
        const sendGift = async () => {
            const w = win;
            const m = mApi();
            if (!w || w.busy || !m) return;
            const to = w.to === 'me' ? me() : w.to;
            if (!UUID.test(to)) { w.error = 'Chybí přihlášení.'; w.status = ''; draw(); return; }
            const b = buildGift();
            const v = viewOf(b);
            if (!v) { w.error = kindOn() === 'balicek' ? EMPTY : 'Tohle složit nejde.'; draw(); return; }
            const when = w.plan ? Kdy.join(w.plan) : '';
            const bad = w.plan ? Kdy.problem(when) : '';
            if (bad) { w.error = bad; w.status = ''; draw(); return; }
            w.busy = true; w.error = ''; w.status = '';
            draw();
            try {
                await m.grant({ to, kind: b.kind, payload: b.payload, note: Nest.mudrlantNote(w.note), wrap: Nest.cleanWrap(w.wrap), ...(when ? { when } : {}) });
                const what = v.pack || v.pomucka ? v.title.toLowerCase() : v.kind === 'balicek' ? `balíček (${v.text})` : v.card ? `karta ${v.title}` : (b.payload.c.name || v.title);
                const at = when ? Kdy.text(when) : '';
                w.status = at ? `Naplánováno: ${what}. Pro: ${toName(w)}. Přijde ${at}.` : `Posláno: ${what}. Pro: ${toName(w)}.${w.to === 'me' ? ' Najdeš to na Burze › Kamarádi › Dárky.' : ''}`;
                w.list.data = null;
                deps.showToast(at ? `Dárek přijde ${at}` : 'Dárek je na cestě');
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
                        : !v ? (kindOn() === 'balicek' ? EMPTY : 'Tohle složit nejde.') : '';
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
                deps.showToast('Nabídka je na Burze');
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
                const list = grants ? l.data.grants : l.data.offers;
                const i = list.findIndex(r => r.id === id);
                const planned = Boolean(i >= 0 && list[i].planned);
                const row = grants ? await m.grantCancel(id) : await m.offerCancel(id);
                // Server zrušil (jinak by hodil chybu); stav platí, i kdyby ho odpověď neuvedla
                if (i >= 0) list[i] = { ...list[i], ...(row || {}), status: 'cancelled' };
                deps.showToast(!grants ? 'Nabídka je zrušená' : planned ? 'Dárek je zrušený' : 'Dárek je vzatý zpět');
            } catch (e) {
                deps.showToast((e && e.message) || 'Zrušit se to nepodařilo. Zkus to znovu.');
            }
            l.busy = '';
            if (win === w && shown()) draw();
        };
        // ----- Úprava nepřijatého dárku (schéma 106): stejná skládačka jako při posílání, předvyplněná z dárku. base = jak se jeho obsah složí
        // beze změny: když ho správce nemění (jen poznámku, obal či čas), pošle se původní obsah, ne znovu složený. Den a čas jen u
        // naplánovaného (e.when), u doručeného se neposílá. Skládačka a pole záložky Dárek se potom vrátí, jak byly. -----
        const startGift = (w, row) => {
            const f = Nest.mudrlantForm(row.kind, row.payload);
            if (!f) { deps.showToast('Tenhle obsah upravit nejde.'); return; }
            const when = row.planned && row.when ? row.when : '';
            w.edit = { gift: true, id: row.id, edits: row.edits || 0, row, when, busy: false, snap: { form, pack, note: w.note, plan: w.plan, wrap: w.wrap, wrapSet: w.wrapSet } };
            form = Vyber.fromOffer(form, f.form);
            if (f.box) { const b = f.box; pack = { box: { f: b.f, i: { ...b.i }, e: [...b.e], k: [...b.k], p: [...b.p], t: [...b.t], u: { ...(b.u || {}) } }, tab: 'i', item: '', n: 1, error: '' }; }
            Object.assign(w, { pick: '', add: '', note: row.note || '', plan: when ? { d: when.slice(0, 10), t: when.slice(11) } : null, wrap: Nest.cleanWrap(row.wrap), wrapSet: true, error: '', status: '' });
            w.edit.base = JSON.stringify(buildGift());
            draw();
        };
        const saveGift = async (w, e, m) => {
            const b = buildGift();
            const v = viewOf(b);
            const when = !e.when ? null : w.plan ? Kdy.join(w.plan) : '';
            const bad = when && when !== e.when ? Kdy.problem(when) : w.plan && !when ? Kdy.problem('') : '';
            if (!v || bad) { w.error = bad || (kindOn() === 'balicek' ? EMPTY : 'Tohle složit nejde.'); w.status = ''; draw(); return; }
            const content = JSON.stringify(b) === e.base ? { kind: e.row.kind, payload: e.row.payload } : { kind: b.kind, payload: b.payload };
            e.busy = true; w.error = ''; w.status = '';
            draw();
            try {
                const row = await m.grantEdit({ id: e.id, edits: e.edits, ...content, note: Nest.mudrlantNote(w.note), wrap: Nest.cleanWrap(w.wrap), when });
                const list = w.list.data ? w.list.data.grants : [];
                const i = list.findIndex(r => r.id === e.id);
                if (i >= 0 && row) list[i] = { ...list[i], ...row };
                endEdit(w);
                const at = row && row.planned && row.when ? Kdy.text(row.when) : '';
                w.status = `Upraveno. Pro: ${e.row.to}. ${at ? `Přijde ${at}.` : 'Dárek má ve schránce.'}`;
                deps.showToast('Dárek je upravený');
            } catch (err) {
                e.busy = false;
                w.error = (err && err.message) || 'Uložit se nepodařilo. Zkus to znovu.';
                // Dárek mezitím někdo změnil, přijal, odmítl či vzal zpět, nebo už přišel: zpátky do Přehledu, který se načte znovu
                if (/mezitím změnil|upravit nejde|už přišel|neexistuje/.test(w.error)) endEdit(w);
            }
            if (win !== w) return;
            if (shown()) draw();
            if (!w.edit) loadList(w);
        };
        // ----- Úprava vystavené nabídky (blok 68): skládačka předvyplněná z obsahu nabídky (Nest.mudrlantForm), Uložit ji změní na místě
        // (stejné id, dev_market_system_edit s verzí rev). Dražba s příhozem jen poznámku. Skládačka a pole okna se potom vrátí, jak byly. -----
        const startEdit = (id) => {
            const w = win;
            const l = w && w.list;
            const gift = Boolean(l && l.sub === 'grants');
            const row = l && l.data && !l.busy ? (gift ? l.data.grants : l.data.offers).find(r => r.id === id) : null;
            if (!row || row.status !== (gift ? 'sent' : 'open')) return;
            if (gift) { startGift(w, row); return; }
            const f = Nest.mudrlantForm(row.kind, row.payload);
            if (!f) { deps.showToast('Tenhle obsah upravit nejde.'); return; }
            const price = Nest.cleanPrice(row.price) || { f: 0 };
            w.edit = { id: row.id, rev: Number.isInteger(row.rev) ? row.rev : 0, row, locked: row.mode === 'auction' && row.bids > 0, busy: false,
                snap: { form, pack, price: w.price, item: w.item, n: w.n, mode: w.mode, hours: w.hours, mnote: w.mnote, surprise: w.surprise } };
            form = Vyber.fromOffer(form, f.form);
            if (f.box) pack = { box: { f: f.box.f, i: { ...f.box.i }, e: [...f.box.e], k: [...f.box.k], p: [...f.box.p], t: [...f.box.t], u: {} }, tab: 'i', item: '', n: 1, error: '' };
            Object.assign(w, { pick: '', add: '', price: { f: price.f || 0, i: { ...(price.i || {}) } }, item: '', n: 1, mode: row.mode === 'auction' ? 'auction' : 'fixed', hours: '', mnote: row.note || '', surprise: f.surprise, error: '', status: '' });
            draw();
        };
        const endEdit = (w) => {
            const e = w && w.edit;
            if (!e) return;
            form = e.snap.form;
            pack = e.snap.pack;
            if (e.gift) {
                Object.assign(w, { note: e.snap.note, plan: e.snap.plan, wrap: e.snap.wrap, wrapSet: e.snap.wrapSet, edit: null, tab: 'list', pick: '', add: '' });
                w.list.sub = 'grants';
                return;
            }
            Object.assign(w, { price: e.snap.price, item: e.snap.item, n: e.snap.n, mode: e.snap.mode, hours: e.snap.hours, mnote: e.snap.mnote, surprise: e.snap.surprise, edit: null, tab: 'list', pick: '', add: '' });
            w.list.sub = 'offers';
        };
        const saveEdit = async () => {
            const w = win;
            const m = mApi();
            const e = w && w.edit;
            if (e && e.gift) { if (!e.busy && m && m.grantEdit) await saveGift(w, e, m); return; }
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
        const setForm = (what, id) => { form = Vyber.apply(Nest, form, kindNow(), what, id); };
        const openPick = (what) => { vyber.opened(); win.pick = what; win.pickNew = true; draw(); };
        const onClick = (event) => {
            const w = win;
            if (!w) return;
            const t = event.target;
            // Obsah balíčku v Přehledu: otevřít a Zpět
            const peekBtn = t.closest('[data-box-peek]');
            if (peekBtn && w.tab === 'list' && !w.edit) { w.peek = { id: String(peekBtn.dataset.boxPeek).toLowerCase(), grants: w.list.sub === 'grants' }; draw(); return; }
            if (t.closest('[data-mudr-peek-back]')) { w.peek = null; draw(); return; }
            // Výběr z obrázků a podokno Přidat do balíčku: Zpět vede o krok zpátky
            if (t.closest('[data-mudr-pick-back]')) { w.pick = ''; draw(); return; }
            if (t.closest('[data-mudr-add-back]')) { w.add = ''; draw(); return; }
            if (t.closest('[data-mudr-who-back]')) { w.who = null; draw(); return; }
            const player = t.closest('[data-mudr-who]');
            if (player && w.who) {
                const id = player.dataset.mudrWho;
                const row = [...(w.who.rows || []), ...(w.friends || []), ...w.found].find(p => p.id === id) || { id, display_name: `účet ${id.slice(0, 8)}` };
                w.found = Komu.remember(w.found, row); w.to = id; w.who = null; w.error = ''; w.status = '';
                draw();
                return;
            }
            if (w.pick) {
                const done = vyber.click(event);
                if (done) { if (done === 'draw') { w.pickNew = true; draw(); } return; }
                // Barva vejce jen přebarví mřížku, ostatní volba vrací do skládačky
                const ec = t.closest('[data-mudr-ec]');
                if (ec) { setForm('ec', ec.dataset.mudrEc); draw(); return; }
                // Póza karty v dospělosti se skládá z víc částí, výběr proto zůstává otevřený
                const poza = t.closest('[data-mudr-poza]');
                if (poza) { setForm('dp', poza.dataset.mudrPoza); draw(); return; }
                const option = t.closest('[data-mudr-opt]');
                if (!option) return;
                const id = option.dataset.mudrOpt;
                if (w.pick === 'pom' && kindOn() === 'balicek') { const r = Nest.pomuckaAdd(pack.box.u, id); pack = { ...pack, error: r.error, box: { ...pack.box, u: r.u } }; }
                else if (w.pick === 'pt' && kindOn() === 'balicek') pack = BalicekUi.addTo(pack, 'p', id, Nest.BOX_PACK_MAX, 'balíčky karet');
                else setForm(w.pick, id);
                w.pick = ''; w.error = ''; w.status = '';
                draw();
                return;
            }
            const slot = t.closest('[data-mudr-slot]');
            if (slot) { if (!slot.disabled) openPick(slot.dataset.mudrSlot); return; }
            const paint = t.closest('[data-mudr-paint]');
            if (paint) { setForm('nt', paint.dataset.mudrPaint); w.status = ''; draw(); return; }
            const count = t.closest('[data-mudr-pn]');
            if (count) { setForm('pn', count.dataset.mudrPn); w.status = ''; draw(); return; }
            const newOne = t.closest('[data-box-new]');
            if (newOne) {
                if (newOne.disabled) return;
                w.error = ''; w.status = ''; pack = { ...pack, error: '' };
                if (newOne.dataset.boxNew === 'pack') openPick('pt'); else if (newOne.dataset.boxNew === 'pomucka') openPick('pom'); else { w.add = newOne.dataset.boxNew; draw(); }
                return;
            }
            const addKind = t.closest('[data-mudr-add-kind]');
            if (addKind) { w.add = addKind.dataset.mudrAddKind === 'mlady' ? 'mlady' : 'tvor'; draw(); return; }
            if (t.closest('[data-mudr-add-yes]')) {
                const [key, max, word] = ADD[w.add];
                const { payload } = buildAs(w.add);
                pack = BalicekUi.addTo(pack, key, payload.k || payload.c, Nest[max], word);
                w.add = ''; w.error = ''; w.status = '';
                draw();
                return;
            }
            const whenTab = t.closest('[data-mudr-when]');
            if (whenTab) {
                w.plan = whenTab.dataset.mudrWhen !== 'cas' ? null : w.plan || (w.edit && w.edit.when ? { d: w.edit.when.slice(0, 10), t: w.edit.when.slice(11) } : Kdy.suggest());
                autoWrap(); w.error = ''; w.status = '';
                draw();
                return;
            }
            const editBack = t.closest('[data-mudr-edit-back]');
            if (editBack) { if (w.edit && !w.edit.busy) { endEdit(w); w.error = ''; w.status = ''; draw(); } return; }
            if (t.closest('[data-mudr-save]')) { saveEdit(); return; }
            const editRow = t.closest('[data-mudr-edit]');
            if (editRow && !editRow.disabled) { startEdit(editRow.dataset.mudrEdit); return; }
            if (t.closest('[data-mudr-back]')) { const back = w.back; win = null; if (back) back(); else deps.closeDialog(); return; }
            const tab = t.closest('[data-mudr-tab]');
            if (tab) { w.peek = null; w.pick = ''; w.add = ''; w.tab = tab.dataset.mudrTab; w.error = ''; w.status = ''; draw(); if (w.tab === 'list' && !w.list.data) loadList(w); if (w.tab === 'prani') loadWish(w); return; }
            // Přání hráčů: stránka a dárek pro hráče, který si o tvora řekl
            const wishPage = t.closest('[data-mudr-wish-page]');
            if (wishPage) { w.wish.page = Number(wishPage.dataset.mudrWishPage); draw(); return; }
            const okWish = t.closest('[data-mudr-wish-ok]');
            if (okWish) { loadWish(w, { key: okWish.dataset.key, status: 'done', from: okWish.dataset.from, user: okWish.dataset.mudrWishOk }); return; }
            const wisher = t.closest('[data-mudr-wish-who]');
            if (wisher) {
                const id = wisher.dataset.mudrWishWho;
                w.found = Komu.remember(w.found, { id, display_name: wisher.dataset.name }); w.to = id; w.tab = 'gift'; w.error = ''; w.status = '';
                draw();
                return;
            }
            const kind = t.closest('[data-mudr-kind]');
            if (kind) { form = { ...form, kind: kind.dataset.mudrKind }; w.error = ''; draw(); return; }
            // Balíček: přidat, odebrat, vyprázdnit, Překvapení
            if (t.closest('[data-box-add]')) { pack = BalicekUi.addItem(Nest, pack); w.error = ''; w.status = ''; draw(); return; }
            const del = t.closest('[data-box-del]');
            if (del) { pack = BalicekUi.delItem(pack, del.dataset.boxDel); draw(); return; }
            if (t.closest('[data-box-clear]')) { pack = { ...pack, box: { ...pack.box, f: 0, i: {} }, error: '' }; draw(); return; }
            // Překvapení přepíše jen peříčka a předměty, vejce, karty a balíčky karet zůstanou
            if (t.closest('[data-box-surprise]')) { pack = { ...pack, box: { ...pack.box, ...Nest.boxSurprise() }, error: '' }; w.error = ''; w.status = ''; draw(); return; }
            // Záložky balíčku a co v nich je (klepnutím pryč)
            const boxTab = t.closest('[data-box-tab]');
            if (boxTab) { pack = { ...pack, tab: boxTab.dataset.boxTab, error: '' }; draw(); return; }
            const delTool = t.closest('[data-box-del-pomucka]');
            if (delTool) {
                const id = Nest.POMUCKA_IDS.filter(x => pack.box.u[x])[Number(delTool.dataset.boxDelPomucka)];
                pack = { ...pack, error: '', box: { ...pack.box, u: Object.fromEntries(Object.entries(pack.box.u).filter(([x]) => x !== id)) } };
                draw();
                return;
            }
            const delBox = t.closest('[data-box-del-egg], [data-box-del-karta], [data-box-del-tvor], [data-box-del-pack]');
            if (delBox) {
                const [key, [name]] = Object.entries(BOX_ADD).find(([, [id]]) => delBox.hasAttribute(`data-box-del-${id}`));
                pack = BalicekUi.delFrom(pack, key, Number(delBox.getAttribute(`data-box-del-${name}`)));
                draw();
                return;
            }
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
        // Póza (select) složí obsah znovu a překreslí náhled; psaní do pole se jen zapamatuje (kurzor zůstane)
        const onInput = (event) => {
            const w = win;
            if (!w) return;
            const t = event.target;
            if (t.matches('[data-mudr-wish-set]')) { loadWish(w, { key: t.dataset.mudrWishSet, status: t.value, from: t.dataset.from }); return; }
            if (t.matches('[data-mudr-field]')) {
                if (t.tagName === 'SELECT') { setForm(t.dataset.mudrField, t.value); draw(); } else form = { ...form, [t.dataset.mudrField]: t.value };
                return;
            }
            if (w.pick && vyber.input(event, t.closest('[data-mudrlant]'))) return;
            if (t.matches('[data-mudr-when-d], [data-mudr-when-t]')) {
                w.plan = { ...(w.plan || Kdy.suggest()), [t.matches('[data-mudr-when-d]') ? 'd' : 't']: t.value };
                syncPlan(t.closest('[data-mudrlant]'));
                return;
            }
            if (t.matches('[data-mudr-to]')) { if (t.value === 'find') w.who = Komu.empty(); else w.to = t.value; w.error = ''; draw(); return; }
            if (t.matches('[data-mudr-who-q]') && w.who) { findWho(w, t.value); return; }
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
                const b = Nest.boxBuild(boxNow(), surpriseOn());
                if (text) text.textContent = (b && Nest.boxText(Nest.boxOf(b.payload))) || 'Zatím prázdný';
                return;
            }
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
                deps.showToast('Posláno do tvého účtu. Najdeš to na Burze › Kamarádi › Dárky.');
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

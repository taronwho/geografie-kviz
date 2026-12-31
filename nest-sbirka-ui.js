// Hnízdo: sbírka tvorů a karet, část ovladače nest-ui.js. Album sbírky a vlastní alba (docs/SOVICKA.md oddíly 19, 24 a 35,
// nest-album.js, nest-binder.js), výběr parťáka a strážce (oddíl 23), profil tvora (oddíl 31, nest-profile.js) a jeho akce, okno
// karty, šance, styly a leštění (oddíl 24, nest-cards-ui.js), karta vejce a karty fází (oddíl 30), odhalení nové karty
// (nest-reveal.js), Luxusní karta za 50 stylů, vzpomínky a Balíček karet (oddíl 32, nest-pack.js). Logika je v nest.js.
// createController v nest-ui.js volá create(ctl) na místě, kde kód dřív byl: ctl dává pomocníky a kroky ovladače, sdílený
// stav ovladače se čte i zapisuje přes ctl. Žádné inline styly (CSP), rozměry přes style.setProperty.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestSbirkaUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const VychovaUi = typeof module === 'object' && module.exports ? require('./nest-vychova-ui.js') : root.MudrlantNestVychovaUi;
    const SkillApi = () => (typeof module === 'object' && module.exports ? require('./nest-schopnost-ui.js') : root.MudrlantNestSchopnostUi);
    const OdhaleniPredem = typeof module === 'object' && module.exports ? require('./nest-odhaleni-predem.js') : root.MudrlantNestOdhaleniPredem;
    const create = (ctl) => {
        const {
            Album, Binder, BTN, BTN_DANGER, BTN_SOFT, calm, Card, CardsUi, choosePlace, placeBlock, confirmRelease, confirmSell, confirmSend, deps, dialog, duel, eggImg, esc,
            feather, fem, isHome, lesBg, load, Nest, now, openLearn, openName, Pack, Photo, pragueHour, Profile, Reveal, root, save, shortDate,
            prepareSound, Skills, sound, thumb, Tilt, timeOfDay, tint, toast, today, bring, open, openCardTrade, openDev, openGift, openSell, openTrade, putEgg,
            render, tradeApi, openRepaint, openTake, openAtlas
        } = ctl;
        // Krok okna pro tlačítko Zpět v telefonu (nest-zpet-ui.js): volá se hned po dialog
        const step = (key, reopen) => { if (ctl.step) ctl.step(key, reopen); };
        // Vysvětlení jedné schopnosti (nest-schopnost-ui.js): ťuknutí na vlastnost nebo Talent v profilu, Zpět vrátí do Schopností.
        // Okno globálu (ctl.root je kořen obrazovky, ne self)
        const SkillUi = SkillApi();
        // Album sbírky (nest-album.js, nest-binder.js): skutečné sběratelské album, v kapsách karty tvorů hráče (hnízda, les; karty
        // vzpomínek jen ve Vzpomínkách) v jejich stylu a póze; klepnutí kartu vyjme a zvětší, Karta otevře okno karty (sdílení, styly, leštění).
        // Oddíl 35: kožené album přes celou výšku okna, záložky alb, přeskládání karet přetažením a vlastní alba.
        let albumPage = { sbirka: 0, styly: 0, balicky: 0 };
        // Klíč mezipaměti karty = otisk dat, ze kterých se karta kreslí (Nest.cardData), a styl: karta se překreslí, jen když se na ní
        // něco změní. Dřív klíč nesl celý záznam tvora a dnešní den, takže se karty překreslovaly každý den a po každé péči.
        const binderKey = (state, id, style, ck = '') => `${id}|${ck ? `${style}|${ck}` : style}|${Nest.Cards.hash(JSON.stringify(Nest.cardData(state, id, today(), ck) || state.c[id] || ''))}`;
        // Data karty v kapse a její nakreslení: ck = karta vejce či fáze (oddíl 30), jinak karta tvora; sb = karta ze Sbírky karet
        // (oddíl 32, bez živého tvora)
        const dataOf = (item) => (item.sb ? Nest.sbCardData(load(), item.sb) : Nest.cardData(load(), item.id, today(), item.ck || ''));
        const draw = (item) => { const data = dataOf(item); return data ? Card.render(data, { style: item.style }) : null; };
        const mountBinder = (overlay, kind, items, onOpen, extra = {}) => {
            const scope = overlay && overlay.querySelector(`[data-binder="${kind}"]`);
            if (!scope || !Card || !Binder) return null;
            const big = (item, box) => {
                const data = dataOf(item);
                return data ? previewInto(box, { ...data, card: item.style }, item.style, `Sběratelská karta: ${data.name}`) : null;
            };
            const pageKey = extra.pageKey || kind;
            const binder = Binder.mount(scope, { items, draw, big, openText: 'Karta', onOpen, calm, store: kind, page: albumPage[pageKey], icons: (el) => deps.renderIcons(el), ...extra });
            if (binder) scope.addEventListener('click', () => { albumPage[pageKey] = Math.max(0, binder.page()); });
            return binder;
        };
        // Karta ze Sbírky karet v kapse (oddíl 32): klíč mezipaměti ze záznamu karty, ne z tvora
        const sbItem = (state, x) => {
            const e = (state.sb || {})[x.sb] || {};
            const styleName = Card && Card.CARD_STYLES[x.style] ? Card.CARD_STYLES[x.style].name : '';
            const col = e.c && Nest.COLORS[e.c] ? ` ${Nest.COLORS[e.c].name}` : '';
            return {
                ...x, id: '', ck: '', key: `sb|${x.sb}|${x.style}|${Nest.Cards.hash(JSON.stringify([e, state.seed || '', ...Nest.rankMark(e.sp), ...(x.style === 'sesit' && Nest.isCreatureSp(e.sp) ? ['tvor'] : [])]))}`,
                label: `${Nest.SPECIES[e.sp] ? Nest.SPECIES[e.sp].short : ''}${col}: karta ${styleName}. Sbírka karet`,
                attrs: { 'data-collection-card': x.sb, 'data-collection-sp': e.sp || '' }
            };
        };
        // Karta tvora (i karta vejce a fáze) v kapse
        const creatureItem = (state, x) => {
            const c = state.c[x.id];
            const styleName = Card && Card.CARD_STYLES[x.style] ? Card.CARD_STYLES[x.style].name : '';
            // Karta vejce a karty fází (oddíl 30) leží před kartou tvora jako řada vývoje
            if (x.ck) {
                const ev = Nest.extraView(state, x.id, x.ck);
                const who = c.hatched && c.sp ? c.name || Nest.SPECIES[c.sp].short : Nest.eggName(c);
                return {
                    ...x, key: binderKey(state, x.id, x.style, x.ck),
                    label: `${x.ck === 'e' ? `Karta vejce: ${Nest.eggName(c)}` : `${who}, karta fáze ${ev ? ev.phaseName : ''}`}: ${styleName}. ${Album.GROUP_NAMES[x.group]}`,
                    attrs: { 'data-album-card': x.id, 'data-album-ck': x.ck }
                };
            }
            const col = Nest.hasColors(c.sp) && Nest.isAdult(c) ? c.col || 'puvodni' : 'puvodni';
            return {
                ...x, key: binderKey(state, x.id, x.style), shine: Nest.isAdult(c) ? Album.shineOf(Nest.lookOf(c)) : '',
                label: `${c.name || Nest.SPECIES[c.sp].short}, ${Nest.SPECIES[c.sp].short}${col !== 'puvodni' && Nest.COLORS[col] ? ` ${Nest.COLORS[col].name}` : ''}: karta ${styleName}. ${Album.GROUP_NAMES[x.group]}`,
                attrs: { 'data-album-card': x.id, 'data-album-tile': `${c.sp}|${col}` }
            };
        };
        // Záložky: Mí tvorové (karty vychovaných tvorů), Sbírka karet (karty z balíčků, oddíl 32) a vlastní alba (oddíl 35)
        let albumTab = 'tvorove';
        // Velké karty (2 × 2) si hráč volí v nabídce alba; pamatuje si to jen tohle zařízení
        const ALBUM_BIG = 'mudrlant.nestAlbumBig';
        const albumBig = () => { try { return localStorage.getItem(ALBUM_BIG) === '1'; } catch (e) { return false; } };
        const setAlbumBig = (on) => { try { if (on) localStorage.setItem(ALBUM_BIG, '1'); else localStorage.removeItem(ALBUM_BIG); } catch (e) { /* bez úložiště */ } };
        const albumName = (state, tab) => (tab === 'tvorove' ? 'Mí tvorové' : tab === 'sbirka' ? 'Sbírka karet' : (Nest.customAlbums(state).find(a => a.id === tab) || {}).n || 'Album');
        const albumSave = (result) => { if (result.ok) save(result.state); else if (result.reason) toast(result.reason); return result.ok; };
        // Karty alba v pořadí kapes i s klíčem mezipaměti
        const cardItems = (state, tab) => Album.orderedCards(state, tab).map(x => (x.sb ? sbItem(state, x) : creatureItem(state, x)));
        // Malé karty Mých tvorů a Sbírky karet, které ještě nejsou nakreslené, jako práce na chvíli klidu (nest-predem.js): album se
        // pak otevře s hotovými kartami. Nejvýš limit karet najednou, od prvního listu.
        const cardsAhead = async (limit) => {
            const jobs = [];
            if (!Card || !Binder) return jobs;
            for (const [tab, kind] of [['tvorove', 'sbirka'], ['sbirka', 'balicky']]) {
                if (jobs.length < limit) jobs.push(...(await Binder.lacking(kind, cardItems(load(), tab))).map(item => () => Binder.ahead(kind, item, draw)));
            }
            return jobs.slice(0, limit);
        };
        // Formulář nového alba nebo úpravy vlastního (název a barva desek); card = klíč karty, která se do nového alba hned přidá
        const openAlbumForm = (editId = '', card = '', back = albumTab) => {
            const state = load();
            const a = editId ? Nest.customAlbums(state).find(x => x.id === editId) : null;
            dialog(a ? 'Upravit album' : 'Nové album', Album.formHtml(a ? a.n : '', a ? a.c : Nest.ALBUM_COLOR_IDS[(Nest.customAlbums(state).length + 1) % Nest.ALBUM_COLOR_IDS.length], Boolean(a)), (event) => {
                if (event.target.closest('[data-album-form-back]')) openAlbum(back);
            });
            const overlay = document.getElementById('dialog-overlay');
            const form = overlay && overlay.querySelector('[data-album-form]');
            if (!form) return;
            form.addEventListener('submit', (event) => {
                event.preventDefault();
                event.stopPropagation();
                const name = form.querySelector('#album-name').value;
                const picked = form.querySelector('input[name="color"]:checked');
                const color = picked ? picked.value : '';
                const note = form.querySelector('[data-album-form-note]');
                const result = a ? Nest.editAlbum(load(), a.id, name, color, now()) : Nest.createAlbum(load(), name, color, now());
                if (!result.ok) { if (note) note.textContent = result.reason; return; }
                let next = result.state;
                if (!a && card) { const added = Nest.albumCard(next, result.id, card, true, now()); if (added.ok) next = added.state; }
                save(next);
                toast(a ? 'Album je upravené.' : card ? 'Album je založené a karta je v něm.' : 'Album je založené.');
                openAlbum(a ? a.id : result.id);
            });
        };
        const openAlbumDelete = (id) => {
            const state = load();
            const a = Nest.customAlbums(state).find(x => x.id === id);
            if (!a) { openAlbum('tvorove'); return; }
            dialog('Smazat album', `<div class="flex flex-col gap-3">
                <p class="text-[14px] font-semibold leading-snug text-slate-700 dark:text-slate-200">Opravdu smazat album <b>${esc(a.n)}</b>? Karty zůstanou v Mých tvorech a ve Sbírce karet, zmizí jen tohle album.</p>
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" data-album-keep data-autofocus class="${BTN_SOFT}">Nechat</button>
                    <button type="button" data-album-delete-sure class="${BTN_DANGER}"><i data-lucide="trash-2" class="h-4 w-4"></i>Smazat</button>
                </div>
            </div>`, (event) => {
                if (event.target.closest('[data-album-keep]')) { openAlbum(id); return; }
                if (event.target.closest('[data-album-delete-sure]')) {
                    if (albumSave(Nest.deleteAlbum(load(), id, now()))) toast('Album je smazané. Karty zůstaly ve sbírce.');
                    openAlbum('tvorove');
                }
            });
        };
        const openAlbum = (tab = albumTab) => {
            const before = load();
            albumTab = tab === 'sbirka' || tab === 'tvorove' || Nest.isCustomAlbum(before, tab) ? tab : 'tvorove';
            const fresh = !document.querySelector('#dialog-overlay [data-binder]');
            const state = before;
            const custom = albumTab !== 'tvorove' && albumTab !== 'sbirka';
            const cardStyles = Object.keys(Nest.cardAlbum(state)).length;
            // Album stylů karet: mosazný štítek v záhlaví okna (počet objevených stylů)
            const stylesBtn = `<button type="button" data-card-album-open class="hn-book-styles flex min-h-[2.5rem] items-center gap-1 rounded-full px-2.5 text-[12px] font-black"><i data-lucide="layers" class="h-4 w-4 shrink-0"></i><span>Album stylů</span><b class="tabular-nums">${cardStyles}</b></button>`;
            const overlay = dialog('Album sbírky', `<div class="hn-book-root flex min-h-0 flex-1 flex-col" data-album-on="${esc(albumTab)}">${Album.albumHtml(state, albumTab)}</div>`, (event) => {
                if (event.target.closest('[data-card-album-open]')) { openCardAlbum(); return; }
                // Atlas vajec (oddíl 94): vlastní okno se sbírkou objevených vajec (nest-atlas-ui.js)
                if (event.target.closest('[data-album-atlas]')) { if (openAtlas) openAtlas(); return; }
                if (event.target.closest('[data-album-new]')) { openAlbumForm('', '', albumTab); return; }
                const tabBtn = event.target.closest('[data-album-tab]');
                if (tabBtn && tabBtn.dataset.albumTab !== albumTab) { openAlbum(tabBtn.dataset.albumTab); return; }
                const sheet = overlay.querySelector('[data-album-sheet]');
                if (event.target.closest('[data-album-menu]')) {
                    if (sheet) { sheet.remove(); return; }
                    const holder = document.createElement('div');
                    holder.innerHTML = Album.menuHtml(albumTab, custom, albumBig());
                    overlay.firstElementChild.appendChild(holder.firstElementChild);
                    deps.renderIcons(overlay);
                    const first = overlay.querySelector('[data-album-sheet] [data-album-do]');
                    if (first) first.focus({ preventScroll: true });
                    return;
                }
                const act = event.target.closest('[data-album-do]');
                if (act) {
                    const what = act.dataset.albumDo;
                    if (what === 'close') { if (sheet) sheet.remove(); return; }
                    if (what === 'auto') { if (albumSave(Nest.autoAlbumOrder(load(), albumTab, Album.defaultKeys(load()), now()))) toast('Karty jsou seřazené automaticky.'); albumPage[custom ? `v:${albumTab}` : (albumTab === 'sbirka' ? 'balicky' : 'sbirka')] = 0; openAlbum(albumTab); return; }
                    if (what === 'size') { setAlbumBig(!albumBig()); openAlbum(albumTab); return; }
                    if (what === 'edit') { openAlbumForm(albumTab, '', albumTab); return; }
                    if (what === 'delete') { openAlbumDelete(albumTab); return; }
                }
                if (sheet && !event.target.closest('[data-album-sheet]')) sheet.remove();
            }, stylesBtn);
            if (overlay && overlay.firstElementChild) overlay.firstElementChild.classList.add('hn-book-panel');
            const shownTab = albumTab;
            step(`album:${shownTab}`, () => openAlbum(shownTab));
            const kind = albumTab === 'sbirka' ? 'balicky' : custom ? 'vlastni' : 'sbirka';
            const list = cardItems(state, albumTab);
            const cover = { title: albumName(state, albumTab), sub: 'Hnízdo · sběratelské album', note: Album.cardsWord(list.length), color: custom ? (Nest.customAlbums(state).find(a => a.id === albumTab) || {}).c : Nest.ALBUM_BUILTIN_COLOR[albumTab] };
            const here = albumTab;
            // Oddíl 33b: karta ze sbírky ve zvětšení › Vyměnit kartu (jen se zapnutými výměnami)
            const cardTrade = tradeApi() && tradeApi().cardOffer ? { sbText: 'Vyměnit kartu', sbIcon: 'repeat' } : {};
            mountBinder(overlay, kind, list, (item) => { if (item.sb) openCardTrade({ ref: `sb:${item.sb}`, back: 'album', album: here }); else showCard(item.id, item.ck || ''); }, {
                ...cardTrade, pageKey: custom ? `v:${here}` : kind, cover, lid: fresh, large: albumBig(), reorder: true,
                storeKeep: custom ? Nest.customAlbums(state).flatMap(a => cardItems(state, a.id)).map(x => x.key) : null,
                onReorder: (items) => { albumSave(Nest.setAlbumOrder(load(), here, items.map(it => it.ak), now())); },
                onDropTab: (item, id) => {
                    const result = Nest.albumCard(load(), id, item.ak, true, now());
                    if (!result.ok) { toast(result.reason); return; }
                    save(result.state);
                    toast(result.same ? `Karta už v albu ${albumName(result.state, id)} je.` : `Karta je v albu ${albumName(result.state, id)}.`);
                },
                zoomExtra: (item) => Album.zoomExtraHtml(custom, duel.zoomHtml(item, load(), today())),
                onZoomAct: (act, item, zoomEl, close, btn) => {
                    if (act === 'duel') { duel.onZoom(item, load(), today(), zoomEl, Tilt.get(zoomEl.querySelector('[data-zoom-card]'))); return; }
                    const pickBox = () => zoomEl.querySelector('[data-zoom-pick]');
                    const showPick = () => {
                        const old = pickBox();
                        const holder = document.createElement('div');
                        holder.innerHTML = Album.pickHtml(load(), item.ak);
                        if (old) old.replaceWith(holder.firstElementChild); else zoomEl.appendChild(holder.firstElementChild);
                        deps.renderIcons(zoomEl);
                    };
                    if (act === 'add') { showPick(); return; }
                    if (act === 'done') { const box = pickBox(); if (box) box.remove(); return; }
                    if (act === 'pick') {
                        const id = btn.dataset.pickAlbum;
                        const on = btn.getAttribute('aria-pressed') !== 'true';
                        if (albumSave(Nest.albumCard(load(), id, item.ak, on, now()))) {
                            toast(on ? `Karta je v albu ${albumName(load(), id)}.` : `Karta už v albu ${albumName(load(), id)} není.`);
                            if (id === here) { close(); openAlbum(here); return; }
                        }
                        showPick();
                        return;
                    }
                    if (act === 'new') { close(); openAlbumForm('', item.ak, here); return; }
                    if (act === 'remove' && custom) {
                        if (albumSave(Nest.albumCard(load(), here, item.ak, false, now()))) toast('Karta je vyjmutá z alba. Ve sbírce zůstala.');
                        close();
                        openAlbum(here);
                    }
                }
            });
        };
        // ----- Oddíl 23: výběr parťáka a strážce ze všech sov (Víc › Parťák a strážce); schopnosti a karta jsou v profilu tvora -----
        let helperPage = 0;
        const openHelpers = (role) => {
            const state = load();
            dialog('Parťák a strážce', Skills.helpersHtml(state, today(), role, helperPage, (c, cls) => thumb(c, `${cls} shrink-0`, 'stastne')), (event) => {
                const tab = event.target.closest('[data-helper-tab]');
                if (tab) { helperPage = 0; openHelpers(tab.dataset.helperTab); return; }
                const page = event.target.closest('[data-helper-page]');
                if (page && !page.disabled) { helperPage = Number(page.dataset.helperPage) || 0; openHelpers(role); return; }
                const pick = event.target.closest('[data-helper-pick]');
                if (!pick) return;
                const result = Nest.setHelper(load(), role, pick.dataset.helperPick, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                openHelpers(role);
            });
            const page = helperPage;
            step(`pomocnici:${role}:${page}`, () => { helperPage = page; openHelpers(role); });
        };
        // Fotka a karta (foťák): přepínač nahoře v obou oknech
        const shotTabs = (on, can) => `<div role="tablist" class="hn-tabs grid w-full shrink-0 grid-cols-2 gap-1 rounded-2xl p-1">
            <button type="button" role="tab" data-shot-tab="photo" aria-selected="${on === 'photo'}" class="min-h-[2.5rem] rounded-xl text-[13px] font-black ${on === 'photo' ? 'hn-tab-on' : 'hn-tab'}">Fotka</button>
            <button type="button" role="tab" data-shot-tab="card" aria-selected="${on === 'card'}" ${can ? '' : 'disabled'} class="min-h-[2.5rem] rounded-xl text-[13px] font-black disabled:opacity-50 ${on === 'card' ? 'hn-tab-on' : 'hn-tab'}">Karta</button>
        </div>`;
        let cardNow = null;
        let cardUrls = [];
        const dropUrls = () => { for (const url of cardUrls) { try { URL.revokeObjectURL(url); } catch (e) { /* nic */ } } cardUrls = []; };
        const blobUrl = (canvas) => new Promise(resolve => canvas.toBlob(blob => { const url = blob ? URL.createObjectURL(blob) : ''; if (url) cardUrls.push(url); resolve(url); }, 'image/png'));
        // Náhled karty do okna: nejvzácnější styly se kreslí bez pohyblivých prvků a ty přidají vrstvy nad obrázkem (CardsUi.liveHtml)
        const previewInto = (box, data, style, alt) => Card.render(data, { style, live: true }).then(blobUrl).then(url => {
            if (!box || !box.isConnected || !url) return;
            const def = Card.CARD_STYLES[style];
            box.innerHTML = `<img src="${esc(url)}" alt="${esc(alt)}" data-card-preview data-style="${esc(style)}" class="h-full w-full object-contain" draggable="false">${def && def.live ? CardsUi.liveHtml(def.live) : ''}`;
        });
        // Karta tvora či vejce: u tvora, který je doma, v lese nebo ve skladu, profil na záložce Karty (oddíl 31); u vzpomínky (profil
        // nemá) samostatné okno karty. kind = karta vejce či fáze ('' nebo 'd' = karta za dospělost), style = jiný styl ze sbírky
        const showCard = (id, kind = '', style = '') => {
            const c = load().c[id];
            if (!c) return;
            if (c.w === 'memory') { openCard(id, false, style, kind === 'd' ? '' : kind); return; }
            openProfile(id, { tab: 'k', pick: kind || 'd', style });
        };
        // ----- Profil tvora (oddíl 31, nest-profile.js): jedno okno pro tvora i vejce. Otevře ho jméno nad scénou v hnízdě, klepnutí na
        // sovu i na její kartičku v lese, vejce ve skladu, Karta v albu, foťáku a po odhalení. Šance, Styly a Vyleštit jsou podokna
        // a vracejí se do profilu na záložku Karty. Poslední záložku si profil pamatuje (localStorage, jen v tomhle zařízení). -----
        const PROFILE_TAB = 'mudrlant.nestProfileTab';
        const lastTab = () => { try { const tab = localStorage.getItem(PROFILE_TAB); return Profile.TABS.includes(tab) ? tab : 'o'; } catch (e) { return 'o'; } };
        const keepTab = (tab) => { try { localStorage.setItem(PROFILE_TAB, tab); } catch (e) { /* bez úložiště */ } };
        let prof = null; // { id, tab, pick, style, menu }
        const miniUrls = new Map(); // malé obrázky karet v řadě (klíč = tvor, karta a styl)
        const profileScene = (c) => {
            const tod = timeOfDay(pragueHour());
            if (c.w === 'forest') { const kraj = Nest.krajOf(c.sp); return kraj === 'les' ? lesBg(tod) : `${Nest.ART}/krajina/${kraj}-${tod}.webp`; }
            // Vejce má pozadí podle toho, kde se zahřívá (Nest.kindFor: Tajemné hnízdo, krmítko, nebo strom), tvor podle svého domova
            const kind = Nest.kindFor(c);
            return Nest.sceneArt(Nest.inHome(c) ? c.w : kind === 'tajne' ? Nest.tajneSlots(c)[0] : kind, tod);
        };
        // opts: { tab, pick (karta v řadě), style (karta za dospělost v jiném stylu ze sbírky) }; bez tab poslední záložka
        const openProfile = (id, opts = {}) => {
            const c = load().c[id];
            if (!c || !Profile) return;
            if (c.w === 'memory') { if (opts.tab === 'k') openCard(id, false, opts.style || '', opts.pick && opts.pick !== 'd' ? opts.pick : ''); return; }
            if (opts.tab) keepTab(opts.tab);
            prof = { id, tab: Profile.tabOf(c, opts.tab || lastTab(), true), pick: opts.pick || '', style: opts.style || '', menu: false };
            drawProfile();
        };
        // Profil jen pro čtení (Burza, oddíl 34): tvor či vejce z nabídky, ne z Hnízda hráče. Nabídka se vloží do kopie stavu pod
        // původním id (povaha a vlastnosti se počítají z id a kupující ho obvykle dostane taky); nic se neukládá. Záložky a karty jako
        // u vlastního tvora (karta jde zvětšit), bez tužky, rodokmenu, akcí a Další; Zpět i křížek zavolá back (návrat do Burzy).
        // opts: { id (původní id tvora; bez něj se profil neotevře, povaha by byla vymyšlená), back }
        const openReadProfile = (c, opts = {}) => {
            const id = String(opts.id || '');
            if (!c || !Profile || typeof opts.back !== 'function' || !/^[a-z0-9-]{1,40}$/.test(id) || id === 'sbirka') return;
            const base = load();
            const state = { ...base, pt: '', gd: '', c: { ...base.c, [id]: c } };
            prof = { id, tab: Profile.tabOf(c, 'o'), pick: '', style: '', menu: false, ro: { state, back: opts.back } };
            drawProfile();
        };
        // Okno profilu je na všech záložkách stejně vysoké a hlavička, záložky i tlačítka dole stojí na místě (hlášení hráče 30. 12. 2026).
        // Při otevření se každá záložka na okamžik vloží a změří: portrét je na všech stejně velký, a to největší, se kterým se všechny
        // vejdou bez posouvání, a okno má výšku té nejdelší. Výsledek platí, dokud je profil otevřený a displej stejně velký.
        const PORTRAITS = [5.75, 4.5, 3.4, 2.6, 2.05];
        const evenTabs = (overlay, view, htmlOf) => {
            const panel = overlay && overlay.firstElementChild;
            const box = panel && panel.querySelector('[data-nest-profile]');
            if (!box || !deps.fitOverlay || !panel.clientHeight) return;
            const tabs = [...box.querySelectorAll('[data-profile-tab]:not([aria-disabled])')].map(el => el.dataset.profileTab);
            const screenKey = `${window.innerWidth}x${window.innerHeight}:${tabs.join('')}`; // záložka Duel se může doplnit později
            const apply = (el, e) => {
                el.classList.toggle('hn-pf-dense', Boolean(e.dense));
                el.classList.toggle('hn-pf-plain', Boolean(e.plain));
                el.style.setProperty('--pf-portrait', `${e.portrait}rem`);
                el.style.setProperty('--pf-hero', `${e.hero || 0}px`);
                el.style.setProperty('--pf-height', `${e.height || 0}px`);
            };
            if (!view.even || view.even.screen !== screenKey) {
                const probes = tabs.map(tab => { const el = document.createElement('div'); el.innerHTML = htmlOf(tab); const node = el.firstElementChild; deps.renderIcons(node); return node; });
                const measure = (e) => {
                    let shown = box;
                    const rows = probes.map(node => {
                        shown.replaceWith(node); shown = node; apply(node, e); deps.fitOverlay(overlay);
                        return { fits: panel.scrollHeight <= panel.clientHeight + 1, dense: overlay.classList.contains('fit-short'), height: node.offsetHeight, hero: node.querySelector('[data-profile-hero]').offsetHeight };
                    });
                    shown.replaceWith(box);
                    return { ...e, rows, fits: rows.filter(row => row.fits).length };
                };
                let best = null;
                for (const portrait of PORTRAITS) {
                    const tried = measure({ portrait });
                    if (!best || tried.fits > best.fits) best = tried;
                    if (best.fits === probes.length) break;
                }
                const dense = best.rows.some(row => row.dense);
                const top = (key, rows) => Math.max(...rows.map(row => row[key]));
                let even = measure({ portrait: best.portrait, dense });
                // Stejně vysoká hlavička (barva a štítky jsou jen na některých záložkách), jen když se s ní všechny záložky pořád vejdou
                // (jinak zkusí hlavičku bez štítků Parťák a Strážce)
                for (const plain of [false, true]) {
                    const base = plain ? measure({ portrait: best.portrait, dense, plain }) : even;
                    const tall = measure({ portrait: best.portrait, dense, plain, hero: top('hero', base.rows) });
                    if (tall.fits >= even.fits) { even = tall; break; }
                }
                view.even = { screen: screenKey, portrait: best.portrait, dense, plain: Boolean(even.plain), hero: even.hero || 0, height: top('height', even.rows) };
            }
            apply(box, view.even);
            deps.fitOverlay(overlay);
        };
        const drawProfile = () => {
            if (!prof) return;
            const ro = prof.ro || null;
            const state = ro ? ro.state : load();
            const t = today();
            const id = prof.id;
            const c = state.c[id];
            if (!c || (!ro && c.w === 'memory')) { prof = null; deps.closeDialog(); return; }
            const duelTab = duel.tab(state, id, t, Boolean(ro));
            prof.tab = Profile.tabOf(c, prof.tab, Boolean(duelTab));
            const name = Profile.titleOf(state, id, t);
            const htmlOf = (tab) => { const data = c.hatched && tab === 'k' ? Nest.cardData(state, id, t) : null;
            const raising = Nest.vychovaOf(c, id);
            return Profile.profileHtml(state, id, t, {
                tab, pick: prof.pick, style: prof.style, menu: prof.menu, scene: profileScene(c),
                portrait: thumb(c, 'absolute inset-0 h-full w-full', 'stastne'), pic: thumb(c, 'absolute inset-0 h-full w-full', 'stastne'),
                styles: Card ? Card.CARD_STYLES : {}, pose: data ? data.pose : null, fem: data ? data.fem : false, leg: Boolean(data) && Nest.hasLeg(data.sp), trade: !ro && Boolean(tradeApi()), readOnly: Boolean(ro), duel: duelTab, vychova: VychovaUi.aboutRow(raising, { ro: Boolean(ro), duel: Boolean(duelTab), masc: Nest.isMasc(c, state, id) }), raise: Boolean(!ro && raising && (raising.tWait || raising.sWait)), hero: tab === 'd' && duel.isHero(state, id)
            }); };
            const html = htmlOf(prof.tab);
            // Oddíl 37: Rodokmen (původ, rodiče, mláďata, pár) vedle tužky
            const pedigree = ctl.openPedigree ? `<button type="button" data-profile-pedigree aria-label="Rodokmen" title="Rodokmen" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full"><i data-lucide="network" class="h-4 w-4"></i></button>` : '';
            const aside = ro ? '' : `<span class="flex items-center gap-1.5">${pedigree}${c.hatched ? `<button type="button" data-profile-rename aria-label="${esc(`Přejmenovat: ${name}`)}" class="hn-disc flex h-9 w-9 items-center justify-center rounded-full"><i data-lucide="pencil" class="h-4 w-4"></i></button>` : ''}</span>`;
            const overlay = dialog(name, html, onProfile, aside);
            evenTabs(overlay, prof, htmlOf);
            // Krok profilu: tvor, záložka a vybraná karta (nabídka Další krokem není); Zpět vrátí předchozí záložku či kartu
            const snap = { ...prof, menu: false };
            step(`profil:${id}:${prof.tab}:${prof.pick}:${prof.style}`, () => { prof = { ...snap }; drawProfile(); });
            if (prof.tab === 'k') paintProfile(overlay, state, id);
            if (prof.tab === 'd') { duel.paintTab(state, id, t); VychovaUi.paintPins(overlay); if (!ro) ctl.vychova.seen(id); }
        };
        // Karty duelu se načetly až po otevření profilu: doplní se záložka Duel (jen když je profil opravdu vidět a nic nad ním)
        const duelReady = () => { if (prof && !cardZoom && !document.querySelector('[data-profile-tab="d"]') && document.querySelector('[data-profile-tab]')) drawProfile(); };
        // Zvětšené prohlížení karty z profilu (ťuknutí na náhled v záložce Karty, hlášení 2. 12. 2026): stejný vzhled a otáčení
        // jako vyjmutá karta v albu (.hn-zoom*, Tilt.zoom), jen bez příletu a s neutrálním tlačítkem Zavřít (žádné „Do alba“).
        // Zobrazuje přesně to, co už je v náhledu nakreslené (obsah se jen zkopíruje), žádné nové vykreslování karty.
        let cardZoom = null;
        // Profil jen pro čtení má Zpět s data-x-back: dokud je karta zvětšená, křížek zavře nejdřív ji (data-x-back se Zpět vrátí)
        let zoomBack = null;
        const closeCardZoom = () => {
            if (cardZoom) { cardZoom.remove(); cardZoom = null; }
            if (zoomBack) { if (zoomBack.isConnected) zoomBack.setAttribute('data-x-back', ''); zoomBack = null; }
        };
        const openCardZoom = (box) => {
            if (!box || !box.querySelector('[data-card-preview]') || !Tilt) return;
            const holder = document.createElement('div');
            holder.innerHTML = `<div class="hn-zoom" role="group" aria-label="Sběratelská karta">
                <div class="hn-zoom-dim" data-zoom-close></div>
                <div class="hn-zoom-stage"><div class="hn-zoom-card"><span data-zoom-box class="hn-zoom-face"></span></div></div>
                <div class="hn-zoom-bar"><button type="button" data-zoom-close data-x-back class="btn-3d-light hn-soft flex min-h-[2.75rem] w-full items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold"><i data-lucide="x" class="h-4 w-4"></i>Zavřít</button></div>
            </div>`;
            const el = holder.firstElementChild;
            el.querySelector('[data-zoom-box]').innerHTML = box.innerHTML;
            if (layZoom(el)) Tilt.zoom(el.querySelector('.hn-zoom-card'), { calm: calm() });
        };
        // Vrstva přes okno profilu (zvětšená karta, celé vysvětlení karty v duelu), zavře ji [data-zoom-close] uvnitř
        const layZoom = (el) => {
            const overlay = typeof document !== 'undefined' && document.getElementById('dialog-overlay');
            if (!overlay) return false;
            closeCardZoom();
            zoomBack = overlay.querySelector('[data-profile-back][data-x-back]');
            if (zoomBack) zoomBack.removeAttribute('data-x-back');
            cardZoom = el;
            if (calm()) cardZoom.classList.add('hn-zoom-calm');
            overlay.appendChild(cardZoom);
            deps.renderIcons(cardZoom);
            cardZoom.addEventListener('click', (event) => { event.stopPropagation(); if (event.target.closest('[data-zoom-close]')) closeCardZoom(); });
            return true;
        };
        // Karty v profilu: velký náhled vybrané karty (tažení přímo tady kartu otáčí jako jinde, ťuknutí bez tažení navíc otevře
        // zvětšené prohlížení výš), statický PNG pro stažení a sdílení, malé obrázky v řadě
        let profileSeq = 0;
        const paintProfile = (overlay, state, id) => {
            const panel = overlay && overlay.querySelector('[data-profile-panel="k"]');
            if (!panel || !Card) return;
            const seq = ++profileSeq;
            const t = today();
            const live = () => seq === profileSeq && panel.isConnected;
            if (cardNow) { try { URL.revokeObjectURL(cardNow.url); } catch (e) { /* nic */ } cardNow = null; }
            dropUrls();
            const box = panel.querySelector('[data-card-box]');
            if (box) {
                const kind = box.dataset.profileKind === 'd' ? '' : box.dataset.profileKind;
                const data = Nest.cardData(state, id, t, kind);
                const styleId = box.dataset.wear;
                const style = Card.CARD_STYLES[styleId];
                if (data && style) {
                    const alt = `Sběratelská karta: ${data.name}`;
                    if (Tilt) Tilt.wrap(box, { calm: calm(), onTap: () => openCardZoom(box) });
                    const failed = () => { if (live() && box.isConnected) box.innerHTML = '<p class="hn-ink-2 px-2 text-center text-[12px] font-bold">Kartu se nepodařilo vytvořit.</p>'; };
                    const ready = (card) => { if (!live()) return; cardNow = card; panel.querySelectorAll('[data-card-do="save"], [data-card-do="share"]').forEach(el => { el.disabled = false; }); };
                    if (style.live) previewInto(box, data, styleId, alt).then(() => Card.prepare(data, { style: styleId })).then(ready, failed);
                    else Card.prepare(data, { style: styleId }).then(card => { ready(card); if (live() && box.isConnected) box.innerHTML = `<img src="${esc(card.url)}" alt="${esc(alt)}" data-card-preview data-style="${esc(card.style)}" class="h-full w-full object-contain" draggable="false">`; }, failed);
                }
            }
            // Malé obrázky karet v řadě postupně (jedno plátno po druhém), zmenšené na šířku miniatury
            (async () => {
                for (const slot of panel.querySelectorAll('[data-card-mini]')) {
                    if (!live()) return;
                    const kind = slot.dataset.cardMini === 'd' ? '' : slot.dataset.cardMini;
                    const data = Nest.cardData(state, id, t, kind);
                    if (!data) continue;
                    const styleId = kind ? Nest.extraView(state, id, kind).style : Card.styleOf(data);
                    const key = binderKey(state, id, styleId, kind);
                    if (!miniUrls.has(key)) {
                        const big = await Card.render(data, { style: styleId });
                        const small = document.createElement('canvas');
                        small.width = 72; small.height = 101;
                        small.getContext('2d').drawImage(big, 0, 0, 72, 101);
                        const url = await new Promise(resolve => small.toBlob(blob => resolve(blob ? URL.createObjectURL(blob) : ''), 'image/png'));
                        if (url) miniUrls.set(key, url);
                    }
                    if (slot.isConnected && miniUrls.has(key)) slot.innerHTML = `<img src="${esc(miniUrls.get(key))}" alt="" class="h-full w-full object-contain" draggable="false">`;
                }
            })().catch(() => {});
        };
        const backToProfile = (id, tab = '') => () => openProfile(id, tab ? { tab } : {});
        const openSkill = (id, what) => {
            const state = load();
            const body = SkillUi ? SkillUi.html(state, id, today(), what, BTN_SOFT, duel.skillRows(state, id, today(), what)) : '';
            if (!body) return;
            dialog(SkillUi.titleOf(what), body, (event) => { if (event.target.closest('[data-skill-back]')) openProfile(id, { tab: 's' }); });
            step(`schopnost:${id}:${what}`, () => openSkill(id, what));
        };
        const onProfile = async (event) => {
            if (!prof) return;
            const id = prof.id;
            const target = event.target;
            // Výchova (oddíl 135): volba a cesta ze záložky O tvorovi na záložku Duel
            if (!prof.ro && target.closest('[data-vychova-forget]')) { ctl.vychova.forget({ id, back: backToProfile(id, 'd') }); return; }
            const raise = prof.ro ? null : target.closest('[data-vychova-choose], [data-profile-vychova]');
            if (raise) {
                if (raise.dataset.profileVychova === 'duel') { prof.tab = 'd'; prof.menu = false; keepTab('d'); drawProfile(); }
                else if (raise.dataset.profileVychova !== '') ctl.vychova.open({ id, back: backToProfile(id, document.querySelector('[data-profile-tab="d"]') ? 'd' : 'o') });
                return;
            }
            if (prof.tab === 'd' && duel.onTab(event, prof.ro ? prof.ro.state : load(), id, today(), layZoom)) return;
            // Jen pro čtení (Burza): Zpět, záložky a výběr karty v řadě, nic dalšího
            if (prof.ro) {
                const ro = prof.ro;
                if (target.closest('[data-profile-back]')) { prof = null; ro.back(); return; }
                const tab = target.closest('[data-profile-tab]');
                if (tab) {
                    if (tab.getAttribute('aria-disabled') === 'true') { deps.showToast('Schopnosti má až vylíhnutý tvor.'); return; }
                    prof.tab = tab.dataset.profileTab;
                    drawProfile();
                    return;
                }
                const slot = target.closest('[data-profile-slot]');
                if (slot) { prof.pick = slot.dataset.profileSlot; drawProfile(); }
                return;
            }
            if (target.closest('[data-profile-rename]')) { openName(id, false, false, backToProfile(id)); return; }
            if (target.closest('[data-profile-pedigree]')) { ctl.openPedigree(id, backToProfile(id)); return; }
            if (target.closest('[data-owl-learn]')) { openLearn(id); return; }
            const skill = target.closest('[data-skill-open]');
            if (skill) { openSkill(id, skill.dataset.skillOpen); return; }
            const tab = target.closest('[data-profile-tab]');
            if (tab) {
                if (tab.getAttribute('aria-disabled') === 'true') { deps.showToast('Schopnosti má až vylíhnutý tvor.'); return; }
                prof.tab = tab.dataset.profileTab;
                prof.menu = false;
                keepTab(prof.tab);
                drawProfile();
                return;
            }
            const slot = target.closest('[data-profile-slot]');
            if (slot) { prof.pick = slot.dataset.profileSlot; prof.style = ''; prof.menu = false; drawProfile(); return; }
            const act = target.closest('[data-profile-act]');
            if (act) {
                const what = act.dataset.profileAct;
                if (what === 'more') { prof.menu = !prof.menu; drawProfile(); return; }
                prof.menu = false;
                if (what === 'hrdina') { const text = duel.tapHero(load(), id); if (text) deps.showToast(text); drawProfile(); return; }
                if (what === 'pt' || what === 'gd') {
                    const st = load();
                    const on = what === 'pt' ? st.pt === id : st.gd === id;
                    const name = st.c[id].name || 'Tvor';
                    const result = Nest.setHelper(st, what, on ? '' : id, today(), now());
                    if (!result.ok) { deps.showToast(result.reason); return; }
                    save(result.state);
                    deps.showToast(on ? (what === 'pt' ? 'Parťákem je zase tvor v hnízdě.' : 'Hnízdo teď nikdo nehlídá.') : what === 'pt' ? `${name} je tvůj parťák v tréninku.` : `${name} je strážce hnízda.`);
                    drawProfile();
                    return;
                }
                if (what === 'perch') {
                    // Přestěhovat: okno se zavře a v lese se ukážou volné větve (sova, kterou hráč stěhuje, svítí)
                    prof = null;
                    deps.closeDialog();
                    ctl.forestMove = id;
                    ctl.forestPick = id;
                    const at = Nest.forestSpot(load(), id);
                    if (at) { ctl.kraj = at.kraj; ctl.forestPage = at.page; }
                    if (ctl.view === 'forest') render(); else { ctl.view = 'forest'; render(); }
                    return;
                }
                if (what === 'forest') { confirmSend(id, backToProfile(id)); return; }
                if (what === 'nest') {
                    // Ze skladu do hnízda (výběr místa, u obsazeného otázka, nest-misto-ui.js); když to nikam nejde, profil zůstane a řekne proč
                    const why = placeBlock(id, 'sklad');
                    if (why) { deps.showToast(why); return; }
                    prof = null;
                    deps.closeDialog();
                    choosePlace(id, 'sklad', (where) => putEgg(id, where), backToProfile(id));
                    return;
                }
                return;
            }
            const item = target.closest('[data-profile-menu]');
            if (item) {
                if (item.getAttribute('aria-disabled') === 'true') return;
                const what = item.dataset.profileMenu;
                prof.menu = false;
                if (what === 'bring') { prof = null; deps.closeDialog(); choosePlace(id, 'forest', (where) => bring(id, where), backToProfile(id)); return; }
                if (what === 'release') { confirmRelease(id); return; }
                if (what === 'sell') { confirmSell(id, backToProfile(id)); return; }
                if (what === 'market') { openSell(id); return; }
                if (what === 'gift') { openGift(id); return; }
                if (what === 'trade') { openTrade(id); return; }
                // Realistické vejce (oddíl 82): první nátěr zdarma (okno převzetí i dodatečně)
                if (what === 'paint') { if (openTake) openTake(id, backToProfile(id)); return; }
                // Realistické vejce (oddíl 82): přemalování za peříčka, Zpět vrátí do profilu
                if (what === 'repaint') { if (openRepaint) openRepaint(id, backToProfile(id)); return; }
                return;
            }
            const button = target.closest('[data-card-do]');
            if (button) {
                const act = button.dataset.cardDo;
                const panel = target.closest('[data-profile-panel]');
                const kind = panel ? panel.dataset.profilePick || '' : '';
                const ck = kind === 'd' ? '' : kind;
                if (act === 'phase-save') { savePhase(id); return; }
                if (act === 'odds') { openOdds(id, ck); return; }
                if (act === 'styles') { openStyles(id); return; }
                if (act === 'polish') { openPolish(id, '', ck); return; }
                if (!cardNow) return;
                const name = Profile.titleOf(load(), id, today());
                if (act === 'save') { Photo.download(cardNow); deps.showToast('Karta je uložená ve stažených souborech'); return; }
                const how = await Photo.share(cardNow, { title: `${name}: sběratelská karta`, text: 'Moje karta z Hnízda v Mudrlantovi' });
                if (how === 'downloaded') deps.showToast('Sdílení tu nejde, karta je uložená ve stažených souborech');
                else if (how === 'failed') deps.showToast('Kartu se nepodařilo uložit');
                return;
            }
            // Klepnutí jinam zavře nabídku Další
            if (prof.menu && !target.closest('[data-profile-more-menu]')) { prof.menu = false; drawProfile(); }
        };
        // Sběratelská karta vzpomínky: náhled (u nejvzácnějších stylů animovaný), stažení a sdílení statického PNG; u dospělého šance,
        // styly karty a leštění. style = ukázat v jiném stylu ze sbírky (album stylů)
        const openCard = (id, fromPhoto = false, wanted = '', kind = '') => {
            if (kind) { openExtraCard(id, kind); return; }
            const state = load();
            const data = Nest.cardData(state, id, today());
            if (!data || !Card) { deps.showToast('Kartu má jen vylíhnutý tvor.'); return; }
            if (cardNow) { try { URL.revokeObjectURL(cardNow.url); } catch (e) { /* nic */ } cardNow = null; }
            dropUrls();
            const view = Nest.cardView(state, id, today());
            const styleId = Card.styleOf(data, wanted);
            const style = Card.CARD_STYLES[styleId];
            const name = data.name;
            // Karta vzpomínky (okno Vzpomínky, Album.memoryCard): jen ke čtení, bez šancí, leštění a ukládání karty fáze; Styly jen ukážou
            const memo = state.c[id].w === 'memory';
            // Karta fáze (oddíl 30): mladý tvor si v každém věku může jednou uložit kartu
            const phase = view && !view.has ? Nest.phaseCardInfo(state, id) : null;
            const phaseRow = !phase || !phase.kind || (memo && !phase.have) ? '' : phase.have
                ? `<button type="button" data-card-do="phase-open" data-phase-kind="${esc(phase.kind)}" class="${BTN_SOFT} w-full"><i data-lucide="layers" class="h-4 w-4"></i>Ukázat kartu: ${esc(phase.name)}</button>`
                // Od AUTO_PHASE_FROM se karta uloží sama těsně před dorostením (nest.js autoPhaseCard), tlačítko jen dřív
                : today() >= Nest.AUTO_PHASE_FROM ? `<p data-phase-help class="hn-ink-2 text-center text-[11.5px] font-semibold leading-snug">${esc(`Karta ${phase.name.toLowerCase()} se uloží sama těsně předtím, než doroste.`)}</p>`
                : `<div class="flex w-full flex-col gap-1"><button type="button" data-card-do="phase-save" ${phase.can ? '' : 'disabled'} class="${BTN} w-full"><i data-lucide="sparkles" class="h-4 w-4"></i>Uložit kartu: ${esc(phase.name)}</button>
                    <p data-phase-help class="hn-ink-2 text-center text-[11.5px] font-semibold leading-snug">${esc(phase.can ? 'V každém věku si můžeš uložit jednu kartu. Ukáže, jak teď vypadá.' : phase.reason)}</p></div>`;
            const overlay = dialog('Sběratelská karta', `
                <div data-nest-card="${esc(style.id)}" class="flex flex-col items-center gap-2">
                    <div data-card-box class="hn-panel relative flex aspect-[5/7] ${phaseRow ? 'h-[min(40vh,21rem)] short:h-[min(33vh,17rem)]' : 'h-[min(44vh,23rem)] short:h-[min(38vh,20rem)]'} items-center justify-center overflow-hidden hn-card-corners"><i data-lucide="loader" class="h-6 w-6 motion-safe:animate-spin"></i></div>
                    <p class="hn-ink-2 flex flex-wrap items-center justify-center gap-1.5 text-center text-[11.5px] font-bold leading-snug">${CardsUi.chip(style.rarity)}<span>${esc(style.name)} · č. ${esc(data.serial)}</span></p>
                    ${Nest.Cards.poseNote(data.pose, data.fem, Nest.hasLeg(data.sp)) ? `<p data-card-pose class="hn-ink text-center text-[12px] font-bold leading-snug">${esc(Nest.Cards.poseNote(data.pose, data.fem, Nest.hasLeg(data.sp)))}</p>` : ''}
                    <div class="grid w-full grid-cols-2 gap-2">
                        <button type="button" data-card-do="save" disabled class="${BTN_SOFT}"><i data-lucide="download" class="h-4 w-4"></i>Stáhnout</button>
                        <button type="button" data-card-do="share" disabled class="${BTN}"><i data-lucide="share-2" class="h-4 w-4"></i>Sdílet</button>
                    </div>
                    ${memo ? `${phaseRow}<p data-card-memory class="hn-ink-2 text-center text-[11.5px] font-semibold leading-snug">${esc(`Vzpomínka · ${memoryWhen(state.c[id])}`)}</p>
                    <div class="grid w-full ${view && view.has ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                        <button type="button" data-card-do="memories" class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Vzpomínky</button>
                        ${view && view.has ? `<button type="button" data-card-do="styles" class="${BTN_SOFT}"><i data-lucide="layers" class="h-4 w-4"></i>Styly ${view.owned.length}</button>` : ''}
                    </div>` : view && view.has ? `<div class="grid w-full grid-cols-3 gap-1.5">
                        <button type="button" data-card-do="odds" class="${BTN_SOFT} !px-1 !text-[12.5px]"><i data-lucide="dices" class="h-4 w-4"></i>Šance</button>
                        <button type="button" data-card-do="styles" class="${BTN_SOFT} !px-1 !text-[12.5px]"><i data-lucide="layers" class="h-4 w-4"></i>Styly ${view.owned.length}</button>
                        <button type="button" data-card-do="polish" class="${BTN_SOFT} !px-1 !text-[12.5px]"><i data-lucide="sparkles" class="h-4 w-4"></i>Vyleštit</button>
                    </div>` : `${phaseRow}<button type="button" data-card-do="odds" class="${BTN_SOFT} w-full"><i data-lucide="dices" class="h-4 w-4"></i>Karta padne v dospělosti: šance</button>`}
                </div>`, async (event) => {
                const button = event.target.closest('[data-card-do]');
                if (!button) return;
                const act = button.dataset.cardDo;
                if (act === 'memories') { openMemories(); return; }
                if (act === 'phase-save') { if (!memo) savePhase(id); return; }
                if (act === 'phase-open') { openExtraCard(id, button.dataset.phaseKind); return; }
                if (memo && (act === 'odds' || act === 'polish')) return;
                if (act === 'odds') { openOdds(id); return; }
                if (act === 'styles') { openStyles(id); return; }
                if (act === 'polish') { openPolish(id); return; }
                if (!cardNow) return;
                if (act === 'save') { Photo.download(cardNow); deps.showToast('Karta je uložená ve stažených souborech'); return; }
                const how = await Photo.share(cardNow, { title: `${name}: sběratelská karta`, text: 'Moje karta z Hnízda v Mudrlantovi' });
                if (how === 'downloaded') deps.showToast('Sdílení tu nejde, karta je uložená ve stažených souborech');
                else if (how === 'failed') deps.showToast('Kartu se nepodařilo uložit');
            });
            step(`karta:${id}:${styleId}`, () => openCard(id, fromPhoto, wanted));
            const box = overlay && overlay.querySelector('[data-card-box]');
            // Kartou jde otáčet prstem (nest-tilt.js: rub, hrana, odlesk, dvojklepnutí zpět čelem)
            if (box && Tilt) Tilt.wrap(box, { calm: calm() });
            const failed = () => { const b = overlay && overlay.isConnected && overlay.querySelector('[data-card-box]'); if (b) b.innerHTML = '<p class="hn-ink-2 px-3 text-center text-[13px] font-bold">Kartu se nepodařilo vytvořit.</p>'; };
            // Statický PNG pro sdílení a stažení (u animovaných stylů zvlášť, náhled je bez pohyblivých prvků)
            const ready = (card) => { cardNow = card; if (overlay && overlay.isConnected) overlay.querySelectorAll('[data-card-do="save"], [data-card-do="share"]').forEach(el => { el.disabled = false; }); };
            if (style.live) previewInto(box, data, styleId, `Sběratelská karta: ${name}`).then(() => Card.prepare(data, { style: styleId })).then(ready, failed);
            else Card.prepare(data, { style: styleId }).then(card => { ready(card); const b = overlay && overlay.isConnected && overlay.querySelector('[data-card-box]'); if (b) b.innerHTML = `<img src="${esc(card.url)}" alt="${esc(`Sběratelská karta: ${name}`)}" data-card-preview data-style="${esc(card.style)}" class="h-full w-full object-contain">`; }, failed);
        };
        // Šance a pojistka (otevřeně, pro vzácnost tohoto tvora)
        const openOdds = (id, kind = '') => {
            const view = kind ? Nest.extraView(load(), id, kind) : Nest.cardView(load(), id, today());
            if (!view) return;
            dialog('Jakou kartu může dostat?', `${CardsUi.oddsHtml(view, kind)}<button type="button" data-odds-back class="${BTN_SOFT} mt-2 w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět na kartu</button>`, (event) => { if (event.target.closest('[data-odds-back]')) showCard(id, kind); });
            step(`sance:${id}:${kind}`, () => openOdds(id, kind));
        };
        // ----- Oddíl 30: karta vejce a karty fází -----
        // Název karty navíc pro okna: „Karta vejce“, „Karta fáze Mládě“
        const extraTitle = (ev) => (ev.kind === 'e' ? 'Karta vejce' : `Karta fáze ${ev.phaseName}`);
        // Uložit kartu fáze a hned ji odhalit otočením
        const savePhase = (id) => {
            const result = Nest.savePhaseCard(load(), id, today());
            if (!result.ok) { deps.showToast(result.reason); return; }
            save(result.state);
            openReveal(id, { kind: result.kind });
        };
        // Okno karty vejce či fáze: náhled, stažení, sdílení a šance (styl karty se nemění ani neleští)
        const openExtraCard = (id, kind) => {
            const state = load();
            const data = Nest.cardData(state, id, today(), kind);
            const ev = Nest.extraView(state, id, kind);
            if (!data || !ev || !Card) { deps.showToast('Tahle karta tu není.'); return; }
            if (cardNow) { try { URL.revokeObjectURL(cardNow.url); } catch (e) { /* nic */ } cardNow = null; }
            dropUrls();
            const style = Card.CARD_STYLES[ev.style];
            const c = state.c[id];
            const who = kind === 'e' ? data.name : `${data.name}, ${ev.phaseName.toLowerCase()}`;
            const memo = Boolean(c) && c.w === 'memory';
            const born = kind === 'e' && data.born ? `<p data-card-born class="hn-ink text-center text-[12px] font-bold leading-snug">${esc(`${data.born.fem ? 'Vylíhla' : 'Vylíhl'} se z něj ${data.born.name}. Karta zůstává jako památka.`)}</p>` : '';
            const overlay = dialog(extraTitle(ev), `
                <div data-nest-card="${esc(style.id)}" data-card-kind="${esc(kind)}" class="flex flex-col items-center gap-2">
                    <div data-card-box class="hn-panel relative flex aspect-[5/7] h-[min(48vh,24rem)] items-center justify-center overflow-hidden hn-card-corners short:h-[min(42vh,21rem)]"><i data-lucide="loader" class="h-6 w-6 motion-safe:animate-spin"></i></div>
                    <p class="hn-ink-2 flex flex-wrap items-center justify-center gap-1.5 text-center text-[11.5px] font-bold leading-snug">${CardsUi.chip(style.rarity)}<span>${esc(style.name)} · ${esc(who)}</span></p>
                    ${born}${memo ? `<p data-card-memory class="hn-ink-2 text-center text-[11.5px] font-semibold leading-snug">${esc(`Vzpomínka · ${memoryWhen(c)}`)}</p>` : ''}
                    <div class="grid w-full ${memo ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5">
                        <button type="button" data-card-do="save" disabled class="${BTN_SOFT} !px-1 !text-[12.5px]"><i data-lucide="download" class="h-4 w-4"></i>Stáhnout</button>
                        <button type="button" data-card-do="share" disabled class="${BTN} !px-1 !text-[12.5px]"><i data-lucide="share-2" class="h-4 w-4"></i>Sdílet</button>
                        ${memo ? '' : `<button type="button" data-card-do="odds" class="${BTN_SOFT} !px-1 !text-[12.5px]"><i data-lucide="dices" class="h-4 w-4"></i>Šance</button>`}
                    </div>
                    <div class="grid w-full ${c && c.hatched && c.sp ? 'grid-cols-2' : 'grid-cols-1'} gap-1.5">
                        ${memo ? `<button type="button" data-card-do="memories" class="${BTN_SOFT}"><i data-lucide="chevron-left" class="h-4 w-4"></i>Vzpomínky</button>` : `<button type="button" data-card-do="polish" class="${BTN_SOFT}"><i data-lucide="sparkles" class="h-4 w-4"></i>Vyleštit</button>`}
                        ${c && c.hatched && c.sp ? `<button type="button" data-card-do="main" class="${BTN_SOFT}"><i data-lucide="layers" class="h-4 w-4"></i>Karta tvora</button>` : ''}
                    </div>
                </div>`, async (event) => {
                const button = event.target.closest('[data-card-do]');
                if (!button) return;
                const act = button.dataset.cardDo;
                if (act === 'memories') { openMemories(); return; }
                if (memo && (act === 'odds' || act === 'polish')) return;
                if (act === 'odds') { openOdds(id, kind); return; }
                if (act === 'main') { showCard(id); return; }
                if (act === 'polish') { openPolish(id, '', kind); return; }
                if (!cardNow) return;
                if (act === 'save') { Photo.download(cardNow); deps.showToast('Karta je uložená ve stažených souborech'); return; }
                const how = await Photo.share(cardNow, { title: `${data.name}: sběratelská karta`, text: 'Moje karta z Hnízda v Mudrlantovi' });
                if (how === 'downloaded') deps.showToast('Sdílení tu nejde, karta je uložená ve stažených souborech');
                else if (how === 'failed') deps.showToast('Kartu se nepodařilo uložit');
            });
            step(`karta:${id}:${kind}`, () => openExtraCard(id, kind));
            const box = overlay && overlay.querySelector('[data-card-box]');
            // Kartou vejce či fáze jde otáčet prstem stejně jako kartou tvora (nest-tilt.js)
            if (box && Tilt) Tilt.wrap(box, { calm: calm() });
            const failed = () => { const b = overlay && overlay.isConnected && overlay.querySelector('[data-card-box]'); if (b) b.innerHTML = '<p class="hn-ink-2 px-3 text-center text-[13px] font-bold">Kartu se nepodařilo vytvořit.</p>'; };
            const ready = (card) => { cardNow = card; if (overlay && overlay.isConnected) overlay.querySelectorAll('[data-card-do="save"], [data-card-do="share"]').forEach(el => { el.disabled = false; }); };
            if (style.live) previewInto(box, data, style.id, `Sběratelská karta: ${data.name}`).then(() => Card.prepare(data, { style: style.id })).then(ready, failed);
            else Card.prepare(data, { style: style.id }).then(card => { ready(card); const b = overlay && overlay.isConnected && overlay.querySelector('[data-card-box]'); if (b) b.innerHTML = `<img src="${esc(card.url)}" alt="${esc(`Sběratelská karta: ${data.name}`)}" data-card-preview data-style="${esc(card.style)}" class="h-full w-full object-contain">`; }, failed);
        };
        // Styly karty: který styl karta nosí (nic se neztratí)
        const openStyles = (id) => {
            const view = Nest.cardView(load(), id, today());
            if (!view || !view.has) return;
            // Karta vzpomínky: styly jen ke čtení, bez nasazení a výměny
            if (load().c[id].w === 'memory') {
                dialog('Styly karty', `${CardsUi.stylesHtml(view, Card.CARD_STYLES, true)}<button type="button" data-styles-back class="${BTN_SOFT} mt-2 w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět na kartu</button>`, (event) => {
                    if (event.target.closest('[data-styles-back]')) showCard(id);
                });
                step(`styly:${id}`, () => openStyles(id));
                return;
            }
            // Oddíl 33b: Vyměnit kartu (jen se zapnutými výměnami; tvor si nechá aspoň jednu kartu)
            const swap = tradeApi() && tradeApi().cardOffer ? `<button type="button" data-styles-trade ${view.owned.length > 1 ? '' : 'disabled'} class="${BTN_SOFT} w-full"><i data-lucide="repeat" class="h-4 w-4"></i>Vyměnit kartu${view.owned.length > 1 ? '' : ': poslední nejde'}</button>` : '';
            dialog('Styly karty', `${CardsUi.stylesHtml(view, Card.CARD_STYLES)}<div class="mt-2 grid ${swap ? 'grid-cols-2' : 'grid-cols-1'} gap-2">${swap}<button type="button" data-styles-back class="${BTN_SOFT} w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět na kartu</button></div>`, (event) => {
                if (event.target.closest('[data-styles-back]')) { showCard(id); return; }
                const tr = event.target.closest('[data-styles-trade]');
                if (tr && !tr.disabled) { openCardTrade({ creature: id, back: 'styles' }); return; }
                const b = event.target.closest('[data-wear-style]');
                if (!b) return;
                const result = Nest.wearCard(load(), id, b.dataset.wearStyle, now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                showCard(id);
            });
            step(`styly:${id}`, () => openStyles(id));
        };
        // Leštění: tři styly o stupeň výš na výběr (náhledy karty v každém z nich), peříčka a úkol. kind = karta vejce (e) či fáze
        // (f1–f4): stejná pravidla, vlastní úkol a odpočet (6. 12. 2026); karta vejce se leští vaječnými styly
        let polishPick = '';
        const openPolish = (id, pick = '', kind = '') => {
            const state = load();
            const view = kind ? Nest.extraView(state, id, kind, today()) : Nest.cardView(state, id, today());
            const data = Nest.cardData(state, id, today(), kind);
            if (!view || (!kind && !view.has) || !data) return;
            polishPick = view.polish.options.includes(pick) ? pick : '';
            dropUrls();
            const dev = Boolean(deps.dev && deps.dev());
            prepareSound('vejce-lesteni');
            const overlay = dialog('Vyleštit kartu', `${CardsUi.polishHtml(view, Card.CARD_STYLES, Nest.balance(state).feathers, polishPick, feather('h-4 w-4'), dev)}<button type="button" data-polish-back class="${BTN_SOFT} mt-2 w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>Zpět na kartu</button>`, (event) => {
                if (event.target.closest('[data-polish-back]')) { showCard(id, kind); return; }
                const tile = event.target.closest('[data-polish-pick]');
                if (tile && !tile.disabled) {
                    polishPick = tile.dataset.polishPick;
                    overlay.querySelectorAll('[data-polish-pick]').forEach(el => el.setAttribute('aria-pressed', String(el === tile)));
                    const go = overlay.querySelector('[data-polish-do]'); if (go) go.disabled = !view.polish.can;
                    const devGo = overlay.querySelector('[data-polish-dev]'); if (devGo) devGo.disabled = false;
                    return;
                }
                // Vývojář: vyleštit hned bez peříček, úkolu a čekání (zkouška se zálohou, vrátí ji Vrátit můj postup)
                const devBtn = event.target.closest('[data-polish-dev]');
                if (devBtn && polishPick) {
                    if (deps.devBegin) deps.devBegin();
                    const before = load();
                    const result = kind ? Nest.polishExtra(before, id, kind, polishPick, today(), true) : Nest.devPolish(before, today(), id, polishPick, now());
                    if (!result.ok) { deps.showToast(result.reason); return; }
                    save(result.state);
                    openPolishFx(id, data, result.style, result.tier, kind);
                    return;
                }
                if (!event.target.closest('[data-polish-do]') || !polishPick) return;
                const result = kind ? Nest.polishExtra(load(), id, kind, polishPick, today()) : Nest.polishCard(load(), id, polishPick, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                openPolishFx(id, data, result.style, result.tier, kind);
            });
            step(`lesteni:${id}:${kind}`, () => openPolish(id, polishPick, kind));
            // Náhledy postupně (jedno plátno po druhém), zmenšené na šířku dlaždice
            (async () => {
                for (const style of view.polish.options) {
                    const slot = overlay && overlay.isConnected && overlay.querySelector(`[data-polish-thumb="${style}"]`);
                    if (!slot) return;
                    const big = await Card.render(data, { style });
                    const small = document.createElement('canvas');
                    small.width = 216; small.height = 302;
                    small.getContext('2d').drawImage(big, 0, 0, 216, 302);
                    const url = await blobUrl(small);
                    if (slot.isConnected && url) slot.innerHTML = `<img src="${esc(url)}" alt="" class="h-full w-full object-contain" draggable="false">`;
                }
            })().catch(() => {});
        };
        // Animace leštění: stará karta (data = stav před leštěním) se zaleskne a přetočí na nový styl, záblesk v barvě vzácnosti
        // a jiskry; po animaci jméno stylu a Hotovo (zpět na kartu). Při „omezit pohyb“ se karty jen prolnou.
        const openPolishFx = (id, data, style, tier, kind = '') => {
            dropUrls();
            const overlay = dialog('Vyleštěno', CardsUi.polishFxHtml({ to: tier, style, styles: Card.CARD_STYLES }), (event) => {
                if (event.target.closest('[data-polish-done]')) showCard(id, kind);
            });
            const stage = overlay && overlay.querySelector('[data-polish-stage]');
            if (!stage) return;
            const oldStyle = Card.styleOf(data);
            const name = `Sběratelská karta: ${data.name}`;
            Promise.all([
                previewInto(stage.querySelector('[data-card-old]'), data, oldStyle, name),
                previewInto(stage.querySelector('[data-card-box]'), { ...data, card: style }, style, name)
            ]).catch(() => {}).then(() => {
                if (!stage.isConnected) return;
                const still = calm();
                const flip = () => {
                    if (!stage.isConnected) return;
                    stage.dataset.flipped = '1';
                    const box = stage.closest('[data-card-polishing]');
                    if (box) box.dataset.open = '1';
                    sound(Nest.Cards.tierIndex(tier) >= 5 ? 'karta-vzacna' : 'karta-otoc');
                };
                if (still) { setTimeout(flip, 250); return; }
                setTimeout(() => { if (stage.isConnected) { stage.dataset.shine = '1'; sound('vejce-lesteni'); } }, 250);
                setTimeout(flip, 1150);
            });
        };
        // Album stylů karet (jen objevené styly od nejvzácnějších, nest-binder.js): v kapse karta tvora v tom stylu, klepnutí ji vyjme
        const openCardAlbum = () => {
            const state = load();
            const album = Nest.cardAlbum(state);
            const styles = Card ? Card.CARD_STYLES : {};
            const overlay = dialog('Album stylů karet', CardsUi.albumHtml(album, styles, Nest.luxAlbum(state)), (event) => {
                // Oddíl 24: luxusní karta za 50 objevených stylů čeká na tvora
                if (event.target.closest('[data-card-album-lux="ready"]')) openLuxPick();
            });
            if (overlay && overlay.firstElementChild) overlay.firstElementChild.classList.add('hn-book-panel');
            const items = CardsUi.albumStyles(album, styles).map(x => {
                const c = x.id && state.c[x.id];
                const name = styles[x.style] ? styles[x.style].name : x.style;
                // Vaječný styl (oddíl 30) nese karta vejce, jiný styl může nést karta fáze: v kapse ta karta
                const has = c && (!x.ck || (c.ke && c.ke[x.ck]));
                // Styl jen ze Sbírky karet (oddíl 32): v kapse karta ze sbírky
                if (!has && x.sb && state.sb && state.sb[x.sb]) { const it = sbItem(state, x); return { ...it, label: `${name}, ${Nest.Cards.tierName(x.tier)}: ${it.label}`, attrs: { ...it.attrs, 'data-card-album-style': x.style } }; }
                const who = !c ? '' : c.hatched && c.sp ? c.name || Nest.SPECIES[c.sp].short : Nest.eggName(c);
                return {
                    ...x, ck: has ? x.ck : '', back: has ? false : Nest.Cards.backOf(x.tier).cls, key: has ? binderKey(state, x.id, x.style, x.ck) : `rub|${x.style}`,
                    label: `${name}, ${Nest.Cards.tierName(x.tier)}${has ? `: ${who}` : ''}`,
                    attrs: { 'data-card-album-style': x.style, 'data-creature': has ? x.id : '', ...(has && x.ck ? { 'data-album-ck': x.ck } : {}) }
                };
            });
            step('album-stylu', openCardAlbum);
            mountBinder(overlay, 'styly', items, (item) => showCard(item.id, item.ck || '', item.style));
        };
        // Odhalení nové karty (dospělost, milník; nest-reveal.js): karta přiletí rubem, třese se a září v barvě vzácnosti, pak se sama
        // otočí (klepnutí urychlí); jiskry, od Vzácné paprsky, od Legendární dramatičtější otočení, u dvou nejvyšších déšť jisker
        // opts: title a intro z okna Dospělost (pak se karta zapíše jako viděná hned, okno ji ukázalo)
        // opts.demo = styl (vývojář): jen ukázka odhalení v tom stylu, nic se neukládá
        // opts.kind = karta vejce (e) či fáze (f1–f4, oddíl 30): stejné odhalení, zapíše se jako viděná karta navíc
        // opts.lux = klíč luxusní karty mimo los (oddíl 24: lux|album50 za milník alba, lux|bal|… z balíčku karet)
        const ahead = OdhaleniPredem && Card ? OdhaleniPredem.create({ Card, Cards: Nest.Cards }) : null;
        // Které karty se teď odhalí a v jakém pořadí: los za dospělost a milník, karta vejce a fáze, luxusní karta (revealCards)
        const quietCards = (state) => Object.keys(state.c).filter(id => {
            const c = state.c[id];
            const first = c.kr && c.kr.r && c.kr.r[0];
            const unseen = c.kr ? Nest.Cards.unseen(c.kr) : [];
            // Kartu vybranou Mudrlantem (u, blok 72) hráč vždy odhalí otočením
            return unseen.length && first.k === 'g' && unseen.every(r => r.d === first.d && (r.k === 'g' || r.k === 'm') && !r.u);
        });
        const nextCards = (state) => {
            const quiet = new Set(quietCards(state));
            // Karta vejce počká, až si hráč vybere nátěr nového vejce (nest-realvejce-ui.js openTake), ať mu do něj neskočí
            const unpainted = new Set(Nest.realPending(state));
            return [
                ...Object.keys(state.c).sort().filter(id => !quiet.has(id) && state.c[id].kr && Nest.Cards.unseen(state.c[id].kr).length).map(id => ({ id, opts: {} })),
                ...Nest.extraUnseen(state).filter(e => !(e.kind === 'e' && unpainted.has(e.id))).map(e => ({ id: e.id, opts: { kind: e.kind } })),
                ...Nest.luxUnseen(state).map(lux => ({ id: lux.id, opts: { lux: lux.k } }))
            ];
        };
        // Data líce karty, která se odhalí: { data, style, tier }, stejná jako v openReveal
        const faceOf = (state, { id, opts }) => {
            const data = Nest.cardData(state, id, today(), opts.kind || '');
            if (!data) return null;
            const roll = opts.lux ? { s: ((state.c[id].kr || {}).x || []).find(e => e.k === opts.lux).s, t: 'luxus' }
                : opts.kind ? Nest.extraView(state, id, opts.kind).roll : Nest.cardView(state, id, today()).unseen[0];
            return { data: { ...data, card: roll.s }, style: roll.s, tier: roll.t };
        };
        const facesOf = (state, count) => { try { return nextCards(state).slice(0, count).map(next => faceOf(state, next)).filter(Boolean); } catch (e) { return []; } };
        // Stav, jaký bude po otevření Hnízda (dospělost a fáze k dnešku), jen v kopii: karty se připraví už na hlavní obrazovce
        const settledCopy = () => { const state = load(); try { return Nest.started(state) ? Nest.settle(state, today(), now()).state : state; } catch (e) { return state; } };
        const revealFiles = () => (ahead ? facesOf(settledCopy(), 3).flatMap(f => [Nest.Cards.backOf(f.tier).src, Nest.Cards.backOf(f.tier).logo, ...Card.cardFiles(f.data, f.style)]) : []);
        const revealAhead = (count = 2) => (ahead ? facesOf(settledCopy(), count).reduce((p, f) => p.then(() => ahead.front(f.data, f.style, f.tier).promise), Promise.resolve()) : Promise.resolve());
        const openReveal = (id, opts = {}) => {
            const state = load();
            const kind = opts.kind || '';
            const ev = kind ? Nest.extraView(state, id, kind) : null;
            const view = kind ? null : Nest.cardView(state, id, today());
            const data = Nest.cardData(state, id, today(), kind);
            const demo = opts.demo || '';
            const luxKey = opts.lux || '';
            const lux = luxKey && state.c[id] && state.c[id].kr ? (state.c[id].kr.x || []).find(e => e.k === luxKey) : null;
            if (luxKey && !lux) return false;
            if ((kind ? !ev : !view) || !data || !Card || (!demo && !kind && !lux && !view.unseen.length)) return false;
            const roll = demo ? { k: kind || 'd', d: today(), s: demo, t: Nest.Cards.tierOf(demo) } : lux ? { k: 'x', d: lux.d, s: lux.s, t: 'luxus' } : kind ? ev.roll : view.unseen[0];
            // Kartu v dospělosti mohl vybrat Mudrlant (roll.u, blok 72): odhalení vypadá jako u losu, šance té vzácnosti, nic navíc
            const chance = lux ? 0 : kind ? ev.chance : Nest.Cards.chancesFor(view.cls, roll.p ? (roll.p === 2 ? 'epicka' : 'vzacna') : '')[Nest.Cards.tierIndex(roll.t)];
            const note = !lux ? '' : luxKey === Nest.Cards.LUX_ALBUM_KEY ? `Odměna za ${Nest.Cards.LUX_ALBUM} objevených stylů karet.` : luxKey.startsWith('lux|od|') ? 'Luxusní karta od předchozího hráče.' : 'Luxusní karta z balíčku karet.';
            // Výchova (oddíl 135): karta za dospívání a za dospělost řekne i to, jaké tělo a schopnost si tvor nese do duelu (jednou)
            const grown = !demo && !lux && !opts.intro && (!kind || kind === 'f4') ? ctl.vychova.news(id) : '';
            const see = (st) => (lux ? Nest.seeLux(st, id, luxKey) : kind ? Nest.seeExtra(st, id, kind) : Nest.seeCards(st, id));
            if (ahead) ahead.cancel();
            dropUrls();
            if (opts.intro) { const seen = see(state); if (seen.ok) save(seen.state); }
            let fx = null;
            const flipped = () => {
                sound(Nest.Cards.tierIndex(roll.t) >= 5 ? 'karta-vzacna' : 'karta-otoc');
                if (demo) return;
                if (grown) ctl.vychova.seen(id);
                // Zápis stavu (i odeslání k účtu) až ve volné chvilce, ať otočení neseká
                const keep = () => { const seen = see(load()); if (seen.ok) save(seen.state); };
                if (typeof requestIdleCallback === 'function') requestIdleCallback(keep, { timeout: 700 }); else setTimeout(keep, 300);
            };
            const title = opts.title || (kind === 'e' ? 'Karta vejce' : kind ? 'Karta fáze' : 'Nová karta');
            const kindText = kind ? extraTitle(ev) : '';
            const overlay = dialog(lux ? 'Luxusní karta' : title, CardsUi.revealHtml({ name: data.name, roll, styles: Card.CARD_STYLES, chance, logo: 'icons/logo.webp', intro: opts.intro || '', kindText, note, grown }), (event) => {
                const flip = event.target.closest('[data-reveal-flip]');
                if (flip) { if (fx) fx.tap(); return; }
                const b = event.target.closest('[data-reveal-do]');
                if (!b) return;
                if (fx) fx.stop();
                if (demo) { openDev('Ukázka odhalení'); return; }
                const seen = see(load());
                if (seen.ok) save(seen.state);
                if (b.dataset.revealDo === 'card' && kind) { showCard(id, kind); return; }
                if (b.dataset.revealDo === 'album' && kind) { openAlbum('tvorove'); return; }
                if (b.dataset.revealDo === 'wear') {
                    const result = Nest.wearCard(load(), id, roll.s, now());
                    if (result.ok) { save(result.state); deps.showToast(`${data.name} teď nosí styl ${Card.CARD_STYLES[roll.s].name}.`); }
                }
                if (b.dataset.revealDo === 'album') { openCardAlbum(); return; }
                if (b.dataset.revealDo === 'card') { showCard(id); return; }
                // Dospělo víc tvorů, nebo se stalo i něco jiného: nejdřív další okno události (nest-udalosti-ui.js)
                if (!(ctl.nextEvent && ctl.nextEvent()) && !revealCards()) deps.closeDialog();
            });
            const box = overlay && overlay.querySelector('[data-card-box]');
            const face = { ...data, card: roll.s };
            // Hotový líc (nakreslený předem) se jen vloží; jinak rub počká, až se dokreslí
            const put = (job) => {
                if (!job.img) return previewInto(box, face, roll.s, `Sběratelská karta: ${data.name}`);
                if (!box || !box.isConnected) return null;
                const img = job.img.isConnected ? job.img.cloneNode() : job.img;
                const def = Card.CARD_STYLES[roll.s];
                Object.assign(img, { alt: `Sběratelská karta: ${data.name}`, className: 'h-full w-full object-contain', draggable: false });
                img.dataset.cardPreview = '';
                img.dataset.style = roll.s;
                box.innerHTML = def && def.live ? CardsUi.liveHtml(def.live) : '';
                box.prepend(img);
                return null;
            };
            const job = ahead ? ahead.front(face, roll.s, roll.t) : { done: true };
            const ready = Promise.resolve(job.done ? put(job) : job.promise.then(put)).catch(() => {});
            const stage = overlay && overlay.querySelector('[data-card-reveal]');
            // Další karta se nakreslí až po otočení téhle, ať kreslení nezdrží animaci
            if (stage && Reveal) fx = Reveal.run(stage, { tier: roll.t, calm: calm(), ready, onFlip: flipped, onDone: () => { setTimeout(() => { revealAhead(1).catch(() => {}); }, 400); } });
            // Po dokončení odhalení jde kartou otáčet (nest-tilt.js), během odhalení ne
            if (stage && Tilt) Tilt.reveal(stage, { calm: calm() });
            return true;
        };
        // Neodhalené karty: los za dospělost a za milník se odhalí otočením; první karty po vydání (už dospělí tvorové) jen krátkou
        // zprávou, ať hráče nezahltí řada oken
        const revealCards = (late = false) => {
            if (!Card) return false;
            let state = load();
            // Běží líhnutí nebo proměna: karty se jen stáhnou, kreslení by animaci seklo
            if (ctl.busy) { if (ahead) for (const f of facesOf(state, 2)) ahead.files(f.data, f.style, f.tier); return false; }
            const quiet = quietCards(state);
            if (quiet.length) {
                for (const id of quiet) { const r = Nest.seeCards(state, id); if (r.ok) state = r.state; }
                save(state);
                deps.showToast(quiet.length === 1 ? 'Tvůj dospělý tvor dostal sběratelskou kartu. Najdeš ji v Albu sbírky.' : 'Tví dospělí tvorové dostali sběratelské karty. Najdeš je v Albu sbírky.');
            }
            // Pořadí: karta za dospělost a milník, karta vejce a fáze (oddíl 30), luxusní karta z balíčku či za milník alba (oddíl 24).
            // Okno se otevře až s nakreslenou kartou (oddíl 118); do té doby hráč vidí Hnízdo, ne načítání
            const next = nextCards(state)[0];
            if (next) {
                const f = ahead && !late ? faceOf(state, next) : null;
                const job = f ? ahead.front(f.data, f.style, f.tier) : null;
                if (job && !job.done) {
                    ahead.soon(job, () => !ctl.busy && !document.getElementById('dialog-overlay') && Boolean(root() && root().matches('[data-nest-screen], :has([data-nest-screen])')), () => revealCards(true));
                    return false;
                }
                return openReveal(next.id, next.opts);
            }
            // Nový milník alba se oslaví jednou
            const la = Nest.luxAlbum(state);
            return la.ready && !la.told ? openLuxGift() : false;
        };
        // ----- Luxusní karta za 50 objevených stylů (oddíl 24): oslava (jednou), pak výběr dospělého tvora; karta se mu nasadí
        // a odhalí stejně jako Luxusní z losu. Zavřené okno nic nevybere: karta počká v Albu stylů. -----
        const openLuxGift = () => {
            const told = Nest.tellLux(load());
            if (told.ok) save(told.state);
            const overlay = dialog('Luxusní karta', CardsUi.luxGiftHtml({ need: Nest.Cards.LUX_ALBUM, logo: 'icons/logo.webp' }), (event) => {
                if (event.target.closest('[data-lux-choose]')) { openLuxPick(); return; }
                if (event.target.closest('[data-lux-later]')) deps.closeDialog();
            });
            sound('karta-vzacna');
            return Boolean(overlay);
        };
        const openLuxPick = (page = 0, pick = '') => {
            const state = load();
            const la = Nest.luxAlbum(state);
            if (!la.ready) return false;
            const list = Nest.luxTargets(state).map(id => ({ id, name: state.c[id].name || Nest.SPECIES[state.c[id].sp].short, art: thumb(state.c[id], 'h-12 w-12 shrink-0', 'stastne') }));
            const at = pick && !page ? Math.max(0, Math.floor(list.findIndex(x => x.id === pick) / CardsUi.LUX_PER)) : page;
            return Boolean(dialog('Luxusní karta', CardsUi.luxPickHtml({ list, page: at, pick }), (event) => {
                const to = event.target.closest('[data-lux-page-to]');
                if (to && !to.disabled) { openLuxPick(Number(to.dataset.luxPageTo) || 0, pick); return; }
                const who = event.target.closest('[data-lux-who]');
                if (who) { openLuxPick(at, who.dataset.luxWho); return; }
                if (event.target.closest('[data-lux-later]')) { deps.closeDialog(); return; }
                const give = event.target.closest('[data-lux-give]');
                if (!give || give.disabled || !pick) return;
                const result = Nest.useLux(load(), pick, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                if (isHome(ctl.view) && root() && !ctl.busy) render();
                if (!openReveal(pick, { lux: la.key })) deps.closeDialog();
            }));
        };
        // Vzpomínky (Soví les): vypuštění, odlet, předání a vychladlá vejce. Dlaždice vlastního vypuštěného či odletěného tvora (a vejce
        // s kartou) otevře jeho kartu jen ke čtení (Album.memoryCard, přání hráče 11. 12. 2026: v Albu sbírky karty vzpomínek nejsou);
        // předaný tvor odnesl karty s sebou, jeho dlaždice se neotvírá
        const MEMORY_END = { flown: 'Odletěla do lesa', cooled: 'Vejce zchladlo', given: 'V dobrých rukou', wild: 'V divočině', gift: 'Darováno', trade: 'Vyměněno', sold: 'Prodáno', burza: 'Na burze' };
        const memoryWhen = (c) => `${c.end === 'flown' ? fem(c, 'Odletěla do lesa', 'Odletěl do lesa') : c.end === 'gift' && c.kd ? `Darováno: ${c.kd}` : c.end === 'trade' && c.kd ? `Výměna: ${c.kd}` : c.end === 'sold' && c.kd ? `Prodáno: ${c.kd}` : MEMORY_END[c.end] || ''}${c.endDay ? ` · ${shortDate(c.endDay)}` : ''}`;
        const memoryHint = (state, ids) => {
            const can = ids.some(id => Album.memoryCard(state.c[id]));
            const gone = ids.some(id => state.c[id].hatched && ['given', 'gift', 'trade', 'sold', 'burza'].includes(state.c[id].end));
            const text = [can ? 'Klepni na vzpomínku s kartou a karta se ukáže.' : '', gone ? 'Předaní tvorové si karty odnesli s sebou.' : ''].filter(Boolean).join(' ');
            return text ? `<p data-memories-hint class="hn-ink-2 mt-2 text-[11.5px] font-semibold leading-snug">${text}</p>` : '';
        };
        const openMemories = () => {
            const state = load();
            const ids = Nest.memories(state);
            const TILE = 'hn-panel flex min-w-0 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-center';
            dialog('Vzpomínky', ids.length ? `<div data-memories class="grid grid-cols-3 gap-2">${ids.slice(0, 60).map(id => {
                const c = state.c[id];
                const name = c.hatched ? c.name : 'Vejce';
                const kind = Album.memoryCard(c);
                const inner = `${thumb(c, 'h-12 w-12 grayscale opacity-80')}<span class="hn-ink block w-full wrap-anywhere text-[11px] font-black leading-tight">${esc(name)}</span><span class="hn-ink-2 block w-full text-[10px] font-semibold leading-tight">${esc(memoryWhen(c))}</span>`;
                return kind
                    ? `<button type="button" data-memory-open="${esc(id)}" data-memory-kind="${kind}" aria-label="${esc(`${name}: ${memoryWhen(c)} – ukázat ${kind === 'e' ? 'kartu vejce' : 'kartu'}`)}" class="${TILE} hn-memory-tile relative"><i data-lucide="layers" class="hn-accent absolute right-1 top-1 h-3.5 w-3.5" aria-hidden="true"></i>${inner}</button>`
                    : `<div data-memory="${esc(id)}" class="${TILE}">${inner}</div>`;
            }).join('')}</div>${memoryHint(state, ids.slice(0, 60))}` : '<p class="text-[13px] font-semibold text-slate-600 dark:text-slate-300">Zatím tu nic není.</p>', (event) => {
                const tile = event.target.closest('[data-memory-open]');
                if (!tile) return;
                const id = tile.dataset.memoryOpen;
                if (tile.dataset.memoryKind === 'e') openExtraCard(id, 'e'); else openCard(id);
            });
            step('vzpominky', openMemories);
        };


        // ----- Balíček karet (oddíl 32, nest-pack.js): roztržení obalu, 5 karet rubem nahoru vedle sebe, odhalení klepnutím (nest-reveal.js),
        // volba jednoho tvora (Nest.openPack: vejce do volného hnízda, jinak do skladu). Zavřené okno nic nevybere: balíček počká. -----
        const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
        const packSub = (pv) => {
            const id = pv.key.split('|')[1] || '';
            // Balíček od Mudrlanta (z Burzy či z dárku): stačí původ, název podle barvy je v nadpisu okna
            if (pv.origin) return '';
            if (pv.kind === 'mistr') return deps.topicName ? deps.topicName(id) || '' : '';
            // Liga: měsíc sezóny (RRRR-MM, u nižších balíčků RRRR-MM-platina či RRRR-MM-diamant)
            if (pv.kind === 'liga' && /^\d{4}-(0[1-9]|1[0-2])(-platina|-diamant)?$/.test(id)) return `${MONTHS[Number(id.slice(5, 7)) - 1]} ${id.slice(0, 4)}`;
            return '';
        };
        let packFx = [];
        let packUrls = [];
        let packRun = 0;
        const stopPack = () => { packFx.forEach(fx => { if (fx) fx.stop(); }); packFx = []; };
        const dropPackUrls = () => { for (const url of packUrls) { try { URL.revokeObjectURL(url); } catch (e) { /* nic */ } } packUrls = []; };
        const openPack = (key = '') => {
            if (!Pack) return false;
            const pending = Nest.pendingPacks(load());
            const packKey = key && pending.includes(key) ? key : pending[0];
            if (!packKey) return false;
            stopPack();
            dropPackUrls();
            const run = ++packRun;
            const pv = Nest.packView(load(), packKey);
            const arts = pv.cards.map(card => Nest.owlArt(card.sp, 5));
            // Líc = hotová karta ze Sbírky karet (oddíl 32): stejná data jako po otevření (Pack.previewCards, nest.js sbCardData), kreslí
            // ji nest-card.js v jejím stylu. Kreslí se předem (od otevření okna, během roztržení), jedna po druhé s pauzou a ne během tahu
            // prstem; do nakreslení zástupce (tvor na barevném přechodu). Otočení počká na nakreslený líc (nest-reveal.js ready).
            const looks = Pack.previewCards(load(), packKey, today());
            pv.cards.forEach((card, k) => { const d = looks[k]; card.style = d ? d.card : ''; card.serial = d ? d.serial : ''; });
            const urls = [];
            const readyFns = [];
            const readies = pv.cards.map((card, k) => new Promise(resolve => { readyFns[k] = resolve; }));
            const flipped = new Set();
            let phase = 'closed';
            let active = 0;
            let confirm = false;
            let row = null;
            let overlay = null;
            const box = () => overlay && overlay.querySelector('[data-pack], [data-pack-cards], [data-pack-done]');
            const swap = (html) => {
                const old = box();
                if (!old) return null;
                old.insertAdjacentHTML('afterend', html);
                old.remove();
                const fresh = box();
                if (fresh && deps.renderIcons) deps.renderIcons(fresh);
                return fresh;
            };
            const paintChoose = () => {
                const host = overlay && overlay.querySelector('[data-pack-choose]');
                if (!host) return;
                const st = { card: pv.cards[active], flipped: flipped.has(active), all: flipped.size >= pv.cards.length, confirm, egg: pv.egg !== false };
                host.innerHTML = Pack.chooseHtml(st);
                if (deps.renderIcons) deps.renderIcons(host);
                const say = overlay.querySelector('[data-pack-say]');
                if (say) say.textContent = Pack.sayText(st);
                // Štítky pod kartami: vzácnost stylu karty (po otočení) a vzácnost tvora
                const tags = overlay.querySelector('[data-pack-tags]');
                if (tags) tags.innerHTML = Pack.tagsHtml(st.card, st.flipped);
            };
            // Nakreslená karta k-tá na líc (přes zástupce)
            const putFace = (k) => {
                const face = overlay && overlay.querySelector(`[data-pack-slot="${k}"] .hn-pack-face`);
                if (!face || !urls[k] || face.querySelector('[data-pack-face-card]')) return;
                face.insertAdjacentHTML('beforeend', Pack.faceCardHtml(urls[k], pv.cards[k]));
                face.dataset.ready = '';
            };
            // Kreslení karet předem: aktivní (první) karta první, pak další; pauza mezi kartami, během tahu prstem se čeká
            const pausePack = (ms = 0) => new Promise(resolve => (!ms && window.requestIdleCallback ? window.requestIdleCallback(() => resolve(), { timeout: 160 }) : setTimeout(resolve, ms || 16)));
            const live = () => run === packRun && overlay && overlay.isConnected && phase !== 'done';
            const shrinkCard = (big) => new Promise(resolve => {
                const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
                const w = Math.min(big.width, Math.round(Math.min(window.innerWidth || 400, 448) * 0.8 * dpr));
                const small = document.createElement('canvas');
                small.width = w;
                small.height = Math.round(w * big.height / big.width);
                const g = small.getContext('2d');
                g.imageSmoothingQuality = 'high';
                g.drawImage(big, 0, 0, small.width, small.height);
                small.toBlob(blob => resolve(blob || null), 'image/webp', 0.9);
            });
            const prepFaces = async () => {
                for (let k = 0; k < pv.cards.length; k++) {
                    await pausePack();
                    while (live() && overlay.querySelector('[data-pack][data-pack-drag]')) await pausePack(120);
                    if (!live() || !Card || !looks[k]) { readyFns[k](); continue; }
                    try {
                        const blob = await shrinkCard(await Card.render(looks[k], { style: looks[k].card }));
                        if (blob && run === packRun) {
                            const url = URL.createObjectURL(blob);
                            packUrls.push(url);
                            const im = new Image();
                            im.src = url;
                            await im.decode().catch(() => {});
                            urls[k] = url;
                            putFace(k);
                        }
                    } catch (error) { /* zůstane zástupce */ }
                    readyFns[k]();
                }
            };
            // Klepnutí na otočenou kartu ji zvětší (jako v albu: nest-binder.js zoomHtml, otáčení prstem nest-tilt.js, živé vrstvy
            // nejvzácnějších stylů previewInto); Zpět ke kartám, Escape nebo klepnutí vedle ji vrátí
            let zoom = null;
            const zoomKey = (event) => { if (zoom && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeZoom(); } };
            const closeZoom = () => {
                if (!zoom) return;
                const el = zoom;
                zoom = null;
                document.removeEventListener('keydown', zoomKey, true);
                el.classList.add('hn-zoom-out');
                setTimeout(() => el.remove(), calm() ? 10 : 260);
            };
            const zoomCard = (k) => {
                const d = looks[k];
                if (!d || !Binder || !Card || zoom || !overlay) return;
                const label = `Sběratelská karta: ${d.species}, ${Nest.Cards.tierName(Nest.Cards.tierOf(d.card))}`;
                const holder = document.createElement('div');
                holder.innerHTML = Binder.zoomHtml({ key: `balicek|${k}`, label, tier: Nest.Cards.tierOf(d.card) }, '', { text: 'Zpět ke kartám', icon: 'chevron-left' });
                zoom = holder.firstElementChild;
                zoom.dataset.packZoom = String(k);
                if (calm()) zoom.classList.add('hn-zoom-calm');
                overlay.appendChild(zoom);
                if (deps.renderIcons) deps.renderIcons(zoom);
                zoom.addEventListener('click', (event) => { event.stopPropagation(); if (event.target.closest('[data-zoom-close]')) closeZoom(); });
                if (Tilt) Tilt.zoom(zoom.querySelector('[data-zoom-card]'), { calm: calm() });
                const box = zoom.querySelector('[data-zoom-box]');
                if (urls[k]) box.innerHTML = `<img src="${esc(urls[k])}" alt="" class="hn-zoom-low" draggable="false">`;
                Promise.resolve(previewInto(box, d, d.card, `Sběratelská karta: ${d.species}`)).catch(() => {});
                document.addEventListener('keydown', zoomKey, true);
                const focus = zoom.querySelector('[data-zoom-close].btn-3d-light');
                if (focus) focus.focus({ preventScroll: true });
            };
            // Výška řady karet tak, aby se okno vešlo bez posouvání a karta byla co největší (další karta vpravo vykukuje)
            const fitRow = () => {
                if (!row || !row.isConnected || !overlay) return;
                const panel = overlay.firstElementChild;
                let h = Math.max(200, Math.min(Math.round(row.clientWidth * 0.78 * 1.4) + 8, Math.round(window.innerHeight * 0.66), 540));
                row.style.setProperty('--hn-pack-h', `${h}px`);
                const over = panel ? panel.scrollHeight - panel.clientHeight : 0;
                if (over > 0) { h = Math.max(170, h - over); row.style.setProperty('--hn-pack-h', `${h}px`); }
                const slot = row.querySelector(`[data-pack-slot="${active}"]`);
                if (slot) row.scrollLeft = slot.offsetLeft - (row.clientWidth - slot.offsetWidth) / 2;
            };
            let fitWait = 0;
            const onResize = () => {
                if (!row || !row.isConnected) { window.removeEventListener('resize', onResize); return; }
                clearTimeout(fitWait);
                fitWait = setTimeout(fitRow, 150);
            };
            const setActive = (i) => {
                const next = Math.max(0, Math.min(pv.cards.length - 1, i));
                if (next !== active) confirm = false;
                active = next;
                overlay.querySelectorAll('[data-pack-slot]').forEach(slot => { if (Number(slot.dataset.packSlot) === active) slot.dataset.active = ''; else delete slot.dataset.active; });
                overlay.querySelectorAll('[data-pack-dot]').forEach(dot => { const k = Number(dot.dataset.packDot); dot.classList.toggle('hn-pack-dot-on', k === active); dot.classList.toggle('hn-pack-dot-seen', flipped.has(k)); });
                paintChoose();
            };
            // Posun řady tak, aby karta i byla uprostřed (posouvá se jen řada, ne okno)
            const goTo = (i) => {
                const k = Math.max(0, Math.min(pv.cards.length - 1, i));
                const slot = row && row.querySelector(`[data-pack-slot="${k}"]`);
                if (!slot) return;
                const r = row.getBoundingClientRect();
                const b = slot.getBoundingClientRect();
                row.scrollTo({ left: row.scrollLeft + (b.left - r.left) - (row.clientWidth - b.width) / 2, behavior: calm() ? 'auto' : 'smooth' });
                setActive(k);
            };
            const showCards = () => {
                if (!overlay || !overlay.isConnected || phase !== 'tear') return;
                phase = 'cards';
                const host = swap(Pack.cardsHtml(pv, arts, undefined, urls));
                if (!host) return;
                row = host.querySelector('[data-pack-row]');
                fitRow();
                window.addEventListener('resize', onResize);
                // Aktivní karta podle posunu řady (přejetí prstem s přichycením)
                let frame = 0;
                row.addEventListener('scroll', () => {
                    cancelAnimationFrame(frame);
                    frame = requestAnimationFrame(() => {
                        const r = row.getBoundingClientRect();
                        const mid = r.left + r.width / 2;
                        let best = active;
                        let dist = Infinity;
                        row.querySelectorAll('[data-pack-slot]').forEach(slot => { const b = slot.getBoundingClientRect(); const d = Math.abs(b.left + b.width / 2 - mid); if (d < dist) { dist = d; best = Number(slot.dataset.packSlot); } });
                        if (best !== active) setActive(best);
                    });
                }, { passive: true });
                row.addEventListener('keydown', (event) => { if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); goTo(active + (event.key === 'ArrowRight' ? 1 : -1)); } });
                packFx = pv.cards.map((card, i) => {
                    const slot = row.querySelector(`[data-pack-slot="${i}"]`);
                    return Reveal && slot ? Reveal.run(slot, { tier: Pack.backTier(card.tier), calm: calm(), ready: readies[i], onFlip: () => {
                        flipped.add(i);
                        sound(card.tier === 'super' || card.lux ? 'karta-vzacna' : 'karta-otoc');
                        const dot = overlay.querySelector(`[data-pack-dot="${i}"]`);
                        if (dot) dot.classList.add('hn-pack-dot-seen');
                        // Balíček bez vejce: tlačítko Uložit karty se odemkne po otočení poslední karty, ať je hráč na kterékoli
                        if (i === active || pv.egg === false) paintChoose();
                    } }) : null;
                });
                setActive(0);
            };
            const tear = () => {
                if (phase !== 'closed') return;
                phase = 'tear';
                const host = overlay.querySelector('[data-pack]');
                if (host) host.dataset.packPhase = 'tear';
                sound('balicek-otevri');
                setTimeout(showCards, calm() ? 450 : 1450);
            };
            // Roztržení tahem prstem (i myší) přes horní pás obalu (do Pack.TEAR_ZONE výšky), zleva doprava i zprava doleva: trhlina
            // sleduje prst (--hn-crack), pruh se odchlipuje podle ujeté dráhy (--hn-rip), za prstem odletují cáry fólie a telefon
            // krátce zabzučí. Po Pack.TEAR_DONE šířky se pruh utrhne (tear). Puštění dřív vrátí pruh a ukáže nápovědu; tah jinde
            // balíček neotevře. Proměnné jen přes style.setProperty (přísná CSP), cáry jen transform a opacity (src/input.css).
            let swallow = false;
            const bindTear = () => {
                const btn = overlay && overlay.querySelector('[data-pack-tear]');
                const host = overlay && overlay.querySelector('[data-pack]');
                if (!btn || !host) return;
                const bits = host.querySelector('[data-pack-bits]');
                let drag = null;
                const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (error) { /* bez vibrací */ } };
                const setVars = (rip, crack) => { host.style.setProperty('--hn-rip', rip.toFixed(3)); host.style.setProperty('--hn-crack', crack.toFixed(3)); };
                const rnd = (a, b) => a + Math.random() * (b - a);
                const bit = (x, y, dir) => {
                    if (!bits || calm() || bits.childElementCount > 18) return;
                    const el = document.createElement('i');
                    el.style.setProperty('left', `${x.toFixed(1)}px`);
                    el.style.setProperty('top', `${y.toFixed(1)}px`);
                    el.style.setProperty('--hn-dx', `${(rnd(0.3, 2.4) * -dir).toFixed(2)}rem`);
                    el.style.setProperty('--hn-dy', `${rnd(-3.4, -0.8).toFixed(2)}rem`);
                    el.style.setProperty('--hn-r', `${Math.round(rnd(-340, 340))}deg`);
                    el.addEventListener('animationend', () => el.remove(), { once: true });
                    bits.appendChild(el);
                    setTimeout(() => el.remove(), 1200);
                };
                const hintAgain = () => {
                    delete host.dataset.packHint;
                    void host.offsetWidth;
                    host.dataset.packHint = 'again';
                };
                const release = (event, cancel) => {
                    if (!drag || event.pointerId !== drag.id) return;
                    const d = drag;
                    drag = null;
                    delete host.dataset.packDrag;
                    if (phase !== 'closed') return;
                    const moved = Math.hypot(event.clientX - d.x0, event.clientY - d.y0) > 10;
                    if (d.dir || moved || cancel) {
                        // Puštěno před dotržením (nebo tah mimo vršek): pruh se vrátí, nápověda; následné klepnutí nic neotevře
                        swallow = true;
                        setTimeout(() => { swallow = false; }, 400);
                        setVars(0, 0);
                        hintAgain();
                    }
                };
                btn.addEventListener('pointerdown', (event) => {
                    if (phase !== 'closed' || drag || (event.pointerType === 'mouse' && event.button !== 0)) return;
                    const rect = btn.getBoundingClientRect();
                    const zone = (event.clientY - rect.top) / rect.height <= Pack.TEAR_ZONE;
                    drag = { id: event.pointerId, x0: event.clientX, y0: event.clientY, rect, zone, dir: 0, rip: 0, last: 0, buzzed: 0 };
                    try { btn.setPointerCapture(event.pointerId); } catch (error) { /* bez zachycení */ }
                });
                btn.addEventListener('pointermove', (event) => {
                    if (!drag || event.pointerId !== drag.id || !drag.zone || phase !== 'closed') return;
                    const { rect } = drag;
                    const dx = event.clientX - drag.x0;
                    if (!drag.dir) {
                        if (Math.abs(dx) < 8) return;
                        drag.dir = dx > 0 ? 1 : -1;
                        host.dataset.packRip = drag.dir > 0 ? 'r' : 'l';
                        host.dataset.packDrag = '';
                        delete host.dataset.packHint;
                        buzz(8);
                    }
                    const rip = Math.max(0, Math.min(1, drag.dir * dx / rect.width));
                    const at = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
                    drag.rip = Math.max(drag.rip, rip);
                    setVars(rip, drag.dir > 0 ? at : 1 - at);
                    // Cáry za prstem: s každými 4 % ujeté dráhy jeden nebo dva útržky, bzučení po 15 %
                    if (rip - drag.last >= 0.04) {
                        drag.last = rip;
                        const x = at * rect.width;
                        const y = Pack.TEAR_LINE * rect.height;
                        bit(x, y, drag.dir);
                        if (Math.random() < 0.5) bit(x, y, drag.dir);
                        if (rip - drag.buzzed >= 0.15) { drag.buzzed = rip; buzz(6); }
                    }
                    if (rip >= Pack.TEAR_DONE) {
                        const x = at * rect.width;
                        const y = Pack.TEAR_LINE * rect.height;
                        drag = null;
                        delete host.dataset.packDrag;
                        swallow = true;
                        setTimeout(() => { swallow = false; }, 400);
                        for (let k = 0; k < 6; k++) bit(x, y, k % 2 ? 1 : -1);
                        buzz(30);
                        tear();
                    }
                });
                btn.addEventListener('pointerup', (event) => release(event, false));
                btn.addEventListener('pointercancel', (event) => release(event, true));
            };
            const pick = (i) => {
                const result = Nest.openPack(load(), pv.key, i, today(), now());
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                stopPack();
                closeZoom();
                phase = 'done';
                // Balíček bez vejce (Pískový za Čistý den): jen karty do Sbírky karet
                if (result.egg === false) {
                    swap(Pack.doneHtml({ card: pv.cards[i], noEgg: true, look: pv.look || pv.kind, more: Nest.pendingPacks(result.state).length, cards: result.cards || 0 }));
                    tint(overlay);
                    sound('karta-otoc');
                    if (isHome(ctl.view) && root() && !ctl.busy) render();
                    return;
                }
                const c = result.state.c[result.id];
                const where = Nest.SITES.includes(result.place) ? Nest.SITE_INFO[result.place].where : '';
                // Vejce speciálního tvora leží v Tajemném hnízdě (oddíl 72)
                const at = Nest.isTajne(result.place) ? Nest.SITE_INFO[result.place].where : '';
                swap(Pack.doneHtml({ card: pv.cards[i], place: result.place, where, at, egg: eggImg(Nest.eggLook(c), 'h-24 w-24 shrink-0 drop-shadow-lg'), more: Nest.pendingPacks(result.state).length, lux: result.lux, cards: result.cards || 0 }));
                tint(overlay);
                sound('karta-otoc');
                // Scéna pod oknem hned ukáže nové vejce a cedulku s počtem zbylých balíčků (okno jde zavřít i křížkem)
                if (isHome(ctl.view) && root() && !ctl.busy) render();
            };
            overlay = dialog(pv.title, Pack.packHtml(pv, packSub(pv)), (event) => {
                // Klepnutí, Enter a mezerník balíček otevřou; klepnutí po tahu (dotrženém i puštěném dřív) se nepočítá
                if (event.target.closest('[data-pack-tear]')) { if (swallow) { swallow = false; return; } tear(); return; }
                const flip = event.target.closest('[data-reveal-flip]');
                if (flip) {
                    const slot = flip.closest('[data-pack-slot]');
                    const i = slot ? Number(slot.dataset.packSlot) : -1;
                    if (i < 0) return;
                    if (i !== active) { goTo(i); return; }
                    // Otočená karta se klepnutím zvětší; bez nest-reveal.js se karta jen otočí (záloha)
                    if (packFx[i]) { if (!packFx[i].tap() && flipped.has(i)) zoomCard(i); } else if (!flipped.has(i)) { flip.dataset.flipped = '1'; flipped.add(i); paintChoose(); } else zoomCard(i);
                    return;
                }
                const step = event.target.closest('[data-pack-step]');
                if (step) { goTo(active + Number(step.dataset.packStep)); return; }
                if (event.target.closest('[data-pack-cancel]')) { confirm = false; paintChoose(); return; }
                const pickBtn = event.target.closest('[data-pack-pick]');
                if (pickBtn && !pickBtn.disabled) {
                    if (pv.egg === false) { if (flipped.size >= pv.cards.length) pick(0); return; }
                    if (!flipped.has(active)) return;
                    if (!pickBtn.dataset.sure && flipped.size < pv.cards.length) { confirm = true; paintChoose(); return; }
                    pick(active);
                    return;
                }
                if (event.target.closest('[data-pack-next]')) { openPack(); return; }
                // Oddíl 32: všech 5 karet je ve Sbírce karet v Albu
                if (event.target.closest('[data-pack-album]')) { openAlbum('sbirka'); return; }
                if (event.target.closest('[data-pack-close]')) deps.closeDialog();
            });
            if (overlay) overlay.dataset.packKey = packKey;
            bindTear();
            if (overlay) prepFaces();
            return Boolean(overlay);
        };
        const packCount = () => { try { return Nest.pendingPacks(load()).length; } catch (error) { return 0; } };
        const packNews = (state, key) => { const v = Nest.packView(state, key); return v ? { key, title: v.title, from: v.from, kind: v.kind, egg: v.egg !== false, icon: Pack ? Pack.packIcon(v.look || v.kind, 'h-20 w-[3.6rem] -my-4 shrink-0 drop-shadow-lg') : '' } : null; };
        // Balíček za ligovou sezónu (Platina, Diamant, Mistr) nebo za plné mistrovství tématu (app.js); vrací { key, title, from, kind, icon } nového, nebo null
        const grantPack = (ctx = {}) => {
            try {
                const state = load();
                if (!Nest.started(state)) return null;
                const result = Nest.packReward(state, { today: today(), seed: deps.seed ? deps.seed() : '', now: now(), ...ctx });
                if (!result.pack) return null;
                save(result.state);
                if (isHome(ctl.view) && root() && !ctl.busy) render();
                return packNews(result.state, result.pack);
            } catch (error) { return null; }
        };
        return { cardsAhead, revealAhead, revealFiles, duelReady, grantPack, openAlbum, openHelpers, openMemories, openPack, openPolish, openProfile, openReadProfile, openReveal, openStyles, packCount, packNews, revealCards, shotTabs, get prof() { return prof; }, set prof(value) { prof = value; } };
    };
    return { create };
});

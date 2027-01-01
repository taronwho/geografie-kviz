// Hnízdo: profil tvora (docs/SOVICKA.md oddíl 31). Jedno okno pro tvora i vejce: hlavička s obrázkem na výřezu scény, jméno (tužka
// v hlavičce okna), druh, fáze a věk, barva, štítek Parťák či Strážce; tři záložky O tvorovi (u vejce O vejci), Schopnosti a Karty
// (řada Vejce → fáze → Dospělý, náhled vybrané karty a nástroje karty) a dole přilepené akce podle toho, kde tvor je (les, hnízdo,
// sklad), méně časté pod Další. Jen skládání HTML bez stavu a bez DOMu, události, kreslení karet a otáčení prstem má nest-ui.js
// (openProfile). Bez inline stylů (CSP style-src 'self'); vlastní třídy hn-pf-* jsou v src/input.css, na nízkém displeji (short:,
// do 770 px výšky, nebo .fit-short okna) se hlavička zmenší, ať se Schopnosti vejdou celé bez posouvání.
// Texty pro úplného nováčka: krátce, jasně, genderově neutrálně vůči hráči, v rodu tvora; nic se nezkracuje třemi tečkami.
// opts.readOnly (profil nabídky z Burzy, nest-sbirka-ui.js openReadProfile): jen co nabídka nese. Bez akcí, Další, péče a toho, kde
// tvor je a od kdy ho hráč má; vejce neprozradí druh; rodné jméno ano, zvykání na nové jméno ne (oddíl 41); dole jen Zpět
// (opts.back, data-x-back).
(function (root, factory) {
    const api = factory(root);
    // create({ BTN, BTN_SOFT }): totéž API s tlačítky Hnízda; jediná kopie jejich tříd je v nest-ui.js (bez create tlačítka bez tříd)
    api.create = (ctx) => factory(root, ctx);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestProfile = api;
})(typeof self !== 'undefined' ? self : this, (root, ctx) => {
    'use strict';
    const node = typeof module === 'object' && module.exports;
    const Nest = node ? require('./nest.js') : root.MudrlantNest;
    const Album = node ? require('./nest-album.js') : root.MudrlantNestAlbum;
    const Skills = node ? require('./nest-skills.js') : root.MudrlantNestSkills;
    // Hvězdičky talentu s rozpracovanou další, věta talentu a řádek Dnešní péče (nest-talent-ui.js)
    const TalentUi = node ? require('./nest-talent-ui.js') : root.MudrlantNestTalentUi;
    const CardsUi = node ? require('./nest-cards-ui.js') : root.MudrlantNestCardsUi;
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const img = (src, cls, alt = '') => `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" draggable="false">`;
    const ART = Nest.ART;
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const daysText = (n) => plural(n, 'den', 'dny', 'dní');
    const fullDate = (day) => { const [y, m, d] = String(day).split('-').map(Number); return `${d}. ${m}. ${y}`; };
    const fem = (c, f, m) => (Nest.isMasc(c) ? m : f);
    // Hlavní a měkké tlačítko Hnízda dodá nest-ui.js přes create(ctx)
    const { BTN = '', BTN_SOFT = '' } = ctx || {};
    // Malované ikony profilu a okna Víc (icons/hnizdo/ikona-<id>.webp, scripts/hnizdo-art.py PROFILE_ICONS, docs/OBRAZKY.md oddíl 62).
    // icon() je jediné místo, kde se vybírá: ikona z PAINTED se kreslí obrázkem, jinak náhradní ikona (lucide nebo barevný kotouček
    // vlastnosti). Nová malovaná ikona = přidat její id do ICON_IDS (a obrázek do icons/hnizdo), vyřadit = vynechat ji z PAINTED.
    const ICON_IDS = ['moudrost', 'odvaha', 'hravost', 'pouto', 'talent', 'sklad', 'album', 'vyzdoba', 'partak-strazce', 'za-partaka', 'za-strazce', 'prestehovat', 'do-lesa', 'do-hnizda'];
    const PAINTED = new Set(ICON_IDS);
    const iconArt = (id) => `${ART}/ikona-${id}.webp`;
    // fallback = HTML náhradní ikony; cls = velikost obrázku (stejná jako u náhradní ikony)
    const icon = (id, fallback, cls = 'h-5 w-5') => (PAINTED.has(id) ? img(iconArt(id), `${cls} shrink-0 object-contain`) : fallback);
    const lucide = (name, cls) => `<i data-lucide="${name}" class="${cls}"></i>`;
    const TRAIT_ICON = { m: 'moudrost', o: 'odvaha', h: 'hravost', p: 'pouto' };
    const traitIcon = (t, cls) => icon(TRAIT_ICON[t], Skills.traitIcon(t, cls), cls);
    const disc = (icon) => `<span class="hn-disc flex h-7 w-7 shrink-0 items-center justify-center rounded-full short:h-6 short:w-6" aria-hidden="true"><i data-lucide="${icon}" class="h-4 w-4 short:h-3.5 short:w-3.5"></i></span>`;

    // Záložky: o = O tvorovi (O vejci), s = Schopnosti (vejce je nemá), k = Karty
    // d = Duel (jen komu hra patří, nest-duel-ui.js; vejce ji nemá)
    const TABS = ['o', 's', 'k', 'd'];
    const tabOf = (c, tab, duel = false) => (!TABS.includes(tab) || (tab === 'd' && !duel) ? 'o' : tab === 's' && !c.hatched ? 'o' : tab);
    // Řada karet tvora: karta vejce, čtyři karty fází, karta za dospělost
    const KINDS = ['e', 'f1', 'f2', 'f3', 'f4', 'd'];
    // Názvy v řadě: vylíhnutý tvor podle druhu (dospělost podle pohlaví); vejce neprozradí, co se vylíhne (super vzácné vejce názvy tvorů, jinak sovy)
    const namesOf = (c) => (c.hatched ? Nest.phaseNamesOf(c) : Nest.isSuperEgg(c.eg) ? Nest.CREATURE_PHASES : Nest.PHASES);
    // Vzhled vejce slovy: realistické (oddíl 82) přírodní, nebo nabarvené se vzorem (tvar má podle druhu, o něm se nepíše), ostatní tvar a vzor
    const eggLook = (c) => (Nest.isSuperEgg(c.eg) ? Nest.EGG_SHAPES[c.eg.s].hint || Nest.EGG_SHAPES[c.eg.s].name
        : !c.re ? Nest.eggLookName(c.eg.s) : Nest.isNatural(c) ? 'Přírodní, jak vypadá doopravdy' : `Nabarvené, ${Nest.eggPatternName(c.eg.s)}`);
    // Kde tvor je (věta do hlavičky a do řádku Kde je)
    const placeText = (state, c) => {
        if (c.w === 'forest') return Nest.krajWord(c.sp, 'kde');
        if (c.w === 'sklad') return 've skladu vajec';
        if (c.w === 'wait') return 'u babičky sovy';
        if (c.w === 'krmitko') return 've Vánočním krmítku';
        const info = Nest.SITE_INFO[c.w];
        // Speciální domov (oddíl 72): v jezírku, v dračí sluji
        if (info && (info.domov || info.tajne)) return info.where;
        return Nest.builtNests(state).length > 1 && info ? `v hnízdě ${info.where}` : 'v hnízdě';
    };
    const home = (c) => Nest.inHome(c);
    const KIND_LABEL = { pohadka: 'pohádkový tvor', pravek: 'pravěký tvor' };

    // ----- Řada karet: stav každé karty (have = má, now = jde uložit teď, wait = teď, ale jen doma, missed = neuložená,
    // later = později, none = jen vzácná vejce) -----
    // ro = profil jen pro čtení (Burza): kartu fáze tam uložit nejde, místo now a wait je open (zatím neuložená)
    const series = (state, id, today, ro = false) => {
        if (ro) return series(state, id, today).map(x => (x.state === 'now' || x.state === 'wait' ? { kind: x.kind, name: x.name, state: 'open', why: 'Zatím neuložená' } : x));
        const c = state.c[id];
        const names = namesOf(c);
        const phase = c.hatched ? Nest.phaseOf(c) : 0;
        const pc = c.hatched ? Nest.phaseCardInfo(state, id) : null;
        const cv = c.hatched ? Nest.cardView(state, id, today) : null;
        return KINDS.map((kind, i) => {
            const name = names[i];
            if (kind === 'd') {
                if (cv && cv.has) return { kind, name, state: 'have', tier: Nest.Cards.tierOf(cv.card), style: cv.card };
                return { kind, name, state: 'later', why: 'V dospělosti' };
            }
            const ev = Nest.extraView(state, id, kind);
            if (ev) return { kind, name, state: 'have', tier: ev.tier, style: ev.style };
            if (kind === 'e') {
                return c.hatched ? { kind, name, state: 'missed', why: 'Bez karty' } : { kind, name, state: 'later', why: 'Po vložení do hnízda' };
            }
            if (!c.hatched) return { kind, name, state: 'later', why: 'Po vylíhnutí' };
            if (pc && pc.kind === kind) return pc.can ? { kind, name, state: 'now', why: today >= Nest.AUTO_PHASE_FROM ? 'Uloží se sama' : 'Uložit teď' } : { kind, name, state: 'wait', why: 'Jen doma', reason: pc.reason };
            if (i < phase) return { kind, name, state: 'missed', why: 'Neuložená' };
            return { kind, name, state: 'later', why: 'Později' };
        });
    };
    // Výchozí karta v záložce Karty: ta, kterou jde uložit, karta za dospělost, poslední uložená, jinak dnešní věk
    const defaultPick = (list, c) => {
        const now = list.find(x => x.state === 'now');
        if (now) return now.kind;
        const adult = list.find(x => x.kind === 'd' && x.state === 'have');
        if (adult) return 'd';
        const have = list.filter(x => x.state === 'have');
        if (have.length) return have[have.length - 1].kind;
        return c.hatched ? KINDS[Math.min(5, Nest.phaseOf(c))] : 'e';
    };
    const pickOf = (list, c, pick) => (list.some(x => x.kind === pick) ? pick : defaultPick(list, c));
    // Tečka na záložce Karty: kartu fáze jde právě uložit
    const canSave = (state, id, today) => series(state, id, today).some(x => x.state === 'now');

    // ----- Hlavička: obrázek na výřezu scény, druh, fáze a věk, barva, štítky Parťák a Strážce -----
    // opts.portrait = HTML tvora či vejce (nest-ui.js thumb), opts.scene = obrázek scény pod ním
    const colorHtml = (c) => {
        const info = Nest.colorInfo(c);
        if (!info || !info.col) return '';
        const word = Album.colorWord(c, info);
        return `<p data-nest-color="${esc(info.col)}" class="hn-ink-2 flex flex-wrap items-center gap-x-1.5 text-[12px] font-bold leading-tight">${Album.swatch(info.col)}<span><b class="${Album.isShinyTier(info.tier) ? 'hn-super-text' : 'hn-ink'}">${esc(Nest.COLORS[info.col].name)}</b>${word ? ` · ${esc(word)}` : ''}</span></p>`;
    };
    const roleChips = (state, id) => {
        const c = state.c[id];
        if (!c.hatched) return '';
        const roles = [];
        if (Nest.partnerId(state) === id) roles.push(['graduation-cap', 'Parťák v tréninku', 'pt']);
        if (Nest.guardianId(state) === id) roles.push(['shield-check', 'Strážce hnízda', 'gd']);
        if (!roles.length) return '';
        // V lese mají parťák a strážce svá tlačítka dole, na nízkém displeji se štítek schová (místo pro Schopnosti)
        return `<p data-profile-roles class="${c.w === 'forest' ? 'hn-pf-hide-short ' : ''}flex flex-wrap gap-1">${roles.map(([icon, text, key]) => `<span data-role="${key}" class="hn-chip inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-black"><i data-lucide="${icon}" class="hn-accent h-3.5 w-3.5"></i>${esc(text)}</span>`).join('')}</p>`;
    };
    const phaseLine = (state, v, ro = false) => {
        const c = v.c;
        if (ro) return c.hatched ? v.phaseName : '';
        if (!c.hatched) {
            if (c.w === 'sklad') return Nest.storeKeeps(c) ? 'Ve skladu vajec · nevychladne' : 'Ve skladu vajec';
            return v.hatchReady ? 'Už se líhne!' : `Líhnutí za ${daysText(v.info.left)}`;
        }
        if (v.phase >= 5) return `${v.phaseName} · ${placeText(state, c)}`;
        if (c.w === 'wait') return `${v.phaseName} · ${placeText(state, c)}`;
        return `${v.phaseName} · ${v.info.next} za ${daysText(v.info.left)}`;
    };
    // Oddíl 37: pohlaví vylíhnutého tvora (♂/♀) za názvem druhu. Cizí tvor bez sériového čísla (profil z Burzy, tvor od Mudrlanta)
    // pohlaví ještě nemá: určí se až u nového majitele, proto se neukáže (texty pak jako Nest.isMasc podle rodu druhu)
    const sexHtml = (state, id, ro = false) => {
        const sex = Nest.sexOf && !(ro && !state.c[id].no) ? Nest.sexOf(state, id) : '';
        return sex ? ` <span data-profile-sex="${sex}" class="hn-accent font-black" title="${Nest.sexWord(sex)}" aria-label="${Nest.sexWord(sex)}">${Nest.sexSign(sex)}</span>` : '';
    };
    const heroHtml = (state, id, today, opts = {}) => {
        const c = state.c[id];
        const v = Nest.creatureView(state, id, today);
        const title = c.hatched ? (v.species ? v.species.name : 'Sova') : Nest.eggTierName(c);
        return `<div data-profile-hero class="flex items-center gap-3 short:gap-2">
            <div class="hn-pf-portrait hn-panel relative shrink-0 overflow-hidden rounded-2xl" aria-hidden="true">
                ${opts.scene ? img(opts.scene, 'hn-pf-scene absolute inset-0 h-full w-full object-cover') : ''}
                ${c.hatched ? `<span class="absolute inset-x-0 bottom-0 block h-[92%] w-full">${opts.portrait || ''}</span>` : `<span class="absolute inset-0 flex items-center justify-center"><span class="relative block h-[72%] w-[72%]">${opts.portrait || ''}</span></span>`}
            </div>
            <div class="flex min-w-0 flex-1 flex-col gap-1 short:gap-0.5">
                <p class="hn-ink wrap-anywhere text-[15px] font-black leading-tight short:text-[14px]">${esc(title)}${sexHtml(state, id, Boolean(opts.readOnly))}${c.hatched && v.species && KIND_LABEL[v.species.kind] ? ` <span class="hn-ink-2 text-[12px] font-bold">· ${KIND_LABEL[v.species.kind]}</span>` : ''}</p>
                ${c.hatched ? '' : `<p class="hn-ink-2 text-[12px] font-bold leading-tight">${esc(eggLook(c))}</p>`}
                ${phaseLine(state, v, opts.readOnly) ? `<p data-profile-phase class="hn-ink-2 text-[12px] font-bold leading-tight">${esc(phaseLine(state, v, opts.readOnly))}</p>` : ''}
                ${c.hatched ? colorHtml(c) : ''}
                ${opts.readOnly ? '' : roleChips(state, id)}
            </div>
        </div>`;
    };

    // ----- Záložky (stejně velké; u vejce Schopnosti zamčené, na Kartách počet (tečka jen dokud se karta fáze ukládala ručně, od AUTO_PHASE_FROM se uloží sama), na Duelu tečka,
    // když tvor čeká na volbu výchovy: opts.raise) -----
    const tabsHtml = (state, id, today, on, opts = {}) => {
        const c = state.c[id];
        const list = series(state, id, today, opts.readOnly);
        const count = list.filter(x => x.state === 'have').length;
        const fresh = today < Nest.AUTO_PHASE_FROM && list.some(x => x.state === 'now');
        const tabs = [['o', c.hatched ? 'O tvorovi' : 'O vejci'], ['s', 'Schopnosti'], ['k', 'Karty'], ...(opts.duel ? [['d', 'Duel']] : [])];
        return `<div role="tablist" aria-label="Profil" class="hn-tabs grid shrink-0 ${opts.duel ? 'hn-pf-tabs-4' : 'grid-cols-3'} gap-1 rounded-2xl p-1">${tabs.map(([key, label]) => {
            const off = key === 's' && !c.hatched;
            return `<button type="button" role="tab" data-profile-tab="${key}" aria-selected="${on === key}" ${off ? 'aria-disabled="true" title="Schopnosti má až vylíhnutý tvor"' : ''} class="hn-pf-tab relative flex min-w-0 items-center justify-center gap-1 rounded-xl px-1 text-[13px] font-black leading-tight ${on === key ? 'hn-tab-on' : 'hn-tab'}${off ? ' opacity-50' : ''}">${off ? '<i data-lucide="lock" class="h-3.5 w-3.5 shrink-0"></i>' : ''}${label}${key === 'k' && count ? ` <span class="hn-count text-[10.5px] tabular-nums">${count}</span>` : ''}${key === 'k' && fresh ? '<span data-profile-dot class="hn-pf-dot absolute right-1.5 top-1.5" role="img" aria-label="Kartu jde uložit"></span>' : ''}${key === 'd' && opts.raise ? '<span data-duel-dot class="hn-pf-dot absolute -top-0.5 right-0.5" role="img" aria-label="Výchova čeká na volbu"></span>' : ''}</button>`;
        }).join('')}</div>`;
    };

    // ----- O tvorovi / O vejci -----
    const infoRow = (icon, label, body) => `<div class="flex items-start gap-2.5 border-b border-black/5 py-1.5 last:border-0 short:gap-2 short:py-1 dark:border-white/10">${disc(icon)}<div class="hn-pf-body min-w-0 flex-1"><p class="hn-pf-lab hn-ink-2 text-[11px] font-bold leading-tight">${esc(label)}</p>${body}</div></div>`;
    const val = (html, attrs = '') => `<p ${attrs} class="hn-ink text-[13px] font-black leading-snug">${html}</p>`;
    const note = (html, attrs = '') => `<p ${attrs} class="hn-ink-2 text-[11.5px] font-semibold leading-snug">${html}</p>`;
    const aboutEgg = (state, id, today, ro = false) => {
        const c = state.c[id];
        const v = Nest.creatureView(state, id, today);
        const tier = v.egg.tier;
        const hasCard = Boolean(c.ke && c.ke.e);
        const cardNote = hasCard ? 'Má kartu vejce. Najdeš ji na záložce Karty.' : 'Kartu vejce dostane, až ho vložíš do hnízda.';
        const left = c.w === 'sklad' ? Nest.storeLeft(state, c, today) : 0;
        const where = c.w === 'sklad'
            ? note(Nest.isSuperEgg(c.eg) ? 'Super vzácné vejce ve skladu nevychladne.' : c.rd ? 'Vejce od páru z lesa ve skladu nevychladne.' : Nest.storeKeeps(c) ? 'Tohle vejce ve skladu nevychladne.' : `Ve skladu vydrží ${Nest.STORE_DAYS} dní, pak vychladne a promění se v peříčka. Zbývá ${daysText(left)}.`)
            : '';
        const hatch = c.w === 'sklad' ? `${daysText(v.info.left)} po vložení do hnízda` : v.hatchReady ? 'Už se líhne!' : `Za ${daysText(v.info.left)}`;
        return `<div data-profile-panel="o" class="flex flex-col gap-1.5">
            <p data-profile-about class="hn-ink-2 px-0.5 text-[12px] font-semibold leading-snug">${Nest.knownEgg(state, c) && !ro ? esc(`${c.rd.z === 'adopce' ? 'Vejce adoptoval pár ze Sovího lesa' : 'Vejce od páru ze Sovího lesa'}. Vylíhne se z něj ${Nest.SPECIES[c.sp].say || Nest.SPECIES[c.sp].short.toLowerCase()}. Rodiče najdeš v rodokmenu.`) : Nest.isSuperEgg(c.eg) ? 'Super vzácné vejce. Co se z něj vylíhne, je překvapení.' : 'Co se z vejce vylíhne, je vždycky překvapení.'}</p>
            <div class="hn-panel rounded-2xl px-3 py-0.5">
                ${infoRow('egg', 'Vejce', val(esc(Nest.isSuperEgg(c.eg) ? Nest.eggName(c) : eggLook(c))) + note(esc(cardNote)))}
                ${ro ? '' : infoRow(c.w === 'sklad' ? 'archive' : 'house', 'Kde je', val(esc(placeText(state, c).replace(/^./, ch => ch.toUpperCase()))) + where)}
                ${ro ? '' : infoRow('hourglass', 'Líhnutí', val(esc(hatch)))}
                ${ro ? '' : infoRow('calendar', 'Máš ho od', val(esc(fullDate(c.got))))}
            </div>
        </div>`;
    };
    const aboutHtml = (state, id, today, opts = {}) => {
        const c = state.c[id];
        const ro = Boolean(opts.readOnly);
        if (!c.hatched) return aboutEgg(state, id, today, ro);
        const v = Nest.creatureView(state, id, today);
        const sk = v.skills;
        const info = Nest.colorInfo(c);
        // Dospělý tvor v lese: řádek Moudrost (pírka s rozpracovaným pírkem, kolik odpovědí do dalšího pírka a dárku; oddíl 47);
        // když se dnes může učit, celý řádek je tlačítko Učit se. Jen pro čtení: pírka a věta bez Učit se a bez věty o dnešním učení
        const w = v.adult && (c.w === 'forest' || ro) && sk ? sk.wisdom : null;
        const ready = !ro && Boolean(w) && Nest.wisdomReady(state, id, today);
        const wisRow = !w ? '' : `<div class="flex items-center gap-2.5 py-1.5 short:gap-2 short:py-1">${disc('graduation-cap')}<div class="min-w-0 flex-1">
                <p class="hn-ink flex items-center gap-1.5 text-[13px] font-black leading-snug"><span class="shrink-0">Moudrost</span>${Skills.pips(w.m, 'h-4 w-4', w.prog, 'Moudrost')}</p>
                <p class="${ready ? 'hn-pf-hide-short ' : ''}hn-ink-2 text-[11.5px] font-semibold leading-snug">${esc(Skills.wisdomLine(c, w))}</p>
                ${ready || ro ? '' : `<p data-owl-learn-done class="hn-ink-2 text-[11.5px] font-semibold leading-snug">Dnes už ${esc(fem(c, 'se učila', 'se učil'))}. Další otázka zítra.</p>`}
            </div>${ready ? '<span class="hn-learn-choice flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[12.5px] font-black"><i data-lucide="graduation-cap" class="h-3.5 w-3.5"></i>Učit se</span>' : ''}</div>`;
        const wisdom = !w ? '' : ready
            ? `<button type="button" data-owl-wisdom="${w.m}" data-owl-learn aria-label="${esc(`Moudrost ${w.m} z 5. Učit se: jedna otázka`)}" class="block w-full border-b border-black/5 text-left active:scale-[0.99] dark:border-white/10">${wisRow}</button>`
            : `<div data-owl-wisdom="${w.m}" class="border-b border-black/5 dark:border-white/10">${wisRow}</div>`;
        // Barva: dospělý pravdivou větu o své formě (nebo pohádkové barvě), mladší nápovědu, kam barva míří
        const color = !info ? '' : info.col ? (info.fact ? ` <span data-nest-form-fact>${esc(info.fact)}</span>` : '') : ` <span data-nest-color-hint="${esc(info.lean || '')}">${esc(info.text)}</span>`;
        const fav = Nest.FAVS[c.sp];
        const favs = Object.values(v.favs || {});
        const total = Nest.favTotal(c.sp);
        const favRow = !fav || (ro && !favs.length) ? '' : infoRow('heart', 'Má nejradši', favs.length
            ? `<p data-nest-favs class="hn-ink flex flex-wrap items-center gap-x-1 text-[13px] font-black leading-snug">${favs.map(item => `<span class="inline-flex items-center gap-0.5">${img(Nest.itemArt(item), 'h-6 w-6 -my-1 shrink-0 object-contain')}${esc(Nest.likesOf(item))}</span>`).join('<span class="hn-ink-2 font-bold">a</span>')}</p>${favs.length < total && !ro ? note('Ještě něco objevíš. Zkoušej jídlo a hračky.') : ''}`
            : note('Co má nejradši? Zkoušej jídlo a hračky, objevíš to.', 'data-nest-favs'));
        const later = Nest.phaseNames(c.sp)[Nest.PERSONALITY_FROM].toLowerCase();
        const egg = c.re && c.re.u ? 'z kukaččího vejce' : Nest.isDivineEgg(c.eg) ? 'z božského vejce' : Nest.isLegendEgg(c.eg) ? 'z legendárního vejce' : v.egg.tier === 'super' ? 'ze super vzácného vejce' : v.egg.tier === 'vzacne' ? 'ze vzácného vejce' : 'z běžného vejce';
        // Oddíl 41: rodné jméno (když se liší od současného) a zvykání dospělého na nové jméno; na nízkém displeji místo věty o druhu.
        // Jen pro čtení (profil z Burzy): rodné jméno ano, když ho tvor nese, zvykání ne (zůstává starému majiteli)
        const jm = Nest.nameInfo ? Nest.nameInfo(ro && c.nz ? { ...c, nz: null } : c, today) : null;
        const nameRow = !jm || (!jm.born && !jm.next) ? ''
            : infoRow('tag', jm.born ? 'Rodné jméno' : 'Jméno', val(esc(jm.born || jm.name), jm.born ? `data-name-born="${esc(jm.born)}"` : '')
                + (jm.next ? note(esc(`Zvyká si na jméno ${jm.next}, ještě ${daysText(jm.left)}.`), `data-name-next="${esc(jm.next)}" data-name-left="${jm.left}"`) : ''));
        const sign = sk.sign ? ` <i data-lucide="${sk.sign.icon}" class="hn-pf-ico hn-accent inline h-3.5 w-3.5"></i> <b data-sign="${esc(sk.sign.id)}" class="hn-ink">${esc(sk.sign.name)}</b>${ro ? '.' : `: ${esc(sk.sign.text.charAt(0).toLowerCase() + sk.sign.text.slice(1))}`}` : '';
        return `<div data-profile-panel="o" class="flex flex-col gap-1.5">
            <p data-profile-about class="${nameRow ? 'hn-pf-hide-short ' : ''}hn-ink-2 px-0.5 text-[12px] font-semibold leading-snug">${esc(v.species ? v.species.fact : '')}${color}</p>
            <div class="hn-panel rounded-2xl px-3 py-0.5">
                ${wisdom}
                ${infoRow('sparkles', 'Povaha', v.personality ? val(`${esc(v.personality.name)} <span class="hn-ink-2 font-bold">· ${esc(v.personality.text.toLowerCase().replace(/\.$/, ''))}</span>`, 'data-nest-personality') : note(esc(`Ukáže se ve fázi ${later}.`), 'data-nest-personality'))}
                ${favRow}
                ${opts.vychova || ''}
                ${nameRow}
                ${infoRow('egg', fem(c, 'Vylíhla se', 'Vylíhl se'), val(`${esc(fullDate(c.hatched))} <span class="hn-ink-2 font-bold">· ${egg}</span>`) + note(`${c.adult ? `${fem(c, 'Dospělá', 'Dospělý')} od ${esc(fullDate(c.adult))}. ` : ''}${ro && !c.no ? '' : `Číslo tvora <b data-serial class="hn-ink tabular-nums tracking-wider">${esc(sk.serial)}</b>.`}${sign}`))}
            </div>
        </div>`;
    };

    // ----- Schopnosti: vlastnosti s pírky a větou, kdy rostou, co dnes poroste, talent, obory s kapkami, naučená věta -----
    const growsText = (v) => {
        const c = v.c;
        const sk = v.skills;
        const role = sk.partner && sk.guardian ? 'parťák a strážce' : sk.partner ? 'parťák' : sk.guardian ? 'strážce' : '';
        return !v.adult ? `Roste každý den, kdy se o ${fem(c, 'ni', 'něj')} postaráš.`
            : c.w === 'forest' && role ? `Jako ${role} roste pomaleji, asi jednou týdně, když hraješ.`
                : c.w === 'forest' ? `Venku už neroste. Vyber ${fem(c, 'ji', 'ho')} za parťáka nebo strážce a bude se dál zlepšovat.`
                    : Nest.isDivineSp(c.sp) ? 'Dospělý božský tvor už neroste.'
                    : `${fem(c, 'Dospělá', 'Dospělý')} už neroste. Pošli ${fem(c, 'ji', 'ho')} ${Nest.krajWord(c.sp, 'kam')} a vyber za parťáka nebo strážce.`;
    };
    const skillsHtml = (state, id, today, opts = {}) => {
        const ro = Boolean(opts.readOnly);
        const v = Nest.creatureView(state, id, today);
        const c = v.c;
        const sk = v.skills;
        // Karta vlastnosti a Talent jdou ťuknout: malé okno s vysvětlením, jak roste (nest-schopnost-ui.js; jen u vlastního tvora)
        const tag = ro ? 'div' : 'button';
        const tap = (what) => (ro ? '' : ` type="button" data-skill-open="${what}"`);
        const info = ro ? '' : '<i data-lucide="info" class="hn-skill-i" aria-hidden="true"></i>';
        // Pouto dospělého roste, jen když je parťák (nest-pouto.js): místo věty o péči kdy nejdřív přibude další kousek pírka
        const bond = ro ? null : Nest.poutoNext(state, id, today);
        const trait = (t) => `<${tag}${tap(t)} data-trait="${t}" class="hn-panel hn-skill-tap relative flex min-w-0 flex-col gap-0.5 rounded-xl px-2 py-1 text-left short:py-0.5">
                <span class="flex items-center gap-1.5">${traitIcon(t, 'hn-pf-ti')}<span class="flex min-w-0 flex-1 flex-col"><b class="hn-ink text-[13px] font-black leading-tight">${esc(Nest.TRAIT_INFO[t].name)}</b>${Skills.pips(sk.traits[t], 'h-3.5 w-3.5', sk.progress ? sk.progress[t] : null, Nest.TRAIT_INFO[t].name)}</span></span>
                <span class="hn-pf-grow hn-ink-2 block font-semibold leading-[1.2]">${esc(t === 'p' && bond ? TalentUi.poutoCard(bond) : Nest.TRAIT_INFO[t].grows)}</span>${info}
            </${tag}>`;
        const growing = (sk.spark || '').split('').filter(t => Nest.TRAIT_INFO[t]).map(t => Nest.TRAIT_INFO[t].name);
        // Talent: hvězdičky s rozpracovanou další (Pouto mláděte roste), popis druhu (na nízkém displeji schovaný; výjimky s pevným
        // rytmem ho nemají, řekne ho věta) a věta, co by talent dělal teď (Nest.talentView line)
        const talent = sk.talent ? `<${tag}${tap('talent')} data-talent class="hn-panel hn-skill-tap relative flex items-start gap-2 rounded-xl px-2 py-1.5 text-left short:py-1"><span class="hn-pf-hide-short">${icon('talent', disc('paw-print'), 'h-7 w-7')}</span>
            <span class="hn-pf-talent hn-ink-2 block min-w-0 flex-1 font-semibold leading-[1.25]"><b class="hn-ink text-[13px] font-black">${icon('talent', '<i data-lucide="paw-print" class="hn-pf-show-short hn-pf-ico hn-accent h-3.5 w-3.5"></i>', 'hn-pf-show-short hn-pf-ico h-5 w-5 -my-1')} Talent: ${esc(sk.talent.name)}</b> ${TalentUi.talentStars(sk.talent.stars, ro ? null : sk.talent.next)}<br>${sk.talent.fixed ? '' : `<span class="hn-pf-hide-short">${esc(sk.talent.text)} </span>`}<span data-talent-line>${esc(sk.talent.line || '')}</span></span>${info}</${tag}>` : '';
        const care = ro ? '' : TalentUi.careHtml(c, sk.care, today);
        const obory = sk.obory.length
            ? sk.obory.map(o => `<span data-obor="${o.topic}" class="hn-panel flex min-w-0 items-center gap-1.5 rounded-xl px-1.5 py-1">${img(`icons/topics/${o.topic}.webp`, 'hn-pf-ti shrink-0 object-contain')}<span class="min-w-0"><span class="hn-ink block text-[12px] font-black leading-tight">${esc(o.name)} ${Skills.stars(o.stars)}</span><span class="hn-pf-grow hn-ink-2 block font-bold leading-tight">${esc(o.level)}</span><span class="hn-pf-grow hn-ink-2 block whitespace-nowrap font-semibold leading-tight">${o.next ? `${o.drops} z ${o.next} kapek` : `${o.drops} kapek`}</span></span></span>`).join('')
            : `<p class="hn-ink-2 col-span-2 text-[11.5px] font-semibold leading-snug">${ro ? 'Obor zatím nemá.' : v.phase >= 4 ? 'Obor se ukáže po první správné odpovědi v kvízu.' : `Obor dostane, až bude dospívat. Za každou tvou správnou odpověď v kvízu, když je doma, dostane kapku. Zatím má ${plural(sk.drops, 'kapku', 'kapky', 'kapek')}.`}</p>`;
        // Co jsou obory a kapky (jen mladý tvor, který už obor má; dospělý ví, jak na to); na nízkém displeji se nevejde, schová se
        const oboryNote = sk.obory.length && !v.adult && !ro ? `<p data-obory-note class="hn-pf-hide-short hn-ink-2 px-0.5 text-[11px] font-semibold leading-snug">Obor je téma, ve kterém je ${esc(fem(c, 'chytrá', 'chytrý'))}. Kapka je jedna tvá správná odpověď v tom tématu, když je doma.</p>` : '';
        return `<div data-profile-panel="s" data-nest-skills="${esc(id)}" class="flex flex-col gap-1.5 short:gap-1">
            <div class="grid grid-cols-2 gap-1.5 short:gap-1">${Nest.TRAITS.map(trait).join('')}</div>
            ${ro ? '' : `<p data-grows${growing.length ? ` data-spark="${esc(sk.spark)}"` : ''} class="hn-ink-2 flex items-start gap-1.5 px-0.5 text-[11px] font-bold leading-snug"><i data-lucide="sprout" class="hn-accent mt-px h-3.5 w-3.5 shrink-0"></i><span>${esc(growsText(v))}${growing.length ? ` Dnes poroste: <b class="hn-ink">${esc(growing.join(' a '))}</b>.` : ''}</span></p>`}
            ${care}
            ${talent}
            ${oboryNote}
            <div data-obory class="grid grid-cols-2 gap-1.5 short:gap-1">${obory}</div>
            ${sk.sentence ? `<p data-sentence class="hn-ink-2 px-0.5 text-[11.5px] font-semibold italic leading-snug">${esc(fem(c, 'Naučila', 'Naučil'))} se v kvízu: „${esc(sk.sentence.text)}“</p>` : ''}
        </div>`;
    };

    // ----- Karty: náhled vybrané karty vlevo (nest-ui.js ho nakreslí do [data-card-box] a otáčí prstem), řada vpravo, nástroje pod nimi -----
    // opts: { pick, styles (Card.CARD_STYLES), style (jiný styl karty za dospělost ze sbírky), pic (HTML tvora pro kartu, kterou jde uložit) }
    const cardsHtml = (state, id, today, opts = {}) => {
        const c = state.c[id];
        const styles = opts.styles || {};
        const styleName = (s) => (styles[s] ? styles[s].name : s);
        const ro = Boolean(opts.readOnly);
        const list = series(state, id, today, ro);
        const kind = pickOf(list, c, opts.pick);
        const sel = list.find(x => x.kind === kind);
        const row = (x) => {
            const on = x.kind === sel.kind;
            const thumb = x.state === 'have'
                ? `<span class="hn-pf-mini relative shrink-0 overflow-hidden" data-card-mini="${x.kind}"></span>`
                : `<span class="hn-pf-mini ${x.state === 'now' ? 'hn-pf-slot-now' : 'hn-pf-slot-empty'} flex shrink-0 items-center justify-center" aria-hidden="true">${x.state === 'now' ? '<i data-lucide="sparkles" class="hn-accent h-3.5 w-3.5"></i>' : x.state === 'later' || x.state === 'wait' ? '<i data-lucide="lock" class="hn-ink-2 h-3 w-3 opacity-60"></i>' : ''}</span>`;
            const side = x.state === 'have' ? CardsUi.chip(x.tier, 'hn-pf-chip-xs')
                : x.state === 'now' ? `<span class="hn-accent text-[10.5px] font-black leading-tight">${esc(x.why)}</span>`
                    : `<span class="hn-ink-2 text-[10.5px] font-bold leading-tight">${esc(x.why)}</span>`;
            return `<button type="button" data-profile-slot="${x.kind}" data-state="${x.state}" aria-pressed="${on}" class="hn-pf-slot flex w-full min-w-0 items-center gap-1.5 rounded-xl px-1 py-0.5 text-left${x.state === 'have' || x.state === 'now' ? '' : ' opacity-75'}">
                ${thumb}<span class="flex min-w-0 flex-1 flex-col items-start gap-0.5"><span class="hn-ink block text-[11.5px] font-black leading-tight">${esc(x.name)}</span>${side}</span></button>`;
        };
        let preview;
        let caption;
        let tools = '';
        let shown = ''; // styl ukázané karty (data-nest-card) a druh karty navíc (data-card-kind), jako dřív v okně karty
        if (sel.state === 'have') {
            const main = sel.kind === 'd';
            const style = main && opts.style ? opts.style : sel.style;
            const tier = main && opts.style ? Nest.Cards.tierOf(opts.style) : sel.tier;
            shown = ` data-nest-card="${esc(style)}"${main ? '' : ` data-card-kind="${sel.kind}"`}`;
            preview = `<div data-card-box data-profile-kind="${sel.kind}" data-wear="${esc(style)}" class="hn-pf-preview hn-panel relative flex aspect-[5/7] items-center justify-center overflow-hidden hn-card-corners"><i data-lucide="loader" class="h-6 w-6 motion-safe:animate-spin"></i></div>`;
            const pose = main ? Nest.Cards.poseNote((opts.pose || {}), Boolean(opts.fem), Boolean(opts.leg)) : '';
            caption = `<p data-profile-caption class="hn-ink-2 flex flex-wrap items-center gap-1 text-[11px] font-bold leading-snug">${CardsUi.chip(tier)}<span>${esc(styleName(style))}</span></p>${pose ? `<p data-card-pose class="hn-ink text-[11px] font-bold leading-snug">${esc(pose)}</p>` : ''}`;
            const cv = main ? Nest.cardView(state, id, today) : null;
            const tool = (act, icon, label, primary = false, off = false) => `<button type="button" data-card-do="${act}" ${off ? 'disabled' : ''} class="${primary ? 'btn-3d bg-brand-700 text-white' : 'btn-3d-light hn-soft'} hn-pf-tool flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-0.5 text-center font-black disabled:opacity-50"><i data-lucide="${icon}" class="h-[18px] w-[18px]"></i><span class="hn-pf-tool-label">${esc(label)}</span></button>`;
            tools = ro ? '' : `<div data-card-tools class="flex gap-1.5">${tool('save', 'download', 'Stáhnout', false, true)}${tool('share', 'share-2', 'Sdílet', true, true)}${tool('odds', 'dices', 'Šance')}${main && cv ? `${tool('styles', 'layers', `Styly ${cv.owned.length}`)}${tool('polish', 'sparkles', 'Vyleštit')}` : ''}${main ? '' : tool('polish', 'sparkles', 'Vyleštit')}</div>`;
        } else if (sel.state === 'now') {
            preview = `<div data-profile-now class="hn-pf-preview hn-pf-slot-now relative flex aspect-[5/7] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl px-2 text-center"><span class="relative block h-[46%] w-[80%]">${opts.pic || ''}</span><span class="hn-ink text-[11px] font-bold leading-snug">Ukáže, jak teď vypadá. V každém věku si uložíš jednu kartu.</span></div>`;
            caption = `<p data-profile-caption class="hn-ink text-[12px] font-black leading-snug">Karta fáze ${esc(sel.name)}</p>`;
            // Od AUTO_PHASE_FROM se karta uloží sama těsně před dorostením (nest.js autoPhaseCard)
            tools = today >= Nest.AUTO_PHASE_FROM ? `<p data-phase-help class="hn-ink-2 text-center text-[11.5px] font-semibold leading-snug">Uloží se sama těsně předtím, než doroste.</p>`
                : `<button type="button" data-card-do="phase-save" class="${BTN} w-full"><i data-lucide="sparkles" class="h-4 w-4"></i>Uložit kartu: ${esc(sel.name)}</button>`;
        } else {
            preview = `<div data-profile-empty class="hn-pf-preview hn-pf-slot-empty relative flex aspect-[5/7] items-center justify-center rounded-xl" aria-hidden="true"><i data-lucide="lock" class="hn-ink-2 h-6 w-6 opacity-60"></i></div>`;
            const why = sel.state === 'open' ? 'Karta tohoto věku zatím není uložená.'
                : sel.state === 'wait' ? sel.reason
                    : sel.state === 'missed' ? (sel.kind === 'e' ? 'Vejce kartu nedostalo.' : 'V tomhle věku se karta neuložila. Ukládá se jen v daném věku.')
                        : sel.kind === 'd' ? `Kartu dostane, až ${fem(c, 'dospěje', 'dospěje')}.`
                            : sel.kind === 'e' ? 'Kartu vejce dostane, až ho vložíš do hnízda.'
                                : !c.hatched ? 'Karty věků se ukládají po vylíhnutí, v každém věku jedna.'
                                    : 'Až do toho věku doroste, uložíš si tu kartu.';
            caption = `<p data-profile-caption class="hn-ink-2 text-[11.5px] font-bold leading-snug"><b class="hn-ink">${esc(sel.name)}:</b> ${esc(why)}</p>`;
            // Karta za dospělost: jaké má šance (mladý tvor ji dostane v dospělosti)
            if (sel.kind === 'd' && c.hatched && !ro) tools = `<button type="button" data-card-do="odds" class="${BTN_SOFT} w-full"><i data-lucide="dices" class="h-4 w-4"></i>Karta padne v dospělosti: šance</button>`;
        }
        return `<div data-profile-panel="k" data-profile-pick="${sel.kind}"${shown} class="flex flex-col gap-1.5">
            <div class="flex gap-2">
                <div class="flex w-[42%] max-w-[9.5rem] shrink-0 flex-col items-start gap-1">${preview}${caption}</div>
                <div class="flex min-w-0 flex-1 flex-col gap-0.5" role="group" aria-label="Řada karet">${list.map(row).join('')}</div>
            </div>
            ${tools}
        </div>`;
    };

    // ----- Akce dole (přilepené) podle toho, kde tvor je; méně časté pod Další -----
    const actBtn = (attrs, icon, label, { on = false, primary = false } = {}) => `<button type="button" ${attrs} ${on ? 'aria-pressed="true"' : ''} class="${primary ? 'btn-3d bg-brand-700 text-white' : on ? 'hn-role-on btn-3d-light' : 'btn-3d-light hn-soft'} hn-pf-act flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-center font-black">${icon.startsWith('<') ? icon : `<i data-lucide="${icon}" class="h-5 w-5"></i>`}<span class="hn-pf-act-label">${esc(label)}</span></button>`;
    // Položky Další: [{ id, icon (HTML), title, text, danger, off }]. opts.trade = výměny zapnuté (oddíl 33 a 34): Darovat kamarádovi,
    // Vyměnit s kamarádem u vejce ve skladu a dospělého v lese, Nabídnout na burze u každého tvora (jinak šedě s důvodem)
    // Vzít domů: kam tvor půjde, a když na všech místech bydlí dospělí, kdo mu místo uvolní a odejde do lesa (oddíl 105)
    const bringText = (state, id, to, empty = `Vrátí se ${to}.`) => {
        const other = Nest.bringSwap(state, id);
        if (!other) return empty;
        if (Nest.HOMES.filter(place => Nest.canBringHome(state, id, place)).length > 1) return 'Vybereš si, kam půjde. Kdo tam teď bydlí, odejde do krajiny.';
        return `Vrátí se ${to}. ${state.c[other].name || Nest.SPECIES[state.c[other].sp].short} odtud odejde ${Nest.krajWord(state.c[other].sp, 'kam')}.`;
    };
    const moreItems = (state, id, today, opts = {}) => {
        const c = state.c[id];
        const items = [];
        const disc9 = (inner) => `<span class="hn-disc flex h-9 w-9 shrink-0 items-center justify-center rounded-full">${inner}</span>`;
        if (c.w === 'forest') {
            const krm = Nest.placeOf(c) === 'krmitko';
            const can = Nest.canBringHome(state, id);
            // Speciální tvor a host se vrací do domova (oddíl 72, Nest.homeFor)
            const domov = Nest.isDomov(Nest.placeOf(c)) ? Nest.placeOf(c) : can && Nest.isDomov(Nest.homeFor(state, id)) ? Nest.homeFor(state, id) : '';
            if (domov) items.push({ id: 'bring', icon: disc9('<i data-lucide="house" class="h-[18px] w-[18px]"></i>'), title: 'Vzít domů', text: can ? bringText(state, id, Nest.SITE_INFO[domov].to) : Nest.bringBlock(state, id), off: !can });
            else items.push({ id: 'bring', icon: disc9(krm ? '<i data-lucide="bell" class="h-[18px] w-[18px]"></i>' : icon('do-hnizda', img(`${ART}/ikona-hnizdo.webp`, 'h-7 w-7 object-contain'), 'h-7 w-7')), title: krm ? 'Vzít do krmítka' : 'Vzít do hnízda', text: can ? (krm ? bringText(state, id, 'do Vánočního krmítka') : bringText(state, id, 'do hnízda', 'Vrátí se domů do prázdného hnízda.')) : Nest.bringBlock(state, id), off: !can });
        }
        if (opts.trade && Nest.giftKind && (c.w === 'sklad' || c.w === 'forest' || Nest.giftKind(c))) {
            const can = Nest.canGift(state, id, today);
            items.push({ id: 'gift', icon: disc9('<i data-lucide="send" class="hn-accent h-[18px] w-[18px]"></i>'), title: 'Darovat kamarádovi', text: can.ok ? 'Pošleš ho někomu z přátel. Vrátit to nejde.' : can.reason, off: !can.ok });
            const swap = Nest.canTrade(state, id, today);
            items.push({ id: 'trade', icon: disc9('<i data-lucide="repeat" class="hn-accent h-[18px] w-[18px]"></i>'), title: 'Vyměnit s kamarádem', text: swap.ok ? 'Nabídneš ho za tvora někoho z přátel.' : swap.reason, off: !swap.ok });
        }
        // Oddíl 34: burza (prodej ostatním hráčům za pevnou cenu nebo v dražbě) u každého tvora v Hnízdě, i mladého
        if (opts.trade && Nest.canMarket && c.w !== 'memory') {
            const sell = Nest.canMarket(state, id, today);
            items.push({ id: 'market', icon: disc9('<i data-lucide="tag" class="hn-accent h-[18px] w-[18px]"></i>'), title: 'Nabídnout na Burze', text: sell.ok ? 'Prodáš ho jinému hráči za pevnou cenu nebo v dražbě.' : sell.reason, off: !sell.ok });
        }
        if (c.w === 'forest') {
            const v = Nest.creatureView(state, id, today);
            const feathers = Nest.RELEASE_FEATHERS[v.egg.tier] || 0;
            items.push({ id: 'release', icon: disc9('<i data-lucide="feather" class="hn-pf-danger h-[18px] w-[18px]"></i>'), title: 'Vypustit do divočiny', text: `Odletí natrvalo. Vzpomínka zůstane${feathers ? ` a nechá ti ${plural(feathers, 'peříčko', 'peříčka', 'peříček')}` : ''}.`, danger: true });
        }
        // Realistické vejce (oddíl 82): první nátěr ze tří návrhů je zdarma, dokud ho hráč nevyužije; vlastní barva a vzor za peříčka
        if (Nest.realFree(c) && !opts.readOnly) items.push({ id: 'paint', icon: disc9('<i data-lucide="palette" class="hn-accent h-[18px] w-[18px]"></i>'), title: 'Nabarvit vejce', text: 'Vyber si ze tří nátěrů. První je zdarma.' });
        if (!c.hatched && c.re && !c.end && c.w !== 'memory' && !opts.readOnly) items.push({ id: 'repaint', icon: disc9('<i data-lucide="brush" class="hn-accent h-[18px] w-[18px]"></i>'), title: 'Přemalovat vejce', text: `Barva ${Nest.REPAINT_PRICE[Nest.eggTier(c)]} peříček, umytí zdarma.` });
        if (Nest.canSell(c)) items.push({ id: 'sell', icon: disc9(img(`${ART}/pericko.webp`, 'h-6 w-6 object-contain')), title: 'Předat do dobrých rukou', text: `Dostaneš ${Nest.sellPrice(c)} peříček a vzpomínka zůstane. Vrátit to nejde.` });
        return items;
    };
    const moreHtml = (state, id, today, opts = {}) => `<div data-profile-more-menu role="menu" class="hn-pf-pop hn-panel absolute right-0 z-30 rounded-2xl p-1">${moreItems(state, id, today, opts).map(it => `<button type="button" role="menuitem" data-profile-menu="${it.id}" ${it.off ? 'aria-disabled="true"' : ''} class="flex min-h-[3rem] w-full items-center gap-2.5 rounded-xl px-2 py-1 text-left${it.off ? ' opacity-55' : ''}">${it.icon}<span class="min-w-0 flex-1"><span class="block text-[13.5px] font-black leading-tight ${it.danger ? 'hn-pf-danger' : 'hn-ink'}">${esc(it.title)}</span><span class="hn-ink-2 block text-[11px] font-semibold leading-snug">${esc(it.text)}</span></span></button>`).join('')}</div>`;
    const actionsHtml = (state, id, today, menu = false, opts = {}) => {
        const c = state.c[id];
        // Jen pro čtení: žádné akce, jen Zpět (křížek dělá totéž, data-x-back)
        if (opts.readOnly) return `<div data-profile-actions class="hn-pf-sticky hn-pf-sep relative mt-0.5 flex gap-1.5 pt-2"><button type="button" data-profile-back data-x-back class="${BTN_SOFT} w-full"><i data-lucide="chevron-left" class="h-4 w-4"></i>${esc(opts.back || 'Zpět')}</button></div>`;
        // Záložka Duel: jen Za hrdinu (platí pro duel, parťák v Hnízdě zůstane) a Hrát karetní duel, zbytek je na ostatních záložkách.
        // Hrdinou smí být každý vylíhlý tvor doma, v domově i v lese, i mládě
        const inDuel = Boolean(opts.duel) && tabOf(c, opts.tab, true) === 'd';
        const more = !inDuel && moreItems(state, id, today, opts).length ? actBtn('data-profile-act="more" aria-haspopup="menu" aria-expanded="' + menu + '"', 'ellipsis', 'Další') : '';
        const list = [];
        if (c.w === 'sklad' || c.w === 'wait') {
            const krm = Nest.kindFor(c) === 'krmitko';
            const lucky = Nest.luckyEgg(c);
            // Mládě speciálního tvora či hosta, které půjde do domova (oddíl 72). Vejce vždy Do hnízda (i Tajemného), jen Vánoční do krmítka
            if ((Nest.ownHomeEgg(c) && !lucky) || (c.hatched && Nest.isDomov(Nest.placeFor(state, c) || Nest.placeOf(c)))) list.push(actBtn('data-profile-act="nest"', 'house', 'Do domova', { primary: true }));
            else list.push(actBtn('data-profile-act="nest"', krm ? 'bell' : lucky ? 'clover' : icon('do-hnizda', img(`${ART}/ikona-hnizdo.webp`, 'h-6 w-6 -my-0.5 object-contain'), 'h-7 w-7 -my-1'), krm ? 'Do krmítka' : lucky ? 'Na louku' : 'Do hnízda', { primary: true }));
        } else if (!inDuel && c.w === 'forest' && c.hatched) {
            const sk = Nest.skillsView(state, id, today);
            list.push(actBtn('data-profile-act="pt"', icon('za-partaka', lucide(sk.partner ? 'circle-check' : 'graduation-cap', 'h-5 w-5'), 'h-7 w-7 -my-1'), sk.partner ? 'Parťák' : 'Za parťáka', { on: sk.partner }));
            list.push(actBtn('data-profile-act="gd"', icon('za-strazce', lucide(sk.guardian ? 'circle-check' : 'shield-check', 'h-5 w-5'), 'h-7 w-7 -my-1'), sk.guardian ? 'Strážce' : 'Za strážce', { on: sk.guardian }));
            list.push(actBtn('data-profile-act="perch"', icon('prestehovat', lucide('map-pin', 'h-5 w-5'), 'h-7 w-7 -my-1'), 'Přestěhovat'));
        } else if (!inDuel && home(c) && Nest.isAdult(c)) {
            list.push(actBtn('data-profile-act="forest"', icon('do-lesa', lucide('trees', 'h-5 w-5'), 'h-7 w-7 -my-1'), Nest.krajOf(c.sp) === 'les' ? 'Do lesa' : 'Do krajiny', { primary: true }));
        }
        if (inDuel && c.hatched && c.w !== 'memory') list.push(actBtn('data-profile-act="hrdina"', lucide(opts.hero ? 'circle-check' : 'crown', 'h-5 w-5'), opts.hero ? 'Hrdina' : 'Za hrdinu', { on: Boolean(opts.hero) }));
        if (inDuel) list.push(actBtn('data-duel-play', 'swords', 'Hrát karetní duel', { primary: true }));
        if (more) list.push(more);
        if (!list.length) return '';
        return `<div data-profile-actions class="hn-pf-sticky hn-pf-sep relative mt-0.5 flex gap-1.5 pt-2">${list.join('')}${menu && more ? moreHtml(state, id, today, opts) : ''}</div>`;
    };

    // ----- Celé okno: obsah pod hlavičkou okna (nadpis = jméno, tužka v app.js showDialog aside) -----
    // opts: { tab, pick, style, menu, scene, portrait, pic, styles, pose, fem, trade, readOnly, back, duel (HTML záložky Duel), hero (tenhle tvor je hrdina duelu) }
    const profileHtml = (state, id, today, opts = {}) => {
        const c = state.c[id];
        const tab = tabOf(c, opts.tab, Boolean(opts.duel));
        const panel = tab === 'd' ? opts.duel : tab === 'o' ? aboutHtml(state, id, today, opts) : tab === 's' ? skillsHtml(state, id, today, opts) : cardsHtml(state, id, today, opts);
        return `<div data-nest-profile="${esc(id)}" data-tab="${tab}"${opts.readOnly ? ' data-profile-readonly' : ''} class="relative flex flex-col gap-2 short:gap-1">
            ${heroHtml(state, id, today, opts)}
            ${tabsHtml(state, id, today, tab, opts)}
            ${panel}
            ${actionsHtml(state, id, today, Boolean(opts.menu), opts)}
        </div>`;
    };
    // Nadpis okna: jméno tvora, u vejce jeho název
    const titleOf = (state, id, today) => {
        const c = state.c[id];
        return c.hatched ? Nest.creatureView(state, id, today).name : Nest.eggName(c);
    };

    return { PAINTED, ICON_IDS, icon, iconArt, TABS, KINDS, tabOf, series, pickOf, canSave, eggLook, placeText, heroHtml, tabsHtml, aboutHtml, skillsHtml, cardsHtml, moreItems, moreHtml, actionsHtml, profileHtml, titleOf, growsText };
});

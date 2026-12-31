// Hnízdo: péče o tvora, část ovladače nest-ui.js. Okna událostí a nabídky, péče a potřeby navíc (docs/SOVICKA.md oddíly 20 a 22:
// oblíbené věci, úklid a zima, učení, bublina s naučenou větou), reakce na péči (efekty v [data-nest-fx]), pohlazení sovy
// (Nest.petReaction), peříčka za péči, lék a úleva a věc přetažením na tvora (Pointer Events). Logika je v nest.js.
// createController v nest-ui.js volá create(ctx) na místě, kde kód dřív byl: ctx dává pomocníky a kroky ovladače, sdílený
// stav ovladače se čte i zapisuje přes ctx. Žádné inline styly (CSP), rozměry přes style.setProperty.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPeceUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Oddíl 47: zprávy o strážci (zahnal parazity, pohrál si s mládětem, nová dovednost; nest-strazce-ui.js)
    const StrazceUi = typeof module === 'object' && module.exports ? require('./nest-strazce-ui.js') : root.MudrlantNestStrazceUi;
    // Učení: výběr otázky z vlastní sady a paměť položených otázek (nest-uceni-ui.js, nest-uceni-otazky.js, oddíl 128)
    const UceniUi = typeof module === 'object' && module.exports ? require('./nest-uceni-ui.js') : root.MudrlantNestUceniUi;
    // Okna událostí po návratu: co se stalo, po sobě a v jednom přehledu (nest-udalosti-ui.js)
    const UdalostiUi = typeof module === 'object' && module.exports ? require('./nest-udalosti-ui.js') : root.MudrlantNestUdalostiUi;
    // Hlášky při klepání a svěření po dlouhém klepání (nest-hovor.js, oddíl 201)
    const Hovor = typeof module === 'object' && module.exports ? require('./nest-hovor.js') : root.MudrlantNestHovor;
    const create = (ctx) => {
        const {
            adultWord, ART, BTN, BTN_SOFT, bozske, calm, cap, CARE_FX, deps, dialog, esc, EXTRA_FX, feather, fem, here, hereId, img, kindWord,
            load, hlasy, lookHere, neporadek, Nest, now, openSit, plural, root, save, say, Skills, sound, TalentUi, thumb, toast, today, useBoost, vychova, zazitek, open, openReveal, refillNeed, render, revealCards
        } = ctx;
        // Barva se ustálila (dospělý super vzácný tvor): věta do okna Dospělost
        const colorNews = (c) => {
            const info = c ? Nest.colorInfo(c) : null;
            if (!info || !info.col) return '';
            const color = Nest.COLORS[info.col];
            // Sova (oddíl 27): forma a pravdivá věta o ní (info.fact)
            const fact = info.fact ? ` ${info.fact}` : '';
            if (info.col === 'puvodni') return ` Barvu si nechává svou původní.${fact}`;
            // Pták ze vzácného vejce (oddíl 29): pohádková barva, pravdivá věta o skutečném zbarvení je v info.fact
            const fairy = Nest.isPaintSp(c.sp) ? ' pohádková' : '';
            return ` Barva se ustálila: ${color.name}${color.tier === 'bezne' ? (fairy ? ',' + fairy : '') : color.tier === 'vzacne' ? `, vzácná${fairy}` : color.tier === 'forma' ? ', přirozená barevná forma' : `, třpytivá${fairy} a super vzácná`}!${fact}`;
        };
        // Drobnosti jako věty: do okna důležité události, nebo samy jako krátká zpráva
        const newsOf = (state, events) => {
            // Nové pravidlo uspání (verze 3): jednou krátká zpráva, s jiným oknem jako věta navíc
            const sleepNews = events.some(e => e.kind === 'sleep-items') ? 'Uspávání teď potřebuje lampičku nebo polštářek, Mudrlant ti dal oboje. Další uspání ten den je zdarma.' : '';
            // Zima (oddíl 22): Mudrlant jednou dal šálu, věta navíc nebo krátká zpráva
            const scarfNews = events.some(e => e.kind === 'winter-scarf') ? 'Je zima. Mudrlant ti dal pletenou šálu: najdeš ji dole v záložce Zahřát a nespotřebuje se.' : '';
            // Oddíl 23: dárek strážce hnízda podle talentu a nový obor (krátká zpráva, s jiným oknem jako věta navíc)
            const giftText = (e) => [...Object.entries(e.items).map(([item, n]) => `${Nest.ITEMS[item].name.toLowerCase()}${n > 1 ? ` ×${n}` : ''}`), ...(e.feathers ? [plural(e.feathers, 'peříčko', 'peříčka', 'peříček')] : [])].join(' a ');
            const skillNews = [
                ...events.filter(e => e.kind === 'talent' && state.c[e.id]).map(e => `Strážce ${state.c[e.id].name || Nest.SPECIES[state.c[e.id].sp].short} ${fem(state.c[e.id], 'přinesla', 'přinesl')} mláděti dárek: ${giftText(e)}.`),
                // Oddíl 23: Pouto mláděte dosáhlo 3 nebo 5 pírek, talent zesílil (jednou za úroveň, c.tn)
                ...events.filter(e => e.kind === 'talent-up' && state.c[e.id]).map(e => TalentUi.talentUpText(state, e)).filter(Boolean),
                // Oddíl 85.21: parťákovi přibylo pírko Pouta, které nezvedlo talent (to hlásí talent-up)
                ...events.filter(e => e.kind === 'pouto-up' && state.c[e.id]).map(e => TalentUi.poutoUpText(state, e)),
                // Oddíl 47: Moudrost 4 nebo 5 odemkla pomoc mimo obor (jednou za úroveň, c.mn; víc tvorů najednou jednou větou)
                ...[Nest.moudrostUpText(state, events)].filter(Boolean),
                ...events.filter(e => e.kind === 'obor' && state.c[e.id]).map(e => `${state.c[e.id].name || 'Tvor'} má ${e.slot}. obor: ${Nest.TOPIC_NAMES[e.topic]}. V tréninku ti v něm pomůže.`),
                // Oddíl 41: dospělý si po 14 dnech zvykl na nové jméno
                ...events.filter(e => e.kind === 'jmeno' && state.c[e.id]).map(e => `${e.from} si ${fem(state.c[e.id], 'zvykla', 'zvykl')} na nové jméno ${e.to}.`),
                // Oddíl 47: co zařídil statečný či hravý strážce a nová dovednost (Odvaha nebo Hravost 3 či 5)
                ...StrazceUi.news(state, events),
                // Oddíl 107: vzácná vejce za sérii, která čekala na místo ve skladu (za každou hru jedna věta)
                ...['serie', 'dnes-serie'].map(prefix => [prefix, events.filter(e => e.kind === 'streak-egg' && e.prefix === prefix && state.c[e.id] && state.c[e.id].w === 'sklad').length])
                    .filter(([, count]) => count).map(([prefix, count]) => Nest.streakEggText(prefix, count)),
                // Oddíl 114: milníky za výhry v duelu, kterých hráč dosáhl až sloučením dvou zařízení, a vejce, které čekalo na místo
                ...(ctx.duelNews ? ctx.duelNews(state, events) : []),
                // Oddíl 109: karty fází, které přeskočil růst sloučený ze dvou zařízení, se doplnily potichu
                ...events.filter(e => e.kind === 'phase-cards' && state.c[e.id]).map(e => Nest.phaseCardsText(state.c[e.id].name || Nest.SPECIES[state.c[e.id].sp].short, e.n)),
                // Oddíl 72: speciální tvor se přestěhoval z hnízda do svého domova (nest-domovy-ui.js news)
                ...[ctx.domovNews ? ctx.domovNews(state, events) : ''].filter(Boolean)
            ];
            return [sleepNews, scarfNews, ...skillNews].filter(Boolean);
        };
        // Okno jediné události (víc oken po sobě a přehled skládá nest-udalosti-ui.js); more = za ním čeká další
        const showOne = (events, more) => {
            const state = load();
            const nameOf = (id) => (state.c[id] && state.c[id].name) || 'Sovička';
            const divine = events.find(e => e.kind === 'divine');
            if (divine) { bozske.openGot(divine.id, more, more ? (event) => { if (event.target.closest('[data-event-next]') && !udalosti.next()) deps.closeDialog(); } : null); return; }
            const main = events.find(e => e.kind === 'adult' || UdalostiUi.KINDS.includes(e.kind));
            if (!main) return;
            const news = newsOf(state, events);
            const who = state.c[main.id] || null;
            const owlish = !(who && Nest.isCreatureSp(who.sp));
            const whoSp = who ? who.sp : '';
            const ill = main.kind === 'sick' ? Nest.illOf(main.ill, whoSp) : null;
            const newEgg = main.kind === 'egg-back' ? '' : UdalostiUi.newEggs(events.filter(e => e.kind === 'new-egg').length);
            const back = events.filter(e => e.kind === 'egg-back').length;
            // Texty jako funkce: počítá se jen ten pro hlavní událost (nemoc potřebuje main.ill, ostatní události ho nemají)
            const texts = {
                flown: () => [`${nameOf(main.id)} ${fem(who, Nest.partWord(whoSp, 'ona'), Nest.partWord(whoSp, 'on'))} do lesa`, `${nameOf(main.id)} se ${fem(who, 'cítila', 'cítil')} osaměle a ${fem(who, Nest.partWord(whoSp, 'ona'), Nest.partWord(whoSp, 'on'))} do lesa k ostatním ${owlish ? 'sovám' : 'tvorům'}. Možná se jednou vrátí. Vzpomínka na ${fem(who, 'ni', 'něj')} zůstává v Sovím lese.`, 'feather'],
                cooled: () => ['Vejce zchladlo', 'Vejce dlouho nikdo nezahřál a zchladlo. Nic se neděje, vzpomínka zůstává v Sovím lese.', 'feather'],
                // Oddíl 102: vejce, které zchladlo chybou starší verze, je zpátky ve skladu (nest.js fixColdEgg)
                'egg-back': () => (back > 1 ? ['Vejce jsou zpátky', 'Zchladla chybou aplikace, ne tvojí vinou. Mudrlant je vrátil do skladu a náhradní vejce ti nechává. Do hnízda je můžeš hned zase vložit.', 'heart']
                    : ['Vejce je zpátky', 'Zchladlo chybou aplikace, ne tvojí vinou. Mudrlant ho vrátil do skladu a náhradní vejce ti nechává. Do hnízda ho můžeš hned zase vložit.', 'heart']),
                'super-stored': () => [`${state.c[main.id] ? Nest.eggName(state.c[main.id]) : 'Super vzácné vejce'} je ve skladu`, `Vejce dlouho nikdo nezahřál. Super vzácné vejce ale nevychladne: Mudrlant ho uklidil do skladu. Až budeš mít čas, vlož ho zpátky do ${who && Nest.kindFor(who) === 'krmitko' ? 'krmítka' : 'hnízda'}.`, 'feather'],
                adult: () => [`${nameOf(main.id)} je ${fem(who, 'dospělá', 'dospělý')}!`, `${nameOf(main.id)} ${fem(who, 'vyrostla', 'vyrostl')}.${colorNews(who)} ${adultWord(who)} nic nepotřebuje a nikdy ne${Nest.partWord(whoSp, 'ted')}. ${who && who.w === 'krmitko' ? `Může zůstat v krmítku, nebo ${fem(who, 'ji', 'ho')} pošli ${Nest.krajWord(whoSp, 'kam')}. Bude ti odtud nosit dárky. Pak bude krmítko volné pro další vánoční vejce.` : who && Nest.isDomov(who.w) ? `Může zůstat ${Nest.SITE_INFO[who.w].where}, nebo ${fem(who, 'ji', 'ho')} pošli ${Nest.krajWord(whoSp, 'kam')}. Bude ti odtud nosit dárky. Pak se tu uvolní místo pro dalšího tvora.` : `Může zůstat v hnízdě, nebo ${fem(who, 'ji', 'ho')} pošli ${Nest.krajWord(whoSp, 'kam')}. Bude ti odtud nosit dárky. Pak bude hnízdo volné pro nové vejce.`}`, 'trees'],
                sick: () => [owlish ? `Sovička onemocněla: ${ill.name}` : `${nameOf(main.id)} ${fem(who, 'onemocněla', 'onemocněl')}: ${ill.name}`, `${ill.sign} Pomůže ${Nest.ITEMS[ill.cure].name.toLowerCase()}. Když lék nemáš, dostaneš ho s denním balíčkem za Kvíz dne, nebo ho koupíš v Tržnici.`, 'heart'],
                'stored-cooled': () => ['Vejce ve skladu vychladlo', `Jedno vejce bylo ve skladu moc dlouho a proměnilo se v ${main.feathers} peříček.`, 'feather']
            }[main.kind]();
            // Dospělost s novou kartou: karta se odhalí přímo v okně Dospělost (rub, klepnutím se otočí)
            // Výchova (oddíl 135): u dospělosti věta, jaké má tělo a schopnost do duelu, jen jednou (vychova.seen)
            const card = main.kind === 'adult' && who ? Nest.divineCard(who) : '';
            const grown = card ? `Do Karetního duelu za to máš kartu prostředí ${card}. Najdeš ji při stavbě balíčku.` : main.kind === 'adult' && vychova ? vychova.news(main.id) : '';
            const intro = [texts[1], grown, newEgg, ...news].filter(Boolean).join(' ');
            if (grown && !card) vychova.seen(main.id);
            if (main.kind === 'adult' && who && who.kr && Nest.Cards.unseen(who.kr).some(r => r.k === 'd') && openReveal(main.id, { title: texts[0], intro })) return;
            dialog(texts[0], `
                <div class="flex flex-col gap-3">
                    <p class="text-[14px] font-semibold leading-snug text-slate-700 dark:text-slate-200">${esc(intro)}</p>
                    <button type="button" ${more ? 'data-event-next' : 'data-close'} class="${BTN} w-full">${more ? 'Dál' : 'Rozumím'}</button>
                </div>`, more ? (event) => { if (event.target.closest('[data-event-next]') && !udalosti.next()) deps.closeDialog(); } : null);
        };
        const udalosti = UdalostiUi.create({
            adultWord, BTN, deps, dialog, esc, feather, fem, load, Nest, newsOf, one: showOne, plural, revealCards, thumb, toast, vychova,
            screen: () => Boolean(root() && root().dataset && root().dataset.nestScreen),
            get busy() { return ctx.busy; }, get pendingEvents() { return ctx.pendingEvents; }, set pendingEvents(value) { ctx.pendingEvents = value; }
        });
        const showEvents = udalosti.show;
        const openOffer = () => {
            const state = load();
            dialog('Mudrlant něco našel', `
                <div class="flex flex-col items-center gap-3 text-center">
                    ${img(`${ART}/mudrlant-vejce.webp`, 'h-36 w-36 object-contain short:h-28 short:w-28')}
                    <p class="text-[15px] font-bold leading-snug text-slate-700 dark:text-slate-200">„Našel jsem v lese vejce. Postaráš se o něj?“</p>
                    <p class="text-[12.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">Hnízdo je dobrovolné, všechny hry jdou hrát i bez něj. Stačí jedna krátká návštěva denně a věci na péči dostaneš za hraní kvízu.</p>
                    <p data-offer-start class="flex items-center gap-2 text-left text-[12.5px] font-bold leading-snug text-slate-600 dark:text-slate-300">${img(Nest.itemArt(Nest.WARM_ITEM), 'h-8 w-8 shrink-0 object-contain')}Přidám ${Nest.WARM_START} pletené dečky na zahřátí. Další dostaneš za Kvíz dne.</p>
                    <div class="grid w-full grid-cols-2 gap-2">
                        <button type="button" data-offer="no" class="${BTN_SOFT}">Teď ne</button>
                        <button type="button" data-offer="yes" data-autofocus class="${BTN}">Postarám se</button>
                    </div>
                </div>`, (event) => {
                const button = event.target.closest('[data-offer]');
                if (!button) return;
                if (button.dataset.offer === 'yes') {
                    const result = Nest.acceptOffer(load(), today(), now());
                    if (result.ok) save(result.state);
                    deps.closeDialog();
                    ctx.dropIn = true;
                    open('nest');
                    if (result.ok) deps.showToast(`Vejce je v hnízdě. Máš ${Nest.WARM_START} dečky na zahřátí.`);
                } else {
                    const result = Nest.declineOffer(load(), today());
                    save(result.state);
                    deps.closeDialog();
                    deps.showToast(result.last ? 'Dobře. Vejce si Mudrlant nechá u sebe.' : 'Dobře, Mudrlant se zeptá zase za týden.');
                    deps.renderHome();
                }
            });
            return state;
        };
        // Co pamlsek udělá tvorovi, který je teď na scéně (barva jen u super vzácného tvora od mláděte po dospívajícího)
        const treatNote = (state, itemId) => {
            // Logika v nest.js (Nest.treatNote): u sovy jen pamlsek, který postrčí některou její formu (oddíl 27)
            const id = hereId(state);
            return Nest.treatNote(id ? state.c[id] : null, itemId);
        };
        // Dlouhý fakt od Mudrlanta v bublině jen poprvé pro každý druh věci (Nest.factKey): zapíše se do stavu Hnízda (nap, přes účet,
        // Nest.seeHint), další použití už bublinu nemá. Vrací text k ukázání, nebo '' (už viděno). Přání hráče 13. 12. 2026
        const factOnce = (itemId, sp, text) => {
            if (!text) return '';
            const key = Nest.factKey(itemId, sp);
            if (!key) return text;
            const state = load();
            if (Nest.hintSeen(state, key)) return '';
            const seen = Nest.seeHint(state, key, today());
            if (seen.ok) save(seen.state);
            return text;
        };
        const doCare = (need, itemId) => {
            // Potřeby navíc (voda, úklid, zima) mají vlastní logiku (Nest.careExtra), učení okno s otázkou
            if (Nest.EXTRA_NEEDS[need]) { if (need === 'uceni') openLearn(); else doExtra(need, itemId || null); return; }
            const before = load();
            const result = Nest.care(before, today(), need, itemId, now(), here());
            if (!result.ok) { deps.showToast(result.reason); return; }
            if (result.repeat) {
                // Znovu ještě ten den (pohrát si, uspat): péče se nemění, obrazovka se nepřekreslí, jen se znovu přehraje animace;
                // do dne se zapíše hraní (Hravost) či uspání (Pouto) pro radost (oddíl 23)
                // Když si tvor tuhle hračku dnes přál, přání se splní i teď (oddíl 137): zápis navazuje na stav z péče
                const noted = Nest.note(result.state, need === 'nalada' ? 'znovu' : 'spanek', { today: today(), id: hereId(before) });
                if (noted.changed || result.prani) save(noted.state);
                refillNeed(hereId(before), need);
                hlasy.care(CARE_FX[need], itemId, lookHere());
                react(CARE_FX[need] === 'play' && !itemId ? 'pet' : CARE_FX[need] || 'pet', itemId);
                if (result.prani && ctx.praniDne) ctx.praniDne.done(result.prani);
                return;
            }
            save(result.state);
            if (result.events && result.events.length) ctx.pendingEvents.push(...result.events);
            hlasy.care(CARE_FX[need], itemId, lookHere());
            // Hotovo: inventář přejde na další nesplněnou potřebu (výchozí záložka)
            if (ctx.invTab === need) ctx.invTab = '';
            ctx.justDone = need;
            render();
            ctx.justDone = '';
            react(CARE_FX[need] === 'play' && !itemId ? 'pet' : CARE_FX[need] || 'pet', itemId);
            flyFeathers(Nest.balance(result.state).feathers - Nest.balance(before).feathers);
            // Splněné Přání dne (oddíl 137): tvor poděkuje, Mudrlant a štítek výchovy počkají
            if (result.prani && ctx.praniDne) ctx.praniDne.done(result.prani, { drawn: true });
            const list = Nest.creatureView(result.state, hereId(result.state), today());
            // Oblíbená věc druhu: radost navíc (srdíčka); poprvé objev v okně s faktem od Mudrlanta (oddíl 22, openFound)
            if (result.fav) setTimeout(() => favJoy(), calm() ? 0 : 700);
            const doneNote = list && list.list.total && list.list.done === list.list.total
                ? `${list.c.hatched ? (Nest.isCreatureSp(list.c.sp) ? `Na dnes je vše hotovo. ${list.name} je ${fem(list.c, 'spokojená', 'spokojený')}.` : 'Na dnes je vše hotovo. Sovička je spokojená.') : 'Vejce je na dnes v teple.'}${matsNote(result.mats)}` : '';
            // Objev: okno až po animaci péče a přeletu peříček; fakt o barevném pamlsku a „vše hotovo“ přijdou po jeho zavření
            // Fakt a „vše hotovo“ řekne Mudrlant v bublině nahoře ve scéně (nest-bublina-ui.js, oddíl 48): fakt zůstane do zavření,
            // „vše hotovo“ zmizí samo po době čtení; bublina sama počká na zavřené okno Objev a zprávy jdou jedna po druhé
            // Fakt od Mudrlanta jen poprvé pro každý druh věci (factOnce); pak je popis věci v Zásobě (klepnutí na věc)
            const sp = list ? list.c.sp : '';
            // Barevný pamlsek se započítal do barvy: Mudrlant přidá fakt (plameňáci, karotenoidy)
            const treatText = result.treat ? factOnce(itemId, sp, Nest.treatFact(itemId, sp)) : '';
            // Miska s vodou (od verze 6 základní potřeba): u druhů se zvláštní vodou fakt od Mudrlanta
            const waterText = need === 'voda' && list && !(list.list.done === list.list.total) ? factOnce('voda', sp, Nest.waterOf(sp).fact) : '';
            if (result.found && list) openFound(list.id, itemId, need);
            // Výchova (oddíl 135): co jídlo posílilo nebo co hračka naučila, jemně nad hlavou tvora. Objev a fakt mají přednost
            const taught = vychova ? vychova.afterCare(result.taught, Boolean(result.found || treatText || waterText)) : '';
            if (taught) setTimeout(() => (ctx.praniDne ? ctx.praniDne.whenClear(() => floatChip(taught)) : floatChip(taught)), calm() ? 0 : result.fav ? TAUGHT_DELAY + 900 : TAUGHT_DELAY);
            // Tvor něco přinesl do vitríny (oddíl 138, nest-nalezy-ui.js)
            if (result.nalez && ctx.nalezNews) ctx.nalezNews(result.nalez);
            if (treatText || waterText) say(treatText || waterText);
            if (doneNote) say(doneNote, { art: 'radost', life: true });
        };
        // Štítek výchovy nad hlavou tvora po animaci péče: vyjede a zmizí, nic nezakryje a nejde na něj klepnout
        const TAUGHT_DELAY = 1500;
        const floatChip = (html) => {
            const wrap = root();
            const target = wrap && wrap.querySelector('[data-nest-creature="owl"]');
            const a = target ? where(target) : null;
            if (!a || document.getElementById('dialog-overlay')) return;
            const life = 2400;
            const box = fxGroup(a, 'vychova', life + 200);
            part(box, 'vy-float-box', html, [0, -a.size * 0.9], [[0, 0, 10, 0, 'scale(0.7)'], [0.12, 0, 0, 1, 'scale(1.04)'], [0.2, 0, 0, 1, 'scale(1)'], [0.8, 0, -4, 1, 'scale(1)'], [1, 0, -14, 0, 'scale(0.96)']], life, { fit: a.fx.closest('[data-nest-stage]') || a.fx });
        };
        // Materiál na stavbu hnízda (oddíl 25) a domova (oddíl 164) za hotovou péči, jednou denně
        const matsNote = (mats) => (mats && Object.keys(mats).length ? ` Na stavbu: ${Object.entries(mats).map(([id, n]) => `${Nest.ITEMS[id].name}${n > 1 ? ` ×${n}` : ''}`).join(', ')}.` : '');
        // ----- Oddíl 22: potřeby navíc, učení, bublina s naučenou větou, výzdoba a foťák -----
        // Co má tvor nejradši (Víc, info o tvorovi): jen objevené věci, zbytek je překvapení
        const favLine = (v) => {
            const fav = Nest.FAVS[v.c.sp];
            if (!fav) return '';
            const known = Object.values(v.favs || {}).map(id => Nest.likesOf(id));
            const total = Nest.favTotal(v.c.sp);
            // (pokračuje řádek Povaha, ať je okno Víc nízké)
            return ` <span data-nest-favs>· ${known.length ? `Má nejradši: ${esc(known.join(', '))}` : 'Co má nejradši? Zkoušej jídlo a hračky.'}${known.length && known.length < total ? ' · ještě něco objevíš' : ''}</span>`;
        };
        // Oblíbená věc: větší shluk srdíček a šťastné oči (navíc k animaci péče)
        const favJoy = () => {
            const wrap = root();
            const fx = wrap && wrap.querySelector('[data-nest-fx]');
            const target = wrap && wrap.querySelector('[data-nest-creature="owl"]');
            if (fx && target) burst(fx, target, 'joy');
        };
        // Objev oblíbené věci (oddíl 22): vzácná událost, proto vlastní okno s tvorem a věcí, nadpisem „Objev!“, větou „Šiška má nejradši
        // žížalky“ a u jídla pravdivým faktem od Mudrlanta. Otevře se až po animaci péče, srdíčkách a přeletu peříček (FOUND_DELAY),
        // když je jiné okno otevřené (dospělost, karta), počká na jeho zavření. Samo nezmizí: zavře ho až hráč (Super, křížek).
        const FOUND_DELAY = 1600;
        const foundBody = (v, itemId, need) => {
            const fact = Nest.favFact(v.c.sp, itemId);
            const what = need === 'hlad' ? 'Oblíbené jídlo' : need === 'nalada' ? 'Oblíbenou hračku' : 'Oblíbenou péči';
            return `
                <div data-nest-found="${esc(need)}" class="flex flex-col items-center gap-3 text-center">
                    <div class="hn-found-pics flex items-end justify-center gap-1" aria-hidden="true">
                        ${thumb(v.c, 'h-28 w-28 short:h-24 short:w-24', 'stastne')}
                        <i data-lucide="heart" class="hn-found-heart mb-8 h-7 w-7 shrink-0 fill-current short:mb-6"></i>
                        ${img(Nest.itemArt(itemId), 'h-20 w-20 shrink-0 object-contain short:h-16 short:w-16')}
                    </div>
                    <p data-found-title class="text-[18px] font-black leading-snug text-slate-800 dark:text-slate-100">${esc(`${v.name} má nejradši ${Nest.likesOf(itemId)}`)}</p>
                    ${fact ? `<div data-found-fact class="hn-panel flex w-full items-start gap-2.5 rounded-2xl px-3 py-2.5 text-left">
                        ${img('icons/topics/sova-radost.webp', 'h-10 w-10 shrink-0 object-contain')}
                        <p class="hyphens-auto text-[13.5px] font-semibold leading-snug text-slate-700 dark:text-slate-200" lang="cs"><span class="block text-[12px] font-black text-brand-700 dark:text-brand-300">Mudrlant</span>${esc(fact)}</p>
                    </div>` : ''}
                    <p class="text-[12.5px] font-semibold leading-snug text-slate-500 dark:text-slate-400">${esc(`${what} poznáš v inventáři podle srdíčka. Každý den dá peříčko navíc.`)}</p>
                    <button type="button" data-close data-autofocus class="${BTN} w-full">Super</button>
                </div>`;
        };
        const openFound = (id, itemId, need) => {
            const wait = ctx.foundWait || { queue: [] };
            ctx.foundWait = wait;
            const finish = () => {
                if (ctx.foundWait !== wait) return;
                ctx.foundWait = null;
                // Hlášky, které mezitím přišly, jedna po druhé (každá svou dobu, app.js showToast)
                const next = () => { const text = wait.queue.shift(); if (!text) return; deps.showToast(text); if (wait.queue.length) setTimeout(next, Math.min(12000, Math.max(2600, 1500 + text.length * 60))); };
                next();
            };
            const dialogOpen = () => typeof document !== 'undefined' && document.getElementById('dialog-overlay');
            let tries = 0;
            const show = () => {
                // Jiné okno (dospělost, odhalení karty): počkat, až ho hráč zavře (nejvýš asi 3 minuty, pak aspoň hláška)
                if (dialogOpen()) { if (++tries < 600) { setTimeout(show, 300); return; } }
                const state = load();
                const v = state.c[id] ? Nest.creatureView(state, id, today()) : null;
                if (!v || dialogOpen() || !root() || !root().dataset.nestScreen) {
                    // Hráč mezitím Hnízdo opustil: objev aspoň jako hláška (karta má srdíčko a Víc ho ukáže taky)
                    if (v) wait.queue.unshift(`Objev! ${v.name} má nejradši ${Nest.likesOf(itemId)}.`);
                    finish();
                    return;
                }
                const overlay = dialog('Objev!', foundBody(v, itemId, need), null);
                if (!overlay) { finish(); return; }
                hlasy.voice(Nest.lookOf(state.c[id]));
                const gone = new MutationObserver(() => { if (!overlay.isConnected || overlay.dataset.title !== 'Objev!') { gone.disconnect(); finish(); } });
                gone.observe(document.body, { childList: true });
                gone.observe(overlay, { attributes: true, attributeFilter: ['data-title'] });
            };
            setTimeout(show, calm() ? 300 : FOUND_DELAY);
        };
        // Úklid a zima (Nest.careExtra): peříčka, animace a krátká věta (voda je od verze 6 základní potřeba, doCare)
        const doExtra = (need, itemId) => {
            const before = load();
            // Užít si jde opakovat jen pro radost (přání hráče 31. 12. 2026): animace bez peříček, nic se nezapisuje a záložka zůstane
            if (need === 'domov') {
                const id = hereId(before), c = id && before.c[id];
                const again = c && Nest.extrasOf(before, c, today()).find(x => x.id === need && x.today);
                if (again) {
                    const fx = Nest.needOf(need, c.sp).fx || EXTRA_FX[need] || 'pet';
                    if (!(zazitek && zazitek.play(c, here()))) { hlasy.care(fx, itemId, lookHere()); react(fx, itemId); }
                    return;
                }
            }
            const result = Nest.careExtra(before, today(), need, itemId, now(), here());
            if (!result.ok) { deps.showToast(result.reason); return; }
            save(result.state);
            const v = Nest.creatureView(result.state, hereId(result.state), today());
            const fx = (v && Nest.needOf(need, v.c.sp).fx) || EXTRA_FX[need] || 'pet';
            // Hotovo: police přejde na další nesplněnou potřebu (výchozí záložka)
            if (ctx.invTab === need) ctx.invTab = '';
            ctx.justDone = need;
            const swept = need === 'uklid' ? neporadek.take(root()) : [];
            render();
            ctx.justDone = '';
            // Zážitek s vlastní animací (oddíl 172) ji pustí přes scénu místo reakce a má i vlastní zvuky. Zápis i peříčka jsou v tu chvíli hotové
            if (!(need === 'domov' && v && zazitek && zazitek.play(v.c, here()))) { hlasy.care(fx, itemId, lookHere()); react(fx, itemId); }
            if (swept.length && root()) neporadek.play(root().querySelector('[data-nest-fx]'), swept, here());
            flyFeathers(Nest.balance(result.state).feathers - Nest.balance(before).feathers);
            const name = v ? v.name : '';
            // Oblíbená péče v domově (oddíl 72): věta o místě z tabulky domovů (Nest.careExtra: fact)
            // Zima pod vodou má vlastní větu (sníh z ledu), ostatní jsou v teple
            const text = need === 'domov' ? result.fact || 'Hotovo.' : need === 'uklid' ? neporadek.done(here()) : result.fact
                || `${name} je v teple. ${itemId === 'sala' ? 'Šála zůstává na další mrazivé dny.' : 'Dečka hřeje.'}`;
            deps.showToast(text);
        };
        // Učení (oddíly 22 a 128): vlastní otázka ze sady nest-uceni-otazky.js, okno se otevře rovnou s ní (bez sítě, bez čekání).
        // Správně = potřeba splněná, tvor si větu zapamatuje (Nest.learn) a občas ji řekne v bublině; špatně = bez trestu, jiná otázka.
        // Položené otázky si pamatuje úložiště (UceniUi.MEMORY_KEY), tvor doma i sovy v lese berou z jedné paměti
        const nextQuestion = (sp) => {
            const { q, memory } = UceniUi.next(UceniUi.readMemory(deps.readJson), sp);
            deps.writeJson(UceniUi.MEMORY_KEY, memory);
            return q;
        };
        // K čemu otázka je (oddíl 22): jedna krátká věta pod otázkou, jen než hráč odpoví. Mládě doma dostane peříčka (Nest.EXTRA_NEEDS),
        // dospělý v lese jen Moudrost a větu
        const rewardLine = (forest) => (forest ? 'Za správnou odpověď: Moudrost a věta, kterou si zapamatuje.'
            : `Za správnou odpověď: ${plural(Nest.EXTRA_NEEDS.uceni.feathers, 'peříčko', 'peříčka', 'peříček')}, Moudrost a věta, kterou bude občas říkat.`);
        const learnBody = (q, v, picked = -1, forest = false) => {
            const answered = picked >= 0;
            const right = answered && q.choices[picked].correct;
            const choice = (ch, i) => {
                const tone = !answered ? 'hn-learn-choice' : ch.correct ? 'hn-learn-right' : i === picked ? 'hn-learn-wrong' : 'hn-learn-choice opacity-60';
                return `<button type="button" data-learn-choice="${i}" ${answered ? 'disabled' : ''} class="${tone} flex min-h-[2.75rem] w-full items-center gap-2 rounded-2xl px-3 py-1.5 text-left text-[14px] font-black leading-tight">${answered && ch.correct ? '<i data-lucide="check" class="h-4 w-4 shrink-0"></i>' : answered && i === picked ? '<i data-lucide="x" class="h-4 w-4 shrink-0"></i>' : ''}<span class="min-w-0 flex-1 wrap-anywhere">${esc(ch.label)}</span></button>`;
            };
            const who = v ? v.name : 'Sovička';
            return `
                <p class="hn-ink-2 text-[12.5px] font-bold leading-snug">${esc(`${who} se chce něco naučit. Pomůžeš ${fem(v && v.c, 'jí', 'mu')}?`)}</p>
                <p data-learn-q class="text-[15px] font-black leading-snug text-slate-800 dark:text-slate-100">${esc(q.title)}</p>
                ${answered ? '' : `<p data-learn-reward class="hn-ink-2 flex items-center gap-1.5 text-[11.5px] font-bold leading-tight"><i data-lucide="sparkles" class="h-3.5 w-3.5 shrink-0"></i><span class="min-w-0 flex-1">${esc(rewardLine(forest))}</span></p>`}
                <div class="flex flex-col gap-1.5">${q.choices.map(choice).join('')}</div>
                ${!answered ? '' : right
                    ? `<p data-learn-done class="hn-moss-text text-[13px] font-bold leading-snug">${esc(`Správně! ${who} si ${fem(v && v.c, 'zapamatovala', 'zapamatoval')}: ${q.fact}`)}</p><button type="button" data-close class="${BTN} w-full">Hotovo</button>`
                    : `<p data-learn-miss class="text-[13px] font-bold leading-snug text-slate-600 dark:text-slate-300">Nevadí, učení je zkoušení. Zkusíme jinou otázku?</p><button type="button" data-learn-next class="${BTN} w-full">Jiná otázka</button>`}`;
        };
        // forestId: dospělý tvor v Sovím lese (oddíly 26 a 47): stejná otázka, správně = kousek pírka Moudrosti (Nest.learnWisdom)
        const openLearn = (forestId = '') => {
            const state = load();
            const who = () => forestId || hereId(load());
            const id = forestId || hereId(state);
            const v = id ? Nest.creatureView(state, id, today()) : null;
            if (forestId) {
                if (!v || !Nest.wisdomReady(state, forestId, today())) { deps.showToast('Na dnes už hotovo. Další otázka zítra.'); return; }
            } else if (!v || !v.extras.some(extra => extra.id === 'uceni' && !extra.today)) { deps.showToast('Na dnes už hotovo. Další otázka za pár dní.'); return; }
            const body = (picked = -1) => learnBody(q, Nest.creatureView(load(), who(), today()), picked, Boolean(forestId));
            let q = nextQuestion(v.c.sp);
            const overlay = dialog('Učení', `<div data-nest-learn class="flex flex-col gap-2.5">${body()}</div>`, (event) => {
                const box = overlay && overlay.querySelector('[data-nest-learn]');
                if (!box) return;
                if (event.target.closest('[data-learn-next]')) { q = nextQuestion(v.c.sp); box.innerHTML = body(); deps.renderIcons(box); return; }
                const pick = event.target.closest('[data-learn-choice]');
                if (!pick) return;
                const index = Number(pick.dataset.learnChoice);
                box.innerHTML = body(index);
                deps.renderIcons(box);
                if (deps.learned) deps.learned(q.topic, Boolean(q.choices[index].correct));
                if (!q.choices[index].correct) { sound('nestPet'); return; }
                const before = load();
                if (forestId) {
                    const result = Nest.learnWisdom(before, forestId, today(), q.fact, now(), q.topic);
                    if (!result.ok) { deps.showToast(result.reason); return; }
                    save(result.state);
                    sound('pirka');
                    // Pod větu přibude řádek o Moudrosti (oddíl 47): nové pírko (a nová dovednost parťáka), dárek za učení, jinak kolik
                    // správných odpovědí zbývá do dalšího pírka
                    const c = result.state.c[forestId];
                    const was = Nest.learnView(before, forestId, today());
                    const w = Nest.learnView(result.state, forestId, today());
                    const g = result.gift || {};
                    const items = Object.keys(g.i || {}).map(item => Nest.ITEMS[item].name);
                    const gift = [g.f ? plural(g.f, 'peříčko', 'peříčka', 'peříček') : '', ...items].filter(Boolean).join(' a ');
                    const grew = w.m > was.m;
                    const ability = grew ? Nest.abilityLine(c.name || 'Sova', w.m) : '';
                    const growLine = grew ? `Moudrost má teď ${plural(w.m, 'pírko', 'pírka', 'pírek')}!${ability ? ` ${ability}` : ''}`
                        : w.left !== null ? `Moudrost roste. ${Skills.wisdomLine(c, { ...w, gift: null })}` : w.top ? 'Moudrost je plná.' : 'Víc pírek Moudrosti už nepřibude.';
                    const line = `${growLine}${gift ? ` Za učení ti ${fem(c, 'dala', 'dal')}: ${gift}.` : ''}`;
                    const done = box.querySelector('[data-learn-done]');
                    if (done) done.insertAdjacentHTML('afterend', `<p data-learn-wisdom="${w.m}" class="hn-ink flex items-center gap-1.5 text-[13px] font-black leading-snug">${Skills.pips(w.m, 'h-4 w-4', w.prog, 'Moudrost')}<span class="min-w-0 flex-1">${esc(line)}</span></p>`);
                    if (ctx.view === 'forest') render();
                    return;
                }
                const result = Nest.learn(before, today(), q.fact, now(), here(), q.topic);
                if (!result.ok) { deps.showToast(result.reason); return; }
                save(result.state);
                sound('pirka');
                if (ctx.invTab === 'uceni') ctx.invTab = '';
                ctx.justDone = 'uceni';
                render();
                ctx.justDone = '';
                react('pet');
                flyFeathers(Nest.balance(result.state).feathers - Nest.balance(before).feathers);
                sayLater(q.fact, 1600);
            });
        };
        // Bublina s naučenou větou nad tvorem (6,5 s, delší věta déle, jen prolnutí); při otevření Hnízda občas (SAY_CHANCE) a hned po naučení
        const SAY_CHANCE = 0.35;
        const SAY_LIFE = 6500;
        // who = jiný nadpis (svěření po dlouhém klepání, nest-hovor.js), box = scéna v Sovím lese
        const sayLater = (text, delay, { who = '', box = null, by = null } = {}) => {
            const place = here();
            setTimeout(() => {
                const wrap = box || root();
                // Jen když je hráč pořád u téhož tvora (Hnízdo, nebo krmítko); obrazovka se mezitím smí překreslit
                // (ani když ve scéně mluví Mudrlant, nest-bublina-ui.js)
                if (!wrap || !wrap.isConnected || (!box && (wrap.dataset.nestScreen !== place || here() !== place)) || !text || wrap.querySelector('[data-nest-bublina]')) return;
                const fx = wrap.querySelector('[data-nest-fx]');
                if (!fx) return;
                fx.querySelectorAll('[data-nest-say]').forEach(el => el.remove());
                // Bublina vlevo nahoře ve scéně, vpravo nechá místo cedulkám hnízd; spící tvor mumlá ze spaní (jiný nadpis, kurzíva)
                const asleep = !who && Boolean(wrap.querySelector('[data-nest-creature].hn-asleep'));
                const say = document.createElement('span');
                say.className = `hn-say pointer-events-none absolute${wrap.querySelector('[data-place-switch]') ? ' hn-say-side' : ''}${asleep ? ' hn-say-sleep' : ''}`;
                say.dataset.nestSay = asleep ? 'sleep' : '1';
                say.setAttribute('role', 'status');
                say.innerHTML = `<span class="hn-say-who block">${who || (asleep ? 'Ze spaní mumlá, co si pamatuje:' : 'Pamatuju si:')}</span><span class="hn-say-text block">${esc(text)}</span>`;
                // Pod štítky (nemoc, varování, hlídání) vlevo nahoře, ať je nic nezakryje
                const tags = wrap.querySelector('[data-nest-tags]');
                if (tags && tags.children.length) say.style.top = `${tags.getBoundingClientRect().bottom - fx.getBoundingClientRect().top + 6}px`;
                fx.appendChild(say);
                // Svěření: bublina u toho, kdo mluví, ať mu nezakryje hlavu: nad ním, a když se tam nevejde, pod ním (ocásek nahoru)
                const speaker = by && (by.isConnected ? by : wrap.querySelector('[data-nest-creature="owl"]'));
                if (speaker) {
                    const area = fx.getBoundingClientRect(), owl = speaker.getBoundingClientRect();
                    const w = say.offsetWidth, h = say.offsetHeight, mid = owl.left + owl.width / 2 - area.left;
                    const above = owl.top - area.top - h - 8, left = Math.max(8, Math.min(area.width - w - 8, mid - w / 2));
                    if (above < 6) say.classList.add('hn-say-pod');
                    // Dole nechá místo tlačítkům scény
                    say.style.setProperty('top', `${above < 6 ? Math.min(owl.bottom - area.top + 10, area.height - h - 62) : above}px`);
                    say.style.setProperty('left', `${left}px`);
                    say.style.setProperty('--hn-say-tail', `${Math.max(16, Math.min(w - 16, mid - left))}px`);
                }
                // Delší věta zůstane déle (asi 60 ms na znak), ať se dá v klidu dočíst; prolnutí trvá stejně dlouho (--hn-say-life)
                const life = Math.max(SAY_LIFE, 2500 + text.length * 60);
                say.style.setProperty('--hn-say-life', `${life}ms`);
                setTimeout(() => say.remove(), life);
            }, delay);
        };
        const maybeSay = () => {
            const state = load();
            const id = hereId(state);
            const c = id ? state.c[id] : null;
            const facts = Nest.learnedFacts(c);
            if (!facts.length || Nest.activeSit(state, today()) || Math.random() > SAY_CHANCE) return;
            sayLater(facts[Math.floor(Math.random() * facts.length)], 2400);
        };
        // Bublina „Podrž na mně prst.“ nad vylíhnutým tvorem v hnízdě (nest-talent-ui.js): jen ze začátku, nejvýš jednou denně,
        // nejvýš 3 dny a nikdy po prvním mazlení podržením; s vypnutými tipy Mudrlanta ne. Vrací true, když se ukáže.
        const PET_TIP_DELAY = 1100;
        const PET_TIP_LIFE = 4200;
        const maybePetTip = () => {
            const tips = deps.readJson('mudrlant.tips');
            if (tips && tips.off) return false;
            const raw = deps.readJson(TalentUi.PET_TIP_KEY);
            if (!TalentUi.petTipDue(raw, today())) return false;
            const state = load();
            const id = hereId(state);
            const c = id ? state.c[id] : null;
            if (!c || !c.hatched || Nest.activeSit(state, today())) return false;
            const place = here();
            setTimeout(() => {
                const wrap = root();
                const target = wrap && wrap.dataset.nestScreen === place && here() === place ? wrap.querySelector('[data-nest-creature="owl"]') : null;
                const a = target && !target.classList.contains('hn-asleep') ? where(target) : null;
                if (!a || !TalentUi.petTipDue(deps.readJson(TalentUi.PET_TIP_KEY), today())) return;
                deps.writeJson(TalentUi.PET_TIP_KEY, TalentUi.petTipShown(deps.readJson(TalentUi.PET_TIP_KEY), today()));
                bubble(a, TalentUi.PET_TIP_TEXT, 0, PET_TIP_LIFE);
                const last = a.fx.querySelector('[data-pet-fx="bublina"]:last-child');
                if (last) last.dataset.petTip = '1';
            }, PET_TIP_DELAY);
            return true;
        };

        // Reakce na péči (src/input.css .hn-do-*, efekty v [data-nest-fx]): krmení (předmět přiletí, sova se nakloní a zobe, padají
        // drobky), koupel (bublinky, otřepání, odletí kapky), hra (klubíčko se kutálí, peříčko či zvoneček se houpe, sova pokukuje a
        // poskočí), uspání (lampička zhasne, sova přivře oči, stoupají z, scéna ztmavne), teplo (záře a vlnky tepla), lék (zelené jiskry
        // a úleva), pohlazení (srdíčka a šťastné oči). Při „omezit pohyb“ se efekty jen prolnou (bez letu a skákání).
        const FX_TIME = { feed: 2300, bath: 2500, play: 2600, sleep: 3600, warm: 2300, cure: 2300, boost: 1900, pet: 1600, drink: 2200, sweep: 2200, snow: 2200 };
        const many = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('');
        const fxHtml = (kind, itemId) => {
            const art = (id, cls) => img(Nest.itemArt(id), `${cls} object-contain`);
            let box = '';
            if (kind === 'feed') box = `<span class="hn-fx-item hn-feed-item absolute">${art(itemId || 'brouci', 'h-full w-full')}</span>${many(7, i => `<span class="hn-crumb hn-c${i} absolute"></span>`)}`;
            else if (kind === 'bath') box = `${itemId ? `<span class="hn-fx-item hn-bath-item absolute">${art(itemId, 'h-full w-full')}</span>` : ''}${many(9, i => `<span class="hn-bubble hn-c${i} absolute"></span>`)}${many(8, i => `<span class="hn-drop hn-c${i} absolute"></span>`)}`;
            else if (kind === 'play') box = itemId === 'klubicko' ? `<span class="hn-fx-item hn-roll absolute">${art(itemId, 'h-full w-full')}</span>` : `<span class="hn-swing absolute"><span class="hn-string absolute"></span>${art(itemId, 'hn-swing-item absolute')}</span>`;
            else if (kind === 'sleep') box = `${itemId && itemId !== 'lampicka' ? `<span class="hn-fx-item hn-pillow absolute">${art(itemId, 'h-full w-full')}</span>` : ''}<span class="hn-lamp absolute"><span class="hn-lamp-glow absolute"></span>${art('lampicka', 'relative h-full w-full')}</span>${many(3, i => `<span class="hn-z hn-c${i} absolute font-black">z</span>`)}`;
            else if (kind === 'warm') box = `<span class="hn-warm absolute"></span>${many(4, i => `<span class="hn-heat hn-c${i} absolute"></span>`)}${itemId ? `<span class="hn-fx-item hn-pop-item absolute">${art(itemId, 'h-full w-full')}</span>` : ''}`;
            else if (kind === 'cure') box = `${itemId ? `<span class="hn-fx-item hn-pop-item absolute">${art(itemId, 'h-full w-full')}</span>` : ''}${many(9, i => `<span class="hn-heal hn-c${i} absolute">✚</span>`)}`;
            // Oddíl 22: napití (kapky vody stoupají k zobáku); úklid kreslí nest-neporadek-ui.js play
            else if (kind === 'drink') box = many(8, i => `<span class="hn-drop hn-sip hn-c${i} absolute"></span>`);
            // Odhrnutý sníh z ledu (zima pod vodou, nest-skupiny.js): lopatka nad tvorem a odlétající vločky
            else if (kind === 'snow') box = `<span class="hn-fx-item hn-pop-item absolute">${img(`${ART}/predmet-lopatka.webp`, 'h-full w-full object-contain')}</span>${many(7, i => `<span class="hn-glint hn-flake hn-c${i} absolute">❄</span>`)}`;
            else if (kind === 'boost') box = `${itemId ? `<span class="hn-fx-item hn-pop-item absolute">${art(itemId, 'h-full w-full')}</span>` : ''}${many(7, i => `<span class="hn-glint hn-c${i} absolute">✦</span>`)}`;
            return box;
        };
        // Srdíčka (pohlazení, hra) a zelené jiskry (lék): měkký shluk těsně nad hlavou té sovy, na kterou se klepnulo (v hnízdě i v lese).
        // Hlava: obrázek sovy sahá od 10 % do 89 % výšky boxu, nohy drží 88 % a velikost fáze (--hn-scale) se měří od nohou.
        // Každé srdíčko má náhodný posun, natočení a zpoždění (CSS proměnné přes CSSOM, CSP bez inline stylů); při „omezit pohyb“
        // stojí shluk na místě a jen se prolne (src/input.css .hn-hearts).
        let heartSeq = 0;
        const heartSvg = () => {
            const id = `hn-hg${++heartSeq}`;
            return `<svg viewBox="0 0 32 30" aria-hidden="true" focusable="false" class="block h-full w-full"><defs><linearGradient id="${id}" x1="0.15" y1="0" x2="0.55" y2="1"><stop offset="0" stop-color="#ffc2d6"/><stop offset="0.5" stop-color="#ff6b96"/><stop offset="1" stop-color="#d4245c"/></linearGradient></defs><path d="M16 28.6C14.5 27.3 2 19.7 2 10.5 2 5.9 5.4 2.6 9.6 2.6c2.7 0 4.9 1.4 6.4 3.6 1.5-2.2 3.7-3.6 6.4-3.6 4.2 0 7.6 3.3 7.6 7.9 0 9.2-12.5 16.8-14 18.1z" fill="url(#${id})" stroke="#a3123f" stroke-opacity="0.35" stroke-width="1"/><ellipse cx="9.4" cy="8.8" rx="4.3" ry="2.5" transform="rotate(-32 9.4 8.8)" fill="#fff" fill-opacity="0.78"/><circle cx="14.1" cy="6.2" r="1.15" fill="#fff" fill-opacity="0.85"/><path d="M22.5 22.5c2.6-2.3 4.6-4.9 5.6-7.6" fill="none" stroke="#fff" stroke-opacity="0.28" stroke-width="1.6" stroke-linecap="round"/></svg>`;
        };
        const HEART_LIFE = 2700;
        // Tvor posazený níž (hn-sink-<n>, fénix) nebo do strany (hn-dx-<n>, doleva hn-dx-m<n>, raptor): hlava je o tolik níž či vedle,
        // efekty u hlavy taky (podíl boxu tvora)
        const sinkIn = (target) => { const el = target && target.querySelector('.hn-live'); const m = el && /\bhn-sink-(\d+)/.exec(el.className); return m ? Number(m[1]) / 100 : 0; };
        const dxIn = (target) => { const el = target && target.querySelector('.hn-live'); const m = el && /\bhn-dx-(m?)(\d+)/.exec(el.className); return m ? (m[1] ? -1 : 1) * Number(m[2]) / 100 : 0; };
        const burst = (fx, target, kind) => {
            if (!fx || !target || typeof document === 'undefined') return;
            const box = fx.getBoundingClientRect();
            const rect = target.getBoundingClientRect();
            const scaleEl = target.querySelector('[data-scale]');
            const scale = scaleEl ? Number(scaleEl.dataset.scale) || 1 : 1;
            const size = Math.max(15, Math.min(30, rect.width * scale * 0.17));
            const wrap = document.createElement('span');
            wrap.className = 'hn-hearts pointer-events-none absolute';
            wrap.setAttribute('aria-hidden', 'true');
            wrap.dataset.hearts = kind;
            wrap.style.left = `${rect.left - box.left + rect.width * (0.5 + dxIn(target) * scale)}px`;
            wrap.style.top = `${rect.top - box.top + rect.height * (0.88 - 0.8 * scale + sinkIn(target) * scale) - size * 0.15}px`;
            wrap.style.setProperty('--hs', `${size}px`);
            const heal = kind === 'cure';
            // Radost (víc klepnutí za sebou): větší shluk, srdíčka výš a víc do stran
            const joy = kind === 'joy';
            const count = heal ? 6 : joy ? 8 : 5;
            const r = () => Math.random();
            for (let i = 0; i < count; i++) {
                const el = document.createElement('span');
                el.className = heal ? 'hn-heal2' : 'hn-heart2';
                // Střídavě vlevo a vpravo od středu, menší vedlejší srdíčka, první největší uprostřed
                const side = i === 0 ? 0 : (i % 2 ? -1 : 1) * (0.35 + (joy ? 0.32 : 0.25) * Math.ceil(i / 2) + r() * 0.2);
                const k = i === 0 ? (joy ? 1.3 : 1.1) : (joy ? 0.7 : 0.62) + r() * 0.3;
                el.style.setProperty('--hk', k.toFixed(2));
                el.style.setProperty('--hx0', `${(side * size).toFixed(1)}px`);
                el.style.setProperty('--hy0', `${(-(i % 3) * size * 0.32).toFixed(1)}px`);
                el.style.setProperty('--hx1', `${((side + (r() - 0.5) * 1.2) * size).toFixed(1)}px`);
                el.style.setProperty('--hrise', `${(-((joy ? 3.2 : 2.6) + r() * 1.3) * size).toFixed(1)}px`);
                el.style.setProperty('--hr0', `${((r() - 0.5) * 30).toFixed(0)}deg`);
                el.style.setProperty('--hr1', `${((r() - 0.5) * 36).toFixed(0)}deg`);
                el.style.setProperty('--hd', `${(i * (joy ? 0.08 : 0.13) + r() * 0.06).toFixed(2)}s`);
                el.innerHTML = heal ? '<span>✦</span>' : `<span>${heartSvg()}</span>`;
                wrap.appendChild(el);
            }
            if (!heal) {
                // Drobné jiskřičky mezi srdíčky
                for (let i = 0; i < (joy ? 4 : 2); i++) {
                    const el = document.createElement('span');
                    el.className = 'hn-spark2';
                    el.textContent = '✦';
                    el.style.setProperty('--hx0', `${((i % 2 ? 0.9 : -1.0) * (1 + (i >> 1) * 0.6) * size).toFixed(1)}px`);
                    el.style.setProperty('--hy0', `${(-(0.9 + (i % 2) * 0.7 + (i >> 1) * 0.5) * size).toFixed(1)}px`);
                    el.style.setProperty('--hd', `${(0.25 + i * 0.3).toFixed(2)}s`);
                    wrap.appendChild(el);
                }
            }
            addFx(fx, wrap, HEART_LIFE);
            petting(fx, HEART_LIFE - 400);
        };
        // Skupiny efektů (srdíčka, noty, bublina…) v jedné vrstvě: nejvýš FX_MAX naráz (nejstarší zmizí), každá se po době života sama
        // odstraní, takže ani rychlé klepání nenahromadí uzly
        const FX_MAX = 4;
        const addFx = (fx, wrap, life) => {
            const old = fx.querySelectorAll(':scope > .hn-hearts, :scope > .hn-petfx');
            for (let i = 0; i <= old.length - FX_MAX; i++) old[i].remove();
            fx.appendChild(wrap);
            setTimeout(() => wrap.remove(), life);
        };
        // „z z z“ spící sovy na chvíli zmizí, ať se s efekty nepřekrývá
        const petting = (fx, ms) => {
            const stage = fx.closest('[data-nest-stage], [data-forest-box]');
            if (stage) { stage.classList.add('hn-petting'); clearTimeout(stage.hnPet); stage.hnPet = setTimeout(() => stage.classList.remove('hn-petting'), ms); }
        };
        const react = (kind = 'pet', itemId = null) => {
            const wrap = root();
            const fx = wrap && wrap.querySelector('[data-nest-fx]');
            const target = wrap && wrap.querySelector('[data-nest-creature], [data-action="nest-owl"].hn-picked');
            if (target) {
                target.classList.remove('hn-react', ...Object.keys(FX_TIME).map(k => `hn-do-${k}`));
                void target.offsetWidth;
                target.classList.add('hn-react', `hn-do-${kind}`);
                clearTimeout(target.hnTimer);
                target.hnTimer = setTimeout(() => target.classList.remove(`hn-do-${kind}`), FX_TIME[kind] || 1600);
            }
            const dim = wrap && wrap.querySelector('[data-nest-dim]');
            if (dim && kind === 'sleep') { dim.classList.remove('hn-dim-on'); void dim.offsetWidth; dim.classList.add('hn-dim-on'); }
            if (!fx) return;
            const boxHtml = fxHtml(kind, itemId);
            const scale = target && target.querySelector('[data-scale]');
            const clear = () => fx.querySelectorAll(':scope > :not(.hn-hearts):not(.hn-petfx):not(.hn-say)').forEach(el => el.remove());
            clear();
            if (target && target.dataset.nestCreature && boxHtml) fx.insertAdjacentHTML('beforeend', `<span class="hn-fxbox hn-fx-${kind} absolute left-1/2 top-[5.4%] h-[62%] -translate-x-1/2" data-scale="${scale ? scale.dataset.scale : 1}">${boxHtml}</span>`);
            fx.querySelectorAll('[data-scale]').forEach(el => el.style.setProperty('--hn-scale', el.dataset.scale));
            if (kind === 'pet' || kind === 'play' || kind === 'cure') burst(fx, target, kind);
            clearTimeout(fx.hnTimer);
            fx.hnTimer = setTimeout(() => { if (fx.isConnected) clear(); }, (FX_TIME[kind] || 1600) + 100);
        };
        // ----- Pohlazení sovy (v hnízdě i v Sovím lese): stupňující se a pestré reakce podle Nest.petReaction -----
        // Každá sova má vlastní počítadlo klepnutí za sebou (Nest.petCombo, zapomene se po PET_DECAY). Pohyb je na vlastní vrstvě .hn-pet
        // (Web Animations jen s transform, nová reakce plynule navazuje na rozběhnutou), oči jsou vrstvy přes tělo (šťastné, zavřené,
        // velké, pootevřené jedno oko) a efekty (noty, jiskry, bublina, pírko, obláček) jsou malé SVG a text ve vrstvě [data-nest-fx]
        // nad hlavou té sovy. Velikost efektů podle velikosti fáze. Při „omezit pohyb“ se nic nehýbe: oči, bubliny a efekty se jen
        // prolnou na místě. Protřepání křídel (flap) prohodí masku scény za masku se zvednutými křídly a přepne vrstvu křídel.
        const combos = new Map(); // id sovy → { n, at }
        const lastPet = new Map(); // id sovy → poslední reakce (stejná se hned neopakuje)
        const HOLD_MS = 520;
        const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
        // Kdy hráč opravdu klepl (čas dotyku, event.timeStamp). Pomalý telefon klepnutí zpracuje i o vteřinu později, takže rychlost
        // klepání se nesmí měřit časem zpracování
        let tappedAt = 0;
        const tapMs = () => tappedAt || nowMs();
        const petImg = (cutEl, src, cls) => {
            const el = document.createElement('img');
            el.src = src;
            el.alt = '';
            el.draggable = false;
            el.className = `${cls} absolute inset-0 h-full w-full object-contain`;
            cutEl.insertBefore(el, cutEl.querySelector(':scope > .hn-shade'));
            return el;
        };
        // Vrstvy očí pro reakce: přidají se až při prvním pohlazení té sovy (první reakce jsou vždy srdíčka, než jsou potřeba, načtou se)
        const prepOwl = (cutEl) => {
            if (!cutEl || cutEl.dataset.prep || typeof document === 'undefined') return;
            cutEl.dataset.prep = '1';
            const [sp, phase] = cutEl.dataset.owl.split('|');
            petImg(cutEl, Nest.owlArt(sp, Number(phase), 'zavrene'), 'hn-pe-closed');
            petImg(cutEl, Nest.owlArt(sp, Number(phase), 'velke'), 'hn-pe-big');
            // Spící: pootevřené jedno oko je vrstva jen s tím okem (scripts/hnizdo-art.py one_eye), druhé zavřené oko zůstane celé
            if (cutEl.closest('.hn-asleep')) petImg(cutEl, Nest.owlArt(sp, Number(phase), 'mrk'), 'hn-pe-wink');
        };
        // Křídla (fáze 2–5): vrstva křídel a maska scény se načtou chvíli po vykreslení; protřepat se dá, až jsou obě dekódované
        // (maska, která se ještě nenačetla, by sovu na okamžik skryla)
        const prepWings = (cutEl) => {
            if (!cutEl || !cutEl.isConnected || !cutEl.dataset.cutWings || cutEl.querySelector('.hn-wings') || typeof Image === 'undefined') return;
            const [sp, phase] = cutEl.dataset.owl.split('|');
            const wings = petImg(cutEl, Nest.wingArt(sp, Number(phase)), 'hn-wings');
            // Maska s křídly je už teď na (neviditelné) vrstvě křídel: prohlížeč ji načte jako obrázek CSS, takže při první výměně
            // masky scény sova ani na snímek nezmizí (maska, která se ještě načítá, by ji skryla)
            wings.style.setProperty('--hn-wing-mask', `url("${cutEl.dataset.cutWings}")`);
            const mask = new Image();
            mask.src = cutEl.dataset.cutWings;
            cutEl.hnWingMask = mask;
            const ready = (el) => (el.decode ? el.decode() : Promise.resolve());
            const frame = () => new Promise(done => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => requestAnimationFrame(done)) : done()));
            Promise.all([ready(wings), ready(mask)]).then(frame).then(() => { wings.dataset.ready = '1'; }).catch(() => {});
        };
        // Protřepání křídel: dvakrát zvednout a složit. Snímek s křídly se střídá s tělem natvrdo (jako kreslená animace) a ve stejném
        // okamžiku se vymění maska scény (obě animace mají stejný průběh, takže se nikdy nerozejdou): průsvitné prolínání by mimo
        // obrys těla ukázalo světlo scény bez peří. Pohyb těla (přikrčení, zavrtění) dodá volající. Bez pohybu se křídla nezvedají.
        const FLAP = [[0.06, 1], [0.36, 0], [0.5, 1], [0.86, 0]];
        const flap = (cutEl, ms = 680) => {
            const wings = cutEl && cutEl.querySelector('.hn-wings');
            if (calm() || !wings || wings.dataset.ready !== '1' || !wings.animate || (wings.hnFlap && wings.hnFlap.playState === 'running')) return false;
            const masks = [`url("${cutEl.dataset.cut}")`, `url("${cutEl.dataset.cutWings}")`];
            const frames = (value) => {
                const list = [{ offset: 0, ...value(0) }];
                let up = 0;
                for (const [offset, next] of FLAP) { list.push({ offset, ...value(up) }, { offset, ...value(next) }); up = next; }
                list.push({ offset: 1, ...value(0) });
                return list;
            };
            const timing = { duration: ms, easing: 'linear' };
            // visibility (ne opacity): opacity běží na vlákně kompozitoru, výměna masky na hlavním vlákně; při zatíženém telefonu se
            // rozešly o snímek a pod zvednutými křídly problesklo světlo scény. Obě vlastnosti teď mění jeden přepočet stylu.
            wings.hnFlap = wings.animate(frames(on => ({ visibility: on ? 'visible' : 'hidden' })), { ...timing, id: 'hnWings' });
            cutEl.animate(frames(on => ({ maskImage: masks[on], webkitMaskImage: masks[on] })), { ...timing, id: 'hnWings-maska' });
            return true;
        };
        // Animace s plynulým navázáním: nová začne z právě vykreslené hodnoty (transform nebo opacity) a předchozí se zruší
        const run = (el, prop, frames, duration, { easing = 'ease-out', delay = 0, name = 'pet' } = {}) => {
            if (!el || !el.animate) return null;
            const from = getComputedStyle(el)[prop];
            if (el.hnPetAnim) { try { el.hnPetAnim.cancel(); } catch (e) { /* už doběhla */ } }
            const list = frames.map((f, i) => (i === 0 ? { ...f, [prop]: from === 'none' && prop === 'transform' ? 'none' : from } : f));
            const anim = el.animate(list, { duration, easing, delay, fill: 'backwards', id: `hnPet-${name}` });
            el.hnPetAnim = anim;
            return anim;
        };
        // Pohyb celé sovy (jen bez „omezit pohyb“); keyframes jako transform (počátek 50 % 88 % = u nohou)
        const move = (o, name, frames, duration, easing) => {
            if (calm()) return;
            run(o.pet, 'transform', [{ transform: 'none' }, ...frames.map(([offset, transform]) => ({ offset, transform })), { transform: 'none' }], duration, { easing, name });
        };
        // Oči: vrstva se prolne, chvíli zůstane a zase zmizí (i při „omezit pohyb“)
        const eyes = (el, hold, delay = 0, name = 'oci') => {
            if (!el) return;
            const total = hold + 340;
            run(el, 'opacity', [{ opacity: 0 }, { opacity: 1, offset: 120 / total }, { opacity: 1, offset: (120 + hold) / total }, { opacity: 0 }], total, { easing: 'linear', delay, name });
        };
        // Stín u nohou se při poskoku zmenší
        const shadowHop = (o, duration, lift = 0.7) => {
            if (calm() || !o.shadow || !o.shadow.animate) return;
            o.shadow.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `scale(${lift})`, opacity: 0.55, offset: 0.45 }, { transform: 'scale(1)', opacity: 1 }], { duration, easing: 'ease-in-out', id: 'hnPet-stin' });
        };
        // Kde je sova ve vrstvě efektů: střed, temeno, zobák, velikost efektů a strana pro bublinu (k bližšímu okraji ne)
        const where = (target) => {
            const stage = target.closest('[data-nest-stage], [data-forest-box]');
            const fx = stage && stage.querySelector('[data-nest-fx]');
            if (!fx) return null;
            const box = fx.getBoundingClientRect();
            const rect = target.getBoundingClientRect();
            const scaleEl = target.querySelector('[data-scale]');
            const scale = scaleEl ? Number(scaleEl.dataset.scale) || 1 : 1;
            const size = Math.max(14, Math.min(30, rect.width * scale * 0.17));
            const x = rect.left - box.left + rect.width * (0.5 + dxIn(target) * scale);
            return {
                fx, size, x, head: rect.top - box.top + rect.height * (0.88 - 0.8 * scale + sinkIn(target) * scale), owlH: rect.height * 0.78 * scale, owlW: rect.width * scale,
                // V hnízdě a krmítku vždy vlevo: vpravo nahoře je cedulka Krmítko / Hnízdo, bublina by se schovala za ni
                side: stage.matches('[data-nest-stage]') || x > box.width * 0.56 ? -1 : 1
            };
        };
        const SVG = {
            note: (a) => `<svg viewBox="0 0 24 28" aria-hidden="true" class="block h-full w-full"><path d="M9 4.5 21 1.5v17.2a4.3 3.6 0 1 1-2.4-3.2V7.2L11.4 9v12.7A4.3 3.6 0 1 1 9 18.5Z" fill="${a}" stroke="#3b1d2a" stroke-opacity="0.35" stroke-width="0.8"/></svg>`,
            star: (c) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="block h-full w-full"><path d="M12 1.5l2.6 7.1 7.6.3-6 4.7 2.1 7.3L12 16.7l-6.3 4.2 2.1-7.3-6-4.7 7.6-.3z" fill="${c}" stroke="#7a4a00" stroke-opacity="0.35" stroke-width="0.8"/></svg>`,
            swirl: () => '<svg viewBox="0 0 32 32" aria-hidden="true" class="block h-full w-full"><path d="M16 16.5c0-1.6 2.6-1.5 2.6.3 0 2.4-3.6 2.9-5 .6-1.8-2.9 1.4-6.2 4.6-5.3 4 1.1 4.7 6.6 1.7 9.2-3.6 3.2-9.8 1.6-10.9-3.2C7.8 12.4 12.6 7.4 18 8c6 .7 9 7.3 6.3 12.4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M16 16.5c0-1.6 2.6-1.5 2.6.3 0 2.4-3.6 2.9-5 .6-1.8-2.9 1.4-6.2 4.6-5.3 4 1.1 4.7 6.6 1.7 9.2-3.6 3.2-9.8 1.6-10.9-3.2C7.8 12.4 12.6 7.4 18 8c6 .7 9 7.3 6.3 12.4" fill="none" stroke="#8b5cf6" stroke-width="1.1" stroke-linecap="round"/></svg>',
            puff: () => '<svg viewBox="0 0 32 22" aria-hidden="true" class="block h-full w-full"><path d="M8 20.5a6 6 0 0 1-1.3-11.9A7.5 7.5 0 0 1 21 6.2a6.2 6.2 0 0 1 3.4 11.9 4 4 0 0 1-3.4 2.4Z" fill="#fff" fill-opacity="0.92" stroke="#94a3b8" stroke-opacity="0.6" stroke-width="1"/></svg>',
            feather: () => '<svg viewBox="0 0 20 34" aria-hidden="true" class="block h-full w-full"><path d="M10 1.5c5.6 4.6 7.2 12.4 4.4 19.6-1.3 3.4-3 5.6-4.4 6.8-1.4-1.2-3.1-3.4-4.4-6.8C2.8 13.9 4.4 6.1 10 1.5Z" fill="#f5ead6" stroke="#8a5a3b" stroke-width="1.1"/><path d="M10 4.5v28" stroke="#8a5a3b" stroke-width="1.1" stroke-linecap="round"/><path d="M10 12 6.8 9.4M10 17l-3.6-2.8M10 12l3.2-2.6M10 17l3.6-2.8M10 22l-2.8-2.2M10 22l2.8-2.2" stroke="#c9a27a" stroke-width="0.9" stroke-linecap="round"/></svg>',
            fluff: () => '<svg viewBox="0 0 12 12" aria-hidden="true" class="block h-full w-full"><circle cx="6" cy="6" r="4.6" fill="#fff8ec" fill-opacity="0.95" stroke="#c9a27a" stroke-opacity="0.6"/></svg>'
        };
        const NOTE_COLORS = ['#ffd166', '#8ecae6', '#f4a3c4', '#b5e48c'];
        const STAR_COLORS = ['#ffe27a', '#fff3b8', '#ffd166'];
        // Skupina efektů u hlavy sovy; part = jeden efekt s pohybem (bez „omezit pohyb“ jen prolnutí na výchozím místě)
        const fxGroup = (a, kind, life) => {
            const wrap = document.createElement('span');
            wrap.className = 'hn-petfx pointer-events-none absolute';
            wrap.setAttribute('aria-hidden', 'true');
            wrap.dataset.petFx = kind;
            wrap.style.left = `${a.x}px`;
            wrap.style.top = `${a.head}px`;
            wrap.style.setProperty('--hs', `${a.size}px`);
            addFx(a.fx, wrap, life);
            petting(a.fx, life);
            return wrap;
        };
        // fit = prvek scény, uvnitř kterého musí efekt celý zůstat (bublina s textem): posune se dovnitř s okrajem FIT_PAD
        const FIT_PAD = 8;
        const part = (wrap, cls, html, [x, y], frames, duration, { delay = 0, easing = 'ease-out', text = '', fit = null } = {}) => {
            const el = document.createElement('span');
            el.className = `${cls} absolute`;
            if (text) { const inner = document.createElement('span'); inner.textContent = text; el.appendChild(inner); } else el.innerHTML = html;
            el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
            wrap.appendChild(el);
            if (fit && el.firstElementChild) {
                const box = fit.getBoundingClientRect();
                const r = el.firstElementChild.getBoundingClientRect();
                if (box.width && r.width) {
                    const dx = r.left < box.left + FIT_PAD ? box.left + FIT_PAD - r.left : r.right > box.right - FIT_PAD ? box.right - FIT_PAD - r.right : 0;
                    const dy = r.top < box.top + FIT_PAD ? box.top + FIT_PAD - r.top : 0;
                    x += dx; y += dy;
                    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
                }
            }
            if (!el.animate) return el;
            const at = (dx, dy, extra = '') => `translate(${(x + dx).toFixed(1)}px, ${(y + dy).toFixed(1)}px)${extra ? ` ${extra}` : ''}`;
            const still = calm();
            const list = still ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }]
                : frames.map(([offset, dx, dy, opacity, extra]) => ({ offset, transform: at(dx, dy, extra), opacity }));
            el.animate(list, { duration, delay, easing, fill: 'both', id: `hnPet-fx-${cls}` });
            return el;
        };
        // Bublina s krátkým textem („Hú!“, „Hmpf!“…) vedle hlavy, ke středu scény
        const bubble = (a, text, delay = 0, life = 1500) => {
            if (!text) return;
            const wrap = fxGroup(a, 'bublina', life + delay + 200);
            const x = a.side * (a.owlW * 0.36 + a.size * 0.4);
            const y = a.size * 0.5;
            // Třída hn-speech (ne hn-say: to je rámeček „Pamatuju si“ nahoře ve scéně a jeho pozadí by tu kreslilo prázdný obdélník);
            // bublina zůstane celá ve scéně, ocas míří k hlavě tvora
            const scene = a.fx.closest('[data-nest-stage], [data-forest-box]') || a.fx;
            part(wrap, `hn-speech${a.side < 0 ? ' hn-speech-l' : ''}`, '', [x, y], [[0, 0, 6, 0, 'scale(0.4)'], [0.14, 0, -2, 1, 'scale(1.1)'], [0.24, 0, 0, 1, 'scale(1)'], [0.8, 0, -2, 1, 'scale(1)'], [1, 0, -8, 0, 'scale(0.9)']], life, { delay, text, fit: scene, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' });
        };
        const notes = (a, count, life = 1800, spread = 1) => {
            const wrap = fxGroup(a, 'noty', life + 400);
            for (let i = 0; i < count; i++) {
                const side = (i % 2 ? 1 : -1) * (0.5 + 0.35 * i) * spread;
                const x = side * a.size;
                const rise = -(2.4 + Math.random()) * a.size;
                part(wrap, 'hn-note', SVG.note(NOTE_COLORS[i % NOTE_COLORS.length]), [x, -a.size * 0.2],
                    [[0, 0, 6, 0, 'scale(0.4) rotate(-12deg)'], [0.18, side * 2, rise * 0.25, 1, 'scale(1.05) rotate(10deg)'], [0.45, -side * 3, rise * 0.55, 1, 'scale(1) rotate(-10deg)'], [0.75, side * 4, rise * 0.8, 1, 'rotate(8deg)'], [1, side * 2, rise, 0, 'scale(0.8) rotate(-6deg)']],
                    life, { delay: i * 160, easing: 'ease-in-out' });
            }
        };
        const sparkles = (a, count, radius = 2.2, life = 900, y0 = 0.6) => {
            const wrap = fxGroup(a, 'jiskry', life + 300);
            for (let i = 0; i < count; i++) {
                const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
                const dx = Math.cos(ang) * radius * a.size;
                const dy = Math.sin(ang) * radius * a.size * 0.8;
                part(wrap, 'hn-twinkle', SVG.star(STAR_COLORS[i % STAR_COLORS.length]), [0, a.size * y0],
                    [[0, 0, 0, 0, 'scale(0.2)'], [0.3, dx * 0.6, dy * 0.6, 1, 'scale(1.1) rotate(40deg)'], [1, dx, dy, 0, 'scale(0.5) rotate(120deg)']], life, { delay: i * 30 });
            }
        };
        const fluffs = (a, count, life = 900) => {
            const wrap = fxGroup(a, 'chmyri', life + 300);
            for (let i = 0; i < count; i++) {
                const side = i % 2 ? 1 : -1;
                const y = a.owlH * (0.42 + 0.12 * (i >> 1));
                part(wrap, 'hn-fluff', SVG.fluff(), [side * a.owlW * 0.3, y],
                    [[0, 0, 0, 0, 'scale(0.4)'], [0.25, side * a.size * 0.6, -a.size * 0.2, 1, 'scale(1)'], [1, side * a.size * 1.4, a.size * 0.6, 0, 'scale(0.6)']], life, { delay: i * 50 });
            }
        };
        // Jednotlivé reakce (o = sova: pet, cut, oči, stín; a = poloha efektů)
        const PET = {
            srdicka: (o, a) => {
                burst(a.fx, o.target, 'pet');
                eyes(o.happy, 900);
                move(o, 'poskok', [[0.15, 'scale(1.07, 0.92)'], [0.42, 'translateY(-9%) scale(0.95, 1.06)'], [0.7, 'scale(1.05, 0.95)'], [0.86, 'scale(0.99, 1.01)']], 620, 'cubic-bezier(0.3, 0.7, 0.4, 1)');
                shadowHop(o, 620);
                return 'nestPet';
            },
            radost: (o, a) => {
                burst(a.fx, o.target, 'joy');
                eyes(o.happy, 1500);
                move(o, 'zavrteni', [[0.12, 'scale(1.06, 0.94)'], [0.26, 'rotate(-7deg) scale(0.98, 1.03)'], [0.42, 'rotate(7deg)'], [0.58, 'rotate(-5deg)'], [0.74, 'rotate(4deg) scale(1.02, 0.98)'], [0.88, 'rotate(-1deg)']], 1000, 'ease-in-out');
                return 'nestPet';
            },
            rozhled: (o, a) => {
                eyes(o.big, 1300, 100);
                bubble(a, o.r.bubble, 250, 1300);
                move(o, 'rozhled', [[0.18, 'rotate(-11deg)'], [0.42, 'rotate(-10deg)'], [0.58, 'rotate(12deg)'], [0.84, 'rotate(11deg)']], 1800, 'ease-in-out');
                return 'nestPet';
            },
            noty: (o, a) => {
                notes(a, 4);
                eyes(o.happy, 1500);
                move(o, 'pohupovani', [[0.2, 'rotate(-6deg) translateY(-2%)'], [0.4, 'rotate(6deg)'], [0.6, 'rotate(-6deg) translateY(-2%)'], [0.8, 'rotate(5deg)']], 1500, 'ease-in-out');
                return 'nestNotes';
            },
            piruet: (o, a) => {
                eyes(o.happy, 900);
                sparkles(a, 6, 2.2, 900, 1.2);
                move(o, 'piruetka', [[0.14, 'translateY(0) scale(1.08, 0.9)'], [0.3, 'translateY(-15%) scale(1, 1)'], [0.4, 'translateY(-17%) scale(-1, 1)'], [0.52, 'translateY(-17%) scale(-1, 1)'], [0.64, 'translateY(-14%) scale(1, 1)'], [0.78, 'translateY(0) scale(1.07, 0.92)'], [0.9, 'translateY(0) scale(0.99, 1.01)']], 950, 'ease-in-out');
                shadowHop(o, 900, 0.65);
                return 'nestPet';
            },
            hu: (o, a) => {
                bubble(a, o.r.bubble, 120, 1400);
                eyes(o.big, 700);
                move(o, 'nacepyreni', [[0.2, 'scale(1.13, 1.1)'], [0.34, 'scale(0.95, 0.97)'], [0.5, 'scale(1.06, 1.05)'], [0.7, 'scale(0.99)']], 900, 'ease-out');
                fluffs(a, 4);
                // Houká jen sova, ostatní tvorové zacvrlikají
                return Nest.isCreatureSp(o.sp) ? 'nestPet' : 'nestHoot';
            },
            kridla: (o, a) => {
                const wings = flap(o.cut);
                if (!wings) fluffs(a, 4);
                sparkles(a, 3, 1.8, 800, 1.6);
                eyes(o.happy, 800);
                move(o, 'protrepani', [[0.12, 'scale(1.06, 0.95)'], [0.3, 'rotate(-4deg) scale(1.03, 1.02)'], [0.5, 'rotate(4deg) scale(1.05, 0.97)'], [0.7, 'rotate(-2deg)'], [0.86, 'scale(1.01, 0.99)']], 680, 'ease-in-out');
                return 'nestPet';
            },
            tanec: (o, a) => {
                notes(a, 3, 1700, 1.3);
                eyes(o.happy, 1500);
                move(o, 'tanec', [[0.12, 'translate(-6%, -5%) rotate(-9deg)'], [0.25, 'translate(-6%, 0) rotate(-4deg) scale(1.04, 0.96)'], [0.38, 'translate(6%, -5%) rotate(9deg)'], [0.5, 'translate(6%, 0) rotate(4deg) scale(1.04, 0.96)'], [0.63, 'translate(-6%, -5%) rotate(-9deg)'], [0.76, 'translate(-4%, 0) scale(1.04, 0.96)'], [0.9, 'translateY(-6%) scale(0.97, 1.03)']], 1600, 'ease-in-out');
                shadowHop(o, 1600, 0.85);
                return 'nestNotes';
            },
            otravena: (o, a) => {
                eyes(o.big, 500);
                eyes(o.closed, 1000, 650, 'oci2');
                const wrap = fxGroup(a, 'motani', 1900);
                part(wrap, 'hn-swirl', SVG.swirl(), [0, -a.size * 0.6], [[0, 0, 0, 0, 'scale(0.3) rotate(0deg)'], [0.2, 0, 0, 1, 'scale(1) rotate(200deg)'], [0.7, 0, 0, 1, 'scale(1) rotate(560deg)'], [1, 0, -4, 0, 'scale(0.6) rotate(720deg)']], 1300, { easing: 'linear' });
                for (let i = 0; i < 3; i++) {
                    const steps = 8;
                    const frames = Array.from({ length: steps + 1 }, (_, k) => {
                        const ang = (k / steps) * Math.PI * 2 + (i * Math.PI * 2) / 3;
                        return [k / steps, Math.cos(ang) * a.size * 1.5, -a.size * 0.5 + Math.sin(ang) * a.size * 0.45, k === 0 || k === steps ? 0 : 1, `scale(${(0.7 + 0.3 * Math.sin(ang)).toFixed(2)})`];
                    });
                    part(wrap, 'hn-orbit', SVG.star(STAR_COLORS[i]), [0, 0], frames, 1300, { easing: 'linear' });
                }
                bubble(a, o.r.bubble, 500, 1200);
                const puffs = fxGroup(a, 'oblacek', 1500);
                for (let i = 0; i < 2; i++) part(puffs, 'hn-puff', SVG.puff(), [a.side * (0.2 + i * 0.3) * a.size, a.owlH * 0.28], [[0, 0, 0, 0, 'scale(0.4)'], [0.3, a.side * a.size * 0.6, -a.size * 0.2, 0.9, 'scale(1)'], [1, a.side * a.size * 1.4, -a.size * 0.5, 0, 'scale(1.3)']], 800, { delay: 550 + i * 90 });
                move(o, 'otraveni', [[0.06, 'rotate(-4deg)'], [0.12, 'rotate(4deg)'], [0.18, 'rotate(-3deg)'], [0.26, 'none'], [0.38, 'translateX(-3%) rotate(-10deg) scale(0.95, 1)'], [0.82, 'translateX(-3%) rotate(-10deg) scale(0.95, 1)']], 1900, 'ease-in-out');
                return 'nestHmpf';
            },
            mazleni: (o, a) => {
                eyes(o.closed, 2000);
                const wrap = fxGroup(a, 'vrneni', 2400);
                for (let i = 0; i < 3; i++) {
                    const x = (i - 1) * a.size * 0.9;
                    part(wrap, 'hn-purr', `<span>${heartSvg()}</span>`, [x, -a.size * (0.2 + (i % 2) * 0.4)], [[0, 0, 4, 0, 'scale(0.3)'], [0.2, 0, 0, 1, 'scale(0.9)'], [0.35, 0, -2, 1, 'scale(0.7)'], [0.5, 0, -4, 1, 'scale(0.95)'], [0.65, 0, -6, 1, 'scale(0.72)'], [1, 0, -16, 0, 'scale(0.6)']], 1900, { delay: i * 220, easing: 'ease-in-out' });
                }
                if (o.target.dataset.pers === 'ospala' || o.target.classList.contains('hn-asleep')) part(wrap, 'hn-zz', '', [a.side * a.size * 1.2, -a.size * 0.4], [[0, 0, 0, 0, 'scale(0.5)'], [0.3, 4, -8, 1, 'scale(1)'], [1, 12, -28, 0, 'scale(1.2)']], 1700, { delay: 500, text: 'z' });
                move(o, 'pritulni', [[0.25, 'rotate(4deg) scale(1.03, 0.97)'], [0.5, 'rotate(3deg) scale(1.02, 0.98)'], [0.75, 'rotate(4deg) scale(1.03, 0.97)']], 2200, 'ease-in-out');
                return 'nestPet';
            },
            rozespala: (o, a) => {
                if (o.wink) eyes(o.wink, 650, 150);
                bubble(a, o.r.bubble, 200, 1300);
                move(o, 'zavrteni-ve-spanku', [[0.3, 'scale(1.02, 0.98)'], [0.6, 'rotate(-2deg) scale(1.01, 0.99)']], 1100, 'ease-in-out');
                return 'nestMhm';
            },
            pirko: (o, a) => {
                eyes(o.big, 1100, 150);
                const wrap = fxGroup(a, 'pirko', 2800);
                const fall = a.owlH * 0.5;
                part(wrap, 'hn-feather', SVG.feather(), [a.side * a.owlW * 0.22, a.owlH * 0.45],
                    [[0, 0, 0, 0, 'rotate(-20deg) scale(0.6)'], [0.1, a.side * 6, -8, 1, 'rotate(10deg) scale(1)'], [0.3, -a.side * 10, fall * 0.3, 1, 'rotate(-30deg)'], [0.5, a.side * 12, fall * 0.55, 1, 'rotate(25deg)'], [0.7, -a.side * 8, fall * 0.8, 1, 'rotate(-20deg)'], [0.85, a.side * 4, fall * 0.95, 1, 'rotate(10deg)'], [1, a.side * 4, fall, 0, 'rotate(60deg) scale(0.9)']],
                    2500, { easing: 'ease-in-out' });
                move(o, 'leknuti', [[0.15, 'translateY(-5%) scale(0.96, 1.05)'], [0.35, 'scale(1.03, 0.97)'], [0.55, 'none']], 700, 'ease-out');
                return 'nestPet';
            },
            kychnuti: (o, a) => {
                eyes(o.closed, 420);
                bubble(a, o.r.bubble, 380, 1200);
                const wrap = fxGroup(a, 'kychnuti', 1600);
                for (let i = 0; i < 4; i++) {
                    const dx = (i - 1.5) * a.size * 0.7;
                    part(wrap, 'hn-puff hn-puff-s', SVG.puff(), [0, a.owlH * 0.26], [[0, 0, 0, 0, 'scale(0.3)'], [0.25, dx * 0.6, a.size * 0.3, 0.95, 'scale(0.8)'], [1, dx * 1.5, a.size * 0.9, 0, 'scale(1.3)']], 900, { delay: 380 + i * 40 });
                }
                move(o, 'kychnuti', [[0.3, 'translateY(1%) rotate(-3deg) scale(0.97, 1.05)'], [0.42, 'translateY(3%) rotate(5deg) scale(1.08, 0.9)'], [0.56, 'scale(0.98, 1.02)'], [0.7, 'scale(1.01, 0.99)']], 1000, 'ease-in-out');
                return 'nestSneeze';
            }
        };
        // Klepnutí (nebo podržení) na sovu: počítadlo, výběr reakce, provedení. Vrací reakci (pro testy a zvuk).
        const heard = new Map(), grump = new Map();
        const petOwl = (target, { hold = false } = {}) => {
            const cutEl = target && target.isConnected && target.querySelector('.hn-live');
            if (!cutEl || typeof document === 'undefined') return null;
            prepOwl(cutEl);
            prepWings(cutEl);
            const id = target.dataset.id || target.dataset.owlId || 'hnizdo';
            const t = hold ? nowMs() : tapMs();
            const combo = hold ? (combos.get(id) || { n: 0, at: t }) : Nest.petCombo(combos.get(id), t);
            combos.set(id, combo);
            const [look, phaseText] = cutEl.dataset.owl.split('|');
            // data-owl je vzhled (druh~barva), hlášky a zvuky patří druhu
            const sp = look.split('~')[0];
            const phase = Number(phaseText) || 1;
            // Smutná nebo nemocná sova se jen tiše raduje (srdíčka, šťastné oči), nerozjaří se ani neotráví
            const low = target.classList.contains('hn-low');
            const tv = String(target.dataset.traits || '').split(',').map(Number);
            const traits = tv.length === 4 && tv.every(n => n >= 1) ? Object.fromEntries(Nest.TRAITS.map((t, i) => [t, tv[i]])) : null;
            let r = Nest.petReaction({ n: low ? Math.min(combo.n, 2) : combo.n, hold, asleep: target.classList.contains('hn-asleep'), phase, sp, pers: target.dataset.pers || '', last: lastPet.get(id) || '', traits });
            // Co tvor říká (nest-hovor.js): pestřejší hlášky a po šestém otráveném klepnutí se svěří a zase zjihne
            if (!heard.has(id)) heard.set(id, []);
            if (r.id === 'hu' && r.bubble !== 'Mňam?') r.bubble = Hovor.call(Nest, sp, r.bubble, heard.get(id));
            grump.set(id, r.id === 'otravena' ? (grump.get(id) || 0) + 1 : 0);
            // (když ve scéně zrovna mluví Mudrlant, počká, až domluví)
            if (grump.get(id) >= Hovor.CONFIDE_AFTER && !(root() && root().querySelector('[data-nest-bublina]'))) {
                const told = Hovor.confide(Nest, sp, { pers: phase >= Nest.PERSONALITY_FROM ? target.dataset.pers || '' : '', seen: heard.get(id) });
                if (told) {
                    sayLater(told.text, 350, { who: told.who, box: target.closest('[data-forest-box]'), by: target });
                    r = { id: 'srdicka', tier: 1, bubble: '' };
                    grump.set(id, 0);
                    combos.set(id, { n: 1, at: t });
                }
            }
            // Moudrost 4–5: občas řekne naučenou větu (jen v hnízdě a krmítku, kde je bublina)
            if (r.say && target.dataset.nestCreature === 'owl') { const st = load(); const facts = Nest.learnedFacts(st.c[hereId(st)]); if (facts.length) sayLater(facts[Math.floor(Math.random() * facts.length)], 500); }
            lastPet.set(id, r.id);
            target.dataset.pet = r.id;
            target.dataset.petTier = String(r.tier);
            target.dataset.petN = String(combo.n);
            target.dataset.petAt = String(Math.round(t));
            const a = where(target);
            if (!a) return r;
            const o = {
                r, sp, target, cut: cutEl, pet: target.querySelector('.hn-pet'), shadow: target.querySelector('.hn-shadow'),
                happy: cutEl.querySelector('.hn-happy'), closed: cutEl.querySelector('.hn-pe-closed'), big: cutEl.querySelector('.hn-pe-big'), wink: cutEl.querySelector('.hn-pe-wink')
            };
            const tone = PET[r.id](o, a);
            hlasy.pet(sp, { id: r.id, tone, asleep: target.classList.contains('hn-asleep') });
            return r;
        };
        // Podržení prstu na sově = mazlení (klepnutí, které po něm přijde, se už nepočítá)
        const holdOwl = (owl) => {
            const id = owl.dataset.id || owl.dataset.owlId || hereId(load());
            petSave(id);
            // První mazlení podržením: bublina „Podrž na mně prst.“ se už nikdy neukáže (nest-talent-ui.js)
            const tip = TalentUi.petTipParse(deps.readJson(TalentUi.PET_TIP_KEY));
            if (!tip.h) deps.writeJson(TalentUi.PET_TIP_KEY, TalentUi.petTipHeld(tip));
            petOwl(owl, { hold: true });
        };
        const petSave = (id) => {
            const state = load();
            const c = id && state.c[id];
            if (!c || !c.hatched || c.pet === today()) return;
            const result = Nest.pet(state, id, today());
            if (result.ok) save(result.state);
            if (result.prani && ctx.praniDne) ctx.praniDne.done(result.prani);
            if (result.nalez && ctx.nalezNews) ctx.nalezNews(result.nalez);
        };
        const held = (button) => {
            if (!button.hnHeld || nowMs() - button.hnHeld > 1500) return false;
            button.hnHeld = 0;
            return true;
        };
        if (deps.appContent && deps.appContent.addEventListener) {
            let press = null;
            const OWL = '[data-nest-creature="owl"], [data-action="nest-owl"]';
            deps.appContent.addEventListener('click', (event) => { tappedAt = event.timeStamp; }, true);
            const release = () => { if (press) { clearTimeout(press.timer); press = null; } };
            deps.appContent.addEventListener('pointerdown', (event) => {
                const owl = event.target && event.target.closest ? event.target.closest(OWL) : null;
                release();
                if (!owl || (typeof event.button === 'number' && event.button > 0)) return;
                press = { x: event.clientX, y: event.clientY, timer: setTimeout(() => { press = null; if (!owl.isConnected) return; owl.hnHeld = nowMs(); holdOwl(owl); }, HOLD_MS) };
            });
            deps.appContent.addEventListener('pointermove', (event) => { if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 14) release(); });
            for (const type of ['pointerup', 'pointercancel']) deps.appContent.addEventListener(type, release);
            deps.appContent.addEventListener('contextmenu', (event) => { if (event.target && event.target.closest && event.target.closest(OWL)) event.preventDefault(); });
        }
        // Peříčka za péči přiletí od sovy do počítadla (oblouk: vodorovně rovnoměrně, svisle se zrychlením), počítadlo poskočí
        const flyFeathers = (count) => {
            const wrap = root();
            const chip = wrap && wrap.querySelector('[data-nest-feathers]');
            const from = wrap && wrap.querySelector('[data-nest-creature]');
            if (!chip || count <= 0) return;
            const bump = () => { chip.classList.remove('hn-bump'); void chip.offsetWidth; chip.classList.add('hn-bump'); };
            if (!from || calm()) { bump(); return; }
            const base = wrap.getBoundingClientRect();
            const a = from.getBoundingClientRect();
            const b = chip.getBoundingClientRect();
            for (let i = 0; i < Math.min(count, 4); i++) {
                const el = document.createElement('span');
                el.className = `hn-fly hn-c${i} pointer-events-none absolute`;
                el.setAttribute('aria-hidden', 'true');
                el.innerHTML = `<span class="hn-fly-y block">${feather('h-6 w-6')}</span>`;
                const x = a.left - base.left + a.width * 0.5 - 12;
                const y = a.top - base.top + a.height * 0.55 - 12;
                el.style.left = `${x}px`;
                el.style.top = `${y}px`;
                el.style.setProperty('--dx', `${b.left - base.left + 14 - x}px`);
                el.style.setProperty('--dy', `${b.top - base.top + b.height / 2 - 12 - y}px`);
                wrap.appendChild(el);
                setTimeout(() => el.remove(), 1400 + i * 120);
            }
            setTimeout(bump, 1050);
        };
        // Podání léku (tlačítkem, klepnutím na lék i přetažením na tvora): vyléčí, ukáže hlášku a reakci. dragged = lék už do tvora
        // vletěl (přetažením), takže se nad hlavou znovu neukazuje a místo toho přijde úleva (relief). true = vyléčeno.
        const giveCure = (useId, dragged = false) => {
            const result = Nest.cure(load(), today(), useId, now(), here());
            if (!result.ok) { deps.showToast(result.reason); render(); return false; }
            save(result.state);
            sound('hnizdo-lek');
            if (ctx.invTab === 'leky') ctx.invTab = '';
            const healed = hereId(result.state) ? result.state.c[hereId(result.state)] : null;
            const well = healed && !healed.hatched ? 'Vejce je v pořádku.' : healed && Nest.isCreatureSp(healed.sp) ? `${healed.name || cap(kindWord(healed))} je ${fem(healed, 'zdravá', 'zdravý')}.` : 'Sovička je zdravá.';
            deps.showToast(useId === 'lekarnicka' ? `Lékárnička pomohla. ${well}` : `Lék pomohl. ${well}`);
            render();
            react('cure', dragged ? null : useId);
            if (dragged) relief();
            return true;
        };
        // Úleva po léku podaném přetažením: tvor se rozzáří (měkká zelenozlatá záře se rozplyne), vyskočí srdíčka, sova šťastně
        // přivře oči, vydechne (obláček) a řekne „Uf, díky!“. Vejce jen záře a srdíčka. Při „omezit pohyb“ se vše jen prolne na místě.
        const relief = () => {
            const wrap = root();
            const target = wrap && wrap.querySelector('[data-nest-stage] [data-nest-creature]');
            const a = target && where(target);
            if (!a || typeof document === 'undefined') return;
            const owlish = target.dataset.nestCreature === 'owl';
            const glow = fxGroup(a, 'uleva', 2600);
            const size = Math.max(a.owlW, a.size * 3) * 1.35;
            const ring = part(glow, 'hn-heal-glow', '', [0, a.owlH * 0.42], [[0, 0, 0, 0, 'scale(0.35)'], [0.28, 0, 0, 0.95, 'scale(1)'], [0.62, 0, 0, 0.6, 'scale(1.12)'], [1, 0, 0, 0, 'scale(1.45)']], 1500, { easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)' });
            ring.style.setProperty('--hg', `${size.toFixed(1)}px`);
            burst(a.fx, target, 'joy');
            if (!owlish) return;
            const cutEl = target.querySelector('.hn-live');
            eyes(cutEl && cutEl.querySelector('.hn-happy'), 1500, 450);
            eyes(cutEl && cutEl.querySelector('.hn-mood-happy'), 1500, 450);
            // Vydechnutí: obláček od zobáku do strany
            part(glow, 'hn-puff hn-puff-s', SVG.puff(), [a.side * a.size * 0.5, a.owlH * 0.3], [[0, 0, 0, 0, 'scale(0.3)'], [0.3, a.side * a.size * 0.5, -a.size * 0.1, 0.9, 'scale(0.9)'], [1, a.side * a.size * 1.5, -a.size * 0.45, 0, 'scale(1.35)']], 1000, { delay: 600 });
            bubble(a, 'Uf, díky!', 750, 1500);
        };

        // ----- Věc přetažením na tvora (myš i prst, Pointer Events): karta v inventáři pod scénou (jídlo, koupel, hračka, uspání, dečka,
        // lék, posilovač, babička sova) jde chytit a přetáhnout na tvora ve scéně. Kopie věci se zvedne (zvětší a nakloní, se stínem)
        // a jde za prstem (u prstu kousek nad ním, ať ho prst nezakrývá). Když je věc nad tvorem, tvor zvedne hlavu s velkýma očima
        // a záře kolem něj zesílí. Puštěná nad tvorem věc do něj vletí obloukem a stane se totéž co po klepnutí (péče, lék s úlevou,
        // posilovač, okno hlídání); jinde se s pružným překmitem vrátí na místo. Karta má touch-action: pan-x, takže vodorovné
        // přejetí prstem posouvá řádek karet a tah nahoru k tvorovi věc zvedne. Klepnutí bez pohybu věc podá jako tlačítko.
        // Animuje se jen transform a opacity; při „omezit pohyb“ lék nelétá: jen se prolne pryč a reakce se prolnou na místě.
        const DRAG_SLOP = 6;
        // Podržení prstu na kartě v posuvném řádku, po kterém jde věc táhnout i do strany (jinak jen nahoru, do strany se posouvá)
        const DRAG_HOLD = 350;
        const DRAG_SIZE = 64;
        let drag = null; // { id, handle, item, x0, y0, x, y, lift, live, ghost, over, raf }
        let dragEnded = -1e9;
        const dragTarget = () => { const wrap = root(); return wrap && wrap.querySelector('[data-nest-stage] [data-nest-creature]'); };
        // Kam lék pustit: obrázek tvora (box .hn-scale má velikost fáze) a kousek okolo, ať se trefí i malé dítě
        const overTarget = (el, x, y) => {
            if (!el) return false;
            const r = (el.querySelector('.hn-scale') || el).getBoundingClientRect();
            const pad = Math.max(16, r.width * 0.12);
            return x >= r.left + r.width * 0.1 - pad && x <= r.right - r.width * 0.1 + pad && y >= r.top + r.height * 0.08 - pad && y <= r.bottom + pad * 0.5;
        };
        const ghostAt = (x, y) => `translate3d(${(x - DRAG_SIZE / 2).toFixed(1)}px, ${(y - DRAG_SIZE / 2).toFixed(1)}px, 0)`;
        // Tvor si lék všimne: sova se natáhne a zvedne hlavu s velkýma očima, vejce se nadmout; on = false vše vrátí. Spící tvor
        // jen pootevře jedno oko (vrstva mrk). Po návratu do klidu se animace zruší, ať po puštění věci nezůstanou otevřené oči
        // (hlášení hráče 19. 12. 2026: spící hýlek v krmítku měl po uspání velké oči)
        const lookUp = (el, on) => {
            const stage = el && el.closest('[data-nest-stage]');
            if (stage) stage.classList.toggle('hn-cure-hover', on);
            if (!el) return;
            const cutEl = el.querySelector('.hn-live');
            if (on && cutEl) prepOwl(cutEl);
            const body = el.querySelector('.hn-pet') || el.querySelector('.hn-shake');
            if (body && body.animate && !calm()) {
                const from = getComputedStyle(body).transform;
                if (body.hnLook) { try { body.hnLook.cancel(); } catch (e) { /* už doběhla */ } }
                const pose = el.dataset.nestCreature === 'owl' ? 'translateY(-4%) scale(1.03, 1.06)' : 'scale(1.06, 1.04)';
                body.hnLook = body.animate([{ transform: from === 'none' ? 'none' : from }, { transform: on ? pose : 'none' }], { duration: on ? 280 : 220, easing: on ? 'cubic-bezier(0.3, 0.7, 0.4, 1.4)' : 'ease-out', fill: 'forwards', id: 'hnCure-look' });
                settle(body.hnLook, on);
            }
            const big = cutEl && cutEl.querySelector(el.classList.contains('hn-asleep') ? '.hn-pe-wink' : '.hn-pe-big');
            if (big && big.animate) {
                if (big.hnLook) { try { big.hnLook.cancel(); } catch (e) { /* už doběhla */ } }
                big.hnLook = big.animate([{ opacity: on ? 0 : 1 }, { opacity: on ? 1 : 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards', id: 'hnCure-eyes' });
                settle(big.hnLook, on);
            }
        };
        const settle = (anim, on) => { if (!on && anim) anim.onfinish = () => { try { anim.cancel(); } catch (e) { /* už zrušená */ } }; };
        const dragListen = (on) => {
            if (typeof window === 'undefined') return;
            const method = on ? 'addEventListener' : 'removeEventListener';
            window[method]('pointermove', dragMove, { passive: false });
            window[method]('pointerup', dragUp);
            window[method]('pointercancel', dragCancel);
        };
        const dragBegin = () => {
            const d = drag;
            d.live = true;
            // Z karty inventáře se zvedá obrázek věci (ne celá karta)
            d.art = d.handle.querySelector('.hn-card-art') || d.handle;
            d.from = d.art.getBoundingClientRect();
            const ghost = document.createElement('div');
            ghost.className = 'hn-drag';
            ghost.setAttribute('aria-hidden', 'true');
            ghost.dataset.cureGhost = d.item;
            // (karta péče navíc bez předmětu, třeba Vymést: zvedne se její ikona)
            ghost.innerHTML = `<div class="hn-drag-lift">${d.item && Nest.ITEMS[d.item] ? img(Nest.itemArt(d.item), 'h-full w-full object-contain') : d.art.innerHTML}</div>`;
            ghost.style.transform = ghostAt(d.from.left + d.from.width / 2, d.from.top + d.from.height / 2);
            document.body.appendChild(ghost);
            d.ghost = ghost;
            d.handle.classList.add('hn-drag-src');
            const stage = d.handle.closest('[data-nest-screen]') && root() && root().querySelector('[data-nest-stage]');
            if (stage) stage.classList.add('hn-cure-aiming');
            // Zvednutí: lék povyskočí do ruky (z velikosti v liště na velikost kopie), pak jen jde za prstem
            const lift = ghost.firstElementChild;
            const small = Math.min(1, d.from.width / DRAG_SIZE);
            if (lift.animate) lift.animate(calm() ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `scale(${small.toFixed(2)})` }, { transform: 'scale(1.12) rotate(-12deg)', offset: 0.6 }, { transform: 'scale(1) rotate(-8deg)' }], { duration: calm() ? 120 : 240, easing: 'ease-out', fill: 'forwards', id: 'hnCure-lift' });
            sound('hnizdo-hlazeni', 'nestPet');
        };
        const dragPaint = () => {
            const d = drag;
            if (!d || !d.ghost) return;
            d.raf = 0;
            const gx = d.x;
            const gy = d.y + d.lift;
            d.ghost.style.transform = ghostAt(gx, gy);
            const el = dragTarget();
            const over = overTarget(el, gx, gy);
            if (over !== d.over) { d.over = over; d.ghost.classList.toggle('hn-drag-over', over); lookUp(el, over); }
        };
        const dragMove = (event) => {
            const d = drag;
            if (!d || event.pointerId !== d.id) return;
            d.x = event.clientX;
            d.y = event.clientY;
            if (!d.live) {
                const dx = d.x - d.x0;
                const dy = d.y - d.y0;
                if (Math.hypot(dx, dy) < DRAG_SLOP) return;
                // Karta v posuvném řádku inventáře: vodorovný tah je posouvání (prohlížeč řádek posune sám), věc se zvedne jen tahem
                // nahoru (k tvorovi), nebo po podržení prstu (DRAG_HOLD ms) libovolným směrem. Hlášení hráče 30. 11. 2026: „hned při
                // prvním doteku chytnu tu věc, i když chci jen scrollovat“.
                if (d.row && nowMs() - d.t0 < DRAG_HOLD && !(dy < 0 && -dy > Math.abs(dx) * 1.2)) { dragStop(); dragEnded = nowMs(); return; }
                dragBegin();
            }
            if (event.cancelable) event.preventDefault();
            if (!d.raf) d.raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(dragPaint) : (dragPaint(), 0);
        };
        const dragStop = () => {
            const d = drag;
            drag = null;
            dragListen(false);
            if (d && d.raf && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(d.raf);
            return d;
        };
        // Lék se vrátí do lišty (s pružným překmitem); tvor a záře se uklidní
        const springBack = (d) => {
            const el = dragTarget();
            lookUp(el, false);
            const stage = root() && root().querySelector('[data-nest-stage]');
            if (stage) stage.classList.remove('hn-cure-aiming');
            const ghost = d.ghost;
            const home = d.art && d.art.isConnected ? d.art.getBoundingClientRect() : d.from;
            const done = () => { ghost.remove(); d.handle.classList.remove('hn-drag-src'); if (el) [el.querySelector('.hn-pet'), el.querySelector('.hn-shake')].forEach(b => { if (b && b.hnLook) { try { b.hnLook.cancel(); } catch (e) { /* už doběhla */ } } }); };
            if (!ghost.animate) { done(); return; }
            const back = calm()
                ? ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease', fill: 'forwards', id: 'hnCure-back' })
                : ghost.animate([{ transform: ghost.style.transform }, { transform: ghostAt(home.left + home.width / 2, home.top + home.height / 2) }], { duration: 460, easing: 'cubic-bezier(0.3, 1.45, 0.5, 1)', fill: 'forwards', id: 'hnCure-back' });
            if (!calm()) ghost.firstElementChild.animate([{ transform: 'scale(1) rotate(-8deg)' }, { transform: `scale(${Math.min(1, home.width / DRAG_SIZE).toFixed(2)}) rotate(0deg)` }], { duration: 460, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)', fill: 'forwards' });
            back.onfinish = done;
            back.oncancel = done;
        };
        // Lék vletí obloukem do tvora (k hrudi), zmenší se a rozplyne; pak se vyléčí (giveCure) a přijde úleva
        const dropOn = (d, el, x, y) => {
            const ghost = d.ghost;
            const r = (el.querySelector('.hn-scale') || el).getBoundingClientRect();
            const tx = r.left + r.width / 2;
            const ty = r.top + r.height * (el.dataset.nestCreature === 'owl' ? 0.52 : 0.6);
            const stage = el.closest('[data-nest-stage]');
            const done = () => {
                ghost.remove();
                lookUp(el, false);
                if (stage) stage.classList.remove('hn-cure-aiming', 'hn-cure-hover');
                // První přetažení: nápověda Táhni na mládě už není potřeba (Nest.dragHintFor)
                const seen = Nest.seeHint(load(), 'tazeni', today());
                if (seen.ok) save(seen.state);
                if (d.need === 'cure') giveCure(d.item, true);
                else if (d.need === 'boost') useBoost(d.item);
                else if (d.need === 'sit') openSit();
                else doCare(d.need, d.item);
            };
            if (!ghost.animate) { done(); return; }
            if (calm()) {
                const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease', fill: 'forwards', id: 'hnCure-in' });
                fade.onfinish = done;
                return;
            }
            const hop = Math.max(26, Math.hypot(tx - x, ty - y) * 0.35);
            const fly = ghost.animate([
                { transform: ghost.style.transform },
                { transform: ghostAt((x + tx) / 2, Math.min(y, ty) - hop), offset: 0.45 },
                { transform: ghostAt(tx, ty) }
            ], { duration: 520, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'forwards', id: 'hnCure-in' });
            ghost.firstElementChild.animate([{ transform: 'scale(1) rotate(-8deg)', opacity: 1 }, { transform: 'scale(0.95) rotate(14deg)', opacity: 1, offset: 0.55 }, { transform: 'scale(0.3) rotate(30deg)', opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
            fly.onfinish = done;
        };
        const dragUp = (event) => {
            const d = drag;
            if (!d || event.pointerId !== d.id) return;
            dragStop();
            if (!d.live) return; // klepnutí bez pohybu: věc podá click (data-action="nest-use")
            dragEnded = nowMs();
            const x = event.clientX;
            const y = event.clientY + d.lift;
            d.ghost.style.transform = ghostAt(x, y);
            const el = dragTarget();
            if (overTarget(el, x, y) && !ctx.busy) dropOn(d, el, x, y);
            else springBack(d);
        };
        const dragCancel = (event) => {
            const d = drag;
            if (!d || event.pointerId !== d.id) return;
            dragStop();
            if (d.live) { dragEnded = nowMs(); springBack(d); }
        };
        // Úchyty jsou karty inventáře na obrazovce Hnízda (inNest); poslech na dokumentu
        const dragHost = typeof document !== 'undefined' && document.addEventListener ? document : null;
        const inNest = (el) => Boolean(el) && Boolean(deps.appContent) && deps.appContent.contains(el);
        if (dragHost && deps.appContent) {
            dragHost.addEventListener('pointerdown', (event) => {
                const handle = event.target && event.target.closest ? event.target.closest('[data-cure-drag], [data-care-drag]') : null;
                if (!handle || !inNest(handle) || drag || ctx.busy || (typeof event.button === 'number' && event.button > 0)) return;
                drag = { id: event.pointerId, t0: nowMs(), row: Boolean(handle.closest('[data-nest-cards]')), handle, item: handle.dataset.cureDrag || handle.dataset.careDrag, need: handle.dataset.careNeed || 'cure', x0: event.clientX, y0: event.clientY, x: event.clientX, y: event.clientY, lift: event.pointerType === 'touch' ? -44 : -6, live: false, ghost: null, over: false, raf: 0 };
                dragListen(true);
            });
            // Po přetažení prohlížeč někdy pošle i klepnutí: to se nesmí počítat (lék by se podal dvakrát, nebo by se sova pohladila)
            dragHost.addEventListener('click', (event) => {
                if (nowMs() - dragEnded < 450 && inNest(event.target)) { event.stopImmediatePropagation(); event.preventDefault(); }
            }, true);
        }
        return {
            combos, doCare, flap, flyFeathers, giveCure, held, many, maybePetTip, maybeSay, nowMs, nextEvent: udalosti.next, openLearn, openOffer, petOwl, petSave, prepWings, react, showEvents, tapMs,
            treatNote, get drag() { return drag; }, set drag(value) { drag = value; },
            get dragEnded() { return dragEnded; }, set dragEnded(value) { dragEnded = value; }
        };
    };
    return { create };
});

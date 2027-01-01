// Hnízdo: výchova na obrazovkách (docs/sovicka/135-vychova-a-predmety.md, oddíl 135.6), část ovladače nest-ui.js. Pravidla jsou
// v nest-vychova.js, tady je jen to, co hráč vidí:
// - štítek na kartě jídla a hračky („Posílí útok“, „Učí lovu“), věta v Zásobě a v Tržnici, malý štítek nad tvorem po krmení a hraní,
// - výchova v profilu: posuvník těla, žetony schopností a kolik dní zbývá (záložka Duel, duel-profil-ui.js), řádek na záložce O tvorovi,
// - oznámení, že se tělo nebo schopnost ustálily (do okna dospělosti a do odhalení karty, jinak bublina Mudrlanta), každé jednou,
// - okno volby pro tvory, kteří vyrostli dřív, řádek ve Víc a jednou připomínka v bublině,
// - Bylinka zapomnění (oddíl 138): tlačítko na záložce Duel dospělého tvora, jen když ji hráč má, a stejné okno pro nový výběr.
// Karetní duel se načítá až na požádání (duel-nacteni.js), proto nic z tohohle souboru na duel-*.js nezávisí: co přesně tělo a schopnost
// v duelu dělají, řekne duel-texty.js (bodyText, skillText), když je po ruce, jinak krátké věty BODY_FX a SKILL_FX.
// Texty musí pochopit i hráč, který pravidla nezná (přání uživatele 27. 12. 2026). Každý proto říká, co se rozhoduje, čím to hráč ovlivní,
// kdy se to rozhodne a co to v Karetním duelu udělá. Co je pro kterého tvora lepší, se nikde neradí (přání uživatele 29. 12. 2026).
// Žádné inline styly (CSP), dynamické hodnoty přes style.setProperty.
(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(root, node ? require('./nest.js') : root.MudrlantNest);
    if (node) module.exports = api;
    else root.MudrlantNestVychovaUi = api;
})(typeof self !== 'undefined' ? self : this, (root, Nest) => {
    'use strict';
    const { BODY_INFO, SKILL_INFO, FOOD_BODY, TOY_SKILL } = Nest;
    const BODIES = ['h', 'V', 'a'];
    const SKILLS = ['r', 'l', 's', 'p', 'b', 'c'];
    // Jeden klíč = jedna věc všude: a útok, h výdrž, V obojí, r rychlost, l lov, s uspávání, p pomoc, b ochrana, c léčení. Kreslené ikony jsou z duelu, barva .vy-<klíč>
    const ART = { a: 'stat-utok', h: 'stat-vydrz', r: 'sym-blesk', l: 'sym-terc', s: 'sym-zzz', p: 'sym-vlajka', b: 'stav-stit', c: 'sym-naplast' };
    // Co tělo a schopnost v duelu dělají, dokud nejsou po ruce věty z duel-texty.js (stejné pravidlo jako tabulka v oddílu 135.1)
    const BODY_FX = {
        a: 'Útok o 2 vyšší.', h: 'Výdrž o 2 vyšší, a když tvora zahraješ po správné odpovědi, o 4.',
        V: 'Útok i výdrž o 1 vyšší, a když tvora zahraješ po správné odpovědi, tvůj hrdina dostane 1 výdrž.'
    };
    const WHEN = 'Když tvora zahraješ po správné odpovědi,';
    const SKILL_FX = {
        r: `${WHEN} smí zaútočit hned.`, l: `${WHEN} tvor soupeře s nejvyšším útokem ztratí 1 výdrž.`,
        s: `${WHEN} tvor soupeře s nejvyšším útokem nesmí v příštím tahu útočit.`, p: `${WHEN} ostatní tvoji tvorové na poli mají výdrž o 1 vyšší.`,
        b: `${WHEN} štít mu v příštím tahu soupeře jednou zachrání až 3 výdrže.`, c: `${WHEN} vrátí tvému hrdinovi 2 výdrže.`
    };
    // Do dlaždice volby a do posuvníku jen o kolik, celou větu má řádek pod dlaždicemi
    const BODY_SHORT = { a: 'o 2 vyšší', h: 'o 2 vyšší', V: 'o 1 vyšší' };
    // Slovo „tělo“ hráč nikde neuvidí, píše se rovnou útok a výdrž (přání uživatele 27. 12. 2026, hlídá test)
    const HINT = 'Jídlo posiluje útok, nebo výdrž pro Karetní duel. Hraní učí schopnost. Jak na tom tvor je, uvidíš v jeho profilu pod Duel.';
    const TITLE = 'Výchova do duelu';

    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    // Jednopísmenné předložky a spojky nezůstanou na konci řádku
    const glue = (text) => String(text).replace(/(?<=^|[\s>])([vVkKsSzZoOuUaAiI]) /g, '$1\u00a0').replace(/ (\d+)/g, '\u00a0$1');
    const cap = (text) => text.charAt(0).toLocaleUpperCase('cs') + text.slice(1);
    const lower = (text) => text.charAt(0).toLocaleLowerCase('cs') + text.slice(1);
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const days = (n) => plural(n, 'den', 'dny', 'dní');
    const infoOf = (k) => BODY_INFO[k] || SKILL_INFO[k];
    const keyOf = (teach) => (teach && (teach.t || teach.s)) || '';
    const picture = (k, cls) => `<img src="icons/duel/${ART[k]}.webp" alt=""${cls ? ` class="${cls}"` : ''} draggable="false">`;
    // Obojí má jablko i drápy přes sebe na místě jedné ikony
    const icon = (k, cls = 'vy-ico') => (k === 'V' ? `<span class="${cls} vy-two" aria-hidden="true">${picture('h')}${picture('a')}</span>` : picture(k, cls));

    // ----- Štítek: ikona a slovo -----
    const chipHtml = (k, cls = '') => (infoOf(k) ? `<span data-vychova-chip="${k}" class="vy-fx vy-${k}${cls ? ` ${cls}` : ''}">${icon(k, 'vy-fx-ico')}<span>${esc(infoOf(k).gives)}</span></span>` : '');
    // Věta v Zásobě a v Tržnici bez ohledu na to, kdo je zrovna doma ('' = věc nic neučí)
    const purpose = (itemId) => { const k = FOOD_BODY[itemId] || TOY_SKILL[itemId]; return k ? infoOf(k).use : ''; };

    // ----- Věty o účinku: { body(k), skill(k) }. T = duel-texty.js, nebo null -----
    const sentence = (text) => { const t = String(text || '').trim(); return t ? cap(/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
    // masc = rod tvora (Nest.isMasc), ať okno nemluví o jedné sově jednou jako o něm a jednou jako o ní. Bez něj rod druhu jako na kartě
    const textsOf = (T, sp = '', masc = null) => ({
        body: (k) => sentence(T && T.bodyText && T.bodyText(k, sp, SEX(masc))) || BODY_FX[k] || '',
        skill: (k) => sentence(T && T.skillText && T.skillText(k, sp, SEX(masc))) || SKILL_FX[k] || ''
    });
    const SEX = (masc) => (masc === null ? '' : masc ? 'm' : 'f');
    const PLAIN = textsOf(null);
    // Za nadpisem „Posílený útok:“ se slovo útok neopakuje („o 1 vyšší“)
    const afterLabel = (k, text) => { const word = `${cap(BODY_INFO[k].low)} `; return text.startsWith(word) ? text.slice(word.length) : lower(text); };
    // Do malých míst stačí první věta (výjimky jsou v celém vysvětlení karty pod lupou): na nízkém displeji se další věty schovají,
    // do dlaždice pod nadpis „Schopnost po správné odpovědi“ jde jen zbytek první věty
    const firstOf = (text) => (String(text).match(/^.*?[.!?](?=\s|$)/) || [String(text)])[0];
    const effectHtml = (text) => { const first = firstOf(text); const rest = text.slice(first.length).trim(); return `${esc(first)}${rest ? `<span class="hn-pf-hide-short"> ${esc(rest)}</span>` : ''}`; };
    const tail = (text) => cap(firstOf(text).replace(/^Když .*? po správné odpovědi, /, ''));

    // ----- Souhrn na jeden řádek (záložka O tvorovi): „Vyšší útok a schopnost Lov“, „Zatím vede výdrž a Rychlost“, „Vyšší útok, zatím vede Lov“ -----
    const summary = (v) => {
        const t = BODY_INFO[v.t].low;
        const s = v.s ? SKILL_INFO[v.s].name : '';
        if (v.tFix && v.sFix) return `Vyšší ${t} a schopnost ${s}`;
        if (v.tFix) return s ? `Vyšší ${t}, zatím vede ${s}` : `Vyšší ${t}`;
        return v.body.h + v.body.a ? `Zatím vede ${t}${s ? ` a ${s}` : ''}` : s ? `Zatím vede ${s}` : 'Teprve se rozhodne';
    };
    // Věta, že se výchova ustálila. news = { t, s } z Nest.vychovaNews
    const newsText = (name, news) => (!news || (!news.t && !news.s) ? '' : `${name} má v Karetním duelu ${[news.t ? BODY_INFO[news.t].has : '', news.s ? `schopnost ${SKILL_INFO[news.s].name}` : ''].filter(Boolean).join(' a ')}.`);

    // ----- Profil: posuvník těla -----
    // Dráha má tři stejně široká pásma (výdrž, obojí, útok) a jezdec je vždy celý v tom, které zatím platí: na hranici třetin dnů se
    // odsune dovnitř. Bez dnů jezdec není, nic ještě nevede
    const bodyAt = (body) => {
        const all = body.h + body.a;
        const share = all ? body.a / all : 0.5;
        const [from, to, low, high] = body.a >= 2 * body.h && all ? [2 / 3, 1, 72, 95] : body.h >= 2 * body.a && all ? [0, 1 / 3, 5, 28] : [1 / 3, 2 / 3, 39, 61];
        return Math.round(low + ((share - from) / (to - from)) * (high - low));
    };
    // Podle čeho se to rozhodne, kolik co dá a co by tvor získal teď
    const BODY_RULE = 'Co posílíš aspoň ve dvou třetinách dnů, bude v duelu o 2 vyšší. Jinak bude obojí vyšší o 1.';
    const bodyLine = (v) => (v.body.h + v.body.a ? `Teď by tvor získal <b>${BODY_INFO[v.t].has}</b>.` : `Bez těchto jídel získá <b>${BODY_INFO.h.has}</b>.`);
    // Jen na vyšším displeji: jak se dny počítají
    const BODY_MORE = 'Počítá se první krmení každý den.';
    const left = (n) => `<span class="vy-left">rozhodne se za ${days(n)}</span>`;
    // Popisky pod pásmy
    const BAND = { h: 'výdrž o 2', V: 'obojí o 1', a: 'útok o 2' };
    const any = (v) => v.body.h + v.body.a > 0;
    const bodyPanel = (v) => `<section data-vychova-body="${v.t}" class="hn-panel vy-box">
            <div class="vy-head"><h3 class="hn-ink">Útok, nebo výdrž</h3>${left(v.leftBody)}</div>
            <div class="vy-ends"><span class="vy-end vy-h">${icon('h')}<b>Výdrž</b><i>${days(v.body.h)}</i></span><span class="vy-end vy-a"><i>${days(v.body.a)}</i><b>Útok</b>${icon('a')}</span></div>
            <div class="vy-foods hn-ink-2" data-vychova-foods><span>${BODY_INFO.h.from}</span><span>${BODY_INFO.a.from}</span></div>
            <div class="vy-bar" role="img" aria-label="Výdrž ${days(v.body.h)}, útok ${days(v.body.a)}">${BODIES.map(k => `<span class="vy-band vy-band-${k}${any(v) && v.t === k ? ' vy-band-on' : ''}"></span>`).join('')}${any(v) ? `<span class="vy-pin" data-vychova-at="${bodyAt(v.body)}"></span>` : ''}</div>
            <div class="vy-bands hn-ink-2" data-vychova-bands>${BODIES.map(k => `<span${any(v) && v.t === k ? ' class="vy-band-now"' : ''}>${BAND[k]}</span>`).join('')}</div>
            <p class="hn-ink-2 vy-text">${glue(BODY_RULE)} <span data-vychova-now-gets="${any(v) ? v.t : ''}">${glue(bodyLine(v))}</span><span class="hn-pf-hide-short"> ${glue(BODY_MORE)}</span></p>
        </section>`;

    // ----- Profil: žetony schopností -----
    // Napřed co schopnost v duelu dělá (nejvýrazněji), pod tím čím se učí a až nakonec pravidlo, každé na svém řádku (hráč 30. 12. 2026:
    // „je to všechno v jednom odstavci“). Klepnutí na žeton ukáže jeho schopnost (tapSkill), bez klepnutí ta, která teď vede.
    // Výjimky (další věty) má až dospělý tvor a vysvětlení karty pod lupou
    // Na nejnižším displeji (360 × 640) pravidlo ustoupí, ať se okno vejde: dny hraní a vedoucí schopnost ukazují žetony, zbytek nápověda
    const skillRule = (v) => `Získá tu, kterou se učí nejvíc dní${v.s && !v.nature ? `<span class="hn-pf-hide-short">, zatím vede <b>${esc(SKILL_INFO[v.s].name)}</b></span>` : ''}.<span class="hn-pf-hide-short"> Počítá se první hraní každý den.</span>${!v.nature ? '' : v.s ? ` Bez hraní bude mít podle povahy <b>${esc(SKILL_INFO[v.s].name)}</b>.` : ' Bez hraní ji určí povaha.'}`;
    const skillLine = (k, texts) => (!k ? 'Klepni na schopnost a uvidíš, která hračka ji učí a co v duelu udělá.' : `<span class="vy-does"><b>${esc(SKILL_INFO[k].name)} v duelu:</b> ${esc(firstOf(texts.skill(k)))}</span><span class="vy-learn hn-ink-2"><b>Učí ji:</b> ${esc(SKILL_INFO[k].from)}.</span>`);
    const chipOf = (v, k) => `<button type="button" data-vychova-skill="${k}" aria-pressed="${v.s === k}" aria-label="${esc(`${SKILL_INFO[k].name}, hráno ${days(v.skill[k])}${v.s === k ? ', zatím vede' : ''}`)}" class="vy-token${v.s === k ? ' vy-lead' : ''}">${icon(k, 'vy-token-ico')}<span><b>${esc(SKILL_INFO[k].name)}</b><i>hráno ${days(v.skill[k])}</i></span></button>`;
    const skillPanel = (v, texts) => `<section data-vychova-skills="${v.s}" class="hn-panel vy-box">
            <div class="vy-head"><h3 class="hn-ink">Schopnost do duelu</h3>${left(v.leftSkill)}</div>
            <div class="vy-tokens">${SKILLS.map(k => chipOf(v, k)).join('')}</div>
            <p data-vychova-line class="hn-ink vy-line">${glue(skillLine(v.s, texts))}</p>
            <p data-vychova-rule class="hn-ink-2 vy-text vy-rule">${glue(skillRule(v))}</p>
        </section>`;
    // Ťuknutí na žeton: věta pod nimi se vymění na místě (bez překreslení okna)
    const tapSkill = (button, v, texts) => {
        const k = button.dataset.vychovaSkill;
        const box = button.closest('[data-vychova-skills]');
        if (!box || !SKILL_INFO[k] || !v) return;
        box.querySelectorAll('[data-vychova-skill]').forEach(el => el.setAttribute('aria-pressed', String(el === button)));
        box.querySelector('[data-vychova-line]').innerHTML = glue(skillLine(k, texts));
    };

    // ----- Profil: co už je rozhodnuté nebo čeká na volbu (řádky pod Co má z druhu a z výchovy) -----
    const settledRow = (half, k, text) => `<p data-vychova-row="${half}" class="vy-row">${icon(k)}<span><b>${esc(half === 't' ? cap(BODY_INFO[k].strong) : `Schopnost ${SKILL_INFO[k].name}`)}:</b> ${effectHtml(half === 't' ? afterLabel(k, text) : lower(text))}</span></p>`;
    const rowsHtml = (v, texts) => [
        v.tFix || v.tWait ? settledRow('t', v.t, texts.body(v.t)) : '',
        (v.sFix || v.sWait) && v.s ? settledRow('s', v.s, texts.skill(v.s)) : ''
    ].join('');
    // Proč tady vybírá hráč, když jinak rozhoduje péče (přání uživatele 27. 12. 2026): tvor vyrostl dřív, než byla ve hře výchova. masc = rod textů
    const whyOf = (v, masc) => {
        const [a, him] = masc ? ['', 'mu'] : ['a', 'jí'];
        if (v.tWait && v.sWait) return { why: `Vyrostl${a} dřív, než byla ve hře výchova`, what: `${him} posílení i schopnost jednou vybereš`, rest: 'jídlo a hraní' };
        return v.tWait ? { why: `Dospíval${a} dřív, než byla ve hře výchova`, what: `${him} posílení jednou vybereš`, rest: 'jídlo' }
            : { why: `Schopnost se hraním naučit nestihl${a}`, what: 'ji jednou vybereš', rest: 'hraní' };
    };
    const whyText = (v, masc = true) => { const x = whyOf(v, masc); return `${x.why}, proto ${x.what}. U ostatních rozhoduje ${x.rest}.`; };
    const waitHtml = (v, ro, masc) => (!v.tWait && !v.sWait ? '' : ro ? `<p data-vychova-wait class="vy-text">${glue(whyOf(v, masc).why)}, proto to půjde ještě jednou změnit.</p>`
        : `<div data-vychova-wait class="vy-wait"><p>${glue(whyText(v, masc))}</p><button type="button" data-vychova-choose class="vy-choose">Vybrat</button></div>`);
    // Bylinka zapomnění: hráč ji má a tvor má výchovu hotovou, vybrat ji jde znovu
    const herb = (cls = 'vy-herb') => `<img src="${esc(Nest.itemArt(Nest.FORGET_ITEM))}" alt="" class="${cls}" draggable="false">`;
    const forgetHtml = () => `<div data-vychova-herb class="vy-wait">${herb()}<p>S Bylinkou zapomnění můžeš posílení i schopnost změnit.</p><button type="button" data-vychova-forget class="vy-choose">Změnit</button></div>`;
    // Celá výchova do záložky Duel. settled = řádky do okénka Co má z druhu a z výchovy ('' = ještě nic), growing = co se teprve rozhoduje,
    // forget = hráč má Bylinku zapomnění pro tohohle tvora, masc = rod textů (Nest.isMasc); row = je tu řádek s tlačítkem (volba nebo Bylinka)
    const panels = (v, { texts = PLAIN, ro = false, forget = false, masc = true } = {}) => {
        const row = waitHtml(v, ro, masc) + (forget && !ro && v.tFix && v.sFix ? forgetHtml() : '');
        return {
            settled: rowsHtml(v, texts) + row,
            growing: `${!v.tFix && !v.tWait ? bodyPanel(v) : ''}${!v.sFix && !v.sWait ? skillPanel(v, texts) : ''}`,
            row: !!row
        };
    };
    // Řádek na záložce O tvorovi. to: 'volba' (otevře volbu), 'duel' (záložka Duel), '' = jen text. Na nízkém displeji je první záložka
    // plná, tam výchovu ukáže jen záložka Duel (kdo čeká na volbu, má na ní tečku). Bez duelu zůstane řádek všude
    const aboutRow = (v, { ro = false, duel = false, masc = true } = {}) => {
        if (!v) return '';
        const wait = v.tWait || v.sWait;
        const to = ro ? '' : wait ? 'volba' : duel ? 'duel' : '';
        const body = `<span class="hn-disc flex h-7 w-7 shrink-0 items-center justify-center rounded-full short:h-6 short:w-6" aria-hidden="true">${icon(v.t, 'h-5 w-5 object-contain short:h-[1.1rem] short:w-[1.1rem]')}</span>
            <span class="hn-pf-body min-w-0 flex-1"><span class="hn-pf-lab hn-ink-2 block text-[11px] font-bold leading-tight">${TITLE}</span><span class="hn-ink block text-[13px] font-black leading-snug">${esc(glue(!wait ? summary(v) : ro ? 'Půjde ještě jednou vybrat' : v.sWait && !v.tWait ? 'Schopnost teď vybereš ty' : v.sWait ? 'Posílení i schopnost vybereš ty' : 'Posílení teď vybereš ty'))}</span></span>
            ${to === 'volba' ? '<span class="vy-choose">Vybrat</span>' : to ? '<i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0" aria-hidden="true"></i>' : ''}`;
        const cls = `${duel ? 'hn-pf-hide-short ' : ''}flex w-full items-center gap-2.5 border-b border-black/5 py-1.5 text-left last:border-0 short:gap-2 short:py-1 dark:border-white/10`;
        return to ? `<button type="button" data-profile-vychova="${to}" class="${cls} active:scale-[0.99]">${body}</button>` : `<div data-profile-vychova="" class="${cls}">${body}</div>`;
    };
    const paintPins = (scope) => scope.querySelectorAll('[data-vychova-at]').forEach(el => el.style.setProperty('--vy-at', `${el.dataset.vychovaAt}%`));

    // ----- Volba u tvorů, kteří vyrostli dřív -----
    // Pořadí: parťák, strážce, kdo je doma, pak ostatní, ať hráč začne u těch, které zná nejvíc
    const orderOf = (state) => {
        const pt = Nest.partnerId(state);
        const gd = Nest.guardianId(state);
        const rank = (id) => (id === pt ? 0 : id === gd ? 1 : Nest.inHome(state.c[id]) ? 2 : 3);
        return Nest.vychovaWaiting(state).sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1));
    };
    // Co mají zbylí tvorové teď: { a: 0, h: 12, r: 3, … }, jen poloviny, které čekají
    const tally = (state, ids) => {
        const out = {};
        for (const id of ids) {
            const v = Nest.vychovaOf(state.c[id], id);
            for (const k of [v.tWait ? v.t : '', v.sWait ? v.s : ''].filter(Boolean)) out[k] = (out[k] || 0) + 1;
        }
        return out;
    };
    const option = (half, k, on, text, now = false) => `<button type="button" data-vychova-pick="${half}:${k}" aria-pressed="${on}" class="vy-opt vy-${k}${on ? ' vy-opt-on' : ''}"><span class="vy-opt-head">${icon(k, 'vy-opt-ico')}<b>${esc(infoOf(k).name)}</b>${now ? '<span data-vychova-now class="vy-now">teď</span>' : ''}</span><i>${esc(glue(text))}</i></button>`;
    // w = { id, v, masc (rod textů), name, species, pic, at, total, left, pick: { t, s }, texts, back (otevřeno z profilu),
    //   forget: { t, s } = co umí teď, když jde o nový výběr s Bylinkou, why = proč to teď nejde potvrdit }, h = { BTN, BTN_SOFT }
    const HERB_TEXT = 'Bylinka se spotřebuje, až volbu potvrdíš.';
    // Na nízkém displeji jsou schopnosti jen ikona a jméno ve dvou řadách a co dělá ta vybraná, řekne věta pod nimi (jinak je věta v dlaždici)
    const saidHtml = (k, texts) => (SKILL_INFO[k] ? `<b class="vy-${k}">${esc(SKILL_INFO[k].name)}:</b> ${esc(glue(lower(tail(texts.skill(k)))))}` : '');
    const saidBody = (k, texts) => (BODY_INFO[k] ? `<b class="vy-${k}">${esc(BODY_INFO[k].name)}:</b> ${esc(glue(lower(texts.body(k))))}` : '');
    const choiceHtml = (w, h) => {
        const { texts, pick, forget } = w;
        const v = forget ? { tWait: true, sWait: true } : w.v;
        const isNow = (half, k) => Boolean(forget) && forget[half] === k;
        const body = !v.tWait ? '' : `<div class="vy-group"><h3 class="hn-ink">Vyšší výdrž, útok, nebo obojí?</h3><div class="vy-opts vy-opts-t">${BODIES.map(k => option('t', k, pick.t === k, BODY_SHORT[k], isNow('t', k))).join('')}</div><p data-vychova-said-t role="status" class="hn-ink vy-said vy-said-t">${saidBody(pick.t, texts)}</p></div>`;
        const skill = !v.sWait ? (v.sFix || !v.tWait ? '' : '<p class="hn-ink-2 vy-text px-0.5">Schopnost teď nevybíráš, do dospělosti ji naučí hračky.</p>')
            : `<div class="vy-group"><h3 class="hn-ink">Schopnost po správné odpovědi</h3><div class="vy-opts vy-opts-s">${SKILLS.map(k => option('s', k, pick.s === k, tail(texts.skill(k)), isNow('s', k))).join('')}</div><p data-vychova-said role="status" class="hn-ink vy-said">${saidHtml(pick.s, texts)}</p></div>`;
        const yes = `<button type="button" data-vychova-yes class="${h.BTN} w-full">${w.left > 1 ? 'Potvrdit a další' : 'Potvrdit'}</button>`;
        return `<div data-vychova-choice="${esc(w.id)}" class="flex flex-col gap-2 short:gap-1.5">
            <div class="flex items-center gap-3">${w.pic}<div class="min-w-0 flex-1"><p class="hn-ink wrap-anywhere text-[16px] font-black leading-tight">${esc(w.name)}</p><p class="hn-ink-2 text-[12px] font-semibold leading-snug">${esc(w.species)}</p></div>${w.total > 1 ? `<span data-vychova-count class="hn-soft hn-ink-2 shrink-0 rounded-full px-2.5 py-1 text-[12px] font-black tabular-nums">${w.at} z ${w.total}</span>` : ''}</div>
            ${forget ? '' : `<p data-vychova-why class="hn-ink-2 vy-text vy-why">${esc(glue(whyText(v, w.masc !== false)))}</p>`}${body}${skill}
            ${forget ? `<p data-vychova-herb-text role="status" class="hn-ink flex items-center justify-center gap-1.5 text-[12.5px] font-black leading-snug">${herb('h-6 w-6 shrink-0 object-contain')}<span>${esc(glue(HERB_TEXT))}</span></p>`
        : '<p data-vychova-forever class="hn-ink flex items-center justify-center gap-1.5 text-[12.5px] font-black leading-snug"><i data-lucide="lock" class="hn-accent h-3.5 w-3.5 shrink-0" aria-hidden="true"></i>Volba je napořád.</p>'}
            ${w.left > 1 ? yes : ''}
            <div class="grid grid-cols-2 gap-2"><button type="button" data-vychova-later${w.back ? ' data-x-back' : ''} class="${h.BTN_SOFT} !px-1.5">${forget ? 'Nechat, jak to je' : 'Nechat na později'}</button>${w.left > 1 ? `<button type="button" data-vychova-all class="${h.BTN_SOFT} !px-1.5">Nechat, co mají</button>` : yes}</div>
        </div>`;
    };
    // Potvrzení, že si všichni zbylí nechají, co mají teď
    const allHtml = (n, counts, h) => `<div data-vychova-all-ask class="flex flex-col gap-3">
            <p class="hn-ink text-[14.5px] font-bold leading-snug">${esc(glue(`${n === 1 ? 'Poslední tvor si nechá' : n < 5 ? `Zbylí ${n} tvorové si nechají` : `Zbylých ${n} tvorů si nechá`}, co ${n > 1 && n < 5 ? 'mají' : 'má'} v Karetním duelu teď: vyšší výdrž a schopnost podle povahy.`))}</p>
            <div class="flex flex-wrap gap-1.5">${[...BODIES, ...SKILLS].filter(k => counts[k]).map(k => `<span class="hn-panel vy-${k} flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[13px] font-black">${icon(k)}${esc(infoOf(k).name)} <span class="tabular-nums">${counts[k]}×</span></span>`).join('')}</div>
            <p class="hn-ink flex items-center gap-1.5 text-[13px] font-black leading-snug"><i data-lucide="lock" class="hn-accent h-4 w-4 shrink-0" aria-hidden="true"></i>Je to napořád, později už to nezměníš.</p>
            <button type="button" data-vychova-all-yes class="${h.BTN} w-full">Ano, nechat všem</button>
            <button type="button" data-vychova-all-no data-x-back class="${h.BTN_SOFT} w-full">Zpět k výběru</button>
        </div>`;

    // ----- Ovladač -----
    // Připomínka a oznámení v bublině počkají, až se scéna usadí; po potvrzení chvíli nejde potvrdit dalšího (dvojí klepnutí)
    const SAY_DELAY = 1500;
    const GUARD_MS = 450;
    const create = (ctx) => {
        const { BTN, BTN_SOFT, busy, deps, dialog, here, isHome, load, Nest: N = Nest, pruvodce, ROW, save, step, thumb, today, bublina, blockers = [] } = ctx;
        const doc = root.document;
        const texts = (sp, masc) => (ctx.duelTexts ? ctx.duelTexts(sp, masc) : null) || PLAIN;
        const textsFor = (state, id) => texts(state.c[id].sp, N.isMasc(state.c[id], state, id));
        const nameOf = (state, id) => state.c[id].name || N.SPECIES[state.c[id].sp].short;
        const seen = (id) => { const r = N.seeVychova(load(), id); if (r.ok) save(r.state); return r.ok; };

        // --- Štítek a jednou věta po krmení a hraní. quiet = Mudrlant zrovna říká něco jiného (objev, fakt), věta počká na příště ---
        const afterCare = (taught, quiet) => {
            const k = keyOf(taught);
            if (!k || quiet) return '';
            if (N.hintSeen(load(), 'vychova')) return chipHtml(k, 'vy-float');
            const r = N.seeHint(load(), 'vychova', today());
            if (r.ok) save(r.state);
            bublina.say(HINT);
            return '';
        };

        // --- Oznámení: text pro okno dospělosti a odhalení karty; seen() zavolá ten, kdo ho opravdu ukázal ---
        const news = (id) => { const state = load(); const c = state.c[id]; return c ? newsText(nameOf(state, id), N.vychovaNews(c)) : ''; };
        // Do řádku okna Noví dospělí tvorové: „posílený útok, Lov“
        const short = (id) => { const n = N.vychovaNews(load().c[id]); return [n.t ? BODY_INFO[n.t].strong : '', n.s ? SKILL_INFO[n.s].name : ''].filter(Boolean).join(', '); };

        // Kdo čeká na volbu a proč, do bubliny a do řádku ve Víc: „3 tvorové vyrostli dřív, než byla ve hře výchova“
        const whoWaits = (state, ids) => {
            const all = ids.map(id => N.vychovaOf(state.c[id], id));
            const [t, s] = [all.some(v => v.tWait), all.some(v => v.sWait)];
            const n = ids.length;
            const masc = n > 1 || N.isMasc(state.c[ids[0]], state, ids[0]);
            const who = (one, few, many, rest) => (n === 1 ? `${nameOf(state, ids[0])} ${one}${masc ? '' : 'a'}` : plural(n, '', `tvorové ${few}`, `tvorů ${many}`)) + rest;
            return {
                // Do bubliny (úzký displej ukazuje větu po větě), jen co z toho hráč má; důvod je ve Víc a v okně volby (hráč 30. 12. 2026:
                // „Co znamená, že dospíval a vyrostl před výchovou?“)
brief: `${n === 1 ? nameOf(state, ids[0]) : plural(n, '', 'tvorové', 'tvorů')} ${n > 1 && n < 5 ? 'můžou' : 'může'} zesílit do duelu`,
                who: !s ? who('dospíval', 'dospívali', 'dospívalo', ' dřív, než byla ve hře výchova') : !t ? who('se hraním naučit schopnost nestihl', 'se hraním naučit schopnost nestihli', 'se hraním naučit schopnost nestihlo', '')
                    : who('vyrostl', 'vyrostli', 'vyrostlo', ' dřív, než byla ve hře výchova'),
                what: t && s ? 'posílení a schopnost' : t ? 'posílení' : 'schopnost', them: n > 1 ? 'jim' : masc ? 'mu' : 'jí'
            };
        };

        // Krátké věty, každá se vejde do bubliny celá: kdo čeká a proč, co se vybírá a kde. Celý důvod je ve Víc a v okně volby
        const waitText = (state, ids = N.vychovaWaiting(state)) => { const x = whoWaits(state, ids); return `${x.brief}. Vyber ${x.them} ${x.what}. Najdeš to pod Víc.`; };

        // --- Bublina: ustálená výchova, kterou žádné okno neukázalo, a jednou připomínka volby ---
        let timer = 0;
        const quietNow = (name) => {
            const wrap = deps.appContent && deps.appContent.firstElementChild;
            return Boolean(wrap && isHome(name) && wrap.dataset.nestScreen === name && here() === name && !busy() && !pruvodce.pending() && !bublina.shown
                && !blockers.some(id => doc.getElementById(id)) && !doc.querySelector('body > [aria-modal="true"]'));
        };
        // Karta fáze nebo karta za dospělost se teprve odhalí: oznámení bude v jejím okně
        const cardWaits = (state, id) => Boolean((state.c[id].kr && N.Cards.unseen(state.c[id].kr).length) || N.extraUnseen(state).some(e => e.id === id && e.kind === 'f4'));
        const speak = (name) => {
            if (!quietNow(name)) return;
            const state = load();
            const id = Object.keys(state.c).sort().find(one => { const n = N.vychovaNews(state.c[one]); return (n.t || n.s) && !cardWaits(state, one); });
            if (id) {
                const text = news(id);
                bublina.say(text);
                if (bublina.shown === text) seen(id);
                return;
            }
            const waiting = N.vychovaWaiting(state);
            if (!waiting.length || N.hintSeen(state, 'vychovaVolba')) return;
            const text = waitText(state, waiting);
            bublina.say(text);
            if (bublina.shown !== text) return;
            const r = N.seeHint(load(), 'vychovaVolba', today());
            if (r.ok) save(r.state);
        };
        const afterPaint = (name) => { if (!doc) return; root.clearTimeout(timer); if (isHome(name)) timer = root.setTimeout(() => speak(name), SAY_DELAY); };
        const finish = () => { if (timer) root.clearTimeout(timer); timer = 0; };

        // --- Řádek ve Víc, dokud někdo čeká ---
        const menuHtml = () => {
            const state = load();
            const ids = N.vychovaWaiting(state);
            const x = ids.length ? whoWaits(state, ids) : null;
            return x ? `<button type="button" data-menu="vychova" class="${ROW} !min-h-[2.75rem] !gap-2.5 !py-1 !pl-2"><span class="vy-pair" aria-hidden="true">${icon('h')}${icon('a')}</span><span class="min-w-0 flex-1"><span class="hn-ink block text-[14px] font-black leading-tight">${TITLE}</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">${esc(glue(`${x.who}. Vyber ${x.them} ${x.what}.`))}</span></span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>` : '';
        };

        // --- Okno volby. only = jen tenhle tvor (z profilu), back = kam po volbě nebo Nechat na později ---
        let win = null;
        const close = () => { const back = win && win.back; win = null; if (back) back(); else deps.closeDialog(); };
        const defaults = (state, id) => { const v = N.vychovaOf(state.c[id], id); return { t: v.t, s: v.s || 'p' }; };
        const draw = (fresh = false) => {
            const state = load();
            // Mezitím mohl tvor dostat výchovu na jiném zařízení nebo odejít: přeskočí se
            const waits = new Set(N.vychovaWaiting(state));
            win.ids = win.ids.filter(id => waits.has(id));
            const id = win.ids[0];
            if (!id) { const done = win.done; close(); if (done) deps.showToast(done > 1 ? 'Vybráno, v Karetním duelu to platí hned a napořád.' : 'Vybráno, v Karetním duelu to platí hned a napořád.'); return; }
            if (win.id !== id) { win.id = id; win.pick = defaults(state, id); }
            const c = state.c[id];
            const v = N.vychovaOf(c, id);
            const total = Math.max(win.total, win.done + win.ids.length);
            const species = N.SPECIES[c.sp].name || N.SPECIES[c.sp].short;
            const overlay = dialog(TITLE, choiceHtml({ id, v, masc: N.isMasc(c, state, id), name: nameOf(state, id), species, pic: thumb(c, 'h-14 w-14 shrink-0 short:h-11 short:w-11', 'stastne'), at: total - win.ids.length + 1, total, left: win.ids.length, pick: win.pick, texts: textsFor(state, id), back: Boolean(win.back) }, { BTN, BTN_SOFT }), onClick);
            const only = win.only;
            const back = win.back;
            step('vychova', () => open({ id: only, back }));
            deps.renderIcons(overlay);
            const yes = overlay && fresh ? overlay.querySelector('[data-vychova-yes]') : null;
            if (yes) { yes.disabled = true; root.setTimeout(() => { yes.disabled = false; }, GUARD_MS); }
        };
        const drawAll = () => {
            const state = load();
            const waits = new Set(N.vychovaWaiting(state));
            const ids = win.ids.filter(id => waits.has(id));
            const overlay = dialog(TITLE, allHtml(ids.length, tally(state, ids), { BTN, BTN_SOFT }), onClick);
            step('vychova:vsem', null);
            deps.renderIcons(overlay);
        };
        // Zapíše volbu a hned i to, že ji hráč viděl (nic se mu už oznamovat nebude)
        const choose = (state, id, pick) => {
            const r = N.chooseVychova(state, id, pick);
            if (!r.ok) return state;
            const s = N.seeVychova(r.state, id);
            return s.ok ? s.state : r.state;
        };
        // --- Bylinka zapomnění (oddíl 138): stejné okno pro jednoho dospělého tvora, předvolené je to, co umí teď ---
        const drawForget = () => {
            const state = load();
            const info = N.forgetInfo(state, win.id);
            if (!info || !info.have) { close(); return; }
            const c = state.c[win.id];
            if (!win.pick.t) win.pick = { t: info.t, s: info.s };
            const overlay = dialog(N.ITEMS[N.FORGET_ITEM].name, choiceHtml({ id: win.id, name: nameOf(state, win.id), species: N.SPECIES[c.sp].name || N.SPECIES[c.sp].short, pic: thumb(c, 'h-14 w-14 shrink-0 short:h-11 short:w-11', 'stastne'), total: 1, left: 1, pick: win.pick, texts: textsFor(state, win.id), back: Boolean(win.back), forget: { t: info.t, s: info.s } }, { BTN, BTN_SOFT }), onClick);
            const { id, back } = win;
            step('bylinka', () => forget({ id, back }));
            deps.renderIcons(overlay);
        };
        // Potvrzeno: teprve teď se Bylinka spotřebuje. Stejnou volbu hra nevezme a řekne to na místě
        const useHerb = (yes) => {
            const r = N.forgetVychova(load(), win.id, win.pick);
            if (!r.ok) { yes.closest('[data-vychova-choice]').querySelector('[data-vychova-herb-text] span').textContent = r.reason; return; }
            save(r.state);
            const [name, pick] = [nameOf(r.state, win.id), win.pick];
            close();
            deps.showToast(`Hotovo. ${newsText(name, pick)}`);
        };
        const onClick = (event) => {
            if (!win) return;
            const on = (sel) => event.target.closest(sel);
            const pick = on('[data-vychova-pick]');
            if (pick) {
                const [half, k] = pick.dataset.vychovaPick.split(':');
                win.pick = { ...win.pick, [half]: k };
                pick.closest('.vy-opts').querySelectorAll('[data-vychova-pick]').forEach(el => { el.setAttribute('aria-pressed', String(el === pick)); el.classList.toggle('vy-opt-on', el === pick); });
                const said = half === 's' ? pick.closest('.vy-group').querySelector('[data-vychova-said]') : null;
                if (said) said.innerHTML = saidHtml(k, textsFor(load(), win.id));
                const saidT = half === 't' ? pick.closest('.vy-group').querySelector('[data-vychova-said-t]') : null;
                if (saidT) saidT.innerHTML = saidBody(k, textsFor(load(), win.id));
                return;
            }
            if (win.forget && on('[data-vychova-yes]')) { useHerb(on('[data-vychova-yes]')); return; }
            if (on('[data-vychova-yes]')) {
                const before = load();
                const after = choose(before, win.id, win.pick);
                if (after !== before) { save(after); win.done += 1; }
                win.ids.shift();
                draw(true);
                return;
            }
            if (on('[data-vychova-later]')) { close(); return; }
            if (on('[data-vychova-all]')) { drawAll(); return; }
            if (on('[data-vychova-all-no]')) { draw(true); return; }
            if (on('[data-vychova-all-yes]')) {
                let state = load();
                const waits = new Set(N.vychovaWaiting(state));
                for (const id of win.ids.filter(one => waits.has(one))) { const v = N.vychovaOf(state.c[id], id); state = choose(state, id, { t: v.t, s: v.s || 'p' }); }
                save(state);
                close();
                deps.showToast('Hotovo, všichni si nechali, co měli.');
            }
        };
        const open = ({ id = '', back = null } = {}) => {
            const ids = id ? [id] : orderOf(load());
            win = { ids, only: id, back, id: '', pick: {}, total: ids.length, done: 0 };
            draw();
        };

        const forget = ({ id, back = null }) => { win = { ids: [id], only: id, back, id, pick: {}, total: 1, done: 0, forget: true }; drawForget(); };

        return { afterCare, afterPaint, finish, forget, menuHtml, news, open, seen, short, waitText };
    };
    return {
        aboutRow, afterLabel, allHtml, BODY_FX, BODY_SHORT, bodyAt, chipHtml, choiceHtml, create, HERB_TEXT, HINT, icon, keyOf, newsText, orderOf, paintPins, panels, PLAIN, purpose, SKILL_FX, summary, tally, tapSkill, textsOf, TITLE
    };
});

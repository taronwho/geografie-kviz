// Hnízdo: výchova na obrazovkách (docs/sovicka/135-vychova-a-predmety.md, oddíl 135.6), část ovladače nest-ui.js. Pravidla jsou
// v nest-vychova.js, tady je jen to, co hráč vidí:
// - štítek na kartě jídla a hračky („Posílí útok“, „Učí lovu“), věta v Zásobě a v Tržnici, malý štítek nad tvorem po krmení a hraní,
// - výchova v profilu: posuvník těla, žetony schopností a kolik dní zbývá (záložka Duel, duel-profil-ui.js), řádek na záložce O tvorovi,
// - oznámení, že se tělo nebo schopnost ustálily (do okna dospělosti a do odhalení karty, jinak bublina Mudrlanta), každé jednou,
// - okno volby pro tvory, kteří vyrostli dřív, řádek ve Víc a jednou připomínka v bublině,
// - Bylinka zapomnění (oddíl 138): tlačítko na záložce Duel dospělého tvora, jen když ji hráč má, a stejné okno pro nový výběr.
// Karetní duel se načítá až na požádání (duel-nacteni.js), proto nic z tohohle souboru na duel-*.js nezávisí: co přesně tělo a schopnost
// v duelu dělají, řekne duel-texty.js (bodyText, skillText, bodyAdvice), když je po ruce, jinak krátké věty BODY_FX a SKILL_FX.
// Žádné inline styly (CSP), dynamické hodnoty přes style.setProperty.
(function (root, factory) {
    const node = typeof module === 'object' && module.exports;
    const api = factory(root, node ? require('./nest.js') : root.MudrlantNest);
    if (node) module.exports = api;
    else root.MudrlantNestVychovaUi = api;
})(typeof self !== 'undefined' ? self : this, (root, Nest) => {
    'use strict';
    const { BODY_INFO, SKILL_INFO, FOOD_BODY, TOY_SKILL } = Nest;
    const BODIES = ['h', 'a'];
    const SKILLS = ['r', 'l', 's', 'p'];
    // Jeden klíč = jedna věc všude: a útok, h výdrž, r rychlost, l lov, s uspávání, p pomoc. Kreslené ikony jsou z duelu, barva .vy-<klíč>
    const ART = { a: 'stat-utok', h: 'stat-vydrz', r: 'sym-blesk', l: 'sym-terc', s: 'sym-zzz', p: 'sym-vlajka' };
    // Co tělo a schopnost v duelu dělají, dokud nejsou po ruce věty z duel-texty.js (stejné pravidlo jako tabulka v oddílu 135.1)
    const BODY_FX = { a: 'Útok o 1 vyšší.', h: 'Výdrž o 1 vyšší, a když správně odpovíš, ještě o 1.' };
    const SKILL_FX = {
        r: 'Když správně odpovíš, smí zaútočit hned.', l: 'Když správně odpovíš, tvor soupeře s nejvyšším útokem ztratí 1 výdrž.',
        s: 'Když správně odpovíš, tvor soupeře s nejvyšším útokem nesmí v příštím tahu útočit.', p: 'Když správně odpovíš, ostatní tvoji tvorové na poli mají výdrž o 1 vyšší.'
    };
    // Slovo „tělo“ hráč nikde neuvidí, píše se rovnou útok a výdrž (přání uživatele 27. 12. 2026, hlídá test)
    const HINT = 'Jídlo posiluje útok, nebo výdrž. Hraní učí schopnost do duelu.';
    const TITLE = 'Výchova';

    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    // Jednopísmenné předložky a spojky nezůstanou na konci řádku
    const glue = (text) => String(text).replace(/(?<=^|[\s>])([vVkKsSzZoOuUaAiI]) /g, '$1\u00a0').replace(/ (\d+)/g, '\u00a0$1');
    const cap = (text) => text.charAt(0).toLocaleUpperCase('cs') + text.slice(1);
    const lower = (text) => text.charAt(0).toLocaleLowerCase('cs') + text.slice(1);
    const plural = (n, one, few, many) => `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
    const days = (n) => plural(n, 'den', 'dny', 'dní');
    const infoOf = (k) => BODY_INFO[k] || SKILL_INFO[k];
    const keyOf = (teach) => (teach && (teach.t || teach.s)) || '';
    const icon = (k, cls = 'vy-ico') => `<img src="icons/duel/${ART[k]}.webp" alt="" class="${cls}" draggable="false">`;

    // ----- Štítek: ikona a slovo -----
    const chipHtml = (k, cls = '') => (infoOf(k) ? `<span data-vychova-chip="${k}" class="vy-fx vy-${k}${cls ? ` ${cls}` : ''}">${icon(k, 'vy-fx-ico')}<span>${esc(infoOf(k).gives)}</span></span>` : '');
    // Věta v Zásobě a v Tržnici bez ohledu na to, kdo je zrovna doma ('' = věc nic neučí)
    const purpose = (itemId) => { const k = FOOD_BODY[itemId] || TOY_SKILL[itemId]; return k ? `${infoOf(k).gives}.` : ''; };

    // ----- Věty o účinku: { body(k), skill(k), advice }. T = duel-texty.js, nebo null -----
    const sentence = (text) => { const t = String(text || '').trim(); return t ? cap(/[.!?]$/.test(t) ? t : `${t}.`) : ''; };
    const textsOf = (T, sp = '', advice = '') => ({
        body: (k) => sentence(T && T.bodyText && T.bodyText(k)) || BODY_FX[k] || '',
        skill: (k) => sentence(T && T.skillText && T.skillText(k, sp)) || SKILL_FX[k] || '',
        advice: T && T.bodyAdvice ? T.bodyAdvice(sp) || '' : advice
    });
    const PLAIN = textsOf(null);
    // Za nadpisem „Posílený útok:“ se slovo útok neopakuje („o 1 vyšší“)
    const afterLabel = (k, text) => { const word = `${BODY_INFO[k].name} `; return text.startsWith(word) ? text.slice(word.length) : lower(text); };
    // Do malých míst stačí první věta (výjimky jsou v celém vysvětlení karty pod lupou): na nízkém displeji se další věty schovají,
    // do dlaždice pod nadpis „když správně odpovíš“ jde jen zbytek první věty
    const firstOf = (text) => (String(text).match(/^.*?[.!?](?=\s|$)/) || [String(text)])[0];
    const effectHtml = (text) => { const first = firstOf(text); const rest = text.slice(first.length).trim(); return `${esc(first)}${rest ? `<span class="hn-pf-hide-short"> ${esc(rest)}</span>` : ''}`; };
    const tail = (text) => cap(firstOf(text).replace(/^Když správně odpovíš, /, ''));

    // ----- Souhrn na jeden řádek (záložka O tvorovi): „Útok a Lov“, „Zatím výdrž a Rychlost“, „Útok, zatím Lov“ -----
    const summary = (v) => {
        const t = BODY_INFO[v.t].name;
        const s = v.s ? SKILL_INFO[v.s].name : '';
        if (v.tFix && v.sFix) return `${t} a ${s}`;
        if (v.tFix) return s ? `${t}, zatím ${s}` : t;
        return `Zatím ${lower(t)}${s ? ` a ${s}` : ''}`;
    };
    // Věta, že se výchova ustálila. news = { t, s } z Nest.vychovaNews
    const newsText = (name, news) => (!news || (!news.t && !news.s) ? '' : `${name} má v duelu ${[news.t ? BODY_INFO[news.t].has : '', news.s ? `schopnost ${SKILL_INFO[news.s].name}` : ''].filter(Boolean).join(' a ')}.`);

    // ----- Profil: posuvník těla -----
    // Kde je jezdec: podíl dnů na útok, bez dnů uprostřed; kraje zůstanou v dráze
    const bodyAt = (body) => { const all = body.h + body.a; return all ? Math.round(8 + (body.a / all) * 84) : 50; };
    // Co zatím vychází a co se k druhu hodí, na jeden řádek: „Zatím vychází útok, víc se hodí výdrž.“ advice = 'a', 'h', '' (obojí stejně)
    const bodyLine = (v, advice) => {
        const all = v.body.h + v.body.a;
        const word = (k) => `<b>${lower(BODY_INFO[k].name)}</b>`;
        if (!all) return `Zatím nerozhodnuto, ${advice ? `víc se hodí ${word(advice)}` : 'hodí se obojí'}.`;
        const now = `${v.body.h === v.body.a ? 'O vlásek vede' : 'Zatím vychází'} ${word(v.t)}`;
        return !advice ? `${now}, hodí se obojí.` : advice === v.t ? `${now} a ${v.t === 'a' ? 'ten' : 'ta'} se hodí nejvíc.` : `${now}, víc se hodí ${word(advice)}.`;
    };
    // Na nízkém displeji zůstane jen první řádek (co čím roste, je na kartách jídla)
    const FOOD_TEXT = 'Útok posílí maso, ryby a hmyz, výdrž rostliny, semínka a sušenky.';
    const left = (n) => `<span class="vy-left">ustálí se za ${days(n)}</span>`;
    const bodyPanel = (v, texts) => `<section data-vychova-body="${v.t}" class="hn-panel vy-box">
            <div class="vy-head"><h3 class="hn-ink">Útok, nebo výdrž</h3>${left(v.leftBody)}</div>
            <div class="vy-scale" role="img" aria-label="Výdrž ${days(v.body.h)}, útok ${days(v.body.a)}">
                <span class="vy-end vy-h">${icon('h')}<span><b>Výdrž</b><i>${days(v.body.h)}</i></span></span>
                <span class="vy-bar"><span class="vy-pin" data-vychova-at="${bodyAt(v.body)}"></span></span>
                <span class="vy-end vy-end-r vy-a"><span><b>Útok</b><i>${days(v.body.a)}</i></span>${icon('a')}</span>
            </div>
            <p class="hn-ink-2 vy-text"><span data-vychova-advice="${texts.advice || 'oboji'}">${glue(bodyLine(v, texts.advice))}</span><span class="hn-pf-hide-short"> ${glue(`${v.body.h + v.body.a ? '' : 'Když nic nepřevládne, posílí se výdrž. '}${FOOD_TEXT}`)}</span></p>
        </section>`;

    // ----- Profil: žetony schopností -----
    // Klepnutí na žeton ukáže, co schopnost dělá a z čeho se učí (tapSkill), bez klepnutí ta, která teď vede
    const skillLine = (v, k, texts) => {
        if (!k) return 'Schopnost se ukáže s povahou, nebo ji naučí hračka. Klepni a uvidíš, z čeho se učí.';
        const name = `<b>${esc(SKILL_INFO[k].name)}</b>`;
        const now = v.s !== k ? `${name}: ` : `<span class="hn-pf-hide-short">Zatím vychází </span>${name}${v.nature ? ' podle povahy' : ''}. `;
        const does = texts.skill(k);
        return `${now}${effectHtml(v.s === k ? does : lower(does))} Učí: ${esc(SKILL_INFO[k].from)}.`;
    };
    const chipOf = (v, k) => `<button type="button" data-vychova-skill="${k}" aria-pressed="${v.s === k}" aria-label="${esc(`${SKILL_INFO[k].name}, ${days(v.skill[k])}${v.s === k ? ', zatím vychází' : ''}`)}" class="vy-token${v.s === k ? ' vy-lead' : ''}">${icon(k, 'vy-token-ico')}<b>${esc(SKILL_INFO[k].name)}</b><i>${days(v.skill[k])}</i></button>`;
    const skillPanel = (v, texts) => `<section data-vychova-skills="${v.s}" class="hn-panel vy-box">
            <div class="vy-head"><h3 class="hn-ink">Schopnost podle her</h3>${left(v.leftSkill)}</div>
            <div class="vy-tokens">${SKILLS.map(k => chipOf(v, k)).join('')}</div>
            <p class="hn-ink-2 vy-text" data-vychova-line>${glue(skillLine(v, v.s, texts))}</p>
        </section>`;
    // Ťuknutí na žeton: věta pod nimi se vymění na místě (bez překreslení okna)
    const tapSkill = (button, v, texts) => {
        const k = button.dataset.vychovaSkill;
        const box = button.closest('[data-vychova-skills]');
        if (!box || !SKILL_INFO[k] || !v) return;
        box.querySelectorAll('[data-vychova-skill]').forEach(el => el.setAttribute('aria-pressed', String(el === button)));
        box.querySelector('[data-vychova-line]').innerHTML = glue(skillLine(v, k, texts));
    };

    // ----- Profil: co už je hotové nebo čeká na volbu (řádky pod Odkud je síla) -----
    const settledRow = (half, k, text) => `<p data-vychova-row="${half}" class="vy-row">${icon(k)}<span><b>${esc(half === 't' ? cap(BODY_INFO[k].strong) : `Schopnost ${SKILL_INFO[k].name}`)}:</b> ${effectHtml(half === 't' ? afterLabel(k, text) : lower(text))}</span></p>`;
    const rowsHtml = (v, texts) => [
        v.tFix || v.tWait ? settledRow('t', v.t, texts.body(v.t)) : '',
        (v.sFix || v.sWait) && v.s ? settledRow('s', v.s, texts.skill(v.s)) : ''
    ].join('');
    const waitHtml = (v, ro) => (!v.tWait && !v.sWait ? '' : ro ? '<p data-vychova-wait class="vy-text">Výchova čeká na volbu, do té doby platí tohle.</p>'
        : `<div data-vychova-wait class="vy-wait"><p><span class="hn-pf-hide-short">Do volby platí tohle. </span>${v.tWait && v.sWait ? 'Obojí' : v.tWait ? 'Útok, nebo výdrž' : 'Schopnost'} si jednou vybereš.</p><button type="button" data-vychova-choose class="vy-choose">Vybrat</button></div>`);
    // Bylinka zapomnění: hráč ji má a tvor má výchovu hotovou, vybrat ji jde znovu
    const herb = (cls = 'vy-herb') => `<img src="${esc(Nest.itemArt(Nest.FORGET_ITEM))}" alt="" class="${cls}" draggable="false">`;
    const forgetHtml = () => `<div data-vychova-herb class="vy-wait">${herb()}<p>Máš Bylinku zapomnění: útok nebo výdrž i schopnost můžeš vybrat znovu.</p><button type="button" data-vychova-forget class="vy-choose">Změnit</button></div>`;
    // Celá výchova do záložky Duel. settled = řádky do okénka Odkud je síla ('' = ještě nic), growing = co se teprve rozhoduje,
    // forget = hráč má Bylinku zapomnění pro tohohle tvora; row = je tu řádek s tlačítkem (volba nebo Bylinka)
    const panels = (v, { texts = PLAIN, ro = false, forget = false } = {}) => {
        const row = waitHtml(v, ro) + (forget && !ro && v.tFix && v.sFix ? forgetHtml() : '');
        return {
            settled: rowsHtml(v, texts) + row,
            growing: `${!v.tFix && !v.tWait ? bodyPanel(v, texts) : ''}${!v.sFix && !v.sWait ? skillPanel(v, texts) : ''}`,
            row: !!row
        };
    };
    // Řádek na záložce O tvorovi. to: 'volba' (otevře volbu), 'duel' (záložka Duel), '' = jen text. Na nízkém displeji je první záložka
    // plná, tam výchovu ukáže jen záložka Duel (kdo čeká na volbu, má na ní tečku). Bez duelu zůstane řádek všude
    const aboutRow = (v, { ro = false, duel = false } = {}) => {
        if (!v) return '';
        const wait = v.tWait || v.sWait;
        const to = ro ? '' : wait ? 'volba' : duel ? 'duel' : '';
        const body = `<span class="hn-disc flex h-7 w-7 shrink-0 items-center justify-center rounded-full short:h-6 short:w-6" aria-hidden="true">${icon(v.t, 'h-5 w-5 object-contain short:h-[1.1rem] short:w-[1.1rem]')}</span>
            <span class="hn-pf-body min-w-0 flex-1"><span class="hn-pf-lab hn-ink-2 block text-[11px] font-bold leading-tight">${TITLE}</span><span class="hn-ink block text-[13px] font-black leading-snug">${wait ? 'Čeká na volbu' : esc(glue(summary(v)))}</span></span>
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
    // w = { id, v, name, species, pic, at, total, left, pick: { t, s }, texts, back (otevřeno z profilu),
    //   forget: { t, s } = co umí teď, když jde o nový výběr s Bylinkou, why = proč to teď nejde potvrdit }, h = { BTN, BTN_SOFT }
    const HERB_TEXT = 'Bylinka se spotřebuje, až volbu potvrdíš.';
    const choiceHtml = (w, h) => {
        const { texts, pick, forget } = w;
        const v = forget ? { tWait: true, sWait: true } : w.v;
        const isNow = (half, k) => Boolean(forget) && forget[half] === k;
        const body = !v.tWait ? '' : `<div class="vy-group"><div class="vy-ask"><h3 class="hn-ink">Útok, nebo výdrž?</h3>${texts.advice ? `<span class="vy-tip" data-vychova-tip="${texts.advice}">Víc se hodí ${lower(BODY_INFO[texts.advice].name)}</span>` : ''}</div><div class="vy-opts">${BODIES.map(k => option('t', k, pick.t === k, cap(afterLabel(k, texts.body(k))), isNow('t', k))).join('')}</div></div>`;
        const skill = !v.sWait ? (v.sFix || !v.tWait ? '' : '<p class="hn-ink-2 vy-text px-0.5">Schopnost se dál učí hraním, tu teď vybírat nemusíš.</p>')
            : `<div class="vy-group"><h3 class="hn-ink">Schopnost, když správně odpovíš</h3><div class="vy-opts">${SKILLS.map(k => option('s', k, pick.s === k, tail(texts.skill(k)), isNow('s', k))).join('')}</div></div>`;
        return `<div data-vychova-choice="${esc(w.id)}" class="flex flex-col gap-2 short:gap-1.5">
            <div class="flex items-center gap-3">${w.pic}<div class="min-w-0 flex-1"><p class="hn-ink wrap-anywhere text-[16px] font-black leading-tight">${esc(w.name)}</p><p class="hn-ink-2 text-[12px] font-semibold leading-snug">${esc(w.species)}</p></div>${w.total > 1 ? `<span data-vychova-count class="hn-soft hn-ink-2 shrink-0 rounded-full px-2.5 py-1 text-[12px] font-black tabular-nums">${w.at} z ${w.total}</span>` : ''}</div>
            ${body}${skill}
            ${forget ? `<p data-vychova-herb-text role="status" class="hn-ink flex items-center justify-center gap-1.5 text-[12.5px] font-black leading-snug">${herb('h-6 w-6 shrink-0 object-contain')}<span>${esc(glue(HERB_TEXT))}</span></p>`
        : '<p data-vychova-forever class="hn-ink flex items-center justify-center gap-1.5 text-[12.5px] font-black leading-snug"><i data-lucide="lock" class="hn-accent h-3.5 w-3.5 shrink-0" aria-hidden="true"></i>Volba je napořád.</p>'}
            <button type="button" data-vychova-yes class="${h.BTN} w-full">${w.left > 1 ? 'Potvrdit a další' : 'Potvrdit'}</button>
            <div class="grid ${w.left > 1 ? 'grid-cols-2 ' : ''}gap-2"><button type="button" data-vychova-later${w.back ? ' data-x-back' : ''} class="${h.BTN_SOFT} !px-1.5">${forget ? 'Nechat, jak to je' : 'Nechat na později'}</button>${w.left > 1 ? `<button type="button" data-vychova-all class="${h.BTN_SOFT} !px-1.5">Nechat, co mají</button>` : ''}</div>
        </div>`;
    };
    // Potvrzení, že si všichni zbylí nechají, co mají teď
    const allHtml = (n, counts, h) => `<div data-vychova-all-ask class="flex flex-col gap-3">
            <p class="hn-ink text-[14.5px] font-bold leading-snug">${esc(glue(`${n === 1 ? 'Poslední tvor si nechá' : n < 5 ? `Zbylí ${n} tvorové si nechají` : `Zbylých ${n} tvorů si nechá`}, co ${n > 1 && n < 5 ? 'mají' : 'má'} teď: výdrž a schopnost podle povahy.`))}</p>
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
        const texts = (sp) => (ctx.duelTexts ? ctx.duelTexts(sp) : null) || PLAIN;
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
            const n = waiting.length;
            const text = `${n === 1 ? `${nameOf(state, waiting[0])} čeká` : plural(n, '', 'tvorové čekají', 'tvorů čeká')} na výchovu do duelu. Najdeš ji pod Víc.`;
            bublina.say(text);
            if (bublina.shown !== text) return;
            const r = N.seeHint(load(), 'vychovaVolba', today());
            if (r.ok) save(r.state);
        };
        const afterPaint = (name) => { if (!doc) return; root.clearTimeout(timer); if (isHome(name)) timer = root.setTimeout(() => speak(name), SAY_DELAY); };
        const finish = () => { if (timer) root.clearTimeout(timer); timer = 0; };

        // --- Řádek ve Víc, dokud někdo čeká ---
        const menuHtml = () => {
            const n = N.vychovaWaiting(load()).length;
            return n ? `<button type="button" data-menu="vychova" class="${ROW} !min-h-[2.75rem] !gap-2.5 !py-1 !pl-2"><span class="vy-pair" aria-hidden="true">${icon('h')}${icon('a')}</span><span class="min-w-0 flex-1"><span class="hn-ink block text-[14px] font-black leading-tight">${TITLE}</span><span class="hn-ink-2 block wrap-anywhere text-[11px] font-semibold leading-snug">${esc(`Na volbu ${n >= 2 && n <= 4 ? 'čekají' : 'čeká'} ${plural(n, 'tvor', 'tvorové', 'tvorů')}`)}</span></span><i data-lucide="chevron-right" class="hn-ink-2 h-4 w-4 shrink-0"></i></button>` : '';
        };

        // --- Okno volby. only = jen tenhle tvor (z profilu), back = kam po volbě nebo Nechat na později ---
        let win = null;
        const close = () => { const back = win && win.back; win = null; if (back) back(); else deps.closeDialog(); };
        const defaults = (state, id) => { const v = N.vychovaOf(state.c[id], id); return { t: texts(state.c[id].sp).advice || v.t, s: v.s || 'p' }; };
        const draw = (fresh = false) => {
            const state = load();
            // Mezitím mohl tvor dostat výchovu na jiném zařízení nebo odejít: přeskočí se
            const waits = new Set(N.vychovaWaiting(state));
            win.ids = win.ids.filter(id => waits.has(id));
            const id = win.ids[0];
            if (!id) { const done = win.done; close(); if (done) deps.showToast(done > 1 ? 'Hotovo, výchova je vybraná.' : 'Hotovo, tohle už zůstane.'); return; }
            if (win.id !== id) { win.id = id; win.pick = defaults(state, id); }
            const c = state.c[id];
            const v = N.vychovaOf(c, id);
            const total = Math.max(win.total, win.done + win.ids.length);
            const species = N.SPECIES[c.sp].name || N.SPECIES[c.sp].short;
            const overlay = dialog(TITLE, choiceHtml({ id, v, name: nameOf(state, id), species, pic: thumb(c, 'h-14 w-14 shrink-0 short:h-11 short:w-11', 'stastne'), at: total - win.ids.length + 1, total, left: win.ids.length, pick: win.pick, texts: texts(c.sp), back: Boolean(win.back) }, { BTN, BTN_SOFT }), onClick);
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
            const overlay = dialog(N.ITEMS[N.FORGET_ITEM].name, choiceHtml({ id: win.id, name: nameOf(state, win.id), species: N.SPECIES[c.sp].name || N.SPECIES[c.sp].short, pic: thumb(c, 'h-14 w-14 shrink-0 short:h-11 short:w-11', 'stastne'), total: 1, left: 1, pick: win.pick, texts: texts(c.sp), back: Boolean(win.back), forget: { t: info.t, s: info.s } }, { BTN, BTN_SOFT }), onClick);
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
                deps.showToast('Hotovo, všichni mají výchovu.');
            }
        };
        const open = ({ id = '', back = null } = {}) => {
            const ids = id ? [id] : orderOf(load());
            win = { ids, only: id, back, id: '', pick: {}, total: ids.length, done: 0 };
            draw();
        };

        const forget = ({ id, back = null }) => { win = { ids: [id], only: id, back, id, pick: {}, total: 1, done: 0, forget: true }; drawForget(); };

        return { afterCare, afterPaint, finish, forget, menuHtml, news, open, seen, short };
    };
    return {
        aboutRow, afterLabel, allHtml, BODY_FX, bodyAt, chipHtml, choiceHtml, create, HERB_TEXT, HINT, icon, keyOf, newsText, orderOf, paintPins, panels, PLAIN, purpose, SKILL_FX, summary, tally, tapSkill, textsOf, TITLE
    };
});

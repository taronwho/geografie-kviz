// Hnízdo: Přání dne na obrazovce (docs/sovicka/137-prani-dne.md), část ovladače nest-ui.js. Pravidla a texty jsou v nest-prani-dne.js
// a nest-prani-dne-texty.js, tady je jen to, co hráč vidí:
// - bublina tvora ve scéně s dnešním přáním (jen tam, kde tvor bydlí). Sedí pod tvorem nad tlačítky scény, a když tam jeho nohy nebo
//   ocas sahají, nad hlavou. Místo se počítá z obrázku tvora (průhledné okraje se nepočítají), takže tvora nikdy nezakryje a scéna se
//   kvůli ní nezmenšuje. Když se nevejde nikam (hodně nízké okno), zbude jen kulatá ikona,
// - klepnutí udělá, co jde: jídlo a hračka otevřou svou záložku pod scénou (vytoužená karta je v ní první), procházka a pohádka okno
//   s příběhem, mazlení tvora pomazlí a fotka otevře foťák. Přání, které už dnes splnit nejde, se klepnutím schová,
// - poděkování a peříčka ve stejné bublině po splnění.
// Bublina Mudrlanta a věta „Pamatuju si“ mají přednost: přání nad hlavou se pod nimi schová (src/input.css .hn-prani-nahore) a poděkování
// počká, až dohovoří. Nic neubývá, žádný odpočet, žádné upozornění na jiném místě.
// Čisté části (spot, storyHtml, bubbleHtml, STORY_TITLE) se testují v Node (tests/nest-prani-dne-ui.test.js). Žádné inline styly (CSP):
// poloha přes style.setProperty.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestPraniDneUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Obrázek přání, které nemá předmět; ikona je záloha, dokud se obrázek nenačte
    const ART = { prochazka: 'icons/hnizdo/predmet-prochazka.webp', pohadka: 'icons/hnizdo/predmet-pohadka.webp', fotka: 'icons/hnizdo/ikona-fotak.webp' };
    const ICON = { jidlo: 'heart', hracka: 'heart', prochazka: 'footprints', pohadka: 'book-open', mazleni: 'heart', fotka: 'heart' };
    const STORY_TITLE = { prochazka: 'Procházka', pohadka: 'Pohádka' };
    // Kdo dýchá pod vodou, má místo procházky výlet pod hladinou (obrázek mušle, záloha vlnky)
    const VODA = { title: 'Výlet pod hladinou', tap: 'Klepni a vyražte spolu na výlet', art: 'icons/hnizdo/predmet-musle.webp', icon: 'fish' };
    const isTrip = (p) => Boolean(p.voda) && p.kind === 'prochazka';
    const artOf = (p) => (isTrip(p) ? VODA.art : ART[p.kind] || '');
    const titleOf = (p) => (isTrip(p) ? VODA.title : (p.kind === 'pohadka' && p.story && p.story.title) || STORY_TITLE[p.kind]);
    // Co udělá klepnutí (pro čtečku)
    const TAP = {
        jidlo: 'Klepni a vyber jídlo', hracka: 'Klepni a vyber hračku', prochazka: 'Klepni a jděte ven', pohadka: 'Klepni a vyber, od koho číst',
        mazleni: 'Klepni a pomazli se', fotka: 'Klepni a foť'
    };
    const X_SVG = '<svg viewBox="0 0 24 24" class="hn-prani-x" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    // Jednopísmenné předložky a spojky nezůstanou na konci řádku
    const glue = (text) => String(text).replace(/(?<=^|\s)([vVkKsSzZoOuUaAiI]) /g, '$1\u00a0');

    // ----- Bublina -----
    const artHtml = (kind, src) => `<span class="hn-prani-art" aria-hidden="true">${src ? `<img src="${esc(src)}" alt="" draggable="false">` : `<i data-lucide="${ICON[kind] || 'heart'}"></i>`}</span>`;
    const srcOf = (w, itemArt) => (w.item ? itemArt(w.item) : artOf(w));
    // Co stojí v bublině: přání, u věci, která mezitím došla, i vysvětlení (short = jen vysvětlení, když se obojí nevejde), a když už
    // dnes přání splnit nejde, jen vysvětlení
    const wordsOf = (w, short = false) => (w.status === 'over' ? [w.note] : w.status === 'missing' ? (short ? [w.note] : [w.text, w.note]) : [w.text]);
    // w = Nest.praniDne, name = jméno tvora
    const bubbleHtml = (w, name, { short = false, itemArt = () => '' } = {}) => {
        const [text, note] = wordsOf(w, short);
        const over = w.status === 'over';
        const label = over ? `${name}: ${w.note} Klepnutím bublinu schováš` : `${name} si dnes přeje: ${w.text} ${w.note ? `${w.note} ` : ''}${isTrip(w) ? VODA.tap : TAP[w.kind]}`;
        return `<button type="button" data-action="nest-prani-dne" data-prani-dne="${w.kind}"${isTrip(w) ? ' data-voda' : ''} data-status="${w.status}" aria-label="${esc(label)}" class="hn-prani${over ? ' hn-prani-over' : ''}">
            ${artHtml(w.kind, over ? '' : srcOf(w, itemArt))}<span class="hn-prani-text" lang="cs">${esc(glue(text))}${note ? `<span class="hn-prani-note">${esc(glue(note))}</span>` : ''}</span>${over ? X_SVG : ''}</button>`;
    };
    // Poděkování: stejná bublina, nejde na ni klepnout (tvor pod prstem zůstává)
    const thanksHtml = (t, { feather = () => '' } = {}) => `<div role="status" data-prani-dne-thanks="${t.kind}" class="hn-prani hn-prani-diky">
            ${artHtml('mazleni', '')}<span class="hn-prani-text" lang="cs">${esc(glue(t.text))}</span>${t.feathers ? `<span data-prani-dne-feathers="${t.feathers}" class="hn-prani-plus"><span class="sr-only">Dostáváš peříčka: </span>+${t.feathers}${feather('h-4 w-4')}</span>` : ''}</div>`;

    // ----- Kam s bublinou -----
    // area = { width, floor (spodní mez, nad tlačítky), ceil (horní mez, pod štítky), cx (střed tvora), blocks [{ l, t, r, b }] cedulky
    // vpravo }, size(maxWidth) → { w, h } bubliny, hit(rect) → kolik tvora by zakryla. Vrací { side, x, y, w, h, tail }, nebo null
    const MARGIN = 8;
    const TAIL = 6;
    const clamp = (v, a, b) => Math.min(Math.max(v, a), Math.max(a, b));
    const spot = (area, size, hit) => {
        for (const side of ['dole', 'nahore']) {
            let right = area.width - MARGIN;
            let left = MARGIN;
            let box = size(right - MARGIN);
            const rows = () => (side === 'dole' ? [area.floor - box.h, area.floor] : [area.ceil, area.ceil + box.h]);
            const [top, bottom] = rows();
            const wall = Math.min(...area.blocks.filter(b => b.t < bottom + 2 && b.b > top - 2).map(b => b.l - 6), right);
            // Vlevo může být přepravka se skladem vajec (nest-sklad-ui.js): bublina začne až za ní
            const crate = Math.max(...(area.lefts || []).filter(b => b.t < bottom + 2 && b.b > top - 2).map(b => b.r + 8), left);
            if (wall < right || crate > left) { right = wall; left = crate; box = size(right - left); }
            const [y, end] = rows();
            if (y < area.ceil || end > area.floor) continue;
            const x = Math.round(clamp(area.cx - box.w / 2, left, right - box.w));
            // (ocásek míří k tvorovi, i on má mít místo)
            const rect = { l: x, r: x + box.w, t: side === 'dole' ? y - TAIL + 2 : y, b: side === 'dole' ? end : end + TAIL - 2 };
            if (hit(rect)) continue;
            return { side, x, y: Math.round(y), w: box.w, h: box.h, tail: Math.round(clamp(area.cx - x, 16, box.w - 16)) };
        }
        return null;
    };

    // ----- Okno s příběhem (procházka, pohádka) -----
    // p = prani ze splnPraniDne, h = { BTN, name, pic (obrázek tvora), feather }. Pod pohádkou stojí malým písmem její původ (story.origin).
    // V nízkém okně jsou obrázky u pohádky menší, ať se text vejde bez posouvání (POHADKA_MAX v nest-pohadky.js)
    const storyHtml = (p, h) => `<div data-prani-dne-story="${p.kind}"${isTrip(p) ? ' data-voda' : ''} class="flex flex-col items-center gap-3 short:gap-2.5">
            <div class="flex items-end justify-center gap-2" aria-hidden="true">${h.pic}<span class="hn-prani-pic">${artHtml(p.kind, artOf(p))}</span></div>
            <p data-prani-dne-text class="hn-ink w-full hyphens-auto text-[15px] font-semibold leading-[1.45]" lang="cs">${esc(glue(p.story ? p.story.text : ''))}</p>${p.story && p.story.origin ? `
            <p data-prani-dne-origin class="hn-ink-2 -mt-1.5 w-full text-[11.5px] font-semibold leading-tight">${esc(glue(p.story.origin))}</p>` : ''}
            <div class="hn-panel flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5"><p class="hn-ink min-w-0 flex-1 text-[13.5px] font-semibold leading-snug"><b class="block text-[12px] font-black">${esc(h.name)}</b>${esc(glue(p.thanks))}</p>${p.feathers ? `<span data-prani-dne-feathers="${p.feathers}" class="hn-prani-plus"><span class="sr-only">Dostáváš peříčka: </span>+${p.feathers}${h.feather('h-5 w-5')}</span>` : ''}</div>
            <button type="button" data-close data-autofocus class="${h.BTN} w-full">Super</button>
        </div>`;

    // ----- Od koho dnes číst -----
    // Knížky na výběr před pohádkou (Nest.autoriPohadek): šest na dnešek a pod nimi okno se všemi oblastmi, v oblasti všichni její autoři. Barva hřbetu patří
    // k autorovi napořád. h = { BTN_SOFT, name, pic }
    const BARVY = 8;
    const barva = (id) => [...id].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 997, 7) % BARVY;
    const knihaHtml = (one) => `<button type="button" data-prani-dne-autor="${one.id}" class="hn-kniha hn-kniha-${barva(one.id)}${one.read ? ' hn-kniha-ctena' : ''}"><span class="hn-kniha-j">${esc(glue(one.name))}</span><span class="hn-kniha-k">${esc(glue(one.read ? 'přečteno všechno' : one.info))}</span></button>`;
    const authorsHtml = (list, h) => `<div data-prani-dne-autori class="flex flex-col gap-3 short:gap-2.5">
            <div class="flex items-center gap-2.5">${h.pic}<p class="hn-ink min-w-0 flex-1 text-[15px] font-semibold leading-snug">${esc(h.name)} si poslechne příběh od autora, kterého vybereš.</p></div>
            <div class="hn-knihy">${list.map(knihaHtml).join('')}</div>
            <button type="button" data-prani-dne-vsichni class="${h.BTN_SOFT} w-full">Všichni autoři</button>
        </div>`;
    // Všichni autoři: nejdřív oblast, pak knížky z ní. Hřbety na tlačítku mají barvy prvních knížek té oblasti
    const shelvesHtml = (police) => `<div data-prani-dne-police class="hn-police-list">${police.map(one => `<button type="button" data-prani-dne-oblast="${one.id}" class="hn-police${one.read ? ' hn-kniha-ctena' : ''}"><span class="hn-hrbety" aria-hidden="true">${one.autori.slice(0, 5).map(kniha => `<i class="hn-kniha-${barva(kniha.id)}"></i>`).join('')}</span><span class="min-w-0 flex-1">${esc(glue(one.name))}${one.read ? '<span class="block text-[11px] font-semibold">přečteno všechno</span>' : ''}</span></button>`).join('')}</div>`;
    const shelfHtml = (one, h) => `<div data-prani-dne-oblast-knihy="${one.id}" class="flex flex-col gap-3">
            <button type="button" data-prani-dne-vsichni class="${h.BTN_SOFT} w-full">Zpět na všechny oblasti</button>
            <div class="hn-knihy">${one.autori.map(knihaHtml).join('')}</div>
        </div>`;

    // ----- Ovladač -----
    const START_MS = 900;    // poděkování přijde až po animaci péče
    const LIFE_MS = 5200;    // jak dlouho poděkování zůstane
    const TICK_MS = 200;
    const RETRY_MS = 400;
    const KROK = 'prani-pohadka'; // krok okna pro Zpět v telefonu (nest-zpet-ui.js)
    const MASK = 0.25;       // maska tvora stačí ve čtvrtině velikosti
    const create = (ctx) => {
        const { BTN, BTN_SOFT, busy, calm, deps, dialog, feather, flyFeathers, here, hereId, load, Nest, openPhoto, pet, save, showTab, sound, thumb, today } = ctx;
        const doc = root.document;
        const screen = ctx.root;
        let el = null;
        let thanks = null;      // { id, kind, text, feathers, wait, left, side }
        let hidden = '';        // přání, které hráč schoval („den|id“)
        let after = [];         // co počká, až poděkování nad hlavou zmizí (štítek výchovy)
        let ticker = 0;
        let retry = 0;
        let watch = null;       // ResizeObserver na scéně
        let seen = '';          // velikost scény při posledním rozvržení
        const spots = new Map(); // rozvržení podle tvora, místa a velikosti scény, ať bublina po překreslení neposkočí

        const nameOf = (state, id) => { const c = state.c[id]; return c ? c.name || Nest.SPECIES[c.sp].short : ''; };
        const stageNow = () => {
            const wrap = screen();
            return wrap && wrap.dataset && wrap.dataset.nestScreen === here() ? wrap.querySelector('[data-nest-stage]') : null;
        };
        // Dnešní přání toho, kdo je zrovna na scéně, nebo null (splněné, schované, tvor bydlí jinde)
        const wishNow = () => {
            const w = Nest.praniDne(load(), today());
            return w && w.status !== 'done' && w.place === here() && hidden !== `${w.day}|${w.id}` ? w : null;
        };
        // Předmět, který si tvor přeje, pro karty pod scénou ('' = nic)
        const itemFor = (id, need) => { const w = Nest.praniDne(load(), today()); return w && w.status === 'open' && w.id === id && w.need === need ? w.item : ''; };
        const drop = () => { if (el) el.remove(); el = null; };

        // --- Místo ve scéně ---
        // Kde tvor doopravdy je: jeho obrázek (bez průhledných okrajů, bez toho, co zakryje přední okraj pelíšku) v malé masce
        const maskOf = (stage, s) => {
            const owl = stage.querySelector('[data-nest-creature="owl"]');
            const pic = owl && owl.querySelector('.hn-scale img');
            const id = owl && owl.dataset.owlId;
            const c = id ? load().c[id] : null;
            if (!pic || !c) return null;
            const W = Math.ceil(s.width * MASK);
            const H = Math.ceil(s.height * MASK);
            const canvas = doc.createElement('canvas');
            canvas.width = W;
            canvas.height = H;
            const g = canvas.getContext('2d', { willReadFrequently: true });
            // Poloha z rozvržení, ne z právě běžící animace: střed boxu, velikost podle věku od nohou (88 %), posuny druhu
            const look = Nest.lookOf(c);
            const phase = Nest.phaseOf(c);
            const S = owl.offsetWidth;
            const size = S * Number(owl.querySelector('.hn-scale').dataset.scale || 1);
            const left = owl.offsetLeft - size / 2 + (Nest.dxOf(look, phase) / 100) * size;
            const top = owl.offsetTop + 0.88 * S - 0.88 * size + (Nest.sinkOf(look, phase) / 100) * size;
            g.drawImage(pic, left * MASK, top * MASK, size * MASK, size * MASK);
            g.globalCompositeOperation = 'destination-out';
            stage.querySelectorAll('[data-nest-scene="front"] img').forEach(front => {
                const f = front.getBoundingClientRect();
                if (front.complete && front.naturalWidth) g.drawImage(front, (f.left - s.left) * MASK, (f.top - s.top) * MASK, f.width * MASK, f.height * MASK);
            });
            // Rodič na návštěvě vlevo
            g.globalCompositeOperation = 'source-over';
            const guest = stage.querySelector('.hn-visit');
            if (guest) { const v = guest.getBoundingClientRect(); g.fillRect((v.left - s.left) * MASK, (v.top - s.top) * MASK, v.width * MASK, v.height * MASK); }
            const data = g.getImageData(0, 0, W, H).data;
            return (r) => {
                let n = 0;
                for (let y = Math.max(0, Math.floor(r.t * MASK)); y < Math.min(H, Math.ceil(r.b * MASK)); y++) {
                    for (let x = Math.max(0, Math.floor(r.l * MASK)); x < Math.min(W, Math.ceil(r.r * MASK)); x++) if (data[(y * W + x) * 4 + 3] > 90) n++;
                }
                return n > 1 ? n : 0;
            };
        };
        const areaOf = (stage, s) => {
            const rel = (node) => { const r = node.getBoundingClientRect(); return { l: r.left - s.left, t: r.top - s.top, r: r.right - s.left, b: r.bottom - s.top, on: r.width > 0 }; };
            const low = [...stage.querySelectorAll('[data-action="nest-forest"], [data-action="nest-land-open"], [data-action="nest-photo"], [data-action="nest-menu"], [data-action="nest-build"], [data-place-dots]')].map(rel).filter(r => r.on && r.t > s.height / 2);
            const tags = [...stage.querySelectorAll('[data-nest-tags] > *')].map(rel);
            const owl = stage.querySelector('[data-nest-creature="owl"]');
            return {
                width: s.width, floor: Math.min(...low.map(r => r.t), s.height) - 5, ceil: Math.max(6, ...tags.map(r => r.b + 5)), cx: owl ? owl.offsetLeft : s.width / 2,
                blocks: [...stage.querySelectorAll('[data-place-switch] > *')].map(rel).filter(r => r.on),
                lefts: [...stage.querySelectorAll('[data-action="nest-sklad"]')].map(rel).filter(r => r.on)
            };
        };
        // Nejužší bublina, která má pořád stejně řádků: řádky jsou vyrovnané a bublina nezabírá víc scény, než musí
        const measure = (box) => (limit) => {
            const set = (w) => box.style.setProperty('--hn-prani-w', `${Math.floor(w)}px`);
            // Šířka v desetinách nahoru: zaokrouhlená dolů by jednořádkovou větu zalomila
            const wide = () => Math.ceil(parseFloat(root.getComputedStyle(box).width));
            set(limit);
            const h = box.offsetHeight;
            let w = wide();
            for (let next = w - 8; next >= 110; next -= 8) { set(next); if (box.offsetHeight > h) break; w = next; }
            set(w);
            return { w: wide(), h: box.offsetHeight };
        };
        // Rozvrhne bublinu do scény. builds = funkce, které ji postaví (první, která se vejde, vyhrává)
        const settle = (stage, builds, key) => {
            const s = stage.getBoundingClientRect();
            if (!s.width || !s.height) return;
            const put = (html) => {
                drop();
                const holder = doc.createElement('div');
                holder.innerHTML = html.trim();
                el = holder.firstElementChild;
                stage.appendChild(el);
                deps.renderIcons(el);
                const pic = el.querySelector('.hn-prani-art img');
                if (pic) pic.addEventListener('error', () => noPic(pic), { once: true });
                return el;
            };
            const at = (p, build) => {
                el.style.setProperty('--hn-prani-w', `${p.w}px`);
                el.style.setProperty('--hn-prani-x', `${p.x}px`);
                el.style.setProperty('--hn-prani-y', `${p.y}px`);
                el.style.setProperty('--hn-prani-tail', `${p.tail || 0}px`);
                el.classList.add(p.mini ? 'hn-prani-mini' : `hn-prani-${p.side}`);
                if (thanks) thanks.side = p.side;
                spots.set(key, { ...p, build });
            };
            const known = spots.get(key);
            if (known) { put(builds[known.build]()); at(known, known.build); return; }
            const hit = maskOf(stage, s) || (() => 0);
            const area = areaOf(stage, s);
            for (let i = 0; i < builds.length; i++) {
                const p = spot(area, measure(put(builds[i]())), hit);
                if (p) { at(p, i); return; }
            }
            // Nikam se nevejde: jen ikona, kde tvor není
            const size = 40;
            const y = clamp(area.floor - size, area.ceil, area.floor);
            const free = [[MARGIN, y], [MARGIN, area.ceil]].find(([x, t]) => !hit({ l: x, r: x + size, t, b: t + size })) || [MARGIN, y];
            at({ side: 'dole', x: free[0], y: free[1], w: size, h: size, mini: true }, builds.length - 1);
        };
        // Obrázek chybí (ještě není nakreslený, nebo je hráč bez připojení): kreslená ikona
        const noPic = (pic) => {
            const box = pic.parentElement;
            const holder = pic.closest('[data-prani-dne], [data-prani-dne-story]');
            if (!box || !holder) return;
            const icon = 'voda' in holder.dataset ? VODA.icon : ICON[holder.dataset.praniDne || holder.dataset.praniDneStory] || 'heart';
            box.innerHTML = `<i data-lucide="${icon}"></i>`;
            deps.renderIcons(box);
        };
        // Vykreslí poděkování, nebo přání; fresh = s náběhem
        const mount = (fresh = false) => {
            root.clearTimeout(retry);
            drop();
            const stage = doc && stageNow();
            if (!stage) return;
            const state = load();
            const talk = thanks && thanks.wait <= 0 && hereId(state) === thanks.id ? thanks : null;
            const w = thanks ? null : wishNow();
            if (!talk && !w) return;
            const owl = stage.querySelector('[data-nest-creature="owl"]');
            // Proměna, líhnutí, posun mezi místy: počká
            if (busy() || !owl) { retry = root.setTimeout(() => mount(fresh), RETRY_MS); return; }
            const pics = [owl.querySelector('.hn-scale img'), ...stage.querySelectorAll('[data-nest-scene="front"] img')].filter(Boolean);
            const waits = pics.filter(pic => !pic.complete);
            if (waits.length) {
                Promise.all(waits.map(pic => pic.decode().catch(() => {}))).then(() => { if (stage.isConnected && !el) mount(true); });
                return;
            }
            const s = stage.getBoundingClientRect();
            seen = `${Math.round(s.width)}x${Math.round(s.height)}`;
            const where = [here(), pics.map(pic => pic.getAttribute('src')).join(), owl.querySelector('.hn-scale').dataset.scale, seen, stage.querySelectorAll('[data-place-switch] > :not(.hidden)').length, stage.querySelectorAll('[data-nest-tags] > *').length, Boolean(stage.querySelector('.hn-visit'))].join('|') + (stage.querySelector('[data-action="nest-sklad"]') ? '|sklad' : '');
            const name = nameOf(state, hereId(state));
            if (talk) settle(stage, [() => thanksHtml(talk, { feather })], `${where}|diky|${talk.text}`);
            else settle(stage, [false, ...(w.status === 'missing' ? [true] : [])].map(short => () => bubbleHtml(w, name, { short, itemArt: Nest.itemArt })), `${where}|${w.id}|${w.kind}|${w.status}|${w.text}`);
            if (el && fresh && !calm()) el.classList.add('hn-prani-in');
            // Scéna změní velikost (otočení telefonu, hlavička po načtení profilu): nové rozvržení
            if (typeof root.ResizeObserver === 'function') {
                if (!watch) watch = new root.ResizeObserver(() => { const now = stageNow(); if (!now || !el) return; const r = now.getBoundingClientRect(); if (`${Math.round(r.width)}x${Math.round(r.height)}` !== seen) mount(); });
                watch.disconnect();
                watch.observe(stage);
            }
        };

        // --- Poděkování ---
        const free = () => { const list = after; after = []; list.forEach(fn => fn()); };
        const over = () => { root.clearInterval(ticker); ticker = 0; thanks = null; drop(); free(); mount(true); };
        // Doba čtení běží, jen když je poděkování vidět: ne pod oknem, na jiném místě ani pod bublinou Mudrlanta
        const covered = () => {
            const stage = stageNow();
            return !stage || busy() || Boolean(doc.getElementById('dialog-overlay')) || hereId(load()) !== thanks.id
                || (thanks.wait <= 0 && thanks.side === 'nahore' && Boolean(stage.querySelector('[data-nest-bublina], [data-nest-say]')));
        };
        const tick = () => {
            if (!thanks) return;
            if (covered()) return;
            if (thanks.wait > 0) { thanks.wait -= TICK_MS; if (thanks.wait <= 0) mount(true); return; }
            if (!el) { mount(true); return; }
            thanks.left -= TICK_MS;
            if (thanks.left <= 0) over();
        };
        const counter = () => {
            const chip = screen() && screen().querySelector('[data-nest-feathers]');
            const n = Nest.balance(load()).feathers;
            const text = chip && chip.querySelector('.tabular-nums');
            if (!text) return;
            text.textContent = n;
            if (chip.hasAttribute('aria-label')) chip.setAttribute('aria-label', chip.getAttribute('aria-label').replace(/\d+/, String(n)));
        };
        // Přání se splnilo péčí, mazlením nebo fotkou (prani z Nest.care, Nest.pet, Nest.splnPraniDne): bublina s přáním zmizí a tvor
        // poděkuje. drawn = obrazovku už někdo překreslil a peříčka poslal do počítadla (běžná péče)
        const done = (prani, { drawn = false } = {}) => {
            if (!prani) return;
            thanks = { id: prani.id, kind: prani.kind, text: prani.thanks, feathers: prani.feathers, wait: calm() ? TICK_MS : START_MS, left: LIFE_MS, side: '' };
            drop();
            if (!drawn) { counter(); flyFeathers(prani.feathers); }
            root.clearInterval(ticker);
            ticker = root.setInterval(tick, TICK_MS);
        };
        // Štítek výchovy patří nad hlavu: když je tam zrovna poděkování, počká, až zmizí
        const whenClear = (fn) => { if (thanks && (thanks.wait > 0 || thanks.side === 'nahore')) after.push(fn); else fn(); };
        // Bublina Mudrlanta počká na poděkování nad hlavou (nest-bublina-ui.js hold)
        const holds = () => Boolean(thanks && stageNow() && hereId(load()) === thanks.id && (thanks.wait > 0 || (thanks.side === 'nahore' && el)));

        // --- Klepnutí ---
        const tell = (autor = '') => {
            const result = Nest.splnPraniDne(load(), today(), autor);
            if (!result.ok || !result.prani.story) { mount(); return; }
            save(result.state);
            drop();
            counter();
            sound('pirka');
            const p = result.prani;
            const c = result.state.c[p.id];
            const big = p.kind === 'pohadka' ? 'h-24 w-24 short:h-14 short:w-14' : 'h-24 w-24 short:h-20 short:w-20';
            // Krok okna je stejný jako u výběru autora, takže Zpět v telefonu okno zavře a k výběru se nevrací
            const overlay = dialog(titleOf(p), storyHtml(p, { BTN, feather, name: nameOf(result.state, p.id), pic: thumb(c, big, p.kind === 'pohadka' ? 'zavrene' : 'stastne') }), undefined, '', p.kind === 'pohadka' ? [KROK, () => tell()] : null);
            if (!overlay || !overlay.querySelector) return;
            deps.renderIcons(overlay);
            const pic = overlay.querySelector('.hn-prani-art img');
            if (pic) pic.addEventListener('error', () => noPic(pic), { once: true });
        };
        // Pohádka: nejdřív od koho. Klepnutí na knížku příběh rovnou otevře a přání splní
        const onAuthor = (event) => {
            const book = event.target.closest('[data-prani-dne-autor]');
            if (book) tell(book.dataset.praniDneAutor);
            else if (event.target.closest('[data-prani-dne-vsichni]')) openAll();
            else {
                const shelf = event.target.closest('[data-prani-dne-oblast]');
                if (shelf) openShelf(shelf.dataset.praniDneOblast);
            }
        };
        const openAuthors = () => {
            const w = Nest.praniDne(load(), today());
            if (!w || w.kind !== 'pohadka') { mount(); return; }
            if (w.status === 'done') { tell(); return; }
            const { nabidka } = Nest.autoriPohadek(load(), today());
            dialog('Od koho dnes číst?', authorsHtml(nabidka, { BTN_SOFT, name: nameOf(load(), w.id), pic: thumb(load().c[w.id], 'h-14 w-14 shrink-0 short:h-12 short:w-12', 'stastne') }), onAuthor, '', [KROK, openAuthors]);
        };
        const openAll = () => dialog('Všichni autoři', shelvesHtml(Nest.autoriPohadek(load(), today()).police), onAuthor, '', [`${KROK}-vsichni`, openAll]);
        const openShelf = (id) => {
            const one = Nest.autoriPohadek(load(), today()).police.find(shelf => shelf.id === id);
            if (one) dialog(one.name, shelfHtml(one, { BTN_SOFT }), onAuthor, '', [`${KROK}-oblast-${id}`, () => openShelf(id)]);
        };
        const tap = () => {
            const w = wishNow();
            if (!w || busy()) return;
            if (w.status === 'over') { hidden = `${w.day}|${w.id}`; drop(); return; }
            // V nízké scéně je vidět jen ikona, co si tvor přeje, řekne hláška
            if (el && el.classList.contains('hn-prani-mini')) deps.showToast(w.note || w.text);
            if (w.need) {
                showTab(w.need);
                const card = screen() && screen().querySelector('[data-card-wish]');
                if (card && !calm()) card.classList.add('hn-card-wish-now');
                return;
            }
            if (w.kind === 'mazleni') pet();
            else if (w.kind === 'fotka') openPhoto();
            else if (w.kind === 'pohadka') openAuthors();
            else tell();
        };
        // Foťák vyfotil tvora (nest-stavba-ui.js openPhoto): přeje si zrovna on fotku?
        const photoTaken = (id) => {
            const w = Nest.praniDne(load(), today());
            if (!w || w.kind !== 'fotka' || w.status !== 'open' || w.id !== id) return;
            const result = Nest.splnPraniDne(load(), today());
            if (!result.ok) return;
            save(result.state);
            done(result.prani);
        };
        // Po překreslení obrazovky (nest-ui.js paint); fresh = hráč na ni teprve přišel
        const afterPaint = (fresh = false) => { el = null; mount(fresh); };
        const finish = () => { root.clearInterval(ticker); root.clearTimeout(retry); ticker = 0; thanks = null; after = []; drop(); if (watch) watch.disconnect(); };
        return { afterPaint, done, finish, holds, itemFor, photoTaken, tap, whenClear };
    };
    return { ART, authorsHtml, bubbleHtml, create, ICON, shelfHtml, shelvesHtml, spot, storyHtml, STORY_TITLE, thanksHtml, titleOf, wordsOf };
});

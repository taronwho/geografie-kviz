// Hnízdo: bubliny místo krátkých hlášek dole (14. 12. 2026, hráč: „bílá vyskakovací okna nejdou zavřít a zavazí přesně těm ikonám“),
// část ovladače nest-ui.js (docs/sovicka/48-bubliny-a-hlasky.md).
// 1) Bublina Mudrlanta ve scéně (say): fakt od Mudrlanta po pamlsku či misce s vodou, „Na dnes je vše hotovo“, K čemu jsou posilovače
//    a tučňák v zimě. Sedí nahoře v obrázku scény nad tvorem: výška podle místa nad tvorem, takže nezakryje tvora ani cedulky dole
//    ve scéně (Soví les, Stavba, Foťák, Víc) a vpravo nechá místo cedulkám míst. Obrázek Mudrlanta, text a křížek. Text, který
//    se nevejde, se rozdělí na plné části, pokud to jde na konci věty (1/2 ›): klepnutí na bublinu ukáže další část, na poslední
//    ji zavře, křížek zavře hned. Fakt a tip
//    zůstanou, dokud je hráč nezavře (dřív hláška zmizela dřív, než ji dočetl); „Na dnes je vše hotovo“ zmizí samo po době čtení.
//    Víc zpráv jde postupně, další po zavření předchozí; čekají, dokud je otevřené okno (Objev, dospělost) nebo běží proměna tvora
//    (hold), a ukážou se jen na místě, kde vznikly. Překreslení obrazovky (nest-ui.js paint) bublinu vrátí (redraw), odchod
//    z Hnízda frontu zahodí (clear).
// 2) Bublinka u karty (card): klepnutí na kartu, která teď nejde (Na dnes už hotovo, Na dnes je naučeno…), kartou jemně zatřese
//    (ne při omezení pohybu) a nad lištou péče, přes nadpis Co dnes potřebuje, ukáže krátce důvod s ocáskem ke kartě. Nezakryje
//    kartu ani lištu péče; zmizí po pár sekundách nebo při dalším klepnutí kamkoli.
// Čisté části (pages, sayLife, tipLife, tipPlace) se testují v Node (tests/nest-bublina.test.js). Žádné inline styly (CSP):
// poloha a výška přes style.setProperty.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestBublinaUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Obrázky Mudrlanta: tip = se žárovkou (fakt, vysvětlení), radost = s rozpřaženými křídly (vše hotovo)
    const ART = { tip: 'icons/topics/sova-tip.webp', radost: 'icons/topics/sova-radost.webp' };
    // Bublina nejméně na dva řádky textu (i nad velkým dospělým tvorem na nízkém displeji), nejvýš na půl scény
    const MIN_H = 46;
    const MAX_PART = 0.5;
    // Obrázek tvora má nahoře průhledný okraj (asi 8 % výšky): o ten smí bublina sahat níž
    const EDGE = 0.08;
    const TOP = 6;
    const GAP = 4;
    const CLOSE_MS = 200;
    const X_SVG = '<svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    const NEXT_SVG = '<svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';

    // Text na části, které se vejdou (fits(text) = vejde se do bubliny): plné části po slovech, ať jich není zbytečně moc; když část
    // přeteče a končí v ní věta, zbytek za koncem věty (nejvýš polovina slov části) jde až do další části, ať část končí celou
    // větou (a další část nezačne dvěma osamělými slovy)
    const TAIL = 0.5;
    const sentences = (text) => String(text || '').trim().split(/(?<=[.!?])\s+(?=[„"(A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ])/u).filter(Boolean);
    const pages = (text, fits) => {
        const words = [];
        for (const sentence of sentences(text)) {
            const list = sentence.split(/\s+/).filter(Boolean);
            list.forEach((word, i) => words.push({ word, end: i === list.length - 1 }));
        }
        // Bez místa ani na první slovo (měření nevyšlo): celý text v jedné bublině, ta se pak posouvá uvnitř
        if (!words.length || !fits(words[0].word)) return [String(text || '')];
        const join = (list) => list.map(w => w.word).join(' ');
        const out = [];
        let page = [];
        for (const w of words) {
            if (!page.length || fits(join([...page, w]))) { page.push(w); continue; }
            const end = page.map(x => x.end).lastIndexOf(true);
            const tail = page.length - 1 - end;
            if (end >= 0 && tail > 0 && tail <= page.length * TAIL) {
                out.push(join(page.slice(0, end + 1)));
                page = [...page.slice(end + 1), w];
            } else {
                out.push(join(page));
                page = [w];
            }
        }
        if (page.length) out.push(join(page));
        // Dlouhá věta přes dvě části: osamělý konec (pár slov) dorovná slovy z konce předchozí části
        if (out.length > 1) {
            const prev = out[out.length - 2].split(' ');
            const last = out[out.length - 1].split(' ');
            while (last.length < 4 && prev.length > 4 && !/[.!?]$/.test(prev[prev.length - 1]) && fits([prev[prev.length - 1], ...last].join(' '))) last.unshift(prev.pop());
            out.splice(-2, 2, prev.join(' '), last.join(' '));
        }
        return out;
    };
    // Doba čtení bubliny, která zmizí sama (asi 60 ms na znak, 4–12 s), a bublinky u karty (2,6–5 s)
    const sayLife = (text) => Math.min(12000, Math.max(4000, 1500 + String(text || '').length * 60));
    const tipLife = (text) => Math.min(5000, Math.max(2600, 1600 + String(text || '').length * 45));
    // Bublinka u karty: vodorovně nad středem karty, ale celá v řádku inventáře (left, right = okraje řádku); ocásek míří na kartu
    const tipPlace = ({ left, right, center, width }) => {
        const x = Math.round(Math.min(Math.max(center - width / 2, left), Math.max(left, right - width)));
        const tail = Math.round(Math.min(Math.max(center - x, 12), Math.max(12, width - 12)));
        return { x: x - left, tail };
    };

    const api = { ART, MIN_H, pages, sentences, sayLife, tipLife, tipPlace };
    const create = (ctx) => {
        const { calm, here, hold, root: screen } = ctx;
        const doc = root.document;
        let queue = [];
        let cur = null; // { text, art, life, place, parts, page }
        let el = null;
        let lifeTimer = 0;
        let waitTimer = 0;

        // ----- Bublina Mudrlanta ve scéně -----
        const stageOf = (place) => {
            const wrap = screen();
            return wrap && wrap.dataset && wrap.dataset.nestScreen === place ? wrap.querySelector('[data-nest-stage]') : null;
        };
        // Kolik místa je nad tvorem (od horního okraje scény po horní okraj obrázku tvora, bez průhledného okraje)
        const room = (stage) => {
            const s = stage.getBoundingClientRect();
            const owl = stage.querySelector('[data-nest-creature] .hn-scale');
            const free = owl ? owl.getBoundingClientRect().top + owl.getBoundingClientRect().height * EDGE - s.top - TOP - GAP : s.height * 0.4;
            return Math.round(Math.max(MIN_H, Math.min(free, s.height * MAX_PART)));
        };
        const drop = () => { clearTimeout(lifeTimer); if (el) el.remove(); el = null; };
        const showPart = () => {
            if (!el || !cur) return;
            el.querySelector('[data-bublina-text]').textContent = cur.parts[cur.page];
            const next = el.querySelector('[data-bublina-next]');
            const more = cur.parts.length > 1;
            next.hidden = !more;
            if (more) {
                next.querySelector('[data-bublina-page]').textContent = `${cur.page + 1}/${cur.parts.length}`;
                next.setAttribute('aria-label', cur.page < cur.parts.length - 1 ? `Dál, část ${cur.page + 2} z ${cur.parts.length}` : 'Zavřít bublinu');
            }
            el.dataset.bublinaPage = String(cur.page);
            clearTimeout(lifeTimer);
            // Zpráva, která zmizí sama: doba čtení běží až na poslední části
            if (cur.life && cur.page === cur.parts.length - 1) lifeTimer = setTimeout(close, cur.life);
        };
        const close = () => {
            clearTimeout(lifeTimer);
            const gone = el;
            el = null;
            cur = null;
            if (gone) {
                if (calm()) gone.remove();
                else { gone.classList.add('hn-bublina-out'); setTimeout(() => gone.remove(), CLOSE_MS); }
            }
            setTimeout(pump, calm() ? 0 : CLOSE_MS + 60);
        };
        const mount = (fresh) => {
            drop();
            const stage = cur && stageOf(cur.place);
            if (!stage || !doc) return;
            // Naučená věta tvora (bublina „Pamatuju si“) uhne: obě sedí nahoře ve scéně
            stage.querySelectorAll('[data-nest-say]').forEach(say => say.remove());
            const box = doc.createElement('div');
            box.dataset.nestBublina = cur.art;
            box.setAttribute('role', 'status');
            box.className = `hn-bublina${fresh && !calm() ? ' hn-bublina-in' : ''}`;
            // Křížek obtéká text vpravo nahoře (float), ukazatel části (1/2 ›) stojí na konci textu
            box.innerHTML = `<img src="${ART[cur.art] || ART.tip}" alt="" draggable="false" class="hn-bublina-art"><p class="hn-bublina-text" lang="cs"><button type="button" data-bublina-close aria-label="Zavřít bublinu" class="hn-bublina-x">${X_SVG}</button><span class="hn-bublina-who">Mudrlant:</span> <span data-bublina-text></span><button type="button" data-bublina-next class="hn-bublina-next" hidden><span data-bublina-page></span>${NEXT_SVG}</button></p>`;
            // Vpravo nahoře ve scéně jsou cedulky míst a balíčků: bublina končí před nimi
            const side = stage.querySelector('[data-place-switch]');
            if (side && side.children.length) {
                const s = stage.getBoundingClientRect();
                box.style.setProperty('--hn-bublina-r', `${Math.round(s.right - side.getBoundingClientRect().left + 6)}px`);
            }
            const max = room(stage);
            box.style.setProperty('--hn-bublina-max', `${max}px`);
            stage.appendChild(box);
            el = box;
            if (!cur.parts) {
                const text = box.querySelector('[data-bublina-text]');
                const next = box.querySelector('[data-bublina-next]');
                // (měří se s ukázaným ukazatelem částí, ať se vejde i s ním)
                next.hidden = false;
                next.querySelector('[data-bublina-page]').textContent = '1/2';
                box.classList.add('hn-bublina-measure');
                cur.parts = pages(cur.text, (part) => { text.textContent = part; return box.scrollHeight <= max + 1; });
                box.classList.remove('hn-bublina-measure');
                cur.page = 0;
            }
            box.addEventListener('click', (event) => {
                event.stopPropagation();
                if (!cur || el !== box) return;
                if (!event.target.closest('[data-bublina-close]') && cur.page < cur.parts.length - 1) { cur.page += 1; showPart(); return; }
                close();
            });
            showPart();
        };
        const pump = () => {
            clearTimeout(waitTimer);
            if (cur || !queue.length) return;
            // Okno (Objev, dospělost), proměna tvora: zkusí to znovu za chvíli
            if (hold()) { waitTimer = setTimeout(pump, 300); return; }
            if (!stageOf(queue[0].place)) return; // hráč je jinde: počká na překreslení místa (redraw)
            cur = { ...queue.shift(), parts: null, page: 0 };
            mount(true);
        };
        // Nová zpráva do fronty. art: 'tip' | 'radost'; life: 0 = zůstane do zavření, jinak zmizí sama (sayLife)
        const say = (text, { art = 'tip', life = 0 } = {}) => {
            if (!text || !doc) return;
            queue.push({ text: String(text), art, life: life === true ? sayLife(text) : life, place: here() });
            pump();
        };
        // Po překreslení obrazovky Hnízda: rozečtená bublina zpátky (bez náběhu), jinak další ve frontě
        const redraw = () => {
            if (cur) { if (stageOf(cur.place)) mount(false); else drop(); return; }
            pump();
        };
        const clear = () => { clearTimeout(waitTimer); drop(); queue = []; cur = null; dropTip(); };

        // ----- Bublinka u karty, která teď nejde -----
        let tip = null;
        let tipTimer = 0;
        const dropTip = () => {
            clearTimeout(tipTimer);
            if (doc) doc.removeEventListener('pointerdown', dropTip, true);
            if (tip) tip.remove();
            tip = null;
        };
        const card = (button, text) => {
            dropTip();
            const inv = button && button.closest ? button.closest('[data-nest-inv]') : null;
            const bar = inv && inv.querySelector('[role="tablist"]');
            if (!inv || !bar || !doc) return;
            if (!calm()) {
                button.classList.remove('hn-card-nope');
                void button.offsetWidth;
                button.classList.add('hn-card-nope');
                button.addEventListener('animationend', () => button.classList.remove('hn-card-nope'), { once: true });
            }
            const box = doc.createElement('div');
            box.dataset.cardWhy = button.dataset.need || button.dataset.kind || '';
            box.setAttribute('role', 'status');
            box.className = 'hn-card-why';
            box.textContent = text;
            inv.appendChild(box);
            const i = inv.getBoundingClientRect();
            const c = button.getBoundingClientRect();
            const place = tipPlace({ left: i.left, right: i.right, center: c.left + c.width / 2, width: box.offsetWidth });
            box.style.setProperty('--hn-why-x', `${place.x}px`);
            box.style.setProperty('--hn-why-tail', `${place.tail}px`);
            // Spodní hrana s ocáskem končí nad lištou péče (nadpis Co dnes potřebuje je pod ní)
            box.style.setProperty('--hn-why-b', `${Math.round(i.bottom - bar.getBoundingClientRect().top + 7)}px`);
            tip = box;
            tipTimer = setTimeout(dropTip, tipLife(text));
            doc.addEventListener('pointerdown', dropTip, true);
        };

        return { say, redraw, clear, card, close, get shown() { return cur ? cur.text : ''; } };
    };
    return { ...api, create };
});

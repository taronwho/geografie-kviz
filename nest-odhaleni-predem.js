// Hnízdo: karta k odhalení nakreslená předem (docs/sovicka/118-odhaleni-plynule.md, přání hráče 25. 12. 2026: načítání při odhalení
// se nesmí stát a animace se nesmí sekat). Líc se nakreslí ve velikosti, v jaké se ukáže, a dekóduje se dřív, než se okno otevře.
// Hotové líce čekají v paměti (nejvýš KEEP), klíč = data karty a styl. Rub a logo se načtou s lícem. Když karta hotová není, okno
// počká (soon) a otevře se samo, jakmile je; nejdéle WAIT ms, pak se otevře a na líc čeká rub (nest-reveal.js).
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestOdhaleniPredem = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const KEEP = 4;
    const WAIT = 8000;
    const AGAIN = 700;    // je otevřené jiné okno nebo běží proměna: zkusit znovu
    const TRIES = 40;
    const SIDE = 1080;    // šířka karty, jak ji kreslí nest-card.js

    // Šířka obrázku líce podle displeje: karta v okně má nejvýš 22rem na výšku (poměr 5 : 7), víc bodů by jen zdržovalo a žralo paměť
    const widthFor = (dpr = 1) => Math.min(SIDE, Math.max(540, Math.ceil(22 * 16 * 5 / 7 * Math.max(1, dpr) * 1.05)));

    const create = ({ Card, Cards }) => {
        const jobs = new Map(); // klíč → { done, ok, img, url, promise }
        const seen = new Set(); // adresy, které už se stahovaly dopředu
        const keyOf = (data, style) => `${style}|${JSON.stringify(data)}`;
        const picture = (src) => new Promise(resolve => {
            const img = new root.Image();
            img.onload = () => (img.decode ? img.decode().then(() => resolve(img), () => resolve(img)) : resolve(img));
            img.onerror = () => resolve(null);
            img.src = src;
        });
        const shrink = (canvas) => {
            const w = widthFor(root.devicePixelRatio);
            if (w >= canvas.width) return canvas;
            const el = root.document.createElement('canvas');
            el.width = w;
            el.height = Math.round(canvas.height * w / canvas.width);
            const g = el.getContext('2d');
            g.imageSmoothingQuality = 'high';
            g.drawImage(canvas, 0, 0, el.width, el.height);
            return el;
        };
        const free = (job) => { if (job.url) { try { root.URL.revokeObjectURL(job.url); } catch (e) { /* nic */ } } };
        const trim = () => {
            for (const [key, job] of jobs) {
                if (jobs.size <= KEEP) return;
                if (!job.done || (job.img && job.img.isConnected)) continue;
                jobs.delete(key);
                free(job);
            }
        };
        // Líc karty: { done, ok, img, promise }. Nepovedený (bez signálu chybí obrázek tvora) se příště kreslí znovu
        const front = (data, style, tier = '') => {
            const key = keyOf(data, style);
            const old = jobs.get(key);
            if (old && (!old.done || old.ok)) return old;
            const job = { done: false, ok: false, img: null, url: '', promise: null };
            const back = Cards && tier ? Cards.backOf(tier) : null;
            job.promise = Promise.all([
                Card.render(data, { style, live: true }).then(canvas => {
                    const ok = !data.art || Boolean(canvas.dataset.body);
                    return Card.toBlob(shrink(canvas)).then(blob => { job.url = root.URL.createObjectURL(blob); return picture(job.url); }).then(img => { job.img = img; return ok && Boolean(img); });
                }),
                ...(back ? [picture(back.src), picture(back.logo)] : [])
            ]).then(([ok]) => { job.ok = ok; }, () => { job.ok = false; }).then(() => { job.done = true; trim(); return job; });
            jobs.delete(key);
            jobs.set(key, job);
            return job;
        };
        // Jen stáhnout soubory (běží líhnutí nebo proměna, kreslit se nemá): obrázky a písma skončí v mezipaměti prohlížeče
        const files = (data, style, tier = '') => {
            const back = Cards && tier ? Cards.backOf(tier) : null;
            for (const src of [...Card.cardFiles(data, style), ...(back ? [back.src, back.logo] : [])]) {
                if (!src || seen.has(src)) continue;
                seen.add(src);
                try { root.fetch(src).then(r => r.blob()).catch(() => seen.delete(src)); } catch (e) { seen.delete(src); }
            }
        };
        // Zavolá open(), až je líc hotový a obrazovka volná (free() = nic nepřekáží). Nový požadavek starý zruší
        let turn = 0;
        const soon = (job, free2, open) => {
            const mine = ++turn;
            let timer = null;
            const slow = new Promise(resolve => { timer = setTimeout(resolve, WAIT); });
            const go = (left) => {
                if (mine !== turn || left < 0) return;
                if (free2()) open(); else setTimeout(() => go(left - 1), AGAIN);
            };
            Promise.race([job.promise, slow]).then(() => { clearTimeout(timer); go(TRIES); });
        };
        return { front, files, soon, cancel: () => { turn++; }, size: () => jobs.size };
    };
    return { create, widthFor, KEEP, WAIT };
});

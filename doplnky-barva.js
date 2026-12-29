// Vlastní barva doplňku Mudrlanta (paleta, look.js barva 'h<odstín>', docs/sovicka/169-oblekani-mudrlanta.md): hotové barvy jsou soubory
// icons/doplnky/<doplněk>[-ikona]-<barva>.webp (scripts/oblekani/export.py a scripts/oblekani-barvy.py), libovolný odstín se z nich dopočítá v prohlížeči.
// Vezme se nejbližší hotová barva a jen u bodů, které se barví, se otočí odstín. Které to jsou, prozradí rozdíl proti jiné hotové barvě:
// peří, obrys, zobák, sklo a kov jsou v obou obrázcích stejné, takže se nezmění nikdy. Ikonka i vrstva na sově jdou stejnou cestou.
// Obrázek má v data-acc-hue zvolený odstín a v src nejbližší hotovou barvu (vidět je hned a zůstane i bez plátna), pak dostane adresu blob:.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantAccColor = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    // Odstín hotových barev (TARGET ve scripts/oblekani/barvy.py a scripts/oblekani-barvy.py)
    const HUES = { cervena: 358, oranzova: 27, zluta: 46, zelena: 133, modra: 219, fialova: 273, ruzova: 333 };
    const KEEP = 60;
    const norm = (hue) => ((Math.round(Number(hue)) % 360) + 360) % 360;
    const apart = (a, b) => { const d = Math.abs(norm(a) - norm(b)); return Math.min(d, 360 - d); };
    const pick = (hue, better) => Object.keys(HUES).reduce((best, id) => (better(apart(HUES[id], hue), apart(HUES[best], hue)) ? id : best));
    const nearest = (hue) => pick(hue, (a, b) => a < b);
    const farthest = (hue) => pick(hue, (a, b) => a > b);
    // Soubor hotové barvy: z 'icons/doplnky/sala.webp' (nebo 'sala-ikona.webp') a 'modra' je 'icons/doplnky/sala-modra.webp'
    const variant = (base, color) => base.replace(/\.webp$/, `-${color}.webp`);
    const start = (base, hue) => variant(base, nearest(hue));

    // Body RGBA v near (Uint8ClampedArray) se přebarví na místě; other = jiná hotová barva téhož obrázku. Vrací počet změněných bodů.
    const recolorPixels = (near, other, hue) => {
        const turn = norm(hue) - HUES[nearest(hue)];
        let changed = 0;
        for (let i = 0; i < near.length; i += 4) {
            if (!near[i + 3]) continue;
            const diff = Math.max(Math.abs(near[i] - other[i]), Math.abs(near[i + 1] - other[i + 1]), Math.abs(near[i + 2] - other[i + 2]));
            // Drobný rozdíl je jen ztrátová komprese, plný účinek od rozdílu 34
            const w = diff <= 14 ? 0 : diff >= 34 ? 1 : (diff - 14) / 20;
            if (!w) continue;
            const r = near[i], g = near[i + 1], b = near[i + 2];
            const max = Math.max(r, g, b);
            const range = max - Math.min(r, g, b);
            if (range < 2) continue;
            let h = max === r ? ((g - b) / range) % 6 : max === g ? (b - r) / range + 2 : (r - g) / range + 4;
            h = (((h * 60 + turn) % 360) + 360) % 360 / 60;
            const x = range * (1 - Math.abs((h % 2) - 1));
            const low = max - range;
            const [nr, ng, nb] = h < 1 ? [range, x, 0] : h < 2 ? [x, range, 0] : h < 3 ? [0, range, x] : h < 4 ? [0, x, range] : h < 5 ? [x, 0, range] : [range, 0, x];
            near[i] = Math.round(r * (1 - w) + (nr + low) * w);
            near[i + 1] = Math.round(g * (1 - w) + (ng + low) * w);
            near[i + 2] = Math.round(b * (1 - w) + (nb + low) * w);
            changed++;
        }
        return changed;
    };

    // --- Prohlížeč ---
    const doc = root.document || null;
    const images = new Map();
    const done = new Map();
    const running = new Map();
    const pixelsOf = (src) => {
        if (!images.has(src)) {
            images.set(src, new Promise((resolve, reject) => {
                const image = new root.Image();
                image.onload = () => {
                    const canvas = doc.createElement('canvas');
                    canvas.width = image.naturalWidth;
                    canvas.height = image.naturalHeight;
                    const context = canvas.getContext('2d', { willReadFrequently: true });
                    if (!context) return reject(new Error('plátno'));
                    context.drawImage(image, 0, 0);
                    resolve(context.getImageData(0, 0, canvas.width, canvas.height));
                };
                image.onerror = () => { images.delete(src); reject(new Error(src)); };
                image.src = src;
            }));
            // Rozbalené body drží jen pár posledních obrázků (tažení posuvníkem), ne celý šatník
            if (images.size > 12) images.delete(images.keys().next().value);
        }
        return images.get(src);
    };
    const keyOf = (base, hue) => `${base}|${norm(hue)}`;
    // Už přebarvený obrázek, nebo null (vykreslí se rovnou bez probliknutí)
    const ready = (base, hue) => done.get(keyOf(base, hue)) || null;
    const tint = (base, hue) => {
        const key = keyOf(base, hue);
        if (done.has(key)) return Promise.resolve(done.get(key));
        if (running.has(key)) return running.get(key);
        const work = (async () => {
            try {
                const [near, other] = await Promise.all([pixelsOf(start(base, hue)), pixelsOf(variant(base, farthest(hue)))]);
                const data = new Uint8ClampedArray(near.data);
                recolorPixels(data, other.data, hue);
                const canvas = doc.createElement('canvas');
                canvas.width = near.width;
                canvas.height = near.height;
                canvas.getContext('2d').putImageData(new root.ImageData(data, near.width, near.height), 0, 0);
                const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
                if (!blob) return null;
                done.set(key, root.URL.createObjectURL(blob));
                if (done.size > KEEP) done.delete(done.keys().next().value);
                return done.get(key);
            } catch (error) { return null; } finally { running.delete(key); }
        })();
        running.set(key, work);
        return work;
    };
    const retint = (img) => {
        const base = img.getAttribute('data-acc-base');
        const hue = img.getAttribute('data-acc-hue');
        if (!base || hue === null) return;
        const key = keyOf(base, hue);
        if (img.getAttribute('data-acc-tint') === key) return;
        img.setAttribute('data-acc-tint', key);
        const now = ready(base, hue);
        if (now) { if (img.getAttribute('src') !== now) img.setAttribute('src', now); return; }
        tint(base, hue).then(url => { if (url && img.getAttribute('data-acc-tint') === key) img.setAttribute('src', url); });
    };
    if (doc && root.MutationObserver) {
        new root.MutationObserver(records => {
            for (const record of records) {
                if (record.type === 'attributes') retint(record.target);
                else record.addedNodes.forEach(node => {
                    if (node.nodeType !== 1) return;
                    if (node.matches('img[data-acc-hue]')) retint(node);
                    else node.querySelectorAll('img[data-acc-hue]').forEach(retint);
                });
            }
        }).observe(doc.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-acc-hue'] });
    }

    // Atributy obrázku s vlastním odstínem (base = původní obrázek bez barvy)
    const imgAttrs = (base, hue) => `data-acc-base="${base}" data-acc-hue="${norm(hue)}" src="${ready(base, hue) || start(base, hue)}"`;
    return { HUES, nearest, farthest, variant, start, recolorPixels, tint, ready, imgAttrs };
});

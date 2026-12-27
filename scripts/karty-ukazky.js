// Ukázky stylů karet do výběrů (docs/sovicka/144-ukazky-karet.md): malý hotový obrázek každého stylu bez tvora a místo, kam tvor patří.
//   node scripts/karty-ukazky.js            nakreslí jen styly, které ukázku ještě nemají
//   node scripts/karty-ukazky.js vse        nakreslí všechny znovu (po změně kreslení)
//   node scripts/karty-ukazky.js kosmos led  jen vyjmenované
// Kreslí skutečný kód hry (nest-card.js) v prohlížeči. Karta se nakreslí dvakrát: s průhledným tvorem (= ukázka) a s plným čtvercem místo
// tvora, z rozdílu je vidět, kam a jak velký se tvor kreslí. Výstup: icons/karty/ukazky/<styl>.webp a místa v nest-karty-ukazky.js.
'use strict';
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');
const Nest = require('../nest.js');
const KartaUi = require('../nest-burza-karta-ui.js');
const Ukazky = require('../nest-karty-ukazky.js');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'icons', 'karty', 'ukazky');
const MODULE = path.join(ROOT, 'nest-karty-ukazky.js');
const WIDTH = 200;
const QUALITY = 0.76;
// Styly, které tvora kreslí po svém: pas má malou fotku, noviny tištěnou
const RUCNE = { pas: [4.5, 9, 31.5, 22.5], noviny: [7.5, 42.5, 48, 30] };
const PAGES = 3;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

const serve = () => new Promise(resolve => {
    const server = http.createServer((request, response) => {
        const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
        if (pathname === '/ukazky') { response.writeHead(200, { 'content-type': 'text/html' }); return response.end('<!doctype html><meta charset="utf-8"><body></body>'); }
        const file = path.join(ROOT, pathname);
        if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
        response.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
        return response.end(fs.readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
});
// Skripty, které kreslení karet potřebuje, v pořadí index.html
const scripts = () => [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="((?:quiz-core|nest)[^"]*\.js)" defer>/g)].map(m => m[1]).filter(name => !/-ui\.js$/.test(name));

// Data karty: ukázková jména místo skutečných, tvora nahradí průhledný obrázek
const dataFor = (style) => ({
    ...KartaUi.dataOf(Nest, { key: 'nahled|ukazka', card: { sp: 'sycek', s: style } }, Nest.emptyState(), '2026-12-27'),
    name: 'Jméno', species: 'Druh tvora', short: 'Druh', latin: '', pose: null, eyes: '', wink: '', wings: '',
});

// V prohlížeči: { url, box, recolor } = ukázka, místo tvora v procentech karty [vlevo, nahoře, šířka, výška] a jestli styl tvora přebarvuje
const drawOne = async ({ data, style, width, quality }) => {
    const Card = window.MudrlantNestCard;
    const SIDE = 512;
    const COLOR = [214, 60, 190];
    const square = (color) => { const el = document.createElement('canvas'); el.width = el.height = SIDE; if (color) { const g = el.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, SIDE, SIDE); } return el.toDataURL('image/png'); };
    if (!window.__q) {
        window.__q = { none: square(''), full: square(`rgb(${COLOR})`), marked: new WeakSet(), hits: [] };
        // Kam se čtverec místo tvora opravdu kreslí: i přes pomocná plátna (obarvení, stín), nakonec na plátno velikosti karty
        const proto = CanvasRenderingContext2D.prototype;
        const real = proto.drawImage;
        proto.drawImage = function (src, ...a) {
            const q = window.__q;
            if (q.on && src && (src.src === q.full || q.marked.has(src))) {
                const w = src.naturalWidth || src.width;
                const h = src.naturalHeight || src.height;
                const [dx, dy, dw, dh] = a.length === 2 ? [a[0], a[1], w, h] : a.length === 4 ? a : a.slice(4);
                if (this.canvas.width === Card.W && this.canvas.height === Card.H) {
                    if (w !== Card.W) {
                        const t = this.getTransform();
                        const mid = t.transformPoint({ x: dx + dw / 2, y: dy + dh / 2 });
                        const k = Math.hypot(t.a, t.b);
                        q.hits.push([mid.x - dw * k / 2, mid.y - dh * k / 2, dw * k, dh * k]);
                    }
                }
                q.marked.add(this.canvas);
            }
            return real.call(this, src, ...a);
        };
    }
    const q = window.__q;
    const W = width;
    const H = Math.round(width * Card.H / Card.W);
    const empty = await Card.render({ ...data, art: q.none }, { style });
    const small = document.createElement('canvas');
    small.width = W; small.height = H;
    const g = small.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(empty, 0, 0, W, H);
    const n = 270;
    const m = Math.round(n * Card.H / Card.W);
    const pixels = (big) => { const el = document.createElement('canvas'); el.width = n; el.height = m; const c = el.getContext('2d', { willReadFrequently: true }); c.drawImage(big, 0, 0, n, m); return c.getImageData(0, 0, n, m).data; };
    const a = pixels(empty);
    q.hits = [];
    q.marked = new WeakSet();
    q.on = true;
    const full = await Card.render({ ...data, art: q.full }, { style });
    q.on = false;
    const b = pixels(full);
    // Řádky a sloupce, kde se změnila aspoň třetina nejdelší řady: stíny kolem a drobné ozdoby místo neposunou
    const rows = new Array(m).fill(0);
    const cols = new Array(n).fill(0);
    let same = 0;
    let count = 0;
    for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) {
        const i = (y * n + x) * 4;
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 60) continue;
        rows[y] += 1; cols[x] += 1; count += 1;
        if (Math.abs(b[i] - COLOR[0]) + Math.abs(b[i + 1] - COLOR[1]) + Math.abs(b[i + 2] - COLOR[2]) < 90) same += 1;
    }
    const span = (list) => { const min = Math.max(...list) * 0.3; const from = list.findIndex(v => v >= min && v > 0); let to = list.length - 1; while (to > from && list[to] < min) to -= 1; return from < 0 ? null : [from, to + 1]; };
    const sx = span(cols);
    const sy = span(rows);
    if (!sx || !sy) return { box: null };
    const seen = [sx[0] / n * Card.W, sy[0] / m * Card.H, (sx[1] - sx[0]) / n * Card.W, (sy[1] - sy[0]) / m * Card.H];
    const over = (p, r) => { const w = Math.min(p[0] + p[2], r[0] + r[2]) - Math.max(p[0], r[0]); const h = Math.min(p[1] + p[3], r[1] + r[3]) - Math.max(p[1], r[1]); return w > 0 && h > 0 ? w * h / (p[2] * p[3] + r[2] * r[3] - w * h) : 0; };
    const best = q.hits.map(r => [over(r, seen), r]).sort((x, y) => y[0] - x[0])[0];
    const box = best && best[0] > 0.45 ? best[1] : seen;
    const pct = (v, all) => Math.round(v / all * 1000) / 10;
    return {
        url: small.toDataURL('image/webp', quality), recolor: same / count < 0.35, exact: box !== seen, share: Math.round(same / count * 100),
        box: [pct(box[0], Card.W), pct(box[1], Card.H), pct(box[2], Card.W), pct(box[3], Card.H)],
    };
};

const readBoxes = () => { try { delete require.cache[MODULE]; return { ...require(MODULE).MISTA }; } catch (e) { return {}; } };
const writeModule = (boxes) => {
    const ids = Nest.Cards.STYLE_IDS.filter(id => boxes[id]);
    const text = fs.readFileSync(MODULE, 'utf8');
    const lines = [];
    for (let i = 0; i < ids.length; i += 4) lines.push(`        ${ids.slice(i, i + 4).map(id => `${/^[a-z][a-z0-9]*$/i.test(id) ? id : `'${id}'`}: [${boxes[id].join(', ')}]`).join(', ')},`);
    fs.writeFileSync(MODULE, text.replace(/(const MISTA = \{\n)[\s\S]*?(\n?    \};)/, (all, from) => `${from}${lines.join('\n')}\n    };`));
};

const main = async () => {
    const args = process.argv.slice(2);
    fs.mkdirSync(OUT, { recursive: true });
    const boxes = readBoxes();
    const all = Nest.Cards.STYLE_IDS;
    const wanted = args[0] === 'vse' ? all : args.length ? args : all.filter(id => !boxes[id] || !fs.existsSync(path.join(OUT, `${id}.webp`)));
    const server = await serve();
    const browser = await chromium.launch();
    const queue = [...wanted];
    const bad = [];
    await Promise.all(Array.from({ length: Math.min(PAGES, queue.length) }, async () => {
        const page = await browser.newPage();
        await page.goto(`http://127.0.0.1:${server.address().port}/ukazky`);
        for (const src of scripts()) await page.addScriptTag({ url: `/${src}` });
        while (queue.length) {
            const style = queue.shift();
            const res = await page.evaluate(drawOne, { data: dataFor(style), style, width: WIDTH, quality: QUALITY });
            if (!res.box) { bad.push(style); continue; }
            boxes[style] = RUCNE[style] || res.box;
            if (res.recolor && !Ukazky.BARVA.includes(style)) bad.push(`${style} (přebarvuje tvora, přidej ho do BARVA)`);
            if (process.env.VYPIS) console.log(style, res.exact ? 'přesně' : 'podle obrazu', `${res.share} %`, res.box.join(' '));
            fs.writeFileSync(path.join(OUT, `${style}.webp`), Buffer.from(res.url.split(',')[1], 'base64'));
        }
    }));
    await browser.close();
    server.close();
    writeModule(boxes);
    const size = fs.readdirSync(OUT).reduce((sum, name) => sum + fs.statSync(path.join(OUT, name)).size, 0);
    console.log(`${wanted.length - bad.length} ukázek, celkem ${fs.readdirSync(OUT).length} souborů, ${Math.round(size / 1024)} kB${bad.length ? `, k opravě: ${bad.join(', ')}` : ''}`);
};
if (require.main === module) main().catch(error => { console.error(error); process.exit(1); });
module.exports = { drawOne, dataFor, scripts, serve, WIDTH };

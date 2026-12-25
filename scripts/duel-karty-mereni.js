// Karetní duel: změří na všech stylech karet z alba, kde stojí tvor a kde je vlastní jméno (docs/sovicka/85-karetni-duel.md, 85.28).
// Podle čísel jsou v duel-karta-alba-ui.js polohy pro ruku o dvou řadách (MISTA, LOW), zvětšení karet (ZOOM) a v src/input.css
// proužek jména. Nový nebo změněný styl karty: pustit znovu (nebo jen pro něj), doplnit MISTA a CSS (cssRules()) a pustit
// tests/duel-karty-alba.test.js.
// Tvor = rozdíl karty s tvorem a s prázdným obrázkem (čtyři různě široké druhy), jméno = rozdíl karty se dvěma jmény (tři délky).
// Výstup scripts/duel-karty-mereni.json: { styl: [tvor vlevo, nahoře, vpravo, dole, jméno nahoře, dole] } v podílech karty.
// Potřebuje Playwright. Spuštění: node scripts/duel-karty-mereni.js [styl …]
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const Nest = require('../nest.js');
const Cards = require('../nest-cards.js');
const { nestOf, DAY } = require('../tests/duel-prohlizec.js');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'duel-karty-mereni.json');
const ORIGIN = 'https://geo.test';
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const SCRIPTS = ['nest-cards.js', 'nest-card.js', 'nest-card-styles.js', 'nest-card-mega.js', 'nest-card-mega-dalsi.js', 'nest-card-more.js', 'nest-card-luxus.js', 'nest-card-dalsi.js', 'nest-card-obrazy.js', 'nest-card-eggs.js'];
const PAGE = `<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><link rel="stylesheet" href="/styles.css"></head><body>${SCRIPTS.map(src => `<script src="/${src}"></script>`).join('')}</body></html>`;
const SPECIES = ['kalous', 'labut', 'chameleon', 'fenix'];
const PAIRS = [['Hůj', 'Šég'], ['Bělíčjk', 'Šypůňgá'], ['Mudrlantíjek', 'Šípkorožegůň']];

const serve = (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: PAGE });
    const file = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ contentType: TYPES[path.extname(file)] || 'application/octet-stream', body: fs.readFileSync(file) });
};
const cardOf = (sp) => {
    const st = nestOf(1);
    st.c.t0 = { ...st.c.t0, sp, name: 'Hůhů' };
    return Nest.cardData(st, 't0', DAY);
};

(async () => {
    const wanted = process.argv.slice(2);
    const out = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
    const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
    const tab = await browser.newPage();
    await tab.route('**/*', serve);
    await tab.goto(`${ORIGIN}/`);
    for (const id of wanted.length ? wanted : Cards.STYLE_IDS) {
        out[id] = await tab.evaluate(async ({ id, cards, PAIRS }) => {
            const S = 432;
            const T = 605;
            const empty = document.createElement('canvas');
            empty.width = empty.height = 512;
            const blank = empty.toDataURL('image/png');
            const pixels = async (d) => {
                const big = await window.MudrlantNestCard.render({ ...d, card: id }, { style: id });
                const c = document.createElement('canvas');
                c.width = S;
                c.height = T;
                const g = c.getContext('2d', { willReadFrequently: true });
                g.imageSmoothingQuality = 'high';
                g.drawImage(big, 0, 0, S, T);
                return g.getImageData(0, 0, S, T).data;
            };
            // Kolik bodů se v každém řádku a sloupci liší
            const diff = (A, B) => {
                const rows = new Array(T).fill(0);
                const cols = new Array(S).fill(0);
                for (let y = 0; y < T; y++) for (let x = 0; x < S; x++) {
                    const i = (y * S + x) * 4;
                    if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) { rows[y] += 1; cols[x] += 1; }
                }
                return { rows, cols };
            };
            const first = (list) => list.findIndex(n => n > 4);
            const last = (list) => list.length - [...list].reverse().findIndex(n => n > 4);
            const box = [1, 1, 0, 0];
            for (const d of cards) {
                const { rows, cols } = diff(await pixels(d), await pixels({ ...d, art: blank, eyes: '', wink: '', wings: '' }));
                box[0] = Math.min(box[0], first(cols) / S);
                box[1] = Math.min(box[1], first(rows) / T);
                box[2] = Math.max(box[2], last(cols) / S);
                box[3] = Math.max(box[3], last(rows) / T);
            }
            // Jméno se na kartě může opakovat drobným písmem (podpis, pás dokladu), platí největší shluk řádků
            const name = [1, 0];
            for (const [a, b] of PAIRS) {
                const { rows } = diff(await pixels({ ...cards[0], name: a }), await pixels({ ...cards[0], name: b }));
                const groups = [];
                let gap = 9;
                rows.forEach((n, y) => {
                    if (n <= 1) { gap += 1; return; }
                    if (gap > 3) groups.push({ from: y, to: y, n: 0 });
                    const g = groups[groups.length - 1];
                    g.to = y;
                    g.n += n;
                    gap = 0;
                });
                const main = groups.sort((p, q) => q.n - p.n)[0];
                if (main) { name[0] = Math.min(name[0], main.from / T); name[1] = Math.max(name[1], (main.to + 1) / T); }
            }
            return [...box, ...name].map(v => Math.round(v * 1000) / 1000);
        }, { id, cards: SPECIES.map(cardOf), PAIRS });
        console.log(id, out[id].join(' '));
    }
    await browser.close();
    const rows = Object.keys(out).filter(id => Cards.STYLE_IDS.includes(id)).map(id => `  ${JSON.stringify(id)}: ${JSON.stringify(out[id])}`);
    fs.writeFileSync(OUT, `{\n${rows.join(',\n')}\n}\n`);
    console.log(`${rows.length} stylů → ${path.relative(ROOT, OUT)}`);
})();

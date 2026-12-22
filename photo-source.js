// Zdroj obrázku: malé „i“ u každého obrázku z Wikimedia Commons otevře okno s autorem, licencí a odkazem na soubor.
// Logika bez okna (okno je v photo-source-ui.js): název souboru z adresy obrázku, dotaz na metadata Commons (i víc souborů jedním
// dotazem), záloha ze seznamu data/licenses.json, očištění HTML na prostý text a obsah okna. Před odpovědí okno neukáže nic, co by
// mohlo prozradit odpověď: název souboru, popis, název díla, autora (u obrazu je autor odpověď) ani odkaz na soubor, jen licenci
// a „Wikimedia Commons“. Malý pomocník attach vloží „i“ do prvku (hry a obrazovky mimo app.js: Hádej, Skládačka, pas, Dobývání,
// Řetězovka, vlaječka sovy, číselné a časové otázky); zdroje a to, jestli je obrázek ještě tajný, drží jen paměť (WeakMap).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPhotoSource = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const API = 'https://commons.wikimedia.org/w/api.php';
    const TITLE = 'Zdroj obrázku';
    const TITLE_MANY = 'Zdroje obrázků';
    const LIMITS = { artist: 120, credit: 120, date: 60, description: 200, license: 60 };
    const TIMEOUT = 8000;
    // Nejvýš tolik souborů v jednom dotazu na Commons (limit API pro titles)
    const BATCH = 50;
    const NOTE = 'Autora, název souboru a odkaz uvidíš po odpovědi.';
    const NOTE_MANY = 'Autory, názvy souborů a odkazy uvidíš po odpovědi.';
    // Uvedení změn (licence CC): hra obrázky ořezává, rozmazává, zakrývá nápisy a Skládačka je dělí na dílky
    const EDITED = 'Ve hře může být obrázek oříznutý, rozmazaný, zčásti zakrytý nebo rozdělený na dílky.';
    const FAILED = 'Podrobnosti se teď nepodařilo načíst.';
    const OFFLINE = 'Wikimedia Commons teď neodpovídají, údaje jsou ze seznamu Zdroje a licence.';

    const escapeHtml = (text) => String(text ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

    // Název souboru z adresy náhledu (…/commons/thumb/a/ab/Soubor.jpg/500px-Soubor.jpg) nebo původního souboru (…/commons/a/ab/Soubor.jpg)
    const fileFromUrl = (url) => {
        const match = /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?[0-9a-f]\/[0-9a-f]{2}\/([^/?#]+)/.exec(String(url || ''));
        if (!match) return null;
        try { return decodeURIComponent(match[1]).replace(/_/g, ' '); } catch (e) { return null; }
    };
    // Původní soubor k adrese náhledu (…/commons/thumb/a/ab/Soubor.jpg/500px-Soubor.jpg → …/commons/a/ab/Soubor.jpg); null, když adresa
    // náhledem z Commons není. Náhled širší než původní obrázek Commons nevrátí, proto se pak zkusí původní soubor
    const fileUrlOf = (url) => {
        const match = /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/)thumb\/([0-9a-f]\/[0-9a-f]{2}\/[^/?#]+)\/[^/?#]+$/.exec(String(url || ''));
        return match ? `${match[1]}${match[2]}` : null;
    };
    const pageUrl = (fileName) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(String(fileName).replace(/ /g, '_'))}`;
    // Jeden soubor nebo víc souborů naráz (titles odděleny svislou čarou)
    const metadataUrl = (fileNames) => `${API}?${new URLSearchParams({ action: 'query', prop: 'imageinfo', iiprop: 'extmetadata', titles: [].concat(fileNames).map(name => `File:${name}`).join('|'), format: 'json', origin: '*' })}`;

    const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', copy: '©', reg: '®', laquo: '«', raquo: '»', bdquo: '„', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', sbquo: '‚', middot: '·', deg: '°', times: '×', shy: '' };
    const fromCode = (code) => (Number.isFinite(code) && code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)) ? String.fromCodePoint(code) : '';
    const decodeEntities = (text) => String(text).replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, body) => {
        if (body[0] === '#') return fromCode(body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10));
        const named = NAMED[body.toLowerCase()];
        return named === undefined ? whole : named;
    });
    // Delší text se nikdy neukáže zkrácený třemi tečkami: zůstanou jen celé věty, které se vejdou do max; když ani první věta ne, údaj se
    // vynechá (celé podrobnosti jsou po odpovědi na Wikimedia Commons)
    const clip = (text, max) => {
        if (text.length <= max) return text;
        let out = '';
        for (const sentence of text.match(/[^.!?]+[.!?]+(?=\s|$)/g) || []) {
            const next = `${out} ${sentence.trim()}`.trim();
            if (next.length > max) break;
            out = next;
        }
        return out;
    };
    // HTML z metadat Commons na prostý text: bez skrytých značek (date QS:…), skriptů a stylů, bez značek, s dekódovanými entitami
    // a jednou mezerou místo bílých znaků; nejvýš max znaků
    const cleanText = (html, max = 200) => {
        if (html === null || html === undefined) return '';
        let text = String(html)
            .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ')
            .replace(/<(span|div)\b[^>]*display\s*:\s*none[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
            .replace(/<br\s*\/?>|<\/(p|div|li|tr)>/gi, ' ')
            .replace(/<[^>]*>/g, '');
        // Dekódování až po odstranění značek: &lt;b&gt; zůstane textem, ne značkou
        text = decodeEntities(text).replace(/\s+/g, ' ').trim();
        return clip(text, max);
    };
    const safeUrl = (url) => {
        const value = String(url || '').trim().replace(/^\/\//, 'https://');
        return /^https?:\/\/[^\s"'<>]+$/i.test(value) ? value.replace(/^http:/i, 'https:') : '';
    };

    // Jedna stránka odpovědi API → { artist, credit, date, description, license, licenseUrl }; null, když soubor nemá metadata
    const metaOfPage = (page) => {
        const info = page && Array.isArray(page.imageinfo) && page.imageinfo[0];
        const meta = info && info.extmetadata;
        if (!meta) return null;
        const value = (key) => meta[key] && meta[key].value;
        return {
            artist: cleanText(value('Artist'), LIMITS.artist),
            credit: cleanText(value('Credit'), LIMITS.credit),
            date: cleanText(value('DateTimeOriginal'), LIMITS.date),
            description: cleanText(value('ImageDescription'), LIMITS.description) || cleanText(value('ObjectName'), LIMITS.description),
            license: cleanText(value('LicenseShortName'), LIMITS.license),
            licenseUrl: safeUrl(cleanText(value('LicenseUrl'), 300))
        };
    };
    const parseMetadata = (json) => {
        const pages = json && json.query && json.query.pages;
        return metaOfPage(pages && Object.values(pages)[0]);
    };
    // Odpověď na dotaz s víc soubory → Map(název souboru → metadata nebo null); API vrací názvy normalizované (normalized: from → to)
    const parseMany = (json, fileNames) => {
        const out = new Map(fileNames.map(name => [name, null]));
        const query = json && json.query;
        if (!query || !query.pages) return out;
        const asked = new Map();
        const add = (title, names) => asked.set(title, [...(asked.get(title) || []), ...names]);
        fileNames.forEach(name => add(`File:${name}`, [name]));
        for (const pair of Array.isArray(query.normalized) ? query.normalized : []) {
            if (pair && asked.has(pair.from) && pair.to !== pair.from) add(pair.to, asked.get(pair.from));
        }
        for (const page of Object.values(query.pages)) {
            for (const name of (page && asked.get(page.title)) || []) out.set(name, metaOfPage(page));
        }
        return out;
    };

    // Metadata souborů (jednou za běh aplikace; nepovedený dotaz se příště zkusí znovu). load(soubor) → Promise s metadaty nebo null
    // (bez sítě i při chybě), load.many([soubory]) → pole Promise ve stejném pořadí; chybějící soubory jdou po BATCH v jednom dotazu
    const createLoader = (fetchImpl, { timeout = TIMEOUT, batch = BATCH } = {}) => {
        const cache = new Map();
        const request = (names) => {
            let timer = null;
            return Promise.race([
                Promise.resolve().then(() => fetchImpl(metadataUrl(names))).then(response => {
                    if (!response || !response.ok) throw new Error(`Commons ${response ? response.status : '?'}`);
                    return response.json();
                }).then(json => parseMany(json, names)),
                new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('Commons neodpověděly')), timeout); })
            ]).catch(() => new Map()).finally(() => clearTimeout(timer));
        };
        const many = (fileNames) => {
            const wanted = [...new Set([].concat(fileNames || []).filter(Boolean))];
            const missing = wanted.filter(name => !cache.has(name));
            for (let at = 0; at < missing.length; at += batch) {
                const chunk = missing.slice(at, at + batch);
                const done = request(chunk);
                chunk.forEach(name => {
                    const one = done.then(found => found.get(name) || null);
                    cache.set(name, one);
                    // Nepovedené (nebo bez metadat) se příště zkusí znovu
                    one.then(meta => { if (!meta && cache.get(name) === one) cache.delete(name); });
                });
            }
            return [].concat(fileNames || []).map(name => (name ? cache.get(name) : Promise.resolve(null)));
        };
        const load = (fileName) => (fileName ? many([fileName])[0] : Promise.resolve(null));
        load.many = many;
        return load;
    };

    // Záloha bez Commons: záznam souboru ze seznamu data/licenses.json ({ files: { název: { a: autor, l: licence, u: odkaz licence } } },
    // scripts/build-licenses.mjs) ve tvaru metadat s příznakem offline; null, když tam soubor není
    const licenseEntry = (data, fileName) => {
        const files = data && data.files;
        const entry = files && typeof files === 'object' && Object.prototype.hasOwnProperty.call(files, fileName) ? files[fileName] : null;
        if (!entry || typeof entry !== 'object' || (!entry.l && !entry.a)) return null;
        return { artist: cleanText(entry.a, LIMITS.artist), credit: '', date: '', description: '', license: cleanText(entry.l, LIMITS.license), licenseUrl: safeUrl(entry.u), offline: true };
    };
    // Seznam se stáhne nejvýš jednou za běh (loadJson: z mezipaměti service workeru, jinak ze sítě); nepovedené stažení se příště
    // zkusí znovu. lookup(soubor) → Promise se záznamem nebo null, nikdy chyba
    const createLicenseLookup = (loadJson, { timeout = TIMEOUT } = {}) => {
        let pending = null;
        const data = () => {
            if (!pending) {
                pending = Promise.resolve().then(loadJson)
                    .then(json => (json && typeof json === 'object' && json.files ? json : Promise.reject(new Error('Seznam licencí bez souborů'))))
                    .catch(() => { pending = null; return null; });
            }
            return pending;
        };
        return (fileName) => {
            if (!fileName) return Promise.resolve(null);
            let timer = null;
            return Promise.race([data(), new Promise(resolve => { timer = setTimeout(() => resolve(null), timeout); })])
                .then(json => (json ? licenseEntry(json, fileName) : null), () => null)
                .finally(() => clearTimeout(timer));
        };
    };

    // Obsah okna pro jeden soubor. status: 'loading' | 'ready' | 'failed'; answered = obrázek nic neprozradí (výsledek, okno s popisem,
    // atlas, hotová hra); compact = jedna z víc položek okna (řádek Zdroj je pak jen jednou nahoře)
    const buildView = ({ fileName, meta = null, answered = false, status = 'ready', label = '', compact = false }) => {
        const rows = [];
        const known = status === 'ready' && meta ? meta : null;
        // V seznamu víc obrázků (compact) jen autor a licence, zbytek je na stránce souboru (odkaz)
        if (answered && known) {
            if (known.artist) rows.push({ key: 'artist', label: 'Autor', value: known.artist });
            if (known.date && !compact) rows.push({ key: 'date', label: 'Datum', value: known.date });
            if (known.description && !compact) rows.push({ key: 'description', label: 'Popis', value: known.description });
            if (known.credit && known.credit !== known.artist && !compact) rows.push({ key: 'credit', label: 'Původ', value: known.credit });
        }
        if (known && known.license) rows.push({ key: 'license', label: 'Licence', value: known.license, href: known.licenseUrl || '' });
        if (!compact) rows.push({ key: 'source', label: 'Zdroj', value: 'Wikimedia Commons' });
        if (answered && fileName && !compact) rows.push({ key: 'file', label: 'Soubor', value: fileName });
        return {
            title: TITLE,
            label: String(label || ''),
            answered: Boolean(answered),
            rows,
            commonsUrl: answered && fileName ? pageUrl(fileName) : '',
            loading: status === 'loading',
            note: answered ? '' : NOTE,
            edited: EDITED,
            fallback: known && known.offline ? OFFLINE : '',
            error: status === 'failed' || (status === 'ready' && !meta) ? FAILED : ''
        };
    };

    const LINK = 'font-bold text-brand-700 underline underline-offset-2 dark:text-brand-300';
    const STATUS = 'text-xs font-semibold text-slate-500 dark:text-slate-400';
    const rowsHtml = (view) => view.rows.map(row => {
        const value = row.href
            ? `<a href="${escapeHtml(row.href)}" target="_blank" rel="noopener noreferrer" class="${LINK}">${escapeHtml(row.value)}</a>`
            : escapeHtml(row.value);
        return `<div data-source-row="${escapeHtml(row.key)}" class="flex gap-2"><dt class="w-16 shrink-0 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">${escapeHtml(row.label)}</dt><dd class="min-w-0 wrap-anywhere text-sm font-semibold text-slate-800 dark:text-slate-100">${value}</dd></div>`;
    }).join('');
    const statusHtml = (view) => (view.loading ? `<p data-source-status class="${STATUS}" role="status">Načítám podrobnosti…</p>`
        : view.error ? `<p data-source-status class="${STATUS}" role="status">${escapeHtml(view.error)}</p>`
            : view.fallback ? `<p data-source-status data-source-offline class="${STATUS}" role="status">${escapeHtml(view.fallback)}</p>` : '');
    const noteHtml = (text) => (text ? `<p data-source-note class="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">${escapeHtml(text)}</p>` : '');
    // Pod údaji: uvedení změn a odkaz na stránku Zdroje a licence (funguje i bez sítě)
    const footerHtml = () => `<p data-source-edited class="text-center text-xs text-slate-500 dark:text-slate-400">${escapeHtml(EDITED)} <a href="licence.html" class="inline-flex min-h-[2.5rem] items-center px-1 font-bold underline underline-offset-2">Zdroje a licence</a></p>`;
    // HTML těla okna; vše z metadat se escapuje (žádné HTML z Commons se nevkládá)
    const viewHtml = (view) => {
        const commons = view.commonsUrl
            ? `<a data-source-commons href="${escapeHtml(view.commonsUrl)}" target="_blank" rel="noopener noreferrer" class="flex min-h-[2.75rem] items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 text-sm font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"><i data-lucide="external-link" class="h-4 w-4"></i> Otevřít na Wikimedia Commons</a>` : '';
        return `<dl class="flex flex-col gap-2">${rowsHtml(view)}</dl>${statusHtml(view)}${noteHtml(view.note)}${commons}${footerHtml()}`;
    };
    // Víc obrázků v jednom okně (pohlednice, stránka pasu, vlajky v možnostech): každý v nízkém rámečku s názvem, autorem a licencí,
    // odkaz na soubor jako ikona vpravo (stránka pasu má až 18 vlajek). Před odpovědí se místo názvů ukáže jen pořadí (název by mohl
    // být odpovědí)
    const listHtml = (views) => {
        const answered = views.every(view => view.answered);
        const entries = views.map((view, index) => {
            const name = answered && view.label ? view.label : `Obrázek ${index + 1}`;
            const commons = view.commonsUrl
                ? `<a data-source-commons href="${escapeHtml(view.commonsUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(`${name}: otevřít na Wikimedia Commons`)}" title="Otevřít na Wikimedia Commons" class="-my-1 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-brand-700 hover:bg-slate-100 dark:text-brand-300 dark:hover:bg-slate-700"><i data-lucide="external-link" class="h-4 w-4"></i></a>` : '';
            return `<section data-source-entry="${index}" class="flex items-start gap-2 rounded-xl bg-white px-3 py-1.5 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700"><div class="flex min-w-0 flex-1 flex-col gap-1"><h3 class="wrap-anywhere text-sm font-black text-slate-800 dark:text-slate-100">${escapeHtml(name)}</h3>${view.rows.length ? `<dl class="flex flex-col gap-1">${rowsHtml(view)}</dl>` : ''}${statusHtml(view)}</div>${commons}</section>`;
        }).join('');
        return `<p data-source-row="source" class="text-xs font-semibold text-slate-600 dark:text-slate-300">Zdroj: Wikimedia Commons</p><div class="flex flex-col gap-1.5">${entries}</div>${noteHtml(answered ? '' : NOTE_MANY)}${footerHtml()}`;
    };
    // Tělo okna pro zdroje tlačítka: items = [{ fileName, label, status, meta }]
    const bodyHtml = (items, answered) => (items.length === 1
        ? viewHtml(buildView({ ...items[0], answered }))
        : listHtml(items.map(item => buildView({ ...item, answered, compact: true }))));
    const titleOf = (count) => (count > 1 ? TITLE_MANY : TITLE);

    // --- Tlačítko „i“ ---
    // Na pohled malé kolečko, na dotyk 44 px (p-2.5 kolem 24 px, p-3 kolem malého 20 px). place: 'bl' levý dolní roh obrázku (výchozí),
    // 'br' pravý dolní, 'tr' pravý horní, 'corner' roh malého náhledu (plocha na dotyk přesahuje ven), 'inline' v řádku vedle textu;
    // tone: 'dark' (na fotce), 'light' (na kartě), 'paper' (papírový štítek: fotka ve spisu a pohlednice v Hádej, list v Dobývání).
    // Skryté (hidden), dokud se obrázek nenačte. Adresu dodá setSources/attach (mimo atributy: název souboru bývá odpovědí); url jen
    // tam, kde obrázek nic neprozradí (open = údaje jsou celé hned, třeba vlaječka sovy v Nastavení)
    const PLACES = {
        bl: 'absolute bottom-0 left-0 z-10',
        br: 'absolute bottom-0 right-0 z-10',
        tr: 'absolute right-0 top-0 z-10',
        corner: 'absolute -bottom-3 -left-3 z-10',
        inline: 'relative z-10 -m-2.5 shrink-0'
    };
    const TONES = {
        dark: 'bg-black/55 font-serif text-sm font-bold italic leading-none text-white shadow backdrop-blur-sm',
        light: 'bg-white font-serif text-sm font-bold italic leading-none text-slate-600 shadow-sm ring-1 ring-slate-300 dark:bg-slate-700 dark:text-slate-100 dark:ring-slate-500',
        paper: 'photo-info-paper font-serif text-sm font-bold italic leading-none'
    };
    const buttonHtml = ({ url = '', hidden = true, place = 'bl', tone = 'dark', small = false, open = false } = {}) => {
        const where = PLACES[place] || PLACES.bl;
        const look = TONES[tone] || TONES.dark;
        return `<button type="button" data-photo-info${url ? ` data-url="${escapeHtml(url)}"` : ''}${open ? ' data-photo-open' : ''} aria-label="${TITLE}" aria-haspopup="dialog" class="${hidden ? 'hidden ' : ''}${where} ${small ? 'p-3' : 'p-2.5'}"><span class="flex ${small ? 'h-5 w-5' : 'h-6 w-6'} items-center justify-center rounded-full ${look}" aria-hidden="true">i</span></button>`;
    };

    // Zdroje tlačítka jen v paměti (WeakMap), ne v atributu data-url, kde by název souboru šel přečíst před odpovědí.
    // entries = adresa, pole adres nebo [{ url, label }], nebo funkce, která je vrátí až při klepnutí (obrázky, které se načetly);
    // secret = true / false nebo funkce (true = obrázek je ještě tajný, okno ukáže jen licenci); bez secret rozhodne okno samo
    const buttons = new WeakMap();
    const setSources = (button, entries, { secret } = {}) => {
        if (!button) return;
        if (entries) buttons.set(button, { entries, secret }); else buttons.delete(button);
        if (button.removeAttribute) button.removeAttribute('data-url');
    };
    const setUrl = (button, url, options) => setSources(button, url || null, options);
    const listOf = (value) => {
        const list = typeof value === 'function' ? value() : value;
        return [].concat(list || []).map(entry => (typeof entry === 'string' ? { url: entry } : entry)).filter(entry => entry && entry.url);
    };
    const rawOf = (button) => {
        const stored = button && buttons.get(button);
        if (stored) return stored.entries;
        return (button && button.dataset && button.dataset.url) || null;
    };
    // [{ url, label, fileName }] jen ze souborů z Commons, každý soubor jednou
    const sourcesOf = (button) => {
        let list = [];
        try { list = listOf(rawOf(button)); } catch (e) { list = []; }
        const seen = new Set();
        return list.map(entry => ({ url: String(entry.url), label: String(entry.label || ''), fileName: fileFromUrl(entry.url) }))
            .filter(entry => entry.fileName && !seen.has(entry.fileName) && seen.add(entry.fileName));
    };
    const urlOf = (button) => (sourcesOf(button)[0] || {}).url || '';
    // true / false podle zápisu u tlačítka, undefined = tlačítko to neříká (rozhodne okno podle obrazovky)
    const isSecret = (button) => {
        const stored = button && buttons.get(button);
        if (stored && stored.secret !== undefined) {
            try { return Boolean(typeof stored.secret === 'function' ? stored.secret() : stored.secret); } catch (e) { return true; }
        }
        if (button && button.hasAttribute && button.hasAttribute('data-photo-open')) return false;
        return undefined;
    };
    // „i“ do prvku host (DOM): dřívější „i“ přímo v host zmizí, nové dostane zdroje a tajnost (jen v paměti). Vrátí tlačítko, nebo null
    const attach = (host, entries, { secret, place, tone, small, hidden = false } = {}) => {
        if (!host || typeof host.insertAdjacentHTML !== 'function') return null;
        Array.from(host.children || []).forEach(child => { if (child.hasAttribute && child.hasAttribute('data-photo-info')) child.remove(); });
        host.insertAdjacentHTML('beforeend', buttonHtml({ hidden, place, tone, small }));
        const button = host.lastElementChild;
        setSources(button, entries, { secret });
        return button;
    };
    // „i“ se ukáže, až se obrázek img načte (při chybě zůstane skryté)
    const showWith = (button, img) => {
        if (!button || !img) return;
        const show = () => { if (img.naturalWidth && button.classList) button.classList.remove('hidden'); };
        if (img.complete) show(); else img.addEventListener('load', show, { once: true });
    };
    // Zkouška, jestli se obrázek načte (miniatura jako pozadí nemá událost load ani error): Promise s true po načtení, false při chybě,
    // bez sítě a mimo prohlížeč. Pozadí i zkouška berou stejnou adresu, obrázek se stáhne jednou. Pamatuje se jen úspěch (nepovedené
    // načtení se příště zkusí znovu)
    const probes = new Map();
    const probeImage = (url) => {
        if (!url || typeof Image !== 'function') return Promise.resolve(false);
        if (probes.has(url)) return probes.get(url);
        const done = new Promise(resolve => {
            const img = new Image();
            img.onload = () => resolve(img.naturalWidth > 0);
            img.onerror = () => resolve(false);
            img.src = url;
        });
        probes.set(url, done);
        done.then(ok => { if (!ok) probes.delete(url); });
        return done;
    };
    // Adresa miniatury, která se opravdu načte: náhled, a když ne, původní soubor z Commons (náhled širší než originál Commons nevrátí).
    // probe(adresa) → Promise s true / false (výchozí probeImage). Promise s adresou, nebo null, když se nenačte nic
    const loadThumb = (url, probe = probeImage) => Promise.resolve(url ? probe(url) : false).then(ok => {
        if (ok) return url;
        const file = fileUrlOf(url);
        return file ? Promise.resolve(probe(file)).then(fileOk => (fileOk ? file : null)) : null;
    }).catch(() => null);
    // Miniatury z Commons v root (DOM, číselné a časové otázky): [data-photo-thumb] mimo tlačítko dostane vlastní malé „i“ (do obalu
    // [data-photo-host], místo podle hodnoty atributu, výchozí roh 'corner'), miniatury v řádcích, které jsou samy tlačítkem, jedno
    // společné „i“ v [data-photo-slot] skupiny [data-photo-group]. urlOf(prvek) → adresa obrázku; popisek z data-photo-label
    // (v okně až po odpovědi). Bez secret v options rozhodne okno podle obrazovky (před odpovědí jen licence).
    // „i“ je skryté, dokud se obrázek nenačte (options.load(adresa) → Promise s adresou, která se načetla, nebo null; výchozí loadThumb)
    // a dokud miniatura nemá na obrazovce rozměr (bez obrázku by „i“ leželo přes text vedle prázdného místa). Načtený obrázek dostane
    // options.onLoad(miniatura, adresa) (třeba původní soubor místo náhledu), nenačtený options.onFail(miniatura) (hra ukáže náhradu bez
    // obrázku) a jeho „i“ zmizí. Společné „i“ skupiny ukáže jen obrázky, které se načetly
    const wireThumbs = (rootEl, urlOfThumb, options = {}) => {
        if (!rootEl || !rootEl.querySelectorAll) return;
        const { load = loadThumb, onLoad = null, onFail = null, ...rest } = options;
        const loaded = new Set();
        const entryOf = (thumb) => ({ url: urlOfThumb(thumb), label: thumb.getAttribute('data-photo-label') || '' });
        const sized = (element) => !element || !('offsetWidth' in element) || (element.offsetWidth > 0 && element.offsetHeight > 0);
        const groups = new Map();
        rootEl.querySelectorAll('[data-photo-group]').forEach(group => {
            const slot = group.querySelector('[data-photo-slot]');
            const thumbs = Array.from(group.querySelectorAll('[data-photo-thumb]')).filter(thumb => fileFromUrl(urlOfThumb(thumb)));
            if (!slot || !thumbs.length) return;
            const button = attach(slot, () => thumbs.filter(thumb => loaded.has(thumb)).map(entryOf), { ...rest, place: 'inline', tone: 'light', hidden: true });
            groups.set(group, button);
        });
        rootEl.querySelectorAll('[data-photo-thumb]').forEach(thumb => {
            const url = urlOfThumb(thumb);
            if (!url) return;
            const group = thumb.closest('[data-photo-group]');
            const host = group ? null : thumb.closest('[data-photo-host]');
            const own = host && fileFromUrl(url) ? attach(host, [entryOf(thumb)], { ...rest, place: host.getAttribute('data-photo-host') || 'corner', small: true, hidden: true }) : null;
            const button = own || (group && fileFromUrl(url) ? groups.get(group) : null);
            Promise.resolve().then(() => load(url)).catch(() => null).then(src => {
                if (!src) {
                    if (own) own.remove();
                    if (onFail) onFail(thumb);
                    return;
                }
                loaded.add(thumb);
                if (onLoad) onLoad(thumb, src);
                if (button && button.classList && sized(thumb)) button.classList.remove('hidden');
            });
        });
    };

    return {
        API, TITLE, TITLE_MANY, NOTE, NOTE_MANY, EDITED, OFFLINE, BATCH, buttonHtml, setUrl, setSources, urlOf, sourcesOf, isSecret, attach, showWith, wireThumbs, probeImage, loadThumb,
        fileFromUrl, fileUrlOf, pageUrl, metadataUrl, decodeEntities, cleanText, parseMetadata, parseMany, createLoader, licenseEntry, createLicenseLookup,
        buildView, viewHtml, listHtml, bodyHtml, titleOf, escapeHtml
    };
});

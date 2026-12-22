// Okno „Zdroj obrázku“ (tlačítko „i“ u obrázku z Wikimedia Commons): licence hned, autor, popis a odkaz na Commons až po odpovědi –
// u obrazu je autor odpovědí a název souboru bývá název místa. Vlastní malé okno nad vším (i nad oknem s popisem a dialogem, které
// nezavře). Jedno „i“ může mít víc obrázků (pohlednice, stránka pasu, vlajky v možnostech): okno je ukáže pod sebou a metadata
// stáhne jedním dotazem. Když Commons neodpovídají, údaje vezme ze seznamu data/licenses.json (z mezipaměti, jinak ze sítě);
// bez obojího ukáže, co jde (licenci, po odpovědi soubor a odkaz) a odkaz na stránku Zdroje a licence.
// Část app.js (tests/source-read.js PARTS): app.js volá create(ctx) a předá mu, jestli je obrázek na obrazovce před odpovědí.
(function (root, factory) {
    const api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantPhotoSourceUi = api;
})(typeof self !== 'undefined' ? self : this, (root) => {
    'use strict';
    const LICENSES = 'data/licenses.json';

    // ctx: Source (photo-source.js), trapFocus(overlay), renderIcons(element), beforeAnswer(button) → true, když je obrázek v otázce,
    // na kterou hráč ještě neodpověděl (pro „i“, které to samo neříká), fetchImpl (výchozí fetch)
    const create = ({ Source, trapFocus = () => {}, renderIcons = () => {}, beforeAnswer = () => false, fetchImpl = null }) => {
        const doc = root.document;
        const get = fetchImpl || ((url, options) => root.fetch(url, options));
        const load = Source.createLoader((url) => get(url, { credentials: 'omit' }));
        // Seznam licencí: nejdřív mezipaměť service workeru (bez sítě), pak síť
        const licenses = Source.createLicenseLookup(async () => {
            const cached = root.caches && root.caches.match ? await root.caches.match(LICENSES, { ignoreSearch: true }).catch(() => null) : null;
            const response = cached || await get(LICENSES);
            if (!response || !response.ok) throw new Error('Seznam licencí se nenačetl');
            return response.json();
        });
        let opener = null;
        const isOpen = () => Boolean(doc.getElementById('photo-source'));
        const close = () => {
            const overlay = doc.getElementById('photo-source');
            if (!overlay) return;
            overlay.remove();
            if (opener && opener.isConnected) opener.focus({ preventScroll: true });
            opener = null;
        };
        const open = (button) => {
            const entries = Source.sourcesOf(button);
            if (!entries.length) return false;
            close();
            const secret = Source.isSecret(button);
            const answered = secret === undefined ? !beforeAnswer(button) : !secret;
            opener = button;
            const overlay = doc.createElement('div');
            overlay.id = 'photo-source';
            overlay.setAttribute('role', 'dialog');
            overlay.setAttribute('aria-modal', 'true');
            overlay.setAttribute('aria-labelledby', 'photo-source-title');
            overlay.className = 'fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/60 p-4 backdrop-blur-sm sm:items-center';
            overlay.innerHTML = `
                <div class="fade-in flex max-h-[92dvh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-[1.75rem] bg-slate-50 p-5 shadow-2xl dark:bg-slate-900">
                    <div class="-mt-1 flex items-center justify-between">
                        <h2 id="photo-source-title" class="flex items-center gap-2 text-lg font-black text-slate-800 dark:text-slate-100"><i data-lucide="image" class="h-5 w-5"></i> ${Source.escapeHtml(Source.titleOf(entries.length))}</h2>
                        <button type="button" data-close aria-label="Zavřít" class="-m-1 rounded-xl p-2.5 text-slate-500 hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800"><i data-lucide="x" class="h-5 w-5"></i></button>
                    </div>
                    <div data-source-body class="flex flex-col gap-3"></div>
                </div>`;
            const body = overlay.querySelector('[data-source-body]');
            const items = entries.map(entry => ({ fileName: entry.fileName, label: entry.label, status: 'loading', meta: null }));
            const draw = () => {
                body.innerHTML = Source.bodyHtml(items, answered);
                renderIcons(body);
            };
            draw();
            overlay.addEventListener('click', (event) => {
                if (event.target === overlay || event.target.closest('[data-close]')) close();
            });
            trapFocus(overlay);
            doc.body.appendChild(overlay);
            renderIcons(overlay);
            overlay.querySelector('[data-close]').focus();
            // Commons (víc souborů jedním dotazem), u souboru bez odpovědi záloha ze seznamu licencí; okno se překreslí po každém
            load.many(items.map(item => item.fileName)).forEach((request, index) => {
                Promise.resolve(request).then(meta => meta || licenses(items[index].fileName)).catch(() => null).then(meta => {
                    if (!overlay.isConnected) return;
                    items[index] = { ...items[index], status: meta ? 'ready' : 'failed', meta: meta || null };
                    draw();
                });
            });
            return true;
        };
        // Klepnutí kamkoli v aplikaci: „i“ s aspoň jedním obrázkem z Commons otevře okno
        const onClick = (event) => {
            const button = event.target && event.target.closest ? event.target.closest('[data-photo-info]') : null;
            return Boolean(button && Source.sourcesOf(button).length && open(button));
        };
        return { open, close, isOpen, onClick };
    };

    return { create, LICENSES };
});

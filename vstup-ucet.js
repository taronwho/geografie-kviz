// Vstup do účtu (docs/sovicka/189-vstup-do-uctu.md): před přihlášením přes Google měsíc a rok narození a souhlas s podmínkami. Účet je od 16 let,
// hra bez účtu je pro všechny. Datum se nikam neukládá ani neposílá, na server jde jen to, že hráč věk potvrdil a kterou verzi podmínek přijal.
// - login(): bez potvrzení v tomto telefonu se nejdřív ukážou okna, pak teprve přihlášení.
// - check(user): po přihlášení. Účet, který podmínky ještě nepřijal, je přijme (právě potvrzené se jen zapíšou, jinak okno, které nejde zavřít).
// Server bez funkcí (404) vstup nechá být. Načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantVstupUcet = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const VERSION = '2026-12-31'; // platí od, stejně jako v soukromi.html
    const KEY = 'mudrlant.vstup'; // { v, t } naposledy potvrzeno v telefonu, { stop } do kdy se po nízkém věku neptá znovu
    const ACCOUNTS = 'mudrlant.vstupUcty'; // { číslo účtu: verze }
    const MONTHS = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
    const FRESH = 30 * 60 * 1000;
    const STOP = 24 * 3600 * 1000;
    // Den narození se neptá, takže v měsíci šestnáctých narozenin ještě ne
    const oldEnough = (month, year, now) => (now.getFullYear() - year) * 12 + now.getMonth() + 1 - month > 192;
    const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

    const create = (ctx) => {
        const now = () => (ctx.now ? ctx.now() : Date.now());
        const rec = () => { const value = ctx.readJson(KEY); return isObject(value) ? value : {}; };
        const accounts = () => { const value = ctx.readJson(ACCOUNTS); return isObject(value) ? value : {}; };
        const known = () => Object.values(accounts()).includes(VERSION);
        const remember = (id) => ctx.writeJson(ACCOUNTS, { ...accounts(), [id]: VERSION });
        const fresh = () => { const r = rec(); return r.v === VERSION && Number.isFinite(r.t) && now() - r.t < FRESH && now() >= r.t; };
        const TEXT = 'text-sm leading-snug text-slate-600 dark:text-slate-300';
        const FIELD = 'w-full rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 text-base font-bold text-slate-800 focus:border-brand-600 focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';
        let waiting = false;

        // Kroky: narozeni → souhlas, nebo nizky. account = přihlášený účet, okno pak nejde zavřít (jen souhlas, nebo odhlášení)
        const open = (step, { account = null, done, note = '', month = '', year = '' }) => {
            const again = (next, more = {}) => open(next, { account, done, ...more });
            const lock = Boolean(account);
            const out = account ? `<button type="button" data-vstup-odhlasit class="${ctx.secondary()}">Odhlásit se</button>` : '';
            if (step === 'nizky') {
                ctx.showDialog('Účet zatím nejde použít', `
                    <div class="flex flex-col gap-3" data-vstup="nizky">
                        <p class="${TEXT}">${account ? 'Podle data narození tu účet mít nemůžeš. Když je datum špatně, oprav ho. Jinak účet smaž, předtím si můžeš stáhnout svá data.' : 'Podle data narození si účet zatím založit nemůžeš. Hrát můžeš dál bez účtu, hra se ukládá v tomhle zařízení.'}</p>
                        ${account ? `<button type="button" data-vstup-znovu class="${ctx.primary()}">Opravit datum</button>
                        <button type="button" data-vstup-smazat class="${ctx.secondary()}">Data a smazání účtu</button>${out}` : `<button type="button" data-close class="${ctx.primary()}">Hrát bez účtu</button>`}
                    </div>`, { lock, onClick: (event) => {
                    if (event.target.closest('[data-vstup-znovu]')) again('narozeni');
                    else if (event.target.closest('[data-vstup-smazat]')) ctx.openDelete(() => again('nizky'));
                    else if (event.target.closest('[data-vstup-odhlasit]')) leave();
                } });
                return;
            }
            if (step === 'narozeni') {
                const top = new Date(now()).getFullYear();
                ctx.showDialog('Kdy máš narozeniny?', `
                    <form class="flex flex-col gap-3" data-vstup="narozeni" autocomplete="off">
                        <p class="${TEXT}">${account ? 'Účty teď potřebují vědět, jestli je hráč dost starý.' : 'Než se přihlásíš, vyplň měsíc a rok narození.'} Datum nikam neukládáme ani neposíláme.</p>
                        <div class="grid grid-cols-2 gap-2">
                            <label class="flex flex-col gap-1 text-xs font-bold text-slate-600 dark:text-slate-300">Měsíc
                                <select id="vstup-mesic" class="${FIELD}"><option value="">Vyber</option>${MONTHS.map((name, i) => `<option value="${i + 1}"${String(i + 1) === String(month) ? ' selected' : ''}>${name}</option>`).join('')}</select></label>
                            <label class="flex flex-col gap-1 text-xs font-bold text-slate-600 dark:text-slate-300">Rok
                                <select id="vstup-rok" class="${FIELD}"><option value="">Vyber</option>${Array.from({ length: 110 }, (_, i) => top - i).map(y => `<option value="${y}"${String(y) === String(year) ? ' selected' : ''}>${y}</option>`).join('')}</select></label>
                        </div>
                        ${note ? ctx.note(note) : ''}
                        <button type="submit" class="${ctx.primary()}">Pokračovat</button>
                        ${account ? out : `<button type="button" data-close class="${ctx.secondary()}">Hrát bez účtu</button>`}
                    </form>`, { lock, onClick: (event) => { if (event.target.closest('[data-vstup-odhlasit]')) leave(); }, onSubmit: () => {
                    const m = Number(document.getElementById('vstup-mesic').value), y = Number(document.getElementById('vstup-rok').value);
                    if (!m || !y) { again('narozeni', { note: 'Vyber měsíc i rok.', month: m || '', year: y || '' }); return; }
                    if (oldEnough(m, y, new Date(now()))) { again('souhlas'); return; }
                    if (!account) ctx.writeJson(KEY, { stop: now() + STOP });
                    again('nizky');
                } });
                return;
            }
            const busy = note === 'busy';
            ctx.showDialog('Podmínky a ochrana údajů', `
                <div class="flex flex-col gap-3" data-vstup="souhlas">
                    <p class="${TEXT}">Účet ukládá tvůj postup, přezdívku a výsledky. Ostatní hráči uvidí přezdívku a obrázek, tvoje jméno a e-mail z Googlu nikdy.</p>
                    <p class="${TEXT}">Přečti si <a href="soukromi.html#podminky" target="_blank" rel="noopener" class="font-bold underline">Podmínky použití</a> a <a href="soukromi.html" target="_blank" rel="noopener" class="font-bold underline">Ochranu osobních údajů</a>.</p>
                    ${note && !busy ? ctx.note(note) : ''}
                    <button type="button" data-vstup-souhlas ${busy ? 'disabled' : ''} class="${ctx.primary()}">${busy ? 'Ukládám' : 'Souhlasím s podmínkami'}</button>
                    ${account ? out : `<button type="button" data-close class="${ctx.secondary()}">Hrát bez účtu</button>`}
                </div>`, { lock, onClick: async (event) => {
                if (event.target.closest('[data-vstup-odhlasit]')) { leave(); return; }
                if (busy || !event.target.closest('[data-vstup-souhlas]')) return;
                if (!account) { ctx.writeJson(KEY, { v: VERSION, t: now() }); ctx.closeDialog(); done(); return; }
                again('souhlas', { note: 'busy' });
                try { await ctx.accept(VERSION); } catch (error) { again('souhlas', { note: 'Souhlas se nepodařilo uložit. Zkus to znovu.' }); return; }
                remember(account); ctx.closeDialog(); done();
            } });
        };
        const leave = () => { waiting = false; ctx.closeDialog(); ctx.logout(); };

        const login = (go) => {
            const r = rec();
            if (Number.isFinite(r.stop) && r.stop > now() && r.stop <= now() + STOP) { open('nizky', { done: go }); return; }
            if (known() || fresh()) { go(); return; }
            open('narozeni', { done: go });
        };

        // Vrací true, když účet smí dál (přezdívka, ostatní nabídky)
        const check = async (user) => {
            const id = String(user.id);
            if (accounts()[id] === VERSION) return true;
            let version;
            try { version = await ctx.terms(); } catch (error) { return true; } // bez spojení nebo bez funkce: příště
            if (version === undefined) return true;
            if (version && version >= VERSION) { remember(id); return true; }
            if (fresh()) {
                try { await ctx.accept(VERSION); remember(id); return true; } catch (error) { /* zeptá se okno */ }
            }
            if (waiting) return false;
            waiting = true;
            return new Promise(resolve => {
                // Okno počká, až nic jiného neběží. Kdyby ho něco zavřelo, otevře se znovu, dokud hráč nesouhlasí nebo se neodhlásí
                const watch = () => {
                    if (!waiting) return;
                    const signed = ctx.signedUser();
                    if (!signed || String(signed.id) !== id) { waiting = false; resolve(false); return; }
                    if (!ctx.blocked()) open(version ? 'souhlas' : 'narozeni', { account: id, done: () => { waiting = false; resolve(true); } });
                    setTimeout(watch, 1500);
                };
                watch();
            });
        };
        return { login, check, waiting: () => waiting };
    };
    return { VERSION, KEY, ACCOUNTS, oldEnough, create };
});

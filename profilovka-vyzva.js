// Výběr profilového obrázku po přihlášení, část app.js (docs/sovicka/84-profilovka-vyzva.md). Skoro všichni hráči měli lišku, protože je
// v nabídce první a databáze ji dává jako výchozí (profiles.avatar default). Proto:
// 1. Nový účet (Supabase created_at nejvýš NEW_WINDOW zpět, auth.js user.created) s pořád výchozí liškou na smaragdovém pozadí dostane
//    náhodné zvířátko (bez lišky) a náhodnou barvu pozadí (bez černé). Ukládá se jen obrázek a barva (Social.saveAvatar), bez změny schématu.
// 2. Pak se jednou ukáže okno s mřížkou zvířátek, tlačítky Vybrat a Později: novému hráči (co mu hra vybrala) a jednou i stávajícím hráčům,
//    kteří mají pořád lišku na smaragdovém pozadí bez sovy (jestli si lišku vybrali sami, nejde poznat, proto okno říká, že si ji můžou nechat).
//    Okno se pamatuje v zařízení na účet (KEY), počká, až nic jiného neběží (ctx.blocked: pushOfferBlocked a nabídka přezdívky),
//    a v automatických testech (navigator.webdriver) se ukáže jen s mudrlant.avatarTest. Data stávajících hráčů se sama nemění.
// app.js volá create(ctx) a po načtení profilu afterLoad(user); načítá se v index.html před app.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantProfilovkaVyzva = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.avatarAsked';
    const TEST_KEY = 'mudrlant.avatarTest';
    const DEFAULT_AVATAR = '🦊';
    const DEFAULT_COLOR = 'emerald';
    const NEW_WINDOW = 30 * 60 * 1000;
    const RETRY_MS = 3000;
    const RETRY_MAX = 60;

    // Pořád výchozí vzhled z databáze: liška, smaragdové pozadí, žádná sova
    const isDefaultLook = (profile) => Boolean(profile) && profile.avatar === DEFAULT_AVATAR && (!profile.color || profile.color === DEFAULT_COLOR) && !profile.owl;
    // Účet vznikl právě teď (nejvýš NEW_WINDOW zpět); čas z budoucnosti o pár minut (hodiny zařízení) se toleruje
    const isNewAccount = (user, now = Date.now()) => {
        const created = user && typeof user.created === 'string' ? Date.parse(user.created) : NaN;
        if (!Number.isFinite(created)) return false;
        const age = now - created;
        return age >= -5 * 60 * 1000 && age <= NEW_WINDOW;
    };
    // Náhodné zvířátko (bez lišky, té je už dost) a barva pozadí (bez černé); rand je kvůli testům
    const randomLook = (avatars, colors, rand = Math.random) => {
        const animals = (avatars || []).filter(value => value !== DEFAULT_AVATAR);
        const palette = (colors || []).filter(value => value !== 'cerna');
        const pick = (list) => list[Math.min(list.length - 1, Math.floor(Math.max(0, Number(rand()) || 0) * list.length))];
        if (!animals.length) return null;
        return { avatar: pick(animals), color: palette.length ? pick(palette) : DEFAULT_COLOR };
    };
    // Seznam účtů, kterým se v zařízení okno už ukázalo (nejvýš 20 posledních)
    const askedList = (value) => (Array.isArray(value) ? value.filter(id => typeof id === 'string') : []);
    const wasAsked = (value, id) => askedList(value).includes(id);
    const withAsked = (value, id) => [...askedList(value).filter(other => other !== id), id].slice(-20);
    // Ukázat okno? Jen přihlášenému s načteným profilem, jednou na účet a zařízení, novému hráči nebo hráči s výchozí liškou
    const shouldOffer = ({ profile, user, asked, fresh = false, automated = false, testFlag = false }) => {
        if (!user || !profile || profile.id !== user.id) return false;
        if (automated && !testFlag) return false;
        if (wasAsked(asked, user.id)) return false;
        if (profile.owl) return false;
        return Boolean(fresh) || isDefaultLook(profile);
    };

    // ctx: Social, readJson(key), writeJson(key, value), signedUser(), getProfile(), setProfile(profile) (uloží a překreslí),
    // blocked() (jiné okno, hra, průvodce, přezdívka), showDialog, closeDialog, escapeHtml, avatarArt(value, sizeClass),
    // avatarHtml(player, sizeClass), primary(), secondary() (třídy tlačítek), note(text), showToast(text)
    const create = (ctx) => {
        const { Social } = ctx;
        const esc = ctx.escapeHtml;
        let timer = 0;
        let busyRandom = false;
        const automated = () => { try { return Boolean(navigator.webdriver); } catch (error) { return false; } };
        const testFlag = () => { try { return Boolean(localStorage.getItem(TEST_KEY)); } catch (error) { return false; } };
        const asked = (id) => wasAsked(ctx.readJson(KEY), id);
        const markAsked = (id) => { if (id) ctx.writeJson(KEY, withAsked(ctx.readJson(KEY), id)); };
        const animalName = (value) => { const art = Social.animalArt ? Social.animalArt(value) : null; return art ? art.title : 'Obrázek'; };
        const same = (user) => { const now = ctx.signedUser(); return Boolean(now && user && now.id === user.id); };

        // Nový účet s výchozí liškou: náhodné zvířátko a barva (jen jednou, okno se pak ukáže s tím, co hra vybrala)
        const assignRandom = async (user) => {
            const look = randomLook(Social.AVATARS, Social.COLORS);
            if (!look || !Social.saveAvatar) return false;
            busyRandom = true;
            try {
                const saved = await Social.saveAvatar(user.id, look);
                if (!saved || !same(user)) return false;
                const current = ctx.getProfile();
                if (!current || current.id !== user.id) return false;
                ctx.setProfile({ ...current, avatar: saved.avatar, color: saved.color });
                return true;
            } catch (error) {
                // Bez sítě zůstane liška; příští načtení (dokud je účet nový) to zkusí znovu
                return false;
            } finally {
                busyRandom = false;
            }
        };

        // randomized = hra právě vybrala náhodné zvířátko (text okna to řekne)
        const open = (user, randomized) => {
            const start = ctx.getProfile();
            if (!start || start.id !== user.id) return;
            markAsked(user.id);
            const draft = { pick: start.avatar, busy: false, note: '' };
            // id dlaždice: po překreslení okna zůstane zaměřená (ovládání klávesnicí)
            const tiles = () => Social.AVATARS.map((emoji, index) => {
                const on = emoji === draft.pick;
                const name = animalName(emoji);
                return `<button type="button" id="avatar-offer-${index}" data-avatar-offer="${esc(emoji)}" aria-label="${esc(name)}" title="${esc(name)}" aria-pressed="${on}"
                    class="pv-tile flex aspect-square w-full items-center justify-center rounded-2xl border-2 transition-transform active:scale-95 ${on ? 'pv-tile-on border-brand-600 bg-brand-50 dark:bg-brand-900/40' : 'border-transparent bg-white dark:bg-slate-800'}">${ctx.avatarArt(emoji, 'h-[86%] w-[86%]') || esc(emoji)}</button>`;
            }).join('');
            const render = () => {
                const profile = ctx.getProfile() || start;
                const name = animalName(draft.pick);
                const changed = draft.pick !== start.avatar;
                const lead = changed ? `Vybráno: <b>${esc(name)}</b>`
                    : randomized ? `Hra ti náhodně vybrala: <b>${esc(name)}</b>`
                    : `Teď máš: <b>${esc(name)}</b>`;
                const hint = !changed && draft.pick === DEFAULT_AVATAR
                    ? 'Lišku má hodně hráčů. Klidně si ji nech, nebo vyber jinou.'
                    : 'Klepni na jiné zvířátko, nebo si tohle nech.';
                ctx.showDialog('Tvůj profilový obrázek', `
                    <div id="avatar-offer" class="flex flex-col gap-3">
                        <div class="flex items-center gap-3">
                            <span class="pv-preview shrink-0">${ctx.avatarHtml({ ...profile, avatar: draft.pick, owl: null }, 'h-14 w-14 text-3xl')}</span>
                            <div class="min-w-0">
                                <p class="text-base font-bold leading-snug text-slate-800 dark:text-slate-100" data-avatar-offer-name>${lead}</p>
                                <p class="text-sm leading-snug text-slate-600 dark:text-slate-300">${hint}</p>
                            </div>
                        </div>
                        <div role="group" aria-label="Zvířátka" class="grid grid-cols-5 gap-1.5 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800/60">${tiles()}</div>
                        <p class="text-xs font-semibold leading-snug text-slate-500 dark:text-slate-400">Další obrázky a barvy: Nastavení → Profil.</p>
                        ${draft.note ? ctx.note(draft.note) : ''}
                        <div class="grid grid-cols-2 gap-2">
                            <button type="button" data-close class="${ctx.secondary()}">Později</button>
                            <button type="button" data-avatar-offer-save ${draft.busy ? 'disabled' : ''} class="${ctx.primary()}">${draft.busy ? 'Ukládám' : 'Vybrat'}</button>
                        </div>
                    </div>`, {
                    onClick: async (event) => {
                        const tile = event.target.closest('[data-avatar-offer]');
                        if (tile) {
                            if (draft.busy) return;
                            draft.pick = tile.getAttribute('data-avatar-offer');
                            draft.note = '';
                            render();
                            return;
                        }
                        if (!event.target.closest('[data-avatar-offer-save]') || draft.busy) return;
                        const profileNow = ctx.getProfile();
                        if (!profileNow || profileNow.id !== user.id || !same(user)) { ctx.closeDialog(); return; }
                        if (draft.pick === profileNow.avatar && !profileNow.owl) { ctx.closeDialog(); ctx.showToast(`Obrázek zůstává: ${animalName(draft.pick)}`); return; }
                        draft.busy = true; draft.note = ''; render();
                        try {
                            const saved = await Social.saveAvatar(user.id, { avatar: draft.pick, color: profileNow.color });
                            if (!same(user)) return;
                            const current = ctx.getProfile() || profileNow;
                            ctx.setProfile({ ...current, avatar: saved ? saved.avatar : draft.pick, color: saved ? saved.color : current.color, owl: null });
                            ctx.closeDialog();
                            ctx.showToast(`Obrázek uložen: ${animalName(saved ? saved.avatar : draft.pick)}`);
                            return;
                        } catch (error) {
                            draft.note = 'Uložení se nepodařilo, zkus to znovu.';
                        }
                        draft.busy = false; render();
                    }
                });
            };
            render();
        };

        // Počká, až nic jiného neběží (nejvýš RETRY_MAX × RETRY_MS, pak zkusí až příští načtení profilu)
        const schedule = (user, fresh, randomized, tries = 0) => {
            clearTimeout(timer);
            if (!same(user)) return;
            const profile = ctx.getProfile();
            if (!shouldOffer({ profile, user, asked: ctx.readJson(KEY), fresh, automated: automated(), testFlag: testFlag() })) return;
            if (busyRandom || ctx.blocked()) { if (tries < RETRY_MAX) timer = setTimeout(() => schedule(user, fresh, randomized, tries + 1), RETRY_MS); return; }
            open(user, randomized);
        };

        // Po načtení profilu (app.js loadMyProfile): nový účet okno dostane vždy (i když se mezitím stránka obnovila),
        // stávající jen s výchozí liškou
        const afterLoad = async (user) => {
            const profile = ctx.getProfile();
            if (!user || !profile || profile.id !== user.id || busyRandom) return;
            const fresh = isNewAccount(user);
            let randomized = false;
            if (fresh && !asked(user.id) && isDefaultLook(profile)) randomized = await assignRandom(user);
            schedule(user, fresh, randomized);
        };

        return { afterLoad, markAsked, open: (user) => open(user, false) };
    };

    return { create, KEY, TEST_KEY, NEW_WINDOW, isDefaultLook, isNewAccount, randomLook, wasAsked, withAsked, shouldOffer };
});

// Hlídač startu (docs/sovicka/140-start-balicky.md): první skript stránky, běží hned v hlavičce, ještě než se stahují ostatní.
// Když se některý skript nebo styly nestáhnou, nebo hra po načtení zůstane na „Načítám“, stránku jednou sám obnoví. Když ani to nepomůže
// (třeba bez internetu), ukáže zprávu s tlačítkem místo prázdné nebo napůl funkční hry.
// Skripty přidané později (Karetní duel) si chyby řeší samy: hlídají se jen ty z index.html (defer).
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantStart = api.install(root);
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    const KEY = 'mudrlant.startZnovu'; // sessionStorage: kdy a kvůli čemu se stránka obnovila sama
    const PAUSE = 10 * 60000; // znovu sama nejdřív za 10 minut, jinak by se bez internetu obnovovala dokola
    const WAIT = 1500; // jak dlouho po načtení smí zůstat „Načítám“

    const install = (win) => {
        const doc = win.document;
        const failed = [];
        let over = false;
        const store = (() => { try { return win.sessionStorage; } catch (error) { return null; } })();
        const last = () => { try { return JSON.parse(store.getItem(KEY)) || null; } catch (error) { return null; } };
        const show = () => {
            if (doc.getElementById('start-chyba')) return;
            const box = doc.createElement('div');
            box.id = 'start-chyba';
            box.setAttribute('role', 'alert');
            box.className = 'fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-slate-50 dark:bg-slate-900 px-8 text-center';
            box.innerHTML = '<img src="icons/logo.webp" alt="" class="h-24 w-auto">'
                + '<p class="text-lg font-black text-slate-800 dark:text-slate-100">Hru se nepodařilo celou načíst</p>'
                + '<p class="text-[15px] text-slate-600 dark:text-slate-300">Zkontroluj připojení k internetu a zkus to znovu. O postup nepřijdeš.</p>'
                + '<button type="button" class="rounded-2xl btn-3d bg-brand-700 px-6 py-3 text-[15px] font-black text-white">Zkusit znovu</button>';
            box.querySelector('button').addEventListener('click', () => win.location.reload());
            doc.body.appendChild(box);
        };
        const fail = (reason) => {
            failed.push(reason);
            if (over) return;
            over = true;
            const before = last();
            let saved = false;
            if (!before || !(Math.abs(Date.now() - before.at) < PAUSE)) {
                try { store.setItem(KEY, JSON.stringify({ at: Date.now(), reason })); saved = true; } catch (error) { /* bez úložiště rovnou zpráva */ }
            }
            if (saved) win.location.reload();
            else if (doc.body && doc.readyState !== 'loading') show();
            else doc.addEventListener('DOMContentLoaded', show);
        };
        // Nestažený skript nebo styly (událost se nešíří nahoru, proto zachytávání)
        win.addEventListener('error', (event) => {
            const el = event && event.target;
            if (!el || !el.tagName) return;
            if (el.tagName === 'SCRIPT' ? !el.hasAttribute('defer') : !(el.tagName === 'LINK' && el.rel === 'stylesheet')) return;
            fail(String(el.src || el.href || '').split(/[?#]/)[0].split('/').slice(-2).join('/'));
        }, true);
        // Skripty s defer doběhnou před DOMContentLoaded a hra při tom nahradí úvodní „Načítám“
        doc.addEventListener('DOMContentLoaded', () => win.setTimeout(() => {
            if (over) return;
            if (doc.getElementById('start-nacitam')) { fail('hra se nespustila'); return; }
            // Obnovení pomohlo: do chyb z provozu jen zpráva, co se napoprvé nenačetlo
            const before = last();
            if (!before || before.told) return;
            try { store.setItem(KEY, JSON.stringify({ ...before, told: true })); } catch (error) { return; }
            const monitor = win.MudrlantMonitor && win.MudrlantMonitor.instance;
            if (monitor) monitor.report('error', null, `Start až na druhý pokus: ${before.reason}`);
        }, WAIT));
        return { failed };
    };
    return { install, KEY, PAUSE, WAIT };
});

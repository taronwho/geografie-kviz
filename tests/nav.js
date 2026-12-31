// Společné kroky e2e testů pro hlavní navigaci aplikace: spodní lišta s pěti záložkami (Dnes, Hrát, Soupeři, Postup, Já),
// okna Výzvy a Turnaje na záložce Soupeři, Nastavení ze záložky Já, hry dne na záložce Dnes a výběr dnešní otázky.
// tab = stránka Playwrightu. Kroky jsou napsané tak, aby šly volat odkudkoli z hlavních obrazovek (samy přepnou záložku).

// Hlavní obrazovka je vidět (kterákoli záložka)
const waitForHome = (tab, options = {}) => tab.waitForSelector('#app-content > [data-tab-root]', { timeout: 30000, ...options });
const currentTab = (tab) => tab.evaluate(() => { const root = document.querySelector('#app-content > [data-tab-root]'); return root ? root.dataset.tabRoot : ''; });

// Přepne na záložku (dnes | hrat | souperi | postup | ja); na už zobrazené záložce bez otevřeného okna nedělá nic
const go = async (tab, id) => {
    if ((await currentTab(tab)) !== id) await tab.click(`#app-nav [data-nav="${id}"]`);
    await tab.waitForSelector(`#app-content > [data-tab-root="${id}"]`);
};

// Okno Výzvy (Vyzvat, Náhodný soupeř, Zadat kód, liga, poslední výzvy) a okno Turnaje na záložce Soupeři
const openSub = async (tab, view, selector) => {
    if ((await currentTab(tab)) !== `souperi:${view}`) {
        await go(tab, 'souperi');
        await tab.click(`[data-action="souperi-open"][data-view="${view}"]`);
    }
    await tab.waitForSelector(selector);
};
const challenges = (tab) => openSub(tab, 'vyzvy', '#challenges-section');
const tournaments = (tab) => openSub(tab, 'turnaje', '#tournaments-section');

// Akce aplikace bez klepnutí na konkrétní prvek (stejné jako tlačítko s data-action v obsahu): pro okna, která jdou otevřít z více míst
const action = (tab, name, data = {}) => tab.evaluate(([name, data]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.action = name;
    Object.assign(button.dataset, data);
    button.className = 'hidden';
    document.getElementById('app-content').appendChild(button);
    button.click();
    button.remove();
}, [name, data]);

// Okno Nastavení tak, jak ho otevírá hráč ze záložky Já: řádek which (game = Nastavení hry, profile = Profil, owl = Mudrlant).
// Test skončí na záložce Já. Při hře (bez spodní lišty) obrázek hráče v hlavičce a pak karta which.
const settingsFromJa = async (tab, which = 'game') => {
    if (!(await tab.$('#settings-overlay'))) {
        if (await tab.$('#app-content > [data-tab-root]')) {
            await go(tab, 'ja');
            await tab.click(`#ja-rows [data-ja="${which}"]`);
        } else {
            await tab.click('#btn-settings');
            await tab.waitForSelector('#settings-overlay');
            if (which !== 'game') await tab.click(`#settings-overlay [data-me-tab="${which}"]`);
        }
    }
    await tab.waitForSelector('#settings-overlay');
};
// Okno Nastavení pro testy, které po jeho zavření pokračují na své záložce (Výzvy, Turnaje…): na hlavních obrazovkách se otevře
// akcí aplikace přímo nad zobrazenou záložkou (cestu přes záložku Já hlídá settingsFromJa v e2e.test.js a e2e-dialogs-fit.test.js),
// při hře tlačítkem v hlavičce. which = záložka okna, na kterou se má přepnout (jinak naposledy otevřená, zprvu Hra).
const settings = async (tab, which = '') => {
    if (!(await tab.$('#settings-overlay'))) {
        if (await tab.$('#app-content > [data-tab-root]')) await action(tab, 'settings');
        else await tab.click('#btn-settings');
    }
    await tab.waitForSelector('#settings-overlay');
    if (which) await tab.click(`#settings-overlay [data-me-tab="${which}"]`);
};

// Hra dne na záložce Dnes (dnes-ui.js): řádek Soutěže dne nebo dlaždice Her dne podle data-game (quiz, weekend-quiz, mystery, boss,
// midnight, chain, sorting, puzzle, daily…). Dohraná hra na stránce není a ta, co se nevešla, je schovaná: obě se otevřou z okna Všechny hry
const dnesGame = async (tab, game) => {
    await go(tab, 'dnes');
    const onPage = tab.locator(`#app-content > [data-tab-root="dnes"] [data-game="${game}"]`);
    if ((await onPage.count()) && (await onPage.first().isVisible())) return onPage.first().click();
    await tab.click('#dnes-all');
    await tab.waitForSelector('#dnes-all-sheet');
    await tab.click(`#dnes-all-sheet [data-all-tile][data-game="${game}"]`);
};
// Dlaždice hry v okně Všechny hry na záložce Dnes (i dohraná, která na stránce už není); okno zůstane otevřené (zavře ho Esc)
const dnesSheetTile = async (tab, game) => {
    if (!(await tab.$('#dnes-all-sheet'))) {
        await go(tab, 'dnes');
        await tab.click('#dnes-all');
        await tab.waitForSelector('#dnes-all-sheet');
    }
    return tab.locator(`#dnes-all-sheet [data-all-tile][data-game="${game}"]`);
};
// Dnešní otázka tématu: hra dne Dnešní otázky na záložce Dnes otevře okno s tématy (bez tématu první téma v okně)
const daily = async (tab, topic = '') => {
    if (!(await tab.$('#daily-sheet'))) await dnesGame(tab, 'daily');
    await tab.click(`#daily-sheet [data-action="daily"]${topic ? `[data-topic="${topic}"]` : ''}`);
};
// Okno Dnešní otázky (pro kontrolu stavu témat)
const dailySheet = async (tab) => {
    if (!(await tab.$('#daily-sheet'))) await dnesGame(tab, 'daily');
    await tab.waitForSelector('#daily-sheet');
};

// Dlaždice tématu na záložce Hrát otevře okno Co hrát; play = hned spustit hru tlačítkem Hrát
const topic = async (tab, id, { play = true } = {}) => {
    await go(tab, 'hrat');
    await tab.click(`[data-action="play-topic"][data-topic="${id}"]`);
    await tab.waitForSelector('#play-chooser');
    if (play) await tab.click('[data-chooser-play]');
};
const mix = async (tab, { play = true } = {}) => {
    await go(tab, 'hrat');
    await tab.click('[data-action="play-mix"]');
    await tab.waitForSelector('#play-chooser');
    if (play) await tab.click('[data-chooser-play]');
};
// Učení (dlaždice mezi Režimy na záložce Hrát). Uprostřed otázky, kdy je spodní lišta skrytá, se nejdřív šipkou zpět odejde ze hry
const learn = async (tab) => {
    // Šipkou zpět o úroveň výš, dokud není vidět spodní lišta (otázka okruhu se vrací do Učení, ostatní hry na záložku)
    for (let i = 0; i < 4 && (await tab.locator('#app-nav.hidden').count()); i++) {
        await tab.click('#btn-home');
        await tab.waitForFunction(() => !document.getElementById('app-nav').classList.contains('hidden') || Boolean(document.querySelector('#app-content > [data-tab-root]')), null, { timeout: 5000 }).catch(() => {});
    }
    await go(tab, 'hrat');
    await tab.click('[data-action="open-learn"]');
};
// Tržnice › Zboží: otevře kategorii a doposune seznam k věci id (seznam se posouvá, oddíl 138); vrací její selektor
const marketItem = async (tab, cat, id) => {
    await tab.click(`[data-action="nest-market-cat"][data-cat="${cat}"]`);
    await tab.waitForSelector(`[data-market-cat="${cat}"]`);
    const sel = `[data-market-cat="${cat}"] [data-item="${id}"]`;
    await tab.locator(sel).scrollIntoViewIfNeeded();
    return sel;
};

// Okno Odznaky (odznaky-ui.js) je otevřené: přejde na řadu, do které odznak patří, a vybere jeho stupeň
const openBadge = async (tab, id) => {
    const { sectionOf } = require('../odznaky-ui.js');
    const group = require('../quiz-core.js').BADGE_BY_ID[id].group;
    await tab.waitForSelector('#dialog-overlay [data-badges-view]');
    while (await tab.$('#dialog-overlay [data-badge-back]')) await tab.click('#dialog-overlay [data-badge-back]');
    await tab.click(`#dialog-overlay [data-badge-section="${sectionOf(group).id}"]`);
    await tab.click(`#dialog-overlay [data-badge-section-list] [data-badge-group="${group}"]`);
    if (await tab.$(`#dialog-overlay button[data-badge="${id}"]`)) await tab.click(`#dialog-overlay button[data-badge="${id}"]`);
    await tab.waitForSelector(`#dialog-overlay [data-badge-detail="${id}"]`);
};

// Z lesa, z místa nebo z hnízda přes krajinu na jiné místo (kraj) nebo k hnízdu: klepnout na značku a letět
const landTo = async (page, id) => {
    const still = () => page.waitForSelector('[data-nest-trip]', { state: 'detached', timeout: 15000 });
    if (!await page.$('[data-nest-screen="krajina"]')) { await still(); await page.click('[data-action="nest-land-open"]'); }
    await page.waitForSelector('[data-nest-screen="krajina"] [data-krajina-canvas][data-ready]', { timeout: 15000 });
    await still();
    // Hlavní dub na mapě značku nemá, vede k němu Zpět do hnízda
    if (id === 'nest') await page.click('[data-nest-screen="krajina"] [data-action="nest-home"]');
    else {
        await page.evaluate((id) => document.querySelector(`.hn-land-pin[data-kraj="${id}"], .hn-land-pin[data-home="${id}"]`).click(), id);
        await page.click('[data-krajina-card] [data-action="nest-land"]');
    }
    await page.waitForSelector('[data-nest-screen="krajina"]', { state: 'detached', timeout: 15000 });
    await still();
};

module.exports = { landTo, openBadge, waitForHome, currentTab, go, challenges, tournaments, action, settings, settingsFromJa, dnesGame, dnesSheetTile, daily, dailySheet, topic, mix, learn, marketItem };

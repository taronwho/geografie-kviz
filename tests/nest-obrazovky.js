// Pomocník testů Hnízda: ovladač nest-ui.js bez prohlížeče. Náhradní plocha a okna jen zaznamenají HTML a hlášky, takže test může
// projít všechny obrazovky a okna, kde se vejce ukáže, a hledat v nich, co by prozradilo, kdo se vylíhne (nest-tajne-hnizdo.test.js).
const Nest = require('../nest.js');
// Průvodce a novinka berou časovače z kořene modulu (v prohlížeči self), v Node.js jím je jen prázdný objekt
globalThis.self = globalThis;
const NestUi = require('../nest-ui.js');
delete globalThis.self;

const element = () => {
    const el = {
        dataset: {}, style: { setProperty() {} }, children: [], childNodes: [], clientWidth: 0, clientHeight: 0, scrollTop: 0, textContent: '',
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, addEventListener() {}, removeEventListener() {}, scrollTo() {},
        setAttribute() {}, getAttribute: () => null, contains: () => false, closest: () => null, remove() {}, append() {}, appendChild() {}, focus() {},
        querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({ left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 })
    };
    el.firstElementChild = null;
    return el;
};

// Klepnutí na prvek s atributem (data-pick → { pick: 'id' }): okna Hnízda hledají cíl přes event.target.closest
const clickOn = (selector, dataset = {}) => ({ target: { closest: (wanted) => (wanted.split(',').some(one => one.trim() === selector) ? { dataset, disabled: false, getAttribute: () => null } : null) } });

// Ovladač nad uložením state: out.html (obrazovky), out.dialogs ({ title, html, click }), out.toasts, state() = uložení po krocích
const nestScreens = (state, day, { trade = null, now = Date.now(), dev = false } = {}) => {
    const out = { html: [], dialogs: [], toasts: [] };
    const store = { [Nest.KEY]: JSON.stringify(state) };
    const content = element();
    content.firstElementChild = element();
    Object.defineProperty(content, 'innerHTML', { set(value) { out.html.push(String(value)); }, get: () => out.html.at(-1) || '' });
    const ctl = NestUi.createController({
        appContent: content, readJson: (key) => (store[key] ? JSON.parse(store[key]) : null), writeJson: (key, value) => { store[key] = JSON.stringify(value); },
        getDayKey: () => day, now: () => now, played: () => ({ answers: 300, days: 30 }), seed: () => 'test', reducedMotion: () => true, changed() {}, touch() {}, tipSeen() {}, sound: () => {},
        setScreen() {}, renderHome() {}, renderIcons() {}, updateControlsUI() {}, closePlaceInfo() {}, topicName: () => 'Téma', dev: () => dev, devBegin() {}, devTrial: () => dev,
        showToast: (text) => { out.toasts.push(String(text)); }, closeDialog() {}, duel: null, trade, question: null, profile: () => ({ topics: {}, games: {} }),
        showDialog: (title, body, options = {}) => {
            const overlay = element();
            overlay.firstElementChild = element();
            out.dialogs.push({ title: String(title), html: `${title}\n${body}\n${options.aside || ''}`, click: (selector, dataset) => options.onClick && options.onClick(clickOn(selector, dataset)) });
            return overlay;
        }
    });
    // put = změna uložení zvenčí (jiné zařízení, druhá karta)
    return { ctl, out, state: () => Nest.parse(JSON.parse(store[Nest.KEY])), put: (value) => { store[Nest.KEY] = JSON.stringify(value); } };
};

module.exports = { nestScreens };

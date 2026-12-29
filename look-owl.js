// Doplňky sovy: průhledné vrstvy icons/doplnky/<doplněk>[-<barva>].webp (scripts/oblekani/export.py) se kladou přes logo sovy.
// Ke každé patří světlý lem <doplněk>-lem.webp, který leží pod sovou: sova i doplněk tak mají jednu souvislou obrubu jako samolepka.
// Vrstva má rám loga rozšířený o okraje (koruna, sluchátka a lupa přesahují obrys), proto je větší než logo a posunutá do záporu.
// Hráč si v Nastavení → Mudrlant (look-satnik.js) vybere doplněk v každém místě (hlava, obličej, krk, ruka) a jeho barvu.
// Hotové barvy vrstev i ikonek dělá scripts/oblekani/export.py a scripts/oblekani-barvy.py, vlastní odstín doplnky-barva.js. Používá MudrlantLook (look.js).
(function (root, factory) {
    const isNode = typeof module === 'object' && module.exports;
    const api = factory(root.MudrlantLook || (isNode ? require('./look.js') : null), root.MudrlantCore || (isNode ? require('./quiz-core.js') : null), root.MudrlantFlags || (isNode ? require('./look-flags.js') : null), root.MudrlantAccColor || (isNode ? require('./doplnky-barva.js') : null));
    if (isNode) module.exports = api;
    else root.MudrlantOwl = api;
})(typeof self !== 'undefined' ? self : this, (Look, Core, Flags, AccColor) => {
    'use strict';
    // Okraje vrstvy v podílu rozměrů loga (musí odpovídat rámu ve scripts/oblekani/export.py)
    const PAD = { l: 0.34, r: 0.22, t: 0.26, b: 0.12 };
    const LAYER_CLASS = 'pointer-events-none absolute left-[-34%] top-[-26%] w-[156%] max-w-none select-none';
    // Lem doplňku: pod sovou i pod všemi doplňky (obal sovy má isolate, takže záporná vrstva zůstane uvnitř něj)
    const RIM_CLASS = `${LAYER_CLASS} -z-10`;
    const WRAP_CLASS = 'relative isolate inline-flex shrink-0';
    // Vlajka státu na plátně vlaječky (doplněk s flags: true): kontejner stejné velikosti jako vrstva, který maskou (třída owl-flag v src/input.css,
    // icons/doplnky/vlajka-maska.webp) ořízne obrázek vlajky na tvar plátna; vlajka je roztažená přes ohraničení plátna a přes ni se násobí stínování
    // (vlnění látky). Rozměry rámu a ohraničení vypisuje scripts/oblekani/export.py (třídy musí být vypsané celé, ať je Tailwind najde).
    // Kontejner je <span> (ne <div>): sova bývá uvnitř <p> nebo <button> a <div> by parser z odstavce vyhodil, takže by se vrstvy rozpadly mimo obal sovy.
    // Kontejner je průhledný, dokud se vlajka nenačte (offline zůstane modré plátno).
    const FLAG_BOX_CLASS = 'block pointer-events-none absolute left-[-34%] top-[-26%] w-[156%] aspect-[402/443] max-w-none select-none owl-flag opacity-0';
    const FLAG_IMG_CLASS = 'absolute max-w-none select-none object-cover owl-flag-img left-[11.1%] top-[29.2%] w-[20.1%] h-[22.23%]';
    const FLAG_SHADE_CLASS = 'absolute inset-0 h-full w-full max-w-none select-none mix-blend-multiply';
    const FLAG_THUMB_WIDTH = 120;
    // Pořadí kreslení: krk dole, pak obličej, hlava a ruka nahoře
    const ORDER = ['neck', 'face', 'head', 'hand'];
    const escapeHtml = (text) => Core && Core.escapeHtml ? Core.escapeHtml(text) : String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

    // Adresa obrázku vrstvy; neznámé id a barva se nevykreslí (cizí hodnota nic nerozbije). Doplněk s pevnými barvami (noColors) má jen původní.
    const layerSrc = (id, color) => {
        const item = Look ? Look.find('accessories', id) : null;
        if (!item) return null;
        const known = !item.noColors && Look.ACC_COLORS.some(entry => entry.id === color && entry.id !== 'vlastni') ? color : 'original';
        return `icons/doplnky/${item.id}${known === 'original' ? '' : `-${known}`}.webp`;
    };
    // Vlastní odstín z palety (h<stupně>), nebo null; doplněk s pevnými barvami ho nemá
    const hueOf = (id, color) => {
        const item = Look ? Look.find('accessories', id) : null;
        return item && !item.noColors ? Look.customHue(color) : null;
    };
    // Atributy obrázku doplňku v jeho barvě: vrstva na sově (kind '') i ikonka (kind '-ikona') jdou stejnou cestou, takže mají vždy
    // stejnou barvu. Vlastní odstín dopočítá doplnky-barva.js z hotových barev.
    const imageAttrs = (id, color, kind = '') => {
        const hue = hueOf(id, color);
        if (hue !== null && AccColor) return AccColor.imgAttrs(`icons/doplnky/${id}${kind}.webp`, hue);
        const src = layerSrc(id, color);
        return src ? `src="${kind ? src.replace(`/${id}`, `/${id}${kind}`) : src}"` : '';
    };
    const iconHtml = (id, color, cls) => `<img ${imageAttrs(id, color, '-ikona')} alt="" class="${cls}">`;
    // Adresa miniatury vlajky státu (stejným způsobem jako fotky v kvízu); neznámá vlajka = null
    const flagSrc = (flag) => {
        const found = Flags && Look && Look.flagOk(flag) ? Flags.find(flag) : null;
        return found && Core && Core.commonsPhotoUrl ? Core.commonsPhotoUrl(found.file, found.hash, FLAG_THUMB_WIDTH) : null;
    };
    // „i“ vedle výběru vlajky (zdroj obrázku z Commons, photo-source.js): stát je ve výběru napsaný, okno proto ukáže vše hned (open).
    // Na sově samé je vlajka jen malá ozdoba, „i“ je tady, kde se vybírá (a na stránce Zdroje a licence)
    const flagSourceHtml = (flag) => {
        const Source = typeof self !== 'undefined' ? self.MudrlantPhotoSource : null;
        const url = flag ? flagSrc(flag) : null;
        return Source && url ? Source.buttonHtml({ url, hidden: false, place: 'inline', tone: 'light', open: true }) : '';
    };
    // Šedý a bílý Mudrlant (stupeň 4 a 5): doplněk s vlastní rukou (hidesHand, drawsHand) má navrch peří ruky v barvě sovy
    // (icons/doplnky/<doplněk>-ruka-vek<n>.webp, scripts/oblekani/ruce.py). Mladší podoby mají ruku hnědou jako ve vrstvě doplňku.
    const handSrc = (item, age) => (age >= 4 && (item.hidesHand || item.drawsHand) ? `icons/doplnky/${item.id}-ruka-vek${age}.webp` : null);
    // age: stupeň stárnutí kreslené sovy (bez něj moje sova)
    // attrs: u živé sovy 'data-owl-layer' (přepisuje se podle voleb), u cizí sovy 'data-keep' (nechá se, jak je)
    const layersHtml = (acc, attrs = 'data-owl-layer', age = myAge()) => ORDER.map(slot => {
        const entry = acc && acc[slot];
        const item = entry && Look ? Look.find('accessories', entry.id) : null;
        const flag = item && item.flags && entry.flag ? flagSrc(entry.flag) : null;
        // S vlajkou státu je plátno vždy původní (modré, vidět je jen jeho obrys) a barva se neuplatní
        const src = entry ? layerSrc(entry.id, flag ? 'original' : entry.color) : null;
        if (!src) return '';
        // Pevná část doplňku (třeba tyčka vlajky) se nepřebarvuje: samostatná vrstva nad barevnou
        return `<img ${attrs} src="icons/doplnky/${item.id}-lem.webp" alt="" class="${RIM_CLASS}"><img ${attrs} ${flag ? `src="${src}"` : imageAttrs(entry.id, entry.color)} alt="" class="${LAYER_CLASS}">`
            + (flag ? `<span ${attrs} class="${FLAG_BOX_CLASS}"><img ${attrs} data-owl-flag-img src="${escapeHtml(flag)}" alt="" class="${FLAG_IMG_CLASS}"><img ${attrs} src="icons/doplnky/${item.id}-stin.webp" alt="" class="${FLAG_SHADE_CLASS}"></span>` : '')
            + (item.fixed ? `<img ${attrs} src="icons/doplnky/${item.id}-zaklad.webp" alt="" class="${LAYER_CLASS}">` : '')
            + (handSrc(item, age) ? `<img ${attrs} src="${handSrc(item, age)}" alt="" class="${LAYER_CLASS}">` : '');
    }).join('');
    // Vlajka se ukáže, až se načte (a při chybě nebo bez sítě zůstane modré plátno); CSP zakazuje obslužné funkce v atributech, proto zachycení na dokumentu
    if (typeof document !== 'undefined') {
        document.addEventListener('load', (event) => {
            const image = event.target;
            if (image && image.tagName === 'IMG' && image.hasAttribute('data-owl-flag-img') && image.parentElement) image.parentElement.classList.remove('opacity-0');
        }, true);
    }

    // --- Sova jako obrázek profilu: zápis voleb do textu (sloupec profiles.owl), např. 'robe=zelena;head=koruna.modra;face=bryle.original' ---
    // Platnost se kontroluje proti katalogu (ne proti odemčení – hráč má sovu, kterou si ostatní prohlížejí); neznámé části se zahodí.
    // Sova titulu (póza, Look.POSES) je část 'pose=titul-5' hned za oblekem: 'robe=zelena;pose=titul-5;face=bryle.original'. Starší aplikace
    // klíč pose nezná a přeskočí ho (ukáže sovu s doplňky v barvě obleku), proto se doplňky zapisují i s pózou.
    const OWL_MAX = 200;
    const encodeOwl = (prefs) => {
        const parsed = parseOwl(prefs);
        const parts = [`robe=${parsed ? parsed.robe : 'vinova'}`];
        // Vlastní barva obleku (robe 'vlastni', robe-color.js): 'robec=odstín.světlost' hned za oblekem; starší aplikace ji přeskočí
        // a vlastní talár neznají, takže ukážou vínovou sovu
        if (parsed && parsed.robe === Look.ROBE_CUSTOM) parts.push(`robec=${parsed.robeColor || Look.ROBE_COLOR_DEFAULT}`);
        if (parsed && parsed.pose) parts.push(`pose=${parsed.pose}`);
        // Stupeň stárnutí (Mudrlant stárne, 'age=2' … 'age=5'); starší aplikace klíč nezná a ukáže dnešní sovu
        if (parsed && parsed.age > 1) parts.push(`age=${parsed.age}`);
        // „Bez monoklu“ v obličeji je jen 'face=bez-monoklu' (bez barvy); starší aplikace ho nezná a ukáže sovu s monoklem
        if (parsed) for (const slot of ORDER) if (parsed.acc[slot]) parts.push(parsed.acc[slot].id === Look.NO_MONOCLE ? `${slot}=${Look.NO_MONOCLE}` : `${slot}=${parsed.acc[slot].id}.${parsed.acc[slot].color}${parsed.acc[slot].flag ? `.${parsed.acc[slot].flag}` : ''}`);
        return parts.join(';').slice(0, OWL_MAX);
    };
    // Sova titulu, kterou hráč na dané úrovni smí mít: zvolená, když ji dosáhl; jinak nejvyšší dosažená (po ztrátě úrovně);
    // bez platné pózy nebo úrovně null (běžná sova s doplňky)
    const allowedPose = (pose, level) => {
        const item = Look && Look.findPose ? Look.findPose(pose) : null;
        if (!item || !(level >= 1)) return null;
        if (level >= item.level) return item.id;
        const reached = Look.POSES.filter(entry => level >= entry.level).pop();
        return reached ? reached.id : null;
    };
    // Vstup: text, nebo objekt { robe, acc, pose } (třeba Look.prefs()); výstup { robe, acc } (se sovou titulu i pose) nebo null, když nejde o platnou sovu
    // Vlajka státu na vlaječce je třetí část zápisu: 'hand=vlajka.original.q101472'; starší zápis bez ní platí dál
    // Barva doplňku v zápisu: z katalogu, nebo vlastní odstín h<stupně> (platnost se kontroluje bez ohledu na odemčení)
    const validColor = (color) => Look.ACC_COLORS.some(entry => entry.id === color && entry.id !== 'vlastni') || Look.customHue(color) !== null;
    function parseOwl(input) {
        if (!Look) return null;
        let robe = 'vinova';
        const acc = {};
        let pose = null;
        let robeColor = null;
        let age = 1;
        let known = false;
        const takeRobe = (id) => { if (Look.find('robes', id)) { robe = id; known = true; } };
        // Sova titulu: jen titul-1 … titul-11 (Look.POSES), první platná; jiná hodnota se zahodí
        const takePose = (id) => { if (!pose && Look.findPose && Look.findPose(id)) { pose = id; known = true; } };
        const takeAcc = (slot, id, color, flag) => {
            if (slot === 'face' && id === Look.NO_MONOCLE && !acc.face) { acc.face = { id }; known = true; return; }
            const item = Look.find('accessories', id);
            if (!item || item.slot !== slot || acc[slot]) return;
            acc[slot] = { id, color: !item.noColors && validColor(color) ? color : 'original' };
            if (item.flags && Look.flagOk(flag)) acc[slot].flag = flag;
            known = true;
        };
        if (typeof input === 'string') {
            if (!input || input.length > OWL_MAX) return null;
            for (const part of input.split(';')) {
                const eq = part.indexOf('=');
                if (eq < 1) continue;
                const key = part.slice(0, eq);
                const value = part.slice(eq + 1);
                if (key === 'robe') takeRobe(value);
                else if (key === 'robec') robeColor = robeColor || Look.cleanRobeColor(value);
                else if (key === 'pose') takePose(value);
                else if (key === 'age') age = Look.cleanAge ? Look.cleanAge(value) : 1;
                else if (Look.SLOTS.some(slot => slot.id === key)) { const [id, color, flag] = value.split('.'); takeAcc(key, id, color === undefined ? 'original' : color, flag); }
            }
        } else if (input && typeof input === 'object') {
            takeRobe(input.robe);
            robeColor = Look.cleanRobeColor(input.robeColor);
            takePose(input.pose);
            if (Look.cleanAge && input.age !== undefined) age = Look.cleanAge(input.age);
            const source = input.acc && typeof input.acc === 'object' ? input.acc : {};
            for (const slot of Look.SLOTS) { const entry = source[slot.id]; if (entry && typeof entry === 'object') takeAcc(slot.id, entry.id, entry.color, entry.flag); }
            known = true;
        } else return null;
        if (!known) return null;
        const result = pose ? { robe, acc, pose } : { robe, acc };
        if (robe === Look.ROBE_CUSTOM) result.robeColor = robeColor || Look.ROBE_COLOR_DEFAULT;
        if (age > 1) result.age = age;
        return result;
    }
    // Sova titulu v kolečku obrázku hráče: ilustrace icons/topics/sova-titul-<n>[-<barva>].webp (barva obleku jako u loga, bez doplňků)
    // se do kolečka vejde celá i s čepicí a předmětem (knihy, lupa, brk…): zmenšená do vepsaného čtverce, mírně níž (čepice nahoře
    // je širší než spodek). Třídy jsou vypsané celé, ať je Tailwind najde. Obal je <span> (sova bývá uvnitř <button> nebo <p>).
    const FIT_IN_CIRCLE = 'w-[84%] left-[8%] top-[9%]';
    const POSE_CROP = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`titul-${i + 1}`, FIT_IN_CIRCLE]));
    // Vlastní barva obleku nemá předpřipravený obrázek: vínová sova s data-robe-color, přebarví ji look-robes.js (robe-color.js)
    const robeFile = (robe) => (Look && Look.find('robes', robe) && robe !== Look.ROBE_CUSTOM ? robe : 'vinova');
    const robeColorAttr = (robe, color) => (Look && robe === Look.ROBE_CUSTOM ? ` data-robe-color="${escapeHtml(Look.cleanRobeColor(color) || Look.ROBE_COLOR_DEFAULT)}"` : '');
    const poseSrc = (pose, robe = 'vinova') => {
        const item = Look && Look.findPose ? Look.findPose(pose) : null;
        if (!item) return null;
        const known = robeFile(robe);
        return `icons/topics/sova-${item.id}${known === 'vinova' ? '' : `-${known}`}.webp`;
    };
    const poseHtml = (pose, robe, robeColor = null) => {
        const src = poseSrc(pose, robe);
        return src ? `<span class="relative block h-full w-full overflow-hidden rounded-full"><img data-keep data-owl-pose="${pose}"${robeColorAttr(robe, robeColor)} src="${src}" alt="" class="absolute max-w-none select-none ${POSE_CROP[pose]}"></span>` : '';
    };
    // Sova z dané konfigurace (ne z mých voleb): data-keep ji ochrání před přebarvením pozorovatelem z look-robes.js.
    // S pózou se kreslí sova titulu (vyplní celé kolečko, imgClass a wrapClass se neuplatní), jinak logo s doplňky.
    const owlAvatarHtml = (parsedOrText, imgClass = 'h-full w-auto', wrapClass = 'h-[88%]') => {
        const parsed = parseOwl(parsedOrText);
        if (!parsed) return '';
        if (parsed.pose) return poseHtml(parsed.pose, parsed.robe, parsed.robeColor);
        const file = robeFile(parsed.robe);
        const src = `${logoBase(parsed.acc, parsed.age || 1)}${file === 'vinova' ? '' : `-${file}`}.webp`;
        return `<span class="${WRAP_CLASS} ${wrapClass}${maskClass(parsed.acc)}"><img data-keep${robeColorAttr(parsed.robe, parsed.robeColor)} src="${src}" alt="" class="${imgClass}">${layersHtml(parsed.acc, 'data-keep', parsed.age || 1)}</span>`;
    };

    // Celý look tématu na sově z textu profilu (nebo z { robe, acc }): { topic, title, topicTitle } nebo null. Sova titulu (póza) doplňky
    // neukazuje, takže look nemá. Odvozuje se jen z uložených doplňků (bez sloupce v databázi).
    const lookOf = (owl) => {
        const parsed = typeof owl === 'string' || (owl && typeof owl === 'object') ? parseOwl(owl) : null;
        return parsed && !parsed.pose && Look && Look.activeTopicLook ? Look.activeTopicLook(parsed.acc) : null;
    };
    // Zlatý štítek „Celý look: Cestovatel“ (Profil hráče, Nastavení → Mudrlant); bez looku prázdný
    const lookTagHtml = (look, extra = '') => look && look.title ? `<span data-owl-look="${escapeHtml(look.topic)}" class="inline-flex max-w-full items-center gap-1 rounded-full bg-gold-100 px-2 py-0.5 text-[11px] font-black leading-tight text-gold-900 ring-1 ring-gold-300 dark:bg-gold-900/40 dark:text-gold-100 dark:ring-gold-700 ${extra}"><i data-lucide="sparkles" class="h-3 w-3 shrink-0 text-gold-600 dark:text-gold-300"></i><span class="wrap-anywhere">Celý look: ${escapeHtml(look.title)}</span></span>` : '';

    const currentAcc = () => (Look ? Look.prefs().acc : null) || {};
    // Logo sovy s vybranými doplňky; wrapClass patří obalu (okraje), imgClass samotné sově
    // Doplněk na hlavě, který nahrazuje čepici (helma, přilba, baret, klobouky): výchozí čepice se z loga maskou skryje (třída owl-nohat,
    // src/input.css); doplněk v ruce s jinou rukou (hrnek, hůlka, meč, pochodeň) stejně skryje zvednutou ruku (owl-nohand)
    const slotItem = (acc, slot) => { const id = acc && acc[slot] && acc[slot].id; return id && Look ? Look.find('accessories', id) : null; };
    const hidesHat = (acc) => Boolean((slotItem(acc, 'head') || {}).hidesHat);
    const hidesHand = (acc) => Boolean((slotItem(acc, 'hand') || {}).hidesHand);
    const maskClass = (acc) => `${hidesHat(acc) ? ' owl-nohat' : ''}${hidesHand(acc) ? ' owl-nohand' : ''}`;
    // Logo s monoklem, nebo bez něj („Bez monoklu“ nebo doplněk v obličeji, který ho nahradí; Look.monocleShown); bez přípony .webp,
    // barvu obleku k ní přidá look-robes.js (u mé sovy) nebo owlAvatarHtml (u cizí)
    // Stárnoucí sova (age 2–5): icons/logo-vek<n>[-bez-monoklu]; bez age moje sova podle dní ve hře (Look.ageStage)
    const myAge = () => (Look && Look.ageStage ? Look.ageStage() : 1);
    const logoBase = (acc, age = myAge()) => `icons/logo${age > 1 ? `-vek${age}` : ''}${Look && Look.monocleShown && !Look.monocleShown(acc) ? '-bez-monoklu' : ''}`;
    const logoHtml = (wrapClass, imgClass, acc = currentAcc()) =>
        `<span data-owl class="${WRAP_CLASS} ${wrapClass}${maskClass(acc)}"><img src="${logoBase(acc)}.webp" alt="" class="${imgClass}">${layersHtml(acc)}</span>`;

    // Výraz očí přes logo (hlavička reaguje na XP, hlavicka-pohyb.js): průhledná vrstva icons/vyrazy/<výraz>-vek<n>[-monokl][-<barva>].webp
    // (scripts/owl-expressions.py) ve stejném rámu jako logo, pro stupeň stárnutí, s monoklem nebo bez něj (jako logo)
    // a v barvě obleku (obrys kolem očí je přebarvený jako talár). Vlastní barva obleku (robe-color.js) předpřipravenou vrstvu nemá:
    // vínová (tenký obrys v hlavičce nepoznat). S doplňkem v obličeji, který zakrývá oči (brýle, maska, páska), null: výraz se vynechá.
    const EXPRESSIONS = ['mrknuti', 'prekvapeni', 'srdicka', 'spanek', 'spiralky', 'urazeny'];
    const myRobe = () => (Look && Look.prefs ? Look.prefs().robe : 'vinova');
    const expressionSrc = (expr, acc = currentAcc(), robe = myRobe(), age = myAge()) => {
        if (!Look || !EXPRESSIONS.includes(expr)) return null;
        const face = slotItem(acc, 'face');
        if (face && face.slot === 'face' && !face.eyesFree) return null;
        const stage = Look.cleanAge ? Look.cleanAge(age) : 1;
        const color = robeFile(robe);
        return `icons/vyrazy/${expr}-vek${stage}${Look.monocleShown(acc) ? '-monokl' : ''}${color === 'vinova' ? '' : `-${color}`}.webp`;
    };

    // Po změně voleb se vrstvy všech sov na stránce přepíší na místě a logo se vymění za sovu s monoklem nebo bez něj
    // (barva obleku v adrese zůstane, takže look-robes.js nemusí nic přepínat)
    const refresh = (acc) => {
        if (typeof document === 'undefined') return;
        document.querySelectorAll('[data-owl]').forEach(wrapper => {
            wrapper.querySelectorAll('[data-owl-layer]').forEach(layer => layer.remove());
            wrapper.insertAdjacentHTML('beforeend', layersHtml(acc));
            wrapper.classList.toggle('owl-nohat', hidesHat(acc));
            wrapper.classList.toggle('owl-nohand', hidesHand(acc));
            const logo = wrapper.querySelector('img');
            // Přebarvená sova (vlastní barva obleku) má adresu blob: a původní obrázek v data-owl-base
            const src = logo ? logo.getAttribute('data-owl-base') || logo.getAttribute('src') || '' : '';
            const next = src.replace(/^icons\/logo(?:-vek\d)?(?:-bez-monoklu)?(?=[-.])/, logoBase(acc));
            if (logo && next !== src) { logo.removeAttribute('data-owl-base'); logo.removeAttribute('data-owl-tint'); logo.setAttribute('src', next); }
        });
    };

    const slotOf = (id) => (Look.find('accessories', id) || {}).slot;
    // Odstín, od kterého začne vlastní barva: dosavadní hotová barva, jinak přirozený odstín doplňku
    const startHue = (entry) => {
        const hue = AccColor && AccColor.HUES[entry.color] !== undefined ? AccColor.HUES[entry.color] : (Look.find('accessories', entry.id) || {}).hue || 0;
        return Math.round(hue / 5) * 5 % 360;
    };

    // Ikony okna Mudrlanta (doplňky v pořadí míst hlava, obličej, krk, ruka a barvy obleku) pro stahování předem (nest-predem.js).
    // Měsíční doplňky (exclusive) jen ty, které hráč má, takže se nestahují.
    const iconFiles = () => (Look ? [
        'icons/doplnky/monokl-ikona.webp',
        ...Look.SLOTS.flatMap(slot => Look.CATALOG.accessories.filter(item => item.slot === slot.id && !item.exclusive)).map(item => `icons/doplnky/${item.id}-ikona.webp`),
        ...Look.ROBES.slice(1).filter(item => !item.custom).map(item => `icons/topics/sova-vitej-${item.id}.webp`)
    ] : []);

    return { iconFiles, iconHtml, imageAttrs, flagSourceHtml, startHue, lookOf, lookTagHtml, logoHtml, expressionSrc, EXPRESSIONS, layersHtml, layerSrc, flagSrc, refresh, PAD, slotOf, encodeOwl, parseOwl, owlAvatarHtml, allowedPose, poseSrc, poseHtml, POSE_CROP, OWL_MAX };
});

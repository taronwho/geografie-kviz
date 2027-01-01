// Hnízdo: ukázky stylů karet do výběrů (docs/sovicka/144-ukazky-karet.md). Výběr stylu ukazoval skutečné karty a každou si telefon musel
// celou nakreslit, u 215 stylů to trvalo minuty. Ukázka je hotový malý obrázek stylu bez tvora (icons/karty/ukazky/<styl>.webp) a na něj
// se položí obrázek vybraného tvora. Obrázky i místa vyrábí scripts/karty-ukazky.js, ručně se nemění.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantNestKartyUkazky = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Kam se na kartě kreslí tvor: [vlevo, nahoře, šířka, výška] v procentech karty
    const MISTA = {
        list: [-0.3, 22.9, 66.1, 47.2], cokolada: [18.1, 12.1, 63.9, 45.6], souhvezdi: [16.7, 10.6, 66.7, 47.6], kronika: [20.4, 31.1, 59.3, 42.3],
        folie: [11.8, 7, 73.1, 52.2], znamka: [27.8, 14.9, 47.2, 33.7], sesit: [13.9, 23.1, 48.1, 34.4], noviny: [7.5, 42.5, 48, 30],
        kolaz: [17.6, 14, 56.5, 40.3], pas: [4.5, 9, 31.5, 22.5], mapa: [48.1, 19.8, 46.3, 33.1], linoryt: [23.1, 14.3, 53.7, 38.4],
        vysivka: [29.2, 29.5, 41.7, 29.8], akvarel: [30.6, 16.5, 48.1, 34.4], akvarium: [18.1, 9.9, 61.1, 43.7], mraz: [23.1, 12.6, 53.7, 38.4],
        vitraz: [26.9, 25, 46.3, 33.1], mozaika: [23.6, 12.6, 52.8, 37.7], hologram: [24.4, 11.1, 50, 35.7], razba: [23, 14.8, 54.6, 39],
        les: [19.4, 14.4, 61.1, 43.7], louka: [19.4, 14.4, 61.1, 43.7], nebe: [19.4, 14.4, 61.1, 43.7], drevo: [19.4, 14.4, 61.1, 43.7],
        papir: [19.4, 14.4, 61.1, 43.7], polarni: [23.1, 24.6, 53.7, 38.4], jantar: [17.6, 12.6, 63, 45], geoda: [24.1, 10.6, 51.9, 37],
        klenot: [26.9, 20.5, 46.3, 33.1], koruna: [25, 17.7, 50, 35.7], mlhovina: [26.9, 21.2, 46.3, 33.1], zrcadla: [26.9, 21.8, 46.3, 33.1],
        bourka: [28.2, 31.1, 43.5, 31.1], vodopad: [28.2, 30.1, 43.5, 31.1], strom: [26.9, 21.8, 46.3, 33.1], hory: [19.4, 14.4, 61.1, 43.7],
        more: [19.4, 14.4, 61.1, 43.7], snih: [19.4, 14.4, 61.1, 43.7], pole: [19.4, 14.4, 61.1, 43.7], noc: [19.4, 14.4, 61.1, 43.7],
        modrotisk: [25, 21.8, 50, 35.7], ubrus: [25, 21.8, 50, 35.7], origami: [25, 21.8, 50, 35.7], tabule: [26.9, 21.8, 46.3, 33.1],
        lidovy: [25, 21.8, 50, 35.7], kaleidoskop: [26.9, 21.8, 46.3, 33.1], neon: [26.9, 21.8, 46.3, 33.1], porcelan: [25, 21.8, 50, 35.7],
        pavi: [26.9, 21.8, 46.3, 33.1], lucerny: [26.9, 21.8, 46.3, 33.1], opal: [26.9, 21.8, 46.3, 33.1], smaragd: [26.9, 21.8, 46.3, 33.1],
        ohnostroj: [26.9, 21.8, 46.3, 33.1], zlatylist: [26.9, 21.8, 46.3, 33.1], hranol: [26.9, 21.8, 46.3, 33.1], lava: [26.9, 21.8, 46.3, 33.1],
        hlubina: [26.9, 21.8, 46.3, 33.1], ledovec: [26.9, 21.8, 46.3, 33.1], koraly: [26.9, 21.8, 46.3, 33.1], fatamorgana: [26.9, 21.8, 46.3, 33.1],
        cernadira: [26.4, 27.1, 47.2, 33.7], zatmeni: [26.4, 24.2, 47.2, 33.7], supernova: [26.4, 26.8, 47.2, 33.7], prstence: [26.4, 26.5, 47.2, 33.7],
        kometa: [26.4, 27.8, 47.2, 33.7], chrom: [25.9, 16.5, 48.1, 34.4], zlato: [25.9, 16.5, 48.1, 34.4], stribro: [25.9, 16.5, 48.1, 34.4],
        platina: [25.9, 16.5, 48.1, 34.4], obsidian: [25.9, 16.5, 48.1, 34.4], perlet: [25.9, 16.5, 48.1, 34.4], ruzovezlato: [25.9, 16.5, 48.1, 34.4],
        karbon: [25.9, 16.5, 48.1, 34.4], mramor: [25.9, 16.5, 48.1, 34.4], titan: [25.9, 16.5, 48.1, 34.4], intarzie: [25, 21.8, 50, 35.7],
        terakota: [25, 21.8, 50, 35.7], sgrafito: [25, 21.8, 50, 35.7], med: [25, 21.8, 50, 35.7], svetr: [25, 21.8, 50, 35.7],
        krajka: [25, 21.8, 50, 35.7], filigran: [25, 21.8, 50, 35.7], lak: [26.9, 21.8, 46.3, 33.1], tapiserie: [26.9, 21.8, 46.3, 33.1],
        hedvabi: [26.9, 21.8, 46.3, 33.1], malachit: [25, 21.8, 50, 35.7], poklad: [27.8, 27.2, 44.4, 31.7], ostrovy: [27.8, 25.9, 44.4, 31.7],
        atlantida: [28.2, 31.2, 43.5, 31.1], hodinar: [27.8, 26.2, 44.4, 31.7], houby: [28, 24.5, 44, 31.4], knihovna: [27.8, 23.5, 44.4, 31.7],
        tresne: [28.2, 30.7, 43.5, 31.1], alchymie: [27.9, 28.3, 44.3, 31.6], chram: [27.9, 30.6, 44.3, 31.6], cukrarna: [28.2, 25, 43.5, 31.1],
        portal: [28.5, 31.2, 43.1, 30.8], karneval: [27.9, 27.9, 44.3, 31.6], gejzir: [25, 22.1, 50, 35.7], kanon: [25, 20.6, 50, 35.7],
        zrcadleni: [25, 17.6, 50, 35.7], levandule: [25, 16.1, 50, 35.7], javor: [25, 26.1, 50, 35.7], fjord: [25, 26.2, 50, 35.7],
        priliv: [25, 22.1, 50, 35.7], svetlusky: [25, 23.6, 50, 35.7], kristaly: [25, 26.1, 50, 35.7], palac: [25, 26.2, 50, 35.7],
        orchideje: [25, 24.6, 50, 35.7], lastura: [25, 21.6, 50, 35.7], oaza: [25, 19.6, 50, 35.7], zlatyles: [25, 26.2, 50, 35.7],
        snezitko: [25, 26.2, 50, 35.7], bubliny: [25, 21.1, 50, 35.7], balony: [25, 26.1, 50, 35.7], duhovymost: [25, 26.2, 50, 35.7],
        ohnivekvety: [25, 25.6, 50, 35.7], vlna: [25, 24.6, 50, 35.7], avalon: [25, 22.1, 50, 35.7], pirati: [25, 21.6, 50, 35.7],
        hrad: [25, 26.2, 50, 35.7], pyramida: [25, 22.6, 50, 35.7], vikingove: [25, 25.1, 50, 35.7], zapad: [25, 19.1, 50, 35.7],
        olymp: [25, 25.6, 50, 35.7], tisicnoci: [25, 26.2, 50, 35.7], kamennykruh: [25, 16.1, 50, 35.7], ponorka: [25, 26.2, 50, 35.7],
        expres: [25, 26.2, 50, 35.7], pravek: [25, 26.2, 50, 35.7], carodej: [27.3, 29.5, 45.4, 32.4], stanice: [27.3, 24.7, 45.4, 32.4],
        vzducholod: [27.3, 29.5, 45.4, 32.4], stinohra: [27.3, 26.2, 45.4, 32.4], sklarna: [27.3, 24.7, 45.4, 32.4], observator: [27.3, 29.5, 45.4, 32.4],
        benatky: [27.3, 29.5, 45.4, 32.4], korunystromu: [27.3, 29.5, 45.4, 32.4], labyrint: [27.3, 19.2, 45.4, 32.4], vily: [27.3, 21.2, 45.4, 32.4],
        dul: [27.3, 23.7, 45.4, 32.4], zenzahrada: [27.3, 29.5, 45.4, 32.4], divadlo: [27.3, 29.5, 45.4, 32.4], tus: [27.3, 29.5, 45.4, 32.4],
        herbar: [27.3, 29.5, 45.4, 32.4], lekniny: [27.3, 29.5, 45.4, 32.4], kintsugi: [27.3, 29.5, 45.4, 32.4], secese: [27.3, 29.5, 45.4, 32.4],
        freska: [27.3, 29.5, 45.4, 32.4], astrolab: [27.3, 29.2, 45.4, 32.4], terarium: [27.3, 29.5, 45.4, 32.4], hracistrojek: [27.3, 29.2, 45.4, 32.4],
        keramika: [27.3, 29.5, 45.4, 32.4], kuze: [27.3, 29.5, 45.4, 32.4], prouti: [27.3, 29.5, 45.4, 32.4], macrame: [27.3, 29.5, 45.4, 32.4],
        kovani: [27.3, 29.5, 45.4, 32.4], kachle: [27.3, 29.5, 45.4, 32.4], pernik: [27.3, 29.5, 45.4, 32.4], batika: [27.3, 29.5, 45.4, 32.4],
        plst: [27.3, 29.5, 45.4, 32.4], oblazky: [27.3, 29.5, 45.4, 32.4], vosk: [27.3, 29.5, 45.4, 32.4], quilling: [27.3, 29.5, 45.4, 32.4],
        pisek: [27.3, 29.5, 45.4, 32.4], rezba: [27.3, 29.5, 45.4, 32.4], smalt: [27.3, 29.5, 45.4, 32.4], pohlednice: [26.9, 27.8, 46.3, 33.1],
        jizdenka: [26.9, 27.8, 46.3, 33.1], kalendar: [26.9, 27.8, 46.3, 33.1], recept: [26.9, 27.8, 46.3, 33.1], noty: [26.9, 27.8, 46.3, 33.1],
        krizovka: [26.9, 27.8, 46.3, 33.1], obalka: [26.9, 27.8, 46.3, 33.1], karton: [26.9, 27.8, 46.3, 33.1], nastenka: [26.9, 27.8, 46.3, 33.1],
        milimetr: [26.9, 27.8, 46.3, 33.1], negativ: [26.9, 27.8, 46.3, 33.1], fotoalbum: [26.9, 27.8, 46.3, 33.1], samolepky: [26.9, 27.8, 46.3, 33.1],
        krida: [26.9, 27.8, 46.3, 33.1], vodovky: [26.9, 27.8, 46.3, 33.1], knofliky: [26.9, 27.8, 46.3, 33.1], prosivani: [26.9, 27.8, 46.3, 33.1],
        dzinovina: [26.9, 27.8, 46.3, 33.1], puzzle: [26.9, 27.8, 46.3, 33.1], kostky: [26.9, 27.8, 46.3, 33.1], jezero: [19.4, 14.4, 61.1, 43.7],
        reka: [19.4, 14.4, 61.1, 43.7], plaz: [19.4, 14.4, 61.1, 43.7], poust: [19.4, 14.4, 61.1, 43.7], ostrov: [19.4, 14.4, 61.1, 43.7],
        zahrada: [19.4, 14.4, 61.1, 43.7], sad: [19.4, 14.4, 61.1, 43.7], vinice: [19.4, 14.4, 61.1, 43.7], mokrad: [19.4, 14.4, 61.1, 43.7],
        skaly: [19.4, 14.4, 61.1, 43.7], jeskyne: [19.4, 14.4, 61.1, 43.7], dest: [19.4, 14.4, 61.1, 43.7], duha: [19.4, 14.4, 61.1, 43.7],
        mlha: [19.4, 14.4, 61.1, 43.7], svitani: [19.4, 14.4, 61.1, 43.7], soumrak: [19.4, 14.4, 61.1, 43.7], jaro: [19.4, 14.4, 61.1, 43.7],
        leto: [19.4, 14.4, 61.1, 43.7], podzim: [19.4, 14.4, 61.1, 43.7], zima: [19.4, 14.4, 61.1, 43.7], diamant: [25.9, 16.5, 48.1, 34.4],
        lapis: [25.9, 16.5, 48.1, 34.4], damasek: [25.9, 16.5, 48.1, 34.4], cernaperla: [25.9, 16.5, 48.1, 34.4], nefrit: [25.9, 16.5, 48.1, 34.4],
        klenotnice: [28.5, 27, 43.1, 30.8], mesicnipalac: [28.7, 26.2, 42.6, 30.4], zivly: [28.2, 29.5, 43.5, 31.1],
    };
    // Styly, které tvora přebarvují (třída hn-ukazka-<styl> v src/input.css)
    const BARVA = ['noviny', 'linoryt', 'jantar'];
    const has = (style) => Object.prototype.hasOwnProperty.call(MISTA, style);
    const file = (style) => (has(style) ? `icons/karty/ukazky/${style}.webp` : '');
    const esc = (value) => String(value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const n = (v) => Math.round(v * 10) / 10;
    // Ukázka stylu s tvorem (art = adresa jeho obrázku), vyplní celý obal; '' = styl ukázku nemá. Místo tvora je v SVG (karta 100 × 140),
    // protože inline styly aplikace nedovolí
    const html = (style, art, cls = '') => {
        if (!has(style)) return '';
        const [x, y, w, h] = MISTA[style];
        const being = art ? `<svg viewBox="0 0 100 140" focusable="false"${BARVA.includes(style) ? ` class="hn-ukazka-${style}"` : ''}><image href="${esc(art)}" x="${n(x)}" y="${n(y * 1.4)}" width="${n(w)}" height="${n(h * 1.4)}"/></svg>` : '';
        return `<span data-ukazka="${style}" class="hn-ukazka ${cls}" aria-hidden="true"><img src="${file(style)}" alt="" loading="lazy" decoding="async" draggable="false">${being}</span>`;
    };
    return { MISTA, BARVA, file, has, html };
});

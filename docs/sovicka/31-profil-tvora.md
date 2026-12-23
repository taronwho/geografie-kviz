## 31. Profil tvora a nové okno Víc (2. 12. 2026)

Schválený návrh (mockupy ve vzhledu hry, porovnání „před a po“): místo devíti oken kolem tvora (Víc s blokem o tvorovi, O sově,
Schopnosti, Sběratelská karta, Karta vejce a fáze, Šance, Styly, Vyleštit, Parťák a strážce) je jeden **profil tvora** pro tvora
i vejce a okno **Víc** má jen věci hnízda. (HTML `nest-profile.js` bez stavu a DOMu; okno, události, kreslení karet a otáčení
`nest-ui.js` `openProfile`, `drawProfile`, `paintProfile`, `onProfile`, `showCard`; třídy `hn-pf-*` a `hn-vic-tile` v `src/input.css`;
testy `tests/e2e-nest-profil.test.js` a upravené e2e testy Hnízda.)

- **Kde se otevře** (žádné dvě cesty k témuž): v Hnízdě (i v lípě, skále a krmítku) klepnutí na **jméno tvora nad obrázkem**
  (tlačítko s nenápadnou šipkou; klepnutí na tvora dál hladí a přetahování věcí zůstává). V Sovím lese klepnutí na **sovu** (zároveň
  ji pohladí a vybere) i na její **kartičku** dole; kartička si nechá rychlá tlačítka Dárek a Do hnízda, podržení sovu jen hladí.
  Ve **Skladu vajec** (Tržnice) klepnutí na vejce. Tlačítko **Karta** v Albu sbírky, v Albu stylů karet (karta v tom stylu), ve
  foťáku a po odhalení karty otevře profil na záložce Karty s tou kartou. **Vzpomínky** profil nemají (rozhodnutí hráče): jejich karta
  z alba se otevře v samostatném okně karty jako dřív.
- **Hlavička**: obrázek tvora (šťastné oči, třpyt barvy) na výřezu scény, kde je (les, dub, lípa, skála, krmítko), druh (super tvor
  s „pohádkový tvor“), fáze a věk („Mladá sova · Dospívající za 21 dní“, dospělý „Dospělá · v Sovím lese“), ustálená barva s puntíkem
  („Rezavá · přirozená forma“), štítky Parťák v tréninku a Strážce hnízda. Nadpis okna je jméno, **tužka** v záhlaví ho přejmenuje
  (po uložení zpět do profilu). Vejce: název, vzácnost, vzhled a kde je; druh se neprozradí.
- **Záložky** (tři stejně velké): **O tvorovi** (u vejce **O vejci**): fakt o druhu a pravdivá věta o formě či nápověda, kam barva
  míří; řádky Povaha, Má nejradši (oblíbené jídlo a hračky s obrázky, „Ještě něco objevíš“), Vylíhl(a) se (datum, z jakého vejce,
  dospělost, číslo tvora, znamení). U vejce Vejce (vzhled, karta vejce), Kde je (sklad: kolik dní ještě vydrží), Líhnutí, Máš ho od.
  **Schopnosti** (u vejce zamčené): čtyři vlastnosti s pírky a větou, kdy rostou, věta, kdy tvor roste podle místa a role, co dnes
  poroste, talent, obory s kapkami (u mladého i věta, co je obor a kapka), naučená věta. **Karty**: vlevo náhled vybrané karty
  (otáčí se prstem, `nest-tilt.js`), vpravo řada Vejce → čtyři fáze → Dospělý se stavem (uložená se štítkem vzácnosti a miniaturou,
  Uložit teď, Jen doma, Neuložená, Později, Po vylíhnutí, V dospělosti, Jen vzácná vejce), pod tím nástroje: Stáhnout, Sdílet, Šance,
  u karty za dospělost Styly a Vyleštit, u karty, kterou jde uložit, Uložit kartu, u mladého tvora šance karty za dospělost. Na
  záložce Karty je počet karet a **tečka**, když jde uložit kartu fáze. Šance, Styly a Vyleštit zůstávají jako podokna a Zpět (i výběr
  stylu a Hotovo po leštění) vede do profilu na Karty.
- **Akce dole** (přilepené jako hlavička okna, ikona nad popiskem): v lese Za parťáka, Za strážce (zapnuté svítí), Přestěhovat
  (zavře okno a ukáže volné větve) a Další (Vzít do hnízda, jen když je hnízdo volné, jinak šedé s vysvětlením; Vypustit do divočiny
  s potvrzením). Mladý tvor doma: Další (Předat do dobrých rukou s potvrzením). Dospělý doma: Do lesa (s potvrzením). Vejce ve skladu
  (i mládě u babičky): Do hnízda (výběr hnízda, je-li jich víc) a Další (Předat). Potvrzení „Nechat si“, „Nechat tady“ a „Nechat
  v lese“ vracejí do profilu. Vyfotit v profilu není (foťák zůstává ve scéně, rozhodnutí hráče).
- **Zapamatování**: profil si pamatuje poslední záložku (`localStorage` `mudrlant.nestProfileTab`, v try/catch, jen v zařízení);
  vstup Karta otevře rovnou Karty.
- **Záložka Duel** (čtvrtá, zatím jen vývojářský účet): síla tvora v Karetním duelu, dole jen Za parťáka a Hrát karetní duel (oddíl 85.33).
- **Malý telefon**: na nízkém displeji (do 770 px výšky nebo okno s `.fit-short`) se hlavička zmenší (menší obrázek, popisek řádku
  na stejném řádku jako hodnota), na záložce Schopnosti se schová štítek role, barva a věta o oborech, ať se vše vejde bez posouvání
  na 360 × 640 i 390 × 780 ve světlém i tmavém režimu. Nic se nezkracuje třemi tečkami.
- **Okno Víc**: jen věci hnízda v mřížce 2 × 3 **stejně velkých dlaždic** s obrázky: Zásoba, Sklad vajec, Album sbírky, Výzdoba,
  Parťák a strážce (výběr ze všech sov zůstává), Hlídání; pod nimi věta „Jméno, schopnosti a karty tvora najdeš v jeho profilu.
  Klepni na jméno nad obrázkem.“ a ve vývojářském režimu Vývojář. Blok o tvorovi a Předat se přesunuly do profilu. Se zapnutými
  výměnami (`Nest.TRADE_ON`) je pod mřížkou jedna řada **Burza** (Nabídky, dražby, výměny a dárky; oddíl 34) místo tří dlaždic
  Dárky, Výměny a Burza.
- **Malované ikony**: profil a Víc berou ikony přes jediné místo `nest-profile.js` (`PAINTED`, `icon()`): ikona ze sady
  `icons/hnizdo/ikona-<id>.webp` (vlastnosti, talent, sklad, album, výzdoba, parťák a strážce, za parťáka, za strážce, přestěhovat,
  do lesa, do hnízda), dokud obrázek není, náhradní ikona.
- **Přestěhovat**: tlačítko se od 2. 12. 2026 jmenuje Přestěhovat (Přesadit znělo jako rostlina), stejně i tipy a texty.
- **Zvětšené prohlížení karty** (hlášení hráče 2. 12. 2026): ťuknutí bez tažení na náhled v záložce Karty navíc otevře stejně
  velké prohlížení jako vyjmutá karta v albu (`.hn-zoom*`, `nest-tilt.js` `Tilt.zoom`), se stejným obsahem (statický styl i
  třpytivý náhled nejvzácnějších stylů) a tlačítkem Zavřít; zavře se i klepnutím mimo kartu. Tažení přímo v náhledu kartu dál
  jen otáčí, jako dřív. Rozlišuje je `Tilt.wrap`'s `onTap` (zavolá se jen při prostém ťuknutí, ne při tažení ani dvojklepnutí),
  použité zatím jen tady.
- **Profil jen pro čtení (Burza, 8. 12. 2026)**: přání správce „Ať si jde na Burze rozkliknout profil nabízené sovy.“ Stejné okno
  s malou volbou `opts.readOnly` v `nest-profile.js` (žádná přestavba), otevírá ho `nest-sbirka-ui.js` `openReadProfile(c, { id, back })`
  z Burzy (oddíl [34](34-burza.md)). Tvor z nabídky se vloží do kopie stavu pod svým původním id (povaha a vlastnosti se počítají
  z id, kupující ho obvykle dostane taky; bez id se profil neotevře) a nic se neukládá.
  - **Co ukáže** (jen to, co nabídka nese): nadpis je jméno od majitele (bez jména druh, u vejce název vejce), pod ním obrázek, druh,
    pohlaví, fáze bez místa („Dospělá“, „Mládě“) a barva. O tvorovi: fakt o druhu, moudrost (úroveň a ukazatel, bez Učit se), povaha,
    co má nejradši (jen objevené), rodné jméno (když ho tvor nese a liší se od jména, oddíl [41](41-rodne-jmeno.md); zvykání na nové
    jméno ne, patří prodávajícímu), vylíhnutí, dospělost, číslo tvora (jen uložené) a znamení jen názvem (věta „u tebe“ patří prvnímu
    majiteli). Schopnosti: vlastnosti, talent, obory, naučená věta. Karty: řada a náhled uložených karet (karta jde zvětšit), karta
    fáze, kterou majitel mohl uložit, je „Zatím neuložená“.
  - **Co ne**: tužka, Rodokmen, akce, Další, péče, věta o růstu a „Dnes poroste“, štítky Parťák a Strážce, Kde je, Máš ho od,
    Líhnutí, tečka a nástroje na Kartách, poslední záložka se nepamatuje (začíná O tvorovi). **Vejce neprozradí druh**, ani vejce
    od páru z lesa (jen „Co se z vejce vylíhne, je vždycky překvapení.“).
  - **Dole jen Zpět** (`data-profile-back`, `data-x-back`): Zpět, křížek, Escape i Zpět na telefonu vrátí, odkud hráč přišel; je-li
    otevřená zvětšená karta, zavřou nejdřív ji.
  - Testy: `tests/nest-profil-cteni.test.js` (HTML jen pro čtení), `tests/e2e-nest-burza-profil.test.js` (z Burzy a zpět).
- **Tip Mudrlanta**: Profil tvora; tipy, které zmiňovaly stará okna (Vypustit, Sovy na větvích, Schopnosti, Strážce, Foťák, Karta
  jako skutečná, Karty vajec a věků), vedou do profilu.
- **Tipy Mudrlanta**: Styly karet (kdo má v lese dospělého).

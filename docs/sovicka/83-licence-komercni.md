## 83. Licence pro komerční užití: úplný seznam obrázků, povolené licence, náhrady GFDL a GPL, bankovky (22. 12. 2026)

Přání uživatele 22. 12. 2026: hra bude pravděpodobně i komerční a body z přehledu licencí označené „nutné hned“ se mají udělat
hned. Tento oddíl popisuje seznam obrázků a jejich licencí, kontrolu povolených licencí, výměnu nevhodných souborů, bankovky,
stránku licencí a denní zajímavost. „i“ u obrázků ve hrách je v oddílu 81, rizika mimo autorské právo (žijící lidé, stavby,
loga, znaky obcí) čekají na právníka a placenou verzi.

### Úplný seznam obrázků

`scripts/build-licenses.mjs` dřív bral jen pole `im`. Teď bere obrázky ze všech polí všech `data/*.json` (`itemImages`):

| Pole | Co to je | Kde |
| --- | --- | --- |
| `im` | fotka, vlajka, znak, obraz | všechna témata, Hádej, kde jsem |
| `rm` | mapa rozšíření | Biologie |
| `sv` | strukturní vzorec | Chemie |
| `f.map` | paleogeografická mapa | Geologie |
| `z` | znak města (dva znaky hashe před názvem, `05Kraslice znak.svg`) | Hádej, kde jsem |
| `fl` | vlajka nebo znak území (`[název, hash]`) | Dobývání (`dobyvani-*.json`) |
| položka na indexu 5 | obrázek (`[název, hash]`) | Hádej, co jsem (položky jsou pole) |

Kromě `items` čte i `dated` (Časové souvislosti) a `t` (území Dobývání). Seznam má 40 436 souborů ve 21 skupinách. Při rozšíření
přibylo 3 215 souborů, které v něm dřív chyběly (mapy rozšíření 1 965 a vzorce 796 hlavně, Hádej, kde jsem 304, Hádej, co jsem 134,
Geologie 16). Stránka licencí zná nové skupiny Hádej, co jsem, Dobývání a Časové souvislosti (`licence.js` `TOPIC_LABELS`).

Test `tests/licenses.test.js` projde všechna data nezávisle na skriptu (každý řetězec s příponou obrázku, i v polích, která skript
nezná) a každý soubor musí být v `data/licenses.json`.

### Povolené licence

`ALLOWED_LICENSES` ve skriptu: volné dílo, PDM-owner, CC0, No restrictions, Copyrighted free use, Attribution, CC BY a CC BY-SA všech
verzí a krajových variant (i IGO), CC SA 1.0, Free Art License, OGL, Licence Ouverte, KOGL Type 1, GODL-India, Evropský parlament,
Nagi BY SA a volné licence softwaru bez silného copyleftu (MIT, BSD, Apache 2.0, MPL 2.0, Artistic 2.0).

Mimo seznam: GFDL (k dílu se musí přiložit celé znění licence), GPL, AGPL, LGPL, CeCILL a Arphic (u obrázku nejasné, co je zdrojový
kód), licence bankovek, NC, ND, fair use a soubory bez licence. Skript každý takový soubor vypíše a zapíše do
`reports/licence-problemy.md` (oddíl Mimo povolené licence). Test spadne, když je takový soubor v datech.

**Druhá licence:** u GFDL a GPL skript projde kategorie souboru na Commons (`CC-BY-SA-3.0-migrated` a podobné) a když najde CC,
zapíše ji (`o` = původní licence). Žádný z prověřených souborů s GFDL nebo GPL druhou licenci CC neměl.
Soubor zkontrolovaný bez nálezu má `c: 1`, další běh ho nečte znovu.

**Výjimky** (`LICENSE_EXCEPTIONS`, ruční kontrola s důvodem, test hlídá, že důvod je a soubor se používá): jen
`Euro Series Banknotes (2019) - centered.png` (šablona Money-EU). ECB dovoluje reprodukce eurobankovek, které nejde zaměnit za pravé:
soubor má přes bankovky nápis SPECIMEN a hra ho ukazuje jen jako malý náhled celé řady.

Commons API se volá pomalu: obecný User-Agent bez osobních údajů, dávky po 50 souborech, pauza 3 s (`LICENSES_PAUSE_MS`), při 429
čeká podle `retry-after`.

### Výměna nevhodných souborů

Mimo povolené licence bylo 193 souborů: GFDL 159 (100 × 1.2, 59 bez verze), GPL 24 (GPL, GPLv2, GPLv3), AGPL 1, CeCILL 1, Arphic 1,
bez licence 2 (`Flag of Hiroshima Prefecture.svg` bez šablony licence, `Centre-Pompidou-metz-esplanade.png` na Commons už není)
a licence bankovek 5. V datech to i se čtyřmi bankovkami níž bylo 245 použití (jeden soubor bývá ve více tématech a v Hádej):
Technika 49, Biologie 38, Hádej, co jsem 38, Sport 37, Zeměpis 18, Jídlo 12, Architektura 8, Hádej, kde jsem 8, Vlajky 8,
Chemie 6, Fyzika 6, Literatura 6, Historie 5, Hudba 3, Umění 2 a Mytologie 1.

Náhrady jsou v `PHOTO_REPLACEMENTS` (`scripts/lib/wikidata.mjs`), takže platí i při dalším sestavení dat, a do hotových dat je
dává `npm run build:fotky` (všechna pole jako výš, ostatní údaje a pořadí položek se nemění). Pak `node scripts/build-licenses.mjs`.

- **Nahrazeno 171 souborů** obrázkem stejného druhu z Commons: jiná hodnota P18 a podobných vlastností Wikidat, soubor z kategorie
  položky, nebo hledání na Commons. U každého ověřená licence (CC BY-SA 4.0 42, CC BY-SA 3.0 40, volné dílo 19, CC BY 2.0 17,
  CC BY-SA 2.0 15, CC BY 3.0 12, CC BY 4.0 10, CC0 7 a další) a obsah na kontaktních arších: stejná věc a bez napsané odpovědi
  (náhrady s cedulí Rod Laver Arena nebo nápisem Diablo vypadly), fotka JPG za fotku JPG (Tajemná otázka podle přípony pozná fotku),
  mapa za mapu (makak červenolící, borovice pinie), vzorník písma s ručním zakrytím názvu (Times New Roman). Hrací plán Monopoly
  má nápis jako dřív, proto je položka v `data/photo-text.json` a fotka se ukáže až po odpovědi. Příklady: Džama Masdžíd, Skalní dóm,
  Velký strahovský stadion, Kolpík, Helium, Teplo, Damascénská ocel, Eurofighter Typhoon, Letiště London Heathrow, Mexický záliv,
  Indus, Dněstr, Náměstí Republiky, Sedžong Veliký (portrét místo bankovky 10 000 wonů).
- **Odebráno 21 souborů** bez vhodné náhrady (na Commons jen jiné věci, nápis s odpovědí, cizí lidé na fotce nebo snímek GPL):
  Albert Speer mladší, Centre Pompidou-Metz, mapy rozšíření srnce obecného a cejnu perleťového, Roger Tsien (i Hádej, co jsem),
  Peter Mansfield, Kurt Tucholsky (i Hádej, co jsem), Éowyn, Happy Birthday to You, Beatrice Chebetová, Stockfish, OpenTTD, Ubuntu,
  FreeBSD, Make, FreeDOS, MTR, Prefektura Hirošima, maďarský forint, jihokorejský won a nový izraelský šekel.

Položka bez obrázku funguje dál: otázka je bez fotky (jako u položek, které fotku nikdy neměly), nápověda fotkou se nenabídne
a Hádej, co jsem ukáže spis bez fotky. Peter Mansfield je jediný fyzik bez fotky (jediná další fotka s povolenou licencí je skupinová
a „Kdo to je?“ by z ní nešlo poznat), `tests/fyzika.test.js` ho má jako výjimku. **Prefektura Hirošima** je z Vlajek pryč celá:
otázka na vlajku bez vlajky nejde, jiný soubor vlajky na Commons není a `build-vlajky.mjs` teď vynechá každou vlajku a znak s prázdnou
náhradou (měny zůstanou, ptají se textem). Kvíz dne, Dnešní otázky, Tajemná otázka a Boss týdne jsou i bez ní stejné (414 dní
od 13. 11. 2026 do 31. 12. 2027 porovnaných s daty před výměnou, Hirošima v nich nebyla). Zakrytí pro staré soubory (`Maryna Bekh-Romanchuk 2023 (cropped).jpg`,
`Times New Roman-sample.svg`) je z `data/photo-masks.json` pryč, nový vzorník Times New Roman má ruční zakrytí v
`scripts/photo-masks-manual.json`.

### Bankovky a mince

Podle [Commons:Currency](https://commons.wikimedia.org/wiki/Commons:Currency) mají bankovky některých států autorské právo státu
nebo banky. Odebrány (`PHOTO_REPLACEMENTS` s prázdnou náhradou): libra šterlinků (`One Pound 1983 obverse.jpg`), švédská koruna
(`Femkronan 1976 fram high.jpg`), slovenská koruna (`2Sk 1995 revers.jpg`) a kanadský dolar (`CAD 4 dollar bill.jpg`, bankovka
z roku 1900 je spíš volné dílo, odebrána podle zadání).

Zvláštní licence bank (5 souborů): won (2), forint, šekel a euro. Won, forint a šekel jsou odebrané (podmínky bank: velikost,
nápis, zákaz zaměnitelnosti, u šekelu souhlas banky), portrét Sedžonga z bankovky nahradil starší portrét (volné dílo). Euro zůstává
jako výjimka (výš). Australský dolar je původní řada z roku 1966 (Commons:Currency vadí až bankovky od roku 1969). Česká
a československá měna jsou autorskoprávně v pořádku, pravidla ČNB proti napodobeninám (vyhláška č. 274/2011 Sb.) malé náhledy
na displeji obvykle splňují, problém by byl u tisku nebo zboží.

Pravidlo pro propagaci (návrh do `CLAUDE.md`): v reklamě, v obchodě s aplikacemi a na zboží nikdy bankovky, fotky skutečných lidí,
loga, postavy, státní znak ani znaky obcí. Jen vlastní ilustrace.

### Denní hry se nezměnily

Výměna nesmí změnit minulé dny ani plán dalších dnů. Proto:
- Fotka JPG se měnila jen za JPG (Tajemná otázka bere fotku podle přípony a podle ní počítá kandidáty). Výběr Tajemné otázky dne
  ověřený pro 585 dní (24. 11. 2026 až 30. 6. 2028) s daty před výměnou a po ní: žádný rozdíl. Jen ve dvou dnech padne položka
  s jiným obrázkem (Čínské znaky 24. 1. 2028, Indus 27. 1. 2028) a nápovědy obou dnů jsou stejné jako dřív (obrázek v nich není).
- `IMAGE_NOT_COMMERCIAL` v `mystery.js` zůstává beze změny: položky, jejichž obrázek měl GFDL nebo GPL, mají v datech náhradu
  nebo obrázek nemají, ale v hádankách od 24. 12. se obrázek dál neukáže, aby se nápovědy naplánovaných dnů nezměnily.
- Hádej, co jsem a Hádej, kde jsem ukazují fotku až ve výsledku, výběr dne a otázky na ní nezávisí. V archivu mají tři minulé dny
  jinou fotku téže věci: Hádej, kde jsem 14. 11. 2026 (Džama Masdžíd) a 8. 12. 2026 (Skalní dóm), Hádej, co jsem 21. 11. 2026 (Helium).
- Řetězovka: řetěz každého dne kalendáře (od 11. 12. 2026 do 31. 12. 2027) je s novými daty stejný jako v kalendáři, data se změnila
  jen v obrázcích, proto se v `data/retezovka-kalendar.json` změnil jen otisk dat (`fingerprint`), varianty dnů zůstaly.
- Hlídají to `tests/hadej-urovne.test.js` (otisk `tests/hadej-denni-snapshot.json`), `tests/mystery*.test.js`
  a `tests/denni-sameness.test.js`, všechny prošly.

### Stránka licencí

`licence.html`:
- Odstavec o textech: Tajemná otázka skládá nápovědy z textů české Wikipedie (úvod, u knih, her, filmů a dalších děl oddíly o ději
  a postavách) pod CC BY-SA 4.0, s odkazem. Po vyřešení vede tlačítko „Popis z Wikipedie“ na popis položky s odkazem na článek.
- Odstavec o obrázcích: mapy rozšíření, paleogeografické mapy a vzorce. Věta „Obrázky mohou být ve hře oříznuté, rozmazané nebo
  zakryté“ s příklady (rozmazaná fotka Tajemné otázky, dílky Skládačky, výřez v Hádej), upravené podoby jsou pod licencí původního
  souboru a hra používá jen licence, které dovolují komerční užití a úpravy. Jedinou výjimkou je ukázka eurobankovek s nápisem
  SPECIMEN podle pravidel ECB.

**Věta o vlastních ilustracích** (oddíl Ilustrace a logo): uživatel 22. 12. 2026 schválil pravdivé znění níž a je na stránce. Dnešní znění říká, že ilustrace jsou „vlastním dílem
provozovatele“ a „bez souhlasu provozovatele je nelze dál používat“. Obrázek z AI ale podle Městského soudu v Praze (10 C 13/2023)
není autorským dílem, takže zákaz dalšího užití nemá oporu. Pravdivé znění (na stránce od 22. 12. 2026):

> Sova Mudrlant (logo, nálady sovy, obleky a doplňky), tvorové v Hnízdě, ikony témat a další grafika aplikace vznikly pro Mudrlanta
> pomocí nástrojů umělé inteligence podle zadání provozovatele a s jeho úpravami. Nejsou převzaté z Wikimedia Commons ani z jiných
> zdrojů uvedených na této stránce a licence uvedené výše se na ně nevztahují.

Ochranu názvu a loga dá až ochranná známka. Po registraci lze doplnit „Název a logo Mudrlant jsou ochranná známka provozovatele.“

### Denní zajímavost (Gemini)

- Skript `scripts/daily-fact.mjs`, workflow `.github/workflows/fakt.yml` (cron 22:17, 23:17, 4:17 a 7:17 UTC), výsledek jde do větve
  `gh-pages` (`app/data/fakt.json`). Klíč je tajemství GitHub Actions `GEMINI_API_KEY`, volá se `generativelanguage.googleapis.com`
  (v1beta, model flash-lite, pak flash).
- Podmínky Gemini API dovolují aplikacím pro uživatele v EHP, Švýcarsku a Spojeném království jen placené služby a bezplatná úroveň
  používá data k trénování. V kódu se nic neměnilo (nový klíč ani platbu nepotřebuje), jen komentář ve skriptu.
- **Co udělat:** v [Google AI Studio](https://aistudio.google.com) otevřít Get API key, u projektu klíče `GEMINI_API_KEY` zapnout
  fakturaci (Set up billing, propojení s Cloud Billing účtem, úroveň Paid tier 1). Když klíč patří k projektu bez fakturace, vytvořit
  klíč v projektu s fakturací a v GitHubu ho uložit znovu: repozitář, Settings, Secrets and variables, Actions, `GEMINI_API_KEY`,
  Update. Pak ručně spustit akci Denní zajímavost (Run workflow) a ověřit, že doběhla. Náklady jsou v řádu haléřů denně.
- **Ověření z repozitáře nejde:** tajemství není čitelné a odpověď API úroveň neuvádí. Nepřímo: v logu akce se při vyčerpání limitu
  objeví chyba 429 se slovem `free_tier` jen u bezplatné úrovně. Spolehlivě to ukáže jen AI Studio (u klíče „Paid“ a fakturační účet).
- Podmínky Gemini API také zakazují služby v aplikaci určené osobám mladším 18 let nebo jimi pravděpodobně používané, `soukromi.html`
  uvádí, že hra je pro všechny věkové kategorie. To je bod pro právníka (případně jiný poskytovatel nebo text s lidskou kontrolou).

### Co zbývá před placenou verzí

Osobnostní práva u fotek žijících lidí, díla volná jen v USA, svoboda panoramatu, loga a postavy, obecní a státní znaky,
původ a tarif AI obrázků a vlastní kopie náhledů z Commons (přehled ze 22. 12. 2026, body „před placenou verzí“). Tyto věci nejsou
součástí tohoto oddílu. Dlaždice OpenStreetMap nahradila 28. 12. 2026 vlastní mapa (oddíl 154).

**Doplnění 28. 12. 2026:** postavy, grafická loga, díla volná jen podle práva USA a umělecká díla mimo veřejná místa jsou vyměněné nebo
odebrané (248 souborů, stejný postup), viz oddíl 155 (`155-rizikove-obrazky.md`). Je tam i seznam staveb a soch pro případ vydání
v dalších zemích a co zbývá pro právníka.

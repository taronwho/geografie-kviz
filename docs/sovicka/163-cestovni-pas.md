## 163. Cestovní pas: osobní stránka s mapou světa, opravdová razítka a cesta za chybějícími státy (28. 12. 2026)

Přání hráče 28. 12. 2026: okno Cestovní pas „vůbec nevypadá hezky“ a otázka, jestli má vůbec smysl. Dřív to byla tabulka: seznam světadílů
s pruhy a mřížka všech 197 států, většinou prázdných čárkovaných rámečků. Pas sbírku jen vypisoval a nedalo se v něm nic dělat. Teď vypadá
jako pas, na mapě je hned vidět, kde hráč ještě nebyl, a z každé stránky vede cesta za tím, co chybí.

### Co hráč uvidí

- **Obal:** okno je vínová kůže se zlatým nadpisem, uvnitř papírová stránka s kompasem (`icons/postup/pas-strana.webp`, č. 5104). V tmavém
  režimu papír ztmavne a inkoust s ním. Dole šipky a zlaté tlačítko Vyrazit na cestu.
- **Osobní stránka:** obrázek hráče jako fotka, jméno, počet razítek a den vydání (den prvního razítka s datem, bez něj řádek chybí). Bez
  přihlášení je na fotce Mudrlant s doplňky a jméno z diplomu, když ho hráč vyplnil, jinak Mudrlant. Pod tím mapa světa, na které mají
  poznané státy barvu inkoustu svého světadílu a ostatní jsou jen naznačené, a šest záložek světadílů s počtem. Kompletní světadíl má
  záložku plnou. Dole pravidlo jednou větou a řádek jako ve strojově čitelné části pasu (jen ozdoba, čtečka ho přeskočí).
- **Stránky světadílu:** jen získaná razítka, nejvýš 12 na stránku, nejnovější napřed, razítka z dřívějška („dřív“) nakonec podle abecedy.
  Šest a méně razítek je větších. Světadíl bez razítka má jednu stránku s krátkou větou. Řádek „Chybí 28 států“ přepne stránku na seznam jmen
  (i 54 jmen Afriky se vejde bez posouvání), krok zpět v telefonu vrátí razítka.
- **Velké razítko** za celý světadíl zabere na jeho první stránce místo čtyř malých: zoubkovaná pečeť s názvem, počtem států a dnem.

### Kresba razítek (`passport-razitko.js`)

- Šest tvarů: obdélník, šestiúhelník, ovál, kruh s názvem po oblouku, štít a trojúhelník (jen krátká jména). Tvar, pootočení (−9 až 9
  stupňů), posun a obrázek dopravy se počítají z QID státu, takže razítko vypadá vždy stejně. Kreslí se jako SVG, barvu dává `currentColor`.
- Písmo Oswald (`fonts/oswald-*`, stáhne se až v pasu). Šířky písmen jsou v tabulce a každý řádek má `textLength`, takže se vejde i s náhradním
  písmem. Nejdelší názvy mají v razítku krátký tvar (DR Kongo, Sv. Vincenc a Grenadiny), celý je v popisku.
- Nerovnoměrný inkoust je maska z jediné dlaždice 192 × 192 nakreslené v paměti (`inkMask`, adresa `blob:`, kterou CSP dovoluje). Žádný filtr
  SVG, takže okno zůstane plynulé i na slabém telefonu. Maska kreslí jen uvnitř SVG, proto má `viewBox` kolem razítka okraj.
- Vlajka, která se nestáhne (bez připojení), se nahradí hvězdou.

### Mapa (`passport-mapa.js`)

Tvary jsou z přehledu mapy výsledku (`data/mapa-vysledku.json`, oddíl 154, sdílené `loadMapOverview` v `app.js`), rozbalí se jen státy.
Projekce Natural Earth se středem na 11,3° východně, aby řez vedl Beringovým průlivem a Rusko zůstalo vcelku. Antarktida v mapě není.
Stát menší než 3,4 bodu obrazovky je tečka, takže má na mapě stopu každé razítko. Mapa se kreslí na plátno až po otevření pasu a do té
doby drží svou výšku.

### Vyrazit na cestu (`pool.kind` `cesta`)

- Krátká hra jen ze států bez razítka: 10 otázek, nebo kolik států zbývá, když míň. Z osobní stránky a z kompletního světadílu vede celým
  světem, ze stránky světadílu jen jím.
- Běží v běžném tréninku `app.js` se stejnými otázkami, nápovědami, XP, sérií a počítadly jako hra tématu Zeměpis nebo Vlajky a znaky. Nic
  navíc nedává. Odpovídá se výběrem z možností, otázka na slepé mapě se tu nelosuje.
- Výběr (`Passport.tripPlan`): každý stát jednou, osm otázek z deseti na známější státy (položka státu má `k` = 1), dokud nějaké chybí. Střídá se
  stát, vlajka, hlavní město a občas státní znak. Ke každému státu jsou i náhradní otázky pro případ, že je popis z Wikipedie chudý
  nebo nejednoznačný.
- Po poslední otázce tlačítko Zpět do pasu otevře stránku s novými razítky, která bouchnou po sobě (zvuk jednou). Když se světadíl právě
  doplnil, bouchne i velké razítko. Šipka zpět uprostřed cesty vede do pasu na stránku světadílu a získaná razítka zůstanou.

### Soubory a testy

- `passport.js` (pravidla, stav, stránky, výběr cesty), `passport-razitko.js`, `passport-mapa.js`, `passport-ui.js` (HTML a ovladač
  `create(ctx)`), vzhled `.pas-*` v `src/input.css`. V `app.js` zůstal zápis razítka po odpovědi (`notePassport`), dlaždice na záložce
  Postup a napojení cesty na trénink. Stav `mudrlant.passport` se nezměnil.
- `tests/passport.test.js` (i kontrast inkoustu na papíru v obou režimech), `tests/passport-mapa.test.js`, `tests/e2e-passport.test.js`
  (všechny stránky a celá cesta na 360 × 640 i 390 × 780).

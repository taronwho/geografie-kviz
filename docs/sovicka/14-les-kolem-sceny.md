## 14. Vzhled obrazovek: les kolem scény (29. 11. 2026)

Hráč chtěl, aby lišta potřeb, texty a panely ladily s malovanou scénou. Rozhodnutí (`src/input.css`, třídy `.hn-*`; obrázky `docs/OBRAZKY.md` č. 982–986):
- **Dva materiály:** ve světlém režimu **pergamen** s písmem barvy kůry (#3a2716, vedlejší #6b4f35), v tmavém **tmavé dřevo** s krémovým písmem (#f6e9d0, vedlejší #cdb593). Podklad obrazovky je o stupeň tmavší než panely. Textury jsou malé bezešvé dlaždice vždy pod průsvitným přechodem, takže písmo má stálý kontrast (všude WCAG AA, hlavní písmo nad 10 : 1).
- **Potřeby:** ukazatel je drážka s výplní podle stavu – mech (dost, s texturou mechu), med, jantar, šípek (málo). Hotová potřeba je mechová dlaždice s pečetí (zelené kolečko s fajfkou) a „hotovo“; široká dlaždice vejce má navíc dubový lístek v rohu. Nadpis „Co dnes potřebuje“ v barvě kůry s dubovou větvičkou, počet v medovém štítku (hotovo: mechovém).
- **Scéna jako obraz v rámu:** tenká tmavá linka a světlá paspartu (v tmavém režimu dřevěný rám), vše stínem, ne okrajem, aby vrstvy scény seděly na pixel. Tlačítka na scéně (Soví les, Víc, Hnízdo, stránky voliéry) jsou **dřevěné cedulky** s jantarovými ikonami. Voliéra užší (nebo nižší) než místo pro ni má kolem sebe týž les dokreslený do stran, nahoru i dolů (od 30. 11., viz níže; dřív rozmazaný týž les).
- **Hlavní tlačítko zůstává v barvě tématu** (vínová, lesní zelená…), ať Hnízdo patří do aplikace; měkká tlačítka, čipy a záložky Tržnice jsou papírové (dřevěné). Varování mají vlastní tón: chybí dečka = med, nemoc = šípek, lék v Tržnici = šípkový rámeček, vzácné vejce a věc = zlatý.
- **Rozměry se nemění** (stejné výšky, rámečky jsou stíny), obrazovky se dál vejdou bez posouvání na 360×640 i 390×780. Nic se nehýbe navíc; jen stisk cedulky má krátký přechod, při „omezit pohyb“ bez něj.
- **Okolí voliéry v Sovím lese (30. 11. 2026):** hráč: „V Sovím lese chybí okraje obrázku… asi by to mělo jít dogenerovat, ne?“
  Voliéra zůstává přesně, jak byla (poměr 9 : 14, výřez obrázku 9 : 16, sovy na policích, `fitForest` i přechod z Hnízda), jen
  pod ní a kolem ní je týž les dokreslený generátorem do stran, nahoru i dolů (`sovi-les-siroky`, `-den`, `-noc`, `docs/OBRAZKY.md`
  oddíl 49), podle denní doby jako voliéra. Dokreslený obrázek obsahuje původní obrázek pixel po pixelu a `fitForest` ho usadí tak,
  že jeho původní obrázek leží přesně pod obrázkem voliéry, takže les plynule pokračuje bez švu a bez stínu kolem voliéry; plocha
  je tak vyplněná od kraje ke kraji ostrou malbou (pokryje plochu asi do 1,25 : 1 na šířku a do 1 : 2 na výšku, dál, např. na
  telefonu na šířku, se kraje rozplynou do rozmazaného lesa, který zůstal pod ním a ukáže se i chvíli, než se obrázek načte).
  Přechod Hnízdo ↔ Soví les se nemění, jen cílová obrazovka má na konci vyplněné okraje. Obrázek se přednačte už v Hnízdě.
  Prostředek pod voliérou je ve WebP jednolitá plocha (zakryje ho voliéra), tři obrázky mají dohromady asi 0,5 MB.
- **Obrys vajec ve scéně:** kreslený obrys vajec a skořápek je asi dvakrát silnější než u sov a na světlé skořápce působil jako tmavě vínový lem; maska scény ho ztenčí na tloušťku jako u sov (`scripts/hnizdo-art.py`, `EGG_RIM`). Samolepky mimo scénu (Tržnice, sklad) zůstávají beze změny.

## 16. Vánoční hýlek a Vánoční krmítko (30. 11. 2026)

- **Ptačí hnízdo v krmítku (30. 11.):** hýlek ani vejce nestojí na holém prkénku, ale sedí v ptačím hnízdě z větviček, trávy a mechu
  (pozadí č. 1433–1435, výřez krmítka posunutý tak, aby hnízdo bylo uprostřed). Přední okraj hnízda je jako u mechu v dutině výřez
  z pozadí přes tvora (`krmitkoFrontHtml`, vrstva `krmitko-<doba>-predek.webp` s hranou přesně po horní hraně sena), takže hýlek v hnízdě opravdu sedí (za předním okrajem, ne před ním). Světýlka na krmítku jsou posunutá s výřezem.

Rozhodnutí z dotazníku (obrázky `docs/OBRAZKY.md` oddíl 48, logika `nest.js`, obrazovka `nest-ui.js`):
- **Tvor: Hýlek** (hýl obecný, *Pyrrhula pyrrhula*), skutečný pták, který se opravdu líhne z vejce (hvězda, perníček ani sob ne).
  Kresba je sameček: červené bříško a tváře, černá čepička, modrošedá záda, černá křídla se světlou páskou, bílý kostřec, krátký
  silný černý zobák. Mláďata jsou šedohnědá bez čepičky a bez červené (jako skutečná mladá hýlata), červená a čepička přibývají
  v dospívání. Fakt: *V zimě k nám hýli přilétají ze severu a rádi chodí ke krmítkům. Sameček má červené bříško, samička
  šedorůžové. Hnízdí v hustých smrcích a jejich vejce jsou světle modrozelená s tmavými tečkami.* `SPECIES.hyl`: `tier: 'super'`
  (stejná péče, ceny, vypuštění 60 peříček a pravidla jako ostatní super vzácní tvorové), navíc `season: 'vanoce'` (vlastní vejce
  má jen sváteční, celoroční super vejce ho nikdy nevylosují) a `home: 'krmitko'` (bydlí ve Vánočním krmítku). Rod mužský (`g: 'm'`),
  fáze Mláďátko, Mládě, Odrostlé mládě, Dospívající, Dospělý, křídla má.
- **Vejce:** Vánoční vejce (`SUPER_EGGS.vanocni`) je nově **světle modrozelené s tmavými tečkami jako u hýla, se zlatou stužkou**
  a vylíhne hýlka. Doručení se nemění: jen o Vánocích přes Kvíz dne, šance 25 % každý Kvíz dne, nejpozději 7. Kvíz dne v období,
  nejvýš jedno za sezónu. Druh je ve vejci uložený od jeho vzniku (`c.sp`), takže vejce, která vznikla dřív s tučňákem, se líhnou
  dál jako tučňák v hnízdě (popis `eggHint` je jen o vejci); uložení hráčů se nemění.
- **Vánoční krmítko = hnízdo navíc** (`c.w === 'krmitko'`, nejvýš jeden tvor, `krmitkoId`): ozdobené zimní krmítko (dřevěná
  stříška se sněhem, jablko, semínka, smrkové větvičky, zvoneček, mašle a jeřabiny – tradice dát ptáčkům na Štědrý den něco
  dobrého). Bydlí v něm jen Vánoční tvor a ten jen tam (sova do krmítka nesmí, hýlek do hnízda taky ne; poškozený stav po sloučení
  oprava odsune jako v hnízdě). Péče, potřeby, nemoci a léky, urychlovače, líhnutí, růst, tolerance (nemoc po 5 dnech, odlet po 14,
  super vejce se uklidí do skladu), hlídání babičkou sovou, dospělost i předání do dobrých rukou platí v krmítku stejně jako
  v hnízdě (`care`, `cure`, `boost`, `hatch` mají parametr `place`). Denní balíček za Kvíz dne dá dečku za každé vejce (v hnízdě
  i v krmítku) a lék každému nemocnému tvorovi.
- **Kam jde nové Vánoční vejce** (`deliverEgg`): rovnou do krmítka a s ním **2 dečky** (pevný klíč odměny svátku, dvě zařízení je
  nesečtou). Bydlí-li v krmítku **dospělý** hýlek, přestěhuje se do Sovího lesa a vejce zaujme jeho místo. Je-li v krmítku **vejce
  nebo mládě**, o které se hráč stará, zůstane a nové vejce počká ve **skladu** (nikdy nevychladne). Oslava to řekne jednou větou.
- **Pohyb:** dospělý hýlek jde z krmítka do Sovího lesa („Poslat do Sovího lesa“) a zpátky tlačítkem **Do krmítka** na kartičce
  v lese (krmítko prázdné, nebo v něm dospělý – vymění se). Vejce ze skladu (i čekající mládě) jde do krmítka („Do krmítka“ ve
  skladu, výběr v prázdném krmítku); s dospělým v krmítku nejdřív do lesa, jako u hnízda. Krmítko je vidět (cedulka v Hnízdě,
  přejetí prstem, tečky, řádek na Dnes) jen tehdy, když v něm je tvor nebo vejce (od 1. 12. 2026); hýlek v lese se vrací tlačítkem
  Do krmítka v lese, Vánoční vejce ze skladu tlačítkem Do krmítka ve skladu.
- **Obrazovka Vánoční krmítko:** stejná jako Hnízdo (záhlaví, scéna s tvorem, potřeby, panely, Víc, Soví les), pozadí krmítka podle
  denní doby (soumrak a noc jsou úpravy denního obrázku). Hýlek je malý ptáček, jeho box má 85 % velikosti sovy. **Cedulka vpravo
  nahoře na scéně**: v Hnízdě „Krmítko“ (s obrázkem hýlka, zlatá tečka, když tam dnes něco čeká), v krmítku „Hnízdo“. Přepnutí je
  **posun obrazovky do strany** (krmítko je vpravo od hnízda, 1,4 s, jen transform, klepnutí přeskočí, při „omezit pohyb“ hned);
  stejně krmítko ↔ Soví les. Přechod Hnízdo ↔ Soví les (kamera přes dub a lesní cestu) zůstal beze změny.
- **Řádek na Dnes** ukáže oba (obrázek sovičky a v rohu hýlka) a společný seznam péče („Co dnes potřebuje 2/8 · hnízdo i krmítko“);
  vede tam, kde dnes něco čeká (jen krmítko, nebo prázdné hnízdo → do krmítka).
- **Vánoční ozdoby 1. 12.–6. 1.** (pražský den, `isChristmas`): ve Vánočním krmítku **padá sníh** (od 30. 12. 2026 jinde ne, oddíl 200), v Hnízdě, v krmítku a v Sovím lese na větvích
  **blikají řetězy světýlek** (girlanda kolem dutiny dubu, po sloupcích a prkénku krmítka, pod policemi v lese). Jen vrstva přes
  obrázek (souřadnice v obrázku pozadí, drát je SVG, žárovky jsou tečky, sníh plátno), obrázky scén zůstávají stejné; animuje se jen
  transform a opacity, při „omezit pohyb“ vločky stojí a světýlka svítí bez blikání. Při přechodu do lesa ozdoby zůstanou jen
  v kopii výchozí obrazovky (vrstvy kamery je vynechají jako ostatní živé prostředí). Vývojář je umí zapnout i mimo Vánoce.
- **Synchronizace:** nové místo `krmitko` projde čištěním (`parse`) i sloučením (`merge`, `resolveNest` hlídá jednoho tvora
  v krmítku); kdyby ho starší verze aplikace uložila jako vejce ve skladu bez druhu, sloučení vrátí krmítko i hýlka (stejný čas
  přesunu). Nic se neztratí ani nezdvojí.
- **Tip Mudrlanta** „Vánoční krmítko“ jen o Vánocích a jen hráčům s Hnízdem.

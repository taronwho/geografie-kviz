## 75. Hádej, kde jsem: místa uvnitř jiných míst, město bez vzdálenosti a pohlednice s údaji (21. 12. 2026, platí od 22. 12.)

Přání hráče 21. 12. 2026 ke hře Hádej, kde jsem (oddíl 66): „Hádej kde jsem by měla být odpověď v katedrále sv. Víta v Praze, ne?“
a „Na kartě v odpovědi by mohlo být trošku víc údajů, aspoň počet obyvatel, vlajka Kazachstánu a znak města, ať to má výukovou
hodnotu“. Schéma se nemění, na server jde dál jen hodnota pro pořadí a QID hledaného místa.

- Logika: `hadej-kde.js` (`RULES_V2_FROM`, `rulesV2`, `partOf`, `isFound`, `feedback`, `kmTextNear`, `winningGuess`, `postcardFacts`,
  `armsOf`, `countryOf`). Obrazovky: `hadej-kde-ui.js` (`lastCardHtml`, `flagOf`, `badgesHtml`, `factsHtml`, `wireBadges`, `verdictHtml`).
- Data: nová krátká pole v `data/hadej-kde.json` ze `scripts/lib/hadej-kde-v2.mjs` (doplnění hotových dat:
  `WIKIDATA_USER_AGENT=quiz-data-builder/1.0 BUILD_CACHE=.cache/hadej node scripts/build-hadej-kde-v2.mjs`, nové sestavení přes
  `scripts/build-hadej.mjs` je volá samo). Wikidatům jdou jen veřejné dotazy SPARQL s obecným jménem klienta, nic o hráčích.
- Vzhled: `src/input.css`, oddíl Hádej (`hadej-badge`, `hadej-postcard-flag`, `hadej-postcard-arms`, `hadej-facts`, `hadej-fact`).
- Testy: `tests/hadej-kde-v2.test.js` (pravidla, zachování hádanek dne, údaje a HTML), prohlížeč `tests/e2e-hadej.test.js`.

### Kdy pravidla platí

Hádanky dne do 21. 12. 2026 už lidé hráli a jejich uložené zápisy se při otevření výsledku přehrávají (`doneRound`), proto se u nich
nic nemění: stejné hledané místo, stejné body, stejné pořadí dne. Nová pravidla platí (`rulesV2`):

- u hádanky dne od 22. 12. 2026 (`RULES_V2_FROM`),
- ve volné hře hned,
- v archivu denních her hned, i pro dny před 22. 12. (archiv je nová hra, nic se neukládá ani neposílá). Hledané místo archivu
  je vždy totéž jako u hádanky dne toho dne (`dailyRound`), mění se jen vyhodnocení tipů.

### a) Tip na celek je nalezení

Kaple svatého Václava leží v katedrále svatého Víta a ta na Pražském hradě. Od 22. 12. je tip na katedrálu i na Pražský hrad
nalezení (`isFound`): kolo skončí, razítko Nalezeno, body jako za správný tip, ve výsledku věta „Tip Katedrála svatého Víta
v Praze platí, jsem jeho součástí“ (`winningGuess`). Obráceně ne: hledá-li se katedrála, tip na kapli je jen blízký tip s kartou
„To místo leží ve mně.“

Vztah je v datech jako pole `in` (seznam QID celků z dat, i přes řetěz: kaple → katedrála → hrad). Zdroj:

- Wikidata P361 (část celku), P276 (umístění) a P706 (leží na útvaru), jen celky, které jsou ve hře a leží do 2 km (`CONTAINER_KM`),
  řetězem jen přes místa z dat (řetěz přes místa mimo data dával nesmysly, třeba brány Jeruzaléma na Chrámové hoře),
- jméno místa, když Wikidata vztah nemají: závorka s přesným jménem jiného místa („Kostel Všech svatých (Pražský hrad)“) nebo
  „v, ve, na“ a stejná slova jako jméno celku („v katedrále svatého Víta“), vždy jen při poloze do 1 km (`NAME_KM`). Obě
  hlášená místa Wikidata pokryla, jméno zatím nic navíc nepřidalo, zůstává jako pojistka pro nová data,
- města a státy celkem nejsou (ty mají vlastní karty, bod c), vzájemné vztahy (A v B i B v A) vypadnou.

Celků je 49 (41 hraných míst), například Starý královský palác, Daliborka, bazilika svatého Jiří a katedrála na Pražském hradě,
mostecké věže u Karlova mostu, chrámy v Kremlu, kaple svatého Jiří na hradě Windsor, Giottova zvonice u florentské katedrály.

### b) Součást známějšího celku se jako hledané místo nevybírá

Od hádanky dne 22. 12. 2026 (`dailyPool`) a ve volné hře hned (`practiceRound`) se nevybírá místo s `pa: 1`. Hádanky dne do 21. 12.
mají stejnou nabídku jako dřív, takže zůstanou stejné. První dotčený den je 22. 12. (místo kaple svatého Jiří ve Windsoru padne
Herkulova věž), dál se mění jen dny, které ještě nikdo nehrál.

`pa` má místo, které je součástí celku z dat, jenž má aspoň 1,5× víc článků ve Wikipediích (`PART_FAME`). Doslovné „součást
jiného místa nikdy“ by vyřadilo i místa, která lidé znají víc než jejich celek a která se dobře hádají: Socha Svobody (Liberty
Island), Big Ben (Westminsterský palác), šikmá věž v Pise (pisánská katedrála), katedrála svatého Víta (Pražský hrad), Sixtinská
kaple (Apoštolský palác). Ta zůstanou, a když se hledá třeba katedrála, tip na Pražský hrad platí podle bodu a). Vyřazeno je 23 hraných míst,
například kaple svatého Václava, Daliborka, bazilika svatého Jiří, Starý královský palác, Malostranská a Staroměstská mostecká
věž, Spasská věž, Uspenský a Archandělský chrám, Slavín, Giottova zvonice, Rotunda svatého Martina, zvonice svatého Marka a rozhledna na Pradědu.
V nabídce tipů zůstávají všechna (tip na ně dál funguje).

### c) Město s místem a blízké tipy

- **Tip na město, ve kterém hledané místo leží**: karta „Jsem v tomto městě.“ bez vzdálenosti (jako „Jsem uvnitř tohoto státu.“),
  pod tím „Tipni si místo v něm.“ (od 3. špatného tipu směr ze středu města). Štítek tipu „ve městě“.
- **Hledá se město a tip je místo v něm** (Karlův most u Prahy): „To místo leží ve mně.“, štítek „uvnitř“.
- **Tip blíž než 1 km**, který není celkem: „méně než 1 km“ a „Jsem úplně blízko.“ (dřív „10 km“). Do 10 km celé kilometry
  (3 km), dál zaokrouhlení jako dřív (`kmTextNear`). Počítadlo vzdálenosti na kartě běží až od 10 km.

Město místa (`cityQ` v `prepare`) dá nejdřív pole `c` (město ze jména v datech do 50 km, `CITY_NAME_KM`), jinak nové pole `ci`
z Wikidat (P131 řetězem, P276, P706): velké město (od 100 000 obyvatel) do 25 km, menší do 5 km (rozhledna na Pradědu není
ve Vrbně pod Pradědem), přírodní místa jen ve velkých městech. Pole `c` někdy obsahuje kraj nebo stát (Yorkshire, Kalifornie),
ty se nepočítají. Město má 996 hraných staveb a přírodních míst z 1 722.

### Pohlednice s údaji

Ve výsledku má pohlednice:

- **vlajku státu jako poštovní známku** v okénku na známku (vpravo nahoře na `pohlednice.webp`). Vlajka je ze stejného zdroje jako
  jinde v aplikaci (`look-flags.js`, shoda jména státu), u každého místa se státem,
- **znak města nebo státní znak jako nálepku** (mírně natočenou, s bílým okrajem) vlevo dole na fotce. Soubor z Wikidat (P94,
  přednost má SVG) jako pole `z` (dva znaky hashe cesty a jméno souboru na Commons, `armsOf`). Znak má 743 z 932 hraných měst
  a 191 ze 192 států. Stavby a příroda znak nemají,
- **razítka s údaji** pod pohlednicí: 2 až 4 krátké údaje (hodnota tučně, popisek malými písmeny), každé razítko jinou barvou
  a natočené, při skvělém výsledku dopadnou jedno po druhém (`hadej-facts-in`). Při „omezit pohyb“ se nehýbou.

Vlajka a znak jsou náhledy z Commons šířky 120 px (`commonsPhotoUrl`), při chybě se zkusí původní soubor, pak prvek zmizí
(`wireBadges`). Než se načtou, nejsou vidět, takže offline nebo bez Commons zůstane pohlednice jako dřív a razítka s údaji
zůstanou (jsou jen text). V tmavém režimu jsou vlajka a razítka mírně ztlumená.

Údaje podle druhu místa (`postcardFacts`, česká čísla s pevnou mezerou jako `H.num`):

| Druh | Údaje |
| --- | --- |
| stát | hlavní město, obyvatel, rozloha v km² |
| město | obyvatel, nadmořská výška v m n. m., založení nebo první zmínka (pole `yz`, Wikidata P1249) |
| stavba | rok vzniku, výška v m, město (jen dohledané `cityQ`) |
| hora | výška v m n. m. |
| jezero | rozloha, největší hloubka |
| ostrov | rozloha, obyvatel |
| přírodní místo | výška nebo nadmořská výška |

Má-li místo méně než 2 údaje, doplní se druh stavby (kaple, most) nebo přírodního místa a pak světadíl. Druh stavby je na pohlednici
už pod jménem, proto je jen výplní. Roky před naším letopočtem jako „300 př. n. l.“ (oddíl 125), rozloha pod 1 km² na setiny (Alcatraz 0,09 km²).
Hrané místo má vždy 2 nebo 3 údaje (1 733 míst 2, 1 113 míst 3). Almaty: 2 228 675 obyvatel, 893 m n. m., založení 1854, vlajka
Kazachstánu a znak Almaty. Kazachstán: hlavní město Astana, 20 139 914 obyvatel, rozloha 2 724 900 km², vlajka a státní znak.

### Opravy od hádanky 26. 12. 2026 (oddíl 111)

- Místo na hranici má na pohlednici všechny státy („hora, Nepál a Čína“) a jejich vlajky pod sebou v razítku (nejvýš pět).
- Malé ostrovy mají rozlohu v hektarech, nejistý rok stavby je jen století a sporné údaje razítko nemá.
- Tip na stejně pojmenované místo (stát Irsko a ostrov Irsko) je nalezení jako tip na celek.

### Data a velikost

Nová pole jsou krátká a jen u míst, kde dávají smysl: `in` (49 míst), `pa` (28, z toho 23 hraných), `ci` (546), `z` (934 měst
a států), `yz` (366 měst). Místa, polohy, úrovně a čísla do nápověd se nezměnila (`generated` zůstal 2026-12-20).
`data/hadej-kde.json` má 668 879 B místo 624 814 B (gzip 208 KB místo 193 KB). Wikidata se ukládají do `BUILD_CACHE`
(dotazy `hadej-kde-casti`, `hadej-kde-casti-clanky`, `hadej-kde-mesta`, `hadej-kde-znaky`, `hadej-kde-roky`).

## 134. Božská vejce: hotový návrh a připravená logika (27. 12. 2026, čeká na obrázky)

**Nahrazeno oddílem 139** (zadání uživatele 27. 12. 2026: božská vejce za pevné cíle). Tenhle návrh se nestaví.

Přání uživatele 27. 12. 2026: „Božská vejce prichystej ale zatím negeneruje obrázky“. Návrh s možnostmi je v oddíle 130.4, tady je vybraná podoba. **V aplikaci není nic vidět**: `nest-bozske.js` není v `index.html`, `sw.js` ani v nasazení a hlídá to test.

### Co hráč uvidí

1. **Hvězdný kruh**, prastarý kamenný kruh na hoře nad Sovím lesem. Uprostřed leží v kamenné míse spící vejce se sedmi prázdnými důlky.
2. **Sedm pečetí** se plní samy při běžném hraní, bez pořadí a bez termínu. Nic neubývá.

| Pečeť | Co stačí | Proč |
|---|---|---|
| Vědění | 20 dnů s deseti správnými odpověďmi | jádro hry |
| Péče | 20 dnů, kdy tvor dostal všechno, co potřeboval | Hnízdo |
| Odvahy | 10 dohraných her v Karetním duelu nebo Dobývání | výhra není potřeba, počítají se i hry s boty |
| Dne | 40 dohraných denních her | denní návyk |
| Učení | 8 nových věcí v záložce Učit se | |
| Obzoru | správná odpověď ve 12 z 16 témat | vyzkoušet i jiné téma |
| Cesty | 8 různých her | objevit, co hra umí |

3. **Vejce se probudí** a začne se živit světlem vědění. Každý den, kdy hráč aspoň jednou správně odpoví, se na skořápce rozsvítí jedna hvězda. Zahřívat ani krmit se nemusí, vynechaný den nic nebere.
4. **Po 21 hvězdách se vylíhne strážce.** Kdo to bude, určilo světlo, tedy témata, ze kterých hráč v těch dnech odpovídal nejvíc. Hráč to dopředu neví, hra mu jen ukazuje barvu světla. Další vejce dá vždy strážce, kterého ještě nemá, po čtvrtém cesta končí.

Kdo hraje každý den, má pečeti asi za šest týdnů a strážce asi za dva měsíce. Všechny čtyři nejdřív asi za osm měsíců.

### Co se zvažovalo a proč je to takhle

- **Čistý den není pečeť.** Je to překvapení, které záložka Dnes neukazuje (oddíl 77), pečeť by ho prozradila. Od 22. 12. ho navíc zvládli jen tři hráči, takže by většinu zastavil.
- **Pečeť péče nechce dospělého tvora.** Dospívání trvá 70 dní, kdo by zrovna neměl mládě, čekal by nejdéle na tohle.
- **Žádná šance se nemění** (`LEGEND_CHANCE`, `SUPER_FROM_RARE`, `SUPER_DAILY`): strážci nepadají, nejsou v žádném losování ani v balíčcích.
- **Burza, výměny a dary:** božské vejce ani strážce tam nejdou, jinak by si cestu šlo koupit. Mudrlant darovat umí skoro cokoliv, u božského vejce by to ale přeskočilo celou cestu. Doporučeno nechat jen v okně vývojáře.
- **Místo:** strážce bydlí v Hvězdném kruhu, nezabírá hnízdo. Vejce v Hvězdném kruhu nevadí jiným vejcím.
- **Album a Sbírka** o něm mlčí, dokud ho hráč nemá, jako u ostatních neobjevených tvorů.
- **Karta vejce** má vlastní stálý styl Nebeské. Neposílá se do losování stylů, šance stupňů zůstávají.
- **Kdo začne později,** nic nezmeškal. Zpětně se nepočítá nic, ani veteránům: každý začíná stejně.
- **Dvě zařízení:** všechno se počítá podle jedinečných klíčů, spojení je sjednocení. Id tvora `bozske-0` až `bozske-3` je stálé, takže nevzniknou dva.

Místo se v prvním návrhu jmenovalo Svatyně. Domov `svatyne` ale dostává Yatagarasu, proto Hvězdný kruh (`hvezdny-kruh`).

### Kdo jsou strážci (ověřeno 27. 12. 2026)

Čtyři strážci nebe ze staré čínské astronomie. Každému patří sedm lunárních domů, dohromady 28. Proto je pečetí sedm a hvězd třikrát sedm.

| Strážce | Strana, období, prvek | Hvězdy | Zajímavost do hry |
|---|---|---|---|
| Azurový drak | východ, jaro, dřevo | Spika, Antares | Azurový drak má na nebi Srdce i Roh. V domě Srdce září Antares, v domě Roh jasná Spika. |
| Rudý pták | jih, léto, oheň | Hydra, Pohár, Havran | V japonské hrobce Kitora hlídá Rudý pták jižní stěnu. Dochovali se tam všichni čtyři strážci pohromadě. |
| Bílý tygr | západ, podzim, kov | Plejády, Orionův pás | Tygr s drakem zdobí víko truhly z hrobky markýze I z Cengu, asi 433 př. n. l. Nese i jména všech 28 lunárních domů. |
| Černá želva | sever, zima, voda | Kozoroh, Vodnář, Pegas | Severní brána Zakázaného města se jmenovala po Černé želvě. Změnili to, protože název připomínal jméno císaře. |

- Zdroje: CSIRO (Co-learnium), japonská Agentura pro kulturní záležitosti a Nippon.com (Kitora), muzejní popis truhly a China Daily, National Geographic (brána), práce FF UK 2025 (česká jména).
- **Opatrně u Černé želvy:** v taoismu z ní vzniklo dodnes uctívané božstvo. Ve hře zůstane jen souhvězdím: bez jména božstva, bez chrámů a obětin a bez posměchu. Ze stejného důvodu se strážcům neříká bohové a slovo „božské“ je jen u vejce.
- Neověřeno: souvislosti s jinými stavbami a přesný rok přejmenování brány, proto v textech nejsou.

### V Karetním duelu: Nebeské prostředí

Strážce nemá kartu tvora. Dává kartu Prostředí: v balíčku nejvýš jedna, místo jedné ze šesti dalších karet. Platí pro oba hráče a pomáhá tomu, kdo zná odpověď. Všechny stojí 1 lucernu a mají stejné pravidlo při zahrání: **Když správně odpovíš, dober si 1 kartu.**

| Karta | Kdo na začátku tahu odpoví správně | Výhra balíčku |
|---|---|---|
| Jaro na východě | vyléčí všem svým tvorům 1 výdrž | 51,3 % |
| Léto na jihu | zraní nejsilnějšího tvora soupeře o 1 | 52,6 % |
| Podzim na západě | jeho nejsilnější tvor má do konce tahu +1 útok | 51,2 % |
| Zima na severu | jeho nejsilnější tvor má do jeho dalšího tahu první zásah o 1 menší | 51,6 % |

Změřeno skutečným motorem (`duel.js`, hladový bot, 16 000 her na řádek, přesnost asi ±0,4 %): balíček s kartou místo jedné náhodné další karty proti náhodnému balíčku, kontrola 50,0 %. Dnešní Prostředí vycházejí 47 až 53 %. Bez dobrání karty byly všechny čtyři slabé (o 1 až 3 body pod kontrolou), za 2 lucerny taky.

Pro oba hráče platí nejdřív u toho, kdo ji zahrál, a jen když v tom tahu odpověděl správně.

### Připraveno

- `nest-bozske.js`: pečeti, hvězdy, kdo se vylíhne, spojení dvou zařízení, čištění poškozených dat. Test `tests/nest-bozske.test.js`.
- Prompty a odhad kreditů: `docs/obrazky/124-bozska-vejce-prompty.md`.
- Čísla karet do duelu (tabulka výš).

### Zbývá, až budou obrázky

1. Údaje druhů v `nest.js` (`tier: 'bozsky'`, zajímavosti, oblíbené věci, hlas) a pole `boz` ve stavu Hnízda (`parse`, `merge`).
2. Obrazovka Hvězdného kruhu a okna Pečeť hotová, Vejce se probudilo, Vylíhnutí.
3. Události z her do `Nest.bozske.event` (správné odpovědi dne, denní hry, duel, Dobývání, Učení).
4. Karty v `duel-katalog.js`, `duel-texty.js` a v motoru na serveru, tedy nové schéma.
5. Kontroly podle `docs/NOVY-TVOR.md`.

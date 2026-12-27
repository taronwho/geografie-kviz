## 130. Návrhy k rozhodnutí: přehlednější péče, výchova a karta v duelu, božská vejce (27. 12. 2026, NEPOSTAVENO)

Uživatel 26. 12. 2026 chtěl návrhy, o kterých rozhodne sám: „Obecně v hnízdě navrhni, jestli by nešlo udělat líp to starání o tvora, ne nějaké zásadní změny, ale trochu to zpřehlednit“, „hráč by měl mít možnost ovlivňovat trochu, co jeho tvor bude mít na kartě do duelu“ (upřesnění: „myslel jsem schopnosti do hry, podle toho, jak se o něho bude starat“) a „koncept božských vajec“ (jiný režim, co se z nich líhne, role v duelu „jako prostředí a lsti“). Nic z tohoto oddílu není ve hře.

### 130.1 Péče: co je dnes nepřehledné

- Pod scénou je až osm záložek (Nakrmit, Vykoupat, Pohrát, Uspat, Napojit, Navíc, Léky, Posilovače) s písmem asi 9 px. Povinných je jen prvních pět.
- Odznak s číslem u Navíc vypadá jako další povinnost, přitom Navíc nic nezastaví. Výjimka je Úklid: po 20 dnech bez něj přijdou paraziti.
- Léky a Posilovače zabírají místo, i když je tvor zdravý a hráč žádný posilovač nemá.
- Pět potřeb jsou nejmíň dvě klepnutí na každou, tedy asi deset denně a u každého dalšího mláděte znovu.
- Z hlavní obrazovky není poznat, co péče přinesla. Která vlastnost dnes poroste, je jen v profilu.

### 130.2 Péče: návrhy

**Postaveno 27. 12. 2026 (oddíl 131):** z návrhu A záložky nahoře i dole a věta, co dnes poroste. Bez tlačítka Postarat se o vše a bez zmenšení scény (přání uživatele). B, C a D čekají.

**A. Zpřehlednění (doporučeno, pravidla hry beze změny)**
1. Pět větších dlaždic jen s povinnými potřebami.
2. Navíc jako řada malých tlačítek pod policí s nadpisem „Navíc, jen když chceš“ a odměnou v peříčkách. Posilovač jen, když nějaký hráč má. Lék jen při nemoci, zato výrazně nad dlaždicemi.
3. Tlačítko **Postarat se o vše**: udělá najednou všechno, co dnes chybí. Bere jen běžné věci od nejlevnější, vzácných se nedotkne. Co chybí v zásobě, řekne a nabídne koupi. Ruční péče i přetahování zůstávají, mazlení (Pouto) se tím nenahradí.
4. Věta nad dlaždicemi: „Dnes poroste Moudrost. Dospěje za 8 dní.“

Cena: scéna s tvorem je nižší asi o třetinu, tvor proto o něco menší. Schéma se nemění.

**B. Dlaždice po dvojicích:** Nakrmit a napojit, Vykoupat, Pohrát a uspat. Tři dlaždice místo pěti, uvnitř se dál počítá pět potřeb, takže se nemění nemoci, léky ani uložené hry.

**C. Přehled všech mláďat:** jedna obrazovka, na které je u každého hnízda vidět, co chybí, a jedno tlačítko pro všechny. Má smysl od druhého hnízda.

**D. Hráč volí, co dnes tvor trénuje:** dnes jiskra dne padne do Moudrosti, Odvahy nebo Hravosti podle toho, co hráč hrál, a skoro nikdo o tom neví. Hráč by si vlastnost vybral a hra by řekla, čím ji dnes získá. Je to základ pro 130.3.

### 130.3 Výchova určí, co karta v duelu umí

**Nahrazeno oddílem 135** (27. 12. 2026: uživatel chtěl ovlivňování jídlem a hraním během růstu).

**Zásada:** výchova nesmí dávat víc síly, jen jiný způsob hry. Už +1 výdrž všem tvorům znamená 84 % výher (85.5), takže odměna za pečlivější starání by duel rozbila. Nesmí ani trestat vynechaný den (oddíl 1).

**Jak:** dnes má každý tvor s ★★ a ★★★ stejný bonus za správnou odpověď (+1 a +2 výdrže). Místo toho by měl **styl** podle vlastností, které z výchovy získal. Schopnost druhu, útok, výdrž i cena zůstávají.

| Styl | Vlastnost | Bonus ★★ | Bonus ★★★ |
|---|---|---|---|
| Vytrvalý (dnešní stav) | Pouto | +1 výdrž | +2 výdrže |
| Bojovný | Odvaha | +1 útok do konce příštího tahu | +1 útok natrvalo |
| Rozvážný | Moudrost | tvůj hrdina +3 výdrže | +1 výdrž a tvůj hrdina +2 výdrže |
| Mazaný | Hravost | nejsilnější tvor soupeře má v příštím tahu o 1 menší útok | totéž natrvalo |

- Hvězdičky dál dává Pouto. Styl jde zvolit, když má tvor v té vlastnosti aspoň 3 pírka (★★) nebo 4 pírka (★★★). Součet pírek je nejvýš 16, takže žádný tvor nebude mít otevřené všechno.
- Hráč styl vybírá v profilu na záložce Duel a může ho kdykoli změnit, rozehrané hry se to netýká. Kdo nic nezvolí, má dnešní Vytrvalý. Nikdo o nic nepřijde, ani u starších dospělých.
- Styl jde s tvorem na Burzu i do výměny. Půjčené karty a karty ze Sbírky styl nemají, jako dnes nemají hvězdičky.

**Měření** skutečným motorem (`duel.js`, hladový bot, 4 000 až 6 000 her na řádek, oba 12 vlastních tvorů, soupeř má dnešní ★★★ +2 výdrže, přesnost asi ±1,5 %):

| Strana A místo +2 výdrží | Výhra A |
|---|---|
| kontrola: +2 výdrže | 50,0 % |
| Bojovný ★★★ u všech | 47,3 % |
| Rozvážný ★★★ u všech | 50,4 % |
| Mazaný ★★★ u všech | 46,2 % |
| náhodný styl u každého tvora | 48,5 % |
| Bojovný levným tvorům, Vytrvalý dražším (chytrá volba) | 51,3 % |
| Bojovný dražším, Vytrvalý levným | 45,2 % |

Bonusy ★★ proti stejnému soupeři: +1 výdrž 35,4 %, +1 útok do konce příštího tahu 37,4 %, hrdina +3 výdrže 37,5 %, −1 útok nejsilnějšímu na tah 35,6 %. Všechny čtyři jsou tedy stejně silné. Dobrání karty je slabší (23,5 %, jako ★★★ by nestačilo ani s hrdinou +2, 35,1 %).

**Co neudělat:**
- Denní forma (dnes nakrmený tvor je v duelu silnější): trestala by vynechaný den a nutila k péči před každou hrou.
- Dvě vlastní schopnosti na výběr u každého druhu: 97 druhů krát dvě, to nejde vyvážit ani se v tom vyznat.
- Víc útoku nebo výdrže za péči: vyhrával by ten, kdo hraje déle.

**Co by to znamenalo:** nové pole u tvora, nový motor duelu na serveru (tedy nové schéma), řádek na kartě, volba v profilu, boti se styly, nové měření s boty všech úrovní.

### 130.4 Božská vejce

**Vybraná podoba je v oddíle 134** (místo Svatyně pod hvězdami Hvězdný kruh).

**Zásady:** nepadají náhodou, takže se nemění žádná šance (`LEGEND_CHANCE` a ostatní) a nikoho nemine smůlou. Žádný termín, žádná ztráta za vynechaný den. Nejsou na Burze. Oblý tvar a nic přes obrys jako u všech vajec.

**Jak se k nim dostat**
- **A. Cesta sedmi pečetí (doporučeno):** v nové Svatyni pod hvězdami leží spící kamenné vejce. Probudí ho sedm pečetí, každá za jinou část hry (správné odpovědi, vychovaný tvor, dohrané duely nebo Dobývání, denní hry, Učení, odpovědi z deseti různých témat, čisté dny). Pečeti se plní samy, bez pořadí a termínu. Kdo hraje každý den, má hotovo asi za dva měsíce.
- **B. Velmi vzácný nález:** pár procent legendárních vajec. Většina hráčů by ho nikdy neviděla.
- **C. Společně:** všichni hráči plní jeden cíl za měsíc a pak ho dostane každý, kdo přispěl. Hezké jako svátek jednou za rok, chce to server a dost hráčů.

**Jiný režim:** božské vejce se nezahřívá, živí se světlem vědění. Každý den, kdy hráč aspoň jednou odpoví správně, se na skořápce rozsvítí jedna hvězda. Po 21 hvězdách je souhvězdí celé a vejce se vylíhne. Ve dne září zlatě, v noci na něm vystoupí souhvězdí. Barva světla se mění podle toho, z jakých témat hráč odpovídá, a **tím hráč sám rozhodne, kdo se vylíhne**, aniž by to dopředu věděl. Další vejce dá vždy bytost, kterou hráč ještě nemá.

**Kdo se líhne:** strážci a posvátná zvířata ze starých bájí, ne bohové dnešních náboženství. První sada, doporučeno **čtyři nebeští strážci** z čínské báje (světové strany, roční období a skutečná souhvězdí):

| Strážce | Strana a období | Témata, která ho přivolají | Vejce |
|---|---|---|---|
| Azurový drak | východ, jaro | příroda a věda | jarní zeleň a tyrkys, větve se světélky |
| Rudý pták | jih, léto | umění, hudba, literatura, film | červánky a zlato, malované plameny uvnitř obrysu |
| Bílý tygr | západ, podzim | sport, jídlo, technika | stříbro a perleť, tmavé pruhy jako noční řeka |
| Černá želva s hadem | sever, zima | zeměpis, vlajky, historie, mytologie | hluboká modř, polární záře a led |

Další sady: Egypt (Bastet, skarab Cheprer se sluncem, sfinga), sever (osminohý Sleipnir, dvojčata Hugin a Munin), Řecko (Pegas, štěně Kerbera, zlatý beran), slovanské pohádky (Ohnivák, Raroh, Zlatohřívák).

**V duelu: Nebeské prostředí (doporučeno)**. Bytost by jako obyčejný tvor byla buď slabá, a tedy k smíchu, nebo by rozhodovala hry. Proto dá kartu Prostředí: nejvýš jednu v balíčku místo jedné ze šesti dalších karet, platí pro oba hráče a odměňuje toho, kdo zná odpověď. Síla jako u jiných Prostředí (cíl 50 až 52 % výher), navíc jen velký příchod.

| Karta | Účinek (návrh, čísla určí měření) |
|---|---|
| Jaro na východě | Kdo odpoví správně, vyléčí na začátku tahu svým tvorům 1. |
| Léto na jihu | Kdo odpoví správně, zraní nejsilnějšího tvora soupeře o 1. |
| Podzim na západě | Kdo odpoví správně, má u prvního útoku v tahu +1. |
| Zima na severu | Kdo odpoví správně, má do svého dalšího tahu první zásah o 1 menší. |

Lsti se hodí pro druhou sadu se šibaly (Hugin a Munin: „Když soupeř odpoví správně, uvidíš jeho ruku.“). Jednorázové posílení (boost) nedoporučeno: rozhodlo by hru kartou, kterou soupeř nemůže mít.

**Cena obrázků:** Lochneska a jednorožec stáli dohromady asi 0,75 $ (27 obrázků i s vejci). Čtyři strážci, Svatyně a čtyři karty asi 2 $, zkouška s jedním strážcem asi 0,5 $. Bez výslovného souhlasu uživatele se nic negeneruje.

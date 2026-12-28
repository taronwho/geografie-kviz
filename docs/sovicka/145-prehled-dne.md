## 145. Přehled dne a obrázek 9 : 16 ke sdílení (27. 12. 2026)

Přání uživatele 27. 12. 2026: „Šlo by udělat nějaký kompletní přehled po dohrání všech her, po vyčištění, že by tam šlo sdílet obrázek asi ve
formátu 9:16, kde by bylo hezky vidět jak kterou hru hráč ten den zahrál a jak si vedl ve srovnání s ostatními?“

### Kde je

Na záložce Dnes, až když jsou dohrané všechny počítané hry dne: tlačítka Přehled dne a Sdílet obrázek v jednom zlatém panelu
(Dnes máš všechno hotové, po oslavě Čistý den), pod zprávou od sovy samostatná dvojice. Sdílet obrázek otevře rovnou náhled
s tlačítky Uložit a Sdílet, bez okna Přehled dne pod ním (přání hráče 27. 12. 2026). Dřív se neukazuje a podmínky Čistého dne nikde
neprozradí.

### Okno Přehled dne

- Vzhled jako obrázek ke sdílení (hráč 27. 12. 2026: „A ten přehled je škaredý celkem“): nahoře scéna hráčova Hnízda podle denní doby s jeho
  tvorem a Mudrlantem v nasazeném obleku, na ní nadpis a medaile, pod ní list s řádky. Výška scény a řádků se počítá z výšky displeje a počtu her,
  takže se okno vždy vejde bez posouvání.
- Nadpis: Zlatý den (aspoň tři první místa), Den na stupních vítězů (aspoň jedno místo mezi prvními třemi), jinak Všechno dohráno. Nad ním počet her,
  pod ním počty medailí.
- Řádek pro každou dohranou hru v pořadí záložky Dnes: obrázek, název, pod ním kresba výsledku (čtverečky odpovědí, nápovědy,
  lišta, články řetězu), výsledek („uhodnuto“ a „s 3. nápovědou“) a místo mezi hráči. Řádek na stupních vítězů má barvu medaile. Čtečka dostane
  výsledek celou větou.
- Srovnání: místo a počet hráčů (Kvíz dne, Víkendový kvíz, Tajemná otázka, Řetězovka, Řazení, Skládačka, Váhy, obě hádanky), u Bosse týdne
  a neuhodnuté Tajemné otázky kolik hráčů to zvládlo (oddíl 153). Dnešní otázky a Půlnoční výzva pořadí nemají („bez pořadí“). Medaile je za první tři místa, nikdy za poslední.
- Bez přihlášení jen vlastní výsledky a řádek Přihlásit se. Pořadí jedné hry se čeká nejvýš 7 s, spadlé zůstane „bez pořadí“, do minuty se server
  znovu neptá. Žádná změna schématu, volají se stejné funkce jako ve výsledcích her.
- V okně ani na obrázku nejsou odpovědi ani jména jiných hráčů.

### Obrázek ke sdílení

1080 × 1920 (příběhy). Nahoře scéna hráčova Hnízda podle denní doby s jeho tvorem a Mudrlantem v nasazeném obleku, pod ní list s medailemi a řádky:
kresba výsledku (čtverečky odpovědí, špatná dutá, malované články řetězu, nápovědy, lišta, u Vah čím plnější, tím blíž rovnováze), výsledek slovy, místo a lišta, kde v poli hráčů
stojím. Bez Hnízda jen Mudrlant, bez pořadí se výsledky zarovnají ke kraji. Náhled má tlačítka Uložit a Sdílet (systémové sdílení, jinak stažení).
Kreslí se jen z hotových obrázků, nic se negeneruje.

### Soubory a testy

`prehled-dne.js` (řádky, medaile, texty), `prehled-dne-ui.js` (okno, pořadí ze serveru, náhled, vstup na Dnes), `share-card-den.js` (kresba, část
`share-card.js`, druh `den`), data z her dává `prehledSources` v `app.js`, `chain.js` a `weekend-quiz-ui.js` mají kvůli tomu `dayView`. Testy:
`tests/prehled-dne.test.js`, `tests/e2e-prehled-dne.test.js`.

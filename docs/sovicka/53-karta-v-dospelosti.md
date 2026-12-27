## 53. Karta v dospělosti u dárku od Mudrlanta (14. 12. 2026, blok 72, schéma 72)

Přání správce: u dárku od Mudrlanta jde vybrat barvu dospělého (blok 70), stejně tak má jít vybrat i sběratelskou kartu, kterou
tvor dostane, až dospěje.

- **Okno Mudrlanta** (Dárek, Burza, Upravit i přidávání do Balíčku věcí): u **Vejce** a **Mladý** je dole rámeček **Až tvor dospěje**
  s dlaždicemi **Barva** a **Karta** (od 24. 12. 2026 `nest-mudrlant-vyber-ui.js`, oddíl [34b](34b-mudrlant.md), dřív rozbalovací
  nabídka). Klepnutí na Karta otevře výběr **Karta v dospělosti**: první je **Náhodná** (nic se nezapíše, v dospělosti se losuje jako
  dřív), pak všechny styly karet tvorů po vzácnostech jako skutečné karty toho tvora v barvě, kterou bude mít, s hledáním. Vybraná karta
  je nahoře velká a klepnutím se zvětší a otáčí. Styl karty na druhu nezávisí, takže jde vybrat i u vejce bez druhu (na kartách je
  zástupná sova a věta to řekne). Dospělý tvor výběr nemá, kartu už má. Mladý tvor má zvlášť i **Kartu hned** (styl, který má už teď),
  to je jiná věc než karta v dospělosti.
- **Póza** té karty jde vybrat zvlášť, viz oddíl [143](143-poza-karty-v-dospelosti.md).
- **Obsah** (`nest-mudrlant.js`): styl leží v `c.dk` (`mudrlantBuild` pole formuláře `dk`, `mudrlantForm` ho při Upravit
  předvyplní, `mudrlantItem` ze zkušebního Hnízda ho u vejce a mladého nechá, u dospělého zahodí). Projde i na Burze od Mudrlanta
  a u vejce i mladého tvora v Balíčku věcí. Výměny a Burza hráčů tvora berou z účtu, karta v dospělosti jde s vejcem dál.
- **Uložení** (`nest.js`): `parse` nechá `dk` jen jako platný styl karty tvora (`Cards.isCardStyle`, ne styl karty vejce) a jen
  dokud karta dospělosti (los `d` či `g`) nepadla. Sloučení dvou zařízení vezme `dk` z kteréhokoli z nich. `Nest.presetCard(c)`
  vrátí vybraný styl (i ze surového obsahu dárku), jinak ''.
- **Dospělost** (`nest-karty.js rollCard`): místo losu `d` (nebo dodatečného `g`, když tvor dospěl dřív na jiném zařízení) padne
  vybraná karta `{ k, d, s, t, u: 1 }`, nasadí se a `dk` zmizí. Hráč ji odhalí otočením jako každou kartu. Odhalení vypadá stejně
  jako u losu (šance té vzácnosti), že ji vybral Mudrlant, nikde nestojí (přání hráče 15. 12. 2026). Tichá zpráva pro první karty po vydání (`revealCards`) ji nikdy nespolkne. Druhý los za milník
  zůstává náhodný.
- **Pojistka losů** (`Cards.pityOf`): karta s `u: 1` není los, do pojistky ani do počtu losů se nepočítá (luxusní karta od
  Mudrlanta nezkrátí čekání na Vzácnou). `Cards.clean` příznak `u` nechá.
- **Hráči se karta neprozradí** dřív než v dospělosti (stejně jako barva dospělého): okno rozbalení, řádek dárku, název nabídky na
  Burze ani Historie ji neukážou. Uvidí ji jen správce v dlaždici skládačky.
- **Server** (`supabase/schema.sql` blok 72, `nest_admin_item`): klíč `dk` (text) u `egg` a `mlady`; ověří ho `nest_admin_style`
  jako styl karty tvora. U dospělého ho odmítne („Kartu v dospělosti (dk) jde dát jen vejci a mladému tvorovi.“), neznámý styl
  taky. Aktualizace `supabase/aktualizace-71-na-72.sql`.
- **Testy**: `tests/nest-mudrlant.test.js` (skládačka, Upravit, dárek, karta místo losu i v dodatečném losu, sloučení, mladý tvor
  s Kartou tvora i kartou v dospělosti, pojistka), `tests/sql-nest-mudrlant.test.js` (blok 72) a `tests/e2e-nest-mudrlant.test.js`
  (výběr Karta v dospělosti, zvětšení, obsah dárku, Burza, vejce v Balíčku, 360 × 640).

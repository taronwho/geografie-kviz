## 53. Karta v dospělosti u dárku od Mudrlanta (14. 12. 2026, blok 72, schéma 72)

Přání správce: u dárku od Mudrlanta jde vybrat barvu dospělého (blok 70), stejně tak má jít vybrat i sběratelskou kartu, kterou
tvor dostane, až dospěje.

- **Okno Mudrlanta** (Dárek i Burza, `nest-mudrlant-ui.js`): u **Vejce** a **Mladý** výběr **Karta v dospělosti**. První je
  **náhodná** (nic se nezapíše, v dospělosti se losuje jako dřív), pak všechny styly karet tvorů po vzácnostech. Styl karty na
  druhu nezávisí, takže jde vybrat i u vejce bez druhu. U vejce stojí v řádku vedle druhu či barvy dospělého („Karta: Zlato“);
  sama v řádku, a u mladého vždy, přes celou šířku („Karta v dospělosti: Zlato“). Vejce v **Balíčku** výběr nemá (záložka Vejce
  v Balíčku na Burze by se s třetím řádkem polí na 360 × 640 nevešla) a karta vybraná u dárku Vejce do Balíčku nepřejde. Dospělý tvor výběr nemá (kartu už má, vybírá se mu Karta tvora jako dřív). Mladý tvor má dál
  i **Kartu tvora** (styl, který má hned); to je jiná věc než karta v dospělosti.
- **Obsah** (`nest-mudrlant.js`): styl leží v `c.dk` (`mudrlantBuild` pole formuláře `dk`, `mudrlantForm` ho při Upravit
  předvyplní, `mudrlantItem` ze zkušebního Hnízda ho u vejce a mladého nechá, u dospělého zahodí). Projde i na Burze od Mudrlanta
  (server by ho přijal i u vejce v Balíčku, vejce ověří stejná kontrola). Výměny a Burza hráčů tvora berou z účtu, karta v dospělosti jde s vejcem dál.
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
  Burze ani Historie ji neukážou. Krátce ji uvidí jen správce v náhledu skládačky („Vejce · Super vzácné · vylíhne se Dráček
  · v dospělosti Mechová, karta Zlato“).
- **Server** (`supabase/schema.sql` blok 72, `nest_admin_item`): klíč `dk` (text) u `egg` a `mlady`; ověří ho `nest_admin_style`
  jako styl karty tvora. U dospělého ho odmítne („Kartu v dospělosti (dk) jde dát jen vejci a mladému tvorovi.“), neznámý styl
  taky. Aktualizace `supabase/aktualizace-71-na-72.sql`.
- **Testy**: `tests/nest-mudrlant.test.js` (skládačka, Upravit, dárek, karta místo losu i v dodatečném losu, sloučení, mladý tvor
  s Kartou tvora i kartou v dospělosti, pojistka), `tests/sql-nest-mudrlant.test.js` (blok 72) a `tests/e2e-nest-mudrlant.test.js`
  (výběr Karta v dospělosti, náhled, obsah dárku, Burza se třemi řádky polí, Balíček bez výběru, 360 × 640).

## 18. Opravy a přání hráče, večer 30. 11. 2026

- **Péče přetažením** (`careDrag`, rozšíření léku přetažením; okna péče a lišta nemoci od oddílu 20 nahrazené kartami inventáře): v okně Nakrmit, Vykoupat, Pohrát, Uspat i Zahřát jde každou věc
  chytit za obrázek (úchyt s měkkým světlem) a pustit na tvora; urychlovač (vitamíny, teplý kámen) stejně ze Zásoby. Při tažení se
  okno skoro zprůhlední a nepřekáží, kolem tvora svítí záře; puštění nad tvorem okno zavře a udělá totéž co klepnutí (stejná
  animace péče, peříčko, odškrtnutí), mimo tvora se věc s překmitem vrátí a okno se zase ukáže. Klepnutí na řádek funguje dál.
- **Stěhování přetažením v Sovím lese** (`perchDrag`): tvora jde chytit prstem či myší a táhnout; po kousku pohybu se zapne
  stěhování (volné větve svítí kroužky, obsazené ukážou výměnu), větev pod kopií se rozzáří. Puštění zavolá `movePerch` (let
  z místa puštění, výměna, uložení), netrefa tvora vrátí. Chvíli u levého či pravého kraje voliéry = sousední stránka (i prázdná
  navíc). Klepnutí dál otevře kartičku, Přestěhovat v okně zůstává. Při „omezit pohyb“ se kopie jen prolne.
- **Stránky lesa**: posouvá se celý obraz voliéry (oddíl 17).
- **Hlášky tvorů** (`PET_CALLS`, `petCall`): „Hú!“ říkají jen sovy; každý další tvor má 4 vlastní krátké hlášky (dráček „Fff!“,
  robot „Píp-píp!“, slepice „Kokoko!“, hýlek „Tý-tý!“…), zvuk houkání jen u sov. „Hmpf!“, „Hepčí!“ a „Chrr…“ jsou společné.
- **Žádné spoilery ve vejci**: popis super vejce (`SUPER_EGGS[…].hint`, `eggHint`) mluví jen o vejci („Studené a ojíněné.“), nikdy
  o tvorovi; ani tip Vánoční krmítko neprozradí, co se vylíhne.
- **Vejce bez děr**: vyříznutí super vajec (`scripts/hnizdo-art.py` `egg_cutout`) vyplní každé uzavřené průhledné místo uvnitř
  obrysu (šedé kamínky Vejce s otisky, tečky Vánočního vejce, šrouby kovového vejce), skořápky pro líhnutí taky.
- **Fénix sedí** (`SPECIES.fenix.sink`, `sinkOf`, `.hn-sink-*`): od fáze 3 má fénix nohy asi v 70 % obrázku a pod nimi dlouhý ocas,
  takže se vznášel. Ve scéně (hnízdo, Soví les) se obrázek posune o 17–20 % boxu dolů: nohy stojí na mechu či bidýlku, ocas leží
  přes okraj; efekty u hlavy se posunou s ním.
- **Tipy Mudrlanta**: Péče přetažením a Stěhování prstem.
- **Dvojité klepnutí v Sovím lese** (přání hráče 20. 12. 2026, `nest-owl` v `nest-ui.js`): profil tvora se otevře až po krátké
  pauze (`OWL_DOUBLE_TAP`, 320 ms). Dvojité a další rychlé klepnutí profil neotevře, tvor jen poskočí a reaguje jako při hlazení
  v hnízdě. Jedno klepnutí profil otevře jako dřív.

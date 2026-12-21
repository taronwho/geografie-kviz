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
- **Tvorové se nevznášejí** (přání hráče 21. 12. 2026, tukan v pralese visel asi 35 px nad mechem): obrázek tvora je zarovnaný
  spodkem neprůhledné části na řádek 460 z 512, takže komu visí ocas pod nohy, ten stál na ocasu a nohy byly ve vzduchu.
  Pravidlo: `sink` fáze = (460 − spodek nižší nohy v `hnizdo-<druh>-<fáze>.webp`) / 512, zaokrouhleno na procenta, pod 2 % se
  nepočítá (barvy, výrazy a křídla mají stejný rámec). Změřeno na kontaktních arších všech druhů a fází: tukan 10/10/10/13 %
  (fáze 2–5), kolibřík 6/6/11/14/11 % (1–5), ara 6/7/7 % (3–5), ledňáček 5/3/4/2 % (2–5), sýkora 3/2/3 % (1, 4, 5), kos
  a vrabec 4/5/3 % (2, 4, 5), vlaštovka 4 % a puštík bělavý 3 % (fáze 4). Ostatní druhy (sovy, kakadu, plameňák, bájní tvorové
  s ocasem na zemi) mají nohy na spodku obrázku. Fénix zůstává 17/19/20 %. Každá hodnota má třídu `.hn-sink-<n>` v `src/input.css`
  (hlídá `tests/nest.test.js`). Nový tvor s ocasem pod nohama dostane `sink` stejně.
- **Tipy Mudrlanta**: Péče přetažením a Stěhování prstem.
- **Dvojité klepnutí v Sovím lese** (přání hráče 20. 12. 2026, `nest-owl` v `nest-ui.js`): profil tvora se otevře až po krátké
  pauze (`OWL_DOUBLE_TAP`, 320 ms). Dvojité a další rychlé klepnutí profil neotevře, tvor jen poskočí a reaguje jako při hlazení
  v hnízdě. Jedno klepnutí profil otevře jako dřív.

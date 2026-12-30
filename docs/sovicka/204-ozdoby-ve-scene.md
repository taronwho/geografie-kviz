## 204. Ozdoby jako součást hnízda (30. 12. 2026)

Hráč: ozdoby „jsou jako pěst na oko, prostě jenom tak jak nějaký nálepky na obrazovce“, rozmístění „chce dobře promyslet, aby to dávalo
smysl“, některé se mohou „pohybovat ve vánku“ a po klepnutí se mají „rozkývat“.

- **Podoba do scény** `icons/hnizdo/scena-<id>.webp` (skript `scripts/ozdoby-scena.py`, oddíl obrázků 151): bez světlého okraje,
  s tenčím obrysem, světlem shora a stínem. Tržnice, okno Výzdoba a Zásoba mají dál `predmet-<id>.webp`.
- **Místa** `nest-ozdoby-mista.js` `MISTA`: každé hnízdo a každý domov podle toho, co na jeho obrázku opravdu je. `h` = hřebík na kmeni,
  trámu nebo stěně, `s` = dřevěná hůl zapíchnutá do země tam, kde není na co pověsit (louka, břeh, písek), `z` = pata věci na zemi,
  `r` = řetěz přes dutinu od kraje ke kraji. V trávě a mechu má věc u paty trs, jinde (`HOLE`) jen stín. Skála má vlastní místa.
- **Světlo** podle denní doby (`data-light`), lucernička a lampion v noci svítí.
- **Vánek**: třináctivteřinový cyklus s klidem, poryvem a dozvukem. Visící věci se kývou kolem hřebíku, řetěz se vlní, levandule se kloní
  nad květináčem, vrtulka větrníku se točí. Při „omezit pohyb“ vše stojí.
- **Klepnutí** (`klepni`): visící se rozhoupe, řetěz zavlní, větrník roztočí, věci na zemi se zakymácejí. Tlačítko tvora sahá přes kraje
  scény, proto `pripoj` pozná klepnutí mimo tvora a předá ho ozdobě pod prstem.
- **Fotka** bere stejné vrstvy ze scény, pootočenou ozdobu nakreslí rovně.

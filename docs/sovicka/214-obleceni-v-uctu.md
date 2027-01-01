## 214. Mudrlant vypadá na všech zařízeních stejně (1. 1. 2027)

Přání uživatele 1. 1. 2027. Dřív se oblečení Mudrlanta pamatovalo v každém telefonu zvlášť. Nové zařízení si ho vzalo z profilu jen tehdy, když měl hráč Mudrlanta jako profilový obrázek a na zařízení zatím nic oblečeného.

- **Co se sdílí:** talár, jeho vlastní barva a doplňky (hlava, obličej, krk, ruka) i s barvou a vlajkou. Barevný motiv zůstává každému zařízení zvlášť, rámeček, titul a póza jdou do účtu dál přes profil.
- **Pravidlo:** platí poslední volba. Oblékne se celá, kousky z různých zařízení se nemíchají. Svléknutí všeho je taky volba.
- **Kde:** modul `look-ucet.js`, klíč `mudrlant.lookUcet` (`{ at, robe, robeColor, acc }`, při střídání účtů jde s účtem), část `obleceni` dokumentu postupu v účtu (`bonus-sync.js`). Databáze se nemění.
- **Čas volby** je vždy větší než u předchozí známé, takže zařízení s hodinami pozadu nezůstane přehlasované. Při shodě vyberou obě zařízení totéž.
- **Dosavadní hráči:** oblečení z doby před touhle úpravou má čas jen 1 + počet kousků. Ze dvou různě oblečených zařízení platí bohatší a každá nová volba je hned přebije. Mudrlant bez ničeho na sobě se neposílá.
- **Zamčené věci:** než do nového zařízení dorazí úroveň a odměny účtu, ukáže se jen to, co už je odemčené. Uložená volba zůstane celá a doplní se.
- **Zkouška vývojáře** se do účtu neposílá.

Testy: `tests/look-ucet.test.js`.

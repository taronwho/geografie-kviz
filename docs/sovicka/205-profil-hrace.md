## 205. Profil hráče: jméno obrázku, vlastní výsledky a vzájemné výhry (30. 12. 2026)

Přání uživatele: jména profilových obrázků mají být vidět, i v profilu hráče, a profil potřebuje přehlednější uspořádání.

### Nastavení → Profil
- Pod mřížkou obrázků stojí jméno vybraného obrázku (`data-picture-name`).
- Klepnutí na zamčený obrázek ukáže na stejném místě jeho jméno a jak se získá. Dřív byl text až pod tlačítkem Uložit, teď tam zůstává jen pro čtečky.

### Okno Profil hráče (`profil-hrace-ui.js`, data a klepnutí `app.js` `openPlayerProfile`)
- **Hlavička:** větší obrázek se jménem postavičky, přezdívka, titul, přátelství a poslední aktivita, vpravo nabídka ⋯.
- **Výsledky hráče:** ligy, počet výzev, kolik má správně, nejlepší výzva a sázky. Jsou to jeho čísla proti všem.
- **Vaše zápasy:** vlevo výhry přihlášeného hráče, vpravo výhry druhého, řádek za Výzvy a za Karetní duel, remízy pod názvem hry. Pod tím poslední reakce.
- **Odebrat z přátel** je v nabídce ⋯. Přidat, Žádost odeslána a Přijmout zůstávají vidět.
- Doplňky se čekají společně se statistikami (nejvýš půl vteřiny navíc), aby okno po otevření neposkakovalo.

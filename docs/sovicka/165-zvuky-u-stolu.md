## 165. Zvuky Karetního duelu: papírové karty u stolu (29. 12. 2026)

Přání uživatele 29. 12. 2026: „Rád bych, aby to celkově budilo dojem, jako by hráči skutečně seděli u stolu a jakmile se něco děje
s kartami, aby to mělo správné takové papírové kartové zvuky. Samozřejmě dodělej i vše ostatní.“ Do té doby měl duel ze souborů jen osm zvuků
(oddíl 96), zbytek hrály tóny ze `sound.js`.

### Zásady

- Každý pohyb karty má zvuk papírové karty. Kouzlo, zásah a nálada místa jdou až pod něj a jsou tišší.
- Zvuky jsou blízké, suché a krátké. Hráčovy karty zní zblízka, soupeřovy z druhé strany stolu: 60 % hlasitosti a bez výšek nad 2,8 kHz
  (`FAR` ve `zvuky.js`, volání `Sound.play(jméno, { far: true })`).
- Zvuk zní ve chvíli, kdy se karta oddělí, dosedne nebo narazí. U letu karty to hlídá `touch` v `duel-efekty-ui.js` (`flight`),
  dopad se pouští 35 ms před koncem letu.
- Časté zvuky mají dvě až tři podoby a výška se pokaždé o kousek liší. Stejná podoba nezazní dvakrát po sobě.
- Naráz hrají nejvýš tři zvuky. Slabší se ztiší za 60 ms, neusekne se (`YIELD`). Pořadí důležitosti: výsledek a odpověď, zásah, porážka
  a líhnutí, dopad, výpad a změna tahu, líznutí a kouzla, nakonec lucerna, nálada Prostředí a listování.
- Jeden krok hry zahraje nejvýš dva efekty (`soundsOf` v `duel-pohyb-ui.js`): zásah hrdiny, zásah, štít, pak jed, spánek, léčení, posílení.
- Žádná smyčka na pozadí. Přepínač Zvuky vypne všechno, nic se pak ani nestahuje.

### Co kde zní (53 zvuků, 72 souborů)

| část | zvuky |
|---|---|
| Karty | `duel-michani` rozdání, `duel-lizni` každá líznutá karta, `duel-zvedni`, `duel-zpet` a `duel-prejeti` ruka, `duel-dopad` položení, `duel-lest` Lest rubem nahoru, `duel-otoc` soupeř ukáže kartu, `duel-vymena`, `duel-utok` výpad, `duel-zasah` náraz, `duel-zasah-velky` od 5 výdrží, `duel-porazeny` karta na hromádku, `duel-vyber` sestavování balíčku |
| Lucerny a tahy | `duel-lucerna`, `duel-lucerna-pryc`, `duel-muj-tah`, `duel-souper-tah` |
| Zásahy a kouzla | `duel-hrdina`, `duel-stit` praskne, `duel-odraz` vydrží, `duel-leceni`, `duel-posila`, `duel-jed`, `duel-spanek`, `duel-pomucka`, `duel-vichrice`, `duel-lest-odhal` |
| Prostředí | `duel-louka`, `duel-jezirko`, `duel-prales`, `duel-zidka`, `duel-dub`, `duel-skala`, `duel-kra`, `duel-sopka` (jméno = id karty) |
| Vejce a legenda | `duel-prasklina`, `duel-lihnuti`, `duel-lihnuti-vzacne` (super vzácný a legendární), `duel-rozbite`, `duel-legenda` navíc k dopadu |
| Konec a soupeř | `duel-vyhra`, `duel-prohra`, `duel-remiza`, `duel-odmena`, `duel-nalezeno`, `duel-odveta`, `duel-rada`, `duel-nejde` |
| Otázky | `kviz-spravne`, `kviz-spatne`, `kviz-odpocet` posledních pět vteřin, `kviz-konec` |

- **Bez zvuku schválně:** konec posílení po tahu (jen číslo), posílení, které přinese Prostředí, okna a tlačítka.
- **Otázky v ostatních kvízech** hrají dál tóny. Zapnou se jedním slovem: `QUIZ_FILES = true` v `sound.js`.
- Rozdání před hrou má novou drobnou animaci: karty v okně výměny přijdou jedna po druhé, každá se zvukem líznutí (`deal` v `duel-ui.js`).

### Odkud zvuky jsou

- Přesný seznam (nahrávka, autor, adresa, licence, z čeho se který zvuk skládá) je v `zvuky/zdroje-duel.json`, hlídá ho `tests/zvuky.test.js`.
- **Skutečné nahrávky, všechny CC0 1.0** (volné i pro prodávanou hru, autor se uvádět nemusí): karty z Casino Audio od Kenney (sada karet na
  stole), nárazy, sklo a dřevo z Impact Sounds a tik z Interface Sounds od téhož autora, obrácení listu, švih a ťukání od Bena Burnese.
  Staženo z balíčků npm `@boardgame-studio/plugin-tabletop-sounds` a `media-cut-workbench-sounds-sfx`, které u každého souboru uvádějí původ a licenci.
- **ElevenLabs** (model `eleven_text_to_sound_v3`): kouzla, Prostředí, lucerna, vejce a část znělek. Na tenhle oddíl 142 kreditů, 49 zvuků,
  prompty jsou v `zdroje-duel.json`. Flow `R4sNFIJ3dJ3becHU28Re`.
- **Vlastní:** dřevěná znělka (kalimba), klepnutí o stůl a odezva desky se počítají ve skriptu.
- Nepoužité zdroje: BigSoundBank má CC0, ale žádá, aby umělá inteligence zvuky sama nestahovala. Freesound, OpenGameArt a web Kenney
  stahování robotem také nechtějí. Nahrávku odtud může stáhnout jen člověk.

### Jak zvuk vyměnit

- `scripts/zvuky-duel.py` skládá zvuky z originálů v `branding/zvuky/duel/` a `branding/zvuky/zkouska/`. Každý zvuk má dvě možnosti (A, B).
  Bez argumentů uloží do `zvuky/` všechna A, `python3 scripts/zvuky-duel.py "1 B, 5 A"` jen vyjmenované podle odpovědi uživatele.
  Sám přepíše i `vybrano` ve `zdroje-duel.json`. Na kódu hry se nic nemění.
- `--ven <složka>` uloží obě možnosti pro stránku k poslechu, `--seznam` vypíše pořadí.
- Hlasitost se srovnává podle toho, jak zvuk slyší ucho z malého reproduktoru, ne podle špiček. Delší šumy mají dozvuk 0,4 až 0,6 s.
- Všechny soubory dohromady smí mít nejvýš 700 kB, jeden 40 kB (hlídá test). Stahují se na pozadí s otevřením duelu, do precache nepatří.

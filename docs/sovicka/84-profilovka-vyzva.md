## 84. Profilové obrázky: zvířátka ve stylu postaviček, náhodné zvířátko nového účtu a jednorázový výběr obrázku (22. 12. 2026)

Přání uživatele 22. 12. 2026: „V profilových obrázcích přegeneruj zvířátka, která jsou teď jen jako emotikony, ať jsou hezky ve stylu hry“
a „Prosím ať hra náhodně vybere hráčovi ikonu, když si sám žádnou nezvolí, teď mají skoro všichni lišku, protože je to první, a je to pak
matoucí. Možná by to po prvním přihlášení mělo chtít, ať si zvolí svůj profilový obrázek.“

### Zvířátka jako obrázky

- Dvacet základních obrázků zdarma (skupina Zvířátka v Nastavení → Profil) se kreslí jako samolepky ve stylu postaviček
  (`icons/zviratka/<id>.webp`, obrázky v `docs/obrazky/92-zviratka.md`).
- V databázi (`profiles.avatar`) zůstává emoji: schéma se nemění, starší verze aplikace a přátelé dál fungují.
  `social.js` `ANIMALS` a `animalArt(emoji)` přiřadí obrázek a české jméno, `app.js` `avatarArt` ho kreslí jako první,
  takže obrázek je všude, kde se kreslí obrázek hráče (`avatarHtml`: hlavička, profil, žebříčky, výzvy, skupiny, turnaje, Dobývání,
  Burza, Řetězovka, Kvíz dne, Víkendový kvíz, pořadí miniher, náhled rámečku). Dlaždice výběru mají popisek jménem zvířete.

### Náhodné zvířátko nového účtu

- Databáze dává novému profilu lišku na smaragdovém pozadí (výchozí hodnota sloupce, `handle_new_user` vkládá jen id a jméno).
- Aplikace (`profilovka-vyzva.js`) pozná nový účet podle času založení ze Supabase (`auth.js` `user.created` z `created_at`,
  nejvýš 30 minut zpět). Když má pořád výchozí lišku bez sovy, vylosuje jedno z 19 ostatních zvířátek (lišky je už dost)
  a jednu z osmi barev pozadí (bez černé) a uloží jen obrázek a barvu (`Social.saveAvatar`, PATCH `avatar` a `color`).
- Stávajícím hráčům se nic samo nemění. Bez sítě zůstane liška a další načtení profilu (dokud je účet nový) to zkusí znovu.

### Jednorázový výběr obrázku

- Okno „Tvůj profilový obrázek“: náhled obrázku v barvě pozadí, věta, co hráč má („Hra ti náhodně vybrala: Panda“, nebo „Teď máš: Liška“),
  mřížka všech 20 zvířátek (5 sloupců) a vedle sebe tlačítka **Později** (nechá obrázek) a **Vybrat** (uloží vybrané zvířátko
  s dosavadní barvou). Postavičky, sova a barva pozadí jsou dál v Nastavení → Profil, okno na to upozorní.
- Ukáže se jednou na účet a zařízení (`mudrlant.avatarAsked`, zapamatuje se už při otevření): novému účtu, a jednou i stávajícím
  hráčům, kteří mají pořád lišku na smaragdovém pozadí bez sovy. Jestli si hráč lišku vybral sám, nejde poznat (databáze volbu
  nezaznamenává), proto okno u lišky říká „Klidně si ji nech, nebo vyber jinou.“ Uložení obrázku v Nastavení okno také odbude.
- Počká, až nic jiného neběží (stejná pravidla jako nabídka upozornění, `pushOfferBlocked`: průvodce, hra, jiné okno, oslava)
  a až proběhne nabídka přezdívky po přihlášení. Zkouší to každé 3 s nejvýš 3 minuty, jinak až při příštím načtení profilu.
- Automatické testy (`navigator.webdriver`) okno vidí jen se značkou `mudrlant.avatarTest`.
- Vybrané zvířátko a náhled krátce poskočí (CSS `pvPop`, jen bez „omezit pohyb“).

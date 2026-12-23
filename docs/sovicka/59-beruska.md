## 59. Super vzácný tvor beruška / slunéčko sedmitečné a Jantarové vejce (19. 12. 2026, schéma 80)

**Od 24. 12. 2026 je beruška vzácná** a líhne se z přírodního vejce, starší berušky a Jantarová vejce zůstávají super vzácné (oddíl [97](97-bezobratli-vzacni.md)). Popis níž platí pro původní podobu.

Nový **super vzácný tvor** (`tier: 'super'`, `g: 'f'`, `wings: false`): **slunéčko sedmitečné** (*Coccinella septempunctata*), lidově **beruška**, s vlastním super vejcem **Jantarové vejce** (`jantarove`).

### Věrná proměna přes 5 fází (varianta A)

1. **Mláďátko (fáze 1):** maličká baculatá tmavá **larva** s drobnými oranžovými tečkami na bocích.
2. **Mládě (fáze 2):** větší **larva** s výraznými oranžovočervenými skvrnami.
3. **Odrostlé mládě (fáze 3):** roztomilá zlatooranžová **kukla** s tmavými skvrnami a velkýma klidnýma očima (mrká a mění výrazy jako ostatní fáze).
4. **Dospívající (fáze 4):** čerstvě vylíhnutá **žlutooranžová beruška bez teček** (přesně jako v přírodě, než jí krovky zčervenají a objeví se 7 teček).
5. **Dospělá (fáze 5):** lesklá červená **beruška se 7 černými tečkami** a bílými skvrnami na štítu.

### Vlastnosti ve hře

- **Vejce:** `jantarove` (*Jantarové vejce*, *"Protáhlé, hladké a lesklé jako kapka medu."*, `tone: 'zlata'`, `fx: '#f2a830'`). Tvarem odpovídá skutečnému protáhlému souměrnému vajíčku slunéčka sedmitečného (nahoře i dole stejně zaoblený zlatooranžový elipsoid).
- **Katalog:** celoroční super vzácné vejce (nelegendární, nesezónní); v `nest_admin_catalog()` od schématu 80.
- **Barvy:** všech 14 pohádkových barev (`puvodni`, 10 běžných, 2 vzácné, `zlata`) + **2 vzácné vzory dospělé** (`zlatotecka` *Zlatotečková* — kosmická se zářícími zlatými tečkami a souhvězdími; `vitrazova` *Vitrážová* — drahokamová vitráž se zlatými okraji). Přebarvují se krovky (fáze 4–5), kukla (fáze 3) a oranžové skvrny larvy (fáze 2); tmavá hlava, nohy, černé tečky, bílé skvrny na štítu a obrys zůstávají.
- **Hlášky (`PET_CALLS`):** `Bzzz!`, `Ťap-ťap!`, `Na lístek!`, `Šimr-šimr!`
- **Oblíbené (`FAVS`):** `brouci`, `bubliny`.
- **Talent (`TALENTS`):** *Strážkyně louky* — přinese misku s brouky a 2 peříčka pro štěstí.
- **Sériový kód:** `BER`.
- **Databáze:** `supabase/aktualizace-79-na-80.sql` (aktualizuje `nest_admin_catalog()` a `schema_version()` na 80), `app.js` (`REQUIRED_SCHEMA = 80`).

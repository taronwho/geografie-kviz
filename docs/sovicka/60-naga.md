## 60. Legendární tvor Nága a Nefritové vejce (20. 12. 2026, schéma 82)

Nový **legendární tvor** (`tier: 'super'`, `kind: 'pohadka'`, `g: 'f'`, `wings: false`): **Nága** — ušlechtilý bájný had s korunkou a kobřím límcem z klasické indické a jihovýchodní asijské mytologie (čistě zvířecí podoba, 100% public domain), z vlastního legendárního **Nefritového vejce** (`nefritove`).

### Růst přes 5 fází

1. **Mláďátko (fáze 1):** maličké stočené tyrkysové mláďátko s hrbolkem na hlavě (bez límce a bez korunky).
2. **Mládě (fáze 2):** malý náznak kobřího límce a drobný zlatý pupen korunky.
3. **Odrostlé mládě (fáze 3):** střední límec se zlatým lemem a malá plamínková korunka.
4. **Dospívající (fáze 4):** široký zdobený límec a téměř dospělá korunka, zavřený jemný úsměv (sjednoceno s ostatními fázemi).
5. **Dospělá (fáze 5):** majestátní smaragdovo-tyrkysová Nága se zdobeným kobřím límcem, korálovými drahokamy a plamínkovou korunkou.

### Vlastnosti ve hře

- **Vejce:** `nefritove` (*Nefritové vejce*, *"Hladké jako leštěný zelený kámen, protkané zlatými žilkami."*, `tone: 'zelena'`, `fx: '#2ea894'`, `legend: true`).
- **Šance legendárních vajec (`LEGEND_CHANCE`):** zůstává na **`0.06`** (6 % celkem, pravidlo z 19. 12. 2026), takže všechna 4 legendární vejce (`balvanove`, `perite`, `hrbolate`, `nefritove`) mají každé asi **1,5 %** super vajec.
- **Barvy:** všech 14 pohádkových barev (`puvodni`, 10 běžných, 2 vzácné, `zlata`) + **legendární vzor dospělé** `chramova` (*Chrámová* — obsidiánově noční šupiny se zářícími nefritovými znaky, zlatým bříškem a lotosovou korunkou).
- **Animace pusy (`MOUTH_SPECIES`, `mouthArt`):** místo mávání křídel Nága ve všech 5 fázích (i ve vzoru `chramova`) občas roztomile otevře pusinku (`@keyframes hnMouth`, `9.2s` cyklus a reakce po klepnutí; při spánku a smutném výrazu zůstává zavřená).
- **Hlášky (`PET_CALLS`):** `Sss-cink!`, `Moudrý klid!`, `Šust-šust!`, `Zlaté prameny!`
- **Oblíbené (`FAVS`):** `rybicka`, `zrcatko`.
- **Talent (`TALENTS`):** *Strážkyně pramenů* — přinese rybičku a 3 peříčka.
- **Sériový kód:** `NAG`.
- **Databáze:** `supabase/aktualizace-81-na-82.sql` (aktualizuje `nest_admin_catalog()` a `schema_version()` na 82), `app.js` (`REQUIRED_SCHEMA = 82`).

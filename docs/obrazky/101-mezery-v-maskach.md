## 101. Hnízdo – krémová místa mezi nohama, pery a drápy: dočištěné masky scény (bez nových obrázků)

**Stav: hotovo kromě osmi nových ptáků (23. 12. 2026).** Hráč hlásil u skoro každého tvora
bílé nepřestřižené části, třeba mezi nohama, a u salamandry béžová místečka mezi plamínky. Prošly se všechny druhy ve všech pěti fázích
i s maskami křídel a každé místo se před vyříznutím prohlédlo ve zvětšení. **Nevygeneroval se žádný obrázek (0 $).**

**Příčina:** tvor je samolepka s krémovým okrajem. Ve scéně (Hnízdo, Soví les, fotka) okraj odřízne maska
`icons/hnizdo/hnizdo-<druh>-<fáze>[-kridla]-scena.webp`. `scripts/hnizdo-art.py` ji vyrábí výplní od kraje obrázku, která sahá jen
`SCENE_REACH` pixelů. Do uzavřených mezer (mezi nohama, ve smyčce ocasu, pod křídlem) a do úzkých koutů mezi pery, drápy, žábrami a plamínky
nedošla, takže tam zůstala krémová barva okraje.

Mění se jen průhlednost masek. Všechny výrazy i barvy jednoho těla sdílejí jednu masku, oprava proto platí všude najednou.

### Skript `scripts/hnizdo-mezery.py`

Schválená místa jsou přímo ve skriptu jako data, bod je vždy v obrázku 512 × 512. Druhé spuštění nic nezmění.

| Seznam | Co v něm je |
|---|---|
| `MEZERY` | Bod uvnitř krémové mezery. Plocha se z něj vylije k tmavému obrysu a vyřízne se stejně hluboko a stejně měkce jako zbytek masky, takže nevzniká světlý lem ani ukousnutý obrys. Třetí číslo omezuje vzdálenost výplně, když mezera splývá s krémovou částí těla. |
| `ZBYTKY` | Šmouhy a drobky, které výplň nevezme: kruh (x, y, poloměr), nebo mnohoúhelník. |
| `VRATIT` | Opačná chyba: průsvitná škvíra nebo díra v křídle u obrysu těla se vrátí do plného krytí. |
| `NENI` | Místa, která jako mezera jen vypadají (odlesk oka, bílé pero, světlé bříško). Kontrola je dál nehlásí. |

Krémové tečky do 8 px², které se dotýkají řezu, vyřízne skript sám ve všech maskách.

```
python3 scripts/hnizdo-mezery.py tesarik golias-2          # vyřízne schválená místa
python3 scripts/hnizdo-mezery.py --kontrola tesarik        # vypíše krémová místa, která nejsou v žádném seznamu
python3 scripts/hnizdo-mezery.py --arch=arch.png tesarik   # arch na tmavém a světlém pozadí s rámečky kolem kandidátů
```

### Pravidlo pro nové a překreslené tvory

1. Po každém běhu `scripts/hnizdo-art.py`, který masku vyrobí znovu, spusť pro ten druh `hnizdo-mezery.py`. Jinak se krémová místa vrátí.
2. Spusť `--kontrola`. Jasné mezery přidej do `MEZERY`, místa patřící tvorovi do `NENI`. U řádku `posoudit` rozhodne oko: mezi světlými pery,
   drápy a zuby skript mezeru od kresby nepozná.
3. Prohlédni archy ve zvětšení 2× na tmavém i světlém pozadí. Drobné kouty mezi špičkami a otevřené zářezy kontrola nenajde všechny.
4. Tělo a křídla patří k sobě. Mezera viditelná v obou snímcích se vyřezává v obou, jinak při mávnutí problikne krémová barva.
5. Když se překreslí tělo nebo křídla, projdi zapsané body daného obrázku a ty, které už neplatí, smaž.

Test „snímky křídel sedí na tělo“ v `tests/hnizdo-art.test.js` čte `MEZERY` a schválenou mezeru nepočítá jako díru v obličeji. Díra bez
schváleného bodu dál smí mít nejvýš 80 px a všechny schválené mezery v horní polovině těla dohromady nejvýš 900 px.

### Co je opravené

Celkem 474 z 560 masek těl a křídel: 281 masek těl a 193 masek křídel.

| Skupina | Druhy |
|---|---|
| Sovy | sýček, puštík obecný, pálená, kalous ušatý, kalous pustovka, výreček malý, kulíšek nejmenší, sýc rousný, puštík bělavý, sovice krahujová, sovice sněžná, puštík bradatý, výr velký, výr Blakistonův, kulíšek trpasličí, sýček králičí, výr virginský, puštík brýlatý, výreček americký |
| Ptáci | sýkora, kos, vrabec, čáp, vlaštovka, kachna, hýl, husa, slepice, pštros, tučňák, albatros, ledňáček, tukan, plameňák, papuchalk, kivi, páv, labuť, pelikán, kakadu, ara |
| Plazi, obojživelníci a savci | chameleon, ještěrka, užovka, varan, axolotl, ježura, ptakopysk, želvička |
| Bezobratlí | slunéčko, vážka, světluška, sklípkan, roháč, tesařík, goliáš |
| Báje, pravěk a stroje | dráček, fénix, noh, hipogryf, nága, salamandra, kokatrice, wyverna, amfisbaena, velociraptor, pterodaktyl, robot |

Hlemýžď, ruměnice a krtník prošli kontrolou beze změny.

Kromě masek se měnily i dva zdroje. U **salamandry** zmizel tmavý obdélníček na boku dospělého ocasu (tělo, výrazy, vzor Solární,
přegenerované barvy). U **wyverny** zmizel tmavý kus za krkem, její křídla mezitím nahradil oddíl 104. **Plameňák 1** měl mezeru mezi nohama
v základu šedou a ve výrazech krémovou, takže se při mrknutí měnila, teď je vyříznutá.

### Jak se oprava dostane k hráčům

Není potřeba nic přegenerovat ani mazat. Při nasazení vznikne seznam otisků obrázků (`scripts/precache-manifest.js`, soubor `obrazky.bin`)
a service worker s ním porovná každý obrázek uložený před nasazením. Změněnou masku stáhne hned znovu. Na slabém signálu nebo bez něj ukáže
uloženou a novou si uloží, jakmile to jde.

### Formát masek: bezztrátový WebP

Maska scény je bílá plocha, která nese jen průhlednost. Dřív se ukládala jako ztrátový WebP s průhledností zvlášť (VP8X), od 23. 12. 2026
je každá maska bezztrátová (VP8L, `lossless=True, quality=100, method=4`). Průhlednost je stejná bod po bodu a soubor asi o desetinu menší.

- **Převod 23. 12. 2026:** zbylých 580 masek (529 tvorů, 17 vajec, 34 skořápek), 3,81 → 3,45 MiB. Po převodu se každá porovnala
  s původní ve dvou dekodérech (Pillow, OpenCV): rozdíl průhlednosti 0, rozdíl barvy ve viditelných bodech 0. Žádná nenarostla. Ostatních
  364 masek už bezztrátových bylo. `icons/hnizdo` bez barev má 55,8 MiB (dřív 56,2 MiB).
- **Skripty:** masky vyrábějí jen `hnizdo-art.py` (`save`, název končí `-scena`) a `hnizdo-mezery.py` (`save_mask`). Oba ukládají stejně,
  takže nový převod starý formát nevrátí. Formát všech masek i obou skriptů hlídá test „masky scény jsou uložené bezztrátově a skripty je tak
  ukládají“ v `tests/hnizdo-art.test.js`.

### Co zbývá

- **Osm nových ptáků** a kontrola všech masek po sloučení nových křídel: hotovo 23. 12. 2026, 0 nevyříznutých mezer. U vážky 4
  a kachny 4 se z `ZBYTKY` smazaly body staré díry v křídle, jinak by ukously nové celé křídlo.

Kolibřík a křídla předělaná na jeden pár (oddíl 107) jsou hotové: masky se po každém převodu dořezaly a `--kontrola` u nich nehlásí žádnou mezeru.

## 102. Hnízdo – Atlas vajec: výstelky okének mech, hnízdo z trávy a samet přes Gemini (č. 3800–3802)

**Stav: vytvořeno, převedeno a zapojeno (22. 12. 2026, schéma beze změny).** Atlas vajec je sbírka v deskách jako alba karet a každé vejce
leží v okénku vystlaném podle vzácnosti. Popis ve hře je v `docs/sovicka/94-atlas-vajec.md`.

**Zdroj a cena:** Gemini, Nano Banana 2 Lite (`lite`), 1K, 1 : 1, `generate_image` jen podle textu, bez předlohy. **3 obrázky po asi 0,034 $,
celkem asi 0,10 $**, každý jednou, nic nezamítnuto. ElevenLabs ani Higgsfield se nepoužily.

| Č. | Zdroj v `branding/hnizdo/` | Co to je | Ve hře (`icons/hnizdo/`) | Id v Gemini |
|---|---|---|---|---|
| 3800 | `atlas-mech.jpg` | mech s důlkem, běžná vejce | `atlas-mech.webp`, 61 kB | `7c6352163d8f42c083f955c239a8c316` |
| 3801 | `atlas-trava.jpg` | hnízdo ze suché trávy a peříček, vzácná vejce | `atlas-trava.webp`, 66 kB | `43b9eea92a5a4330a3080c6d674a0682` |
| 3802 | `atlas-samet.jpg` | švestkový samet se zlatým prachem, super vzácná vejce | `atlas-samet.webp`, 15 kB | `4f8a579670a14c3dbce0dbafbf593dd0` |

### Převod

`python3 scripts/atlas-vystelky.py` (Pillow a numpy) ze zdroje 1024 × 1024 udělá WebP 640 × 640 bez průhlednosti:

- **Výřez drží důlek přesně uprostřed** (mech střed 508, 508 a strana 700, tráva 512, 520 a 800, samet 512, 512 a 700). Hra klade střed obrázku
  pod střed vejce (`place()` v `nest-atlas-ui.js`), takže vejce vždy leží v důlku, ať má okénko jakýkoli poměr stran.
- **Vyrovnání světla:** levý horní roh byl světlejší, jas se proto vydělí silně rozmazaným jasem (mocnina 0,7). Stín a lesk okénka
  dodává CSS stejně pro všechny výstelky.
- **Zesvětlení:** mech gama 0,62 a sytost 1,12, samet 0,78 a 1,08, tráva 0,95. Zdroj mechu byl tak tmavý, že v něm otisk vejce zanikal.

### Co se použilo znovu

Pečeť celé objevené strany je `burza-pecet.webp` (oddíl 68), prázdné místo na poslední straně zdobí `ozdoba-list.webp` a
`ozdoba-vetvicka.webp`, desky, rohy, kroužky, karton a erb jsou z alba (oddíl 66). Vejce jsou hotové obrázky přírodních (oddíl 91) a super
vzácných vajec s maskou scény `-scena`, která je vyřízne bez světlého okraje.

### Kontrola (22. 12. 2026)

Všechny strany a velká vejce na 360 × 640, 390 × 780 a 412 × 915, světle i tmavě: důlek sedí pod vejcem, bílá vejce jsou na mechu i trávě
dobře vidět, otisk neobjeveného vejce je čitelný na všech třech výstelkách. Ve výstelkách nejsou zvířata, písmena ani rám.

### Prompty

#### 3800. `atlas-mech.jpg` – mech

```text
Top-down view straight from above into a soft bed of deep green forest moss that completely fills the whole square image edge to edge. In the exact centre the moss is gently pressed down into one smooth shallow round hollow, as if made for a single egg to rest in, the hollow is slightly darker, the moss around its rim is softly raised. Dense short velvety moss with tiny star-shaped sprigs, calm and even, rich natural greens from dark emerald in the shadows to muted olive in the light, a few very small dry pine needles near the corners. Soft warm light from the upper left. Style: detailed realistic digital painting for a premium mobile game, museum natural history cabinet, painterly, fine texture, low contrast so that a pale egg placed on top stands out clearly. The hollow is empty. No egg, no nest, no animals, no flowers, no mushrooms, no frame, no border, no box, no text, no letters, no watermark.
```

#### 3801. `atlas-trava.jpg` – hnízdo z trávy

```text
Top-down view straight from above into a soft bird nest lining that completely fills the whole square image edge to edge: finely woven dry golden-brown grass stalks, thin rootlets and a few small soft downy feathers, curving in gentle circles around one smooth shallow round hollow in the exact centre, as if made for a single egg to rest in. The hollow is slightly darker warm brown, the woven grass around it is softly raised. Calm and even, warm hay, honey and chestnut browns, deep brown shadows between the stalks. Soft warm light from the upper left. Style: detailed realistic digital painting for a premium mobile game, museum natural history cabinet, painterly, fine texture, low contrast and medium-dark tone so that a white egg placed on top stands out clearly. The hollow is empty. No egg, no birds, no animals, no flowers, no leaves, no frame, no border, no box, no background behind the nest, no text, no letters, no watermark.
```

#### 3802. `atlas-samet.jpg` – samet

```text
Top-down view straight from above into a luxurious deep plum purple velvet cushion that completely fills the whole square image edge to edge, like the inside of a royal jewel case. In the exact centre the velvet is gently pressed down into one smooth shallow round hollow, as if made for a single precious egg to rest in. Soft folds of the velvet radiate calmly from the hollow toward the edges, silky sheen on the folds, a few tiny scattered gold dust specks near the corners only. Dark aubergine and plum shades with softly glowing violet highlights. Soft warm light from the upper left. Style: detailed realistic digital painting for a premium mobile game, museum treasure cabinet, painterly, fine fabric texture, dark tone so that a coloured egg placed on top stands out clearly. The hollow is empty. No egg, no jewels, no buttons, no tassels, no frame, no border, no box, no text, no letters, no watermark.
```

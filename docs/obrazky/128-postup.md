## 128. Okna záložky Postup: medaile, zlatý medailon, vitrína a stránka pasu (č. 5101–5104)

**Stav: vygenerováno 28. 12. 2026 v ElevenLabs, model Muse Image 2 (`muse-image-2`), každý obrázek jednou, čtyřikrát 61 kreditů, dohromady 244.** Flow `c8EpgiL2VMZprSAadZ2S`, bez předloh. Popis oken je v `docs/sovicka/161-postup-novy-vzhled.md`, cestovní pas v `docs/sovicka/163-cestovni-pas.md`.

| Č. | Zdroj (`branding/postup/`) | Co z něj je (`icons/postup/`) | Poměr | Generace |
|---|---|---|---|---|
| 5101 | `medaile.png` | `medaile-bronze`, `-silver`, `-gold`, `-brand`, `-diamond` (prázdné medaile, symbol odznaku se kreslí doprostřed) | 1 : 1 | `NXOlpu9Jb3zOwAYwn4gJ` |
| 5102 | `medailon.png` | `medailon` (zlatý medailon se sovou, skládá se z pěti střípků) | 1 : 1 | `aHBCkbvn74mscYTLosbY` |
| 5103 | `vitrina.png` | `vitrina` (skříň se třemi osvětlenými výklenky) | 4 : 3 | `GdFGRU99OG3ed2tRy7eU` |
| 5104 | `pas-strana.png` | `pas-strana` (papír vnitřní stránky pasu) | 3 : 4 | `M1kBEmostysJd7NlPnyw` |

Převod: `python3 scripts/postup-obrazky.py` (najde kruhy na tmavém pozadí, vyřízne je s hladkým okrajem a zmenší). Dílky medailonu se nekreslí zvlášť, vyřezává je CSS (`clip-path`) z jednoho obrázku.

### Prompty

**5101 medaile**

> Game UI asset sheet: exactly five empty round award medals on one plain solid dark grey background (#2d3034), arranged in two rows, three medals above and two below, all the same size, clearly separated with wide gaps, nothing touching. Each medal seen exactly from the front, perfectly circular, with a thick rounded polished metal rim, a thin beaded inner ring, and a completely empty smooth slightly concave center disc without any symbol. Top row left: warm copper bronze medal with a dark brown center. Top row middle: bright silver medal with a slate blue-grey center. Top row right: shining gold medal with a deep amber center. Bottom row left: deep burgundy enamel medal with a thin gold rim and burgundy center. Bottom row right: ice blue diamond crystal medal with faceted crystal rim and indigo center. Hand-drawn cartoon sticker style, thick dark burgundy-brown outline (#3a1b20), smooth cel shading, small crisp highlights. No ribbons, no letters, no numbers, no icons, no shadows on the background.

**5102 medailon**

> One single large round antique golden medallion filling almost the whole image, centered, seen exactly from the front, perfectly circular, on a plain solid dark grey background (#2d3034). In the middle an embossed relief of a wise friendly owl head wearing a soft flat scholar's beret, big round eyes, surrounded by a laurel wreath, and a decorated rim with small stars. Everything is made of polished gold in several shades from pale yellow gold to deep amber, only the two eyes are small shining dark red gems. Hand-drawn cartoon sticker style, thick dark burgundy-brown outline (#3a1b20), smooth cel shading, crisp highlights, rich engraved detail all over the surface so that every part of the medallion is interesting. No text, no letters, no numbers, no ribbon, no shadow.

**5103 vitrína**

> Game background illustration, exact straight front view, perfectly symmetrical: an elegant dark walnut display cabinet that fills the whole image from edge to edge. It has exactly three equal tall arched niches side by side, each the same size, separated by slim carved wooden columns. Every niche is lined with deep burgundy velvet, has a warm soft spotlight shining from the top, and at its bottom one low round golden pedestal, empty. Under each niche on the wooden base there is one small blank brass plate. Thin gold trim around the arches, a small carved owl ornament in the middle of the top edge. All niches and pedestals are completely empty. Hand-drawn cartoon style with dark burgundy-brown outlines, smooth cel shading, cozy and luxurious mood. No objects, no trophies, no text, no letters, no people, no glass reflections.

**5104 stránka pasu**

> Flat background texture for a game: one blank inner page of an old travel passport, seen exactly from above, filling the whole image from edge to edge with no visible borders or table. Warm cream security paper with a very fine light guilloche pattern of thin wavy lines in pale rose and pale blue, a very faint large engraved compass rose in the center, slightly darker aged edges and a subtle paper grain. Very low contrast, light and calm, so that stamps can be placed on top of it. No stamps, no text, no letters, no numbers, no photo, no map, no seal, no objects.

### Poučení

- Muse Image 2 dodrží počet a rozmístění pěti kruhů i tří výklenků napoprvé, bez předlohy.
- Pozadí `#2d3034` stačí na čistý výřez kruhu, obrys zůstal celý.

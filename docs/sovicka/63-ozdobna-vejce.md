## 63. Ozdobná vzácná vejce (20. 12. 2026, schéma 85)

Přání hráče (20. 12. 2026): další hezčí vzácná vejce, aspoň 10, která budou připomínat super vzácná, ale ne úplně. Přibylo **12 ozdobných vzorů**
vzácného vejce. Obrázky `docs/OBRAZKY.md` oddíl 80 (Gemini, batch).

### Nová vejce

| Tvar a vzor | Název a vzhled |
|---|---|
| `ovalne-krystalove` | Krystalové: fasetovaná skořápka jako geoda a trs krystalů |
| `ovalne-mrazive` | Mrazivé: větvené ledové květy a vločky |
| `ovalne-perlove` | Perlové: lesklá skořápka a pásy perel |
| `ovalne-krajkove` | Krajkové: jemná krajka z kudrlinek a květů |
| `ovalne-vitrazove` | Vitrážové: skořápka jako vitráž |
| `kulate-hvezdne` | Hvězdné: spirální galaxie a hvězdičky |
| `ovalne-pavi` | Pávové: tři pává oka z pírek |
| `velke-mandalove` | Mandalové: velká souměrná mandala |
| `ovalne-girlandove` | Girlandové: popínavá větvička s květy |
| `ovalne-vejirove` | Vějířové: vějíře jako ve stylu art deco |
| `protahle-plamenove` | Plamenové: plameny šlehající odspodu |
| `kulate-mesicni` | Měsíční: srpky měsíce a hvězdy |

### Zapojení

- Stejný postup jako u oddílu 62: `nest.js` `EGG_SHAPES` (`tier: 'vzacne'`), popisky vzorů v `EGG_PATTERN`, seznam `EGGS` v
  `scripts/hnizdo-art.py`, šedá skořápka s modrou ozdobou, hra přebarvuje oboje podle barvy vejce.
- Super vzácná vejce zůstávají jiná: mají vlastní barevný obrázek a vždy se z nich vylíhne jeden určitý tvor. Ozdobná vejce se barví jako ostatní
  vzácná a tvora losují stejně, takže šance se nemění.
- Schéma 85: jen katalog Hnízda (`nest_admin_catalog`, `shapes`). `supabase/aktualizace-84-na-85.sql`.

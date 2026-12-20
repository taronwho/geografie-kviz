## 62. Dalších 16 vzácných vajec (20. 12. 2026, schéma 84)

Přání hráče (20. 12. 2026): aspoň 15 nových typů vzácných vajec, která „vypadají fakt hezky“. Přibylo **16 nových tvarů a vzorů** vzácného
vejce (dřív jen 5). Obrázky `docs/OBRAZKY.md` oddíl 79 (Gemini, batch).

### Nová vejce

| Tvar a vzor | Název |
|---|---|
| `protahle-kropenate` | Protáhlé kropenaté |
| `kulate-pruhovane`, `velke-pruhovane`, `protahle-pruhovane` | Kulaté, velké a protáhlé pruhované |
| `kulate-mramorovane`, `velke-mramorovane`, `protahle-mramorovane` | Kulaté, velké a protáhlé mramorované |
| `ovalne-vlnkovane` | Oválné vlnkované (tenké vlnky dokola) |
| `kulate-puntikate` | Kulaté puntíkaté (velké puntíky v řadách) |
| `ovalne-klikate` | Oválné klikaté (dva pásy cikcaku) |
| `ovalne-hvezdickove` | Oválné hvězdičkové |
| `ovalne-kvetinove` | Oválné květinové |
| `ovalne-listkove` | Oválné lístkové |
| `ovalne-kosoctverne` | Oválné kosočtverečné (šachovnice z kosočtverců) |
| `ovalne-spiralove` | Oválné spirálové |
| `velke-srdickove` | Velké srdíčkové |

### Zapojení

- `nest.js` `EGG_SHAPES`: nové tvary s `tier: 'vzacne'`; vzácné vejce vybírá tvar rovnoměrně mezi všemi vzácnými tvary (`eggSpec`), takže
  šance na vzácné vejce se nemění, jen je z čeho vybírat. Popisky vzorů v `EGG_PATTERN` (karta vejce, album).
- Obrázky jako u stávajících vajec: šedá skořápka s modrým vzorem, hra je přebarvuje maskami `-skorapka` a `-vzor` v 8 barvách vejce
  (`scripts/hnizdo-art.py`, seznam `EGGS`). Praskliny, skořápky a líhnutí jsou společné.
- Schéma 84: jen katalog Hnízda (`nest_admin_catalog`, `shapes`), aby Mudrlant mohl nová vejce dát v dárku a vystavit na Burze.
  Jiná data ani funkce se nemění. `supabase/aktualizace-83-na-84.sql`.

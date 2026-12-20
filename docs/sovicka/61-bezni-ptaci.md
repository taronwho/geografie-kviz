## 61. Běžní ptáci z běžných vajec (20. 12. 2026, schéma 83)

Přání hráče (20. 12. 2026): ze **běžných vajec** se kromě sov líhnou i známí skuteční ptáci: **sýkora koňadra**, **kos černý**,
**vrabec domácí**, **čáp bílý**, **vlaštovka obecná** a **kachna divoká** (z návrhu deseti běžných ptáků vybrané body 1–5 a 10;
strakapoud, brhlík, stehlík a sojka zatím ne). Obrázky `docs/OBRAZKY.md` oddíl 78 (Gemini, batch pro fáze 1–4).

### Zapojení

- `nest.js` `SPECIES`: `tier: 'bezne'`, `bird: true`, `wings: true`, `paint: true` (pohádkové barvy jako vzácní ptáci: všech 14 barev
  a Měsíční, nádechy od mláděte). Rod: sýkora, vlaštovka, kachna `f`; kos, vrabec, čáp `m`.
- Fáze ptáků (`BIRD_PHASES`): Vejce, Holátko, Mládě, Odrostlé mládě, Dospívající, Dospělý.
- Šance: běžné vejce vybírá rovnoměrně mezi hotovými běžnými druhy, takže šest ptáků si jen dělí podíl se sedmi běžnými sovami.
  Šance na vzácné, super vzácné a legendární vejce se nemění (pravidlo z 19. 12. 2026).
- `PAINT_REAL`, `FORM_FACTS` (`<druh>|puvodni`: barevné formy nemají, `<druh>|mesicni`: vymyšlená barva), `PET_CALLS`, `FAVS`,
  `TALENTS`, `SPECIES_CODE` (SYK, KOS, VRA, CAP, VLA, KAC), `LATIN`; 4. pád v `nest-ui.js` `ACC`.
- Přebarvení `scripts/hnizdo-barvy.py` (pravidla u druhů ve skriptu), katalog Hnízda `nest_admin_catalog()` (`bezne`, `malba`), schéma 83
  (`supabase/aktualizace-82-na-83.sql`).
- Test `tests/nest-bezni-ptaci.test.js`.

### Oblíbené věci a schopnosti

| Druh | Hlad | Nálada | Schopnost (dárek) | Hlášky |
| --- | --- | --- | --- | --- |
| Sýkora koňadra | semínka | zvoneček | Šikovná akrobatka (semínka) | Ci-ci-be!, Cink-cink!, Pink!, Ci-ci-bé! |
| Kos černý | žížalky | šiška | Hledač žížal (žížalky) | Čuk-čuk!, Tiks!, Fidli-fí!, Žížalka! |
| Vrabec domácí | semínka | míček z peří | Prachová koupel (písková koupel) | Čim-čim!, Čiv!, Šilp!, Čiv-čiv! |
| Čáp bílý | rybička | zrcátko | Lovec na louce (rybička) | Klap-klap!, Klapity-klap!, Na komín!, Žabka! |
| Vlaštovka obecná | brouci | peříčko na proutku | Lov v letu (miska s brouky) | Vit-vit!, Švitořím!, Fííí!, Cvrlik! |
| Kachna divoká | řasy | bubliny | Hlavou pod vodu (řasová kulička) | Kvák!, Kvák-kvák!, Čvachty!, Šplouch! |

### Fakta (cs.wikipedia a en.wikipedia u každého druhu)

- **Sýkora koňadra** (*Parus major*): černá hlava, bílé tváře, žluté bříško s černým proužkem (u samečka širším), zpěv „ci-ci-be“,
  hnízdí v dutinách a budkách, mláďata krmí housenkami, v zimě chodí na krmítko.
- **Kos černý** (*Turdus merula*): sameček černý se žlutooranžovým zobákem a očním kroužkem, samička hnědá; původně lesní pták, od
  19. století i ve městech; žížaly hledá na trávníku. Částečně bílí (leucističtí) kosi se občas objeví, barevná forma to není.
- **Vrabec domácí** (*Passer domesticus*): žije u lidí, sameček má šedé temeno a černou náprsenku, koupe se v prachu, jí semena, mláďata
  krmí hmyzem.
- **Čáp bílý** (*Ciconia ciconia*): tažný, zimuje v Africe, vrací se na stejné hnízdo, které každý rok přistavuje (staré hnízdo i stovky
  kilogramů); dospělý skoro nemá hlas a klape zobákem; loví žáby, hraboše, žížaly a hmyz; mladí mají tmavý zobák.
- **Vlaštovka obecná** (*Hirundo rustica*): vidličkovitý ocas, rezavé hrdlo, hnízdo z bláta ve stájích, hmyz loví v letu, zimuje v Africe.
- **Kachna divoká** (*Anas platyrhynchos*): kačer se zelenou hlavou a bílým obojkem, samice hnědě kropenatá; kačer v létě přepeří do
  hnědého prostého šatu; peří maže výměškem kostrční žlázy; potravu sbírá s hlavou pod vodou.

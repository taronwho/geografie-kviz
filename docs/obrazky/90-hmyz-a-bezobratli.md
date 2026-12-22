## 90. Hnízdo – 8 bezobratlých tvorů a jejich věrná vajíčka přes Gemini (č. 2634–2845)

**Stav: vytvořeno, zapojeno (21. 12. 2026, schéma 93), oči, pusy a ořezy zkontrolované a opravené (22. 12. 2026, oddíl Kontrola níž).** Osm super vzácných bezobratlých tvorů se skutečně věrnými tvary vajíček (všechna hladce oblá bez přesahů) a věrnou proměnou přes 5 fází:

- **Vážka obecná** (`vazka`, *Anax imperator*, `wings: true`) — *Vážčí vajíčko* (`vejce-vazci`, doutníkovitý jantarovo-krémový elipsoid)
- **Světluška větší** (`svetluska`, *Lampyris noctiluca*, `wings: false`) — *Světélkující vejce* (`vejce-svetelkujici`, kulaté s jemným vnitřním nazelenalým jasem)
- **Sklípkan barevný** (`tarantule`, *Caribena versicolor*, `wings: false`) — *Pavoučí kokon* (`vejce-kokon`, kulatý hladký hedvábný kokon)
- **Roháč obecný** (`rohac`, *Lucanus cervus*, `wings: false`) — *Dubové vajíčko* (`vejce-dubove`, baculatý slonovinový elipsoid)
- **Hlemýžď zahradní** (`snek`, *Helix pomatia*, `wings: false`) — *Šnečí vajíčko* (`vejce-sneci`, kulatá poloprůsvitná perlička)
- **Ruměnice pospolná** (`rumenice`, *Pyrrhocoris apterus*, `wings: false`) — *Ruměnicové vajíčko* (`vejce-rumenicove`, souměrný krémově narůžovělý elipsoid)
- **Tesařík alpský** (`tesarik`, *Rosalia alpina*, `wings: false`) — *Bukové vajíčko* (`vejce-bukove`, štíhlý vřetenovitý krémový elipsoid)
- **Goliáš obrovský** (`golias`, *Goliathus goliatus*, `wings: false`) — *Goliášovo vejce* (`vejce-goliasovo`, pevný baculatý krémově žlutý elipsoid)

### Model, dávky a cena

Vše generováno modelem **`gemini-3.1-flash-lite-image`** (1:1, 1K; Batch API ≈ 0,39 Kč/obrázek, standardní oprava ≈ 0,80 Kč/obrázek):

- **Batch #1 (`batches/dvienj6xf6ceyxh3lbcby4ujk5y56cb7g9op`, 16 obr., ≈ 6,24 Kč):** 8 dospělých (`hnizdo-*-5.png`) + 8 věrných vajíček (`vejce-*.png`), 16/16 úspěšných.
- **Jednotlivé opravy (5 obr., ≈ 4,00 Kč):**
  - `hnizdo-rumenice-5.png`: přegenerována jako protáhlá ploštice s typickým černo-červeným vzorem (první verze byla moc podobná berušce).
  - `hnizdo-snek-5.png`: odstraněny oči navíc na obličeji (ponechány jen 2 oči na vrcholcích horních tykadel).
  - `hnizdo-snek-1.png`: odstraněny 2 oči navíc na obličeji (ponechány jen 2 oči na vrcholcích horních tykadel).
  - `hnizdo-tarantule-5.png`: přegenerována jako barevný sklípkan (*Caribena versicolor*).
  - `hnizdo-svetluska-3-smutne.png`: dogenerován jediný chybějící snímek z Batch A.
- **Batch #2 (`batches/wmvwig88o0jb0ryh82vtvwo106pfjo1zg4l1`, 32 obr., ≈ 12,48 Kč):** fáze 1–4 všech 8 tvorů s věrným vývojem (nymfy, larvy, kukly, mladí jedinci), 32/32 úspěšných.
- **Batch #3 (`batches/rg8e3z84ih6zzvskk7x30ge5sxofgf80sqxd`, 84 obr., ≈ 32,76 Kč):** výrazy očí (`zavrene`, `stastne`, `smutne`, `velke`) pro `vazka`, `svetluska`, `tarantule`, `rohac` + křídla vážky F2–F5 (83/84 úspěšných; 1 chybějící dogenerován).
- **Batch #4 (`batches/ktlwmyo0t5ftroj3ckgkpdze2na8zq49536y`, 80 obr., ≈ 31,20 Kč):** výrazy očí pro `snek`, `rumenice`, `tesarik`, `golias`, 80/80 úspěšných.
- **Celková cena:** **216 obrázků**, cca **86,68 Kč** (přibližně 3,77 USD při kurzu 23 Kč/USD).

### Zásady promptů

- **Styl:** samolepka se silným tmavě vínovým obrysem (`#3b2322`), jemným stínováním, tenkým krémovým okrajem a plochým tmavě šedým pozadím (`#2d3034`), bez podlahy, stínu, textu a rekvizit.
- **Vajíčka:** skutečné biologické tvary (ne slepičí vejce!), zcela oblý obrys bez přesahů.
- **Výrazy očí:** částečné vrstvy měnící pouze všechna viditelná oka (i vzdálené), víčka jako jemný oblouček na přirozené barvě kůže/krunýře bez plochého disku a bez neonových linek; u šneka výhradně 2 oči na tykadlech.
- **Křídla:** v základním obrázku složená u těla, animace roztažení jen v `-kridla` (`vazka` F2–F5).

### Přebarvení

Barevné varianty dělá výhradně `scripts/hnizdo-barvy.py` podle pravidel v `SPECIES` (bez `mesicni`, jako u ostatních super tvorů).

### Kontrola očí, úst a ořezů (22. 12. 2026)

Kontrola podle pravidla v `CLAUDE.md` (noví tvorové od jiného nástroje): kontaktní archy všech fází, výrazů, pootevřeného oka (`-mrk`), křídel a masek scény ve zvětšení 2×, před a po opravě. Uživatel k tomu nahlásil „podivné úsměvy, jak domalované dítětem“ (šťastná dospělá ruměnice) a „nemá ústa“ (šnek ve fázi 2).

**Rozhodnutí o mrkání a výrazech u hmyzu:** výrazy i mrkání zůstávají. Všichni bezobratlí jsou kreslení kawaii očima se zornicí a odleskem (ne fasetovými), stejně jako schválená beruška, a hra s vrstvami výrazů počítá u každého tvora. Jen pohyb tykadel by u šneka, sklípkana a larev nešel (nemají vhodná tykadla) a potřeboval by nový kód. Opravují se proto špatné obrázky výrazů, ne princip.

**Nalezené chyby (před opravou):**
- *Ruměnice:* šťastný výraz F5 byl hrubý oranžový obličej (oblouček očí a úsměv domalovaný na černou hlavu, to hlášení „dětské kresby“). Velké oči F2, F3 a F5 přidaly třpytivé oko na oranžový štít, šťastný výraz F3 zalil štít černou skvrnou. Pootevřené oko F2 bylo rozříznuté napůl. Zavřené a šťastné oči F3 a F5 nechaly prosvítat vínovou zornici těla (tmavá hlava se od zornice liší málo). Maska scény F2, F3 a F5 nechala krémový klín mezi tykadly.
- *Vážka:* F1 až F3 měly pod nohama čáru země, F1, F2 a F4 neměly pusu. Výrazy F1 až F4 od Antigravity: rohy a červená víčka, rozmazaná křídla F3, zamračená pusa v zavřených očích F5, šmouhy v zavřených očích F3 a půlka oka v `-mrk` F3. Krémové mezery mezi nohama ve scéně.
- *Světluška:* F1, F3 a F4 bez pusy. Krémové mezery mezi nohama ve scéně F2, F4 a F5.
- *Sklípkan:* F1, F2, F3 a F5 bez pusy. Krémové mezery mezi nohama ve scéně.
- *Roháč:* F1 bez pusy. Velké oči F2 obří a rozpixelované, zavřené oči F3 bez pusy se světlou skvrnou, zavřené oči F4 se světlým kroužkem, šťastné F4 s růžovými obloučky, zavřené oči F5 se světlou skvrnou na temeni a bez pusy.
- *Šnek:* F2 bez pusy (hlášení uživatele). Výrazy F1 mazaly úsměv těla, smutný výraz F5 přidal oči na obličej.
- *Tesařík:* F3 bez pusy. Velké oči F4 přidaly vyboulené oko na kraji hlavy, `-mrk` F4 nechal oko zavřené.
- *Goliáš:* F3 bez pusy a s rozbitými čarami zavřených očí, F2 s čarou země. Smutný výraz F4 přidal druhé oko u rohu, velké oči F5 bílou tečku na rohu. Tělo F5 mělo průhlednou díru v tmavém pruhu štítu.
- *Beruška:* bez chyb.

**Opravy:**
- **Nová těla s pusou** (`generate_image`, Lite 1K, úprava těla jako předlohy, jen „add a small gentle smiling mouth in the same thin dark maroon line style“, nic jiného): `vazka-1` až `vazka-4` (F1 až F3 zároveň bez čáry země), `svetluska-1`, `-3`, `-4`, `tarantule-1`, `-2`, `-3`, `-5`, `rohac-1`, `snek-2`, `tesarik-3`, `golias-3` a `golias-2` (jen bez čáry země). Pusa je tenká vínová linka jako u ostatních tvorů, ne kresba.
- **Nové výrazy k novým tělům** (`generate_image` s novým tělem jako předlohou, šablona z oddílu 86: „Keep absolutely everything identical“ a „change ONLY the eyes“, u šťastných a smutných i pusa ve stejném stylu): 4 výrazy pro každé nové tělo kromě `golias-2`, u vážky F2 a F3 i `-kridla`. Z profilu („single visible eye“, „Do not draw any second eye“) goliáš F3, u šneka „Do not draw any eyes on the face, the eyes stay only at the tips of the stalks“.
- **Výrazy přegenerované k původním tělům** (předloha přes raw URL zdroje z commitu `6510578`): ruměnice F2 velké, F3 šťastné a velké, F5 šťastné a velké (jen oko na černé hlavě, „Do not draw any eye, sparkle or face on the shield“, šťastné oko jako jemný světle šedý oblouček a pusa stejnou linkou jako na těle), roháč F2 velké, F4 zavřené a šťastné (světle šedé obloučky bez kroužků), šnek F1 smutné, vážka F5 zavřené (víčka přes modré kopule očí, úsměv zůstává) a vážka F3 zavřené (víčka přes kopule, přenesené na nové tělo).
- **Skriptem bez generování:** změny výrazu proti tělu se ponechaly jen v očích a puse, zbytek je z těla (navíc přikreslená očička sklípkana, oči na obličeji šneka F2 a F5, druhé oko goliáše F4, bílá tečka goliáše F5, vyboulené oko tesaříka F4, jiné tykadlo ve smutném výrazu vážky F3, skvrna na temeni roháče F5). Puse z těla se vrátily do výrazů šneka F1 (zavřené, šťastné, velké), roháče F3 a F5 (zavřené). Zbytek zornice pod obloučkem šťastných očí ruměnice F3 a F5 se domaloval barvou hlavy. Staré výrazy goliáše F2 a křídla vážky F4 se přenesly na nová těla (změny proti starému tělu na nové tělo).
- **`scripts/hnizdo-art.py`:** všech 8 druhů v `SCENE_CREAM_FLOOD` (goliáš jen F2 až F4, ve F5 by výplň prošla bílými pruhy štítu), `HEAD_HOLE_MAX` pro goliáše F5 (tmavý pruh štítu se vyplní, není to mezera), `WINK_MAIN_EYE` pro ruměnici F2, F3 a F5, goliáše F3 a tesaříka F4 (z profilu jedno oko, pootevřené celé) a nové `EYE_DISK` (celý kruh oka do masky zavřených a šťastných očí ruměnice F2, F3 a F5 a šťastných očí roháče F4, kde se vínová zornice od tmavé hlavy liší méně než práh masky).
- **Pohádkové barvy (`scripts/hnizdo-barvy.py`):** vážka a sklípkan přišli o `iris`. Ta v okolí očí nechává světlá sytá místa, takže u dospělé vážky zůstala šťastná hlava zelená a zelené skvrny ve smutném a velkém výrazu, u dospělého sklípkana tyrkysová víčka a fleky nad očima. Hnědé a vínové duhovky chrání ochrana očí i bez ní. Vážka má odstín od 90° (dřív 120°), takže se přebarví i žlutozelený obličej a světlý pruh na hrudi. Kopule očí vážky se teď přebarví s tělem ve všech vrstvách (zavřené oči jsou víčka přes kopule), zornice a duhovka zůstanou. Dřív zůstaly kopule v těle modré a v zavřených očích se přebarvily, takže oči při mrknutí měnily barvu.
- Všechny vrstvy osmi druhů se přegenerovaly (`scripts/hnizdo-art.py`, všech 40 fází) a pak všechny barvy (`scripts/hnizdo-barvy.py <druh>`, 12 barev, včetně `-mrk`). Barvy zkontrolované archy obličejů ve fázích 2 až 5 (původní, korálová, půlnoční, čokoládová a ledová) před a po.

**Cena:** 90 obrázků přes `generate_image` (Lite 1K, asi 0,034 $ za kus), celkem asi 3,06 $ (asi 70 Kč). Jeden pokus (první pusa šneka F2 s očima navíc na hlavě) se zahodil. Batch se nepoužil, protože všechny obrázky potřebovaly předlohu.

| Obrázek | ID souboru Gemini |
|---|---|
| `snek-2` | `d86d87393f544e97a9b2216bd211ff4a` |
| `vazka-1` | `9f82bf15a36346d3949ba4aa045b449f` |
| `vazka-2` | `d35f1582da12462b942d00af05648597` |
| `vazka-3` | `8e637f9cd5e14e5dbcfee4deef9f9d7d` |
| `vazka-4` | `38e0f0539f854d55991f37f73c45b21d` |
| `svetluska-1` | `2e40f1b333d140f2b2170e2bfdb745b0` |
| `svetluska-3` | `c02b235facff4aa88d10b56d9646c399` |
| `svetluska-4` | `d080ac599fcf4c7880ca4506751ac852` |
| `tarantule-1` | `1b2f5d07590e40d4b024c51a0e83c384` |
| `tarantule-2` | `d778053c602f4d9499a6c609395274d5` |
| `tarantule-3` | `66ef48fc245a44639363ab62e24650b9` |
| `tarantule-5` | `85c38537c57e4780b2d804217dea513c` |
| `rohac-1` | `ee638cd39f0b4e0c934be21487b9efd7` |
| `tesarik-3` | `44e58fd03eac41608b7a29a77b78556c` |
| `golias-2` | `f9b6a3948f254171be573bb61f9d303c` |
| `golias-3` | `0bcf4119e2184f0197a2de20ec9554da` |
| `snek-2-zavrene` | `676cfb9ed88f41a49cb7c2d869720d70` |
| `snek-2-stastne` | `178470ee3cb846b3bed6986c2c05d194` |
| `snek-2-smutne` | `0c092e3c5a7945ee8c2019732180d307` |
| `snek-2-velke` | `15c45547a38040ef9071b6c2c0db01f4` |
| `vazka-1-zavrene` | `4b28c700a561433f9ddefa09d33c9fec` |
| `vazka-1-stastne` | `64f051338dfb47968116a6f69743de2d` |
| `vazka-1-smutne` | `b16ca91786204cfcbf89beefcdd046da` |
| `vazka-1-velke` | `53f0fe5507664a2a8f4074bef62934e2` |
| `vazka-2-zavrene` | `230387950f9248e6a61584b36ee6d626` |
| `vazka-2-stastne` | `a2af0a10920e4b4688b0d3fbf4e838e3` |
| `vazka-2-smutne` | `d85e9a064cf74bdf8fc9760a96c6e9a9` |
| `vazka-2-velke` | `f4b62e7cf9384153a37fa4222f693d21` |
| `vazka-2-kridla` | `b9dfaa8d663c497fbe9e2da2711bc1b7` |
| `vazka-3-zavrene` (první verze se šmouhami, nahrazená) | `799a837a0ded45bdad66ff60a9fd122c` |
| `vazka-3-stastne` | `32cb9ac74d6446b189cd49f6e389060d` |
| `vazka-3-smutne` | `868c9014bc2142c09ef2352038977368` |
| `vazka-3-velke` | `9f051b5f706e44808366fa5928d2d01b` |
| `vazka-3-kridla` | `7187c234264e44fc9c4daedb59eece09` |
| `vazka-4-zavrene` | `d91b20692b7644c987a4a7e3aedf67a2` |
| `vazka-4-stastne` | `fa83ca98f8b045b089a9360d6e95885f` |
| `vazka-4-smutne` | `f99ffb803baa4f76a2abd69f7bf8efa9` |
| `vazka-4-velke` | `e918ccaf7d77436385afa3c42907336b` |
| `svetluska-1-zavrene` | `5d128533c57642ddb1d453bdd4c5772d` |
| `svetluska-1-stastne` | `ee1f6dec143541c984f18fea8a122618` |
| `svetluska-1-smutne` | `92b1ea8c4e31457e85e89b1d679f2e6c` |
| `svetluska-1-velke` | `4f40565ec10e4ce9a983081f3aecb60c` |
| `svetluska-3-zavrene` | `158c55aadfe74522ae636cab7d831524` |
| `svetluska-3-stastne` | `331aae860f9047b582235ea787fffb0c` |
| `svetluska-3-smutne` | `22ddbb06513a40dcbed76d4c7efae2b2` |
| `svetluska-3-velke` | `75f5698ffc9b4b3cb808737a6123d8c7` |
| `svetluska-4-zavrene` | `2a5811869ec7429284e660f1442a23f4` |
| `svetluska-4-stastne` | `e131e3eb7cee4a018df91bab9b3fb8d9` |
| `svetluska-4-smutne` | `3819e9d1c91046f196d94310d14e8718` |
| `svetluska-4-velke` | `24c374e9ebdb458699a472945de568c0` |
| `tarantule-1-zavrene` | `7125803639e445f99750c653291eb673` |
| `tarantule-1-stastne` | `5d4fabbe8aff4c3fb9dbd6cb42f9f687` |
| `tarantule-1-smutne` | `a30fc3bad3fa4e29a425892f885773fc` |
| `tarantule-1-velke` | `bd7fc39f2b2748709a806871465967ad` |
| `tarantule-2-zavrene` | `e229a9008f7e47179524102e5a0074de` |
| `tarantule-2-stastne` | `1f05916e3b8c4414af12bc7d60d4035f` |
| `tarantule-2-smutne` | `150f625236b84a4e993985710bb95b2a` |
| `tarantule-2-velke` | `19581db7b0af45f28c2a96a3d6752283` |
| `tarantule-3-zavrene` | `eec1c1dd9f8948fbae897d9787ba18fa` |
| `tarantule-3-stastne` | `35899ab32af245c5a29c353b0466aac0` |
| `tarantule-3-smutne` | `967010a1b7ba4f20bafe488568e343b4` |
| `tarantule-3-velke` | `9cfd88918abb425d86451a76ca9d9dd7` |
| `tarantule-5-zavrene` | `02b8d428be854088bbe67720f986e74d` |
| `tarantule-5-stastne` | `6e7b89b882334aac8534a698698149d2` |
| `tarantule-5-smutne` | `b25a2e618997432fa9aaf0cdbd607e54` |
| `tarantule-5-velke` | `c2f6ddfd79024a9f90a7fa4029b067de` |
| `rohac-1-zavrene` | `359aa9054f6041f98e146637d62e05de` |
| `rohac-1-stastne` | `f55afed3990642d8a5d1f80028b04935` |
| `rohac-1-smutne` | `7e975b1f66514e26888f15fa7cfd1e19` |
| `rohac-1-velke` | `79aa39a458984ddd82e1593ae7c90d0f` |
| `tesarik-3-zavrene` | `fd3cd3307d104c4e88cf606c0a7c43e2` |
| `tesarik-3-stastne` | `6da5d4e8e3c84d1db1d8445b021c6087` |
| `tesarik-3-smutne` | `92e76e601a9242fd90b645d1c9b87614` |
| `tesarik-3-velke` | `3a683b85b84b4f4885664bc018a78a0d` |
| `golias-3-zavrene` | `3ca46893d089410a849629a576959cf2` |
| `golias-3-stastne` | `730bfafb39f84b82bd2c7c6753c8db25` |
| `golias-3-smutne` | `710d18a9da18438eab591abecc81df8e` |
| `golias-3-velke` | `052aedcc45ae4b818217efd409aa587c` |
| `rumenice-2-velke` | `db79aad7048947d899e5c1f2e63ffe10` |
| `rumenice-3-stastne` | `a11c607690cd4d19a648e47eee1823f7` |
| `rumenice-3-velke` | `41fc2b95fd014a94907c9c802346aaa9` |
| `rumenice-5-stastne` | `23397bc7a7db43fdaca1f062c9640f71` |
| `rumenice-5-velke` | `15b8575cbda34cb28f06f61f9460be42` |
| `rohac-2-velke` | `6d12c5de63f4446bbbfa8dd06f99c818` |
| `rohac-4-zavrene` | `b427d534d33a43a99cf5afabc954b911` |
| `rohac-4-stastne` | `363a734de4b0456a80dd698dbc5b1b84` |
| `snek-1-smutne` | `03bc5de168b6468a8c33c8d90a831637` |
| `vazka-5-zavrene` | `1e42f8ff7d934e56be20ba454217bb93` |
| `vazka-3-zavrene` (druhá verze, použitá) | `a5dee02045924064be34adb1f65f8dec` |
| `snek-2` (zahozený první pokus) | `8cf965a14fca4d7e9e5aebbaa38c73c1` |

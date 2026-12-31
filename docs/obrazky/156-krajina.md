## 156. Krajina z dálky a přiblížení na místa (31. 12. 2026, ukázka ke schválení)

Obrazy pro krajinu z dálky (plán ve `docs/sovicka/198-prostredi-dospelych.md`, oddíl 198.3). Zatím nejsou v aplikaci, čekají na schválení ukázkového videa. Vše z ElevenLabs, flow `7Wpo6YW0J72Po2aGrZtp`.

**Výběr:** z prvních tří návrhů uživatel vybral pohled od dubu (generace `2hUnAsK4sYjIvkDoZsaj`) a chtěl větší dálku. Z pěti nových variant je vybraná `3K6Gcb1ftqBrV970B2fw` (muse-image-2, 9:16, 61 kreditů, node `t11qXusaQgOf29jaKWvo`).

| Vrstva | Generace | Model | Kredity | K čemu je |
| --- | --- | --- | --- | --- |
| krajina bez dubu, s řekou do moře | `jP1w6XpztrBYElEalopH` | nano-banana-3, 4K | 859 | hlavní obraz |
| krajina bez dubu (mezikrok) | `Z2tyCUrFHuQx8quihoR0` | nano-banana-3, 4K | 859 | předloha pro řeku |
| krajina s dubem, ostrá | `MLF5VzpR0Ry2dxOck5po` | nano-banana-3, 4K | 859 | barvy dubu |
| dub na purpurovém pozadí | `a5gKaDPlVdJ4y3HQy4Bl` | nano-banana-3, 4K | 859 | průhlednost dubu |
| brána lesa | `aVw5YX0WrBMoako2QUWc` | muse-image-2 | 61 | podrobný výřez lesa |
| kmeny brány zblízka | `bXv0oUcK4Tiwp4QtB6ae` | muse-image-2 | 61 | poslední část průletu |
| vnitřek lesa | `XVQLbrwyXecGFNml4FhK` (vybraný ze čtyř) | muse-image-2 | 4× 61 | pěšina mezi branou a Sovím lesem |
| vnitřek lesa, ostrý | `fa3zH2ysv18N7f0gmEkx` | nano-banana-3, 4K | 859 | použitá verze |
| konec pěšiny, průchod purpurově | `RpLuL9Ovky5997v5927S` (použitý), `tfk6n9o68yOeLH7EahNw` | nano-banana-3, 4K | 2× 859 | okolí Sovího lesa |
| rybník s vrbou | `pxIh2rNM4VR3i1l75Uk5` | nano-banana-3, 4K | 859 | podrobný výřez rybníka |

**Jak vznikl podrobný výřez:** kus hotového obrazu se ve flow vyřízne uzlem `eleven_image_transform` (zdarma) a model dostane pokyn „Change: only the sharpness and the amount of fine painted detail. Keep: the framing, the position and outline exactly the same.“ Výsledek sedí na původní obraz bod po bodu, takže se při přiblížení jen zostří. Barvy velkých ploch se pak srovnají podle krajiny. Nano-banana udělá z velmi zvětšeného výřezu kostičky (stalo se u kmenů zblízka, `Rznxr2ntImUAcBowWeAu`, nepoužito), muse-image-2 detail opravdu domaluje.

**Kamera:** každá vrstva má hloubku, měřítko je převrácená hodnota vzdálenosti kamery, vzdálenost klesá podle plynulé křivky (rozjezd i dojezd). Dub leží blíž než krajina a odjede první, Soví les leží dál. Zkušební skládání je v `scripts/krajina-pokus/` (`vrstvy.py`, `dub.py`, `index.html`, `nahraj.js`).

**Soví les:** nemaloval se znovu. Dnešní `sovi-les-*` leží jako vzdálenější rovina za průhledem mezi dvěma kmeny brány, kamera proletí průhledem a zastaví přesně na dnešní scéně.

**Třetí ukázka:** mezi bránou a Sovím lesem je ještě vnitřek lesa (`nitro.py`). Soví les je hlouběji a zakrývá ho mlha, která se rozplývá až při vjezdu do brány. Tvorové tak zvenku nepůsobí jako obři.

**Čtvrtá ukázka:** mlha ze třetí ukázky se rozplynula za necelou vteřinu, takže les pořád působil, že se zjevil. Teď stojí dva stromy Sovího lesa od prvního snímku na konci pěšiny (`most.py`, maska podle jejich obrysu) a jen se k nim letí. Opar slábne rovnoměrně po celý let. Rychlost kamery se řídí nejbližším předmětem, aby brána neproletěla skokem.

**Bez krémového okraje:** ukázky 1 až 4 kreslily tvory bez masky, proto měli světlý lem. Do scén se vždy bere maska `-scena.webp`. Zbytky lemu v maskách modřinky (fáze 2–5) a parukářky (fáze 3–5) čistí `scripts/hnizdo-lem.py`, pouští se po `hnizdo-art.py`.

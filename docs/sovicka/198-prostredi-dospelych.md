## 198. Kam odcházejí dospělí tvorové: víc prostředí (návrh, 30. 12. 2026)

Uživatel 30. 12. 2026: „Taky nevím jestli posílat bohy do sovího lesa“ a „pak uděláme víc prostředí kam budou zvířata odcházet“. První část je hotová, druhá je návrh na později a zatím se nestaví.

### 198.1 Hotovo: božský tvor zůstává doma
Každý božský tvor má vlastní domov a hráč ho má jen jednou, takže místo nikomu nebere. Tlačítko Poslat do Sovího lesa u něj není a `Nest.sendToForest` ho odmítne. Kartu prostředí do Karetního duelu dává dál i z domova. Parťákem ani strážcem být nemůže, ty si hráč vybírá z lesa.

### 198.2 Návrh: pět krajů místo jednoho lesa
| Kraj | Kdo tam odchází |
|---|---|
| Soví les | sovy, lesní ptáci a brouci |
| Pobřeží | mořští a vodní tvorové |
| Louky a rybník | tvorové z luk, zahrad a dvora |
| Savana a poušť | tvorové z horkých krajin, pravěcí |
| Hory v oblacích | bájní a legendární |

- Kraj se pozná podle druhu, do stavu hráče se nic nezapisuje. Místo `forest` v uložení zůstává, takže se nemění schéma a starší aplikace funguje dál.
- Dárky, větve, moudrost, parťák, strážce a páry mají ve všech krajích stejná pravidla jako dnes v lese.
- Kraj se ukáže, až v něm někdo bydlí. Prázdné kraje hra neprozrazuje.
- Každý kraj potřebuje malované pozadí pro den, soumrak a noc a místa k sezení podle kraje (větve, skály, kameny u vody).
- K rozhodnutí před stavbou: rozdělení druhů po jednom, páry z různých krajů a jak se mezi kraji přechází.

### 198.3 Krajina z dálky a přiblížení (přání uživatele 31. 12. 2026)
- **Soví les i přechod Hnízdo ↔ Soví les zůstávají, jak jsou.** Uživatel: „tam už je celkem vymakaný ten animovaný přechod z hlavního hnízda do lesa a zpět“.
- Nad kraji je jeden obraz krajiny z dálky. Klepnutím na místo se kamera plynule přiblíží k němu, jedno z míst je Soví les. Zpět se stejnou cestou oddálí.
- Z lesa jde odejít do krajiny, z ostatních hnízd vede do krajiny nový přechod.
- Přiblížení se skládá jako let do lesa (`nest-prechody-ui.js`): krajina, širší záběr místa a samotné místo, usazené podle změřených kotev, aby při prolnutí nic neposkočilo ani se nerozmazalo.
- Nejdřív jeden obraz krajiny a ukázka jediného přiblížení ke schválení, teprve potom další místa.

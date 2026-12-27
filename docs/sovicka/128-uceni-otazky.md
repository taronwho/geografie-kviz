## 128. Učení tvora: vlastní sada otázek, bez čekání (27. 12. 2026)

Přání uživatele 26. 12. 2026: „Chce to revizi otázek v hnízdě pro tvory. Tohle je dost na nic otázka, navíc se celkem dost dlouho načítala.“ Do té doby si Učení (mládě doma i dospělý v Sovím lese, oddíly 22 a 26) říkalo o otázku z kvízu: čekalo na Wikipedii (až 8 s) a z popisu vyřízlo jednu větu. Odpovědi bývaly neznámé a věty bez smyslu.

### Sada (`nest-uceni-otazky.js`)

- **779 ručně psaných otázek** jen pro Učení, ve 23 tématech: ptáci 59, plazi a obojživelníci 29, hmyz, pavouci a plži 33, savci 54, život ve vodě 24, pravěk 12, stromy, rostliny a houby 33 (příroda dohromady asi třetina), lidské tělo 38, vesmír 34, počasí a Země 30, svět 50, Česko 42, historie 40, vynálezy a věda 34, čísla a jednotky 35, umění a stavby 22, hudba 30, knihy a pohádky 40, film 23, báje 18, sport a hry 31, jídlo 32, jazyk a přísloví 36.
- Otázky jsou takové, na které se malý tvor ptá: zná je nebo rozumně odhadne běžný dospělý i větší dítě. Žádné odborné třídění, roky jen u věcí, které zná skoro každý. Ke každé patří **fakt**: celá pravdivá věta navíc (ne jen zopakovaná odpověď), kterou si tvor zapamatuje a říká ji v bublině, takže dává smysl i bez otázky.
- Jeden řádek = jedna otázka: `id|otázka|správná|špatná|špatná|špatná|fakt`. Otázka jedna věta do 80 znaků, možnosti do 28 znaků, fakt do 200 znaků (projde `Nest.cleanFact`), bez středníků, závorek a tří teček. Obsah hlídá `tests/nest-uceni.test.js`.
- **Nová otázka**: přidej řádek na konec tématu s dalším číslem. **Id se nemění a po smazání znovu nepoužije** (podle id si hra pamatuje, co už hráč měl). Špatné možnosti mají být uvěřitelné, ale určitě nesprávné, správná se nesmí poznat podle délky ani ze znění otázky. Čím si autor není jistý, to do sady nepatří. Vyhýbat se údajům, které se mění (počty obyvatel, rekordy, žijící lidé, hlavy států).
- Druhé čtení celé sady (27. 12. 2026) opravilo přes 80 otázek a nezávislá kontrola dvěma dalšími čteními ještě 54 (druhá obhajitelná možnost, oblíbené mýty, čeština), jména děl, autorů, hlavních měst a chemických značek jsou ověřené proti datům hry (`data/*.json`).

### Výběr (`nest-uceni-ui.js`)

- Okno se otevře **rovnou s otázkou**, nic se nenačítá a funguje i bez sítě. „Jiná otázka“ po špatné odpovědi je také hned.
- **Bez opakování**, dokud hráč neprojde celou sadu. Potom začne nové kolo, posledních 30 položených otázek (`TAIL`) v něm ještě počká, takže stejná otázka nikdy nepřijde dvakrát po sobě ani krátce po sobě. Při učení jednou za dva dny a jednou denně v lese vydrží sada roky.
- Zhruba **každá čtvrtá** otázka (`NEAR`) je z tématu blízkého druhu tvora: sovy a ptáci dostanou ptáky, plazi plazy, brouci a pavouci hmyz, chobotnice moře, raptor pravěk, robot vynálezy, dráček, fénix a další bájní tvorové báje (`nearTheme`). Ostatní jsou náhodně ze všech témat.
- Možnosti se pokaždé zamíchají.
- **Paměť** `mudrlant.nestLearn` = `{ used: [id otázek v tomto kole] }`, dál jedna pro mládě doma i tvory v lese a zvlášť pro každý účet (`postup-klice.js`). Stará paměť se převede sama: pořadí osmi dřívějších záložních otázek (`bank`) na stejné otázky v nové sadě, položky z kvízu (`ids`) se zahodí.
- K větě se i doma ukládá obor (`c.lt`), takže karta tvora umí ukázat větu z jeho oboru jako u učení v lese.
- Karta v záložce Navíc se jmenuje **Zvědavá otázka** (dřív Otázka z kvízu).

### Co zmizelo

Otázka z kvízu ze sítě pro Hnízdo (`question` v `app.js`), vyřezávání vět z Wikipedie (`learnFromQuiz`, `fromQuiz`) a osm záložních otázek v `nest.js` (`LEARN_BANK`, `learnQuestion`).

### Testy

`tests/nest-uceni.test.js` (sada, výběr, paměť), `tests/nest-novinky.test.js` a `tests/nest-moudrost.test.js` (odměny), v prohlížeči `tests/e2e-nest-novinky.test.js` (okno bez sítě s nejdelší otázkou, možnostmi a faktem na 360×640 i 390×780 světle i tmavě) a `tests/e2e-nest-moudrost.test.js` (učení v lese).

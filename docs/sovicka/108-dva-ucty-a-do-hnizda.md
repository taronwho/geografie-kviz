## 108. Dva účty na jednom telefonu a Do hnízda u obsazeného hnízda (24. 12. 2026)

Rozhodnutí uživatele z 24. 12. 2026 po kontrole Hnízda (místa a přechody tvorů).

### Každý účet má jen svoje Hnízdo (`nest-ucty.js`)

- **Chyba:** Hnízdo bylo v zařízení jen jedno. Kdo se na telefonu přihlásil po někom jiném, dostal do svého účtu i jeho tvory, peříčka
  a karty. Navíc první vejce má u každého hráče stejné id `e-prvni`, takže se při tom první tvorové obou hráčů slili v jednoho a jeden
  z nich zmizel. Totéž potkalo hosta, který se přihlásil do účtu, kde už Hnízdo měl.
- **Teď:** hraje se vždy Hnízdo pod `Nest.KEY`. Při změně účtu se odloží k účtu, kterému patří (`mudrlant.hnizdoUcty`), a vezme se to,
  které patří novému. Čí Hnízdo zrovna je, drží `mudrlant.hnizdoUcet` (`uid`, `met` = které účty už se zeptaly, `one` = u kterých je
  místní Hnízdo totéž jako v účtu).

| Co se stane | Hnízdo |
|---|---|
| Hráč bez přihlášení se přihlásí poprvé | přejde do účtu, jako dosud |
| Bez přihlášení si začal Hnízdo a v účtu už jedno má | spojí se: tvorové hosta zůstanou všichni zvlášť i s peříčky a věcmi |
| Odhlášení | zůstane na obrazovce, patří účtu, který se odhlásil |
| Totéž přihlášení znovu | pokračuje, nic se neztratí ani nezdvojí, i to, co hráč mezitím udělal |
| Přihlásí se jiný účet | první Hnízdo se odloží, nový účet vidí jen svoje |
| Jiný účet a není síť | na Dnes je „Načte se po připojení“, cizí Hnízdo ani nabídka prvního vejce se neukáže |
| První účet se vrátí | má svoje hned i bez sítě, a s posledními neodeslanými změnami |
| Vypršelé přihlášení | jako odhlášení |
| Dvě karty prohlížeče | druhá karta se přepne taky a zavře okno, které patřilo Hnízdu předchozího účtu |
| Smazání účtu | zmizí Hnízdo smazaného účtu, Hnízda ostatních v telefonu zůstanou |
| Plné úložiště | Hnízdo se nevymění a cizí se do účtu neodešle, zkusí se to znovu |

- **Poslední změna před odhlášením:** Odhlásit se nejdřív pošle Hnízdo do účtu (nejvýš 2,5 s, bez sítě hned). Co se poslat nestihlo, čeká
  odložené a pošle se při dalším přihlášení.
- **Bez Hnízda z účtu se nic nezakládá:** dokud účet neodpoví, zda Hnízdo má, je místo nabídky prvního vejce řádek „Načítá se z účtu“.
- **Spojení hosta s účtem** (`separate`): tvorové hosta dostanou nové id `<id>-h<otisk>`, semínko a čas návratu vývojáře se vezmou z účtu
  a jeho odměny přijdou jako jedna (`host|<otisk>`), takže podruhé nic nepřidají. Balíček karet, který ten den otevřeli oba, platí jednou.
  Příponu `-h` zná i poznávání původu vejce (`nest-par.js` `originOf`).
- **Přechod ze starší verze:** Hnízdo v telefonu patří účtu, který se naposledy ukládal (`mudrlant.bonussync`). Hnízda, která se smíchala
  dřív, už rozdělit nejde, zůstávají tak, jak jsou.
- **Účet se změní, když odpověď serveru teprve přijde** (přihlášení v druhé kartě): postup účtu se pod cizím přihlášením neodešle ani po
  odmítnutém tokenu (`owner` v `social.js`). Přijatý dárek, výměna nebo koupě se do Hnízda nového účtu nezapíše (`held` a `guard`), svému
  účtu ji po návratu doplní srovnání z oddílu [104](104-kontrola-vymen.md).
- **Špatné datum** (oddíl [107](107-hlidani-sklad-datum.md)): naměřený rozdíl hodin patří telefonu, změna účtu ho nemaže. Spojení Hnízda hosta
  s účtem se řídí skutečným dnem.
- **Stáhnout moje data** nemá v souboru Hnízda ostatních účtů.
- **Ostatní části postupu se nemění.** XP, odznaky, Pas, Statistiky, Skládačka a poznané položky jsou dál společné pro zařízení
  (oddíl [85](85-karetni-duel.md), Účty na jednom zařízení).

### Do hnízda se u obsazeného hnízda nejdřív zeptá (`nest-misto-ui.js`)

- **Chyba:** Do hnízda u vejce ze skladu vyměnilo vejce, které se v hnízdě zahřívalo, bez jediné otázky. Vzít do hnízda u dospělého z lesa
  stejně tiše poslalo do lesa toho, kdo v hnízdě bydlel.
- **Teď okno „Hnízdo je obsazené“:** nahoře, kdo je v hnízdě teď a kolik mu zbývá („Líhnutí za 3 dny“), pod ním, kdo přijde nově, a jedna
  věta, co s prvním bude. Vymění se až po klepnutí na Vyměnit. Nechat nic nezmění a z profilu se vrátí do profilu.
- **Vejce, které uvolní místo,** se vrátí do skladu a zahřáté dny mu zůstanou. Dospělý odejde do Sovího lesa.
- **Víc hnízd:** je-li některé volné, jde vejce do něj bez ptaní (víc volných = výběr jako dřív). Jsou-li obsazená všechna, okno „Všude je
  obsazeno“ ukáže vejce ve všech hnízdech i s dny do líhnutí a hráč vybere, které se vymění. Dřív to zkusilo jen dub, takže s dospělým
  v dubu a vejcem v lípě hráč četl jen, že má dospělého poslat do lesa.
- **Vejce nic neprozradí:** okno píše jen to, co je vidět ve skladu (Běžné vejce, Vzácné vejce, u super vzácného jméno vejce), a dny do
  líhnutí. Druh ani barvu dospělého ne. Vejce, u kterého je předem dané, kdo se vylíhne, jde dál do Tajemného hnízda a nevyměňuje se.
- **Změní-li se něco, než hráč potvrdí** (jiné zařízení, druhá karta), okno se zeptá znovu. Vymění se jen to, co hráč viděl.
- **Pravdivé texty:** Poslat do Sovího lesa říkalo, že zpátky jde tvor jen do prázdného hnízda. Jde i výměna s dospělým, takže teď: „Zpátky
  ho můžeš vzít, když v hnízdě nebude vejce ani mládě.“ Šedé Vzít do hnízda řekne, na co čekat a kdo tam teď je (`Nest.bringBlock`),
  stejnou větu má i hláška z kartičky v lese. Totéž u krmítka a domovů.

### Dárek na cestě po zrušení přátelství (záměr)

Tvor, kterého hráč pošle kamarádovi, jde přijmout i potom, co přátelství skončí. Dárek je od odeslání slíbený, darující ho už v Hnízdě nemá.
Nabídku výměny po zrušení přátelství přijmout nejde (tam by dával i druhý hráč), jen odmítnout nebo zrušit. Blokování je něco jiného: dárek
od blokovaného hráče se ve schránce neukáže, nejde přijmout a po 30 dnech si ho darující může vzít zpět.

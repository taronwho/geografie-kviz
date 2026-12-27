## 40. Větší zásoba běžných věcí a okno Zásoba je plná (8. 12. 2026)

Přání správce hry: „Limit dej prosím na 60. A když to bude plné, vyskočí okno, že musí hráč něco spotřebovat nebo prodat v Tržnici.“

- **Strop 90** (`COMMON_CAP` v `nest.js`, dřív 30, od 8. 12. 2026 60, od 27. 12. 2026 90, protože běžných druhů je 58 místo 34, oddíl 138): počítá se součet všech běžných věcí (`tier: 'basic'`, `commonCount`): obyčejné
  jídlo, barevné kuličky, obyčejná péče a hračky. Léky, vzácné věci (lékárnička, posilovače, babička sova), výbava (šála), výzdoba
  a materiál na stavbu se do stropu nepočítají; léky, výbavu a výzdobu jde v Tržnici koupit i při plné zásobě.
- **Odměny nad strop** se dál mění v peříčka (1 peříčko za kus) při zápisu odměny (`grant`): hry, péče, Burza (oddíl 34), dárky
  a balíček od Mudrlanta (oddíl 34b). Uložená odměna má počet věcí a peříček už spočítaný, takže se starší odměny nepřepočítávají
  a vyšší strop platí jen pro nové odměny a nákupy. Server strop Hnízda nehlídá (čte uložené odměny), schéma se nemění.
- **Nákup při plné zásobě** (`buyItem` v `nest-trznice.js`): běžná věc nejde koupit, výsledek má `full: true`, `common` (kolik běžných
  věcí hráč má) a důvod „Zásoba je plná (90 z 90).“ Plná zásoba má přednost před nedostatkem peříček, aby hráč dostal stejné okno.
- **Okno Zásoba je plná** (`openFull` v `nest-trznice-ui.js`): klepnutí na běžnou věc v Tržnici (záložky Zboží i Pamlsky) při plné
  zásobě otevře místo potvrzení nákupu okno s košíkem zásoby, větou „Běžných věcí máš 90 z 90. Než koupíš další, něco spotřebuj na tvora
  nebo prodej v Tržnici.“, poznámkou „Léky, výbavu a výzdobu koupíš i tak.“ a tlačítky **Zpět** a **Prodat věci**.
  Prodat věci přepne Tržnici na záložku Prodat (oddíl 36) na začátek seznamu. Stejné okno vyskočí i u rychlého nákupu z karty pod
  scénou v Hnízdě (Koupit za X); tam Prodat věci otevře Tržnici rovnou na záložce Prodat. Okno se vejde bez posouvání na 360 × 640
  i 390 × 780 ve světlém i tmavém režimu.
- **Testy**: `tests/nest.test.js` („strop běžných věcí: nad 90…“), `tests/nest-burza.test.js`, `tests/nest-mudrlant.test.js`,
  `tests/e2e-nest-trznice-prodej.test.js` (okno při plné zásobě, Prodat věci), `tests/e2e-nest.test.js` (Vývojář přidá i nad strop)
  a `tests/e2e-nest-mudrlant.test.js` (balíček nad zásobu).

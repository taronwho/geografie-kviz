## 26. Proměna do další fáze a nádechy barev od mláděte (1. 12. 2026)

Přání hráče: „Možná by vždycky měl hráč vidět ten přechod mezi jednotlivými stářími tvorů… aby tam byl ten efekt toho, že se změní, než
že přijde do hnízda a tam už je najednou tvor jiné barvy. A ty nádechy barev by se možná mohly trošičku projevit už i u mláděte.“
(Logika `nest.js` `growStep`, `markGrown`, `c.ps`, `fateOf`, `noteFates`, `omenOf`, `lookOf`, `colorInfo`; animace `nest-promena.js`,
napojení `nest-ui.js` `startMorph`; zajiskření `nest-album.js` `sparkle`; vzhled `src/input.css` `.hn-morph-*`, `.hn-omen-star`; obrázky
`scripts/hnizdo-barvy.py`; testy `tests/nest-promena.test.js`, `tests/e2e-nest-promena.test.js`.)

- **Kdy**: kdykoli tvor povyroste do další fáze (holátko → mládě → odrostlé mládě → dospívající → dospělý; u sov holátko → mládě →
  mladá sova → dospívající → dospělá), hráč při příštím pohledu na tvora v hnízdě v dubu, v lípě, ve skále či ve Vánočním krmítku
  uvidí proměnu, i když přijde až za několik dní. Líhnutí má vlastní animaci (holátko se zapíše jako viděné). Povyrostl-li tvor mezitím
  o víc fází, ukáže se od poslední viděné fáze: mezikroky rychle za sebou (asi za 1,2 s), poslední krok v plné délce. Při hlídání
  babičkou sovou (tvor spí) proměna počká.
- **Jak**: tvor se ukáže ve staré podobě (stará fáze se starým nádechem, velikost jako na konci té fáze), kolem naroste záře
  a kroužek točících se jisker, stará podoba se nadechne, zmenší a natáhne vzhůru a zmizí ve světle (kokon); z něj se vynoří nová podoba
  (nová fáze, nová barva) s pružným dosednutím, rozletí se lístky a jiskry. Nad hlavou se ukáže hláška v rodě tvora: „Povyrostl!“ /
  „Povyrostla!“ s názvem fáze („Odrostlé mládě“), v dospělosti s barvou „Je z něj Kostlivý dráček!“, „Je z ní Růžová slepice!“,
  „Je z něj Zlatý třpytivý robot Šroubek!“ (pod ní „Super vzácné“, u vzácné barvy „Vzácná barva“), bez barvy „Je z ní dospělá sova!“.
  Celkem asi 3,5 s. Jen transform a opacity (Web Animations), při „omezit pohyb“ jen prolnutí staré podoby do nové, záře a hláška.
  Klepnutí na scénu (i tlačítko Zpět) proměnu přeskočí a tvora přitom nepohladí; hláška pak ještě chvíli zůstane.
- **Návaznost**: proměna běží dřív než okno dospělosti a odhalení sběratelské karty (`busy`); ty se otevřou, až proměna skončí nebo ji
  hráč přeskočí. Nové vykreslení obrazovky běžící proměnu dokončí.
- **Uložení**: `c.ps` = poslední fáze, kterou hráč u tvora viděl (1–5). Zapíše se hned na začátku proměny (`Nest.markGrown`), takže se
  neopakuje ani po odchodu z obrazovky. Sloučení zařízení bere vyšší `ps` (proměna viděná na jednom zařízení se na druhém nezopakuje;
  když ji neviděl nikdo, ukáže se jednou). Starší uložení bez `ps` dostane fázi, kterou tvor má (bez proměny); dřívější záznam
  v `localStorage` (`mudrlant.hnizdo-faze`, jen záblesk) se už nepoužívá. Vývojářská změna fáze nahoru proměnu ukáže, dolů ne.
- **Nádechy od mláděte**: nádech běžné barvy, ke které se tvor kloní (`leanOf`), má už mládě (velmi slabě), odrostlé mládě (slabě)
  a dospívající (výrazně, jako dřív). Barva se během růstu může ještě změnit (pamlsky) a nádech to hned ukáže. Pro vzácné barvy,
  třpytivou a vzory jen nenápadná nápověda: hra ví, kam tvor míří (`fateOf` = `rollColor` ze semínka a id, jaká by barva byla, kdyby
  dospěl teď; počítá se při načtení a ustálení a drží jen v paměti, neukládá se). Míří-li ke **Rubínové či Ledové**, má jemný nádech té
  barvy (slabší než běžný) a info o tvorovi řekne jen „Má zvláštní jemný nádech, kdo ví, co z něj bude.“ Míří-li k **třpytivé či vzoru**,
  vypadá jako ostatní (nádech běžné barvy), jen občas tajemně zajiskří (dvě jiskřičky v obrysu tvora, jednou za asi 10–13 s; při
  „omezit pohyb“ slabá tečka; vzhled `druh~barva~jiskra`) a info o tvorovi přidá „Něco se v něm chystá.“ / „Něco se v ní chystá.“
  Holátko je vždy původní. Šance na barvy se nemění.
- **Obrázky**: předpočítané skriptem (`python3 scripts/hnizdo-barvy.py <druh …> --phases=2,3`; fáze 4 vzácné `--phases=4
  --colors=rubinova,ledova`) pro všech 13 super tvorů, tělo, 5 výrazů (vč. pootevřeného oka) a křídla, 10 běžných a 2 vzácné barvy;
  náhled `--tints=soubor.png` (druh × barva × fáze 2–5). Zkoušel se i levnější nádech v CSS (barevná vrstva v masce scény s režimem
  míchání): obarví ale i oči, zobák, oheň fénixe a bříška a musel by se přidat všude, kde se tvor kreslí (scéna, řádek na Dnes, les,
  foťák, karta), proto zůstala hotová WebP. **Velikost**: `icons/hnizdo/barvy/` vzrostla asi z 18 na 38 MiB (limit testu 42 MiB).
  Hráč stahuje jen obrázky svého tvora v jeho dnešním nádechu (sada fáze a barvy asi 75 kB, do mezipaměti se ukládá až při použití),
  větší je jen nasazení na GitHub Pages; nižší kvalita WebP by ušetřila jen asi pětinu a viditelně zhoršila velké obrázky tvorů.
- **Tipy Mudrlanta**: Proměna tvora (kdo má Hnízdo) a v tipu Barevné pamlsky věta o nádechu už na mláděti.
- **Opravy 1. 12. 2026 ve stejné várce**: bublina tvora (pet reakce, „?“, „Hmpf!“) má vlastní třídu `.hn-speech` (dřív sdílela `.hn-say`
  s rámečkem „Pamatuju si“, jehož pozadí a pozice kreslily vlevo nahoře prázdný tmavohnědý obdélník) a posune se celá dovnitř scény
  (`part(..., { fit })`), ocas míří k hlavě; e2e kontrola u malého i velkého tvora na 360×640 a 390×780. Panel tvora pod Sovím lesem:
  jméno, druh a povaha mají celou šířku, tlačítka Dárek a Do hnízda (i Hotovo při stěhování) jsou pod nimi v jednom řádku, slovo
  se neláme uprostřed. Přetažení na tvora mají všechny karty zdarma (Pomazlit se, Pohladit znovu, Uspat znovu, miska s vodou,
  olejíček robota); e2e test přetáhne myší i prstem každý druh karty (jídlo, barevný pamlsek, péče, hračka, spánek, voda, Navíc,
  posilovač, babička sova, dečka a teplý kámen u vejce).

## 132. Hnízdo: potřeby opravdu ubývají (27. 12. 2026)

Přání uživatele: „v tom hnízdě by to chtělo, aby bylo nějak víc vidět, jak ubývají ty bary potřeb tvora“.

### Proč to nebylo vidět

- Hodnota se počítala jen v celých dnech (100, 75, 50, 25, 0). Kdo chodí každý den, viděl ráno u všech potřeb stejných 75 % a přes den se nehnulo nic.
- Při každém otevření Hnízda se ukazatele naplnily od nuly nahoru, takže to vypadalo, že potřeb přibývá.
- Proužek byl vysoký 5 px.

### Jak to je teď

- **Políčko je nádoba.** Celé políčko potřeby se plní barvou, hladina ukazuje, kolik zbývá: zelená (od 60), medová (od 36), jantarová (od 16), červená.
- **Hladina klesá podle hodin** od poslední péče, každá potřeba jinak rychle. Po dni zbývá: voda 42, jídlo 50, spánek 54, hra 58, čistota 66 (`LEFT`). Po pátém dni bez péče je prázdno, tehdy přichází nemoc (`Nest.SICK_AFTER`).
- **Po návratu** začne hladina tam, kde ji hráč viděl naposledy, zhoupne se a klesne na dnešní hodnotu. Co mezitím ubylo, zůstane chvíli proužkované. Po péči hladina zase stoupne, i když si hráč s tvorem hraje podruhé.
- Ikonka potřeby, které je málo, se občas zakývá. S vypnutým pohybem se nic nehýbe, hladina je rovnou na místě.
- Dokud na dnešek není hotovo, nádoba není plná (nejvýš 88), ani když se pečovalo pozdě večer. Hotové políčko pozná hráč podle pečeti a zeleného okraje.

**Pravidla péče se nezměnila:** stačí jednou za den, nemoci, růst i odměny jdou dál podle celých dnů (`Nest.needView`). Je to jen vzhled, žádný tlak.

### Kód

- `nest-ukazatele-ui.js`: `leftAfter` (spád), `hoursSince` (hodiny od péče, dny s babičkou sovou se nepočítají), `create` → `fill`, `refill`, `keep`, `tank`. Volá ho `nest-ui.js` (`needFills`, `refillNeed`, `fills`), vzhled `.hn-tank` v `src/input.css`.
- Čas péče a naposledy viděná hladina jsou jen v telefonu (`mudrlant.nestUkazatele`, nejvýš 16 tvorů). Na druhém zařízení se počítá od poledne dne, kdy se pečovalo.
- Testy: `tests/nest-ukazatele.test.js`, v prohlížeči `tests/e2e-nest-novinky.test.js`.

### Další potřeby: návrh, nepostaveno

Šestá povinná potřeba se nedoporučuje. Povinných je pět a k nim až pět nepovinných záložek, další by z péče udělala povinnost. Místo ní **Přání dne**: každý den si tvor přeje jednu věc navíc, pokaždé jinou (určitou dobrotu, hračku, procházku, pohádku, slunění, společnost jiného tvora). Kdo ho splní, dostane radost a drobnou odměnu, kdo ne, nepřijde o nic a zítra je přání jiné. Dává to smysl novým předmětům i výchově (oddíl 130.3).

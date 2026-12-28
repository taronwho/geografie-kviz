## 117. Psané odpovědi: běžné názvy místo úředních, část názvu a zpětné uznání tipu (25. 12. 2026)

Podnět uživatele: Tajemná otázka odmítla tip s běžným názvem věci a ani neřekla, že je blízko, i když byl věcně správně.

- **Běžné názvy** (`commonNameForms` v `quiz-core.js`, platí pro všechny psané odpovědi na název): stejné obecné slovo jinak (`SAME_WORDS`: dalekohled a teleskop, jev a efekt, nemoc a choroba), vynechaný malý přívlastek uprostřed (Krugerův národní park a Krugerův park) a ruční tabulka `COMMON_NAMES`. Tvar, který sedí i na jinou položku tématu, se neuzná (`commonNameShared`).
- **Část názvu** (`isPartialAnswer`, jen Tajemná otázka): samotné výrazné slovo z názvu se nepočítá jako tip a hra napíše, že je blízko, ale není to celý název. Od 28. 12. 2026 bez stropu upozornění a s širším pojetím blízkého tipu (oddíl 156). Jen druh věci (teleskop) nestačí.
- **Zpětné uznání** (`healMystery` v `app.js`): při otevření dnešní otázky se dřívější odmítnuté tipy posoudí znovu. Uznaný tip platí s nápovědami, které hráč viděl, pozdější tipy odpadnou, XP se připíše. Server opravu převezme od schématu 111 (`supabase/aktualizace-110-na-111.sql`).
- Testy: `tests/quiz-core.test.js`, `tests/mystery.test.js`, `tests/sql-mystery.test.js`, `tests/e2e-mystery.test.js`.

## 189. Vstup do účtu: věk, podmínky a přezdívka (30. 12. 2026, schéma 142)

Účet je od 16 let, hra bez účtu je pro všechny bez omezení. Rozhodnutí uživatele z 30. 12. 2026: přezdívku si hráč vybere hned po prvním přihlášení a jméno z Googlu se nikde neukáže.

- **Okna** (`vstup-ucet.js`): před přihlášením přes Google měsíc a rok narození, nic není předvyplněné a okno neříká, kde je hranice. Potom souhlas s odkazy na Podmínky použití a Ochranu osobních údajů (`soukromi.html`), teprve pak Google. Den se neptá, takže v měsíci šestnáctých narozenin účet ještě nejde.
- **Nízký věk:** „Účet zatím nejde použít“ a hra bez účtu. Další pokus se 24 hodin neptá znovu na datum (`mudrlant.vstup`, pole `stop`).
- **Co se ukládá:** datum nikde, ani v telefonu. V telefonu je `mudrlant.vstup` (verze podmínek a čas potvrzení, platí 30 minut pro návrat z Googlu) a `mudrlant.vstupUcty` (číslo účtu a přijatá verze). Na serveru tabulka `account_terms`: verze podmínek a kdy je hráč přijal.
- **Stávající účty:** po otevření hry jednou totéž okno. Nemá křížek, zavře ho souhlas nebo odhlášení. Počká, až na úvodní obrazovce nic jiného neběží. Pod 16 let jde datum opravit, stáhnout data nebo účet smazat. Postup v telefonu po takovém smazání zůstane jako hra bez účtu.
- **Nová verze podmínek:** změní se `VERSION` ve `vstup-ucet.js` i „Platí od“ v `soukromi.html` (hlídá `tests/vstup-ucet.test.js`). Kdo přijal starší verzi, uvidí jen souhlas, na věk se hra znovu neptá.
- **Přezdívka:** nový účet dostane od serveru „Hráč 1234“ (`handle_new_user`). Okno „Jak ti mají ostatní říkat?“ se u takové přezdívky ptá při každém otevření, dokud si ji hráč nevybere, a nejde zavřít. Návrh podle jména z Googlu zmizel.
- **Okno bez křížku:** `showDialog` má volbu `lock` (nezavře ho klepnutí vedle, Escape ani Zpět v telefonu).
- **Server** (`supabase/aktualizace-141-na-142.sql`): `account_terms`, `my_terms`, `accept_terms`, `handle_new_user`, `osobni_uklid` (technické chyby 90 dní, nahlášení rok, upozornění 14 dní, každou hodinu přes pg_cron), `report_push_items` (upozornění provozovateli na nahlášeného hráče), souhlas v `export_my_data`, `delete_my_account` maže i záznamy o upozorněních. Dokud server funkce nemá (404), okno se nikoho neptá.
- **Testy:** `tests/vstup-ucet.test.js`, `tests/e2e-vstup.test.js`, `tests/sql-vstup.test.js`.

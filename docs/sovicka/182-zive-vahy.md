## 182. Váhy: živý stánek a pohyblivý Mudrlant (30. 12. 2026)

Hráč: „Celkově by ta hra mohla být víc animovaná, vypadá to moc staticky.“ Z návrhů vybral živý stánek i Mudrlanta. Kód je v `vahy-stanek-ui.js`, pohyb v `src/input.css` (oddíl Váhy), obrázky v `docs/obrazky/141-zive-vahy.md`.

### Co se hýbe

- **Stánek**: pět luceren se houpe a jejich světlo se mění, lem stříšky se vlní po vroubcích (jen protažení dolů, takže pod ním nic nechybí), prázdné misky se jemně kývají.
- **Mudrlant** (`data-poza`): v klidu dýchá a mrká, za položeným závažím otočí hlavu (`zira`, 1,3 s), při vážení a před výsledkem napjatě sleduje váhu.
- **Závaží** při dopadu otřese pultem a zvedne trochu prachu.
- **Zvážit a Hotovo**: vahadlo se nejdřív 0,9 s kolébá na obě strany (`teaseAt`), pak teprve klesne.

### Pravidla

- **Dopad vypadá u všech závaží stejně.** Větší otřes u těžkého by prozradil, co má hráč teprve odhadnout.
- **Reakce sedí k výsledku** (hlídá test): radost u Trefy, Skoro trefy a Blízko, klid u Slušného odhadu, drbání na hlavě u Příště líp. Po zkušebním vážení se raduje jen z rovnováhy, u velkého rozdílu se drbe.
- Mudrlant stojí co nejvíc vpravo od misky, ale celý v záběru (`placeLeft`).
- Pohybuje se jen `transform` a `opacity`, vše v `prefers-reduced-motion: no-preference`. Při omezeném pohybu se vahadlo nakloní hned a Mudrlant jen změní pózu.

## 120. Hnízdo – jednorožec se zvednutou nohou (26. 12. 2026, bez generování)

Přání uživatele 26. 12. 2026: jednorožec nemá křídla, a tak neměl žádnou zvláštní polohu. Místo roztažení křídel zvedne přední nohu, ve hře při pohlazení i na kartě (stejná šance jako křídla, asi 5 % karet).

- Obrázky dělá `python3 scripts/hnizdo-noha.py` z hotových těl: vyřízne zadní z předních noh, ohne ji podle nové osy a uloží jako vrstvu `hnizdo-jednorozec-<2–5>-kridla[-<barva>].webp` s maskou `-kridla-scena.webp`. Jméno vrstvy je stejné jako u křídel, takže ji scéna, karta i přednačtení používají bez zvláštního kódu. Po každé změně těla nebo barev se skript pustí znovu.
- V kódu: `LEG_SPECIES` a `hasLeg` v `nest.js` (`hasWings` je pro ně také pravda), věta na kartě „Zvedl nohu!“ (`nest-cards.js` `poseNote`). `SPECIES.jednorozec.wings` zůstává `false`.
- Dřív uložené pózy karet (`kr.o`) se nemění.

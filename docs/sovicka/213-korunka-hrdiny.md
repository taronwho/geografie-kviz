## 213. Korunka na kartě zvoleného hrdiny (1. 1. 2027, bez změny schématu)

Hrdina duelu může být v balíčku i jako obyčejná karta (rozhodnutí uživatele 1. 1. 2027: „Zůstat s korunkou“). Aby bylo jasné, že jde o téhož tvora, má jeho karta na jmenovce malou zlatou korunku.

- Korunku má nejvýš jedna karta hráče, ta s `ref` rovným `hero.ref`. Půjčená karta stejného druhu ani karta soupeře ji nemá.
- `Karta.setHero(ref)` volá výběr balíčku (`duel-vyber-ui.js`) a deska (`duel-deska-ui.js`) před kreslením, takže korunka je v balíčku, v ruce i na poli a po změně hrdiny hned přeskočí.
- Čtečka říká „tvůj hrdina“, okno karty „zároveň tvůj hrdina“.
- Stojí na jmenovce mezi útokem a výdrží, protože nahoře zakrývala symboly schopností. V HTML je až za jménem: `duel-mrizka-ui.js` měří písmo podle prvního prvku jmenovky.

Na síle karty ani hrdiny se nic nemění. Hlídá `tests/e2e-duel-hrdina.test.js`. Obrázky jsou v docs/obrazky/161.

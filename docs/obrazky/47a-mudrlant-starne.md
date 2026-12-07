## Mudrlant stárne (sova podle dní ve hře) – ✅ dodáno, zapojeno

Zdroje `branding/sova-vek-2.jpg` … `sova-vek-5.jpg` (úprava `branding/sova-bez-monoklu.jpg`, stejná póza): Zkušený mudrc (365 dní hraní),
Šedivějící mudrc (730), Stařešina (1095), Pradávný Mudrlant (1825). `python3 scripts/owl-age.py` z nich vyrobí `icons/logo-vek<n>.webp`
(monokl přenesený z původní sovy) a `icons/logo-vek<n>-bez-monoklu.webp` v rámu loga, barvy obleku
`ONLY=logo-vek2,logo-vek2-bez-monoklu,… python3 scripts/owl-robes.py` (oči se nepřebarví). Stupně a texty: `look.js AGE_STAGES`,
zobrazení `look-owl.js` (část `age=n` v textu sovy), oslava `app.js noteAge`, náhled ve vývojářském režimu (Věk sovy).

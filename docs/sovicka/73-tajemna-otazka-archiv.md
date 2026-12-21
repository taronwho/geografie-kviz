## 73. Tajemná otázka: včerejší záhada jen do otevření, minulé dny v archivu (21. 12. 2026)

Přání hráče (21. 12. 2026): štítek Záhada s včerejší odpovědí na záložce Dnes se má ukazovat jen do chvíle, než ho hráč otevře. Jakmile se
jednou podívá, zmizí. K minulým záhadám se má jít dostat z dnešní tajemné otázky přes archiv.

### Včerejší záhada na úvodu

- Štítek Záhada (čekající odměny na záložce Dnes, `mystery-reveal`) se ukáže druhý den, když hráč tajemnou otázku hrál nebo aspoň otevřel.
- Po prvním otevření (`openMystery({ past: true })` v `app.js`) se záznamu dne zapíše `dismissed` (`seenMysteryReveal`) a štítek zmizí.
  Skrýt ho jde i bez otevření křížkem v okně Co dnes čeká (`mystery-dismiss`).
- Obrazovka včerejší záhady má místo tlačítek Skrýt z úvodu a Dnešní otázka jen Dnešní otázka.
- Test: `tests/e2e-mystery.test.js` (druhý den: po otevření je `dismissed` a štítek na úvodu není).

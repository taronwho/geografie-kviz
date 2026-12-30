## 190. Kratší texty otázek, víc fotek u slohů a korektura češtiny (30. 12. 2026)

Přání uživatele z 30. 12. 2026 po hraní Dnešních otázek a Tajemné otázky.

## 190.1 Text otázky bez posouvání
- Popis v otázce má nejvýš `SCREEN_TEXT_LENGTH` (280) znaků, krátí se jen po celých větách (`quiz-core.js` `shortenText`, stejná cesta jako u Karetního duelu s 220 znaky). Jediná dlouhá věta zůstane celá.
- Zbylé věty jsou v nápovědě Další věty, i ta má nejvýš tolik znaků.
- Otázky dne, výzvy a turnaj od `SHORT_TEXT_FROM` (31. 12. 2026), trénink hned. Tajemná otázka má vlastní nápovědy a zůstává.

## 190.2 Fotky slohů se střídají
- Každý architektonický sloh měl jedinou fotku (historismus vždy Grand Central Terminal), proto se otázky zdály pořád stejné.
- `topics/architektura.js` `EXAMPLES` = ručně vybrané známé stavby slohu, `exampleVariant` vymění fotku i údaj Na obrázku. Která to bude, určí pořadí možností otázky, takže ji všichni vidí stejně a los otázek se nemění.
- Od `EXAMPLES_FROM` (31. 12. 2026), trénink hned. Fotky s nápisem nebo rozmazaným místem se nepoužijí. Údaj Slavná stavba jmenuje stavbu na obrázku.

## 190.3 Nápovědy a možnosti
- Tajemná otázka nedává nápovědu bez obsahu („Nejde o odlišnou odrůdu.“): `mystery.js` `isHollow`, od `HOLLOW_FROM` (31. 12. 2026).
- U míst se mezi možnosti přednostně berou místa ze stejného státu: `topics/zemepis.js` `SAME_LAND`, od `SAME_LAND_FROM` (31. 12. 2026).

## 190.4 Korektura češtiny
- Čtyři nezávislé kontroly prošly texty hry, Hnízda, příběhů a otázek podle Internetové jazykové příručky (https://prirucka.ujc.cas.cz/).
- Zásady, které z nich platí dál: názvy míst ve hře jsou „na Burze“ a „z Burzy“, výrok uvnitř věty je v uvozovkách, místo mužského rodu neutrální znění, dvě samostatné barvy se spojovníkem (černo-bílý), „vánoční vejce“ s malým písmenem, posilovač (ne urychlovač), kolo (ne období) v textech pro hráče Dobývání.

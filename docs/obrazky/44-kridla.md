## 44. Hnízdo – křídla (protřepání) (č. 930–981)

**Stav: dodáno, zapojeno (29. 11. 2026).** Všech 52 snímků je v `branding/hnizdo/`, `scripts/hnizdo-art.py` z nich dělá `icons/hnizdo/<tělo>-kridla.webp` a `<tělo>-kridla-scena.webp`, hra je v `nest-ui.js` (protřepání v klidu a jako jedna z reakcí na pohlazení, v hnízdě i v Sovím lese).

Ke každému tělu sovy od fáze 2 (mládě) do 5 (dospělá) jeden snímek, na kterém sova trochu zvedne a roztáhne křídla jako při protřepání peří; jinak je obrázek stejný. Holátko (fáze 1) křídla skoro nemá, má jen chmýří: protřepe se kódem (načepýření a odletující chmýří), snímek nepotřebuje. Vznikly v Seedream 5.5 (flow `z9RwWAm8DBjyQtzr0wQv`, uzly `hnizdo-<druh>-<fáze>-kridla`) jako úprava hotového těla: přiložit **jen** dané tělo (uzel těla, ze kterého vznikly i výrazy), 1 : 1, 1K, neprůhledné pozadí, jedna varianta. Model hlavu, oči a tělo mimo křídla většinou zachová pixel po pixelu; asi u třetiny obrázek celý o pár pixelů posune, zvětší nebo pootočí – to skript vyrovná (afinní zarovnání podle obličeje). U sovy pálené dospělé (č. 941) se křídla napoprvé skoro nepohnula, proto vznikla jednou znovu (uzel „hnizdo-palena-5-kridla (opakování)“).

Ve hře se z obrázku použije jen to, co se změnilo: vrstva s křídly (jinde průhledná, oči a obličej vždy z těla, takže pod ní dál fungují výrazy a mrkání) a vlastní maska scény celé sovy se zvednutými křídly (křídla sahají za obrys těla). Mimo křídla je maska scény stejná jako maska těla. Při protřepání se snímek s křídly a tělo střídají natvrdo (dvakrát zvednout a složit, asi 0,6 s) a ve stejném okamžiku se vymění maska scény; tělo se k tomu přikrčí a zavrtí.

Prompt (stejný pro všechny, soubor `<tělo>-kridla.png`):

```text
Edit the attached owl image. Keep absolutely everything identical – the same owl, pose, size, position, head, face, eyes, beak, body, legs, feet, feathers, colors, outline, sticker border and plain dark grey background #2d3034 – and change ONLY the wings: both wings slightly lifted away from the body and spread a little outward, the wing feathers fluffed up, as in the middle of a quick happy feather ruffle. The wings stay attached at the same shoulders and keep their colors and markings; the thick dark outline and the thin cream sticker border follow the new wing outline. Do not move, resize, crop or redraw anything else: the head, face, eyes, beak, chest, legs and feet stay exactly in place, pixel for pixel. No text, no letters, no watermark. Square image, aspect ratio 1:1, 1024 × 1024 px, the same framing as the attached image. --ar 1:1
```

| č. | Soubor | Přiložit |
|---|---|---|
| 930 | `hnizdo-sycek-2-kridla.png` | `hnizdo-sycek-2.png` (Sýček obecný – mládě) |
| 931 | `hnizdo-sycek-3-kridla.png` | `hnizdo-sycek-3.png` (Sýček obecný – mladá sova) |
| 932 | `hnizdo-sycek-4-kridla.png` | `hnizdo-sycek-4.png` (Sýček obecný – dospívající) |
| 933 | `hnizdo-sycek-5-kridla.png` | `hnizdo-sycek-5.png` (Sýček obecný – dospělá) |
| 934 | `hnizdo-pustik-2-kridla.png` | `hnizdo-pustik-2.png` (Puštík obecný – mládě) |
| 935 | `hnizdo-pustik-3-kridla.png` | `hnizdo-pustik-3.png` (Puštík obecný – mladá sova) |
| 936 | `hnizdo-pustik-4-kridla.png` | `hnizdo-pustik-4.png` (Puštík obecný – dospívající) |
| 937 | `hnizdo-pustik-5-kridla.png` | `hnizdo-pustik-5.png` (Puštík obecný – dospělá) |
| 938 | `hnizdo-palena-2-kridla.png` | `hnizdo-palena-2.png` (Sova pálená – mládě) |
| 939 | `hnizdo-palena-3-kridla.png` | `hnizdo-palena-3.png` (Sova pálená – mladá sova) |
| 940 | `hnizdo-palena-4-kridla.png` | `hnizdo-palena-4.png` (Sova pálená – dospívající) |
| 941 | `hnizdo-palena-5-kridla.png` | `hnizdo-palena-5.png` (Sova pálená – dospělá) |
| 942 | `hnizdo-kalous-2-kridla.png` | `hnizdo-kalous-2.png` (Kalous ušatý – mládě) |
| 943 | `hnizdo-kalous-3-kridla.png` | `hnizdo-kalous-3.png` (Kalous ušatý – mladá sova) |
| 944 | `hnizdo-kalous-4-kridla.png` | `hnizdo-kalous-4.png` (Kalous ušatý – dospívající) |
| 945 | `hnizdo-kalous-5-kridla.png` | `hnizdo-kalous-5.png` (Kalous ušatý – dospělá) |
| 946 | `hnizdo-vyr-2-kridla.png` | `hnizdo-vyr-2.png` (Výr velký – mládě) |
| 947 | `hnizdo-vyr-3-kridla.png` | `hnizdo-vyr-3.png` (Výr velký – mladá sova) |
| 948 | `hnizdo-vyr-4-kridla.png` | `hnizdo-vyr-4.png` (Výr velký – dospívající) |
| 949 | `hnizdo-vyr-5-kridla.png` | `hnizdo-vyr-5.png` (Výr velký – dospělá) |
| 950 | `hnizdo-snezna-2-kridla.png` | `hnizdo-snezna-2.png` (Sovice sněžná – mládě) |
| 951 | `hnizdo-snezna-3-kridla.png` | `hnizdo-snezna-3.png` (Sovice sněžná – mladá sova) |
| 952 | `hnizdo-snezna-4-kridla.png` | `hnizdo-snezna-4.png` (Sovice sněžná – dospívající) |
| 953 | `hnizdo-snezna-5-kridla.png` | `hnizdo-snezna-5.png` (Sovice sněžná – dospělá) |
| 954 | `hnizdo-kulisek-2-kridla.png` | `hnizdo-kulisek-2.png` (Kulíšek nejmenší – mládě) |
| 955 | `hnizdo-kulisek-3-kridla.png` | `hnizdo-kulisek-3.png` (Kulíšek nejmenší – mladá sova) |
| 956 | `hnizdo-kulisek-4-kridla.png` | `hnizdo-kulisek-4.png` (Kulíšek nejmenší – dospívající) |
| 957 | `hnizdo-kulisek-5-kridla.png` | `hnizdo-kulisek-5.png` (Kulíšek nejmenší – dospělá) |
| 958 | `hnizdo-vyrecek-2-kridla.png` | `hnizdo-vyrecek-2.png` (Výreček malý – mládě) |
| 959 | `hnizdo-vyrecek-3-kridla.png` | `hnizdo-vyrecek-3.png` (Výreček malý – mladá sova) |
| 960 | `hnizdo-vyrecek-4-kridla.png` | `hnizdo-vyrecek-4.png` (Výreček malý – dospívající) |
| 961 | `hnizdo-vyrecek-5-kridla.png` | `hnizdo-vyrecek-5.png` (Výreček malý – dospělá) |
| 962 | `hnizdo-krahujova-2-kridla.png` | `hnizdo-krahujova-2.png` (Sovice krahujová – mládě) |
| 963 | `hnizdo-krahujova-3-kridla.png` | `hnizdo-krahujova-3.png` (Sovice krahujová – mladá sova) |
| 964 | `hnizdo-krahujova-4-kridla.png` | `hnizdo-krahujova-4.png` (Sovice krahujová – dospívající) |
| 965 | `hnizdo-krahujova-5-kridla.png` | `hnizdo-krahujova-5.png` (Sovice krahujová – dospělá) |
| 966 | `hnizdo-belavy-2-kridla.png` | `hnizdo-belavy-2.png` (Puštík bělavý – mládě) |
| 967 | `hnizdo-belavy-3-kridla.png` | `hnizdo-belavy-3.png` (Puštík bělavý – mladá sova) |
| 968 | `hnizdo-belavy-4-kridla.png` | `hnizdo-belavy-4.png` (Puštík bělavý – dospívající) |
| 969 | `hnizdo-belavy-5-kridla.png` | `hnizdo-belavy-5.png` (Puštík bělavý – dospělá) |
| 970 | `hnizdo-rousny-2-kridla.png` | `hnizdo-rousny-2.png` (Sýc rousný – mládě) |
| 971 | `hnizdo-rousny-3-kridla.png` | `hnizdo-rousny-3.png` (Sýc rousný – mladá sova) |
| 972 | `hnizdo-rousny-4-kridla.png` | `hnizdo-rousny-4.png` (Sýc rousný – dospívající) |
| 973 | `hnizdo-rousny-5-kridla.png` | `hnizdo-rousny-5.png` (Sýc rousný – dospělá) |
| 974 | `hnizdo-bradaty-2-kridla.png` | `hnizdo-bradaty-2.png` (Puštík bradatý – mládě) |
| 975 | `hnizdo-bradaty-3-kridla.png` | `hnizdo-bradaty-3.png` (Puštík bradatý – mladá sova) |
| 976 | `hnizdo-bradaty-4-kridla.png` | `hnizdo-bradaty-4.png` (Puštík bradatý – dospívající) |
| 977 | `hnizdo-bradaty-5-kridla.png` | `hnizdo-bradaty-5.png` (Puštík bradatý – dospělá) |
| 978 | `hnizdo-pustovka-2-kridla.png` | `hnizdo-pustovka-2.png` (Kalous pustovka – mládě) |
| 979 | `hnizdo-pustovka-3-kridla.png` | `hnizdo-pustovka-3.png` (Kalous pustovka – mladá sova) |
| 980 | `hnizdo-pustovka-4-kridla.png` | `hnizdo-pustovka-4.png` (Kalous pustovka – dospívající) |
| 981 | `hnizdo-pustovka-5-kridla.png` | `hnizdo-pustovka-5.png` (Kalous pustovka – dospělá) |

## 161. Nový vzhled záložky Postup: odznaky, vitrína, zlaté střípky

Přání uživatele 28. 12. 2026: zlaté střípky, odznaky a vitrína mají být hezčí a intuitivnější, cestovní pas také a má mít smysl. Obrázky a prompty jsou v `docs/obrazky/128-postup.md`, dílky a malované medaile dělá `scripts/postup-obrazky.py`.

### 161.1 Medaile
- `medalHtml` v `app.js` kreslí odznak všude stejně: malovaný kov (`icons/postup/medaile-<kov>.webp`, třídy `.medaile-kov-<kov>` v `src/input.css`) a na něm symbol odznaku.
- Kovy od nejcennějšího: diamant, rubín (`brand`), zlato, stříbro, bronz. Nezískaný odznak má šedý kov, zašedlý symbol a zámek.

### 161.2 Okno Odznaky (`odznaky-ui.js`)
- **Přehled:** pět nejcennějších medailí (pokud možno každá s jiným obrázkem), počet získaných ze všech, počty podle kovu (kov bez medaile se neukazuje), tři odznaky na dosah (na nízkém displeji dva, splněné mezi ně nepatří) a šest skupin: Otázky, Témata, Každý den, Soupeři, Bossové, Album.
- **Skupina:** karta každé řady s nejvyšší získanou medailí, tečkami stupňů a postupem k dalšímu stupni.
- **Řada:** velká medaile s podmínkou, odměnou a postupem, pod ní všechny stupně. Získaný nejvyšší stupeň má tlačítko Vystavit.
- Zařazení řad do skupin je v `SECTIONS`. Nová řada odznaků se tam musí připsat (hlídá `tests/postup-okna.test.js`).
- Dřív byly všechny medaile (přes 400) v jednom seznamu dlouhém přes sedm obrazovek.

### 161.3 Okno Vitrína (`vitrina-ui.js`)
- Malovaná skříň se třemi výklenky. Trofeje stojí na podstavcích, dole mají mosazné štítky.
- Pod skříní je rovnou výběr všech trofejí hráče: Odznaky (od každé řady nejvyšší získaný stupeň), Diplomy, Ligy (skončené ligové sezóny) a Sezóna (odměny ze Sezóny Mudrlanta). Ukáže se jen druh, ze kterého hráč něco má.
- Klepnutí na trofej ji postaví na volné místo. Klepnutí na výklenek ho vybere: další trofej se vymění, vystavenou jde vyndat.
- Tlačítko Vystavit u odznaku, diplomu a ligové sezóny funguje dál. Tvar dat, počet míst (3) a kontrola na serveru se nezměnily (`showcase.js`, schéma 18).
- V profilu hráče jsou trofeje v sametových výklencích (`Showcase.tilesHtml`), na záložce Postup je z vitríny pruh přes celou šířku (`Showcase.stripHtml`).

### 161.4 Zlaté střípky (`gold.js`)
- Pět střípků skládá zlatý medailon se sovou. Získané dílky svítí, chybějící jsou tmavý otisk. Pravidla zlaté otázky se nemění.
- Celý medailon znamená, že čeká Zlatá truhla. Tlačítko na její otevření je hned pod ním.
- Dílky vyřezává CSS (`.zl-dil-0` až `.zl-dil-4`), obrázek je jeden.

### 161.5 Diplomy, Truhla Mudrlanta a Série (`rewards.js`)
- **Diplomy** (`diplomasHtml`): nahoře počet a pravidlo, pod nimi 16 listin po čtyřech v řadě. Získaná je pergamen s pečetí, nezískaná obrys s pruhem, kolik položek tématu je už poznaných.
- **Truhla Mudrlanta** (`chestHelpHtml`): velká truhla, kolik ze tří cílů týdne je splněných a co v truhle bývá.
- **Série a ochrana série** (`freezeHelpHtml`): nahoře nejdelší série a dva štíty ochrany (kolik jich hráč má, tolik jich svítí), pod nimi, co série je, co dává a kdy ochrana pomůže. Pravidla se nezměnila.
- Všechna okna záložky mají nahoře stejný sametový pruh (`.odz-sin`).

### 161.6 Okno Mistrovství témat (`openMasteryAll` v `app.js`)
- Nahoře součet hvězd ze všech témat a věta, za co hvězdy jsou, pod ní mřížka 16 témat a dlaždice Statistiky.
- Téma má tři podoby: bez hvězd obrys (`.mis-nic`), s hvězdami karta se zlatým lemem (`.mis-cast`), plné mistrovství pergamen s pečetí jako získaný diplom (`.mis-plne`). Obrázky témat jsou vždy barevné.
- Pruh na spodní hraně karty je cesta od poslední hvězdy k další. Plné mistrovství ho nemá.
- Podrobnost tématu (`openMastery`) má stejný sametový pruh s hvězdami, počtem poznaných položek a cestou k další hvězdě. U pěti hvězdiček uvádí i diplom.

### 161.7 Album: počet odznaků
- Oddíl Odznaky v Albu sbírky má schválně menší celek než dlaždice Odznaky na záložce Postup, protože odznaky za samotné album se do alba nepočítají. Pod nadpisem oddílu to říká poznámka.

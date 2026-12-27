// Vlastní krátké zajímavosti měn a mincí (přání hráče 27. 12. 2026, docs/sovicka/133-otazky-bez-hvezdicek.md): popis v otázce na název
// a na stát místo úvodu článku, ve kterém po zakrytí názvu, státu a symbolu zbyla skoro samá prázdná místa. Každá má 1–2 věty bez názvu
// měny, státu a přídavných jmen z nich, odpověď sama neprozradí, ale pomůže přemýšlet. Klíč = id položky v data/vlajky.json.
// Každý údaj je ověřený (zdroje v oddílu 133); co ověřit nešlo, tu není a měnu řeší obecné pravidlo (popis-citelnost.js).
// Čte topics/vlajky.js (zajimavost). Testy: tests/popis-citelnost.test.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantMenyZajimavosti = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';

    const FACTS = {
        // --- Známé měny ---
        Q4917: 'Na rubu její nejmenší bankovky je nedokončená pyramida a nad ní oko v trojúhelníku.', // Americký dolar
        Q4916: 'Na líci jejích bankovek jsou okna a brány, na rubu mosty. Žádná skutečná stavba na nich není, jde jen o ukázky slohů.', // Euro
        Q25224: 'Patří k nejstarším měnám, kterými se dodnes platí. Až do roku 1971 se dělila na dvacet dílů a každý z nich na dalších dvanáct.', // Libra šterlinků
        Q25344: 'Stát, který ji vydává, má čtyři úřední jazyky. Aby žádný nedostal přednost, je na mincích jeho název latinsky.', // Švýcarský frank
        Q8146: 'Její nejmenší mince je z čistého hliníku a váží přesně jeden gram. Když se opatrně položí na hladinu, plave.', // Japonský jen
        Q39099: 'V zemi, kde se jí platí, vznikly v 11. století první papírové peníze na světě.', // Čínský jüan
        Q123213: 'Na jejích bankovkách jsou panovníci, od prvního knížete země po krále Jana III., který jí vládl v 17. století.', // Zlotý
        Q47190: 'Jméno má po středověkých zlatých mincích z Florencie.', // Maďarský forint
        Q41044: 'Její název nejspíš souvisí se slovem pro sekání. Původně tak šlo o kus odseknutý ze stříbrného prutu.', // Ruský rubl
        Q81893: 'Její název původně označoval ozdobu na krk, ve středověku pak váhu stříbra, kterou se platilo.', // Ukrajinská hřivna
        Q131016: 'Na její minci s číslem dvacet je kníže na koni podle sochy Josefa Václava Myslbeka.', // Koruna česká
        Q172872: 'V roce 2005 z ní škrtli šest nul, takže se z milionu stala jednička.', // Turecká lira
        Q172540: 'Její setiny se jmenovaly stotinky, podle slova pro sto.', // Bulharský lev
        Q202040: 'Na její bankovce z roku 2009 je malířka, na jiné bankovce její syn, konfuciánský učenec.', // Jihokorejský won
        Q131645: 'Všechny její bankovky jsou z plastu. První taková vyšla v roce 1999 k zatmění Slunce.', // Rumunský lei
        Q16068: 'Zavedla ji měnová reforma v červnu 1948. Platit se s ní už nedá, centrální banka ji ale dodnes bez omezení vyměňuje.', // Německá marka
        Q25417: 'Její mince s čísly jedna, dvě a pět mají uprostřed díru. Země má výjimku a společnou měnu Unie přijmout nemusí.', // Dánská koruna
        Q1104069: 'Minci s číslem jedna se přezdívá podle potáplice, vodního ptáka, kterého má na rubu.', // Kanadský dolar
        Q122922: 'První bankovky na kontinentu vyšly v roce 1661 právě v zemi, kde se jí platí.', // Švédská koruna
        Q125999: 'Jméno má po Alexandru Velikém, přesněji po zkrácené podobě jeho jména.', // Albánský lek
        Q80524: 'Její hodnota je na bankovkách napsaná v sedmnácti jazycích.', // Indická rupie
        Q259502: 'První plastová bankovka na světě vyšla v roce 1988 právě v této měně.', // Australský dolar
        Q131309: 'Jméno má po starověké jednotce váhy. Obchodovalo se s ní ještě dřív, než vznikly mince.', // Nový izraelský šekel
        Q26360: 'Jméno měla po zvířeti, jehož kožešinami se ve středověku platily daně.', // Chorvatská kuna
        Q132643: 'Na jejích bankovkách nejsou portréty slavných lidí, ale moře, lodě a život pod hladinou.', // Norská koruna
        Q199462: 'Na jedné straně jejích bankovek bývá mešita, na druhé památka z doby faraonů.', // Egyptská libra
        Q177882: 'Původně to byla jednotka váhy, asi patnáct gramů. Zlatníci v ní dodnes udávají cenu zlata.', // Thajský baht
        Q131473: 'Na jejích mincích jsou mořští živočichové, třeba treska, krab a delfíni.', // Islandská koruna
        Q172524: 'Na její bankovce s číslem sto je vynálezce Nikola Tesla.', // Srbský dinár
        Q181907: 'Její název znamená hřeben. Připomíná skalnatý hřbet, kde se našla většina zlata v zemi.', // Jihoafrický rand
        Q200294: 'Na její minci s číslem jedna je konvice na kávu, znamení pohostinnosti.', // Dirham Spojených arabských emirátů
        Q173117: 'Na rubu jejích bankovek jsou zvířata, od mořské želvy přes papouška po jaguára.', // Brazilský real
        Q184172: 'Na jedné z jejích posledních bankovek byl Malý princ i se svým autorem.', // Francouzský frank
        Q4730: 'Její stříbrné mince platily jako zákonné peníze i u severních sousedů, a to až do roku 1857.', // Mexické peso
        Q178874: 'Při jejím zániku se třicet kusů a něco drobných vyměnilo za jedno euro.', // Slovenská koruna
        Q204992: 'Její nejvyšší bankovka měla hodnotu půl milionu a byl na ní malíř Raffael.', // Italská lira
        Q162528: 'Razila se ze stříbra z Krušných hor. Její jméno dodnes žije v názvu peněz za oceánem.', // Tolar
        Q41588: 'Na líci jejích bankovek jsou národní hrdinové, na rubu vždy tradiční tanec, krajina a květina.', // Indonéská rupie
        Q189097: 'Pětce se lidově říkalo duro, stovka tak byla dvacet dur.', // Španělská peseta
        Q192090: 'Její název znamená měď a připomíná staré mince z mědi a bronzu, kterými se tu kdysi platilo.', // Vietnamský dong
        Q1472704: 'Obchodníci jí přezdívají podle nelétavého ptáka, který je na minci s číslem jedna.', // Novozélandský dolar
        Q187776: 'Její název znamená, že obsahuje desítku: měla hodnotu deseti menších mincí. Zůstalo po ní jméno dnešních dinárů.', // Denár
        Q202018: 'Benátky ji od roku 1284 razily ze zlata a přes pět set let ji skoro nezměnily.', // Dukát
        Q103219993: 'Vznikla v roce 1919 tak, že se na bankovky zaniklé monarchie nalepily kolky.', // Koruna československá
        Q1546443: 'Její název znamená hrst: tolik železných rožňů, kterými se dřív platilo, se vešlo do jedné dlaně.', // Řecká drachma
        Q303713: 'Zavedl ji zákon z roku 1892. Na bankovkách byla její hodnota napsaná v řadě jazyků monarchie.', // Rakousko-uherská koruna
        Q539573: 'Razila se ze stříbra od roku 1300, kdy král Václav II. vydal nový horní zákoník.', // Pražský groš
        Q4602: 'Na jedné z jejích bankovek je vojevůdce Hannibal.', // Tuniský dinár
        Q615640: 'Na bankovkách byla její hodnota napsaná v jazycích všech republik tehdejší velmoci.', // Sovětský rubl
        Q788472: 'Na jejích posledních bankovkách nebyli slavní lidé, ale slunečnice, maják a ptáci.', // Nizozemský gulden
        Q558904: 'Jméno má po švábském městě, kde se ve středověku razila.', // Haléř
        Q208730: 'V roce 1925 nahradil jeden její kus deset tisíc starých. Protože si držela hodnotu, přezdívalo se jí alpský dolar.', // Rakouský šilink
        Q58093: 'Její název pochází z latinského slova pro sto, protože je setinou celku.', // Cent

        // --- Ostatní měny ---
        Q21531507: 'První bankovky, které si země vydala v roce 1992, zdobila zvířata, třeba zajíc, bobři a vlci.', // Běloruský rubl
        Q179620: 'Většina jejích bankovek má dvě podoby, pro každou ze dvou částí země jednu.', // Konvertibilní marka
        Q4608: 'Její název znamená poklad nebo majetek.', // Gruzínský lari
        Q173751: 'V řadě turkických jazyků znamená její název váhy.', // Tenge
        Q106720: 'V roce 2009 nahradil jeden nový kus sto starých a každá rodina směla vyměnit jen omezené množství.', // Severokorejský won
        Q130498: 'Na jedné z jejích sběratelských bankovek je Noe se svou rodinou a zvířaty z archy.', // Arménský dram
        Q188608: 'Lidé v obchodech říkají ceny raději v tomanech. Jeden toman je deset kusů této měny.', // Íránský rijál
        Q26365: 'Dělí se o ni osm malých zemí a území obklopených mořem. Od roku 1976 má pevný kurz.', // Východokaribský dolar
        Q483725: 'V roce 2006 nahradil jeden její kus pět tisíc starých.', // Ázerbájdžánský manat
        Q183435: 'Na jejích vyšších bankovkách je zakladatel největší souvislé říše v dějinách.', // Tugrik
        Q200192: 'Na jejích bankovkách je král. Její název pochází ze starořeckého slova, které znamená hrst.', // Marocký dirham
        Q190951: 'Od roku 1967 se mění jedna ku jedné s měnou malého sultanátu.', // Singapurský dolar
        Q206319: 'Od roku 1967 se mění jedna ku jedné s měnou městského státu v téže části světa.', // Brunejský dolar
        Q193098: 'Jeden její kus má nejvyšší hodnotu ze všech měn světa.', // Kuvajtský dinár
        Q129983: 'Vrátila se v červnu 1992 a od začátku měla pevný kurz. Vydržela do konce roku 2010.', // Estonská koruna
        Q163712: 'Její název znamená zubatá, nejspíš podle okrajů starých španělských stříbrných mincí.', // Malajsijský ringgit
        Q201505: 'Od roku 1994 vedle ní platila ještě druhá, směnitelná měna. Země ji zrušila až v roce 2021.', // Kubánské peso
        Q18776: 'Jméno má po kříži, který na ní byl vyražený. První se razily ve 13. století v Tyrolsku.', // Krejcar
        Q155009: 'V roce 1924 vystřídala dočasné peníze, které zastavily velkou inflaci. Skončila měnovou reformou v roce 1948.', // Říšská marka
        Q487888: 'Její název znamená čistá, jako čisté zlato starých mincí.', // Uzbecký sum
        Q35881: 'Zavedla se v květnu 1993, dřív než měny okolních bývalých svazových republik. Mince k ní přibyly až v roce 2008.', // Kyrgyzský som
        Q194453: 'Stejné slovo znamená v místním jazyce peníze vůbec.', // Bangladéšská taka
        Q918094: 'Jméno má po pobřeží, odkud pocházelo zlato na její ražbu. Některé kusy nesou značku slona.', // Guinea
        Q203757: 'Nesla jméno vojevůdce a hrdiny bojů za nezávislost na koloniální říši.', // Venezuelský bolívar
        Q208041: 'Její název znamená půl třetího. Původně měla hodnotu dvou a půl menších mincí.', // Sestercius
        Q231455: 'Razila se ze zlata a vyplácel se v ní žold. Od jejího názvu pochází anglické slovo pro vojáka.', // Solidus
        Q848960: 'Razila se jen z jedné strany a z tak tenkého plíšku, že byl obraz na rubu vidět obráceně.', // Brakteát
        Q204656: 'Ve španělštině znamená její název slunce.', // Peruánský sol
        Q206243: 'V místním jazyce znamená její název stříbro.', // Etiopský birr
        Q199886: 'Nese jméno panovníka z přelomu 9. a 10. století, zakladatele prvního státu svého národa.', // Tádžický somoni
        Q208133: 'Jméno měla po starých stříbrných mincích z Krušných hor.', // Slovinský tolar
        Q468474: 'Její název znamená štít. V roce 1911 ji zavedla mladá republika.', // Portugalské escudo
        Q384102: 'Vkládala se do úst mrtvým, aby měli čím zaplatit převozníkovi do podsvětí.', // Obolos
        Q207024: 'Její název znamená unce. Nedělí se na sto dílů, ale jen na pět.', // Mauritánská ukíjá
        Q4584: 'Nedělí se na sto dílů, ale na pět. V roce 2005 vystřídala měnu z koloniální doby.', // Malgašský ariary
        Q210472: 'Nese jméno Španěla, který v roce 1513 přešel pevninu a uviděl Tichý oceán.', // Panamská balboa
        Q242915: 'Nese španělskou podobu jména mořeplavce, který v roce 1492 přeplul Atlantik.', // Kostarický colón
        Q207312: 'Nese jméno španělského dobyvatele, který založil města León a Granada.', // Nikaragujská córdoba
        Q4719: 'Nese jméno náčelníka, který v 16. století vedl odpor proti španělským dobyvatelům.', // Honduraská lempira
        Q207396: 'Jméno má po ptákovi, jehož dlouhá ocasní pera byla vzácná už pro Maye.', // Guatemalský quetzal
        Q207514: 'Jméno má po původních obyvatelích země.', // Paraguayský guaraní
        Q186794: 'Její název znamená déšť, který je v suché zemi vzácný.', // Botswanská pula
        Q183530: 'Její název znamená mušle. Právě mušlemi se tu kdysi platilo.', // Ghanský cedi
        Q200337: 'Jméno má po nejdelší řece, která teče celá uvnitř země.', // Angolská kwanza
        Q200759: 'Jméno má po perleťové mušli, kterou se tu dřív platilo.', // Papuánská kina
        Q207523: 'V místních jazycích znamená její název kámen.', // Vanuatský vatu
        Q73408: 'Její název znamená úsvit a název její setiny jasný.', // Zambijská kwacha
        Q211694: 'Její název znamená úsvit a její setina se jmenuje podle kohouta.', // Malawiská kwacha
        Q208039: 'Její název znamená hora, podle pohoří, které zemí prochází.', // Lesothský loti
        Q171503: 'Jméno má po městě, odkud se řídil boj za nezávislost.', // Eritrejská nakfa
        Q203955: 'Její název připomíná španělské slovo pro tlustý. Tak se v koloniích říkalo těžkým stříbrným mincím.', // Haitský gourde
        Q1083662: 'Na té nejznámější je na jedné straně bohyně, na druhé sova. Brali ji obchodníci kolem celého Středomoří.', // Tetradrachma
        Q917019: 'Jsou to kamenné kotouče. Největší zůstávají na místě, stačí, když všichni vědí, komu patří.', // Rai
        Q424754: 'Její název znamená bílá, podle stříbra, ze kterého se razila.', // Akçe
        Q127441: 'Její název připomíná oheň, ve kterém se čistilo zlato na její ražbu.', // Hyperpyron
        Q599170: 'Císař na ní nosí paprskovou korunu, znamení dvojnásobné hodnoty.', // Antoninián
        Q1430760: 'Razila se ze zlata od roku 1640 a dostala jméno po králi.', // Louis d’or
        Q270642: 'Na prvních mincích z roku 1928 byla zvířata, třeba kůň, losos, býk a slepice s kuřaty.', // Irská libra
        Q1415602: 'Na starých kusech byl jezdec na koni se zbraní, po které má nejspíš jméno.' // Kopějka
    };

    const of = (id) => FACTS[id] || '';
    return { FACTS, of };
});

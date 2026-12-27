// Hádej, co jsem: odpovědi na otázky o jídle a pití (přání hráče 27. 12. 2026, docs/sovicka/146-hadej-co-jidlo.md). U Svíčkové na smetaně
// došly po Z Česka? Ano otázky za bod a hra nabízela jen zemi původu. Ručně sepsané seznamy: ano = jména s odpovědí Ano, obojí = někdy ano,
// někdy ne (podle receptu nebo druhu), ostatní věci druhů z pole „u“ mají Ne. Zapíše data/hadej-co.json (qs a řádky), věci, úrovně ani pořadí nemění.
// Spuštění po každém sestavení dat: node scripts/hadej-co-jidlo.mjs (za hadej-co-opravy.mjs). Neznámé jméno v seznamu = chyba.
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../data/hadej-co.json', import.meta.url);
const raw = JSON.parse(readFileSync(file, 'utf8'));
const FOOD = ['pokrm', 'sladkost', 'syr', 'napoj', 'alkohol'];
// Někdy ano, někdy ne (hadej-co-jidlo.js BOTH)
const BOTH = 'j';
const names = (text) => text.split(';').map(name => name.trim()).filter(Boolean);

// Otázky ano a ne: u = druhy, kterých se otázka týká
const LISTS = {
    // --- Slaná jídla ---
    maso: { u: ['pokrm'], ano: `Kuřecí nugeta; Vepřo knedlo zelo; Boloňská omáčka; Segedínský guláš; Šašlik; Currywurst; Guláš; Musaka; Haggis; Saté; Šavarma; Svíčková na smetaně;
            Gulášová polévka; Pekingská kachna; Utopenec; Řízek; Kuře na paprice; Vídeňský řízek; Gyros; Chilli con carne; Kofta; Bigos; Španělský ptáček;
            Carpaccio; Rámen; Phở; Lasagne; Pibimbap; Tažín`,
        obojí: `Smažená rýže; Tamales; Halušky; Kari; Pizza; Calzone; Taco; Špagety; Tortellini; Omeleta; Rizoto; Paella; Salát Caesar; Sendvič; Rajská omáčka;
            Hrachová polévka; Lečo; Burrito; Boršč; Nachos; Kimbap; Bruschetta; Okonomijaki; Jarní závitky; Quiche; Phad thai; Quesadilla; Enchilada;
            Brynzové halušky; Raclette; Fondue` },
    rybaVe: { u: ['pokrm'], ano: 'Ceviche; Sašimi; Fish and chips; Paella; Bouillabaisse', obojí: `Onigiri; Suši; Kari; Smažená rýže; Taco; Pizza; Rizoto; Sendvič; Phad thai;
        Okonomijaki; Jarní závitky; Kimbap; Carpaccio; Tatarská omáčka; Salát Caesar; Špagety; Burrito; Kimčchi; Tažín; Rámen; Saté; Hranolky` },
    testo: { u: ['pokrm'], ano: `Tamales; Halušky; Pizza; Calzone; Taco; Špagety; Lasagne; Tortellini; Rámen; Burrito; Phở; Nachos; Langoš; Jarní závitky; Quiche; Phad thai;
            Quesadilla; Enchilada; Brynzové halušky; Sendvič; Bruschetta; Okonomijaki; Vepřo knedlo zelo`,
        obojí: `Šavarma; Gyros; Polenta; Pekingská kachna; Svíčková na smetaně; Guláš; Segedínský guláš; Rajská omáčka; Kuře na paprice; Boloňská omáčka; Řecký salát;
            Fondue` },
    ryzeVe: { u: ['pokrm'], ano: 'Smažená rýže; Onigiri; Rizoto; Paella; Suši; Kimbap; Pibimbap', obojí: 'Kari; Burrito; Phad thai; Phở; Jarní závitky; Chilli con carne; Španělský ptáček; Enchilada' },
    bramboryVe: { u: ['pokrm'], ano: 'Hranolky; Halušky; Fish and chips; Tortilla de patatas; Rösti; Kulajda; Brynzové halušky; Raclette', obojí: `Boršč; Musaka; Gulášová polévka;
        Haggis; Hrachová polévka; Kari; Vídeňský řízek; Řízek; Currywurst; Kuřecí nugeta; Tažín; Langoš; Omeleta; Bouillabaisse; Guláš; Smažený sýr; Fondue` },
    syrVe: { u: ['pokrm'], ano: `Pizza; Calzone; Fondue; Lasagne; Raclette; Řecký salát; Salát Caesar; Caprese; Smažený sýr; Quesadilla; Enchilada; Pesto; Brynzové halušky; Rizoto`,
        obojí: `Taco; Špagety; Tortellini; Omeleta; Sendvič; Burrito; Nachos; Langoš; Polenta; Bruschetta; Carpaccio; Halušky; Bešamelová omáčka; Tamales; Šakšúka;
            Chilli con carne; Quiche; Musaka` },
    vejceVe: { u: ['pokrm'], ano: `Majonéza; Omeleta; Šakšúka; Tortilla de patatas; Tatarská omáčka; Quiche; Kulajda; Pibimbap; Okonomijaki; Phad thai; Řízek; Vídeňský řízek;
            Smažený sýr; Salát Caesar; Španělský ptáček`,
        obojí: `Smažená rýže; Lečo; Rámen; Kimbap; Sendvič; Špagety; Halušky; Brynzové halušky; Tortellini; Lasagne; Musaka; Pizza; Rösti; Suši; Jarní závitky; Kofta;
            Bešamelová omáčka; Calzone; Langoš; Raclette; Kuřecí nugeta` },
    rajcata: { u: ['pokrm'], ano: 'Boloňská omáčka; Pizza; Calzone; Lasagne; Gazpacho; Musaka; Řecký salát; Šakšúka; Salsa; Rajská omáčka; Lečo; Caprese; Bruschetta; Chilli con carne; Bouillabaisse; Enchilada',
        obojí: 'Kari; Taco; Špagety; Tortellini; Guláš; Gulášová polévka; Guacamole; Paella; Sendvič; Burrito; Boršč; Gyros; Šavarma; Quesadilla; Tažín; Nachos; Currywurst; Ceviche; Pesto; Segedínský guláš; Kuře na paprice; Salát Caesar; Omeleta; Kofta; Bigos; Šašlik' },
    zeli: { u: ['pokrm'], ano: 'Vepřo knedlo zelo; Segedínský guláš; Kimčchi; Boršč; Bigos; Okonomijaki', obojí: 'Halušky; Jarní závitky; Rámen; Gyros; Šavarma; Taco; Vídeňský řízek; Řízek' },
    omacka: { u: ['pokrm'], ano: 'Boloňská omáčka; Hořčice; Majonéza; Guacamole; Bešamelová omáčka; Sójová omáčka; Hummus; Salsa; Tatarská omáčka; Rajská omáčka; Tzatziki; Pesto; Baba ganuš',
        obojí: 'Svíčková na smetaně; Kari; Fondue; Guláš; Kuře na paprice; Chilli con carne; Segedínský guláš' },
    polevka: { u: ['pokrm'], ano: 'Gazpacho; Rámen; Gulášová polévka; Hrachová polévka; Phở; Boršč; Bouillabaisse; Kulajda' },
    knedlik: { u: ['pokrm'], ano: 'Vepřo knedlo zelo; Segedínský guláš; Guláš; Svíčková na smetaně; Rajská omáčka; Kuře na paprice', obojí: 'Španělský ptáček' },
    ruce: { u: ['pokrm'], ano: `Kuřecí nugeta; Onigiri; Hranolky; Pizza; Calzone; Taco; Sendvič; Šavarma; Burrito; Nachos; Langoš; Bruschetta; Gyros; Quesadilla; Tamales;
            Jarní závitky; Saté`,
        obojí: 'Šašlik; Fish and chips; Pekingská kachna; Kofta; Utopenec; Currywurst; Enchilada; Suši; Kimbap; Smažený sýr' },
    teple: { u: ['pokrm', 'napoj'], ano: `Kuřecí nugeta; Vepřo knedlo zelo; Smažená rýže; Tamales; Boloňská omáčka; Segedínský guláš; Polenta; Šašlik; Hranolky; Halušky; Kari; Currywurst; Pizza; Calzone; Fondue; Taco;
        Špagety; Lasagne; Tortellini; Omeleta; Fish and chips; Guláš; Musaka; Raclette; Rizoto; Saté; Haggis; Bešamelová omáčka; Paella; Rámen; Šakšúka; Šavarma; Svíčková na smetaně; Gulášová polévka;
        Rajská omáčka; Hrachová polévka; Lečo; Burrito; Pekingská kachna; Phở; Boršč; Langoš; Smažený sýr; Bigos; Řízek; Rösti; Kuře na paprice; Pibimbap; Vídeňský řízek; Gyros; Okonomijaki;
        Jarní závitky; Quiche; Phad thai; Kofta; Bouillabaisse; Chilli con carne; Tažín; Quesadilla; Enchilada; Kulajda; Španělský ptáček; Brynzové halušky;
        Arabská káva; Horká čokoláda; Senča; Gjokuro; Cappuccino; Kopi Luwak; Süütej caj; Vídeňská káva; Genmaiča; Lapsang souchong; Pchu-er; Vídeňská melange; Caffè macchiato; Darjeeling; Žlutý čaj;
        Caffè latte; Masala chai; Máslový čaj; Bílý čaj; Earl Grey; Černý čaj; Mačča`,
        obojí: 'Sendvič; Tortilla de patatas; Bruschetta; Nachos; Sojové mléko; Boba čaj' },
    smazene: { u: ['pokrm', 'sladkost'], ano: `Kuřecí nugeta; Hranolky; Fish and chips; Langoš; Smažený sýr; Řízek; Vídeňský řízek; Rösti; Jarní závitky; Smažená rýže; Phad thai; Omeleta;
            Tortilla de patatas; Okonomijaki; Kobliha; Churro; Lívanec; Císařský trhanec; Cannolo; Quesadilla`,
        obojí: 'Currywurst; Taco; Kofta; Halušky; Lečo; Šašlik; Nachos; Musaka' },
    palive: { u: ['pokrm'], ano: 'Kari; Kimčchi; Chilli con carne; Salsa; Enchilada',
        obojí: `Taco; Guláš; Gulášová polévka; Hořčice; Burrito; Nachos; Phad thai; Pibimbap; Guacamole; Quesadilla; Rámen; Saté; Utopenec; Kofta; Tamales; Ceviche;
            Currywurst; Segedínský guláš; Lečo; Phở; Tažín; Šavarma; Šakšúka` },
    // --- Pečivo a sladkosti ---
    sladkeP: { u: ['sladkost'], ano: `Koláč; Makronky; Sacherův dort; Tiramisu; Sorbet; Mražený jogurt; Pastel de nata; Kobliha; Buchta; Schwarzwaldský dort; Čokoláda; Pavézky; Vánočka; Muffin; Nugát; Kanafeh;
        Kremrole; Skořicový šnek; Punčový řez; Žemlovka; Císařský trhanec; Karamelová vafle; Marshmallow; Éclair; Dobošův dort; Crème brûlée; Vafle; Vanilkové rohlíčky; Karlovarské oplatky; Lívanec; Želé;
        Mochi; Brownie; Panna cotta; Trdelník; Štóla; Mousse; Churro; Koláček štěstí; Cupcake; Cannolo; Panettone`, obojí: 'Croissant; Brioška' },
    cokolada: { u: ['sladkost'], ano: 'Sacherův dort; Tiramisu; Schwarzwaldský dort; Čokoláda; Dobošův dort; Brownie; Éclair', obojí: `Makronky; Mousse; Muffin; Cupcake; Kobliha; Croissant; Churro; Vafle; Karlovarské oplatky; Punčový řez;
        Nugát; Cannolo; Panettone; Lívanec; Sorbet; Mražený jogurt; Trdelník; Marshmallow; Mochi` },
    kremVe: { u: ['sladkost'], ano: `Tiramisu; Schwarzwaldský dort; Kremrole; Éclair; Dobošův dort; Crème brûlée; Panna cotta; Cupcake; Cannolo; Pastel de nata; Mousse; Makronky`,
        obojí: `Kobliha; Vafle; Trdelník; Punčový řez; Croissant; Sacherův dort; Karlovarské oplatky; Lívanec; Muffin; Buchta; Koláč; Mochi; Brownie; Kanafeh` },
    orechyVe: { u: ['sladkost'], ano: 'Makronky; Nugát; Vanilkové rohlíčky; Karlovarské oplatky; Vánočka; Kanafeh; Štóla', obojí: 'Čokoláda; Brownie; Muffin; Trdelník; Croissant; Cannolo; Pavézky; Koláč; Žemlovka; Panettone; Mochi; Mousse; Skořicový šnek' },
    kynute: { u: ['sladkost'], ano: `Koláč; Kobliha; Buchta; Vánočka; Croissant; Bageta; Ciabatta; Skořicový šnek; Trdelník; Štóla; Nán; Focaccia; Panettone; Rohlík; Brioška; Indžera; Karamelová vafle`, obojí: 'Vafle; Lívanec' },
    studene: { u: ['sladkost'], ano: `Tiramisu; Sorbet; Mražený jogurt; Crème brûlée; Želé; Panna cotta; Mousse; Schwarzwaldský dort; Dobošův dort; Punčový řez`,
        obojí: 'Mochi; Cannolo; Cupcake; Sacherův dort; Kremrole; Éclair' },
    ovoceVe: { u: ['sladkost'], ano: 'Schwarzwaldský dort; Sorbet; Sacherův dort; Punčový řez; Žemlovka; Štóla; Panettone; Želé; Vánočka; Kobliha',
        obojí: `Koláč; Buchta; Muffin; Mražený jogurt; Císařský trhanec; Vafle; Lívanec; Panna cotta; Cupcake; Mochi; Croissant; Cannolo; Mousse; Makronky;
            Marshmallow` },
    vanoce: { u: ['sladkost'], ano: 'Vánočka; Vanilkové rohlíčky; Štóla; Panettone' },
    dorticek: { u: ['sladkost'], ano: 'Sacherův dort; Schwarzwaldský dort; Punčový řez; Dobošův dort; Brownie; Kremrole; Éclair; Muffin; Cupcake; Pastel de nata; Cannolo', obojí: 'Tiramisu; Koláč; Kanafeh' },
    // --- Sýry ---
    plisen: { u: ['syr'], ano: `Fourme d’Ambert; Queso de Cabrales; Camembert; Roquefort; Brie; Gorgonzola; Sýr s modrou plísní; Bleu d’Auvergne`,
        obojí: 'Reblochon' },
    modraPlisen: { u: ['syr'], ano: 'Fourme d’Ambert; Queso de Cabrales; Roquefort; Gorgonzola; Sýr s modrou plísní; Bleu d’Auvergne' },
    strouhat: { u: ['syr'], ano: 'Parmezán; Čedar; Gruyère; Comté; Sbrinz; Pecorino; Beaufort; Ementál; Grana Padano; Appenzeller; Cantal; Gouda; Eidam; Mimolette; Maasdam; Tylžský sýr; Abondance', obojí: 'Mozzarella; Scamorza; Fontina; Oštiepok; Tête de Moine; Morbier; Brunost; Casu marzu; Blaťácké zlato' },
    diry: { u: ['syr'], ano: 'Ementál; Maasdam', obojí: 'Appenzeller; Gruyère; Gouda; Eidam; Tylžský sýr; Beaufort; Fontina; Blaťácké zlato' },
    mazat: { u: ['syr'], ano: 'Mascarpone; Ricotta; Tavený sýr; Camembert; Brie; Epoisses; Casu marzu', obojí: 'Gorgonzola; Roquefort; Sýr s modrou plísní; Bleu d’Auvergne; Fourme d’Ambert; Queso de Cabrales; Reblochon; Limburský sýr; Romadur; Feta; Olomoucké tvarůžky' },
    zapach: { u: ['syr'], ano: 'Epoisses; Romadur; Limburský sýr; Olomoucké tvarůžky; Casu marzu; Roquefort; Queso de Cabrales; Reblochon',
        obojí: `Camembert; Appenzeller; Bleu d’Auvergne; Fourme d’Ambert; Sýr s modrou plísní; Tylžský sýr; Morbier; Abondance; Gorgonzola` },
    udit: { u: ['syr'], ano: 'Oštiepok',
        obojí: 'Korbáčik; Scamorza; Gouda; Čedar; Mozzarella; Ricotta; Tavený sýr; Parenica' },
    cerstvy: { u: ['syr'], ano: 'Panýr; Mozzarella; Mascarpone; Ricotta; Burrata',
        obojí: 'Korbáčik; Parenica; Scamorza; Tavený sýr' },
    pizza: { u: ['syr'], ano: 'Mozzarella; Parmezán; Gorgonzola; Grana Padano; Scamorza',
        obojí: 'Eidam; Feta; Čedar; Gouda; Fontina; Ricotta; Pecorino; Burrata; Mascarpone; Sýr s modrou plísní' },
    // --- Nápoje bez alkoholu ---
    kavaVe: { u: ['napoj'], ano: 'Arabská káva; Cappuccino; Kopi Luwak; Vídeňská káva; Vídeňská melange; Caffè macchiato; Frappé; Caffè latte' },
    cajVe: { u: ['napoj'], ano: 'Senča; Gjokuro; Černý čaj; Earl Grey; Bílý čaj; Süütej caj; Genmaiča; Lapsang souchong; Kombucha; Pchu-er; Boba čaj; Darjeeling; Mačča; Žlutý čaj; Masala chai; Máslový čaj' },
    mlekoVe: { u: ['napoj'], ano: 'Horká čokoláda; Cappuccino; Süütej caj; Mléčný koktejl; Vídeňská melange; Boba čaj; Caffè macchiato; Lasí; Caffè latte; Masala chai; Máslový čaj', obojí: 'Frappé; Vídeňská káva; Earl Grey; Černý čaj; Mačča; Darjeeling; Sojové mléko' },
    bublinky: { u: ['napoj', 'alkohol'], ano: 'Kola; Root beer; Kombucha; Prosecco; Šampaňské; Stout; Kölsch; Lambik; Bellini; Cuba Libre; Mojito; Long Island Iced Tea' },
    sladkeN: { u: ['napoj'], ano: 'Horká čokoláda; Kola; Root beer; Mléčný koktejl; Boba čaj; Masala chai; Frappé', obojí: 'Kombucha; Lasí; Arabská káva; Sojové mléko; Cappuccino; Caffè latte; Vídeňská káva; Vídeňská melange; Mačča; Černý čaj; Earl Grey' },
    kofein: { u: ['napoj'], ano: `Arabská káva; Senča; Kola; Gjokuro; Cappuccino; Černý čaj; Earl Grey; Kopi Luwak; Bílý čaj; Süütej caj; Vídeňská káva; Genmaiča; Lapsang souchong; Kombucha; Pchu-er; Vídeňská melange; Boba čaj;
        Caffè macchiato; Darjeeling; Frappé; Mačča; Žlutý čaj; Caffè latte; Masala chai; Máslový čaj`, obojí: 'Horká čokoláda; Root beer' },
    zelene: { u: ['napoj'], ano: 'Senča; Gjokuro; Genmaiča; Mačča', obojí: 'Boba čaj; Kombucha; Süütej caj' },
    // --- Alkohol ---
    michane: { u: ['alkohol'], ano: 'Long Island Iced Tea; Negroni; Bloody Mary; Cosmopolitan; Martini; Mai Tai; Cuba Libre; Mojito; Caipirinha; Margarita; Screwdriver; Pisco sour; Bellini; Daiquiri' },
    hrozny: { u: ['alkohol'], ano: `Prosecco; Šampaňské; Portské víno; Vermut; Madeira; Koňak; Pisco; Armaňak; Grappa; Chianti; Bellini; Pisco sour; Tsipouro`,
        obojí: 'Rakije; Martini; Negroni; Ouzo' },
    silne: { u: ['alkohol'], ano: 'Tequila; Pastis; Absint; Akvavit; Tsipouro; Borovička; Koňak; Calvados; Ouzo; Slivovice; Skotská whisky; Pisco; Armaňak; Bourbon; Paj-ťiou; Grappa; Sambuca; Mezcal; Becherovka; Cachaça; Rum; Rakije', obojí: 'Curaçao; Šóčú; Martini' },
    byliny: { u: ['alkohol'], ano: 'Negroni; Pastis; Absint; Akvavit; Vermut; Martini; Ouzo; Borovička; Sambuca; Becherovka; Mojito', obojí: 'Tsipouro; Bloody Mary; Long Island Iced Tea' },
    ovoceZ: { u: ['alkohol'], ano: `Curaçao; Prosecco; Šampaňské; Portské víno; Vermut; Madeira; Koňak; Calvados; Slivovice; Pisco; Armaňak; Grappa; Limoncello; Chianti; Bellini; Rakije;
            Crème de cassis; Tsipouro; Pisco sour`,
        obojí: `Ouzo; Amaretto; Negroni; Martini; Lambik; Screwdriver; Cosmopolitan; Šóčú; Mai Tai; Margarita; Daiquiri; Caipirinha; Borovička` },
    rumVe: { u: ['alkohol'], ano: 'Long Island Iced Tea; Mai Tai; Cuba Libre; Mojito; Daiquiri; Rum' },
    ciry: { u: ['alkohol'], ano: 'Akvavit; Borovička; Slivovice; Grappa; Šóčú; Sodžu; Paj-ťiou; Sambuca; Tsipouro; Ouzo; Pisco; Martini', obojí: 'Tequila; Mezcal; Rum; Cachaça; Rakije; Sake; Absint; Vermut; Curaçao' },
    sladkeA: { u: ['alkohol'], ano: 'Curaçao; Portské víno; Amaretto; Limoncello; Sambuca; Crème de cassis; Becherovka; Bellini; Mai Tai; Cuba Libre', obojí: 'Vermut; Madeira; Long Island Iced Tea; Cosmopolitan; Mojito; Caipirinha; Margarita; Screwdriver; Daiquiri; Pisco sour; Prosecco; Šampaňské; Pastis; Sake; Sodžu; Rum' }
};

// Otázky za 3 body: hodnota → jména
const VALUES = {
    // Z čeho hlavně jsi? (hodnota se čte za slovem „Hlavně“)
    surovina: {
        'z hovězího masa': 'Guláš; Svíčková na smetaně; Gulášová polévka; Chilli con carne; Španělský ptáček; Carpaccio; Boloňská omáčka; Phở',
        'z vepřového masa': 'Vepřo knedlo zelo; Segedínský guláš; Currywurst; Utopenec; Řízek; Gyros; Bigos',
        'z telecího masa': 'Vídeňský řízek', 'z jehněčího nebo skopového masa': 'Haggis; Musaka; Šašlik; Kofta; Šavarma; Tažín',
        'z drůbežího masa': 'Kuřecí nugeta; Pekingská kachna; Kuře na paprice; Saté',
        'z ryb nebo mořských plodů': 'Ceviche; Sašimi; Fish and chips; Bouillabaisse',
        'z rýže': 'Smažená rýže; Onigiri; Rizoto; Paella; Suši; Kimbap; Pibimbap; Mochi; Sake',
        'z brambor': 'Hranolky; Halušky; Tortilla de patatas; Rösti; Brynzové halušky',
        'z těstovin nebo nudlí': 'Špagety; Lasagne; Tortellini; Rámen; Phad thai',
        'z kukuřice': 'Tamales; Polenta; Taco; Nachos; Enchilada; Tortilla; Bourbon',
        'z mouky': `Pizza; Calzone; Burrito; Langoš; Sendvič; Bruschetta; Okonomijaki; Jarní závitky; Quiche; Quesadilla; Bešamelová omáčka; Koláč; Sacherův dort; Pastel de nata; Kobliha; Buchta; Schwarzwaldský dort; Pavézky; Vánočka; Muffin;
            Croissant; Bageta; Maces; Kanafeh; Kremrole; Ciabatta; Skořicový šnek; Punčový řez; Žemlovka; Císařský trhanec; Karamelová vafle; Éclair; Dobošův dort; Vafle; Vanilkové rohlíčky; Karlovarské oplatky; Lívanec; Trdelník; Štóla; Nán; Churro;
            Čapátí; Koláček štěstí; Cupcake; Focaccia; Cannolo; Panettone; Rohlík; Brioška; Indžera; Brownie`,
        'ze zeleniny': 'Baba ganuš; Kimčchi; Gazpacho; Řecký salát; Salsa; Rajská omáčka; Lečo; Boršč; Caprese; Salát Caesar; Guacamole', 'z vajec': 'Omeleta; Šakšúka', 'z oleje a vajec': 'Majonéza; Tatarská omáčka',
        'z luštěnin': 'Hummus; Hrachová polévka; Sójová omáčka; Sojové mléko', 'ze sýra': 'Fondue; Raclette; Smažený sýr', 'z krému a piškotů': 'Tiramisu', 'z jogurtu': 'Tzatziki; Mražený jogurt; Lasí',
        'ze semínek a koření': 'Hořčice', 'ze směsi koření': 'Kari', 'z bylinek': 'Pesto', 'z mandlí': 'Makronky', 'z ovoce': 'Sorbet; Calvados; Slivovice; Limoncello; Curaçao; Crème de cassis; Rakije',
        'z kakaových bobů': 'Čokoláda; Horká čokoláda', 'z cukru': 'Nugát; Marshmallow; Želé', 'ze smetany': 'Crème brûlée; Panna cotta; Mousse; Kulajda',
        'z kávových zrn': 'Arabská káva; Cappuccino; Kopi Luwak; Vídeňská káva; Vídeňská melange; Caffè macchiato; Frappé; Caffè latte',
        'z čajových lístků': 'Senča; Gjokuro; Černý čaj; Earl Grey; Bílý čaj; Süütej caj; Genmaiča; Lapsang souchong; Kombucha; Pchu-er; Boba čaj; Darjeeling; Mačča; Žlutý čaj; Masala chai; Máslový čaj',
        'z mléka': 'Mléčný koktejl', 'z vody a cukru': 'Kola; Root beer',
        'z vinných hroznů': 'Prosecco; Šampaňské; Portské víno; Vermut; Madeira; Koňak; Pisco; Armaňak; Grappa; Chianti; Bellini; Pisco sour; Tsipouro',
        'z agáve': 'Tequila; Mezcal; Margarita', 'z cukrové třtiny': 'Rum; Cachaça; Caipirinha; Mai Tai; Cuba Libre; Mojito; Daiquiri', 'z obilí': 'Stout; Skotská whisky; Kölsch; Lambik; Paj-ťiou',
        'z lihu a bylin': 'Pastis; Absint; Akvavit; Borovička; Sambuca; Becherovka; Ouzo', 'z vodky': 'Bloody Mary; Cosmopolitan; Screwdriver', 'z ginu': 'Negroni; Martini', 'z několika destilátů': 'Long Island Iced Tea',
        'z mandlí nebo meruňkových jader': 'Amaretto', 'z rýže, ječmene nebo sladkých brambor': 'Šóčú; Sodžu'
    },
    // Jak tě lidé připravují? (hlavní příprava)
    priprava: {
        'Smaží mě.': `Kuřecí nugeta; Smažená rýže; Hranolky; Fish and chips; Omeleta; Tortilla de patatas; Langoš; Smažený sýr; Řízek; Rösti; Vídeňský řízek; Okonomijaki; Jarní závitky; Phad thai; Quesadilla; Kobliha; Churro; Lívanec; Císařský trhanec; Cannolo`,
        'Pečou mě v troubě.': `Pizza; Calzone; Lasagne; Musaka; Pekingská kachna; Quiche; Enchilada; Bruschetta; Koláč; Makronky; Sacherův dort; Pastel de nata; Buchta; Schwarzwaldský dort; Pavézky; Vánočka; Muffin; Croissant; Bageta; Maces; Kanafeh; Kremrole;
            Ciabatta; Skořicový šnek; Punčový řez; Žemlovka; Éclair; Dobošův dort; Vanilkové rohlíčky; Crème brûlée; Brownie; Štóla; Focaccia; Panettone; Rohlík; Brioška; Cupcake; Koláček štěstí; Nán; Vepřo knedlo zelo`,
        'Vaří mě.': `Polenta; Halušky; Špagety; Tortellini; Rizoto; Haggis; Rámen; Gulášová polévka; Hrachová polévka; Phở; Boršč; Bouillabaisse; Kulajda; Brynzové halušky; Bešamelová omáčka; Rajská omáčka; Paella; Pibimbap; Tamales; Horká čokoláda; Süütej caj; Masala chai; Máslový čaj; Arabská káva; Panna cotta`,
        'Dusí mě.': 'Šakšúka; Segedínský guláš; Kari; Guláš; Svíčková na smetaně; Lečo; Bigos; Kuře na paprice; Chilli con carne; Tažín; Španělský ptáček; Boloňská omáčka', 'Grilují mě.': 'Šašlik; Currywurst; Saté; Šavarma; Gyros; Kofta; Trdelník',
        'Pečou mě na plotně nebo v kleštích.': 'Karamelová vafle; Vafle; Karlovarské oplatky; Čapátí; Tortilla; Indžera', 'Roztaví mě.': 'Fondue; Raclette',
        'Nepečou mě ani nevaří, stačí mě smíchat nebo složit.': `Ceviche; Hořčice; Majonéza; Sašimi; Gazpacho; Guacamole; Řecký salát; Salsa; Salát Caesar; Sendvič; Tatarská omáčka; Suši; Onigiri; Kimbap; Caprese; Tzatziki; Carpaccio; Pesto; Tiramisu; Mousse; Hummus; Taco; Burrito; Nachos;
            Mléčný koktejl; Lasí; Frappé; Long Island Iced Tea; Negroni; Bloody Mary; Cosmopolitan; Martini; Mai Tai; Cuba Libre; Mojito; Caipirinha; Margarita; Screwdriver; Pisco sour; Bellini; Daiquiri`,
        'Nakládají mě a nechají uležet.': 'Kimčchi; Utopenec', 'Zmrazí mě.': 'Sorbet; Mražený jogurt',
        'Destilují mě.': 'Šóčú; Tequila; Absint; Akvavit; Tsipouro; Borovička; Koňak; Calvados; Ouzo; Slivovice; Skotská whisky; Pisco; Armaňak; Bourbon; Paj-ťiou; Grappa; Sodžu; Mezcal; Cachaça; Rum; Rakije',
        'Nechají mě kvasit.': 'Prosecco; Šampaňské; Portské víno; Madeira; Stout; Sake; Kölsch; Lambik; Chianti; Kombucha; Vermut; Sójová omáčka', 'Louhují mě s ovocem nebo bylinami.': 'Curaçao; Pastis; Amaretto; Sambuca; Becherovka; Limoncello; Crème de cassis',
        'Zalijí mě horkou vodou.': 'Senča; Gjokuro; Černý čaj; Earl Grey; Bílý čaj; Genmaiča; Lapsang souchong; Pchu-er; Darjeeling; Mačča; Žlutý čaj; Kopi Luwak', 'Připravují mě z espressa.': 'Cappuccino; Vídeňská káva; Vídeňská melange; Caffè macchiato; Caffè latte'
    }
};

const rowsOf = new Map();
for (const row of raw.items) if (FOOD.includes(row[2])) { if (rowsOf.has(row[1])) throw new Error(`Dvě jídla stejného jména: ${row[1]}`); rowsOf.set(row[1], row); }
const wrong = [];
const answers = new Map([...rowsOf.keys()].map(name => [name, {}]));
for (const [id, { u, ano, obojí = '' }] of Object.entries(LISTS)) {
    const yes = names(ano);
    const both = names(obojí);
    for (const name of [...yes, ...both]) if (!rowsOf.has(name) || !u.includes(rowsOf.get(name)[2])) wrong.push(`${id}: ${name}`);
    const twice = [...yes, ...both].filter((name, i, all) => all.indexOf(name) !== i);
    if (twice.length) wrong.push(`${id} dvakrát: ${twice.join(', ')}`);
    for (const [name, row] of rowsOf) if (u.includes(row[2])) answers.get(name)[id] = yes.includes(name) ? 1 : both.includes(name) ? BOTH : 0;
}
for (const [id, table] of Object.entries(VALUES)) for (const [value, list] of Object.entries(table)) for (const name of names(list)) {
    if (!rowsOf.has(name)) wrong.push(`${id}: ${name}`);
    else if (answers.get(name)[id]) wrong.push(`${id} dvakrát: ${name}`);
    else answers.get(name)[id] = value;
}
if (wrong.length) throw new Error(`Seznamy jídel nesedí s daty:\n${wrong.join('\n')}`);
const IDS = [...Object.keys(VALUES), ...Object.keys(LISTS)];
let count = 0;
for (const kind of FOOD) {
    const used = IDS.filter(id => (LISTS[id] ? LISTS[id].u.includes(kind) : [...rowsOf.values()].some(row => row[2] === kind && answers.get(row[1])[id])));
    const base = raw.qs[kind].filter(id => !IDS.includes(id));
    const at = base.map(id => raw.qs[kind].indexOf(id));
    raw.qs[kind] = [...base, ...used];
    for (const row of raw.items) if (row[2] === kind) {
        const list = at.map(i => (row[4][i] === undefined ? null : row[4][i]));
        row[4] = [...list, ...used.map(id => answers.get(row[1])[id] ?? null)];
        count += used.filter(id => answers.get(row[1])[id] !== undefined).length;
    }
}
writeFileSync(file, JSON.stringify(raw));
const missing = [...rowsOf].filter(([name, row]) => row[2] !== 'syr' && !answers.get(name).surovina).map(([name]) => name);
console.log(`Zapsáno ${count} odpovědí u ${rowsOf.size} jídel a nápojů${missing.length ? `, bez hlavní suroviny: ${missing.join(', ')}` : ''}`);
const cook = [...rowsOf].filter(([name, row]) => row[2] !== 'syr' && !answers.get(name).priprava).map(([name]) => name);
if (cook.length) console.log(`Bez přípravy: ${cook.join(', ')}`);

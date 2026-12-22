# Obrázky k nahrazení před komerčním vydáním

Sestaveno 2026-12-22 skriptem `scripts/build-licenses.mjs` z metadat Wikimedia Commons (`data/licenses.json`).
Uvedené soubory mají licenci, která nedovoluje komerční užití nebo úpravy (ořez, překrytí), jsou „fair use“, nebo licenci neuvádějí.
Před vydáním v Google Play je nutné je nahradit jiným obrázkem (nebo položku ponechat bez fotky). Licence CC BY, CC BY-SA, CC0 a volná díla jsou v pořádku,
vyžadují jen uvedení autora a licence – to dělá stránka Zdroje a licence (`licence.html`).

## Souhrn

- souborů celkem: **40463**, s načtenými metadaty: **40463**, zatím nestaženo: **0**
- problémových: **2**
  - bez uvedené licence: 1
  - soubor na Commons neexistuje: 1

## Počty podle témat

| Téma | Souborů | Problémových | NC | ND | NC-ND | fair use | bez licence | chybí |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| architektura | 2671 | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| biologie | 7438 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| chemie | 1936 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| dobyvani | 177 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| film | 920 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| fyzika | 2138 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| geologie | 693 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| hadej-co | 9253 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| hadej-kde | 3621 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| historie | 4341 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| hudba | 2077 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| jidlo | 833 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| literatura | 2450 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| mytologie | 1315 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| souvislosti | 38 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| sport | 2268 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| technika | 1639 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| umeni | 1885 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| vlajky | 2630 | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| vynalezy | 38 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zemepis | 5717 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Mimo povolené licence (193)

Licence, které nejsou v seznamu povolených pro komerční užití (`ALLOWED_LICENSES` ve skriptu): GFDL bez druhé licence CC, GPL, AGPL,
licence bankovek, soubory bez licence. Nahrazují se v `PHOTO_REPLACEMENTS` (`scripts/lib/wikidata.mjs`), pak `npm run build:fotky`.

| Soubor | Témata | Licence | Autor |
| --- | --- | --- | --- |
| [100 m hurdles Memorial Van Damme 2010.jpg](https://commons.wikimedia.org/wiki/File:100_m_hurdles_Memorial_Van_Damme_2010.jpg) | sport | GFDL | Erik van Leeuwen |
| [10000 won banknote (cropped).jpg](https://commons.wikimedia.org/wiki/File:10000_won_banknote_(cropped).jpg) | hadej-co, historie | South Korean currency | Bank of Korea |
| [12-07-12-Washington National Cathedral-RalfR-N3S 5678-5694.jpg](https://commons.wikimedia.org/wiki/File:12-07-12-Washington_National_Cathedral-RalfR-N3S_5678-5694.jpg) | architektura, hadej-co, hadej-kde | GFDL 1.2 | Ralf Roletschek |
| [12-10-25-autostadt-wolfsburg-by-RalfR-31.jpg](https://commons.wikimedia.org/wiki/File:12-10-25-autostadt-wolfsburg-by-RalfR-31.jpg) | technika | GFDL 1.2 | Ralf Roletschek (talk) - Infos über Fahrräder auf fahrradmonteur.de |
| [13-09-23-Fotoflug-Nordsee-RalfR-N3S 0008.jpg](https://commons.wikimedia.org/wiki/File:13-09-23-Fotoflug-Nordsee-RalfR-N3S_0008.jpg) | zemepis | GFDL 1.2 | Ralf Roletschek |
| [13-10-05-praha-RalfR-15.jpg](https://commons.wikimedia.org/wiki/File:13-10-05-praha-RalfR-15.jpg) | zemepis | GFDL 1.2 | Ralf Roletschek |
| [14-09-30-Velký-strahovský-stadion-RalfR-001.jpg](https://commons.wikimedia.org/wiki/File:14-09-30-Velk%C3%BD-strahovsk%C3%BD-stadion-RalfR-001.jpg) | hadej-co, hadej-kde, sport | GFDL 1.2 | Ralf Roletschek |
| [16-03-30-Klagemauer Jerusalem RalfR-DSCF7673.jpg](https://commons.wikimedia.org/wiki/File:16-03-30-Klagemauer_Jerusalem_RalfR-DSCF7673.jpg) | zemepis | GFDL 1.2 | Ralf Roletschek |
| [16-04-04-Felsendom-Tempelberg-Jerusalem-RalfR-WAT 6385.jpg](https://commons.wikimedia.org/wiki/File:16-04-04-Felsendom-Tempelberg-Jerusalem-RalfR-WAT_6385.jpg) | architektura, hadej-co, hadej-kde | GFDL 1.2 | Ralf Roletschek |
| [17-05-06-Miniaturen RR79033.jpg](https://commons.wikimedia.org/wiki/File:17-05-06-Miniaturen_RR79033.jpg) | jidlo | GFDL 1.2 | Ralf Roletschek |
| [18-08-25-Åland RRK6596a.jpg](https://commons.wikimedia.org/wiki/File:18-08-25-%C3%85land_RRK6596a.jpg) | biologie, hadej-co | GFDL 1.2 | Ralf Roletschek |
| [19-01-18-Prednistrowien-RalfR-18.jpg](https://commons.wikimedia.org/wiki/File:19-01-18-Prednistrowien-RalfR-18.jpg) | zemepis | GFDL 1.2 | Ralf Roletschek |
| [1e9m comparison Gamma Orionis, Algol B, the Sun, and smaller - antialiased no transparency.png](https://commons.wikimedia.org/wiki/File:1e9m_comparison_Gamma_Orionis,_Algol_B,_the_Sun,_and_smaller_-_antialiased_no_transparency.png) | fyzika | GPLv2 | User:84user, User:Paul Stansifer and others (see "source") |
| [2009-09-gulasch-pörkölt-paprikas-3.jpg](https://commons.wikimedia.org/wiki/File:2009-09-gulasch-p%C3%B6rk%C3%B6lt-paprikas-3.jpg) | hadej-co, jidlo | GFDL 1.2 | Ralf Roletschek |
| [2019 07 26 Trampe Windkraftanlagen DJI 0041.jpg](https://commons.wikimedia.org/wiki/File:2019_07_26_Trampe_Windkraftanlagen_DJI_0041.jpg) | technika | GFDL 1.2 | Daniela Kloth |
| [3matzot.jpg](https://commons.wikimedia.org/wiki/File:3matzot.jpg) | hadej-co, jidlo | GFDL 1.2 | Jonathunder |
| [Aeroflot RA Ilyushin Il-86 von Wedelstaedt.jpg](https://commons.wikimedia.org/wiki/File:Aeroflot_RA_Ilyushin_Il-86_von_Wedelstaedt.jpg) | technika | GFDL 1.2 | Konstantin von Wedelstaedt |
| [Agrotis segetum01.jpg](https://commons.wikimedia.org/wiki/File:Agrotis_segetum01.jpg) | biologie | GFDL 1.2 | Manfred Hund |
| [Air Transat A310 (C-GTSF) @ LHR, Aug 2009.jpg](https://commons.wikimedia.org/wiki/File:Air_Transat_A310_(C-GTSF)_@_LHR,_Aug_2009.jpg) | technika | GFDL 1.2 | Konstantin Von Wedelstaedt |
| [Airbus A300B4-603, Lufthansa AN0520385.jpg](https://commons.wikimedia.org/wiki/File:Airbus_A300B4-603,_Lufthansa_AN0520385.jpg) | technika | GFDL | Raimund Stehmann |
| [Albert Speer jr DSC 9881.jpg](https://commons.wikimedia.org/wiki/File:Albert_Speer_jr_DSC_9881.jpg) | architektura | GFDL 1.2 | Eva K. |
| [Almaz Ayana Beijing 2015.jpg](https://commons.wikimedia.org/wiki/File:Almaz_Ayana_Beijing_2015.jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [AmericanCollie2.jpg](https://commons.wikimedia.org/wiki/File:AmericanCollie2.jpg) | biologie | GPL | Stephanie Noelle na projektu Wikipedie v jazyce němčina |
| [Ampulex compressa.jpg](https://commons.wikimedia.org/wiki/File:Ampulex_compressa.jpg) | biologie | GFDL 1.2 | Muhammad Mahdi Karim |
| [Anita Włodarczyk Berlin 2009.JPG](https://commons.wikimedia.org/wiki/File:Anita_W%C5%82odarczyk_Berlin_2009.JPG) | sport | GFDL | Erik van Leeuwen |
| [Antonov An-12B, Antonov Design Bureau AN0373725.jpg](https://commons.wikimedia.org/wiki/File:Antonov_An-12B,_Antonov_Design_Bureau_AN0373725.jpg) | technika | GFDL 1.2 | Árpád Gordos |
| [Antonov An-32 9Q-CAC.jpg](https://commons.wikimedia.org/wiki/File:Antonov_An-32_9Q-CAC.jpg) | technika | GFDL | Guido Potters |
| [Areale Capreolus capreolus.jpg](https://commons.wikimedia.org/wiki/File:Areale_Capreolus_capreolus.jpg) | biologie | GPL | – |
| [Argentinosaurus DSC 2943.jpg](https://commons.wikimedia.org/wiki/File:Argentinosaurus_DSC_2943.jpg) | biologie, hadej-co | GFDL 1.2 | Eva K. |
| [Armed Forces of Malta Air Wing Aerospatiale SA-316B Alouette III Zammit-2.jpg](https://commons.wikimedia.org/wiki/File:Armed_Forces_of_Malta_Air_Wing_Aerospatiale_SA-316B_Alouette_III_Zammit-2.jpg) | technika | GFDL 1.2 | Gordon Zammit |
| [ATR ATR-72-202, LOT - Polish Airlines - Polskie Linie Lotnicze (EuroLOT) AN2020929.jpg](https://commons.wikimedia.org/wiki/File:ATR_ATR-72-202,_LOT_-_Polish_Airlines_-_Polskie_Linie_Lotnicze_(EuroLOT)_AN2020929.jpg) | technika | GFDL 1.2 | Konstantin von Wedelstaedt |
| [Australian wood duck - male.jpg](https://commons.wikimedia.org/wiki/File:Australian_wood_duck_-_male.jpg) | biologie | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Canon 70-200mm f/2.8 L |
| [Bassin minier du Nord-Pas-de-Calais - Vues générales du patrimoine.jpg](https://commons.wikimedia.org/wiki/File:Bassin_minier_du_Nord-Pas-de-Calais_-_Vues_g%C3%A9n%C3%A9rales_du_patrimoine.jpg) | zemepis | GFDL 1.2 | Jérémy-Günther-Heinz Jähnick |
| [BEA de Havilland DH-106 Comet 4B Berlin.jpg](https://commons.wikimedia.org/wiki/File:BEA_de_Havilland_DH-106_Comet_4B_Berlin.jpg) | technika | GFDL 1.2 | BEA_De_Havilland_DH-106_Comet_4B_Manteufel.jpg: Ralf Manteufel derivative work: Altair78 (talk) |
| [Beatrice Chebet 5000m women final 2 Oregon 2022 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Beatrice_Chebet_5000m_women_final_2_Oregon_2022_(cropped).jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Blismes elm 2007.jpg](https://commons.wikimedia.org/wiki/File:Blismes_elm_2007.jpg) | biologie | GFDL | Eric Collin. Original uploader was Ptelea at en.wikipedia |
| [Blue1 Boeing 717-200 OH-BLJ ARN 2012-6-30.png](https://commons.wikimedia.org/wiki/File:Blue1_Boeing_717-200_OH-BLJ_ARN_2012-6-30.png) | technika | GFDL 1.2 | Alan Lebeda |
| [Boletus appendiculatus.jpg](https://commons.wikimedia.org/wiki/File:Boletus_appendiculatus.jpg) | biologie | GFDL 1.2 | Vlastní dílo |
| [Bridge Alcantara.JPG](https://commons.wikimedia.org/wiki/File:Bridge_Alcantara.JPG) | architektura | GFDL | Dantla from de.wikipedia |
| [Bright red tomato and cross section02.jpg](https://commons.wikimedia.org/wiki/File:Bright_red_tomato_and_cross_section02.jpg) | biologie, jidlo | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Sigma 150mm f/2.8 |
| [Broccoli bunches.jpg](https://commons.wikimedia.org/wiki/File:Broccoli_bunches.jpg) | jidlo | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Tamron 28-75mm f/2.8 |
| [Budgerigar-male-strzelecki-qld.jpg](https://commons.wikimedia.org/wiki/File:Budgerigar-male-strzelecki-qld.jpg) | biologie, hadej-co | GFDL 1.2 | Benjamint444 |
| [Budz.jpg](https://commons.wikimedia.org/wiki/File:Budz.jpg) | jidlo | GFDL | Kagor |
| [Canetoadfemale.jpg](https://commons.wikimedia.org/wiki/File:Canetoadfemale.jpg) | biologie, hadej-co | GFDL 1.2 | Benjamint444 |
| [Cannabis indica Selkem.jpg](https://commons.wikimedia.org/wiki/File:Cannabis_indica_Selkem.jpg) | biologie | GPL | – |
| [Canon PowerShot A95 - front and back.jpg](https://commons.wikimedia.org/wiki/File:Canon_PowerShot_A95_-_front_and_back.jpg) | fyzika | GFDL 1.2 | Fir0002 (composite version by Matt57) |
| [Canteloupe and cross section.jpg](https://commons.wikimedia.org/wiki/File:Canteloupe_and_cross_section.jpg) | biologie | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Sigma 150mm f/2.8 |
| [Cardhill Transport, 2000-06-25.png](https://commons.wikimedia.org/wiki/File:Cardhill_Transport,_2000-06-25.png) | sport | GPL | OpenTTD authors; OpenGFX authors; Derpy Hooves (take screenshot) |
| [Centre-Pompidou-metz-esplanade.png](https://commons.wikimedia.org/wiki/File:Centre-Pompidou-metz-esplanade.png) | architektura | soubor na Commons neexistuje | – |
| [Container Ship.jpg](https://commons.wikimedia.org/wiki/File:Container_Ship.jpg) | technika | GFDL 1.2 | Muhammad Mahdi Karim |
| [Crimson rosella feeding on african boxthorn.jpg](https://commons.wikimedia.org/wiki/File:Crimson_rosella_feeding_on_african_boxthorn.jpg) | biologie | GFDL 1.2 | See below |
| [Cuculus canorus vogelartinfo chris romeiks CHR0791 cropped.jpg](https://commons.wikimedia.org/wiki/File:Cuculus_canorus_vogelartinfo_chris_romeiks_CHR0791_cropped.jpg) | biologie, hadej-co | GFDL 1.2 | Cuculus_canorus_vogelartinfo_chris_romeiks_CHR0791.jpg: Vogelartinfo derivative work: Bogbumper (talk) |
| [Currency South Korea.jpg](https://commons.wikimedia.org/wiki/File:Currency_South_Korea.jpg) | vlajky | South Korean currency | The Bank of Korea, 한국은행 |
| [Czechoslovak Air Force Mikoyan-Gurevich MiG-21R Lofting-4.jpg](https://commons.wikimedia.org/wiki/File:Czechoslovak_Air_Force_Mikoyan-Gurevich_MiG-21R_Lofting-4.jpg) | technika | GFDL 1.2 | Chris Lofting |
| [Dafne Schippers2 London 2017 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Dafne_Schippers2_London_2017_(cropped).jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Dar es Salaam before dusk.jpg](https://commons.wikimedia.org/wiki/File:Dar_es_Salaam_before_dusk.jpg) | hadej-kde, zemepis | GFDL 1.2 | Muhammad Mahdi Karim |
| [Dassault Mirage IIIC, France - Air Force AN0695826.jpg](https://commons.wikimedia.org/wiki/File:Dassault_Mirage_IIIC,_France_-_Air_Force_AN0695826.jpg) | technika | GFDL 1.2 | Mike Freer - Touchdown-aviation |
| [David Rudisha Daegu 2011.jpg](https://commons.wikimedia.org/wiki/File:David_Rudisha_Daegu_2011.jpg) | sport | GFDL | Erik van Leeuwen |
| [Debian 12 Bookworm GNOME Desktop English.png](https://commons.wikimedia.org/wiki/File:Debian_12_Bookworm_GNOME_Desktop_English.png) | technika | GPL | The Debian Project |
| [Dorf Lore - Schnaps-Destillation.jpg](https://commons.wikimedia.org/wiki/File:Dorf_Lore_-_Schnaps-Destillation.jpg) | chemie | GFDL | Hans-Peter Grumpe |
| [DroidFish.jpg](https://commons.wikimedia.org/wiki/File:DroidFish.jpg) | sport | GPLv3 | Peter Österlund, Tord Romstad, Marco Costalba, Joona Kiiski |
| [E l doctorow 2751.JPG](https://commons.wikimedia.org/wiki/File:E_l_doctorow_2751.JPG) | literatura | GFDL 1.2 | Slowking4 |
| [Eastern grey kangaroo dec07 02.jpg](https://commons.wikimedia.org/wiki/File:Eastern_grey_kangaroo_dec07_02.jpg) | biologie, hadej-co | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Canon 400mm f/5.6 L |
| [Ecuatoriana Boeing 707-321C Hoppe.jpg](https://commons.wikimedia.org/wiki/File:Ecuatoriana_Boeing_707-321C_Hoppe.jpg) | technika | GFDL 1.2 | Perry Hoppe |
| [Elaine Thompson Beijing 2015.jpg](https://commons.wikimedia.org/wiki/File:Elaine_Thompson_Beijing_2015.jpg) | hadej-co, sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Elf Ow Cropped very small.jpg](https://commons.wikimedia.org/wiki/File:Elf_Ow_Cropped_very_small.jpg) | biologie, hadej-co | GFDL | Hayford Peirce (diskuse · příspěvky) |
| [Emacs Tetris vector based detail.svg](https://commons.wikimedia.org/wiki/File:Emacs_Tetris_vector_based_detail.svg) | sport | GPL | For the implementation of Tetris for Emacs, Glynn Clements. For the original screenshot of the game, User:Eldred. For t… |
| [English pointer.jpg](https://commons.wikimedia.org/wiki/File:English_pointer.jpg) | biologie | GFDL 1.2 | – |
| [Éowyn de Rohan.jpg](https://commons.wikimedia.org/wiki/File:%C3%89owyn_de_Rohan.jpg) | literatura | GFDL | Gregor Roffalski (user:Sigismond in Tolkien Gateway) |
| [Euro Series Banknotes (2019) - centered.png](https://commons.wikimedia.org/wiki/File:Euro_Series_Banknotes_(2019)_-_centered.png) | vlajky | ECB decisions ECB/2003/4 and ECB/2003/5 | The RedBurn |
| [European wasp white bg.jpg](https://commons.wikimedia.org/wiki/File:European_wasp_white_bg.jpg) | biologie, hadej-co | GFDL 1.2 | User:Fir0002 |
| [Faith Kipyegon London 2017 (cropped2).jpg](https://commons.wikimedia.org/wiki/File:Faith_Kipyegon_London_2017_(cropped2).jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Fedora 44 Workstation.png](https://commons.wikimedia.org/wiki/File:Fedora_44_Workstation.png) | technika | GPL | The Fedora Project |
| [Femke Bol Oregon 2022.jpg](https://commons.wikimedia.org/wiki/File:Femke_Bol_Oregon_2022.jpg) | hadej-co, sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Flag of Hiroshima Prefecture.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Hiroshima_Prefecture.svg) | vlajky | bez uvedené licence | Unknown |
| [Françoise Barré-Sinoussi-press conference Dec 06th, 2008-1.jpg](https://commons.wikimedia.org/wiki/File:Fran%C3%A7oise_Barr%C3%A9-Sinoussi-press_conference_Dec_06th,_2008-1.jpg) | biologie | GFDL 1.2 | Prolineserver (talk) |
| [Freckled-duck-female.jpg](https://commons.wikimedia.org/wiki/File:Freckled-duck-female.jpg) | biologie | GFDL 1.2 | Benjamint444 |
| [FreeDOS-1.0-LiveCD-Boot.png](https://commons.wikimedia.org/wiki/File:FreeDOS-1.0-LiveCD-Boot.png) | technika | GPL | Y2kbug |
| [Frenguellisaurus ischigualastensis DSC 6185.jpg](https://commons.wikimedia.org/wiki/File:Frenguellisaurus_ischigualastensis_DSC_6185.jpg) | biologie, hadej-co | GFDL 1.2 | Eva K. |
| [French marigold Tagetes patula.jpg](https://commons.wikimedia.org/wiki/File:French_marigold_Tagetes_patula.jpg) | biologie | GFDL 1.2 | Muhammad Mahdi Karim |
| [GNU Make 4.3 screenshot.png](https://commons.wikimedia.org/wiki/File:GNU_Make_4.3_screenshot.png) | technika | GPL | Software: GNU Project Screenshot: VulcanSphere |
| [Golf von Mexiko NASA World Wind Globe.jpg](https://commons.wikimedia.org/wiki/File:Golf_von_Mexiko_NASA_World_Wind_Globe.jpg) | zemepis | GPL | Národní úřad pro letectví a kosmonautiku |
| [Gombe Stream NP Mutter und Kind.jpg](https://commons.wikimedia.org/wiki/File:Gombe_Stream_NP_Mutter_und_Kind.jpg) | zemepis | GFDL 1.2 | Ikiwaner |
| [Hamal b.jpg](https://commons.wikimedia.org/wiki/File:Hamal_b.jpg) | fyzika | GPL | Kirk39 |
| [Hanzi.svg](https://commons.wikimedia.org/wiki/File:Hanzi.svg) | literatura | APL | User:Kjoonlee, User:Tomchen1989 |
| [Happy Birthday.svg](https://commons.wikimedia.org/wiki/File:Happy_Birthday.svg) | hudba | GFDL | Guido Gonzato |
| [Helium discharge tube.jpg](https://commons.wikimedia.org/wiki/File:Helium_discharge_tube.jpg) | chemie, hadej-co | GFDL 1.2 | Alchemist-hp (talk) (www.pse-mendelejew.de) |
| [Horkýže Slíže na úvalském festivalu.jpg](https://commons.wikimedia.org/wiki/File:Hork%C3%BD%C5%BEe_Sl%C3%AD%C5%BEe_na_%C3%BAvalsk%C3%A9m_festivalu.jpg) | hudba | GFDL | Filip Štancl at cs.wikipedia |
| [Hot metalwork.jpg](https://commons.wikimedia.org/wiki/File:Hot_metalwork.jpg) | fyzika | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Tamron 28-75mm f/2.8 |
| [House-Crow444.jpg](https://commons.wikimedia.org/wiki/File:House-Crow444.jpg) | biologie, hadej-co | GFDL 1.2 | Benjamint444 |
| [Iberia - Douglas DC-8-63.jpg](https://commons.wikimedia.org/wiki/File:Iberia_-_Douglas_DC-8-63.jpg) | technika | GFDL 1.2 | Steve Fitzgerald |
| [Indus near Skardu.jpg](https://commons.wikimedia.org/wiki/File:Indus_near_Skardu.jpg) | zemepis | GFDL | Kogo |
| [Italien Grugliasco Gebäude von De Tomaso.jpg](https://commons.wikimedia.org/wiki/File:Italien_Grugliasco_Geb%C3%A4ude_von_De_Tomaso.jpg) | technika | GFDL | Buch-t |
| [Jama Masjid, Delhi.jpg](https://commons.wikimedia.org/wiki/File:Jama_Masjid,_Delhi.jpg) | architektura, hadej-co, hadej-kde, zemepis | GFDL 1.2 | Muhammad Mahdi Karim |
| [Japanese Macaque area.svg](https://commons.wikimedia.org/wiki/File:Japanese_Macaque_area.svg) | biologie | GFDL | Termininja |
| [Jessica Ennis Daegu 2011.jpg](https://commons.wikimedia.org/wiki/File:Jessica_Ennis_Daegu_2011.jpg) | sport | GFDL | Erik van Leeuwen |
| [Joshua Cheptegei at Oregon 2022 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Joshua_Cheptegei_at_Oregon_2022_(cropped).jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Julien Alfred Glasgow 2024.jpg](https://commons.wikimedia.org/wiki/File:Julien_Alfred_Glasgow_2024.jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [KDE Plasma 5.23 on FreeBSD 13.0 screenshot.png](https://commons.wikimedia.org/wiki/File:KDE_Plasma_5.23_on_FreeBSD_13.0_screenshot.png) | technika | GPL | Software: The FreeBSD Project Screenshot: VulcanSphere |
| [KMines.png](https://commons.wikimedia.org/wiki/File:KMines.png) | sport | GPL | User:Ysangkok |
| [Kongur south.jpg](https://commons.wikimedia.org/wiki/File:Kongur_south.jpg) | zemepis | GFDL | A. Lebedev |
| [KSokoban-screenshot.png](https://commons.wikimedia.org/wiki/File:KSokoban-screenshot.png) | sport | GPL | Anders Widell (game author) ; Mussah RAZEH (take screenshot) |
| [LAF Spartan 07.jpg](https://commons.wikimedia.org/wiki/File:LAF_Spartan_07.jpg) | technika | GFDL | Ministry of National Defence Republic of Lithuania |
| [Lech Kaczyński.jpg](https://commons.wikimedia.org/wiki/File:Lech_Kaczy%C5%84ski.jpg) | hadej-co, historie | GFDL 1.2 | Chancellery of the President of the Republic of Poland |
| [Letzigrund 2014 European Athletics Championships.jpg](https://commons.wikimedia.org/wiki/File:Letzigrund_2014_European_Athletics_Championships.jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Lina Kostenko (cropped).jpg](https://commons.wikimedia.org/wiki/File:Lina_Kostenko_(cropped).jpg) | hadej-co, literatura | GFDL | keymaster |
| [Liu Xiang Doha 2010 cropped.jpg](https://commons.wikimedia.org/wiki/File:Liu_Xiang_Doha_2010_cropped.jpg) | sport | GFDL | Liu_Xiang_Doha_2010.jpg: Erik van Leeuwen derivative work: MachoCarioca (talk) |
| [London - Heathrow (LHR - EGLL) AN1572653.jpg](https://commons.wikimedia.org/wiki/File:London_-_Heathrow_(LHR_-_EGLL)_AN1572653.jpg) | technika | GFDL 1.2 | Konstantin Von Wedelstaedt |
| [London City Airport Zwart.jpg](https://commons.wikimedia.org/wiki/File:London_City_Airport_Zwart.jpg) | technika | GFDL 1.2 | Frans Zwart |
| [Lotus temple daytime.jpg](https://commons.wikimedia.org/wiki/File:Lotus_temple_daytime.jpg) | architektura, hadej-co, hadej-kde, zemepis | GFDL 1.2 | Muhammad Mahdi Karim |
| [Lovcen-008-p1010045.jpg](https://commons.wikimedia.org/wiki/File:Lovcen-008-p1010045.jpg) | zemepis | GPL | – |
| [Luc Montagnier-press conference Dec 06th, 2008-6.jpg](https://commons.wikimedia.org/wiki/File:Luc_Montagnier-press_conference_Dec_06th,_2008-6.jpg) | biologie | GFDL 1.2 | Prolineserver (talk) |
| [Luscinia luscinia vogelartinfo chris romeiks CHR3635.jpg](https://commons.wikimedia.org/wiki/File:Luscinia_luscinia_vogelartinfo_chris_romeiks_CHR3635.jpg) | biologie, hadej-co | GFDL 1.2 | Vogelartinfo |
| [Lux Products TX9600TS Thermostat.jpg](https://commons.wikimedia.org/wiki/File:Lux_Products_TX9600TS_Thermostat.jpg) | technika | GFDL | Dennis Murphy |
| [Magpie goose.jpg](https://commons.wikimedia.org/wiki/File:Magpie_goose.jpg) | biologie, hadej-co | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Canon 400mm f/5.6 L |
| [Mapa Pinus pinea.png](https://commons.wikimedia.org/wiki/File:Mapa_Pinus_pinea.png) | biologie | GFDL | MPF |
| [Maria Mutola Valence 2008 cropped.jpg](https://commons.wikimedia.org/wiki/File:Maria_Mutola_Valence_2008_cropped.jpg) | sport | GFDL | Maria_Mutola_Valence_2008.jpg: Erik van Leeuwen derivative work: MachoCarioca (talk) |
| [Martin Chalfie-press conference Dec 07th, 2008-4.jpg](https://commons.wikimedia.org/wiki/File:Martin_Chalfie-press_conference_Dec_07th,_2008-4.jpg) | chemie, hadej-co | GFDL 1.2 | Prolineserver (talk) |
| [Maryna Bekh-Romanchuk 2023 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Maryna_Bekh-Romanchuk_2023_(cropped).jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Masherbrum.jpg](https://commons.wikimedia.org/wiki/File:Masherbrum.jpg) | zemepis | GFDL | Kogo |
| [Mass demonstration in Iran, date unknown.jpg](https://commons.wikimedia.org/wiki/File:Mass_demonstration_in_Iran,_date_unknown.jpg) | historie | GFDL | NeznámýUnknown author |
| [Mazda RX-8 on freeway.jpg](https://commons.wikimedia.org/wiki/File:Mazda_RX-8_on_freeway.jpg) | technika | GFDL 1.2 | Fir0002 |
| [MCA friction net.gif](https://commons.wikimedia.org/wiki/File:MCA_friction_net.gif) | fyzika | GFDL | Laesod |
| [McDonnell Douglas DC-10-10, Turkish Airlines AN1815013.jpg](https://commons.wikimedia.org/wiki/File:McDonnell_Douglas_DC-10-10,_Turkish_Airlines_AN1815013.jpg) | historie | GFDL 1.2 | Steve Fitzgerald |
| [Me 262 flight show at ILA 2006 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Me_262_flight_show_at_ILA_2006_(cropped).jpg) | technika | GPLv3 | Noop1958 |
| [Melag Autoclave 11.JPG](https://commons.wikimedia.org/wiki/File:Melag_Autoclave_11.JPG) | chemie | GPL | Sterilgutassistentin |
| [MiG-25RBS Pichugin-1.jpg](https://commons.wikimedia.org/wiki/File:MiG-25RBS_Pichugin-1.jpg) | technika | GFDL 1.2 | Dmitriy Pichugin |
| [MiG-31 Pichugin-1.jpg](https://commons.wikimedia.org/wiki/File:MiG-31_Pichugin-1.jpg) | technika | GFDL 1.2 | Dmitriy Pichugin |
| [Michel Platini 2010 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Michel_Platini_2010_(cropped).jpg) | hadej-co, sport | GFDL 1.2 | Chancellery of the President of the Republic of Poland |
| [Mikoyan-Gurevich MiG-35 MAKS'2007 Pichugin.jpg](https://commons.wikimedia.org/wiki/File:Mikoyan-Gurevich_MiG-35_MAKS%272007_Pichugin.jpg) | technika | GFDL 1.2 | Dmitriy Pichugin |
| [Monopoly board on white bg.jpg](https://commons.wikimedia.org/wiki/File:Monopoly_board_on_white_bg.jpg) | sport | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Canon 70-200mm f/2.8 L |
| [Morane D-3801 J-143.jpg](https://commons.wikimedia.org/wiki/File:Morane_D-3801_J-143.jpg) | technika | GFDL | Kogo |
| [Mordovia Airlines Antonov An-24.jpg](https://commons.wikimedia.org/wiki/File:Mordovia_Airlines_Antonov_An-24.jpg) | technika | GFDL 1.2 | Dmitriy Pichugin |
| [Motorbike rider mono.jpg](https://commons.wikimedia.org/wiki/File:Motorbike_rider_mono.jpg) | sport | GFDL 1.2 | User:Fir0002 |
| [Mt hotham alpine range scenery.jpg](https://commons.wikimedia.org/wiki/File:Mt_hotham_alpine_range_scenery.jpg) | zemepis | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Canon 17-40mm f/4 L |
| [Mtr 0.95 screenshot.png](https://commons.wikimedia.org/wiki/File:Mtr_0.95_screenshot.png) | technika | GPL | Software: BitWizard B.V., Screenshot: VulcanSphere |
| [Muenster-100725-16079-Lamberti.jpg](https://commons.wikimedia.org/wiki/File:Muenster-100725-16079-Lamberti.jpg) | hadej-kde, zemepis | GFDL 1.2 | Mbdortmund |
| [Musca domestica housefly.jpg](https://commons.wikimedia.org/wiki/File:Musca_domestica_housefly.jpg) | biologie, hadej-co | GFDL 1.2 | Muhammad Mahdi Karim |
| [Mycena pura Rettichhelmling.jpg](https://commons.wikimedia.org/wiki/File:Mycena_pura_Rettichhelmling.jpg) | biologie | GFDL 1.2 | Eva K. / Eva K. |
| [Nectarines early morning.jpg](https://commons.wikimedia.org/wiki/File:Nectarines_early_morning.jpg) | jidlo | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Tamron 28-75mm f/2.8 |
| [Nevado del Huila (5321495400).jpg](https://commons.wikimedia.org/wiki/File:Nevado_del_Huila_(5321495400).jpg) | zemepis | GFDL 1.2 | Pablo Andrés Ortega Chávez |
| [Noah Lyles Oregon 2022.jpg](https://commons.wikimedia.org/wiki/File:Noah_Lyles_Oregon_2022.jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Pavel Maslák Ostrava 2011.jpg](https://commons.wikimedia.org/wiki/File:Pavel_Masl%C3%A1k_Ostrava_2011.jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Peter Mansfield Leipzig.jpg](https://commons.wikimedia.org/wiki/File:Peter_Mansfield_Leipzig.jpg) | fyzika | GFDL 1.2 | Prolineserver |
| [Pilatus PC-12-45, Royal Flying Doctor Service AN0636290.jpg](https://commons.wikimedia.org/wiki/File:Pilatus_PC-12-45,_Royal_Flying_Doctor_Service_AN0636290.jpg) | technika | GFDL 1.2 | Chris Finney |
| [POL Jozef Goslawski 1960.jpg](https://commons.wikimedia.org/wiki/File:POL_Jozef_Goslawski_1960.jpg) | hadej-co, umeni | GFDL | Wanda Gosławska |
| [Poutine.JPG](https://commons.wikimedia.org/wiki/File:Poutine.JPG) | jidlo | GFDL 1.2 | Jonathunder |
| [Proton Yakovlev Yak-42 RA-42434 Ryabtsev.jpg](https://commons.wikimedia.org/wiki/File:Proton_Yakovlev_Yak-42_RA-42434_Ryabtsev.jpg) | historie | GFDL 1.2 | Sergey Ryabtsev |
| [PZL Bielsko Glider, Air Show Bielsko-Biała (2009).JPG](https://commons.wikimedia.org/wiki/File:PZL_Bielsko_Glider,_Air_Show_Bielsko-Bia%C5%82a_(2009).JPG) | sport | GFDL | Silar |
| [R Terminal.png](https://commons.wikimedia.org/wiki/File:R_Terminal.png) | technika | GPL | TrantorFr (talk) 23:48, 22 July 2010 (UTC) |
| [RAF Eurofighter EF-2000 Typhoon F2 Lofting-1.jpg](https://commons.wikimedia.org/wiki/File:RAF_Eurofighter_EF-2000_Typhoon_F2_Lofting-1.jpg) | technika | GFDL 1.2 | Chris Lofting |
| [RangemapofAbramis sapa.jpg](https://commons.wikimedia.org/wiki/File:RangemapofAbramis_sapa.jpg) | biologie | GPL | <Andrew69.> |
| [Raspberries05.jpg](https://commons.wikimedia.org/wiki/File:Raspberries05.jpg) | jidlo | GFDL 1.2 | User:Fir0002 |
| [Red capsicum and cross section.jpg](https://commons.wikimedia.org/wiki/File:Red_capsicum_and_cross_section.jpg) | jidlo | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Sigma 150mm f/2.8 |
| [Renaud Lavillenie2 Barcelona 2010.jpg](https://commons.wikimedia.org/wiki/File:Renaud_Lavillenie2_Barcelona_2010.jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Rod laver arena by night.jpg](https://commons.wikimedia.org/wiki/File:Rod_laver_arena_by_night.jpg) | hadej-co, hadej-kde, sport | GFDL 1.2 | – |
| [Rodeo Drive & Via Rodeo, Beverly Hills, LA, CA, jjron 21.03.2012.jpg](https://commons.wikimedia.org/wiki/File:Rodeo_Drive_%26_Via_Rodeo,_Beverly_Hills,_LA,_CA,_jjron_21.03.2012.jpg) | zemepis | GFDL 1.2 | jjron |
| [Roger Tsien-press conference Dec 07th, 2008-2.jpg](https://commons.wikimedia.org/wiki/File:Roger_Tsien-press_conference_Dec_07th,_2008-2.jpg) | chemie, hadej-co | GFDL 1.2 | Prolineserver (talk) |
| [Roman sculpture.jpg](https://commons.wikimedia.org/wiki/File:Roman_sculpture.jpg) | mytologie | GFDL | Erin Silversmith (diskuse · příspěvky) |
| [Royal Spoonbill mouth open.jpg](https://commons.wikimedia.org/wiki/File:Royal_Spoonbill_mouth_open.jpg) | biologie, hadej-co | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Canon 400mm f/5.6 L |
| [Russian Air Force Kamov Ka-50.jpg](https://commons.wikimedia.org/wiki/File:Russian_Air_Force_Kamov_Ka-50.jpg) | technika | GFDL 1.2 | Dmitriy Pichugin |
| [Shelly Fraser Oregon 22.jpg](https://commons.wikimedia.org/wiki/File:Shelly_Fraser_Oregon_22.jpg) | hadej-co, sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Signal Android 7.28.4 blue.png](https://commons.wikimedia.org/wiki/File:Signal_Android_7.28.4_blue.png) | technika | AGPL | Albe.26.1 |
| [Spaltlampe-2.jpg](https://commons.wikimedia.org/wiki/File:Spaltlampe-2.jpg) | biologie | GFDL 1.2 | Ralf Roletschek |
| [Sparadrap 2.jpg](https://commons.wikimedia.org/wiki/File:Sparadrap_2.jpg) | biologie | CeCILL | Photograph by Rama |
| [Speed1c.png](https://commons.wikimedia.org/wiki/File:Speed1c.png) | technika | GFDL | Rohloff AG |
| [Sukhoi Su-30MK of the Russian Air Force.jpg](https://commons.wikimedia.org/wiki/File:Sukhoi_Su-30MK_of_the_Russian_Air_Force.jpg) | technika | GFDL 1.2 | Sergey Krivchikov |
| [Sukhoi Su-33 in 2010 (5).jpg](https://commons.wikimedia.org/wiki/File:Sukhoi_Su-33_in_2010_(5).jpg) | technika | GFDL 1.2 | Igor Bubin |
| [Sukhoi Su-37 at Farnborough 1996 airshow.jpg](https://commons.wikimedia.org/wiki/File:Sukhoi_Su-37_at_Farnborough_1996_airshow.jpg) | technika | GFDL 1.2 | Mike Freer |
| [Sydney McLaughlin-Levrone Oregon 2022 4x400m final.jpg](https://commons.wikimedia.org/wiki/File:Sydney_McLaughlin-Levrone_Oregon_2022_4x400m_final.jpg) | sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [Tangerine-dream-ebw-2 (cropped).jpg](https://commons.wikimedia.org/wiki/File:Tangerine-dream-ebw-2_(cropped).jpg) | hudba | GFDL | Ralf Roletschek |
| [TempleGrandin (cropped).jpg](https://commons.wikimedia.org/wiki/File:TempleGrandin_(cropped).jpg) | literatura | GFDL 1.2 | Jonathunder |
| [Thurbo GTW 28 ueber dem Rheinfall.jpg](https://commons.wikimedia.org/wiki/File:Thurbo_GTW_28_ueber_dem_Rheinfall.jpg) | technika | GFDL | Kabelleger / David Gubler (http://www.bahnbilder.ch) |
| [Times New Roman-sample.svg](https://commons.wikimedia.org/wiki/File:Times_New_Roman-sample.svg) | umeni | GFDL | TimesRomanSp.svg: Rbpolsen derivative work: Kuyrebik (talk) |
| [Tsing Ma Bridge 2.jpg](https://commons.wikimedia.org/wiki/File:Tsing_Ma_Bridge_2.jpg) | architektura | GFDL | mageba sa (wahrscheinlich Benutzer:Mageba) |
| [TucholskyParis1928.jpg](https://commons.wikimedia.org/wiki/File:TucholskyParis1928.jpg) | hadej-co, literatura | GFDL 1.2 | Sonja Thomassen |
| [Tulpar Air Yakovlev Yak-40.jpg](https://commons.wikimedia.org/wiki/File:Tulpar_Air_Yakovlev_Yak-40.jpg) | technika | GFDL 1.2 | Sergey Riabsev |
| [Tupolev Tu-22LL at MAKS-1993 airshow.jpg](https://commons.wikimedia.org/wiki/File:Tupolev_Tu-22LL_at_MAKS-1993_airshow.jpg) | technika | GFDL 1.2 | Rob Schleiffert |
| [Tyson Gay Berlin 2009-2.JPG](https://commons.wikimedia.org/wiki/File:Tyson_Gay_Berlin_2009-2.JPG) | sport | GFDL | Tyson_Gay_Berlin_2009.JPG: Erik van Leeuwen derivative work: MachoCarioca (talk) |
| [Ubuntu 26.04 LTS desktop.png](https://commons.wikimedia.org/wiki/File:Ubuntu_26.04_LTS_desktop.png) | technika | GPL | Canonical Ltd. |
| [Uj forintok.png](https://commons.wikimedia.org/wiki/File:Uj_forintok.png) | vlajky | Hungarian banknote | Magyar Nemzeti Bank |
| [Veronica Campbell Daegu 2011 cropped.jpg](https://commons.wikimedia.org/wiki/File:Veronica_Campbell_Daegu_2011_cropped.jpg) | sport | GFDL | Veronica_Campbell_Daegu_2011.jpg: Erik van Leeuwen derivative work: MachoCarioca |
| [Vítězslav Veselý 2010 Arena Games.jpg](https://commons.wikimedia.org/wiki/File:V%C3%ADt%C4%9Bzslav_Vesel%C3%BD_2010_Arena_Games.jpg) | hadej-co, sport | GFDL | Erik van Leeuwen |
| [Water skiing on the yarra02.jpg](https://commons.wikimedia.org/wiki/File:Water_skiing_on_the_yarra02.jpg) | sport | GFDL 1.2 | fir0002 , flagstaffotos [at] gmail.com Canon 20D + Canon 400mm f/5.6 L |
| [Watered pattern on sword blade1.Iran.JPG](https://commons.wikimedia.org/wiki/File:Watered_pattern_on_sword_blade1.Iran.JPG) | chemie | GFDL | Rahil Alipour Ata Abadi |
| [Wild shortbeak echidna.jpg](https://commons.wikimedia.org/wiki/File:Wild_shortbeak_echidna.jpg) | biologie, hadej-co | GFDL 1.2 | User:Fir0002 |
| [Willow gentian.jpg](https://commons.wikimedia.org/wiki/File:Willow_gentian.jpg) | biologie | GFDL | Steve1nova |
| [Wine grapes03.jpg](https://commons.wikimedia.org/wiki/File:Wine_grapes03.jpg) | jidlo | GFDL 1.2 | Fir0002 |
| [WordPress PostEdit.png](https://commons.wikimedia.org/wiki/File:WordPress_PostEdit.png) | technika | GPL | Gmoran6 |
| [YosriRotiTempayan.jpg](https://commons.wikimedia.org/wiki/File:YosriRotiTempayan.jpg) | hadej-co, jidlo | GFDL | Yosri at ms.wikipedia. Later version(s) were uploaded by PM Poon at ms.wikipedia. |
| [Zuzana Hejnová Moscow 2013.jpg](https://commons.wikimedia.org/wiki/File:Zuzana_Hejnov%C3%A1_Moscow_2013.jpg) | hadej-co, sport | GFDL | Erik van Leeuwen, attribution: Erik van Leeuwen (bron: Wikipedia). |
| [ПУАЕС.jpg](https://commons.wikimedia.org/wiki/File:%D0%9F%D0%A3%D0%90%D0%95%D0%A1.jpg) | technika | GFDL | DmitVik |
| [השטרות החדשים של ישראל.jpg](https://commons.wikimedia.org/wiki/File:%D7%94%D7%A9%D7%98%D7%A8%D7%95%D7%AA_%D7%94%D7%97%D7%93%D7%A9%D7%99%D7%9D_%D7%A9%D7%9C_%D7%99%D7%A9%D7%A8%D7%90%D7%9C.jpg) | vlajky | Use permitted by the BOI, Currency Department | Yuvalf123 |

## Seznam souborů

### bez uvedené licence (1)

| Soubor | Témata | Licence | Autor |
| --- | --- | --- | --- |
| [Flag of Hiroshima Prefecture.svg](https://commons.wikimedia.org/wiki/File:Flag_of_Hiroshima_Prefecture.svg) | vlajky | – | Unknown |

### soubor na Commons neexistuje (1)

| Soubor | Témata | Licence | Autor |
| --- | --- | --- | --- |
| [Centre-Pompidou-metz-esplanade.png](https://commons.wikimedia.org/wiki/File:Centre-Pompidou-metz-esplanade.png) | architektura | – | – |

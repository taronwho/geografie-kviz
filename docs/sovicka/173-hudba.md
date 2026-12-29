## 173. Hudba v Karetním duelu a v Dobývání, volba zvuku ve hře (29. 12. 2026)

Přání uživatele 29. 12. 2026: podkladová hudba ve dvou hrách, aspoň šest skladeb do každé, „aby to hráče už nestvalo furt to stejné dokola“, a v každé hře nastavení, „jestli chce všechen zvuk, nebo jen hudbu, nebo jen zvukové efekty, nebo nic“.

### 173.1 Volba zvuku

- Čtyři možnosti: **Všechno** (výchozí), **Jen hudba**, **Jen zvuky**, **Nic**. Pamatuje se zvlášť pro duel a zvlášť pro Dobývání (`mudrlant.zvukHry`, věc telefonu, na novou adresu se přenáší).
- Tlačítko s ikonou podle volby: v hlavičce aplikace (výběr soupeře v duelu), v liště rozcestníku Dobývání, v rozehraném duelu vedle křížku, ve hře Dobývání v levém horním rohu mapy. Klepnutí na tlačítko a na možnost stačí, okno se samo zavře. Hra ani soupeř se nezastaví.
- Jen hudba a Nic ztlumí na obrazovce té hry úplně všechny zvuky ze `sound.js`, i tóny odpovědí (`Sound.mute`). Jinde v aplikaci se nemění nic. Vibrace mají dál vlastní vypínač.
- **Vypnutý zvuk celé aplikace** (Nastavení → Zvuk) má přednost: tlačítko ukáže přeškrtnutý reproduktor a okno místo možností řekne, že je zvuk vypnutý v celé aplikaci, a nabídne ho zapnout.
- Další hra: řádek v `GAMES` (`hudba-ui.js`). Bez skladeb v `Hudba.SONGS` má jen Zapnuto a Vypnuto.

### 173.2 Jak hudba hraje

- `hudba.js`: seznam skladeb `SONGS`, zamíchané pořadí a přehrávač. Zazní všech šest, pak se zamíchají znovu a kolo nikdy nezačne skladbou, která hrála naposled. Pořadí se ukládá, takže nová partie pokračuje další skladbou.
- Hraje jen během partie (duel i hrané lekce a míchání před odvetou, otevřená běžící hra Dobývání), mezi skladbami 2,5 s ticha. Na konci partie se za 2,5 s ztiší. Skrytí aplikace, zamčení telefonu a odchod ji zastaví. Po návratu do stejné partie pokračuje tam, kde přestala.
- Hlasitost: skladby −20 LUFS krát 0,2, asi o 10 dB tišeji než zvuky hry. Při důležitém zvuku (`rank` 4 a výš, oslavné tóny) se na 1,2 s ztiší na třetinu.
- **Přes Web Audio, ne prvkem `audio`**: ten by na Androidu zastavil hudbu, kterou hráč poslouchá v jiné aplikaci, na zamčené obrazovce by ukázal přehrávač a na iPhonu nejde ztišit. V paměti je rozbalená vždy jen jedna skladba v mono 32 kHz, asi 15 MB.
- Stahuje se jen skladba, která má hrát, a po 20 s hraní následující. S vypnutou hudbou nic. V instalační mezipaměti nejsou, service worker je uloží po prvním stažení (`isImage`) a přežijí i nasazení. Celý soubor se bere najednou, požadavky na části (Range) tak nevznikají.
- Když se skladba nestáhne, hraje se bez hudby a za 30 s se zkusí další.

### 173.3 Skladby

Mono mp3 32 kHz, 64 kb/s, 118 až 120 s, každá do 1 MB, dohromady asi 11 MB. Úprava: `scripts/hudba-uprav.py` (srovná tiché a hlasité části, oříznuté ticho, celková hlasitost −20 LUFS). Konce všech skladeb jsou ověřené průběhem hlasitosti: samy doznívají, jen `dob-a` měla konec useknutý. Od začátku taktu ve 112,5 s se proto 6,7 s plynule ztišuje.

| soubor | název | hra | úpravy |
|---|---|---|---|
| `duel-a` | Hospůdka | Karetní duel | mono, srovnaná hlasitost, oříznuté ticho |
| `duel-b` | Lišácká | Karetní duel | mono, srovnaná hlasitost, oříznuté ticho |
| `duel-c` | Dvě kytary | Karetní duel | mono, srovnaná hlasitost, oříznuté ticho |
| `duel-d` | Starý klavír | Karetní duel | mono, srovnaná hlasitost, oříznuté ticho |
| `duel-e` | Valčík s cimbálem | Karetní duel | mono, srovnaná hlasitost, oříznuté ticho |
| `duel-f` | Tajemná karta | Karetní duel | mono, srovnaná hlasitost, oříznuté ticho |
| `dob-a` | Výprava | Dobývání | mono, srovnaná hlasitost, oříznuté ticho, ztišený konec |
| `dob-b` | Tah na mapě | Dobývání | mono, srovnaná hlasitost, oříznuté ticho |
| `dob-c` | Na moři | Dobývání | mono, srovnaná hlasitost, oříznuté ticho |
| `dob-d` | Karavana | Dobývání | mono, srovnaná hlasitost, oříznuté ticho |
| `dob-e` | U dvora | Dobývání | mono, srovnaná hlasitost, oříznuté ticho |
| `dob-f` | Severní zima | Dobývání | mono, srovnaná hlasitost, oříznuté ticho |

Přidání skladby: soubor přes `scripts/hudba-uprav.py`, jméno do `SONGS`, záznam do `hudba/zdroje.json`, řádek sem a na stránku licencí. Hlídá `tests/hudba-hry.test.js`.

### 173.4 Původ a licence

- ElevenLabs Music, model `eleven_music_v2_5`, 29. 12. 2026, tarif Creator, flow `rE6ETeArqzr8MurNEBk8`, každá skladba 120 s bez zpěvu. Každá stála 900 kreditů, celkem 10 800.
- Podmínky: https://elevenlabs.io/music-terms (znění z 9. 10. 2026). Tarif Creator dovoluje i komerční použití online, uvedení autora nevyžaduje. Výjimkou jsou film, televize, rozhlas a Studio Game.
- **Hra musí být Indie Game**: se všemi verzemi a doplňky vydělala od prvního komerčního vydání méně než 500 000 USD a zároveň všechny hry vývojáře za poslední uzavřený účetní rok méně než 1 000 000 USD. Počítají se všechny druhy výdělku (prodej, reklamy, předplatné) po odečtení poplatků obchodů a vrácených plateb. Kdo hranici překročí, má 60 dní na tarif, který dovoluje Studio Game (Enterprise Music), jinak musí hudbu z hry odebrat.
- Tarif Creator je jen pro jednotlivce. Kdyby hru vydávala firma, je potřeba tarif Scale, Business nebo vyšší.
- Skladby se nesmějí nabízet ostatním jako hudební knihovna ke stažení a dalšímu použití. Podmínky platí podle tarifu v den vytvoření skladby.

### 173.5 Prompty

- `duel-a` (uzel RtMDkhfo510fRqmnm01k): Cozy acoustic tavern folk instrumental, 92 BPM, warm and good-natured. Fingerpicked acoustic guitar and mandolin carry a gentle melody, with soft upright bass, light hand percussion, and an occasional mellow wooden flute. Intimate natural room sound, played quietly by a small band in the corner. Even, low energy all the way through as background music: no build-ups, no drops, no dramatic intro or ending, no vocals.
- `duel-b` (uzel 5terdxGw3eekQEyoPAkH): Playful, sly acoustic chamber jazz instrumental, 104 BPM, light and clever in mood. Pizzicato strings and a warm clarinet trade short teasing phrases over walking upright bass, brushed snare and a touch of accordion. Dry, close, acoustic sound. Steady moderate energy throughout as background music for concentrating: no loud accents, no build-ups, no dramatic intro or ending, no vocals.
- `duel-c` (uzel ogYG1GnWBB5SjYieP97a): Relaxed gypsy-swing acoustic instrumental, 112 BPM, cheerful and light. Two acoustic guitars, one with soft la-pompe rhythm and one with a nimble melodic lead, warm violin answering now and then, upright bass. Small room, close acoustic sound. Even moderate energy as quiet background music for a card game, no loud accents, no build-ups, no vocals. The last few seconds slow down gently and fade naturally to silence.
- `duel-d` (uzel zie1aTIRu7M9SA0kd6Qb): Late-evening ragtime-tinged piano instrumental, 84 BPM, unhurried and cosy. Slightly worn upright piano with a rolling left hand and a simple witty melody, soft upright bass, brushed drums very low. Warm wooden room sound. Steady calm energy as quiet background music for a card game, no loud accents, no build-ups, no vocals. The last few seconds slow down gently and fade naturally to silence.
- `duel-e` (uzel HvqsC6AZ7YWvhbFAQnp5): Rustic Central European folk instrumental in a gentle waltz, 3/4 time, 96 BPM, homely and slightly nostalgic. Hammered dulcimer and accordion share the melody over plucked double bass and soft acoustic guitar, with a mellow clarinet counter-melody. Intimate acoustic recording. Even low energy as quiet background music for a card game, no loud accents, no build-ups, no vocals. The last few seconds slow down gently and fade naturally to silence.
- `duel-f` (uzel 9JrunqFqJzpWEfgJhbhr): Mysterious, curious acoustic instrumental, 90 BPM, magical but friendly. Marimba and kalimba play an interlocking pattern, bass clarinet hums a sneaky low melody, with pizzicato cello, soft celesta and light shaker. Dry, close sound. Steady gentle energy as quiet background music for a thoughtful card game, no scary moments, no loud accents, no build-ups, no vocals. The last few seconds slow down gently and fade naturally to silence.
- `dob-a` (uzel mwbNd5BK5sYR1TqVhpuJ): Medieval-inspired adventure instrumental, 88 BPM, hopeful and calmly heroic. Lute and Celtic harp play a flowing modal melody, joined by recorder, warm low strings, soft French horn and a gentle frame drum. Spacious but quiet acoustic recording. Even moderate energy throughout as background music for a long strategy game: no big climax, no dramatic intro or ending, no vocals, no choir.
- `dob-b` (uzel pCLZYFWDwlH7QpQT9urf): Tactical, quietly tense orchestral instrumental, 96 BPM, focused and determined. Soft staccato cello and viola ostinato with hammered dulcimer, low woodwinds, muted timpani and light snare in a restrained march pulse, and a short noble oboe theme that returns now and then. Clean acoustic recording. Controlled steady energy throughout as background music for planning moves: no epic climax, no loud hits, no dramatic intro or ending, no vocals, no choir.
- `dob-c` (uzel mu4vsWWiyxFUTMI5s9JU): Seafaring exploration instrumental, 6/8 time, 100 BPM, bright and open. Fiddle and low whistle carry a flowing melody over strummed bouzouki, soft bodhran and warm cellos. Natural acoustic recording. Even moderate energy as quiet background music for a long strategy game, no climax, no loud hits, no vocals, no choir. The last few seconds slow down gently and fade naturally to silence.
- `dob-d` (uzel xXUMIppHGD711bEvyao3): Desert caravan instrumental, 92 BPM, warm, steady and intriguing. Oud and santur trade modal phrases, ney flute floats above, with soft darbuka, frame drum and low plucked bass. Spacious but quiet acoustic recording. Even moderate energy as background music for a long strategy game, no climax, no loud hits, no vocals, no choir. The last few seconds slow down gently and fade naturally to silence.
- `dob-e` (uzel a10dEUyTmKh1YWktBWuU): Elegant baroque court instrumental, 86 BPM, composed and clever. Harpsichord and small string ensemble weave light counterpoint, with a soft bassoon line and gentle transverse flute. Chamber room sound. Steady restrained energy as quiet background music for planning moves in a strategy game, no climax, no loud accents, no vocals, no choir. The last few seconds slow down gently and fade naturally to silence.
- `dob-f` (uzel 8EmWqtMUPmalzYLtPwxO): Northern winter-landscape instrumental, 80 BPM, calm, wide and determined. Nyckelharpa and tagelharpa drones under a simple lyre melody, soft low drums played with mallets, distant alto flute and warm double bass. Natural acoustic recording. Even low to moderate energy as background music for a long strategy game, no climax, no loud hits, no vocals, no choir. The last few seconds slow down gently and fade naturally to silence.

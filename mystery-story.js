// Děj díla v Tajemné otázce (od MudrlantMystery.STORY_FROM, 15. 12. 2026; hlášení hráče k Tajemné otázce 14. 12. 2026, Zimní pohádka:
// „Určitě musí být v popisu víc věcí, které mohly sloužit jako nápovědy, třeba úryvky z děje, jména postav, zápletka“). U literárních
// děl, divadelních her, pohádek, filmů, seriálů, večerníčků, komiksů a oper se při sestavení otázky dne načte celý článek z Wikipedie
// jako prostý text s nadpisy oddílů (app.js loadWikiStory). Z něj se vezme oddíl o ději (Děj, Obsah, Příběh, Synopse, Zápletka, Nástin
// děje…) a oddíl o postavách (Postavy, Hlavní postavy, Osoby). Uloží se jen to, co nápovědy použijí:
// - lines: první věty děje (začátek příběhu, ne konec ani řeč o knize), zakryté jako ostatní text otázky (odpověď a její tvary, quiz-core
//   hideAnswer), s pořadím věty v ději (at) a číslem odstavce (p), aby nápověda spojila jen věty, které jdou po sobě;
// - cast: nanejvýš tři jména postav ze seznamu postav (hlavní bývají první), která odpověď neprozradí (Hamlet u Hamleta ne).
// mystery.js buildClues z nich od STORY_FROM sestaví nápovědy „Postavy“ a „Z děje“. Čistá logika bez DOMu a sítě.
// Testy: tests/mystery-story.test.js.
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.MudrlantStory = api;
})(typeof self !== 'undefined' ? self : this, () => {
    'use strict';
    // Kategorie témat, jejichž položky mají příběh (bez pořadů, skladeb a tanců: ty děj nemají)
    const CATEGORIES = { literatura: ['dila', 'hry', 'pohadky'], film: ['filmy', 'animovane', 'serialy', 'vecernicky', 'komiksy'], hudba: ['opery'] };
    const hasStory = (topicId, category) => Boolean(CATEGORIES[topicId] && CATEGORIES[topicId].includes(category));
    // Nadpis oddílu o ději: „Děj“, „Obsah románu“, „Stručný obsah opery“, „Příběh“, „Nástin děje“ (ne „Dějiny“, „Obsazení“ ani „Námět“:
    // námět a libreto popisují spíš předlohu)
    const PLOT_HEADING = /^(?:(?:stručný|krátký)\s+)?(?:děj|obsah|příběh|synopse|synopsis|zápletka)(?:\s|$)|^(?:nástin|popis|shrnutí|přehled)\s+děje(?:\s|$)/iu;
    // Nadpis oddílu se seznamem postav (ne obsazení filmu: tam jsou jména herců)
    const CAST_HEADING = /^(?:(?:hlavní|seznam|jednající|vystupující)\s+)?(?:postavy|postav|osoby)(?:\s|$)/iu;
    const NOT_CAST = /obsazení|herc|dabing/iu;
    const HEADING = /^(={2,6})\s*(.+?)\s*\1\s*$/;
    const MAX_LINES = 8;
    const MAX_CAST = 3;
    const MAX_SENTENCE = 230;
    const MIN_WORDS = 4;
    // Děj se bere jen z první části oddílu (začátek příběhu, ne rozuzlení): aspoň prvních pár vět, jinak tři pětiny
    const PLOT_SHARE = 0.6;
    const MIN_PLOT_SENTENCES = 4;
    // Věta o knize, ne o příběhu (motto, kapitoly, vypravěč), věta o konci příběhu a přímá řeč (slavné citáty prozradí dílo zadarmo,
    // dělení vět v uvozovkách je navíc nespolehlivé)
    const META = /(?<![\p{L}])(?:motto|kapitol\p{L}*|je\s+rozdělen\p{L}*|se\s+dělí|rozdělen\p{L}*\s+(?:do|na)|vypravěč\p{L}*|vyprávěn\p{L}*\s+(?:v|z)\s+(?:první|třetí)|úryv\p{L}*|polemi\p{L}*|autor\p{L}*|spisovatel\p{L}*)(?![\p{L}])/iu;
    const ENDING = /(?<![\p{L}])(?:nakonec|na\s+konci|v\s+závěru|závěrem|epilog\p{L}*|končí|skončí|skončil\p{L}*|zakonč\p{L}*|vyjde\s+najevo|ukáže\s+se|se\s+ukáže|vyvrcholí|rozuzlení)(?![\p{L}])/iu;
    const QUOTE = /[„“”"»«]/u;

    // Oddíly prostého textu článku (API Wikipedie, explaintext s nadpisy „== Děj ==“): [{ level, title, lines }]; úvod má level 1
    const sectionsOf = (extract) => {
        const sections = [{ level: 1, title: '', lines: [] }];
        String(extract || '').split(/\r?\n/).forEach(raw => {
            const line = raw.trim();
            const heading = line.match(HEADING);
            if (heading) sections.push({ level: heading[1].length, title: heading[2].trim(), lines: [] });
            else if (line) sections[sections.length - 1].lines.push(line);
        });
        return sections;
    };
    // Řádky oddílu i s jeho pododdíly (jednání, dějství, části knihy) až po další nadpis stejné nebo vyšší úrovně
    const bodyOf = (sections, index) => {
        const lines = [...sections[index].lines];
        for (let i = index + 1; i < sections.length && sections[i].level > sections[index].level; i++) lines.push(...sections[i].lines);
        return lines;
    };
    const wordCount = (text) => String(text || '').split(/\s+/).filter(word => /\p{L}/u.test(word)).length;
    // Odstavec souvislého textu (ne řádek seznamu, popisek obrázku ani nadpis tabulky): aspoň osm slov a konec věty
    const prose = (line) => wordCount(line) >= 8 && /[.!?)“”"]$/u.test(line);
    // Jméno postavy na začátku řádku seznamu („Leontes – sicilský král“, „Paní Müllerová: posluhovačka“); „Starý pastýř“ je popis, ne jméno
    const PARTICLE = /^(?:de|da|di|du|del|della|van|von|der|den|la|le|z|ze|of|the|el|al|ben|bin)$/u;
    const castName = (line) => {
        const head = String(line || '').split(/\s+[–—-]\s+|:\s|,\s|\s\(/u)[0].trim();
        if (!head || head.length > 32 || /\d/.test(head) || head === line.trim() && wordCount(line) > 4) return '';
        const words = head.split(/\s+/);
        if (words.length > 4 || !/^\p{Lu}/u.test(words[0])) return '';
        return words.every(word => /^\p{Lu}[\p{L}'’.-]*$/u.test(word) || PARTICLE.test(word)) ? head : '';
    };
    // Surový děj a postavy z článku: { plot: [odstavce], cast: [jména] }
    const storyOf = (extract) => {
        const sections = sectionsOf(extract);
        const plotAt = sections.findIndex((section, i) => i > 0 && PLOT_HEADING.test(section.title) && bodyOf(sections, i).some(prose));
        const castAt = sections.findIndex((section, i) => i > 0 && CAST_HEADING.test(section.title) && !NOT_CAST.test(section.title));
        const plot = plotAt >= 0 ? bodyOf(sections, plotAt).filter(prose) : [];
        const names = castAt >= 0 ? bodyOf(sections, castAt).map(castName).filter(Boolean) : [];
        return { plot, cast: names.filter((name, i) => names.indexOf(name) === i) };
    };
    // Věty děje a jména postav pro nápovědy (zakryté odpovědí). core = quiz-core.js; question = otázka na název (tajemná otázka ukazuje
    // jen správnou možnost, takže se zakrývá jen odpověď, ne jména nesprávných možností); aliases = další názvy ze závorky úvodu (původní
    // název). Vrátí { lines: [{ at, p, text }], cast: [jména] }, nebo null, když z článku nic nevzejde
    const storyData = ({ extract, item, ctx, question, core, aliases = [] }) => {
        if (!extract || !item || !ctx || !question || !core || !core.hideAnswer || !core.processWikiText) return null;
        const only = { ...question, choices: (question.choices || []).filter(choice => choice && choice.correct) };
        const hide = (text) => {
            try {
                const masked = core.hideAnswer(text, only, item, ctx, { aliases });
                return core.hideAnswerCompounds ? core.hideAnswerCompounds(masked, only, item, ctx) : masked;
            } catch (error) {
                return '';
            }
        };
        const safe = (text) => { try { return !core.leakFreeText || Boolean(core.leakFreeText(text, only, item, ctx)); } catch (error) { return false; } };
        const { plot, cast } = storyOf(extract);
        const paragraphs = plot.map(paragraph => { try { return core.processWikiText(paragraph).sentences || []; } catch (error) { return []; } });
        const total = paragraphs.reduce((sum, list) => sum + list.length, 0);
        const reach = Math.max(MIN_PLOT_SENTENCES, Math.ceil(total * PLOT_SHARE));
        const lines = [];
        let at = 0;
        paragraphs.forEach((sentences, p) => sentences.forEach(sentence => {
            const index = at++;
            if (index >= reach || lines.length >= MAX_LINES) return;
            const text = String(sentence || '').trim();
            if (!text || text.length > MAX_SENTENCE || wordCount(text) < MIN_WORDS || QUOTE.test(text) || META.test(text) || ENDING.test(text)) return;
            const shown = hide(text);
            if (!shown || !safe(shown) || (core.tooManyMasks && core.tooManyMasks(shown, 3))) return;
            lines.push({ at: index, p, text: shown });
        }));
        const names = cast.filter(name => { const shown = hide(name); return shown === name && safe(shown); }).slice(0, MAX_CAST);
        return lines.length || names.length ? { lines, cast: names } : null;
    };
    return { CATEGORIES, hasStory, sectionsOf, storyOf, storyData, castName, PLOT_HEADING, CAST_HEADING };
});

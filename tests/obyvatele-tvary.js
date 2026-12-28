// Skloňování jmen obyvatel, přídavných jmen a jazyků z tests/jmena-obyvatel.json pro testy zakrývání. Schválně nezávislé na
// jmena-obyvatel.js: test tak porovnává dvě různé cesty ke stejným tvarům. Zápis slova: „Rakušan|Rakušané|Rakušanka“ = obyvatel
// (jednotné, množné, ženský tvar), „rakouský“ = přídavné jméno, „němčina“ = jazyk.
const cut = (word, count) => word.slice(0, -count);

const female = (word) => (/yně$/.test(word)
    ? ['ě', 'i', 'í', 'ím', 'ích', 'ěmi'].map(end => cut(word, 1) + end)
    : ['ka', 'ky', 'ce', 'ku', 'ko', 'kou', 'kám', 'kách', 'kami', 'ek'].map(end => cut(word, 2) + end));

const male = (one, many) => {
    let base = one;
    let hard = true;
    if (/ec$/.test(one)) { base = `${cut(one, 2)}c`; hard = false; }
    // Turek → Turka, ale Řek → Řeka
    else if (/ek$/.test(one) && one.length > 4) base = `${cut(one, 2)}k`;
    else if (/[žšřčcjzďťň]$/.test(one)) hard = false;
    const forms = new Set([one, many]);
    for (const end of [...(hard ? ['a', 'u', 'y'] : ['e', 'i']), 'ovi', 'em', 'ů', 'ům']) forms.add(base + end);
    forms.add(/k$/.test(base) ? `${cut(base, 1)}cích` : /ch$/.test(base) ? `${cut(base, 2)}ších` : base + (hard ? 'ech' : 'ích'));
    return [...forms];
};

const adjective = (word) => {
    const base = cut(word, 1);
    return [...['ý', 'á', 'é', 'ého', 'ému', 'ém', 'ou', 'ých', 'ým', 'ými', 'y'].map(end => base + end), `${base.replace(/sk$/, 'št').replace(/ck$/, 'čt')}í`];
};
const language = (word) => ['a', 'y', 'ě', 'u', 'ou'].map(end => cut(word, 1) + end);

// Řádek z tests/jmena-obyvatel.json → všechny tvary
const formsOf = (line) => line.split(' ').filter(Boolean).flatMap(entry => {
    if (entry.includes('|')) { const [one, many, woman] = entry.split('|'); return [...male(one, many), ...female(woman)]; }
    if (/ý$/.test(entry)) return adjective(entry);
    return /ina$/.test(entry) ? language(entry) : [entry];
});

module.exports = { formsOf };

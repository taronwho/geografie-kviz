// Pokusná pravidla Karetního duelu (oddíl 85.44): engine, katalog a boti se berou z téhle složky, ostatní moduly z kořene repozitáře.
// Stačí tenhle soubor načíst jako první. Hra sama se tím nemění.
'use strict';
const Module = require('module');
const path = require('path');
const fs = require('fs');
const HERE = __dirname;
const ROOT = path.join(HERE, '..', '..');
const OWN = ['duel.js', 'duel-katalog.js', 'duel-boti.js'];
const original = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
    if (request.startsWith('.') && parent && parent.filename) {
        const file = path.resolve(path.dirname(parent.filename), request);
        const name = path.basename(file);
        if (path.dirname(file) === ROOT && OWN.includes(name)) return path.join(HERE, name);
        if (path.dirname(file) === HERE && !fs.existsSync(file)) return original.call(this, path.join(ROOT, name), parent, ...rest);
    }
    return original.call(this, request, parent, ...rest);
};

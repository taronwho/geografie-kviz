// Doplní do data/countries.json místa uvnitř států (places) z data/vlajky.json; volá se i na konci build:countries a build:vlajky.
// Spuštění: npm run build:mista
import { readFileSync, writeFileSync } from 'node:fs';
import { withCountryPlaces } from './lib/country-places.mjs';

export const updateCountryPlaces = () => {
    const countriesUrl = new URL('../data/countries.json', import.meta.url);
    const data = JSON.parse(readFileSync(countriesUrl, 'utf8'));
    const { items } = JSON.parse(readFileSync(new URL('../data/vlajky.json', import.meta.url), 'utf8'));
    const countries = withCountryPlaces(data.countries, items);
    writeFileSync(countriesUrl, JSON.stringify({ ...data, countries }));
    const total = Object.values(countries).reduce((sum, country) => sum + (country.places || []).length, 0);
    console.log(`countries.json: ${total} míst v ${Object.values(countries).filter(country => country.places).length} státech`);
};

if (import.meta.url === `file://${process.argv[1]}`) updateCountryPlaces();

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Kde = require('../hadej-kde.js');
const { dayPrint } = require('./hadej-kde-otisk.js');

const data = Kde.prepare(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'hadej-kde.json'), 'utf8')));

test('hry do 25. 12. 2026 i jejich archiv se přehrají se stejným výsledkem', () => {
  const prints = JSON.parse(fs.readFileSync(path.join(__dirname, 'hadej-kde-otisky.json'), 'utf8')).dny;
  const days = Object.keys(prints);
  assert.ok(days.length >= 40 && days.includes('2026-12-25'), 'v otiscích jsou dny před změnou pravidel');
  const items = data.items;
  for (const day of days) {
    assert.deepEqual([false, true].map(archive => dayPrint(Kde, data, items, day, archive)), prints[day], day);
  }
});

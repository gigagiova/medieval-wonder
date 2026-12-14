// node --import tsx tools/check-readings.ts
import assert from 'node:assert/strict';
import { LORE } from '../src/benevento/lore';
import { collection } from '../src/home/collection';

const readings = Object.values(LORE);
assert(readings.length >= 60);
assert.match(LORE.pontisTitulus.latin, /VALENTINIANVS/);
assert.match(LORE.frattoTitulus.latin, /PONTEM/);
assert.equal(LORE.synagoga.language, 'he');
const english = /\b(?:the|and|with|from|where|this|that|their|which|here|upon|of|for|through|under|into|they|who|you|your|was|have)\b/i;
for (const {id, title, italian, latin} of readings) {
  assert(title.trim() && italian.trim() && latin.trim(), id);
  assert.doesNotMatch([title, italian, latin].join(' '), english, id);
}
const household = Object.values(collection).flat();
for (const [id, , title, , memory] of household) {
  assert.doesNotMatch(title + ' ' + memory, english, id);
}
console.log(readings.length, 'town readings and', household.length, 'household objects checked.');

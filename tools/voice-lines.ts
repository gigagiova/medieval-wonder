// Collect lines once per language, including conditional conversations.
import { LINES } from '../src/npc/lines';
import { PEOPLE_LINES } from '../src/npc/lines-people';
import { tales } from '../src/npc/tales';
import { stories } from '../src/npc/stories';
import { selectLanguage } from '../src/story/copy';
import { tale } from '../src/story/tale';
import { recollection, rememberEnding } from '../src/story/aftermath';
import type { Question } from '../src/npc/tales/types';
import type { Line } from '../src/npc/lines';

const town: [string, string, string][] = [];
function collect(key: string, lines: (Line | Question)[]) {
  for (const line of lines) {
    town.push([key, line.la, line.en]);
    if ('next' in line && line.next) collect(key, line.next);
  }
}
for (const pool of [LINES, PEOPLE_LINES, tales]) {
  for (const [key, lines] of Object.entries(pool)) collect(key, lines);
}
for (const [key, entry] of Object.entries(stories)) collect(key, entry.lines);

Object.assign(globalThis, { document: { documentElement: {} } });
const actors: Record<string, string> = {};
const spoken = new Map<string, [string, string, string, string]>();
function visit(seen: Set<string>) {
  selectLanguage('en');
  const en = tale(seen);
  selectLanguage('it');
  const it = tale(seen);
  for (const [key, stop] of Object.entries(en)) {
    stop.lines.forEach(({ who, text }, i) => {
      if (!who) return;
      const translated = it[key].lines[i];
      if (translated.who && translated.who !== who) actors[translated.who] = who;
      spoken.set(text, [key, who, text, translated.text]);
    });
  }
  for (const answer of ['iron', 'truth', 'peace']) {
    rememberEnding(answer, seen);
    for (const name of ['Natan', 'Gisulf', 'Soror Rodelinda', 'Ansprand']) {
      const read = () => recollection(name, { title: 'tinctor de Venusia' });
      selectLanguage('en');
      const original = read();
      selectLanguage('it');
      const translated = read();
      if (original && translated) spoken.set(original, ['after', name, original, translated]);
    }
  }
}

// A direct chapter entry can lack the decisions of an ordinary playthrough.
// Vary the oath and the bridge independently, including the sealed order.
const decisions = [
  ['kin', 'wages', ''],
  ['copy', 'erase'],
  ['witness', 'spare'],
  ['courier', 'motive'],
  ['save', 'catch'],
  ['warrant', 'quiet'],
  ['stand', ''],
  ['bishop', ''],
  ['crown', ''],
];
function variants(index: number, seen: string[]) {
  if (index === decisions.length) return visit(new Set(seen));
  for (const key of decisions[index]) variants(index + 1, key ? [...seen, key] : seen);
}
variants(0, []);
visit(new Set());
console.log(JSON.stringify({ actors, town, story: Array.from(spoken.values()) }));

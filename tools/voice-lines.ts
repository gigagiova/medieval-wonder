// Collect lines once per language, including conditional conversations.
import { LINES } from '../src/npc/lines';
import { PEOPLE_LINES } from '../src/npc/lines-people';
import { tales } from '../src/npc/tales';
import { stories } from '../src/npc/stories';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { voiceKey } from '../src/story/voice-key';
import { neighbours } from '../src/story/walks';
import { encounters, returnLine } from '../src/story/encounters';
import latin from './voice-latin.json';
import returns from './greeting-latin.json';
import townIt from '../src/story/town-it.json';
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
const actors = new Map<string,string>();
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
      if (translated.who && translated.who !== who) actors.set(who,translated.who);
      spoken.set(who+'\0'+text, [key, who, text, translated.text]);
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

// The long fingerprint invalidates the offline recording if *either* caption,
// the actor or the Latin changes. Only two short keys ship to the browser.
const digest = (data: Buffer | string) => createHash('sha256').update(data).digest('hex').slice(0, 16);
const lines = new Map<string, { role: string; la: string; en: string; it: string; keys: number[] }>();
function register(role: string, la: string, en: string, it: string, source = '', italianRole = role) {
  if (!role || !la || !en || !it) throw Error('Missing translation or speaker for ' + en);
  const keys = [voiceKey(role, en, source), voiceKey(italianRole, it, source)];
  const row = { role, la, en, it, keys };
  lines.set(digest(JSON.stringify(row)), row);
}
for (const [, role, en, it] of spoken.values())
  register(role, latin[en as keyof typeof latin], en, it, '', actors.get(role));
for (const [role, la, en] of town)
  register(role, la, en, townIt[en as keyof typeof townIt], la);
for (const q of encounters) {
  for (const [scene, episode] of Object.entries(q.scenes)) {
    for (const { actor, latin: la, words: [it, en] } of episode.lines) {
      if (actor === undefined) continue;
      register(episode.cast[actor].name[0], la!, en, it, la);
    }
    if (episode.replies?.length || episode.revisit) continue;
    episode.cast.forEach((person, i) => {
      selectLanguage('en');
      const en = returnLine(q.id, scene, i);
      selectLanguage('it');
      register(person.name[0], returns[en as keyof typeof returns], en, returnLine(q.id, scene, i));
    });
  }
  for (const { index, words: [it, en] } of neighbours[q.id] ?? [])
    register(q.scenes.start.cast[index].name[0], returns[en as keyof typeof returns], en, it);
}

function index(write: boolean) {
  const bank = 'src/story/voice-index.json';
  const recordings = JSON.parse(readFileSync('tools/voice-recordings.json', 'utf8'));
  const clips: Record<string, string> = {};
  const files = new Set<string>();
  for (const [id, line] of lines) {
    const clip = recordings[id];
    if (!clip) throw Error('Unrecorded caption for ' + line.role + ' / ' + line.en);
    for (const key of line.keys) {
      if (key in clips && clips[key] !== clip) throw Error('Ambiguous voice key for ' + line.en);
      clips[key] = clip;
    }
    const path = 'public/speech/' + clip + '.mp3';
    if (!existsSync(path) || digest(readFileSync(path)) !== clip) throw Error('Missing or changed ' + path);
    files.add(clip + '.mp3');
  }
  if (Object.keys(recordings).length !== lines.size) throw Error('Retire unused recordings');
  for (const file of readdirSync('public/speech'))
    if (file.endsWith('.mp3') && !files.has(file)) throw Error('Unreferenced speech file ' + file);
  const json = JSON.stringify({ clips }, null, 2) + '\n';
  if (write) writeFileSync(bank, json);
  else if (readFileSync(bank, 'utf8') !== json) throw Error('Stale voice index');
  console.log(lines.size, 'spoken lines,', Object.keys(clips).length, 'caption bindings,', files.size, 'files');
}
if (process.argv.includes('--check') || process.argv.includes('--index')) index(process.argv.includes('--index'));
else console.log(JSON.stringify(Object.fromEntries(lines)));

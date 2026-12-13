import assert from 'node:assert/strict';
import { PEOPLE_LINES, type GroupId } from '../src/npc/lines-people';
import { examineOffering, knowsOxShelter, castSpeaker, questions, tales, threads, conversationNotes } from '../src/npc/tales';
import type { Question } from '../src/npc/tales/types';
import { getTeleports, setLayoutForTools } from '../src/world';
import { layoutTown } from '../src/benevento/layout';

setLayoutForTools(layoutTown());
const places = new Set(getTeleports().map(p => p.name));
const speakers = new Map<Question, object>();
const parent = new Map<Question, Question>();
function check(person: object, choices: Question[], from?: Question) {
  for (const q of choices) {
    assert(q.la.trim() && q.en.trim() && q.ask.trim());
    speakers.set(q, person);
    if (from) parent.set(q, from);
    if (q.next) check(person, q.next, q);
  }
}
for (const group of Object.keys(PEOPLE_LINES)) assert(group in tales, group);
for (const [id, options] of Object.entries(tales)) {
  const person = {};
  if (id.includes('.')) castSpeaker(person, 'aldius', id);
  else castSpeaker(person, id as GroupId);
  assert(questions(person).length >= 2, id);
  assert(!questions(person).some(q => q.needs));
  check(person, options);
}
const all = [...speakers.keys()];
function choose(q: Question) {
  const speaker = speakers.get(q)!;
  const prev = parent.get(q);
  assert(questions(speaker, prev).includes(q), q.ask);
  questions(speaker, q);
}
assert.equal(conversationNotes().length, 0);
for (const {title, stages} of threads) {
  const note = () => conversationNotes().find(n => n.title === title);
  for (const [key, place] of stages) {
    assert(places.has(place), place);
    if (key==='ox-hut') {
      assert(!knowsOxShelter());
      choose(all.find(t => t.gives === key)!);
      assert(knowsOxShelter());
      assert.equal(note()?.place, place);
      const back = all.find(t => t.needs === 'ox-seen')!;
      assert(!questions(speakers.get(back)!).includes(back));
      continue;
    }
    if (key==='ox-seen') {
      examineOffering();
      assert.equal(note()?.place,place);
      choose(all.find(t => t.needs === key)!);
      continue;
    }
    const q = all.find(t => t.gives === key)!;
    assert(q, key);
    if (parent.has(q)) choose(parent.get(q)!);
    choose(q);
    assert.equal(note()?.place, place);
    const question = all.find(t => t.needs === key)!;
    assert(question, key);
    choose(question);
  }
  assert.equal(note()?.place, '');
  console.log(title, 'complete');
}
console.log(Object.keys(PEOPLE_LINES).length, 'roles,', all.length, 'replies');

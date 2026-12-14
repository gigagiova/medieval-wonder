// Run with npx tsx tools/check-story.ts. Exercise the graph with actual
// branching state in both languages, with the shrine outside the quest graph.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { voiceKey } from '../src/story/voice-key';
import bank from '../src/story/voice-index.json';
import { getTeleports, setLayoutForTools } from '../src/world';
import { layoutTown } from '../src/benevento/layout';
import { meeting } from '../src/story/marks';
import { recollection, rememberEnding } from '../src/story/aftermath';
import { stories } from '../src/npc/stories';
import { blocking } from '../src/story/blocking';
import { selectLanguage } from '../src/story/copy';
import { starts, startFrom, tale } from '../src/story/tale';

const clips: Record<string, string> = bank.clips;
const voiced = new Set<string>();
setLayoutForTools(layoutTown());
const locations = new Map(getTeleports().map((p) => [p.name, p]));
Object.assign(globalThis, { document: { documentElement: {} } });
for (const language of ['en', 'it'] as const) {
  selectLanguage(language);
  const parse = (x: string) => startFrom(new URLSearchParams({ chapter: x }));
  starts.forEach((key, i) => {
    assert.equal(parse(key), key);
    assert.equal(parse(String(i + 1)), key);
  });
  for (const key of ['0', '9', '1.3', 'constructor', '__proto__', '']) assert.equal(parse(key), undefined);
  for (const [key, value] of Object.entries({
    dianare: 'grove',
    siege: 'siege',
    bridge: 'crossing',
    roll: 'roll',
    baths: 'baths',
    theatre: 'theatre',
    truce: 'truce',
    crown: 'crown',
  }))
    assert.equal(parse(key), value);
  // A witness may be present independently of whether Maurus signed a copy.
  for (const branch of ['save', 'catch', 'stand']) {
    const sworn = tale(new Set([branch, 'witness'])).judgment.lines[0];
    const spared = tale(new Set([branch, 'spare'])).judgment.lines[0];
    assert.match(sworn.text, /Ansprand/);
    assert.doesNotMatch(spared.text, /Ansprand/);
  }
  const outcomes = new Set<string>();
  const questions = new Set<string>();
  const courier = tale(new Set(['courier']));
  const motive = tale(new Set(['motive']));
  assert.notDeepEqual(courier.isis.lines, motive.isis.lines);
  assert.notDeepEqual(courier.gallery.lines, motive.gallery.lines);
  // Direct entries after the Forum have no signer, so nobody can remember one.
  const skip = tale(new Set());
  for (const key of ['letter', 'refuge', 'judgment', 'truth', 'iron', 'peace']) {
    assert(!skip[key].lines.some((l) => l.cue === 'sabbatius' || l.cue === 'natan' || l.cue === 'paulus'));
    const a = tale(new Set(['kin']))[key].lines;
    const b = tale(new Set(['wages']))[key].lines;
    assert.notDeepEqual(a, b, key);
    assert.equal(a.length, skip[key].lines.length + 1);
    assert.equal(b.length, a.length);
  }
  const reached = new Set<string>(),
    places = new Set<string>(),
    totals: number[] = [];
  {
    function walk(key: string, seen: Set<string>, n: number) {
      assert(!seen.has(key), 'cycle at ' + key);
      reached.add(key);
      const path = new Set(seen).add(key);
      const stop = tale(path)[key];
      assert(stop?.lines.length, key);
      const site = locations.get(stop.place);
      assert(site, stop.place);
      const { x, y, z, yaw } = meeting(site, key);
      assert([x, y, z, yaw].every(Number.isFinite), key);
      assert(Math.hypot(site.x - x, site.z - z) < 60, stop.place);
      places.add(stop.place);
      if (key === 'refuge') assert(stop.lines.some((l) => l.cue === 'sabbatius'));
      if (key === 'judgment')
        assert(stop.lines.some((l) => l.cue === (path.has('kin') ? 'natan' : 'paulus')));
      for (const [i, l] of stop.lines.entries()) {
        assert(l.text.length > 0);
        if (l.who && !voiced.has(l.text)) {
          const file = clips[voiceKey(l.who,l.text)];
          assert(file && existsSync('public/speech/' + file + '.mp3'), key + ' / ' + l.text);
          voiced.add(l.text);
        }
        const cast = blocking(key, i, l, path);
        assert(cast.roles.length <= 3);
        assert(cast.roles[cast.focus], key + ' ' + i);
        if (l.cue === 'sabbatius' || l.cue === 'natan' || l.cue === 'paulus')
          assert.equal(cast.roles[cast.focus], l.cue);
        if (l.choices) assert.equal(i, stop.lines.length - 1);
        n += l.text.split(/\s+/).length;
      }
      const choices = stop.lines.at(-1)!.choices;
      if (key === 'theatre') {
        assert.equal(
          choices?.some((c) => c.to === 'stand'),
          path.has('crown') || (path.has('copy') && path.has('warrant')),
        );
      }
      if (key === 'letter')
        assert.equal(
          choices?.some((c) => c.to === 'crown'),
          !path.has('gold'),
        );
      if (key === 'refuge') {
        assert.equal(blocking(key, 0, stop.lines[0], path).roles.includes('son'), !path.has('catch'));
      }
      if (!choices) {
        assert(['iron', 'peace', 'truth'].includes(key), key);
        assert(starts.every((id) => path.has(id)));
        if (key === 'truth')
          assert(path.has('crown') || path.has('copy') || path.has('witness') || path.has('catch'));
        assert.notEqual(path.has('kin'), path.has('wages'));
        const routes = ['courier', 'motive', 'stand'].filter((s) => path.has(s));
        assert.equal(routes.length, 1);
        assert.equal(path.has('stand'), path.has('truce'));
        assert.notEqual(path.has('stand'), path.has('crossing'));
        if (path.has('stand')) {
          assert(path.has('crown') || (path.has('copy') && path.has('warrant')));
          assert(!path.has('catch') && !path.has('save'));
        }
        if (path.has('crown')) assert([...path].indexOf('bishop') < [...path].indexOf('gold'));
        questions.add(routes[0] + '-' + key);
        assert(!stop.lines.at(-1)!.who, 'verdict title must be visible');
        const result = key + (path.has('kin') ? '-kin' : '-wages');
        if (!outcomes.has(result)) {
          outcomes.add(result);
          rememberEnding(key, path);
          const dyer = { ...stories['forumTalk.0'] };
          assert(!recollection(dyer.name, { title: 'Iudaeus' }));
          assert(recollection(dyer.name, dyer));
          assert(!recollection(dyer.name, dyer));
        }
        totals.push(n);
      } else
        for (const c of choices) {
          assert(c.label.length > 0);
          walk(c.to, path, n + c.label.split(/\s+/).length);
        }
    }
    walk('summons', new Set(), 0);
    assert(totals.every(Number.isFinite));
  }
  assert.equal(outcomes.size, 6);
  assert.equal(questions.size, 9);
  assert(!reached.has('grove') && !places.has('Tugurium'));
  for (const key of Object.keys(tale(new Set()))) assert(reached.has(key), key);
  console.log(
    language,
    totals.length,
    'paths,',
    places.size,
    'locations,',
    Math.min(...totals),
    '-',
    Math.max(...totals),
    'words including selected answers',
  );
}

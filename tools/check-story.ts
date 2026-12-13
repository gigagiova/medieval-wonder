// Run with npx tsx tools/check-story.ts. Exercise the graph with actual
// branching state in both languages, including the two possible omens.
import assert from 'node:assert/strict';
import { getTeleports, setLayoutForTools } from '../src/world';
import { layoutTown } from '../src/benevento/layout';
import { meeting } from '../src/story/marks';
import { blocking } from '../src/story/blocking';
import { selectLanguage } from '../src/story/copy';
import { starts, startFrom, tale } from '../src/story/tale';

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
  for (const [key, value] of Object.entries({ dianare: 'water', siege: 'siege', bridge: 'crossing' }))
    assert.equal(parse(key), value);
  const omens = new Set<string>();
  const reached = new Set<string>(),
    places = new Set<string>(),
    totals: number[] = [];
  for (const chance of [0.1, 0.9]) {
    function walk(key: string, seen: Set<string>, n: number) {
      assert(!seen.has(key), 'cycle at ' + key);
      reached.add(key);
      const path = new Set(seen).add(key);
      const stop = tale(path, chance)[key];
      assert(stop?.lines.length, key);
      const site = locations.get(stop.place);
      assert(site, stop.place);
      const { x, y, z, yaw } = meeting(site, key);
      assert([x, y, z, yaw].every(Number.isFinite), key);
      assert(Math.hypot(site.x - x, site.z - z) < 60, stop.place);
      if (key === 'water') omens.add(stop.place);
      places.add(stop.place);
      for (const [i, l] of stop.lines.entries()) {
        assert(l.text.length > 0);
        const cast = blocking(key, i, l, path);
        assert(cast.roles.length <= 3);
        assert(cast.roles[cast.focus], key + ' ' + i);
        if (l.choices) assert.equal(i, stop.lines.length - 1);
        n += l.text.split(/\s+/).length;
      }
      const choices = stop.lines.at(-1)!.choices;
      if (!choices) {
        assert(['iron', 'peace', 'truth'].includes(key), key);
        assert(starts.every((id) => path.has(id)));
        if (key === 'truth') assert(path.has('copy') || path.has('witness') || path.has('catch'));
        if (!path.has('water')) omens.add('missed');
        totals.push(n);
      } else
        for (const c of choices) {
          assert(c.label.length > 0);
          walk(c.to, path, n + c.label.split(/\s+/).length);
        }
    }
    walk('summons', new Set(), 0);
  }
  assert.deepEqual(omens, new Set(['Nux Sacra', 'Pons Leprosus', 'missed']));
  for (const key of Object.keys(tale(new Set(), 0))) assert(reached.has(key), key);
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

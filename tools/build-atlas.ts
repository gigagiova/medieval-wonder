import { theatreFootprints } from '../src/benevento/theatre-homes';
import { apse, court, funeraryPath, forumAxis } from '../src/benevento/forum-plan';
import { cellaruloBeds } from '../src/benevento/cellarulo-streets';
import {fringeInk} from '../src/benevento/fringe-plan';
import { cellarulo, atCellarulo, ruins, ruinInk, pottersWay, shelterInk } from '../src/benevento/cellarulo-plan';
import { romanAxes } from './benevento/roman-axes';
// Run the same deterministic layout as the game without creating a WebGL context.
// Only two-dimensional geometry and survey samples go to the inspection page.
import assert from 'node:assert/strict';
import { initLayout, getMapData } from '../src/world';
import { appiaTrace } from '../src/benevento/appia';
import { outerEdge } from './benevento/western-extent';
import { OX_LOCAL, OX_SITE, SITES } from '../src/benevento/sites';
import { inset, courtPlan, courtLines } from '../src/benevento/triggio';
import { westFrontages } from '../src/benevento/west-plan';
import { FARMS } from '../src/benevento/farmsteads';
import { byCourt } from '../src/benevento/trescene';
import { PACCA_SITE } from '../src/benevento/pacca-burials';
import { bankPath, PONS_LANDMARK } from '../src/benevento/pontefratto';
import { terrain } from '../src/benevento/geo.json';

import corso from './benevento/corso.json';
import remains from './benevento/curtain-survey.json';
import type { Feature, Plan, Point } from '../src/atlas/plan';

const { lay } = initLayout();
const d = getMapData();
const features: Feature[] = [];
const add = (f: Feature) => {
  features.push(f);
};
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-$/, '');
const site = (id: string, title: string, x: number, z: number, visit?: string, kind?: string) =>
  add({ id, title, type: 'site', pts: [[x, z]], visit, kind });
const local =
  ({ x, z, ry }: { x: number; z: number; ry: number }) =>
  (u: number, v: number): Point => [x + Math.cos(ry) * u + Math.sin(ry) * v, z - Math.sin(ry) * u + Math.cos(ry) * v];
function box(p: ReturnType<typeof local>, x: number, y: number, w: number, h: number) {
  return [p(x, y), p(x + w, y), p(x + w, y + h), p(x, y + h)];
}
for (const [i, r] of d.rivers.entries())
  add({ id: 'river-' + i, type: 'river', title: r.name, pts: r.pts, width: r.w });
for (const [i, p] of d.plots.entries()) {
  if (p.kind !== 'verge' && !lay.plots[i].frontage)
    add({ type: 'plot', id: 'yard-' + i, title: p.kind, kind: p.kind, pts: p.pts });
  for (const [k, h] of p.huts.entries())
    add({
      type: 'house',
      id: 'hut-' + i + '-' + k,
      title: 'Yard shelter',
      kind: h.kind,
      pts: box(local(h), -h.w / 2, -h.d / 2, h.w, h.d),
      height: h.h,
    });
}
for (const [i, r] of d.roads.entries()) add({ id: slug(r.name), title: r.name, type: 'road', pts: r.pts, width: r.w });
for (const [i, s] of lay.streets.entries()) {
  if (s.kind === 'road') continue;
  const pts: Point[] = s.pts.map((p) => [p.x, p.y]);
  if (pts.every((p) => Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) < 0.05)) continue;
  const reference = corso.find((r) => r.osm === s.reference);
  add({
    type: s.main ? 'road' : 'lane',
    id: s.main ? 'platea' : reference ? 'branch-' + reference.osm : 'lane-' + i,
    title: s.pts[0].x===funeraryPath[0][0] && s.pts[0].y===funeraryPath[0][1] ? 'Path to the burial court' :
      s.pts[0].x===forumAxis[0][0] && s.pts[0].y===forumAxis[0][1] ? 'Roman Forum approach' : s.main
      ? 'Platea Publica Maior'
      : reference
        ? 'Lane near ' + reference.name
        : s.plan
          ? 'Inner lane'
          : 'Gate approach',
    pts,
    width: s.w,
    kind: reference ? 'branch' : undefined,
  });
}
for (const [i, pts] of westFrontages.entries()) {
  if(pts===pottersWay){
    add({type:'track',id:'pottersWay',kind:'gate-route',title:'Track to Cellarulo',pts:[...pts,...bankPath.slice(1)]});
    continue;
  }
  // The old beds guide the parcels on the ground. Omit them from the
  // atlas so blank spaces between ruins have no invisible road targets.
  if (cellaruloBeds.includes(pts)) continue;
  const active = d.westPaths.includes(pts);
  add({ type: active ? 'track' : 'gap', id: 'west-' + i, title: active ? 'Western lane' : 'Abandoned frontage', pts });
}
add({type:'plot',id:'pacca-court',title:'Burial court of San Pietro',pts:court,visit:'Ad Sepulcra Sancti Petri'});
for (const [i, pts] of d.houses.entries()) {
  if (pts===apse) {
    add({type:'house',id:'petrus-apse',title:'Apse of San Pietro',pts,visit:'Sanctus Petrus ad Forum'});
    continue;
  }
  const home = theatreFootprints.indexOf(pts);
  if (home >= 0) {
    add({ type: 'house', id: 'theatre-home-' + home, pts,
      title: home === 0 ? 'Lucia’s house' : 'Theatre household', visit: 'Theatrum' });
    continue;
  }
  const l = lay.lots[i],
    place = l?.explore && d.explorables.find((e) => e.id === l.explore!.id);
  const farm = FARMS.find((f) => Math.hypot(pts[0][0] - f.x, pts[0][1] - f.z) < 6);
  const range = i - lay.lots.length;
  const visit = place?.name ?? farm?.name;
  const title =
    visit ??
    (l
      ? 'Town house'
      : range === 0
        ? 'Orchard keep'
        : i >= d.houses.length - theatreFootprints.length - 5
          ? 'San Modesto range'
          : 'Monastery range');
  add({
    type: d.ruined[i] ? 'room' : 'house',
    id: 'house-' + (l?.id ?? 'range-' + range),
    title: d.ruined[i] ? 'Abandoned house' : title,
    pts,
    visit,
    kind: d.ruined[i]
      ? 'roofless'
      : (place?.id ??
        (l && l.id >= 20000 ? 'reoccupied' : farm ? 'farm' : byCourt(...pts[0]) ? 'trescene' : undefined)),
    height: l?.h,
    parcel: l?.parcel,
  });
}
for (const p of d.passages)
  add({
    id: 'crossing-' + p.seed,
    title: 'Room over the lane',
    type: 'house',
    kind: 'bridge',
    pts: box(local({ ...p, ry: -Math.atan2(p.ez, p.ex) }), -p.span / 2, -p.depth / 2, p.span, p.depth),
  });
for (const [i, p] of [...d.plots, d.gateRooms].entries())
  for (const [k, h] of p.shells.entries()) {
    add({
      type: 'room',
      id: 'shell-' + i + '-' + k,
      interior: !!lay.plots[i]?.frontage,
      title: h.use
        ? { household: 'Household table', stores: 'Storeroom', wool: 'Weaving room', tack: 'Harness workshop' }[h.use]
        : 'Roman house remains',
      kind: h.use ?? (h.roof ? 'part roof' : 'roofless'),
      pts: box(local(h), -h.w / 2, -h.d / 2, h.w, h.d),
      height: h.h,
    });
  }
for (const r of d.westSites) {
  const at = local(r);
  if (!r.lots) {
    add({
      type: 'room',
      id: 'ruin-' + r.seed,
      title: r.fringe ? (r.kind==='villa' ? 'Villa rustica · working court' : r.kind==='house' ? 'Roofless courtyard house' : r.kind==='range' ? 'Workshop foundations' : 'Robbed room foundations') : 'Western ruin',
      detail: r.fringe ? fringeInk(r).map(run=>run.map(([u,v])=>at(u,v))) : undefined,
      kind: r.kind,
      pts: box(at, -r.w / 2, -r.d / 2, r.w, r.d),
    });
    continue;
  }
  const courts = courtPlan(r.w, r.d, r.lots, r.seed, !!r.inhabited, r.repairs);
  for (const [k, p] of courts.entries()) {
    const back = inset - r.d / 2;
    const detail = courtLines(courts, k).map(([a, b]) => [at(...a), at(...b)]);
    if (p.home) detail.push(box(at, p.x, back, p.rib - p.x, p.roomDepth));
    add({
      type: 'court',
      interior: r.repairs !== undefined,
      tree: p.tree ? at(...p.tree) : undefined,
      id: 'court-' + r.seed + '-' + k,
      title: p.home
        ? 'Repaired courtyard'
        : p.robbed
          ? 'Salvaged foundations'
          : p.breached
            ? 'Open courtyard'
            : 'Abandoned courtyard',
      kind: p.home ? 'home' : p.robbed ? 'robbed' : p.breached ? 'breached' : 'standing',
      pts: box(at, p.x, back, p.width, p.depth),
      detail,
    });
  }
}
for (const [i, w] of lay.wells.entries()) add({ type: 'well', id: 'well-' + i, title: 'Well', pts: [[w.x, w.z]] });
add({ type: 'wall', id: 'circuit', title: 'The walled town', pts: [...d.wall, d.wall[0]] });
for (const [id, pts] of Object.entries(remains))
  add({ type: 'survey', id: 'osm-' + id, title: 'Mapped wall fragment', pts: pts as Point[] });
add({ type: 'later', id: 'extension', title: 'Civitas Nova · 774', pts: outerEdge });
for (const [i, t] of d.towers.entries())
  add({
    type: 'tower',
    id: 'tower-' + i,
    title: t.name ?? 'Wall tower',
    pts: [[t.x, t.z]],
    visit: d.teleports.find((p) => p.name === t.name)?.name,
  });
for (const r of corso)
  add({ type: 'modern', id: 'way-' + r.osm, title: r.name, pts: r.pts as Point[], kind: r.axis ? 'axis' : 'side' });
add({ type: 'roman', id: 'appia', title: 'Via Appia · Decumanus maximus', pts: appiaTrace });
for (const g of d.gates) add({ type: 'gate', id: g.id, title: g.name, pts: [g.at], visit: g.name });
for (const s of [...Object.values(SITES), PACCA_SITE]) {
  if (d.gates.some((g) => g.name === s.name)) continue;
  const visit = d.teleports.find((t) => s.name === t.name || s.name.startsWith(t.name + ' '));
  site(s.id, s.name, s.x, s.z, visit?.name);
}
for (const [id, name] of [['arenaBurials','Sepulcra Amphitheatri'],['bishopBurials','Memoria Barbati']]) {
  const t = d.teleports.find(p => p.name === name)!;
  site(id, name, t.x, t.z, name);
}
// Keep the house and the relic selectable, even before the in-game discovery.
const votumAt = (x:number,z:number): Point => [SITES.nux.x+x,SITES.nux.z+z];
add({id:'votum', type:'house', title:'Sancta Maria de Voto', visit:'Nux Sacra',
  pts:[votumAt(-.3,-11.86),votumAt(7.7,-11.86),votumAt(7.7,-10.9),
    ...Array.from({length:13},(_,j)=>votumAt(7.4+1.94*Math.sin(j*Math.PI/12),-9-1.94*Math.cos(j*Math.PI/12))),
    votumAt(7.7,-7.1),votumAt(7.7,-6.14),votumAt(-.3,-6.14)]});
add({id:OX_SITE.id, type:'house',title:OX_SITE.name,visit:OX_SITE.name,
  pts:[[-2.95,-2.3],[2.95,-2.3],[2.95,2.3],[-2.95,2.3]].map(([x,z]):Point=>[OX_SITE.x+x,OX_SITE.z+z])});
site('redOx','Bue Apis',OX_SITE.x+OX_LOCAL.x,OX_SITE.z+OX_LOCAL.z,OX_SITE.name,'relic');
site('cellarulo',cellarulo.name,cellarulo.x,cellarulo.z,cellarulo.name);
for(const p of ruins){
  const [a,b,c,d]=p.bounds;
  add({type:'court',id:p.id,title:p.title,kind:'cellRoom',pts:box(atCellarulo,a,b,c-a,d-b),detail:ruinInk(p),visit:cellarulo.name});
}
add({id:'cellShelter',type:'house',title:'A shelter in the ruins',pts:shelterInk});
site('fratto', PONS_LANDMARK.name, PONS_LANDMARK.x, PONS_LANDMARK.z, 'Pons Maior (Ponte Fratto)');
for (const t of d.teleports)
  if (!features.some((f) => f.visit === t.name)) site(slug(t.name), t.name, t.x, t.z, t.name, 'arrival');
const ids = new Set();
for (const f of features) {
  assert(!ids.has(f.id), f.id);
  ids.add(f.id);
  assert(f.pts.length && f.pts.flat().every(Number.isFinite), f.id);
  if (f.visit)
    assert(
      d.teleports.some((t) => t.name === f.visit),
      f.visit,
    );
}
const result: Plan = { features, terrain, axes: romanAxes(features), bounds: d.bounds };
process.stdout.write(JSON.stringify(result, (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)));

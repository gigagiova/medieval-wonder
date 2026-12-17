// Verify both doorway and balcony roofs in their own street frame.
import './holes/dom-shim';
import assert from 'node:assert/strict';
import { Vector2 } from 'three';
import { Builder, DETAIL } from '../src/builder';
import { Acc, reseedKit } from '../src/arch/kit';
import { facade } from '../src/arch/facade';

for (const mid of [false, true]) {
  DETAIL.mid = mid;
  let doors = 0, balconies = 0;
  for (let seed=1; seed<=160; seed++) {
    const angle = seed * 2.4, out = new Vector2(Math.sin(angle), Math.cos(angle));
    const b = new Builder(), acc = new Acc();
    b.mode = 'render';
    b.absY = 0;
    reseedKit(seed*7919);
    const h = seed%2 ? 6.6 : 5.3;
    const jetty = facade(b,acc,{
      a:new Vector2(), b:new Vector2(out.y,-out.x).multiplyScalar(6), out,
      base:-.3, h1:3.1, h, lower:'brick', upper:'plaster', street:3.8, lamp:true, seed,
    });
    acc.flush(b,false,true);
    for (const g of b.parts.get('roof') ?? []) {
      const p = g.attributes.position;
      let inside = -Infinity, edge = -Infinity, width = 0;
      for (let i=0; i<p.count; i++) {
        const z = p.getX(i)*out.x+p.getZ(i)*out.y;
        assert(z>=-.04 && p.getY(i)<h, 'tile inside wall or above eaves at seed '+seed);
        width = Math.max(width,z);
        if (z<.12) inside = Math.max(inside,p.getY(i));
      }
      for (let i=0; i<p.count; i++) {
        if (p.getX(i)*out.x+p.getZ(i)*out.y>width-.13) edge = Math.max(edge,p.getY(i));
      }
      assert(Number.isFinite(edge) && inside>edge+.2, 'canopy pitch at seed '+seed);
      if (inside>4) balconies++;
      else {
        assert(!jetty || inside<3, 'door roof under jetty at seed '+seed);
        assert(!b.parts.has('cloth'), 'double canopy at seed '+seed);
        const light = b.flames.find(f=>f.kind==='oil');
        assert(light);
        const u = light.pos.x*out.y-light.pos.z*out.x;
        let min = Infinity, max = -Infinity;
        for (let i=0; i<p.count; i++) {
          const x = p.getX(i)*out.y-p.getZ(i)*out.x;
          min = Math.min(min,x);
          max = Math.max(max,x);
        }
        assert(u<min-.15 || u>max+.15, 'chain through tiles at seed '+seed);
        doors++;
      }
    }
  }
  console.log({mid,doors,balconies});
  assert(doors && balconies);
}

// Reproduce the Triggio stair from its frontage and Pacca from its court.
// The aisle runs against the rear wall with room to turn at the head.
import assert from 'node:assert/strict';
import { layoutTown } from '../../src/benevento/layout';
import { inPoly, type P2 } from '../../src/benevento/geo';
import { siteToWorld, SITES } from '../../src/benevento/sites';
import { PACCA_SITE } from '../../src/benevento/pacca-burials';
import { court } from '../../src/benevento/forum-plan';
import { churchFooting } from '../../src/benevento/burial-aisle';

const town = layoutTown();
for(const p of churchFooting())
  assert(inPoly(...siteToWorld(PACCA_SITE,...p),court),'stair bed leaves the burial court');
{
  const id='triggioOratory',site=SITES.triggioBurials;
  const lot = town.lots.find(l=>l.explore?.id===id)!;
  const {a,b,out} = lot.front!;
  const o = a.clone().addScaledVector(b.clone().sub(a).normalize(),4.25).addScaledVector(out,-3);
  const frame = {x:o.x,z:o.y,rot:Math.atan2(-out.y,out.x)};
  console.log(id,lot.id,frame);
  const contour = lot.c.map(c=>[c.x,c.y] as P2);
  for (const [u,v] of churchFooting()) {
    const [x,z] = siteToWorld(frame,u,v);
    const [X,Z] = siteToWorld(site,u,v);
    assert(Math.hypot(X-x,Z-z)<.01,'burial frame out of register');
    assert(inPoly(x,z,contour),'floor opening outside church');
  }
}

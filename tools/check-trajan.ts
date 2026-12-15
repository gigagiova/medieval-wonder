// node --import tsx tools/check-trajan.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { reliefGeometry } from '../src/benevento/trajan-reliefs';
import { Builder } from '../src/builder';
import { setSite, worldTerrain } from '../src/displace';
import { SITES } from '../src/benevento/sites';
import { arcusTraiani } from '../src/benevento/arcus-traiani';

const site = SITES.arcusTraiani;
const builder = new Builder();
builder.mode = 'render';
setSite(site);
arcusTraiani(builder);
setSite(null);
const marble = builder.parts.get('carvedMarble')!.map(g => new T.Mesh(g));
const origin = new T.Vector3(site.x,worldTerrain(site.x,site.z),site.z);
const yaw = new T.Matrix4().makeRotationY(site.rot);
const root = 'public/models/trajan/';
// KTX2 header offsets and the transfer function in its basic data format
// descriptor. Re-encoding the old sRGB albedo would skew every relief normal.
for (const atlas of ['reliefs','order']) {
  const file = readFileSync(root+atlas+'.ktx2.wasm');
  assert.equal(file.readUInt32LE(20),1024);
  assert.equal(file.readUInt32LE(24),atlas==='order' ? 512 : 1024);
  assert.equal(file.readUInt32LE(40),11,'mip levels');
  const descriptor = file.readUInt32LE(48);
  assert.equal(file[descriptor+14],1,'linear transfer function');
}
const fields: Parameters<typeof reliefGeometry>[0][] = JSON.parse(readFileSync(root+'panels.json','utf8'));
const sources = JSON.parse(readFileSync(root+'sources.json','utf8'));
assert.equal(fields.length, 14);
assert.deepEqual(fields.map(f => f.slot), sources.map((s:{slot:string}) => s.slot));
for (const step of [1,2,0] as const) {
  const counts = { city:0, country:0, passage:0 };
  for (const field of fields) {
    const { slot, cols, rows, depth } = field;
    assert.equal(depth.length, (cols+1)*(rows+1));
    const group = slot.split('-')[0] as keyof typeof counts;
    const g = reliefGeometry(field,step);
    counts[group] += g.index!.count/3;
    const { position, normal, slabAxis, uv } = g.attributes;
    const d = group === 'passage'
      ? new T.Vector3(slot.includes('sacrifice') ? 1 : -1,0,0)
      : new T.Vector3(0,0,group === 'city' ? 1 : -1);
    const right = new T.Vector3(slabAxis.getX(0),0,slabAxis.getY(0));
    assert.equal(right.cross(new T.Vector3(0,1,0)).dot(d),1,slot);
    const point = new T.Vector3();
    const base = point.fromBufferAttribute(position,0).dot(d);
    let peak = 0, diff = 0;
    const stride = step ? cols/step+1 : 2;
    for (let i=0; i<position.count; i++) {
      const p = point.fromBufferAttribute(position,i);
      const z = p.dot(d)-base;
      if (group === 'passage') assert(Math.abs(p.x)>2.22,slot);
      if (i%stride===0 || i%stride===stride-1 || i<stride || i>=position.count-stride)
        assert(Math.abs(z)<1e-5,'open rim '+slot);
      if (i%stride) diff += Math.abs(z+base-point.fromBufferAttribute(position,i-1).dot(d));
      // A single outlier in the bake produces a spike at grazing angles.
      if (step===1) {
        for (const j of [i%stride ? i-1 : -1, i-stride]) {
          if (j>=0) assert(Math.abs(z+base-point.fromBufferAttribute(position,j).dot(d))<.088,
            slot+' relief spike between '+j+' and '+i);
        }
      }
      peak = Math.max(peak,z);
      assert(point.fromBufferAttribute(normal,i).dot(d)>0,'backward winding '+slot);
      assert(uv.getX(i)>0 && uv.getX(i)<1 && uv.getY(i)>0 && uv.getY(i)<1,slot);
    }
    // Sight from just in front of the sculpture. All four midpoints of
    // the far rim must tuck under the moulding, with the centre unobscured.
    if (step === 1) {
      const outward = d.clone().transformDirection(yaw);
      const rim = [cols/2, rows*stride+cols/2, rows/2*stride, rows/2*stride+cols];
      for (const i of [...rim, rows/2*stride+cols/2]) {
        const start = point.fromBufferAttribute(position,i).applyMatrix4(yaw).add(origin).addScaledVector(outward,.4);
        const ray = new T.Raycaster(start,outward.clone().negate(),0,.4);
        assert.equal(ray.intersectObjects(marble).length>0, rim.includes(i), slot+' frame registration '+i);
      }
    }
    // Horizontal changes inside the field reject a simple tilted photograph.
    if (step) assert(peak>.14 && diff/position.count>.012,'flat register '+slot);
    else assert.equal(peak,0);
    g.dispose();
  }
  const worst = counts.passage + Math.max(counts.city,counts.country);
  assert(worst <= (step===1 ? 16384 : step===2 ? 4096 : 16));
  console.log({step,counts,worst});
}

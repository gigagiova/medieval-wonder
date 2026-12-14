// Run with node --import tsx tools/check-waterline.ts
import assert from 'node:assert/strict';
import { GROUND_STEP, setSite } from '../src/displace';
import { basinUniforms, registerBasin, riverUniforms, updateWaterlines } from '../src/waterline';

const texture = riverUniforms.uBank.value;
const rect = riverUniforms.uBankRect.value;
const { width, height, data } = texture.image;
assert.equal(data.byteLength, 16384);
function depth(x: number, z: number) {
  const col = Math.round((x-rect.x)/GROUND_STEP - .5);
  const row = Math.round((z-rect.y)/GROUND_STEP - .5);
  return data[row*width+col]-96;
}

for (const [x,z] of [[-344,477], [-674.74,7.52], [-173,-406]]) {
  updateWaterlines(x,z);
  assert.equal(rect.w, 1);
  assert.ok(depth(x,z)<0 && depth(x-6.5,z+7.6)>0, 'bank slopes into water');
  const version = texture.version;
  updateWaterlines(x+1,z);
  assert.equal(texture.version, version, 'reuse nearby window');
  const old = data.slice(), left = rect.x;
  updateWaterlines(x+10,z);
  const shift = Math.round((rect.x-left)/GROUND_STEP);
  assert.ok(shift>0 && shift<width);
  for (let row=0; row<height; row++) {
    const i = row*width;
    assert.deepEqual(data.subarray(i,i+width-shift), old.subarray(i+shift,i+width),
      'identical world samples after moving the window');
  }
}
updateWaterlines(20,20);
assert.equal(rect.w, 0, 'no stale river depth in town');
setSite({x:20, z:20, rot:Math.PI/2});
registerBasin('baths', 3, 7, 30.4, 5, 9);
setSite(null);
updateWaterlines(20,20);
assert.deepEqual(basinUniforms.uBasin.value.toArray(), [27,30.4,17,1]);
updateWaterlines(-344,477);
assert.equal(basinUniforms.uBasin.value.w, 0, 'clear distant basin');
console.log('Waterline depth, window stability and basin placement passed.');

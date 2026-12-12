// Export the tunic and sleeves from the same bind pose as the game.
import { Rig } from '../../src/people/rig.ts';
import { tailor } from '../../src/people/tailor.ts';
const rig = new Rig(false, 1);
const { mesh } = tailor(rig, {
  female: false,
  monk: false,
  long: false,
  mantle: false,
  seed: 0.48,
  tunic: 0xffffff,
  over: 0xffffff,
  belt: 0,
  trim: 0,
  finish: 'plain',
  beltStyle: 'cord',
  kind: 'tabby',
});
const { position, tailor: mark } = mesh.geometry.attributes;
const points = [];
for (let i = 0; i < position.count; i++) {
  const zone = mark.getW(i);
  if (position.getY(i) > 0.91 && (zone === 1 || zone === 2)) {
    points.push([position.getX(i), -position.getZ(i), position.getY(i)]);
  }
}
process.stdout.write(JSON.stringify(points));

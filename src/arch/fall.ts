import * as T from 'three';
import { rng } from '../builder';

// An eccentric bank of fallen material. Sweep a series of uneven transverse
// sections over the ground, flatten at the broken crest and bury the skirts.
// One connected surface, including the low fan at the foot of the fall.
export function slump(radius: number, rise: number) {
  const r = rng(Math.floor(radius*17401+rise*1023));
  const p: number[] = [], index: number[] = [];
  const sections = [-1, -.86, -.62, -.42, -.17, .08, .31, .63, .79, 1];
  const depths = [-1, -.69, -.46, -.21, .05, .28, .59, .87, 1];
  const n=depths.length;
  for(const [i,u] of sections.entries()) {
    const spread = .4+.54*Math.sqrt(1-u*u);
    const off = .17*Math.sin(u*4+1.3);
    const top = (.91+.09*r())*(1-u*u)*(.83-.2*u);
    for(const [j,v] of depths.entries()) {
      const skirt = !i || !j || i===sections.length-1 || j===n-1;
      const profile = Math.min(1, (1-Math.abs(v+.18))*(v<-.18?1.69:1.11));
      p.push(radius*(u+.078*(r()-.5)),skirt ? -.25 : rise*top*(profile+.32*(r()-.48))-.04,
             radius*(v*spread+off+.1*(r()-.5)));
      if(i && j) {
        const a=i*n+j;
        index.push(a-n-1,a-n,a, a,a-1,a-n-1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

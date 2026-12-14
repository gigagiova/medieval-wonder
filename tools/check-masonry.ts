// npx tsx tools/check-masonry.ts
// Compare the actual displaced proxies, including triangle winding, with
// release 202429b, plus the rebuilt Porticus, theatre homes and rigid brazier.
// A change of material can reorder triangles and chunks.
import './holes/dom-shim';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { Builder } from '../src/builder';
import { MAT, makeSurfaceMaterial, textureSet } from '../src/materials';
import { SITES } from '../src/benevento/sites';
import { setSite, fastTerrain } from '../src/displace';
import { theatrum, turrisCatenae } from '../src/benevento/monuments';
import { quadragintaRuins } from '../src/benevento/porticus';

// Exercise the actual shader bindings. A single dressed stone must never
// acquire a second set of joints from a street or masonry texture.
const limestone = makeSurfaceMaterial(MAT.limestone);
const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' } as Parameters<typeof limestone.onBeforeCompile>[0];
limestone.onBeforeCompile(shader, undefined!);
const grain = textureSet('marble');
assert.equal(shader.uniforms.tA.value, grain.a);
assert.equal(shader.uniforms.tN.value, grain.n);
assert.equal(shader.uniforms.tM.value, grain.m);
assert(!('uLateres' in shader.uniforms));
limestone.dispose();

const cases = [
  [SITES.turrisCatenae,turrisCatenae,'47679c9e9d9e8117c81ef00c2de1fd915c09ca2a72ffb9be3f6382e09667384c'],
  [SITES.quadraginta,quadragintaRuins,'0442d4891b0434f3359bf6aa293281411bf3ec0ee8f64dd970481f2fa9fe6917'],
  [SITES.theatrum,theatrum,'45b061c7ef30b58647a5a030a52306821ab3002d4d6add559abd7c9ad7deb464'],
] as const;

for(const [site, build, digest] of cases) {
  const b=new Builder();
  setSite(site);
  build(b);
  setSite(null);
  const faces:string[]=[];
  for(const g of b.colliders) {
    const p=g.attributes.position.array;
    for(let i=0;i<p.length;i+=9)faces.push(p.slice(i,i+9).join(','));
  }
  assert.equal(createHash('sha256').update(faces.sort().join('\n')).digest('hex'),digest,site.id);
  assert(b.parts.has('brick'));
  if (site === SITES.turrisCatenae || site === SITES.theatrum) assert(b.parts.has('limestone'), site.id);
  for(const geos of b.parts.values())for(const g of geos)
    for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite));

  if(site===SITES.quadraginta) {
    const uv=b.parts.get('reticulate')!.flatMap(g=>Array.from(g.attributes.uv.array));
    const u=uv.filter((_,i)=>i%2===0), v=uv.filter((_,i)=>i%2!==0);
    assert(Math.min(...u)<-29 && Math.max(...u)>29 && Math.max(...v)>3 && Math.min(...v)<0);
  }
  if(site===SITES.turrisCatenae) {
    // Single-sided render geometry. Look through the opening in both
    // directions and verify that the jambs, cheeks and lintel are opaque.
    const mat=new MeshBasicMaterial();
    const skin=['curtain','block','limestone','rubble','brick','marble'].flatMap(k=>
      [...b.parts].filter(([m])=>m===k).flatMap(([,gs])=>gs.map(g=>new Mesh(g,mat))));
    const h=fastTerrain(site.x-5,site.z);
    for(const d of [-1,1])for(const z of [-1,-.22,0,.22,1])for(const y of [.51,1.29,2.46]){
      const ray=new Raycaster(new Vector3(site.x-5-2*d,h+y,site.z+z),new Vector3(d,0,0),0,4);
      assert.equal(ray.intersectObjects(skin,false).length>0,Math.abs(z)>.5 || y>2,
        'Catena doorway '+[d,z,y]);
    }
  }
  console.log(site.id, faces.length, 'collision triangles unchanged');
}

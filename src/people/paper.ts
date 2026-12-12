import * as T from 'three';

// Seamless laid paper. R is fibre relief, G is the direction of relief
// under raking light and B is absorbency at a broader scale.
function paperStock() {
  const side = 256,
    size = side * side,
    h = new Float32Array(size);
  let seed = 58973;
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const offset = (x: number, y: number) => (x & 255) + ((y & 255) << 8);
  for (let i = 0; i < size; i++) h[i] = rnd() - 0.5;
  for (let i = 0; i < 11500; i++) {
    const x = rnd() * side,
      y = rnd() * side,
      a = rnd() * Math.PI,
      span = 3 + Math.floor(20 * rnd() ** 3);
    const dx = Math.cos(a),
      dy = Math.sin(a) * 0.74,
      strength = rnd() - 0.49;
    for (let j = 0; j < span; j++) {
      const u = x + j * dx,
        v = y + j * dy + 0.66 * Math.sin(j * 0.26 + a),
        t = u - Math.floor(u),
        s = v - Math.floor(v);
      const w = strength * Math.sin((Math.PI * j) / span);
      for (let k = 0; k < 4; k++)
        h[offset(Math.floor(u) + (k & 1), Math.floor(v) + (k >> 1))] += w * (k & 1 ? t : 1 - t) * (k > 1 ? s : 1 - s);
    }
  }
  const data = new Uint8ClampedArray(4 * size);
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const k = offset(x, y);
      let pulp = 0;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) pulp += h[offset(x + i, y + j)];
      data[4 * k] = 128 + h[k] * 91;
      data[4 * k + 1] = 128 + 65 * (h[offset(x - 1, y - 1)] - h[offset(x + 1, y + 1)]);
      data[4 * k + 2] = 128 + pulp * 14;
      data[4 * k + 3] = 255;
    }
  const tile = new T.DataTexture(new Uint8Array(data.buffer), side, side);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.generateMipmaps = true;
  tile.minFilter = T.LinearMipmapLinearFilter;
  tile.magFilter = T.LinearFilter;
  tile.needsUpdate = true;
  return tile;
}
export const stock = typeof document === 'undefined' ? new T.Texture() : paperStock();

export const paperGLSL = /* glsl */ `
 uniform sampler2D uPaper;
 vec3 onPaper(vec3 paint,vec3 p,float faceLight,float amount){
    vec2 uv=vec2(p.x+.63*p.z,p.y-.35*p.z+.21*p.x);
    vec3 pulp=texture2D(uPaper,uv*3.45).rgb-.5;
    vec3 thread=texture2D(uPaper,uv*9.65).rgb-.5;
    float tooth=.67*thread.r+.55*pulp.b+.29*pulp.r;
    float y=dot(paint,vec3(.29,.59,.12));
    float dry=smoothstep(.20,.46,tooth)*smoothstep(.004,.17,y);
    float ink=1.-smoothstep(.05,.34,faceLight+tooth*.19);
    // Accentuate the dark side of a steep change in value like pigment
    // gathering along the edge of a wash. Smooth out subpixel contrast.
    float edge=smoothstep(.05,.27,fwidth(y))*(1.-smoothstep(.05,.37,y));
    vec3 dye=paint*max(.32,1.+amount*(.44*tooth+.26*thread.g+.14*pulp.g-.36*ink-.19*edge));
    return dye+amount*dry*vec3(.14,.101,.065);
 }`;

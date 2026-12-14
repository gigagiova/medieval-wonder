// A small SVG writer for the parchment's pen strokes. Coordinates stay in
// the original 2048-unit drawing space, independent of display resolution.
const tau = Math.PI * 2;
const n = (v: number) => String(Math.round(v * 1e5) / 1e5);
const point = (x: number, y: number) => n(x) + ' ' + n(y);
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

export class InkPath {
  constructor(public d = '') {}
  moveTo(x: number, y: number) { this.d += 'M' + point(x, y); }
  lineTo(x: number, y: number) { this.d += (this.d ? 'L' : 'M') + point(x, y); }
  closePath() { this.d += 'Z'; }
  quadraticCurveTo(x: number, y: number, u: number, v: number) {
    this.d += 'Q' + point(x, y) + ' ' + point(u, v);
  }
  rect(x: number, y: number, w: number, h: number) {
    this.d += 'M' + point(x, y) + 'h' + n(w) + 'v' + n(h) + 'h' + n(-w) + 'Z';
  }
  arc(x: number, y: number, r: number, a: number, b: number, reverse = false) {
    this.ellipse(x, y, r, r, 0, a, b, reverse);
  }
  ellipse(x: number, y: number, rx: number, ry: number, rotation: number, a: number, b: number, reverse = false) {
    const c = Math.cos(rotation), s = Math.sin(rotation);
    const at = (t: number) => point(x + c*rx*Math.cos(t) - s*ry*Math.sin(t), y + s*rx*Math.cos(t) + c*ry*Math.sin(t));
    const start = at(a);
    if (!this.d) this.d = 'M' + start;
    else if (!this.d.endsWith('M' + start)) this.d += 'L' + start;
    const span = (reverse ? a-b : b-a);
    const arc = 'A' + point(rx,ry) + ' ' + n(rotation * 360 / tau) + ' ';
    const to = (large: boolean, t: number) => arc + (large ? '1' : '0') + (reverse ? ' 0 ' : ' 1 ') + at(t);
    if (span >= tau) this.d += to(false, a + Math.PI) + to(false, a);
    else if (span % tau) this.d += to((span % tau + tau) % tau > Math.PI, b);
  }
}

// The shared ruins and monuments also accept the native canvas Path2D.
// Their SVG path literals can be passed through without flattening curves.
export const SVGPath = InkPath as unknown as typeof Path2D;

class Wash {
  stops = '';
  constructor(readonly tag: string, readonly attrs: string, readonly id: string) {}
  addColorStop(t: number, color: string) {
    this.stops += '<stop offset="' + n(t) + '" stop-color="' + color + '"/>';
  }
}

class State {
  fillStyle: string | Wash = '#000';
  strokeStyle = '#000';
  lineWidth = 1;
  lineCap = 'butt';
  lineJoin = 'miter';
  globalAlpha = 1;
  font = '';
  textAlign = 'left';
  textBaseline = 'alphabetic';
  transform = '';
  dash = '';
  clips = 0;
  multiply = false;
}
const shape = (d: string) => '<path d="' + d + '"';
export class SheetPen extends State {
  private path = new InkPath();
  private stack: State[] = [];
  private defs: string[] = [];
  private content: string[] = [];
  private layerName = '';
  private edge = '';
  private serial = 0;
  private washes = new Set<Wash>();

  // Only the shared drawing functions require a native context signature.
  asCanvas() { return this as unknown as CanvasRenderingContext2D; }
  layer(name: string) {
    if (this.layerName) this.content.push('</g>');
    this.layerName = name;
    if (name) this.content.push('<g id="' + name + '">');
  }
  save() {
    const { fillStyle, strokeStyle, lineWidth, lineCap, lineJoin, globalAlpha, font,
      textAlign, textBaseline, transform, dash, clips, multiply } = this;
    this.stack.push({ fillStyle, strokeStyle, lineWidth, lineCap, lineJoin, globalAlpha, font,
      textAlign, textBaseline, transform, dash, clips, multiply });
  }
  restore() {
    const state = this.stack.pop()!;
    if (this.clips > state.clips) this.content.push('</g>'.repeat(this.clips - state.clips));
    Object.assign(this, state);
  }
  translate(x: number, y: number) { this.transform += 'translate(' + point(x, y) + ')'; }
  scale(x: number, y: number) { this.transform += 'scale(' + point(x, y) + ')'; }
  rotate(t: number) { this.transform += 'rotate(' + n(t * 360 / tau) + ')'; }
  setLineDash(a: number[]) { this.dash = a.map(n).join(' '); }
  beginPath() { this.path = new InkPath(); }
  closePath() { this.path.closePath(); }
  moveTo(x: number, y: number) { this.path.moveTo(x,y); }
  lineTo(x: number, y: number) { this.path.lineTo(x,y); }
  quadraticCurveTo(x: number, y: number, u: number, v: number) { this.path.quadraticCurveTo(x,y,u,v); }
  rect(...p: Parameters<InkPath['rect']>) { this.path.rect(...p); }
  arc(...p: Parameters<InkPath['arc']>) { this.path.arc(...p); }
  ellipse(...p: Parameters<InkPath['ellipse']>) { this.path.ellipse(...p); }
  createLinearGradient(x: number, y: number, u: number, v: number) {
    return new Wash('linearGradient', 'x1="'+n(x)+'" y1="'+n(y)+'" x2="'+n(u)+'" y2="'+n(v)+'"', 'w'+this.serial++);
  }
  createRadialGradient(x: number, y: number, r: number, u: number, v: number, R: number) {
    return new Wash('radialGradient', 'fx="'+n(x)+'" fy="'+n(y)+'" fr="'+n(r)+'" cx="'+n(u)+'" cy="'+n(v)+'" r="'+n(R)+'"', 'w'+this.serial++);
  }
  private attrs(stroke: boolean) {
    let a = this.transform ? ' transform="' + this.transform + '"' : '';
    if (this.globalAlpha !== 1) a += ' opacity="' + n(this.globalAlpha) + '"';
    if (this.multiply) a += ' style="mix-blend-mode:multiply"';
    if (stroke) {
      a += ' fill="none" stroke="' + this.strokeStyle + '" stroke-width="' + n(this.lineWidth) + '"';
      if (this.lineJoin !== 'miter') a += ' stroke-linejoin="' + this.lineJoin + '"';
      if (this.lineCap !== 'butt') a += ' stroke-linecap="' + this.lineCap + '"';
      if (this.dash) a += ' stroke-dasharray="' + this.dash + '"';
    } else {
      const paint = this.fillStyle;
      if (paint instanceof Wash) this.washes.add(paint);
      a += ' fill="' + (typeof paint === 'string' ? paint : 'url(#' + paint.id + ')') + '"';
    }
    return a;
  }
  private plot(stroke: boolean, path = this.path) {
    if (path.d) this.content.push(shape(path.d) + this.attrs(stroke) + '/>');
  }
  fill(path?: InkPath) { this.plot(false, path); }
  stroke(path?: InkPath) { this.plot(true, path); }
  fillRect(...p: Parameters<InkPath['rect']>) { const r = new InkPath(); r.rect(...p); this.fill(r); }
  strokeRect(...p: Parameters<InkPath['rect']>) { const r = new InkPath(); r.rect(...p); this.stroke(r); }
  private text(stroke: boolean, value: string, x: number, y: number) {
    const anchor = this.textAlign === 'center' ? 'middle' : this.textAlign === 'right' ? 'end' : 'start';
    this.content.push('<text x="'+n(x)+'" y="'+n(y)+'" text-anchor="'+anchor+'" dominant-baseline="'+
      (this.textBaseline === 'middle' ? 'central' : this.textBaseline)+'" style="font:'+escape(this.font)+'"'+
      this.attrs(stroke)+'>'+escape(value)+'</text>');
  }
  fillText(value: string, x: number, y: number) { this.text(false, value, x, y); }
  strokeText(value: string, x: number, y: number) { this.text(true, value, x, y); }
  clip(outer = false) {
    const id = 'clip' + this.serial++;
    this.defs.push('<clipPath id="'+id+'">'+shape(this.path.d)+'/></clipPath>');
    const open = '<g clip-path="url(#' + id + ')">';
    if (outer) this.edge = open;
    else { this.clips++; this.content.push(open); }
  }

  // Recreate the three seeded paper washes by interpolating sample colours
  // across each row, then fading the next row over it between sample centres.
  grain(res: number, opacity: number, rnd: () => number, size: number) {
    const step = size/res;
    const id = 'grain'+res;
    const rgb = new Uint8ClampedArray(3);
    this.defs.push('<linearGradient id="'+id+'" x2="0" y2="1"><stop stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white"/></linearGradient>',
      '<mask id="'+id+'-fade" maskUnits="objectBoundingBox" x="0" y="0" width="1" height="1" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#'+id+')"/></mask>');
    this.content.push('<g style="mix-blend-mode:multiply" opacity="'+n(opacity)+'" shape-rendering="crispEdges">');
    for (let j=0;j<res;j++) {
      const row = id+'-'+j;
      let stops = '';
      for (let i=0;i<res;i++) {
        const v = 200 + rnd()*55;
        rgb.set([v,v*.93,v*.8]);
        const color = Array.from(rgb,x=>x.toString(16)).join('');
        stops += '<stop offset="'+n((i+.5)/res)+'" stop-color="#'+color+'"/>';
      }
      this.defs.push('<linearGradient id="'+row+'">'+stops+'</linearGradient>');
      const rect = '<rect width="'+size+'" fill="url(#'+row+')"';
      const y = (j+.5)*step;
      this.content.push(rect+' y="'+n(j ? y : 0)+'" height="'+n(j ? step : 1.5*step)+'"/>');
      if (j) this.content.push(rect+' y="'+n(y-step)+'" height="'+n(step)+'" mask="url(#'+id+'-fade)"/>');
    }
    this.content.push('</g>');
  }
  finish(size: number) {
    this.layer('');
    if (this.stack.length || this.clips || !this.edge) throw Error('Unbalanced SVG sheet');
    for (const w of this.washes) this.defs.push('<'+w.tag+' gradientUnits="userSpaceOnUse" id="'+w.id+'" '+w.attrs+'>'+w.stops+'</'+w.tag+'>');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+size+' '+size+'" width="'+size+'" height="'+size+'" stroke-miterlimit="10">'+
      '<title>Beneventum · DCC</title><defs>'+this.defs.join('')+'</defs>'+this.edge+this.content.join('')+'</g></svg>';
  }
}

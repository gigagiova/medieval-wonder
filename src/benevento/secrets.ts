import { openBook } from '../book';
import { inscription } from '../inscription';
import { t as tr, local as gloss } from '../story/copy';
import { cellaruloFinds } from './cellarulo-plan';
import * as THREE from 'three';
import { PLACED } from './readables';
import { LORE, VIPER_TRAIL, type Lore } from './lore';

// Reading what the town has to say: walk up to an inscription, a scrap of
// writing or a relic and a button offers to read it (or press E). The book
// shows the text as written and its translation. Sources and reconstruction
// status remain in lore metadata and development notes, outside the game UI.
// What you have found is remembered (in this browser only) and the map can
// mark it.

const KEY = 'beneventum-found-v1';
let found = new Set<string>();
try { found = new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]')); } catch { /* private mode */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch { /* ignore */ } };
export const discovered = () => found;

let btn: HTMLButtonElement | null = null;
let target: Lore | null = null;
let dismiss: (() => void) | undefined;
export const isReadingSecret = () => !!dismiss;

function ui() {
  const style = document.createElement('style');
  style.textContent = `
  #lorebtn { position: fixed; z-index: 6; left: 50%; transform: translateX(-50%);
    bottom: max(84px, calc(env(safe-area-inset-bottom, 0px) + 76px));
    display: flex; align-items: center; gap: 10px; padding: 9px 20px 9px 14px; border-radius: 26px; cursor: pointer;
    border: 2px solid rgba(201,154,86,0.85); color: #f0dcae; font: 19px 'IM Fell English', Georgia, serif; letter-spacing: 0.05em;
    background: radial-gradient(circle at 30% 30%, rgba(70,58,40,0.95), rgba(18,14,9,0.95)); box-shadow: 0 0 18px rgba(0,0,0,0.6);
    touch-action: manipulation; -webkit-tap-highlight-color: transparent; max-width: 86vw; }
  #lorebtn small { font-size: 13px; opacity: 0.75; font-style: italic; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
`;
  document.head.appendChild(style);
  btn = document.createElement('button');
  btn.id = 'lorebtn'; btn.type = 'button'; btn.hidden = true;
  btn.innerHTML = '<span>Read</span><small></small>';
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  btn.addEventListener('click', (e) => { e.stopPropagation(); if (target) show(target); });
  document.body.appendChild(btn);
}

export function reread(id:string) {
  if (!found.has(id) || !LORE[id]) return;
  if (!btn) ui();
  show(LORE[id]);
}

function show(l: Lore) {
  hide();
  if (!found.has(l.id)) { found.add(l.id); save(); }
  const title = gloss(l.title);
  const translation = gloss(l.english);
  let trail = '';
  if (VIPER_TRAIL.includes(l.id)) {
    const n = VIPER_TRAIL.filter(id=>found.has(id)).length;
    trail = tr('The golden viper','La vipera d’oro') + ' · ' +
      (n===5 ? tr('All five accounts found.','Hai trovato tutte e cinque le testimonianze.') : n+tr(' of 5 found',' su 5'));
  }
  if (cellaruloFinds.some(([id])=>l.id===id)) {
    const n = cellaruloFinds.filter(([id])=>found.has(id)).length;
    if (n===4) trail = tr(
      '“Beneventum, given a more fortunate name, was once called Maleventum.”\nPliny, Natural History III.105\n',
      '«Beneventum, che ebbe un nome più fausto, si chiamava un tempo Maleventum.»\nPlinio, Storia naturale III.105\n'
    );
    trail += tr('Between the rivers','Tra i fiumi') + ' · ' +
      (n===4 ? tr('All four objects found.','Hai trovato tutti e quattro i reperti.') : n+tr(' of 4 found',' su 4'));
  }
  dismiss = openBook({
    title, first: 0, count: 2, close: hide,
    original: { text:l.latin, lang:l.language ?? (l.greek ? 'el' : 'la') },
    description: [translation,trail].join(' '),
    coin: l.id==='malies', scroll: l.kind==='scroll',
    paint: (index,ctx,face) => inscription(ctx,l,index,title,translation,trail,face),
  });
}

function hide() {
  dismiss?.();
  dismiss = undefined;
}

const tmp = new THREE.Vector3(), dir = new THREE.Vector3();
/** Each frame: offer to read whatever is near and looked at. */
export function updateSecrets(camera: THREE.Camera) {
  if (!btn) ui();
  camera.getWorldDirection(dir);
  let best: Lore | null = null, bs = Infinity;
  for (const p of PLACED) {
    const l = LORE[p.id];
    if (!l) continue;
    tmp.subVectors(p.pos, camera.position);
    const d = tmp.length(), r = l.range ?? 2.2;
    if (d > r) continue;
    const c = tmp.dot(dir) / Math.max(d, 1e-3);
    const minimum = d < 1.6 ? 0.2 : r > 5 ? 0.97 : 0.75;
    if (c < Math.max(minimum, p.facing ?? -1)) continue;
    const s = d / r + (1 - c);
    if (s < bs) { bs = s; best = l; }
  }
  target = dismiss ? null : best;
  btn!.hidden = !target;
  if (target) {
    btn!.querySelector('span')!.textContent=target.kind==='relic'?tr('Examine','Esamina'):tr('Read','Leggi');
    btn!.querySelector('small')!.textContent = (found.has(target.id) ? '✓ ' : '') + gloss(target.title);
    btn!.setAttribute('aria-label', (target.kind==='relic'?tr('Examine ','Esamina '):tr('Read ','Leggi ')) + gloss(target.title));
  }
}

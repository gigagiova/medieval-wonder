import type { P2 } from './geo';

// A proposed plan in local metres. The paving finds at San Filippo
// and Manfredi, the two big monuments and the hillside constrain it.
// A few alignments and anchor points © OpenStreetMap contributors,
// ODbL 1.0. Modern access ways belong on the comparison layer only.
// See docs/benevento/TRIGGIO.md for evidence and uncertainties.
export const fork: P2 = [-82.87,-47.36];
const upperBend: P2 = [-168,-30];
const stage: P2 = [-254.31,-90.12];
const westTurn: P2 = [-337.43,-109.4];
const lowerTurn: P2 = [-381.13,-30.05];
const bathFoot: P2 = [-463.72,-61.43];
const tower: P2 = [-517,-14];
// Draw this road only once, in ROADS. In particular there is no second
// line skirting the theatre or parallel path across the bath junction.
export const bridgeApproach: P2[] = [
  fork,[-120,-39],upperBend,[-188,-57],[-208,-74],[-224,-81],
  stage,[-284.5,-98.81],westTurn,[-359,-70],lowerTurn,
  [-402,-36],bathFoot,[-483,-33],[-495,-20],tower,
];

const potter: P2 = [-172.85,67.33];
const theatreFoot: P2 = [-208.25,63.39];
const corner: P2 = [-295,12.14];
const widow: P2 = [-138.92,12.8];
const orchards: P2 = [-82.5,65.56];
const east: P2 = [-34,65];
const shoulder: P2 = [-148,-75];
const north: P2 = [-368.37,-167.53];
const top: P2 = [-312.58,-152.88];
const high: P2 = [-240.68,-136.33];
const springs: P2 = [-392,-113];
const bathCorner: P2 = [-445,-93];
const descent: P2[] = [fork,[-111,-15],widow,[-159,41],potter];
// Keep a lower axis past the theatre. It dwindles below the terraces.
// No continuation around the later enclosure or through San Modesto.
const lowerLane: P2[] = [
  lowerTurn,[-341,-14],corner,[-256,43],theatreFoot,potter,
  [-125,66],orchards,east,[14,60],[56,53],
];
const ridge: P2[] = [north,top,high,[-166,-114],[-132,-102],[-111,-70],[-120,-39]];
const bathLane: P2[] = [north,springs,[-414,-117],bathCorner,bathFoot];
const theatre: P2[] = [upperBend,[-184,-4],[-188,26],theatreFoot];
const manfredi: P2[] = [[-208,-74],[-184,-86],shoulder,[-111,-70]];
const kiln: P2[] = [[-467,-114],bathCorner,[-402,-82],[-359,-70]];
export const mainLanes = new Set([descent,lowerLane,ridge,bathLane]);
export const triggioPaths: P2[][] = [
  ...mainLanes, theatre, manfredi, kiln,
  [top,westTurn], [high,stage], [springs,westTurn],
  [widow,[-184,-4]], [shoulder,upperBend],
  [[-44.3,-21.9],[-67,-3],[-77,32],orchards],
  [[-77,32],[-115,23],widow],
];

// The grid persists in the spacing of ruined houses even where the
// route has fallen out of use. These are unpaved gaps between rows.
// Never ink, signpost, surface or clear them as working streets.
export const courtGaps: P2[][] = [
  [north,[-410,-178],[-450,-187]],
  [[-284.5,-98.81],[-291,-54],[-297,-22],corner],
  [[-359,-70],[-291,-54]],
  [[-402,-36],[-414,-8],[-465,-29]],
  [[-341,-14],[-357,14],[-317,36],[-270,63]],
  [theatreFoot,[-219,88],[-173,106],[-119,100],[-83,98],[-35,100],[13,108],[45,120],[69,129]],
  [orchards,[-83,98]], [east,[-35,100]],
  [[-77,32],[-37,41],[14,40],[42,34]],
  [[14,60],[13,108]], [[56,53],[45,120]],
  [[-166,-114],shoulder], [[-125,66],[-115,23]],
];

// Same plot boundaries, threshold and roof decisions for the mesh and ink plan.
export const inset = 1.21;
export const roofW = 4.54, roofD = 4.28;
export function courtPlan(w: number, d: number, n: number, seed: number, inhabited: boolean, repairs?: number) {
  const width = (w - 2 * inset) / n, depth = d - 2 * inset;
  const occupied = inhabited ? seed % n : -1;
  return Array.from({length:n}, (_, i) => {
    const key = (seed + 37 * i) % 997, x = inset - w / 2 + width * i;
    const home = repairs===undefined ? i===occupied : repairs<0 ? i>=n+repairs : i<repairs;
    const door = x + width * (home ? .46 : .39 + .055 * (key % 5));
    const half = home ? 1.43 : .94 + .205 * (key % 4);
    const bay = repairs===undefined ? roofW : Math.min(width-1.63,Math.max(roofW,width*(.71+.02*(key%4))));
    const covered = repairs===undefined ? roofD : Math.min(depth-2.6,depth*.63);
    const rib = x + (home ? bay : width * (key % 2 ? .38 : .62));
    // Salvage tends to spread across neighbouring properties. Keep the
    // occupied roof and its supports intact, even in a badly robbed row.
    const wave = (Math.imul(seed, 0x45d9f3b) >>> 0) / 4294967296;
    const damage = (.64*wave + .36*(.5+.5*Math.cos(seed*.017+i*1.52))) * (repairs===undefined?1.12:.66);
    const robbed = !home && damage>.696;
    const breached = !home && damage>.526;
    const roomDepth = home ? covered : depth * (robbed ? .18 : .36+.026*(key%10));
    const backWidth = width * (robbed ? .33+.04*(key%6) : 1);
    const side = depth * (robbed ? .22+.04*(key%5) : breached ? .57+.035*(key%8) : 1);
    const tree:P2|undefined = robbed && depth>7 && width>6 ? [x+width*.72,-depth*.24] : undefined;
    return {x, width, depth, door, half, key, home, rib, roomDepth, robbed, breached, side, backWidth, tree};
  });
}

// The two maps share the surviving wall lines. The full cadastral envelope
// remains available for selecting even a nearly dismantled court.
export function courtLines(lots: ReturnType<typeof courtPlan>, i:number): [P2,P2][] {
  const p=lots[i], b=-p.depth/2, end=p.x+p.width;
  const lines:[P2,P2][]=[
    [[p.x,b],[p.x+p.backWidth,b]],
    [[p.x,b],[p.x,b+Math.max(p.side,lots[i-1]?.side??0)]],
  ];
  if(i===lots.length-1)lines.push([[end,b],[end,b+p.side]]);
  if(!p.robbed)lines.push([[p.rib,b],[p.rib,b+p.roomDepth]]);
  if(!p.breached)lines.push([[p.x,-b],[p.door-p.half,-b]],[[p.door+p.half,-b],[end,-b]]);
  return lines;
}

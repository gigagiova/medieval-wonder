import { FARMS } from '../benevento/farmsteads';
import { SITES, siteToWorld } from '../benevento/sites';
import type { P2 } from '../benevento/geo';
import type { Species } from './paint';

export type Fold = { ring: P2[]; kind: 'sheep' | 'pig' };
export type Home = {
  x: number; z: number; kind: Species; radius?: number;
  // A signed lead bounds the horse's steps along its facing direction.
  // A negative lead allows backing away from the speakers.
  held?: { yaw: number; coat: number; size: number; ducal: boolean; lead: number };
};

// Use the same rings as the hurdle builder, including the farmyard plans.
// Two working yards keep pigs. The fenced greens of the casalini stay empty.
export function livestockFolds(plots: {kind: string; seed: number; farm?: string; pens: P2[][]}[]): Fold[] {
  return plots.flatMap(p => {
    if (!p.farm && p.kind !== 'stabulum' && p.kind !== 'pratum') return [];
    return p.pens.map((ring,i): Fold => ({
      ring, kind: p.seed === 453253370 || (p.seed === 499892867 && i === 1) ? 'pig' : 'sheep',
    }));
  });
}

export function pastures(folds: Fold[]) {
  const homes: Home[] = [];
  const place = (kind: Species, [x, z]: P2, radius: number) => homes.push({ kind, x, z, radius });
  // The farm horse keeps the original proportions. The court mounts
  // also gain length in the legs and lift at the poll in the pose rig.
  const horse = ([x,z]: P2, yaw: number, coat: number, lead: number, size = 1, ducal = false) =>
    homes.push({x,z,kind:'horse',held:{yaw,coat,size,ducal,lead}});
  const length = (a:P2,b:P2) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  for (const {kind,ring} of folds) {
    // Run the long side along u, including on the trapezoidal uphill fold.
    const [a,b,c,d] = length(ring[0],ring[1]) >= length(ring[1],ring[2])
      ? ring : [ring[1],ring[2],ring[3],ring[0]];
    const width = Math.min(length(a,b),length(c,d));
    const depth = Math.min(length(a,d),length(b,c));
    if (depth < 4 || width < 5) continue;
    const slots = depth < 4.8 ? [[.24,.5],[.5,.45],[.76,.54]]
      : [[.24,.32],[.68,.28],[.34,.72],[.76,.68]];
    if (width > 9) slots.push([.51,.51]);
    for (const [u,v] of slots) {
      const x = (a[0]*(1-u)+b[0]*u)*(1-v)+(d[0]*(1-u)+c[0]*u)*v;
      const z = (a[1]*(1-u)+b[1]*u)*(1-v)+(d[1]*(1-u)+c[1]*u)*v;
      const clearance = Math.min(...ring.map(([ax,az],i)=>{
        const [bx,bz]=ring[(i+1)%4];
        return Math.abs((x-ax)*(bz-az)-(z-az)*(bx-ax))/Math.hypot(bx-ax,bz-az);
      }));
      place(kind,[x,z],Math.min(1.35,clearance-.96));
    }
  }

  for (const f of FARMS) {
    if (f.id === 'latina') {
      // Fallen fruit under the orchard trees.
      place('pig', f.point(5.1,-2.4), 1.32);
      place('pig', f.point(8.8,.13), 1.2);
    }
    if (f.id === 'traiana') horse(f.point(4.3,7.6),Math.atan2(f.nx,f.nz)+.28,0,2.45);
    if (f.id === 'appia' || f.id === 'summa') place('dog',f.point(-4.1,5.1),3);
    if (f.id === 'rufina' || f.id === 'traiana') place('cat',f.point(4.4,3.85),2.6);
  }
  place('cat',siteToWorld(SITES.molendinum,2,-3.8),3.1);

  // Sepino traders across Porta Aurea. Martin stands beside the grey.
  // Keep the last bend of the dealer's walk and all speaking marks clear.
  horse([404.02,-250.1],1.08,2,-.94,1.032);
  horse([407.95,-250.43],-.94,0,-1.05,1.042);
  horse([410.5,-248.4],-.52,1,-.89,1.025);

  // Two mounts beside the ducal entrance and one inside the west stable.
  const court = SITES.curtis;
  horse(siteToWorld(court,32,-8),court.rot+1.33,1,-1.2,1.059,true);
  horse(siteToWorld(court,35.65,-7.65),court.rot+1.78,0,1.23,1.051,true);
  horse(siteToWorld(court,32.8,-13.5),court.rot+Math.PI,2,1.02,1.043,true);

  // Small groups off the main paths. These marks are surveyed within
  // the registered meadow and orchard plots, clear of pens, threshing
  // floors, huts and tree trunks. Keep roaming inside each plot.
  const grazing = (kind: 'sheep' | 'pig', points: P2[]) => {
    for (const p of points) place(kind, p, 1.12);
  };
  grazing('sheep', [[-86,-282],[-84,-284],[-89,-277],[-87,-279],[-87,-285]]);
  grazing('sheep', [[97,-159],[94,-160],[91,-161],[88,-162]]);
  grazing('sheep', [[299,-104],[301,-107],[303,-110],[299,-101],[302,-104],[296,-104]]);
  grazing('sheep', [[63,-86],[61,-83],[60,-77],[65,-84]]);
  grazing('pig', [[176,-272],[180,-271],[178,-269]]);
  grazing('pig', [[358,-135],[361,-139],[363,-141],[361,-136],[358,-138]]);
  grazing('pig', [[-399,-244],[-401,-241],[-396,-246],[-399,-247]]);
  grazing('pig', [[461,-49],[462,-55],[461,-52]]);
  grazing('pig', [[-227,-171],[-229,-173],[-231,-175],[-229,-169]]);
  grazing('pig', [[232,53],[230,51],[227,51]]);
  grazing('pig', [[617,20],[616,17],[619,23],[619,18]]);

  // Open flocks between the town and the outlying farms. Offset each
  // grazing circuit so a player sees a loose group beside the road.
  const grass: P2[] = [[-3,-1.3],[-.7,-2.2],[2.3,-1.7],[-1.8,1.7],[1,.5],[3.6,1.1],[.3,3.1]];
  // Pick the offsets that clear each site's trees, slope and road.
  const clearings: [number,number,number[]][] = [
    [-623,-312,[0,1,2,3,4,5,6]], [-687,-225,[0,1,2,3,5,6]],
    [-592,-56,[0,2,4,6]], [-127,-523,[0,1,2,3,4,5,6]],
    [560,-355,[0,1,2,3,5,6]], [704,119,[0,1,2,4,5,6]],
    [774,205,[0,1,2,3,4,5,6]], [238,287,[0,3,5,6]],
    [239,361,[0,1,2,4,5,6]],
  ];
  for (const [x,z,slots] of clearings) {
    for (const j of slots) {
      const [u,v] = grass[j];
      place('sheep', [x+u,z+v], 1.65 + .24*(j%3));
    }
  }
  // Remounts in grass alongside the Via Traiana.
  horse([646,-398],1.42,1,1.31);
  horse([649,-395],-.41,0,1.17);

  // Sounders forage along separate wooded margins. Leave the fields
  // nearest the gates for domestic livestock.
  const woods: P2[][] = [
    [[-383,455],[-387,452],[-381,450],[-385,448]],
    [[-594,-249],[-589,-251],[-591,-246]],
    [[637,-419],[640,-416],[636,-414]],
    [[263,408],[259,404],[260,409],[264,403]],
    [[-747,179],[-742,176],[-745,174]],
    [[789,22],[785,21],[787,17]],
    [[820,168],[816,166],[821,164],[817,171]],
    [[720,-474],[724,-475],[721,-478]],
    [[-99,-533],[-102,-529],[-104,-534],[-98,-537]],
    [[280,351],[276,352],[281,355]],
  ];
  for (const group of woods)
    for (const mark of group) place('boar', mark, 9);
  return homes;
}

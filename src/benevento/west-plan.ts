import { triggioPaths } from './triggio';

/** Oriented envelope for a lost building. Local +v faces the lane. */
export interface WestSite {
  x:number; z:number; ry:number; w:number; d:number; seed:number;
  kind:'arena'|'thermal'|'gallery'|'house'|'trace'|'insula';
  /** A family has repaired one bay of a lower Triggio courtyard. */
  inhabited?: boolean;
  /** Adjoining courts under one envelope. Local +v is the street side. */
  lots?: number;
  ivy?: {u:number;v:number;nx:number;nz:number;h:number;width:number}[];
}

// Inferred footpaths through the abandoned fabric, never registered roads.
// Leave a fork below the gallery and a winding circuit round the arena.
export const westernRows: [number,number][][] = [
  [[-520,-347],[-529,-323],[-539,-292],[-536,-266],[-521,-236],[-518,-209],[-530,-177],[-552,-153],[-590,-143],[-626,-151],[-652,-175],[-666,-212],[-656,-250],[-633,-274],[-601,-286],[-565,-284],[-539,-292]],
  [[-700,-184],[-682,-194],[-666,-212]],
  [[-590,-143],[-595,-115],[-609,-89],[-603,-67],[-600,-48]],
  [[-521,-236],[-492,-224],[-458,-215],[-450,-193],[-427,-179],[-397,-176],[-382,-162],[-373,-136],[-360,-107],[-349,-87],[-330,-60]],
  [[-530,-177],[-504,-159],[-483,-139],[-467,-114],[-433,-97],[-397,-97],[-360,-107],[-324,-112],[-288,-103],[-259,-94],[-235,-78]],
  [[-467,-114],[-480,-80],[-484,-58],[-470,-40]],
  [[-460,-345],[-447,-311],[-460,-277],[-457,-243],[-458,-215]],
  [[-168,-30],[-177,-5],[-186,25],[-214,39],[-248,38],[-278,24],[-297,1],[-300,-30],[-289,-65]],
  [[-485,-364],[-485.25,-377.8],[-486.7,-389.1],[-488,-409],[-505,-423],[-548,-436],[-582,-447]],
  [[-590,-143],[-557,-124],[-541,-100],[-532,-67],[-531,-33]],
  [[-483,-139],[-512,-112],[-541,-100],[-573,-95],[-609,-89]],
  [[-601,-286],[-594,-308],[-590,-326],[-582,-356],[-574,-377]],
  [[-300,-30],[-324,-16],[-355,-13],[-396,-15],[-414,-45]],
];

// Row 7 supplied the western lots around the theatre. The lower lanes
// now join its western end and replace the old shortcut across the yards.
export const westPaths = [...westernRows.filter((_,i)=>i!==7), ...triggioPaths];

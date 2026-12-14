import { cellaruloBeds } from './cellarulo-streets';
import {pottersWay} from './cellarulo-plan';
import { porticusFork } from './sites';
import { courtGaps, triggioPaths } from './triggio';

/** Oriented envelope for a lost building. Local +v faces the lane. */
export interface WestSite {
  x:number; z:number; ry:number; w:number; d:number; seed:number;
  kind:'arena'|'thermal'|'gallery'|'house'|'trace'|'range'|'villa'|'insula';
  /** A family has repaired one bay of a lower Triggio courtyard. */
  inhabited?: boolean;
  fringe?: boolean;
  /** Adjoining courts under one envelope. Local +v is the street side. */
  lots?: number;
  /** In town, several contiguous households can still use a range. */
  repairs?: number;
  ivy?: {u:number;v:number;nx:number;nz:number;h:number;width:number}[];
}

// Inferred footpaths through the abandoned fabric, never registered roads.
// Leave a fork below the gallery and a winding circuit round the arena.
const outerTracks: [number,number][][] = [
  [[-520,-347],[-529,-323],[-539,-292],[-536,-266],[-521,-236],[-518,-209],[-530,-177],[-552,-153],[-590,-143],[-626,-151],[-652,-175],[-666,-212],[-656,-250],[-633,-274],[-601,-286],[-565,-284],[-539,-292]],
  [[-700,-184],[-681,-186],[-666,-212]],
  [[-590,-143],[-595,-115],[-609,-89],[-603,-67],[-600,-48]],
  [[-521,-236],[-492,-224],[-458,-215],[-450,-187],[-467,-114]],
];
const outerGaps: [number,number][][] = [
  [[-530,-177],[-504,-159],[-483,-139],[-467,-114]],
  [[-460,-345],[-447,-311],[-460,-277],[-457,-243],[-458,-215]],
  // The upper track still fronts the abandoned range above the new descent.
  [[-492.02,-367.70],[-479.68,-358.15],[-460,-345]],
  [porticusFork,[-492.02,-367.70],[-485.25,-377.8],[-486.7,-389.1],[-488,-409],[-505,-423],[-548,-436],[-582,-447]],
  [[-590,-143],[-557,-124],[-541,-100],[-532,-67],[-570,-30]],
  [[-483,-139],[-512,-112],[-541,-100],[-573,-95],[-609,-89]],
  [[-601,-286],[-594,-308],[-590,-326],[-582,-356],[-574,-377]],
];

// The abandoned Cellarulo beds have separate, interrupted ink and wear.
export const westernRows = [...outerTracks, ...outerGaps];
export const westPaths = [...outerTracks, ...triggioPaths, pottersWay];
export const westFrontages = [...westernRows, ...triggioPaths, ...courtGaps, pottersWay, ...cellaruloBeds];

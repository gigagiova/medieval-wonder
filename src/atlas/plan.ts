export type Point = [number, number];
export interface Feature {
  id: string;
  title: string;
  type:
    | 'river'
    | 'plot'
    | 'house'
    | 'court'
    | 'room'
    | 'road'
    | 'lane'
    | 'track'
    | 'wall'
    | 'site'
    | 'gate'
    | 'tower'
    | 'later'
    | 'survey'
    | 'roman'
    | 'modern'
    | 'gap'
    | 'well';
  pts: Point[];
  kind?: string;
  width?: number;
  height?: number;
  parcel?: number;
  visit?: string;
  detail?: Point[][];
  interior?: boolean;
  tree?: Point;
}
export interface Plan {
  features: Feature[];
  axes: { spine: Point[]; parallel: Point[][]; transverse: Point[][] };
  terrain: { x0: number; z0: number; step: number; nx: number; nz: number; unitsPerMetre: number; dm: string };
  bounds: { x0: number; z0: number; x1: number; z1: number };
}

export function isStreetBed(f: Feature) {
  return f.kind === 'old-axis' || f.kind === 'old-cross';
}

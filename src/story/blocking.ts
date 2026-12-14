import type { Line } from './tale';

export type Part =
  | 'envoy'
  | 'midwife'
  | 'bride'
  | 'physician'
  | 'kinswoman'
  | 'leper'
  | 'rider'
  | 'baian'
  | 'martin'
  | 'severus'
  | 'luca'
  | 'tanner'
  | 'hideworker'
  | 'burner'
  | 'duke'
  | 'attendant'
  | 'natan'
  | 'paulus'
  | 'sabbatius'
  | 'menas'
  | 'child'
  | 'smith'
  | 'guard'
  | 'girl'
  | 'galla'
  | 'sesuald'
  | 'escort'
  | 'priest'
  | 'bishop'
  | 'maurus'
  | 'custos'
  | 'deusdedit'
  | 'aldo'
  | 'wido'
  | 'leo'
  | 'ermena'
  | 'lamp'
  | 'spinner'
  | 'mother'
  | 'custodian'
  | 'novice'
  | 'abbess'
  | 'son';
export type Direction = { roles: Part[]; focus: number; wide: boolean };

// Speaker changes leave the ensemble in place.
export function blocking(key: string, i: number, l: Line, seen: ReadonlySet<string>): Direction {
  const cast = (roles: Part[], focus = 0, wide = !l.who) => ({ roles, focus, wide });
  switch (key) {
    case 'summons':
    case 'quiet':
    case 'warrant':
      return cast(['duke', 'attendant']);
    case 'gold':
      return cast(['menas', 'child'], i === 0 ? 1 : 0);
    case 'roll':
    case 'kin':
    case 'wages':
      return cast(['natan', 'paulus'], l.cue === 'paulus' ? 1 : 0, key === 'roll' && i === 0);
    case 'die':
    case 'dieMatch':
    case 'dieBad':
      return cast(['smith']);
    case 'gate':
      return cast(['guard', 'girl']);
    case 'spare':
    case 'witness':
      return cast(['guard']);
    case 'siege':
      if (l.cue === 'guard') return cast(['guard']);
      return cast(['sesuald', 'galla', 'escort'], i === 0 || i >= 3 ? 1 : 0);
    case 'church':
      return cast(['priest']);
    case 'crown':
      return cast(['bishop', 'mother'], i === 1 ? 1 : 0);
    case 'bishop':
    case 'viper':
    case 'letter':
      return cast(['bishop']);
    case 'arch':
    case 'isis':
      return cast(['leo']);
    case 'cloister':
    case 'erase':
    case 'copy':
      return cast(['maurus']);
    case 'theatre':
      return cast(['aldo', 'wido'], i === 2 ? 1 : 0, i === 0);
    case 'stand':
      return cast(['aldo', 'wido']);
    case 'baths':
    case 'courier':
    case 'motive':
      return cast(['wido']);
    case 'walnut':
      return cast(['ermena', 'leo'], i ? 1 : 0);
    case 'grove':
      return cast(['lamp', 'spinner', 'mother']);
    case 'gallery':
      return cast(['abbess', 'mother', 'ermena']);
    case 'truce':
      return cast(['aldo', 'son'], i === 2 ? 1 : 0);
    case 'crossing':
      return cast(['son', 'aldo', 'wido'], i === 1 ? 1 : 0, true);
    case 'save':
      return cast(['son', 'aldo']);
    case 'catch':
      return cast(['wido', 'escort']);
    case 'refuge':
      return cast(
        [
          'abbess',
          seen.has('save') || seen.has('stand') ? 'son' : 'aldo',
          ...(seen.has('kin') || seen.has('wages') ? ['sabbatius' as const] : []),
        ],
        l.cue === 'sabbatius' ? 2 : 0,
      );
    case 'judgment':
    case 'truth':
    case 'peace':
    case 'iron':
      return cast(
        [
          'duke',
          seen.has('witness') ? 'guard' : 'attendant',
          key === 'truth'
            ? seen.has('crown')
              ? 'mother'
              : 'bishop'
            : seen.has('kin')
              ? 'natan'
              : seen.has('wages')
                ? 'paulus'
                : 'maurus',
        ],
        l.cue === 'natan' || l.cue === 'paulus' || (key === 'truth' && !i) ? 2 : 0,
      );
    default:
      throw Error('Missing direction for ' + key);
  }
}

import type { Line } from '../lines';
import type { GroupId } from '../lines-people';

// Station slots override the occupational conversation for a particular speaker.
// A reply may leave a clue another speaker will recognise later in the walk.
export interface Question extends Line {
  ask: string;
  next?: Question[];
  gives?: string;
  needs?: string;
}
export type Tales = Partial<Record<GroupId | `${string}.${number}`, Question[]>>;

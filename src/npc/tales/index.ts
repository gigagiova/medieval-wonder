import { PEOPLE_LINES, type GroupId } from '../lines-people';
import type { Question, Tales } from './types';
import { court } from './court';
import { clergy } from './clergy';
import { forum } from './forum';
import { crafts } from './crafts';
import { households } from './households';

export const tales: Tales = { ...court, ...clergy, ...forum, ...crafts, ...households };
const speakers = new WeakMap<object, Question[]>();
export const replyRole = new WeakMap<object, string>();
const key = 'beneventum-conversations-v1';
const heard = new Set<string>();
try {
  const saved = JSON.parse(localStorage.getItem(key) || '[]');
  if (Array.isArray(saved)) for (const clue of saved) if (typeof clue === 'string') heard.add(clue);
} catch { /* Storage may be unavailable. Keep clues for this visit. */ }

// Iosef uses the recorded iudaeus voice. Only the family and reading
// memories belong to him. Keep the dyer's trade questions outside.
const readerQuestions: Question[] = [
  { ask: 'Where did your family come from?', ...PEOPLE_LINES.iudaeus[2],
    next: [forum.iudaeus![1]] },
  { ask: 'Which languages do you read here?', ...PEOPLE_LINES.iudaeus[4] },
];

export function castSpeaker(person: object, group: GroupId, station?: string) {
  const specific = station && tales[station as keyof Tales];
  replyRole.set(person, specific && station ? station : group);
  speakers.set(person, station === 'rabbi.0' ? readerQuestions : specific || tales[group] || []);
}

function remember(...clues: (string | undefined)[]) {
  const previous = heard.size;
  for (const clue of clues) if (clue) heard.add(clue);
  if (heard.size > previous) {
    try { localStorage.setItem(key, JSON.stringify([...heard])); } catch { /* In-memory only. */ }
  }
}

export function questions(person: object, reply?: Question) {
  if (reply) remember(reply.gives, reply.needs && 'answered:' + reply.needs);
  const available = (q: Question) => !q.needs || heard.has(q.needs);
  const topics = (speakers.get(person) ?? []).filter(q => available(q) && q !== reply);
  // A follow-up is always first. The other topics are still available,
  // so an answer never forces a player to leave and start again.
  return [...(reply?.next ?? []).filter(available), ...topics];
}

interface Thread {
  title: string;
  stages: [clue: string, place: string, note: string][];
  ending: string;
}

// Each journal line points to an existing mark on the parchment. Earlier
// questions can be revisited in any order without rewinding a story.
export const threads: Thread[] = [
  { title: 'An answer from the chapel', stages: [
    ['votum-oil','Nux Sacra','Find Faustinus in the chapel above the walnut and ask about the lamp'],
    ['votum-name','Nux Sacra','Ask Ermena at the stump for her sister’s name'],
    ['votum-bona','Nux Sacra','Carry Bona’s name back to Faustinus'],
  ], ending: 'Faustinus answered the old song with a prayer for Bona. He left the door open.' },
  { title: 'The cut line', stages: [
    ['trescene-line','Textrina','Ask Vera in the southern weaving room about the cut line'],
    ['trescene-mule','Trescene','Tell Gisa by the well what happened under the arch'],
  ], ending: 'Gisa knows why her brother cut the line. The lane must stay open.' },
  { title: 'The colour of madder', stages: [
    ['red-cloth','Sanctus Petrus','Find Rodelinda along the far cloister walk'],
    ['red-linen','Sanctus Petrus','Ask Lea by the well about the linen'],
  ], ending: 'Lea’s red cloth is a gift for the abbess.' },
  { title: 'A stone in his tunic', stages: [
    ['wall-stone','Castellum Aquae','Ask Sigo on the roof about the stone'],
  ], ending: 'Sigo keeps his son’s little ship close.' },
  { title: 'A song in wax', stages: [
    ['wax-tablet', 'Sanctus Modestus', 'Ask Maurus at the writing desks about the tablet'],
    ['wax-verse', 'Sanctus Modestus', 'Show the dots to Petrus in the church'],
    ['wax-song', 'Sanctus Modestus', 'Speak to Audo under the colonnade'],
  ], ending: 'Tomorrow the potter will come in to sing with his daughter.' },
  { title: 'The Hare of Beneventum', stages: [
    ['court-hare', 'Domus Audoini', 'Ask Aio about the girl at the gate'],
    ['court-runner', 'Curtis Ducis', 'Ask Gisulf what the runner carried'],
    ['court-galla', 'Porta Aurea', 'Tell Ansprand her name'],
  ], ending: 'Ansprand’s grandmother carried the message.' },
  { title: 'The song of the forge', stages: [
    ['forge-beat', 'Textrinum', 'Take the rhythm to Paula'],
    ['forge-verse', 'Textrinum', 'Ask Lucia for the last line'],
    ['forge-bread', 'Fabrica', 'Sing the last line to Radoald'],
  ], ending: 'The hungry boy in the song was Radoald himself.' },
  { title: 'Two blue threads', stages: [
    ['forum.blueThreads', 'Forum', 'Ask the stallholder about the linen'],
    ['forum.dyer', 'Forum', 'Find Natan the dyer'],
    ['forum.tablet', 'Synagoga', 'Ask about the writing tablet'],
    ['forum.savedStrip', 'Porta Aurea', 'Bring the news to Menas'],
  ], ending: 'Menas leaves the cloth in the girl’s hands.' },
  { title: 'The widow’s pear tree', stages: [
    ['pear-cutting', 'Casa Felicis', 'Find Felix near the Roman galleries'],
    ['pear-name', 'Casa Ursi', 'Ask Ursus about Cat’s Paw'],
    ['pear-fruit', 'Casa Leonis', 'Ask Leo about the first fruit'],
    ['pear-hearth', 'Domus Viduae', 'Tell the widow how Leo cooks his pears'],
  ], ending: 'Her wedding tree lives on in the orchard of Ursus.' },
  { title: 'A pilgrim’s shoes', stages: [
    ['clergy-thread', 'Episcopium', 'Speak to the deacon in the atrium'],
    ['clergy-oil', 'Porticus Romanae', 'Find the monk by the galleries'],
    ['clergy-memory', 'Ad Caballum', 'Ask Vitalis at the church of the horse'],
    ['clergy-paulus', 'Hospitium', 'Give Sergius a name to remember'],
  ], ending: 'Sergius will pray for Paulus on the road to Gargano.' },
];

export function conversationNotes() {
  return threads.flatMap(({title, stages, ending}) => {
    const stage = [...stages].reverse().find(([clue]) => heard.has(clue));
    if (!stage) return [];
    const [clue, place, note] = stage;
    const done = stage === stages[stages.length-1] && heard.has('answered:' + clue);
    return [{title, place: done ? '' : place, note: done ? ending : note}];
  });
}

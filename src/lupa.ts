import { Vector3 } from 'three';
import { openCodex } from './codex';
import { t } from './story/copy';

// Fictional marginalia. Keep them out of the random library book pool.
// The final line changes the meaning of Psalm 13 by erasing its speaker.
const leaves = {
  pia: [
    'Santa Pia', 'Saint Pia',
    'Alla terza lacrima di Pia, il figlio di Lupa tornò in vita. Così dice la scritta.\nSotto le pupille ci sono due forellini orlati di verderame. Il tubo corre fino al forno.\nSul foglio accanto alla bilancia riconosco il nome della madre.',
    'At Pia’s third tear, Lupa’s son came back to life. So the inscription says.\nBeneath the pupils are two pinholes edged with verdigris. A pipe runs to the furnace.\nOn the sheet beside the scales I recognise the mother’s name.',
  ],
  accounts: [
    'La vigna di Lupa', 'Lupa’s vineyard',
    'Il tre di marzo. Al becchino, per Lupa e suo figlio, due denari. Una fossa sola, fuori le mura.\nL’undici di marzo. «Io, Lupa, dono alla Chiesa la mia vigna sul Sabato, poiché Pia mi ha reso vivo il figlio.»\nSegue la croce di Lupa. Era morta da otto giorni.',
    'March third. To the gravedigger, two pennies for Lupa and her son. One grave outside the walls.\nMarch eleventh. “I, Lupa, give the Church my vineyard on the Sabato, for Pia restored my son to life.”\nBelow it, Lupa’s mark. She had been dead eight days.',
  ],
  ashes: [
    'La mano del pittore', 'The painter’s hand',
    'Mia sorella Lupa portò in chiesa il figlio morto avvolto nel lino. Lo depose sull’altare. «Eccovi il miracolo.»\nQuando morì le negarono la terra benedetta. A me diedero un soldo per ridipingere Pia.\nLe feci il viso di mia sorella. Stacca il tubo e vedrai cosa le ho scritto ai piedi.',
    'My sister Lupa brought her dead son to church wrapped in linen. She laid him on the altar. “Here is your miracle.”\nWhen she died they denied her hallowed ground. They paid me a solidus to repaint Pia.\nI gave her my sister’s face. Pull out the pipe and see what I wrote at her feet.',
  ],
  psalm: [
    'Il salmo mutilato', 'The mutilated psalm',
    'Dio non esiste.\nConosco il salmo. Prima di queste parole c’era scritto «Lo stolto ha detto in cuor suo».\nIl pittore ha raschiato via lo stolto.\nHo ancora il tubo in mano quando la prima goccia risale dal bacile all’occhio di Lupa.',
    'There is no God.\nI know the psalm. Before those words it said, “The fool hath said in his heart.”\nThe painter scraped away the fool.\nThe pipe is still in my hand when the first drop climbs from the basin to Lupa’s eye.',
  ],
};
type Leaf = keyof typeof leaves;
type Action = Leaf | 'remove';
const key = 'beneventum-pia-v1';
const bits = { pia:1, accounts:2, ashes:4, remove:8, psalm:16 };

export function mystery(unseal:()=>void, read = openCodex) {
  let seen = 0;
  try { seen = Number(localStorage.getItem(key)) & 31; } catch { /* private mode */ }
  if (seen & bits.remove) unseal();
  const aim = new Vector3();
  // The papers and the painting have distinct sight lines. No prompt
  // from the nave, through the partition or on the other side of the wall.
  const stations: [Leaf,Vector3][] = [
    ['pia',new Vector3(-7.93,1.74,-62.98)],
    ['pia',new Vector3(-7.93,1.08,-62.76)],
    ['pia',new Vector3(-8.91,1.56,-62.65)],
    ['accounts',new Vector3(-6.86,.91,-60.97)],
    ['ashes',new Vector3(-8.99,.77,-61.87)],
  ];
  function focus(pos:Vector3,dir:Vector3) {
    if (pos.z > -59.32 || pos.z < -63.35 || pos.x < -9.56 || pos.x > -6.2 || pos.y<0 || pos.y>3.45) return;
    let best = .81, action: Action | undefined;
    for (const [id,point] of stations) {
      aim.subVectors(point,pos);
      const d = aim.length();
      if (d > (id==='pia'?3.9:2.05)) continue;
      const score = aim.dot(dir) / Math.max(.001,d);
      if (score <= best) continue;
      best = score;
      action = id;
    }
    if (!action) return;
    if (action === 'pia') {
      if (seen & bits.remove) action = 'psalm';
      else if ((seen & 7) === 7) action = 'remove';
    }
    const id = action;
    const verb = id==='remove' ? t('Pull out','Stacca') : id==='pia' ? t('Examine','Esamina') : t('Read','Leggi');
    const title = id==='remove' ? t('the copper pipe','il tubo di rame') : t(leaves[id][1],leaves[id][0]);
    return { verb, title, activate() {
      seen |= bits[id];
      try { localStorage.setItem(key,String(seen)); } catch { /* retain for this visit */ }
      if (id==='remove') { unseal(); return; }
      const entry=leaves[id], body=t(entry[3],entry[2]);
      void read({ id:'pia-'+id+'-'+t('en','it'), rubric:title, body },0,93+bits[id]);
    }};
  }
  return focus;
}

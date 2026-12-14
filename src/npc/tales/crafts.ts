import type { Tales } from './types';

// The smith's song and these workshop incidents are imagined. The three
// named voices belong to the same households as their greetings in stories.ts.
export const crafts: Tales = {
  faber: [
    {
      ask: 'Who pays you in iron?',
      la: 'Agricolae. Heri unus mihi tres cardines dedit pro duabus falcibus.',
      en: 'Farmers. Yesterday a man gave me three hinges for two sickles.',
      next: [{
        ask: 'Was that enough?',
        la: 'Adiecit caseum. Nunc satis est.',
        en: 'He threw in a cheese. It is now.',
      }],
    },
    {
      ask: 'How do you find your way in fog?',
      la: 'Carbones meos olfacere possum usque ad portam. Uxor etiam longius.',
      en: 'I can smell my charcoal all the way to the gate. My wife can smell it farther.',
    },
  ],
  aurifex: [
    {
      ask: 'Who gets the gold dust?',
      la: 'Pellem sub mensa tendo. Quod de auro cadit, in sinu meo manet.',
      en: 'I stretch a hide under the bench. Whatever falls from the gold lands in my lap.',
      next: [{
        ask: 'Even the smallest speck?',
        la: 'Ad vesperam filia mea quaerit quod ego non vidi. Oculos habet milvi.',
        en: 'At dusk my daughter looks for what I missed. She has the eyes of a kite.',
      }],
    },
    {
      ask: 'Why pierce a cross at the ends?',
      la: 'Per foramina filum transit. Cum velum super faciem ponunt, crux loco suo manet.',
      en: 'The thread goes through the holes. When they lay the veil over the face, the cross stays in place.',
    },
  ],
  figulus: [
    {
      ask: 'Can you hear if a pot is cracked?',
      la: 'Percute unguibus. Olla sana cantat. Fissa tussit.',
      en: 'Tap it with your nails. A sound pot sings. A cracked one coughs.',
      next: [{
        ask: 'What becomes of a coughing pot?',
        la: 'Fundum perforo et porrum in ea sero.',
        en: 'I make a hole in the bottom and plant a leek in it.',
      }],
    },
    {
      ask: 'Whose little footprint is that?',
      la: 'Filius meus tegulam mollem calcavit. Pedem eius ante hiemem in tecto posui.',
      en: 'My son trod on a soft tile. I put his footprint up on the roof before winter.',
    },
  ],
  pistor: [
    {
      ask: 'Two loaves bear the same cross.',
      la: 'Vide sub pane. Vidua folium fici supponit. Illum odorem bene novi.',
      en: 'Look underneath. The widow puts a fig leaf under hers. I know that smell well.',
      next: [{
        ask: 'And the smaller loaf?',
        la: 'Eius quoque est. Iubet me dare primo qui sine pane venit.',
        en: 'Hers too. She asks me to give it to the first person who comes here empty-handed.',
      }],
    },
    {
      ask: 'Does your fire last the night?',
      la: 'Sub cinere prunas servo. Si pereunt, ad vicinam nudis pedibus curro.',
      en: 'I keep embers under the ash. If they die, I run barefoot to my neighbour.',
    },
  ],
  molendinarius: [
    {
      ask: 'What wakes a sleeping miller?',
      la: 'Silentium. Si rota stat, antequam oculos aperio, iam in pedes surrexi.',
      en: 'Silence. If the wheel stops, I’m on my feet before my eyes open.',
      next: [{
        ask: 'What stopped it last?',
        la: 'Ramus salicis. Sabbatus integram arborem per noctem attulit.',
        en: 'A willow branch. The Sabato brought us a whole tree in the night.',
      }],
    },
    {
      ask: 'Which sack is yours?',
      la: 'Ille brevis. De singulis saccis mensuram accipio. Panis meus ex centum agris venit.',
      en: 'The short one. I take a measure from each sack. My bread comes from a hundred fields.',
    },
  ],
  calcarius: [
    {
      ask: 'Which stones do you spare from the kiln?',
      la: 'Heri in marmore puerum cum cane vidi. Lapidem verti, ut socius meus non videret.',
      en: 'Yesterday I found a boy and his dog carved in marble. I turned the stone face down so my mate would miss it.',
      next: [{
        ask: 'Why save that one?',
        la: 'Canis aurem unam demissam habebat. Talem apud patrem meum habuimus.',
        en: 'The dog had one floppy ear. We had one like it at my father’s house.',
      }],
    },
    {
      ask: 'What becomes of the old arena?',
      la: 'In calce per omnes domos. Digito parietem tange. Ecce amphitheatrum.',
      en: 'Into every house, as lime. Run a finger down the plaster. There’s your amphitheatre.',
    },
  ],
  lavandaria: [
    {
      ask: 'How do you bear the cold?',
      la: 'Lapidem calidum in lana involvo. Dum altera lavat, altera manus calefacit.',
      en: 'I wrap a warm stone in wool. While one of us washes, the other warms her hands.',
      next: [{
        ask: 'Who heats the stone?',
        la: 'Molendinarius. Foco eius utimur donec uxor ad panem coquendum descendat.',
        en: 'The miller. He lets us use the hearth until his wife comes down to bake.',
      }],
    },
    {
      ask: 'Which path leads to the walnut?',
      la: 'Secundum ripam Sabati a parte civitatis contra aquam ascende. Si corrigias videris, iam satis prope es.',
      en: 'Follow the Sabato upstream on the town bank. If you see strips of leather, you’re quite close enough.',
    },
  ],
  textrix: [
    {
      ask: 'What keeps the threads taut?',
      la: 'Pondera fictilia. Singula fasciculos filorum trahunt. Audi quomodo inter se pulsantur.',
      en: 'Clay weights. Each pulls on a bunch of threads. Listen to them knock together.',
      next: [{
        ask: 'Can you tell when one breaks?',
        la: 'Statim. Una pars telae sicut venter intumescit.',
        en: 'Straight away. The cloth bulges out like a belly where the thread snapped.',
      }],
    },
    {
      ask: 'What would you weave for yourself?',
      la: 'Pallium tam longum ut pedes quoque tegat. Calceos enim filia mea gerit.',
      en: 'A cloak long enough to cover my feet. My daughter is wearing my shoes.',
    },
  ],
  'fabrica.0': [
    {
      needs: 'forge-bread',
      ask: '“Give the boy his bread.”',
      la: 'Ita cantabat mater! Ego eram puer. Quoties esuriebam, malleum capiebam.',
      en: 'That’s how Mother sang it! I was the boy. Whenever I got hungry I’d pick up the hammer.',
      next: [{
        ask: 'Who gets the bread now?',
        la: 'Puer iste, qui clavum fecit. Hodie duas partes habebit.',
        en: 'That lad who made the nail. Today he gets a double share.',
      }],
    },
    {
      ask: 'What did your mother teach you first?',
      la: 'Duos ictus celeres, unum lentum. Ad eos mater cantabat. Verba oblitus sum. Paulam roga. Cum Lucia texit.',
      en: 'Two quick taps, one slow. Mother sang to that beat. I’ve forgotten the words. Ask Paula. She weaves with Lucia.',
      gives: 'forge-beat',
    },
    {
      ask: 'Why keep a bent nail?',
      la: 'Meum primum clavum mater in poste fixit. Ibi adhuc pallium meum pendet.',
      en: 'Mother drove my first nail into the doorpost. My cloak still hangs on it.',
      next: [{
        ask: 'Who carved GAIDVALD on the forge?',
        la: 'Ipse Gaiduald. Hic faber erat ante me. Nomen eius delere nolui.',
        en: 'Gaidwald himself. He worked here before me. I couldn’t bring myself to rub his name out.',
      }],
    },
  ],
  'textrinum.1': [
    {
      needs: 'forge-beat',
      ask: 'Two quick taps, one slow. Know the song?',
      la: '“Surge, ferrum, sol iam surgit!” Mater Radoaldi cantabat. Ultimum versum a sorore mea Lucia pete.',
      en: '“Wake, iron, the sun is rising!” Radoald’s mother sang it. Ask my sister Lucia for the last line.',
      gives: 'forge-verse',
    },
    {
      ask: 'How many threads in a song?',
      la: 'Octo, si sola canto. Si Lucia mecum cantat, novem. Unam syllabam addit.',
      en: 'Eight, if I sing alone. Nine if Lucia joins in. She adds a syllable.',
      next: [{
        ask: 'Does she know?',
        la: 'Sane. Facit ut rideam.',
        en: 'Of course. She does it to make me laugh.',
      }],
    },
    {
      ask: 'Is that ribbon for a feast?',
      la: 'Cras mane aquam petam. Nonne licet mihi ad fontem pulchram ire?',
      en: 'I’m fetching water tomorrow morning. Can’t I look lovely at the fountain?',
    },
  ],
  'textrinum.0': [
    {
      needs: 'forge-verse',
      ask: 'What follows “Wake, iron”?',
      la: '“Da panem puero.” Haec Radoaldo fabro ad Portam Auream canta. Quaere quis fuerit puer.',
      en: '“Give the boy his bread.” Sing that to Radoald, the smith by the Golden Gate. Ask him who the boy was.',
      gives: 'forge-bread',
    },
    {
      ask: 'Whose name is carved on the spindle?',
      la: 'Gisa, avia nostra. Nomen suum in verticillo scripsit, ne soror eum tolleret.',
      en: 'Gisa, our grandmother. She scratched her name on it to keep her sister from taking it.',
      next: [{
        ask: 'Did it work?',
        la: 'Minime. Ab illa sorore eum accepimus.',
        en: 'Hardly. We inherited it from the sister.',
      }],
    },
    {
      ask: 'What if a thread breaks?',
      la: 'Utrumque caput inter digitos volvo. Ubi iunxi, nemo scit.',
      en: 'I roll both ends between my fingers. Nobody knows where I joined them.',
      next: [{
        ask: 'Even Paula?',
        la: 'Paula scit. Sed et ego scio ubi ipsa erravit.',
        en: 'Paula knows. But I know where she went wrong too.',
      }],
    },
  ],
};

import type { Tales } from './types';

// The wedding pear and the neighbours who kept it alive are imagined.
// The widow's scrap is the same Psalm 145:9 preserved in benevento/lore.ts.
// Directions follow the roads in sites.ts and the yards in farmsteads.ts.
export const households: Tales = {
  'triggioPot.0': [
    {ask:'Where do you sleep?', la:'Sub tegulis, omnes in uno cubiculo. In altero malva crescit.',
      en:'All of us in the one room with a roof. I grow mallows in the other.',
      next:[{ask:'And when it rains?', la:'Ollam sub tecto pono. Heri filius meus in eam incidit.',
        en:'I put a pot under the drip. Last night my son stepped in it.'}]},
    {ask:'Who else lives here?', la:'Felix figulus ad bivium habitat. Inde usque ad theatrum duos tantum focos vidi.',
      en:'Felix the potter lives down at the fork. Between there and the theatre I’ve only seen two fires.'},
  ],
  'triggioRoof.0': [
    {ask:'Will any tile do?', la:'Curvum volo, quo duas tegulas iungam. Vides hanc rimam?',
      en:'I need a curved one to cover the join between two flat ones. See that crack?',
      next:[{ask:'How can you tell in this light?',la:'Percute. Audis? Fissa non cantat.',
        en:'Tap it. Hear that? A cracked tile won’t sing.'}]},
    {ask:'Who keeps this way clear?',la:'Nos ipsi. Si lapides relinquo, asinus cum vasis transire non potest.',
      en:'We do. If I leave stones in the lane, my donkey can’t get through with the pots.'},
  ],
  agricola: [
    {
      ask: 'How do you choose seed?',
      la: 'Dum messis adhuc stat, optimas spicas filo rubro ligo.',
      en: 'While the crop is still standing, I tie red thread round the best ears.',
      next: [{
        ask: 'Why red?',
        la: 'Ut filius meus eas videat. Semel totum semen ad molam tulit.',
        en: 'So my son can see them. Once he took all our seed to the mill.',
      }],
    },
    {
      ask: 'Will you plough today?',
      la: 'Vide calceum meum. Si alterum passum facio, in luto remanebit.',
      en: 'Look at my shoe. One more step and the mud can have it.',
    },
  ],
  aldius: [
    {
      ask: 'Who settles the rent?',
      la: 'Gastaldius venit cum modio suo. Ego meum iuxta pono.',
      en: 'The steward brings his grain measure. I put mine beside it.',
      next: [{
        ask: 'Do they agree?',
        la: 'In meo semper plus remanet. Vicinum voco, ut videat.',
        en: 'There’s always some left in mine. I call a neighbour over to see.',
      }],
    },
    {
      ask: 'Who minds your pigs?',
      la: 'Frater meus. Si unum porcum perdiderit, inter nos de pretio convenit.',
      en: 'My brother. We agreed what a pig was worth before I let him take them.',
    },
  ],
  rustica: [
    {
      ask: 'What will you take for eggs?',
      la: 'Pro sex ovis pugillum salis. Si vas meum reddis, septem tibi do.',
      en: 'A handful of salt for six eggs. Bring back my pot and you can have seven.',
      next: [{
        ask: 'What happened to the pot?',
        la: 'Pistor caseum emit. Ollam quoque emit, ut videtur.',
        en: 'The baker bought my cheese. It seems he bought the pot as well.',
      }],
    },
    {
      ask: 'How do the eggs survive the road?',
      la: 'Singula lana involvo. Ova mea mollius iter faciunt quam ego.',
      en: 'I wrap each one in wool. My eggs travel in greater comfort than I do.',
    },
  ],
  servus: [
    {
      ask: 'What do you listen for?',
      la: 'Vocem Neapolitanam. Omnes qui inde veniunt de patre meo interrogo.',
      en: 'A voice from Naples. I ask everyone who comes from there about my father.',
      next: [{
        ask: 'What shall I ask for?',
        la: 'Martinum qui retia sarcit. Dic ei filium adhuc vivere.',
        en: 'Martinus, who mends nets. Tell him his son is still alive.',
      }],
    },
    {
      ask: 'Do you have a trade?',
      la: 'Retia sarcio. Pater me oculis clausis nodos facere docuit.',
      en: 'I mend nets. My father taught me to tie the knots with my eyes shut.',
    },
  ],
  mulier: [
    {
      ask: 'Is there a good well?',
      la: 'Duas hydrias implevi. In una iam totus limus in fundo sedet.',
      en: 'I filled two jars. The silt has settled to the bottom in one already.',
      next: [{
        ask: 'And the other?',
        la: 'Filius meus manum immisit. Pisces quaerit.',
        en: 'My son put his hand in. He’s looking for fish.',
      }],
    },
    {
      ask: 'Where did you grow up?',
      la: 'Ad theatrum. Mater pelles in sole inter columnas tendebat.',
      en: 'By the theatre. Mother stretched hides out in the sun between the columns.',
    },
  ],
  anus: [
    {
      ask: 'What do you remember of the siege?',
      la: 'Silentium molarum. Audiebam murem in arca granum rodere.',
      en: 'How quiet the mills were. I could hear a mouse gnawing a grain in the chest.',
      next: [{
        ask: 'How did you know it was over?',
        la: 'Primum mulierem audivi de pretio panis litigantem.',
        en: 'The first thing I heard was a woman quarrelling over the price of bread.',
      }],
    },
    {
      ask: 'Do you believe the walnut stories?',
      la: 'Die rideo. Nocte cum sorore mea illac transeo.',
      en: 'By day I laugh. At night I take my sister with me when I go that way.',
    },
  ],
  puer: [
    {
      ask: 'Where do you play?',
      la: 'In theatro. Si subtus clamo, alius puer mihi respondet.',
      en: 'At the theatre. When I shout under the seats another boy answers me.',
      next: [{
        ask: 'Have you seen him?',
        la: 'Numquam. Sed omnia verba mea novit, etiam Graeca.',
        en: 'Never. But he knows every word I know. Even the Greek ones.',
      }],
    },
    {
      ask: 'What have you got in your fist?',
      la: 'Quattuor talos. Tres meos, unum quem fratri reddere debeo.',
      en: 'Four knucklebones. Three are mine. I owe my brother the other one.',
    },
  ],
  puella: [
    {
      ask: 'Can you write your name?',
      la: 'Primam litteram scio. In testa scribo, carbone.',
      en: 'I know the first letter. I write it on a potsherd with charcoal.',
      next: [{
        ask: 'May I see?',
        la: 'Iam lavi. Cras eadem testa mihi erit tabula.',
        en: 'I’ve washed it off already. Tomorrow that same piece will be my writing tablet.',
      }],
    },
    {
      ask: 'What are you making?',
      la: 'Filum crassum. Avia ex eo funiculum sacculo meo faciet.',
      en: 'Thick thread. Grandmother will make a drawstring for my purse out of it.',
    },
  ],

  'vidua.0': [
    {
      needs: 'pear-hearth',
      ask: 'Leo warms the pears in the ashes.',
      la: 'Et maritus meus sic faciebat. Viginti anni sunt. Nunc scio ubi pirus mea floreat.',
      en: 'My husband did that too. Twenty years gone. Now I know where my pear tree blooms.',
      next: [{
        ask: 'Shall I ask Ursus for a pear?',
        la: 'Surculum pete. Locum ante ostium habeo.',
        en: 'Ask him for a cutting. I have room by the door.',
      }],
    },
    {
      ask: 'What used to grow here?',
      la: 'Pirus. Die nuptiarum nostrarum eam plantavimus. Una nocte ventus eam fregit.',
      en: 'A pear tree. We planted it on our wedding day. The wind broke it in a single night.',
      next: [{
        ask: 'Did any of it survive?',
        la: 'Felix surculum tulit. Quaere eum in via Appia, prope porticus.',
        en: 'Felix took a cutting. Look for him on the Appian Way by the old galleries.',
        gives: 'pear-cutting',
      }],
    },
    {
      ask: 'Who wrote the words over your door?',
      la: 'Diaconus scripsit. Ego elegi versum. Legisne etiam «advenas»?',
      en: 'The deacon wrote them. I chose the verse. Did you see the word for strangers too?',
    },
  ],
  'farm-appia.0': [
    {
      needs: 'pear-cutting',
      ask: 'Did the widow’s cutting take?',
      la: 'Ursus eam pirum servavit. Pomarium eius ad laevam est, si via Latina ex urbe exis.',
      en: 'Ursus saved that tree. Take the Via Latina out of town. His orchard is on the left.',
      next: [{
        ask: 'How will he know which tree?',
        la: 'Dic ei «pes felis». Sic eam vocabat vidua.',
        en: 'Say “Cat’s Paw”. That was the widow’s name for it.',
        gives: 'pear-name',
      }],
    },
    {
      ask: 'What goes on the cart?',
      la: 'Caules ad forum. In reditu stercus de stabulo hospitii.',
      en: 'Cabbages for the Forum. On the way home, dung from the inn’s stable.',
      next: [{
        ask: 'Both in the same cart?',
        la: 'Propterea duos habeo corbes!',
        en: 'That’s why I have two baskets!',
      }],
    },
    {
      ask: 'Do you go into the galleries?',
      la: 'Semel intravi, capram quaerens. Illa me foris exspectabat.',
      en: 'Once, looking for a goat. She was waiting outside for me.',
    },
  ],
  'farm-latina.0': [
    {
      needs: 'pear-name',
      ask: 'Does Cat’s Paw still bear?',
      la: 'Surculum piro silvestri inserui. Leo, extra portam Rufinam, prima pira accepit.',
      en: 'I grafted it onto a wild pear. Leo, out beyond Porta Rufina, got the first fruit.',
      gives: 'pear-fruit',
      next: [{
        ask: 'Why did Leo get the first pears?',
        la: 'Ipse arborem silvestrem de colle attulit, radicibus in pallio involutis.',
        en: 'He brought the wild tree down from the hill, its roots wrapped in his cloak.',
      }],
    },
    {
      ask: 'Why leave fruit on the branches?',
      la: 'Unum pomum turdis relinquo. Ipsi plura sibi sumunt.',
      en: 'I leave one apple for the thrushes. They help themselves to a few more.',
    },
    {
      ask: 'What keeps through winter?',
      la: 'Pira dura. In palea singula pono, ne alterum alterum tangat.',
      en: 'Hard pears. I lay them in straw so no two touch.',
      next: [{
        ask: 'Does that matter?',
        la: 'Unum putridum satis est, si simul iacent.',
        en: 'One rotten pear is enough when they lie together.',
      }],
    },
  ],
  'farm-rufina.0': [
    {
      needs:'ox-seen',
      ask:'The left bowl by the stone ox is empty.',
      la:'Ergo venit. Pater meus claudum bovem habebat. Cum puer essem, me quoque misit ut hordeum tollerem. Nunc filius meus vadit.',
      en:'So he went. My father had a lame ox. When I was small he sent me to fetch the barley too. Now it’s my boy who goes.',
      next:[{
        ask:'What does he do with it?',
        la:'Bovi dat, e manu sua. Dum edit, nomen in aurem dicit. Quod nomen sit, ne me quidem interrogabis.',
        en:'Feeds it to the ox from his palm. While it eats, he whispers a name into its ear. Don’t ask me whose.',
      }],
    },
    {
      ask:'Why is there barley in your sleeve?',
      la:'Bos meus minor claudicat. In silva inter meridiem et occidentem tugurium est. Duas ibi pateras implevi. Vide, quaeso, an sinistra vacua sit.',
      en:'My younger ox has gone lame. There’s a shed in the wood southwest of here. I filled two bowls there. If you pass that way, see if the left one is empty.',
      gives:'ox-hut',
    },
    {
      needs: 'pear-fruit',
      ask: 'What did the first pears taste like?',
      la: 'Dura ut lapides. Sub cinere calido dulcia fiunt ut mel. Dic hoc viduae.',
      en: 'Hard as stones. Under warm ashes they turn sweet as honey. Tell the widow at Domus Viduae.',
      gives: 'pear-hearth',
      next: [{
        ask: 'Why call them Cat’s Paw?',
        la: 'Quattuor maculas habent, quasi vestigium in nive.',
        en: 'Four little spots together, like a paw print in snow.',
      }],
    },
    {
      ask: 'What are you growing?',
      la: 'Porros. Filius meus eos per ordinem ponit, gallinae per totum hortum.',
      en: 'Leeks. My son sets them out in rows. The hens set them out all over the garden.',
      next: [{
        ask: 'And who puts them back?',
        la: 'Quem putas? Manus meas vide.',
        en: 'Who do you think? Look at my hands.',
      }],
    },
    {
      ask: 'Does the road flood?',
      la: 'Cum Sabatus crescit, ad vadum haereo. Hic supra etiam tunc sicci sumus.',
      en: 'When the Sabato rises I get stuck at the ford. Up here we stay dry even then.',
    },
  ],
};

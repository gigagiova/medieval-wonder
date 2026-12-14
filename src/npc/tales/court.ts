import type { Tales } from './types';

// Paul the Deacon, Historia Langobardorum V.8, V.29, VI.2, and the law
// and material culture notes in PEOPLE.md. The runner and her family are
// invented. Each witness remembers only their own part of the siege story.
export const court: Tales = {
  // The grant and family are fictional. The obligation to leave the
  // street public beneath a pontile is from Rotili (see TRESCENE.md).
  'tresceneWell.0': [
    {ask:'Who owns the room over the lane?',
     la:'Frater meus. Dux illi super viam aedificare concessit. Nunc et viam sibi vindicat.',
     en:'My brother. The duke let him build over the lane. Now he thinks the lane is his as well.',
     next:[{ask:'What has he done?',la:'Heri funem nostrum incidit. Vera textrix vidit. Apud duas telas ad occidentem quaere eam.',
       en:'Yesterday he cut our line. Vera saw him. Go west to the two weaving rooms and ask her.',gives:'trescene-line'}]},
    {ask:'Why is the stone so smooth?',la:'Hic mater mea urnam ponebat. Hic et ego. Manum tuam impone.',
     en:'My mother set her jug down here. So do I. Put your hand there.'},
    {ask:'Vera says the mule could barely breathe.',needs:'trescene-mule',
     la:'O me stultam. Dic ei ut funem altius tendat. Immo ego ipsa veniam.',
     en:'Oh, the poor beast. Tell her to hang it higher. Here, give me my jug. I’ll go myself.'},
  ],
  'tresceneLoom.0': [
    {ask:'What are those little clay bells?',la:'Pondera sunt. Fila tendunt. Si unum cecidit, statim audio.',
     en:'Weights. They keep the threads taut. I can hear when one falls.'},
    {ask:'Does the court buy your cloth?',la:'Emunt. Cum autem pretium peto, cras me redire iubent.',
     en:'They do. And every time I go for my money they tell me to come back tomorrow.'},
    {ask:'Why did Gisa’s brother cut the line?',needs:'trescene-line',
     la:'Funis collo mulae haerebat. Ferrum petivi, sed ille iam funem inciderat.',
     en:'A mule had caught its neck in it. I went for a blade. He’d cut her loose by the time I got back.',
     next:[{ask:'Who put the line across the lane?',la:'Ego. Pannum siccabam. Vix spirabat mula. Dic hoc Gisae, quaeso.',
       en:'I did. I had cloth drying under the arch. The mule could barely breathe. Will you tell Gisa for me?',gives:'trescene-mule'}]},
  ],
  'aquaePorter.0': [
    { ask:'What did this place hold?',la:'Aquam. Romani eam per arcus ducebant, deinde per fistulas dividebant.',
      en:'Water. The Romans brought it over the arches and divided it among pipes.' },
    { ask:'Who keeps watch above?',la:'Sigo. Quaere ab eo cur lapidem in sinu teneat.',
      en:'Sigo. Ask him why he carries a stone in his tunic.',gives:'wall-stone' },
  ],
  'aquaeWatch.0': [
    { ask:'Which way to the gate?',la:'Sequere murum. Porta Summa prope est.',en:'Follow the wall. Porta Summa is close.' },
    { ask:'What can you hear up here?',la:'Sub pedibus meis aqua stillat. Nocte singulas guttas numero.',
      en:'Water dripping under my feet. At night I count the drops.' },
    { ask:'Why carry a stone?',needs:'wall-stone',la:'Testa est. Filius meus navem in ea pinxit. Videsne velum?',
      en:'It’s a potsherd. My son drew a ship on it. See the sail?' },
  ],
  'orchardKeeper.0': [
    { ask:'What is down there?',la:'Duae testudines. In sinistra pariete signum serpentis quaere.',
      en:'Two vaults. Take the left one and look for the serpent on the wall.' },
    { ask:'Where are the old waterworks?',la:'Iuxta portam Summam. Ibi milites nunc excubant.',
      en:'By Porta Summa. Soldiers stand watch there now.' },
  ],

  'aureaGuard.1': [
    {
      ask: 'Who kept this gate before you?',
      la: 'Avus meus, cum Constans nos obsideret. Semper dicebat se Lepori vitam debere.',
      en: 'My grandfather, when Constans besieged us. He always said he owed his life to the Hare.',
      next: [{
        ask: 'A hare?',
        la: 'Puella erat. Apud domum Audoini quaere Aionem. Is eam noverat.',
        en: 'A girl. Look for old Aio at Audoin’s house. He knew her.',
        gives: 'court-hare',
      }],
    },
    {
      ask: 'Can you read the arch?',
      la: 'TRAIANO. Huc usque litteras didici. Cetera, si vis, ipse lege.',
      en: 'TRAIANO. That’s as far as my letters go. The rest you can read for yourself.',
      next: [{
        ask: 'Where did his road go?',
        la: 'Brundisium usque. Ego ad primum miliarium et rursus domum.',
        en: 'All the way to Brindisi. I’ve been to the first milestone and home again.',
      }],
    },
    {
      ask: 'Gisulf says the Hare was Galla.',
      needs: 'court-galla',
      la: 'Galla pistricis filia? Avia mea! Claudicabat. Numquam eam currere vidi.',
      en: 'Galla, the baker’s daughter? My grandmother! She walked with a limp. I never saw her run.',
      next: [{
        ask: 'Who will you tell?',
        la: 'Filiae meae. Galla et ipsa vocatur. Iam me cursu vincit.',
        en: 'My little girl. Her name is Galla too. She can outrun me already.',
      }],
    },
  ],
  'audoin.0': [
    {
      ask: 'What did Audoin leave behind?',
      la: 'Tabulam sub lecto. Cum scribebat, cultrum a me petivit. Adhuc exspecto.',
      en: 'A little board under the bed. He borrowed my knife to scratch on it. I’m still waiting for it back.',
      next: [{
        ask: 'Was he afraid to speak?',
        la: 'De arbore palam loquebatur. De auro, etiam domi, submissa voce.',
        en: 'He spoke freely about the tree. About the gold, he lowered his voice even at home.',
      }],
    },
    {
      ask: 'Why keep the boy here?',
      la: 'Me domum ducit, cum nebula cadit. Ipse putat se mihi discipulum esse.',
      en: 'He leads me home when the mist comes down. He thinks he’s here to learn from me.',
    },
    {
      ask: 'The gate guard asked about the Hare.',
      needs: 'court-hare',
      la: 'Audivi Sesualdum clamantem regem adesse. Puella iam per lutum ad curtem currebat.',
      en: 'I heard Sesuald shout that the king was near. That girl was already racing through the mud to the court.',
      next: [{
        ask: 'Did she reach the duke?',
        la: 'Prima omnium! Quaere a Gisulfo quid pater eius de illa puella narrare soleret.',
        en: 'Before any of us! Ask Gisulf what his father used to say about the girl who ran.',
        gives: 'court-runner',
      }],
    },
  ],
  'gisulf.0': [
    {
      ask: 'Who sits in judgment here?',
      la: 'Ego. Hodie duo fratres de termino litigant. Uterque patrem testem vocat.',
      en: 'I do. Today two brothers dispute a boundary. Both call their father as witness.',
      next: [{
        ask: 'What does their father say?',
        la: 'Decem annos in sepulcro iacet. Cras cum fratribus agrum ipsum videbo.',
        en: 'He’s been in his grave ten years. Tomorrow I’ll walk the field with them myself.',
      }],
    },
    {
      ask: 'Where did your mother pray?',
      la: 'Ad Sanctum Petrum extra muros. Ibi mater mea ancillas Dei congregavit.',
      en: 'At Saint Peter’s beyond the walls. My mother gathered the sisters there.',
      next: [{
        ask: 'Do you still go there?',
        la: 'Cum filium meum duco. Vult scire ubi avia sua genua flectebat.',
        en: 'I take my son. He wants to know just where his grandmother knelt.',
      }],
    },
    {
      ask: 'Aio remembers a girl who ran here.',
      needs: 'court-runner',
      la: 'Gallam dicis, pistricis filiam. Pater meus dicebat eam bis nuntium tulisse.',
      en: 'You mean Galla, the baker’s daughter. My father said she carried the news twice.',
      next: [{
        ask: 'Why twice?',
        la: 'Romualdus prae gaudio iterum audire voluit. Dic hoc Ansprando ad Portam Auream.',
        en: 'Romuald was so happy he asked to hear it again. Tell Ansprand at the Golden Gate.',
        gives: 'court-galla',
      }],
    },
  ],
  gasindus: [
    {
      ask: 'What does the duke pay you?',
      la: 'Panem ad mensam suam, hordeum equo. Equus meus plus quam ego consumit.',
      en: 'Bread at his table, barley for my horse. The horse eats better than I do.',
      next: [{
        ask: 'Would you trade places?',
        la: 'Hac nocte libenter. Ille sub tecto dormit.',
        en: 'Tonight, gladly. He sleeps under a roof.',
      }],
    },
    {
      ask: 'Why wear your father’s belt?',
      la: 'Cum parvus essem, laminas digito numerabam. Nunc filius meus idem facit.',
      en: 'As a boy I counted the plates with my finger. Now my son does it.',
    },
  ],
  gastaldius: [
    {
      ask: 'Which sacks do you open first?',
      la: 'Quos mulus in flumine mersit. Frumentum humidum totum horreum corrumpit.',
      en: 'The ones the mule dipped in the river. Wet grain spoils a whole granary.',
      next: [{
        ask: 'Can you save it?',
        la: 'In sole expandam. Si solem videro.',
        en: 'I’ll spread it in the sun. If I ever see the sun.',
      }],
    },
    {
      ask: 'Is a full sack a full measure?',
      la: 'Saccum tuum imple. Ego modio meo metiar. Tum videbimus.',
      en: 'You fill your sack. I’ll measure it out with my own grain measure. Then we’ll see.',
    },
  ],
  sculdahis: [
    {
      ask: 'What brings people to your door?',
      la: 'Heri duo viri eundem porcum repetebant. Ambo iurare parati erant.',
      en: 'Yesterday two men claimed the same pig. Both were ready to swear an oath.',
      next: [{
        ask: 'How did you decide?',
        la: 'Iussi eos manus super Evangelium ponere. Alter manum retraxit.',
        en: 'I had them lay their hands on the Gospel. One took his hand away.',
      }],
    },
    {
      ask: 'What if they call a woman a witch?',
      la: 'Legem Rothari eis lego. Nemo eam quasi mascam occidat. Saepe bis legere oportet.',
      en: 'I read them Rothari’s law. No one may kill her as a witch. Often I have to read it twice.',
    },
  ],
  arimannus: [
    {
      ask: 'How do you know who is coming?',
      la: 'In hac nebula? Rota plaustri Marci ad singulos gyros clamat.',
      en: 'In this fog? Marcus has a cart wheel that cries out with every turn.',
      next: [{
        ask: 'And if he greases it?',
        la: 'Iam tres annos hoc promittit.',
        en: 'He’s been promising to do that for three years.',
      }],
    },
    {
      ask: 'Which road do the pilgrims take?',
      la: 'Per Portam Auream ad Garganum pergunt. Multi nudis pedibus redeunt.',
      en: 'They go out through the Golden Gate towards Gargano. Plenty come back barefoot.',
    },
  ],
  langobarda: [
    {
      ask: 'What was your morning-gift?',
      la: 'Duae arbores oleae iuxta viam. Mane post nuptias maritus me illuc duxit.',
      en: 'Two olive trees by the road. My husband led me there the morning after our wedding.',
      next: [{
        ask: 'Do they bear well?',
        la: 'Altera multum olei dat. Sub altera liberi mei dormiunt.',
        en: 'One gives plenty of oil. My children sleep under the other.',
      }],
    },
    {
      ask: 'Who taught you about the viper?',
      la: 'Mater mea. Soror mea aliter narrat. Iunior est, ante finem semper dormiebat.',
      en: 'My mother. My sister tells it differently. She’s younger and always fell asleep before the end.',
    },
  ],
  senexLangobardus: [
    {
      ask: 'What was the town like in the siege?',
      la: 'Tam quieta erat ut aquam audires in situlam cadentem.',
      en: 'So quiet you could hear water dripping into a bucket.',
      next: [{
        ask: 'What broke the silence?',
        la: 'Vox Sesualdi sub muro. Clamavit Grimoaldum regem iam prope esse.',
        en: 'Sesuald’s voice below the wall. He shouted that King Grimoald was close.',
      }],
    },
    {
      ask: 'Where would I find Audoin’s house?',
      la: 'Prope curtem. Quaere Aionem senem cum puero. Eos simul invenies.',
      en: 'Near the court. Look for old Aio with a boy. You’ll find them together.',
    },
  ],
  bulgarus: [
    {
      ask: 'Which horse would you keep?',
      la: 'Equam illam parvam de Sepino. Omnes lapides viae novit.',
      en: 'The little mare from Sepino. She knows every stone of the road.',
      next: [{
        ask: 'What is her price?',
        la: 'Uxori meae promisi me eam domum reducturum. Visne mulam emere?',
        en: 'I promised my wife I’d bring her home. Could I interest you in a mule?',
      }],
    },
    {
      ask: 'Do you speak Latin at home?',
      la: 'Cum uxore mea, ita. Filiis lingua mea loquor ut cum patre meo loqui possint.',
      en: 'With my wife, yes. I speak to the boys in my own tongue so they can talk to my father.',
    },
  ],
};

// What the townsfolk say. Monks speak Church Latin; laymen the Latin of the
// Lombard charters, half-way to Italian, salted with Lombard law words
// (fara, gahagium, mundoald, guidrigild, arimannus, gastaldius). Each line
// has an English gloss. Some lines point at the library's hidden press and
// at the crypt outside the north postern.

export interface Line { la: string; en: string; bless?: boolean }
export type Speaker = 'monk' | 'peasant' | 'woman' | 'soldier';

export const NAMES: Record<Speaker, string[]> = {
  monk: ['Frater Ambrosius', 'Frater Anselmus', 'Frater Petronax', 'Frater Theodorus', 'Frater Benedictus', 'Frater Ursus'],
  peasant: ['Rodoald', 'Gisulf', 'Aldo', 'Lupo', 'Teuderad', 'Agipert', 'Ursus', 'Fridolin'],
  woman: ['Gaila', 'Ansa', 'Rotruda', 'Teudelinda', 'Gundiperga', 'Wallia', 'Adalberga', 'Ratperga'],
  soldier: ['Ratchis', 'Aistulf', 'Hildeprand', 'Arichis', 'Audoald', 'Romuald', 'Grimoald'],
};
export const TITLE: Record<Speaker, string> = { monk: 'monachus', peasant: 'rusticus', woman: 'mulier', soldier: 'arimannus' };

export const LINES: Record<Speaker, Line[]> = {
  monk: [
    { la: 'Pax tecum, peregrine. Nebula haec quadraginta dies non recessit.', en: 'Peace be with you, pilgrim. This fog has not lifted in forty days.' },
    { la: 'Benedicat te omnipotens Deus, Pater, et Filius, et Spiritus Sanctus.', en: 'May almighty God bless you: Father, Son and Holy Spirit.', bless: true },
    { la: 'In bibliotheca armarium est quod non recte stat. Pavimentum ante illud abrasum est… sed abbati ne dixeris.', en: 'One cupboard in the library leans to one side. Look at the grooves in the floor in front of it. Don’t tell the abbot I told you.' },
    { la: 'Extra muros porticus antiquae adhuc stant. Caute ambula: lapides cadunt.', en: 'Outside the walls, ancient galleries still stand. Walk carefully: stones fall.' },
    { la: 'Ut sanctus Benedictus monachis dixit, otiositas inimica est animae.', en: 'As Saint Benedict told his monks, idleness is the enemy of the soul.' },
    { la: 'Frater Theodorus libros Graecos describit. Dicit eos de auro faciendo loqui, et lucernam eius usque ad matutinum ardere.', en: 'Brother Theodore copies Greek books. Says they tell you how to make gold. His lamp burns till the first prayers of the morning.' },
    { la: 'Signum ad vesperas mox pulsabitur. Festina; nox venit.', en: 'The bell will soon ring for Vespers. Hurry; night is coming.' },
    { la: 'Deo gratias. Panem habemus, et lucernam, et silentium.', en: 'Thanks be to God. We have bread, and a lantern, and silence.' },
    { la: 'Dominus custodiat introitum tuum et exitum tuum.', en: 'The Lord keep your going in and your coming out.', bless: true },
  ],
  peasant: [
    { la: 'Ave, domine. Ista nebula… porci mei in gahagio se perdunt.', en: 'Greetings, sir. This fog… my pigs get lost in the fenced wood.' },
    { la: 'Gastaldius iterum tertiam partem de vino volet. Unde dabo?', en: 'The duke’s steward will be back for his third of the wine. Where am I to find it?' },
    { la: 'Noli exire foras portam de nocte. In sepulcra antiqua lumina ambulant.', en: 'Don’t go out of the gate at night. Lights walk among the old tombs.' },
    { la: 'De fara Rodoaldi sum. Venimus cum rege Alboin, dicunt avii nostri.', en: 'I’m one of Rodoald’s clan. Our grandfathers say we came here with King Alboin.' },
    { la: 'Monachi cellarium plenum habent. Et aliquid aliud subtus ecclesia…', en: 'The monks have a full cellar. And something else under the church…' },
    { la: 'Ligna porto ad furnum. Sine ligna, nec panis.', en: 'I’m taking wood to the oven. No wood, no bread.' },
    { la: 'Thermas Romanorum? Ibi modo solo ranae lavant.', en: 'The Romans’ baths? Only frogs bathe there now.' },
    { la: 'Frater cum lucerna in bibliotheca intravit, et non exivit. Per fidem meam!', en: 'I saw a monk go into the library with a lantern. I swear I never saw him come out.' },
  ],
  woman: [
    { la: 'Salve. Aqua de puteo hodie turbida est. Malum signum.', en: 'Greetings. The well water is cloudy today. A bad sign.' },
    { la: 'Filius meus in palatio gastaldio servit. Dicit ibi frigus esse etiam ad focum.', en: 'My son works for the duke’s steward. He says it’s cold in the palace even beside the fire.' },
    { la: 'Tota nocte lanam filo. Ad Pascha tunicas novas habebimus.', en: 'I spin wool all night. By Easter we’ll have new tunics.' },
    { la: 'Mundoaldus meus me Gisulfo promisit. Fratres mei aderant. Audierunt eum.', en: 'My guardian has promised me to Gisulf in marriage. My brothers were there. They heard him.' },
    { la: 'Iuxta posticum septentrionale cella antiqua est. Mater mea dicebat: sancti ibi sub terra.', en: 'There’s an old cell by the little north gate. Mother used to say there were saints buried underneath.' },
    { la: 'Deus te salvet. Et cave canes in vico.', en: 'God keep you. And mind the dogs in the lane.' },
    { la: 'Monachi in bibliotheca nocte susurrant. Et armarium moventur, audivi.', en: 'The monks whisper in the library at night. I hear the cupboards move too.' },
  ],
  soldier: [
    { la: 'Sta! Quis es tu? …Peregrinus. Bene, transi.', en: 'Halt! Who are you? …A pilgrim. Fine, go through.' },
    { la: 'Arimannus sum domni Gisulfi ducis. Lanceam habeo et scutum, et caballum — quando non claudicat.', en: 'I’m a free man. I fight for Duke Gisulf. I have a spear, a shield and a horse. When he isn’t lame.' },
    { la: 'Gastaldius dormit. Nemo in palatio intrat sine verbo eius.', en: 'The duke’s steward is asleep. No one gets into the palace without his leave.' },
    { la: 'Ad Ravennam ibimus contra Graecos, dicunt. Melius quam hic in nebula stare.', en: 'We’ll march on Ravenna against the Greeks, they say. Better than standing here in the fog.' },
    { la: 'Spatha ista fuit avi mei. Nomen eius tibi non dico.', en: 'This sword was my grandfather’s. I won’t tell you what he called it.' },
    { la: 'Si furaveris, guidrigild conponis. Si non habes, manum perdis. Sic edictum Rothari.', en: 'Steal and you owe the owner payment. If you can’t pay, you lose a hand. So says King Rothari’s law.' },
    { la: 'Noctu porta clauditur. Si foris es, in sepulcra dormis.', en: 'At night the gate is shut. If you’re outside, you sleep among the tombs.' },
  ],
};

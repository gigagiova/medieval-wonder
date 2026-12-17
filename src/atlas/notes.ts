import type { Feature, Plan } from './plan';

const docs = 'https://github.com/gigagiova/medieval-wonder/blob/main/docs/benevento/';
function source(key: string, label = 'Reconstruction notes') {
  return '<a href="' + docs + key + '.md" target="_blank" rel="noopener">' + label + '</a>';
}
const fig =
  '<a href="https://journals.openedition.org/medievalista/docannexe/image/6340/img-1.jpg" target="_blank" rel="noopener">Palomba, fig. 1</a>';
const study =
  '<a href="https://journals.openedition.org/medievalista/6340?lang=en" target="_blank" rel="noopener">Palomba (2023), §§ 4–7</a>';
export const sources = `
<p>The city in the time of Duke Gisulf I, before Arechis II enclosed the western quarter in 774.</p>
<p>Select a place, a roof or a road. The pin tool marks any point for feedback. Use the index to reach the outlying bridges, farmsteads and burial grounds.</p>
<details open><summary>What the marks mean</summary>
<p>Terracotta roofs mark buildings in use. Broken lines follow abandoned walls. A red corner in an open court marks a single room brought back into use. Landmark drawings mark locations and grow independently of the scale. Small groves illustrate the countryside.</p>
<p>Lengths and areas describe the model. Heights come from modern bare earth, before game terraces. The x and z coordinates give metres east and south of the game origin.</p>
</details>
<details><summary>Cellarulo · From Maleventum to the potters</summary>
<p><a href="#id=cellarulo">Explore the terrace between the rivers</a>. Archaeologists found workshops here and traces of earlier settlement up on the hill. The extent of Samnite Maleventum is uncertain. The old gate and a report of lengthwise streets suggest a separate alignment here. The rows of ruins suggest where streets may once have run. Select a house or working court to see how it was inferred.</p>
<p>${source('CELLARULO','Finds and interpretation')}</p></details>
<details><summary>Votum and the river</summary>
<p><a href="#id=nux">The walnut</a> · <a href="#id=votum">Santa Maria del Voto</a></p>
<p>${source('VOTUM','Barbatus and the Janare')}</p></details>
<details><summary>A hidden offering</summary>
<p><a href="#id=tugurium">The woodland shed</a> · <a href="#id=redOx">The granite bull</a></p>
<p>${source('VOTUM','Accounts of the bull’s discovery')}</p></details>
<details><summary>Roman streets and the Lombard town</summary>
<p><a href="#axes">Roman street pattern</a> shows the main decumanus and parallel streets in red. Teal marks stretches along the direction of the cardines. Within the town the comparison follows the Appia. At Cellarulo the red line follows the surviving route towards Ponte Fratto.</p>
<p>${study} follows the Appia across the earlier town and places the later extension west of it. Giampaola and Simon describe two decumani, cross streets and excavated pavement. Individual blocks remain uncertain.</p>
<p>${source('APPIA', 'Inner quarters')} · ${source('FABRIC', 'Courtyard blocks')} · ${source('TRIGGIO', 'Triggio')} · ${source('TRESCENE', 'Trescene')} · ${source('HISTORY', 'Historical record')}</p></details>
<details><summary>Buildings, roads and fieldwork</summary>
<p>The atlas reads the same building outlines, generated ruins, lane axes, gates and travel points as the game. It shows standing structures, yards and reconstructed uses together. Named interiors may share a site.</p>
<p>${source('PLAN-TRACE', 'Tracing the plan')} · ${source('OPEN-GROUND', 'Yards and gardens')} · ${source('MASONRY', 'Masonry')} · ${source('REGISTRATION', 'Scale and registration')}</p></details>
<small>Relief derived from Regione Campania, CTR 2020, sheet 432064, 5 m DTM, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. ${source('TERRAIN', 'Survey details')}. Geography © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, ODbL 1.0.</small>
<div class="list"><a href="../survey.html">Terrain survey ↗</a> · <a href="../triggio.html">Western atlas ↗</a></div>`;
export function romanText(p: Plan) {
  const count = p.features.filter((f) => f.kind === 'branch').length;
  return `<p>Follow Corso Dante through Piazza Cardinale Pacca and along Corso Garibaldi. The game adapts this route to the gates, market and chapel.</p>
 <div class="stats"><div><b style="color:#095971">Blue dashes</b> Streets today</div><div><b style="color:#9c331c">Red</b> Playable routes</div></div>
 <p>The ${count} side streets keep the modern junctions along the Corso and bend around earlier house fronts and yards. Their survival in AD 700 is uncertain.</p>
 <label>Palomba’s Appia in purple<input type="checkbox" id="palomba"></label>
 <small>${fig} · ${source('APPIA', 'Method and discrepancies')}</small>`;
}
const sites: Record<string, [string, string, string?]> = {
  pontesNicola: ['Surviving crossing', 'The Via Traiana crosses the San Nicola here. Meomartini measured a 5.05 m arch. The tuff vault follows the Roman phases and omits the later brick widening. The upstream path and winter water level are inferred.', 'HISTORY'],
  portaPagana: ['Earlier gateway', 'A brick arch on stone corbels survives inside Torre Pagana. The plan follows the later tower footprint. The gate’s purpose, height and state in 700 are uncertain.', 'HISTORY'],
  sanctusMarcianus: ['Possible early chapel', 'San Marciano is known by 724. Earlier temple masonry may have belonged to Hercules. The chapel, its position on this bank and the painted sanctuary in 700 are conjectural.', 'HISTORY'],
  arenaBurials: ['Excavated reuse', 'Late Roman and early medieval graves occurred in groups in the amphitheatre area. The individual graves and the visitor are imagined.', 'HISTORY'],
  bishopBurials: ['Later testimony', 'Barbatus died in 682. A later account records the discovery of his burial under an altar in 1124. The memorial here is an interpretation.', 'HISTORY'],
  theatrum: [
    'Surviving monument',
    'The Roman theatre stood outside the earlier circuit. Archaeology supports occupation of its arches. The broken seating, patched roofs and individual households show one possible stage of that reuse.',
    'TRIGGIO',
  ],
  amphitheatrum: [
    'Roman remains',
    'The arena supplied stone for later construction. Between the banks of stepped seats (cavea), gaps expose the walls that once supported the rows. A paved circuit follows the oval past the four vaulted entrances. The layout and lime kiln are reconstructed. The surviving height in 700 is unknown.',
    'WEST',
  ],
  casaCampi: [
    'Attested cemetery · reconstructed rooms',
    'Casa Campi is the modern name of the site. Lombard graves occupied a Roman brick building. An epitaph names Radichis, son of the gastald Ansfret. The vault, inscription setting and link to the baths are conjectural.',
  ],
  bagni: [
    'Conjectural rooms',
    'The northern vaults follow the mapped remains near Via Bagni. The basin, exposed heating floor and domestic reuse are possibilities for this district. A continuous bath plan extending to San Pietro is uncertain.',
  ],
  thermae: [
    'Inferred plan',
    'Meomartini places baths between San Lorenzo and Port’Arsa. The cold hall, hypocaust and octopus mosaic illustrate a possible complex. Across the lane at Casa Campi, a Lombard cemetery occupied an imperial brick building. Its connection to these baths is uncertain.',
  ],
  quadraginta: [
    'Surviving gallery',
    'One Roman gallery with side rooms supports a terrace against the slope. Climb the stairs beside the eastern portal to find the small church. Its presence in 700, the mosaic and the surviving spans are conjectural.',
    'PORTICUS',
  ],
  episcopium: [
    'Attested church',
    'Santa Maria was consecrated in 600. A modest nave, atrium and rooms for the bishop stand here before the later cathedral rebuilding.',
  ],
  'sancta-maria': [
    'Attested church',
    'The model shows an early basilica with reused columns. The arrangement of its aisles and altar is an interpretation.',
  ],
  bibliotheca: [
    'Conjectural interior',
    'The bishop’s books are housed beside the cathedral in this reconstruction. The chamber, collection and hidden texts are fictional.',
  ],
  iseum: [
    'Disputed location',
    'Obelisks and sculpture attest the cult of Isis. The sanctuary itself has yet to be located. Its placement beside the cathedral follows one proposed interpretation of the finds.',
  ],
  forum: [
    'Inferred location',
    'The market occupies the ruins of a Roman public space near the bishop’s precinct. Its temple, stalls and extent are conjectural.',
  ],
  curtis: [
    'Attested precinct',
    'The ducal court occupied the Piano di Corte area. The hall, hearth, stores and stables represent an earlier residence than Arechis II’s palace.',
    'TRESCENE',
  ],
  caballus: [
    'Inferred arrangement',
    'Fragments of an equestrian monument were found at Piano di Corte. The double-domed church is modelled by analogy with Sant’Ilario. Its date is uncertain.',
  ],
  sanctusHilarius: [
    'Surviving church',
    'The two domes in line distinguish Sant’Ilario beside the Via Traiana. Its masonry suggests the late seventh or early eighth century. The furnishings and cemetery in use are reconstructed.',
  ],
  sanctusPetrus: [
    'Attested community',
    'Paul the Deacon records Theuderada’s foundation for women outside the city. The cloister, sleeping cells and exact position beyond the Sabato are hypothetical.',
  ],
  sanctusModestus: [
    'Date uncertain',
    'The game anticipates a later documented monastery here. The colonnaded lower level and reused bath rooms interpret a possible Roman predecessor.',
    'SAN-MODESTO',
  ],
  triggioBurials: [
    'Conjectural chamber',
    'The game places graves under a church in Triggio. The descent and underground room are a reconstruction for exploration.',
    'UNDERGROUND-RESEARCH',
  ],
  paccaBurials: [
    'Burial precinct',
    'Archaeology records several periods of burial at Piazza Pacca. The game connects a reconstructed burial court to San Pietro by an open path.',
    'PIAZZA-PACCA',
  ],
  necropolis: [
    'Inferred extent',
    'The burial ground outside Porta Rufina evokes Lombard graves and their markers. Each grave and its furnishings are illustrative.',
  ],
  nux: [
    'Later tradition',
    'The Vita Barbati names Votum and a sacred tree near the walls. The walnut, the Ripa delle Janare and the chapel belong to later traditions. The priest, Ermena and their shared lamp story are imagined.',
    'VOTUM',
  ],
  votum: [
    'Conjectural oratory',
    'Santa Maria del Voto is remembered as a chapel at the site of the tree. Its date, precise location, painted apse and use by local families in 700 are conjectural.',
    'VOTUM',
  ],
  tugurium: [
    'Imagined shelter',
    'A timber shed southwest of Leo’s farm hides a stone bull. One account places the find on the road to Maccabei. The precise spot is unknown.',
    'VOTUM',
  ],
  redOx: [
    'Disputed findspot',
    'The red granite bull now stands at San Lorenzo. Accounts differ on where it was found. Its traditional name, Bue Apis, and a link to worship here are uncertain.',
    'VOTUM',
  ],
  molendinum: [
    'Conjectural use',
    'The mill and its access path suggest how a household might have used the river. The placement predates firm evidence for mills here.',
  ],
  turrisCatenae: [
    'Surviving structure',
    'Torre della Catena stood near the river approach, theatre and arena. Its upper rooms and appearance in 700 are reconstructed.',
  ],
  pontesLeprosus: [
    'Historic crossing',
    'The Appia crossed the Sabato here. The game uses the measured axis and Meomartini’s account to reconstruct five bays before the modern repairs.',
  ],
  pontesOnuphrii: [
    'Historic crossing',
    'The bridge below Porta Gloriosa crosses the Calore near today’s Ponte Vanvitelli. The spans, parapet and winter water level are inferred.',
  ],
  cellarulo: ['Ancient settlement, proposed plan',
    'Between the Sabato and Calore, excavations at Cellarulo revealed Roman kilns and workshops. One interpretation places earlier Maleventum here. Pre-Roman finds elsewhere on the hill leave the extent of the Samnite settlement open. The gateway, rooms and small finds form an imagined walk.', 'CELLARULO'],
  pottersWay: ['Inferred track','A dirt path leads from the Appia towards Ponte Fratto. Its bends and use in 700 are conjectural.', 'CELLARULO'],
  cellTower: ['Reported tower','A site account describes a rectangular tower at a gate. The courses here imagine what a traveller might have seen. The limestone cannot tell us who first laid it.', 'CELLARULO'],
  cellSill: ['Conjectural remains','The short return across from the tower suggests the other side of a gateway. Its width and position are unknown.', 'CELLARULO'],
  cellYard: ['Illustrative household','An older domestic courtyard survives as low footings. The hearth and spinning whorl evoke household work. This particular house is conjectural.', 'CELLARULO'],
  cellShelter: ['Imagined reuse','A traveller has roofed one room of the ruined courtyard with old tiles. The shelter suggests temporary use and is not evidence of continuous occupation.', 'CELLARULO'],
  cellKiln: ['Attested craft','Pottery production is documented at Cellarulo. The cutaway kiln, workshop plan and failed firing are reconstructed.', 'CELLARULO'],
  fratto: [
    'Roman crossing',
    'Ponte Fratto crosses the Calore beyond Cellarulo. The game depicts the great bridge before its collapse. This is a separate crossing from Ponte Leproso.',
  ],
  hortusSophiae: [
    'Conjectural precinct',
    'The ducal orchard occupies the later Santa Sofia area. The fortified hall, watch room and underground cistern are proposed scenery.',
    'CISTERNA',
  ],
  cisterna: [
    'Conjectural interior',
    'Stairs from the orchard court lead to the water chamber. Evidence for a fortified house over a cistern on this parcel in 700 is lacking.',
    'CISTERNA',
  ],
  'sancta-sophia': [
    'Later church site',
    'Arechis II founded Santa Sofia after 758. This viewpoint shows the earlier orchard, before the church.',
    'CISTERNA',
  ],
  castellumAquae: [
    'Inferred reconstruction',
    'The water distributor stands against the eastern curtain. The twin vaults, watch fire and connection to the wall walk are reconstructed.',
    'CASTELLUM-AQUAE',
  ],
  trescene: [
    'Inferred quarter',
    'Near the ducal court, households and workshops reuse older masonry. Two upper rooms span public lanes. The exact boundaries of Trescene remain uncertain.',
    'TRESCENE',
  ],
  textrina: [
    'Conjectural workshop',
    'A wool worker occupies repaired rooms near the court. The location and household are invented.',
    'TRESCENE',
  ],
  triggio: [
    'Inferred quarter',
    'Roman blocks continue beyond the wall. Some families have roofed a room or two. Other frontages have disappeared under grass.',
    'TRIGGIO',
  ],
  'vicus-thermarum': [
    'Inferred route',
    'This game name marks the approach to the baths. The street and courts follow a proposed line through the ruins.',
    'TRIGGIO',
  ],
  aurea: [
    'Surviving arch',
    'Trajan’s arch of AD 114 became a gate in the city wall. The Via Traiana leads northeast from here.',
    'AUREA-ALIGNMENT',
  ],
  sacramenti: [
    'Surviving arch',
    'The stripped Roman arch serves as a gate beside the forum. The street descends outside the threshold towards the theatre.',
    'REGISTRATION',
  ],
  summa: [
    'Uncertain circuit',
    'The model follows the eastern tip of the supplied plan. The line of the enclosure before the tenth-century alterations remains uncertain.',
    'REGISTRATION',
  ],
  laurentii: [
    'Historic gateway',
    'The Appia entered the early enclosure here. The modern road meets the circuit farther northeast. Compare them in Street traces.',
    'APPIA',
  ],
  rufina: [
    'Inferred gate',
    'Pizzella’s plan, published in 1764, shows a round arch beside a taller building at the old gate. Its position and the roofed watch post imagined here for AD 700 are uncertain.',
  ],
  'gradus-muri': [
    'Inferred access',
    'The stair leads to the curtain walk. Individual stair positions, tower rooms and parapet heights are reconstructed.',
    'TOWERS',
  ],
  appia: [
    'Published interpretation',
    'The purple dashes transfer Palomba’s Figure 1 to game coordinates. They trace the likely urban Appia across the hill. The original line is about 20 metres wide at this scale.',
    'APPIA',
  ],
  platea: [
    'Game route',
    'The urban Appia follows Corso Dante, Piazza Cardinale Pacca and Corso Garibaldi, with adjustments at the gates, chapel and forum. The modern line is a guide to the historic route.',
    'APPIA',
  ],
  'via-appia': [
    'Historic approach',
    'The Appia crosses the Sabato and passes the amphitheatre. In the game its urban continuation is called Platea Publica Maior. Use Street traces to compare the two interpretations.',
    'APPIA',
  ],
  'via-traiana': [
    'Roman road',
    'The road from Trajan’s arch led towards Apulia and Brindisi. Past Sant’Ilario, the reconstructed route bends east along the terrace on the city side of the Calore. The precise bends are uncertain.',
  ],
  'via-ad-pontem-leprosum': [
    'Inferred route',
    'A single through route links the arch, theatre, baths and Appia. The exact sequence of bends is conjectural.',
    'TRIGGIO',
  ],
  circuit: [
    'Reconstructed circuit',
    'This version encloses about 32.46 hectares. The eastern end and several lost stretches remain uncertain. Compare mapped remains and the later western enclosure in Layers.',
    'REGISTRATION',
  ],
  extension: [
    'Later comparison',
    'Arechis II enlarged the circuit in 774. This line from Palomba’s Figure 3 shows the later boundary for comparison only.',
    'TRIGGIO',
  ],
};
const plots: Record<string, string> = {
  orto: 'Kitchen garden',
  hortulus: 'Enclosed garden',
  cortis: 'Household yard',
  ruina: 'Ruined plot',
  pratum: 'Meadow',
  vinea: 'Vineyard',
  pomarium: 'Orchard',
  calcaria: 'Lime working',
  casalinum: 'Former house plot',
  coemeterium: 'Burial ground',
  stabulum: 'Animal pen',
  area: 'Working yard',
};
const uses: Record<string, string> = {
  domusGraeca: 'A Greek-speaking household',
  fabricaAurea: 'A workshop by the arch',
  domusFabri: 'A smith’s house',
  horreumCurtis: 'A court storehouse',
  cellaVinaria: 'A wine cellar',
  domusSculdahis: 'An official’s household',
  domusVidua: 'A widow’s house',
  pistrinum: 'A bakery',
  oratoriumDomus: 'A house chapel',
  domusNotarii: 'A notary’s house',
  domusAudoini: 'A household hall',
  aurifices: 'A goldsmith’s workshop',
  hospitiumSummae: 'A lodging house',
  textrinum: 'A weaving room',
  medicus: 'A healer’s house',
  figulina: 'A pottery workshop',
  farm: 'A farmstead outside the walls',
};
export function describe(f?: Feature) {
  const info = (status: string, note: string, key = 'HISTORY', title = f?.title ?? 'Map pin') => ({
    title,
    status,
    note,
    ref: source(key),
  });
  if (!f)
    return info(
      'Field note',
      'Use this point to report a gap, a misplaced feature or a detail on the ground.',
      'TERRAIN',
    );
  const entry = sites[f.id] ?? sites[f.kind ?? ''];
  if (entry) return info(...entry);
  if (f.kind === 'synagoga')
    return info(
      'Hypothetical prayer room',
      'Evidence for a Jewish community in this period is uncertain. The household and its prayer room anticipate later documentation.',
      'JEWISH-PRESENCE',
    );
  if (f.kind === 'sanctusPetrusForum' || f.kind === 'dormitoriumPetri' || f.id === 'ad-sepulcra-sancti-petri')
    return info(
      'Benedictine community of San Pietro',
      'The urban community is documented from the eleventh century. Its earlier presence, dormitory and care of the Pacca graves are conjectural. The house beyond the Sabato is a separate foundation.',
      'PIAZZA-PACCA',
    );
  if (f.kind === 'triggioOratory' || f.id === 'ad-sepulcra')
    return info(
      'Conjectural church',
      'The oratory shelters a stair into the reconstructed graves. The exact structure and access route remain uncertain.',
      'UNDERGROUND-RESEARCH',
    );
  if (f.kind === 'reoccupied')
    return info(
      'Reconstructed house',
      'An older street parcel has been rebuilt under one roof. The frontage follows the adjoining lane. The height and occupation are inferred.',
      'FABRIC',
    );
  if (f.kind === 'bridge' || f.kind === 'trescene')
    return info(
      'Court quarter',
      f.kind === 'bridge'
        ? 'An upper room spans the lane. The public way continues beneath its vault.'
        : 'This building follows the traced plan near the ducal court. The combination of timber and reused masonry is interpretive.',
      'TRESCENE',
    );
  if (f.type === 'modern')
    return info(
      'Present-day comparison',
      'The OpenStreetMap centreline of ' +
        f.title +
        '. Modern names and exact street edges belong to the comparison layer only.',
      'APPIA',
    );
  if (f.kind === 'branch')
    return info(
      'Inferred street',
      'This passage borrows the alignment of a present-day street and meets existing lanes in the reconstructed town. The modern name identifies the reference only.',
      'APPIA',
    );
  if (uses[f.kind ?? ''])
    return info(
      'Conjectural use',
      uses[f.kind!] + ' occupies this site in the game. The household and its daily work are imagined.',
      'INTERIOR-ANALOGUES',
    );
  switch (f.type) {
    case 'house':
      return info(
        'Model footprint',
        'The outline follows the reconstructed building plan. Roof form, height and use are inferred.',
        'PLAN-TRACE',
      );
    case 'room':
      if (f.kind === 'villa') return info('Conjectural working farm',
        'Three ranges enclose an open yard. The rims of large storage jars rise above the silt. Villa Regina at Boscoreale provides a Campanian parallel for this arrangement. This farm and its position are inferred.', 'CELLARULO');
      if (f.kind === 'range') return info('Conjectural workshop',
        'Follow the low partition around the corner to find the front of a second bay. Roman kilns and workshops are recorded at Cellarulo. The layout, use and surviving height of this building are imagined.', 'CELLARULO');
      if(f.detail) return info('Conjectural remains', f.kind==='trace'
        ? 'The ends of a robbed room emerge from the turf. Reused stone and broken tiles suggest gradual salvage along the western approaches. This position is illustrative.'
        : 'An open courtyard and a surviving partition mark a roofless house. Roman activity is documented on the terrace, but this individual building and its location are conjectural.', 'WEST');
      return info(
        'Reconstructed remains',
        f.kind === 'roofless'
          ? 'An unroofed room in a surviving range. The shared walls and openings are inferred.'
          : f.kind === 'part roof'
            ? 'Part of one roof slope survives. The open walls suggest an older house abandoned in stages.'
            : f.kind === 'household'
              ? 'A family has put a roof back over an older room. A table and everyday vessels stand by the rear window. The household is conjectural.'
              : ['wool', 'stores', 'tack'].includes(f.kind!)
                ? 'The occupants have repaired an older room for ' + f.kind + '.'
                : 'A ruined building along the western approaches. The position is conjectural.',
        f.id.startsWith('ruin') ? 'WEST' : f.interior ? 'FABRIC' : 'OPEN-GROUND',
      );
    case 'court':
      if (f.id.startsWith('court-741')) return info('Reconstructed street frontage',
        'Adjoining plots share walls. Follow the side walls to see how each property faced a street, even where the entrance has been dismantled. The subdivision is hypothetical.', 'CELLARULO');
      return info(
        'Conjectural plot',
        f.kind === 'robbed'
          ? 'Most masonry has been taken for reuse. Short footings survive among weeds and young trees. The extent of salvage is conjectural.'
          : f.kind === 'breached'
            ? 'The street wall is gone. A rear room and the ends of the shared walls still suggest the older plot.'
            : f.kind === 'home'
              ? 'A family occupies the red-roofed room. The rest of the court remains open.'
              : 'This ruined court shares the alignment of its row. The gap in the frontage marks the door.',
        f.interior ? 'FABRIC' : 'TRIGGIO',
      );
    case 'plot':
      return info(
        'Inferred land use',
        'The traced plan leaves this ground open. The specific use follows the game’s reconstruction of household and working space.',
        'OPEN-GROUND',
        plots[f.title] ?? f.title,
      );
    case 'well':
      return info(
        'Reconstructed water point',
        'A well serves the open space between the houses. Its position and construction are conjectural.',
        'OPEN-GROUND',
      );
    case 'road':
      return info(
        'Inferred approach',
        'The model connects the surrounding countryside to the town. The name identifies a route in the game. Its exact bends and width are conjectural.',
      );
    case 'track':
    case 'gap':
      return info(
        'Inferred alignment',
        f.type === 'track'
          ? 'This worn route passes between ruined frontages. The surviving Roman street network is only partly known.'
          : 'The gap preserves a former building line. Vegetation has returned and the game draws no working road here.',
        'TRIGGIO',
      );
    case 'lane':
      return info(
        'Plan trace',
        'This segment represents a way through the inner blocks. Its course comes from the reconstructed plan. Its age is uncertain.',
        'PLAN-TRACE',
      );
    case 'tower':
      return info(
        'Wall defence',
        'The map uses the game tower position. Specific heights, roof forms and chronology remain uncertain.',
        'TOWERS',
      );
    case 'gate':
      return info(
        'Reconstructed gate',
        'A passage through the earlier circuit. The game joins the opening to the nearest lane in the town plan.',
        'REGISTRATION',
      );
    case 'river':
      return info(
        'Modelled watercourse',
        'The channel follows mapped geography and modern terrain. The winter water level and medieval banks are estimates.',
        'TERRAIN',
      );
    case 'survey':
      return info(
        'Mapped remains',
        'A surviving stretch used to register the city plan. Its current outline cannot date each course of masonry.',
        'REGISTRATION',
      );
    default:
      return info('Game location', 'This marker locates a viewpoint in the reconstruction.');
  }
}

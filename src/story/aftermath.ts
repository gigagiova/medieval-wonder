import { t } from './copy';

// In-memory only. QA runs and new stories must never change a saved journal.
let recalled = new WeakSet<object>();
let outcome = '';
let events = new Set<string>();
export function rememberEnding(ending: string, seen: ReadonlySet<string>) {
  outcome = ending;
  recalled = new WeakSet();
  events = new Set(seen);
}
export function recollection(name: string, actor: { title?: string }) {
  if (!outcome || recalled.has(actor)) return;
  recalled.add(actor);
  // Other residents can draw the same given name from the population pool.
  if (name === 'Natan' && actor.title === 'tinctor de Venusia') {
    if (events.has('wages'))
      return t(
        'My nephew went to thank Paulus. They’ve been arguing over half a day’s pay all morning. I’ve missed that.',
        'Mio nipote è andato a ringraziare Paolo. È tutta la mattina che litigano per mezza giornata di paga. Mi mancava sentirli.',
      );
    if (events.has('kin')) {
      if (outcome === 'iron')
        return t(
          'They want forty cloaks by Friday. If you see Paulus, ask him how much I can get in advance.',
          'Vogliono quaranta mantelli per venerdì. Se vedi Paolo chiedigli quanto mi possono dare d’anticipo.',
        );
      if (outcome === 'peace')
        return t(
          'The duke’s cloak is ready. My daughter says she’s taking it up to him herself.',
          'Il mantello del duca è pronto. Mia figlia dice che glielo porta lei.',
        );
      return t(
        'My sister heard they’d taken Aldo’s brother in for questioning. Do you know if they’ve let him out?',
        'Mia sorella ha saputo che hanno portato via il fratello di Aldo per interrogarlo. Sai se è già uscito?',
      );
    }
  }
  if (name === 'Gisulf') {
    if (outcome === 'iron')
      return t(
        'Bring me the orders before you seal them. Every one. I should’ve asked Wido to do that.',
        'Prima di mettere il sigillo portami gli ordini. Tutti. Dovevo chiederlo anche a Guido.',
      );
    if (outcome === 'truth')
      return t(
        'There’s a man here who says he saw Martin fall in. He wants to know how much we pay a witness.',
        'C’è uno che dice di aver visto cadere Martino nel fiume. Vuole sapere quanto paghiamo un testimone.',
      );
    return t(
      'Martin’s widow wants to see me. Did she say anything to you when she signed?',
      'La vedova di Martino vuole vedermi. Ti ha detto qualcosa quando ha firmato?',
    );
  }
  if (name === 'Soror Rodelinda')
    return events.has('save') || events.has('stand')
      ? t(
          'The last boy went home this morning. I’ve been asleep most of the day.',
          'L’ultimo è tornato a casa stamattina. Ho dormito quasi tutto il giorno.',
        )
      : t(
          'Aldo’s gone down to the mill. He wants them to stop the wheel while they search.',
          'Aldo è andato al mulino. Vuole che fermino la ruota mentre cercano.',
        );
  if (name === 'Ansprand' && events.has('witness'))
    return t(
      'My daughter heard me swear Martin went alone. I haven’t told her yet.',
      'Mia figlia mi ha sentito giurare che Martino era solo. Non le ho ancora detto niente.',
    );
}

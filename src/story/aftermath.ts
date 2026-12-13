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
          'My daughter put a price on the duke’s red. She left a space beside it for the day he pays us.',
          'Mia figlia ha scritto il prezzo del rosso del duca. Accanto ha lasciato lo spazio per la data del pagamento.',
        );
      if (outcome === 'peace')
        return t(
          'The duke’s cloak is ready. My daughter wants to keep the clasp in case they lock us in again.',
          'Il mantello del duca è pronto. Mia figlia vorrebbe tenersi la fibbia nel caso ci chiudessero di nuovo dentro.',
        );
      return t(
        'Sabbatius read again on the Sabbath. This time my sister made me stand on the bench beside her.',
        'Sabato Sabbazio ha letto di nuovo. Stavolta mia sorella ha fatto salire anche me sulla panca.',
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
        'My boy’s been doing an impression of you at supper. He’s got the voice just right.',
        'Mio figlio ti ha fatto il verso a cena. La voce è proprio la tua.',
      );
    return t(
      'The wool has been paid for. Tell the abbess I have kept my word.',
      'La lana è stata pagata. Di’ alla badessa che ho mantenuto la parola.',
    );
  }
  if (name === 'Ermena' && events.has('water'))
    return t(
      'I saw you on the bank. Who was holding the other end of the thread?',
      'Ti ho visto sulla riva. Chi teneva l’altro capo del filo?',
    );
  if (name === 'Soror Rodelinda')
    return events.has('save')
      ? t(
          'Twelve pairs of shoes drying by the hearth. I keep counting them.',
          'Dodici paia di scarpe ad asciugare al fuoco. Continuo a contarle.',
        )
      : t(
          'I still set a twelfth place. Aldo sits there some nights.',
          'Apparecchio ancora per dodici. Certe sere ci si siede Aldo.',
        );
  if (name === 'Ansprand' && events.has('witness'))
    return t(
      'My little girl made me tell her everything I said in the hall. Twice.',
      'La piccola ha voluto sentire tutto quello che ho detto nella sala. Due volte.',
    );
}

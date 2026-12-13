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
export function recollection(name: string, actor: object) {
  if (!outcome || recalled.has(actor)) return;
  recalled.add(actor);
  if (name === 'Gisulf') {
    if (outcome === 'iron')
      return t(
        'You have the key now. Remember who is allowed to read the page before the wax sets.',
        'Ora hai la chiave. Ricorda chi può leggere la pagina prima che la cera si rapprenda.',
      );
    if (outcome === 'truth')
      return t(
        'My son is learning your speech by heart. I wish he would learn his letters first.',
        'Mio figlio impara a memoria il tuo discorso. Preferirei che imparasse prima le lettere.',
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

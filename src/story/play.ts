import type { Teleport } from '../world';
import type { Player } from '../player';
import { t } from './copy';
import { tale, startFrom } from './tale';
import { hush, murmur, score, silenceScene, audible, voiceBusy } from './sound';
import { rememberEnding } from './aftermath';
import { meeting, approach } from './marks';
import type { Stage } from './stage';
import { trial } from './trials';

const titles: Record<string, () => string> = {
  iron: () => t('The Iron Crown', 'La corona di ferro'),
  truth: () => t('In Open Court', 'A porte aperte'),
  peace: () => t('The Duke’s Peace', 'La pace del duca'),
};

// Travel is an explicit shortcut. Walking into earshot never moves the
// player. A conversation can go quiet without destroying its actors or UI.
export function story(
  player: Player,
  places: Teleport[],
  travel: (p: Teleport) => Promise<void>,
  sound: () => void,
  stage: Stage,
) {
  const root = document.getElementById('story')!;
  const trail = document.getElementById('trail') as HTMLButtonElement;
  const hud = document.getElementById('hud')!;
  const words = root.querySelector<HTMLElement>('.words')!;
  const name = root.querySelector<HTMLElement>('.actor')!;
  const caption = root.querySelector<HTMLElement>('.caption')!;
  const answers = root.querySelector<HTMLElement>('.answers')!;
  const puzzle = root.querySelector<HTMLElement>('.trial')!;
  const seen = new Set<string>();
  // Menas can hear the dispute from his stall. Both conversations occupy
  // the Forum together, even while the player is still deciding to move.
  let nearby = stage.neighbours();
  let stations = tale(seen);
  let key = '',
    index = 0,
    busy = false,
    staged = false,
    started = false;
  let destination: Teleport,
    elapsed = 0,
    outOfSight = 0,
    automatic = 0;
  let ready = false,
    greeted = false,
    canTravel = false;
  const arrow = document.createElement('i'),
    targetName = document.createElement('span');
  arrow.textContent = '↑';
  arrow.ariaHidden = 'true';
  trail.append(arrow, targetName);
  const line = () => stations[key].lines[index];
  const distance = () => Math.hypot(player.pos.x - destination.x, player.pos.z - destination.z);
  const blocked = () => hud.inert || document.hidden || !!document.querySelector('#speech.open');
  function place(id: string) {
    const label = stations[id].place;
    const target = places.find((p) => p.name === label);
    if (!target) throw Error('Missing story destination ' + label);
    // Aldo and Wido still meet under the stage arch, away from Lucia.
    return meeting(target, id==='theatre'?'aldo':id);
  }
  function pause() {
    if (!root.hidden) hush();
    root.hidden = true;
    document.body.classList.remove('in-story');
    stage.engaged = false;
    silenceScene();
    ready = false;
    outOfSight = 0;
  }
  function clear() {
    pause();
    stage.clear();
    nearby.clear();
    staged = false;
  }
  function leave() {
    clear();
    key = '';
    trail.hidden = true;
  }
  function button(label: string, action: () => void) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => {
      if (!busy && !root.hidden && b.isConnected) {
        sound();
        b.blur();
        action();
      }
    };
    answers.append(b);
    return b;
  }
  function direct() {
    if (key === 'gold' && !nearby.occupied)
      nearby.direct('roll', 0, stations.roll.lines[0], seen, place('roll'));
    stage.direct(key, index, line(), seen, destination);
    staged = true;
  }
  function hear() {
    sound();
    root.hidden = false;
    document.body.classList.add('in-story');
    trail.hidden = true;
    stage.engaged = true;
    stage.listen();
    elapsed = outOfSight = 0;
    const l = line();
    if (l.who)
      murmur(
        l.who,
        l.text,
        /^(Galla|Ermena|Abbess|Badessa|The woman|La donna|A mother|Una madre)/.test(l.who),
        stage.speaker,
      );
    if (!started) {
      started = true;
      score(key, index, stage.speaker, l.cue);
    }
  }
  function render() {
    const stop = stations[key],
      l = line();
    hush();
    answers.replaceChildren();
    puzzle.replaceChildren();
    puzzle.className = 'trial';
    started = false;
    automatic = 0;
    name.textContent = l.who || titles[key]?.() || stop.place;
    caption.textContent = l.text;
    caption.classList.toggle('narrated', !l.who);
    const inspect = key === 'summons' && index === 2;
    const next = () => {
      button((inspect ? t('Read the letter', 'Leggi la lettera') : t('Continue', 'Continua')) + '  ›', () => {
        index++;
        direct();
        render();
      }).className = 'further';
    };
    if (l.task) trial(l.task, puzzle, next, (n) => stage.action(n));
    else if (l.choices) {
      for (const { label, to } of l.choices) button(label, () => visit(to));
    } else if (index + 1 < stop.lines.length) {
      next();
      // Leave room to read. Choices and tactile tasks never time out.
      if (!inspect) automatic = Math.max(l.who ? 3.6 : 4.1, 0.95 + l.text.split(/\s+/).length * 0.31);
    } else {
      rememberEnding(key, seen);
      button(t('Stay in Benevento', 'Resta a Benevento'), leave);
      button(t('Return to title', 'Torna al titolo'), () =>
        location.assign(location.pathname + '?lang=' + document.documentElement.lang),
      );
    }
    hear();
    words.scrollTop = 0;
    words.classList.toggle('scroll', words.scrollHeight > words.clientHeight);
  }
  function visit(id: string) {
    const previous = destination;
    const joinArgument = key === 'gold' && id === 'roll';
    key = id;
    index = 0;
    seen.add(key);
    stations = tale(seen);
    destination = place(id);
    const same =
      previous.name === destination.name &&
      Math.hypot(previous.x - destination.x, previous.z - destination.z) < 1;
    if (same) {
      direct();
      render();
      return;
    }
    pause();
    if (joinArgument) [stage, nearby] = [nearby, stage];
    staged = false;
    started = greeted = false;
    update(0);
  }
  async function go() {
    if (!key || busy) return;
    busy = true;
    trail.hidden = true;
    clear();
    try {
      await travel(approach(destination));
    } finally {
      busy = false;
    }
    update(0);
  }
  function interact() {
    if (!key || busy || blocked() || !root.hidden) return;
    sound();
    if (ready) {
      if (started) hear();
      else render();
    } else if (canTravel) void go();
  }
  trail.onclick = interact;

  function update(dt: number) {
    if (!key || busy || blocked()) return;
    // The first destination is a suggestion until the player actually speaks.
    // A walk into the other scene changes the order of the two visits.
    if (!started && !staged && !index && (key === 'gold' || key === 'bishop')) {
      const other = key === 'gold' ? 'bishop' : 'gold';
      if (!seen.has(other) && !seen.has('church')) {
        const at = place(other);
        if (Math.hypot(player.pos.x - at.x, player.pos.z - at.z) < 9) {
          seen.delete(key);
          return visit(other);
        }
      }
    }
    const d = distance();
    // Let people finish their business as the player sets off on foot.
    if (!staged && stage.occupied && stage.anchor.distanceTo(player.pos) > 18) stage.clear();
    if (nearby.occupied && key !== 'gold' && nearby.anchor.distanceTo(player.pos) > 13) nearby.clear();
    if (!staged && d < 19) direct();
    if (staged && d > 25) clear();
    const range = staged ? stage.proximity(player) : Infinity;
    const visible = range < 7 && stage.inSight(player);
    if (!root.hidden) {
      outOfSight = visible ? 0 : outOfSight + dt;
      if (range > 6.3 || outOfSight > 1.1) pause();
      else {
        elapsed += dt;
        if (
          automatic &&
          elapsed >= automatic &&
          !voiceBusy() &&
          visible &&
          !words.matches(':focus-within,:active')
        )
          answers.querySelector<HTMLButtonElement>('.further')?.click();
        return;
      }
    }
    ready = visible && range <= 5.1;
    if (ready && !greeted && audible()) {
      greeted = true;
      score(key, -1, stage.speaker);
    }
    if (visible && range < (started ? 3.4 : 3.05) && stage.facing(player)) {
      interact();
      return;
    }
    canTravel = !ready && (d > 8 || (!visible && d < 4));
    const action = started
      ? t('Resume', 'Riprendi')
      : key === 'roll'
        ? t('Listen', 'Ascolta')
        : t('Speak', 'Parla');
    const label = ready
      ? action
      : (canTravel ? t('Travel', 'Vai') + ' · ' : '') +
        destination.name +
        ' · ' +
        Math.round(Number.isFinite(range) ? range : d) +
        ' m';
    if (targetName.textContent !== label) targetName.textContent = label;
    trail.disabled = !ready && !canTravel;
    trail.classList.toggle('near', ready);
    trail.hidden = false;
    arrow.hidden = ready;
    const target = staged ? stage.anchor : destination;
    arrow.style.transform =
      'rotate(' + (Math.atan2(target.x - player.pos.x, player.pos.z - target.z) + player.yaw) + 'rad)';
  }
  addEventListener(
    'keydown',
    (e) => {
      if (!key || busy || e.ctrlKey || e.metaKey || e.altKey || blocked()) return;
      if (root.hidden) {
        if (e.code !== 'KeyR' && !(ready && e.code === 'KeyE')) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) interact();
        return;
      }
      if (e.target instanceof HTMLInputElement && !document.pointerLockElement) return;
      const n = Number(e.key);
      const advance = e.code === 'KeyE' || e.code === 'Enter';
      if (!advance && !(n >= 1 && n <= 3)) return;
      if (e.code === 'Enter' && e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (answers.children.length) {
        if (!advance || answers.children.length === 1)
          (answers.children[advance ? 0 : n - 1] as HTMLButtonElement | undefined)?.click();
      } else {
        const slider = puzzle.querySelector('input');
        if (slider) {
          slider.value = String((Number(slider.value) + 10) % 110);
          slider.dispatchEvent(new Event('input'));
        } else
          (advance
            ? puzzle.querySelector<HTMLButtonElement>('button:not(:disabled)')
            : puzzle.querySelectorAll('button')[n - 1]
          )?.click();
      }
    },
    true,
  );
  function begin(id: NonNullable<ReturnType<typeof startFrom>>) {
    if (key) return;
    if (id === 'grove') {
      // Inspection link only. No story, objective, clue or dialogue.
      const hut = places.find((p) => p.name === 'Tugurium')!;
      void travel(approach(meeting(hut, id)));
      return;
    }
    if (id === 'truce') for (const s of ['stand', 'crown', 'spare']) seen.add(s);
    if (id === 'theatre') for (const s of ['copy', 'warrant']) seen.add(s);
    if (id === 'crown') seen.add('bishop');
    if (id === 'judgment') for (const s of ['save', 'witness', 'copy']) seen.add(s);
    key = id;
    seen.add(key);
    stations = tale(seen);
    destination = place(key);
    void go();
  }
  return {
    begin,
    update,
    frame(dt: number) {
      stage.frame(dt, player);
      nearby.frame(dt, player);
    },
    get lamp() {
      return stage.lamp;
    },
  };
}

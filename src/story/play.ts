import type { Teleport } from '../world';
import type { Player } from '../player';
import { t } from './copy';
import { tale, startFrom } from './tale';
import { hush, murmur, pulse } from './sound';
import { rememberEnding } from './aftermath';
import { meeting } from './marks';
import type { Stage } from './stage';
import { trial } from './trials';

const endings = ['iron', 'truth', 'peace'];
const titles: Record<string, () => string> = {
  iron: () => t('The Iron Crown', 'La corona di ferro'),
  truth: () => t('The People’s Truth', 'La verità del popolo'),
  peace: () => t('The Duke’s Peace', 'La pace del duca'),
};

export function story(
  player: Player,
  places: Teleport[],
  travel: (p: Teleport) => Promise<void>,
  sound: () => void,
  stage: Stage,
) {
  const root = document.getElementById('story')!;
  const trail = document.getElementById('trail') as HTMLButtonElement;
  const words = root.querySelector<HTMLElement>('.words')!;
  const name = root.querySelector<HTMLElement>('.actor')!;
  const caption = root.querySelector<HTMLElement>('.caption')!;
  const answers = root.querySelector<HTMLElement>('.answers')!;
  const puzzle = root.querySelector<HTMLElement>('.trial')!;
  const roam = root.querySelector<HTMLButtonElement>('.roam')!;
  const seen = new Set<string>();
  const chance = Math.random();
  let stations = tale(seen, chance);
  let key = '',
    index = 0,
    busy = false,
    active = false,
    walking = false,
    pending = '',
    arriving = false;
  let destination: Teleport;
  const holding = () => !root.hidden;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sparks = root.querySelector<HTMLElement>('.sparks')!;
  for (let i = 0; i < 31; i++) {
    const ember = document.createElement('i');
    ember.style.left = ((i * 47) % 100) + '%';
    ember.style.animationDelay = -((i * 1.557) % 6) + 's';
    ember.style.animationDuration = 3.7 + ((i * 1.31) % 3) + 's';
    sparks.append(ember);
  }
  const arrow = document.createElement('i'),
    targetName = document.createElement('span');
  arrow.textContent = '↑';
  arrow.ariaHidden = 'true';
  trail.append(arrow, targetName);
  function closeTalk() {
    if (document.querySelector('#speech.open')) document.getElementById('talkbtn')?.click();
    hush();
  }
  function show() {
    closeTalk();
    if (document.pointerLockElement) document.exitPointerLock();
    root.hidden = false;
    document.body.classList.add('in-story');
    player.resetInput();
    trail.hidden = true;
    root.focus({ preventScroll: true });
  }
  function hide() {
    hush();
    root.hidden = true;
    document.body.classList.remove('in-story');
    stage.clear();
  }
  function button(label: string, action: () => void) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => {
      if (!busy && b.isConnected) {
        sound();
        action();
      }
    };
    answers.append(b);
    return b;
  }
  function leave() {
    hide();
    active = false;
    walking = false;
    trail.hidden = true;
  }
  function wander(target = '') {
    if (busy) return;
    pending = target;
    destination = place(target || key);
    walking = true;
    arriving = !!target;
    hide();
    trail.hidden = false;
    update();
  }
  function place(id: string) {
    const label = stations[id].place;
    const target = places.find((p) => p.name === label);
    if (!target) throw Error('Missing story destination ' + label);
    return meeting(target, id);
  }
  async function arrive() {
    if (busy) return;
    sound();
    walking = false;
    if (pending) await visit(pending);
    else {
      if (distance() > 9) await move(place(key));
      show();
      render();
    }
  }
  trail.onclick = arrive;
  const distance = () => Math.hypot(player.pos.x - destination.x, player.pos.z - destination.z);
  function update() {
    if (!walking || busy || document.getElementById('hud')!.inert) return;
    const d = distance();
    if (arriving && d < 7 && Math.abs(player.pos.y - destination.y) < 4) {
      void arrive();
      return;
    }
    const label =
      (pending && d >= 7 ? t('Travel', 'Vai') : t('Resume', 'Riprendi')) +
      ' · ' +
      destination.name +
      ' ' +
      Math.round(d) +
      ' m';
    if (targetName.textContent !== label) targetName.textContent = label;
    arrow.hidden = !pending;
    arrow.style.transform =
      'rotate(' + (Math.atan2(destination.x - player.pos.x, player.pos.z - destination.z) + player.yaw) + 'rad)';
  }
  async function move(to: Teleport) {
    busy = true;
    trail.hidden = true;
    closeTalk();
    hide();
    try {
      await travel(to);
    } finally {
      busy = false;
    }
  }
  async function visit(id: string) {
    const previous = key;
    index = 0;
    key = id;
    pending = '';
    walking = false;
    seen.add(key);
    stations = tale(seen, chance);
    const to = place(id);
    if (
      !previous ||
      stations[previous].place !== to.name ||
      Math.hypot(place(previous).x - to.x, place(previous).z - to.z) > 7
    ) {
      if (!previous || Math.hypot(player.pos.x - to.x, player.pos.z - to.z) > 7) await move(to);
      pulse(true);
    }
    show();
    render();
  }
  function render() {
    const stop = stations[key],
      line = stop.lines[index];
    hush();
    answers.replaceChildren();
    puzzle.replaceChildren();
    puzzle.className = 'trial';
    stage.direct(key, index, line, seen, place(key));
    root.setAttribute('aria-label', line.who || stop.place);
    const danger = line.cue === 'siege' || line.cue === 'riders';
    root.classList.toggle('danger', danger);
    name.textContent = line.who || (endings.includes(key) ? titles[key]() : stop.place);
    caption.textContent = line.text;
    caption.classList.toggle('narrated', !line.who);
    if (line.who) murmur(line.who, line.text, /^(Galla|Ermena|Abbess|Badessa|The woman|La donna)/.test(line.who));
    if (danger) pulse();
    if (!reduced.matches)
      words.animate(
        [
          { opacity: 0.84, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 320 },
      );
    roam.textContent = t('Look around', 'Guardati intorno');
    roam.onclick = () => wander();
    const next = () => {
      button(t('Continue', 'Continua') + '  ›', () => {
        index++;
        render();
      }).className = 'further';
    };
    if (line.task) trial(line.task, puzzle, next, (n) => stage.action(n));
    else if (line.choices) {
      for (const { label, to } of line.choices) button(label, () => void visit(to));
      if (line.choices.length === 1 && stations[line.choices[0].to].place !== stop.place) {
        const to = line.choices[0].to;
        button(t('Go on foot', 'Vai a piedi') + ' · ' + stations[to].place, () => wander(to)).className = 'walk';
      }
    } else if (index + 1 < stop.lines.length) next();
    else {
      rememberEnding(key, seen);
      button(t('Stay in Benevento', 'Resta a Benevento'), leave);
      button(t('Return to title', 'Torna al titolo'), () =>
        location.assign(location.pathname + '?lang=' + document.documentElement.lang),
      );
    }
    root.scrollTop = 0;
    root.focus({ preventScroll: true });
  }
  // Captured before the player's keyboard listeners, including while a
  // testing URL has skipped the title and the audio is still locked.
  addEventListener(
    'keydown',
    (e) => {
      if (!active || busy || e.ctrlKey || e.metaKey || e.altKey) return;
      if (walking && e.code === 'KeyR' && !document.getElementById('hud')!.inert) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) void arrive();
        return;
      }
      if (!holding()) return;
      e.stopImmediatePropagation();
      if (e.repeat) return;
      if (e.code === 'Escape') {
        wander();
        return;
      }
      if (e.target instanceof HTMLInputElement) return;
      const n = Number(e.key);
      const advance = (e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLButtonElement);
      if (advance || (n >= 1 && n <= 3)) {
        e.preventDefault();
        if (
          !advance ||
          answers.childElementCount === 1 ||
          answers.firstElementChild?.classList.contains('further')
        )
          (answers.children[advance ? 0 : n - 1] as HTMLButtonElement | undefined)?.click();
      }
    },
    true,
  );
  function begin(id: NonNullable<ReturnType<typeof startFrom>>) {
    if (active) return;
    active = true;
    // Supply a coherent previous route for isolated QA entries.
    if (id === 'judgment') for (const s of ['save', 'witness', 'copy']) seen.add(s);
    void visit(id);
  }
  return { begin, update, holding };
}

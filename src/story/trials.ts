import { t } from './copy';
import { chime, pulse } from './sound';
import type { Task } from './tale';

// The two flans have different rims but share the tiny break in the last step.
function flan(reverse: boolean, worn: boolean) {
  const metal = worn ? 'oldGold' : 'newGold';
  const die = reverse
    ? '<path d="M50 25v36M37 37h26M41 61h18M34 67h32M26 73h19l2-3 2 5 2-2h22"/>'
    : '<path d="M26 74Q31 66 43 63L40 55Q31 47 36 32Q49 20 62 31L62 41L68 47L62 49L61 56L53 57L54 62L71 70M35 35L63 30M44 28L43 20M39 24L47 23M55 40L59 39M42 41Q37 44 44 47M32 69L44 76L59 67M39 66L53 75L65 69M37 38L35 55M31 40L30 53"/>';
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <radialGradient id="${metal}" cx=".26" cy=".18" r=".82"><stop stop-color="#ffed9e"/><stop offset=".45" stop-color="#db9c3d"/><stop offset=".64" stop-color="#ae6925"/><stop offset=".84" stop-color="#efbe5e"/><stop offset="1" stop-color="#753911"/></radialGradient>
    <path fill="url(#${metal})" stroke="#e0ae55" d="M48 3Q78 1 92 29L97 49Q96 80 67 93L48 96Q19 94 7 68L3 44Q10 11 48 3Z"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(${worn ? -11 : 6} 50 50)">
    <circle cx="50" cy="50" r="42" stroke="#96561d" stroke-width="2.8" stroke-dasharray=".2 4.4"/>
    <g stroke="#754011" stroke-width="3.3">${die}</g><g stroke="#ffe29a" transform="translate(-.7 -1.2)" stroke-width="2">${die}</g>
    <path d="M22 49L27 37M20 43l9 4M70 35l8 6-5 8M33 78l7 3 3-3M56 81l10-2" stroke="#9c591c" stroke-width="2"/></g></svg>`;
}

export function trial(task: Task, el: HTMLElement, complete: () => void, act: (value: number) => void) {
  function button(text: string, fn: () => void) {
    const b = document.createElement('button');
    b.textContent = text;
    b.onclick = fn;
    el.append(b);
    return b;
  }
  const note = document.createElement('output');
  note.setAttribute('aria-live', 'polite');
  el.className = 'trial ' + task;
  if (task === 'coin') {
    let count = 0;
    for (const old of [true, false]) {
      const b = button('', () => {
        act(old ? 1 : 2);
        b.disabled = true;
        b.classList.add('turned');
        b.innerHTML = flan(true, old);
        pulse(true);
        if (++count === 2) complete();
      });
      b.ariaLabel = old
        ? t('Turn Martin’s coin', 'Gira la moneta di Martino')
        : t('Turn the goldsmith’s coin', 'Gira la moneta dell’orafo');
      b.innerHTML = flan(false, old);
    }
  }
  if (task === 'wax') {
    const r = document.createElement('input');
    r.type = 'range';
    r.value = '10';
    r.ariaLabel = t('Angle of the light', 'Inclinazione del lume');
    const board = document.createElement('div');
    board.textContent = '… TRADITE XII …';
    let found = false;
    r.oninput = () => {
      const n = Number(r.value);
      act(n / 100);
      board.style.setProperty('--light', n + '%');
      const d = Math.abs(n - 70);
      board.style.color = 'rgba(42,12,4,' + Math.max(0, 1 - d / 36) + ')';
      if (d <= 9 && !found) {
        found = true;
        note.textContent = t('XII · Twelve', 'XII · Dodici');
        pulse();
        complete();
      }
    };
    el.append(board, r, note);
  }
  if (task === 'bells') {
    const notes = [t('Low', 'Grave'), t('High', 'Acuta')];
    let sequence: number[] = [];
    const buttons = notes.map((s, i) =>
      button(s, () => {
        chime(i === 1);
        act(i + 1);
        sequence.push(i);
        if (sequence.some((v, j) => v !== j % 2)) {
          note.textContent = t('Another try. Low, high, low.', 'Riprova. Grave, acuta, grave.');
          sequence = [];
          return;
        }
        note.textContent = sequence.map((n) => notes[n]).join('   ·   ');
        if (sequence.length === 3) {
          buttons.forEach((b) => (b.disabled = true));
          complete();
        }
      }),
    );
    el.append(note);
  }
  if (task === 'run') {
    // Accessible equivalent for players who cannot time an input.
    const track = document.createElement('div'),
      dot = document.createElement('i');
    track.append(dot);
    el.append(track);
    let progress = 0;
    const run = button(t('Run', 'Corri'), () => {
      const rect = track.getBoundingClientRect();
      const x = (dot.getBoundingClientRect().left - rect.left) / rect.width;
      if (x < 0.28 || x > 0.72) {
        note.textContent = t(
          'Wait for the light to reach the gold band.',
          'Aspetta che la luce entri nella fascia dorata.',
        );
        pulse();
        return;
      }
      pulse();
      progress++;
      act(progress);
      note.textContent = [
        t('Past the ovens', 'Oltre i forni'),
        t('Through the market', 'Attraverso il mercato'),
        t('The court doors open', 'Si aprono le porte della corte'),
      ][progress - 1];
      if (progress === 3) finish();
    });
    const wait = button(t('Follow the crowd', 'Segui la folla'), finish);
    function finish() {
      act(3);
      run.disabled = wait.disabled = true;
      dot.style.animationPlayState = 'paused';
      complete();
    }
    el.append(note);
  }
}

import { local } from '../../story/copy';
import type { Question } from './types';

export type DialogueChoice = Question | { ask: string; read: string; needs?: never };

// Numbered questions work equally with a captured mouse or free fingers.
// Wheel + click stays within pointer lock, E remains the farewell action.
export function dialogueChoices(panel: HTMLElement) {
  const list = panel.querySelector<HTMLElement>('.questions')!;
  const events = new AbortController();
  let selection = 0;
  const enabled = () => panel.classList.contains('open') && !document.getElementById('hud')?.inert;
  const current = () => list.children[selection] as HTMLButtonElement | undefined;
  window.addEventListener('keydown', e => {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || !enabled()) return;
    const match = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (!match) return;
    (list.children[Number(match[1])-1] as HTMLButtonElement | undefined)?.click();
    e.preventDefault();
  }, {signal: events.signal});
  let last = -Infinity;
  window.addEventListener('wheel', e => {
    if (!document.pointerLockElement || !enabled() || !list.childElementCount || !e.deltaY || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.timeStamp - last < 135) return;
    last = e.timeStamp;
    current()?.removeAttribute('aria-current');
    selection = (selection + Math.sign(e.deltaY) + list.childElementCount) % list.childElementCount;
    current()?.setAttribute('aria-current','true');
    current()?.scrollIntoView({block:'nearest'});
  }, {capture:true, passive:false, signal:events.signal});

  return {
    set(items: DialogueChoice[], answer: (q: DialogueChoice) => void) {
      selection = 0;
      list.replaceChildren(...items.map((q, i) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = local(q.ask);
        if (i === 0) button.setAttribute('aria-current','true');
        if (q.needs) button.classList.add('clue');
        button.onclick = () => { if (enabled()) answer(q); };
        return button;
      }));
    },
    dispose() { events.abort(); },
  };
}

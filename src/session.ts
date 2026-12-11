import type { Player } from './player';
import { isReading } from './codex';
import { isReadingSecret } from './benevento/secrets';

// Each action uses the very same button on keyboard and touch. Only the
// foremost layer receives a key. Losing mouse capture simply frees the cursor.
export function session(player: Player, canvas: HTMLCanvasElement, shot: boolean) {
  const element = (id: string) => document.getElementById(id)!;
  const title = element('overlay');
  const start = title.querySelector<HTMLButtonElement>('.enter')!;
  const hud = element('hud');
  const map = element('mapov');
  const loading = element('passage');
  const paused = () => !loading.hidden || !map.hidden || isReading() || isReadingSecret();
  const active = () => title.classList.contains('hidden') && !paused();
  function capture() {
    if (active() && !document.pointerLockElement && !document.body.classList.contains('touch')) {
      canvas.requestPointerLock?.()?.catch?.(() => {});
    }
  }
  function enter(){
    title.classList.add('hidden');
    title.inert = true;
    hud.inert = false;
    player.resetInput();
  }
  if (shot) enter();
  canvas.addEventListener('click', capture);
  start.addEventListener('click', () => { enter(); capture(); });
  const sync = () => {
    const enabled = active();
    player.enabled = enabled;
    hud.inert = !enabled;
    if (!enabled) player.resetInput();
  };
  // Reading cards are created lazily. Check them alongside the pause test,
  // even when no new game frame is being rendered.
  function suspended() {
    if (player.enabled !== active()) sync();
    return !player.enabled;
  }
  // A player can press a movement key before the next animation frame.
  window.addEventListener('keydown', suspended, true);
  const observer = new MutationObserver(sync);
  for (const node of [map, title, loading]) observer.observe(node,{attributes:true,attributeFilter:['class','hidden','open']});
  sync();
  let action: HTMLButtonElement | null = null;
  function prompts() {
    const buttons = ['readbtn','lorebtn','talkbtn'].map(id=>element(id) as HTMLButtonElement|null);
    if (element('speech')?.classList.contains('open')) buttons.reverse();
    action = buttons.find(b=>b && !b.hidden) ?? null;
    for (const b of buttons) if (b && !b.hidden && b!==action) b.hidden = true;
  }
  window.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || isReading() || isReadingSecret() || !loading.hidden) return;
    if (!map.hidden) return;
    if (!active()) {
      if (e.code==='Enter' && !(e.target instanceof HTMLButtonElement)) start.click();
      return;
    }
    switch (e.code) {
      case 'KeyF': element('lanternbtn').click(); break;
      case 'KeyM': element('mapbtn').click(); break;
      case 'KeyE': action?.click(); break;
      case 'Escape': if (element('speech')?.classList.contains('open')) element('talkbtn').click(); break;
      default: return;
    }
    e.preventDefault();
  });
  return { suspended, prompts, loading };
}

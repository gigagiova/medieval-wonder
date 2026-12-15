import type { sacramentiDoors } from './benevento/sacramenti-doors';
import { atHome } from './home/site';
import { t } from './story/copy';
import type { Player } from './player';
import { isReading } from './codex';
import { isReadingSecret } from './benevento/secrets';

// Each action uses the very same button on keyboard and touch. Only the
// foremost layer receives a key. Losing mouse capture simply frees the cursor.
export function session(player: Player, canvas: HTMLCanvasElement, shot: boolean, gate: ReturnType<typeof sacramentiDoors>) {
  const element = (id: string) => document.getElementById(id)!;
  const title = element('overlay');
  const start = title.querySelector<HTMLButtonElement>('.enter')!;
  const hud = element('hud');
  const map = element('mapov');
  const loading = element('passage');
  const story = element('story');
  const door = document.createElement('button');
  door.id='homebtn';door.hidden=true;
  const house=document.createElement('dialog');
  house.id='domus';
  const gateButton = document.createElement('button');
  gateButton.id='gatebtn';
  gateButton.hidden=true;
  gateButton.onclick=()=>{ if(active() && !gateButton.hidden)gate.toggle(player.pos,player.yaw); };
  document.body.append(door,house,gateButton);
  const paused = () => house.open || !loading.hidden || !map.hidden || isReading() || isReadingSecret();
  const active = () => title.classList.contains('hidden') && !paused();
  // Preserve the player's choice across the map, books and travel. Escape
  // (including the browser's own unlock gesture) cancels until a scene click.
  let wantsLook = false;
  const locked = () => document.pointerLockElement === canvas;
  const notice = element('capture-hint');
  let noticeTimer = 0;
  function captureFailed() {
    if (!active() || !wantsLook || locked()) return;
    notice.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => { notice.hidden = true; }, 5500);
  }
  function capture() {
    if (!active()) return;
    wantsLook = player.wheelLook = true;
    if (locked()) return;
    // Request inside the user's gesture. Only the browser may hide and
    // confine the pointer. Older engines report failure via an event.
    if (!canvas.requestPointerLock) return captureFailed();
    try {
      canvas.requestPointerLock()?.catch(captureFailed);
    } catch { captureFailed(); }
  }
  function release(remember = false) {
    if (!remember) wantsLook = false;
    player.wheelLook = false;
    notice.hidden = true;
    if (locked()) document.exitPointerLock();
  }
  function enter(){
    title.classList.add('hidden');
    title.inert = true;
    hud.inert = false;
    player.resetInput();
  }
  if (shot) enter();
  const mouse = (e: MouseEvent) => (e as PointerEvent).pointerType === 'mouse' ||
    (!(e as PointerEvent).pointerType && !document.body.classList.contains('touch'));
  canvas.addEventListener('click', e => {
    if (!active() || !mouse(e)) return;
    if (!story.hidden) {
      if (locked()) story.querySelector<HTMLButtonElement>('.further')?.click();
      else capture();
      return;
    }
    const reply = document.querySelector<HTMLButtonElement>('#speech.open .questions [aria-current]');
    if (locked() && reply) reply.click();
    else if (locked() && action && !action.hidden) action.click();
    else capture();
  });
  start.addEventListener('click', e => {
    enter();
    if (new URLSearchParams(location.search).has('at') && mouse(e)) capture();
  });
  window.addEventListener('blur', () => release());
  document.addEventListener('pointerlockerror', captureFailed);
  document.addEventListener('pointerlockchange', () => {
    if (locked()) {
      notice.hidden = true;
      if (!active() || !wantsLook) document.exitPointerLock();
    } else if (active()) release();
  });
  const sync = () => {
    const enabled = active();
    player.enabled = enabled;
    hud.inert = !enabled;
    if (!enabled) {
      release(true);
      player.resetInput();
    } else if (wantsLook && !player.wheelLook) capture();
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
  for (const node of [house,map, title, loading, story]) observer.observe(node,{attributes:true,attributeFilter:['class','hidden','open']});
  sync();
  let action: HTMLButtonElement | null = null;
  function prompts() {
    const buttons = ['readbtn','lorebtn','talkbtn'].map(id=>element(id) as HTMLButtonElement|null);
    const speaking = element('speech')?.classList.contains('open');
    if (speaking) buttons.reverse();
    const showDoor = story.hidden && !speaking && atHome(player.pos.x, player.pos.z);
    if (door.hidden === showDoor) {
      door.hidden = !showDoor;
      if (showDoor) door.textContent = t('Enter my home', 'Entra in casa');
    }
    if (showDoor) buttons.unshift(door);
    const command = story.hidden && !speaking && gate.action(player.pos,player.yaw);
    if(gateButton.hidden===!!command)gateButton.hidden=!command;
    if(command) {
      const label = command==='open' ? t('Open gate','Apri la porta') : t('Close gate','Chiudi la porta');
      if(gateButton.textContent!==label)gateButton.textContent=label;
      buttons.unshift(gateButton);
    }
    const trail=element('trail') as HTMLButtonElement;
    if(trail.classList.contains('near')) buttons.unshift(trail);
    action = buttons.find(b=>b && !b.hidden) ?? null;
    for (const b of buttons) if (b && !b.hidden && b!==action) b.hidden = true;
  }
  window.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.repeat || isReading() || isReadingSecret() || !loading.hidden) return;
    if (!map.hidden || house.open) return;
    if (!active()) {
      if (e.code==='Enter' && !(e.target instanceof HTMLButtonElement)) start.click();
      return;
    }
    switch (e.code) {
      case 'KeyR': {
        const replay = document.querySelector<HTMLButtonElement>('.dialogue:not([hidden]) .replay');
        if (!replay) return;
        replay.click();
        break;
      }
      case 'KeyF': element('lanternbtn').click(); break;
      case 'KeyM': element('mapbtn').click(); break;
      case 'KeyE': action?.click(); break;
      case 'Escape':
        release();
        if (element('speech')?.classList.contains('open')) element('talkbtn').click();
        break;
      default: return;
    }
    e.preventDefault();
  });
  return { suspended, prompts, loading, enter, door, house };
}

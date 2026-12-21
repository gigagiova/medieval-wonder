// Run independently while the engine downloads. No input survives entering the city.
(() => {
  const params = new URLSearchParams(location.search)
  const title = document.getElementById('overlay')
  const view = title.querySelector('.city-preview')
  if (params.has('shot') || params.has('chapter') || title.classList.contains('hidden')) {
    view.remove()
    return
  }
  const $ = selector => title.querySelector(selector)
  const first = $('.landing-camera')
  const template = first.cloneNode(true)
  template.querySelectorAll('img').forEach(img => img.removeAttribute('src'))
  const pause = $('#film-pause'), sound = $('#film-sound')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const lifetime = new AbortController()
  const listen = (target, type, fn) => target.addEventListener(type, fn, {signal: lifetime.signal})
  const root = new URL('.', document.currentScript.src)
  const music = new Audio()
  music.loop = true
  const duration = 4175
  const fade = 420
  let playing = !reduced.matches && !navigator.connection?.saveData
  let current, incoming, loading
  const active = () => playing && !document.hidden && !lifetime.signal.aborted
  const limit = x => Math.min(1, Math.max(-1,x))
  // Per-plane endpoints: zoom, horizontal and vertical travel in frame percentages.
  // The background is a second render behind the near clipping plane.
  const shots=[
   {id:'a',anchor:90,
    front:[[1.04,1.7,-.5],[1.37,-8.5,2]],back:[[1.1,-3,1],[1.19,7,0]],focus:[.6,5.3],fires:[[9,25,26,.36],[74,47,19,.07]]},
   {id:'f',anchor:76, // Moonrise over the tiled roofs
    front:[[1.18,7,-4],[1.04,-1,1]],back:[[1.09,-3,3],[1.13,3,4]],focus:[.3,.6],fires:[[15,63,12,.43]]},
   {id:'e',anchor:74, // Episcopium
    front:[[1.04,1,0],[1.21,-4,-4]],back:[[1.23,-4,5],[1.27,-3,6]],focus:[.35,2.4],fires:[[61,36,13,.44]]},
   {id:'g',anchor:79, // Ad Caballum
    front:[[1.19,-6,1],[1.04,1,-1]],back:[[1.08,-1,3],[1.15,-6,3]],focus:[2.2,.6],fires:[]},
   {id:'c',anchor:89,
    front:[[1.28,-11,-6],[1.04,1,1]],back:[[1.22,8,6],[1.11,-4,4]],focus:[3.5,.6],fires:[[79,38,19,.17]]},
   {id:'h',anchor:79, // Vitalis
    front:[[1.06,2,1],[1.29,-6,-2]],back:[[1.14,-5,2],[1.08,2,-1]],focus:[1.2,4.4],fires:[]},
   {id:'b',anchor:69,
    front:[[1.28,-8,-12],[1.09,2,2]],back:[[1.16,6,6],[1.11,-4,-1]],focus:[.5,.9],fires:[[53,76,15,.55],[72.8,87,9,.53],[10,70,20,.25]]},
   {id:'d',anchor:89,
    front:[[1.065,1.5,-1.7],[1.24,-7,-4.8]],back:[[1.22,.5,5],[1.25,5,8]],focus:[.3,3.8],fires:[[79.4,86,24,.55],[36,92,17,.4],[23.6,53,12,.17],[52,64,28,.15]]}
  ]
  // Rasterise the wisps once. The compositor carries them up from the bowl.
  function smoke(canvas) {
   const plume = canvas.getContext('2d')
   if (!plume) return
   canvas.hidden = false
   // Small curls rise from the offering bowl and drift in the draught.
   for(let i=0;i<78;i++){
    const u=i/78
    const y=212-153*u
    const x=172+u*(15*Math.sin(10*u)+8*Math.sin(17*u)+11)
    const r=4+u*18
    const glow=plume.createRadialGradient(x,y,0,x,y,r)
    glow.addColorStop(0,'rgba(239,221,194,'+(.15*(1-u)) +')')
    glow.addColorStop(1,'rgba(219,201,187,0)')
    plume.fillStyle=glow;plume.fillRect(x-r,y-r,2*r,2*r)
   }
  }

  // The engine can occupy the main thread for an entire cut. Submit the
  // next move and dissolve together, ahead of time. If more images are late
  // the visible camera gently retraces its path instead of stopping.
  function stage(camera, index, delay) {
    const shot = shots[index]
    const near = camera.querySelector('.subject')
    const far = camera.querySelector('.distance')
    const lights = camera.querySelector('.glow')
    const timing = {duration:duration + fade, delay, fill:'both', iterations:Infinity, direction:'alternate'}
    const travel = (plane, track) => plane.animate(
      track.map(([scale,x,y]) => ({transform:`translate3d(${x}%,${y}%,0) scale(${scale+.05})`})),
      {...timing, easing:'cubic-bezier(.3,.39,.7,.61)'}
    )
    camera.style.setProperty('--focus', shot.anchor + '%')
    const motion = travel(near, shot.front)
    travel(far, shot.back)
    // Keep the focus pull off the frame loop, including on high-DPI phones.
    far.animate(shot.focus.map(r => ({filter:`brightness(1.09) saturate(.91) blur(${r}px)`})),
      {...timing, easing:'cubic-bezier(.25,.05,.28,1)'})
    if (shot.fires.length) {
      lights.style.background = shot.fires.map(([x,y,size,alpha]) =>
        `radial-gradient(ellipse ${size}% ${size*1.78}% at ${x}% ${y}%,rgba(255,138,53,${alpha}),rgba(245,99,36,${alpha*.3}) 36%,transparent 80%)`
      ).join(',')
      lights.animate({opacity:[.78,.92,.72,.86,.75,.98,.79,.84,.78]},
        {duration:1250, delay, fill:'both', iterations:Infinity})
    }
    if (shot.id === 'd') {
      const canvas = camera.querySelector('canvas')
      smoke(canvas)
      camera.style.left = '0'
      canvas.animate({transform:['translate3d(0,0,0)','translate3d(1%,-6%,0)'],opacity:[.3,1,.4]},
        {duration:2100, delay, fill:'both', iterations:Infinity, direction:'alternate'})
      camera.animate([73,97].map(x => ({transform:`translate3d(calc(${x}vw - ${x}%),-50%,0)`})),
        timing)
    }
    return {camera, index, motion, delay}
  }

  // Infinite animations on the document timeline keep detached scenes alive.
  // Cancel them while the targets are still in the tree.
  function discard(scene) {
    for (const animation of scene.getAnimations({subtree:true})) animation.cancel()
    scene.remove()
  }

  // Decode just one pair ahead. Do not await it in the game's startup path.
  // A missing plane, a stalled connection or an early exit must never fade
  // to an empty frame or report a game startup error.
  async function prepareNext() {
    if (!active() || incoming || loading) return
    for (let step = 1; step < shots.length; step++) {
      const index = (current.index + step) % shots.length
      const camera = template.cloneNode(true)
      const images = ['front','back'].map(side => {
        const img = camera.querySelector(side === 'front' ? '.subject img' : '.distance img')
        img.decoding = 'async'
        img.src = new URL(shots[index].id + '-' + side + '.webp', root)
        return img
      })
      let timeout
      loading = () => images.forEach(img => img.removeAttribute('src'))
      try {
        await Promise.race([
          Promise.all(images.map(img => img.decode())),
          new Promise((_, reject) => { timeout = setTimeout(reject, 12000) })
        ])
      } catch {
        loading()
        if (!active()) return
        continue
      } finally {
        clearTimeout(timeout)
        loading = null
      }
      if (lifetime.signal.aborted) return
      const age = (current.motion.currentTime ?? 0) - current.delay
      const delay = Math.max(0, duration - age)
      view.append(camera)
      incoming = stage(camera, index, delay)
      const dissolve = camera.animate({opacity:[0,1]}, {duration:fade, delay, fill:'both'})
      dissolve.onfinish = () => {
        if (lifetime.signal.aborted) return
        discard(current.camera)
        current = incoming
        incoming = null
        dissolve.cancel()
        prepareNext()
      }
      if (!active()) sync()
      return
    }
  }

  function sync() {
    const run = active()
    for (const animation of view.getAnimations({subtree:true})) {
      if (animation.playState === 'finished') continue
      if (run) animation.play()
      else animation.pause()
    }
    if (run) prepareNext()
    pause.setAttribute('aria-pressed', String(!playing))
    if (document.hidden || lifetime.signal.aborted) music.pause()
  }

  function steer(x, y) {
    if (!active()) return
    view.style.setProperty('--look-x', limit(x))
    view.style.setProperty('--look-y', limit(y))
  }
  listen(window, 'pointermove', e => {
    if (e.pointerType === 'mouse') steer(2 * e.clientX / innerWidth - 1, 2 * e.clientY / innerHeight - 1)
  })
  listen(document.documentElement, 'pointerleave', () => steer(0,0))
  listen(pause, 'click', () => { playing = !playing; sync() })
  listen(reduced, 'change', () => { playing = !reduced.matches; sync() })
  listen(document, 'visibilitychange', sync)
  listen(sound, 'click', () => {
    if (!music.src) music.src = new URL('music.m4a', root)
    if (music.paused) music.play().catch(() => sound.setAttribute('aria-pressed','false'))
    else music.pause()
  })
  for (const event of ['play','pause']) {
    listen(music, event, () => sound.setAttribute('aria-pressed', String(!music.paused)))
  }
  const observer = new MutationObserver(() => {
    if (!title.classList.contains('hidden')) return
    observer.disconnect()
    lifetime.abort()
    sync()
    loading?.()
    if (music.src) {
      music.removeAttribute('src')
      music.load()
    }
    setTimeout(() => discard(view), 600)
  })
  observer.observe(title, {attributes:true, attributeFilter:['class']})
  $('.film-tools').hidden = false
  current = stage(first, 0, 0)
  sync()
})()

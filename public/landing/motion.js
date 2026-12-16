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
  const near = $('.subject'), far = $('.distance'), lights = $('.glow')
  const pause = $('#film-pause'), sound = $('#film-sound'), tilt = $('#tilt')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const lifetime = new AbortController()
  const listen = (target, type, fn) => target.addEventListener(type, fn, {signal: lifetime.signal})
  const root = new URL('.', document.currentScript.src)
  const music = new Audio()
  music.loop = true
  const duration = 4175
  let elapsed = 0, previous = 0, current = 0, frame = 0
  let playing = !reduced.matches && !navigator.connection?.saveData
  let tx = 0, ty = 0, dx = 0, dy = 0
  let baseline, next, listening = false
  const mix = (a,b,t) => a+(b-a)*t
  const clamp = x => Math.max(0, Math.min(1,x))
  const limit = x => Math.min(1, Math.max(-1,x))
  const pulse = t => .5+.24*Math.sin(t*7)+.17*Math.sin(t*13.4)+.09*Math.cos(t*18)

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
  const plume=$('.subject canvas').getContext('2d')
  function smoke(t){
   plume.clearRect(0,0,720,405)
   // Small curls rise from the offering bowl and drift in the draught.
   for(let i=0;i<78;i++){
    const u=(i/78+t*.26)%1
    const y=212-153*u
    const x=172+u*(15*Math.sin(10*u-1.6*t)+8*Math.sin(17*u-2.7*t)+11)
    const r=4+u*18
    const glow=plume.createRadialGradient(x,y,0,x,y,r)
    glow.addColorStop(0,'rgba(239,221,194,'+(.15*(1-u)) +')')
    glow.addColorStop(1,'rgba(219,201,187,0)')
    plume.fillStyle=glow;plume.fillRect(x-r,y-r,2*r,2*r)
   }
  }

  function move(layer, track, progress, travel) {
    const [a,b] = track
    const scale = mix(a[0], b[0], progress) + .05
    const x = mix(a[1], b[1], progress) + dx * travel
    const y = mix(a[2], b[2], progress) + dy * travel
    layer.style.transform = `translate3d(${x}%,${y}%,0) scale(${scale})`
  }

  function paint() {
    const s = shots[current], p = elapsed / duration, t = elapsed / 1000
    const f = p + .042 * Math.sin(2 * Math.PI * p)
    move(near, s.front, f, -2.35)
    move(far, s.back, f, 1)
    const focus = clamp((f - .06) * 1.62)
    const blur = Math.round(mix(...s.focus, focus * focus * (3 - 2 * focus)) * 2) / 2
    far.style.filter = `brightness(1.09) saturate(.91) blur(${blur}px)`
    lights.style.opacity = .58 + pulse(t) * .42
    if (s.id === 'd') {
      if (plume) smoke(t)
      view.style.setProperty('--focus', (73 + 24 * f) + '%')
    }
    view.style.opacity = !playing ? 1 : next?.ready ? Math.min(1, (duration - elapsed) / 350) :
      Math.min(1, .52 + elapsed / 550)
  }

  function compose() {
    const s = shots[current]
    view.style.setProperty('--focus', s.anchor + '%')
    $('.subject canvas').hidden = s.id !== 'd'
    lights.style.background = s.fires.map(([x,y,size,alpha]) =>
      `radial-gradient(ellipse ${size}% ${size*1.78}% at ${x}% ${y}%,rgba(255,138,53,${alpha}),rgba(245,99,36,${alpha*.3}) 36%,transparent 80%)`
    ).join(',')
  }

  // Keep only the current pair and one upcoming shot decoded. Never hold a
  // black frame or send an image failure to the game's boot error handler.
  function preload(index) {
    const images = ['front','back'].map(side => {
      const img = new Image()
      img.fetchPriority = 'low'
      img.src = new URL(shots[index].id + '-' + side + '.webp', root)
      return img
    })
    const pending = next = {index, images, ready:false}
    Promise.all(images.map(img => img.decode())).then(() => {
      pending.ready = true
    }).catch(() => { pending.failed = true })
  }

  function tick(now) {
    // Leave time for the game to initialise, including on 120 Hz phones.
    if (previous && now - previous < 31) {
      frame = requestAnimationFrame(tick)
      return
    }
    const dt = previous ? now - previous : 0
    previous = now
    const ease = 1 - Math.exp(-dt / 125)
    dx += (tx - dx) * ease
    dy += (ty - dy) * ease
    // A slow image used to restart the same shot, and a missing image
    // blocked the entire rotation. Hold before the fade and skip failed pairs.
    elapsed += dt
    if (!next && elapsed >= 500) preload((current + 1) % shots.length)
    if (next?.failed) {
      const index = (next.index + 1) % shots.length
      if (index !== current) preload(index)
    }
    if (!next?.ready) {
      elapsed = Math.min(elapsed, duration - 350)
    } else if (elapsed >= duration) {
      current = next.index
      near.querySelector('img').replaceWith(next.images[0])
      far.querySelector('img').replaceWith(next.images[1])
      next = null
      elapsed = 0
      compose()
    }
    paint()
    frame = requestAnimationFrame(tick)
  }

  // Accelerations including gravity are in device axes. Measure changes
  // relative to how the phone is held, and re-centre on screen rotation.
  function motion({accelerationIncludingGravity: a}) {
    if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.y)) return
    const angle = screen.orientation?.angle ?? window.orientation ?? 0
    const r = angle * Math.PI / 180
    const x = a.x * Math.cos(r) - a.y * Math.sin(r)
    const y = a.x * Math.sin(r) + a.y * Math.cos(r)
    const z = a.z ?? 0
    if (!baseline || baseline.angle !== angle) baseline = {x, y, z, angle}
    tx = limit((x - baseline.x) / 3)
    // When held upright, pitch changes gravity on Z much more than on Y.
    const norm = Math.hypot(baseline.y, baseline.z)
    const pitch = norm > 1 ? (y * baseline.z - z * baseline.y) / norm : y - baseline.y
    ty = limit(-pitch / 3)
  }
  const sensor = window.isSecureContext && navigator.maxTouchPoints && window.DeviceMotionEvent
  let enabled = !!sensor && !sensor.requestPermission
  function sync() {
    cancelAnimationFrame(frame)
    previous = 0
    const active = playing && !document.hidden && !lifetime.signal.aborted
    if (active) frame = requestAnimationFrame(tick)
    else if (!lifetime.signal.aborted) paint()
    if (listening !== (active && enabled)) {
      listening = active && enabled
      baseline = undefined
      tx = ty = 0
      if (listening) window.addEventListener('devicemotion', motion)
      else window.removeEventListener('devicemotion', motion)
    }
    tilt.hidden = !sensor || !playing
    tilt.setAttribute('aria-pressed', String(enabled))
    pause.setAttribute('aria-pressed', String(!playing))
    if (document.hidden || lifetime.signal.aborted) music.pause()
  }

  listen(tilt, 'click', async () => {
    try {
      if (enabled) enabled = false
      else if (sensor.requestPermission) enabled = await sensor.requestPermission() === 'granted'
      else enabled = true
    } catch { enabled = false }
    sync()
  })
  listen(window, 'pointermove', e => {
    if (playing && e.pointerType === 'mouse') {
      tx = limit(2 * e.clientX / innerWidth - 1)
      ty = limit(2 * e.clientY / innerHeight - 1)
    }
  })
  listen(document.documentElement, 'pointerleave', () => { tx = ty = 0 })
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
    next = null
    if (music.src) {
      music.removeAttribute('src')
      music.load()
    }
    setTimeout(() => view.remove(), 600)
  })
  observer.observe(title, {attributes:true, attributeFilter:['class']})
  $('.film-tools').hidden = false
  compose()
  sync()
})()

// iOS Web Audio can report "running" while the ringer switch silences its output.
// Use the actual recording on the media channel, preserving a single player per page.
window.createPurrTrack = function (src, onState, allowed) {
  const nav = window.navigator
  const appleTouch = /iPhone|iPad|iPod/.test(nav.userAgent) ||
    (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1)
  // Some in-app browsers use a desktop UA even on touch devices.
  if (!appleTouch && !/wxwork|MicroMessenger/i.test(nav.userAgent)) return null

  const player = document.createElement('audio')
  player.preload = 'none'
  player.loop = true
  player.setAttribute('playsinline', '')
  let held = false
  let enabled = false
  let starting = false
  let preview = false
  let timer
  let ticket = 0
  let deadline
  const clearDeadline = () => window.clearTimeout?.(deadline)
  const fallback = document.getElementById?.('purrFallback')
  if (fallback) {
    player.controls = true
    player.setAttribute('aria-label', '猫咪呼噜原声 / Cat purr recording')
    fallback.querySelector('.native-player').append(player)
    fallback.addEventListener('toggle', () => {
      if (fallback.open) {
        if (enabled || starting) disable()
        player.loop = false
        if (!player.hasAttribute('src') || player.error) player.src = src
      } else {
        pause()
        player.loop = true
      }
    })
  }

  function pause() {
    ++ticket
    clearDeadline()
    clearTimeout(timer)
    preview = starting = false
    player.pause()
  }

  function disable(error = false) {
    enabled = false
    held = false
    pause()
    if (error && fallback) fallback.open = true
    onState(false, error)
  }

  function play(sample = false) {
    if (document.hidden || !allowed() || starting) return
    if (fallback?.open) {
      player.pause()
      fallback.open = false
      player.loop = true
    }
    const current = ++ticket
    starting = true
    const fail = () => {
      if (ticket === current) disable(true)
    }
    deadline = window.setTimeout?.(fail, 10000)
    // Start inside the user's event. Network and decoding can take longer than the preview.
    try {
      if (!player.hasAttribute('src') || player.error) player.src = src
      const ready = player.play()
      const began = () => {
        if (ticket !== current) return
        clearDeadline()
        starting = false
        if (document.hidden || !allowed()) { pause(); return }
        enabled = true
        onState(true, false)
        if (sample) {
          preview = true
          clearTimeout(timer)
          timer = setTimeout(() => {
            preview = false
            if (!held) pause()
          }, 3000)
        }
      }
      if (ready) ready.then(began, fail)
      else player.addEventListener('playing', began, {once:true})
    } catch { fail() }
  }

  function touch(active) {
    if (held === active) return
    held = active
    if (active && enabled && player.paused) play()
    if (!active && !preview && enabled) pause()
  }

  function stop() {
    held = false
    pause()
  }

  player.addEventListener('error', () => {
    if (player.error && (starting || enabled)) disable(true)
  })
  // An interruption (call, output change or host pause) must remain recoverable.
  player.addEventListener('pause', () => {
    if (player.paused && (preview || held) && enabled && !starting) disable()
  })
  document.addEventListener('freeze', stop)
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() })
  window.addEventListener('pagehide', stop)
  window.addEventListener('blur', stop)

  return {
    get element() { return player },
    get enabled() { return enabled },
    get starting() { return starting },
    get playing() { return enabled && !player.paused },
    preview: () => play(true),
    touch, stop, disable
  }
}

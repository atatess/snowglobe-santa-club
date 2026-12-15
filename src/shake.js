// A sweep is a rotation. Only fast, deliberate changes of direction count as a shake.
export function gesture(x, y, width, time) {
  const start = [x, y],
    edge = [x, y],
    direction = [0, 0],
    runs = [0, 0],
    last = [time, time]
  let moved = false,
    fired = false
  const step = Math.max(20, Math.min(54, width * 0.08))
  return {
    get moved() {
      return moved
    },
    push(x, y, t) {
      if (Math.hypot(x - start[0], y - start[1]) > 7) moved = true
      if (fired) return false
      for (let i = 0; i < 2; i++) {
        const at = i ? y : x
        if (t - last[i] > 390) {
          direction[i] = runs[i] = 0
          edge[i] = at
          last[i] = t
        }
        const delta = at - edge[i],
          sign = Math.sign(delta)
        if (direction[i] === sign) {
          edge[i] = at
          continue
        }
        if (Math.abs(delta) < step) continue
        edge[i] = at
        direction[i] = sign
        last[i] = t
        if (++runs[i] >= 3) {
          fired = true
          return true
        }
      }
      return false
    },
  }
}

// Look for opposed acceleration peaks. Reject slow turns, a single bump and stale samples.
export function detector() {
  let gravity,
    peak,
    previous = -1000,
    blockUntil = 0
  return (event, now) => {
    if (now < blockUntil) return false
    const direct = event.acceleration,
      raw = event.accelerationIncludingGravity
    if (now - previous > 520) {
      gravity = undefined
      peak = undefined
    }
    const dt = Math.max(1, Math.min(120, now - previous))
    previous = now
    const a = [direct?.x, direct?.y, direct?.z]
    if (!a.every(Number.isFinite)) {
      const b = [raw?.x, raw?.y, raw?.z]
      if (!b.every(Number.isFinite)) return false
      if (!gravity) {
        gravity = b
        return false
      }
      for (let i = 0; i < 3; i++) {
        a[i] = b[i] - gravity[i]
        gravity[i] += a[i] * (1 - Math.exp(-dt / 280))
      }
    }
    const m = Math.hypot(...a)
    if (m < 8) return false
    const v = a.map((x) => x / m)
    const gap = peak ? now - peak.time : Infinity
    if (gap < 58) return false
    if (gap < 420 && v.reduce((s, x, i) => s + x * peak.v[i], 0) < -0.47) {
      if (m + peak.m >= 23 || peak.second) {
        blockUntil = now + 2150
        peak = gravity = undefined
        return true
      }
      peak = { v, time: now, m, second: true }
    } else peak = { v, time: now, m }
    return false
  }
}

export function phoneShake(run) {
  const api = window.DeviceMotionEvent
  const supported = !!api && (navigator.maxTouchPoints > 0 || matchMedia('(pointer:coarse)').matches)
  const ask = typeof api?.requestPermission === 'function'
  let preference
  try {
    preference = localStorage.getItem('sg-motion')
  } catch {}
  let enabled = !!supported && (!ask || preference === 'on') && preference !== 'off'
  let active = false,
    paused = false,
    detect = detector(),
    seen = false
  function listen(event) {
    if (document.hidden || paused) return
    if (
      !seen &&
      (Number.isFinite(event.acceleration?.x) || Number.isFinite(event.accelerationIncludingGravity?.x))
    ) {
      seen = true
      if (ask) window.dispatchEvent(new Event('motionready'))
    }
    if (detect(event, performance.now())) run()
  }
  function sync() {
    const next = enabled && !paused && !document.hidden
    if (next === active) return
    active = next
    detect = detector()
    if (active) window.addEventListener('devicemotion', listen, { passive: true })
    else window.removeEventListener('devicemotion', listen)
  }
  document.addEventListener('visibilitychange', sync)
  sync()
  return {
    supported,
    get enabled() {
      return enabled && (!ask || seen || preference === 'allowed')
    },
    get offer() {
      return supported && ask && preference !== 'off' && !this.enabled
    },
    pause(value) {
      paused = value
      sync()
    },
    async toggle() {
      if (!supported) return false
      const turnOn = !this.enabled
      if (turnOn && ask) {
        try {
          if ((await api.requestPermission()) !== 'granted') return false
        } catch {
          return false
        }
      }
      enabled = turnOn
      preference = turnOn ? 'allowed' : 'off'
      try {
        localStorage.setItem('sg-motion', turnOn ? 'on' : 'off')
      } catch {}
      sync()
      return true
    },
  }
}

export function bindGlobe(button, scene, activate) {
  let touch,
    skipClick = false
  const reset = () => {
    if (touch) scene()?.release()
    touch = null
  }
  button.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    skipClick = false
    touch = {
      id: e.pointerId,
      x: e.clientX,
      trace: gesture(e.clientX, e.clientY, button.clientWidth, e.timeStamp),
    }
    scene()?.grab()
    button.setPointerCapture(e.pointerId)
  }
  button.onpointermove = (e) => {
    if (!e.isPrimary) return
    const width = button.clientWidth
    if (!touch || touch.id !== e.pointerId) {
      if (e.pointerType === 'mouse')
        scene()?.lean(((e.clientX - button.getBoundingClientRect().left) / width) * 2 - 1)
      return
    }
    const fired = touch.trace.push(e.clientX, e.clientY, e.timeStamp)
    skipClick = touch.trace.moved
    if (fired) {
      reset()
      activate('drag')
      return
    }
    if (skipClick) scene()?.turn(((e.clientX - touch.x) * 6) / width)
    touch.x = e.clientX
  }
  button.onpointerleave = () => scene()?.lean(0)
  button.onpointerup = (e) => {
    if (touch?.id !== e.pointerId) return
    skipClick = touch.trace.moved
    reset()
  }
  button.onpointercancel = button.onlostpointercapture = (e) => {
    if (touch?.id === e.pointerId) reset()
  }
  button.onclick = (e) => {
    if (!skipClick || !e.detail) activate('tap')
    skipClick = false
  }
  button.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      scene()?.nudge(e.key === 'ArrowLeft' ? -1 : 1)
    }
  }
  return reset
}

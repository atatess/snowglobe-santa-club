// A short atmospheric pass. Allocate the transparent buffers only during a shake.
const tau = Math.PI * 2,
  { sin, cos, random } = Math
const clamp = (n) => Math.max(0, Math.min(1, n))
function star(ctx, x, y, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x, y, x + r * 0.73, y)
  ctx.quadraticCurveTo(x, y, x, y + r)
  ctx.quadraticCurveTo(x, y, x - r * 0.73, y)
  ctx.quadraticCurveTo(x, y, x, y - r)
  ctx.fill()
}
function canvas(parent, id, w, h) {
  const el = document.createElement('canvas')
  el.className = 'spectacle'
  el.id = id
  el.setAttribute('aria-hidden', 'true')
  parent.append(el)
  const density = Math.min(devicePixelRatio, 1.45, 1740 / Math.max(w, h))
  el.width = Math.ceil(w * density)
  el.height = Math.ceil(h * density)
  const ctx = el.getContext('2d')
  ctx.scale(density, density)
  return ctx
}
function curtain(tones) {
  const sheet = document.createElement('canvas')
  sheet.width = 700
  sheet.height = 350
  const c = sheet.getContext('2d')
  for (let i = 0; i < 700; i++) {
    const u = i / 700
    const y = 210 + 42 * sin(10 * u) + 19 * sin(u * 24) + 11 * cos(u * 40)
    const size = 154 + 42 * sin(18 * u) + 13 * random()
    const ray = c.createLinearGradient(i, y - size, i, y + 28)
    ray.addColorStop(0, tones[0] + '00')
    ray.addColorStop(0.56, tones[0] + '68')
    ray.addColorStop(0.89, tones[1] + 'cb')
    ray.addColorStop(1, tones[1] + '00')
    c.globalAlpha = 0.46 + 0.19 * random() + 0.15 * sin(i * 0.31) + 0.14 * sin(i * 0.11)
    c.fillStyle = ray
    c.fillRect(i, 0, 1, 350)
  }
  return sheet
}
let stop = () => {}
export function endShow() {
  stop()
}
export function celebrate(anchor, start, variant, soft) {
  stop()
  const world = document.getElementById('world')
  const bounds = world.getBoundingClientRect(),
    globe = anchor.getBoundingClientRect()
  const w = bounds.width,
    h = bounds.height,
    d = globe.width
  const x = globe.left - bounds.left + d / 2,
    y = globe.top - bounds.top + d * 0.455
  const back = canvas(world, 'aurora', w, h)
  const front = canvas(document.body, 'stardust', w, h)
  let frame, delay
  stop = () => {
    cancelAnimationFrame(frame)
    clearTimeout(delay)
    back.canvas.remove()
    front.canvas.remove()
    anchor.classList.remove('enchanted', 'gentle')
    stop = () => {}
  }
  anchor.classList.add(soft ? 'gentle' : 'enchanted')
  const palette = [
    ['#37a8ff', '#38ffce', '#ffd870'],
    ['#9965ff', '#ff81d8', '#ffe296'],
    ['#317dff', '#82faff', '#ff91c3'],
  ][variant % 3]
  const veil = curtain(palette)
  if (soft) {
    back.drawImage(veil, 0, 0, w, h)
    for (let i = 0; i < 14; i++) {
      const a = (tau * i) / 14
      star(front, x + cos(a) * d * 0.45, y + sin(a) * d * 0.45, 5 + (i % 5), '#ffdf78')
    }
    delay = setTimeout(endShow, 1700)
    return
  }
  const count = w < 680 ? 140 : 225
  const bits = Array.from({ length: count }, (_, i) => {
    const a = i * 2.39996,
      r = random() ** 0.6
    return {
      a,
      r,
      hue: i % 6 === 0 ? palette[2] : i % 3 === 0 ? palette[1] : '#fffdf3',
      k: random(),
      span: 1.2 + random() * 2.45,
    }
  })
  const skies = [
    [0.14, 0.23, 0.44],
    [0.8, 0.19, 0.84],
    [0.49, 0.36, 1.24],
    [0.1, 0.6, 1.7],
    [0.9, 0.49, 2.16],
    [0.43, 0.16, 2.5],
  ]
  const plume = Math.min(w * 0.33, h * 0.24)
  function paint(ms) {
    if (document.hidden || document.querySelector('#sheet').open || Math.abs(world.clientWidth - w) > 3)
      return endShow()
    const t = Math.max(0, (ms - start) * 0.001)
    if (t > 4.8) return endShow()
    back.clearRect(0, 0, w, h)
    front.clearRect(0, 0, w, h)
    const strength = clamp(t * 2.15) * clamp((4.75 - t) / 2)
    back.globalCompositeOperation = 'lighter'
    back.globalAlpha = strength * 0.86
    back.drawImage(veil, -w * (0.2 + 0.18 * sin(t * 1.33)), -0.26 * h, 1.56 * w, 1.06 * h)
    back.globalAlpha = strength * 0.45
    back.drawImage(veil, -w * (0.48 + 0.42 * cos(t * 0.92)), -0.03 * h, 2 * w, 1.1 * h)
    const halo = back.createRadialGradient(x, y, 0.21 * d, x, y, 0.74 * d)
    halo.addColorStop(0, palette[0] + '00')
    halo.addColorStop(0.52, palette[1] + 'c8')
    halo.addColorStop(1, palette[0] + '00')
    back.globalAlpha = strength * 0.73
    back.fillStyle = halo
    back.fillRect(x - d, y - d, d * 2, d * 2)
    // Golden comet tails expand out of the glass and drift down under gravity.
    for (let i = 0; i < skies.length; i++) {
      const [fx, fy, at] = skies[i],
        age = t - at
      if (age < -0.45 || age > 1.58) continue
      const cx = w * fx,
        cy = h * fy
      if (age < 0) {
        const a = clamp((age + 0.45) / 0.45),
          u = x + (cx - x) * a,
          v = y + (cy - y) * a - d * 0.14 * sin(Math.PI * a)
        const g = back.createLinearGradient(x, y, u, v)
        g.addColorStop(0, '#ffde7100')
        g.addColorStop(0.74, '#ffde7111')
        g.addColorStop(1, '#fff3b3')
        back.globalAlpha = a
        back.strokeStyle = g
        back.lineWidth = 2.3
        back.beginPath()
        back.moveTo(x, y)
        back.quadraticCurveTo((x + u) / 2, (y + v) / 2 - d * 0.21 * a, u, v)
        back.stroke()
        star(back, u, v, 11, '#fff1a5')
        continue
      }
      const fade = clamp((1.54 - age) * 1.3)
      const reach = plume * (i % 2 ? 0.72 : 0.93)
      for (let j = 0; j < 52; j++) {
        const v = (j * tau) / 52 + i * 1.33,
          range = reach * (j % 2 ? 0.95 : 0.58) * (0.96 + 0.09 * cos(j * 37))
        const radius = range * (1 - Math.exp(-age * 2.5))
        const a = cx + cos(v) * radius,
          b = cy + sin(v) * radius + age * age * reach * 0.38
        const tail = range * 0.184 * Math.exp(-age * 2.75)
        back.globalAlpha = fade * (0.78 + 0.22 * cos(j + age * 13))
        back.strokeStyle = j % 4 === 0 ? '#ffffff' : palette[(i + 1) % 3]
        back.lineWidth = 1.65
        back.beginPath()
        back.moveTo(a, b)
        back.lineTo(a - cos(v) * tail, b - sin(v) * tail - 5 * age)
        back.stroke()
        if (j % 3 === 0) star(back, a, b, 3 + 3 * fade, '#fff8c7')
      }
    }
    for (let i = 0; i < bits.length; i++) {
      const p = bits[i],
        age = t - 0.15 - p.k * 0.78,
        u = age / p.span
      if (u < 0 || u > 1) continue
      const swirl = p.a + (variant % 2 ? -1 : 1) * 1.25 * (1 - (1 - u) ** 3)
      const radius = d * (0.28 + 0.2 * p.k) + (1 - (1 - u) ** 3) * p.r * Math.max(w * 0.63, d * 0.74)
      const a = x + cos(swirl) * radius,
        b = y + sin(swirl) * radius + u * u * h * 0.59 - u * h * 0.18
      const size = (1.25 + 3 * p.r) * (0.6 + u)
      front.globalAlpha = clamp(u * 8) * clamp((1 - u) * 2.6) * (0.6 + 0.29 * sin(p.a + t * 6))
      if (i % 4 === 0) star(front, a, b, size * 2.34, p.hue)
      else {
        front.fillStyle = p.hue
        front.beginPath()
        front.arc(a, b, size * 0.65, 0, tau)
        front.fill()
      }
    }
    // Two trails pass alternately behind and in front of the globe.
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 74; i++) {
        const time = t - i * 0.0057
        if (time < 0.14 || time > 3.71) continue
        const q = (time - 0.14) / 3.57,
          a = (variant % 2 ? -1 : 1) * q * tau * 2.25 + Math.PI * j
        const rad = d * (0.35 + 0.19 * sin(q * Math.PI))
        const xx = x + rad * cos(a),
          yy = y + rad * 0.32 * sin(a) + d * (0.4 - 0.8 * q) - d * 0.16 * cos(a)
        const ctx = sin(a) > 0 ? front : back
        ctx.globalAlpha = clamp(q * 9) * clamp((1 - q) * 6) * (1 - i / 74)
        const size = (1 - i / 74) * (1.6 + Math.min(2, d / 360))
        if (i === 0) star(ctx, xx, yy, 14, '#fff7c6')
        ctx.fillStyle = j ? palette[1] : palette[2]
        ctx.beginPath()
        ctx.arc(xx, yy, size, 0, tau)
        ctx.fill()
        if (i % 4 === 0) star(ctx, xx + sin(i * 3.12) * 11, yy + cos(i * 4.71) * 15, 5, '#fffaed')
      }
    }
    frame = requestAnimationFrame(paint)
  }
  frame = requestAnimationFrame(paint)
}

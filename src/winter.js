const world = document.querySelector('#world'),
  sky = document.querySelector('#sky'),
  snow = document.querySelector('#snow')
let w,
  h,
  density,
  rand = 1,
  s,
  g,
  flakes = [],
  shine = [],
  time = 0,
  last = 0,
  storm = 0
const random = () => (rand = (Math.imul(1664525, rand) + 1013904223) >>> 0) / 4294967296
const { sin, cos, PI } = Math,
  reduce = matchMedia('(prefers-reduced-motion: reduce)')
function dot(c, x, y, r, col) {
  c.fillStyle = col
  c.beginPath()
  c.arc(x, y, r, 0, PI * 2)
  c.fill()
}
function poly(col, ...v) {
  g.fillStyle = col
  g.beginPath()
  for (let j = 0; j < v.length; j += 2) g.lineTo(v[j], v[j + 1])
  g.fill()
}
function glow(c, x, y, v, b) {
  const a = c.createRadialGradient(x, y, 0, x, y, v)
  a.addColorStop(0, b)
  a.addColorStop(1, 'transparent')
  c.fillStyle = a
  c.fillRect(x - v, y - v, 2 * v, 2 * v)
}
function pine(x, y, u, tint, lit = false) {
  const width = u * (0.12 + random() * 0.09)
  g.fillStyle = tint
  g.fillRect(x - u * 0.018, y - u * 0.77, u * 0.036, u * 0.8)
  for (let i = 0; i < 11; i++) {
    let v = (i + 1) / 11,
      yy = y - u + u * v * 0.902,
      r = width * (0.19 + 0.81 * v)
    for (let a of [-1, 1]) {
      const dx = a * r * (0.74 + random() * 0.24)
      poly(
        tint,
        x,
        y - u + u * (v - 0.27) * 0.9 + u * 0.076,
        x + dx * 0.77,
        yy - u * 0.021,
        x + dx,
        yy + u * 0.013,
        x + dx * 0.63,
        yy,
        x + dx * 0.72,
        yy + u * 0.027,
        x + dx * 0.33,
        yy + u * 0.012,
        x,
        yy + u * 0.064,
      )
      if (lit && random() < 0.47) {
        let X = x + dx * random(),
          Y = yy - u * 0.02
        glow(g, X, Y, u * 0.04, '#ffad3499')
        dot(g, X, Y, u * 0.006, '#ffe39a')
      }
    }
  }
}
function house(x, y, size) {
  let a = size
  g.fillStyle = '#153568'
  g.fillRect(x - a * 0.52, y - a * 0.58, a * 1.04, a * 0.6)
  g.fillRect(x + a * 0.27, y - a * 0.98, a * 0.13, a * 0.47)
  poly('#18376d', x - a * 0.69, y - a * 0.51, x, y - a * 1.16, x + a * 0.69, y - a * 0.51)
  poly(
    '#bddffe',
    x - a * 0.72,
    y - a * 0.5,
    x,
    y - a * 1.19,
    x + a * 0.69,
    y - a * 0.52,
    x + a * 0.49,
    y - a * 0.54,
    x,
    y - a * 0.98,
    x - a * 0.51,
    y - a * 0.53,
  )
  for (let [X, Y] of [
    [-0.31, -0.27],
    [0.19, -0.27],
    [-0.05, -0.73],
  ]) {
    glow(g, x + a * X, y + a * Y, a * 0.53, '#ffa6318a')
    g.fillStyle = '#ffd37b'
    g.fillRect(x + a * X, y + a * Y, a * 0.128, a * 0.156)
  }
}
function backdrop() {
  w = world.clientWidth
  h = world.clientHeight
  density = Math.min(devicePixelRatio, 2)
  rand = 35464
  for (let c of [sky, snow]) {
    c.width = w * density
    c.height = h * density
    c.getContext('2d').scale(density, density)
  }
  g = sky.getContext('2d')
  s = snow.getContext('2d')
  let mobile = w < 780
  const gradient = g.createLinearGradient(0, 0, w * 0.17, h)
  for (let [v, c] of [
    [0, '#091835'],
    [0.41, '#102c60'],
    [0.69, '#20539b'],
    [0.86, '#5586ce'],
    [1, '#accdff'],
  ])
    gradient.addColorStop(v, c)
  g.fillStyle = gradient
  g.fillRect(0, 0, w, h)
  glow(g, w * 0.748, h * 0.44, w * 0.56, '#1368b777')
  glow(g, w * 0.036, h * 0.75, w * 0.52, '#0a275dce')
  // Layers of northern lights
  g.save()
  g.globalCompositeOperation = 'screen'
  for (let i = 0; i < 2; i++) {
    for (let x = 0; x < w + 3; x += 2) {
      const u = x / w,
        y = h * (0.415 + 0.16 * cos(u * 5.71 + 0.38) + 0.064 * sin(u * 10) + 0.11 * sin(u * 4.1) + i * 0.112)
      const a = 0.029 + 0.142 * (0.51 + 0.49 * sin(7.7 * u + 2)) + 0.021 * random()
      const slope = h * (0.14 + 0.068 * sin(u * 9.45) + i * 0.04)
      let l = g.createLinearGradient(x, y - slope, x, y + slope * 0.48)
      l.addColorStop(0, 'transparent')
      l.addColorStop(0.62, i ? '#649bff' : '#20e3d3')
      l.addColorStop(0.99, 'transparent')
      g.globalAlpha = a * (mobile ? 0.65 : 1) * Math.min(1, u * 1.56)
      g.fillStyle = l
      g.fillRect(x, 0, 2, h)
    }
  }
  g.restore()
  shine = []
  for (let i = 0; i < (w * h) / 2490; i++) {
    let x = random() * w,
      y = random() * h * 0.86,
      k = random()
    dot(g, x, y, 0.25 + k * 0.93, 'rgba(213,241,255,' + (0.1 + 0.68 * random()) + ')')
    if (k > 0.955) shine.push([x, y, 1.8 + random() * 4, i])
  }
  for (let i = 0; i < 3; i++) {
    const base = (u) =>
      h * (0.827 + i * 0.047 + sin(u * 7 + i * 0.7) * 0.031 + cos(u * 16 + i * 1.56) * 0.017) -
      Math.pow(Math.abs(u - 0.5) * 2, 3) * h * 0.116
    const tint = ['#2c5793', '#1a407a', '#102e61'][i]
    for (let x = -4; x < w + 8; x += 2) {
      let y = base(x / w)
      g.fillStyle = tint
      g.fillRect(x, y, 2.5, h - y)
      if (x % 6 === 0) pine(x, y + 3, h * (0.016 + i * 0.007 + random() * 0.06), tint)
    }
    if (i === 1)
      for (let u of [0.07, 0.135, 0.392, 0.432, 0.483, 0.526, 0.91, 0.958])
        house(u * w, base(u) + 6, h * (0.021 + random() * 0.028))
  }
  const size = Math.min(w / 1470, h / 880) * 1.05
  for (let side of [-1, 1])
    for (let j = 0; j < 16; j++) {
      const x = random() ** 2 * w * 0.166
      pine(
        side === -1 ? x : w - x,
        0.956 * h,
        h * (0.083 + 0.34 * (1 - x / (w * 0.17)) * random()) * (mobile ? 0.6 : 1),
        '#0b2450',
        j % 5 === 0,
      )
    }
  for (let i = 0; i < 2; i++) {
    let y = h * (0.904 + i * 0.04)
    g.beginPath()
    g.moveTo(0, y - h * 0.044)
    g.bezierCurveTo(0.18 * w, y + h * 0.009, 0.33 * w, y + h * 0.014, w * 0.48, y)
    g.bezierCurveTo(w * 0.64, y - h * 0.019, w * 0.763, y + h * 0.037, w, y - h * 0.081)
    g.lineTo(w, h)
    g.lineTo(0, h)
    const a = g.createLinearGradient(0, y - h * 0.035, 0, h)
    a.addColorStop(0, i ? '#e0eeff' : '#90b7f2')
    a.addColorStop(1, i ? '#a1c6f5' : '#567fc0')
    g.fillStyle = a
    g.fill()
  }
  for (let i = 0; i < w * 0.37; i++)
    dot(g, random() * w, h * (0.946 + 0.054 * random()), random() * 1.8, '#ffffff66')
  pine(5, h * 1.037, 335 * size, '#081e41', true)
  pine(w + 12, h * 1.032, 392 * size, '#081e41', true)
  pine(w * 0.052, h * 1.066, 220 * size, '#102955')
  pine(w * 0.94, h * 1.05, 256 * size, '#0c2550')
  flakes = []
  for (let i = 0; i < Math.min(210, (w * h) / 6330); i++)
    flakes.push({
      x: random() * w,
      y: random() * h,
      i,
      r: 0.7 + random() ** 2.5 * 3.6,
      a: 0.24 + random() * 0.58,
    })
  render(0, true)
}
function render(ms, once = false) {
  if (!once) requestAnimationFrame(render)
  if (!once && (ms - last < 32 || document.hidden || reduce.matches)) return
  const dt = once ? 0 : Math.min(0.06, (ms - last) / 1000)
  if (!once) last = ms
  time += dt
  storm = Math.max(0, storm - dt)
  s.clearRect(0, 0, w, h)
  for (let [x, y, r, i] of shine) {
    let b = 0.51 + 0.43 * sin(time * 1.6 + i)
    s.globalAlpha = b
    s.fillStyle = 'white'
    s.beginPath()
    s.moveTo(x, y - r)
    s.quadraticCurveTo(x, y, x + r * 0.76, y)
    s.quadraticCurveTo(x, y, x, y + r)
    s.quadraticCurveTo(x, y, x - r * 0.76, y)
    s.quadraticCurveTo(x, y, x, y - r)
    s.fill()
  }
  const k = time % 13
  if (k > 2 && k < 3.6) {
    const p = (k - 2) / 1.6,
      u = (0.86 - 0.29 * p) * w,
      v = (0.036 + 0.182 * p) * h
    const line = s.createLinearGradient(u, v, u + 0.13 * w, v - 0.081 * h)
    s.globalAlpha = 0.89 * sin(p * PI)
    line.addColorStop(0, '#ffffff')
    line.addColorStop(1, '#8dd6ff00')
    s.strokeStyle = line
    s.lineWidth = 1.6
    s.beginPath()
    s.moveTo(u, v)
    s.lineTo(u + 0.13 * w, v - 0.081 * h)
    s.stroke()
    glow(s, u, v, 11, '#cdf3ff')
    dot(s, u, v, 2, 'white')
  }
  for (let f of flakes) {
    let v = dt * (1 + storm * 3)
    f.x = (f.x + (4 + 7 * sin(f.i + time * 0.7)) * v + w) % w
    f.y = (f.y + (7 + f.r * 5) * v) % h
    s.globalAlpha = f.a
    if (f.r > 3.8) glow(s, f.x, f.y, 2 * f.r, '#ffffffed')
    else dot(s, f.x, f.y, f.r, '#e4f5ff')
  }
  s.globalAlpha = 1
}
backdrop()
new ResizeObserver(backdrop).observe(world)
requestAnimationFrame(render)
window.addEventListener('jingle', () => (storm = 1.35))
export function party() {
  if (reduce.matches) return
  const c = document.querySelector('#confetti'),
    ctx = c.getContext('2d')
  let W = c.clientWidth,
    H = c.clientHeight
  c.width = W * 2
  c.height = H * 2
  ctx.scale(2, 2)
  const drops = Array.from({ length: 126 }, (_, i) => ({
    x: W / 2,
    y: H / 2,
    v: (Math.random() - 0.5) * 0.94 * Math.min(W, 1100),
    u: -Math.random() * 690 - 100,
    l: Math.random() * 6,
    color: ['#ff3949', '#ffc12f', '#1bcaa9', '#519aff', '#ff6e91', '#ffeda7'][i % 6],
  }))
  let start = performance.now()
  c.dataset.party = String(start)
  function paint(ms) {
    if (c.dataset.party !== String(start)) return
    let t = (ms - start) * 0.001
    ctx.clearRect(0, 0, W, H)
    for (let a of drops) {
      ctx.save()
      ctx.translate(a.x + a.v * t, a.y + a.u * t + 417 * t * t)
      ctx.rotate(t * 8 + a.l)
      ctx.fillStyle = a.color
      ctx.fillRect(-4, -6, 8 * sin(a.l + t * 10), 12)
      ctx.restore()
    }
    if (t < 2.6) requestAnimationFrame(paint)
    else ctx.clearRect(0, 0, W, H)
  }
  requestAnimationFrame(paint)
}

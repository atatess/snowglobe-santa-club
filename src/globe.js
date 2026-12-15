import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const { PI, sin, cos, pow } = Math,
  TAU = 2 * PI
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const canvas = document.getElementById('globe'),
  button = document.getElementById('spin')
let r,
  scene,
  camera,
  root,
  diorama,
  wave,
  figure,
  parcels = [],
  head,
  eyes = [],
  sparks = [],
  flakes,
  flurry = [],
  lid,
  present,
  frame = 0,
  last = 0,
  now = 0
let angle = 0,
  velocity = 0,
  pt = null,
  hit = -10,
  hover = 0,
  opened = -10,
  mode = 'globe',
  pixel = 1
const gold = 0xffbc24,
  red = 0xee142f,
  white = 0xfff9f1,
  ink = 0x24152a
const mats = {},
  sphere = new T.SphereGeometry(1, 36, 24),
  tiny = new T.SphereGeometry(1, 16, 12)
function mat(color, shine = 23) {
  if (color.isMaterial) return color
  const key = color + '-' + shine
  return (mats[key] ??= new T.MeshPhongMaterial({
    color,
    shininess: shine,
    specular: shine > 55 ? 0xffddad : shine > 25 ? 0x593638 : 0x1c1525,
  }))
}
function pos(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj)
  obj.position.set(x, y, z)
  return obj
}
function group(p, ...xyz) {
  return pos(p, new T.Group(), ...xyz)
}
function mesh(p, geo, col, x, y, z, shine) {
  const m = pos(p, new T.Mesh(geo, mat(col, shine)), x, y, z)
  return m
}
function ball(p, c, x, y, z, w, h = w, d = w, sh = 20) {
  const b = mesh(p, w < 0.105 ? tiny : sphere, c, x, y, z, sh)
  b.scale.set(w, h, d)
  return b
}
function box(p, c, x, y, z, w, h, d, r = 0.035, sh = 32) {
  return mesh(p, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z, sh)
}
function lathe(p, col, coords, sh = 30, n = 80) {
  const g = new T.LatheGeometry(
    coords.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
  return mesh(p, g, col, 0, 0, 0, sh)
}
function ring(p, c, y, rad, thick, sh = 70) {
  const m = mesh(p, new T.TorusGeometry(rad, thick, 12, 96), c, 0, y, 0, sh)
  m.rotation.x = PI / 2
  return m
}
function rope(p, c, pts, rr, sh = 35) {
  const curve = new T.CatmullRomCurve3(pts.map((k) => new T.Vector3(...k)))
  return mesh(p, new T.TubeGeometry(curve, Math.max(18, pts.length * 4), rr, 9, false), c, 0, 0, 0, sh)
}
function star(p, x, y, z, size, color = gold) {
  let path = new T.Shape()
  for (let i = 0; i < 10; i++) {
    let a = (i * PI) / 5,
      v = i % 2 ? 0.53 : 1
    path[i ? 'lineTo' : 'moveTo'](sin(a) * v, cos(a) * v)
  }
  path.closePath()
  const obj = mesh(
    p,
    new T.ExtrudeGeometry(path, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.08,
      bevelSegments: 3,
    }),
    color,
    x,
    y,
    z,
    52,
  )
  obj.scale.setScalar(size)
  return obj
}
function gift(p, x, y, z, s, c, ribbon, rot = 0, ratio = 1) {
  const base = group(p, x, y, z)
  base.rotation.y = rot
  base.scale.setScalar(s)
  const w = 1,
    d = 0.88,
    h = ratio * 0.83
  box(base, c, 0, h / 2, 0, w, h, d, 0.065, 35)
  box(base, ribbon, 0, h / 2, 0, 0.17, h + 0.012, d + 0.025, 0.014)
  box(base, ribbon, 0, h / 2, 0, w + 0.015, h + 0.01, 0.165, 0.014)
  let cap = group(base, 0, h + 0.065, 0)
  box(cap, c, 0, 0, 0, 1.09, 0.21, d + 0.09, 0.052)
  box(cap, ribbon, 0, 0, 0, 0.176, 0.23, d + 0.1, 0.015, 45)
  box(cap, ribbon, 0, 0, 0, 1.1, 0.23, 0.17, 0.015, 45)
  for (const sign of [-1, 1]) {
    const loop = group(cap, 0, 0.155, 0)
    loop.rotation.y = sign * 0.16
    rope(
      loop,
      ribbon,
      [
        [0, 0, 0],
        [0.22 * sign, 0.23, -0.035],
        [0.355 * sign, 0.19, 0],
        [0.31 * sign, 0.055, 0.04],
        [0.04 * sign, 0, 0.025],
      ],
      0.054,
      45,
    )
    box(loop, ribbon, sign * 0.19, 0.001, 0.16, 0.36, 0.05, 0.145, 0.018).rotation.y = sign * -0.7
  }
  ball(cap, ribbon, 0, 0.19, 0.04, 0.115, 0.095, 0.109, 45)
  if (p === diorama) parcels.push({ obj: base, home: base.position.clone(), rest: rot, scale: s })
  return { base, cap }
}
function pine(p, x, z, h, w, shade, decor) {
  let tree = group(p, x, -1.16, z)
  ball(tree, 0x564150, 0, 0.14, 0, 0.11, 0.3, 0.11)
  for (let i = 0; i < 3; i++) {
    let a = w * (1 - i * 0.21),
      b = h * 0.43,
      y = h * (0.106 + i * 0.237)
    let layer = group(tree, 0, y, 0)
    lathe(
      layer,
      shade,
      [
        [0, 0],
        [a * 0.89, 0],
        [a, 0.04],
        [a, 0.095],
        [a * 0.76, b * 0.46],
        [a * 0.08, b],
        [0, b],
      ],
      14,
      32,
    )
    lathe(
      layer,
      0xedfaff,
      [
        [0, b * 0.24],
        [a * 0.72, b * 0.22],
        [a * 0.9, b * 0.245],
        [a * 0.91, b * 0.32],
        [a * 0.8, b * 0.43],
        [a * 0.26, b * 0.96],
        [a * 0.12, b * 1.02],
        [0, b * 1.04],
      ],
      14,
      32,
    )
    if (decor)
      for (let j = 0; j < 7; j++) {
        let t = (j / 7) * TAU + i * 0.55
        ball(
          layer,
          j % 2 ? gold : 0xfa2939,
          a * 0.965 * sin(t),
          0.065 + 0.04 * cos(3 * t),
          a * 0.965 * cos(t),
          0.058,
          0.058,
          0.058,
          60,
        )
      }
  }
  if (decor) {
    star(tree, 0, h * 1.048, 0, 0.135)
    const glint = pos(
      tree,
      new T.Sprite(
        new T.SpriteMaterial({
          map: radial,
          color: 0xffcf4d,
          transparent: true,
          depthWrite: false,
          opacity: 0.56,
          blending: T.AdditiveBlending,
        }),
      ),
      0,
      h * 1.058,
      0.036,
    )
    glint.scale.set(0.64, 0.64, 1)
  }
}
function santa(p) {
  const body = group(p, -0.05, -0.15, 0.18)
  figure = body
  body.rotation.y = -0.105
  for (let s of [-1, 1]) {
    ball(body, red, s * 0.278, -0.69, 0.07, 0.2, 0.29, 0.207)
    ball(body, 0x241629, s * 0.293, -0.855, 0.16, 0.247, 0.174, 0.315, 40).rotation.y = 0.16 * s
    ball(body, 0x492435, s * 0.305, -0.943, 0.177, 0.24, 0.085, 0.302)
  }
  ball(body, red, 0, -0.235, 0, 0.653, 0.637, 0.535, 21)
  ball(body, white, 0, -0.574, 0, 0.61, 0.15, 0.53)
  const belt = lathe(
    body,
    0x261931,
    [
      [0.636, -0.435],
      [0.663, -0.404],
      [0.67, -0.27],
      [0.65, -0.252],
    ],
    18,
  )
  belt.scale.z = 0.815
  box(body, gold, 0, -0.345, 0.555, 0.275, 0.2, 0.045, 0.025, 50)
  box(body, ink, 0, -0.345, 0.586, 0.16, 0.088, 0.026, 0.01)
  const arm = group(body, 0.48, -0.072, 0)
  ball(arm, red, 0.137, -0.169, 0.098, 0.199, 0.32, 0.211).rotation.z = 0.53
  ball(arm, white, 0.236, -0.34, 0.21, 0.216, 0.107, 0.216).rotation.z = 0.3
  ball(arm, red, 0.236, -0.464, 0.283, 0.18, 0.205, 0.203)
  ball(arm, red, 0.105, -0.45, 0.393, 0.086, 0.106, 0.092)
  wave = group(body, -0.5, -0.095, 0)
  ball(wave, red, -0.215, 0.114, 0.08, 0.2, 0.353, 0.218).rotation.z = 0.91
  ball(wave, white, -0.404, 0.29, 0.148, 0.215, 0.124, 0.213).rotation.z = 0.68
  ball(wave, red, -0.527, 0.449, 0.153, 0.195, 0.24, 0.187).rotation.z = 0.5
  ball(wave, red, -0.39, 0.5, 0.228, 0.092, 0.127, 0.1).rotation.z = -0.18
  head = group(body, 0, 0.613, 0)
  ball(head, white, 0, 0.026, -0.052, 0.867, 0.798, 0.737)
  ball(head, 0xffb587, 0, 0.075, 0.256, 0.778, 0.624, 0.601)
  for (let s of [-1, 1]) {
    ball(head, 0xff9775, s * 0.797, 0.023, 0.1, 0.14, 0.165, 0.155)
    ball(head, white, s * 0.728, -0.107, 0.12, 0.154, 0.224, 0.19)
    ball(head, 0xff796c, s * 0.479, -0.054, 0.707, 0.138, 0.081, 0.041).rotation.y = s * 0.61
    const eye = group(head, s * 0.314, 0.066, 0.815)
    eye.rotation.y = s * 0.205
    ball(eye, 0x1b101c, 0, 0, 0, 0.072, 0.097, 0.05, 48)
    ball(eye, 0xfffdf4, -0.017, 0.036, 0.044, 0.018)
    eyes.push(eye)
    ball(head, white, s * 0.326, 0.245, 0.778, 0.127, 0.054, 0.052).rotation.z = -s * 0.14
  }
  // A scalloped beard, moustache, and smile
  ball(head, white, 0, -0.366, 0.367, 0.758, 0.516, 0.487)
  for (let j = 0; j <= 8; j++) {
    let a = (j / 8 - 0.5) * 2.91
    ball(head, white, 0.598 * sin(a), -0.236 - 0.454 * cos(a), 0.445 + 0.043 * cos(a), 0.194, 0.193, 0.233)
  }
  ball(head, 0x411729, 0, -0.318, 0.849, 0.156, 0.138, 0.044)
  ball(head, 0xff5865, 0, -0.385, 0.882, 0.085, 0.046, 0.021)
  for (let s of [-1, 1]) {
    ball(head, white, s * 0.255, -0.216, 0.844, 0.304, 0.15, 0.128).rotation.z = -s * 0.154
    ball(head, white, s * 0.47, -0.214, 0.739, 0.131, 0.098, 0.145).rotation.z = s * 0.46
  }
  ball(head, 0xff8763, 0, -0.093, 0.927, 0.163, 0.121, 0.124, 29)
  const hat = group(head, 0, 0.377, 0.006)
  hat.rotation.z = -0.093
  // Stocking cap, built along a bending centerline
  const rows = [
    [0, 0, 0.826],
    [0, 0.14, 0.853],
    [0, 0.29, 0.758],
    [0.042, 0.48, 0.645],
    [0.128, 0.68, 0.529],
    [0.244, 0.827, 0.39],
    [0.405, 0.906, 0.273],
    [0.593, 0.911, 0.192],
    [0.748, 0.84, 0.116],
    [0.84, 0.694, 0.051],
    [0.854, 0.565, 0.001],
  ]
  const vertices = [],
    indices = []
  for (let i = 0; i < rows.length; i++) {
    let [x, y, radius] = rows[i],
      b = rows[Math.max(0, i - 1)],
      c = rows[Math.min(i + 1, rows.length - 1)]
    let a = Math.atan2(c[0] - b[0], c[1] - b[1]) * 0.87
    for (let j = 0; j < 56; j++) {
      const theta = (j * TAU) / 56,
        dx = cos(theta) * radius
      vertices.push(x + dx * cos(a), y - dx * sin(a), sin(theta) * radius * 0.99)
      if (i) {
        const k = i * 56 + j,
          l = i * 56 + ((j + 1) % 56)
        indices.push(k - 56, k, l, l, l - 56, k - 56)
      }
    }
  }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(hat, geo, red, 0, 0, 0, 16)
  ball(hat, white, 0, 0.026, 0, 0.946, 0.194, 0.914)
  ring(hat, white, 0.01, 0.755, 0.169, 15).scale.y = 0.994
  ball(hat, white, 0.858, 0.537, 0.073, 0.225, 0.232, 0.222)
  for (let i = 0; i < 8; i++)
    ball(hat, white, 0.86 + 0.156 * cos((i * PI) / 4), 0.532 + 0.16 * sin((i * PI) / 4), 0.068, 0.085)
}
function glass() {
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 N;void main(){N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 N;
 float glint(vec2 p, vec2 o,vec2 s,float a,float fuzz){
 vec2 q=p-o;float c=cos(a),b=sin(a);q=mat2(c,b,-b,c)*q;
 return 1.-smoothstep(1.-fuzz,1.+fuzz,length(q/s));}
 void main(){vec3 n=normalize(N);vec2 p=n.xy;
 float f=1.-clamp(n.z,0.,1.);
 float streak=.54*glint(p,vec2(-.54,.635),vec2(.24,.053),-.67,.27)
 +.44*glint(p,vec2(-.778,.382),vec2(.076,.029),-1.09,.33)
 +.17*glint(p,vec2(.822,.22),vec2(.037,.234),.31,.5)
 +.18*glint(p,vec2(.645,-.49),vec2(.192,.04),-.9,.86)
 +.13*glint(p,vec2(-.51,.54),vec2(.31,.121),-.67,1.);
 float rim=pow(f,2.)*.51+pow(f,9.)*.56;
 vec3 col=mix(vec3(.51,.8,1.),vec3(1.),clamp(streak*3.+rim*.74,0.,1.));
 float fine=glint(p,vec2(.867,.28),vec2(.012,.108),.32,.96)*.46+glint(p,vec2(-.294,.857),vec2(.102,.012),-.36,.98)*.59;
 gl_FragColor=vec4(col,clamp(.009+rim+streak+fine,0.,.99));}`,
  })
  const dome = new T.SphereGeometry(2.245, 96, 64, 0, TAU, 0, 2.245)
  const surface = mesh(root, dome, shader, 0, 0.29, 0)
  surface.renderOrder = 9
  let back = new T.ShaderMaterial({
    transparent: true,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: shader.vertexShader,
    fragmentShader: `varying vec3 N;void main(){vec3 p=normalize(N);gl_FragColor=vec4(mix(vec3(.45,.82,1.),vec3(.155,.417,.88),smoothstep(-.8,.6,p.y)),.39+.42*(1.+p.z));}`,
  })
  mesh(root, dome, back, 0, 0.29, 0).renderOrder = -2
}
function assemble() {
  root = group(scene, 0, -0.083, 0)
  diorama = group(root)
  // Enamel plinth with turned brass edging
  lathe(
    diorama,
    0xb50a27,
    [
      [0, -2.27],
      [1.73, -2.27],
      [1.855, -2.245],
      [1.945, -2.181],
      [1.954, -2.092],
      [1.91, -2.046],
      [1.84, -2.01],
      [1.755, -1.58],
      [1.78, -1.5],
      [1.877, -1.425],
      [1.88, -1.36],
      [1.834, -1.289],
      [0, -1.289],
    ],
    43,
  )
  lathe(
    diorama,
    0xe5152b,
    [
      [1.838, -2.037],
      [1.857, -1.986],
      [1.777, -1.553],
      [1.75, -1.525],
    ],
    24,
  )
  ring(diorama, gold, -2.108, 1.933, 0.047, 53)
  ring(diorama, gold, -2.008, 1.85, 0.024, 58)
  ring(diorama, gold, -1.512, 1.79, 0.031, 58)
  ring(diorama, gold, -1.326, 1.855, 0.046, 55)
  for (let j = 0; j < 20; j++) {
    let pivot = group(diorama)
    pivot.rotation.y = (j * TAU) / 20
    if (j % 2 === 0) star(pivot, 0, -1.772, 1.834, j % 4 === 0 ? 0.166 : 0.119)
    else ball(pivot, gold, 0, -1.79, 1.834, 0.038, 0.038, 0.038, 60)
  }
  ball(diorama, 0xeaf6ff, 0, -1.23, 0, 1.818, 0.197, 1.818)
  for (let j = 0; j < 18; j++)
    ball(
      diorama,
      0xedf7ff,
      1.52 * sin((j * TAU) / 18),
      -1.183,
      1.52 * cos((j * TAU) / 18),
      0.293,
      0.105 + 0.075 * sin(j * 3) ** 2,
      0.29,
    )
  pine(diorama, 1.238, -0.395, 2.335, 0.566, 0x007a65, true)
  pine(diorama, -1.348, -0.46, 1.828, 0.457, 0x00695d, true)
  pine(diorama, -0.817, -1.203, 2.013, 0.513, 0x238e7e, false)
  pine(diorama, 0.657, -1.35, 1.592, 0.451, 0x005b5b, false)
  santa(diorama)
  gift(diorama, -1.093, -1.11, 0.66, 0.582, 0x008e90, 0xffc446, 0.21, 1.12)
  gift(diorama, -0.733, -1.097, 1.024, 0.411, 0xffb325, 0xf42441, -0.21, 0.83)
  gift(diorama, 1.049, -1.118, 0.739, 0.641, 0xff2444, 0xffbe32, -0.35, 0.99)
  gift(diorama, 0.59, -1.117, 1.185, 0.387, 0x1cbcad, 0xfafaff, 0.19, 0.83)
  for (let [x, y, z, size] of [
    [-1.23, 1.25, 0.07, 0.152],
    [1.61, 0.563, 0.4, 0.113],
    [-1.678, -0.11, 0.6, 0.088],
    [-0.453, 2.013, -0.125, 0.075],
    [0.878, 1.945, -0.28, 0.078],
  ]) {
    sparks.push(star(diorama, x, y, z, size))
  }
  for (let [x, z, w, d] of [
    [0, 0.31, 0.83, 0.57],
    [1, 0.62, 0.55, 0.425],
    [-1, 0.57, 0.56, 0.52],
    [1.18, -0.38, 0.535, 0.52],
    [-1.258, -0.38, 0.433, 0.43],
  ]) {
    const shade = mesh(
      diorama,
      new T.PlaneGeometry(w * 2.3, d * 2.3),
      new T.MeshBasicMaterial({
        transparent: true,
        map: radial,
        depthWrite: false,
        color: 0x344569,
        opacity: 0.47,
      }),
      x,
      -1.026 - (x * x + z * z) * 0.027,
      z,
    )
    shade.rotation.x = -1.54
    shade.rotation.order = 'ZXY'
    shade.rotation.z = -x * 0.056
  }
  const geo = new T.BufferGeometry(),
    count = 238
  for (let i = 0; i < count; i++) {
    let x, z
    do {
      x = (Math.random() - 0.5) * 4.25
      z = (Math.random() - 0.5) * 4.25
    } while (x * x + z * z > 4.47)
    let top = Math.sqrt(4.54 - x * x - z * z)
    flurry.push({
      x,
      z,
      top,
      min: -Math.min(1.38, top),
      v: Math.random(),
      rate: 0.049 + 0.061 * Math.random(),
    })
  }
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3))
  flakes = pos(
    root,
    new T.Points(
      geo,
      new T.PointsMaterial({ size: 2.5, map: dot, transparent: true, depthWrite: false, opacity: 0.95 }),
    ),
  )
  flakes.frustumCulled = false
  glass()
}
let radial,
  dot,
  flash,
  burstStars = []
function soft(hard) {
  let c = document.createElement('canvas')
  c.width = c.height = 64
  let g = c.getContext('2d'),
    a = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  a.addColorStop(0, 'white')
  a.addColorStop(hard ? 0.72 : 0.3, hard ? 'white' : '#ffffff99')
  a.addColorStop(1, '#ffffff00')
  g.fillStyle = a
  g.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(c)
}
function resize() {
  const normal = mode === 'globe' ? button.clientWidth : canvas.clientWidth
  let w = normal * (launching ? 1.55 : 1)
  if (!w) return
  // On desktop the globe is off-center. Constrain the orbit by the nearer screen edge.
  const box = button.getBoundingClientRect()
  const center = box.left + box.width / 2
  const clearance = Math.min(center, document.documentElement.clientWidth - center)
  aspectLimit = Math.max(1.74, Math.min(3.09, (clearance * 5.408) / normal - 0.96))
  pixel = Math.min(devicePixelRatio, 2, (launching ? 1480 : 1220) / w)
  r.setPixelRatio(pixel)
  r.setSize(w, w, false)
  if (flakes) flakes.material.size = Math.max(1.7, normal * 0.0056)
}
function draw(time) {
  frame = requestAnimationFrame(draw)
  if (document.hidden || canvas.clientWidth === 0 || !mode) return
  if (time - last < (reduced.matches && now - hit > 2 && now - opened > 2 ? 130 : 1000 / 55)) return
  const dt = Math.min((time - last) / 1000, 0.06)
  last = time
  now += dt
  const t = reduced.matches ? 0 : now,
    age = launching ? (time - prior) * 0.001 : 8,
    burst = launching ? ease(age / 0.32) * (1 - ease((age - 2.15) / 1.33)) : 0
  if (mode === 'gift' || mode === 'display') {
    let progress = opened < 0 ? 0 : Math.min(Math.max(0, (now - opened) * 1.23), 1)
    present.position.y = -1.51 + 0.085 * sin(t * 2.4) - 0.18 * progress
    present.rotation.y = -0.36 + sin(t * 1.85) * 0.23 + progress * 0.46
    present.rotation.z = sin(24 * t) * 0.055 * pow(Math.max(0, sin(3.65 * t)), 4)
    if (mode === 'display' && !reduced.matches) {
      giftLean += (hover - giftLean) * (1 - Math.exp(-dt * 7))
      present.rotation.y += giftLean * 0.65
      present.rotation.z -= giftLean * 0.09
    }
    const rise = 1 - pow(1 - progress, 2)
    lid.position.y = 0.895 + rise * 1.21
    lid.position.x = -rise * 0.24
    lid.rotation.z = rise * 0.36
    flash.material.opacity = Math.min(1, progress * 4.7)
    flash.scale.setScalar(1.1 + 3.8 * rise)
    burstStars.forEach((obj, i) => {
      const a = i * 2.4,
        side = sin(a),
        k = i % 5
      obj.visible = progress > 0
      obj.position.set(
        side * rise * (1.77 + 0.16 * k),
        0.28 + rise * (k * 0.52 + 0.2) - 0.5 * progress * progress,
        1.55,
      )
      obj.rotation.z = sin(a) * progress * 6
      obj.rotation.y = cos(a) * progress * 5
    })
  } else {
    if (launching && (age >= 3.58 || reduced.matches)) settle()
    if (launching) {
      angle =
        spinFrom +
        (spinTo - spinFrom) * ease((age - 0.19) / 2.83) -
        direction * 0.21 * sin(PI * ease(age / 0.49))
    } else if (!pt) {
      angle += velocity * dt
      velocity *= pow(0.05, dt)
      if (Math.abs(velocity) < 0.29) angle -= Math.atan2(sin(angle), cos(angle)) * dt * 2.4
    }
    diorama.rotation.y = angle + 0.097 * sin(t * 0.85) + hover * 0.102
    head.rotation.z = 0.054 * sin(t * 1.31)
    head.position.y = 0.613 + 0.014 * cos(t * 1.8)
    wave.rotation.z =
      -0.04 + 0.227 * sin(t * 4.1) * (0.54 + 0.46 * sin(t * 1.9)) + 0.235 * burst * sin(t * 21)
    eyes.forEach((e) => (e.scale.y = 1 - 0.957 * pow(Math.max(0, cos(1.58 * t + 1)), 220)))
    for (let i = 0; i < sparks.length; i++) sparks[i].rotation.y = 0.52 * sin(t * 2 + i)
    if (launching) tickPresents(age, t)
    else root.position.y = -0.083 + 0.032 * sin(t * 1.55)
    const attr = flakes.geometry.attributes.position
    flurry.forEach((o, i) => {
      if (!reduced.matches) o.v = (o.v + dt * o.rate * (1 + burst * (12 + 6 * sin(i)))) % 1
      let a =
        t * 0.21 +
        direction * TAU * 2 * ease((age - 0.08) / 3.31) +
        o.v * 0.49 +
        burst * 0.65 * sin(4 * t + i)
      attr.setXYZ(
        i,
        o.x * cos(a) - o.z * sin(a),
        0.29 + o.top - (o.top - o.min) * o.v,
        o.z * cos(a) + o.x * sin(a),
      )
    })
    flakes.material.size = Math.max(1.7, button.clientWidth * 0.0056) * (1 + burst * 1.16)
    attr.needsUpdate = true
  }
  r.render(scene, camera)
}
// Give the four existing presents a continuous flight from their exact home positions.
// The wider frustum is used only during the animation. The visual size of the globe stays fixed.
const saturate = (x) => Math.max(0, Math.min(1, x))
const ease = (x) => {
  const p = saturate(x)
  return p * p * (3 - 2 * p)
}
let launching = false,
  direction = 1,
  spinTo = 0,
  spinFrom = 0,
  prior = -10000,
  aspectLimit = 3.16
const flight = new T.Vector3()
function expand(value) {
  if (value === launching) return
  launching = value
  const range = 2.704 * (value ? 1.55 : 1)
  camera.left = camera.bottom = -range
  camera.right = camera.top = range
  camera.updateProjectionMatrix()
  canvas.classList.toggle('orbit', value)
  resize()
}
function tickPresents(age, t) {
  const rise = ease((age - 0.11) / 0.64),
    land = ease((age - 2.16) / 0.9),
    force = rise * (1 - land)
  const speed = direction * (1.61 + age * 2.24)
  for (let i = 0; i < parcels.length; i++) {
    const { obj, home, rest, scale } = parcels[i]
    const u = age - i * 0.045
    const lift = ease((u - 0.12) / 0.74) * (1 - ease((u - 2.23) / 0.85))
    const a = speed + PI * 0.5 * i
    // A shallow tilted orbit dips behind the dome and crosses in front of the plinth.
    const z = 1.85 * cos(a) - 1.57 * sin(a)
    const x = aspectLimit * cos(a)
    const y = 2.19 * sin(a) + 0.36 * cos(a) + 0.16 * sin(3 * a) + 0.25
    const theta = diorama.rotation.y
    flight.set(x * cos(theta) - z * sin(theta), y - 0.44 * scale, x * sin(theta) + z * cos(theta))
    obj.position.copy(home).lerp(flight, lift)
    const bounce = Math.max(0, 1 - Math.abs((u - 3.195) / 0.115))
    obj.position.y += 0.11 * bounce * (2 - bounce)
    obj.rotation.set(
      lift * 0.3 * cos(a),
      rest + lift * (0.35 * sin(a) + age * 1.57 - theta),
      lift * 0.47 * sin(a * 1.7),
    )
    obj.scale.setScalar(scale * (1 + lift * (Math.min(0.43, aspectLimit - 1.94) + z * 0.095)))
  }
  const kick = Math.exp(-age * 3.3) * sin(age * 25)
  root.rotation.z = kick * 0.32 + force * 0.06 * sin(6 * age)
  root.rotation.x = 0.06 * force * sin(age * 5)
  root.position.x = kick * 0.32
  root.position.y = -0.083 + 0.032 * sin(t * 1.55) + 0.15 * force + 0.095 * Math.abs(kick)
  figure.position.y = -0.15 + force * (0.122 + 0.119 * sin(6.3 * age))
  figure.rotation.z = -0.135 * force * sin(6.3 * age)
  figure.rotation.y = -0.105 + 0.32 * force * sin(4.3 * age)
  for (let i = 0; i < sparks.length; i++) sparks[i].rotation.z = force * (0.5 + i) * sin(2.6 * age + i)
}
function settle() {
  if (!launching) return
  tickPresents(5, now)
  root.rotation.set(0, 0, 0)
  root.position.set(0, -0.083, 0)
  angle = Math.atan2(sin(spinTo), cos(spinTo))
  velocity = 0
  hit = -10
  expand(false)
}
export function grab() {
  pt = true
  velocity = 0
}
export function release() {
  pt = false
}
export function turn(d) {
  if (launching) return
  angle += d
  velocity = reduced.matches ? 0 : Math.max(-7, Math.min(7, d * 41))
}
export function lean(x) {
  hover = Math.min(1, Math.max(-1, x))
}
export function nudge(sign) {
  if (!launching) {
    angle += sign * 0.18
    velocity = reduced.matches ? 0 : sign * 6
  }
}
export function shake(at, reverse) {
  if (!r || mode !== 'globe' || reduced.matches || !document.documentElement.classList.contains('webgl'))
    return false
  if (launching && at - prior < 1500) {
    // Quickly tapping twice adds another kick without teleporting a flying parcel.
    if (Math.abs(spinTo - spinFrom) < 1.6 * TAU) {
      const progress = ease(((at - prior) * 0.001 - 0.19) / 2.83)
      spinFrom -= (direction * TAU * progress) / (1 - progress)
      spinTo += direction * TAU
    }
    return true
  }
  if (launching) settle()
  hit = now
  prior = at
  velocity = 0
  direction = reverse ? -1 : 1
  spinFrom = angle
  spinTo = angle - Math.atan2(sin(angle), cos(angle)) + direction * TAU
  expand(true)
  return true
}
export function stop() {
  if (r) {
    settle()
    pt = null
    hover = 0
  }
}

let giftLean = 0
export function setMode(next) {
  if (!r) return
  stop()
  giftLean = 0
  mode = next
  root.visible = mode === 'globe'
  const showGift = next === 'gift' || next === 'display'
  if (showGift && !present) {
    const { base, cap } = gift(scene, 0, -1.35, 0, 2.3, 0xf21d34, gold)
    present = base
    lid = cap
    flash = pos(
      scene,
      new T.Sprite(
        new T.SpriteMaterial({
          map: radial,
          depthWrite: false,
          color: 0xffe3a3,
          transparent: true,
          opacity: 0,
        }),
      ),
      0,
      0.72,
      1.6,
    )
    for (let i = 0; i < 20; i++)
      burstStars.push(star(scene, 0, 0, 1.59, 0.063 + 0.031 * (i % 4), i % 3 ? gold : 0xff4054))
  }
  if (present) {
    present.visible = flash.visible = showGift
    flash.material.opacity = 0
    burstStars.forEach((o) => (o.visible = false))
  }
  opened = -10
  resize()
}
export function unwrap() {
  opened = now
}
try {
  r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  scene = new T.Scene()
  camera = new T.OrthographicCamera(-2.704, 2.704, 2.704, -2.704, 0.01, 65)
  camera.position.set(0, 1.32, 12)
  camera.lookAt(0, 0, 0)
  scene.add(new T.HemisphereLight(0xfff7ff, 0xd9dcff, 1.32))
  pos(scene, new T.DirectionalLight(0xffefd6, 2.19), -4, 6, 4)
  pos(scene, new T.DirectionalLight(0x91ceff, 2.64), 3, 3, -3)
  pos(scene, new T.DirectionalLight(0xffe1c7, 0.36), 4, 2, 4)
  radial = soft(false)
  dot = soft(true)
  assemble()
  new ResizeObserver(resize).observe(canvas)
  resize()
  draw(1)
  document.documentElement.classList.add('webgl')
  canvas.addEventListener('webglcontextlost', () => document.documentElement.classList.remove('webgl'))
  canvas.addEventListener('webglcontextrestored', () => document.documentElement.classList.add('webgl'))
} catch (e) {
  cancelAnimationFrame(frame)
  r = null
  console.warn('Globe fallback', e.message)
}

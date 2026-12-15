import QR from 'qrcode'

// Only the event details and public invite go into the postcard.
export async function renderCard({ title, code, day, budget, link, caption }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1350
  const ctx = canvas.getContext('2d')
  const mark = new Image()
  mark.src = '/mark.svg'
  await Promise.all([mark.decode(), document.fonts.ready])
  let sky = ctx.createLinearGradient(0, 0, 460, 1350)
  sky.addColorStop(0, '#081936')
  sky.addColorStop(0.58, '#15447f')
  sky.addColorStop(1, '#619ee0')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 1080, 1350)
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * 1080,
      y = Math.random() * 1340
    ctx.fillStyle = 'rgba(255,255,255,' + (0.22 + Math.random() * 0.64) + ')'
    ctx.beginPath()
    ctx.arc(x, y, 0.9 + Math.random() * 3.8, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let j = 0; j < 3; j++) {
    ctx.fillStyle = ['#295080', '#17396b', '#0c254e'][j]
    for (let i = 0; i < 40; i++) {
      let x = 1080 * Math.random(),
        h = 120 + Math.abs(x - 540) * (0.37 + 0.47 * Math.random()) - 40 * j
      for (let k = 0; k < 4; k++) {
        let w = h * (0.07 + k * 0.029),
          y = 1330 - h + k * h * 0.214
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - w, y + h * 0.45)
        ctx.lineTo(x + w, y + h * 0.45)
        ctx.fill()
      }
    }
  }
  ctx.fillStyle = '#deedff'
  ctx.beginPath()
  ctx.moveTo(0, 1190)
  ctx.quadraticCurveTo(510, 1298, 1080, 1170)
  ctx.lineTo(1080, 1350)
  ctx.lineTo(0, 1350)
  ctx.fill()
  ctx.textAlign = 'center'
  function write(text, y, font, color, width = 930) {
    ctx.font = font
    ctx.fillStyle = color
    ctx.fillText(text, 540, y, width)
  }
  ctx.drawImage(mark, 450, 40, 180, 180)
  write(caption, 279, '900 40px Nunito', '#ffe1a2')
  ctx.save()
  ctx.translate(540, 361)
  ctx.rotate(-0.043)
  ctx.translate(-540, -361)
  write('Secret Santa', 441, '154px Lilita', '#092658')
  write('Secret Santa', 431, '154px Lilita', '#fffbef')
  ctx.restore()
  write(title, 553, '900 76px Nunito', '#ffffff')
  write([day, budget].filter(Boolean).join('   •   '), 625, '700 43px Nunito', '#d5ebff')
  const qr = await QR.toCanvas(link, { margin: 4, width: 376, color: { dark: '#102955', light: '#ffffff' } })
  ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.roundRect(337, 685, 406, 406, 38)
  ctx.fill()
  ctx.drawImage(qr, 352, 700, 376, 376)
  write(code.match(/.../g).join('  '), 1184, '900 61px Nunito', '#ffffff')
  write(new URL(link).hostname, 1316, '900 38px Nunito', '#123366')
  canvas.id = 'postcard'
  canvas.setAttribute('aria-label', title)
  return canvas
}

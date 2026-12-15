import { giftDays, groupAction, lastGroup, marker } from './dashboard.js'
import { phoneShake, bindGlobe } from './shake.js'
import { celebrate, endShow } from './aurora.js'
import { platform, guide } from './install.js'
import { endpoint, pack, unpack } from './transfer.js'
import { renderCard } from './card.js'
import { party } from './winter.js'
import QR from 'qrcode'
const $ = (s) => document.querySelector(s)
const spin = $('#spin'),
  dialog = $('#sheet'),
  panel = $('#inside'),
  board = $('#groupHome'),
  globe = $('#globe')
let lang,
  library = {},
  guests = {},
  sound = false,
  audio,
  room,
  secret,
  guestCode,
  guestKey,
  busy = false,
  pairs = [],
  screen = '',
  poll,
  backTo,
  scene,
  toastTimer,
  lastView = 0,
  ui = 0
try {
  lang = localStorage.getItem('sg-lang')
  guests = JSON.parse(localStorage.getItem('sg-rooms') || '{}') || {}
  sound = localStorage.getItem('sg-sound') === 'yes'
} catch {}
const tr = (en, tur) => (lang === 'tr' ? tur : en)
const safe = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const iconMap = {
  phone:
    '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2M3.5 7q-3 5 0 10m17-10q3 5 0 10"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 016-6h4a6 6 0 016 6v1"/>',
  receive: '<path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h2v2h-2zm6 0v3m0 3h-4m-2-2v2"/>',
  send: '<path d="M21 3 3 10l8 3 3 8zM11 13 21 3"/>',
  mail: '<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8q0 1 1 1h12q1 0 1-1v-8M12 8v13M12 8C9-2 1 5 7 8m5 0c3-10 11-3 5 0"/>',
  join: '<path d="M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5M3 12h12m-5-5 5 5-5 5"/>',
  group:
    '<circle cx="9" cy="8" r="3.6"/><path d="M2 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M16 5a3.6 3.6 0 0 1 0 7m2 3q4 1 4 5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2.2q-2 1.2-2 2.3M12 17h.01"/>',
  lang: '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2.5 12h19"/>',
  off: '<path d="M11 4 5.6 9H2.5v6h3.1l5.4 5ZM16 10l5 5m0-5-5 5"/>',
  on: '<path d="M11 4 5.6 9H2.5v6h3.1l5.4 5ZM15 9q3 3 0 6m3-9q6 6 0 12"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/>',
  price: '<path d="M3 3h9l9 9-9 9-9-9Z"/><circle cx="8" cy="8" r="1"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 5q0-2-2-2H5q-2 0-2 2v8q0 2 2 2"/>',
  share: '<path d="M4 10v9q0 2 2 2h12q2 0 2-2v-9M12 15V3M7 8l5-5 5 5"/>',
  heart: '<path d="M12 21 4 13C-2 6 7 0 12 7c5-7 14-1 8 6Z"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2"/>',
  shuffle: '<path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 4-3h3m-3-3 3 3-3 3"/>',
  back: '<path d="M15 5 8 12l7 7"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  add: '<path d="M12 4v16M4 12h16"/>',
  sparkle: '<path d="m10 3 2.4 6.6L19 12l-6.6 2.4L10 21l-2.4-6.6L1 12l6.6-2.4ZM19 2v5m-2.5-2.5h5"/>',
  bin: '<path d="M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 5v6m4-6v6"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2 7m2-13v6h-6"/>',
}
function icon(id) {
  return (
    '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    iconMap[id] +
    '</svg>'
  )
}
function btn(act, text, ic, cls = 'pill red', id = '') {
  return (
    '<button type="button" class="' +
    cls +
    '" data-act="' +
    act +
    '" data-id="' +
    safe(id) +
    '">' +
    (ic ? icon(ic) : '') +
    safe(text) +
    '</button>'
  )
}
const sym = (act, ic, label, cls = 'circle', id = '') =>
  '<button type="button" class="' +
  cls +
  '" aria-label="' +
  safe(label) +
  '" title="' +
  safe(label) +
  '" data-id="' +
  safe(id) +
  '" data-act="' +
  act +
  '">' +
  icon(ic) +
  '</button>'
const submit = (text, ic = 'check') =>
  '<p class="error" role="alert"></p><button type="submit" class="pill red">' +
  icon(ic) +
  safe(text) +
  '</button>'
const err = '<p class="error" role="alert"></p>'
function error(key) {
  const errors = {
    auth: tr('Sign-in has expired. Open Sign in and try again.', 'Oturum süresi doldu. Tekrar giriş yap.'),
    changedUser: tr('Your account changed. Reload this page.', 'Hesabın değişti. Sayfayı yenile.'),
    google: tr(
      'Google couldn’t load. Open Snowglobe in Safari or Chrome, or pair devices below.',
      'Google yüklenemedi. Safari veya Chrome kullan ya da aşağıdan cihazları eşleştir.',
    ),
    expired: tr(
      'Check the pairing code or get a new one on the receiving device.',
      'Eşleştirme kodunu kontrol et veya alıcı cihazda yeni kod al.',
    ),
    conflict: tr(
      'This group already has another member saved here. Use a separate browser.',
      'Bu grup için farklı bir üye kayıtlı. Başka bir tarayıcı kullan.',
    ),
    roomLimit: tr('This account already has 48 groups.', 'Bu hesapta zaten 48 grup var.'),
    blank: tr('Write a message first.', 'Önce bir mesaj yaz.'),
    slow: tr(
      'Too many attempts. Try again in a few minutes.',
      'Çok fazla deneme oldu. Birkaç dakika sonra tekrar dene.',
    ),
    limit: tr('This conversation is full.', 'Bu sohbet doldu.'),
    badCode: tr('No group found. Check the invite code.', 'Grup bulunamadı. Davet kodunu kontrol et.'),
    invalid: tr('Check the names and date, then try again.', 'İsimleri ve tarihi kontrol edip tekrar dene.'),
    small: tr('At least three people need to join.', 'En az üç kişi katılmalı.'),
    locked: tr(
      'The draw is locked. Use your personal link if you already joined.',
      'Çekiliş kilitli. Zaten katıldıysan kişisel bağlantını kullan.',
    ),
    missing: tr(
      'This device is not in the group. Use your personal link.',
      'Bu cihaz grupta değil. Kişisel bağlantını kullan.',
    ),
    duplicate: tr(
      'That name is taken. Add an initial or use a nickname.',
      'Bu isim kullanılıyor. Bir harf ekle veya takma ad seç.',
    ),
    full: tr('All 32 spots are taken.', '32 kişilik grup dolu.'),
    changed: tr(
      'The guest list changed. Go back and check the names.',
      'Liste değişti. Geri dönüp isimleri kontrol et.',
    ),
    impossible: tr(
      'There’s no valid draw with those exclusions. Remove a pair and try again.',
      'Bu kurallarla eşleştirme yapılamıyor. Bir kuralı kaldırıp tekrar dene.',
    ),
    closed: tr('This group is closed.', 'Grup kapandı.'),
    network: tr(
      'Couldn’t reach the workshop. Check your connection and try again.',
      'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.',
    ),
  }
  return errors[key] || errors.network
}
function note(msg) {
  const t = $('#toast')
  ;(dialog.open ? dialog : document.body).append(t)
  t.textContent = msg
  t.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    t.classList.remove('show')
    t.textContent = ''
  }, 2300)
}
function play(type = 0) {
  if (!sound) return
  try {
    audio ??= new AudioContext()
    audio.resume()
    const notes =
      type === 2 ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568] : type === 1 ? [1046, 1318, 1568] : [784]
    notes.forEach((hz, i) => {
      let t = audio.currentTime + i * 0.092
      for (let n of [1, 2.01]) {
        let a = audio.createOscillator(),
          v = audio.createGain()
        a.frequency.value = hz * n
        v.gain.setValueAtTime(0.0001, t)
        v.gain.exponentialRampToValueAtTime(0.064 / n, t + 0.012)
        v.gain.exponentialRampToValueAtTime(0.0001, t + 0.84)
        a.connect(v).connect(audio.destination)
        a.start(t)
        a.stop(t + 0.89)
      }
    })
  } catch {}
}
addEventListener('jingle', () => play(2))
function save(name, value) {
  try {
    localStorage.setItem('sg-' + name, value)
    return true
  } catch {
    return false
  }
}
const device = platform(navigator.userAgent, navigator.maxTouchPoints)
const standalone = matchMedia('(display-mode: standalone)')
let installed =
  navigator.standalone === true ||
  standalone.matches ||
  matchMedia('(display-mode: minimal-ui)').matches ||
  document.referrer.startsWith('android-app://')
let lastMagic = -10000,
  season = 0,
  resetHint
const motion = phoneShake(() => triggerMagic('phone'))
const releaseDrag = bindGlobe(spin, () => scene, triggerMagic)
function resetShow() {
  clearTimeout(resetHint)
  endShow()
  releaseDrag()
  scene?.stop()
  $('#hint').classList.remove('gone')
}
function triggerMagic(source) {
  const at = performance.now()
  if (
    !board.hidden ||
    dialog.open ||
    document.hidden ||
    busy ||
    at - lastMagic < (source === 'phone' ? 2800 : 240)
  )
    return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const quick = at - lastMagic < 1550
  lastMagic = at
  if (!quick) season++
  const variant = quick ? season % 3 : (season - 1) % 3
  const ok = scene?.shake(at, variant === 1)
  if (!ok && !reduced && !document.documentElement.classList.contains('webgl')) {
    $('#fallback').animate(
      [
        { transform: 'rotate(0)' },
        { transform: 'rotate(-11deg) scale(1.09)' },
        { transform: 'rotate(9deg)' },
        { transform: 'rotate(-5deg)' },
        { transform: 'rotate(0)' },
      ],
      { duration: 810 },
    )
  }
  celebrate(spin, at, variant, reduced)
  window.dispatchEvent(new Event('jingle'))
  clearTimeout(resetHint)
  $('#hint').classList.add('gone')
  resetHint = setTimeout(() => $('#hint').classList.remove('gone'), reduced ? 1750 : 4800)
}
$('#hint').onclick = () => triggerMagic('tap')
function footer() {
  const groups = Object.keys(library).length
  const offerInstall = device.mobile && !installed
  const compact = groups && offerInstall && motion.offer
  const html =
    (groups
      ? btn('library', compact ? tr('Groups', 'Gruplar') : tr('My groups', 'Gruplarım'), 'group', '')
      : '') +
    (motion.offer
      ? btn(
          'motion',
          compact ? tr('Phone shake', 'Salla') : tr('Enable phone shake', 'Sallamayı aç'),
          'phone',
          '',
        )
      : '') +
    (offerInstall
      ? btn(
          'install',
          compact
            ? tr('Install', 'Yükle')
            : groups || motion.offer
              ? tr('Get the app', 'Uygulamayı al')
              : tr('Add to Home Screen', 'Ana ekrana ekle'),
          'download',
          '',
        )
      : '')
  const footer = $('#saved')
  if (footer.innerHTML !== html) footer.innerHTML = html
  footer.classList.toggle('compact', !!compact)
  const motionButton = footer.querySelector('[data-act="motion"]')
  if (motionButton) motionButton.ariaLabel = tr('Enable phone shake', 'Sallamayı aç')
  const installButton = footer.querySelector('[data-act="install"]')
  if (installButton) installButton.ariaLabel = tr('Add to Home Screen', 'Ana ekrana ekle')
}
async function toggleMotion() {
  const ok = await motion.toggle()
  footer()
  if (screen === 'how') how()
  if (!ok)
    note(
      tr(
        'Motion access unavailable. Tap the globe or drag it back and forth.',
        'Hareket izni yok. Küreye dokun veya sağa sola sürükle.',
      ),
    )
  else if (motion.enabled)
    note(tr('Phone shake is on. Try it on the home screen!', 'Telefonla sallama açık. Ana sayfada dene!'))
  else note(tr('Phone shake off', 'Telefonla sallama kapalı'))
}
addEventListener('motionready', footer)
function installPage() {
  const native = !!window.snowInstall
  const browser = device.embedded
    ? tr('In-app browser', 'Uygulama içi tarayıcı')
    : device.family || tr('Mobile browser', 'Mobil tarayıcı')
  const os = device.ios
    ? /iPad|Macintosh/.test(navigator.userAgent)
      ? 'iPad'
      : 'iPhone'
    : device.android
      ? 'Android'
      : ''
  const steps = guide(device, tr, native)
  page(
    'install',
    tr('Add to Home Screen', 'Ana ekrana ekle'),
    'download',
    '<div class="appBadge"><img width="60" height="60" src="/apple-touch-icon.png" alt=""><div><h3>Snowglobe</h3><small>' +
      [browser, os].filter(Boolean).join(' · ') +
      '</small></div></div>' +
      '<ol class="installSteps">' +
      steps.map((step) => '<li>' + safe(step) + '</li>').join('') +
      '</ol>' +
      (device.ios && !device.embedded
        ? '<small>' +
          tr(
            'The Share button looks like a square with an up arrow.',
            'Paylaş simgesi yukarı ok bulunan bir karedir.',
          ) +
          '</small>'
        : '') +
      stack(
        (native ? btn('requestInstall', tr('Install Snowglobe', 'Snowglobe’u yükle'), 'download') : '') +
          '<div class="reminder installNote"><small>' +
          tr(
            'Guests, save your private link first. Open the app online and use the same Google account or your private link to find your groups.',
            'Misafirsen önce özel bağlantını kaydet. Uygulamayı internete bağlıyken aç. Gruplarına aynı Google hesabıyla veya özel bağlantınla eriş.',
          ) +
          '</small></div>' +
          btn('siteLink', tr('Copy site link', 'Site bağlantısını kopyala'), 'copy', 'pill pale') +
          btn('close', tr('Done', 'Tamam'), null, 'inline'),
      ),
  )
}
async function requestInstall() {
  const prompt = window.snowInstall
  if (!prompt) return installPage()
  window.snowInstall = null
  try {
    await prompt.prompt()
    const result = await prompt.userChoice
    if (screen !== 'install') return
    if (result.outcome === 'accepted') {
      close()
      return
    }
  } catch {}
  if (screen === 'install') installPage()
}
function markInstalled() {
  installed = true
  window.snowInstall = null
  footer()
  if (screen === 'install') close()
}
standalone.addEventListener?.('change', (e) => {
  if (e.matches) markInstalled()
})
addEventListener('appinstalled', markInstalled)
addEventListener('snowinstallready', () => {
  if (screen === 'install') installPage()
})
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})

const accountLabel = () => (account.device ? tr('Account', 'Hesabım') : tr('Sign in', 'Oturum aç'))
function home() {
  document.documentElement.lang = tr('en', 'tr')
  $('#nav').innerHTML =
    '<button data-act="how" aria-label="' +
    tr('How it works', 'Nasıl çalışır?') +
    '">' +
    icon('info') +
    '<span>' +
    tr('How it works', 'Nasıl çalışır?') +
    '</span></button>' +
    '<button data-act="account" class="userButton ' +
    (account.device ? 'active' : '') +
    '" aria-label="' +
    accountLabel() +
    '">' +
    icon('user') +
    '<span>' +
    accountLabel() +
    '</span></button>' +
    btn('language', tr('EN', 'TR'), 'lang', 'lang') +
    sym(
      'sound',
      sound ? 'on' : 'off',
      sound ? tr('Mute sounds', 'Sesi kapat') : tr('Enable sounds', 'Sesi aç'),
    )
  $('#nav .lang').ariaLabel = tr('Switch to Turkish', 'İngilizceye geç')
  $('#intro').innerHTML = tr(
    'Draw names, share wishlists, and keep<br> the surprise a secret.',
    'İsim çek, dilek listeni paylaş, sürprizi<br> yılbaşına kadar sakla.',
  )
  $('#actions').innerHTML =
    btn('create', tr('Create a group', 'Grup kur'), 'gift') +
    btn('join', tr('Join a group', 'Gruba katıl'), 'group', 'pill glass')
  $('#hint span').textContent = tr('Shake me!', 'Salla beni!')
  spin.ariaLabel = tr('Shake the snow globe', 'Kar küresini salla')
  $('#hint').ariaLabel = tr('Shake me!', 'Salla beni!')
  footer()
}
const back = () => sym('back', 'back', tr('Back', 'Geri'))
function page(id, head, ic, contents, goBack) {
  pairCleanup()
  if (!dialog.open) {
    if (!board.hidden) board.dataset.origin = document.activeElement.dataset.act || ''
    resetShow()
    motion.pause(true)
  }
  ui++
  clearTimeout(poll)
  screen = id
  backTo = goBack
  if (globe.parentElement !== spin) spin.append(globe)
  scene?.setMode(null)
  panel.innerHTML =
    '<div class="tools">' +
    (goBack ? back() : '<div class="titleIcon">' + icon(ic) + '</div>') +
    sym('close', 'close', tr('Close', 'Kapat'), 'close') +
    '</div><h2 tabindex="-1" id="heading">' +
    safe(head) +
    '</h2>' +
    contents
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('#heading').focus({ preventScroll: true })
}
function close() {
  if (!board.hidden && room && screen !== 'ended' && board.dataset.code === room.code) return lobby()
  landing()
}
function landing() {
  pairCleanup()
  document.title = 'Snowglobe • Secret Santa'
  board.hidden = true
  board.replaceChildren()
  delete board.dataset.code
  delete board.dataset.origin
  $('#home').hidden = false
  $('#resuming').hidden = true
  guestKey = guestCode = null
  secret = null
  returnInvite = null
  ui++
  clearTimeout(poll)
  screen = ''
  spin.append(globe)
  dialog.close()
  motion.pause(false)
  panel.replaceChildren()
  scene?.setMode('globe')
  room = null
  home()
  scrollTo(0, 0)
}
dialog.addEventListener('cancel', (ev) => {
  ev.preventDefault()
  if (!busy) close()
})
dialog.onclick = (e) => {
  if (e.target === dialog && !busy) {
    let r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
  }
}
const stack = (content) => '<div class="stack">' + content + '</div>'
function how() {
  const list = [
    [
      'group',
      tr('Gather your people', 'Arkadaşlarını çağır'),
      tr(
        'Set the date and budget. Share one link or QR code with 3–32 people, including yourself.',
        'Günü ve bütçeyi belirle. Sen dahil 3–32 kişi için tek bir bağlantı veya QR kodu paylaş.',
      ),
    ],
    [
      'heart',
      tr('Drop a few hints', 'Birkaç ipucu ver'),
      tr(
        'Everyone joins with a name and can add a wishlist. Only their Santa can read it.',
        'Herkes ismiyle katılır ve dilek listesini ekler. Listeyi sadece hediye alacak kişi görür.',
      ),
    ],
    [
      'gift',
      tr('Unwrap a name', 'Hediyeni aç'),
      tr(
        'The host draws once. You each open a private gift to see who you’re buying for. Nobody gets themselves.',
        'Grubu kuran kişi çekilişi bir kez yapar. Paketi açıp kime hediye alacağını öğrenirsin. Kimse kendini çekmez.',
      ),
    ],
    [
      'sparkle',
      tr('Shake the snow globe', 'Kar küresini salla'),
      tr(
        'Tap the globe or drag it back and forth quickly. A single swipe rotates it.',
        'Küreye dokun veya hızla sağa sola sürükle. Tek yönde sürüklemek küreyi döndürür.',
      ) +
        (motion.supported
          ? tr(
              ' Phone shake uses motion only on the home page. Readings stay on this device.',
              ' Telefon hareketi sadece ana sayfada algılanır. Veriler bu cihazda kalır.',
            )
          : ''),
    ],
  ]
  page(
    'how',
    tr('How it works', 'Nasıl çalışır?'),
    'sparkle',
    stack(
      list
        .map(
          ([ic, title, copy]) =>
            '<div class="info"><div class="badge">' +
            icon(ic) +
            '</div><div><h3>' +
            title +
            '</h3><p>' +
            copy +
            '</p></div></div>',
        )
        .join('') +
        (motion.supported
          ? btn(
              'motion',
              motion.enabled
                ? tr('Turn off phone shake', 'Sallamayı kapat')
                : tr('Enable phone shake', 'Sallamayı aç'),
              'phone',
              'pill pale',
            )
          : '') +
        (!installed && (device.mobile || window.snowInstall)
          ? btn('install', tr('Add to Home Screen', 'Ana ekrana ekle'), 'download', 'pill pale')
          : '') +
        btn('demo', tr('Try the reveal', 'Sürprizi dene'), 'gift', 'pill pale') +
        btn('create', tr('Create a group', 'Grup kur'), 'add') +
        privacy(),
    ),
  )
}
const keygen = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (v) => v.toString(16).padStart(2, '0')).join('')
function unavailable(code) {
  page(
    'ended',
    tr('Group unavailable', 'Grup bulunamadı'),
    'lock',
    '<p>' +
      tr(
        'The group may have closed or your membership may have changed. You can remove it from your saved groups.',
        'Grup kapanmış veya üyeliğin değişmiş olabilir. Kayıtlı gruplarından kaldırabilirsin.',
      ) +
      '</p>' +
      stack(
        btn('forget', tr('Remove from my groups', 'Gruplarımdan kaldır'), 'bin', 'pill pale', code) +
          btn('library', tr('My groups', 'Gruplarım'), 'group', 'inline'),
      ),
  )
  if (room?.code === code) {
    spin.append(globe)
    room = secret = null
    board.hidden = true
    board.replaceChildren()
    $('#home').hidden = false
    document.title = 'Snowglobe • Secret Santa'
  }
}
async function api(kind, other = {}, code = room?.code, key = secret) {
  const version = ui
  const controller = new AbortController(),
    timeout = setTimeout(() => controller.abort(), 29000)
  try {
    const res = await fetch('/api/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, code, key, ...other }),
      signal: controller.signal,
    })
    if (!res.ok) throw Error('network')
    const data = await res.json()
    if (data.error) {
      if (
        ['badCode', 'closed', 'missing'].includes(data.error) &&
        library[code]?.key === key &&
        !!key &&
        version === ui &&
        (!busy || !['lobby', 'members', 'chat'].includes(screen) || kind !== 'view')
      ) {
        unavailable(code)
        const e = Error('closed')
        e.handled = true
        throw e
      }
      throw Error(data.error)
    }
    if (data.me && kind !== 'chat' && kind !== 'note' && version === ui) lastView = Date.now()
    return data
  } finally {
    clearTimeout(timeout)
  }
}
async function wait(task) {
  if (busy) return
  busy = true
  dialog.classList.add('busy')
  board.setAttribute('aria-busy', 'true')
  panel.setAttribute('aria-busy', 'true')
  const e = panel.querySelector('.error')
  if (e) e.textContent = ''
  try {
    await task()
  } catch (err) {
    if (err.handled) return
    const target = panel.querySelector('.error')
    if (target) target.textContent = error(err.message)
    else note(error(err.message))
  } finally {
    busy = false
    dialog.classList.remove('busy')
    board.removeAttribute('aria-busy')
    panel.removeAttribute('aria-busy')
  }
}
let account = { rooms: {} },
  googleScript,
  transfer,
  timer,
  listener,
  pending
function updateLibrary() {
  library = { ...guests, ...account.rooms }
  home()
}
function persist() {
  updateLibrary()
  if (!save('rooms', JSON.stringify(guests))) {
    note(tr('Save your personal link before leaving.', 'Çıkmadan kişisel bağlantını kaydet.'))
    return false
  }
  return true
}
function setAccount(data) {
  account = data
  // If both copies describe the same member, keep the signed-in copy only.
  let changed = false
  for (const [code, r] of Object.entries(account.rooms)) {
    if (guests[code]?.key === r.key) {
      delete guests[code]
      changed = true
    }
  }
  if (changed) persist()
  else updateLibrary()
}
async function access(kind, data = {}, signal = AbortSignal.timeout(29000)) {
  const res = await fetch('/api/access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, device: account.device, ...data }),
    signal,
  })
  if (!res.ok) throw Error('network')
  const result = await res.json()
  if (result.error) {
    if ((result.error === 'auth' || result.error === 'changedUser') && account.device && kind !== 'login') {
      setAccount({ rooms: {} })
      landing()
    }
    throw Error(result.error)
  }
  return result
}
function broadcast() {
  save('identity', keygen())
}
async function reloadAccount() {
  const prior = account.device
  const result = await access('status')
  if (prior !== account.device) return
  if (prior && prior !== result.device) landing()
  setAccount(result)
  if (room && library[room.code]?.key !== secret) landing()
  if (!Object.keys(library).length) save('recent', '')
}
function describe(data, key) {
  return { key, title: data.title, date: data.date, name: data.members.find((m) => m.id === data.me)?.name }
}
async function remember(data, key, created = false) {
  const code = data.code,
    item = describe(data, key)
  if (library[code] && library[code].key !== key) throw Error('conflict')
  secret = key
  if (account.rooms[code]?.key === secret) {
    room = data
    return
  }
  room = data
  guests[code] = item
  persist()
  if (account.device && created) {
    try {
      setAccount(await access('link', { code, key: item.key }))
      if (!account.rooms[code]) throw Error('closed')
    } catch {
      room = data
      secret = item.key
      note(
        tr(
          'Saved as a guest. Link this group in Account to sync it.',
          'Misafir olarak kaydedildi. Eşitlemek için Hesabım’dan bağla.',
        ),
      )
    }
  }
}
async function forget(code) {
  if (account.rooms[code]) setAccount(await access('forget', { code }))
  else {
    delete guests[code]
    persist()
  }
  if (!Object.keys(library).length) save('recent', '')
}
function privacy() {
  return (
    '<a href="/privacy" target="_blank" rel="noopener" class="privacy">' + tr('Privacy', 'Gizlilik') + '</a>'
  )
}
function googleReady() {
  if (!googleScript)
    googleScript = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.onload = () => resolve(window.google.accounts.id)
      script.onerror = () => {
        script.remove()
        googleScript = null
        reject(Error('google'))
      }
      document.head.append(script)
    })
  return googleScript
}
let googleConfig, returnInvite
async function setupGoogle() {
  const slot = $('#google-signin')
  if (!slot) return
  try {
    if (!googleConfig || Date.now() > googleConfig.expires) {
      const [googleId, { nonce, clientId }] = await Promise.all([googleReady(), access('challenge')])
      if (!slot.isConnected) return
      googleId.initialize({
        client_id: clientId,
        nonce,
        auto_select: false,
        ux_mode: 'popup',
        callback: ({ credential }) => {
          if (screen !== 'account' || account.device || busy) return
          wait(async () => {
            googleConfig = null
            const data = await access('login', { credential })
            setAccount(data)
            broadcast()
            if (returnInvite) {
              const invite = returnInvite
              returnInvite = null
              await enterGroup(invite)
            } else if (!room && !Object.keys(guests).length && Object.keys(account.rooms).length) {
              await resumeLast()
            } else accountPage()
            play(1)
          })
        },
      })
      googleConfig = { googleId, expires: Date.now() + 540000 }
    }
    if (!slot.isConnected) return
    const width = Math.max(200, Math.min(340, Math.floor(slot.getBoundingClientRect().width)))
    slot.replaceChildren()
    googleConfig.googleId.renderButton(slot, {
      theme: 'outline',
      type: 'standard',
      shape: 'pill',
      size: 'large',
      width,
      text: 'signin_with',
      locale: tr('en', 'tr'),
    })
  } catch {
    if (slot.isConnected)
      slot.innerHTML =
        '<p>' + error('google') + '</p>' + btn('account', tr('Try again', 'Tekrar dene'), 'refresh', 'inline')
  }
}
function accountPage() {
  const linked = Object.keys(account.rooms)
  const local = Object.keys(guests).filter((code) => !account.rooms[code])
  const deviceOptions =
    '<div class="deviceLinks">' +
    btn('receive', tr('Receive a group', 'Grup al'), 'receive', 'pill pale') +
    (Object.keys(library).length ? btn('send', tr('Send a group', 'Grup gönder'), 'send', 'pill pale') : '') +
    '</div>'
  const accountOptions = account.device
    ? '<div class="signed">' +
      icon('check') +
      '<span>' +
      safe(account.email) +
      '</span></div><p>' +
      tr(
        'New groups sync automatically. Sign in with this Google account on your other devices.',
        'Yeni grupların otomatik eşitlenir. Diğer cihazlarında bu Google hesabıyla oturum aç.',
      ) +
      '</p>' +
      (linked.length
        ? btn('library', tr('My groups', 'Gruplarım') + ' · ' + linked.length, 'group', 'pill blue')
        : '') +
      (local.length
        ? '<div class="connectList"><h3>' +
          tr('Only on this browser', 'Yalnızca bu tarayıcıda') +
          '</h3><p>' +
          tr(
            'Choose a guest group to move to this account.',
            'Bu hesaba taşımak istediğin misafir grubunu seç.',
          ) +
          '</p>' +
          local.map((code) => groupButton(code, 'link', tr('Link', 'Bağla'))).join('') +
          '</div>'
        : '')
    : '<p>' +
      tr(
        'Sign in to keep your groups on both phone and computer. You choose which guest groups to link.',
        'Gruplarına hem telefondan hem bilgisayardan eriş. Hangi misafir gruplarını bağlayacağını sen seç.',
      ) +
      '</p>' +
      '<div id="google-signin" aria-live="polite">' +
      tr('Loading Google…', 'Google yükleniyor…') +
      '</div>'
  page(
    'account',
    account.device ? tr('My account', 'Hesabım') : tr('Sign in', 'Oturum aç'),
    'user',
    '<div class="accountStack">' +
      accountOptions +
      err +
      '<h3 class="divider">' +
      tr('Pair devices', 'Cihazları eşleştir') +
      '</h3><small>' +
      tr(
        'Copy one group by QR or code. No sign-in needed.',
        'Tek bir grubu QR veya kodla kopyala. Giriş gerekmez.',
      ) +
      '</small>' +
      deviceOptions +
      (account.device
        ? btn('logout', tr('Sign out', 'Çıkış yap'), 'join', 'inline') +
          btn('askClear', tr('Remove saved data', 'Kayıtlı verileri kaldır'), null, 'inline muted')
        : btn(
            returnInvite ? 'resumeInvite' : room ? 'lobby' : 'close',
            tr('Continue as guest', 'Misafir olarak devam et'),
            null,
            'inline',
          )) +
      privacy() +
      '</div>',
    returnInvite ? resumeInvite : room ? lobby : null,
  )
  if (!account.device) setupGoogle()
}
function groupButton(code, action, label) {
  const item = library[code]
  return (
    '<button class="line item" data-act="' +
    action +
    '" data-id="' +
    safe(code) +
    '"><div>' +
    safe(item.title) +
    '<p>' +
    safe(item.name) +
    ' · ' +
    date(item.date) +
    '</p></div><span>' +
    label +
    '</span></button>'
  )
}
function askClear() {
  page(
    'remove',
    tr('Remove saved data?', 'Kayıtlı veriler kaldırılsın mı?'),
    'lock',
    '<p>' +
      tr(
        'This clears your synced groups and signs out every device. Save your private links first. Friends’ groups and guest copies stay available.',
        'Eşitlenen grupların kaldırılacak ve tüm cihazlardan çıkış yapılacak. Önce kişisel bağlantılarını kaydet. Gruplar ve misafir kopyaları açık kalır.',
      ) +
      '</p>' +
      stack(
        err +
          btn('clear', tr('Remove & sign out', 'Kaldır ve çıkış yap'), 'bin') +
          btn('account', tr('Cancel', 'İptal'), null, 'inline'),
      ),
    accountPage,
  )
}
function signOut(kind) {
  return wait(async () => {
    const data = await access(kind)
    setAccount(data)
    broadcast()
    window.google?.accounts?.id?.disableAutoSelect()
    save('recent', '')
    landing()
    note(tr('Signed out', 'Çıkış yapıldı'))
  })
}
function pairCleanup() {
  clearInterval(timer)
  listener?.abort()
  listener = null
  pending = null
  transfer = null
}
const displayCode = (code) => code.slice(0, 5) + ' ' + code.slice(5)
function expired() {
  page(
    'expired',
    tr('Code expired', 'Kodun süresi doldu'),
    'lock',
    '<p>' + error('expired') + '</p>' + stack(btn('receive', tr('Get a new code', 'Yeni kod al'), 'refresh')),
    accountPage,
  )
}
function receive() {
  page(
    'receive',
    tr('Receive a group', 'Grup al'),
    'receive',
    '<p>' +
      tr(
        'On your other device, scan this QR or open Account → Send a group and enter the code.',
        'Diğer cihazından QR’ı tara veya Hesabım → Grup gönder bölümüne kodu gir.',
      ) +
      '</p>' +
      '<div class="postcard"><div><b>✦ &nbsp; SNOWGLOBE &nbsp; ✦</b><canvas id="pairQR"></canvas><strong id="digits">••••• •••••</strong><small id="countdown">' +
      tr('Making your code…', 'Kodun hazırlanıyor…') +
      '</small></div></div>' +
      err +
      btn('account', tr('Cancel', 'İptal'), null, 'inline cancel'),
    accountPage,
  )
  const rev = ui
  listener = new AbortController()
  const signal = listener.signal
  ;(async () => {
    const local = await endpoint(),
      receiver = keygen()
    const { code, pub } = local
    if (rev !== ui) return
    const { expires } = await access('receive', { code, pub, receiver }, signal)
    if (rev !== ui) return
    $('#digits').textContent = displayCode(code)
    QR.toCanvas($('#pairQR'), location.origin + '/#pair=' + code, {
      width: 216,
      margin: 4,
      color: { dark: '#112e5c', light: '#ffffff' },
    }).catch(() => {})
    const tick = () => {
      if (ui !== rev) return
      const left = Math.ceil((expires - Date.now()) / 1000)
      if (left <= 0) return expired()
      $('#countdown').textContent =
        tr('Expires in ', 'Kalan süre ') + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
    }
    timer = setInterval(tick, 500)
    tick()
    while (rev === ui) {
      const { packet } = await access('check', { code, receiver }, signal)
      if (!packet) continue
      const { code: group, key } = await unpack(local, packet)
      if (rev !== ui) return
      const groupData = await api('view', {}, group, key)
      if (rev !== ui) return
      if (!groupData.me) throw Error('missing')
      if (library[group] && library[group].key !== key) throw Error('conflict')
      const data = describe(groupData, key)
      page(
        'import',
        tr('A group arrived!', 'Bir grup geldi!'),
        'gift',
        stack(
          '<div class="item"><h3>' +
            safe(data.title) +
            '</h3><p>' +
            safe(data.name) +
            ' · ' +
            date(data.date) +
            '</p></div><p>' +
            tr(
              'Only accept a group you just sent yourself. It will be saved on this browser.',
              'Yalnızca kendin gönderdiysen kabul et. Grup bu tarayıcıya kaydedilecek.',
            ) +
            '</p>' +
            err +
            btn('accept', tr('Save & open', 'Kaydet ve aç'), 'gift') +
            btn('close', tr('Decline', 'Reddet'), null, 'inline'),
        ),
      )
      pending = { groupData, key }
      play(1)
      return
    }
  })().catch((e) => {
    if (rev !== ui) return
    if (e.message === 'expired') return expired()
    page(
      'failed',
      tr('Pairing paused', 'Eşleştirme durdu'),
      'info',
      '<p>' + error(e.message) + '</p>' + stack(btn('receive', tr('Try again', 'Tekrar dene'), 'refresh')),
      accountPage,
    )
  })
}
function send() {
  page(
    'send',
    tr('Send a group', 'Grup gönder'),
    'send',
    '<p>' +
      tr(
        'On the new device, open Sign in → Receive a group. Enter its 10-character code here.',
        'Yeni cihazında Oturum aç → Grup al seçeneğini aç. 10 karakterlik kodu buraya gir.',
      ) +
      '</p><form id="send"><label>' +
      tr('Pairing code', 'Eşleştirme kodu') +
      '<input maxlength="14" name="pair" autocomplete="off" spellcheck="false" autocapitalize="characters" required placeholder="ABCDE 23456"></label>' +
      submit(tr('Check code', 'Kodu kontrol et'), 'check') +
      '</form>',
    accountPage,
  )
}
function confirmSend(value) {
  return wait(async () => {
    const code = value.toUpperCase().replace(/[\s-]/g, '')
    if (!/^[A-HJ-NP-Z2-9]{10}$/.test(code)) throw Error('expired')
    const { pub, expires } = await access('lookup', { code })
    const codes = Object.keys(library)
    page(
      'confirmPair',
      tr('Check both screens', 'İki ekranı kontrol et'),
      'lock',
      '<div class="pairCode">' +
        displayCode(code) +
        '</div><p>' +
        tr(
          'Only send to your own device showing this exact code. It will have your full access, including your match and any host controls.',
          'Kodu yalnızca kendi cihazının ekranında doğrula. Cihaz eşleşmeni görebilir ve varsa kurucu yetkilerini kullanabilir.',
        ) +
        '</p>' +
        (codes.length
          ? '<form id="offer"><label>' +
            tr('Group to copy', 'Kopyalanacak grup') +
            '<select name="group">' +
            codes
              .map(
                (c) =>
                  '<option value="' +
                  safe(c) +
                  '" ' +
                  (room?.code === c ? 'selected' : '') +
                  '>' +
                  safe(library[c].title) +
                  ' · ' +
                  safe(library[c].name) +
                  '</option>',
              )
              .join('') +
            '</select></label><label class="trust"><input type="checkbox" required>' +
            tr('This is my device and the codes match.', 'Bu benim cihazım ve kodlar aynı.') +
            '</label>' +
            submit(tr('Approve & send', 'Onayla ve gönder'), 'send') +
            '</form>'
          : '<p>' +
            tr(
              'This browser has no saved groups. Open the code in the browser where you joined.',
              'Bu tarayıcıda kayıtlı grup yok. Kodu gruba katıldığın tarayıcıda aç.',
            ) +
            '</p>'),
      send,
    )
    transfer = { code, pub, expires }
  })
}
async function offer(group) {
  const { code, pub, expires } = transfer
  if (expires < Date.now()) throw Error('expired')
  const packet = await pack(pub, code, { code: group, key: library[group].key })
  await access('send', { code, packet })
  page(
    'sent',
    tr('On its way!', 'Yola çıktı!'),
    'mail',
    '<p>' +
      tr(
        'Accept the group on your other screen. You can keep using this one too.',
        'Grubu diğer ekranda kabul et. Bu cihazı da kullanmaya devam edebilirsin.',
      ) +
      '</p>' +
      stack(btn(room ? 'lobby' : 'close', tr('Done', 'Tamam'), 'check')),
  )
  play(1)
}
const date = (d) =>
  new Date(d + 'T12:00:00').toLocaleDateString(tr('en-GB', 'tr-TR'), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
const today = () => {
  const d = new Date()
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const nameField = () =>
  '<label>' +
  tr('Your name', 'Adın') +
  '<input name="name" required maxlength="25" autocomplete="given-name" placeholder="' +
  tr('Name or nickname', 'İsim veya takma ad') +
  '"></label>'
const wishField = (v = '') =>
  '<label>' +
  tr('Your wishlist', 'Dilek listen') +
  '<textarea name="wish" maxlength="480" rows="3" placeholder="' +
  tr('Ideas, sizes, links or things to avoid…', 'Fikirler, bedenler, bağlantılar…') +
  '">' +
  safe(v) +
  '</textarea></label>'
function create() {
  const d = today(),
    y = +d.slice(0, 4)
  page(
    'create',
    tr('Create a group', 'Grup kur'),
    'gift',
    '<form id="create"><label>' +
      tr('Group name', 'Grup adı') +
      '<input name="title" maxlength="45" required placeholder="' +
      tr('The cookie crew', 'Yılbaşı ekibi') +
      '"></label>' +
      nameField() +
      '<div class="pair"><label>' +
      tr('Gift exchange', 'Hediye günü') +
      '<input type="date" required name="date" min="' +
      d +
      '" max="' +
      (y + 1) +
      d.slice(4) +
      '" value="' +
      (d.slice(5) > '12-25' ? d : y + '-12-25') +
      '"></label><label>' +
      tr('Budget (optional)', 'Bütçe (isteğe bağlı)') +
      '<input name="budget" placeholder="₺500" maxlength="30"></label></div><small>' +
      tr(
        'You’ll join as the host. Your group stays open until 30 days after the exchange.',
        'Gruba kurucu olarak katılırsın. Grup hediye gününden sonra 30 gün açık kalır.',
      ) +
      '</small>' +
      submit(tr('Create & invite', 'Kur ve davet et'), 'gift') +
      '</form>',
  )
}
function join(v = '') {
  page(
    'join',
    tr('Join a group', 'Gruba katıl'),
    'group',
    '<p>' +
      tr(
        'Use the invite code or paste a link from your host.',
        'Davet kodunu gir veya grup bağlantısını yapıştır.',
      ) +
      '</p><form id="join"><label>' +
      tr('Invite code or link', 'Davet kodu veya bağlantı') +
      '<input name="code" required spellcheck="false" maxlength="300" autocomplete="off" placeholder="ABC DEF 234" value="' +
      safe(v) +
      '"></label>' +
      submit(tr('Find my group', 'Grubumu bul'), 'group') +
      '</form>',
  )
}
function resumeInvite() {
  const code = returnInvite
  returnInvite = null
  if (code) getGroup(code)
  else close()
}
function getGroup(code, key) {
  return wait(() => enterGroup(code, key))
}
async function resumeLast() {
  let recent, code
  try {
    recent = localStorage.getItem('sg-recent')
  } catch {}
  try {
    code = await lastGroup(library, recent)
  } catch {}
  if (code) await enterGroup(code)
  else saved()
}
async function enterGroup(code, key) {
  if (!/^[A-Z2-9]{9}$/.test(code)) throw Error('badCode')
  if (key && !/^[a-f0-9]{48}$/.test(key)) throw Error('invalid')
  await ready
  const candidate = key || library[code]?.key || keygen()
  const d = await api('view', {}, code, candidate)
  if (d.me) {
    await remember(d, candidate)
    lobby()
  } else {
    if (library[code]?.key === candidate) return unavailable(code)
    if (key) throw Error('missing')
    guestKey = candidate
    guestCode = code
    page(
      'guest',
      d.title,
      'group',
      metadata(d) +
        (d.drawn
          ? '<p>' + error('locked') + '</p>'
          : '<p>' +
            tr(
              'You’re invited! Add your name to join. You can edit your wishlist any time.',
              'Davetlisin! Katılmak için adını yaz. Dilek listeni her zaman düzenleyebilirsin.',
            ) +
            '</p><form id="guest">' +
            nameField() +
            wishField() +
            submit(tr('Join the group', 'Gruba katıl'), 'group') +
            '</form>') +
        (!account.device
          ? btn(
              'inviteLogin',
              tr('Already joined? Sign in', 'Zaten katıldın mı? Oturum aç'),
              'user',
              'inline cancel',
              code,
            )
          : ''),
      () => join(code),
    )
  }
}
function metadata(d) {
  return (
    '<div class="roommeta"><span>' +
    (d.me ? btn('calendar', date(d.date), 'cal', 'calendar') : icon('cal') + date(d.date)) +
    '</span>' +
    (d.budget ? '<span>' + icon('price') + safe(d.budget) + '</span>' : '') +
    '<span>' +
    icon('group') +
    d.count +
    '</span></div>'
  )
}
function saved() {
  page(
    'library',
    tr('My groups', 'Gruplarım'),
    'group',
    stack(
      Object.keys(library)
        .reverse()
        .map((code) => {
          const d = library[code]
          return (
            '<button data-act="resume" data-id="' +
            safe(code) +
            '" class="line item"><div>' +
            safe(d.title) +
            '<p>' +
            safe(d.name) +
            ' · ' +
            date(d.date) +
            (account.device
              ? ' · ' + (account.rooms[code] ? tr('Synced', 'Eşitlendi') : tr('Guest', 'Misafir'))
              : '') +
            '</p></div>' +
            icon('gift') +
            '</button>'
          )
        })
        .join('') +
        err +
        btn('create', tr('Create a group', 'Grup kur'), 'gift', 'pill blue') +
        btn('join', tr('Join another group', 'Başka gruba katıl'), 'add', 'pill pale') +
        btn('account', accountLabel() + ' · ' + tr('Pair devices', 'Cihazları eşleştir'), 'user', 'inline') +
        (device.mobile && !installed
          ? btn('install', tr('Add to Home Screen', 'Ana ekrana ekle'), 'download', 'inline')
          : '') +
        btn('landing', tr('Back to Snowglobe', 'Snowglobe’a dön'), 'back', 'inline muted'),
    ),
  )
}
function countdown(day) {
  const n = giftDays(day, today())
  if (n < 0) return tr('Gift day has passed', 'Hediye günü geçti')
  if (!n) return tr('Today is gift day!', 'Bugün hediye günü!')
  if (n === 1) return tr('Gift day is tomorrow!', 'Yarın hediye günü!')
  return tr(n + ' days until gift day', 'Hediye gününe ' + n + ' gün kaldı')
}

function initials(member) {
  return safe(Array.from(member.name)[0].toLocaleUpperCase(tr('en', 'tr')))
}

function attachGift() {
  const gift = $('#groupGift')
  if (!gift || screen !== 'lobby') return
  gift.append(globe)
  scene?.setMode('display')
}

function groupHeader() {
  return (
    '<div class="groupBar">' +
    btn('library', tr('My groups', 'Gruplarım'), 'back', 'groupBack glass') +
    '<button type="button" class="brand" data-act="landing"><img src="/mark.svg" width="45" height="45" alt="">Snowglobe</button>' +
    '<div class="groupTools">' +
    btn('language', tr('EN', 'TR'), 'lang', 'lang glass') +
    sym(
      'sound',
      sound ? 'on' : 'off',
      sound ? tr('Mute sounds', 'Sesi kapat') : tr('Enable sounds', 'Sesi aç'),
      'circle glass',
    ) +
    sym('account', 'user', accountLabel(), 'circle profile') +
    '</div></div>'
  )
}

function lobby() {
  const d = room
  if (!d || library[d.code]?.key !== secret) return landing()
  const entering = board.hidden || board.dataset.code !== d.code
  const refreshOnReturn = !entering && dialog.open && Date.now() - lastView > 5000
  const focus = board.contains(document.activeElement)
    ? document.activeElement.dataset.act
    : board.dataset.origin
  const action = groupAction(d)
  const inviteLabel = tr('Invite friends', 'Davet et')
  const label = d.drawn
    ? tr('Unwrap my match', 'Paketimi aç')
    : action === 'rules'
      ? tr('Draw names', 'Çekilişi yap')
      : inviteLabel
  const status = d.drawn
    ? tr('Your match stays hidden until you open it.', 'Paketini açana kadar eşleşmen gizli kalır.')
    : !d.host
      ? tr('Waiting for the host to draw names.', 'Grup kurucusunun çekilişi başlatması bekleniyor.')
      : d.count >= 3
        ? tr(
            'Everyone here? Check the list before you draw.',
            'Herkes burada mı? Çekilişten önce listeyi kontrol et.',
          )
        : d.count === 2
          ? tr('Invite one more friend to draw names.', 'Çekiliş için bir arkadaşını daha davet et.')
          : tr('Invite at least two friends to draw names.', 'Çekiliş için en az iki arkadaşını davet et.')
  const fresh = d.drawn && (unread('toSanta', d.notesIn) || unread('toPerson', d.notesOut))
  const second = d.drawn
    ? btn('notes', tr('Secret notes', 'Gizli mesajlar'), 'mail', 'tile' + (fresh ? ' fresh' : ''))
    : action === 'rules'
      ? btn('invite', inviteLabel, 'share', 'tile')
      : btn('private', tr('My personal link', 'Kişisel bağlantım'), 'lock', 'tile')
  const names =
    d.members
      .slice(0, 4)
      .map((m) => '<span>' + initials(m) + '</span>')
      .join('') + (d.count > 4 ? '<span>+' + (d.count - 4) + '</span>' : '')
  const peopleLabel = tr('Who’s in', 'Katılanlar') + ' · ' + d.count
  const calendarLabel = tr('Add to calendar', 'Takvime ekle')
  pairCleanup()
  ui++
  clearTimeout(poll)
  if (board.hidden) {
    resetShow()
    motion.pause(true)
  }
  screen = 'lobby'
  backTo = null
  returnInvite = null
  if (dialog.open) dialog.close()
  document.body.append($('#confetti'), $('#toast'))
  panel.replaceChildren()
  $('#home').hidden = true
  $('#resuming').hidden = true
  board.hidden = false
  board.dataset.code = d.code
  delete board.dataset.origin
  document.title = d.title + ' · Snowglobe'
  board.innerHTML =
    groupHeader() +
    '<div role="main" aria-labelledby="groupTitle" class="groupGrid">' +
    '<div class="groupIntro"><div id="groupTitle" tabindex="-1" role="heading" aria-level="1">' +
    safe(d.title) +
    '</div>' +
    '<div class="groupMeta"><button data-act="calendar" title="' +
    calendarLabel +
    '" aria-label="' +
    calendarLabel +
    ' · ' +
    date(d.date) +
    '">' +
    icon('cal') +
    date(d.date) +
    '</button>' +
    (d.budget ? '<span>' + icon('price') + safe(d.budget) + '</span>' : '') +
    '</div></div>' +
    '<div class="groupShow"><button type="button" id="groupGift" data-act="' +
    action +
    '" aria-label="' +
    tr('Gift', 'Hediye') +
    ' · ' +
    label +
    '"><img src="/gift.svg" alt="">' +
    '<span class="twinkles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></span></button>' +
    '<p class="countdown" aria-live="polite">' +
    countdown(d.date) +
    '</p></div>' +
    '<div class="groupDeck">' +
    btn(action, label, d.drawn ? 'gift' : action === 'rules' ? 'shuffle' : 'share', 'pill red mainAction') +
    '<div class="tiles">' +
    btn('wish', tr('My wishlist', 'Dilek listem'), 'heart', 'tile') +
    second +
    '</div>' +
    '<button type="button" class="roster" data-act="members">' +
    peopleLabel +
    '<span class="crowd" aria-hidden="true">' +
    names +
    '</span>' +
    icon('back') +
    '</button>' +
    '<p class="groupHint">' +
    icon(d.drawn ? 'lock' : 'group') +
    '<span>' +
    status +
    '</span></p>' +
    '<p class="syncStatus" role="status"></p></div></div>'
  board.querySelector('.lang').ariaLabel = tr('Switch to Turkish', 'İngilizceye geç')
  if (fresh) board.querySelector('.fresh').ariaLabel = tr('Secret notes', 'Gizli mesajlar') + fresh
  attachGift()
  const gift = $('#groupGift')
  gift.onpointermove = (e) => {
    const rect = gift.getBoundingClientRect()
    scene?.lean((2 * (e.clientX - rect.left)) / rect.width - 1)
  }
  gift.onpointerleave = () => scene?.lean(0)
  if (entering) {
    const key = secret
    marker(key)
      .then((tag) => {
        if (secret === key) save('recent', tag)
      })
      .catch(() => {})
    scrollTo(0, 0)
    $('#groupTitle').focus({ preventScroll: true })
  } else if (focus) {
    const target = [...board.querySelectorAll('button')].find((b) => b.dataset.act === focus && b !== gift)
    ;(target || $('#groupTitle')).focus({ preventScroll: true })
  }
  schedule(refreshOnReturn ? 0 : undefined)
}

function members() {
  const d = room
  const people = d.members
    .map(
      (m, i) =>
        '<div class="person"><span class="avatar">' +
        initials(m) +
        '</span><b>' +
        safe(m.name) +
        '</b><small>' +
        [i === 0 ? tr('Host', 'Kurucu') : null, m.id === d.me ? tr('You', 'Sen') : null]
          .filter(Boolean)
          .join(' · ') +
        '</small>' +
        (i && d.host && !d.drawn
          ? sym('remove', 'close', tr('Remove ', 'Çıkar ') + m.name, 'circle', m.id)
          : '') +
        '</div>',
    )
    .join('')
  page(
    'members',
    tr('Who’s in', 'Katılanlar') + ' · ' + d.count,
    'group',
    stack(
      '<div class="line"><h3>' +
        safe(d.title) +
        '</h3>' +
        sym('refresh', 'refresh', tr('Refresh', 'Yenile'), 'mini') +
        '</div><div class="people">' +
        people +
        '</div>' +
        err +
        (!d.drawn ? btn('invite', tr('Invite friends', 'Davet et'), 'share') : '') +
        '<div class="reminder center"><small>' +
        (account.rooms[d.code]
          ? tr('Synced to your account', 'Hesabına kaydedildi')
          : tr(
              'Keep your group on both phone and computer.',
              'Grubuna hem telefondan hem bilgisayardan eriş.',
            )) +
        '</small>' +
        btn('account', accountLabel() + ' · ' + tr('Pair devices', 'Cihazları eşleştir'), 'user', 'inline') +
        btn('private', tr('Save my personal link', 'Kişisel bağlantımı kaydet'), 'lock', 'inline') +
        '</div>' +
        (d.host ? btn('end', tr('Close this group', 'Grubu kapat'), null, 'inline muted') : ''),
    ),
    lobby,
  )
  schedule()
}

function notes() {
  page(
    'notes',
    tr('Secret notes', 'Gizli mesajlar'),
    'mail',
    '<p>' +
      tr(
        'Send a hint to your Santa or ask your recipient a question. Your Santa’s name stays secret.',
        'Noel Babana ipucu ver veya hediye alacağın kişiye soru sor. Noel Babanın adı gizli kalır.',
      ) +
      '</p>' +
      stack(
        btn(
          'toSanta',
          tr('Message my Santa', 'Noel Babama yaz') + unread('toSanta', room.notesIn),
          'mail',
          'pill blue',
        ) +
          btn(
            'toPerson',
            tr('Ask anonymously', 'İsimsiz mesaj gönder') + unread('toPerson', room.notesOut),
            'gift',
            'pill pale',
          ) +
          err,
      ),
    lobby,
  )
}

function schedule(delay = room.drawn ? 23000 : 10000) {
  const rev = ui
  clearTimeout(poll)
  poll = setTimeout(async () => {
    if (ui !== rev || !['lobby', 'members'].includes(screen)) return
    const status = screen === 'members' ? panel.querySelector('.error') : board.querySelector('.syncStatus')
    if (!document.hidden && !busy) {
      const count = board.querySelector('.countdown')
      const label = countdown(room.date)
      if (count.textContent !== label) count.textContent = label
      try {
        const data = await api('view')
        if (ui !== rev || busy) return
        if (!data.me) return unavailable(room.code)
        if (data.revision !== room.revision) {
          room = data
          if (screen === 'members') {
            const scroll = dialog.scrollTop
            members()
            dialog.scrollTop = scroll
          } else lobby()
          return
        }
        status.textContent = ''
      } catch (e) {
        if (ui === rev && !e.handled) status.textContent = error(e.message)
      }
    }
    if (ui === rev) schedule()
  }, delay)
}

const url = (priv) => location.origin + '/#' + room.code + (priv ? '~' + secret : '')
async function copy(link) {
  try {
    await navigator.clipboard.writeText(link)
    note(tr('Link copied', 'Bağlantı kopyalandı'))
  } catch {
    const field = panel.querySelector('input')
    if (field) {
      field.focus()
      field.select()
    } else prompt(tr('Copy this link', 'Bağlantıyı kopyala'), link)
  }
}
function invite() {
  const code = room.code.match(/.../g).join(' ')
  page(
    'invite',
    tr('Invite friends', 'Arkadaşlarını davet et'),
    'share',
    '<p>' +
      tr(
        'Share this link or let friends scan the QR code to join ',
        'Bağlantı veya QR koduyla grubuna davet et. ',
      ) +
      safe(room.title) +
      '.</p>' +
      stack(
        '<canvas id="qr"></canvas><div class="code center">' +
          code +
          '</div>' +
          btn('copy', tr('Copy invite link', 'Davet bağlantısını kopyala'), 'copy') +
          (navigator.share ? btn('share', tr('Share invite', 'Daveti paylaş'), 'share', 'pill pale') : '') +
          btn('card', tr('Make an invite card', 'Davetiye oluştur'), 'mail', 'inline') +
          btn('lobby', tr('Back to group', 'Gruba dön'), null, 'inline'),
      ),
    lobby,
  )
  QR.toCanvas($('#qr'), url(false), {
    width: 178,
    margin: 3,
    color: { dark: '#102955', light: '#ffffff' },
  }).catch(() => $('#qr')?.remove())
}
function personal() {
  page(
    'private',
    tr('Your personal link', 'Kişisel bağlantın'),
    'lock',
    '<p>' +
      tr(
        'Save this backup link somewhere private. Anyone with it can act as you and see your match.',
        'Bu yedek bağlantıyı güvenli bir yerde sakla. Bağlantıyı bilen herkes senin adına işlem yapabilir ve eşleşmeni görebilir.',
      ) +
      '</p>' +
      stack(
        '<input aria-label="' +
          tr('Personal link', 'Kişisel bağlantı') +
          '" type="password" readonly value="' +
          safe(url(true)) +
          '">' +
          btn('copyPrivate', tr('Copy my private link', 'Özel bağlantımı kopyala'), 'lock') +
          btn('lobby', tr('Back to group', 'Gruba dön'), null, 'inline'),
      ),
    lobby,
  )
}
function rules() {
  const opts = room.members.map((m) => '<option value="' + m.id + '">' + safe(m.name) + '</option>').join('')
  const name = (id) => safe(room.members.find((m) => m.id === id)?.name)
  page(
    'rules',
    tr('Ready to draw?', 'Çekiliş başlasın mı?'),
    'shuffle',
    '<p>' +
      room.count +
      tr(
        ' people will be matched. This locks the group and cannot be redrawn.',
        ' kişi eşleşecek. Grup kilitlenir ve çekiliş tekrarlanamaz.',
      ) +
      '</p>' +
      stack(
        '<div class="item"><h3>' +
          tr('Keep pairs apart', 'Ayrı tut') +
          '</h3><p>' +
          tr('Optional. Neither person can draw the other.', 'İsteğe bağlı. Bu iki kişi birbirini çekemez.') +
          '</p><div class="stack"><div class="pair"><select aria-label="' +
          tr('First person', 'İlk kişi') +
          '" id="first">' +
          opts +
          '</select><select aria-label="' +
          tr('Second person', 'İkinci kişi') +
          '" id="second">' +
          opts +
          '</select></div>' +
          btn('addPair', tr('Exclude this pair', 'Bu ikiliyi ayrı tut'), 'add', 'inline') +
          pairs
            .map(
              ([a, b], i) =>
                '<div class="line">' +
                name(a) +
                ' &amp; ' +
                name(b) +
                sym('dropPair', 'close', tr('Remove exclusion', 'Kuralı sil'), 'mini', i) +
                '</div>',
            )
            .join('') +
          '</div></div>' +
          err +
          btn('draw', tr('Lock group & draw', 'Kilitle ve çekilişi yap'), 'shuffle'),
      ),
    lobby,
  )
  $('#second').selectedIndex = 1
}
function ask(id) {
  const m = room.members.find((p) => p.id === id)
  page(
    'ask',
    m ? tr('Remove ', 'Gruptan çıkar · ') + m.name + '?' : tr('Close this group?', 'Grup kapatılsın mı?'),
    'bin',
    '<p>' +
      (m
        ? tr(
            'They can still join again using the invite code.',
            'Davet kodunu kullanarak tekrar katılabilir.',
          )
        : tr(
            'Nobody will be able to reopen the group or see their match. This cannot be undone.',
            'Hiç kimse grubu yeniden açamaz veya eşleşmesini göremez. Geri alınamaz.',
          )) +
      '</p>' +
      stack(
        err +
          btn(
            m ? 'confirmRemove' : 'confirmEnd',
            m ? tr('Remove', 'Çıkar') : tr('Close group', 'Grubu kapat'),
            'bin',
            'pill red',
            id,
          ) +
          btn('members', tr('Cancel', 'Vazgeç'), null, 'inline'),
      ),
    members,
  )
}
let demo = false
function reveal(isDemo) {
  demo = isDemo
  page(
    'reveal',
    isDemo ? tr('Practice reveal', 'Deneme çekilişi') : tr('Just for you', 'Sadece sana özel'),
    'gift',
    stack(
      '<button id="package" data-act="open" aria-label="' +
        tr('Open gift', 'Hediyeyi aç') +
        '"><img id="giftFallback" src="/gift.svg" alt=""></button>' +
        err +
        btn('open', tr('Open my gift', 'Hediyemi aç'), 'gift'),
    ),
    demo ? how : lobby,
  )
  const attach = () => {
    if (screen === 'reveal' && document.documentElement.classList.contains('webgl')) {
      $('#package').replaceChildren(globe)
      scene.setMode('gift')
    }
  }
  if (scene) attach()
  else sceneReady.then(attach)
}
function links(s) {
  return s
    .split(/(https?:\/\/[^\s<>"]+)/i)
    .map((v) =>
      /^https?:\/\//i.test(v)
        ? '<a rel="noopener noreferrer nofollow" target="_blank" href="' + safe(v) + '">' + safe(v) + '</a>'
        : safe(v),
    )
    .join('')
}
async function open() {
  const data = demo
    ? {
        match: {
          name: 'Noel',
          wish: tr(
            'A cozy scarf, a jazz record, or your best homemade cookies.',
            'Bir atkı, bir caz plağı veya ev yapımı kurabiye.',
          ),
        },
      }
    : await api('reveal')
  if (!data.match) throw Error('missing')
  scene?.unwrap()
  play(2)
  await new Promise((resolve) =>
    setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 740),
  )
  if (document.hidden && !demo) {
    lobby()
    return
  }
  const m = data.match
  page(
    'result',
    demo
      ? tr('Demo · You got', 'Deneme · Hediye alacağın kişi')
      : tr('You’re gifting to…', 'Hediye alacağın kişi…'),
    'gift',
    '<div class="recipient">' +
      safe(m.name) +
      '</div>' +
      stack(
        '<div class="item"><h3>' +
          tr('Wishlist', 'Dilek listesi') +
          '</h3><p class="wish">' +
          (m.wish
            ? links(m.wish)
            : tr('No wishes yet. Check back later.', 'Henüz bir dilek yok. Daha sonra tekrar bak.')) +
          '</p></div>' +
          (demo
            ? ''
            : metadata(room) +
              btn(
                'toPerson',
                tr('Ask anonymously', 'İsimsiz mesaj gönder') + unread('toPerson', data.notesOut),
                'mail',
                'pill pale',
              )) +
          btn('hide', tr('Hide my match', 'Eşleşmemi gizle'), 'lock'),
      ),
    demo ? how : lobby,
  )
  dialog.append($('#confetti'))
  party()
}
function calendar() {
  const day = new Date(room.date),
    start = room.date.replaceAll('-', '')
  day.setUTCDate(day.getUTCDate() + 1)
  const title = room.title.replace(/[\\;,]/g, (ch) => '\\' + ch)
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  const details = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Snowglobe//Santa//EN',
    'BEGIN:VEVENT',
    'UID:' + room.me + '@snowglobe-santa-club.vercel.app',
    'DTSTAMP:' + stamp,
    'DTSTART;VALUE=DATE:' + start,
    'DTEND;VALUE=DATE:' + day.toISOString().slice(0, 10).replaceAll('-', ''),
    'SUMMARY:Secret Santa - ' + title,
    'URL:' + location.origin + '/',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
  const a = document.createElement('a')
  a.download = 'Secret-Santa.ics'
  a.href = URL.createObjectURL(new Blob([details], { type: 'text/calendar;charset=utf-8' }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
function seenKey(channel) {
  return 'seen-' + room.me + '-' + channel
}
function unread(channel, n) {
  try {
    return n > Number(localStorage.getItem('sg-' + seenKey(channel)) || 0)
      ? tr(' · New note', ' · Yeni mesaj')
      : ''
  } catch {
    return ''
  }
}
let channel = 'toSanta'
function drawChat(data) {
  const feed = $('#feed')
  if (!feed || !data.thread) return
  room.notesIn = data.notesIn
  room.notesOut = data.notesOut
  save(seenKey(channel), String(data.thread.length))
  const mine = channel === 'toPerson'
  feed.innerHTML =
    data.thread
      .map(
        (m) =>
          '<div class="bubble ' +
          (m.santa === mine ? 'mine' : '') +
          '"><b>' +
          safe(
            m.santa === mine
              ? tr('You', 'Sen')
              : mine
                ? tr('Your recipient', 'Hediye alacağın kişi')
                : tr('Your Santa', 'Noel Baban'),
          ) +
          '</b>' +
          safe(m.body) +
          '</div>',
      )
      .join('') || '<p class="center muted">' + tr('No messages yet.', 'Henüz mesaj yok.') + '</p>'
  feed.dataset.length = String(data.thread.length)
  feed.scrollTop = feed.scrollHeight
}
function chat(side) {
  const before = ui,
    previous = screen === 'notes' ? notes : lobby
  return wait(async () => {
    const d = await api('chat', { channel: side })
    if (ui !== before) return
    if (!d.me || !d.thread) throw Error('missing')
    channel = side
    const toPerson = side === 'toPerson'
    page(
      'chat',
      toPerson ? tr('Ask anonymously', 'İsimsiz mesaj') : tr('My Santa', 'Noel Babam'),
      'mail',
      '<p>' +
        (toPerson
          ? tr(
              'Ask the person you drew for a hint. Your name stays hidden, so skip the signature.',
              'Hediye alacağın kişiden ipucu iste. İsmin gizli kalsın, imza atma!',
            )
          : tr(
              'Only you and the person buying your gift see these notes. Come back here to check for replies.',
              'Bu mesajları sadece sen ve sana hediye alacak kişi görür. Yanıtlar için buraya tekrar bak.',
            )) +
        '</p><div id="feed" role="log"></div><form id="chat"><label>' +
        tr('Message', 'Mesaj') +
        '<textarea name="message" rows="2" maxlength="240" required placeholder="' +
        (toPerson
          ? tr('What’s your favorite color?', 'En sevdiğin renk ne?')
          : tr('Here’s a hint…', 'Bir ipucu…')) +
        '"></textarea></label>' +
        submit(tr('Send note', 'Mesaj gönder'), 'mail') +
        '</form>',
      previous,
    )
    drawChat(d)
    const rev = ui
    async function refresh() {
      if (ui !== rev) return
      if (!document.hidden && !busy) {
        try {
          const next = await api('chat', { channel: side })
          if (ui !== rev) return
          if (!busy && next.thread?.length !== Number($('#feed').dataset.length || -1)) {
            drawChat(next)
            $('#feed').dataset.length = next.thread?.length
          }
        } catch (e) {
          if (ui === rev) panel.querySelector('.error').textContent = error(e.message)
        }
      }
      if (ui === rev) poll = setTimeout(refresh, 9000)
    }
    poll = setTimeout(refresh, 9000)
  })
}

async function card() {
  const canvas = await renderCard({
    title: room.title,
    code: room.code,
    day: date(room.date),
    budget: room.budget,
    link: url(false),
    caption: tr('You’re invited!', 'Davetlisin!'),
  })
  page(
    'card',
    tr('Your invite card', 'Davetiyen'),
    'mail',
    stack('<div id="post"></div>' + btn('saveCard', tr('Save invitation', 'Davetiyeyi kaydet'), 'gift')),
    invite,
  )
  $('#post').append(canvas)
}
function saveCard() {
  const a = document.createElement('a')
  a.download = 'Snowglobe-invite.png'
  a.href = $('#postcard').toDataURL('image/png')
  a.click()
}
const act = {
  landing,
  members,
  notes,
  motion: toggleMotion,
  install: installPage,
  requestInstall,
  siteLink: () => copy(location.origin + '/'),
  card: () => wait(card),
  saveCard,
  calendar,
  forget: (code) =>
    wait(async () => {
      await forget(code)
      landing()
      if (Object.keys(library).length) saved()
    }),
  resumeInvite,
  inviteLogin: (code) => {
    returnInvite = code
    accountPage()
  },
  account: () =>
    wait(async () => {
      if (!dialog.open)
        page(
          'loading',
          accountLabel(),
          'user',
          '<p>' + tr('Checking your account…', 'Hesabın kontrol ediliyor…') + '</p>' + err,
        )
      await ready
      if (account.device) await reloadAccount()
      accountPage()
    }),
  link: (code) =>
    wait(async () => {
      setAccount(await access('link', { code, key: guests[code].key }))
      if (!account.rooms[code]) throw Error('closed')
      broadcast()
      accountPage()
      note(tr('Group linked', 'Grup bağlandı'))
    }),
  logout: () => signOut('logout'),
  askClear,
  clear: () => signOut('clear'),
  receive,
  send,
  accept: () =>
    wait(async () => {
      const { groupData, key } = pending
      await remember(groupData, key)
      lobby()
      play(2)
      party()
    }),
  toPerson: () => chat('toPerson'),
  toSanta: () => chat('toSanta'),
  create,
  how,
  close,
  join: () => join(),
  back: () => backTo?.(),
  library: () =>
    wait(async () => {
      await ready
      if (account.device) await reloadAccount()
      saved()
    }),
  resume: (code) => getGroup(code),
  language: () => {
    lang = tr('tr', 'en')
    save('lang', lang)
    home()
    if (screen === 'lobby') lobby()
  },
  sound: () => {
    sound = !sound
    save('sound', sound ? 'yes' : 'no')
    home()
    if (screen === 'lobby') lobby()
    play(1)
  },
  lobby,
  invite,
  private: personal,
  copy: () => copy(url(false)),
  copyPrivate: () => copy(url(true)),
  share: () =>
    navigator
      .share({
        title: 'Snowglobe',
        text: tr('Join our Secret Santa · ', 'Yılbaşı çekilişine katıl · ') + room.title,
        url: url(false),
      })
      .catch((e) => {
        if (e.name !== 'AbortError') copy(url(false))
      }),
  refresh: () =>
    wait(async () => {
      let d = await api('view')
      if (!d.me) return unavailable(room.code)
      room = d
      members()
      note(tr('Group updated', 'Grup güncellendi'))
    }),
  wish: () =>
    page(
      'wish',
      tr('My wishlist', 'Dilek listem'),
      'heart',
      '<p>' +
        tr(
          'Only your Santa gets to read this. You can update it even after the draw.',
          'Bunu sadece sana hediye alacak kişi görebilir. Çekilişten sonra da güncelleyebilirsin.',
        ) +
        '</p><form id="wish">' +
        wishField(room.wish) +
        submit(tr('Save wishlist', 'Listeyi kaydet')) +
        '</form>',
      lobby,
    ),
  remove: ask,
  end: () => ask(null),
  confirmRemove: (id) =>
    wait(async () => {
      room = await api('remove', { id })
      members()
    }),
  confirmEnd: () =>
    wait(async () => {
      await api('close')
      await forget(room.code)
      landing()
    }),
  rules: () => {
    pairs = []
    rules()
  },
  addPair: () => {
    let a = $('#first').value,
      b = $('#second').value
    if (a === b || pairs.some((p) => p.includes(a) && p.includes(b))) {
      panel.querySelector('.error').textContent = tr(
        'Choose two different people or a new pair.',
        'Farklı iki kişi veya yeni bir ikili seç.',
      )
      return
    }
    pairs.push([a, b])
    rules()
  },
  dropPair: (i) => {
    pairs.splice(Number(i), 1)
    rules()
  },
  draw: () =>
    wait(async () => {
      room = await api('draw', { pairs, roster: room.members.map((m) => m.id).join(',') })
      play(2)
      lobby()
      party()
    }),
  reveal: () => reveal(false),
  demo: () => reveal(true),
  open: () => wait(open),
  hide: () => (demo ? how() : lobby()),
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-act]')
  if (b && !busy) {
    if (b.dataset.act !== 'sound') play()
    act[b.dataset.act]?.(b.dataset.id)
  }
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  if (busy) return
  const form = e.target,
    d = Object.fromEntries(new FormData(form))
  if (form.id === 'send') return confirmSend(d.pair)
  if (form.id === 'offer') return wait(() => offer(d.group))
  if (form.id === 'join') {
    const [code, key] = d.code.trim().split('#').pop().split('~')
    getGroup(code.toUpperCase().replace(/[\s-]/g, ''), key)
    return
  }
  wait(async () => {
    if (form.id === 'chat') {
      const before = ui,
        res = await api('note', { channel, message: d.message })
      if (ui === before) {
        form.reset()
        drawChat(res)
        play(1)
      }
    } else if (form.id === 'create') {
      const newKey = keygen()
      await ready
      await remember(await api('create', d, null, newKey), newKey, true)
      play(1)
      lobby()
      invite()
    } else if (form.id === 'guest') {
      await remember(await api('join', d, guestCode, guestKey), guestKey, true)
      guestCode = guestKey = null
      play(1)
      lobby()
    } else if (form.id === 'wish') {
      room = await api('wish', d)
      lobby()
      note(tr('Wishlist saved', 'Liste kaydedildi'))
    }
  })
})
function hashRoute() {
  if (!location.hash) return
  const [code, key] = location.hash.slice(1).split('~')
  history.replaceState(null, '', location.pathname)
  if (code.startsWith('pair=')) {
    send()
    confirmSend(code.slice(5))
    return
  }
  join(code)
  getGroup(code.toUpperCase(), key)
}
updateLibrary()
const ready = reloadAccount().catch(() => {})
addEventListener('storage', (e) => {
  if (e.key === 'sg-identity' || e.key === null) {
    location.reload()
    return
  }
  if (e.key === 'sg-rooms') {
    try {
      guests = JSON.parse(e.newValue || '{}') || {}
      updateLibrary()
      if (room && library[room.code]?.key !== secret) landing()
    } catch {}
  }
})
addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload()
})
const sceneReady = import('/globe.js')
  .then((mod) => {
    scene = mod
    if (dialog.open) scene.setMode(null)
    else if (screen === 'lobby') attachGift()
  })
  .catch(() => {
    // The lightweight sky and pointer effects also work without WebGL.
  })
addEventListener('hashchange', () => {
  if (!busy) hashRoute()
})
function showResume() {
  $('#home').hidden = true
  const loading = $('#resuming')
  loading.hidden = false
  loading.innerHTML =
    '<img src="/mark.svg" alt="" width="68" height="68">' + tr('Opening your group…', 'Grubun açılıyor…')
}
try {
  if (!location.hash && (Object.keys(guests).length || localStorage.getItem('sg-recent'))) showResume()
} catch {}
ready.then(async () => {
  try {
    if (location.hash) return hashRoute()
    if (ui === 0 && !busy && Object.keys(library).length) {
      showResume()
      await wait(resumeLast)
    }
  } finally {
    $('#resuming').hidden = true
    if (board.hidden) $('#home').hidden = false
  }
})
document.addEventListener('visibilitychange', () => {
  if (
    !document.hidden &&
    !busy &&
    account.device &&
    (!screen || ['lobby', 'members', 'library', 'account'].includes(screen))
  ) {
    const rev = ui
    reloadAccount()
      .then(() => {
        if (rev !== ui || busy) return
        if (screen === 'library') saved()
        if (screen === 'account') accountPage()
      })
      .catch(() => {})
  }
  if (document.hidden && !dialog.open && board.hidden) resetShow()
  if (document.hidden && screen === 'result' && !busy) act.hide()
  if (!document.hidden && ['lobby', 'members'].includes(screen) && !busy) schedule(0)
})

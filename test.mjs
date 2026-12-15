import test from 'node:test'
import assert from 'node:assert/strict'
import { create, apply, project, match } from './lib/game.js'
test('all sizes, no self draw, unique recipients', () => {
  for (let n = 3; n <= 32; n++)
    for (let i = 0; i < 35; i++) {
      const ids = Array.from({ length: n }, (_, j) => String(j))
      const pairs = n > 3 ? [['0', '1']] : []
      const m = match(ids, pairs)
      assert.equal(new Set(Object.values(m)).size, n)
      for (let id of ids) assert.notEqual(id, m[id])
      for (let [a, b] of pairs) {
        assert.notEqual(m[a], b)
        assert.notEqual(m[b], a)
      }
    }
  assert.equal(match(['a', 'b', 'c'], [['a', 'b']]), null)
})
test('participant and host boundaries, roster change, lockdown, wishlist updates', () => {
  const s = create({ hash: 'a', name: 'A', title: 'Crew', date: new Date().toISOString().slice(0, 10) })
  const join = (name) => apply(s, { kind: 'join', name, hash: name.toLowerCase(), wish: name + ' wishes' })
  join('B')
  join('C')
  const roster = () => s.members.map((m) => m.id).join(',')
  const cmd = { kind: 'draw', hash: 'a', roster: roster(), pairs: [] }
  assert.equal(apply(s, { ...cmd, hash: 'b' }), 'locked')
  join('D')
  assert.equal(apply(s, cmd), 'changed')
  cmd.roster = roster()
  assert.equal(apply(s, cmd), undefined)
  assert.equal(apply(s, cmd), 'locked')
  assert.equal(join('E'), 'locked')
  assert(!project(s, 'z', true).members)
  for (let m of s.members) {
    const p = project(s, m.hash)
    assert(!p.match && !p.matches && !p.members.some((x) => x.hash || x.wish))
    const target = s.members.find((t) => t.id === s.matches[m.id])
    apply(s, { kind: 'wish', hash: target.hash, wish: 'Books' })
    assert.deepEqual(project(s, m.hash, true).match, { name: target.name, wish: 'Books' })
  }
})
test('each person only sees the two message threads they belong to', () => {
  const s = create({ hash: 'one', name: 'One', title: 'Group', date: new Date().toISOString().slice(0, 10) })
  for (const name of ['two', 'three', 'four']) apply(s, { kind: 'join', name, hash: name })
  assert.equal(apply(s, { kind: 'note', channel: 'toPerson', hash: 'one', message: 'x' }), 'locked')
  apply(s, { kind: 'draw', hash: 'one', roster: s.members.map((m) => m.id).join(','), pairs: [] })
  const to = s.members.find((m) => m.id === s.matches[s.members[0].id])
  apply(s, { kind: 'note', channel: 'toPerson', hash: 'one', message: 'Coffee?' })
  apply(s, { kind: 'note', channel: 'toSanta', hash: to.hash, message: 'Yes!' })
  const a = project(s, 'one', false, 'toPerson'),
    b = project(s, to.hash, false, 'toSanta')
  assert.deepEqual(a.thread, b.thread)
  assert.equal(a.thread.length, 2)
  assert.equal(a.thread[1].santa, false)
  assert(!b.match)
  assert(!project(s, 'one').thread)
  assert(!project(s, '?', true, 'toPerson').thread)
  for (const m of s.members.slice(1).filter((m) => m !== to)) {
    for (const channel of ['toSanta', 'toPerson'])
      assert.deepEqual(project(s, m.hash, true, channel).thread, [])
  }
})

import {
  newState,
  verifiedIdentity,
  sessionFor,
  seal,
  open,
  profile,
  linkRecord,
  update,
  lifetime,
  authorized,
} from './lib/access.js'
import { digest } from './lib/game.js'
import { endpoint, pack, unpack } from './src/transfer.js'
test('Google subject binds sessions, challenge and audience checks fail closed', () => {
  const p = { nonce: 'abc', sub: 'subject1', email: 'test@example.com', email_verified: true }
  const id = verifiedIdentity(p, 'abc')
  assert.notEqual(id.id, verifiedIdentity({ ...p, sub: 'subject2' }, 'abc').id)
  assert.equal(id.id, verifiedIdentity({ ...p, email: 'new@example.com' }, 'abc').id)
  for (const data of [{ nonce: 'x' }, { email_verified: false }, { azp: 'other' }, { sub: '' }]) {
    assert.throws(() => verifiedIdentity({ ...p, ...data }, 'abc'))
  }
  assert.throws(() => verifiedIdentity(p, null))
})
test('two sign-ins restore only verified groups, preserve draw and allow independent logout', () => {
  const now = Date.now()
  const s = { ...newState(), expires: now + 50000, type: 'profile' }
  const identity = { id: 'id', subject: 'one' }
  const pc = sessionFor(s, identity),
    phone = sessionFor(s, identity)
  assert.notEqual(pc.cookie, phone.cookie)
  const login = (ses) =>
    update(
      s,
      {
        kind: 'login',
        generation: digest(s.seed),
        hash: ses.hash,
        email: seal(ses.key, 'email', 'one@example.com'),
      },
      now,
    )
  login(pc)
  const key = 'c'.repeat(48)
  const group = create({
    hash: digest(key),
    name: 'A',
    title: 'friends',
    date: new Date().toISOString().slice(0, 10),
  })
  for (const name of ['B', 'C']) apply(group, { kind: 'join', name, hash: digest(name) })
  apply(group, {
    kind: 'draw',
    pairs: [],
    hash: digest(key),
    roster: group.members.map((m) => m.id).join(','),
  })
  const target = project(group, digest(key), true).match.name
  assert.ok(target)
  const record = linkRecord(group, group.code, key)
  assert.throws(() => linkRecord(group, group.code, 'b'.repeat(48)))
  const box = seal(pc.key, 'slot', record)
  assert.throws(() => open(pc.key, 'wrong', box))
  const link = { kind: 'link', slot: 'slot', owner: 'owner', box, until: now + 30000, hash: pc.hash }
  assert.equal(update(s, link), true)
  assert.equal(update(s, { ...link, owner: 'other' }), 'conflict')
  assert.equal(update(s, { ...link, hash: 'fake' }), 'auth')
  assert.throws(() => profile(s, phone))
  assert.equal(login(phone), true)
  assert.ok(!JSON.stringify(s).includes(key))
  const result = profile(s, phone)
  assert.equal(project(group, digest(result.rooms[group.code].key), true).match.name, target)
  assert.equal(result.email, 'one@example.com')
  assert.equal(authorized(s, pc.hash, now + lifetime * 1000), false)
  assert.equal(update(s, { kind: 'logout', hash: pc.hash }), true)
  assert.throws(() => profile(s, pc))
  assert.deepEqual(profile(s, phone), result)
  assert.equal(update(s, { kind: 'clear', hash: phone.hash }), true)
  assert.throws(() => profile(s, phone))
  assert.deepEqual(s.rooms, {})
})
test('device pairing binds the code to the receiver, rejects tampering, replay and expiry', async () => {
  const a = await endpoint(),
    b = await endpoint(),
    record = { key: 'c'.repeat(48), code: 'KLMNP2345' }
  assert.equal(a.code.length, 10)
  const packet = await pack(a.pub, a.code, record)
  assert.deepEqual(await unpack(a, packet), record)
  await assert.rejects(unpack(b, packet))
  await assert.rejects(pack(a.pub, b.code, record))
  await assert.rejects(unpack(a, { ...packet, body: 'AAAA' + packet.body.slice(4) }))
  await assert.rejects(unpack(a, await pack(a.pub, a.code, { code: '__proto__', key: record.key })))
  assert.ok(!JSON.stringify(packet).includes(record.key))
  const s = { type: 'pair', expires: 500 }
  assert.equal(update(s, { packet }, 499), true)
  assert.equal(update(s, { packet }, 499), 'expired')
  assert.equal(update({ type: 'pair', expires: 500 }, { packet }, 500), 'expired')
})

import { gesture, detector, phoneShake } from './src/shake.js'
import { platform, guide } from './src/install.js'
import { readFileSync } from 'node:fs'
test('drag direction changes trigger a shake exactly once, a rotation or a slow drag does not', () => {
  for (const width of [280, 680]) {
    const trace = gesture(0, 10, width, 0)
    assert.equal(trace.push(3, 12, 40), false)
    assert.equal(trace.moved, false)
    assert.equal(trace.push(width / 3, 10, 100), false)
    assert.equal(trace.moved, true)
    assert.equal(trace.push(width / 2, 10, 200), false)
    assert.equal(trace.push(5, 13, 280), false)
    assert.equal(trace.push(90, 11, 390), true)
    assert.equal(trace.push(4, 11, 490), false)
    const slow = gesture(0, 0, width, 0)
    for (let i = 0; i < 8; i++) assert.equal(slow.push(i % 2 ? 88 : 0, 0, i * 500), false)
  }
})
const accel = (x, y = 0, z = 0) => ({ acceleration: { x, y, z } })
const raw = (y) => ({ accelerationIncludingGravity: { x: 0, y, z: 9.81 } })
test('phone shake needs opposed impulses, with cooldown and gravity compensation', () => {
  const sense = detector()
  for (let i = 0; i < 50; i++) assert.equal(sense(accel(2, 3, 4), 20 * i), false)
  assert.equal(sense(accel(15), 1200), false)
  assert.equal(sense(accel(-15), 2000), false)
  assert.equal(sense(accel(10), 2150), true)
  assert.equal(sense(accel(-19), 2250), false)
  assert.equal(sense(accel(16), 2440), false)
  const gravity = detector()
  assert.equal(gravity(raw(0), 0), false)
  assert.equal(gravity(raw(14), 120), false)
  assert.equal(gravity(raw(-12), 254), true)
  const rotate = detector()
  for (let t = 0; t < 240; t++) assert.equal(rotate(raw(9.8 * Math.sin(t * 0.021)), t * 15), false)
})
test('permission-gated mobile motion starts on opt-in and pauses in dialogs and hidden tabs', async (t) => {
  let requests = 0,
    shakes = 0,
    time = 500
  const win = new EventTarget(),
    doc = new EventTarget()
  win.DeviceMotionEvent = { requestPermission: async () => (++requests === 1 ? 'denied' : 'granted') }
  const props = {
    window: win,
    document: doc,
    navigator: { maxTouchPoints: 5 },
    localStorage: { getItem: () => null, setItem: () => {} },
    performance: { now: () => (time += 170) },
  }
  for (const [name, value] of Object.entries(props)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true })
    t.after(() => {
      if (before) Object.defineProperty(globalThis, name, before)
      else delete globalThis[name]
    })
  }
  const actions = phoneShake(() => shakes++)
  const pulse = () => {
    time += 3000
    for (const a of [16, -14]) win.dispatchEvent(Object.assign(new Event('devicemotion'), accel(a)))
  }
  assert.equal(requests, 0)
  assert.equal(actions.offer, true)
  assert.equal(await actions.toggle(), false)
  pulse()
  assert.equal(shakes, 0)
  assert.equal(await actions.toggle(), true)
  pulse()
  assert.equal(shakes, 1)
  actions.pause(true)
  pulse()
  assert.equal(shakes, 1)
  actions.pause(false)
  pulse()
  assert.equal(shakes, 2)
  doc.hidden = true
  doc.dispatchEvent(new Event('visibilitychange'))
  pulse()
  assert.equal(shakes, 2)
  doc.hidden = false
  doc.dispatchEvent(new Event('visibilitychange'))
  pulse()
  assert.equal(shakes, 3)
  await actions.toggle()
  pulse()
  assert.equal(shakes, 3)
})
test('installation paths prioritize native prompts and detect mobile browsers, webviews and iPad desktop mode', () => {
  const en = (a) => a
  for (const [ua, browser, match] of [
    ['iPhone AppleWebKit Mobile Safari/605', 'Safari', 'Share in Safari'],
    ['iPhone CriOS/142 Mobile Safari/605', 'Chrome', 'address bar in Chrome'],
    ['Android Chrome/124 Mobile Safari/537', 'Chrome', '⋮ menu'],
    ['Android SamsungBrowser/22 Chrome/120', 'Samsung Internet', 'Add page to'],
    ['Android Firefox/124', 'Firefox', 'Firefox menu'],
    ['Android; wv) Chrome/121 Instagram 282', 'Chrome', 'Open in Chrome'],
    ['iPhone AppleWebKit Mobile Instagram 180', '', 'Open in Safari'],
    ['Macintosh AppleWebKit Safari/605', 'Safari', 'Share in Safari'],
  ]) {
    const device = platform(ua, 5)
    assert.equal(device.family, browser)
    assert.equal(device.mobile, true)
    assert.ok(guide(device, en, false).join(' ').includes(match))
    assert.ok(guide(device, en, true).join(' ').includes('Install Snowglobe'))
  }
  assert.equal(platform('Macintosh AppleWebKit Safari/605', 0).mobile, false)
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  assert.equal(manifest.start_url, '/')
  assert.equal(manifest.display, 'standalone')
  assert.ok(manifest.icons.some((i) => i.purpose === 'maskable'))
})

import { bindGlobe } from './src/shake.js'
test('pointer binding rotates on a swipe, celebrates once per zigzag and supports tap and keyboard', () => {
  const events = [],
    button = { clientWidth: 410, setPointerCapture() {} }
  const stage = {
    grab() {},
    release() {},
    turn(d) {
      events.push(d > 0 ? 'right' : 'left')
    },
    nudge(sign) {
      events.push(sign)
    },
  }
  bindGlobe(
    button,
    () => stage,
    (kind) => events.push(kind),
  )
  function swipe(path) {
    const point = { pointerId: 1, isPrimary: true, button: 0, clientX: 100, clientY: 90, timeStamp: 0 }
    button.onpointerdown(point)
    for (const x of path) {
      point.clientX = x
      point.timeStamp += 90
      button.onpointermove(point)
    }
    button.onpointerup(point)
    button.onclick({ detail: 1 })
  }
  swipe([180, 250])
  assert.deepEqual(events, ['right', 'right'])
  swipe([160, 82, 178, 75])
  assert.deepEqual(events.slice(2), ['right', 'left', 'drag'])
  swipe([103])
  button.onclick({ detail: 0 })
  button.onkeydown({ key: 'ArrowLeft', preventDefault() {} })
  assert.deepEqual(events.slice(-3), ['tap', 'tap', -1])
})

import { giftDays, groupAction, lastGroup, marker } from './src/dashboard.js'

test('gift countdown uses calendar days across years, DST and gift day', () => {
  assert.equal(giftDays('2026-12-25', '2026-12-15'), 10)
  assert.equal(giftDays('2027-01-01', '2026-12-31'), 1)
  assert.equal(giftDays('2026-03-09', '2026-03-07'), 2)
  assert.equal(giftDays('2026-12-25', '2026-12-25'), 0)
  assert.equal(giftDays('2026-12-25', '2026-12-27'), -2)
})

test('group dashboard shows the right action without requesting or exposing a match', () => {
  const s = create({
    hash: 'a',
    name: 'Ada',
    title: 'Cocoa Club',
    date: new Date().toISOString().slice(0, 10),
  })
  const action = (hash) => groupAction(project(s, hash))
  assert.equal(action('a'), 'invite')
  apply(s, { kind: 'join', hash: 'b', name: 'Milo' })
  assert.equal(action('a'), 'invite')
  apply(s, { kind: 'join', hash: 'c', name: 'Noel' })
  assert.equal(action('a'), 'rules')
  assert.equal(action('b'), 'invite')
  apply(s, { kind: 'draw', hash: 'a', roster: s.members.map((m) => m.id).join(','), pairs: [] })
  for (const hash of ['a', 'b', 'c']) {
    assert.equal(action(hash), 'reveal')
    assert.equal('match' in project(s, hash), false)
    assert.ok(project(s, hash, true).match.name)
  }
})

test('auto-open sole or most recent membership, ask on a fresh device with multiple groups', async () => {
  const a = { key: 'a'.repeat(48) }
  const b = { key: 'b'.repeat(48) }
  const groups = { first: a, second: b }
  assert.equal(await lastGroup({}, null), null)
  assert.equal(await lastGroup({ first: a }, null), 'first')
  assert.equal(await lastGroup(groups, null), null)
  assert.equal(await lastGroup(groups, await marker(b.key)), 'second')
  assert.equal(await lastGroup(groups, await marker('c'.repeat(48))), null)
})

/* Diced Game Boost: play games, rank up, post on Instagram, earn coins.
   DEMO: everything lives in this phone's localStorage. No server, no OTP, nothing is sent anywhere.
   The real version needs a small backend (phone OTP, one shared list of posts and coins). */
(() => {
'use strict'

/* ---------- settings the cafe edits ---------- */
const CFG = {
  handle: '@diced.cafe',        // SAMPLE handle: replace with the cafe's real Instagram name
  hashtag: '#DicedCafe',
  key: 'dicedBoost',
  dayCap: 8,                    // most plays that can earn XP per day
  postXp: 20,                   // extra XP when a post is verified
  newGameXp: 10,                // extra XP the first time you ever play a game
  hatTrick: 30                  // extra XP for 3 different games in one day
}
const TIERS = [
  { n: 'Pawn',   xp: 0,    mult: 1,    c: '#cbb4ff' },
  { n: 'Knight', xp: 200,  mult: 1.25, c: '#9ce8cb' },
  { n: 'Rook',   xp: 600,  mult: 1.5,  c: '#ffdf72' },
  { n: 'Queen',  xp: 1500, mult: 2,    c: '#ff9fc4' }
]
const LEVELS = ['', 'Easy', 'Medium', 'Hard']
const PLAY_XP = [0, 15, 30, 50]      // by game level
const POST_COINS = [0, 10, 20, 35]   // by game level, before the tier boost
const REWARDS = [
  { n: 'Free chai', cost: 60 },
  { n: '30 min free table time', cost: 120 },
  { n: 'Free seat at game night', cost: 250 },
  { n: 'Bring a friend free (Queen pick)', cost: 400 }
]

/* ---------- tiny helpers ---------- */
const $ = id => document.getElementById(id)
const el = (tag, props, ...kids) => {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(props || {})) {
    if (k === 'class') e.className = v
    else if (k === 'text') e.textContent = v
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v)
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v)
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k))
  return e
}
const svgNS = 'http://www.w3.org/2000/svg'
const PIPS = [[], [[12, 12]], [[7, 7], [17, 17]], [[7, 7], [12, 12], [17, 17]], [[7, 7], [17, 7], [7, 17], [17, 17]]]
function die(n, color, cls) {
  const s = document.createElementNS(svgNS, 'svg')
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'bx-die ' + (cls || '')); s.setAttribute('aria-hidden', 'true')
  const r = document.createElementNS(svgNS, 'rect')
  for (const [k, v] of Object.entries({ x: 1.5, y: 1.5, width: 21, height: 21, rx: 6, fill: color, stroke: '#221c30', 'stroke-width': 1.8 })) r.setAttribute(k, v)
  s.append(r)
  for (const [x, y] of PIPS[n]) {
    const c = document.createElementNS(svgNS, 'circle')
    for (const [k, v] of Object.entries({ cx: x, cy: y, r: 2.2, fill: '#221c30' })) c.setAttribute(k, v)
    s.append(c)
  }
  return s
}
const coin = () => el('span', { class: 'bx-coin', 'aria-hidden': 'true', text: 'C' })
const today = () => new Date().toLocaleDateString('en-CA')
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const fmt = n => String(Math.round(n))
const mult = m => '×' + (+m.toFixed(2))

/* ---------- saved state ---------- */
let S = load()
function load() { try { const s = JSON.parse(localStorage[CFG.key] || 'null'); if (s && s.v === 1) return s } catch {} return null }
function save() { try { localStorage[CFG.key] = JSON.stringify(S) } catch {} }
const tierIdx = xp => TIERS.reduce((a, t, i) => xp >= t.xp ? i : a, 0)
const gameName = i => games[i][0]
const gameLevel = i => games[i][5]

/* ---------- account ---------- */
function cleanPhone(v) {
  let d = String(v).replace(/\D/g, '')
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2)
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1)
  return /^[6-9]\d{9}$/.test(d) ? d : null
}
const maskPhone = p => p.slice(0, 2) + '••••••' + p.slice(-2)

function join(name, phone) {
  S = { v: 1, name: name.trim().slice(0, 24), phone, xp: 0, coins: 0, plays: [], posts: [], vouchers: [], joined: Date.now() }
  save(); refresh()
}

/* ---------- earning ---------- */
function logPlay(i) {
  const d = today()
  const todays = S.plays.filter(p => p.d === d)
  if (todays.some(p => p.i === i)) return { ok: false, msg: 'Already logged today. Come back tomorrow for more XP.' }
  if (todays.length >= CFG.dayCap) return { ok: false, msg: 'That is the daily limit of ' + CFG.dayCap + ' games. See you tomorrow!' }
  const first = !S.plays.some(p => p.i === i)
  let xp = PLAY_XP[gameLevel(i)] + (first ? CFG.newGameXp : 0)
  const notes = [first ? 'New game +' + CFG.newGameXp : '']
  const play = { id: uid(), i, d, t: Date.now(), xp, post: null }
  S.plays.push(play)
  if (new Set(S.plays.filter(p => p.d === d).map(p => p.i)).size === 3) { xp += CFG.hatTrick; play.xp = xp; notes.push('3 games today +' + CFG.hatTrick) }
  addXp(xp)
  save(); refresh()
  return { ok: true, xp, notes: notes.filter(Boolean) }
}

function addXp(n) {
  const before = tierIdx(S.xp)
  S.xp += n
  const after = tierIdx(S.xp)
  if (after > before) setTimeout(() => rankUp(after), 350)
}

function igUrl(v) {
  try {
    const u = new URL(String(v).trim())
    const h = u.hostname.replace(/^www\./, '')
    if (u.protocol !== 'https:' || (h !== 'instagram.com' && h !== 'instagr.am')) return null
    if (!/^\/([\w.]+\/)?(p|reel|reels|tv)\/[\w-]+\/?$/.test(u.pathname)) return null
    return 'https://www.instagram.com' + u.pathname.replace(/\/?$/, '/')
  } catch { return null }
}

function playFor(i) {   // latest play of this game that can still take a post
  const old = Date.now() - 3 * 864e5
  return [...S.plays].reverse().find(p => p.i === i && p.t > old)
}
const postOf = p => p && p.post ? S.posts.find(x => x.id === p.post) : null

function submitPost(i, raw) {
  const p = playFor(i)
  if (!p) return { ok: false, msg: 'Log that you played this game first.' }
  const cur = postOf(p)
  if (cur && cur.st !== 'no') return { ok: false, msg: 'This visit already has a post.' }
  const url = igUrl(raw)
  if (!url) return { ok: false, msg: 'Paste the Instagram post link, like instagram.com/p/… or /reel/…' }
  if (S.posts.some(x => x.url === url)) return { ok: false, msg: 'That post was already sent.' }
  const post = { id: uid(), i, url, t: Date.now(), st: 'pending', coins: 0 }
  S.posts.push(post); p.post = post.id
  save(); refresh()
  return { ok: true }
}

function decide(id, yes) {
  const post = S.posts.find(x => x.id === id)
  if (!post || post.st !== 'pending') return
  if (yes) {
    const t = TIERS[tierIdx(S.xp)]
    post.coins = Math.round(POST_COINS[gameLevel(post.i)] * t.mult)
    post.st = 'ok'
    S.coins += post.coins
    addXp(CFG.postXp)
  } else post.st = 'no'
  save(); refresh()
}

function redeem(idx) {
  const r = REWARDS[idx]
  if (!r || S.coins < r.cost) return null
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const b = crypto.getRandomValues(new Uint8Array(5))
  const code = 'DCD-' + [...b].map(x => a[x % a.length]).join('')
  S.coins -= r.cost
  S.vouchers.push({ code, n: r.n, cost: r.cost, t: Date.now(), used: false })
  save(); refresh()
  return code
}

/* ---------- little pieces of UI ---------- */
function bar(pct) {
  return el('span', { class: 'bx-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(pct) },
    el('span', { style: 'width:' + Math.max(3, Math.min(100, pct)) + '%' }))
}
function progress() {
  const i = tierIdx(S.xp), t = TIERS[i], nx = TIERS[i + 1]
  if (!nx) return { pct: 100, text: S.xp + ' XP · top rank' }
  return { pct: (S.xp - t.xp) / (nx.xp - t.xp) * 100, text: (nx.xp - S.xp) + ' XP to ' + nx.n }
}
function chip(text, cls) { return el('span', { class: 'bx-chip ' + (cls || ''), text }) }
function copyBtn(text, label) {
  const b = el('button', { class: 'pill bx-sm', type: 'button', text: label })
  b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); b.textContent = 'Copied ✓' }
    catch {
      const t = el('textarea', { readonly: true, style: 'position:fixed;opacity:0;top:0', 'aria-hidden': 'true' }); t.value = text
      document.body.append(t); t.select()
      let ok = false; try { ok = document.execCommand('copy') } catch {}
      t.remove(); b.textContent = ok ? 'Copied ✓' : 'Copy not allowed here'
    }
    setTimeout(() => b.textContent = label, 1800)
  })
  return b
}
function caption(i) { return 'Playing ' + gameName(i) + ' at ' + CFG.handle + ' ' + CFG.hashtag }

/* ---------- home strip ---------- */
function strip() {
  let s = $('bxStrip')
  if (!s) {
    s = el('button', { id: 'bxStrip', class: 'bx-strip', type: 'button' })
    s.addEventListener('click', openPanel)
    document.querySelector('main > section').before(s)
  }
  s.replaceChildren()
  if (!S) {
    s.append(
      el('span', { class: 'bx-stripdice' }, die(1, TIERS[0].c), die(2, TIERS[1].c), die(3, TIERS[2].c), die(4, TIERS[3].c)),
      el('span', { class: 'bx-stripmain' }, el('b', { text: 'Game Boost' }), el('small', { text: 'Play, post, earn coins. 4 ranks, up to ×2 coins.' })),
      el('span', { class: 'bx-go', text: 'Join free' }))
  } else {
    const t = TIERS[tierIdx(S.xp)], pr = progress()
    s.append(
      die(tierIdx(S.xp) + 1, t.c, 'bx-big'),
      el('span', { class: 'bx-stripmain' }, el('b', { text: t.n + ' · ' + S.name }), bar(pr.pct), el('small', { text: pr.text })),
      el('span', { class: 'bx-bal' }, coin(), el('b', { text: fmt(S.coins) })))
  }
}

/* ---------- box inside each game ---------- */
function gameBox(i) {
  const lv = gameLevel(i), box = el('div', { class: 'bx-box', 'data-game': i })
  const head = el('div', { class: 'bx-head' }, die(lv, TIERS[lv].c), el('b', { text: 'Game Boost' }), chip(LEVELS[lv]))
  box.append(head)
  if (!S) {
    box.append(
      el('p', { text: 'Play this to earn ' + PLAY_XP[lv] + ' XP, then post a photo for ' + POST_COINS[lv] + '+ coins.' }),
      el('button', { class: 'pill pick bx-full', type: 'button', text: 'Join Game Boost', onclick: () => openPanel() }))
    return box
  }
  const t = TIERS[tierIdx(S.xp)], play = playFor(i), post = postOf(play)
  const coinNow = Math.round(POST_COINS[lv] * t.mult)
  if (!play || play.d !== today() && !post) {
    // not played (or an old visit with nothing to post)
    box.append(
      el('p', {}, '+' + (PLAY_XP[lv] + (S.plays.some(p => p.i === i) ? 0 : CFG.newGameXp)) + ' XP for playing' + (S.plays.some(p => p.i === i) ? '' : ' (new game bonus)'), ' · ', el('b', { text: coinNow + ' coins' }), ' for a verified post (' + t.n + ' ' + mult(t.mult) + ')'),
      el('button', { class: 'pill pick bx-full', type: 'button', text: '✓ I played this', onclick: e => {
        const r = logPlay(i)
        if (!r.ok) { note(box, r.msg); return }
        flash('+' + r.xp + ' XP' + (r.notes.length ? ' · ' + r.notes.join(' · ') : ''))
        box.replaceWith(gameBox(i))
      } }))
    return box
  }
  // played: show the post step
  box.append(chip('Played ✓  +' + play.xp + ' XP', 'ok'))
  if (post && post.st === 'pending') {
    box.append(el('p', { text: 'Post sent. Waiting for staff to check the tag. ' + coinNow + ' coins when verified.' }), chip('Pending check', 'wait'))
  } else if (post && post.st === 'ok') {
    box.append(el('p', {}, el('b', { text: '+' + post.coins + ' coins' }), ' added. Post verified, thank you!'), chip('Verified', 'ok'))
  } else {
    if (post && post.st === 'no') box.append(el('p', { class: 'bx-bad', text: 'Staff could not find the tag on that post. Post again and tag ' + CFG.handle + '.' }))
    box.append(
      el('ol', { class: 'bx-steps' },
        el('li', { text: 'Take a photo of your table.' }),
        el('li', {}, 'Post it on Instagram and tag ', el('b', { text: CFG.handle }), '.'),
        el('li', { text: 'Paste the post link here.' })),
      el('div', { class: 'bx-row' }, copyBtn(caption(i), 'Copy caption'), copyBtn(CFG.handle, 'Copy tag')))
    const inp = el('input', { type: 'url', inputmode: 'url', placeholder: 'https://instagram.com/p/…', 'aria-label': 'Instagram post link', autocomplete: 'off' })
    box.append(
      el('label', { class: 'bx-in' }, inp),
      el('button', { class: 'pill pick bx-full', type: 'button', text: 'Send for check · ' + coinNow + ' coins', onclick: () => {
        const r = submitPost(i, inp.value)
        if (!r.ok) { note(box, r.msg); return }
        flash('Sent. Staff will check your tag.')
        box.replaceWith(gameBox(i))
      } }))
  }
  return box
}
function note(box, msg) {
  let n = box.querySelector('.bx-note')
  if (!n) { n = el('p', { class: 'bx-note', role: 'alert' }); box.append(n) }
  n.textContent = msg
}

/* ---------- panel ---------- */
function openPanel() {
  let d = $('bxPanel')
  if (!d) {
    d = el('dialog', { id: 'bxPanel', class: 'bx-dlg', 'aria-label': 'Game Boost' })
    d.addEventListener('click', e => { if (e.target === d) d.close() })
    document.body.append(d)
  }
  drawPanel(d)
  if (!d.open) d.showModal()
}
function closeBtn(d) { return el('button', { class: 'bx-x', type: 'button', 'aria-label': 'Close', text: '✕', onclick: () => d.close() }) }

function ladder(activeIdx) {
  return el('div', { class: 'bx-ladder' }, TIERS.map((t, i) =>
    el('div', { class: 'bx-tier' + (i === activeIdx ? ' cur' : '') + (S && i < activeIdx ? ' done' : '') },
      die(i + 1, t.c), el('b', { text: t.n }), el('span', { text: t.xp ? t.xp + ' XP' : 'Start' }), el('em', { text: mult(t.mult) + ' coins' }))))
}

function drawPanel(d) {
  d.replaceChildren(closeBtn(d))
  const w = el('div', { class: 'bx-wrap' })
  d.append(w)
  if (!S) { drawJoin(w, d); return }
  const ti = tierIdx(S.xp), t = TIERS[ti], pr = progress()
  w.append(
    el('div', { class: 'bx-me' }, die(ti + 1, t.c, 'bx-big'),
      el('div', {}, el('h3', { text: t.n }), el('small', { text: S.name + ' · ' + maskPhone(S.phone) }))),
    el('div', { class: 'bx-stats' },
      el('div', {}, el('small', { text: 'Coins' }), el('b', {}, coin(), ' ' + fmt(S.coins))),
      el('div', {}, el('small', { text: 'XP' }), el('b', { text: String(S.xp) })),
      el('div', {}, el('small', { text: 'Boost' }), el('b', { text: mult(t.mult) }))),
    el('div', { class: 'bx-prog' }, bar(pr.pct), el('small', { text: pr.text })),
    ladder(ti))

  // how it works
  w.append(el('details', { class: 'bx-how' }, el('summary', { text: 'How it works' }),
    el('ol', {},
      el('li', { text: 'Open a game and tap "I played this" to earn XP. Harder games give more. A game you have never played gives a bonus.' }),
      el('li', { text: 'Take a photo, post it on Instagram, tag ' + CFG.handle + ' and paste the link.' }),
      el('li', { text: 'Staff check the tag. Then you get coins. Harder games give more coins.' }),
      el('li', { text: 'Higher ranks multiply your coins. Spend coins on rewards below.' }))))

  // rewards
  w.append(el('h4', { text: 'Rewards (sample)' }),
    el('div', { class: 'bx-rewards' }, REWARDS.map((r, i) => {
      const can = S.coins >= r.cost
      const b = el('button', { class: 'pill bx-sm', type: 'button', disabled: !can, text: can ? 'Redeem' : 'Need ' + (r.cost - S.coins) + ' more' })
      b.addEventListener('click', () => {
        if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Tap to confirm'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'Redeem' } }, 3500); return }
        const code = redeem(i); if (code) { flash('Voucher ' + code); drawPanel(d) }
      })
      return el('div', { class: 'bx-rw' }, el('span', {}, el('b', { text: r.n }), el('small', {}, coin(), ' ' + r.cost)), b)
    })))

  if (S.vouchers.length) w.append(el('h4', { text: 'My vouchers' }), el('div', { class: 'bx-list' }, [...S.vouchers].reverse().map(v =>
    el('div', { class: 'bx-li' + (v.used ? ' off' : '') }, el('span', {}, el('b', { text: v.n }), el('small', { text: 'Show staff: ' + v.code })), chip(v.used ? 'Used' : 'Ready', v.used ? '' : 'ok')))))

  // activity
  const act = [...S.posts.map(p => ({ t: p.t, p })), ...S.plays.map(p => ({ t: p.t, pl: p }))].sort((a, b) => b.t - a.t).slice(0, 8)
  w.append(el('h4', { text: 'Recent' }), act.length ? el('div', { class: 'bx-list' }, act.map(a => a.p
    ? el('div', { class: 'bx-li' }, el('span', {}, el('b', { text: 'Post · ' + gameName(a.p.i) }), el('small', { text: a.p.st === 'ok' ? '+' + a.p.coins + ' coins' : a.p.st === 'no' ? 'Tag not found' : 'Waiting for staff' })), chip(a.p.st === 'ok' ? 'Verified' : a.p.st === 'no' ? 'Not verified' : 'Pending', a.p.st === 'ok' ? 'ok' : a.p.st === 'no' ? 'bad' : 'wait'))
    : el('div', { class: 'bx-li' }, el('span', {}, el('b', { text: 'Played · ' + gameName(a.pl.i) }), el('small', { text: new Date(a.pl.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) })), chip('+' + a.pl.xp + ' XP', 'ok'))))
    : el('p', { class: 'bx-mute', text: 'Nothing yet. Open a game and tap "I played this".' }))

  w.append(el('div', { class: 'bx-foot' },
    el('button', { class: 'bx-link', type: 'button', text: 'Staff desk (demo)', onclick: () => { d.close(); openStaff() } }),
    el('button', { class: 'bx-link', type: 'button', text: 'Delete my account on this phone', onclick: e => {
      const b = e.currentTarget
      if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Tap again to delete everything'; return }
      try { localStorage.removeItem(CFG.key) } catch {}
      S = null; refresh(); d.close()
    } })),
    el('p', { class: 'bx-mute', text: 'Demo: your name and number stay on this phone only. The live version sends a one-time code to your number and keeps your coins safe.' }))
}

function drawJoin(w, d) {
  const name = el('input', { type: 'text', maxlength: 24, placeholder: 'Your name', 'aria-label': 'Your name', autocomplete: 'given-name' })
  const phone = el('input', { type: 'tel', inputmode: 'numeric', placeholder: '10-digit mobile number', 'aria-label': 'Mobile number', autocomplete: 'tel-national' })
  const err = el('p', { class: 'bx-bad', role: 'alert' })
  w.append(
    el('h3', { text: 'Game Boost' }),
    el('p', { text: 'Play games, rank up, and earn coins for sharing your table on Instagram. Higher ranks earn more coins from every post.' }),
    ladder(-1),
    el('label', { class: 'bx-in' }, name),
    el('label', { class: 'bx-in' }, el('span', { class: 'bx-cc', text: '+91' }), phone),
    err,
    el('button', { class: 'pill pick bx-full', type: 'button', text: 'Create my Boost account', onclick: () => {
      if (!name.value.trim()) { err.textContent = 'Add your name.'; name.focus(); return }
      const p = cleanPhone(phone.value)
      if (!p) { err.textContent = 'Enter a 10-digit Indian mobile number.'; phone.focus(); return }
      join(name.value, p); drawPanel(d); flash('Welcome, ' + S.name + '!')
    } }),
    el('p', { class: 'bx-mute', text: 'Demo: your name and number stay on this phone only. The live version verifies your number with a one-time code.' }))
}

/* ---------- staff desk (demo) ---------- */
function openStaff() {
  let d = $('bxStaff')
  if (!d) {
    d = el('dialog', { id: 'bxStaff', class: 'bx-dlg', 'aria-label': 'Staff desk' })
    d.addEventListener('click', e => { if (e.target === d) d.close() })
    document.body.append(d)
  }
  drawStaff(d)
  if (!d.open) d.showModal()
}
function drawStaff(d) {
  d.replaceChildren(closeBtn(d))
  const w = el('div', { class: 'bx-wrap' }); d.append(w)
  w.append(el('h3', { text: 'Staff desk' }), el('p', { class: 'bx-mute', text: 'Demo view. For each post, open it, check that it tags ' + CFG.handle + ' (or look in the cafe account\'s Tagged tab), then approve. The live version sits behind a staff login.' }))
  if (!S) { w.append(el('p', { text: 'No Boost account on this phone yet, so there is nothing to check.' })); return }
  const pend = S.posts.filter(p => p.st === 'pending')
  w.append(el('h4', { text: 'Posts to check (' + pend.length + ')' }))
  w.append(pend.length ? el('div', { class: 'bx-list' }, pend.map(p => {
    const t = TIERS[tierIdx(S.xp)], c = Math.round(POST_COINS[gameLevel(p.i)] * t.mult)
    return el('div', { class: 'bx-li col' },
      el('span', {}, el('b', { text: S.name + ' · ' + gameName(p.i) }), el('small', { text: LEVELS[gameLevel(p.i)] + ' game · ' + c + ' coins if approved' })),
      el('a', { class: 'bx-open', href: p.url, target: '_blank', rel: 'noopener noreferrer', text: 'Open post ↗' }),
      el('div', { class: 'bx-row' },
        el('button', { class: 'pill pick bx-sm', type: 'button', text: 'Approve', onclick: () => { decide(p.id, true); drawStaff(d) } }),
        el('button', { class: 'pill bx-sm', type: 'button', text: 'No tag found', onclick: () => { decide(p.id, false); drawStaff(d) } })))
  })) : el('p', { class: 'bx-mute', text: 'No posts waiting.' }))
  const rd = S.vouchers.filter(v => !v.used)
  w.append(el('h4', { text: 'Vouchers to hand over (' + rd.length + ')' }))
  w.append(rd.length ? el('div', { class: 'bx-list' }, rd.map(v =>
    el('div', { class: 'bx-li' }, el('span', {}, el('b', { text: v.n }), el('small', { text: v.code })),
      el('button', { class: 'pill bx-sm', type: 'button', text: 'Mark used', onclick: () => { v.used = true; save(); drawStaff(d); refresh() } }))))
    : el('p', { class: 'bx-mute', text: 'None waiting.' }))
}

/* ---------- toast + rank-up ---------- */
function flash(msg) {
  const t = el('div', { class: 'bx-toast', role: 'status', text: msg })
  document.body.append(t)
  setTimeout(() => t.remove(), 2800)
}
function rankUp(i) {
  document.querySelectorAll('.bx-rank').forEach(x => x.remove())
  const t = TIERS[i]
  const o = el('div', { class: 'bx-rank', role: 'alertdialog', 'aria-label': 'Rank up' },
    el('div', { class: 'bx-rankcard' }, die(i + 1, t.c, 'bx-huge'), el('small', { text: 'RANK UP' }), el('h3', { text: 'You are a ' + t.n }),
      el('p', { text: 'Every verified post now earns ' + mult(t.mult) + ' coins.' }),
      el('button', { class: 'pill pick', type: 'button', text: 'Nice!', onclick: () => o.remove() })))
  o.addEventListener('click', e => { if (e.target === o) o.remove() })
  document.body.append(o)
  o.querySelector('button').focus()
}

/* ---------- keep everything in sync ---------- */
function mark() {
  document.querySelectorAll('#grid .card').forEach(c => {
    const m = (c.querySelector('.open')?.getAttribute('onclick') || '').match(/show\((\d+)\)/)
    if (!m) return
    c.toggleAttribute('data-played', !!S && S.plays.some(p => p.i === +m[1]))
  })
}
function refresh() {
  strip(); mark()
  const p = $('bxPanel'); if (p && p.open) drawPanel(p)
  const s = $('bxStaff'); if (s && s.open) drawStaff(s)
}

/* ---------- hook into the page ---------- */
const baseShow = window.show
window.show = function (i, random) {
  baseShow(i, random)
  const p = document.querySelector('#detail .info > p')
  if (p) p.after(gameBox(i))
}
new MutationObserver(mark).observe($('grid'), { childList: true })
addEventListener('hashchange', () => { if (location.hash === '#staff') openStaff() })
strip(); mark()
if (location.hash === '#staff') openStaff()
})()

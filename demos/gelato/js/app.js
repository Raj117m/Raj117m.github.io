/* Gelato shop demo. Fake data only. Everything is stored in this browser under the prefix "gelato_demo_". */
(() => {
'use strict';
const SHOP = { ...SHOP_INFO, tel: '919800000000', handle: '@yourgelatoshop', tagline: 'You Know You Want One.', phrase: "Your diet called. We didn't pick up.",
  more: ["Sorry, I'm in a committed relationship with gelato.", 'Life happens. Gelato helps.', "Don't let calories come between you and your true love, gelato.", '😔 + 🍦 = 😄', 'Looking tasty ❌\nEating tasty ✅', 'Getting back to diet ❌\nGetting another gelato ✅'],
  live: 'https://raj117m.github.io/demos/gelato/' };
const USE_HOURS = 2;
const BOARD = { run: [['Riya', 1100], ['Kabir', 780], ['Sana', 520], ['Dev', 310], ['Isha', 140]], quiz: [['Sana', 38], ['Dev', 27], ['Riya', 19], ['Isha', 12], ['Kabir', 6]] };
/* config.js sets api for the real shop; without it the app is a self-contained demo */
const API = (window.GELATO_CONFIG || {}).api || '', DB = !!API, ROLE = window.GELATO_ROLE || 'customer';
const KEY = DB ? 'gelato_live_v1' : 'gelato_demo_v3', OWNER_KEY = DB ? 'gelato_live_owner' : 'gelato_demo_owner', PIN = '1234', PIN_LEN = DB ? 6 : 4;
const RIBBON = t => DB ? '' : `<div class="ribbon">${t}</div>`;
const DAY = 864e5, COUPON_DAYS = 3;
/* the client's offers: three of a picture wins that picture's offer */
const OFFERS = { choc: 'Free shot of hot chocolate', cup: 'Free scoop of any flavour', cone: 'Free waffle cone', berry: 'Buy 2 get 1 free' };

/* ---------- state ---------- */
const seed = () => {
  const t = Date.now();
  return {
    v: 3, me: null, users: {}, nextId: 5, nextInv: 3, nextCp: 2,
    menu: [{ id: 'm1', name: 'Brown Vanilla', price: 200 }, { id: 'm2', name: 'Dark Chocolate Sea Salt', price: 200 }, { id: 'm3', name: 'Mulberry', price: 220 }, { id: 'm4', name: 'Orange Sorbet', price: 200 }],
    customers: [{ name: 'Aarav Shah', phone: '9800000001' }, { name: 'Meera Iyer', phone: '9800000002' }, { name: 'Rohan Das', phone: '9800000003' }],
    coupons: [{ id: 'c1', code: 'GEL-MEERA', prize: 'Free sprinkle topping', holder: 'Meera Iyer', phone: '9800000002', created: t - DAY, exp: t + 2 * DAY, status: 'pending', reqAt: t - 3600e3 }],
    invoices: [{ id: 'INV-0002', cust: 'Rohan Das', phone: '9800000003', lines: [{ name: 'Mulberry', price: 220, qty: 2 }], total: 440, date: t - 2 * DAY, status: 'Sent', quote: quoteFor(2) }],
  };
};
let S;
const emptyState = () => ({ v: 3, me: null, token: null, users: {}, menu: [], customers: [], coupons: [], invoices: [], nextId: 1, nextInv: 1, nextCp: 1 });
const load = () => { try { S = JSON.parse(localStorage.getItem(KEY)); } catch { S = null; } if (!S || S.v !== 3) { S = DB ? emptyState() : seed(); save(); } };

/* ---------- database (only when DB) ---------- */
function apply(st) {
  S.menu = st.menu;
  S.invoices = st.invoices.map(i => ({ ...i, quote: quoteFor(+i.id.slice(4)) }));
  S.coupons = st.coupons;
  if (ROLE === 'owner') { S.customers = st.customers; S.nextInv = st.invoices.reduce((m, i) => Math.max(m, +i.id.slice(4)), 0) + 1; return; }
  const mine = S.users[st.me.phone] || {};
  S.me = st.me.phone; S.customers = [];
  S.users = { [S.me]: { ...st.me, best: Math.max(mine.best || 0, st.me.best), quizAt: Math.max(mine.quizAt || 0, st.me.quizAt), quiz: Math.max(mine.quiz || 0, st.me.quiz) } };
  BOARD.run = st.board.run; BOARD.quiz = st.board.quiz;
}
async function remote(a, data = {}) {
  const auth = ROLE === 'owner' ? { key: data.key || sessionStorage.getItem(OWNER_KEY) } : { token: S.token };
  let r;
  try { r = await (await fetch(API, { method: 'POST', body: JSON.stringify({ a, ...data, ...auth }) })).json(); }
  catch { toast('No connection. Please try again.'); return null; }
  if (!r.ok) {
    toast(r.error);
    if (r.code === 'signin') { S = emptyState(); save(); render(); }
    if (r.code === 'pin' && a !== 'owner') { sessionStorage.removeItem(OWNER_KEY); render(); }
    return null;
  }
  load(); if (r.token) S.token = r.token;
  apply(r.state); save();
  return r;
}
const sendScore = () => { if (DB && S.token) { const u = U(); remote('score', { best: Math.floor(u.best || 0), quizAt: u.quizAt || 0, quiz: u.quiz || 0 }); } };
/* fetch what changed on the other phone, and redraw only pages that hold nothing half-typed */
let syncing = false;
async function sync() {
  if (!DB || syncing || (ROLE === 'owner' ? !isOwner() : !S.token)) return;
  syncing = true;
  const snap = () => JSON.stringify([S.menu, S.coupons, S.invoices, S.users, S.customers]), before = snap();
  await remote(ROLE === 'owner' ? 'owner' : 'state');
  syncing = false;
  const r = route(), safe = ROLE === 'owner' ? (r === 'home' || r.startsWith('owner')) && !inv && !menuEdit && !menuSure && !$('#nName')?.value : ['home', 'coupons', 'board', 'wait', 'games'].includes(r);
  if (safe && before !== snap()) render();
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rs = n => '₹' + (Math.round(n * 100) / 100).toLocaleString('en-IN');
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtDate = t => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const digits = s => String(s || '').replace(/\D/g, '');
const waNumber = p => { const d = digits(p); return d.length === 10 ? '91' + d : d; };
const fmtPhone = p => { const d = digits(p).slice(-10); return d.length === 10 ? d.slice(0, 5) + ' ' + d.slice(5) : p; };
let cleanup = () => {};
let toastT;
const toast = msg => { $('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast'; e.textContent = msg; document.body.appendChild(e); clearTimeout(toastT); toastT = setTimeout(() => e.remove(), 1800); };
const confetti = () => { for (let i = 0; i < 26; i++) { const e = document.createElement('span'); e.className = 'confetti'; e.textContent = ['🍦', '💖', '✨', '🍓', '🍫'][i % 5]; e.style.left = Math.random() * 100 + 'vw'; e.style.animationDelay = Math.random() * .5 + 's'; document.body.appendChild(e); setTimeout(() => e.remove(), 3200); } };
const burst = at => { const r = at.getBoundingClientRect(); for (let i = 0; i < 10; i++) { const e = document.createElement('span'); e.className = 'spark'; e.textContent = ['✨', '💖', '⭐'][i % 3]; e.style.left = r.left + r.width / 2 + 'px'; e.style.top = r.top + r.height / 2 + 'px'; e.style.setProperty('--x', Math.cos(i * .63) * 90 + 'px'); e.style.setProperty('--y', Math.sin(i * .63) * 60 + 'px'); document.body.appendChild(e); setTimeout(() => e.remove(), 800); } };
const U = () => S.users[S.me];
const today = () => new Date().toLocaleDateString('en-CA');
const addCoins = (n, why) => { U().coins += n; save(); const c = $('#coinN'); if (c) c.textContent = U().coins; toast(`+${n} 🪙 ${why || ''}`.trim()); };

/* coupons */
const newCoupon = prize => {
  const t = Date.now(), code = 'GEL-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  const c = { id: 'c' + (S.nextCp++), code, prize, holder: U().name, phone: S.me, created: t, exp: t + COUPON_DAYS * DAY, status: 'active' };
  S.coupons.unshift(c); save(); return c;
};
const redeem = id => { const c = S.coupons.find(x => x.id === id); if (!c || c.status !== 'active' || c.exp <= Date.now()) return false; c.status = 'pending'; c.reqAt = Date.now(); save(); return true; };
const myCoupons = () => S.coupons.filter(c => c.phone === S.me);
const pendingCount = () => S.coupons.filter(c => c.status === 'pending').length;
const sweepExpired = () => { let ch = false; for (const c of S.coupons) if ((c.status === 'active' && c.exp <= Date.now()) || (c.status === 'approved' && c.useBy <= Date.now())) { c.late = c.status === 'approved'; c.status = 'expired'; ch = true; } if (ch) save(); return ch; };
const clockParts = ms => { const s = Math.max(0, Math.floor(ms / 1000)), two = v => String(v).padStart(2, '0'); return { d: two(Math.floor(s / 86400)), h: two(Math.floor(s % 86400 / 3600)), m: two(Math.floor(s % 3600 / 60)), s: two(s % 60) }; };
const clockHtml = (end, total) => {
  const ms = end - Date.now(), p = clockParts(ms), sec = Math.max(0, Math.floor(ms / 1000)), base = Math.floor(sec / 60) * 60;
  return `<div class="clock ${ms < total / 8 ? 'low' : ''}" data-exp="${end}" data-total="${total}" data-base="${base}">
    <svg class="dial" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#FFFCF1" stroke="#4A2412" stroke-width="4"/><path d="M24 24V13" stroke="#4A2412" stroke-width="3" stroke-linecap="round"/><path class="hand" style="transform:rotate(${(sec - base) * 6}deg)" d="M24 24V8" stroke="#E8688A" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="24" r="3" fill="#4A2412"/></svg>
    <div class="digits">${[['d', 'days'], ['h', 'hrs'], ['m', 'min'], ['s', 'sec']].map(([u, l]) => `<div><b data-u="${u}">${p[u]}</b><span>${l}</span></div>`).join('')}</div>
    <div class="drain"><i style="width:${Math.max(0, Math.min(100, ms / total * 100))}%"></i></div></div>`;
};
const couponHtml = c => {
  const tag = { active: '', pending: `<div class="waiting"><span class="hour">⏳</span><div><b>Waiting for the owner to approve</b>${DB ? '' : '<br><a href="#owner">Demo: open the owner side →</a>'}</div></div>`, approved: c.status === 'approved' ? `<div class="okbox"><span class="tag approved">✅ Approved!</span><p><b>Reach the shop and show this within ${USE_HOURS} hours.</b></p>${clockHtml(c.useBy, USE_HOURS * 3600e3)}</div>` : '', rejected: '<span class="tag rejected">Not approved: ask at the counter</span>', expired: `<span class="tag expired">${c.late ? 'Time ran out: ' + USE_HOURS + ' hours passed' : 'Expired'}</span>` }[c.status];
  return `<div class="coupon ${c.status === 'pending' ? 'pending' : ''} ${['expired', 'rejected'].includes(c.status) ? 'dead' : ''}" data-cp="${c.id}">
    <div class="row sp"><h3>🎟 ${esc(c.prize)}</h3><span class="code">${esc(c.code)}</span></div>
    ${c.status === 'active' ? `<p class="muted" style="margin:8px 0 6px">Time left to use it:</p>${clockHtml(c.exp, COUPON_DAYS * DAY)}
      <button class="btn big yellow" data-redeem="${c.id}" style="margin-top:12px">Redeem at the counter</button>` : `<div style="margin-top:10px">${tag}</div>`}
  </div>`;
};

/* ---------- routing ---------- */
const route = () => (location.hash || '#home').slice(1);
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };
window.addEventListener('hashchange', () => render());
window.addEventListener('storage', e => { if (e.key === KEY) { load(); if (/^(coupons|owner)/.test(route())) render(); } });

let shown = null;
function render() {
  const changed = shown !== route(); shown = route();
  cleanup(); cleanup = () => {};
  $('.modal')?.remove();
  load(); sweepExpired();
  const r = route(), app = $('#app');
  window.scrollTo(0, 0);
  if (ROLE === 'owner' || (!DB && r.startsWith('owner'))) { renderOwner(app, r); if (changed) $('main', app)?.classList.add('enter'); return; }
  if (!U()) return vJoin(app);
  const views = { home: vHome, wait: vWait, games: vGames, quiz: vQuiz, slot: vSlot, run: vRun, coupons: vCoupons, board: vBoard };
  const v = views[r] || vHome;
  const tab = ['home', 'wait', 'coupons'].includes(r) ? r : (r === 'games' || views[r]) ? 'wait' : 'home';
  const pend = myCoupons().filter(c => c.status === 'active').length;
  app.innerHTML = `${RIBBON('DRAFT DEMO · sample menu, prices and people')}
    <header class="top"><a class="brand" href="#home"><img src="img/mascot-walk.png" alt="">${esc(SHOP.name)}</a><a class="chip" href="#coupons" id="coinChip" aria-label="Your coins">${ICON.coin}<span id="coinN">${U().coins}</span> coins</a></header>
    <main id="view"></main>
    <nav class="tabs" aria-label="Pages"><a href="#home" class="${tab === 'home' ? 'on' : ''}">${ICON.home}Home</a><a href="#wait" class="${tab === 'wait' ? 'on' : ''}">${ICON.play}Play</a><a href="#coupons" class="${tab === 'coupons' ? 'on' : ''}">${ICON.ticket}My coupons${pend ? `<span class="badge">${pend}</span>` : ''}</a></nav>`;
  if (changed) $('#view').classList.add('enter');
  v($('#view'));
}

/* ---------- drawings (same chocolate outline as the mascot) ---------- */
const O = 'stroke="#4A2412" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"';
const svg = body => `<svg viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
const scoopArt = fill => svg(`<path d="M17 34h30L33 60q-1 2-2 0Z" fill="#F2B866" ${O}/><path d="M14 34c-4-8 2-14 8-13-1-9 5-15 11-15s12 6 10 15c7-1 11 6 7 13-6 5-30 5-36 0Z" fill="${fill}" ${O}/><path d="M24 17q2-5 7-6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
const ART = {
  cone: scoopArt('#F6A9BC'),
  cup: '<img src="img/mascot-walk.png" alt="" draggable="false">',
  berry: svg(`<path d="M32 58C18 50 9 38 11 27c2-9 13-10 21-4 8-6 19-5 21 4 2 11-7 23-21 31Z" fill="#E8486F" ${O}/><path d="M20 20q12 8 24 0-6-3-9-2 1-7-3-11-4 4-3 11-4-1-9 2Z" fill="#6BAF5A" ${O}/><g fill="#FFEFA8"><circle cx="22" cy="34" r="2"/><circle cx="33" cy="39" r="2"/><circle cx="43" cy="32" r="2"/><circle cx="28" cy="48" r="2"/></g>`),
  choc: svg(`<rect x="15" y="7" width="34" height="50" rx="6" fill="#7B4528" ${O}/><path d="M32 9v30M17 22h30" fill="none" stroke="#4A2412" stroke-width="2.5"/><path d="M13 40h38v17q0 2-3 2H16q-3 0-3-2Z" fill="#FFD96B" ${O}/>`),
  lemon: svg(`<circle cx="32" cy="32" r="25" fill="#FFD96B" ${O}/><circle cx="32" cy="32" r="18" fill="#FFF6DD"/><g fill="#FFC93C" stroke="#4A2412" stroke-width="1.5">${[0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a} 32 32)" d="M32 29L26 17q6-3 12 0Z"/>`).join('')}</g>`),
  cherry: svg(`<path d="M22 40Q26 18 45 8M43 40Q40 22 45 8" fill="none" ${O}/><path d="M45 8q10-2 13 6-9 4-13-6Z" fill="#6BAF5A" ${O}/><circle cx="21" cy="47" r="12" fill="#D6345A" ${O}/><circle cx="44" cy="47" r="12" fill="#D6345A" ${O}/><path d="M16 43q2-4 6-4M39 43q2-4 6-4" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`),
};
const SYM = ['cone', 'cup', 'berry', 'choc']; /* the four pictures on the reels */
const ico = body => `<svg class="ico" viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;
const ICON = {
  home: ico(`<path d="M8 30L32 9l24 21" fill="none" ${O} stroke-width="6"/><path d="M14 29v25h36V29L32 14Z" fill="#F6A9BC" ${O}/><path d="M26 54V40q6-7 12 0v14Z" fill="#FFD96B" ${O}/>`),
  play: ico(`<path d="M18 18h28q13 0 14 20 1 14-8 13-6-1-10-9H22q-4 8-10 9-9 1-8-13 1-20 14-20Z" fill="#FFD96B" ${O}/><path d="M17 31h12M23 25v12" fill="none" ${O} stroke-width="4"/><circle cx="43" cy="27" r="3.5" fill="#E8486F"/><circle cx="49" cy="34" r="3.5" fill="#E8486F"/>`),
  ticket: ico(`<path d="M5 17h54v10a6 6 0 0 0 0 11v10H5V38a6 6 0 0 0 0-11Z" fill="#F6A9BC" ${O}/><path d="M32 23l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#FFD96B" stroke="#4A2412" stroke-width="2.5" stroke-linejoin="round"/>`),
  coin: ico(`<circle cx="32" cy="32" r="27" fill="#FFC93C" ${O}/><circle cx="32" cy="32" r="18" fill="none" stroke="#4A2412" stroke-width="3"/><path d="M32 21l3 8h8l-6 5 2 9-7-5-7 5 2-9-6-5h8Z" fill="#FFF6DD"/>`),
  check: ico(`<circle cx="32" cy="32" r="27" fill="#A9E4BC" ${O}/><path d="M18 33l10 10 18-20" fill="none" ${O} stroke-width="7"/>`),
  bill: ico(`<path d="M14 6h36v52l-6-4-6 4-6-4-6 4-6-4-6 4Z" fill="#FFFCF1" ${O}/><path d="M22 20h20M22 30h20M22 40h12" fill="none" ${O}/>`),
  cup: ico(`<path d="M14 32h36l-5 26H19Z" fill="#FFD96B" ${O}/><path d="M14 32c-4-8 2-14 8-13-1-9 5-15 11-15s12 6 10 15c7-1 11 5 7 13Z" fill="#F6A9BC" ${O}/>`),
  trophy: ico(`<path d="M18 8h28v18q0 14-14 16-14-2-14-16Z" fill="#FFC93C" ${O}/><path d="M18 14H7q0 16 14 17M46 14h11q0 16-14 17M32 42v8" fill="none" ${O}/><path d="M20 50h24v9H20Z" fill="#7B4528" ${O}/>`),
};
function vJoin(app) {
  app.innerHTML = `${RIBBON('DRAFT DEMO · sample menu, prices and people')}
    <main id="view" class="enter"><img class="banner" src="img/banner.jpg" alt="${esc(SHOP.tagline)}" width="1200" height="400">
    <img class="mascot-big" style="width:42%" src="img/mascot-walk.png" alt="Our ice-cream mascot waving">
    <form class="card" id="join" novalidate><h2 style="margin-top:0">Hi there! Who's scooping today?</h2>
      <label class="f" for="jName">Your name</label><input id="jName" autocomplete="name" placeholder="Name" maxlength="30">
      <label class="f" for="jPhone">Mobile number</label><input id="jPhone" inputmode="numeric" autocomplete="tel" placeholder="10-digit number" maxlength="14">
      <div class="back-hi" id="jBack"></div><div class="err" id="jErr"></div><button class="btn big pink pulse" type="submit">Let's go! →</button>
      <p class="note">${DB ? 'The shop saves your name and number for your coupons and bills.' : 'For your coupons and bill. In this demo it stays on this phone.'}</p></form>
    ${DB ? '' : `<p class="center"><a class="btn sm yellow" href="#owner">I'm the owner</a></p>`}</main>`;
  $('#jPhone').oninput = e => { const c = S.customers.find(x => x.phone === digits(e.target.value).slice(-10)); $('#jErr').textContent = ''; $('#jBack').textContent = c ? `Welcome back, ${c.name}! 👋` : ''; if (c && !$('#jName').value.trim()) $('#jName').value = c.name; };
  $('#join').onsubmit = async e => {
    e.preventDefault();
    const name = $('#jName').value.trim(), phone = digits($('#jPhone').value).slice(-10);
    if (!name) return $('#jErr').textContent = 'Please type your name.';
    if (phone.length !== 10) return $('#jErr').textContent = 'Please type a 10-digit mobile number.';
    if (DB) { if (await remote('join', { name, phone })) { shown = null; go('home'); } return; }
    S.me = phone; S.users[phone] = S.users[phone] || { coins: 0, lastSpin: null, best: 0, quiz: 0 }; S.users[phone].name = name;
    if (!S.customers.some(c => c.phone === phone)) S.customers.push({ name, phone });
    save(); shown = null; go('home');
  };
}

/* --- leaderboard --- */
let boardTab = 'run';
function vBoard(el) {
  const mine = boardTab === 'run' ? Math.floor(U().best) : U().quiz, unit = boardTab === 'run' ? ' m' : ' right';
  const rows = BOARD[boardTab].map(([n, v]) => ({ n, v })).concat({ n: U().name, v: mine, me: true }).sort((a, b) => b.v - a.v);
  el.innerHTML = `<a class="back" href="#games">← Games</a><div class="center">${ICON.trophy.replace('class="ico"', 'class="trophy"')}<h1>Leaderboard</h1></div>
    <div class="seg"><button data-tab="run" class="${boardTab === 'run' ? 'on' : ''}">Scoop Run</button><button data-tab="quiz" class="${boardTab === 'quiz' ? 'on' : ''}">Quiz</button></div>
    <ol class="board">${rows.map((r, k) => `<li class="${r.me ? 'me' : ''}" style="--d:${k * 60}ms"><i class="r${k}">${k + 1}</i><span>${esc(r.n)}${r.me ? ' (you)' : ''}</span><b>${r.v}${unit}</b></li>`).join('')}</ol>
    ${DB ? '' : '<p class="note">The other players are samples for this demo.</p>'}`;
  $$('[data-tab]', el).forEach(b => b.onclick = () => { boardTab = b.dataset.tab; render(); });
}
const flavourColor = n => /mulberry|berry|grape/i.test(n) ? '#9B5C9E' : /orange|mango|peach/i.test(n) ? '#FF9F43' : /choc|coffee|cocoa/i.test(n) ? '#7B4528' : /pista|mint|matcha/i.test(n) ? '#A8D08D' : /vanilla|coconut/i.test(n) ? '#F3D9A4' : /straw|rose|pink/i.test(n) ? '#F6A9BC' : '#FFD96B';
const squares = () => '<i></i>'.repeat(10);

/* ---------- customer pages ---------- */
function vHome(el) {
  el.innerHTML = `<img class="banner" src="img/banner.jpg" alt="${esc(SHOP.tagline)}" width="1200" height="400">
    <h1 class="shop" id="shopName">${esc(SHOP.name)}</h1>
    <div class="catch"><span id="catch">${esc(SHOP.phrase).replace('. ', '.<br>')}</span></div>
    <ol class="steps" aria-label="How it works">
      <li>${scoopArt('#FFD96B')}<b>1. Order</b><span>Pick a flavour</span></li>
      <li>${ART.cherry}<b>2. Play</b><span>While we scoop</span></li>
      <li>${ART.cup}<b>3. Win</b><span>Show your coupon</span></li></ol>
    <a class="btn big pink pulse" href="#wait" id="toWait">Tired of waiting? Play →</a>
    <h2>Today's flavours</h2>
    <div class="card"><ul class="menu" id="menuList">${S.menu.length ? S.menu.map(m => `<li><span class="fl">${scoopArt(flavourColor(m.name))}${esc(m.name)}</span><span class="price">${rs(m.price)}</span></li>`).join('') : '<li>Menu coming soon</li>'}</ul></div>
    ${DB ? '' : '<p class="note">Sample menu and prices for this demo.</p>'}
    ${DB ? '' : `<p class="center"><a class="btn sm yellow" href="#owner" id="ownerBtn">I'm the owner</a></p>`}
    <p class="note">Hi ${esc(U().name)}! ${billsOf(S.me).length ? `<a href="#coupons" id="myBills">See your bills (${billsOf(S.me).length})</a> · ` : ''}<a href="#" id="switch">Not you?</a></p>`;
  const lines = [SHOP.phrase, ...SHOP.more], nice = t => esc(t).replace(/\n/g, '<br>').replace('. ', '.<br>').replace(/\p{Extended_Pictographic}/gu, '<i class="emo">$&</i>'); let k = 0;
  const t = setInterval(() => { k = (k + 1) % lines.length; const c = $('#catch'); c.innerHTML = nice(lines[k]); c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); }, 3200);
  cleanup = () => clearInterval(t);
  $('#switch').onclick = e => { e.preventDefault(); if (DB) S = emptyState(); S.me = null; save(); render(); };
}

function vWait(el) {
  el.innerHTML = `<div class="center"><img class="mascot-big" src="img/mascot-sit.png" alt="Mascot sitting happily with hearts and sparkles">
    <h1>Your gelato is on its way</h1><p class="muted">Good things take a moment. Make it fun.</p></div>
    <a class="btn big pink pulse" href="#games" id="tired" style="margin-top:14px;font-size:22px"><img class="btnart" src="img/mascot-walk.png" alt="">Tired of waiting?</a>
    <p class="note">Tap the pink button to play.</p>`;
}

function vGames(el) {
  const card = (g, art, name, sub, col) => `<a class="game" style="--c:${col}" href="#${g}" data-game="${g}"><div class="ic">${art}</div><b>${name}</b><span>${sub}</span><em class="playbtn">PLAY ▶</em></a>`;
  el.innerHTML = `<a class="back" href="#wait">← Back</a><h1>Pick a game</h1><p class="muted">Lucky Scoops is the one that wins coupons 🎟</p>
    <div class="hub">
      ${card('slot', ART.cherry, 'Lucky Scoops', 'Win a coupon: 1 in 10', '#F6A9BC')}
      ${card('run', ART.cup, 'Scoop Run', 'Jump, jump, jump!', '#FFD96B')}
      ${card('quiz', ART.berry, 'Gelato Quiz', 'How sweet is your brain?', '#FFEFA8')}
    </div>
    <a class="boardbtn" href="#board" data-game="board">${ICON.trophy}<b>Leaderboard</b><em class="playbtn">SEE ▶</em></a>`;
}

/* --- quiz --- */
function roundOfFive() {
  const at = U().quizAt || 0;
  const ids = Array.from({ length: Math.max(0, Math.min(5, QUIZ.length - at)) }, (_, k) => at + k);
  for (const k of shuffle([...QUIZ.keys()])) if (ids.length < 5 && !ids.includes(k)) ids.push(k); /* all seen: random */
  return ids;
}
function vQuiz(el) {
  const ids = roundOfFive(), qs = ids.map(k => QUIZ[k]); let i = 0, right = 0; const marks = [];
  const dots = () => `<div class="dots">${qs.map((_, k) => `<i class="${marks[k] === true ? 'ok' : marks[k] === false ? 'no' : k === i ? 'now' : ''}">${marks[k] === true ? '✓' : marks[k] === false ? '✕' : k + 1}</i>`).join('')}</div>`;
  const show = () => {
    const q = qs[i];
    U().quizAt = Math.max(U().quizAt || 0, ids[i] + 1); save(); /* shown once = not asked again */
    const opts = shuffle(q.a.map((t, k) => ({ t, ok: k === q.c })));
    el.innerHTML = `<a class="back" href="#games">← Games</a><div class="level" id="level">${esc(q.level)}</div><div id="dots">${dots()}</div>
      <div class="qcard pop-in"><img src="img/mascot-walk.png" alt=""><h2 class="bigq" id="q">${esc(q.q)}</h2></div>
      <div class="opts">${opts.map((o, k) => `<button class="opt o${k}" data-ok="${o.ok ? 1 : 0}" style="--d:${k * 70}ms"><i>${'ABCD'[k]}</i><span>${esc(o.t)}</span></button>`).join('')}</div><div id="after"></div>`;
    $$('.opt', el).forEach(b => b.onclick = () => {
      const ok = b.dataset.ok === '1'; marks[i] = ok; if (ok) right++;
      $$('.opt', el).forEach(x => { x.disabled = true; x.classList.add(x.dataset.ok === '1' ? 'right' : 'dim'); });
      if (!ok) b.classList.add('wrong'); else burst(b);
      $('#dots').innerHTML = dots();
      $('#after').innerHTML = `<div class="fact pop-in"><b>${ok ? '🎉 Yes!' : '🙈 Not quite.'}</b> ${ok ? 'Sweet brain!' : 'Answer: ' + esc(q.a[q.c])}</div><button class="btn big" id="next">${i + 1 < qs.length ? 'Next question →' : 'See my score'}</button>`;
      $('#next').onclick = () => { i++; i < qs.length ? show() : done(); };
      $('#next').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  };
  const done = () => {
    const stars = right === 5 ? 3 : right >= 3 ? 2 : right >= 1 ? 1 : 0;
    el.innerHTML = `<div class="center card y pop-in"><img class="mascot-big" style="width:48%" src="img/mascot-sit.png" alt="">
      <div class="stars">${[0, 1, 2].map(k => `<i class="${k < stars ? 'on' : ''}" style="--d:${k * 180}ms">★</i>`).join('')}</div>
      <h1 id="quizScore">${right} / ${qs.length} right</h1><p>${['Brain freeze! Try again.', 'A tiny scoop of genius.', 'Sweet! You know your gelato.', 'Gelato professor! 🎓'][stars]}</p>
      <button class="btn big" id="again">Play again</button><a class="btn big yellow" href="#board" style="margin-top:12px">Leaderboard</a><a class="btn big ghost" href="#games">Other games</a></div>`;
    if (stars === 3) confetti();
    U().quiz += right; save(); sendScore();
    $('#again').onclick = () => vQuiz(el);
  };
  show();
  cleanup = sendScore; /* questions already seen are remembered even if they leave early */
}

/* --- slot machine: 1 in 10 spins wins --- */
const WIN_ODDS = 0.1;
function slotRoll(rand = Math.random) {
  const pick = () => SYM[Math.floor(rand() * SYM.length)];
  if (rand() < WIN_ODDS) { const s = pick(); return { win: true, reels: [s, s, s] }; }
  let r; do { r = [pick(), pick(), pick()]; } while (r[0] === r[1] && r[1] === r[2]);
  return { win: false, reels: r };
}
function vSlot(el) {
  let busy = false, tm;
  const used = () => U().lastSpin === today();
  const usedText = () => { const n = new Date(); n.setHours(24, 0, 0, 0); const m = Math.ceil((n - Date.now()) / 60000); return `Today's spin is used. Come back tomorrow (${Math.floor(m / 60)}h ${m % 60}m).`; };
  const cell = s => `<div class="sym" data-s="${s}">${ART[s]}</div>`;
  el.innerHTML = `<a class="back" href="#games">← Games</a>
    <div class="slot" id="cab"><div class="lights">${squares()}</div><div class="sign">LUCKY SCOOPS</div>
    <div class="machine"><div class="reels" id="reels">${['cone', 'cup', 'berry'].map(s => `<div class="reel"><div class="strip">${cell(s)}</div></div>`).join('')}</div>
    <div class="arm" id="arm" role="button" tabindex="0" aria-label="Pull the lever"><div class="stick" id="stk"></div><div class="ball" id="ball"></div><div class="base"></div><span>PULL</span></div></div>
    <div class="lights">${squares()}</div></div>
    <p class="result" id="slotMsg">${used() ? usedText() : 'Pull the lever all the way down.'}</p><p class="note">One spin a day. Match 3 to win (about 1 in 10).</p><div id="winBox"></div>
    <h2>Match 3 and get</h2><ul class="offers" id="offers">${SYM.map(k => `<li><i>${ART[k]}</i><span>${esc(OFFERS[k])}</span></li>`).join('')}</ul>`;
  const strips = $$('.strip', el), arm = $('#arm');
  arm.classList.toggle('off', used());
  let y0 = null, p = 0;
  const draw = v => { p = v; $('#ball').style.transform = `translateY(${v * 92}px) scale(${1 + v * .18})`; $('#stk').style.transform = `scaleY(${1 - v * .9})`; };
  const buzz = ms => { if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(ms); };
  const spin = async () => {
    if (busy) return;
    if (used()) { $('#slotMsg').textContent = usedText(); return; }
    busy = true; arm.classList.add('off'); if (!DB) { U().lastSpin = today(); save(); }
    $('#winBox').innerHTML = ''; $('#cab').classList.add('spinning'); $('#slotMsg').textContent = 'Spinning…';
    let out, coupon = null; /* saved now, so leaving the page cannot lose a win */
    if (DB) { /* the shop's computer decides, so nobody can make up a win */
      const r = await remote('spin');
      if (!r) { busy = false; $('#cab')?.classList.remove('spinning'); return; }
      out = r.out; coupon = S.coupons.find(c => c.id === r.couponId) || null;
      if (!strips[0].isConnected) return;
    } else { out = slotRoll(); coupon = out.win ? newCoupon(OFFERS[out.reels[0]]) : null; }
    strips.forEach((st, k) => {
      const now = st.lastElementChild.dataset.s;
      const list = [now, ...Array.from({ length: 14 + k * 6 }, (_, n) => SYM[(n * 5 + k) % SYM.length]), out.reels[k]];
      st.style.transition = 'none'; st.style.transform = 'translateY(0)'; st.innerHTML = list.map(cell).join('');
      const h = st.firstElementChild.offsetHeight; st.getBoundingClientRect();
      st.style.transition = `transform ${1.1 + k * 0.45}s cubic-bezier(.2,.7,.25,1.06)`; st.style.transform = `translateY(-${(list.length - 1) * h}px)`;
    });
    tm = setTimeout(() => { busy = false; $('#cab').classList.remove('spinning'); finish(out, coupon); }, 2150);
  };
  const release = () => { if (y0 === null) return; y0 = null; arm.classList.remove('drag'); const full = p >= .8; draw(0); if (full) spin(); else if (!used()) $('#slotMsg').textContent = 'Pull it all the way down!'; };
  arm.onpointerdown = e => { if (busy) return; if (used()) { $('#slotMsg').textContent = usedText(); return; } y0 = e.clientY; arm.classList.add('drag'); try { arm.setPointerCapture(e.pointerId); } catch {} };
  arm.onpointermove = e => { if (y0 === null) return; const v = Math.max(0, Math.min(1, (e.clientY - y0) / 92)); if (v >= .8 && p < .8) buzz(20); draw(v); };
  arm.onpointerup = release; arm.onpointercancel = () => { y0 = null; arm.classList.remove('drag'); draw(0); };
  arm.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); spin(); } };
  const finish = (out, c) => {
    if (!out.win) { $('#slotMsg').textContent = (out.reels[0] === out.reels[1] || out.reels[1] === out.reels[2] ? 'Ooh, so close!' : 'Not today.') + ' Come back tomorrow for another spin.'; return; }
    buzz([30, 40, 60]); $('#cab').classList.add('win'); confetti();
    $('#slotMsg').textContent = '🎉 JACKPOT! You won a coupon!';
    $('#winBox').innerHTML = `<div id="winCoupon" class="pop-in">${couponHtml(c)}</div>${instaHtml(c)}`;
    wireCoupons($('#winBox'));
    $('#winBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  cleanup = () => clearTimeout(tm);
}

/* --- winner: photo + tag on Instagram = coins (the only way to get coins) --- */
const TAG_COINS = 50;
const instaHtml = c => c.tagged ? `<div class="insta">✅ Thanks for tagging us! +${TAG_COINS} coins added.</div>` : `<div class="insta" data-insta="${c.id}"><h3>📸 Winner! Tag us, get ${TAG_COINS} coins</h3>
  <p class="small" style="margin:6px 0 10px">Take a photo of your gelato, post it on Instagram and tag <b>${esc(SHOP.handle)}</b>.</p>
  <label class="btn pink sm" style="cursor:pointer">1. Take a photo<input type="file" accept="image/*" capture="environment" class="photo" hidden></label>
  <a class="btn sm yellow" href="https://www.instagram.com/" target="_blank" rel="noopener">2. Open Instagram</a>
  <button class="btn sm ok tagdone" disabled>3. I tagged you</button><div class="prev-box"></div>
  <p class="note" style="margin-bottom:0">The photo stays on your phone. Nothing is posted for you.</p></div>`;
function wireInsta(root) {
  $$('[data-insta]', root).forEach(box => {
    $('.photo', box).onchange = e => { const f = e.target.files[0]; if (!f) return; $('.prev-box', box).innerHTML = `<img class="prev" alt="Your photo" src="${URL.createObjectURL(f)}">`; $('.tagdone', box).disabled = false; };
    $('.tagdone', box).onclick = async () => { let c = S.coupons.find(x => x.id === box.dataset.insta); if (!c || c.tagged) return;
      if (DB) { $('.tagdone', box).disabled = true; if (!await remote('tagged', { id: c.id })) return; c = S.coupons.find(x => x.id === box.dataset.insta); const n = $('#coinN'); if (n) n.textContent = U().coins; toast(`+${TAG_COINS} coins. Thanks!`); }
      else { c.tagged = true; addCoins(TAG_COINS, 'Thanks!'); }
      confetti(); box.outerHTML = instaHtml(c); };
  });
}

/* --- Scoop Run: gets faster, brings new things, and turns into night --- */
const LEVELS = [
  { at: 0, say: 'Go!' }, { at: 80, say: 'Double trouble!' }, { at: 180, say: 'Flyers! Low: jump. High: stay down.' },
  { at: 300, say: 'Tall ones!' }, { at: 450, say: 'Rolling things!' }, { at: 650, say: 'Triples!' }, { at: 900, say: 'Sugar storm!' },
];
const NIGHT_EVERY = 250; /* metres of day, then the same of night */
const levelFor = score => LEVELS.filter(l => score >= l.at).length;
const isNight = score => Math.floor(score / NIGHT_EVERY) % 2 === 1;

const INK = '#4A2412';
const paint = (c, fill, path) => { c.fillStyle = fill; c.beginPath(); path(); c.fill(); c.stroke(); };
const rect = (c, x, y, w, h, fill) => paint(c, fill, () => c.rect(x, y, w, h));
const dot = (c, x, y, r, fill) => paint(c, fill, () => c.arc(x, y, r, 0, 7));
const poly = (c, fill, ...pts) => paint(c, fill, () => { pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); });
const eyes = (c, x, y, gap, col = INK) => { c.fillStyle = col; [0, gap].forEach(d => { c.beginPath(); c.arc(x + d, y, 1.6, 0, 7); c.fill(); }); };
const spinning = (c, x, y, t, draw) => { c.save(); c.translate(x, y); c.rotate(-t * 9); draw(); c.restore(); };
const wings = (c, x, y, t, fill, span) => [-1, 1].forEach(d => { const flap = Math.sin(t * 18) * 7; paint(c, fill, () => { c.moveTo(x, y - 2); c.quadraticCurveTo(x + d * span, y - 13 - flap, x + d * (span - 2), y + 2); c.closePath(); }); });
const bee = (c, x, b, t) => { wings(c, x + 15, b - 14, t, '#fff', 19); paint(c, '#FFD96B', () => c.ellipse(x + 15, b - 8, 12, 8, 0, 0, 7)); c.fillStyle = INK; c.fillRect(x + 13, b - 16, 4, 15); c.fillRect(x + 21, b - 14, 3, 12); eyes(c, x + 7, b - 10, 4); };
const bat = (c, x, b, t) => { wings(c, x + 15, b - 9, t, '#8E6BC4', 18); dot(c, x + 15, b - 8, 7, '#6B4A9E'); poly(c, '#6B4A9E', [x + 10, b - 13], [x + 11, b - 20], [x + 15, b - 15]); poly(c, '#6B4A9E', [x + 20, b - 13], [x + 19, b - 20], [x + 15, b - 15]); eyes(c, x + 12, b - 9, 6, '#FFEFA8'); };

/* kind: width, height, height above ground, own speed, first level, night or day, can it come in rows, drawing (x = left, b = bottom) */
const thing = (w, h, from, draw, more = {}) => ({ w, h, y: 0, v: 0, from, night: false, row: false, draw, ...more });
const dark = { night: true };
const KINDS = {
  /* day: sweets and fruit */
  cone: thing(22, 30, 1, (c, x, b) => { poly(c, '#F2B866', [x + 2, b - 18], [x + 20, b - 18], [x + 11, b]); dot(c, x + 11, b - 22, 9, '#F6A9BC'); }, { row: true }),
  cube: thing(22, 25, 1, (c, x, b) => { rect(c, x + 1, b - 25, 20, 25, '#BFE3F2'); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x + 5, b - 21, 4, 9); }, { row: true }),
  choc: thing(22, 27, 1, (c, x, b) => { rect(c, x + 2, b - 27, 18, 27, '#7B4528'); rect(c, x + 2, b - 11, 18, 11, '#FFD96B'); }, { row: true }),
  strawberry: thing(22, 26, 1, (c, x, b) => { paint(c, '#E8486F', () => { c.moveTo(x + 11, b); c.bezierCurveTo(x - 4, b - 10, x, b - 26, x + 11, b - 21); c.bezierCurveTo(x + 22, b - 26, x + 26, b - 10, x + 11, b); }); poly(c, '#6BAF5A', [x + 4, b - 22], [x + 11, b - 27], [x + 18, b - 22], [x + 11, b - 18]); eyes(c, x + 8, b - 11, 6, '#FFEFA8'); }, { row: true }),
  apple: thing(22, 25, 1, (c, x, b) => { dot(c, x + 11, b - 11, 10.5, '#D9463E'); c.beginPath(); c.moveTo(x + 11, b - 20); c.lineTo(x + 13, b - 27); c.stroke(); paint(c, '#6BAF5A', () => c.ellipse(x + 17, b - 24, 5, 3, -0.5, 0, 7)); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x + 5, b - 15, 3, 6); }, { row: true }),
  banana: thing(32, 20, 2, (c, x, b) => { paint(c, '#FFD93B', () => { c.moveTo(x + 2, b - 20); c.quadraticCurveTo(x + 8, b + 4, x + 31, b - 7); c.quadraticCurveTo(x + 14, b - 7, x + 9, b - 20); c.closePath(); }); c.fillStyle = INK; c.fillRect(x + 1, b - 22, 8, 4); }),
  watermelon: thing(34, 22, 2, (c, x, b) => { paint(c, '#4E9F54', () => { c.arc(x + 17, b - 17, 17, 0, Math.PI); c.closePath(); }); paint(c, '#F0536B', () => { c.arc(x + 17, b - 17, 12.5, 0, Math.PI); c.closePath(); }); eyes(c, x + 12, b - 12, 10); }),
  cherries: thing(26, 30, 2, (c, x, b) => { c.beginPath(); c.moveTo(x + 7, b - 14); c.quadraticCurveTo(x + 9, b - 28, x + 18, b - 30); c.moveTo(x + 19, b - 14); c.lineTo(x + 18, b - 30); c.stroke(); dot(c, x + 7, b - 8, 7.5, '#D6345A'); dot(c, x + 19, b - 8, 7.5, '#D6345A'); }),
  grapes: thing(26, 30, 3, (c, x, b) => { [[5, -19], [13, -19], [21, -19], [9, -12], [17, -12], [13, -5]].forEach(([dx, dy]) => dot(c, x + dx, b + dy, 5, '#9B5C9E')); c.beginPath(); c.moveTo(x + 13, b - 24); c.lineTo(x + 16, b - 31); c.stroke(); }),
  beeLow: thing(30, 18, 3, bee, { y: 16 }),
  beeHigh: thing(30, 18, 3, bee, { y: 66 }),
  pineapple: thing(24, 44, 4, (c, x, b) => { paint(c, '#F5B52E', () => c.ellipse(x + 12, b - 16, 11, 16, 0, 0, 7)); c.beginPath(); for (let k = -1; k <= 1; k++) { c.moveTo(x + 3, b - 16 + k * 9 - 5); c.lineTo(x + 21, b - 16 + k * 9 + 5); c.moveTo(x + 21, b - 16 + k * 9 - 5); c.lineTo(x + 3, b - 16 + k * 9 + 5); } c.stroke(); poly(c, '#4E9F54', [x + 5, b - 31], [x + 3, b - 44], [x + 9, b - 38], [x + 12, b - 46], [x + 15, b - 38], [x + 21, b - 44], [x + 19, b - 31]); }),
  sundae: thing(24, 44, 4, (c, x, b) => { poly(c, '#F2B866', [x + 2, b - 20], [x + 22, b - 20], [x + 12, b]); dot(c, x + 12, b - 24, 10, '#FFD96B'); dot(c, x + 12, b - 35, 8, '#F6A9BC'); dot(c, x + 12, b - 43, 3, '#D6345A'); }),
  popsicle: thing(20, 42, 4, (c, x, b) => { rect(c, x + 8, b - 12, 4, 12, '#F2B866'); paint(c, '#FF9F43', () => { c.moveTo(x + 2, b - 11); c.lineTo(x + 2, b - 34); c.arc(x + 10, b - 34, 8, Math.PI, 0); c.lineTo(x + 18, b - 11); c.closePath(); }); eyes(c, x + 7, b - 28, 6); }),
  donut: thing(26, 26, 5, (c, x, b, t) => spinning(c, x + 13, b - 12, t, () => { dot(c, 0, 0, 11.5, '#F6A9BC'); dot(c, 0, 0, 4, '#FFF6DD'); c.fillStyle = '#7B4528'; [[-7, -3], [2, -8], [6, 4], [-3, 7]].forEach(([dx, dy]) => c.fillRect(dx, dy, 3, 2)); }), { v: 90 }),
  orange: thing(26, 26, 5, (c, x, b, t) => spinning(c, x + 13, b - 12, t, () => { dot(c, 0, 0, 11.5, '#FF9F43'); c.beginPath(); for (let k = 0; k < 3; k++) { c.moveTo(Math.cos(k) * -8, Math.sin(k) * -8); c.lineTo(Math.cos(k) * 8, Math.sin(k) * 8); } c.stroke(); }), { v: 90 }),
  cherry: thing(26, 26, 5, (c, x, b, t) => spinning(c, x + 13, b - 12, t, () => { dot(c, 0, 0, 11, '#D6345A'); c.beginPath(); c.moveTo(0, -11); c.quadraticCurveTo(4, -20, 11, -18); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-6, -5, 4, 4); }), { v: 90 }),
  /* night: winter things */
  cocoa: thing(24, 26, 1, (c, x, b, t) => { rect(c, x + 2, b - 20, 16, 20, '#E8486F'); c.beginPath(); c.arc(x + 19, b - 10, 5, -1.4, 1.4); c.stroke(); c.save(); c.strokeStyle = '#FFF6DD'; c.beginPath(); c.moveTo(x + 7, b - 23); c.quadraticCurveTo(x + 4 + Math.sin(t * 6) * 3, b - 29, x + 9, b - 33); c.stroke(); c.restore(); }, { ...dark, row: true }),
  candle: thing(18, 30, 1, (c, x, b, t) => { rect(c, x + 4, b - 20, 10, 20, '#FFF6DD'); paint(c, '#FFB13B', () => c.ellipse(x + 9, b - 26, 4, 6 + Math.sin(t * 20), 0, 0, 7)); }, { ...dark, row: true }),
  gift: thing(24, 26, 1, (c, x, b) => { rect(c, x + 2, b - 20, 20, 20, '#5BB8A5'); c.fillStyle = '#FFD96B'; c.fillRect(x + 10, b - 19, 4, 18); dot(c, x + 8, b - 23, 4, '#FFD96B'); dot(c, x + 16, b - 23, 4, '#FFD96B'); }, { ...dark, row: true }),
  snowman: thing(26, 44, 3, (c, x, b) => { dot(c, x + 13, b - 12, 12, '#fff'); dot(c, x + 13, b - 30, 9, '#fff'); rect(c, x + 6, b - 46, 14, 9, '#4A2412'); poly(c, '#FF9F43', [x + 9, b - 29], [x + 1, b - 27], [x + 9, b - 25]); eyes(c, x + 10, b - 33, 7); }, dark),
  penguin: thing(24, 34, 3, (c, x, b, t) => { c.save(); c.translate(x + 12, b); c.rotate(Math.sin(t * 10) * 0.12); paint(c, '#3A3F6B', () => c.ellipse(0, -17, 11, 16, 0, 0, 7)); paint(c, '#fff', () => c.ellipse(-2, -13, 6.5, 10, 0, 0, 7)); poly(c, '#FF9F43', [-7, -24], [-16, -21], [-7, -19]); eyes(c, -6, -27, 6, '#fff'); c.restore(); }, { ...dark, v: 40 }),
  batLow: thing(30, 18, 3, bat, { ...dark, y: 16 }),
  batHigh: thing(30, 18, 3, bat, { ...dark, y: 66 }),
  snowball: thing(28, 28, 5, (c, x, b, t) => spinning(c, x + 14, b - 13, t, () => { dot(c, 0, 0, 12.5, '#fff'); c.fillStyle = '#BFE3F2'; [[-6, -4], [3, 2], [-2, 6], [5, -6]].forEach(([dx, dy]) => c.fillRect(dx, dy, 3, 3)); }), { ...dark, v: 90 }),
  star: thing(28, 20, 5, (c, x, b, t) => { c.fillStyle = 'rgba(255,239,168,.55)'; c.beginPath(); c.moveTo(x + 10, b - 16); c.lineTo(x + 44, b - 10); c.lineTo(x + 10, b - 4); c.fill(); poly(c, '#FFD96B', ...Array.from({ length: 10 }, (_, k) => { const a = k * Math.PI / 5 - t * 6, r = k % 2 ? 4.5 : 10; return [x + 11 + r * Math.cos(a), b - 10 + r * Math.sin(a)]; })); }, { ...dark, y: 66, v: 120 }),
};
const nextRival = score => BOARD.run.filter(([, v]) => v > score).sort((a, b) => a[1] - b[1])[0];
function vRun(el) {
  el.innerHTML = `<a class="back" href="#games">← Games</a><h1>Scoop Run</h1>
    <div class="cv-wrap"><canvas id="cv" width="720" height="480" aria-label="Scoop Run game"></canvas>
    <div class="overlay" id="ovl"><div id="ovlMsg"><b style="font-size:19px">Whatever you do…</b></div><button class="btn" id="dont">Don't click me</button></div></div>
    <button class="jump" id="jumpBtn">⬆ JUMP</button>
    <p class="note">It gets faster. Every ${NIGHT_EVERY} m day turns to night. Beat the leaderboard!</p>`;
  const cv = $('#cv'), ctx = cv.getContext('2d'), W = 360, H = 240, GY = 200, MX = 40, MW = 44, MH = 60, V = 640, G = 2600;
  ctx.scale(2, 2);
  const img = new Image(), coat = new Image(); img.src = 'img/mascot-walk.png'; coat.src = 'img/mascot-night.png';
  let st = null, raf = 0, last = 0;
  const pickKind = (level, night) => { const open = Object.keys(KINDS).filter(k => KINDS[k].night === night && KINDS[k].from <= level), unseen = open.filter(k => !st.seen[k]); const from = unseen.length && Math.random() < 0.6 ? unseen : open; return from[Math.floor(Math.random() * from.length)]; };
  const reset = () => ({ mode: 'run', y: 0, vy: 0, buf: 0, squash: 0, obs: [], dust: [], speed: 250, score: 0, level: 1, banner: 1.2, say: LEVELS[0].say, night: false, nights: 0, t: 0, dist: 0, next: W * 0.6, kind: 'cone', seen: {} });
  const jump = () => { if (st && st.mode === 'run') st.buf = 0.12; }; /* a tap just before landing still counts */

  const scenery = s => {
    const night = s.night, wrap = (v, span) => ((v % span) + span) % span;
    ctx.fillStyle = night ? '#2B2A5A' : '#FFFCF1'; ctx.fillRect(0, 0, W, H);
    if (night) {
      ctx.fillStyle = '#FFEFA8'; for (let k = 0; k < 22; k++) ctx.fillRect(wrap(k * 67 - s.dist * 0.04, W), 46 + (k * 41) % 96, k % 4 ? 2 : 3, k % 4 ? 2 : 3);
      ctx.beginPath(); ctx.arc(302, 70, 18, 0, 7); ctx.fill(); ctx.fillStyle = '#2B2A5A'; ctx.beginPath(); ctx.arc(311, 64, 16, 0, 7); ctx.fill();
      for (let k = 0; k < 7; k++) { const x = wrap(k * 72 - s.dist * 0.22, 504) - 72, h = 38 + (k * 29) % 34; ctx.fillStyle = '#1F1E45'; ctx.fillRect(x, GY - h, 46, h); ctx.fillStyle = '#FFD96B'; for (let r = 0; r < 2; r++) for (let q = 0; q < 2; q++) if ((k + r + q) % 3) ctx.fillRect(x + 9 + q * 20, GY - h + 8 + r * 15, 8, 8); }
      ctx.fillStyle = '#fff'; for (let k = 0; k < 24; k++) ctx.fillRect(wrap(k * 53 - s.dist * 0.3 + Math.sin(s.t + k) * 8, W), wrap(k * 37 + s.t * (26 + k % 5 * 6), GY), 2, 2);
    } else {
      ctx.fillStyle = '#FFD96B'; ctx.beginPath(); ctx.arc(302, 68, 20, 0, 7); ctx.fill();
      ctx.fillStyle = '#FBD3DD'; [[70, 64], [220, 100], [380, 52]].forEach(([x, y]) => { const cx = wrap(x - s.dist * 0.18, 440) - 40; ctx.beginPath(); ctx.ellipse(cx, y, 26, 11, 0, 0, 7); ctx.ellipse(cx + 16, y - 7, 15, 11, 0, 0, 7); ctx.fill(); });
      for (let k = 0; k < 5; k++) { const x = wrap(k * 110 - s.dist * 0.22, 550) - 80; ctx.fillStyle = k % 2 ? '#FBEAC0' : '#FBD3DD'; ctx.beginPath(); ctx.ellipse(x, GY, 66, 34 + k % 3 * 8, 0, Math.PI, 0); ctx.fill(); }
    }
    ctx.fillStyle = night ? '#D9D6F2' : '#FBEAC0'; ctx.fillRect(0, GY, W, H - GY);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GY + 1); ctx.lineTo(W, GY + 1); ctx.stroke();
    (night ? ['#fff', '#A9A4D6', '#fff'] : ['#E8688A', '#B07A55', '#E0A800']).forEach((col, k) => { ctx.fillStyle = col; for (let x = -((s.dist + k * 31) % 90); x < W; x += 90) ctx.fillRect(x + k * 30, GY + 10 + k * 9, 9, 3); });
  };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const s = st || { y: 0, obs: [], dust: [], score: 0, dist: 0, t: 0, squash: 0, level: 1, banner: 0, speed: 0, night: false, mode: 'idle' };
    const ink = s.night ? '#FFF6DD' : INK;
    scenery(s);
    if (s.speed > 390) { ctx.strokeStyle = ink; ctx.globalAlpha = 0.25; ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { const x = W - ((s.dist * 1.6 + k * 113) % (W + 60)); ctx.beginPath(); ctx.moveTo(x, 120 + k * 17); ctx.lineTo(x + 34, 120 + k * 17); ctx.stroke(); } ctx.globalAlpha = 1; }
    s.obs.forEach(o => { const k = KINDS[o.kind]; for (let n = 0; n < o.n; n++) { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; k.draw(ctx, o.x + n * k.w, GY - k.y, s.t); } });
    ctx.fillStyle = 'rgba(74,36,18,.18)'; ctx.beginPath(); ctx.ellipse(MX + MW / 2, GY + 2, 22 - s.y * 0.12, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = s.night ? '#fff' : '#E9CF9A'; s.dust.forEach(d => { ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill(); });
    const ground = s.y === 0, q = Math.max(0, s.squash), beat = 14 + s.speed / 40, me = s.night && coat.complete && coat.naturalWidth ? coat : img;
    ctx.save(); ctx.translate(MX + MW / 2, GY - s.y); ctx.rotate(s.mode === 'run' && ground ? Math.sin(s.t * beat) * 0.08 : ground ? 0 : -0.12); ctx.scale(-(1 + q * 1.6), 1 - q * 1.4); /* the drawing faces left, so mirror it to run forward */
    const hop = s.mode === 'run' && ground ? Math.abs(Math.sin(s.t * beat)) * 3 : 0;
    if (s.night) { ctx.shadowColor = '#FFF6DD'; ctx.shadowBlur = 9; }
    if (me.complete && me.naturalWidth) ctx.drawImage(me, -MW / 2, -MH - hop, MW, MH);
    ctx.restore();
    ctx.fillStyle = ink; ctx.font = '800 15px ui-monospace,Consolas,monospace'; ctx.textAlign = 'right';
    ctx.fillText('BEST ' + String(Math.floor(U().best)).padStart(4, '0') + '  ' + String(Math.floor(s.score)).padStart(4, '0'), W - 12, 22);
    ctx.textAlign = 'left'; ctx.fillText((s.night ? '🌙' : '☀️') + ' LV ' + s.level, 12, 22);
    const rival = nextRival(s.score);
    ctx.font = '700 11px system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.fillText(rival ? `Next to beat: ${rival[0]} ${rival[1]} m` : 'You are on top! 👑', W - 12, 38);
    if (s.banner > 0) { ctx.textAlign = 'center'; ctx.font = '900 16px system-ui,sans-serif'; ctx.globalAlpha = Math.min(1, s.banner * 2); ctx.fillText(s.say, W / 2, 84, W - 20); ctx.globalAlpha = 1; }
  };
  const over = () => {
    st.mode = 'over';
    const sc = Math.floor(st.score), best = sc > U().best; if (best) { U().best = sc; save(); sendScore(); }
    const rival = nextRival(U().best), rank = 1 + BOARD.run.filter(([, v]) => v > U().best).length;
    $('#ovl').hidden = false;
    $('#ovlMsg').innerHTML = `<b style="font-size:22px">Brain freeze! 🥶</b><div id="runScore">You ran ${sc} m · Level ${st.level}${best ? ' · New best!' : ''}</div>
      <div id="runRank"><b>Rank #${rank}</b>${rival ? ` · ${rival[1] - Math.floor(U().best)} m more to pass ${esc(rival[0])}` : ' · Champion! 👑'}</div><a href="#board">Leaderboard →</a>`;
    $('#dont').textContent = 'Run again ↻';
  };
  const step = dt => {
    st.t += dt; st.speed = Math.min(520, 250 + st.score * 0.45);
    const dx = st.speed * dt; st.dist += dx; st.score += dx / 20;
    const level = levelFor(st.score); if (level > st.level) { st.level = level; st.banner = 1.8; st.say = LEVELS[level - 1].say; }
    if (isNight(st.score) !== st.night) { st.night = !st.night; st.nights += st.night ? 1 : 0; st.banner = 2; st.say = st.night ? 'Night falls! Coat on 🧥' : 'Good morning! ☀️'; st.next += 140; }
    st.banner -= dt; st.buf -= dt; st.squash = Math.max(0, st.squash - dt * 0.9);
    if (st.buf > 0 && st.y === 0) { st.vy = V; st.buf = 0; st.squash = 0; }
    if (st.y > 0 || st.vy > 0) { st.y += st.vy * dt - G * dt * dt / 2; st.vy -= G * dt; if (st.y <= 0) { st.y = 0; st.vy = 0; st.squash = 0.14; for (let k = 0; k < 5; k++) st.dust.push({ x: MX + 10 + k * 7, y: GY - 2, r: 4 }); } }
    st.dust.forEach(d => { d.x -= dx * 0.6; d.r -= dt * 14; }); st.dust = st.dust.filter(d => d.r > 0);
    st.obs.forEach(o => o.x -= dx + KINDS[o.kind].v * dt); st.obs = st.obs.filter(o => o.x > -100);
    st.next -= dx;
    if (st.next <= 0) {
      /* the queued thing may belong to the other half of the day */
      if (KINDS[st.kind].night !== st.night) st.kind = st.night ? 'gift' : 'cone';
      const k = KINDS[st.kind], max = k.row ? (st.level >= 6 ? 3 : st.level >= 2 ? 2 : 1) : 1;
      st.obs.push({ x: W + 10, kind: st.kind, n: 1 + (Math.random() < 0.45 ? Math.floor(Math.random() * max) : 0) }); st.seen[st.kind] = true;
      st.kind = pickKind(st.level, st.night);
      /* the gap always leaves room to land; it tightens a little each level; moving things need extra */
      const v = KINDS[st.kind].v;
      st.next = st.speed * (Math.max(0.55, 0.72 - st.level * 0.025) + Math.random() * 0.35) + 30 + (v ? st.speed * 0.2 + v : 0);
    }
    for (const o of st.obs) { const k = KINDS[o.kind]; if (MX + 12 < o.x + o.n * k.w - 4 && MX + MW - 12 > o.x + 4 && st.y < k.y + k.h - 4 && st.y + MH - 10 > k.y + 3) { over(); break; } }
  };
  const loop = ts => { const dt = Math.min(0.033, (ts - last) / 1000 || 0.016); last = ts; if (st && st.mode === 'run') step(dt); draw(); raf = requestAnimationFrame(loop); };
  $('#dont').onclick = () => { st = reset(); $('#ovl').hidden = true; };
  const press = e => { e.preventDefault(); jump(); };
  cv.addEventListener('pointerdown', press); $('#jumpBtn').addEventListener('pointerdown', press);
  const key = e => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); } };
  window.addEventListener('keydown', key);
  window.__gelatoRun = { get: () => st, jump, KINDS };
  raf = requestAnimationFrame(loop);
  cleanup = () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); delete window.__gelatoRun; };
}

/* --- coupons page --- */
function vCoupons(el) {
  const list = myCoupons();
  el.innerHTML = `<h1>My coupons 🎟</h1><p class="muted">Coupons last 3 days. Tap Redeem and the owner approves it.</p>
    <div id="cpList">${list.length ? list.map(c => couponHtml(c) + (c.status === 'expired' || c.status === 'rejected' ? '' : instaHtml(c))).join('') : '<div class="empty card">No coupons yet.<br><br><a class="btn pink" href="#slot">Play Lucky Scoops</a></div>'}</div>
    ${billsOf(S.me).length ? `<h2>My bills 🧾</h2><div id="myBillList">${billsOf(S.me).map(i => `<div class="card y row sp"><div><b>${rs(i.total)}</b><div class="muted">${fmtDate(i.date)} · ${i.id}</div></div><a class="btn sm yellow" href="${esc(invoiceLink(i))}" target="_blank" rel="noopener">View bill</a></div>`).join('')}</div>` : ''}`;
  wireCoupons(el);
}
function wireCoupons(root) {
  wireInsta(root);
  $$('[data-redeem]', root).forEach(b => b.onclick = async () => {
    const id = b.dataset.redeem, box = b.closest('.coupon');
    if (DB) { b.disabled = true; if (!await remote('redeem', { id })) { b.disabled = false; return; } }
    else if (!redeem(id)) return toast('This coupon has expired');
    box.outerHTML = couponHtml(S.coupons.find(x => x.id === id)); toast('Sent to the owner 👍'); render_badge();
  });
}
const render_badge = () => { const n = myCoupons().filter(c => c.status === 'active').length; const a = $('.tabs a[href="#coupons"]'); if (!a) return; $('.badge', a)?.remove(); if (n) a.insertAdjacentHTML('beforeend', `<span class="badge">${n}</span>`); };

/* live countdown clock: numbers go down and the hand turns backwards */
setInterval(() => {
  const els = $$('.clock'); if (!els.length) return;
  let expired = false;
  els.forEach(e => { const ms = +e.dataset.exp - Date.now(); if (ms <= 0) expired = true; const p = clockParts(ms); for (const k in p) $(`[data-u="${k}"]`, e).textContent = p[k]; $('.hand', e).style.transform = `rotate(${(Math.max(0, Math.floor(ms / 1000)) - e.dataset.base) * 6}deg)`; $('.drain i', e).style.width = Math.max(0, Math.min(100, ms / e.dataset.total * 100)) + '%'; e.classList.toggle('low', ms < e.dataset.total / 8); });
  if (expired) { sweepExpired(); if (route() === 'coupons') render(); }
}, 1000);

/* ---------- owner ---------- */
let pinBuf = '', inv = null, menuSure = null, menuEdit = null;
const isOwner = () => DB ? !!sessionStorage.getItem(OWNER_KEY) : sessionStorage.getItem(OWNER_KEY) === '1';
function renderOwner(app, r) {
  if (!isOwner()) return renderPin(app);
  if (r === 'home') r = 'owner/requests';
  const tab = r.split('/')[1] || 'requests', pend = pendingCount();
  app.innerHTML = `${RIBBON('DRAFT DEMO · fake customers and prices')}
    <div class="otop"><b>🔒 Owner area</b><span>${DB ? '' : '<a href="#home" id="oHome">Customer view</a> · '}<a href="#" id="oOut">Log out</a></span></div>
    <main id="view"></main>
    <nav class="tabs" aria-label="Owner pages"><a href="#owner/requests" class="${tab === 'requests' ? 'on' : ''}">${ICON.check}Requests${pend ? `<span class="badge" id="pendBadge">${pend}</span>` : ''}</a><a href="#owner/invoices" class="${tab === 'invoices' ? 'on' : ''}">${ICON.bill}Invoices</a><a href="#owner/menu" class="${tab === 'menu' ? 'on' : ''}">${ICON.cup}Menu</a></nav>`;
  $('#oOut').onclick = e => { e.preventDefault(); sessionStorage.removeItem(OWNER_KEY); inv = null; location.hash = '#home'; };
  ({ requests: oRequests, invoices: oInvoices, menu: oMenu }[tab] || oRequests)($('#view'));
}
function renderPin(app) {
  pinBuf = '';
  app.innerHTML = `${RIBBON('DRAFT DEMO')}${DB ? '' : '<header class="top"><a class="brand" href="#home">← Customer view</a></header>'}
    <main class="center"><img class="mascot-big" style="width:34%" src="img/mascot-walk.png" alt=""><h1>Owner area</h1><p class="muted">Enter your ${PIN_LEN}-digit PIN.</p>
    <div class="pin" id="pin">${'<i></i>'.repeat(PIN_LEN)}</div><div class="keys" id="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-k="${k}" aria-label="${k === '⌫' ? 'Delete' : k}">${k}</button>`).join('')}</div>
    <p class="err" id="pinErr"></p>${DB ? '<p class="note">Forgot it? Ask the person who set up your shop page.</p>' : `<p class="note">Demo PIN: ${PIN}</p>`}</main>`;
  const upd = () => $$('#pin i').forEach((d, i) => d.classList.toggle('f', i < pinBuf.length));
  const press = k => {
    if (k === '⌫') pinBuf = pinBuf.slice(0, -1); else if (pinBuf.length < PIN_LEN) pinBuf += k;
    upd();
    if (pinBuf.length === PIN_LEN && DB) {
      const typed = pinBuf; $('#pinErr').textContent = 'Checking…';
      remote('owner', { key: typed }).then(r => { if (r) { sessionStorage.setItem(OWNER_KEY, typed); shown = null; location.hash = '#owner/requests'; render(); } else { pinBuf = ''; upd(); const e = $('#pinErr'); if (e) e.textContent = 'Not accepted. Try again.'; } });
    } else if (pinBuf.length === PIN_LEN) {
      if (pinBuf === PIN) { sessionStorage.setItem(OWNER_KEY, '1'); location.hash = '#owner/requests'; render(); }
      else { $('#pinErr').textContent = 'Wrong PIN. Try again.'; const p = $('#pin'); p.classList.add('shake'); setTimeout(() => { p.classList.remove('shake'); pinBuf = ''; upd(); }, 400); }
    }
  };
  $$('#keys button').forEach(b => b.onclick = () => press(b.dataset.k));
  const kd = e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); };
  window.addEventListener('keydown', kd); cleanup = () => window.removeEventListener('keydown', kd);
}

function oRequests(el) {
  const pend = S.coupons.filter(c => c.status === 'pending').sort((a, b) => b.reqAt - a.reqAt), done = S.coupons.filter(c => ['approved', 'rejected', 'expired'].includes(c.status) && c.reqAt).sort((a, b) => b.reqAt - a.reqAt);
  const who = c => `${c.holder} · ${fmtPhone(c.phone)}`;
  el.innerHTML = `<h1>Offer requests</h1><p class="muted">Customers who tapped Redeem. Approve only if the coupon is real.</p>
    ${pend.length ? `<div class="alert">🔔 ${pend.length} redeem request${pend.length > 1 ? 's' : ''} waiting for you</div>` : ''}<div id="queue">${pend.length ? pend.map(c => `<div class="card" data-req="${c.id}"><div class="row sp"><h3>${c.phone === S.me ? '<span class="tag pending">NEW</span> ' : ''}🎟 ${esc(c.prize)}</h3><span class="code">${esc(c.code)}</span></div>
      <p class="muted" style="margin:6px 0 12px">${esc(who(c))} · asked ${fmtDate(c.reqAt)} · coupon ends ${fmtDate(c.exp)}</p>
      <div class="row"><button class="btn ok grow" data-act="approved" data-id="${c.id}">✔ Accept</button><button class="btn no grow" data-act="rejected" data-id="${c.id}">✖ Reject</button></div></div>`).join('') : '<div class="empty card">No requests waiting. 🎉</div>'}</div>
    ${done.length ? `<h2>Earlier</h2>${done.map(c => `<div class="card"><div class="row sp"><b>${esc(c.prize)}</b><span class="tag ${c.status}">${c.status === 'approved' ? 'Accepted · use by ' + new Date(c.useBy).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : c.status === 'rejected' ? 'Rejected' : c.late ? 'Not used in time' : 'Expired'}</span></div><div class="muted">${esc(who(c))} · ${esc(c.code)}</div></div>`).join('')}` : ''}`;
  $$('[data-act]', el).forEach(b => b.onclick = async () => { const act = b.dataset.act;
    if (DB) { b.disabled = true; if (!await remote('decide', { id: b.dataset.id, status: act })) return render(); }
    else { const c = S.coupons.find(x => x.id === b.dataset.id); c.status = act; if (act === 'approved') c.useBy = Date.now() + USE_HOURS * 3600e3; save(); }
    toast(act === 'approved' ? 'Accepted ✅' : 'Rejected'); render(); });
}

/* invoices */
const invTotal = d => d.lines.reduce((s, l) => s + (+l.price || 0) * (+l.qty || 0), 0);
const newDraft = () => ({ id: null, cust: '', phone: '', lines: [], noPhone: false });
function invoiceText(i) {
  return `*${SHOP.name}*\n\nDate: ${fmtDate(i.date)}\nName: ${i.cust}\n*Amount: ${rs(i.total)}*\n\nThank you for the gelato love! 🍨\n${i.quote}\n\nSee your invoice (PDF) here:\n${invoiceLink(i)}`;
}
/* short bill link: number-date-mobile-name-qtyxpricexflavour (all after #, never sent to a server) */
const linkWord = t => encodeURIComponent(t).replace(/-/g, '%2D').replace(/%20/g, '+');
const invoiceLink = i => {
  const d = new Date(i.date), two = v => String(v).padStart(2, '0');
  const items = i.lines.map(l => { const code = FLAVOUR_CODES.indexOf(l.name) + 1; return `${l.qty}x${l.price}x${code || linkWord(l.name)}`; });
  const tail = [+i.id.slice(4), two(d.getFullYear() % 100) + two(d.getMonth() + 1) + two(d.getDate()), i.phone, linkWord(i.cust), ...items].join('-');
  const base = location.protocol.startsWith('http') ? location.href.split('#')[0] : SHOP.live;
  return new URL('b/', base).href + '#' + tail;
};
const waUrl = i => `https://wa.me/${waNumber(i.phone)}?text=${encodeURIComponent(invoiceText(i))}`;
async function saveInvoice(d, status) {
  const lines = d.lines.filter(l => l.name.trim() && +l.price >= 0 && +l.qty > 0).map(l => ({ name: l.name.trim(), price: +l.price, qty: +l.qty }));
  if (!d.noPhone && !d.cust.trim()) return { err: 'Add a customer name or number.' };
  if (!lines.length) return { err: 'Add at least one item.' };
  if (!d.noPhone && digits(d.phone).length < 10) return { err: 'Add the customer\'s 10-digit WhatsApp number.' };
  if (DB) {
    const r = await remote('saveInvoice', { invoice: { id: d.id, cust: d.cust.trim(), phone: d.noPhone ? '' : digits(d.phone).slice(-10), lines, status } });
    return r ? { rec: S.invoices.find(x => x.id === r.id) } : { err: 'Not saved. Please try again.' };
  }
  const rec = { id: d.id || 'INV-' + String(S.nextInv++).padStart(4, '0'), cust: d.cust.trim() || 'Walk-in customer', phone: d.noPhone ? '' : digits(d.phone).slice(-10), lines, total: 0, date: Date.now(), status };
  rec.total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  rec.quote = S.invoices.find(x => x.id === rec.id)?.quote || quoteFor(+rec.id.slice(4));
  const known = matchCustomer(rec.cust); if (known && known.phone === rec.phone) rec.cust = known.name;
  const k = S.invoices.findIndex(x => x.id === rec.id);
  if (k >= 0) { rec.date = S.invoices[k].date; if (status === 'Draft' && S.invoices[k].status === 'Sent') rec.status = 'Sent'; S.invoices[k] = rec; } else S.invoices.unshift(rec);
  if (rec.phone && !S.customers.some(c => digits(c.phone) === rec.phone)) S.customers.push({ name: /^\d+$/.test(rec.cust) ? 'Customer ' + rec.phone.slice(-4) : rec.cust, phone: rec.phone });
  save(); return { rec };
}
function findCustomers(q) {
  const t = q.trim().toLowerCase(), d = digits(q);
  if (/^[\d\s+]+$/.test(t)) return d.length >= 4 ? S.customers.filter(c => c.phone.includes(d.slice(-10))) : [];
  if (t.length < 3) return [];
  const exact = S.customers.filter(c => c.name.toLowerCase() === t);
  return exact.length ? exact : S.customers.filter(c => c.name.toLowerCase().startsWith(t) || c.name.toLowerCase().split(' ').some(w => w.startsWith(t)));
}
const matchCustomer = q => findCustomers(q)[0] || null;
const billsOf = phone => S.invoices.filter(i => i.phone === phone).sort((a, b) => b.date - a.date);
const knownHtml = c => { const bills = billsOf(c.phone); return `<div class="known pop-in"><b>✅ ${esc(c.name)} is already a customer</b><span>${fmtPhone(c.phone)}${bills.length ? ` · ${bills.length} earlier bill${bills.length > 1 ? 's' : ''}, last ${rs(bills[0].total)} on ${fmtDate(bills[0].date)}` : ' · no bills yet'}</span></div>`; };

/* popup: a new customer needs a mobile number */
function askNumber(typed, done, skip) {
  $('.modal')?.remove();
  const isNum = /^[\d\s+]+$/.test(typed.trim()), m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<form class="card pop-in" novalidate><h3>New customer 👋</h3><p class="muted">Add the mobile number once. Next time we remember.</p>
    <label class="f" for="pName">Name</label><input id="pName" value="${isNum ? '' : esc(typed.trim())}" maxlength="30">
    <label class="f" for="pPhone">Mobile number</label><input id="pPhone" inputmode="numeric" placeholder="10-digit number" value="${isNum ? esc(digits(typed).slice(-10)) : ''}" maxlength="14">
    <div class="err" id="pErr"></div><button class="btn big pink" type="submit">Save customer</button><button class="btn big yellow" type="button" id="pSkip" style="margin-top:10px">No number: just record the sale</button><button class="btn big ghost" type="button" id="pNo">Cancel</button></form>`;
  document.body.appendChild(m);
  $('#pNo').onclick = () => m.remove();
  $('#pSkip').onclick = () => { m.remove(); skip(); };
  $('form', m).onsubmit = async e => {
    e.preventDefault();
    const name = $('#pName').value.trim(), phone = digits($('#pPhone').value).slice(-10);
    if (!name) return $('#pErr').textContent = 'Type the name.';
    if (phone.length !== 10) return $('#pErr').textContent = 'Type a 10-digit mobile number.';
    let c = S.customers.find(x => x.phone === phone);
    if (c) toast(`This number is already ${c.name}`); else { if (DB && !await remote('saveCustomer', { name, phone })) return; c = S.customers.find(x => x.phone === phone); if (!c) { c = { name, phone }; S.customers.push(c); save(); } toast('Customer saved ✅'); }
    m.remove(); done(c);
  };
  $(isNum ? '#pName' : '#pPhone').focus();
}
function soldHtml() {
  const day = t => new Date(t).toDateString(), now = day(Date.now()), sum = {};
  for (const i of S.invoices) for (const l of i.lines) { const x = sum[l.name] = sum[l.name] || { today: 0, all: 0 }; x.all += l.qty; if (day(i.date) === now) x.today += l.qty; }
  const rows = Object.entries(sum).sort((a, b) => b[1].today - a[1].today || b[1].all - a[1].all);
  return `<div class="card y" id="sold"><h3>🍨 Scoops sold</h3><table class="sold"><tr><th>Item</th><th>Today</th><th>Total</th></tr>${rows.map(([n, x]) => `<tr><td>${esc(n)}</td><td>${x.today}</td><td>${x.all}</td></tr>`).join('') || '<tr><td colspan="3">Nothing sold yet.</td></tr>'}</table></div>`;
}
function oInvoices(el) {
  if (!inv) { const list = S.invoices; el.innerHTML = `<h1>Invoices</h1><button class="btn big" id="newInv">➕ New invoice</button>
    ${soldHtml()}
    <h2>Sent and saved</h2><div id="invList">${list.length ? list.map(i => `<div class="card invc" data-inv="${i.id}"><div class="row sp"><span class="id">${i.id}</span><span class="tag ${i.status === 'Sent' ? 'approved' : ''}">${i.status}</span></div>
      <div>${esc(i.cust)} · ${i.phone ? fmtPhone(i.phone) : 'No number'}</div><div class="muted">${fmtDate(i.date)} · ${i.lines.map(l => `${l.qty}× ${esc(l.name)}`).join(', ')}</div><div class="q">${esc(i.quote || '')}</div>
      <div class="row sp" style="margin-top:10px"><b style="font-size:19px">${rs(i.total)}</b><span class="row"><button class="btn sm yellow" data-edit="${i.id}">Edit</button>${i.phone ? `<button class="btn sm ok" data-send="${i.id}">WhatsApp</button>` : ''}</span></div></div>`).join('') : '<div class="empty card">No invoices yet.</div>'}</div>`;
    $('#newInv').onclick = () => { inv = newDraft(); render(); };
    $$('[data-edit]', el).forEach(b => b.onclick = () => { const i = S.invoices.find(x => x.id === b.dataset.edit); inv = { id: i.id, noPhone: !i.phone, cust: i.cust, phone: i.phone, lines: i.lines.map(l => ({ ...l })) }; render(); });
    $$('[data-send]', el).forEach(b => b.onclick = () => { const i = S.invoices.find(x => x.id === b.dataset.send); i.status = 'Sent'; save(); window.open(waUrl(i), '_blank'); render(); if (DB) remote('sent', { id: i.id }); });
    return;
  }
  const d = inv;
  el.innerHTML = `<a class="back" href="#" id="cancelInv">← All invoices</a><h1>${d.id ? 'Edit ' + d.id : 'New invoice'}</h1>
    <label class="tick"><input type="checkbox" id="iNoPhone" ${d.noPhone ? 'checked' : ''}> Customer doesn't want to share a number</label>
    <label class="f" for="iCust">${d.noPhone ? 'Customer name (optional)' : 'Customer (name or number)'}</label><input id="iCust" list="custList" autocomplete="off" placeholder="e.g. Aarav or 9800000001" value="${esc(d.cust)}">
    <datalist id="custList">${S.customers.map(c => `<option value="${esc(c.name)}">${fmtPhone(c.phone)}</option><option value="${esc(c.phone)}">${esc(c.name)}</option>`).join('')}</datalist>
    <div ${d.noPhone ? 'hidden' : ''}><label class="f" for="iPhone">WhatsApp number</label><input id="iPhone" inputmode="tel" placeholder="10-digit number" value="${esc(d.phone)}"></div><div id="matched"></div>
    <label class="f">Items</label><div id="lines">${d.lines.map((l, k) => `<div class="line" data-k="${k}"><input data-f="name" aria-label="Item name" value="${esc(l.name)}"><input data-f="price" aria-label="Price" inputmode="decimal" value="${l.price}"><input data-f="qty" aria-label="Quantity" inputmode="numeric" value="${l.qty}"><button class="x" data-del="${k}" aria-label="Remove item">✕</button></div>`).join('') || '<p class="muted">Tap a flavour below to add it.</p>'}</div>
    <div class="row" style="flex-wrap:wrap;margin:8px 0">${S.menu.map(m => `<button class="btn sm yellow" data-add="${m.id}">+ ${esc(m.name)}</button>`).join('')}<button class="btn sm ghost" id="addCustom">+ Other item</button></div>
    <div class="total"><span>Total</span><span id="invTotal">${rs(invTotal(d))}</span></div><div class="quote" id="invQuote">Goes at the bottom of this invoice:<br><b>${esc(quoteFor(d.id ? +d.id.slice(4) : S.nextInv)).replace('\n', '<br>')}</b></div><div class="err" id="invErr"></div>
    <div class="row" style="margin-top:10px"><button class="btn grow" id="saveInv">${d.noPhone ? 'Record sale' : 'Save'}</button><button class="btn ok grow" id="sendInv" ${d.noPhone ? 'hidden' : ''}>Send on WhatsApp</button></div>`;
  const upTotal = () => { $('#invTotal').textContent = rs(invTotal(d)); };
  $('#iNoPhone').onchange = e => { d.noPhone = e.target.checked; if (d.noPhone) { d.phone = ''; d.auto = false; } render(); };
  $('#cancelInv').onclick = e => { e.preventDefault(); inv = null; render(); };
  const pickCustomer = c => { d.cust = c.name; d.phone = c.phone; d.auto = true; $('#iCust').value = c.name; $('#iPhone').value = c.phone; $('#matched').innerHTML = knownHtml(c); };
  const lookUp = () => {
    const found = findCustomers(d.cust), box = $('#matched');
    if (found.length === 1) { const c = found[0]; d.phone = c.phone; d.auto = true; $('#iPhone').value = c.phone; box.innerHTML = knownHtml(c); return; }
    /* never leave another person's number behind */
    if (d.auto) { d.phone = ''; d.auto = false; $('#iPhone').value = ''; }
    box.innerHTML = found.length ? `<div class="known"><b>Which one?</b>${found.slice(0, 5).map(c => `<button class="btn sm yellow" data-pick="${c.phone}">${esc(c.name)} · ${fmtPhone(c.phone)}</button>`).join('')}</div>` : '';
    $$('[data-pick]', box).forEach(b => b.onclick = () => pickCustomer(S.customers.find(c => c.phone === b.dataset.pick)));
  };
  $('#iCust').oninput = e => { d.cust = e.target.value; lookUp(); };
  $('#iCust').onchange = () => { if (!d.noPhone && d.cust.trim() && !findCustomers(d.cust).length && digits(d.phone).length < 10) askNumber(d.cust, pickCustomer, () => { d.noPhone = true; d.phone = ''; render(); }); };
  if (d.cust) { const c = S.customers.find(x => x.phone === digits(d.phone).slice(-10)); if (c) $('#matched').innerHTML = knownHtml(c); }
  $('#iPhone').oninput = e => { d.phone = e.target.value; d.auto = false; const c = S.customers.find(x => x.phone === digits(d.phone).slice(-10)); $('#matched').innerHTML = c ? knownHtml(c) : ''; };
  $$('.line input', el).forEach(i => i.oninput = e => { const row = e.target.closest('.line'); d.lines[+row.dataset.k][e.target.dataset.f] = e.target.value; upTotal(); });
  $$('[data-del]', el).forEach(b => b.onclick = () => { d.lines.splice(+b.dataset.del, 1); render(); });
  $$('[data-add]', el).forEach(b => b.onclick = () => { const m = S.menu.find(x => x.id === b.dataset.add), ex = d.lines.find(l => l.name === m.name && +l.price === m.price); if (ex) ex.qty = (+ex.qty || 0) + 1; else d.lines.push({ name: m.name, price: m.price, qty: 1 }); render(); });
  $('#addCustom').onclick = () => { d.lines.push({ name: '', price: 0, qty: 1 }); render(); };
  const doSave = async status => { const r = await saveInvoice(d, status); if (r.err) { $('#invErr').textContent = r.err; return null; } return r.rec; };
  $('#saveInv').onclick = async () => { if (await doSave(d.noPhone ? 'Recorded' : 'Draft')) { toast('Saved ✅'); inv = null; render(); } };
  $('#sendInv').onclick = async () => {
    const tab = DB ? window.open('', '_blank') : null; /* opened during the tap, or the phone blocks it */
    const rec = await doSave('Sent');
    if (!rec) return tab?.close();
    if (tab) tab.location.href = waUrl(rec); else window.open(waUrl(rec), '_blank');
    toast('Opening WhatsApp…'); inv = null; render(); };
}

/* menu editor */
const pushMenu = () => { if (DB) remote('menuSet', { menu: S.menu }); };
function oMenu(el) {
  const row = m => menuEdit === m.id
    ? `<div class="mrow editing" data-id="${m.id}"><input data-f="name" aria-label="Flavour name" value="${esc(m.name)}"><input data-f="price" aria-label="Price" inputmode="numeric" value="${m.price}"><button class="btn sm ok" data-save="${m.id}">✔ Save</button></div>`
    : `<div class="mrow" data-id="${m.id}"><span class="nm"><b>${esc(m.name)}</b><span class="price">${rs(m.price)}</span></span><button class="btn sm yellow" data-edit="${m.id}">✏️ Edit</button><button class="btn sm no" data-del="${m.id}">${menuSure === m.id ? 'Sure?' : '🗑 Delete'}</button></div>`;
  el.innerHTML = `<h1>Menu</h1><p class="muted">Edit a name or price, delete, or add a flavour. Customers see it at once.</p>
    <div class="card" id="menuEd">${S.menu.length ? S.menu.map(row).join('') : '<p class="muted">The menu is empty. Add your first flavour below.</p>'}<div class="err" id="edErr"></div></div>
    <div class="card y"><h3>➕ Add a flavour</h3><label class="f" for="nName">Name</label><input id="nName" placeholder="e.g. Pistachio"><label class="f" for="nPrice">Price (₹)</label><input id="nPrice" inputmode="numeric" placeholder="e.g. 240">
    <div class="err" id="menuErr"></div><button class="btn big" id="addItem">Add to menu</button></div>
    <div class="card center"><h3>Counter QR code</h3><p class="muted">Customers scan it, type name and number, and they're in.</p><img src="${DB ? 'img/shop-qr-live.png' : 'img/shop-qr.png'}" alt="QR code that opens the shop page" width="220" height="220" style="margin:0 auto 10px"><a class="btn sm yellow" href="${DB ? 'img/shop-qr-live.png' : 'img/shop-qr.png'}" download="shop-qr.png">Download to print</a></div>
    ${DB ? '' : `<p class="note"><a href="#" id="giveSpin">Give today's spin back (demo)</a> · <a href="#" id="resetDemo">Reset all demo data</a></p>`}`;
  if (!DB) $('#giveSpin').onclick = e => { e.preventDefault(); Object.values(S.users).forEach(u => u.lastSpin = null); save(); toast('Spin is back ✅'); };
  $$('[data-edit]', el).forEach(b => b.onclick = () => { menuEdit = b.dataset.edit; menuSure = null; render(); });
  $$('[data-save]', el).forEach(b => b.onclick = () => { const m = S.menu.find(x => x.id === b.dataset.save), box = b.closest('.mrow'), n = $('[data-f="name"]', box).value.trim(), p = +$('[data-f="price"]', box).value; if (!n || !(p > 0)) return $('#edErr').textContent = 'A flavour needs a name and a price above 0.'; m.name = n; m.price = p; menuEdit = null; save(); pushMenu(); toast('Saved ✅'); render(); });
  $$('[data-del]', el).forEach(b => b.onclick = () => { if (menuSure === b.dataset.del) { S.menu = S.menu.filter(x => x.id !== b.dataset.del); menuSure = null; save(); pushMenu(); toast('Deleted'); } else menuSure = b.dataset.del; render(); });
  $('#addItem').onclick = () => { const n = $('#nName').value.trim(), p = +$('#nPrice').value; if (!n) return $('#menuErr').textContent = 'Type a flavour name.'; if (!(p > 0)) return $('#menuErr').textContent = 'Type a price above 0.'; S.menu.push({ id: 'm' + Date.now().toString(36), name: n, price: p }); save(); pushMenu(); toast('Added 🍨'); menuSure = null; render(); };
  if (!DB) $('#resetDemo').onclick = e => { e.preventDefault(); localStorage.removeItem(KEY); sessionStorage.removeItem(OWNER_KEY); inv = null; menuSure = menuEdit = null; location.hash = '#home'; render(); };
}

window.__gelato = { slotRoll, WIN_ODDS, get state() { return S; } };
/* a picture that drops on a weak signal is fetched again (twice at most) */
document.addEventListener('error', e => { const t = e.target; if (t.tagName !== 'IMG' || !t.src.startsWith('http')) return; const n = +(t.dataset.retry || 0); if (n < 2) { t.dataset.retry = n + 1; setTimeout(() => { t.src = t.src.split('?')[0] + '?r=' + (n + 1); }, 700 * (n + 1)); } }, true);
load(); render();
if (DB) { sync(); setInterval(() => { if (!document.hidden) sync(); }, 8000); window.addEventListener('hashchange', sync); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }); }
})();

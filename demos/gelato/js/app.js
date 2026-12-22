/* Gelato shop demo. Fake data only. Everything is stored in this browser under the prefix "gelato_demo_". */
(() => {
'use strict';
const SHOP = { name: 'Your Gelato Shop', phone: '+91 98000 00000', tel: '919800000000', handle: '@yourgelatoshop', tagline: 'You Know You Want One.' };
const KEY = 'gelato_demo_v1', OWNER_KEY = 'gelato_demo_owner', PIN = '1234';
const DAY = 864e5, COUPON_DAYS = 3;
const PRIZES = ['Free scoop of Mulberry', '₹50 off any cup', 'Free sprinkle topping', 'Free mini scoop with any cup'];
const SYMBOLS = ['🍦', '🍓', '🍫', '🍋', '🍇', '🍒'];
const WHEEL = [10, 5, 20, 5, 50, 10, 15, 5];
const QUIZ = [
  { q: 'Which country is gelato from?', a: ['Italy', 'France', 'Japan', 'Brazil'], c: 0, f: 'Gelato is Italian. The word simply means "frozen".' },
  { q: 'Compared with ice cream, gelato has…', a: ['More air', 'Less air', 'No milk at all', 'Extra butter'], c: 1, f: 'Gelato is churned slowly, so less air gets in. That is why it tastes so rich.' },
  { q: 'Sorbet (like our Orange Sorbet) is usually…', a: ['Made with cream', 'Made with eggs', 'Dairy-free', 'Served hot'], c: 2, f: 'Sorbet is fruit, water and sugar. No dairy.' },
  { q: 'Brain freeze happens when something cold touches…', a: ['Your toes', 'The roof of your mouth', 'Your elbow', 'Your ear'], c: 1, f: 'Eat slowly and it goes away in a few seconds.' },
  { q: 'Vanilla comes from a type of…', a: ['Orchid', 'Cactus', 'Grass seed', 'Mushroom'], c: 0, f: 'Vanilla pods grow on an orchid vine.' },
  { q: 'Chocolate is made from…', a: ['Cacao beans', 'Coffee beans', 'Peanuts', 'Dates'], c: 0, f: 'Cacao beans are fermented, dried and roasted.' },
  { q: 'Gelato is usually served a little…', a: ['Hotter than ice cream', 'Warmer than ice cream', 'Colder than ice cream', 'On fire'], c: 1, f: 'A slightly warmer scoop means more flavour reaches your tongue.' },
  { q: 'What is our mascot made of?', a: ['A soft-serve cup', 'A pizza box', 'A teapot', 'A cloud'], c: 0, f: 'A soft-serve cup with a big smile. Say hi!' },
];

/* ---------- state ---------- */
const seed = () => {
  const t = Date.now();
  return {
    v: 1, coins: 0, nextId: 5, nextInv: 3, nextCp: 2, best: { run: 0 },
    menu: [{ id: 'm1', name: 'Brown Vanilla', price: 200 }, { id: 'm2', name: 'Dark Chocolate Sea Salt', price: 200 }, { id: 'm3', name: 'Mulberry', price: 220 }, { id: 'm4', name: 'Orange Sorbet', price: 200 }],
    customers: [{ name: 'Aarav Shah', phone: '9800000001' }, { name: 'Meera Iyer', phone: '9800000002' }, { name: 'Rohan Das', phone: '9800000003' }],
    coupons: [{ id: 'c1', code: 'GEL-MEERA', prize: 'Free sprinkle topping', holder: 'Meera Iyer', created: t - DAY, exp: t + 2 * DAY, status: 'pending', reqAt: t - 3600e3 }],
    invoices: [{ id: 'INV-0002', cust: 'Rohan Das', phone: '9800000003', lines: [{ name: 'Mulberry', price: 220, qty: 2 }], total: 440, date: t - 2 * DAY, status: 'Sent' }],
  };
};
let S;
const load = () => { try { S = JSON.parse(localStorage.getItem(KEY)); } catch { S = null; } if (!S || S.v !== 1) { S = seed(); save(); } };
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
const cdText = ms => { if (ms <= 0) return 'Expired'; const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (d ? d + 'd ' : '') + String(h).padStart(2, '0') + 'h ' + String(m).padStart(2, '0') + 'm ' + String(x).padStart(2, '0') + 's'; };
let cleanup = () => {};
let toastT;
const toast = msg => { $('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast'; e.textContent = msg; document.body.appendChild(e); clearTimeout(toastT); toastT = setTimeout(() => e.remove(), 1800); };
const confetti = () => { for (let i = 0; i < 26; i++) { const e = document.createElement('span'); e.className = 'confetti'; e.textContent = ['🍦', '💖', '✨', '🍓', '🍫'][i % 5]; e.style.left = Math.random() * 100 + 'vw'; e.style.animationDelay = Math.random() * .5 + 's'; document.body.appendChild(e); setTimeout(() => e.remove(), 3200); } };
const addCoins = (n, why) => { S.coins += n; save(); const c = $('#coinN'); if (c) c.textContent = S.coins; toast(`+${n} 🪙 ${why || ''}`.trim()); };

/* coupons */
const newCoupon = () => {
  const t = Date.now(), code = 'GEL-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  const c = { id: 'c' + (S.nextCp++), code, prize: PRIZES[Math.floor(Math.random() * PRIZES.length)], holder: 'me', created: t, exp: t + COUPON_DAYS * DAY, status: 'active' };
  S.coupons.unshift(c); save(); return c;
};
const redeem = id => { const c = S.coupons.find(x => x.id === id); if (!c || c.status !== 'active' || c.exp <= Date.now()) return false; c.status = 'pending'; c.reqAt = Date.now(); save(); return true; };
const myCoupons = () => S.coupons.filter(c => c.holder === 'me');
const pendingCount = () => S.coupons.filter(c => c.status === 'pending').length;
const sweepExpired = () => { let ch = false; for (const c of S.coupons) if (c.status === 'active' && c.exp <= Date.now()) { c.status = 'expired'; ch = true; } if (ch) save(); return ch; };
const couponHtml = c => {
  const left = c.exp - Date.now();
  const tag = { active: '', pending: '<span class="tag pending">⏳ Pending approval</span>', approved: '<span class="tag approved">✅ Approved: show this at the counter</span>', rejected: '<span class="tag rejected">Not approved: ask at the counter</span>', expired: '<span class="tag expired">Expired</span>' }[c.status];
  return `<div class="coupon ${c.status === 'pending' ? 'pending' : ''} ${['expired', 'rejected'].includes(c.status) ? 'dead' : ''}" data-cp="${c.id}">
    <div class="row sp"><h3>🎟 ${esc(c.prize)}</h3><span class="code">${esc(c.code)}</span></div>
    ${c.status === 'active' ? `<p class="muted" style="margin:8px 0 0">Valid for 3 days. Time left:</p><div class="cd ${left < 6 * 3600e3 ? 'low' : ''}" data-exp="${c.exp}">${cdText(left)}</div>
      <button class="btn big yellow" data-redeem="${c.id}" style="margin-top:12px">Redeem at the counter</button>
      <p class="note">Tap Redeem and the owner gets a request to approve it.</p>` : `<div style="margin-top:10px">${tag}</div>`}
  </div>`;
};

/* ---------- routing ---------- */
const route = () => (location.hash || '#home').slice(1);
const go = h => { if (location.hash === '#' + h) render(); else location.hash = h; };
window.addEventListener('hashchange', () => render());
window.addEventListener('storage', e => { if (e.key === KEY) { load(); if (/^(coupons|owner)/.test(route())) render(); } });

function render() {
  cleanup(); cleanup = () => {};
  load(); sweepExpired();
  const r = route(), app = $('#app');
  window.scrollTo(0, 0);
  if (r.startsWith('owner')) return renderOwner(app, r);
  const views = { home: vHome, wait: vWait, games: vGames, quiz: vQuiz, slot: vSlot, run: vRun, wheel: vWheel, coupons: vCoupons };
  const v = views[r] || vHome;
  const tab = ['home', 'wait', 'coupons'].includes(r) ? r : (r === 'games' || views[r]) ? 'wait' : 'home';
  const pend = myCoupons().filter(c => c.status === 'active').length;
  app.innerHTML = `<div class="ribbon">DRAFT DEMO · sample menu, prices and people</div>
    <header class="top"><a class="brand" href="#home"><img src="img/mascot-walk.png" alt="">${esc(SHOP.name)}</a><a class="chip" href="#coupons" id="coinChip" aria-label="Your coins">🪙 <span id="coinN">${S.coins}</span> coins</a></header>
    <main id="view"></main>
    <nav class="tabs" aria-label="Pages"><a href="#home" class="${tab === 'home' ? 'on' : ''}"><b>🍦</b>Home</a><a href="#wait" class="${tab === 'wait' ? 'on' : ''}"><b>⏳</b>Waiting?</a><a href="#coupons" class="${tab === 'coupons' ? 'on' : ''}"><b>🎟</b>My coupons${pend ? `<span class="badge">${pend}</span>` : ''}</a></nav>`;
  v($('#view'));
}

/* ---------- customer pages ---------- */
function vHome(el) {
  el.innerHTML = `<img class="banner" src="img/banner.jpg" alt="${esc(SHOP.tagline)}" width="1200" height="400">
    <h1 class="shop" id="shopName">${esc(SHOP.name)}</h1>
    <div class="phone"><a class="btn pink" href="tel:+${SHOP.tel}" id="shopPhone">📞 ${esc(SHOP.phone)}</a></div>
    <div class="mascot-row"><img src="img/mascot-walk.png" alt="Our ice-cream mascot waving"><div class="bubble">Hi! Pick a flavour at the counter. Gelato takes a minute to scoop, so there is a little game for you while you wait.</div></div>
    <h2>Today's flavours</h2>
    <div class="card"><ul class="menu" id="menuList">${S.menu.length ? S.menu.map(m => `<li><span>${esc(m.name)}</span><span class="price">${rs(m.price)}</span></li>`).join('') : '<li>Menu coming soon</li>'}</ul></div>
    <a class="btn big yellow" href="#wait" id="toWait">Waiting for your order? ⏳</a>
    <p class="note">Sample menu and prices for this demo.</p>
    <p class="note"><a href="#owner">Owner login</a></p>`;
}

function vWait(el) {
  el.innerHTML = `<div class="center"><img class="mascot-big" src="img/mascot-sit.png" alt="Mascot sitting happily with hearts and sparkles">
    <h1>Your gelato is on its way</h1><p class="muted">Good things take a moment. Make it fun.</p></div>
    <a class="btn big pink" href="#games" id="tired" style="margin-top:14px;font-size:22px">😩 Tired of waiting?</a>
    <p class="note">Tap to play. Win coins and coupons while you wait.</p>`;
}

function vGames(el) {
  el.innerHTML = `<a class="back" href="#wait">← Back</a><h1>Pick a game</h1><p class="muted">Every game earns coins 🪙 and one can win you a coupon.</p>
    <div class="hub">
      <a class="game" href="#quiz" data-game="quiz"><div class="ic">🧠</div><div><b>Gelato Quiz</b><span>5 questions. 10 coins for each right answer.</span></div></a>
      <a class="game" href="#slot" data-game="slot"><div class="ic">🎰</div><div><b>Lucky Scoops</b><span>1 in 10 spins wins a coupon!</span></div></a>
      <a class="game" href="#run" data-game="run"><div class="ic">🏃</div><div><b>Scoop Run</b><span>Our mascot runs. You jump. Don't click me.</span></div></a>
      <a class="game" href="#wheel" data-game="wheel"><div class="ic">🎡</div><div><b>Spin the Wheel</b><span>Every spin wins coins, up to 50.</span></div></a>
    </div>`;
}

/* --- quiz --- */
function vQuiz(el) {
  const qs = shuffle(QUIZ).slice(0, 5); let i = 0, right = 0;
  const show = () => {
    const q = qs[i];
    const opts = shuffle(q.a.map((t, k) => ({ t, ok: k === q.c })));
    el.innerHTML = `<a class="back" href="#games">← Games</a><div class="row sp small"><b>Question ${i + 1} of ${qs.length}</b><span>${right} right</span></div>
      <div class="prog"><i style="width:${i / qs.length * 100}%"></i></div>
      <h2 class="bigq" id="q">${esc(q.q)}</h2><div class="opts">${opts.map(o => `<button class="opt" data-ok="${o.ok ? 1 : 0}">${esc(o.t)}</button>`).join('')}</div><div id="after"></div>`;
    $$('.opt', el).forEach(b => b.onclick = () => {
      const ok = b.dataset.ok === '1';
      $$('.opt', el).forEach(x => { x.disabled = true; if (x.dataset.ok === '1') x.classList.add('right'); });
      if (!ok) b.classList.add('wrong'); else { right++; addCoins(10, 'Right!'); }
      $('#after').innerHTML = `<div class="fact">${ok ? '🎉 Yes! ' : '🙈 Not quite. '}${esc(q.f)}</div><button class="btn big" id="next">${i + 1 < qs.length ? 'Next question →' : 'See my score'}</button>`;
      $('#next').onclick = () => { i++; i < qs.length ? show() : done(); };
    });
  };
  const done = () => {
    addCoins(5, 'Finished!');
    el.innerHTML = `<div class="center card y"><img class="mascot-big" style="width:48%" src="img/mascot-sit.png" alt=""><h1 id="quizScore">${right} / ${qs.length} right</h1>
      <p>You earned <b>${right * 10 + 5} coins</b> 🪙</p>
      <button class="btn big" id="again">Play again</button><a class="btn big ghost" href="#games">Other games</a></div>`;
    $('#again').onclick = () => vQuiz(el);
  };
  show();
}

/* --- slot machine: 1 in 10 spins wins --- */
const WIN_ODDS = 0.1;
function slotRoll(rand = Math.random) {
  const pick = () => SYMBOLS[Math.floor(rand() * SYMBOLS.length)];
  if (rand() < WIN_ODDS) { const s = pick(); return { win: true, reels: [s, s, s] }; }
  let r; do { r = [pick(), pick(), pick()]; } while (r[0] === r[1] && r[1] === r[2]);
  return { win: false, reels: r };
}
function vSlot(el) {
  let busy = false, timers = [];
  el.innerHTML = `<a class="back" href="#games">← Games</a><h1>Lucky Scoops 🎰</h1><p class="muted">Match three to win a coupon. About 1 spin in 10 wins.</p>
    <div class="slot"><div class="reels" id="reels"><div class="reel">🍦</div><div class="reel">🍓</div><div class="reel">🍫</div></div>
    <button class="btn big yellow" id="spin" style="margin-top:14px">SPIN</button></div>
    <p class="result" id="slotMsg">Good luck!</p><div id="winBox"></div>`;
  const reels = $$('.reel', el);
  $('#spin').onclick = () => {
    if (busy) return; busy = true; $('#spin').disabled = true; $('#winBox').innerHTML = ''; $('#reels').classList.remove('win'); $('#slotMsg').textContent = 'Spinning…';
    const out = slotRoll();
    reels.forEach((r, k) => {
      r.classList.add('spin');
      const iv = setInterval(() => { r.textContent = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]; }, 80);
      timers.push(iv, setTimeout(() => { clearInterval(iv); r.classList.remove('spin'); r.textContent = out.reels[k]; if (k === 2) finish(out); }, 700 + k * 450));
    });
  };
  const finish = out => {
    busy = false; $('#spin').disabled = false;
    if (!out.win) { $('#slotMsg').textContent = 'So close! +2 coins for trying.'; addCoins(2, 'Nice try'); return; }
    $('#reels').classList.add('win'); confetti();
    const c = newCoupon(); addCoins(50, 'Jackpot!');
    $('#slotMsg').textContent = '🎉 You won a coupon!';
    $('#winBox').innerHTML = `<div id="winCoupon">${couponHtml(c)}</div>
      <div class="insta" id="insta"><h3>📸 Share the joy</h3><p style="margin:6px 0 10px">Take a photo of your gelato and tag <b>${esc(SHOP.handle)}</b> on Instagram. We love seeing your smile.</p>
      <label class="btn pink sm" style="cursor:pointer">📷 Take a photo<input type="file" accept="image/*" capture="environment" id="photo" hidden></label>
      <a class="btn ghost sm" href="https://www.instagram.com/" target="_blank" rel="noopener">Open Instagram</a><div id="prev"></div>
      <p class="note" style="margin-bottom:0">Just a nudge. The photo stays on your phone and nothing is posted for you.</p></div>`;
    wireCoupons($('#winBox'));
    $('#photo').onchange = e => { const f = e.target.files[0]; if (f) $('#prev').innerHTML = `<img class="prev" alt="Your photo" src="${URL.createObjectURL(f)}"><p class="note">Looks great! Now post it and tag ${esc(SHOP.handle)} 💖</p>`; };
  };
  cleanup = () => timers.forEach(t => { clearInterval(t); clearTimeout(t); });
}

/* --- Scoop Run (dino-style runner) --- */
function vRun(el) {
  el.innerHTML = `<a class="back" href="#games">← Games</a><h1>Scoop Run 🏃</h1><p class="muted">Tap the screen or press Space to jump over the ice cubes.</p>
    <div class="cv-wrap"><canvas id="cv" width="720" height="440" aria-label="Scoop Run game"></canvas>
    <div class="overlay" id="ovl"><div id="ovlMsg"><b style="font-size:19px">Whatever you do…</b></div><button class="btn" id="dont">Don't click me</button></div></div>
    <p class="result" id="runMsg"></p>`;
  const cv = $('#cv'), ctx = cv.getContext('2d'), W = 360, H = 220, GY = 180;
  ctx.scale(2, 2);
  const img = new Image(); img.src = 'img/mascot-walk.png';
  const MW = 40, MH = 54;
  let st = null, raf = 0, last = 0;
  const reset = () => ({ mode: 'run', y: 0, vy: 0, obs: [], speed: 200, score: 0, t: 0, next: W + 240, clouds: [{ x: 60, y: 40 }, { x: 240, y: 70 }, { x: 400, y: 30 }] });
  const jump = () => { if (st && st.mode === 'run' && st.y === 0) st.vy = 640; };
  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const s = st || { y: 0, obs: [], clouds: [{ x: 60, y: 40 }, { x: 240, y: 70 }], score: 0, t: 0, mode: 'idle' };
    ctx.fillStyle = '#FBD3DD'; s.clouds.forEach(c => { ctx.beginPath(); ctx.ellipse(c.x, c.y, 26, 11, 0, 0, 7); ctx.ellipse(c.x + 16, c.y - 6, 16, 10, 0, 0, 7); ctx.fill(); });
    ctx.strokeStyle = '#4A2412'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, GY + 2); ctx.lineTo(W, GY + 2); ctx.stroke();
    ctx.fillStyle = '#F6A9BC'; for (let x = -((s.t * s.speed || 0) % 24); x < W; x += 24) ctx.fillRect(x, GY + 10, 10, 3);
    ctx.font = '28px serif'; ctx.textBaseline = 'alphabetic'; s.obs.forEach(o => { for (let k = 0; k < o.n; k++) ctx.fillText('🧊', o.x + k * 24, GY + 1); });
    ctx.save(); const bob = s.mode === 'run' && s.y === 0 ? Math.sin(s.t * 16) * 0.07 : (s.mode === 'run' ? -0.1 : 0);
    ctx.translate(46 + MW / 2, GY - s.y - MH / 2); ctx.rotate(bob);
    if (img.complete && img.naturalWidth) ctx.drawImage(img, -MW / 2, -MH / 2, MW, MH); else { ctx.font = '40px serif'; ctx.fillText('🍦', -20, 14); }
    ctx.restore();
    ctx.fillStyle = '#4A2412'; ctx.font = '800 15px ui-rounded,system-ui,sans-serif'; ctx.textAlign = 'right'; ctx.fillText(Math.floor(s.score) + ' m', W - 10, 22);
    ctx.textAlign = 'left'; ctx.fillText('Best ' + Math.floor(S.best.run) + ' m', 10, 22);
  };
  const over = () => {
    st.mode = 'over';
    const sc = Math.floor(st.score), coins = Math.max(1, Math.min(50, Math.floor(sc / 10)));
    if (sc > S.best.run) { S.best.run = sc; save(); }
    addCoins(coins, 'Run done');
    $('#ovl').hidden = false;
    $('#ovlMsg').innerHTML = `<img src="img/mascot-sit.png" alt="" style="width:70px;margin:0 auto"><b style="font-size:19px">Brain freeze! ${sc} m</b><div id="runCoins">+${coins} coins 🪙</div>`;
    $('#dont').textContent = 'Run again?'; $('#runMsg').textContent = '';
  };
  const loop = ts => {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
    if (st && st.mode === 'run') {
      st.t += dt; st.speed = Math.min(420, 200 + st.score * 0.6); st.score += st.speed * dt / 20;
      st.vy -= 1900 * dt; st.y = Math.max(0, st.y + st.vy * dt); if (st.y === 0 && st.vy < 0) st.vy = 0;
      st.obs.forEach(o => o.x -= st.speed * dt); st.obs = st.obs.filter(o => o.x > -80);
      st.clouds.forEach(c => { c.x -= st.speed * dt * 0.2; if (c.x < -50) c.x = W + 30; });
      st.next -= st.speed * dt;
      if (st.next <= 0) { st.obs.push({ x: W + 10, n: Math.random() < 0.3 ? 2 : 1 }); st.next = st.speed * (0.95 + Math.random() * 0.8) + 110; }
      for (const o of st.obs) { const ox = o.x + 4, ow = o.n * 24 - 8; if (46 + 7 < ox + ow && 46 + MW - 7 > ox && st.y < 24) { over(); break; } }
    }
    draw(); raf = requestAnimationFrame(loop);
  };
  const start = () => { st = reset(); $('#ovl').hidden = true; $('#runMsg').textContent = ''; };
  $('#dont').onclick = start;
  cv.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
  const key = e => { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); } };
  window.addEventListener('keydown', key);
  window.__gelatoRun = { get: () => st, jump };
  raf = requestAnimationFrame(loop);
  cleanup = () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); delete window.__gelatoRun; };
}

/* --- wheel --- */
function vWheel(el) {
  const n = WHEEL.length, a = 360 / n, R = 96, pt = (deg, r) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)];
  const cols = ['#F6A9BC', '#FFD96B', '#FFF6DD', '#FBD3DD'];
  const segs = WHEEL.map((v, i) => { const [x1, y1] = pt(i * a - a / 2, R), [x2, y2] = pt(i * a + a / 2, R);
    return `<path d="M0 0L${x1.toFixed(2)} ${y1.toFixed(2)}A${R} ${R} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}Z" fill="${cols[i % 4]}" stroke="#4A2412" stroke-width="2"/>
    <text transform="rotate(${i * a}) translate(0 -66)" text-anchor="middle" dominant-baseline="middle" font-size="17" font-weight="800" fill="#4A2412">${v}</text>`; }).join('');
  el.innerHTML = `<a class="back" href="#games">← Games</a><h1>Spin the Wheel 🎡</h1><p class="muted">Every spin wins coins. Every slice is equally likely.</p>
    <div class="wheel-wrap"><div class="pointer">▼</div><svg viewBox="-102 -102 204 204" role="img" aria-label="Prize wheel"><g id="wheel">${segs}<circle r="14" fill="#4A2412"/><text y="1" text-anchor="middle" dominant-baseline="middle" font-size="14">🍦</text></g></svg></div>
    <p class="result" id="wheelMsg">Ready?</p><button class="btn big pink" id="wspin">SPIN</button>`;
  let rot = 0, busy = false, tm;
  $('#wspin').onclick = () => {
    if (busy) return; busy = true; $('#wspin').disabled = true; $('#wheelMsg').textContent = 'Round and round…';
    const idx = Math.floor(Math.random() * n), jitter = (Math.random() - .5) * a * 0.6;
    rot = rot - (rot % 360) + 360 * 5 + (360 - idx * a) + jitter;
    $('#wheel').style.transform = `rotate(${rot}deg)`;
    const ms = matchMedia('(prefers-reduced-motion:reduce)').matches ? 500 : 3700;
    tm = setTimeout(() => { busy = false; $('#wspin').disabled = false; $('#wheelMsg').textContent = `You won ${WHEEL[idx]} coins! 🎉`; addCoins(WHEEL[idx], 'Wheel'); if (WHEEL[idx] >= 50) confetti(); }, ms);
  };
  cleanup = () => clearTimeout(tm);
}

/* --- coupons page --- */
function vCoupons(el) {
  const list = myCoupons();
  el.innerHTML = `<h1>My coupons 🎟</h1><p class="muted">Coupons last 3 days. Redeem one and the shop owner approves it.</p>
    <div id="cpList">${list.length ? list.map(couponHtml).join('') : '<div class="empty card">No coupons yet.<br>Win one on <a href="#slot">Lucky Scoops</a>!</div>'}</div>`;
  wireCoupons(el);
}
function wireCoupons(root) {
  $$('[data-redeem]', root).forEach(b => b.onclick = () => {
    if (!redeem(b.dataset.redeem)) return toast('This coupon has expired');
    const box = b.closest('.coupon'), c = S.coupons.find(x => x.id === b.dataset.redeem);
    box.outerHTML = couponHtml(c); toast('Sent to the owner 👍'); render_badge();
  });
}
const render_badge = () => { const n = myCoupons().filter(c => c.status === 'active').length; const a = $('.tabs a[href="#coupons"]'); if (!a) return; $('.badge', a)?.remove(); if (n) a.insertAdjacentHTML('beforeend', `<span class="badge">${n}</span>`); };

/* live countdown ticker (also expires coupons on screen) */
setInterval(() => {
  const els = $$('.cd'); if (!els.length) return;
  let expired = false;
  els.forEach(e => { const ms = +e.dataset.exp - Date.now(); e.textContent = cdText(ms); e.classList.toggle('low', ms < 6 * 3600e3); if (ms <= 0) expired = true; });
  if (expired) { sweepExpired(); if (route() === 'coupons') render(); }
}, 1000);

/* ---------- owner ---------- */
let pinBuf = '', inv = null, menuSure = null;
const isOwner = () => sessionStorage.getItem(OWNER_KEY) === '1';
function renderOwner(app, r) {
  if (!isOwner()) return renderPin(app);
  const tab = r.split('/')[1] || 'requests', pend = pendingCount();
  app.innerHTML = `<div class="ribbon">DRAFT DEMO · fake customers and prices</div>
    <div class="otop"><b>🔒 Owner area</b><span><a href="#home" id="oHome">Customer view</a> · <a href="#" id="oOut">Log out</a></span></div>
    <main id="view"></main>
    <nav class="tabs" aria-label="Owner pages"><a href="#owner/requests" class="${tab === 'requests' ? 'on' : ''}"><b>✅</b>Requests${pend ? `<span class="badge" id="pendBadge">${pend}</span>` : ''}</a><a href="#owner/invoices" class="${tab === 'invoices' ? 'on' : ''}"><b>🧾</b>Invoices</a><a href="#owner/menu" class="${tab === 'menu' ? 'on' : ''}"><b>🍨</b>Menu</a></nav>`;
  $('#oOut').onclick = e => { e.preventDefault(); sessionStorage.removeItem(OWNER_KEY); inv = null; location.hash = '#home'; };
  ({ requests: oRequests, invoices: oInvoices, menu: oMenu }[tab] || oRequests)($('#view'));
}
function renderPin(app) {
  pinBuf = '';
  app.innerHTML = `<div class="ribbon">DRAFT DEMO</div><header class="top"><a class="brand" href="#home">← Customer view</a></header>
    <main class="center"><img class="mascot-big" style="width:34%" src="img/mascot-walk.png" alt=""><h1>Owner area</h1><p class="muted">Enter your 4-digit PIN.</p>
    <div class="pin" id="pin"><i></i><i></i><i></i><i></i></div><div class="keys" id="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button data-k="${k}" aria-label="${k === '⌫' ? 'Delete' : k}">${k}</button>`).join('')}</div>
    <p class="err" id="pinErr"></p><p class="note">Demo PIN: ${PIN}</p></main>`;
  const upd = () => $$('#pin i').forEach((d, i) => d.classList.toggle('f', i < pinBuf.length));
  const press = k => {
    if (k === '⌫') pinBuf = pinBuf.slice(0, -1); else if (pinBuf.length < 4) pinBuf += k;
    upd();
    if (pinBuf.length === 4) {
      if (pinBuf === PIN) { sessionStorage.setItem(OWNER_KEY, '1'); location.hash = '#owner/requests'; render(); }
      else { $('#pinErr').textContent = 'Wrong PIN. Try again.'; const p = $('#pin'); p.classList.add('shake'); setTimeout(() => { p.classList.remove('shake'); pinBuf = ''; upd(); }, 400); }
    }
  };
  $$('#keys button').forEach(b => b.onclick = () => press(b.dataset.k));
  const kd = e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); };
  window.addEventListener('keydown', kd); cleanup = () => window.removeEventListener('keydown', kd);
}

function oRequests(el) {
  const pend = S.coupons.filter(c => c.status === 'pending').sort((a, b) => a.reqAt - b.reqAt), done = S.coupons.filter(c => ['approved', 'rejected'].includes(c.status)).sort((a, b) => b.reqAt - a.reqAt);
  const who = c => c.holder === 'me' ? 'Demo guest · 98000 00099' : c.holder;
  el.innerHTML = `<h1>Offer requests</h1><p class="muted">Customers who tapped Redeem. Approve only if the coupon is real.</p>
    <div id="queue">${pend.length ? pend.map(c => `<div class="card" data-req="${c.id}"><div class="row sp"><h3>🎟 ${esc(c.prize)}</h3><span class="code">${esc(c.code)}</span></div>
      <p class="muted" style="margin:6px 0 12px">${esc(who(c))} · asked ${fmtDate(c.reqAt)} · coupon ends ${fmtDate(c.exp)}</p>
      <div class="row"><button class="btn ok grow" data-act="approved" data-id="${c.id}">✔ Accept</button><button class="btn no grow" data-act="rejected" data-id="${c.id}">✖ Reject</button></div></div>`).join('') : '<div class="empty card">No requests waiting. 🎉</div>'}</div>
    ${done.length ? `<h2>Earlier</h2>${done.map(c => `<div class="card"><div class="row sp"><b>${esc(c.prize)}</b><span class="tag ${c.status}">${c.status === 'approved' ? 'Accepted' : 'Rejected'}</span></div><div class="muted">${esc(who(c))} · ${esc(c.code)}</div></div>`).join('')}` : ''}`;
  $$('[data-act]', el).forEach(b => b.onclick = () => { const c = S.coupons.find(x => x.id === b.dataset.id); c.status = b.dataset.act; save(); toast(c.status === 'approved' ? 'Accepted ✅' : 'Rejected'); render(); });
}

/* invoices */
const invTotal = d => d.lines.reduce((s, l) => s + (+l.price || 0) * (+l.qty || 0), 0);
const newDraft = () => ({ id: null, cust: '', phone: '', lines: [] });
function invoiceText(i) {
  return `*${SHOP.name}*\nInvoice ${i.id}\nDate: ${fmtDate(i.date)}\nCustomer: ${i.cust}\n\n${i.lines.map(l => `${l.qty} × ${l.name} — ${rs(l.price * l.qty)}`).join('\n')}\n\n*Total: ${rs(i.total)}*\n\nThank you! ${SHOP.tagline}\n${SHOP.phone}`;
}
const waUrl = i => `https://wa.me/${waNumber(i.phone)}?text=${encodeURIComponent(invoiceText(i))}`;
function saveInvoice(d, status) {
  const lines = d.lines.filter(l => l.name.trim() && +l.price >= 0 && +l.qty > 0).map(l => ({ name: l.name.trim(), price: +l.price, qty: +l.qty }));
  if (!d.cust.trim()) return { err: 'Add a customer name or number.' };
  if (!lines.length) return { err: 'Add at least one item.' };
  if (digits(d.phone).length < 10) return { err: 'Add the customer\'s 10-digit WhatsApp number.' };
  const rec = { id: d.id || 'INV-' + String(S.nextInv++).padStart(4, '0'), cust: d.cust.trim(), phone: digits(d.phone).slice(-10), lines, total: 0, date: Date.now(), status };
  rec.total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const k = S.invoices.findIndex(x => x.id === rec.id);
  if (k >= 0) { rec.date = S.invoices[k].date; if (status === 'Draft' && S.invoices[k].status === 'Sent') rec.status = 'Sent'; S.invoices[k] = rec; } else S.invoices.unshift(rec);
  if (!S.customers.some(c => digits(c.phone) === rec.phone)) S.customers.push({ name: /^\d+$/.test(rec.cust) ? 'Customer ' + rec.phone.slice(-4) : rec.cust, phone: rec.phone });
  save(); return { rec };
}
function matchCustomer(q) {
  const t = q.trim().toLowerCase(), d = digits(q); if (!t) return null;
  return S.customers.find(c => c.name.toLowerCase() === t) || (d.length >= 4 && S.customers.find(c => digits(c.phone).endsWith(d))) || S.customers.find(c => c.name.toLowerCase().includes(t)) || null;
}
function oInvoices(el) {
  if (!inv) { const list = S.invoices; el.innerHTML = `<h1>Invoices</h1><button class="btn big" id="newInv">➕ New invoice</button>
    <h2>Sent and saved</h2><div id="invList">${list.length ? list.map(i => `<div class="card invc" data-inv="${i.id}"><div class="row sp"><span class="id">${i.id}</span><span class="tag ${i.status === 'Sent' ? 'approved' : ''}">${i.status}</span></div>
      <div>${esc(i.cust)} · ${fmtPhone(i.phone)}</div><div class="muted">${i.lines.map(l => `${l.qty}× ${esc(l.name)}`).join(', ')}</div>
      <div class="row sp" style="margin-top:10px"><b style="font-size:19px">${rs(i.total)}</b><span class="row"><button class="btn sm yellow" data-edit="${i.id}">Edit</button><button class="btn sm ok" data-send="${i.id}">WhatsApp</button></span></div></div>`).join('') : '<div class="empty card">No invoices yet.</div>'}</div>`;
    $('#newInv').onclick = () => { inv = newDraft(); render(); };
    $$('[data-edit]', el).forEach(b => b.onclick = () => { const i = S.invoices.find(x => x.id === b.dataset.edit); inv = { id: i.id, cust: i.cust, phone: i.phone, lines: i.lines.map(l => ({ ...l })) }; render(); });
    $$('[data-send]', el).forEach(b => b.onclick = () => { const i = S.invoices.find(x => x.id === b.dataset.send); i.status = 'Sent'; save(); window.open(waUrl(i), '_blank'); render(); });
    return;
  }
  const d = inv;
  el.innerHTML = `<a class="back" href="#" id="cancelInv">← All invoices</a><h1>${d.id ? 'Edit ' + d.id : 'New invoice'}</h1>
    <label class="f" for="iCust">Customer (name or number)</label><input id="iCust" list="custList" autocomplete="off" placeholder="e.g. Aarav or 9800000001" value="${esc(d.cust)}">
    <datalist id="custList">${S.customers.map(c => `<option value="${esc(c.name)}">${fmtPhone(c.phone)}</option><option value="${esc(c.phone)}">${esc(c.name)}</option>`).join('')}</datalist>
    <label class="f" for="iPhone">WhatsApp number</label><input id="iPhone" inputmode="tel" placeholder="10-digit number" value="${esc(d.phone)}"><div class="muted small" id="matched"></div>
    <label class="f">Items</label><div id="lines">${d.lines.map((l, k) => `<div class="line" data-k="${k}"><input data-f="name" aria-label="Item name" value="${esc(l.name)}"><input data-f="price" aria-label="Price" inputmode="decimal" value="${l.price}"><input data-f="qty" aria-label="Quantity" inputmode="numeric" value="${l.qty}"><button class="x" data-del="${k}" aria-label="Remove item">✕</button></div>`).join('') || '<p class="muted">Tap a flavour below to add it.</p>'}</div>
    <div class="row" style="flex-wrap:wrap;margin:8px 0">${S.menu.map(m => `<button class="btn sm yellow" data-add="${m.id}">+ ${esc(m.name)}</button>`).join('')}<button class="btn sm ghost" id="addCustom">+ Other item</button></div>
    <div class="total"><span>Total</span><span id="invTotal">${rs(invTotal(d))}</span></div><div class="err" id="invErr"></div>
    <div class="row" style="margin-top:10px"><button class="btn grow" id="saveInv">Save</button><button class="btn ok grow" id="sendInv">Send on WhatsApp</button></div>`;
  const upTotal = () => { $('#invTotal').textContent = rs(invTotal(d)); };
  $('#cancelInv').onclick = e => { e.preventDefault(); inv = null; render(); };
  $('#iCust').oninput = e => { d.cust = e.target.value; const m = matchCustomer(d.cust); if (m) { d.phone = m.phone; $('#iPhone').value = m.phone; $('#matched').textContent = `Found: ${m.name} · ${fmtPhone(m.phone)}`; } else { $('#matched').textContent = digits(d.cust).length >= 10 ? 'New customer number' : ''; if (digits(d.cust).length >= 10) { d.phone = digits(d.cust).slice(-10); $('#iPhone').value = d.phone; } } };
  $('#iPhone').oninput = e => { d.phone = e.target.value; };
  $$('.line input', el).forEach(i => i.oninput = e => { const row = e.target.closest('.line'); d.lines[+row.dataset.k][e.target.dataset.f] = e.target.value; upTotal(); });
  $$('[data-del]', el).forEach(b => b.onclick = () => { d.lines.splice(+b.dataset.del, 1); render(); });
  $$('[data-add]', el).forEach(b => b.onclick = () => { const m = S.menu.find(x => x.id === b.dataset.add), ex = d.lines.find(l => l.name === m.name && +l.price === m.price); if (ex) ex.qty = (+ex.qty || 0) + 1; else d.lines.push({ name: m.name, price: m.price, qty: 1 }); render(); });
  $('#addCustom').onclick = () => { d.lines.push({ name: '', price: 0, qty: 1 }); render(); };
  const doSave = status => { const r = saveInvoice(d, status); if (r.err) { $('#invErr').textContent = r.err; return null; } return r.rec; };
  $('#saveInv').onclick = () => { if (doSave('Draft')) { toast('Saved ✅'); inv = null; render(); } };
  $('#sendInv').onclick = () => { const rec = doSave('Sent'); if (rec) { window.open(waUrl(rec), '_blank'); toast('Opening WhatsApp…'); inv = null; render(); } };
}

/* menu editor */
function oMenu(el) {
  el.innerHTML = `<h1>Menu</h1><p class="muted">Change a name or price and it saves by itself. Customers see it at once.</p>
    <div class="card" id="menuEd">${S.menu.length ? S.menu.map(m => `<div class="mrow" data-id="${m.id}"><input data-f="name" aria-label="Flavour name" value="${esc(m.name)}"><input data-f="price" aria-label="Price" inputmode="numeric" value="${m.price}"><button class="btn sm ${menuSure === m.id ? 'no' : 'ghost'}" data-del="${m.id}" style="${menuSure === m.id ? '' : 'border-color:var(--bad);color:var(--bad)'}">${menuSure === m.id ? 'Sure?' : 'Delete'}</button></div>`).join('') : '<p class="muted">The menu is empty. Add your first flavour below.</p>'}</div>
    <div class="card y"><h3>Add a flavour</h3><label class="f" for="nName">Name</label><input id="nName" placeholder="e.g. Pistachio"><label class="f" for="nPrice">Price (₹)</label><input id="nPrice" inputmode="numeric" placeholder="e.g. 240">
    <div class="err" id="menuErr"></div><button class="btn big" id="addItem">➕ Add to menu</button></div>
    <p class="note"><a href="#" id="resetDemo">Reset all demo data</a></p>`;
  $$('#menuEd input', el).forEach(i => i.onchange = e => { const m = S.menu.find(x => x.id === e.target.closest('.mrow').dataset.id), f = e.target.dataset.f; if (f === 'name') { if (e.target.value.trim()) m.name = e.target.value.trim(); else e.target.value = m.name; } else { const p = +e.target.value; if (p >= 0 && e.target.value !== '') m.price = p; else e.target.value = m.price; } save(); toast('Saved ✅'); });
  $$('[data-del]', el).forEach(b => b.onclick = () => { if (menuSure === b.dataset.del) { S.menu = S.menu.filter(x => x.id !== b.dataset.del); menuSure = null; save(); toast('Deleted'); } else menuSure = b.dataset.del; render(); });
  $('#addItem').onclick = () => { const n = $('#nName').value.trim(), p = +$('#nPrice').value; if (!n) return $('#menuErr').textContent = 'Type a flavour name.'; if (!(p > 0)) return $('#menuErr').textContent = 'Type a price above 0.'; S.menu.push({ id: 'm' + (S.nextId++), name: n, price: p }); save(); toast('Added 🍨'); menuSure = null; render(); };
  $('#resetDemo').onclick = e => { e.preventDefault(); localStorage.removeItem(KEY); sessionStorage.removeItem(OWNER_KEY); inv = null; menuSure = null; location.hash = '#home'; render(); };
}

window.__gelato = { slotRoll, WIN_ODDS, get state() { return S; }, WHEEL };
load(); render();
})();

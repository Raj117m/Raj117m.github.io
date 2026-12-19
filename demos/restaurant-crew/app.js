(() => {
'use strict';
const S0 = window.SEED;
const K = 'rcd1_'; // own storage prefix on the shared demo origin
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(K + k)); return v ?? d; } catch { return d; } };
const clone = o => JSON.parse(JSON.stringify(o));
const now = () => Date.now();
const H = 3600e3;

/* ---------- state ---------- */
function seedProg() {
  const p = {};
  S0.staff.forEach(st => { p[st.id] = {}; (S0.done[st.id] || []).forEach(lid => {
    const l = S0.lessons.find(x => x.id === lid); p[st.id][lid] = { s: l.steps.map(() => true), q: true };
  }); });
  return p;
}
function seedLog() {
  const t = now();
  return [
    { t: t - 26 * H, type: 'earn', cust: 'c3', bill: 'A1009', amt: 2180, n: 109 },
    { t: t - 25 * H, type: 'effort', cust: 'c3', act: 'post', n: 40 },
    { t: t - 22 * H, type: 'use', cust: 'c5', bill: 'A1011', amt: 960, n: 120, offer: 'Free dessert', rs: 0 },
    { t: t - 3 * H, type: 'earn', cust: 'c1', bill: 'A1018', amt: 1240, n: 62 },
    { t: t - 2.6 * H, type: 'effort', cust: 'c1', act: 'greview', n: 25 },
    { t: t - 1.8 * H, type: 'use', cust: 'c2', bill: 'A1019', amt: 840, n: 60, offer: 'Free masala chaas', rs: 0 },
    { t: t - 1.1 * H, type: 'refused', cust: 'c4', bill: 'A1018', why: 'Bill A1018 already earned coins' },
    { t: t - .4 * H, type: 'earn', cust: 'c4', bill: 'A1021', amt: 900, n: 45 }
  ];
}
const D = {
  lessons: load('lessons', clone(S0.lessons)),
  prog: load('prog', seedProg()),
  customers: load('customers', clone(S0.customers)),
  log: load('log', seedLog()),
  me: load('me', 's5'),
  cust: load('cust', 'c1'),
  mod: load('mod', 'open')
};
const save = (...keys) => keys.forEach(k => localStorage.setItem(K + k, JSON.stringify(D[k])));
['lessons', 'prog', 'customers', 'log'].forEach(k => localStorage.getItem(K + k) || save(k));

/* ---------- helpers ---------- */
const MODS = S0.modules;
const modOf = id => MODS.find(m => m.id === id);
const lessonsIn = mid => D.lessons.filter(l => l.mod === mid);
const pr = (sid, lid) => (D.prog[sid] ||= {})[lid] ||= { s: [], q: false };
function lessonDone(sid, l) {
  const p = (D.prog[sid] || {})[l.id]; if (!p) return false;
  return l.steps.every((_, i) => p.s[i]) && (!l.quiz || p.q);
}
function lessonParts(sid, l) {
  const p = (D.prog[sid] || {})[l.id] || { s: [], q: false };
  const total = l.steps.length + (l.quiz ? 1 : 0);
  const got = l.steps.filter((_, i) => p.s[i]).length + (l.quiz && p.q ? 1 : 0);
  return { got, total };
}
function modPct(sid, mid) {
  const ls = lessonsIn(mid); if (!ls.length) return 0;
  return Math.round(ls.filter(l => lessonDone(sid, l)).length / ls.length * 100);
}
function allPct(sid) {
  if (!D.lessons.length) return 0;
  return Math.round(D.lessons.filter(l => lessonDone(sid, l)).length / D.lessons.length * 100);
}
function xp(sid) {
  let x = 0; D.lessons.forEach(l => { const p = (D.prog[sid] || {})[l.id]; if (!p) return;
    x += l.steps.filter((_, i) => p.s[i]).length * 10 + (l.quiz && p.q ? 20 : 0); });
  return x;
}
const digits = s => String(s || '').replace(/\D/g, '');
const fmtMob = d => d.length === 10 ? d.slice(0, 5) + ' ' + d.slice(5) : d;
const custByMob = m => { const d = digits(m); return d.length === 10 ? D.customers.find(c => digits(c.mobile) === d) : null; };
const cust = id => D.customers.find(c => c.id === id);
const initials = n => n.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const levelOf = life => { let lv = S0.levels[0]; S0.levels.forEach(l => { if (life >= l.at) lv = l; }); return lv; };
const nextLevel = life => S0.levels.find(l => l.at > life);
const coinsFor = amt => Math.floor(amt / 100 * S0.earnRate);
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const fmtT = t => { const d = new Date(t); return (sameDay(t, now()) ? 'Today ' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' ') + d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); };
const effortOf = id => S0.effort.find(e => e.id === id);
const billKey = b => String(b || '').toUpperCase().replace(/[^A-Z0-9-]/g, '');
const earnedBills = () => new Set(D.log.filter(e => e.type === 'earn').map(e => e.bill));
const usedBills = () => new Set(D.log.filter(e => e.type === 'use').map(e => e.bill));
const discountRs = (o, amt) => {
  let rs = o.kind === 'off' ? o.rs : o.kind === 'pct' ? Math.round(amt * o.pct / 100) : 0;
  return Math.min(rs, Math.floor(amt * S0.capPct / 100));
};
const ring = (p, cls = '', c = '') => `<div class="ring ${cls}" style="--p:${p}${c ? ';--c:' + c : ''}"><span>${p}%</span></div>`;

let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
function vib(p) { try { navigator.vibrate && navigator.vibrate(p); } catch {} }
let lastFocus;
function openSheet(html) {
  lastFocus = document.activeElement;
  const s = $('#sheet'); s.innerHTML = `<button class="x" type="button" data-act="close" aria-label="Close">×</button>` + html;
  s.hidden = false; $('#sheetBg').hidden = false;
  setTimeout(() => (s.querySelector('input,select,textarea,.btn:not(:disabled)') || s.querySelector('.x')).focus(), 60);
}
function closeSheet() { $('#sheet').hidden = true; $('#sheetBg').hidden = true; $('#sheet').innerHTML = ''; lastFocus && lastFocus.focus && lastFocus.focus(); }
function flyCoins(from, n = 7) {
  const r = from.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const c = document.createElement('span'); c.className = 'coin sm fly'; c.textContent = '₹';
    c.style.left = r.left + r.width / 2 - 10 + 'px'; c.style.top = r.top + 'px';
    c.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px'); c.style.setProperty('--dy', -(80 + Math.random() * 120) + 'px');
    c.style.animationDelay = i * 45 + 'ms'; document.body.appendChild(c); setTimeout(() => c.remove(), 1300);
  }
}
function countUp(el, to) {
  const from = +el.dataset.from || 0; if (from === to || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = to; return; }
  const t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}

/* ---------- routing ---------- */
const TABS = ['learn', 'team', 'counter', 'wallet'];
let tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'learn';
let A = 'data-in';           // entrance animation only on a fresh tab
let openLesson = null;
function go(t) { tab = t; A = 'data-in'; history.replaceState(null, '', '#' + t); render(); window.scrollTo({ top: 0 }); $('#view').focus({ preventScroll: true }); }
function render() {
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  $('#view').innerHTML = ({ learn: vLearn, team: vTeam, counter: vCounter, wallet: vWallet })[tab]();
  A = '';
  after();
}
function after() {
  document.querySelectorAll('.chips [aria-pressed="true"]').forEach(c => { const p = c.parentElement; p.scrollLeft = c.offsetLeft - p.offsetLeft - (p.clientWidth - c.offsetWidth) / 2; });
  if (tab === 'wallet') { const n = $('#bal'); if (n) countUp(n, +n.dataset.to); }
  if (tab === 'counter') { billPreview(); whoCard('use'); }
}

/* ---------- LEARN (staff) ---------- */
function vLearn() {
  const me = S0.staff.find(s => s.id === D.me) || S0.staff[0];
  const p = allPct(me.id), doneN = D.lessons.filter(l => lessonDone(me.id, l)).length;
  const badges = MODS.filter(m => lessonsIn(m.id).length && modPct(me.id, m.id) === 100);
  const mod = modOf(D.mod) || MODS[0];
  const ls = lessonsIn(mod.id);
  return `
  <div class="hero" ${A}><div><div class="eyebrow">Training</div><h1>What every shift needs to know</h1><p>Short lessons, step by step. Tick each step, answer one question, and the lesson is done.</p></div></div>
  <div class="chips" role="group" aria-label="Who is training" ${A}>${S0.staff.map(s => `<button type="button" class="chip" data-act="me" data-id="${s.id}" aria-pressed="${s.id === me.id}"><span class="av">${initials(s.name)}</span>${esc(s.name)}</button>`).join('')}</div>
  <div class="grid2" style="margin-top:8px">
    <div class="stack">
      <div class="card me" ${A}>${ring(p, 'big')}<div><h2>${esc(me.name)}</h2><small>${esc(me.role)}</small>
        <div class="stats"><div><b>${doneN}/${D.lessons.length}</b><span>lessons</span></div><div><b>${xp(me.id)}</b><span>points</span></div><div><b>${badges.length}</b><span>badges</span></div></div></div></div>
      ${p === 100 ? `<div class="card ready" ${A}><h3>Ready for the floor ✦</h3><p style="margin:6px 0 0">${esc(me.name)} has finished every lesson. The manager sees this on the team board.</p></div>` : ''}
      <div class="card" ${A}><div class="spread"><b>Badges</b><small>Finish a whole topic to earn one</small></div>
        <div class="badge-row" style="margin-top:10px">${MODS.map(m => `<span class="badge ${badges.includes(m) ? 'on' : ''}">${m.icon} ${m.name}</span>`).join('')}</div></div>
      <div class="mods" ${A}>${MODS.map(m => { const n = lessonsIn(m.id); const dn = n.filter(l => lessonDone(me.id, l)).length; return `
        <button type="button" class="mod" data-act="mod" data-id="${m.id}" aria-pressed="${m.id === mod.id}">${ring(modPct(me.id, m.id), '', m.tint)}<div><b>${m.name}</b><small>${dn}/${n.length} lessons</small></div></button>`; }).join('')}</div>
    </div>
    <div class="stack">
      <div class="spread" ${A}><h2>${mod.icon} ${mod.name}</h2><small>${ls.length} lessons</small></div>
      <div class="lessons">${ls.length ? ls.map(l => lessonCard(me.id, l)).join('') : '<div class="card mute">No lessons here yet. The manager can add one.</div>'}</div>
    </div>
  </div>`;
}
function lessonCard(sid, l) {
  const p = (D.prog[sid] || {})[l.id] || { s: [], q: false };
  const done = lessonDone(sid, l), { got, total } = lessonParts(sid, l), open = openLesson === l.id;
  return `<div class="lesson ${open ? 'open' : ''}" ${A}>
    <button type="button" data-act="lesson" data-id="${l.id}" aria-expanded="${open}"><span class="tick ${done ? 'on' : ''}">${done ? '✓' : ''}</span>
      <span class="t"><b>${esc(l.title)}</b><small>${l.mins} min · ${got}/${total} done</small></span><span aria-hidden="true">${open ? '−' : '+'}</span></button>
    <div class="body">
      ${l.steps.map((s, i) => `<label class="step ${p.s[i] ? 'done' : ''}"><input type="checkbox" data-act="step" data-id="${l.id}" data-i="${i}" ${p.s[i] ? 'checked' : ''}><span><b>${i + 1}.</b> ${esc(s)}</span></label>`).join('')}
      ${l.quiz ? `<div class="quiz"><p>${esc(l.quiz.q)}</p>${l.quiz.a.map((a, i) => `<button type="button" class="opt ${p.q && i === l.quiz.c ? 'right' : ''}" data-act="ans" data-id="${l.id}" data-i="${i}" ${p.q ? 'disabled' : ''}>${esc(a)}</button>`).join('')}
        ${p.q ? '<p class="msg good" style="margin-top:8px">Correct · +20 points</p>' : ''}</div>` : ''}
    </div></div>`;
}
function afterLessonChange(sid, l, wasDone, modWas) {
  save('prog');
  const nowDone = lessonDone(sid, l);
  if (!wasDone && nowDone) {
    const m = modOf(l.mod);
    if (modWas < 100 && modPct(sid, l.mod) === 100) toast(`Badge earned: ${m.icon} ${m.name}!`); else toast('Lesson done ✓');
    vib(25);
  }
  render();
}

/* ---------- TEAM (manager) ---------- */
function vTeam() {
  const rows = S0.staff.map(s => ({ s, p: allPct(s.id) })).sort((a, b) => b.p - a.p);
  const avg = Math.round(rows.reduce((a, r) => a + r.p, 0) / rows.length);
  const ready = rows.filter(r => r.p === 100).length;
  return `
  <div class="hero" ${A}><div><div class="eyebrow">Manager</div><h1>Team training board</h1><p>See who has learnt what, and keep the lessons up to date. Edit a lesson once and every staff phone gets it.</p></div>
    <button type="button" class="btn saff" data-act="newLesson">+ Add a lesson</button></div>
  <div class="tot" ${A} style="margin-bottom:14px"><div><b>${avg}%</b><span>team average</span></div><div><b>${ready}/${rows.length}</b><span>ready for floor</span></div><div><b>${D.lessons.length}</b><span>lessons live</span></div></div>
  <div class="grid2">
    <div class="card" ${A}><h3 style="margin-bottom:6px">Who has learnt what</h3><div class="scroll"><table class="tbl"><thead><tr><th>Staff</th><th>Progress</th>${MODS.map(m => `<th title="${m.name}">${m.icon}</th>`).join('')}</tr></thead><tbody>
      ${rows.map(({ s, p }) => `<tr><td><button type="button" class="link" data-act="openStaff" data-id="${s.id}">${esc(s.name)}</button><br><small>${esc(s.role)}</small></td>
        <td><div class="row"><div class="bar"><i style="width:${p}%"></i></div><b>${p}%</b></div></td>
        ${MODS.map(m => { const q = modPct(s.id, m.id); return `<td title="${m.name}: ${q}%">${q === 100 ? '<b style="color:var(--ok)">✓</b>' : q ? `<small>${q}%</small>` : '<small>·</small>'}</td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div><small>Tap a name to open their lessons.</small></div>
    <div class="card" ${A}><div class="spread"><h3>Lessons</h3><small>${D.lessons.length} total</small></div>
      ${MODS.map(m => { const ls = lessonsIn(m.id); return `<div style="margin-top:12px"><div class="eyebrow">${m.icon} ${m.name}</div>
        ${ls.map(l => `<div class="lrow"><span class="pill" style="background:${m.tint}">${l.steps.length} steps</span><div class="t"><b>${esc(l.title)}</b><small>${l.mins} min${l.quiz ? ' · 1 question' : ''}</small></div><button type="button" class="btn ghost small" data-act="editLesson" data-id="${l.id}">Edit</button></div>`).join('') || '<small>No lessons yet.</small>'}</div>`; }).join('')}
    </div>
  </div>`;
}
function lessonForm(l) {
  const isNew = !l; l = l || { mod: D.mod, title: '', mins: 3, steps: [], quiz: { q: '', a: ['', '', ''], c: 0 } };
  const q = l.quiz || { q: '', a: ['', '', ''], c: 0 };
  openSheet(`<h2>${isNew ? 'Add a lesson' : 'Edit lesson'}</h2><p class="mute" style="margin:4px 0 14px">Write it the way you would explain it to a new joiner.</p>
  <form id="lf" class="fields" data-id="${isNew ? '' : l.id}">
    <label class="f">Topic<select class="in" name="mod">${MODS.map(m => `<option value="${m.id}" ${m.id === l.mod ? 'selected' : ''}>${m.name}</option>`).join('')}</select></label>
    <label class="f">Minutes<input class="in" name="mins" type="number" min="1" max="60" value="${l.mins}"></label>
    <label class="f full">Lesson title<input class="in" name="title" maxlength="60" value="${esc(l.title)}" placeholder="e.g. Serving the thali" required></label>
    <label class="f full">Steps (one per line)<textarea class="in" name="steps" placeholder="Place the thali with the rice facing the guest&#10;Name each katori while serving">${esc(l.steps.join('\n'))}</textarea></label>
    <label class="f full">Check question (optional)<input class="in" name="q" maxlength="90" value="${esc(q.q)}" placeholder="e.g. Which side does the rice face?"></label>
    ${[0, 1, 2].map(i => `<label class="f ${i === 2 ? 'full' : ''}"><span><input type="radio" name="c" value="${i}" ${q.c === i ? 'checked' : ''}> Answer ${i + 1}${i === q.c ? ' (right one)' : ''}</span><input class="in" name="a${i}" maxlength="60" value="${esc(q.a[i] || '')}"></label>`).join('')}
    <small class="full">Pick the dot next to the right answer.</small>
    <p class="msg bad full" id="lfm"></p>
    <div class="row full">${isNew ? '' : '<button type="button" class="btn ghost" data-act="delLesson">Delete</button>'}<button class="btn wide" type="submit">${isNew ? 'Add lesson' : 'Save changes'}</button></div>
  </form>`);
}
function saveLessonForm(f) {
  const v = n => (f.elements[n].value || '').trim();
  const steps = v('steps').split('\n').map(s => s.trim()).filter(Boolean);
  if (!v('title')) return $('#lfm').textContent = 'Give the lesson a title.';
  if (!steps.length) return $('#lfm').textContent = 'Add at least one step.';
  let quiz = null;
  if (v('q')) { const a = [v('a0'), v('a1'), v('a2')]; if (a.some(x => !x)) return $('#lfm').textContent = 'Fill all three answers, or clear the question.'; quiz = { q: v('q'), a, c: +f.elements.c.value }; }
  const data = { mod: v('mod'), title: v('title'), mins: Math.max(1, Math.min(60, +v('mins') || 3)), steps, quiz };
  const id = f.dataset.id;
  if (id) Object.assign(D.lessons.find(l => l.id === id), data);
  else D.lessons.push({ id: 'l' + Date.now().toString(36), ...data });
  D.mod = data.mod; save('lessons', 'mod'); closeSheet(); render(); toast(id ? 'Lesson updated' : 'Lesson added · staff see it now');
}

/* ---------- COUNTER (cashier) ---------- */
let useCust = '';
function vCounter() {
  const today = D.log.filter(e => sameDay(e.t, now()));
  const added = today.filter(e => e.type === 'earn' || e.type === 'effort').reduce((a, e) => a + e.n, 0);
  const used = today.filter(e => e.type === 'use').reduce((a, e) => a + e.n, 0);
  const bills = today.filter(e => e.type === 'earn').length;
  return `
  <div class="hero" ${A}><div><div class="eyebrow">Counter</div><h1>Bill in, coins out</h1><p>Type the bill number and amount. Coins land in the guest's wallet. Each bill earns once.</p></div></div>
  <datalist id="mobs">${D.customers.map(c => `<option value="${c.mobile}">${esc(c.name)}</option>`).join('')}</datalist>
  <div class="grid2">
    <div class="stack">
      <form class="card" id="earnF" ${A}><h3>1 · Add a bill</h3>
        <div class="fields" style="margin-top:10px">
          <label class="f">Bill no.<input class="in" name="bill" maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="A1022"></label>
          <label class="f">Amount ₹<input class="in" name="amt" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="1450"></label>
          <label class="f full">Guest mobile<input class="in" name="mob" list="mobs" inputmode="tel" maxlength="12" autocomplete="off" placeholder="10-digit number"></label>
          <label class="f full" id="nameWrap" hidden>New guest · name<input class="in" name="name" maxlength="30" autocomplete="off" placeholder="Their first name"></label>
        </div>
        <div class="preview" id="bp"><span>Coins for this bill</span><b>0</b></div>
        <p class="msg" id="em"></p>
        <button class="btn wide" type="submit" id="earnB">Add coins</button>
      </form>
      <div class="card" ${A}><h3>2 · Tag &amp; review coins</h3><p class="mute" style="margin:4px 0 10px">The guest shows it on their phone. You look, then tap. More effort, more coins.</p>
        <label class="f">Guest mobile<input class="in" id="effMob" list="mobs" inputmode="tel" maxlength="12" autocomplete="off" placeholder="10-digit number"></label>
        <div class="efforts" style="margin-top:10px">${S0.effort.map(e => `<button type="button" class="eff" data-act="effort" data-id="${e.id}"><b>${e.name}</b><div class="dots">${[1, 2, 3, 4].map(i => `<i class="${i <= e.effort ? 'on' : ''}"></i>`).join('')}</div><small>${e.desc}</small><div class="c">+${e.coins}</div></button>`).join('')}</div>
        <p class="msg" id="effm"></p>
      </div>
      <div class="card" ${A}><h3>3 · Use coins</h3>
        <label class="f" style="margin-top:10px">Guest mobile<input class="in" id="useMob" list="mobs" inputmode="tel" maxlength="12" autocomplete="off" placeholder="10-digit number" value="${esc(useCust ? cust(useCust).mobile : '')}"></label>
        <div id="useBox"></div>
      </div>
    </div>
    <div class="stack">
      <div class="tot" ${A}><div><b>${bills}</b><span>bills today</span></div><div><b>${added}</b><span>coins added</span></div><div><b>${used}</b><span>coins used</span></div></div>
      <div class="card" ${A}><div class="spread"><h3>Activity</h3><small>newest first</small></div><div class="log" style="margin-top:6px">${logRows(D.log.slice().sort((a, b) => b.t - a.t).slice(0, 12), true)}</div></div>
      <div class="card" ${A}><h3>House rules</h3><div class="perks" style="margin-top:10px">
        <div class="perk on"><span class="k">₹</span>${S0.earnRate} coins for every ₹100 on the bill</div>
        <div class="perk on"><span class="k">1</span>One bill number earns once. One offer per bill.</div>
        <div class="perk on"><span class="k">%</span>No offer is ever more than ${S0.capPct}% of the bill</div>
        <div class="perk on"><span class="k">✕</span>Coins are never paid out as cash</div>
        <div class="perk on"><span class="k">👁</span>Tag and review coins only after staff see it. Nothing is read from anyone's accounts.</div></div></div>
    </div>
  </div>`;
}
function logRows(list, showName) {
  if (!list.length) return '<p class="mute">Nothing yet.</p>';
  return list.map(e => {
    const c = cust(e.cust); const nm = showName && c ? esc(c.name.split(' ')[0]) + ' · ' : '';
    const [title, sub, n, cls] =
      e.type === 'earn' ? [`${nm}Bill ${esc(e.bill)}`, `₹${e.amt} bill`, '+' + e.n, 'plus'] :
      e.type === 'effort' ? [`${nm}${esc(effortOf(e.act)?.name || 'Bonus')}`, 'Checked by staff', '+' + e.n, 'plus'] :
      e.type === 'use' ? [`${nm}${esc(e.offer)}`, `Bill ${esc(e.bill)}${e.rs ? ' · ₹' + e.rs + ' off' : ''}`, '−' + e.n, 'minus'] :
      [`${nm}Refused`, esc(e.why), '×', 'no'];
    return `<div class="ev"><div class="m"><b>${title}</b><small>${sub} · ${fmtT(e.t)}</small></div><span class="n ${cls}">${n}</span></div>`;
  }).join('');
}
function billPreview() {
  const f = $('#earnF'); if (!f) return;
  const amt = +digits(f.amt.value) || 0, c = custByMob(f.mob.value), d = digits(f.mob.value);
  $('#bp b').textContent = coinsFor(amt);
  $('#nameWrap').hidden = !(d.length === 10 && !c);
}
function addLog(e) { D.log.push({ t: now(), ...e }); save('log', 'customers'); }
function earn(f) {
  const m = $('#em'); m.className = 'msg bad';
  const bill = billKey(f.bill.value), amt = +digits(f.amt.value) || 0, d = digits(f.mob.value);
  if (bill.length < 2) return m.textContent = 'Type the bill number.';
  if (amt < 1) return m.textContent = 'Type the bill amount.';
  if (d.length !== 10) return m.textContent = 'Type a 10-digit mobile number.';
  let c = custByMob(d);
  if (earnedBills().has(bill)) { addLog({ type: 'refused', cust: c?.id, bill, why: `Bill ${bill} already earned coins` }); vib([30, 40, 30]); m.textContent = `Bill ${bill} already earned coins. Each bill earns once.`; f.bill.focus(); return; }
  if (!c) { c = { id: 'c' + Date.now().toString(36), name: f.name.value.trim() || 'Guest ' + d.slice(-4), mobile: fmtMob(d), coins: 0, life: 0 }; D.customers.push(c); }
  const n = coinsFor(amt); c.coins += n; c.life += n;
  addLog({ type: 'earn', cust: c.id, bill, amt, n });
  flyCoins($('#earnB')); vib(20);
  toast(`+${n} coins to ${c.name.split(' ')[0]} · balance ${c.coins}`);
  render();
  const mm = $('#em'); mm.className = 'msg good'; mm.textContent = `Done. ${c.name} now has ${c.coins} coins (${levelOf(c.life).name}).`;
}
function effortSheet(id) {
  const e = effortOf(id), c = custByMob($('#effMob').value), m = $('#effm');
  if (!c) { m.className = 'msg bad'; m.textContent = 'Type the guest\'s mobile first (they need a wallet).'; $('#effMob').focus(); return; }
  const dup = D.log.some(x => x.type === 'effort' && x.cust === c.id && x.act === id && sameDay(x.t, now()));
  if (dup) { m.className = 'msg bad'; m.textContent = `${c.name.split(' ')[0]} already got "${e.name}" coins today.`; return; }
  openSheet(`<div class="eyebrow">Staff check</div><h2>${e.name} · +${e.coins} coins</h2>
    <p class="mute">For ${esc(c.name)}. Look at their phone and tick what you see.</p>
    <div class="perks" style="margin:12px 0">
      <label class="step"><input type="checkbox" class="ck"><span>I can see ${esc(e.desc.toLowerCase())}</span></label>
      <label class="step"><input type="checkbox" class="ck"><span>It names ${esc(S0.brand)}</span></label>
      ${e.effort >= 3 ? '<label class="step"><input type="checkbox" class="ck"><span>It is public, not just close friends</span></label>' : ''}
    </div>
    <button type="button" class="btn wide" data-act="effortOk" data-id="${id}" data-c="${c.id}" disabled>Add ${e.coins} coins</button>
    <p class="mute" style="font-size:12.5px;margin-top:10px">We never log in to or read anyone's social accounts. Staff only look at what the guest shows.</p>`);
}
function whoCard() {
  const box = $('#useBox'); if (!box) return;
  const c = custByMob($('#useMob').value);
  useCust = c ? c.id : '';
  if (!c) { box.innerHTML = '<p class="mute" style="margin:10px 0 0">Type a mobile to see their coins and offers.</p>'; return; }
  const lv = levelOf(c.life);
  box.innerHTML = `<div class="who"><span class="av">${initials(c.name)}</span><div><b>${esc(c.name)}</b><small style="display:block">${lv.name} · ${esc(c.mobile)}</small></div><div class="bal"><b>${c.coins}</b><small>coins</small></div></div>
    <div class="lessons" style="margin-top:10px">${S0.offers.map(o => { const ok = c.coins >= o.coins; return `<div class="lrow"><span class="coin sm">₹</span><div class="t"><b>${esc(o.name)}</b><small>${o.coins} coins${o.min ? ' · bill ₹' + o.min + '+' : ''}</small></div>
      <button type="button" class="btn small ${ok ? '' : 'ghost'}" data-act="redeem" data-id="${o.id}" data-c="${c.id}" ${ok ? '' : 'disabled'}>${ok ? 'Use' : o.coins - c.coins + ' to go'}</button></div>`; }).join('')}</div>`;
}
function redeemSheet(oid, cid, fromWallet) {
  const o = S0.offers.find(x => x.id === oid), c = cust(cid);
  const code = 'SH-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  openSheet(`<div class="ticket"><div class="stamp" id="stp">USED</div>
    <div class="eyebrow">${fromWallet ? 'Show this at the counter' : 'Use coins'}</div><h2>${esc(o.name)}</h2><p class="mute" style="margin:4px 0 0">${o.coins} coins from ${esc(c.name)} (has ${c.coins})</p>
    ${fromWallet ? `<div class="code">${code}</div>` : ''}</div>
    <div class="eyebrow" style="margin-top:12px">${fromWallet ? 'Cashier fills this' : 'Bill this offer goes on'}</div>
    <div class="fields" style="margin-top:8px"><label class="f">Bill no.<input class="in" id="rb" maxlength="12" autocapitalize="characters" autocomplete="off" placeholder="A1023"></label>
      <label class="f">Bill ₹<input class="in" id="ra" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="${o.min || 900}"></label></div>
    <p class="msg" id="rm">One offer per bill. Never more than ${S0.capPct}% off.</p>
    <button type="button" class="btn wide saff" data-act="redeemOk" data-id="${oid}" data-c="${cid}" data-w="${fromWallet ? 1 : ''}">Confirm and use ${o.coins} coins</button>`);
}
function redeem(oid, cid, fromWallet) {
  const o = S0.offers.find(x => x.id === oid), c = cust(cid), m = $('#rm');
  const bill = billKey($('#rb').value), amt = +digits($('#ra').value) || 0;
  m.className = 'msg bad';
  if (bill.length < 2) return m.textContent = 'Type the bill number.';
  if (amt < 1) return m.textContent = 'Type the bill amount.';
  if (o.min && amt < o.min) return m.textContent = `This offer needs a bill of ₹${o.min} or more.`;
  if (c.coins < o.coins) return m.textContent = 'Not enough coins.';
  if (usedBills().has(bill)) { addLog({ type: 'refused', cust: c.id, bill, why: `Bill ${bill} already has an offer` }); vib([30, 40, 30]); return m.textContent = `Bill ${bill} already has an offer. One per bill.`; }
  const rs = discountRs(o, amt);
  c.coins -= o.coins; addLog({ type: 'use', cust: c.id, bill, amt, n: o.coins, offer: o.name, rs });
  $('#stp').classList.add('on'); vib(30);
  m.className = 'msg good'; m.textContent = rs ? `₹${amt} − ₹${rs} = ₹${amt - rs} to pay.` : `${o.name} on bill ${bill}. Enjoy!`;
  const b = $('#sheet [data-act="redeemOk"]'); b.disabled = true; b.textContent = `Done · ${c.coins} coins left`;
  setTimeout(() => { closeSheet(); render(); }, 1600);
}

/* ---------- WALLET (customer) ---------- */
let prevBal = {};
function vWallet() {
  const c = cust(D.cust) || D.customers[0];
  const lv = levelOf(c.life), nx = nextLevel(c.life);
  const pct = nx ? Math.round((c.life - lv.at) / (nx.at - lv.at) * 100) : 100;
  const hist = D.log.filter(e => e.cust === c.id).sort((a, b) => b.t - a.t).slice(0, 8);
  const from = prevBal[c.id] ?? 0; prevBal[c.id] = c.coins;
  return `
  <div class="phone">
    <div class="hero" ${A}><div><div class="eyebrow">Guest wallet</div><h1>${esc(S0.brand)} coins</h1><p>What a guest sees on their phone. Pick a guest to switch.</p></div></div>
    <div class="chips" role="group" aria-label="Viewing as" ${A}>${D.customers.map(x => `<button type="button" class="chip" data-act="cust" data-id="${x.id}" aria-pressed="${x.id === c.id}"><span class="av">${initials(x.name)}</span>${esc(x.name.split(' ')[0])}</button>`).join('')}</div>
    <div class="stack" style="margin-top:8px">
      <div class="coinhero" ${A}><span class="lv">★ ${lv.name.toUpperCase()}</span>
        <div class="num"><span class="coin">₹</span><span id="bal" data-from="${from}" data-to="${c.coins}">${from}</span></div><small>coins to spend · hi ${esc(c.name.split(' ')[0])}</small>
        <div class="lvbar"><i style="width:${pct}%"></i></div>
        <small>${nx ? `${nx.at - c.life} more coins earned to reach <b style="color:#F6D7A1">${nx.name}</b>` : 'Top level reached. You are Family.'}</small></div>
      <div class="card" ${A}><div class="spread"><h3>Your level</h3><small>${c.life} coins earned all time</small></div>
        <div class="perks" style="margin-top:10px">${S0.levels.map(l => `<div class="perk ${c.life >= l.at ? 'on' : ''}"><span class="k">${c.life >= l.at ? '★' : '☆'}</span><div><b>${l.name}</b> · ${esc(l.perk)}${c.life < l.at ? `<small style="display:block">at ${l.at} coins earned</small>` : ''}</div></div>`).join('')}</div>
        <small style="display:block;margin-top:8px">Spending coins never lowers your level.</small></div>
      <div ${A}><div class="spread"><h3>Treat yourself</h3><small>tap to use</small></div>
        <div class="offers" style="margin-top:10px">${S0.offers.map(o => { const ok = c.coins >= o.coins; return `<button type="button" class="offer ${ok ? '' : 'lock'}" ${ok ? `data-act="wredeem" data-id="${o.id}"` : 'aria-disabled="true"'}><b>${esc(o.name)}</b><span class="cost"><span class="coin sm">₹</span>${o.coins}</span><span class="go">${ok ? 'Use now ›' : o.coins - c.coins + ' more to go'}</span></button>`; }).join('')}</div></div>
      <div class="card" ${A}><h3>Ways to earn</h3><p class="mute" style="margin:4px 0 10px">More effort, more coins. Show it to the cashier and they add it.</p>
        <div class="ways"><div class="way"><span class="coin sm">₹</span>Every bill<span class="c">${S0.earnRate} per ₹100</span></div>
        ${S0.effort.map(e => `<div class="way"><div class="dots" style="width:76px;flex:none">${[1, 2, 3, 4].map(i => `<i class="${i <= e.effort ? 'on' : ''}"></i>`).join('')}</div>${e.name}<span class="c">+${e.coins}</span></div>`).join('')}</div></div>
      <div class="card" ${A}><h3>History</h3><div class="log" style="margin-top:6px">${logRows(hist, false)}</div></div>
    </div>
  </div>`;
}

/* ---------- events ---------- */
document.addEventListener('click', ev => {
  const t = ev.target.closest('[data-act],[data-tab]'); if (!t) { if (ev.target.id === 'sheetBg') closeSheet(); return; }
  if (t.dataset.tab) return go(t.dataset.tab);
  const id = t.dataset.id;
  switch (t.dataset.act) {
    case 'close': return closeSheet();
    case 'me': D.me = id; openLesson = null; save('me'); return render();
    case 'mod': D.mod = id; openLesson = null; save('mod'); return render();
    case 'lesson': openLesson = openLesson === id ? null : id; render(); return $(`[data-act="lesson"][data-id="${id}"]`)?.focus();
    case 'ans': {
      const l = D.lessons.find(x => x.id === id), i = +t.dataset.i;
      if (i !== l.quiz.c) { t.classList.remove('wrong'); void t.offsetWidth; t.classList.add('wrong'); vib(40); return; }
      const wasDone = lessonDone(D.me, l), mw = modPct(D.me, l.mod); pr(D.me, id).q = true; return afterLessonChange(D.me, l, wasDone, mw);
    }
    case 'openStaff': D.me = id; save('me'); return go('learn');
    case 'newLesson': return lessonForm(null);
    case 'editLesson': return lessonForm(D.lessons.find(l => l.id === id));
    case 'delLesson': {
      const f = $('#lf'); if (!confirm('Delete this lesson for every staff member?')) return;
      D.lessons = D.lessons.filter(l => l.id !== f.dataset.id); save('lessons'); closeSheet(); render(); return toast('Lesson deleted');
    }
    case 'effort': return effortSheet(id);
    case 'effortOk': {
      const e = effortOf(id), c = cust(t.dataset.c); c.coins += e.coins; c.life += e.coins;
      addLog({ type: 'effort', cust: c.id, act: id, n: e.coins }); flyCoins(t); vib(20); closeSheet(); render();
      return toast(`+${e.coins} coins to ${c.name.split(' ')[0]} for "${e.name}"`);
    }
    case 'redeem': return redeemSheet(id, t.dataset.c, false);
    case 'redeemOk': return redeem(id, t.dataset.c, !!t.dataset.w);
    case 'cust': D.cust = id; save('cust'); return render();
    case 'wredeem': return redeemSheet(id, D.cust, true);
  }
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.act === 'step') {
    const l = D.lessons.find(x => x.id === t.dataset.id), wasDone = lessonDone(D.me, l), mw = modPct(D.me, l.mod);
    pr(D.me, l.id).s[+t.dataset.i] = t.checked; afterLessonChange(D.me, l, wasDone, mw);
    $(`[data-act="step"][data-id="${l.id}"][data-i="${t.dataset.i}"]`)?.focus();
  }
  if (t.classList.contains('ck')) { const all = [...document.querySelectorAll('#sheet .ck')]; $('#sheet [data-act="effortOk"]').disabled = !all.every(x => x.checked); }
  if (t.name === 'c' && t.form?.id === 'lf') t.form.querySelectorAll('input[name=c]').forEach((r, i) => { r.parentElement.lastChild.textContent = ` Answer ${i + 1}${r.checked ? ' (right one)' : ''}`; });
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.form?.id === 'earnF') { billPreview(); $('#em').textContent = ''; }
  if (t.id === 'useMob') whoCard();
  if (t.id === 'effMob') $('#effm').textContent = '';
});
document.addEventListener('submit', ev => {
  ev.preventDefault();
  if (ev.target.id === 'earnF') earn(ev.target);
  if (ev.target.id === 'lf') saveLessonForm(ev.target);
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
$('#sheetBg').addEventListener('click', closeSheet);
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== tab) go(h); });

$('#brandName').textContent = S0.brand;
render();
})();

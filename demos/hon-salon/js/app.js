import { SERVICES, byId, PERIODS, today, addDays, stamp, time, money, dayName, duration, length, total,
  usage, openings, starts, hourly, cancelFee, freeUntil, canBook } from './model.js';
import * as store from './store.js';
import * as motion from './motion.js';

const LINK = 'https://raj117m.github.io/demos/hon-salon/';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const P = {
  check: '<path d="M20 6 9 17l-5-5"/>', plus: '<path d="M5 12h14M12 5v14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3.5 2"/>',
  cal: '<rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20.5 14v.5M14 20.5h.5M17.5 20.5H21V17"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1.5 14h5M9.5 8h5M17.5 16h5"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>',
  copy: '<rect x="9" y="9" width="12.5" height="12.5" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
};
const minsOf = ms => Math.floor(((ms + 19800000) % 86400000) / 60000);
const dayOf = ms => today(ms);
function when(ms) { const d = dayOf(ms); return time(minsOf(ms)) + (d === today() ? ' today' : d === addDays(today(), 1) ? ' tomorrow' : ', ' + dayName(d)); }
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

let st = store.load();
const ui = { view: 'customer', ids: [], cat: 'All', day: today(), period: null, t: null, oday: today(), known: new Set(st.bookings.map(b => b.id)) };
const c = () => st.settings;
const days = () => Array.from({ length: store.WINDOW }, (_, i) => addDays(today(), i));
const live = () => st.bookings;

/* ---------- shared pieces ---------- */
function dayStrip(el, selected, onPick) {
  el.innerHTML = days().map(d => {
    const o = openings(d, live(), c()), full = o.all && !o.left, closed = !o.all;
    const busy = o.all ? 1 - o.left / o.all : 1;
    const label = closed ? 'Closed' : full ? 'Full' : `<b data-count>${o.left}</b> left`;
    return `<button type="button" class="day ${d === selected ? 'on' : ''} ${full || closed ? 'full' : busy > .7 ? 'few' : ''}" data-day="${d}" ${closed ? 'disabled' : ''} aria-pressed="${d === selected}">
      <small>${d === today() ? 'Today' : dayName(d, { weekday: 'short' })}</small><span class="num">${+d.slice(-2)}</span>
      <span class="left">${label}</span><i class="meter"><i style="transform:scaleX(${busy.toFixed(3)})"></i></i></button>`;
  }).join('');
  el.onclick = e => { const b = e.target.closest('[data-day]'); if (b && !b.disabled) onPick(b.dataset.day, b); };
  const on = el.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
}

function dayBar(el, d) {
  const hrs = hourly(d, live(), c());
  el.innerHTML = `<div class="bars">${hrs.map(h => `<span class="bar ${h.past ? 'past' : h.busy >= 1 ? 'full' : h.busy > .66 ? 'busy' : ''}" title="${time(h.h)}: ${h.past ? 'over' : Math.round((1 - h.busy) * 100) + '% free'}"><i style="transform:scaleY(${Math.max(.06, h.past ? .06 : h.busy).toFixed(3)})"></i></span>`).join('')}</div>
    <div class="ticks">${hrs.map(h => `<span>${(h.h - c().open) % 180 === 0 ? time(h.h).replace(':00', '').replace(' midnight', '') : ''}</span>`).join('')}</div>`;
}

function chip(b) {
  if (b.status === 'cancelled') return b.due ? `<span class="chip warn">Cancelled late · ${money(b.due)} fee ${b.paid ? 'paid' : 'due'}</span>` : '<span class="chip mute">Cancelled</span>';
  if (stamp(b.d, b.t + b.len) < Date.now()) return '<span class="chip mute">Done</span>';
  if (stamp(b.d, b.t) < Date.now()) return '<span class="chip live">In the chair</span>';
  return '<span class="chip ok">Confirmed</span>';
}

/* ---------- customer view ---------- */
function renderFilters() {
  const cats = ['All', ...new Set(SERVICES.map(s => s.cat))];
  $('#filters').innerHTML = cats.map(x => `<button type="button" class="${ui.cat === x ? 'on' : ''}" aria-pressed="${ui.cat === x}" data-cat="${x}">${x === 'All' ? 'All services' : x}</button>`).join('');
}
function renderServices() {
  const list = SERVICES.filter(s => ui.cat === 'All' || s.cat === ui.cat);
  $('#grid').innerHTML = list.map((s, i) => {
    const on = ui.ids.includes(s.id);
    return `<button type="button" class="service ${on ? 'picked' : ''}" data-id="${s.id}" aria-pressed="${on}" data-reveal>
      <span class="photo"><img src="img/${s.img}.webp" alt="" width="480" height="480" ${i > 3 ? 'loading="lazy"' : ''} decoding="async"></span>
      <span class="info"><strong>${s.name}</strong><small>${s.note}</small><span class="meta-line"><span>${duration(s.min)}</span><b>${money(s.price)}</b></span></span>
      <em class="tick">${icon(on ? 'check' : 'plus')}</em></button>`;
  }).join('');
  motion.reveal($('#grid'));
}

function renderWhen() {
  const len = length(ui.ids, c());
  dayStrip($('#days'), ui.day, d => { ui.day = d; ui.t = null; ui.period = null; renderWhen(); });
  const o = openings(ui.day, live(), c());
  $('#dayhead').innerHTML = `<b>${ui.day === today() ? 'Today, ' : ''}${dayName(ui.day, { weekday: 'long', day: 'numeric', month: 'long' })}</b>
    <span class="pill"><b id="leftcount" data-value="${$('#leftcount')?.dataset.value || 0}">0</b>&nbsp;of ${o.all} slots open</span>`;
  motion.count($('#leftcount'), o.left);
  dayBar($('#daybar'), ui.day);

  const box = $('#times'), tabs = $('#periods');
  if (!len) {
    tabs.innerHTML = ''; box.innerHTML = '<p class="hint">Pick at least one service above and the times that fit will show here.</p>';
  } else {
    const all = starts(ui.day, len, live(), c());
    const groups = PERIODS.map(p => all.filter(s => s.t >= p.from && s.t < p.to));
    if (ui.period == null || !groups[ui.period].length) ui.period = Math.max(0, groups.findIndex(g => g.length));
    tabs.innerHTML = PERIODS.map((p, i) => `<button type="button" role="tab" aria-selected="${i === ui.period}" ${groups[i].length ? '' : 'disabled'} data-p="${i}">${p.name}<small>${groups[i].length || '–'}</small></button>`).join('');
    tabs.style.setProperty('--x', ui.period);
    box.innerHTML = all.length
      ? groups[ui.period].map(s => `<button type="button" class="slot ${ui.t === s.t ? 'on' : ''} ${s.free === 1 ? 'last' : ''}" data-t="${s.t}" aria-pressed="${ui.t === s.t}">${time(s.t)}<small>${s.free === 1 ? '1 chair left' : s.free + ' chairs free'}</small></button>`).join('')
      : `<p class="hint">No ${duration(len)} openings left on this day. Try the next day.</p>`;
    motion.stagger(box);
  }
  renderSummary();
}

function renderSummary() {
  const len = length(ui.ids, c()), n = ui.ids.length, ready = n && ui.t != null;
  const names = ui.ids.map(id => byId[id].name).join(' + ');
  const line = n ? `<span class="sum-text"><b>${names}</b><small>${duration(ui.ids.reduce((s, id) => s + byId[id].min, 0))}${ready ? ' · ' + dayName(ui.day) + ', ' + time(ui.t) : ''}</small></span><b class="price">${money(total(ui.ids))}</b>` : '<span class="sum-text"><small>No services picked yet</small></span>';
  $('#summary').innerHTML = line;
  const label = !n ? 'Pick a service' : ready ? 'Continue' : 'Pick a time';
  for (const btn of document.querySelectorAll('[data-go]')) { btn.querySelector('.lbl').textContent = label; btn.disabled = !n; btn.dataset.ready = ready ? 1 : ''; }
  $('#bookbar').classList.toggle('show', n > 0);
  $('#bookbar .bb-text').innerHTML = n ? `<b>${n} service${n > 1 ? 's' : ''} · ${money(total(ui.ids))}</b><small>${ready ? dayName(ui.day) + ', ' + time(ui.t) : duration(len) + ' · choose a time'}</small>` : '';
}

/* ---------- sheet ---------- */
const shade = $('#shade'), sheet = $('#sheet');
let lastFocus;
function openSheet(title, html, after) {
  lastFocus = document.activeElement; sheet.onclick = null;
  sheet.innerHTML = `<div class="grab" aria-hidden="true"></div><header class="sheet-head"><h2 id="sheet-title">${title}</h2><button type="button" class="iconbtn" data-close aria-label="Close">${icon('x')}</button></header><div class="sheet-body">${html}</div>`;
  if (shade.hidden) motion.sheetIn(shade);
  document.documentElement.classList.add('locked');
  after?.(sheet);
  requestAnimationFrame(() => (sheet.querySelector('[autofocus]') || sheet.querySelector('[data-close]')).focus({ preventScroll: true }));
}
async function closeSheet() {
  if (shade.hidden) return;
  await motion.sheetOut(shade);
  document.documentElement.classList.remove('locked');
  lastFocus?.focus?.({ preventScroll: true });
}
shade.addEventListener('click', e => { if (e.target === shade || e.target.closest('[data-close]')) closeSheet(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2600);
}

function detailsSheet() {
  const len = length(ui.ids, c()), d = ui.day, t = ui.t;
  const draft = { d, t, hours: c().hours, fee: c().fee };
  const until = freeUntil(draft), lateNow = until <= Date.now();
  const policy = c().fee
    ? lateNow
      ? `This visit is less than ${c().hours} hours away, so cancelling it would cost <b>${money(c().fee)}</b>.`
      : `Free to cancel until <b>${when(until)}</b>. After that a <b>${money(c().fee)}</b> late fee applies.`
    : 'Free cancellation any time before your visit.';
  openSheet('Your details', `
    <div class="recap"><span>${icon('cal')}${dayName(d, { weekday: 'long', day: 'numeric', month: 'short' })}</span><span>${icon('clock')}${time(t)} – ${time(t + len)}</span></div>
    <p class="recap-items">${ui.ids.map(id => esc(byId[id].name)).join(' + ')} · <b>${money(total(ui.ids))}</b> <span class="muted">pay at the salon</span></p>
    <form id="bookform" novalidate>
      <label>Your name<input name="name" autocomplete="name" maxlength="60" required autofocus placeholder="e.g. Priya Sawant"></label>
      <label>Mobile number<span class="tel"><span>+91</span><input name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" pattern="[6-9][0-9]{9}" required placeholder="10-digit number"></span></label>
      <p class="policy">${icon('clock')}<span>${policy} <span class="muted">Demo: no payment is taken.</span></span></p>
      <p class="err" role="alert" hidden></p>
      <button class="bx bx-slide cta" type="submit"><span class="lbl">Confirm appointment</span>${icon('arrow', 'arr')}</button>
    </form>`, s => {
    s.querySelector('#bookform').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target, name = f.name.value.trim(), phone = f.phone.value.replace(/\D/g, ''), err = f.querySelector('.err');
      const fail = m => { err.textContent = m; err.hidden = false; motion.pop(err); };
      if (name.length < 2) return fail('Please enter your name.');
      if (!/^[6-9]\d{9}$/.test(phone)) return fail('Please enter a 10-digit Indian mobile number.');
      const btn = f.querySelector('button'); btn.disabled = true; btn.classList.add('busy'); btn.querySelector('.lbl').textContent = 'Booking…';
      setTimeout(() => {
        st = store.load();
        if (!canBook(d, t, len, live(), c())) { btn.disabled = false; btn.classList.remove('busy'); btn.querySelector('.lbl').textContent = 'Confirm appointment'; renderWhen(); return fail('Someone just took this time. Close this and pick another.'); }
        const b = { id: store.uid(), d, t, len, ids: [...ui.ids], name, phone: phone.slice(0, 5) + ' ' + phone.slice(5), amount: total(ui.ids), fee: c().fee, hours: c().hours, status: 'confirmed', made: Date.now(), online: true };
        st.bookings.push(b); ui.known.add(b.id); store.save(st); store.addMine(b.id);
        ui.t = null; renderWhen(); doneSheet(b);
      }, 550);
    });
  });
}

function doneSheet(b) {
  openSheet('You’re booked', `
    <div class="done">
      <svg class="tickmark" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg>
      <p class="done-line">See you ${b.d === today() ? 'today' : 'on ' + dayName(b.d, { weekday: 'long' })}, ${esc(b.name.split(' ')[0])}.</p>
      <p class="done-when">${dayName(b.d, { weekday: 'short', day: 'numeric', month: 'long' })} · ${time(b.t)}</p>
      <p class="muted">${b.ids.map(id => byId[id].name).join(' + ')} · ${money(b.amount)} at the salon<br>HON Salon, Vartak Nagar, Thane</p>
    </div>
    <button type="button" class="bx bx-slide cta" data-close><span class="lbl">Done</span>${icon('check', 'arr')}</button>
    <button type="button" class="bx bx-fill cta quiet" data-mine><span>Manage my bookings</span></button>`, s => {
    s.querySelector('[data-mine]').onclick = () => mineSheet();
  });
}

function bookingCard(b, owner) {
  const upcoming = b.status !== 'cancelled' && stamp(b.d, b.t) > Date.now();
  const fee = upcoming ? cancelFee(b) : 0;
  return `<article class="visit ${b.status === 'cancelled' ? 'is-cancelled' : ''}" data-row="${b.id}">
    <div class="v-time"><b>${time(b.t)}</b><small>${time(b.t + b.len)}</small></div>
    <div class="v-main">
      <div class="v-top"><h3>${owner ? esc(b.name) : dayName(b.d)}</h3>${chip(b)}</div>
      <p>${b.ids.map(id => byId[id].name).join(' + ')} · ${money(b.amount)}${owner && b.online ? ' · <span class="src">Booked online</span>' : ''}</p>
      ${owner ? `<a class="tel-link" href="tel:+91${b.phone.replace(/\D/g, '')}">${icon('phone')}${esc(b.phone)}</a>` : ''}
      <div class="v-actions">
        ${upcoming ? `<button type="button" class="link" data-cancel="${b.id}">Cancel${!owner ? (fee ? ` · ${money(fee)} fee` : ' · free') : ''}</button>` : ''}
        ${owner && b.due && !b.paid ? `<button type="button" class="link" data-paid="${b.id}">Mark fee paid</button>` : ''}
      </div>
    </div></article>`;
}

function mineSheet() {
  const ids = store.mine(), list = live().filter(b => ids.includes(b.id)).sort((a, b) => stamp(a.d, a.t) - stamp(b.d, b.t));
  openSheet('My bookings', list.length ? `<div class="visits">${list.map(b => bookingCard(b, false)).join('')}</div><p class="muted small">Bookings made on this phone show here.</p>`
    : `<p class="hint">No bookings on this phone yet. Pick a service and a time to book your first visit.</p><button type="button" class="bx bx-slide cta" data-close><span class="lbl">Book a visit</span>${icon('arrow', 'arr')}</button>`, s => {
    s.onclick = e => { const id = e.target.closest('[data-cancel]')?.dataset.cancel; if (id) cancelSheet(id, false); };
  });
}

function cancelSheet(id, owner) {
  const b = live().find(x => x.id === id); if (!b) return;
  const fee = owner ? 0 : cancelFee(b);
  const until = freeUntil(b);
  openSheet('Cancel this visit?', `
    <div class="recap"><span>${icon('cal')}${dayName(b.d, { weekday: 'long', day: 'numeric', month: 'short' })}</span><span>${icon('clock')}${time(b.t)}</span></div>
    <p class="recap-items">${owner ? esc(b.name) + ' · ' : ''}${b.ids.map(i => byId[i].name).join(' + ')}</p>
    ${owner ? '<div class="feebox free"><b>No fee</b><span>Cancelled by the salon, so the customer is not charged.</span></div>'
      : fee ? `<div class="feebox late"><b>${money(fee)} late cancellation fee</b><span>Your visit is less than ${b.hours} hours away. The fee is added to your next visit at the salon. Demo: no payment is taken.</span></div>`
        : `<div class="feebox free"><b>Free to cancel</b><span>No fee until ${when(until)}. After that it costs ${money(b.fee)}.</span></div>`}
    <button type="button" class="bx cta danger" data-yes><span class="lbl">${fee ? 'Cancel and accept ' + money(fee) + ' fee' : 'Yes, cancel'}</span></button>
    <button type="button" class="bx bx-fill cta quiet" ${owner ? 'data-close' : 'data-back'}><span>Keep the booking</span></button>`, s => {
    s.querySelector('[data-yes]').onclick = () => {
      st = store.load(); const x = live().find(y => y.id === id);
      if (x && x.status !== 'cancelled') { x.status = 'cancelled'; x.due = owner ? 0 : cancelFee(x); x.by = owner ? 'salon' : 'customer'; store.save(st); }
      render(); toast(x?.due ? `Cancelled. ${money(x.due)} late fee noted.` : 'Cancelled. The time is open again.');
      owner ? closeSheet() : mineSheet();
    };
    s.querySelector('[data-back]')?.addEventListener('click', () => mineSheet());
  });
}

/* ---------- owner view ---------- */
function renderOwner() {
  dayStrip($('#odays'), ui.oday, d => { ui.oday = d; renderOwner(); });
  const d = ui.oday, list = live().filter(b => b.d === d).sort((a, b) => a.t - b.t || (a.status === 'cancelled') - (b.status === 'cancelled'));
  const active = list.filter(b => b.status !== 'cancelled'), o = openings(d, live(), c());
  const fees = list.reduce((s, b) => s + (b.due || 0), 0);
  $('#otitle').innerHTML = `${d === today() ? 'Today' : dayName(d, { weekday: 'long' })}<span>${dayName(d, { day: 'numeric', month: 'long' })}</span>`;
  $('#ostats').innerHTML = `
    <div><b data-n="${active.length}">0</b><span>appointments</span></div>
    <div><b data-n="${o.left}">0</b><span>slots still open${o.all ? '' : ' (day over)'}</span></div>
    <div><b>${money(active.reduce((s, b) => s + b.amount, 0))}</b><span>expected</span></div>
    <div><b>${money(fees)}</b><span>late fees</span></div>`;
  $('#ostats').querySelectorAll('[data-n]').forEach(el => motion.count(el, +el.dataset.n));
  dayBar($('#odaybar'), d);
  const box = $('#olist');
  box.innerHTML = list.length ? list.map(b => bookingCard(b, true)).join('') : '<p class="hint">No appointments on this day yet.</p>';
  motion.stagger(box);
}
$('#olist').addEventListener('click', e => {
  const cid = e.target.closest('[data-cancel]')?.dataset.cancel, pid = e.target.closest('[data-paid]')?.dataset.paid;
  if (cid) cancelSheet(cid, true);
  if (pid) { st = store.load(); const b = live().find(x => x.id === pid); if (b) { b.paid = true; store.save(st); renderOwner(); toast('Fee marked as paid.'); } }
});

function qrSheet() {
  openSheet('Booking QR', `
    <div class="qrcard"><img src="img/qr.svg" alt="QR code that opens the HON Salon booking page" width="240" height="240"><p class="qr-name">Scan to book at <b>HON Salon</b></p></div>
    <p class="link-line">${LINK}</p>
    <button type="button" class="bx bx-slide cta" data-copy><span class="lbl">Copy booking link</span>${icon('copy', 'arr')}</button>
    <a class="bx bx-fill cta quiet" href="img/hon-booking-qr.png" download="HON-Salon-booking-QR.png">${icon('down')}<span>Save QR to print</span></a>
    <p class="muted small">Print it for the front desk and mirror, or add it to your WhatsApp status. It opens the customer booking page.</p>`, s => {
    s.querySelector('[data-copy]').onclick = async e => {
      try { await navigator.clipboard.writeText(LINK); } catch { prompt('Copy this link', LINK); }
      e.currentTarget.querySelector('.lbl').textContent = 'Copied'; motion.pop(e.currentTarget);
    };
  });
}

function settingsSheet() {
  const s0 = c(), hrs = Array.from({ length: 49 }, (_, i) => i * 30);
  const opt = (v, cur) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${time(v)}</option>`;
  openSheet('Settings', `
    <form id="setform">
      <div class="pair"><label>Opens<select name="open">${hrs.filter(v => v < 1440).map(v => opt(v, s0.open)).join('')}</select></label>
      <label>Closes<select name="close">${hrs.filter(v => v > 0).map(v => opt(v, s0.close)).join('')}</select></label></div>
      <label>Chairs working at once<span class="stepper"><button type="button" class="iconbtn" data-step="-1" aria-label="One less">–</button><output name="chairs">${s0.chairs}</output><button type="button" class="iconbtn" data-step="1" aria-label="One more">+</button></span></label>
      <div class="pair"><label>Late-cancel fee (₹)<input name="fee" type="number" min="0" max="2000" step="10" value="${s0.fee}"></label>
      <label>Free to cancel until<select name="hours">${[1, 2, 3, 4, 6, 12, 24].map(h => `<option value="${h}" ${h === s0.hours ? 'selected' : ''}>${h} hr before</option>`).join('')}</select></label></div>
      <p class="muted small">New rules apply to new bookings. Existing bookings keep the rules they were made with.</p>
      <button class="bx bx-slide cta" type="submit"><span class="lbl">Save settings</span>${icon('check', 'arr')}</button>
      <button class="bx bx-fill cta quiet" type="button" data-reset><span>Reset demo data</span></button>
    </form>`, s => {
    const f = s.querySelector('#setform');
    f.onclick = e => { const k = e.target.closest('[data-step]'); if (k) f.chairs.value = Math.min(8, Math.max(1, +f.chairs.value + +k.dataset.step)); };
    f.onsubmit = e => {
      e.preventDefault();
      const open = +f.open.value, close = +f.close.value;
      if (close <= open) { toast('Closing time must be after opening time.'); return; }
      st = store.load(); Object.assign(st.settings, { open, close, chairs: +f.chairs.value, fee: Math.max(0, Math.min(2000, +f.fee.value || 0)), hours: +f.hours.value });
      store.save(st); render(); closeSheet(); toast('Settings saved.');
    };
    s.querySelector('[data-reset]').onclick = () => { st = store.reset(); ui.known = new Set(st.bookings.map(b => b.id)); render(); closeSheet(); toast('Demo data reset.'); };
  });
}

/* ---------- wiring ---------- */
function render() {
  if (ui.view === 'owner') renderOwner(); else { renderServices(); renderWhen(); }
  $('#hours').textContent = `${time(c().open)} – ${time(c().close)}`;
}
function route() {
  ui.view = location.hash === '#owner' ? 'owner' : 'customer';
  document.body.dataset.view = ui.view;
  $('#customer').hidden = ui.view !== 'customer'; $('#owner').hidden = ui.view !== 'owner';
  document.querySelectorAll('[data-viewlink]').forEach(a => a.setAttribute('aria-current', a.dataset.viewlink === ui.view ? 'page' : 'false'));
  document.title = ui.view === 'owner' ? 'HON Salon · Owner desk' : 'Book a visit · HON Salon, Vartak Nagar';
  closeSheet(); render(); scrollTo(0, 0);
  motion.reveal();
}

$('#filters').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; ui.cat = b.dataset.cat; renderFilters(); renderServices(); });
$('#grid').addEventListener('click', e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  const id = b.dataset.id; ui.ids = ui.ids.includes(id) ? ui.ids.filter(x => x !== id) : [...ui.ids, id];
  const on = ui.ids.includes(id); b.classList.toggle('picked', on); b.setAttribute('aria-pressed', on);
  b.querySelector('.tick').innerHTML = icon(on ? 'check' : 'plus'); motion.pop(b.querySelector('.tick'));
  if (ui.t != null && !canBook(ui.day, ui.t, length(ui.ids, c()), live(), c())) ui.t = null;
  renderWhen();
});
$('#periods').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; ui.period = +b.dataset.p; ui.t = null; renderWhen(); });
$('#times').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b) return; ui.t = +b.dataset.t;
  $('#times').querySelectorAll('.slot').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
  motion.pop(b); renderSummary();
});
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]');
  if (go) { if (go.dataset.ready) detailsSheet(); else $('#when').scrollIntoView({ behavior: motion.calm() ? 'auto' : 'smooth', block: 'start' }); }
  if (e.target.closest('[data-open-mine]')) mineSheet();
  if (e.target.closest('[data-open-qr]')) qrSheet();
  if (e.target.closest('[data-open-settings]')) settingsSheet();
});
addEventListener('hashchange', route);
// another tab (the customer page) booked or cancelled: refresh and flag new rows for the owner
addEventListener('storage', e => {
  if (e.key !== 'honSalon.v1') return;
  st = store.load(); const fresh = live().filter(b => !ui.known.has(b.id)); fresh.forEach(b => ui.known.add(b.id));
  render();
  if (ui.view === 'owner' && fresh.length) {
    const b = fresh[0]; toast(`New booking: ${b.name.split(' ')[0]}, ${dayName(b.d)} at ${time(b.t)}`);
    if (b.d === ui.oday) motion.flash($(`[data-row="${b.id}"]`));
  }
});
setInterval(() => { if (!document.hidden && shade.hidden) render(); }, 60000);

renderFilters(); route(); motion.heroDrift($('.hero'));

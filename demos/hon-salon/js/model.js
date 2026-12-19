// HON Salon booking rules. Pure functions, no DOM. Times are minutes after midnight, India time.
export const SERVICES = [
  { id: 'cut',    name: 'Haircut & style', cat: 'Hair',  min: 60,  price: 500,  img: 's1-0', note: 'Wash, cut and finish' },
  { id: 'facial', name: 'Facial',          cat: 'Skin',  min: 60,  price: 1200, img: 's1-1', note: 'Cleanse, mask, glow' },
  { id: 'mani',   name: 'Manicure',        cat: 'Nails', min: 30,  price: 500,  img: 's1-2', note: 'Shape, cuticle, polish' },
  { id: 'pedi',   name: 'Pedicure',        cat: 'Nails', min: 60,  price: 700,  img: 's1-3', note: 'Soak, scrub, polish' },
  { id: 'colour', name: 'Hair colour',     cat: 'Hair',  min: 120, price: 2000, img: 's2-0', note: 'Global or highlights' },
  { id: 'blow',   name: 'Blow dry',        cat: 'Hair',  min: 30,  price: 400,  img: 's2-1', note: 'Smooth, bouncy finish' },
  { id: 'beard',  name: 'Beard trim',      cat: 'Grooming', min: 30, price: 250, img: 's2-2', note: 'Shape and line-up' },
  { id: 'spa',    name: 'Hair spa',        cat: 'Hair',  min: 60,  price: 900,  img: 's2-3', note: 'Deep conditioning' },
];
export const byId = Object.fromEntries(SERVICES.map(s => [s.id, s]));

// open 9:00 am, close 12 midnight, 30-minute slots, 3 chairs work at once.
export const DEFAULTS = { open: 540, close: 1440, step: 30, chairs: 3, fee: 150, hours: 3 };
export const PERIODS = [
  { name: 'Morning', from: 0, to: 720 },
  { name: 'Afternoon', from: 720, to: 1020 },
  { name: 'Evening', from: 1020, to: 1260 },
  { name: 'Night', from: 1260, to: 1440 },
];

const IST = 19800000, DAY = 86400000;
export const today = (now = Date.now()) => new Date(now + IST).toISOString().slice(0, 10);
export const stamp = (d, t) => Date.parse(d + 'T00:00:00+05:30') + 60000 * t;
export const addDays = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10);
export const nowMinutes = (now = Date.now()) => Math.floor(((now + IST) % DAY) / 60000);

export function time(m) {
  if (m % 1440 === 0) return m ? '12 midnight' : '12:00 am';
  const h = Math.floor(m / 60) % 12 || 12, mm = String(m % 60).padStart(2, '0');
  return h + ':' + mm + (m >= 720 ? ' pm' : ' am');
}
export const money = x => '₹' + Number(x).toLocaleString('en-IN');
export const dayName = (d, opt = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Date(d + 'T12:00:00Z').toLocaleDateString('en-IN', { ...opt, timeZone: 'UTC' });
export const duration = m => [m >= 60 ? Math.floor(m / 60) + ' hr' : '', m % 60 ? (m % 60) + ' min' : ''].join(' ').trim();

// Length a set of services holds a chair, rounded up to whole slots.
export function length(ids, c = DEFAULTS) {
  const m = ids.reduce((s, id) => s + byId[id].min, 0);
  return Math.ceil(m / c.step) * c.step;
}
export const total = ids => ids.reduce((s, id) => s + byId[id].price, 0);

// How many chairs are taken in each slot of a day.
export function usage(d, list, c = DEFAULTS) {
  const n = (c.close - c.open) / c.step, used = new Array(n).fill(0);
  for (const b of list) {
    if (b.d !== d || b.status === 'cancelled') continue;
    for (let t = b.t; t < b.t + b.len; t += c.step) {
      const i = (t - c.open) / c.step;
      if (i >= 0 && i < n) used[i]++;
    }
  }
  return used;
}

// A slot is open if it starts in the future (with 15 minutes to get there).
const future = (d, t, now) => stamp(d, t) > now + 15 * 60000;

// Free chair-slots left in the day: the "appointments available" number.
export function openings(d, list, c = DEFAULTS, now = Date.now()) {
  const used = usage(d, list, c);
  let left = 0, all = 0;
  used.forEach((u, i) => {
    const t = c.open + i * c.step;
    if (!future(d, t, now)) return;
    all += c.chairs; left += Math.max(0, c.chairs - u);
  });
  return { left, all, capacity: used.length * c.chairs };
}

// Start times that fit a booking of `len` minutes, with chairs still free for the whole visit.
export function starts(d, len, list, c = DEFAULTS, now = Date.now()) {
  const used = usage(d, list, c), out = [];
  if (!len) return out;
  for (let t = c.open; t + len <= c.close; t += c.step) {
    if (!future(d, t, now)) continue;
    let free = c.chairs;
    for (let k = t; k < t + len; k += c.step) free = Math.min(free, c.chairs - used[(k - c.open) / c.step]);
    if (free > 0) out.push({ t, free });
  }
  return out;
}

// Per-hour busy share for the day bar (0 = empty, 1 = full). Past hours report null.
export function hourly(d, list, c = DEFAULTS, now = Date.now()) {
  const used = usage(d, list, c), per = 60 / c.step, out = [];
  for (let h = c.open; h < c.close; h += 60) {
    let u = 0, n = 0;
    for (let k = 0; k < per; k++) { const i = (h - c.open) / c.step + k; if (i < used.length) { u += used[i]; n += c.chairs; } }
    out.push({ h, busy: n ? u / n : 0, past: stamp(d, h + 60) <= now });
  }
  return out;
}

// Late-cancellation rule: free until `hours` before the visit, then a flat fee.
export function cancelFee(b, now = Date.now()) {
  const left = stamp(b.d, b.t) - now;
  return left < b.hours * 3600000 ? b.fee : 0;
}
export const freeUntil = b => stamp(b.d, b.t) - b.hours * 3600000;

export function canBook(d, t, len, list, c = DEFAULTS, now = Date.now()) {
  return starts(d, len, list, c, now).some(s => s.t === t);
}

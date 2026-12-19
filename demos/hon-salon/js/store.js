// Demo storage: everything lives in this browser's localStorage under the "honSalon." prefix
// (the demo shelf shares one origin, so the prefix keeps other demos' data apart).
// All names and phone numbers below are made up.
import { DEFAULTS, SERVICES, today, addDays, length, total, starts } from './model.js';

const KEY = 'honSalon.v1', MINE = 'honSalon.mine', WINDOW = 14;
const NAMES = ['Priya Sawant', 'Anjali Mehta', 'Rohan Kulkarni', 'Sneha Patil', 'Kavya Rao', 'Meera Joshi',
  'Aditi Desai', 'Neha Thakur', 'Pooja Verma', 'Ishita Gupta', 'Riya Bhosale', 'Tanvi Lele', 'Karan Malhotra',
  'Sana Qureshi', 'Divya Nair', 'Shruti Pawar', 'Aarav Shah', 'Nikita Gokhale', 'Vikram Iyer', 'Ritu Chavan'];
const COMBOS = [['cut'], ['facial'], ['mani', 'pedi'], ['colour'], ['blow'], ['beard', 'cut'], ['spa'], ['mani'], ['cut', 'blow'], ['pedi'], ['facial', 'mani']];

function rng(seed) { let s = 0; for (const ch of seed) s = (s * 31 + ch.charCodeAt(0)) >>> 0; return () => ((s = (s * 1103515245 + 12345) >>> 0) / 2 ** 32); }
const uid = () => Math.random().toString(36).slice(2, 10);

function seedDay(state, d) {
  const r = rng(d), c = state.settings, weekend = [0, 6].includes(new Date(d + 'T12:00:00Z').getUTCDay());
  const target = Math.round((weekend ? 22 : 13) * (0.7 + r() * 0.5) * (d === today() ? 1 : Math.max(0.35, 1 - (Date.parse(d) - Date.parse(today())) / 86400000 / 16)));
  for (let k = 0; k < target * 3 && state.bookings.filter(b => b.d === d).length < target; k++) {
    const ids = COMBOS[Math.floor(r() * COMBOS.length)], len = length(ids, c);
    // evenings are busier: bias the start time later in the day
    const t = c.open + Math.floor(Math.pow(r(), 0.7) * ((c.close - len - c.open) / c.step + 1)) * c.step;
    if (!starts(d, len, state.bookings, c, 0).some(s => s.t === t)) continue;
    const name = NAMES[Math.floor(r() * NAMES.length)];
    state.bookings.push({ id: uid(), d, t, len, ids, name, phone: '90000 ' + String(10000 + Math.floor(r() * 89999)),
      amount: total(ids), fee: c.fee, hours: c.hours, status: 'confirmed', made: Date.now() - Math.floor(r() * 5 * 86400000), demo: true });
  }
  // one late cancellation per few days so the owner list shows how fees look
  const pick = state.bookings.filter(b => b.d === d);
  if (pick.length && r() < 0.45) { const b = pick[Math.floor(r() * pick.length)]; b.status = 'cancelled'; b.due = b.fee; b.paid = r() < 0.4; }
}

export function load() {
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch { state = null; }
  if (!state || !state.settings) state = { settings: { ...DEFAULTS }, bookings: [], seeded: [] };
  const start = today();
  let changed = false;
  for (let i = 0; i < WINDOW; i++) {
    const d = addDays(start, i);
    if (!state.seeded.includes(d)) { seedDay(state, d); state.seeded.push(d); changed = true; }
  }
  // keep a week of history, drop the rest
  const keep = addDays(start, -7);
  const before = state.bookings.length;
  state.bookings = state.bookings.filter(b => b.d >= keep);
  state.seeded = state.seeded.filter(d => d >= keep);
  if (changed || before !== state.bookings.length) save(state);
  return state;
}
export function save(state) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
export function mine() { try { return JSON.parse(localStorage.getItem(MINE)) || []; } catch { return []; } }
export function addMine(id) { const m = mine(); m.unshift(id); try { localStorage.setItem(MINE, JSON.stringify(m.slice(0, 30))); } catch {} }
export function reset() { localStorage.removeItem(KEY); localStorage.removeItem(MINE); return load(); }
export { uid, WINDOW, SERVICES };

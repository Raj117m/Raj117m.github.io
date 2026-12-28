// One screen: what to order. All sums are in core.js. Data stays in this browser; nothing is uploaded or sent.
import * as C from './core.js';
import { readRows } from './xlsx.js';

const KEY = 'woko-light.v1', UNDO = 'woko-light.undo';
const $ = (id) => document.getElementById(id);
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c);
  return e;
}
const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const load = (k) => { try { const s = JSON.parse(localStorage.getItem(k)); return s && s.v === 1 ? s : null; } catch { return null; } };
let state = load(KEY) || C.emptyState();
const ui = { open: null, line: null, q: '', problems: false, agreed: false, msg: [] };

// The shop's starting data, locked with its code. Only the shop's own link carries this file.
let sealed = null, ready = false;
async function openSealed(code) {
  const bytes = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(code), 'PBKDF2', false, ['deriveKey']);
  const lock = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bytes(sealed.salt), iterations: sealed.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(sealed.iv) }, lock, bytes(sealed.data))));
}

function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }
function keep(next) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('This browser would not save. Free some space and try again.'); }
  draw();
}
function change(fn) { const s = structuredClone(state); fn(s); keep(s); }
const setMeta = (id, name, value) => change((s) => { (s.meta[id] || (s.meta[id] = {}))[name] = value; });

// ---------- files ----------
async function addFiles(list) {
  const before = state, notes = [], bad = [], reports = [];
  let next = state;
  for (const f of list) {
    try {
      const rep = C.detect(await readRows(f));
      if (rep.error) bad.push(`${f.name}: ${rep.error}`); else reports.push({ f, rep });
    } catch (e) { bad.push(`${f.name}: ${e.message}`); }
  }
  const rank = (r) => ['stock', 'sales', 'purchases'].indexOf(r.rep.kind);
  reports.sort((a, b) => rank(a) - rank(b));
  for (const { f, rep } of reports) {
    const r = C.addReport(next, rep);
    if (r.error) bad.push(`${f.name}: ${r.error}`); else { next = r.state; notes.push(...r.notes); }
  }
  ui.msg = [...bad.map((t) => ['bad', t]), ...notes.map((t) => ['ok', t])];
  ui.open = null; ui.q = '';
  if (next !== before) { try { localStorage.setItem(UNDO, JSON.stringify(before)); } catch { /* no room for undo */ } keep(next); } else draw();
  window.scrollTo(0, 0);
}
const pick = () => $('files').click();
function undo() {
  const old = load(UNDO);
  if (!old || !confirm('Go back to how it was before the last files you added?')) return;
  localStorage.removeItem(UNDO); ui.msg = [['ok', 'Last files removed.']]; keep(old);
}

// ---------- order actions ----------
function download(name, text) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const day = () => new Date(state.stockDate || Date.now()).toISOString().slice(0, 10);
function markOrdered(sup) {
  const lines = sup.lines.filter((l) => l.qty > 0);
  if (!confirm(`Tick ${lines.length} items of ${sup.name} as ordered? Only do this after you have sent the order. WOKO sends nothing by itself.`)) return;
  change((s) => { for (const l of lines) s.ordered[l.key] = { qty: l.qty, on: Date.now() }; });
  toast('Ticked. They stay out until your next stock file.');
}
function add(x, qty) { ui.q = ''; change((s) => { s.edits[x.key] = qty; }); toast('Added to the order'); }

// ---------- pieces ----------
function stepper(l) {
  const set = (v) => change((s) => { s.edits[l.key] = Math.max(0, Math.min(9999, Math.round(v))); });
  const step = l.meta.pack || 1;
  return h('span', { class: 'step' },
    h('button', { type: 'button', 'aria-label': `Less ${l.name}`, onclick: () => set(l.qty - step) }, '−'),
    h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 9999, value: l.qty, 'aria-label': `Order quantity for ${l.name}`, onchange: (e) => set(Number(e.target.value) || 0) }),
    h('button', { type: 'button', 'aria-label': `More ${l.name}`, onclick: () => set(l.qty + step) }, '+'));
}
const sells = (l) => (l.month >= 1 ? `Sells ${Math.round(l.month)} a month` : l.month > 0 ? 'Sells less than 1 a month' : 'No sales');
function line(l, suppliers) {
  const open = ui.line === l.key, up = C.flag(l);
  const num = (label, name, hint) => h('label', {}, h('span', { text: label }), h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 999, value: l.meta[name] || '', placeholder: hint, onchange: (e) => setMeta(l.key, name, Math.max(0, Math.round(Number(e.target.value) || 0))) }));
  return h('li', { class: 'line' + (l.qty ? '' : ' zero') },
    h('button', { type: 'button', class: 'name', 'aria-expanded': String(open), onclick: () => { ui.line = open ? null : l.key; draw(); } },
      h('b', { text: l.name }),
      h('span', {}, l.urgent ? h('em', { class: 'stamp', text: l.onHand < 0 ? 'COUNT IT' : 'EMPTY' }) : null, `${sells(l)} · ${Math.max(0, l.onHand)} on shelf`),
      l.season ? h('span', { class: 'note', text: 'Seasonal item: check before ordering' }) : null,
      up ? h('span', { class: 'rise', text: up }) : null),
    stepper(l),
    h('dl', { class: 'money' },
      h('div', {}, h('dt', { text: 'Price' }), h('dd', { text: l.cost ? rs(l.cost) : 'missing' })),
      h('div', {}, h('dt', { text: 'Last' }), h('dd', { text: l.last ? rs(l.last.price) : '—' })),
      h('div', {}, h('dt', { text: 'Before' }), h('dd', { text: l.before ? rs(l.before.price) : '—' })),
      h('div', {}, h('dt', { text: 'Amount' }), h('dd', { text: l.cost ? rs(l.qty * l.cost) : '—' }))),
    open ? h('div', { class: 'more' },
      h('label', {}, h('span', { text: l.guessed ? 'Supplier (guessed from the name)' : 'Supplier' }), h('input', { type: 'text', maxlength: 40, value: l.supplier, list: 'sups', onchange: (e) => setMeta(l.key, 'supplier', e.target.value.trim().slice(0, 40)) })),
      num('Minimum to keep', 'min', '0'), num('Comes in packs of', 'pack', '1'),
      h('p', { text: `MRP ${l.price ? rs(l.price) : 'missing'}${l.gst != null ? ` · purchase price includes ${l.gst}% GST` : ''}${l.code ? ` · code ${l.code}` : ''}` }),
      h('datalist', { id: 'sups' }, suppliers.map((n) => h('option', { value: n })))) : null);
}
function slip(s, names) {
  const open = ui.open === s.name;
  return h('section', { class: 'slip' + (open ? ' open' : '') },
    h('button', { type: 'button', class: 'slip-head', 'aria-expanded': String(open), onclick: () => { ui.open = open ? null : s.name; ui.line = null; draw(); } },
      h('span', {}, h('b', { text: s.name }), h('small', { text: `${s.items} item${s.items === 1 ? '' : 's'} · ${s.pieces} pcs${s.urgent ? ` · ${s.urgent} empty` : ''}` })),
      h('strong', { text: rs(s.cost) })),
    open ? [
      h('ul', { class: 'lines' }, s.lines.map((l) => line(l, names))),
      h('p', { class: 'slip-total', text: `${s.pieces} pieces · ${rs(s.cost)} at purchase price · ${rs(s.mrp)} at MRP${s.noPrice ? ` · ${s.noPrice} without a price` : ''}` }),
      h('div', { class: 'acts' },
        h('a', { class: 'btn go', href: 'https://wa.me/?text=' + encodeURIComponent(C.orderText(s)), target: '_blank', rel: 'noopener noreferrer' }, 'WhatsApp'),
        h('button', { type: 'button', onclick: () => download(`order-${s.name.replace(/[^\w-]+/g, '-')}-${day()}.csv`, C.orderCsv([s])) }, 'Excel'),
        h('button', { type: 'button', onclick: () => markOrdered(s) }, 'Tick as ordered'))] : null);
}
const messages = () => {
  const good = ui.msg.filter((m) => m[0] === 'ok').map((m) => m[1]).join(' ');
  return [ui.msg.filter((m) => m[0] === 'bad').map(([, t]) => h('p', { class: 'msg bad', role: 'alert', text: t })), good ? h('p', { class: 'msg ok', text: good }) : null];
};

// ---------- the screen ----------
function codeGate() {
  const input = h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'off', maxlength: 24, 'aria-label': 'Shop code' });
  const msg = h('p', { class: 'msg bad', role: 'alert', hidden: true });
  const go = h('button', { type: 'submit', class: 'go big' }, 'Open');
  const form = h('form', { class: 'gate' }, h('label', {}, h('span', { text: 'Shop code' }), input), go, msg);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); go.textContent = 'Opening…'; msg.hidden = true;
    try { const s = await openSealed(input.value.trim()); ui.msg = []; keep(s); }
    catch { go.textContent = 'Open'; msg.textContent = 'That code is not right.'; msg.hidden = false; input.value = ''; input.focus(); }
  });
  return [
    h('h1', { text: 'Open the order' }),
    h('p', { class: 'upto', text: 'Stock and sales are already loaded. Type the shop code.' }),
    form,
    h('button', { type: 'button', class: 'wide', onclick: pick }, 'Use my own files instead'),
  ];
}
function welcome() {
  if (sealed) return codeGate();
  return [
    h('h1', { text: 'Add two files from your billing app' }),
    messages(),
    h('ol', { class: 'two-files' },
      h('li', {}, h('b', { text: 'Stock summary report' }), h('span', { text: 'What is on the shelf today.' })),
      h('li', {}, h('b', { text: 'Item sales report' }), h('span', { text: 'What sold, from a date to a date.' }))),
    h('button', { type: 'button', class: 'go big', onclick: pick }, 'Choose both files'),
    h('p', { class: 'quiet', text: 'The files are read on this phone or laptop. Nothing is uploaded anywhere.' }),
  ];
}
// Anything the list left out (a new item, a slow one worth keeping) is added by searching for it.
function addOther(p) {
  const q = ui.q.trim().toLowerCase(), inOrder = new Set(p.suppliers.flatMap((s) => s.lines.map((l) => l.key)));
  const found = q.length < 2 ? [] : p.all.filter((x) => !inOrder.has(x.key) && !state.ordered[x.key] && x.name.toLowerCase().includes(q)).slice(0, 8);
  return h('section', { class: 'other' }, h('h2', { text: 'Add another product' }),
    h('input', { type: 'search', id: 'q', placeholder: 'Type a product name', 'aria-label': 'Add another product', value: ui.q, maxlength: 60, autocomplete: 'off', oninput: (e) => { ui.q = e.target.value; draw(); } }),
    found.length ? h('ul', { class: 'plain' }, found.map((x) => h('li', {}, h('span', {}, h('b', { text: x.name }), h('small', { text: `${sells(x)} · ${x.onHand} on shelf` })),
      h('button', { type: 'button', onclick: () => add(x, x.meta.pack || 1) }, 'Add')))) : q.length >= 2 ? h('p', { class: 'quiet', text: 'Nothing found, or it is already in the order.' }) : null);
}
function problems(p) {
  if (!p.check.length) return null;
  const n = p.check.reduce((t, c) => t + c.items.length, 0);
  return h('section', { class: 'problems' },
    h('button', { type: 'button', class: 'wide', 'aria-expanded': String(ui.problems), onclick: () => { ui.problems = !ui.problems; draw(); } }, `Problems found in your files: ${n}`),
    ui.problems ? p.check.map((c) => [h('h2', { text: `${c.title} (${c.items.length})` }), h('p', { class: 'quiet', text: c.why }),
      h('ul', { class: 'plain' }, c.items.map((i) => h('li', {}, h('span', {}, h('b', { text: i.name }), h('small', { text: i.note })))))]) : null);
}
// What is in WOKO, and what to add next. New files go on top of this.
function dataSoFar(p) {
  const row = (a, b) => h('li', {}, h('span', { text: a }), h('b', { text: b }));
  const invoices = p.all.filter((x) => x.last).length, earlier = (state.stockDates || []).filter((d) => d !== state.stockDate);
  return h('section', { class: 'data' }, h('h2', { text: 'Data in WOKO' }),
    h('ul', {}, row('Stock on the shelf', `as on ${C.dateText(state.stockDate)}`),
      earlier.length ? row('Earlier stock files', earlier.map(C.dateText).join(', ')) : null,
      state.periods.map((x, i) => row(i ? 'Sales added on top' : 'Sales', `${C.dateText(x.from)} to ${C.dateText(x.to)}`)),
      row('Products', String(p.all.length)),
      row('Purchase invoices', invoices ? `${invoices} products` : 'not given yet')),
    h('button', { type: 'button', class: 'wide', onclick: pick }, 'Add the next files'),
    p.lastSale ? h('p', { class: 'quiet', text: `Next time add that day's stock file, and sales from ${C.dateText(p.lastSale + C.DAY)} onward.` }) : null);
}
function agreed() {
  if (!state.agreed) return null;
  return h('section', { class: 'problems' },
    h('button', { type: 'button', class: 'wide', 'aria-expanded': String(ui.agreed), onclick: () => { ui.agreed = !ui.agreed; draw(); } }, 'What was agreed with the shop'),
    ui.agreed ? h('ol', { class: 'agreed' }, state.agreed.map((t) => h('li', { text: t }))) : null);
}
function removeHere() {
  if (!confirm('Remove all data from this phone or laptop? Files you added here will have to be added again.')) return;
  localStorage.removeItem(KEY); localStorage.removeItem(UNDO); ui.msg = []; keep(C.emptyState());
}
function orderScreen(p) {
  const names = [...new Set(p.all.map((x) => x.supplier))].sort();
  return [
    h('h1', { text: p.items ? `Order ${p.items} item${p.items === 1 ? '' : 's'} from ${p.suppliers.length} supplier${p.suppliers.length === 1 ? '' : 's'}` : 'Nothing to order now' }),
    h('p', { class: 'upto', text: `Stock as on ${C.dateText(state.stockDate)} · sales ${p.lastSale ? `${C.dateText(p.firstSale)} to ${C.dateText(p.lastSale)}` : 'not added yet'}` }),
    messages(), p.warnings.map((t) => h('p', { class: 'msg bad', text: t })),
    !p.lastSale ? h('p', { class: 'msg bad', text: 'Add the item sales report too. Without it nothing can be suggested.' }) : null,
    p.items ? h('dl', { class: 'sum' },
      h('div', {}, h('dt', { text: 'At purchase price (with GST)' }), h('dd', { text: rs(p.cost) })),
      h('div', {}, h('dt', { text: 'At MRP' }), h('dd', { text: rs(p.mrp) }))) : null,
    dataSoFar(p),
    p.count.length ? h('section', { class: 'count' }, h('h2', { text: `Count these ${p.count.length} first` }), h('p', { class: 'upto', text: 'They sell well, but your stock file shows less than zero. Check the shelf, then add.' }),
      h('ul', { class: 'plain' }, p.count.map((x) => h('li', {}, h('span', {}, h('b', { text: x.name }), h('small', { text: `${sells(x)} · file says ${x.onHand}` })),
        h('button', { type: 'button', onclick: () => add(x, Math.max(1, Math.round(x.month))) }, 'Add'))))) : null,
    h('div', { class: 'slips' }, p.suppliers.map((s) => slip(s, names))),
    p.items ? h('button', { type: 'button', class: 'wide go', onclick: () => download(`order-all-${day()}.csv`, C.orderCsv(p.suppliers)) }, 'Excel of the whole order') : null,
    addOther(p),
    p.marked.length ? h('section', { class: 'done' }, h('h2', { text: `Ticked as ordered: ${p.marked.length}` }),
      h('ul', {}, p.marked.map((l) => h('li', {}, h('span', { text: `${l.name} · ${l.qty} pcs` }), h('button', { type: 'button', onclick: () => change((s) => { delete s.ordered[l.key]; }) }, 'Untick'))))) : null,
    problems(p),
    agreed(),
    h('p', { class: 'quiet', text: `Suggested for items selling ${C.CUTOFF} or more a month: one month of sales, less what is on the shelf. WOKO sends nothing by itself.` }),
    h('div', { class: 'foot' }, localStorage.getItem(UNDO) ? h('button', { type: 'button', onclick: undo }, 'Undo last files') : null, h('button', { type: 'button', onclick: removeHere }, 'Remove data from this phone')),
  ];
}

function draw() {
  const has = !!state.stockDate, main = $('main'), focus = document.activeElement?.id, y = window.scrollY;
  main.replaceChildren(h('div', { class: 'page' }, has ? orderScreen(C.plan(state)) : ready ? welcome() : h('p', { class: 'upto', text: 'Opening…' })));
  $('add').hidden = !has;
  if (focus === 'q') { const s = $('q'); s?.focus(); s?.setSelectionRange(s.value.length, s.value.length); }
  window.scrollTo(0, y);
}
$('add').addEventListener('click', pick);
$('files').addEventListener('change', (e) => { const list = [...e.target.files]; e.target.value = ''; if (list.length) addFiles(list); });
document.addEventListener('dragover', (e) => e.preventDefault());
document.addEventListener('drop', (e) => { e.preventDefault(); if (e.dataTransfer.files.length) addFiles([...e.dataTransfer.files]); });
window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(KEY) || C.emptyState(); draw(); } });
// The owner's own link carries the code after "#", so the order opens with nothing to type.
// The part after "#" stays in the browser; it is never sent to the server.
async function openFromLink() {
  const code = decodeURIComponent(location.hash.slice(1)).trim();
  if (!sealed || state.stockDate || !code) return;
  try { keep(await openSealed(code)); } catch { /* wrong code: the code box is shown */ }
}
window.addEventListener('hashchange', openFromLink);
draw();
import('./start.js').then((m) => { sealed = m.sealed; }).catch(() => { /* no starting data on this copy */ })
  .then(openFromLink).finally(() => { ready = true; draw(); });

// Four places, one point: never run out of what sells. All sums are in core.js.
// Data stays in this browser; nothing is uploaded or sent.
import * as C from './core.js';
import { readRows } from './xlsx.js';

const KEY = 'woko-light-old.v1', UNDO = 'woko-light-old.undo', PAGE = 20;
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
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e; };
const ICONS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  order: 'M4 12l16-8-6 16-3-7z', find: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14z M20 20l-4-4',
  data: 'M4 13l2-8h12l2 8 M4 13v6h16v-6h-5l-1 2h-4l-1-2z', plus: 'M12 5v14 M5 12h14', next: 'M9 5l7 7-7 7', check: 'M5 12l5 5L20 7',
};
const icon = (name) => svg('svg', { viewBox: '0 0 24 24', class: 'ic', 'aria-hidden': 'true' }, svg('path', { d: ICONS[name] }));
const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const load = (k) => { try { const s = JSON.parse(localStorage.getItem(k)); return s && s.v === 1 ? s : null; } catch { return null; } };
let state = load(KEY) || C.emptyState();
const ui = { tab: 'home', open: null, line: null, q: '', show: 'out', more: PAGE, problems: false, agreed: false, msg: [] };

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
function go(tab, opts = {}) { Object.assign(ui, { tab, open: null, line: null, q: '', more: PAGE, msg: [] }, opts); draw(); window.scrollTo(0, 0); }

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
  Object.assign(ui, { tab: 'data', open: null, q: '', msg: [...bad.map((t) => ['bad', t]), ...notes.map((t) => ['ok', t])] });
  if (next !== before) { try { localStorage.setItem(UNDO, JSON.stringify(before)); } catch { /* no room for undo */ } keep(next); } else draw();
  window.scrollTo(0, 0);
}
const pick = () => $('files').click();
function undo() {
  const old = load(UNDO);
  if (!old || !confirm('Go back to how it was before the last files you added?')) return;
  localStorage.removeItem(UNDO); ui.msg = [['ok', 'Last files removed.']]; keep(old);
}
function removeHere() {
  if (!confirm('Remove all data from this phone or laptop? Files you added here will have to be added again.')) return;
  localStorage.removeItem(KEY); localStorage.removeItem(UNDO); ui.msg = []; ui.tab = 'home'; keep(C.emptyState());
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
function add(x, qty) { change((s) => { s.edits[x.key] = qty; }); toast('Added to the order'); }

// ---------- pieces ----------
const sells = (l) => (l.month >= 1 ? `Sells ${Math.round(l.month)} a month` : l.month > 0 ? 'Sells under 1 a month' : 'No sales');
/** The owners' goal in one number: of the things that sell, how many are on the shelf. */
function shelf(p) {
  const selling = p.all.filter((x) => x.month >= C.CUTOFF);
  return { all: selling.length, on: selling.filter((x) => x.onHand > 0).length };
}
function ring(on, all) {
  const r = 78, c = 2 * Math.PI * r, share = all ? on / all : 0;
  return h('div', { class: 'ring', role: 'img', 'aria-label': `${on} of ${all} selling products are on the shelf` },
    svg('svg', { viewBox: '0 0 180 180' }, svg('circle', { class: 'ring-miss', cx: 90, cy: 90, r }), svg('circle', { class: 'ring-on', cx: 90, cy: 90, r, 'stroke-dasharray': `${c * share} ${c}`, transform: 'rotate(-90 90 90)' })),
    h('div', { class: 'ring-num' }, h('b', { text: String(on) }), h('span', { text: `of ${all}` })));
}
function stepper(l) {
  const set = (v) => change((s) => { s.edits[l.key] = Math.max(0, Math.min(9999, Math.round(v))); });
  const step = l.meta.pack || 1;
  return h('span', { class: 'step' },
    h('button', { type: 'button', 'aria-label': `Less ${l.name}`, onclick: () => set(l.qty - step) }, '−'),
    h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 9999, value: l.qty, 'aria-label': `Order quantity for ${l.name}`, onchange: (e) => set(Number(e.target.value) || 0) }),
    h('button', { type: 'button', 'aria-label': `More ${l.name}`, onclick: () => set(l.qty + step) }, '+'));
}
function line(l, suppliers) {
  const open = ui.line === l.key, up = C.flag(l);
  const num = (label, name, hint) => h('label', {}, h('span', { text: label }), h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 999, value: l.meta[name] || '', placeholder: hint, onchange: (e) => setMeta(l.key, name, Math.max(0, Math.round(Number(e.target.value) || 0))) }));
  return h('li', { class: 'line' + (l.qty ? '' : ' zero') },
    h('button', { type: 'button', class: 'name', 'aria-expanded': String(open), onclick: () => { ui.line = open ? null : l.key; draw(); } },
      h('b', { text: l.name }),
      h('span', {}, l.urgent ? h('em', { class: 'chip bad', text: l.onHand < 0 ? 'Count it' : 'Empty' }) : h('em', { class: 'chip warn', text: `${l.onHand} left` }), sells(l)),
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
function supplierCard(s, names) {
  const open = ui.open === s.name;
  return h('section', { class: 'card sup' + (open ? ' open' : '') },
    h('button', { type: 'button', class: 'sup-head', 'aria-expanded': String(open), onclick: () => { ui.open = open ? null : s.name; ui.line = null; draw(); } },
      h('span', { class: 'mono', 'aria-hidden': 'true', text: s.name.slice(0, 2).toUpperCase() }),
      h('span', { class: 'sup-t' }, h('b', { text: s.name }), h('small', { text: `${s.items} item${s.items === 1 ? '' : 's'} · ${s.pieces} pcs${s.urgent ? ` · ${s.urgent} empty` : ''}` })),
      h('strong', { text: rs(s.cost) }), icon('next')),
    open ? [
      h('ul', { class: 'lines' }, s.lines.map((l) => line(l, names))),
      h('p', { class: 'sup-total', text: `${s.pieces} pieces · ${rs(s.cost)} at purchase price · ${rs(s.mrp)} at MRP${s.noPrice ? ` · ${s.noPrice} without a price` : ''}` }),
      h('div', { class: 'acts' },
        h('a', { class: 'primary', href: 'https://wa.me/?text=' + encodeURIComponent(C.orderText(s)), target: '_blank', rel: 'noopener noreferrer' }, icon('order'), 'Send on WhatsApp'),
        h('button', { type: 'button', class: 'ghost', onclick: () => download(`order-${s.name.replace(/[^\w-]+/g, '-')}-${day()}.csv`, C.orderCsv([s])) }, 'Excel'),
        h('button', { type: 'button', class: 'ghost', onclick: () => markOrdered(s) }, 'Tick as ordered'))] : null);
}
const messages = () => {
  const good = ui.msg.filter((m) => m[0] === 'ok').map((m) => m[1]).join(' ');
  return [ui.msg.filter((m) => m[0] === 'bad').map(([, t]) => h('p', { class: 'msg bad', role: 'alert', text: t })), good ? h('p', { class: 'msg ok', text: good }) : null];
};

// ---------- the four places ----------
function home(p) {
  const s = shelf(p), out = s.all - s.on, toOrder = p.suppliers.flatMap((x) => x.lines).filter((l) => l.urgent && l.qty > 0).length;
  const step = (n, title, text, tab) => h('li', {}, h('button', { type: 'button', onclick: () => go(tab) }, h('i', { text: String(n) }), h('span', {}, h('b', { text: title }), h('small', { text })), icon('next')));
  const tag = (label, big, text, tab, opts) => h('li', {}, h('button', { type: 'button', class: 'tag', onclick: () => go(tab, opts) }, h('span', { text: label }), h('b', { text: big }), h('small', { text })));
  return [
    h('div', { class: 'head' }, h('h1', { text: 'Never run out of what sells.' }), h('p', { text: 'WOKO reads your two files and tells you what to order this week, and from whom.' })),
    h('section', { class: 'card hero' },
      ring(s.on, s.all),
      h('p', { class: 'hero-line' }, h('b', { text: 'selling products are on the shelf.' }), out ? ` ${out} are out: ${toOrder} are in today's order${p.count.length ? `, ${p.count.length} need counting` : ''}.` : ' Nothing that sells is missing.'),
      h('button', { type: 'button', class: 'primary big', onclick: () => go('order') }, p.items ? `See today's order: ${p.items} items, ${rs(p.cost)}` : 'Nothing to order. See the list', icon('next')),
      p.count.length ? h('button', { type: 'button', class: 'ghost big', onclick: () => go('order') }, `Count ${p.count.length} items first`) : null),
    h('h2', { text: 'Your shop on three tags' }),
    h('ul', { class: 'tags' },
      tag('Empty and selling', String(out), 'See which ones', 'find', { show: 'out' }),
      tag('Data up to', C.dateText(state.stockDate).replace(/ \d{4}$/, ''), 'Add newer files', 'data'),
      tag('Products', p.all.length.toLocaleString('en-IN'), 'Look one up', 'find', { show: 'all' })),
    h('h2', { text: 'Every week, three steps' }),
    h('ol', { class: 'steps' },
      step(1, 'Add the two files', 'Stock report and sales report from your billing app.', 'data'),
      step(2, 'Check the order', 'Change any quantity you disagree with.', 'order'),
      step(3, 'Send it', 'One WhatsApp message or Excel per supplier.', 'order')),
    h('section', { class: 'card why' }, h('h2', { text: 'How it decides' }),
      h('div', { class: 'sum-eq', role: 'img', 'aria-label': 'Sells 5 a month, 2 on the shelf, order 3' },
        h('div', {}, h('b', { text: '5' }), h('small', { text: 'sell a month' })), h('em', { text: '−' }),
        h('div', {}, h('b', { text: '2' }), h('small', { text: 'on the shelf' })), h('em', { text: '=' }),
        h('div', { class: 'out' }, h('b', { text: '3' }), h('small', { text: 'to order' }))),
      h('p', { text: `An example. It suggests only items selling ${C.CUTOFF} or more a month, and it never orders by itself.` })),
  ];
}
function order(p) {
  const names = [...new Set(p.all.map((x) => x.supplier))].sort();
  return [
    h('div', { class: 'head' }, h('h1', { text: p.items ? `Order ${p.items} item${p.items === 1 ? '' : 's'}` : 'Nothing to order now' }),
      h('p', { text: p.items ? `${p.suppliers.length} supplier${p.suppliers.length === 1 ? '' : 's'} · ${rs(p.cost)} at purchase price (with GST) · ${rs(p.mrp)} at MRP` : 'Everything that sells has a month of stock.' })),
    p.warnings.map((t) => h('p', { class: 'msg bad', text: t })),
    p.count.length ? h('section', { class: 'card count' }, h('h2', { text: `Count these ${p.count.length} first` }), h('p', { text: 'They sell, but your stock file shows less than zero. Look at the shelf, then add.' }),
      h('ul', { class: 'rows' }, p.count.map((x) => h('li', {}, h('span', {}, h('b', { text: x.name }), h('small', { text: `${sells(x)} · file says ${x.onHand}` })),
        h('button', { type: 'button', class: 'ghost', onclick: () => add(x, Math.max(1, Math.round(x.month))) }, 'Add'))))) : null,
    p.suppliers.map((s) => supplierCard(s, names)),
    p.items ? h('button', { type: 'button', class: 'ghost big', onclick: () => download(`order-all-${day()}.csv`, C.orderCsv(p.suppliers)) }, 'Excel of the whole order') : null,
    h('button', { type: 'button', class: 'ghost big', onclick: () => go('find', { show: 'all' }) }, icon('plus'), 'Add another product'),
    p.marked.length ? h('section', { class: 'card' }, h('h2', { text: `Ticked as ordered: ${p.marked.length}` }),
      h('ul', { class: 'rows' }, p.marked.map((l) => h('li', {}, h('span', {}, h('b', { text: l.name }), h('small', { text: `${l.qty} pcs` })), h('button', { type: 'button', class: 'ghost', onclick: () => change((s) => { delete s.ordered[l.key]; }) }, 'Untick'))))) : null,
  ];
}
const FILTERS = [['out', 'Empty, selling'], ['low', 'Running low'], ['all', 'All']];
function find(p) {
  const q = ui.q.trim().toLowerCase(), inOrder = new Set(p.suppliers.flatMap((s) => s.lines.filter((l) => l.qty > 0).map((l) => l.key)));
  const match = { out: (x) => x.month >= C.CUTOFF && x.onHand <= 0, low: (x) => x.month >= C.CUTOFF && x.onHand > 0 && x.onHand < x.month, all: () => true };
  const rows = p.all.filter((x) => (q ? x.name.toLowerCase().includes(q) || x.supplier.toLowerCase().includes(q) : match[ui.show](x)))
    .sort((a, b) => b.month - a.month || a.name.localeCompare(b.name));
  const chip = (x) => (x.onHand < 0 ? ['bad', 'Count it'] : x.onHand === 0 ? ['bad', 'Empty'] : x.month >= C.CUTOFF && x.onHand < x.month ? ['warn', `${x.onHand} left`] : ['ok', `${x.onHand} on shelf`]);
  return [
    h('div', { class: 'head' }, h('h1', { text: 'Find a product' }), h('p', { text: 'What is on the shelf, how fast it sells, and what it costs.' })),
    h('input', { type: 'search', id: 'q', class: 'search', placeholder: 'Type a name or supplier', 'aria-label': 'Search products', value: ui.q, maxlength: 60, autocomplete: 'off', oninput: (e) => { ui.q = e.target.value; ui.more = PAGE; draw(); } }),
    q ? null : h('div', { class: 'seg', role: 'group', 'aria-label': 'Which products' }, FILTERS.map(([id, label]) => h('button', { type: 'button', 'aria-pressed': String(ui.show === id), onclick: () => { ui.show = id; ui.more = PAGE; draw(); } }, label))),
    h('p', { class: 'quiet', text: `${rows.length.toLocaleString('en-IN')} product${rows.length === 1 ? '' : 's'}, fastest selling first` }),
    rows.length ? h('ul', { class: 'card rows' }, rows.slice(0, ui.more).map((x) => { const [tone, text] = chip(x); return h('li', {},
      h('span', {}, h('b', { text: x.name }), h('small', {}, h('em', { class: 'chip ' + tone, text }), `${sells(x)} · ${x.cost ? rs(x.cost) : 'no price'}`)),
      inOrder.has(x.key) ? h('span', { class: 'added' }, icon('check'), 'In order') : h('button', { type: 'button', class: 'ghost', onclick: () => add(x, x.meta.pack || 1) }, 'Add')); }))
      : h('p', { class: 'card', text: 'Nothing here.' }),
    rows.length > ui.more ? h('button', { type: 'button', class: 'ghost big', onclick: () => { ui.more += PAGE * 2; draw(); } }, `Show more (${(rows.length - ui.more).toLocaleString('en-IN')} left)`) : null,
  ];
}
function data(p) {
  const row = (a, b) => h('li', {}, h('span', { text: a }), h('b', { text: b }));
  const invoices = p.all.filter((x) => x.last).length, earlier = (state.stockDates || []).filter((d) => d !== state.stockDate);
  const n = p.check.reduce((t, c) => t + c.items.length, 0);
  const fold = (flag, label, body) => h('section', { class: 'card fold' }, h('button', { type: 'button', 'aria-expanded': String(ui[flag]), onclick: () => { ui[flag] = !ui[flag]; draw(); } }, h('b', { text: label }), icon('next')), ui[flag] ? body() : null);
  return [
    h('div', { class: 'head' }, h('h1', { text: 'Your data' }), h('p', { text: 'Every new file is added on top of what is already here.' })),
    messages(),
    h('section', { class: 'card' }, h('ul', { class: 'facts' },
      row('Stock on the shelf', `as on ${C.dateText(state.stockDate)}`),
      earlier.length ? row('Earlier stock files', earlier.map(C.dateText).join(', ')) : null,
      state.periods.map((x, i) => row(i ? 'Sales added on top' : 'Sales', `${C.dateText(x.from)} to ${C.dateText(x.to)}`)),
      row('Products', p.all.length.toLocaleString('en-IN')),
      row('Purchase invoices', invoices ? `${invoices} products` : 'not given yet')),
      h('button', { type: 'button', class: 'primary big', onclick: pick }, icon('plus'), 'Add the next files'),
      p.lastSale ? h('p', { class: 'quiet', text: `Next time: that day's stock file, and sales from ${C.dateText(p.lastSale + C.DAY)} onward.` }) : null),
    n ? fold('problems', `Problems found in your files: ${n}`, () => p.check.map((c) => [h('h2', { text: `${c.title} (${c.items.length})` }), h('p', { class: 'quiet', text: c.why }),
      h('ul', { class: 'rows' }, c.items.map((i) => h('li', {}, h('span', {}, h('b', { text: i.name }), h('small', { text: i.note })))))])) : null,
    state.agreed ? fold('agreed', 'What was agreed with the shop', () => h('ol', { class: 'agreed' }, state.agreed.map((t) => h('li', { text: t })))) : null,
    h('div', { class: 'foot' }, localStorage.getItem(UNDO) ? h('button', { type: 'button', class: 'ghost', onclick: undo }, 'Undo last files') : null, h('button', { type: 'button', class: 'ghost', onclick: removeHere }, 'Remove data from this phone')),
  ];
}
const TABS = [['home', 'Home', home], ['order', 'Order', order], ['find', 'Find', find], ['data', 'Data', data]];

// ---------- before there is data ----------
function welcome() {
  const head = h('div', { class: 'head' }, h('h1', { text: 'Never run out of what sells.' }), h('p', { text: 'WOKO reads your stock and sales and tells you what to order, and from whom.' }));
  if (!sealed) return [head, messages(), h('section', { class: 'card' }, h('p', { text: 'Add the stock summary report and the item sales report from your billing app. They are read on this device only.' }), h('button', { type: 'button', class: 'primary big', onclick: pick }, icon('plus'), 'Choose both files'))];
  const input = h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'off', maxlength: 24, 'aria-label': 'Shop code' });
  const msg = h('p', { class: 'msg bad', role: 'alert', hidden: true });
  const btn = h('button', { type: 'submit', class: 'primary big' }, 'Open');
  const form = h('form', { class: 'card gate' }, h('label', {}, h('span', { text: 'Shop code' }), input), btn, msg);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); btn.textContent = 'Opening…'; msg.hidden = true;
    try { const s = await openSealed(input.value.trim()); ui.msg = []; keep(s); }
    catch { btn.textContent = 'Open'; msg.textContent = 'That code is not right.'; msg.hidden = false; input.value = ''; input.focus(); }
  });
  return [head, form, h('button', { type: 'button', class: 'ghost big', onclick: pick }, 'Use my own files instead')];
}

let drawn = null;
function draw() {
  const has = !!state.stockDate, main = $('main'), focus = document.activeElement?.id, y = window.scrollY;
  const p = has ? C.plan(state) : null;
  const body = has ? TABS.find((t) => t[0] === ui.tab)[2](p) : ready ? welcome() : h('p', { class: 'quiet', text: 'Opening…' });
  main.replaceChildren(h('div', { class: 'page' + (has && drawn !== ui.tab ? ' enter' : '') }, body));
  drawn = has ? ui.tab : null;
  $('nav').hidden = !has; $('add').hidden = !has;
  if (has) $('nav').replaceChildren(...TABS.map(([id, label]) => h('button', { type: 'button', 'aria-current': ui.tab === id ? 'page' : null, onclick: () => go(id) },
    icon(id === 'home' ? 'home' : id), h('span', { text: label }), id === 'order' && p.items ? h('i', { text: String(p.items) }) : null)));
  if (focus === 'q') { const s = $('q'); s?.focus(); s?.setSelectionRange(s.value.length, s.value.length); }
  window.scrollTo(0, y);
}
$('add').prepend(icon('plus'));
$('add').addEventListener('click', pick);
$('home').addEventListener('click', () => { if (state.stockDate) go('home'); });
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

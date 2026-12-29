// One point: what to buy, so what sells never runs out. All sums are in core.js.
// Data stays in this browser; nothing is uploaded or sent.
import * as C from './core.js';
import { readRows } from './xlsx.js';

const KEY = 'woko-light.v1', UNDO = 'woko-light.undo', PAGE = 20;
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
  order: 'M4 12l16-8-6 16-3-7z', find: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14z M20 20l-4-4',
  data: 'M4 13l2-8h12l2 8 M4 13v6h16v-6h-5l-1 2h-4l-1-2z', plus: 'M12 5v14 M5 12h14', next: 'M9 5l7 7-7 7', check: 'M5 12l5 5L20 7',
};
const icon = (name) => svg('svg', { viewBox: '0 0 24 24', class: 'ic', 'aria-hidden': 'true' }, svg('path', { d: ICONS[name] }));
const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const load = (k) => { try { const s = JSON.parse(localStorage.getItem(k)); return s && s.v === 1 ? s : null; } catch { return null; } };
let state = load(KEY) || C.emptyState();
const ui = { tab: 'order', line: null, q: '', more: PAGE, problems: false, counting: false, msg: [] };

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
function go(tab) {
  if (tab !== ui.tab) history.pushState({ tab }, '');
  Object.assign(ui, { tab, line: null, q: '', more: PAGE, msg: [], counting: false, problems: false }); draw(); window.scrollTo(0, 0);
}
// The phone's Back closes what was opened, instead of leaving the page.
window.addEventListener('popstate', () => {
  const s = history.state || {};
  Object.assign(ui, { tab: s.tab || 'order', counting: !!s.counting, problems: !!s.problems, line: null }); draw();
});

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
  Object.assign(ui, { tab: 'data', q: '', msg: [...bad.map((t) => ['bad', t]), ...notes.map((t) => ['ok', t])] });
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
  localStorage.removeItem(KEY); localStorage.removeItem(UNDO); ui.msg = []; ui.tab = 'order'; keep(C.emptyState());
}

// ---------- order actions ----------
function download(name, text) {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })), download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const day = () => new Date(state.stockDate || Date.now()).toISOString().slice(0, 10);
function markOrdered(sup) {
  const lines = sup.lines.filter((l) => l.qty > 0);
  if (!confirm(`Have you sent ${sup.name} this order? ${lines.length} item${lines.length === 1 ? '' : 's'} will leave the list.`)) return;
  change((s) => { for (const l of lines) s.ordered[l.key] = { qty: l.qty, on: Date.now() }; });
  toast('Done. They come back only if a new stock file says so.');
}
function add(x, qty) { change((s) => { s.edits[x.key] = qty; }); toast('Added to the order'); }
/** A real count replaces the wrong number from the file; the order follows from it. */
function counted(x, n) {
  const buy = C.suggest({ ...x, onHand: n }, state.cover);
  change((s) => { s.stock[x.key].qty = n; delete s.edits[x.key]; });
  toast(buy ? `Added to the order: ${buy}` : 'Enough on the shelf. Nothing to buy.');
}

// ---------- pieces ----------
const sells = (l) => (l.month >= 1 ? `sells ${Math.round(l.month)} a month` : l.month > 0 ? 'sells under 1 a month' : 'no sales');
const left = (l) => (l.onHand <= 0 ? 'None left' : `${l.onHand} left`);
const nth = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
function stepper(l) {
  const set = (v) => change((s) => { s.edits[l.key] = Math.max(0, Math.min(9999, Math.round(v))); });
  const step = l.meta.pack || 1;
  return h('span', { class: 'step' },
    h('button', { type: 'button', 'aria-label': `Less ${l.name}`, onclick: () => set(l.qty - step) }, '−'),
    h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 9999, value: l.qty, 'aria-label': `How many ${l.name} to buy`, onchange: (e) => set(Number(e.target.value) || 0) }),
    h('button', { type: 'button', 'aria-label': `More ${l.name}`, onclick: () => set(l.qty + step) }, '+'));
}
// The price facts and settings sit behind a tap, so the list stays short.
function details(l, suppliers) {
  const num = (label, name, hint) => h('label', {}, h('span', { text: label }), h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 999, value: l.meta[name] || '', placeholder: hint, onchange: (e) => setMeta(l.key, name, Math.max(0, Math.round(Number(e.target.value) || 0))) }));
  const fact = (a, b) => h('div', {}, h('dt', { text: a }), h('dd', { text: b }));
  return h('div', { class: 'more' },
    h('dl', { class: 'money' },
      fact('You pay', l.cost ? rs(l.cost) : 'missing'), fact('MRP', l.price ? rs(l.price) : 'missing'),
      fact('Last bill', l.last ? rs(l.last.price) : 'none yet'), fact('Bill before', l.before ? rs(l.before.price) : 'none yet')),
    h('label', {}, h('span', { text: l.guessed ? 'Supplier (guessed from the name)' : 'Supplier' }), h('input', { type: 'text', maxlength: 40, value: l.supplier, list: 'sups', onchange: (e) => setMeta(l.key, 'supplier', e.target.value.trim().slice(0, 40)) })),
    num('Always keep at least', 'min', '0'), num('Comes in packs of', 'pack', '1'),
    l.gst != null || l.code ? h('p', { text: [l.gst != null ? `Price includes ${l.gst}% GST` : '', l.code ? `code ${l.code}` : ''].filter(Boolean).join(' · ') }) : null,
    h('datalist', { id: 'sups' }, suppliers.map((n) => h('option', { value: n }))));
}
function line(l, suppliers) {
  const open = ui.line === l.key, up = C.flag(l);
  return h('li', { class: 'line' + (l.qty ? '' : ' zero') },
    h('button', { type: 'button', class: 'name', 'aria-expanded': String(open), onclick: () => { ui.line = open ? null : l.key; draw(); } },
      h('b', { text: l.name }),
      h('span', {}, h('em', { class: l.onHand <= 0 ? 'bad' : 'warn', text: left(l) }), ` · ${sells(l)}`),
      l.season ? h('span', { class: 'note', text: 'Seasonal: check before buying' }) : null,
      up ? h('span', { class: 'rise', text: up }) : null),
    stepper(l),
    open ? details(l, suppliers) : null);
}
function supplier(s, names) {
  return h('section', { class: 'sup' },
    h('h2', { class: 'tag' }, h('span', { text: s.name }), h('b', { text: rs(s.cost) })),
    h('ul', { class: 'lines' }, s.lines.map((l) => line(l, names))),
    h('div', { class: 'acts' },
      h('a', { class: 'primary big', href: 'https://wa.me/?text=' + encodeURIComponent(C.orderText(s)), target: '_blank', rel: 'noopener noreferrer' }, icon('order'), `Send to ${s.name} on WhatsApp`),
      h('button', { type: 'button', class: 'link', onclick: () => markOrdered(s) }, 'I have ordered this'),
      h('button', { type: 'button', class: 'link', onclick: () => download(`order-${s.name.replace(/[^\w-]+/g, '-')}-${day()}.csv`, C.orderCsv([s])) }, 'Excel')));
}
const fold = (flag, label, body) => h('section', { class: 'card fold' }, h('button', { type: 'button', 'aria-expanded': String(ui[flag]), onclick: () => { if (ui[flag]) return history.back(); history.pushState({ tab: ui.tab, [flag]: true }, ''); ui[flag] = true; draw(); } }, h('b', { text: label }), icon('next')), ui[flag] ? body() : null);
const messages = () => {
  const good = ui.msg.filter((m) => m[0] === 'ok').map((m) => m[1]).join(' ');
  return [ui.msg.filter((m) => m[0] === 'bad').map(([, t]) => h('p', { class: 'msg bad', role: 'alert', text: t })), good ? h('p', { class: 'msg ok', text: good }) : null];
};

// ---------- the three places ----------
function order(p) {
  const names = [...new Set(p.all.map((x) => x.supplier))].sort();
  const things = p.items === 1 ? 'thing' : 'things';
  return [
    h('div', { class: 'head' },
      h('p', { class: 'why', text: 'Never run out of what sells.' }),
      h('h1', { text: p.items ? `Buy ${p.items} ${things}` : 'Nothing to buy now' }),
      h('p', { text: p.items ? `${rs(p.cost)} to pay · ${rs(p.mrp)} at MRP` : 'Everything that sells has a month of stock.' }),
      h('p', { class: 'quiet', text: `A month's sales, minus your shelf on ${C.dateText(state.stockDate).replace(/ \d{4}$/, '')}.` })),
    p.warnings.map((t) => h('p', { class: 'msg bad', text: t })),
    p.count.length ? fold('counting', `First, count ${p.count.length} things on the shelf`, () => [
      h('p', { class: 'quiet', text: 'Your stock file shows less than zero for these. Type how many you really have.' }),
      h('ul', { class: 'rows' }, p.count.map((x) => h('li', {}, h('span', {}, h('b', { text: x.name }), h('small', { text: sells(x) })),
        h('input', { class: 'count', type: 'number', inputmode: 'numeric', min: 0, max: 9999, placeholder: 'How many?', 'aria-label': `How many ${x.name} are on the shelf`, onchange: (e) => { if (e.target.value !== '') counted(x, Math.max(0, Math.round(Number(e.target.value) || 0))); } }))))]) : null,
    p.suppliers.map((s) => supplier(s, names)),
    p.marked.length ? h('section', { class: 'card' }, h('h2', { text: `Already ordered: ${p.marked.length}` }),
      h('ul', { class: 'rows' }, p.marked.map((l) => h('li', {}, h('span', {}, h('b', { text: l.name }), h('small', { text: `${l.qty} pcs` })), h('button', { type: 'button', class: 'link', onclick: () => change((s) => { delete s.ordered[l.key]; }) }, 'Undo'))))) : null,
    p.items ? h('button', { type: 'button', class: 'ghost big', onclick: () => download(`order-all-${day()}.csv`, C.orderCsv(p.suppliers)) }, 'Excel of everything') : null,
  ];
}
function find(p) {
  const q = ui.q.trim().toLowerCase(), inOrder = new Set(p.suppliers.flatMap((s) => s.lines.filter((l) => l.qty > 0).map((l) => l.key)));
  const rows = p.all.filter((x) => (q ? x.name.toLowerCase().includes(q) || x.supplier.toLowerCase().includes(q) : x.month >= C.CUTOFF && x.onHand < x.month))
    .sort((a, b) => b.month - a.month || a.name.localeCompare(b.name));
  return [
    h('div', { class: 'head' }, h('h1', { text: 'Find a product' })),
    h('input', { type: 'search', id: 'q', class: 'search', placeholder: 'Type a name', 'aria-label': 'Search products', value: ui.q, maxlength: 60, autocomplete: 'off', oninput: (e) => { ui.q = e.target.value; ui.more = PAGE; draw(); } }),
    h('p', { class: 'quiet', text: q ? nth(rows.length, 'product') : `Running out now: ${rows.length}. Type to see any product.` }),
    rows.length ? h('ul', { class: 'card rows' }, rows.slice(0, ui.more).map((x) => h('li', {},
      h('span', {}, h('b', { text: x.name }), h('small', { text: `${x.onHand < 0 ? 'Needs a count' : left(x)} · ${sells(x)} · ${x.cost ? rs(x.cost) : 'no price'}` })),
      inOrder.has(x.key) ? h('span', { class: 'added' }, icon('check'), 'In order') : h('button', { type: 'button', class: 'ghost', onclick: () => add(x, x.meta.pack || 1) }, 'Buy'))))
      : h('p', { class: 'card', text: 'Nothing found.' }),
    rows.length > ui.more ? h('button', { type: 'button', class: 'ghost big', onclick: () => { ui.more += PAGE * 2; draw(); } }, 'Show more') : null,
  ];
}
function data(p) {
  const row = (a, b) => h('li', {}, h('span', { text: a }), h('b', { text: b }));
  const invoices = p.all.filter((x) => x.last).length;
  const n = p.check.reduce((t, c) => t + c.items.length, 0);
  return [
    h('div', { class: 'head' }, h('h1', { text: 'Your files' }), h('p', { text: 'Add new ones every week. They go on top of the old ones.' })),
    messages(),
    h('section', { class: 'card' }, h('ul', { class: 'facts' },
      row('Shelf counted on', C.dateText(state.stockDate)),
      state.periods.map((x, i) => row(i ? 'and sales' : 'Sales', `${C.dateText(x.from)} to ${C.dateText(x.to)}`)),
      row('Products', p.all.length.toLocaleString('en-IN')),
      row('Purchase bills', invoices ? `${invoices} products` : 'not given yet')),
      h('button', { type: 'button', class: 'primary big', onclick: pick }, icon('plus'), 'Add the next files'),
      p.lastSale ? h('p', { class: 'quiet', text: `Next time: that day's stock report, and sales from ${C.dateText(p.lastSale + C.DAY)}.` }) : null),
    n ? fold('problems', `Mistakes in your files: ${n}`, () => p.check.map((c) => [h('h2', { text: `${c.title} (${c.items.length})` }), h('p', { class: 'quiet', text: c.why }),
      h('ul', { class: 'rows' }, c.items.map((i) => h('li', {}, h('span', {}, h('b', { text: i.name }), h('small', { text: i.note })))))])) : null,
    h('div', { class: 'foot' }, localStorage.getItem(UNDO) ? h('button', { type: 'button', class: 'link', onclick: undo }, 'Undo last files') : null, h('button', { type: 'button', class: 'link', onclick: removeHere }, 'Remove data from this phone')),
  ];
}
const TABS = [['order', 'Order', order], ['find', 'Find', find], ['data', 'Files', data]];

// ---------- before there is data ----------
function welcome() {
  const head = h('div', { class: 'head' }, h('p', { class: 'why', text: 'So you never run out of what sells.' }), h('h1', { text: 'What should you buy?' }));
  if (!sealed) return [head, messages(), h('section', { class: 'card' }, h('p', { text: 'Add the stock report and the sales report from your billing app. They are read on this device only.' }), h('button', { type: 'button', class: 'primary big', onclick: pick }, icon('plus'), 'Choose both files'))];
  const input = h('input', { type: 'password', inputmode: 'numeric', autocomplete: 'off', maxlength: 24, 'aria-label': 'Shop code' });
  const msg = h('p', { class: 'msg bad', role: 'alert', hidden: true });
  const btn = h('button', { type: 'submit', class: 'primary big' }, 'Open');
  const form = h('form', { class: 'card gate' }, h('label', {}, h('span', { text: 'Shop code' }), input), btn, msg);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); btn.textContent = 'Opening…'; msg.hidden = true;
    try { const s = await openSealed(input.value.trim()); ui.msg = []; keep(s); }
    catch { btn.textContent = 'Open'; msg.textContent = 'That code is not right.'; msg.hidden = false; input.value = ''; input.focus(); }
  });
  return [head, form, h('button', { type: 'button', class: 'link', onclick: pick }, 'Use my own files instead')];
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
    icon(id), h('span', { text: label }), id === 'order' && p.items ? h('i', { text: String(p.items) }) : null)));
  if (focus === 'q') { const s = $('q'); s?.focus(); s?.setSelectionRange(s.value.length, s.value.length); }
  window.scrollTo(0, y);
}
$('add').prepend(icon('plus'));
$('add').addEventListener('click', pick);
$('home').addEventListener('click', () => { if (state.stockDate) go('order'); });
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

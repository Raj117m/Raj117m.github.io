// The whole ordering logic, with no screen code. The rule the owners asked for:
//   order = what sells in a month (or the period chosen) - what is on the shelf.
// Nothing here sends or places anything: it only suggests.

export const DAY = 86400000;
const num = (v) => { if (typeof v === 'number') return Number.isFinite(v) ? v : 0; const n = parseFloat(String(v ?? '').replace(/[₹,\s]/g, '')); return Number.isFinite(n) ? n : 0; };
const lc = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
/** The billing export breaks some quotes and dashes. Show them properly. */
export const tidy = (n) => String(n ?? '').replace(/â€“/g, '–').replace(/â€™/g, '’').replace(/â€(œ|\u009d)?/g, '"').replace(/\s+/g, ' ').trim();
export const keyOf = (n) => tidy(n).toLowerCase();

// ---------- reading a report ----------
function dmy(s) { const m = String(s).match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/); if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1]); const i = String(s).match(/(\d{4})-(\d{2})-(\d{2})/); return i ? Date.UTC(+i[1], +i[2] - 1, +i[3]) : null; }
const excelDate = (v) => (typeof v === 'number' && v > 30000 && v < 80000 ? Math.round((v - 25569) * DAY) : dmy(v));

/** rows -> { kind: 'stock'|'sales'|'purchases', from, to, items } or { error } */
export function detect(rows) {
  let from = null, to = null;
  for (const r of rows.slice(0, 15)) {
    const m = String(r?.[0] ?? '').match(/(\d{1,2}\/\d{1,2}\/\d{4})\s*-\s*(\d{1,2}\/\d{1,2}\/\d{4})/);
    if (m) { from = dmy(m[1]); to = dmy(m[2]); }
  }
  const h = rows.findIndex((r, i) => i < 40 && r && r.some((c) => /^(item |product )?name$/.test(lc(c))));
  if (h < 0) return { error: 'No "Name" or "Item Name" column found in this file.' };
  const head = rows[h].map(lc);
  const find = (re, not) => head.findIndex((c) => re.test(c) && !(not && not.test(c)));
  const cName = find(/^(item |product )?name$/);
  const body = rows.slice(h + 1).filter((r) => r && r[cName] != null && String(r[cName]).trim() && !/^total\b/i.test(String(r[cName]).trim()));
  const col = (r, i) => (i >= 0 ? r[i] : null);
  const cDate = find(/date/), cSupplier = find(/supplier|party|vendor/), cRate = find(/rate|unit price|purchase price|^price/);
  if (cDate >= 0 && cRate >= 0) {
    const cQty = find(/qty|quantity/);
    const items = body.map((r) => ({ name: tidy(r[cName]), date: excelDate(col(r, cDate)), supplier: tidy(col(r, cSupplier)), price: num(col(r, cRate)), qty: num(col(r, cQty)) })).filter((x) => x.date && x.price > 0);
    return items.length ? { kind: 'purchases', items } : { error: 'This looks like a purchase file, but no row has a date and a price.' };
  }
  const cSold = find(/sales quantity|units sold|^sold$|sales qty/);
  if (cSold >= 0) return { kind: 'sales', from, to, items: body.map((r) => ({ name: tidy(r[cName]), sold: num(r[cSold]) })) };
  const cStock = find(/stock qty|quantity|qty|^stock$|in stock/, /value|sales|purchase/);
  if (cStock < 0) return { error: 'Found names, but no "Stock qty" and no "Sales Quantity" column.' };
  const cCost = find(/purchase price|cost/), cPrice = find(/selling price|sale price|^price$|mrp/), cValue = find(/stock value/), cCode = find(/item code|^code$/);
  return { kind: 'stock', from, to: to ?? from, items: body.map((r) => ({ name: tidy(r[cName]), code: String(col(r, cCode) ?? ''), cost: num(col(r, cCost)), price: num(col(r, cPrice)), qty: num(r[cStock]), value: num(col(r, cValue)) })) };
}

/** Rows with the same name become one product. Differences are kept and shown, not hidden. */
export function mergeStock(items) {
  const out = {};
  for (const it of items) {
    const k = keyOf(it.name); if (!k) continue;
    const p = out[k] || (out[k] = { name: it.name, code: it.code, qty: 0, cost: 0, price: 0, gst: null, prices: [], rows: 0 });
    p.rows++; p.qty += it.qty;
    if ((it.qty > 0 || !p.cost) && it.cost > 0) p.cost = it.cost;
    if ((it.qty > 0 || !p.price) && it.price > 0) p.price = it.price;
    if (it.cost > 0 && !p.prices.some(([c, s]) => c === it.cost && s === it.price)) p.prices.push([it.cost, it.price]);
    if (it.qty > 0 && it.value > 0 && it.cost > 0) { // stock value is without tax, purchase price is with it
      const g = (it.cost * it.qty / it.value - 1) * 100, near = [0, 3, 5, 12, 18, 28].find((x) => Math.abs(x - g) < 0.6);
      if (near != null) p.gst = near;
    }
  }
  return out;
}

// ---------- the saved record ----------
export const emptyState = () => ({ v: 1, stockDate: null, stock: {}, periods: [], purchases: {}, meta: {}, ordered: {}, edits: {}, cover: 1 });
export const days = (p) => Math.round((p.to - p.from) / DAY) + 1;
export const dateText = (t) => (t ? new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—');

/** Add one report. Returns { state, notes } and never changes the old state, or { error }. */
export function addReport(old, rep) {
  const state = structuredClone(old), notes = [];
  if (rep.kind === 'purchases') {
    for (const x of rep.items) {
      const k = keyOf(x.name), list = state.purchases[k] || (state.purchases[k] = []);
      if (!list.some((y) => y.date === x.date && y.price === x.price)) list.push({ date: x.date, price: x.price, supplier: x.supplier });
      list.sort((a, b) => b.date - a.date); list.length = Math.min(list.length, 6);
    }
    notes.push(`Purchase prices added for ${new Set(rep.items.map((x) => keyOf(x.name))).size} products.`);
    return { state, notes };
  }
  if (rep.kind === 'stock') {
    if (!rep.to) return { error: 'This stock file has no date in it ("Dated: dd/mm/yyyy").' };
    if (state.stockDate && rep.to < state.stockDate) return { error: `This stock is from ${dateText(rep.to)}. You already have newer stock, from ${dateText(state.stockDate)}.` };
    const next = mergeStock(rep.items);
    if (state.stockDate && rep.to > state.stockDate) { // empty then and empty now: those days say nothing about demand
      const gap = Math.round((rep.to - state.stockDate) / DAY);
      for (const k in next) if (next[k].qty <= 0 && state.stock[k]?.qty <= 0) (state.meta[k] || (state.meta[k] = {})).emptyDays = (state.meta[k]?.emptyDays || 0) + gap;
      state.ordered = {}; state.edits = {};
    }
    state.stock = next; state.stockDate = rep.to;
    state.stockDates = [...new Set([...(state.stockDates || []), rep.to])].slice(-60);
    const two = Object.values(next).filter((p) => p.rows > 1).length;
    notes.push(`Stock of ${Object.keys(next).length} products, as on ${dateText(rep.to)}.`);
    if (two) notes.push(`${two} names were on more than one row. Their counts are added together.`);
    return { state, notes };
  }
  if (!rep.from || !rep.to) return { error: 'This sales file has no dates in it ("Dated: dd/mm/yyyy - dd/mm/yyyy").' };
  const sold = {};
  for (const it of rep.items) { const k = keyOf(it.name); if (k) sold[k] = (sold[k] || 0) + it.sold; }
  const period = { from: rep.from, to: rep.to, sold };
  if (state.periods.some((p) => p.from === rep.from && p.to === rep.to)) return { error: 'Sales for these exact days are already added.' };
  if (state.periods.every((p) => rep.from <= p.from && rep.to >= p.to)) state.periods = [period]; // a longer report that contains the old ones replaces them
  else {
    if (state.periods.some((p) => rep.from <= p.to && rep.to >= p.from)) return { error: `Some of these days are already counted. Export sales from ${dateText(Math.max(...state.periods.map((p) => p.to)) + DAY)} onward.` };
    const last = Math.max(...state.periods.map((p) => p.to));
    const gap = Math.round((rep.from - last) / DAY) - 1;
    if (gap > 0) notes.push(`${gap} day${gap === 1 ? '' : 's'} between the last file and this one are not covered. The average uses only the days you sent.`);
    state.periods.push(period);
    state.periods.sort((a, b) => a.from - b.from);
  }
  notes.push(`Sales from ${dateText(rep.from)} to ${dateText(rep.to)} added.`);
  return { state, notes };
}

// ---------- what to order ----------
const SEASON = /christmas|x-?mas|santa|reindeer|snow|diya|diwali|rakhi|holi|ganesh|valentine|new year/i;
export const CUTOFF = 1; // sells at least this many a month to be suggested by itself
const guess = (name) => (name.split(/[\s-]/)[0] || '').toUpperCase();

export function products(state) {
  const total = state.periods.reduce((n, p) => n + days(p), 0);
  const firsts = {};
  for (const k in state.stock) { const g = guess(state.stock[k].name); firsts[g] = (firsts[g] || 0) + 1; }
  return Object.entries(state.stock).map(([k, s]) => {
    const meta = state.meta[k] || {}, bought = state.purchases[k] || [];
    let sold = 0; for (const p of state.periods) sold += p.sold[k] || 0;
    sold = Math.max(0, sold); // returns can make it negative
    const d = Math.max(30, total - (meta.emptyDays || 0));
    const month = total ? (sold / d) * 30.4 : 0;
    const g = guess(s.name);
    const supplier = meta.supplier || bought[0]?.supplier || (firsts[g] >= 3 ? g : 'Other');
    return { key: k, ...s, onHand: s.qty, sold, month, supplier, guessed: !meta.supplier && !bought[0]?.supplier, meta, last: bought[0] || null, before: bought[1] || null, season: SEASON.test(s.name) };
  });
}

export function suggest(p, cover) {
  if (p.onHand < 0) return 0; // the count is wrong: count it first
  const min = p.meta.min || 0, pack = p.meta.pack || 1;
  let want = p.month >= CUTOFF ? Math.round(p.month * cover) : 0;
  want = Math.max(want, min);
  const need = want - p.onHand;
  return need > 0 ? Math.ceil(need / pack) * pack : 0;
}

/** Everything the screen shows: the order by supplier, what to count, and problems in the files. */
export function plan(state) {
  const all = products(state), order = [], marked = [];
  for (const p of all) {
    const auto = suggest(p, state.cover), qty = state.edits[p.key] ?? auto;
    const line = { ...p, auto, qty, urgent: p.onHand <= 0 };
    if (state.ordered[p.key]) marked.push({ ...line, ...state.ordered[p.key] });
    else if (qty > 0 || (auto > 0 && state.edits[p.key] === 0)) order.push(line);
  }
  const by = new Map();
  for (const l of order) (by.get(l.supplier) || by.set(l.supplier, []).get(l.supplier)).push(l);
  const suppliers = [...by].map(([name, lines]) => {
    lines.sort((a, b) => b.urgent - a.urgent || b.month - a.month || a.name.localeCompare(b.name));
    return { name, lines, urgent: lines.filter((l) => l.urgent && l.qty > 0).length, ...totals(lines) };
  }).sort((a, b) => b.urgent - a.urgent || b.cost - a.cost);
  // selling well but the count is below zero: they are probably empty, so they must not hide in a side list
  const count = all.filter((p) => p.onHand < 0 && p.month >= CUTOFF && !state.ordered[p.key] && state.edits[p.key] == null).sort((a, b) => b.month - a.month);

  const names = new Set(Object.keys(state.stock));
  const unknown = new Map();
  for (const per of state.periods) for (const k in per.sold) if (!names.has(k)) unknown.set(k, (unknown.get(k) || 0) + per.sold[k]);
  const lastSale = state.periods.length ? Math.max(...state.periods.map((p) => p.to)) : null;
  const check = [
    { id: 'negative', title: 'Stock shows below zero', why: 'Count these on the shelf. No order is suggested for them.', items: all.filter((p) => p.onHand < 0).map((p) => ({ name: p.name, note: `file says ${p.onHand}` })) },
    { id: 'two', title: 'One name, two prices', why: 'Your file has the same name with different prices. Give them different names in the billing app.', items: all.filter((p) => p.prices.length > 1).map((p) => ({ name: p.name, note: p.prices.map(([c, s]) => `buy ₹${c}, MRP ₹${s}`).join(' and ') })) },
    { id: 'noprice', title: 'Price missing', why: 'Add the price in the billing app.', items: all.filter((p) => !p.cost || !p.price).map((p) => ({ name: p.name, note: !p.cost && !p.price ? 'no purchase price, no MRP' : !p.cost ? 'no purchase price' : 'no MRP' })) },
    { id: 'unknown', title: 'Sold, but not in the stock file', why: 'The name differs between the two files, so these sales are not counted.', items: [...unknown].map(([name, n]) => ({ name, note: `${n} sold` })) },
    { id: 'loss', title: 'MRP is below purchase price', why: 'Check these two prices.', items: all.filter((p) => p.cost && p.price && p.price < p.cost).map((p) => ({ name: p.name, note: `buy ₹${p.cost}, MRP ₹${p.price}` })) },
  ].filter((c) => c.items.length);
  const warnings = [];
  if (state.stockDate && lastSale && Math.abs(state.stockDate - lastSale) > 2 * DAY) warnings.push(`Stock is as on ${dateText(state.stockDate)} but sales end on ${dateText(lastSale)}. Export both on the same day.`);
  return { suppliers, count, marked, check, warnings, all, lastSale, firstSale: state.periods.length ? Math.min(...state.periods.map((p) => p.from)) : null, ...totals(order) };
}

export function totals(lines) {
  let pieces = 0, cost = 0, mrp = 0, items = 0, noPrice = 0;
  for (const l of lines) { if (l.qty <= 0) continue; items++; pieces += l.qty; cost += l.qty * l.cost; mrp += l.qty * l.price; if (!l.cost) noPrice++; }
  return { items, pieces, cost, mrp, noPrice };
}

/** Purchase price went up since the time before, or the margin fell. */
export function flag(l) {
  if (!l.last || !l.before) return null;
  if (l.last.price <= l.before.price) return null;
  const m = (c) => (l.price ? Math.round((1 - c / l.price) * 100) : null);
  return `Price up: ₹${l.before.price} → ₹${l.last.price}` + (l.price ? `, margin ${m(l.before.price)}% → ${m(l.last.price)}%` : '');
}

// ---------- sharing ----------
export function orderText(sup) {
  const rows = sup.lines.filter((l) => l.qty > 0);
  const t = totals(rows);
  return [`Order for ${sup.name}`, ...rows.map((l, i) => `${i + 1}. ${l.name} - ${l.qty} pcs${l.cost ? ` @ ₹${l.cost}` : ''}`), `Total: ${t.pieces} pcs, ₹${Math.round(t.cost).toLocaleString('en-IN')}${t.noPrice ? ` (${t.noPrice} without price)` : ''}`].join('\n');
}
/** A cell that starts like a formula is made plain text, so a product name can never run in Excel. */
const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s) && typeof v !== 'number') s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function orderCsv(suppliers) {
  const rows = [['Supplier', 'Product', 'Item code', 'In stock', 'Sells a month', 'Order qty', 'Purchase price (with GST)', 'Last purchase price', 'Price before that', 'Value at purchase price', 'MRP', 'Value at MRP']];
  for (const s of suppliers) for (const l of s.lines) if (l.qty > 0) rows.push([s.name, l.name, l.code, l.onHand, Math.round(l.month * 10) / 10, l.qty, l.cost || '', l.last?.price ?? '', l.before?.price ?? '', l.cost ? l.qty * l.cost : '', l.price || '', l.price ? l.qty * l.price : '']);
  return '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
}

// Reads an Excel (.xlsx) or CSV file in the browser. Nothing is uploaded anywhere.

// ---------- CSV ----------
export function csvRows(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/, 1)[0] || '';
  const sep = [',', ';', '\t'].map((s) => [s, first.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.map((r) => r.map((v) => (v === '' ? null : v.trim())));
}

// ---------- XLSX (a zip of XML files) ----------
function zipEntries(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let e = u8.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('This does not look like an Excel (.xlsx) file.');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true);
  const out = new Map(), dec = new TextDecoder();
  for (let i = 0; i < n && dv.getUint32(p, true) === 0x02014b50; i++) {
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    out.set(dec.decode(u8.subarray(p + 46, p + 46 + nl)), { method, csize, off });
    p += 46 + nl + xl + cl;
  }
  return out;
}
async function entryText(u8, ent) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const start = ent.off + 30 + dv.getUint16(ent.off + 26, true) + dv.getUint16(ent.off + 28, true);
  const data = u8.subarray(start, start + ent.csize);
  if (ent.method === 0) return new TextDecoder().decode(data);
  if (ent.method !== 8) throw new Error('This Excel file uses a compression the page cannot read. Save it again as .xlsx or as CSV.');
  const out = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const bytes = await new Response(out).arrayBuffer();
  if (bytes.byteLength > 40 * 1024 * 1024) throw new Error('That file unpacks to something too big to be a report.');
  return new TextDecoder().decode(bytes);
}
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d)).replace(/&amp;/g, '&');
const colIndex = (ref) => { let n = 0; for (const c of ref.match(/^[A-Z]+/)[0]) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };

export async function xlsxRows(u8) {
  const files = zipEntries(u8);
  const sheets = [...files.keys()].filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]));
  if (!sheets.length) throw new Error('No sheet found in this Excel file.');
  const strings = [];
  if (files.has('xl/sharedStrings.xml')) {
    const xml = await entryText(u8, files.get('xl/sharedStrings.xml'));
    for (const m of xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) strings.push(unxml([...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1]).join('')));
  }
  const xml = await entryText(u8, files.get(sheets[0]));
  const rows = [];
  for (const rm of xml.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const cells = [];
    for (const cm of (rm[1] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /\br="([A-Z]+\d+)"/.exec(cm[1]), t = /\bt="(\w+)"/.exec(cm[1]);
      if (!ref || cm[2] == null) continue;
      const v = /<v>([\s\S]*?)<\/v>/.exec(cm[2]);
      let val = null;
      if (t && t[1] === 'inlineStr') val = unxml([...cm[2].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((x) => x[1]).join(''));
      else if (v) {
        if (t && t[1] === 's') val = strings[+v[1]] ?? null;
        else if (t && (t[1] === 'str' || t[1] === 'e')) val = unxml(v[1]);
        else { const n = Number(v[1]); val = Number.isFinite(n) ? n : unxml(v[1]); }
      }
      cells[colIndex(ref[1])] = val;
    }
    rows.push(Array.from(cells, (x) => (x === undefined ? null : x)));
  }
  return rows;
}

export async function readRows(file) {
  if (file.size > 8 * 1024 * 1024) throw new Error('That file is bigger than 8 MB.');
  const name = file.name.toLowerCase(), buf = await file.arrayBuffer();
  if (name.endsWith('.xlsx')) return xlsxRows(new Uint8Array(buf));
  if (name.endsWith('.csv') || name.endsWith('.txt')) return csvRows(new TextDecoder().decode(buf));
  if (name.endsWith('.xls')) throw new Error('Old .xls files cannot be read. Open it in Excel and use Save As, then pick .xlsx or CSV.');
  throw new Error('Pick an Excel (.xlsx) or a CSV file.');
}


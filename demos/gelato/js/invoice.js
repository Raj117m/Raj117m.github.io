/* Draws the invoice carried after the # in the link and turns it into a PDF, all on the phone. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const cv = $('#bill'), x = cv.getContext('2d');
const rs = n => '₹' + Number(n).toLocaleString('en-IN');
let d;
try {
  const [no, day, phone, name, ...items] = location.hash.slice(1).split('-');
  const word = t => decodeURIComponent(t.replace(/\+/g, '%20'));
  if (!items.length || !/^\d{6}$/.test(day)) throw 0;
  const l = items.map(it => { const [qty, price, ...rest] = it.split('x'), what = rest.join('x'); const label = /^\d+$/.test(what) ? FLAVOUR_CODES[what - 1] : word(what); if (!label || !(+qty > 0) || !(+price >= 0)) throw 0; return [label, +qty, +price]; });
  d = { s: SHOP_INFO.name, sp: SHOP_INFO.phone, id: 'INV-' + String(+no).padStart(4, '0'), d: new Date(2000 + +day.slice(0, 2), day.slice(2, 4) - 1, +day.slice(4)), n: word(name), p: phone, l, t: l.reduce((sum, [, q, r]) => sum + q * r, 0), q: quoteFor(+no) };
} catch { cv.hidden = true; $('#err').textContent = 'This invoice link is not complete. Please ask the shop to send it again.'; return; }

const text = (t, px, py, size, weight = 500, color = '#4A2412', align = 'left', max = 860) => { x.font = `${weight} ${size}px system-ui,"Segoe UI",sans-serif`; x.fillStyle = color; x.textAlign = align; x.fillText(String(t), px, py, max); };
const rule = (py, dash = []) => { x.strokeStyle = '#4A2412'; x.lineWidth = 3; x.setLineDash(dash); x.beginPath(); x.moveTo(70, py); x.lineTo(930, py); x.stroke(); x.setLineDash([]); };
const wrap = (t, px, py, size, max) => { x.font = `italic 500 ${size}px system-ui,sans-serif`; let line = ''; for (const w of String(t).split(' ')) { if (line && x.measureText(line + ' ' + w).width > max) { text(line, px, py, size, 'italic 600', '#4A2412', 'center'); py += size * 1.4; line = w; } else line = line ? line + ' ' + w : w; } text(line, px, py, size, 'italic 600', '#4A2412', 'center'); return py + size * 1.4; };

const draw = logo => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1000, 1414);
  x.fillStyle = '#FFF6DD'; x.fillRect(0, 0, 1000, 210); x.fillStyle = '#F6A9BC'; x.fillRect(0, 210, 1000, 12);
  if (logo) x.drawImage(logo, 70, 30, 122, 165);
  text(d.s, 215, 110, 48, 800, '#4A2412', 'left', 500); text(d.sp, 215, 155, 28);
  text('INVOICE', 930, 110, 44, 800, '#4A2412', 'right'); text(d.id, 930, 155, 28, 600, '#4A2412', 'right');
  text('Billed to', 70, 290, 24, 600, '#9a7b66'); text(d.n, 70, 335, 38, 800, '#4A2412', 'left', 520); text('Mobile: ' + d.p, 70, 378, 28);
  text('Date', 930, 290, 24, 600, '#9a7b66', 'right'); text(new Date(d.d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), 930, 335, 32, 700, '#4A2412', 'right');
  rule(430); text('Item', 70, 475, 26, 700); text('Qty', 600, 475, 26, 700, '#4A2412', 'right'); text('Rate', 760, 475, 26, 700, '#4A2412', 'right'); text('Amount', 930, 475, 26, 700, '#4A2412', 'right'); rule(500);
  const step = Math.min(56, 450 / Math.max(1, d.l.length)); let y = 500;
  for (const [name, qty, price] of d.l) { y += step; const f = Math.min(28, step * .6); text(name, 70, y, f, 500, '#4A2412', 'left', 450); text(qty, 600, y, f, 500, '#4A2412', 'right'); text(rs(price), 760, y, f, 500, '#4A2412', 'right'); text(rs(qty * price), 930, y, f, 600, '#4A2412', 'right'); }
  rule(y + 35, [10, 10]);
  x.fillStyle = '#FFD96B'; x.fillRect(520, y + 60, 410, 90); text('Total', 545, y + 118, 34, 800); text(rs(d.t), 905, y + 120, 44, 800, '#4A2412', 'right', 250);
  text('Thank you for the gelato love!', 500, 1210, 36, 800, '#4A2412', 'center');
  let qy = 1265; for (const part of String(d.q || '').split('\n')) qy = wrap(part, 500, qy, 27, 840);
  cv.dataset.ready = '1';
};

/* a one-page A4 PDF that holds the drawing above as a picture */
function pdfBlob() {
  const jpg = Uint8Array.from(atob(cv.toDataURL('image/jpeg', 0.92).split(',')[1]), c => c.charCodeAt(0));
  const enc = new TextEncoder(), parts = [], at = [];
  let size = 0;
  const add = v => { const b = typeof v === 'string' ? enc.encode(v) : v; parts.push(b); size += b.length; };
  const obj = (n, body) => { at[n] = size; add(`${n} 0 obj\n${body}\nendobj\n`); };
  const draw = 'q 595 0 0 842 0 0 cm /I Do Q';
  add('%PDF-1.4\n');
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
  obj(3, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</XObject<</I 4 0 R>>>>/Contents 5 0 R>>');
  at[4] = size; add(`4 0 obj\n<</Type/XObject/Subtype/Image/Width 1000/Height 1414/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`); add(jpg); add('\nendstream\nendobj\n');
  obj(5, `<</Length ${draw.length}>>\nstream\n${draw}\nendstream`);
  const xref = size;
  add('xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map(n => String(at[n]).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

const logo = new Image();
const ready = () => { draw(logo.naturalWidth ? logo : null); const a = $('#dl'); try { a.href = URL.createObjectURL(pdfBlob()); a.download = d.id + '.pdf'; a.hidden = false; } catch { /* opened from a file: the drawing still shows */ } window.__pdf = pdfBlob; };
logo.onload = ready; logo.onerror = ready; logo.src = '../img/mascot-walk.png';
document.title = 'Invoice ' + d.id + ' · ' + d.s;
addEventListener('hashchange', () => location.reload());
})();

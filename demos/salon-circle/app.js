// Kora salon offers: the design is from the supplied zip (index.html, style.css, assets untouched). This file is the working logic.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'salon-kora-v1', box = $('#notice'), main = $('main');

/* ---- icons and sample data are read from the designer's screens, once ---- */
const svg = s => $(s)?.outerHTML || '';
const I = {
  brand: svg('.brand svg'), back: svg('.back svg'), tpl: svg('#offer-cut .under svg'), chip: svg('.name-chip svg'), edit: svg('.edit-copy svg'), eye: svg('.preview svg'),
  send: svg('.send-offer svg'), ticks: svg('.meta svg'), fly: svg('.floating svg'), done: svg('.receipt svg'), go: svg('.design svg'), arrow: svg('#sent-cut-all .cta svg'),
  seal: svg('.studio-seal svg'), leftA: svg('.chat-title button svg'), cut: svg('.visit svg'), quick: svg('.quick-reply svg'), up: svg('.send-one svg'),
  search: svg('.search svg'), add: svg('#customers .cta svg'), tick: svg('.consent i svg'), save: svg('#new .cta svg'), empty: svg('#empty-search svg')
};
const OFFERS = {};
for (const k of ['cut', 'colour', 'nails']) {
  const s = $('#offer-' + k), p = $('.poster', s), d = $('#templates .design[data-go="offer-' + k + '"]');
  OFFERS[k] = { discount: $('.discount', p).textContent, name: $('.offer-name', p).textContent, alt: p.getAttribute('aria-label'), copy: $('.copy', s).value, title: $('b', d).textContent, small: $('small', d).textContent };
}
const TERMS = $('#view-cut .terms').innerHTML;
const face = (n, size) => '<i aria-hidden="true" class="face person-' + n + '" style="--portrait:' + size + 'px;--left:' + (n % 3) * 50 + '%;--top:' + Math.floor(n / 3) * 50 + '%"></i>';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const short = s => s ? new Date(s + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
const now = () => new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toLowerCase();

function seed() {
  const people = $$('#customers .contact').map((c, i) => {
    const s = $('#client-' + i), visit = $('.visit', s).textContent.split('·').map(x => x.trim());
    let date = '';
    const msgs = [];
    for (const n of $('.pad', s).children) {
      if (n.classList.contains('dateline')) date = n.textContent;
      else if (n.classList.contains('bubble')) msgs.push({ who: n.classList.contains('them') ? 'them' : 'us', text: n.childNodes[0].textContent.trim(), time: $('.meta', n).textContent.trim(), date });
    }
    const last = new Date(visit[1] + ' 2026'); // the sample dates are in 2026
    return { id: i, name: $('b', c).textContent, face: i, phone: '', masked: $('.chat-title small', s).textContent, last: iso(last), service: visit[2] || '', msgs };
  });
  return { people, copy: { cut: OFFERS.cut.copy, colour: OFFERS.colour.copy, nails: OFFERS.nails.copy }, sent: null };
}
const fresh = seed();
let st; try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
st = st && st.people ? st : fresh;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

/* ---- builders in the design's own classes ---- */
const btn = (cls, label, attr = '') => '<button type="button" class="' + cls + '" ' + attr + '>' + label + '</button>';
const goBtn = (cls, label, to, attr = '') => btn(cls, label, 'data-go="' + to + '" ' + attr);
const cta = (cls, label, icon, attr) => '<footer>' + btn('cta ' + cls, '<span>' + label + '</span>' + icon, attr) + '</footer>';
const brand = '<div class="brand">KORA' + I.brand + '</div>';
const backHead = (to, label) => '<header>' + goBtn('back', I.back + label, to, 'aria-label="Back"') + brand + '</header>';
const head = (h, extra = '') => '<div class="head"><h1>' + h + '</h1>' + extra + '</div>';
const poster = k => '<div class="poster art-' + k + '" role="img" aria-label="' + esc(OFFERS[k].alt) + '"><div class="discount">' + esc(OFFERS[k].discount) + '</div><div class="offer-name">' + esc(OFFERS[k].name) + '</div><span class="valid">UNTIL 31 DEC</span></div>';
const first = p => p.name.split(' ')[0];
const voucher = (k, who, text, time) => '<article class="voucher">' + poster(k) + '<div class="seam"></div><div class="message"><p class="letter">Hi <b class="first-name">' + esc(who) + '</b>, <span class="message-text">' + esc(text) + '</span></p><div class="meta">' + esc(time) + ' ' + I.ticks + '</div></div></article>';
const thread = (msgs, who) => { let date = ''; return msgs.map(m => (m.date !== date ? '<div class="dateline">' + esc(date = m.date) + '</div>' : '') + (m.offer ? voucher(OFFERS[m.offer] ? m.offer : 'cut', who, m.text, m.time) : '<div class="bubble ' + (m.who === 'them' ? 'them' : 'us') + '">' + esc(m.text) + '<div class="meta">' + esc(m.time) + (m.who === 'them' ? '' : ' ' + I.ticks) + '</div></div>')).join(''); };
const chatBox = (label, ph) => '<footer><div class="composer-box"><input aria-label="' + label + '" placeholder="' + esc(ph) + '" maxlength="200">' + btn('send-one', I.up, 'aria-label="Send"') + '</div></footer>';

function page(cls, label, html, id = cls.split(' ')[0]) {
  main.innerHTML = '<section id="' + id + '" aria-label="' + esc(label) + '" class="screen ' + cls + '">' + html + '</section>';
  document.title = label + ' · Kora Salon';
}
const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_');
const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));

/* ---- screens ---- */
let kind = 'cut', segment = 'all', sample = 0, term = '';
const away = () => st.people.filter(p => p.last && p.last < ago(60));
const audience = seg => seg === 'away' ? away() : st.people;
const num = n => n.toLocaleString('en-IN');

const R = {
  offer(k) {
    kind = OFFERS[k] ? k : kind;
    const list = audience(segment), who = list[sample % (list.length || 1)];
    const rec = (seg, label) => btn('recipient', '<i></i><span>' + label + '</span><b>' + num(audience(seg).length) + '</b>', 'data-recipient="' + seg + '" aria-pressed="' + (segment === seg) + '"');
    page('composer', OFFERS[kind].title,
      '<div class="scroll"><header>' + brand + goBtn('customers-link', '<div class="stack">' + face(1, 32) + face(3, 32) + face(0, 32) + '</div>Customers', 'customers') + '</header><div class="pad">' + head('New offer', goBtn('under', I.tpl + 'Templates', 'templates')) +
      '<article class="voucher">' + poster(kind) + '<div class="seam"></div><div class="message"><div class="hi">Hi ' + btn('name-chip', '<b>' + esc(who ? first(who) : 'Name') + '</b>' + I.chip, 'aria-label="Preview another customer name"') + ',' + btn('edit-copy', I.edit + 'Edit') + '</div><textarea spellcheck="false" class="copy" aria-label="Offer message" maxlength="170">' + esc(st.copy[kind]) + '</textarea></div></article><div class="preview-line"><span>Names fill in for you</span>' + btn('preview', I.eye + 'Preview') + '</div><div class="send-to"><h2>Send to</h2><span>Opted in only</span></div><div class="audience">' + rec('all', 'Everyone') + rec('away', 'Not seen for 60 days') + '</div>' +
      (st.people.length < 1500 ? btn('under', 'Try with 1,500 made-up people', 'data-crowd') : btn('under', 'Remove the made-up people', 'data-uncrowd')) + '</div></div>' +
      cta('send-offer', 'Send to ' + num(list.length), I.send, list.length ? '' : 'disabled'), 'offer-' + kind);
  },
  templates() {
    page('', 'Offer templates', '<div class="scroll">' + backHead('offer-' + kind, 'Offer') + '<div class="pad">' + head('Templates') + '<p class="lede">Pick a photo and message. You can edit the words before sending.</p><div class="catalogue">' +
      Object.entries(OFFERS).map(([k, o]) => goBtn('design', '<i class="sample art-' + k + '" aria-hidden="true"></i><span><b>' + esc(o.title) + '</b><small>' + esc(o.small) + '</small></span>' + I.go, 'offer-' + k)).join('') + '</div></div></div>', 'templates');
  },
  sent() {
    const s = st.sent; if (!s) return go('offer-cut');
    const faces = st.people.slice(0, 8);
    page('sent', 'Offer sent to ' + num(s.n), '<div class="scroll">' + backHead('offer-' + s.k, 'Offers') + '<div class="pad"><div class="delivery"><div class="delivery-status"><h1>Offer sent</h1><span class="in-flight" aria-hidden="true">Sending…</span></div><div class="fan">' +
      faces.map((p, i) => '<div class="floating f' + i + '">' + face(p.face, 58) + I.fly + '</div>').join('') + '<div class="flying-ticket" aria-hidden="true">' + poster(s.k) + '</div><div class="total"><strong>' + num(s.n) + '</strong><span>customers</span></div></div><div class="receipt"><i class="sample art-' + s.k + '" aria-hidden="true"></i><span><b>' + esc(OFFERS[s.k].title) + '</b><small>' + (s.seg === 'away' ? 'Not seen for 60 days' : 'Everyone') + '</small></span>' + I.done + '</div><p>It is now on each person’s page. Open a customer to send it on WhatsApp.</p></div></div></div>' +
      cta('', 'See customer view', I.arrow, 'data-go="view-' + s.k + '"'), 'sent-' + s.k);
  },
  view(k) {
    k = OFFERS[k] ? k : kind;
    const list = audience(segment), who = list[sample % (list.length || 1)];
    page('customer-view thread', 'Customer’s view · ' + OFFERS[k].title, '<div class="scroll"><div class="chat-title">' + goBtn('', I.leftA, 'offer-' + k, 'aria-label="Back to offer"') + '<div class="studio-seal">' + I.seal + '</div><div><b>Kora Salon</b><small>Thane West</small></div></div><div class="pad"><div class="dateline">Today</div>' + voucher(k, who ? first(who) : 'there', st.copy[k], now()) + '<div class="terms">' + TERMS + '</div></div></div>', 'view-' + k);
  },
  customers() {
    const sorted = [...st.people].sort((a, b) => a.name.localeCompare(b.name));
    page('inbox', 'Customer inbox', '<div class="scroll">' + backHead('offer-' + kind, 'Offers') + '<div class="pad">' + head('Customers') + '<label class="search">' + I.search + '<input type="search" placeholder="Find a customer" aria-label="Find a customer" autocomplete="off" value="' + esc(term) + '"></label><div id="contacts"></div></div></div>' + cta('', 'Add customer', I.add, 'data-go="new"'), 'customers');
    fill(sorted);
  },
  client(id) {
    const p = st.people.find(x => x.id === +id); if (!p) return go('customers');
    page('thread private', p.name + ' chat', '<div class="scroll"><div class="chat-title">' + goBtn('', I.leftA, 'customers', 'aria-label="All customers"') + face(p.face, 48) + '<div><b>' + esc(p.name) + '</b><small>' + esc(p.phone || p.masked || 'No number yet') + '</small></div></div><div class="visit">' + I.cut + ' ' + (p.last ? 'Last visit · ' + short(p.last) + (p.service ? ' · ' + esc(p.service) : '') : 'No visit yet') + '</div><div class="pad">' +
      (p.msgs.length ? thread(p.msgs, first(p)) : '<div class="no-history" style="text-align:center">' + face(p.face, 72) + '<h2>Say hi to ' + esc(first(p)) + '</h2><p>Your first message will start the chat.</p></div>') +
      '<div style="display:flex;flex-wrap:wrap;gap:4px 18px;justify-content:center">' + btn('under', 'Send on WhatsApp', 'data-wa="' + p.id + '"') + btn('under', 'Send their page link', 'data-link="' + p.id + '"') + btn('under', 'Came today', 'data-came="' + p.id + '"') + '</div></div></div>' + chatBox('Personal message', 'Message ' + first(p) + '…'), 'client-' + p.id);
    const s = $('.scroll'); s.scrollTop = s.scrollHeight;
  },
  new() {
    page('new', 'New customer', '<div class="scroll">' + backHead('customers', 'Customers') + '<div class="pad">' + head('Add customer') + '<p class="lede">Save their number for personal messages and salon offers.</p><label class="field">Full name<input id="n-name" type="text" placeholder="Customer name" autocomplete="off"></label><label class="field">Mobile number<input id="n-phone" type="tel" inputmode="numeric" placeholder="+91" autocomplete="off"></label><label class="field">Last visit · optional<input id="n-last" type="date"></label><label class="consent"><input type="checkbox"><i>' + I.tick + '</i><span>This customer agreed to receive messages and offers from Kora.</span></label><p class="warning" role="alert" hidden>Confirm permission before adding this customer to the offer list.</p></div></div>' + cta('save', 'Save customer', I.save, ''), 'new');
  }
};
function fill(list = [...st.people].sort((a, b) => a.name.localeCompare(b.name))) {
  const q = term.trim().toLowerCase(), hit = list.filter(p => p.name.toLowerCase().includes(q));
  $('#contacts').innerHTML = hit.slice(0, 60).map(p => { const m = p.msgs.at(-1); return goBtn('contact', face(p.face, 55) + '<span><b>' + esc(p.name) + '</b><small>' + esc(m ? m.text : 'No messages yet') + '</small></span><time>' + esc(m ? (m.date === 'Today' || m.date === short(iso(new Date())) ? m.time : m.date) : '') + '</time>', 'client-' + p.id); }).join('') +
    (hit.length > 60 ? '<p class="lede">' + num(hit.length - 60) + ' more. Type a name to find them.</p>' : '') +
    (hit.length ? '' : '<div id="empty-search">' + I.empty + '<h2>No match</h2><p>Try a shorter name or add a customer.</p>' + btn('clear-search under', 'Clear search') + '</div>');
}

/* ---- routing ---- */
function show() {
  if (box.open) box.close();
  const h = location.hash.slice(1);
  if (h.startsWith('c=')) {
    let s; try { s = unpack(h.slice(2)); } catch (e) { s = { n: 'there', m: [] }; }
    page('customer-view thread', 'Your offers', '<div class="scroll"><div class="chat-title"><div class="studio-seal">' + I.seal + '</div><div><b>Kora Salon</b><small>Thane West · for ' + esc(s.n) + '</small></div></div><div class="pad">' + (s.m.length ? thread(s.m, s.n) : '<p class="lede">No messages yet.</p>') + '<div class="terms">' + TERMS + '</div></div></div>', 'mine');
    return;
  }
  const [name, a] = (h || 'offer-cut').split('-');
  (R[name] || R.offer)(a);
  if (name !== 'client') $('.scroll').scrollTop = 0;
}
const go = id => { if (location.hash === '#' + id) show(); else location.hash = id; };
const redraw = () => { const y = $('.scroll').scrollTop; show(); $('.scroll').scrollTop = y; };
function alertBox(title, message) { $('#notice-title').textContent = title; $('p', box).textContent = message; box.showModal(); }
function copyOk() {
  if (st.copy[kind].trim()) return true;
  alertBox('Add a message', 'Write a few words about the offer or choose a ready-made template.'); return false;
}
function reply() {
  const input = $('.composer-box input'), p = st.people.find(x => 'client-' + x.id === $('.screen').id);
  if (!p || !input.value.trim()) return input.focus();
  p.msgs.push({ who: 'us', text: input.value.trim(), time: now(), date: 'Today' }); save(); show();
}
const phoneOf = p => { const d = p.phone.replace(/\D/g, ''); return d.length === 10 ? '91' + d : d; };
const wa = (p, text) => window.open('https://wa.me/' + phoneOf(p) + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
const lastFromUs = p => { const m = [...p.msgs].reverse().find(x => x.who !== 'them'); return m ? 'Hi ' + first(p) + ', ' + m.text : 'Hi ' + first(p) + ', '; };

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, find = id => st.people.find(x => x.id === +id);
  if (b.matches('.dismiss')) return box.close();
  if (d.recipient) { segment = d.recipient; sample = 0; return redraw(); }
  if (b.matches('.edit-copy')) { const f = $('.copy'); f.focus(); return f.select(); }
  if (b.matches('.name-chip')) { sample = (sample + 1) % Math.min(audience(segment).length || 1, 8); return redraw(); }
  if (b.matches('.preview')) return void (copyOk() && go('view-' + kind));
  if (b.matches('.send-offer')) {
    if (!copyOk()) return;
    const list = audience(segment), time = now();
    list.forEach(p => { if (p.made) p.msgs = []; p.msgs.push({ who: 'us', offer: kind, text: st.copy[kind].trim(), time, date: 'Today' }); });
    st.sent = { k: kind, seg: segment, n: list.length }; save();
    return go('sent-' + kind);
  }
  if (b.matches('.send-one')) return reply();
  if (b.matches('.clear-search')) { term = ''; $('.search input').value = ''; return fill(); }
  if (b.matches('.save')) {
    const ok = $('.consent input').checked;
    $('.warning').hidden = ok;
    if (!ok) return $('.warning').scrollIntoView({ block: 'nearest' });
    const name = $('#n-name').value.trim(), phone = $('#n-phone').value.trim();
    if (!name || phone.replace(/\D/g, '').length < 10) return alertBox('A few details are missing', 'Enter a name and a 10 digit mobile number for this customer.');
    const id = 1 + Math.max(...st.people.map(p => p.id));
    st.people.push({ id, name, face: id % 9, phone, last: $('#n-last').value, service: '', msgs: [] }); save();
    return go('client-' + id);
  }
  if (d.wa !== undefined) {
    const p = find(d.wa);
    if (phoneOf(p).length < 10) return alertBox('No number yet', 'This sample customer has no full number. Add a customer with a number to try WhatsApp.');
    return wa(p, lastFromUs(p));
  }
  if (d.link !== undefined) {
    const p = find(d.link), url = location.href.split('#')[0] + '#c=' + pack({ n: first(p), m: p.msgs.slice(-6) });
    return wa(p, 'Your offers from Kora Salon: ' + url);
  }
  if (d.came !== undefined) { const p = find(d.came); p.last = iso(new Date()); save(); return redraw(); }
  if (d.crowd !== undefined) {
    const F = ['Asha', 'Meena', 'Pooja', 'Ritu', 'Sneha', 'Kiran', 'Neha', 'Priya', 'Swati', 'Deepa', 'Farah', 'Anita'], L = ['Patil', 'Shah', 'Joshi', 'Nair', 'Khan', 'Rao', 'Desai', 'Iyer', 'More', 'Gupta'];
    let id = 1 + Math.max(...st.people.map(p => p.id));
    while (st.people.length < 1500) { const i = st.people.length; st.people.push({ id: id++, name: F[i % F.length] + ' ' + L[(i * 7) % L.length] + ' ' + i, face: i % 9, phone: '', masked: 'Made-up person', last: ago((i * 37) % 200), service: 'Haircut', msgs: [], made: true }); }
    save(); return redraw();
  }
  if (d.uncrowd !== undefined) { st.people = st.people.filter(p => !p.made); sample = 0; save(); return redraw(); }
  if (d.go) return go(d.go);
});
document.addEventListener('input', e => {
  if (e.target.matches('.search input')) { term = e.target.value; fill(); }
  if (e.target.matches('.copy')) { st.copy[kind] = e.target.value; save(); }
  if (e.target.matches('.consent input') && e.target.checked) $('.warning').hidden = true;
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.composer-box input')) reply(); });
window.addEventListener('hashchange', show);
show();

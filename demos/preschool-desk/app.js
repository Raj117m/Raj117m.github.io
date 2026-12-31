// Mitti preschool: the design is from the supplied zip (index.html, style.css, assets untouched). This file is the working logic.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = x => String(x ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'preschool-mitti-v1', CLASSES = ['Playgroup', 'Nursery', 'Jr KG', 'Sr KG'];
const sheet = $('#patch-sheet'), main = $('main');
const FEE = 8000, DUE = ['5 Jun', '5 Sep', '5 Dec'];

/* ---- icons and sample data are read from the designer's screens, once ---- */
const svg = s => $(s)?.outerHTML || '';
const I = { brand: svg('.brand svg'), back: svg('.back svg'), next: svg('#admission .actions svg'), plus: svg('#families .solid svg'), lead: svg('.lead svg'), call: svg('.call svg'), add: svg('.add-note svg'), tick: svg('.task span svg'), pick: svg('.picker svg') };
const felt = (n, size) => '<i class="felt felt-' + n + '" aria-hidden="true" style="--x:' + ((n % 4) * 33.3333).toFixed(4) + '%;--y:' + (Math.floor(n / 4) * 33.3333).toFixed(4) + '%;--size:' + size + 'px"></i>';
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const TODAY = iso(new Date());
const nice = s => s ? new Date(s + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const dateLabel = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const clock = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
const now = () => new Date().toTimeString().slice(0, 5);

function seed() {
  const day = (inn, food, amount, ns, ne, toilet, mood, activity, note) => ({ in: inn, food, foodAt: food && '09:30', amount, napS: ns, napE: ne, toilet, toiletAt: toilet && '11:10', mood, moodAt: mood && '12:15', activity, activityAt: activity && '10:00', note });
  const note = id => $('#parent-' + id + ' blockquote p')?.textContent || '';
  const kids = [
    { n: 'Mira', full: 'Mira Rao', paid: [1, 1, 0], d: day('08:40', 'Poha', 'Most', '11:30', '12:10', 2, 'Happy', 'Painting', note('fox')) },
    { n: 'Aarav', full: 'Aarav Sen', paid: [1, 1, 1], d: day('08:55', 'Upma', 'Half', '11:30', '', 1, 'Calm', 'Blocks', '') },
    { n: 'Ira', full: 'Ira Menon', paid: [1, 0, 0], d: day('09:05', 'Idli', 'All', '11:30', '12:00', 1, 'Happy', 'Story', note('rabbit')) },
    { n: 'Dev', full: 'Dev Kulkarni', paid: [1, 1, 0], d: {} }
  ].map((k, i) => ({ n: k.n, full: k.full, cls: 'Nursery', animal: i, paid: k.paid, days: { [TODAY]: k.d } }));
  const soon = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const enq = [0, 1, 2].map(i => {
    const s = $('#enquiry-' + i);
    return { n: $('h1', s).textContent, cls: $('.over', s).textContent, parent: $('.parent-phone b', s).textContent, phone: '', next: soon(i === 2 ? 1 : 0), notes: $$('.story b', s).map(b => ({ d: b.textContent, t: b.nextElementSibling.textContent })), dob: '' };
  });
  const syll = {};
  CLASSES.forEach((c, i) => syll[c] = $$('#learning-' + i + ' .task').map(t => ({ t: t.textContent.trim(), done: $('input', t).checked })));
  return { kids, enq, syll };
}
const fresh = seed();
let st; try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
st = st && st.kids ? st : fresh;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

/* ---- builders in the design's own classes ---- */
const btn = (cls, label, attr = '') => '<button type="button" class="' + cls + '" ' + attr + '>' + label + '</button>';
const goBtn = (cls, label, to) => btn(cls, label, 'data-go="' + to + '"');
const brandHead = () => '<header><div class="brand">' + I.brand + 'Mitti</div><b>' + dateLabel + '</b></header>';
const backHead = (to, right) => '<header>' + goBtn('back', I.back + 'Back', to) + '<b>' + esc(right) + '</b></header>';
const title = (over, h1, pic) => '<div class="title"><div><div class="over">' + esc(over) + '</div><h1>' + esc(h1) + '</h1></div>' + felt(pic, 79) + '</div>';
const kidRow = (i, to) => '<div class="kids" role="group" aria-label="Choose a child" style="' + (st.kids.length > 4 ? 'display:flex;overflow-x:auto' : '') + '">' + st.kids.map((k, j) => btn(j === i ? 'picked' : '', felt(k.animal, 58) + esc(k.n), 'data-go="' + to + '-' + j + '" aria-pressed="' + (j === i) + '" style="flex:0 0 auto;min-width:22%"')).join('') + '</div>';
const field = (label, id, value = '', type = 'text', extra = '') => '<label class="field">' + label + '<input id="' + id + '" type="' + type + '" value="' + esc(value) + '" ' + extra + '></label>';
const area = (label, id, value = '', ph = '') => '<label class="field">' + label + '<textarea id="' + id + '" placeholder="' + ph + '">' + esc(value) + '</textarea></label>';
const classSelect = (label, id, value) => '<label class="field">' + label + '<select id="' + id + '">' + CLASSES.map(c => '<option' + (c === value ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label>';

function page({ id, label, tab, html, actions = '' }) {
  main.innerHTML = '<section id="' + id + '" class="screen" data-tab="' + tab + '" aria-label="' + esc(label) + '"><div class="scroll">' + html + '</div>' + (actions ? '<div class="actions">' + actions + '</div>' : '') + '</section>';
  $('nav').hidden = tab < 0;
  $$('nav button').forEach(b => +b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  document.title = label + ' · Mitti';
}

/* ---- what happened today, for one child ---- */
const napText = d => !d.napS ? '' : !d.napE ? 'Asleep' : (([a, b]) => { const m = (s => { const [h, n] = s.split(':').map(Number); return h * 60 + n; }); return (m(b) - m(a)) + ' min'; })([d.napS, d.napE]);
const times = n => ['', 'Once', 'Twice'][n] || n + ' times';
function events(d) {
  const e = [];
  if (d.in) e.push([4, 'Arrived at school', d.in]);
  if (d.food) e.push([5, d.food + (d.amount ? ' · ' + (d.amount === 'None' || d.amount === 'Skipped' ? 'not eaten' : d.amount.toLowerCase() + ' eaten') : ''), d.foodAt]);
  if (d.activity) e.push([10, d.activity, d.activityAt]);
  if (d.toilet) e.push([8, 'Toilet · ' + times(d.toilet).toLowerCase(), d.toiletAt]);
  if (d.napS) e.push([7, 'Nap · ' + napText(d).toLowerCase(), d.napS]);
  if (d.mood) e.push([9, 'Feeling ' + d.mood.toLowerCase(), d.moodAt]);
  return e.sort((a, b) => String(a[2]).localeCompare(String(b[2])));
}
const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_');
const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
const snapshot = k => ({ n: k.n, a: k.animal, date: dateLabel, e: events(k.days[TODAY] || {}), note: (k.days[TODAY] || {}).note || '' });
function parentBody(s) {
  return '<div class="landscape" role="img" aria-label="Felt friends arrive at Mitti preschool"></div><div class="pad"><div class="title parent-title"><div><div class="over">Mitti · ' + esc(s.date) + '</div><h1>' + esc(s.n) + '’s day</h1></div>' + felt(+s.a || 0, 70) + '</div>' +
    (s.e.length || s.note ? s.e.map(x => '<div class="event">' + felt(+x[0] || 0, 45) + '<b>' + esc(x[1]) + '</b><span>' + clock(x[2]) + '</span></div>').join('') + (s.note ? '<blockquote><b>A note from the teacher</b><p>' + esc(s.note) + '</p></blockquote>' : '')
      : '<div class="empty">' + felt(12, 100) + '<h2>No news yet</h2><p>' + esc(s.n) + '’s first update will appear here after check-in.</p></div>') + '</div>';
}

/* ---- screens ---- */
let draft = null, kid = 0;
const R = {
  today(i) {
    kid = i = st.kids[i] ? i : 0;
    const k = st.kids[i], d = k.days[TODAY] || {};
    const patch = (key, n, label, value, attr = '') => btn('patch ' + key, felt(n, 63) + '<b>' + label + '</b><span>' + esc(value) + '</span>', 'data-patch="' + key + '" ' + attr);
    page({
      id: 'today', label: k.n + '’s day', tab: 0,
      html: brandHead() + '<div class="landscape" role="img" aria-label="Felt friends arrive at Mitti preschool"></div>' + kidRow(i, 'today') + '<div class="pad"><div class="day-title"><h1>' + esc(k.n) + '’s day</h1><b>' + esc(k.cls) + '</b></div><div class="patches">' +
        patch('in', 4, 'Check in', d.in ? clock(d.in) : 'Tap in') + patch('food', 5, 'Food', d.food || 'Add food') + patch('amount', 6, 'Eaten', d.amount || 'Choose') +
        patch('nap', 7, 'Nap', napText(d) || 'Start') + patch('toilet', 8, 'Toilet', d.toilet ? times(d.toilet) : 'Add visit') + patch('mood', 9, 'Mood', d.mood || 'Choose') +
        patch('activity', 10, 'Activity', d.activity || 'Pick one') + patch('note', 11, 'Note', d.note ? '1 note' : 'Add note') + btn('patch parent', felt(12, 63) + '<b>Parent view</b><span>See day</span>', 'data-go="parent-' + i + '"') + '</div></div>'
    });
  },
  parent(i) {
    const k = st.kids[i] || st.kids[0];
    page({ id: 'parent', label: 'Parent view ' + k.n, tab: -1, html: backHead('today-' + i, 'Parent view · Read only') + parentBody(snapshot(k)), actions: btn('solid', 'Send to parent on WhatsApp' + I.next, 'data-send="' + i + '"') });
  },
  families() {
    const list = st.enq.map((e, i) => [e, i]).sort((a, b) => a[0].next.localeCompare(b[0].next));
    const when = d => d === TODAY ? 'Today' : d < TODAY ? 'Overdue · ' + nice(d) : nice(d);
    page({
      id: 'families', label: 'Family enquiries', tab: 1,
      html: brandHead() + '<div class="pad">' + title('Families', 'Enquiries', 12) + btn('solid wide', 'New admission' + I.plus, 'data-admit="-1"') + '<h2 class="sub">Follow-ups</h2>' +
        (list.map(([e, i]) => goBtn('lead', '<span><b>' + esc(e.n) + '</b><small>' + esc(e.cls) + ' · ' + esc(e.parent.split(' ')[0]) + '</small><em>' + when(e.next) + '</em></span>' + I.lead, 'enquiry-' + i)).join('') || '<p class="hint">No one is waiting for a call.</p>') +
        btn('flat', I.add + ' New enquiry', 'data-newenq') + '</div>'
    });
  },
  enquiry(i) {
    const e = st.enq[i]; if (!e) return go('families');
    page({
      id: 'enquiry', label: e.n, tab: 1,
      html: backHead('families', 'Enquiry') + '<div class="pad">' + title(e.cls, e.n, 13) + '<div class="parent-phone"><div><b>' + esc(e.parent) + '</b><small>Parent · ' + esc(e.phone || 'no number yet') + '</small></div>' + btn('minor call', I.call + ' Call', 'data-call="' + i + '"') + '</div><p class="follow">Next call<br><b>' + nice(e.next) + '</b></p><h2>Follow-up notes</h2><div class="story">' +
        e.notes.map(n => '<b>' + esc(n.d) + '</b><p>' + esc(n.t) + '</p>').join('') + '</div>' + btn('flat add-note', I.add + ' Add follow-up', 'data-follow="' + i + '"') + '</div>',
      actions: btn('solid', 'Admit ' + esc(e.n.split(' ')[0]) + I.next, 'data-admit="' + i + '"')
    });
  },
  admission() {
    if (!draft) return go('families');
    const d = draft;
    page({
      id: 'admission', label: 'New admission', tab: 1,
      html: backHead('families', '1 of 2 · Child') + '<div class="pad">' + title('New student', 'Admission', 4) + field('Date of admission', 'a-date', d.date, 'date') + field('Child’s name', 'a-name', d.name, 'text', 'placeholder="First and last name"') + field('Date of birth', 'a-dob', d.dob, 'date') + classSelect('Class', 'a-cls', d.cls) + '<p class="error" id="a-err"></p></div>',
      actions: btn('solid', 'Parents and contact' + I.next, 'data-step')
    });
  },
  family() {
    if (!draft) return go('families');
    const d = draft;
    page({
      id: 'admission-family', label: 'Family details', tab: 1,
      html: backHead('admission', '2 of 2 · Family') + '<div class="pad">' + title('Admission', 'Family details', 12) + field('Contact number', 'a-phone', d.phone, 'tel', 'placeholder="10 digits" inputmode="numeric"') + '<p class="error" id="a-err"></p><div class="pair">' + field('Mother’s name', 'a-mum', d.mum, 'text', 'placeholder="Name"') + field('Father’s name', 'a-dad', d.dad, 'text', 'placeholder="Name"') + '</div>' + area('Home address', 'a-addr', d.addr, 'Flat, street, city') + area('First note', 'a-note', d.note, 'Anything the teacher should know?') + '</div>',
      actions: btn('solid save-admission', 'Save admission' + I.next, 'data-saveadm')
    });
  },
  learning(i) {
    const cls = CLASSES[i] || CLASSES[1], list = st.syll[cls], done = list.filter(x => x.done).length;
    page({
      id: 'learning', label: cls + ' syllabus', tab: 2,
      html: brandHead() + '<div class="pad">' + title('Learning', 'Syllabus', 14) + '<label class="picker"><select data-switch aria-label="Choose class">' + CLASSES.map((c, k) => '<option value="learning-' + k + '"' + (k === i ? ' selected' : '') + '>' + c + '</option>').join('') + '</select>' + I.pick + '</label><div class="lesson-meter"><b>' + new Date().toLocaleDateString('en-IN', { month: 'long' }) + '</b><span>' + done + ' of ' + list.length + ' taught</span></div><div class="stitches">' + list.map((_, k) => '<i class="' + (k < done ? 'filled' : '') + '"></i>').join('') + '</div>' +
        list.map((x, k) => '<label class="task"><input type="checkbox" data-task="' + i + ',' + k + '"' + (x.done ? ' checked' : '') + '><span>' + I.tick + '</span>' + esc(x.t) + '</label>').join('') + '<p class="hint">Tap a topic when the class has done it.</p>' + btn('flat', I.add + ' Add topic', 'data-topic="' + i + '"') + '</div>'
    });
  },
  fees(i) {
    i = st.kids[i] ? i : 0;
    const k = st.kids[i], left = k.paid.filter(x => !x).length * FEE;
    page({
      id: 'fees', label: k.full + ' fees', tab: 3,
      html: brandHead() + '<div class="pad">' + title(k.cls + ' · 2026–27', 'Fees', 15) + '</div>' + kidRow(i, 'fees') + '<div class="pad"><div class="due-total"><b>' + esc(k.full) + '</b><h2>₹' + left.toLocaleString('en-IN') + ' left</h2><span>Yearly fees · ₹' + (FEE * 3).toLocaleString('en-IN') + '</span></div>' +
        DUE.map((d, n) => btn('payment', '<div><b>Instalment ' + (n + 1) + '</b><small>' + d + ' 2026</small></div><div><b>₹' + FEE.toLocaleString('en-IN') + '</b><small class="' + (k.paid[n] ? 'Paid">Paid' : 'Due">Due') + '</small></div>', 'data-paid="' + i + ',' + n + '" style="width:100%;text-align:left;background:none;border-left:0;border-right:0;font:inherit;color:inherit"')).join('') + '<p class="hint">Tap an instalment when the money comes.</p></div>'
    });
  }
};

/* ---- routing ---- */
function show() {
  if (sheet.open) sheet.close();
  const h = location.hash.slice(1);
  if (h.startsWith('p=')) {
    let s; try { s = unpack(h.slice(2)); } catch (e) { s = { n: 'Your child', date: '', e: [], note: '' }; }
    page({ id: 'parent', label: 'Parent view', tab: -1, html: '<header><div class="brand">' + I.brand + 'Mitti</div><b>Parent view · Read only</b></header>' + parentBody(s) });
    return;
  }
  const [name, a] = (h || 'today-0').split('-');
  (R[name] || R.today)(a === undefined ? (name === 'learning' ? 1 : 0) : +a);
  $('.scroll').scrollTop = 0;
}
const go = id => { if (location.hash === '#' + id) show(); else location.hash = id; };
const redraw = () => { const y = $('.scroll').scrollTop; show(); $('.scroll').scrollTop = y; };

function openSheet(pic, heading, sub, html, label, confirm) {
  $('#token').innerHTML = felt(pic, 79);
  $('#patch-title').textContent = heading;
  $('#for-child').textContent = sub;
  $('#options').innerHTML = html;
  $('#apply').textContent = label;
  $('#apply').onclick = () => { if (confirm && confirm() === false) return; sheet.close(); };
  sheet.showModal();
}
const val = id => $('#' + id)?.value.trim() || '';
const picked = () => $('#options input[name=choice]:checked')?.value || '';
const choices = (list, sel) => '<div class="choices">' + list.map(v => '<label class="choice"><input type="radio" name="choice" value="' + v + '"' + (v === sel ? ' checked' : '') + '>' + v + '</label>').join('') + '</div>';

function record(which) {
  const k = st.kids[kid], d = k.days[TODAY] || (k.days[TODAY] = {});
  const sub = k.n + ' · ' + k.cls + ' · ' + dateLabel;
  const FOODS = ['Poha', 'Idli', 'Upma', 'Dal rice', 'Fruit', 'Paratha'], ACTS = ['Painting', 'Blocks', 'Story', 'Music', 'Garden', 'Dance'];
  const opts = {
    in: [4, 'Check in', field('Arrival time', 'f-t', d.in || now(), 'time'), () => { d.in = val('f-t'); }],
    food: [5, 'What was served?', choices(FOODS, d.food) + field('Other food', 'f-o', FOODS.includes(d.food) ? '' : d.food), () => { const v = val('f-o') || picked(); if (v) { d.food = v; d.foodAt = d.foodAt || now(); } }],
    amount: [6, 'How much was eaten?', choices(['None', 'A little', 'Half', 'Most', 'All', 'Skipped'], d.amount), () => { d.amount = picked() || d.amount; }],
    nap: [7, 'Nap time', field('Start', 'f-s', d.napS || now(), 'time') + field('End', 'f-e', d.napE || (d.napS ? now() : ''), 'time') + '<p>Leave the end time blank while ' + esc(k.n) + ' is asleep.</p>', () => { const s = val('f-s'), e = val('f-e'); if (e && s && e <= s) { $('#options p').textContent = 'The end time must be after the start time.'; return false; } d.napS = s; d.napE = e; }],
    toilet: [8, 'Toilet visit', choices(['Pee', 'Poo', 'Both', 'Tried'], 'Pee') + field('Time', 'f-t', now(), 'time'), () => { d.toilet = (d.toilet || 0) + 1; d.toiletAt = val('f-t'); d.toiletKind = picked(); }],
    mood: [9, 'How is ' + k.n + ' feeling?', choices(['Happy', 'Calm', 'Sleepy', 'Sad', 'Excited', 'Upset'], d.mood), () => { d.mood = picked() || d.mood; d.moodAt = now(); }],
    activity: [10, 'Activity', choices(ACTS, d.activity) + field('Other activity', 'f-o', ACTS.includes(d.activity) ? '' : d.activity), () => { const v = val('f-o') || picked(); if (v) { d.activity = v; d.activityAt = d.activityAt || now(); } }],
    note: [11, 'Teacher’s note', area('For the family', 'f-n', d.note, 'A moment to remember…'), () => { d.note = val('f-n'); }]
  };
  const [pic, heading, html, apply] = opts[which];
  openSheet(pic, heading, sub, html, 'Done', () => {
    if (apply() === false) return false;
    save(); redraw();
    $('.patch.' + which)?.classList.add('stamped');
  });
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.id === 'apply') return;
  const d = b.dataset;
  if (b.matches('.close')) return sheet.close();
  if (d.patch) return record(d.patch);
  if (d.go) return go(d.go);
  if (d.send !== undefined) {
    const s = snapshot(st.kids[+d.send]);
    return window.open('https://wa.me/?text=' + encodeURIComponent(s.n + '’s day at Mitti: ' + location.href.split('#')[0] + '#p=' + pack(s)), '_blank', 'noopener');
  }
  if (d.admit !== undefined) {
    const q = st.enq[+d.admit];
    draft = { from: +d.admit, date: TODAY, name: q?.n || '', dob: q?.dob || '', cls: q?.cls || 'Nursery', phone: q?.phone || '', mum: q?.parent || '', dad: '', addr: '', note: q?.notes[0]?.t || '' };
    return go('admission');
  }
  if (d.step !== undefined) {
    Object.assign(draft, { date: val('a-date'), name: val('a-name'), dob: val('a-dob'), cls: val('a-cls') });
    if (!draft.name || !draft.dob) return void ($('#a-err').textContent = 'Write the child’s name and date of birth.');
    return go('family');
  }
  if (d.saveadm !== undefined) {
    Object.assign(draft, { phone: val('a-phone'), mum: val('a-mum'), dad: val('a-dad'), addr: val('a-addr'), note: val('a-note') });
    if (draft.phone.replace(/\D/g, '').length !== 10) { $('#a-err').textContent = 'Enter all 10 digits of the parent’s number.'; return $('#a-phone').focus(); }
    const first = draft.name.split(' ')[0];
    st.kids.push({ n: first, full: draft.name, cls: draft.cls, animal: st.kids.length % 4, paid: [0, 0, 0], days: {}, info: { ...draft } });
    if (draft.from >= 0) st.enq.splice(draft.from, 1);
    draft = null; save();
    history.pushState(null, '', '#today-' + (st.kids.length - 1)); show(); // render first: a hashchange would close the message
    return openSheet(12, first + ' is admitted', st.kids.at(-1).cls, '<p>The child is now on the Today and Fees pages.</p>', 'Done');
  }
  if (d.newenq !== undefined) return openSheet(12, 'New enquiry', 'Families', field('Child’s name', 'f-n') + classSelect('Class', 'f-c', 'Nursery') + field('Parent’s name', 'f-p') + field('Contact number', 'f-t', '', 'tel', 'inputmode="numeric"') + field('Next call', 'f-d', TODAY, 'date') + area('Note', 'f-o'), 'Save', () => {
    if (!val('f-n') || !val('f-p')) return false;
    st.enq.push({ n: val('f-n'), cls: val('f-c'), parent: val('f-p'), phone: val('f-t'), next: val('f-d') || TODAY, notes: val('f-o') ? [{ d: dateLabel, t: val('f-o') }] : [], dob: '' }); save(); redraw();
  });
  if (d.call !== undefined) {
    const q = st.enq[+d.call], tel = q.phone.replace(/[^\d+]/g, '');
    if (tel.replace(/\D/g, '').length >= 10) return void (location.href = 'tel:' + tel);
    return openSheet(13, 'No number yet', q.parent, field('Contact number', 'f-t', '', 'tel', 'inputmode="numeric"'), 'Save', () => { if (val('f-t').replace(/\D/g, '').length < 10) return false; q.phone = val('f-t'); save(); redraw(); });
  }
  if (d.follow !== undefined) {
    const q = st.enq[+d.follow];
    return openSheet(13, 'Follow-up note', q.n, area('What did you discuss?', 'f-o', '', 'Add a short note') + field('Next call', 'f-d', q.next, 'date'), 'Done', () => {
      if (val('f-o')) q.notes.unshift({ d: dateLabel, t: val('f-o') });
      q.next = val('f-d') || q.next; save(); redraw();
    });
  }
  if (d.topic !== undefined) return openSheet(14, 'New topic', CLASSES[+d.topic], field('Topic', 'f-o'), 'Add', () => { if (!val('f-o')) return false; st.syll[CLASSES[+d.topic]].push({ t: val('f-o'), done: false }); save(); redraw(); });
  if (d.paid) { const [i, n] = d.paid.split(',').map(Number); st.kids[i].paid[n] = st.kids[i].paid[n] ? 0 : 1; save(); return redraw(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('[data-switch]')) return go(t.value);
  if (t.dataset.task) { const [i, k] = t.dataset.task.split(',').map(Number); st.syll[CLASSES[i]][k].done = t.checked; save(); redraw(); }
});
window.addEventListener('hashchange', show);
show();

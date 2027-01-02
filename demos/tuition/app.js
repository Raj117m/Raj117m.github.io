// Mehta Classes: the design is from the supplied zip (index.html, style.css, assets untouched). This file is the working logic.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'tuition-mehta-v1', CLS = [7, 8, 9], SUB = ['Maths', 'Science', 'English', 'History'], TIMES = ['4 – 5 pm', '5 – 6 pm'], DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const sheet = $('#sheet'), main = $('main');

/* ---- icons and sample data are read from the designer's own screens, once, before they are replaced ---- */
const svg = (s) => $(s)?.outerHTML || '';
const I = {
  pen: svg('.identity svg'), back: svg('.return svg'), arrow: svg('.preview-paper svg'), print: svg('#paper-preview .outline svg'),
  send: svg('#paper-preview .solid svg'), eye: svg('#paper-preview .textlink svg'), tick: svg('.tick span svg'), edit: svg('.edit svg'),
  star: svg('#syllabus-8-maths .actions svg'), plus: svg('.add-chapter svg'), chev: svg('.pick .select svg'), clock: svg('.test-meta svg'),
  done: svg('#print .solid svg'), yes: svg('#send .line svg'), go: svg('#money .line b svg'), tip: svg('.tip svg'), empty: svg('.empty svg'),
  again: svg('#result .outline svg'), no: $$('#result .line b svg')[1]?.outerHTML || '', timer: svg('#test-1 .pick svg')
};
function seed() {
  const txt = e => e.textContent.trim();
  const teach = $$('#teacher-0 option').map((o, i) => ({ n: txt(o).split('·')[0].trim(), sub: SUB[i] }));
  const shorts = [];
  $$('.lesson .subject').forEach(e => shorts[+e.dataset.teacher] = txt($('small', e)));
  teach.forEach((t, i) => t.short = shorts[i] || t.n);
  const week = {}, stu = {}, ch = {};
  for (const c of CLS) {
    week[c] = $$('#week-' + c + ' .day').map(d => $$('.lesson .subject', d).map(s => +s.dataset.teacher));
    stu[c] = $$('#students-' + c + ' .roster').map(r => ({ n: txt($('b', r)), subs: txt($('.muted', r)).split('·').map(x => SUB.indexOf(x.trim())).filter(x => x >= 0), paid: true }));
    ch[c] = SUB.map(s => $$('#syllabus-' + c + '-' + s.toLowerCase() + ' .chapter').map(r => ({ n: txt($('b', r)), done: $('input', r).checked, by: [] })));
    SUB.forEach((s, k) => {
      $$('#important-' + c + '-' + k + ' .rank').forEach(r => {
        const x = ch[c][k].find(h => h.n === txt($('b', r)));
        if (x) x.by = txt($('.muted', r)).split('·').map(y => y.trim());
      });
    });
  }
  const paid = {};
  for (const [c, id] of [[7, 'fee-class-7'], [8, 'fees'], [9, 'fee-class-9']]) $$('#' + id + ' .line').forEach(l => { const s = stu[c].find(x => x.n === l.querySelector('span').childNodes[0].textContent); if (s) s.paid = /^Paid/i.test(txt($('small', l))); });
  const exp = $$('#expenses .line').slice(0, -1).map(l => ({ n: $('span', l).childNodes[0].textContent.trim(), d: txt($('small', l)), a: +txt($('b', l)).replace(/\D/g, '') }));
  const q = $$('#paper-preview li').map((li, i) => ({ c: 8, s: 0, ch: ['Linear equations', 'Quadrilaterals', 'Quadrilaterals'][i], q: txt($('b', li)), o: txt($('div', li)).split('/').map(x => x.trim()), a: [1, 2, 0][i] }));
  const add = (c, s, chap, qu, o, a) => q.push({ c, s, ch: chap, q: qu, o, a });
  add(7, 0, 'Integers', 'What is (-7) + 12?', ['-5', '5', '19'], 1);
  add(7, 0, 'Fractions', 'What is 1/4 + 1/2?', ['2/6', '3/4', '1/8'], 1);
  add(7, 1, 'Nutrition in plants', 'What do leaves need to make food?', ['Sunlight', 'Sand', 'Smoke'], 0);
  add(8, 1, 'Crop production', 'Loosening the soil before sowing is called', ['Tilling', 'Harvesting', 'Storing'], 0);
  add(9, 0, 'Number systems', 'Which of these is irrational?', ['0.5', '√2', '4/7'], 1);
  add(9, 1, 'Atoms and molecules', 'The formula of water is', ['CO₂', 'H₂O', 'O₃'], 1);
  return { teach, week, stu, ch, exp, q, fee: 3000, rate: 250, scores: [] };
}
const fresh = seed();
let st; try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
st = st && st.week ? st : fresh;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

/* ---- little builders in the design's own classes ---- */
const rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
const monday = new Date(); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + (monday.getDay() === 0 ? 7 : 0));
const dates = DAYS.map((_, i) => { const d = new Date(monday); d.setDate(d.getDate() + i); return d; });
const dm = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const weekLabel = dates[0].getDate() + ' ' + (dates[0].getMonth() === dates[5].getMonth() ? '' : dates[0].toLocaleDateString('en-IN', { month: 'short' }) + ' ') + '– ' + dm(dates[5]) + ' ' + dates[5].getFullYear();
const monthLabel = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
const btn = (cls, label, attr = '') => '<button type="button" class="' + cls + '" ' + attr + '>' + label + '</button>';
const goBtn = (cls, label, to) => btn(cls, label, 'data-go="' + to + '"');
const tabs = (items, cls = '') => '<div class="tabs ' + cls + '">' + items.map(([label, to, on]) => btn(on ? 'current' : '', label, 'data-go="' + to + '" aria-pressed="' + !!on + '"')).join('') + '</div>';
const classTabs = (c, to) => tabs(CLS.map(x => ['Class ' + x, to(x), x === c]), 'classes');
const select = (label, opts, attr) => '<label class="select"><select aria-label="' + label + '" ' + attr + '>' + opts.map(([v, t, on]) => '<option value="' + v + '"' + (on ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>' + I.chev + '</label>';
const line = (title, small, right, attr) => '<' + (attr ? 'button type="button" ' + attr : 'div') + ' class="line"><span>' + title + '<small>' + small + '</small></span><b>' + right + '</b></' + (attr ? 'button' : 'div') + '>';
const link = (label, attr, icon = '') => btn('textlink', (icon || '') + ' ' + label, attr);
const tick = (label, on, attr) => '<label class="tick"><input type="checkbox" ' + (on ? 'checked ' : '') + attr + '><span>' + I.tick + '</span><b>' + esc(label) + '</b></label>';

function page({ title, sub, print = 0, tab, back, body, actions = '', small, cls = '' }) {
  main.innerHTML = '<section class="screen ' + cls + '" data-tab="' + tab + '" aria-label="' + esc(title) + '"><div class="scroll"><header class="cover print-' + print + '"><div class="identity">' +
    (back ? goBtn('return', I.back + ' Back', back) : I.pen + ' MEHTA CLASSES') + '</div><h1 class="' + (small ? 'small-title' : '') + '">' + esc(title) + '</h1><div class="subtitle">' + esc(sub) + '</div></header>' + body + '</div>' +
    (actions ? '<div class="actions">' + actions + '</div>' : '') + '</section>';
  $('nav').hidden = tab < 0;
  $$('nav button').forEach(n => +n.dataset.tab === tab ? n.setAttribute('aria-current', 'page') : n.removeAttribute('aria-current'));
  document.title = title + ' · Mehta Classes';
}

/* ---- screens ---- */
let first = null, tip = '', undo = null, sel = {}, test = null;
const clash = (c, d, i, t) => CLS.find(o => o !== c && st.week[o][d][i] === t);
const taking = (c, s) => st.stu[c].filter(x => x.subs.includes(s));
const ranked = (c, s) => st.ch[c][s].filter(x => x.by.length).sort((a, b) => b.by.length - a.by.length);
const hours = t => CLS.reduce((n, c) => n + st.week[c].flat().filter(x => x === t).length, 0) * 4;
const collected = () => CLS.reduce((n, c) => n + st.stu[c].filter(x => x.paid).length * st.fee, 0);
const payTotal = () => st.teach.reduce((n, _, i) => n + hours(i) * st.rate, 0);
const spent = () => st.exp.reduce((n, x) => n + x.a, 0);

function register(cell) {
  const today = new Date().toDateString();
  return '<div class="register"><div class="times"><span>Day</span>' + TIMES.map(t => '<span>' + t + '</span>').join('') + '</div>' +
    DAYS.map((d, i) => '<div class="day ' + (dates[i].toDateString() === today ? 'today' : '') + '"><div class="day-date"><span>' + d + '<b>' + String(dates[i].getDate()).padStart(2, '0') + '</b></span></div>' + [0, 1].map(j => cell(i, j)).join('') + '</div>').join('') + '</div>';
}
const moneyTabs = on => tabs([['Total', 'money', on === 0], ['Fees', 'fees-8', on === 1], ['Pay', 'pay', on === 2], ['Costs', 'expenses', on === 3]]);
const exam = p => '<div class="exam"><h2>' + esc(p.t) + '</h2><div class="spread"><b>' + p.q.length * 3 + ' minutes</b><b>' + p.q.length + ' marks</b></div><ol>' + p.q.map(q => '<li><b>' + esc(q.q) + '</b><div>' + q.o.map(esc).join(' &nbsp; / &nbsp; ') + '</div></li>').join('') + '</ol></div>';
const paperNow = () => {
  const { c, s } = sel.paper, rank = ranked(c, s).map(x => x.n), r = n => { const i = rank.indexOf(n); return i < 0 ? 99 : i; };
  const q = st.q.filter(x => x.c === c && x.s === s && sel.paper.ch.has(x.ch)).sort((a, b) => r(a.ch) - r(b.ch));
  return { t: SUB[s] + ' · Class ' + c, q, c, s };
};
const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_');
const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
const testLink = p => location.href.split('#')[0] + '#t=' + pack({ t: p.t, q: p.q.map(q => [q.q, q.o, q.a]) });
const wa = text => window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');

const R = {
  week(c) {
    page({
      title: 'Timetable', sub: weekLabel, tab: 0, cls: 'timetable',
      body: classTabs(c, x => 'week-' + x) + '<div class="inset">' + register((d, j) => {
        const t = st.week[c][d][j], on = first && first.c === c && first.d === d && first.j === j;
        return btn('lesson', '<span class="subject s' + t + '" data-teacher="' + t + '"><b>' + SUB[t] + '</b><small>' + esc(st.teach[t].short) + '</small></span>', 'data-slot="' + [c, d, j] + '" aria-pressed="' + !!on + '" aria-label="' + DAYS[d] + ' ' + TIMES[j] + ' ' + SUB[t] + '"');
      }) + '<div class="tip" aria-live="polite">' + (tip || I.tip + '<span>Tap two lectures to swap</span>') + '</div></div>'
    });
  },
  students(c) {
    const list = st.stu[c];
    page({
      title: 'People', sub: list.length + ' students', print: 1, tab: 1,
      body: tabs([['Students', 'students-' + c, true], ['Teachers', 'teacher-0']]) + classTabs(c, x => 'students-' + x) + '<div class="inset">' +
        (list.length ? list.map((s, i) => btn('roster', '<span class="roll">' + String(i + 1).padStart(2, '0') + '</span><div><b>' + esc(s.n) + '</b><div class="muted">' + (s.subs.map(k => SUB[k]).join(' · ') || 'No subject yet') + '</div></div>', 'data-student="' + [c, i] + '" style="width:100%;justify-content:flex-start;text-align:left;font-weight:400"')).join('')
          : '<div class="empty">' + I.empty + '<h2>No students yet</h2><p>Once you add a student, their subjects will show up next to their name.</p></div>') +
        link('Add a student', 'data-student="' + [c, -1] + '"', I.plus) + '</div>'
    });
  },
  teacher(t) {
    page({
      title: 'Teachers', sub: weekLabel, print: 1, tab: 1,
      body: tabs([['Students', 'students-8'], ['Teachers', 'teacher-' + t, true]]) + '<div class="inset"><div class="pick">' + select('Choose teacher', st.teach.map((x, i) => ['teacher-' + i, x.n + ' · ' + x.sub, i === t]), 'data-switch') + '</div>' +
        register((d, j) => { const c = CLS.find(x => st.week[x][d][j] === t); return c ? goBtn('teacher-slot', '<span class="subject s' + t + '">Class ' + c + '</span>', 'week-' + c) : '<button type="button" class="teacher-slot" disabled><span class="muted">Free</span></button>'; }) +
        link('Change this teacher’s name', 'data-teacher-edit="' + t + '"', I.edit) + '</div>'
    });
  },
  syllabus(c, s) {
    const list = st.ch[c][s], done = list.filter(x => x.done).length;
    sel.syl = [c, s];
    page({
      title: 'Syllabus', sub: 'Term 2 · ' + new Date().getFullYear(), print: 1, tab: 2,
      body: classTabs(c, x => 'syllabus-' + x + '-' + s) + '<div class="inset"><div class="pick">' + select('Subject', SUB.map((n, k) => ['syllabus-' + c + '-' + k, n, k === s]), 'data-switch') + '<b class="count">' + done + ' of ' + list.length + ' taught</b></div><div class="progress"><i style="width:' + (100 * done / (list.length || 1)) + '%"></i></div><div class="checklist">' +
        list.map((x, i) => '<div class="chapter">' + tick(x.n, x.done, 'data-done="' + i + '"') + btn('edit', I.edit, 'data-chapter="' + i + '" aria-label="Edit ' + esc(x.n) + '"') + '</div>').join('') + '</div>' + link('Add chapter', 'data-chapter="-1"', I.plus) + '</div>',
      actions: goBtn('solid', 'Important chapters ' + I.star, 'important-' + c + '-' + s)
    });
  },
  important(c, s) {
    const list = ranked(c, s);
    page({
      title: 'Important', sub: 'Class ' + c + ' · ' + SUB[s], print: 2, tab: 2, back: 'syllabus-' + c + '-' + s,
      body: '<div class="inset"><div class="heading"><h2>Top chapters</h2></div><p>Ranked by how many people said it is important. Tap a chapter to clear it.</p>' +
        (list.map((x, i) => btn('rank', '<strong>' + (i + 1) + '</strong><div><b>' + esc(x.n) + '</b><div class="muted">' + x.by.map(esc).join(' · ') + '</div></div>', 'data-clear="' + [c, s, st.ch[c][s].indexOf(x)] + '" style="width:100%;justify-content:flex-start;text-align:left;font-weight:400"')).join('') || '<p class="notice">Nothing marked yet.</p>') +
        link('Add a source', 'data-source="' + [c, s] + '"', I.plus) + '</div>',
      actions: btn('solid', 'Share list' + I.send, 'data-share="' + [c, s] + '"' + (list.length ? '' : ' disabled'))
    });
  },
  papers() {
    const p = sel.paper || (sel.paper = { c: 8, s: 0, ch: null });
    if (!p.ch) { const imp = ranked(p.c, p.s).map(x => x.n); p.ch = new Set(imp.length ? imp : st.ch[p.c][p.s].map(x => x.n)); }
    const n = paperNow().q.length;
    page({
      title: 'Paper maker', small: true, sub: 'Class ' + p.c + ' · ' + SUB[p.s], print: 2, tab: 3,
      body: '<div class="tabs classes">' + CLS.map(c => btn(c === p.c ? 'current' : '', 'Class ' + c, 'data-pc="' + c + '"')).join('') + '</div><div class="inset"><div class="pick">' + select('Subject', SUB.map((x, k) => [k, x, k === p.s]), 'data-ps') + '</div><div class="heading"><h2>Pick chapters</h2></div><div class="checklist">' +
        st.ch[p.c][p.s].map(x => { const k = st.q.filter(q => q.c === p.c && q.s === p.s && q.ch === x.n).length; return '<div class="chapter">' + tick(x.n, p.ch.has(x.n), 'data-pick="' + esc(x.n) + '"') + '<span class="muted">' + (x.by.length ? '★ ' : '') + k + '</span></div>'; }).join('') +
        '</div><div class="test-meta">' + I.clock + n + ' questions · ' + n * 3 + ' minutes</div>' + link('Add a question', 'data-addq', I.plus) +
        (st.scores.length ? '<div class="heading"><h2>Marks</h2></div>' + st.scores.slice(0, 8).map(x => line(esc(x.n), esc(x.t), x.m)).join('') : '') + '</div>',
      actions: btn('solid', 'See the paper ' + I.arrow, 'data-see')
    });
  },
  paper(printing) {
    if (!sel.paper || !paperNow().q.length) return go('papers');
    const p = paperNow();
    page({
      title: printing ? 'Print' : 'Class test', small: !printing, sub: printing ? p.t : 'Practice paper', print: 2, tab: 3, back: printing ? 'paper' : 'papers',
      body: '<div class="inset">' + exam(p) + (printing ? '<p>Name: ______________________</p>' : link('Try as a student', 'data-try', I.eye)) + '</div>',
      actions: printing ? btn('solid', 'Print now ' + I.print, 'data-print') : goBtn('outline', 'Print ' + I.print, 'print') + goBtn('solid', 'Send online test ' + I.send, 'send')
    });
  },
  send() {
    if (!sel.paper || !paperNow().q.length) return go('papers');
    const p = paperNow(), list = taking(p.c, p.s);
    page({
      title: 'Online test', small: true, sub: p.t, print: 2, tab: 3, back: 'paper',
      body: '<div class="inset"><div class="heading"><h2>For ' + list.length + ' students</h2></div><p>Only students taking ' + SUB[p.s] + ' are listed. Send the link to your class group on WhatsApp.</p>' + list.map(x => '<div class="line">' + esc(x.n) + I.yes + '</div>').join('') + '</div>',
      actions: btn('outline', 'Preview ' + I.eye, 'data-try') + btn('solid', 'Send on WhatsApp ' + I.send, 'data-wa')
    });
  },
  test() {
    if (!test) return go('week-8');
    const { t, q } = test, i = test.i, own = !test.fromLink;
    if (i === -1) return page({
      title: t.split(' · ')[0] + ' test', small: true, sub: t, print: 2, tab: -1, back: own ? 'paper' : '',
      body: '<div class="inset"><div class="heading"><h2>Your name</h2></div><p>' + q.length + ' questions. Choose one answer for each.</p><label class="line"><input id="who" style="width:100%;min-height:48px;padding:11px;border:1px solid var(--ink)" placeholder="Name" value="' + esc(test.name) + '"></label></div>',
      actions: btn('solid', 'Start ' + I.arrow, 'data-next')
    });
    if (i === q.length) {
      const score = q.filter((x, n) => test.pick[n] === x[2]).length;
      return page({
        title: 'Your result', small: true, sub: test.name + ' · ' + t, print: 2, tab: -1, back: own ? 'paper' : '',
        body: '<div class="inset"><div class="score">' + score + ' / ' + q.length + '</div><div class="tip">' + (score === q.length ? 'Full marks, ' : 'Nice work, ') + esc(test.name) + '!</div><div class="heading"><h2>Your answers</h2></div>' +
          q.map((x, n) => { const ok = test.pick[n] === x[2]; return '<div class="line"><span>' + (n + 1) + '. ' + esc(x[0]) + (ok ? '' : '<small>Right answer: ' + esc(x[1][x[2]]) + '</small>') + '</span><b class="' + (ok ? '' : 'red') + '">' + esc(x[1][test.pick[n]]) + ' ' + (ok ? I.yes : I.no) + '</b></div>'; }).join('') + '</div>',
        actions: btn('outline', 'Try again ' + I.again, 'data-again') + (own ? goBtn('solid', 'Teacher view ' + I.arrow, 'papers') : btn('solid', 'Send marks ' + I.send, 'data-marks="' + score + '"'))
      });
    }
    page({
      title: t.split(' · ')[0] + ' test', small: true, sub: test.name + ' · ' + t, print: 2, tab: -1, back: own ? 'paper' : '',
      body: '<div class="inset"><div class="pick"><b>Question ' + (i + 1) + ' of ' + q.length + '</b></div><div class="progress"><i style="width:' + (100 * (i + 1) / q.length) + '%"></i></div><h2 class="question">' + esc(q[i][0]) + '</h2>' +
        q[i][1].map((o, n) => '<label class="answer"><input type="radio" name="q" data-ans="' + n + '"' + (test.pick[i] === n ? ' checked' : '') + '><span>' + 'ABCD'[n] + '</span>' + esc(o) + '</label>').join('') + '</div>',
      actions: btn('solid', (i === q.length - 1 ? 'See result ' : 'Next question ') + I.arrow, 'data-next')
    });
  },
  money() {
    const due = CLS.flatMap(c => st.stu[c]).filter(x => !x.paid).length, all = CLS.reduce((n, c) => n + st.stu[c].length, 0);
    page({
      title: 'Money', sub: monthLabel, print: 3, tab: 4,
      body: moneyTabs(0) + '<div class="inset"><div class="balance">Money left<strong>' + rs(collected() - payTotal() - spent()) + '</strong></div>' +
        line('Fees paid', (all - due) + ' of ' + all + ' students', rs(collected()) + ' ' + I.go, 'data-go="fees-8"') +
        line('Teacher pay', st.teach.reduce((n, _, i) => n + hours(i), 0) + ' hours', '− ' + rs(payTotal()) + ' ' + I.go, 'data-go="pay"') +
        line('Other spending', st.exp.length + ' entries', '− ' + rs(spent()) + ' ' + I.go, 'data-go="expenses"') +
        '<p class="notice">' + rs(due * st.fee) + ' still due from ' + due + ' students. This is left out of the total.</p></div>'
    });
  },
  fees(c) {
    page({
      title: 'Fees', sub: monthLabel, print: 3, tab: 4,
      body: moneyTabs(1) + classTabs(c, x => 'fees-' + x) + '<div class="inset"><p>Tap a name when the fee comes.</p>' +
        st.stu[c].map((s, i) => line(esc(s.n), s.paid ? 'Paid' : 'Due', rs(st.fee) + (s.paid ? ' ' + I.yes : ''), 'data-paid="' + [c, i] + '"')).join('') + link('Change monthly fee', 'data-number="fee"', I.edit) + '</div>'
    });
  },
  pay() {
    page({
      title: 'Pay', sub: monthLabel, print: 3, tab: 4,
      body: moneyTabs(2) + '<div class="inset"><div class="heading"><h2>Teacher hours</h2></div><p>Hours come from the timetable, four weeks.</p>' + st.teach.map((t, i) => line(esc(t.n), hours(i) + ' hours × ' + rs(st.rate), rs(hours(i) * st.rate))).join('') + line('Total', '', rs(payTotal())) + link('Change rate per hour', 'data-number="rate"', I.edit) + '</div>'
    });
  },
  expenses() {
    page({
      title: 'Spending', sub: monthLabel, print: 3, tab: 4,
      body: moneyTabs(3) + '<div class="inset"><div class="heading"><h2>Other spending</h2></div>' + st.exp.map((x, i) => line(esc(x.n), esc(x.d), rs(x.a), 'data-exp="' + i + '"')).join('') + line('Total', '', rs(spent())) + link('Add spending', 'data-exp="-1"', I.plus) + '</div>'
    });
  }
};

/* ---- routing ---- */
function show() {
  if (sheet.open) sheet.close();
  const h = location.hash.slice(1);
  if (h.startsWith('s=')) {
    try { return studentView(unpack(h.slice(2))); } catch (e) { location.hash = ''; return; }
  }
  $('nav').hidden = false;
  if (h.startsWith('t=')) {
    if (!test || test.hash !== h) {
      try { const d = unpack(h.slice(2)); test = { t: d.t, q: d.q, i: -1, pick: [], name: '', hash: h, fromLink: true }; }
      catch (e) { main.innerHTML = '<section class="screen"><div class="scroll"><div class="inset"><div class="empty">' + I.empty + '<h2>This link is broken</h2><p>Ask your teacher to send it again.</p></div></div></div></section>'; $('nav').hidden = true; return; }
    }
    return R.test();
  }
  const [name, a, b] = (h || 'week-8').split('-');
  if (name !== 'week') { first = null; tip = ''; undo = null; }
  if (name === 'print') R.paper(true);
  else if (name === 'paper') R.paper(false);
  else if (R[name]) R[name](a === undefined ? (name === 'week' || name === 'students' || name === 'fees' ? 8 : 0) : +a, +b || 0);
  else R.week(8);
  $('.scroll').scrollTop = 0;
}
const go = id => { if (location.hash === '#' + id) show(); else location.hash = id; };
const redraw = () => { const y = $('.scroll').scrollTop; show(); $('.scroll').scrollTop = y; };

function openSheet(title, html, action = 'Done', onDone) {
  $('#sheet-title').textContent = title;
  $('#sheet-content').innerHTML = html;
  $('#accept').textContent = action;
  $('#accept').onclick = () => { if (onDone && onDone() === false) return; sheet.close(); };
  sheet.showModal();
}
const field = (label, id, value = '', type = 'text') => '<label>' + label + '<input id="' + id + '" type="' + type + '" value="' + esc(value) + '"></label>';
const val = id => $('#' + id).value.trim();
const extra = (label, fn) => { $('#sheet-content').insertAdjacentHTML('beforeend', link(label, 'id="extra"')); $('#extra').onclick = () => { fn(); save(); sheet.close(); redraw(); }; };
const saved = fn => () => { if (fn() === false) return false; save(); redraw(); };

function swap(c, d, j) {
  if (!first) { first = { c, d, j }; tip = '<span>Pick a second lecture</span><button class="cancel">Cancel</button>'; return redraw(); }
  const a = first; first = null; tip = '';
  if (a.d === d && a.j === j) return redraw();
  const x = st.week[c][a.d][a.j], y = st.week[c][d][j];
  if (x === y) { redraw(); return openSheet('Same lecture', '<p>Both slots have the same teacher and subject. Pick two different lectures.</p>', 'Got it'); }
  for (const [t, dd, jj] of [[x, d, j], [y, a.d, a.j]]) {
    const o = clash(c, dd, jj, t);
    if (o) { redraw(); return openSheet('Teacher clash', '<p class="notice"><b>' + esc(st.teach[t].short) + '</b> already teaches Class ' + o + ' on ' + DAYS[dd] + ' at ' + TIMES[jj] + '.</p><p>Nothing has moved. Choose another pair of lectures.</p>', 'Pick again'); }
  }
  st.week[c][a.d][a.j] = y; st.week[c][d][j] = x; save();
  tip = '<span>Lectures swapped</span><button class="undo">Undo</button>';
  undo = () => { st.week[c][a.d][a.j] = x; st.week[c][d][j] = y; save(); tip = ''; redraw(); };
  redraw();
}

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset, nums = k => d[k].split(',').map(Number);
  if (b.matches('.close')) return sheet.close();
  if (b.id === 'accept' || b.id === 'extra') return;
  if (b.matches('.cancel')) { first = null; tip = ''; return redraw(); }
  if (b.matches('.undo')) return undo && undo();
  if (d.slot) return swap(...nums('slot'));
  if (d.go) return go(d.go);
  if (d.student) {
    const [c, i] = nums('student'), s = st.stu[c][i] || { n: '', subs: [], paid: false };
    openSheet(i < 0 ? 'New student' : s.n, field('Name', 'f-name', s.n) + SUB.map((n, k) => '<label class="tick"><input type="checkbox" data-sub="' + k + '"' + (s.subs.includes(k) ? ' checked' : '') + '><span>' + I.tick + '</span><b>' + n + '</b></label>').join(''), i < 0 ? 'Add' : 'Save', saved(() => {
      if (!val('f-name')) return false;
      s.n = val('f-name'); s.subs = $$('[data-sub]', sheet).filter(x => x.checked).map(x => +x.dataset.sub);
      if (i < 0) st.stu[c].push(s);
    }));
    if (i >= 0) extra('Remove this student', () => st.stu[c].splice(i, 1));
    return;
  }
  if (d.teacherEdit !== undefined) {
    const t = st.teach[+d.teacherEdit];
    return openSheet('Teacher', field('Full name', 'f-name', t.n) + field('Name on the timetable', 'f-short', t.short), 'Save', saved(() => { if (!val('f-name')) return false; t.n = val('f-name'); t.short = val('f-short') || t.n; }));
  }
  if (d.chapter !== undefined) {
    const [c, s] = sel.syl, i = +d.chapter, list = st.ch[c][s], x = list[i] || { n: '', done: false, by: [] };
    openSheet(i < 0 ? 'New chapter' : 'Edit chapter', field('Chapter name', 'f-name', x.n), i < 0 ? 'Add' : 'Save', saved(() => {
      const n = val('f-name'); if (!n || list.some(o => o !== x && o.n === n)) return false;
      st.q.forEach(q => { if (q.c === c && q.s === s && q.ch === x.n) q.ch = n; });
      x.n = n; if (i < 0) list.push(x); sel.paper = null;
    }));
    if (i >= 0) extra('Remove this chapter', () => { list.splice(i, 1); sel.paper = null; });
    return;
  }
  if (d.source) {
    const [c, s] = nums('source');
    return openSheet('Add a source', '<label>Chapter</label>' + select('Chapter', st.ch[c][s].map((x, i) => [i, x.n]), 'id="f-ch"') + field('Who said it? (teacher, old paper, student)', 'f-who'), 'Remember', saved(() => {
      const who = val('f-who'), x = st.ch[c][s][+val('f-ch')]; if (!who || !x) return false;
      if (!x.by.includes(who)) x.by.push(who);
      sel.paper = null;
    }));
  }
  if (d.clear) {
    const [c, s, i] = nums('clear'), x = st.ch[c][s][i];
    return openSheet(x.n, '<p>Said by ' + x.by.map(esc).join(', ') + '.</p><p>Remove it from the important list?</p>', 'Remove', saved(() => { x.by = []; sel.paper = null; }));
  }
  if (d.share) {
    const [c, s] = nums('share'), list = ranked(c, s);
    return openSheet('Share preview', '<p>Class ' + c + ' · ' + SUB[s] + '</p><ol>' + list.map(x => '<li>' + esc(x.n) + '</li>').join('') + '</ol>', 'Send on WhatsApp', () => { wa('Class ' + c + ' ' + SUB[s] + ': important chapters\n' + list.map((x, i) => (i + 1) + '. ' + x.n).join('\n')); });
  }
  if (d.pc) { sel.paper = { c: +d.pc, s: sel.paper.s, ch: null }; return redraw(); }
  if (d.addq !== undefined) {
    const { c, s } = sel.paper;
    return openSheet('New question', '<label>Chapter</label>' + select('Chapter', st.ch[c][s].map((x, i) => [i, x.n]), 'id="f-ch"') + field('Question', 'f-q') + field('Right answer', 'f-a') + field('Wrong answer 1', 'f-b') + field('Wrong answer 2', 'f-c'), 'Add', saved(() => {
      const q = val('f-q'), o = [val('f-a'), val('f-b'), val('f-c')], x = st.ch[c][s][+val('f-ch')];
      if (!q || o.some(y => !y) || !x) return false;
      const a = st.q.length % 3; [o[0], o[a]] = [o[a], o[0]];
      st.q.push({ c, s, ch: x.n, q, o, a }); sel.paper.ch.add(x.n);
    }));
  }
  if (d.see !== undefined) {
    if (!paperNow().q.length) return openSheet('No questions yet', '<p>Tick a chapter that has questions, or add a question first. The number beside a chapter shows how many it has.</p>', 'Go back');
    return go('paper');
  }
  if (d.try !== undefined) { const p = paperNow(); test = { t: p.t, q: p.q.map(q => [q.q, q.o, q.a]), i: -1, pick: [], name: '' }; return go('test'); }
  if (d.wa !== undefined) { const p = paperNow(); return wa(p.t + ' test: ' + testLink(p)); }
  if (d.print !== undefined) return window.print();
  if (d.next !== undefined) {
    if (test.i === -1) { test.name = val('who'); if (!test.name) return openSheet('Your name', '<p>Write your name first.</p>', 'Got it'); }
    else if (test.pick[test.i] === undefined) return openSheet('Pick an answer', '<p>Choose one answer to go on.</p>', 'Got it');
    test.i++;
    if (test.i === test.q.length && !test.fromLink) { st.scores.unshift({ n: test.name, t: test.t, m: test.q.filter((x, n) => test.pick[n] === x[2]).length + '/' + test.q.length }); save(); }
    return redraw();
  }
  if (d.again !== undefined) { test.i = -1; test.pick = []; return redraw(); }
  if (d.marks !== undefined) return wa(test.name + ': ' + d.marks + '/' + test.q.length + ' in ' + test.t);
  if (d.paid) { const [c, i] = nums('paid'); st.stu[c][i].paid = !st.stu[c][i].paid; save(); return redraw(); }
  if (d.number) {
    const k = d.number;
    return openSheet(k === 'fee' ? 'Monthly fee' : 'Rate per hour', field('Amount in rupees', 'f-n', st[k], 'number'), 'Save', saved(() => { const n = +val('f-n'); if (!(n >= 0) || !val('f-n')) return false; st[k] = n; }));
  }
  if (d.exp !== undefined) {
    const i = +d.exp, x = st.exp[i] || { n: '', a: '', d: dm(new Date()) };
    openSheet(i < 0 ? 'Add spending' : 'Edit spending', field('What for', 'f-name', x.n) + field('Amount in rupees', 'f-n', x.a, 'number'), 'Save', saved(() => { if (!val('f-name') || !(+val('f-n') > 0)) return false; x.n = val('f-name'); x.a = +val('f-n'); if (i < 0) st.exp.push(x); }));
    if (i >= 0) extra('Remove this entry', () => st.exp.splice(i, 1));
  }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.switch !== undefined) return go(t.value);
  if (d.ps !== undefined) { sel.paper = { c: sel.paper.c, s: +t.value, ch: null }; return redraw(); }
  if (d.done !== undefined) { const [c, s] = sel.syl; st.ch[c][s][+d.done].done = t.checked; save(); return redraw(); }
  if (d.pick !== undefined) { t.checked ? sel.paper.ch.add(d.pick) : sel.paper.ch.delete(d.pick); return redraw(); }
  if (d.ans !== undefined) test.pick[test.i] = +d.ans;
});
document.head.insertAdjacentHTML('beforeend', '<style>@media print{nav,.actions,.cover{display:none!important}.app,.screen,.scroll,main{height:auto;max-height:none;overflow:visible;box-shadow:none}.app:before{display:none}}</style>');
/* ---- two sides: the office changes lectures and notices, students open a link ---- */
if (st.wk !== weekLabel) { st.wk = weekLabel; st.chg = []; st.sent = {}; }
st.chg = st.chg || []; st.sent = st.sent || {};
const KINDS = ['Cancelled', 'Extra class', 'Test', 'Bring this', 'Study this'];
const ENDS = [17, 18];
const noticesFor = c => st.chg.filter(n => n.c === c);
const movedFrom = (c, d, j) => st.sent[c] && st.sent[c][d][j] !== st.week[c][d][j];
const studentData = c => ({
  c, label: weekLabel, at: new Date().toISOString(),
  days: dates.map((day, d) => ({ iso: [day.getFullYear(), day.getMonth(), day.getDate()], name: DAYS[d] + ' ' + day.getDate(),
    slots: TIMES.map((time, j) => { const t = st.week[c][d][j], next = st.ch[c][t].find(x => !x.done);
      return { time, sub: SUB[t], who: st.teach[t].short, study: next ? next.n : '', moved: !!movedFrom(c, d, j),
        notes: noticesFor(c).filter(n => n.d === d && n.j === j).map(n => [n.k, n.text, n.pri]) }; }) }))
});
const studentLink = c => location.href.split('#')[0] + '#s=' + pack(studentData(c));
function studentView(data) {
  const all = data.days.flatMap(day => day.slots.map((x, j) => ({ ...x, day: day.name, end: new Date(day.iso[0], day.iso[1], day.iso[2], ENDS[j]) })));
  const off = x => x.notes.some(n => n[0] === 'Cancelled');
  const next = all.find(x => x.end > new Date() && !off(x));
  const urgent = all.filter(x => x.end > new Date()).flatMap(x => x.notes.filter(n => n[2]).map(n => ({ x, n })));
  const row = x => '<div class="line' + (off(x) ? ' off' : '') + '"><div><b>' + esc(x.time) + ' · ' + esc(x.sub) + '</b><div class="muted">' + esc(x.who) + (x.study ? ' · ' + esc(x.study) : '') + '</div>' +
    (x.moved ? '<div class="flag">Changed</div>' : '') + x.notes.map(n => '<div class="flag">' + esc(n[0]) + (n[1] ? ': ' + esc(n[1]) : '') + '</div>').join('') + '</div></div>';
  $('nav').hidden = true;
  main.innerHTML = '<section class="screen"><div class="scroll"><div class="inset student"><p class="muted">MEHTA CLASSES · Class ' + +data.c + ' · ' + esc(data.label) + '</p>' +
    urgent.map(u => '<div class="urgent"><b>' + esc(u.n[0]) + ' · ' + esc(u.x.day) + ', ' + esc(u.x.time) + '</b><span>' + esc(u.x.sub) + (u.n[1] ? ': ' + esc(u.n[1]) : '') + '</span></div>').join('') +
    (next ? '<div class="next"><span>Next class · ' + esc(next.day) + ', ' + esc(next.time) + '</span><h1>' + esc(next.sub) + '</h1><p>' + esc(next.who) + (next.study ? '<br>Study: ' + esc(next.study) : '') + '</p></div>' : '<div class="next"><h1>Week done</h1><p>Ask for next week’s link.</p></div>') +
    data.days.map(day => '<h2>' + esc(day.name) + '</h2>' + day.slots.map(row).join('')).join('') +
    '<p class="muted">Sent ' + esc(new Date(data.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })) + '</p></div></div></section>';
}
function noticeSheet(c) {
  const opts = (list, id, label) => '<label>' + label + '<select id="' + id + '">' + list.map((x, i) => '<option value="' + i + '">' + esc(x) + '</option>').join('') + '</select></label>';
  openSheet('Change or notice · Class ' + c, opts(DAYS.map((d, i) => d + ' ' + dates[i].getDate()), 'f-d', 'Day') + opts(TIMES, 'f-j', 'Time') + opts(KINDS, 'f-k', 'What') +
    field('Message for students', 'f-text') + '<label class="check"><input id="f-pri" type="checkbox" checked> Important: show on top</label>', 'Add', saved(() => {
      st.chg.push({ c, d: +val('f-d'), j: +val('f-j'), k: KINDS[+val('f-k')], text: val('f-text'), pri: $('#f-pri').checked });
    }));
}
const officeBlock = c => '<div class="office">' + btn('solid', 'Add a change or notice', 'data-notice="' + c + '"') +
  noticesFor(c).map(n => line(esc(n.k) + ' · ' + DAYS[n.d] + ' ' + TIMES[n.j], esc(n.text || (n.pri ? 'Important' : '')), 'Remove', 'data-unnotice="' + st.chg.indexOf(n) + '"')).join('') +
  btn('outline', 'Send to students on WhatsApp', 'data-send="' + c + '"') + btn('textlink', 'See what students see', 'data-peek="' + c + '"') + '</div>';
const oldWeek = R.week;
R.week = c => { oldWeek(c); $('.scroll .inset').insertAdjacentHTML('beforeend', officeBlock(c)); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.notice) return noticeSheet(+d.notice);
  if (d.unnotice !== undefined) { st.chg.splice(+d.unnotice, 1); save(); return redraw(); }
  if (d.peek) { location.hash = 's=' + pack(studentData(+d.peek)); return; }
  if (d.send) { const url = studentLink(+d.send); if (!st.sent[d.send]) { st.sent[d.send] = st.week[d.send].map(x => x.slice()); save(); } return wa('Class ' + d.send + ' timetable, ' + weekLabel + ': ' + url); }
});
window.addEventListener('hashchange', show);
show();

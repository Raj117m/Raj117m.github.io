'use strict';
const KEY = 'xchart.v1';
const uid = () => Math.random().toString(36).slice(2, 9);
const E = (id, name, how, view, base, a, b) => ({ id, name, how, view, base, a, b });

function seed() {
  const lie = { upper_arm_l: 0 };
  const bent = { thigh_l: -45, shin_l: 105, foot_l: 30, thigh_r: -45, shin_r: 105, foot_r: 30 };
  return {
    clinic: { name: 'Sample Physio Clinic', by: 'Your physiotherapist', phone: '', colour: '#1F7A74' },
    ex: [
      E('e1', 'Arm raise, forward', 'Lift the straight arm in front, then lower slowly.', 'side', 'stand', {}, { upper_arm_l: -165 }),
      E('e2', 'Arm raise, sideways', 'Lift both arms out to the side, then lower.', 'front', 'stand', {}, { upper_arm_l: -92, upper_arm_r: 92 }),
      E('e3', 'Elbow bend', 'Keep the elbow by your side and bend it up.', 'side', 'stand', {}, { forearm_l: -135 }),
      E('e4', 'Neck side bend', 'Tip the head gently towards one shoulder.', 'front', 'stand', { head: -22 }, { head: 22 }),
      E('e5', 'Mini squat', 'Bend the knees a little, keep heels down.', 'side', 'stand', {}, { torso: 22, thigh_l: -45, shin_l: 75, foot_l: -30, thigh_r: -45, shin_r: 75, foot_r: -30, upper_arm_l: -80, upper_arm_r: -80 }),
      E('e6', 'Knee bend, standing', 'Bend one knee, bringing the heel up behind.', 'side', 'stand', {}, { shin_l: 100 }),
      E('e7', 'Straight leg raise, lying', 'Lying on your back, lift one straight leg.', 'side', 'back', { ...lie, thigh_r: -45, shin_r: 105, foot_r: 30 }, { ...lie, thigh_l: -42, thigh_r: -45, shin_r: 105, foot_r: 30 }),
      E('e8', 'Bridge', 'Knees bent, lift the hips, then lower.', 'side', 'back', { ...bent }, { ...bent, tilt: -16, thigh_l: -5, thigh_r: -5, shin_l: 82, shin_r: 82 }),
      E('e9', 'Heel raise', 'Rise on to your toes, then lower.', 'side', 'stand', {}, { foot_l: 38, foot_r: 38 }),
      E('e10', 'Knee straighten, sitting', 'Sit tall and straighten one knee.', 'side', 'sit', {}, { shin_l: 4 }),
    ],
    patients: [
      { id: 'p1', name: 'Asha (sample)', phone: '00000 00001', note: 'Stop if it hurts and tell me.', items: [{ ex: 'e8', sets: 2, reps: 10, hold: 5 }, { ex: 'e7', sets: 2, reps: 8, hold: 3 }] },
      { id: 'p2', name: 'Ravi (sample)', phone: '00000 00002', note: '', items: [{ ex: 'e1', sets: 3, reps: 10, hold: 2 }] },
    ],
  };
}

let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
db = db || seed();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { toast('Could not save on this phone'); } };

const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const getEx = id => db.ex.find(x => x.id === id);
let tab = 'patients', cur = null, edit = null, pose = 'b', timer;
function toast(m) { $('#toast').textContent = m; clearTimeout(timer); timer = setTimeout(() => { $('#toast').textContent = ''; }, 3500); }

const field = (label, key, val, type = 'text') => `<label>${label}<input data-k="${key}" type="${type}" value="${esc(val)}"></label>`;
const figure = (id, cls) => `<div class="${cls}" data-ex="${id}">${Rig.svg(id === 'draft' ? edit : getEx(id), 1)}</div>`;

const screens = {
  patients() {
    return `<h2>Patients</h2>${db.patients.map(p => `<div class="card row" data-act="open" data-id="${p.id}"><div class="grow"><b>${esc(p.name || 'No name')}</b><div class="muted">${p.items.length} exercises</div></div><button>Open</button></div>`).join('')}
    <button class="fill wide" data-act="newP">+ New patient</button>`;
  },
  chart() {
    const p = cur;
    const picked = p.items.map((it, i) => { const x = getEx(it.ex); return `<div class="card"><div class="row">${figure(x.id, 'thumb')}<b class="grow">${esc(x.name)}</b><button class="del" data-act="drop" data-i="${i}" aria-label="Remove">✕</button></div>
      <div class="three">${['sets', 'reps', 'hold'].map(k => `<label>${k === 'hold' ? 'Hold (sec)' : k[0].toUpperCase() + k.slice(1)}<input type="number" min="0" inputmode="numeric" data-i="${i}" data-n="${k}" value="${it[k]}"></label>`).join('')}</div></div>`; }).join('');
    const left = db.ex.filter(x => !p.items.some(i => i.ex === x.id));
    return `<h2>Chart</h2><div class="card">${field('Patient name', 'name', p.name)}${field('WhatsApp number', 'phone', p.phone, 'tel')}</div>
    ${picked}
    <label>Add from your list<select data-add><option value="">Choose an exercise…</option>${left.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></label>
    <label>Note for patient<textarea data-k="note" rows="2">${esc(p.note)}</textarea></label>
    <button class="fill wide" data-act="preview">See chart and send</button>
    <button class="del wide" data-act="delP">Delete patient</button>`;
  },
  preview() {
    return `<canvas id="sheet" width="1080" height="600"></canvas>
    <button class="fill wide" data-act="share" disabled>Send picture on WhatsApp</button>
    <button class="wide" data-act="text">Send as text to this number</button>
    <button class="wide" data-act="back">Back to edit</button>
    <p class="muted">You press send yourself. Nothing goes by itself.</p>`;
  },
  exercises() {
    return `<h2>Your exercises</h2><button class="fill wide" data-act="newE">+ New exercise</button><br><br>
    ${db.ex.map(x => `<div class="card row" data-act="editE" data-id="${x.id}">${figure(x.id, 'thumb')}<div class="grow"><b>${esc(x.name)}</b><div class="muted">${esc(x.how)}</div></div></div>`).join('')}`;
  },
  editor() {
    const x = edit;
    const opt = (v, t, sel) => `<option value="${v}"${v === sel ? ' selected' : ''}>${t}</option>`;
    const joints = [['upper_arm_l', 'Shoulder'], ['forearm_l', 'Elbow'], ['thigh_l', 'Hip'], ['shin_l', 'Knee'], ['foot_l', 'Ankle'], ['upper_arm_r', 'Other shoulder'], ['forearm_r', 'Other elbow'], ['thigh_r', 'Other hip'], ['shin_r', 'Other knee'], ['foot_r', 'Other ankle'], ['torso', 'Back'], ['head', 'Neck'], ['tilt', 'Lift hips']];
    const now = { ...Rig.BASE[x.base], ...x[pose] };
    return `<h2>Exercise</h2><div class="card">${figure('draft', 'stage')}</div>
    ${field('Name', 'name', x.name)}<label>How to do it<textarea data-k="how" rows="2">${esc(x.how)}</textarea></label>
    <label>Start from a movement<select data-copy><option value="">Keep this one</option>${db.ex.map(e => `<option value="${e.id}">${esc(e.name)}</option>`).join('')}</select></label>
    <div class="three" style="grid-template-columns:1fr 1fr"><label>Body position<select data-k="base">${opt('stand', 'Standing', x.base)}${opt('sit', 'Sitting', x.base)}${opt('back', 'On back', x.base)}${opt('front', 'On front', x.base)}</select></label>
    <label>Seen from<select data-k="view">${opt('side', 'Side', x.view)}${opt('front', 'Front', x.view)}</select></label></div>
    <p class="chips"><button data-act="pose" data-p="a" class="${pose === 'a' ? 'on' : ''}">Set start</button><button data-act="pose" data-p="b" class="${pose === 'b' ? 'on' : ''}">Set finish</button></p>
    <div class="card">${joints.map(([k, n]) => `<label>${n}<input type="range" min="-180" max="180" step="2" data-j="${k}" value="${now[k] || 0}"></label>`).join('')}</div>
    <button class="fill wide" data-act="saveE">Save exercise</button>
    <button class="wide" data-act="cancelE">Cancel</button>
    ${getEx(x.id) ? '<button class="del wide" data-act="delE">Delete exercise</button>' : ''}`;
  },
  clinic() {
    const c = db.clinic;
    return `<h2>Your clinic</h2><div class="card">${field('Clinic name', 'name', c.name)}${field('Your name', 'by', c.by)}${field('Clinic phone', 'phone', c.phone, 'tel')}${field('Colour', 'colour', c.colour, 'color')}</div>
    <p class="muted">Everything stays on this phone.</p><button class="del wide" data-act="reset">Reset sample data</button>`;
  },
};

function brand() {
  $('#clinic').textContent = db.clinic.name;
  document.documentElement.style.setProperty('--brand', db.clinic.colour);
}
function render(keep) {
  const y = scrollY;
  brand();
  app.innerHTML = screens[tab]();
  $('#tabs').innerHTML = [['patients', 'Patients'], ['exercises', 'Exercises'], ['clinic', 'Clinic']].map(([k, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('');
  scrollTo(0, keep ? y : 0);
  if (tab === 'preview') drawChart();
}

/* The chart picture: what she sees is exactly what gets sent. */
let file = null;
const picture = svg => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
function wrap(g, text, x, y, width, lh, draw = true) {
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    if (line && g.measureText(line + ' ' + word).width > width) { if (draw) g.fillText(line, x, y); y += lh; line = word; }
    else line = line ? line + ' ' + word : word;
  }
  if (draw && line) g.fillText(line, x, y);
  return y + (line ? lh : 0);
}
async function drawChart() {
  file = null;
  const p = cur, c = db.clinic, cv = $('#sheet'), rowH = 360;
  const imgs = await Promise.all(p.items.map(it => picture(Rig.svg(getEx(it.ex), 1, true, 440))));
  if (!cv.isConnected) return;
  const g = cv.getContext('2d');
  g.font = '34px system-ui';
  const noteH = p.note ? wrap(g, p.note, 0, 0, 940, 46, false) + 70 : 0;
  cv.height = 290 + p.items.length * rowH + noteH + 90;
  g.fillStyle = '#F6F0E4'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = c.colour; g.fillRect(0, 0, cv.width, 170);
  g.fillStyle = '#fff'; g.font = 'bold 56px Georgia'; g.fillText(c.name, 40, 80, 1000);
  g.font = '32px system-ui'; g.fillText([c.by, c.phone].filter(Boolean).join(' · '), 40, 130, 1000);
  g.fillStyle = '#23302D'; g.font = 'bold 44px Georgia'; g.fillText('Home exercises for ' + (p.name || 'you'), 40, 240, 1000);
  p.items.forEach((it, i) => {
    const x = getEx(it.ex), y = 280 + i * rowH;
    g.fillStyle = '#FFFDF8'; g.beginPath(); g.roundRect(24, y, 1032, rowH - 20, [8, 36, 12, 30]); g.fill();
    g.drawImage(imgs[i], 40, y + 10, 352, 320);
    g.fillStyle = '#23302D'; g.font = 'bold 40px system-ui';
    let ty = wrap(g, `${i + 1}. ${x.name}`, 420, y + 62, 600, 46);
    g.font = '30px system-ui'; g.fillStyle = '#6B7570'; wrap(g, x.how, 420, ty + 4, 600, 38);
    g.font = 'bold 36px system-ui'; g.fillStyle = c.colour;
    g.fillText(dose(it), 420, y + rowH - 50, 600);
  });
  let y = 280 + p.items.length * rowH + 40;
  g.fillStyle = '#23302D'; g.font = '34px system-ui';
  if (p.note) wrap(g, p.note, 40, y, 940, 46);
  g.fillStyle = '#6B7570'; g.font = '26px system-ui';
  g.fillText('Faded figure = start. Solid figure = finish.', 40, cv.height - 34);
  cv.toBlob(b => {
    if (!cv.isConnected) return;
    file = new File([b], 'exercise-chart.png', { type: 'image/png' });
    app.querySelector('[data-act=share]').disabled = false;
  });
}
const dose = it => `${it.sets} sets × ${it.reps} reps` + (+it.hold ? ` · hold ${it.hold}s` : '');
const waNumber = s => { const d = String(s).replace(/\D/g, ''); return d.length === 10 ? '91' + d : d; };
/* The patient's name is left out of the link on purpose. */
const message = p => [`Your home exercises from ${db.clinic.name}:`, ...p.items.map((it, i) => `${i + 1}. ${getEx(it.ex).name}: ${dose(it)}`), p.note].filter(Boolean).join('\n');

const actions = {
  open: el => { cur = db.patients.find(p => p.id === el.dataset.id); tab = 'chart'; },
  newP: () => { cur = { id: uid(), name: '', phone: '', note: '', items: [] }; db.patients.push(cur); tab = 'chart'; },
  delP: () => { if (!confirm('Delete this patient?')) return false; db.patients = db.patients.filter(p => p !== cur); tab = 'patients'; },
  drop: el => { cur.items.splice(+el.dataset.i, 1); },
  preview: () => { if (!cur.items.length) { toast('Add one exercise first'); return false; } tab = 'preview'; },
  back: () => { tab = 'chart'; },
  share: () => {
    if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(() => {});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); toast('Picture saved. Attach it in WhatsApp.'); }
    return false;
  },
  text: () => { window.open(`https://wa.me/${waNumber(cur.phone)}?text=${encodeURIComponent(message(cur))}`, '_blank', 'noopener'); return false; },
  newE: () => { edit = { id: uid(), name: '', how: '', view: 'side', base: 'stand', a: {}, b: {} }; pose = 'b'; tab = 'editor'; },
  editE: el => { edit = structuredClone(getEx(el.dataset.id)); pose = 'b'; tab = 'editor'; },
  pose: el => { pose = el.dataset.p; },
  saveE: () => {
    if (!edit.name.trim()) { toast('Give it a name'); return false; }
    const i = db.ex.findIndex(x => x.id === edit.id);
    if (i < 0) db.ex.unshift(edit); else db.ex[i] = edit;
    tab = 'exercises';
  },
  cancelE: () => { tab = 'exercises'; },
  delE: () => {
    if (!confirm('Delete this exercise? It also leaves patient charts.')) return false;
    db.ex = db.ex.filter(x => x.id !== edit.id);
    db.patients.forEach(p => { p.items = p.items.filter(i => i.ex !== edit.id); });
    tab = 'exercises';
  },
  reset: () => { if (!confirm('Erase your changes and bring back sample data?')) return false; db = seed(); },
};

document.addEventListener('click', e => {
  const el = e.target.closest('[data-tab],[data-act]');
  if (!el) return;
  if (el.dataset.tab) { tab = el.dataset.tab; render(); return; }
  const act = el.dataset.act;
  if (actions[act](el) === false) return;
  save();
  render(['drop', 'pose'].includes(act));
});
app.addEventListener('input', e => {
  const d = e.target.dataset, v = e.target.value;
  if (d.j) { edit[pose][d.j] = +v; return; }
  const target = tab === 'editor' ? edit : tab === 'clinic' ? db.clinic : cur;
  if (d.n) cur.items[+d.i][d.n] = Math.max(0, parseInt(v, 10) || 0);
  else if (d.k) target[d.k] = v;
  else return;
  if (tab !== 'editor') save();
  if (tab === 'clinic') brand();
});
app.addEventListener('change', e => {
  const t = e.target;
  if ('add' in t.dataset && t.value) { cur.items.push({ ex: t.value, sets: 2, reps: 10, hold: 0 }); save(); render(true); }
  else if ('copy' in t.dataset && t.value) { const { view, base, a, b } = structuredClone(getEx(t.value)); Object.assign(edit, { view, base, a, b }); render(true); }
  else if (t.dataset.k === 'base' || t.dataset.k === 'view') render(true);
});

render();
Rig.start(id => id === 'draft' ? edit : getEx(id));

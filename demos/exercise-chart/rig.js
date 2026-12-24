/* Jointed figure. Pose = joint angles (degrees, SVG clockwise). Parts keep the art's draw order;
   each gets matrix = parent's matrix x rotation about its own pivot. */
'use strict';
const Rig = (() => {
  const PARENT = { torso: 'pelvis', head: 'torso' };
  const ALIAS = { head: 'neck', torso: 'waist', pelvis: 'pelvis' };
  const JOINT = { upper_arm: 'shoulder', forearm: 'elbow', hand: 'wrist', thigh: 'hip', shin: 'knee', foot: 'ankle' };
  for (const s of ['l', 'r']) Object.assign(PARENT, {
    ['upper_arm_' + s]: 'torso', ['forearm_' + s]: 'upper_arm_' + s, ['hand_' + s]: 'forearm_' + s,
    ['thigh_' + s]: 'pelvis', ['shin_' + s]: 'thigh_' + s, ['foot_' + s]: 'shin_' + s });
  const PARTS = ['pelvis', 'torso', 'head', ...['l', 'r'].flatMap(s => Object.keys(JOINT).map(k => `${k}_${s}`))];
  const BASE = { stand: {}, sit: { thigh_l: -90, thigh_r: -90, shin_l: 90, shin_r: 90 },
    back: { root: -90 }, front: { root: 90 } };

  /* Plain placeholder until the real art arrives (art.js). Same part ids and pivot_ circles. */
  function placeholder(view) {
    const side = view === 'side';
    const sx = side ? { l: 200, r: 200 } : { l: 244, r: 156 };
    const hx = side ? { l: 200, r: 200 } : { l: 222, r: 178 };
    const piv = (n, x, y) => `<circle id="pivot_${n}" cx="${x}" cy="${y}" r="5" fill="#fff" opacity=".85"/>`;
    const bone = (x1, y1, x2, y2, w, c) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
    const g = (id, body) => `<g id="${id}">${body}</g>`;
    const skin = '#C9764F', shirt = '#1F7A74', pants = '#16433F';
    const arm = (s, c, t) => { const x = sx[s], f = side ? 0 : (s === 'l' ? 8 : -8);
      return g('upper_arm_' + s, bone(x, 150, x + f, 232, 28, t) + piv('upper_arm_' + s, x, 150))
        + g('forearm_' + s, bone(x + f, 232, x + f * 2, 308, 22, c) + piv('forearm_' + s, x + f, 232))
        + g('hand_' + s, bone(x + f * 2, 312, x + f * 2, 328, 20, c) + piv('hand_' + s, x + f * 2, 308)); };
    const leg = (s, t) => { const x = hx[s], toe = side ? 34 : (s === 'l' ? 10 : -10);
      return g('thigh_' + s, bone(x, 300, x, 415, 36, t) + piv('thigh_' + s, x, 300))
        + g('shin_' + s, bone(x, 415, x, 525, 28, t) + piv('shin_' + s, x, 415))
        + g('foot_' + s, bone(x, 532, x + toe, 534, 20, '#D9583B') + piv('foot_' + s, x, 525)); };
    const torso = g('torso', bone(200, 148, 200, 268, side ? 52 : 74, shirt) + piv('torso', 200, 270));
    const pelvis = g('pelvis', bone(side ? 200 : 180, 292, side ? 200 : 220, 292, 46, pants) + piv('pelvis', 200, 292));
    const head = g('head', bone(200, 132, 200, 112, 18, skin) + `<circle cx="200" cy="86" r="36" fill="${skin}"/>`
      + `<path d="M164 84a36 36 0 0 1 72-4q-30 2-42-16-8 18-30 20z" fill="#2B1D10"/>`
      + (side ? '<circle cx="221" cy="86" r="4" fill="#2B1D10"/>' : '<circle cx="187" cy="90" r="4" fill="#2B1D10"/><circle cx="213" cy="90" r="4" fill="#2B1D10"/>')
      + piv('head', 200, 126));
    const body = side
      ? arm('r', '#A95F3E', '#14564F') + leg('r', '#0F302D') + pelvis + torso + head + leg('l', pants) + arm('l', skin, '#2E968E')
      : leg('r', pants) + leg('l', pants) + pelvis + torso + head + arm('r', skin, '#2E968E') + arm('l', skin, '#2E968E');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 580">${body}</svg>`;
  }

  const cache = {};
  function load(view) {
    if (cache[view]) return cache[view];
    const art = window.ART && window.ART[view];
    const doc = new DOMParser().parseFromString(art || placeholder(view), 'image/svg+xml');
    const svg = doc.documentElement;
    const find = id => svg.querySelector(`[id="${id}"]`);
    const piv = {};
    for (const p of PARTS) {
      const [, kind, s] = p.match(/^(.*)_([lr])$/) || [];
      const c = find('pivot_' + p) || find('pivot_' + (kind ? JOINT[kind] + '_' + s : ALIAS[p]));
      if (c) piv[p] = [+c.getAttribute('cx'), +c.getAttribute('cy')];
    }
    if (art) svg.querySelectorAll('[id^="pivot_"]').forEach(n => n.setAttribute('opacity', '0'));
    const vb = (svg.getAttribute('viewBox') || '0 0 400 580').split(/[\s,]+/).map(Number);
    return (cache[view] = { inner: svg.innerHTML, piv, vb });
  }

  /* Returns part matrices plus the ground-touching offset. */
  function solve(art, pose) {
    const M = {}, { piv, vb } = art;
    const u = vb[3] / 580;
    const hip = piv.pelvis || piv.thigh_l || [vb[0] + vb[2] / 2, vb[1] + vb[3] / 2];
    const about = (deg, p) => new DOMMatrix().translate(p[0], p[1]).rotate(deg || 0).translate(-p[0], -p[1]);
    const root = about(pose.root, hip).multiply(about(pose.tilt, piv.head || hip));
    const mat = p => M[p] || (M[p] = (PARENT[p] ? mat(PARENT[p]) : root).multiply(about(pose[p], piv[p] || hip)));
    PARTS.forEach(mat);
    let low = -1e9, seat = [hip[0], hip[1]];
    const box = [1e9, -1e9, 1e9]; // left, right, top
    const touch = (p, x, y, r) => {
      const q = M[p].transformPoint({ x, y }), big = p.startsWith('hand') ? 55 : r;
      low = Math.max(low, q.y + r * u);
      box[0] = Math.min(box[0], q.x - big * u); box[1] = Math.max(box[1], q.x + big * u); box[2] = Math.min(box[2], q.y - big * u);
    };
    for (const p in piv) touch(p, piv[p][0], piv[p][1], p[0] === 'f' && p[2] === 'o' ? 10 : 20);
    for (const s of ['l', 'r']) if (piv['foot_' + s]) touch('foot_' + s, piv['foot_' + s][0] + 34 * u, piv['foot_' + s][1] + 18 * u, 10);
    if (piv.head) touch('head', piv.head[0], piv.head[1] - 40 * u, 36);
    const floor = vb[1] + vb[3] - 20 * u;
    const s = M.pelvis.transformPoint({ x: seat[0], y: seat[1] });
    return { M, dy: floor - low, floor, u, hip, seat: s, box: [box[0], box[1], box[2] + floor - low] };
  }

  const full = (ex, pose) => Object.assign({}, BASE[ex.base] || {}, pose);
  const mix = (a, b, t) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) o[k] = (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * t; return o; };
  /* One steady picture frame per exercise, just big enough for the whole movement. */
  function frame(ex) {
    const art = load(ex.view), a = full(ex, ex.a), b = full(ex, ex.b);
    const all = [0, .5, 1].map(t => solve(art, mix(a, b, t)));
    const u = all[0].u, floor = all[0].floor + 24 * u;
    const left = Math.min(...all.map(r => r.box[0])) - (ex.base === 'sit' ? 40 * u : 0);
    const right = Math.max(...all.map(r => r.box[1]));
    const top = Math.min(...all.map(r => r.box[2])) - 8 * u;
    const w = Math.max(right - left, (floor - top) * 1.1), h = w / 1.1;
    return [(left + right - w) / 2, floor - h, w, h];
  }

  /* Static SVG text: floor, chair, optional faded start pose, figure. */
  function svg(ex, t, ghost, size) {
    const art = load(ex.view), a = full(ex, ex.a), b = full(ex, ex.b);
    const figure = (pose, attrs) => {
      const r = solve(art, pose);
      const box = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      box.innerHTML = art.inner;
      for (const p of PARTS) {
        const el = box.querySelector(`[id="${p}"]`);
        if (!el) continue;
        const m = r.M[p];
        el.setAttribute('transform', `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f + r.dy})`);
      }
      return { r, box, out: `<g ${attrs || ''}>${box.innerHTML}</g>` };
    };
    const main = figure(mix(a, b, t));
    const { r } = main, view = frame(ex), [x, , w] = view;
    let extra = `<path d="M${x + 20} ${r.floor}H${x + w - 20}" stroke="#CDBFA8" stroke-width="6" stroke-linecap="round"/>`;
    if (ex.base === 'sit') {
      const sx = r.seat.x, sy = r.seat.y + r.dy + 26 * r.u, k = r.u;
      extra += `<path d="M${sx - 45 * k} ${sy - 140 * k}V${r.floor}M${sx - 45 * k} ${sy}H${sx + 70 * k}V${r.floor}" stroke="#B59A74" stroke-width="12" fill="none" stroke-linecap="round"/>`;
    }
    const old = ghost ? figure(a, 'opacity=".22"').out : '';
    const dim = size ? `width="${size}" height="${Math.round(size / 1.1)}"` : '';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(' ')}" ${dim}>${extra}${old}${main.out.replace('<g ', '<g class="fig" ')}</svg>`;
  }

  function move(el, ex, t) {
    const art = load(ex.view), r = solve(art, mix(full(ex, ex.a), full(ex, ex.b), t));
    for (const p of PARTS) {
      const n = el.querySelector(`.fig [id="${p}"]`), m = r.M[p];
      if (n) n.setAttribute('transform', `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f + r.dy})`);
    }
  }

  /* One loop animates every [data-ex] box on screen: move, hold, return. */
  let lookup = () => null;
  const ease = x => x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2;
  let last = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (now - last < 45) return;
    last = now;
    const s = (now / 1000) % 4;
    const t = s < 1.4 ? ease(s / 1.4) : s < 2.4 ? 1 : s < 3.6 ? 1 - ease((s - 2.4) / 1.2) : 0;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('[data-ex]').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const ex = lookup(el.dataset.ex);
      if (!ex) return;
      const sig = JSON.stringify(ex) + still;
      if (el.sig !== sig) { el.innerHTML = svg(ex, still ? 1 : t, still); el.sig = sig; }
      else if (!still) move(el, ex, t);
    });
  }
  return { svg, PARTS, BASE, start: fn => { lookup = fn; requestAnimationFrame(tick); } };
})();

import * as T from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = p => 1 - Math.pow(1 - p, 3);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- textures drawn here, so nothing is borrowed ---------- */
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const texCache = new Map();
function tex(id) {
  if (texCache.has(id)) return texCache.get(id);
  const [kind, a, b, c] = id.split('|'), S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d'), r = rnd(id.length * 977 + id.charCodeAt(3) * 31); x.fillStyle = a; x.fillRect(0, 0, S, S);
  const line = (n, f) => { for (let i = 0; i < n; i++) f(i); };
  if (kind === 'wood') {
    line(30, () => { const px = r() * S, w = 20 + r() * 130; x.fillStyle = r() > .5 ? b : c; x.globalAlpha = .05 + r() * .09; for (const o of [-S, 0, S]) x.fillRect(px + o, 0, w, S); });
    line(520, () => { const px = r() * S, amp = 2 + r() * 7, ph = Math.floor(1 + r() * 2), p0 = r() * 6; x.strokeStyle = r() > .3 ? b : c; x.globalAlpha = .05 + r() * .2; x.lineWidth = .5 + r() * 1.5; x.beginPath(); for (let y = 0; y <= S; y += 16) x.lineTo(px + Math.sin(y / S * Math.PI * 2 * ph + p0) * amp, y); x.stroke(); });
    line(900, () => { x.globalAlpha = .10 + r() * .15; x.fillStyle = b; x.fillRect(r() * S, r() * S, 1.1, 8 + r() * 34); });
  } else if (kind === 'matt') {
    line(9000, () => { x.globalAlpha = .035; x.fillStyle = r() > .5 ? b : c; x.fillRect(r() * S, r() * S, 1.5, 1.5); });
  } else if (kind === 'quartz') {
    line(7000, () => { x.globalAlpha = .06 + r() * .12; x.fillStyle = r() > .5 ? b : c; const q = r() * 2.2; x.fillRect(r() * S, r() * S, q, q); });
    line(9, () => { let px = r() * S, py = r() * S, an = r() * 6; x.strokeStyle = b; x.globalAlpha = .13; x.lineWidth = 1 + r() * 2.4; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 46; k++) { an += (r() - .5) * .55; px += Math.cos(an) * 17; py += Math.sin(an) * 17; x.lineTo(px, py); } x.stroke(); });
  } else if (kind === 'terrazzo') {
    const pal = [b, c, '#8b7a69', '#d8c7ae', '#59605a']; line(1300, () => { const px = r() * S, py = r() * S, q = 3 + Math.pow(r(), 3) * 24, n = 4 + Math.floor(r() * 3), a0 = r() * 6; x.globalAlpha = .9; x.fillStyle = pal[Math.floor(r() * pal.length)]; for (const ox of [0, px < 40 ? S : px > S - 40 ? -S : 0]) { x.beginPath(); for (let k = 0; k < n; k++) x.lineTo(px + ox + Math.cos(a0 + k / n * 6.28) * q * (.6 + r() * .5), py + Math.sin(a0 + k / n * 6.28) * q * (.6 + r() * .5)); x.fill(); } });
  } else if (kind === 'tile') {
    const nx = +c.split('x')[0], ny = +c.split('x')[1], shift = c.endsWith('s'), w = S / nx, h = S / parseInt(ny); x.fillStyle = b; x.fillRect(0, 0, S, S);
    for (let j = 0; j < parseInt(ny); j++) for (let i = -1; i <= nx; i++) { const ox = shift && j % 2 ? w / 2 : 0, L = (r() - .5) * 15; x.globalAlpha = 1; x.fillStyle = a; x.fillRect(i * w + ox + 2, j * h + 2, w - 4, h - 4); x.globalAlpha = Math.abs(L) / 100; x.fillStyle = L > 0 ? '#fff' : '#000'; x.fillRect(i * w + ox + 2, j * h + 2, w - 4, h - 4); const g = x.createLinearGradient(0, j * h, 0, j * h + h); g.addColorStop(0, 'rgba(255,255,255,.20)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.10)'); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(i * w + ox + 2, j * h + 2, w - 4, h - 4); }
  }
  x.globalAlpha = 1; const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; texCache.set(id, t); return t;
}

/* A surface that can change finish as a ripple from the point you touched. World position is the map, so grain runs true across every door. */
const clock = { value: 0 };
function surface(id, size, rough, opt = {}) {
  const u = { mA: { value: tex(id) }, mB: { value: tex(id) }, rad: { value: 99 }, org: { value: new T.Vector3() }, size: { value: size }, shiftBy: { value: opt.panel || 0 } };
  const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: rough, metalness: 0, envMapIntensity: opt.env ?? .9 }); m.userData = { u, id, rough, to: rough };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN;').replace('#include <project_vertex>', '#include <project_vertex>\nvP=(modelMatrix*vec4(transformed,1.)).xyz; vN=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN; uniform sampler2D mA,mB; uniform float rad,size,shiftBy; uniform vec3 org; float edgeGlow;')
      .replace('#include <map_fragment>', `vec3 an=abs(vN); vec2 uvw=an.y>.6?vP.xz:(an.x>.6?vP.zy:vP.xy);
        if(shiftBy>0.) uvw.y+=floor(vP.x/shiftBy)*.37+floor(vP.y/.31)*.21; uvw/=size;
        float d=distance(vP,org), wob=sin(vP.x*9.+vP.y*7.)*.035+sin(vP.y*17.-vP.x*13.)*.018, k=smoothstep(rad+.02,rad-.02,d+wob);
        diffuseColor.rgb*=mix(texture2D(mA,uvw).rgb,texture2D(mB,uvw).rgb,k); edgeGlow=smoothstep(.07,0.,abs(d+wob-rad))*step(rad,9.);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.2,.01)*edgeGlow*1.6;');
  };
  return m;
}

export const FINISH = {
  base: { oak: ['wood|#b98d5a|#75491f|#ddb985', .5], sage: ['matt|#8c9a80|#75836a|#a6b39a', .62], night: ['matt|#1d1d1e|#101011|#2e2e30', .5], ivory: ['matt|#d8cbb3|#bfb199|#ece2cf', .5], clay: ['matt|#a4553a|#87422b|#bd6e50', .6], walnut: ['wood|#6b4428|#3a2113|#94683f', .5] },
  top: { quartz: ['quartz|#dfd9cd|#a3988a|#ffffff', .2], terrazzo: ['terrazzo|#e5ddcf|#b86a48|#3f4642', .3], granite: ['quartz|#2a2a2b|#5c5a57|#0f0f10', .2] },
  tile: { square: ['tile|#e4dac8|#a99d8a|6x6', .2], stack: ['tile|#cdd1be|#8f927f|10x4', .2], stone: ['quartz|#4a4643|#776f68|#2b2826', .4] },
  floor: { sand: ['tile|#a8977f|#7f705c|2x2', .38] }
};
export const LOOKS = { oak: { base: 'oak', upper: 'ivory', top: 'quartz', tile: 'square' }, sage: { base: 'sage', upper: 'ivory', top: 'terrazzo', tile: 'stack' }, night: { base: 'night', upper: 'walnut', top: 'granite', tile: 'stone' } };

export function makeKitchen(canvas, opt = {}) {
  const small = Math.min(innerWidth, innerHeight) < 700, gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
  gl.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.75)); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(); scene.background = new T.Color(0x0b0b0c); const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  const cam = new T.PerspectiveCamera(36, 1, .1, 40), root = new T.Group(); scene.add(root);

  const M = {
    base: surface(FINISH.base.oak[0], 1.1, .55, { panel: .5 }), upper: surface(FINISH.base.ivory[0], 1.1, .55, { panel: .5 }), top: surface(FINISH.top.quartz[0], 1.3, .22, { env: 1.1 }), tile: surface(FINISH.tile.square[0], .62, .24, { env: 1.2 }), floor: surface(FINISH.floor.sand[0], 1.2, .5),
    wall: new T.MeshStandardMaterial({ color: 0xc9baa4, roughness: .95, envMapIntensity: .55 }), body: new T.MeshStandardMaterial({ color: 0x3a3632, roughness: .9 }), dark: new T.MeshStandardMaterial({ color: 0x141414, roughness: .7 }), steel: new T.MeshStandardMaterial({ color: 0xc9cbcc, roughness: .26, metalness: 1 }), brass: new T.MeshStandardMaterial({ color: 0xc79a55, roughness: .28, metalness: 1 }),
    glass: new T.MeshStandardMaterial({ color: 0x0c0c0d, roughness: .08, metalness: .2 }), leaf: new T.MeshStandardMaterial({ color: 0x4f7a3b, roughness: .6, side: T.DoubleSide }), pot: new T.MeshStandardMaterial({ color: 0xb06a48, roughness: .85 }), wood: new T.MeshStandardMaterial({ color: 0x9a6a3e, roughness: .6 }), fruit: new T.MeshStandardMaterial({ color: 0xfd6d03, roughness: .5 }), strip: new T.MeshBasicMaterial({ color: 0xffd9a0 }), out: new T.MeshBasicMaterial({ toneMapped: false }), roof: new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  };
  // the view outside
  { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#cfe2ee'); g.addColorStop(.55, '#f7f3e6'); g.addColorStop(1, '#c4d3a4'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); const r = rnd(77); x.filter = 'blur(7px)'; for (let i = 0; i < 60; i++) { x.fillStyle = ['#7f9b5b', '#a7bd7c', '#5f7f49'][i % 3]; x.globalAlpha = .55; x.beginPath(); x.arc(r() * 256, 175 + r() * 90, 12 + r() * 22, 0, 7); x.fill(); } M.out.map = new T.CanvasTexture(c); M.out.map.colorSpace = T.SRGBColorSpace; }

  const sun = new T.DirectionalLight(0xfff0d8, 5); sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: .5, far: 12 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5; scene.add(sun, sun.target);
  const sky = new T.HemisphereLight(0xeaf2ff, 0xb9a58a, .55), room = new T.PointLight(0xffe2bd, 6, 9, 1.6); room.position.set(.4, 2.35, 2.5); scene.add(sky, room); const under = [0, 1].map(() => { const l = new T.PointLight(0xffc98a, 0, 1.9, 1.5); scene.add(l); return l; });

  const box = (w, h, d, mat, x = 0, y = 0, z = 0, r = .004) => { const m = new T.Mesh(new RoundedBoxGeometry(Math.max(w, .002), Math.max(h, .002), Math.max(d, .002), 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const cyl = (r1, r2, h, mat, x, y, z, n = 40) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, h, n), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
  const fadeTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 64; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); return new T.CanvasTexture(c); })();
  const shade = (w, h, x, y, z, rx, flip) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: fadeTex, transparent: true, depthWrite: false, opacity: .34 })); m.position.set(x, y, z); m.rotation.x = rx; if (flip) m.rotation.z = Math.PI; m.renderOrder = 2; return m; };

  let pieces = new Map(), items = [], S = null, dims = {};
  function piece(want, key, sig, out, make, tag) { want.push({ key, sig: key + sig, out, make, tag }); }

  /* ---------- the plan: from what the customer said to what stands where ---------- */
  function plan(s) {
    const w = s.width, want = [], CH = s.lower ? .81 : .87, UB = s.lower ? 1.27 : 1.43, UH = .64, D = .6, L = -w / 2, xs = -w * .1, xh = w * .29, tall = s.store ? .62 : 0, wW = s.light ? 1.16 : .92, wy0 = CH + .17, wy1 = 2.1, hoodW = s.fry ? .9 : .6; dims = { w, CH, UB, UH, xs, xh, tall, L, wW, wy0, wy1 };
    piece(want, 'room', [w, CH, wW].join(), [0, 0, 0], g => {
      const f = new T.Mesh(new T.PlaneGeometry(w + 6, 7), M.floor); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, 3.2); f.receiveShadow = true; g.add(f);
      const x0 = xs - wW / 2, x1 = xs + wW / 2, H = 2.7, t = .16, W2 = w / 2 + 3; const sh = new T.Shape([[L - .16, 0], [W2, 0], [W2, H], [L - .16, H]].map(q => new T.Vector2(...q))); sh.holes.push(new T.Path([[x0, wy0], [x0, wy1], [x1, wy1], [x1, wy0]].map(q => new T.Vector2(...q)))); const wl = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false }), M.wall); wl.position.z = -t; wl.castShadow = wl.receiveShadow = true; g.add(wl);
      g.add(box(.16, H, 6, M.wall, L - .08, H / 2, 3, .001)); const roof = new T.Mesh(new T.BoxGeometry(w + 8, .1, 9), M.roof); roof.position.set(0, 2.78, 3.3); roof.castShadow = true; g.add(roof); const o = new T.Mesh(new T.PlaneGeometry(wW * 1.7, (wy1 - wy0) * 1.7), M.out); o.position.set(xs, (wy0 + wy1) / 2, -.42); g.add(o);
      for (const [bw, bh, bx, by] of [[wW, .045, xs, wy0 + .02], [wW, .045, xs, wy1 - .02], [.045, wy1 - wy0, x0 + .02, (wy0 + wy1) / 2], [.045, wy1 - wy0, x1 - .02, (wy0 + wy1) / 2], [.03, wy1 - wy0, xs, (wy0 + wy1) / 2]]) g.add(box(bw, bh, .05, M.dark, bx, by, -.09)); g.add(box(w + 3, .07, .012, M.wall, 1.5, .035, .006)); });
    piece(want, 'tiles', [w, CH, UB, wW].join(), [0, .1, .12], g => { const x0 = xs - wW / 2, x1 = xs + wW / 2, top = UB + UH; for (const [a, b, y0, y1] of [[L + tall, x0, CH, top], [x1, w / 2, CH, top], [x0, x1, CH, wy0]]) if (b - a > .02) { const m = new T.Mesh(new T.PlaneGeometry(b - a, y1 - y0), M.tile); m.position.set((a + b) / 2, (y0 + y1) / 2, .006); m.receiveShadow = true; g.add(m); } g.add(box(wW + .06, .025, .2, M.top, xs, wy0 - .012, .02)); }, { n: 'Wall tiles', k: 'tile' });

    // lower cabinets
    const fixed = [{ id: 'sink', x: xs, w: .8 }, { id: 'hob', x: xh, w: .78 }], runs = []; let c = L + tall; for (const f of fixed) { runs.push([c, f.x - f.w / 2]); c = f.x + f.w / 2; } runs.push([c, w / 2]); let idx = 0;
    const base = (id, x, bw, kind) => piece(want, 'b' + id, [x.toFixed(2), bw.toFixed(2), kind, CH].join(), [0, 0, .75], g => {
      const h = CH - .13; const low = id === 'sink' ? .2 : 0; if (low) g.add(box(.016, h - .004, D - .034, M.base, x - bw / 2 + .008, .1 + h / 2 - .002, (D - .034) / 2, .001), box(.016, h - .004, D - .034, M.base, x + bw / 2 - .008, .1 + h / 2 - .002, (D - .034) / 2, .001)); g.add(box(bw, h - .004 - low, D - .034, M.base, x, .1 + (h - low) / 2 - .002, (D - .034) / 2, .001), box(bw - .002, h - .012, .008, M.dark, x, .1 + h / 2 - .002, D - .03, .001), box(bw, .1, .04, M.dark, x, .05, D - .09, .001)); const rows = kind === 'drawers' ? [.42, .34, .24] : [1]; let y = .105; const usable = h - .022; for (const q of rows) { const fh = usable * q - .004; g.add(box(bw - .006, fh, .02, M.base, x, y + fh / 2, D - .01)); if (kind === 'drawers' || fh > .3) g.add(box(Math.min(.16, bw * .4), .007, .022, M.brass, x, y + fh - .001, D + .004, .002)); y += usable * q; }
    }, { n: kind === 'drawers' ? 'Pull-out drawers' : 'Lower cabinets', k: kind });
    runs.forEach(([a, b]) => { const gap = b - a, n = gap < .09 ? 0 : Math.max(1, Math.round(gap / .52)); for (let i = 0; i < n; i++) base(idx++, a + gap * (i + .5) / n, gap / n, gap / n < .3 ? 'doors' : s.lower ? 'drawers' : i % 2 ? 'drawers' : 'doors'); }); base('sink', xs, .8, 'doors'); base('hob', xh, .78, 'drawers');

    // worktop, cut around the sink
    piece(want, 'top', [w, CH, tall].join(), [0, .42, .2], g => { const y = CH - .016, d = D + .025, sw = .58, sd = .37, sz = .3, a = L + tall, x0 = xs - sw / 2, x1 = xs + sw / 2, z0 = sz - sd / 2, z1 = sz + sd / 2; g.add(box(x0 - a, .032, d, M.top, (a + x0) / 2, y, d / 2), box(w / 2 - x1, .032, d, M.top, (x1 + w / 2) / 2, y, d / 2), box(sw, .032, z0, M.top, xs, y, z0 / 2, .001), box(sw, .032, d - z1, M.top, xs, y, (z1 + d) / 2, .003)); }, { n: 'Stone worktop', k: 'top' });
    piece(want, 'sink', [w, CH].join(), [0, .62, .28], g => { const y = CH - .2, sw = .58, sd = .37; g.add(box(sw, .01, sd, M.steel, xs, y, .3, .002), box(.008, .19, sd, M.steel, xs - sw / 2, y + .095, .3, .002), box(.008, .19, sd, M.steel, xs + sw / 2, y + .095, .3, .002), box(sw, .19, .008, M.steel, xs, y + .095, .3 - sd / 2, .002), box(sw, .19, .008, M.steel, xs, y + .095, .3 + sd / 2, .002)); g.add(cyl(.02, .026, .03, M.brass, xs, CH + .015, .075), cyl(.011, .011, .26, M.brass, xs, CH + .15, .075)); const t = new T.Mesh(new T.TorusGeometry(.085, .011, 14, 40, Math.PI), M.brass); t.rotation.y = -Math.PI / 2; t.position.set(xs, CH + .28, .16); t.castShadow = true; g.add(t, cyl(.011, .013, .05, M.brass, xs, CH + .256, .245)); }, { n: 'Sink and tap', k: 'sink' });
    piece(want, 'hob', [w, CH].join(), [0, .66, .28], g => { g.add(box(.6, .012, .4, M.glass, xh, CH + .007, .32, .005)); for (const o of [-.15, .15]) { const r = new T.Mesh(new T.TorusGeometry(.062, .009, 12, 40), M.steel); r.rotation.x = Math.PI / 2; r.position.set(xh + o, CH + .03, .32); r.castShadow = true; g.add(r, cyl(.035, .04, .022, M.brass, xh + o, CH + .024, .32)); for (let k = 0; k < 4; k++) { const b = box(.1, .009, .009, M.dark, xh + o + Math.cos(k * Math.PI / 2) * .06, CH + .045, .32 + Math.sin(k * Math.PI / 2) * .06, .003); b.rotation.y = -k * Math.PI / 2; g.add(b); } } for (const o of [-.05, .05]) g.add(cyl(.013, .015, .018, M.steel, xh + o, CH + .022, .485)); }, { n: 'Stove', k: 'hob' });
    // chimney
    piece(want, 'hood', [w, hoodW, UB].join(), [0, .55, .5], g => { const y = Math.max(UB + .1, 1.5); g.add(box(hoodW, s.fry ? .1 : .055, .46, M.dark, xh, y, .23, .01), box(.2, 2.7 - y, .2, M.dark, xh, (y + 2.7) / 2, .1, .006)); const st = new T.Mesh(new T.PlaneGeometry(hoodW * .7, .02), M.strip); st.rotation.x = Math.PI / 2; st.position.set(xh, y - (s.fry ? .052 : .029), .3); g.add(st); }, { n: s.fry ? 'Strong wide chimney' : 'Slim chimney', k: s.fry ? 'hoodbig' : 'hood' });
    // upper cabinets, clear of window and chimney
    const ux = [[L + tall, xs - wW / 2 - .07], [xs + wW / 2 + .07, xh - hoodW / 2 - .02], [xh + hoodW / 2 + .02, w / 2]]; let ui = 0; const ul = [];
    ux.forEach(([a, b]) => { if (b - a < .15) return; ul.push([a, b]); const n = Math.max(1, Math.round((b - a) / .48)); for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + .5) / n, bw = (b - a) / n; piece(want, 'u' + ui++, [x.toFixed(2), bw.toFixed(2), UB].join(), [0, .28, .62], g => { g.add(box(bw, UH, .296, M.upper, x, UB + UH / 2, .148, .001), box(bw - .002, UH - .008, .01, M.dark, x, UB + UH / 2, .302, .001), box(bw - .006, UH - .004, .02, M.upper, x, UB + UH / 2, .322), box(Math.min(.14, bw * .4), .007, .02, M.brass, x, UB + .003, .33, .002)); }, { n: 'Wall cabinets', k: 'upper' }); } });
    piece(want, 'lights', [w, UB, ul.length, wW].join(), [0, .1, .4], g => { ul.forEach(([a, b]) => { const m = new T.Mesh(new T.PlaneGeometry(b - a - .06, .018), M.strip); m.rotation.x = Math.PI / 2; m.position.set((a + b) / 2, UB - .002, .2); g.add(m, shade(b - a, .2, (a + b) / 2, UB - .1, .012, 0)); }); g.add(shade(w - tall, .05, tall / 2, CH + .025, .011, 0, true), shade(w - tall, .34, tall / 2, .004, D + .09, -Math.PI / 2, true)); }, { n: 'Lights under cabinets', k: 'led' }); dims.ul = ul;
    if (s.store) piece(want, 'tall', [w].join(), [-.25, 0, .8], g => { const x = L + tall / 2; g.add(box(tall, 2.02, D - .034, M.base, x, 1.11, (D - .034) / 2, .001), box(tall - .002, 2.01, .008, M.dark, x, 1.11, D - .03, .001), box(tall, .1, .04, M.dark, x, .05, D - .09, .001), box(tall - .006, 1.2, .02, M.base, x, .105 + .6, D - .01), box(tall - .006, .81, .02, M.base, x, 1.31 + .405, D - .01), box(.009, .3, .02, M.brass, x + tall / 2 - .05, 1.1, D + .006, .003), box(.009, .3, .02, M.brass, x + tall / 2 - .05, 1.52, D + .006, .003)); }, { n: 'Tall store unit', k: 'tall' });
    if (s.two) piece(want, 'second', [w, CH].join(), [.75, 0, .35], g => { const x = w / 2 - .3, z = 1.32, len = 1.35; g.add(box(.52, CH - .13, len - .06, M.base, x, .1 + (CH - .13) / 2, z, .004), box(.46, .1, len - .14, M.dark, x, .05, z, .001), box(.62, .032, len, M.top, x, CH - .016, z)); for (let i = 1; i < 3; i++) g.add(box(.003, CH - .15, .006, M.dark, x - .261, .1 + (CH - .13) / 2, z - len / 2 + len * i / 3, .001)); g.add(shade(1.1, .4, x, .005, z + len / 2 + .16, -Math.PI / 2, true)); const b = box(.24, .02, .36, M.wood, x, CH + .011, z + .2, .008); b.rotation.y = .3; g.add(b, cyl(.05, .045, .11, M.steel, x + .02, CH + .055, z - .3)); }, { n: 'Second counter', k: 'second' });
    // a few everyday things
    piece(want, 'things', [w, CH, tall].join(), [0, .75, .3], g => {
      const x = clamp(xs - .62, L + tall + .16, 9), pot = new T.Mesh(new T.LatheGeometry([[0, 0], [.07, 0], [.105, .045], [.108, .08], [.075, .13], [.07, .145], [.092, .165], [.088, .17], [.06, .15]].map(p => new T.Vector2(...p)), 56), M.brass); pot.position.set(x, CH, .24); pot.castShadow = pot.receiveShadow = true; g.add(pot);
      const jx = Math.min(xh + .48, w / 2 - .12); [[0, .062, .15], [-.125, .052, .11]].forEach(([o, r, h]) => { if (jx + o > xh + .36) g.add(cyl(r, r, h, M.steel, jx + o, CH + h / 2, .17), cyl(r + .003, r + .003, .022, M.steel, jx + o, CH + h + .008, .17)); });
      const ox = (xs + xh) / 2; g.add(cyl(.12, .07, .045, M.pot, ox, CH + .024, .27)); for (const [a, b, h] of [[0, .03, .075], [-.055, -.025, .07], [.055, -.02, .07], [0, -.01, .125]]) { const f = new T.Mesh(new T.SphereGeometry(.037, 28, 20), M.fruit); f.position.set(ox + a, CH + h, .27 + b); f.castShadow = true; g.add(f); }
      const px = xs + wW / 2 - .16; g.add(cyl(.048, .036, .085, M.pot, px, wy0 + .044, .035)); const r = rnd(12); for (let i = 0; i < 17; i++) { const l = new T.Mesh(new T.SphereGeometry(.036, 10, 8), M.leaf); l.scale.set(.42, 1.55, .12); const an = r() * 6.28, q = .02 + r() * .06; l.position.set(px + Math.cos(an) * q, wy0 + .13 + r() * .11, .035 + Math.sin(an) * q * .7); l.rotation.set(r() - .5, an, (r() - .5) * 1.6); l.castShadow = true; g.add(l); } });
    return want;
  }

  /* ---------- moving between two plans ---------- */
  const anim = []; let dirty = 40;
  function go(ms, f, done, wait = 0) { if (still) { f(1); done && done(); dirty = 3; return; } anim.push({ t0: performance.now() + wait, ms, f, done }); }
  function build(s) {
    S = { ...s }; const want = plan(S), keep = new Set(want.map(p => p.sig)); let i = 0;
    for (const [sig, p] of pieces) if (!keep.has(sig)) { pieces.delete(sig); const g = p.g; go(260, k => { g.position.z = p.base[2] + .5 * k * k; g.scale.setScalar(1 - .12 * k); g.visible = k < .98; }, () => { root.remove(g); g.traverse(o => o.geometry && o.geometry.dispose()); }); }
    for (const w of want) { if (pieces.has(w.sig)) { pieces.get(w.sig).tag = w.tag; continue; } const g = new T.Group(); w.make(g); root.add(g); const p = { g, out: w.out, base: [0, 0, 0], tag: w.tag, key: w.key }; pieces.set(w.sig, p); if (built && w.key !== 'room') { g.visible = false; const n = i++; go(520, k => { g.visible = true; const e = ease(k); p.base = [w.out[0] * .5 * (1 - e), w.out[1] * .7 * (1 - e), w.out[2] * .8 * (1 - e)]; place(p); }, null, 170 + n * 38); } }
    items = want.filter(w => w.tag).map(w => w.tag); built = true; const u = dims.ul || []; under.forEach((l, k) => { const q = u[k]; l.userData.on = !!q; if (q) l.position.set((q[0] + q[1]) / 2, dims.UB - .1, .3); }); fit(); dirty = 60; return items;
  }
  let built = false, explode = 0; function place(p) { p.g.position.set(p.base[0] + p.out[0] * explode, p.base[1] + p.out[1] * explode, p.base[2] + p.out[2] * explode); }
  function setExplode(v) { go(700, (a => k => { explode = lerp(a, v, ease(k)); pieces.forEach(place); })(explode)); }

  function finish(role, kind, name, from) {
    const m = M[role], f = FINISH[kind][name]; if (m.userData.id === f[0]) return; const u = m.userData.u; u.mA.value = tex(m.userData.id); u.mB.value = tex(f[0]); m.userData.id = f[0]; u.org.value.copy(from || new T.Vector3(0, 1, .6)); const r0 = m.roughness;
    go(1250, k => { u.rad.value = .02 + 5.2 * Math.pow(k, 1.7); m.roughness = lerp(r0, f[1], k); }, () => { u.mA.value = u.mB.value; u.rad.value = 99; });
  }

  /* ---------- time of day ---------- */
  let hour = 9; const col = (a, b, t) => new T.Color(a).lerp(new T.Color(b), t);
  function setHour(h) {
    hour = h; const day = clamp(Math.min((h - 5.6) / 1.6, (18.9 - h) / 1.6)), noon = 1 - Math.abs(h - 12.4) / 6.8, side = (h - 12.4) / 6.4; sun.position.set(dims.xs + side * 2.4, 2.6 + 1.9 * clamp(noon), -2.6); sun.target.position.set(dims.xs - side * .75, .55, .95); sun.intensity = 13 * day * (S && S.light ? 1.12 : 1); sun.color = col(0xff9a4d, 0xfff3df, clamp(noon * 1.7));
    sky.intensity = lerp(.05, .34, day) * (S && S.light ? 1.25 : 1); sky.color = col(0x6b7cab, 0xeef4ff, day); const lamp = 1 - day; room.intensity = lerp(1.5, 6.5, lamp); under.forEach(l => l.intensity = l.userData.on ? lerp(.8, 2.6, lamp) * (S && S.light ? 1.25 : 1) : 0); M.strip.color.set(0xffd9a0).multiplyScalar(lerp(.95, 1.9, lamp)); M.out.color = col(0x2c3c5e, 0xffffff, day).multiplyScalar(lerp(.8, 1.02, day)).multiply(col(0xffb27a, 0xffffff, clamp(noon * 2.2))); scene.environmentIntensity = lerp(.10, .27, day) * (S && S.light ? 1.3 : 1); gl.toneMappingExposure = lerp(1.12, 1.0, day); dirty = 6;
  }
  const slideHour = h => go(900, (a => k => setHour(lerp(a, h, ease(k))))(hour));

  /* ---------- camera ---------- */
  const view = { yaw: -.2, pitch: .13, zoom: 1, tx: 0, ty: 1.13 }, aim = { ...view }; let W = 1, H = 1, inset = { l: 0, r: 0, t: 0, b: 0 };
  function fit() { const w = gl.domElement.clientWidth || 1, h = gl.domElement.clientHeight || 1; if (w !== W || h !== H) { W = w; H = h; gl.setSize(w, h, false); } cam.aspect = w / h; const uw = w - inset.l - inset.r, uh = h - inset.t - inset.b; cam.setViewOffset(w, h, (inset.r - inset.l) / 2, (inset.b - inset.t) / 2, w, h); view.frame = [uw / w, uh / h]; dirty = Math.max(dirty, 4); }
  function camera() { const w = (S ? S.width : 3), tan = Math.tan(cam.fov * Math.PI / 360), fw = view.frame || [1, 1], a = cam.aspect * fw[0] / fw[1], wide = clamp((a - .55) / .9), need = Math.max(2.45 / (2 * tan * fw[1]), w * lerp(.80, 1.12, wide) / (2 * tan * cam.aspect * fw[0])), d = Math.min(need + .55, 8.2) / view.zoom; const y = view.ty + (explode * .12); cam.position.set(view.tx + Math.sin(view.yaw) * d, y + Math.sin(view.pitch) * d, Math.max(.9, Math.cos(view.yaw) * Math.cos(view.pitch) * d)); cam.position.x = Math.max(cam.position.x, -w / 2 + .12); cam.lookAt(view.tx, y, .25); cam.updateProjectionMatrix(); }
  function look(to) { Object.assign(aim, to); dirty = Math.max(dirty, 90); }
  const ray = new T.Raycaster(); function hit(cx, cy) { const b = canvas.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((cx - b.left) / b.width * 2 - 1, -(cy - b.top) / b.height * 2 + 1), cam); return ray.intersectObjects(root.children, true).find(h => h.object.visible && h.object.material.opacity === 1 && h.object.material !== M.roof); }
  let grab = null; canvas.addEventListener('pointerdown', e => { grab = { x: e.clientX, y: e.clientY, yaw: aim.yaw, pitch: aim.pitch, far: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!grab) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.far = Math.max(grab.far, Math.abs(dx) + Math.abs(dy)); look({ yaw: clamp(grab.yaw - dx * .0042, -.62, .8), pitch: clamp(grab.pitch + dy * .0028, -.02, .5) }); });
  const end = e => { if (grab && grab.far < 7 && api.onTap && e.type === 'pointerup') { const h = hit(e.clientX, e.clientY); if (h) { const role = Object.keys(M).find(k => M[k] === h.object.material); api.onTap(role, h.point, e); } } grab = null; }; canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  function where(x, y, z) { const v = new T.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
  function labels() { const seen = {}, L = []; pieces.forEach(p => { if (!p.tag || seen[p.tag.k]) return; seen[p.tag.k] = 1; const b = new T.Box3().setFromObject(p.g), c = b.getCenter(new T.Vector3()); L.push({ k: p.tag.k, n: p.tag.n, at: where(c.x, p.tag.k === 'top' ? b.max.y : c.y, b.max.z) }); }); return L; }

  let running = true, slow = 0, last = 0;
  function tick(now) {
    if (!running) return; requestAnimationFrame(tick); for (let i = anim.length - 1; i >= 0; i--) { const a = anim[i]; if (now < a.t0) continue; const k = clamp((now - a.t0) / a.ms); a.f(k); if (k >= 1) { anim.splice(i, 1); a.done && a.done(); } } if (anim.length) dirty = 4;
    let move = 0; for (const k of ['yaw', 'pitch', 'zoom', 'tx', 'ty']) { const d = aim[k] - view[k]; view[k] += d * (still ? 1 : .11); move += Math.abs(d); } if (move > .0004) dirty = Math.max(dirty, 2);
    if (dirty <= 0) { last = 0; return; } dirty--; if (last && now - last > 42) { if (++slow === 25 && gl.getPixelRatio() > 1) { gl.setPixelRatio(Math.max(1, gl.getPixelRatio() * .75)); W = 0; fit(); slow = 0; } } last = now; camera(); gl.render(scene, cam); api.onFrame && api.onFrame();
  }
  const api = { build, finish, setHour, slideHour, setExplode, look, labels, where, hit, get dims() { return dims; }, get hour() { return hour; }, get view() { return view; }, inset(i) { inset = { ...inset, ...i }; fit(); }, refresh() { fit(); dirty = 10; }, snap() { camera(); gl.render(scene, cam); return canvas.toDataURL('image/jpeg', .85); }, stop() { running = false; }, info: () => gl.info.render };
  new ResizeObserver(() => { fit(); dirty = 10; }).observe(canvas); requestAnimationFrame(tick); return api;
}

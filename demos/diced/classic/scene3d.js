/* Diced 3D table: real lit 3D game pieces, cinematic camera, particles and synth sound.
   One scene per step per game (same order as steps in games.js). Unknown games use GENERIC[step.scene]. */
import * as THREE from "./vendor/three.module.min.js";

const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU = Math.PI * 2, PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a);
const E = {
  lin: t => t, out: t => 1 - Math.pow(1 - t, 3), in: t => t * t * t,
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  bounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; },
  expo: t => t === 1 ? 1 : 1 - Math.pow(2, -10 * t)
};

/* ---------------- overlay styles ---------------- */
const st = document.createElement("style");
st.textContent = `
.ov3{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2;font-family:system-ui,sans-serif}
.vig3{position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at 50% 45%,transparent 45%,#000a 100%)}
.lab3{position:absolute;transform:translate(-50%,-50%);background:#111d;color:#fff;font:800 13px system-ui;padding:6px 12px;border-radius:99px;white-space:nowrap;backdrop-filter:blur(6px);box-shadow:0 6px 16px #0006;animation:l3 .45s cubic-bezier(.34,1.56,.64,1) both}
.lab3.ok{background:#fff;color:#1b6b35}.lab3.bad{background:#fff;color:#c62828}.lab3.gold{background:#F2B63D;color:#1b1b1b}
@keyframes l3{from{opacity:0;transform:translate(-50%,-30%) scale(.5)}}
.stamp3{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%) rotate(-8deg);font:900 54px/1 Georgia,serif;letter-spacing:2px;color:#fff;-webkit-text-stroke:2px #0008;text-shadow:0 6px 0 #0005,0 0 30px currentColor;white-space:nowrap;animation:s3 .42s cubic-bezier(.55,0,1,.45) both}
@keyframes s3{from{opacity:0;transform:translate(-50%,-50%) rotate(-8deg) scale(3.2)}}
.bub3{position:absolute;transform:translate(-20%,-100%);background:#fff;color:#111;font:800 20px Georgia,serif;padding:9px 15px;border-radius:16px;white-space:nowrap;box-shadow:0 8px 20px #0006;animation:l3 .4s cubic-bezier(.34,1.56,.64,1) both}
.bub3::after{content:"";position:absolute;bottom:-9px;left:20%;border:9px solid transparent;border-top-color:#fff;border-bottom:0}
.hand3{position:absolute;left:0;top:0;font-size:34px;filter:drop-shadow(0 4px 3px #0008);will-change:transform;z-index:3}
.flash3{position:absolute;inset:0}
.big3{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);font:900 96px/1 Georgia,serif;color:#fff;text-shadow:0 6px 0 #0005,0 0 40px #F2B63D}
`;
document.head.appendChild(st);

/* ---------------- sound (synthesised, no files) ---------------- */
let AC = null, muted = false;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } return AC; }
document.addEventListener("pointerdown", () => { const a = ac(); if (a && a.state === "suspended") a.resume(); });
function env(a, node, t, peak, dur) { const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); node.connect(g); g.connect(a.destination); return g; }
function noise(a, dur) { const b = a.createBuffer(1, Math.max(1, a.sampleRate * dur | 0), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; return s; }
function osc(a, type, f0, f1, t, dur, peak) { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(a, o, t, peak, dur); o.start(t); o.stop(t + dur + .05); }
function nz(a, t, dur, peak, type, f, q) { const s = noise(a, dur), fl = a.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q || 1; s.connect(fl); env(a, fl, t, peak, dur); s.start(t); }
const SFX = {
  flick: (a, t) => nz(a, t, .07, .35, "bandpass", 2800, 1.2),
  whoosh: (a, t) => { const s = noise(a, .45), fl = a.createBiquadFilter(); fl.type = "bandpass"; fl.Q.value = 1.5; fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(2600, t + .4); s.connect(fl); env(a, fl, t, .22, .45); s.start(t); },
  clack: (a, t) => { [0, .07, .16, .22].forEach((d, i) => { osc(a, "triangle", 1700 - i * 200, 400, t + d, .05, .18 / (i + 1)); nz(a, t + d, .03, .15 / (i + 1), "highpass", 3000); }); },
  thud: (a, t) => { osc(a, "sine", 140, 45, t, .25, .55); nz(a, t, .08, .2, "lowpass", 900); },
  tick: (a, t) => osc(a, "square", 1800, 0, t, .025, .06),
  pop: (a, t) => osc(a, "sine", 500, 1300, t, .09, .25),
  boom: (a, t) => { osc(a, "sine", 110, 28, t, 1.1, .9); nz(a, t, 1.2, .7, "lowpass", 700); nz(a, t, .25, .4, "bandpass", 1800); },
  ding: (a, t) => { osc(a, "sine", 1046, 0, t, .7, .22); osc(a, "sine", 1568, 0, t + .02, .6, .12); },
  win: (a, t) => [523, 659, 784, 1046, 1318].forEach((f, i) => osc(a, "triangle", f, 0, t + i * .09, .35, .2)),
  buzz: (a, t) => { osc(a, "sawtooth", 98, 0, t, .55, .22); osc(a, "square", 104, 0, t, .55, .14); },
  rise: (a, t) => osc(a, "sine", 200, 900, t, .8, .12),
  scrape: (a, t) => nz(a, t, .7, .12, "bandpass", 700, 3)
};
function sfx(n) { if (muted) return; const a = ac(); if (!a || a.state !== "running") return; try { SFX[n](a, a.currentTime + .005); } catch (e) { } }

/* ---------------- textures & materials ---------------- */
const TX = {}, MT = {}, GE = {};
function ctex(key, w, h, draw) {
  if (TX[key]) return TX[key];
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return TX[key] = t;
}
function rr(x, X, Y, w, h, r) { x.beginPath(); x.roundRect(X, Y, w, h, r); }
function txt(x, s, X, Y, font, fill, stroke, lw) { x.font = font; x.textAlign = "center"; x.textBaseline = "middle"; if (stroke) { x.lineWidth = lw || 8; x.strokeStyle = stroke; x.lineJoin = "round"; x.strokeText(s, X, Y); } x.fillStyle = fill; x.fillText(s, X, Y); }
function mat(key, o) { return MT[key] || (MT[key] = new THREE.MeshStandardMaterial(o)); }
function geo(key, f) { return GE[key] || (GE[key] = f()); }

const UC = { r: "#E53935", y: "#F9C80E", g: "#2E9E4F", b: "#1E6FD9", k: "#141414" };
function unoFront(c, l) {
  return ctex("uf" + c + l, 256, 380, (x, w, h) => {
    rr(x, 0, 0, w, h, 26); x.fillStyle = "#fff"; x.fill();
    rr(x, 14, 14, w - 28, h - 28, 16); x.fillStyle = UC[c]; x.fill();
    x.save(); x.beginPath(); x.ellipse(w / 2, h / 2, 82, 150, .55, 0, TAU); x.clip();
    if (c === "k") { [["#E53935", 0], ["#1E6FD9", 1], ["#2E9E4F", 2], ["#F9C80E", 3]].forEach(([col, i]) => { x.fillStyle = col; x.fillRect(i % 2 ? w / 2 : 0, i < 2 ? 0 : h / 2, w / 2, h / 2); }); }
    else { x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); }
    x.restore();
    if (c !== "k") txt(x, l, w / 2, h / 2 + 6, "900 118px system-ui", UC[c], "#111", 12);
    else txt(x, "WILD", w / 2, h / 2, "900 46px system-ui", "#fff", "#111", 10);
    txt(x, c === "k" ? "W" : l, 46, 52, "900 44px system-ui", "#fff", "#0006", 6);
    x.save(); x.translate(w - 46, h - 52); x.rotate(PI); txt(x, c === "k" ? "W" : l, 0, 0, "900 44px system-ui", "#fff", "#0006", 6); x.restore();
  });
}
function unoBack() {
  return ctex("ub", 256, 380, (x, w, h) => {
    rr(x, 0, 0, w, h, 26); x.fillStyle = "#fff"; x.fill(); rr(x, 14, 14, w - 28, h - 28, 16); x.fillStyle = "#111"; x.fill();
    x.beginPath(); x.ellipse(w / 2, h / 2, 82, 150, .55, 0, TAU); x.fillStyle = "#E53935"; x.fill();
    x.save(); x.translate(w / 2, h / 2); x.rotate(-.55); txt(x, "UNO", 0, 0, "italic 900 70px system-ui", "#F9C80E", "#111", 12); x.restore();
  });
}
const EKC = { cat: ["#FFB74D", "#5d3a00"], def: ["#8BC34A", "#1d3b00"], bomb: ["#151515", "#fff"], fut: ["#B39DDB", "#2a1650"], skp: ["#81D4FA", "#003a56"], nope: ["#EF5350", "#3b0000"] };
function ekFront(k, em, t) {
  return ctex("ek" + k + em, 256, 380, (x, w, h) => {
    rr(x, 0, 0, w, h, 24); x.fillStyle = k === "bomb" ? "#E53935" : "#111"; x.fill();
    rr(x, 12, 12, w - 24, h - 24, 16); x.fillStyle = EKC[k][0]; x.fill();
    if (k === "bomb") { const g = x.createRadialGradient(w / 2, h / 2 - 20, 10, w / 2, h / 2 - 20, 160); g.addColorStop(0, "#ff7a1a"); g.addColorStop(1, "#151515"); x.fillStyle = g; rr(x, 12, 12, w - 24, h - 24, 16); x.fill(); }
    txt(x, em, w / 2, h / 2 - 30, "120px serif", "#000");
    txt(x, t.toUpperCase(), w / 2, h - 70, "900 30px system-ui", EKC[k][1]);
  });
}
function ekBack() {
  return ctex("ekb", 256, 380, (x, w, h) => {
    rr(x, 0, 0, w, h, 24); x.fillStyle = "#fff"; x.fill(); rr(x, 12, 12, w - 24, h - 24, 16); x.fillStyle = "#151515"; x.fill();
    x.save(); x.clip(); x.strokeStyle = "#E53935"; x.lineWidth = 10; for (let i = -h; i < w + h; i += 34) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i - h, h); x.stroke(); } x.restore();
    x.beginPath(); x.arc(w / 2, h / 2, 70, 0, TAU); x.fillStyle = "#151515"; x.fill(); x.lineWidth = 6; x.strokeStyle = "#FF7043"; x.stroke();
    txt(x, "💣", w / 2, h / 2, "80px serif", "#000");
  });
}
function plainFront(key, bg, em, label, fg) {
  return ctex("pf" + key, 256, 380, (x, w, h) => {
    rr(x, 0, 0, w, h, 24); x.fillStyle = "#fff"; x.fill(); rr(x, 12, 12, w - 24, h - 24, 16); x.fillStyle = bg; x.fill();
    txt(x, em, w / 2, h / 2 - 24, "130px serif", "#000"); if (label) txt(x, label, w / 2, h - 60, "900 34px system-ui", fg || "#fff", "#0005", 6);
  });
}
function plainBack(key, bg, mark) {
  return ctex("pb" + key, 256, 380, (x, w, h) => {
    rr(x, 0, 0, w, h, 24); x.fillStyle = "#fff"; x.fill(); rr(x, 12, 12, w - 24, h - 24, 16); x.fillStyle = bg; x.fill();
    txt(x, mark, w / 2, h / 2, "900 70px Georgia", "#ffffff88");
  });
}
function feltTex() {
  return ctex("felt", 512, 512, (x, w, h) => {
    x.fillStyle = "#145a3c"; x.fillRect(0, 0, w, h); const d = x.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() - .5) * 26; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
    x.putImageData(d, 0, 0);
  });
}
function woodTex() {
  return ctex("wood", 256, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#e9c38a"); g.addColorStop(1, "#d5a462"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(120,70,20,${rnd(.08, .25)})`; x.lineWidth = rnd(.6, 2.2); x.beginPath(); const y = rnd(0, h); x.moveTo(0, y); for (let X = 0; X <= w; X += 16) x.lineTo(X, y + Math.sin(X / rnd(20, 50) + i) * rnd(1, 4)); x.stroke(); }
  });
}
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
function dieTex(v) {
  return ctex("d" + v, 128, 128, (x, w) => {
    x.fillStyle = "#d9d4c9"; x.fillRect(0, 0, w, w); rr(x, 4, 4, w - 8, w - 8, 22); x.fillStyle = "#fbf8f1"; x.fill();
    PIPS[v].forEach(i => { const cx = 30 + (i % 3) * 34, cy = 30 + Math.floor(i / 3) * 34; x.beginPath(); x.arc(cx, cy, v === 1 ? 15 : 11, 0, TAU); x.fillStyle = v === 1 ? "#D8372A" : "#1b1b1b"; x.fill(); });
  });
}

/* ---------------- mesh factories ---------------- */
const EDGE = () => mat("edge", { color: 0xf3efe6, roughness: .7 });
function card(front, back, w = .62, h = .92) {
  const g = geo("card" + w + h, () => new THREE.BoxGeometry(w, .016, h));
  const m = [EDGE(), EDGE(), mat("f" + front.uuid, { map: front, roughness: .42, metalness: 0 }), mat("b" + back.uuid, { map: back, roughness: .42 }), EDGE(), EDGE()];
  const me = new THREE.Mesh(g, m); me.castShadow = true; me.receiveShadow = true; return me;
}
function setCardFront(me, front) { me.material = me.material.slice(); me.material[2] = mat("f" + front.uuid, { map: front, roughness: .42 }); }
function die(v) {
  const order = [[2, 5], [3, 4], [1, 6]].filter(p => !p.includes(v)); // +x/-x, +z/-z pairs
  const m = [order[0][0], order[0][1], v, 7 - v, order[1][0], order[1][1]].map(n => mat("dm" + n, { map: dieTex(n), roughness: .35 }));
  const me = new THREE.Mesh(geo("die", () => new THREE.BoxGeometry(.46, .46, .46)), m); me.castShadow = true; return me;
}
function setDie(me, v) { const o = [[2, 5], [3, 4], [1, 6]].filter(p => !p.includes(v)); me.material = [o[0][0], o[0][1], v, 7 - v, o[1][0], o[1][1]].map(n => mat("dm" + n, { map: dieTex(n), roughness: .35 })); }
function pawn(color, s = 1) {
  const pts = [[0, 0], [.17, 0], [.17, .05], [.12, .09], [.07, .26], [.11, .3], [.05, .34], [.1, .4], [.1, .45], [.07, .5], [0, .52]].map(p => new THREE.Vector2(p[0], p[1]));
  const me = new THREE.Mesh(geo("pawn", () => new THREE.LatheGeometry(pts, 28)), mat("pw" + color, { color, roughness: .35, metalness: .05 }));
  me.castShadow = true; me.scale.setScalar(s); return me;
}
function person(color) {
  const g = new THREE.Group(); const m = mat("pp" + color, { color, roughness: .45 });
  const body = new THREE.Mesh(geo("pb", () => new THREE.CylinderGeometry(.14, .2, .42, 24)), m); body.position.y = .21; body.castShadow = true;
  const head = new THREE.Mesh(geo("ph", () => new THREE.SphereGeometry(.15, 24, 16)), mat("skin", { color: 0xf1c9a5, roughness: .6 })); head.position.y = .58; head.castShadow = true;
  g.add(body, head); return g;
}
function hat() { const g = new THREE.Group(); const m = mat("hat", { color: 0x111111, roughness: .4 }); const a = new THREE.Mesh(geo("hb", () => new THREE.CylinderGeometry(.2, .2, .02, 24)), m); const b = new THREE.Mesh(geo("ht", () => new THREE.CylinderGeometry(.11, .12, .16, 24)), m); b.position.y = .08; a.castShadow = b.castShadow = true; g.add(a, b); return g; }
function crown() {
  const g = new THREE.Group(); const m = mat("gold", { color: 0xF2B63D, metalness: .9, roughness: .25, emissive: 0x3a2500 });
  const ring = new THREE.Mesh(geo("cr", () => new THREE.CylinderGeometry(.16, .16, .09, 24, 1, true)), m); ring.material.side = THREE.DoubleSide;
  g.add(ring); for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(geo("cs", () => new THREE.ConeGeometry(.04, .12, 8)), m); const a = i / 5 * TAU; sp.position.set(Math.sin(a) * .16, .1, Math.cos(a) * .16); g.add(sp); }
  return g;
}
function box(w, h, d, color, o) { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .5 }, o || {}))); me.castShadow = me.receiveShadow = true; return me; }

/* ---------------- the table (one renderer, reused) ---------------- */
class Table {
  constructor() {
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = true;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.outputColorSpace = THREE.SRGBColorSpace;
    r.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x04110b); s.fog = new THREE.Fog(0x04110b, 9, 22);
    this.cam = new THREE.PerspectiveCamera(40, 1, .1, 60); this.camPos = V(0, 6, 6); this.camLook = V(0, 0, 0);
    s.add(new THREE.HemisphereLight(0xdfffee, 0x0b2a1c, .55));
    const sp = this.spot = new THREE.SpotLight(0xfff0d8, 3.2, 0, .62, .65, 0); sp.position.set(1.5, 9, 3.5); sp.castShadow = true;
    sp.shadow.mapSize.set(1024, 1024); sp.shadow.bias = -.0004; sp.shadow.radius = 3; sp.shadow.camera.near = 4; sp.shadow.camera.far = 20; s.add(sp, sp.target);
    this.rim = new THREE.DirectionalLight(0xffffff, 1.4); this.rim.position.set(-5, 3, -6); s.add(this.rim);
    const fill = new THREE.DirectionalLight(0x9bbcff, .35); fill.position.set(5, 2, 6); s.add(fill);
    const felt = feltTex(); felt.wrapS = felt.wrapT = THREE.RepeatWrapping; felt.repeat.set(6, 6);
    const tb = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshStandardMaterial({ map: felt, roughness: .96 })); tb.rotation.x = -PI / 2; tb.receiveShadow = true; s.add(tb);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(7.2, .22, 16, 96), new THREE.MeshStandardMaterial({ color: 0x5a3416, roughness: .45 })); rim.rotation.x = -PI / 2; rim.position.y = .1; s.add(rim);
    this.tweens = []; this.waits = []; this.parts = []; this.gen = 0; this.shakeA = 0; this.running = false; this.t0 = performance.now();
    this.tick = this.tick.bind(this);
    new ResizeObserver(() => this.size()).observe(document.documentElement);
  }
  attach(host) { if (this.host !== host) { this.host = host; host.prepend(this.r.domElement); if (!host.querySelector(".vig3")) { const v = document.createElement("div"); v.className = "vig3"; host.appendChild(v); } } this.size(); if (!this.running) { this.running = true; requestAnimationFrame(this.tick); } }
  size() { if (!this.host) return; const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1.4 ? 46 : 38; this.cam.updateProjectionMatrix(); }
  tween(dur, ease, fn) { return new Promise(res => { if (RM || dur <= 0) { fn(1); return res(); } this.tweens.push({ s: performance.now(), dur, ease, fn, res }); }); }
  stopAll() {
    this.gen++; this.tweens.forEach(t => t.res()); this.tweens = []; this.waits.forEach(([id, r]) => { clearTimeout(id); r(); }); this.waits = [];
    this.parts.forEach(p => p.m.parent && p.m.parent.remove(p.m)); this.parts = []; this.shakeA = 0;
  }
  tick(now) {
    if (!this.host || !this.host.isConnected) { this.running = false; return; }
    requestAnimationFrame(this.tick);
    const ts = this.tweens.slice();
    for (const t of ts) { const p = Math.min(1, (now - t.s) / t.dur); t.fn(t.ease(p)); if (p >= 1) { this.tweens.splice(this.tweens.indexOf(t), 1); t.res(); } }
    const dt = Math.min(.05, (now - (this.last || now)) / 1000); this.last = now;
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i]; p.life -= dt; p.v.y -= p.g * dt; p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.spin * dt; p.m.rotation.z += p.spin * .7 * dt;
      if (p.floor != null && p.m.position.y < p.floor) { p.m.position.y = p.floor; p.v.y *= -.3; p.v.x *= .6; p.v.z *= .6; }
      const k = Math.max(0, p.life / p.max); p.m.scale.setScalar(p.s * (p.shrink ? k : 1));
      if (p.life <= 0) { p.m.parent && p.m.parent.remove(p.m); this.parts.splice(i, 1); }
    }
    const tt = (now - this.t0) / 1000;
    this.cam.position.copy(this.camPos); const k = Math.max(1, 1.55 / this.cam.aspect); if (k > 1) this.cam.position.sub(this.camLook).multiplyScalar(k).add(this.camLook); this.cam.position.x += Math.sin(tt * .35) * .06; this.cam.position.y += Math.sin(tt * .5) * .04;
    if (this.shakeA > .001) { this.cam.position.x += rnd(-1, 1) * this.shakeA; this.cam.position.y += rnd(-1, 1) * this.shakeA; this.shakeA *= .88; }
    this.cam.lookAt(this.camLook);
    this.r.render(this.scene, this.cam);
  }
}
let T = null; window.__T3 = () => T;

/* ---------------- per-scene context ---------------- */
class Ctx {
  constructor(T) { this.T = T; this.gen = T.gen; this.g = new THREE.Group(); T.scene.add(this.g); this.ov = document.createElement("div"); this.ov.className = "ov3"; T.host.appendChild(this.ov); }
  get live() { return this.gen === this.T.gen; }
  destroy() { this.T.scene.remove(this.g); this.ov.remove(); }
  reset() { this.g.clear(); this.ov.innerHTML = ""; this.handEl = null; this.T.spot.intensity = 3.2; this.T.spot.color.set(0xfff0d8); }
  add(...o) { o.forEach(m => this.g.add(m)); return o[0]; }
  wait(ms) { if (!this.live) return Promise.resolve(); return new Promise(r => { const id = setTimeout(r, RM ? 10 : ms); this.T.waits.push([id, r]); }); }
  tw(dur, ease, fn) { if (!this.live) { return Promise.resolve(); } return this.T.tween(dur, ease || E.out, fn); }
  to(o, p, dur = 500, ease = E.out) {
    const s = { x: o.position.x, y: o.position.y, z: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, s: o.scale.x }, k = Object.keys(p);
    return this.tw(dur, ease, t => { for (const key of k) setp(o, key, s[key] + (p[key] - s[key]) * t); });
  }
  arc(o, p, h = 1, dur = 650, ease = E.io) {
    const s = { x: o.position.x, y: o.position.y, z: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, s: o.scale.x }, k = Object.keys(p), ty = p.y != null ? p.y : s.y;
    return this.tw(dur, ease, t => { for (const key of k) if (key !== "y") setp(o, key, s[key] + (p[key] - s[key]) * t); o.position.y = s.y + (ty - s.y) * t + h * 4 * t * (1 - t); });
  }
  camSet(p, l) { this.T.camPos.set(...p); this.T.camLook.set(...l); }
  cam(p, l, dur = 1200, ease = E.io) { const T = this.T, p0 = T.camPos.clone(), l0 = T.camLook.clone(), p1 = V(...p), l1 = V(...l); return this.tw(dur, ease, t => { T.camPos.lerpVectors(p0, p1, t); T.camLook.lerpVectors(l0, l1, t); }); }
  orbit(r, h, a0, a1, look, dur, ease = E.io) { const T = this.T; return this.tw(dur, ease, t => { const a = a0 + (a1 - a0) * t; T.camPos.set(look[0] + Math.sin(a) * r, h, look[2] + Math.cos(a) * r); T.camLook.set(...look); }); }
  shake(a = .15) { if (this.live && !RM) this.T.shakeA = Math.max(this.T.shakeA, a); }
  sfx(n) { if (this.live) sfx(n); }
  screen(o) { const v = o.isVector3 ? o.clone() : o.getWorldPosition(V(0, 0, 0)); v.project(this.T.cam); return { x: (v.x + 1) / 2 * this.T.host.clientWidth, y: (1 - v.y) / 2 * this.T.host.clientHeight }; }
  label(t, at = "top", kind) {
    if (!this.live) return; const e = document.createElement("div"); e.className = "lab3" + (kind ? " " + kind : ""); e.textContent = t;
    let p; if (at === "top") p = { x: this.T.host.clientWidth / 2, y: 38 }; else if (at === "bottom") p = { x: this.T.host.clientWidth / 2, y: this.T.host.clientHeight - 24 }; else { p = this.screen(at); p.y -= 30; }
    p.x = Math.max(70, Math.min(this.T.host.clientWidth - 70, p.x)); e.style.left = p.x + "px"; e.style.top = p.y + "px"; this.ov.appendChild(e); return e;
  }
  stamp(t, color = "#fff") { if (!this.live) return; const e = document.createElement("div"); e.className = "stamp3"; e.textContent = t; e.style.color = color; this.ov.appendChild(e); setTimeout(() => this.shake(.12), 380); return e; }
  bubble(t, at) { if (!this.live) return; const e = document.createElement("div"); e.className = "bub3"; e.textContent = t; const p = this.screen(at); e.style.left = p.x + "px"; e.style.top = (p.y - 10) + "px"; this.ov.appendChild(e); return e; }
  async typeBubble(t, at) { const e = this.bubble(" ", at); if (!e) return; for (let i = 1; i <= t.length; i++) { e.textContent = t.slice(0, i); if (i % 2) this.sfx("tick"); await this.wait(60); } return e; }
  flash(color = "#fff", dur = 450) { if (!this.live || RM) return; const e = document.createElement("div"); e.className = "flash3"; e.style.background = color; this.ov.appendChild(e); e.animate([{ opacity: .9 }, { opacity: 0 }], { duration: dur, fill: "forwards" }).finished.then(() => e.remove()); }
  async point(target, dur = 550) {
    if (!this.live) return; if (!this.handEl) { this.handEl = document.createElement("div"); this.handEl.className = "hand3"; this.handEl.textContent = "👆"; this.ov.appendChild(this.handEl); this.hx = this.T.host.clientWidth + 30; this.hy = this.T.host.clientHeight + 30; }
    const p = this.screen(target), e = this.handEl, from = `translate(${this.hx - 12}px,${this.hy}px)`, to = `translate(${p.x - 12}px,${p.y}px)`; this.hx = p.x; this.hy = p.y; e.style.transform = to;
    await e.animate([{ transform: from }, { transform: to }], { duration: RM ? 1 : dur, easing: "cubic-bezier(.3,.7,.3,1)" }).finished.catch(() => { });
  }
  async tap() { if (!this.handEl) return; const b = this.handEl.style.transform; this.sfx("tick"); await this.handEl.animate([{ transform: b }, { transform: b + " scale(.78)" }, { transform: b }], { duration: 260 }).finished.catch(() => { }); }
  handAway() { if (this.handEl) this.point(V(6, 0, 6), 400); }
  burst(pos, cols = [0xF9C80E, 0xffffff, 0xE53935, 0x7DD3FC], n = 40, sp = 3.2, up = 2.5) {
    if (!this.live || RM) return;
    for (let i = 0; i < n; i++) {
      const c = cols[i % cols.length], m = new THREE.Mesh(geo("bp", () => new THREE.BoxGeometry(.06, .06, .06)), mat("bm" + c, { color: c, emissive: c, emissiveIntensity: .8 }));
      m.position.copy(pos); this.g.add(m); const a = rnd(0, TAU), s = rnd(.3, 1) * sp;
      this.T.parts.push({ m, v: V(Math.cos(a) * s, rnd(.5, 1) * up + 1, Math.sin(a) * s), g: 9, life: rnd(.6, 1.3), max: 1.3, spin: rnd(-12, 12), s: rnd(.6, 1.4), shrink: true, floor: .03 });
    }
  }
  confetti(n = 90) {
    if (!this.live || RM) return; const cols = [0xF9C80E, 0xffffff, 0xE53935, 0x7DD3FC, 0xF48FB1, 0x8BC34A];
    const look = this.T.camLook;
    for (let i = 0; i < n; i++) {
      const c = cols[i % cols.length], m = new THREE.Mesh(geo("cf", () => new THREE.PlaneGeometry(.07, .11)), mat("cf" + c, { color: c, side: THREE.DoubleSide, emissive: c, emissiveIntensity: .35 }));
      m.position.set(look.x + rnd(-3, 3), rnd(3, 5), look.z + rnd(-2, 2)); this.g.add(m);
      this.T.parts.push({ m, v: V(rnd(-.6, .6), rnd(-1, 0), rnd(-.6, .6)), g: 1.6, life: rnd(2.2, 3.2), max: 3.2, spin: rnd(-9, 9), s: 1, shrink: false, floor: .02 });
    }
  }
  flare(pos, color = 0xffaa33, power = 30, dur = 900) { const l = new THREE.PointLight(color, power, 8, 2); l.position.copy(pos); this.g.add(l); return this.tw(dur, E.out, t => { l.intensity = power * (1 - t); }); }
  dim(to = .6, dur = 600) { const s = this.T.spot.intensity; return this.tw(dur, E.io, t => { this.T.spot.intensity = s + (to - s) * t; }); }
  big(t) { if (!this.live) return; const e = document.createElement("div"); e.className = "big3"; e.textContent = t; this.ov.appendChild(e); return e; }
  async roll(d, v, from, to, dur = 1100) {
    setDie(d, v); d.position.copy(from); const r0 = { x: rnd(4, 6) * TAU / 2 | 0, z: rnd(3, 5) * TAU / 2 | 0 };
    const sx = d.position.x, sz = d.position.z, sy = d.position.y, yaw = rnd(-.6, .6), rx0 = PI * 2 * 3 + rnd(0, 1), rz0 = PI * 2 * 2 + rnd(0, 1);
    this.sfx("whoosh"); let clacked = false;
    await this.tw(dur, E.lin, t => {
      const e = E.out(t); d.position.x = sx + (to.x - sx) * e; d.position.z = sz + (to.z - sz) * e;
      d.position.y = .23 + (1 - E.bounce(Math.min(1, t * 1.15))) * (sy - .23 + .2);
      const r = 1 - E.expo(t); d.rotation.set(rx0 * r, yaw * (1 - r) + 2 * r, rz0 * r);
      if (!clacked && t > .35) { clacked = true; this.sfx("clack"); }
    });
    d.rotation.set(0, yaw, 0); void r0;
  }
}
function setp(o, k, v) {
  switch (k) { case "x": o.position.x = v; break; case "y": o.position.y = v; break; case "z": o.position.z = v; break; case "rx": o.rotation.x = v; break; case "ry": o.rotation.y = v; break; case "rz": o.rotation.z = v; break; case "s": o.scale.setScalar(v); break; }
}

/* =================== GAME SCENES =================== */
const uno = (c, l) => card(unoFront(c, l), unoBack());
function deck(c, n, x, z, back, front) { const out = []; for (let i = 0; i < n; i++) { const k = c.add(card(front || back, back)); k.rotation.set(0, rnd(-.05, .05), PI); k.position.set(x + rnd(-.01, .01), .01 + i * .017, z); out.push(k); } return out; }

const UNO = [
  async c => { // deal
    c.camSet([0, 5.8, 6.8], [0, 0, .4]); c.cam([0, 3.9, 4.6], [0, 0, .7], 5200);
    const d = deck(c, 14, 0, -.5, unoBack(), unoFront("r", "5")); const top = d[d.length - 1].position.y;
    const cs = [["r", "7"], ["y", "2"], ["g", "⊘"], ["b", "5"], ["r", "+2"], ["g", "9"], ["k", "W"]];
    await c.wait(300);
    for (let i = 0; i < 7; i++) {
      const k = c.add(uno(...cs[i])); k.position.set(0, top + .02, -.5); k.rotation.set(0, 0, PI);
      c.arc(k, { x: (i - 3) * .44, y: .02 + i * .004, z: 1.75 + Math.abs(i - 3) * .07, rz: 0, ry: -(i - 3) * .13 }, 1.3, 620, E.io); c.sfx("flick");
      if (i < 3) { const o = c.add(card(unoBack(), unoBack())); o.position.set(0, top + .02, -.5); o.rotation.set(0, 0, PI); c.arc(o, { x: (i - 1) * .5, z: -2.3, ry: (i - 1) * .2 + PI }, .6, 520); }
      await c.wait(150);
    }
    await c.wait(500); c.label("7 cards each", "top"); await c.wait(2300);
  },
  async c => { // match colour or number
    c.camSet([0, 4.6, 4.2], [0, 0, .5]); c.cam([0, 4.2, 3.9], [0, 0, .5], 6000);
    deck(c, 8, -1.3, -.6, unoBack()); const pile = c.add(uno("r", "5")); pile.position.set(.3, .02, -.5); pile.rotation.y = .2;
    const hs = [["b", "5"], ["r", "8"], ["g", "2"], ["y", "9"]].map((h, i) => { const k = c.add(uno(...h)); k.position.set((i - 1.5) * .55, .02, 1.6); k.rotation.y = -(i - 1.5) * .1; return k; });
    await c.wait(400); await c.point(hs[1]); await c.tap(); c.handAway();
    await c.to(hs[1], { y: .5, rx: .5 }, 220); c.sfx("whoosh"); await c.arc(hs[1], { x: .32, y: .04, z: -.48, rx: 0, ry: -.15 }, .4, 520); c.sfx("thud"); c.burst(V(.3, .1, -.5), [0xE53935, 0xffffff], 18, 1.4, 1);
    c.label("✓ same colour", pile.position, "ok"); await c.wait(1300);
    await c.point(hs[0]); await c.tap(); c.handAway();
    await c.to(hs[0], { y: .5, rx: .5 }, 220); c.sfx("whoosh"); await c.arc(hs[0], { x: .28, y: .06, z: -.52, rx: 0, ry: .3 }, .4, 520); c.sfx("thud"); c.burst(V(.3, .1, -.5), [0x1E6FD9, 0xffffff], 18, 1.4, 1);
    c.label("✓ same number", V(.3, 0, .2), "ok"); await c.wait(2000);
  },
  async c => { // action cards
    c.camSet([0, 2.2, 5], [0, .7, 0]); c.cam([0, 1.9, 4.2], [0, .75, 0], 6500);
    const cs = [["r", "⊘", "Skip"], ["y", "⇄", "Reverse"], ["g", "+2", "Draw 2"], ["k", "W", "Wild"]];
    const ks = cs.map((h, i) => { const k = c.add(uno(h[0], h[1])); k.position.set((i - 1.5) * .85, .02, .2); k.rotation.set(0, 0, PI); return k; });
    await c.wait(300);
    for (let i = 0; i < 4; i++) {
      c.sfx("whoosh"); await c.to(ks[i], { y: .8, rz: 0, ry: TAU, rx: 1.15 }, 650, E.back); c.sfx("pop");
      c.label(cs[i][2], V((i - 1.5) * .85, 1.45, .2), i === 3 ? "gold" : ""); await c.wait(380);
    }
    await c.wait(2200);
  },
  async c => { // UNO!
    c.camSet([0, 3, 5], [0, .3, .8]); deck(c, 8, 0, -.8, unoBack());
    const k = c.add(uno("b", "3")); k.position.set(0, .5, 1.3); k.rotation.x = 1.1;
    const p = c.add(person(0x1E6FD9)); p.position.set(-1.1, 0, 1);
    await c.wait(500); c.cam([0, 1.3, 2.8], [0, .5, .9], 380, E.out); await c.wait(300);
    c.sfx("boom"); c.stamp("UNO!", "#F9C80E"); c.shake(.22); c.burst(V(0, .8, 1.3), [0xF9C80E, 0xE53935, 0xffffff], 50, 3, 3); c.flare(V(0, 1, 1.5), 0xffcc33, 40);
    await c.wait(1600); c.ov.innerHTML = ""; c.handEl = null; c.cam([0, 3, 4.6], [0, .3, .6], 700);
    c.label("Forget to say it? Draw 2", "top", "bad");
    for (let i = 0; i < 2; i++) { const b = c.add(card(unoBack(), unoBack())); b.position.set(0, .2, -.8); b.rotation.set(0, 0, PI); c.sfx("flick"); c.arc(b, { x: .35 + i * .3, y: .5 + i * .02, z: 1.25, rx: 1.1, ry: -.2 }, 1, 600); await c.wait(220); }
    await c.wait(2000);
  },
  async c => { // win
    c.camSet([0, 3.6, 4.2], [0, 0, 0]);
    const pile = deck(c, 6, 0, 0, unoBack(), unoFront("g", "4")); pile.forEach(k => k.rotation.z = 0);
    const k = c.add(uno("g", "7")); k.position.set(0, .55, 1.6); k.rotation.x = 1.1;
    await c.wait(500); await c.point(k); await c.tap(); c.handAway();
    c.sfx("whoosh"); await c.arc(k, { x: 0, y: .14, z: 0, rx: 0, ry: TAU + .3 }, 1.2, 700, E.in); c.sfx("thud"); c.shake(.18);
    c.burst(V(0, .2, 0), [0x2E9E4F, 0xF9C80E, 0xffffff], 60, 3.5, 3); c.flare(V(0, 1, 0), 0x66ff88, 40); c.sfx("win");
    c.stamp("WINNER", "#7CFC9A"); c.confetti(); c.orbit(4.2, 3, 0, 1.2, [0, 0, 0], 3000); await c.wait(3000);
  }
];

/* Jenga */
function jblock() { const m = mat("jw", { map: woodTex(), roughness: .6 }); const b = new THREE.Mesh(geo("jb", () => new THREE.BoxGeometry(1.5, .28, .48)), m); b.castShadow = b.receiveShadow = true; return b; }
function tower(c, layers, parent) {
  const g = parent || c.add(new THREE.Group()), rows = [];
  for (let L = 0; L < layers; L++) { const row = []; for (let k = 0; k < 3; k++) { const b = jblock(); if (L % 2) { b.rotation.y = PI / 2; b.position.set((k - 1) * .5, .14 + L * .29, 0); } else b.position.set(0, .14 + L * .29, (k - 1) * .5); g.add(b); row.push(b); } rows.push(row); }
  g.userData.rows = rows; return g;
}
const JENGA = [
  async c => {
    c.camSet([4, 3.5, 4], [0, 1.4, 0]); c.orbit(5.6, 3, .9, -.5, [0, 1.6, 0], 6500);
    const g = c.add(new THREE.Group());
    for (let L = 0; L < 12; L++) {
      for (let k = 0; k < 3; k++) { const b = jblock(); const y = .14 + L * .29; if (L % 2) { b.rotation.y = PI / 2; b.position.set((k - 1) * .5, y + 3, 0); } else b.position.set(0, y + 3, (k - 1) * .5); g.add(b); setTimeout(() => c.to(b, { y }, 520, E.bounce), k * 70); }
      await c.wait(160); c.sfx("tick");
    }
    await c.wait(700); c.sfx("thud"); c.label("18 layers of 3, criss-cross (we show 12)", "top"); await c.wait(2200);
  },
  async c => {
    c.camSet([1.8, 2.4, 4.6], [0, 1.6, 0]); const g = tower(c, 12); const blk = g.userData.rows[7][1];
    c.cam([1.2, 2.2, 3.6], [0, 1.8, 0], 3000);
    await c.wait(400); await c.point(blk); await c.tap();
    c.sfx("scrape"); const w = c.tw(1500, E.lin, t => { g.rotation.z = Math.sin(t * 18) * .012 * (1 - t); g.rotation.x = Math.sin(t * 14) * .01 * (1 - t); });
    c.point(V(0, 1.9, 1.6), 1400); await c.to(blk, { z: 1.25 }, 1500, E.io); await w; c.handAway();
    await c.to(blk, { y: blk.position.y + .3, rx: -.2 }, 400, E.back); c.label("One hand only ✋", "top"); await c.wait(2300);
  },
  async c => {
    c.camSet([2.2, 3.4, 4.4], [0, 2.4, 0]); const g = tower(c, 12); const gap = g.userData.rows[7][1]; gap.visible = false;
    const b = c.add(jblock()); b.rotation.y = PI / 2; b.position.set(0, 2.2, 1.25);
    await c.wait(400); c.sfx("whoosh"); await c.arc(b, { x: 0, y: 3.8, z: 0, ry: 0 }, .6, 900, E.io);
    // new top layer orientation: 12 layers (0..11), layer 12 is even -> long along x
    await c.to(b, { y: .14 + 12 * .29, z: -.5 }, 320, E.bounce); c.sfx("thud"); c.burst(V(0, 3.6, -.5), [0xE2B26C, 0xffffff], 16, 1, .6);
    c.label("Place it on top", b.position, "ok"); await c.wait(2400);
  },
  async c => {
    c.camSet([0, 3, 6.5], [0, 1.6, 0]); const g = tower(c, 12); await c.wait(500); c.dim(1.8, 600);
    c.sfx("scrape"); await c.tw(1300, E.in, t => { g.rotation.z = Math.sin(t * 20) * .05 * t; });
    c.sfx("boom"); c.shake(.25);
    const all = g.userData.rows.flat(); g.rotation.z = 0;
    all.forEach((b, i) => {
      const dir = rnd(-1, 1), fall = { x: b.position.x + dir * rnd(1, 3), z: b.position.z + rnd(-1.5, 2), y: .14 + rnd(0, .3), rx: rnd(-3, 3), rz: rnd(-4, 4), ry: b.rotation.y + rnd(-1, 1) };
      setTimeout(() => c.arc(b, fall, rnd(.2, 1), rnd(700, 1100) - b.position.y * 60, E.in).then(() => i % 5 === 0 && c.sfx("clack")), (11 - Math.floor(i / 3)) * 30);
    });
    c.cam([0, 4, 7.5], [0, .6, 0], 1200, E.out); await c.wait(1300); c.stamp("YOU LOSE", "#ff6b6b"); await c.wait(2300);
  }
];

/* Exploding Kittens */
const ek = (k, em, t) => card(ekFront(k, em, t), ekBack(), .66, .96);
const SE = [[-2.2, -1.2], [2.2, -1.2], [-2.4, 1.3], [2.4, 1.3]], SEC = [0xE53935, 0x1E6FD9, 0x2E9E4F, 0xF9A825];
const EK = [
  async c => {
    c.camSet([0, 7, 5.5], [0, 0, 0]); c.cam([0, 5.4, 4.6], [0, 0, .1], 6000);
    const ps = SE.map((s, i) => { const p = c.add(person(SEC[i])); p.position.set(s[0], 0, s[1]); p.lookAt(0, 0, 0); return p; });
    const d = deck(c, 12, 0, 0, ekBack()); const top = d[d.length - 1].position.y;
    await c.wait(400);
    for (let i = 0; i < 4; i++) { const k = c.add(ek("def", "🔧", "Defuse")); k.position.set(0, top + .02, 0); k.rotation.set(0, 0, PI); c.sfx("flick"); c.arc(k, { x: SE[i][0] * .62, z: SE[i][1] * .62, rz: 0, ry: rnd(-.4, .4) }, 1, 600); await c.wait(160); }
    c.label("Everyone: 1 Defuse + 7 cards", "top"); await c.wait(1100);
    const bombs = []; for (let i = 0; i < 3; i++) { const b = c.add(ek("bomb", "💣", "Exploding")); b.position.set((i - 1) * .9, 2.8, -.3); b.rotation.x = 1; bombs.push(b); c.to(b, { y: 1.3 }, 600, E.back); }
    c.sfx("rise"); await c.wait(900);
    for (const b of bombs) { c.sfx("whoosh"); c.to(b, { x: 0, y: top, z: 0, rx: 0, rz: PI, ry: TAU, s: .9 }, 650, E.in).then(() => { b.visible = false; c.sfx("thud"); }); await c.wait(180); }
    await c.wait(500); c.label("Kittens shuffled into the pile 🤫", "bottom"); await c.wait(1800);
  },
  async c => {
    c.camSet([0, 4.4, 4.4], [0, 0, .5]); const d = deck(c, 12, .4, -.4, ekBack()); const top = d[d.length - 1];
    const hand = [["cat", "🌮", "Taco cat"], ["fut", "🔮", "See future"], ["skp", "⏭", "Skip"]].map((h, i) => { const k = c.add(ek(...h)); k.position.set((i - 1) * .7, .02, 1.6); k.rotation.y = -(i - 1) * .12; return k; });
    await c.wait(400); await c.point(hand[1]); await c.tap(); c.handAway(); c.sfx("whoosh");
    await c.arc(hand[1], { x: -1, y: .03, z: -.4, ry: .3 }, .7, 600); c.sfx("thud"); c.label("Play any cards (or none)", "top"); await c.wait(1000);
    await c.point(top); await c.tap(); c.handAway(); c.sfx("rise");
    setCardFront(top, ekFront("cat", "🐱", "Cattermelon"));
    await c.to(top, { y: 1, z: .4 }, 400, E.out); await c.to(top, { rz: 0, rx: 1.15 }, 450, E.back); c.sfx("pop"); await c.wait(400);
    await c.arc(top, { x: 1.4, y: .03, z: 1.6, rx: 0, ry: -.25 }, .3, 500); c.label("…then draw 1 to end your turn", "bottom"); await c.wait(1900);
  },
  async c => {
    c.camSet([0, 4.4, 4.6], [0, 0, 0]); const d = deck(c, 12, 0, 0, ekBack()); const top = d[d.length - 1]; setCardFront(top, ekFront("bomb", "💣", "Exploding"));
    await c.wait(300); await c.point(top); await c.tap(); c.handAway();
    c.dim(.7, 900); c.cam([0, 1.9, 2.6], [0, .9, 0], 1600, E.io); c.sfx("rise");
    await c.to(top, { y: 1, z: .3 }, 1500, E.io); await c.wait(200);
    c.sfx("whoosh"); await c.to(top, { rz: 0, rx: 1.2, s: 1.25 }, 300, E.out);
    c.sfx("boom"); c.flash("#ff7a1a", 600); c.shake(.35); c.T.spot.intensity = 3.2; c.T.spot.color.set(0xff8844);
    c.burst(V(0, 1.1, .3), [0xFF7043, 0xF9C80E, 0x222222, 0xffffff, 0xff3d00], 110, 5, 4); c.flare(V(0, 1.2, .6), 0xff6a00, 70, 1400);
    c.stamp("BOOM!", "#FF7043"); await c.wait(2500);
  },
  async c => {
    c.camSet([0, 3, 4], [0, .8, 0]); const d = deck(c, 12, 0, -.6, ekBack()); const upper = d.slice(6);
    const bm = c.add(ek("bomb", "💣", "Exploding")); bm.position.set(0, 1, .4); bm.rotation.x = 1.2; bm.scale.setScalar(1.2);
    const df = c.add(ek("def", "🔧", "Defuse")); df.position.set(1.8, .5, 2.2); df.rotation.x = 1;
    await c.wait(500); c.sfx("whoosh"); await c.arc(df, { x: .05, y: 1.05, z: .55, rx: 1.2, rz: -.15, s: 1.2 }, .4, 420, E.in);
    c.sfx("ding"); c.burst(V(0, 1.1, .6), [0x8BC34A, 0xffffff, 0xF9C80E], 60, 3, 2); c.flare(V(0, 1.2, .8), 0x88ff55, 40); c.label("Defused!", "top", "ok");
    await c.wait(900); c.arc(df, { x: -1.8, y: .03, z: .6, rx: 0, ry: .4, s: 1 }, .5, 600);
    await c.to(bm, { rx: 0, rz: PI, y: .6, s: 1 }, 500, E.io);
    for (const u of upper) c.to(u, { y: u.position.y + .35 }, 300, E.out); await c.wait(300);
    bm.position.set(2.4, .11, -.6); bm.rotation.set(0, 0, PI); c.sfx("scrape"); await c.to(bm, { x: 0 }, 650, E.out);
    for (const u of upper) c.to(u, { y: u.position.y - .33 }, 260, E.in); c.sfx("thud");
    c.label("Hide it anywhere in the pile", "bottom"); await c.wait(2300);
  },
  async c => {
    c.camSet([0, 5.5, 5], [0, 0, 0]); const ps = SE.map((s, i) => { const p = c.add(person(SEC[i])); p.position.set(s[0] * .8, 0, s[1] * .8); p.lookAt(0, 0, 0); return p; });
    await c.wait(500);
    for (let i = 0; i < 3; i++) { c.sfx("boom"); c.burst(ps[i].position.clone().setY(.5), [0xFF7043, 0x222222, 0xF9C80E], 40, 2.5, 2); c.shake(.12); c.to(ps[i], { rz: PI / 2, y: .15 }, 500, E.bounce); await c.wait(550); }
    const cr = c.add(crown()); cr.position.set(ps[3].position.x, 3, ps[3].position.z);
    c.cam([ps[3].position.x * .6, 2.2, ps[3].position.z + 2.6], [ps[3].position.x, .6, ps[3].position.z], 1000);
    await c.to(cr, { y: .78 }, 700, E.bounce); c.sfx("win"); c.flare(V(ps[3].position.x, 1.2, ps[3].position.z), 0xffd166, 40); c.confetti();
    c.label("Last one standing wins", "top", "gold"); c.to(ps[3], { ry: ps[3].rotation.y + TAU }, 1200, E.io); await c.wait(2600);
  }
];

/* Codenames */
const CW = ["WAVE", "SHIP", "SALT", "KING", "MOON", "BANK", "TAJ", "ROCKET", "ICE", "SPY", "CHAI", "BAT", "FORK", "LION", "TRAIN", "CLOUD", "PIANO", "RING", "MASK", "BOLT", "ROSE", "FILM", "TOWER", "EGG", "DRUM"];
const KEYS = "RRNBRBANRBNBRNBRRBNBNRBNR", KC = { R: "#D64541", B: "#2F6DB5", N: "#D9C49A", A: "#151515" };
function cnTex(w) { return ctex("cn" + w, 256, 140, (x, W, H) => { rr(x, 0, 0, W, H, 14); x.fillStyle = "#e9dcbc"; x.fill(); rr(x, 10, 10, W - 20, H - 20, 8); x.fillStyle = "#f7efdc"; x.fill(); x.fillStyle = "#d8c8a4"; x.fillRect(22, 80, W - 44, 3); txt(x, w, W / 2, 104, "900 34px system-ui", "#2b241a"); x.save(); x.translate(W / 2, 46); x.rotate(PI); txt(x, w, 0, 0, "800 22px system-ui", "#9a8a6a"); x.restore(); }); }
function agentTex(k) { return ctex("ag" + k, 256, 140, (x, W, H) => { rr(x, 0, 0, W, H, 14); x.fillStyle = KC[k]; x.fill(); rr(x, 10, 10, W - 20, H - 20, 8); x.strokeStyle = "#fff6"; x.lineWidth = 4; x.stroke(); txt(x, { R: "🕵️", B: "🕵️", N: "🙂", A: "☠️" }[k], W / 2, H / 2 + 4, "84px serif", "#000"); }); }
function keyTex() { return ctex("key", 256, 256, (x, W) => { rr(x, 0, 0, W, W, 20); x.fillStyle = "#111"; x.fill(); for (let i = 0; i < 25; i++) { rr(x, 22 + (i % 5) * 43, 22 + Math.floor(i / 5) * 43, 38, 38, 6); x.fillStyle = KC[KEYS[i]] === "#151515" ? "#444" : KC[KEYS[i]]; x.fill(); } }); }
function tiles(c, drop) {
  return CW.map((w, i) => { const t = new THREE.Mesh(geo("cnt", () => new THREE.BoxGeometry(.86, .07, .48)), [EDGE(), EDGE(), mat("cn" + w, { map: cnTex(w), roughness: .6 }), EDGE(), EDGE(), EDGE()]); t.castShadow = t.receiveShadow = true; t.position.set((i % 5 - 2) * .95, drop ? 3 : .035, (Math.floor(i / 5) - 2) * .6 - .2); c.add(t); return t; });
}
async function agent(c, t, k) {
  const a = c.add(card(agentTex(k), agentTex(k), .8, .44)); a.position.set(t.position.x + rnd(-.6, .6), 2.2, t.position.z - .5); a.rotation.set(rnd(-1, 1), rnd(-1, 1), 0);
  c.sfx("whoosh"); await c.to(a, { x: t.position.x, y: .085, z: t.position.z, rx: 0, ry: rnd(-.08, .08) }, 420, E.in); c.sfx("thud");
  c.burst(V(t.position.x, .15, t.position.z), [parseInt(KC[k].slice(1), 16), 0xffffff], 22, 1.6, 1.2); return a;
}
const TEAMPOS = i => [-2.3 - (i % 2) * .4, 0, (i - 1) * .7];
async function teams(c, ca, cb) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const a = c.add(person(ca)); a.position.set(-6, 0, (i - 1) * .75); a.rotation.y = PI / 2;
    const b = c.add(person(cb)); b.position.set(6, 0, (i - 1) * .75); b.rotation.y = -PI / 2;
    c.to(a, { x: -1.6 - (i % 2) * .5 }, 900 + i * 120, E.back); out.push(c.to(b, { x: 1.6 + (i % 2) * .5 }, 900 + i * 120, E.back));
  }
  c.sfx("whoosh"); await Promise.all(out); c.sfx("thud");
}
const CODENAMES = [
  async c => {
    c.camSet([0, 2.6, 5.5], [0, .5, 0]); c.cam([0, 2.1, 4.6], [0, .5, 0], 5000);
    await teams(c, 0xD64541, 0x2F6DB5); c.stamp("VS", "#fff"); c.sfx("boom"); await c.wait(900); c.ov.innerHTML = "";
    for (const x of [-1.6, 1.6]) { const h = c.add(hat()); h.position.set(x, 2.4, 0); c.to(h, { y: .72 }, 600, E.bounce); }
    c.sfx("pop"); await c.wait(600); c.label("Spymaster", V(-1.6, 1.1, 0), "gold"); c.label("Spymaster", V(1.6, 1.1, 0), "gold"); await c.wait(2200);
  },
  async c => {
    c.camSet([0, 6.5, 3.6], [0, 0, -.1]); c.cam([0, 5.2, 3.4], [0, 0, 0], 6500);
    const ts = tiles(c, true);
    for (let d = 0; d < 9; d++) { ts.forEach((t, i) => { if (i % 5 + Math.floor(i / 5) === d) c.to(t, { y: .035 }, 520, E.bounce); }); c.sfx("tick"); await c.wait(110); }
    await c.wait(700);
    const k = c.add(card(keyTex(), keyTex(), .9, .9)); k.position.set(2.6, 2, 2.4); k.rotation.set(1, -.5, 0); c.sfx("whoosh");
    await c.to(k, { x: 1.4, y: 1.6, z: 1.6, rx: .95, ry: -.25 }, 700, E.back); c.label("Only spymasters see this key", "bottom", "gold"); await c.wait(2500);
  },
  async c => {
    c.camSet([0, 4.2, 4.6], [0, 0, .3]); const ts = tiles(c); const sp = c.add(person(0xD64541)); sp.position.set(-2.5, 0, 1.7); sp.lookAt(0, 0, 0); const h = c.add(hat()); h.position.set(-2.5, .72, 1.7);
    c.dim(1.4, 400); await c.wait(400); await c.typeBubble("OCEAN · 2", V(-2.3, 1.2, 1.7)); await c.wait(400);
    for (const i of [0, 1]) { c.to(ts[i], { y: .3 }, 400, E.back); ts[i].material = ts[i].material.slice(); ts[i].material[2] = mat("cnglow" + i, { map: cnTex(CW[i]), emissive: 0xffe08a, emissiveIntensity: .5 }); }
    c.sfx("ding"); c.label("ONE word + ONE number", "top"); await c.wait(2600);
  },
  async c => {
    c.camSet([0, 4.6, 4], [0, 0, .1]); const ts = tiles(c);
    for (let n = 0; n < 3; n++) { await c.point(ts[n]); await c.tap(); await agent(c, ts[n], KEYS[n]); if (n === 1) c.label("✓ 2 red agents", "top", "ok"); await c.wait(450); }
    c.handAway(); c.label("Neutral: turn ends", "bottom", "bad"); await c.wait(2300);
  },
  async c => {
    c.camSet([0, 4.6, 4], [0, 0, .1]); const ts = tiles(c); const t = ts[6];
    await c.point(t, 800); await c.tap(); c.handAway(); c.dim(.8, 300);
    await agent(c, t, "A"); c.sfx("boom"); c.flash("#000", 500); c.shake(.3); c.T.spot.color.set(0xff3333); c.T.spot.intensity = 3.4;
    c.cam([t.position.x, 2.2, t.position.z + 2], [t.position.x, 0, t.position.z], 700, E.out); c.stamp("ASSASSIN", "#ff4d4d"); await c.wait(2600);
  }
];

/* Catan */
const HX = [{ x: 0, z: 0, c: "#E8D29A", e: "🏜️" }, { x: -1.074, z: 0, c: "#2E7D32", e: "🌲", n: 5 }, { x: 1.074, z: 0, c: "#F9A825", e: "🌾", n: 8 }, { x: -.537, z: -.93, c: "#C1440E", e: "🧱", n: 8 }, { x: .537, z: -.93, c: "#78909C", e: "⛰️", n: 10 }, { x: -.537, z: .93, c: "#9CCC65", e: "🐑", n: 3 }, { x: .537, z: .93, c: "#1B5E20", e: "🌲", n: 11 }];
function hexTop(h) { return ctex("hx" + h.e + h.c, 256, 256, (x, W) => { x.fillStyle = h.c; x.fillRect(0, 0, W, W); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(0,0,0,${rnd(.03, .09)})`; x.beginPath(); x.arc(rnd(0, W), rnd(0, W), rnd(4, 16), 0, TAU); x.fill(); } txt(x, h.e, W / 2, W / 2 - 40, "70px serif", "#000"); }); }
function tokTex(n) { return ctex("tk" + n, 128, 128, (x, W) => { x.fillStyle = "#f5e6c6"; x.fillRect(0, 0, W, W); txt(x, String(n), W / 2, W / 2 - 6, "900 58px Georgia", n === 8 || n === 6 ? "#C62828" : "#222"); const dots = 6 - Math.abs(7 - n); for (let i = 0; i < dots; i++) { x.beginPath(); x.arc(W / 2 + (i - (dots - 1) / 2) * 12, W / 2 + 34, 4, 0, TAU); x.fillStyle = n === 8 || n === 6 ? "#C62828" : "#222"; x.fill(); } }); }
function catanBoard(c, rise) {
  return HX.map(h => {
    const side = mat("hs" + h.c, { color: new THREE.Color(h.c).multiplyScalar(.6), roughness: .8 }), top = new THREE.MeshStandardMaterial({ map: hexTop(h), roughness: .85 });
    const m = new THREE.Mesh(geo("hex", () => new THREE.CylinderGeometry(.6, .62, .18, 6)), [side, top, side]); m.castShadow = m.receiveShadow = true; m.position.set(h.x, rise ? -.5 : .09, h.z); c.add(m); m.userData.h = h;
    if (h.n) { const t = new THREE.Mesh(geo("tok", () => new THREE.CylinderGeometry(.17, .17, .04, 28)), [mat("tks", { color: 0xd8c39a }), mat("tk" + h.n, { map: tokTex(h.n), roughness: .6 }), mat("tks", {})]); t.castShadow = true; t.position.set(h.x, rise ? 2.5 : .2, h.z + .18); c.add(t); m.userData.tok = t; }
    return m;
  });
}
function house(color = 0xE53935) { const g = new THREE.Group(), m = mat("hs" + color, { color, roughness: .45 }); const b = new THREE.Mesh(geo("hb", () => new THREE.BoxGeometry(.2, .15, .2)), m); b.position.y = .075; const r = new THREE.Mesh(geo("hr", () => new THREE.ConeGeometry(.17, .14, 4)), m); r.position.y = .22; r.rotation.y = PI / 4; b.castShadow = r.castShadow = true; g.add(b, r); return g; }
function road(color = 0xE53935) { const r = new THREE.Mesh(geo("rd", () => new THREE.BoxGeometry(.48, .07, .09)), mat("rd" + color, { color, roughness: .5 })); r.castShadow = true; return r; }
const RES = { "🌲": "#2E7D32", "🧱": "#C1440E", "🐑": "#9CCC65", "🌾": "#F9A825", "⛰️": "#78909C", "❓": "#555" };
const rcard = e => card(plainFront("r" + e, RES[e], e, ""), plainBack("cat", "#7a1f1f", "C"), .42, .62);
function pieces(c, drop) {
  const s1 = c.add(house()); s1.position.set(0, drop ? 3 : .18, -.62); const s2 = c.add(house()); s2.position.set(.537, drop ? 3 : .18, .31);
  const r1 = c.add(road()); r1.rotation.y = PI / 2; r1.position.set(0, drop ? 3 : .21, -.93); const r2 = c.add(road()); r2.rotation.y = PI / 2; r2.position.set(.537, drop ? 3 : .21, 0);
  return [s1, s2, r1, r2];
}
const CATAN = [
  async c => {
    c.camSet([0, 7.5, .6], [0, 0, 0]); c.cam([0, 4.6, 3.8], [0, 0, .1], 5500);
    const hs = catanBoard(c, true);
    for (const h of hs) { c.to(h, { y: .09 }, 600, E.back); c.sfx("pop"); if (h.userData.tok) setTimeout(() => c.to(h.userData.tok, { y: .2 }, 600, E.bounce), 250); await c.wait(150); }
    await c.wait(500);
    for (const p of pieces(c, true)) { await c.to(p, { y: p.children.length ? .18 : .21 }, 420, E.in); c.sfx("thud"); c.burst(p.position.clone().setY(.2), [0xE53935, 0xffffff, 0xd2b48c], 16, 1.2, .8); await c.wait(140); }
    c.label("2 settlements + 2 roads each", "bottom"); await c.wait(2200);
  },
  async c => {
    c.camSet([0, 4.4, 3.8], [0, 0, .2]); const hs = catanBoard(c); pieces(c);
    const d1 = c.add(die(1)), d2 = c.add(die(1));
    c.roll(d1, 3, V(-3.5, 1.6, 2.4), V(-1.9, 0, 1.7)); await c.roll(d2, 5, V(-3.2, 1.8, 2.8), V(-1.3, 0, 2.1));
    c.label("3 + 5 = 8", V(-1.6, .6, 1.9), "gold"); await c.wait(400);
    for (const h of [hs[2], hs[3]]) { const t = h.userData.tok; c.to(t, { y: .55, s: 1.5 }, 400, E.back); c.flare(V(h.position.x, .8, h.position.z), 0xffd27a, 25, 1500); }
    c.sfx("ding"); await c.wait(700);
    const cards = [["🧱", hs[3]], ["🌾", hs[2]]].map(([e, h], i) => { const k = c.add(rcard(e)); k.position.set(h.position.x, .3, h.position.z); k.rotation.x = 1.1; k.scale.setScalar(.2); return k; });
    for (const [i, k] of cards.entries()) { c.to(k, { s: 1, y: 1 }, 400, E.back); }
    await c.wait(500); for (const [i, k] of cards.entries()) { c.sfx("whoosh"); c.arc(k, { x: 1.7 + i * .35, y: .6, z: 2.1, rx: 1.15, ry: -.2 }, .5, 700); await c.wait(150); }
    c.label("Touching settlements collect", "bottom"); await c.wait(2000);
  },
  async c => {
    c.camSet([0, 3.2, 4.4], [0, .5, .5]);
    const a = c.add(person(0xE53935)), b = c.add(person(0x1E6FD9)); a.position.set(-2, 0, .2); b.position.set(2, 0, .2); a.lookAt(0, 0, .2); b.lookAt(0, 0, .2);
    const w = c.add(rcard("🌲")), o = c.add(rcard("⛰️")); w.position.set(-1.4, .8, .5); o.position.set(1.4, .8, .5); w.rotation.x = o.rotation.x = 1.1;
    await c.wait(400); c.sfx("whoosh"); c.arc(w, { x: 1.4, ry: TAU }, .8, 900); await c.arc(o, { x: -1.4, ry: -TAU }, .5, 900); c.sfx("pop");
    c.label("Swap with other players", "top"); await c.wait(900);
    const bank = c.add(box(.9, .45, .6, 0x6d3b12, { roughness: .4 })); bank.position.set(0, -.5, 1.3); const lid = c.add(box(.92, .08, .62, 0xF2B63D, { metalness: .8, roughness: .3 })); lid.position.set(0, -.2, 1.3);
    c.to(bank, { y: .23 }, 500, E.back); await c.to(lid, { y: .5 }, 500, E.back); c.to(lid, { rx: -.9, z: 1.0, y: .7 }, 400);
    for (let i = 0; i < 4; i++) { const s = c.add(rcard("🐑")); s.position.set(-1.6, .6, 1.4); s.rotation.x = 1.1; c.sfx("flick"); c.arc(s, { x: 0, y: .35, z: 1.3, rx: 0, s: .5 }, .9, 500, E.in).then(() => s.visible = false); await c.wait(150); }
    await c.wait(500); const g = c.add(rcard("🌾")); g.position.set(0, .35, 1.3); g.scale.setScalar(.5); c.sfx("ding"); c.flare(V(0, .8, 1.4), 0xffd166, 30);
    await c.arc(g, { x: -1.6, y: .7, z: 1.4, rx: 1.1, s: 1, ry: TAU }, 1, 800); c.label("Or 4 of a kind to the bank for any 1", "bottom", "gold"); await c.wait(1800);
  },
  async c => {
    c.camSet([0, 3, 4], [0, .4, 0]);
    const rc = ["🌲", "🧱"].map((e, i) => { const k = c.add(rcard(e)); k.position.set(-1.6 + i * .5, .7, -.4); k.rotation.x = 1.1; return k; });
    await c.wait(400); for (const k of rc) { c.sfx("whoosh"); c.arc(k, { x: 1.2, y: .3, z: -.4, s: .1 }, .8, 600, E.in); await c.wait(120); }
    await c.wait(500); const rd = c.add(road()); rd.position.set(1.2, .04, -.4); rd.scale.setScalar(.1); c.sfx("pop"); await c.to(rd, { s: 1.6 }, 450, E.back); c.burst(V(1.2, .2, -.4), [0xE53935, 0xffffff], 20, 1.2, 1);
    c.label("Road = 🌲 + 🧱", V(1.2, .4, -.4), "gold");
    const rs = ["🌲", "🧱", "🐑", "🌾"].map((e, i) => { const k = c.add(rcard(e)); k.position.set(-2 + i * .45, .7, .9); k.rotation.x = 1.1; return k; });
    await c.wait(700); for (const k of rs) { c.sfx("whoosh"); c.arc(k, { x: 1.2, y: .3, z: .9, s: .1 }, .8, 600, E.in); await c.wait(110); }
    await c.wait(500); const hs = c.add(house()); hs.position.set(1.2, 0, .9); hs.scale.setScalar(.1); c.sfx("pop"); await c.to(hs, { s: 2 }, 450, E.back); c.burst(V(1.2, .3, .9), [0xE53935, 0xffffff], 24, 1.3, 1.2);
    c.label("Settlement = 🌲🧱🐑🌾", V(1.2, .7, .9), "gold"); await c.wait(2300);
  },
  async c => {
    c.camSet([0, 4.4, 3.8], [0, 0, .2]); const hs = catanBoard(c); pieces(c);
    const d1 = c.add(die(1)), d2 = c.add(die(1)); c.roll(d1, 3, V(-3.5, 1.6, 2.4), V(-1.9, 0, 1.7)); await c.roll(d2, 4, V(-3.2, 1.8, 2.8), V(-1.3, 0, 2.1));
    c.stamp("7!", "#fff"); c.sfx("boom"); c.dim(1.6, 500); await c.wait(900); c.ov.innerHTML = "";
    const rb = c.add(new THREE.Mesh(geo("rob", () => new THREE.LatheGeometry([[0, 0], [.13, 0], [.13, .04], [.08, .1], [.1, .3], [.06, .4], [.09, .46], [0, .52]].map(p => new THREE.Vector2(...p)), 24)), mat("rob", { color: 0x2b2b2b, roughness: .3, metalness: .2 })));
    rb.castShadow = true; rb.position.set(.537, 3.5, -.93); c.sfx("whoosh"); await c.to(rb, { y: .18 }, 600, E.in); c.sfx("thud"); c.shake(.2); c.burst(V(.537, .25, -.93), [0x555555, 0x888888, 0xd2b48c], 30, 1.6, 1);
    hs[4].material = hs[4].material.map(m => { const n = m.clone(); n.color = new THREE.Color(0x333333); return n; });
    c.label("Robber blocks this tile", V(.537, .8, -.93), "bad");
    const p = c.add(person(0x1E6FD9)); p.position.set(2.6, 0, -.6); p.lookAt(0, 0, 0); const st2 = c.add(rcard("❓")); st2.position.set(2.5, .8, -.4); st2.rotation.x = 1.1;
    await c.wait(700); c.sfx("whoosh"); await c.arc(st2, { x: 1.6, y: .7, z: 2.2, ry: TAU }, .8, 800); c.label("…and steals 1 card", "bottom"); await c.wait(1800);
  },
  async c => {
    c.camSet([0, 4.6, 3.8], [0, 0, 0]); catanBoard(c); pieces(c); c.orbit(4.6, 3.6, 0, 1.4, [0, 0, 0], 5500);
    const b = c.big("7"); for (let v = 8; v <= 10; v++) { await c.wait(650); if (!b) break; b.textContent = v; c.sfx(v === 10 ? "ding" : "tick"); b.animate([{ transform: "translate(-50%,-50%) scale(1.6)" }, { transform: "translate(-50%,-50%) scale(1)" }], { duration: 350, easing: "cubic-bezier(.34,1.56,.64,1)" }); }
    c.sfx("win"); c.confetti(); c.label("points · you win!", "bottom", "gold"); c.flare(V(0, 1.5, 0), 0xffd166, 40, 1500); await c.wait(2600);
  }
];

/* Connect 4 */
function c4board(c) {
  const cell = .5, W = 7 * cell + .2, H = 6 * cell + .2, sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H); sh.lineTo(-W / 2, H); sh.lineTo(-W / 2, 0);
  for (let cc = 0; cc < 7; cc++) for (let r = 0; r < 6; r++) { const p = new THREE.Path(); p.absarc((cc - 3) * cell, .35 + r * cell, .19, 0, TAU, true); sh.holes.push(p); }
  const g = geo("c4", () => new THREE.ExtrudeGeometry(sh, { depth: .06, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2, curveSegments: 18 }));
  const m = mat("c4m", { color: 0x1E5BB8, roughness: .35, metalness: .1 }); const grp = c.add(new THREE.Group());
  [-.09, .09].forEach(z => { const p = new THREE.Mesh(g, m); p.position.set(0, .2, z - .03); p.castShadow = p.receiveShadow = true; grp.add(p); });
  [-1, 1].forEach(s => { const f = new THREE.Mesh(geo("c4f", () => new THREE.BoxGeometry(.12, .25, .9)), m); f.position.set(s * (W / 2 + .02), .12, 0); f.castShadow = true; grp.add(f); });
  return grp;
}
const discY = r => .55 + r * .5, discX = cc => (cc - 3) * .5;
function disc(col) { const d = new THREE.Mesh(geo("disc", () => new THREE.CylinderGeometry(.21, .21, .1, 32)), mat("dc" + col, { color: col === "r" ? 0xE53935 : 0xF9C80E, roughness: .3, emissive: col === "r" ? 0x330000 : 0x332800 })); d.rotation.x = PI / 2; d.castShadow = true; return d; }
async function dropDisc(c, col, cc, r) { const d = c.add(disc(col)); d.position.set(discX(cc), 4.1, 0); c.sfx("whoosh"); await c.to(d, { y: discY(r) }, 300 + (6 - r) * 70, E.bounce); c.sfx("clack"); return d; }
const C4 = [
  async c => {
    c.camSet([0, 2.6, 5.5], [0, .5, 0]);
    const r = c.add(disc("r")), y = c.add(disc("y")); [r, y].forEach(d => { d.scale.setScalar(2.4); d.rotation.set(0, 0, 0); d.rotation.x = PI / 2; });
    r.position.set(-5, .5, 0); y.position.set(5, .5, 0); c.sfx("whoosh");
    c.tw(1100, E.out, t => { r.position.x = -5 + 3.8 * t; r.rotation.y = -t * 10; y.position.x = 5 - 3.8 * t; y.rotation.y = t * 10; });
    await c.wait(1150); c.sfx("thud"); c.shake(.1); c.label("You", V(-1.2, 1.3, 0)); c.label("Friend", V(1.2, 1.3, 0)); await c.wait(2400);
  },
  async c => {
    c.camSet([0, 2.4, 6], [0, 1.6, 0]); c.cam([.6, 2.2, 5.2], [0, 1.7, 0], 6000); const b = c4board(c); b.position.y = -4; await c.to(b, { y: 0 }, 700, E.back); c.sfx("thud");
    const mv = [["r", 3, 0], ["y", 3, 1], ["r", 2, 0], ["y", 4, 0], ["r", 4, 1], ["y", 2, 1]];
    for (const m of mv) { await dropDisc(c, ...m); await c.wait(180); }
    c.label("It falls to the lowest empty spot", "top"); await c.wait(2200);
  },
  async c => {
    c.camSet([0, 2.4, 6], [0, 1.6, 0]); c4board(c);
    const pre = [["r", 0, 0], ["y", 1, 0], ["r", 1, 1], ["y", 2, 0], ["y", 2, 1], ["r", 2, 2], ["y", 3, 0], ["y", 3, 1], ["y", 3, 2], ["r", 4, 0]];
    const ds = {}; pre.forEach(([col, cc, r]) => { const d = c.add(disc(col)); d.position.set(discX(cc), discY(r), 0); ds[cc + "," + r] = d; });
    await c.wait(500); const last = await dropDisc(c, "r", 3, 3); ds["3,3"] = last;
    const win = [ds["0,0"], ds["1,1"], ds["2,2"], ds["3,3"]]; c.sfx("ding");
    win.forEach((d, i) => { d.material = mat("dwin", { color: 0xff5a4f, emissive: 0xff2200, emissiveIntensity: 1.2, roughness: .2 }); setTimeout(() => c.to(d, { z: .35, s: 1.25 }, 350, E.back), i * 120); });
    const beam = c.add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 2.2, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 2 }))); beam.position.set(discX(1.5), discY(1.5), .45); beam.rotation.z = -PI / 4; beam.scale.y = .01;
    await c.wait(500); await c.to(beam, {}, 1); c.tw(400, E.out, t => beam.scale.y = t); c.flare(V(discX(1.5), discY(1.5), 1), 0xff6644, 40, 1500);
    c.cam([0, 1.8, 3.8], [-.4, 1.2, 0], 900, E.out); c.sfx("win"); c.stamp("4 IN A ROW!", "#ffd166"); c.confetti(); await c.wait(2600);
  }
];

/* Ludo */
const LS = 4 / 15, lpos = (cc, r) => V((cc - 7) * LS, .12, (r - 7) * LS);
const TRACK = (() => { const p = []; let i; for (i = 1; i <= 5; i++) p.push([i, 6]); for (i = 5; i >= 0; i--) p.push([6, i]); p.push([7, 0]); for (i = 0; i <= 5; i++) p.push([8, i]); for (i = 9; i <= 14; i++) p.push([i, 6]); p.push([14, 7]); for (i = 14; i >= 9; i--) p.push([i, 8]); for (i = 9; i <= 14; i++) p.push([8, i]); p.push([7, 14]); for (i = 14; i >= 9; i--) p.push([6, i]); for (i = 5; i >= 0; i--) p.push([i, 8]); p.push([0, 7]); p.push([0, 6]); return p; })();
const LYC = [["#E53935", 0, 0], ["#2E9E4F", 9, 0], ["#F9C80E", 9, 9], ["#1E6FD9", 0, 9]];
function ludoTex() {
  return ctex("ludo", 1024, 1024, (x, W) => {
    const s = W / 15; x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, W, W);
    LYC.forEach(([col, cx, cy]) => { x.fillStyle = col; x.fillRect(cx * s, cy * s, 6 * s, 6 * s); rr(x, cx * s + s, cy * s + s, 4 * s, 4 * s, 20); x.fillStyle = "#fff"; x.fill(); [[1.5, 1.5], [3.5, 1.5], [1.5, 3.5], [3.5, 3.5]].forEach(([a, b]) => { x.beginPath(); x.arc((cx + a + .5) * s, (cy + b + .5) * s, s * .55, 0, TAU); x.fillStyle = col + "55"; x.fill(); }); });
    TRACK.forEach(([cx, cy]) => { x.strokeStyle = "#0003"; x.lineWidth = 2; x.strokeRect(cx * s, cy * s, s, s); });
    for (let i = 1; i <= 5; i++) [[i, 7, 0], [7, i, 1], [14 - i, 7, 2], [7, 14 - i, 3]].forEach(([cx, cy, k]) => { x.fillStyle = LYC[k][0]; x.fillRect(cx * s, cy * s, s, s); x.strokeRect(cx * s, cy * s, s, s); });
    [[1, 6, 0], [8, 1, 1], [13, 8, 2], [6, 13, 3]].forEach(([cx, cy, k]) => { x.fillStyle = LYC[k][0]; x.fillRect(cx * s, cy * s, s, s); });
    [[2, 8], [6, 2], [12, 6], [8, 12]].forEach(([cx, cy]) => txt(x, "★", (cx + .5) * s, (cy + .5) * s, "48px serif", "#888"));
    const c = 7.5 * s; [[0, 3], [1, 0], [2, 1], [3, 2]].forEach(([k, i]) => { x.beginPath(); x.moveTo(c, c); const a = [[6, 6], [9, 6], [9, 9], [6, 9], [6, 6]]; x.lineTo(a[i][0] * s, a[i][1] * s); x.lineTo(a[i + 1][0] * s, a[i + 1][1] * s); x.closePath(); x.fillStyle = LYC[[0, 1, 2, 3][(k + 0) % 4]][0]; x.fill(); });
  });
}
function ludoBoard(c) { const b = new THREE.Mesh(geo("lb", () => new THREE.BoxGeometry(4.1, .1, 4.1)), [EDGE(), EDGE(), mat("lbt", { map: ludoTex(), roughness: .55 }), EDGE(), EDGE(), EDGE()]); b.position.y = .05; b.receiveShadow = true; b.castShadow = true; c.add(b); return b; }
const yard = (i, k) => { const [, cx, cy] = LYC[i]; return lpos(cx + 1.5 + (k % 2 ? 2 : 0), cy + 1.5 + (k < 2 ? 0 : 2)); };
const lp = idx => lpos(...TRACK[idx]);
function token(c, i, pos) { const p = c.add(pawn(parseInt(LYC[i][0].slice(1), 16), .55)); p.position.copy(pos); return p; }
async function walk(c, p, from, n, follow) { for (let s = 1; s <= n; s++) { const q = lp(from + s); c.sfx("tick"); if (follow) c.cam([q.x * .6, 2.6, q.z + 2.6], [q.x, 0, q.z], 260, E.lin); await c.arc(p, { x: q.x, z: q.z, y: .1 }, .35, 260); } }
const LUDO = [
  async c => {
    c.camSet([0, 4.6, 3.8], [0, 0, .2]); ludoBoard(c); const ts = [0, 1, 2, 3].map(k => token(c, 0, yard(0, k))); [1, 2, 3].forEach(i => [0, 1, 2, 3].forEach(k => token(c, i, yard(i, k))));
    const d = c.add(die(1)); await c.wait(300); await c.roll(d, 6, V(3.2, 1.8, 2.6), V(2.6, 0, 1.4));
    c.label("6!", V(2.6, .5, 1.4), "gold"); c.sfx("ding"); await c.wait(400);
    const s = lp(0); c.sfx("whoosh"); await c.arc(ts[0], { x: s.x, z: s.z, y: .1 }, 1.2, 700); c.sfx("thud"); c.burst(s.clone().setY(.2), [0xE53935, 0xffffff], 24, 1.2, 1.2);
    c.label("Roll a 6 to come out", "bottom"); await c.wait(2200);
  },
  async c => {
    c.camSet([-1.2, 3.4, 2.4], [-1.2, 0, 0]); ludoBoard(c); const p = token(c, 0, lp(0)); const d = c.add(die(1));
    await c.roll(d, 4, V(1.6, 1.8, 2.6), V(.9, 0, 1.6)); c.label("4", V(.9, .5, 1.6), "gold"); await walk(c, p, 0, 4, true); await c.wait(300);
    await c.roll(d, 5, V(1.6, 1.8, 2.6), V(1.1, 0, 1.4)); c.label("5", V(1.1, .5, 1.4), "gold"); await walk(c, p, 4, 5, true);
    c.label("Move what you roll", "bottom"); await c.wait(2000);
  },
  async c => {
    c.camSet([-1, 3, 2.2], [-.8, 0, -.8]); ludoBoard(c); const p = token(c, 0, lp(8)), o = token(c, 3, lp(10)); const d = c.add(die(1));
    await c.roll(d, 2, V(1.5, 1.8, 2.2), V(.6, 0, 1)); await walk(c, p, 8, 1); const q = lp(10);
    c.sfx("whoosh"); await c.arc(p, { x: q.x, z: q.z, y: .1 }, .6, 380); c.sfx("boom"); c.shake(.22); c.burst(q.clone().setY(.3), [0x1E6FD9, 0xffffff, 0xF9C80E], 50, 2.6, 2);
    const y = yard(3, 0); c.arc(o, { x: y.x, z: y.z, rx: TAU * 2, y: .1 }, 2.6, 1100, E.out); c.cam([0, 4.6, 3.8], [0, 0, .2], 1000);
    c.stamp("CUT!", "#7DD3FC"); await c.wait(1400); c.label("Back to the yard", "bottom"); await c.wait(1600);
  },
  async c => {
    c.camSet([0, 4.6, 3.8], [0, 0, .2]); ludoBoard(c); const ts = [1, 2, 3, 4].map(k => token(c, 0, lpos(k, 7)));
    await c.wait(400); c.cam([0, 2.4, 2], [0, 0, 0], 1500);
    for (let k = 3; k >= 0; k--) { const t = lpos(6.6 + (k % 2) * .5, 6.8 + Math.floor(k / 2) * .4); c.sfx("pop"); c.arc(ts[k], { x: t.x, z: t.z, y: .1 }, .5, 600, E.out); await c.wait(220); }
    await c.wait(500); const cr = c.add(crown()); cr.position.set(0, 3, 0); await c.to(cr, { y: .45 }, 700, E.bounce); c.sfx("win"); c.confetti(); c.flare(V(0, 1, 0), 0xffd166, 40, 1500);
    c.label("All 4 home = you win", "bottom", "gold"); c.orbit(2.7, 2.2, 0, 1.6, [0, 0, 0], 2600); await c.wait(2600);
  }
];

/* Taboo */
const TW = ["TEA", "MILK", "CUP", "HOT", "MASALA"];
function tabTex(n, hit) {
  return ctex("tab" + n + hit, 400, 560, (x, W, H) => {
    rr(x, 0, 0, W, H, 28); x.fillStyle = "#fff8e8"; x.fill(); rr(x, 0, 0, W, 130, 28); x.fillStyle = "#6A1B9A"; x.fill(); x.fillRect(0, 100, W, 30);
    txt(x, "CHAI", W / 2, 66, "900 64px Georgia", "#fff");
    for (let i = 0; i < n; i++) { const y = 190 + i * 72, isHit = hit && i === 1; if (isHit) { rr(x, 40, y - 30, W - 80, 60, 12); x.fillStyle = "#C62828"; x.fill(); } txt(x, "✕  " + TW[i], W / 2, y, "900 38px system-ui", isHit ? "#fff" : "#C62828"); }
  });
}
function buzzer(c) {
  const g = c.add(new THREE.Group()); const base = new THREE.Mesh(geo("bzb", () => new THREE.CylinderGeometry(.42, .48, .2, 32)), mat("bzb", { color: 0x222222, roughness: .4 }));
  base.position.y = .1; const dome = new THREE.Mesh(geo("bzd", () => new THREE.SphereGeometry(.3, 32, 16, 0, TAU, 0, PI / 2)), mat("bzd", { color: 0xE53935, roughness: .2, emissive: 0x440000 }));
  dome.position.y = .2; base.castShadow = dome.castShadow = true; g.add(base, dome); g.userData.dome = dome; return g;
}
async function press(c, bz) { const d = bz.userData.dome; await c.to(d, { y: .12 }, 90, E.in); c.sfx("buzz"); c.flash("#ff2a2a", 500); c.shake(.15); c.flare(V(bz.position.x, .8, bz.position.z), 0xff2222, 40, 900); await c.to(d, { y: .2 }, 200, E.back); }
const TABOO = [
  async c => {
    c.camSet([0, 2.6, 5.4], [0, .5, 0]); await teams(c, 0x6A1B9A, 0x2E9E4F);
    const bz = buzzer(c); bz.position.set(0, 3, .6); await c.to(bz, { y: 0 }, 600, E.bounce); c.sfx("thud"); await c.wait(400);
    c.cam([0, 1.8, 3.2], [0, .3, .6], 600, E.out); await c.wait(500); await press(c, bz);
    c.label("One clue-giver per round · other team holds the buzzer", "top"); await c.wait(2300);
  },
  async c => {
    c.camSet([0, 2.6, 4.2], [0, .8, 0]); const k = c.add(card(tabTex(0, 0), tabTex(0, 0), 1.3, 1.82)); k.position.set(0, -1.5, .6); k.rotation.x = 1.2;
    c.sfx("rise"); await c.to(k, { y: 1, ry: TAU }, 900, E.back); c.label("Get your team to say this", V(0, 2.1, .6), "gold");
    for (let n = 1; n <= 5; n++) { await c.wait(320); setCardFront(k, tabTex(n, 0)); c.sfx("pop"); }
    await c.wait(300); c.label("Never say these 5", "bottom", "bad"); await c.wait(2300);
  },
  async c => {
    c.camSet([0, 2.6, 4.6], [0, .7, 0]); const k = c.add(card(tabTex(5, 0), tabTex(5, 0), 1.1, 1.54)); k.position.set(-1.3, .9, 0); k.rotation.set(1.15, .35, 0);
    const p = c.add(person(0x6A1B9A)); p.position.set(1, 0, .2); p.lookAt(0, 0, 3); const bz = buzzer(c); bz.position.set(2.2, 0, .9);
    await c.wait(300); await c.typeBubble("Indian drink…", V(1, 1.2, .2)); await c.wait(700); c.ov.innerHTML = "";
    await c.typeBubble("Ginger, elaichi…", V(1, 1.2, .2)); await c.wait(700); c.ov.innerHTML = "";
    await c.typeBubble("…with MILK", V(1, 1.2, .2)); setCardFront(k, tabTex(5, 1)); await c.wait(200);
    c.cam([1.4, 1.6, 3.2], [1.8, .4, .6], 300, E.out); await press(c, bz); c.ov.innerHTML = ""; c.stamp("BZZT!", "#ff4d4d"); await c.wait(1000); c.label("−1 point", "bottom", "bad"); await c.wait(1800);
  },
  async c => {
    c.camSet([0, 2.2, 4.4], [0, 1, 0]);
    const glass = new THREE.Mesh(geo("hg", () => new THREE.LatheGeometry([[.05, 0], [.42, .05], [.45, .4], [.3, .75], [.07, .95], [.3, 1.15], [.45, 1.5], [.42, 1.85], [.05, 1.9]].map(p => new THREE.Vector2(...p)), 40)), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: .25, roughness: .05, metalness: .1, side: THREE.DoubleSide }));
    const capM = mat("hgc", { map: woodTex(), roughness: .5 }); const cap1 = new THREE.Mesh(geo("hgc", () => new THREE.CylinderGeometry(.55, .55, .1, 32)), capM), cap2 = cap1.clone(); cap1.position.y = -.05; cap2.position.y = 1.95;
    const sandM = mat("sand", { color: 0xF2B63D, roughness: .9, emissive: 0x2a1a00 });
    const top = new THREE.Mesh(geo("st", () => new THREE.ConeGeometry(.38, .6, 32)), sandM); top.rotation.x = PI; top.position.y = 1.32;
    const bot = new THREE.Mesh(geo("sb", () => new THREE.ConeGeometry(.42, .55, 32)), sandM); bot.position.y = .3; bot.scale.set(1, .01, 1);
    const hg = c.add(new THREE.Group()); hg.add(glass, cap1, cap2, top, bot); hg.position.set(-1.1, .05, 0); hg.traverse(m => m.castShadow = true);
    const b = c.big("0"); if (b) { b.style.left = "72%"; }
    await c.wait(300); c.sfx("whoosh"); await c.to(hg, { rz: 0 }, 10);
    c.tw(4200, E.lin, t => { top.scale.set(1 - t * .9, 1 - t * .95, 1 - t * .9); bot.scale.set(.2 + t * .8, .01 + t, .2 + t * .8); });
    for (let i = 1; i <= 3; i++) { await c.wait(1100); if (b) { b.textContent = i; b.animate([{ transform: "translate(-50%,-50%) scale(1.6)" }, { transform: "translate(-50%,-50%) scale(1)" }], { duration: 350, easing: "cubic-bezier(.34,1.56,.64,1)" }); } c.sfx("ding"); c.label("+1", V(1.2, 1.8, 0), "ok"); }
    await c.wait(600); c.label("Most points before the sand runs out wins", "bottom", "gold"); c.confetti(50); await c.wait(1800);
  }
];

/* ---------------- generic fallbacks ---------------- */
const GENERIC = {
  deal: async c => { c.camSet([0, 5, 5], [0, 0, 0]); deck(c, 10, 0, 0, plainBack("gen", "#2b2b2b", "?")); for (let i = 0; i < 4; i++) { const k = c.add(card(plainBack("gen", "#2b2b2b", "?"), plainBack("gen", "#2b2b2b", "?"))); k.position.set(0, .2, 0); c.sfx("flick"); c.arc(k, { x: SE[i][0] * .7, z: SE[i][1] * .7, ry: rnd(-.5, .5) }, 1, 600); await c.wait(160); } await c.wait(2400); },
  roll: async c => { c.camSet([0, 4, 4], [0, 0, 0]); const a = c.add(die(1)), b = c.add(die(1)); c.roll(a, 1 + (Math.random() * 6 | 0), V(-3, 1.5, 2), V(-.4, 0, .2)); await c.roll(b, 1 + (Math.random() * 6 | 0), V(-3, 1.8, 2.4), V(.4, 0, .4)); await c.wait(2400); },
  shout: async (c, s) => { c.camSet([0, 2.6, 4], [0, .5, 0]); const p = c.add(person(0xD8372A)); await c.wait(300); c.sfx("boom"); c.stamp(s.say || "!", "#F9C80E"); c.burst(V(0, 1, 0), undefined, 50); await c.wait(2600); },
  team: async c => { c.camSet([0, 2.6, 5.4], [0, .5, 0]); await teams(c, 0xE53935, 0x1E6FD9); c.stamp("VS", "#fff"); await c.wait(2400); },
  draw: async (c, s) => { c.camSet([0, 3, 4], [0, .6, 0]); const k = c.add(card(plainFront("gd" + (s.e || "✨"), "#fff", s.e || "✨", ""), plainBack("gen", "#2b2b2b", "?"), .8, 1.2)); k.rotation.z = PI; await c.wait(300); c.sfx("rise"); await c.to(k, { y: 1, rz: 0, rx: 1.15 }, 700, E.back); c.burst(V(0, 1, .3)); c.sfx("pop"); await c.wait(2400); },
  win: async c => { c.camSet([0, 3, 4], [0, .5, 0]); const cr = c.add(crown()); cr.scale.setScalar(3); cr.position.y = 3; await c.to(cr, { y: .5 }, 700, E.bounce); c.sfx("win"); c.confetti(); c.orbit(4, 2.6, 0, 1.2, [0, .5, 0], 2500); await c.wait(2600); }
};
GENERIC.move = GENERIC.roll; GENERIC.stack = GENERIC.win; GENERIC.guess = GENERIC.team; GENERIC.drop = GENERIC.win;
const GAMES = { uno: UNO, jenga: JENGA, "exploding-kittens": EK, codenames: CODENAMES, catan: CATAN, "connect-4": C4, ludo: LUDO, taboo: TABOO };

/* ---------------- public API ---------------- */
let ctx = null;
function webgl() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }
const API = {
  ok: webgl(),
  play(host, g, i, onFirst) {
    if (!T) T = new Table();
    T.stopAll(); if (ctx) ctx.destroy(); T.attach(host);
    T.rim.color.set(g.color || "#ffffff");
    const s = g.steps[i], fn = (GAMES[g.id] && GAMES[g.id][i]) || GENERIC[s.scene] || GENERIC.win;
    const c = ctx = new Ctx(T); let first = true;
    (async () => { while (c.live) { c.reset(); try { await fn(c, s, g); } catch (e) { console.error(e); } if (first && c.live) { first = false; onFirst && onFirst(); } if (!c.live || RM) break; await c.wait(700); } })();
  },
  stop() { if (T) T.stopAll(); if (ctx) { ctx.destroy(); ctx = null; } },
  stamp(host, text, color) { if (ctx && ctx.live) { ctx.stamp(text, color); ctx.confetti(); ctx.sfx("win"); } },
  setMute(m) { muted = m; }, get muted() { return muted; }
};
window.Scenes3D = API;
if (window.onScenes3D) window.onScenes3D();

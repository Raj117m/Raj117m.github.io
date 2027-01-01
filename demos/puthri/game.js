'use strict'
const $ = id => document.getElementById(id)
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const HALF = 1.8, TALL = 3.3                       // the corridor, in metres
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const rand = (a, b) => a + Math.random() * (b - a)
const pick = a => a[Math.random() * a.length | 0]

/* ------------------------------------------------ drawing: the corridor is traced, the people are photographs standing in it */
const canvas = $('view')
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
const LIGHT = `
float hs(float n){return fract(sin(n*127.1)*43758.5453);}
float tube(float k){float h=hs(k);float f=h<.14?.1:h<.3?.55+.45*step(.25,fract(sin(floor(T*13.)+k*7.)*91.7)):1.;return f;}
vec3 lit(vec3 p){float k=floor(p.z/5.);float s=0.;
  for(float i=-1.;i<=1.;i++){float z=(k+i)*5.+2.5;vec3 q=vec3(clamp(p.x,-.02,.02),3.2,clamp(p.z,z-.6,z+.6))-p;s+=tube(k+i)*2.6/(.7+dot(q,q));}
  return vec3(.93,1.,.86)*s*lamp*1.5+vec3(.06,.10,.16)*(1.2+p.x*.5);}`
const ROOM = `#version 300 es
precision highp float;
uniform sampler2D wall,windows,floorT;
uniform vec2 org,size;uniform vec3 cam;uniform float yaw,flip,pitch,roll,tv,T,lamp,endZ,begZ,red,ring,px,glow,blur;
out vec4 outc;
${LIGHT}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  float a=hs(dot(i,vec2(1.,57.))),b=hs(dot(i+vec2(1,0),vec2(1.,57.))),c=hs(dot(i+vec2(0,1),vec2(1.,57.))),d=hs(dot(i+vec2(1,1),vec2(1.,57.)));
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 surf(vec3 o,vec3 d,out float t,out int kind){
  float tx=((d.x>0.?1.8:-1.8)-o.x)/(abs(d.x)<1e-5?1e-5:d.x),ty=((d.y>0.?3.3:0.)-o.y)/(abs(d.y)<1e-5?1e-5:d.y),tz=((d.z>0.?endZ:begZ)-o.z)/(abs(d.z)<1e-5?1e-5:d.z);
  t=min(tx,min(ty,tz));vec3 p=o+d*t;vec3 c;
  float lod=log2(max(t*px*232.,1.));
  if(t==tz){
    kind=2;float u=abs(.196+p.x/4.43);c=textureLod(wall,vec2(u*.25,1.-p.y/3.3),lod).rgb;
    if(d.z>0.){float gap=smoothstep(.62,.0,abs(p.x))*step(p.y,2.3);c+=vec3(1.,.72,.3)*glow*gap*1.6;}
    return c*lit(p-vec3(0,0,sign(d.z)*.3))*1.3+vec3(1.,.6,.2)*glow*.10;
  }
  if(t==tx){
    kind=0;lod+=.5*log2(1./max(abs(d.x),.04))*.6;
    if(d.x<0.)c=textureLod(wall,vec2(p.z/17.72,1.-p.y/3.3),lod).rgb;
    else{
      vec2 u=vec2(p.z/15.6,1.-p.y/3.3);c=textureLod(windows,u,lod).rgb;
      float w=smoothstep(.10,.03,max(c.r,c.g))*step(.30,u.y)*step(u.y,.74);              // night outside
      float r=step(.965,fract(p.z*9.+floor(p.y*2.)*.37))*step(.5,fract(p.y*1.4+T*3.+hs(floor(p.z*9.))));
      c*=lit(p);return c+w*(vec3(.02,.05,.09)+vec3(.10,.15,.2)*r+vec3(.5,.65,.9)*red*0.);
    }
    return c*lit(p);
  }
  if(d.y<0.){
    kind=1;lod+=.5*log2(1./max(abs(d.y),.04))*.7;
    c=textureLod(floorT,vec2(p.x/3.6+.5,p.z/5.6)*vec2(1.,1.),lod).rgb;return c*lit(p);
  }
  kind=3;c=vec3(.42,.42,.36)*(.75+.35*n2(p.xz*3.));float k=floor(p.z/5.);
  float tb=smoothstep(.055,.045,abs(p.x))*smoothstep(.66,.64,abs(p.z-k*5.-2.5));
  float halo=exp(-abs(p.x)*3.)*smoothstep(1.6,.3,abs(p.z-k*5.-2.5));
  return c*lit(p-vec3(0,1.1,0))*.8+vec3(.95,1.,.86)*tube(k)*lamp*(tb*2.4+halo*.35);
}
void main(){
  vec2 f=(gl_FragCoord.xy-org)/size*2.-1.;
  if(ring>.5&&dot(f,f)>1.)discard;
  vec2 q=f*vec2(size.x/size.y,1.)*tv;q.x*=flip;float cr=cos(roll),sr=sin(roll);q=mat2(cr,sr,-sr,cr)*q;
  float cy=cos(yaw),sy=sin(yaw);vec3 d=normalize(vec3(q.x,q.y+pitch,1.));
  vec3 c=vec3(0.);int N=blur>.02?7:1;float t;int kind;
  for(int i=0;i<N;i++){
    float a=yaw+blur*((float(i)+h2(gl_FragCoord.xy+T))/float(N)-.5)*step(1.5,float(N));cy=cos(a);sy=sin(a);
    vec3 e=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);
    vec3 s=surf(cam,e,t,kind);
    if(kind==1&&N==1){                                                              // wet stone throws the light back
      vec3 p=cam+e*t;float wet=smoothstep(.42,.72,n2(p.xz*1.3+3.)*.65+n2(p.xz*4.)*.35);
      vec3 r=vec3(e.x,-e.y,e.z);r.x+=(n2(p.xz*22.)-.5)*.05;float t2;int k2;vec3 s2=surf(p+vec3(0,.01,0),normalize(r),t2,k2);
      s=mix(s,s2*exp(-t2*.05),(.10+.62*wet)*pow(1.-abs(e.y),2.5));
    }
    s=mix(vec3(.008,.016,.024),s,exp(-t*.036));c+=s;
  }
  c/=float(N);
  c=mix(c,c*vec3(1.7,.35,.3),red);
  c=c*c*.55+c*.75;if(ring<.5){vec2 v=f*vec2(min(1.,size.x/size.y),1.);c*=1.-dot(v,v)*.34;}
  c=mix(c,.55+.42*(1.-exp(-(c-.55)/.42)),step(.55,c));
  c+=(h2(gl_FragCoord.xy+floor(fract(T)*24.)*vec2(37.,59.))-.5)*.035;
  outc=vec4(pow(max(c,0.),vec3(.8)),1.);
}`
const MANV = `#version 300 es
layout(location=0) in vec4 p;layout(location=1) in vec2 uv;out vec2 v;out vec2 s;void main(){gl_Position=p;v=uv;}`
const MANF = `#version 300 es
precision highp float;in vec2 v;uniform sampler2D im;uniform vec3 tint;uniform float alpha,mode;uniform vec4 clipc;out vec4 o;
void main(){
  if(clipc.w>0.){vec2 g=(gl_FragCoord.xy-clipc.xy)/clipc.w;if(dot(g,g)>1.)discard;}
  if(mode>.5){float d=length(v*2.-1.);o=vec4(0,0,0,smoothstep(1.,.1,d)*alpha);return;}
  vec4 c=texture(im,v);if(c.a<.02)discard;vec3 k=c.rgb*tint;k=k*k*.55+k*.75;k=mix(k,.55+.42*(1.-exp(-(k-.55)/.42)),step(.55,k));o=vec4(pow(max(k,0.),vec3(.8)),c.a*alpha);
}`
let room, man, quad, mainVAO, manVAO
const U = {}, M = {}, T = {}, SIZE = {}
function program(v, f, to, names) {
  const p = gl.createProgram()
  for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
    const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h)
    if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h))
    gl.attachShader(p, h)
  }
  gl.linkProgram(p); for (const n of names) to[n] = gl.getUniformLocation(p, n)
  return p
}
function startGL() {
  room = program('#version 300 es\nlayout(location=0) in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}', ROOM, U, ['wall', 'windows', 'floorT', 'org', 'size', 'cam', 'yaw', 'flip', 'pitch', 'roll', 'tv', 'T', 'lamp', 'endZ', 'begZ', 'red', 'ring', 'px', 'glow', 'blur'])
  man = program(MANV, MANF, M, ['im', 'tint', 'alpha', 'mode', 'clipc'])
  mainVAO = gl.createVertexArray(); gl.bindVertexArray(mainVAO)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  manVAO = gl.createVertexArray(); gl.bindVertexArray(manVAO)
  quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, 96, gl.DYNAMIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0)
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16)
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
}
function texture(n, src, tile) {
  const t = T[n] = gl.createTexture(); SIZE[n] = src.width / src.height
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, n === 'floorT' ? gl.CLAMP_TO_EDGE : tile ? gl.REPEAT : gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, n === 'floorT' ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE)
}
const PEOPLE = ['g_back', 'g_look', 'g_run', 'g_shock', 'a_run', 'a_stop', 'b_run', 'b_stop', 'c_run', 'c_stop', 'bench', 'bucket', 'dog', 'tiffin', 'cow']
const pics = {}
const fetchPic = n => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(pics[n] = i); i.onerror = no; i.src = `img/${n}.webp` })
function paperTag() {
  const c = document.createElement('canvas'); c.width = 320; c.height = 190; const g = c.getContext('2d')
  g.translate(160, 100); g.rotate(-.06); g.fillStyle = '#efe3c0'; g.fillRect(-140, -70, 280, 140); g.fillStyle = '#c4161c'; g.font = '92px Modak, Kalam'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NALLA', 0, 8)
  g.fillStyle = '#d9cc9acc'; g.fillRect(-36, -84, 72, 26); return c
}
function upload() { texture('wall', pics.wall, true); texture('windows', pics.windows, true); texture('floorT', pics.floor, true); for (const n of PEOPLE) texture(n, pics[n]); texture('note', paperTag()) }
canvas.addEventListener('webglcontextlost', e => e.preventDefault())
canvas.addEventListener('webglcontextrestored', () => { startGL(); upload() })

const frac = v => v - Math.floor(v)
const hs = n => frac(Math.sin(n * 127.1) * 43758.5453)
const tube = k => { const h = hs(k); return h < .14 ? .1 : h < .3 ? .55 + .45 * (frac(Math.sin(Math.floor(clock % 500 * 13) + k * 7) * 91.7) >= .25) : 1 }
function lit(x, y, z) {      // the same lamps as in the shader, so the people belong to the room
  const k = Math.floor(z / 5); let s = 0
  for (let i = -1; i < 2; i++) { const c = (k + i) * 5 + 2.5, dz = clamp(z, c - .6, c + .6) - z, dy = 3.2 - y; s += tube(k + i) * 2.6 / (.7 + x * x + dy * dy + dz * dz) }
  s *= G.lamp; const a = 1.2 + x * .5
  s *= 1.5; return [.93 * s + .06 * a, s + .1 * a, .86 * s + .16 * a]
}

/* ------------------------------------------------ the world */
const G = { mode: 'title', level: 1, lives: 3, lamp: 1, red: 0, shake: 0, glow: 0, yaw: 0, spin: 0, endZ: 34, begZ: -9, hold: false, lock: true, mirror: false }
const me = { x: 0, z: 0, v: 0, want: 0, step: 0, stun: 0 }
const ghost = { x: .1, z: 24, s: 'g_back', h: 1.8, t: 2, mode: 'back', gap: 7, show: true, hop: 0, tag: true }
let rivals = [], things = []
let clock = 0, speed = 1, last = 0, detail = 1, slow = 0
const waiting = []
const wait = s => new Promise(ok => waiting.push([clock + s, ok]))

function size() { const k = Math.min(devicePixelRatio || 1, 1.5) * detail; canvas.width = Math.round(innerWidth * k); canvas.height = Math.round(innerHeight * k); document.body.style.setProperty('--m', mirrorSize() + 'px') }
const mirrorSize = () => Math.round(clamp(Math.min(innerWidth * .36, innerHeight * .3), 96, 190))
addEventListener('resize', size)

function draw() {
  const W = canvas.width, H = canvas.height
  gl.viewport(0, 0, W, H)
  scene(0, 0, W, H, { yaw: G.yaw, flip: 1, tv: clamp(.56 / (W / H), .58, .95), ring: 0 })
  if (G.mirror) {
    const k = W / innerWidth, m = $('mirror').getBoundingClientRect(), r = m.width * k
    scene(m.left * k, H - m.bottom * k, r, r, { yaw: Math.PI, flip: -1, tv: .42, ring: 1 })
    gl.viewport(0, 0, W, H)
  }
}
function scene(ox, oy, w, h, o) {
  const run = still ? 0 : clamp(me.v / 3, 0, 1.6), sh = still ? 0 : G.shake
  const cam = [me.x + Math.sin(me.step * .5) * .035 * run, 1.5 + Math.abs(Math.sin(me.step * .5)) * .05 * run + (Math.random() - .5) * sh * .12, me.z]
  const pitch = (o.ring ? -.06 : (w < h ? -.1 : -.05)) + (Math.random() - .5) * sh * .06, roll = o.ring ? 0 : Math.sin(me.step * .5) * .009 * run + (me.want - me.x) * -.03 + (Math.random() - .5) * sh * .05
  gl.viewport(ox, oy, w, h); gl.disable(gl.BLEND); gl.useProgram(room); gl.bindVertexArray(mainVAO)
  ;['wall', 'windows', 'floorT'].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[n]); gl.uniform1i(U[n], i) })
  gl.uniform2f(U.org, ox, oy); gl.uniform2f(U.size, w, h); gl.uniform3f(U.cam, ...cam)
  const set = { yaw: o.yaw, flip: o.flip, pitch, roll, tv: o.tv, T: clock % 500, lamp: G.lamp, endZ: G.endZ, begZ: me.z - 26 < G.begZ ? G.begZ : me.z - 26, red: G.red, ring: o.ring, px: 2 * o.tv / h, glow: G.glow, blur: o.ring ? 0 : G.spin }
  for (const k in set) gl.uniform1f(U[k], set[k])
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  // people and things, far ones first
  gl.enable(gl.BLEND); gl.useProgram(man); gl.bindVertexArray(manVAO); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(M.im, 0)
  gl.uniform4f(M.clipc, ox + w / 2, oy + h / 2, 0, o.ring ? w / 2 : 0)
  const cy = Math.cos(o.yaw), sy = Math.sin(o.yaw), cr = Math.cos(roll), sr = Math.sin(roll), asp = w / h
  const deep = p => (p.x - cam[0]) * sy + (p.z - cam[2]) * cy
  const list = []
  if (ghost.show) list.push(ghost)
  if (!o.ring) for (const r of rivals) if (r.show !== false) list.push(r)   // they have no front picture for the mirror
  for (const t of things) if (t.z > me.z - 7 && t.z < me.z + 40) list.push(t)
  list.sort((a, b) => deep(b) - deep(a))
  const put = (pts, uv) => {        // four corners in the world
    const a = new Float32Array(24)
    for (let i = 0; i < 4; i++) {
      const dx = pts[i][0] - cam[0], dy = pts[i][1] - cam[1], dz = pts[i][2] - cam[2]
      const x = dx * cy - dz * sy, z = Math.max(.05, dx * sy + dz * cy)
      let u = x, v = dy - pitch * z
      const ru = cr * u + sr * v, rv = -sr * u + cr * v      // undo the head tilt
      a.set([ru / (o.tv * asp) * o.flip, rv / o.tv, 0, z, uv[i][0], uv[i][1]], i * 6)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferSubData(gl.ARRAY_BUFFER, 0, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  for (const p of list) {
    const d = deep(p); if (d < .3 || d > 45) continue
    const hh = p.h, ww = hh * SIZE[p.s] / 2, y = p.y || 0, rot = p.rot || 0, fog = Math.exp(-d * (p === ghost ? .018 : .036)), near = p === ghost ? 1 : clamp((d - .3) / .5, 0, 1)
    const L = lit(p.x, 1.2, p.z).map(v => v < .6 ? v : .6 + .3 * (1 - Math.exp((.6 - v) / .3))), red = G.red, k = 1.25 * fog * (p.bright || 1), a = (p.a ?? 1) * near
    const m = p.mirror ? 1 : 0, U4 = [[m, 1], [1 - m, 1], [m, 0], [1 - m, 0]]
    const spot = (u, v) => { const c = Math.cos(rot), s = Math.sin(rot), q = v - hh / 2; return [p.x + (u * c - q * s) * cy, y + hh / 2 + u * s + q * c, p.z - (u * c - q * s) * sy] }
    const s = ww * .95
    gl.uniform1f(M.mode, 1); gl.uniform1f(M.alpha, .62 * a * clamp(1 - y, 0, 1)); put([[p.x - s, .01, p.z - .28], [p.x + s, .01, p.z - .28], [p.x - s, .01, p.z + .28], [p.x + s, .01, p.z + .28]], [[0, 0], [1, 0], [0, 1], [1, 1]])
    gl.uniform1f(M.mode, 0); gl.bindTexture(gl.TEXTURE_2D, T[p.s])
    const tint = [L[0] * k * (1 + .7 * red), L[1] * k * (1 - .6 * red), L[2] * k * (1 - .65 * red)]
    gl.uniform3f(M.tint, ...tint)
    const c4 = [spot(-ww, 0), spot(ww, 0), spot(-ww, hh), spot(ww, hh)]
    if (d < 22 && y < .3) { gl.uniform1f(M.alpha, .2 * a); put(c4.map(v => [v[0], -v[1], v[2]]), U4) }
    gl.uniform1f(M.alpha, a); put(c4, U4)
    if (p === ghost && p.tag && p.s === 'g_back') {
      gl.bindTexture(gl.TEXTURE_2D, T.note); gl.uniform3f(M.tint, tint[0] * 1.15, tint[1] * 1.1, tint[2])
      put([spot(-.25, 1.02), spot(.25, 1.02), spot(-.25, 1.32), spot(.25, 1.32)], [[0, 1], [1, 1], [0, 0], [1, 0]])
    }
  }
}

/* ------------------------------------------------ sound */
const sound = {
  ctx: null, buf: {}, raw: {}, song: null,
  names: ['calm', 'chase', 'rain', 'thunder', 'boom', 'hit', 'rise', 'bell', 'scrape0', 'step0', 'step1', 'step2', 'tap0', 'aag', 'bhai', 'padhle', 'hain', 'waah', 'nalla', 'bc', 'maa'],
  fetch() { return Promise.all(this.names.map(n => fetch(`snd/${n}.mp3`).then(r => r.arrayBuffer()).then(b => this.raw[n] = b))) },
  async open() {
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); c.resume()
    const lim = c.createDynamicsCompressor(); Object.entries({ threshold: -9, knee: 4, ratio: 16, attack: .002, release: .16 }).forEach(([k, v]) => lim[k].value = v)
    this.out = c.createGain(); this.out.gain.value = .8; this.end = c.createGain(); this.end.gain.value = .84; this.out.connect(lim); lim.connect(this.end); this.end.connect(c.destination)
    const n = c.sampleRate * 1.8 | 0, ir = c.createBuffer(2, n, c.sampleRate)
    for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * .35; d[i] = lp * Math.pow(1 - i / n, 3) } }
    this.echo = c.createConvolver(); this.echo.buffer = ir; const wet = c.createGain(); wet.gain.value = .5; this.echo.connect(wet); wet.connect(this.out)
    this.duck = c.createGain(); this.duck.connect(this.out)
    await Promise.all(this.names.map(n => new Promise((ok, no) => c.decodeAudioData(this.raw[n].slice(0), b => ok(this.buf[n] = b), no))))
    this.rain = c.createGain(); this.rain.gain.value = 0; this.loop('rain', .2, 16.2).connect(this.rain); this.rain.connect(this.out); this.rainTo(.42)
  },
  loop(n, a, b) { const s = this.ctx.createBufferSource(); s.buffer = this.buf[n]; s.loop = true; s.loopStart = a; s.loopEnd = b; s.start(0, a); return s },
  play(n, { gain = 1, pan = 0, rate = 1, wet = .2, muffle = 0, at = 0 } = {}) {
    if (!this.buf[n]) return
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[n]; s.playbackRate.value = rate; g.gain.value = gain; let o = s
    if (muffle) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = muffle; o.connect(f); o = f }
    o.connect(g); o = g
    if (c.createStereoPanner && pan) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); o.connect(p); o = p }
    o.connect(this.out); if (wet) { const w = c.createGain(); w.gain.value = wet; o.connect(w); w.connect(this.echo) }
    s.start(c.currentTime + at)
  },
  // a shout pulls the music down so every word is heard
  meme(n, gain = 1) { this.play(n, { gain, wet: .12 }); if (this.duck) { const g = this.duck.gain, t = this.ctx.currentTime, d = this.buf[n].duration; g.cancelScheduledValues(t); g.setTargetAtTime(.32, t, .03); g.setTargetAtTime(1, t + d * .85, .12) } },
  music(n, gain = .5, fade = .15) {
    if (!this.duck || this.song?.n === n) return
    const c = this.ctx, t = c.currentTime
    if (this.song) { const o = this.song; o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, fade); o.s.stop(t + fade * 6); this.song = null }
    if (n) { const g = c.createGain(); g.gain.value = 0; const s = n === 'calm' ? this.loop(n, .2, .2 + 60 / 140 * 24) : this.loop(n, 0, this.buf[n].duration - .05); s.connect(g); g.connect(this.duck); g.gain.setTargetAtTime(gain, t, n === 'chase' ? .01 : .6); this.song = { n, s, g } }
  },
  rainTo(v) { if (this.rain) this.rain.gain.setTargetAtTime(v, this.ctx.currentTime, .4) }
}
document.addEventListener('visibilitychange', () => { G.hold = false; const c = sound.ctx; if (c) document.hidden ? c.suspend() : c.resume() })
const buzz = p => { try { navigator.vibrate?.(p) } catch {} }

/* ------------------------------------------------ words */
let wordsAt = 0
const say = (t, s = 2.2) => { $('words').textContent = t; wordsAt = clock + s }
function shout(t, s = 1.3) { const e = $('shout'); e.classList.remove('on'); void e.offsetWidth; e.textContent = t; $('words').textContent = ''; e.style.setProperty('--d', s + 's'); e.classList.add('on') }
const CHASE = ['PUTHRI: Mera tag de!', 'PUTHRI: Ruk ja, maarunga nahi!', 'Bhaag, warna attendance short!', 'Mummy bula rahi hai, jaldi!', 'PUTHRI: Homework dikha ke ja!', 'Peeche mat dekh bhai!', 'PUTHRI: Main tera senior hoon!', 'Itna toh exam se bhi nahi bhaaga!']
const BUMP = { cow: 'Gau mata ne notes kha liye', dog: 'Sorry Moti bhai', bucket: 'Pocha abhi lagaya tha!', tiffin: 'Tiffin gir gaya, mummy maaregi', bench: 'Last bench ka badla' }
const OUT = ['gaya kaam se', 'RIP. Attendance bhi short thi', 'ko Puthri ne dekh liya', 'hila aur mila']
const LATE = ['Ab le, tu hi hai asli NALLA', 'Tujhse na ho payega beta', 'Puthri ne tag wapas chipka diya. Tujhpe.', 'Ghar pe bata dena, late aaunga']

/* ------------------------------------------------ hands */
let grip = null
const down = e => { if (e.target.closest?.('button,input')) return; e.preventDefault(); grip = { x: e.clientX, want: me.want }; G.hold = true }
addEventListener('pointerdown', down, { passive: false })
addEventListener('pointermove', e => { if (grip && G.mode === 'run') me.want = clamp(grip.want + (e.clientX - grip.x) / Math.min(innerWidth, 560) * 5.2, -1.35, 1.35) })
for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { grip = null; G.hold = false })
addEventListener('contextmenu', e => e.preventDefault())
document.addEventListener('touchmove', e => e.preventDefault(), { passive: false })
const held = {}
addEventListener('keydown', e => {
  if (e.target === $('names')) { if (e.code === 'Enter' || e.code === 'NumpadEnter') $('names').blur(); return }
  held[e.code] = true
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { if (document.activeElement !== $('go') || $('card').hidden) { e.preventDefault(); G.hold = true } }
})
addEventListener('keyup', e => { held[e.code] = false; if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') G.hold = false })

/* ------------------------------------------------ part one: chupke se */
const setBlack = v => $('black').classList.toggle('on', v)
function lives() { $('lives').innerHTML = [1, 2, 3].map(i => `<img src="img/slipper.webp" alt="" class="${i > G.lives ? 'gone' : ''}">`).join('') }
function newSneak() {
  Object.assign(me, { x: 0, want: 0, z: 0, v: 0, stun: 0 })
  Object.assign(ghost, { x: .1, z: 23 + G.level, s: 'g_back', mode: 'back', t: 2.6, show: true, tag: true, y: 0, rot: 0, mirror: false, h: 1.8, bright: 1 })
  rivals = [['a', 'Chintu', -1.05, 3], ['b', 'Sharma ji ka beta', 1.12, 2.2], ['c', 'Pinky', -.62, 4.4]].map(([k, name, x, z]) => ({ k, name, x, z, s: k + '_stop', h: k === 'b' ? 1.84 : 1.68, v: 0, pace: rand(1.45, 2) + G.level * .09, wake: 0, out: 0, y: 0, rot: 0 }))
  things = []; Object.assign(G, { mode: 'sneak', endZ: ghost.z + 9, begZ: -9, yaw: 0, spin: 0, lamp: 1, red: 0, glow: 0, mirror: false, lock: false, warned: false, looks: 0 })
  $('mirror').hidden = true; $('tag').hidden = true; $('tag').className = ''; $('hud').hidden = false; $('far').textContent = 'Level ' + G.level; lives()
  sound.music('calm', .75); sound.rainTo(.42)
}
function sneak(dt) {
  const go = G.hold && !G.lock
  me.v += ((go ? 3.2 : 0) - me.v) * Math.min(1, dt * (go ? 5 : 16)); me.z += me.v * dt
  if (G.lock) return
  ghost.t -= dt
  if (ghost.mode === 'back') {
    ghost.rot = Math.sin(clock * 1.7) * .012
    if (ghost.t < .62 && !G.warned) { G.warned = true; ghost.rot = .05; sound.play('hain', { gain: .5, wet: .7, muffle: 3800 }); say('PUTHRI: Hain?', 1) }
    if (ghost.t <= 0) {
      G.warned = false
      if (G.level > 1 && Math.random() < .22) ghost.t = rand(1, 2)       // only scratching his ear
      else { ghost.mode = 'look'; ghost.s = 'g_look'; ghost.seen = 0; ghost.t = rand(1, 1.9); G.looks++; sound.play('scrape0', { gain: .3, wet: .6, muffle: 2600 }); G.lamp = .72 }
    }
  } else {
    ghost.seen += dt
    if (ghost.seen > .24 && me.v > .55) return caught()
    if (ghost.t <= 0) { ghost.mode = 'back'; ghost.s = 'g_back'; G.lamp = 1; ghost.t = rand(1.5, 3.3) - Math.min(.5, G.level * .07) }
  }
  for (const r of rivals) {
    if (r.out > 0) {          // seen: he flies
      r.out -= dt; r.y += 4.6 * dt; r.rot += 8 * dt * (r.x < 0 ? 1 : -1); r.z -= 5 * dt
      if (r.out <= 0) Object.assign(r, { y: 0, rot: 0, z: Math.max(me.z - 5, 0), out: 0, wake: clock + 2.5, a: 1 })
      continue
    }
    const looking = ghost.mode === 'look'
    if (looking && !r.judged) { r.judged = true; if (r.z > 5 && Math.random() < .2 + r.z / ghost.z * .16) { r.out = .9; r.s = r.k + '_stop'; sound.play('hit', { gain: .3, wet: .4, rate: 1.3 }); sound.play('bhai', { gain: .55, pan: r.x * .6, rate: r.k === 'c' ? 1.35 : 1.08, wet: .4 }); say(`${r.name} ${pick(OUT)}`, 1.8); continue } }
    if (!looking && r.judged) { r.judged = false; r.wake = clock + rand(.15, .7) }
    const run = !looking && clock > r.wake
    r.v += ((run ? r.pace : 0) - r.v) * Math.min(1, dt * 7); r.z += r.v * dt; stride(r, r.v, dt)
    if (r.z > ghost.z - .9) return rivalWins(r)
  }
  if (me.z > ghost.z - 1.3) snatch()
}
function stride(r, v, dt) {
  r.leg = (r.leg || 0) + v * dt
  if (v > .5) { r.s = r.k ? r.k + '_run' : r.s; r.mirror = r.leg * 1.15 % 1 > .5; r.y = Math.abs(Math.sin(r.leg * 1.15 * Math.PI * 2)) * .05 }
  else { r.y = 0; if (r.k) r.s = r.k + '_stop' }
}
async function caught() {
  G.lock = true; G.lives--; lives(); buzz([60, 40, 200]); sound.music(null, 0, .01)
  ghost.s = 'g_run'; ghost.bright = 1.5; sound.play('hit', { gain: .95 }); const from = ghost.z, t0 = clock
  while (clock - t0 < .42) { ghost.z = from + (me.z + .95 - from) * ((clock - t0) / .42) ** 2; stride(ghost, 9, .016); await wait(.001) }
  G.shake = 1; G.red = .5; ghost.z = me.z + .95; sound.meme('padhle', 1); shout('PICHWADE MEIN...!', 2.4)
  await wait(1.25); setBlack(true); await wait(.3)
  G.red = 0; ghost.y = 0; ghost.mirror = false; ghost.bright = 1
  if (G.lives <= 0) return over(pick(LATE))
  Object.assign(ghost, { z: 23 + G.level, s: 'g_back', mode: 'back', t: rand(2, 3) }); me.z = Math.max(0, me.z - 7); G.lamp = 1; G.warned = false
  setBlack(false); sound.music('calm', .75); say('Ek chappal gayi. Hila mat karo.', 2); G.lock = false
}
async function rivalWins(r) {
  G.lock = true; sound.music(null); ghost.s = 'g_shock'; r.s = r.k + '_stop'; sound.meme('hain', 1); shout('ए जा... ए जा!', 1.9); await wait(2)
  over(`${r.name} tag le gaya. Tu dekhta reh gaya.`)
}

/* ------------------------------------------------ part two: chheen le */
async function snatch() {
  G.lock = true; me.v = 0; G.mode = 'snatch'; sound.music(null, 0, .01); G.lamp = 1.15
  sound.play('tap0', { gain: 1, rate: .7 }); ghost.tag = false; const tag = $('tag'); tag.hidden = false; tag.className = ''; buzz(60)
  say('CHHEEN LIYA!', 1); await wait(.55)
  ghost.s = 'g_shock'; ghost.bright = 1.25; sound.meme('aag', 1.1); shout('आआआआह!', 2); G.shake = .7; G.red = .3; tag.className = 'kept'
  await wait(2); G.red = 0; sound.meme('maa', 1); say('PUTHRI: …mera tag?', 1.6); sound.play('rise', { gain: .55 })
  await wait(1.75)
  ghost.s = 'g_run'; ghost.bright = 1.5; G.red = .6; G.shake = 1.1; sound.play('hit', { gain: 1 }); sound.play('boom', { gain: .7 }); ghost.z = me.z + 1.05; buzz([200, 50, 200])
  await wait(.6)
  const t0 = clock; while (clock - t0 < .34) { const k = (clock - t0) / .34; G.yaw = k * k * (3 - 2 * k) * Math.PI; G.spin = still ? 0 : Math.sin(k * Math.PI) * .55; await wait(.001) }
  newRun()
}

/* ------------------------------------------------ part three: bhaag */
function newRun() {
  const len = 105 + G.level * 14
  Object.assign(me, { x: 0, want: 0, z: 0, v: 5, stun: 0 }); grip = null
  Object.assign(ghost, { gap: 5.6, z: -5.6, x: 0, s: 'g_run', bright: 1.35, y: 0, tag: false })
  Object.assign(G, { mode: 'run', yaw: 0, spin: 0, red: 0, lamp: 1, glow: 1, endZ: len, begZ: -30, mirror: true, lock: false, next: clock + 3.2 })
  $('mirror').hidden = false; things = []
  const W = { bench: [.92, .62], bucket: [1, .3], dog: [.42, .46], tiffin: [1.35, .26], cow: [1.45, .68] }
  let z = 17, was = ''
  while (z < len - 9) {
    let n; do n = pick(['bench', 'bucket', 'dog', 'tiffin', 'cow']); while (n === was); was = n
    const side = pick([-1, 0, 1]) * (n === 'cow' ? .85 : 1.1); things.push({ s: n, x: side, z, h: W[n][0], wide: W[n][1], mirror: n === 'cow' && side > 0 })
    if (G.level > 1 && Math.random() < .3 && n !== 'cow' && side) things.push({ s: 'bucket', x: -side, z: z + .4, h: 1, wide: .3 })
    z += Math.max(5.6, rand(7.4, 10) - G.level * .35)
  }
  rivals.forEach((r, i) => Object.assign(r, { x: [-1.2, 1.2, .5][i], z: 3.5 + i * 1.6, out: 0, y: 0, rot: 0, a: 1, show: true, pace: 4.3 + i * .45, fell: false }))
  sound.music('chase', .62); sound.meme('bc', 1); shout('BHAAAAG B*******D!', 1.6); say(matchMedia('(pointer:coarse)').matches ? 'Ungli left right ghisak' : 'Arrow keys ya mouse drag', 2.6)
}
function run(dt) {
  if (G.lock) return
  const key = (held.ArrowRight || held.KeyD ? 1 : 0) - (held.ArrowLeft || held.KeyA ? 1 : 0)
  if (key) me.want = clamp(me.want + key * 4.4 * dt, -1.35, 1.35)
  const top = 6.5 + G.level * .35
  me.stun = Math.max(0, me.stun - dt); me.v += ((me.stun ? 2.4 : top) - me.v) * Math.min(1, dt * 6); me.z += me.v * dt; me.x += (me.want - me.x) * Math.min(1, dt * 10)
  ghost.gap = Math.min(6.4, ghost.gap + dt * (me.stun ? -2.9 : .16)); ghost.z = me.z - ghost.gap; ghost.x += (me.x * .7 - ghost.x) * dt * 2; stride(ghost, 5, dt); ghost.rot = Math.sin(clock * 9) * .05
  for (const t of things) {
    if (t.hit || t.z > me.z + .55) continue
    if (t.z < me.z - .1) { if (!t.passed) { t.passed = true; if (Math.abs(t.x - me.x) < t.wide + .42) say('Bach gaya!', .8) } continue }
    if (Math.abs(t.x - me.x) < t.wide + .16) {
      t.hit = true; me.stun = .62; ghost.gap -= .5; G.shake = .8; G.red = .35; buzz(90); sound.play('hit', { gain: .5, rate: 1.25 }); sound.meme('bhai', .95); shout('भोसडीके!', .95); say(BUMP[t.s], 1.6)
    }
  }
  for (const r of rivals) {
    if (r.show === false) continue
    if (r.fell) { r.y += 4 * dt; r.rot += 9 * dt; if (r.y > 2.4) r.show = false; continue }
    r.z += r.pace * dt; stride(r, r.pace, dt)
    if (r.z < ghost.z + .3) { r.fell = true; sound.play('bhai', { gain: .35, muffle: 2400, rate: 1.2 }); say(`${r.name} pakda gaya. Tu bhaag!`, 1.5) }
  }
  $('far').textContent = `Ghar ${Math.max(0, Math.ceil(G.endZ - me.z))} m`
  if (clock > G.next) { G.next = clock + rand(3.4, 5); if (clock > wordsAt) say(pick(CHASE), 2) }
  if (ghost.gap < .95) return pakda()
  if (G.endZ - me.z < 9) me.want *= Math.exp(-dt * 3)          // the lit door pulls you to the middle
  if (me.z > G.endZ - 2.6) return home()
}
async function pakda() {
  G.lock = true; G.mode = 'end'; me.v = 0; $('shout').classList.remove('on'); $('words').textContent = ''; sound.music(null, 0, .01); G.mirror = false; $('mirror').hidden = true
  const t0 = clock; while (clock - t0 < .24) { G.yaw = (clock - t0) / .24 * Math.PI; G.spin = still ? 0 : .5; await wait(.001) }
  G.yaw = Math.PI; G.spin = 0; ghost.z = me.z - .95; ghost.x = me.x; ghost.y = 0; ghost.rot = 0; ghost.bright = 1.7; G.red = .55; G.shake = 1.2; sound.play('hit', { gain: 1 }); sound.play('boom', { gain: .6 }); buzz([250, 60, 250])
  await wait(.75); $('tag').className = 'stuck'; sound.meme('nalla', 1.1); await wait(1.4)
  setBlack(true); await wait(.3); over(pick(LATE), true)
}
async function home() {
  G.lock = true; G.mode = 'end'; me.v = 0; me.x = me.want = 0; sound.music(null, 0, .05); G.mirror = false; $('mirror').hidden = true; G.glow = 1.3
  sound.play('bell', { gain: .6 }); sound.meme('waah', 1.1); shout('BAAP HOTE HAIN!', 2); say('Rishte mein hum tumhare...', 2); await wait(2.2)
  setBlack(true); await wait(.3)
  const best = Math.max(G.level, +(keep('best') || 0)); keep('best', best); G.level++
  card('MAUJ KAR DI', `Level ${G.level - 1} paar. Puthri ab ro raha hai.`, `Aur ${pick(['tez', 'gussa', 'sticky'])} Puthri aa raha hai level ${G.level} mein.`, 'Level ' + G.level)
}
function over(line, stuck) {
  const best = +(keep('best') || 0)
  $('tag').hidden = false; $('tag').className = 'stuck'; if (!stuck) sound.meme('nalla', 1)
  card('', line, `Tu level ${G.level} pe atka.` + (best ? ` Best: level ${best} paar.` : ''), 'Phir se'); G.lives = 3
}
function keep(n, v) { try { if (v === undefined) return localStorage.getItem('puthri-' + n); localStorage.setItem('puthri-' + n, v) } catch {} }

/* ------------------------------------------------ start */
function card(title, line, how, label) {
  partyLabel(); G.mode = 'card'; G.lock = true; G.hold = false; rivals = []; things = []; $('words').textContent = ''; $('hud').hidden = true
  Object.assign(G, { yaw: 0, spin: 0, red: 0, lamp: .8, glow: 0, mirror: false, endZ: 34, begZ: -9 }); Object.assign(me, { x: 0, want: 0, z: 0, v: 0 }); Object.assign(ghost, { x: .1, z: title ? 3.6 : 2.3, y: 0, rot: 0, s: title ? 'g_shock' : 'g_run', bright: 1.1, tag: true, show: true, mirror: false })
  if (title) $('tag').hidden = true
  $('title').textContent = title; $('title').className = 'small'; $('line').textContent = line; $('how').textContent = how; $('fine').hidden = true; $('go').textContent = label; $('card').hidden = false; setBlack(false); sound.music('calm', .5)
}
function begin() { $('card').hidden = true; $('go').blur(); if (G.mode === 'card' && $('tag').className === 'stuck') G.lives = 3; newSneak(); say(G.level === 1 ? 'Daba ke rakh… bhaag!' : 'Chup chaap jaa.', 2.4) }
async function tapped(start) {
  if ($('go').disabled) return
  if (!sound.ready) { $('go').disabled = $('party').disabled = true; sound.ready = sound.open().catch(e => console.error(e)); await sound.ready; $('go').disabled = $('party').disabled = false }
  start()
}
$('go').addEventListener('click', () => tapped(begin))
$('party').addEventListener('click', () => tapped(party))

/* ------------------------------------------------ pass the phone: friends in a circle, the song stops, the holder is it */
const names = () => $('names').value.split(/[,\n]/).map(n => n.trim().slice(0, 14)).filter(Boolean)
const partyLabel = again => $('party').textContent = names().length ? (again ? 'फिर से किसको?' : 'किसको? नाम निकालो') : again ? 'Phir pass karo' : 'Dosto ke saath: pass kar'
$('names').value = keep('names') || ''; partyLabel()
$('names').addEventListener('input', () => { keep('names', $('names').value); partyLabel() })
async function spin(list) {      // names fly past until the song stops
  for (let i = 0; G.mode === 'party'; i++) { $('pass').textContent = list[i % list.length]; sound.play('tap0', { gain: .35, rate: 1.5, wet: 0 }); await wait(.13) }
}
function party() {
  $('card').hidden = true; $('party').blur(); $('tag').hidden = true; $('tag').className = ''; $('hud').hidden = true; $('mirror').hidden = true; $('ball').hidden = false
  Object.assign(G, { mode: 'party', lock: true, yaw: 0, spin: 0, red: 0, lamp: .45, glow: 0, mirror: false, endZ: 34, begZ: -9, fuse: clock + rand(7, 20) })
  Object.assign(me, { x: 0, want: 0, z: 0, v: 0 }); ghost.show = false; rivals = []; things = []
  $('pass').textContent = 'PASS KAR!'
  const list = names()
  if (list.length) { G.fuse = clock + rand(3, 5.5); spin(list); say('किसको?', 6) } else say('Gol baith jao. Phone ghumao. Gaana ruka, khel khatam.', 5)
  sound.music('chase', .62); sound.rainTo(.15)
}
async function burst() {
  G.mode = 'burst'; $('ball').hidden = true; $('words').textContent = ''; sound.music(null, 0, .01)
  Object.assign(ghost, { x: 0, z: 1.15, y: 0, rot: 0, s: 'g_run', bright: 1.6, show: true, tag: false, mirror: false })
  G.lamp = 1; G.red = .6; G.shake = 1.3; sound.play('hit', { gain: 1 }); sound.play('boom', { gain: .7 }); buzz([300, 80, 300])
  const list = names(), who = list.length ? pick(list) : ''
  await wait(.55); sound.meme('nalla', 1.15); shout(who ? `${who}, तू नल्ला है!` : 'ए तू नल्ला है!', 2.4); await wait(2.6)
  card(who || 'NALLA', who ? 'Aaj ka nalla tu hi hai.' : 'Phone jiske haath mein, wahi nalla.', 'Ek round chai teri taraf se.', 'Akele khelo'); partyLabel(true)
}

function frame(now) {
  requestAnimationFrame(frame)
  const real = Math.min(.05, (now - last) / 1000 || 0), late = (now - last) / 1000; last = now
  const dt = real * speed; clock += dt
  for (let i = waiting.length; i--;) if (clock >= waiting[i][0]) waiting.splice(i, 1)[0][1]()
  if (G.mode === 'sneak') sneak(dt); else if (G.mode === 'run') run(dt); else if (G.mode === 'party' && clock >= G.fuse) burst()
  const old = Math.floor(me.step / Math.PI / 2); me.step += me.v * dt * 4.2
  if (me.v > .8 && Math.floor(me.step / Math.PI / 2) !== old) sound.play('step' + (old % 3 + 3) % 3, { gain: G.mode === 'run' ? .3 : .22, rate: rand(1, 1.15), wet: .3 })
  G.shake *= Math.exp(-dt * 4.5); if (G.mode === 'run' && !G.lock) G.red = Math.max(0, G.red - dt * .8)
  $('danger').style.opacity = G.mode === 'run' ? clamp((3.6 - ghost.gap) / 2.6, 0, 1) : 0
  if (clock > wordsAt && $('words').textContent) $('words').textContent = ''
  draw()
  if (late > .034 && late < .5 && !document.hidden) { if (++slow > 30 && detail > .5) { detail *= .82; slow = 0; size() } } else slow = Math.max(0, slow - .4)
}
async function main() {
  if (!gl) throw Error('no webgl2')
  size(); startGL()
  await Promise.all([...PEOPLE, 'wall', 'windows', 'floor', 'slipper'].map(fetchPic).concat(sound.fetch(), document.fonts.load('40px Kalam'), Promise.race([document.fonts.load('90px Modak', 'NALLA पुथरी'), new Promise(r => setTimeout(r, 2500))])))
  upload(); Object.assign(ghost, { x: .1, z: 5.6, s: 'g_back' }); ghost.t = 1e9
  requestAnimationFrame(t => { last = t; frame(t) })
  $('go').disabled = $('party').disabled = false; $('go').textContent = 'Tag chheen le'
  for (let k = 0; ; k++) { await wait(k % 2 ? 1.6 : 3.2); if (G.mode === 'title') ghost.s = k % 2 ? 'g_back' : 'g_look' }   // he can feel you there
}
main().catch(e => { console.error(e); $('go').textContent = 'Nahi khula'; $('line').textContent = 'Net check kar aur phir khol.' })

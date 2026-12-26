(() => {
  const $ = s => document.querySelector(s), room = $('#room'), main = $('main'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, wide = matchMedia('(min-aspect-ratio: 1/1)');
  // what each touch gives: the photo, the words, a made-up price
  const GIVE = {
    wall: [['light', 'Closed cupboards, light under them.', 98000], ['reach', 'Shelves your mother can reach.', 62000], ['smoke', 'A chimney that takes the smoke.', 132000]],
    stone: [['light', 'White stone that wipes clean.', 46000], ['reach', 'Speckled stone. Crumbs vanish.', 41000], ['smoke', 'Dark stone, cool to the touch.', 52000]],
    doors: [['light', 'Flat doors. Nothing to catch.', 74000], ['reach', 'Drawers that come to you.', 108000], ['smoke', 'Black doors, quiet hinges.', 81000]] };
  const HINT = { p: { wall: [.24, .33], stone: [.62, .63], doors: [.42, .78] }, l: { wall: [.17, .27], stone: [.62, .63], doors: [.42, .8] } };
  const CUT = { p: { wall: [.155, .594], stone: [.594, .669], doors: [.669, .907] }, l: { wall: [0, .594], stone: [.594, .666], doors: [.666, .981] } };
  const at = { wall: -1, stone: -1, doors: -1 }, img = {}, busy = {}; let sum = 0, count;
  const side = () => wide.matches ? 'l' : 'p', url = n => `img/${n}-${side()}.webp`;
  const load = n => { const q = n + side(); if (!img[q]) { img[q] = new Image(); img[q].src = url(n); } return img[q]; };
  const parts = Object.fromEntries(Object.keys(GIVE).map(p => [p, $(`.part[data-p=${p}]`)]));

  function hint() { const p = Object.keys(at).find(q => at[q] < 0), r = $('.ring'); room.classList.toggle('hint', !!p); if (p) { const [x, y] = HINT[side()][p]; r.style.left = x * 100 + '%'; r.style.top = y * 100 + '%'; } }
  function money(to) { const a = sum, t0 = performance.now(), d = still ? 1 : 650; sum = to; cancelAnimationFrame(count); (function f(t) { const q = Math.max(0, Math.min(1, (t - t0) / d)), v = a + (to - a) * (1 - Math.pow(1 - q, 4)); $('#cost').textContent = '₹' + (q < 1 ? Math.round(v / 1000) * 1000 : to).toLocaleString('en-IN'); if (q < 1) count = requestAnimationFrame(f); })(t0); }
  function say(s) { const l = $('#line'); l.textContent = s; l.classList.remove('new'); void l.offsetWidth; l.classList.add('new'); }

  async function change(p, x, y) {
    if (busy[p]) return; busy[p] = true; at[p] = (at[p] + 1) % GIVE[p].length;
    const [n, words] = GIVE[p][at[p]], pic = load(n); say(words); money(Object.keys(at).reduce((s, q) => s + (at[q] < 0 ? 0 : GIVE[q][at[q]][2]), 0)); hint(); if (navigator.vibrate) navigator.vibrate(12);
    try { await pic.decode(); } catch { }
    const i = pic.cloneNode(); i.alt = ''; i.draggable = false; parts[p].append(i);
    const b = room.getBoundingClientRect(), R = Math.hypot(Math.max(x, b.width - x), Math.max(y, b.height - y)) + 20, c = r => `circle(${r}px at ${x}px ${y}px)`;
    const a = i.animate([{ clipPath: c(0) }, { clipPath: c(R * .28), offset: .3 }, { clipPath: c(R) }], { duration: still ? 1 : 950, easing: 'cubic-bezier(.3,.5,.3,1)', fill: 'forwards' });
    try { await a.finished; } catch { } i.style.clipPath = 'none'; a.cancel(); while (parts[p].firstChild !== i) parts[p].firstChild.remove(); busy[p] = false; finish();
  }
  function finish() {
    if (Object.values(at).some(v => v < 0)) return; const n = GIVE.wall[at.wall][0], d = $('#dawn'); d.style.clipPath = side() === 'p' ? 'polygon(0 0,100% 0,100% 15.5%,0 15.5%,0 90.7%,100% 90.7%,100% 100%,0 100%)' : 'inset(98.1% 0 0 0)';
    if (d.dataset.n !== n + side()) { d.src = url(n); d.dataset.n = n + side(); } main.classList.add('done'); document.body.classList.add('done'); $('h1').textContent = 'Nothing left to hate.';
  }

  document.querySelectorAll('.spot').forEach(s => s.addEventListener('click', e => { const b = room.getBoundingClientRect(), h = HINT[side()][s.dataset.p], real = e.clientX || e.clientY; change(s.dataset.p, real ? e.clientX - b.left : h[0] * b.width, real ? e.clientY - b.top : h[1] * b.height); }));
  const past = v => main.classList.toggle('past', v), H = $('#hold');
  H.addEventListener('pointerdown', e => { H.setPointerCapture(e.pointerId); past(true); }); for (const ev of ['pointerup', 'pointercancel', 'blur', 'keyup']) H.addEventListener(ev, () => past(false));
  H.addEventListener('keydown', ev => { if ([' ', 'Enter'].includes(ev.key)) past(true); }); H.addEventListener('contextmenu', e => e.preventDefault());

  async function picture() {                                                      // her own mix, as one photo
    const s = side(), base = load('before'); await base.decode(); const W = base.naturalWidth, h = base.naturalHeight, foot = Math.round(h * .1), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W; c.height = h + foot;
    const all = load(GIVE.wall[at.wall][0]); await all.decode(); g.drawImage(all, 0, 0); for (const p in CUT[s]) { const i = load(GIVE[p][at[p]][0]); await i.decode(); const [a, b] = CUT[s][p].map(v => Math.round(v * h)); g.drawImage(i, 0, a, W, b - a, 0, a, W, b - a); }
    g.fillStyle = '#1a1917'; g.fillRect(0, h, W, foot); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = `700 ${foot * .36}px Manrope,sans-serif`; g.fillText('Rough price ₹' + sum.toLocaleString('en-IN'), W * .04, h + foot / 2);
    return new File([await new Promise(r => c.toBlob(r, 'image/jpeg', .9))], 'my-kitchen.jpg', { type: 'image/jpeg' });
  }
  let ready = null; $('#send').addEventListener('pointerdown', () => { ready = picture(); });
  $('#send').addEventListener('click', async () => {
    const f = await (ready || picture()); ready = null;
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: 'This could be our kitchen. What do you think?' }); return; } } catch (err) { if (err.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say('Picture saved. Send it to them.');
  });
  $('#shop').onclick = () => $('#sheet').showModal();

  function start() { $('#old').src = url('before'); for (const p in parts) { parts[p].replaceChildren(); if (at[p] >= 0) { const i = new Image(); i.src = url(GIVE[p][at[p]][0]); i.style.clipPath = 'none'; parts[p].append(i); } } finish(); hint(); }
  const rest = () => ['light', 'reach', 'smoke'].forEach(load);
  wide.addEventListener('change', () => { start(); rest(); }); start(); $('#line').textContent = 'Start with the shelves.'; $('#old').decode().then(rest, rest);
})();

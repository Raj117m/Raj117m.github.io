// HON Salon motion layer. Every animation in the app goes through these functions,
// and their looks live in css/motion.css. To swap in other animations, replace this file
// and motion.css but keep the same function names. Only transform, opacity and clip-path
// are animated, so nothing triggers layout work while scrolling.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => reduced.matches;

let seen;
// Fade and lift elements the first time they scroll into view.
export function reveal(root = document) {
  const items = root.querySelectorAll('[data-reveal]:not(.is-in)');
  if (calm() || !('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('is-in')); return; }
  seen ||= new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); }
  }, { rootMargin: '0px 0px -6% 0px' });
  items.forEach((el, i) => { el.style.setProperty('--i', i % 6); seen.observe(el); });
}

// Children of a freshly rendered list rise in one after another.
export function stagger(container) {
  if (!container || calm()) return;
  [...container.children].forEach((el, i) => el.style.setProperty('--i', Math.min(i, 12)));
  container.classList.remove('is-stagger'); void container.offsetWidth; container.classList.add('is-stagger');
}

// Count a number up (or down) to its new value.
export function count(el, to) {
  if (!el) return;
  const from = +el.dataset.value || 0; el.dataset.value = to;
  if (calm() || from === to) { el.textContent = to; return; }
  const t0 = performance.now(), dur = 650;
  const tick = now => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4);
    el.textContent = Math.round(from + (to - from) * e);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Small press feedback on the chosen element.
export function pop(el) { if (!el || calm()) return; el.classList.remove('is-pop'); void el.offsetWidth; el.classList.add('is-pop'); }

// Bottom sheet in and out. Resolves when the closing animation ends.
export function sheetIn(shade) { shade.hidden = false; requestAnimationFrame(() => shade.classList.add('is-open')); }
export function sheetOut(shade) {
  return new Promise(done => {
    shade.classList.remove('is-open');
    if (calm()) { shade.hidden = true; return done(); }
    setTimeout(() => { shade.hidden = true; done(); }, 320);
  });
}

// Slow drift of the hero photo while scrolling (one rAF per frame at most, off when out of view).
export function heroDrift(hero) {
  if (!hero || calm()) return;
  let frame = 0;
  const paint = () => { frame = 0; const y = Math.min(window.scrollY, hero.offsetHeight); hero.style.setProperty('--drift', (y * 0.28).toFixed(1) + 'px'); hero.style.setProperty('--veil', (1 - Math.min(1, y / hero.offsetHeight * 1.3)).toFixed(3)); };
  addEventListener('scroll', () => { if (!frame && window.scrollY < hero.offsetHeight + 50) frame = requestAnimationFrame(paint); }, { passive: true });
}

// Bring a newly arrived row to the owner's attention.
export function flash(el) { if (!el || calm()) return; el.classList.add('is-new'); setTimeout(() => el.classList.remove('is-new'), 2400); }

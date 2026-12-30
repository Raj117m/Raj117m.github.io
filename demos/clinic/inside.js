document.getElementById('list').append(...window.FEATURES.map(([title, items]) => {
  const s = document.createElement('section'), h = document.createElement('h2'), u = document.createElement('ul');
  h.textContent = title; u.append(...items.map(t => { const li = document.createElement('li'); li.textContent = t; return li; })); s.append(h, u); return s;
}));

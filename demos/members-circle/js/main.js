(function () {
  var main = document.getElementById('main');
  /* member.html and owner.html are the two links the client gets. Each opens only its own side. index.html shows everything. */
  var ONLY = { member: ['member', 'rewards', 'help'], owner: ['owner', 'help'] }[document.body.dataset.app];
  /* #member, #owner, #rewards, #help, #inside. A second part opens a tab: #owner/refills. */
  function show() {
    var parts = location.hash.slice(1).split('/'), name = ui.views[parts[0]] && (!ONLY || ONLY.indexOf(parts[0]) >= 0) ? parts[0] : ONLY ? ONLY[0] : 'rewards';
    document.querySelectorAll('.demo a').forEach(function (a) {
      if (a.getAttribute('href') === '#' + name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if(name !== 'help') ui.lastPage = parts[0]===name ? location.hash : '#' + name;
    document.body.dataset.view = name;
    try { main.replaceChildren(ui.views[name](parts[1], parts[2])); }
    catch (e) { console.error(e); ui.toast(e.message); }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { if (location.hash !== '#main' && main.firstChild) show(); });
  function redraw() {
    var y = window.scrollY;
    programme.apply(); show(); window.scrollTo(0, y);
  }
  mcSync.ready.then(function (allowed) {
    if (!allowed) { main.replaceChildren(ui.h('p', { class: 'soft', style: 'padding:40px 24px;text-align:center' }, 'Open the owner link you were given.')); return; }
    try { seed.base(); programme.apply(); programme.daily(); }
    catch (e) { ui.toast('This browser is blocking storage, so the demo cannot keep data.'); }
    show();
    mcSync.start(redraw);
  });
  /* Fetch the refill pictures once the first screen is up, so that tab opens at once. */
  window.addEventListener('load', function () {
    setTimeout(function () {
      ['shampoo', 'elixir'].forEach(function (s) { ['', '-empty'].forEach(function (x) { new Image().src = 'img/' + s + x + '.webp'; }); });
    }, 600);
  });
})();

(function () {
  var main = document.getElementById('main');
  /* #member, #owner, #rewards, #help, #inside. A second part opens a tab: #owner/refills. */
  function show() {
    var parts = location.hash.slice(1).split('/'), name = ui.views[parts[0]] ? parts[0] : 'member';
    document.querySelectorAll('.demo a').forEach(function (a) {
      if (a.getAttribute('href') === '#' + name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    document.body.dataset.view = name;
    try { main.replaceChildren(ui.views[name](parts[1], parts[2])); }
    catch (e) { console.error(e); ui.toast(e.message); }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { if (location.hash !== '#main') show(); });
  try { seed.base(); programme.apply(); programme.daily(); }
  catch (e) { ui.toast('This browser is blocking storage, so the demo cannot keep data.'); }
  show();
  /* Fetch the refill pictures once the first screen is up, so that tab opens at once. */
  window.addEventListener('load', function () {
    setTimeout(function () {
      ['shampoo', 'elixir'].forEach(function (s) { ['', '-empty'].forEach(function (x) { new Image().src = 'img/' + s + x + '.webp'; }); });
    }, 600);
  });
})();

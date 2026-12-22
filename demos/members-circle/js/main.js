(function () {
  var main = document.getElementById('main');
  function route() { var r = location.hash.slice(1); return ui.views[r] ? r : 'member'; }
  function render() {
    var r = route(), y = window.scrollY, focused = document.activeElement && document.activeElement.id;
    document.querySelectorAll('.roles a, .inside-btn').forEach(function (a) {
      if (a.getAttribute('href') === '#' + r) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    try { main.replaceChildren(ui.views[r](render)); }
    catch (e) { console.error(e); ui.toast(e.message); }
    window.scrollTo(0, y);
    if (focused && document.getElementById(focused)) document.getElementById(focused).focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', function () {
    if (location.hash === '#main') return;
    render(); window.scrollTo(0, 0);
  });

  /* Two taps instead of a popup: the first arms the button, the second acts. */
  var reset = document.getElementById('reset'), armed;
  reset.addEventListener('click', function () {
    if (!armed) {
      reset.firstChild.textContent = 'Tap again to reset';
      armed = setTimeout(function () { armed = 0; reset.firstChild.textContent = 'Reset demo'; }, 4000);
      return;
    }
    clearTimeout(armed);
    storageAdapter.reset();
    location.reload();
  });
  document.getElementById('bulk').addEventListener('click', function () {
    try {
      var n = seed.bulk();
      ui.toast(n ? ui.num(n) + ' fictional members added.' : 'The 2,500 test members are already here.');
      if (n) render();
    } catch (e) { ui.toast(e.message); }
  });

  try { seed.base(); }
  catch (e) { ui.toast('This browser is blocking storage, so the demo cannot keep data.'); }
  render();
})();

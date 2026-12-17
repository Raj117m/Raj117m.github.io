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

  try { seed.base(); }
  catch (e) { ui.toast('This browser is blocking storage, so the demo cannot keep data.'); }
  render();
})();

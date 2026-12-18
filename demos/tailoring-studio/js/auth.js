/* Demo sign-in. Runs only in this browser: it is NOT real security. A real version needs a backend. */
(function () {
  var TS = window.TS;
  var KEY = TS.PREFIX + 'session';
  var last = Date.now(), cb = null, lockedMsg = '';

  function read() {
    try {
      var raw = sessionStorage.getItem(KEY) || localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function write(s, remember) {
    try {
      sessionStorage.removeItem(KEY); localStorage.removeItem(KEY);
      if (s) (remember ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s));
    } catch (e) { /* private mode: session lives in memory only */ }
  }

  var A = (TS.auth = {});
  A.user = function () {
    var s = read();
    return s ? TS.store.person(s.userId) : null;
  };
  A.login = function (userId, pin, remember) {
    var p = TS.store.person(userId);
    if (!p || String(pin) !== String(p.pin)) return false;
    write({ userId: userId, remember: !!remember, at: Date.now() }, remember);
    last = Date.now(); lockedMsg = '';
    return true;
  };
  A.logout = function () { write(null); };
  A.lockedMessage = function () { var m = lockedMsg; lockedMsg = ''; return m; };
  A.onLock = function (f) { cb = f; };
  A.touch = function () { last = Date.now(); };

  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, A.touch, { passive: true });
  });
  setInterval(function () {
    if (!A.user()) return;
    var mins = Number(TS.store.config().lockMinutes) || 5;
    if (Date.now() - last > mins * 60000) {
      write(null);
      lockedMsg = 'Locked after ' + mins + ' minutes without use. Sign in again.';
      if (cb) cb();
    }
  }, 10000);
})();

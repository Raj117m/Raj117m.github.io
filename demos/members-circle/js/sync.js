/* Shared data for the Vercel copy. Where /api/book does not answer (GitHub Pages, a file),
   nothing here runs and the demo keeps its data in this browser. */
(function () {
  var db = window.storageAdapter, KEY = 'mc_owner_key';
  var given = new URLSearchParams(location.search).get('k');
  if (given) try { localStorage.setItem(KEY, given); } catch (e) { /* storage blocked */ }
  var key = given || '';
  if (!key) try { key = localStorage.getItem(KEY) || ''; } catch (e) { /* storage blocked */ }
  var live = false, seq = 0, queue = [], sending = null, empty = false;

  function call(method, path, body) {
    var headers = { 'content-type': 'application/json' };
    /* The customer page never sends the owner key, even on the owner's own phone. */
    if (document.body.dataset.app !== 'member' && key) headers['x-owner-key'] = key;
    return fetch('/api/book' + path, { method: method, headers: headers, cache: 'no-store', body: body && JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function send() {
    if (sending || !queue.length || !live) return sending || Promise.resolve();
    var rows = queue.slice(0, 2000);
    sending = call('POST', '', { rows: rows }).then(function () { queue.splice(0, rows.length); sending = null; return send(); },
      function (e) {
        sending = null;
        if (e.message === '403') { queue.splice(0, rows.length); return; }
        ui.toast('Not saved yet. Check the connection.');
      });
    return sending;
  }
  /* Large books arrive in pages. */
  function pull(had) {
    return call('GET', '?since=' + seq).then(function (r) {
      var changed = !!had, pending = {};
      queue.forEach(function (q) { pending[q[0] + '|' + q[1].id] = true; });
      r.rows.forEach(function (row) { if (!pending[row[0] + '|' + row[1].id] && db.apply(row[0], row[1])) changed = true; });
      seq = r.seq;
      return r.more ? pull(changed) : { changed: changed };
    });
  }
  function loop(redraw) {
    setTimeout(function () {
      var next = function () { loop(redraw); };
      if (document.hidden) return next();
      send().then(function () { return pull(); }).then(function (r) {
        var at = document.activeElement;
        /* Never redraw while someone is typing. */
        if (r.changed) db.dirty = true;
        if (db.dirty && !(at && /^(INPUT|SELECT|TEXTAREA)$/.test(at.tagName))) { db.dirty = false; redraw(); }
      }).then(next, next);
    }, 4000);
  }

  window.mcSync = {
    /* Resolves before the first screen: false when the owner page is opened without its key. */
    ready: location.protocol === 'file:' || /github\.io$/.test(location.hostname) ? Promise.resolve(true) :
      call('GET', '?since=0').then(function (first) {
        live = true;
        if (document.body.dataset.app === 'owner' && !first.owner) return false;
        db.reset();
        empty = !first.rows.length;
        return empty ? true : pull().then(function () { return true; });
      }).catch(function () { return true; }),
    /* After the first screen's data exists: fill an empty database once, then keep in step. */
    start: function (redraw) {
      if (!live) return;
      var listen = function () {
        db.onSave = function (table, records) { records.forEach(function (r) { queue.push([table, r]); }); send(); };
        loop(redraw);
      };
      if (!empty) return listen();
      var rows = [];
      db.tables().forEach(function (t) { db.list(t).forEach(function (r) { rows.push([t, r]); }); });
      call('POST', '', { rows: rows, seed: true }).then(function () { db.reset(); return pull(); }).then(function () { listen(); redraw(); })
        .catch(function () { ui.toast('Could not reach the database.'); });
    }
  };
  addEventListener('pagehide', function () { send(); });
})();

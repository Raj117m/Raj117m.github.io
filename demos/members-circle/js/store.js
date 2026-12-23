/* storageAdapter: the only module that touches localStorage. The live version swaps this file for a server API. */
(function (root) {
  var PREFIX = 'demo_v5_mc_', OLD = /^demo_v[1234]_mc_/;
  var cache = {};
  var B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  function ulid(now) {
    var t = now || Date.now(), time = '', rand = '';
    for (var i = 0; i < 10; i++) { time = B32[t % 32] + time; t = Math.floor(t / 32); }
    var bytes = new Uint8Array(16);
    root.crypto.getRandomValues(bytes);
    for (var j = 0; j < 16; j++) rand += B32[bytes[j] % 32];
    return time + rand;
  }
  function load(table) {
    if (!cache[table]) {
      var rows = [];
      try { rows = JSON.parse(root.localStorage.getItem(PREFIX + table)) || []; } catch (e) { rows = []; }
      var index = new Map();
      rows.forEach(function (r, i) { index.set(r.id, i); });
      cache[table] = { rows: rows, index: index };
    }
    return cache[table];
  }
  function save(table) {
    root.localStorage.setItem(PREFIX + table, JSON.stringify(cache[table].rows));
  }
  var storageAdapter = {
    list: function (table) { return load(table).rows.slice(); },
    get: function (table, id) {
      var t = load(table), i = t.index.get(id);
      return i === undefined ? null : t.rows[i];
    },
    query: function (table, test) { return load(table).rows.filter(test); },
    /* One record or an array. The ledger is append-only: an existing id is refused. */
    upsert: function (table, record) {
      var t = load(table), records = Array.isArray(record) ? record : [record];
      if (table === 'ledger' && records.some(function (r) { return r.id && t.index.has(r.id); })) {
        throw new Error('The ledger is append-only.');
      }
      records.forEach(function (r) {
        if (!r.id) r.id = ulid();
        if (table === 'ledger' && storageAdapter.ruleVersion > 1 && !r.rule) r.rule = storageAdapter.ruleVersion;
        var i = t.index.get(r.id);
        if (i === undefined) { t.index.set(r.id, t.rows.length); t.rows.push(r); }
        else t.rows[i] = r;
      });
      try { save(table); }
      catch (e) { delete cache[table]; throw new Error('Browser storage is full. Reset the demo and try again.'); }
      if (storageAdapter.onSave) storageAdapter.onSave(table, records);
      return record;
    },
    /* A record that arrived from the shared database. Says whether anything changed. */
    apply: function (table, r) {
      var t = load(table), i = t.index.get(r.id);
      if (i === undefined) { t.index.set(r.id, t.rows.length); t.rows.push(r); }
      else if (JSON.stringify(t.rows[i]) === JSON.stringify(r)) return false;
      else t.rows[i] = r;
      try { save(table); } catch (e) { /* storage full */ }
      return true;
    },
    tables: function () {
      return Object.keys(root.localStorage).filter(function (k) { return k.indexOf(PREFIX) === 0; }).map(function (k) { return k.slice(PREFIX.length); });
    },
    reset: function () {
      Object.keys(root.localStorage).filter(function (k) { return k.indexOf(PREFIX) === 0; })
        .forEach(function (k) { root.localStorage.removeItem(k); });
      cache = {};
    }
  };
  /* Earlier versions of this demo left their own keys behind. */
  try { Object.keys(root.localStorage).forEach(function (k) { if (OLD.test(k)) root.localStorage.removeItem(k); }); } catch (e) { /* storage blocked */ }
  root.ulid = ulid;
  root.storageAdapter = storageAdapter;
})(typeof window !== 'undefined' ? window : globalThis);

/* The only file that touches data. Swap this object for a real backend: every method
   already returns a Promise, so no screen has to change. */
(function () {
  'use strict';
  var PREFIX = 'demo_v1_';
  var memory = {};            // used when the browser blocks localStorage
  var cache = {};

  function readRaw(key) {
    try { return localStorage.getItem(key); } catch (e) { return memory[key] || null; }
  }
  function writeRaw(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { memory[key] = value; }
  }
  function table(name) {
    if (!cache[name]) {
      var rows = [];
      try { rows = JSON.parse(readRaw(PREFIX + name) || '[]'); } catch (e) { rows = []; }
      cache[name] = Array.isArray(rows) ? rows : [];
    }
    return cache[name];
  }
  function save(name) { writeRaw(PREFIX + name, JSON.stringify(cache[name])); }
  function copy(x) { return x === undefined || x === null ? null : JSON.parse(JSON.stringify(x)); }

  window.storageAdapter = {
    list: function (name) { return Promise.resolve(copy(table(name))); },
    get: function (name, id) {
      return Promise.resolve(copy(table(name).find(function (r) { return r.id === id; })));
    },
    /* where: {field: value, ...} */
    query: function (name, where) {
      var keys = Object.keys(where || {});
      return Promise.resolve(copy(table(name).filter(function (r) {
        return keys.every(function (k) { return r[k] === where[k]; });
      })));
    },
    upsert: function (name, row) {
      var rows = table(name);
      var i = rows.findIndex(function (r) { return r.id === row.id; });
      var next = Object.assign({}, i > -1 ? rows[i] : {}, row, { updated_at: new Date().toISOString() });
      if (i > -1) rows[i] = next; else rows.push(next);
      save(name);
      return Promise.resolve(copy(next));
    },
    /* demo only: seeding and reset */
    replaceAll: function (name, rows) { cache[name] = copy(rows) || []; save(name); return Promise.resolve(); },
    isEmpty: function () { return readRaw(PREFIX + 'students') === null; },
    forget: function () { cache = {}; },
    prefs: function (patch) {
      var p = {};
      try { p = JSON.parse(readRaw(PREFIX + 'prefs') || '{}'); } catch (e) { p = {}; }
      if (patch) { Object.assign(p, patch); writeRaw(PREFIX + 'prefs', JSON.stringify(p)); }
      return p;
    }
  };
})();

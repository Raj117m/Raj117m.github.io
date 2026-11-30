// ATOMZ show: offline cache. Caches this page, shops.js and every shop demo listed in shops.js.
var CACHE = "atomz-show-v1";
self.addEventListener("install", function (e) {
  e.waitUntil((async function () {
    var c = await caches.open(CACHE);
    var base = ["./", "index.html", "shops.js", "manifest.webmanifest", "icon.png"];
    var urls = base.slice();
    try {
      var t = await (await fetch("shops.js", { cache: "no-store" })).text();
      var re = /"slug":\s*"([^"]+)"/g, m;
      while ((m = re.exec(t))) urls.push("d/" + m[1] + "/", "d/" + m[1] + "/index.html");
    } catch (err) {}
    await Promise.all(urls.map(function (u) { return c.add(u).catch(function () {}); }));
    self.skipWaiting();
  })());
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (r) { if (r && r.ok) c.put(e.request, r.clone()); return r; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});

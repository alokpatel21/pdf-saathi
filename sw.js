// PDF Saathi service worker: caches the app so it opens fast and works offline.
// Change VERSION whenever you upload new files, so phones pick up the update.
var VERSION = "pdf-saathi-v3";
var CORE = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "pdf.min.js", "pdf.worker.min.js", "pdf-lib.min.js"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var save = function (res) {
    if (res && (res.ok || res.type === "opaque")) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
    return res;
  };
  // The page itself: try the network first so updates show up straight away. Offline falls back to the saved copy.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(save).catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (h) { return h || caches.match("index.html"); }); }));
    return;
  }
  // Everything else: saved copy first (fast), refreshed in the background.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(save).catch(function () { return hit; });
      return hit || net;
    })
  );
});

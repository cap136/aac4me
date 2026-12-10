/* Keeps each copy of Teacher Dash separate in the browser.
   All of cap136's sites share one web address (cap136.github.io), so without this,
   a copy such as teacher_dash-td01 would read and change the main dash's saved
   timers, settings and GitHub key in the same browser.
   The main site (teacher_dash) and local testing are left exactly as they were.
   Every copy keeps its own browser data, labeled with its repository name.
   Load this first, before any other script on the page. */
(function () {
  try {
    var seg = (location.pathname.split("/")[1] || "").toLowerCase();
    if (!/\.github\.io$/i.test(location.hostname) || !seg || seg === "teacher_dash") return;
    var P = seg + "::";
    var S = Storage.prototype;
    var get = S.getItem, set = S.setItem, rem = S.removeItem, key = S.key;
    var lenD = Object.getOwnPropertyDescriptor(S, "length");
    function own(st) {
      var a = [], n = lenD.get.call(st);
      for (var i = 0; i < n; i++) { var k = key.call(st, i); if (k && k.indexOf(P) === 0) a.push(k); }
      return a;
    }
    S.getItem = function (k) { return get.call(this, P + k); };
    S.setItem = function (k, v) { return set.call(this, P + k, v); };
    S.removeItem = function (k) { return rem.call(this, P + k); };
    S.key = function (i) { var a = own(this); return i >= 0 && i < a.length ? a[i].slice(P.length) : null; };
    S.clear = function () { var st = this; own(st).forEach(function (k) { rem.call(st, k); }); };
    Object.defineProperty(S, "length", { configurable: true, get: function () { return own(this).length; } });
    if (window.indexedDB) {
      var F = Object.getPrototypeOf(indexedDB), open = F.open, del = F.deleteDatabase;
      F.open = function (n, v) { return v === undefined ? open.call(this, P + n) : open.call(this, P + n, v); };
      F.deleteDatabase = function (n) { return del.call(this, P + n); };
    }
    window.TD_SCOPE = seg;
  } catch (e) {}
})();

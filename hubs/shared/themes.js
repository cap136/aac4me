/* =====================================================================
   🖼️ My themes: named sets of your own pictures.
   A theme's name, emoji and color are kept in this browser
   (localStorage "vs:themes"). Its pictures live in the Visuals Album
   (IndexedDB) in a folder named after the theme, tagged "theme:<id>",
   so they also show up in the picture picker's 📁 Album tab and move
   with the album's backup.
   ===================================================================== */
(function () {
  if (window.VSThemes) return;
  var KEY = "vs:themes";
  var me = (document.currentScript && document.currentScript.src) || "";
  function meta() { try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { return []; } }
  function setMeta(l) { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} }
  function folderOf(t) { return "🎨 " + (t.name || "Theme"); }
  function withAlbum(cb) {
    if (window.TDAlbum) return cb();
    var src = me.replace(/themes\.js(\?.*)?$/, "album.js");
    var x = document.querySelector("script[data-tdalbum]");
    if (!x) { x = document.createElement("script"); x.src = src; x.dataset.tdalbum = 1; document.head.appendChild(x); }
    x.addEventListener("load", function () { cb(); }); x.addEventListener("error", function () { cb(); });
  }
  /* every theme with its pictures: [{id,name,emoji,color,pics:[{id,name,src}]}] */
  function load() {
    var M = meta();
    if (!M.length) return Promise.resolve([]);
    return new Promise(function (res) {
      withAlbum(function () {
        if (!window.TDAlbum) return res(M.map(function (t) { return Object.assign({ pics: [] }, t); }));
        TDAlbum.all().then(function (list) {
          res(M.map(function (t) {
            var tag = "theme:" + t.id, pics = list.filter(function (r) { return (r.tags || []).indexOf(tag) >= 0; })
              .sort(function (a, b) { return (a.added || 0) - (b.added || 0); })
              .map(function (r) { return { id: r.id, name: r.name || "", src: r.sm || r.img }; });
            return Object.assign({}, t, { pics: pics });
          }));
        }).catch(function () { res([]); });
      });
    });
  }
  /* pictures drawn on a canvas: one Image per picture, loaded once */
  var cache = {};
  function img(src) { if (!src) return null; var i = cache[src]; if (!i) { i = cache[src] = new Image(); i.src = src; } return i.complete && i.naturalWidth ? i : null; }
  function isPic(s) { return /^(data:image|https?:|blob:)/.test(String(s || "")); }
  /* draw a picture or an emoji/letter centered at 0,0 with size s */
  function draw(c, e, s, font) {
    if (isPic(e)) { var i = img(e); if (i) { var k = s / Math.max(i.width, i.height); c.drawImage(i, -i.width * k / 2, -i.height * k / 2, i.width * k, i.height * k); } return; }
    c.font = font || (s + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(e, 0, 0);
  }
  function preload(srcs) { return Promise.all((srcs || []).filter(isPic).map(function (s) { return new Promise(function (r) { var i = cache[s] || (cache[s] = new Image()); if (i.complete && i.naturalWidth) return r(); i.onload = i.onerror = function () { r(); }; if (!i.src) i.src = s; setTimeout(r, 3000); }); })); }
  /* a picture or emoji for a button */
  function chip(e, px) { return isPic(e) ? '<img src="' + String(e).replace(/"/g, "&quot;") + '" alt="" style="width:' + (px || 22) + 'px;height:' + (px || 22) + 'px;object-fit:contain;vertical-align:middle">' : String(e == null ? "" : e).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  window.VSThemes = { meta: meta, preload: preload, chip: chip, setMeta: setMeta, load: load, folderOf: folderOf, withAlbum: withAlbum, img: img, isPic: isPic, draw: draw };
})();

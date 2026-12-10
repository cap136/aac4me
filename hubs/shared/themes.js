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
        if (!window.TDAlbum) return res(M.map(function (t) { return Object.assign({ pics: [] }, t, { videos: vidsOf(t) }); }));
        TDAlbum.all().then(function (list) {
          res(M.map(function (t) {
            var tag = "theme:" + t.id, pics = list.filter(function (r) { return (r.tags || []).indexOf(tag) >= 0; })
              .sort(function (a, b) { return (a.added || 0) - (b.added || 0); })
              .map(function (r) { return { id: r.id, name: r.name || "", src: r.sm || r.img }; });
            return Object.assign({}, t, { pics: pics, videos: vidsOf(t) });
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
  /* ---------- YouTube links kept with a theme: theme.videos = [{name,url}] ---------- */
  function ytId(u) { u = String(u || "").trim(); var m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|i\.ytimg\.com\/vi\/|img\.youtube\.com\/vi\/)([\w-]{11})/i.exec(u); return m ? m[1] : (/^[\w-]{11}$/.test(u) ? u : ""); }
  function thumb(u) { var id = ytId(u); return id ? "https://i.ytimg.com/vi/" + id + "/mqdefault.jpg" : ""; }
  /* a picture that stands for a video (its YouTube thumbnail) */
  function isVid(src) { return /^https:\/\/i\.ytimg\.com\/vi\/[\w-]{11}\//.test(String(src || "")); }
  function vidsOf(t) { return (t && Array.isArray(t.videos) ? t.videos : []).filter(function (v) { return v && ytId(v.url); }); }
  /* every theme video: [{name,url,theme,themeId}] */
  function videos() { var out = []; meta().forEach(function (t) { vidsOf(t).forEach(function (v) { out.push({ name: v.name || "", url: v.url, theme: t.name || "", themeId: t.id }); }); }); return out; }

  /* ---------- the floating video box: drag it by its bar, shrink it, close it ---------- */
  var PL = null;
  function plCss() {
    if (document.getElementById("vsPlCss")) return;
    var s = document.createElement("style"); s.id = "vsPlCss";
    s.textContent = ".vs-pl{position:fixed;right:16px;bottom:16px;width:min(480px,92vw);z-index:2147483000;background:#1d1626;border:2px solid #1d1626;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.35);overflow:hidden;font:800 13px Nunito,system-ui,sans-serif;color:#fff;touch-action:none}" +
      ".vs-pl .vs-plb{display:flex;align-items:center;gap:6px;padding:6px 8px;cursor:grab;user-select:none;-webkit-user-select:none}" +
      ".vs-pl .vs-plb b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
      ".vs-pl button{font:inherit;border:0;border-radius:9px;background:rgba(255,255,255,.16);color:#fff;padding:4px 9px;cursor:pointer}" +
      ".vs-pl .vs-plv{position:relative;aspect-ratio:16/9;background:#000}.vs-pl iframe{position:absolute;inset:0;width:100%;height:100%;border:0}" +
      ".vs-pl.small{width:220px}.vs-pl.mini .vs-plv{height:0;aspect-ratio:auto}" +
      "@media print{.vs-pl{display:none}}";
    document.head.appendChild(s);
  }
  function cmd(f) { try { PL && PL.fr.contentWindow.postMessage(JSON.stringify({ event: "command", func: f, args: [] }), "*"); } catch (e) {} }
  /* play(url, {name, loop, mute}) → {pause, resume, close} ; only one box at a time */
  function play(url, o) {
    o = o || {}; var id = ytId(url);
    if (!id) { try { if (url) window.open(url, "_blank", "noopener"); } catch (e) {} return null; }
    plCss(); close();
    var d = document.createElement("div"); d.className = "vs-pl"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Video");
    var p = "autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1" + (o.loop ? "&loop=1&playlist=" + id : "") + (o.mute ? "&mute=1" : "");
    var nm = String(o.name || "Video").replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
    d.innerHTML = '<div class="vs-plb"><b>' + nm + '</b><button type="button" data-pl="size" aria-label="Make the video smaller or bigger">Smaller</button><button type="button" data-pl="hide" aria-label="Hide or show the picture">Hide</button><button type="button" data-pl="x" aria-label="Close the video">Close</button></div>' +
      '<div class="vs-plv"><iframe src="https://www.youtube-nocookie.com/embed/' + id + "?" + p + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="' + nm + '"></iframe></div>';
    document.body.appendChild(d);
    PL = { el: d, fr: d.querySelector("iframe"), url: url, onClose: o.onClose };
    d.querySelector('[data-pl="x"]').onclick = function () { close(); };
    d.querySelector('[data-pl="size"]').onclick = function (e) { var s = d.classList.toggle("small"); e.target.textContent = s ? "Bigger" : "Smaller"; keepIn(); };
    d.querySelector('[data-pl="hide"]').onclick = function (e) { var s = d.classList.toggle("mini"); e.target.textContent = s ? "Show" : "Hide"; keepIn(); };
    /* drag by the bar */
    var bar = d.querySelector(".vs-plb"), dg = null;
    bar.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; var r = d.getBoundingClientRect(); dg = { dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId }; try { bar.setPointerCapture(e.pointerId); } catch (x) {} bar.style.cursor = "grabbing"; });
    bar.addEventListener("pointermove", function (e) { if (!dg || e.pointerId !== dg.id) return; d.style.left = (e.clientX - dg.dx) + "px"; d.style.top = (e.clientY - dg.dy) + "px"; d.style.right = "auto"; d.style.bottom = "auto"; keepIn(); });
    var up = function () { dg = null; bar.style.cursor = ""; }; bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", up);
    function keepIn() { if (d.style.left === "") return; var r = d.getBoundingClientRect(); d.style.left = Math.max(0, Math.min(innerWidth - r.width, r.left)) + "px"; d.style.top = Math.max(0, Math.min(innerHeight - 40, r.top)) + "px"; }
    return { pause: function () { cmd("pauseVideo"); }, resume: function () { cmd("playVideo"); }, close: close, url: url };
  }
  function close() { if (!PL) return; var c = PL.onClose; PL.el.remove(); PL = null; if (c) try { c(); } catch (e) {} }
  function playing() { return PL ? PL.url : ""; }
  /* a small "Theme video" menu: drops down a list of every theme video, plays the one tapped */
  function menu(btn, o) {
    o = o || {}; var old = document.getElementById("vsVm"); if (old) { old.remove(); return; }
    var L = videos(); plCss();
    var m = document.createElement("div"); m.id = "vsVm";
    var r = btn.getBoundingClientRect();
    m.style.cssText = "position:fixed;z-index:2147483001;left:" + Math.max(8, Math.min(innerWidth - 300, r.left)) + "px;top:" + (r.bottom + 6) + "px;width:290px;max-height:60vh;overflow:auto;background:#fff;border:2px solid #1d1626;border-radius:14px;box-shadow:0 6px 0 #1d1626;padding:8px;font:800 13px Nunito,system-ui,sans-serif;color:#1d1626";
    var e2 = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    m.innerHTML = L.length ? L.map(function (v, i) { return '<button type="button" data-vm="' + i + '" style="display:flex;gap:8px;align-items:center;width:100%;border:2px solid #e4dcef;border-radius:10px;background:#fff;padding:4px;margin-bottom:5px;text-align:left;font:inherit;cursor:pointer"><img src="' + thumb(v.url) + '" alt="" style="width:72px;height:40px;object-fit:cover;border-radius:6px"><span><b style="display:block">' + e2(v.name || "Video") + '</b><small style="color:#6b6478">' + e2(v.theme) + "</small></span></button>"; }).join("") + (playing() ? '<button type="button" data-vm="stop" style="width:100%;border:2px solid #1d1626;border-radius:10px;background:#ffcf3f;padding:6px;font:inherit;cursor:pointer">Stop the video</button>' : "")
      : '<div style="color:#6b6478;padding:6px">No theme videos yet. Add YouTube links to a theme in the My themes tab.</div>';
    document.body.appendChild(m);
    m.querySelectorAll("[data-vm]").forEach(function (b) { b.onclick = function () { m.remove(); if (b.dataset.vm === "stop") return close(); var v = L[+b.dataset.vm]; play(v.url, Object.assign({ name: v.name || v.theme }, o)); }; });
    setTimeout(function () { var off = function (e) { if (!m.contains(e.target) && e.target !== btn) { m.remove(); document.removeEventListener("pointerdown", off, true); } }; document.addEventListener("pointerdown", off, true); }, 0);
  }

  window.VSThemes = { meta: meta, preload: preload, chip: chip, setMeta: setMeta, load: load, folderOf: folderOf, withAlbum: withAlbum, img: img, isPic: isPic, draw: draw,
    ytId: ytId, thumb: thumb, isVid: isVid, vidsOf: vidsOf, videos: videos, play: play, close: close, playing: playing, menu: menu };
})();

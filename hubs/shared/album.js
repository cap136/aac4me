/* =====================================================================
   Visuals Album: one place for every picture you upload.
   Shared by Teacher Dash, My Home, Screens, Adapt and Adapt Studio.

   Pictures are kept in this browser (IndexedDB), which holds far more
   than the normal page storage. Each picture keeps a big copy for
   viewing and printing and a small copy for worksheets and schedules.
   Use "Download a backup" on the album page to move it to another device.

   ☁️ Google Drive: connect the album to your own "Visuals Album" Apps
   Script (album page → Keep in Google Drive) and every device and app
   shares one album. This browser keeps a copy, so it still works
   offline; changes sync in the background.
   Apps Script pages can set window.TD_ALBUM_REMOTE = {call(action, data)}
   to sync through their own server instead (their key stays private).
   ===================================================================== */
(function () {
  if (window.TDAlbum) return;
  var DB = "td-album", ST = "pics", FKEY = "td:albumFolders", db = null;
  function open() {
    if (db) return Promise.resolve(db);
    return new Promise(function (res, rej) {
      var r = indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(ST, { keyPath: "id" }); };
      r.onsuccess = function () { db = r.result; res(db); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function tx(mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(ST, mode), s = t.objectStore(ST), out = fn(s);
        t.oncomplete = function () { res(out && out.result !== undefined ? out.result : out); };
        t.onerror = function () { rej(t.error); };
      });
    });
  }
  function all() { return tx("readonly", function (s) { return s.getAll(); }).then(function (a) { return (a || []).sort(function (x, y) { return (y.added || 0) - (x.added || 0); }); }); }
  /* quiet = a change that came from Google Drive (don't send it back) */
  function put(rec, quiet) {
    if (!quiet) { var sg = sig(rec); if (rec._sig !== sg || !rec._cloud) { rec.updated = Date.now(); rec._dirty = 1; } }
    return tx("readwrite", function (s) { s.put(rec); }).then(function () { ping(); if (!quiet) pushSoon(); return rec; });
  }
  function del(id, quiet) {
    return tx("readwrite", function (s) { s.delete(id); }).then(function () {
      if (!quiet) { var q = jget(DKEY, []); q.push({ id: id, at: Date.now() }); jset(DKEY, q); pushSoon(); }
      ping();
    });
  }
  function get(id) { return tx("readonly", function (s) { return s.get(id); }); }
  var subs = [];
  function ping() { subs.forEach(function (f) { try { f(); } catch (e) {} }); try { localStorage.setItem("td:albumPing", String(Date.now())); } catch (e) {} }
  function onChange(f) { subs.push(f); }

  function folders() { try { return JSON.parse(localStorage.getItem(FKEY) || "null") || ["Schedules", "Students' things", "Classroom", "Food", "Activities", "Rewards"]; } catch (e) { return []; } }
  function setFolders(a) { try { localStorage.setItem(FKEY, JSON.stringify(a)); } catch (e) {} jset(FDIRTY, 1); ping(); pushSoon(); }

  /* ---------- ☁️ Google Drive sync ---------- */
  var CKEY = "td:albumCloud", DKEY = "td:albumDelQ", FDIRTY = "td:albumFoldersDirty", LKEY = "td:albumLastSync";
  function jget(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function sig(r) { return JSON.stringify([r.name || "", r.folder || "", (r.tags || []).join("|"), r.key || ""]); }
  /* A connect link (album page #album=...) saves the cloud settings on this device. */
  try {
    var hm = /[#&]album=([^&]+)/.exec(location.hash || "");
    if (hm) { var cfg = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(hm[1]))))); if (cfg && cfg.url && cfg.key) jset(CKEY, { url: cfg.url, key: cfg.key }); history.replaceState(null, "", location.href.replace(/[#&]album=[^&]+/, "")); }
  } catch (e) {}
  function remote() {
    if (window.TD_ALBUM_REMOTE && window.TD_ALBUM_REMOTE.call) return window.TD_ALBUM_REMOTE;
    var c = jget(CKEY, null);
    if (!c || !c.url || !c.key) return null;
    return { call: function (a, data) {
      var body = Object.assign({ key: c.key, a: a }, data || {});
      return fetch(c.url, { method: "POST", body: JSON.stringify(body) }).then(function (r) { return r.json(); });
    } };
  }
  var state = { busy: false, msg: "", err: "", last: jget(LKEY, 0) }, pt = 0;
  function status(m, err) { state.msg = m || ""; state.err = err || ""; subs.forEach(function (f) { try { f("sync"); } catch (e) {} }); }
  function pushSoon() { if (!remote()) return; clearTimeout(pt); pt = setTimeout(function () { sync(); }, 1500); }
  function call(a, d) {
    var r = remote(); if (!r) return Promise.reject(new Error("not connected"));
    return r.call(a, d).then(function (j) { if (!j || !j.ok) throw new Error((j && j.error) || "No answer from the album"); return j; });
  }
  function clean(rec) { var o = {}; Object.keys(rec).forEach(function (k) { if (k.charAt(0) !== "_" && k !== "used") o[k] = rec[k]; }); return o; }
  /* Send local changes, then bring in changes from other devices. */
  function sync() {
    if (!remote()) return Promise.resolve(false);
    if (state.busy) { pushSoon(); return Promise.resolve(false); }
    state.busy = true; status("Syncing with Google Drive…");
    var sent = 0, got = 0;
    var dq = jget(DKEY, []);
    var p = dq.reduce(function (pr, d) {
      return pr.then(function () { return call("del", { id: d.id, at: d.at }).then(function () { jset(DKEY, jget(DKEY, []).filter(function (x) { return x.id !== d.id; })); }); });
    }, Promise.resolve());
    if (jget(FDIRTY, 0)) p = p.then(function () { return call("folders", { folders: folders() }).then(function () { jset(FDIRTY, 0); }); });
    return p.then(function () { return call("list"); }).then(function (j) {
      var remoteMap = {}; (j.pics || []).forEach(function (x) { remoteMap[x.id] = x; });
      if (j.folders && j.folders.length && !jget(FDIRTY, 0)) {
        var fs = folders(); j.folders.forEach(function (f) { if (fs.indexOf(f) < 0) fs.push(f); });
        try { localStorage.setItem(FKEY, JSON.stringify(fs)); } catch (e) {}
      }
      return all().then(function (local) {
        var localMap = {}; local.forEach(function (x) { localMap[x.id] = x; });
        var jobs = [];
        /* 1. this device's new or changed pictures go up */
        local.forEach(function (x) {
          var r = remoteMap[x.id];
          if (r && r.deleted && !x._dirty) { jobs.push(function () { return del(x.id, true); }); return; }
          if (x._dirty || !r) jobs.push(function () {
            var send = clean(x); if (r && !r.deleted && r.key === x.key) { delete send.img; delete send.sm; }
            return call("put", { pic: send }).then(function () { x._dirty = 0; x._cloud = 1; x._sig = sig(x); sent++; return put(x, true); });
          });
        });
        /* 2. pictures added or changed on other devices come down */
        Object.keys(remoteMap).forEach(function (id) {
          var r = remoteMap[id], x = localMap[id];
          if (r.deleted) return;
          if (!x || (!x._dirty && (r.updated || 0) > (x.updated || 0))) jobs.push(function () {
            var meta = function (rec) { ["name", "folder", "tags", "from", "added", "updated", "w", "h", "key"].forEach(function (k) { if (r[k] != null) rec[k] = r[k]; }); rec._cloud = 1; rec._dirty = 0; rec._sig = sig(rec); return rec; };
            if (x && x.key === r.key && x.img) { got++; return put(meta(x), true); }
            return call("get", { id: id }).then(function (g) { var rec = meta(Object.assign(x || {}, { id: id, img: g.pic.img, sm: g.pic.sm })); got++; if (got % 5 === 0) status("Bringing pictures from Google Drive… " + got); return put(rec, true); });
          });
        });
        return jobs.reduce(function (pr, f) { return pr.then(f).catch(function (e) { if (/key|setup|not connected/i.test(e.message)) throw e; }); }, Promise.resolve());
      });
    }).then(function () {
      state.busy = false; state.last = Date.now(); jset(LKEY, state.last);
      status(sent || got ? "Synced: " + (sent ? sent + " sent" : "") + (sent && got ? ", " : "") + (got ? got + " brought in" : "") : "Up to date with Google Drive");
      return true;
    }).catch(function (e) {
      state.busy = false; status("", "Couldn't sync: " + (e && e.message || e) + ". Your pictures are still saved on this device.");
      return false;
    });
  }
  var cloud = {
    on: function () { return !!remote(); },
    own: function () { return !window.TD_ALBUM_REMOTE && !!jget(CKEY, null); },
    config: function () { return jget(CKEY, null); },
    connect: function (url, key) {
      jset(CKEY, { url: String(url || "").trim(), key: String(key || "").trim() });
      return call("ping").then(function (j) { return sync().then(function () { return j; }); }).catch(function (e) { localStorage.removeItem(CKEY); throw e; });
    },
    disconnect: function () { localStorage.removeItem(CKEY); status(""); },
    link: function (base) { var c = jget(CKEY, null); if (!c) return ""; return (base || location.href.split("#")[0]) + "#album=" + encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(c))))); },
    sync: sync,
    state: function () { return state; }
  };
  /* sync when the page opens, when it comes back into view, and every 2 minutes */
  setTimeout(function () { if (remote()) sync(); }, 800);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && remote() && Date.now() - state.last > 30000) sync(); });
  setInterval(function () { if (!document.hidden && remote()) sync(); }, 120000);

  /* make a picture smaller: max side in px, keeps see-through PNGs as PNG */
  function shrink(src, max, q) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () {
        var k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
        var g = c.getContext("2d"); g.drawImage(im, 0, 0, c.width, c.height);
        var alpha = /^data:image\/(png|webp|gif)/.test(src), u;
        if (alpha) { u = c.toDataURL("image/webp", q || .85); if (u.indexOf("data:image/webp") !== 0) u = c.toDataURL("image/png"); }
        else { var c2 = document.createElement("canvas"); c2.width = c.width; c2.height = c.height; var g2 = c2.getContext("2d"); g2.fillStyle = "#fff"; g2.fillRect(0, 0, c.width, c.height); g2.drawImage(c, 0, 0); u = c2.toDataURL("image/jpeg", q || .82); }
        res({ url: u, w: c.width, h: c.height });
      };
      im.onerror = rej; im.src = src;
    });
  }
  function readFile(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(f); }); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i += 7) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* add a picture: a File or a data: picture. Same picture twice is kept once. */
  function add(src, meta) {
    meta = meta || {};
    var p = (src instanceof Blob) ? readFile(src) : Promise.resolve(src);
    return p.then(function (data) {
      if (!/^data:image\//.test(data || "")) throw new Error("not a picture");
      return Promise.all([shrink(data, 1400, .82), shrink(data, 420, .82)]).then(function (r) {
        var key = hash(r[1].url);
        return all().then(function (list) {
          var dup = list.find(function (x) { return x.key === key; });
          if (dup) return dup;
          var name = meta.name || (src && src.name ? src.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ") : "");
          return put({ id: uid(), key: key, img: r[0].url, sm: r[1].url, w: r[0].w, h: r[0].h, name: name.trim(), folder: meta.folder || "", tags: meta.tags || [], from: meta.from || "", added: Date.now() });
        });
      });
    });
  }
  /* find pictures already uploaded in other parts of the site on this device */
  function gather() {
    var found = [], seen = {};
    function scan(text, from) {
      var re = /data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]{400,}/g, m;
      while ((m = re.exec(text))) { if (!seen[m[0]]) { seen[m[0]] = 1; found.push([m[0], from]); } }
    }
    var names = { "td:recentPics": "Picture picker", "td:notes": "Home notes", "td:cfg": "Teacher Dash settings" };
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i); if (/^td:album/.test(k)) continue;
      scan(localStorage.getItem(k) || "", names[k] || (/adapt/i.test(k) ? "Adapt" : /home/i.test(k) ? "My Home" : "This device"));
    }
    var added = 0;
    return found.reduce(function (p, f) { return p.then(function () { return all().then(function (before) { return add(f[0], { from: f[1] }).then(function (r) { if (!before.some(function (x) { return x.id === r.id; })) added++; }).catch(function () {}); }); }); }, Promise.resolve())
      .then(function () { return { found: found.length, added: added }; });
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  /* a small album browser for pickers: folders, search, tap to choose */
  var CSS = ".tdal{font-family:inherit}.tdal .tdal-f{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.tdal .tdal-f button{border:2px solid #1d1626;background:#fff;border-radius:99px;padding:3px 10px;font-weight:800;font-size:13px;cursor:pointer}" +
    ".tdal .tdal-f button[aria-pressed=true]{background:#ffcf3f}.tdal input[type=search]{width:100%;min-height:38px;border:2px solid #1d1626;border-radius:10px;padding:4px 10px;font:inherit}" +
    ".tdal .tdal-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-top:8px;max-height:46vh;overflow:auto}" +
    ".tdal .tdal-g button{border:2px solid #ddd;background:#fff;border-radius:10px;padding:4px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:700;color:#333}" +
    ".tdal .tdal-g button:hover{border-color:#5b3c88}.tdal .tdal-g img{width:80px;height:70px;object-fit:contain}.tdal .tdal-g span{max-width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".tdal .tdal-empty{color:#666;font-size:14px;padding:8px 0}";
  function mount(el, onPick, opts) {
    opts = opts || {};
    if (!document.getElementById("tdalCss")) { var s = document.createElement("style"); s.id = "tdalCss"; s.textContent = CSS; document.head.appendChild(s); }
    /* keep the picker's clicks inside it, so the page around it doesn't react to them */
    if (!el._tdalStop) { el._tdalStop = 1; el.addEventListener("click", function (e) { e.stopPropagation(); }); }
    var F = "", Q = String(opts.query || "").toLowerCase().trim(), auto = !!Q;
    function draw() {
      all().then(function (list) {
        var fs = folders(), used = {};
        list.forEach(function (x) { if (x.folder) used[x.folder] = 1; });
        Object.keys(used).forEach(function (f) { if (fs.indexOf(f) < 0) fs.push(f); });
        var show = list.filter(function (x) { return (!F || (F === "_none" ? !x.folder : x.folder === F)) && (!Q || ((x.name || "") + " " + (x.tags || []).join(" ") + " " + (x.folder || "")).toLowerCase().indexOf(Q) >= 0); });
        if (auto && !show.length) { auto = false; Q = ""; return draw(); }
        el.innerHTML = '<div class="tdal"><input type="search" placeholder="Search your album" value="' + esc(Q) + '">' +
          '<div class="tdal-f"><button data-f="" aria-pressed="' + (!F) + '">All (' + list.length + ')</button>' + fs.filter(function (f) { return list.some(function (x) { return x.folder === f; }); }).map(function (f) { return '<button data-f="' + esc(f) + '" aria-pressed="' + (F === f) + '">' + esc(f) + '</button>'; }).join("") + (list.some(function (x) { return !x.folder; }) ? '<button data-f="_none" aria-pressed="' + (F === "_none") + '">Not sorted</button>' : "") + '</div>' +
          (list.length ? '<div class="tdal-g">' + show.map(function (x) { return '<button data-id="' + x.id + '" title="' + esc(x.name || "") + '"><img src="' + x.sm + '" alt="" loading="lazy"><span>' + esc(x.name || "") + '</span></button>'; }).join("") + '</div>' + (show.length ? "" : '<div class="tdal-empty">Nothing matches.</div>')
            : '<div class="tdal-empty">Your album is empty. Pictures you upload are saved here, or open the Visuals Album to add many at once.</div>') +
          (remote() ? '<p class="tdal-empty">☁️ ' + esc(state.msg || "This album syncs with Google Drive.") + '</p>' : "") + (opts.link !== false ? '<p class="tdal-empty"><a href="' + albumUrl() + '" target="_blank" rel="noopener">📁 Open the Visuals Album to sort and add pictures ↗</a></p>' : "") + '</div>';
        var q = el.querySelector("input[type=search]"); q.oninput = function () { auto = false; Q = q.value.toLowerCase().trim(); var pos = q.selectionStart; draw(); setTimeout(function () { var n = el.querySelector("input[type=search]"); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 0); };
        el.querySelectorAll("[data-f]").forEach(function (b) { b.onclick = function () { F = b.dataset.f; draw(); }; });
        el.querySelectorAll("[data-id]").forEach(function (b) { b.onclick = function () { var x = list.find(function (y) { return y.id === b.dataset.id; }); if (x) { x.used = Date.now(); put(x); onPick(opts.big ? x.img : x.sm, x); } }; });
      });
    }
    draw();
    if (!el._tdalSub) { el._tdalSub = 1; onChange(function (why) { if (why !== "sync" && el.isConnected && !el.contains(document.activeElement)) draw(); }); }
  }
  var me = document.currentScript && document.currentScript.src;
  function albumUrl() { return me ? me.replace(/shared\/album\.js.*$/, "album/index.html") : "hubs/album/index.html"; }

  window.TDAlbum = { all: all, get: get, put: put, del: del, add: add, gather: gather, folders: folders, setFolders: setFolders, mount: mount, onChange: onChange, url: albumUrl, shrink: shrink, cloud: cloud };
})();

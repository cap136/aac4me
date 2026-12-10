/* =====================================================================
   Teacher Dash picture picker
   One picker for schedules, Screens and Home Notes.
   A "pic" is saved as plain text: an emoji (🍎), a web address to a
   picture, or a small photo you uploaded (kept on this device).

   Picture symbols come from ARASAAC (arasaac.org), free for
   non-commercial use. Author: Sergio Palao. Origin: ARASAAC.
   License: CC BY-NC-SA. Owner: Government of Aragón (Spain).
   ===================================================================== */
(function () {
  var EMOJI = {
    "School day": "🌅 🏫 🚌 🎒 👋 📅 ☀️ 🌙 🏠 🚗 🚶 🧥 🔔 ⏰ 🗓️ 📣",
    "Farm": "🧑‍🌾 🚜 🛖 🐔 🥚 🐐 🐄 🐖 🐴 🐑 🐝 🐱 🌱 🌾 🌿 🥕 🍅 🥬 🌽 🪣 🧺 🪏 🧤 🥾 💧",
    "Life skills": "🍳 🔪 🍽️ 🧽 🫧 🧺 🛏️ 🧹 🗑️ 🛒 💵 💳 📞 🕘 📋 🧴 🚿 🪥 👕 🧥",
    "Learning": "📖 📚 ✏️ 🖍️ ✂️ 🔢 ➕ 🔤 🧮 🔬 🌎 🎨 🎵 🎹 💻 📝 🧩 🗣️ 👂 👀",
    "Body and calm": "🧘 🫁 💧 🛝 ⚽ 🏃 🤸 🧸 🛋️ 🎧 🌈 😌 🤫 🙌 👐 🫧",
    "Food and care": "🍎 🥪 🍽️ 🥛 🍪 🧃 🚽 🧼 🪥 🧻 💊 🩹",
    "Feelings": "😀 🙂 😐 😢 😠 😨 😴 🥳 😕 🤔 ❤️ ⭐ 👍 👎 ✅ ❌",
    "Places and people": "🧑‍🏫 👩‍⚕️ 🗣️ 🏥 📚 🍴 🏀 🎭 🌳 🚪 👫 👪",
    "Fun": "🎮 🧱 🚂 🦖 🐶 🐱 🦄 🚀 🎈 🎁 🫧 🪀 🎲 📺 🎤 🎉"
  };
  if (window.VS && VS.pack && VS.pack() === "farm") {
    var sd = EMOJI["School day"]; delete EMOJI["School day"];
    EMOJI["The day"] = sd.replace("🏫", "🛖").replace("🚌", "🚐") + " ☕";
  }
  if (window.VS && VS.holiday && VS.holiday()) {
    var E2 = { "🎄 Holiday": "🎄 🎅 🤶 🦌 ⛄ 🎁 🍪 🕎 🕯️ 🧦 🔔 ⭐ ❄️ 🛷 🧣 🧤 ☕ 🍬 🎀 🎶 🌟 🏠 🥛 ✨" };
    for (var k in EMOJI) E2[k] = EMOJI[k]; EMOJI = E2;
  }
  var KEY = "td:recentPics";
  /* the Visuals Album (hubs/shared/album.js) is loaded next to this file */
  var ME = (document.currentScript && document.currentScript.src) || "";
  var ALBUM_SRC = ME.replace(/pics\.js(\?.*)?$/, "hubs/shared/album.js");
  function withAlbum(cb) {
    if (window.TDAlbum) return cb();
    var x = document.querySelector('script[data-tdalbum]');
    if (!x) { x = document.createElement("script"); x.src = ALBUM_SRC; x.dataset.tdalbum = 1; document.head.appendChild(x); }
    x.addEventListener("load", cb); x.addEventListener("error", function () { cb(true); });
  }
  if (ME) setTimeout(function () { withAlbum(function () {}); }, 0);
  function recent() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function remember(p) {
    if (!p || /^data:/.test(p)) return;
    var r = recent().filter(function (x) { return x !== p; }); r.unshift(p);
    try { localStorage.setItem(KEY, JSON.stringify(r.slice(0, 24))); } catch (e) {}
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isImg(p) { return /^(https?:|data:image)/i.test(p || ""); }

  /* Returns HTML for a pic. cls lets each page size it. */
  function html(p, cls, alt) {
    cls = cls || "tdpic";
    if (!p) return "";
    if (isImg(p)) return '<img class="' + cls + '" src="' + esc(p) + '" alt="' + esc(alt || "") + '" loading="lazy">';
    return '<span class="' + cls + ' tdpic-emoji" aria-hidden="true">' + esc(p) + "</span>";
  }

  var cache = {};
  function search(word) {
    word = String(word || "").trim().toLowerCase();
    if (!word) return Promise.resolve([]);
    if (cache[word]) return Promise.resolve(cache[word]);
    return fetch("https://api.arasaac.org/v1/pictograms/en/search/" + encodeURIComponent(word))
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (j) {
        var out = (j || []).slice(0, 30).map(function (x) {
          return { url: "https://static.arasaac.org/pictograms/" + x._id + "/" + x._id + "_300.png", name: (x.keywords && x.keywords[0] && x.keywords[0].keyword) || word };
        });
        cache[word] = out; return out;
      })
      .catch(function () { return []; });
  }
  /* Best single picture for an activity name, trying the whole name, then each word. */
  var SKIP = { and: 1, the: 1, time: 1, of: 1, to: 1, a: 1, with: 1, my: 1, our: 1, iep: 1, data: 1, up: 1 };
  function autoFind(name) {
    var clean = String(name || "").toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z\s-]/g, " ").trim();
    var tries = [clean].concat(clean.split(/\s+/).filter(function (w) { return w.length > 2 && !SKIP[w]; }));
    var i = 0;
    function next() {
      if (i >= tries.length) return Promise.resolve("");
      return search(tries[i++]).then(function (r) { return r.length ? r[0].url : next(); });
    }
    return next();
  }

  function shrink(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var s = 240, c = document.createElement("canvas"), k = Math.min(1, s / Math.max(im.width, im.height));
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL("image/jpeg", 0.8));
        };
        im.onerror = rej; im.src = fr.result;
      };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }

  var CSS = '.tdpk-back{position:fixed;inset:0;background:rgba(20,14,30,.55);z-index:10000;display:grid;place-items:center;padding:12px}' +
    '.tdpk{background:#fff;color:#1d1626;border:3px solid #1d1626;border-radius:18px;box-shadow:6px 6px 0 #1d1626;width:min(720px,100%);max-height:92vh;display:flex;flex-direction:column;font:600 15px/1.4 Nunito,system-ui,sans-serif}' +
    '.tdpk header{display:flex;gap:8px;align-items:center;padding:12px 14px;border-bottom:2px solid #eee}' +
    '.tdpk header b{font:600 20px Fredoka,Nunito,sans-serif;flex:1}' +
    '.tdpk .tabs{display:flex;gap:6px;padding:10px 14px 0;flex-wrap:wrap}' +
    '.tdpk .tabs button{border:2px solid #1d1626;background:#fff;border-radius:99px;padding:4px 12px;font:800 14px Nunito,sans-serif;min-height:36px;cursor:pointer}' +
    '.tdpk .tabs button[aria-pressed=true]{background:#ffcf3f}' +
    '.tdpk .body{padding:12px 14px;overflow:auto}' +
    '.tdpk input[type=text],.tdpk input[type=url]{width:100%;min-height:44px;border:2px solid #1d1626;border-radius:10px;padding:6px 10px;font:inherit}' +
    '.tdpk .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;margin-top:10px}' +
    '.tdpk .grid button{border:2px solid #e3dced;background:#fff;border-radius:12px;padding:6px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;font:700 12px Nunito,sans-serif;color:#5d5269;min-height:92px}' +
    '.tdpk .grid button:hover,.tdpk .grid button:focus-visible{border-color:#1d1626;outline:none}' +
    '.tdpk .grid img{width:64px;height:64px;object-fit:contain}' +
    '.tdpk .emo{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 10px}' +
    '.tdpk .emo button{font-size:30px;width:52px;height:52px;border:2px solid #e3dced;background:#fff;border-radius:10px;cursor:pointer}' +
    '.tdpk .emo button:hover{border-color:#1d1626}' +
    '.tdpk h4{margin:8px 0 2px;font:800 14px Nunito,sans-serif;color:#5d5269}' +
    '.tdpk .note{color:#5d5269;font-size:13px;margin:8px 0 0}' +
    '.tdpk .btn{border:3px solid #1d1626;background:#ff6b4a;color:#fff;border-radius:12px;padding:6px 14px;min-height:42px;font:900 15px Nunito,sans-serif;cursor:pointer}' +
    '.tdpk .btn.gh{background:#fff;color:#1d1626}' +
    '.tdpk .x{border:none;background:none;font-size:22px;cursor:pointer;min-width:40px;min-height:40px}' +
    '.tdpic{width:40px;height:40px;object-fit:contain;display:inline-grid;place-items:center;vertical-align:middle}' +
    '.tdpic-emoji{font-size:30px;line-height:1}';
  var styled = false;
  function addCss() { if (styled) return; styled = true; var s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }

  /* open({query, title, onPick(pic), allowNone}) */
  function open(opt) {
    opt = opt || {}; addCss();
    var back = document.createElement("div"); back.className = "tdpk-back";
    back.innerHTML = '<div class="tdpk" role="dialog" aria-modal="true" aria-label="Pick a picture">' +
      "<header><b>" + esc(opt.title || "Pick a picture") + '</b><button class="btn gh" data-none>No picture</button><button class="x" data-close aria-label="Close">✕</button></header>' +
      '<div class="tabs"><button data-tab="sym" aria-pressed="true">🔎 Picture symbols</button><button data-tab="emo" aria-pressed="false">😀 Emoji</button><button data-tab="album" aria-pressed="false">📁 My album</button><button data-tab="drive" aria-pressed="false">🗂️ Drive folder</button><button data-tab="mine" aria-pressed="false">📷 My photo</button><button data-tab="link" aria-pressed="false">🔗 Picture link</button></div>' +
      '<div class="body"></div></div>';
    document.body.appendChild(back);
    var body = back.querySelector(".body");
    function done(p) { if (p !== undefined) { remember(p); opt.onPick && opt.onPick(p); } back.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") done(); }
    document.addEventListener("keydown", onKey);
    back.addEventListener("click", function (e) {
      if (e.target === back || e.target.closest("[data-close]")) return done();
      if (e.target.closest("[data-none]")) return done("");
      var t = e.target.closest("[data-tab]");
      if (t) { back.querySelectorAll("[data-tab]").forEach(function (b) { b.setAttribute("aria-pressed", b === t); }); show(t.dataset.tab); return; }
      var p = e.target.closest("[data-pic]"); if (p) done(p.dataset.pic);
    });

    function show(tab) {
      if (tab === "sym") {
        var rc = recent();
        body.innerHTML = '<input type="text" id="tdpkQ" placeholder="Type a word, like lunch, math, bus, calm" value="' + esc(opt.query || "") + '" aria-label="Search picture symbols">' +
          (rc.length ? '<h4>Used lately</h4><div class="grid">' + rc.slice(0, 8).map(function (p) { return '<button data-pic="' + esc(p) + '">' + html(p, "") + "</button>"; }).join("") + "</div>" : "") +
          '<h4 id="tdpkH">Results</h4><div class="grid" id="tdpkR"></div><p class="note">Symbols by Sergio Palao, ARASAAC (arasaac.org), CC BY-NC-SA.</p>';
        var q = body.querySelector("#tdpkQ"), r = body.querySelector("#tdpkR"), tm;
        function run() {
          var w = q.value.trim();
          if (!w) { r.innerHTML = '<p class="note">Type a word to see symbols.</p>'; return; }
          r.innerHTML = '<p class="note">Looking…</p>';
          search(w).then(function (list) {
            if (q.value.trim() !== w) return;
            r.innerHTML = list.length ? list.map(function (x) { return '<button data-pic="' + esc(x.url) + '"><img src="' + esc(x.url) + '" alt="" loading="lazy">' + esc(x.name) + "</button>"; }).join("")
              : '<p class="note">No symbols for "' + esc(w) + '". Try a simpler word, or use Emoji or My photo.</p>';
          });
        }
        q.oninput = function () { clearTimeout(tm); tm = setTimeout(run, 300); };
        run(); setTimeout(function () { q.focus(); q.select(); }, 30);
      } else if (tab === "emo") {
        body.innerHTML = Object.keys(EMOJI).map(function (g) {
          return "<h4>" + esc(g) + '</h4><div class="emo">' + EMOJI[g].split(" ").map(function (e) { return '<button data-pic="' + e + '" aria-label="' + e + '">' + e + "</button>"; }).join("") + "</div>";
        }).join("") + '<p class="note">Want a different emoji? Type or paste it here:</p><div style="display:flex;gap:6px"><input type="text" id="tdpkE" maxlength="12" aria-label="Your own emoji" style="width:120px;font-size:24px"><button class="btn" id="tdpkEgo">Use it</button></div>';
        body.querySelector("#tdpkEgo").onclick = function () { var v = body.querySelector("#tdpkE").value.trim(); if (v) done(v); };
      } else if (tab === "album") {
        body.innerHTML = '<p class="note">Loading your album…</p>';
        withAlbum(function (err) {
          if (err || !window.TDAlbum) { body.innerHTML = '<p class="note">The album didn\'t load. Check your internet.</p>'; return; }
          TDAlbum.mount(body, function (pic) { done(pic); });
        });
      } else if (tab === "drive") {
        driveTab(body, done);
      } else if (tab === "mine") {
        body.innerHTML = '<p>Use a photo of the real thing: your classroom, the bus, the lunch tray, a student\'s favorite toy.</p>' +
          '<label class="btn" style="display:inline-flex;align-items:center">📷 Take or choose a photo<input type="file" accept="image/*" hidden id="tdpkF"></label>' +
          '<p class="note">Photos are made small and saved only on this device (and in your backup). Each one is also kept in your 📁 album so you can use it again. To share a photo with everyone who opens your dash, put it in your repository or Google Drive and use Picture link instead.</p><p class="note" id="tdpkM"></p>';
        body.querySelector("#tdpkF").onchange = function (e) {
          var f = e.target.files[0]; if (!f) return;
          body.querySelector("#tdpkM").textContent = "Making it small…";
          withAlbum(function () { if (window.TDAlbum) TDAlbum.add(f, { from: "Uploaded" }).catch(function () {}); });
          shrink(f).then(done).catch(function () { body.querySelector("#tdpkM").textContent = "That file didn't open as a picture."; });
        };
      } else {
        body.innerHTML = '<p>Paste a link to any picture on the web, Google Drive or your repository.</p><input type="url" id="tdpkL" placeholder="https://…">' +
          '<p class="note">Google Drive: share the file as "Anyone with the link", then paste the share link. Google Images: open the picture, right-click it and choose <b>Copy image address</b>.</p>' +
          '<div style="margin-top:10px"><button class="btn" id="tdpkLgo">Use this picture</button></div><p class="note" id="tdpkLm" role="status"></p>';
        var lm = body.querySelector("#tdpkLm"), lgo = body.querySelector("#tdpkLgo");
        body.querySelector("#tdpkL").onkeydown = function (e) { if (e.key === "Enter") lgo.onclick(); };
        lgo.onclick = function () {
          var r = fixLink(body.querySelector("#tdpkL").value);
          if (r.err) { lm.textContent = r.err; return; }
          lm.textContent = "Checking the picture…";
          var im = new Image(), t = setTimeout(function () { im.onload = im.onerror = null; lm.textContent = "That picture is taking too long to load. Check the link and try again."; }, 12000);
          im.onload = function () { clearTimeout(t); lm.textContent = ""; done(r.url); };
          im.onerror = function () { clearTimeout(t); lm.textContent = r.drive
            ? "Google Drive won't show that file. In Drive, click Share → General access → \"Anyone with the link\", then paste the link again. (It also has to be a picture file, not a Doc or Slides.)"
            : "That link opened, but not as a picture. It may be a web page with a picture on it. Right-click the picture itself → Copy image address, and paste that instead."; };
          im.src = r.url;
        };
      }
    }
    show("sym");
  }

  /* Turns the links people usually paste into a direct picture address. */
  function fixLink(v) {
    v = String(v || "").trim();
    if (!v) return { err: "Paste a link first." };
    if (/^data:image\//i.test(v)) return { url: v };
    if (!/^https?:\/\//i.test(v)) v = "https://" + v;
    var u; try { u = new URL(v); } catch (e) { return { err: "That doesn't look like a link." }; }
    var h = u.hostname.replace(/^www\./, "");
    /* Google Images result page: the real picture is in ?imgurl= */
    if (/^google\./.test(h) && u.searchParams.get("imgurl")) return { url: u.searchParams.get("imgurl") };
    if (/^google\./.test(h) && /\/(search|imgres)/.test(u.pathname)) return { err: "That's a Google search page, not the picture. Click the picture to open it, then right-click it → Copy image address." };
    /* Google Drive / Docs file links */
    if (/(^|\.)(drive|docs)\.google\.com$/.test(h)) {
      if (/\/drive\/(u\/\d+\/)?folders\//.test(u.pathname)) return { err: "That's a Drive folder. Open one picture in it and copy that file's share link (or use the 🗂️ Drive folder tab)." };
      if (/\/(document|presentation|spreadsheets)\//.test(u.pathname)) return { err: "That's a Google Doc/Slides/Sheet, not a picture file. Download the picture, upload it to Drive, and share that file." };
      var m = /\/d\/([\w-]{10,})/.exec(u.pathname), id = m ? m[1] : u.searchParams.get("id");
      if (id) return { url: "https://drive.google.com/thumbnail?id=" + id + "&sz=w400", drive: true };
    }
    /* Google Photos share links are album pages, not pictures */
    if (/^(photos\.app\.goo\.gl|photos\.google\.com)$/.test(h)) return { err: "Google Photos share links open a page, not the picture. Open the photo, right-click it → Copy image address, or download it and use 📷 My photo." };
    return { url: u.toString() };
  }

  /* ---------- 🗂️ Pictures from Google Drive folders ----------
     Needs the small reader script (hubs/shared/drive-pics.gs) deployed once as a web app.
     Settings live in td:cfg.drivePics = {reader, folders:[{id,name}]}, so they publish
     with your Teacher Dash settings and every device gets them. */
  var DRIVE_GS = ME.replace(/pics\.js(\?.*)?$/, "hubs/shared/drive-pics.gs");
  (function () { var h = /^([^.]+)\.github\.io$/i.exec(location.hostname), r = location.pathname.split("/").filter(Boolean)[0];
    if (h && r) DRIVE_GS = "https://github.com/" + h[1] + "/" + r + "/blob/main/hubs/shared/drive-pics.gs"; })();
  var dcache = {};
  function dcfg() {
    var c = {}; try { c = JSON.parse(localStorage.getItem("td:cfg") || "{}"); } catch (e) {}
    var d = c.drivePics || (window.TEACHER_DASH && window.TEACHER_DASH.drivePics) || {};
    return { reader: d.reader || "", folders: (d.folders || []).slice() };
  }
  function dsave(d) {
    var c = {}; try { c = JSON.parse(localStorage.getItem("td:cfg") || "{}"); } catch (e) {}
    c.drivePics = d; try { localStorage.setItem("td:cfg", JSON.stringify(c)); } catch (e) {}
    if (window.TEACHER_DASH) window.TEACHER_DASH.drivePics = d;
    if (typeof window.changed === "function") { try { if (window.CFG) window.CFG.drivePics = d; } catch (e) {} window.changed(); }
    else try { localStorage.setItem("td:dirty", "true"); } catch (e) {}
  }
  function folderId(v) { var m = /folders\/([\w-]+)/.exec(v) || /[?&]id=([\w-]+)/.exec(v); return m ? m[1] : (/^[\w-]{20,}$/.test(v) ? v : ""); }
  function dlist(d, id) {
    if (dcache[id]) return Promise.resolve(dcache[id]);
    return fetch(d.reader + (d.reader.indexOf("?") < 0 ? "?" : "&") + "folder=" + encodeURIComponent(id)).then(function (r) { return r.json(); })
      .then(function (j) { if (j.ok) dcache[id] = j; return j; })
      .catch(function () { return { ok: false, error: "Couldn't reach your Drive picture script. Check the web app link and that it's deployed for Anyone." }; });
  }
  var thumb = function (id) { return "https://drive.google.com/thumbnail?id=" + id + "&sz=w400"; };
  function driveTab(body, done, openId, trail) {
    var d = dcfg();
    if (!d.reader) {
      body.innerHTML = '<p>Show the pictures in your own Google Drive folders right here, in every picture picker. One-time setup, about 3 minutes:</p>' +
        '<ol style="margin:6px 0 0 18px;padding:0;line-height:1.5"><li>Go to <a href="https://script.new" target="_blank" rel="noopener">script.new</a> and name the project <b>Teacher Dash Drive Pictures</b>.</li>' +
        '<li>Replace everything in Code.gs with <a href="' + esc(DRIVE_GS) + '" target="_blank" rel="noopener">this script</a> (open it, select all, copy). Save.</li>' +
        '<li><b>Deploy → New deployment → Web app</b>. Execute as: <b>Me</b>. Who has access: <b>Anyone</b>. Deploy, then approve access.</li>' +
        '<li>Copy the <b>Web app URL</b> (it ends in /exec) and paste it here:</li></ol>' +
        '<div style="display:flex;gap:6px;margin-top:8px"><input type="url" id="tdpkDr" placeholder="https://script.google.com/macros/s/…/exec"><button class="btn" id="tdpkDrGo">Save</button></div><p class="note" id="tdpkDm"></p>' +
        '<p class="note">The script only lists folders you share as "Anyone with the link". Private folders stay private.</p>';
      body.querySelector("#tdpkDrGo").onclick = function () {
        var v = body.querySelector("#tdpkDr").value.trim();
        if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(v)) { body.querySelector("#tdpkDm").textContent = "Paste the Web app URL from Deploy (starts with https://script.google.com/)."; return; }
        d.reader = v; dsave(d); driveTab(body, done);
      };
      return;
    }
    trail = trail || [];
    var chips = d.folders.map(function (f) { return '<button class="btn gh" data-df="' + esc(f.id) + '" style="' + (f.id === (trail[0] || {}).id ? "background:#ffcf3f" : "") + '">🗂️ ' + esc(f.name) + '</button>'; }).join(" ");
    body.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">' + (chips || '<span class="note" style="margin:0">No folders yet.</span>') + '</div>' +
      '<details style="margin-top:8px"' + (d.folders.length ? "" : " open") + '><summary style="cursor:pointer;font-weight:900">＋ Add a folder</summary>' +
      '<p class="note">In Google Drive: right-click the folder → Share → General access: <b>Anyone with the link</b> → Copy link. Paste it here:</p>' +
      '<div style="display:flex;gap:6px"><input type="url" id="tdpkDf" placeholder="https://drive.google.com/drive/folders/…"><button class="btn" id="tdpkDfGo">Add</button></div><p class="note" id="tdpkDm"></p>' +
      (d.folders.length ? '<p class="note">Remove a folder: ' + d.folders.map(function (f) { return '<button class="btn gh" data-dx="' + esc(f.id) + '" style="min-height:30px;padding:2px 8px;font-size:12px">✕ ' + esc(f.name) + "</button>"; }).join(" ") + "</p>" : "") +
      '<p class="note">Picture script: <button class="btn gh" id="tdpkDrX" style="min-height:30px;padding:2px 8px;font-size:12px">Change link</button></p></details>' +
      '<div id="tdpkDv"></div>';
    var m = body.querySelector("#tdpkDm");
    body.querySelector("#tdpkDfGo").onclick = function () {
      var id = folderId(body.querySelector("#tdpkDf").value.trim());
      if (!id) { m.textContent = "That doesn't look like a Drive folder link."; return; }
      m.textContent = "Opening the folder…";
      dlist(d, id).then(function (j) {
        if (!j.ok) { m.textContent = "⚠️ " + (j.error || "That folder didn't open."); return; }
        if (!d.folders.some(function (f) { return f.id === id; })) d.folders.push({ id: id, name: j.name || "Drive folder" });
        dsave(d); driveTab(body, done, id, [{ id: id, name: j.name }]);
      });
    };
    body.querySelector("#tdpkDrX").onclick = function () { d.reader = ""; dsave(d); driveTab(body, done); };
    body.querySelectorAll("[data-dx]").forEach(function (b) { b.onclick = function () { d.folders = d.folders.filter(function (f) { return f.id !== b.dataset.dx; }); dsave(d); driveTab(body, done); }; });
    body.querySelectorAll("[data-df]").forEach(function (b) { b.onclick = function () { var f = d.folders.filter(function (x) { return x.id === b.dataset.df; })[0]; driveTab(body, done, f.id, [f]); }; });
    var id = openId || (d.folders[0] && d.folders[0].id);
    if (!openId && d.folders[0]) trail = [d.folders[0]];
    if (!id) return;
    var v = body.querySelector("#tdpkDv");
    v.innerHTML = '<p class="note">Loading pictures…</p>';
    dlist(d, id).then(function (j) {
      if (!j.ok) { v.innerHTML = '<p class="note">⚠️ ' + esc(j.error || "That folder didn't open.") + "</p>"; return; }
      var path = trail.length > 1 ? '<p class="note">' + trail.map(function (t, i) { return '<a href="#" data-tr="' + i + '">' + esc(t.name) + "</a>"; }).join(" › ") + "</p>" : "";
      v.innerHTML = path + (j.folders.length ? '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">' + j.folders.map(function (f) { return '<button class="btn gh" data-sub="' + esc(f.id) + '" data-sn="' + esc(f.name) + '" style="min-height:34px;padding:2px 10px;font-size:13px">📂 ' + esc(f.name) + "</button>"; }).join("") + "</div>" : "") +
        (j.pics.length > 12 ? '<input type="text" id="tdpkDs" placeholder="Search ' + j.pics.length + ' pictures" style="margin-top:8px">' : "") +
        '<div class="grid" id="tdpkDg"></div>';
      function grid(q) {
        q = (q || "").toLowerCase();
        var list = j.pics.filter(function (x) { return !q || x.name.toLowerCase().indexOf(q) >= 0; });
        v.querySelector("#tdpkDg").innerHTML = list.map(function (x) { return '<button data-pic="' + esc(thumb(x.id)) + '"><img src="' + esc(thumb(x.id)) + '" alt="" loading="lazy">' + esc(x.name) + "</button>"; }).join("") ||
          '<p class="note">' + (j.pics.length ? "No pictures match." : "No pictures in this folder.") + "</p>";
      }
      grid("");
      var s = v.querySelector("#tdpkDs"); if (s) s.oninput = function () { grid(s.value); };
      v.querySelectorAll("[data-sub]").forEach(function (b) { b.onclick = function () { driveTab(body, done, b.dataset.sub, trail.concat([{ id: b.dataset.sub, name: b.dataset.sn }])); }; });
      v.querySelectorAll("[data-tr]").forEach(function (a) { a.onclick = function (e) { e.preventDefault(); var t = trail.slice(0, +a.dataset.tr + 1); driveTab(body, done, t[t.length - 1].id, t); }; });
    });
  }

  window.TDPics = { album: withAlbum, open: open, html: html, search: search, autoFind: autoFind, isImg: isImg };
})();

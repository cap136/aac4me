/* =====================================================================
   Visual Sensory Break: the three screens every sensory activity shares
   🏠 Start (Build your own or Pick from the shelf; saved ones live on My shelf)  ·  🛠️ Build  ·  ▶ Play
   Each activity calls VSShell({...}) once its own code is ready.
   ===================================================================== */
(function () {
  var css = document.createElement("style");
  css.textContent =
    "#scrBar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:10px 14px 0}" +
    "#scrBar h1{font:700 20px Fredoka,Nunito,sans-serif;margin:0 auto 0 0}" +
    "#scrBar .scr{border:2px solid var(--ink);background:#fff;border-radius:12px;padding:7px 14px;font-weight:900;box-shadow:0 2px 0 var(--ink)}" +
    "#scrBar .scr[aria-pressed=true]{background:var(--acc)}" +
    ".embed #scrBar{padding:0 0 10px}.view #scrBar{display:none}" +
    "#pickScreen{display:none;padding:14px}.embed #pickScreen{padding:0}" +
    "body.scr-pick #pickScreen{display:block}body.scr-pick .app{display:none}" +
    "body.scr-play .side{display:none}body.scr-play .app{grid-template-columns:1fr}" +
    "body.edOff.scr-build .side{display:none}body.edOff.scr-build .app{grid-template-columns:1fr}" +
    "#pickScreen .pk{background:#fff;border:2px solid var(--ink);border-radius:18px;box-shadow:0 3px 0 var(--ink);padding:14px;margin-bottom:14px}" +
    "#pickScreen h2{font:700 18px Fredoka,Nunito,sans-serif;margin:0 0 10px}" +
    "#pickScreen .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}" +
    "#pickScreen .card{position:relative;border:2px solid var(--line);border-radius:16px;background:#fff;padding:12px;text-align:left;font-weight:900;min-height:96px;display:flex;flex-direction:column;gap:4px;cursor:pointer}" +
    "#pickScreen .card:hover{border-color:var(--ink);transform:translateY(-1px)}" +
    "#pickScreen .card .ce{font-size:30px;line-height:1}" +
    "#pickScreen .card small{font-weight:700;color:var(--mute);font-size:12px}" +
    "#pickScreen .card .chips{display:flex;gap:3px;margin-top:auto}#pickScreen .card .chips i{width:14px;height:14px;border-radius:50%;border:1px solid rgba(0,0,0,.15)}" +
    "#pickScreen .card.big{background:linear-gradient(135deg,#fff3c4,#ffe0ef);border-color:var(--ink)}" +
    "#pickScreen .card .x{position:absolute;top:6px;right:6px;border:none;background:none;color:var(--mute);font-weight:900;cursor:pointer}" +
    "#pickScreen .empty{color:var(--mute);font-size:13px}" +
    "#pickScreen .home{max-width:760px;margin:6vh auto 0;text-align:center}" +
    "#pickScreen .home h2{font:700 26px Fredoka,Nunito,sans-serif;margin:0 0 18px}" +
    "#pickScreen .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}#pickScreen .home{max-width:980px}#pickScreen .bigc.p{background:linear-gradient(135deg,#efe6ff,#fff3c4)}" +
    "#pickScreen .bigc{border:3px solid var(--ink);border-radius:24px;box-shadow:0 4px 0 var(--ink);padding:28px 16px;font:900 22px Nunito,sans-serif;display:flex;flex-direction:column;align-items:center;gap:8px;cursor:pointer;min-height:210px;justify-content:center;color:var(--ink)}" +
    "#pickScreen .bigc:active{transform:translateY(3px);box-shadow:none}" +
    "#pickScreen .bigc .ce{font-size:64px;line-height:1}#pickScreen .bigc small{font:700 14px Nunito,sans-serif;color:var(--mute)}" +
    "#pickScreen .bigc.b{background:linear-gradient(135deg,#fff3c4,#ffe0ef)}#pickScreen .bigc.s{background:linear-gradient(135deg,#e3f4ff,#efe6ff)}" +
    "#pickScreen .rndl{margin-top:16px;border:2px solid var(--line);background:#fff;border-radius:999px;padding:8px 16px;font:900 15px Nunito,sans-serif;cursor:pointer}" +
    "#pickScreen .shelfTop{display:flex;align-items:center;gap:10px;margin-bottom:12px}#pickScreen .shelfTop h2{margin:0}" +
    "#pickScreen .back{border:2px solid var(--ink);background:#fff;border-radius:12px;padding:6px 12px;font:900 14px Nunito,sans-serif;box-shadow:0 2px 0 var(--ink);cursor:pointer}" +
    "#pickScreen .shelf{margin-bottom:22px}#pickScreen .shelf h3{font:700 17px Fredoka,Nunito,sans-serif;margin:0 0 6px}" +
    "#pickScreen .shelf .cards{padding:0 10px 4px;border-bottom:14px solid #c98f5a;box-shadow:0 5px 0 #8a5a34;border-radius:0 0 4px 4px;background:linear-gradient(#ffffff00 60%,#f3e3d1)}" +
    "#pickScreen .shelf .card{background:#fff;box-shadow:0 2px 0 rgba(0,0,0,.08)}" +
    "#pickScreen .shelf .empty{grid-column:1/-1;padding:14px 10px 18px;margin:0}" +
    "@media(max-width:560px){#pickScreen .two{grid-template-columns:1fr}#pickScreen .bigc{min-height:150px}}" +
    "#quickBar{display:none;gap:6px 14px;align-items:center;flex-wrap:wrap;padding:8px 14px 0;font-size:13px}.embed #quickBar{padding:0 0 10px}" +
    "body.scr-play #quickBar.on{display:flex}.view #quickBar{display:none!important}" +
    "#quickBar .qg{display:flex;gap:4px;align-items:center;flex-wrap:wrap}#quickBar .ql{font-weight:900;color:var(--mute);margin-right:2px}" +
    "#quickBar .qg button{border:2px solid var(--line);background:#fff;border-radius:10px;min-width:32px;height:32px;padding:0 6px;font:900 15px Nunito,sans-serif;cursor:pointer}" +
    "#quickBar .qg button[aria-pressed=true]{border-color:var(--ink);background:var(--acc)}" +
    "#quickBar .qg button.dot{min-width:24px;width:24px;height:24px;padding:0;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 2px var(--line)}" +
    "#quickBar .qg button.dot[aria-pressed=true]{box-shadow:0 0 0 3px var(--ink)}" +
    "#quickBar .qg .qn{min-width:18px;text-align:center;font-weight:900}";
  document.head.appendChild(css);

  window.VSShell = function (o) {
    var q = new URLSearchParams(location.search), view = !!q.get("view");
    var bar = document.createElement("div"); bar.id = "scrBar";
    var pick = document.createElement("section"); pick.id = "pickScreen";
    var app = document.querySelector(".app");
    var quick = document.createElement("div"); quick.id = "quickBar";
    app.parentNode.insertBefore(bar, app); app.parentNode.insertBefore(pick, app); app.parentNode.insertBefore(quick, app);
    /* ⚡ Quick change: a few options right on the Play screen, so a premade can be tweaked without going to Build */
    function drawQuick() {
      if (!o.quick || screen !== "play") { quick.classList.remove("on"); return; }
      quick.innerHTML = '<span class="ql">⚡ Quick change</span>' + o.quick(); quick.classList.add("on");
      if (o.quickBind) o.quickBind(quick, drawQuick);
    }
    var screen = "";
    var ceHtml = function (e) { return /^(https?:|data:image)/i.test(e || "") ? '<img src="' + esc(e) + '" alt="" style="width:1.3em;height:1.3em;object-fit:contain;vertical-align:middle">' : esc(e); };
    var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    function saved() { try { return JSON.parse(localStorage.getItem(o.savedKey) || "[]"); } catch (e) { return []; } }
    function setSaved(l) { try { localStorage.setItem(o.savedKey, JSON.stringify(l)); } catch (e) {} }
    function card(p, attr, extra) {
      var cols = (o.chips && o.chips(p)) || [];
      return '<button class="card" ' + attr + '><span class="ce">' + ceHtml(o.emoji ? o.emoji(p) : "⭐") + "</span>" + esc(p.name || "Untitled") +
        (p.desc ? "<small>" + esc(p.desc) + "</small>" : "") +
        (cols.length ? '<span class="chips">' + cols.map(function (c) { return '<i style="background:' + esc(c) + '"></i>'; }).join("") + "</span>" : "") + (extra || "") + "</button>";
    }
    var pickView = "home";
    function drawPick() {
      var S = saved(), nPre = Object.keys(o.presets).length;
      if (pickView === "home") {
        pick.innerHTML = '<div class="home"><div class="two">' +
          '<button class="bigc b" data-act="build"><span class="ce">🛠️</span>Build your own<small>Make one your way</small></button>' +
          '<button class="bigc s" data-act="shelf"><span class="ce">📚</span>' + esc(o.shelfLabel || "Pick from the shelf") + '<small>' + nPre + " ready-made" + (S.length ? " · " + S.length + " saved" : "") + "</small></button>" +
          (o.homeCards || []).map(function (c, i) { return '<button class="bigc ' + esc(c.cls || "s") + '" data-home="' + i + '"><span class="ce">' + (c.icon || "") + "</span>" + esc(c.label) + (c.small ? "<small>" + esc(c.small) + "</small>" : "") + "</button>"; }).join("") + "</div>" +
          (o.random ? '<button class="rndl" data-act="random">🎲 Surprise me</button>' : "") + "</div>";
        pick.querySelector('[data-act="build"]').onclick = function () { go("build"); };
        pick.querySelector('[data-act="shelf"]').onclick = function () { pickView = "shelf"; drawPick(); };
        pick.querySelectorAll("[data-home]").forEach(function (b) { b.onclick = function () { o.homeCards[+b.dataset.home].fn(); }; });
        if (o.random) pick.querySelector('[data-act="random"]').onclick = function () { o.load(o.random()); go("play"); };
        return;
      }
      var mine = '<div class="shelf"><h3>⭐ My shelf</h3>' + (S.length ? '<div class="cards">' + S.map(function (p, i) { return card(p, 'data-mine="' + i + '"', '<span class="x" data-del="' + i + '" title="Take off the shelf">✕</span>'); }).join("") + "</div>" : '<div class="cards"><p class="empty">Nothing here yet. Tap 💾 Save on one you build or play, and it lands on this shelf.</p></div>') + "</div>";
      var ready = '<div class="shelf"><h3>🧺 Ready-made</h3><div class="cards">' + Object.keys(o.presets).map(function (k) { return card(o.presets[k], 'data-pre="' + esc(k) + '"'); }).join("") + "</div></div>";
      pick.innerHTML = '<div class="shelfTop"><button class="back" data-act="home">◂ Back</button><h2>📚 ' + esc(o.shelfLabel || "The shelf") + '</h2></div>' + (S.length ? mine + ready : ready + mine);
      pick.querySelector('[data-act="home"]').onclick = function () { pickView = "home"; drawPick(); };
      pick.querySelectorAll("[data-pre]").forEach(function (b) { b.onclick = function () { o.load(JSON.parse(JSON.stringify(o.presets[b.dataset.pre]))); go("play"); }; });
      pick.querySelectorAll("[data-mine]").forEach(function (b) { b.onclick = function (e) { if (e.target.dataset.del !== undefined) return; o.load(JSON.parse(JSON.stringify(saved()[+b.dataset.mine]))); go("play"); }; });
      pick.querySelectorAll("[data-del]").forEach(function (x) { x.onclick = function (e) { e.stopPropagation(); var l = saved(); if (!window.confirm("Take \"" + (l[+x.dataset.del].name || "this") + "\" off your shelf?")) return; l.splice(+x.dataset.del, 1); setSaved(l); drawPick(); }; });
    }
    function edOff() { return document.body.classList.contains("edOff"); }
    function setEdOff(v) { document.body.classList.toggle("edOff", v); try { localStorage.setItem("vs:edOff", v ? "1" : ""); } catch (e) {} setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 30); }
    try { if (localStorage.getItem("vs:edOff")) document.body.classList.add("edOff"); } catch (e) {}
    function drawBar() {
      bar.innerHTML = "<h1>" + esc(o.icon + " " + o.title) + "</h1>" +
        [["pick", "🏠 Start"], ["build", "🛠️ Build"], ["play", o.playLabel || "▶ Play"]].map(function (s) { return '<button class="scr" data-scr="' + s[0] + '" aria-pressed="' + (screen === s[0]) + '">' + s[1] + "</button>"; }).join("") +
        (screen === "pick" ? "" : (o.random ? '<button class="scr" data-act="rnd" title="A random one">🎲</button>' : "") + '<button class="scr" data-act="save" title="Save it to My shelf">💾 Save</button>') + (o.barExtra || "") +
        (screen === "build" && document.querySelector(".side") ? '<button class="scr" data-act="ed" aria-expanded="' + !edOff() + '" title="Show or hide the editing panel">' + (edOff() ? "✏️ Show editor" : "⇥ Hide editor") + "</button>" : "") +
        (screen !== "pick" && window.VSLock ? '<button class="scr" data-act="fs" title="Full screen. Lock it so it can only be used, or keep editing.">⛶ Full screen</button>' : "");
      var fb = bar.querySelector('[data-act="fs"]'); if (fb) fb.onclick = function () { window.VSLock.full(); };
      var eb = bar.querySelector('[data-act="ed"]'); if (eb) eb.onclick = function () { setEdOff(!edOff()); drawBar(); };
      bar.querySelectorAll("[data-scr]").forEach(function (b) { b.onclick = function () { if (b.dataset.scr === "pick") pickView = "home"; go(b.dataset.scr); }; });
      if (o.random && screen !== "pick") bar.querySelector('[data-act="rnd"]').onclick = function () { o.load(o.random()); if (screen === "pick") go("play"); };
      if (screen !== "pick") bar.querySelector('[data-act="save"]').onclick = function () {
        var c = JSON.parse(JSON.stringify(o.current())); var n = window.prompt("Name it for your shelf:", c.name || "My " + o.title.toLowerCase()); if (!n) return; c.name = n;
        var l = saved(), i = l.findIndex(function (x) { return x.name === n; }); if (i >= 0) l[i] = c; else l.push(c); setSaved(l); if (o.named) o.named(n); if (screen === "pick") drawPick();
      };
    }
    function go(s) {
      screen = document.body.classList.contains("view") ? "play" : s;
      document.body.classList.remove("scr-pick", "scr-build", "scr-play"); document.body.classList.add("scr-" + screen);
      if (screen === "pick") drawPick();
      drawBar(); drawQuick(); if (o.remember) try { sessionStorage.setItem("vs:scr:" + o.savedKey, screen); } catch (e) {}
      setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 30);
      if (o.onScreen) o.onScreen(screen, bar);
    }
    var start = view ? "play" : (q.get("screen") || (o.remember && (function () { try { return sessionStorage.getItem("vs:scr:" + o.savedKey); } catch (e) { return null; } })()) || "pick");
    if (q.get("rnd") && o.random) { o.load(o.random()); start = "play"; }
    /* 🔒 lock (shared lock.js): locking always goes to Play, so nothing can be changed */
    if (window.VSLock) VSLock.init({ onLock: function (v) { if (v && screen !== "play") go("play"); } });
    go(start);
    return { go: go, saved: saved, setSaved: setSaved, quick: drawQuick };
  };
})();

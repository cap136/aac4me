/* Visuals Studio · lock.js
   Full screen with 🔓 Lock / 🔒 Unlock, shared by Choice Boards, Sensory Break and Talk (AAC).
   - Unlocked: everything shows, so you can edit right in full screen.
   - Locked: a class goes on <body> (default "view") that each page uses to hide its editing parts.
   - Unlock with the staff PIN (⚙️ Settings, or the k= value a student link carries),
     or, with no PIN set, hold 🔒 for 2 seconds.
   VSLock.init({cls, onLock(locked)})  set up the bar (once per page)
   VSLock.full()                        go full screen (unlocked, so you can edit)
   VSLock.setLock(true|false)
   VSLock.link(url)                     add the PIN (k=) to a student / personal link
*/
(function () {
  "use strict";
  if (window.VSLock) return;
  const q = new URLSearchParams(location.search), D = document;
  const pin = () => q.get("k") || (window.VS && VS.get && VS.get().pin) || "";
  async function sha(s) {
    try {
      const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("vs-pin:" + s));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
    } catch (e) { return "p:" + s; }
  }
  let O = { cls: "view", onLock: null }, bar = null, locked = false, on = false, justUn = 0, hold = null;
  const fsEl = () => D.fullscreenElement || D.webkitFullscreenElement;

  function css() {
    const st = D.createElement("style");
    st.textContent = `#vsLk{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:2147483000;display:none;gap:6px;font:900 14px Nunito,system-ui,sans-serif}
body.vsfs #vsLk,body.vslocked #vsLk{display:flex}
body.vsfs:not(.vslocked){padding-top:46px!important;box-sizing:border-box}
#vsLk button{position:relative;overflow:hidden;border:2px solid #1d1626;background:#fff;color:#1d1626;border-radius:12px;padding:6px 11px;font:inherit;cursor:pointer;box-shadow:0 2px 0 #1d1626}
body.vslocked #vsLk .lk{opacity:.4}body.vslocked #vsLk .lk:hover{opacity:.85}body.vslocked #vsLk .x{display:none}
#vsLk .lk i{position:absolute;left:0;bottom:0;height:4px;width:0;background:#1d1626}
#vsPin{position:fixed;inset:0;background:rgba(29,22,38,.45);display:flex;align-items:center;justify-content:center;z-index:2147483001;font:700 15px Nunito,system-ui,sans-serif;color:#1d1626}
#vsPin[hidden]{display:none}#vsPin .bx{background:#fff;padding:16px;border-radius:16px;width:min(320px,90vw)}
#vsPin input{width:100%;min-height:44px;font:800 20px Nunito,sans-serif;text-align:center;border:2px solid #e4dcef;border-radius:10px;margin-top:8px;box-sizing:border-box}
#vsPin .m{color:#c0392b;min-height:1.2em;margin:6px 0 0;font-size:13px}#vsPin button{border:2px solid #1d1626;background:#fff;border-radius:10px;padding:5px 12px;font:800 14px Nunito,sans-serif;cursor:pointer}`;
    D.head.appendChild(st);
  }

  function draw() {
    const lk = bar.querySelector(".lk");
    lk.innerHTML = (locked ? "🔒" : "🔓 Lock") + "<i></i>";
    lk.title = locked ? (pin() ? "Tap to unlock with the staff PIN" : "Hold for 2 seconds to unlock") : "Lock this screen";
    D.body.classList.toggle("vsfs", on);
  }

  function setLock(v) {
    locked = !!v;
    D.body.classList.toggle(O.cls, locked);
    D.body.classList.toggle("vslocked", locked);
    draw();
    try { O.onLock && O.onLock(locked); } catch (e) {}
    setTimeout(() => dispatchEvent(new Event("resize")), 30);
  }

  function askPin() {
    let box = D.getElementById("vsPin");
    if (!box) {
      box = D.createElement("div"); box.id = "vsPin";
      box.innerHTML = `<div class="bx" role="dialog" aria-modal="true" aria-label="Unlock"><b>🔒 Locked</b><div>Enter the staff PIN to unlock.</div><input type="password" inputmode="numeric" maxlength="12" aria-label="Staff PIN"><p class="m"></p><div style="text-align:right"><button type="button">Cancel</button></div></div>`;
      D.body.appendChild(box);
      box.querySelector("button").onclick = () => { box.hidden = true; };
      box.querySelector("input").onkeydown = async e => {
        if (e.key === "Escape") { box.hidden = true; return; }
        if (e.key !== "Enter") return;
        const i = e.target, h = await sha(i.value.trim());
        const own = (window.VS && VS.get && VS.get().pin) || "";
        if (h === pin() || (own && h === own)) { box.hidden = true; setLock(false); }
        else { box.querySelector(".m").textContent = "That PIN didn't match."; i.value = ""; }
      };
    }
    box.hidden = false; box.querySelector(".m").textContent = "";
    const i = box.querySelector("input"); i.value = ""; setTimeout(() => i.focus(), 30);
  }

  function init(opts) {
    if (bar) return;
    O = Object.assign(O, opts || {});
    css();
    bar = D.createElement("div"); bar.id = "vsLk";
    bar.innerHTML = `<button type="button" class="lk"></button><button type="button" class="x" title="Leave full screen">✕ Exit</button>`;
    D.body.appendChild(bar);
    const lk = bar.querySelector(".lk");
    const holdEnd = () => { if (hold) { clearInterval(hold); hold = null; lk.querySelector("i").style.width = "0"; } };
    lk.addEventListener("pointerdown", () => {
      if (!locked || pin()) return;
      const t0 = Date.now();
      hold = setInterval(() => {
        const k = Math.min(1, (Date.now() - t0) / 2000);
        lk.querySelector("i").style.width = k * 100 + "%";
        if (k >= 1) { holdEnd(); setLock(false); justUn = Date.now(); }
      }, 40);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach(ev => lk.addEventListener(ev, holdEnd));
    lk.onclick = () => {
      if (Date.now() - justUn < 800) return;
      if (!locked) { setLock(true); return; }
      if (pin()) askPin();
    };
    bar.querySelector(".x").onclick = exit;
    const chg = () => { if (!fsEl() && on) { on = false; draw(); O.onExit && O.onExit(); } };
    D.addEventListener("fullscreenchange", chg); D.addEventListener("webkitfullscreenchange", chg);
    /* a student link opens locked */
    if (q.get("view")) setLock(true); else draw();
  }

  function full() {
    if (!bar) init();
    on = true; draw();
    const el = D.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
    /* iPhone Safari can't go full screen: the page still fills the screen and the lock works */
    if (rq) try { const p = rq.call(el); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    setTimeout(() => dispatchEvent(new Event("resize")), 60);
  }

  function exit() {
    on = false; draw();
    const ex = D.exitFullscreen || D.webkitExitFullscreen;
    if (fsEl() && ex) try { const p = ex.call(D); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    O.onExit && O.onExit();
    setTimeout(() => dispatchEvent(new Event("resize")), 60);
  }

  function link(u) {
    try {
      const own = (window.VS && VS.get && VS.get().pin) || "";
      if (!own) return u;
      const U = new URL(u, location.href); U.searchParams.set("k", own); return U.toString();
    } catch (e) { return u; }
  }

  window.VSLock = { init, full, exit, setLock, link, locked: () => locked };
})();

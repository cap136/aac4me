/* aac4me – Google Sheet sync (v1 · Dec 10 2026)
   Keeps Stories & lessons (plans) and saved boards (My shelf) the same on every device through your own
   "aac4me Sync" Apps Script (sync/Code.gs + sync/SETUP.md).
   • Pushes a few seconds after something changes; pulls newer copies when the page opens or comes back into view.
   • Your own photos on buttons (data: pictures) are never sent: they stay on the device where you added them,
     and stay on that button there when a newer copy comes in.
   • Recorded voices go to a private Drive folder once (the item keeps the file id in rd) and are fetched back,
     with the sync word, on devices that don't have them yet.
   Works with window.AAC_SYNC_HOSTS = { plans:{live,replace,busy}, boards:{live,replace,busy} } and
   window.AAC_REC = { get(id)→Blob|null, put(id,blob), ready(id,blob) } set by the page. */
(function () {
  'use strict';
  const CFG_KEY = 'aac.sync.v1', KINDS = ['plans', 'boards'];
  const HOSTS = () => window.AAC_SYNC_HOSTS || {};
  const cfg = () => { try { return JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); } catch (e) { return {}; } };
  const setCfg = c => { try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) {} };
  const on = () => { const c = cfg(); return !!(c.url && c.key); };
  const deep = o => JSON.parse(JSON.stringify(o));
  let state = 'off', lastAt = 0, busyNow = false, again = false, timer = null, lastErr = '';

  async function call(action, payload, kind) {
    const c = cfg();
    const r = await fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action, key: c.key, kind: kind || 'plans' }, payload || {})) });
    const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Sync failed'); return j.data;
  }

  /* recordings: id on this device (r) → Drive file id (rd) */
  const recMap = (() => { try { return JSON.parse(localStorage.getItem('aac.sync.recs') || '{}'); } catch (e) { return {}; } })();
  const saveRecMap = () => { try { localStorage.setItem('aac.sync.recs', JSON.stringify(recMap)); } catch (e) {} };
  const blobToData = b => new Promise((res, rej) => { const f = new FileReader(); f.onload = () => res(f.result); f.onerror = rej; f.readAsDataURL(b); });
  async function uploadRec(id) {
    if (recMap[id]) return recMap[id];
    const b = window.AAC_REC && await window.AAC_REC.get(id); if (!b) return '';
    const r = await call('rec', { data: await blobToData(b), name: 'aac4me ' + id }); recMap[id] = r.id; saveRecMap(); return r.id;
  }
  const walk = (o, fn) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) o.forEach(x => walk(x, fn)); else { fn(o); Object.keys(o).forEach(k => { if (o[k] && typeof o[k] === 'object') walk(o[k], fn); }); } };

  /* a copy that is safe to send: own photos removed (marked pl), recordings uploaded (rd) */
  async function outgoing(item) {
    const c = deep(item), jobs = [];
    walk(c, o => {
      if (typeof o.p === 'string' && o.p.startsWith('data:')) { o.p = ''; o.pl = 1; }
      if (typeof o.r === 'string' && o.r && !o.rd) jobs.push(uploadRec(o.r).then(rd => { if (rd) o.rd = rd; }));
    });
    await Promise.all(jobs);
    return c;
  }
  /* bring a newer copy in, keeping this device's own photos on the buttons they were on */
  function merge(r, l) {
    if (!r || !l || typeof r !== 'object' || typeof l !== 'object') return r;
    if (r.pl && typeof l.p === 'string' && l.p.startsWith('data:') && (r.w == null || r.w === l.w)) r.p = l.p;
    Object.keys(r).forEach(k => { if (r[k] && typeof r[k] === 'object' && l[k] && typeof l[k] === 'object') merge(r[k], l[k]); });
    return r;
  }
  /* fetch recordings this device doesn't have yet */
  async function pullRecs(lists) {
    const want = {};
    lists.forEach(list => walk(list, o => { if (o.r && o.rd) { want[o.r] = o.rd; if (!recMap[o.r]) { recMap[o.r] = o.rd; } } }));
    saveRecMap();
    for (const id of Object.keys(want)) {
      try {
        if (!window.AAC_REC || await window.AAC_REC.get(id)) continue;
        const d = await call('recget', { id: want[id] });
        const bin = atob(d.data), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        const blob = new Blob([u], { type: d.type || 'audio/webm' }); await window.AAC_REC.put(id, blob); window.AAC_REC.ready(id, blob);
      } catch (e) { /* try again next sync */ }
    }
  }

  async function syncKind(kind, c) {
    const H = HOSTS()[kind]; if (!H) return;
    c.sent[kind] = c.sent[kind] || {}; const sent = c.sent[kind];
    const remote = await call('list', null, kind), rmap = {}; remote.forEach(r => rmap[r.id] = r);
    let local = deep(H.live()), changed = false;
    const goneHere = r => !local.find(x => x.id === r.id) && sent[r.id] != null && (+r.updated || 0) <= sent[r.id];
    const want = remote.filter(r => { const l = local.find(x => x.id === r.id); return !r.deleted && !goneHere(r) && (!l || (+r.updated || 0) > (+l.updated || 0)); }).map(r => r.id);
    if (want.length) {
      const got = await call('get', { ids: want }, kind);
      got.forEach(js => { let s; try { s = JSON.parse(js); } catch (e) { return; } const i = local.findIndex(x => x.id === s.id); const m = merge(s, local[i]); if (i > -1) local[i] = m; else local.push(m); sent[s.id] = +s.updated || 0; changed = true; });
    }
    remote.filter(r => r.deleted).forEach(r => { const i = local.findIndex(x => x.id === r.id); if (i > -1 && (+local[i].updated || 0) <= (+r.updated || 0)) { local.splice(i, 1); changed = true; } delete sent[r.id]; });
    if (changed) { if (H.busy()) { again = true; throw new Error('busy'); } H.replace(local); local = deep(H.live()); }
    for (const s of local) {
      const r = rmap[s.id];
      if (r && !r.deleted && (+r.updated || 0) >= (+s.updated || 0)) { sent[s.id] = +s.updated || 0; continue; }
      if (r && r.deleted && (+r.updated || 0) >= (+s.updated || 0)) continue;
      await call('put', { item: JSON.stringify(await outgoing(s)) }, kind); sent[s.id] = +s.updated || 0;
    }
    for (const id of Object.keys(sent)) if (!local.find(x => x.id === id)) { await call('del', { id, updated: Date.now() }, kind); delete sent[id]; }
    return local;
  }

  async function syncNow() {
    if (!on()) return status('off');
    const hosts = HOSTS();
    if (KINDS.some(k => hosts[k] && hosts[k].busy())) { clearTimeout(timer); timer = setTimeout(syncNow, 4000); return; }
    if (busyNow) { again = true; return; }
    busyNow = true; status('busy');
    try {
      const c = cfg(); c.sent = c.sent || {}; const lists = [];
      for (const k of KINDS) lists.push(await syncKind(k, c));
      setCfg(Object.assign(cfg(), { sent: c.sent }));
      lastAt = Date.now(); status('ok');
      pullRecs(lists);
    } catch (e) { if (e.message === 'busy') status('ok'); else { lastErr = e.message; status('err'); } }
    finally { busyNow = false; if (again) { again = false; clearTimeout(timer); timer = setTimeout(syncNow, 1500); } }
  }
  function changed() { if (!on()) return; clearTimeout(timer); timer = setTimeout(syncNow, 2500); }

  /* ---- the Sync button(s) + settings box ---- */
  function label() {
    const t = new Date(lastAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return state === 'off' ? 'Sync' : state === 'busy' ? 'Syncing…' : state === 'ok' ? 'Synced ' + t : 'Sync problem';
  }
  function status(s) {
    state = s;
    document.querySelectorAll('.syncBtn').forEach(b => {
      b.textContent = label(); b.classList.toggle('syncErr', s === 'err');
      b.title = s === 'err' ? 'Last try: ' + lastErr : s === 'ok' ? 'Your stories, lessons and saved boards match your Google Sheet' : 'Keep stories, lessons and saved boards the same on every device';
    });
  }
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function openSettings() {
    const c = cfg(), d = document.createElement('div'); d.className = 'plmod'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Sync');
    d.innerHTML = `<div class="plmodin" style="max-width:560px"><div class="plbar"><b class="plT">Keep everything the same on every device</b><span class="lsSp"></span><button class="btn sm" data-x>Close</button></div>
      <p>Your stories, lessons and saved boards save to a Google Sheet in your own Drive through a small Apps Script you set up once (<a href="https://github.com/cap136/aac4me/blob/main/sync/SETUP.md" target="_blank" rel="noopener">setup steps</a>). Use the same link and sync word on each device.</p>
      <p class="note"><b>Your own photos on buttons are never sent.</b> They stay only on the device where you added them. Recorded voices go to a private Drive folder.</p>
      <label class="note" for="syUrl">Web app link (ends in /exec)</label><input class="t" id="syUrl" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(c.url || '')}" style="width:100%">
      <label class="note" for="syKey">Sync word</label><input class="t" id="syKey" type="password" placeholder="from the Execution log after running setup" value="${c.key ? '••••••••' : ''}" style="width:100%">
      <div class="row" style="margin-top:12px;display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm y" id="sySave">Save and sync now</button>${on() ? '<button class="btn sm" id="syNow">Sync now</button><button class="btn sm" id="syOff">Turn sync off on this device</button>' : ''}</div>
      <p class="note" id="syMsg" role="status">${state === 'ok' ? 'Last synced ' + new Date(lastAt).toLocaleString() : state === 'err' ? 'Last try had a problem: ' + esc(lastErr) : ''}</p></div>`;
    document.body.appendChild(d);
    const close = () => d.remove(); d.onclick = e => { if (e.target === d) close(); }; d.querySelector('[data-x]').onclick = close;
    const msg = () => d.querySelector('#syMsg');
    d.querySelector('#sySave').onclick = async () => {
      const url = d.querySelector('#syUrl').value.trim(), kv = d.querySelector('#syKey').value.trim();
      if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(url) && !window.AAC_SYNC_TEST) { msg().textContent = 'Paste the Web app link from Deploy (it starts with https://script.google.com/).'; return; }
      const key = kv && !kv.startsWith('•') ? kv : c.key; if (!key) { msg().textContent = 'Paste your sync word.'; return; }
      setCfg(Object.assign(cfg(), { url, key })); msg().textContent = 'Checking…';
      try { await call('ping'); msg().textContent = 'Connected. Syncing…'; await syncNow(); msg().textContent = state === 'ok' ? 'All set. Your stories, lessons and saved boards are in your Google Sheet.' : 'Connected, but syncing had a problem: ' + lastErr; }
      catch (e) { msg().textContent = 'That didn’t work: ' + e.message + '. Check the link (Deploy → Web app, Who has access: Anyone) and the sync word.'; }
    };
    const n = d.querySelector('#syNow'); if (n) n.onclick = async () => { msg().textContent = 'Syncing…'; await syncNow(); msg().textContent = state === 'ok' ? 'Synced.' : 'Problem: ' + lastErr; };
    const o = d.querySelector('#syOff'); if (o) o.onclick = () => { const old = cfg(); setCfg({}); status('off'); msg().textContent = 'Sync is off on this device. Everything stays here and in your Google Sheet.'; o.remove(); if (n) n.remove(); window.AAC_UNDO && window.AAC_UNDO('Turned sync off on this device.', () => { setCfg(old); status('ok'); syncNow(); }); };
  }
  function boot() {
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.syncBtn')) openSettings(); });
    status(on() ? 'ok' : 'off'); if (on()) { lastAt = Date.now(); syncNow(); }
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && on() && Date.now() - lastAt > 20000) syncNow(); });
  }
  window.aacSync = { changed, syncNow, openSettings, boot, on, label, refresh: () => status(state) };
})();

/* =====================================================================
   Visuals Studio settings (⚙️ Settings tab)
   - Site defaults for this copy come from config.js (window.VS_DEFAULTS).
   - Changes made in ⚙️ Settings are saved in this browser and win over the defaults.
   - "pack" picks the content: "classroom" (school) or "farm" (adult, farm,
     daily living and life skills). It changes the Bank, starter list,
     Choice Board pictures and words like student / participant.
   ===================================================================== */
(function () {
  var KEY = "vs:settings";
  var BUILTIN = [
    { id: "vis", name: "My visuals", emoji: "🎨", builtin: true },
    { id: "cb", name: "Choice Boards", emoji: "🃏", builtin: true },
    { id: "sb", name: "Visual Sensory Break", emoji: "🌈", builtin: true, url: "../sensory/?embed=1&v=farm16", open: "inside", desc: "Sensory bottle, slime, tray, bin and breathing (bubbles, candles and more: watch and listen, hold to blow, or the microphone). Each one has Pick (ready-made, saved or a surprise), Build and Play." },
    { id: "aac", name: "Talk (AAC)", emoji: "💬", builtin: true, url: "../aac/?embed=1&v=farm16", open: "inside", desc: "Talk with a core-word board. Words stay in the same spots, levels add more, and folders hold more words. Build and print your own boards." },
    { id: "th", name: "My themes", emoji: "🖼️", builtin: true, url: "../themes/?embed=1&v=farm16", open: "inside", desc: "Make themes from your own pictures: name them, pick an emoji and a color, then use them in timers, Choice Boards, Talk and Sensory Break." },
    { id: "pdf", name: "PDF Tools", emoji: "📄", builtin: true, url: "../pdf/", open: "here" }
  ];
  var TERMS = {
    classroom: { person: "student", persons: "students", Person: "Student", Persons: "Students", group: "class", Groups: "Classes", topic: "subject", Topics: "Subjects",
      link: "Student link", device: "a student's device", hint: "like your room or class", grpE: "🏫", sortEx: "", noData: "No student data collected" },
    farm: { person: "participant", persons: "participants", Person: "Participant", Persons: "Participants", group: "crew", Groups: "Crews", topic: "skill area", Topics: "Skill areas",
      link: "Personal link", device: "a participant's phone or tablet", hint: "like your crew or program", grpE: "🧑‍🌾", sortEx: " (like Daily living or Farm jobs)", noData: "No personal data collected" }
  };
  var PACKS = { classroom: ["🏫", "Classroom", "School day, centers, recess, student wording"], farm: ["🧑‍🌾", "Adult & farm program", "Farm jobs, daily living, life skills, participant wording"] };
  function read() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function defaults() {
    var d = window.VS_DEFAULTS || {};
    return { title: d.title || "Visuals Studio", tagline: d.tagline || "", pack: d.pack || "classroom", start: d.start || "vis", how: d.how !== false,
      hideFam: d.hideFam || [], hideBank: d.hideBank || [], pages: d.pages || [], pin: d.pin || "", holiday: d.holiday || "auto" };
  }
  function get() {
    var s = Object.assign(defaults(), read());
    if (!PACKS[s.pack]) s.pack = "classroom";
    /* pages: keep saved order and choices, add any built-in page that is missing */
    var list = Array.isArray(s.pages) ? s.pages.slice() : [];
    var seen = {};
    list = list.filter(function (p) { if (!p || !p.id || seen[p.id]) return false; seen[p.id] = 1; return true; });
    BUILTIN.forEach(function (b) { if (!seen[b.id]) list.push({ id: b.id, show: true }); });
    s.pages = list.map(function (p) {
      var b = BUILTIN.filter(function (x) { return x.id === p.id; })[0];
      var o = Object.assign({}, b || {}, p);
      if (b) { o.builtin = true; if (!p.name) o.name = b.name; if (!p.emoji) o.emoji = b.emoji; }
      if (o.show === undefined) o.show = true;
      return o;
    }).filter(function (p) { return p.builtin || p.url; });
    if (!s.pages.some(function (p) { return p.show; })) s.pages[0].show = true;
    return s;
  }
  function save(s) {
    var keep = {};
    ["title", "tagline", "pack", "start", "how", "hideFam", "hideBank", "pin", "holiday"].forEach(function (k) { if (s[k] !== undefined) keep[k] = s[k]; });
    keep.pages = (s.pages || []).map(function (p) {
      var o = { id: p.id, show: !!p.show };
      if (!p.builtin) { o.name = p.name; o.emoji = p.emoji; o.url = p.url; o.open = p.open; }
      else if (p.name) { o.name = p.name; }
      return o;
    });
    try { localStorage.setItem(KEY, JSON.stringify(keep)); } catch (e) {}
    return keep;
  }
  function reset() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function pack() { return get().pack; }
  /* 🎄 holiday extras: "auto" turns them on in December */
  function holiday() { var h = get().holiday || "auto"; return h === "on" || (h === "auto" && new Date().getMonth() === 11); }
  window.VS = { holiday: holiday, get: get, save: save, reset: reset, pack: pack, terms: function () { return TERMS[pack()] || TERMS.classroom; }, PACKS: PACKS, BUILTIN: BUILTIN, KEY: KEY };
})();

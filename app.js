(function () {
  'use strict';

  // People who share this computer. The first one ("p0") keeps the original storage keys, so existing notes stay theirs.
  var PROFILES_KEY = 'likhoji.profiles';
  var UNLOCK_KEY = 'likhoji.unlocked';
  function slugName(n) { return String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20); }
  var profiles = (function () {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(PROFILES_KEY) || 'null'); } catch (e) {}
    if (!d || !Array.isArray(d.list)) d = { current: 'p0', list: [] };
    var used = {};
    d.list = d.list.filter(function (p) { return p && typeof p.id === 'string' && /^[a-z0-9]+$/i.test(p.id) && typeof p.name === 'string'; }).map(function (p, i) {
      var un = typeof p.username === 'string' && /^[a-z0-9._-]{3,20}$/i.test(p.username) ? p.username : (slugName(p.name) || 'user') + (i ? i : '');
      if (un.length < 3) un += 'user';
      while (used[un.toLowerCase()]) un += i + 1;
      used[un.toLowerCase()] = true;
      var hasPass = typeof p.pass === 'string' && p.pass;
      return { id: p.id, name: p.name.slice(0, 24) || 'Me', username: un, role: p.role === 'admin' || (!p.role && i === 0) ? 'admin' : 'user', color: typeof p.color === 'string' ? p.color : '#7fb08a', salt: hasPass && typeof p.salt === 'string' ? p.salt : '', pass: hasPass ? p.pass : '', disabled: p.disabled === true, created: typeof p.created === 'number' ? p.created : 0, last: typeof p.last === 'number' ? p.last : 0 };
    });
    if (!d.list.length) d.list.push({ id: 'p0', name: 'Me', username: 'me', role: 'admin', color: '#7fb08a', salt: '', pass: '', disabled: false, created: 0, last: 0 });
    if (!d.list.some(function (p) { return p.role === 'admin'; })) d.list[0].role = 'admin';
    if (!d.list.some(function (p) { return p.id === d.current; })) d.current = d.list[0].id;
    return d;
  })();
  // The Peekaboo lockup: the Pip logo above a lowercase serif wordmark with a coral dot.
  function wordmark() {
    var box = document.createElement('div');
    box.className = 'brand-lockup';
    var pip = document.createElement('img');
    pip.className = 'brand-pip';
    pip.src = 'icon.png';
    pip.alt = 'Peekaboo';
    pip.width = 72;
    pip.height = 72;
    var w = document.createElement('div');
    w.className = 'wordmark';
    w.setAttribute('aria-hidden', 'true');
    w.textContent = 'peekaboo';
    var dot = document.createElement('i');
    dot.textContent = '.';
    w.appendChild(dot);
    box.appendChild(pip);
    box.appendChild(w);
    return box;
  }
  function profSuffix(id) { return id === 'p0' ? '' : '.u.' + id; }
  var KEY = 'notepad.v1' + profSuffix(profiles.current);
  var REM_KEY = 'notepad.reminders.v1' + profSuffix(profiles.current);
  var PALETTE = [
    { name: 'Lemon', hex: '#ffe14d' },
    { name: 'Coral', hex: '#ff8a7a' },
    { name: 'Mint', hex: '#7be0b0' },
    { name: 'Sky', hex: '#7cc4ff' },
    { name: 'Lilac', hex: '#c9a8ff' },
    { name: 'Tangerine', hex: '#ffb347' },
    { name: 'Rose', hex: '#f4a6c0' },
    { name: 'Sage', hex: '#a9cf9a' },
    { name: 'Teal', hex: '#5fcfcf' },
    { name: 'Peach', hex: '#ffc9a3' },
    { name: 'Periwinkle', hex: '#9fb0ff' },
    { name: 'Butter', hex: '#f5e6a8' },
    { name: 'Lime', hex: '#c6e35a' },
    { name: 'Mauve', hex: '#d7a3c9' }
  ];

  // Writing fonts a note can use. The first one is the app's normal look.
  var FONTS = [
    { id: '', name: 'Classic', css: '', scale: 1 },
    { id: 'clean', name: 'Clean', css: '"Figtree", "Segoe UI", system-ui, sans-serif', scale: 1 },
    { id: 'easy', name: 'Easy read', css: '"Atkinson Hyperlegible", "Segoe UI", sans-serif', scale: 1 },
    { id: 'hand', name: 'Handwriting', css: '"Caveat", "Segoe Script", cursive', scale: 1.3 },
    { id: 'grotesk', name: 'Modern', css: '"Space Grotesk", "Segoe UI", sans-serif', scale: 1 },
    { id: 'type', name: 'Typewriter', css: '"Space Mono", "Courier New", monospace', scale: 0.92 },
    { id: 'code', name: 'Code', css: '"JetBrains Mono", Consolas, monospace', scale: 0.9 },
    { id: 'georgia', name: 'Georgia', css: 'Georgia, "Times New Roman", serif', scale: 1 }
  ];
  function fontOf(id) {
    for (var i = 0; i < FONTS.length; i++) if (FONTS[i].id === id) return FONTS[i];
    return FONTS[0];
  }
  // A note's mind map: a list of idea boxes joined by parent links, plus where the view was left.
  // Links made from outside the text (drawn in the Graph): kept as a list of note ids, so no [[ ]] shows in the note.
  function validHl(v) {
    return Array.isArray(v) ? v.filter(function (x, i) { return typeof x === 'string' && x.length < 80 && v.indexOf(x) === i; }).slice(0, 500) : [];
  }
  function validMind(m) {
    if (!m || !Array.isArray(m.nodes) || !m.nodes.length) return null;
    var seen = {};
    var nodes = [];
    m.nodes.slice(0, 600).forEach(function (n) {
      if (!n || typeof n.id !== 'string' || seen[n.id] || typeof n.t !== 'string') return;
      seen[n.id] = true;
      var o = { id: n.id, t: n.t.slice(0, 200), x: isFinite(n.x) ? +n.x : 0, y: isFinite(n.y) ? +n.y : 0, p: typeof n.p === 'string' ? n.p : null, c: n.c === true };
      if (typeof n.k === 'number' && n.k >= 0 && n.k < 8) o.k = Math.floor(n.k);
      if (typeof n.cc === 'string' && /^#[0-9a-f]{6}$/i.test(n.cc)) o.cc = n.cc;
      if (n.sh === 'pill' || n.sh === 'box' || n.sh === 'ellipse' || n.sh === 'hex') o.sh = n.sh;
      if (n.bd === 'dashed' || n.bd === 'thick' || n.bd === 'none') o.bd = n.bd;
      if (typeof n.s === 'number' && n.s >= 0 && n.s <= 2) o.s = Math.floor(n.s);
      if (n.b === true) o.b = true;
      if (n.sd === 'l' || n.sd === 'r') o.sd = n.sd;
      if (typeof n.e === 'string' && n.e.trim()) o.e = n.e.trim().slice(0, 4);
      nodes.push(o);
    });
    nodes = nodes.filter(function (n) { return !n.p || seen[n.p]; });
    if (nodes.filter(function (n) { return !n.p; }).length !== 1) return null;
    var v = m.view || {};
    return { nodes: nodes, view: { x: isFinite(v.x) ? +v.x : 0, y: isFinite(v.y) ? +v.y : 0, z: isFinite(v.z) && v.z > 0.1 && v.z < 5 ? +v.z : 1 }, free: m.free === true, fitted: m.fitted === true, name: typeof m.name === 'string' && m.name.trim() ? m.name.trim().slice(0, 80) : undefined };
  }
  function validFont(id) { return typeof id === 'string' && FONTS.some(function (f) { return f.id === id; }) ? id : ''; }

  var notes = [];
  var graphLinks = [];   // connections drawn in the Graph view: [noteIdA, noteIdB]
  var activeId = null;
  var saveTimer = null;
  var freshId = null;
  var filterPinned = false;

  function $(id) { return document.getElementById(id); }
  var els = {
    list: $('list'), empty: $('empty'), search: $('search'), text: $('text'),
    counts: $('counts'), updated: $('updated'), saveState: $('saveState'), banner: $('banner'),
    newBtn: $('newBtn'), focusBtn: $('focusBtn'), focusLabel: $('focusLabel'),
    themeBtn: $('themeBtn'), themePanel: $('themePanel'), modeBtn: $('modeBtn'), modeUse: $('modeUse'),
    remBtn: $('remBtn'), remPanel: $('remPanel'), remCount: $('remCount'),
    tabAll: $('tabAll'), tabPinned: $('tabPinned'), countAll: $('countAll'), countPinned: $('countPinned'),
    pinBtn: $('pinBtn'), deleteBtn: $('deleteBtn'), downloadBtn: $('downloadBtn'), copyBtn: $('copyBtn'),
    modeBtn: $('modeBtn'), groupBar: $('groupBar'), groupBtn: $('groupBtn'), groupPanel: $('groupPanel'), groupLabel: $('groupLabel'), groupDot: $('groupDot'),
    headBtn: $('headBtn'), linkBtn: $('linkBtn'), imageBtn: $('imageBtn'), imageFile: $('imageFile'), previewBtn: $('previewBtn'), md: $('md'),
    pointsBtn: $('pointsBtn'), pointsPanel: $('pointsPanel'), mergeBtn: $('mergeBtn'),
    fsDown: $('fsDown'), fsUp: $('fsUp'), fsLabel: $('fsLabel'),
    editBtn: $('editBtn'), editPanel: $('editPanel'),
    askBtn: $('askBtn'), askPanel: $('askPanel'),
    noteTitle: $('noteTitle'), sketchBtn: $('sketchBtn'), pad: $('pad'), padCanvas: $('padCanvas'), padTools: $('padTools'), padColors: $('padColors'),
    padSize: $('padSize'), padUndo: $('padUndo'), padClear: $('padClear'), padSave: $('padSave'), padRedo: $('padRedo'),
    calBtn: $('calBtn'), calDlg: $('calDlg'), calBody: $('calBody'), calClose: $('calClose'),
    mergeNotesBtn: $('mergeNotesBtn'), mergeDlg: $('mergeDlg'), mergeTitle: $('mergeTitle'), mergeList: $('mergeList'),
    mergeDelete: $('mergeDelete'), mergeGo: $('mergeGo'), mergeClose: $('mergeClose'),
    settingsBtn: $('settingsBtn'), settingsDlg: $('settingsDlg'), settingsBody: $('settingsBody'), settingsClose: $('settingsClose'),
    importBtn: $('importBtn'), importFile: $('importFile'), indentBtn: $('indentBtn'), outdentBtn: $('outdentBtn'),
    emojiBtn: $('emojiBtn'), emojiPanel: $('emojiPanel'), splitBtn: $('splitBtn'), panes: $('panes'), sheet: $('sheet'), tabList: $('tabList'), tabNew: $('tabNew'), layoutBtns: $('layoutBtns'), nlinks: $('nlinks'), nlinkBtn: $('nlinkBtn'), nlinkPanel: $('nlinkPanel'), graphBtn: $('graphBtn'), graphDlg: $('graphDlg'), graphCv: $('graphCv'), graphInfo: $('graphInfo'), graphClose: $('graphClose'),
    micBtn: $('micBtn'), ask: $('ask'), shots: $('shots'), links: $('links'), live: $('live'), doc: $('doc'), userBtn: $('userBtn'), userPanel: $('userPanel'), userDot: $('userDot'), userName: $('userName'), fontBtn: $('fontBtn'), fontPanel: $('fontPanel'), fontLabel: $('fontLabel')
  };

  // The note page is made of several text sections (with pictures and sketches between them).
  // Every listener added to the first section is remembered here and given to the others too.
  var baseTa = els.text;
  var segListeners = [];
  (function () {
    var orig = baseTa.addEventListener;
    baseTa.addEventListener = function (type, fn, opts) {
      segListeners.push([type, fn, opts]);
      return orig.call(this, type, fn, opts);
    };
  })();

  // ============================================================
  // List lines: "• bullet", "☐ / ☑ checkbox". Plain text, so Save .txt stays readable.
  // ============================================================
  var KINDS = {
    bullet: { off: '• ', on: '\u2714 ' },   // a ticked bullet shows a check mark and is struck through
    check: { off: '☐ ', on: '☑ ' }
  };

  function parseLine(line) {
    var m = /^([ \t]*)([\u2022\u25E6\u25AA\u27A4\u2605\u25C6\u2665\u2726\u2714\u2610\u2611]) (.*)$/.exec(line);
    if (!m) return null;
    var kind = (m[2] === '\u2610' || m[2] === '\u2611') ? 'check' : 'bullet';
    return { kind: kind, checked: m[2] === '\u2611' || m[2] === '\u2714', body: m[3], indent: m[1], glyph: m[2] };
  }

  // Bullet styles (kind stays "bullet"; the glyph is just the look). A ticked bullet always shows the check mark.
  var BULLET_GLYPHS = { round: '\u2022', hollow: '\u25E6', square: '\u25AA', arrow: '\u27A4', star: '\u2605', diamond: '\u25C6', heart: '\u2665', sparkle: '\u2726' };
  function makeLine(kind, checked, body, indent, glyph) {
    if (kind === 'bullet' && !checked && glyph && glyph !== '\u2714') return (indent || '') + glyph + ' ' + body;
    return (indent || '') + (checked ? KINDS[kind].on : KINDS[kind].off) + body;
  }

  // ============================================================
  // Basics
  // ============================================================
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function randomColor() { return PALETTE[Math.floor(Math.random() * PALETTE.length)].hex; }
  function isHex(c) { return PALETTE.some(function (p) { return p.hex === c; }); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function showBanner(message) {
    els.banner.textContent = message;
    els.banner.hidden = false;
  }

  function stamp(state) {
    var el = els.saveState;
    el.classList.remove('busy', 'bad');
    if (state === 'busy') { el.textContent = 'SAVING…'; el.classList.add('busy'); }
    else if (state === 'bad') { el.textContent = 'NOT SAVED'; el.classList.add('bad'); }
    else { el.textContent = 'SAVED'; }
    el.classList.remove('stamp-in');
    void el.offsetWidth;
    el.classList.add('stamp-in');
  }

  function validSketch(v) {
    return typeof v === 'string' && v.indexOf('data:image/png;base64,') === 0 && v.length < 2000000 ? v : '';
  }

  function validObjs(v) {
    if (!Array.isArray(v)) return [];
    var out = [];
    var num = function (x) { return typeof x === 'number' && isFinite(x) ? Math.max(-5000, Math.min(5000, x)) : 0; };
    v.slice(0, 400).forEach(function (o) {
      if (!o || typeof o.id !== 'string' || typeof o.t !== 'string') return;
      var r = { id: o.id.replace(/[^a-z0-9]/gi, '').slice(0, 24), t: o.t, c: /^#[0-9a-f]{6}$/i.test(o.c) ? o.c : '#1f2328', s: Math.max(1, Math.min(24, num(o.s) || 4)), label: typeof o.label === 'string' ? o.label.slice(0, 200) : '' };
      if (['rect', 'round', 'diamond', 'ellipse'].indexOf(o.t) !== -1) { r.x = num(o.x); r.y = num(o.y); r.w = Math.max(10, num(o.w)); r.h = Math.max(10, num(o.h)); }
      else if (o.t === 'text') { r.x = num(o.x); r.y = num(o.y); }
      else if (o.t === 'line' || o.t === 'arrow') {
        r.x1 = num(o.x1); r.y1 = num(o.y1); r.x2 = num(o.x2); r.y2 = num(o.y2);
        r.a = typeof o.a === 'string' ? o.a : null; r.b = typeof o.b === 'string' ? o.b : null;
      } else return;
      out.push(r);
    });
    return out;
  }

  function isValid(n) {
    return n && typeof n.id === 'string' && typeof n.text === 'string' && typeof n.updated === 'number';
  }

  // Safety copies: once a day the saved notes are copied to two rolling backups (skipped when they would be too big for the browser's storage).
  function rollBackup(raw) {
    try {
      if (!raw || raw.length > 1500000) return;
      var meta = JSON.parse(localStorage.getItem(KEY + '.bak.meta') || '{}');
      var day = new Date().toDateString();
      if (meta.day === day) return;
      var b1 = localStorage.getItem(KEY + '.bak1');
      if (b1) localStorage.setItem(KEY + '.bak2', b1);
      localStorage.setItem(KEY + '.bak1', raw);
      localStorage.setItem(KEY + '.bak.meta', JSON.stringify({ day: day, at: Date.now(), at2: meta.at || 0 }));
    } catch (_) {}
  }
  // The copies on offer in Settings: [{ label, key, count }]
  function savedCopies() {
    var meta = {};
    try { meta = JSON.parse(localStorage.getItem(KEY + '.bak.meta') || '{}'); } catch (_) {}
    var defs = [['.bak1', 'Daily copy' + (meta.at ? ' (' + formatDate(meta.at) + ')' : '')], ['.bak2', 'Older daily copy' + (meta.at2 ? ' (' + formatDate(meta.at2) + ')' : '')], ['.corrupt', 'Notes that could not be read'], ['.corrupt2', 'Earlier notes that could not be read'], ['.dropped', 'Notes that were skipped as damaged']];
    var out = [];
    defs.forEach(function (d) {
      var raw = null, count = 0;
      try { raw = localStorage.getItem(KEY + d[0]); } catch (_) {}
      if (!raw) return;
      try { var v = JSON.parse(raw); count = Array.isArray(v) ? v.length : (v && Array.isArray(v.notes) ? v.notes.length : 0); } catch (_) {}
      out.push({ label: d[1], key: KEY + d[0], count: count, readable: count > 0 });
    });
    return out;
  }

  function load() {
    var raw = null;
    try {
      raw = localStorage.getItem(KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.notes)) throw new Error('Unexpected data');
      var droppedNotes = data.notes.filter(function (n) { return !isValid(n); });
      if (droppedNotes.length) { try { localStorage.setItem(KEY + '.dropped', JSON.stringify(droppedNotes)); } catch (_) {} }
      rollBackup(raw);
      notes = data.notes.filter(isValid).map(function (n) {
        return { id: n.id, text: n.text, updated: n.updated, color: isHex(n.color) ? n.color : randomColor(), title: typeof n.title === 'string' ? n.title.slice(0, 120) : '', pinned: n.pinned === true, sketch: validSketch(n.sketch), sketchBase: validSketch(n.sketchBase), sketchObjs: validObjs(n.sketchObjs), group: typeof n.group === 'string' ? cleanGroupName(n.group) : '', images: validImages(n.images), hl: validHl(n.hl), mind: validMind(n.mind), font: validFont(n.font), untitledNo: n.untitledNo > 0 && n.untitledNo % 1 === 0 ? n.untitledNo : 0, order: typeof n.order === 'number' ? n.order : 0, sid: typeof n.sid === 'string' ? n.sid : undefined, sbase: typeof n.sbase === 'string' ? n.sbase : undefined, srev: typeof n.srev === 'number' ? n.srev : undefined, sby: typeof n.sby === 'string' ? n.sby : undefined };
      });
      notes.forEach(function (n) { n.images = usedImages(n); });
      assignUntitled();
      groups = Array.isArray(data.groups) ? data.groups.filter(function (g) { return typeof g === 'string' && cleanGroupName(g); }).map(cleanGroupName) : [];
      activeId = typeof data.activeId === 'string' ? data.activeId : null;
      graphLinks = Array.isArray(data.graphLinks) ? data.graphLinks.filter(function (l) { return Array.isArray(l) && l.length === 2 && typeof l[0] === 'string' && typeof l[1] === 'string' && l[0] !== l[1]; }).map(function (l) { return [l[0], l[1]]; }) : [];
    } catch (e) {
      notes = [];
      activeId = null;
      try {
        if (raw) {
          var prevCorrupt = localStorage.getItem(KEY + '.corrupt');
          if (prevCorrupt && prevCorrupt !== raw) localStorage.setItem(KEY + '.corrupt2', prevCorrupt);
          localStorage.setItem(KEY + '.corrupt', raw);
        }
      } catch (_) {}
      showBanner('Your saved notes could not be read. A copy was kept: open Settings, Your notes, Restore a saved copy.');
    }
  }

  // Links between notes are written as [[Title]]. When a note's title changes (for example a blank "Untitled" note
  // gets its first line typed), the [[links]] in other notes follow it, so "Linked from" never goes missing.
  var lastTitles = {};
  function snapTitles() { notes.forEach(function (n) { if (!(n.id in lastTitles)) lastTitles[n.id] = titleOf(n, true); }); }
  function followRenamedNotes() {
    var changed = false;
    notes.forEach(function (n) {
      var now = titleOf(n, true), was = lastTitles[n.id];
      if (was === undefined) { lastTitles[n.id] = now; return; }
      if (was === now) return;
      if (/^Untitled( \d+)?$/.test(now) || /[\[\]|]/.test(now)) return;          // emptied or unsafe: keep tracking the old name
      lastTitles[n.id] = now;
      var wl = was.toLowerCase();
      if (notes.some(function (o) { return o.id !== n.id && titleOf(o, true).toLowerCase() === wl; })) return;   // another note has that name: ambiguous
      notes.forEach(function (o) {
        if (o.id === n.id || typeof o.text !== 'string' || o.text.indexOf('[[') < 0) return;
        var t = o.text.replace(/\[\[([^\[\]\n]+?)\]\]/g, function (m, inner) {
          var parts = inner.split('|');
          if (parts[0].trim().toLowerCase() !== wl) return m;
          return '[[' + now + (parts.length > 1 ? '|' + parts.slice(1).join('|') : '') + ']]';
        });
        if (t !== o.text) { o.text = t; changed = true; }
      });
    });
    return changed;
  }

  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    try { assignUntitled(); if (followRenamedNotes()) { renderList(); } } catch (e) {}
    try {
      localStorage.setItem(KEY, JSON.stringify({ notes: notes, activeId: activeId, groups: groups, graphLinks: cleanGraphLinks() }));
      stamp('ok');
      if (window.__stickyPush) window.__stickyPush();
      if (window.__shareSync) window.__shareSync();
    } catch (e) {
      stamp('bad');
      showBanner('Could not save your notes. Changes will be lost when you close this page.');
    }
  }

  function saveSoon() {
    if (!els.saveState.classList.contains('busy')) stamp('busy');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 300);
  }

  function getNote(id) {
    for (var i = 0; i < notes.length; i++) if (notes[i].id === id) return notes[i];
    return null;
  }

  function sorted() {
    var manual = settings.sort === 'manual';
    return notes.slice().sort(function (a, b) {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (manual && (a.order || 0) !== (b.order || 0)) return (a.order || 0) - (b.order || 0);
      return b.updated - a.updated;
    });
  }

  // A number that puts a note at the top when the list is in "my order".
  function topOrder() {
    var m = 0;
    notes.forEach(function (n) { if ((n.order || 0) < m) m = n.order; });
    return m - 1;
  }

  // Move note `id` to sit before/after note `targetId`, and remember that order.
  function reorderNote(id, targetId, after) {
    if (id === targetId) return;
    var list = sorted().filter(function (n) { return n.id !== id; });
    var moving = getNote(id);
    var at = -1;
    list.forEach(function (n, i) { if (n.id === targetId) at = i; });
    if (!moving || at < 0) return;
    list.splice(at + (after ? 1 : 0), 0, moving);
    list.forEach(function (n, i) { n.order = i; });
    if (settings.sort !== 'manual') { settings.sort = 'manual'; saveSettings(); hint('list is now in your own order'); }
    renderList();
    saveSoon();
  }

  function moveNoteBy(id, dir) {
    var list = sorted();
    var i = list.map(function (n) { return n.id; }).indexOf(id);
    var j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    reorderNote(id, list[j].id, dir > 0);
    announce('moved to position ' + (j + 1) + ' of ' + list.length);
  }

  // Drop the marks of real pairs only (same rules the note itself uses), so C++, 2**3, x==y, snake__case and a lone ` stay as typed.
  function stripPairs(t) {
    t = t.replace(/`([^`\n]+)`/g, '$1').replace(/(?<!\w)__(?!_)(.+?)__(?!\w)/g, '$1');
    // leftover marks (a format whose text was deleted, like ++**++ or ******) show nothing
    if (typeof FMT_RULES !== 'undefined' && FMT_RULES) FMT_RULES.forEach(function (r) { t = t.replace(r.rx, function (m, g) { return /^[\s*+~=]*$/.test(g) ? g.replace(/[*+~=]/g, '') : g; }); });
    t = t.replace(/\*{4,}|(?<!\w)\+{4,}|~{4,}|={4,}/g, '');
    return t;
  }
  // Notes without a title of their own are "Untitled 1", "Untitled 2" ... like Notepad++'s "new 1". A new note takes the
  // lowest number nobody is using; a note keeps its number until you type a title (which frees the number).
  function assignUntitled() {
    var used = {};
    notes.forEach(function (n) {
      if ((n.title || '').trim()) { n.untitledNo = 0; return; }
      var k = n.untitledNo;
      if (k > 0 && !used[k]) used[k] = true; else n.untitledNo = 0;
    });
    notes.forEach(function (n) {
      if ((n.title || '').trim() || n.untitledNo > 0) return;
      var k = 1; while (used[k]) k++;
      used[k] = true; n.untitledNo = k;
    });
  }
  function titleOf(note, full, skipOwn) {
    var own = skipOwn ? '' : (note.title || '').trim();
    if (own) return !full && own.length > 40 ? own.slice(0, 40) + '…' : own;
    if (!skipOwn) {
      if (!(note.untitledNo > 0)) assignUntitled();
      return 'Untitled ' + (note.untitledNo || 1);
    }
    var lines = note.text.split('\n');
    for (var i = 0; i < lines.length; i++) {
      var t = lines[i].trim();
      var p = parseLine(t);
      if (p) t = p.body.trim();
      t = t.replace(/^#{1,6}\s+/, '');
      t = stripPairs(t);
      if (/^!\[[^\]]*\]\([^)]*\)$/.test(t)) continue;
      t = t.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, function (m, a1, b1) { return b1 || a1; }).replace(/\[([^\]]+)\]\((?:https?:\/\/|www\.|mailto:)[^)]*\)/gi, '$1').trim();
      if (t) return !full && t.length > 40 ? t.slice(0, 40) + '…' : t;
    }
    return 'Untitled';
  }

  function previewOf(note) {
    var lines = note.text.split('\n');
    var seen = false;
    var rest = [];
    for (var i = 0; i < lines.length; i++) {
      var t = lines[i].trim();
      if (!t) continue;
      rest.push(t);
    }
    var joined = rest.join(' ').replace(/!\[([^\]]*)\]\([^)]*\)/g, '[image]').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/(^|\s)#{1,6}\s+/g, '$1').replace(/(^|\s)[-*+]\s\[[ xX]\]\s/g, '$1').replace(/(^|\s)[-*+]\s/g, '$1').replace(/(^|\s)>\s/g, '$1');
    joined = stripPairs(joined);
    return joined ? (joined.length > 90 ? joined.slice(0, 90) + '…' : joined) : 'Nothing written yet';
  }

  function formatDate(ts) {
    try { return new Date(ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); }
    catch (e) { return new Date(ts).toLocaleString(); }
  }

  function formatWhen(ts) {
    try { return new Date(ts).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    catch (e) { return new Date(ts).toLocaleString(); }
  }

  function formatListDate(ts) {
    try {
      var d = new Date(ts);
      var now = new Date();
      var day = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
      var diff = Math.round((day(now) - day(d)) / 86400000);
      if (diff === 0) return 'Today, ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      if (diff === 1) return 'Yesterday';
      return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch (e) { return formatDate(ts); }
  }

  var hintTimer = null;
  function announce(msg) {
    els.live.textContent = '';
    setTimeout(function () { els.live.textContent = msg; }, 30);
  }

  function hint(msg) {
    announce(msg);
    els.updated.textContent = msg;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(renderStatus, 4000);
  }

  // ============================================================
  // Rendering
  // ============================================================
  function setFilter(pinnedOnly) {
    filterPinned = pinnedOnly;
    els.tabAll.setAttribute('aria-pressed', pinnedOnly || filterGroup ? 'false' : 'true');
    els.tabPinned.setAttribute('aria-pressed', pinnedOnly ? 'true' : 'false');
    renderList();
  }

  // Projects you folded away in the note list (remembered between visits).
  var COLLAPSE_KEY = 'notepad.collapsedGroups.v1' + profSuffix(profiles.current);
  function collapsedGroups() { try { return JSON.parse(localStorage.getItem(COLLAPSE_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function setGroupCollapsed(g, on) {
    var m = collapsedGroups();
    if (on) m[g] = true; else delete m[g];
    try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify(m)); } catch (e) {}
    renderList();
  }
  function setAllGroupsCollapsed(on) {
    var m = {};
    if (on) allGroups().concat(['']).forEach(function (g) { m[g] = true; });
    try { localStorage.setItem(COLLAPSE_KEY, JSON.stringify(m)); } catch (e) {}
    var o = {};
    if (!on) allGroups().concat(['']).forEach(function (g) { o[g] = true; });
    try { localStorage.setItem(STACK_KEY, JSON.stringify(o)); } catch (e) {}
    renderList();
    hint(on ? 'all projects collapsed' : 'all projects expanded');
  }
  // Sticky stacks: each project shows as a pile of sticky notes; click a pile to fan it out into its notes.
  var STACK_KEY = 'notepad.openStacks.v1' + profSuffix(profiles.current);
  function openStacks() { try { return JSON.parse(localStorage.getItem(STACK_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function setStackOpen(g, on) {
    var m = openStacks();
    if (on) m[g] = true; else delete m[g];
    try { localStorage.setItem(STACK_KEY, JSON.stringify(m)); } catch (e) {}
    renderList();
  }
  function makeStack(g, members) {
    var li = document.createElement('li');
    li.className = 'stack-li' + (members.length < 2 ? ' single' : '');
    li.style.setProperty('--card', colorOf({ id: '', group: g || 'No project' }));
    makeDropTarget(li, g);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'stack' + (members.some(function (x) { return x.id === activeId; }) ? ' has-active' : '');
    btn.setAttribute('aria-expanded', 'false');
    btn.title = 'Open the ' + (g || UNGROUPED) + ' stack (' + members.length + ' notes)';
    var nm = document.createElement('span');
    nm.className = 'st-name';
    nm.textContent = g || UNGROUPED;
    var ct = document.createElement('span');
    ct.className = 'st-count';
    ct.textContent = String(members.length);
    var sub = document.createElement('span');
    sub.className = 'st-sub';
    sub.textContent = titleOf(members[0]) + (members.length > 1 ? ' \u00B7 +' + (members.length - 1) + ' more' : '');
    btn.appendChild(nm);
    btn.appendChild(ct);
    btn.appendChild(sub);
    btn.addEventListener('click', function () { setStackOpen(g, true); });
    li.appendChild(btn);
    return li;
  }

  function makeItemLi(n) {
    var li = document.createElement('li');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'item' + (n.id === activeId ? ' active' : '') + (n.id === freshId ? ' pop' : '');
    btn.style.setProperty('--card', colorOf(n));

    var top = document.createElement('span');
    top.className = 'item-top';
    var title = document.createElement('span');
    title.className = 'item-title';
    setMarked(title, titleOf(n), searchTerm());
    top.appendChild(title);
    if (n.pinned) {
      var pin = document.createElement('span');
      pin.className = 'pin';
      pin.textContent = 'PINNED';
      top.appendChild(pin);
    }

    var preview = document.createElement('span');
    preview.className = 'item-preview';
    setMarked(preview, previewOf(n), searchTerm());

    var date = document.createElement('span');
    date.className = 'item-date';
    date.textContent = formatListDate(n.updated) + (n.sketch ? ' \u00B7 \u270E sketch' : '');

    btn.appendChild(top);
    btn.appendChild(preview);
    if (n.group) {
      var badge = document.createElement('span');
      badge.className = 'item-proj';
      badge.style.setProperty('--c', colorOf({ id: '', group: n.group }));
      badge.textContent = n.group;
      badge.title = 'Project: ' + n.group;
      btn.appendChild(badge);
    }
    btn.appendChild(date);
    if (n.sid && window.__shareBadge) { var sb = window.__shareBadge(n); if (sb) btn.appendChild(sb); }
    btn.addEventListener('click', function (e) { if (e.shiftKey) { openInSplit(n.id); return; } select(n.id); });
    btn.addEventListener('keydown', function (e) {
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        moveNoteBy(n.id, e.key === 'ArrowUp' ? -1 : 1);
        var again = els.list.querySelector('[data-note="' + n.id + '"]');
        if (again) again.focus();
      }
    });
    btn.addEventListener('dblclick', function () { startRename(n.id); });
    btn.setAttribute('data-note', n.id);
    li.appendChild(btn);
    li.appendChild(itemActions(n));
    // Bin on the right of every note, always visible: delete without opening the note.
    var bin = itemAction('Delete ' + titleOf(n), 'i-trash', function () { deleteNote(n.id); });
    bin.classList.add('item-bin', 'danger');
    li.appendChild(bin);
    li.draggable = true;
    wireDrag(li, n.id);
    return li;
  }

  // Dropping a note (from the list or the tab bar) on a project, its header, its stack or its empty slot puts it in that project.
  function dragNoteId() { return dragId || (tabDrag && tabDrag.id) || null; }
  function makeDropTarget(el, g) {
    el.addEventListener('dragover', function (e) { if (!dragNoteId()) return; e.preventDefault(); el.classList.add('drop-into'); });
    el.addEventListener('dragleave', function (e) { if (!e.relatedTarget || !el.contains(e.relatedTarget)) el.classList.remove('drop-into'); });
    el.addEventListener('drop', function (e) {
      var nid = dragNoteId();
      if (!nid) return;
      e.preventDefault(); e.stopPropagation();
      el.classList.remove('drop-into');
      dragId = null; tabDrag = null;
      moveNoteToGroup(nid, g);
      hint(g ? 'moved to ' + g : 'removed from its project');
    });
  }

  function makeDropHint(g) {
    var li = document.createElement('li');
    li.className = 'proj-empty';
    li.textContent = g ? 'Drop notes here' : 'Drop a note here to take it out of its project';
    makeDropTarget(li, g);
    return li;
  }

  function makeProjHead(g, count, shut, stacked) {
    var hd = document.createElement('li');
    hd.className = 'proj-head';
    hd.setAttribute('role', 'presentation');
    var hdot = document.createElement('span');
    hdot.className = 'gdot';
    hdot.style.setProperty('--c', g ? colorOf({ id: '', group: g }) : 'transparent');
    hdot.hidden = !g;
    var hn = document.createElement('span');
    hn.className = 'proj-name';
    hn.textContent = g || UNGROUPED;
    var hc = document.createElement('span');
    hc.className = 'proj-count';
    hc.textContent = String(count);
    var tg = document.createElement('button');
    tg.type = 'button';
    tg.className = 'proj-toggle';
    tg.setAttribute('aria-expanded', shut ? 'false' : 'true');
    tg.title = shut ? 'Show the notes in this project' : 'Collapse this project';
    var car = document.createElement('span');
    car.className = 'proj-caret';
    car.setAttribute('aria-hidden', 'true');
    car.textContent = shut ? '\u25B8' : '\u25BE';
    tg.appendChild(car);
    tg.appendChild(hdot);
    tg.appendChild(hn);
    tg.appendChild(hc);
    tg.addEventListener('click', function () {
      if (stacked) setStackOpen(g, false); else setGroupCollapsed(g, !collapsedGroups()[g]);
    });
    hd.appendChild(tg);
    if (g) {
      var acts = document.createElement('span');
      acts.className = 'proj-acts';
      acts.appendChild(itemAction('Rename ' + g, 'i-edit', function () { groupPrompt('Rename this project', g, function (v) { renameGroup(g, v); }); }));
      var del = itemAction('Remove the project ' + g, 'i-trash', function () { deleteGroup(g); });
      del.classList.add('danger');
      acts.appendChild(del);
      hd.appendChild(acts);
    }
    makeDropTarget(hd, g);
    return hd;
  }

  function renderList() {
    // Notes with no project are listed together as "Ungrouped".
    function sec(n) { return n.group || ''; }
    var raw = els.search.value.trim();
    var q = raw.charAt(0) === ':' ? '' : raw.toLowerCase();
    var shown = sorted().filter(function (n) {
      if (filterPinned && !n.pinned) return false;
      if (window.__shareOnly && !n.sid) return false;
      if (filterGroup && n.group !== filterGroup) return false;
      return !q || (n.text + ' ' + sec(n)).toLowerCase().indexOf(q) !== -1;
    });

    els.list.textContent = '';
    // Pinned notes come first, above every project. Two or more are grouped under a "Pinned" heading.
    var everyShown = shown;
    if (!filterPinned && !filterGroup) {
      var pins = shown.filter(function (n) { return n.pinned; });
      if (pins.length) {
        if (pins.length > 1) {
          var ph = document.createElement('li');
          ph.className = 'proj-head pinned-head';
          ph.setAttribute('role', 'presentation');
          var pt = document.createElement('span');
          pt.className = 'proj-toggle';
          var pn = document.createElement('span');
          pn.className = 'proj-name';
          pn.textContent = '\uD83D\uDCCC Pinned';
          var pc = document.createElement('span');
          pc.className = 'proj-count';
          pc.textContent = String(pins.length);
          pt.appendChild(pn); pt.appendChild(pc);
          ph.appendChild(pt);
          els.list.appendChild(ph);
        }
        pins.forEach(function (n) { els.list.appendChild(makeItemLi(n)); });
        shown = shown.filter(function (n) { return !n.pinned; });
      }
    }
    // Project by project: a heading for each project, then its notes ("No project" last).
    var sectioned = !filterGroup && shown.some(function (n) { return sec(n); });
    if (sectioned) {
      var order = allGroups().concat(['']);
      shown = order.reduce(function (acc, g) {
        return acc.concat(shown.filter(function (n) { return sec(n) === g; }));
      }, []);
    }
    var closedGroups = collapsedGroups();
    var stacked = sectioned && !q;
    var openS = openStacks();
    var browsing = !q && !filterPinned && !filterGroup;
    function closedOf(g) { return stacked ? !openS[g] : (!q && !!closedGroups[g]); }
    (sectioned ? allGroups().concat(['']) : [null]).forEach(function (g) {
      var members = sectioned ? shown.filter(function (x) { return sec(x) === g; }) : shown;
      if (sectioned) {
        var none = !members.length;
        if (none && !browsing) return;
        var shut = closedOf(g) && !none;
        if (stacked && shut) { els.list.appendChild(makeStack(g, members)); return; }
        els.list.appendChild(makeProjHead(g, members.length, shut, stacked));
        if (shut) return;
        if (none) els.list.appendChild(makeDropHint(g));
      }
      members.forEach(function (n) { els.list.appendChild(makeItemLi(n)); });
    });
    freshId = null;
    els.empty.hidden = everyShown.length > 0;
    els.empty.textContent = filterPinned && !q ? 'No pinned notes yet. Pin one from the editor.' : filterGroup && !q ? 'No notes in this project yet.' : 'Nothing matches. Try a different word.';
    els.countAll.textContent = String(notes.length);
    els.countPinned.textContent = String(notes.filter(function (n) { return n.pinned; }).length);
    renderPanes();
    snapTitles();
    renderNoteLinks();
    paintSearch();
  }

  function itemAction(label, icon, fn) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip icon';
    b.setAttribute('aria-label', label);
    b.title = label;
    b.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#' + icon + '"/></svg>';
    b.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
    return b;
  }

  // Rename or pin a note straight from the list, without opening it.
  function itemActions(n) {
    var box = document.createElement('span');
    box.className = 'item-actions';
    box.appendChild(itemAction('Rename ' + titleOf(n), 'i-edit', function () { startRename(n.id); }));
    box.appendChild(itemAction(n.pinned ? 'Unpin ' + titleOf(n) : 'Pin ' + titleOf(n), 'i-pin', function () { togglePin(n.id); }));
    return box;
  }

  // Change a note's title from the list, without opening the note. The title is the note's own title.
  function setTitle(note, title) {
    title = title.replace(/\s+/g, ' ').trim();
    if (!title) return false;
    note.title = title;
    note.updated = Date.now();
    return true;
  }

  function startRename(id) {
    var note = getNote(id);
    var btn = els.list.querySelector('[data-note="' + id + '"]');
    if (!note || !btn) return;
    var li = btn.parentNode;
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'rename ask-time';
    input.value = (note.title || '').trim() ? titleOf(note).replace(/\u2026$/, '') : '';
    input.setAttribute('aria-label', 'Note title');
    var done = false;
    function finish(save) {
      if (done) return;
      done = true;
      if (save && setTitle(note, input.value)) {
        if (note.id === activeId) showText(note);
        renderStatus();
        saveSoon();
        hint('title changed');
      }
      renderList();
    }
    input.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('blur', function () { finish(true); });
    input.addEventListener('click', function (e) { e.stopPropagation(); });
    li.draggable = false;
    li.appendChild(input);
    input.focus();
    input.select();
  }

  var dragId = null;
  function wireDrag(li, id) {
    li.addEventListener('dragstart', function (e) {
      dragId = id;
      li.classList.add('dragging');
      try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); } catch (x) {}
    });
    li.addEventListener('dragend', function () {
      dragId = null;
      Array.prototype.forEach.call(els.list.children, function (c) { c.classList.remove('dragging', 'drop-before', 'drop-after'); });
    });
    li.addEventListener('dragover', function (e) {
      if (!dragId || dragId === id) return;
      e.preventDefault();
      var r = li.getBoundingClientRect();
      var after = e.clientY > r.top + r.height / 2;
      li.classList.toggle('drop-after', after);
      li.classList.toggle('drop-before', !after);
    });
    li.addEventListener('dragleave', function () { li.classList.remove('drop-before', 'drop-after'); });
    li.addEventListener('drop', function (e) {
      if (!dragId) return;
      e.preventDefault();
      var r = li.getBoundingClientRect();
      var moved = dragId;
      dragId = null;
      var mv = getNote(moved), tg = getNote(id);
      if (mv && tg && (mv.group || '') !== (tg.group || '')) moveNoteToGroup(moved, tg.group || '', true);
      reorderNote(moved, id, e.clientY > r.top + r.height / 2);
    });
  }

  // Dictation: speech to text typed at the caret (needs a browser speech service).
  var recog = null;
  function toggleMic() {
    // In the desktop app the mic presses Win+H for you: Windows voice typing listens and types into the note.
    if (window.likhoji && window.likhoji.voiceTyping) {
      els.text.focus();
      els.micBtn.setAttribute('aria-pressed', 'true');
      hint('opening Windows voice typing… speak when the mic appears');
      // let the menu close and the note take focus first, so Windows types into the note
      setTimeout(function () {
        els.text.focus();
        window.likhoji.voiceTyping().then(function (ok) {
          if (!ok) hint('could not start voice typing. Press Win+H yourself');
          setTimeout(function () { els.micBtn.setAttribute('aria-pressed', 'false'); }, 1500);
        });
      }, 250);
      return;
    }
    var SR =window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { hint('dictation is not available in this app. Try Windows voice typing: Win+H'); return; }
    if (recog) { recog.stop(); return; }
    var r = new SR();
    r.continuous = true;
    r.interimResults = false;
    r.lang = navigator.language || 'en-US';
    r.onresult = function (ev) {
      for (var i = ev.resultIndex; i < ev.results.length; i++) {
        if (!ev.results[i].isFinal) continue;
        var t = ev.results[i][0].transcript.trim();
        if (!t) continue;
        var ta = els.text;
        var pos = ta.selectionEnd;
        var pre = pos > 0 && !/\s/.test(ta.value.charAt(pos - 1)) ? ' ' : '';
        replaceRange(pos, pos, pre + t);
      }
    };
    r.onerror = function (ev) {
      var m = ev.error === 'not-allowed' || ev.error === 'service-not-allowed' ? 'microphone is blocked. Allow it, or use Win+H' : ev.error === 'network' ? 'dictation needs an internet connection (or use Win+H)' : ev.error === 'no-speech' ? 'did not hear anything' : 'dictation stopped (' + ev.error + ')';
      hint(m);
    };
    r.onend = function () {
      recog = null;
      els.micBtn.setAttribute('aria-pressed', 'false');
    };
    try { r.start(); recog = r; els.micBtn.setAttribute('aria-pressed', 'true'); els.text.focus(); hint('listening… press the mic again to stop'); }
    catch (e) { hint('could not start the microphone'); }
  }

  function renderStatus() {
    var note = getNote(activeId);
    var text = note ? note.text : '';
    var words = text.trim() ? text.trim().split(/\s+/).length : 0;
    var total = 0;
    var done = 0;
    text.split('\n').forEach(function (l) {
      var p = parseLine(l);
      if (p && p.kind === 'check') { total++; if (p.checked) done++; }
    });
    els.counts.textContent = words + (words === 1 ? ' word' : ' words') + ' · ' + text.length + ' chars' +
      (total ? ' · ' + done + '/' + total + ' done' : '');
    els.updated.textContent = note ? 'last edited ' + (note.sid && note.sby ? 'by ' + note.sby + ' ' : '') + formatDate(note.updated) : '';
  }

  function renderNoteChrome() {
    var note = getNote(activeId);
    if (!note) return;
    document.body.style.setProperty('--note', colorOf(note));
    var label = note.pinned ? 'Unpin note' : 'Pin note';
    els.pinBtn.setAttribute('aria-pressed', note.pinned ? 'true' : 'false');
    els.pinBtn.setAttribute('aria-label', label);
    els.pinBtn.title = label;
    renderGroupChrome();
  }

  function togglePin(id) {
    var note = getNote(typeof id === 'string' ? id : activeId);
    if (!note) return;
    note.pinned = !note.pinned;
    renderNoteChrome();
    renderList();
    saveSoon();
  }

  function select(id) {
    var note = getNote(id);
    if (!note) return;
    trackPane(id);
    activeId = id;
    showText(note);
    renderNoteChrome();
    renderList();
    renderStatus();
    renderPad();
    refreshPreview();
    renderShots(true);
    renderLinks(true);
    saveSoon();
    if (!previewing) els.text.focus();
  }

  var skipTab = false;                       // a note made outside the tab bar stays out of it
  function newNote(force, group, asTab) {
    var current = getNote(activeId);
    if (force !== true && current && current.text === '') { els.text.focus(); return; }
    var note = { id: uid(), text: '', updated: Date.now(), color: '', pinned: false, group: typeof group === 'string' ? group : (filterGroup || ''), images: {}, order: topOrder() };
    notes.push(note);
    assignUntitled();
    els.search.value = '';
    freshId = note.id;
    skipTab = asTab !== true;
    try { select(note.id); } finally { skipTab = false; }
    if (window.Mascot) window.Mascot.react('new');
  }

  // A confirm box in the app's own style (replaces the browser's grey confirm dialog). Escape or Cancel keeps things as they are.
  function confirmAsk(message, yesLabel, onYes) {
    var yes = askButton(yesLabel, function () { hideAsk(); onYes(); }, true);
    var no = askButton('Cancel', hideAsk, false);
    showAsk(message, null, [no, yes]);
    els.ask.classList.add('ask-confirm');   // centred on the screen with a dimmed background
    yes.focus();
  }

  function deleteNote(id) {
    var note = getNote(typeof id === 'string' ? id : activeId);
    if (!note) return;
    confirmAsk('Delete \u201C' + titleOf(note) + '\u201D? This cannot be undone.', 'Delete', function () { doDeleteNote(note); });
  }

  function doDeleteNote(note) {
    if (!getNote(note.id)) return;
    if (window.Mascot) window.Mascot.react('del');
    var wasActive = note.id === activeId;
    notes = notes.filter(function (n) { return n.id !== note.id; });
    graphLinks = graphLinks.filter(function (l) { return l[0] !== note.id && l[1] !== note.id; });
    reminders = reminders.filter(function (r) { return r.noteId !== note.id; });
    saveReminders();
    if (!wasActive) { renderGroupBar(); renderList(); saveNow(); hint('note deleted'); return; }
    if (notes.length === 0) {
      activeId = null;
      newNote();
    } else {
      select(sorted()[0].id);
    }
    saveNow();
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function legacyCopy(txt, done) {
    var t = document.createElement('textarea');
    t.value = txt;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(t);
    if (ok) done(); else hint('could not copy');
  }

  function copyText() {
    var ta = els.text;
    var s = ta.selectionStart;
    var e = ta.selectionEnd;
    var txt = '', picked = false;
    // 1) text selected in the box you are typing in
    if (ta.offsetParent !== null && s !== e) { txt = ta.value.slice(s, e); picked = true; }
    // 2) text selected somewhere else on the page (formatted preview, a table, text across several parts of the note)
    if (!picked) {
      var sel = window.getSelection ? String(window.getSelection()) : '';
      if (sel && sel.trim() && els.doc.contains(window.getSelection().anchorNode)) { txt = sel; picked = true; }
    }
    // 3) nothing selected: the whole note (every part of it, not only the box the cursor is in), without the picture markers
    if (!picked) {
      var note = getNote(activeId);
      txt = (note ? composeDoc() : ta.value).replace(/!\[[^\]]*\]\(img:[a-z0-9]+\)\n?/gi, '').replace(/\n{3,}/g, '\n\n').trim();
    }
    if (!txt) { hint('nothing to copy'); return; }
    var done = function () { hint(picked ? 'copied the selection' : 'copied the whole note'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { legacyCopy(txt, done); });
    } else {
      legacyCopy(txt, done);
    }
  }

  function setFocusMode(on) {
    // Focus mode: only the note and the search box. Leaving it brings the list back.
    var wasZen = document.body.classList.contains('zen');
    document.body.classList.toggle('zen', on);
    document.body.classList.remove('editor-only');
    if (wasZen && !on && window.Weather && window.Mascot && /^(spidy|all)$/.test(window.Mascot.mode())) setTimeout(function () { window.Weather.webStorm(3000); }, 150);   // leaving focus: Spidy's 3-second web show
    if (window.Study) window.Study.set(on);                  // the chosen mascots sit down and study while you focus
    if (!on && window.Mascot && window.Mascot.comeBack) setTimeout(window.Mascot.comeBack, 80);
    els.focusBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    els.focusLabel.textContent = on ? 'Exit focus' : 'Focus';
    var fu = els.focusBtn.querySelector('use'); if (fu) fu.setAttribute('href', on ? '#i-x' : '#i-target');
    els.focusBtn.title = on ? 'Leave focus mode (Esc)' : 'Focus mode: hide everything but the note';
    if (on) els.text.focus();
  }

  // ============================================================
  // Editing: lists, tick, move, merge
  // ============================================================
  // ============================================================
  // The note is a flowing page: text sections with pictures and sketches sitting between them, in order.
  // Pictures are stored in note.text as "![name](img:id)" lines; here each one is drawn in place.
  // ============================================================
  var IMG_LINE = /^[ \t]*!\[([^\]]*)\]\(img:([a-z0-9]+)\)[ \t]*$/i;
  var PLACEHOLDER = baseTa.getAttribute('placeholder') || '';
  var segStyle = { v: 1, fscale: 1, family: '', tab: '4' };
  var padHost = null;   // set while a sketch is being drawn: { noteId, editId, blk }

  function styleSeg(ta) {
    var k = (segStyle.v || 1) * (segStyle.fscale || 1);
    ta.style.fontSize = k === 1 ? '' : (1.12 * k) + 'rem';
    ta.style.fontFamily = segStyle.family || '';
    ta.style.tabSize = segStyle.tab;
  }
  function growSeg(ta) {
    // An empty text box above the first link shrinks to one line. An empty one between two links folds away, so the
    // second link can sit beside the first; writing carries on after the last link.
    var nx = ta.nextElementSibling;
    var pv = ta.previousElementSibling;
    while (pv && !pv.classList.contains('seg') && !pv.classList.contains('blk') && pv !== els.pad) pv = pv.previousElementSibling;
    var nextIsLnk = !!nx && nx.classList.contains('lnk');
    ta.classList.toggle('pre-lnk', !ta.value && !pv && nextIsLnk);
    ta.classList.toggle('between-lnk', !ta.value && !!pv && pv.classList.contains('lnk') && nextIsLnk);
    ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; strikeSeg(ta); scheduleGutter();
  }

  // Ticked checklist lines are struck through, whole line. A textarea cannot style single lines, so the strokes are
  // painted as the textarea's background: a hidden copy of the text finds where each (wrapped) row of a ticked line sits.
  var strikeMeasure = null, strikeQueue = [], strikeRaf = 0;
  function strikeSeg(ta) {
    if (strikeQueue.indexOf(ta) === -1) strikeQueue.push(ta);
    if (!strikeRaf) strikeRaf = requestAnimationFrame(function () {
      strikeRaf = 0;
      var q = strikeQueue; strikeQueue = [];
      q.forEach(paintStrike);
    });
  }
  function paintStrike(ta) {
    if (!ta.isConnected) return;
    var v = ta.value;
    if (v.indexOf('\u2611') === -1 && v.indexOf('\u2714') === -1) { ta.style.removeProperty('--strike'); return; }
    var cs = getComputedStyle(ta);
    var W = ta.clientWidth, H = ta.clientHeight;
    if (!W || !H) return;
    if (!strikeMeasure) { strikeMeasure = document.createElement('div'); strikeMeasure.setAttribute('aria-hidden', 'true'); document.body.appendChild(strikeMeasure); }
    var m = strikeMeasure;
    m.style.cssText = 'position:absolute;left:-99999px;top:0;visibility:hidden;pointer-events:none;white-space:pre-wrap;overflow-wrap:break-word;word-wrap:break-word;box-sizing:border-box;margin:0;border:0;';
    m.style.width = W + 'px';
    ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'wordSpacing', 'lineHeight', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'tabSize', 'textTransform', 'textIndent'].forEach(function (k) { m.style[k] = cs[k]; });
    while (m.firstChild) m.removeChild(m.firstChild);
    var spans = [];
    var lines = v.split('\n');
    lines.forEach(function (line, i) {
      var p = parseLine(line);
      if (p && p.checked && p.body.length) {
        m.appendChild(document.createTextNode(line.slice(0, line.length - p.body.length)));
        var sp = document.createElement('span');
        sp.textContent = p.body;
        m.appendChild(sp);
        spans.push(sp);
      } else m.appendChild(document.createTextNode(line));
      if (i < lines.length - 1) m.appendChild(document.createTextNode('\n'));
    });
    var mr = m.getBoundingClientRect();
    var fs = parseFloat(cs.fontSize) || 16;
    var out = '';
    spans.forEach(function (sp) {
      Array.prototype.forEach.call(sp.getClientRects(), function (r) {
        if (r.width < 1) return;
        var y = (r.top - mr.top + r.height / 2 + fs * 0.06).toFixed(1);
        out += '<line x1="' + (r.left - mr.left).toFixed(1) + '" y1="' + y + '" x2="' + (r.right - mr.left).toFixed(1) + '" y2="' + y + '"/>';
      });
    });
    if (!out) { ta.style.removeProperty('--strike'); return; }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><g stroke="' + cs.color + '" stroke-opacity="0.7" stroke-width="1.8" stroke-linecap="round">' + out + '</g></svg>';
    ta.style.setProperty('--strike', 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")');
  }
  function segs() { return Array.prototype.filter.call(els.doc.children, function (c) { return c.classList.contains('seg'); }); }
  function growAll() { segs().forEach(growSeg); }
  function refreshSegStyles() { segs().forEach(styleSeg); growAll(); }

  // Grow as you type, and move between sections with the arrow keys at their edges.
  baseTa.addEventListener('input', function (e) { growSeg(e.target); });
  baseTa.addEventListener('keydown', function (e) {
    var ta = e.target;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.isComposing) return;
    if (ta.selectionStart !== ta.selectionEnd) return;
    var all = segs();
    var at = all.indexOf(ta);
    var go = null;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowRight') && ta.selectionStart === ta.value.length) go = all[at + 1];
    else if ((e.key === 'ArrowUp' || e.key === 'ArrowLeft') && ta.selectionStart === 0) go = all[at - 1];
    if (!go) return;
    e.preventDefault();
    go.focus();
    var end = (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? go.value.length : 0;
    go.setSelectionRange(end, end);
  });

  function makeSeg(value, reuse) {
    var ta = reuse || document.createElement('textarea');
    if (!reuse) {
      ta.className = 'text seg';
      ta.spellcheck = true;
      ta.setAttribute('aria-label', 'Note text');
      segListeners.forEach(function (l) { ta.addEventListener(l[0], l[1], l[2]); });
    }
    ta.rows = 1;
    ta.value = value;
    styleSeg(ta);
    return ta;
  }

  // The section you last clicked in is the one the toolbar and keyboard shortcuts work on.
  els.doc.addEventListener('focusin', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('seg')) els.text = e.target;
  });
  // Clicking the empty space under the note puts the cursor at the end.
  els.doc.addEventListener('mousedown', function (e) {
    if (e.target !== els.doc) return;
    var all = segs();
    var last = all[all.length - 1];
    if (!last) return;
    e.preventDefault();
    last.focus();
    last.setSelectionRange(last.value.length, last.value.length);
  });
  window.addEventListener('resize', growAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(growAll);

  function fixPlaceholder() {
    var all = segs();
    var only = all.length === 1 && !els.doc.querySelector('.blk');
    all.forEach(function (t, i) { t.placeholder = (only && i === 0) ? PLACEHOLDER : ''; });
  }

  function findBlock(id) {
    var blks = els.doc.querySelectorAll('.blk');
    for (var i = 0; i < blks.length; i++) if (blks[i].getAttribute('data-id') === id) return blks[i];
    return null;
  }

  // Pictures and sketches sit at the left with the text beside them (switch it off per picture with the button on it).
  var BESIDE_KEY = 'notepad.beside';
  function besideMap() { try { return JSON.parse(localStorage.getItem(BESIDE_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function isBeside(id) { return besideMap()[id] !== false; }
  function setBeside(id, on) {
    var m = besideMap();
    if (on) delete m[id]; else m[id] = false;
    try { localStorage.setItem(BESIDE_KEY, JSON.stringify(m)); } catch (e) {}
  }
  var besideTimer = 0;
  function layoutBeside() {
    cancelAnimationFrame(besideTimer);
    besideTimer = requestAnimationFrame(function () {
      var W = els.doc.clientWidth, overKeep = [];
      segs().forEach(function (t) {
        var pv = t.previousElementSibling;
        // a link shares its row with the text after it: the text starts beside the chip, and later lines return to the left edge
        if (pv && pv.classList.contains('lnk') && !t.classList.contains('between-lnk')) {
          // links with nothing but empty boxes between them share the row; the text after the last one starts beside them
          var chain = [pv], qq = pv;
          for (;;) {
            var sb = qq.previousElementSibling;
            if (sb && sb.classList.contains('seg') && sb.classList.contains('between-lnk')) {
              var sl = sb.previousElementSibling;
              if (sl && sl.classList.contains('lnk')) { chain.unshift(sl); qq = sl; continue; }
            }
            break;
          }
          chain.forEach(function (b) { b.classList.add('lnk-over'); });
          var tcs = getComputedStyle(t);
          var lh = parseFloat(tcs.lineHeight) || (parseFloat(tcs.fontSize) || 16) * 1.5;
          var room = Math.max(160, W * 0.72), used2 = 0, kept = [];
          for (var ci = chain.length - 1; ci >= 0; ci--) {
            var cc = chain[ci].querySelector('.lnk-a'), cw = cc ? cc.offsetWidth + 10 : 0;
            if (kept.length && used2 + cw > room) break;
            used2 += cw; kept.unshift(chain[ci]);
          }
          chain.forEach(function (b) { if (kept.indexOf(b) < 0) b.classList.remove('lnk-over'); });
          kept.forEach(function (b) { overKeep.push(b); });
          var xo = 0;
          kept.forEach(function (b) {
            var cc2 = b.querySelector('.lnk-a');
            b.style.setProperty('--lnk-top', Math.max(0, (parseFloat(tcs.paddingTop) || 0) + (lh - (cc2 ? cc2.offsetHeight : 0)) / 2) + 'px');
            b.style.setProperty('--lnk-left', xo + 'px');
            xo += (cc2 ? cc2.offsetWidth : 0) + 10;
          });
          t.style.textIndent = xo + 'px';
          t.style.width = '';
          t.classList.remove('beside-seg');
        } else if (pv && (pv.classList.contains('beside') && !pv.classList.contains('big'))) {
          var cs = getComputedStyle(pv);
          var padW = pv.classList.contains('lnk') ? parseFloat(getComputedStyle(els.doc).paddingLeft) + parseFloat(getComputedStyle(els.doc).paddingRight) : 0;
          var used = pv.offsetWidth + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight);
          // links sitting side by side on the same row: the text beside them has less room
          var q = pv.previousElementSibling;
          while (q && q.offsetTop === pv.offsetTop && (q.classList.contains('lnk') || q.classList.contains('between-lnk'))) {
            if (q.classList.contains('lnk')) { var cq = getComputedStyle(q); used += q.offsetWidth + parseFloat(cq.marginLeft) + parseFloat(cq.marginRight); }
            q = q.previousElementSibling;
          }
          var w = Math.max(110, W - padW - used - 3);
          t.style.width = w + 'px';
          t.classList.add('beside-seg');
        } else if (t.style.width) {
          t.style.width = '';
          t.classList.remove('beside-seg');
        }
        if (!(pv && pv.classList.contains('lnk') && !t.classList.contains('between-lnk'))) {
          t.style.textIndent = '';
        }
        growSeg(t);
      });
      Array.prototype.forEach.call(els.doc.querySelectorAll('.blk.lnk.lnk-over'), function (b) { if (overKeep.indexOf(b) < 0) b.classList.remove('lnk-over'); });
      if (typeof paintSearch === 'function') paintSearch();   // the link highlight layer must follow the text to its new place
    });
  }
  var besideRO = window.ResizeObserver ? new ResizeObserver(layoutBeside) : null;
  new MutationObserver(function (muts) {
    // the highlight layers are added and removed inside the doc too: ignore those, or this would repaint forever
    var real = muts.some(function (m) {
      return Array.prototype.concat.call([], Array.prototype.slice.call(m.addedNodes), Array.prototype.slice.call(m.removedNodes)).some(function (n) { return !(n.classList && (n.classList.contains('find-layer') || n.classList.contains('fmt-layer'))); });
    });
    if (real) layoutBeside();
  }).observe(els.doc, { childList: true });
  window.addEventListener('resize', layoutBeside);

  // One picture or sketch, drawn in the page.
  function makeBlock(note, p) {
    var fig = document.createElement('figure');
    fig.className = 'blk' + (isBeside(p.img) ? ' beside' : '');
    if (besideRO) besideRO.observe(fig);
    fig.setAttribute('data-id', p.img);
    fig.setAttribute('data-token', p.token);
    var sm = /^(.*?)\|(\d{2,4})$/.exec(p.alt);
    var baseAlt = sm ? sm[1] : p.alt;
    var width = sm ? parseInt(sm[2], 10) : 0;
    var sketch = /^sketch$/i.test(baseAlt);
    var mind = /^mind-?map$/i.test(baseAlt);
    var img = document.createElement('img');
    img.src = note.images[p.img];
    img.alt = sketch ? 'Sketch in this note. Click to enlarge.' : mind ? 'Mind map in this note. Click to enlarge.' : 'Picture in this note. Click to enlarge.';
    img.tabIndex = 0;
    img.draggable = false;
    var grow = function () { fig.classList.toggle('big'); };
    img.addEventListener('click', grow);
    img.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); grow(); } });
    if (sketch) img.addEventListener('dblclick', function () { openPad(p.img); });
    if (mind) img.addEventListener('dblclick', function () { if (window.MindMap) window.MindMap.open(); });

    // Size: drag the round handle in the corner, or use the - and + buttons. Saved in the picture's line as "name|width".
    var applyWidth = function () {
      img.style.width = width ? width + 'px' : '';
      fig.classList.toggle('sized', !!width);
    };
    var saveWidth = function () {
      fig.setAttribute('data-token', '![' + baseAlt + (width ? '|' + width : '') + '](img:' + p.img + ')');
      textChanged();
      refreshPreview();
    };
    var limit = function () { return Math.max(80, els.doc.clientWidth - 56); };
    var setWidth = function (n) { width = Math.max(60, Math.min(limit(), Math.round(n))); applyWidth(); };
    applyWidth();
    var step = function (mult) {
      var cur = width || img.getBoundingClientRect().width || 300;
      setWidth(cur * mult);
      saveWidth();
    };
    var bar = document.createElement('div');
    bar.className = 'blk-bar';
    if (sketch) {
      var ed = document.createElement('button');
      ed.type = 'button';
      ed.className = 'chip icon';
      ed.setAttribute('aria-label', 'Edit this sketch');
      ed.title = 'Edit this sketch';
      ed.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-pen"/></svg>';
      ed.addEventListener('click', function () { openPad(p.img); });
      bar.appendChild(ed);
      // Add another sketch straight below this one, so a note can hold as many sketches as you like.
      var more = document.createElement('button');
      more.type = 'button';
      more.className = 'chip icon';
      more.setAttribute('aria-label', 'Add another sketch below this one');
      more.title = 'Add another sketch below';
      more.textContent = '+✎';
      more.addEventListener('click', function () {
        if (padHost) closePad();
        if (!fig.parentNode) return;
        var nxt = fig.nextElementSibling;
        if (nxt && nxt.classList.contains('seg')) {
          els.text = nxt;
          nxt.setSelectionRange(0, 0);
        } else {
          var seg = makeSeg('');
          fig.after(seg);
          els.text = seg;
        }
        openPad(null);
      });
      bar.appendChild(more);
    }
    if (mind) {
      var med = document.createElement('button');
      med.type = 'button';
      med.className = 'chip icon';
      med.setAttribute('aria-label', 'Edit this mind map');
      med.title = 'Edit this mind map (then press Add to note to update this picture)';
      med.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-pen"/></svg>';
      med.addEventListener('click', function () { if (window.MindMap) window.MindMap.open(); });
      bar.appendChild(med);
    }
    [['\u2212', 'Smaller', 0.8], ['+', 'Bigger', 1.25]].forEach(function (d) {
      var sb = document.createElement('button');
      sb.type = 'button';
      sb.className = 'chip icon blk-size';
      sb.textContent = d[0];
      sb.setAttribute('aria-label', d[1] + ' picture');
      sb.title = d[1] + ' (or drag the corner handle)';
      sb.addEventListener('click', function () { step(d[2]); });
      bar.appendChild(sb);
    });
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'chip icon';
    x.setAttribute('aria-label', sketch ? 'Remove this sketch' : 'Remove this picture');
    x.title = sketch ? 'Remove sketch' : 'Remove picture';
    x.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';
    x.addEventListener('click', function () { removeImage(p.img); });
    bar.appendChild(x);
    // Four round handles, one on every corner. Dragging outward makes the picture bigger, inward smaller (the shape stays the same).
    var grips = [['tl', -1, -1], ['tr', 1, -1], ['bl', -1, 1], ['br', 1, 1]].map(function (c) {
      var grip = document.createElement('span');
      grip.className = 'blk-grip g-' + c[0];
      grip.title = 'Drag a corner to resize. Double-click for the original size.';
      grip.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        var startX = e.clientX, startY = e.clientY;
        var rect = img.getBoundingClientRect();
        var startW = rect.width, ratio = rect.height ? rect.width / rect.height : 1;
        try { grip.setPointerCapture(e.pointerId); } catch (err) {}
        var move = function (ev) {
          var dx = (ev.clientX - startX) * c[1], dy = (ev.clientY - startY) * c[2];
          setWidth(startW + (dx + dy * ratio) / 2);
        };
        var up = function () {
          grip.removeEventListener('pointermove', move);
          grip.removeEventListener('pointerup', up);
          grip.removeEventListener('pointercancel', up);
          saveWidth();
        };
        grip.addEventListener('pointermove', move);
        grip.addEventListener('pointerup', up);
        grip.addEventListener('pointercancel', up);
      });
      grip.addEventListener('dblclick', function () { width = 0; applyWidth(); saveWidth(); });
      return grip;
    });
    fig.appendChild(img);
    fig.appendChild(bar);
    grips.forEach(function (g) { fig.appendChild(g); });
    var side = document.createElement('button');
    side.type = 'button';
    side.className = 'chip icon';
    side.textContent = '\u21C4';
    var paintSide = function () {
      var on = fig.classList.contains('beside');
      side.title = on ? 'Text is beside this picture. Click to put it on its own line.' : 'Click to write beside this picture.';
      side.setAttribute('aria-label', side.title);
      side.setAttribute('aria-pressed', on ? 'true' : 'false');
    };
    side.addEventListener('click', function () {
      fig.classList.toggle('beside');
      setBeside(p.img, fig.classList.contains('beside'));
      paintSide();
      layoutBeside();
    });
    paintSide();
    bar.insertBefore(side, bar.firstChild);
    img.addEventListener('load', layoutBeside);
    return fig;
  }

  // ---- Tables: a header row, a "| --- |" line, then rows. Shown as a real table you can edit, copy and paste.
  var TABLE_SEP = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

  function splitRow(line) {
    var t = line.trim();
    if (t.charAt(0) === '|') t = t.slice(1);
    if (t.slice(-1) === '|' && t.slice(-2) !== '\\|') t = t.slice(0, -1);
    var cells = [], cur = '';
    for (var i = 0; i < t.length; i++) {
      var ch = t.charAt(i);
      if (ch === '\\' && t.charAt(i + 1) === '|') { cur += '|'; i++; }
      else if (ch === '|') { cells.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    cells.push(cur.trim());
    return cells;
  }

  // How many lines, from line k on, make up a table (0 = not a table).
  function tableRunLength(lines, k) {
    var h = lines[k], sp = lines[k + 1];
    if (h === undefined || sp === undefined) return 0;
    if (h.indexOf('|') === -1 || sp.indexOf('|') === -1 || !TABLE_SEP.test(sp)) return 0;
    var hc = splitRow(h).length;
    if (hc < 2 || hc !== splitRow(sp).length) return 0;
    var n = 2;
    while (k + n < lines.length && lines[k + n].indexOf('|') !== -1 && lines[k + n].trim() !== '') n++;
    return n;
  }

  function tableRows(lines) {
    var rows = [splitRow(lines[0])].concat(lines.slice(2).map(splitRow));
    var cols = rows[0].length;
    return rows.map(function (r) { while (r.length < cols) r.push(''); return r.slice(0, cols); });
  }

  function tableLines(rows) {
    var cols = 0;
    rows.forEach(function (r) { cols = Math.max(cols, r.length); });
    var cell = function (c) { return String(c == null ? '' : c).replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|').trim(); };
    var fmt = function (r) { var a = []; for (var i = 0; i < cols; i++) a.push(cell(r[i])); return '| ' + a.join(' | ') + ' |'; };
    var sep = []; for (var i = 0; i < cols; i++) sep.push('---');
    return [fmt(rows[0] || []), '| ' + sep.join(' | ') + ' |'].concat(rows.slice(1).map(fmt));
  }

  // Rows from whatever was copied: a table from a web page, Word or Excel, or tab-separated text.
  function clipboardRows(html, plain) {
    var rows = null;
    if (/<table[\s>]/i.test(html)) {
      var d = new DOMParser().parseFromString(html, 'text/html');
      var tb = d.querySelector('table');
      if (tb) {
        rows = Array.prototype.map.call(tb.querySelectorAll('tr'), function (tr) {
          return Array.prototype.map.call(tr.children, function (c) { return (c.textContent || '').replace(/\s+/g, ' ').trim(); });
        }).filter(function (r) { return r.length; });
      }
    } else if (plain && plain.indexOf('\t') !== -1) {
      var ls = plain.replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
      if (ls.length >= 2) {
        rows = ls.map(function (l) { return l.split('\t').map(function (c) { return c.replace(/^"(.*)"$/, '$1').trim(); }); });
        if (rows.some(function (r) { return r.length < 2; })) rows = null;
      }
    }
    if (!rows || !rows.length) return null;
    var cols = 0; rows.forEach(function (r) { cols = Math.max(cols, r.length); });
    if (cols < 2) return null;
    return rows.map(function (r) { while (r.length < cols) r.push(''); return r; });
  }

  // CSV text -> rows (handles "quoted, cells" and "" escapes). Returns null unless every row has the same 2+ columns.
  function parseCsv(text, delim) {
    delim = delim || ',';
    var rows = [], row = [], cur = '', q = false, t = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');
    for (var i = 0; i < t.length; i++) {
      var c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
      else if (c === '"' && !cur) q = true;
      else if (c === delim) { row.push(cur.trim()); cur = ''; }
      else if (c === '\n') { row.push(cur.trim()); rows.push(row); row = []; cur = ''; }
      else cur += c;
    }
    row.push(cur.trim()); rows.push(row);
    if (rows.length < 2 || rows[0].length < 2) return null;
    for (var r = 0; r < rows.length; r++) if (rows[r].length !== rows[0].length) return null;
    return rows;
  }
  function rowsToCsv(rows) {
    return rows.map(function (r) { return r.map(function (c) { return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
  }

  function tableHtml(rows, inline) {
    var f = inline || function (x) { return esc(x); };
    var h = '<table class="md-table"><thead><tr>' + rows[0].map(function (c) { return '<th>' + f(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.slice(1).forEach(function (r) { h += '<tr>' + r.map(function (c) { return '<td>' + f(c) + '</td>'; }).join('') + '</tr>'; });
    return h + '</tbody></table>';
  }

  function makeTableBlock(token) {
    var rows = tableRows(token.split('\n'));
    var box = document.createElement('div');
    box.className = 'blk tbl';
    box.setAttribute('data-id', 'tbl');
    box.setAttribute('data-token', token);
    var wrap = document.createElement('div');
    wrap.className = 'tbl-wrap';
    var table = document.createElement('table');
    table.className = 'tbl-t';
    wrap.appendChild(table);
    box.appendChild(wrap);
    var cur = { r: 0, c: 0 };

    function commit() {
      box.setAttribute('data-token', tableLines(rows).join('\n'));
      textChanged();
    }
    function paint() {
      table.textContent = '';
      rows.forEach(function (r, ri) {
        var tr = document.createElement('tr');
        r.forEach(function (txt, ci) {
          var cell = document.createElement(ri === 0 ? 'th' : 'td');
          cell.contentEditable = 'plaintext-only';
          cell.spellcheck = true;
          cell.textContent = txt;
          cell.addEventListener('focus', function () { cur.r = ri; cur.c = ci; });
          cell.addEventListener('input', function () { rows[ri][ci] = cell.textContent; commit(); });
          cell.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (ri === rows.length - 1) { addRow(); }
              var below = table.rows[Math.min(ri + 1, table.rows.length - 1)];
              if (below && below.cells[ci]) below.cells[ci].focus();
            }
          });
          tr.appendChild(cell);
        });
        table.appendChild(tr);
      });
    }
    function addRow() { rows.push(rows[0].map(function () { return ''; })); paint(); commit(); }
    function addCol() { rows.forEach(function (r, i) { r.push(i === 0 ? 'Column ' + (r.length + 1) : ''); }); paint(); commit(); }
    function delRow() { if (rows.length > 2) { rows.splice(Math.max(1, Math.min(cur.r, rows.length - 1)), 1); paint(); commit(); } else hint('a table needs at least one row'); }
    function delCol() { if (rows[0].length > 2) { var c = Math.min(cur.c, rows[0].length - 1); rows.forEach(function (r) { r.splice(c, 1); }); paint(); commit(); } else hint('a table needs at least two columns'); }
    function copyIt() {
      var text = rows.map(function (r) { return r.join('\t'); }).join('\n');
      var html = tableHtml(rows);
      var onCopy = function (e) {
        e.preventDefault();
        e.clipboardData.setData('text/plain', text);
        e.clipboardData.setData('text/html', html);
      };
      document.addEventListener('copy', onCopy, true);
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (x) {}
      document.removeEventListener('copy', onCopy, true);
      hint(ok ? 'table copied' : 'could not copy');
    }
    var bar = document.createElement('span');
    bar.className = 'tbl-bar';
    [['+ Row', 'Add a row', addRow], ['+ Column', 'Add a column', addCol], ['− Row', 'Remove the row you are in', delRow], ['− Column', 'Remove the column you are in', delCol], ['Copy', 'Copy as a table (pastes into Excel, Word and web pages)', copyIt]].forEach(function (d) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = d[0];
      b.title = d[1];
      b.setAttribute('aria-label', d[1]);
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', d[2]);
      bar.appendChild(b);
    });
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'chip icon';
    x.setAttribute('aria-label', 'Remove this table');
    x.title = 'Remove table';
    x.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';
    x.addEventListener('click', function () {
      box.parentNode.removeChild(box);
      normalizeDoc();
      growAll();
      textChanged();
    });
    bar.appendChild(x);
    box.appendChild(bar);
    paint();
    return box;
  }

  // A line that is only a link, "[name](https://...)", is shown as just the name, as a clickable link.
  var LINK_LINE = /^[ \t]*\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)[ \t]*$/i;

  function makeLinkBlock(label, url, token) {
    var box = document.createElement('div');
    box.className = 'blk lnk';
    if (besideRO) besideRO.observe(box);
    box.setAttribute('data-id', 'lnk');
    box.setAttribute('data-token', token);
    var a = document.createElement('a');
    a.className = 'lnk-a link-chip';
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.title = url;
    a.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-link"/></svg>';
    var lt = document.createElement('span');
    lt.textContent = label;
    a.appendChild(lt);
    box.appendChild(a);
    if (besideRO) besideRO.observe(a);
    var bar = document.createElement('span');
    bar.className = 'lnk-bar';
    var ed = document.createElement('button');
    ed.type = 'button';
    ed.className = 'chip icon';
    ed.setAttribute('aria-label', 'Edit this link');
    ed.title = 'Edit link text and address';
    ed.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-edit"/></svg>';
    ed.addEventListener('click', function () {
      var seg = makeSeg(token);
      box.parentNode.insertBefore(seg, box);
      box.parentNode.removeChild(box);
      normalizeDoc();
      var host = segs().filter(function (t) { return t.value.indexOf(token) !== -1; })[0] || seg;
      host.focus();
      var at = host.value.indexOf(token) + token.length;
      host.setSelectionRange(at, at);
      growAll();
    });
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'chip icon';
    x.setAttribute('aria-label', 'Remove this link');
    x.title = 'Remove link';
    x.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';
    x.addEventListener('click', function () {
      box.parentNode.removeChild(box);
      normalizeDoc();
      growAll();
      textChanged();
    });
    // no hover buttons: a link is deleted like text (Backspace right after it)
    return box;
  }

  // Turns the first link-only line of a text section into a link block. Returns the section after it, or null.
  // A line that is only a web address (typed or pasted without the brackets) turns into [name](address), so it becomes a real link.
  var RAW_URL_LINE = /^[ \t]*(https?:\/\/[^\s<>()\[\]]+)[ \t]*$/i;
  function rawUrlsToLinks(ta) {
    var lines = ta.value.split('\n');
    var caretLine = ta === document.activeElement ? ta.value.slice(0, ta.selectionStart).split('\n').length - 1 : -1;
    var changed = false;
    lines = lines.map(function (l, k) {
      var m = k === caretLine ? null : RAW_URL_LINE.exec(l);
      if (!m) return l;
      changed = true;
      var u0 = m[1].replace(/[.,;:!?]+$/, '');
      return '[' + hostLabel(u0) + '](' + u0 + ')';
    });
    if (changed) ta.value = lines.join('\n');
    return changed;
  }

  function linkifySeg(ta) {
    if (!ta || ta.parentNode !== els.doc) return null;
    rawUrlsToLinks(ta);
    var lines = ta.value.split('\n');
    var m = null;
    var i = -1;
    var tl = 0;
    for (var k = 0; k < lines.length; k++) {
      if ((tl = tableRunLength(lines, k))) { i = k; break; }
      if ((m = LINK_LINE.exec(lines[k]))) { i = k; break; }
    }
    if (i === -1) return null;
    var blk = tl ? makeTableBlock(lines.slice(i, i + tl).join('\n')) : makeLinkBlock(m[1], m[2], lines[i].trim());
    ta.value = lines.slice(0, i).join('\n');
    var next = makeSeg(lines.slice(i + (tl || 1)).join('\n'));
    ta.after(blk);
    blk.after(next);
    growSeg(ta);
    growSeg(next);
    return linkifySeg(next) || next;
  }


  // A link is deleted like text: Backspace with the cursor right after it (or Delete right before it) removes the link.
  els.doc.addEventListener('keydown', function (e) {
    var ta = e.target;
    if (!ta || !ta.classList || !ta.classList.contains('seg')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.isComposing) return;
    if (ta.selectionStart !== ta.selectionEnd) return;
    var back = e.key === 'Backspace' && ta.selectionStart === 0;
    var fwd = e.key === 'Delete' && ta.selectionStart === ta.value.length;
    if (!back && !fwd) return;
    var blk = back ? ta.previousElementSibling : ta.nextElementSibling;
    while (blk && !blk.classList.contains('blk') && !blk.classList.contains('seg')) blk = back ? blk.previousElementSibling : blk.nextElementSibling;
    if (!blk || !blk.classList.contains('lnk')) return;
    e.preventDefault();
    var other = back ? blk.previousElementSibling : blk.nextElementSibling;
    while (other && !other.classList.contains('seg') && !other.classList.contains('blk')) other = back ? other.previousElementSibling : other.nextElementSibling;
    var first = back ? other : ta, second = back ? ta : other;     // the two text boxes that will join
    var joinAt = first && first.classList && first.classList.contains('seg') ? (first.value && second && second.value ? first.value.length + 1 : first.value.length) : 0;
    var keep = (first && first.classList.contains('seg')) ? first : ta;
    blk.parentNode.removeChild(blk);
    normalizeDoc();
    if (keep.parentNode !== els.doc) keep = segs()[0];
    keep.focus();
    var at = back ? Math.min(joinAt, keep.value.length) : (keep === ta ? ta.value.length : joinAt);
    keep.setSelectionRange(at, at);
    growAll();
    textChanged();
  }, true);

  // Press Enter after typing a web address on its own line: it becomes a link at once, and the cursor moves on below it.
  els.doc.addEventListener('keydown', function (e) {
    var ta = e.target;
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || !ta || !ta.classList || !ta.classList.contains('seg')) return;
    setTimeout(function () {
      if (ta.parentNode !== els.doc) return;
      var before = ta.value.slice(0, ta.selectionStart).split('\n');
      var prev = before.length >= 2 ? before[before.length - 2] : '';
      if (!RAW_URL_LINE.test(prev)) return;
      var n = linkifySeg(ta);
      if (!n) return;
      normalizeDoc();
      fixPlaceholder();
      growAll();
      n.focus();
      n.setSelectionRange(0, 0);
      textChanged();
    }, 0);
  });

  // Link-only lines in sections you are not typing in become links.
  function linkifyAll() {
    var changed = false;
    segs().forEach(function (t) {
      if (t === document.activeElement || t.parentNode !== els.doc) return;
      if (linkifySeg(t)) changed = true;
    });
    if (changed) { normalizeDoc(); fixPlaceholder(); growAll(); }
  }
  els.doc.addEventListener('focusout', function (e) {
    if (e.target && e.target.classList && e.target.classList.contains('seg')) setTimeout(linkifyAll, 0);
  });

  // Merge neighbouring text sections, and keep a text section at the start, the end and between two pictures.
  function normalizeDoc() {
    var doc = els.doc;
    var isPart = function (c) { return c.classList.contains('seg') || c.classList.contains('blk') || c === els.pad; };
    var kids = Array.prototype.filter.call(doc.children, isPart);
    for (var i = 0; i < kids.length - 1; i++) {
      var a = kids[i], b = kids[i + 1];
      if (a.classList.contains('seg') && b.classList.contains('seg')) {
        a.value = a.value + (a.value && b.value ? '\n' : '') + b.value;
        if (els.text === b) els.text = a;
        doc.removeChild(b);
        kids.splice(i + 1, 1);
        i--;
      }
    }
    var add = function (before) {
      var t = makeSeg('');
      if (before) doc.insertBefore(t, before); else doc.appendChild(t);
    };
    kids = Array.prototype.filter.call(doc.children, isPart);
    if (!kids.length || !kids[0].classList.contains('seg')) add(kids[0] || null);
    kids = Array.prototype.filter.call(doc.children, isPart);
    if (!kids[kids.length - 1].classList.contains('seg')) add(null);
    kids = Array.prototype.filter.call(doc.children, isPart);
    for (var j = 0; j < kids.length - 1; j++) {
      if (!kids[j].classList.contains('seg') && !kids[j + 1].classList.contains('seg')) add(kids[j + 1]);
    }
    if (els.text.parentNode !== doc) els.text = segs()[0];
    fixPlaceholder();
    growAll();
  }

  function showText(note) {
    if (padHost) closePad();
    var doc = els.doc;
    while (doc.firstChild) doc.removeChild(doc.firstChild);
    // an old-style sketch (kept beside the text) becomes a picture at the end of the note
    if (note.sketch && /^data:image\//.test(note.sketch)) {
      var sid = uid().replace(/[^a-z0-9]/g, '');
      note.images = note.images || {};
      note.images[sid] = note.sketch;
      note.text = (note.text ? note.text + '\n' : '') + '![sketch](img:' + sid + ')';
      note.sketch = '';
      note.sketchBase = '';
      note.sketchObjs = [];
      saveSoon();
    }
    var parts = [];
    var buf = [];
    var skipTo = 0;
    var allLines = (note.text || '').split('\n');
    allLines.forEach(function (l, li) {
      if (li < skipTo) return;
      var tl = tableRunLength(allLines, li);
      if (tl) {
        parts.push({ t: buf.join('\n') });
        buf = [];
        parts.push({ table: allLines.slice(li, li + tl).join('\n') });
        skipTo = li + tl;
        return;
      }
      var m = IMG_LINE.exec(l);
      var lm = LINK_LINE.exec(l);
      if (m && note.images && note.images[m[2]]) {
        parts.push({ t: buf.join('\n') });
        buf = [];
        parts.push({ img: m[2], token: l.trim(), alt: m[1] });
      } else if (lm) {
        parts.push({ t: buf.join('\n') });
        buf = [];
        parts.push({ link: lm[2], label: lm[1], token: l.trim() });
      } else buf.push(l);
    });
    parts.push({ t: buf.join('\n') });
    var first = true;
    parts.forEach(function (p) {
      if (p.table) { doc.appendChild(makeTableBlock(p.table)); return; }
      if (p.link) { doc.appendChild(makeLinkBlock(p.label, p.link, p.token)); return; }
      if (p.img) { doc.appendChild(makeBlock(note, p)); return; }
      var ta = makeSeg(p.t, first ? baseTa : null);
      first = false;
      doc.appendChild(ta);
    });
    els.text = baseTa;
    fixPlaceholder();
    applyNoteFont(note);
    els.noteTitle.value = note.title || '';
    syncTitlePh(note);
  }
  function syncTitlePh(n) { assignUntitled(); els.noteTitle.placeholder = n ? titleOf(n, true) : 'Title'; }

  // The note's own title box, above the text. Empty means the note is shown as "Untitled N".
  els.noteTitle.addEventListener('input', function () {
    var n = getNote(activeId);
    if (!n) return;
    n.title = els.noteTitle.value.replace(/\s+/g, ' ').replace(/^\s+/, '');
    n.updated = Date.now();
    syncTitlePh(n);
    renderList();
    renderStatus();
    saveSoon();
  });
  els.noteTitle.addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      var t = segs()[0];
      if (t) { t.focus(); t.setSelectionRange(0, 0); }
    }
  });

  // The font of the open note (each note remembers its own).
  function applyNoteFont(note) {
    var f = fontOf(note && note.font);
    segStyle.family = f.css;
    segStyle.fscale = f.scale || 1;
    els.md.style.fontFamily = f.css;
    els.md.style.fontSize = f.scale && f.scale !== 1 ? (1.12 * f.scale) + 'rem' : '';
    els.fontLabel.textContent = f.id ? f.name : 'Font';
    els.fontBtn.classList.toggle('on', !!f.id);
    refreshSegStyles();
  }

  function buildFontMenu() {
    els.fontPanel.textContent = '';
    FONTS.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'menu-item font-item';
      b.textContent = f.name + (f.id ? '' : ' (default)');
      if (f.css) b.style.fontFamily = f.css;
      b.addEventListener('click', function () {
        var note = getNote(activeId);
        if (!note) return;
        closePanels();
        note.font = f.id;
        note.updated = Date.now();
        applyNoteFont(note);
        renderList();
        saveSoon();
        hint(f.id ? 'font: ' + f.name : 'normal font');
      });
      els.fontPanel.appendChild(b);
    });
  }

  // The note's text, with the picture lines back in their places.
  function composeDoc() {
    var out = [];
    Array.prototype.forEach.call(els.doc.children, function (c) {
      if (c.classList.contains('seg')) { if (c.value !== '') out.push(c.value); }
      else if (c.classList.contains('blk')) out.push(c.getAttribute('data-token'));
    });
    return out.join('\n');
  }

  // Put a picture (or the sketch pad) at the cursor: the current section is split in two around it.
  function insertAtCaret(node) {
    var seg = (els.text && els.text.parentNode === els.doc) ? els.text : segs()[0];
    var pos = seg.selectionStart;
    var v = seg.value;
    var before = v.slice(0, pos).replace(/\n$/, '');
    var after = v.slice(pos).replace(/^\n/, '');
    seg.value = before;
    var next = makeSeg(after);
    seg.after(next);
    seg.after(node);
    growSeg(seg);
    growSeg(next);
    fixPlaceholder();
    return next;
  }

  function textChanged() {
    var note = getNote(activeId);
    if (!note) return;
    note.text = composeDoc();
    note.updated = Date.now();
    scheduleIdleAsk();
    renderShots();
    renderLinks();
    renderList();
    renderStatus();
    saveSoon();
  }
  els.text.addEventListener('input', textChanged);

  // Replaces a range of the editor text. execCommand keeps the browser's undo history.
  function replaceRange(start, end, text) {
    els.text.focus();
    els.text.setSelectionRange(start, end);
    var ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) {}
    if (!ok) {
      var v = els.text.value;
      els.text.value = v.slice(0, start) + text + v.slice(end);
      els.text.setSelectionRange(start + text.length, start + text.length);
      textChanged();
    }
  }

  function lineBounds(v, from, to) {
    var start = from === 0 ? 0 : v.lastIndexOf('\n', from - 1) + 1;
    var after = (to > from && v.charAt(to - 1) === '\n') ? to - 1 : to;
    var end = v.indexOf('\n', after);
    return { start: start, end: end === -1 ? v.length : end };
  }

  function applyList(kind, glyph) {
    var ta = els.text;
    ta.focus();
    var v = ta.value;
    var b = lineBounds(v, ta.selectionStart, ta.selectionEnd);
    var lines = v.slice(b.start, b.end).split('\n');
    var single = lines.length === 1;
    var targets = lines.map(function (l) { return single || l.trim() !== ''; });
    var parsed = lines.map(function (l) { return parseLine(l); });
    var sameLook = function (pp) { return kind !== 'bullet' || pp.glyph === '\u2714' || pp.glyph === (glyph || '\u2022'); };
    var allOn = lines.every(function (l, i) { return !targets[i] || (parsed[i] && parsed[i].kind === kind && sameLook(parsed[i])); });
    var allTicked = kind === 'check' && allOn && lines.every(function (l, i) { return !targets[i] || parsed[i].checked; });
    var out = lines.map(function (l, i) {
      if (!targets[i]) return l;
      var p = parsed[i];
      if (kind === 'check' && allOn) {
        if (!allTicked) tickedBody(p.body);
        return makeLine('check', !allTicked, p.body, p.indent);      // click on a checkbox list: tick / untick
      }
      if (allOn) return p.indent + p.body;                   // bullets: click again to remove
      var ind = p ? p.indent : leadingSpace(l);
      return makeLine(kind, !!(p && p.kind === kind && p.checked), p ? p.body : l.slice(ind.length).replace(/^(?:\d+|[a-z])\. /, ''), ind, glyph);
    }).join('\n');
    replaceRange(b.start, b.end, out);
    if (single) ta.setSelectionRange(b.start + out.length, b.start + out.length);
  }

  // Mark done: strike the selected points through (bullets and checklist items). A plain line becomes a done bullet.
  // Clicking again on lines that are all done un-ticks them.
  function applyDone() {
    var ta = els.text;
    ta.focus();
    var v = ta.value;
    var b = lineBounds(v, ta.selectionStart, ta.selectionEnd);
    var lines = v.slice(b.start, b.end).split('\n');
    var single = lines.length === 1;
    var targets = lines.map(function (l) { return single || l.trim() !== ''; });
    var parsed = lines.map(function (l) { return parseLine(l); });
    var allDone = lines.every(function (l, i) { return !targets[i] || (parsed[i] && parsed[i].checked); });
    var out = lines.map(function (l, i) {
      if (!targets[i]) return l;
      var p = parsed[i];
      if (p) { if (!allDone) tickedBody(p.body); return makeLine(p.kind, !allDone, p.body, p.indent, p.glyph); }
      var ind = leadingSpace(l);
      return makeLine('bullet', true, l.slice(ind.length).replace(/^\d+\. /, ''), ind);
    }).join('\n');
    replaceRange(b.start, b.end, out);
    if (single) ta.setSelectionRange(b.start + out.length, b.start + out.length);
  }

  // Numbered points: "1. text". Clicking again on a fully numbered selection removes the numbers.
  var NUM_RE = /^([ \t]*)(\d+)\. (.*)$/;

  function applyNumbered() {
    var ta = els.text;
    ta.focus();
    var v = ta.value;
    var b = lineBounds(v, ta.selectionStart, ta.selectionEnd);
    var lines = v.slice(b.start, b.end).split('\n');
    var single = lines.length === 1;
    var targets = lines.map(function (l) { return single || l.trim() !== ''; });
    var allOn = lines.every(function (l, i) { return !targets[i] || NUM_RE.test(l); });
    var n = 0;
    var out = lines.map(function (l, i) {
      if (!targets[i]) return l;
      var m = NUM_RE.exec(l);
      if (allOn) return m[1] + m[3];
      n++;
      if (m) return m[1] + n + '. ' + m[3];
      var p = parseLine(l);
      var ind = p ? p.indent : leadingSpace(l);
      return ind + n + '. ' + (p ? p.body : l.slice(ind.length));
    }).join('\n');
    replaceRange(b.start, b.end, out);
    if (single) ta.setSelectionRange(b.start + out.length, b.start + out.length);
  }

  // Lettered points: "a. text", "b. text" ... Clicking again on a fully lettered selection removes the letters.
  var LET_RE = /^([ \t]*)([a-z])\. (.*)$/;
  function letterOf(n) { return String.fromCharCode(97 + ((n - 1) % 26)); }
  function applyLettered() {
    var ta = els.text;
    ta.focus();
    var v = ta.value;
    var b = lineBounds(v, ta.selectionStart, ta.selectionEnd);
    var lines = v.slice(b.start, b.end).split('\n');
    var single = lines.length === 1;
    var targets = lines.map(function (l) { return single || l.trim() !== ''; });
    var allOn = lines.every(function (l, i) { return !targets[i] || LET_RE.test(l); });
    var n = 0;
    var out = lines.map(function (l, i) {
      if (!targets[i]) return l;
      var m = LET_RE.exec(l);
      if (allOn) return m[1] + m[3];
      n++;
      if (m) return m[1] + letterOf(n) + '. ' + m[3];
      var p = parseLine(l);
      var ind = p ? p.indent : leadingSpace(l);
      return ind + letterOf(n) + '. ' + (p ? p.body : l.slice(ind.length).replace(/^\d+\. /, ''));
    }).join('\n');
    replaceRange(b.start, b.end, out);
    if (single) ta.setSelectionRange(b.start + out.length, b.start + out.length);
  }

  // Tidy-up tools for points: work on the selected lines, or on the whole list the cursor is in.
  function isPointLine(l) { return !!(parseLine(l) || NUM_RE.test(l) || LET_RE.test(l)); }
  function pointRange() {
    var ta = els.text;
    ta.focus();
    var v = ta.value;
    if (ta.selectionStart !== ta.selectionEnd) return lineBounds(v, ta.selectionStart, ta.selectionEnd);
    var all = v.split('\n');
    var at = v.slice(0, ta.selectionStart).split('\n').length - 1;
    var a = at, z = at;
    while (a > 0 && isPointLine(all[a - 1])) a--;
    while (z < all.length - 1 && isPointLine(all[z + 1])) z++;
    var start = 0; for (var i = 0; i < a; i++) start += all[i].length + 1;
    var end = start; for (var j = a; j <= z; j++) end += all[j].length + (j < z ? 1 : 0);
    return { start: start, end: end };
  }
  function bodyOf(l) {
    var p = parseLine(l), n = NUM_RE.exec(l), c = LET_RE.exec(l);
    return p ? p.body : n ? n[3] : c ? c[3] : l.trim();
  }
  function clearPoints() {
    var ta = els.text, b = pointRange();
    var out = ta.value.slice(b.start, b.end).split('\n').map(function (l) {
      var p = parseLine(l), n = NUM_RE.exec(l), c = LET_RE.exec(l);
      return p ? p.indent + p.body : n ? n[1] + n[3] : c ? c[1] + c[3] : l;
    }).join('\n');
    replaceRange(b.start, b.end, out);
    hint('points cleared');
  }
  function deleteDonePoints() {
    var ta = els.text, b = pointRange();
    var lines = ta.value.slice(b.start, b.end).split('\n');
    var kept = lines.filter(function (l) { var p = parseLine(l); return !(p && p.checked); });
    if (kept.length === lines.length) { hint('no done points here'); return; }
    replaceRange(b.start, b.end, kept.join('\n'));
    hint((lines.length - kept.length) + ' done point' + (lines.length - kept.length === 1 ? '' : 's') + ' removed');
  }
  function sortPoints() {
    var ta = els.text, b = pointRange();
    var lines = ta.value.slice(b.start, b.end).split('\n');
    if (lines.length < 2) { hint('select two or more points to sort'); return; }
    var sorted = lines.slice().sort(function (x, y) { return bodyOf(x).toLowerCase().localeCompare(bodyOf(y).toLowerCase()); });
    var n = 0;
    sorted = sorted.map(function (l) {                              // numbers and letters stay in order after sorting
      var m = NUM_RE.exec(l), c = LET_RE.exec(l);
      n++;
      return m ? m[1] + n + '. ' + m[3] : c ? c[1] + letterOf(n) + '. ' + c[3] : l;
    });
    replaceRange(b.start, b.end, sorted.join('\n'));
    hint('sorted A to Z');
  }

  // After a numbered line is added or removed, renumber the numbered lines that follow it.
  function renumberFrom(lineIndex) {
    var ta = els.text;
    var lines = ta.value.split('\n');
    var first = NUM_RE.exec(lines[lineIndex] || '');
    if (!first) return;
    var n = parseInt(first[2], 10);
    var changed = false;
    for (var i = lineIndex + 1; i < lines.length; i++) {
      var m = NUM_RE.exec(lines[i]);
      if (!m || m[1] !== first[1]) break;
      n++;
      if (+m[2] !== n) { lines[i] = m[1] + n + '. ' + m[3]; changed = true; }
    }
    if (!changed) return;
    var pos = ta.selectionStart;
    ta.value = lines.join('\n');
    ta.setSelectionRange(pos, pos);
    textChanged();
  }

  function buildPointsMenu() {
    var items = [
      ['#', 'Lists'],
      ['\u2022  Bullet points', function () { applyList('bullet'); }],
      ['1.  Numbered points', function () { applyNumbered(); }],
      ['a.  Lettered points', function () { applyLettered(); }],
      ['\u2610  Checklist', function () { applyList('check'); }],
      ['#', 'Tidy up'],
      ['\u2714  Mark as done (strike through)', function () { applyDone(); }],
      ['\u2716  Clear points', function () { clearPoints(); }]
    ];
    els.pointsPanel.textContent = '';
    items.forEach(function (it) {
      if (it[0] === '#') {
        var h = document.createElement('p');
        h.className = 'menu-label';
        h.textContent = it[1];
        els.pointsPanel.appendChild(h);
        return;
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'menu-item';
      b.textContent = it[0];
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the selection while you click
      b.addEventListener('click', function () { closePanels(); it[1](); });
      els.pointsPanel.appendChild(b);
    });
  }

  // Tick / untick one checkbox line by its index in the note.
  function toggleLineAt(index) {
    var ta = els.text;
    var lines = ta.value.split('\n');
    var p = parseLine(lines[index] || '');
    if (!p) return false;
    lines[index] = makeLine(p.kind, !p.checked, p.body, p.indent, p.glyph);
    if (!p.checked) tickedBody(p.body);
    var pos = ta.selectionStart;
    ta.value = lines.join('\n');
    ta.setSelectionRange(pos, pos);
    strikeSeg(ta);
    textChanged();
    return true;
  }

  function lineIndexAt(v, pos) {
    return v.slice(0, pos).split('\n').length - 1;
  }

  // Ctrl+Enter in the editor: tick the checkbox on the current line.
  function tickCurrentLine() {
    toggleLineAt(lineIndexAt(els.text.value, els.text.selectionStart));
  }

  // Clicking the ☐ / ☑ itself ticks it.
  var measureCtx = null;
  function glyphWidth() {
    var cs = getComputedStyle(els.text);
    if (!measureCtx) measureCtx = document.createElement('canvas').getContext('2d');
    measureCtx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    return measureCtx.measureText('☐').width;
  }

  els.text.addEventListener('click', function (e) {
    var ta = els.text;
    if (ta.selectionStart !== ta.selectionEnd) return;
    var v = ta.value;
    var pos = ta.selectionStart;
    var ls = pos === 0 ? 0 : v.lastIndexOf('\n', pos - 1) + 1;
    var le = v.indexOf('\n', pos);
    var p = parseLine(v.slice(ls, le === -1 ? v.length : le));
    if (!p) return;
    var cs = getComputedStyle(ta);
    var r = ta.getBoundingClientRect();
    var x = (e.clientX - r.left) / fs - parseFloat(cs.paddingLeft) - parseFloat(cs.borderLeftWidth);
    var gw = glyphWidth();
    var iw = p.indent ? measureCtx.measureText(p.indent.replace(/\t/g, new Array(settings.indent + 1).join(' '))).width : 0;
    if (x < iw - 2 || x > iw + gw + 6) return;
    if (pos - ls > p.indent.length + 1) return;
    toggleLineAt(lineIndexAt(v, pos));
  });

  // Move the selected lines up or down. A list line takes its indented items along.
  function moveLines(dir) {
    var ta = els.text;
    ta.focus();
    var v = ta.value;
    var lines = v.split('\n');
    var u = unit();
    var ind = function (k) { return leadingSpace(lines[k]).replace(/\t/g, u).length; };
    var endPos = ta.selectionEnd;
    if (endPos > ta.selectionStart && v.charAt(endPos - 1) === '\n') endPos--;
    var first = lineIndexAt(v, ta.selectionStart);
    var last = Math.max(first, lineIndexAt(v, endPos));
    var k;
    if (parseLine(lines[first])) {
      for (k = last + 1; k < lines.length && lines[k].trim() && ind(k) > ind(first); k++) last = k;
    }
    var block = lines.slice(first, last + 1);
    var from;
    var to;
    var out;
    var selFrom;
    if (dir < 0) {
      if (first === 0) return;
      from = first - 1;
      if (parseLine(lines[first])) {
        while (from > 0 && lines[from].trim() && ind(from) > ind(first)) from--;
      }
      to = last;
      out = block.concat(lines.slice(from, first));
      selFrom = from;
    } else {
      if (last >= lines.length - 1) return;
      var nl = last + 1;
      if (parseLine(lines[nl])) {
        for (k = nl + 1; k < lines.length && lines[k].trim() && ind(k) > ind(nl); k++) nl = k;
      }
      from = first;
      to = nl;
      var next = lines.slice(last + 1, nl + 1);
      out = next.concat(block);
      selFrom = first + next.length;
    }
    var off = function (n) { return lines.slice(0, n).join('\n').length + (n > 0 ? 1 : 0); };
    var a = off(from);
    var bEnd = off(to) + lines[to].length;
    replaceRange(a, bEnd, out.join('\n'));
    var sa = a + out.slice(0, selFrom - from).join('\n').length + (selFrom > from ? 1 : 0);
    ta.setSelectionRange(sa, sa + block.join('\n').length);
  }

  // Merge the selected lines into one, or this line with the next one.
  function mergeLines() {
    var ta = els.text;
    ta.focus();
    var v = ta.value;
    var b = lineBounds(v, ta.selectionStart, ta.selectionEnd);
    if (ta.selectionStart === ta.selectionEnd) {
      if (b.end >= v.length) { hint('nothing below to merge'); return; }
      var ne = v.indexOf('\n', b.end + 1);
      b.end = ne === -1 ? v.length : ne;
    }
    var lines = v.slice(b.start, b.end).split('\n');
    var merged = lines[0].replace(/\s+$/, '');
    for (var i = 1; i < lines.length; i++) {
      var p = parseLine(lines[i]);
      var t = (p ? p.body : lines[i]).trim();
      if (t) merged += (merged ? ' ' : '') + t;
    }
    replaceRange(b.start, b.end, merged);
    ta.setSelectionRange(b.start, b.start + merged.length);
  }

  els.text.addEventListener('keydown', function (e) {
    var ta = els.text;
    if (e.key === 'Escape') {
      tabFree = true;
      hint('Tab now moves out of the note');
      return;
    }
    if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      if (tabFree) { tabFree = false; return; }
      e.preventDefault();
      indentSelection(e.shiftKey ? -1 : 1);
      return;
    }
    if (e.key !== 'Shift' && e.key !== 'Control' && e.key !== 'Alt' && e.key !== 'Meta') tabFree = false;
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault();
      insertLink();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'b' || e.key === 'B')) {
      e.preventDefault();
      toggleWrap('**', 'bold');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'i' || e.key === 'I')) {
      e.preventDefault();
      toggleWrap('*', 'italic');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === '{' || e.key === '[')) { e.preventDefault(); foldToggle(); return; }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === '}' || e.key === ']')) { e.preventDefault(); unfoldAll(); return; }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'u' || e.key === 'U')) {
      e.preventDefault();
      toggleWrap('++', 'underlined');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'x' || e.key === 'X')) {
      e.preventDefault();
      toggleWrap('~~', 'struck through');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'h' || e.key === 'H')) {
      e.preventDefault();
      toggleHighlight();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+' || e.key === '-')) {
      e.preventDefault();
      stepFont(e.key === '-' ? -1 : 1);
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      moveLines(e.key === 'ArrowUp' ? -1 : 1);
      return;
    }
    // "- " or "* " at the start of a line becomes a bullet; "[] " becomes a checkbox.
    if (e.key === ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing && ta.selectionStart === ta.selectionEnd) {
      var sv = ta.value;
      var sp = ta.selectionStart;
      var sls = sp === 0 ? 0 : sv.lastIndexOf('\n', sp - 1) + 1;
      var sm = /^([ \t]*)(?:([-*+])|(\[ ?\])|(\[[xX]\]))$/.exec(sv.slice(sls, sp));
      if (sm) {
        e.preventDefault();
        replaceRange(sls, sp, makeLine(sm[2] ? 'bullet' : 'check', !!sm[4], '', sm[1]));
        return;
      }
    }
    // Backspace inside the indent removes one level at a time.
    if (e.key === 'Backspace' && ta.selectionStart === ta.selectionEnd && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var iv = ta.value;
      var ip = ta.selectionStart;
      var ils = ip === 0 ? 0 : iv.lastIndexOf('\n', ip - 1) + 1;
      var before = iv.slice(ils, ip);
      if (before.length > 1 && /^ +$/.test(before)) {
        e.preventDefault();
        var cut = before.length % unit().length || unit().length;
        replaceRange(ip - cut, ip, '');
        return;
      }
    }
    // Backspace right after a list marker removes the marker.
    if (e.key === 'Backspace' && ta.selectionStart === ta.selectionEnd && !e.ctrlKey && !e.metaKey) {
      var bv = ta.value;
      var bp = ta.selectionStart;
      var bls = bp === 0 ? 0 : bv.lastIndexOf('\n', bp - 1) + 1;
      var ble = bv.indexOf('\n', bp);
      if (ble === -1) ble = bv.length;
      var bpl = parseLine(bv.slice(bls, ble));
      if (bpl && bp - bls === bpl.indent.length + 2) {
        e.preventDefault();
        replaceRange(bls + bpl.indent.length, bls + bpl.indent.length + 2, '');
        return;
      }
    }
    if (e.key !== 'Enter' || e.isComposing) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      tickCurrentLine();
      return;
    }
    if (e.shiftKey || e.altKey) return;
    if (ta.selectionStart !== ta.selectionEnd) return;
    var v = ta.value;
    var pos = ta.selectionStart;
    var ls = pos === 0 ? 0 : v.lastIndexOf('\n', pos - 1) + 1;
    var le = v.indexOf('\n', pos);
    if (le === -1) le = v.length;
    var line = v.slice(ls, le);
    var nm = NUM_RE.exec(line);
    if (nm && pos - ls >= nm[1].length + String(nm[2]).length + 2) {
      e.preventDefault();
      if (nm[3].trim() === '') {
        replaceRange(ls, le, nm[1]);                       // empty numbered item: end the list
      } else {
        replaceRange(pos, pos, '\n' + nm[1] + (parseInt(nm[2], 10) + 1) + '. ');
        renumberFrom(lineIndexAt(ta.value, pos + 1));
        maybeAskReminder(nm[3]);
      }
      return;
    }
    var lm = LET_RE.exec(line);
    if (lm && pos - ls >= lm[1].length + 3) {
      e.preventDefault();
      if (lm[3].trim() === '') {
        replaceRange(ls, le, lm[1]);                       // empty lettered item: end the list
      } else {
        replaceRange(pos, pos, '\n' + lm[1] + String.fromCharCode(((lm[2].charCodeAt(0) - 96) % 26) + 97) + '. ');
        maybeAskReminder(lm[3]);
      }
      return;
    }
    var p = parseLine(line);
    if (!p) {
      if (line.trim()) {
        maybeAskReminder(line.trim().replace(/^#{1,6}\s+/, ''));
      }
      // Auto-indent like Notepad++: a new line starts at the same indent as the line above.
      var lead = /^[ \t]*/.exec(line)[0];
      if (lead && pos - ls >= lead.length) {
        e.preventDefault();
        replaceRange(pos, pos, '\n' + lead);
      }
      return;
    }
    if (pos - ls < p.indent.length + 2) return;
    e.preventDefault();
    if (p.body.trim() === '') {
      if (p.indent) {
        var shallower = p.indent.replace(/\t/g, unit()).slice(0, Math.max(0, p.indent.length - unit().length));
        replaceRange(ls, le, makeLine(p.kind, false, '', shallower, p.glyph));   // empty nested item: go up a level
      } else {
        replaceRange(ls, le, '');
      }
    } else {
      replaceRange(pos, pos, '\n' + makeLine(p.kind, false, '', '', p.glyph));   // no automatic indent: the new item starts at the left edge
      if (!p.checked) maybeAskReminder(p.body);
    }
  });

  // ============================================================
  // Reminders: spot a date or time in a task, ask, notify the desktop
  // ============================================================
  var reminders = [];
  var declined = {};
  var askTimer = null;
  var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  var WEEKDAYS = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  var MON_RE = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

  // Returns a Date for the first date/time found in the text, or null.
  function parseWhen(text, now) {
    var s = ' ' + text.toLowerCase() + ' ';
    var r;
    r = /\bin\s+(\d+|an?|half an)\s*(minutes?|mins?|hours?|hrs?|days?|weeks?)\b/.exec(s);
    if (r) {
      var n = /^\d+$/.test(r[1]) ? parseInt(r[1], 10) : (r[1] === 'half an' ? 0.5 : 1);
      var c = r[2].charAt(0);
      var unit = c === 'm' ? 60000 : c === 'h' ? 3600000 : c === 'd' ? 86400000 : 604800000;
      return new Date(now.getTime() + n * unit);
    }

    var y = now.getFullYear();
    var mo = now.getMonth();
    var d = now.getDate();
    var kind = null;
    var yearGiven = false;
    if (/\b(today|tonight)\b/.test(s)) { kind = 'today'; }
    else if (/\b(tomorrow|tmrw)\b/.test(s)) { kind = 'rel'; d += 1; }
    else if ((r = /\b(\d{4})-(\d{1,2})-(\d{1,2})\b/.exec(s))) { y = +r[1]; mo = +r[2] - 1; d = +r[3]; yearGiven = true; kind = 'abs'; }
    else if ((r = /\b(\d{1,2})\/(\d{1,2})\/(\d{2,4})\b/.exec(s))) { d = +r[1]; mo = +r[2] - 1; y = +r[3]; if (y < 100) y += 2000; yearGiven = true; kind = 'abs'; }
    else if ((r = new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?' + MON_RE + '\\b(?:,?\\s+(\\d{4})\\b)?').exec(s))) {
      d = +r[1]; mo = MONTHS[r[2].slice(0, 3)]; if (r[3]) { y = +r[3]; yearGiven = true; } kind = 'abs';
    }
    else if ((r = new RegExp('\\b' + MON_RE + '\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s+(\\d{4})\\b)?').exec(s))) {
      mo = MONTHS[r[1].slice(0, 3)]; d = +r[2]; if (r[3]) { y = +r[3]; yearGiven = true; } kind = 'abs';
    }
    else if ((r = /\b(?:next\s+|this\s+|on\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues?|wed|thu|thurs?|fri|sat)\b/.exec(s))) {
      var diff = (WEEKDAYS[r[1].slice(0, 3)] - now.getDay() + 7) % 7;
      d += diff === 0 ? 7 : diff;
      kind = 'rel';
    }

    var h = null;
    var mi = 0;
    if ((r = /\b(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\b/.exec(s)) && +r[1] >= 1 && +r[1] <= 12) {
      h = +r[1] % 12 + (r[3] === 'p' ? 12 : 0);
      mi = r[2] ? +r[2] : 0;
    } else if ((r = /\b([01]?\d|2[0-3]):([0-5]\d)\b/.exec(s))) {
      h = +r[1];
      mi = +r[2];
    } else if ((r = /\bat\s+(\d{1,2})\b/.exec(s)) && +r[1] >= 1 && +r[1] <= 12) {
      h = +r[1] < 8 ? +r[1] + 12 : +r[1];
    } else if (/\bnoon\b/.test(s)) { h = 12; }
    else if (/\bmorning\b/.test(s)) { h = 9; }
    else if (/\bafternoon\b/.test(s)) { h = 15; }
    else if (/\b(evening|tonight)\b/.test(s)) { h = 19; }

    if (!kind && h === null) return null;
    if (h === null) h = 9;
    var at;
    if (!kind) {
      at = new Date(y, mo, d, h, mi);
      if (at <= now) at = new Date(y, mo, d + 1, h, mi);
      return at;
    }
    at = new Date(y, mo, d, h, mi);
    if (kind === 'abs' && !yearGiven && at <= now) at = new Date(y + 1, mo, d, h, mi);
    return at > now ? at : null;
  }

  function loadReminders() {
    try {
      var data = JSON.parse(localStorage.getItem(REM_KEY) || '[]');
      reminders = Array.isArray(data) ? data.filter(function (r) {
        return r && typeof r.id === 'string' && typeof r.text === 'string' && typeof r.at === 'number';
      }).map(function (r) { r.lead = r.lead === 5 || r.lead === 10 ? r.lead : 0; r.repeat = REPEAT_LABELS.hasOwnProperty(r.repeat) ? r.repeat : ''; return r; }) : [];
    } catch (e) { reminders = []; }
  }

  function saveReminders() {
    try { localStorage.setItem(REM_KEY, JSON.stringify(reminders)); } catch (e) {}
    renderReminders();
  }

  function reminderKey(noteId, body) { return noteId + '|' + body.trim().toLowerCase(); }

  function pendingReminders() {
    return reminders.filter(function (r) { return !r.fired; }).sort(function (a, b) { return a.at - b.at; });
  }

  function toLocalInput(ts) {
    var d = new Date(ts);
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && els.ask && !els.ask.hidden && els.ask.querySelector('.btn')) { var ae = document.activeElement; if (!ae || ae === document.body || els.ask.contains(ae)) hideAsk(); } });

  function hideAsk() {
    clearTimeout(askTimer);
    els.ask.hidden = true;
    els.ask.classList.remove('ask-confirm');
    els.ask.textContent = '';
  }

  function askButton(label, fn, primary) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn' + (primary ? ' hot' : '');
    b.textContent = label;
    b.addEventListener('click', fn);
    return b;
  }

  function showAsk(message, extra, buttons, autoMs) {
    hideAsk();
    var p = document.createElement('p');
    p.textContent = message;
    els.ask.appendChild(p);
    if (extra) els.ask.appendChild(extra);
    var row = document.createElement('div');
    row.className = 'ask-actions';
    buttons.forEach(function (b) { row.appendChild(b); });
    els.ask.appendChild(row);
    els.ask.hidden = false;
    if (autoMs) askTimer = setTimeout(hideAsk, autoMs);
  }

  function maybeAskReminder(body) {
    if (!settings.autoAsk) return;
    var note = getNote(activeId);
    if (!note || !body.trim()) return;
    var when = parseWhen(body, new Date());
    if (!when) return;
    var key = reminderKey(note.id, body);
    if (declined[key]) return;
    if (reminders.some(function (r) { return r.key === key && !r.fired; })) return;
    if (!els.ask.hidden && askKey === key) return;

    var input = document.createElement('input');
    input.type = 'datetime-local';
    input.className = 'ask-time';
    input.value = toLocalInput(when.getTime());
    input.setAttribute('aria-label', 'Reminder time');
    var lead = leadSelect(settings.remindLead);
    var rep = repeatSelect(parseRepeat(body));
    var wrap = document.createElement('div');
    wrap.className = 'ask-fields';
    wrap.appendChild(input);
    wrap.appendChild(lead);
    wrap.appendChild(rep);
    var short = body.trim().length > 50 ? body.trim().slice(0, 50) + '\u2026' : body.trim();
    askKey = key;
    showAsk('Remind you about \u201C' + short + '\u201D?', wrap, [
      askButton('Remind me', function () {
        var at = new Date(input.value).getTime();
        if (!isFinite(at)) { input.focus(); return; }
        if (at <= Date.now()) { hint('that time has already passed'); input.focus(); return; }
        addReminder(note.id, body.trim(), at, key, parseInt(lead.value, 10) || 0, rep.value);
        hideAsk();
      }, true),
      askButton('No thanks', function () { declined[key] = true; hideAsk(); })
    ], 25000);
  }

  function addReminder(noteId, text, at, key, lead, repeat) {
    lead = lead || 0;
    repeat = repeat || '';
    if (lead && at - lead * 60000 <= Date.now() + 5000) lead = 0;   // too close for a heads-up
    reminders.push({ id: uid(), key: key, noteId: noteId, text: text, at: at, lead: lead, repeat: repeat, fired: false });
    saveReminders();
    askPermission();
    if (window.Mascot) window.Mascot.react('remind', text);
    hint('reminder set for ' + formatWhen(at) + (repeat ? ', ' + REPEAT_LABELS[repeat].toLowerCase() : '') + (lead ? ', with a heads-up ' + lead + ' min before' : ''));
  }

  // Ticking a task off cancels its reminder.
  function tickedBody(body) {
    var note = getNote(activeId);
    if (!note) return;
    var key = reminderKey(note.id, body);
    var before = reminders.length;
    reminders = reminders.filter(function (r) { return r.key !== key || r.fired; });
    if (reminders.length !== before) saveReminders();
  }

  // In the desktop app, notifications come from Windows itself (no permission step). In a browser, the page asks for permission.
  function nativeNotify() { return !!(window.likhoji && window.likhoji.notify); }
  function askPermission() {
    if (nativeNotify()) return;
    try {
      if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    } catch (e) {}
  }

  function notifyDesktop(title, body) {
    if (nativeNotify()) {
      try {
        // if Windows refuses the toast, fall back to the browser-style one so a reminder is never silent
        Promise.resolve(window.likhoji.notify(title, body)).then(function (ok) {
          if (ok) return;
          try { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body: body }); } catch (e2) {}
        }, function () {});
        return true;
      } catch (e) {}
    }
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body: body });
        return true;
      }
    } catch (e) {}
    return false;
  }

  function fireReminder(r) {
    r.fired = true;
    var now = Date.now();
    var mins = Math.round((r.at - now) / 60000);
    var early = (r.lead || 0) > 0 && mins > 0;
    if (early) {
      // A heads-up: the reminder for the time itself follows.
      reminders.push({ id: uid(), key: r.key, noteId: r.noteId, text: r.text, at: r.at, lead: 0, repeat: r.repeat || '', fired: false });
    } else if (r.repeat) {
      // A repeating reminder: line up the next one.
      reminders.push({ id: uid(), key: r.key, noteId: r.noteId, text: r.text, at: nextRepeat(r.at, r.repeat), lead: r.lead || 0, repeat: r.repeat, fired: false });
    }
    saveReminders();
    if (window.Mascot) window.Mascot.react('remind-due', r.text);
    notifyDesktop(early ? 'Coming up in ' + mins + ' min' : 'Reminder', r.text);
    showAsk((early ? 'In ' + mins + ' min: ' : 'Reminder: ') + r.text, null, [
      askButton('Snooze 10 min', function () {
        reminders.push({ id: uid(), key: r.key, noteId: r.noteId, text: r.text, at: Date.now() + 600000, lead: 0, fired: false });
        saveReminders();
        hideAsk();
      }),
      askButton('Dismiss', hideAsk, true)
    ], 0);
  }

  function checkDue() {
    var now = Date.now();
    var due = reminders.filter(function (r) { return !r.fired && r.at - (r.lead || 0) * 60000 <= now; });
    if (due.length) fireReminder(due[0]);
    if (due.length > 1) setTimeout(checkDue, 1500);
  }

  // One reminder you can change right here: wording, time, heads-up. No need to open its note.
  function reminderEditor(r) {
    var box = document.createElement('div');
    box.className = 'rem-edit';
    var text = field('What to remember', r.text);
    text.setAttribute('aria-label', 'Reminder text');
    text.addEventListener('change', function () {
      var v = text.value.trim();
      if (!v) { text.value = r.text; return; }
      r.text = v;
      r.key = reminderKey(r.noteId, v);
      saveReminders();
      hint('reminder updated');
    });
    var time = document.createElement('input');
    time.type = 'datetime-local';
    time.className = 'ask-time';
    time.value = toLocalInput(r.at);
    time.setAttribute('aria-label', 'Reminder time');
    time.addEventListener('change', function () {
      var at = new Date(time.value).getTime();
      if (!isFinite(at) || at <= Date.now()) { time.value = toLocalInput(r.at); hint('pick a time in the future'); return; }
      r.at = at;
      if (r.lead && at - r.lead * 60000 <= Date.now() + 5000) r.lead = 0;
      saveReminders();
      hint('reminder moved to ' + formatWhen(at));
    });
    var lead = leadSelect(r.lead || 0);
    lead.addEventListener('change', function () {
      var l = parseInt(lead.value, 10) || 0;
      if (l && r.at - l * 60000 <= Date.now() + 5000) { lead.value = '0'; hint('too close for a heads-up'); return; }
      r.lead = l;
      saveReminders();
    });
    var open = document.createElement('button');
    open.type = 'button';
    open.className = 'chip';
    open.textContent = 'Open note';
    open.disabled = !getNote(r.noteId);
    open.addEventListener('click', function () { closePanels(); select(r.noteId); });
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'chip icon';
    x.setAttribute('aria-label', 'Remove reminder');
    x.title = 'Remove reminder';
    x.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';
    x.addEventListener('click', function () {
      reminders = reminders.filter(function (q) { return q.id !== r.id; });
      saveReminders();
    });
    var row = document.createElement('div');
    row.className = 'rem-edit-row';
    var repSel = repeatSelect(r.repeat || '');
    repSel.addEventListener('change', function () { r.repeat = repSel.value; saveReminders(); hint(r.repeat ? 'repeats: ' + REPEAT_LABELS[r.repeat].toLowerCase() : 'no longer repeats'); });
    row.appendChild(time);
    row.appendChild(lead);
    row.appendChild(repSel);
    var row2 = document.createElement('div');
    row2.className = 'rem-edit-row';
    row2.appendChild(open);
    var sp = document.createElement('span');
    sp.className = 'spacer';
    row2.appendChild(sp);
    row2.appendChild(x);
    box.appendChild(text);
    box.appendChild(row);
    box.appendChild(row2);
    return box;
  }

  function renderReminders() {
    var list = pendingReminders();
    els.remCount.hidden = list.length === 0;
    els.remCount.textContent = String(list.length);
    // The bell only appears once there is a reminder.
    var remWrap = els.remBtn.parentNode;
    remWrap.hidden = list.length === 0;
    if (!list.length) { els.remPanel.hidden = true; els.remBtn.setAttribute('aria-expanded', 'false'); }
    els.remPanel.textContent = '';
    var head = document.createElement('p');
    head.className = 'rem-head';
    head.textContent = list.length ? 'Upcoming reminders' : 'No reminders yet. Write a task with a day or time, like “Call Asha tomorrow 5pm”, press Enter, and I will ask.';
    els.remPanel.appendChild(head);
    list.forEach(function (r) { els.remPanel.appendChild(reminderEditor(r)); });
    var perm = document.createElement('p');
    perm.className = 'rem-foot';
    var state = nativeNotify() ? 'granted' : ('Notification' in window) ? Notification.permission : 'unsupported';
    if (state === 'granted') perm.textContent = 'Desktop notifications are on. Reminders fire while Peekaboo is running (closing the window keeps it in the tray).';
    else if (state === 'denied') perm.textContent = 'Desktop notifications are blocked. Reminders will only show inside the app.';
    else if (state === 'default') {
      perm.textContent = 'Desktop notifications are off. ';
      var allow = document.createElement('button');
      allow.type = 'button';
      allow.className = 'chip';
      allow.textContent = 'Turn on';
      allow.addEventListener('click', function () {
        try { Notification.requestPermission().then(renderReminders); } catch (e) {}
      });
      perm.appendChild(allow);
    } else perm.textContent = 'This browser cannot show desktop notifications.';
    els.remPanel.appendChild(perm);
  }

  // ============================================================
  // Text size
  // ============================================================
  var FS_KEY = 'notepad.fs';
  var FS_STEPS = [0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6, 1.8, 2.1];
  var fs = 1;

  function readFontScale() {
    try {
      var v = parseFloat(localStorage.getItem(FS_KEY));
      if (FS_STEPS.indexOf(v) !== -1) return v;
    } catch (e) {}
    return 1;
  }

  function setFontScale(v) {
    fs = v;
    segStyle.v = v;
    refreshSegStyles();
    els.md.style.zoom = String(v);
    els.fsLabel.textContent = Math.round(v * 100) + '%';
    els.fsDown.disabled = v <= FS_STEPS[0];
    els.fsUp.disabled = v >= FS_STEPS[FS_STEPS.length - 1];
    try { localStorage.setItem(FS_KEY, String(v)); } catch (e) {}
  }

  function stepFont(dir) {
    var i = FS_STEPS.indexOf(fs);
    i = Math.min(FS_STEPS.length - 1, Math.max(0, i + dir));
    setFontScale(FS_STEPS[i]);
  }

  // ============================================================
  // Edit menu
  // ============================================================
  function selectionOrAll() {
    var ta = els.text;
    if (ta.selectionStart !== ta.selectionEnd) return { s: ta.selectionStart, e: ta.selectionEnd, picked: true };
    return { s: 0, e: ta.value.length, picked: false };
  }

  function transformText(fn, label) {
    var ta = els.text;
    ta.focus();
    var r = selectionOrAll();
    var src = ta.value.slice(r.s, r.e);
    var out = fn(src);
    if (out === src) { hint('nothing to change'); return; }
    replaceRange(r.s, r.e, out);
    ta.setSelectionRange(r.s, r.s + out.length);
    hint(label + (r.picked ? ' (selection)' : ''));
  }

  function escapeRegex(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  function field(placeholder, value) {
    var i = document.createElement('input');
    i.type = 'text';
    i.className = 'ask-time';
    i.placeholder = placeholder;
    i.setAttribute('aria-label', placeholder);
    i.value = value || '';
    return i;
  }

  function findReplace() {
    var ta = els.text;
    var picked = ta.selectionStart !== ta.selectionEnd ? ta.value.slice(ta.selectionStart, ta.selectionEnd) : '';
    var box = document.createElement('div');
    var find = field('Find', picked.length < 60 && picked.indexOf('\n') === -1 ? picked : '');
    var rep = field('Replace with', '');
    var label = document.createElement('label');
    label.className = 'merge-del';
    var cs = document.createElement('input');
    cs.type = 'checkbox';
    label.appendChild(cs);
    label.appendChild(document.createTextNode(' Match case'));
    box.appendChild(find);
    box.appendChild(rep);
    box.appendChild(label);
    showAsk('Find and replace in this note', box, [
      askButton('Replace all', function () {
        if (!find.value) { find.focus(); return; }
        var re = new RegExp(escapeRegex(find.value), cs.checked ? 'g' : 'gi');
        var count = 0;
        var out = ta.value.replace(re, function () { count++; return rep.value; });
        hideAsk();
        if (!count) { hint('no matches for “' + find.value + '”'); return; }
        replaceRange(0, ta.value.length, out);
        hint('replaced ' + count + (count === 1 ? ' match' : ' matches'));
      }, true),
      askButton('Cancel', hideAsk)
    ], 0);
    find.focus();
  }

  function duplicateNote() {
    var cur = getNote(activeId);
    if (!cur) return;
    var copy = { id: uid(), text: cur.text, updated: Date.now(), color: '', pinned: false, sketch: cur.sketch || '', sketchBase: cur.sketchBase || '', sketchObjs: JSON.parse(JSON.stringify(cur.sketchObjs || [])), group: cur.group || '', images: JSON.parse(JSON.stringify(cur.images || {})), font: cur.font || '', hl: (cur.hl || []).slice(), mind: cur.mind ? JSON.parse(JSON.stringify(cur.mind)) : null, order: topOrder() };
    notes.push(copy);
    freshId = copy.id;
    select(copy.id);
    hint('duplicated');
  }

  function clearNote() {
    if (!segs().some(function (t) { return t.value; })) return;
    confirmAsk('Clear all the text in this note?', 'Clear', function () {
      segs().forEach(function (t) { t.value = ''; });
      growAll();
      textChanged();
    });
  }

  function buildEditMenu() {
    var ta = els.text;
    var items = [
      ['Undo', function () { ta.focus(); document.execCommand('undo'); }],
      ['Redo', function () { ta.focus(); document.execCommand('redo'); }],
      ['Cut', function () {
        ta.focus();
        if (ta.selectionStart === ta.selectionEnd) { hint('select some text first'); return; }
        document.execCommand('cut');
      }],
      ['Paste', function () {
        ta.focus();
        var s = ta.selectionStart;
        var e = ta.selectionEnd;
        if (!navigator.clipboard || !navigator.clipboard.readText) { hint('press Ctrl+V to paste'); return; }
        navigator.clipboard.readText().then(function (t) { if (t) replaceRange(s, e, t); }, function () { hint('press Ctrl+V to paste'); });
      }],
      ['Select all', function () { ta.focus(); ta.select(); }],
      '-',
      ['UPPERCASE', function () { transformText(function (t) { return t.toUpperCase(); }, 'UPPERCASE'); }],
      ['lowercase', function () { transformText(function (t) { return t.toLowerCase(); }, 'lowercase'); }],
      ['Title Case', function () {
        transformText(function (t) {
          return t.toLowerCase().replace(/(^|[\s(\["'“‘-])([a-zà-ɏ])/g, function (m, a, b) { return a + b.toUpperCase(); });
        }, 'Title Case');
      }],
      '-',
      ['Sort lines A to Z', function () {
        transformText(function (t) {
          return t.split('\n').sort(function (a, b) { return a.localeCompare(b, undefined, { sensitivity: 'base' }); }).join('\n');
        }, 'sorted');
      }],
      ['Remove duplicate lines', function () {
        transformText(function (t) {
          var seen = {};
          return t.split('\n').filter(function (l) {
            var k = l.trim().toLowerCase();
            if (!k) return true;
            if (seen[k]) return false;
            seen[k] = true;
            return true;
          }).join('\n');
        }, 'duplicates removed');
      }],
      ['Trim extra spaces', function () {
        transformText(function (t) {
          return t.split('\n').map(function (l) { return l.replace(/[ \t]+$/, '').replace(/(\S)[ \t]{2,}/g, '$1 '); }).join('\n').replace(/\n{3,}/g, '\n\n');
        }, 'spaces trimmed');
      }],
      '-',
      ['Find and replace…', findReplace],
      '-',
      ['Duplicate note', duplicateNote],
      ['Clear note', clearNote]
    ];
    els.editPanel.textContent = '';
    items.forEach(function (it) {
      if (it === '-') {
        var hr = document.createElement('hr');
        hr.className = 'menu-sep';
        els.editPanel.appendChild(hr);
        return;
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'menu-item';
      b.textContent = it[0];
      b.addEventListener('click', function () { closePanels(); it[1](); });
      els.editPanel.appendChild(b);
    });
  }

  // ============================================================
  // Calendar: see reminders by day, add one, drop a date into the note
  // ============================================================
  var calMonth = new Date();
  var calSel = new Date();

  function dayStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function sameDay(a, b) { return dayStart(a).getTime() === dayStart(b).getTime(); }

  function openCalendar() {
    calSel = new Date();
    calMonth = new Date(calSel.getFullYear(), calSel.getMonth(), 1);
    renderCalendar();
    if (typeof els.calDlg.showModal === 'function') els.calDlg.showModal();
    else els.calDlg.setAttribute('open', '');
  }

  function calButton(label, fn, text) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.setAttribute('aria-label', label);
    b.textContent = text;
    b.addEventListener('click', fn);
    return b;
  }

  function renderCalendar() {
    var body = els.calBody;
    body.textContent = '';
    var y = calMonth.getFullYear();
    var m = calMonth.getMonth();

    var head = document.createElement('div');
    head.className = 'cal-head';
    var title = document.createElement('strong');
    title.textContent = calMonth.toLocaleDateString([], { month: 'long', year: 'numeric' });
    head.appendChild(calButton('Previous month', function () { calMonth = new Date(y, m - 1, 1); renderCalendar(); }, '‹'));
    head.appendChild(title);
    head.appendChild(calButton('Next month', function () { calMonth = new Date(y, m + 1, 1); renderCalendar(); }, '›'));
    var spacer = document.createElement('span');
    spacer.className = 'spacer';
    head.appendChild(spacer);
    head.appendChild(calButton('Go to today', function () { calSel = new Date(); calMonth = new Date(calSel.getFullYear(), calSel.getMonth(), 1); renderCalendar(); }, 'Today'));
    body.appendChild(head);

    var grid = document.createElement('div');
    grid.className = 'cal-grid';
    for (var w = 0; w < 7; w++) {
      var wd = document.createElement('span');
      wd.className = 'cal-wd';
      wd.textContent = new Date(2023, 0, 1 + w).toLocaleDateString([], { weekday: 'short' });
      grid.appendChild(wd);
    }
    var counts = {};
    reminders.forEach(function (r) {
      var d = new Date(r.at);
      if (d.getFullYear() === y && d.getMonth() === m) counts[d.getDate()] = (counts[d.getDate()] || 0) + 1;
    });
    var first = new Date(y, m, 1).getDay();
    var days = new Date(y, m + 1, 0).getDate();
    var today = new Date();
    for (var b = 0; b < first; b++) grid.appendChild(document.createElement('span'));
    for (var d = 1; d <= days; d++) {
      (function (day) {
        var date = new Date(y, m, day);
        var cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'cal-day' + (sameDay(date, today) ? ' today' : '') + (sameDay(date, calSel) ? ' sel' : '') + (counts[day] ? ' has' : '');
        cell.setAttribute('aria-label', date.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }) + (counts[day] ? ', ' + counts[day] + ' reminder' + (counts[day] > 1 ? 's' : '') : ''));
        cell.setAttribute('aria-pressed', sameDay(date, calSel) ? 'true' : 'false');
        cell.textContent = String(day);
        cell.addEventListener('click', function () { calSel = date; renderCalendar(); });
        grid.appendChild(cell);
      })(d);
    }
    body.appendChild(grid);

    var panel = document.createElement('div');
    panel.className = 'cal-day-panel';
    var h = document.createElement('h3');
    h.textContent = calSel.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    panel.appendChild(h);
    var todays = reminders.filter(function (r) { return sameDay(new Date(r.at), calSel); }).sort(function (a, b) { return a.at - b.at; });
    if (!todays.length) {
      var none = document.createElement('p');
      none.className = 'rem-head';
      none.textContent = 'No reminders on this day.';
      panel.appendChild(none);
    }
    todays.forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'rem-row';
      var t = document.createElement('span');
      t.className = 'rem-text';
      var tm = document.createElement('b');
      tm.textContent = new Date(r.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + (r.fired ? ' · done' : '');
      t.appendChild(tm);
      t.appendChild(document.createTextNode(r.text));
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'chip icon';
      x.setAttribute('aria-label', 'Remove reminder');
      x.title = 'Remove reminder';
      x.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';
      x.addEventListener('click', function () {
        reminders = reminders.filter(function (q) { return q.id !== r.id; });
        saveReminders();
        renderCalendar();
      });
      row.appendChild(t);
      row.appendChild(x);
      panel.appendChild(row);
    });

    var form = document.createElement('div');
    form.className = 'cal-form';
    var text = field('New reminder, e.g. Call Asha', '');
    var time = document.createElement('input');
    time.type = 'time';
    time.value = '09:00';
    time.className = 'ask-time';
    time.setAttribute('aria-label', 'Time');
    var leadSel = leadSelect(settings.remindLead);
    var repSel = repeatSelect('');
    var msg = document.createElement('p');
    msg.className = 'rem-head';
    var add = askButton('Add reminder', function () {
      var t = text.value.trim();
      if (!t) { text.focus(); return; }
      var hm = (time.value || '09:00').split(':');
      var at = new Date(calSel.getFullYear(), calSel.getMonth(), calSel.getDate(), +hm[0], +hm[1]).getTime();
      if (at <= Date.now()) { msg.textContent = 'That time has already passed. Pick a later time.'; return; }
      addReminder(activeId, t, at, reminderKey(activeId, t), parseInt(leadSel.value, 10) || 0, repSel.value);
      renderCalendar();
    }, true);
    var ins = askButton('Insert date in note', function () {
      var ta = els.text;
      var s = ta.selectionStart;
      var e = ta.selectionEnd;
      els.calDlg.close();
      replaceRange(s, e, calSel.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));
    });
    text.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); add.click(); } });
    var row2 = document.createElement('div');
    row2.className = 'cal-form-row';
    row2.appendChild(text);
    row2.appendChild(time);
    form.appendChild(row2);
    form.appendChild(leadSel);
    form.appendChild(repSel);
    form.appendChild(msg);
    var actions = document.createElement('div');
    actions.className = 'ask-actions';
    actions.appendChild(ins);
    actions.appendChild(add);
    form.appendChild(actions);
    panel.appendChild(form);
    body.appendChild(panel);
  }

  // ============================================================
  // Merge other notes into this one
  // ============================================================
  var mergeUndo = null;

  function openMerge() {
    var cur = getNote(activeId);
    if (!cur) return;
    var others = sorted().filter(function (n) { return n.id !== activeId; });
    if (!others.length) { hint('no other notes to merge'); return; }
    els.mergeTitle.textContent = 'Merge into “' + titleOf(cur) + '”';
    els.mergeList.textContent = '';
    others.forEach(function (n) {
      var row = document.createElement('label');
      row.className = 'merge-row';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.value = n.id;
      var t = document.createElement('span');
      t.className = 'merge-text';
      var b = document.createElement('b');
      b.textContent = titleOf(n);
      var small = document.createElement('small');
      small.textContent = previewOf(n);
      t.appendChild(b);
      t.appendChild(small);
      row.appendChild(cb);
      row.appendChild(t);
      els.mergeList.appendChild(row);
    });
    els.mergeDelete.checked = true;
    if (typeof els.mergeDlg.showModal === 'function') els.mergeDlg.showModal();
    else els.mergeDlg.setAttribute('open', '');
  }

  function doMerge() {
    var ids = Array.prototype.map.call(els.mergeList.querySelectorAll('input:checked'), function (c) { return c.value; });
    if (!ids.length) { hint('pick at least one note'); return; }
    var cur = getNote(activeId);
    if (!cur) return;
    var snapshot = { notes: JSON.stringify(notes), reminders: JSON.stringify(reminders), active: activeId };
    var parts = [cur.text.replace(/\s+$/, '')];
    ids.forEach(function (id) {
      var n = getNote(id);
      if (!n) return;
      parts.push(n.text.trim());
      if (!cur.sketch && n.sketch) cur.sketch = n.sketch;
      cur.images = cur.images || {};
      Object.keys(n.images || {}).forEach(function (k) { cur.images[k] = n.images[k]; });
      reminders.forEach(function (r) {
        if (r.noteId === id) { r.noteId = cur.id; r.key = reminderKey(cur.id, r.text); }
      });
    });
    cur.text = parts.filter(Boolean).join('\n\n');
    cur.updated = Date.now();
    if (els.mergeDelete.checked) notes = notes.filter(function (n) { return ids.indexOf(n.id) === -1; });
    els.mergeDlg.close();
    showText(cur);
    saveReminders();
    renderNoteChrome();
    renderList();
    renderStatus();
    renderPad();
    refreshPreview();
    saveNow();
    mergeUndo = snapshot;
    showAsk('Merged ' + ids.length + (ids.length === 1 ? ' note' : ' notes') + ' into “' + titleOf(cur) + '”.', null, [
      askButton('Undo', function () {
        if (!mergeUndo) return;
        notes = JSON.parse(mergeUndo.notes);
        reminders = JSON.parse(mergeUndo.reminders);
        var back = mergeUndo.active;
        mergeUndo = null;
        saveReminders();
        select(getNote(back) ? back : sorted()[0].id);
        saveNow();
        hideAsk();
      }),
      askButton('OK', hideAsk, true)
    ], 20000);
  }

  // ============================================================
  // Sketch pad: freehand drawing plus smart, movable shapes for flows
  // ============================================================
  // Pen, highlighter and eraser paint on a bitmap layer. Boxes, diamonds, circles, text and arrows are
  // separate objects on top: you can select, move, resize, relabel and delete them, and arrows stay
  // attached to the boxes they connect. The "magic pen" turns a rough hand-drawn shape into a clean one.
  var PAD_W = 1000;
  var PAD_H = 560;
  var PAD_BG = '#ffffff';
  var PAD_COLORS = ['#1f2328', '#e5484d', '#2f9e44', '#1c7ed6', '#f08c00', '#7048e8'];
  var SHAPES = ['rect', 'round', 'diamond', 'ellipse'];
  var padCtx = els.padCanvas.getContext('2d', { willReadFrequently: true });
  var baseCv = document.createElement('canvas');
  baseCv.width = PAD_W;
  baseCv.height = PAD_H;
  var baseCtx = baseCv.getContext('2d', { willReadFrequently: true });
  var objs = [];
  var selId = null;
  var padState = { tool: 'pen', color: PAD_COLORS[0], size: 4, drawing: false, points: [], strokeBase: null, undo: [], redo: [], hasInk: false, drag: null, snapCache: null, rasterDirty: true };

  function isShape(o) { return !!o && SHAPES.indexOf(o.t) !== -1; }
  function isConn(o) { return !!o && (o.t === 'line' || o.t === 'arrow'); }
  function objById(id) { for (var i = 0; i < objs.length; i++) if (objs[i].id === id) return objs[i]; return null; }
  function dist(a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); }

  function pathShape(c, t, x, y, w, h) {
    c.beginPath();
    if (t === 'rect') c.rect(x, y, w, h);
    else if (t === 'round') {
      var r = Math.min(w, h) / 2;
      c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
      c.lineTo(x + r, y + h); c.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); c.closePath();
    } else if (t === 'diamond') {
      c.moveTo(x + w / 2, y); c.lineTo(x + w, y + h / 2); c.lineTo(x + w / 2, y + h); c.lineTo(x, y + h / 2); c.closePath();
    } else c.ellipse(x + w / 2, y + h / 2, Math.max(w / 2, 0.5), Math.max(h / 2, 0.5), 0, 0, Math.PI * 2);
  }

  function fontPx(o) { return Math.max(16, 12 + (o.s || 4) * 3); }
  function drawLabel(c, o, cx, cy, maxW) {
    if (!o.label || (o.id && o.id === padEditId)) return;
    var px = fontPx(o);
    c.fillStyle = o.c;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = '600 ' + px + 'px "Segoe UI", Arial, sans-serif';
    while (maxW && px > 10 && c.measureText(o.label).width > maxW) { px -= 1; c.font = '600 ' + px + 'px "Segoe UI", Arial, sans-serif'; }
    c.fillText(o.label, cx, cy);
  }

  function sidePoints(s) {
    return [{ x: s.x + s.w / 2, y: s.y }, { x: s.x + s.w, y: s.y + s.h / 2 }, { x: s.x + s.w / 2, y: s.y + s.h }, { x: s.x, y: s.y + s.h / 2 }];
  }
  function nearestSide(s, ref) {
    var best = null, bd = 1e9;
    sidePoints(s).forEach(function (p) { var d = dist(p, ref); if (d < bd) { bd = d; best = p; } });
    return best;
  }
  // The two ends of a line or arrow. An end that is attached to a box sits on the box's nearest side.
  function endpoints(o) {
    var A = o.a ? objById(o.a) : null;
    var B = o.b ? objById(o.b) : null;
    if (!isShape(A)) A = null;
    if (!isShape(B)) B = null;
    var p1 = { x: o.x1, y: o.y1 }, p2 = { x: o.x2, y: o.y2 };
    var r1 = B ? { x: B.x + B.w / 2, y: B.y + B.h / 2 } : p2;
    var r2 = A ? { x: A.x + A.w / 2, y: A.y + A.h / 2 } : p1;
    if (A) p1 = nearestSide(A, r1);
    if (B) p2 = nearestSide(B, r2);
    return [p1, p2];
  }

  function drawObj(c, o) {
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.lineWidth = Math.max(2, o.s || 4);
    c.strokeStyle = o.c;
    c.lineJoin = 'round';
    c.lineCap = 'round';
    if (isShape(o)) {
      pathShape(c, o.t, o.x, o.y, o.w, o.h);
      c.fillStyle = PAD_BG;
      c.fill();
      c.stroke();
      drawLabel(c, o, o.x + o.w / 2, o.y + o.h / 2, o.w * (o.t === 'diamond' ? 0.55 : 0.85));
    } else if (o.t === 'text') {
      drawLabel(c, o, o.x, o.y, 0);
    } else if (isConn(o)) {
      var e = endpoints(o);
      c.beginPath();
      c.moveTo(e[0].x, e[0].y);
      c.lineTo(e[1].x, e[1].y);
      if (o.t === 'arrow') {
        var ang = Math.atan2(e[1].y - e[0].y, e[1].x - e[0].x);
        var head = Math.max(14, (o.s || 4) * 4);
        c.moveTo(e[1].x, e[1].y); c.lineTo(e[1].x - head * Math.cos(ang - 0.45), e[1].y - head * Math.sin(ang - 0.45));
        c.moveTo(e[1].x, e[1].y); c.lineTo(e[1].x - head * Math.cos(ang + 0.45), e[1].y - head * Math.sin(ang + 0.45));
      }
      c.stroke();
    }
  }

  function textBox(o) {
    var px = fontPx(o);
    var w = Math.max(30, (o.label || '').length * px * 0.58);
    return { x: o.x - w / 2, y: o.y - px * 0.7, w: w, h: px * 1.4 };
  }

  function drawSel(c) {
    var o = objById(selId);
    if (!o) return;
    c.save();
    c.globalAlpha = 1;
    c.lineWidth = 1.5;
    c.strokeStyle = '#1c7ed6';
    c.fillStyle = '#ffffff';
    c.setLineDash([6, 4]);
    if (isShape(o)) {
      c.strokeRect(o.x - 4, o.y - 4, o.w + 8, o.h + 8);
      c.setLineDash([]);
      c.fillRect(o.x + o.w - 6, o.y + o.h - 6, 12, 12);
      c.strokeRect(o.x + o.w - 6, o.y + o.h - 6, 12, 12);
    } else if (o.t === 'text') {
      var tb = textBox(o);
      c.strokeRect(tb.x - 4, tb.y - 4, tb.w + 8, tb.h + 8);
    } else if (isConn(o)) {
      c.setLineDash([]);
      endpoints(o).forEach(function (p) { c.beginPath(); c.arc(p.x, p.y, 7, 0, Math.PI * 2); c.fill(); c.stroke(); });
    }
    c.restore();
  }

  // Page background for sketching, like Google Keep: squares, dots, rules or nothing.
  var PAD_GRID_KEY = 'notepad.padgrid';
  var padGrid = 'square';
  try { padGrid = localStorage.getItem(PAD_GRID_KEY) || 'square'; } catch (e) {}
  function drawPadGrid(c) {
    if (padGrid === 'none') return;
    var step = 32;
    c.save();
    c.strokeStyle = 'rgba(60, 80, 120, 0.22)';
    c.fillStyle = 'rgba(60, 80, 120, 0.45)';
    c.lineWidth = 1;
    if (padGrid === 'dots') {
      for (var y = step; y < PAD_H; y += step) for (var x = step; x < PAD_W; x += step) { c.beginPath(); c.arc(x, y, 1.6, 0, Math.PI * 2); c.fill(); }
    } else {
      c.beginPath();
      for (var yy = step + 0.5; yy < PAD_H; yy += step) { c.moveTo(0, yy); c.lineTo(PAD_W, yy); }
      if (padGrid === 'square') for (var xx = step + 0.5; xx < PAD_W; xx += step) { c.moveTo(xx, 0); c.lineTo(xx, PAD_H); }
      c.stroke();
    }
    c.restore();
  }

  function buildPadGridMenu() {
    var wrap = $('padGridWrap');
    var btn = $('padGridBtn');
    var panel = $('padGridPanel');
    [['square', 'Square'], ['dots', 'Dots'], ['rules', 'Rules'], ['none', 'None']].forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'grid-opt';
      b.setAttribute('data-grid', o[0]);
      b.innerHTML = '<span class="grid-prev g-' + o[0] + '"></span><span>' + o[1] + '</span>';
      b.addEventListener('click', function () {
        padGrid = o[0];
        try { localStorage.setItem(PAD_GRID_KEY, padGrid); } catch (e) {}
        panel.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
        paintGridChoice();
        padRender();
      });
      panel.appendChild(b);
    });
    function paintGridChoice() {
      Array.prototype.forEach.call(panel.children, function (b) { b.setAttribute('aria-checked', b.getAttribute('data-grid') === padGrid ? 'true' : 'false'); });
    }
    btn.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      btn.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
      if (!panel.hidden) {
        var r = btn.getBoundingClientRect();
        var w = panel.offsetWidth;
        panel.style.top = (r.bottom + 10) + 'px';
        panel.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, window.innerWidth - w - 8)) + 'px';
      }
    });
    document.addEventListener('mousedown', function (e) { if (!panel.hidden && !wrap.contains(e.target)) { panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
    paintGridChoice();
  }

  function padRender(noSel) {
    padCtx.globalAlpha = 1;
    padCtx.globalCompositeOperation = 'source-over';
    padCtx.fillStyle = PAD_BG;
    padCtx.fillRect(0, 0, PAD_W, PAD_H);
    drawPadGrid(padCtx);
    padCtx.drawImage(baseCv, 0, 0);
    objs.forEach(function (o) { drawObj(padCtx, o); });
    if (!noSel && selId) drawSel(padCtx);
    updatePadEmpty();
  }

  // The sketch fills the whole window: the drawing surface is sized to match the screen, one pixel to one pixel.
  function fitPad(minW, minH) {
    var r = els.padCanvas.getBoundingClientRect();
    PAD_W = Math.max(300, Math.round(r.width), minW || 0);
    PAD_H = Math.max(200, Math.round(r.height), minH || 0);
    els.padCanvas.width = PAD_W;
    els.padCanvas.height = PAD_H;
    baseCv.width = PAD_W;
    baseCv.height = PAD_H;
  }

  function setPadOpen(on) {
    document.body.classList.toggle('sketching', !!on);
    els.pad.hidden = !on;
    els.sketchBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    var st = document.getElementById('sketchTop');
    if (st) st.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function updatePadEmpty() {
    els.pad.classList.toggle('empty', !padState.hasInk && objs.length === 0 && !padState.drawing);
  }

  // The drawing pad sits inside the page, at the cursor, while you sketch. When you finish it turns into a
  // picture in that spot (click the picture, or its pen button, to draw on it again).
  function resetPad() {
    padState.undo = [];
    padState.redo = [];
    padState.snapCache = null;
    padState.rasterDirty = true;
    padState.drag = null;
    padState.drawing = false;
    padState.hasInk = false;
    objs = [];
    selId = null;
    baseCtx.clearRect(0, 0, PAD_W, PAD_H);
  }

  function renderPad() {
    if (padHost) closePad();
    var note = getNote(activeId);
    resetPad();
    setPadOpen(false);
    els.sketchBtn.classList.toggle('has-sketch', !!(note && /!\[sketch\]\(img:/i.test(note.text || '')));
    padRender();
  }

  function openPad(editId) {
    var note = getNote(activeId);
    if (!note) return;
    if (padHost) closePad();
    if (previewing) setPreview(false);
    resetPad();
    var host = { noteId: note.id, editId: editId || null, blk: null };
    if (editId) {
      host.blk = findBlock(editId);
      if (!host.blk) return;
      host.blk.style.display = 'none';
      host.blk.before(els.pad);
      var img = new Image();
      img.onload = function () {
        if (padHost !== host) return;
        if (img.naturalWidth > PAD_W || img.naturalHeight > PAD_H) fitPad(img.naturalWidth, img.naturalHeight);
        baseCtx.drawImage(img, 0, 0);
        padState.hasInk = true;
        padState.rasterDirty = true;
        padRender();
      };
      img.src = note.images[editId];
    } else {
      insertAtCaret(els.pad);
    }
    padHost = host;
    setPadOpen(true);
    fitPad(0, 0);
    padRender();
    els.padCanvas.focus();
    try { els.pad.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
  }

  // Finish drawing: the pad turns into a picture at the same spot (or disappears if it is empty).
  function closePad() {
    closeInline(true);
    var h = padHost;
    if (!h) return;
    padHost = null;
    var note = getNote(h.noteId);
    var has = objs.length > 0 || padState.hasInk;
    padRender(true);
    var url = has ? els.padCanvas.toDataURL('image/png') : '';
    if (note) {
      if (h.editId) {
        if (has) {
          note.images[h.editId] = url;
          var im = h.blk.querySelector('img');
          if (im) im.src = url;
          h.blk.style.display = '';
        } else {
          delete note.images[h.editId];
          if (h.blk.parentNode) h.blk.parentNode.removeChild(h.blk);
        }
      } else if (has) {
        var id = uid().replace(/[^a-z0-9]/g, '');
        note.images = note.images || {};
        note.images[id] = url;
        els.pad.before(makeBlock(note, { img: id, token: '![sketch](img:' + id + ')', alt: 'sketch' }));
      }
      note.sketch = '';
    }
    els.doc.after(els.pad);
    setPadOpen(false);
    resetPad();
    padRender();
    normalizeDoc();
    if (note) {
      note.text = composeDoc();
      note.updated = Date.now();
      els.sketchBtn.classList.toggle('has-sketch', /!\[sketch\]\(img:/i.test(note.text));
      renderList();
      renderStatus();
      saveSoon();
      saveNow();
    }
  }

  // Close the sketch without adding it to the note (asks first if there is a drawing that would be lost).
  function cancelPad() {
    closeInline(false);
    var h = padHost;
    if (!h) return;
    var has = objs.length > 0 || padState.hasInk;
    var changed = has && (!h.editId || padState.undo.length > 0);
    if (changed && !window.confirm('Close without saving this sketch? What you drew will be lost.')) return;
    padHost = null;
    var note = getNote(h.noteId);
    if (h.editId && h.blk) h.blk.style.display = '';
    if (note) note.sketch = '';
    els.doc.after(els.pad);
    setPadOpen(false);
    resetPad();
    padRender();
    normalizeDoc();
    if (note) { note.text = composeDoc(); renderList(); renderStatus(); saveSoon(); }
    els.text.focus();
  }

  function toggleSketch() {
    if (padHost) { closePad(); els.text.focus(); }
    else openPad(null);
  }

  // Called after every change on the pad: keeps a draft in the note so nothing is lost if the app closes mid-sketch.
  function saveSketch() {
    var note = padHost ? getNote(padHost.noteId) : null;
    if (!note) return;
    var has = objs.length > 0 || padState.hasInk;
    padRender(true);
    note.sketch = has ? els.padCanvas.toDataURL('image/png') : '';
    padRender();
    note.updated = Date.now();
    saveSoon();
  }

  function padPoint(e) {
    var r = els.padCanvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * PAD_W / r.width, y: (e.clientY - r.top) * PAD_H / r.height };
  }

  // ---- undo: one snapshot before each change (the picture layer is shared while it has not changed)
  function snapshot() {
    if (padState.rasterDirty || !padState.snapCache) {
      padState.snapCache = baseCtx.getImageData(0, 0, PAD_W, PAD_H);
      padState.rasterDirty = false;
    }
    padState.undo.push({ base: padState.snapCache, objs: JSON.stringify(objs), ink: padState.hasInk });
    padState.redo = [];
    if (padState.undo.length > 15) padState.undo.shift();
  }
  function padStep(redo) {
    var from = redo ? padState.redo : padState.undo, to = redo ? padState.undo : padState.redo;
    var snap = from.pop();
    if (!snap) { hint(redo ? 'nothing to redo' : 'nothing to undo'); return; }
    to.push({ base: baseCtx.getImageData(0, 0, PAD_W, PAD_H), objs: JSON.stringify(objs), ink: padState.hasInk });
    baseCtx.putImageData(snap.base, 0, 0);
    padState.snapCache = snap.base;
    padState.rasterDirty = false;
    padState.hasInk = snap.ink;
    objs = JSON.parse(snap.objs);
    if (selId && !objById(selId)) selId = null;
    padRender();
    saveSketch();
  }
  function padUndo() { padStep(false); }
  function padRedo() { padStep(true); }
  function padClear() {
    snapshot();
    baseCtx.clearRect(0, 0, PAD_W, PAD_H);
    padState.rasterDirty = true;
    padState.hasInk = false;
    objs = [];
    selId = null;
    padRender();
    saveSketch();
  }

  // ---- objects
  function hitShape(p) {
    for (var i = objs.length - 1; i >= 0; i--) if (isShape(objs[i]) && inShape(objs[i], p, 6)) return objs[i];
    return null;
  }
  function inShape(o, p, pad) {
    var nx = (p.x - (o.x + o.w / 2)) / (o.w / 2 + pad);
    var ny = (p.y - (o.y + o.h / 2)) / (o.h / 2 + pad);
    if (o.t === 'diamond') return Math.abs(nx) + Math.abs(ny) <= 1;
    if (o.t === 'ellipse') return nx * nx + ny * ny <= 1;
    return Math.abs(nx) <= 1 && Math.abs(ny) <= 1;
  }
  function segDist(p, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var l2 = dx * dx + dy * dy;
    var t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
    return dist(p, { x: a.x + t * dx, y: a.y + t * dy });
  }
  function hitObj(p) {
    for (var i = objs.length - 1; i >= 0; i--) {
      var o = objs[i];
      if (isConn(o)) { var e = endpoints(o); if (segDist(p, e[0], e[1]) < 10) return o; }
      else if (isShape(o)) { if (inShape(o, p, 4)) return o; }
      else if (o.t === 'text') { var b = textBox(o); if (p.x >= b.x - 4 && p.x <= b.x + b.w + 4 && p.y >= b.y - 4 && p.y <= b.y + b.h + 4) return o; }
    }
    return null;
  }

  function addObj(o) {
    o.id = uid().replace(/[^a-z0-9]/g, '');
    o.c = padState.color;
    o.s = padState.size;
    if (o.label === undefined) o.label = '';
    objs.push(o);
    selId = o.id;
    padRender();
    saveSketch();
  }

  function newConnector(t, a, b) {
    var o = { t: t, x1: a.x, y1: a.y, x2: b.x, y2: b.y, a: null, b: null };
    var s1 = hitShape(a), s2 = hitShape(b);
    if (s1) o.a = s1.id;
    if (s2 && s2 !== s1) o.b = s2.id;
    return o;
  }

  // Type a label right on the sketch, where the shape or text sits (no dialog box). Enter or a click elsewhere
  // keeps it, Escape drops it. spec: { cx, cy (centre, in pad pixels), w, s, c, initial, grow, hideId, title }
  var padEditor = null;
  function closeInline(commit) { if (padEditor) padEditor(commit); }
  function inlineLabel(spec, cb) {
    closeInline(true);
    var r = els.padCanvas.getBoundingClientRect();
    var k = r.width / PAD_W;
    var px = fontPx(spec) * k;
    var inp = document.createElement('input');
    inp.type = 'text';
    inp.className = 'pad-inline';
    inp.value = spec.initial || '';
    inp.maxLength = 120;
    inp.spellcheck = false;
    inp.setAttribute('aria-label', spec.title || 'Label');
    inp.style.font = '600 ' + px + 'px "Segoe UI", Arial, sans-serif';
    inp.style.color = spec.c;
    var minW = Math.max(60, spec.w) * k;
    var fit = function () {
      var w = spec.grow ? Math.max(minW, (inp.value.length + 2) * px * 0.62) : minW;
      inp.style.width = w + 'px';
      inp.style.left = (r.left + spec.cx * k - w / 2) + 'px';
    };
    inp.style.height = (px * 1.8) + 'px';
    inp.style.top = (r.top + spec.cy * k - px * 0.9) + 'px';
    fit();
    var done = false;
    var finish = function (commit) {
      if (done) return;
      done = true;
      padEditor = null;
      var v = inp.value.trim();
      if (inp.parentNode) inp.parentNode.removeChild(inp);
      if (spec.hideId) { padEditId = null; padRender(); }
      cb(commit ? v : null);
    };
    padEditor = finish;
    inp.addEventListener('input', fit);
    inp.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); finish(true); els.padCanvas.focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); els.padCanvas.focus(); }
    });
    inp.addEventListener('blur', function () { finish(true); });
    if (spec.hideId) { padEditId = spec.hideId; padRender(); }
    document.body.appendChild(inp);
    setTimeout(function () { if (!done) { inp.focus(); inp.select(); } }, 0);
  }
  var padEditId = null;

  function labelSpec(o, title) {
    var shape = isShape(o);
    return {
      cx: shape ? o.x + o.w / 2 : o.x, cy: shape ? o.y + o.h / 2 : o.y,
      w: shape ? o.w * (o.t === 'diamond' ? 0.55 : 0.85) : Math.max(120, textBox(o).w + 40),
      s: o.s, c: o.c, initial: o.label || '', grow: !shape, hideId: o.id, title: title
    };
  }

  function editLabel(o) {
    if (!o || isConn(o)) return;
    inlineLabel(labelSpec(o, 'Edit label'), function (v) {
      if (v === null || v === o.label) return;
      snapshot();
      o.label = v;
      padRender();
      saveSketch();
    });
  }

  function deleteSelected() {
    var o = objById(selId);
    if (!o) return;
    snapshot();
    objs.forEach(function (c) {
      if (!isConn(c) || (c.a !== o.id && c.b !== o.id)) return;
      var e = endpoints(c);
      c.x1 = e[0].x; c.y1 = e[0].y; c.x2 = e[1].x; c.y2 = e[1].y;
      if (c.a === o.id) c.a = null;
      if (c.b === o.id) c.b = null;
    });
    objs = objs.filter(function (x) { return x !== o; });
    selId = null;
    padRender();
    saveSketch();
  }

  // ---- magic pen: turn a rough stroke into a clean line, box, diamond or circle
  function resample(pts, n) {
    var total = 0, i;
    for (i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
    var step = total / (n - 1), out = [pts[0]], acc = 0, prev = pts[0];
    for (i = 1; i < pts.length && out.length < n; i++) {
      var d = dist(prev, pts[i]);
      while (acc + d >= step && out.length < n) {
        var t = (step - acc) / d;
        prev = { x: prev.x + (pts[i].x - prev.x) * t, y: prev.y + (pts[i].y - prev.y) * t };
        out.push(prev);
        d = dist(prev, pts[i]);
        acc = 0;
      }
      acc += d;
      prev = pts[i];
    }
    while (out.length < n) out.push(pts[pts.length - 1]);
    return out;
  }
  function recognize(pts) {
    if (pts.length < 5) return null;
    var len = 0, i, minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    for (i = 0; i < pts.length; i++) {
      if (i) len += dist(pts[i - 1], pts[i]);
      minx = Math.min(minx, pts[i].x); maxx = Math.max(maxx, pts[i].x);
      miny = Math.min(miny, pts[i].y); maxy = Math.max(maxy, pts[i].y);
    }
    if (len < 40) return null;
    var bw = maxx - minx, bh = maxy - miny;
    var first = pts[0], last = pts[pts.length - 1], gap = dist(first, last);
    if (gap >= Math.max(20, len * 0.18)) {
      var dev = 0;
      for (i = 0; i < pts.length; i++) dev = Math.max(dev, segDist(pts[i], first, last));
      return gap >= 30 && dev <= Math.max(10, gap * 0.07) ? { t: 'line', a: first, b: last } : null;
    }
    if (bw < 25 || bh < 25) return null;
    var rs = resample(pts, 64), cx = (minx + maxx) / 2, cy = (miny + maxy) / 2, sE = 0, sD = 0, sR = 0;
    rs.forEach(function (p) {
      var nx = (p.x - cx) / (bw / 2), ny = (p.y - cy) / (bh / 2);
      sE += Math.abs(Math.sqrt(nx * nx + ny * ny) - 1);
      sD += Math.abs(Math.abs(nx) + Math.abs(ny) - 1);
      sR += Math.abs(Math.min(1 - Math.abs(nx), 1 - Math.abs(ny)));
    });
    sE /= 64; sD /= 64; sR /= 64;
    var best = Math.min(sE, sD, sR);
    if (best > 0.16) return null;
    return { t: best === sR ? 'rect' : best === sD ? 'diamond' : 'ellipse', x: minx, y: miny, w: bw, h: bh };
  }

  // ---- freehand strokes on the picture layer
  function drawStroke() {
    var pts = padState.points, tool = padState.tool, size = padState.size;
    baseCtx.putImageData(padState.strokeBase, 0, 0);
    baseCtx.lineJoin = 'round';
    baseCtx.lineCap = 'round';
    baseCtx.globalAlpha = tool === 'marker' ? 0.32 : 1;
    baseCtx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    baseCtx.strokeStyle = baseCtx.fillStyle = padState.color;
    baseCtx.lineWidth = tool === 'marker' ? size * 3 : tool === 'eraser' ? size * 4 : size;
    if (pts.length === 1) {
      baseCtx.beginPath();
      baseCtx.arc(pts[0].x, pts[0].y, baseCtx.lineWidth / 2, 0, Math.PI * 2);
      baseCtx.fill();
    } else {
      baseCtx.beginPath();
      baseCtx.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < pts.length - 1; i++) {
        baseCtx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
      }
      baseCtx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
      baseCtx.stroke();
    }
    baseCtx.globalAlpha = 1;
    baseCtx.globalCompositeOperation = 'source-over';
    padRender();
  }

  function endFreehand() {
    padState.drawing = false;
    var pts = padState.points;
    var rec = padState.tool === 'magic' ? recognize(pts) : null;
    if (rec) {
      baseCtx.putImageData(padState.strokeBase, 0, 0);   // drop the rough stroke, keep the clean shape
      if (rec.t === 'line') {
        var o = newConnector('line', rec.a, rec.b);
        if (o.a || o.b) o.t = 'arrow';
        addObj(o);
      } else {
        addObj({ t: rec.t, x: rec.x, y: rec.y, w: rec.w, h: rec.h });
        var shape = objById(selId);
        inlineLabel(labelSpec(shape, 'Label this shape'), function (v) {
          if (v) { shape.label = v; padRender(); saveSketch(); }
        });
      }
      return;
    }
    padState.hasInk = true;
    padState.rasterDirty = true;
    padRender();
    saveSketch();
  }

  // ---- pointer handling
  function nearPt(p, q, r) { return dist(p, q) <= r; }

  els.padCanvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    els.padCanvas.focus();
    var p = padPoint(e), tool = padState.tool;
    if (tool === 'text') {
      inlineLabel({ cx: p.x, cy: p.y, w: 120, s: padState.size, c: padState.color, initial: '', grow: true, title: 'Add text' }, function (v) {
        if (v) { snapshot(); addObj({ t: 'text', x: p.x, y: p.y, label: v }); }
      });
      return;
    }
    els.padCanvas.setPointerCapture(e.pointerId);
    if (tool === 'select') {
      var cur = objById(selId);
      if (cur && isShape(cur) && nearPt(p, { x: cur.x + cur.w, y: cur.y + cur.h }, 14)) { padState.drag = { mode: 'resize', o: cur, snapped: false }; return; }
      if (cur && isConn(cur)) {
        var ep = endpoints(cur);
        if (nearPt(p, ep[0], 14)) { padState.drag = { mode: 'end1', o: cur, snapped: false }; return; }
        if (nearPt(p, ep[1], 14)) { padState.drag = { mode: 'end2', o: cur, snapped: false }; return; }
      }
      var hit = hitObj(p);
      selId = hit ? hit.id : null;
      padRender();
      if (hit) padState.drag = { mode: 'move', o: hit, last: p, snapped: false };
      return;
    }
    if (SHAPES.indexOf(tool) !== -1 || tool === 'line' || tool === 'arrow') {
      snapshot();
      padState.drag = { mode: 'create', tool: tool, start: p, cur: p };
      return;
    }
    snapshot();                                              // pen, highlighter, eraser, magic pen
    padState.strokeBase = baseCtx.getImageData(0, 0, PAD_W, PAD_H);
    padState.drawing = true;
    padState.points = [p];
    drawStroke();
  });

  els.padCanvas.addEventListener('pointermove', function (e) {
    var p = padPoint(e), d = padState.drag;
    if (padState.drawing) { padState.points.push(p); drawStroke(); return; }
    if (!d) return;
    if (d.mode === 'create') {
      d.cur = p;
      padRender();
      var tmp = d.tool === 'line' || d.tool === 'arrow'
        ? { t: d.tool, x1: d.start.x, y1: d.start.y, x2: p.x, y2: p.y, a: null, b: null, c: padState.color, s: padState.size }
        : { t: d.tool, x: Math.min(d.start.x, p.x), y: Math.min(d.start.y, p.y), w: Math.abs(p.x - d.start.x), h: Math.abs(p.y - d.start.y), c: padState.color, s: padState.size, label: '' };
      drawObj(padCtx, tmp);
      return;
    }
    var o = d.o;
    if (!d.snapped) { snapshot(); d.snapped = true; }
    if (d.mode === 'resize') { o.w = Math.max(30, p.x - o.x); o.h = Math.max(24, p.y - o.y); }
    else if (d.mode === 'end1') { o.a = null; o.x1 = p.x; o.y1 = p.y; }
    else if (d.mode === 'end2') { o.b = null; o.x2 = p.x; o.y2 = p.y; }
    else {
      var dx = p.x - d.last.x, dy = p.y - d.last.y;
      d.last = p;
      if (isConn(o)) {
        var e2 = endpoints(o);
        o.x1 = e2[0].x + dx; o.y1 = e2[0].y + dy; o.x2 = e2[1].x + dx; o.y2 = e2[1].y + dy;
        o.a = null; o.b = null;
      } else { o.x += dx; o.y += dy; }
    }
    padRender();
  });

  function endPointer(e) {
    if (padState.drawing) { endFreehand(); return; }
    var d = padState.drag;
    padState.drag = null;
    if (!d) return;
    var p = padPoint(e);
    if (d.mode === 'create') {
      var a = d.start, b = p;
      if (d.tool === 'line' || d.tool === 'arrow') {
        if (dist(a, b) < 10) { padState.undo.pop(); padRender(); return; }
        addObj(newConnector(d.tool, a, b));
        return;
      }
      var w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y), x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
      if (w < 12 && h < 12) { w = 140; h = 80; x = a.x - 70; y = a.y - 40; }   // a click drops a default-size shape
      addObj({ t: d.tool, x: x, y: y, w: w, h: h });
      var shape = objById(selId);
      inlineLabel(labelSpec(shape, 'Label this shape'), function (v) {
        if (v) { shape.label = v; padRender(); saveSketch(); }
      });
      return;
    }
    if (d.snapped) {
      if (d.mode === 'end1') { var s1 = hitShape(p); if (s1) d.o.a = s1.id; }
      if (d.mode === 'end2') { var s2 = hitShape(p); if (s2) d.o.b = s2.id; }
      padRender();
      saveSketch();
    }
  }
  els.padCanvas.addEventListener('pointerup', endPointer);
  els.padCanvas.addEventListener('pointercancel', function () { padState.drag = null; if (padState.drawing) endFreehand(); });

  els.padCanvas.addEventListener('dblclick', function (e) {
    var o = hitObj(padPoint(e));
    if (o) { selId = o.id; padRender(); editLabel(o); }
  });

  els.padCanvas.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); if (e.shiftKey) padRedo(); else padUndo(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); padRedo(); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && selId) { e.preventDefault(); deleteSelected(); return; }
    if (e.key === 'Escape' && selId) { selId = null; padRender(); }
  });

  function padSave() {
    padRender(true);
    var url = els.padCanvas.toDataURL('image/png');
    padRender();
    downloadBlob(dataUrlToBlob(url), 'sketch.png');
  }

  function dataUrlToBlob(url) {
    var bin = atob(url.split(',')[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: 'image/png' });
  }

  function buildPadTools() {
    els.padColors.textContent = '';
    PAD_COLORS.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pad-color';
      b.style.setProperty('--c', c);
      b.setAttribute('aria-label', 'Color ' + (i + 1));
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.addEventListener('click', function () {
        padState.color = c;
        if (padState.tool === 'eraser') setTool('pen');
        var sel = objById(selId);
        if (sel && padState.tool === 'select') { snapshot(); sel.c = c; padRender(); saveSketch(); }
        Array.prototype.forEach.call(els.padColors.children, function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      });
      els.padColors.appendChild(b);
    });
    Array.prototype.forEach.call(els.padTools.querySelectorAll('[data-tool]'), function (b) {
      b.addEventListener('click', function () { setTool(b.getAttribute('data-tool')); });
    });
    els.padSize.addEventListener('input', function () {
      padState.size = +els.padSize.value;
      var sel = objById(selId);
      if (sel && padState.tool === 'select') { sel.s = padState.size; padRender(); }
    });
    els.padSize.addEventListener('change', function () { if (objById(selId) && padState.tool === 'select') saveSketch(); });
    els.padUndo.addEventListener('click', padUndo);
    els.padRedo.addEventListener('click', padRedo);
    els.padClear.addEventListener('click', padClear);
    els.padSave.addEventListener('click', padSave);
    buildPadGridMenu();
    $('padClose').addEventListener('click', cancelPad);
    $('padDone').addEventListener('click', function () { if (padHost) { closePad(); els.text.focus(); } });
    $('padBack').addEventListener('click', function () { if (padHost) { closePad(); els.text.focus(); } });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && padHost && !e.defaultPrevented && !document.querySelector('.dlg[open], dialog[open]')) { e.preventDefault(); closePad(); els.text.focus(); }
    });
  }

  function setTool(tool) {
    padState.tool = tool;
    els.padCanvas.style.cursor = tool === 'select' ? 'default' : tool === 'text' ? 'text' : 'crosshair';
    Array.prototype.forEach.call(els.padTools.querySelectorAll('[data-tool]'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-tool') === tool ? 'true' : 'false');
    });
  }

  // ============================================================
  // Automatic colors. A note takes its group's color, or one of its own.
  // ============================================================
  function hashStr(s) {
    var h = 7;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return Math.abs(h);
  }

  function colorOf(n) {
    var key = n.group ? 'g:' + n.group.toLowerCase() : 'n:' + n.id;
    return PALETTE[hashStr(key) % PALETTE.length].hex;
  }

  // ============================================================
  // Groups
  // ============================================================
  var groups = [];
  var filterGroup = null;
  var UNGROUPED = 'Ungrouped';

  function allGroups() {
    var seen = {};
    var out = [];
    groups.concat(notes.map(function (n) { return n.group || ''; })).forEach(function (g) {
      if (g && !seen[g.toLowerCase()]) { seen[g.toLowerCase()] = true; out.push(g); }
    });
    return out.sort(function (a, b) { return a.localeCompare(b, undefined, { sensitivity: 'base' }); });
  }

  function groupCount(g) {
    return notes.filter(function (n) { return n.group === g; }).length;
  }

  function cleanGroupName(v) {
    return String(v || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  }

  function findGroup(name) {
    var low = name.toLowerCase();
    var all = allGroups();
    for (var i = 0; i < all.length; i++) if (all[i].toLowerCase() === low) return all[i];
    return '';
  }

  function dotFor(g) {
    var d = document.createElement('span');
    d.className = 'gdot';
    d.style.setProperty('--c', colorOf({ id: '', group: g }));
    d.setAttribute('aria-hidden', 'true');
    return d;
  }

  function renderGroupBar() {
    var all = allGroups();
    els.groupBar.textContent = '';
    els.groupBar.hidden = !all.length;     // no "New project" chip here any more: with no projects the bar is hidden
    if (filterGroup && all.indexOf(filterGroup) === -1) filterGroup = null;
    all.forEach(function (g) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'gchip';
      b.setAttribute('aria-pressed', g === filterGroup ? 'true' : 'false');
      b.title = g === filterGroup ? 'Show all projects' : 'Show only ' + g;
      b.appendChild(dotFor(g));
      var t = document.createElement('span');
      t.textContent = g + ' ' + groupCount(g);
      b.appendChild(t);
      b.addEventListener('click', function () {
        filterGroup = g === filterGroup ? null : g;
        renderGroupBar();
        setFilter(filterPinned);
      });
      // drop a note (from the list or the tab bar) on a project chip to put it in that project
      b.addEventListener('dragover', function (e) { if (!dragId && !tabDrag) return; e.preventDefault(); b.classList.add('drop-into'); });
      b.addEventListener('dragleave', function () { b.classList.remove('drop-into'); });
      b.addEventListener('drop', function (e) {
        var nid = dragId || (tabDrag && tabDrag.id);
        if (!nid) return;
        e.preventDefault(); b.classList.remove('drop-into');
        dragId = null; tabDrag = null;
        moveNoteToGroup(nid, g);
        if (panes.tabs.indexOf(nid) >= 0) { groupTabs(); savePanes(); tabSig = ''; renderPanes(); }
      });
      els.groupBar.appendChild(b);
    });
    els.tabAll.setAttribute('aria-pressed', filterPinned || filterGroup ? 'false' : 'true');
  }

  function renderGroupChrome() {
    var note = getNote(activeId);
    var g = note && note.group ? note.group : '';
    els.groupLabel.textContent = g || UNGROUPED;
    els.groupBtn.classList.toggle('on', !!g);
    els.groupDot.style.setProperty('--c', g ? colorOf({ id: '', group: g }) : 'transparent');
    els.groupDot.hidden = !g;
    // the folder button is filled with its project's colour (a soft blue when the note has no project)
    if (g) els.groupBtn.style.setProperty('--folder-bg', colorOf({ id: '', group: g })); else els.groupBtn.style.removeProperty('--folder-bg');
  }

  function setGroup(name) {
    var note = getNote(activeId);
    if (!note) return;
    name = cleanGroupName(name);
    var existing = name ? findGroup(name) : '';
    note.group = existing || name;
    if (note.group && groups.indexOf(note.group) === -1) groups.push(note.group);
    note.updated = Date.now();
    renderNoteChrome();
    renderGroupBar();
    renderList();
    saveSoon();
  }

  function groupPrompt(title, initial, ok) {
    var input = field('Group name', initial);
    input.maxLength = 30;
    var go = askButton('Save', function () {
      var v = cleanGroupName(input.value);
      if (!v) { input.focus(); return; }
      hideAsk();
      ok(v);
    }, true);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); go.click(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideAsk(); }
    });
    showAsk(title, input, [go, askButton('Cancel', hideAsk)], 0);
    els.ask.classList.add('ask-confirm');   // centred on the screen, not tucked at the bottom edge
    input.focus();
    input.select();
  }

  function renameGroup(oldName, newName) {
    var target = findGroup(newName) || newName;
    notes.forEach(function (n) { if (n.group === oldName) n.group = target; });
    groups = groups.filter(function (g) { return g !== oldName; });
    if (groups.indexOf(target) === -1) groups.push(target);
    if (filterGroup === oldName) filterGroup = target;
    renderNoteChrome();
    renderGroupBar();
    renderList();
    saveNow();
  }

  function deleteGroup(name) {
    if (!window.confirm('Remove the project “' + name + '”? Its notes are kept.')) return;
    notes.forEach(function (n) { if (n.group === name) n.group = ''; });
    groups = groups.filter(function (g) { return g !== name; });
    if (filterGroup === name) filterGroup = null;
    renderNoteChrome();
    renderGroupBar();
    renderList();
    saveNow();
  }

  function groupMenuItem(label, fn, current, dotGroup) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'menu-item' + (current ? ' current' : '');
    if (dotGroup) b.appendChild(dotFor(dotGroup));
    var t = document.createElement('span');
    t.textContent = label;
    b.appendChild(t);
    if (current) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', function () { closePanels(); fn(); });
    els.groupPanel.appendChild(b);
  }

  function groupSep() {
    var hr = document.createElement('hr');
    hr.className = 'menu-sep';
    els.groupPanel.appendChild(hr);
  }

  function buildGroupMenu() {
    var note = getNote(activeId);
    var cur = note && note.group ? note.group : '';
    els.groupPanel.textContent = '';
    groupMenuItem(UNGROUPED, function () { setGroup(''); }, !cur);
    allGroups().forEach(function (g) {
      groupMenuItem(g, function () { setGroup(g); }, g === cur, g);
    });
    groupSep();
    groupMenuItem('New project…', function () {
      groupPrompt('New project for this note', '', setGroup);
    });
    if (cur) {
      groupMenuItem('Rename “' + cur + '”…', function () {
        groupPrompt('Rename this project', cur, function (v) { renameGroup(cur, v); });
      });
      groupMenuItem('Remove project “' + cur + '”', function () { deleteGroup(cur); });
    }
  }

  // ============================================================
  // Markdown: headings, links, images, preview, and .md export
  // ============================================================
  var previewing = false;

  function safeUrl(u) {
    return /^(https?:\/\/|mailto:)/i.test(u) ? u : '';
  }

  function normalizeUrl(u) {
    u = u.trim();
    if (!u) return '';
    if (/^(https?:\/\/|mailto:)/i.test(u)) return u;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u)) return 'mailto:' + u;
    if (/^[^\s.]+\.[^\s]{2,}$/.test(u)) return 'https://' + u;
    return '';
  }

  function imgSrc(url, note) {
    var m = /^img:([a-z0-9]+)$/i.exec(url);
    if (m) return note && note.images && note.images[m[1]] ? note.images[m[1]] : '';
    return /^(https:\/\/|data:image\/)/i.test(url) ? url : '';
  }

  function mdInline(s, note) {
    var parts = [];
    function stash(h) { parts.push(h); return '\u0001' + (parts.length - 1) + '\u0001'; }
    s = s.replace(/`([^`]+)`/g, function (m, c) { return stash('<code>' + esc(c) + '</code>'); });
    s = esc(s);
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt, url) {
      var src = imgSrc(url.replace(/&amp;/g, '&'), note);
      var wm = /^(.*)\|(\d{2,4})$/.exec(alt);
      if (wm) alt = wm[1];
      return src ? stash('<img src="' + esc(src) + '" alt="' + alt + '"' + (wm ? ' style="width:' + wm[2] + 'px;max-width:100%"' : '') + '>') : m;
    });
    s = s.replace(/\[\[([^\[\]\n]+?)\]\]/g, function (m, t) {
      var p = t.split('|');
      var target = p[0].trim();
      var label = (p[1] || p[0]).trim();
      return stash('<a href="#" class="wikilink' + (noteByTitle(unesc(target)) ? '' : ' missing') + '" data-title="' + target + '">' + label + '</a>');
    });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, t, url) {
      var u = safeUrl(url.replace(/&amp;/g, '&'));
      return u ? stash('<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + t + '</a>') : t;
    });
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, function (m, pre, url) {
      var raw = url.replace(/&amp;/g, '&');
      var clean = raw.replace(/[.,;:!?]+$/, '');
      return pre + stash('<a href="' + esc(clean) + '" target="_blank" rel="noopener noreferrer">' + esc(clean) + '</a>') + esc(raw.slice(clean.length));
    });
    // same pair rules as the editor (FMT_RULES), so C++, 2+2=4, x==y, ~tilde~ and a*b read the same in both places
    var TAGS = { bi: ['<strong><em>', '</em></strong>'], b: ['<strong>', '</strong>'], i: ['<em>', '</em>'], u: ['<u>', '</u>'], s: ['<del>', '</del>'], h: ['<mark>', '</mark>'] };
    (typeof FMT_RULES !== 'undefined' ? FMT_RULES : []).forEach(function (r) { var t = TAGS[r.f]; s = s.replace(r.rx, function (m, g) { return t[0] + g + t[1]; }); });
    var again = true;
    while (again) {
      again = false;
      s = s.replace(/\u0001(\d+)\u0001/g, function (m, i) { again = true; return parts[+i]; });
    }
    return s;
  }

  // Formatting marks that open on one line and close on a later line (for example **...** or ==...== wrapped around several
  // lines) are given to every line in between, so the preview shows them instead of raw marks.
  var SPREAD = [
    { mk: '++', rx: /\+\+/g },
    { mk: '~~', rx: /~~/g },
    { mk: '==', rx: /==/g },
    { mk: '**', rx: /\*\*/g },
    { mk: '*', rx: /(?<!\*)\*(?=[^\s*])|(?<=[^\s*])\*(?!\*)|(?<!\*)\*$/g }
  ];
  function spreadMarks(text) {
    if (text.indexOf('\n') < 0) return text;
    var lines = text.split('\n');
    var fence = lines.map(function (l) { return /^```/.test(l); });
    var inCode = [], on = false;
    lines.forEach(function (l, i) { if (fence[i]) { on = !on; inCode.push(true); } else inCode.push(on); });
    SPREAD.forEach(function (sp) {
      var cnt = lines.map(function (l, i) { return inCode[i] ? 0 : (l.match(sp.rx) || []).length; });
      for (var i = 0; i < lines.length; i++) {
        if (cnt[i] % 2 === 0) continue;
        var j = -1;
        for (var k = i + 1; k < lines.length && k < i + 300; k++) { if (inCode[k]) break; if (cnt[k] % 2 === 1) { j = k; break; } }
        if (j < 0) continue;
        var last = null, ms = [], m;
        sp.rx.lastIndex = 0;
        while ((m = sp.rx.exec(lines[i]))) ms.push(m.index);
        var at = ms[ms.length - 1];
        var before = lines[i].slice(0, at), after = lines[i].slice(at + sp.mk.length);
        lines[i] = before + (after.trim() ? sp.mk + after + sp.mk : after);
        for (var q = i + 1; q < j; q++) { var t = lines[q]; if (t.trim()) { var w = /^\s*/.exec(t)[0]; lines[q] = w + sp.mk + t.slice(w.length) + sp.mk; } }
        sp.rx.lastIndex = 0;
        var c = sp.rx.exec(lines[j]);
        var b2 = lines[j].slice(0, c.index), a2 = lines[j].slice(c.index + sp.mk.length);
        lines[j] = b2.trim() ? sp.mk + b2 + sp.mk + a2 : b2 + a2;
        cnt[i] = 0; cnt[j] = 0;
        i = j;
      }
    });
    return lines.join('\n');
  }

  function renderMarkdown(text, note) {
    text = spreadMarks(text);
    var lines = text.split('\n');
    var out = [];
    var para = [];
    var list = null;
    var lvl = 0;

    function flushPara() {
      if (para.length) out.push('<p>' + para.map(function (l) { return mdInline(l, note); }).join('<br>') + '</p>');
      para = [];
    }
    function flushList() {
      if (list) out.push('</' + list + '>');
      list = null;
    }
    function item(kind, html, cls) {
      flushPara();
      if (list !== kind) { flushList(); out.push('<' + kind + ' class="md-list">'); list = kind; }
      out.push('<li' + (cls ? ' class="' + cls + '"' : '') + (lvl ? ' style="--lvl:' + lvl + '"' : '') + '>' + html + '</li>');
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var m;
      lvl = Math.min(MAX_INDENT, Math.floor(leadingSpace(line).replace(/\t/g, unit()).length / settings.indent));
      if (/^```/.test(line)) {
        flushPara(); flushList();
        var code = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i++; }
        var csvRows = /^```\s*csv\s*$/i.test(line) ? parseCsv(code.join('\n')) : null;
        out.push(csvRows ? tableHtml(csvRows, function (c) { return mdInline(c, note); }) : '<pre><code>' + esc(code.join('\n')) + '</code></pre>');
        continue;
      }
      if (!line.trim()) { flushPara(); flushList(); continue; }
      var tn = tableRunLength(lines, i);
      if (tn) {
        flushPara(); flushList();
        out.push(tableHtml(tableRows(lines.slice(i, i + tn)), function (c) { return mdInline(c, note); }));
        i += tn - 1;
        continue;
      }
      if ((m = /^(#{1,6})\s+(.*)$/.exec(line))) {
        flushPara(); flushList();
        out.push('<h' + m[1].length + '>' + mdInline(m[2], note) + '</h' + m[1].length + '>');
      } else if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
        flushPara(); flushList();
        out.push('<hr>');
      } else if ((m = /^>\s?(.*)$/.exec(line))) {
        flushPara(); flushList();
        out.push('<blockquote>' + mdInline(m[1], note) + '</blockquote>');
      } else if ((m = /^\s*(?:[☐]|[-*+]\s\[ \])\s(.*)$/.exec(line))) {
        item('ul', '<span class="box" aria-hidden="true">☐</span> ' + mdInline(m[1], note), 'task');
      } else if ((m = /^\s*✔\s(.*)$/.exec(line))) {
        item('ul', '<span class="box" aria-hidden="true">✔</span> ' + mdInline(m[1], note), 'task done');
      } else if ((m = /^\s*(?:[☑]|[-*+]\s\[[xX]\])\s(.*)$/.exec(line))) {
        item('ul', '<span class="box" aria-hidden="true">☑</span> ' + mdInline(m[1], note), 'task done');
      } else if ((m = /^\s*(?:[-*+•])\s(.*)$/.exec(line))) {
        item('ul', mdInline(m[1], note));
      } else if ((m = /^\s*\d+[.)]\s(.*)$/.exec(line))) {
        item('ol', mdInline(m[1], note));
      } else {
        flushList();
        para.push(line);
      }
    }
    flushPara(); flushList();
    return out.join('\n');
  }

  function refreshPreview() {
    if (!previewing) return;
    var note = getNote(activeId);
    var html = renderMarkdown(note ? note.text : '', note);
    els.md.innerHTML = html || '<p class="md-empty">Nothing to preview yet.</p>';
    addFolds(els.md);
    Array.prototype.forEach.call(els.md.querySelectorAll('table.md-table'), function (t, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'csv-dl'; b.textContent = '\u2193 CSV';
      b.title = 'Download this table as a .csv file';
      b.addEventListener('click', function () {
        var rows = Array.prototype.map.call(t.rows, function (r) { return Array.prototype.map.call(r.cells, function (c) { return c.textContent.trim(); }); });
        saveCsv(rows, i + 1);
      });
      t.parentNode.insertBefore(b, t);
    });
  }

  function saveCsv(rows, n) {
    var note = getNote(activeId);
    var name = (note ? titleOf(note) : 'table').replace(/[\\/:*?"<>|\u2026]/g, '').trim() || 'table';
    if (n) name += '-table' + n;
    downloadBlob(new Blob(['\ufeff' + rowsToCsv(rows) + '\n'], { type: 'text/csv;charset=utf-8' }), name + '.csv');
    hint('saved ' + name + '.csv');
  }

  // :csv dl — download the selected table/CSV, or every table in the note, as .csv files.
  function csvDownload() {
    var ta = els.text, found = [];
    var sel = ta.selectionStart !== ta.selectionEnd ? ta.value.slice(ta.selectionStart, ta.selectionEnd) : '';
    if (sel) {
      var sl = sel.replace(/\n+$/, '').split('\n');
      var r = tableRunLength(sl, 0) === sl.length ? tableRows(sl) : parseCsv(sel);
      if (r) found.push(r);
    } else {
      var lines = ta.value.split('\n');
      for (var i = 0; i < lines.length; i++) {
        var tn = tableRunLength(lines, i);
        if (tn) { found.push(tableRows(lines.slice(i, i + tn))); i += tn - 1; }
        else if (/^```\s*csv\s*$/i.test(lines[i])) {
          var j = i + 1, buf = [];
          while (j < lines.length && !/^```/.test(lines[j])) buf.push(lines[j++]);
          var pr = parseCsv(buf.join('\n'));
          if (pr) found.push(pr);
          i = j;
        }
      }
    }
    if (!found.length) { hint('no table or CSV found. Select CSV lines, or write a table first'); return; }
    found.forEach(function (rows, k) { saveCsv(rows, found.length > 1 ? k + 1 : 0); });
  }

  // Indent collapse: a list item followed by deeper-indented items gets a ▾ / ▸ button that hides them.
  function addFolds(root) {
    Array.prototype.forEach.call(root.querySelectorAll('ul.md-list, ol.md-list'), function (list) {
      var items = Array.prototype.slice.call(list.children);
      var lv = items.map(function (li) { return parseInt(li.style.getPropertyValue('--lvl') || '0', 10) || 0; });
      items.forEach(function (li, i) {
        if (!(lv[i + 1] > lv[i])) return;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'fold'; b.textContent = '\u25BE';
        b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-label', 'Collapse');
        b.addEventListener('click', function () {
          var open = b.getAttribute('aria-expanded') !== 'true';
          b.setAttribute('aria-expanded', open ? 'true' : 'false');
          b.setAttribute('aria-label', open ? 'Collapse' : 'Expand');
          b.textContent = open ? '\u25BE' : '\u25B8';
          for (var j = i + 1; j < items.length && lv[j] > lv[i]; j++) items[j].hidden = !open;
          if (open) { // keep nested collapsed branches hidden
            for (var k = i + 1; k < items.length && lv[k] > lv[i]; k++) {
              var nb = items[k].querySelector('.fold[aria-expanded="false"]');
              if (nb) for (var m = k + 1; m < items.length && lv[m] > lv[k]; m++) items[m].hidden = true;
            }
          }
        });
        li.insertBefore(b, li.firstChild);
      });
    });
  }

  function setPreview(on) {
    previewing = on;
    document.body.classList.toggle('previewing', on);
    els.doc.hidden = on;
    els.md.hidden = !on;
    if (on) refreshPreview(); else { growAll(); els.text.focus(); }
  }

  // Markdown text for saving: a real heading, "- [ ]" tasks, and images inline.
  function toMarkdown(note) {
    var lines = note.text.split('\n');
    var titled = !!(note.title && note.title.trim());
    var out = lines.map(function (raw) {
      var line = raw;
      var p = parseLine(line);
      if (p) {
        if (p.kind === 'bullet' && !p.checked) line = p.indent + '- ' + p.body;
        else line = p.indent + '- [' + (p.checked ? 'x' : ' ') + '] ' + p.body;
      }
      if (!titled && line.trim()) {
        titled = true;
        if (!/^#{1,6}\s/.test(line) && !p && !/^!\[/.test(line.trim())) line = '# ' + line.trim();
      }
      return line;
    });
    var md = out.join('\n').replace(/!\[([^\]|]*)\|\d{2,4}\]/g, '![$1]').replace(/\(img:([a-z0-9]+)\)/gi, function (m, id) {
      return note.images && note.images[id] ? '(' + note.images[id] + ')' : m;
    });
    if (note.sketch) md = md.replace(/\s+$/, '') + '\n\n![sketch](' + note.sketch + ')\n';
    if (note.title && note.title.trim()) md = '# ' + note.title.trim() + '\n\n' + md;
    return md.replace(/\s*$/, '\n');
  }

  function downloadNote() {
    var note = getNote(activeId);
    if (!note) return;
    var name = titleOf(note).replace(/[\\/:*?"<>|…]/g, '').trim() || 'note';
    downloadBlob(new Blob([toMarkdown(note)], { type: 'text/markdown;charset=utf-8' }), name + '.md');
    hint('saved ' + name + '.md');
  }

  // ---- Indent collapse: lines indented under a line can be folded into one "N hidden lines" bar.
  // The hidden lines stay in the note text; they are just kept in a fold block until you open it.
  function indentW(l) { return leadingSpace(l).replace(/\t/g, unit()).length; }
  function childrenEnd(lines, i) {            // index after the last line indented deeper than line i
    var w = indentW(lines[i]), last = i;
    for (var j = i + 1; j < lines.length; j++) {
      if (!lines[j].trim()) continue;
      if (indentW(lines[j]) > w) last = j; else break;
    }
    return last + 1;
  }

  // Notepad++-style fold margin: a small − box beside every line that has indented lines under it.
  var gutter = null, gutterRaf = 0;
  function scheduleGutter() { if (!gutterRaf) gutterRaf = requestAnimationFrame(refreshGutter); }
  function lineTops(ta, lines) {
    var cs = getComputedStyle(ta), d = document.createElement('div');
    ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'textTransform', 'wordSpacing', 'textIndent', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'boxSizing', 'tabSize'].forEach(function (k) { d.style[k] = cs[k]; });
    d.style.cssText += ';position:absolute;visibility:hidden;left:-9999px;top:0;white-space:pre-wrap;word-wrap:break-word;width:' + ta.offsetWidth + 'px';
    lines.forEach(function (l) { var r = document.createElement('div'); r.textContent = l || '\u200b'; d.appendChild(r); });
    document.body.appendChild(d);
    var tops = Array.prototype.map.call(d.children, function (r) { return r.offsetTop; });
    document.body.removeChild(d);
    return tops;
  }
  function refreshGutter() {
    gutterRaf = 0;
    var doc = els.doc;
    if (!gutter) { gutter = document.createElement('div'); gutter.className = 'fold-gutter'; gutter.setAttribute('aria-hidden', 'true'); }
    if (gutter.parentNode !== doc) doc.appendChild(gutter);
    gutter.textContent = '';
    if (doc.hidden || !doc.offsetParent) return;
    segs().forEach(function (ta) {
      if (!ta.offsetParent || ta.value.indexOf('\n') === -1) return;
      var lines = ta.value.split('\n'), cand = [], nextW = -1, w = lines.map(function (l) { return l.trim() ? indentW(l) : -1; });
      for (var i = lines.length - 2; i >= 0; i--) {     // a line is foldable if the next non-blank line is indented deeper
        var j = i + 1; while (j < lines.length && w[j] < 0) j++;
        if (w[i] >= 0 && j < lines.length && w[j] > w[i]) cand.push(i);
      }
      if (!cand.length) return;
      var tops = lineTops(ta, lines);
      var lh = parseFloat(getComputedStyle(ta).lineHeight) || 24;
      cand.forEach(function (i) {
        var b = document.createElement('button');
        b.type = 'button'; b.tabIndex = -1; b.className = 'fold-mark'; b.textContent = '\u2212';
        b.title = 'Collapse the indented lines under this line';
        b.style.top = Math.round(ta.offsetTop + tops[i] + (lh - 16) / 2) + 'px';
        b.addEventListener('mousedown', function (e) { e.preventDefault(); });
        b.addEventListener('click', function () { if (foldSeg(ta, i)) { normalizeDoc(); growAll(); textChanged(); } });
        gutter.appendChild(b);
      });
    });
  }
  window.addEventListener('resize', scheduleGutter);

  function makeFoldBlock(token, n) {
    var box = document.createElement('div');
    box.className = 'blk fold';
    box.setAttribute('data-id', 'fold');
    box.setAttribute('data-token', token);
    var first = token.split('\n').filter(function (l) { return l.trim(); })[0] || '';
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'fold-bar';
    b.style.marginLeft = indentW(first) + 'ch';
    b.setAttribute('aria-expanded', 'false');
    b.title = 'Click to open the hidden lines (Ctrl+Shift+])';
    var lab = document.createElement('span');
    lab.className = 'fold-n';
    lab.textContent = '\u22EF  ' + n + ' line' + (n === 1 ? '' : 's');
    var pv = document.createElement('span');
    pv.className = 'fold-pv';
    pv.textContent = first.trim().replace(/^(?:[-*+\u2022\u2714\u2610\u2611]|\d+[.)])\s+/, '').slice(0, 36);
    b.appendChild(lab);
    if (pv.textContent) b.appendChild(pv);
    b.addEventListener('click', function () { unfoldBlock(box); });
    var plus = document.createElement('button');
    plus.type = 'button'; plus.tabIndex = -1; plus.className = 'fold-mark fold-plus'; plus.textContent = '+';
    plus.setAttribute('aria-hidden', 'true'); plus.title = 'Open the hidden lines';
    plus.addEventListener('click', function () { unfoldBlock(box); });
    box.appendChild(plus);
    box.appendChild(b);
    return box;
  }

  function unfoldBlock(box) {
    var seg = makeSeg(box.getAttribute('data-token'));
    box.replaceWith(seg);
    normalizeDoc();
    growAll();
    textChanged();
  }

  // Folds line `only` of this text section (or every block when only is -1). Returns how many blocks it made.
  function foldSeg(ta, only) {
    var lines = ta.value.split('\n'), pieces = [], buf = [], made = 0;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].trim() && (only === -1 || i === only)) {
        var e = childrenEnd(lines, i);
        if (e > i + 1) {
          buf.push(lines[i]);
          pieces.push({ t: buf.join('\n') });
          pieces.push({ fold: lines.slice(i + 1, e).join('\n'), n: e - i - 1 });
          buf = []; i = e - 1; made++;
          continue;
        }
      }
      buf.push(lines[i]);
    }
    if (!made) return 0;
    pieces.push({ t: buf.join('\n') });
    ta.value = pieces[0].t;
    var at = ta;
    for (var k = 1; k < pieces.length; k++) {
      var node = pieces[k].fold !== undefined ? makeFoldBlock(pieces[k].fold, pieces[k].n) : makeSeg(pieces[k].t);
      at.after(node);
      at = node;
    }
    return made;
  }

  function foldToggle() {
    var ta = els.text;
    if (!ta || ta.parentNode !== els.doc) return;
    var lines = ta.value.split('\n');
    var pos = ta.selectionStart;
    var idx = ta.value.slice(0, pos).split('\n').length - 1;
    var nx = ta.nextElementSibling;
    if (idx === lines.length - 1 && nx && nx.classList.contains('fold')) { unfoldBlock(nx); return; }
    // the caret line itself, or else the nearest line above it that has deeper lines under it
    var target = -1;
    for (var i = idx; i >= 0; i--) {
      if (!lines[i].trim()) continue;
      if (childrenEnd(lines, i) > idx && childrenEnd(lines, i) > i + 1) { target = i; break; }
      if (i < idx && indentW(lines[i]) === 0) break;
    }
    if (target === -1 || !foldSeg(ta, target)) { hint('nothing indented under this line to collapse'); return; }
    normalizeDoc(); growAll(); textChanged();
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }

  function foldAll() {
    var n = 0;
    segs().forEach(function (ta) { n += foldSeg(ta, -1); });
    if (!n) { hint('no indented blocks to collapse'); return; }
    normalizeDoc(); growAll(); textChanged();
    hint(n + ' block' + (n === 1 ? '' : 's') + ' collapsed. Click a bar to open it');
  }

  function unfoldAll() {
    var boxes = Array.prototype.slice.call(els.doc.querySelectorAll('.blk.fold'));
    if (!boxes.length) { hint('nothing is collapsed'); return; }
    boxes.forEach(function (b) { b.replaceWith(makeSeg(b.getAttribute('data-token'))); });
    normalizeDoc(); growAll(); textChanged();
  }

  // :csv — selected CSV text becomes a table; a selected table becomes CSV. Press again to switch back.
  function csvConvert() {
    var ta = els.text;
    var s = ta.selectionStart, e = ta.selectionEnd;
    if (s === e) { hint('select CSV lines (or a table) first, then type :csv'); return; }
    var sel = ta.value.slice(s, e);
    var lines = sel.replace(/\n+$/, '').split('\n');
    var out;
    if (tableRunLength(lines, 0) === lines.length) out = rowsToCsv(tableRows(lines));
    else {
      var rows = parseCsv(sel);
      if (!rows) { hint('not CSV: every line needs the same number of comma-separated columns'); return; }
      out = tableLines(rows).join('\n');
    }
    replaceRange(s, e, out);
    ta.setSelectionRange(s, s + out.length);
    ta.focus();
    textChanged();
  }

  function cycleHeading() {
    var ta = els.text;
    ta.focus();
    var b = lineBounds(ta.value, ta.selectionStart, ta.selectionStart);
    var line = ta.value.slice(b.start, b.end);
    var m = /^(#{1,6})\s+/.exec(line);
    var level = m ? m[1].length : 0;
    var body = m ? line.slice(m[0].length) : line;
    var p = parseLine(body);
    if (p) body = p.body;
    var next = level >= 3 ? '' : '#' + (level ? m[1] : '') + ' ';
    replaceRange(b.start, b.end, next + body);
    ta.setSelectionRange(b.start + next.length + body.length, b.start + next.length + body.length);
    hint(next ? 'heading level ' + (next.length - 1) : 'heading removed');
  }

  // Highlight the selected text by wrapping it in ==...== (shown as a marker pen in the preview). Press again to remove.
  // Bold, italic and strike-through: wrap the selection in **, * or ~~ (press again to remove).
  // Several lines selected: mark each line on its own (a mark that opens on one line and closes on another cannot show).
  // ---- Bold / italic / underline / strike / highlight.
  // A line is read into plain characters that each know their formats, the format is switched on or off for the selected characters,
  // and the line is written back with clean marks. So marks never pile up, and switching a format off always removes all of it.
  var FMT_MARKS = { h: '==', u: '++', s: '~~', b: '**', i: '*' };
  var FMT_OF_MARK = { '==': 'h', '++': 'u', '~~': 's', '**': 'b', '*': 'i' };
  var FMT_LINE_PREFIX = /^(?:[ \t]*(?:#{1,6}[ \t]+|[-*+][ \t]+(?:\[[ xX]\][ \t]+)?|\d+[.)][ \t]+|>[ \t]+))*[ \t]*/;
  function fmtChars(body) {
    var n = body.length, mk = new Array(n), fl = new Array(n), i, m;
    for (i = 0; i < n; i++) { mk[i] = false; fl[i] = ''; }
    var em = /\*{4,}|(?<!\w)\+{4,}|~{4,}|={4,}/g;                      // empty pairs left behind by earlier edits
    while ((m = em.exec(body))) for (i = m.index; i < m.index + m[0].length; i++) mk[i] = true;
    FMT_RULES.forEach(function (r) {
      r.rx.lastIndex = 0;
      while ((m = r.rx.exec(body))) {
        if (!m[0].length) { r.rx.lastIndex++; continue; }
        var a = m.index, b = m.index + m[0].length;
        for (i = a; i < b; i++) { if (i < a + r.n || i >= b - r.n) mk[i] = true; else fl[i] += r.f; }
        if (/^[\s*+~=]*$/.test(body.slice(a + r.n, b - r.n))) for (i = a + r.n; i < b - r.n; i++) if (/\S/.test(body.charAt(i))) mk[i] = true;   // leftover marks with no text
      }
    });
    var out = [];
    for (i = 0; i < n; i++) {
      if (mk[i]) continue;
      var f = {}; fl[i].split('').forEach(function (c) { f[c] = true; });
      out.push({ c: body.charAt(i), f: f, at: i });
    }
    return out;
  }
  // the characters written back, each format opening and closing around its own stretch (spaces stay outside the marks)
  var FMT_ORDERS = [['h', 'u', 's', 'b', 'i'], ['h', 's', 'b', 'i', 'u'], ['b', 'i', 'h', 's', 'u'], ['u', 's', 'h', 'i', 'b']];
  function fmtWrite(chars, map, order) {
    var out = '', i = 0;
    function key(f) { return ['h', 'u', 's', 'b', 'i'].filter(function (k) { return f[k]; }).join(''); }
    while (i < chars.length) {
      var k = key(chars[i].f), j = i;
      while (j < chars.length && key(chars[j].f) === k) j++;
      var text = chars.slice(i, j).map(function (x) { return x.c; }).join('');
      var lead = /^\s*/.exec(text)[0].length, tail = /\s*$/.exec(text)[0].length;
      var wrap = k && lead < text.length, open = '', close = '';
      if (wrap) {
        var f = chars[i].f;
        var seenStar = false;
        order.forEach(function (x) {
          if (!f[x]) return;
          var m = FMT_MARKS[x];
          if (x === 'b' || x === 'i') { if (f.b && f.i) { if (seenStar) return; seenStar = true; m = '***'; } }
          open += m; close = m + close;
        });
      }
      for (var q = i; q < j; q++) {
        var d = q - i;
        if (wrap && d === lead) out += open;
        map[q] = out.length;
        out += chars[q].c;
        if (wrap && d === text.length - tail - 1) out += close;
      }
      i = j;
    }
    return out;
  }
  function toggleFormat(flag, label) {
    var ta = els.text, v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
    if (s === e) { hint('select some text to make ' + label); return; }
    var eff = e > s && v.charAt(e - 1) === '\n' ? e - 1 : e;          // a triple-click also takes the line break
    var ls = v.lastIndexOf('\n', s - 1) + 1;
    var le = v.indexOf('\n', eff); if (le < 0) le = v.length;
    if (le < ls) le = ls;
    var lines = v.slice(ls, le).split('\n'), pos = ls, info = [];
    lines.forEach(function (line) {
      var pre = FMT_LINE_PREFIX.exec(line)[0].length, body = line.slice(pre), base = pos + pre;
      var chars = fmtChars(body);
      var from = Math.max(s - base, 0), to = Math.min(eff - base, body.length);
      var sel = chars.filter(function (x) { return x.at >= from && x.at < to && /\S/.test(x.c); });
      info.push({ line: line, pre: pre, chars: chars, sel: sel, from: from, to: to });
      pos += line.length + 1;
    });
    var any = false, allOn = true;
    info.forEach(function (x) { x.sel.forEach(function (c) { any = true; if (!c.f[flag]) allOn = false; }); });
    if (!any) { hint('select some text to make ' + label); return; }
    var out = [], offs = 0, selStart = -1, selEnd = -1, failed = false;
    info.forEach(function (x, li) {
      var first = null, last = null;
      x.chars.forEach(function (c) {
        if (c.at >= x.from && c.at < x.to) {
          // spaces at the edges of the selection are left alone
          var inside = x.sel.length && c.at >= x.sel[0].at && c.at <= x.sel[x.sel.length - 1].at;
          if (inside) { if (allOn) delete c.f[flag]; else c.f[flag] = true; }
        }
      });
      var map = new Array(x.chars.length), body = '';
      function sig(list) { return list.map(function (c) { return /\s/.test(c.c) ? c.c : c.c + Object.keys(c.f).sort().join(''); }).join('|'); }
      var want = sig(x.chars);
      for (var oi = 0; oi < FMT_ORDERS.length; oi++) {         // use the first way of writing it that reads back exactly the same
        body = fmtWrite(x.chars, map, FMT_ORDERS[oi]);
        if (sig(fmtChars(body)) === want) break;
        if (oi === FMT_ORDERS.length - 1) failed = true;
      }
      var text = x.line.slice(0, x.pre) + body;
      if (x.sel.length) {
        var fi = x.chars.indexOf(x.sel[0]), la = x.chars.indexOf(x.sel[x.sel.length - 1]);
        if (selStart < 0) selStart = offs + x.pre + map[fi];
        selEnd = offs + x.pre + map[la] + 1;
      }
      out.push(text); offs += text.length + 1;
    });
    if (failed) { hint('Cannot apply ' + label + ' to that text without changing it. Select less of it.'); return; }
    var res = out.join('\n');
    if (res !== v.slice(ls, le)) replaceRange(ls, le, res);
    ta.setSelectionRange(ls + Math.max(selStart, 0), ls + Math.max(selEnd, selStart + 1));
    ta.focus();
  }
  function toggleWrap(mark, label) { toggleFormat(FMT_OF_MARK[mark], label); }
  function toggleHighlight() { toggleFormat('h', 'highlighted'); }

  // "https://www.youtube.com/watch?v=1" -> "youtube.com/watch" (the address, short enough to tell links apart)
  function hostLabel(url) {
    try { return (new URL(url).hostname.replace(/^www\./i, '') || String(url)).replace(/[\[\]()\s]/g, ''); } catch (err) { return String(url).replace(/[\[\]()\s]/g, ''); }
  }
  function siteName(url) {
    try {
      var u = new URL(url);
      var host = u.hostname.replace(/^www\./i, '');
      var seg = u.pathname.split('/').filter(Boolean).slice(0, 2).join('/');
      var out = host + (seg ? '/' + seg : '');
      if (out.length > 34) out = out.slice(0, 33) + '\u2026';
      return (out || url).replace(/[\[\]()]/g, '');
    } catch (err) { return String(url).replace(/[\[\]()]/g, ''); }
  }

  // Every web address in what was copied: the plain text and the real targets of any links in the page markup.
  function clipUrls(text, html) {
    var found = [], seen = {};
    var add = function (u) {
      u = String(u || '').replace(/[.,;:!?'"\u201D\u2019)\]]+$/, '');
      if (!/^https?:\/\/\S+$/i.test(u)) return;
      var k = u.replace(/\/+$/, '').replace(/#$/, '').toLowerCase();
      if (seen[k]) return;
      seen[k] = true; found.push(u);
    };
    (text.match(/https?:\/\/[^\s<>"'\u201C\u201D]+/gi) || []).forEach(add);
    if (html && /<a\s[^>]*href=/i.test(html)) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      Array.prototype.forEach.call(doc.querySelectorAll('a[href]'), function (a) { add(a.href || a.getAttribute('href')); });
    }
    return found;
  }
  // The best name for a pasted link: the words of the link itself, else a short title line that came with it, else the address.
  function clipLabel(url, text, html) {
    return hostLabel(url);   // a pasted address shows as just the site name, so several links fit side by side; the full address still opens on click
    var clean = function (t) { return String(t || '').replace(/\s+/g, ' ').replace(/[\[\]()]/g, '').trim(); };
    if (html && /<a\s[^>]*href=/i.test(html)) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var as = doc.querySelectorAll('a[href]');
      for (var i = 0; i < as.length; i++) {
        var t = clean(as[i].textContent);
        if (t && t.length <= 90 && !/^(https?:\/\/|www\.)/i.test(t)) return t;
      }
    }
    var lines = text.split(/\r?\n/);
    for (var j = 0; j < lines.length; j++) {
      var l = clean(lines[j]);
      if (l && l.length <= 90 && l.indexOf('http') === -1 && !/^(www\.)/i.test(l)) return l;
    }
    return siteName(url);
  }

  // "Add a link": a small box that drops down under the Link button in the toolbar, with a line to paste the address.
  var linkPending = null;
  function closeLinkPanel(refocus) {
    var p = $('linkPanel');
    p.hidden = true;
    $('linkTopBtn').setAttribute('aria-expanded', 'false');
    var pend = linkPending;
    linkPending = null;
    if (refocus && pend) { pend.ta.focus(); pend.ta.setSelectionRange(pend.s, pend.e); }
  }
  function insertLink() {
    var ta = lastEditable && document.body.contains(lastEditable) && lastEditable.tagName === 'TEXTAREA' ? lastEditable : els.text;
    var s = ta.selectionStart, e = ta.selectionEnd;
    var label = ta.value.slice(s, e);
    linkPending = { ta: ta, s: s, e: e };
    var panel = $('linkPanel');
    panel.textContent = '';
    var cap = document.createElement('p');
    cap.className = 'lk-cap';
    cap.textContent = label ? 'Link for \u201c' + (label.length > 28 ? label.slice(0, 28) + '\u2026' : label) + '\u201d' : 'Add a link';
    var urlField = document.createElement('input');
    urlField.type = 'text';
    urlField.inputMode = 'url';
    urlField.className = 'lk-url';
    urlField.placeholder = 'Paste the link here (https://\u2026)';
    urlField.setAttribute('aria-label', 'Paste the link here');
    urlField.autocomplete = 'off';
    urlField.spellcheck = false;
    var row = document.createElement('div');
    row.className = 'lk-row';
    function done() {
      var url = normalizeUrl(urlField.value) || (clipUrls(urlField.value, '')[0] || '');
      if (!url) { urlField.focus(); urlField.classList.add('bad'); hint('that does not look like a web address'); return; }
      var text = (label || siteName(url)).replace(/[\[\]]/g, '');
      closeLinkPanel(false);
      ta.focus();
      ta.setSelectionRange(s, e);
      var pre = s > 0 && ta.value.charAt(s - 1) !== '\n' ? '\n' : '';
      var post = e < ta.value.length && ta.value.charAt(e) !== '\n' ? '\n' : '';
      replaceRange(s, e, pre + '[' + text + '](' + url + ')' + post);
      setTimeout(function () {
        var n = linkifySeg(ta);
        if (!n) return;
        normalizeDoc();
        fixPlaceholder();
        growAll();
        n.focus();
        n.setSelectionRange(0, 0);
      }, 0);
    }
    var go = document.createElement('button');
    go.type = 'button'; go.className = 'btn hot lk-go'; go.textContent = 'Add link';
    go.addEventListener('click', done);
    var no = document.createElement('button');
    no.type = 'button'; no.className = 'btn lk-cancel'; no.textContent = 'Cancel';
    no.addEventListener('click', function () { closeLinkPanel(true); });
    row.appendChild(go); row.appendChild(no);
    urlField.addEventListener('input', function () { urlField.classList.remove('bad'); });
    // Pasting anything with an address in it (a title, a description, a whole search result): keep just the address.
    urlField.addEventListener('paste', function (ev) {
      var cd = ev.clipboardData;
      if (!cd) return;
      var t = cd.getData('text') || '';
      var u = clipUrls(t, cd.getData('text/html') || '')[0] || (normalizeUrl(t.trim().split(/\s+/)[0] || '') || '');
      if (!u) return;
      ev.preventDefault();
      urlField.value = u;
      urlField.classList.remove('bad');
    });
    urlField.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); done(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closeLinkPanel(true); }
    });
    panel.appendChild(cap); panel.appendChild(urlField); panel.appendChild(row);
    closePanels(panel);
    panel.hidden = false;
    $('linkTopBtn').setAttribute('aria-expanded', 'true');
    urlField.focus();
    // if a web address is on the clipboard, offer it ready to go
    try {
      if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) {
        t = (t || '').trim();
        if (!urlField.value && /^(https?:\/\/|www\.)\S+$/i.test(t)) { urlField.value = t; urlField.select(); }
      }, function () {});
    } catch (err) {}
  }
  $('linkTopBtn').addEventListener('mousedown', function (e) { e.preventDefault(); });
  $('linkTopBtn').addEventListener('click', function () {
    if (!$('linkPanel').hidden) { closeLinkPanel(true); return; }
    insertLink();
  });

  function readImage(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onerror = reject;
      fr.onload = function () {
        var img = new Image();
        img.onerror = reject;
        img.onload = function () {
          var w = img.naturalWidth || 1;
          var h = img.naturalHeight || 1;
          var sc = Math.min(1, 1280 / Math.max(w, h));
          if (sc === 1 && file.size < 350000) { resolve(fr.result); return; }
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * sc));
          c.height = Math.max(1, Math.round(h * sc));
          var x = c.getContext('2d');
          var png = file.type === 'image/png' && c.width * c.height < 500000;
          if (!png) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height); }
          x.drawImage(img, 0, 0, c.width, c.height);
          resolve(c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.85));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function addImages(files) {
    var note = getNote(activeId);
    if (!note) return;
    var list = Array.prototype.filter.call(files, function (f) { return /^image\//.test(f.type); });
    if (!list.length) return;
    hint('adding ' + (list.length === 1 ? 'image' : list.length + ' images') + '…');
    var ta = els.text;
    var chain = Promise.resolve();
    list.forEach(function (f) {
      chain = chain.then(function () {
        return readImage(f).then(function (url) {
          var id = uid().replace(/[^a-z0-9]/g, '');
          note.images = note.images || {};
          note.images[id] = url;
          var alt = (f.name || 'screenshot').replace(/\.[a-z0-9]+$/i, '').replace(/[\[\]()]/g, '').slice(0, 40) || 'image';
          if (/^image\.?$/i.test(alt)) alt = 'screenshot';
          var token = '![' + alt + '](img:' + id + ')';
          var next = insertAtCaret(makeBlock(note, { img: id, token: token, alt: alt }));
          els.text = next;
          next.focus();
          next.setSelectionRange(0, 0);
          textChanged();
        });
      });
    });
    chain.then(function () { refreshPreview(); hint(list.length === 1 ? 'picture added' : 'pictures added'); saveNow(); },
      function () { hint('could not read that image'); });
  }

  // Pictures now sit inside the page itself, so the old thumbnail strip stays empty.
  function renderShots() { els.shots.hidden = true; }

  // Every web link in the note (pasted address or [label](address)) shows as a clickable chip under the toolbar.
  var linkKey = '';
  function findLinks(text) {
    var found = [];
    var seen = {};
    var add = function (url, label) {
      url = url.replace(/[.,;:!?)]+$/, '');
      if (!/^(https?:\/\/|mailto:)/i.test(url) || seen[url]) return;
      seen[url] = true;
      found.push({ url: url, label: label });
    };
    var rest = text.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/gi, function (m, label, url) { add(url, label); return ' '; });
    rest.replace(/https?:\/\/[^\s<>\]]+/gi, function (url) { add(url, ''); return ''; });
    return found;
  }
  function shortLink(url) {
    var u = url.replace(/^https?:\/\/(www\.)?/i, '').replace(/^mailto:/i, '').replace(/\/$/, '');
    return u.length > 48 ? u.slice(0, 47) + '…' : u;
  }
  function renderLinks(force) {
    var note = getNote(activeId);
    var list = note ? findLinks(note.text.split('\n').filter(function (l) { return !LINK_LINE.test(l); }).join('\n')) : [];
    var key = (note ? note.id : '') + ':' + list.map(function (l) { return l.url + '|' + l.label; }).join(',');
    if (!force && key === linkKey) return;
    linkKey = key;
    els.links.textContent = '';
    els.links.hidden = list.length === 0;
    list.forEach(function (l) {
      var a = document.createElement('a');
      a.className = 'link-chip';
      a.href = l.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.title = l.url;
      a.setAttribute('role', 'listitem');
      a.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-link"/></svg>';
      var t = document.createElement('span');
      t.textContent = l.label || shortLink(l.url);
      a.appendChild(t);
      els.links.appendChild(a);
    });
  }
  // Click the reminder line a note shows (the alarm-clock line) to open the reminders list, where it can be edited or removed.
  els.doc.addEventListener('click', function (e) {
    var ta = e.target;
    if (!ta || !ta.classList || !ta.classList.contains('seg') || ta.selectionStart !== ta.selectionEnd) return;
    var a = ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1, b = ta.value.indexOf('\n', ta.selectionStart);
    var line = ta.value.slice(a, b < 0 ? ta.value.length : b);
    if (line.charAt(0) !== '\u23F0' || !pendingReminders().length) return;
    setTimeout(function () { if (els.remPanel.hidden) els.remBtn.click(); }, 0);   // after this click has finished, or the outside-click closer would shut it
    hint('edit or remove it here');
  });
  // Ctrl+click (or Cmd+click) on a web address inside the note opens it.
  els.doc.addEventListener('click', function (e) {
    var ta = e.target;
    if (!ta || !ta.classList || !ta.classList.contains('seg') || ta.selectionStart !== ta.selectionEnd) return;
    var hit = linkAt(ta.value, ta.selectionStart);
    if (hit) { window.open(hit.url, '_blank', 'noopener'); hint('opening in your browser'); }
  });
  els.doc.addEventListener('mousemove', function (e) {
    var ta = e.target;
    if (!ta || !ta.classList || !ta.classList.contains('seg')) return;
    var over = false;
    Array.prototype.forEach.call(els.doc.querySelectorAll('.find-layer'), function (layer) {
      if (layer.__for !== ta) return;
      Array.prototype.forEach.call(layer.querySelectorAll('.lnk'), function (sp) {
        Array.prototype.forEach.call(sp.getClientRects(), function (r) {
          if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) over = true;
        });
      });
    });
    ta.style.cursor = over ? 'pointer' : '';
  });

  function removeImage(id) {
    var note = getNote(activeId);
    if (!note) return;
    var blk = findBlock(id);
    if (blk) blk.parentNode.removeChild(blk);
    if (note.images) delete note.images[id];
    normalizeDoc();
    textChanged();
    refreshPreview();
    hint('removed');
  }

  function validImages(v) {
    var out = {};
    if (v && typeof v === 'object') {
      Object.keys(v).forEach(function (k) {
        if (/^[a-z0-9]+$/i.test(k) && typeof v[k] === 'string' && v[k].indexOf('data:image/') === 0 && v[k].length < 4000000) out[k] = v[k];
      });
    }
    return out;
  }

  function usedImages(note) {
    var out = {};
    var re = /\(img:([a-z0-9]+)\)/gi;
    var m;
    while ((m = re.exec(note.text))) if (note.images[m[1]]) out[m[1]] = note.images[m[1]];
    return out;
  }

  var pasteShift = false;
  document.addEventListener('keydown', function (e) { pasteShift = (e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'V' || e.key === 'v'); }, true);
  // Listens on the whole note, so pasting works in every text box (including the ones after a link or a picture).
  els.doc.addEventListener('paste', function (e) {
    if (!e.target || !e.target.classList || !e.target.classList.contains('seg')) return;
    els.text = e.target;
    var cd = e.clipboardData;
    if (!cd) return;
    var files = [];
    Array.prototype.forEach.call(cd.items || [], function (it) {
      if (it.kind === 'file' && /^image\//.test(it.type)) { var f = it.getAsFile(); if (f) files.push(f); }
    });
    if (files.length) { e.preventDefault(); addImages(files); return; }
    var ta = els.text;
    var text = (cd.getData('text') || '').trim();
    var html = cd.getData('text/html') || '';
    var URL_ONLY = /^https?:\/\/\S+$/i;
    // Turns link-only lines into links right away (not only when you click away), keeping the cursor after the link.
    var linkifyNow = function () {
      setTimeout(function () {
        var n = linkifySeg(ta);
        if (!n) return;
        normalizeDoc();
        fixPlaceholder();
        growAll();
        n.focus();
        n.setSelectionRange(0, 0);
        textChanged();
      }, 0);
    };
    // A table copied from Excel, Word or a web page (or tab-separated text, or a Markdown table): it becomes a table.
    if (ta.selectionStart === ta.selectionEnd) {
      var plainLines = text.replace(/\r\n?/g, '\n').split('\n');
      var trows = clipboardRows(html, cd.getData('text'));
      var tlines = null;
      if (trows) tlines = tableLines(trows);
      else if (plainLines.length >= 2 && tableRunLength(plainLines, 0) === plainLines.length) tlines = plainLines;
      if (tlines) {
        e.preventDefault();
        var st = ta.selectionStart;
        var preT = st > 0 && ta.value.charAt(st - 1) !== '\n' ? '\n' : '';
        var postT = st < ta.value.length && ta.value.charAt(st) !== '\n' ? '\n' : '';
        replaceRange(st, st, preT + tlines.join('\n') + postT);
        linkifyNow();
        hint('table added');
        return;
      }
    }
    // Ctrl+Shift+V: paste exactly the plain text, nothing smart.
    if (pasteShift) { pasteShift = false; return; }
    // One link copied (maybe from a page or a chat, with its title and description around it): paste just the link, named by its title.
    if (ta.selectionStart === ta.selectionEnd) {
      var cu = clipUrls(text, html);
      var ownLine = cu.length === 1 && text.split(/\r?\n/).some(function (l) { return l.trim().replace(/\/+$/, '') === cu[0].replace(/\/+$/, ''); });
      // A sentence with a link inside it, typed in plain text, is left exactly as it was copied.
      if (cu.length === 1 && text.length <= 600 && (ownLine || /<a\s[^>]*href=/i.test(html))) {
        e.preventDefault();
        var s3 = ta.selectionStart;
        var pre3 = s3 > 0 && ta.value.charAt(s3 - 1) !== '\n' ? '\n' : '';
        var post3 = s3 < ta.value.length && ta.value.charAt(s3) !== '\n' ? '\n' : '';
        replaceRange(s3, s3, pre3 + '[' + clipLabel(cu[0], text, html) + '](' + cu[0] + ')' + post3);
        linkifyNow();
        hint('link added');
        return;
      }
    }
    // Words selected, then a link pasted: the words become the link.
    if (ta.selectionStart !== ta.selectionEnd && URL_ONLY.test(text)) {
      e.preventDefault();
      var s0 = ta.selectionStart, e0 = ta.selectionEnd;
      var picked = ta.value.slice(s0, e0).replace(/[\[\]\n]/g, ' ').trim() || text.replace(/[\[\]()]/g, '');
      var pre0 = s0 > 0 && ta.value.charAt(s0 - 1) !== '\n' ? '\n' : '';
      var post0 = e0 < ta.value.length && ta.value.charAt(e0) !== '\n' ? '\n' : '';
      replaceRange(s0, e0, pre0 + '[' + picked + '](' + text + ')' + post0);
      linkifyNow();
      hint('made it a link');
      return;
    }
    // Copied from a web page: keep the real links (the words you saw, pointing at the real address).
    if (!URL_ONLY.test(text) && /<a\s[^>]*href=/i.test(html) && ta.selectionStart === ta.selectionEnd) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var any = false;
      Array.prototype.forEach.call(doc.querySelectorAll('a[href]'), function (a) {
        var href = a.href || a.getAttribute('href') || '';
        if (!/^https?:\/\//i.test(href)) return;
        var label = (a.textContent || '').replace(/\s+/g, ' ').replace(/[\[\]]/g, '').trim();
        if (!label || URL_ONLY.test(label)) label = href.replace(/[\[\]()]/g, '');
        a.textContent = '\n[' + label + '](' + href + ')\n';
        any = true;
      });
      if (any) {
        Array.prototype.forEach.call(doc.querySelectorAll('p,div,br,li,tr,h1,h2,h3,h4,h5,h6'), function (n) { n.appendChild(doc.createTextNode('\n')); });
        var out = (doc.body.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '');
        if (out) {
          e.preventDefault();
          var s1 = ta.selectionStart;
          var pre1 = s1 > 0 && ta.value.charAt(s1 - 1) !== '\n' ? '\n' : '';
          replaceRange(s1, s1, pre1 + out + '\n');
          linkifyNow();
          hint('link added');
          return;
        }
      }
    }
    // A bare address, or text with addresses on their own lines: each one becomes a named link.
    if (ta.selectionStart === ta.selectionEnd && !URL_ONLY.test(text) && /https?:\/\//i.test(text)) {
      var lines = text.replace(/\r\n?/g, '\n').split('\n');
      var changedLines = false;
      var mapped = lines.map(function (l) {
        var t = l.trim();
        if (URL_ONLY.test(t)) { changedLines = true; return '[' + t.replace(/[\[\]()]/g, '') + '](' + t + ')'; }
        return l;
      });
      if (changedLines) {
        e.preventDefault();
        var s2 = ta.selectionStart;
        var pre2 = s2 > 0 && ta.value.charAt(s2 - 1) !== '\n' ? '\n' : '';
        var post2 = s2 < ta.value.length && ta.value.charAt(s2) !== '\n' ? '\n' : '';
        replaceRange(s2, s2, pre2 + mapped.join('\n') + post2);
        linkifyNow();
        hint('link added');
        return;
      }
    }
  });
  // A screenshot pasted while focus is elsewhere (preview, list, toolbar) still lands in the open note.
  document.addEventListener('paste', function (e) {
    if (e.defaultPrevented || e.target === els.text) return;
    var t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA') return;
    var cd = e.clipboardData;
    var files = [];
    Array.prototype.forEach.call((cd && cd.items) || [], function (it) {
      if (it.kind === 'file' && /^image\//.test(it.type)) { var f = it.getAsFile(); if (f) files.push(f); }
    });
    if (!files.length) return;
    e.preventDefault();
    if (previewing) setPreview(false);
    addImages(files);
  });
  els.text.addEventListener('dragover', function (e) {
    if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1) e.preventDefault();
  });
  els.text.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      e.preventDefault();
      importFiles(e.dataTransfer.files);
    }
  });

  // ============================================================
  // Settings (saved in this browser / app profile)
  // ============================================================
  var SET_KEY = 'notepad.settings';
  var settings = {
    remindLead: 5,       // heads-up before a reminder: 0 (at the time), 5 or 10 minutes
    autoAsk: true,       // ask when a date or time is typed
    askOnPause: true,    // also ask after a short pause in typing
    indent: 4,           // spaces per indent level: 2 or 4
    sort: 'recent',      // 'recent' or 'manual' (drag to arrange)
    bigTargets: false,
    underline: false,
    motion: false,
    readable: false,
    spacing: false,
    mascot: 'boo',       // 'boo' (default), 'zip', 'all' (everyone walks along the top), 'none', or one character
    mascotV: 0,          // bumped when the default mascot changes, so Boo becomes the default once
    mascotTalk: true,    // speech bubbles
    splash: false,       // the old full-screen BOO! splash (retired; Boo's own BOO! pop-up is booScare)
    booScare: true,      // Boo jumps out with a BOO! (first one 7 minutes after the app opens, 1 to 3 times a session)
    llm: 'claude',       // the LLM the @ menu opens first
    llmCustom: '',       // your own LLM address (https only)
    aiOn: true,          // built-in writing help (polish, shorten, summarize) in the @ menu, using your own API key
    autoFix: true,       // fixes typos, a lone "i" and sentence capitals as you type (on your computer)
    autoComplete: true,  // finishes your sentence in grey as you type (from your own notes, and from AI when a key is set). Tab accepts
    askOnSelect: true,   // select a whole passage and a small box asks what you want done with it (Polish, Formalize, Friendly, or your own question)
    autoPolish: true,    // after a pause, suggests a polished version of the paragraph (needs the AI key)
    aiV: 0,              // settings version for the AI help (1 = switched on by default)
    aiKeys: {},          // your Groq API key lives in aiKeys.groq
    ask: {}              // Ask panel: per-provider key, model and address
  };

  // AI writing help uses Groq. The user only adds their own Groq API key.
  // The model and address come from the developer's .env file (GROQ_MODEL, GROQ_BASE_URL),
  // read by main.js. These defaults are used when that file is missing (e.g. in a browser).
  var aiEnv = { model: 'openai/gpt-oss-20b', base: 'https://api.groq.com/openai/v1' };
  if (window.likhoji && window.likhoji.aiConfig) {
    window.likhoji.aiConfig().then(function (c) {
      if (c && c.model) aiEnv.model = c.model;
      if (c && c.base) aiEnv.base = c.base.replace(/\/+$/, '');
    }, function () {});
  }
  function aiCfg() {
    return { key: (settings.aiKeys.groq || '').trim(), model: aiEnv.model, base: aiEnv.base };
  }
  function aiReady() { return !!aiCfg().key; }

  function loadSettings() {
    try {
      var d = JSON.parse(localStorage.getItem(SET_KEY) || '{}');
      Object.keys(settings).forEach(function (k) {
        if (typeof d[k] === typeof settings[k] && d[k] !== null) settings[k] = d[k];
      });
    } catch (e) {}
    if (settings.aiV < 1) { settings.aiOn = true; settings.aiV = 1; }   // the @ writing help is now on by default
    if (settings.mascot === 'webster') settings.mascot = 'spidy';   // Webster became Spidy
    if (settings.mascotV < 1) { settings.mascot = 'boo'; settings.mascotV = 1; }   // Peekaboo: Boo is the default mascot
    if (settings.mascot !== 'none') settings.mascot = 'boo';   // Boo is the only mascot now; the others are hidden
    if ([0, 5, 10].indexOf(settings.remindLead) === -1) settings.remindLead = 5;
    if ([2, 4].indexOf(settings.indent) === -1) settings.indent = 4;
    if (settings.sort !== 'manual') settings.sort = 'recent';
  }

  function saveSettings() {
    try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) {}
    applySettings();
    if (typeof applyCursor === 'function') applyCursor();
  }

  function applySettings() {
    var b = document.body.classList;
    b.toggle('a11y-motion', settings.motion);
    b.toggle('a11y-readable', settings.readable);
    b.toggle('a11y-spacing', settings.spacing);
    segStyle.tab = String(settings.indent);
    refreshSegStyles();
    if (window.Mascot) window.Mascot.set(settings.mascot, settings.mascotTalk);
    if (window.Mascot && window.Mascot.splash) window.Mascot.splash(!!settings.splash);
    if (window.CrazyPets) window.CrazyPets.config({ talk: settings.mascotTalk !== false });
    if (window.BooPet) window.BooPet.config({ scare: settings.booScare !== false, talk: settings.mascotTalk !== false });
  }

  function unit() { return new Array(settings.indent + 1).join(' '); }

  function sRow(tag, title, desc, control) {
    var row = document.createElement(tag);
    row.className = 'srow';
    var t = document.createElement('span');
    t.className = 'stext';
    var b = document.createElement('b');
    b.textContent = title;
    t.appendChild(b);
    if (desc) {
      var s = document.createElement('small');
      s.textContent = desc;
      t.appendChild(s);
    }
    row.appendChild(t);
    row.appendChild(control);
    return row;
  }

  function sSection(parent, title) {
    var h = document.createElement('h3');
    h.textContent = title;
    parent.appendChild(h);
  }

  function sSwitch(parent, key, title, desc) {
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'switch';
    cb.setAttribute('role', 'switch');
    cb.checked = !!settings[key];
    cb.addEventListener('change', function () { settings[key] = cb.checked; saveSettings(); if (key === 'aiOn') buildSettings(); if (key === 'splash' && window.Mascot) window.Mascot.splash(cb.checked); });   // show or hide the key box right away
    parent.appendChild(sRow('label', title, desc, cb));
  }

  function sSelect(parent, title, desc, options, current, onChange) {
    var sel = document.createElement('select');
    sel.className = 'ask-time sel';
    sel.setAttribute('aria-label', title);
    options.forEach(function (o) {
      var op = document.createElement('option');
      op.value = String(o[0]);
      op.textContent = o[1];
      if (String(o[0]) === String(current)) op.selected = true;
      sel.appendChild(op);
    });
    sel.addEventListener('change', function () { onChange(sel.value); });
    parent.appendChild(sRow('label', title, desc, sel));
  }

  function sButton(parent, title, desc, label, fn) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn';
    b.textContent = label;
    b.addEventListener('click', fn);
    parent.appendChild(sRow('div', title, desc, b));
  }

  function buildSettingsFlat() {
    var box = els.settingsBody;
    box.textContent = '';

    sSection(box, 'Appearance');
    sSelect(box, 'Theme', 'The look of the whole app.', THEMES.map(function (t) { return [t.id, t.name]; }), theme,
      function (v) { applyTheme(v, mode); });
    sSelect(box, 'Text size', 'Size of the letters in your notes.', FS_STEPS.map(function (v) { return [v, Math.round(v * 100) + '%']; }), fs,
      function (v) { setFontScale(parseFloat(v)); });

    if (window.likhoji && window.likhoji.zoom) {
      var zr = document.createElement('div');
      zr.className = 'zoom-row';
      var zl = document.createElement('span');
      zl.setAttribute('aria-live', 'polite');
      zl.style.minWidth = '3.5em';
      zl.style.textAlign = 'center';
      function zshow(z) { zl.textContent = Math.round(z * 100) + '%'; }
      window.likhoji.getZoom().then(zshow);
      [['\u2212', 'Zoom out', -1], ['Reset', 'Reset zoom', 0], ['+', 'Zoom in', 1]].forEach(function (d, i) {
        var zb = document.createElement('button');
        zb.type = 'button';
        zb.className = 'btn';
        zb.textContent = d[0];
        zb.setAttribute('aria-label', d[1]);
        zb.addEventListener('click', function () { window.likhoji.zoom(d[2]).then(zshow); });
        if (i === 1) zr.appendChild(zl);
        zr.appendChild(zb);
      });
      zr.style.display = 'flex';
      zr.style.gap = '6px';
      zr.style.alignItems = 'center';
      box.appendChild(sRow('div', 'Zoom the whole app', 'Also Ctrl + and Ctrl \u2212, Ctrl + mouse wheel, or Ctrl 0 to reset.', zr));
    }

    sSection(box, 'Writing');
    sSelect(box, 'Indent size', 'How far Tab moves a line. Shift+Tab moves it back.', [[2, '2 spaces'], [4, '4 spaces']], settings.indent,
      function (v) { settings.indent = parseInt(v, 10); saveSettings(); });

    sSelect(box, 'Order of notes', 'Recently edited first, or your own order. Drag a note, or press Alt+Up / Alt+Down on it, to arrange.', [['recent', 'Recently edited'], ['manual', 'My own order']], settings.sort,
      function (v) {
        if (v === 'manual' && settings.sort !== 'manual') { sorted().forEach(function (n, i) { n.order = i; }); }
        settings.sort = v; saveSettings(); renderList(); saveSoon();
      });

    sSection(box, 'Reminders');
    sSwitch(box, 'autoAsk', 'Ask when I write a date or time', 'Press Enter after a line like “Call Asha tomorrow 5pm” and I will ask if you want a reminder.');
    sSwitch(box, 'askOnPause', 'Also ask when I pause typing', 'Asks after a short pause, without waiting for Enter.');
    sSelect(box, 'Remind me ahead', 'The first choice offered. A heads-up is followed by a second reminder at the time itself.',
      [[0, 'At the time'], [5, '5 minutes before'], [10, '10 minutes before']], settings.remindLead,
      function (v) { settings.remindLead = parseInt(v, 10); saveSettings(); });
    var perm = nativeNotify() ? 'granted' : ('Notification' in window) ? Notification.permission : 'unsupported';
    var permBtn = document.createElement('button');
    permBtn.type = 'button';
    permBtn.className = 'btn';
    if (perm === 'granted') { permBtn.textContent = 'On'; permBtn.disabled = true; }
    else if (perm === 'denied') { permBtn.textContent = 'Blocked'; permBtn.disabled = true; }
    else if (perm === 'unsupported') { permBtn.textContent = 'Not available'; permBtn.disabled = true; }
    else {
      permBtn.textContent = 'Turn on';
      permBtn.addEventListener('click', function () {
        try { Notification.requestPermission().then(buildSettings); } catch (e) {}
      });
    }
    box.appendChild(sRow('div', 'Desktop notifications', nativeNotify() ? 'Reminders pop up on your Windows desktop, even when Peekaboo is hidden in the tray.' : 'Needed to pop up reminders on your desktop.', permBtn));
    var testBtn = document.createElement('button');
    testBtn.type = 'button';
    testBtn.className = 'btn';
    testBtn.textContent = 'Send a test';
    testBtn.addEventListener('click', function () {
      if (notifyDesktop('Peekaboo reminder test', 'If you can read this, your reminders will reach you.')) hint('test notification sent');
      else hint('notifications are blocked for this page');
    });
    box.appendChild(sRow('div', 'Try it now', 'Sends a notification to your desktop right away. If nothing appears, check that Windows Focus assist / Do not disturb is off.', testBtn));

    sSection(box, '@ menu and LLM');
    box.appendChild(sRow('div', 'Type @ in a note', 'Reminder, replace a word, date, time, emoji, or ask an LLM. Keep typing after @ to narrow the list (for example @rem or @llm).', document.createElement('span')));
    sSelect(box, 'Default LLM', 'The one @ \u2192 Ask an LLM offers first. You can change it each time.', LLMS.map(function (l) { return [l.id, l.name]; }).concat(/^https:\/\//i.test(settings.llmCustom) ? [['custom', 'My own']] : []), settings.llm,
      function (v) { settings.llm = v; saveSettings(); });
    var customIn = field('https://my-llm.example/?q={q}', settings.llmCustom);
    customIn.addEventListener('change', function () {
      var c = customIn.value.trim();
      if (c && !/^https:\/\//i.test(c)) { customIn.value = settings.llmCustom; hint('the address must start with https://'); return; }
      settings.llmCustom = c;
      if (!c && settings.llm === 'custom') settings.llm = 'claude';
      saveSettings();
      buildSettings();
    });
    box.appendChild(sRow('label', 'Your own LLM address', 'Optional. Use {q} where the text goes, or leave it out to just open the site.', customIn));

    sSection(box, 'Writing help');
    sSwitch(box, 'autoFix', 'Auto-correct as I type', 'Fixes common typos, a lone "i" and capital letters at the start of sentences while you type. Stays on your computer.');
    sSwitch(box, 'autoComplete', 'Finish my sentences as I type', 'Shows the next few words in grey while you type. Press Tab to accept, Esc to ignore. It learns from your own notes, and also uses AI when your API key is set.');
    sSwitch(box, 'autoPolish', 'Polish suggestions as I type', 'A moment after you stop typing, suggests a corrected, better-worded and shorter version of the paragraph. Press Tab to accept, Esc to dismiss. The paragraph is sent to Groq automatically when you pause, so it needs your API key below.');
    sSwitch(box, 'aiOn', 'Use AI in the @ menu', 'Adds @ → More AI options (formal, friendly, your own). Text is sent to your provider only when you press Go.');
    if (settings.aiOn) {
      var keyIn = field('Paste your Groq API key', settings.aiKeys.groq || '');
      keyIn.type = 'password';
      keyIn.autocomplete = 'off';
      keyIn.addEventListener('change', function () { settings.aiKeys.groq = keyIn.value.trim(); saveSettings(); });
      box.appendChild(sRow('label', 'Your Groq API key', 'Get a free key at console.groq.com. It is kept only on this computer and sent only to Groq.', keyIn));
      sButton(box, 'Test', 'Sends a real sample sentence to Groq and shows the corrected text it sends back.', 'Test connection', function () {
        if (keyIn.value.trim()) { settings.aiKeys.groq = keyIn.value.trim(); saveSettings(); }
        if (!aiReady()) { hint('paste your API key first'); return; }
        hint('testing…');
        aiCall('Fix the grammar and spelling.', 'this are a tset of my writting').then(function (res) {
          hint('works ✓ it answered: ' + res.slice(0, 80));
        }, function (e) { hint('failed: ' + (e && e.message ? e.message : 'network problem')); });
      });
    }

    sSection(box, 'Layout');
    sSelect(box, 'Page layout', 'Sidebar keeps your notes on the left with theme and settings at its bottom. Bottom dock hides the notes in a drawer and puts the buttons in a floating dock.', [['side', 'Sidebar'], ['dock', 'Bottom dock']], layoutPref, function (v) { setLayout(v); });

    sSection(box, 'Mascot');
    sSwitch(box, 'booScare', 'Boo\'s surprise BOO!', 'Boo jumps out with a big BOO! The first one comes 7 minutes after the app opens, then one or two more at random. At most 3 per session.');

    sSection(box, 'Accessibility');
    sSwitch(box, 'readable', 'Easy-read font', 'Uses Atkinson Hyperlegible, designed for low vision and dyslexia.');
    sSwitch(box, 'spacing', 'Wider spacing', 'More space between lines, words and letters in your notes.');
    sSwitch(box, 'motion', 'Reduce motion', 'Turns off animations. This is already on if your computer asks for it.');

    sSection(box, 'Your notes');
    sButton(box, 'Import', 'Markdown, text, Word (.docx), web pages, CSV, code files, pictures or a Peekaboo backup (.json). You can also drop files onto the app.', 'Import files…', function () { els.importFile.click(); });
    sButton(box, 'Back up everything', 'One .json file with all notes, groups, images and reminders.', 'Download backup', exportAll);
    var copies = savedCopies();
    if (copies.length) {
      var shown = copies.map(function (c) { return c.label + ': ' + (c.readable ? c.count + (c.count === 1 ? ' note' : ' notes') : 'unreadable'); }).join('. ');
      sButton(box, 'Restore a saved copy', 'Peekaboo keeps safety copies. Restoring ADDS the notes from the copy; nothing you have now is removed. ' + shown + '.', 'Restore…', function () {
        var pick = copies.filter(function (c) { return c.readable; });
        if (!pick.length) { hint('none of the copies can be read'); return; }
        if (els.settingsDlg.open) els.settingsDlg.close();   // the question appears on the page, so let the dialog out of the way
        var total = pick.reduce(function (n, c) { return n + c.count; }, 0);
        confirmAsk('Look through ' + pick.length + (pick.length === 1 ? ' saved copy' : ' saved copies') + ' (' + total + ' notes in all) and add back any note you do not have now?', 'Restore', function () {
          var have = {}; notes.forEach(function (n) { have[n.id] = true; });
          var added = 0;
          pick.forEach(function (c) {
            try {
              var v = JSON.parse(localStorage.getItem(c.key));
              (Array.isArray(v) ? v : v.notes).forEach(function (n) {
                if (!isValid(n) || have[n.id]) return;
                have[n.id] = true;
                notes.push({ id: n.id, text: n.text, updated: n.updated, color: isHex(n.color) ? n.color : randomColor(), title: typeof n.title === 'string' ? n.title.slice(0, 120) : '', pinned: n.pinned === true, sketch: validSketch(n.sketch), sketchBase: validSketch(n.sketchBase), sketchObjs: validObjs(n.sketchObjs), group: typeof n.group === 'string' ? cleanGroupName(n.group) : '', images: validImages(n.images), hl: validHl(n.hl), mind: validMind(n.mind), font: validFont(n.font), order: typeof n.order === 'number' ? n.order : 0 });
                added++;
              });
            } catch (err) {}
          });
          if (added) { saveNow(); renderList(); renderGroupBar(); }
          hint(added ? added + (added === 1 ? ' note restored' : ' notes restored') : 'nothing new to restore');
        });
      });
    }

    sSection(box, 'Keyboard');
    var dl = document.createElement('dl');
    dl.className = 'keys';
    [
      ['Tab / Shift+Tab', 'Indent / outdent the line'],
      ['Esc, then Tab', 'Leave the note without indenting'],
      ['Enter', 'Next list item, keeps the indent'],
      ['Ctrl+Enter', 'Tick the point (strike it through)'],
      ['Click the \u2022 or \u2610', 'Tick the point (strike it through)'],
      ['- or * then Space', 'Start a bullet'],
      ['[] then Space', 'Start a checkbox'],
      ['Alt+Up / Down', 'Move the line (with its indented items)'],
      ['Alt+Up / Down on a note in the list', 'Move the note'],
      ['Ctrl+V', 'Paste a screenshot, a table or a link into the note (one link copied from a page pastes just the link)'],
      ['Ctrl+Shift+V', 'Paste as plain text only'],
      ['Mic button (or :mic)', 'Dictate into the note'],
      ['Ctrl+K', 'Add a link'],
      ['Enter after a web address', 'Turns the address into a link you can click'],
      ['Click a web address', 'Opens it in your browser'],
      ['Ctrl+= / Ctrl+-', 'Bigger / smaller text'],
      ['Ctrl+,', 'Open settings'],
      ['Ctrl+N', 'New note'],
      ['Ctrl+G', 'Open the graph of linked notes'],
      ['/', 'Search, or type :help for commands']
    ].forEach(function (k) {
      var dt = document.createElement('dt');
      dt.textContent = k[0];
      var dd = document.createElement('dd');
      dd.textContent = k[1];
      dl.appendChild(dt);
      dl.appendChild(dd);
    });
    box.appendChild(dl);
  }

  // Settings are shown like Claude's: a list of sections on the left, the chosen section on the right.
  var settingsTab = '';
  function buildSettings() {
    buildSettingsFlat();
    var box = els.settingsBody;
    var groups = [];
    var cur = null;
    Array.prototype.slice.call(box.childNodes).forEach(function (n) {
      if (n.tagName === 'H3') { cur = { title: n.textContent, nodes: [] }; groups.push(cur); }
      else if (cur) cur.nodes.push(n);
    });
    if (!groups.length) return;
    if (!groups.some(function (g) { return g.title === settingsTab; })) settingsTab = groups[0].title;
    box.textContent = '';
    var wrap = document.createElement('div');
    wrap.className = 'set-wrap';
    var nav = document.createElement('div');
    nav.className = 'set-nav';
    nav.setAttribute('role', 'tablist');
    nav.setAttribute('aria-orientation', 'vertical');
    nav.setAttribute('aria-label', 'Settings sections');
    var pane = document.createElement('div');
    pane.className = 'set-pane';
    pane.setAttribute('role', 'tabpanel');
    function show(title) {
      settingsTab = title;
      pane.textContent = '';
      var h = document.createElement('h2');
      h.textContent = title;
      pane.appendChild(h);
      groups.forEach(function (g) { if (g.title === title) g.nodes.forEach(function (n) { pane.appendChild(n); }); });
      Array.prototype.forEach.call(nav.children, function (b) { b.setAttribute('aria-selected', b.textContent === title ? 'true' : 'false'); b.tabIndex = b.textContent === title ? 0 : -1; });
    }
    groups.forEach(function (g) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'set-nav-btn';
      b.setAttribute('role', 'tab');
      b.textContent = g.title;
      b.addEventListener('click', function () { show(g.title); });
      b.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        e.preventDefault();
        var kids = Array.prototype.slice.call(nav.children);
        var nx = kids[(kids.indexOf(b) + (e.key === 'ArrowDown' ? 1 : kids.length - 1)) % kids.length];
        nx.focus();
        nx.click();
      });
      nav.appendChild(b);
    });
    wrap.appendChild(nav);
    wrap.appendChild(pane);
    box.appendChild(wrap);
    show(settingsTab);
  }

  function openSettings() {
    closePanels();
    buildSettings();
    if (typeof els.settingsDlg.showModal === 'function') els.settingsDlg.showModal();
    else els.settingsDlg.setAttribute('open', '');
  }

  // ============================================================
  // Indentation
  // ============================================================
  var tabFree = false;      // after Esc, Tab leaves the note instead of indenting
  var MAX_INDENT = 6;

  function leadingSpace(line) { return /^[ \t]*/.exec(line)[0]; }

  // ============================================================
  // Word completion (Tab accepts, like Notepad++) and highlighting of search matches
  // ============================================================
  var AC_WORD = /[A-Za-zÀ-ɏ0-9_][A-Za-zÀ-ɏ0-9_'\-]*/g;
  var AC_TAIL = /[A-Za-zÀ-ɏ0-9_][A-Za-zÀ-ɏ0-9_'\-]*$/;
  var AC_CHAR = /[A-Za-zÀ-ɏ0-9_]/;
  var wordMaps = {};          // note id -> { u: updated stamp, map: { lowercase word: { w: first spelling, c: count } } }
  var acBox = null;
  var acItems = [];
  var acIndex = 0;
  var acStart = 0;

  function scanWords(text, map) {
    var m;
    AC_WORD.lastIndex = 0;
    while ((m = AC_WORD.exec(text))) {
      var w = m[0].replace(/['\-]+$/, '');
      if (w.length < 3) continue;
      var k = w.toLowerCase();
      if (map[k]) map[k].c++;
      else map[k] = { w: w, c: 1 };
    }
  }

  function wordSuggestions(prefix, ta, tokenStart, caret) {
    var low = prefix.toLowerCase();
    var total = {};
    function add(map) {
      Object.keys(map).forEach(function (k) {
        if (k.length <= low.length || k.indexOf(low) !== 0) return;
        if (total[k]) total[k].c += map[k].c;
        else total[k] = { w: map[k].w, c: map[k].c };
      });
    }
    notes.forEach(function (n) {
      if (n.id === activeId) return;
      var hit = wordMaps[n.id];
      if (!hit || hit.u !== n.updated) {
        hit = { u: n.updated, map: {} };
        scanWords((n.text || '').replace(/\(img:[a-z0-9]+\)/gi, ' '), hit.map);
        wordMaps[n.id] = hit;
      }
      add(hit.map);
    });
    // The open note is read live, without the word being typed.
    var live = {};
    segs().forEach(function (t) {
      scanWords(t === ta ? t.value.slice(0, tokenStart) + ' ' + t.value.slice(caret) : t.value, live);
    });
    add(live);
    return Object.keys(total).map(function (k) { return total[k]; }).sort(function (a, b) {
      return (b.c - a.c) || (a.w.length - b.w.length) || (a.w < b.w ? -1 : 1);
    }).slice(0, 7).map(function (x) { return x.w; });
  }

  // Keep the caret in view while typing: the sheet scrolls down by itself, clear of the pinned toolbar and footer.
  function followCaret(ta) {
    var sheet = ta.closest && ta.closest('.sheet');
    if (!sheet || ta.selectionStart !== ta.selectionEnd) return;
    var bar = sheet.querySelector('.listbar'), foot = sheet.querySelector('.sheet-foot');
    var sr = sheet.getBoundingClientRect();
    var bottom = sr.bottom - (foot ? foot.offsetHeight : 0) - 6;
    var top = sr.top + (bar ? bar.offsetHeight : 0) + 6;
    var y = caretPoint(ta, ta.selectionStart).y;
    var lh = parseFloat(getComputedStyle(ta).lineHeight) || 24;
    if (y > bottom) sheet.scrollTop += y - bottom;
    else if (y - lh < top) sheet.scrollTop -= top - (y - lh);
  }
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.tagName === 'TEXTAREA' && t.classList.contains('seg')) setTimeout(function () { followCaret(t); }, 0);
  });
  document.addEventListener('keyup', function (e) {
    var t = e.target;
    if (t && t.tagName === 'TEXTAREA' && t.classList.contains('seg') && /^(Arrow|Page|Home|End|Enter)/.test(e.key)) followCaret(t);
  });

  function caretPoint(ta, pos) {
    var cs = window.getComputedStyle(ta);
    var d = document.createElement('div');
    ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'textTransform', 'wordSpacing', 'textIndent', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'boxSizing', 'tabSize'].forEach(function (p) { d.style[p] = cs[p]; });
    d.style.position = 'absolute';
    d.style.visibility = 'hidden';
    d.style.whiteSpace = 'pre-wrap';
    d.style.wordWrap = 'break-word';
    d.style.top = '0';
    d.style.left = '-9999px';
    d.style.width = ta.offsetWidth + 'px';
    d.textContent = ta.value.slice(0, pos);
    var mark = document.createElement('span');
    mark.textContent = '​';
    d.appendChild(mark);
    document.body.appendChild(d);
    var r = ta.getBoundingClientRect();
    var lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
    var pt = { x: r.left + mark.offsetLeft - ta.scrollLeft, y: r.top + mark.offsetTop - ta.scrollTop + lh };
    document.body.removeChild(d);
    return pt;
  }

  function hideAc() {
    if (acBox) acBox.hidden = true;
    acItems = [];
  }

  function paintAc() {
    acBox.textContent = '';
    acItems.forEach(function (w, i) {
      var row = document.createElement('div');
      row.className = 'ac-item' + (i === acIndex ? ' on' : '');
      row.setAttribute('role', 'option');
      row.textContent = w;
      row.addEventListener('mousedown', function (e) { e.preventDefault(); acIndex = i; acceptAc(); });
      acBox.appendChild(row);
    });
    var foot = document.createElement('div');
    foot.className = 'ac-hint';
    foot.textContent = 'Tab to complete';
    acBox.appendChild(foot);
  }

  function showAc(ta, inputType) {
    if (ta.selectionStart !== ta.selectionEnd || (inputType && inputType.indexOf('delete') === 0)) { hideAc(); return; }
    var caret = ta.selectionStart;
    var m = AC_TAIL.exec(ta.value.slice(0, caret));
    var next = ta.value.charAt(caret);
    if (!m || m[0].length < 2 || (next && AC_CHAR.test(next))) { hideAc(); return; }
    acStart = caret - m[0].length;
    var list = wordSuggestions(m[0], ta, acStart, caret);
    if (!list.length) { hideAc(); return; }
    // The best match is shown inline as grey text after the letters you typed (Tab accepts), instead of a dropdown list.
    hideAc();
    var top = list[0];
    if (typeof top === 'string' && top.length > m[0].length) cmShow(ta, top.slice(m[0].length));
  }

  function acceptAc() {
    if (!acItems.length) return;
    var word = acItems[acIndex];
    var caret = els.text.selectionStart;
    hideAc();
    replaceRange(acStart, caret, word);
  }

  els.doc.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.classList || !t.classList.contains('seg') || e.isComposing) return;
    showAc(t, e.inputType);
  }, true);
  els.doc.addEventListener('keydown', function (e) {
    if (!acBox || acBox.hidden || !acItems.length) return;
    if (e.target !== els.text || e.ctrlKey || e.metaKey || e.altKey) { hideAc(); return; }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); acceptAc(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopImmediatePropagation();
      acIndex = (acIndex + (e.key === 'ArrowDown' ? 1 : acItems.length - 1)) % acItems.length;
      paintAc();
    } else if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); hideAc(); }
    else if (e.key === 'Enter' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Tab') hideAc();
  }, true);
  els.doc.addEventListener('focusout', hideAc);
  els.doc.addEventListener('mousedown', hideAc);
  window.addEventListener('scroll', hideAc, true);
  window.addEventListener('resize', hideAc);

  // Search: matches are marked in the list and inside the open note.
  function searchTerm() {
    var raw = els.search ? els.search.value.trim() : '';
    return raw && raw.charAt(0) !== ':' ? raw : '';
  }

  function setMarked(el, text, term) {
    el.textContent = '';
    if (!term) { el.textContent = text; return; }
    var low = text.toLowerCase();
    var q = term.toLowerCase();
    var at = 0;
    var i;
    while ((i = low.indexOf(q, at)) !== -1) {
      if (i > at) el.appendChild(document.createTextNode(text.slice(at, i)));
      var mk = document.createElement('mark');
      mk.className = 'find-hit';
      mk.textContent = text.slice(i, i + q.length);
      el.appendChild(mk);
      at = i + q.length;
    }
    if (at < text.length) el.appendChild(document.createTextNode(text.slice(at)));
  }

  // Web addresses in a text: [label](address) or a bare address. Returns where each one sits.
  function linkRanges(text) {
    var out = [];
    var re = /\[([^\]\n]*)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)|https?:\/\/[^\s<>\[\]()]+/gi;
    var m;
    while ((m = re.exec(text))) {
      var url = m[2] || m[0];
      var end = m.index + m[0].length;
      if (!m[2]) {
        var trimmed = url.replace(/[.,;:!?]+$/, '');
        end -= url.length - trimmed.length;
        url = trimmed;
      }
      out.push({ start: m.index, end: end, url: url });
    }
    return out;
  }
  function linkAt(text, pos) {
    var r = linkRanges(text);
    for (var i = 0; i < r.length; i++) if (pos >= r[i].start && pos <= r[i].end) return r[i];
    return null;
  }

  // Draws the layer over a text box: addresses underlined, search matches marked.
  function fillLayer(layer, text, term) {
    var cuts = [0, text.length];
    var links = linkRanges(text);
    links.forEach(function (l) { cuts.push(l.start, l.end); });
    var hits = [];
    if (term) {
      var low = text.toLowerCase();
      var q = term.toLowerCase();
      var at = 0;
      var i;
      while ((i = low.indexOf(q, at)) !== -1) { hits.push({ start: i, end: i + q.length }); cuts.push(i, i + q.length); at = i + q.length; }
    }
    cuts = cuts.filter(function (c, k, a) { return c >= 0 && c <= text.length && a.indexOf(c) === k; }).sort(function (a, b) { return a - b; });
    layer.textContent = '';
    for (var k = 0; k < cuts.length - 1; k++) {
      var a = cuts[k], b = cuts[k + 1];
      var inLink = links.some(function (l) { return a >= l.start && b <= l.end; });
      var inHit = hits.some(function (h) { return a >= h.start && b <= h.end; });
      var piece = text.slice(a, b);
      if (!inLink && !inHit) { layer.appendChild(document.createTextNode(piece)); continue; }
      var el = document.createElement(inHit ? 'mark' : 'span');
      if (inHit) el.className = 'find-hit' + (inLink ? ' lnk' : '');
      else el.className = 'lnk';
      el.textContent = piece;
      layer.appendChild(el);
    }
  }

  // Live formatting: **bold**, ++underline++, ~~strike~~ and ==highlight== show as real formatting while you type.
  // The text box keeps the raw text (so editing, caret and selection are unchanged); a layer above it draws the same text
  // styled, with the marks hidden. On the line the caret is in, the marks fade in so they can still be edited.
  var FMT_RULES = [
    // `code`: the backticks hide and the word shows as inline code
    { rx: /(?<![`\w])`(?!`)([^`\n]+?)`(?![`\w])/g, n: 1, f: 'c' },
    { rx: /(?<!\*)\*\*\*(?!\*)([^*\n]+)(?<!\*)\*\*\*(?!\*)/g, n: 3, f: 'bi' },
    { rx: /(?<!\*)\*\*(?!\*)((?:[^\n]|\*[^*\n]+\*)+?)\*\*(?!\*)/g, n: 2, f: 'b' },
    // the marked word may itself hold the mark's own characters (C++, 2+2=4, ~tilde~, x==y): the closing mark is the one not followed by a letter or the same mark
    { rx: /(?<![\w+])\+\+(?!\+)(.+?)\+\+(?![\w+])/g, n: 2, f: 'u' },
    { rx: /(?<![\w~])~~(?!\s)(.+?)~~(?![\w~])/g, n: 2, f: 's' },
    { rx: /(?<![\w=])==(?!\s)(.+?)==(?![\w=])/g, n: 2, f: 'h' },
    { rx: /(?<![*\w])\*(?![*\s])((?:\*\*[^*\n]+\*\*|[^*\n]|(?<=\w)\*(?=\w))*?)(?<=\S)\*(?![*\w])/g, n: 1, f: 'i' }
  ];
  function fmtFlags(line) {
    var fl = new Array(line.length), mk = new Array(line.length), any = false, i;
    for (i = 0; i < line.length; i++) { fl[i] = ''; mk[i] = false; }
    // "# Heading": hide the # and show the rest of the line in bold
    var hm = /^(#{1,6})[ \t]+(?=\S)/.exec(line);
    if (hm) {
      any = true;
      for (i = 0; i < line.length; i++) { if (i < hm[0].length) mk[i] = true; else fl[i] = 'b'; }
    }
    // empty pairs (nothing between the marks, like ++++ or ****) are hidden as well
    var em, emRx = /\*{4,}|(?<!\w)\+{4,}|~{4,}|={4,}/g;
    while ((em = emRx.exec(line))) { any = true; for (i = em.index; i < em.index + em[0].length; i++) mk[i] = true; }
    var inSpan = new Array(line.length);          // characters that sit inside a finished pair: a mark-looking pair in there is just text (x==y, ~tilde~)
    var spans = [];
    FMT_RULES.forEach(function (r) {
      r.rx.lastIndex = 0;
      var m;
      while ((m = r.rx.exec(line))) {
        any = true;
        var a = m.index, b = m.index + m[0].length;
        spans.push([a + r.n, b - r.n]);
        for (i = a; i < b; i++) { if (i < a + r.n || i >= b - r.n) mk[i] = true; else { inSpan[i] = true; if (fl[i].indexOf(r.f) < 0) fl[i] += r.f; } }
      }
    });
    // a format with nothing but leftover marks inside (the text between was deleted, like ++**++) shows nothing
    spans.forEach(function (sp) {
      var inner = line.slice(sp[0], sp[1]);
      if (/^[\s*+~=]*$/.test(inner)) for (i = sp[0]; i < sp[1]; i++) if (/\S/.test(line.charAt(i))) mk[i] = true;
    });
    // marks that were never closed are hidden too (but not C++, a "* item" bullet, or "a * b")
    // (a pair between two letters or digits, like x==y or 2**3, is ordinary text and stays visible)
    var lone, loneRx = /(?<![\w*])\*\*(?=[^\s*])|(?<=[^\s*])\*\*(?![\w*])|(?<![\w~])~~(?=[^\s~])|(?<=[^\s~])~~(?![\w~])|(?<![\w=])==(?=[^\s=])|(?<=[^\s=])==(?![\w=])|(?<![\w+])\+\+|(?<![*\w])\*(?![*\s])/g;
    while ((lone = loneRx.exec(line))) {
      if (mk[lone.index] || inSpan[lone.index]) continue;
      any = true;
      for (i = lone.index; i < lone.index + lone[0].length; i++) mk[i] = true;
    }
    return any ? { fl: fl, mk: mk } : null;
  }
  // Where each stretch of the note's text sits inside the formatting layer, so a position in the note can be found on screen (and back).
  function fmtLocate(layer, off, preferEnd) {
    var list = layer.__list || [];
    var hit = null, i;
    for (i = 0; i < list.length; i++) {
      var p = list[i];
      if (preferEnd ? (off > p.start && off <= p.start + p.len) : (off >= p.start && off < p.start + p.len)) { hit = p; break; }
    }
    if (!hit && list.length) hit = list[list.length - 1];
    if (!hit) return null;
    return { node: hit.node, offset: Math.max(0, Math.min(hit.len, off - hit.start)) };
  }
  function fmtRange(layer, a, b) {
    var s = fmtLocate(layer, a, false), e = fmtLocate(layer, b, true);
    if (!s || !e) return null;
    var rg = document.createRange();
    try { rg.setStart(s.node, s.offset); rg.setEnd(e.node, e.offset); } catch (x) { return null; }
    return rg;
  }
  function fmtCaretRect(layer, off) {
    var rg = fmtRange(layer, off, off), rs = rg ? rg.getClientRects() : null;
    if (rs && rs.length) return rs[0];
    var text = layer.__text || '';
    if (off > 0 && text.charAt(off - 1) !== '\n') {
      rg = fmtRange(layer, off - 1, off); rs = rg ? rg.getClientRects() : null;
      if (rs && rs.length) { var r = rs[rs.length - 1]; return { left: r.right, top: r.top, height: r.height }; }
    }
    if (off < text.length && text.charAt(off) !== '\n') {
      rg = fmtRange(layer, off, off + 1); rs = rg ? rg.getClientRects() : null;
      if (rs && rs.length) return rs[0];
    }
    return null;
  }
  // The caret and the selection are drawn on the layer, because the layer's text is shorter than the box's (the marks take no room).
  function fmtDrawSel(ta, layer) {
    var box = document.createElement('div');
    box.className = 'fm-selbox';
    layer.appendChild(box);
    ta.style.caretColor = layer.style.color;
    if (document.activeElement !== ta) return;
    var lr = layer.getBoundingClientRect(), ox = lr.left + layer.clientLeft, oy = lr.top + layer.clientTop;
    var s = ta.selectionStart, e = ta.selectionEnd;
    if (s !== e) {
      var rg = fmtRange(layer, s, e);
      if (!rg) return;
      Array.prototype.forEach.call(rg.getClientRects(), function (r) {
        if (r.width < 0.5) return;
        var d = document.createElement('div');
        d.className = 'fm-sel';
        d.style.left = (r.left - ox) + 'px'; d.style.top = (r.top - oy) + 'px'; d.style.width = r.width + 'px'; d.style.height = r.height + 'px';
        box.appendChild(d);
      });
      ta.style.caretColor = 'transparent';
      return;
    }
    var c = fmtCaretRect(layer, s);
    if (!c) return;
    var cd = document.createElement('div');
    cd.className = 'fm-caret';
    cd.style.left = (c.left - ox) + 'px'; cd.style.top = (c.top - oy) + 'px'; cd.style.height = c.height + 'px';
    cd.style.background = layer.style.color;
    box.appendChild(cd);
    ta.style.caretColor = 'transparent';
  }
  function fmtLayerOf(ta) {
    var all = els.doc.querySelectorAll('.fmt-layer');
    for (var i = 0; i < all.length; i++) if (all[i].__for === ta) return all[i];
    return null;
  }
  // Which position in the note is under the pointer.
  function fmtHit(ta, layer, x, y) {
    var r = layer.getBoundingClientRect();
    x = Math.min(Math.max(x, r.left + 1), r.right - 1);
    y = Math.min(Math.max(y, r.top + 1), r.bottom - 1);
    var old = layer.style.pointerEvents, node = null, off = 0;
    layer.style.pointerEvents = 'auto';
    try {
      if (document.caretPositionFromPoint) { var cp = document.caretPositionFromPoint(x, y); if (cp) { node = cp.offsetNode; off = cp.offset; } }
      else if (document.caretRangeFromPoint) { var rg = document.caretRangeFromPoint(x, y); if (rg) { node = rg.startContainer; off = rg.startOffset; } }
    } catch (err) {}
    layer.style.pointerEvents = old;
    if (!node) return -1;
    var starts = layer.__starts;
    var startOf = function (n) { while (n && n.nodeType !== 3) n = n.firstChild; return n && starts.has(n) ? starts.get(n) : -1; };
    if (node.nodeType === 3) return starts.has(node) ? starts.get(node) + off : -1;
    if (node === layer) {
      var kid = layer.childNodes[off];
      if (!kid || (kid.classList && kid.classList.contains('fm-selbox'))) return ta.value.length;
      return startOf(kid);
    }
    var st = startOf(node);
    return st < 0 ? -1 : st + (off > 0 ? (node.textContent || '').length : 0);
  }
  var fmtDrag = null;
  els.doc.addEventListener('mousedown', function (e) {
    var ta = e.target;
    if (e.button !== 0 || !ta || !ta.classList || !ta.classList.contains('fmt-on')) return;
    var layer = fmtLayerOf(ta);
    if (!layer) return;
    var off = fmtHit(ta, layer, e.clientX, e.clientY);
    if (off < 0) return;
    e.preventDefault();
    ta.focus();
    var v = ta.value, a = off, b = off, wide = e.detail;
    if (wide >= 3) { var lb = lineBounds(v, off, off); a = lb.start; b = lb.end; }
    else if (wide === 2) {
      var isW = function (ch) { return /[\w\u00C0-\uFFFF]/.test(ch); };
      while (a > 0 && isW(v.charAt(a - 1))) a--;
      while (b < v.length && isW(v.charAt(b))) b++;
      if (a === b && b < v.length) b++;
    }
    var anchor = a, head = b;
    if (e.shiftKey && wide < 2) {
      var back = ta.selectionDirection === 'backward';
      anchor = back ? ta.selectionEnd : ta.selectionStart;
      head = off;
    } else if (wide < 2) { anchor = off; head = off; }
    var put = function (x, y) {
      ta.setSelectionRange(Math.min(x, y), Math.max(x, y), y < x ? 'backward' : 'forward');
    };
    put(anchor, head);
    fmtDrag = { ta: ta, anchor: anchor, wide: wide, a: a, b: b };
  });
  document.addEventListener('mousemove', function (e) {
    if (!fmtDrag) return;
    if (!(e.buttons & 1)) { fmtDrag = null; return; }
    var ta = fmtDrag.ta, layer = fmtLayerOf(ta);
    if (!layer) return;
    var off = fmtHit(ta, layer, e.clientX, e.clientY);
    if (off < 0) return;
    var from = fmtDrag.anchor, to = off;
    if (fmtDrag.wide >= 2) { from = off < fmtDrag.a ? fmtDrag.b : fmtDrag.a; to = off; }
    ta.setSelectionRange(Math.min(from, to), Math.max(from, to), to < from ? 'backward' : 'forward');
  });
  document.addEventListener('mouseup', function () { fmtDrag = null; });

  function paintFormat() {
    if (!els.doc) return;
    Array.prototype.slice.call(els.doc.querySelectorAll('.fmt-layer')).forEach(function (n) { n.parentNode.removeChild(n); });
    var list = els.doc.hidden ? [] : segs();
    list.forEach(function (ta) {
      var text = ta.value;
      var lines = text.split('\n');
      var data = lines.map(fmtFlags);
      var use = data.some(function (d) { return d; });
      if (!use) { if (ta.classList.contains('fmt-on')) { ta.classList.remove('fmt-on'); ta.style.caretColor = ''; ta.spellcheck = true; } return; }
      var had = ta.classList.contains('fmt-on');
      if (had) ta.classList.remove('fmt-on');
      var cs = window.getComputedStyle(ta);
      var ink = cs.color;
      var layer = document.createElement('div');
      layer.className = 'fmt-layer';
      layer.setAttribute('aria-hidden', 'true');
      ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'wordSpacing', 'textIndent', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'boxSizing', 'tabSize', 'textTransform'].forEach(function (k) { layer.style[k] = cs[k]; });
      layer.style.color = ink;
      layer.style.top = ta.offsetTop + 'px';
      layer.style.left = ta.offsetLeft + 'px';
      layer.style.width = ta.offsetWidth + 'px';
      layer.style.height = ta.offsetHeight + 'px';
      layer.__for = ta;
      layer.__text = text;
      layer.__list = [];
      layer.__starts = new Map();
      var pos = 0;
      var addNode = function (frag, parent, str) {
        var tn = document.createTextNode(str);
        layer.__list.push({ node: tn, start: pos, len: str.length });
        layer.__starts.set(tn, pos);
        parent.appendChild(tn);
        pos += str.length;
        return tn;
      };
      var frag = document.createDocumentFragment();
      lines.forEach(function (line, li) {
        var d = data[li];
        var nl = li < lines.length - 1 ? '\n' : '';
        if (!d) { addNode(frag, frag, line + nl); return; }
        var i = 0;
        while (i < line.length) {
          var j = i + 1;
          while (j < line.length && d.fl[j] === d.fl[i] && d.mk[j] === d.mk[i]) j++;
          var piece = line.slice(i, j);
          if (!d.mk[i] && !d.fl[i]) addNode(frag, frag, piece);
          else {
            var sp = document.createElement('span');
            var cl = [];
            if (d.mk[i]) cl.push('fm-mk');
            else d.fl[i].split('').forEach(function (c) { cl.push('fm-' + c); });
            sp.className = cl.join(' ');
            addNode(frag, sp, piece);
            frag.appendChild(sp);
          }
          i = j;
        }
        if (nl) addNode(frag, frag, nl);
      });
      layer.appendChild(frag);
      ta.classList.add('fmt-on');
      ta.spellcheck = false;
      els.doc.appendChild(layer);
      fmtDrawSel(ta, layer);
    });
  }
  els.doc.addEventListener('focusin', function () { paintSearch(); });
  els.doc.addEventListener('focusout', function () { paintSearch(); });
  document.addEventListener('selectionchange', function () { var a = document.activeElement; if (a && a.classList && a.classList.contains('seg')) paintSearch(); });

  var hlRaf = 0;
  function paintSearch() {
    if (hlRaf) return;
    hlRaf = requestAnimationFrame(function () {
      hlRaf = 0;
      if (!els.doc) return;
      try { paintFormat(); } catch (e) {}
      Array.prototype.slice.call(els.doc.querySelectorAll('.find-layer')).forEach(function (n) { n.parentNode.removeChild(n); });
      var term = searchTerm();
      if (els.doc.hidden) return;
      var first = null;
      segs().forEach(function (ta) {
        var low = ta.value.toLowerCase();
        var hasLink = /https?:\/\/|mailto:/i.test(low);
        if (!hasLink && (!term || low.indexOf(term.toLowerCase()) === -1)) return;
        var cs = window.getComputedStyle(ta);
        var layer = document.createElement('div');
        layer.className = 'find-layer';
        layer.setAttribute('aria-hidden', 'true');
        ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'wordSpacing', 'textIndent', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'boxSizing', 'tabSize'].forEach(function (p) { layer.style[p] = cs[p]; });
        layer.style.top = ta.offsetTop + 'px';
        layer.style.left = ta.offsetLeft + 'px';
        layer.style.width = ta.offsetWidth + 'px';
        layer.style.height = ta.offsetHeight + 'px';
        fillLayer(layer, ta.value + '\n', term);
        layer.__for = ta;
        els.doc.appendChild(layer);
        if (!first) first = layer.querySelector('mark');
      });
      if (first && document.activeElement === els.search && first.scrollIntoView) {
        try { first.scrollIntoView({ block: 'nearest' }); } catch (e) {}
      }
    });
  }
  els.search.addEventListener('input', paintSearch);
  els.doc.addEventListener('input', paintSearch);
  window.addEventListener('resize', paintSearch);

  function indentSelection(dir) {
    var ta = els.text;
    ta.focus();
    var v = ta.value;
    var s = ta.selectionStart;
    var e = ta.selectionEnd;
    var single = s === e;
    var b = lineBounds(v, s, e);
    var lines = v.slice(b.start, b.end).split('\n');
    var u = unit();

    // One caret in ordinary text: Tab types spaces up to the next tab stop, like Notepad++.
    if (single && dir > 0) {
      var firstLine = lines[0];
      var col = s - b.start;
      if (!parseLine(firstLine) && col > leadingSpace(firstLine).length) {
        var padN = u.length - (col % u.length);
        replaceRange(s, s, new Array(padN + 1).join(' '));
        return;
      }
    }

    var changed = false;
    var out = lines.map(function (l) {
      if (!l.trim() && lines.length > 1) return l;
      var lead = leadingSpace(l);
      if (dir > 0) {
        if (lead.replace(/\t/g, u).length >= u.length * MAX_INDENT) return l;
        changed = true;
        return u + l;
      }
      if (!lead) return l;
      changed = true;
      if (lead.charAt(0) === '\t') return l.slice(1);
      return l.slice(Math.min(u.length, lead.length));
    });
    if (!changed) { hint(dir > 0 ? 'already at the deepest level' : 'nothing to outdent'); return; }
    var joined = out.join('\n');
    var oldLen = b.end - b.start;
    replaceRange(b.start, b.end, joined);
    if (single) {
      var np = Math.max(b.start, s + (joined.length - oldLen));
      ta.setSelectionRange(np, np);
    } else {
      ta.setSelectionRange(b.start, b.start + joined.length);
    }
  }

  // ============================================================
  // Reminder helpers: how early to remind, and when to ask
  // ============================================================
  var askKey = '';
  var idleTimer = null;
  var EXPLICIT_TIME = /\b\d{1,2}(?::\d{2})?\s*[ap]\.?m\b|\b(?:[01]?\d|2[0-3]):[0-5]\d\b|\bat\s+\d{1,2}\b|\bin\s+(?:\d+|an?|half an)\s*(?:minutes?|mins?|hours?|hrs?|days?|weeks?)\b|\b(?:tomorrow|tonight|noon)\b/i;

  function leadSelect(value) {
    var sel = document.createElement('select');
    sel.className = 'ask-time';
    sel.setAttribute('aria-label', 'When to remind');
    [[0, 'At the time'], [5, '5 minutes before'], [10, '10 minutes before']].forEach(function (o) {
      var op = document.createElement('option');
      op.value = String(o[0]);
      op.textContent = o[1];
      if (o[0] === value) op.selected = true;
      sel.appendChild(op);
    });
    return sel;
  }

  // Repeating reminders: "every day", "daily", "every week", "every Monday", "every month", "weekdays".
  var REPEAT_LABELS = { '': 'Does not repeat', daily: 'Every day', weekdays: 'Every weekday', weekly: 'Every week', monthly: 'Every month' };
  function parseRepeat(text) {
    var t = ' ' + text.toLowerCase() + ' ';
    if (/\b(every\s*week\s*day|weekdays)\b/.test(t)) return 'weekdays';
    if (/\b(every\s*day|everyday|daily|each day)\b/.test(t)) return 'daily';
    if (/\b(every\s*week|weekly|every\s+(sun|mon|tue|wed|thu|fri|sat)[a-z]*)\b/.test(t)) return 'weekly';
    if (/\b(every\s*month|monthly)\b/.test(t)) return 'monthly';
    return '';
  }
  function repeatSelect(value) {
    var sel = document.createElement('select');
    sel.className = 'ask-time';
    sel.setAttribute('aria-label', 'Repeat');
    Object.keys(REPEAT_LABELS).forEach(function (k) {
      var op = document.createElement('option');
      op.value = k;
      op.textContent = REPEAT_LABELS[k];
      if (k === (value || '')) op.selected = true;
      sel.appendChild(op);
    });
    return sel;
  }
  // The next time a repeating reminder is due, always in the future.
  function nextRepeat(at, repeat) {
    var d = new Date(at);
    var day = d.getDate();
    var guard = 0;
    do {
      if (repeat === 'monthly') {
        d = new Date(d.getFullYear(), d.getMonth() + 1, 1, d.getHours(), d.getMinutes());
        var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        d.setDate(Math.min(day, last));
      } else if (repeat === 'weekly') d.setDate(d.getDate() + 7);
      else {
        d.setDate(d.getDate() + 1);
        if (repeat === 'weekdays') while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
      }
    } while (d.getTime() <= Date.now() && ++guard < 800);
    return d.getTime();
  }

  // After a short pause, if the line you are typing holds a time or date, ask about a reminder.
  function scheduleIdleAsk() {
    clearTimeout(idleTimer);
    if (!settings.autoAsk || !settings.askOnPause) return;
    idleTimer = setTimeout(function () {
      var ta = els.text;
      if (document.activeElement !== ta || ta.selectionStart !== ta.selectionEnd || !els.ask.hidden) return;
      var v = ta.value;
      var pos = ta.selectionStart;
      var ls = pos === 0 ? 0 : v.lastIndexOf('\n', pos - 1) + 1;
      var le = v.indexOf('\n', pos);
      if (le === -1) le = v.length;
      var line = v.slice(ls, le);
      var p = parseLine(line);
      if (p && p.checked) return;
      var body = (p ? p.body : line).trim().replace(/^#{1,6}\s+/, '');
      if (!body || body.indexOf('\u23F0') !== -1 || !(EXPLICIT_TIME.test(body) || /\b(today|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun|morning|afternoon|evening|\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/i.test(body) || new RegExp('\\b' + MON_RE + '\\b', 'i').test(body))) return;
      maybeAskReminder(body);
    }, 1300);
  }

  // ============================================================
  // Import and export
  // ============================================================
  function indentFix(ws) { return ws.replace(/\t/g, '  '); }

  function fromMarkdown(src, name) {
    var text = src.replace(/\r\n?/g, '\n').replace(/^﻿/, '').replace(/^---\n[\s\S]*?\n---\n/, '');
    var images = {};
    var n = 0;
    text = text.replace(/!\[([^\]]*)\]\((data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+\/=]+)\)/gi, function (m, alt, url) {
      if (url.length > 4000000) return m;
      var id = uid().replace(/[^a-z0-9]/gi, '') + (n++);
      images[id] = url;
      return '![' + alt.replace(/[\[\]()]/g, '') + '](img:' + id + ')';
    });
    var fence = false;
    var lines = text.split('\n').map(function (l) {
      if (/^\s*```/.test(l)) { fence = !fence; return l; }
      if (fence) return l;
      var m = /^(\s*)[-*+]\s\[([ xX])\]\s(.*)$/.exec(l);
      if (m) return indentFix(m[1]) + (m[2] === ' ' ? '☐ ' : '☑ ') + m[3];
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) return l;
      m = /^(\s*)[-*+]\s(.*)$/.exec(l);
      if (m) return indentFix(m[1]) + '• ' + m[2];
      return l;
    });
    text = lines.join('\n').replace(/^\n+/, '');
    var first = text.split('\n').filter(function (l) { return l.trim(); })[0] || '';
    if (name && !/^#{1,6}\s/.test(first)) text = '# ' + name + '\n\n' + text;
    return {
      id: uid(), text: text.replace(/\s+$/, ''), updated: Date.now(), color: '', pinned: false,
      sketch: '', group: filterGroup || '', images: images, order: topOrder()
    };
  }

  function importBackup(data) {
    var list = data && Array.isArray(data.notes) ? data.notes.filter(isValid) : [];
    var idMap = {};
    list.forEach(function (n) {
      var id = getNote(n.id) ? uid() : n.id;
      idMap[n.id] = id;
      notes.push({
        id: id, text: n.text, updated: n.updated, color: '', title: typeof n.title === 'string' ? n.title.slice(0, 120) : '', pinned: n.pinned === true, sketch: validSketch(n.sketch), sketchBase: validSketch(n.sketchBase), sketchObjs: validObjs(n.sketchObjs),
        group: typeof n.group === 'string' ? cleanGroupName(n.group) : '', images: validImages(n.images), hl: validHl(n.hl), mind: validMind(n.mind), font: validFont(n.font), order: topOrder()
      });
    });
    if (data && Array.isArray(data.groups)) {
      data.groups.forEach(function (g) {
        var c = typeof g === 'string' ? cleanGroupName(g) : '';
        if (c && groups.indexOf(c) === -1) groups.push(c);
      });
    }
    if (data && Array.isArray(data.graphLinks)) {
      data.graphLinks.forEach(function (l) {
        if (Array.isArray(l) && idMap[l[0]] && idMap[l[1]] && idMap[l[0]] !== idMap[l[1]]) graphLinks.push([idMap[l[0]], idMap[l[1]]]);
      });
    }
    if (data && Array.isArray(data.reminders)) {
      data.reminders.forEach(function (r) {
        if (r && typeof r.text === 'string' && typeof r.at === 'number' && idMap[r.noteId] && !r.fired) {
          reminders.push({ id: uid(), key: reminderKey(idMap[r.noteId], r.text), noteId: idMap[r.noteId], text: r.text, at: r.at, lead: r.lead || 0, fired: false });
        }
      });
    }
    return list.length;
  }

  // ---- What kind of file is it? Decided by the extension first, then the type the system reports.
  var FILE_KINDS = [
    ['image', 'picture', 'png jpg jpeg gif webp bmp svg avif ico'],
    ['markdown', 'Markdown', 'md markdown mdown mkd'],
    ['text', 'text', 'txt text log nfo'],
    ['csv', 'spreadsheet text (CSV)', 'csv tsv'],
    ['json', 'JSON', 'json'],
    ['html', 'web page', 'html htm xhtml'],
    ['rtf', 'Rich Text', 'rtf'],
    ['docx', 'Word document', 'docx'],
    ['odt', 'OpenDocument text', 'odt'],
    ['code', 'code', 'js mjs ts jsx tsx py java c cpp cc h hpp cs go rs rb php swift kt sh bat cmd ps1 sql css scss sass less xml yml yaml toml ini conf env'],
    ['pdf', 'PDF', 'pdf'],
    ['sheet', 'Excel spreadsheet', 'xlsx xls ods'],
    ['slides', 'presentation', 'pptx ppt odp'],
    ['audio', 'audio', 'mp3 wav ogg m4a flac aac'],
    ['video', 'video', 'mp4 mkv mov avi webm'],
    ['archive', 'archive', 'zip rar 7z tar gz']
  ];
  var CODE_LANG = { js: 'js', mjs: 'js', ts: 'ts', jsx: 'jsx', tsx: 'tsx', py: 'python', java: 'java', c: 'c', cpp: 'cpp', cc: 'cpp', h: 'c', hpp: 'cpp', cs: 'csharp', go: 'go', rs: 'rust', rb: 'ruby', php: 'php', swift: 'swift', kt: 'kotlin', sh: 'bash', bat: 'bat', cmd: 'bat', ps1: 'powershell', sql: 'sql', css: 'css', scss: 'scss', sass: 'sass', less: 'less', xml: 'xml', yml: 'yaml', yaml: 'yaml', toml: 'toml', ini: 'ini', conf: '', env: '' };

  function fileKind(f) {
    var ext = (/\.([^.]+)$/.exec(f.name) || [])[1];
    ext = ext ? ext.toLowerCase() : '';
    for (var i = 0; i < FILE_KINDS.length; i++) {
      if (FILE_KINDS[i][2].split(' ').indexOf(ext) !== -1) return { kind: FILE_KINDS[i][0], label: FILE_KINDS[i][1], ext: ext };
    }
    var t = f.type || '';
    if (/^image\//.test(t)) return { kind: 'image', label: 'picture', ext: ext };
    if (/^audio\//.test(t)) return { kind: 'audio', label: 'audio', ext: ext };
    if (/^video\//.test(t)) return { kind: 'video', label: 'video', ext: ext };
    if (t === 'application/json') return { kind: 'json', label: 'JSON', ext: ext };
    if (t === 'application/pdf') return { kind: 'pdf', label: 'PDF', ext: ext };
    if (/^text\//.test(t)) return { kind: 'text', label: 'text', ext: ext };
    return { kind: 'unknown', label: ext ? '.' + ext + ' file' : 'unknown file', ext: ext };
  }

  // Word (.docx) and OpenDocument (.odt) files are zip archives. Read one entry from the zip with the browser's own inflate.
  function zipEntry(buf, wanted) {
    var dv = new DataView(buf), u8 = new Uint8Array(buf);
    var end = -1;
    for (var i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) return Promise.reject(new Error('not a zip'));
    var count = dv.getUint16(end + 10, true), p = dv.getUint32(end + 16, true);
    for (var n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      var method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
      var nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
      var off = dv.getUint32(p + 42, true);
      var name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen));
      if (name === wanted) {
        var lnlen = dv.getUint16(off + 26, true), lelen = dv.getUint16(off + 28, true);
        var data = u8.subarray(off + 30 + lnlen + lelen, off + 30 + lnlen + lelen + csize);
        if (method === 0) return Promise.resolve(new TextDecoder().decode(data));
        if (method !== 8 || typeof DecompressionStream === 'undefined') return Promise.reject(new Error('cannot inflate'));
        var ds = new DecompressionStream('deflate-raw');
        return new Response(new Blob([data]).stream().pipeThrough(ds)).text();
      }
      p += 46 + nlen + elen + clen;
    }
    return Promise.reject(new Error('entry missing'));
  }

  function xmlText(x) {
    return x.replace(/<\/(w:p|text:p|text:h)>/g, '\n').replace(/<(w:br|w:cr|text:line-break)\b[^>]*\/>/g, '\n').replace(/<(w:tab|text:tab)\b[^>]*\/>/g, '\t')
      .replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
      .replace(/\n{3,}/g, '\n\n').trim();
  }

  function htmlText(h) {
    var d = new DOMParser().parseFromString(h, 'text/html');
    Array.prototype.forEach.call(d.querySelectorAll('script,style,noscript'), function (n) { n.remove(); });
    Array.prototype.forEach.call(d.querySelectorAll('h1,h2,h3,h4,h5,h6'), function (n) { n.textContent = '## ' + n.textContent + '\n'; });
    Array.prototype.forEach.call(d.querySelectorAll('li'), function (n) { n.insertBefore(document.createTextNode('- '), n.firstChild); });
    Array.prototype.forEach.call(d.querySelectorAll('p,div,br,li,tr,h1,h2,h3,h4,h5,h6'), function (n) { n.appendChild(document.createTextNode('\n')); });
    return (d.body.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function rtfText(r) {
    return r.replace(/\\par[d]?/g, '\n').replace(/\\tab/g, '\t').replace(/\\'([0-9a-f]{2})/gi, function (m, h) { return String.fromCharCode(parseInt(h, 16)); })
      .replace(/\{\\\*[^{}]*\}/g, '').replace(/\\[a-z]+-?\d* ?/gi, '').replace(/[{}]/g, '').replace(/\n{3,}/g, '\n\n').trim();
  }

  function fenced(text, lang) { return '```' + (lang || '') + '\n' + text.replace(/\s+$/, '') + '\n```'; }

  // Turns one file into note text (a promise), or rejects with a short reason.
  function readAsNoteText(f, info) {
    var k = info.kind;
    if (k === 'docx' || k === 'odt') {
      return f.arrayBuffer().then(function (buf) { return zipEntry(buf, k === 'docx' ? 'word/document.xml' : 'content.xml'); }).then(xmlText);
    }
    return f.text().then(function (t) {
      if (t.indexOf('\u0000') !== -1) throw new Error('binary');
      if (k === 'html') return htmlText(t);
      if (k === 'rtf') return rtfText(t);
      if (k === 'csv') {
        var rows = parseCsv(t, info.ext === 'tsv' ? '\t' : ',');
        return rows ? tableLines(rows).join('\n') : fenced(t, info.ext);   // a real table; odd files stay as a code block
      }
      if (k === 'code') return fenced(t, CODE_LANG[info.ext] || '');
      return t;
    });
  }

  function importFiles(fileList) {
    var all = Array.prototype.slice.call(fileList);
    var infos = all.map(function (f) { return { f: f, i: fileKind(f) }; });
    var pics = infos.filter(function (x) { return x.i.kind === 'image'; }).map(function (x) { return x.f; });
    var docs = infos.filter(function (x) { return x.i.kind !== 'image'; });
    if (pics.length) addImages(pics);
    if (!docs.length) return;
    var count = 0, lastId = null, kinds = {}, skipped = [];
    var chain = Promise.resolve();
    docs.forEach(function (x) {
      var f = x.f, info = x.i;
      chain = chain.then(function () {
        if (['pdf', 'sheet', 'slides', 'audio', 'video', 'archive', 'unknown'].indexOf(info.kind) !== -1 && !/^text\//.test(f.type || '')) { skipped.push(f.name + ' (' + info.label + ')'); return null; }
        if (f.size > 8000000) { skipped.push(f.name + ' (too big)'); return null; }
        if (info.kind === 'json') {
          return f.text().then(function (t) {
            var data = null;
            try { data = JSON.parse(t); } catch (e) { data = null; }
            if (data && Array.isArray(data.notes)) { count += importBackup(data); kinds['backup'] = 1; return; }
            var note = fromMarkdown(fenced(t, 'json'), f.name.replace(/\.[^.]+$/, '').trim());
            notes.push(note); lastId = note.id; count++; kinds['JSON'] = 1;
          }, function () { skipped.push(f.name); });
        }
        return readAsNoteText(f, info).then(function (t) {
          if (!t.trim()) { skipped.push(f.name + ' (empty)'); return; }
          var name = f.name.replace(/\.[^.]+$/, '').trim();
          var note = (info.kind === 'markdown' || info.kind === 'text') ? fromMarkdown(t, name) : fromMarkdown(t, name);
          notes.push(note); lastId = note.id; count++; kinds[info.label] = 1;
        }, function () { skipped.push(f.name + ' (could not be read)'); });
      });
    });
    chain.then(function () {
      renderGroupBar();
      if (lastId) select(lastId); else renderList();
      saveNow();
      saveReminders();
      var what = Object.keys(kinds);
      hint('imported ' + count + (count === 1 ? ' note' : ' notes') + (what.length ? ' from ' + what.join(', ') : '') + (skipped.length ? '. Skipped: ' + skipped.join(', ') : ''));
    });
  }

  function exportAll() {
    var d = new Date();
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    var stampName = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    var payload = { app: 'likhoji', version: 1, exported: d.toISOString(), notes: notes, groups: allGroups(), graphLinks: cleanGraphLinks(), reminders: pendingReminders() };
    downloadBlob(new Blob([JSON.stringify(payload)], { type: 'application/json' }), 'peekaboo-backup-' + stampName + '.json');
    hint('backup saved');
  }

  document.addEventListener('dragover', function (e) {
    if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') !== -1) e.preventDefault();
  });
  document.addEventListener('drop', function (e) {
    if (e.defaultPrevented) return;
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
      e.preventDefault();
      importFiles(e.dataTransfer.files);
    }
  });

  // ============================================================
  // Themes
  // ============================================================
  var THEMES = [
    { id: 'matcha', name: 'Matcha' },
    { id: 'spring', name: 'Spring' },
    { id: 'summer', name: 'Summer' },
    { id: 'autumn', name: 'Autumn' },
    { id: 'winter', name: 'Winter' },
    { id: 'rainy', name: 'Monsoon' },
    { id: 'scrawl', name: 'Scrawl' },
    { id: 'coder', name: 'Coder' },
    { id: 'blueprint', name: 'Blueprint' },
    { id: 'arcade', name: 'Arcade' }
  ];
  var THEME_KEY = 'notepad.theme';
  var MODE_KEY = 'notepad.mode';
  var theme = 'winter';
  var mode = 'light';

  function findTheme(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return null;
  }

  function readSetting(key, isOk, fallback) {
    try {
      var v = localStorage.getItem(key);
      if (isOk(v)) return v;
    } catch (e) {}
    return fallback;
  }

  function systemMode() {
    var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return dark ? 'dark' : 'light';
  }

  function buildThemePanel() {
    els.themePanel.textContent = '';
    THEMES.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'theme-opt';
      b.setAttribute('data-id', t.id);
      var prev = document.createElement('span');
      prev.className = 'theme-preview';
      prev.setAttribute('data-theme', t.id);
      prev.setAttribute('data-mode', mode);
      for (var i = 0; i < 3; i++) prev.appendChild(document.createElement('i'));
      var label = document.createElement('span');
      label.textContent = t.name;
      b.appendChild(prev);
      b.appendChild(label);
      b.addEventListener('click', function () {
        applyTheme(t.id, mode);
        closePanels();
      });
      els.themePanel.appendChild(b);
    });
  }

  function refreshThemePanel() {
    Array.prototype.forEach.call(els.themePanel.children, function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-id') === theme ? 'true' : 'false');
      b.firstChild.setAttribute('data-mode', mode);
    });
  }

  function applyTheme(t, m) {
    theme = t;
    mode = m;
    if (els.modeBtn) {
      var mi = els.modeBtn.querySelector('use');
      if (mi) mi.setAttribute('href', m === 'dark' ? '#i-sun' : '#i-moon');
      els.modeBtn.setAttribute('aria-label', m === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      els.modeBtn.title = m === 'dark' ? 'Light theme' : 'Dark theme';
    }
    document.body.setAttribute('data-theme', t);
    document.body.setAttribute('data-mode', m);
    try {
      localStorage.setItem(THEME_KEY, t);
      localStorage.setItem(MODE_KEY, m);
    } catch (e) {}
    refreshThemePanel();
    syncWindowColor();
  }

  // Keeps the app window's own background (what shows at its rounded outer corners and while resizing) the same colour as the theme.
  var winColorTimer = 0;
  function syncWindowColor() {
    if (!window.likhoji || !window.likhoji.setBg) return;
    clearTimeout(winColorTimer);
    winColorTimer = setTimeout(function () {
      var c = getComputedStyle(document.body).backgroundColor;
      if (c) window.likhoji.setBg(c);
    }, 400);
  }

  function toggleMode() { applyTheme(theme, mode === 'dark' ? 'light' : 'dark'); }

  var PANELS = [
    { btn: els.themeBtn, panel: els.themePanel },
    { btn: els.remBtn, panel: els.remPanel },
    { btn: els.editBtn, panel: els.editPanel },
    { btn: els.askBtn, panel: els.askPanel },
    { btn: els.pointsBtn, panel: els.pointsPanel },
    { btn: els.fontBtn, panel: els.fontPanel },
    { btn: els.userBtn, panel: els.userPanel },
    { btn: els.groupBtn, panel: els.groupPanel },
    { btn: els.emojiBtn, panel: els.emojiPanel },
    { btn: els.nlinkBtn, panel: els.nlinkPanel },
    { btn: $('linkTopBtn'), panel: $('linkPanel') },
    { btn: $('insertBtn'), panel: $('insertPanel') },
    { btn: $('moreBtn'), panel: $('morePanel') },
    { btn: $('splitBtn'), panel: $('splitPanel') },
    { btn: $('cursorBtn'), panel: $('cursorPanel') }
  ];

  function closePanels(except) {
    PANELS.forEach(function (p) {
      if (p.panel === except) return;
      p.panel.hidden = true;
      p.btn.setAttribute('aria-expanded', 'false');
    });
  }

  function anyPanelOpen() { return PANELS.some(function (p) { return !p.panel.hidden; }); }


  // Hooks for the Share feature (share.js). The sharing code lives in its own file and uses only these.
  window.__peek = {
    notes: function () { return notes; },
    getNote: getNote,
    activeId: function () { return activeId; },
    profile: function () { var p = null; profiles.list.forEach(function (x) { if (x.id === profiles.current) p = x; }); return p ? { id: p.id, name: p.name, username: p.username } : null; },
    uid: uid,
    togglePanel: togglePanel,
    registerPanel: function (btn, panel) { PANELS.push({ btn: btn, panel: panel }); },
    renderList: function () { renderList(); },
    renderStatus: renderStatus,
    save: saveSoon,
    banner: showBanner,
    hint: hint,
    addNote: function (n) { notes.push(n); renderList(); saveSoon(); },
    // show a note's text that changed behind the scenes (someone else edited it)
    refreshEditor: function (note) {
      if (note.id !== activeId) return;
      var segs = els.doc.querySelectorAll('textarea.seg');
      var ta = document.activeElement;
      if (segs.length === 1 && els.doc.children.length === 1 && segs[0] === els.text) {
        var t = els.text, a = t.selectionStart, b = t.selectionEnd, old = t.value, had = ta === t;
        if (old !== note.text) {
          var sp = window.PeekMerge.span(old, note.text), delta = sp.text.length - (sp.e - sp.s);
          function mv(x) { return x <= sp.s ? x : x >= sp.e ? x + delta : sp.s + sp.text.length; }
          t.value = note.text;
          if (had) t.setSelectionRange(mv(a), mv(b));
          t.dispatchEvent(new Event('input', { bubbles: false }));
        }
      } else { showText(note); }
      renderStatus(); renderShots(); renderLinks();
    }
  };
  function togglePanel(btn, panel) {
    var open = panel.hidden;
    closePanels(panel);
    panel.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && panel === els.remPanel) renderReminders();
  }

  // ============================================================
  // Ask an AI: the sparkle button next to the pin. Pick ChatGPT, Claude, Gemini or Perplexity, type a question (optionally with this note),
  // and it opens in your default browser. No API keys. ChatGPT, Claude and Perplexity get the text in the address; Gemini has no such
  // address, so the text is copied and you paste it with Ctrl+V.
  // ============================================================
  var ASK_PROV = [
    { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/', param: 'q', cli: true, cliName: 'Codex CLI', install: 'npm install -g @openai/codex', signin: 'codex' },
    { id: 'claude', name: 'Claude', url: 'https://claude.ai/new', param: 'q', cli: true, cliName: 'Claude CLI', install: 'Claude Code', signin: 'claude  (then type /login)' },
    { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/app', param: '', paste: true, cli: true, cliName: 'Gemini CLI', install: 'npm install -g @google/gemini-cli', signin: 'gemini' },
    { id: 'perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai/search', param: 'q' }
  ];
  var askState = { prov: 'chatgpt', q: '', ctx: true, cli: null };
  var ASK_URL_MAX = 6000; // longer than this does not fit safely in a web address, so it goes through the clipboard

  function askPrompt(question, context) {
    return context ? question + '\n\nMy note:\n"""\n' + context + '\n"""' : question;
  }

  // What is on the screen right now: the text you selected, else every note open in a pane (the one you are editing first).
  function askScreenContext() {
    var sel = '';
    segs().forEach(function (t) {
      if (t.selectionStart !== undefined && t.selectionEnd > t.selectionStart) sel += (sel ? '\n' : '') + t.value.slice(t.selectionStart, t.selectionEnd);
    });
    if (!sel) { var ws = window.getSelection ? String(window.getSelection()) : ''; if (ws.trim()) sel = ws; }
    if (sel.trim()) return { label: 'Your selected text (' + sel.trim().length + ' characters)', text: sel.trim() };
    var cur = getNote(activeId);
    if (!cur) return { label: '', text: '' };
    var parts = [(composeDoc() || '').trim()], names = [titleOf(cur)];
    panes.ids.forEach(function (id) {
      var n = id !== activeId ? getNote(id) : null;
      if (n && n.text.trim()) { names.push(titleOf(n)); parts.push('--- ' + titleOf(n) + ' ---\n' + n.text.trim()); }
    });
    return { label: names.length > 1 ? 'The notes on your screen: ' + names.join(', ') : 'This note: ' + names[0], text: parts.join('\n\n') };
  }

  // Quick actions for the AI CLIs (Claude, Gemini, ChatGPT): each works on the selected text, or on the section you were typing in.
  // [label, instruction, where the answer goes: 'replace' the text, or 'below' it]
  var ASK_PRESETS = [
    ['Grammar', 'Fix grammar, spelling and punctuation. Change as little else as possible.', 'replace'],
    ['Vocabulary', 'Replace weak, repeated or vague words with better ones. Keep the meaning, tone and length.', 'replace'],
    ['Formatting', 'Clean up the formatting only: consistent capitalization and spacing, tidy bullet and numbered lists, sensible paragraph breaks. Do not change the wording.', 'replace'],
    ['Shorten', 'Make it shorter and tighter without losing the key points.', 'replace'],
    ['Formal', 'Rewrite in a formal, professional tone. Keep the meaning.', 'replace'],
    ['Friendly', 'Rewrite in a warm, friendly, casual tone. Keep the meaning.', 'replace'],
    ['Summarize', 'Summarize the text in a few clear sentences. Keep the key points and facts; do not add anything new.', 'below'],
    ['Bullets', 'Summarize the text as short Markdown bullet points ("- " list), one key point per bullet. Do not add anything new.', 'below']
  ];
  var lastEditTa = null;
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (t && t.tagName === 'TEXTAREA' && (t.classList.contains('seg') || t.id === 'splitText')) lastEditTa = t;
  });
  // What the AI works on: the selected text, else the whole section of the note you were typing in.
  function askTarget() {
    var ta = lastEditTa && lastEditTa.isConnected ? lastEditTa : segs()[0];
    if (!ta) return null;
    var s0 = ta.selectionStart, e0 = ta.selectionEnd;
    if (e0 > s0 && ta.value.slice(s0, e0).trim()) return { ta: ta, start: s0, end: e0, sel: true, text: ta.value.slice(s0, e0) };
    return { ta: ta, start: 0, end: ta.value.length, sel: false, text: ta.value };
  }
  var Q3 = '"' + '"' + '"';
  function cliPrompt(instruction, text) {
    return instruction + '\n\nRules: reply with ONLY the resulting text. No introduction, no explanation, no quotation marks around it, no code fences. Keep the same language as the text, and keep line breaks and list markers unless the instruction says otherwise.\n\nTEXT:\n' + Q3 + '\n' + text + '\n' + Q3;
  }
  function cleanAnswer(a) {
    a = String(a || '').trim();
    var f = /^```[a-z]*\n([\s\S]*?)\n```$/i.exec(a); if (f) a = f[1].trim();
    if (a.length > 6 && a.slice(0, 3) === Q3 && a.slice(-3) === Q3) a = a.slice(3, -3).trim();
    return a;
  }
  function closeToolMenu() { var m = document.querySelector('.mi-menu'), b = document.querySelector('.mi-btn'); if (m && !m.hidden && b) b.click(); }

  function buildAskPanel() {
    var box = els.askPanel;
    var screenCtx = askScreenContext();
    var prov = ASK_PROV.filter(function (p) { return p.id === askState.prov; })[0];
    box.textContent = '';

    var tabs = document.createElement('div');
    tabs.className = 'ask-tabs';
    tabs.setAttribute('role', 'tablist');
    ASK_PROV.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', p.id === prov.id ? 'true' : 'false');
      b.textContent = p.name;
      b.addEventListener('click', function () { askState.prov = p.id; buildAskPanel(); var t = box.querySelector('textarea'); if (t) t.focus(); });
      tabs.appendChild(b);
    });
    box.appendChild(tabs);
    var cliOn = !!(prov.cli && window.likhoji && window.likhoji.askCli);
    var tgt = cliOn ? askTarget() : null;

    if (cliOn) {
      var chips = document.createElement('div');
      chips.className = 'ask-presets';
      chips.setAttribute('role', 'group');
      chips.setAttribute('aria-label', 'Quick actions');
      ASK_PRESETS.forEach(function (pr) {
        var cb = document.createElement('button');
        cb.type = 'button';
        cb.textContent = pr[0];
        cb.title = pr[1];
        cb.addEventListener('click', function () { runCli(pr[1], pr[2]); });
        chips.appendChild(cb);
      });
      box.appendChild(chips);
    }

    var q = document.createElement('textarea');
    q.className = 'ask-time';
    q.placeholder = cliOn ? 'Or tell ' + prov.name + ' what to do with it, or ask anything\u2026 (Ctrl+Enter adds the answer below)' : 'Ask anything about what is on your screen... (Ctrl+Enter to send)';
    q.setAttribute('aria-label', 'Your question');
    q.value = askState.q || '';
    q.addEventListener('input', function () { askState.q = q.value; });
    box.appendChild(q);

    var ctxLab = document.createElement('label');
    ctxLab.className = 'at-check';
    var ctxBox = document.createElement('input');
    ctxBox.type = 'checkbox';
    ctxBox.checked = !!askState.ctx;
    ctxBox.addEventListener('change', function () { askState.ctx = ctxBox.checked; });
    ctxLab.appendChild(ctxBox);
    ctxLab.appendChild(document.createTextNode(' ' + (screenCtx.label ? 'Using ' + screenCtx.label.charAt(0).toLowerCase() + screenCtx.label.slice(1) : 'No note open to use as context')));
    if (!screenCtx.text) { ctxBox.checked = false; ctxBox.disabled = true; }
    if (cliOn) {
      var tl = document.createElement('p');
      tl.className = 'ask-target';
      tl.textContent = !tgt || !tgt.text.trim() ? 'Write or select some text in your note first.' : tgt.sel ? 'Works on your selected text (' + tgt.text.trim().length + ' characters).' : 'Works on this note (nothing is selected).';
      box.appendChild(tl);
    } else box.appendChild(ctxLab);

    var row = document.createElement('div');
    row.className = 'ask-row';
    var go = document.createElement('button');
    go.type = 'button';
    go.className = 'btn hot';
    go.textContent = cliOn ? 'Add answer below' : 'Ask ' + prov.name;
    row.appendChild(go);
    var goRep = null;
    if (cliOn) {
      goRep = document.createElement('button');
      goRep.type = 'button';
      goRep.className = 'btn';
      goRep.textContent = 'Replace text';
      goRep.title = 'Do what you wrote and replace the text in the note with the result';
      row.appendChild(goRep);
    }
    box.appendChild(row);

    if (prov.cli && askState.cli && askState.cli.prov === prov.id) {
      var oc = askState.cli, out = document.createElement('div');
      out.className = 'ask-out'; out.setAttribute('aria-live', 'polite');
      var body = document.createElement('div'); body.className = 'ask-out-text';
      body.textContent = oc.busy ? prov.name + ' is thinking\u2026' : (oc.applied || oc.text);
      out.appendChild(body);
      if (!oc.busy && oc.ok && oc.applied) {
        var ua = document.createElement('div'); ua.className = 'ask-actions';
        ua.appendChild(askButton('Undo', function () { var t = oc.ta; if (t && t.isConnected) { t.focus(); try { document.execCommand('undo'); } catch (e) {} hint('undone'); } askState.cli = null; buildAskPanel(); }));
        ua.appendChild(askButton('Copy answer', function () { try { navigator.clipboard.writeText(oc.text); hint('copied'); } catch (e) { legacyCopy(oc.text, function () { hint('copied'); }); } }));
        out.appendChild(ua);
      } else if (!oc.busy && oc.ok) {
        var oa = document.createElement('div'); oa.className = 'ask-actions';
        oa.appendChild(askButton('Copy', function () { try { navigator.clipboard.writeText(oc.text); hint('copied'); } catch (e) { legacyCopy(oc.text, function () { hint('copied'); }); } }));
        oa.appendChild(askButton('Add to note', function () {
          var all = segs(), ta = all[all.length - 1];
          if (!ta) return;
          insertInto(ta, ta.value.length, ta.value.length, (ta.value ? '\n\n' : '') + oc.text);
          hint('added to the note');
        }, true));
        out.appendChild(oa);
      } else if (!oc.busy && oc.browser) {
        var ob = document.createElement('div'); ob.className = 'ask-actions';
        ob.appendChild(askButton('Open ' + prov.name + ' in browser instead', function () { askState.cli = null; run(true); }));
        out.appendChild(ob);
      }
      box.appendChild(out);
    }

    var note = document.createElement('p');
    note.className = 'ask-small';
    note.textContent = cliOn ? 'Runs the ' + prov.cliName + ' on this computer and puts the answer straight into your note. Nothing opens in your browser. Ctrl+Z undoes it.' : prov.param || (prov.paste && window.likhoji && window.likhoji.askSend)
      ? 'Opens ' + prov.name + ' in your default browser and sends your question for you.'
      : 'Opens ' + prov.name + ' in your browser, then pastes and sends your question for you. Keep that window in front for a few seconds.';
    box.appendChild(note);

    // Run a quick action or your own instruction on the target text, then put the answer into the note.
    function runCli(instruction, mode) {
      var t = askTarget();
      if (!t || !t.text.trim()) { hint('write or select some text in your note first'); return; }
      askState.cli = { prov: prov.id, busy: true };
      buildAskPanel();
      var original = t.text;
      window.likhoji.askCli(prov.id, cliPrompt(instruction, original.slice(0, 20000))).then(function (r) {
        var msg;
        if (r && r.ok) {
          var ans = cleanAnswer(r.text);
          msg = { prov: prov.id, busy: false, ok: true, text: ans, ta: t.ta };
          if (!t.ta.isConnected || t.ta.value.slice(t.start, t.end) !== original) {
            msg.text = ans;
          } else if (mode === 'replace') {
            insertInto(t.ta, t.start, t.end, ans);
            msg.applied = 'Done: ' + (t.sel ? 'your selected text' : 'the note') + ' was replaced. Undo brings the old text back.';
            hint('done, text replaced (Ctrl+Z to undo)');
          } else {
            insertInto(t.ta, t.end, t.end, '\n\n' + ans);
            msg.applied = 'Done: the answer was added below ' + (t.sel ? 'your selection' : 'the note') + '. Undo removes it.';
            hint('answer added below (Ctrl+Z to undo)');
          }
        } else {
          var c = r && r.code;
          msg = { prov: prov.id, busy: false, ok: false, browser: true, text: c === 'missing' ? 'The ' + prov.cliName + ' was not found on this computer. Install it (' + prov.install + '), sign in by running: ' + prov.signin + ', or open ' + prov.name + ' in your browser instead.'
            : c === 'login' ? 'The ' + prov.cliName + ' is not signed in. Open a terminal and run: ' + prov.signin + '. Sign in there, then try again.'
            : c === 'timeout' ? prov.name + ' took too long to answer (over 3 minutes).'
            : prov.name + ' could not answer: ' + ((r && r.error) || 'unknown problem') };
        }
        askState.cli = msg;
        if (msg.applied) { closePanels(); closeToolMenu(); }
        else if (!els.askPanel.hidden && askState.prov === prov.id) buildAskPanel();
      }, function () { askState.cli = { prov: prov.id, busy: false, ok: false, browser: true, text: 'Could not reach the ' + prov.cliName + '.' }; if (!els.askPanel.hidden) buildAskPanel(); });
    }

    function run(forceBrowser) {
      if (cliOn && !forceBrowser) {   // custom instruction typed in the box
        var ins = q.value.trim();
        if (!ins) { hint('type what you want done, or pick a quick action'); q.focus(); return; }
        askState.q = ins;
        runCli(ins, 'below');
        return;
      }
      var question = q.value.trim();
      var ctx = ctxBox.checked ? screenCtx.text.slice(0, 12000) : '';
      if (!question && ctx) question = 'Summarize this and suggest improvements.';
      if (!question) { hint('type a question first'); q.focus(); return; }
      var text = askPrompt(question, ctx);
      var url = prov.url;
      var copied = false;
      if (prov.param && text.length <= ASK_URL_MAX) {
        url += '?' + prov.param + '=' + encodeURIComponent(text);
      } else {
        try { navigator.clipboard.writeText(text); copied = true; } catch (e) {}
      }
      if (prov.paste && window.likhoji && window.likhoji.askSend) {   // Claude and Gemini: the app pastes and presses Enter
        hint('opening ' + prov.name + '… keep that window in front');
        window.likhoji.askSend(prov.id, text).then(function (r) { hint(r && r.ok ? 'sent to ' + prov.name : 'copied. Press Ctrl+V in ' + prov.name + ' to paste, then Enter'); }, function () { hint('copied. Press Ctrl+V in ' + prov.name + ' to paste'); });
        closePanels();
        return;
      }
      var open = window.likhoji && window.likhoji.openExternal ? window.likhoji.openExternal(url) : Promise.resolve(window.open(url, '_blank'));
      Promise.resolve(open).then(function () {
        hint(copied ? 'copied. Press Ctrl+V in ' + prov.name + ' to paste' : 'opening ' + prov.name + ' in your browser');
      });
      closePanels();
    }
    go.addEventListener('click', function () { run(false); });
    if (goRep) goRep.addEventListener('click', function () { var ins = q.value.trim(); if (!ins) { hint('type what you want done, or pick a quick action'); q.focus(); return; } askState.q = ins; runCli(ins, 'replace'); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(false); } });
  }

  els.askBtn.addEventListener('click', function () {
    togglePanel(els.askBtn, els.askPanel);
    if (!els.askPanel.hidden) { askState.ctx = true; buildAskPanel(); var t = els.askPanel.querySelector('textarea'); if (t) t.focus(); }
  });

  // ============================================================
  // Accounts: sign-in with a username and password, two roles (Admin, User), each account has its own notes.
  // ============================================================
  var bootId = profiles.current;
  var failCount = 0;
  var lockedUntil = 0;
  // Kept in storage so closing and reopening the app does not reset the counter.
  (function () { try { var l = JSON.parse(localStorage.getItem('likhoji.lock') || '{}'); failCount = +l.fail || 0; lockedUntil = +l.until || 0; } catch (e) {} })();
  function saveLock() { try { localStorage.setItem('likhoji.lock', JSON.stringify({ fail: failCount, until: lockedUntil })); } catch (e) {} }

  function curProfile() {
    for (var i = 0; i < profiles.list.length; i++) if (profiles.list[i].id === profiles.current) return profiles.list[i];
    return profiles.list[0];
  }
  function findUser(un) {
    un = String(un || '').trim().toLowerCase();
    for (var i = 0; i < profiles.list.length; i++) if (profiles.list[i].username.toLowerCase() === un) return profiles.list[i];
    return null;
  }
  function saveProfiles() {
    try { localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles)); } catch (e) { showBanner('Could not save the accounts.'); }
  }
  function isUnlocked(id) { try { return sessionStorage.getItem(UNLOCK_KEY) === id; } catch (e) { return false; } }
  function setUnlocked(id) { try { if (id) sessionStorage.setItem(UNLOCK_KEY, id); else sessionStorage.removeItem(UNLOCK_KEY); } catch (e) {} }
  function isAdmin(p) { return p && p.role === 'admin' && !p.disabled; }
  function activeAdmins() { return profiles.list.filter(isAdmin).length; }

  // Turns a password into a scrambled value, so the password itself is never stored.
  function hashPass(pw, salt) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      var enc = new TextEncoder();
      return crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']).then(function (k) {
        return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 150000 }, k, 256);
      }).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    }
    var text = salt + ':' + pw, h = 5381;
    for (var i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
    return Promise.resolve('x' + (h >>> 0).toString(16));
  }
  function setPassword(user, pw) {
    var salt = uid() + uid();
    return hashPass(pw, salt).then(function (h) { user.salt = salt; user.pass = h; saveProfiles(); });
  }
  function checkPassword(user, pw) {
    if (!user.pass) return Promise.resolve(false);
    return hashPass(pw, user.salt).then(function (h) { return h === user.pass; });
  }

  function initialOf(p) { return (p.name.trim().charAt(0) || '?').toUpperCase(); }
  function paintAvatar(el, p) { el.textContent = initialOf(p); el.style.background = p.color; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function input(type, label, value, max) {
    var i = el('input', 'ask-time um-input');
    i.type = type;
    i.placeholder = label;
    i.setAttribute('aria-label', label);
    if (value) i.value = value;
    if (max) i.maxLength = max;
    i.autocomplete = 'off';
    i.spellcheck = false;
    return i;
  }
  function validUsername(u) { return /^[a-z0-9._-]{3,20}$/i.test(u); }
  function pwProblem(a, b) {
    if (a.length < 6) return 'Use at least 6 characters.';
    if (b != null && a !== b) return 'The two passwords differ.';
    return '';
  }
  function fmtDate(t) { return t ? new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : 'never'; }

  // ---- the sign-in / set-up screen ----
  function showLogin() {
    var needsSetup = !profiles.list.some(function (p) { return p.pass; });
    var wrap = el('div', 'lockscreen');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    var card = el('div', 'lock-card');
    wrap.appendChild(card);
    document.body.appendChild(wrap);
    document.body.classList.add('locked');

    // The real Boo perches on the card and plays his own random scenes, just like inside the app.
    var BOO_SCENES = ['bboo', 'bthink', 'btypo', 'bsend', 'blight', 'bmoths', 'bswing', 'bjam', 'bhood', 'bmoonwalk', 'borbpulse', 'bsplit', 'bding', 'bdoze', 'bwish', 'bsleepwalk', 'bnap', 'bgym', 'bremind', 'bhello'];
    var booEl = null, booTimer = 0, booLast = '', booGreeted = false;
    function booPlay(name) {
      if (!booEl || !booEl.isConnected) return;
      BOO_SCENES.forEach(function (n) { booEl.classList.remove('do-' + n); });
      void booEl.offsetWidth;
      booEl.classList.add('do-' + name);
      booLast = name;
      var ms = name === 'bhello' ? 4200 : 3000;
      setTimeout(function () { if (booEl) booEl.classList.remove('do-' + name); }, ms + 1600);
    }
    function booLoop() {
      clearTimeout(booTimer);
      booTimer = setTimeout(function () {
        if (!wrap.isConnected) return;
        if (!document.hidden && !document.body.classList.contains('a11y-motion') && !card.classList.contains('shy')) {
          var opts = BOO_SCENES.filter(function (n) { return n !== booLast && n !== 'bhello'; });
          booPlay(opts[Math.floor(Math.random() * opts.length)]);
        }
        booLoop();
      }, 4200 + Math.random() * 3800);
    }
    function decorate() {
      var perch = el('div', 'lock-boo cast is-boo');
      perch.setAttribute('aria-hidden', 'true');
      if (window.Cast && Cast.build && Cast.build.boo) perch.innerHTML = Cast.build.boo() + (Cast.fx ? Cast.fx('boo') : '');
      var POS_KEY = 'likhoji.loginMascot.v1';
      var pos = { x: 0, y: 0 }, moved = false;
      try { var sv = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); if (sv && isFinite(sv.x) && isFinite(sv.y)) pos = { x: +sv.x, y: +sv.y }; } catch (e) {}
      function place() { perch.style.translate = pos.x + 'px ' + pos.y + 'px'; }
      // Keep the whole mascot on screen.
      function keepOnScreen() {
        var r = perch.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight, dx = 0, dy = 0;
        if (r.left < 4) dx = 4 - r.left; else if (r.right > vw - 4) dx = vw - 4 - r.right;
        if (r.top < 4) dy = 4 - r.top; else if (r.bottom > vh - 4) dy = vh - 4 - r.bottom;
        if (dx || dy) { pos.x += dx; pos.y += dy; place(); }
      }
      function savePos() { try { if (pos.x || pos.y) localStorage.setItem(POS_KEY, JSON.stringify(pos)); else localStorage.removeItem(POS_KEY); } catch (e) {} }
      place();
      requestAnimationFrame(keepOnScreen);
      window.addEventListener('resize', function () { if (perch.isConnected) keepOnScreen(); });
      // Let go and Boo falls to the bottom of the window, bounces, then hops back up to his perch on the card.
      var fallId = 0;
      function dropBoo() {
        var my = ++fallId, still = document.body.classList.contains('a11y-motion');
        perch.style.transition = '';
        var r0 = perch.getBoundingClientRect(), maxY = pos.y + (window.innerHeight - 4 - r0.bottom), vy = 0, n = 0, last = performance.now();
        function squash(k) { if (!still) perch.animate([{ scale: '1 1' }, { scale: (1 + k) + ' ' + (1 - k) }, { scale: '1 1' }], { duration: 260, easing: 'ease-out' }); }
        function back() {
          if (my !== fallId || !perch.isConnected) return;
          perch.style.transition = 'translate .8s cubic-bezier(.3,1.3,.5,1)';
          pos = { x: 0, y: 0 }; place(); savePos();
          setTimeout(function () { if (my === fallId) perch.style.transition = ''; }, 900);
        }
        if (still || pos.y >= maxY) { if (still) pos.y = maxY; place(); setTimeout(back, 700); return; }
        perch.classList.add('is-fall');
        (function frame(now) {
          if (my !== fallId || !perch.isConnected) return;
          var dt = Math.min(0.034, (now - last) / 1000); last = now;
          vy += 2600 * dt; pos.y += vy * dt;
          if (pos.y >= maxY) {
            pos.y = maxY;
            if (Math.abs(vy) > 420 && n < 2) { squash(0.14); vy = -vy * 0.32; n++; }
            else { place(); squash(0.2); perch.classList.remove('is-fall'); booPlay('bboo'); setTimeout(back, 1300); return; }
          }
          place(); requestAnimationFrame(frame);
        })(last);
      }
      // Grab Boo with the mouse (or a finger) and put him anywhere on the page. He starts on the card, where he always sat.
      perch.style.touchAction = 'none';
      perch.title = 'Drag me anywhere. Double-click to put me back.';
      perch.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        fallId++; perch.style.transition = ''; perch.classList.remove('is-fall');
        var sx = e.clientX, sy = e.clientY, ox = pos.x, oy = pos.y;
        moved = false;
        try { perch.setPointerCapture(e.pointerId); } catch (x) {}
        function mv(ev) {
          if (!moved && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 5) return;
          if (!moved) { moved = true; perch.classList.add('is-drag'); }
          pos.x = ox + ev.clientX - sx; pos.y = oy + ev.clientY - sy;
          place(); keepOnScreen();
        }
        function up() {
          perch.removeEventListener('pointermove', mv);
          perch.removeEventListener('pointerup', up);
          perch.removeEventListener('pointercancel', up);
          perch.classList.remove('is-drag');
          if (moved) dropBoo();
          setTimeout(function () { moved = false; }, 0);
        }
        perch.addEventListener('pointermove', mv);
        perch.addEventListener('pointerup', up);
        perch.addEventListener('pointercancel', up);
        e.preventDefault();
      });
      perch.addEventListener('dblclick', function () { pos = { x: 0, y: 0 }; place(); savePos(); });
      perch.addEventListener('click', function () { if (moved) return; booPlay('bboo'); perch.classList.remove('is-hot'); void perch.offsetWidth; perch.classList.add('is-hot'); setTimeout(function () { perch.classList.remove('is-hot'); }, 1200); });
      var hi = el('span', 'lock-hi', 'Hi, I\u2019m Boo!'); perch.appendChild(hi);
      card.appendChild(perch);
      booEl = perch;
      setTimeout(function () { booPlay(booGreeted ? 'bboo' : 'bhello'); booGreeted = true; }, 600);
      booLoop();
    }
    // Run after a screen's fields are in place: eye toggles on passwords, and a shake when an error appears.
    function finish() {
      var pws = card.querySelectorAll('input[type="password"]');
      Array.prototype.forEach.call(pws, function (f) {
        var field = el('div', 'lock-field');
        f.parentNode.insertBefore(field, f);
        field.appendChild(f);
        var eye = el('button', 'lock-eye'); eye.type = 'button';
        eye.setAttribute('aria-label', 'Show password'); eye.setAttribute('aria-pressed', 'false');
        eye.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
        eye.addEventListener('click', function () {
          var show = f.type === 'password';
          f.type = show ? 'text' : 'password';
          eye.setAttribute('aria-pressed', String(show));
          eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
          eye.classList.toggle('on', show);
          card.classList.toggle('peeking', show);
        });
        field.appendChild(eye);
        f.addEventListener('focus', function () { card.classList.add('shy'); booPlay('bhood'); });
        f.addEventListener('blur', function () { card.classList.remove('shy'); });
      });
      var m = card.querySelector('.lock-msg');
      if (m && window.MutationObserver) {
        new MutationObserver(function () {
          if (!m.textContent) return;
          card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
        }).observe(m, { childList: true, characterData: true, subtree: true });
      }
    }

    function done(u) {
      setUnlocked(u.id);
      u.last = Date.now();
      profiles.current = u.id;
      try { localStorage.setItem('likhoji.lastUser', u.username); } catch (e) {}
      saveProfiles();
      if (u.id !== bootId) { location.reload(); return; }
      wrap.remove();
      document.body.classList.remove('locked');
      renderUser();
      els.text.focus();
    }

    function setupScreen() {
      card.textContent = '';
      var me = profiles.list[0];
      decorate();
      card.appendChild(el('h2', null, 'Welcome to Peekaboo'));
      card.appendChild(el('p', 'lock-sub', 'Create the owner account. You will be the Admin and can add other people later.'));
      var nm = input('text', 'Your name', me.name, 24);
      var un = input('text', 'Username (letters and numbers)', me.username, 20);
      var p1 = input('password', 'Password (6 or more characters)');
      var p2 = input('password', 'Type the password again');
      var msg = el('p', 'lock-msg'); msg.setAttribute('role', 'alert');
      var go = el('button', 'btn hot', 'Create account'); go.type = 'button';
      go.addEventListener('click', function () {
        var name = nm.value.trim().replace(/\s+/g, ' ').slice(0, 24);
        if (!name) { msg.textContent = 'Type your name.'; nm.focus(); return; }
        if (!validUsername(un.value.trim())) { msg.textContent = 'Username: 3 to 20 letters, numbers, dot, dash or underscore.'; un.focus(); return; }
        var other = findUser(un.value);
        if (other && other !== me) { msg.textContent = 'That username is taken.'; un.focus(); return; }
        var pr = pwProblem(p1.value, p2.value);
        if (pr) { msg.textContent = pr; p1.focus(); return; }
        me.name = name; me.username = un.value.trim(); me.role = 'admin'; me.disabled = false;
        setPassword(me, p1.value).then(function () { done(me); });
      });
      [nm, un, p1, p2].forEach(function (f) { card.appendChild(f); f.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); go.click(); } }); });
      card.appendChild(go); card.appendChild(msg);
      finish();
      nm.focus();
    }

    function choosePasswordScreen(u) {
      card.textContent = '';
      decorate();
      var av = el('span', 'avatar big'); paintAvatar(av, u); card.appendChild(av);
      card.appendChild(el('h2', null, u.name));
      card.appendChild(el('p', 'lock-sub', 'Choose a password for @' + u.username + ' to start using this account.'));
      var p1 = input('password', 'New password (6 or more characters)');
      var p2 = input('password', 'Type it again');
      var msg = el('p', 'lock-msg'); msg.setAttribute('role', 'alert');
      var go = el('button', 'btn hot', 'Save and sign in'); go.type = 'button';
      go.addEventListener('click', function () {
        var pr = pwProblem(p1.value, p2.value);
        if (pr) { msg.textContent = pr; p1.focus(); return; }
        setPassword(u, p1.value).then(function () { done(u); });
      });
      [p1, p2].forEach(function (f) { card.appendChild(f); f.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); go.click(); } }); });
      card.appendChild(go); card.appendChild(msg);
      finish();
      p1.focus();
    }

    function loginScreen() {
      card.textContent = '';
      decorate();
      card.appendChild(el('h2', null, 'Sign in to Peekaboo'));
      card.appendChild(el('p', 'lock-sub lock-hello', 'Sign in to open your notes.'));
      var last = ''; try { last = localStorage.getItem('likhoji.lastUser') || ''; } catch (e) {}
      var un = input('text', 'Username', last, 20);
      var pw = input('password', 'Password');
      var msg = el('p', 'lock-msg'); msg.setAttribute('role', 'alert');
      var go = el('button', 'btn hot', 'Sign in'); go.type = 'button';
      go.addEventListener('click', function () {
        var wait = Math.ceil((lockedUntil - Date.now()) / 1000);
        if (wait > 0) { msg.textContent = 'Too many tries. Wait ' + wait + ' seconds.'; return; }
        var u = findUser(un.value);
        var bad = function () {
          failCount++;
          if (failCount >= 5) { failCount = 0; lockedUntil = Date.now() + 30000; msg.textContent = 'Too many tries. Wait 30 seconds.'; }
          else msg.textContent = 'Wrong username or password.';
          saveLock();
          pw.value = ''; pw.focus();
        };
        if (!u) { bad(); return; }
        if (u.disabled) { msg.textContent = 'This account is turned off. Ask an Admin.'; return; }
        if (!u.pass) { choosePasswordScreen(u); return; }
        checkPassword(u, pw.value).then(function (ok) { if (ok) { failCount = 0; lockedUntil = 0; saveLock(); done(u); } else bad(); });
      });
      [un, pw].forEach(function (f) { card.appendChild(f); f.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); go.click(); } }); });
      card.appendChild(go); card.appendChild(msg);
      card.appendChild(el('p', 'lock-sub', 'Forgot your password? Ask an Admin to reset it from Manage users.'));
      finish();
      (last ? pw : un).focus();
    }

    if (needsSetup) setupScreen(); else loginScreen();
  }

  // ---- splash: plays every time the app opens, before the sign-in card (or the notes) ----
  function showSplash() {
    var sp = el('div', 'boo-splash');
    sp.setAttribute('aria-hidden', 'true');
    var stage = el('div', 'bs-stage');
    stage.appendChild(el('div', 'bs-glow'));
    var sb = el('div', 'bs-boo cast is-boo');
    if (window.Cast && Cast.build && Cast.build.boo) sb.innerHTML = Cast.build.boo() + (Cast.fx ? Cast.fx('boo') : '');
    stage.appendChild(sb);
    stage.appendChild(el('div', 'bs-shadow'));
    var ttl = el('div', 'bs-title');
    'Peekaboo'.split('').forEach(function (ch, i) { var c = el('span', null, ch); c.style.animationDelay = (1.3 + i * 0.07) + 's'; ttl.appendChild(c); });
    stage.appendChild(ttl);
    stage.appendChild(el('p', 'bs-tag', 'Your notes, safe with Boo.'));
    [[-110, 40, 1.4], [120, 20, 1.9], [-70, 150, 2.3], [95, 120, 1.7], [0, -10, 2.1]].forEach(function (c) {
      var k = el('span', 'bs-spark'); k.style.left = 'calc(50% + ' + c[0] + 'px)'; k.style.top = c[1] + 'px'; k.style.animationDelay = c[2] + 's'; stage.appendChild(k);
    });
    sp.appendChild(stage);
    sp.appendChild(el('div', 'bs-skip', 'Click to skip'));
    document.body.appendChild(sp);
    var ended = false;
    function endSplash() {
      if (ended) return; ended = true;
      document.removeEventListener('keydown', onKey, true);
      sp.classList.add('out');
      setTimeout(function () {
        sp.remove();
        var f = document.querySelector('.lock-card input') || els.text;
        if (f) f.focus();
      }, 750);
    }
    function onKey(ev) { if (ev.key === 'Escape' || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); endSplash(); } }
    sp.addEventListener('click', endSplash);
    document.addEventListener('keydown', onKey, true);
    setTimeout(endSplash, document.body.classList.contains('a11y-motion') ? 400 : 3900);
  }

  function gate() {
    var me = curProfile();
    if (me.disabled || !me.pass || !isUnlocked(me.id)) showLogin();
    showSplash();
  }

  function signOut() {
    closePanels();
    saveNow();
    setUnlocked('');
    location.reload();
  }

  // ---- header menu ----
  function renderUser() {
    var me = curProfile();
    paintAvatar(els.userDot, me);
    els.userName.textContent = me.name;
    els.userPanel.textContent = '';
    var head = el('div', 'user-card');
    var av = el('span', 'avatar big'); paintAvatar(av, me);
    head.appendChild(av);
    head.appendChild(el('strong', null, me.name));
    head.appendChild(el('span', 'user-sub', '@' + me.username + ' \u00b7 ' + (me.role === 'admin' ? 'Admin' : 'User')));
    els.userPanel.appendChild(head);
    els.userPanel.appendChild(el('div', 'user-sep'));
    var acts = [['Edit my name', editName], ['Change my password', changeOwnPassword]];
    if (isAdmin(me)) acts.push(['Manage users', openManage]);
    acts.push(['Sign out', signOut]);
    acts.forEach(function (a) {
      var b = el('button', 'menu-item', a[0]);
      b.type = 'button';
      b.addEventListener('click', function () { closePanels(); a[1](); });
      els.userPanel.appendChild(b);
    });
  }

  function simpleForm(title, fields, goLabel, onGo) {
    var box = el('div');
    var msg = el('p', 'lock-msg'); msg.setAttribute('role', 'alert');
    fields.forEach(function (f) { box.appendChild(f); });
    var go = askButton(goLabel, function () { onGo(msg); }, true);
    fields.forEach(function (f) { f.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); go.click(); } }); });
    box.appendChild(msg);
    showAsk(title, box, [go, askButton('Cancel', hideAsk)], 0);
    fields[0].focus();
  }

  function editName() {
    var me = curProfile();
    var f = input('text', 'Your name', me.name, 24);
    simpleForm('Change your name', [f], 'Save', function (msg) {
      var name = f.value.trim().replace(/\s+/g, ' ').slice(0, 24);
      if (!name) { msg.textContent = 'Type a name.'; return; }
      me.name = name; saveProfiles(); hideAsk(); renderUser();
    });
  }

  function changeOwnPassword() {
    var me = curProfile();
    var cur = input('password', 'Current password');
    var n1 = input('password', 'New password (6 or more characters)');
    var n2 = input('password', 'Type the new one again');
    simpleForm('Change your password', [cur, n1, n2], 'Save password', function (msg) {
      var pr = pwProblem(n1.value, n2.value);
      if (pr) { msg.textContent = pr; n1.focus(); return; }
      checkPassword(me, cur.value).then(function (ok) {
        if (!ok) { msg.textContent = 'Your current password is not right.'; cur.focus(); return; }
        setPassword(me, n1.value).then(function () { hideAsk(); hint('password changed'); });
      });
    });
  }

  // ---- Admin: the Manage users window ----
  function openManage() {
    var me = curProfile();
    if (!isAdmin(me)) return;
    var wrap = el('div', 'um-overlay');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Manage users');
    var card = el('div', 'um-card');
    wrap.appendChild(card);
    document.body.appendChild(wrap);
    var openRow = null;       // id of the row that has an inline form open
    var status = '';

    function close() { wrap.remove(); document.removeEventListener('keydown', onKey, true); renderUser(); }
    function onKey(ev) { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } }
    document.addEventListener('keydown', onKey, true);
    wrap.addEventListener('mousedown', function (ev) { if (ev.target === wrap) close(); });

    function flash(m) { status = m; draw(); }

    function draw() {
      card.textContent = '';
      var top = el('div', 'um-top');
      top.appendChild(el('h2', null, 'Manage users'));
      var x = el('button', 'chip icon', '\u2715'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', close);
      top.appendChild(x);
      card.appendChild(top);
      card.appendChild(el('p', 'um-note', 'Each person signs in with their own username and password and has their own notes. Admins can add, turn off and remove people.'));
      var live = el('p', 'um-status', status); live.setAttribute('role', 'status'); card.appendChild(live);

      var list = el('div', 'um-list');
      profiles.list.forEach(function (u) {
        var row = el('div', 'um-row' + (u.disabled ? ' off' : ''));
        var av = el('span', 'avatar'); paintAvatar(av, u); row.appendChild(av);
        var who = el('div', 'um-who');
        who.appendChild(el('strong', null, u.name + (u.id === me.id ? ' (you)' : '')));
        who.appendChild(el('span', 'um-sub', '@' + u.username + ' \u00b7 ' + (u.pass ? 'last in ' + fmtDate(u.last) : 'no password yet') + (u.disabled ? ' \u00b7 turned off' : '')));
        row.appendChild(who);

        var role = el('select', 'um-role'); role.setAttribute('aria-label', 'Role of ' + u.name);
        [['admin', 'Admin'], ['user', 'User']].forEach(function (r) { var o = el('option', null, r[1]); o.value = r[0]; if (u.role === r[0]) o.selected = true; role.appendChild(o); });
        role.addEventListener('change', function () {
          if (u.role === 'admin' && role.value !== 'admin' && isAdmin(u) && activeAdmins() < 2) { role.value = 'admin'; flash('There must be at least one active Admin.'); return; }
          u.role = role.value; saveProfiles(); flash(u.name + ' is now ' + (u.role === 'admin' ? 'an Admin.' : 'a User.'));
        });
        row.appendChild(role);

        var acts = el('div', 'um-acts');
        var reset = el('button', 'chip', 'Reset password'); reset.type = 'button';
        reset.addEventListener('click', function () { openRow = openRow === u.id + ':pw' ? null : u.id + ':pw'; draw(); });
        acts.appendChild(reset);
        if (u.id !== me.id) {
          var off = el('button', 'chip', u.disabled ? 'Turn on' : 'Turn off'); off.type = 'button';
          off.addEventListener('click', function () {
            if (!u.disabled && isAdmin(u) && activeAdmins() < 2) { flash('There must be at least one active Admin.'); return; }
            u.disabled = !u.disabled; saveProfiles(); flash(u.name + (u.disabled ? ' is turned off.' : ' is turned on.'));
          });
          acts.appendChild(off);
          var del = el('button', 'chip danger', 'Delete'); del.type = 'button';
          del.addEventListener('click', function () { openRow = openRow === u.id + ':del' ? null : u.id + ':del'; draw(); });
          acts.appendChild(del);
        }
        row.appendChild(acts);
        list.appendChild(row);

        if (openRow === u.id + ':pw') {
          var f = el('div', 'um-inline');
          var p1 = input('password', 'New password for ' + u.name + ' (6 or more)');
          var m = el('span', 'um-msg');
          var ok = el('button', 'chip', 'Save'); ok.type = 'button';
          ok.addEventListener('click', function () {
            var pr = pwProblem(p1.value, null);
            if (pr) { m.textContent = pr; p1.focus(); return; }
            setPassword(u, p1.value).then(function () { openRow = null; flash('Password for ' + u.name + ' was reset. Tell them the new one.'); });
          });
          p1.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); ok.click(); } });
          f.appendChild(p1); f.appendChild(ok); f.appendChild(m);
          list.appendChild(f);
        }
        if (openRow === u.id + ':del') {
          var f2 = el('div', 'um-inline');
          f2.appendChild(el('span', 'um-msg', 'Delete ' + u.name + ' and all of their notes? This cannot be undone.'));
          var yes = el('button', 'chip danger', 'Yes, delete'); yes.type = 'button';
          yes.addEventListener('click', function () {
            if (isAdmin(u) && activeAdmins() < 2) { openRow = null; flash('There must be at least one active Admin.'); return; }
            try {
              ['notepad.v1', 'notepad.reminders.v1'].forEach(function (k) { localStorage.removeItem(k + profSuffix(u.id)); });
              localStorage.removeItem('notepad.v1' + profSuffix(u.id) + '.corrupt');
            } catch (e) {}
            profiles.list = profiles.list.filter(function (p) { return p.id !== u.id; });
            saveProfiles(); openRow = null; flash(u.name + ' was deleted.');
          });
          var no = el('button', 'chip', 'Keep'); no.type = 'button';
          no.addEventListener('click', function () { openRow = null; draw(); });
          f2.appendChild(yes); f2.appendChild(no);
          list.appendChild(f2);
        }
      });
      card.appendChild(list);

      var add = el('div', 'um-add');
      add.appendChild(el('h3', null, 'Add a person'));
      var nm = input('text', 'Name', '', 24);
      var un = input('text', 'Username', '', 20);
      var pw = input('password', 'Starting password (6 or more)');
      var rl = el('select', 'um-role'); rl.setAttribute('aria-label', 'Role');
      [['user', 'User'], ['admin', 'Admin']].forEach(function (r) { var o = el('option', null, r[1]); o.value = r[0]; rl.appendChild(o); });
      var msg = el('p', 'lock-msg'); msg.setAttribute('role', 'alert');
      var go = el('button', 'btn hot', 'Add person'); go.type = 'button';
      go.addEventListener('click', function () {
        var name = nm.value.trim().replace(/\s+/g, ' ').slice(0, 24);
        if (!name) { msg.textContent = 'Type a name.'; nm.focus(); return; }
        if (!validUsername(un.value.trim())) { msg.textContent = 'Username: 3 to 20 letters, numbers, dot, dash or underscore.'; un.focus(); return; }
        if (findUser(un.value)) { msg.textContent = 'That username is taken.'; un.focus(); return; }
        var pr = pwProblem(pw.value, null);
        if (pr) { msg.textContent = pr; pw.focus(); return; }
        var np = { id: uid(), name: name, username: un.value.trim(), role: rl.value, color: PALETTE[profiles.list.length % PALETTE.length].hex, salt: '', pass: '', disabled: false, created: Date.now() };
        profiles.list.push(np);
        setPassword(np, pw.value).then(function () { flash(name + ' was added. They sign in with @' + np.username + '.'); });
      });
      var line = el('div', 'um-addrow');
      [nm, un, pw, rl, go].forEach(function (f) { line.appendChild(f); });
      add.appendChild(line); add.appendChild(msg);
      card.appendChild(add);
    }
    draw();
  }

  // ============================================================
  // Search-box commands
  // ============================================================
  function runCommand(input) {
    var parts = input.slice(1).trim().split(/\s+/);
    var cmd = (parts[0] || '').toLowerCase();
    var arg = parts.slice(1).join(' ').toLowerCase();
    if (cmd === 'new') newNote();
    else if (cmd === 'pin') togglePin();
    else if (cmd === 'del' || cmd === 'delete' || cmd === 'rm') deleteNote();
    else if (cmd === 'dl' || cmd === 'save' || cmd === 'download') downloadNote();
    else if (cmd === 'copy') copyText();
    else if (cmd === 'sketch' || cmd === 'draw') toggleSketch();
    else if (cmd === 'mic' || cmd === 'dictate') toggleMic();
    else if (cmd === 'find' || cmd === 'replace') findReplace();
    else if (cmd === 'split' || cmd === 'panes') { var pn = parseInt(arg, 10); setPaneCount(pn >= 1 && pn <= 4 ? pn : (panes.ids.length < 2 ? 2 : 1)); }
    else if (cmd === 'graph') openGraph();
    else if (cmd === 'nlink' || cmd === 'notelink') openNlink(null);
    else if (cmd === 'closetab') closeTab(activeId);
    else if (cmd === 'emoji') els.emojiBtn.click();
    else if (cmd === 'focus') setFocusMode(!document.body.classList.contains('zen'));
    else if (cmd === 'bullet' || cmd === 'bullets') applyList('bullet');
    else if (cmd === 'check' || cmd === 'checkbox' || cmd === 'todo') applyList('check');
    else if (cmd === 'number' || cmd === 'numbered' || cmd === 'num') applyNumbered();
    else if (cmd === 'done' || cmd === 'tick' || cmd === 'strike') applyDone();
    else if (cmd === 'theme') {
      var t = THEMES.filter(function (x) { return x.id === arg || x.name.toLowerCase() === arg; })[0];
      if (t) applyTheme(t.id, mode);
      else hint('themes: ' + THEMES.map(function (x) { return x.id; }).join(', '));
    }
    else if (cmd === 'web' || cmd === 'spidy' || cmd === 'thwip') { if (window.Weather) window.Weather.webStorm(); }
    else if (cmd === 'rain' || cmd === 'monsoon') applyTheme('rainy', mode);
    else if (cmd === 'settings' || cmd === 'prefs') openSettings();
    else if (cmd === 'import') els.importFile.click();
    else if (cmd === 'indent') indentSelection(1);
    else if (cmd === 'outdent') indentSelection(-1);
    else if (cmd === 'h' || cmd === 'heading') cycleHeading();
    else if (cmd === 'underline' || cmd === 'u') toggleWrap('++', 'underlined');
    else if (cmd === 'csv') { if (/^(dl|save|download)$/.test(arg)) csvDownload(); else csvConvert(); }
    else if (cmd === 'csvdl') csvDownload();
    else if (cmd === 'layout') { setLayout(arg === 'dock' ? 'dock' : arg === 'side' || arg === 'sidebar' ? 'side' : (layoutPref === 'dock' ? 'side' : 'dock')); }
    else if (cmd === 'fold' || cmd === 'collapse') { if (arg === 'groups' || arg === 'projects') setAllGroupsCollapsed(true); else if (arg === 'all') foldAll(); else foldToggle(); }
    else if (cmd === 'unfold' || cmd === 'expand') { if (arg === 'groups' || arg === 'projects') setAllGroupsCollapsed(false); else unfoldAll(); }
    else if (cmd === 'preview' || cmd === 'read') setPreview(!previewing);
    else if (cmd === 'link') insertLink();
    else if (cmd === 'image' || cmd === 'img') els.imageFile.click();
    else if (cmd === 'group') {
      var gname = cleanGroupName(parts.slice(1).join(' '));
      if (!gname) hint('type :group Name, or :group none');
      else setGroup(gname.toLowerCase() === 'none' ? '' : gname);
    } else if (cmd === 'help' || cmd === '?' || cmd === '') {
      openHelp();
    } else {
      hint('unknown command :' + cmd + ' (type :help to see them all)');
    }
  }

  // The :help window: every search-box command, grouped. Click a command to run it.
  var HELP_GROUPS = [
    ['Notes', [
      [':new', 'Start a new note'],
      [':pin', 'Pin or unpin this note'],
      [':del', 'Delete this note', 'del'],
      [':copy', 'Copy the note text'],
      [':dl', 'Download this note', 'dl'],
      [':group Name', 'Put the note in a group. :group none removes it', null],
      [':import', 'Import notes, Word, text, code or a backup']
    ]],
    ['Writing', [
      [':bullet', 'Turn the line into a bullet'],
      [':check', 'Turn the line into a checkbox'],
      [':number', 'Turn the lines into a numbered list'],
      [':done', 'Mark the points as done (struck through)'],
      [':indent / :outdent', 'Indent or outdent the line', 'indent'],
      [':h', 'Make a heading (press again for a smaller one)'],
      [':underline', 'Underline the selected text (Ctrl+U)', 'underline'],
      [':preview', 'Show the formatted note (tables, underline, collapsible lists). Run again to edit'],
      [':fold', 'Collapse the indented lines under this line (press again to open)', 'fold'],
      [':fold all / :unfold', 'Collapse or open every indented block in the note', 'foldall'],
      [':layout', 'Switch between the sidebar layout and the bottom-dock layout', null],
      [':fold groups / :unfold groups', 'Collapse or open every project in the note list', null],
      [':csv dl', 'Download the selected table, or every table in the note, as .csv', 'csvdl'],
      [':csv', 'Turn selected CSV lines into a table, or a table back into CSV'],
      [':link', 'Add a link'],
      [':image', 'Add a picture from a file'],
      [':emoji', 'Open the emoji picker'],
      [':find', 'Find and replace in this note'],
      [':mic', 'Dictate into the note']
    ]],
    ['View', [
      [':sketch', 'Show or hide the sketch pad'],
      [':split', 'Show two notes side by side (:split 3 or :split 4 for more panes)'],
      [':graph', 'See how your notes link to each other'],
      [':nlink', 'Link to another note: [[Note title]]'],
      [':focus', 'Focus mode, only the note'],
      [':theme name', 'Change the colours, for example :theme ocean', null],
      [':settings', 'Open settings']
    ]]
  ];
  function openHelp() {
    if (document.querySelector('.um-overlay.help')) return;
    var opener = document.activeElement;
    var wrap = el('div', 'um-overlay help');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Commands');
    var card = el('div', 'um-card help-card');
    wrap.appendChild(card);
    function close() {
      wrap.remove();
      document.removeEventListener('keydown', onKey, true);
      if (opener && opener.focus) opener.focus();
    }
    function onKey(ev) { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } }
    document.addEventListener('keydown', onKey, true);
    wrap.addEventListener('mousedown', function (ev) { if (ev.target === wrap) close(); });

    var top = el('div', 'um-top');
    top.appendChild(el('h2', null, 'Commands'));
    var x = el('button', 'chip icon', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', close);
    top.appendChild(x);
    card.appendChild(top);
    var note = el('p', 'um-note');
    note.appendChild(document.createTextNode('Type a command in the search box and press Enter. Click one here to run it. Theme names: '));
    note.appendChild(el('span', 'help-themes', THEMES.map(function (t) { return t.id; }).join(', ')));
    note.appendChild(document.createTextNode('.'));
    card.appendChild(note);

    HELP_GROUPS.forEach(function (g) {
      card.appendChild(el('h3', 'help-h', g[0]));
      var list = el('div', 'help-list');
      g[1].forEach(function (c) {
        var row = el('div', 'help-row');
        var runnable = c[2] !== null;
        var name = c[0];
        if (runnable) {
          var b = el('button', 'help-cmd', name); b.type = 'button';
          b.addEventListener('click', function () {
            close();
            runCommand(':' + (c[2] || name.slice(1)).split(' ')[0]);
          });
          row.appendChild(b);
        } else {
          row.appendChild(el('code', 'help-cmd static', name));
        }
        row.appendChild(el('span', 'help-desc', c[1]));
        list.appendChild(row);
      });
      card.appendChild(list);
    });
    card.appendChild(el('p', 'um-note', 'Shortcuts such as Ctrl+K and Ctrl+, are listed in Settings, under Keyboard.'));
    document.body.appendChild(wrap);
    x.focus();
  }

  // ============================================================
  // Emoji, the @ menu (reminders, dates, times), split screen, autosave
  // ============================================================
  var EMOJI_CATS = [
    ['\ud83d\ude00', 'Faces', [['\ud83d\ude00', 'grin'], ['\ud83d\ude02', 'joy laugh'], ['\ud83d\ude42', 'smile'], ['\ud83d\ude0a', 'blush happy'], ['\ud83d\ude0d', 'heart_eyes love'], ['\ud83d\ude0e', 'cool sunglasses'], ['\ud83e\udd14', 'thinking hmm'], ['\ud83d\ude05', 'sweat_smile'], ['\ud83d\ude22', 'cry sad'], ['\ud83d\ude2d', 'sob'], ['\ud83d\ude21', 'angry mad'], ['\ud83d\ude34', 'sleep tired'], ['\ud83e\udd73', 'party_face celebrate'], ['\ud83e\udd17', 'hug'], ['\ud83d\ude09', 'wink'], ['\ud83d\ude44', 'eyeroll'], ['\ud83d\ude2c', 'grimace'], ['\ud83e\udd2f', 'mindblown'], ['\ud83d\ude31', 'scream shock'], ['\ud83e\udd7a', 'pleading'], ['\ud83d\ude07', 'angel'], ['\ud83e\udd29', 'starstruck'], ['\ud83d\ude0b', 'yum'], ['\ud83e\udd12', 'sick']]],
    ['\ud83d\udc4d', 'Hands', [['\ud83d\udc4d', 'thumbsup like yes'], ['\ud83d\udc4e', 'thumbsdown no'], ['\ud83d\udc4f', 'clap'], ['\ud83d\ude4f', 'pray thanks please'], ['\ud83d\udc4b', 'wave hello'], ['\ud83d\udcaa', 'muscle strong'], ['\ud83e\udd1d', 'handshake deal'], ['\u270c\ufe0f', 'peace victory'], ['\ud83d\udc4c', 'ok'], ['\ud83d\ude4c', 'raised_hands'], ['\u270d\ufe0f', 'writing'], ['\ud83d\udc40', 'eyes look'], ['\ud83e\udd1e', 'fingers_crossed luck'], ['\ud83d\udc49', 'point_right']]],
    ['\u2764\ufe0f', 'Symbols', [['\u2764\ufe0f', 'heart love'], ['\ud83d\udc94', 'broken_heart'], ['\u2728', 'sparkles'], ['\u2b50', 'star'], ['\ud83d\udd25', 'fire hot'], ['\ud83d\udcaf', '100'], ['\u2705', 'check done tick'], ['\u274c', 'x cross'], ['\u26a0\ufe0f', 'warning'], ['\u2757', 'exclamation'], ['\u2753', 'question'], ['\ud83d\udca1', 'bulb idea'], ['\ud83c\udfaf', 'target goal'], ['\ud83d\ude80', 'rocket launch'], ['\ud83c\udf89', 'tada party'], ['\ud83c\udf81', 'gift'], ['\ud83d\udcac', 'speech chat'], ['\ud83d\udca4', 'zzz'], ['\u27a1\ufe0f', 'arrow_right'], ['\ud83d\udd01', 'repeat']]],
    ['\ud83d\udcc5', 'Work', [['\u23f0', 'alarm clock'], ['\ud83d\udcc5', 'calendar date'], ['\ud83d\udccc', 'pushpin pin'], ['\ud83d\udcce', 'paperclip'], ['\ud83d\udcdd', 'memo note'], ['\ud83d\udcda', 'books'], ['\ud83d\udcbb', 'laptop computer'], ['\ud83d\udcde', 'phone call'], ['\u2709\ufe0f', 'mail email'], ['\ud83d\udd14', 'bell'], ['\ud83d\udd12', 'lock'], ['\ud83d\udd11', 'key'], ['\ud83d\udcb0', 'money'], ['\ud83d\udcc8', 'chart growth'], ['\ud83c\udfc6', 'trophy win'], ['\u2615', 'coffee'], ['\ud83d\uded2', 'cart shopping'], ['\ud83e\uddfe', 'receipt'], ['\ud83d\udcf7', 'camera'], ['\ud83c\udfb5', 'music']]],
    ['\ud83c\udf1e', 'Nature & food', [['\ud83c\udf1e', 'sun'], ['\ud83c\udf19', 'moon'], ['\ud83c\udf08', 'rainbow'], ['\ud83c\udf38', 'blossom flower'], ['\ud83c\udf33', 'tree'], ['\ud83d\udc36', 'dog'], ['\ud83d\udc31', 'cat'], ['\ud83e\udd8b', 'butterfly'], ['\ud83c\udf4e', 'apple'], ['\ud83c\udf55', 'pizza'], ['\ud83c\udf82', 'cake birthday'], ['\ud83c\udf54', 'burger'], ['\ud83c\udf7f', 'popcorn'], ['\ud83c\udf75', 'tea'], ['\ud83e\udd57', 'salad'], ['\ud83c\udf6b', 'chocolate']]],
    ['\u2708\ufe0f', 'Places', [['\u2708\ufe0f', 'plane travel'], ['\ud83d\ude97', 'car'], ['\ud83d\ude86', 'train'], ['\ud83c\udfe0', 'home house'], ['\ud83c\udf0d', 'earth world'], ['\u26f0\ufe0f', 'mountain'], ['\ud83c\udfd6\ufe0f', 'beach'], ['\ud83c\udfe5', 'hospital'], ['\ud83c\udfeb', 'school'], ['\ud83d\udecd\ufe0f', 'shopping']]]
  ];
  var EMOJI_FLAT = [];
  var EMOJI_BY_CODE = {};
  EMOJI_CATS.forEach(function (c) {
    c[2].forEach(function (e) {
      EMOJI_FLAT.push({ c: e[0], n: e[1] });
      e[1].split(' ').forEach(function (w) { if (!EMOJI_BY_CODE[w]) EMOJI_BY_CODE[w] = e[0]; });
    });
  });

  // The text box the toolbar, emoji and @ menu act on: the last note text you clicked in.
  var lastEditable = null;
  document.addEventListener('focusin', function (e) {
    var t = e.target;
    if (t && t.tagName === 'TEXTAREA' && (t.classList.contains('seg') || t.id === 'splitText')) lastEditable = t;
  });
  function editableTarget() {
    return lastEditable && lastEditable.isConnected && !lastEditable.hidden ? lastEditable : els.text;
  }
  function noteIdFor(ta) { return ta && ta.id === 'splitText' ? split.id : activeId; }

  // Types text into a box (so the browser's undo still works and the note autosaves).
  function insertInto(ta, start, end, text) {
    var before = ta.value;
    ta.focus();
    ta.setSelectionRange(start, end);
    var ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) {}
    if (ok && ta.value === before && (before.slice(start, end) !== text)) ok = false;   // a window that is not in front says yes but changes nothing
    if (!ok) {
      ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
      var p = start + text.length;
      ta.setSelectionRange(p, p);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  // ---- emoji picker (button in the toolbar)
  var emojiCat = 0;
  function buildEmojiPanel() {
    var panel = els.emojiPanel;
    panel.textContent = '';
    var search = document.createElement('input');
    search.type = 'search';
    search.className = 'ask-time emoji-search';
    search.placeholder = 'Search emoji, e.g. heart';
    search.setAttribute('aria-label', 'Search emoji');
    var cats = document.createElement('div');
    cats.className = 'emoji-cats';
    var grid = document.createElement('div');
    grid.className = 'emoji-grid';
    function pick(ch) {
      var ta = editableTarget();
      closePanels();
      insertInto(ta, ta.selectionStart, ta.selectionEnd, ch);
    }
    function paint() {
      var q = search.value.trim().toLowerCase();
      grid.textContent = '';
      var list = q ? EMOJI_FLAT.filter(function (e) { return e.n.indexOf(q) !== -1; }) : EMOJI_CATS[emojiCat][2].map(function (e) { return { c: e[0], n: e[1] }; });
      list.forEach(function (e) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = e.c;
        b.title = e.n.split(' ')[0].replace(/_/g, ' ');
        b.setAttribute('aria-label', b.title);
        b.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
        b.addEventListener('click', function () { pick(e.c); });
        grid.appendChild(b);
      });
      if (!list.length) {
        var none = document.createElement('p');
        none.className = 'emoji-none';
        none.textContent = 'No emoji found.';
        grid.appendChild(none);
      }
      Array.prototype.forEach.call(cats.children, function (b, i) { b.setAttribute('aria-pressed', !q && i === emojiCat ? 'true' : 'false'); });
    }
    EMOJI_CATS.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = c[0];
      b.title = c[1];
      b.setAttribute('aria-label', c[1]);
      b.addEventListener('click', function () { emojiCat = i; search.value = ''; paint(); });
      cats.appendChild(b);
    });
    search.addEventListener('input', paint);
    panel.appendChild(search);
    panel.appendChild(cats);
    panel.appendChild(grid);
    paint();
  }

  // Typing :smile: becomes the emoji.
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'TEXTAREA' || !(t.classList.contains('seg') || t.id === 'splitText') || e.isComposing) return;
    if (e.inputType !== 'insertText' || e.data !== ':') return;
    var caret = t.selectionStart;
    var m = /:([a-z0-9_+]{2,20}):$/i.exec(t.value.slice(0, caret));
    if (!m) return;
    var ch = EMOJI_BY_CODE[m[1].toLowerCase()];
    if (ch) insertInto(t, caret - m[0].length, caret, ch);
  }, true);

  // ---- the @ menu: type @ in a note
  var atBox = null;
  var atm = { open: false, ta: null, start: 0, items: [], index: 0, form: false };

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function niceDate(d) { return d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }
  function niceTime(d) { return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
  function dateOffset(days) { var d = new Date(); d.setDate(d.getDate() + days); return d; }

  // The emoji picker, opened right at the cursor (the toolbar's own emoji button can be tucked away, so it is not used).
  var emojiHome = null, emojiPop = null;
  function showEmojiAtCaret(ta, pos, spot) {
    var panel = els.emojiPanel;
    closePanels();
    if (!emojiHome) emojiHome = panel.parentNode;
    if (!emojiPop) { emojiPop = document.createElement('div'); emojiPop.className = 'theme-wrap emoji-pop'; emojiPop.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;'; document.body.appendChild(emojiPop); }
    emojiPop.appendChild(panel);
    panel.hidden = false;
    els.emojiBtn.setAttribute('aria-expanded', 'true');
    var cp = caretPoint(ta, pos), pt = spot ? { x: spot.x, y: cp.y } : cp;   // sideways from where the @ menu was, but always measured from the typing line itself
    // never sit on the line being typed: at least one full line below the top of the box, plus a small gap
    var tr = ta.getBoundingClientRect(), lh0 = parseFloat(getComputedStyle(ta).lineHeight) || 24;
    pt = { x: pt.x, y: Math.max(pt.y, tr.top + lh0) };
    var GAP = 8, w = panel.offsetWidth, h = panel.offsetHeight;
    panel.style.right = 'auto';
    panel.style.left = Math.max(8, Math.min(pt.x, window.innerWidth - w - 8)) + 'px';
    // Under the line if it fits, else above it; in a short window the emoji grid shrinks (and scrolls) so it never covers the line.
    var below = window.innerHeight - 8 - (pt.y + GAP), above = (pt.y - lh0) - GAP - 8, top;
    var gridEl = panel.querySelector('.emoji-grid'), chrome = h - (gridEl ? gridEl.offsetHeight : 0);
    panel.style.removeProperty('--emo-h');
    if (h <= below) top = pt.y + GAP;
    else if (h <= above) top = pt.y - lh0 - GAP - h;
    else {
      var room = Math.max(below, above), gh = Math.max(64, Math.min(240, room - chrome));
      panel.style.setProperty('--emo-h', gh + 'px');
      var h2 = chrome + gh;
      top = below >= above ? pt.y + GAP : Math.max(8, pt.y - lh0 - GAP - h2);
    }
    panel.style.top = top + 'px';
    var s = panel.querySelector('.emoji-search');
    if (s) { s.value = ''; s.dispatchEvent(new Event('input')); s.focus(); }
  }
  // Back to its normal place under the toolbar button.
  function emojiPanelHome() {
    if (emojiHome && els.emojiPanel.parentNode !== emojiHome) { emojiHome.appendChild(els.emojiPanel); els.emojiPanel.style.left = ''; els.emojiPanel.style.top = ''; els.emojiPanel.style.right = ''; els.emojiPanel.style.removeProperty('--emo-h'); }
  }

  function atItemList(query) {
    var q = query.toLowerCase();
    var now = new Date();
    function aiItem(ic, label, hintText, keys, preset) {
      return { ic: ic, label: label, hint: aiReady() ? hintText : 'add your API key in Settings', keys: keys, hidden: !settings.aiOn,
        run: function () { if (!aiReady()) { closeAt(); hint('add your API key in Settings \u2192 AI writing help'); return; } openAtAi(preset); } };
    }
    var all = [
      { ic: '\u23F0', label: 'Reminder', hint: 'pick date & time', keys: 'reminder remind alarm notify', run: function () { openAtForm('remind'); } },
      { ic: '\uD83E\uDE84', label: 'More AI options\u2026', hint: aiReady() ? 'formal, friendly, your own' : 'add your API key in Settings', keys: 'ai more rewrite formal friendly custom options', hidden: !settings.aiOn, run: function () { if (!aiReady()) { closeAt(); hint('add your API key in Settings \u2192 AI writing help'); return; } openAtAi(); } },
      { ic: '\uD83D\uDCC5', label: 'Today', hint: niceDate(now), keys: 'today date', text: niceDate(now) },
      { ic: '\u27A1\uFE0F', label: 'Tomorrow', hint: niceDate(dateOffset(1)), keys: 'tomorrow date', text: niceDate(dateOffset(1)) },
      { ic: '\uD83D\uDDD3\uFE0F', label: 'Next week', hint: niceDate(dateOffset(7)), keys: 'next week date', text: niceDate(dateOffset(7)) },
      { ic: '\uD83D\uDCC6', label: 'Pick a date', hint: 'calendar', keys: 'pick date calendar', run: function () { openAtForm('date'); } },
      { ic: '\uD83D\uDD50', label: 'Time now', hint: niceTime(now), keys: 'time now clock', text: niceTime(now) },
      { ic: '\uD83D\uDE00', label: 'Emoji', hint: 'open picker', keys: 'emoji emoticon', run: function () {
        // take the typed "@" out first, then open the picker: the emoji lands where you were typing
        var ta = atm.ta, st = atm.start, en = ta.selectionStart;
        var spot = atBox.getBoundingClientRect();   // the menu sits at the cursor: the picker takes its place
        closeAt();
        removeAtText(ta, st, en);
        showEmojiAtCaret(ta, st, { x: spot.left, y: spot.top });
      } },
    ];
    var list = all.filter(function (it) { return !it.hidden && (!q || it.keys.indexOf(q) !== -1 || it.label.toLowerCase().indexOf(q) === 0); });
    return list;
  }

  function ensureAtBox() {
    if (atBox) return;
    atBox = document.createElement('div');
    atBox.className = 'at-menu';
    atBox.setAttribute('role', 'listbox');
    atBox.setAttribute('aria-label', 'Insert');
    atBox.hidden = true;
    document.body.appendChild(atBox);
    atBox.addEventListener('mousedown', function (e) { if (!e.target.closest('input, select, textarea')) e.preventDefault(); });
  }

  function placeAt() {
    var pt = caretPoint(atm.ta, atm.start);
    var w = atBox.offsetWidth;
    var h = atBox.offsetHeight;
    atBox.style.left = Math.max(8, Math.min(pt.x, window.innerWidth - w - 8)) + 'px';
    atBox.style.top = (pt.y + h > window.innerHeight - 8 ? Math.max(8, pt.y - h - 26) : pt.y) + 'px';
  }

  function closeAt() {
    atm.open = false;
    atm.form = false;
    if (atBox) { atBox.hidden = true; atBox.textContent = ''; atBox.classList.remove('wide'); }
  }

  function paintAt() {
    atBox.textContent = '';
    atm.items.forEach(function (it, i) {
      var row = document.createElement('div');
      row.className = 'at-item' + (i === atm.index ? ' on' : '');
      row.setAttribute('role', 'option');
      var ic = document.createElement('span');
      ic.className = 'at-ic';
      ic.textContent = it.ic;
      var lb = document.createElement('span');
      lb.textContent = it.label;
      var hn = document.createElement('small');
      hn.textContent = it.hint;
      row.appendChild(ic);
      row.appendChild(lb);
      row.appendChild(hn);
      row.addEventListener('mousedown', function (e) { e.preventDefault(); e.stopPropagation(); atm.index = i; chooseAt(); });
      atBox.appendChild(row);
    });
    var foot = document.createElement('div');
    foot.className = 'at-hint';
    foot.textContent = 'Enter to choose, Esc to close';
    atBox.appendChild(foot);
  }

  function refreshAt() {
    var ta = atm.ta;
    var caret = ta.selectionStart;
    if (ta.selectionEnd !== caret || caret <= atm.start || ta.value.charAt(atm.start) !== '@') { closeAt(); return; }
    var query = ta.value.slice(atm.start + 1, caret);
    if (/\s/.test(query)) { closeAt(); return; }
    var list = atItemList(query);
    if (!list.length) { closeAt(); return; }
    atm.items = list;
    atm.index = Math.min(atm.index, list.length - 1);
    paintAt();
    placeAt();
  }

  function openAt(ta, start) {
    ensureAtBox();
    hideAc();
    atm.open = true;
    atm.form = false;
    atm.ta = ta;
    atm.start = start;
    atm.index = 0;
    atBox.hidden = false;
    refreshAt();
  }

  function chooseAt() {
    var it = atm.items[atm.index];
    if (!it) return;
    if (it.run) { it.run(); return; }
    var ta = atm.ta;
    var end = ta.selectionStart;
    var start = atm.start;
    closeAt();
    insertInto(ta, start, end, it.text);
  }

  // ---- @ menu: replace a word, and ask an LLM
  var LLMS = [
    { id: 'claude', name: 'Claude', url: 'https://claude.ai/new?q=', q: true },
    { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/?q=', q: true },
    { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/app', q: false },
    { id: 'perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai/search?q=', q: true }
  ];
  function llmList() {
    var list = LLMS.slice();
    var c = (settings.llmCustom || '').trim();
    if (/^https:\/\//i.test(c)) list.push({ id: 'custom', name: 'My own (' + c.replace(/^https:\/\//i, '').split('/')[0] + ')', url: c, q: c.indexOf('{q}') !== -1 });
    return list;
  }

  // Removes the typed "@..." from the note.
  function removeAtText(ta, start, end) {
    ta.focus();
    ta.setSelectionRange(start, end);
    if (start === end) return;
    var ok = false;
    try { ok = document.execCommand('delete'); } catch (e) {}
    if (!ok) {
      ta.value = ta.value.slice(0, start) + ta.value.slice(end);
      ta.setSelectionRange(start, start);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  function openAtTool(kind) {
    var ta = atm.ta;
    var start = atm.start;
    var end = ta.selectionStart;
    var v = ta.value;
    var ls = start === 0 ? 0 : v.lastIndexOf('\n', start - 1) + 1;
    var le = v.indexOf('\n', end);
    if (le === -1) le = v.length;
    var beforeText = v.slice(ls, start);
    var lineText = (beforeText + v.slice(end, le)).trim();

    atm.form = true;
    atBox.textContent = '';
    var form = document.createElement('div');
    form.className = 'at-form';
    var h = document.createElement('h3');
    h.textContent = kind === 'replace' ? 'Replace a word in this note' : 'Ask an LLM';
    form.appendChild(h);
    var msg = document.createElement('p');
    msg.className = 'at-msg';
    msg.setAttribute('role', 'alert');
    function lab(text, el) {
      var l = document.createElement('label');
      l.textContent = text;
      l.appendChild(el);
      return l;
    }
    var first;
    var done;
    var okLabel;
    if (kind === 'replace') {
      var wm = /(\S+)\s*$/.exec(beforeText);
      var findIn = field('Word to find', wm ? wm[1].replace(/[.,;:!?]+$/, '') : '');
      var repIn = field('Replace with', '');
      var csBox = document.createElement('input');
      csBox.type = 'checkbox';
      var csLab = document.createElement('label');
      csLab.className = 'at-check';
      csLab.appendChild(csBox);
      csLab.appendChild(document.createTextNode(' Match case'));
      var wholeBox = document.createElement('input');
      wholeBox.type = 'checkbox';
      wholeBox.checked = true;
      var wholeLab = document.createElement('label');
      wholeLab.className = 'at-check';
      wholeLab.appendChild(wholeBox);
      wholeLab.appendChild(document.createTextNode(' Whole words only'));
      form.appendChild(lab('Find', findIn));
      form.appendChild(lab('Replace with', repIn));
      form.appendChild(csLab);
      form.appendChild(wholeLab);
      first = findIn.value ? repIn : findIn;
      okLabel = 'Replace all';
      done = function () {
        if (!findIn.value) { msg.textContent = 'Type the word to find.'; return; }
        var pat = escapeRegex(findIn.value);
        if (wholeBox.checked) pat = '(^|[^A-Za-z0-9_])(' + pat + ')(?![A-Za-z0-9_])';
        var re = new RegExp(pat, csBox.checked ? 'g' : 'gi');
        var count = 0;
        var targets = ta.id === 'splitText' ? [ta] : segs();
        closeAt();
        removeAtText(ta, start, end);
        targets.forEach(function (t) {
          var nv = t.value.replace(re, function (m, a, b) {
            count++;
            return wholeBox.checked ? a + repIn.value : repIn.value;
          });
          if (nv === t.value) return;
          t.focus();
          t.select();
          var ok = false;
          try { ok = nv ? document.execCommand('insertText', false, nv) : document.execCommand('delete'); } catch (e) {}
          if (!ok) { t.value = nv; t.dispatchEvent(new Event('input', { bubbles: true })); }
        });
        ta.focus();
        hint(count ? 'replaced ' + count + (count === 1 ? ' word' : ' words') : 'no matches for \u201C' + findIn.value + '\u201D');
      };
    } else {
      var llms = llmList();
      var sel = document.createElement('select');
      sel.className = 'ask-time';
      llms.forEach(function (l) {
        var op = document.createElement('option');
        op.value = l.id;
        op.textContent = l.name;
        if (l.id === settings.llm) op.selected = true;
        sel.appendChild(op);
      });
      var all = ta.id === 'splitText' ? ta.value : composeDoc();
      var prompt = document.createElement('textarea');
      prompt.className = 'ask-time at-prompt';
      prompt.rows = 5;
      prompt.value = (lineText || all.replace(/\n?!\[[^\]]*\]\(img:[a-z0-9]+\)/gi, '')).slice(0, 3000);
      prompt.setAttribute('aria-label', 'Text to send');
      var note = document.createElement('p');
      note.className = 'at-note';
      note.textContent = 'Only the text above is sent, and only when you press Go. It is also copied to your clipboard.';
      form.appendChild(lab('Open in', sel));
      form.appendChild(lab('What to ask (edit it first)', prompt));
      form.appendChild(note);
      first = prompt;
      okLabel = 'Go';
      done = function () {
        var text = prompt.value.trim();
        if (!text) { msg.textContent = 'Write something to ask.'; return; }
        var l = llms.filter(function (x) { return x.id === sel.value; })[0] || llms[0];
        settings.llm = l.id;
        saveSettings();
        var url = l.q ? (l.url.indexOf('{q}') !== -1 ? l.url.replace('{q}', encodeURIComponent(text)) : l.url + encodeURIComponent(text)) : l.url;
        closeAt();
        removeAtText(ta, start, end);
        var copied = function () { hint(l.q ? 'opening ' + l.name : 'text copied. Paste it into ' + l.name); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(copied, function () { legacyCopy(text, copied); });
        else legacyCopy(text, copied);
        window.open(url, '_blank', 'noopener');
      };
    }
    form.appendChild(msg);
    var actions = document.createElement('div');
    actions.className = 'ask-actions';
    actions.appendChild(askButton('Cancel', function () { closeAt(); ta.focus(); }));
    actions.appendChild(askButton(okLabel, done, true));
    form.appendChild(actions);
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeAt(); ta.focus(); }
      else if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text') { e.preventDefault(); done(); }
      else if (e.key === 'Enter' && e.target.tagName === 'TEXTAREA' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); done(); }
    });
    atBox.appendChild(form);
    placeAt();
    first.focus();
  }

  // ---- @ menu: AI writing help (your own API key)
  var AI_ACTIONS = [
    ['polish', 'Polish: grammar and vocabulary', 'Polish this like an email draft: fix grammar, spelling and punctuation and improve weak or repeated words. Keep the meaning, tone and length close to the original.'],
    ['grammar', 'Check grammar and spelling', 'Fix grammar, spelling and punctuation. Change as little else as possible.'],
    ['vocab', 'Improve vocabulary', 'Replace weak, repeated or vague words with better ones. Keep the meaning and tone.'],
    ['clear', 'Rewrite clearer', 'Rewrite so it is clearer and easier to read. Keep the meaning.'],
    ['short', 'Make shorter', 'Make it shorter and tighter without losing key points.'],
    ['summary', 'Summarize', 'Summarize the text in a few clear sentences. Keep the key points and facts; do not add anything new.'],
    ['bullets', 'Summarize as bullet points', 'Summarize the text as short Markdown bullet points ("- " list), one key point per bullet. Do not add anything new.'],
    ['formal', 'Make formal', 'Rewrite in a formal, professional tone.'],
    ['friendly', 'Make friendly', 'Rewrite in a warm, friendly, casual tone.'],
    ['custom', 'My own instruction…', '']
  ];

  function aiCall(instruction, text, fast) {
    var cfg = aiCfg();
    var sys = 'You are a careful writing assistant inside a note-taking app. Apply the instruction to the user\'s text and reply with ONLY the resulting text: no preface, no quotes, no explanation. Keep the same language, and keep Markdown, line breaks and list markers as they are.';
    var user = 'Instruction: ' + instruction + '\n\nText:\n' + text;
    return fetch(cfg.base + '/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'authorization': 'Bearer ' + cfg.key },
      body: JSON.stringify(fast
        ? { model: cfg.model, temperature: 0, max_tokens: Math.min(1024, Math.ceil(text.length / 2) + 80), messages: [{ role: 'system', content: sys }, { role: 'user', content: user }] }
        : { model: cfg.model, messages: [{ role: 'system', content: sys }, { role: 'user', content: user }] })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error((j.error && j.error.message) || ('Error ' + r.status));
        var c = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        if (!c) throw new Error('No answer came back.');
        return String(c).trim();
      });
    });
  }

  function openAtAi(preset) {
    var ta = atm.ta;
    var start = atm.start;
    var end = ta.selectionStart;
    var v = ta.value;
    // Take the whole paragraph (up to the blank lines around it), not just one line.
    var mb = v.slice(0, start).match(/[\s\S]*\n[ \t]*\n/);
    var ls = mb ? mb[0].length : 0;
    var ma = v.slice(end).search(/\n[ \t]*\n/);
    var le = ma === -1 ? v.length : end + ma;
    // Summarize and Make shorter work on the whole note (the whole draft), not just the paragraph.
    if (preset === 'summary' || preset === 'short') { ls = 0; le = v.length; }
    var lineText = v.slice(ls, start) + v.slice(end, le);
    var lineStart = ls;

    atm.form = true;
    atBox.textContent = '';
    atBox.classList.add('wide');
    var form = document.createElement('div');
    form.className = 'at-form';
    var h = document.createElement('h3');
    var presetAct = preset ? AI_ACTIONS.filter(function (x) { return x[0] === preset; })[0] : null;
    h.textContent = presetAct ? presetAct[1] + ' (AI)' : 'Fix & rewrite (AI)';
    form.appendChild(h);
    function lab(text, el) {
      var l = document.createElement('label');
      l.textContent = text;
      l.appendChild(el);
      return l;
    }
    var sel = document.createElement('select');
    sel.className = 'ask-time';
    AI_ACTIONS.forEach(function (a) {
      var op = document.createElement('option');
      op.value = a[0];
      op.textContent = a[1];
      sel.appendChild(op);
    });
    var custom = document.createElement('input');
    custom.type = 'text';
    custom.className = 'ask-time';
    custom.placeholder = 'For example: make it sound more confident';
    custom.hidden = true;
    if (presetAct) sel.value = presetAct[0];
    sel.addEventListener('change', function () { custom.hidden = sel.value !== 'custom'; if (!custom.hidden) custom.focus(); });
    var src = document.createElement('textarea');
    src.className = 'ask-time at-prompt';
    src.rows = 4;
    src.value = lineText;
    src.setAttribute('aria-label', 'Text to improve');
    var out = document.createElement('textarea');
    out.className = 'ask-time at-prompt';
    out.rows = 4;
    out.hidden = true;
    out.setAttribute('aria-label', 'Suggested text (you can edit it)');
    function grow(t) {
      t.style.height = 'auto';
      t.style.height = Math.min(t.scrollHeight + 2, Math.round(window.innerHeight * 0.3)) + 'px';
    }
    src.addEventListener('input', function () { grow(src); placeAt(); });
    out.addEventListener('input', function () { grow(out); placeAt(); });
    var msg = document.createElement('p');
    msg.className = 'at-msg';
    msg.setAttribute('role', 'alert');
    var note = document.createElement('p');
    note.className = 'at-note';
    note.textContent = 'Only the text above is sent to ' + 'Groq' + ', and only when you press Go.';
    form.appendChild(lab('What to do', sel));
    form.appendChild(custom);
    form.appendChild(lab('Your text (edit it first)', src));
    var outLab = lab('Suggestion', out);
    outLab.hidden = true;   // shown once there is a suggestion
    form.appendChild(outLab);
    form.appendChild(note);
    form.appendChild(msg);

    var actions = document.createElement('div');
    actions.className = 'ask-actions';
    var busy = false;
    function finish(text, replace) {
      var t = text;
      closeAt();
      removeAtText(ta, start, end);
      // After removing "@...", the line is back to its original text.
      var s2 = lineStart;
      var e2 = lineStart + lineText.length;
      if (replace) insertInto(ta, s2, e2, t);
      else insertInto(ta, e2, e2, '\n' + t);
      hint(replace ? 'text replaced' : 'suggestion added below');
    }
    var cancelB = askButton('Cancel', function () { closeAt(); ta.focus(); });
    var goB = askButton('Go', function () {
      if (busy) return;
      var text = src.value.trim();
      if (!text) { msg.textContent = 'Write something first.'; return; }
      var a = AI_ACTIONS.filter(function (x) { return x[0] === sel.value; })[0];
      var ins = a[0] === 'custom' ? custom.value.trim() : a[2];
      if (!ins) { msg.textContent = 'Type your instruction.'; return; }
      busy = true;
      msg.textContent = 'Working…';
      goB.disabled = true;
      aiCall(ins, text).then(function (res) {
        out.value = res;
        outLab.hidden = false;
        out.hidden = false;
        grow(out);
        msg.textContent = '';
        replB.hidden = false;
        belowB.hidden = false;
        placeAt();
        out.focus();
      }, function (err) {
        msg.textContent = 'Could not get a suggestion: ' + (err && err.message ? err.message : 'network problem');
      }).then(function () { busy = false; goB.disabled = false; });
    }, true);
    var replB = askButton('Replace text', function () { if (out.value.trim()) finish(out.value, true); }, true);
    var belowB = askButton('Add below', function () { if (out.value.trim()) finish(out.value, false); });
    replB.hidden = true;
    belowB.hidden = true;
    actions.appendChild(cancelB);
    actions.appendChild(belowB);
    actions.appendChild(replB);
    actions.appendChild(goB);
    form.appendChild(actions);
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeAt(); ta.focus(); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); goB.click(); }
    });
    atBox.appendChild(form);
    grow(src);
    placeAt();
    sel.focus();
    if (presetAct && lineText.trim()) goB.click();   // picked straight from the @ menu: just do it, then offer Replace / Add below
  }

  // ---- write like an email app: auto-correct as you type, and a "Polish" suggestion when you pause
  var FIXES = {
    teh: 'the', adn: 'and', taht: 'that', thier: 'their', recieve: 'receive', recieved: 'received', wich: 'which', waht: 'what', wiht: 'with',
    becuase: 'because', beacuse: 'because', definately: 'definitely', definatly: 'definitely', seperate: 'separate', occured: 'occurred',
    untill: 'until', tommorow: 'tomorrow', tomorow: 'tomorrow', tommorrow: 'tomorrow', alot: 'a lot', writting: 'writing', wrtie: 'write',
    freind: 'friend', beleive: 'believe', thier: 'their', youre: "you're", dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't",
    wont: "won't", isnt: "isn't", wasnt: "wasn't", arent: "aren't", couldnt: "couldn't", wouldnt: "wouldn't", shouldnt: "shouldn't",
    im: "I'm", ive: "I've", thats: "that's", pls: 'please', plz: 'please', thx: 'thanks', 
    accomodate: 'accommodate', acheive: 'achieve', adress: 'address', agressive: 'aggressive', apparant: 'apparent', calender: 'calendar',
    commited: 'committed', completly: 'completely', enviroment: 'environment', existance: 'existence', foward: 'forward', goverment: 'government',
    happend: 'happened', immediatly: 'immediately', independant: 'independent', knowlege: 'knowledge', neccessary: 'necessary', necesary: 'necessary',
    noticable: 'noticeable', occassion: 'occasion', perfomance: 'performance', posible: 'possible', prefered: 'preferred', probly: 'probably',
    publically: 'publicly', realy: 'really', reccomend: 'recommend', recomend: 'recommend', refered: 'referred', relevent: 'relevant',
    sucessful: 'successful', succesful: 'successful', suprise: 'surprise', tounge: 'tongue', truely: 'truly', wierd: 'weird', whitch: 'which',
    togather: 'together', tomorow: 'tomorrow', adn: 'and', jsut: 'just', hte: 'the'
  };
  var NO_CAP_BEFORE = /(?:\b(?:e\.g|i\.e|etc|vs|mr|mrs|ms|dr|st|no|approx)|\d)\.\s+$/i;
  var apMute = false;

  function inCode(v, pos) {
    var fences = (v.slice(0, pos).match(/^```/mg) || []).length;
    if (fences % 2) return true;
    var line = v.slice(v.lastIndexOf('\n', pos - 1) + 1, pos);
    return (line.match(/`/g) || []).length % 2 === 1;
  }
  function matchCase(w, rep) { return w.charAt(0) !== w.charAt(0).toLowerCase() ? rep.charAt(0).toUpperCase() + rep.slice(1) : rep; }

  // Fixes the word you just finished (when you type a space or punctuation): typos, a lone "i", sentence capitals.
  function autoFixWord(t, e) {
    var caret = t.selectionStart, v = t.value;
    if (t.selectionEnd !== caret || caret < 2) return;
    var m = /([A-Za-z']+)$/.exec(v.slice(0, caret - 1));
    if (!m) return;
    var w = m[1], ws = caret - 1 - w.length, pc = ws > 0 ? v.charAt(ws - 1) : '';
    if (/[@#\/\\._`\-:\d$%]/.test(pc) || /^[A-Z]{2,}$/.test(w) || inCode(v, ws)) return;
    if (v.charAt(caret) && /[A-Za-z0-9]/.test(v.charAt(caret))) return;   // typing in the middle of a word
    var lw = w.toLowerCase(), rep = null;
    if (w === 'i') rep = 'I';
    else if (/^i'(m|ll|ve|d)$/.test(lw)) rep = 'I' + w.slice(1);
    else if (FIXES.hasOwnProperty(lw) && w !== FIXES[lw]) rep = matchCase(w, FIXES[lw]);
    var cur = rep || w, before = v.slice(0, ws);
    if (/^[a-z]/.test(cur) && (/^[ \t]*$/.test(before.slice(before.lastIndexOf('\n') + 1)) || (/[.!?]\s+$/.test(before) && !NO_CAP_BEFORE.test(before)))) {
      rep = cur.charAt(0).toUpperCase() + cur.slice(1);
    }
    if (!rep || rep === w) return;
    apMute = true;
    insertInto(t, ws, ws + w.length, rep);
    t.setSelectionRange(caret + rep.length - w.length, caret + rep.length - w.length);
    apMute = false;
  }

  var tip = null, tipSt = { ta: null, ps: 0, pe: 0, orig: '', sugg: '' }, apTimer = 0, apReq = 0, apLast = 0, apSeen = {};
  function hideTip() { if (tip) { tip.hidden = true; tip.textContent = ''; } tipSt.ta = null; }
  function tipOpen() { return !!(tip && !tip.hidden && tipSt.ta); }

  function wordDiffNodes(a, b) {   // the suggested text, with the words that changed highlighted
    var A = a.split(/(\s+)/), B = b.split(/(\s+)/), n = A.length, m = B.length, i, j, L = [];
    for (i = 0; i <= n; i++) { L.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var out = document.createDocumentFragment(); i = 0; j = 0;
    while (j < m) {
      if (i < n && A[i] === B[j]) { out.appendChild(document.createTextNode(B[j])); i++; j++; }
      else if (i < n && L[i + 1][j] >= L[i][j + 1]) i++;
      else { var s = document.createElement('span'); s.className = 'pt-chg'; s.textContent = B[j]; if (/^\s+$/.test(B[j])) out.appendChild(document.createTextNode(B[j])); else out.appendChild(s); j++; }
    }
    return out;
  }

  function showTip() {
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'polish-tip';
      tip.setAttribute('role', 'dialog');
      tip.setAttribute('aria-label', 'Polish suggestion');
      tip.hidden = true;
      document.body.appendChild(tip);
      tip.addEventListener('mousedown', function (e) { e.preventDefault(); });
    }
    tip.textContent = '';
    var hd = document.createElement('div'); hd.className = 'pt-head'; hd.textContent = '\u2728 Suggestion: grammar, wording, shorter';
    var bd = document.createElement('div'); bd.className = 'pt-body'; bd.appendChild(wordDiffNodes(tipSt.orig, tipSt.sugg));
    var ac = document.createElement('div'); ac.className = 'pt-actions';
    var yes = document.createElement('button'); yes.type = 'button'; yes.className = 'pt-yes'; yes.textContent = 'Accept';
    var k1 = document.createElement('kbd'); k1.textContent = 'Tab'; yes.appendChild(k1);
    var no = document.createElement('button'); no.type = 'button'; no.className = 'pt-no'; no.textContent = 'Dismiss';
    var k2 = document.createElement('kbd'); k2.textContent = 'Esc'; no.appendChild(k2);
    yes.addEventListener('click', acceptTip); no.addEventListener('click', function () { hideTip(); tipSt.ta && tipSt.ta.focus(); });
    ac.appendChild(yes); ac.appendChild(no);
    tip.appendChild(hd); tip.appendChild(bd); tip.appendChild(ac);
    tip.hidden = false;
    var pt = caretPoint(tipSt.ta, tipSt.pe), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(pt.x, window.innerWidth - w - 8)) + 'px';
    tip.style.top = (pt.y + h + 8 > window.innerHeight - 8 ? Math.max(8, pt.y - h - 34) : pt.y + 6) + 'px';
  }

  function acceptTip() {
    if (!tipOpen()) return;
    var ta = tipSt.ta, ps = tipSt.ps, pe = tipSt.pe, sugg = tipSt.sugg;
    var ok = ta.value.slice(ps, pe) === tipSt.orig;
    hideTip();
    if (!ok) return;
    apSeen[sugg] = 1;
    insertInto(ta, ps, pe, sugg);
    hint('polished \u2713  (Ctrl+Z to undo)');
  }

  function paragraphAround(t) {
    var v = t.value, caret = t.selectionStart;
    var mb = v.slice(0, caret).match(/[\s\S]*\n[ \t]*\n/);
    var ps = mb ? mb[0].length : 0;
    var ma = v.slice(caret).search(/\n[ \t]*\n/);
    var pe = ma === -1 ? v.length : caret + ma;
    return { ps: ps, pe: pe, text: v.slice(ps, pe) };
  }

  var POLISH_INSTR = 'Rewrite this as a better draft in one pass: fix grammar, spelling and punctuation, replace weak or repeated words with better vocabulary, and make it shorter and tighter by cutting filler. Keep the meaning and the tone. If it is already good, return it EXACTLY unchanged.';
  function checkPolish(t) {
    if (!settings.aiOn || !settings.autoPolish || !aiReady() || atm.open || document.activeElement !== t || t.selectionStart !== t.selectionEnd) return;
    var p = paragraphAround(t), txt = p.text;
    if (t.value.slice(t.selectionStart, p.pe).trim() !== '') return;            // only when you are at the end of the paragraph
    var words = txt.trim().split(/\s+/).length;
    if (words < 3 || txt.length > 600 || apSeen[txt] || inCode(t.value, p.ps) || /^\s*```/.test(txt) || /^\s*https?:\/\/\S+\s*$/.test(txt)) return;
    var wait = apLast + 700 - Date.now();
    if (wait > 0) { clearTimeout(apTimer); apTimer = setTimeout(function () { checkPolish(t); }, wait); return; }
    apLast = Date.now(); apSeen[txt] = 1;
    var req = ++apReq;
    aiCall(POLISH_INSTR, txt, true).then(function (res) {
      if (req !== apReq || t.value.slice(p.ps, p.pe) !== txt || document.activeElement !== t) return;   // you kept typing: drop it
      res = (res || '').trim();
      var tail = txt.match(/\s*$/)[0];
      var same = res.replace(/\s+/g, ' ') === txt.trim().replace(/\s+/g, ' ');
      if (!res || same || res.length > txt.length * 1.3 + 20 || res.length < txt.length * 0.3) return;
      tipSt = { ta: t, ps: p.ps, pe: p.pe, orig: txt, sugg: res + tail };
      showTip();
    }, function () {});
  }

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'TEXTAREA' || !(t.classList.contains('seg') || t.id === 'splitText') || e.isComposing || apMute) return;
    apReq++; hideTip(); clearTimeout(apTimer);
    if (settings.autoFix && e.inputType === 'insertText' && e.data && e.data.length === 1 && /[ .,!?;:]/.test(e.data) && !atm.open) autoFixWord(t, e);
    if (settings.aiOn && settings.autoPolish) apTimer = setTimeout(function () { checkPolish(t); }, 450);
  });
  document.addEventListener('keydown', function (e) {
    if (!tipOpen()) return;
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopPropagation(); acceptTip(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); var ta = tipSt.ta; hideTip(); if (ta) ta.focus(); }
  }, true);
  document.addEventListener('focusout', function (e) { if (tipOpen() && e.target === tipSt.ta) setTimeout(function () { if (tipOpen() && document.activeElement !== tipSt.ta && !(tip && tip.contains(document.activeElement))) hideTip(); }, 120); });
  window.addEventListener('scroll', function () { if (tipOpen()) hideTip(); }, true);


  // ---- Finish my sentence: grey "ghost" words after the caret. Tab accepts, Esc ignores.
  // Local first: it looks in your own notes for what you usually write after the last few words. If nothing matches and the AI key is set, the AI continues the sentence.
  var cm = { el: null, ta: null, text: '', at: 0 }, cmTimer = 0, cmReq = 0, cmCorpus = { key: '', text: '' };
  function cmHide() { if (cm.el) cm.el.hidden = true; cm.ta = null; cm.text = ''; cmReq++; }
  function cmOpen() { return !!(cm.el && !cm.el.hidden && cm.ta); }
  function cmShow(t, text) {
    if (!text) return;
    if (!cm.el) {
      cm.el = document.createElement('div'); cm.el.className = 'cm-ghost'; cm.el.setAttribute('aria-hidden', 'true');
      cm.el.innerHTML = '<span class="cm-t"></span><kbd>Tab</kbd>'; document.body.appendChild(cm.el);
    }
    cm.ta = t; cm.text = text; cm.at = t.selectionStart;
    cm.el.firstChild.textContent = text;
    cm.el.hidden = false;
    var pt = caretPoint(t, t.selectionStart), lh = parseFloat(getComputedStyle(t).lineHeight) || 28;
    var left = Math.max(8, Math.min(window.innerWidth - cm.el.offsetWidth - 8, pt.x));
    cm.el.style.left = Math.round(left) + 'px';
    cm.el.style.top = Math.round(pt.y - lh + 2) + 'px';
  }

  // Built-in phrases, so suggestions work even before you have written much (and with no AI key).
  var CM_PHRASES = ('please send the weekly status report to the whole team by end of day|please let me know if you have any questions or need anything else|please find the attached document for your review|please send me the details when you get a chance|please confirm that you have received this message|thank you for your time and consideration|thank you so much for your help with this|thanks for getting back to me so quickly|i wanted to follow up on our conversation from yesterday|i wanted to check in and see how things are going|i will get back to you as soon as possible|i look forward to hearing from you soon|i hope this message finds you well|i am writing to let you know that the meeting has been moved|let me know if that works for you|let me know what you think about this idea|let us schedule a call to discuss the next steps|can we schedule a meeting for tomorrow afternoon|can you please share the latest update on this|we need to finish this task before the deadline|we should talk about the plan for next week|the meeting is scheduled for tomorrow at 10 am|the main goal of this project is to improve the user experience|the next steps are to review the draft and share feedback|the team has completed the first phase of the project|do not forget to call the doctor and book an appointment|do not forget to buy groceries on the way home|remember to pay the electricity bill before the due date|buy milk, eggs, bread and vegetables from the store|call mom in the evening and ask how she is doing|today i need to finish the report and send it to my manager|today i learned something new about how to manage my time|tomorrow i will wake up early and go for a walk|this week i want to focus on finishing my important tasks|ideas for the weekend trip: book the hotel, plan the route and pack the bags|key points from the meeting: decisions made, action items and owners|action items: follow up with the client and update the documentation|to do list: reply to emails, review the document and prepare the presentation|in my opinion the best way to solve this problem is to break it into smaller steps|as discussed in the last meeting we will move forward with the new design|in addition to this we also need to update the user guide|on the other hand we have to consider the cost and the timeline|for example we can use a simple checklist to track the progress|at the end of the day the most important thing is to stay consistent|it would be great if we could have this ready by friday|it is important to note that the deadline cannot be extended|i am happy to help you with anything you need|i am really excited about this new opportunity|i think we should start with the most important tasks first|good morning everyone hope you are having a great day|good morning team, here is the plan for today|happy birthday and wishing you a wonderful year ahead|have a great weekend and see you on monday|best regards and thank you once again').split('|').map(function (x) { return x.split(' '); });
  function cmBuiltin(line) {
    var words = line.toLowerCase().replace(/[^\w'\s,-]/g, ' ').trim().split(/\s+/), best = '', bestK = 0;
    if (words.length < 2) return '';
    CM_PHRASES.forEach(function (ph) {
      for (var k = Math.min(ph.length - 1, words.length, 6); k >= 2; k--) {
        if (k <= bestK) break;
        var ok = true; for (var j = 0; j < k; j++) if (words[words.length - k + j] !== ph[j].replace(/[^\w'-]/g, '')) { ok = false; break; }
        if (ok) { best = ph.slice(k).join(' '); bestK = k; break; }
      }
    });
    return best;
  }
  function cmCorpusText() {
    var key = notes.length + ':' + notes.reduce(function (a, n) { return a + (n.updated || 0); }, 0);
    if (cmCorpus.key !== key) { cmCorpus = { key: key, text: notes.map(function (n) { return n.text || ''; }).join('\n\n').toLowerCase().replace(/[^\w'\n -]/g, ' ').replace(/[ \t]+/g, ' ') }; }
    return cmCorpus.text;
  }
  function cmLocal(t) {
    var v = t.value, caret = t.selectionStart;
    var line = v.slice(v.lastIndexOf('\n', caret - 1) + 1, caret);
    if (!/\s$/.test(line)) return '';
    var words = line.toLowerCase().replace(/[^\w'\s-]/g, ' ').trim().split(/\s+/);
    if (words.length < 2) return '';
    var corpus = cmCorpusText(), best = '';
    for (var n = Math.min(4, words.length); n >= 2 && !best; n--) {
      var key = words.slice(-n).join(' ') + ' ', count = {}, at = 0, i, guard = 0;
      while ((i = corpus.indexOf(key, at)) !== -1 && guard++ < 400) {
        at = i + key.length;
        var tail = corpus.slice(at, at + 60).split('\n')[0], m = tail.match(/^[\w'-]+(?:\s+[\w'-]+){0,5}/);
        if (m) { var ph = m[0].split(/\s+/).slice(0, 5).join(' '); count[ph] = (count[ph] || 0) + 1; }
      }
      var top = 0; Object.keys(count).forEach(function (k) { if (count[k] > top) { top = count[k]; best = k; } });
    }
    return best;
  }
  function cmRun(t) {
    if (!settings.autoComplete || document.activeElement !== t || t.selectionStart !== t.selectionEnd || tipOpen() || atm.open) return;
    var v = t.value, caret = t.selectionStart;
    if (v.slice(caret).split('\n')[0].trim() !== '' || inCode(v, caret)) return;   // only at the end of a line
    var line = v.slice(v.lastIndexOf('\n', caret - 1) + 1, caret);
    if (line.trim().split(/\s+/).length < 2 || /^\s*(#|```|https?:)/.test(line)) return;
    var wordList = acBox && !acBox.hidden, sp = /\s$/.test(line);
    var local = sp ? cmLocal(t) : '';
    if (local && !wordList) { cmShow(t, local); return; }
    var bi = cmBuiltin(line);                                               // finished the last word (with or without the space after it)
    if (bi) { if (wordList) hideAc(); cmShow(t, (sp ? '' : ' ') + bi); return; }
    if (wordList || cmOpen()) return;                                       // a word is already being completed inline
    if (!settings.aiOn || !aiReady() || /[.!?]\s*$/.test(line)) return;
    var before = v.slice(Math.max(0, caret - 500), caret), req = ++cmReq, endsSpace = /\s$/.test(before);
    aiCall('Continue this text with the next few words (3 to 10 words) that naturally follow, in the same voice. Reply with ONLY the continuation, without repeating any of the given text. Do not finish with a full stop unless the sentence is complete.', before, true).then(function (res) {
      if (req !== cmReq || t.selectionStart !== caret || t.value.slice(0, caret) !== v.slice(0, caret)) return;
      res = (res || '').replace(/^["'`]+|["'`]+$/g, '').replace(/\n[\s\S]*$/, '');
      if (!res || res.length > 120) return;
      if (endsSpace) res = res.replace(/^\s+/, '');
      cmShow(t, res);
    }, function () {});
  }
  function cmAccept() {
    var t = cm.ta, text = cm.text, at = cm.at;
    if (!t || t.selectionStart !== at) { cmHide(); return; }
    cmHide(); apMute = true; insertInto(t, at, at, text); apMute = false;
    t.setSelectionRange(at + text.length, at + text.length);
    if (settings.autoFix) { var c2 = t.selectionStart, l2 = t.value.lastIndexOf('\n', c2 - 1) + 1; applyGrammar(t, l2, c2); }
  }
  document.addEventListener('input', function (e) {
    var t = e.target;
    cmHide(); clearTimeout(cmTimer);
    if (!t || t.tagName !== 'TEXTAREA' || !(t.classList.contains('seg') || t.id === 'splitText') || e.isComposing || apMute || !settings.autoComplete) return;
    if (e.inputType && e.inputType.indexOf('delete') === 0) return;
    cmTimer = setTimeout(function () { cmRun(t); }, 450);
  }, true);
  document.addEventListener('keydown', function (e) {
    if (!cmOpen()) return;
    if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && !(acBox && !acBox.hidden) && !tipOpen()) { e.preventDefault(); e.stopPropagation(); cmAccept(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cmHide(); }
    else if (e.key.length === 1 || e.key === 'Enter' || e.key === 'Backspace' || e.key.indexOf('Arrow') === 0) {
      // typing the very letters of the suggestion keeps it going; anything else dismisses it
      if (e.key.length === 1 && cm.text.charAt(0) === e.key && !e.ctrlKey && !e.metaKey) return; cmHide();
    }
  }, true);
  document.addEventListener('mousedown', cmHide);
  document.addEventListener('focusout', function (e) { if (e.target === cm.ta) cmHide(); });
  window.addEventListener('scroll', cmHide, true);

  // ---- Grammar fixes (on your computer, no key needed). They run when you type a space or punctuation, and when you press Tab on a line that has a mistake.
  var GRAMMAR = [
    [/\b(\w+) \1\b/gi, function (m, w) { return /^(had|that|is|very|bye|no|so)$/i.test(w) ? m : w; }],
    [/\b(should|could|would|must|might) of\b/gi, '$1 have'],
    [/\byour welcome\b/gi, "you're welcome"],
    [/\bi (is|am being)\b/gi, 'I am'],
    [/\b(i) (are|were being)\b/gi, 'I am'],
    [/\b(i) was\b/g, 'I was'],
    [/\bi has\b/gi, 'I have'],
    [/\b(he|she|it) don't\b/gi, "$1 doesn't"],
    [/\b(he|she|it) have\b/gi, '$1 has'],
    [/\b(he|she|it) do\b/gi, '$1 does'],
    [/\b(he|she|it) go\b/gi, '$1 goes'],
    [/\b(they|we|you) (is|was)\b/gi, function (m, a, v) { return a + ' ' + (v.toLowerCase() === 'is' ? 'are' : 'were'); }],
    [/\b(they|we|you|i) (goes|does|has)\b/gi, function (m, a, v) { return a + ' ' + ({ goes: 'go', does: 'do', has: 'have' })[v.toLowerCase()]; }],
    [/\b(there|here) is (many|several|few|some|two|three|four|five) (\w+s)\b/gi, '$1 are $2 $3'],
    [/\bmore better\b/gi, 'better'], [/\bmost best\b/gi, 'best'], [/\bmuch people\b/gi, 'many people'],
    [/\bdiscuss about\b/gi, 'discuss'], [/\bi am agree\b/gi, 'I agree'], [/\bmy self\b/gi, 'myself'],
    [/\ba ((?!uni|use|usu|eu|one|once|ubiq)[aeiou]\w*)/gi, function (m, w) { return /^[A-Z]{2,}/.test(w) ? m : 'an ' + w; }],
    [/\ban ((?![aeiou]|hour|honest|honor|heir)[a-z]\w*)/gi, function (m, w) { return /^[A-Z]{2,}/.test(w) ? m : 'a ' + w; }],
    [/(\w) +([,;!?])/g, '$1$2'],
    [/([a-z]) {2,}(?=[a-z])/gi, '$1 ']
  ];
  function grammarFix(str) {
    var out = str;
    GRAMMAR.forEach(function (r) {
      out = out.replace(r[0], function () {
        var a = arguments, rep = r[1], res = typeof rep === 'function' ? rep.apply(null, a) : rep.replace(/\$(\d)/g, function (z, n) { return a[+n] == null ? '' : a[+n]; });
        if (a[0].charAt(0) !== a[0].charAt(0).toLowerCase() && res && res.charAt(0) === res.charAt(0).toLowerCase()) res = res.charAt(0).toUpperCase() + res.slice(1);
        return res;
      });
    });
    return out;
  }
  // Replaces only the part that really changed, so the caret and undo stay sensible. Returns true if something was fixed.
  function applyGrammar(t, start, caret) {
    var old = t.value.slice(start, caret), nw = grammarFix(old);
    if (nw === old) return false;
    var p = 0; while (p < old.length && p < nw.length && old.charAt(p) === nw.charAt(p)) p++;
    var q = 0; while (q < old.length - p && q < nw.length - p && old.charAt(old.length - 1 - q) === nw.charAt(nw.length - 1 - q)) q++;
    apMute = true; insertInto(t, start + p, start + old.length - q, nw.slice(p, nw.length - q)); apMute = false;
    var end = caret + (nw.length - old.length); t.setSelectionRange(end, end);
    return true;
  }
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'TEXTAREA' || !(t.classList.contains('seg') || t.id === 'splitText') || e.isComposing || apMute || !settings.autoFix) return;
    if (e.inputType !== 'insertText' || !e.data || e.data.length !== 1 || !/[ .,!?;:]/.test(e.data) || t.selectionStart !== t.selectionEnd) return;
    var caret = t.selectionStart, v = t.value, ls = v.lastIndexOf('\n', caret - 1) + 1;
    if (inCode(v, caret)) return;
    applyGrammar(t, Math.max(ls, caret - 70), caret);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
    var t = e.target;
    if (!t || t.tagName !== 'TEXTAREA' || !(t.classList.contains('seg') || t.id === 'splitText') || t.selectionStart !== t.selectionEnd) return;
    if (cmOpen() || tipOpen() || (acBox && !acBox.hidden) || atm.open) return;
    var v = t.value, caret = t.selectionStart;
    if (inCode(v, caret)) return;
    var ls = v.lastIndexOf('\n', caret - 1) + 1, from = Math.max(ls, v.lastIndexOf('. ', caret - 1) + 2 > ls ? ls : ls);
    if (applyGrammar(t, from, caret)) { e.preventDefault(); e.stopPropagation(); hint('grammar fixed \u2713  (Ctrl+Z to undo)'); }
  }, true);

  // ---- Select a whole passage and a small box asks what you want done with it.
  var sq = { el: null, ta: null, s: 0, e: 0 };
  function sqHide() { if (sq.el) sq.el.hidden = true; sq.ta = null; }
  function sqBuild() {
    var el = document.createElement('div'); el.className = 'sel-ask'; el.hidden = true;
    el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'What should I do with the selected text?');
    el.innerHTML = '<button type="button" class="sq-x" aria-label="Close">\u00d7</button>' +
      '<div class="sq-chips"><button type="button" data-i="Polish this: fix grammar, spelling and punctuation, and improve weak or repeated words. Keep the meaning, tone and length close to the original.">Polish</button>' +
      '<button type="button" data-i="Rewrite this in a formal, professional tone. Keep the meaning.">Formalize</button>' +
      '<button type="button" data-i="Rewrite this in a warm, friendly, casual tone. Keep the meaning.">Friendly</button>' +
      '<button type="button" data-i="Summarize this briefly, keeping the key points.">Summarize</button></div>' +
      '<div class="sq-ask"><input type="text" class="sq-in" placeholder="Or ask / tell me what to do\u2026" aria-label="Your question or instruction"><button type="button" class="btn hot sq-go">Go</button></div>' +
      '<div class="sq-out" hidden><div class="sq-res"></div><div class="sq-act"><button type="button" class="btn hot sq-rep">Replace</button><button type="button" class="btn sq-add">Add below</button><button type="button" class="btn sq-cp">Copy</button></div></div>';
    document.body.appendChild(el);
    var inp = el.querySelector('.sq-in'), out = el.querySelector('.sq-out'), res = el.querySelector('.sq-res');
    function go(instr) {
      if (!instr) return;
      if (!settings.aiOn || !aiReady()) { hint('add your API key in Settings \u2192 AI writing help'); return; }
      var t = sq.ta, txt = t ? t.value.slice(sq.s, sq.e) : ''; if (!txt) return;
      res.textContent = 'Working on it\u2026'; out.hidden = false; el.classList.add('busy');
      aiCall(instr, txt.slice(0, 6000)).then(function (r) {
        el.classList.remove('busy');
        // the answer goes straight into the note in place of the selected text (Ctrl+Z brings the original back)
        if (t && r && t.value.slice(sq.s, sq.e) === txt) { insertInto(t, sq.s, sq.e, r); hint('done, text replaced (Ctrl+Z to undo)'); sqHide(); } else res.textContent = r;
      }, function (err) { res.textContent = 'Could not do that: ' + (err && err.message ? err.message : 'network problem'); el.classList.remove('busy'); });
    }
    el.querySelectorAll('.sq-chips button').forEach(function (b) { b.addEventListener('click', function () { go(b.getAttribute('data-i')); }); });
    el.querySelector('.sq-go').addEventListener('click', function () { var q = inp.value.trim(); go(q ? 'Apply this to the text and return only the resulting text that should replace it: ' + q : ''); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); el.querySelector('.sq-go').click(); } else if (e.key === 'Escape') { sqHide(); if (sq.ta) sq.ta.focus(); } e.stopPropagation(); });
    el.querySelector('.sq-x').addEventListener('click', function () { sqHide(); });
    el.querySelector('.sq-rep').addEventListener('click', function () { var t = sq.ta; if (!t || !res.textContent) return; insertInto(t, sq.s, sq.e, res.textContent); hint('text replaced (Ctrl+Z to undo)'); sqHide(); });
    el.querySelector('.sq-add').addEventListener('click', function () { var t = sq.ta; if (!t || !res.textContent) return; insertInto(t, sq.e, sq.e, '\n\n' + res.textContent); hint('added below'); sqHide(); });
    el.querySelector('.sq-cp').addEventListener('click', function () { try { navigator.clipboard.writeText(res.textContent); hint('copied'); } catch (e) {} });
    sq.el = el; return el;
  }
  // The box opens only when the AI button in the format tray is clicked (it no longer pops up by itself).
  function sqCheck() {
    var t = document.activeElement;
    if (!t || t.tagName !== 'TEXTAREA' || !(t.classList.contains('seg') || t.id === 'splitText')) return;
    var s0 = t.selectionStart, e0 = t.selectionEnd, v = t.value, sel = v.slice(s0, e0);
    if (!sel.trim()) return;
    var el = sq.el || sqBuild();
    if (sq.ta !== t || sq.s !== s0 || sq.e !== e0) { el.querySelector('.sq-out').hidden = true; el.querySelector('.sq-in').value = ''; }
    sq.ta = t; sq.s = s0; sq.e = e0;
    el.hidden = false;
    var pt = caretPoint(t, e0), w = el.offsetWidth, h = el.offsetHeight;
    var top = pt.y + 10; if (top + h > window.innerHeight - 8) top = Math.max(60, pt.y - h - 40);
    el.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, pt.x - 20)) + 'px';
    el.style.top = Math.round(top) + 'px';
    var inp = el.querySelector('.sq-in'); if (inp) inp.focus();
  }
  var aiTrayBtn = document.getElementById('aiSelBtn');
  if (aiTrayBtn) aiTrayBtn.addEventListener('click', function () { sqCheck(); hideFmtBar(); });
  document.addEventListener('input', function (e) { if (sq.el && !sq.el.hidden && !sq.el.contains(e.target)) sqHide(); });
  document.addEventListener('mousedown', function (e) { if (sq.el && !sq.el.hidden && !sq.el.contains(e.target) && !(e.target.classList && e.target.classList.contains('seg'))) sqHide(); });

  // The reminder / date form that opens from the @ menu.
  function openAtForm(kind) {
    var ta = atm.ta;
    var start = atm.start;
    var end = ta.selectionStart;
    var v = ta.value;
    var ls = start === 0 ? 0 : v.lastIndexOf('\n', start - 1) + 1;
    var le = v.indexOf('\n', end);
    if (le === -1) le = v.length;
    var line = v.slice(ls, start) + v.slice(end, le);
    var p = parseLine(line);
    var body = (p ? p.body : line).trim().replace(/^#{1,6}\s+/, '').replace(/\u23f0.*$/, '').trim();
    var noteId = noteIdFor(ta);
    var when = body ? parseWhen(body, new Date()) : null;
    if (!when) { when = new Date(); when.setMinutes(0, 0, 0); when.setHours(when.getHours() + 1); }

    atm.form = true;
    atBox.textContent = '';
    var form = document.createElement('div');
    form.className = 'at-form';
    var h = document.createElement('h3');
    h.textContent = kind === 'remind' ? 'Set a reminder' : 'Pick a date';
    form.appendChild(h);

    var titleIn = document.createElement('input');
    titleIn.type = 'text';
    titleIn.className = 'ask-time';
    titleIn.value = body;
    titleIn.placeholder = 'What should I remind you about?';
    var when1 = document.createElement('input');
    when1.className = 'ask-time';
    if (kind === 'remind') { when1.type = 'datetime-local'; when1.value = toLocalInput(when.getTime()); }
    else { when1.type = 'date'; when1.value = toLocalInput(when.getTime()).slice(0, 10); }
    when1.setAttribute('aria-label', kind === 'remind' ? 'Date and time' : 'Date');
    var lead = leadSelect(settings.remindLead);
    var rep = repeatSelect(body ? parseRepeat(body) : '');
    var msg = document.createElement('p');
    msg.className = 'at-msg';
    msg.setAttribute('role', 'alert');

    function lab(text, el) {
      var l = document.createElement('label');
      l.textContent = text;
      l.appendChild(el);
      return l;
    }
    if (kind === 'remind') form.appendChild(lab('Remind me about', titleIn));
    form.appendChild(lab(kind === 'remind' ? 'Date and time' : 'Date', when1));
    if (kind === 'remind') { form.appendChild(lab('Heads-up', lead)); form.appendChild(lab('Repeat', rep)); }
    form.appendChild(msg);

    function done() {
      var picked = new Date(when1.value);
      if (kind === 'remind') {
        var t = picked.getTime();
        if (!isFinite(t)) { msg.textContent = 'Pick a date and time.'; return; }
        if (t <= Date.now()) { msg.textContent = 'That time has already passed. Pick a later time.'; return; }
        var title = titleIn.value.trim() || 'Reminder';
        var label = '\u23f0 ' + formatWhen(t);
        closeAt();
        insertInto(ta, start, end, label);
        // The reminder is keyed to the line as it now reads, so the app does not ask about the same line again.
        var v2 = ta.value;
        var caret = ta.selectionStart;
        var s2 = caret === 0 ? 0 : v2.lastIndexOf('\n', caret - 1) + 1;
        var e2 = v2.indexOf('\n', caret);
        if (e2 === -1) e2 = v2.length;
        var p2 = parseLine(v2.slice(s2, e2));
        var line2 = (p2 ? p2.body : v2.slice(s2, e2)).trim().replace(/^#{1,6}\s+/, '');
        addReminder(noteId, title, t, reminderKey(noteId, line2), parseInt(lead.value, 10) || 0, rep.value);
      } else {
        if (isNaN(picked.getTime())) { msg.textContent = 'Pick a date.'; return; }
        var parts = when1.value.split('-');
        closeAt();
        insertInto(ta, start, end, niceDate(new Date(+parts[0], +parts[1] - 1, +parts[2])));
      }
    }
    var actions = document.createElement('div');
    actions.className = 'ask-actions';
    var cancel = askButton('Cancel', function () { closeAt(); ta.focus(); });
    var ok = askButton(kind === 'remind' ? 'Add reminder' : 'Insert date', done, true);
    actions.appendChild(cancel);
    actions.appendChild(ok);
    form.appendChild(actions);
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeAt(); ta.focus(); }
      else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'SELECT') { e.preventDefault(); done(); }
    });
    atBox.appendChild(form);
    placeAt();
    (kind === 'remind' && !body ? titleIn : when1).focus();
  }

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || t.tagName !== 'TEXTAREA' || !(t.classList.contains('seg') || t.id === 'splitText') || e.isComposing) return;
    if (atm.open && !atm.form && atm.ta === t) { refreshAt(); return; }
    if (e.inputType === 'insertText' && e.data && e.data.charAt(e.data.length - 1) === '@') {
      var caret = t.selectionStart;
      var before = t.value.charAt(caret - 2);
      if (caret === 1 || before === '' || /\s/.test(before)) openAt(t, caret - 1);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (!atm.open || atm.form) return;
    if (e.target !== atm.ta) { closeAt(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); e.stopImmediatePropagation();
      atm.index = (atm.index + (e.key === 'ArrowDown' ? 1 : atm.items.length - 1)) % atm.items.length;
      paintAt();
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault(); e.stopImmediatePropagation();
      chooseAt();
    } else if (e.key === 'Escape') {
      e.preventDefault(); e.stopImmediatePropagation();
      closeAt();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
      setTimeout(function () { if (atm.open && !atm.form) refreshAt(); }, 0);
    }
  }, true);
  document.addEventListener('mousedown', function (e) { if (atm.open && atBox && !atBox.contains(e.target)) closeAt(); });
  window.addEventListener('scroll', function (e) { if (atm.open && !atm.form && atBox && !atBox.contains(e.target)) closeAt(); }, true);
  window.addEventListener('resize', function () { if (atm.open) closeAt(); });

  // ---- note links: [[Another note]] (or [[Another note|shown text]]) points at the note with that title
  function unesc(x) { return String(x).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
  function noteByTitle(t) {
    var k = String(t || '').trim().toLowerCase();
    if (!k) return null;
    var i;
    for (i = 0; i < notes.length; i++) if (titleOf(notes[i], true).toLowerCase() === k) return notes[i];
    for (i = 0; i < notes.length; i++) if (titleOf(notes[i]).toLowerCase() === k) return notes[i];
    // a note with its own title can still be reached by its first line
    for (i = 0; i < notes.length; i++) if (notes[i].title && titleOf(notes[i], true, true).toLowerCase() === k) return notes[i];
    return null;
  }
  function linksOf(note) {
    var out = [];
    var re = /\[\[([^\[\]\n]+?)\]\]/g;
    var m;
    var text = (note && note.text) || '';
    while ((m = re.exec(text))) {
      var p = m[1].split('|');
      var target = p[0].trim();
      if (target) out.push({ start: m.index, end: m.index + m[0].length, target: target, label: (p[1] || p[0]).trim() });
    }
    ((note && note.hl) || []).forEach(function (id) {
      var o = getNote(id);
      if (o) out.push({ start: -1, end: -1, target: titleOf(o, true), label: titleOf(o), nid: id, hidden: true });
    });
    return out;
  }
  // The note a link points at (links drawn in the Graph carry the note's id, typed [[links]] go by title).
  function linkNote(l) { return l.nid ? getNote(l.nid) : noteByTitle(l.target); }
  function backlinksOf(note) {
    var out = [];
    notes.forEach(function (n) {
      if (n.id === note.id) return;
      var hit = linksOf(n).some(function (l) { var t = linkNote(l); return t && t.id === note.id; });
      if (hit) out.push(n);
    });
    return out;
  }
  // Open a note by its title (creating it when it does not exist yet). where: 'here' | 'pane'
  function openNoteLink(title, where, slot) {
    var n = noteByTitle(title);
    if (!n) {
      n = { id: uid(), text: title, updated: Date.now(), color: '', pinned: false, group: filterGroup || '', images: {}, order: topOrder() };
      notes.push(n);
      saveSoon();
      hint('created a new note called “' + title + '”');
    }
    if (where === 'pane') openInPane(n.id);
    else if (typeof slot === 'number') setPaneNote(slot, n.id);
    else select(n.id);
  }
  function linkAtCaret(ta) {
    var pos = ta.selectionStart;
    var ls = linksOf({ text: ta.value });
    for (var i = 0; i < ls.length; i++) if (pos >= ls[i].start && pos <= ls[i].end) return ls[i];
    return null;
  }
  els.doc.addEventListener('click', function (e) {
    if (!(e.ctrlKey || e.metaKey) || !e.target || e.target.tagName !== 'TEXTAREA') return;
    var l = linkAtCaret(e.target);
    if (!l) return;
    e.preventDefault();
    openNoteLink(l.target, e.shiftKey ? 'pane' : 'here');
  });
  els.md.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a.wikilink') : null;
    if (!a) return;
    e.preventDefault();
    openNoteLink(a.getAttribute('data-title'), e.shiftKey ? 'pane' : 'here');
  });

  // The strip under the toolbar: where this note points, and which notes point at it.
  var nlKey = '';
  function renderNoteLinks() {
    var note = getNote(activeId);
    var box = els.nlinks;
    if (!note) { box.hidden = true; return; }
    var seen = {};
    var outs = [];
    linksOf(note).forEach(function (l) {
      var t = linkNote(l);
      var k = t ? t.id : l.target.toLowerCase();
      if (seen[k]) return;
      seen[k] = 1;
      if (t && t.id === note.id) return;
      outs.push({ title: t ? titleOf(t, true) : l.target, note: t });
    });
    var backs = backlinksOf(note);
    var key = activeId + '|' + outs.map(function (o) { return o.title + (o.note ? '+' : '-'); }).join(',') + '|' + backs.map(function (b) { return b.id + titleOf(b); }).join(',');
    if (key === nlKey) return;
    nlKey = key;
    box.textContent = '';
    box.hidden = !outs.length && !backs.length;
    if (box.hidden) return;
    function row(label, items, onclick) {
      if (!items.length) return;
      var r = document.createElement('div');
      r.className = 'nl-row';
      var lb = document.createElement('span');
      lb.className = 'nl-label';
      lb.textContent = label;
      r.appendChild(lb);
      items.forEach(function (it) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'nl-chip' + (it.missing ? ' missing' : '');
        b.textContent = it.title;
        b.title = it.missing ? 'This note does not exist yet. Click to create it.' : 'Open (Shift+click: open in a new pane)';
        b.addEventListener('click', function (ev) { onclick(it, ev); });
        r.appendChild(b);
      });
      box.appendChild(r);
    }
    row('Links to', outs.map(function (o) { return { title: o.title, missing: !o.note }; }), function (it, ev) { openNoteLink(it.title, ev.shiftKey ? 'pane' : 'here'); });
    row('Linked from', backs.map(function (b) { return { title: titleOf(b, true), id: b.id }; }), function (it, ev) { if (ev.shiftKey) openInPane(it.id); else select(it.id); });
  }

  // The "link to a note" picker (toolbar button, or type [[ in a note).
  var nl = { pending: null };
  function buildNlinkPanel() {
    var p = els.nlinkPanel;
    p.textContent = '';
    var q = document.createElement('input');
    q.type = 'search';
    q.className = 'nl-search';
    q.placeholder = 'Find a note to link to…';
    q.setAttribute('aria-label', 'Find a note to link to');
    var list = document.createElement('div');
    list.className = 'nl-list';
    p.appendChild(q);
    p.appendChild(list);
    function draw() {
      var term = q.value.trim().toLowerCase();
      list.textContent = '';
      var items = sorted().filter(function (n) { return n.id !== activeId && (!term || n.text.toLowerCase().indexOf(term) !== -1); }).slice(0, 40);
      items.forEach(function (n) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'nl-pick';
        b.textContent = titleOf(n, true);
        b.addEventListener('click', function () { chooseLink(titleOf(n, true)); });
        list.appendChild(b);
      });
      if (term) {
        var mk = document.createElement('button');
        mk.type = 'button';
        mk.className = 'nl-pick nl-new';
        mk.textContent = 'Link to a new note “' + q.value.trim() + '”';
        mk.addEventListener('click', function () { chooseLink(q.value.trim()); });
        list.appendChild(mk);
      }
      if (!list.firstChild) { var em = document.createElement('p'); em.className = 'nl-empty'; em.textContent = 'No other notes yet. Type a name to link to a new one.'; list.appendChild(em); }
    }
    q.addEventListener('input', draw);
    q.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); var f = list.querySelector('.nl-pick'); if (f) f.click(); }
      else if (e.key === 'Escape') { e.stopPropagation(); closeNlink(true); }
    });
    draw();
    return q;
  }
  function closeNlink(refocus) {
    els.nlinkPanel.hidden = true;
    els.nlinkBtn.setAttribute('aria-expanded', 'false');
    var pend = nl.pending;
    nl.pending = null;
    if (refocus && pend && pend.ta) pend.ta.focus();
  }
  function openNlink(pending) {
    closePanels(els.nlinkPanel);
    var ta = pending && pending.ta ? pending.ta : (lastEditable && document.body.contains(lastEditable) ? lastEditable : els.text);
    nl.pending = pending || { ta: ta, start: ta.selectionStart, end: ta.selectionEnd };
    var q = buildNlinkPanel();
    els.nlinkPanel.hidden = false;
    els.nlinkBtn.setAttribute('aria-expanded', 'true');
    q.focus();
  }
  function chooseLink(title) {
    var pend = nl.pending;
    var ta = pend && pend.ta ? pend.ta : els.text;
    var clean = title.replace(/[\[\]|]/g, '').trim();
    if (!clean) return;
    var start = pend ? pend.start : ta.selectionStart;
    var end = pend && pend.end != null ? pend.end : ta.selectionEnd;
    var sel = ta.value.slice(start, end);
    var text = '[[' + clean + (sel && !pend.typed && sel.trim().toLowerCase() !== clean.toLowerCase() ? '|' + sel.replace(/[\[\]|\n]/g, ' ').trim() : '') + ']]';
    closeNlink(false);
    ta.focus();
    ta.setSelectionRange(start, end);
    var ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (err) {}
    if (!ok) {
      ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
      ta.setSelectionRange(start + text.length, start + text.length);
      textChanged();
    }
    if (!noteByTitle(clean)) hint('that note does not exist yet: Ctrl+click the link to create it');
  }
  els.nlinkBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
  els.nlinkBtn.addEventListener('click', function () {
    if (!els.nlinkPanel.hidden) { closeNlink(true); return; }
    openNlink(null);
  });
  // typing [[ opens the picker
  els.doc.addEventListener('input', function (e) {
    var ta = e.target;
    if (!ta || ta.tagName !== 'TEXTAREA' || e.data !== '[') return;
    var pos = ta.selectionStart;
    if (ta.value.slice(pos - 2, pos) !== '[[') return;
    openNlink({ ta: ta, start: pos - 2, end: pos, typed: true });
  });
  document.addEventListener('mousedown', function (e) {
    if (!els.nlinkPanel.hidden && !e.target.closest('.theme-wrap')) closeNlink(false);
  });

  // ---- panes: up to four notes on the screen at once, and a strip of tabs for the notes you have open
  var PANES_KEY = 'notepad.panes.v2' + profSuffix(profiles.current);
  var MAX_PANES = 4;
  var split = { id: null };   // older code paths look at this
  var panes = { ids: [], focus: 0, tabs: [], collapsed: {} };
  try {
    var pd = JSON.parse(localStorage.getItem(PANES_KEY) || '{}');
    var strs = function (a) { return Array.isArray(a) ? a.filter(function (x) { return typeof x === 'string'; }) : []; };
    panes.ids = strs(pd.ids).slice(0, MAX_PANES);
    panes.tabs = strs(pd.tabs).slice(0, 40);
    panes.focus = Math.max(0, Math.min(panes.ids.length - 1, +pd.focus || 0));
    if (pd.collapsed && typeof pd.collapsed === 'object') Object.keys(pd.collapsed).forEach(function (k) { if (pd.collapsed[k]) panes.collapsed[k] = true; });
  } catch (e) {}
  function savePanes() { try { localStorage.setItem(PANES_KEY, JSON.stringify(panes)); } catch (e) {} }
  function addTab(id) { if (panes.tabs.indexOf(id) < 0) panes.tabs.push(id); }


  // Tabs of one project always sit together. A project's block sits where its first tab was.
  function groupTabs() {
    var order = [], buckets = {};
    panes.tabs.forEach(function (id) {
      var n = getNote(id), g = n && n.group ? n.group : '';
      var key = g ? 'g:' + g : 'n:' + id;
      if (!buckets[key]) { buckets[key] = []; order.push(key); }
      buckets[key].push(id);
    });
    panes.tabs = [].concat.apply([], order.map(function (k) { return buckets[k]; }));
  }
  function tabGroupOf(id) { var n = getNote(id); return n && n.group ? n.group : ''; }
  function moveNoteToGroup(id, g, quiet) {
    var n = getNote(id);
    if (!n || (n.group || '') === (g || '')) return;
    g = cleanGroupName(g);
    n.group = g ? (findGroup(g) || g) : '';
    if (n.group && groups.indexOf(n.group) === -1) groups.push(n.group);
    n.updated = Date.now();
    if (panes.tabs.indexOf(id) >= 0) { groupTabs(); savePanes(); tabSig = ''; }
    saveSoon();
    if (quiet) return;
    renderNoteChrome(); renderGroupBar(); renderList();
  }
  // Put a tab before/after another one, adopting that neighbour's project (or none).
  function moveTab(id, targetId, after) {
    if (id === targetId) return;
    var i = panes.tabs.indexOf(id);
    if (i < 0 || panes.tabs.indexOf(targetId) < 0) return;
    panes.tabs.splice(i, 1);
    var t = panes.tabs.indexOf(targetId);
    panes.tabs.splice(t + (after ? 1 : 0), 0, id);
    moveNoteToGroup(id, tabGroupOf(targetId));
    savePanes(); tabSig = ''; renderPanes();
  }
  function moveTabToEnd(id, g) {
    var i = panes.tabs.indexOf(id);
    if (i < 0) return;
    panes.tabs.splice(i, 1); panes.tabs.push(id);
    moveNoteToGroup(id, g || '');
    savePanes(); tabSig = ''; renderPanes();
  }
  // Move a whole project block before/after the block that holds the target tab.
  function moveGroupBlock(g, targetId, after) {
    var mine = panes.tabs.filter(function (id) { return tabGroupOf(id) === g; });
    if (!mine.length || mine.indexOf(targetId) >= 0) return;
    var tg = tabGroupOf(targetId);
    var rest = panes.tabs.filter(function (id) { return mine.indexOf(id) < 0; });
    var block = tg ? rest.filter(function (id) { return tabGroupOf(id) === tg; }) : [targetId];
    var at = after ? rest.indexOf(block[block.length - 1]) + 1 : rest.indexOf(block[0]);
    Array.prototype.splice.apply(rest, [at, 0].concat(mine));
    panes.tabs = rest;
    savePanes(); tabSig = ''; renderPanes();
  }
  function shiftTab(id, dir) {
    var g = tabGroupOf(id);
    var block = panes.tabs.filter(function (x) { return tabGroupOf(x) === g; });
    var bi = block.indexOf(id), to = block[bi + dir];
    if (g && to) moveTab(id, to, dir > 0);
    else {                                                    // at the edge of its project (or ungrouped): hop over the neighbour block
      var i = panes.tabs.indexOf(id), nb = panes.tabs[i + dir];
      if (nb) moveTab(id, nb, dir > 0);
    }
  }
  function newTabIn(g) {
    newNote(true, g || '', true);
    if (g && panes.collapsed[g]) { delete panes.collapsed[g]; savePanes(); }
  }
  function toggleCollapse(g) {
    if (panes.collapsed[g]) delete panes.collapsed[g]; else panes.collapsed[g] = true;
    savePanes(); tabSig = ''; renderTabs();
  }
  function closeMany(ids) { ids.forEach(function (id) { closeTab(id); }); }

  // A small right-click menu for the tab bar. items: [label, fn] | ['-'] | [label, fn, {dot: group, current: bool}] 
  var tabCtx = null;
  function closeTabCtx() { if (tabCtx) { tabCtx.remove(); tabCtx = null; } }
  function openTabCtx(x, y, items) {
    closeTabCtx();
    var m = document.createElement('div');
    m.className = 'tab-ctx';
    m.setAttribute('role', 'menu');
    items.forEach(function (it) {
      if (it[0] === '-') { var hr = document.createElement('hr'); hr.className = 'menu-sep'; m.appendChild(hr); return; }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'menu-item' + (it[2] && it[2].current ? ' current' : '');
      b.setAttribute('role', 'menuitem');
      if (it[2] && it[2].dot) { var d = document.createElement('span'); d.className = 'tc-dot'; d.style.background = colorOf({ id: '', group: it[2].dot }); b.appendChild(d); }
      var t = document.createElement('span'); t.textContent = it[0]; b.appendChild(t);
      if (it[2] && it[2].off) b.disabled = true;
      b.addEventListener('click', function () { closeTabCtx(); it[1](); });
      m.appendChild(b);
    });
    document.body.appendChild(m);
    var r = m.getBoundingClientRect();
    m.style.left = Math.max(6, Math.min(x, window.innerWidth - r.width - 6)) + 'px';
    m.style.top = Math.max(6, Math.min(y, window.innerHeight - r.height - 6)) + 'px';
    tabCtx = m;
    var first = m.querySelector('.menu-item:not(:disabled)'); if (first) first.focus();
  }
  document.addEventListener('mousedown', function (e) { if (tabCtx && !e.target.closest('.tab-ctx')) closeTabCtx(); }, true);
  document.addEventListener('keydown', function (e) {
    if (!tabCtx) return;
    if (e.key === 'Escape') { e.preventDefault(); closeTabCtx(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      var bs = Array.prototype.slice.call(tabCtx.querySelectorAll('.menu-item:not(:disabled)'));
      var i = bs.indexOf(document.activeElement);
      bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus();
    }
  }, true);
  window.addEventListener('blur', closeTabCtx);
  window.addEventListener('resize', closeTabCtx);

  function tabMenu(id, x, y) {
    var n = getNote(id); if (!n) return;
    var g = tabGroupOf(id);
    var items = [
      ['Open in a split pane', function () { openInPane(id); }],
      ['New note beside this one' + (g ? ' (in ' + g + ')' : ''), function () { newTabIn(g); }],
      ['Duplicate', function () { select(id); duplicateNote(); }],
      ['-'],
      ['Move to project', function () {}, { off: true }],
      [UNGROUPED, function () { moveNoteToGroup(id, ''); }, { current: !g }]
    ];
    allGroups().forEach(function (pg) { items.push([pg, function () { moveNoteToGroup(id, pg); }, { dot: pg, current: pg === g }]); });
    items.push(['New project…', function () { groupPrompt('New project for this note', '', function (v) { moveNoteToGroup(id, v); }); }]);
    items.push(['-']);
    items.push(['Move tab left', function () { shiftTab(id, -1); }, { off: panes.tabs.indexOf(id) === 0 }]);
    items.push(['Move tab right', function () { shiftTab(id, 1); }, { off: panes.tabs.indexOf(id) === panes.tabs.length - 1 }]);
    items.push(['-']);
    items.push([n.pinned ? 'Unpin tab' : 'Pin tab', function () { togglePin(id); }]);
    items.push(['Reopen closed tab', function () { reopenTab(); }, { off: !closedTabs.length }]);
    items.push(['-']);
    items.push(['Close tab', function () { closeTab(id); }]);
    items.push(['Close other tabs', function () { closeMany(panes.tabs.filter(function (x) { return x !== id; })); }, { off: panes.tabs.length < 2 }]);
    items.push(['Close tabs to the right', function () { closeMany(panes.tabs.slice(panes.tabs.indexOf(id) + 1)); }, { off: panes.tabs.indexOf(id) === panes.tabs.length - 1 }]);
    openTabCtx(x, y, items);
  }
  function groupMenu(g, x, y) {
    var ids = panes.tabs.filter(function (id) { return tabGroupOf(id) === g; });
    var all = notes.filter(function (n) { return n.group === g; });
    var items = [
      ['New note in “' + g + '”', function () { newTabIn(g); }],
      [panes.collapsed[g] ? 'Expand tabs' : 'Collapse tabs', function () { toggleCollapse(g); }],
      ['Open all notes of this project (' + all.length + ')', function () { all.forEach(function (n) { addTab(n.id); }); delete panes.collapsed[g]; savePanes(); tabSig = ''; renderPanes(); }, { off: all.length <= ids.length }],
      ['-'],
      ['Rename project…', function () { groupPrompt('Rename this project', g, function (v) { renameGroup(g, v); }); }],
      ['Move project left', function () { var first = ids[0], i = panes.tabs.indexOf(first); if (i > 0) moveGroupBlock(g, panes.tabs[i - 1], false); }, { off: panes.tabs.indexOf(ids[0]) === 0 }],
      ['Move project right', function () { var last = ids[ids.length - 1], i = panes.tabs.indexOf(last); if (i < panes.tabs.length - 1) moveGroupBlock(g, panes.tabs[i + 1], true); }, { off: panes.tabs.indexOf(ids[ids.length - 1]) === panes.tabs.length - 1 }],
      ['-'],
      ['Take tabs out of the project', function () { ids.forEach(function (id) { moveNoteToGroup(id, ''); }); }],
      ['Close this project’s tabs', function () { closeMany(ids); }, { off: ids.length >= panes.tabs.length }]
    ];
    openTabCtx(x, y, items);
  }

  function cleanPanes() {
    var seen = {};
    panes.tabs = panes.tabs.filter(function (id) { if (seen[id] || !getNote(id)) return false; seen[id] = 1; return true; });
    groupTabs();
    seen = {};
    var focusId = panes.ids[panes.focus];
    panes.ids = panes.ids.filter(function (id) { if (seen[id] || !getNote(id)) return false; seen[id] = 1; return true; }).slice(0, MAX_PANES);
    if (!panes.ids.length) panes.ids = [activeId];
    var at = panes.ids.indexOf(activeId);
    if (at < 0) {
      var f = focusId ? panes.ids.indexOf(focusId) : -1;
      panes.focus = f >= 0 ? f : Math.min(panes.focus, panes.ids.length - 1);
      panes.ids[panes.focus] = activeId;
    } else panes.focus = at;
    panes.ids.forEach(addTab);
  }

  // Called when a note becomes the one being edited: it lands in the focused pane (or its own pane, if it already has one).
  function trackPane(id) {
    if (typeof panes !== 'object' || !panes) return;
    var at = panes.ids.indexOf(id);
    if (at >= 0) panes.focus = at;
    else if (panes.ids.length) panes.ids[Math.min(panes.focus, panes.ids.length - 1)] = id;
    else panes.ids = [id];
    if (!skipTab) addTab(id);
    savePanes();
  }

  function newFreshNote() {
    var fresh = { id: uid(), text: '', updated: Date.now(), color: '', pinned: false, group: filterGroup || '', images: {}, order: topOrder() };
    notes.push(fresh);
    saveSoon();
    setTimeout(renderList, 0);
    return fresh.id;
  }
  function pickOtherNote() {
    var shown = {};
    panes.ids.forEach(function (id) { shown[id] = 1; });
    var open = panes.tabs.filter(function (id) { return !shown[id] && getNote(id); })[0];
    if (open) return open;
    var rest = sorted().filter(function (n) { return !shown[n.id]; })[0];
    return rest ? rest.id : newFreshNote();
  }

  function setPaneCount(n) {
    n = Math.max(1, Math.min(MAX_PANES, n));
    cleanPanes();
    while (panes.ids.length > n) {
      var drop = panes.ids.length - 1;
      if (drop === panes.focus) drop--;
      panes.ids.splice(drop, 1);
      if (drop < panes.focus) panes.focus--;
    }
    while (panes.ids.length < n) panes.ids.push(pickOtherNote());
    panes.ids.forEach(addTab);
    savePanes();
    renderPanes();
    if (n > 1) hint(n + ' panes. Click a pane to edit it. Shift+click a note in the list to open it in a new pane.');
    else els.text.focus();
  }
  function setSplit(on) { setPaneCount(on ? 2 : 1); }

  function openInPane(id) {
    if (!getNote(id)) return;
    cleanPanes();
    if (panes.ids.indexOf(id) >= 0) { select(id); return; }
    if (panes.ids.length < MAX_PANES) panes.ids.push(id);
    else {
      var r = panes.ids.length - 1;
      if (r === panes.focus) r--;
      panes.ids[r] = id;
    }
    addTab(id);
    savePanes();
    renderPanes();
  }
  function openInSplit(id) { openInPane(id); }

  // Show note `id` in the (not being edited) pane at `slot`. If it is already open in another pane, the two swap.
  function setPaneNote(slot, id) {
    if (!getNote(id) || slot === panes.focus) { if (slot === panes.focus && getNote(id)) select(id); return; }
    var at = panes.ids.indexOf(id);
    if (at >= 0 && at !== slot) {
      if (at === panes.focus) { select(id); return; }
      var tmp = panes.ids[slot];
      panes.ids[slot] = id;
      panes.ids[at] = tmp;
    } else panes.ids[slot] = id;
    addTab(id);
    savePanes();
    renderPanes();
  }

  function closePane(slot) {
    if (panes.ids.length <= 1) return;
    panes.ids.splice(slot, 1);
    if (slot < panes.focus) panes.focus--;
    panes.focus = Math.min(panes.focus, panes.ids.length - 1);
    savePanes();
    renderPanes();
  }

  // Like Chrome: remember closed tabs so Ctrl+Shift+T brings the last one back.
  var closedTabs = [];
  function reopenTab() {
    while (closedTabs.length) {
      var id = closedTabs.pop();
      if (getNote(id) && panes.tabs.indexOf(id) < 0) {
        addTab(id); groupTabs(); savePanes(); tabSig = '';
        select(id); renderPanes();
        hint('reopened ' + titleOf(getNote(id)));
        return;
      }
    }
    hint('no closed tabs to reopen');
  }
  // Ctrl+Tab style switching: dir = +1 / -1 (wraps round), or an index for Ctrl+1..9.
  function visibleTabIds() { return panes.tabs.filter(function (id) { return getNote(id); }); }
  function openTabById(id) {
    var g = tabGroupOf(id);
    if (g && panes.collapsed[g]) { delete panes.collapsed[g]; savePanes(); tabSig = ''; }
    select(id);
  }
  function cycleTab(dir) {
    var ids = visibleTabIds();
    if (ids.length < 2) return;
    var i = ids.indexOf(activeId);
    openTabById(ids[(i + dir + ids.length) % ids.length]);
  }
  function gotoTab(n) {
    var ids = visibleTabIds();
    if (!ids.length) return;
    openTabById(n === 9 ? ids[ids.length - 1] : ids[Math.min(n, ids.length) - 1]);
  }
  function closeTab(id) {
    var i = panes.tabs.indexOf(id);
    if (i < 0) return;
    if (panes.tabs.length <= 1) { hint('that is the only open tab'); return; }
    closedTabs.push(id); if (closedTabs.length > 25) closedTabs.shift();
    panes.tabs.splice(i, 1);
    var at = panes.ids.indexOf(id);
    if (at >= 0) {
      var repl = null;
      for (var d = 0; d < panes.tabs.length && !repl; d++) {
        var a = panes.tabs[i - 1 - d];
        var b = panes.tabs[i + d];
        if (a && panes.ids.indexOf(a) < 0) repl = a;
        else if (b && panes.ids.indexOf(b) < 0) repl = b;
      }
      var wasFocus = at === panes.focus;
      if (repl) panes.ids[at] = repl;
      else if (panes.ids.length > 1) { panes.ids.splice(at, 1); if (at < panes.focus) panes.focus--; }
      panes.focus = Math.max(0, Math.min(panes.focus, panes.ids.length - 1));
      savePanes();
      if (wasFocus) { select(panes.ids[panes.focus]); return; }
    }
    savePanes();
    renderPanes();
  }

  // Each pane that is not being edited shows its note as a page. Click it to edit it with all the tools.
  var paneCards = [];
  function lineFill(div, text) {
    div.textContent = '';
    var re = /\[\[([^\[\]\n]+?)\]\]/g;
    var last = 0;
    var m;
    while ((m = re.exec(text))) {
      if (m.index > last) div.appendChild(document.createTextNode(text.slice(last, m.index)));
      var p = m[1].split('|');
      var a = document.createElement('span');
      a.className = 'wikilink' + (noteByTitle(p[0]) ? '' : ' missing');
      a.setAttribute('data-title', p[0].trim());
      a.textContent = m[0];
      div.appendChild(a);
      last = m.index + m[0].length;
    }
    if (last < text.length) div.appendChild(document.createTextNode(text.slice(last)));
  }
  function paintView(v, cur) {
    var key = cur.id + '|' + cur.updated + '|' + (cur.text || '').length + '|' + Object.keys(cur.images || {}).length + '|' + notes.length;
    if (v._key === key) return;
    v._key = key;
    v.textContent = '';
    var f = fontOf(cur.font);
    v.style.fontFamily = f.css;
    var buf = [];
    var idx = 0;
    function flush() {
      var d = document.createElement('div');
      d.className = 'sv-text';
      d.setAttribute('data-part', String(idx++));
      lineFill(d, buf.join('\n'));
      v.appendChild(d);
      buf = [];
    }
    var svLines = (cur.text || '').split('\n');
    var svSkip = 0;
    svLines.forEach(function (l, li) {
      if (li < svSkip) return;
      var tl = tableRunLength(svLines, li);
      if (tl) {
        flush();
        var tbox = document.createElement('div');
        tbox.className = 'blk tbl sv-blk';
        tbox.innerHTML = '<div class="tbl-wrap">' + tableHtml(tableRows(svLines.slice(li, li + tl))).replace('<table class="md-table">', '<table class="tbl-t">') + '</div>';
        v.appendChild(tbox);
        svSkip = li + tl;
        return;
      }
      var m = IMG_LINE.exec(l);
      var lm = LINK_LINE.exec(l);
      if (m && cur.images && cur.images[m[2]]) {
        flush();
        var fig = document.createElement('figure');
        fig.className = 'blk sv-blk' + (isBeside(m[2]) ? ' beside' : '');
        var im = document.createElement('img');
        im.src = cur.images[m[2]];
        im.alt = /^sketch/i.test(m[1]) ? 'Sketch' : 'Picture';
        var wm = /\|(\d{2,4})$/.exec(m[1]);
        if (wm) { im.style.width = wm[1] + 'px'; fig.classList.add('sized'); }
        fig.appendChild(im);
        v.appendChild(fig);
      } else if (lm) {
        flush();
        var box = document.createElement('div');
        box.className = 'blk lnk sv-blk';
        var a = document.createElement('a');
        a.className = 'lnk-a link-chip';
        a.href = lm[2];
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.title = lm[2];
        a.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-link"/></svg>';
        var sp = document.createElement('span');
        sp.textContent = lm[1];
        a.appendChild(sp);
        box.appendChild(a);
        v.appendChild(box);
      } else buf.push(l);
    });
    flush();
  }

  function makeCard(slot) {
    var c = document.createElement('section');
    c.className = 'sheet split-sheet pane-card';
    c.innerHTML = '<div class="split-bar"><select class="ask-time pane-pick" aria-label="Note shown in this pane"></select>' +
      '<button class="chip icon pane-edit" type="button" title="Edit this note" aria-label="Edit this note"><svg class="ic" aria-hidden="true"><use href="#i-edit"/></svg></button>' +
      '<button class="chip icon pane-x" type="button" aria-label="Close this pane" title="Close this pane"><svg class="ic" aria-hidden="true"><use href="#i-x"/></svg></button></div>' +
      '<div class="split-view" tabindex="0" role="button" aria-label="Click to edit this note with all the tools."></div>' +
      '<div class="sheet-foot"><span class="counts pane-count"></span><span class="counts split-tip">Click the note to edit it</span></div>';
    c._pick = c.querySelector('.pane-pick');
    c._view = c.querySelector('.split-view');
    c._count = c.querySelector('.pane-count');
    c._slot = slot;
    c._pick.addEventListener('change', function () { setPaneNote(c._slot, c._pick.value); });
    c.querySelector('.pane-x').addEventListener('click', function () { closePane(c._slot); });
    c.querySelector('.pane-edit').addEventListener('click', function () { focusPane(c._slot, 0, 0, true); });
    c._view.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) return;
      var wl = e.target.closest ? e.target.closest('.wikilink') : null;
      if (wl) { openNoteLink(wl.getAttribute('data-title'), e.shiftKey ? 'pane' : 'here', e.shiftKey ? undefined : c._slot); return; }
      var part = 0;
      var offset = 0;
      var txt = e.target.closest ? e.target.closest('.sv-text') : null;
      if (txt) {
        part = parseInt(txt.getAttribute('data-part'), 10) || 0;
        var r = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
        if (r && txt.contains(r.startContainer)) {
          var pre = document.createRange();
          pre.selectNodeContents(txt);
          pre.setEnd(r.startContainer, r.startOffset);
          offset = pre.toString().length;
        } else offset = txt.textContent.length;
      } else {
        var all = c._view.querySelectorAll('.sv-text');
        var last = all[all.length - 1];
        part = last ? parseInt(last.getAttribute('data-part'), 10) : 0;
        offset = last ? last.textContent.length : 0;
      }
      focusPane(c._slot, part, offset);
    });
    c._view.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); focusPane(c._slot, 0, 0); }
    });
    els.panes.appendChild(c);
    return c;
  }

  function focusPane(slot, part, offset, toEnd) {
    var id = panes.ids[slot];
    if (!id || slot === panes.focus) { els.text.focus(); return; }
    select(id);
    var all = segs();
    var t = all[Math.min(part, all.length - 1)];
    if (t) {
      t.focus();
      var at = toEnd ? t.value.length : Math.min(offset, t.value.length);
      t.setSelectionRange(at, at);
    }
  }

  var tabSig = '';
  function renderTabs() {
    var sig = panes.tabs.map(function (id) { var n = getNote(id); return id + ':' + (n ? titleOf(n) + (n.color || '') + (n.group || '') + (n.pinned ? 'P' : '') : ''); }).join('|') + '#' + activeId + '#' + panes.ids.join(',') + '#' + Object.keys(panes.collapsed).join(',');
    if (sig === tabSig) return;
    tabSig = sig;
    var cg = tabGroupOf(activeId);
    els.tabNew.title = 'New tab (Ctrl+T). Drag a tab onto a project name to add it to that project.';
    els.tabNew.setAttribute('aria-label', 'New note in a new tab');
    els.tabList.textContent = '';
    var prevGroup = '';
    var counts = {};
    panes.tabs.forEach(function (id) { var g = tabGroupOf(id); if (g) counts[g] = (counts[g] || 0) + 1; });
    panes.tabs.forEach(function (id) {
      var n = getNote(id);
      if (!n) return;
      var shown = panes.ids.indexOf(id) >= 0;
      var g = n.group || '';
      if (g && g !== prevGroup) {
        var chip = document.createElement('div');
        var folded = !!panes.collapsed[g];
        chip.className = 'tab-group' + (folded ? ' folded' : '');
        chip.setAttribute('data-group', g);
        chip.draggable = true;
        chip.style.setProperty('--gc', colorOf({ id: '', group: g }));
        var nm = document.createElement('button');
        nm.type = 'button';
        nm.className = 'tg-name';
        nm.setAttribute('aria-haspopup', 'menu');
        nm.title = 'Project “' + g + '”: click to ' + (folded ? 'show its tabs' : 'fold its tabs into this name') + '. Right-click for more, drag to move.';
        if (folded && tabGroupOf(activeId) === g) chip.classList.add('has-active');
        nm.textContent = g + (folded ? ' · ' + counts[g] : '');
        nm.addEventListener('click', function () { closeTabCtx(); toggleCollapse(g); });
        nm.addEventListener('keydown', function (e) { if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); var r = nm.getBoundingClientRect(); groupMenu(g, r.left, r.bottom + 4); } });
        nm.addEventListener('contextmenu', function (e) { e.preventDefault(); groupMenu(g, e.clientX, e.clientY); });
        chip.appendChild(nm);
        els.tabList.appendChild(chip);
      }
      prevGroup = g;
      if (g && panes.collapsed[g]) return;
      var t = document.createElement('div');
      t.className = 'tab-item' + (id === activeId ? ' on' : '') + (shown ? ' shown' : '') + (g ? ' grouped' : '') + (n.pinned ? ' pinned' : '');
      t.setAttribute('data-tab', id);
      t.draggable = true;
      if (g) t.style.setProperty('--gc', colorOf({ id: '', group: g }));
      t.setAttribute('role', 'presentation');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tab-main';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', id === activeId ? 'true' : 'false');
      b.title = titleOf(n, true) + (shown && id !== activeId ? ' (open in another pane)' : '') + '\nRight-click for more. Drag to reorder or move into a project.';
      var dot = document.createElement('span');
      dot.className = 'tab-dot';
      dot.style.background = colorOf(n);
      var lb = document.createElement('span');
      lb.className = 'tab-label';
      lb.textContent = titleOf(n);
      b.appendChild(dot);
      b.appendChild(lb);
      b.addEventListener('click', function (e) { if (e.shiftKey) openInPane(id); else select(id); });
      b.addEventListener('auxclick', function (e) { if (e.button === 1) { e.preventDefault(); closeTab(id); } });
      b.addEventListener('mousedown', function (e) { if (e.button === 1) e.preventDefault(); });
      t.addEventListener('contextmenu', function (e) { e.preventDefault(); tabMenu(id, e.clientX, e.clientY); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); var r = b.getBoundingClientRect(); tabMenu(id, r.left, r.bottom + 4); }
        else if (e.altKey && e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); shiftTab(id, e.key === 'ArrowLeft' ? -1 : 1); }
      });
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'tab-x';
      x.setAttribute('aria-label', 'Close tab ' + titleOf(n));
      x.title = 'Close tab';
      x.textContent = '×';
      x.addEventListener('click', function (e) { e.stopPropagation(); closeTab(id); });
      t.appendChild(b);
      t.appendChild(x);
      els.tabList.appendChild(t);
    });
    if (activeId && getNote(activeId) && panes.tabs.indexOf(activeId) < 0) {          // open but not in the bar: a temporary preview tab
      var pn = getNote(activeId), pt = document.createElement('div');
      pt.className = 'tab-item on preview';
      pt.setAttribute('role', 'presentation');
      var pm = document.createElement('button');
      pm.type = 'button'; pm.className = 'tab-main'; pm.setAttribute('role', 'tab'); pm.setAttribute('aria-selected', 'true');
      pm.title = 'This note is not in the tab bar. Press Keep to add it.';
      var pd2 = document.createElement('span'); pd2.className = 'tab-dot'; pd2.style.background = colorOf(pn);
      var pl2 = document.createElement('span'); pl2.className = 'tab-label'; pl2.textContent = titleOf(pn);
      pm.appendChild(pd2); pm.appendChild(pl2);
      var pk = document.createElement('button');
      pk.type = 'button'; pk.className = 'tab-keep'; pk.textContent = 'Keep'; pk.title = 'Add this note to the tab bar';
      pk.addEventListener('click', function () { addTab(activeId); savePanes(); tabSig = ''; renderPanes(); });
      pt.appendChild(pm); pt.appendChild(pk);
      els.tabList.appendChild(pt);
    }
    var on = els.tabList.querySelector('.tab-item.on');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // Drag tabs (or a whole project) around the bar: drop beside a tab to move there, onto a project chip to join it, in the empty space to take it out of any project.
  var tabDrag = null;
  function dropSpot(e) {
    var el = e.target.closest ? e.target.closest('.tab-item, .tab-group') : null;
    if (!el || !els.tabList.contains(el)) return { end: true };
    var r = el.getBoundingClientRect();
    if (el.classList.contains('tab-group')) return { chip: el.getAttribute('data-group'), el: el };
    var rel = (e.clientX - r.left) / Math.max(1, r.width);
    return { id: el.getAttribute('data-tab'), after: e.clientX > r.left + r.width / 2, el: el, merge: rel > 0.3 && rel < 0.7 };
  }
  // Drop one note on another: they become a new project together (like Chrome's "add to new group").
  function newProjectName() {
    var all = allGroups(), i = 1;
    while (all.indexOf('Project ' + i) >= 0) i++;
    return 'Project ' + i;
  }
  function mergeIntoProject(dragId2, targetId) {
    if (dragId2 === targetId) return;
    var g = tabGroupOf(targetId);
    if (!g) { g = newProjectName(); moveNoteToGroup(targetId, g); }
    addTab(targetId); addTab(dragId2);
    var i = panes.tabs.indexOf(dragId2);
    if (i >= 0) panes.tabs.splice(i, 1);
    var t = panes.tabs.indexOf(targetId);
    panes.tabs.splice(t + 1, 0, dragId2);
    moveNoteToGroup(dragId2, g);
    groupTabs(); savePanes(); tabSig = ''; renderPanes();
  }
  function clearDrop() {
    Array.prototype.forEach.call(els.tabList.querySelectorAll('.drop-before, .drop-after, .drop-into, .drop-merge, .dragging'), function (x) { x.classList.remove('drop-before', 'drop-after', 'drop-into', 'drop-merge', 'dragging'); });
    els.tabList.classList.remove('drop-end');
  }
  els.tabList.addEventListener('dragstart', function (e) {
    var el = e.target.closest ? e.target.closest('.tab-item, .tab-group') : null;
    if (!el) return;
    tabDrag = el.classList.contains('tab-group') ? { group: el.getAttribute('data-group') } : { id: el.getAttribute('data-tab') };
    el.classList.add('dragging');
    try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', tabDrag.id || tabDrag.group); } catch (x) {}
  });
  els.tabList.addEventListener('dragover', function (e) {
    var fromList = !tabDrag && dragId;                       // a note dragged in from the left panel
    if (!tabDrag && !fromList) return;
    e.preventDefault();
    var d = dropSpot(e);
    Array.prototype.forEach.call(els.tabList.querySelectorAll('.drop-before, .drop-after, .drop-into, .drop-merge'), function (x) { x.classList.remove('drop-before', 'drop-after', 'drop-into', 'drop-merge'); });
    els.tabList.classList.toggle('drop-end', !!d.end);
    if (fromList) { if (d.chip !== undefined) d.el.classList.add('drop-into'); else if (d.id) d.el.classList.add(d.merge ? 'drop-merge' : (d.after ? 'drop-after' : 'drop-before')); return; }
    if (d.id && d.merge && tabDrag.id && d.id !== tabDrag.id) d.el.classList.add('drop-merge');
    else if (d.chip !== undefined && tabDrag.id) d.el.classList.add('drop-into');
    else if (d.chip !== undefined) d.el.classList.add('drop-before');
    else if (d.id) d.el.classList.add(d.after ? 'drop-after' : 'drop-before');
  });
  els.tabList.addEventListener('dragleave', function (e) { if (!els.tabList.contains(e.relatedTarget)) clearDrop(); });
  els.tabList.addEventListener('drop', function (e) {
    if (!tabDrag && dragId) {                                 // note from the left panel: put it in the tab bar (and project)
      e.preventDefault();
      var nid = dragId, dd = dropSpot(e);
      dragId = null; clearDrop();
      Array.prototype.forEach.call(els.list.children, function (c) { c.classList.remove('dragging', 'drop-before', 'drop-after'); });
      if (!getNote(nid)) return;
      addTab(nid);
      if (dd.chip !== undefined) { moveNoteToGroup(nid, dd.chip); }
      else if (dd.id && dd.merge) { mergeIntoProject(nid, dd.id); select(nid); return; }
      else if (dd.id) { var gg = tabGroupOf(dd.id); moveTab(nid, dd.id, dd.after); if (!gg) moveNoteToGroup(nid, ''); }
      groupTabs(); savePanes(); tabSig = ''; select(nid); renderPanes();
      return;
    }
    if (!tabDrag) return;
    e.preventDefault();
    var d = dropSpot(e), drag = tabDrag;
    tabDrag = null; clearDrop();
    if (drag.id && d.id && d.merge && d.id !== drag.id) { mergeIntoProject(drag.id, d.id); return; }
    if (drag.id) {
      if (d.end) moveTabToEnd(drag.id, '');
      else if (d.chip !== undefined) {                                   // onto a project chip: join it, first in line
        var first = panes.tabs.filter(function (id) { return tabGroupOf(id) === d.chip && id !== drag.id; })[0];
        if (first) moveTab(drag.id, first, false); else moveNoteToGroup(drag.id, d.chip);
      } else moveTab(drag.id, d.id, d.after);
    } else if (drag.group) {
      if (d.end) { var last = panes.tabs[panes.tabs.length - 1]; if (last) moveGroupBlock(drag.group, last, true); }
      else if (d.chip !== undefined) { var f2 = panes.tabs.filter(function (id) { return tabGroupOf(id) === d.chip; })[0]; if (f2 && d.chip !== drag.group) moveGroupBlock(drag.group, f2, false); }
      else if (d.id) moveGroupBlock(drag.group, d.id, d.after);
    }
  });
  // Ways out of a project: drop on any free part of the tab bar (not only the strip itself), or drag the tab
  // down out of the bar and let go (like tearing it out of a Chrome tab group).
  var tabBarEl = els.tabList.parentNode;
  tabBarEl.addEventListener('dragover', function (e) {
    if (els.tabList.contains(e.target) || !tabDrag || !tabDrag.id) return;
    e.preventDefault();
    els.tabList.classList.add('drop-end');
  });
  tabBarEl.addEventListener('drop', function (e) {
    if (els.tabList.contains(e.target) || !tabDrag || !tabDrag.id) return;
    e.preventDefault();
    var drag = tabDrag;
    tabDrag = null; clearDrop();
    moveTabToEnd(drag.id, '');
  });
  els.tabList.addEventListener('dragend', function (e) {
    var drag = tabDrag;
    tabDrag = null; clearDrop();
    if (!drag || !drag.id || !tabGroupOf(drag.id)) return;
    var released = e.dataTransfer && e.dataTransfer.dropEffect === 'none';
    var r = tabBarEl.getBoundingClientRect();
    if (released && e.clientY > r.bottom + 6 && e.clientY < window.innerHeight && e.clientX > 0) {
      moveNoteToGroup(drag.id, '');
      hint('taken out of the project');
    }
  });

  function renderPanes() {
    cleanPanes();
    var n = panes.ids.length;
    els.panes.setAttribute('data-n', String(n));
    document.body.classList.toggle('split', n > 1);
    els.splitBtn.setAttribute('aria-pressed', n > 1 ? 'true' : 'false');
    Array.prototype.forEach.call(els.layoutBtns.querySelectorAll('.lay'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-n') === String(n)));
    });
    els.sheet.style.order = String(panes.focus);
    for (var s = 0; s < MAX_PANES; s++) {
      var used = s < n && s !== panes.focus;
      var card = paneCards[s];
      if (!used) { if (card) card.hidden = true; continue; }
      if (!card) card = paneCards[s] = makeCard(s);
      card.hidden = false;
      card.style.order = String(s);
      card._slot = s;
      var cur = getNote(panes.ids[s]);
      if (!cur) continue;
      var psig = sorted().map(function (x) { return x.id + ':' + titleOf(x); }).join('|') + '#' + cur.id;
      if (card._sig !== psig) {
        card._sig = psig;
        card._pick.textContent = '';
        sorted().forEach(function (x) {
          var op = document.createElement('option');
          op.value = x.id;
          op.textContent = titleOf(x);
          if (x.id === cur.id) op.selected = true;
          card._pick.appendChild(op);
        });
      }
      card.style.setProperty('--note', colorOf(cur));
      paintView(card._view, cur);
      card._count.textContent = (cur.text.trim() ? cur.text.trim().split(/\s+/).length : 0) + ' words';
    }
    renderTabs();
  }

  var SPLIT_OPTS = [
    [1, 'One pane', 'Just one note', '<rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/>'],
    [2, 'Two panes', 'Two notes side by side (Ctrl+\\)', '<rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M8 2.5v11"/>'],
    [3, 'Three panes', 'Three notes in a row', '<rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M5.8 2.5v11M10.2 2.5v11"/>'],
    [4, 'Four panes', 'Four notes in a grid', '<rect x="1.5" y="2.5" width="13" height="11" rx="1.5"/><path d="M8 2.5v11M1.5 8h13"/>']
  ];
  function buildSplitPanel() {
    var p = $('splitPanel');
    p.textContent = '';
    SPLIT_OPTS.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'tool split-opt';
      b.title = o[2];
      b.setAttribute('aria-pressed', panes.ids.length === o[0] ? 'true' : 'false');
      b.innerHTML = '<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">' + o[3] + '</svg><span>' + o[1] + '</span>';
      b.addEventListener('click', function () { setPaneCount(o[0]); closePanels(); });
      p.appendChild(b);
    });
  }
  els.splitBtn.addEventListener('click', function () { buildSplitPanel(); togglePanel(els.splitBtn, $('splitPanel')); });
  els.layoutBtns.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.lay') : null;
    if (b) setPaneCount(parseInt(b.getAttribute('data-n'), 10) || 1);
  });
  els.tabNew.addEventListener('click', function () { newTabIn(''); });
  document.addEventListener('keydown', function (e) {
    var k = e.key;
    if ((e.ctrlKey || e.metaKey) && k === '\\') { e.preventDefault(); setSplit(panes.ids.length < 2); }
    else if ((e.ctrlKey || e.metaKey) && !e.altKey && k.toLowerCase() === 'g') { e.preventDefault(); openGraph(); }
    else if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && k.toLowerCase() === 'n') { e.preventDefault(); newTabIn(''); }
    else if ((e.ctrlKey || e.metaKey) && e.shiftKey && k.toLowerCase() === 'k') { e.preventDefault(); openNlink(null); }
    else if (e.altKey && !e.ctrlKey && !e.metaKey && /^[1-4]$/.test(k) && panes.ids.length >= +k) { e.preventDefault(); focusPane(+k - 1, 0, 0, true); }
    else if ((e.ctrlKey || e.metaKey) && e.altKey && k === 'w') { e.preventDefault(); closeTab(activeId); }
    else if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && k.toLowerCase() === 't') { e.preventDefault(); newTabIn(''); }
    else if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && k.toLowerCase() === 'w') { e.preventDefault(); closeTab(activeId); }
    else if ((e.ctrlKey || e.metaKey) && !e.altKey && e.shiftKey && k.toLowerCase() === 't') { e.preventDefault(); reopenTab(); }
    else if (e.ctrlKey && !e.altKey && k === 'Tab') { e.preventDefault(); cycleTab(e.shiftKey ? -1 : 1); }
    else if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && /^[1-9]$/.test(k)) { e.preventDefault(); gotoTab(+k); }
  });

  // ---- connections drawn in the Graph view (kept apart from the note text, so notes stay clean)
  function cleanGraphLinks() {
    var seen = {};
    graphLinks = graphLinks.filter(function (l) {
      if (!getNote(l[0]) || !getNote(l[1]) || l[0] === l[1]) return false;
      var k = l[0] < l[1] ? l[0] + '|' + l[1] : l[1] + '|' + l[0];
      if (seen[k]) return false;
      seen[k] = 1;
      return true;
    });
    return graphLinks;
  }
  function hasGraphLink(a, b) {
    return graphLinks.some(function (l) { return (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a); });
  }

  // ---- graph view: every note is a dot, every [[link]] a line, and you can draw your own lines between two notes
  var gv = { nodes: [], edges: [], k: 1, x: 0, y: 0, alpha: 1, raf: 0, hover: -1, drag: null, w: 0, h: 0, dpr: 1 };
  function graphData() {
    var idx = {};
    var nodes = [];
    var edges = [];
    var ghosts = {};
    var seen = {};
    notes.forEach(function (n) { idx[n.id] = nodes.length; nodes.push({ id: n.id, label: titleOf(n), color: colorOf(n), deg: 0, ghost: false }); });
    notes.forEach(function (n) {
      linksOf(n).forEach(function (l) {
        var t = linkNote(l);
        var ti;
        if (t) { if (t.id === n.id) return; ti = idx[t.id]; }
        else {
          var gk = l.target.toLowerCase();
          if (ghosts[gk] == null) { ghosts[gk] = nodes.length; nodes.push({ id: null, label: l.target, color: '', deg: 0, ghost: true }); }
          ti = ghosts[gk];
        }
        var a = idx[n.id];
        var key = a < ti ? a + '-' + ti : ti + '-' + a;
        if (seen[key]) return;
        seen[key] = 1;
        edges.push([a, ti]);
        nodes[a].deg++;
        nodes[ti].deg++;
      });
    });
    cleanGraphLinks().forEach(function (l) {
      var a = idx[l[0]], b = idx[l[1]];
      if (a == null || b == null) return;
      var key = a < b ? a + '-' + b : b + '-' + a;
      if (seen[key]) return;   // already linked by [[a link]] in a note
      seen[key] = 1;
      edges.push([a, b, true]);
      nodes[a].deg++;
      nodes[b].deg++;
    });
    var r = 40 + nodes.length * 7;
    nodes.forEach(function (nd, i) {
      var ang = i / Math.max(1, nodes.length) * Math.PI * 2;
      nd.x = Math.cos(ang) * r * (0.6 + Math.random() * 0.4);
      nd.y = Math.sin(ang) * r * (0.6 + Math.random() * 0.4);
      nd.vx = 0;
      nd.vy = 0;
    });
    return { nodes: nodes, edges: edges };
  }
  function nodeR(nd) { return 5 + Math.min(10, nd.deg * 1.6); }
  function graphStep() {
    var ns = gv.nodes;
    var i, j;
    for (i = 0; i < ns.length; i++) {
      for (j = i + 1; j < ns.length; j++) {
        var dx = ns[j].x - ns[i].x;
        var dy = ns[j].y - ns[i].y;
        var d2 = dx * dx + dy * dy + 0.01;
        if (d2 > 160000) continue;
        var d = Math.sqrt(d2);
        var f = 2600 / d2;
        dx /= d; dy /= d;
        ns[i].vx -= dx * f; ns[i].vy -= dy * f;
        ns[j].vx += dx * f; ns[j].vy += dy * f;
      }
    }
    gv.edges.forEach(function (e) {
      var a = ns[e[0]];
      var b = ns[e[1]];
      var dx = b.x - a.x;
      var dy = b.y - a.y;
      var d = Math.sqrt(dx * dx + dy * dy) + 0.01;
      var f = (d - 90) * 0.02;
      dx /= d; dy /= d;
      a.vx += dx * f; a.vy += dy * f;
      b.vx -= dx * f; b.vy -= dy * f;
    });
    ns.forEach(function (n) {
      n.vx -= n.x * 0.004;
      n.vy -= n.y * 0.004;
      if (gv.drag && gv.drag.node === n) { n.vx = 0; n.vy = 0; return; }
      n.vx *= 0.82; n.vy *= 0.82;
      n.x += n.vx * gv.alpha;
      n.y += n.vy * gv.alpha;
    });
    gv.alpha = Math.max(0.02, gv.alpha * 0.992);
  }
  function graphColors() {
    var cs = getComputedStyle(document.body);
    function v(n, d) { return (cs.getPropertyValue(n) || '').trim() || d; }
    return { ink: v('--ink', '#222'), muted: v('--muted', '#888'), accent: v('--accent', '#3a7'), surface: v('--surface', '#fff') };
  }
  function graphDraw() {
    var cv = els.graphCv;
    var c = cv.getContext('2d');
    var col = graphColors();
    c.setTransform(gv.dpr, 0, 0, gv.dpr, 0, 0);
    c.clearRect(0, 0, gv.w, gv.h);
    c.save();
    c.translate(gv.w / 2 + gv.x, gv.h / 2 + gv.y);
    c.scale(gv.k, gv.k);
    var ns = gv.nodes;
    var hov = gv.hover;
    var near = {};
    if (hov >= 0) { near[hov] = 1; gv.edges.forEach(function (e) { if (e[0] === hov) near[e[1]] = 1; if (e[1] === hov) near[e[0]] = 1; }); }
    gv.edges.forEach(function (e) {
      var a = ns[e[0]];
      var b = ns[e[1]];
      var lit = hov >= 0 && (e[0] === hov || e[1] === hov);
      c.globalAlpha = hov >= 0 ? (lit ? 0.95 : 0.12) : 0.45;
      c.strokeStyle = lit || e[2] ? col.accent : col.muted;
      c.lineWidth = (lit ? 2.4 : e[2] ? 2 : 1.2) / gv.k;
      if (a.ghost || b.ghost) c.setLineDash([4 / gv.k, 4 / gv.k]); else c.setLineDash([]);
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    });
    c.setLineDash([]);
    if (gv.drag && gv.drag.connect && gv.drag.cur) {
      var from = ns[gv.drag.idx];
      var tw = graphToWorld(gv.drag.cur);
      var to = gv.drag.over >= 0 ? ns[gv.drag.over] : null;
      c.globalAlpha = 0.9;
      c.strokeStyle = col.accent;
      c.lineWidth = 2.5 / gv.k;
      c.setLineDash([6 / gv.k, 5 / gv.k]);
      c.beginPath(); c.moveTo(from.x, from.y); c.lineTo(to ? to.x : tw.x, to ? to.y : tw.y); c.stroke();
      c.setLineDash([]);
    }
    ns.forEach(function (n, i) {
      var r = nodeR(n);
      var dim = hov >= 0 && !near[i];
      c.globalAlpha = dim ? 0.25 : 1;
      c.beginPath();
      c.arc(n.x, n.y, r, 0, Math.PI * 2);
      if (n.ghost) { c.fillStyle = col.surface; c.fill(); c.lineWidth = 1.6 / gv.k; c.strokeStyle = col.muted; c.stroke(); }
      else { c.fillStyle = n.color || col.accent; c.fill(); c.lineWidth = (n.id === activeId ? 3 : 1.2) / gv.k; c.strokeStyle = n.id === activeId ? col.accent : col.surface; c.stroke(); }
      if (gv.drag && gv.drag.connect && (i === gv.drag.over || i === gv.drag.idx)) {
        c.globalAlpha = 1; c.beginPath(); c.arc(n.x, n.y, r + 5 / gv.k, 0, Math.PI * 2); c.lineWidth = 2.5 / gv.k; c.strokeStyle = col.accent; c.stroke();
      }
      var showLabel = gv.k > 0.55 || i === hov || near[i] || n.deg > 1 || (gv.drag && gv.drag.connect);
      if (showLabel) {
        c.fillStyle = col.ink;
        c.font = (12 / Math.max(0.7, gv.k) * (i === hov ? 1.1 : 1)) + 'px system-ui, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'top';
        var lab = n.label.length > 26 ? n.label.slice(0, 26) + '…' : n.label;
        c.fillText(lab, n.x, n.y + r + 3 / gv.k);
      }
    });
    c.restore();
    c.globalAlpha = 1;
  }
  function graphLoop() {
    gv.raf = 0;
    if (!els.graphDlg.open) return;
    graphStep();
    graphDraw();
    if (gv.alpha > 0.03 || gv.drag) gv.raf = requestAnimationFrame(graphLoop);
  }
  function graphKick(a) { gv.alpha = Math.max(gv.alpha, a || 0.6); if (!gv.raf) gv.raf = requestAnimationFrame(graphLoop); }
  function graphSize() {
    var cv = els.graphCv;
    gv.dpr = window.devicePixelRatio || 1;
    gv.w = cv.clientWidth;
    gv.h = cv.clientHeight;
    cv.width = Math.round(gv.w * gv.dpr);
    cv.height = Math.round(gv.h * gv.dpr);
  }
  function openGraph() {
    if (els.graphDlg.open) return;
    var d = graphData();
    gv.nodes = d.nodes; gv.edges = d.edges;
    gv.k = 1; gv.x = 0; gv.y = 0; gv.alpha = 1; gv.hover = -1; gv.drag = null;
    gv.connect = false;
    graphSyncConnect();
    graphCount();
    els.graphDlg.showModal();
    graphSize();
    for (var i = 0; i < 120; i++) graphStep();
    gv.alpha = 0.5;
    graphDraw();
    graphKick(0.5);
    if (!d.edges.length) graphSay('No links yet. Press Connect notes, then drag from one dot to another to add a [[link]] to the note.');
  }
  function graphCount() {
    els.graphInfo.textContent = notes.length + (notes.length === 1 ? ' note' : ' notes') + ' · ' + gv.edges.length + (gv.edges.length === 1 ? ' link' : ' links');
  }
  var sayTimer = 0;
  function graphSay(msg) {
    els.graphInfo.textContent = msg;
    clearTimeout(sayTimer);
    sayTimer = setTimeout(graphCount, 3500);
  }
  function graphSyncConnect() {
    var b = $('graphConnect');
    if (!b) return;
    b.setAttribute('aria-pressed', gv.connect ? 'true' : 'false');
    els.graphCv.style.cursor = gv.connect ? 'crosshair' : 'grab';
  }
  // Is this point on a line you drew (within a few pixels)? Returns its position in gv.edges, or -1.
  function graphEdgeAt(p) {
    var w = graphToWorld(p), tol = 7 / gv.k;
    for (var i = 0; i < gv.edges.length; i++) {
      var e = gv.edges[i];
      var a = gv.nodes[e[0]], b = gv.nodes[e[1]];
      if (a.ghost || b.ghost) continue;
      var dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1;
      var t = Math.max(0, Math.min(1, ((w.x - a.x) * dx + (w.y - a.y) * dy) / L));
      var px = a.x + t * dx - w.x, py = a.y + t * dy - w.y;
      if (px * px + py * py <= tol * tol) return i;
    }
    return -1;
  }
  // Connections made in the Graph are written into the note itself as a [[Note title]] link
  // (on the note you drag from), so the note text is the one place links live.
  function noteTextNow(note) {
    if (note.id === activeId) note.text = composeDoc();   // pick up anything typed but not yet stored
    return note.text || '';
  }
  function applyNoteText(note, text) {
    note.text = text;
    note.updated = Date.now();
    if (note.id === activeId) { showText(note); renderNoteChrome(); renderStatus(); refreshPreview(); renderLinks(true); }
    renderList();
  }
  function linksTo(note, other) {
    return linksOf(note).filter(function (l) { var t = linkNote(l); return t && t.id === other.id; });
  }
  function addNoteLink(from, to) {
    if (linksTo(from, to).length) return true;
    from.hl = from.hl || [];
    from.hl.push(to.id);
    from.updated = Date.now();
    if (from.id === activeId) { nlKey = ''; renderNoteLinks(); }
    renderList();
    return true;
  }
  function removeNoteLinks(from, to) {
    var text = noteTextNow(from);
    var hadHidden = (from.hl || []).indexOf(to.id) >= 0;
    if (hadHidden) {
      from.hl = from.hl.filter(function (x) { return x !== to.id; });
      from.updated = Date.now();
      if (from.id === activeId) { nlKey = ''; renderNoteLinks(); }
      renderList();
    }
    var found = linksTo({ text: text }, to).filter(function (l) { return !l.hidden; }).sort(function (x, y) { return y.start - x.start; });
    if (!found.length) return hadHidden;
    found.forEach(function (l) {
      var ls = text.lastIndexOf('\n', l.start - 1) + 1;
      var le = text.indexOf('\n', l.end); if (le === -1) le = text.length;
      if (text.slice(ls, le).trim() === text.slice(l.start, l.end)) {
        var wasLast = le >= text.length;
        text = text.slice(0, ls) + text.slice(wasLast ? le : le + 1);   // the line was only the link: remove it
        if (wasLast && ls > 0 && text.charAt(ls - 1) === '\n') text = text.slice(0, ls - 1);
      } else text = text.slice(0, l.start) + l.label + text.slice(l.end);         // link inside a sentence: keep the words
    });
    applyNoteText(from, text);
    return true;
  }
  function graphConnectNodes(i, j) {
    var a = gv.nodes[i], b = gv.nodes[j];
    if (!a || !b || i === j) return;
    if (a.ghost || b.ghost) { graphSay('That dot is a note that does not exist yet. Create it first.'); return; }
    if (hasGraphLink(a.id, b.id) || gv.edges.some(function (e) { return (e[0] === i && e[1] === j) || (e[0] === j && e[1] === i); })) { graphSay('These two notes are already connected.'); return; }
    var na = getNote(a.id), nb = getNote(b.id);
    if (!na || !nb || !addNoteLink(na, nb)) { graphSay('Could not write the link: two notes share the title “' + b.label + '”. Give one of them a different title in its Title box and try again.'); return; }
    gv.edges.push([i, j]);
    a.deg++; b.deg++;
    saveNow();
    graphCount();
    graphSay('Linked: “' + a.label + '” now links to “' + b.label + '”. It shows in the Links to bar, not in the text.');
    graphKick(0.7);
  }
  function graphDisconnect(ei) {
    var e = gv.edges[ei];
    if (!e) return;
    var a = gv.nodes[e[0]], b = gv.nodes[e[1]];
    if (a.ghost || b.ghost) return;
    var na = getNote(a.id), nb = getNote(b.id);
    graphLinks = graphLinks.filter(function (l) { return !((l[0] === a.id && l[1] === b.id) || (l[0] === b.id && l[1] === a.id)); });
    if (na && nb) { removeNoteLinks(na, nb); removeNoteLinks(nb, na); }
    gv.edges.splice(ei, 1);
    a.deg = Math.max(0, a.deg - 1); b.deg = Math.max(0, b.deg - 1);
    saveNow();
    graphCount();
    graphSay('Link removed (the [[ ]] was taken out of the note text).');
    graphKick(0.5);
  }
  function graphPoint(e) {
    var r = els.graphCv.getBoundingClientRect();
    return { sx: e.clientX - r.left, sy: e.clientY - r.top };
  }
  function graphToWorld(p) { return { x: (p.sx - gv.w / 2 - gv.x) / gv.k, y: (p.sy - gv.h / 2 - gv.y) / gv.k }; }
  function graphHit(p) {
    var w = graphToWorld(p);
    for (var i = gv.nodes.length - 1; i >= 0; i--) {
      var n = gv.nodes[i];
      var r = nodeR(n) + 3 / gv.k;
      if ((n.x - w.x) * (n.x - w.x) + (n.y - w.y) * (n.y - w.y) <= r * r) return i;
    }
    return -1;
  }
  function graphOpenNode(i, shift) {
    var n = gv.nodes[i];
    if (!n) return;
    els.graphDlg.close();
    if (n.ghost) openNoteLink(n.label, shift ? 'pane' : 'here');
    else if (shift) openInPane(n.id);
    else select(n.id);
  }
  els.graphCv.addEventListener('pointerdown', function (e) {
    var p = graphPoint(e);
    var i = graphHit(p);
    var link = i >= 0 && (gv.connect || e.altKey);
    if (!link && gv.connect && i < 0) {
      var ei = graphEdgeAt(p);
      if (ei >= 0) { graphDisconnect(ei); return; }
    }
    gv.drag = { node: i >= 0 && !link ? gv.nodes[i] : null, idx: i, sx: p.sx, sy: p.sy, ox: gv.x, oy: gv.y, moved: false, connect: link, cur: p, over: -1 };
    els.graphCv.setPointerCapture(e.pointerId);
    graphKick(0.4);
  });
  els.graphCv.addEventListener('pointermove', function (e) {
    var p = graphPoint(e);
    var d = gv.drag;
    if (d) {
      if (Math.abs(p.sx - d.sx) + Math.abs(p.sy - d.sy) > 4) d.moved = true;
      if (d.connect) { d.cur = p; var ov = graphHit(p); d.over = ov === d.idx ? -1 : ov; graphDraw(); }
      else if (d.node) { var w = graphToWorld(p); d.node.x = w.x; d.node.y = w.y; graphKick(0.4); }
      else { gv.x = d.ox + (p.sx - d.sx); gv.y = d.oy + (p.sy - d.sy); graphDraw(); }
      return;
    }
    var h = graphHit(p);
    if (h !== gv.hover) { gv.hover = h; els.graphCv.style.cursor = gv.connect ? 'crosshair' : h >= 0 ? 'pointer' : 'grab'; graphDraw(); }
  });
  function graphUp(e) {
    var d = gv.drag;
    gv.drag = null;
    if (!d) return;
    if (d.connect) {
      var target = graphHit(graphPoint(e));
      if (d.moved && target >= 0 && target !== d.idx) graphConnectNodes(d.idx, target);
      else if (d.moved) graphSay('Drop the line on another note to connect them.');
      graphDraw();
      return;
    }
    if (!d.moved && d.idx >= 0) graphOpenNode(d.idx, e.shiftKey);
    graphKick(0.2);
  }
  els.graphCv.addEventListener('pointerup', graphUp);
  els.graphCv.addEventListener('pointercancel', function () { gv.drag = null; });
  els.graphCv.addEventListener('wheel', function (e) {
    e.preventDefault();
    var p = graphPoint(e);
    var before = graphToWorld(p);
    gv.k = Math.max(0.25, Math.min(3, gv.k * (e.deltaY < 0 ? 1.12 : 1 / 1.12)));
    gv.x = p.sx - gv.w / 2 - before.x * gv.k;
    gv.y = p.sy - gv.h / 2 - before.y * gv.k;
    graphDraw();
  }, { passive: false });
  window.addEventListener('resize', function () { if (els.graphDlg.open) { graphSize(); graphDraw(); } });
  els.graphClose.addEventListener('click', function () { els.graphDlg.close(); });
  $('graphConnect').addEventListener('click', function () {
    gv.connect = !gv.connect;
    graphSyncConnect();
    graphSay(gv.connect ? 'Connect mode: drag from one note to another to add a [[link]] to the note you drag from. Click a line to remove the link.' : 'Connect mode off.');
  });
  els.graphBtn.addEventListener('click', openGraph);

  // ---- autosave: every edit is saved a moment later, and again when you switch away or close
  function flushSave() { if (saveTimer) saveNow(); }
  window.addEventListener('blur', flushSave);
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', function () { if (document.hidden) flushSave(); });
  setInterval(flushSave, 4000);
  var stampOk = stamp;
  stamp = function (state) {
    stampOk(state);
    if (state !== 'busy' && state !== 'bad') els.saveState.title = 'Saved automatically at ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' });
  };

  // ============================================================
  // Wiring
  // ============================================================
  els.search.addEventListener('input', renderList);
  els.search.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && els.search.value.trim().charAt(0) === ':') {
      e.preventDefault();
      var input = els.search.value.trim();
      els.search.value = '';
      renderList();
      runCommand(input);
    }
  });
  els.themeBtn.addEventListener('click', function () { togglePanel(els.themeBtn, els.themePanel); });
  els.remBtn.addEventListener('click', function () { togglePanel(els.remBtn, els.remPanel); });
  // Clicking outside a dialog (Settings, merge, ...) closes it.
  Array.prototype.forEach.call(document.querySelectorAll('dialog'), function (dlg) {
    dlg.addEventListener('click', function (e) {
      if (e.target !== dlg) return;
      var r = dlg.getBoundingClientRect();
      var outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      if (outside) dlg.close();
    });
  });

  document.addEventListener('click', function (e) {
    // A click on something a panel just rebuilt (like the Claude / Gemini tabs) leaves the page before this runs: it is not a click outside.
    if (!e.target.isConnected) return;
    if (anyPanelOpen() && !e.target.closest('.theme-wrap')) closePanels();
  });
  els.emojiBtn.addEventListener('click', function () { emojiPanelHome(); togglePanel(els.emojiBtn, els.emojiPanel); });
  $('insertBtn').addEventListener('click', function () { togglePanel($('insertBtn'), $('insertPanel')); });
  $('moreBtn').addEventListener('click', function () { togglePanel($('moreBtn'), $('morePanel')); });
  ['insertPanel', 'morePanel'].forEach(function (id) {       // choosing an item closes the menu (text size stays open for repeat clicks)
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b && !b.closest('.fs')) setTimeout(function () { closePanels(); }, 0);
    });
  });

  // ---- floating format bar: appears above selected text in the note
  var fmtBar = $('fmtBar');
  fmtBar.addEventListener('mousedown', function (e) { e.preventDefault(); });   // keep the selection while you click
  function hideFmtBar() { fmtBar.hidden = true; }
  function updateFmtBar(stay) {
    var ta = document.activeElement;
    if (!ta || ta.tagName !== 'TEXTAREA' || !ta.classList.contains('seg') || ta.selectionStart === ta.selectionEnd || !ta.value.slice(ta.selectionStart, ta.selectionEnd).trim()) { hideFmtBar(); return; }
    fmtBar.hidden = false;
    if (stay === true && fmtBar.style.top) return;      // after a click on the bar itself: stay where it is, so the next button is under the pointer
    var bw = fmtBar.offsetWidth, bh = fmtBar.offsetHeight;
    var lh = parseFloat(getComputedStyle(ta).lineHeight) || 28;
    var a = caretPoint(ta, ta.selectionStart);
    var top = a.y - lh - bh - 8;
    if (top < 70) top = caretPoint(ta, ta.selectionEnd).y + 8;       // no room above: go below the selection
    var left = Math.max(8, Math.min(window.innerWidth - bw - 8, a.x - 12));
    fmtBar.style.top = Math.round(top) + 'px';
    fmtBar.style.left = Math.round(left) + 'px';
  }
  document.addEventListener('mouseup', function (e) { var onBar = fmtBar.contains(e.target); setTimeout(function () { updateFmtBar(onBar); }, 0); });
  document.addEventListener('keyup', function (e) { if (e.key.indexOf('Arrow') === 0 || e.key === 'Shift' || e.key === 'a' || e.key === 'A') updateFmtBar(); else if (!fmtBar.hidden) hideFmtBar(); });
  var fmtBusy = false;                                // true while a click on the tray itself is being handled
  document.addEventListener('input', function () { if (!fmtBar.hidden && !fmtBusy) hideFmtBar(); });
  document.addEventListener('scroll', function () { if (!fmtBar.hidden) hideFmtBar(); }, true);
  document.addEventListener('focusout', function (e) { if (e.target && e.target.classList && e.target.classList.contains('seg') && !fmtBar.contains(e.relatedTarget)) hideFmtBar(); });
  fmtBar.addEventListener('click', function () { fmtBusy = true; setTimeout(function () { fmtBusy = false; updateFmtBar(true); }, 0); }, true);
  buildEmojiPanel();
  els.tabAll.addEventListener('click', function () { filterGroup = null; renderGroupBar(); setFilter(false); });
  els.tabPinned.addEventListener('click', function () { setFilter(true); });
  els.newBtn.addEventListener('click', newNote);
  els.pinBtn.addEventListener('click', function () { togglePin(); });
  els.deleteBtn.addEventListener('click', function () { deleteNote(); });
  els.downloadBtn.addEventListener('click', downloadNote);
  els.copyBtn.addEventListener('click', copyText);
  els.pointsBtn.addEventListener('click', function () { togglePanel(els.pointsBtn, els.pointsPanel); });
  els.fontBtn.addEventListener('click', function () { togglePanel(els.fontBtn, els.fontPanel); });
  // The mascot button is a simple on/off switch (Boo is the only mascot).
  function syncMascotBtn() {
    var b = $('mascotBtn'), on = settings.mascot !== 'none';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-haspopup', 'false'); b.removeAttribute('aria-expanded'); b.removeAttribute('aria-controls');
    b.setAttribute('aria-label', on ? 'Hide the mascot' : 'Show the mascot');
    b.title = on ? 'Mascot on (click to hide Boo)' : 'Mascot off (click to bring Boo back)';
  }
  $('mascotBtn').addEventListener('click', function () { settings.mascot = settings.mascot === 'none' ? 'boo' : 'none'; saveSettings(); syncMascotBtn(); });
  syncMascotBtn();
  els.userBtn.addEventListener('click', function () { togglePanel(els.userBtn, els.userPanel); });
  buildFontMenu();
  buildPointsMenu();
  els.micBtn.addEventListener('click', toggleMic);
  (function () {   // the round mic button above the sketch button does the same job and mirrors the listening state
    var top = document.getElementById('micTopBtn');
    if (!top) return;
    top.addEventListener('click', toggleMic);
    new MutationObserver(function () { var on = els.micBtn.getAttribute('aria-pressed') === 'true'; top.setAttribute('aria-pressed', on ? 'true' : 'false'); top.title = on ? 'Stop dictating' : 'Dictate: speak and your words are typed into the note (:mic)'; }).observe(els.micBtn, { attributes: true, attributeFilter: ['aria-pressed'] });
  })();
  els.modeBtn.addEventListener('click', toggleMode);
  els.groupBtn.addEventListener('click', function () { buildGroupMenu(); togglePanel(els.groupBtn, els.groupPanel); });
  els.headBtn.addEventListener('click', cycleHeading);
  if (els.linkBtn) els.linkBtn.addEventListener('click', insertLink);
  [['boldBtn', '**', 'bold'], ['italicBtn', '*', 'italic'], ['strikeBtn', '~~', 'struck through'], ['underlineBtn', '++', 'underlined']].forEach(function (f) {
    var b = $(f[0]);
    b.addEventListener('mousedown', function (e) { e.preventDefault(); });
    b.addEventListener('click', function () { toggleWrap(f[1], f[2]); });
  });
  $('highlightBtn').addEventListener('mousedown', function (e) { e.preventDefault(); });
  $('highlightBtn').addEventListener('click', toggleHighlight);
  els.imageBtn.addEventListener('click', function () { els.imageFile.click(); });
  els.imageFile.addEventListener('change', function () { addImages(els.imageFile.files); els.imageFile.value = ''; });
  els.settingsBtn.addEventListener('click', openSettings);
  els.settingsClose.addEventListener('click', function () { els.settingsDlg.close(); });
  els.importBtn.addEventListener('click', function () { els.importFile.click(); });
  // New group: make an empty group (project) from the notes rail; it shows up as a chip under All / Pinned.
  var newGroupBtn = document.getElementById('newGroupBtn');
  if (newGroupBtn) newGroupBtn.addEventListener('click', function () {
    groupPrompt('New group', '', function (name) {
      var existing = findGroup(name);
      var g = existing || name;
      if (!existing && groups.indexOf(g) === -1) groups.push(g);
      filterGroup = g;
      renderGroupBar();
      setFilter(filterPinned);
      saveNow();
    });
  });
  els.importFile.addEventListener('change', function () { importFiles(els.importFile.files); els.importFile.value = ''; });
  els.indentBtn.addEventListener('click', function () { indentSelection(1); });
  els.outdentBtn.addEventListener('click', function () { indentSelection(-1); });
  $('foldBtn').addEventListener('mousedown', function (e) { e.preventDefault(); });
  $('foldBtn').addEventListener('click', foldToggle);
  els.fsDown.addEventListener('click', function () { stepFont(-1); });
  els.fsUp.addEventListener('click', function () { stepFont(1); });
  els.editBtn.addEventListener('click', function () { togglePanel(els.editBtn, els.editPanel); });
  els.sketchBtn.addEventListener('click', toggleSketch);
  var sketchTop = document.getElementById('sketchTop');
  if (sketchTop) sketchTop.addEventListener('click', toggleSketch);
  els.calClose.addEventListener('click', function () { els.calDlg.close(); });
  $('exitFocus').addEventListener('click', function () { setFocusMode(false); });
  els.focusBtn.addEventListener('click', function () {
    setFocusMode(!document.body.classList.contains('zen'));
  });

  document.addEventListener('keydown', function (e) {
    var tag = e.target && e.target.tagName;
    var typing = tag === 'INPUT' || tag === 'TEXTAREA';
    if ((e.ctrlKey || e.metaKey) && e.key === ',') {
      e.preventDefault();
      openSettings();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveNow();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      setFocusMode(false);
      els.search.focus();
    } else if (e.key === '/' && !typing) {
      e.preventDefault();
      setFocusMode(false);
      els.search.focus();
    } else if (e.key === 'Escape') {
      if (anyPanelOpen()) {
        closePanels();
        els.themeBtn.focus();
      } else if (!els.ask.hidden) {
        hideAsk();
      } else if (e.target === els.search && els.search.value) {
        els.search.value = '';
        renderList();
      } else if (document.body.classList.contains('zen')) {
        setFocusMode(false);
      }
    }
  });

  window.addEventListener('beforeunload', function () {
    if (saveTimer) saveNow();
  });

  window.ClioBridge = {
    note: function () { return getNote(activeId); },
    title: function () { var n = getNote(activeId); return n ? titleOf(n) : ''; },
    changed: function (structural) {
      var n = getNote(activeId);
      if (n && structural) { n.updated = Date.now(); }
      saveSoon();
      if (structural) renderList();
    },
    hint: hint,
    addPicture: function (file) { addImages([file]); },
    // Put the mind map in the note as a picture. If this note already shows one, update that picture instead of adding a second.
    addMindPicture: function (file) {
      var note = getNote(activeId);
      var fig = els.doc.querySelector('figure.blk[data-token^="![mindmap"]');
      if (!note || !fig) { addImages([file]); return; }
      readImage(file).then(function (url) {
        var id = fig.getAttribute('data-id');
        note.images[id] = url;
        var im = fig.querySelector('img');
        if (im) im.src = url;
        textChanged(); refreshPreview(); saveNow();
        hint('mind map updated in the note');
      }, function () { hint('could not read that image'); });
    }
  };
  var mindBtn = document.getElementById('mindBtn');
  if (mindBtn) mindBtn.addEventListener('click', function () { if (window.MindMap) window.MindMap.open(); });
  renderUser();
  gate();
  buildThemePanel();
  applyTheme(
    readSetting(THEME_KEY, function (v) { return !!findTheme(v); }, 'winter'),
    readSetting(MODE_KEY, function (v) { return v === 'light' || v === 'dark'; }, 'light')   // first run: light, so Winter opens as a faded white snowy scene
  );
  load();
  if (panes.ids[panes.focus] && getNote(panes.ids[panes.focus])) activeId = panes.ids[panes.focus];
  if (!getNote(activeId)) {
    if (notes.length) {
      activeId = sorted()[0].id;
    } else {
      notes.push({ id: uid(), text: '', updated: Date.now(), color: PALETTE[0].hex, pinned: false });
      activeId = notes[0].id;
    }
  }

  // ============================================================
  // Stickies: small always-on-top windows that each show one of these notes. They edit the same note.
  // ============================================================
  (function () {
    var api = window.likhoji && window.likhoji.sticky;
    if (!api) return;
    var open = {};                                   // ids of notes that have a sticky open
    function payload(id) {
      var n = getNote(id);
      return n ? { id: id, text: n.text, color: n.color } : { id: id, deleted: true };
    }
    function pushAll() {
      var ids = Object.keys(open);
      if (ids.length) api.push(ids.map(payload));
    }
    window.__stickyPush = pushAll;                   // saveNow() calls this, so a sticky follows every change made here
    api.onMessage(function (m) {
      if (!m) return;
      if (m.type === 'open') {
        open[m.id] = true;
        api.push([payload(m.id)]);
      } else if (m.type === 'close') {
        delete open[m.id];
      } else if (m.type === 'new') {
        if (document.body.classList.contains('locked')) return;
        var note = { id: uid(), text: '', updated: Date.now(), color: randomColor(), pinned: false, group: '', images: {}, order: topOrder() };
        notes.push(note);
        renderList();
        saveNow();
        api.created(note.id);
        if (window.Mascot) window.Mascot.react('new');
      } else if (m.type === 'ai') {
        // the sticky asks for its Tab suggestion (it has no network or key of its own)
        if (!settings.aiOn || !settings.autoPolish || !aiReady()) { api.aiResult(m.id, m.req, ''); return; }
        aiCall(POLISH_INSTR, String(m.text || '').slice(0, 1500), true).then(
          function (res) { api.aiResult(m.id, m.req, res || ''); },
          function () { api.aiResult(m.id, m.req, ''); });
      } else if (m.type === 'remind') {
        var rt = String(m.text || '').trim() || 'Reminder', at = +m.at;
        if (!getNote(m.id) || !isFinite(at) || at <= Date.now()) return;
        addReminder(m.id, rt, at, reminderKey(m.id, rt), settings.remindLead || 0, '');
      } else if (m.type === 'update') {
        var n = getNote(m.id);
        if (!n || typeof m.text !== 'string') return;
        var changed = n.text !== m.text || (isHex(m.color) && n.color !== m.color);
        if (!changed) return;
        n.text = m.text;
        if (isHex(m.color)) n.color = m.color;
        n.updated = Date.now();
        if (m.id === activeId) { showText(n); renderNoteChrome(); renderStatus(); }
        renderList();
        saveSoon();
      }
    });
    var stickyBtn = document.getElementById('stickyBtn');
    if (stickyBtn) stickyBtn.addEventListener('click', function () {
      if (!getNote(activeId)) return;
      saveNow();
      api.open(activeId);
    });
    // Tell the app when notes may be served: right away when nobody is signed out, or once the sign-in screen is gone.
    var announced = false;
    function check() {
      var locked = document.body.classList.contains('locked');
      if (locked && announced) { announced = false; api.locked(); }
      else if (!locked && !announced) { announced = true; api.ready(); }
    }
    new MutationObserver(check).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    setTimeout(check, 0);                            // after the sign-in gate has had its turn
  })();

  // ============================================================
  // Page layout: 'side' = sidebar with theme/settings at its bottom; 'dock' = bottom dock, notes in a drawer.
  // ============================================================
  var LAYOUT_KEY = 'notepad.layout.v1';
  var layoutPref = (function () { try { return localStorage.getItem(LAYOUT_KEY) === 'dock' ? 'dock' : 'side'; } catch (e) { return 'side'; } })();
  var layoutSeps = [document.createElement('span'), document.createElement('span')];
  layoutSeps.forEach(function (x) { x.className = 'act-sep'; x.setAttribute('aria-hidden', 'true'); });
  function layoutNow() { return layoutPref === 'dock' && window.matchMedia('(min-width: 721px)').matches ? 'dock' : 'side'; }
  function applyLayout() {
    var L = layoutNow(), body = document.body;
    body.classList.toggle('lay-dock', L === 'dock');
    body.classList.toggle('lay-side', L === 'side');
    body.classList.remove('notes-open');
    var topActions = document.querySelector('.top-actions'), foot = $('railFoot'), slot = $('dockSlot');
    var strip = $('tabstrip'), findrow = document.querySelector('.findrow'), desk = document.querySelector('.desk');
    var mascotWrap = $('mascotWrap'), cursorWrap = $('cursorWrap'), userWrap = els.userBtn.parentNode, themeWrap = els.themeBtn.parentNode, remWrap = els.remBtn.parentNode;
    var put = function (parent, list) { list.forEach(function (e) { parent.appendChild(e); }); };
    if (L === 'dock') {
      put(slot, [els.newBtn, layoutSeps[0], els.graphBtn, $('splitWrap'), layoutSeps[1], mascotWrap, cursorWrap, els.modeBtn, themeWrap, remWrap, els.settingsBtn]);
      put(topActions, [userWrap]);
      findrow.insertBefore(strip, findrow.querySelector('.searchbox'));
    } else {
      put(topActions, [els.graphBtn, $('splitWrap'), userWrap, els.newBtn]);
      put(foot, [mascotWrap, cursorWrap, els.modeBtn, themeWrap, remWrap, els.settingsBtn]);
      desk.insertBefore(strip, els.panes);
    }
    var dn = $('dockNotes'); if (dn) dn.setAttribute('aria-expanded', 'false');
  }
  function setLayout(v) {
    layoutPref = v === 'dock' ? 'dock' : 'side';
    try { localStorage.setItem(LAYOUT_KEY, layoutPref); } catch (e) {}
    applyLayout();
    hint(layoutPref === 'dock' ? 'layout: bottom dock' : 'layout: sidebar');
  }
  $('dockNotes').addEventListener('click', function () {
    var on = !document.body.classList.contains('notes-open');
    document.body.classList.toggle('notes-open', on);
    $('dockNotes').setAttribute('aria-expanded', on ? 'true' : 'false');
  });
  document.addEventListener('mousedown', function (e) {
    if (document.body.classList.contains('notes-open') && !e.target.closest('.rail') && !e.target.closest('#dockNotes')) {
      document.body.classList.remove('notes-open');
      $('dockNotes').setAttribute('aria-expanded', 'false');
    }
  });
  els.list.addEventListener('click', function (e) {
    if (document.body.classList.contains('lay-dock') && e.target.closest('.item')) document.body.classList.remove('notes-open');
  });

  // ============================================================
  // Cursor picker (next to the mascot picker): a pointer that matches a mascot, or your pencil.
  // ============================================================
  var CUR_KEY = 'notepad.cursor.v1';
  var CUR_INK = '#1f2b23', CUR_D = '#3a3260', CUR_L = '#cfc3f5';
  var CURSORS = [
    { id: 'boo', name: 'Boo', px: 28, hot: [3, 3], link: true,
      a: "<path d='M3 3 L14 8 C22 8 27 14 27 21 L27 29 L23 26 L19.5 29 L16 26 L12.5 29 L10 26 L10 16 Z' fill='" + CUR_L + "' stroke='" + CUR_D + "' stroke-width='1.6' stroke-linejoin='round'/><circle cx='16' cy='17' r='1.8' fill='" + CUR_D + "'/><circle cx='22' cy='17' r='1.8' fill='" + CUR_D + "'/><ellipse cx='14' cy='21' rx='2' ry='1.2' fill='#f6a9c4' opacity='.8'/><ellipse cx='24.5' cy='21' rx='2' ry='1.2' fill='#f6a9c4' opacity='.8'/>",
      b: "<circle cx='27' cy='6' r='4' fill='#ffb347' stroke='" + CUR_D + "' stroke-width='1.2'/>" },
    { id: 'system', name: 'Standard', system: true }
  ];
  var curPref = (function () {
    try { var v = JSON.parse(localStorage.getItem(CUR_KEY) || '{}') || {}; return { id: v.id === 'system' ? 'system' : 'boo' }; } catch (e) { return { id: 'boo' }; }
  })();
  function curById(id) { for (var i = 0; i < CURSORS.length; i++) if (CURSORS[i].id === id) return CURSORS[i]; return CURSORS[0]; }
  function curSvg(c, link, px) {
    return "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' width='" + px + "' height='" + px + "'>" + c.a + (link ? c.b : '') + '</svg>';
  }
  function curCss(c, link) {
    var h = [Math.round(c.hot[0] * c.px / 32), Math.round(c.hot[1] * c.px / 32)];
    return 'url("data:image/svg+xml;utf8,' + encodeURIComponent(curSvg(c, link, c.px)) + '") ' + h[0] + ' ' + h[1] + ', auto';
  }
  function curActive() {
    return curById(curPref.id);
  }
  function applyCursor() {
    if (!curPref || !CURSORS) return;
    var st = document.getElementById('cursorStyle');
    if (!st) { st = document.createElement('style'); st.id = 'cursorStyle'; document.head.appendChild(st); }
    var c = curActive();
    if (c.system) { st.textContent = 'html, body, body * { cursor: revert !important; }'; return; }
    var clickable = ':is(a, button, [role="button"], [role="tab"], select, summary, label, .item, .tab-item, .stack-li)';
    st.textContent = 'html, body, body * { cursor: ' + curCss(c, false) + ' !important; }' +
      (c.link ? '\n' + clickable + ', ' + clickable + ' * { cursor: ' + curCss(c, true) + ' !important; }' : '');
  }
  function saveCursor() { try { localStorage.setItem(CUR_KEY, JSON.stringify(curPref)); } catch (e) {} applyCursor(); }
  // The cursor button is an on/off switch: on = Boo's pointer, off = the standard arrow.
  function syncCursorBtn() {
    var b = $('cursorBtn'), on = curPref.id !== 'system';
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-haspopup', 'false'); b.removeAttribute('aria-expanded'); b.removeAttribute('aria-controls');
    b.setAttribute('aria-label', on ? 'Use the standard cursor' : 'Use the Boo cursor');
    b.title = on ? 'Boo cursor on (click for the standard arrow)' : 'Standard cursor (click for the Boo cursor)';
  }
  $('cursorBtn').addEventListener('click', function () { curPref.id = curPref.id === 'system' ? 'boo' : 'system'; saveCursor(); syncCursorBtn(); });
  syncCursorBtn();
  applyCursor();

  window.matchMedia('(min-width: 721px)').addEventListener('change', applyLayout);
  applyLayout();

  showText(getNote(activeId));
  loadReminders();
  renderReminders();
  loadSettings();
  applySettings();
  buildEditMenu();
  renderGroupBar();
  buildPadTools();
  setFontScale(readFontScale());
  renderPad();
  renderNoteChrome();
  renderList();
  renderStatus();
  els.text.focus();
  setInterval(checkDue, 5000);
  checkDue();
})();

// Keep every popup panel on screen: after one opens, nudge it back inside the window if it sticks out.
(function () {
  function fit(p) {
    p.style.translate = '';
    var wrap = p.closest('.theme-wrap'), btn = wrap && !wrap.classList.contains('emoji-pop') && wrap.querySelector('button');   // the emoji picker opened from @ stays at the cursor
    if (p.classList.contains('edit-panel') && btn) {   // editor-toolbar popups: float over everything so the note's edges never cut them off
      var br = btn.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight, m0 = 8;
      var left = Math.min(Math.max(m0, br.left), innerWidth - pw - m0);
      var top = br.bottom + 8;
      if (top + ph > innerHeight - m0) top = Math.max(m0, br.top - ph - 8);
      p.style.position = 'fixed'; p.style.right = 'auto'; p.style.bottom = 'auto';
      p.style.left = Math.round(left) + 'px'; p.style.top = Math.round(top) + 'px';
    }
    var r = p.getBoundingClientRect(), m = 8, dx = 0, dy = 0;
    if (r.left < m) dx = m - r.left;
    else if (r.right > innerWidth - m) dx = innerWidth - m - r.right;
    if (r.top < m) dy = m - r.top;
    else if (r.bottom > innerHeight - m) dy = innerHeight - m - r.bottom;
    if (dx || dy) p.style.translate = Math.round(dx) + 'px ' + Math.round(dy) + 'px';
  }
  var mo = new MutationObserver(function (list) {
    list.forEach(function (m) { var p = m.target; if (!p.hidden) requestAnimationFrame(function () { fit(p); }); });
  });
  document.querySelectorAll('.theme-panel').forEach(function (p) { mo.observe(p, { attributes: true, attributeFilter: ['hidden'] }); });
  addEventListener('resize', function () { document.querySelectorAll('.theme-panel:not([hidden])').forEach(fit); });
})();

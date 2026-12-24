// Share: lets a person share a note with other Peekaboo users and keeps every copy in sync.
// Talks to the sync server (server/server.js). Notes that are not shared never leave this computer.
(function () {
  'use strict';
  var P = window.__peek, M = window.PeekMerge;
  if (!P || !M) return;
  var prof = P.profile();
  if (!prof) return;

  var SRV_KEY = 'peek.share.server';
  var SEC_KEY = 'peek.share.secret.' + prof.id;
  var META_KEY = 'peek.share.meta.' + prof.id;
  var me = String(prof.username || '').toLowerCase();

  function server() { try { return (localStorage.getItem(SRV_KEY) || 'http://localhost:8787').replace(/\/+$/, ''); } catch (e) { return 'http://localhost:8787'; } }
  function secret() {
    var s = '';
    try { s = localStorage.getItem(SEC_KEY) || ''; } catch (e) {}
    if (s.length < 16) {
      var a = new Uint8Array(24); crypto.getRandomValues(a);
      s = Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      try { localStorage.setItem(SEC_KEY, s); } catch (e) {}
    }
    return s;
  }
  var meta = {};                          // sid -> { owner, members: [{u, name}] }
  try { meta = JSON.parse(localStorage.getItem(META_KEY) || '{}') || {}; } catch (e) {}
  function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {} }

  var online = false, statusMsg = 'Connecting…', es = null, retryT = null, connecting = false, blocked = false;
  var pushing = false, pushT = null, known = null;
  var lastImgs = {}, lastColor = {};

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function noteBySid(sid) { var l = P.notes(); for (var i = 0; i < l.length; i++) if (l[i].sid === sid) return l[i]; return null; }
  function sharedNotes() { return P.notes().filter(function (n) { return n.sid; }); }
  function imgKey(n) { return Object.keys(n.images || {}).sort().join(','); }
  function api(path, body) {
    var opt = { headers: { 'x-user': me, 'x-secret': secret(), 'Content-Type': 'application/json' } };
    if (body !== undefined) { opt.method = 'POST'; opt.body = JSON.stringify(body); }
    return fetch(server() + path, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var er = new Error(j.error || 'Server error (' + r.status + ')'); er.status = r.status; throw er; } return j; });
    });
  }
  function colorFor(u) { var h = 0; for (var i = 0; i < u.length; i++) h = (h * 31 + u.charCodeAt(i)) >>> 0; return ['#e58fa6', '#8ab4f8', '#f2c46d', '#7fb08a', '#b79bf0', '#f19b6b'][h % 6]; }
  function avatar(u, name) {
    var a = el('span', 'sh-av', (name || u).charAt(0).toUpperCase());
    a.style.background = colorFor(u); a.title = name || u; return a;
  }

  // ---- applying changes that arrive from the server ----
  function applyDoc(doc) {
    meta[doc.sid] = { owner: doc.owner, members: doc.members };
    saveMeta();
    var n = noteBySid(doc.sid), byName = '';
    doc.members.forEach(function (m) { if (m.u === doc.by) byName = m.name; });
    var fromOther = doc.by && doc.by !== me;
    if (!n) {
      var lid = P.getNote(doc.sid) ? doc.sid + P.uid().slice(-4) : doc.sid;        // same id already used by a plain note: use another local id
      var color = doc.color || '#f2c46d';
      var grp = doc.group || '';
      P.addNote({ id: lid, text: doc.text, updated: doc.updated || Date.now(), color: color, pinned: false, sketch: '', sketchBase: '', sketchObjs: [], group: grp, images: doc.images || {}, order: 0, sid: doc.sid, sbase: doc.text, srev: doc.rev, sby: fromOther ? byName : '' });
      lastImgs[doc.sid] = imgKey(P.getNote(lid)); lastColor[doc.sid] = color;
      if (fromOther) P.hint('"' + (doc.text.split('\n')[0] || 'Untitled').slice(0, 30) + '" was shared with you');
      return;
    }
    if (typeof n.srev === 'number' && doc.rev <= n.srev) { P.renderList(); return; }
    var mine = n.text, base = typeof n.sbase === 'string' ? n.sbase : doc.text;
    var merged = mine === base ? doc.text : M.merge3(base, mine, doc.text);
    var textChanged = merged !== mine;
    n.text = merged; n.sbase = doc.text; n.srev = doc.rev;
    if (fromOther) { n.sby = byName; if (textChanged) n.updated = doc.updated || Date.now(); }
    n.images = n.images || {};
    Object.keys(doc.images || {}).forEach(function (k) { if (!(k in n.images)) n.images[k] = doc.images[k]; });
    if (doc.color && n.color === lastColor[n.sid]) n.color = doc.color;
    lastColor[n.sid] = doc.color || n.color;
    if (textChanged) {
      P.refreshEditor(n);
      if (fromOther) P.hint(byName + ' edited "' + (n.text.split('\n')[0] || 'Untitled').slice(0, 30) + '"');
    }
    P.renderList(); P.renderStatus(); P.save();
    if (merged !== doc.text) schedulePush();
    refreshUi();
  }
  function unlink(sid, why) {
    var n = noteBySid(sid);
    delete meta[sid]; saveMeta();
    if (!n) return;
    delete n.sid; delete n.sbase; delete n.srev; delete n.sby;
    if (known) known[sid] = false;
    P.renderList(); P.save(); refreshUi();
    if (why) P.hint(why);
  }
  function reconcile(docs) {
    var seen = {};
    docs.forEach(function (d) { seen[d.sid] = true; applyDoc(d); });
    sharedNotes().forEach(function (n) { if (!seen[n.sid]) unlink(n.sid, ''); });
    known = {}; sharedNotes().forEach(function (n) { known[n.sid] = true; });
    schedulePush();
  }

  // ---- sending my changes ----
  function dirty(n) { return n.sid && (n.text !== n.sbase || imgKey(n) !== lastImgs[n.sid] || n.color !== lastColor[n.sid]); }
  function schedulePush() { clearTimeout(pushT); pushT = setTimeout(flush, 350); }
  function flush() {
    if (pushing || !online) return;
    var n = sharedNotes().filter(dirty)[0];
    if (!n) return;
    pushing = true;
    var sent = n.text, sentImgs = imgKey(n), sentColor = n.color;
    api('/api/docs/' + n.sid + '/push', { base: n.sbase, text: sent, images: n.images || {}, color: n.color || '' }).then(function (r) {
      var doc = r.doc, cur = n.text;
      lastImgs[n.sid] = sentImgs; lastColor[n.sid] = sentColor;
      meta[n.sid] = { owner: doc.owner, members: doc.members }; saveMeta();
      if (typeof n.srev !== 'number' || doc.rev >= n.srev) {
        var merged = cur === sent ? doc.text : M.merge3(sent, cur, doc.text);
        n.sbase = doc.text; n.srev = doc.rev;
        if (merged !== cur) { n.text = merged; P.refreshEditor(n); }
        Object.keys(doc.images || {}).forEach(function (k) { n.images = n.images || {}; if (!(k in n.images)) n.images[k] = doc.images[k]; });
        P.save();
      }
    }).catch(function (e) {
      if (e.status === 404) unlink(n.sid, 'This shared note is no longer shared with you.');
      else setStatus(false, e.message);
    }).then(function () { pushing = false; if (sharedNotes().some(dirty)) schedulePush(); });
  }
  // a shared note that was deleted here: the owner stops sharing it, anyone else just leaves
  function checkDeleted() {
    if (!known || !online) return;
    Object.keys(known).forEach(function (sid) {
      if (known[sid] && !noteBySid(sid)) {
        known[sid] = false;
        api('/api/docs/' + sid + '/leave', {}).catch(function () {});
        delete meta[sid]; saveMeta();
      }
    });
    refreshUi();
  }
  window.__shareSync = function () { checkDeleted(); if (sharedNotes().some(dirty)) schedulePush(); };

  // ---- connection ----
  function setStatus(ok, msg) {
    online = ok; statusMsg = ok ? 'Connected' : (msg || 'Not connected');
    refreshUi();
  }
  function connect() {
    if (connecting || blocked) return;
    connecting = true;
    clearTimeout(retryT);
    fetch(server() + '/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: me, secret: secret(), name: prof.name }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var er = new Error(j.error || 'Server error'); er.status = r.status; throw er; } }); })
      .then(openStream)
      .catch(function (e) {
        if (e.status === 403) { blocked = true; setStatus(false, e.message); return; }
        setStatus(false, 'Cannot reach the share server at ' + server());
        retryT = setTimeout(connect, 8000);
      })
      .then(function () { connecting = false; });
  }
  function openStream() {
    if (es) { try { es.close(); } catch (e) {} }
    es = new EventSource(server() + '/api/events?u=' + encodeURIComponent(me) + '&s=' + encodeURIComponent(secret()));
    es.onopen = function () {
      api('/api/docs').then(function (r) { setStatus(true); reconcile(r.docs || []); }).catch(function (e) { setStatus(false, e.message); });
    };
    es.addEventListener('doc', function (ev) { try { applyDoc(JSON.parse(ev.data)); } catch (e) {} });
    es.addEventListener('gone', function (ev) {
      try { var sid = JSON.parse(ev.data).sid; var n = noteBySid(sid); if (n) unlink(sid, 'Sharing stopped for "' + (n.text.split('\n')[0] || 'Untitled').slice(0, 30) + '". You keep your copy.'); } catch (e) {}
    });
    es.onerror = function () {
      setStatus(false, 'Lost the connection. Retrying…');
      if (es && es.readyState === 2) { retryT = setTimeout(connect, 5000); }
    };
  }

  // ---- the Share button and panel ----
  var shareBtn, panel, cnt, bar, tabShared, cntShared, panelMsg = '', panelBusy = false;
  function build() {
    var pin = $('pinBtn');
    if (!pin || $('shareBtn')) return;
    var wrap = el('div', 'theme-wrap');
    shareBtn = el('button', 'chip share-btn');
    shareBtn.id = 'shareBtn'; shareBtn.type = 'button';
    shareBtn.setAttribute('aria-haspopup', 'true'); shareBtn.setAttribute('aria-expanded', 'false'); shareBtn.setAttribute('aria-controls', 'sharePanel');
    shareBtn.title = 'Share this note with other people. Whatever either of you changes shows up for both.';
    shareBtn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.6c2.7 0 4.5 1.8 4.5 4.4"/></svg><span class="lbl">Share</span>';
    cnt = el('span', 'share-cnt'); cnt.hidden = true; shareBtn.appendChild(cnt);
    panel = el('div', 'theme-panel edit-panel share-panel'); panel.id = 'sharePanel'; panel.hidden = true;
    panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'Share this note');
    wrap.appendChild(shareBtn); wrap.appendChild(panel);
    pin.parentNode.insertBefore(wrap, pin);
    if (P.registerPanel) P.registerPanel(shareBtn, panel);   // so a click outside (or opening another menu) closes it
    shareBtn.addEventListener('click', function () { panelMsg = ''; renderPanel(); P.togglePanel(shareBtn, panel); });

    bar = el('div', 'share-bar'); bar.hidden = true; bar.setAttribute('role', 'status');
    var shots = $('shots'); shots.parentNode.insertBefore(bar, shots);

    var tp = $('tabPinned');
    tabShared = el('button', 'tab'); tabShared.id = 'tabShared'; tabShared.type = 'button'; tabShared.setAttribute('aria-pressed', 'false');
    tabShared.appendChild(document.createTextNode('Shared ')); cntShared = el('span', null, '0'); tabShared.appendChild(cntShared);
    // The "Shared" tab is no longer shown in the notes list (it only crowded the Import button); the button is kept off-screen so the code below still works.
    tabShared.addEventListener('click', function () {
      window.__shareOnly = true;
      $('tabAll').setAttribute('aria-pressed', 'false'); $('tabPinned').setAttribute('aria-pressed', 'false'); tabShared.setAttribute('aria-pressed', 'true');
      P.renderList();
    });
    ['tabAll', 'tabPinned'].forEach(function (id) {
      $(id).addEventListener('click', function () { window.__shareOnly = false; tabShared.setAttribute('aria-pressed', 'false'); }, true);
    });
  }

  function activeNote() { return P.getNote(P.activeId()); }
  function refreshUi() {
    if (!shareBtn) return;
    var n = activeNote(), m = n && n.sid ? meta[n.sid] : null;
    var others = m ? m.members.filter(function (x) { return x.u !== me; }) : [];
    cnt.hidden = !m || !others.length; cnt.textContent = String(others.length);
    shareBtn.classList.toggle('on', !!m);
    cntShared.textContent = String(sharedNotes().length);
    if (m) {
      bar.hidden = false; bar.textContent = '';
      bar.appendChild(el('span', 'sh-dot' + (online ? ' on' : ''), ''));
      var names = m.members.filter(function (x) { return x.u !== me; }).map(function (x) { return x.name; });
      var ownerName = (m.members.filter(function (x) { return x.u === m.owner; })[0] || {}).name || m.owner;
      var who = m.owner === me ? (names.length ? 'Shared with ' + names.join(', ') : 'Shared (only you so far)') : 'Shared by ' + ownerName;
      bar.appendChild(document.createTextNode(who + ' · ' + (online ? 'changes sync live' : 'offline, changes will sync when back online')));
    } else bar.hidden = true;
    if (panel && !panel.hidden && !panelBusy && !panel.contains(document.activeElement)) renderPanel();
  }
  var lastActive = null;
  setInterval(function () { var a = P.activeId(); if (a !== lastActive) { lastActive = a; refreshUi(); } }, 500);

  window.__shareBadge = function (n) {
    var m = meta[n.sid]; if (!m) return null;
    var s = el('span', 'item-share'); s.title = 'Shared with ' + m.members.map(function (x) { return x.name; }).join(', ');
    m.members.slice(0, 3).forEach(function (x) { s.appendChild(avatar(x.u, x.name)); });
    if (m.members.length > 3) s.appendChild(el('span', 'sh-more', '+' + (m.members.length - 3)));
    return s;
  };

  function renderPanel() {
    var n = activeNote(); if (!n || !panel) return;
    panel.textContent = '';
    var m = n.sid ? meta[n.sid] : null;
    var h = el('div', 'sh-head'); h.appendChild(el('strong', null, 'Share this note'));
    var st = el('span', 'sh-status' + (online ? ' on' : ''), (online ? '● ' : '○ ') + statusMsg); h.appendChild(st);
    panel.appendChild(h);

    var row = el('div', 'sh-add');
    var inp = el('input'); inp.type = 'text'; inp.placeholder = 'Add a person by username'; inp.setAttribute('aria-label', 'Username to share with'); inp.autocomplete = 'off'; inp.maxLength = 20;
    var add = el('button', 'chip', 'Add'); add.type = 'button';
    row.appendChild(inp); row.appendChild(add); panel.appendChild(row);
    function doAdd() {
      var u = inp.value.trim().toLowerCase().replace(/^@/, '');
      if (!u) return;
      if (u === me) { panelMsg = 'That is you.'; renderPanel(); return; }
      if (!online) { panelMsg = 'Not connected to the share server. ' + statusMsg; renderPanel(); return; }
      panelBusy = true; add.disabled = true; panelMsg = 'Sharing…'; msg.textContent = panelMsg;
      // share one note (start sharing it if needed) and add the person to it
      function shareOne(note) {
        var ready = note.sid ? Promise.resolve() : api('/api/docs', { sid: note.id, text: note.text, images: note.images || {}, color: note.color || '', group: note.group || '' }).then(function (r) {
          note.sid = note.id; note.sbase = r.doc.text; note.srev = r.doc.rev; note.sby = '';
          lastImgs[note.sid] = imgKey(note); lastColor[note.sid] = note.color; known = known || {}; known[note.sid] = true;
          meta[note.sid] = { owner: r.doc.owner, members: r.doc.members }; saveMeta(); P.save();
        });
        return ready.then(function () { return api('/api/docs/' + note.sid + '/add', { username: u }); }).then(function (r) {
          meta[note.sid] = { owner: r.doc.owner, members: r.doc.members }; saveMeta(); note.srev = r.doc.rev; return r;
        }, function (e) { if (/already has this note/.test(e.message)) return null; throw e; });
      }
      // the rest of the project (group) this note belongs to goes along with it
      var mates = n.group ? P.notes().filter(function (x) { return x !== n && x.group === n.group; }) : [];
      var ready = api('/api/user?name=' + encodeURIComponent(u)).then(function (x) {
        if (!x.exists) throw new Error('Nobody called "' + u + '" has connected to this server yet. Ask them to open Peekaboo once while online.');
      }).then(function () { return shareOne(n); });
      mates.forEach(function (x) { ready = ready.then(function (r0) { return shareOne(x).then(function () { return r0; }); }); });
      ready.then(function (r) {
        var nm = u;
        if (r) r.doc.members.forEach(function (x) { if (x.u === u) nm = x.name; });
        else (meta[n.sid] ? meta[n.sid].members : []).forEach(function (x) { if (x.u === u) nm = x.name; });
        panelMsg = 'Shared with ' + nm + (mates.length ? ' (with the ' + n.group + ' project: ' + (mates.length + 1) + ' notes)' : '') + '. They can see it now.'; P.renderList(); P.save();
      }).catch(function (e) { panelMsg = e.message; }).then(function () { panelBusy = false; renderPanel(); refreshUi(); });
    }
    add.addEventListener('click', doAdd);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doAdd(); } });
    var msg = el('div', 'sh-msg', panelMsg); msg.setAttribute('aria-live', 'polite'); panel.appendChild(msg);

    panel.appendChild(el('div', 'sh-sub', 'People with access'));
    var list = el('div', 'sh-people');
    var members = m ? m.members : [{ u: me, name: prof.name }];
    var owner = m ? m.owner : me;
    members.forEach(function (x) {
      var r = el('div', 'sh-row');
      r.appendChild(avatar(x.u, x.name));
      var t = el('div', 'sh-who'); t.appendChild(el('span', null, x.name + (x.u === me ? ' (you)' : '')));
      t.appendChild(el('small', null, '@' + x.u + (x.u === owner ? ' · Owner' : ' · Can edit')));
      r.appendChild(t);
      if (m && x.u !== owner && (owner === me || x.u === me)) {
        var rm = el('button', 'chip', x.u === me ? 'Leave' : 'Remove'); rm.type = 'button';
        rm.addEventListener('click', function () {
          rm.disabled = true;
          api('/api/docs/' + n.sid + '/' + (x.u === me ? 'leave' : 'remove'), { username: x.u }).then(function (res) {
            if (res.gone) unlink(n.sid, ''); else { meta[n.sid] = { owner: res.doc.owner, members: res.doc.members }; saveMeta(); }
            panelMsg = x.u === me ? '' : x.name + ' was removed.'; P.renderList();
          }).catch(function (e) { panelMsg = e.message; }).then(function () { renderPanel(); refreshUi(); });
        });
        r.appendChild(rm);
      }
      list.appendChild(r);
    });
    panel.appendChild(list);
    if (m && owner === me) {
      var stop = el('button', 'chip sh-stop', 'Stop sharing'); stop.type = 'button';
      stop.title = 'Everyone keeps their own copy, but changes stop syncing.';
      stop.addEventListener('click', function () {
        api('/api/docs/' + n.sid + '/leave', {}).then(function () { unlink(n.sid, 'Stopped sharing.'); panelMsg = ''; }).catch(function (e) { panelMsg = e.message; }).then(function () { renderPanel(); });
      });
      panel.appendChild(stop);
    }
    panel.appendChild(el('p', 'sh-hint', 'Anyone you add can see and edit this note, and every change shows up for everyone. If two people type at once, both edits are kept.'));

    var det = el('details', 'sh-srv'); det.appendChild(el('summary', null, 'Share server'));
    var si = el('input'); si.type = 'text'; si.value = server(); si.setAttribute('aria-label', 'Share server address');
    var sv = el('button', 'chip', 'Save & reconnect'); sv.type = 'button';
    sv.addEventListener('click', function () {
      var v = si.value.trim(); if (!/^https?:\/\//i.test(v)) v = 'http://' + v;
      try { localStorage.setItem(SRV_KEY, v.replace(/\/+$/, '')); } catch (e) {}
      blocked = false; setStatus(false, 'Connecting…'); connect(); setTimeout(renderPanel, 800);
    });
    det.appendChild(si); det.appendChild(sv);
    if (!online) det.open = true;
    panel.appendChild(det);
  }

  build();
  lastSeedImgs();
  function lastSeedImgs() { sharedNotes().forEach(function (n) { lastColor[n.sid] = n.color; }); }
  known = null;
  refreshUi();
  connect();
})();

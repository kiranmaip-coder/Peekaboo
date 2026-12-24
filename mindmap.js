/* Mind map: a pan-and-zoom canvas of connected idea boxes, saved inside each note.
   app.js hands it the open note through window.ClioBridge, then calls MindMap.open(). */
(function () {
  'use strict';

  var COLORS = ['#7fb08a', '#f08a7a', '#6fa8dc', '#f4c95d', '#b39ddb', '#4db6ac', '#f48fb1', '#a1887f'];
  var ROOT_FILL = '#2f4a3a';
  var NS = 'http://www.w3.org/2000/svg';
  var FONT = '600 15px "Figtree", "Segoe UI", sans-serif';
  var measure = document.createElement('canvas').getContext('2d');
  var HGAP = 70, VGAP = 14, MAXW = 210;

  var S = null;   // the open map: { note, m, sel, undo, redo, free, ui... }

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function mk(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  // ---------- model ----------
  function byId(id) { for (var i = 0; i < S.m.nodes.length; i++) if (S.m.nodes[i].id === id) return S.m.nodes[i]; return null; }
  function kids(id) { return S.m.nodes.filter(function (n) { return n.p === id; }); }
  function rootNode() { return S.m.nodes.filter(function (n) { return !n.p; })[0]; }
  function descendants(id) {
    var out = [], stack = [id];
    while (stack.length) { var cur = stack.pop(); kids(cur).forEach(function (k) { out.push(k); stack.push(k.id); }); }
    return out;
  }
  function visible(n) {
    for (var p = n.p ? byId(n.p) : null; p; p = p.p ? byId(p.p) : null) if (p.c) return false;
    return true;
  }
  function colorIndex(n) {
    if (!n.p) return -1;
    if (typeof n.k === 'number' && n.k >= 0) return n.k;
    var par = byId(n.p);
    if (!par.p) return Math.max(0, kids(par.id).indexOf(n)) % COLORS.length;
    return colorIndex(par);
  }
  function colorOf(n) { if (n.cc) return n.cc; var i = colorIndex(n); return i < 0 ? ROOT_FILL : COLORS[i % COLORS.length]; }
  function lum(hex) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }
  function fsOf(n) { return [13, 15, 18][typeof n.s === 'number' ? n.s : 1] + (n.p ? 0 : 3); }
  function fontOf(n) { return (n.b || !n.p ? '700 ' : '600 ') + fsOf(n) + 'px "Figtree", "Segoe UI", sans-serif'; }

  function sizeOf(n) {
    var key = n.t + '|' + (n.p ? 1 : 0) + '|' + n.s + '|' + (n.b ? 1 : 0) + '|' + (n.e || '') + '|' + (n.sh || '');
    if (n._key === key) return n;
    measure.font = fontOf(n);
    var words = ((n.e ? n.e + ' ' : '') + (n.t || ' ')).split(/\s+/), lines = [], cur = '';
    var maxw = n.p ? MAXW : 260;
    words.forEach(function (w) {
      var test = cur ? cur + ' ' + w : w;
      if (measure.measureText(test).width > maxw && cur) { lines.push(cur); cur = w; } else cur = test;
    });
    lines.push(cur);
    if (lines.length > 4) { lines = lines.slice(0, 4); lines[3] = lines[3].replace(/.{0,2}$/, '') + '\u2026'; }
    var w = 0;
    lines.forEach(function (l) { w = Math.max(w, measure.measureText(l).width); });
    n._lines = lines;
    n._lh = Math.round(fsOf(n) * 1.35);
    n._w = Math.max(n.p ? 80 : 130, Math.ceil(w) + (n.p ? 34 : 48));
    n._h = lines.length * n._lh + (n.p ? 20 : 28);
    if (n.sh === 'ellipse') { n._w = Math.ceil(n._w * 1.25); n._h = Math.ceil(n._h * 1.3); }
    else if (n.sh === 'hex') n._w += 28;
    n._key = key;
    return n;
  }

  function snapshot() { return JSON.stringify(S.m, function (k, v) { return k.charAt(0) === '_' ? undefined : v; }); }
  function pushUndo() { S.undo.push(snapshot()); if (S.undo.length > 60) S.undo.shift(); S.redo = []; }
  function restore(json) { S.m = JSON.parse(json); S.note.mind = S.m; if (!byId(S.sel)) S.sel = rootNode().id; }
  function persist(structural) {
    S.note.mind = S.m;
    window.ClioBridge.changed(!!structural);
  }

  // ---------- tidy layout: branches fan out left and right of the centre ----------
  function subtreeH(n) {
    sizeOf(n);
    var ks = n.c ? [] : kids(n.id);
    if (!ks.length) return n._h;
    var sum = 0;
    ks.forEach(function (k) { sum += subtreeH(k); });
    return Math.max(n._h, sum + (ks.length - 1) * VGAP);
  }
  function place(n, cy, dir) {
    var ks = n.c ? [] : kids(n.id);
    if (!ks.length) return;
    var total = 0;
    ks.forEach(function (k) { total += subtreeH(k); });
    total += (ks.length - 1) * VGAP;
    var y = cy - total / 2;
    ks.forEach(function (k) {
      var hh = subtreeH(k);
      k.x = Math.round(n.x + dir * (n._w / 2 + HGAP + k._w / 2));
      k.y = Math.round(y + hh / 2);
      y += hh + VGAP;
      place(k, k.y, dir);
    });
  }
  function tidy() {
    var r = rootNode();
    sizeOf(r);
    r.x = 0; r.y = 0;
    var ks = r.c ? [] : kids(r.id);
    var half = Math.ceil(ks.length / 2);
    ks.forEach(function (k, i) { if (k.sd !== 'l' && k.sd !== 'r') k.sd = i < half ? 'r' : 'l'; });
    var right = ks.filter(function (k) { return k.sd === 'r'; }), left = ks.filter(function (k) { return k.sd === 'l'; });
    [[right, 1], [left, -1]].forEach(function (side) {
      var list = side[0], dir = side[1];
      var total = 0;
      list.forEach(function (k) { total += subtreeH(k); });
      total += Math.max(0, list.length - 1) * VGAP;
      var y = -total / 2;
      list.forEach(function (k) {
        var hh = subtreeH(k);
        k.x = Math.round(dir * (r._w / 2 + HGAP + k._w / 2));
        k.y = Math.round(y + hh / 2);
        y += hh + VGAP;
        place(k, k.y, dir);
      });
    });
    S.m.free = false;
  }

  // ---------- drawing ----------
  function edgePath(a, b) {
    var dir = b.x >= a.x ? 1 : -1;
    var x1 = a.x + dir * a._w / 2, y1 = a.y, x2 = b.x - dir * b._w / 2, y2 = b.y;
    var dx = Math.max(30, Math.abs(x2 - x1) / 2) * dir;
    return 'M' + x1 + ' ' + y1 + ' C' + (x1 + dx) + ' ' + y1 + ' ' + (x2 - dx) + ' ' + y2 + ' ' + x2 + ' ' + y2;
  }
  function tint(hex, amt) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    function mix(c) { return Math.round(c + (255 - c) * amt); }
    return 'rgb(' + mix(r) + ',' + mix(g) + ',' + mix(b) + ')';
  }

  // the outline of an idea: rounded box, pill, square, oval or hexagon. grow pushes it outward (for the selection ring).
  function bodyShape(n, rx, grow, attrs, parent) {
    var w = n._w, h = n._h, g = grow || 0;
    if (n.sh === 'ellipse') { attrs.cx = w / 2; attrs.cy = h / 2; attrs.rx = w / 2 + g; attrs.ry = h / 2 + g; return mk('ellipse', attrs, parent); }
    if (n.sh === 'hex') {
      var k = Math.min(h / 2, 22);
      attrs.points = [[k, -g], [w - k, -g], [w + g, h / 2], [w - k, h + g], [k, h + g], [-g, h / 2]].map(function (p) { return p.join(','); }).join(' ');
      attrs['stroke-linejoin'] = 'round';
      return mk('polygon', attrs, parent);
    }
    attrs.x = -g; attrs.y = -g; attrs.width = w + g * 2; attrs.height = h + g * 2; attrs.rx = rx + (g ? g : 0);
    return mk('rect', attrs, parent);
  }

  var HANDLE_R = 11;
  function draw() {
    var ui = S.ui;
    while (ui.gEdges.firstChild) ui.gEdges.removeChild(ui.gEdges.firstChild);
    while (ui.gNodes.firstChild) ui.gNodes.removeChild(ui.gNodes.firstChild);
    var vis = S.m.nodes.filter(visible);
    vis.forEach(sizeOf);
    vis.forEach(function (n) {
      if (!n.p) return;
      var par = byId(n.p);
      mk('path', { d: edgePath(par, n), fill: 'none', stroke: colorOf(n), 'stroke-width': par.p ? 2.5 : 4, 'stroke-linecap': 'round', opacity: par.p ? 0.85 : 1 }, ui.gEdges);
    });
    vis.forEach(function (n) {
      var col = colorOf(n), isRoot = !n.p, sel = n.id === S.sel, solid = isRoot || !byId(n.p).p || !!n.cc;
      var g = mk('g', { 'data-id': n.id, class: 'mm-node' + (sel ? ' is-sel' : '') + (S.drop === n.id ? ' is-drop' : ''), transform: 'translate(' + (n.x - n._w / 2) + ' ' + (n.y - n._h / 2) + ')', style: 'cursor:grab' }, ui.gNodes);
      var rx = n.sh === 'pill' ? n._h / 2 : n.sh === 'box' ? 4 : (isRoot ? 18 : 12);
      if (sel) bodyShape(n, rx, 5, { class: 'mm-ring', fill: 'none', stroke: '#2f6bff', 'stroke-width': 2.5, opacity: 0.9 }, g);
      var rootFill = n.cc || '#1f2937';
      var fill = isRoot ? rootFill : (solid ? col : '#ffffff');
      var dark = isRoot ? lum(rootFill) <= 0.68 : solid && lum(col) <= 0.68;
      var ink = isRoot ? (dark ? '#ffffff' : '#1f2a22') : (solid ? (dark ? '#ffffff' : '#1f2a22') : '#1f2a22');
      var edgeCol = isRoot ? '#111827' : col, edgeW = solid ? 0 : 2, dash = null;
      if (n.bd === 'none') edgeW = 0;
      else if (n.bd === 'thick') { edgeW = 4; if (solid) edgeCol = dark ? '#ffffff' : '#1f2a22'; }
      else if (n.bd === 'dashed') { edgeW = 2.5; dash = '7 5'; if (solid) edgeCol = dark ? '#ffffff' : '#1f2a22'; }
      var body = { fill: fill, stroke: edgeCol, 'stroke-width': edgeW, filter: 'url(#mm-sh)' };
      if (dash) body['stroke-dasharray'] = dash;
      bodyShape(n, rx, 0, body, g);
      if (isRoot) mk('rect', { x: 14, y: n._h - 5, width: n._w - 28, height: 3, rx: 1.5, fill: n.cc ? ink : '#7fb08a', opacity: n.cc ? 0.5 : 0.9 }, g);
      var t = mk('text', { x: n._w / 2, y: 0, 'text-anchor': 'middle', 'font-family': '"Figtree","Segoe UI",sans-serif', 'font-size': fsOf(n), 'font-weight': n.b ? 700 : 400, fill: ink, 'pointer-events': 'none' }, g);
      var top = (n._h - n._lines.length * n._lh) / 2;
      n._lines.forEach(function (l, i) {
        var ts = mk('tspan', { x: n._w / 2, y: top + n._lh * (i + 0.5) + fsOf(n) * 0.35 }, t);
        ts.textContent = l;
      });
      var ks = kids(n.id);
      var side = isRoot ? 1 : (n.x >= rootNode().x ? 1 : -1);
      var edge = side > 0 ? n._w : 0;
      // fold / unfold what hangs off this idea
      if (ks.length) {
        var cx = edge + side * 2;
        var tg = mk('g', { 'data-toggle': n.id, style: 'cursor:pointer' }, g);
        mk('circle', { cx: cx, cy: n._h / 2, r: 9, fill: '#ffffff', stroke: col === ROOT_FILL ? '#7fb08a' : col, 'stroke-width': 2 }, tg);
        var lab = mk('text', { x: cx, y: n._h / 2 + 4, 'text-anchor': 'middle', 'font-size': n.c ? 10 : 14, 'font-weight': 700, fill: '#1f2a22', 'pointer-events': 'none', 'font-family': 'sans-serif' }, tg);
        lab.textContent = n.c ? String(descendants(n.id).length) : '\u2212';
      }
      // the "+" handles: add a branch to this idea (round), or an idea next to it (small, underneath)
      var hx = edge + side * (ks.length ? 32 : 20);
      function handle(x, y, side2, label, tip, cls) {
        var hg = mk('g', { 'data-add': n.id, 'data-side': side2, class: 'mm-h ' + (cls || ''), style: 'cursor:pointer' }, g);
        mk('title', {}, hg).textContent = tip;
        mk('circle', { cx: x, cy: y, r: HANDLE_R, fill: '#2f6bff', stroke: '#ffffff', 'stroke-width': 2 }, hg);
        mk('path', { d: 'M' + (x - 4.5) + ' ' + y + 'H' + (x + 4.5) + 'M' + x + ' ' + (y - 4.5) + 'V' + (y + 4.5), stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round' }, hg);
      }
      var hs = mk('g', { class: 'mm-hs' }, g);
      mk('rect', { x: side > 0 ? n._w - 4 : -(ks.length ? 50 : 36), y: -6, width: (ks.length ? 54 : 40) + 4, height: n._h + 12, fill: 'transparent' }, hs);
      if (!isRoot) mk('rect', { x: 0, y: n._h - 2, width: n._w, height: 36, fill: 'transparent' }, hs);
      g.insertBefore(hs, g.firstChild);
      if (isRoot) {
        handle(n._w + 20, n._h / 2, 'r', '+', 'Add a branch on the right (Tab)');
        handle(-20, n._h / 2, 'l', '+', 'Add a branch on the left');
      } else {
        handle(hx, n._h / 2, side > 0 ? 'r' : 'l', '+', 'Add a branch to this idea (Tab)');
        handle(n._w / 2, n._h + 17, '', '+', 'Add an idea next to this one (Enter)', 'sib');
      }
      g.querySelectorAll('.mm-h').forEach(function (hh) { hs.appendChild(hh); });
    });
    applyView();
    syncFormat();
  }

  function applyView() {
    var v = S.m.view, ui = S.ui;
    ui.gView.setAttribute('transform', 'translate(' + v.x + ' ' + v.y + ') scale(' + v.z + ')');
    ui.stage.style.backgroundSize = (28 * v.z) + 'px ' + (28 * v.z) + 'px';
    ui.stage.style.backgroundPosition = v.x + 'px ' + v.y + 'px';
    ui.zoomLabel.textContent = Math.round(v.z * 100) + '%';
  }

  function fit(animate) {
    var vis = S.m.nodes.filter(visible);
    vis.forEach(sizeOf);
    var r = S.ui.svg.getBoundingClientRect();
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    vis.forEach(function (n) { x0 = Math.min(x0, n.x - n._w / 2); x1 = Math.max(x1, n.x + n._w / 2 + 14); y0 = Math.min(y0, n.y - n._h / 2); y1 = Math.max(y1, n.y + n._h / 2); });
    var pad = 70, w = Math.max(1, x1 - x0), hh = Math.max(1, y1 - y0);
    var z = Math.max(0.25, Math.min(1.4, Math.min((r.width - pad * 2) / w, (r.height - pad * 2 - 40) / hh)));
    S.m.view = { z: z, x: r.width / 2 - ((x0 + x1) / 2) * z, y: (r.height + 40) / 2 - ((y0 + y1) / 2) * z };
    applyView();
  }

  function zoomAt(sx, sy, factor) {
    var v = S.m.view, nz = Math.max(0.2, Math.min(3, v.z * factor));
    var wx = (sx - v.x) / v.z, wy = (sy - v.y) / v.z;
    S.m.view = { z: nz, x: sx - wx * nz, y: sy - wy * nz };
    applyView();
    persist(false);
  }

  // ---------- actions ----------
  function select(id) { S.sel = id; draw(); }

  function addChild(parentId, startEdit, side) {
    var par = byId(parentId);
    if (!par) return;
    pushUndo();
    if (par.c) par.c = false;
    var siblings = kids(parentId);
    var node = { id: uid(), t: 'New idea', x: par.x, y: par.y, p: parentId, c: false };
    if (!par.p) node.sd = side === 'l' || side === 'r' ? side : (kids(parentId).filter(function (k) { return k.sd === 'r'; }).length <= kids(parentId).filter(function (k) { return k.sd === 'l'; }).length ? 'r' : 'l');
    sizeOf(par);
    var dir = par.p ? (par.x >= rootNode().x ? 1 : -1) : (node.sd === 'l' ? -1 : 1);
    node.x = par.x + dir * (par._w / 2 + HGAP + 60);
    node.y = par.y + siblings.length * 50 - (siblings.length ? 0 : 0);
    S.m.nodes.push(node);
    if (!S.m.free) tidy();
    S.sel = node.id;
    draw();
    persist(true);
    if (startEdit !== false) edit(node.id, true);
  }

  function addSiblingOf(id) {
    var n = byId(id);
    if (!n || !n.p) { addChild(id); return; }
    var par = byId(n.p);
    addChild(n.p, true, par && !par.p ? n.sd : undefined);
  }
  function addSibling() {
    var n = byId(S.sel);
    if (!n || !n.p) { addChild(S.sel); return; }
    addChild(n.p);
  }

  function removeSel() {
    var n = byId(S.sel);
    if (!n) return;
    if (!n.p) { window.ClioBridge.hint('the centre idea cannot be deleted'); return; }
    pushUndo();
    var gone = {};
    gone[n.id] = true;
    descendants(n.id).forEach(function (d) { gone[d.id] = true; });
    var par = n.p;
    S.m.nodes = S.m.nodes.filter(function (x) { return !gone[x.id]; });
    S.sel = par;
    if (!S.m.free) tidy();
    draw();
    persist(true);
  }

  function setColor(i) {
    var n = byId(S.sel);
    if (!n) return;
    pushUndo();
    if (!n.p) { n.cc = COLORS[i % COLORS.length]; draw(); persist(true); return; }
    n.k = i;
    draw();
    persist(true);
  }

  function toggleCollapse(id) {
    var n = byId(id);
    if (!n || !kids(id).length) return;
    pushUndo();
    n.c = !n.c;
    if (!S.m.free) tidy();
    draw();
    persist(true);
  }

  // text size, bold, shape and own colour of the selected idea
  function fmt(fn) {
    var n = byId(S.sel);
    if (!n) return;
    pushUndo();
    fn(n);
    n._key = null;
    if (!S.m.free) tidy();
    draw();
    persist(true);
  }
  function syncFormat() {
    var n = byId(S.sel), ui = S.ui;
    if (!n || !ui.boldB) return;
    ui.boldB.classList.toggle('on', !!n.b);
    ui.shapeSel.value = n.sh || 'round';
    ui.borderSel.value = n.bd || '';
    ui.iconSel.value = n.e || '';
    var cur = n.p ? colorOf(n) : (n.cc || '#1f2937');
    ui.colorIn.value = /^#[0-9a-f]{6}$/i.test(cur) ? cur : '#2f4a3a';
  }
  function reparent(id, newP, sideHint) {
    var n = byId(id), tp = byId(newP);
    if (!n || !tp || !n.p || id === newP || descendants(id).some(function (d) { return d.id === newP; })) return false;
    n.p = newP;
    delete n.k;
    tp.c = false;
    if (!tp.p) n.sd = sideHint || n.sd;
    else delete n.sd;
    S.m.free = false;
    return true;
  }
  function expandAll(open) {
    pushUndo();
    S.m.nodes.forEach(function (n) { if (kids(n.id).length && n.p) n.c = !open; });
    if (!S.m.free) tidy();
    draw(); fit(); persist(true);
  }

  function undo(redo) {
    var from = redo ? S.redo : S.undo, to = redo ? S.undo : S.redo;
    if (!from.length) return;
    to.push(snapshot());
    restore(from.pop());
    draw();
    persist(true);
  }

  // ---------- editing a node's words ----------
  function edit(id, selectAll) {
    var n = byId(id);
    if (!n) return;
    closeEditor(true);
    sizeOf(n);
    var r = S.ui.svg.getBoundingClientRect(), v = S.m.view;
    var input = h('textarea', 'mm-edit');
    input.value = n.t;
    input.rows = 1;
    input.setAttribute('aria-label', 'Idea text');
    var w = Math.max(120, n._w) * v.z;
    input.style.width = w + 'px';
    input.style.left = (r.left + v.x + (n.x - Math.max(120, n._w) / 2) * v.z) + 'px';
    input.style.top = (r.top + v.y + (n.y - 18) * v.z) + 'px';
    input.setAttribute('data-for', id);
    input.style.fontSize = (fsOf(n) * Math.max(0.8, v.z)) + 'px';
    input.style.fontWeight = n.b ? 700 : 400;
    S.ui.root.appendChild(input);
    S.editing = { id: id, input: input, before: n.t };
    input.focus();
    if (selectAll) input.select();
    input.addEventListener('keydown', function (ev) {
      ev.stopPropagation();
      if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); closeEditor(true); S.ui.svg.focus(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); closeEditor(false); S.ui.svg.focus(); }
      else if (ev.key === 'Tab') { ev.preventDefault(); closeEditor(true); addChild(S.sel); }
    });
    input.addEventListener('blur', function () { if (S && S.editing && S.editing.input === input) closeEditor(true); });
  }

  function closeEditor(commit) {
    if (!S || !S.editing) return;
    var ed = S.editing;
    S.editing = null;
    var val = ed.input.value.replace(/\s+/g, ' ').trim();
    if (ed.input.parentNode) ed.input.parentNode.removeChild(ed.input);
    var n = byId(ed.id);
    if (commit && n && val && val !== ed.before) {
      pushUndo();
      n.t = val.slice(0, 200);
      if (!S.m.free) tidy();
      persist(true);
    }
    draw();
  }

  // ---------- export ----------
  function buildExportSvg() {
    var vis = S.m.nodes.filter(visible);
    vis.forEach(sizeOf);
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    vis.forEach(function (n) { x0 = Math.min(x0, n.x - n._w / 2); x1 = Math.max(x1, n.x + n._w / 2 + 14); y0 = Math.min(y0, n.y - n._h / 2); y1 = Math.max(y1, n.y + n._h / 2); });
    var pad = 40, W = Math.ceil(x1 - x0 + pad * 2), H = Math.ceil(y1 - y0 + pad * 2);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('xmlns', NS);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H);
    mk('rect', { width: W, height: H, fill: '#ffffff' }, svg);
    var g = mk('g', { transform: 'translate(' + (pad - x0) + ' ' + (pad - y0) + ')' }, svg);
    Array.prototype.forEach.call(S.ui.gEdges.childNodes, function (c) { g.appendChild(c.cloneNode(true)); });
    Array.prototype.forEach.call(S.ui.gNodes.childNodes, function (c) {
      var cl = c.cloneNode(true);
      Array.prototype.forEach.call(cl.querySelectorAll('[data-toggle], .mm-hs, .mm-ring'), function (t) { t.parentNode.removeChild(t); });
      Array.prototype.forEach.call(cl.querySelectorAll('[filter]'), function (t) { t.removeAttribute('filter'); });
      g.appendChild(cl);
    });
    return { svg: svg, W: W, H: H };
  }

  function toPng(cb) {
    var ex = buildExportSvg();
    var xml = new XMLSerializer().serializeToString(ex.svg);
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas'), sc = 2;
      c.width = ex.W * sc; c.height = ex.H * sc;
      var x = c.getContext('2d');
      x.scale(sc, sc);
      x.drawImage(img, 0, 0);
      c.toBlob(function (b) { cb(b); }, 'image/png');
    };
    img.onerror = function () { cb(null); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
  }

  // ---------- the window ----------
  function build() {
    var root = h('div', 'mm-overlay');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Mind map');

    var bar = h('div', 'mm-bar');
    var grp = null;
    function group(label) { grp = h('div', 'mm-grp'); if (label) grp.setAttribute('aria-label', label); bar.appendChild(grp); return grp; }
    function btn(label, title, fn, cls) { var b = h('button', 'mm-b ' + (cls || ''), label); b.type = 'button'; b.title = title; b.addEventListener('mousedown', function (e) { e.preventDefault(); }); b.addEventListener('click', fn); (grp || bar).appendChild(b); return b; }
    group();
    btn('\u2190 Back to note', 'Close the mind map (Esc)', close, 'mm-back');
    // The mind map's own name: saved with this note's map, separate from the note's title.
    var title = h('input', 'mm-title');
    title.type = 'text';
    title.maxLength = 80;
    title.placeholder = 'Name this mind map';
    title.title = 'Name of this mind map (click to change it)';
    title.setAttribute('aria-label', 'Mind map name');
    title.addEventListener('keydown', function (e) {
      e.stopPropagation();   // typing here must not add, delete or move ideas on the canvas
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); title.blur(); if (S && S.ui) S.ui.svg.focus(); }
    });
    title.addEventListener('input', function () { if (!S) return; S.m.name = title.value.trim().slice(0, 80) || undefined; persist(false); });
    title.addEventListener('blur', function () { if (S && !title.value.trim()) title.value = defaultName(); });
    bar.appendChild(title);
    group('Add');
    btn('\uFF0B Branch', 'Add a branch to the selected idea (Tab or Insert)', function () { addChild(S.sel); }, 'mm-primary');
    btn('\uFF0B Sibling', 'Add an idea next to the selected one (Enter)', addSibling);
    btn('Rename', 'Change the words (F2 or double-click)', function () { edit(S.sel, true); });
    btn('Delete', 'Delete the selected idea and what hangs off it (Delete)', removeSel, 'danger');
    group('Look');
    var smaller = btn('A\u2212', 'Smaller text', function () { fmt(function (n) { n.s = Math.max(0, (typeof n.s === 'number' ? n.s : 1) - 1); }); });
    var bigger = btn('A+', 'Bigger text', function () { fmt(function (n) { n.s = Math.min(2, (typeof n.s === 'number' ? n.s : 1) + 1); }); });
    var boldB = btn('B', 'Bold (Ctrl+B)', function () { fmt(function (n) { n.b = !n.b; }); }, 'mm-bold');
    var shapeSel = h('select', 'mm-shape'); shapeSel.title = 'Shape of the selected idea'; shapeSel.setAttribute('aria-label', 'Shape');
    [['round', 'Rounded'], ['pill', 'Pill'], ['box', 'Square'], ['ellipse', 'Oval'], ['hex', 'Hexagon']].forEach(function (o) { var op = h('option', '', o[1]); op.value = o[0]; shapeSel.appendChild(op); });
    shapeSel.addEventListener('change', function () { fmt(function (n) { n.sh = shapeSel.value === 'round' ? undefined : shapeSel.value; }); S.ui.svg.focus(); });
    grp.appendChild(shapeSel);
    var borderSel = h('select', 'mm-shape'); borderSel.title = 'Border of the selected idea'; borderSel.setAttribute('aria-label', 'Border');
    [['', 'Border: auto'], ['dashed', 'Dashed'], ['thick', 'Thick'], ['none', 'No border']].forEach(function (o) { var op = h('option', '', o[1]); op.value = o[0]; borderSel.appendChild(op); });
    borderSel.addEventListener('change', function () { fmt(function (n) { if (borderSel.value) n.bd = borderSel.value; else delete n.bd; }); S.ui.svg.focus(); });
    grp.appendChild(borderSel);
    var iconSel = h('select', 'mm-shape'); iconSel.title = 'Add a small icon before the words'; iconSel.setAttribute('aria-label', 'Icon');
    ['', '\u2B50', '\u2705', '\u2757', '\u2753', '\uD83D\uDCA1', '\uD83D\uDCCC', '\uD83D\uDD17', '\uD83D\uDD25', '\uD83D\uDCC5', '\uD83D\uDCE7', '\uD83C\uDFAF'].forEach(function (e) { var op = h('option', '', e || 'Icon: none'); op.value = e; iconSel.appendChild(op); });
    iconSel.addEventListener('change', function () { fmt(function (n) { if (iconSel.value) n.e = iconSel.value; else delete n.e; }); S.ui.svg.focus(); });
    // icon picker removed from the toolbar (kept detached so the rest of the code still works)
    group('Colour');
    var sw = h('span', 'mm-swatches');
    COLORS.forEach(function (c, i) {
      var b = h('button', 'mm-sw'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', 'Colour ' + (i + 1)); b.title = 'Colour the selected idea (the centre idea, or a whole branch)';
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function () { var n = byId(S.sel); if (n) { delete n.cc; } setColor(i); });
      sw.appendChild(b);
    });
    grp.appendChild(sw);
    var colorIn = h('input', 'mm-color'); colorIn.type = 'color'; colorIn.title = 'Pick any colour for the selected idea'; colorIn.setAttribute('aria-label', 'Custom colour');
    colorIn.addEventListener('change', function () { fmt(function (n) { n.cc = colorIn.value; }); });
    grp.appendChild(colorIn);
    btn('Reset look', 'Put the selected idea back to its automatic colour, shape and size', function () { fmt(function (n) { delete n.cc; delete n.k; delete n.sh; delete n.bd; delete n.e; delete n.s; delete n.b; }); }, '');
    group('Arrange');
    btn('Tidy', 'Arrange everything neatly', function () { pushUndo(); S.m.nodes.forEach(function (n) { if (n.p && byId(n.p) && !byId(n.p).p) delete n.sd; }); tidy(); draw(); fit(); persist(true); });
    btn('Fold all', 'Fold every branch', function () { expandAll(false); });
    btn('Unfold all', 'Open every branch', function () { expandAll(true); });
    btn('\u21B6', 'Undo (Ctrl+Z)', function () { undo(false); }, 'mm-ic');
    btn('\u21B7', 'Redo (Ctrl+Y)', function () { undo(true); }, 'mm-ic');
    var sp = h('span', 'mm-spacer'); bar.appendChild(sp);
    group('Share');
    btn('Add to note', 'Put the mind map into the note as a picture', function () {
      closeEditor(true);
      toPng(function (blob) {
        if (!blob) { window.ClioBridge.hint('could not make the picture'); return; }
        var f = new File([blob], 'mindmap.png', { type: 'image/png' });
        close();
        window.ClioBridge.addMindPicture(f);
      });
    });
    btn('Save PNG', 'Save the mind map as a picture file', function () {
      closeEditor(true);
      toPng(function (blob) {
        if (!blob) { window.ClioBridge.hint('could not make the picture'); return; }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = fileName();
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      });
    });
    root.appendChild(bar);

    var stage = h('div', 'mm-stage');
    var svg = mk('svg', { class: 'mm-svg', tabindex: '0', role: 'application', 'aria-label': 'Mind map canvas. Tab adds a branch, Enter adds a sibling, arrows move between ideas.' });
    var defs = mk('defs', {}, svg); var fl = mk('filter', { id: 'mm-sh', x: '-20%', y: '-30%', width: '140%', height: '170%' }, defs); mk('feDropShadow', { dx: 0, dy: 2, stdDeviation: 2.4, 'flood-color': '#0f172a', 'flood-opacity': 0.22 }, fl);
    var gView = mk('g', {}, svg), gEdges = mk('g', {}, gView), gNodes = mk('g', {}, gView);
    stage.appendChild(svg);
    root.appendChild(stage);

    var zc = h('div', 'mm-zoom');
    var zin = h('button', 'chip icon', '+'); zin.type = 'button'; zin.setAttribute('aria-label', 'Zoom in');
    var zout = h('button', 'chip icon', '−'); zout.type = 'button'; zout.setAttribute('aria-label', 'Zoom out');
    var zfit = h('button', 'chip', 'Fit'); zfit.type = 'button'; zfit.title = 'Fit everything on screen';
    var zl = h('span', 'mm-zlabel', '100%');
    [zin, zl, zout, zfit].forEach(function (e) { zc.appendChild(e); });
    root.appendChild(zc);
    root.appendChild(h('p', 'mm-help', 'Click an idea, then press the blue + to grow a branch · Tab branch · Enter sibling · double-click to edit · drag an idea onto another to regroup · scroll to zoom'));

    S.ui = { root: root, svg: svg, gView: gView, gEdges: gEdges, gNodes: gNodes, stage: stage, zoomLabel: zl, title: title, boldB: boldB, shapeSel: shapeSel, borderSel: borderSel, iconSel: iconSel, colorIn: colorIn };
    zin.addEventListener('click', function () { var r = svg.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 1.25); });
    zout.addEventListener('click', function () { var r = svg.getBoundingClientRect(); zoomAt(r.width / 2, r.height / 2, 0.8); });
    zfit.addEventListener('click', function () { fit(); persist(false); });

    // wheel zoom around the pointer, like a map
    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      var r = svg.getBoundingClientRect();
      zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.12 : 1 / 1.12);
    }, { passive: false });

    // drag the background to pan, drag an idea to move it (with what hangs off it)
    var drag = null;
    svg.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      closeEditor(true);
      var ad = e.target.closest ? e.target.closest('[data-add]') : null;
      if (ad) { e.preventDefault(); var aid = ad.getAttribute('data-add'); S.sel = aid; if (ad.getAttribute('data-side') === '') addSiblingOf(aid); else addChild(aid, true, ad.getAttribute('data-side')); return; }
      var tg = e.target.closest ? e.target.closest('[data-toggle]') : null;
      if (tg) { e.preventDefault(); toggleCollapse(tg.getAttribute('data-toggle')); return; }
      var ng = e.target.closest ? e.target.closest('[data-id]') : null;
      svg.focus();
      try { svg.setPointerCapture(e.pointerId); } catch (err) {}
      if (ng) {
        var id = ng.getAttribute('data-id');
        if (S.sel !== id) select(id);
        var n = byId(id);
        drag = { type: 'node', id: id, sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y, moved: false, subs: descendants(id).map(function (d) { return { n: d, x: d.x, y: d.y }; }), undone: false };
      } else {
        drag = { type: 'pan', sx: e.clientX, sy: e.clientY, vx: S.m.view.x, vy: S.m.view.y, moved: false };
      }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      if (drag.type === 'pan') {
        drag.moved = true;
        S.m.view.x = drag.vx + dx; S.m.view.y = drag.vy + dy;
        applyView();
      } else {
        if (!drag.undone) { var cur = snapshot(); var n0 = byId(drag.id); n0.x = drag.ox; n0.y = drag.oy; S.undo.push(snapshot()); S.redo = []; restoreInPlace(cur); drag.undone = true; }
        drag.moved = true;
        var z = S.m.view.z, n = byId(drag.id);
        n.x = Math.round(drag.ox + dx / z); n.y = Math.round(drag.oy + dy / z);
        drag.subs.forEach(function (s) { s.n.x = Math.round(s.x + dx / z); s.n.y = Math.round(s.y + dy / z); });
        S.m.free = true;
        // is the pointer over another idea? then letting go regroups under it
        var rr = svg.getBoundingClientRect(), wx = (e.clientX - rr.left - S.m.view.x) / z, wy = (e.clientY - rr.top - S.m.view.y) / z, hit = null;
        var bad = {}; bad[drag.id] = 1; drag.subs.forEach(function (s) { bad[s.n.id] = 1; });
        S.m.nodes.filter(visible).forEach(function (o) { if (!bad[o.id] && Math.abs(wx - o.x) <= o._w / 2 && Math.abs(wy - o.y) <= o._h / 2) hit = o; });
        S.drop = hit ? hit.id : null;
        drag.wx = wx;
        draw();
      }
    });
    function restoreInPlace(json) { var tmp = JSON.parse(json); tmp.nodes.forEach(function (t) { var n = byId(t.id); if (n) { n.x = t.x; n.y = t.y; } }); }
    function endDrag() {
      if (!drag) return;
      var d = drag; drag = null;
      if (d.type === 'node' && d.moved && S.drop) {
        var tgt = S.drop; S.drop = null;
        var ok = reparent(d.id, tgt, d.wx >= rootNode().x ? 'r' : 'l');
        if (ok) { tidy(); draw(); persist(true); window.ClioBridge.hint('moved under \u201c' + byId(tgt).t.slice(0, 24) + '\u201d'); return; }
        draw();
      }
      S.drop = null;
      if (d.moved) persist(d.type === 'node');
    }
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);
    svg.addEventListener('dblclick', function (e) {
      // the canvas holds the pointer while the mouse is down, so the event may name the canvas: find the idea under the pointer instead
      var hit = e.target;
      if (!(hit && hit.closest && hit.closest('[data-id]'))) hit = document.elementFromPoint(e.clientX, e.clientY);
      var ng = hit && hit.closest ? hit.closest('[data-id]') : null;
      if (window.getSelection) { try { window.getSelection().removeAllRanges(); } catch (x) {} }
      if (ng && !hit.closest('[data-toggle]') && !hit.closest('[data-add]')) { e.preventDefault(); select(ng.getAttribute('data-id')); edit(ng.getAttribute('data-id'), true); }
    });

    root.addEventListener('keydown', function (e) {
      if (S.editing) return;
      var k = e.key;
      var ctrl = e.ctrlKey || e.metaKey;
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (ctrl && (k === 'z' || k === 'Z')) { e.preventDefault(); undo(e.shiftKey); return; }
      if (ctrl && (k === 'y' || k === 'Y')) { e.preventDefault(); undo(true); return; }
      var tgt = e.target && e.target.tagName;
      if (tgt === 'BUTTON' && (k === 'Enter' || k === ' ')) return;
      if (ctrl && (k === 'b' || k === 'B')) { e.preventDefault(); fmt(function (n) { n.b = !n.b; }); return; }
      if (k === 'Tab' || k === 'Insert') { e.preventDefault(); addChild(S.sel); }
      else if (k === 'Enter') { e.preventDefault(); addSibling(); }
      else if (k === 'F2' || k === ' ') { e.preventDefault(); edit(S.sel, true); }
      else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); removeSel(); }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') {
        e.preventDefault();
        var n = byId(S.sel), toward = (k === 'ArrowRight') ? 1 : -1;
        var side = n.p ? (n.x >= rootNode().x ? 1 : -1) : toward;
        if (n.p && toward !== side) { select(n.p); }
        else { var ks = kids(n.id); if (ks.length) { if (n.c) toggleCollapse(n.id); var kk = !n.p ? ks.filter(function (c) { return (c.x >= 0 ? 1 : -1) === toward; }) : ks; if (kk.length) select(kk[0].id); } }
      } else if (k === 'ArrowUp' || k === 'ArrowDown') {
        e.preventDefault();
        var cur = byId(S.sel);
        if (!cur.p) return;
        var sibs = kids(cur.p), i = sibs.indexOf(cur) + (k === 'ArrowDown' ? 1 : -1);
        if (sibs[i]) select(sibs[i].id);
      } else if (k === '+' || k === '=') { var r2 = svg.getBoundingClientRect(); zoomAt(r2.width / 2, r2.height / 2, 1.2); }
      else if (k === '-') { var r3 = svg.getBoundingClientRect(); zoomAt(r3.width / 2, r3.height / 2, 0.83); }
    });
    return root;
  }

  function defaultName() { return (window.ClioBridge.title() || 'Untitled'); }
  function mapName() { return (S && S.m && S.m.name) || defaultName(); }
  function fileName() { return (mapName().replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'mind-map') + '.png'; }

  function open() {
    var B = window.ClioBridge;
    var note = B.note();
    if (!note) return;
    var m = note.mind, fresh = false;
    if (!m || !m.nodes || !m.nodes.length) {
      fresh = true;
      m = { nodes: [{ id: uid(), t: (B.title() || 'Central idea').slice(0, 60), x: 0, y: 0, p: null, c: false }], view: { x: 0, y: 0, z: 1 }, free: false };
      note.mind = m;
    }
    S = { note: note, m: m, sel: null, undo: [], redo: [], editing: null, ui: null, opener: document.activeElement };
    S.sel = rootNode().id;
    var root = build();
    document.body.appendChild(root);
    document.body.classList.add('mm-open');
    S.ui.title.value = mapName();
    if (!S.m.free) tidy();
    draw();
    if (!m.fitted) { fit(); m.fitted = true; } else applyView();
    S.ui.svg.focus();
    // a brand-new map starts with the centre idea open for renaming, so you can name it straight away
    if (fresh) edit(rootNode().id, true);
  }

  function close() {
    if (!S) return;
    closeEditor(true);
    persist(true);
    var o = S.opener;
    S.ui.root.remove();
    document.body.classList.remove('mm-open');
    S = null;
    if (o && o.focus) try { o.focus(); } catch (e) {}
  }

  window.MindMap = { open: open, close: close, isOpen: function () { return !!S; } };
})();

// Three-way text merge, shared by the app and the sync server.
// merge3(base, mine, theirs): applies both people's edits to the common starting text.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PeekMerge = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // The one span that changed between two texts (common start and end trimmed off).
  function span(a, b) {
    var s = 0, max = Math.min(a.length, b.length);
    while (s < max && a.charCodeAt(s) === b.charCodeAt(s)) s++;
    var ea = a.length, eb = b.length;
    while (ea > s && eb > s && a.charCodeAt(ea - 1) === b.charCodeAt(eb - 1)) { ea--; eb--; }
    return { s: s, e: ea, text: b.slice(s, eb) };      // replace base[s..e] with text
  }

  // Line-level diff3 for the rare case where several separate edits clash.
  function lcsHunks(a, b) {
    var n = a.length, m = b.length, i, j;
    var t = [];
    for (i = 0; i <= n; i++) t.push(new Int32Array(m + 1));
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    var hunks = [], hs = -1, hb = -1;
    i = 0; j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a[i] === b[j]) {
        if (hs >= 0) { hunks.push({ s: hs, e: i, lines: b.slice(hb, j) }); hs = -1; }
        i++; j++;
      } else {
        if (hs < 0) { hs = i; hb = j; }
        if (j < m && (i >= n || t[i][j + 1] >= t[i + 1][j])) j++; else i++;
      }
    }
    if (hs >= 0) hunks.push({ s: hs, e: n, lines: b.slice(hb, m) });
    return hunks;
  }

  function lineMerge(base, mine, theirs) {
    var A = base.split('\n'), M = mine.split('\n'), T = theirs.split('\n');
    if (A.length * Math.max(M.length, T.length) > 4000000) return theirs + '\n' + mine;   // too big to diff: keep both
    var hm = lcsHunks(A, M), ht = lcsHunks(A, T);
    var out = [], pos = 0, x = 0, y = 0;
    function overlap(p, q) { return p.s < q.e && q.s < p.e || (p.s === q.s && p.e === q.e) || (p.s === p.e && q.s === q.e && p.s === q.s); }
    while (x < hm.length || y < ht.length) {
      var p = hm[x], q = ht[y];
      var take;
      if (p && q && (overlap(p, q) || (p.s === q.s))) {
        var same = p.lines.join('\n') === q.lines.join('\n') && p.e === q.e;
        out = out.concat(A.slice(pos, Math.min(p.s, q.s)));
        if (same) out = out.concat(q.lines);
        else {
          // both people changed the same lines: keep both versions
          out = out.concat(q.lines);
          if (p.e > p.s || p.lines.length) out = out.concat(p.lines);
        }
        pos = Math.max(p.e, q.e); x++; y++; continue;
      }
      take = !q || (p && p.s <= q.s) ? 'm' : 't';
      var h = take === 'm' ? p : q;
      out = out.concat(A.slice(pos, h.s), h.lines);
      pos = h.e;
      if (take === 'm') x++; else y++;
    }
    out = out.concat(A.slice(pos));
    return out.join('\n');
  }

  function merge3(base, mine, theirs) {
    if (mine === theirs) return mine;
    if (mine === base) return theirs;
    if (theirs === base) return mine;
    var a = span(base, mine), b = span(base, theirs);
    if (a.e <= b.s && !(a.e === a.s && a.s === b.s && b.e === b.s && false)) {
      // my change is before theirs (or touches only at the edge)
      if (a.e < b.s || a.e === b.s) return base.slice(0, a.s) + a.text + base.slice(a.e, b.s) + b.text + base.slice(b.e);
    }
    if (b.e <= a.s) return base.slice(0, b.s) + b.text + base.slice(b.e, a.s) + a.text + base.slice(a.e);
    return lineMerge(base, mine, theirs);
  }

  return { merge3: merge3, span: span };
});

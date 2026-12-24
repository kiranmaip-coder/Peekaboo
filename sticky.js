(function () {
  'use strict';
  // The same colors as Peekaboo's notes.
  var COLORS = [['Lemon', '#ffe14d'], ['Coral', '#ff8a7a'], ['Mint', '#7be0b0'], ['Sky', '#7cc4ff'], ['Lilac', '#c9a8ff'], ['Tangerine', '#ffb347'], ['Rose', '#f4a6c0'], ['Sage', '#a9cf9a'], ['Teal', '#5fcfcf'], ['Peach', '#ffc9a3'], ['Periwinkle', '#9fb0ff'], ['Butter', '#f5e6a8'], ['Lime', '#c6e35a'], ['Mauve', '#d7a3c9']];
  var $ = function (id) { return document.getElementById(id); };
  var text = $('text'), title = $('title'), stateEl = $('state'), pinBtn = $('pin'), sw = $('swatches');
  var color = COLORS[0][1], timer = null, lastSent = null;

  // The stored color is the note's bright one; the sticky shows a soft pastel version of it (mixed with white).
  function pastel(hex) {
    var n = parseInt(hex.slice(1), 16), mix = 0.62;
    var ch = [n >> 16 & 255, n >> 8 & 255, n & 255].map(function (v) { return Math.round(v + (255 - v) * mix); });
    return 'rgb(' + ch.join(',') + ')';
  }
  function setColor(c) {
    color = c;
    document.documentElement.style.setProperty('--paper', pastel(c));
    Array.prototype.forEach.call(sw.children, function (b) { b.setAttribute('aria-checked', b.getAttribute('data-c') === c ? 'true' : 'false'); });
  }
  function setTitle(t) {
    var first = (t || '').split('\n').filter(function (l) { return l.trim(); })[0] || '';
    first = first.replace(/(\*\*|~~|\+\+|==)/g, '').replace(/\*([^*\s](?:[^*]*[^*\s])?)\*/g, '$1').replace(/^[#>\-*\s]+/, '').trim();
    title.textContent = first || 'New sticky';
  }
  // ---- The note is kept as markdown (same as the main app) but shown as real formatting: no ** or ## marks.
  var ed = text, HL = '#ffe66d';
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  var INL = /\*\*(.+?)\*\*|~~(.+?)~~|\+\+(.+?)\+\+|==(.+?)==|\*(\S(?:.*?\S)?)\*/;
  function inl(s) {
    var out = '';
    while (s) {
      var m = INL.exec(s);
      if (!m) { out += esc(s); break; }
      out += esc(s.slice(0, m.index));
      if (m[1] !== undefined) out += '<b>' + inl(m[1]) + '</b>';
      else if (m[2] !== undefined) out += '<strike>' + inl(m[2]) + '</strike>';
      else if (m[3] !== undefined) out += '<u>' + inl(m[3]) + '</u>';
      else if (m[4] !== undefined) out += '<span style="background-color: ' + HL + ';">' + inl(m[4]) + '</span>';
      else out += '<i>' + inl(m[5]) + '</i>';
      s = s.slice(m.index + m[0].length);
    }
    return out;
  }
  function lineHtml(l) {
    var cls = '', t = l, m;
    if ((m = /^(#{1,2})\s+(.*)$/.exec(l))) { cls = m[1].length === 1 ? 'h1' : 'h2'; t = m[2]; }
    else if ((m = /^- (?!\[[ xX]\] )(.*)$/.exec(l))) { cls = 'ul'; t = m[1]; }
    return '<div' + (cls ? ' class="' + cls + '"' : '') + '>' + (inl(t) || '<br>') + '</div>';
  }
  var rendered = null;                                // the markdown last drawn from outside
  function setMd(md) {
    rendered = md;
    ed.innerHTML = md.split('\n').map(lineHtml).join('') || '<div><br></div>';
    ed.classList.toggle('empty', md === '');
  }
  function wrapMark(mark, s) {
    var lead = /^\s*/.exec(s)[0], trail = /\s*$/.exec(s)[0], core = s.slice(lead.length, s.length - trail.length);
    return core ? lead + mark + core + mark + trail : s;
  }
  function inlMd(node) {
    var out = '';
    Array.prototype.forEach.call(node.childNodes, function (c) {
      if (c.nodeType === 3) { out += c.nodeValue.replace(/[​﻿]/g, '').replace(/ /g, ' '); return; }
      if (c.nodeType !== 1) return;
      var tg = c.tagName;
      if (tg === 'BR') { if (c.nextSibling) out += '\n'; return; }
      var w = inlMd(c);
      if (!w) return;
      var st = c.style || {}, td = (st.textDecorationLine || st.textDecoration || '');
      if (tg === 'B' || tg === 'STRONG' || st.fontWeight === 'bold' || +st.fontWeight >= 600) w = wrapMark('**', w);
      if (tg === 'I' || tg === 'EM' || st.fontStyle === 'italic') w = wrapMark('*', w);
      if (tg === 'U' || /underline/.test(td)) w = wrapMark('++', w);
      if (tg === 'S' || tg === 'STRIKE' || tg === 'DEL' || /line-through/.test(td)) w = wrapMark('~~', w);
      if (st.backgroundColor && !/^(transparent|rgba\(0, ?0, ?0, ?0\))$/.test(st.backgroundColor)) w = wrapMark('==', w);
      out += w;
    });
    return out;
  }
  function getMd() {
    var lines = [];
    Array.prototype.forEach.call(ed.childNodes, function (b) {
      if (b.nodeType === 3) { lines.push(b.nodeValue.replace(/ /g, ' ')); return; }
      if (b.nodeType !== 1) return;
      var pre = b.classList.contains('h1') ? '# ' : b.classList.contains('h2') ? '## ' : b.classList.contains('ul') ? '- ' : '';
      lines.push(pre + inlMd(b));
    });
    return lines.join('\n');
  }
  // ---- selection helpers
  function blockOf(n) { while (n && n !== ed && n.parentNode !== ed) n = n.parentNode; return n && n !== ed ? n : null; }
  function curRange() { var s = getSelection(); if (!s.rangeCount) return null; var r = s.getRangeAt(0); return ed.contains(r.startContainer) ? r : null; }
  function blocksSel() {
    var r = curRange(); if (!r) return [];
    var a = r.startContainer === ed ? ed.childNodes[r.startOffset] : blockOf(r.startContainer);
    var z = r.endContainer === ed ? ed.childNodes[Math.max(0, r.endOffset - 1)] : blockOf(r.endContainer);
    a = a || ed.firstChild; z = z || ed.lastChild;
    var out = [];
    for (var n = a; n; n = n.nextSibling) { if (n.nodeType === 1) out.push(n); if (n === z) break; }
    return out;
  }
  function caretTo(node, atEnd) { var r = document.createRange(); r.selectNodeContents(node); r.collapse(!atEnd); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
  function caretAt(blk, end) {
    var r = curRange(); if (!r || !r.collapsed) return false;
    var r2 = document.createRange(); r2.selectNodeContents(blk);
    if (end) r2.setStart(r.endContainer, r.endOffset); else r2.setEnd(r.startContainer, r.startOffset);
    return r2.toString() === '';
  }
  var lastEdit = 0;
  // A plain line that starts with "# ", "## " or "- " (typed, pasted, formatted, or brought back from the main app)
  // becomes a heading or bullet and the mark is removed, whatever was going on when it was typed.
  function fixMarks() {
    Array.prototype.forEach.call(ed.children, function (b) {
      if (b.className) return;
      var w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), n, buf = '', nodes = [];
      while ((n = w.nextNode())) { var t = n.nodeValue.replace(/[\u200b\ufeff]/g, ''); if (t === '' && buf === '') continue; nodes.push(n); buf += n.nodeValue; if (buf.length > 4) break; }
      var m = /^[\u200b\ufeff]*(#{1,2}|-)[ \u00a0]/.exec(buf);
      if (!m) return;
      var left = m[0].length;
      nodes.forEach(function (tn) { if (left <= 0) return; var k = Math.min(left, tn.nodeValue.length); tn.deleteData(0, k); left -= k; });
      b.className = m[1] === '-' ? 'ul' : (m[1].length === 1 ? 'h1' : 'h2');
      if (!b.textContent) b.innerHTML = '<br>';
    });
  }
  function changed() {
    lastEdit = Date.now();
    fixMarks();
    var md = getMd();
    setTitle(md);
    ed.classList.toggle('empty', md === '');
    soon();
    syncBar();
  }
  // ---- commands
  function heading() {
    var bl = blocksSel(); if (!bl.length) return;
    var cur = bl[0].classList.contains('h1') ? 'h1' : bl[0].classList.contains('h2') ? 'h2' : '';
    var next = cur === '' ? 'h1' : cur === 'h1' ? 'h2' : '';
    bl.forEach(function (b) { b.classList.remove('h1', 'h2', 'ul'); if (next) b.classList.add(next); });
    changed();
  }
  function bullets() {
    var bl = blocksSel(); if (!bl.length) return;
    var all = bl.every(function (b) { return b.classList.contains('ul'); });
    bl.forEach(function (b) { b.classList.remove('h1', 'h2', 'ul'); if (!all) b.classList.add('ul'); });
    changed();
  }
  // Is the start of the selection inside highlighted text? (queryCommandValue would return the sticky's own paper color.)
  function hasHL() {
    var r = curRange(); if (!r) return false;
    for (var n = r.startContainer; n && n !== ed; n = n.parentNode) {
      var bg = n.nodeType === 1 && n.style && n.style.backgroundColor;
      if (bg && !/^(transparent|rgba\(0, ?0, ?0, ?0\))$/.test(bg)) return true;
    }
    return false;
  }
  function highlight() {
    document.execCommand('hiliteColor', false, hasHL() ? 'transparent' : HL);
    changed();
  }
  var CMD = {
    heading: heading, bullet: bullets, highlight: highlight,
    bold: function () { document.execCommand('bold'); changed(); },
    italic: function () { document.execCommand('italic'); changed(); },
    underline: function () { document.execCommand('underline'); changed(); },
    strike: function () { document.execCommand('strikeThrough'); changed(); }
  };
  function run(name) { ed.focus(); CMD[name](); }
  Array.prototype.forEach.call(document.querySelectorAll('[data-f]'), function (b) { b.addEventListener('click', function () { run(b.getAttribute('data-f')); }); });
  $('bullet').addEventListener('click', function () { run('bullet'); });
  Array.prototype.forEach.call(document.querySelectorAll('button'), function (b) { b.addEventListener('mousedown', function (e) { e.preventDefault(); }); });   // keep the selection while pressing a button
  function syncBar() {
    var q = function (c) { try { return document.queryCommandState(c); } catch (e) { return false; } };
    var bl = blocksSel(), b0 = bl[0];
    function set(id, on) { var el = id === 'bullet' ? $('bullet') : document.querySelector('[data-f="' + id + '"]'); if (el) el.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    set('bold', q('bold')); set('italic', q('italic')); set('underline', q('underline')); set('strike', q('strikeThrough'));
    set('highlight', hasHL());
    set('heading', !!b0 && (b0.classList.contains('h1') || b0.classList.contains('h2')));
    set('bullet', !!b0 && b0.classList.contains('ul'));
  }
  document.addEventListener('selectionchange', function () { if (document.activeElement === ed) syncBar(); });
  // ---- typing behaviour
  ed.addEventListener('keydown', function (ev) {
    var mod = ev.ctrlKey || ev.metaKey;
    if (mod && ev.shiftKey && (ev.key === 'x' || ev.key === 'X')) { ev.preventDefault(); CMD.strike(); return; }
    if (mod && ev.shiftKey && (ev.key === 'h' || ev.key === 'H')) { ev.preventDefault(); CMD.highlight(); return; }
    if (mod && ev.shiftKey && (ev.key === '8' || ev.key === '*')) { ev.preventDefault(); CMD.bullet(); return; }
    var r = curRange(), blk = r && blockOf(r.startContainer);
    if (ev.key === 'Enter' && !mod && !ev.altKey && blk) {
      if (ev.shiftKey) { ev.preventDefault(); document.execCommand('insertParagraph'); return; }
      if (blk.classList.contains('ul') && blk.textContent === '') { ev.preventDefault(); blk.classList.remove('ul'); changed(); return; }   // Enter on an empty bullet ends the list
      if ((blk.classList.contains('h1') || blk.classList.contains('h2')) && caretAt(blk, true)) {                                         // after a heading, plain text
        ev.preventDefault();
        var nb = document.createElement('div'); nb.innerHTML = '<br>'; blk.after(nb); caretTo(nb, false); changed(); return;
      }
    }
    if (ev.key === 'Backspace' && blk && (blk.classList.contains('h1') || blk.classList.contains('h2') || blk.classList.contains('ul')) && caretAt(blk, false)) {
      ev.preventDefault(); blk.classList.remove('h1', 'h2', 'ul'); changed();                                                             // Backspace at the start drops the heading or bullet first
    }
  });
  ed.addEventListener('beforeinput', function (ev) {
    if (ev.inputType === 'insertFromPaste' || ev.inputType === 'insertFromDrop') ev.preventDefault();
  });
  ed.addEventListener('paste', function (ev) {                        // paste as plain text, line by line
    ev.preventDefault();
    var t = (ev.clipboardData && ev.clipboardData.getData('text/plain')) || '';
    t.replace(/\r/g, '').split('\n').forEach(function (l, i) { if (i) document.execCommand('insertParagraph'); if (l) document.execCommand('insertText', false, l); });
    if (/(\*\*|~~|\+\+|==|(^|\n)(#{1,2}|-)\s|\*\S)/.test(t)) { setMd(getMd()); caretTo(ed.lastChild, true); }   // pasted marks become real formatting too
    changed();
  });
  ed.addEventListener('drop', function (ev) { ev.preventDefault(); });
  // Text typed straight into the empty note lands loose, outside any line: put it inside a line so "# " and the rest work.
  function wrapLoose() {
    var r = curRange(), sc = r && r.startContainer, so = r && r.startOffset, moved = false;
    Array.prototype.slice.call(ed.childNodes).forEach(function (n) {
      if (n.nodeType === 3) { var d = document.createElement('div'); ed.replaceChild(d, n); d.appendChild(n); moved = true; }
    });
    if (moved && sc && sc.nodeType === 3 && ed.contains(sc)) { var r2 = document.createRange(); r2.setStart(sc, so); r2.collapse(true); var se = getSelection(); se.removeAllRanges(); se.addRange(r2); }
  }
  // Typing the closing mark of **bold**, *italic*, ~~strike~~, ++underline++ or ==highlight== turns the words into
  // the real formatting and the marks disappear, so only the formatted words are left.
  var AUTO = [
    [/\*\*([^*]+)\*\*$/, 'b'], [/~~([^~]+)~~$/, 'strike'], [/\+\+([^+]+)\+\+$/, 'u'], [/==([^=]+)==$/, 'hl'],
    [/(^|[^*])\*([^*\s](?:[^*]*[^*\s])?)\*$/, 'i']
  ];
  function autoInline() {
    var r = curRange(); if (!r || !r.collapsed || r.startContainer.nodeType !== 3) return false;
    var tn = r.startContainer, before = tn.nodeValue.slice(0, r.startOffset);
    for (var i = 0; i < AUTO.length; i++) {
      var m = AUTO[i][0].exec(before); if (!m) continue;
      var kind = AUTO[i][1], inner = kind === 'i' ? m[2] : m[1], lead = kind === 'i' ? m[1] : '';
      var start = m.index + lead.length, after = tn.nodeValue.slice(r.startOffset);
      var el = document.createElement(kind === 'hl' ? 'span' : kind);
      if (kind === 'hl') el.style.backgroundColor = HL;
      el.textContent = inner;
      var tail = document.createTextNode('\u200b' + after);
      tn.nodeValue = before.slice(0, start);
      tn.after(el); el.after(tail);
      var r2 = document.createRange(); r2.setStart(tail, 1); r2.collapse(true);
      var se = getSelection(); se.removeAllRanges(); se.addRange(r2);
      return true;
    }
    return false;
  }
  ed.addEventListener('input', function (ev) {
    if (!ed.firstElementChild) { setMd(''); caretTo(ed.firstChild, false); }
    wrapLoose();
    if (ev && ev.data && /^[*~+=]$/.test(ev.data)) autoInline();
    var r = curRange(), blk = r && blockOf(r.startContainer);
    if (blk && ed.textContent === '' && ed.children.length === 1) blk.className = '';          // everything deleted: back to plain text
    if (blk && blk.nodeType === 1 && !blk.className && r && r.collapsed) {   // typing "# ", "## " or "- " at the start of a line (even in front of words already there) makes a heading or bullet
      var pre = document.createRange(); pre.selectNodeContents(blk); pre.setEnd(r.startContainer, r.startOffset);
      var m = /^(#{1,2}|-)[\s\u00a0]$/.exec(pre.toString());
      if (m) {
        pre.deleteContents();
        blk.className = m[1] === '-' ? 'ul' : (m[1].length === 1 ? 'h1' : 'h2');
        if (!blk.textContent) blk.innerHTML = '<br>';
        caretTo(blk, false);
        if (blk.textContent) { var rr = document.createRange(); rr.setStart(blk, 0); rr.collapse(true); var sg = getSelection(); sg.removeAllRanges(); sg.addRange(rr); }
      }
    }
    changed();
  });
  function send() {
    clearTimeout(timer);
    timer = null;
    lastSent = getMd();
    window.sticky.update({ text: lastSent, color: color });
    stateEl.textContent = 'Saved to Peekaboo';
  }
  function soon() {
    stateEl.textContent = 'Saving...';
    clearTimeout(timer);
    timer = setTimeout(send, 250);
  }

  COLORS.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-label', c[0]);
    b.setAttribute('title', c[0]);
    b.setAttribute('data-c', c[1]);
    b.style.background = pastel(c[1]);
    b.addEventListener('click', function () { setColor(c[1]); sw.classList.remove('open'); send(); ed.focus(); });
    sw.appendChild(b);
  });

  ed.addEventListener('blur', function () { if (timer) send(); });
  window.addEventListener('beforeunload', function () { if (timer) send(); });
  $('color').addEventListener('click', function () { sw.classList.toggle('open'); });
  $('close').addEventListener('click', function () { if (timer) send(); window.sticky.close(); });
  var minBtn = $('min');
  minBtn.addEventListener('click', function () { if (timer) send(); window.sticky.setCollapsed(minBtn.getAttribute('aria-pressed') !== 'true'); });
  pinBtn.addEventListener('click', function () { window.sticky.setPin(pinBtn.getAttribute('aria-pressed') !== 'true'); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if ($('rem').classList.contains('open')) { closeRem(); ed.focus(); }
      else if (sw.classList.contains('open')) sw.classList.remove('open');
      else ed.blur();
    }
  });

  // ---- writing help: the same as in the notes. Typos are fixed as you type (on this computer), and a moment after you
  // pause the main window is asked for a corrected, better-worded, shorter version of the line: Tab accepts it, Esc dismisses it.
  var FIXES = {
    teh: 'the', adn: 'and', taht: 'that', thier: 'their', recieve: 'receive', recieved: 'received', wich: 'which', waht: 'what', wiht: 'with',
    becuase: 'because', beacuse: 'because', definately: 'definitely', definatly: 'definitely', seperate: 'separate', occured: 'occurred',
    untill: 'until', tommorow: 'tomorrow', tomorow: 'tomorrow', tommorrow: 'tomorrow', alot: 'a lot', writting: 'writing', wrtie: 'write',
    freind: 'friend', beleive: 'believe', youre: "you're", dont: "don't", doesnt: "doesn't", didnt: "didn't", cant: "can't",
    wont: "won't", isnt: "isn't", wasnt: "wasn't", arent: "aren't", couldnt: "couldn't", wouldnt: "wouldn't", shouldnt: "shouldn't",
    im: "I'm", ive: "I've", thats: "that's", pls: 'please', plz: 'please', thx: 'thanks',
    accomodate: 'accommodate', acheive: 'achieve', adress: 'address', agressive: 'aggressive', apparant: 'apparent', calender: 'calendar',
    commited: 'committed', completly: 'completely', enviroment: 'environment', existance: 'existence', foward: 'forward', goverment: 'government',
    happend: 'happened', immediatly: 'immediately', independant: 'independent', knowlege: 'knowledge', neccessary: 'necessary', necesary: 'necessary',
    noticable: 'noticeable', occassion: 'occasion', perfomance: 'performance', posible: 'possible', prefered: 'preferred', probly: 'probably',
    publically: 'publicly', realy: 'really', reccomend: 'recommend', recomend: 'recommend', refered: 'referred', relevent: 'relevant',
    sucessful: 'successful', succesful: 'successful', suprise: 'surprise', tounge: 'tongue', truely: 'truly', wierd: 'weird', whitch: 'which',
    togather: 'together', jsut: 'just', hte: 'the'
  };
  var NO_CAP = /(?:\b(?:e\.g|i\.e|etc|vs|mr|mrs|ms|dr|st|no|approx)|\d)\.\s+$/i;
  function matchCase(w, rep) { return w.charAt(0) !== w.charAt(0).toLowerCase() ? rep.charAt(0).toUpperCase() + rep.slice(1) : rep; }
  function autoFix() {                                  // fixes the word just finished (after a space or punctuation)
    var r = curRange(); if (!r || !r.collapsed || r.startContainer.nodeType !== 3) return false;
    var tn = r.startContainer, off = r.startOffset, v = tn.nodeValue, blk = blockOf(tn);
    if (!blk || off < 2) return false;
    var m = /([A-Za-z']+)$/.exec(v.slice(0, off - 1)); if (!m) return false;
    var w = m[1], ws = off - 1 - w.length, pc = ws > 0 ? v.charAt(ws - 1) : '';
    if (/[@#\/\\._`\-:\d$%*~+=]/.test(pc) || /^[A-Z]{2,}$/.test(w)) return false;
    var lw = w.toLowerCase(), rep = null;
    if (w === 'i') rep = 'I';
    else if (/^i'(m|ll|ve|d)$/.test(lw)) rep = 'I' + w.slice(1);
    else if (FIXES.hasOwnProperty(lw) && w !== FIXES[lw]) rep = matchCase(w, FIXES[lw]);
    var cur = rep || w, pre = document.createRange(); pre.selectNodeContents(blk); pre.setEnd(tn, ws);
    var before = pre.toString().replace(/[\u200b\ufeff]/g, '');
    if (/^[a-z]/.test(cur) && (/^\s*$/.test(before) || (/[.!?]\s+$/.test(before) && !NO_CAP.test(before)))) rep = cur.charAt(0).toUpperCase() + cur.slice(1);
    if (!rep || rep === w) return false;
    tn.replaceData(ws, w.length, rep);
    var r2 = document.createRange(); r2.setStart(tn, off + rep.length - w.length); r2.collapse(true);
    var se = getSelection(); se.removeAllRanges(); se.addRange(r2);
    return true;
  };
  var suggEl = $('sugg'), suggBody = $('suggBody'), aiTimer = 0, aiNum = 0, aiLast = 0, aiSeen = {}, pending = null, sg = null;
  function plain(el) { return el.textContent.replace(/[\u200b\ufeff]/g, ''); }
  function hideSugg() { suggEl.classList.remove('open'); suggBody.textContent = ''; sg = null; }
  function diffInto(el, a, b) {                          // the suggested text, with the changed words marked
    var A = a.split(/(\s+)/), B = b.split(/(\s+)/), n = A.length, m = B.length, i, j, L = [];
    for (i = 0; i <= n; i++) L.push(new Array(m + 1).fill(0));
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    i = 0; j = 0;
    while (j < m) {
      if (i < n && A[i] === B[j]) { el.appendChild(document.createTextNode(B[j])); i++; j++; }
      else if (i < n && L[i + 1][j] >= L[i][j + 1]) i++;
      else { if (/^\s+$/.test(B[j])) el.appendChild(document.createTextNode(B[j])); else { var s = document.createElement('span'); s.className = 'chg'; s.textContent = B[j]; el.appendChild(s); } j++; }
    }
  }
  function askAi() {
    var r = curRange(); if (!r || !r.collapsed || document.activeElement !== ed) return;
    var blk = blockOf(r.startContainer); if (!blk || !caretAt(blk, true)) return;
    var txt = plain(blk), words = txt.trim().split(/\s+/).filter(Boolean).length;
    if (words < 3 || txt.length > 600 || aiSeen[txt] || /^\s*https?:\/\/\S+\s*$/.test(txt)) return;
    var wait = aiLast + 700 - Date.now();
    if (wait > 0) { clearTimeout(aiTimer); aiTimer = setTimeout(askAi, wait); return; }
    aiLast = Date.now(); aiSeen[txt] = 1; aiNum++;
    pending = { req: aiNum, blk: blk, txt: txt };
    window.sticky.ai({ req: aiNum, text: txt });
  }
  window.sticky.onAi(function (r) {
    if (!pending || !r || r.req !== pending.req) return;
    var p = pending; pending = null;
    var res = (r.text || '').trim();
    if (!res || !ed.contains(p.blk) || plain(p.blk) !== p.txt || document.activeElement !== ed) return;   // you kept typing: drop it
    var same = res.replace(/\s+/g, ' ') === p.txt.trim().replace(/\s+/g, ' ');
    if (same || res.length > p.txt.length * 1.3 + 20 || res.length < p.txt.length * 0.3) return;
    sg = { blk: p.blk, orig: p.txt, text: res + /\s*$/.exec(p.txt)[0] };
    suggBody.textContent = '';
    diffInto(suggBody, p.txt, sg.text);
    suggEl.classList.add('open');
  });
  function acceptSugg() {
    if (!sg) return;
    var s = sg; hideSugg();
    if (!ed.contains(s.blk) || plain(s.blk) !== s.orig) return;
    aiSeen[s.text] = 1;
    ed.focus();
    var rg = document.createRange(); rg.selectNodeContents(s.blk);
    var se = getSelection(); se.removeAllRanges(); se.addRange(rg);
    document.execCommand('insertText', false, s.text);   // through the editor, so Ctrl+Z undoes it
    changed();
    stateEl.textContent = 'Polished (Ctrl+Z to undo)';
  }
  $('suggYes').addEventListener('click', acceptSugg);
  $('suggNo').addEventListener('click', function () { hideSugg(); ed.focus(); });
  ed.addEventListener('keydown', function (ev) {
    if (!sg) return;
    if (ev.key === 'Tab' && !ev.shiftKey && !ev.ctrlKey && !ev.altKey && !ev.metaKey) { ev.preventDefault(); ev.stopPropagation(); acceptSugg(); }
    else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); hideSugg(); }
  }, true);
  ed.addEventListener('input', function (ev) {
    if (ev.isComposing) return;
    pending = null; hideSugg(); clearTimeout(aiTimer);
    if (ev.inputType === 'insertText' && ev.data && ev.data.length === 1 && /[ .,!?;:]/.test(ev.data) && autoFix()) changed();
    aiTimer = setTimeout(askAi, 450);
  });
  ed.addEventListener('blur', function () { clearTimeout(aiTimer); pending = null; setTimeout(function () { if (document.activeElement !== ed && !suggEl.contains(document.activeElement)) hideSugg(); }, 150); });

  // ---- reminders: the bell sets a reminder for this sticky; Peekaboo's main window keeps and fires it, like for any note
  var rem = $('rem'), remText = $('remText'), remAt = $('remAt'), remMsg = $('remMsg');
  function closeRem() { rem.classList.remove('open'); remMsg.textContent = ''; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function localInput(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  $('remBtn').addEventListener('click', function () {
    if (rem.classList.contains('open')) { closeRem(); return; }
    sw.classList.remove('open');
    var r = curRange(), blk = (r && blockOf(r.startContainer)) || ed.lastElementChild;
    var line = blk ? plain(blk).trim() : '';
    remText.value = (line || title.textContent || '').slice(0, 200);
    var d = new Date(); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1);
    remAt.value = localInput(d);
    remMsg.textContent = '';
    rem.classList.add('open');
    remAt.focus();
  });
  function addRem() {
    var at = new Date(remAt.value).getTime();
    if (!isFinite(at)) { remMsg.textContent = 'Pick a date and time.'; return; }
    if (at <= Date.now()) { remMsg.textContent = 'That time has already passed. Pick a later time.'; return; }
    window.sticky.remind({ text: remText.value.trim() || 'Reminder', at: at });
    closeRem();
    ed.focus();
    stateEl.textContent = 'Reminder set for ' + new Date(at).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  }
  $('remYes').addEventListener('click', addRem);
  $('remNo').addEventListener('click', function () { closeRem(); ed.focus(); });
  rem.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addRem(); } });

  window.sticky.onState(function (s) {
    pinBtn.setAttribute('aria-pressed', s.pinned ? 'true' : 'false');
    pinBtn.setAttribute('aria-label', s.pinned ? 'Pinned on top of other apps. Press to unpin' : 'Not pinned. Press to keep on top of other apps');
    pinBtn.title = s.pinned ? 'Pinned on top. Click to unpin' : 'Unpinned. Click to pin on top';
    var c = !!s.collapsed;
    document.body.classList.toggle('collapsed', c);
    minBtn.setAttribute('aria-pressed', c ? 'true' : 'false');
    minBtn.setAttribute('aria-label', c ? 'Expand sticky' : 'Minimize sticky to its title bar');
    minBtn.title = c ? 'Expand' : 'Minimize to a title bar';
    if (!c) sw.classList.remove('open');
  });
  window.sticky.onNote(function (n) {
    if (n.deleted) { window.sticky.close(); return; }
    if (typeof n.color === 'string' && /^#[0-9a-f]{6}$/i.test(n.color) && n.color !== color) setColor(n.color);
    if (typeof n.text === 'string' && n.text !== getMd() && n.text !== rendered && !timer && Date.now() - lastEdit > 1500) {
      var had = document.activeElement === ed;
      setMd(n.text);
      if (had) caretTo(ed.lastChild, true);
    }
    setTitle(getMd());
    if (!timer) stateEl.textContent = 'Saved to Peekaboo';
  });

  setColor(color);
  window.sticky.hello();
  text.focus();
})();

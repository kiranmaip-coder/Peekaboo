/* Study group: in focus mode the roaming mascots rest, and the chosen ones sit along the bottom edge reading open books.
   Webster hangs upside down from a web thread, reading his book the iconic way. app.js calls Study.set(true/false) from focus mode. */
(function () {
  'use strict';

  var COVER = { boo: '#6f63d4', dobo: '#2f8fd8', kit: '#d9601a', ribbit: '#3f9a4c', oswald: '#d94a4a', zippy: '#d9532f', spidy: '#d62839' };
  var THOUGHTS = ['Hmm...', 'Aha!', 'Interesting...', 'Shh, studying', 'One more page...', 'So that is why!', 'Ooh!', 'Chapter 7...'];
  var lane = null, thinkTimer = null;

  function book(id, upside) {
    var c = COVER[id] || '#6f63d4', delay = (Math.abs(hash(id)) % 40) / 10;
    var lines = function (x0, x1) {
      var s = '';
      for (var i = 0; i < 4; i++) s += '<path d="M' + x0 + ' ' + (11 + i * 4.6) + ' Q' + ((x0 + x1) / 2) + ' ' + (8.4 + i * 4.6) + ' ' + x1 + ' ' + (11 + i * 4.6 - (x0 < 30 ? 0 : 0)) + '" stroke="#bdb6a2" stroke-width="1.1" fill="none" stroke-linecap="round"/>';
      return s;
    };
    return '<svg class="st-book" viewBox="0 0 64 38" aria-hidden="true">' +
      '<path d="M1 31 Q18 26 32 33 Q46 26 63 31 L63 35 Q46 31 32 37 Q18 31 1 35 Z" fill="' + c + '"/>' +
      '<path d="M32 8 Q18 3 3 7 L3 31 Q18 27 32 33 Z" fill="#fffdf6" stroke="#d9d2c0" stroke-width="1"/>' +
      '<path d="M32 8 Q46 3 61 7 L61 31 Q46 27 32 33 Z" fill="#fffdf6" stroke="#d9d2c0" stroke-width="1"/>' +
      lines(7, 28) + lines(36, 57) +
      '<path d="M32 8 V33" stroke="#cfc6b0" stroke-width="1.2"/>' +
      '<g class="st-flip" style="transform-origin:32px 20px;animation-delay:' + delay + 's"><path d="M32 8 Q46 3 61 7 L61 31 Q46 27 32 33 Z" fill="#fff" stroke="#d9d2c0" stroke-width="1"/>' + lines(36, 57) + '</g>' +
      '<path d="M31 32 l2 0 l0 6 l-1 -1.6 l-1 1.6 Z" fill="#e5484d"/>' +
      '</svg>';
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

  function ids() {
    var M = window.Mascot;
    if (!M || !M.mode) return [];
    var m = M.mode();
    if (m === 'none') return [];
    if (m === 'all') return M.order.slice();
    return [m];
  }

  function spidyHang() {
    var el = document.createElement('div');
    el.className = 'st-sw';
    el.innerHTML = '<div class="cast hang-loop is-spidy">' + window.Mascot.preview('spidy') + '</div>';
    return el;
  }

  function think() {
    if (!lane) return;
    var pals = lane.querySelectorAll('.st-pal, .st-sw');
    if (!pals.length) return;
    var p = pals[Math.floor(Math.random() * pals.length)];
    var old = p.querySelector('.st-think'); if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'st-think';
    t.textContent = THOUGHTS[Math.floor(Math.random() * THOUGHTS.length)];
    p.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 2600);
  }

  function show() {
    hide();
    var list = ids();
    if (!list.length) return;
    lane = document.createElement('div');
    lane.className = 'study-lane';
    lane.setAttribute('aria-hidden', 'true');
    var row = document.createElement('div');
    row.className = 'st-row';
    list.forEach(function (id, i) {
      if (id === 'spidy') { lane.appendChild(spidyHang()); return; }
      var d = document.createElement('div');
      d.className = 'st-pal is-' + id + (window.Cast && window.Cast.build[id] ? ' cast' : '');
      d.style.setProperty('--i', i);
      d.innerHTML = window.Mascot.preview(id) + book(id);
      row.appendChild(d);
    });
    if (row.children.length) lane.appendChild(row);
    document.body.appendChild(lane);
    thinkTimer = setInterval(think, 5200);
    setTimeout(think, 1800);
  }
  function hide() {
    clearInterval(thinkTimer);
    if (lane && lane.parentNode) lane.parentNode.removeChild(lane);
    lane = null;
  }

  window.Study = { set: function (on) { if (on) show(); else hide(); } };
})();

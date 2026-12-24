/* Option A: Share and Pin stay on the note's top bar; every other button lives in one grouped menu behind the ... button. */
(function () {
  var GROUPS = [
    ['Insert', [['pointsBtn', 'Points'], ['emojiBtn', 'Emoji'], ['linkTopBtn', 'Link'], ['nlinkBtn', 'Link to a note'], ['imageBtn', 'Image'], ['micBtn', 'Dictate'], ['mindBtn', 'Mind map'], ['askBtn', 'Ask an AI']]],
    ['Edit', [['editBtn', 'Edit options'], ['fs', 'Text size']]],
    ['Note', [['copyBtn', 'Copy text'], ['downloadBtn', 'Save as Markdown'], ['stickyBtn', 'Sticky note'], ['deleteBtn', 'Delete note']]]
  ];
  function pick(id) {
    if (id === 'fs') return document.querySelector('.listbar .fs');
    var b = document.getElementById(id); if (!b) return null;
    var w = b.closest('.theme-wrap'); return (w && w.querySelector('.theme-panel:not(.menu-panel)')) ? w : b;
  }
  function build(bar) {
    if (bar.querySelector('.mi-btn')) return;
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mi-btn';
    btn.setAttribute('aria-haspopup', 'true'); btn.setAttribute('aria-expanded', 'false'); btn.title = 'More tools'; btn.setAttribute('aria-label', 'More tools');
    btn.innerHTML = '<span aria-hidden="true">&#x22EF;</span>';
    var menu = document.createElement('div'); menu.className = 'mi-menu'; menu.hidden = true; menu.setAttribute('role', 'group'); menu.setAttribute('aria-label', 'More tools');
    GROUPS.forEach(function (g) {
      var h = document.createElement('div'); h.className = 'mi-h'; h.textContent = g[0]; menu.appendChild(h);
      g[1].forEach(function (it) {
        var el = pick(it[0]); if (!el) return;
        menu.appendChild(el);
        var b = el.matches && el.matches('button') ? el : el.querySelector('button');
        if (b && it[0] !== 'fs' && !b.querySelector('.mi-t')) { var t = document.createElement('span'); t.className = 'mi-t'; t.textContent = it[1]; b.appendChild(t); }
      });
    });
    bar.appendChild(btn); bar.appendChild(menu);
    function set(on) { menu.hidden = !on; btn.setAttribute('aria-expanded', on ? 'true' : 'false'); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(menu.hidden); });
    menu.addEventListener('click', function (e) { if (e.target.closest('#micBtn')) set(false); });   // dictation starts in the note, not behind the menu
    document.addEventListener('click', function (e) { if (!e.target.isConnected) return; /* a button a panel just rebuilt (Claude / Gemini tabs) is not a click outside */ if (!menu.hidden && !menu.contains(e.target) && !e.target.closest('.theme-panel')) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { set(false); btn.focus(); } });
  }
  function init() { document.querySelectorAll('.listbar').forEach(build); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

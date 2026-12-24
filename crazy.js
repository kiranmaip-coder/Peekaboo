/* Crazy mascots: Gloop (jelly slime), Cubo (a real 3D cube) and Zap (electric puffball).
   They live at the bottom of the sidebar like Boo, watch you type, do silly things when you are idle,
   and when a note is deleted each one throws it into a bin in its own crazy way.
   window.CrazyPets = { has(id), start(id, talk), stop(), active(), react(ev, arg), play(name), preview(id), create(id, opts), list }
   create() makes an extra instance inside any element (used by crazy-demo.html). */
(function () {
  'use strict';
  var uidN = 0, CANCEL = {};
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function reduced() { return document.body.classList.contains('a11y-motion'); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  // ------------------------------------------------------------------ shared artwork
  var BIN = '<svg viewBox="0 0 60 70" width="60" height="70" aria-hidden="true"><defs><linearGradient id="§bg" x1="0" x2="1"><stop offset="0" stop-color="#8fb3d9"/><stop offset=".45" stop-color="#cfe3f7"/><stop offset="1" stop-color="#6f93bd"/></linearGradient></defs>' +
    '<ellipse cx="30" cy="67" rx="22" ry="3" fill="#000" opacity=".16"/>' +
    '<path d="M9 22L13 63Q14 66 18 66H42Q46 66 47 63L51 22Z" fill="url(#§bg)" stroke="#5a7ea8" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M20 28V60M30 28V60M40 28V60" stroke="#5a7ea8" stroke-width="2" stroke-linecap="round" opacity=".55"/>' +
    '<path d="M14 26L16 58" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>' +
    '<g class="lid"><rect x="5" y="14" width="50" height="9" rx="4.5" fill="url(#§bg)" stroke="#5a7ea8" stroke-width="2"/><rect x="23" y="8" width="14" height="7" rx="3.5" fill="#cfe3f7" stroke="#5a7ea8" stroke-width="2"/></g></svg>';
  var NOTE = '<svg viewBox="0 0 34 38" width="34" height="38" aria-hidden="true"><path d="M2 3Q2 1 4 1H25L33 9V35Q33 37 31 37H4Q2 37 2 35Z" fill="#ffe066" stroke="#d9a400" stroke-width="1.8" stroke-linejoin="round"/><path d="M25 1V9H33" fill="#ffc933" stroke="#d9a400" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 16H27M8 22H27M8 28H20" stroke="#c98f00" stroke-width="2" stroke-linecap="round" opacity=".7"/></svg>';
  var BALL = '<svg viewBox="0 0 34 34" width="30" height="30" aria-hidden="true"><defs><radialGradient id="§bl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3a8"/><stop offset=".6" stop-color="#ffd24a"/><stop offset="1" stop-color="#d9a400"/></radialGradient></defs><path d="M17 2L22 5L28 4L29 10L33 15L29 20L31 27L24 28L19 32L14 28L7 30L6 23L2 17L6 12L5 5L12 6Z" fill="url(#§bl)" stroke="#b98400" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 12L18 17L12 24M22 9L20 17L28 20" fill="none" stroke="#b98400" stroke-width="1.2" opacity=".6"/></svg>';

  function uid(s) { var n = 'cz' + (++uidN) + '-'; return s.replace(/§/g, n); }

  // ---------------------------------------------------------------- GLOOP: a jelly slime
  function gloop() {
    return uid('<svg class="cz-svg" viewBox="0 0 120 120" aria-hidden="true"><defs>' +
      '<radialGradient id="§b" cx=".34" cy=".26" r=".92"><stop offset="0" stop-color="#f1ffc4"/><stop offset=".3" stop-color="#a6f25c"/><stop offset=".7" stop-color="#4fc23c"/><stop offset="1" stop-color="#1f8a3a"/></radialGradient>' +
      '<radialGradient id="§i" cx=".5" cy=".95" r=".6"><stop offset="0" stop-color="#d8ff7a" stop-opacity=".8"/><stop offset="1" stop-color="#d8ff7a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="§e" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".8" stop-color="#f2f6ff"/><stop offset="1" stop-color="#c9d6f2"/></radialGradient></defs>' +
      '<ellipse class="shadow" cx="60" cy="112" rx="42" ry="5" fill="#0a3a14" opacity=".22"/>' +
      '<g class="body"><g class="blob">' +
      '<path d="M16 94C8 70 24 34 60 28C96 34 112 70 104 94C102 106 86 110 60 110C34 110 18 106 16 94Z" fill="url(#§b)" stroke="#2c9a3c" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M16 94C18 106 34 110 60 110C86 110 102 106 104 94C96 100 80 103 60 103C40 103 24 100 16 94Z" fill="url(#§i)"/>' +
      '<g class="bubbles" fill="#fff" fill-opacity=".22" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"><circle class="b1" cx="30" cy="90" r="5.5"/><circle class="b2" cx="90" cy="84" r="3.8"/><circle class="b3" cx="76" cy="98" r="2.6"/></g>' +
      '<path d="M26 62C27 46 38 38 52 36" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"/><circle cx="62" cy="34.5" r="2.6" fill="#fff" opacity=".85"/>' +
      '<path d="M98 70C99 78 96 86 92 91" fill="none" stroke="#d8ff7a" stroke-width="3.4" stroke-linecap="round" opacity=".7"/>' +
      '<g class="face">' +
      '<ellipse class="cheek" cx="30" cy="80" rx="7" ry="4.2" fill="#ff8fb0" opacity=".8"/><ellipse class="cheek" cx="90" cy="80" rx="7" ry="4.2" fill="#ff8fb0" opacity=".8"/>' +
      '<g class="eyes"><g class="eye"><circle class="wh" cx="43" cy="62" r="14" fill="url(#§e)" stroke="#2c9a3c" stroke-width="2"/><g class="look"><circle class="pup" cx="43" cy="63" r="7.6" fill="#1b1b2f"/><circle cx="46" cy="59.5" r="3" fill="#fff"/><circle cx="40.5" cy="66.5" r="1.5" fill="#fff"/></g></g>' +
      '<g class="eye"><circle class="wh" cx="77" cy="64" r="12" fill="url(#§e)" stroke="#2c9a3c" stroke-width="2"/><g class="look"><circle class="pup" cx="77" cy="65" r="6.6" fill="#1b1b2f"/><circle cx="79.6" cy="62" r="2.6" fill="#fff"/><circle cx="74.8" cy="68" r="1.3" fill="#fff"/></g></g></g>' +
      '<g class="x-happy" fill="none" stroke="#1b4a22" stroke-width="3.6" stroke-linecap="round"><path d="M33 66Q43 52 53 66"/><path d="M67 66Q77 54 87 66"/></g>' +
      '<g class="x-sleep" fill="none" stroke="#1b4a22" stroke-width="3" stroke-linecap="round"><path d="M33 62Q43 70 53 62"/><path d="M67 64Q77 72 87 64"/></g>' +
      '<g class="x-dizzy" fill="none" stroke="#1b1b2f" stroke-width="2.4" stroke-linecap="round"><circle cx="43" cy="62" r="13" fill="#fff" stroke="#2c9a3c" stroke-width="2"/><circle cx="77" cy="64" r="12" fill="#fff" stroke="#2c9a3c" stroke-width="2"/><path class="spin" d="M43 62m-1 0a1 1 0 1 1 2 0a4 4 0 1 1 -4-4a7.5 7.5 0 1 1 -7.5 7.5"/><path class="spin" d="M77 64m-1 0a1 1 0 1 1 2 0a4 4 0 1 1 -4-4a7 7 0 1 1 -7 7"/></g>' +
      '<path class="m m-smile" d="M49 82Q60 93 71 82" fill="none" stroke="#1b4a22" stroke-width="3.4" stroke-linecap="round"/>' +
      '<g class="m m-open"><path d="M47 80Q60 78 73 80Q71 98 60 98Q49 98 47 80Z" fill="#1b4a22"/><ellipse cx="60" cy="92" rx="7" ry="4.6" fill="#ff7fa0"/></g>' +
      '<ellipse class="m m-o" cx="60" cy="86" rx="5.2" ry="6.6" fill="#1b4a22"/>' +
      '<g class="m m-big"><path d="M40 76Q60 72 80 76Q78 108 60 108Q42 108 40 76Z" fill="#1b4a22"/><ellipse cx="60" cy="100" rx="11" ry="6.4" fill="#ff7fa0"/></g>' +
      '<path class="m m-flat" d="M52 85Q60 88 68 85" fill="none" stroke="#1b4a22" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path class="m m-wavy" d="M46 86Q51 80 56 86T66 86T74 86" fill="none" stroke="#1b4a22" stroke-width="3" stroke-linecap="round"/>' +
      '<g class="tongue"><rect x="58" y="81" width="64" height="11" rx="5.5" fill="#ff7fa0" stroke="#d4547a" stroke-width="1.6"/><path d="M62 86.5H112" stroke="#d4547a" stroke-width="1.4" opacity=".6"/></g>' +
      '</g></g></g>' +
      '<g class="drool"><path d="M64 94q3 8 0 12q-3 -4 0 -12" fill="#e8ffc0" stroke="#7bd24c" stroke-width="1"/></g>' +
      '</svg>');
  }

  // ---------------------------------------------------------------- ZAP: an electric puffball
  function furPath(cx, cy, n, r1, r2, jit, seed) {
    var pts = [], i, a, r, s = seed || 1;
    function rnd() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    for (i = 0; i < n * 2; i++) { a = i / (n * 2) * Math.PI * 2; r = (i % 2 ? r1 : r2) + (rnd() - .5) * jit; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (i = 1; i <= pts.length; i++) { var p = pts[i % pts.length], q = pts[i - 1]; d += 'Q' + ((p[0] + q[0]) / 2 + (cx - (p[0] + q[0]) / 2) * -.05).toFixed(1) + ' ' + ((p[1] + q[1]) / 2).toFixed(1) + ' ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
    return d + 'Z';
  }
  function zap() {
    return uid('<svg class="cz-svg" viewBox="0 0 120 120" aria-hidden="true"><defs>' +
      '<radialGradient id="§b" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fffbd0"/><stop offset=".35" stop-color="#ffe94d"/><stop offset=".8" stop-color="#ffc01e"/><stop offset="1" stop-color="#f08a0a"/></radialGradient>' +
      '<radialGradient id="§g" cx=".5" cy=".5" r=".5"><stop offset=".55" stop-color="#fff59a" stop-opacity="0"/><stop offset="1" stop-color="#fff59a" stop-opacity=".9"/></radialGradient>' +
      '<radialGradient id="§e" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e7ecfa"/></radialGradient></defs>' +
      '<ellipse class="shadow" cx="60" cy="113" rx="32" ry="4.4" fill="#5a3a00" opacity=".22"/>' +
      '<g class="aura"><circle cx="60" cy="68" r="56" fill="url(#§g)"/></g>' +
      '<g class="body"><g class="blob">' +
      '<g class="feet"><ellipse cx="44" cy="108" rx="10" ry="5" fill="#f08a0a" stroke="#c46a00" stroke-width="1.8"/><ellipse cx="76" cy="108" rx="10" ry="5" fill="#f08a0a" stroke="#c46a00" stroke-width="1.8"/></g>' +
      '<g class="arm armL"><ellipse cx="14" cy="76" rx="8" ry="6" fill="#ffd93b" stroke="#e0950a" stroke-width="2"/></g><g class="arm armR"><ellipse cx="106" cy="76" rx="8" ry="6" fill="#ffd93b" stroke="#e0950a" stroke-width="2"/></g>' +
      '<g class="fur2"><path d="' + furPath(60, 68, 16, 49, 41, 5, 7) + '" fill="#ffc01e" stroke="#e0950a" stroke-width="2" stroke-linejoin="round"/></g>' +
      '<path class="fur" d="' + furPath(60, 68, 14, 45, 38, 4, 3) + '" fill="url(#§b)" stroke="#e0950a" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<path d="M26 54C30 42 40 34 52 32" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/><circle cx="60" cy="31" r="2.6" fill="#fff" opacity=".85"/>' +
      '<g class="bolt"><path d="M66 8L50 30H60L54 48L74 22H63L70 8Z" fill="#fff36b" stroke="#e08a00" stroke-width="2.4" stroke-linejoin="round"/></g>' +
      '<g class="face">' +
      '<g class="cheek"><circle cx="30" cy="78" r="8" fill="#ff5a4d" opacity=".9"/><path d="M28 74L32 77L28 80L32 83" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      '<g class="cheek"><circle cx="90" cy="78" r="8" fill="#ff5a4d" opacity=".9"/><path d="M92 74L88 77L92 80L88 83" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      '<g class="eyes"><g class="eye"><ellipse class="wh" cx="44" cy="62" rx="11" ry="13" fill="url(#§e)" stroke="#3a2a10" stroke-width="2"/><g class="look"><ellipse class="pup" cx="44" cy="63" rx="7" ry="9" fill="#2a1a0a"/><circle cx="46.6" cy="59" r="3" fill="#fff"/><circle cx="41.6" cy="66.4" r="1.4" fill="#fff"/></g></g>' +
      '<g class="eye"><ellipse class="wh" cx="76" cy="62" rx="11" ry="13" fill="url(#§e)" stroke="#3a2a10" stroke-width="2"/><g class="look"><ellipse class="pup" cx="76" cy="63" rx="7" ry="9" fill="#2a1a0a"/><circle cx="78.6" cy="59" r="3" fill="#fff"/><circle cx="73.6" cy="66.4" r="1.4" fill="#fff"/></g></g></g>' +
      '<g class="x-happy" fill="none" stroke="#3a2a10" stroke-width="3.6" stroke-linecap="round"><path d="M34 66Q44 52 54 66"/><path d="M66 66Q76 52 86 66"/></g>' +
      '<g class="x-sleep" fill="none" stroke="#3a2a10" stroke-width="3" stroke-linecap="round"><path d="M34 62Q44 70 54 62"/><path d="M66 62Q76 70 86 62"/></g>' +
      '<g class="x-dizzy" fill="none" stroke="#2a1a0a" stroke-width="2.4" stroke-linecap="round"><ellipse cx="44" cy="62" rx="11" ry="12" fill="#fff" stroke="#3a2a10" stroke-width="2"/><ellipse cx="76" cy="62" rx="11" ry="12" fill="#fff" stroke="#3a2a10" stroke-width="2"/><path class="spin" d="M44 62m-1 0a1 1 0 1 1 2 0a4 4 0 1 1 -4-4a7.5 7.5 0 1 1 -7.5 7.5"/><path class="spin" d="M76 62m-1 0a1 1 0 1 1 2 0a4 4 0 1 1 -4-4a7.5 7.5 0 1 1 -7.5 7.5"/></g>' +
      '<g class="x-brow" fill="none" stroke="#3a2a10" stroke-width="3.6" stroke-linecap="round"><path d="M32 46L54 54"/><path d="M88 46L66 54"/></g>' +
      '<path class="m m-smile" d="M52 82Q60 91 68 82" fill="none" stroke="#3a2a10" stroke-width="3.4" stroke-linecap="round"/>' +
      '<g class="m m-open"><path d="M49 80Q60 78 71 80Q69 96 60 96Q51 96 49 80Z" fill="#3a2a10"/><ellipse cx="60" cy="90" rx="6" ry="4" fill="#ff7a6a"/></g>' +
      '<ellipse class="m m-o" cx="60" cy="86" rx="5" ry="6.4" fill="#3a2a10"/>' +
      '<g class="m m-big"><path d="M42 76Q60 72 78 76Q76 106 60 106Q44 106 42 76Z" fill="#3a2a10"/><ellipse cx="60" cy="98" rx="10" ry="6" fill="#ff7a6a"/></g>' +
      '<path class="m m-flat" d="M53 86Q60 88 67 86" fill="none" stroke="#3a2a10" stroke-width="3.2" stroke-linecap="round"/>' +
      '<path class="m m-wavy" d="M46 86Q51 80 56 86T66 86T74 86" fill="none" stroke="#3a2a10" stroke-width="3" stroke-linecap="round"/>' +
      '</g></g></g>' +
      '<g class="soot"><ellipse cx="60" cy="70" rx="40" ry="34" fill="#2a1a0a" opacity=".5"/></g>' +
      '</svg>');
  }

  // ---------------------------------------------------------------- CUBO: a real 3D cube (CSS preserve-3d)
  var FACE_EYES = {
    idle: '<g class="eye"><ellipse cx="21" cy="30" rx="6.6" ry="8" fill="#3a1d00"/><g class="look"><circle cx="23" cy="27.4" r="2.6" fill="#fff"/><circle cx="19" cy="33" r="1.3" fill="#fff"/></g></g><g class="eye"><ellipse cx="43" cy="30" rx="6.6" ry="8" fill="#3a1d00"/><g class="look"><circle cx="45" cy="27.4" r="2.6" fill="#fff"/><circle cx="41" cy="33" r="1.3" fill="#fff"/></g></g>',
    happy: '<g fill="none" stroke="#3a1d00" stroke-width="3.2" stroke-linecap="round"><path d="M14 34Q21 22 28 34"/><path d="M36 34Q43 22 50 34"/></g>',
    star: '<g fill="#fff36b" stroke="#3a1d00" stroke-width="1.8" stroke-linejoin="round"><path d="M21 21L23.6 27L30 27.6L25.2 31.8L26.8 38L21 34.8L15.2 38L16.8 31.8L12 27.6L18.4 27Z"/><path d="M43 21L45.6 27L52 27.6L47.2 31.8L48.8 38L43 34.8L37.2 38L38.8 31.8L34 27.6L40.4 27Z"/></g>',
    dizzy: '<g fill="none" stroke="#3a1d00" stroke-width="2.2" stroke-linecap="round"><path d="M21 30m-1 0a1 1 0 1 1 2 0a3.4 3.4 0 1 1 -3.4-3.4a6.6 6.6 0 1 1 -6.6 6.6"/><path d="M43 30m-1 0a1 1 0 1 1 2 0a3.4 3.4 0 1 1 -3.4-3.4a6.6 6.6 0 1 1 -6.6 6.6"/></g>',
    sleep: '<g fill="none" stroke="#3a1d00" stroke-width="3" stroke-linecap="round"><path d="M14 30Q21 38 28 30"/><path d="M36 30Q43 38 50 30"/></g>',
    wink: '<g class="eye"><ellipse cx="21" cy="30" rx="6.6" ry="8" fill="#3a1d00"/><circle cx="23" cy="27.4" r="2.6" fill="#fff"/></g><path d="M36 31Q43 24 50 31" fill="none" stroke="#3a1d00" stroke-width="3.2" stroke-linecap="round"/>'
  };
  var FACE_MOUTH = {
    idle: '<path d="M25 44Q32 52 39 44" fill="none" stroke="#3a1d00" stroke-width="3.2" stroke-linecap="round"/>',
    happy: '<path d="M22 42Q32 44 42 42Q40 55 32 55Q24 55 22 42Z" fill="#3a1d00"/><ellipse cx="32" cy="51.4" rx="5" ry="3" fill="#ff7a8a"/>',
    star: '<ellipse cx="32" cy="48" rx="5" ry="6.4" fill="#3a1d00"/>',
    dizzy: '<path d="M22 47Q26.5 41 31 47T40 47T44 47" fill="none" stroke="#3a1d00" stroke-width="3" stroke-linecap="round"/>',
    sleep: '<ellipse cx="32" cy="47" rx="3" ry="3.6" fill="#3a1d00"/><path d="M36 50q3 6 0 9q-3 -3 0 -9" fill="#bfe6ff" stroke="#6bb3e8" stroke-width="1"/>',
    wink: '<path d="M23 44Q32 52 41 44" fill="none" stroke="#3a1d00" stroke-width="3.2" stroke-linecap="round"/><path d="M33 45h9q0 9 -4.5 9t-4.5 -9z" fill="#ff7a8a" stroke="#3a1d00" stroke-width="2.4" stroke-linejoin="round"/>'
  };
  function cface(k) {
    return '<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="11" cy="42" rx="6.4" ry="4" fill="#ff7a9a" opacity=".75"/><ellipse cx="53" cy="42" rx="6.4" ry="4" fill="#ff7a9a" opacity=".75"/>' + FACE_EYES[k] + FACE_MOUTH[k] + '</svg>';
  }
  function cubo() {
    var faces = [['front', 'idle'], ['right', 'happy'], ['left', 'dizzy'], ['back', 'sleep'], ['top', 'star'], ['bottom', 'wink']];
    var h = '<div class="cb-stage"><div class="cb-sh"></div><div class="cb-tilt"><div class="cb-cube">';
    faces.forEach(function (f) { h += '<div class="cb-f cb-' + f[0] + '">' + cface(f[1]) + '</div>'; });
    return h + '</div></div><div class="cb-feet"><i></i><i></i></div></div>';
  }

  // ---------------------------------------------------------------- character table
  var SIZE = 112;
  var CH = {
    gloop: { name: 'Gloop', about: 'A jelly slime who squishes while you type, blows giant bubbles and splits in two. Slurps deleted notes and spits them into the bin.', hello: 'Blorp! I am Gloop. Type something, I love the squish!', build: gloop,
      lines: { type: ['Squish squish!', 'Ooh, words!', 'Wobble wobble~', 'Keep going!'], idle: ['Blorp!', 'Jelly time!', 'Boing!'], poke: ['Hehe, squishy!', 'Boop!', 'Do it again!'], del: ['Slurp... PTOO!', 'Gone!', 'Bye bye, note!'] } },
    cubo: { name: 'Cubo', about: 'A rubber 3D cube with a different face on every side. Rolls, spins, disco-dances and dunks deleted notes into the bin.', hello: 'Six sides, one big smile. I am Cubo!', build: cubo,
      lines: { type: ['Nice typing!', 'Roll with it!', 'Word up!', 'Ooh, a plot twist!'], idle: ['Six sides!', 'Flip!', 'Cube life!'], poke: ['Ha! That tickles!', 'Whoa, I rolled!', 'Again!'], del: ['SCORE!', 'Three pointer!', 'Slam dunk!'] } },
    zap: { name: 'Zap', about: 'An electric puffball with static hair. Sparks as you type, floats like a balloon, spins like a top, and zaps deleted notes into the bin.', hello: 'Bzzzt! I am Zap. Do not touch my hair!', build: zap,
      lines: { type: ['Bzzt, fast hands!', 'Charged up!', 'Spark spark!', 'Static in my fur!'], idle: ['Bzzzt!', 'Crackle!', 'So much energy!'], poke: ['OUCH, static!', 'Bzzt! Hehe!', 'Zap zap!'], del: ['ZAP-tastic!', 'Fried!', 'Bzzzt, trashed!'] } }
  };
  var IDS = Object.keys(CH);
  var LIST = IDS.map(function (id) { return { id: id, name: CH[id].name, about: CH[id].about, hello: CH[id].hello }; });

  // ---------------------------------------------------------------- effects layer (fixed, one for the page)
  var fx = null;
  function layer() { if (!fx) { fx = el('div', 'cz-fx'); fx.setAttribute('aria-hidden', 'true'); document.body.appendChild(fx); } return fx; }
  function bolt(x1, y1, x2, y2, ms) {
    var n = 9, pts = [], i, dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
    for (i = 0; i <= n; i++) { var t = i / n, j = (i === 0 || i === n) ? 0 : rand(-1, 1) * 16; pts.push((x1 + dx * t + nx * j).toFixed(1) + ',' + (y1 + dy * t + ny * j).toFixed(1)); }
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'cz-bolt'); s.setAttribute('width', window.innerWidth); s.setAttribute('height', window.innerHeight);
    s.innerHTML = '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#fff6a0" stroke-width="9" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/><polyline points="' + pts.join(' ') + '" fill="none" stroke="#fff" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>';
    layer().appendChild(s);
    s.animate([{ opacity: 1 }, { opacity: .2 }, { opacity: 1 }, { opacity: 0 }], { duration: ms || 420, easing: 'linear' }).onfinish = function () { s.remove(); };
  }
  function burst(x, y, items, n, spread, ms) {
    for (var i = 0; i < n; i++) {
      var p = el('span', 'cz-bit'), a = rand(0, Math.PI * 2), d = rand(spread * .4, spread), it = items[i % items.length];
      if (it.charAt(0) === '#') p.style.background = it; else p.textContent = it;
      p.style.left = x + 'px'; p.style.top = y + 'px'; layer().appendChild(p);
      p.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 1 }, { transform: 'translate(' + (Math.cos(a) * d - 4) + 'px,' + (Math.sin(a) * d - 14) + 'px) scale(1) rotate(' + rand(-160, 160) + 'deg)', opacity: 1, offset: .55 }, { transform: 'translate(' + (Math.cos(a) * d * 1.1) + 'px,' + (Math.sin(a) * d * 1.1 + 26) + 'px) scale(.5)', opacity: 0 }], { duration: (ms || 900) + rand(-120, 160), easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = (function (q) { return function () { q.remove(); }; })(p);
    }
  }
  // a prop that flies along a curve; resolves when it lands
  function fly(html, a, b, ms, lift, spin, scaleTo) {
    var p = el('div', 'cz-prop', html);
    layer().appendChild(p);
    var kf = [], i, N = 14;
    for (i = 0; i <= N; i++) {
      var t = i / N, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t - Math.sin(Math.PI * t) * lift;
      kf.push({ transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%) rotate(' + (spin * t).toFixed(1) + 'deg) scale(' + (1 + ((scaleTo || 1) - 1) * t).toFixed(3) + ')', offset: t });
    }
    var an = p.animate(kf, { duration: ms, easing: 'linear', fill: 'forwards' });
    return { el: p, done: new Promise(function (res) { an.onfinish = res; an.oncancel = res; }) };
  }

  // ---------------------------------------------------------------- the pet
  function create(id, opts) {
    opts = opts || {};
    var C = CH[id];
    var host = opts.host || document.body, local = !!opts.host;
    var root = el('div', 'cz cz-' + id + (local ? ' cz-local' : ''));
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '<div class="cz-bin" hidden>' + uid(BIN) + '</div><div class="cz-bub" hidden></div><div class="cz-fig"><div class="cz-in">' + C.build() + '</div></div><div class="cz-zz" hidden><b>Z</b><b>z</b><b>Z</b></div><div class="cz-twin" hidden></div>';
    host.appendChild(root);
    var fig = root.querySelector('.cz-fig'), inner = root.querySelector('.cz-in'), bubEl = root.querySelector('.cz-bub'), binEl = root.querySelector('.cz-bin'), twin = root.querySelector('.cz-twin'), zz = root.querySelector('.cz-zz');
    var svg = root.querySelector('.cz-svg'), cube = root.querySelector('.cb-cube'), tilt = root.querySelector('.cb-tilt');
    var P = { id: id, root: root, on: false, talk: opts.talk !== false, busy: false, token: 0, pos: { x: 0, y: 0 }, spot: 1, lastType: 0, keys: 0, rx: 0, ry: 0, bubT: 0, nextCrazy: 0, timer: 0, look: { x: 0, y: 0 }, mouse: { x: -1, y: -1 }, caret: null, lastSay: 0 };

    // ---- layout
    function zone() {
      if (opts.bounds) return opts.bounds();
      var vw = window.innerWidth, vh = window.innerHeight, rail = document.querySelector('aside.rail');
      if (rail && rail.offsetParent !== null) {
        var r = rail.getBoundingClientRect();
        if (r.width >= 170 && r.width < vw * .6 && r.height > 260) {
          var f = document.getElementById('railFoot'), fr = f && f.offsetParent !== null ? f.getBoundingClientRect() : null;
          return { l: r.left + 6, r: r.right - 6, t: r.top + 46, b: fr ? fr.top + 3 : r.bottom - 8 };
        }
      }
      return { l: 8, r: Math.min(vw - 8, 320), t: Math.min(90, vh * .15), b: vh - 8 };
    }
    function spots() {
      var z = zone(), y = Math.max(z.t + 10, z.b - SIZE - 4), xr = z.r - SIZE, xm = (z.l + xr) / 2;
      return [{ x: z.l + 4, y: y }, { x: xm, y: y }, { x: xr - 4, y: y }];
    }
    function place(x, y, ms, ease) {
      root.style.transition = ms ? 'transform ' + ms + 'ms ' + (ease || 'cubic-bezier(.4,.1,.3,1)') : 'none';
      root.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
      P.pos = { x: x, y: y };
    }
    function relayout() { if (!P.on || P.busy) return; var S = spots()[P.spot]; if (Math.abs(P.pos.x - S.x) > 2 || Math.abs(P.pos.y - S.y) > 2) place(S.x, S.y, 0); }
    function center() { var r = fig.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    function binSide() { var z = zone(), c = P.pos.x + SIZE / 2; return (c > (z.l + z.r) / 2) ? 'left' : 'right'; }

    // ---- expressions, bubbles, helpers
    function face(x) { root.dataset.x = x; if (cube) cubeFace(x); }
    var ORI = { idle: [0, 0], happy: [0, -90], dizzy: [0, 90], sleep: [0, 180], wow: [-90, 0], cheeky: [90, 0], star: [-90, 0], wink: [90, 0] };
    function orient(rx, ry, ms) { if (!cube) return; P.rx = rx; P.ry = ry; cube.style.transition = 'transform ' + (ms == null ? 520 : ms) + 'ms cubic-bezier(.34,1.5,.5,1)'; cube.style.transform = 'rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)'; }
    function cubeFace(x) { var o = ORI[x] || ORI.idle; var rx = Math.round(P.rx / 360) * 360 + o[0], ry = Math.round(P.ry / 360) * 360 + o[1]; orient(rx, ry, 520); }
    function norm() { if (!cube) return; P.rx = ((P.rx % 360) + 360) % 360; P.ry = ((P.ry % 360) + 360) % 360; if (P.rx > 180) P.rx -= 360; if (P.ry > 180) P.ry -= 360; orient(P.rx, P.ry, 0); }
    function cls(c, v) { root.classList.toggle(c, v === undefined ? true : !!v); }
    function say(t, ms) {
      if (!P.talk || !t) return;
      var b = bubEl; b.textContent = t; b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
      clearTimeout(P.bubT); P.bubT = setTimeout(function () { b.hidden = true; }, ms || 2200);
    }
    function look(x, y) {
      var c = center(), dx = Math.max(-1, Math.min(1, (x - c.x) / 220)), dy = Math.max(-1, Math.min(1, (y - c.y) / 220));
      P.look = { x: dx, y: dy };
      root.style.setProperty('--lx', (dx * 3.4).toFixed(2) + 'px'); root.style.setProperty('--ly', (dy * 3).toFixed(2) + 'px');
      root.style.setProperty('--fx', (dx * 3).toFixed(2) + 'px'); root.style.setProperty('--fy', (dy * 2.4).toFixed(2) + 'px');
      root.style.setProperty('--ty', (dx * 16).toFixed(1) + 'deg'); root.style.setProperty('--tx', (-dy * 12).toFixed(1) + 'deg');
    }
    function run(fn) {
      var my = ++P.token; P.busy = true;
      var w = function (ms) { return new Promise(function (res, rej) { setTimeout(function () { my === P.token ? res() : rej(CANCEL); }, ms); }); };
      return fn(w).catch(function (e) { if (e !== CANCEL) throw e; }).then(function () { if (my === P.token) { P.busy = false; settle(); } });
    }
    function settle() {
      ['squash', 'pancake', 'tall', 'dizzy', 'charge', 'puff', 'spin', 'spinfast', 'bubble', 'wave', 'kick', 'lean', 'disco', 'glide', 'roll', 'zoom', 'float', 'shout', 'burnt', 'crumb', 'tongueout', 'zapping', 'soot', 'full', 'kick'].forEach(function (c) { root.classList.remove(c); });
      binEl.hidden = true; binEl.classList.remove('in', 'lid-pop'); twin.hidden = true; twin.classList.remove('go'); zz.hidden = true;
      inner.style.transform = ''; fig.style.transform = '';
      norm(); face('idle'); root.style.setProperty('--hue', '0deg');
      var S = spots()[P.spot]; if (P.on) place(S.x, S.y, 0);
    }
    function hopTo(i, ms, motion) {
      var S = spots()[i]; if (!S) return Promise.resolve();
      var far = Math.abs(i - P.spot) || 1; ms = ms || 700 * far;
      cls(motion || 'glide'); P.spot = i; place(S.x, S.y, ms, 'cubic-bezier(.45,.05,.4,1)');
      return sleep(ms + 40).then(function () { cls(motion || 'glide', false); });
    }
    function jiggle(c) { cls(c || 'squash', false); void root.offsetWidth; cls(c || 'squash'); }

    // ---- bin ------------------------------------------------------
    function showBin() {
      binEl.className = 'cz-bin side-' + binSide(); binEl.hidden = false; void binEl.offsetWidth; binEl.classList.add('in');
      var r = binEl.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .32 };
    }
    function binHit() {
      binEl.classList.remove('lid-pop'); void binEl.offsetWidth; binEl.classList.add('lid-pop');
      var r = binEl.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + 14, ['#ffe066', '#fff', '#ffc933'], 6, 30, 600);
    }
    function noteStart() {
      var s = opts.noteFrom, q = null;
      if (typeof s === 'function') s = s();
      if (!s) { s = document.getElementById('sheet') || document.querySelector('.sheet'); }
      if (s && s.getBoundingClientRect) q = s.getBoundingClientRect();
      if (q && q.width > 20 && q.height > 20) return { x: q.left + q.width * .5, y: q.top + q.height * .35 };
      return { x: window.innerWidth * .6, y: window.innerHeight * .3 };
    }

    // ---- the three bin throws ---------------------------------------
    async function delGloop(w) {
      face('wow'); var b = showBin(), c = center(), s = noteStart();
      say(pick(C.lines.del), 2600);
      var tip = { x: c.x + (b.x > c.x ? -1 : 1) * 0 + 52, y: c.y - 2 };
      var n = fly(NOTE, s, tip, 650, 120, 540, .55);
      await w(330); cls('tongueout'); face('o');
      await n.done; n.el.remove();
      jiggle('squash'); await w(200); cls('tongueout', false); face('big'); await w(240);   // slurp, gulp
      face('smile'); cls('squash', false); root.classList.add('full'); await w(520);
      face('o'); jiggle('tall'); await w(380);                                  // windup
      root.classList.remove('full'); face('big');
      var ball = fly(BALL, { x: c.x, y: c.y - 4 }, b, 560, 70, 720, .8);        // PTOO! spit into the bin
      jiggle('squash'); await ball.done; ball.el.remove(); binHit();
      face('happy'); jiggle('squash'); burst(b.x, b.y - 20, ['\u{1F4A7}', '#8be04a', '#d8ff7a'], 8, 34, 700); await w(700);
    }
    async function delCubo(w) {
      var b = showBin(), c = center(), s = noteStart();
      face('idle'); say(pick(C.lines.del), 2600);
      var n = fly(NOTE, s, { x: c.x + 6, y: c.y + SIZE * .3 }, 620, 100, 360, .75);
      await n.done; n.el.remove();
      var ball = el('div', 'cz-prop cz-ball', BALL); layer().appendChild(ball);
      function bpos(x, y, sc) { ball.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) scale(' + (sc || 1) + ')'; }
      var fy = c.y + SIZE * .32, bx = c.x + 8; bpos(bx, fy, 1);
      ball.animate([{ transform: 'translate(' + bx + 'px,' + fy + 'px) translate(-50%,-50%) scale(1.3,.5)' }, { transform: 'translate(' + bx + 'px,' + fy + 'px) translate(-50%,-50%) scale(1)' }], { duration: 220 });
      cls('lean'); face('cheeky'); await w(320);                                // wind up
      cls('lean', false); cls('kick'); orient(P.rx - 360, P.ry, 600); await w(150);
      var fl = fly(BALL, { x: bx, y: fy }, b, 700, 120, 900, .85); ball.remove();
      await fl.done; fl.el.remove(); binHit(); face('star');
      burst(b.x, b.y - 30, ['\u2B50', '#ff7a9a', '#ffd24a', '#7fd6ff', '#9be15d'], 14, 70, 900);
      cls('kick', false); say('SCORE!', 1800); jiggle('squash'); await w(900); face('happy'); await w(500);
    }
    async function delZap(w) {
      var b = showBin(), c = center(), s = noteStart();
      face('wow'); say(pick(C.lines.del), 2600);
      var n = fly(NOTE, s, { x: (c.x + b.x) / 2, y: c.y - SIZE * .8 }, 640, 60, 200, .8);  // note comes sailing across
      cls('charge'); await w(380); face('brow');
      cls('wave');
      await n.done;
      var mx = (c.x + b.x) / 2, my = c.y - SIZE * .8;
      bolt(c.x, c.y - SIZE * .42, mx, my, 480);                                  // BZZZT
      cls('zapping'); document.body.classList.add('cz-flash'); setTimeout(function () { document.body.classList.remove('cz-flash'); }, 160);
      n.el.classList.add('burnt'); burst(mx, my, ['#ffe94d', '#fff', '#ff9a2a', '#2a1a0a'], 16, 60, 700);
      await w(260);
      cls('wave', false); cls('charge', false); cls('zapping', false);
      var f2 = fly(NOTE, { x: mx, y: my }, b, 520, 40, 540, .6); f2.el.classList.add('burnt'); n.el.remove();   // the charred note drops in
      face('happy'); await f2.done; f2.el.remove(); binHit();
      burst(b.x, b.y - 12, ['\u{1F4A8}', '#555', '#999', '#ff9a2a'], 9, 40, 800);
      cls('soot'); await w(900); cls('soot', false); jiggle('squash'); face('happy'); say('*blows smoke*', 1600); await w(700);
    }

    // ---- crazy acts (idle) ---------------------------------------------
    var ACTS = {
      // Gloop
      split: async function (w) {
        say('Mitosis time!', 1800); face('happy'); jiggle('tall'); await w(500);
        twin.innerHTML = C.build(); twin.hidden = false; twin.classList.remove('go'); void twin.offsetWidth; twin.classList.add('go');
        face('happy'); await w(500); jiggle('squash'); say('Two of me!', 1600); await w(1800);
        twin.classList.add('back'); await w(700); twin.classList.remove('back', 'go'); twin.hidden = true; face('wow'); jiggle('squash'); say('Squish!', 1200); await w(600);
      },
      pancake: async function (w) {
        say('Pancake mode!', 1600); face('o'); cls('pancake'); await w(1100); face('happy'); cls('pancake', false); cls('tall'); await w(500);
        cls('tall', false); jiggle('squash'); await w(500); face('happy'); await w(400);
      },
      bubble: async function (w) {
        say('Bubble ride!', 1800); face('o'); cls('bubble'); await w(2200); face('wow'); await w(900);
        var c = center(); cls('bubble', false); burst(c.x, c.y - 16, ['\u{1F4A7}', '#bff3ff', '#fff'], 12, 56, 700); say('POP!', 1000); jiggle('squash'); face('dizzy'); await w(900); face('happy'); await w(300);
      },
      // Cubo
      tumble: async function (w) {
        say('Rolling out!', 1500); face('happy'); await w(300);
        var order = P.spot === 0 ? [1, 2] : P.spot === 2 ? [1, 0] : (Math.random() < .5 ? [0, 2] : [2, 0]);
        for (var i = 0; i < order.length; i++) {
          var d = order[i] > P.spot ? 1 : -1; cls('roll'); orient(P.rx + 90 * (Math.abs(order[i] - P.spot) * 2), P.ry + 360 * d, 900);
          await hopTo(order[i], 900, 'roll'); cls('roll', false); jiggle('squash'); await w(150);
        }
        norm(); face('star'); await w(700); face('idle');
      },
      spin3d: async function (w) {
        say('Wheeeee!', 1500); cls('spin'); orient(P.rx + 720, P.ry + 1080, 1900); await w(2000); cls('spin', false); norm();
        face('dizzy'); cls('dizzy'); say('So... dizzy...', 2000); await w(1900); cls('dizzy', false); face('idle'); await w(200);
      },
      disco: async function (w) {
        say('Disco Cubo!', 1800); cls('disco');
        var seq = ['happy', 'star', 'cheeky', 'happy', 'dizzy', 'star', 'happy'];
        for (var i = 0; i < seq.length; i++) { face(seq[i]); await w(480); }
        cls('disco', false); face('happy'); jiggle('squash'); await w(400);
      },
      // Zap
      puff: async function (w) {
        say('Static hair!', 1600); face('wow'); cls('charge'); await w(900); cls('charge', false); cls('puff'); face('happy');
        var c = center(); burst(c.x, c.y - 30, ['#fff36b', '#fff'], 10, 56, 700); await w(1800);
        cls('puff', false); cls('float'); await w(1900); cls('float', false); jiggle('squash'); face('happy'); say('Pffft...', 1200); await w(600);
      },
      top: async function (w) {
        say('Spinning top!', 1500); face('happy'); cls('spinfast'); var t0 = Date.now();
        while (Date.now() - t0 < 1900) { var c = center(); burst(c.x, c.y, ['\u26A1'], 1, 50, 600); await w(190); }
        cls('spinfast', false); face('dizzy'); cls('dizzy'); say('Woo... dizzy!', 1800); await w(1900); cls('dizzy', false); face('idle');
      },
      zoom: async function (w) {
        say('ZOOM!', 1100); face('happy'); cls('zoom'); var order = [P.spot === 2 ? 0 : 2, 1, P.spot];
        for (var i = 0; i < order.length; i++) { var a = center(); await hopTo(order[i], 360, 'zoom'); var b2 = center(); bolt(a.x, a.y, b2.x, b2.y, 320); }
        cls('zoom', false); jiggle('squash'); await w(200);
      },
      nap: async function (w) {
        face('sleep'); say('Just a quick nap...', 1600); cls('lean'); zz.hidden = false; await w(4500); zz.hidden = true; cls('lean', false); face('wow'); jiggle('squash'); await w(400);
      }
    };
    var CRAZY = { gloop: ['split', 'pancake', 'bubble', 'nap'], cubo: ['tumble', 'spin3d', 'disco', 'nap'], zap: ['puff', 'top', 'zoom', 'nap'] };

    // ---- reactions -----------------------------------------------------
    function cheer(w) { face('happy'); jiggle('squash'); }
    function onInput(e) {
      if (!P.on || reduced()) return;
      var t = e.target; if (!t || !(t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable)) return;
      var now = Date.now(); P.lastType = now; P.keys++;
      if (!P.busy) {
        var c = caretOf(t); P.caret = c; if (c) look(c.x, c.y);
        if (opts.roam !== false) { var i = nearest(c); if (i !== P.spot && now - (P.moved || 0) > 4000) { P.moved = now; P.spot = i; var S = spots()[i]; cls('glide'); place(S.x, S.y, 900); setTimeout(function () { cls('glide', false); }, 950); } }
        face('happy'); clearTimeout(P.faceT); P.faceT = setTimeout(function () { if (!P.busy) face('idle'); }, 700);
        typeFx(now);
        if (P.keys % 24 === 0) say(pick(C.lines.type), 2000);
      }
    }
    function typeFx(now) {
      if (now - (P.fxT || 0) < 110) return; P.fxT = now;
      if (id === 'gloop') { jiggle('squash'); }
      else if (id === 'cubo') { jiggle('squash'); if (cube && Math.random() < .25) { var o = ORI[pick(['idle', 'happy', 'idle', 'star'])]; var rx = Math.round(P.rx / 360) * 360 + o[0], ry = Math.round(P.ry / 360) * 360 + o[1]; orient(rx, ry, 420); } }
      else { jiggle('squash'); var r = fig.getBoundingClientRect(); var sp = el('i', 'zp-spark'); sp.style.left = (Math.random() < .5 ? 14 : 86) + '%'; sp.style.top = (28 + rand(0, 30)) + '%'; sp.style.setProperty('--dx', rand(-40, 40) + 'px'); sp.style.setProperty('--dy', rand(-46, -12) + 'px'); root.appendChild(sp); setTimeout(function () { sp.remove(); }, 650); }
    }
    function nearest(c) { var S = spots(), b = P.spot, bd = 1e9; if (!c) return b; S.forEach(function (s, i) { var d = Math.hypot(s.x + SIZE / 2 - c.x, 100000 * 0 + (s.y - c.y) * .2); if (d < bd) { bd = d; b = i; } }); return b; }
    function caretOf(t) {
      try {
        if (t.tagName === 'TEXTAREA') { var r = t.getBoundingClientRect(); return { x: r.left + Math.min(r.width, 60), y: r.top + 30 }; }
        var s = getSelection(); if (s.rangeCount) { var rc = s.getRangeAt(0).cloneRange(); rc.collapse(false); var q = rc.getClientRects()[0]; if (q && (q.left || q.top)) return { x: q.left, y: q.top }; }
        var b = t.getBoundingClientRect(); return { x: b.left + 40, y: b.top + 14 };
      } catch (e) { return null; }
    }
    function onMove(e) { P.mouse = { x: e.clientX, y: e.clientY }; if (!P.on || reduced()) return; if (Date.now() - P.lastType > 1500) look(e.clientX, e.clientY); }
    function onPoke() { if (!P.on || reduced()) return; say(pick(C.lines.poke), 1600); if (P.busy) { jiggle('squash'); return; } P.nextCrazy = 0; jiggle('squash'); face('wow'); setTimeout(function () { if (!P.busy) face('idle'); }, 700); }
    function tick() {
      if (!P.on || reduced() || P.busy) return;
      var now = Date.now();
      if (now - P.lastType < 4500) return;
      if (P.keys > 8 && now - P.lastType > 4500 && now - P.lastType < 9000) { P.keys = 0; run(async function (w) { say(pick(C.lines.idle), 1800); face('happy'); jiggle('squash'); await w(900); face('idle'); }); return; }
      if (!P.nextCrazy) P.nextCrazy = now + rand(9000, 16000);
      if (now > P.nextCrazy) { P.nextCrazy = now + rand(14000, 26000); P.play(pick(CRAZY[id])); }
    }

    // ---- public per-pet api
    P.play = function (name) {
      if (!P.on) return;
      if (name === 'del' || name === 'bin') { P.busy = false; return run(async function (w) { await ({ gloop: delGloop, cubo: delCubo, zap: delZap })[id](w); }); }
      var f = ACTS[name]; if (!f) return;
      return run(f);
    };
    P.react = function (ev, arg) {
      if (!P.on || reduced()) return;
      if (ev === 'del') { P.play('del'); }
      else if (ev === 'new') { if (!P.busy) { jiggle('squash'); face('happy'); say('Fresh page!', 1600); setTimeout(function () { if (!P.busy) face('idle'); }, 900); } }
      else if (ev === 'remind-due') { say('Ring ring! ' + (arg ? String(arg).slice(0, 50) : 'Time!'), 6000); if (!P.busy) { jiggle('squash'); face('wow'); } }
    };
    P.start = function (talk) {
      P.talk = talk !== false;
      if (P.on) return;
      P.on = true; root.hidden = false; root.classList.remove('off');
      document.addEventListener('input', onInput, true); document.addEventListener('mousemove', onMove, true); window.addEventListener('resize', relayout);
      fig.addEventListener('click', onPoke);
      var S = spots()[P.spot]; place(S.x, S.y, 0); face('idle');
      P.timer = setInterval(tick, 800); P.rl = setInterval(relayout, 1200);
      if (!reduced() && !opts.quiet) { root.classList.add('pop'); setTimeout(function () { root.classList.remove('pop'); }, 900); say(C.hello, 3200); }
    };
    P.stop = function () {
      if (!P.on) return;
      P.on = false; P.token++; P.busy = false; clearInterval(P.timer); clearInterval(P.rl); clearTimeout(P.bubT);
      document.removeEventListener('input', onInput, true); document.removeEventListener('mousemove', onMove, true); window.removeEventListener('resize', relayout);
      fig.removeEventListener('click', onPoke);
      root.hidden = true;
    };
    P.destroy = function () { P.stop(); root.remove(); };
    root.hidden = true;
    P.cfg = function (o) { if (o && o.talk !== undefined) { P.talk = !!o.talk; if (!P.talk) bubEl.hidden = true; } };
    return P;
  }

  // ---------------------------------------------------------------- singleton used by the app
  var cur = null, talkOn = true;
  function has(id) { return !!CH[id]; }
  function start(id, talk) {
    if (talk !== undefined) talkOn = talk !== false;
    if (!CH[id]) return;
    if (cur && cur.id !== id) { cur.destroy(); cur = null; }
    if (!cur) cur = create(id, { talk: talkOn });
    cur.start(talkOn);
  }
  function stop() { if (cur) { cur.destroy(); cur = null; } }
  function preview(id) {
    if (!CH[id]) return '';
    return '<span class="cz-prev cz-' + id + '"><span class="cz-in">' + CH[id].build() + '</span></span>';
  }
  window.CrazyPets = {
    has: has, start: start, stop: stop, active: function () { return !!(cur && cur.on); }, current: function () { return cur && cur.id; },
    react: function (ev, arg) { if (cur) cur.react(ev, arg); }, play: function (n) { if (cur) return cur.play(n); },
    config: function (c) { if (c && c.talk !== undefined) { talkOn = !!c.talk; if (cur) cur.cfg(c); } },
    preview: preview, create: create, list: LIST, acts: function (id) { return { gloop: ['split', 'pancake', 'bubble', 'nap', 'del'], cubo: ['tumble', 'spin3d', 'disco', 'nap', 'del'], zap: ['puff', 'top', 'zoom', 'nap', 'del'] }[id] || []; }
  };
})();

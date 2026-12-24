/* Spidy (id 'webster'): an original crimson-and-charcoal web-slinger who roams the whole window.
   He swings on webs between the buttons and notes, climbs, runs along edges and sprays webs at things.
   (An original character: a spider-themed hero in charcoal, crimson and gold, with his own name and emblem.)
   mascot.js calls Hero.set(on, talk), Hero.react(event, text) and Hero.emoji(char). */
(function () {
  'use strict';

  var SC = 0.7;                      // screen pixels per drawing unit
  var W = Math.round(100 * SC);
  var HH = Math.round(170 * SC);
  var HIPX = 50 * SC, HIPY = 92 * SC;  // the hip: everything is positioned and turned around it
  var STAND_DY = 72 * SC;              // hip to the sole of the foot, standing
  var CROUCH_DY = 46 * SC;             // ... crouching

  var uidN = 0;
  var on = false, talk = true;
  var layer, svg, strandG, hero, bubble, built = false;
  var parts = {};
  var raf = 0, last = 0;
  var cur = {}, tgt = {};
  var strands = [], pool = [];
  var queue = null;
  var H = { x: 200, y: 200, rot: 0, dir: 1, mode: 'idle', timer: 1, phase: 0, pose: 'stand', surf: null, lean: 0 };
  var mouse = { x: -1, y: -1 };

  function reduced() { return document.body.classList.contains('a11y-motion'); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(t) { return 0.5 - 0.5 * Math.cos(Math.PI * clamp(t, 0, 1)); }

  // ------------------------------------------------------------------ the figure
  var RED_D = '#6f0a18', RED = '#bf1226', RED_L = '#f2616d';
  var BLU_D = '#07070d', BLU = '#23242f', BLU_L = '#666a80';   // charcoal and crimson, with gold trim

  function seg(x1, y1, x2, y2, w, c, extra) {
    return '<path d="M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + '" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" fill="none"' + (extra || '') + '/>';
  }
  function limb(x1, y1, x2, y2, w, d, m, l, pat) {
    var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) || 1;
    var ox = -(y2 - y1) / len * w * 0.22, oy = (x2 - x1) / len * w * 0.22;
    return seg(x1, y1, x2, y2, w, d) + seg(x1, y1, x2, y2, w * 0.8, m) + seg(x1 + ox, y1 + oy, x2 + ox, y2 + oy, w * 0.2, l, ' opacity=".7"') +
      seg(x1, y1, x2, y2, w * 0.8, 'url(#' + pat + ')', ' opacity=".55"');
  }

  function figure() {
    var n = ++uidN;
    var P = 'hp' + n, TG = 'ht' + n, HG = 'hh' + n, EG = 'he' + n;
    var defs = '<defs>' +
      '<pattern id="' + P + '" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0L6 6M6 0L0 6" stroke="#000" stroke-opacity=".55" stroke-width=".45" fill="none"/></pattern>' +
      '<linearGradient id="' + TG + '" x1="0" x2="1"><stop offset="0" stop-color="' + RED_D + '"/><stop offset=".45" stop-color="' + RED_L + '"/><stop offset="1" stop-color="' + RED_D + '"/></linearGradient>' +
      '<radialGradient id="' + HG + '" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="' + RED_L + '"/><stop offset=".55" stop-color="' + RED + '"/><stop offset="1" stop-color="' + RED_D + '"/></radialGradient>' +
      '<linearGradient id="' + EG + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c9d6ee"/></linearGradient>' +
      '</defs>';
    function leg(side) {            // side: -1 left of the screen, 1 right
      var hx = 50 + side * 8, kx = 50 + side * 10, ax = 50 + side * 11;
      var g = side < 0 ? 'L' : 'R';
      return '<g class="h-t' + g + '" style="transform-origin:' + hx + 'px 94px">' +
        limb(hx, 94, kx, 128, 15, BLU_D, BLU, BLU_L, P) +
        '<g class="h-s' + g + '" style="transform-origin:' + kx + 'px 128px">' +
        limb(kx, 128, ax, 158, 12.5, BLU_D, BLU, BLU_L, P) +
        seg(ax, 149, ax, 152, 13, '#8a6a12') + seg(ax, 149, ax, 152, 11, '#e0b84a') +
        '<path d="M' + (ax - 6) + ' 158 Q' + (ax - 7 + side * 2) + ' 168 ' + (ax + side * 3) + ' 168 L' + (ax + side * 9) + ' 166 Q' + (ax + side * 8) + ' 159 ' + (ax + 6) + ' 157 Z" fill="' + BLU_D + '"/>' +
        '</g></g>';
    }
    function arm(side) {
      var sx = 50 + side * 21, ex = 50 + side * 28, wx = 50 + side * 32;
      var g = side < 0 ? 'L' : 'R';
      return '<g class="h-a' + g + '" style="transform-origin:' + sx + 'px 47px">' +
        limb(sx, 47, ex, 70, 12, RED_D, RED, RED_L, P) +
        '<g class="h-f' + g + '" style="transform-origin:' + ex + 'px 70px">' +
        limb(ex, 70, wx, 91, 10, RED_D, RED, RED_L, P) +
        seg(wx - side * 0.6, 84, wx - side * 0.8, 89, 11, BLU_D) + seg(wx - side * 0.6, 84, wx - side * 0.8, 89, 9, BLU) +
        '<ellipse cx="' + (wx + side * 0.6) + '" cy="96" rx="5.6" ry="6.6" fill="' + BLU_D + '"/><ellipse cx="' + (wx + side * 0.2) + '" cy="95" rx="4.2" ry="5.2" fill="' + BLU + '"/>' +
        '<path d="M' + (wx - 2.5) + ' 99 v4 M' + (wx) + ' 100 v4 M' + (wx + 2.5) + ' 99 v4" stroke="' + BLU_D + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '</g></g>';
    }
    var torso = '<path d="M29 45 Q50 37 71 45 L66 70 Q64 82 60 94 L40 94 Q36 82 34 70 Z" fill="url(#' + TG + ')"/>' +
      '<path d="M29 45 Q50 37 71 45 L66 70 Q64 82 60 94 L40 94 Q36 82 34 70 Z" fill="url(#' + P + ')" opacity=".5"/>' +
      '<path d="M29 45 L34 70 Q36 82 40 94 L45 94 Q40 80 39 68 L35 47 Z" fill="' + BLU + '"/><path d="M71 45 L66 70 Q64 82 60 94 L55 94 Q60 80 61 68 L65 47 Z" fill="' + BLU + '"/>' +
      '<path d="M30 44 Q50 38 70 44" stroke="' + RED_L + '" stroke-width="1.2" fill="none" opacity=".6"/>' +
      '<g stroke="#10101c" fill="none" stroke-width="1.1" opacity=".9"><circle cx="50" cy="58" r="8"/><circle cx="50" cy="58" r="4.2"/><path d="M50 50V66M43 54L57 62M57 54L43 62"/></g>' +
      '<rect x="38" y="88" width="24" height="8" rx="3" fill="' + BLU_D + '"/><rect x="46" y="89.5" width="8" height="5" rx="1.5" fill="#e0b84a"/>';
    // Spidy's head: big, round and friendly, with huge shiny eyes and rosy cheeks (the rig under it is unchanged)
    var eyeL = 'M33 17 C34 8 47 8.6 49.4 19 C48.6 28.5 36 30 32.4 23 Z', eyeR = 'M67 17 C66 8 53 8.6 50.6 19 C51.4 28.5 64 30 67.6 23 Z';
    var head = '<g class="h-head" style="transform-origin:50px 38px"><g transform="translate(50 38) scale(1.38) translate(-50 -38)">' +
      '<path d="M43 34 L57 34 L58 42 L42 42 Z" fill="' + RED_D + '"/>' +
      '<ellipse cx="50" cy="20" rx="19.5" ry="19" fill="url(#' + HG + ')"/>' +
      '<ellipse cx="50" cy="20" rx="19.5" ry="19" fill="url(#' + P + ')" opacity=".4"/>' +
      '<g stroke="#2c0008" stroke-opacity=".5" stroke-width=".6" fill="none"><path d="M50 1V39M50 20L33 6M50 20L67 6M50 20L31 35M50 20L69 35M35 11Q50 16 65 11M32 30Q50 36 68 30"/></g>' +
      '<ellipse cx="41" cy="7" rx="7" ry="2.6" fill="#fff" opacity=".35" transform="rotate(-22 41 7)"/>' +
      '<ellipse cx="33" cy="31" rx="4.6" ry="2.8" fill="#ff8fb1" opacity=".75"/><ellipse cx="67" cy="31" rx="4.6" ry="2.8" fill="#ff8fb1" opacity=".75"/>' +
      '<g class="h-eyes"><path d="' + eyeL + '" fill="url(#' + EG + ')" stroke="#0b0b12" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="' + eyeR + '" fill="url(#' + EG + ')" stroke="#0b0b12" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<circle cx="42.5" cy="19" r="4.2" fill="#1b1830"/><circle cx="57.5" cy="19" r="4.2" fill="#1b1830"/>' +
      '<circle cx="44" cy="17.2" r="1.6" fill="#fff"/><circle cx="59" cy="17.2" r="1.6" fill="#fff"/></g>' +
      '<path d="M44 31 Q50 35 56 31" fill="none" stroke="#2c0008" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>' +
      '</g></g>';
    return '<svg viewBox="0 0 100 170" class="m-svg m-webster" aria-hidden="true">' + defs +
      '<g class="h-legs">' + leg(-1) + leg(1) + '</g>' +
      '<g class="h-upper" style="transform-origin:50px 92px">' + arm(-1) + torso + head + arm(1) + '</g>' +
      '</svg>';
  }

  // ------------------------------------------------------------------ poses (degrees)
  // Left limbs turn outwards with + angles, right limbs with - angles. t/s = thigh/shin, a/f = arm/forearm.
  var POSES = {
    stand: { aL: 7, fL: 5, aR: -7, fR: -5, tL: 3, sL: -2, tR: -3, sR: 2, h: 0, b: 0 },
    crouch: { aL: 46, fL: -52, aR: -46, fR: 52, tL: 58, sL: -66, tR: -58, sR: 66, h: 0, b: 0 },
    swing: { aR: -158, fR: -6, aL: 38, fL: 28, tL: 16, sL: -30, tR: -10, sR: 34, h: -8, b: 0 },
    shoot: { aR: -112, fR: 0, aL: 18, fL: 10, tL: 14, sL: 0, tR: -14, sR: 0, h: -6, b: 0 },
    spray: { aR: -84, fR: 0, aL: 28, fL: 14, tL: 22, sL: -10, tR: -22, sR: 10, h: -6, b: 0 },
    wave: { aR: -150, fR: -20, aL: 10, fL: 6, tL: 4, sL: -3, tR: -4, sR: 3, h: 6, b: 0 },
    alert: { aL: 72, fL: 14, aR: -72, fR: -14, tL: 14, sL: -6, tR: -14, sR: 6, h: 0, b: 0 }
  };
  var KEYS = ['aL', 'fL', 'aR', 'fR', 'tL', 'sL', 'tR', 'sR', 'h', 'b'];
  var GROUP = { aL: 'h-aL', fL: 'h-fL', aR: 'h-aR', fR: 'h-fR', tL: 'h-tL', sL: 'h-sL', tR: 'h-tR', sR: 'h-sR', h: 'h-head', b: 'h-upper' };

  function setPose(name) { H.pose = name; var p = POSES[name] || POSES.stand; KEYS.forEach(function (k) { tgt[k] = p[k]; }); }
  function setCycle(kind, ph) {
    var s = Math.sin(ph), c = Math.cos(ph);
    var t;
    if (kind === 'climb') {
      t = { aR: -140 + 20 * s, fR: -18 + 14 * c, aL: 140 - 20 * s, fL: 18 - 14 * c, tR: -38 - 14 * s, sR: 36 + 12 * c, tL: 38 + 14 * s, sL: -36 - 12 * c, h: 4 * s, b: 3 * s };
    } else {                                                  // run
      t = { aR: -28 + 38 * s, fR: -30 - 20 * Math.max(0, s), aL: 28 + 38 * -s, fL: 30 + 20 * Math.max(0, -s), tR: -8 - 34 * Math.max(0, s), sR: 8 + 60 * Math.max(0, s), tL: 8 + 34 * Math.max(0, -s), sL: -8 - 60 * Math.max(0, -s), h: 0, b: 4 * s };
    }
    KEYS.forEach(function (k) { tgt[k] = t[k]; });
  }

  // forward kinematics: where the right hand is, in drawing units relative to the hip
  function handLocal() {
    function rot(x, y, a) { var r = a * Math.PI / 180; return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]; }
    var aR = cur.aR || 0, fR = cur.fR || 0, b = cur.b || 0;
    var e = rot(7, 23, aR);
    var w = rot(4, 24, aR + fR);
    var hnd = rot(0.6, 11, aR + fR);
    var x = 71 + e[0] + w[0] + hnd[0], y = 47 + e[1] + w[1] + hnd[1];
    var q = rot(x - 50, y - 92, b);
    return [q[0], q[1]];
  }
  function handPoint() {
    var l = handLocal();
    var vx = l[0] * SC * H.dir, vy = l[1] * SC;
    var r = H.rot * Math.PI / 180;
    return { x: H.x + vx * Math.cos(r) - vy * Math.sin(r), y: H.y + vx * Math.sin(r) + vy * Math.cos(r) };
  }

  // ------------------------------------------------------------------ the layer
  function build() {
    if (built) return;
    built = true;
    layer = document.createElement('div');
    layer.className = 'hero-layer';
    layer.setAttribute('aria-hidden', 'true');
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'hero-web');
    strandG = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    svg.appendChild(strandG);
    layer.appendChild(svg);
    hero = document.createElement('div');
    hero.className = 'hero';
    hero.style.width = W + 'px';
    hero.style.height = HH + 'px';
    hero.style.transformOrigin = HIPX + 'px ' + HIPY + 'px';
    hero.innerHTML = '<div class="hero-tingle"><i></i><i></i><i></i><i></i></div>' + figure();
    layer.appendChild(hero);
    bubble = document.createElement('div');
    bubble.className = 'hero-bubble';
    bubble.hidden = true;
    layer.appendChild(bubble);
    document.body.appendChild(layer);
    KEYS.forEach(function (k) { parts[k] = hero.querySelector('.' + GROUP[k]); cur[k] = POSES.stand[k]; tgt[k] = POSES.stand[k]; });
    document.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, true);
  }

  function say(text, ms) {
    if (!talk || !text) return;
    bubble.textContent = text;
    bubble.hidden = false;
    clearTimeout(say.t);
    say.t = setTimeout(function () { bubble.hidden = true; }, ms || 3000);
  }

  function place() {
    hero.style.transform = 'translate(' + (H.x - HIPX).toFixed(1) + 'px,' + (H.y - HIPY).toFixed(1) + 'px) rotate(' + H.rot.toFixed(1) + 'deg) scaleX(' + H.dir + ')';
    if (!bubble.hidden) {
      var bw = bubble.offsetWidth;
      bubble.style.left = clamp(H.x - bw / 2, 6, window.innerWidth - bw - 6) + 'px';
      bubble.style.top = clamp(H.y - HIPY - 34, 4, window.innerHeight - 40) + 'px';
    }
  }

  // ------------------------------------------------------------------ webs
  function addStrand(o) {
    var el = pool.pop();
    if (!el) {
      el = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      el.innerHTML = '<path class="hw-dark"/><path class="hw-light"/>';
    }
    strandG.appendChild(el);
    o.el = el;
    o.p = o.p == null ? 0 : o.p;
    o.a = 1;
    strands.push(o);
    return o;
  }
  function dropStrand(o) {
    var i = strands.indexOf(o);
    if (i >= 0) strands.splice(i, 1);
    if (o.el && o.el.parentNode) o.el.parentNode.removeChild(o.el);
    if (o.el) pool.push(o.el);
  }
  function renderStrands(dt) {
    strands.slice().forEach(function (o) {
      if (o.grow) o.p = Math.min(1, o.p + dt / o.grow);
      if (o.fade) { o.a -= dt / o.fade; if (o.a <= 0) { dropStrand(o); return; } }
      var s = o.src ? o.src() : o.from;
      var tx = s.x + (o.to.x - s.x) * o.p, ty = s.y + (o.to.y - s.y) * o.p;
      var sag = o.taut ? 0 : (1 - o.p * 0.6) * 10 + (o.fade ? (1 - o.a) * 18 : 0);
      var d = 'M' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ' Q' + ((s.x + tx) / 2).toFixed(1) + ' ' + ((s.y + ty) / 2 + sag).toFixed(1) + ' ' + tx.toFixed(1) + ' ' + ty.toFixed(1);
      var ps = o.el.childNodes;
      ps[0].setAttribute('d', d);
      ps[1].setAttribute('d', d);
      o.el.setAttribute('opacity', o.a.toFixed(2));
    });
  }

  // A spider-web splat where a spray lands.
  function splat(x, y, r) {
    var ns = 'http://www.w3.org/2000/svg';
    var g = document.createElementNS(ns, 'g');
    g.setAttribute('class', 'hero-splat');
    g.style.transformOrigin = x + 'px ' + y + 'px';
    var spokes = 9, d = '';
    var tw = rnd(0, 0.5);
    for (var i = 0; i < spokes; i++) {
      var a = tw + (i / spokes) * Math.PI * 2;
      d += 'M' + x + ' ' + y + ' L' + (x + Math.cos(a) * r).toFixed(1) + ' ' + (y + Math.sin(a) * r).toFixed(1);
    }
    for (var ring = 1; ring <= 3; ring++) {
      var rr = r * ring / 3.2;
      for (var k = 0; k < spokes; k++) {
        var a1 = tw + (k / spokes) * Math.PI * 2, a2 = tw + ((k + 1) / spokes) * Math.PI * 2, am = (a1 + a2) / 2;
        var inward = rr * 0.86;
        d += 'M' + (x + Math.cos(a1) * rr).toFixed(1) + ' ' + (y + Math.sin(a1) * rr).toFixed(1) + ' Q' + (x + Math.cos(am) * inward).toFixed(1) + ' ' + (y + Math.sin(am) * inward).toFixed(1) + ' ' + (x + Math.cos(a2) * rr).toFixed(1) + ' ' + (y + Math.sin(a2) * rr).toFixed(1);
      }
    }
    var p1 = document.createElementNS(ns, 'path'); p1.setAttribute('d', d); p1.setAttribute('class', 'hw-dark');
    var p2 = document.createElementNS(ns, 'path'); p2.setAttribute('d', d); p2.setAttribute('class', 'hw-light');
    g.appendChild(p1); g.appendChild(p2);
    svg.appendChild(g);
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 5200);
  }

  // ------------------------------------------------------------------ where he can stand
  function surfaces() {
    var sel = '.top-actions .btn, .top-actions .theme-wrap > .btn, .searchbox, .listbar .chip, .listbar .tool, .item, .sheet, .proj-head, .tabs, .rail, .gchip, .link-chip, .blk';
    var out = [];
    var iw = window.innerWidth, ih = window.innerHeight;
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
      var r = el.getBoundingClientRect();
      if (r.width < 36 || r.height < 14) return;
      if (r.top < 70 || r.top > ih - 130 || r.right < 20 || r.left > iw - 20) return;
      out.push({ x1: Math.max(10, r.left), x2: Math.min(iw - 10, r.right), y: r.top, el: el });
    });
    out.push({ x1: 24, x2: Math.max(60, iw - 24), y: ih - 4, floor: true });
    return out;
  }

  function pointOn(s) { return { x: rnd(s.x1 + Math.min(20, (s.x2 - s.x1) / 3), s.x2 - Math.min(20, (s.x2 - s.x1) / 3)), y: s.y }; }
  function hipAt(pt, dy) { return { x: pt.x, y: pt.y - (dy || STAND_DY) }; }

  function elementTop(id) {
    var el = document.getElementById(id);
    if (!el || !el.offsetParent) return null;
    var r = el.getBoundingClientRect();
    if (r.width < 4 || r.top < 40) return null;
    return { x: clamp(r.left + r.width / 2, 20, window.innerWidth - 20), y: r.top, el: el, rect: r };
  }

  // ------------------------------------------------------------------ behaviours
  function toIdle(sec) {
    H.mode = 'idle';
    H.timer = sec || rnd(1.4, 3.4);
    H.rot = 0;
    H.lean = 0;
    setPose(Math.random() < 0.45 ? 'crouch' : 'stand');
    if (H.pose === 'crouch') H.y = H.surfY != null ? H.surfY - CROUCH_DY : H.y;
    else if (H.surfY != null) H.y = H.surfY - STAND_DY;
    if (Math.random() < 0.25 && mouse.x > 0) H.dir = mouse.x >= H.x ? 1 : -1;
  }

  function startSwing(target, after) {
    var T = target || (function () {
      var all = surfaces();
      var far = all.filter(function (s) { return Math.abs((s.x1 + s.x2) / 2 - H.x) > 170; });
      var s = (far.length ? far : all)[Math.floor(Math.random() * (far.length ? far.length : all.length))];
      return pointOn(s);
    })();
    var A = { x: H.x, y: H.y };
    var B = hipAt(T, STAND_DY);
    var dx = B.x - A.x;
    if (Math.abs(dx) < 90) { B.x = clamp(A.x + (dx >= 0 ? 1 : -1) * 220, 40, window.innerWidth - 40); }
    var mx = (A.x + B.x) / 2;
    var py = Math.max(-30, Math.min(A.y, B.y) - (130 + Math.abs(B.x - A.x) * 0.32));
    var P = { x: mx + rnd(-50, 50), y: py };
    var a = { x: A.x - P.x, y: A.y - P.y }, b = { x: B.x - P.x, y: B.y - P.y };
    H.dir = B.x >= A.x ? 1 : -1;
    H.mode = 'shoot';
    H.timer = 0.3;
    H.sw = { P: P, ta: Math.atan2(a.x, a.y), tb: Math.atan2(b.x, b.y), ra: Math.hypot(a.x, a.y), rb: Math.hypot(b.x, b.y), t: 0, dur: clamp(0.8 + Math.hypot(B.x - A.x, B.y - A.y) / 650, 0.95, 1.8), B: B, T: T, after: after };
    H.rot = 0;
    setPose('shoot');
    H.strand = addStrand({ src: handPoint, to: P, grow: 0.22, taut: false });
    if (Math.random() < 0.4) say(['Thwip!', 'Here I go!', 'Hold on tight!', 'Web away!'][Math.floor(Math.random() * 4)], 1200);
  }

  function startRun() {
    var s = H.surf;
    var lo = s ? s.x1 + 20 : 30, hi = s ? s.x2 - 20 : window.innerWidth - 30;
    var tx = rnd(lo, hi);
    if (Math.abs(tx - H.x) < 60) tx = clamp(H.x + (Math.random() < 0.5 ? -1 : 1) * 120, lo, hi);
    H.mode = 'run';
    H.tx = tx;
    H.dir = tx >= H.x ? 1 : -1;
    H.y = (H.surfY != null ? H.surfY : H.y + STAND_DY) - STAND_DY;
    H.rot = 0;
  }

  function startClimb() {
    var all = surfaces().filter(function (s) { var dy = Math.abs(s.y - STAND_DY - H.y); return dy > 70 && dy < 420; });
    if (!all.length) { startSwing(); return; }
    var s = all[Math.floor(Math.random() * all.length)];
    var tx = clamp(H.x + rnd(-60, 60), s.x1 + 10, s.x2 - 10);
    H.mode = 'climb';
    H.from = { x: H.x, y: H.y };
    H.to = { x: tx, y: s.y - STAND_DY };
    H.t = 0;
    H.dur = Math.hypot(H.to.x - H.x, H.to.y - H.y) / 95 + 0.4;
    H.dir = tx >= H.x ? 1 : -1;
    H.rot = 0;
    H.landing = s;
  }

  function startSpray(at, after) {
    var T = at;
    if (!T) {
      var all = surfaces().filter(function (s) { return !s.floor; });
      if (!all.length) { toIdle(); return; }
      var s = all[Math.floor(Math.random() * all.length)];
      T = { x: rnd(s.x1 + 8, s.x2 - 8), y: s.y + Math.min(28, (s.el ? s.el.getBoundingClientRect().height / 2 : 20)) };
    }
    H.dir = T.x >= H.x ? 1 : -1;
    H.mode = 'spray';
    H.timer = 1.5;
    H.sprayT = 0;
    H.sprayDone = false;
    H.target = T;
    H.sprayAfter = after;
    H.rot = 0;
    setPose('spray');
    if (Math.random() < 0.5) say(['Thwip thwip!', 'Web time!', 'Stick the landing!'][Math.floor(Math.random() * 3)], 1200);
  }

  function think() {
    if (queue) { var q = queue; queue = null; q(); return; }
    var r = Math.random();
    if (r < 0.46) startSwing();
    else if (r < 0.64) startSpray();
    else if (r < 0.80) startClimb();
    else startRun();
  }

  function update(dt) {
    // ease every joint toward its target
    var k = Math.min(1, dt * 12);
    KEYS.forEach(function (n) { cur[n] += (tgt[n] - cur[n]) * k; });

    if (H.mode === 'idle') {
      H.timer -= dt;
      if (H.pose === 'stand' || H.pose === 'crouch') {
        var bob = Math.sin(performance.now() / 600) * 1.5;
        tgt.h = bob;
      }
      if (H.timer <= 0) think();
    } else if (H.mode === 'shoot') {
      H.timer -= dt;
      if (H.timer <= 0) { H.mode = 'swing'; setPose('swing'); H.strand.p = 1; H.strand.grow = 0; H.strand.taut = true; }
    } else if (H.mode === 'swing') {
      var s = H.sw;
      s.t += dt / s.dur;
      var e = ease(s.t);
      var th = s.ta + (s.tb - s.ta) * e;
      var r = s.ra + (s.rb - s.ra) * e;
      H.x = s.P.x + Math.sin(th) * r;
      H.y = s.P.y + Math.cos(th) * r;
      H.rot = -th * 180 / Math.PI * 0.9;
      tgt.aL = 38 + 24 * Math.sin(s.t * 6);
      if (s.t >= 1) {
        H.x = s.B.x; H.y = s.B.y; H.rot = 0;
        H.strand.taut = false; H.strand.fade = 0.5; H.strand.src = null; H.strand.from = handPoint();
        H.strand = null;
        H.surfY = s.T.y;
        H.surf = surfaceAt(s.T);
        H.mode = 'land';
        H.timer = 0.35;
        setPose('crouch');
        H.y = H.surfY - CROUCH_DY;
        H.landAfter = s.after;
      }
    } else if (H.mode === 'land') {
      H.timer -= dt;
      if (H.timer <= 0) {
        if (H.landAfter) { var f = H.landAfter; H.landAfter = null; f(); } else toIdle(rnd(1, 2.4));
      }
    } else if (H.mode === 'run') {
      H.phase += dt * 13;
      setCycle('run', H.phase);
      H.x += H.dir * 150 * dt;
      H.y = (H.surfY != null ? H.surfY : H.y + STAND_DY) - STAND_DY + Math.abs(Math.sin(H.phase)) * -3;
      if ((H.dir > 0 && H.x >= H.tx) || (H.dir < 0 && H.x <= H.tx)) toIdle(rnd(1, 2.4));
    } else if (H.mode === 'climb') {
      H.t += dt / H.dur;
      H.phase += dt * 9;
      setCycle('climb', H.phase);
      var u = ease(H.t);
      H.x = H.from.x + (H.to.x - H.from.x) * u;
      H.y = H.from.y + (H.to.y - H.from.y) * u;
      if (H.t >= 1) { H.surfY = H.landing.y; H.surf = H.landing; toIdle(rnd(1, 2.4)); }
    } else if (H.mode === 'spray') {
      H.timer -= dt;
      H.sprayT += dt;
      if (!H.sprayDone && H.sprayT > 0.25) {
        H.sprayDone = true;
        var T = H.target;
        for (var i = 0; i < 4; i++) {
          (function (i) {
            setTimeout(function () {
              if (!on) return;
              var off = { x: T.x + rnd(-24, 24), y: T.y + rnd(-18, 18) };
              addStrand({ src: handPoint, to: off, grow: 0.16, fade: 0.9 });
            }, i * 70);
          })(i);
        }
        setTimeout(function () { if (on) splat(T.x, T.y, rnd(30, 46)); }, 260);
      }
      if (H.timer <= 0) { var f2 = H.sprayAfter; H.sprayAfter = null; if (f2) f2(); else toIdle(rnd(1, 2.2)); }
    } else if (H.mode === 'act') {
      H.timer -= dt;
      if (H.pose === 'wave') { tgt.fR = -20 + 28 * Math.sin(performance.now() / 110); }
      if (H.timer <= 0) toIdle(rnd(1, 2));
    }

    // the whole thing must stay on screen (windows get resized)
    H.x = clamp(H.x, 30, Math.max(60, window.innerWidth - 30));
    if (H.mode === 'idle' || H.mode === 'run' || H.mode === 'land') H.y = Math.min(H.y, window.innerHeight - 8 - (H.pose === 'crouch' ? CROUCH_DY : STAND_DY));
  }

  function surfaceAt(T) {
    var all = surfaces();
    for (var i = 0; i < all.length; i++) if (Math.abs(all[i].y - T.y) < 2 && T.x >= all[i].x1 - 2 && T.x <= all[i].x2 + 2) return all[i];
    return { x1: Math.max(10, T.x - 100), x2: Math.min(window.innerWidth - 10, T.x + 100), y: T.y };
  }

  function apply() {
    KEYS.forEach(function (k) { parts[k].style.transform = 'rotate(' + cur[k].toFixed(1) + 'deg)'; });
    hero.classList.toggle('tingle', H.mode === 'act' && H.pose === 'alert');
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (!on || document.hidden || reduced()) { layer.style.visibility = 'hidden'; return; }
    layer.style.visibility = '';
    update(dt);
    apply();
    place();
    renderStrands(dt);
  }

  // ------------------------------------------------------------------ reactions
  var TARGET = { 'new': 'newBtn', remind: 'remBtn', 'remind-due': 'remBtn', bell: 'remBtn', theme: 'themeBtn', sketch: 'sketchBtn', search: 'search', mic: 'micBtn', pin: 'pinBtn', image: 'imageBtn', link: 'linkBtn' };
  var SAY = {
    'new': 'A fresh page! Thwip!',
    remind: 'Web-sense tingling... reminder set!',
    'remind-due': 'Alert! Your reminder is due!',
    bell: 'Reminders? I am on it.',
    theme: 'Fresh colours, nice!',
    sketch: 'Doodle time!',
    search: 'Let me web that up...',
    mic: 'I am listening.',
    pin: 'Stuck right there!',
    image: 'Nice shot!',
    link: 'Another web, linked!'
  };

  function doAct(pose, sec) { H.mode = 'act'; H.timer = sec; setPose(pose); H.rot = 0; }

  function react(ev, arg) {
    if (!on || !built || reduced()) return;
    var id = TARGET[ev];
    if (!id) return;
    var t = elementTop(id);
    if (!t) return;
    var text = ev === 'remind' && arg ? 'Reminder set: ' + String(arg).slice(0, 36) : ev === 'remind-due' ? 'Alert! ' + (arg ? String(arg).slice(0, 44) : 'Your reminder is due!') : SAY[ev];
    var go = function () {
      var rect = t.rect;
      var cx = t.x;
      startSwing({ x: cx, y: rect.top }, function () {
        say(text, ev === 'remind-due' ? 6000 : 3200);
        if (ev === 'remind' || ev === 'remind-due' || ev === 'bell') doAct('alert', ev === 'remind-due' ? 4 : 2.2);
        else {
          startSpray({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, function () { doAct('wave', 1.4); });
        }
      });
    };
    if (H.mode === 'idle' || H.mode === 'run' || H.mode === 'act') go(); else queue = go;
  }

  function emoji(ch) {
    if (!on || !built || reduced()) return;
    var sad = /[\u{1F622}\u{1F62D}\u{1F61E}\u{1F614}\u{1F625}\u{2639}\u{1F641}]/u.test(ch);
    var f = function () {
      say(sad ? 'Hey, it is okay. Web hug!' : ['Ha! Love it!', 'Smile! You are on camera.', 'Nice one!'][Math.floor(Math.random() * 3)], 2400);
      doAct(sad ? 'alert' : 'wave', 2.2);
    };
    if (H.mode === 'idle' || H.mode === 'act') f();
  }

  // ------------------------------------------------------------------ on / off
  function set(isOn, talkOn) {
    talk = talkOn !== false;
    if (isOn === on) return;
    on = isOn;
    if (on) {
      build();
      layer.hidden = false;
      var ih = window.innerHeight;
      H.x = clamp(window.innerWidth * 0.6, 60, window.innerWidth - 60);
      H.surfY = ih - 4;
      H.y = H.surfY - STAND_DY;
      H.surf = { x1: 24, x2: window.innerWidth - 24, y: H.surfY };
      toIdle(1.2);
      last = 0;
      if (!raf) raf = requestAnimationFrame(frame);
      setTimeout(function () { if (on) say('Spidy here! Thwip thwip!', 2400); }, 700);
    } else if (layer) {
      layer.hidden = true;
      while (strandG.firstChild) strandG.removeChild(strandG.firstChild);
      strands = [];
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function preview() { return figure(); }

  window.Hero = { _state: H, set: set, react: react, emoji: emoji, preview: preview };
})();

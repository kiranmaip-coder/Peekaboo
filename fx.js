/* Weather: seasonal particles (spring petals, summer sparkle, autumn leaves, winter snow, monsoon rain),
   umbrellas for every mascot while it rains, and Spidy's web storm (sprays web over the whole screen, then hangs).
   Particles are small and collect at the bottom (canvas): water pool, snow + snowmen, petals, leaves + sweeping.
   window.Weather = { webStorm, endStorm, season, stats } */
(function () {
  'use strict';

  var SEASONS = {
    spring: {}, summer: {}, autumn: {}, winter: {}, rainy: {}
  };

  var layer = null, current = '', broTimer = 0, flashTimer = 0, lraf = 0;
  function reduced() {
    return document.body.classList.contains('a11y-motion') ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  // ---------------------------------------------------------------- seasons
  // Small things fall and COLLECT at the bottom of the window: rain fills a pool, snow piles up (the helper builds
  // snowmen from it), petals gather, leaves heap up (the helper sweeps them away). Summer shows the temperature.
  var cv = null, cx = null, helper = null, hud = null, flash = null, raf = 0, lastT = 0, spawnAcc = 0;
  var W = 0, H = 0, DPR = 1, COL = 4, hgt = [], parts = [], rest = [], floor = [], fly = [], ripples = [], men = [];
  var meltAt = 0, melting = false, MELT_EVERY = 120000, idle = false, water = 0, stats = {}, busy = null, hx = 70, htarget = 70, tempC = 31, tempGoal = 31, useF = false, liveTemp = false, tmrT = 0, hudT = 0;
  var RATE = { rainy: 120, winter: 12, spring: 20, autumn: 20, summer: 8 };
  var RISE = 0.05, WATER_MAX = 44, DROP_WATER = 0.008;   // water only collects in the strip above the sidebar bar; each drop that lands there adds a little
  var tg = { x0: 0, x1: 320, base: 0 }, tgT = 0, startAt = 0, fullFor = 0;   // where things collect: the strip just above the toolbar bar under the groups
  var CAP = { winter: 44, spring: 34, autumn: 50 };
  var LEAF = ['#d9772b', '#c2452d', '#e0a526', '#9c5a22', '#b8892e'];
  var PETAL = ['#ff9fc0', '#ffd0e0', '#ffffff', '#ffdf7a', '#d7b6ff'];

  // While you type the weather slows right down (and picks up again after a moment); a gentle wind comes and goes.
  var speedK = 1, typedAt = 0, wind = 0;
  function noteTyping(e) { var t = e && e.target; if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' || t.isContentEditable)) typedAt = performance.now(); }
  document.addEventListener('input', noteTyping, true);
  document.addEventListener('keydown', noteTyping, true);

  function isDark() { return document.body.getAttribute('data-mode') === 'dark'; }
  function col(x) { return Math.max(0, Math.min(hgt.length - 1, (x / COL) | 0)); }

  function clearSeason() {
    clearTimeout(flashTimer); cancelAnimationFrame(raf); raf = 0; cancelAnimationFrame(lraf); lraf = 0;
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    layer = cv = cx = helper = hud = flash = null; parts = []; rest = []; floor = []; fly = []; ripples = []; men = [];
    document.body.classList.remove('has-pile');
  }

  function resetWorld() {
    parts = []; rest = []; floor = []; fly = []; ripples = []; men = []; water = 0; busy = null; meltAt = 0; melting = false;
    stats = { rain: 0, snow: 0, snowmen: 0, flowers: 0, leaves: 0, swept: 0, since: 0 };
    hgt = new Array(Math.ceil(W / COL) + 4).fill(0); hx = htarget = 70;
  }
  function resize() {
    if (!cv) return;
    DPR = Math.min(2, window.devicePixelRatio || 1); W = window.innerWidth; H = window.innerHeight;
    cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var old = hgt; hgt = new Array(Math.ceil(W / COL) + 4).fill(0);
    for (var i = 0; i < Math.min(old.length, hgt.length); i++) hgt[i] = old[i];
  }

  var HELPER_SVG = '<svg viewBox="-10 -14 120 134" aria-hidden="true"><g class="hb">' +
    '<path d="M15 60C15 25 30 8 50 8S85 25 85 60V104Q76 95 68 104Q59 113 50 104Q41 95 32 104Q24 113 15 104Z" fill="#d6c4fa" stroke="#9378d6" stroke-width="4"/>' +
    '<ellipse cx="38" cy="54" rx="5.5" ry="7" fill="#3b2f5c"/><ellipse cx="62" cy="54" rx="5.5" ry="7" fill="#3b2f5c"/><circle cx="40" cy="51" r="2" fill="#fff"/><circle cx="64" cy="51" r="2" fill="#fff"/>' +
    '<ellipse cx="29" cy="66" rx="6" ry="3.6" fill="#ff9fc0" opacity=".7"/><ellipse cx="71" cy="66" rx="6" ry="3.6" fill="#ff9fc0" opacity=".7"/>' +
    '<path d="M44 66Q50 72 56 66" stroke="#3b2f5c" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<g class="hx hx-winter"><path d="M17 36Q18 4 50 4Q82 4 83 36Z" fill="#e5533d" stroke="#b83a28" stroke-width="3"/><rect x="14" y="31" width="72" height="11" rx="5.5" fill="#fff" stroke="#d8d8e8" stroke-width="2"/><circle cx="50" cy="1" r="7" fill="#fff" stroke="#d8d8e8" stroke-width="2"/></g>' +
    '<g class="hx hx-autumn"><path d="M96 20L62 108" stroke="#8a5a2b" stroke-width="6" stroke-linecap="round"/><path d="M52 104L76 94L84 120L58 122Z" fill="#e0b24a" stroke="#a87a22" stroke-width="2"/></g>' +
    '</g></svg>';

  // Where the snow, leaves, petals and water collect: the strip just above the toolbar bar at the bottom of the sidebar.
  // (With the bottom-dock layout there is no sidebar, so it is the dock bar.)
  function readTarget() {
    var rail = document.querySelector('aside.rail'), f = document.getElementById('railFoot'), d = document.getElementById('dock'), r, fr;
    if (rail && rail.offsetParent !== null && f && f.offsetParent !== null && (r = rail.getBoundingClientRect()).width > 120 && r.width < W * 0.6) {
      fr = f.getBoundingClientRect();
      return { x0: r.left + 6, x1: r.right - 6, base: fr.top - 6 };
    }
    if (d && d.offsetParent !== null && (r = d.getBoundingClientRect()).width > 40) return { x0: Math.max(0, r.left - 40), x1: Math.min(W, r.right + 40), base: r.top - 4 };
    return { x0: 8, x1: Math.min(W - 8, 320), base: H - 8 };
  }
  function refreshTarget(now) {
    tgT = now || performance.now();
    var t = readTarget(), moved = Math.abs(t.x0 - tg.x0) > 2 || Math.abs(t.x1 - tg.x1) > 2;
    tg = t;
    if (moved) {
      for (var i = 0; i < hgt.length; i++) if (i * COL < tg.x0 - 8 || i * COL > tg.x1 + 8) hgt[i] = 0;
      rest = rest.filter(function (r) { return r.x >= tg.x0 - 8 && r.x <= tg.x1 + 8; });
    }
  }
  function pileFrac() {
    var cap = CAP[current]; if (!cap) return 0;
    var a = col(tg.x0), b = col(tg.x1), sum = 0, n = 0;
    for (var i = a; i <= b; i++) { sum += hgt[i]; n++; }
    return n ? Math.min(1, sum / n / cap) : 0;
  }
  // So nothing waits for the first flake to fall: the air is already full and a starter pile or pool is already on the bar.
  function prime() {
    refreshTarget(); startAt = performance.now();
    var n = { rainy: 200, winter: 150, spring: 70, autumn: 80, summer: 34 }[current] || 0, i, p;
    for (i = 0; i < n; i++) { spawn(); p = parts[parts.length - 1]; p.y = rnd(-10, H - 20); if (current === 'summer') p.life = rnd(.3, 1); }
    if (current === 'rainy') water = 18;
    else if (CAP[current]) {
      var goal = pileFrac() * 0, g = 0; goal = CAP[current] * .4;
      while (g++ < 2500) { addPile(rnd(tg.x0, tg.x1), .9); var a = 0, k = 0; for (i = col(tg.x0); i <= col(tg.x1); i++) { a += hgt[i]; k++; } if (k && a / k >= goal) break; }
    }
  }

  function buildSeason(name) {
    clearSeason();
    var s = SEASONS[name];
    if (!s || reduced()) return;
    layer = document.createElement('div');
    layer.className = 'season-fx season-' + name;
    layer.setAttribute('aria-hidden', 'true');
    cv = document.createElement('canvas'); cv.className = 'sx-cv'; layer.appendChild(cv); cx = cv.getContext('2d');
    if (name === 'rainy') {
      var sh = document.createElement('div'); sh.className = 'rain-shade'; layer.appendChild(sh);
      startLightning();
    }
    if (name === 'summer') { hud = document.createElement('div'); hud.className = 'sx-hud'; layer.appendChild(hud); }   // only summer shows a reading (the temperature)
    if (name === 'summer') {
      hud.title = 'Click for the live temperature where you are'; hud.style.pointerEvents = 'auto'; hud.style.cursor = 'pointer';
      hud.addEventListener('click', function () { if (liveTemp) useF = !useF; else fetchTemp(); });
    }
        document.body.appendChild(layer);
    resize(); resetWorld(); document.body.classList.toggle('has-pile', name !== 'summer'); prime(); lastT = performance.now(); raf = requestAnimationFrame(frame);
  }

  function fetchTemp() {
    if (!navigator.geolocation || !window.fetch) return;
    navigator.geolocation.getCurrentPosition(function (p) {
      fetch('https://api.open-meteo.com/v1/forecast?current=temperature_2m&latitude=' + p.coords.latitude.toFixed(2) + '&longitude=' + p.coords.longitude.toFixed(2))
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.current && typeof j.current.temperature_2m === 'number') { liveTemp = true; tempC = tempGoal = j.current.temperature_2m; } })
        .catch(function () {});
    }, function () {}, { timeout: 8000 });
  }

  // The weather is behind the sidebar and the note now, so it can fall anywhere; most of it is aimed at the sidebar strip so the pile builds quickly.
  function spawnX() {
    if (current !== 'summer' && Math.random() < .6) return rnd(tg.x0, tg.x1);
    return rnd(-20, W + 20);
  }
  function spawn() {
    var p = { x: spawnX(), y: -12, ph: rnd(0, 6.28), rot: rnd(0, 6.28), vr: rnd(-2, 2) };
    p.z = rnd(0.3, 1); p.fl = rnd(0, 6.28); p.vf = rnd(1.5, 4.5); p.sw = rnd(0.6, 1.5);   // depth (small and faint = far away), flip phase, sway size
    if (current === 'rainy') { p.vy = 480 + p.z * 520; p.vx = -90; p.len = 8 + p.z * 18; p.lw = 0.7 + p.z * 1.1; p.y = rnd(-80, -4); }
    else if (current === 'winter') { p.vy = 22 + p.z * 52; p.r = 0.9 + p.z * 2.2; }
    else if (current === 'spring') { p.vy = rnd(30, 60); p.r = rnd(2.6, 4.4); p.c = pick(PETAL); }
    else if (current === 'autumn') { p.vy = rnd(38, 78); p.r = rnd(4, 6.8); p.c = pick(LEAF); }
    else if (current === 'summer') { p.y = H + 6; p.vy = -rnd(25, 60); p.r = rnd(1.2, 2.4); p.life = 1; }
    parts.push(p);
  }

  function addPile(x, amt) {
    var c = col(x), cap = CAP[current] || 40, k, i, j, d;
    for (k = -3; k <= 3; k++) { i = c + k; if (i >= 0 && i < hgt.length) hgt[i] = Math.min(cap, hgt[i] + amt * (1 - Math.abs(k) / 4)); }
    for (var pass = 0; pass < 2; pass++) for (j = Math.max(1, c - 8); j < Math.min(hgt.length - 1, c + 8); j++) {
      d = hgt[j] - hgt[j + 1]; if (d > 2.5) { hgt[j] -= d * .25; hgt[j + 1] += d * .25; }
      d = hgt[j] - hgt[j - 1]; if (d > 2.5) { hgt[j] -= d * .25; hgt[j - 1] += d * .25; }
    }
    if (current === 'winter') { if (rest.length < 120) rest.push({ x: x, k: rnd(.1, 1), r: rnd(1, 2.4), snow: 1 }); }
    else if (rest.length < 360) rest.push({ x: x, k: rnd(.15, 1), r: current === 'autumn' ? rnd(4, 6.5) : rnd(2.6, 4), c: current === 'autumn' ? pick(LEAF) : pick(PETAL), a: rnd(0, 6.28) });
  }

  function step(dt, now) {
    speedK += ((performance.now() - typedAt < 1600 ? 0.28 : 1) - speedK) * Math.min(1, dt * 2.5);
    spawnAcc += (RATE[current] || 0) * dt * speedK * (1 + 1.4 * Math.max(0, 1 - (now - startAt) / 20000));
    if (now - tgT > 400) refreshTarget(now);
    var guard = 0; while (spawnAcc >= 1 && guard++ < 8) { spawn(); spawnAcc--; }
    var i, p, cp;
    var K = speedK, pd = dt * K;
    wind = Math.sin(now / 5200) * 22 + Math.sin(now / 1900) * 9;
    for (i = parts.length - 1; i >= 0; i--) {
      p = parts[i]; p.y += p.vy * pd; p.rot += p.vr * pd; p.fl += p.vf * pd;
      if (current === 'winter') p.x += (Math.sin(now / 1100 + p.ph) * 14 + Math.sin(now / 430 + p.ph * 2) * 5 + wind * p.z) * pd;
      else if (current === 'spring') p.x += (Math.sin(now / 760 + p.ph) * 30 * p.sw + wind * 1.2) * pd;
      else if (current === 'autumn') { p.x += (Math.sin(now / 560 + p.ph) * 52 * p.sw + wind * 1.4) * pd; p.y += Math.abs(Math.cos(p.fl)) * 10 * pd; }
      else p.x += ((p.vx || 0) + wind * 2.2 * p.z) * pd;
      if (current === 'summer') { p.life -= dt * .22; if (p.life <= 0) parts.splice(i, 1); continue; }
      var inR = p.x >= tg.x0 && p.x <= tg.x1;
      if (current === 'rainy') {
        if (inR ? p.y >= tg.base - water : p.y >= H) {
          if (inR) { stats.rain++; if (!melting) water = Math.min(WATER_MAX, water + DROP_WATER); if (ripples.length < 24) ripples.push({ x: p.x, r: 1, a: .6 }); }
          parts.splice(i, 1);
        }
      } else {
        cp = col(p.x);
        if (inR && p.y >= tg.base - hgt[cp] - 3) {
          if (hgt[cp] < (CAP[current] || 40) - .5) {
            if (current === 'winter') { stats.snow++; stats.since++; } else if (current === 'spring') stats.flowers++; else stats.leaves++;
            addPile(p.x, current === 'winter' ? .6 : current === 'spring' ? .7 : .9);
          }
          parts.splice(i, 1);
        } else if ((current === 'spring' || current === 'autumn') && !inR && p.y >= H - 3 - rnd(0, 7)) {
          var fs = { x: p.x, y: H - rnd(1, 9), r: current === 'autumn' ? rnd(4, 6.5) : rnd(2.6, 4), c: current === 'autumn' ? pick(LEAF) : pick(PETAL), a: rnd(0, 6.28) };
          if (floor.length < 340) floor.push(fs); else floor[(Math.random() * floor.length) | 0] = fs;
          parts.splice(i, 1);
        } else if (p.y > H + 40) parts.splice(i, 1);
      }
    }
    for (i = ripples.length - 1; i >= 0; i--) { ripples[i].r += 34 * dt; ripples[i].a -= 1.3 * dt; if (ripples[i].a <= 0) ripples.splice(i, 1); }
    for (i = fly.length - 1; i >= 0; i--) { var f = fly[i]; f.vy += 700 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += 6 * dt;
      if (f.back && f.vy > 0 && f.x >= tg.x0 && f.x <= tg.x1 && f.y >= tg.base - hgt[col(f.x)] - 3) { addPile(f.x, .55); fly.splice(i, 1); continue; } if (f.y > H + 20 || f.x > W + 20 || f.x < -20) fly.splice(i, 1); }
    if (current === 'summer' && now - tmrT > 2400) {
      tmrT = now;
      if (!liveTemp) tempGoal = Math.max(28, Math.min(39, tempGoal + rnd(-1.6, 1.8)));
    }
    tempC += (tempGoal - tempC) * Math.min(1, dt * .8);
    var booOn = !!(window.BooPet && window.BooPet.active());
    fullFor = (pileFrac() > .96 || (current === 'rainy' && water >= WATER_MAX - .5)) && !melting ? fullFor + dt : 0;
    if (current === 'winter' || current === 'spring' || current === 'autumn') {   // Boo clears the pile; with no Boo (or if he is busy for a long time) it melts away by itself, then it piles up again
      if (!meltAt) meltAt = now + MELT_EVERY;
      if (!melting && ((!booOn && now >= meltAt) || fullFor > 60)) melting = true;
      if (melting) {
        var left = 0, i2;
        for (i2 = 0; i2 < hgt.length; i2++) { if (hgt[i2] > 0) { hgt[i2] = Math.max(0, hgt[i2] - (7 + hgt[i2] * .35) * dt); left += hgt[i2]; } }
        for (i2 = rest.length - 1; i2 >= 0; i2--) if (Math.random() < dt * 2.5) rest.splice(i2, 1);
        if (left < .5) { for (i2 = 0; i2 < hgt.length; i2++) hgt[i2] = 0; rest = []; melting = false; meltAt = now + MELT_EVERY; fullFor = 0; }
      }
    }
    if (current === 'rainy') {       // the water rises slowly and steadily; Boo pulls the plug when it tops his surface (if there is no Boo, it drains by itself)
      if (!melting) water = Math.min(WATER_MAX, water + RISE * dt);
      if (!melting && ((!booOn && water >= WATER_MAX * .8) || fullFor > 45)) melting = true;
      if (melting) {
        water = Math.max(0, water - (4 + water * .5) * dt);
        if (water < .3) { water = 0; ripples = []; melting = false; fullFor = 0; }
      }
    }
    moveHelper(dt);
    if (helper) { if (busy) busy.run(dt); else chores(); }
  }

  function moveHelper(dt) {
    if (!helper) return;
    var d = htarget - hx, st = (busy && busy.speed ? busy.speed : 170) * dt;
    if (Math.abs(d) <= st) { hx = htarget; helper.classList.remove('walk'); }
    else { hx += Math.sign(d) * st; helper.classList.add('walk'); helper.classList.toggle('flip', d < 0); }
    helper.style.transform = 'translate3d(' + (hx - 30).toFixed(1) + 'px,0,0)';
  }

  function chores() {
  }
  function buildSnowman() {
    var sx = W * (0.3 + men.length * 0.2) + rnd(-30, 30), m = { x: sx, stage: 0 }, t = 0, arrived = false;
    men.push(m); stats.since = 0; htarget = sx - 50;
    busy = { speed: 200, run: function (dt) {
      if (!arrived) { if (Math.abs(hx - htarget) < 2) { arrived = true; helper.classList.add('work'); } return; }
      t += dt;
      if (t > 1.1) {
        t = 0; m.stage++;
        for (var i = col(sx - 50); i < col(sx + 50); i++) hgt[i] = Math.max(0, hgt[i] - 5);
        var cut = 0; for (var j = rest.length - 1; j >= 0 && cut < 8; j--) if (Math.abs(rest[j].x - sx) < 90) { rest.splice(j, 1); cut++; }
        if (m.stage >= 6) { stats.snowmen++; helper.classList.remove('work'); busy = null; htarget = 70; }
      }
    } };
  }
  function sweepLeaves() {
    var phase = 0, bx = 40; htarget = 40;
    busy = { speed: 200, run: function (dt) {
      if (phase === 0) { if (Math.abs(hx - 40) < 2) { phase = 1; helper.classList.add('work'); } return; }
      if (phase === 1) {
        bx += 150 * dt; hx = htarget = bx; helper.classList.add('walk'); helper.classList.remove('flip');
        helper.style.transform = 'translate3d(' + (hx - 30).toFixed(1) + 'px,0,0)';
        for (var i = 0; i < hgt.length; i++) if (i * COL < bx + 26 && hgt[i] > 0) {
          if (Math.random() < .3 && fly.length < 80) fly.push({ x: i * COL, y: H - hgt[i], vx: rnd(150, 320), vy: -rnd(160, 330), rot: rnd(0, 6), r: rnd(3.5, 6), c: pick(LEAF) });
          hgt[i] = 0;
        }
        for (var j = rest.length - 1; j >= 0; j--) if (rest[j].x < bx + 26) { stats.swept++; rest.splice(j, 1); }
        if (bx > W - 60) { phase = 2; helper.classList.remove('work'); htarget = 70; }
      } else if (Math.abs(hx - 70) < 3) busy = null;
    } };
  }

  function leaf(c, x, y, r, rot, col2, sy) {
    c.save(); c.translate(x, y); c.rotate(rot); if (sy) c.scale(1, sy); c.fillStyle = col2;
    c.beginPath(); c.ellipse(0, 0, r, r * .55, 0, 0, 6.283); c.fill();
    c.strokeStyle = 'rgba(70,30,0,.35)'; c.lineWidth = .8; c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke(); c.restore();
  }
  function bloom(c, x, y, r, rot, col2, sy) {
    c.save(); c.translate(x, y); c.rotate(rot); if (sy) c.scale(1, sy); c.fillStyle = col2;
    for (var k = 0; k < 5; k++) { c.rotate(1.2566); c.beginPath(); c.ellipse(r * .55, 0, r * .55, r * .4, 0, 0, 6.283); c.fill(); }
    c.fillStyle = '#f5b800'; c.beginPath(); c.arc(0, 0, r * .28, 0, 6.283); c.fill(); c.restore();
  }
  function drawSnowman(m) {
    var x = m.x, g = H - 3, s = m.stage, sc = .62; cx.save(); cx.translate(x, g); cx.scale(sc, sc); cx.translate(-x, -g);
    cx.lineWidth = 2; cx.strokeStyle = '#a9bcd6'; cx.fillStyle = '#fff';
    function ball(bx, by, r) { cx.beginPath(); cx.arc(bx, by, r, 0, 6.283); cx.fill(); cx.stroke(); }
    if (s >= 1) ball(x, g - 30, 32); if (s >= 2) ball(x, g - 80, 24); if (s >= 3) ball(x, g - 118, 17);
    if (s >= 4) {
      cx.fillStyle = '#333'; cx.beginPath(); cx.arc(x - 6, g - 122, 2.4, 0, 6.283); cx.arc(x + 6, g - 122, 2.4, 0, 6.283); cx.fill();
      cx.fillStyle = '#ff8a2b'; cx.beginPath(); cx.moveTo(x, g - 117); cx.lineTo(x + 17, g - 114); cx.lineTo(x, g - 111); cx.fill();
      cx.fillStyle = '#333'; for (var b = 0; b < 3; b++) { cx.beginPath(); cx.arc(x, g - 86 + b * 15, 2.4, 0, 6.283); cx.fill(); }
    }
    if (s >= 5) { cx.fillStyle = '#2d2d3a'; cx.fillRect(x - 17, g - 134, 34, 5); cx.fillRect(x - 11, g - 156, 22, 24); cx.fillStyle = '#e5533d'; cx.fillRect(x - 11, g - 138, 22, 5); cx.fillRect(x - 20, g - 102, 40, 8); cx.fillRect(x + 8, g - 102, 8, 24); }
    if (s >= 6) { cx.strokeStyle = '#6b4a2b'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(x - 22, g - 84); cx.lineTo(x - 52, g - 104); cx.moveTo(x + 22, g - 84); cx.lineTo(x + 52, g - 104); cx.stroke(); }
    cx.restore();
  }

  function pileH(i) {   // the pile's height at a column, rounded off at both ends of the strip
    var x = i * COL, e = Math.min(1, Math.max(0, Math.min(x - tg.x0, tg.x1 - x)) / 18);
    return hgt[i] * (.25 + .75 * e) * e;
  }
  var PILE = { winter: ['#ffffff', '#f2f6fc'], spring: ['#ffc6d9', '#f0a2bd'], autumn: ['#d98a2c', '#a85a1a'] };
  function draw(now) {
    cx.clearRect(0, 0, W, H);
    var i, p, c = PILE[current];
    if (current === 'rainy' && water > 0) {
      var top = tg.base - water, wx0 = tg.x0, wx1 = tg.x1; cx.fillStyle = 'rgba(70,140,215,.62)'; cx.beginPath(); cx.moveTo(wx0, tg.base);
      for (var x = wx0; x <= wx1 + 6; x += 6) { var xx = Math.min(x, wx1), edge = Math.min(1, Math.min(xx - wx0, wx1 - xx) / 18); cx.lineTo(xx, top + (1 - edge) * water * .6 + Math.sin(xx / 28 + now / 500) * 1.8 + Math.sin(xx / 13 - now / 380) * .9); }
      cx.lineTo(wx1, tg.base); cx.closePath(); cx.fill();
      cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = 1.2;
      cx.globalAlpha = 1;
    }
    if (current === 'rainy') {
      cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = 1.2; var wt = tg.base - water;
      for (i = 0; i < ripples.length; i++) { var rp = ripples[i]; cx.globalAlpha = Math.max(0, rp.a); cx.beginPath(); cx.ellipse(rp.x, wt + 2, rp.r, rp.r * .28, 0, 0, 6.283); cx.stroke(); }
      cx.globalAlpha = 1;
    }
    if (c) {
      var g = cx.createLinearGradient(0, tg.base - 40, 0, tg.base); g.addColorStop(0, c[0]); g.addColorStop(1, (current === 'winter' && !isDark()) ? '#e3ecf8' : c[1]);
      if (current === 'winter' && !isDark()) { cx.shadowColor = 'rgba(40,70,120,.35)'; cx.shadowBlur = 6; cx.shadowOffsetY = -1; }
      var c0 = col(tg.x0), c1 = col(tg.x1);
      cx.fillStyle = g; cx.beginPath(); cx.moveTo(tg.x0, tg.base);
      for (i = c0; i <= c1; i++) cx.lineTo(Math.max(tg.x0, Math.min(tg.x1, i * COL)), tg.base - pileH(i));
      cx.lineTo(tg.x1, tg.base); cx.closePath(); cx.fill(); cx.shadowBlur = 0; cx.shadowOffsetY = 0;
      if (current === 'winter') { cx.strokeStyle = isDark() ? 'rgba(170,190,220,.7)' : 'rgba(70,110,170,.75)'; cx.lineWidth = isDark() ? 1 : 1.6; cx.beginPath(); for (i = c0; i <= c1; i++) cx.lineTo(Math.max(tg.x0, Math.min(tg.x1, i * COL)), tg.base - pileH(i)); cx.stroke(); }
      for (i = 0; i < rest.length; i++) {
        var r = rest[i], hh = pileH(col(r.x)); if (hh <= 1 || r.snow) continue;
        var y = tg.base - hh * r.k + 1; if (current === 'autumn') leaf(cx, r.x, y, r.r, r.a, r.c); else bloom(cx, r.x, y, r.r, r.a, r.c);
      }
    }
    for (i = 0; i < floor.length; i++) { var fl = floor[i]; if (fl.x >= tg.x0 - 4 && fl.x <= tg.x1 + 4) continue; if (current === 'autumn') leaf(cx, fl.x, fl.y, fl.r, fl.a, fl.c); else bloom(cx, fl.x, fl.y, fl.r, fl.a, fl.c); }
    for (i = 0; i < men.length; i++) drawSnowman(men[i]);
    if (current === 'rainy') {
      for (var layerI = 0; layerI < 2; layerI++) {     // far drops: thin and faint; near drops: longer, thicker, brighter
        cx.strokeStyle = isDark() ? (layerI ? 'rgba(190,225,250,.8)' : 'rgba(170,210,245,.38)') : (layerI ? 'rgba(90,150,215,.9)' : 'rgba(110,165,220,.4)');
        cx.lineWidth = layerI ? 1.7 : 0.9; cx.lineCap = 'round'; cx.beginPath();
        for (i = 0; i < parts.length; i++) { p = parts[i]; if ((p.z > 0.65) !== !!layerI) continue; var lean = (p.vx + wind * 2.2 * p.z) / p.vy; cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.len * lean, p.y - p.len); }
        cx.stroke();
      }
    } else {
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        if (current === 'winter') {
          cx.globalAlpha = .4 + .6 * p.z;
          if (isDark()) { cx.fillStyle = 'rgba(255,255,255,.55)'; cx.shadowColor = 'rgba(80,120,170,.3)'; cx.shadowBlur = 2; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill(); cx.shadowBlur = 0; }
          else { cx.fillStyle = 'rgba(255,255,255,.97)'; cx.strokeStyle = 'rgba(120,160,210,.45)'; cx.lineWidth = .8; cx.shadowColor = 'rgba(90,130,190,.4)'; cx.shadowBlur = 4; cx.beginPath(); cx.arc(p.x, p.y, p.r + .6, 0, 6.283); cx.fill(); cx.stroke(); cx.shadowBlur = 0; }
          cx.globalAlpha = 1;   // light themes: a blue edge so white flakes show
        }
        else if (current === 'spring') bloom(cx, p.x, p.y, p.r, p.rot, p.c, .35 + .65 * Math.abs(Math.cos(p.fl)));
        else if (current === 'autumn') leaf(cx, p.x, p.y, p.r, p.rot, p.c, .2 + .8 * Math.abs(Math.cos(p.fl)));
        else { cx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5)); cx.fillStyle = '#ffd24a'; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill(); cx.globalAlpha = 1; }
      }
    }
    for (i = 0; i < fly.length; i++) { var f = fly[i]; leaf(cx, f.x, f.y, f.r, f.rot, f.c); }
    drawHud(now);
  }

  function drawHud(now) {
    if (now - hudT < 150 || !hud) return; hudT = now;
    var t = '';
    if (current === 'rainy') t = '💧 ' + Math.round(stats.rain * .35) + ' ml collected';
    else if (current === 'winter') t = '❄️ ' + (stats.snow * .1).toFixed(1) + ' cm snow collected';
    else if (current === 'spring') t = '🌸 ' + stats.flowers + ' flowers collected';
    else if (current === 'autumn') t = '🍂 ' + stats.leaves + ' leaves · 🧹 ' + stats.swept + ' swept';
    else if (current === 'summer') {
      var v = useF ? tempC * 9 / 5 + 32 : tempC;
      t = '🌡️ ' + Math.round(v) + '°' + (useF ? 'F' : 'C') + (liveTemp ? ' · live' : ' · tap for live');
    }
    if (hud.textContent !== t) hud.textContent = t;
  }

  function frame(now) {
    if (!cv) return;
    if (document.body.classList.contains('locked')) {      // sign-in screen: no weather; start clean once the dashboard opens
      if (!idle) { resetWorld(); idle = true; layer.style.display = 'none'; }
      lastT = now; raf = requestAnimationFrame(frame); return;
    }
    if (idle) { idle = false; layer.style.display = ''; }
    var left = Math.min(1, (now - lastT) / 1000); lastT = now;
    while (left > 0.0001) { var st = Math.min(.033, left); step(st, now); left -= st; }
    draw(now); raf = requestAnimationFrame(frame);
  }
  window.addEventListener('resize', resize);

  // ---------------------------------------------------------------- umbrellas
  function brolly(front) {
    var canopy = '<path d="M-2 4 Q4 -30 56 -36 Q108 -30 114 4 Q104 -6 92 4 Q80 -6 68 4 Q56 -6 44 4 Q32 -6 20 4 Q8 -6 -2 4 Z" style="fill:var(--bc)" stroke="#2a2140" stroke-width="2.2" stroke-linejoin="round"/>' +
      '<path d="M56 -36 Q36 -16 20 4 M56 -36 Q56 -16 56 4 M56 -36 Q76 -16 92 4" fill="none" stroke="#2a2140" stroke-width="1.3" opacity=".45"/>' +
      '<path d="M18 -14 Q30 -28 50 -33" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>' +
      '<circle cx="56" cy="-38" r="2.6" fill="#2a2140"/>';
    if (!front) {
      return '<svg class="brolly" viewBox="-18 -52 136 160" aria-hidden="true"><g class="brolly-tilt"><g transform="translate(56 0) scale(.7 1) translate(-56 0)">' + canopy + '</g>' +
        '<path d="M56 4 L74 60" stroke="#2a2140" stroke-width="3.4" stroke-linecap="round" fill="none"/></g></svg>';
    }
    // the front bit: a gloved grip and the curved handle, so it looks held rather than stuck on
    return '<svg class="brolly brolly-hand" viewBox="-18 -52 136 160" aria-hidden="true"><g class="brolly-tilt">' +
      '<path d="M73 52 L74 74 Q75 84 66 82" stroke="#2a2140" stroke-width="3.4" stroke-linecap="round" fill="none"/>' +
      '<circle cx="73.4" cy="58" r="6.2" fill="#fff" stroke="#2a2140" stroke-width="2"/></g></svg>';
  }

  function syncBrollies() {
    var rainy = current === 'rainy';
    var flips = document.querySelectorAll('.mascot-lane .walker .flip');
    for (var i = 0; i < flips.length; i++) {
      var f = flips[i], has = f.querySelector('.brolly');
      if (!rainy) { if (has) { var olds = f.querySelectorAll('.brolly'); for (var k = 0; k < olds.length; k++) olds[k].parentNode.removeChild(olds[k]); } continue; }
      if (has) continue;
      var w = f.parentNode;
      f.style.setProperty('--sz', (parseFloat(w.style.width) || 80) + 'px');
      f.insertAdjacentHTML('afterbegin', brolly(false));
      f.insertAdjacentHTML('beforeend', brolly(true));
    }
  }

  function applySeason() {
    var t = document.body.getAttribute('data-theme') || '';
    if (SEASONS[t] && reduced()) document.body.classList.remove('has-pile');
    var name = SEASONS[t] ? t : '';
    document.body.classList.toggle('is-rainy', name === 'rainy');
    if (name === current && (name ? layer : !layer)) { syncBrollies(); return; }
    current = name;
    try { window.dispatchEvent(new CustomEvent('peekaboo-season', { detail: name })); } catch (e) { }
    if (name) buildSeason(name); else clearSeason();
    clearInterval(broTimer);
    syncBrollies();
    if (name === 'rainy') broTimer = setInterval(syncBrollies, 700);   // mascots get rebuilt when you switch them; keep their umbrellas
  }

  // ---------------------------------------------------------------- Spidy's web storm
  var storm = null;
  var NS = 'http://www.w3.org/2000/svg';

  function rayToEdge(ax, ay, ang, W, H) {
    var dx = Math.cos(ang), dy = Math.sin(ang), t = Infinity;
    if (dx > 0) t = Math.min(t, (W - ax) / dx); else if (dx < 0) t = Math.min(t, -ax / dx);
    if (dy > 0) t = Math.min(t, (H - ay) / dy); else if (dy < 0) t = Math.min(t, -ay / dy);
    return t;
  }
  function add(svg, tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    svg.appendChild(e);
    return e;
  }
  function strand(svg, d, delay, dur, cls) {
    var p = add(svg, 'path', { d: d, pathLength: 1, 'class': 'wb ' + (cls || '') });
    p.style.animationDelay = delay + 'ms';
    p.style.animationDuration = dur + 'ms';
    return p;
  }

  function endStorm() {
    if (!storm) return;
    var s = storm; storm = null;
    s.timers.forEach(clearTimeout);
    document.removeEventListener('keydown', s.onKey, true);
    s.root.classList.add('leaving');
    setTimeout(function () {
      if (s.root.parentNode) s.root.parentNode.removeChild(s.root);
      document.body.classList.remove('web-storming');
    }, 1300);
  }

  // Monsoon lightning: a "double strike" (two forked bolts a moment apart, each flickering) drawn on its own canvas
  // inside the weather layer, so it sits behind the sidebar and the notes. Colours are chosen to show on light AND dark themes.
  function startLightning() {
    var lc = document.createElement('canvas'); lc.className = 'rain-bolt'; layer.insertBefore(lc, layer.firstChild.nextSibling);
    var c = lc.getContext('2d'), W = 0, H = 0, bolts = [], t0 = 0, next = performance.now() + 3500;
    function size() { W = lc.width = innerWidth; H = lc.height = innerHeight; }
    size(); window.addEventListener('resize', size);
    function gen(x0, y0, x1, y1, d, o, dp) {
      if (d < 5) { o.push([x0, y0, x1, y1, dp]); return; }
      var mx = (x0 + x1) / 2 + (Math.random() - .5) * d, my = (y0 + y1) / 2 + (Math.random() - .5) * d * .25;
      gen(x0, y0, mx, my, d / 2, o, dp); gen(mx, my, x1, y1, d / 2, o, dp);
      if (dp < 2 && d > 14 && Math.random() < .2) gen(mx, my, mx + (Math.random() - .5) * d * 3.2, my + (y1 - y0) * rnd(.15, .35), d / 2, o, dp + 1);
    }
    function mk(x) { var o = []; gen(x, -10, x + rnd(-H * .08, H * .08), H * rnd(.62, .85), H * .22, o, 0); return o; }
    function inten(s) { if (s < 0) return 0; if (s < .07) return 1; if (s < .12) return .12; if (s < .2) return .85; return Math.max(0, .6 * Math.exp(-(s - .2) * 6)); }
    function strike(now) {
      var a = rnd(W * .08, W * .45), b = a + rnd(W * .25, W * .5);
      bolts = [{ s: mk(a), at: 0 }, { s: mk(Math.min(b, W * .95)), at: .24 }]; t0 = now;
    }
    function frame(now) {
      if (!layer || layer.querySelector('.rain-bolt') !== lc) return;
      if (now > next) { strike(now); next = now + rnd(9000, 16000); }
      c.clearRect(0, 0, W, H);
      var t = (now - t0) / 1000, f = 0;
      bolts.forEach(function (b) { b.v = inten(t - b.at); f = Math.max(f, b.v); });
      if (f > .02) {
        c.fillStyle = 'rgba(120,140,255,' + (f * .16).toFixed(3) + ')'; c.fillRect(0, 0, W, H);        // sky flash (a cool tint, shows on a white page too)
        c.lineCap = 'round'; c.lineJoin = 'round';
        bolts.forEach(function (b) {
          if (b.v <= .02) return;
          b.s.forEach(function (g) {
            var w = g[4] === 0 ? 3.4 : g[4] === 1 ? 2 : 1.2;
            c.strokeStyle = 'rgba(70,80,215,' + (b.v * .22).toFixed(3) + ')'; c.lineWidth = w * 6; c.beginPath(); c.moveTo(g[0], g[1]); c.lineTo(g[2], g[3]); c.stroke();
            c.strokeStyle = 'rgba(105,120,245,' + (b.v * .75).toFixed(3) + ')'; c.lineWidth = w * 2.3; c.beginPath(); c.moveTo(g[0], g[1]); c.lineTo(g[2], g[3]); c.stroke();
            c.strokeStyle = 'rgba(255,255,255,' + Math.min(1, b.v * 1.2).toFixed(3) + ')'; c.lineWidth = w * .8; c.beginPath(); c.moveTo(g[0], g[1]); c.lineTo(g[2], g[3]); c.stroke();
          });
        });
      }
      lraf = requestAnimationFrame(frame);
    }
    lraf = requestAnimationFrame(frame);
    window.__strike = function () { strike(performance.now()); };
  }
  function webStorm(ms) {
    ms = ms || 3000;                                             // how long the whole show lasts
    var K = Math.min(1, ms / 9000);                              // short shows play everything faster
    if (storm || !window.Cast || !window.Cast.build || !window.Cast.build.spidy) return false;
    var calm = reduced();
    var W = window.innerWidth, H = window.innerHeight;
    var sz = Math.round(Math.max(96, Math.min(150, Math.min(W, H) * 0.2)));
    var ax = Math.round(W * (0.42 + Math.random() * 0.16));      // where he hangs from
    var L = Math.round(H * 0.34);                                 // thread length
    var ay = L + sz * 0.5;                                        // roughly his hands, where the web leaves

    var root = document.createElement('div');
    root.className = 'web-fx' + (calm ? ' fx-calm' : '');
    root.setAttribute('aria-hidden', 'true');
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'web-svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('preserveAspectRatio', 'none');
    root.appendChild(svg);

    var DELAY0 = 900;                                            // after he has dropped in
    var N = 18, rays = [], i;
    for (i = 0; i < N; i++) {
      var ang = (i / N) * Math.PI * 2 + rnd(-0.07, 0.07);
      var len = rayToEdge(ax, ay, ang, W, H);
      rays.push({ ang: ang, len: len, ex: ax + Math.cos(ang) * len, ey: ay + Math.sin(ang) * len });
    }
    // 1. the long radial strands shoot out first
    rays.forEach(function (r, idx) {
      var d = 'M' + ax + ' ' + ay + ' L' + r.ex.toFixed(1) + ' ' + r.ey.toFixed(1);
      strand(svg, d, DELAY0 + idx * 55, 520, 'wb-ray');
      var blob = add(svg, 'circle', { cx: r.ex.toFixed(1), cy: r.ey.toFixed(1), r: 5, 'class': 'wb-splat' });
      blob.style.animationDelay = (DELAY0 + idx * 55 + 460) + 'ms';
    });
    // 2. concentric sagging rings, like a real orb web
    var F = [0.1, 0.19, 0.3, 0.43, 0.58, 0.76, 0.96], base = DELAY0 + N * 55 + 150;
    F.forEach(function (f, ring) {
      var d = '';
      for (var j = 0; j < N; j++) {
        var a = rays[j], b = rays[(j + 1) % N];
        var p1x = ax + (a.ex - ax) * f, p1y = ay + (a.ey - ay) * f;
        var p2x = ax + (b.ex - ax) * f, p2y = ay + (b.ey - ay) * f;
        var cx = (p1x + p2x) / 2 + (ax - (p1x + p2x) / 2) * 0.16, cy = (p1y + p2y) / 2 + (ay - (p1y + p2y) / 2) * 0.16;
        d += (j ? ' M' : 'M') + p1x.toFixed(1) + ' ' + p1y.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + p2x.toFixed(1) + ' ' + p2y.toFixed(1);
      }
      strand(svg, d, base + ring * 170, 650, 'wb-ring');
    });
    // 3. little corner webs, and a few loose strands across the middle
    var cornerAt = base + F.length * 170 + 100;
    [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]].forEach(function (c, ci) {
      var R = Math.min(W, H) * 0.26, d = '';
      for (var k = 0; k <= 4; k++) { var aa = (k / 4) * Math.PI / 2; d += 'M' + c[0] + ' ' + c[1] + ' L' + (c[0] + c[2] * Math.cos(aa) * R).toFixed(1) + ' ' + (c[1] + c[3] * Math.sin(aa) * R).toFixed(1) + ' '; }
      for (var q = 1; q <= 4; q++) {
        var rr = R * q / 4;
        for (var k2 = 0; k2 < 4; k2++) {
          var a1 = (k2 / 4) * Math.PI / 2, a2 = ((k2 + 1) / 4) * Math.PI / 2;
          var x1 = c[0] + c[2] * Math.cos(a1) * rr, y1 = c[1] + c[3] * Math.sin(a1) * rr, x2 = c[0] + c[2] * Math.cos(a2) * rr, y2 = c[1] + c[3] * Math.sin(a2) * rr;
          d += 'M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' Q' + ((x1 + x2) / 2 + (c[0] - (x1 + x2) / 2) * 0.2).toFixed(1) + ' ' + ((y1 + y2) / 2 + (c[1] - (y1 + y2) / 2) * 0.2).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + ' ';
        }
      }
      strand(svg, d, cornerAt + ci * 140, 700, 'wb-corner');
    });
    for (i = 0; i < 5; i++) {
      var y0 = rnd(0.08, 0.92) * H, y1 = rnd(0.08, 0.92) * H;
      strand(svg, 'M-10 ' + y0.toFixed(1) + ' Q' + (W / 2).toFixed(1) + ' ' + ((y0 + y1) / 2 + rnd(30, 90)).toFixed(1) + ' ' + (W + 10) + ' ' + y1.toFixed(1), cornerAt + i * 110, 800, 'wb-ring');
    }

    // Spidy himself: a long thread from the top of the screen, hanging upside down and swaying
    var swing = document.createElement('div');
    swing.className = 'web-swing';
    swing.style.left = ax + 'px';
    var drop = document.createElement('div');
    drop.className = 'web-drop';
    drop.style.setProperty('--drop', -(L + sz * 1.4) + 'px');
    var thread = document.createElement('div');
    thread.className = 'web-thread';
    thread.style.height = (L + 400) + 'px';
    var fig = document.createElement('div');
    fig.className = 'cast hang-loop web-spidy';
    fig.style.cssText = 'width:' + sz + 'px;height:' + (sz * 1.2) + 'px;left:' + (-sz / 2) + 'px;top:' + (L - sz * 0.12) + 'px';
    fig.innerHTML = window.Cast.build.spidy();
    fig.title = 'Click to climb back up';
    fig.addEventListener('click', endStorm);
    drop.appendChild(thread);
    drop.appendChild(fig);
    swing.appendChild(drop);
    root.appendChild(swing);

    var say = document.createElement('div');
    say.className = 'web-say';
    say.textContent = 'THWIP!';
    say.style.left = Math.min(W - 150, ax + sz * 0.45) + 'px';
    say.style.top = Math.max(10, ay - sz * 0.9) + 'px';
    root.appendChild(say);

    if (K < 1) {
      var timed = root.querySelectorAll('.wb, .wb-splat');
      for (i = 0; i < timed.length; i++) {
        timed[i].style.animationDelay = (parseFloat(timed[i].style.animationDelay) * K) + 'ms';
        if (timed[i].style.animationDuration) timed[i].style.animationDuration = (parseFloat(timed[i].style.animationDuration) * K) + 'ms';
      }
      drop.style.animationDuration = (0.95 * Math.max(K, 0.35)) + 's';
      say.style.animationDelay = (0.8 * K) + 's';
      root.style.transitionDuration = '0.6s';
      swing.style.animationDelay = '0.3s';
    }
    document.body.classList.add('web-storming');
    document.body.appendChild(root);

    var s = { root: root, timers: [], onKey: function (e) { if (e.key === 'Escape') endStorm(); } };
    document.addEventListener('keydown', s.onKey, true);
    storm = s;
    s.timers.push(setTimeout(endStorm, calm ? Math.min(ms, 2500) : Math.max(ms - 600, 1500)));    // he hangs around for a while, then climbs back up
    if (window.Mascot && window.Mascot.react) { try { window.Mascot.react('theme'); } catch (e) {} }
    return true;
  }

  // ---------------------------------------------------------------- start
  function init() {
    new MutationObserver(applySeason).observe(document.body, { attributes: true, attributeFilter: ['data-theme', 'class'] });
    applySeason();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  // Boo's cleaning: he walks along the strip with his tool and calls clean(x) with the front of the tool; the pile behind it is thrown away.
  var swept = null;
  function clean(x) {
    if (!CAP[current]) return;
    if (swept === null) swept = tg.x0;
    var a = col(swept), b = col(Math.min(x, tg.x1 + 40)), i, kind = current === 'winter' ? '#ffffff' : current === 'spring' ? pick(PETAL) : pick(LEAF);
    for (i = a; i <= b && i < hgt.length; i++) {
      if (hgt[i] > 1 && fly.length < 140 && Math.random() < .6) fly.push({ x: i * COL, y: tg.base - hgt[i], vx: rnd(120, 280), vy: -rnd(140, 320), rot: rnd(0, 6), r: current === 'winter' ? rnd(2, 3.4) : rnd(3, 5.5), c: current === 'winter' ? '#ffffff' : pick(current === 'spring' ? PETAL : LEAF) });
      hgt[i] = Math.max(0, hgt[i] - 60);
    }
    var cutX = Math.min(x, tg.x1 + 40);
    rest = rest.filter(function (r) { if (r.x <= cutX) { stats.swept++; return false; } return true; });
    if (cutX > swept) swept = cutX;
  }
  // Broom sweeping (spring + autumn): the stroke moves what is under the bristles a little ahead, where it joins the heap in front.
  function sweepAt(x0, x1) {
    if (!CAP[current]) return;
    var a = col(Math.max(x0, tg.x0)), b = col(Math.min(x1, tg.x1)), i, m, n;
    for (i = a; i <= b && i < hgt.length; i++) {
      if (hgt[i] > .6) {
        n = Math.min(3, 1 + ((hgt[i] / 12) | 0));
        for (m = 0; m < n && fly.length < 260; m++) fly.push({ x: i * COL, y: tg.base - hgt[i] * rnd(.2, 1), vx: rnd(60, 150), vy: -rnd(110, 230), rot: rnd(0, 6), vr: rnd(-8, 8), r: current === 'autumn' ? rnd(3.6, 6.2) : rnd(2.6, 4.2), c: pick(current === 'spring' ? PETAL : LEAF), back: true });
        hgt[i] = Math.max(0, hgt[i] - 14);
      }
    }
    rest = rest.filter(function (r) { return !(r.x >= x0 - 30 && r.x <= x1 + 4 && Math.random() < .5); });
  }
  // The last big sweep throws whatever is left off the end of the strip.
  function flick() {
    if (!CAP[current]) return;
    var i, m, n;
    for (i = 0; i < hgt.length; i++) if (hgt[i] > .5) {
      n = Math.min(4, 1 + ((hgt[i] / 10) | 0));
      for (m = 0; m < n && fly.length < 320; m++) fly.push({ x: i * COL, y: tg.base - hgt[i] * rnd(.2, 1), vx: rnd(200, 420), vy: -rnd(200, 420), rot: rnd(0, 6), vr: rnd(-8, 8), r: current === 'autumn' ? rnd(3.6, 6.2) : rnd(2.6, 4.2), c: pick(current === 'spring' ? PETAL : LEAF) });
      hgt[i] = 0;
    }
    rest = []; swept = null; melting = false; meltAt = performance.now() + MELT_EVERY; fullFor = 0;
  }
  function cleanDone() { swept = null; for (var i = 0; i < hgt.length; i++) hgt[i] = 0; rest = []; melting = false; meltAt = performance.now() + MELT_EVERY; fullFor = 0; stats.since = 0; }
  window.Weather = { sweepAt: sweepAt, flick: flick, clean: clean, cleanDone: cleanDone, pile: pileFrac, target: function () { return { x0: tg.x0, x1: tg.x1, base: tg.base }; }, waterMax: function () { return WATER_MAX; }, webStorm: webStorm, endStorm: endStorm, season: function () { return current; }, temp: function () { return tempC; }, water: function () { return water; }, drain: function () { if (current === 'rainy') melting = true; }, stats: function () { return { stats: stats, water: water, rest: rest.length, busy: !!busy }; } };
})();

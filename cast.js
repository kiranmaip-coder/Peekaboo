/* Cast: the cute, round-faced mascot set. Every character is an original drawing in a chibi style (big head, huge shiny eyes, blush).
   Same hooks as mascot.js (m-fig, m-eye, m-pupil, m-mouth mo-n / mo-big, m-cheek, m-arm, m-tail, m-leg), so they walk and react like the rest.
   window.Cast = { build: {id: fn}, list: [{id, name, about, hello}] } */
(function () {
  'use strict';

  function eye(x, y, r, cls) {
    return '<g class="m-eye" style="transform-origin:' + x + 'px ' + y + 'px"><g class="m-pupil' + (cls ? ' ' + cls : '') + '">' +
      '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#2a2140"/>' +
      '<circle cx="' + (x + r * 0.32) + '" cy="' + (y - r * 0.34) + '" r="' + (r * 0.36) + '" fill="#fff"/>' +
      '<circle cx="' + (x - r * 0.36) + '" cy="' + (y + r * 0.4) + '" r="' + (r * 0.17) + '" fill="#fff"/></g></g>';
  }
  function eyes(lx, rx, y, r) { return '<g class="m-eyes">' + eye(lx, y, r) + eye(rx, y, r) + '</g>'; }
  function blush(x, y, rx) {
    return '<ellipse class="m-cheek" cx="' + x + '" cy="' + y + '" rx="' + (rx || 5.5) + '" ry="' + ((rx || 5.5) * 0.62) + '" fill="#ff8fb1" opacity=".7"/>';
  }
  // happy "w" mouth (cats, mice) and a round smile; the open one shows when the mascot is delighted
  function wMouth(x, y, col) {
    return '<path class="m-mouth mo-n" d="M' + (x - 6) + ' ' + y + ' Q' + (x - 3) + ' ' + (y + 5) + ' ' + x + ' ' + y + ' Q' + (x + 3) + ' ' + (y + 5) + ' ' + (x + 6) + ' ' + y + '" fill="none" stroke="' + (col || '#4a2b2b') + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g class="m-mouth mo-big"><path d="M' + (x - 7) + ' ' + (y - 1) + ' Q' + x + ' ' + (y + 15) + ' ' + (x + 7) + ' ' + (y - 1) + ' Z" fill="#4a2b2b"/><ellipse cx="' + x + '" cy="' + (y + 7) + '" rx="3.6" ry="2.4" fill="#ff8fa3"/></g>';
  }
  function smile(x, y, w, col) {
    return '<path class="m-mouth mo-n" d="M' + (x - w) + ' ' + y + ' Q' + x + ' ' + (y + w * 1.1) + ' ' + (x + w) + ' ' + y + '" fill="none" stroke="' + (col || '#3a2a3a') + '" stroke-width="2.3" stroke-linecap="round"/>' +
      '<g class="m-mouth mo-big"><path d="M' + (x - w - 1) + ' ' + (y - 1) + ' Q' + x + ' ' + (y + w * 2.4) + ' ' + (x + w + 1) + ' ' + (y - 1) + ' Z" fill="' + (col || '#3a2a3a') + '"/><ellipse cx="' + x + '" cy="' + (y + w * 0.95) + '" rx="' + (w * 0.5) + '" ry="' + (w * 0.32) + '" fill="#ff8fa3"/></g>';
  }
  function whisk(cx, cy, col) {
    return '<g stroke="' + (col || '#6b4a3a') + '" stroke-width="1.3" stroke-linecap="round" opacity=".6"><path d="M' + (cx - 12) + ' ' + cy + ' L' + (cx - 26) + ' ' + (cy - 3) + ' M' + (cx - 12) + ' ' + (cy + 3) + ' L' + (cx - 26) + ' ' + (cy + 5) + '"/><path d="M' + (cx + 12) + ' ' + cy + ' L' + (cx + 26) + ' ' + (cy - 3) + ' M' + (cx + 12) + ' ' + (cy + 3) + ' L' + (cx + 26) + ' ' + (cy + 5) + '"/></g>';
  }
  function wrap(name, inner, vb) {
    return '<svg viewBox="' + (vb || '0 0 100 120') + '" class="m-svg m-' + name + '" aria-hidden="true"><g class="m-fig">' + inner + '</g></svg>';
  }
  function shadow() { return '<ellipse class="m-shadow" cx="50" cy="116" rx="24" ry="3.4" fill="#000" opacity=".12"/>'; }

  // ---- Marmalade: a ginger cat who tiptoes after a mouse (and always loses).
  function tom() {
    var O = '#ffb35c', D = '#f08a2a', C = '#fff3df';
    return wrap('tom',
      shadow() +
      '<path class="m-tail" style="transform-origin:66px 100px" d="M66 102 C98 104 98 70 82 64" fill="none" stroke="' + D + '" stroke-width="9" stroke-linecap="round"/>' +
      '<g class="m-leg l1"><rect x="35" y="98" width="13" height="16" rx="6.5" fill="' + D + '"/><ellipse cx="41.5" cy="114" rx="9" ry="4.2" fill="' + C + '"/></g>' +
      '<g class="m-leg l2"><rect x="52" y="98" width="13" height="16" rx="6.5" fill="' + D + '"/><ellipse cx="58.5" cy="114" rx="9" ry="4.2" fill="' + C + '"/></g>' +
      '<ellipse cx="50" cy="92" rx="19" ry="18" fill="' + O + '"/><ellipse cx="50" cy="96" rx="11" ry="12" fill="' + C + '"/>' +
      '<path d="M40 82 Q50 88 60 82" fill="none" stroke="' + D + '" stroke-width="2.4" stroke-linecap="round"/>' +
      '<g class="m-arm m-armL" style="transform-origin:34px 86px"><ellipse cx="30" cy="94" rx="5.5" ry="8" fill="' + O + '" transform="rotate(14 30 94)"/><circle cx="28.5" cy="100" r="4.2" fill="' + C + '"/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:66px 86px"><ellipse cx="70" cy="94" rx="5.5" ry="8" fill="' + O + '" transform="rotate(-14 70 94)"/><circle cx="71.5" cy="100" r="4.2" fill="' + C + '"/></g>' +
      '<path d="M19 36 L15 7 L41 23 Z" fill="' + O + '"/><path d="M81 36 L85 7 L59 23 Z" fill="' + O + '"/><path d="M22 28 L21 14 L33 22 Z" fill="#ffb7c6"/><path d="M78 28 L79 14 L67 22 Z" fill="#ffb7c6"/>' +
      '<ellipse cx="50" cy="48" rx="35" ry="31" fill="' + O + '"/>' +
      '<path d="M50 18 V27 M40 20 L42 28 M60 20 L58 28" stroke="' + D + '" stroke-width="3.2" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="50" cy="60" rx="17" ry="11" fill="' + C + '"/>' +
      eyes(37, 63, 47, 9.4) +
      '<path d="M46 54 h8 l-4 4.4 Z" fill="#ff8fa3"/>' +
      wMouth(50, 61) + whisk(50, 56) +
      blush(25, 57, 6) + blush(75, 57, 6) +
      '<path d="M41 76 L50 81 L41 86 Z M59 76 L50 81 L59 86 Z" fill="#35b3a7"/><circle cx="50" cy="81" r="3.4" fill="#238c82"/>' +
      '<g class="m-prop prop-yarn"><g class="yarn"><circle cx="88" cy="106" r="11" fill="#ff6f7d"/><path d="M79 103 Q88 96 97 103 M78 109 Q88 102 98 109 M81 114 Q88 108 95 114" stroke="#d8505f" fill="none" stroke-width="1.4"/></g><path d="M68 100 Q74 114 78 108" stroke="#ff6f7d" fill="none" stroke-width="2" stroke-linecap="round"/></g>' +
      '<g class="m-prop prop-zzz" font-family="sans-serif" font-weight="800" fill="#c9701d"><text class="z z1" x="76" y="14" font-size="18">z</text><text class="z z2" x="86" y="2" font-size="24">Z</text></g>');
  }

  // ---- Nibbles: a tiny prankster mouse. Thumbs his nose at the cat, hoards cheese.
  function jerry() {
    var B = '#c9bde8', L = '#f6f0ff', P = '#ffb7cf';
    return wrap('jerry',
      shadow() +
      '<path class="m-tail" style="transform-origin:62px 104px" d="M62 106 C90 110 96 92 84 82 C80 78 86 74 90 77" fill="none" stroke="#f0b5c8" stroke-width="3.2" stroke-linecap="round"/>' +
      '<g class="m-leg l1"><rect x="38" y="101" width="10" height="12" rx="5" fill="#a99bd6"/><ellipse cx="43" cy="113" rx="7.5" ry="3.6" fill="' + L + '"/></g>' +
      '<g class="m-leg l2"><rect x="52" y="101" width="10" height="12" rx="5" fill="#a99bd6"/><ellipse cx="57" cy="113" rx="7.5" ry="3.6" fill="' + L + '"/></g>' +
      '<ellipse cx="50" cy="94" rx="15" ry="15" fill="' + B + '"/><ellipse cx="50" cy="98" rx="9" ry="10" fill="' + L + '"/>' +
      '<g class="m-arm m-armL" style="transform-origin:37px 88px"><ellipse cx="33" cy="95" rx="4.6" ry="7" fill="' + B + '" transform="rotate(16 33 95)"/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:63px 88px"><ellipse cx="67" cy="95" rx="4.6" ry="7" fill="' + B + '" transform="rotate(-16 67 95)"/></g>' +
      '<circle cx="22" cy="31" r="18" fill="' + B + '"/><circle cx="22" cy="31" r="12" fill="' + P + '"/><circle cx="78" cy="31" r="18" fill="' + B + '"/><circle cx="78" cy="31" r="12" fill="' + P + '"/>' +
      '<ellipse cx="50" cy="55" rx="28" ry="25" fill="' + B + '"/><ellipse cx="50" cy="63" rx="15" ry="11" fill="' + L + '"/>' +
      eyes(38, 62, 52, 9) +
      '<ellipse cx="50" cy="58.5" rx="4.2" ry="3.2" fill="#ff7fa6"/>' +
      '<path class="m-mouth mo-n" d="M42 65 Q50 73 58 65" fill="none" stroke="#5b3f7a" stroke-width="2.2" stroke-linecap="round"/>' +
      '<g class="m-mouth mo-big"><path d="M41 64 Q50 80 59 64 Z" fill="#5b3f7a"/><ellipse cx="50" cy="71" rx="4" ry="2.6" fill="#ff8fa3"/></g>' +
      '<rect x="46.6" y="66" width="3.2" height="4.4" rx="1" fill="#fff" stroke="#d6cbe8" stroke-width=".6"/><rect x="50.4" y="66" width="3.2" height="4.4" rx="1" fill="#fff" stroke="#d6cbe8" stroke-width=".6"/>' +
      whisk(50, 62, '#7a63a8') + blush(29, 62, 5.4) + blush(71, 62, 5.4) +
      '<path d="M36 79 Q50 87 64 79 L62 85 Q50 93 38 85 Z" fill="#59c27a"/>' +
      '<g class="m-prop prop-cheese"><g class="chz"><path d="M12 80 L42 71 L42 92 L12 92 Z" fill="#ffd95a" stroke="#e0a800" stroke-width="1.6" stroke-linejoin="round"/><circle cx="22" cy="83" r="2.8" fill="#f0b800"/><circle cx="33" cy="78" r="2.2" fill="#f0b800"/><circle cx="31" cy="86" r="2" fill="#f0b800"/></g></g>');
  }

  // ---- Oswald: a blue octopus in a bowler hat, who tips it politely and juggles.
  function oswald() {
    var B = '#6ec6f0', D = '#48a8dc';
    var tens = '';
    for (var i = 0; i < 4; i++) {
      var x = 30 + i * 13.3, w = i % 2 ? 7 : -7;
      tens += '<g class="m-ten" style="--i:' + i + ';transform-origin:' + x + 'px 84px"><path d="M' + x + ' 84 C' + (x + w) + ' 96 ' + (x - w) + ' 104 ' + (x + (i - 1.5) * 4) + ' 114" fill="none" stroke="' + (i % 3 === 0 ? D : B) + '" stroke-width="11" stroke-linecap="round"/><circle cx="' + (x + w * 0.2) + '" cy="98" r="1.8" fill="#fff" opacity=".6"/></g>';
    }
    return wrap('oswald',
      shadow() + tens +
      '<g class="m-arm m-armL" style="transform-origin:24px 66px"><path d="M24 66 C10 66 6 52 10 44" fill="none" stroke="' + B + '" stroke-width="9" stroke-linecap="round"/><circle cx="10" cy="42" r="5.6" fill="' + B + '"/></g>' +
      '<ellipse cx="50" cy="60" rx="34" ry="33" fill="' + B + '"/>' +
      '<ellipse cx="36" cy="42" rx="10" ry="5" fill="#fff" opacity=".35" transform="rotate(-25 36 42)"/>' +
      '<circle cx="38" cy="82" r="1.4" fill="' + D + '"/><circle cx="62" cy="82" r="1.4" fill="' + D + '"/>' +
      eyes(37, 63, 60, 10) +
      '<path class="m-mouth mo-n" d="M42 74 Q50 83 58 74" fill="none" stroke="#24506b" stroke-width="2.6" stroke-linecap="round"/>' +
      '<g class="m-mouth mo-big"><path d="M40 73 Q50 92 60 73 Z" fill="#24506b"/><ellipse cx="50" cy="82" rx="5" ry="3" fill="#ff8fa3"/></g>' +
      blush(24, 72, 6) + blush(76, 72, 6) +
      '<g class="m-arm m-armR" style="transform-origin:76px 66px"><path d="M76 66 C90 66 94 52 90 44" fill="none" stroke="' + B + '" stroke-width="9" stroke-linecap="round"/><circle cx="90" cy="42" r="5.6" fill="' + B + '"/></g>' +
      '<g class="m-hat" style="transform-origin:50px 30px"><path d="M30 31 C30 8 70 8 70 31 Z" fill="#33334a"/><ellipse cx="50" cy="31" rx="25" ry="5.6" fill="#232336"/><rect x="31" y="22" width="38" height="6" fill="#e5484d"/><ellipse cx="40" cy="16" rx="5" ry="2.4" fill="#fff" opacity=".25" transform="rotate(-20 40 16)"/></g>' +
      '<g class="m-prop prop-juggle"><circle class="jb jb1" cx="50" cy="-8" r="6" fill="#ef4f4f"/><circle class="jb jb2" cx="50" cy="-8" r="6" fill="#ffd23f"/><circle class="jb jb3" cx="50" cy="-8" r="6" fill="#3fbf6a"/></g>');
  }

  // ---- Dobo: a round blue robot cat with a bell and a magic belly pocket.
  function dobo() {
    var Bl = '#39a7ea', Bd = '#1f86c8', W = '#fff';
    return wrap('dobo',
      shadow() +
      '<g class="m-tail" style="transform-origin:68px 100px"><path d="M66 100 C78 102 80 108 76 108" fill="none" stroke="' + Bd + '" stroke-width="3" stroke-linecap="round"/><circle cx="77" cy="105" r="5.2" fill="#ff5a5f"/></g>' +
      '<g class="m-leg l1"><ellipse cx="38" cy="111" rx="12" ry="6.4" fill="' + W + '"/></g><g class="m-leg l2"><ellipse cx="62" cy="111" rx="12" ry="6.4" fill="' + W + '"/></g>' +
      '<ellipse cx="50" cy="94" rx="22" ry="19" fill="' + Bl + '"/><ellipse cx="50" cy="97" rx="16" ry="15" fill="' + W + '"/>' +
      '<path d="M37 97 Q50 113 63 97 Z" fill="#f4fbff" stroke="#8fcdf0" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<g class="m-prop p-idea" style="transform-origin:50px 98px"><path d="M50 84 l3.4 7 7.4 1 -5.4 5.2 1.4 7.4 -6.8 -3.6 -6.8 3.6 1.4 -7.4 -5.4 -5.2 7.4 -1 Z" fill="#ffd23f" stroke="#f0a800" stroke-width="1.4" stroke-linejoin="round"/></g>' +
      '<g class="m-arm m-armL" style="transform-origin:30px 86px"><ellipse cx="25" cy="92" rx="6" ry="8" fill="' + Bl + '" transform="rotate(20 25 92)"/><circle cx="23.5" cy="99" r="5.4" fill="' + W + '"/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:70px 86px"><ellipse cx="75" cy="92" rx="6" ry="8" fill="' + Bl + '" transform="rotate(-20 75 92)"/><circle cx="76.5" cy="99" r="5.4" fill="' + W + '"/></g>' +
      '<path d="M32 79 Q50 88 68 79" fill="none" stroke="#e8383d" stroke-width="5.4" stroke-linecap="round"/>' +
      '<circle cx="50" cy="85" r="5.6" fill="#ffd23f" stroke="#e0a800" stroke-width="1.4"/><path d="M45 85 h10" stroke="#e0a800" stroke-width="1.4"/><circle cx="50" cy="88" r="1.5" fill="#b07a00"/>' +
      '<circle cx="50" cy="46" r="36" fill="' + Bl + '"/>' +
      '<ellipse cx="50" cy="54" rx="29" ry="25" fill="' + W + '"/>' +
      '<ellipse cx="36" cy="22" rx="9" ry="4" fill="#fff" opacity=".4" transform="rotate(-25 36 22)"/>' +
      '<g class="m-eyes"><g class="m-eye" style="transform-origin:40px 37px"><ellipse cx="40" cy="37" rx="9.6" ry="11.4" fill="#fff" stroke="#2a2140" stroke-width="2"/><g class="m-pupil"><circle cx="42.4" cy="38" r="5.2" fill="#2a2140"/><circle cx="44" cy="35.6" r="1.9" fill="#fff"/></g></g>' +
      '<g class="m-eye" style="transform-origin:60px 37px"><ellipse cx="60" cy="37" rx="9.6" ry="11.4" fill="#fff" stroke="#2a2140" stroke-width="2"/><g class="m-pupil"><circle cx="57.6" cy="38" r="5.2" fill="#2a2140"/><circle cx="59.2" cy="35.6" r="1.9" fill="#fff"/></g></g></g>' +
      '<circle cx="50" cy="49" r="5.4" fill="#ff4d5e"/><circle cx="48.2" cy="47.2" r="1.6" fill="#fff" opacity=".8"/>' +
      '<path d="M50 54 V62" stroke="#2a2140" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path class="m-mouth mo-n" d="M33 59 Q50 76 67 59" fill="none" stroke="#2a2140" stroke-width="2.2" stroke-linecap="round"/>' +
      '<g class="m-mouth mo-big"><path d="M33 58 Q50 84 67 58 Z" fill="#2a2140"/><ellipse cx="50" cy="69" rx="8" ry="4.6" fill="#ff8fa3"/></g>' +
      '<g stroke="#2a2140" stroke-width="1.5" stroke-linecap="round" opacity=".8"><path d="M25 50 L12 47 M25 55 L11 56 M26 60 L14 65"/><path d="M75 50 L88 47 M75 55 L89 56 M74 60 L86 65"/></g>' +
      blush(27, 60, 5) + blush(73, 60, 5));
  }

  // ---- Mochi: a sleepy, snack-loving panda.
  function mochi() {
    var K = '#2b2838', W = '#ffffff';
    return wrap('mochi',
      shadow() +
      '<g class="m-leg l1"><ellipse cx="38" cy="110" rx="11" ry="8" fill="' + K + '"/></g><g class="m-leg l2"><ellipse cx="62" cy="110" rx="11" ry="8" fill="' + K + '"/></g>' +
      '<ellipse cx="50" cy="92" rx="24" ry="21" fill="' + W + '" stroke="#e6e3ef" stroke-width="1.4"/>' +
      '<ellipse cx="50" cy="96" rx="14" ry="12" fill="#f4f1fb"/>' +
      '<g class="m-arm m-armL" style="transform-origin:30px 82px"><ellipse cx="27" cy="92" rx="8" ry="11" fill="' + K + '" transform="rotate(18 27 92)"/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:70px 82px"><ellipse cx="73" cy="92" rx="8" ry="11" fill="' + K + '" transform="rotate(-18 73 92)"/>' +
      '<g class="m-prop p-bamboo"><rect x="72" y="62" width="6" height="40" rx="3" fill="#7fcf6a" stroke="#4fa23e" stroke-width="1.4"/><path d="M72 76 h6 M72 90 h6" stroke="#4fa23e" stroke-width="1.6"/><path d="M78 70 q12 -4 14 -12 q-10 0 -14 12" fill="#8fe07a"/></g></g>' +
      '<circle cx="22" cy="22" r="13" fill="' + K + '"/><circle cx="78" cy="22" r="13" fill="' + K + '"/><circle cx="22" cy="22" r="6" fill="#5a5470"/><circle cx="78" cy="22" r="6" fill="#5a5470"/>' +
      '<ellipse cx="50" cy="52" rx="36" ry="31" fill="' + W + '" stroke="#e6e3ef" stroke-width="1.4"/>' +
      '<ellipse cx="34" cy="53" rx="10" ry="12.6" fill="' + K + '" transform="rotate(18 34 53)"/><ellipse cx="66" cy="53" rx="10" ry="12.6" fill="' + K + '" transform="rotate(-18 66 53)"/>' +
      '<g class="m-eyes"><g class="m-eye" style="transform-origin:35px 52px"><circle cx="35" cy="52" r="6.2" fill="#fff"/><g class="m-pupil"><circle cx="35.8" cy="52.6" r="4" fill="#2a2140"/><circle cx="37.2" cy="51" r="1.5" fill="#fff"/></g></g><g class="m-eye" style="transform-origin:65px 52px"><circle cx="65" cy="52" r="6.2" fill="#fff"/><g class="m-pupil"><circle cx="64.2" cy="52.6" r="4" fill="#2a2140"/><circle cx="65.6" cy="51" r="1.5" fill="#fff"/></g></g></g>' +
      '<ellipse cx="50" cy="61" rx="5" ry="3.6" fill="' + K + '"/><ellipse cx="48.6" cy="60" rx="1.5" ry="1" fill="#fff" opacity=".5"/>' +
      '<path class="m-mouth mo-n" d="M43 67 Q46.5 72 50 67 Q53.5 72 57 67" fill="none" stroke="' + K + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g class="m-mouth mo-big"><path d="M43 66 Q50 82 57 66 Z" fill="' + K + '"/><ellipse cx="50" cy="73" rx="3.8" ry="2.4" fill="#ff8fa3"/></g>' +
      blush(23, 64, 6) + blush(77, 64, 6));
  }

  // ---- Bun: a fluffy bunny with ears that have a mind of their own.
  function bun() {
    var W = '#fff5f8', P = '#ffc2d4', S = '#f0d4de';
    return wrap('bun',
      shadow() +
      '<circle cx="72" cy="104" r="7" fill="#fff" stroke="' + S + '" stroke-width="1.4"/>' +
      '<g class="m-leg l1"><ellipse cx="38" cy="111" rx="11" ry="6.4" fill="' + W + '" stroke="' + S + '" stroke-width="1.4"/></g><g class="m-leg l2"><ellipse cx="62" cy="111" rx="11" ry="6.4" fill="' + W + '" stroke="' + S + '" stroke-width="1.4"/></g>' +
      '<ellipse cx="50" cy="95" rx="20" ry="18" fill="' + W + '" stroke="' + S + '" stroke-width="1.4"/><ellipse cx="50" cy="99" rx="11" ry="11" fill="#fff"/>' +
      '<g class="m-arm m-armL" style="transform-origin:34px 88px"><ellipse cx="30" cy="96" rx="5.4" ry="8" fill="' + W + '" stroke="' + S + '" stroke-width="1.4" transform="rotate(16 30 96)"/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:66px 88px"><ellipse cx="70" cy="96" rx="5.4" ry="8" fill="' + W + '" stroke="' + S + '" stroke-width="1.4" transform="rotate(-16 70 96)"/>' +
      '<g class="m-prop p-carrot"><path d="M72 92 L84 66 L90 94 Z" fill="#ff9a3c" transform="rotate(8 80 80)"/><path d="M82 68 q-6 -10 -2 -14 q4 4 5 11 q5 -8 11 -6 q-2 6 -12 11" fill="#5ac16a"/></g></g>' +
      '<g class="m-ear m-earL" style="transform-origin:38px 34px"><ellipse cx="34" cy="16" rx="10" ry="25" fill="' + W + '" stroke="' + S + '" stroke-width="1.4" transform="rotate(-10 34 16)"/><ellipse cx="34" cy="17" rx="5.2" ry="17" fill="' + P + '" transform="rotate(-10 34 17)"/></g>' +
      '<g class="m-ear m-earR" style="transform-origin:62px 34px"><ellipse cx="66" cy="16" rx="10" ry="25" fill="' + W + '" stroke="' + S + '" stroke-width="1.4" transform="rotate(10 66 16)"/><ellipse cx="66" cy="17" rx="5.2" ry="17" fill="' + P + '" transform="rotate(10 66 17)"/></g>' +
      '<ellipse cx="50" cy="58" rx="34" ry="29" fill="' + W + '" stroke="' + S + '" stroke-width="1.4"/>' +
      eyes(37, 63, 56, 9) +
      '<path d="M46.4 62 h7.2 l-3.6 4.2 Z" fill="#ff8fa3"/>' +
      '<path class="m-mouth mo-n" d="M42 70 Q46 74 50 70 Q54 74 58 70" fill="none" stroke="#6b4a55" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g class="m-mouth mo-big"><path d="M42 69 Q50 84 58 69 Z" fill="#6b4a55"/><ellipse cx="50" cy="76" rx="3.8" ry="2.4" fill="#ff8fa3"/></g>' +
      '<rect x="47" y="70" width="3" height="4.2" rx="1" fill="#fff" stroke="' + S + '" stroke-width=".8"/><rect x="50" y="70" width="3" height="4.2" rx="1" fill="#fff" stroke="' + S + '" stroke-width=".8"/>' +
      blush(25, 66, 6.4) + blush(75, 66, 6.4));
  }

  // ---- Waddle: a round penguin in a red scarf.
  function waddle() {
    var N = '#3d4a85', W = '#ffffff', Or = '#ffa733';
    return wrap('waddle',
      shadow() +
      '<g class="m-leg l1"><ellipse cx="38" cy="112" rx="11" ry="5" fill="' + Or + '"/></g><g class="m-leg l2"><ellipse cx="62" cy="112" rx="11" ry="5" fill="' + Or + '"/></g>' +
      '<g class="m-arm m-armL" style="transform-origin:21px 64px"><ellipse cx="15" cy="78" rx="7.5" ry="18" fill="#33407a" transform="rotate(14 15 78)"/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:79px 64px"><ellipse cx="85" cy="78" rx="7.5" ry="18" fill="#33407a" transform="rotate(-14 85 78)"/></g>' +
      '<path d="M50 14 C20 14 16 52 18 78 C20 104 34 112 50 112 C66 112 80 104 82 78 C84 52 80 14 50 14 Z" fill="' + N + '"/>' +
      '<ellipse cx="50" cy="82" rx="24" ry="28" fill="' + W + '"/>' +
      '<path d="M50 28 C34 28 30 42 34 52 C38 60 44 56 50 62 C56 56 62 60 66 52 C70 42 66 28 50 28 Z" fill="' + W + '"/>' +
      eyes(40, 60, 46, 8.2) +
      '<path d="M43 54 Q50 49 57 54 Q50 64 43 54 Z" fill="' + Or + '"/><path d="M45 56 Q50 59 55 56" fill="none" stroke="#e0801a" stroke-width="1.2"/>' +
      '<path class="m-mouth mo-n" d="M46 62 Q50 65 54 62" fill="none" stroke="#a04a1a" stroke-width="1.6" stroke-linecap="round"/>' +
      '<g class="m-mouth mo-big"><path d="M43 55 Q50 72 57 55 Z" fill="#a04a1a"/><ellipse cx="50" cy="63" rx="3.4" ry="2" fill="#ff8fa3"/></g>' +
      blush(31, 56, 5) + blush(69, 56, 5) +
      '<path d="M24 70 Q50 82 76 70 L76 78 Q50 90 24 78 Z" fill="#ef4a5a"/><path d="M62 80 L66 98 L74 96 L70 78 Z" fill="#ef4a5a"/><path d="M30 74 l2 6 M42 78 l2 6 M54 79 l2 6" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>');
  }

  // ---- Bumble: a fuzzy little bee who hovers instead of walking.
  function bumble() {
    return wrap('bumble',
      '<defs><clipPath id="bumbleClip"><ellipse cx="50" cy="68" rx="32" ry="29"/></clipPath></defs>' +
      '<ellipse class="m-shadow" cx="50" cy="114" rx="18" ry="3" fill="#000" opacity=".1"/>' +
      '<g class="m-wing wl" style="transform-origin:42px 44px"><ellipse cx="30" cy="30" rx="15" ry="22" fill="#cfeeff" stroke="#9ed3f0" stroke-width="1.6" opacity=".9" transform="rotate(-25 30 30)"/></g>' +
      '<g class="m-wing wr" style="transform-origin:58px 44px"><ellipse cx="70" cy="30" rx="15" ry="22" fill="#cfeeff" stroke="#9ed3f0" stroke-width="1.6" opacity=".9" transform="rotate(25 70 30)"/></g>' +
      '<path d="M50 96 l-3 9 l6 0 Z" fill="#3a2d2d"/>' +
      '<g class="m-leg l1"><rect x="38" y="93" width="5" height="10" rx="2.5" fill="#3a2d2d"/></g><g class="m-leg l2"><rect x="57" y="93" width="5" height="10" rx="2.5" fill="#3a2d2d"/></g>' +
      '<ellipse cx="50" cy="68" rx="32" ry="29" fill="#ffd23f"/>' +
      '<g clip-path="url(#bumbleClip)"><path d="M10 78 Q50 90 90 78 L90 88 Q50 100 10 88 Z M10 60 Q50 72 90 60 L90 70 Q50 82 10 70 Z" fill="#3a2d2d" opacity=".88"/><ellipse cx="38" cy="50" rx="12" ry="6" fill="#fff" opacity=".3" transform="rotate(-25 38 50)"/></g>' +
      '<path d="M40 40 Q36 22 28 18 M60 40 Q64 22 72 18" fill="none" stroke="#3a2d2d" stroke-width="2.4" stroke-linecap="round"/><circle cx="28" cy="17" r="4" fill="#ff8fa3"/><circle cx="72" cy="17" r="4" fill="#ff8fa3"/>' +
      '<g class="m-arm m-armL" style="transform-origin:22px 66px"><ellipse cx="19" cy="72" rx="4.6" ry="7" fill="#3a2d2d" transform="rotate(20 19 72)"/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:78px 66px"><ellipse cx="81" cy="72" rx="4.6" ry="7" fill="#3a2d2d" transform="rotate(-20 81 72)"/></g>' +
      eyes(38, 62, 50, 8.6) +
      smile(50, 61, 6.4, '#5b3a1a') +
      blush(27, 60, 5.4) + blush(73, 60, 5.4));
  }

  // ---- Kit: a bright fox kit with a big fluffy tail.
  function kit() {
    var O = '#ff8a3c', D = '#e0661a', W = '#fff6ea';
    return wrap('kit',
      shadow() +
      '<g class="m-tail" style="transform-origin:66px 100px"><path d="M64 104 C96 112 104 78 84 62 C80 80 74 88 62 92 Z" fill="' + O + '"/><path d="M84 62 C96 72 98 82 94 90 C88 84 86 74 84 62 Z" fill="' + W + '"/></g>' +
      '<g class="m-leg l1"><rect x="36" y="98" width="12" height="15" rx="6" fill="#4a3030"/></g><g class="m-leg l2"><rect x="52" y="98" width="12" height="15" rx="6" fill="#4a3030"/></g>' +
      '<ellipse cx="50" cy="93" rx="19" ry="18" fill="' + O + '"/><ellipse cx="50" cy="97" rx="10" ry="11" fill="' + W + '"/>' +
      '<g class="m-arm m-armL" style="transform-origin:34px 86px"><ellipse cx="30" cy="94" rx="5.4" ry="8" fill="' + O + '" transform="rotate(16 30 94)"/><ellipse cx="29" cy="100" rx="4.4" ry="3.4" fill="#4a3030"/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:66px 86px"><ellipse cx="70" cy="94" rx="5.4" ry="8" fill="' + O + '" transform="rotate(-16 70 94)"/><ellipse cx="71" cy="100" rx="4.4" ry="3.4" fill="#4a3030"/></g>' +
      '<path d="M16 44 L20 6 L44 26 Z" fill="' + O + '"/><path d="M84 44 L80 6 L56 26 Z" fill="' + O + '"/><path d="M21 34 L22 15 L36 26 Z" fill="#4a3030"/><path d="M79 34 L78 15 L64 26 Z" fill="#4a3030"/>' +
      '<path d="M14 54 C14 26 34 24 50 26 C66 24 86 26 86 54 C86 74 70 80 50 80 C30 80 14 74 14 54 Z" fill="' + O + '"/>' +
      '<path d="M14 56 C20 62 32 62 40 70 Q50 76 60 70 C68 62 80 62 86 56 C86 74 70 80 50 80 C30 80 14 74 14 56 Z" fill="' + W + '"/>' +
      eyes(36, 64, 52, 9) +
      '<ellipse cx="50" cy="63" rx="4.6" ry="3.4" fill="#3a2530"/><ellipse cx="48.6" cy="62" rx="1.4" ry="1" fill="#fff" opacity=".6"/>' +
      '<path class="m-mouth mo-n" d="M44 69 Q47 73 50 69 Q53 73 56 69" fill="none" stroke="#3a2530" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<g class="m-mouth mo-big"><path d="M43 68 Q50 83 57 68 Z" fill="#3a2530"/><ellipse cx="50" cy="75" rx="3.6" ry="2.2" fill="#ff8fa3"/></g>' +
      blush(24, 64, 6) + blush(76, 64, 6));
  }


  // ---- Ribbit: the silliest of the crew. A frog on a lily pad who snatches flies, croaks too loud, backflips, hiccups and gets dizzy.
  function ribbit() {
    var G = '#7ed957', Gd = '#62c24a';
    function spiral(x, y) {
      return '<g class="sp"><path d="M' + (x - 1) + ' ' + y + ' a1 1 0 1 1 2 0 a2.5 2.5 0 1 1 -5 0 a4 4 0 1 1 8 0 a5.5 5.5 0 1 1 -11 0 a7 7 0 1 1 14 0" fill="none" stroke="#2a2140" stroke-width="1.7" stroke-linecap="round"/></g>';
    }
    return wrap('ribbit',
      '<ellipse cx="50" cy="113" rx="40" ry="7.4" fill="#4fae5a"/><ellipse cx="50" cy="111.6" rx="38" ry="6" fill="#6ccb6a"/><path d="M50 111.6 L84 108" stroke="#4fae5a" stroke-width="1.6" stroke-linecap="round"/>' +
      '<ellipse class="m-leg l1" cx="27" cy="107" rx="14" ry="6.4" fill="' + Gd + '"/><ellipse class="m-leg l2" cx="73" cy="107" rx="14" ry="6.4" fill="' + Gd + '"/>' +
      '<g class="m-belly" style="transform-origin:50px 95px"><ellipse cx="50" cy="92" rx="23" ry="19" fill="' + G + '"/><ellipse cx="50" cy="97" rx="15" ry="13" fill="#eaffc9"/></g>' +
      '<g class="m-arm m-armL" style="transform-origin:30px 84px"><ellipse cx="26" cy="92" rx="6" ry="8.4" fill="' + G + '" transform="rotate(18 26 92)"/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:70px 84px"><ellipse cx="74" cy="92" rx="6" ry="8.4" fill="' + G + '" transform="rotate(-18 74 92)"/></g>' +
      '<ellipse class="m-prop p-sac" cx="50" cy="83" rx="15" ry="11" fill="#ff9db8" stroke="#ff7fa6" stroke-width="1.4"/>' +
      '<circle cx="28" cy="34" r="16" fill="' + G + '"/><circle cx="72" cy="34" r="16" fill="' + G + '"/>' +
      '<ellipse cx="50" cy="58" rx="38" ry="28" fill="' + G + '"/>' +
      '<ellipse cx="36" cy="30" rx="8" ry="3.6" fill="#fff" opacity=".4" transform="rotate(-25 36 30)"/>' +
      '<circle cx="28" cy="34" r="11" fill="#fff"/><circle cx="72" cy="34" r="11" fill="#fff"/>' +
      '<g class="m-eyes">' + eye(29, 35, 7.4, 'pl') + eye(71, 35, 7.4, 'pr') + '</g>' +
      '<g class="m-prop p-dizzy">' + spiral(29, 35) + spiral(71, 35) + '</g>' +
      '<circle cx="46" cy="52" r="1.5" fill="#3a8a3a"/><circle cx="54" cy="52" r="1.5" fill="#3a8a3a"/>' +
      '<circle cx="50" cy="22" r="1.6" fill="' + Gd + '"/><circle cx="44" cy="26" r="1.4" fill="' + Gd + '"/><circle cx="56" cy="26" r="1.4" fill="' + Gd + '"/>' +
      '<path class="m-mouth mo-n" d="M30 62 Q50 80 70 62" fill="none" stroke="#2f6f2f" stroke-width="2.6" stroke-linecap="round"/>' +
      '<g class="m-mouth mo-big"><path d="M30 61 Q50 92 70 61 Z" fill="#3a1f2a"/><ellipse cx="50" cy="77" rx="11" ry="6" fill="#ff8fa3"/></g>' +
      blush(22, 60, 6.4) + blush(78, 60, 6.4) +
      '<g transform="translate(80 98)"><circle cx="0" cy="-6" r="3.2" fill="#ff8fb1"/><circle cx="6" cy="-1" r="3.2" fill="#ff8fb1"/><circle cx="4" cy="6" r="3.2" fill="#ff8fb1"/><circle cx="-4" cy="6" r="3.2" fill="#ff8fb1"/><circle cx="-6" cy="-1" r="3.2" fill="#ff8fb1"/><circle r="3" fill="#ffe27a"/></g>' +
      '<g transform="rotate(-35 50 66)"><g class="m-prop p-tongue" style="transform-origin:50px 66px"><rect x="50" y="62.6" width="44" height="6.8" rx="3.4" fill="#ff6f91"/><circle cx="94" cy="66" r="5.4" fill="#ff5a82"/><circle cx="92.4" cy="64.4" r="1.6" fill="#fff" opacity=".6"/></g></g>' +
      '<g class="m-prop p-fly"><g transform="translate(86 41)"><ellipse class="fw fw1" cx="-2.4" cy="-3" rx="3.2" ry="1.8" fill="#dff3ff" stroke="#9ed3f0" stroke-width=".6"/><ellipse class="fw fw2" cx="2.4" cy="-3" rx="3.2" ry="1.8" fill="#dff3ff" stroke="#9ed3f0" stroke-width=".6"/><ellipse cx="0" cy="0" rx="2.6" ry="3.2" fill="#2a2140"/><circle cx="-1" cy="-2" r=".8" fill="#fff"/></g></g>' +
      '<g class="m-prop p-shades"><circle cx="29" cy="35" r="12.6" fill="#1d1d2b"/><circle cx="71" cy="35" r="12.6" fill="#1d1d2b"/><path d="M41 33 Q50 27 59 33" fill="none" stroke="#1d1d2b" stroke-width="3.2" stroke-linecap="round"/><path d="M17 30 L8 26 M83 30 L92 26" stroke="#1d1d2b" stroke-width="3" stroke-linecap="round"/><path d="M21 29 L30 38 M63 29 L72 38" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".35"/></g>' +
      '<g class="m-prop p-stars" style="transform-origin:50px 22px" font-family="sans-serif" font-size="13" fill="#ffc928" text-anchor="middle"><text x="50" y="4">★</text><text x="70" y="30">★</text><text x="30" y="30">★</text></g>' +
      '<text class="m-prop p-hic" x="62" y="14" font-family="sans-serif" font-size="14" font-weight="800" fill="#2f8f3f">HIC!</text>' +
      '<g class="m-prop p-bub" fill="#dff3ff" stroke="#9ed3f0" stroke-width="1.2"><circle class="b1" cx="56" cy="62" r="3.4"/><circle class="b2" cx="62" cy="58" r="2.4"/><circle class="b3" cx="52" cy="58" r="2"/></g>' +
      '<text class="m-prop p-ribbit" x="50" y="8" text-anchor="middle" font-family="sans-serif" font-size="15" font-weight="800" fill="#2f8f3f" stroke="#fff" stroke-width="3" paint-order="stroke">RIBBIT!</text>');
  }


  // ---- Spidy: a chibi web-slinger drawn like an inked die-cut sticker. Big round cherry mask with gold web lines, huge glossy eyes, navy hoodie body.
  function spidy() {
    var R = '#d62839', N = '#1f2a6b', Y = '#ffd166', INK = '#14122b', S = ' stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"';
    var web = '<g fill="none" stroke="' + Y + '" stroke-width="1" stroke-linecap="round" opacity=".62"><path d="M50 8 V78 M50 44 L18 14 M50 44 L82 14 M50 44 L11 64 M50 44 L89 64"/><path d="M28 18 Q50 28 72 18 M15 34 Q50 50 85 34 M16 58 Q50 72 84 58"/></g>';
    var pts = [];
    for (var i = 0; i < 16; i++) { var a = i * Math.PI / 8, r = i % 2 ? 15 : 25; pts.push((84 + Math.cos(a) * r).toFixed(1) + ',' + (4 + Math.sin(a) * r * 0.78).toFixed(1)); }
    var burst = '<g class="m-prop p-burst" style="transform-origin:84px 4px"><polygon points="' + pts.join(' ') + '" fill="' + Y + '" stroke="' + R + '" stroke-width="2.4" stroke-linejoin="round"/><text x="84" y="8" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-size="12" font-weight="900" fill="' + R + '">THWIP!</text></g>';
    var zig = function (d) { return '<path d="' + d + '" fill="none" stroke="#ffd23f" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>'; };
    var sense = '<g class="m-prop p-sense" style="transform-origin:50px 44px">' +
      zig('M6 22 l-7 -4 l6 -2 l-6 -7') + zig('M94 22 l7 -4 l-6 -2 l6 -7') + zig('M2 52 l-7 1 l6 4 l-7 3') + zig('M98 52 l7 1 l-6 4 l7 3') + zig('M30 4 l-3 -7 l5 1 l-2 -7') + zig('M70 4 l3 -7 l-5 1 l2 -7') + '</g>';
    var eyeL = 'M12 38 Q13 18 36 20 Q50 23 49 44 Q45 58 26 55 Q10 52 12 38 Z', eyeR = 'M88 38 Q87 18 64 20 Q50 23 51 44 Q55 58 74 55 Q90 52 88 38 Z';
    return '<svg viewBox="0 0 100 120" class="m-svg m-spidy" aria-hidden="true">' +
      '<defs><filter id="spSticker" x="-25%" y="-25%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
      '<g class="m-fig">' +
      '<path class="m-prop p-thread" d="M50 -96 V12" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none" style="stroke-dasharray:112;stroke-dashoffset:112"/>' +
      '<g class="m-prop p-coil" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"><path d="M42 8 Q50 3 58 8 Q50 13 42 8 M43 0 Q50 -4 57 0 Q50 4 43 0 M44 -8 Q50 -11 56 -8 Q50 -5 44 -8"/><path d="M38 12 Q34 6 40 4 M62 12 Q66 6 60 4"/></g>' +
      '<path class="m-prop p-web" d="M74 80 Q100 30 128 -44" stroke="#fff" stroke-width="2.8" stroke-linecap="round" fill="none" style="stroke-dasharray:190;stroke-dashoffset:190"/>' +
      '<g class="m-prop p-hammock"><path d="M-22 70 Q50 140 122 70" fill="rgba(255,255,255,.2)" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="M6 80 Q50 112 94 80 M24 90 Q50 108 76 90 M30 74 L40 100 M50 78 V108 M70 74 L60 100" fill="none" stroke="#fff" stroke-width="1.2" opacity=".8"/></g>' +
      '<ellipse class="m-shadow" cx="50" cy="116" rx="24" ry="3.4" fill="#000" opacity=".12"/>' +
      '<g class="sp-body" style="transform-origin:50px 62px" filter="url(#spSticker)">' +
      '<g class="m-leg l1"><rect x="36" y="93" width="13" height="18" rx="6.5" fill="' + N + '"' + S + '/><ellipse cx="42.5" cy="111" rx="9.6" ry="4.8" fill="' + Y + '"' + S + '/></g>' +
      '<g class="m-leg l2"><rect x="51" y="93" width="13" height="18" rx="6.5" fill="' + N + '"' + S + '/><ellipse cx="57.5" cy="111" rx="9.6" ry="4.8" fill="' + Y + '"' + S + '/></g>' +
      '<ellipse cx="50" cy="91" rx="17" ry="14" fill="' + N + '"' + S + '/>' +
      '<path d="M39 83 Q50 91 61 83 L57 101 Q50 105 43 101 Z" fill="' + R + '"/>' +
      '<g fill="none" stroke="' + Y + '" stroke-width="1.5" stroke-linecap="round"><path d="M50 87 V97 M44 89 L56 95 M56 89 L44 95"/></g><circle cx="50" cy="92" r="2.3" fill="' + Y + '"/>' +
      '<g class="m-arm m-armL" style="transform-origin:35px 85px"><rect x="22" y="81" width="11" height="21" rx="5.5" fill="' + N + '"' + S + ' transform="rotate(14 28 91)"/><circle cx="25.4" cy="103" r="6" fill="' + R + '"' + S + '/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:65px 85px"><rect x="67" y="81" width="11" height="21" rx="5.5" fill="' + N + '"' + S + ' transform="rotate(-14 72 91)"/><circle cx="74.6" cy="103" r="6" fill="' + R + '"' + S + '/></g>' +
      '<g class="m-prop p-book"><path d="M50 85 Q37 81 25 85 L25 103 Q37 99 50 104 Z" fill="#fffdf6" stroke="#d9d2c0"/><path d="M50 85 Q63 81 75 85 L75 103 Q63 99 50 104 Z" fill="#fffdf6" stroke="#d9d2c0"/><path d="M29 89 Q37 87 46 89 M29 93 Q37 91 46 93 M54 89 Q63 87 71 89 M54 93 Q63 91 71 93" stroke="#bdb6a2" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M24 103 Q37 99 50 105 Q63 99 76 103" stroke="#e63946" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>' +
      '<ellipse cx="50" cy="43" rx="38" ry="34" fill="' + R + '"' + S + '/>' +
      '<path d="M13 55 Q50 88 87 55 Q82 76 50 78 Q18 76 13 55 Z" fill="#a51c2c" opacity=".5"/>' +
      web +
      '<ellipse cx="32" cy="14" rx="12" ry="4.2" fill="#fff" opacity=".38" transform="rotate(-24 32 14)"/>' +
      '<g class="m-eyes"><g class="m-eye" style="transform-origin:31px 40px"><path d="' + eyeL + '" fill="#fff" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/><path d="M16 46 Q22 56 36 54 Q46 52 47 44 Q40 52 28 50 Q20 49 16 46 Z" fill="#c9d6ee" opacity=".7"/><ellipse cx="25" cy="31" rx="7" ry="3.4" fill="#fff" stroke="#e8eefb" stroke-width=".8" transform="rotate(-18 25 31)"/></g>' +
      '<g class="m-eye" style="transform-origin:69px 40px"><path d="' + eyeR + '" fill="#fff" stroke="' + INK + '" stroke-width="3.6" stroke-linejoin="round"/><path d="M84 46 Q78 56 64 54 Q54 52 53 44 Q60 52 72 50 Q80 49 84 46 Z" fill="#c9d6ee" opacity=".7"/><ellipse cx="75" cy="31" rx="7" ry="3.4" fill="#fff" stroke="#e8eefb" stroke-width=".8" transform="rotate(18 75 31)"/></g></g>' +
      blush(20, 64, 5.4) + blush(80, 64, 5.4) +
      '<path d="M43 66 Q50 71 57 66" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round" opacity=".8"/>' +
      sense +
      '</g>' +
      burst +
      '<text class="m-prop p-zzz2" x="70" y="30" font-family="sans-serif" font-weight="800" font-size="14" fill="#7f77dd">z</text><text class="m-prop p-zzz2 z2" x="80" y="18" font-family="sans-serif" font-weight="800" font-size="18" fill="#7f77dd">Z</text>' +
      '<g class="m-prop p-paper"><rect class="pa1" x="20" y="-30" width="12" height="15" rx="1.5" fill="#fffdf6" stroke="#c9c2ae"/><rect class="pa2" x="70" y="-40" width="12" height="15" rx="1.5" fill="#ffe9a8" stroke="#d9c27a"/></g>' +
      '</g></svg>';
  }

  // ---- Boo and Zip keep their look (they are the brand's own); Pip is the logo.
  function boo() {
    var G = '#CECBF6';
    return wrap('boo',
      '<g class="m-arm m-armL" style="transform-origin:14px 42px"><ellipse cx="9" cy="42" rx="4.5" ry="3.2" fill="' + G + '"/></g><g class="m-arm m-armR" style="transform-origin:50px 42px"><ellipse cx="55" cy="42" rx="4.5" ry="3.2" fill="' + G + '"/></g>' +
      '<path d="M10 58V28A22 22 0 0 1 54 28V58L45.3 51L36.7 58L28 51L19.3 58Z" fill="' + G + '"/>' + eyes(24, 40, 28, 4.4) +
      blush(17.5, 36, 4) + blush(46.5, 36, 4) + smile(32, 36, 4, '#26215C'), '0 0 64 64');
  }
  function zip() {
    return wrap('zip',
      '<g class="m-tail"><path d="M32 51Q25 55 32 57Q39 59 33 63" fill="none" stroke="#3C3489" stroke-width="2" stroke-linecap="round"/><circle cx="29" cy="55.5" r="2.2" fill="#F2B705"/><circle cx="35.5" cy="59.5" r="2.2" fill="#F2B705"/></g>' +
      '<path d="M32 3L12 27L32 51Z" fill="#7DB4F0"/><path d="M32 3L52 27L32 51Z" fill="#F0765A"/>' + eyes(25.5, 38.5, 26, 3.8) + blush(20, 33, 3.2) + blush(44, 33, 3.2) + smile(32, 32, 3.6, '#26215C'), '0 0 64 66');
  }


  // ---- Boo's five alter egos: Typing, Lantern, Hoodie, Orb and Moon. They share one wide, round ghost silhouette and each add their own gear.
  var BODY = 'M15 56C15 43 30 35 50 35C70 35 85 43 85 56V96C85 102 81 108 76 108C70.5 108 68 94 63 94C58 94 56 108 50 108C44 108 42 94 37 94C32 94 29.5 108 24 108C19 108 15 102 15 96Z';   // a wide, soft dome and a smooth wavy hem
  function hshape(cx, cy, k) {
    return '<path d="M' + cx + ' ' + (cy + 5 * k) + ' C' + (cx - 9 * k) + ' ' + (cy - 1 * k) + ' ' + (cx - 5 * k) + ' ' + (cy - 8 * k) + ' ' + cx + ' ' + (cy - 3 * k) + ' C' + (cx + 5 * k) + ' ' + (cy - 8 * k) + ' ' + (cx + 9 * k) + ' ' + (cy - 1 * k) + ' ' + cx + ' ' + (cy + 5 * k) + ' Z" fill="#ff4f7b"/>';
  }
  // Boo's eyelids: a body-coloured lid slides down over each eye (clipped to the eye, so nothing shows outside it).
  function eyelids(y, F, S) {
    var one = function (x) {
      return '<g class="bl-clip" style="clip-path:circle(7.8px at ' + x + 'px ' + y + 'px)"><g class="bl-st"><g class="bl-bk">' +
        '<path d="M' + (x - 12) + ' ' + (y - 34) + 'H' + (x + 12) + 'V' + (y - 1.5) + 'Q' + x + ' ' + (y + 3) + ' ' + (x - 12) + ' ' + (y - 1.5) + 'Z" fill="' + F + '"/>' +
        '<path d="M' + (x - 8) + ' ' + (y - 0.6) + 'Q' + x + ' ' + (y + 3.2) + ' ' + (x + 8) + ' ' + (y - 0.6) + '" fill="none" stroke="' + S + '" stroke-width="1.6" stroke-linecap="round"/></g></g></g>';
    };
    return one(34) + one(66);
  }
  // Closed, sleeping eyes: a soft curve with three little lashes, so you can still see the eyes while he sleeps.
  function shutEyes(y, ink) {
    var one = function (x) {
      return '<path d="M' + (x - 6.4) + ' ' + (y + 0.6) + 'Q' + x + ' ' + (y + 7.4) + ' ' + (x + 6.4) + ' ' + (y + 0.6) + '" fill="none" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M' + (x - 4.2) + ' ' + (y + 4) + 'L' + (x - 5.6) + ' ' + (y + 6.2) + 'M' + x + ' ' + (y + 5.6) + 'V' + (y + 8) + 'M' + (x + 4.2) + ' ' + (y + 4) + 'L' + (x + 5.6) + ' ' + (y + 6.2) + '" fill="none" stroke="' + ink + '" stroke-width="1.4" stroke-linecap="round"/>';
    };
    return '<g class="m-shut">' + one(34) + one(66) + '</g>';
  }
  function ghost(name, o) {
    var F = o.fill, S = o.stroke, y = o.y || 62, ink = '#26215c';
    var arm = function (side, cx, ox) { return '<g class="m-arm m-arm' + side + '" style="transform-origin:' + ox + 'px 78px"><ellipse cx="' + cx + '" cy="82" rx="7.4" ry="5.4" fill="' + F + '" stroke="' + S + '" stroke-width="2.2"/></g>'; };
    var brow = function (cls, d) { return '<g class="b-brow ' + cls + '"><path d="' + d + '" fill="none" stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round"/></g>'; };
    return '<svg viewBox="0 0 100 120" class="m-svg m-b2 m-' + name + '" aria-hidden="true"><g class="m-fig">' + (o.behind || '') +
      '<ellipse class="m-shadow" cx="50" cy="112" rx="32" ry="3.6" fill="#000" opacity=".1"/>' +
      (o.noarms ? '' : arm('L', 11, 24) + arm('R', 89, 76)) +
      (o.body || '<path class="b-body" d="' + BODY + '" fill="' + F + '" stroke="' + S + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>') +
      '<path d="M25 56C25 47 32 41 42 38" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>' +
      (o.mid || '') + eyes(34, 66, y, 6.4) + (o.eyelids || '') +
      brow('bL', 'M25 51Q34 45 43 49') + brow('bR', 'M57 49Q66 45 75 51') +
      (o.lids || '') + blush(24, y + 9, 5.6) + blush(76, y + 9, 5.6) + smile(50, y + 11, 6, ink) +
      '<g class="m-hearts">' + hshape(34, y - 1, 1.15) + hshape(66, y - 1, 1.15) + '</g>' +
      '<path class="m-tear" d="M25 ' + (y + 7) + ' q-3.4 5 0 7.6 q3.4 -2.6 0 -7.6" fill="#9ad8ff"/><path class="m-tear" d="M75 ' + (y + 7) + ' q-3.4 5 0 7.6 q3.4 -2.6 0 -7.6" fill="#9ad8ff"/>' +
      '<path class="m-mouth mo-sad" d="M43 ' + (y + 17) + ' Q50 ' + (y + 9) + ' 57 ' + (y + 17) + '" fill="none" stroke="' + ink + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<ellipse class="m-mouth mo-o" cx="50" cy="' + (y + 13) + '" rx="4.4" ry="5.4" fill="' + ink + '"/>' +
      (o.front || '') + '</g></svg>';
  }
  // ---- Boo: one ghost, many costumes. The gear (bubble, lantern, headphones, night-cap, headband, barbell, bell...) stays hidden until a scene calls for it.
  function bBoo() {
    var F = '#CECBF6', S = '#B9B4F0';
    var bubble = function (cls, inner) { return '<g class="m-prop ' + cls + ' tb"><rect x="56" y="2" width="46" height="26" rx="13" fill="#fff" stroke="#9b8fe0" stroke-width="2"/><path d="M62 28L58 37L70 28Z" fill="#fff" stroke="#9b8fe0" stroke-width="2" stroke-linejoin="round"/><rect x="60" y="26" width="10" height="3" fill="#fff"/>' + inner + '</g>'; };
    var lid = function (x) { return '<ellipse class="m-lid tb" cx="' + x + '" cy="57.5" rx="8.4" ry="6.4" fill="' + F + '"/>'; };
    var behind =
      '<g class="m-prop gear-lant"><circle class="b-glow tb" cx="92" cy="86" r="26" fill="#ffe28a" opacity=".42"/></g>' +
      '<g class="m-prop gear-hood"><text class="b-nt n1" x="4" y="44" font-size="16" fill="#4ea9d6">&#9834;</text><text class="b-nt n2" x="90" y="38" font-size="18" fill="#e8383d">&#9835;</text></g>' +
      '<g class="m-prop gear-orb"><g class="b-or" style="transform-origin:50px 62px"><ellipse cx="50" cy="62" rx="54" ry="15" fill="none" stroke="#b7aef5" stroke-width="2" stroke-dasharray="6 8" transform="rotate(-20 50 62)"/><circle cx="97" cy="46" r="4" fill="#ffd86b"/></g>' +
      '<g class="b-or o2" style="transform-origin:50px 62px"><ellipse cx="50" cy="62" rx="48" ry="13" fill="none" stroke="#9ad8ff" stroke-width="2" stroke-dasharray="4 8" transform="rotate(30 50 62)"/><circle cx="6" cy="78" r="3.4" fill="#9ad8ff"/></g></g>' +
      '<g class="m-prop gear-moon"><path d="M88 10A17 17 0 1 0 88 44A13 13 0 1 1 88 10Z" fill="#ffe9a8" opacity=".9"/><text class="b-st s1 tb" x="6" y="30" font-size="12" fill="#ffd86b">&#10022;</text><text class="b-st s2 tb" x="20" y="12" font-size="9" fill="#ffd86b">&#10022;</text><text class="b-st s3 tb" x="94" y="76" font-size="10" fill="#ffd86b">&#10022;</text></g>' +
      '<g class="m-prop gear-nap"><rect x="-18" y="30" width="38" height="66" rx="15" fill="#fff" stroke="#d9d5f5" stroke-width="2.4"/><path d="M-5 46V80" stroke="#ece9fb" stroke-width="3.4" stroke-linecap="round"/></g>' +
      '<g class="m-prop gear-gymA"><g class="b-ft f1"><ellipse cx="34" cy="108" rx="12" ry="5.6" fill="#fff" stroke="' + S + '" stroke-width="2"/><path d="M25 108h18" stroke="#e24b4a" stroke-width="2.6" stroke-linecap="round"/></g><g class="b-ft f2"><ellipse cx="66" cy="108" rx="12" ry="5.6" fill="#fff" stroke="' + S + '" stroke-width="2"/><path d="M57 108h18" stroke="#e24b4a" stroke-width="2.6" stroke-linecap="round"/></g></g>';
    var mid =
      '<g class="m-prop gear-gym"><path d="M15 44Q50 32 85 44" fill="none" stroke="#e24b4a" stroke-width="6.5" stroke-linecap="round"/><g class="b-hbt" style="transform-origin:84px 43px"><path d="M84 43L97 36M84 45L98 51" fill="none" stroke="#e24b4a" stroke-width="4" stroke-linecap="round"/></g></g>';
    var front =
      '<g class="m-prop gear-type"><rect class="b-cur" x="87" y="86" width="4" height="16" rx="1" fill="#7f77dd"/></g>' +
      bubble('p-think', '<circle class="b-d d1" cx="70" cy="15" r="3.2" fill="#7f77dd"/><circle class="b-d d2" cx="79" cy="15" r="3.2" fill="#7f77dd"/><circle class="b-d d3" cx="88" cy="15" r="3.2" fill="#7f77dd"/>') +
      bubble('p-aha', '<text x="79" y="20" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="13" fill="#7f77dd">Aha!</text>') +
      '<g class="m-prop gear-lant"><g class="b-lant" style="transform-origin:92px 62px"><path d="M92 62V74" stroke="#7a6a55" stroke-width="2.4"/><rect x="84" y="74" width="16" height="20" rx="4" fill="#ffd166" stroke="#b8862b" stroke-width="2"/><rect class="b-flame tb" x="87" y="78" width="10" height="12" rx="3" fill="#fff6c9"/><path d="M86 74h12" stroke="#b8862b" stroke-width="2.4"/></g></g>' +
      '<g class="m-prop gear-hood"><path class="b-hood tb" d="M15 58C13 20 87 20 85 58C76 43 24 43 15 58Z" fill="#7f77dd" stroke="#5a50c0" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<g class="b-phones tb"><path d="M10 64V52Q10 41 22 41M90 64V52Q90 41 78 41" fill="none" stroke="#26215c" stroke-width="4.5" stroke-linecap="round"/><rect x="4" y="58" width="9" height="15" rx="4" fill="#ff6b6b" stroke="#26215c" stroke-width="2"/><rect x="87" y="58" width="9" height="15" rx="4" fill="#ff6b6b" stroke="#26215c" stroke-width="2"/></g></g>' +
      '<g class="m-prop gear-moon"><g class="b-cap tb" style="transform-origin:30px 44px"><path d="M16 50C22 12 66 4 82 32Z" fill="#4b4fb5" stroke="#2f3180" stroke-width="2.5" stroke-linejoin="round"/><circle class="b-pom tb" cx="86" cy="30" r="6.5" fill="#ffd86b" stroke="#c99a1d" stroke-width="1.6"/></g></g>' +
      '<g class="m-prop gear-gym"><path class="b-sw s1" d="M90 48q4 7 0 11q-4 -4 0 -11" fill="#85b7eb" stroke="#378add" stroke-width="1"/><path class="b-sw s2" d="M10 52q4 7 0 11q-4 -4 0 -11" fill="#85b7eb" stroke="#378add" stroke-width="1"/></g>' +
      '<g class="m-prop gear-gymB"><g class="b-strain" fill="none" stroke="#26215c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M27 54L41 62L27 70"/><path d="M73 54L59 62L73 70"/></g><g class="b-teeth"><rect x="42" y="71" width="16" height="8" rx="2.8" fill="#fff" stroke="#26215c" stroke-width="2.2"/><path d="M50 71V79M46 71V79M54 71V79" stroke="#26215c" stroke-width="1.1"/></g>' +
      '<g class="b-bar"><rect x="-8" y="14" width="116" height="6" rx="3" fill="#6b6b7c"/><rect x="-13" y="1" width="9" height="32" rx="3" fill="#2c2c3a"/><rect x="-5" y="5" width="7" height="24" rx="2.5" fill="#4a4a5c"/><rect x="104" y="1" width="9" height="32" rx="3" fill="#2c2c3a"/><rect x="98" y="5" width="7" height="24" rx="2.5" fill="#4a4a5c"/><ellipse cx="20" cy="17" rx="8" ry="6.4" fill="' + F + '" stroke="' + S + '" stroke-width="2.2"/><ellipse cx="80" cy="17" rx="8" ry="6.4" fill="' + F + '" stroke="' + S + '" stroke-width="2.2"/></g></g>' +
      '<g class="m-prop gear-bell"><g class="b-bellh" style="transform-origin:94px 76px"><path d="M83 68Q83 52 94 49Q105 52 105 68L108 71H80Z" fill="#ffd23f" stroke="#c99a00" stroke-width="1.8" stroke-linejoin="round"/><circle cx="94" cy="75" r="3" fill="#c99a00"/><circle cx="94" cy="46.5" r="2.6" fill="none" stroke="#c99a00" stroke-width="1.6"/><path d="M110 56q5 5 0 10M78 56q-5 5 0 10" stroke="#c99a00" fill="none" stroke-width="1.6" stroke-linecap="round"/></g></g>';
    return ghost('boo', { fill: F, stroke: S, behind: behind, mid: mid, lids: '<g class="m-prop gear-moon">' + lid(34) + lid(66) + shutEyes(62, '#26215c') + '</g>', eyelids: eyelids(62, F, '#8f8ad6'), front: front });
  }

  var build = { boo: bBoo, oswald: oswald, dobo: dobo, kit: kit, ribbit: ribbit, spidy: spidy };
  var list = [
    { id: 'dobo', name: 'Dobo', about: 'A round blue robot cat with a bell and a magic belly pocket. Pulls out bright ideas.', hello: 'Dobo here! I have an idea in my pocket.' },
    { id: 'ribbit', name: 'Ribbit', about: 'The silliest frog. Snatches flies, croaks too loud, backflips, hiccups and gets dizzy.', hello: 'Ribbit! Did somebody say flies?' },
    { id: 'spidy', name: 'Spidy', about: 'A chibi web-slinger drawn like a die-cut sticker. Thwips, reads upside down and naps in a web hammock.', hello: 'Spidy here! Thwip thwip!' },
    { id: 'kit', name: 'Kit', about: 'A bright fox kit with a big fluffy tail.', hello: 'Kit here! Swish swish!' }
  ];
  // ---- Extra animation props: small HTML pieces laid over the svg. Hidden until a scene (or the gallery) switches them on.
  var FXB = "<i class=\"f ky k1\" style=\"left:20%;top:10%;font-size:16px;color:#7f77dd;font-weight:800;font-family:monospace;\">a</i><i class=\"f ky k2\" style=\"left:34%;top:10%;font-size:16px;color:#7f77dd;font-weight:800;font-family:monospace;\">s</i><i class=\"f ky k3\" style=\"left:48%;top:10%;font-size:16px;color:#7f77dd;font-weight:800;font-family:monospace;\">d</i><i class=\"f ky k4\" style=\"left:62%;top:10%;font-size:16px;color:#7f77dd;font-weight:800;font-family:monospace;\">f</i><i class=\"f ky k5\" style=\"left:76%;top:10%;font-size:16px;color:#7f77dd;font-weight:800;font-family:monospace;\">?</i><i class=\"f oo\" style=\"left:58%;top:-8%;font-size:13px;color:#e8383d;font-weight:900;\">Oops!</i><i class=\"f pl\" style=\"left:40%;top:34%;font-size:28px;color:#4a6fd8;\">✈</i><i class=\"f wh w1\"></i><i class=\"f wh w2\"></i><i class=\"f spot\"></i><i class=\"f mo mo1\" style=\"left:70%;top:66%;font-size:16px;\">🦋</i><i class=\"f mo mo2\" style=\"left:70%;top:66%;font-size:16px;\">🦋</i><i class=\"f mo mo3\" style=\"left:70%;top:66%;font-size:16px;\">🦋</i><i class=\"f sp sp1\" style=\"left:80%;top:84%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f sp sp2\" style=\"left:80%;top:84%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f sp sp3\" style=\"left:80%;top:84%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f sp sp4\" style=\"left:80%;top:84%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f sp sp5\" style=\"left:80%;top:84%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f tb2\" style=\"left:48%;top:-2%;font-size:12px;color:#b8862b;font-weight:800;\">Too bright!</i><i class=\"f rg r1\"></i><i class=\"f rg r2\"></i><i class=\"f bn bn1\" style=\"left:8%;top:30%;font-size:20px;color:#4ea9d6;\">♪</i><i class=\"f bn bn2\" style=\"left:84%;top:24%;font-size:22px;color:#e8383d;\">♫</i><i class=\"f bn bn3\" style=\"left:88%;top:50%;font-size:18px;color:#ffd23f;\">♪</i><i class=\"f nope\" style=\"left:60%;top:10%;font-size:14px;color:#5a50c0;font-weight:900;\">Nope.</i><i class=\"f tz tz1\" style=\"left:50%;top:70%;font-size:12px;color:#ffd86b;\">✦</i><i class=\"f tz tz2\" style=\"left:50%;top:70%;font-size:12px;color:#ffd86b;\">✦</i><i class=\"f tz tz3\" style=\"left:50%;top:70%;font-size:12px;color:#ffd86b;\">✦</i><i class=\"f rg r1 gold\"></i><i class=\"f rg r2 gold\"></i><i class=\"f flash\"></i><i class=\"f mn mn1\"></i><i class=\"f mn mn2\"></i><i class=\"f mn mn3\"></i><i class=\"f sk sk1\" style=\"left:50%;top:56%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f sk sk2\" style=\"left:50%;top:56%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f sk sk3\" style=\"left:50%;top:56%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f sk sk4\" style=\"left:50%;top:56%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f sk sk5\" style=\"left:50%;top:56%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f sk sk6\" style=\"left:50%;top:56%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f ta\" style=\"left:56%;top:-6%;font-size:14px;color:#7f77dd;font-weight:900;\">Ta-da!</i><i class=\"f dg\" style=\"left:62%;top:0%;font-size:14px;color:#e0a800;font-weight:900;\">ding!</i><i class=\"f sb\"></i><i class=\"f zz z1\" style=\"left:74%;top:18%;font-size:16px;color:#7f77dd;font-weight:800;\">Z</i><i class=\"f zz z2\" style=\"left:84%;top:6%;font-size:12px;color:#7f77dd;font-weight:800;\">z</i><i class=\"f shoot\" style=\"left:-10%;top:6%;font-size:18px;color:#fff6c9;\">✦</i><i class=\"f wi\" style=\"left:52%;top:-6%;font-size:12px;color:#7f77dd;font-weight:800;\">Make a wish!</i><i class=\"f bk2\" style=\"left:70%;top:36%;font-size:16px;color:#e8383d;font-weight:900;\">Bonk!</i><i class=\"f bo\" style=\"left:30%;top:-30%;font-size:34px;color:#e8383d;font-weight:900;letter-spacing:2px;\">BOO!</i><i class=\"f sr\" style=\"left:44%;top:-4%;font-size:12px;color:#7f77dd;font-weight:700;font-style:italic;\">...sorry.</i>";
  // ---- New Boo scenes: nap, workout, vanish, reminder. Small HTML props laid over the svg.
  var FXN = '<i class="f bkt"></i><i class="f nz nz1">Z</i><i class="f nz nz2">z</i><i class="f nz nz3">Z</i><i class="f tm"></i>' +
    '<i class="f smk sm1"></i><i class="f smk sm2"></i><i class="f smk sm3"></i>' +
    '<i class="f vs vs1" style="--dx:-36px;--dy:-34px;color:#ffd86b">&#10022;</i><i class="f vs vs2" style="--dx:38px;--dy:-30px;color:#fff">&#10022;</i><i class="f vs vs3" style="--dx:-26px;--dy:14px;color:#b7aef5">&#10022;</i><i class="f vs vs4" style="--dx:30px;--dy:16px;color:#ffd86b">&#10022;</i>';
  [['-46px', '-62px', '#f0765a'], ['-30px', '-78px', '#ffd23f'], ['-12px', '-88px', '#7f77dd'], ['12px', '-88px', '#5dcaa5'], ['30px', '-78px', '#ed93b1'], ['46px', '-62px', '#378add'], ['-38px', '-40px', '#ffd23f'], ['38px', '-40px', '#f0765a'], ['0px', '-96px', '#ed93b1'], ['-20px', '-50px', '#5dcaa5']].forEach(function (c, i) {
    FXN += '<i class="f ca" style="--dx:' + c[0] + ';--dy:' + c[1] + ';background:' + c[2] + ';animation-delay:' + (0.45 + i * 0.03) + 's"></i>';
  });
  var FX = {};
  var FX0 = {"boo": "<i class=\"f g g1\" style=\"left:94%;top:46%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f g g2\" style=\"left:72%;top:81%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f g g3\" style=\"left:28%;top:81%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f g g4\" style=\"left:6%;top:46%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f g g5\" style=\"left:28%;top:11%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f g g6\" style=\"left:72%;top:11%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f sn\" style=\"left:62%;top:-6%;font-size:13px;color:#7f77dd;font-weight:800;\">Achoo!</i><i class=\"f pf\" style=\"left:68%;top:30%;font-size:22px;\">💨</i><i class=\"f pf2\" style=\"left:20%;top:34%;font-size:18px;\">💨</i>", "dobo": "<i class=\"f gd gd1\" style=\"left:22%;top:40%;font-size:20px;color:#8a8fa8;\">⚙</i><i class=\"f gd gd2\" style=\"left:48%;top:40%;font-size:22px;\">💡</i><i class=\"f gd gd3\" style=\"left:70%;top:40%;font-size:20px;\">🔧</i><i class=\"f pr\" style=\"left:50%;top:-10%\"></i><i class=\"f tr t1\"></i><i class=\"f tr t2\"></i><i class=\"f tr t3\"></i><i class=\"f jn jn1\" style=\"left:10%;top:20%;font-size:20px;color:#4ea9d6;\">♪</i><i class=\"f jn jn2\" style=\"left:80%;top:14%;font-size:22px;color:#e8383d;\">♫</i><i class=\"f jn jn3\" style=\"left:86%;top:40%;font-size:18px;color:#ffd23f;\">♪</i>", "kit": "<i class=\"f lf lf1\" style=\"left:50%;top:50%;font-size:18px;\">🍂</i><i class=\"f lf lf2\" style=\"left:50%;top:50%;font-size:18px;\">🍁</i><i class=\"f lf lf3\" style=\"left:50%;top:50%;font-size:18px;\">🍂</i><i class=\"f lf lf4\" style=\"left:50%;top:50%;font-size:18px;\">🍁</i><i class=\"f lf lf5\" style=\"left:50%;top:50%;font-size:18px;\">🍂</i><i class=\"f sw sn1\" style=\"left:22%;top:84%;font-size:16px;color:#cfe8ff;\">❄</i><i class=\"f sw sn2\" style=\"left:50%;top:90%;font-size:14px;color:#cfe8ff;\">❄</i><i class=\"f sw sn3\" style=\"left:76%;top:84%;font-size:16px;color:#cfe8ff;\">❄</i><i class=\"f zz z1\" style=\"left:74%;top:18%;font-size:16px;color:#7f77dd;font-weight:800;\">Z</i><i class=\"f zz z2\" style=\"left:84%;top:6%;font-size:12px;color:#7f77dd;font-weight:800;\">z</i><i class=\"f bl\"></i>", "oswald": "<i class=\"f cd cd1\" style=\"left:22%;top:10%;font-size:13px;color:#d93f4a;\">♥</i><i class=\"f cd cd2\" style=\"left:46%;top:4%;font-size:13px;color:#1d1d28;\">♠</i><i class=\"f cd cd3\" style=\"left:68%;top:10%;font-size:13px;color:#d93f4a;\">♦</i><i class=\"f cd cd4\" style=\"left:46%;top:12%;font-size:13px;color:#1d1d28;\">♣</i><i class=\"f dk\" style=\"left:44%;top:-14%;font-size:26px;\">🦆</i><i class=\"f tp\" style=\"left:56%;top:2%;font-size:12px;color:#7f77dd;font-weight:800;\">tap tap tap</i><i class=\"f kb\" style=\"left:32%;top:92%;font-size:26px;\">⌨</i><i class=\"f ik ik1\"></i><i class=\"f ik ik2\"></i><i class=\"f ik ik3\"></i>", "zippy": "<i class=\"f cn cn3\" style=\"left:46%;top:-26%;font-size:26px;color:#e8383d;font-weight:900;\">3</i><i class=\"f cn cn2\" style=\"left:46%;top:-26%;font-size:26px;color:#f08a24;font-weight:900;\">2</i><i class=\"f cn cn1\" style=\"left:46%;top:-26%;font-size:26px;color:#3fbf6a;font-weight:900;\">1</i><i class=\"f sl sl1\"></i><i class=\"f sl sl2\"></i><i class=\"f sl sl3\"></i><i class=\"f og og1\" style=\"left:40%;top:38%;font-size:30px;color:#4a6fd8;\">✈</i><i class=\"f og og2\" style=\"left:40%;top:38%;font-size:30px;color:#6b7a90;\">🕊</i><i class=\"f cm cm1\" style=\"left:20%;top:100%;font-size:14px;color:#ffd86b;\">✦</i><i class=\"f cm cm2\" style=\"left:40%;top:100%;font-size:10px;color:#ffd86b;\">✦</i><i class=\"f cm cm3\" style=\"left:66%;top:100%;font-size:12px;color:#9ad8ff;\">✦</i><i class=\"f qc\">Still faster than your deadline.</i>", "ribbit": "<i class=\"f ff ff1\" style=\"left:10%;top:20%\"></i><i class=\"f ff ff2\" style=\"left:25%;top:57%\"></i><i class=\"f ff ff3\" style=\"left:40%;top:44%\"></i><i class=\"f ff ff4\" style=\"left:55%;top:31%\"></i><i class=\"f ff ff5\" style=\"left:70%;top:68%\"></i><i class=\"f ff ff6\" style=\"left:85%;top:55%\"></i><i class=\"f lfu\"></i><i class=\"f lfs\"></i><i class=\"f rd rd1\" style=\"left:6%\"></i><i class=\"f rd rd2\" style=\"left:21%\"></i><i class=\"f rd rd3\" style=\"left:36%\"></i><i class=\"f rd rd4\" style=\"left:51%\"></i><i class=\"f rd rd5\" style=\"left:66%\"></i><i class=\"f rd rd6\" style=\"left:81%\"></i>"};
  Object.keys(FX0).forEach(function (k) { FX[k] = FX0[k]; });
  FX.boo = FX0.boo + FXB + FXN;
  function fx(id) { return FX[id] ? '<span class="fx fx-' + id + '" aria-hidden="true">' + FX[id] + '</span>' : ''; }
  window.Cast = { build: build, list: list, fx: fx };
})();

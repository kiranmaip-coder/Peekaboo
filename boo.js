/* Boo: the roaming ghost mascot.
   - roams the corners of the sidebar (never over the note), always solid
   - comes and watches what you type; 3 s after you stop, yawns, takes a corner and sleeps under a blanket
   - works out (treadmill, dumbbells, barbell) for about 80 s now and then
   - jumps out with BOO! (first one exactly 7 minutes after the app opens, 1 to 3 times a session)
   Used when the chosen mascot is Boo (mascot.js calls BooPet.start / stop). */
(function () {
  'use strict';
  var W = 96, H = 115, CANCEL = {};
  var root = null, sc, svg, bub, fig2, dim, txt, word;
  var on = false, talk = true, cfg = { scare: true };
  var token = 0, st = 'roaming', locked = false, pos = { x: 0, y: 0 }, off = 0, spotIdx = 0, moving = false;
  var lastInput = 0, sleepT = null, bubT = null, wakeT = null, tracking = false, typingSession = false;
  var mode = '', fid = 0, mx = -1, my = -1;   // mode: '' roaming, 'parked' (left where dropped), 'follow' (trails the cursor)
  var free = false, held = false, justDragged = false, t0 = 0, tickT = null, relT = null, plan = [], done = 0, nextGym = 0, scareBusy = false;
  var BODY = 'M15 56C15 43 30 35 50 35C70 35 85 43 85 56V96C85 102 81 108 76 108C70.5 108 68 94 63 94C58 94 56 108 50 108C44 108 42 94 37 94C32 94 29.5 108 24 108C19 108 15 102 15 96Z';

  function rand(a, b) { return a + Math.random() * (b - a); }
  function reduced() { return document.body.classList.contains('a11y-motion'); }
  function dumbbell(x, y) { return '<g transform="translate(' + x + ',' + y + ')"><rect x="3" y="3" width="14" height="3.6" rx="1.6" fill="#6b6b7c"/><rect x="0" y="-1" width="5.4" height="11.6" rx="2" fill="#2c2c3a"/><rect x="14.6" y="-1" width="5.4" height="11.6" rx="2" fill="#2c2c3a"/><rect x="1.2" y="0.4" width="1.6" height="8" rx=".8" fill="#4a4a5c"/><rect x="17.2" y="0.4" width="1.6" height="8" rx=".8" fill="#4a4a5c"/></g>'; }


  // ---------------------------------------------------------------- season outfits (follow the app's season / weather theme)
  var HAND = '<ellipse cx="0" cy="0" rx="7.4" ry="5.6" fill="#CECBF6" stroke="#B9B4F0" stroke-width="2.2"/>';
  function seaBehind() {
    return '<g class="beach"><ellipse cx="56" cy="113" rx="62" ry="7" fill="#f3d79b"/><ellipse cx="40" cy="111" rx="30" ry="3" fill="#e6c27a" opacity=".7"/>' +
      '<rect x="4" y="99" width="94" height="9" rx="4.5" fill="#ff8a65" stroke="#d9573a" stroke-width="2"/><path d="M20 99V108M36 99V108M52 99V108M68 99V108M84 99V108" stroke="#fff" stroke-width="3.5" opacity=".85"/>' +
      '<path d="M10 99L-2 78" stroke="#d9573a" stroke-width="5" stroke-linecap="round"/><path d="M8 108V114M92 108V114" stroke="#8a4a2a" stroke-width="3.4" stroke-linecap="round"/>' +
      '<g class="bumb"><path d="M50 26V112" stroke="#8a5a2a" stroke-width="3.6" stroke-linecap="round"/><path d="M-6 28Q50 -30 106 28Q92 19 78 28Q64 19 50 28Q36 19 22 28Q8 19 -6 28Z" fill="#ff6b6b" stroke="#c73a3a" stroke-width="2.2" stroke-linejoin="round"/><path d="M50 -2V28M22 28Q26 8 50 -2M78 28Q74 8 50 -2" stroke="#fff" stroke-width="3.2" fill="none" opacity=".9"/><circle cx="50" cy="-3" r="2.6" fill="#c73a3a"/></g>' +
      '<g transform="translate(116,100)"><path d="M-6 -14H6L0 0Z" fill="#ffd3ec" stroke="#d68ab3" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 0V8M-5 8H5" stroke="#d68ab3" stroke-width="2" stroke-linecap="round"/><path d="M3 -14L9 -26" stroke="#ff6b6b" stroke-width="2" stroke-linecap="round"/><circle cx="-6" cy="-14" r="4.2" fill="#ffb84d" stroke="#e08a00" stroke-width="1.4"/></g>' +
      '<g class="sun"><circle cx="-12" cy="14" r="9" fill="#ffd23f" stroke="#f0a800" stroke-width="2"/><path d="M-12 0V-4M-12 28V32M-26 14H-30M2 14H6M-22 4L-25 1M-2 24L1 27M-22 24L-25 27M-2 4L1 1" stroke="#f0a800" stroke-width="2.4" stroke-linecap="round"/></g></g>';
  }
  function seaFront() {
    return '<g class="sea">' +
      // rainy: umbrella, yellow boots, puddle
      '<g class="s-rainy"><ellipse class="pud" cx="50" cy="112" rx="38" ry="4.4" fill="#7fc4ff" opacity=".4"/>' +
      '<ellipse cx="34" cy="107" rx="13" ry="7" fill="#ffd23f" stroke="#c99a1d" stroke-width="2"/><ellipse cx="66" cy="107" rx="13" ry="7" fill="#ffd23f" stroke="#c99a1d" stroke-width="2"/><path d="M26 104Q34 100 42 104M58 104Q66 100 74 104" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>' +
      '<g clip-path="url(#bpBody)"><path d="M10 83Q50 93 90 83V120H10Z" fill="#ffd23f"/><path d="M12 89Q50 99 88 89" fill="none" stroke="#d9a400" stroke-width="2"/><path d="M50 92V114" stroke="#d9a400" stroke-width="2.4"/><circle cx="50" cy="98" r="2.2" fill="#e5533d"/><circle cx="50" cy="106" r="2.2" fill="#e5533d"/></g>' +
      '<ellipse cx="11" cy="88" rx="9" ry="7.4" fill="#ffd23f" stroke="#d9a400" stroke-width="2"/><ellipse cx="89" cy="88" rx="9" ry="7.4" fill="#ffd23f" stroke="#d9a400" stroke-width="2"/>' +
      '<g class="hood"><path d="M13 64C8 20 92 20 87 64C81 45 66 38 50 38C34 38 19 45 13 64Z" fill="#ffd23f" stroke="#d9a400" stroke-width="2.4" stroke-linejoin="round"/><path d="M26 34Q36 26 48 25" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/></g>' +
      '<g class="ring"><ellipse cx="50" cy="100" rx="40" ry="9" fill="none" stroke="#ff7a59" stroke-width="8"/><path d="M14 98L22 96M42 109L46 109M80 99L86 98" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>' +
      '<g class="drops"><g transform="translate(14,-14)"><path class="rdp d1" d="M0 0l-2 8" /></g><g transform="translate(30,-20)"><path class="rdp d2" d="M0 0l-2 8"/></g><g transform="translate(48,-24)"><path class="rdp d3" d="M0 0l-2 8"/></g><g transform="translate(66,-20)"><path class="rdp d4" d="M0 0l-2 8"/></g><g transform="translate(82,-14)"><path class="rdp d5" d="M0 0l-2 8"/></g><g transform="translate(96,-6)"><path class="rdp d6" d="M0 0l-2 8"/></g></g></g>' +
      // summer: beach shorts and a hand fan
      '<g class="s-summer"><g clip-path="url(#bpBody)"><path d="M10 93Q50 102 90 93V111H52V103H48V111H10Z" fill="#26c6da"/><path d="M12 99Q50 108 88 99" fill="none" stroke="#ff7043" stroke-width="3.2"/><path d="M22 104h3M34 106h3M66 106h3M78 104h3" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>' +
      '<g class="held fanh" transform="translate(88,82)"><g class="fanm"><path d="M0 0L-18 -34Q0 -46 18 -34Z" fill="#ff8a65" stroke="#c4553a" stroke-width="2" stroke-linejoin="round"/><path d="M0 0L-9 -38M0 0L0 -41M0 0L9 -38" stroke="#fff" stroke-width="1.6" opacity=".8"/>' + HAND + '</g></g></g>' +
      // winter: parka, scarf, beanie, mittens
      '<g class="s-winter"><g clip-path="url(#bpBody)"><path d="M10 95Q50 104 90 95V120H10Z" fill="#e5533d"/><path d="M12 101Q50 110 88 101" fill="none" stroke="#b83a28" stroke-width="2"/><path d="M50 102V112" stroke="#ffd23f" stroke-width="2.6" stroke-dasharray="2 2.4"/></g>' +
      '<ellipse cx="11" cy="88" rx="9" ry="7.4" fill="#e5533d" stroke="#b83a28" stroke-width="2"/><ellipse cx="89" cy="88" rx="9" ry="7.4" fill="#e5533d" stroke="#b83a28" stroke-width="2"/><circle cx="8" cy="94" r="5.4" fill="#3b6fd8" stroke="#274fa8" stroke-width="1.8"/><circle cx="92" cy="94" r="5.4" fill="#3b6fd8" stroke="#274fa8" stroke-width="1.8"/>' +
      '<g class="sweater"><g clip-path="url(#bpBody)"><path d="M10 104Q50 113 90 104V114H10Z" fill="#f3e3c3" stroke="#b9925a" stroke-width="1.6"/><path d="M18 106V113M26 108V115M34 109V116M42 110V117M50 110V117M58 110V117M66 109V116M74 108V115M82 106V113" stroke="#b9925a" stroke-width="1.5" stroke-linecap="round"/></g><path d="M24 83Q50 97 76 83L76 92Q50 106 24 92Z" fill="#f3e3c3" stroke="#b9925a" stroke-width="2" stroke-linejoin="round"/><path d="M31 87V96M38 90V99M45 92V101M52 92V101M59 90V99M66 87V96" stroke="#b9925a" stroke-width="1.6" stroke-linecap="round"/>' +
      '<ellipse cx="11" cy="88" rx="6.4" ry="5.4" fill="#f3e3c3" stroke="#b9925a" stroke-width="1.6"/><ellipse cx="89" cy="88" rx="6.4" ry="5.4" fill="#f3e3c3" stroke="#b9925a" stroke-width="1.6"/><path d="M6.5 86L15 90M6.5 90L15 94M85 90L93.5 86M85 94L93.5 90" stroke="#c0623a" stroke-width="1.6" stroke-linecap="round"/></g>' +
      '<path d="M15 85Q50 99 85 85L85 96Q50 110 15 96Z" fill="#ffd23f" stroke="#d9a400" stroke-width="2.2" stroke-linejoin="round"/><path d="M30 91V102M44 94V105M58 94V105M72 91V102" stroke="#e5533d" stroke-width="3.4" opacity=".85"/><path d="M66 96L76 95L80 118L68 116Z" fill="#ffd23f" stroke="#d9a400" stroke-width="2" stroke-linejoin="round"/><path d="M69 104L78 103M70 110L79 109" stroke="#e5533d" stroke-width="3"/>' +
      '<g class="beanie"><path d="M19 42C19 14 81 14 81 42Z" fill="#3b6fd8" stroke="#274fa8" stroke-width="2.4" stroke-linejoin="round"/><rect x="15" y="37" width="70" height="11" rx="5.5" fill="#fff" stroke="#d3d8ee" stroke-width="2"/><path d="M30 38V47M42 38V47M54 38V47M66 38V47" stroke="#d3d8ee" stroke-width="2"/><circle cx="50" cy="13" r="7.5" fill="#fff" stroke="#d3d8ee" stroke-width="2"/></g>' +
      '<g class="snowpile"><ellipse cx="50" cy="8" rx="15" ry="6" fill="#fff" stroke="#c7d3ea" stroke-width="1.6"/><ellipse cx="24" cy="37" rx="10" ry="4.4" fill="#fff" stroke="#c7d3ea" stroke-width="1.4"/><ellipse cx="76" cy="37" rx="10" ry="4.4" fill="#fff" stroke="#c7d3ea" stroke-width="1.4"/><ellipse cx="11" cy="81" rx="7" ry="3.2" fill="#fff"/><ellipse cx="89" cy="81" rx="7" ry="3.2" fill="#fff"/></g></g>' +
      // spring + autumn: broom, litter and a flower / leaf
      '<g class="s-sweep"><g class="litter"><ellipse class="lsA" cx="18" cy="112" rx="4.6" ry="2.4" /><ellipse class="lsB" cx="30" cy="114" rx="3.8" ry="2" /><ellipse class="lsA" cx="74" cy="114" rx="4.4" ry="2.2" /><ellipse class="lsB" cx="88" cy="111" rx="3.8" ry="2"/><ellipse class="lsA" cx="54" cy="115" rx="3.4" ry="1.8"/></g>' +
      '<g class="sfx"><ellipse class="lsA f1" cx="48" cy="110" rx="4.2" ry="2.2"/><ellipse class="lsB f2" cx="48" cy="110" rx="3.6" ry="2"/><ellipse class="lsA f3" cx="48" cy="110" rx="4.4" ry="2.4"/><ellipse class="lsB f4" cx="48" cy="110" rx="3.4" ry="1.8"/><ellipse class="lsA f5" cx="48" cy="110" rx="4" ry="2.2"/></g>' +
      '<g class="held bro" transform="translate(88,80)"><g class="brm"><path d="M0 34V-52" stroke="#a0702f" stroke-width="4.6" stroke-linecap="round"/><path d="M-9 22L9 22L15 36Q0 40 -15 36Z" fill="#e0b24a" stroke="#a87a22" stroke-width="2" stroke-linejoin="round"/><path d="M-6 26V36M0 26V38M6 26V36" stroke="#a87a22" stroke-width="1.6" stroke-linecap="round"/><path d="M-9 22H9" stroke="#8a5a2b" stroke-width="3.2" stroke-linecap="round"/>' + HAND + '</g></g>' +
      '<g class="crown-sp"><circle cx="30" cy="38" r="5.4" fill="#ff9fc0" stroke="#e0709a" stroke-width="1.6"/><circle cx="30" cy="38" r="1.8" fill="#ffe27a"/><circle cx="50" cy="33" r="6.4" fill="#fff" stroke="#d8c0e8" stroke-width="1.6"/><circle cx="50" cy="33" r="2.2" fill="#ffd23f"/><circle cx="70" cy="38" r="5.4" fill="#d7b6ff" stroke="#a884e0" stroke-width="1.6"/><circle cx="70" cy="38" r="1.8" fill="#ffe27a"/><path d="M22 44Q50 30 78 44" fill="none" stroke="#5fbf6a" stroke-width="2.6" stroke-linecap="round"/></g>' +
      '<g class="crown-au"><path d="M58 36Q70 26 80 34Q74 46 62 44Z" fill="#e0782b" stroke="#a8481a" stroke-width="2" stroke-linejoin="round"/><path d="M60 42Q68 36 76 34" stroke="#a8481a" stroke-width="1.6" fill="none"/></g></g></g>';
  }

  // Cleaning tools Boo drives along the pile on the bar: a snow blower (winter), a lawn mower (autumn) and a leaf blower (spring).
  function toolFront() {
    return '<g class="s-tool">' +
      '<g class="tl tl-blower" transform="translate(84,82)"><g class="tlv">' +
        '<path d="M6 12L-4 2" stroke="#555" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="2" y="8" width="32" height="18" rx="4" fill="#e5533d" stroke="#b83a28" stroke-width="2"/>' +
        '<path d="M28 8V-2Q28 -10 40 -12L54 -18" stroke="#8a2f22" stroke-width="6" fill="none" stroke-linecap="round"/>' +
        '<rect x="6" y="12" width="12" height="5" rx="2" fill="#ffd23f"/>' +
        '<circle cx="10" cy="29" r="5" fill="#333"/><circle cx="27" cy="29" r="5" fill="#333"/>' +
        '<g class="pfs" fill="#fff" stroke="#c7d3ea" stroke-width="1.2"><circle class="pf p1" cx="58" cy="-20" r="3.4"/><circle class="pf p2" cx="58" cy="-20" r="2.6"/><circle class="pf p3" cx="58" cy="-20" r="3.8"/><circle class="pf p4" cx="58" cy="-20" r="2.2"/></g>' +
      '</g></g>' +
      '<g class="tl tl-mower" transform="translate(84,86)"><g class="tlv">' +
        '<path d="M4 10L-8 -6" stroke="#555" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="2" y="10" width="34" height="14" rx="4" fill="#3f9a4c" stroke="#25652f" stroke-width="2"/>' +
        '<rect x="-2" y="4" width="14" height="9" rx="3" fill="#2d7a39" stroke="#25652f" stroke-width="1.6"/>' +
        '<circle cx="9" cy="27" r="5" fill="#333"/><circle cx="29" cy="27" r="5" fill="#333"/>' +
        '<g class="bld"><path d="M32 24h12M38 18v12" stroke="#cfd6e0" stroke-width="3" stroke-linecap="round"/></g>' +
        '<g class="lvs"><ellipse class="lv l1" cx="44" cy="20" rx="3.6" ry="2" fill="#d9772b"/><ellipse class="lv l2" cx="44" cy="20" rx="3.2" ry="1.8" fill="#c2452d"/><ellipse class="lv l3" cx="44" cy="20" rx="3.8" ry="2" fill="#e0a526"/><ellipse class="lv l4" cx="44" cy="20" rx="3" ry="1.7" fill="#9c5a22"/></g>' +
      '</g></g>' +
      '<g class="tl tl-leaf" transform="translate(80,76)"><g class="tlv">' +
        '<rect x="2" y="6" width="18" height="16" rx="5" fill="#ff7aa8" stroke="#d6578a" stroke-width="2"/>' +
        '<rect x="16" y="10" width="34" height="8" rx="4" fill="#d6578a" stroke="#a83d69" stroke-width="1.6"/>' +
        '<path d="M8 6L2 -2" stroke="#555" stroke-width="3" stroke-linecap="round"/>' +
        '<g class="pts"><ellipse class="pt q1" cx="52" cy="14" rx="4" ry="2.2" fill="#ff9fc0"/><ellipse class="pt q2" cx="52" cy="14" rx="3.4" ry="2" fill="#fff" stroke="#e6d0ee" stroke-width=".8"/><ellipse class="pt q3" cx="52" cy="14" rx="4.2" ry="2.3" fill="#ffd0e0"/><ellipse class="pt q4" cx="52" cy="14" rx="3.2" ry="1.8" fill="#ffdf7a"/></g>' +
      '</g></g>' +
    '</g>';
  }

  var mkN = 0;
  function markup() { var n = ++mkN; return markup0().replace(/bpBody|bpSh|bpLens/g, function (m) { return m + n; }); }
  function markup0() {
    return '<svg class="bp-svg" viewBox="0 0 100 120" data-x="idle" aria-hidden="true"><defs><clipPath id="bpBody"><path d="' + BODY + '"/></clipPath></defs>' +
      '<ellipse class="shadow" cx="50" cy="112" rx="30" ry="3.6" fill="#000" opacity=".12"/>' +
      // treadmill (behind Boo)
      '<g class="tm"><rect x="102" y="56" width="5" height="54" rx="2" fill="#4a4a5c"/><rect x="90" y="38" width="30" height="22" rx="5" fill="#2c2c3a"/><rect x="93" y="41" width="24" height="12" rx="2.5" fill="#14213d"/><text class="tmv" x="105" y="51" text-anchor="middle" font-family="Consolas,monospace" font-weight="700" font-size="9" fill="#7CFFB2">4.0</text><circle cx="97" cy="57" r="1.8" fill="#ff6b6b"/><circle cx="105" cy="57" r="1.8" fill="#ffd86b"/><circle cx="113" cy="57" r="1.8" fill="#7CFFB2"/>' +
      '<rect x="-14" y="106" width="128" height="12" rx="6" fill="#3a3a4c"/><rect x="-8" y="107.5" width="116" height="7" rx="3.5" fill="#6e6e82"/><path class="belt" d="M-6 111H106" stroke="#a4a4bb" stroke-width="3" fill="none"/></g>' +
      seaBehind() +
      '<g class="pil"><ellipse cx="22" cy="90" rx="17" ry="22" fill="#fff" stroke="#d9d5f5" stroke-width="2.4"/><path d="M14 78Q10 90 14 102" stroke="#ece9fb" stroke-width="3" fill="none" stroke-linecap="round"/></g>' +
      '<g class="fig"><g class="lean"><g class="fig2">' +
      '<path d="' + BODY + '" fill="#CECBF6" stroke="#B9B4F0" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M25 56C25 47 32 41 42 38" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/>' +
      '<g class="feet"><g class="ft ft1"><ellipse cx="34" cy="108" rx="12" ry="5.6" fill="#fff" stroke="#B9B4F0" stroke-width="2"/><path d="M25 108h18" stroke="#e24b4a" stroke-width="2.6" stroke-linecap="round"/></g><g class="ft ft2"><ellipse cx="66" cy="108" rx="12" ry="5.6" fill="#fff" stroke="#B9B4F0" stroke-width="2"/><path d="M57 108h18" stroke="#e24b4a" stroke-width="2.6" stroke-linecap="round"/></g></g>' +
      '<g class="eyes"><g class="eye"><g class="look"><ellipse cx="34" cy="62" rx="6.8" ry="8" fill="#26215c"/><circle cx="36.2" cy="59" r="2.8" fill="#fff"/><circle cx="31.8" cy="65" r="1.4" fill="#fff"/></g></g>' +
      '<g class="eye"><g class="look"><ellipse cx="66" cy="62" rx="6.8" ry="8" fill="#26215c"/><circle cx="68.2" cy="59" r="2.8" fill="#fff"/><circle cx="63.8" cy="65" r="1.4" fill="#fff"/></g></g></g>' +
      '<g class="eyes-happy" fill="none" stroke="#26215c" stroke-width="3" stroke-linecap="round"><path d="M27.5 64Q34 54 40.5 64"/><path d="M59.5 64Q66 54 72.5 64"/></g>' +
      '<g class="eyes-strain" fill="none" stroke="#26215c" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M28 55L41 62L28 69"/><path d="M72 55L59 62L72 69"/></g>' +
      '<g class="eyes-shut" fill="none" stroke="#26215c" stroke-linecap="round"><path d="M27.6 62.6Q34 69.4 40.4 62.6" stroke-width="2.4"/><path d="M59.6 62.6Q66 69.4 72.4 62.6" stroke-width="2.4"/><path d="M29.8 66L28.4 68.2M34 68V70.4M38.2 66L39.6 68.2M61.8 66L60.4 68.2M66 68V70.4M70.2 66L71.6 68.2" stroke-width="1.4"/></g>' +
      '<g class="brow bL"><path d="M26 51Q34 46 42 50" fill="none" stroke="#26215c" stroke-width="2.4" stroke-linecap="round"/></g>' +
      '<g class="brow bR"><path d="M58 50Q66 46 74 51" fill="none" stroke="#26215c" stroke-width="2.4" stroke-linecap="round"/></g>' +
      '<ellipse class="cheek" cx="23" cy="73" rx="5.6" ry="3.6" fill="#ffb3c7"/><ellipse class="cheek" cx="77" cy="73" rx="5.6" ry="3.6" fill="#ffb3c7"/>' +
      '<path class="mo mo-smile" d="M44 72Q50 79 56 72" fill="none" stroke="#26215c" stroke-width="2.6" stroke-linecap="round"/>' +
      '<g class="mo mo-happy"><path d="M42 70Q50 70 58 70Q57 83 50 83Q43 83 42 70Z" fill="#26215c" stroke="#26215c" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="50" cy="79.6" rx="4.4" ry="2.8" fill="#ff8fa8"/></g>' +
      '<ellipse class="mo mo-o" cx="50" cy="75" rx="4.2" ry="5.4" fill="#26215c"/>' +
      '<g class="mo mo-yawn"><ellipse cx="50" cy="76" rx="7" ry="9" fill="#26215c"/><ellipse cx="50" cy="82" rx="4.6" ry="3.2" fill="#ff8fa8"/></g>' +
      '<g class="mo mo-shout"><path d="M37 67Q50 64 63 67Q61 92 50 92Q39 92 37 67Z" fill="#26215c" stroke="#26215c" stroke-width="2" stroke-linejoin="round"/><ellipse cx="50" cy="86" rx="7" ry="4.6" fill="#ff8fa8"/></g>' +
      '<path class="mo mo-flat" d="M45 74Q50 76 55 74" fill="none" stroke="#26215c" stroke-width="2.6" stroke-linecap="round"/>' +
      '<ellipse class="mo mo-sleep" cx="50" cy="75" rx="2.8" ry="3.2" fill="#26215c"/>' +
      '<g class="mo mo-teeth"><rect x="42" y="71" width="16" height="9" rx="3" fill="#fff" stroke="#26215c" stroke-width="2.2"/><path d="M50 71V80M46 71V80M54 71V80" stroke="#26215c" stroke-width="1.1"/></g>' +
      '<g class="cap-g"><path d="M17 50C20 14 64 6 82 34Z" fill="#4b4fb5" stroke="#2f3180" stroke-width="2.5" stroke-linejoin="round"/><path d="M17 50Q50 40 82 34" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/><circle cx="86" cy="32" r="6.5" fill="#ffd86b" stroke="#c99a1d" stroke-width="1.6"/></g>' +
      '<g class="band"><path d="M15 46Q50 34 85 46" fill="none" stroke="#e24b4a" stroke-width="6.5" stroke-linecap="round"/><path d="M84 44L97 37M84 46L98 52" fill="none" stroke="#e24b4a" stroke-width="4" stroke-linecap="round"/></g>' +
      '<g class="towel-g"><rect x="22" y="85" width="56" height="8" rx="4" fill="#fff" stroke="#7fd6ff" stroke-width="2"/><rect x="57" y="88" width="12" height="22" rx="4" fill="#fff" stroke="#7fd6ff" stroke-width="2"/><path d="M60 96H66M60 102H66" stroke="#7fd6ff" stroke-width="2"/></g>' +
      '<g class="sw"><path class="s1" d="M89 50q4 7 0 11q-4 -4 0 -11" fill="#85b7eb" stroke="#378add" stroke-width="1"/><path class="s2" d="M9 54q4 7 0 11q-4 -4 0 -11" fill="#85b7eb" stroke="#378add" stroke-width="1"/><path class="s3" d="M78 40q3 5 0 8q-3 -3 0 -8" fill="#85b7eb" stroke="#378add" stroke-width="1"/><path class="s4" d="M20 44q3 6 0 9q-3 -3 0 -9" fill="#85b7eb" stroke="#378add" stroke-width="1"/><path class="s5" d="M92 66q3 6 0 9q-3 -3 0 -9" fill="#85b7eb" stroke="#378add" stroke-width="1"/><path class="s6" d="M5 70q3 6 0 9q-3 -3 0 -9" fill="#85b7eb" stroke="#378add" stroke-width="1"/></g>' +
      '<g class="bar"><rect x="-8" y="87" width="116" height="6" rx="3" fill="#6b6b7c"/><rect x="-13" y="74" width="9" height="32" rx="3" fill="#2c2c3a"/><rect x="-5" y="78" width="7" height="24" rx="2.5" fill="#4a4a5c"/><rect x="104" y="74" width="9" height="32" rx="3" fill="#2c2c3a"/><rect x="98" y="78" width="7" height="24" rx="2.5" fill="#4a4a5c"/></g>' +
      '<g class="arm armL"><g class="dbh">' + dumbbell(1, 77.5) + '</g><ellipse cx="11" cy="82" rx="7.4" ry="5.6" fill="#CECBF6" stroke="#B9B4F0" stroke-width="2.2"/></g>' +
      '<g class="arm armR"><g class="dbh">' + dumbbell(79, 77.5) + '</g><ellipse cx="89" cy="82" rx="7.4" ry="5.6" fill="#CECBF6" stroke="#B9B4F0" stroke-width="2.2"/></g>' +
      seaFront() + toolFront() +
      '</g></g></g>' +
      '<g class="dbf">' + dumbbell(-8, 100) + dumbbell(88, 100) + '</g>' +
      '<g class="blk"><g class="blk2"><path d="M112 56Q112 50 106 50L80 50Q70 50 70 60Q64 66 70 72Q64 78 70 84Q64 90 70 96Q64 102 70 108Q70 116 80 116L106 116Q112 116 112 110Z" fill="#ffb7c5" stroke="#f08fa5" stroke-width="2.4" stroke-linejoin="round"/><path d="M88 54V112M100 54V112" stroke="#fff" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round" opacity=".9"/><path d="M82 83c0-3 4-4 5-1c1-3 5-2 5 1c0 3-5 6-5 6s-5-3-5-6z" fill="#fff" opacity=".95"/></g></g>' +
      '<g class="zz"><text class="z1" x="30" y="42">Z</text><text class="z2" x="30" y="42">z</text><text class="z3" x="30" y="42">Z</text></g>' +
      '</svg>';
  }

  // ---------------------------------------------------------------- layout: the sidebar corners (never the note)
  function zone() {
    var vw = window.innerWidth, vh = window.innerHeight, rail = document.querySelector('aside.rail');
    if (rail && rail.offsetParent !== null) {
      var r = rail.getBoundingClientRect();
      if (r.width >= 170 && r.width < vw * 0.6 && r.height > 260) {
        var f = document.getElementById('railFoot'), fr = f && f.offsetParent !== null ? f.getBoundingClientRect() : null;
        return { l: r.left + 6, r: r.right - 6, t: r.top + 46, b: fr ? fr.top + 3 : r.bottom - 8 };
      }
    }
    return { l: 8, r: Math.min(vw - 8, 320), t: Math.min(90, vh * 0.15), b: vh - 8 };
  }
  // Boo stays on the bottom edge of the sidebar (left, middle, right): above the footer buttons, never over the note.
  function spots() {
    var z = zone(), yb = Math.max(z.t + H + 10, z.b - H), xr = z.r - W, xm = (z.l + xr) / 2;
    return [{ x: z.l, y: yb }, { x: xm, y: yb }, { x: xr, y: yb }];
  }
  function goto(x, y, ms, ease) {
    root.style.transition = ms ? 'transform ' + ms + 'ms ' + (ease || 'cubic-bezier(.4,.1,.3,1)') : 'none';
    root.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    pos = { x: x, y: y };
  }
  function freeze() {
    var r = root.getBoundingClientRect();
    goto(r.left, r.top, 0);
    var S = spots(), b = 0, bd = 1e9;
    S.forEach(function (p, i) { var d = Math.hypot(p.x - r.left, p.y - r.top); if (d < bd) { bd = d; b = i; } });
    spotIdx = b;
    moving = false;
  }
  function relayout() {
    if (!on || !root || moving || locked || free) return;
    var S = spots()[spotIdx];
    if (Math.abs(pos.x - (S.x + off)) > 2 || Math.abs(pos.y - S.y) > 2) goto(S.x + off, S.y, 0);
  }

  // ---------------------------------------------------------------- tiny helpers
  var GYM = ['band', 'shoes', 'tread', 'run', 'fast', 'sweat', 'dbfloor', 'dbhand', 'pick', 'curl', 'press', 'barb', 'lift', 'towel', 'tired'];
  function cls(c, v) { svg.classList.toggle(c, v === undefined ? true : v); }
  function face(x) { svg.dataset.x = x; }
  function clearGym() { GYM.forEach(function (c) { svg.classList.remove(c); }); svg.style.setProperty('--rs', '.34s'); }
  function setStatus(t) { root.setAttribute('data-state', t); }
  function run(fn) {
    var my = ++token;
    var w = function (ms) { return new Promise(function (res, rej) { setTimeout(function () { my === token ? res() : rej(CANCEL); }, ms); }); };
    freeze();
    clearTimeout(wakeT);
    ['walk', 'slow', 'rub', 'stretch', 'wave', 'cover'].forEach(function (c) { svg.classList.remove(c); });
    clearGym();
    tracking = false;
    return fn(w, my).catch(function (e) { if (e !== CANCEL) console.error(e); });
  }
  function say(t, ms) {
    if (!talk) return;
    clearTimeout(bubT);
    var z = zone();
    bub.textContent = t;
    bub.classList.toggle('left', pos.x + W / 2 > (z.l + z.r) / 2);
    bub.classList.add('on');
    bubT = setTimeout(function () { bub.classList.remove('on'); }, ms || 1800);
  }
  function hush() { clearTimeout(bubT); bub.classList.remove('on'); }
  function lookAt(px, py) {
    var cx = pos.x + 48, cy = pos.y + 58, dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160);
    svg.style.setProperty('--lx', (dx / d * k * 3.4).toFixed(2));
    svg.style.setProperty('--ly', (dy / d * k * 3).toFixed(2));
  }
  function lookAway() { svg.style.setProperty('--lx', 0); svg.style.setProperty('--ly', 0); }
  function tilt(d) { svg.style.setProperty('--tilt', d + 'deg'); }
  function hopOnce() { if (reduced()) return; fig2.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-16px) scale(.96,1.06)' }, { transform: 'translateY(0) scale(1.06,.94)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out' }); }
  function twirl() { if (reduced()) return; fig2.animate([{ transform: 'rotate(0) translateY(0)' }, { transform: 'rotate(180deg) translateY(-14px)' }, { transform: 'rotate(360deg) translateY(0)' }], { duration: 700, easing: 'ease-in-out' }); }

  async function step(w, p, speed) {
    var d = Math.hypot(p.x - pos.x, p.y - pos.y), ms = Math.max(500, d / (0.2 * speed));
    tilt(p.x > pos.x + 1 ? 7 : p.x < pos.x - 1 ? -7 : 0);
    lookAt(p.x + 48, p.y + 58);
    moving = true; goto(p.x, p.y, ms);
    await w(ms);
    moving = false;
  }
  async function walkTo(w, target, speed) {
    speed = speed || 1;
    free = false; cls('flying', false);
    var S = spots(), i = spotIdx;
    cls('walk');
    if (Math.hypot(S[i].x + off - pos.x, S[i].y - pos.y) > 3) { off = 0; await step(w, S[i], speed); }
    off = 0;
    var dir = target > i ? 1 : -1;
    while (i !== target) { i += dir; S = spots(); await step(w, S[i], speed); spotIdx = i; }
    cls('walk', false); tilt(0); lookAway();
  }

  // ---------------------------------------------------------------- roaming
  async function gag(w) {
    var g = Math.floor(rand(0, 6));
    if (g === 0) { cls('wave'); say('hi!', 1500); await w(1700); cls('wave', false); }
    else if (g === 1) { face('happy'); hopOnce(); say('hehe', 1300); await w(1400); face('idle'); }
    else if (g === 2) { var p = pos, o = [[-120, 0], [160, -30], [0, -100]]; for (var i = 0; i < o.length; i++) { lookAt(p.x + 48 + o[i][0], p.y + 58 + o[i][1]); await w(650); } lookAway(); await w(300); }
    else if (g === 3) { say('\u266a la la la', 2200); face('happy'); await w(2300); face('idle'); }
    else if (g === 4) { cls('cover'); say('Peek-a...', 1100); await w(1200); cls('cover', false); face('happy'); say('boo!', 1000); hopOnce(); await w(1100); face('idle'); }
    else { face('happy'); twirl(); await w(800); face('idle'); }
  }
  // Nature: a ghost floats. Boo drifts to a few random places all over the window (click-through while he is up there, so he never blocks the note).
  async function flyAround(w) {
    var hops = 1 + Math.floor(rand(0, 3));
    free = true; cls('flying'); cls('walk', false);
    for (var i = 0; i < hops; i++) {
      var vw = window.innerWidth, vh = window.innerHeight;
      var p = { x: rand(8, Math.max(9, vw - W - 8)), y: rand(56, Math.max(57, vh - H - 60)) };
      var d = Math.hypot(p.x - pos.x, p.y - pos.y), ms = Math.max(1400, d * 4.2);
      tilt(p.x > pos.x + 1 ? 8 : -8); lookAt(p.x + 48, p.y + 58);
      moving = true; goto(p.x, p.y, ms, 'cubic-bezier(.45,.05,.55,.95)');
      await w(ms); moving = false;
      tilt(0); lookAway();
      if (i < hops - 1) await w(rand(500, 1400));
    }
  }
  async function roamSeq(w) {
    st = 'roaming'; setStatus('roaming'); face('idle'); cls('lying', false); cls('cap', false); cls('blanket', false); lookAway();
    while (true) {
      await w(rand(3500, 6500));
      if (!season && Date.now() >= nextGym && Date.now() - lastInput > 10000 && !reduced()) { await gymSeq(w); continue; }   // workouts are for the plain themes; in a season theme he plays that season's role
      await gag(w);
      await w(rand(700, 1500));
      if (season === 'winter') continue;            // winter: he stays put, and only paces on his own schedule (seaTick)
      await walkTo(w, Math.floor(rand(0, 3)), 1);   // stays on the sidebar's bottom edge (flyAround used to drift over the note and the note list)
    }
  }

  // ---------------------------------------------------------------- typing: come and watch
  function taCaret(ta) {
    try {
      var cs = getComputedStyle(ta), d = document.createElement('div'), s = document.createElement('span');
      ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'textTransform', 'textIndent', 'tabSize', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'boxSizing', 'width'].forEach(function (k) { d.style[k] = cs[k]; });
      d.style.cssText += ';position:absolute;visibility:hidden;top:0;left:-9999px;white-space:pre-wrap;word-wrap:break-word;overflow:hidden;';
      d.textContent = ta.value.slice(0, ta.selectionStart || 0);
      s.textContent = '\u200b'; d.appendChild(s); document.body.appendChild(d);
      var r = ta.getBoundingClientRect(), x = r.left + s.offsetLeft - ta.scrollLeft, y = r.top + s.offsetTop - ta.scrollTop;
      d.remove();
      return { x: Math.max(r.left, Math.min(r.right, x)), y: Math.max(r.top, Math.min(r.bottom, y)) + 8 };
    } catch (e) { var b = ta.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + 20 }; }
  }
  function caretPoint(el) {
    el = el || document.activeElement;
    if (el && el.tagName === 'TEXTAREA') return taCaret(el);
    if (el && el.tagName === 'INPUT') { var b = el.getBoundingClientRect(); return { x: b.left + Math.min(b.width, 40 + (el.value || '').length * 7), y: b.top + b.height / 2 }; }
    try { var s = getSelection(); if (s.rangeCount) { var r = s.getRangeAt(0).cloneRange(); r.collapse(false); var rc = r.getClientRects()[0]; if (rc && (rc.top || rc.left)) return { x: rc.left, y: rc.top + 10 }; } } catch (e) { }
    if (el && el.getBoundingClientRect) { var q = el.getBoundingClientRect(); return { x: q.left + 30, y: q.top + 14 }; }
    return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  }
  function nearestSpot(p) { var S = spots(), b = 0, bd = 1e9; S.forEach(function (s, i) { var d = Math.hypot(s.x + 48 - p.x, s.y + 58 - p.y); if (d < bd) { bd = d; b = i; } }); return b; }
  function trackCaret() { if (!tracking) return; var c = caretPoint(); lookAt(c.x, c.y); tilt(c.x > pos.x + 48 ? 5 : -5); }

  async function wakeSeq(w) {
    if (svg.classList.contains('lying') || svg.classList.contains('blanket')) {
      st = 'waking'; setStatus('waking'); face('wow'); say('!?', 1000); hopOnce(); cls('blanket-off');
      await w(520);
      cls('blanket', false); cls('blanket-off', false); cls('lying', false);
      await w(650); cls('cap', false);
    } else { cls('cap', false); cls('lying', false); cls('blanket', false); }
    if (free) { free = false; spotIdx = nearestSpot({ x: pos.x + 48, y: pos.y + 58 }); var S0 = spots()[spotIdx]; off = 0; cls('flying', false); goto(S0.x, S0.y, 800, 'ease-in-out'); await w(850); }
    if (off) { var S = spots()[spotIdx]; off = 0; goto(S.x, S.y, 400); await w(420); }
  }
  async function watchSeq(w) {
    await wakeSeq(w);
    st = 'watching'; setStatus('watching'); face('read');
    var c = caretPoint();
    await walkTo(w, nearestSpot(c), 1.3);
    face('read'); tracking = true; trackCaret();
    if (!typingSession) { typingSession = true; say(['Ooh, what are you writing?', 'Ooh! Tell me more...', 'I am reading along!'][Math.floor(rand(0, 3))], 2200); }
  }

  // ---------------------------------------------------------------- 3 s of silence: sleepy, corner, blanket
  async function sleepSeq(w) {
    typingSession = false; st = 'sleepy'; setStatus('sleepy'); tracking = false;
    tilt(0); lookAway(); svg.style.setProperty('--ly', 2);
    face('sleepy'); cls('rub'); say('So sleepy...', 1500); await w(1600);
    cls('rub', false); face('yawn'); cls('stretch'); say('*yaaawn*', 1600); await w(1700); cls('stretch', false); face('sleepy');
    cls('slow'); await walkTo(w, 0, 0.55); cls('slow', false);
    say('Night night...', 1500); cls('cap'); await w(650);
    cls('lying'); await w(900);
    cls('blanket'); await w(800);
    face('asleep'); st = 'sleeping'; setStatus('sleeping');
    wakeT = setTimeout(function () {                      // he sleeps a while, then wakes on his own
      if (st === 'sleeping' && !locked) run(async function (w2) { await wakeSeq(w2); face('yawn'); cls('stretch'); say('Good morning!', 1800); await w2(1700); cls('stretch', false); await roamSeq(w2); });
    }, rand(70, 130) * 1000);
  }

  // ---------------------------------------------------------------- workout: treadmill, dumbbells, barbell (about 80 s)
  function setSpeed(v) { var t = svg.querySelector('.tmv'); if (t) t.textContent = v.toFixed(1); }
  async function counter(w, n, ms) { for (var i = 1; i <= n; i++) { say(String(i), ms - 100); await w(ms); } }
  async function gymSeq(w) {
    clearGym(); await wakeSeq(w);
    st = 'gym'; setStatus('workout'); tracking = false; typingSession = false; lookAway(); tilt(0);
    nextGym = Date.now() + rand(300, 540) * 1000;
    var bi = 0;
    await walkTo(w, bi, 1.1);
    off = 16; var S = spots()[bi]; goto(S.x + off, S.y, 500); await w(550);
    // warm up
    face('happy'); cls('band'); hopOnce(); say('Workout time!', 1700); await w(1800);
    for (var i = 0; i < 3; i++) { cls('stretch'); await w(700); cls('stretch', false); await w(500); }
    // treadmill: jog, sprint, cool down
    cls('shoes'); cls('tread'); setSpeed(3.0); await w(900);
    cls('run'); face('idle'); say('Jogging!', 1400);
    for (var k = 0; k < 16; k++) { setSpeed(4 + k * 0.25); await w(500); }
    cls('fast'); svg.style.setProperty('--rs', '.22s'); cls('sweat'); face('pant'); say('Faster!', 1400);
    for (k = 0; k < 24; k++) { setSpeed(8 + Math.min(4, k * 0.4)); await w(500); }
    svg.style.setProperty('--rs', '.4s'); cls('fast', false); say('Cool down...', 1400);
    for (k = 0; k < 12; k++) { setSpeed(Math.max(3, 7 - k * 0.4)); await w(500); }
    cls('run', false); face('pant'); cls('tired'); say('Phew!', 1600); await w(1700);
    cls('tired', false); cls('tread', false); await w(500);
    // dumbbells: pick up, 10 curls, 6 presses
    cls('dbfloor'); await w(900);
    cls('pick'); face('read'); await w(700);
    cls('dbhand'); cls('dbfloor', false); cls('pick', false); await w(600);
    face('strain'); say('Curls!', 900); await w(900);
    cls('curl'); await counter(w, 10, 1300); await w(700); cls('curl', false);
    face('strain'); say('Overhead press!', 1000); await w(1000);
    cls('press'); await counter(w, 6, 1800); await w(300); cls('press', false);
    cls('dbhand', false); cls('dbfloor'); face('pant'); say('Phew!', 1400); await w(1500);
    // barbell: three heavy reps
    cls('dbfloor', false); cls('barb'); face('read'); say('The big one...', 1300); await w(1400);
    face('strain'); cls('lift'); await counter(w, 3, 2600); await w(300);
    cls('lift', false); cls('barb', false); face('pant'); hopOnce(); say('Thud!', 1000); await w(1300);
    // cool down
    cls('towel'); face('happy'); cls('rub'); await w(1600); cls('rub', false); say('Great workout! \u2665', 2600); hopOnce(); await w(2700);
    clearGym(); off = 0; S = spots()[bi]; goto(S.x, S.y, 500); await w(550);
  }

  // ---------------------------------------------------------------- BOO!
  function shake() { if (reduced()) return; var fr = [{ transform: 'translate(0,0)' }, { transform: 'translate(-9px,5px)' }, { transform: 'translate(8px,-6px)' }, { transform: 'translate(-6px,-4px)' }, { transform: 'translate(5px,4px)' }, { transform: 'translate(0,0)' }]; Array.prototype.forEach.call(document.querySelectorAll('header.top, aside.rail, main.desk'), function (el) { el.animate(fr, { duration: 420 }); }); }
  function burst(cx, cy) {
    var cols = ['#ffc933', '#ff7ab6', '#7fd6ff', '#b79bff', '#7be0a1'], g = ['\u2726', '\u2727', '\u2665'];
    for (var i = 0; i < 18; i++) {
      var s = document.createElement('div'); s.className = 'bp-spark'; s.textContent = g[i % 3]; s.style.left = cx + 'px'; s.style.top = cy + 'px'; s.style.color = cols[i % 5];
      document.body.appendChild(s);
      var a = i / 18 * Math.PI * 2, d = rand(160, 330);
      s.animate([{ transform: 'translate(0,0) scale(.4)' }, { transform: 'translate(' + Math.cos(a) * d + 'px,' + Math.sin(a) * d + 'px) scale(1.5) rotate(200deg)', opacity: 0 }], { duration: rand(800, 1200), easing: 'ease-out' }).onfinish = (function (el) { return function () { el.remove(); }; })(s);
    }
  }
  async function scareSeq(w, variant) {
    free = false; cls('flying', false); locked = true; st = 'scare'; setStatus('scare'); clearTimeout(sleepT); hush(); tracking = false; typingSession = false;
    document.body.classList.add('bp-scare');
    cls('lying', false); cls('cap', false); cls('blanket', false); cls('blanket-off', false); clearGym(); off = 0; tilt(0); lookAway();
    var vw = window.innerWidth, vh = window.innerHeight, cx = vw / 2 - W / 2, cy = vh * 0.78 - 103;
    sc.getAnimations().forEach(function (a) { a.cancel(); }); sc.style.transform = '';
    if (variant === 'peek') {
      cls('cover'); face('idle'); sc.style.transform = 'scale(1.5)';
      goto(vw + 30, cy, 0); await w(60); goto(vw - W * 0.85, cy, 800, 'cubic-bezier(.3,1.3,.5,1)'); await w(900);
      say('Peek-a...', 1300); bub.classList.add('left'); await w(1200);
      face('wow'); cls('cover', false); hush(); await w(500);
    } else if (variant === 'drop') {
      face('wow'); sc.style.transform = 'scale(1.2)'; goto(cx, -140, 0); await w(80);
      goto(cx, cy * 0.55, 380, 'cubic-bezier(.3,1.2,.5,1)'); await w(420); say('Boo...', 900); await w(700);
    } else { goto(cx, vh + 70, 0); face('wow'); await w(80); }
    dim.classList.add('on'); face('shout'); word.className = ''; word.textContent = variant === 'drop' ? 'BOO BOO!!' : 'BOO!';
    goto(cx, cy, variant === 'peek' ? 330 : 420, 'cubic-bezier(.2,1.5,.4,1)');
    sc.animate([{ transform: variant === 'peek' ? 'scale(1.5)' : 'scale(.7) rotate(-8deg)' }, { transform: 'scale(2.8) rotate(5deg)' }, { transform: 'scale(2.4) rotate(0deg)' }], { duration: 480, easing: 'ease-out', fill: 'forwards' });
    await w(200); shake(); if (variant === 'drop') { await w(260); shake(); burst(vw / 3, cy + 40); burst(vw * 2 / 3, cy + 40); }
    txt.style.top = Math.max(16, vh * 0.78 - 2.4 * H - 185) + 'px'; txt.style.display = 'block';
    txt.animate([{ transform: 'scale(0) rotate(-20deg)' }, { transform: 'scale(1.25) rotate(6deg)' }, { transform: 'scale(1) rotate(-2deg)' }], { duration: 420, easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'forwards' });
    burst(vw / 2, cy + 60); await w(1500);
    face('happy'); word.className = 'small'; word.textContent = variant === 'drop' ? 'hehe, double gotcha!' : 'hehe, gotcha!'; hopOnce(); await w(1500);
    txt.style.display = 'none'; dim.classList.remove('on');
    var S = spots(), ni = nearestSpot({ x: cx + 48, y: cy + 58 });
    sc.animate([{ transform: 'scale(2.4)' }, { transform: 'scale(1)' }], { duration: 600, easing: 'ease-in-out', fill: 'forwards' });
    goto(S[ni].x, S[ni].y, 650); await w(700);
    sc.getAnimations().forEach(function (a) { a.cancel(); }); sc.style.transform = ''; spotIdx = ni;
    face('happy'); cls('cover', false); say('hehe!', 1400); await w(1500);
    finishScare();
  }
  function finishScare() {
    locked = false; document.body.classList.remove('bp-scare');
    if (Date.now() - lastInput < 3000) { run(watchSeq); armSleep(); } else run(roamSeq);
  }
  function abortScare() {                                   // a scare cut short (Boo switched off): tidy the screen
    locked = false; document.body.classList.remove('bp-scare');
    if (dim) dim.classList.remove('on');
    if (txt) txt.style.display = 'none';
    if (sc) { sc.getAnimations().forEach(function (a) { a.cancel(); }); sc.style.transform = ''; }
  }
  function canScare() { return on && !held && cfg.scare && !locked && !document.hidden && !document.body.classList.contains('zen') && !reduced() && !document.querySelector('dialog[open]'); }

  // ---------------------------------------------------------------- input and schedule
  // Boo no longer sleeps: when you stop typing he just goes back to roaming.
  function armSleep() { clearTimeout(sleepT); sleepT = setTimeout(function () { if (!locked && st === 'watching') run(async function (w) { typingSession = false; tracking = false; await roamSeq(w); }); }, 3000); }
  function isTyping(e) {
    var t = e.target; if (!t) return false;
    if (t.tagName === 'TEXTAREA') return true;
    if (t.tagName === 'INPUT') return /^(text|search|)$/.test(t.type || '');
    return !!t.isContentEditable;
  }
  function onInput(e) {
    if (!on || held || !isTyping(e)) return;
    lastInput = Date.now();
    if (reduced()) return;
    if (st === 'gym') { var gc = caretPoint(e.target); lookAt(gc.x, gc.y); setTimeout(lookAway, 900); return; }   // keeps working out, just peeks
    armSleep();
    if (locked) return;
    if (st !== 'watching') { run(watchSeq); return; }
    if (tracking) {
      trackCaret();
      if (e.data === ' ' || e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') hopOnce();
      if (e.inputType === 'insertParagraph' || e.inputType === 'insertLineBreak') { face('happy'); setTimeout(function () { if (st === 'watching') face('read'); }, 700); }
      else if (Math.random() < 0.05) { face('happy'); setTimeout(function () { if (st === 'watching') face('read'); }, 650); }
    }
  }
  var cleanBusy = false;
  function poke() {
    if (locked || held) return;
    if (justDragged) { justDragged = false; return; }
    if (st === 'gym') { say('Not now, I am working out!', 1800); return; }
    if (st === 'sleeping' || st === 'sleepy') { run(async function (w) { await wakeSeq(w); face('happy'); say('Oh! Hi!', 1400); hopOnce(); await w(1500); await roamSeq(w); }); return; }
    if (season === 'rainy') rainTap();
    // Tap Boo: 3 taps within 3 seconds = BOO! pop-up. 5 taps within 3 seconds = the bigger BOO BOO! drop-in.
    if (on && !reduced() && !document.hidden && !document.body.classList.contains('zen') && !document.querySelector('dialog[open]')) {
      var now = Date.now();
      tapTimes = tapTimes.filter(function (t) { return now - t < TAP_WINDOW; }); tapTimes.push(now);
      if (tapTimes.length >= 5) {
        clearTimeout(tapTimer); tapTimes = [];
        run(function (w) { return scareSeq(w, 'drop'); });
        return;
      }
      if (tapTimes.length === 1 && (season === 'spring' || season === 'autumn' || season === 'winter') && !cleanBusy && window.Weather && Weather.pile) {
        // one tap on Boo = clean up now (broom for leaves and petals, snow blower for snow); a quick 3rd tap still gives the BOO! scare
        var amount = Weather.pile();
        if (amount < .06) { face('happy'); say(season === 'winter' ? 'No snow to clear yet!' : 'Nothing to sweep yet!', 1600); }
        else run(async function (w) { cleanBusy = true; try { await cleanSeq(w); await roamSeq(w); } finally { cleanBusy = false; } });
      }
      if (tapTimes.length >= 3) {                       // wait a moment: more taps may be coming for the bigger one
        clearTimeout(tapTimer);
        tapTimer = setTimeout(function () { tapTimes = []; if (!locked && !held) run(function (w) { return scareSeq(w, Math.random() < 0.5 ? 'pop' : 'peek'); }); }, 500);
        return;
      }
    }
    if (season === 'summer') { heat = Math.min(14, heat + 1.4); renderTemp(); face('wow'); say(heat > 8 ? 'So HOT!!' : heat > 4 ? 'Getting hotter...' : 'Phew, warm!', 1400); setTimeout(function () { if (st === 'roaming') face('idle'); else if (st === 'watching') face('read'); }, 1300); return; }
    face('happy'); hopOnce(); say(['hehe!', 'That tickles!', 'Boo!', 'Hi hi!'][Math.floor(rand(0, 4))], 1400);
    setTimeout(function () { if (st === 'roaming') face('idle'); else if (st === 'watching') face('read'); }, 1300);
  }
  function makePlan() {
    var n = 1 + Math.floor(Math.random() * 3);
    plan = [420]; for (var i = 1; i < n; i++) plan.push(plan[i - 1] + rand(360, 1080));
    done = 0; t0 = performance.now();
  }
  function tick() {
    var el = (performance.now() - t0) / 1000;
    if (done < plan.length && el >= plan[done] && canScare()) { done++; run(function (w) { return scareSeq(w, Math.random() < 0.5 ? 'pop' : 'peek'); }); }
  }


  // ---------------------------------------------------------------- pick him up: hold and drag, let go and he falls
  function setupDrag() {
    var gx = 0, gy = 0, lastX = 0, pid = null, started = false, sx = 0, sy = 0;
    svg.addEventListener('pointerdown', function (e) {
      if (!on || locked || e.button > 0) return;
      pid = e.pointerId; sx = e.clientX; sy = e.clientY; started = false;
      try { svg.setPointerCapture(pid); } catch (x) { }
    });
    svg.addEventListener('pointermove', function (e) {
      if (pid === null || e.pointerId !== pid) return;
      if (!started) {
        if (Math.hypot(e.clientX - sx, e.clientY - sy) < 5) return;
        started = true; held = true; justDragged = true;
        fid++; mode = '';
        run(function () { return Promise.resolve(); });       // stop whatever he was doing
        cls('lying', false); cls('cap', false); cls('blanket', false); cls('blanket-off', false); off = 0; hush();
        st = 'held'; setStatus('held'); moving = true; cls('held'); face('wow');
        gx = sx - pos.x; gy = sy - pos.y; lastX = e.clientX; root.style.cursor = 'grabbing';
      }
      var x = Math.max(0, Math.min(window.innerWidth - W, e.clientX - gx)), y = Math.max(0, Math.min(window.innerHeight - H, e.clientY - gy));
      goto(x, y, 0);
      tilt(Math.max(-22, Math.min(22, (e.clientX - lastX) * 1.6))); lastX = e.clientX;
    });
    function release(e) {
      if (pid === null || (e && e.pointerId !== pid)) return;
      try { svg.releasePointerCapture(pid); } catch (x) { }
      pid = null;
      if (!started) return;
      started = false; root.style.cursor = '';
      fall();
    }
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
  }
  // Let go and he stays right there. Double-click him and he follows the cursor; double-click again and he goes back to roaming.
  function park(hint) {
    token++; fid++; mode = 'parked'; held = true; free = true; moving = false;
    cls('held', false); cls('walk', false); tilt(0); st = 'parked'; setStatus('parked'); face('happy'); root.style.cursor = '';
    if (hint) say(['I\'ll haunt this spot... \uD83D\uDC7B', 'Boo-tiful place to float!', 'Spooky-good view from here!', 'Ghost parked. Eerily comfy...'][Math.floor(rand(0, 4))], 2400);
  }
  function startFollow() {
    run(async function () { });
    mode = 'follow'; held = true; free = true; moving = false; st = 'follow'; setStatus('follow'); face('happy');
    say(['Haunting you now... \uD83D\uDC7B', 'I\'m right behind you... boo!', 'Ghost mode: following!'][Math.floor(rand(0, 3))], 1800);
    var my2 = ++fid;
    if (mx < 0) { mx = pos.x - 18; my = pos.y - 14; }
    (function f() {
      if (my2 !== fid || mode !== 'follow' || !on) return;
      var tx = Math.max(0, Math.min(window.innerWidth - W, mx + 18)), ty = Math.max(0, Math.min(window.innerHeight - H, my + 14));
      var dx = tx - pos.x, dy = ty - pos.y;
      goto(pos.x + dx * 0.12, pos.y + dy * 0.12, 0);
      if (!reduced()) { tilt(Math.max(-14, Math.min(14, dx * 0.12))); svg.classList.toggle('walk', Math.hypot(dx, dy) > 12); }
      requestAnimationFrame(f);
    })();
  }
  function stopFollow() {
    fid++; mode = ''; held = false; free = false; cls('walk', false); tilt(0); st = 'roaming';
    run(async function (w) {
      face('happy'); hopOnce(); await w(500);
      var S = spots()[spotIdx], d = Math.hypot(S.x - pos.x, S.y - pos.y);
      if (d > 3) { cls('walk'); moving = true; goto(S.x, S.y, Math.max(600, d / 0.2)); await w(Math.max(600, d / 0.2)); moving = false; cls('walk', false); }
      await roamSeq(w);
    });
  }
  function toggleFollow() { if (!on || locked) return; if (mode === 'follow') stopFollow(); else startFollow(); }
  function fall() {
    var my = ++token, y = pos.y, x = pos.x, vy = 0, bounces = 0, last = performance.now();
    // He falls straight down from where you let go: onto the sidebar floor if dropped over it, otherwise to the bottom of the window.
    var zn = zone(), over = x + W / 2 >= zn.l && x + W / 2 <= zn.r;
    var ground = Math.max(over ? spots()[0].y : window.innerHeight - H - 4, y);
    held = true; free = true; moving = true; mode = '';
    cls('held', false); tilt(0); face('wow');
    function land(squash) {
      if (reduced()) return;
      fig2.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(' + (1 + squash) + ',' + (1 - squash) + ')' }, { transform: 'scale(1,1)' }], { duration: 260, easing: 'ease-out' });
    }
    function done() {
      if (my !== token) return;
      goto(x, ground, 0);
      face('wow'); say(['Whoaaa!', 'Ouch!', 'Wheee, thud!'][Math.floor(rand(0, 3))], 1500);
      setTimeout(function () {
        if (my !== token) return;
        held = false; free = false;
        var z = zone(), S = spots(), ni = nearestSpot({ x: x + 48, y: ground + 58 });
        spotIdx = ni; hopOnce();
        run(async function (w) {
          face('happy'); await w(500);
          var d = Math.abs(S[ni].x - x);
          if (d > 3) { cls('walk'); tilt(S[ni].x > x ? 7 : -7); moving = true; goto(S[ni].x, S[ni].y, Math.max(500, d / 0.2)); await w(Math.max(500, d / 0.2)); moving = false; cls('walk', false); tilt(0); }
          await roamSeq(w);
        });
      }, 900);
    }
    if (reduced() || y >= ground) { y = ground; done(); return; }
    (function frame(now) {
      if (my !== token) return;
      var dt = Math.min(0.034, (now - last) / 1000); last = now;
      vy += 2600 * dt; y += vy * dt;
      if (y >= ground) {
        y = ground;
        if (Math.abs(vy) > 420 && bounces < 2) { land(0.16); vy = -vy * 0.32; bounces++; face(bounces === 1 ? 'wow' : 'happy'); }
        else { goto(x, ground, 0); land(0.2); done(); return; }
      }
      goto(x, y, 0);
      requestAnimationFrame(frame);
    })(last);
  }


  // season: read from the app's weather theme (fx.js), react when it changes
  var season = '', sweepNext = 0, seaT = null;
  var SEA_SAY = { rainy: ['Rain! Umbrella time.', 'Splish splash!'], summer: ['Beach day! Shorts on.', 'So sunny!'], winter: ['Brrr! Coat, scarf, beanie.', 'Snow day!'], spring: ['Spring! Time to sweep the petals.', 'Flowers everywhere!'], autumn: ['Autumn! So many leaves.', 'Crunchy leaves!'] };
  function readSeason() { return (window.Weather && window.Weather.season && window.Weather.season()) || ''; }
  function setSeason(n, announce) {
    n = n || '';
    // always put the outfit on the drawing: the theme can be applied before Boo has been built, and then it was never dressed
    if (svg) { if (n) svg.setAttribute('data-season', n); else svg.removeAttribute('data-season'); }
    if (n === season && !announce) return;
    var changed = n !== season; season = n;
    if (changed) {
      sweepNext = Date.now() + 3000; paceNext = Date.now() + 25000; pile = (n === 'spring' || n === 'autumn') ? 0.7 : 0; snow = heat = 0; sv('--pile', pile); sv('--snow', 0); renderTemp();
      nextGym = Date.now() + rand(120, 200) * 1000;
      if (on && !locked && st === 'gym') { run(async function (w) { clearGym(); await roamSeq(w); }); }   // changing theme ends a workout at once; he switches to the new role
    }
    if (announce && on && n && !reduced() && !locked && (st === 'roaming' || st === 'watching')) { face('happy'); hopOnce(); say(SEA_SAY[n][Math.floor(rand(0, SEA_SAY[n].length))], 2600); setTimeout(function () { if (st === 'roaming') face('idle'); }, 1200); }
  }
  window.addEventListener('peekaboo-season', function (e) { setSeason(e.detail, true); });
  // ---- seasonal life: things pile up on Boo and he deals with them
  var TAP_WINDOW = 3000, tapTimes = [], tapTimer = 0, lastTapScare = 0, pile = 0, snow = 0, heat = 0, paceNext = 0, tapN = 0, tapT = 0, tapRx = null, swimBusy = false, tempEl = null, drainEl = null, lastSea = 0;
  function sv(k, v) { if (svg) svg.style.setProperty(k, v); }
  function weatherTemp() { return (window.Weather && window.Weather.temp && window.Weather.temp()) || 31; }
  function renderTemp() {
    if (!tempEl) return;
    var show = on && season === 'summer';
    tempEl.hidden = !show;
    if (!show) return;
    tempEl.querySelector('.tv').textContent = '\uD83C\uDF21\uFE0F ' + Math.round(weatherTemp() + heat) + '\u00B0C';
    var lv = heat < 2 ? 0 : heat < 5 ? 1 : heat < 8 ? 2 : 3;
    svg.setAttribute('data-heat', lv);
    tempEl.classList.toggle('hot', lv >= 2); tempEl.classList.toggle('cool', heat <= -3);
  }
  async function tireOut(w, text) {      // sits down for a breather
    cls('sit'); face('sleepy'); say(text, 2600);
    await w(rand(4500, 7000));
    cls('sit', false); face('happy'); hopOnce(); await w(700);
  }
  async function sweepSeq(w) {
    cls('sweep'); face('happy'); say(season === 'spring' ? 'Sweeping up the petals!' : 'Sweeping up the leaves!', 2600);
    await w(5400); cls('sweep', false); pile = 0; sv('--pile', 0);
    if (Math.random() < 0.4) { await tireOut(w, 'Phew... so tired. Let me sit.'); }
    else { face('happy'); hopOnce(); say('Squeaky clean!', 1500); await w(1600); }
  }
  async function paceSeq(w) {            // winter: walks left and right to keep warm, shakes the snow off, then is too tired to move
    say('Brr! Pacing to keep warm.', 2400);
    cls('walk'); var S = spots();
    for (var i = 0; i < 4; i++) { await walkTo(w, i % 2 ? 0 : 2, 1.1); }
    cls('walk', false);
    face('happy'); twirl(); snow = 0; sv('--snow', 0); say('Shake it off!', 1400); await w(1000);
    await tireOut(w, 'Too tired to move now...');
    paceNext = Date.now() + rand(45000, 70000);
  }
  // The pile on the bar is cleared by Boo with the tool of the season: snow blower (winter), lawn mower (autumn), leaf blower (spring).
  var TOOL = { winter: ['blower', 'Out comes the snow blower!', 'Snow gone!'] };
  var BROOM_SAY = { autumn: ['Time to sweep the leaves!', 'Squeaky clean! More leaves soon...'], spring: ['Sweeping up the petals!', 'All swept! More petals soon...'] };
  // Spring + autumn: slow broom strokes. He steps forward a little, each stroke pushes the heap under the bristles ahead,
  // and at the end one big sweep throws what is left off the strip. It keeps falling the whole time.
  async function broomSeq(w) {
    var T = window.Weather, brm = svg.querySelector('.brm'), headEl = svg.querySelector('.brm path[fill="#e0b24a"]'), msg = BROOM_SAY[season];
    if (!T || !brm || !headEl || !msg) return;
    var iv = 0;
    try {
      face('happy'); say(msg[0], 2600);
      await walkTo(w, 0, 0.55);
      var S = spots(), a = S[0], b = S[2], ms = Math.max(5000, (b.x - a.x) / 0.026);
      // the first strokes are made on the spot, over the left end of the strip (and under Boo himself), so nothing is left behind the start
      var t0 = performance.now(), startUp = true, headNow = function () { return headEl.getBoundingClientRect(); };
      iv = setInterval(function () {
        var ph = (((performance.now() - t0) / 1000) % 1.5) / 1.5;
        var swing = ph < .45 ? -1 + ph / .45 * .35 : -.65 + (ph - .45) / .55 * 1.65;
        brm.setAttribute('transform', 'rotate(' + (swing * 20).toFixed(1) + ') translate(' + (swing * 9).toFixed(1) + ' 0)');
        if (ph >= .45) { var r = headNow(); T.sweepAt(startUp ? T.target().x0 - 4 : r.left - 4, r.right + 6); }
      }, 33);
      await w(3100);                                           // two full strokes before he sets off
      clearInterval(iv); iv = 0; startUp = false;
      cls('walk'); cls('slow'); tilt(4); moving = true; goto(b.x, b.y, ms, 'linear');
      t0 = performance.now();
      iv = setInterval(function () {
        var ph = (((performance.now() - t0) / 1000) % 1.5) / 1.5;                          // one stroke = 1.5 s: wind back, then sweep forward
        var swing = ph < .45 ? -1 + ph / .45 * .35 : -.65 + (ph - .45) / .55 * 1.65;
        brm.setAttribute('transform', 'rotate(' + (swing * 20).toFixed(1) + ') translate(' + (swing * 9).toFixed(1) + ' 0)');
        if (ph >= .45) { var r = headEl.getBoundingClientRect(); T.sweepAt(r.left - 4, r.right + 6); }
      }, 33);
      await w(ms);
      clearInterval(iv); iv = 0;
      moving = false; spotIdx = 2; off = 0; cls('walk', false); cls('slow', false); tilt(0);
      face('happy'); say('And out it goes!', 1800);
      var f0 = performance.now(), flicked = false;       // the last big sweep
      while (performance.now() - f0 < 1900) {
        var s2 = Math.min(1, (performance.now() - f0) / 1300);
        brm.setAttribute('transform', 'rotate(' + (-20 + s2 * 44).toFixed(1) + ') translate(' + (-9 + s2 * 20).toFixed(1) + ' 0)');
        if (!flicked && performance.now() - f0 > 900) { flicked = true; T.flick(); }
        await w(33);
      }
    } finally {
      if (iv) clearInterval(iv);
      brm.removeAttribute('transform'); cls('walk', false); cls('slow', false);
    }
    face('happy'); say(msg[1], 2200); await w(1800);
  }
  async function cleanSeq(w) {
    if (season === 'spring' || season === 'autumn') return broomSeq(w);
    var T = window.Weather, info = TOOL[season];
    if (!T || !info) return;
    var tool = 'tool-' + info[0];
    try {
      face('happy'); say(info[1], 2400);
      await walkTo(w, 0, 1.1);
      cls('clean'); cls(tool); await w(900);
      var S = spots(), a = S[0], b = S[2], ms = Math.max(3600, (b.x - a.x) / 0.055);
      cls('walk'); cls('slow'); tilt(5); moving = true; goto(b.x, b.y, ms, 'linear');
      var iv = setInterval(function () { var r = root.getBoundingClientRect(); T.clean(r.left + W / 2 + 34); }, 50);
      try { await w(ms); } finally { clearInterval(iv); }
      moving = false; spotIdx = 2; off = 0; cls('walk', false); cls('slow', false); tilt(0);
      T.cleanDone();
    } finally { cls('clean', false); cls(tool, false); cls('walk', false); cls('slow', false); }
    face('happy'); say(info[2], 1800); await w(1700);
  }
  async function swimSeq(w) {            // monsoon: the water topped Boo's surface, so he swims to a corner and pulls the plug
    swimBusy = true;
    var home = spotIdx, corner = spotIdx >= 1 ? 2 : 0;
    face('wow'); say('Water! Swimming to the corner!', 2800); cls('swim');
    await walkTo(w, corner, 0.8); cls('walk', false);
    var S = spots()[corner];
    if (drainEl) { var tgt = window.Weather && window.Weather.target && window.Weather.target(); drainEl.style.left = (S.x + W / 2 - 22) + 'px'; if (tgt) { drainEl.style.top = (tgt.base - 10) + 'px'; drainEl.style.bottom = 'auto'; } drainEl.classList.add('on'); }
    face('happy'); say('Opening the drain!', 2200);
    if (window.Weather && window.Weather.drain) window.Weather.drain();
    for (var n = 0; n < 50 && window.Weather && window.Weather.water && window.Weather.water() > 3; n++) await w(500);
    if (drainEl) drainEl.classList.remove('on');
    cls('swim', false); hopOnce(); say('All clear!', 1600); await w(1500);
    await walkTo(w, home, 1);
    swimBusy = false;
  }
  function rainyDeep() {                 // is the pool on the bar deep enough to reach Boo's feet?
    var W2 = window.Weather;
    return !!(W2 && W2.water && W2.waterMax && W2.water() >= W2.waterMax() * 0.8);
  }
  function seaTick() {
    if (!on || reduced() || !season) return;
    var now = Date.now(), dt = Math.min(3, (now - (lastSea || now)) / 1000); lastSea = now;
    if (season === 'spring' || season === 'autumn') { pile = Math.min(1, pile + dt / 40); sv('--pile', pile.toFixed(2)); }
    else if (season === 'winter') { snow = Math.min(1, snow + dt / 60); sv('--snow', snow.toFixed(2)); }
    else if (season === 'summer') { renderTemp(); }   // the temperature stays where you set it
    if (locked || st !== 'roaming' || moving || free || svg.classList.contains('walk') || now - lastInput < 6000) return;
    if (season === 'rainy') { if (rainyDeep() && !swimBusy) run(async function (w) { await swimSeq(w); await roamSeq(w); }); return; }
    var pf = (window.Weather && window.Weather.pile && window.Weather.pile()) || 0;
    if ((season === 'winter' || season === 'spring' || season === 'autumn') && pf >= 0.72 && now >= sweepNext) {
      sweepNext = now + 12000;
      run(async function (w) { await cleanSeq(w); await roamSeq(w); });
    } else if (season === 'winter' && now >= paceNext) {
      paceNext = now + rand(45000, 70000);
      run(async function (w) { await paceSeq(w); await roamSeq(w); });
    }
  }
  // Tapping Boo in the rain: five taps and, five seconds later, he plays about in the puddles.
  function rainTap() {
    var now = Date.now();
    if (now - tapT > 4000) tapN = 0;
    tapT = now; tapN++;
    if (tapN >= 5 && !tapRx) {
      tapN = 0;
      tapRx = setTimeout(function () {
        tapRx = null;
        if (!on || season !== 'rainy' || locked || (st !== 'roaming' && st !== 'watching')) return;
        run(async function (w) {
          face('happy'); say('Splish splash! Puddle party!', 3000);
          for (var i = 0; i < 3; i++) { hopOnce(); await w(450); }
          twirl(); await w(800); face('idle'); await roamSeq(w);
        });
      }, 5000);
    }
  }

  // ---------------------------------------------------------------- start / stop
  function build() {
    root = document.createElement('div'); root.id = 'booPet'; root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '<div class="bp-sc">' + markup() + '</div><div class="bp-bubble"></div>';
    document.body.appendChild(root);
    sc = root.querySelector('.bp-sc'); svg = root.querySelector('.bp-svg'); bub = root.querySelector('.bp-bubble'); fig2 = svg.querySelector('.fig2');
    dim = document.createElement('div'); dim.id = 'bpDim'; document.body.appendChild(dim);
    txt = document.createElement('div'); txt.id = 'bpText';
    var star = ''; for (var i = 0; i < 24; i++) { var r = i % 2 ? 78 : 116, a = i / 24 * Math.PI * 2; star += (Math.cos(a) * r).toFixed(1) + ',' + (Math.sin(a) * r * .7).toFixed(1) + ' '; }
    txt.innerHTML = '<svg viewBox="-120 -80 240 160"><polygon points="' + star + '" fill="#ffe27a" stroke="#ff9f43" stroke-width="6" stroke-linejoin="round"/></svg><span>BOO!</span>';
    document.body.appendChild(txt); word = txt.querySelector('span');
    tempEl = document.createElement('div'); tempEl.className = 'bp-temp'; tempEl.hidden = true;
    tempEl.innerHTML = '<button type="button" class="tm-b" data-d="-1" aria-label="Lower the temperature" title="Cooler">\u2212</button><span class="tv"></span><button type="button" class="tm-b" data-d="1" aria-label="Raise the temperature" title="Hotter">+</button>';
    tempEl.addEventListener('click', function (e) {
      var b = e.target.closest('.tm-b'); if (!b || !on) return; e.stopPropagation();
      var d = +b.getAttribute('data-d'); heat = Math.max(-8, Math.min(14, heat + d * 1.5)); renderTemp();
      if (!locked && (st === 'roaming' || st === 'watching')) { face(d > 0 ? 'wow' : 'happy'); say(d > 0 ? (heat > 8 ? 'So hot and sticky!!' : 'Getting warm and humid...') : (heat <= -3 ? 'Ahh, lovely and cool!' : 'A bit cooler, thanks!'), 1600); setTimeout(function () { if (st === 'roaming') face('idle'); else if (st === 'watching') face('read'); }, 1500); }
    });
    root.appendChild(tempEl);
    drainEl = document.createElement('div'); drainEl.id = 'bpDrain'; drainEl.innerHTML = '<i></i><i></i><i></i>'; document.body.appendChild(drainEl);
    setSeason(readSeason());
    svg.addEventListener('click', poke);
    // (double-click-to-follow removed: a ghost trailing the pointer got in the way of clicks)
    document.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
    setupDrag();
  }
  function start(talkOn) {
    talk = talkOn !== false;
    if (on) return;
    on = true;
    if (!root) build();
    root.hidden = false;
    makePlan();
    nextGym = Date.now() + rand(120, 200) * 1000;
    var S = spots()[0]; off = 0; spotIdx = 0; goto(S.x, S.y, 0);
    face('idle');
    document.addEventListener('input', onInput, true);
    tickT = setInterval(tick, 500);
    seaT = setInterval(seaTick, 1000); setSeason(readSeason()); renderTemp();
    relT = setInterval(relayout, 1200);
    window.addEventListener('resize', relayout);
    if (reduced()) return;
    run(async function (w) { face('happy'); hopOnce(); say('Hi, I am Boo!', 2000); await w(2200); await roamSeq(w); });
  }
  function stop() {
    if (!on) return;
    on = false; held = false; mode = ''; fid++; token++; clearTimeout(sleepT); clearTimeout(wakeT); clearTimeout(bubT);
    clearInterval(tickT); clearInterval(relT); clearInterval(seaT);
    document.removeEventListener('input', onInput, true);
    window.removeEventListener('resize', relayout);
    abortScare();
    if (root) root.hidden = true;
    if (tempEl) tempEl.hidden = true; if (drainEl) drainEl.classList.remove('on');
  }
  function react(ev, arg) {
    if (!on || reduced()) return;
    if (ev === 'new') { if (!locked && (st === 'roaming' || st === 'watching')) { face('happy'); hopOnce(); setTimeout(function () { if (st === 'roaming') face('idle'); else if (st === 'watching') face('read'); }, 800); } return; }
    if (ev === 'remind-due' && !locked && mode) { say('Ring ring! ' + (arg ? String(arg).slice(0, 60) : 'Time!'), 7000); return; }
    if (ev === 'remind-due' && !locked) {
      run(async function (w) {
        await wakeSeq(w); st = 'roaming'; face('wow'); cls('wave'); hopOnce();
        say('Ring ring! ' + (arg ? String(arg).slice(0, 60) : 'Time!'), 7000); await w(7000);
        cls('wave', false); await roamSeq(w);
      });
    }
  }
  function play(name) {
    if (!on) return;
    if (name === 'pop' || name === 'peek' || name === 'drop') run(function (w) { return scareSeq(w, name); });
    else if (name === 'gym') run(async function (w) { await gymSeq(w); await roamSeq(w); });
    else if (name === 'roam') run(async function (w) { await wakeSeq(w); await roamSeq(w); });
    else if (name === 'clean' && (season === 'winter' || season === 'spring' || season === 'autumn')) run(async function (w) { await cleanSeq(w); await roamSeq(w); });
  }
  function config(c) {
    if (c && c.scare !== undefined) cfg.scare = !!c.scare;
    if (c && c.talk !== undefined) { talk = !!c.talk; if (!talk && bub) hush(); }
  }
  function preview() { var r = readSeason(); return markup().replace('class="bp-svg"', 'class="bp-svg bp-prev"' + (r ? ' data-season="' + r + '"' : '')); }

  window.BooPet = { start: start, stop: stop, active: function () { return on; }, react: react, play: play, config: config, preview: preview, state: function () { return st; }, plan: function () { return plan.slice(); } };
})();

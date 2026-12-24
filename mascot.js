/* Mascots: little cartoon characters that walk along the top of the app and react to what you do.
   app.js calls Mascot.set(id, talk) from the settings. id is 'all' (everyone walks), 'none', or one character.
   Peekaboo's own mascots come first: Boo the ghost (the default, who plays peekaboo) and Zip the kite (flies about, ties ideas together).
   The rest of the crew are simple hand-drawn style cartoons, all original: Oswald the octopus, Marmalade and Pip, Zippy the rocket and Slink the snake. (Webster, the web-slinger, lives in hero.js.) */
(function () {
  'use strict';

  var LIST = [
    { id: 'none', name: 'No mascots', about: 'A clean, quiet screen.' },
    { id: 'boo', name: 'Boo (default)', about: 'Friendly ghost who plays peekaboo. Watches your reminders.' },
    { id: 'dobo', name: 'Dobo', about: 'A round blue robot cat with a bell and a magic belly pocket. Pulls out bright ideas.' },
    { id: 'kit', name: 'Kit', about: 'A bright fox kit with a big fluffy tail.' },
    { id: 'ribbit', name: 'Ribbit', about: 'The silliest frog. Snatches flies, croaks too loud, backflips, hiccups and gets dizzy.' },
    { id: 'oswald', name: 'Oswald', about: 'Cute blue octopus in a bowler hat. Juggles, writes and tips his hat.' },
    { id: 'zippy', name: 'Zippy', about: 'Paper rocket with a sarcastic streak. Drops witty quotes.' },
    { id: 'spidy', name: 'Spidy', about: 'A chibi web-slinger drawn like a die-cut sticker. Thwips, reads upside down and naps in a web hammock.' },
    { id: 'gloop', name: 'Gloop', about: 'A jelly slime. Squishes while you type, blows giant bubbles, splits in two, and slurps deleted notes into the bin.' },
    { id: 'cubo', name: 'Cubo', about: 'A real 3D cube with a different face on every side. Rolls, spins, disco-dances and dunks deleted notes into the bin.' },
    { id: 'zap', name: 'Zap', about: 'An electric puffball. Sparks while you type, floats on static, spins like a top and zaps deleted notes into the bin.' },
    { id: 'all', name: 'Everyone', about: 'The whole crew roams the screen together.' }
  ];
  var ORDER = ['boo', 'dobo', 'oswald', 'kit', 'ribbit', 'spidy', 'zippy'];

  var GREETING = {
    boo: 'Peekaboo! I am Boo.',
    zip: 'Zip here! Catching ideas on the fly.',
    snake: 'Sssslink here! Anyone got an apple?',
    oswald: 'Hello, friends! Oswald here.',
    tom: 'Marmalade reporting. Seen a mouse?',
    jerry: 'Squeak! Nibbles is here! Do not tell the cat.',
    dobo: 'Dobo here! I have an idea in my pocket.', mochi: 'Mochi... *munch* ...hi!', bun: 'Hop hop! Bun reporting!', waddle: 'Waddle waddle! So cosy.', bumble: 'Bzzz! Bumble is buzzing in.', kit: 'Kit here! Swish swish!', spidy: 'Spidy here! Thwip thwip!', ribbit: 'Ribbit! Did somebody say flies?',
    zippy: 'Zippy here. Fuelled by paper and sarcasm.',
  };

  var LINES = {
    type: ['Nice words!', 'Keep going!', 'I am reading along…', 'That is a good one.'],
    'new': ['A fresh page! Eight arms ready.', 'Blank page, big ideas.'],
    remind: ['I will remind you!'],
    'remind-due': ['Ring ring! Time!'],
    del: ['Poof! Gone.', 'Tidy desk, tidy mind.'],
    pin: ['Stuck it on with a web!', 'Pinned. Staying on top.'],
    mark: ['Shiny!', 'That will stand out.'],
    sketch: ['Let us doodle!', 'Try the magic pen!'],
    link: ['Spun a thread. Linked up!', 'A path to somewhere.'],
    image: ['Nice picture!', 'A picture says a lot.'],
    mic: ['I am all ears.', 'Say it, I will type it.'],
    bell: ['I will remind you!', 'Never forget again.'],
    search: ['Hunting for a note?', 'It is in here somewhere…'],
    theme: ['Looking good!', 'Ooh, new colours.'],
    save: ['Safe and sound.'],
    back: ['Welcome back!', 'Missed you!', 'Ta-da! We are back.']
  };

  // Which character reacts first to which action.
  var SPEAKER = { back: 'boo', 'new': 'boo', del: 'boo', pin: 'boo', mark: 'dobo', sketch: 'dobo', link: 'dobo', image: 'dobo', mic: 'dobo', bell: 'boo', remind: 'boo', 'remind-due': 'boo', search: 'dobo', theme: 'boo', save: 'dobo' };

  // Lines only some characters say.
  var CHAR_LINES = {
    boo: { back: ['Peekaboo! You are back.', 'Boo! Missed you.'], 'new': ['Peekaboo! A fresh page.', 'A blank note. Boo is watching.'], del: ['Poof! I will hide that.', 'Gone. Peekaboo!'], pin: ['Pinned. I will keep an eye on it.'], remind: ['I will keep watch.'], 'remind-due': ['Boo! Time is up.'], bell: ['I will keep watch.', 'Boo will remember.'], theme: ['Ooh, new look.'] },
    zip: { save: ['Saved. Zip! Done.'], link: ['Tied it together.', 'Linked. Hold the string.'], image: ['Nice picture! Catching it.'], mic: ['Say it. I will carry it.'], search: ['Off I fly to find it.'], mark: ['Bright idea!'], sketch: ['Doodle time!'] },
    ribbit: { save: ['Ribbit! Saved. *proud croak*'], del: ['Gulp. I ate it. Kidding... maybe.'], new: ['A fresh lily pad! Hop on!'], pin: ['Stuck like a fly on my tongue.'], search: ['I will find it. My tongue is long.'], link: ['Linked! Ribbit-ribbit!'] },
    zippy: { new: ['Another note. Revolutionary.'], del: ['Bold. Deleting evidence?'], save: ['Saved. Miracles happen.'], pin: ['Pinned. Very organised of you.'] },
    snake: { save: ['Saved! Nom nom nom.'], link: ['Ssssuper link!'] },
    jerry: { del: ['Not me! *whistles*', 'Oops. Mischief managed.'], pin: ['Pinned! Like a mousetrap. Ouch.'], link: ['A link? I only click cheese.'] },
    tom: { image: ['Nice picture! Now, where is that mouse?'], save: ['Saved. Back to mouse hunting.'], search: ['Searching... for a small purple pest.'] }
  };

  // Little things they say (and puff of emoji they leave behind) when they fool around on their own.
  var ANTIC = {
    boo: ['Peekaboo!', 'Boo! Did I scare you?', 'I see you. Peekaboo!', 'Hide and seek, anyone?', 'Was that a typo? Typing...', 'Mind the moths!', 'Hood up, worries down.', 'Ding! Bright idea.', 'Five more minutes...', 'Make a wish!', 'I am not scary. I am fluffy.', 'Ctrl+Z my feelings.'],
    zip: ['Catch an idea, tie a string.', 'Wheee!', 'Which way is the wind?', 'Every idea needs a string.'],
    oswald: ['Octopus fact: I have three hearts!', 'Eight arms, zero pockets.', 'Tip of the hat!', 'Each of my arms has its own little brain.', 'I can change colour. Watch!'],
    tom: ['Five more minutes...', 'Purrfect.', 'I smell cheese. And trouble.'],
    jerry: ['Catch me if you can!', 'Cheese, please!', 'Who, me?'],
    zippy: ['Your to-do list called. It wants a restraining order.', 'Ah yes, a \u201Cquick five-minute task.\u201D', 'Procrastination: future-you\u2019s problem.', 'Inspiration never shows up before the deadline.', 'Fun fact: honey never spoils. Your draft from March did.', 'A day on Venus is longer than its year. Your meeting too.', 'Perfectionism: because \u201Cdone\u201D was never enough.', 'Coffee is not a personality, but it carries yours.'],
    dobo: ['Let me check my pocket...', 'Ta-daa! An idea!', 'Bell check! Ding!', 'I have a gadget for that.'],
    mochi: ['Five more bamboo...', '*munch munch*', 'Nap time soon?', 'Soft and round, that is me.'],
    bun: ['Hop hop hop!', 'Do you have a carrot?', 'My ears heard that!', 'Binky!'],
    waddle: ['Waddle waddle!', 'Brr! Scarf on.', 'Slide with me?', 'Fish fact: I love them.'],
    bumble: ['Bzzzz!', 'Flower hunting!', 'Sweet idea, honey!', 'Buzz buzz, busy bee.'],
    ribbit: ['Ribbit. That is my entire vocabulary.', 'Is that a fly? ...No. ...Yes.', 'Do not look at my tongue.', 'Hop first, think later.', 'I drink through my skin. Weird, right?', 'Why did the frog take the ladder? To get to the high-fly!', 'Pizza crust or fly? Both.', '*hiccup* Excuse me!'],
    spidy: ['Thwip! Nailed it.', 'Hanging around.', 'My web-sense is tingling!', 'Upside down is the best view.', 'Just chilling in my hammock later.', 'Did somebody say ceiling?'],
    kit: ['Swish swish!', 'Fox fact: I love naps.', 'Chasing my own tail!', 'Quick as a fox!'],
    snake: ['Sssso hungry...', 'Where is my apple?', 'Do not step on my tail!', 'I am growing on you.']
  };
  var ANTIC_FX = { boo: '👻', zip: '🪁', oswald: '🎩', tom: '🐾', jerry: '🧀', zippy: '🚀', snake: '🍎', dobo: '⭐', mochi: '🎋', bun: '🥕', waddle: '❄️', bumble: '🍯', kit: '🍂', ribbit: '🪰', spidy: '🕸️' };
  var EVENT_FX = { remind: '⏰', 'remind-due': '🔔', back: '👋', 'new': '✨', del: '💥', pin: '📌', mark: '⭐', sketch: '🎨', link: '🔗', image: '🖼️', mic: '🎵', bell: '🔔', search: '🔍', theme: '🌈', save: '💾', type: '✍️' };

  var SIZE = { spidy: 92, ribbit: 92, dobo: 90, mochi: 90, bun: 88, waddle: 88, bumble: 84, kit: 90, boo: 84, zip: 82, oswald: 98, tom: 92, jerry: 78, zippy: 84, snake: 86 };
  var SPEED = { spidy: 22, ribbit: 20, dobo: 18, mochi: 12, bun: 24, waddle: 14, bumble: 22, kit: 22, boo: 18, zip: 22, oswald: 16, tom: 18, jerry: 28, zippy: 20, snake: 24 };

  // Each character mostly stays in its own spot and puts on little scenes (with props), strolling a short way between them.
  var SCENES = {
    boo: ['bgym', 'wave', 'twirl', 'dance', 'wiggle'],   // roam, sleep and exercise; the full Boo (corners, typing, BOO!) is boo.js
    zip: ['loop', 'zigzag', 'twirl', 'wiggle'],
    oswald: ['juggle', 'bubbles', 'tip', 'wave', 'write', 'ink', 'camo', 'read', 'cards', 'typing', 'vanish'],
    tom: ['stalk', 'yarn', 'nap', 'stretch'],
    jerry: ['cheese', 'twirl', 'dance', 'sprint'],
    zippy: ['loop', 'blast', 'flap', 'twirl', 'dance', 'zigzag', 'wiggle', 'launch', 'origami', 'comet'],
    snake: ['hiss', 'rattle'],
    dobo: ['wave', 'twirl', 'dance', 'wiggle', 'gadget', 'propeller', 'jingle'],
    mochi: ['wave', 'wiggle', 'twirl'],
    bun: ['wave', 'dance', 'twirl', 'wiggle'],
    waddle: ['wave', 'dance', 'wiggle', 'twirl'],
    bumble: ['loop', 'zigzag', 'twirl', 'wiggle'],
    kit: ['sprint', 'wave', 'twirl', 'sprint', 'dance', 'wiggle', 'leaves', 'pounce', 'snooze'],
    spidy: ['spray', 'thwip', 'spray', 'hang', 'tingle', 'hammock', 'wave', 'twirl', 'dance'],
    ribbit: ['tongue', 'croak', 'boing', 'dizzy', 'hiccup', 'shades', 'tongue', 'boing', 'fireflies', 'umbrella']
  };
  var SCENE_MS = { peek: 2600, loop: 1900, blast: 2300, flap: 2000, zigzag: 2200, juggle: 3800, bubbles: 3400, tip: 1800, wave: 2200, read: 4000, write: 4000, spin: 1200, cheer: 1500, ink: 2000, camo: 3200, stalk: 3000, yarn: 3800, nap: 3800, stretch: 2400, cheese: 3800, twirl: 1500, dance: 2000, sprint: 900, jot: 4400, turn: 2800, tweet: 1900, bboo: 3000, bthink: 3400, btypo: 3200, bsend: 2800, blight: 3000, bmoths: 4200, bswing: 3200, bjam: 3700, bhood: 3000, bmoonwalk: 3200, borbpulse: 2800, bsplit: 3200, bding: 2600, bdoze: 4400, bwish: 3800, bsleepwalk: 4200, bnap: 7000, bgym: 7200, bvanish: 6800, bremind: 4200, glow: 3000, fade: 3200, propeller: 3400, jingle: 2800, leaves: 3000, pounce: 2600, snooze: 4000, cards: 3800, typing: 3200, vanish: 3000, launch: 3600, origami: 4000, comet: 3600, fireflies: 4400, umbrella: 4000, tingle: 2200, thwip: 3200, spray: 5600, hang: 4400, hammock: 4400, tongue: 2600, croak: 2600, boing: 1900, dizzy: 2600, hiccup: 2200, shades: 3400, puff: 2200, gadget: 3200, hover: 3400, beep: 2600, groove: 2400, hiss: 2200, rattle: 2000 };
  var WANDER = 70;

  function eyes(lx, rx, y, r) {
    return '<g class="m-eyes">' +
      '<g class="m-eye" style="transform-origin:' + lx + 'px ' + y + 'px"><circle cx="' + lx + '" cy="' + y + '" r="' + r + '" fill="#fff"/><circle class="m-pupil" cx="' + (lx + 1.2) + '" cy="' + y + '" r="' + (r * 0.5) + '" fill="#1f1b3a"/></g>' +
      '<g class="m-eye" style="transform-origin:' + rx + 'px ' + y + 'px"><circle cx="' + rx + '" cy="' + y + '" r="' + r + '" fill="#fff"/><circle class="m-pupil" cx="' + (rx + 1.2) + '" cy="' + y + '" r="' + (r * 0.5) + '" fill="#1f1b3a"/></g>' +
      '</g>';
  }


  function whiskers(cx, cy) {
    return '<g stroke="#2b2b3a" stroke-width="1" stroke-linecap="round" opacity=".7">' +
      '<path d="M' + (cx - 8) + ' ' + cy + ' L' + (cx - 22) + ' ' + (cy - 3) + '"/><path d="M' + (cx - 8) + ' ' + (cy + 3) + ' L' + (cx - 22) + ' ' + (cy + 5) + '"/>' +
      '<path d="M' + (cx + 8) + ' ' + cy + ' L' + (cx + 22) + ' ' + (cy - 3) + '"/><path d="M' + (cx + 8) + ' ' + (cy + 3) + ' L' + (cx + 22) + ' ' + (cy + 5) + '"/></g>';
  }

  // Oswald: a proper octopus. Six tentacles ripple along the bottom and two reach up like arms to hold things.
  function heart(cx, cy, k) {
    return '<path d="M' + cx + ' ' + (cy + 5 * k) + ' C' + (cx - 9 * k) + ' ' + (cy - 1 * k) + ' ' + (cx - 5 * k) + ' ' + (cy - 8 * k) + ' ' + cx + ' ' + (cy - 3 * k) + ' C' + (cx + 5 * k) + ' ' + (cy - 8 * k) + ' ' + (cx + 9 * k) + ' ' + (cy - 1 * k) + ' ' + cx + ' ' + (cy + 5 * k) + ' Z" fill="#ff4f7b"/>';
  }

  function oswald() {
    var B = '#6ec6f0', D = '#4ea9d6';
    var tens = '';
    for (var i = 0; i < 6; i++) {
      var rx = 30 + i * 8;
      var tx = Math.round(rx + (i - 2.5) * 5);
      var w1 = i % 2 ? 6 : -6;
      tens += '<g class="m-ten" style="--i:' + i + ';transform-origin:' + rx + 'px 80px"><path d="M' + rx + ' 80 C' + (rx + w1) + ' 92 ' + (rx - w1) + ' 100 ' + tx + ' 113" fill="none" stroke="' + (i === 0 || i === 5 ? D : B) + '" stroke-width="9" stroke-linecap="round"/>' +
        '<circle cx="' + Math.round(rx + w1 * 0.2) + '" cy="96" r="1.6" fill="#fff" opacity=".55"/></g>';
    }
    return '<svg viewBox="0 0 100 120" class="m-svg m-oswald" aria-hidden="true"><g class="m-fig">' +
      '<g class="m-prop p-ink"><circle cx="18" cy="98" r="10" fill="#2a2150"/><circle cx="8" cy="88" r="7" fill="#2a2150"/><circle cx="26" cy="108" r="8" fill="#2a2150"/></g>' +
      tens +
      // left arm (clock, book, pin)
      '<g class="m-arm m-armL" style="transform-origin:27px 64px"><path d="M27 64 C14 62 10 52 14 44" fill="none" stroke="' + B + '" stroke-width="8" stroke-linecap="round"/><circle cx="14" cy="42" r="5" fill="' + B + '"/>' +
        '<g class="m-prop p-clock"><circle cx="9" cy="30" r="9" fill="#fff" stroke="#e5484d" stroke-width="2.5"/><path d="M9 30 V24 M9 30 L13 32" stroke="#333" stroke-width="1.6" stroke-linecap="round"/><circle cx="2" cy="21" r="3.2" fill="#e5484d"/><circle cx="16" cy="21" r="3.2" fill="#e5484d"/></g>' +
        '<g class="m-prop p-book"><rect x="0" y="28" width="22" height="15" rx="2" fill="#7a5cd6"/><rect x="2" y="30" width="9" height="11" fill="#fff"/><rect x="12" y="30" width="8" height="11" fill="#fff"/></g>' +
        '<g class="m-prop p-pin"><circle cx="10" cy="30" r="5.5" fill="#e5484d"/><path d="M10 35 V44" stroke="#8a8a8a" stroke-width="2.2" stroke-linecap="round"/></g>' +
      '</g>' +
      '<ellipse cx="50" cy="54" rx="28" ry="31" fill="' + B + '"/>' +
      '<ellipse cx="38" cy="40" rx="9" ry="5" fill="#fff" opacity=".3" transform="rotate(-25 38 40)"/>' +
      eyes(41, 59, 54, 8.5) +
      '<g class="m-hearts">' + heart(41, 54, 1.1) + heart(59, 54, 1.1) + '</g>' +
      '<path class="m-tear" d="M35 63 q-3 5 0 7 q3 -2 0 -7" fill="#9ad8ff"/>' +
      '<ellipse class="m-cheek" cx="32" cy="68" rx="5" ry="3" fill="#ff9db8" opacity=".7"/><ellipse class="m-cheek" cx="68" cy="68" rx="5" ry="3" fill="#ff9db8" opacity=".7"/>' +
      '<path class="m-mouth mo-n" d="M42 68 Q50 76 58 68" fill="none" stroke="#24506b" stroke-width="2.6" stroke-linecap="round"/>' +
      '<g class="m-mouth mo-big"><path d="M39 65 Q50 86 61 65 Z" fill="#24506b"/><ellipse cx="50" cy="75" rx="5" ry="3" fill="#ff8fa3"/></g>' +
      '<path class="m-mouth mo-sad" d="M42 75 Q50 66 58 75" fill="none" stroke="#24506b" stroke-width="2.6" stroke-linecap="round"/>' +
      '<ellipse class="m-mouth mo-o" cx="50" cy="71" rx="4.5" ry="5.5" fill="#24506b"/>' +
      '<g class="m-hat" style="transform-origin:50px 26px"><path d="M32 27 C32 6 68 6 68 27 Z" fill="#2b2b3a"/><ellipse cx="50" cy="27" rx="23" ry="5" fill="#1d1d28"/><rect x="33" y="19" width="34" height="5" fill="#d94a4a"/></g>' +
      // right arm (bell, paper, pen, magnifier, microphone)
      '<g class="m-arm m-armR" style="transform-origin:73px 64px"><path d="M73 64 C86 62 90 52 86 44" fill="none" stroke="' + B + '" stroke-width="8" stroke-linecap="round"/><circle cx="86" cy="42" r="5" fill="' + B + '"/>' +
        '<g class="m-prop p-bell"><path d="M79 40 C79 26 93 26 93 40 Z" fill="#ffd23f" stroke="#c99a00" stroke-width="1.5"/><rect x="78" y="39" width="16" height="3.4" rx="1.7" fill="#c99a00"/><circle cx="86" cy="45.5" r="2.2" fill="#c99a00"/><path d="M97 28 q5 5 0 10 M75 28 q-5 5 0 10" stroke="#c99a00" fill="none" stroke-width="1.6" stroke-linecap="round"/></g>' +
        '<g class="m-prop p-paper"><rect x="78" y="14" width="25" height="30" rx="2" fill="#fff" stroke="#9aa6b2" stroke-width="1.2"/><path d="M83 22 h15 M83 28 h15 M83 34 h10" stroke="#b8c2cc" stroke-width="2" stroke-linecap="round"/></g>' +
        '<g class="m-prop p-pen"><rect x="85" y="18" width="5" height="24" rx="1.6" fill="#f2b705" transform="rotate(18 87 42)"/><path d="M82 44 l3.5 -7 l3 3 z" fill="#ffe1a3"/></g>' +
        '<g class="m-prop p-lens"><circle cx="93" cy="30" r="8.5" fill="rgba(200,235,255,.5)" stroke="#6b5a3a" stroke-width="2.6"/><path d="M87 37 L83 44" stroke="#6b5a3a" stroke-width="3.2" stroke-linecap="round"/></g>' +
        '<g class="m-prop p-mic"><rect x="84" y="22" width="8" height="15" rx="4" fill="#444"/><path d="M81 31 q7 11 14 0" stroke="#444" fill="none" stroke-width="2"/><path d="M88 40 V44" stroke="#444" stroke-width="2.4"/></g>' +
      '</g>' +
      '<g class="m-prop p-kbd"><rect x="24" y="106" width="52" height="9" rx="2.5" fill="#2b2b3a"/><path d="M29 110.5 h42" stroke="#8a8aa0" stroke-width="3.4" stroke-dasharray="3.4 2.2"/></g>' +
      '</g>' +
      '<g class="m-prop prop-juggle"><circle class="jb jb1" cx="50" cy="-8" r="6" fill="#ef4f4f"/><circle class="jb jb2" cx="50" cy="-8" r="6" fill="#ffd23f"/><circle class="jb jb3" cx="50" cy="-8" r="6" fill="#3fbf6a"/></g>' +
      '<g class="m-prop prop-bubbles" fill="rgba(255,255,255,.55)" stroke="#8fd3f4" stroke-width="2"><circle class="bb bb1" cx="50" cy="72" r="4"/><circle class="bb bb2" cx="50" cy="72" r="6"/><circle class="bb bb3" cx="50" cy="72" r="3"/></g>' +
      '</svg>';
  }

  function tom() {
    var G = '#f0a35a', W = '#fff1dc', D = '#d8873a';
    return '<svg viewBox="0 0 100 120" class="m-svg m-tom" aria-hidden="true"><g class="m-fig">' +
      '<path class="m-tail" style="transform-origin:68px 94px" d="M68 94 C94 92 96 68 84 58" fill="none" stroke="#d8873a" stroke-width="7" stroke-linecap="round"/>' +
      '<g class="m-leg l1"><rect x="36" y="94" width="11" height="20" rx="5.5" fill="#d8873a"/><ellipse cx="41" cy="114" rx="8" ry="4" fill="' + W + '"/></g>' +
      '<g class="m-leg l2"><rect x="53" y="94" width="11" height="20" rx="5.5" fill="#d8873a"/><ellipse cx="58" cy="114" rx="8" ry="4" fill="' + W + '"/></g>' +
      '<ellipse cx="50" cy="78" rx="18" ry="24" fill="' + G + '"/><ellipse cx="50" cy="82" rx="11" ry="17" fill="' + W + '"/>' +
      '<path d="M34 68 C24 78 24 90 28 96" fill="none" stroke="' + G + '" stroke-width="8" stroke-linecap="round"/>' +
      '<g class="m-arm" style="transform-origin:66px 68px"><path d="M66 68 C78 64 84 56 82 48" fill="none" stroke="' + G + '" stroke-width="8" stroke-linecap="round"/><circle cx="82" cy="46" r="5" fill="' + W + '"/></g>' +
      '<path d="M27 30 L24 6 L42 20 Z" fill="' + G + '"/><path d="M73 30 L76 6 L58 20 Z" fill="' + G + '"/><path d="M29 24 L28 12 L37 19 Z" fill="#f7b9a8"/><path d="M71 24 L72 12 L63 19 Z" fill="#f7b9a8"/>' +
      '<ellipse cx="50" cy="38" rx="25" ry="21" fill="' + G + '"/>' +
      '<path d="M50 18 L50 26 M40 20 L42 26 M60 20 L58 26" stroke="' + D + '" stroke-width="3" stroke-linecap="round" fill="none"/>' +
      '<path d="M30 74 L40 72 M30 82 L40 80 M60 72 L70 74 M60 80 L70 82" stroke="' + D + '" stroke-width="3" stroke-linecap="round" fill="none"/>' +
      '<ellipse cx="50" cy="47" rx="17" ry="11" fill="' + W + '"/>' +
      eyes(41, 59, 35, 7) +
      '<path d="M35 27 Q41 24 46 27 M54 27 Q59 24 65 27" fill="none" stroke="#a85f22" stroke-width="2" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="43" rx="4.5" ry="3" fill="#e07a8a"/>' +
      '<path d="M43 50 Q50 57 57 50" fill="none" stroke="#2b2b3a" stroke-width="2" stroke-linecap="round"/>' +
      whiskers(50, 47) +
      '<path d="M40 58 L50 63 L40 68 Z M60 58 L50 63 L60 68 Z" fill="#2fa39a"/><circle cx="50" cy="63" r="3.2" fill="#23857d"/>' +
      '</g>' +
      '<g class="m-prop prop-yarn"><g class="yarn"><circle cx="88" cy="106" r="11" fill="#e8575f"/><path d="M79 103 Q88 96 97 103 M78 109 Q88 102 98 109 M81 114 Q88 108 95 114" stroke="#b83a42" fill="none" stroke-width="1.4"/></g><path d="M68 98 Q74 112 78 108" stroke="#e8575f" fill="none" stroke-width="2" stroke-linecap="round"/></g>' +
      '<g class="m-prop prop-zzz" font-family="sans-serif" font-weight="700" fill="#a85f22"><text class="z z1" x="76" y="14" font-size="18">z</text><text class="z z2" x="86" y="2" font-size="24">Z</text></g>' +
      '</svg>';
  }

  function jerry() {
    var B = '#b7a3d9', L = '#f3ecfa';
    return '<svg viewBox="0 0 100 120" class="m-svg m-jerry" aria-hidden="true"><g class="m-fig">' +
      '<path class="m-tail" style="transform-origin:62px 100px" d="M62 102 C86 106 92 90 82 80 C78 76 84 72 88 74" fill="none" stroke="#e0b5c4" stroke-width="3" stroke-linecap="round"/>' +
      '<g class="m-leg l1"><rect x="38" y="98" width="9" height="14" rx="4.5" fill="#9a85c4"/><ellipse cx="43" cy="112" rx="7" ry="3.5" fill="' + L + '"/></g>' +
      '<g class="m-leg l2"><rect x="53" y="98" width="9" height="14" rx="4.5" fill="#9a85c4"/><ellipse cx="58" cy="112" rx="7" ry="3.5" fill="' + L + '"/></g>' +
      '<ellipse cx="50" cy="86" rx="15" ry="18" fill="' + B + '"/><ellipse cx="50" cy="90" rx="9" ry="12" fill="' + L + '"/>' +
      '<path d="M36 80 C28 86 28 94 32 98" fill="none" stroke="' + B + '" stroke-width="6" stroke-linecap="round"/>' +
      '<g class="m-arm" style="transform-origin:64px 78px"><path d="M64 78 C74 74 78 66 76 60" fill="none" stroke="' + B + '" stroke-width="6" stroke-linecap="round"/><circle cx="76" cy="58" r="4" fill="' + L + '"/></g>' +
      '<circle cx="27" cy="32" r="15" fill="' + B + '"/><circle cx="27" cy="32" r="10" fill="#f7c6d9"/><circle cx="73" cy="32" r="15" fill="' + B + '"/><circle cx="73" cy="32" r="10" fill="#f7c6d9"/>' +
      '<ellipse cx="50" cy="52" rx="21" ry="19" fill="' + B + '"/><ellipse cx="50" cy="58" rx="13" ry="10" fill="' + L + '"/>' +
      eyes(42, 58, 47, 6.5) +
      '<circle cx="50" cy="55" r="3.4" fill="#5b3f7a"/>' +
      '<path d="M42 62 Q50 69 58 62" fill="none" stroke="#5b3f7a" stroke-width="2" stroke-linecap="round"/><rect x="47.5" y="63.5" width="2.6" height="3.4" fill="#fff"/><rect x="50.6" y="63.5" width="2.6" height="3.4" fill="#fff"/>' +
      whiskers(50, 57) +
      '<path d="M34 70 Q50 78 66 70 L64 76 Q50 84 36 76 Z" fill="#4fb36a"/><rect x="58" y="74" width="7" height="14" rx="3" fill="#4fb36a"/>' +
      '</g>' +
      '<g class="m-prop prop-cheese"><g class="chz"><path d="M14 80 L42 72 L42 90 L14 90 Z" fill="#ffd34d" stroke="#d9a400" stroke-width="1.6" stroke-linejoin="round"/><circle cx="23" cy="83" r="2.6" fill="#e8b400"/><circle cx="33" cy="78" r="2.1" fill="#e8b400"/><circle cx="31" cy="86" r="1.9" fill="#e8b400"/></g></g>' +
      '</svg>';
  }



  // ---- Zippy: a folded-paper rocket with a face. It hovers on a little flame instead of walking.
  function zippy() {
    return '<svg viewBox="0 0 100 120" class="m-svg m-zippy" aria-hidden="true"><g class="m-fig">' +
      '<g class="m-flame" style="transform-origin:50px 92px"><path d="M40 92 Q50 120 60 92 Z" fill="#f4a340"/><path d="M45 92 Q50 108 55 92 Z" fill="#ffe08a"/></g>' +
      '<path class="m-wing wl" d="M28 62 L8 98 L28 92 Z" fill="#e6e9f2" stroke="#b9bfcf" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path class="m-wing wr" d="M72 62 L92 98 L72 92 Z" fill="#e6e9f2" stroke="#b9bfcf" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M50 6 L72 44 L72 92 L50 84 L28 92 L28 44 Z" fill="#ffffff" stroke="#b9bfcf" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M50 6 L50 84" stroke="#dfe3ee" stroke-width="1.5" fill="none"/>' +
      '<path d="M50 6 L63 30 L37 30 Z" fill="#e0653a"/>' +
      eyes(41, 59, 48, 7) +
      '<path d="M44 62 Q50 68 56 62" fill="none" stroke="#2b2b3a" stroke-width="2.2" stroke-linecap="round"/>' +
      '<circle cx="34" cy="60" r="3.2" fill="#f7b4b4"/><circle cx="66" cy="60" r="3.2" fill="#f7b4b4"/>' +
      '</g></svg>';
  }

  // ---- Slink: a sleek black snake, seen from the side. It crawls all over the screen on its own, in straight runs
  // with turns like the classic snake game, eating the apples scattered about and growing with every one.
  function snake() {
    var G = '#15171d', GD = '#08090c', GL = '#3a3e4a', HL = '#6b7184';
    return '<svg viewBox="0 0 100 120" class="m-svg m-snake" aria-hidden="true"><g class="m-fig">' +
      '<g class="m-head" style="transform-origin:50px 90px">' +
      '<g class="m-tongue" style="transform-origin:92px 94px"><path d="M92 94 h14 M106 94 l7 -5 M106 94 l7 5" stroke="#e8374f" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>' +
      '<ellipse cx="46" cy="88" rx="26" ry="19" fill="' + G + '"/>' +
      '<path d="M40 72 Q64 60 86 74 Q99 82 98 92 Q94 104 74 105 Q50 108 36 102 Q26 94 28 84 Q32 76 40 72 Z" fill="' + G + '"/>' +
      '<path d="M32 98 Q56 110 90 102 Q96 98 97 94 Q70 102 40 96 Z" fill="' + GL + '"/>' +
      '<path d="M40 76 Q62 66 84 78" fill="none" stroke="' + HL + '" stroke-width="2.6" stroke-linecap="round" opacity=".55"/>' +
      '<path d="M36 82 Q48 74 60 74" fill="none" stroke="' + HL + '" stroke-width="1.6" stroke-linecap="round" opacity=".35"/>' +
      '<g class="m-eyes"><g class="m-eye" style="transform-origin:66px 80px"><circle cx="66" cy="80" r="8.6" fill="#ffd34d"/><circle cx="66" cy="80" r="8.6" fill="none" stroke="#c98a0c" stroke-width="1.4"/><ellipse class="m-pupil" cx="67" cy="80" rx="2.6" ry="6.6" fill="#0a0a0d"/><circle cx="63.6" cy="76.6" r="2.2" fill="#fff"/></g></g>' +
      '<circle cx="93" cy="86" r="1.8" fill="#000"/>' +
      '<path class="m-smile" d="M58 97 Q78 106 96 95" fill="none" stroke="' + HL + '" stroke-width="2" stroke-linecap="round" opacity=".8"/>' +
      '<g class="m-mw"><path d="M60 94 Q80 90 98 94 Q94 112 74 112 Q62 110 60 94 Z" fill="#5a1620"/><ellipse cx="80" cy="104" rx="9" ry="4" fill="#d9626f"/></g>' +
      '</g></g>' +
      '<g class="m-prop prop-hiss" font-family="Arial,sans-serif" font-weight="800" font-size="14" fill="#444a5a"><text x="50" y="40" transform="rotate(8 50 40)">SSS!</text></g>' +
      '</svg>';
  }

  // A face used by Peekaboo's own mascots: dark dot eyes with a shine, a small smile and soft blush.
  // The ".m-eye / .m-pupil" groups keep the shared blinking and mouse-following working.
  function dotEyes(lx, rx, y, r) {
    function one(x) {
      return '<g class="m-eye" style="transform-origin:' + x + 'px ' + y + 'px"><circle class="m-pupil" cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#26215C"/><circle cx="' + (x + 1.2) + '" cy="' + (y - 1.2) + '" r="' + (r * 0.3) + '" fill="#fff"/></g>';
    }
    return '<g class="m-eyes">' + one(lx) + one(rx) + '</g>';
  }

  // ---- Boo: a friendly lilac ghost who plays peekaboo. Glides along the top of the app and covers its eyes now and then.
  function boo() {
    var G = '#CECBF6';
    return '<svg viewBox="0 0 64 64" class="m-svg m-boo" aria-hidden="true"><g class="m-fig">' +
      '<g class="m-arm m-armL" style="transform-origin:14px 42px"><ellipse cx="9" cy="42" rx="4.5" ry="3.2" fill="' + G + '"/></g>' +
      '<g class="m-arm m-armR" style="transform-origin:50px 42px"><ellipse cx="55" cy="42" rx="4.5" ry="3.2" fill="' + G + '"/></g>' +
      '<path d="M10 58V28A22 22 0 0 1 54 28V58L45.3 51L36.7 58L28 51L19.3 58Z" fill="' + G + '"/>' +
      dotEyes(24, 40, 28, 3.6) +
      '<ellipse class="m-cheek" cx="17.5" cy="35" rx="3.6" ry="3.2" fill="#F4A6C0" opacity=".85"/><ellipse class="m-cheek" cx="46.5" cy="35" rx="3.6" ry="3.2" fill="#F4A6C0" opacity=".85"/>' +
      '<path class="m-mouth mo-n" d="M28 36Q32 40 36 36" fill="none" stroke="#26215C" stroke-width="2.2" stroke-linecap="round"/>' +
      '<g class="m-mouth mo-big"><path d="M27 35Q32 46 37 35Z" fill="#26215C"/></g>' +
      '<g class="m-prop p-peek"><ellipse cx="23" cy="28" rx="8" ry="6" fill="' + G + '" stroke="#B3AEEA" stroke-width="1.2"/><ellipse cx="41" cy="28" rx="8" ry="6" fill="' + G + '" stroke="#B3AEEA" stroke-width="1.2"/></g>' +
      '</g></svg>';
  }

  // ---- Zip: a kite with a face. Flies freely around the window, tail swaying.
  function zip() {
    return '<svg viewBox="0 0 64 66" class="m-svg m-zip" aria-hidden="true"><g class="m-fig">' +
      '<g class="m-tail"><path d="M32 51Q25 55 32 57Q39 59 33 63" fill="none" stroke="#3C3489" stroke-width="2" stroke-linecap="round"/><circle cx="29" cy="55.5" r="2.2" fill="#F2B705"/><circle cx="35.5" cy="59.5" r="2.2" fill="#F2B705"/></g>' +
      '<path d="M32 3L12 27L32 51Z" fill="#7DB4F0"/><path d="M32 3L52 27L32 51Z" fill="#F0765A"/>' +
      dotEyes(25.5, 38.5, 26, 3) +
      '<path class="m-mouth mo-n" d="M28.5 32Q32 35.5 35.5 32" fill="none" stroke="#26215C" stroke-width="2.2" stroke-linecap="round"/>' +
      '<g class="m-mouth mo-big"><path d="M27.5 31Q32 41 36.5 31Z" fill="#26215C"/></g>' +
      '</g></svg>';
  }

  var BUILD = { boo: boo, oswald: oswald, zippy: zippy };
  if (window.Cast) Object.keys(window.Cast.build).forEach(function (k) { BUILD[k] = window.Cast.build[k]; });   // the cute round-faced set replaces the older drawings
  var FLYERS = { zippy: 1, zip: 1, bumble: 1, boo: 1 };   // nature: the rocket, kite, bee and ghost fly all around the window
  var HOPPERS = { ribbit: 1 };                              // nature: the frog gets about by jumping

  var lane = null, bubble = null, walkers = [], mode = 'none', talk = true;
  var raf = 0, last = 0, bubbleTimer = null, bubbleOwner = null, wired = false, lastType = 0, round = 0;
  var lastEmoji = 0;
  var mouse = { x: -1, y: -1 }, anticTimer = null, typingTimer = null;

  function reduced() { return document.body.classList.contains('a11y-motion'); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }

  function make() {
    if (lane) return;
    lane = document.createElement('div');
    lane.className = 'mascot-lane';
    lane.hidden = true;
    lane.setAttribute('aria-hidden', 'true');
    bubble = document.createElement('div');
    bubble.className = 'mascot-bubble';
    bubble.hidden = true;
    lane.appendChild(bubble);
    document.body.appendChild(lane);                         // a full-window layer: everyone roams the whole screen
  }

  function clearWalkers() {
    snakeClear();
    if (chase) { chase.timers.forEach(clearTimeout); chase.drops.forEach(function (d) { if (d.el.parentNode) d.el.parentNode.removeChild(d.el); }); chase = null; }
    clearTimeout(chaseTimer);
    walkers.forEach(function (w) { if (w.el.parentNode) w.el.parentNode.removeChild(w.el); });
    walkers = [];
    bubbleOwner = null;
    bubble.hidden = true;
  }

  function addWalker(id, i, total) {
    var el = document.createElement('div');
    el.className = 'walker is-' + id;
    var size = SIZE[id] || 46;
    el.style.width = size + 'px';
    el.style.height = Math.round(size * 1.12) + 'px';
    var flip = document.createElement('div');
    flip.className = 'flip';
    var anim = document.createElement('div');
    anim.className = 'anim' + (window.Cast && window.Cast.build[id] ? ' cast' : '');
    anim.innerHTML = BUILD[id]() + (window.Cast && window.Cast.fx ? window.Cast.fx(id) : '');
    flip.appendChild(anim);
    el.appendChild(flip);
    lane.appendChild(el);
    var h = Math.round(size * 1.12);
    refreshSurfs(performance.now(), true);
    var s0 = pickSurf(null, 0, h) || { x1: 0, x2: window.innerWidth, y: window.innerHeight - 4 };
    var w = {
      id: id, el: el, flip: flip, size: size, h: h, surf: s0, y: s0.y - h + 4, leap: null, nextHop: performance.now() + 6000 + Math.random() * 6000,
      x: s0.x1 + Math.random() * Math.max(0, s0.x2 - s0.x1 - size),
      dir: Math.random() < 0.5 ? 1 : -1,
      speed: (SPEED[id] || 30) * (0.85 + Math.random() * 0.3),
      pause: 0, actTimer: null, cheerTimer: null, mult: 1, scene: null, sceneTimer: null, last: null, home: (i + 0.5) / total, nextScene: performance.now() + 700 + Math.random() * 3500, free: false,
      pupils: Array.prototype.slice.call(el.querySelectorAll('.m-pupil'))
    };
    if (FLYERS[id]) { w.fly = true; w.ang = -Math.PI / 2; w.tx = rnd(40, window.innerWidth - 80); w.ty = rnd(40, window.innerHeight - 120); w.x = rnd(0, window.innerWidth - size); w.y = rnd(40, window.innerHeight - h); w.lastDot = 0; }
    walkers.push(w);
    wireDrag(w);
    place(w);
  }

  function place(w) {
    w.el.style.transform = 'translate(' + Math.round(w.x) + 'px,' + Math.round(w.y) + 'px)' + (w.rot ? ' rotate(' + w.rot.toFixed(1) + 'deg)' : '');
    w.flip.style.transform = (w.dir < 0 && !w.fly) ? 'scaleX(-1)' : 'none';
    if (w.fly && !w.held) {
      w.flip.style.transform = 'none';
      // The rocket points along its path. The kite only leans into the wind, so its face never turns upside down.
      var turn = (w.id === 'zip' || w.id === 'bumble' || w.id === 'boo') ? Math.cos(w.ang) * 0.4 : w.ang + Math.PI / 2;
      w.el.style.transform = 'translate(' + Math.round(w.x) + 'px,' + Math.round(w.y) + 'px) rotate(' + turn.toFixed(3) + 'rad)';
    }
  }


  // ---- Pick me up! Every mascot can be grabbed and carried. They dangle and squirm while held, drop onto whatever is below, land with a squash, then crawl away like a tiny commando.
  var HOVER_HINT = ['Pick me up!', 'Ooh, a lift?', 'Carry me!', 'Grab me!', 'Up, up!'];
  var HELD_LINES = ['Wheee!', 'Whoa!', 'Eep! I am flying!', 'Put me... never mind, keep going!', 'Not the fluff!', 'Higher!'];
  var CRAWL_LINES = ['*army crawl*', 'Mission: sneak!', 'Crawl crawl crawl...', 'Nobody saw that.', 'Stealth mode.', 'Low profile!'];

  function dust(x, y, n) {
    if (reduced() || !lane) return;
    for (var i = 0; i < (n || 1); i++) {
      var d = document.createElement('i');
      d.className = 'm-dust';
      d.style.left = Math.round(x + (Math.random() - 0.5) * 18) + 'px';
      d.style.top = Math.round(y) + 'px';
      d.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 36) + 'px');
      lane.appendChild(d);
      setTimeout(function (el) { if (el.parentNode) el.parentNode.removeChild(el); }, 800, d);
    }
  }

  function wireDrag(w) {
    var el = w.el, ox = 0, oy = 0, sx = 0, sy = 0, moved = false, down = false, hinted = false;
    el.addEventListener('pointerenter', function () {
      w.hover = true;
      if (!hinted && !w.held && !w.fall && !w.crawl && Math.random() < 0.6) { hinted = true; showText(w, pick(HOVER_HINT), 1700); }
    });
    el.addEventListener('pointerleave', function () { w.hover = false; });
    el.addEventListener('pointerdown', function (e) {
      if (e.button || down) return;
      down = true; moved = false;
      sx = e.clientX; sy = e.clientY; ox = e.clientX - w.x; oy = e.clientY - w.y;
      e.preventDefault();
      document.addEventListener('pointermove', move, true);
      document.addEventListener('pointerup', up, true);
      document.addEventListener('pointercancel', up, true);
    });
    function move(e) {
      if (!down) return;
      if (!moved) {
        if (Math.hypot(e.clientX - sx, e.clientY - sy) < 5) return;
        moved = true; grab(w);
      }
      var iw = window.innerWidth, ih = window.innerHeight;
      w.x = Math.max(-10, Math.min(iw - w.size + 10, e.clientX - ox));
      w.y = Math.max(0, Math.min(ih - w.h, e.clientY - oy));
      w.rotT = Math.max(-32, Math.min(32, (w.rotT || 0) + (e.movementX || 0) * 1.2));
      place(w);
      start();
    }
    function up() {
      document.removeEventListener('pointermove', move, true);
      document.removeEventListener('pointerup', up, true);
      document.removeEventListener('pointercancel', up, true);
      if (!down) return;
      down = false;
      if (moved) release(w);
      else {                                                       // just a poke
        w.el.classList.remove('cheer'); void w.el.offsetWidth; w.el.classList.add('cheer');
        clearTimeout(w.cheerTimer);
        w.cheerTimer = setTimeout(function () { w.el.classList.remove('cheer'); }, 700);
        if (w.id === 'spidy' && window.Weather && Math.random() < 0.34 && window.Weather.webStorm()) return;   // a poke sometimes sets off the web storm
        showText(w, pick(ANTIC[w.id] || [GREETING[w.id] || 'Hi!']), 2200);
        puff(w, ANTIC_FX[w.id] || '❤️');
      }
    }
  }

  function grab(w) {
    landHop(w);
    endScene(w);
    clearTimeout(w.actTimer);
    w.leap = null; w.fall = null; w.crawl = null; w.vy = 0; w.rot = w.rot || 0; w.rotT = 0;
    w.held = true;
    w.el.classList.remove('acting', 'walking', 'running', 'landing', 'crawl', 'falling', 'cheer', 'recover');
    w.el.classList.add('held');
    w.el.style.zIndex = 6;
    showText(w, pick(HELD_LINES), 1600);
    start();
  }

  function release(w) {
    var now = performance.now();
    w.held = false;
    w.el.classList.remove('held');
    if (w.fly) {                                                   // fliers shake it off, wobble, then zoom away
      w.rot = 0; w.rotT = 0; w.el.style.zIndex = '';
      w.pause = now + 1100; w.el.classList.add('recover');
      setTimeout(function () { w.el.classList.remove('recover'); }, 1100);
      w.tx = rnd(30, window.innerWidth - 30); w.ty = rnd(40, window.innerHeight - 40);
      return;
    }
    var cx = w.x + w.size / 2, feet = w.y + w.h - 4, best = null;
    surfs.forEach(function (s) {
      if (s.y >= feet - 8 && cx > s.x1 - 8 && cx < s.x2 + 8 && (!best || s.y < best.y)) best = s;
    });
    if (!best) best = surfs[surfs.length - 1] || { x1: 0, x2: window.innerWidth, y: window.innerHeight - 2 };
    w.fall = { surf: best }; w.vy = 0;
    w.el.classList.add('falling');
    w.nextScene = now + 6000;
  }

  function fallStep(w, now, dt) {
    var iw = window.innerWidth;
    w.vy += 2100 * dt;
    w.y += w.vy * dt;
    w.rot += (0 - (w.rot || 0)) * Math.min(1, dt * 8);
    var ground = w.fall.surf.y - w.h + 4;
    if (w.y >= ground) {
      w.y = ground; w.rot = 0; w.vy = 0;
      var surf = w.fall.surf;
      w.surf = surf; w.fall = null; w.leap = null;
      w.el.classList.remove('falling');
      w.el.classList.add('landing');
      dust(w.x + w.size / 2, w.y + w.h - 2, 5);
      w.el.style.zIndex = '';
      var dir = (w.x + w.size / 2) > (surf.x1 + surf.x2) / 2 ? -1 : 1;
      w.dir = dir;
      w.crawl = { start: now + 520, until: now + 520 + 2900, lastDust: 0, said: false };
      setTimeout(function () { w.el.classList.remove('landing'); if (w.crawl) w.el.classList.add('crawl'); }, 520);
    }
    place(w);
  }

  function crawlStep(w, now, dt) {
    var c = w.crawl;
    w.el.classList.remove('walking', 'running');
    if (now < c.start) { place(w); return; }
    if (!c.said) { c.said = true; showText(w, pick(CRAWL_LINES), 2200); }
    if (now >= c.until) {
      w.crawl = null; w.el.classList.remove('crawl');
      w.pause = now + 500; w.nextScene = now + 2500; w.mult = 1;
      place(w); return;
    }
    var lo = w.surf.x1, hi = Math.max(lo, w.surf.x2 - w.size);
    w.x += w.dir * 38 * dt;
    if (w.x <= lo) { w.x = lo; w.dir = 1; } else if (w.x >= hi) { w.x = hi; w.dir = -1; }
    if (now - c.lastDust > 170) { c.lastDust = now; dust(w.x + w.size / 2 - w.dir * w.size * 0.35, w.y + w.h - 3, 1); }
    place(w);
  }

  // Zippy flies freely all over the window, turning gently toward random spots and leaving a trail of sparks.
  function flyStep(w, now, dt) {
    var iw = window.innerWidth, ih = window.innerHeight;
    var cx = w.x + w.size / 2, cy = w.y + w.h / 2;
    var k = dt * 60;
    if (now < w.pause || w.el.classList.contains('acting')) {            // doing a trick: hover upright
      var up = -Math.PI / 2, d0 = Math.atan2(Math.sin(up - w.ang), Math.cos(up - w.ang));
      w.ang += d0 * Math.min(1, 0.12 * k);
      return;
    }
    if (Math.hypot(w.tx - cx, w.ty - cy) < 60) { w.tx = rnd(30, iw - 30); w.ty = rnd(40, ih - 40); }
    var want = Math.atan2(w.ty - cy, w.tx - cx);
    var diff = Math.atan2(Math.sin(want - w.ang), Math.cos(want - w.ang));
    w.ang += Math.max(-0.05 * k, Math.min(0.05 * k, diff));
    var sp = (w.mult > 1 ? 150 : 95);
    w.x += Math.cos(w.ang) * sp * dt; w.y += Math.sin(w.ang) * sp * dt;
    w.x = Math.max(-10, Math.min(iw - w.size + 10, w.x)); w.y = Math.max(0, Math.min(ih - w.h, w.y));
    if (w.id === 'zippy' && now - w.lastDot > 90 && !reduced()) {
      w.lastDot = now;
      var d = document.createElement('i');
      d.className = 'z-dot';
      d.style.left = Math.round(w.x + w.size / 2 - Math.cos(w.ang) * 30) + 'px';
      d.style.top = Math.round(w.y + w.h / 2 - Math.sin(w.ang) * 30) + 'px';
      lane.appendChild(d);
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 900);
    }
  }

  // The frog never walks: crouch, jump a short way in an arc, land, croak a moment, jump again.
  function hopStep(w, now) {
    var base = w.surf.y - w.h + 4, lo = w.surf.x1, hi = Math.max(lo, w.surf.x2 - w.size);
    if (!w.jmp) { w.jmp = { t0: now, dur: rnd(480, 620), x0: w.x, dx: w.dir * rnd(60, 115), arc: rnd(26, 44) }; w.el.classList.add('hopping'); }
    var J = w.jmp, k = Math.min(1, (now - J.t0) / J.dur);
    w.x = Math.max(lo, Math.min(hi, J.x0 + J.dx * k));
    w.y = base - J.arc * Math.sin(Math.PI * k);
    if (k >= 1) {
      w.y = base; w.jmp = null; w.el.classList.remove('hopping');
      w.pause = now + rnd(250, 700);
      if (w.x <= lo) w.dir = 1; else if (w.x >= hi) w.dir = -1; else if (Math.random() < 0.2) w.dir = -w.dir;
    }
    place(w);
  }
  function landHop(w) { if (w.jmp) { w.jmp = null; w.y = w.surf.y - w.h + 4; w.el.classList.remove('hopping'); } }

  // Spidy shoots webs one at a time onto the open note: a flash at his hand, a thread that zips out in a blink,
  // a splat that sticks, then the free end drops and hangs, swaying, before it fades.
  function sprayWebs(w) {
    if (reduced() || !lane) return;
    var NS = 'http://www.w3.org/2000/svg', iw = window.innerWidth, ih = window.innerHeight;
    var host = document.getElementById('doc') || document.getElementById('text') || document.getElementById('md'), box = host && host.getBoundingClientRect();
    var L = 24, T0 = 70, Rr = iw - 24, B0 = ih - 70;
    if (box && box.width > 160 && box.height > 90) { L = Math.max(L, box.left + 24); Rr = Math.min(Rr, box.right - 24); T0 = Math.max(T0, box.top + 16); B0 = Math.min(B0, box.bottom - 40); }
    if (B0 < T0 + 40) B0 = T0 + 40;
    var ox = w.x + w.size / 2 + (w.dir < 0 ? -12 : 12), oy = w.y + w.h * 0.4;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'web-spray'); svg.setAttribute('width', iw); svg.setAttribute('height', ih); svg.setAttribute('aria-hidden', 'true');
    function mk(tag, at, par) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (par) par.appendChild(e); return e; }
    var web = '', R = 22, a;
    for (a = 0; a < 8; a++) web += 'M0 0L' + (Math.cos(a * Math.PI / 4) * R).toFixed(1) + ' ' + (Math.sin(a * Math.PI / 4) * R).toFixed(1);
    [8, 15, 22].forEach(function (r) { for (var a = 0; a < 8; a++) { var a1 = a * Math.PI / 4, a2 = a1 + Math.PI / 4, m = a1 + Math.PI / 8; web += (a ? 'L' : 'M') + (Math.cos(a1) * r).toFixed(1) + ' ' + (Math.sin(a1) * r).toFixed(1) + 'Q' + (Math.cos(m) * r * 0.85).toFixed(1) + ' ' + (Math.sin(m) * r * 0.85).toFixed(1) + ' ' + (Math.cos(a2) * r).toFixed(1) + ' ' + (Math.sin(a2) * r).toFixed(1); } });
    var N = 3, GAP = 1100, LIFE = 3800, shots = [], i;
    for (i = 0; i < N; i++) {
      var g = mk('g', {}, svg), dk = mk('path', { 'class': 'ws-thread ws-dark' }, g), wt = mk('path', { 'class': 'ws-thread' }, g),
        sp = mk('g', {}, g), fl = mk('path', { d: 'M0 -20L4.5 -5.5L20 0L4.5 5.5L0 20L-4.5 5.5L-20 0L-4.5 -5.5Z', 'class': 'ws-flash' }, g);
      mk('path', { d: web, 'class': 'ws-web' }, sp);
      var tx = rnd(L, Rr), ty = rnd(T0, B0);
      shots.push({ dk: dk, wt: wt, sp: sp, fl: fl, tx: tx, ty: ty, hang: rnd(70, 120), side: Math.random() < .5 ? -1 : 1, ang: Math.atan2(ty - oy, tx - ox) });
    }
    lane.appendChild(svg);
    function sm(t, x, y) { var k = Math.max(0, Math.min(1, (t - x) / (y - x))); return k * k * (3 - 2 * k); }
    function Q(a, c, b) { return 'M' + a[0].toFixed(1) + ' ' + a[1].toFixed(1) + 'Q' + c[0].toFixed(1) + ' ' + c[1].toFixed(1) + ' ' + b[0].toFixed(1) + ' ' + b[1].toFixed(1); }
    var t0 = performance.now(), SWING_AT = (N - 1) * GAP + 1300, SWING_MS = 1100, total = SWING_AT + SWING_MS + 900, swung = false, last = shots[N - 1];
    // after the last web sticks, Spidy swings along it to that spot (lands on the nearest surface under it)
    function startSwing() {
      swung = true;
      var best = null, bd = 1e9;
      surfs.forEach(function (s) { if (s.y < w.h + 4) return; var dy = Math.max(0, s.y - last.ty), dx = last.tx < s.x1 ? s.x1 - last.tx : (last.tx > s.x2 ? last.tx - s.x2 : 0), d = dy + dx * 1.5 + (s.y < last.ty - 60 ? 400 : 0); if (d < bd) { bd = d; best = s; } });
      if (!best || w.leap || w.fly || w.fall || w.held) return;
      landHop(w);
      var nx = Math.max(best.x1, Math.min(Math.max(best.x1, best.x2 - w.size), last.tx - w.size / 2)), ny = best.y - w.h + 4;
      w.leap = { fx: w.x, fy: w.y, tx: nx, ty: ny, t0: performance.now(), dur: SWING_MS, arc: -Math.min(120, 40 + Math.abs(ny - w.y) * .2), surf: best };
      w.dir = nx >= w.x ? 1 : -1; w.el.classList.add('leap');
      setTimeout(function () { w.el.classList.remove('leap'); }, SWING_MS);
      start();
    }
    (function frame(now) {
      var el = now - t0;
      if (el > total || !svg.parentNode) { if (svg.parentNode) svg.parentNode.removeChild(svg); return; }
      if (!swung && el >= SWING_AT) startSwing();
      var hx = w.x + w.size / 2, hy = w.y + w.h * 0.4;
      shots.forEach(function (S, i) {
        var u = (el - i * GAP) / 1000;
        if (i === N - 1 && swung) {   // the held thread: anchored at the splat, other end rides with Spidy, then lets go and hangs
          var v = (el - SWING_AT) / 1000, g2 = sm(v, SWING_MS / 1000, SWING_MS / 1000 + .5), F2 = [hx + (S.tx + S.side * 6 - hx) * g2, hy + (S.ty + S.hang - hy) * g2], op2 = 1 - sm(v, 1.4, 2.0);
          var C2 = [(S.tx + F2[0]) / 2, (S.ty + F2[1]) / 2 + 8], d2 = Q([S.tx, S.ty], C2, F2);
          S.dk.setAttribute('d', d2); S.wt.setAttribute('d', d2); S.dk.setAttribute('stroke-width', '5.2'); S.wt.setAttribute('stroke-width', '2.8');
          S.dk.setAttribute('opacity', (.3 * op2).toFixed(2)); S.wt.setAttribute('opacity', op2.toFixed(2));
          S.sp.setAttribute('transform', 'translate(' + S.tx.toFixed(1) + ' ' + S.ty.toFixed(1) + ') scale(' + Math.max(0, op2).toFixed(2) + ')');
          S.fl.setAttribute('transform', 'translate(0 0) scale(0)');
          return;
        }
        if (u < 0 || u > LIFE / 1000) { S.dk.setAttribute('opacity', 0); S.wt.setAttribute('opacity', 0); S.sp.setAttribute('transform', 'translate(0 0) scale(0)'); S.fl.setAttribute('transform', 'translate(0 0) scale(0)'); return; }
        var k = sm(u, 0, .09), E = [ox + (S.tx - ox) * k, oy + (S.ty - oy) * k], F, C, op = 1 - sm(u, 3.1, 3.8), rr = sm(u, .5, .95);
        var H0 = [S.tx + S.side * 6, S.ty + S.hang], dec = Math.exp(-Math.max(0, u - .95) / 2.2), sw = u > .5 ? 11 * Math.sin(2.4 * (u - .4)) * dec : 0;
        if (k < 1) { F = [ox, oy]; C = [(E[0] + F[0]) / 2, (E[1] + F[1]) / 2]; }
        else { F = [ox + (H0[0] + sw - ox) * rr, oy + (H0[1] - oy) * rr]; C = [(E[0] + F[0]) / 2 + sw * .4, (E[1] + F[1]) / 2 + 16 * sm(u, .1, .4) * (1 - rr) + 5 * rr]; }
        var d = Q(E, C, F), wd = 3.2 - rr;
        S.dk.setAttribute('d', d); S.wt.setAttribute('d', d);
        S.dk.setAttribute('stroke-width', (wd + 2.4).toFixed(1)); S.wt.setAttribute('stroke-width', wd.toFixed(1));
        S.dk.setAttribute('opacity', (.3 * op).toFixed(2)); S.wt.setAttribute('opacity', op.toFixed(2));
        var sc = sm(u, .07, .2) * (1.15 - .15 * sm(u, .2, .4)) * op;
        S.sp.setAttribute('transform', 'translate(' + S.tx.toFixed(1) + ' ' + S.ty.toFixed(1) + ') scale(' + Math.max(0, sc).toFixed(2) + ')');
        var fs = u < .22 ? Math.sin(Math.min(1, u / .22) * Math.PI) * 1.3 : 0;
        S.fl.setAttribute('transform', 'translate(' + ox.toFixed(1) + ' ' + oy.toFixed(1) + ') rotate(' + (S.ang * 57.3 + u * 200).toFixed(0) + ') scale(' + fs.toFixed(2) + ')');
      });
      requestAnimationFrame(frame);
    })(t0);
  }

  function tick(now) {
    raf = 0;
    if (!lane || lane.hidden || !walkers.length) return;
    var dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    var still = reduced();
    if (now - surfAt > 900) refreshSurfs(now);
    if (chase) chaseStep(now, dt);
    snakeStep(now, dt);
    walkers.forEach(function (w) {
      lookAtMouse(w);
      if (w.held) { w.el.classList.remove('walking', 'running'); w.rot = (w.rot || 0) + ((w.rotT || 0) - (w.rot || 0)) * Math.min(1, dt * 12); w.rotT *= 0.88; place(w); return; }
      if (w.fall) { fallStep(w, now, dt); return; }
      if (w.crawl) { crawlStep(w, now, dt); return; }
      if (w.hover && !w.fly && !w.leap) { w.el.classList.remove('walking', 'running'); place(w); return; }
      if (w.fly) { w.el.classList.add('walking'); if (!still) flyStep(w, now, dt); place(w); return; }
      if (w.leap) { stepLeap(w, now); place(w); w.el.classList.remove('walking', 'running'); return; }
      var paused = still || now < w.pause;
      w.el.classList.toggle('walking', !paused && !HOPPERS[w.id]);
      w.el.classList.toggle('running', !paused && (w.mult || 1) >= 2.2);
      if (paused) return;
      if (HOPPERS[w.id]) { hopStep(w, now); return; }
      w.x += w.dir * w.speed * (w.mult || 1) * dt;
      // everyone walks the whole surface they stand on, edge to edge
      var lo = w.surf.x1;
      var hi = Math.max(lo, w.surf.x2 - w.size);
      if (w.x <= lo) { w.x = lo; w.dir = 1; }
      else if (w.x > hi + 2) { w.dir = -1; w.x -= Math.min(w.x - hi, 90 * dt); }      // the window got narrower: glide back in
      else if (w.x >= hi) { w.x = hi; w.dir = -1; }
      else if (Math.random() < 0.004) w.dir = -w.dir;
      place(w);
    });
    if (bubbleOwner && !bubble.hidden) placeBubble(bubbleOwner);
    raf = requestAnimationFrame(tick);
  }

  // Eyes follow the mouse pointer.
  function lookAtMouse(w) {
    var tx = mouse.x, ty = mouse.y, reach = 2.6;
    if (w.watch && performance.now() < w.watch.until) { tx = w.watch.x; ty = w.watch.y; reach = 3.6; }   // watching you type: look at the caret
    if (!w.pupils.length || tx < 0) return;
    var r = w.el.getBoundingClientRect();
    var dx = tx - (r.left + r.width / 2);
    var dy = ty - (r.top + r.height * 0.4);
    var d = Math.sqrt(dx * dx + dy * dy) || 1;
    var k = Math.min(1, d / 160);
    var ox = (dx / d) * k * reach * (w.dir < 0 ? -1 : 1);
    var oy = (dy / d) * k * reach;
    var t = 'translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px)';
    w.pupils.forEach(function (p) { p.style.transform = t; });
  }

  // A little puff of emoji floats up from a character.
  function puff(w, emoji) {
    if (!w || !emoji || reduced() || !lane) return;
    var f = document.createElement('span');
    f.className = 'mascot-fx';
    f.textContent = emoji;
    f.style.left = Math.round(w.x + w.size / 2 - 8) + 'px';
    f.style.bottom = 'auto';
    f.style.top = Math.round(w.y + w.h * 0.25) + 'px';
    lane.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 1300);
  }

  function start() {
    if (raf || !lane || lane.hidden) return;
    last = 0;
    raf = requestAnimationFrame(tick);
  }

  // Everything on screen with a flat top edge is somewhere to stand: buttons, note cards, the search bar, images... plus the floor.
  var surfs = [], surfAt = 0;
  var SURF_SEL = '.top-actions .btn, .top-actions .theme-wrap > .btn, .searchbox, .listbar .chip, .listbar .tool, .item, .sheet, .proj-head, .tabs, .rail, .gchip, .link-chip, .blk, .toolbar, .editor-bar, .notes-split';

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function refreshSurfs(now, quiet) {
    var iw = window.innerWidth, ih = window.innerHeight, out = [];
    Array.prototype.forEach.call(document.querySelectorAll(SURF_SEL), function (el) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
      var r = el.getBoundingClientRect();
      if (r.width < 80 || r.height < 14) return;
      if (r.top < 30 || r.top > ih - 90 || r.right < 20 || r.left > iw - 20) return;
      out.push({ x1: Math.max(4, r.left), x2: Math.min(iw - 4, r.right), y: Math.round(r.top) });
    });
    out.push({ x1: 4, x2: Math.max(120, iw - 4), y: ih - 2, floor: true });
    surfs = out;
    surfAt = now || performance.now();
    if (quiet) return;
    walkers.forEach(rematch);
  }

  function rematch(w) {
    if (w.fly || w.leap || w.held || w.fall || w.crawl || w.id === 'snake') return;
    var cx = w.x + w.size / 2, best = null, bd = 1e9;
    surfs.forEach(function (s) {
      var dy = Math.abs(s.y - w.surf.y);
      if (dy < 18 && s.y >= w.h + 4 && cx > s.x1 - 24 && cx < s.x2 + 24 && dy < bd) { best = s; bd = dy; }
    });
    var inChase = chase && (w.id === 'tom' || w.id === 'jerry');
    if (best) { w.surf = best; w.y = best.y - w.h + 4; if (inChase) chase.surf = best; return; }
    if (inChase) endChase(false);
    hop(w, pickSurf(w.surf));
  }

  function pickSurf(except, minWidth, h) {
    var list = surfs.filter(function (s) { return s !== except && (s.x2 - s.x1) >= (minWidth || 0) && s.y >= (h || 112) + 4; });
    if (!list.length) return surfs[surfs.length - 1] || null;
    var total = 0;
    list.forEach(function (s) { total += Math.min(600, s.x2 - s.x1) + (s.floor ? 300 : 0); });
    var r = Math.random() * total;
    for (var i = 0; i < list.length; i++) {
      r -= Math.min(600, list[i].x2 - list[i].x1) + (list[i].floor ? 300 : 0);
      if (r <= 0) return list[i];
    }
    return list[list.length - 1];
  }

  // A hop (or a big leap) from wherever they are onto another surface.
  function hop(w, s, x) {
    if (!s || w.leap) return;
    landHop(w);
    var tx = x != null ? x : rnd(s.x1, Math.max(s.x1, s.x2 - w.size));
    tx = Math.max(s.x1, Math.min(Math.max(s.x1, s.x2 - w.size), tx));
    var ty = s.y - w.h + 4;
    var dist = Math.abs(tx - w.x) + Math.abs(ty - w.y);
    var dur = Math.max(600, Math.min(1500, 450 + dist * 0.9));
    w.leap = { fx: w.x, fy: w.y, tx: tx, ty: ty, t0: performance.now(), dur: dur, arc: Math.min(170, 46 + Math.abs(ty - w.y) * 0.25 + Math.abs(tx - w.x) * 0.12), surf: s };
    w.dir = tx >= w.x ? 1 : -1;
    w.el.classList.add('leap');
    setTimeout(function () { w.el.classList.remove('leap'); }, dur);
    start();
  }

  function stepLeap(w, now) {
    var L = w.leap, k = Math.min(1, (now - L.t0) / L.dur);
    w.x = L.fx + (L.tx - L.fx) * k;
    w.y = L.fy + (L.ty - L.fy) * k - L.arc * Math.sin(Math.PI * k);
    if (k >= 1) { w.surf = L.surf; w.y = L.ty; w.x = L.tx; w.leap = null; w.pause = 0; w.nextHop = now + 6000 + Math.random() * 7000; }
  }

  function placeBubble(w) {
    var bw = bubble.offsetWidth;
    var W = window.innerWidth;
    var left = w.x + w.size / 2 - bw / 2;
    left = Math.max(6, Math.min(Math.max(6, W - bw - 6), left));
    bubble.style.left = Math.round(left) + 'px';
    var top = w.y - bubble.offsetHeight - 8;
    bubble.style.top = Math.round(top < 6 ? w.y + w.h + 4 : top) + 'px';
  }

  function showText(w, text, ms) {
    if (!talk || !text || !w) return;
    bubble.textContent = text;
    bubble.hidden = false;
    bubbleOwner = w;
    placeBubble(w);
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function () { bubble.hidden = true; bubbleOwner = null; }, ms || 3600);
  }

  function find(id) {
    for (var i = 0; i < walkers.length; i++) if (walkers[i].id === id) return walkers[i];
    return null;
  }

  // The speaker stops and does its own move; everyone else gives a little hop.
  function perform(speaker, text) {
    var now = performance.now();
    walkers.forEach(function (w) {
      if (w === speaker) {
        endScene(w);
        w.mult = 1;
        w.pause = now + 1700;
        w.el.classList.remove('acting');
        void w.el.offsetWidth;
        w.el.classList.add('acting');
        clearTimeout(w.actTimer);
        w.actTimer = setTimeout(function () { w.el.classList.remove('acting'); }, 1700);
      } else {
        w.el.classList.remove('cheer');
        void w.el.offsetWidth;
        w.el.classList.add('cheer');
        clearTimeout(w.cheerTimer);
        w.cheerTimer = setTimeout(function () { w.el.classList.remove('cheer'); }, 700);
      }
    });
    showText(speaker, text);
    start();
  }

  // Scenes: a character stops and plays out a little routine with props, then wanders a bit before the next one.
  function endScene(w) {
    clearTimeout(w.sceneTimer);
    clearTimeout(w.scareTimer);
    if (w.scene) w.el.classList.remove('scene-' + w.scene);
    w.scene = null;
  }

  function runScene(w, name) {
    endScene(w);
    landHop(w);
    w.scene = name;
    w.el.classList.add('scene-' + name);
    if (name === 'spray') sprayWebs(w);
    var dur = SCENE_MS[name] || 2500;
    if (name === 'sprint') { w.pause = 0; w.mult = 3.6; } else w.pause = performance.now() + dur;
    w.sceneTimer = setTimeout(function () {
      endScene(w);
      w.mult = 1;
      w.nextScene = performance.now() + 1500 + Math.random() * 3500;
    }, dur);
    if (Math.random() < 0.3 && ANTIC[w.id] && name !== 'bvanish') showText(w, pick(ANTIC[w.id]));
    if (Math.random() < 0.5 && name !== 'bvanish') puff(w, ANTIC_FX[w.id]);
    if (name === 'bvanish') { clearTimeout(w.scareTimer); w.scareTimer = setTimeout(scare, 2500); }   // Boo is gone... then the whole screen goes BOO!
    start();
  }

  // The big scare: dark beat, white flash, a giant Boo with a shout, then a giggle. Takes over the screen for under three seconds.
  var splashOn = false;   // default OFF: no full-screen BOO! splash (Settings > Mascot turns it on)
  function scare() {
    if (!splashOn || reduced() || !BUILD.boo || document.querySelector('.boo-scare')) return;   // the full-screen BOO! splash is off unless Settings turns it on
    var o = document.createElement('div');
    o.className = 'boo-scare cast';
    o.setAttribute('aria-hidden', 'true');
    o.innerHTML = '<div class="bs-dark"></div><div class="bs-rays"></div><div class="bs-boo">' + BUILD.boo() + '</div><div class="bs-text">BOO!</div><div class="bs-flash"></div>';
    document.body.appendChild(o);
    setTimeout(function () { document.body.classList.add('boo-shake'); }, 950);
    setTimeout(function () { document.body.classList.remove('boo-shake'); }, 1700);
    setTimeout(function () { if (o.parentNode) o.parentNode.removeChild(o); }, 2800);
  }

  // Four quiet seconds after you stop typing, Boo yawns, pulls up his blanket and goes to sleep. Typing again wakes him.
  function scheduleNap() {
    var b = find('boo');
    if (!b) return;
    clearTimeout(b.napTimer);
    var tries = 0;
    var go = function () {
      if (!lane || lane.hidden || document.hidden) return;
      if (b.held || b.fall || b.crawl || b.fly || b.leap || b.scene) {      // busy: try again in a moment, but never nap over a running scene
        if (b.scene === 'bnap') return;
        if (++tries < 8) b.napTimer = setTimeout(go, 700);
        return;
      }
      b.watch = null;
      b.el.classList.remove('watching');
      runScene(b, 'bnap');
    };
    b.napTimer = setTimeout(go, 4000);
  }

  // Boo watches you write: he hops over to the line you are typing on and looks at the caret.
  function watchTyping() {
    var w = find('boo');
    if (!w || w.held || w.fall || w.crawl || w.fly) return;
    var a = document.activeElement;
    if (!a || a === document.body) return;
    var r = a.getBoundingClientRect(), now = performance.now();
    var cx = r.left + r.width / 2, cy = r.top + Math.min(40, r.height / 2);
    try {
      var sel = window.getSelection();
      if (sel && sel.rangeCount) {
        var cr = sel.getRangeAt(0).getBoundingClientRect();
        if (cr && (cr.width || cr.height) && cr.top > 0) { cx = cr.left; cy = cr.top; }
      }
    } catch (e) {}
    var wasAsleep = w.scene === 'bnap' || w.scene === 'bdoze' || w.scene === 'bsleepwalk';
    if (wasAsleep) {                                   // a key press wakes him: startled eyes, then he finds the cursor again
      w.el.classList.add('waking');
      clearTimeout(w.wakeTimer);
      w.wakeTimer = setTimeout(function () { w.el.classList.remove('waking'); }, 1000);
    }
    w.watch = { x: cx, y: cy, until: now + 2600 };
    w.dir = cx >= w.x + w.size / 2 ? 1 : -1;
    w.pause = Math.max(w.pause || 0, now + 2600);
    if (w.scene) { endScene(w); w.mult = 1; }
    w.el.classList.add('watching');
    clearTimeout(w.watchTimer);
    w.watchTimer = setTimeout(function () { w.watch = null; w.el.classList.remove('watching'); w.nextScene = performance.now() + 2500; }, 2600);
    if (!w.leap && now - (w.watchHop || 0) > 7000) {
      var best = null;
      surfs.forEach(function (s) {
        if (s.floor || s.y > cy + 4 || s.y < cy - 230 || s.y < w.h + 4 || cx < s.x1 - 30 || cx > s.x2 + 30) return;
        if (!best || s.y > best.y) best = s;
      });
      if (best) {
        var tx = Math.max(best.x1, Math.min(best.x2 - w.size, cx + (cx > (best.x1 + best.x2) / 2 ? -w.size - 24 : 24)));
        if (w.surf !== best || Math.abs(tx - w.x) > 140) { w.watchHop = now; hop(w, best, tx); }
      }
    }
    start();
  }

  function sceneTick() {
    if (!lane || lane.hidden || !walkers.length || reduced() || document.hidden) return;
    var now = performance.now();
    walkers.forEach(function (w) {
      if (chase && (w.id === 'tom' || w.id === 'jerry')) return;
      if (w.id === 'snake' || w.held || w.fall || w.crawl) return;
      if (!w.fly && !w.leap && !w.scene && w.id !== 'snake' && now >= w.nextHop && now >= w.pause && surfs.length > 1) { hop(w, pickSurf(w.surf, 0, w.h)); return; }
      if (w.scene || now < w.nextScene || now < w.pause || w.el.classList.contains('acting')) return;
      var options = (SCENES[w.id] || []).filter(function (n) { return n !== w.last; });
      var name = pick(options.length ? options : SCENES[w.id] || []);
      if (!name) return;
      w.last = name;
      runScene(w, name);
    });
  }

  // ---- The chase: Pip the mouse pulls pranks along the line while Marmalade the cat tries to catch him.
  var chase = null, chaseTimer = null;
  var PRANKS = ['peel', 'trap', 'tomato', 'cheese', 'bell'];

  function later(fn, ms) {
    if (!chase) return;
    chase.timers.push(setTimeout(function () { if (chase) fn(); }, ms));
  }

  function flash(w, cls, ms) {
    w.el.classList.remove(cls);
    void w.el.offsetWidth;
    w.el.classList.add(cls);
    later(function () { w.el.classList.remove(cls); }, ms);
  }

  function stunTom(t, ms, cls) {
    var now = performance.now();
    chase.stunUntil = now + ms;
    t.pause = now + ms;
    flash(t, cls, ms);
  }

  function addDrop(glyph, x, kind) {
    var d = document.createElement('span');
    d.className = 'chase-drop';
    d.textContent = glyph;
    d.style.left = Math.round(x - 10) + 'px';
    d.style.bottom = 'auto';
    d.style.top = Math.round((chase.surf ? chase.surf.y : window.innerHeight) - 22) + 'px';
    lane.appendChild(d);
    var item = { el: d, x: x, kind: kind };
    chase.drops.push(item);
    later(function () { removeDrop(item); }, 9000);
  }

  function removeDrop(item) {
    if (item.el.parentNode) item.el.parentNode.removeChild(item.el);
    if (chase) chase.drops = chase.drops.filter(function (d) { return d !== item; });
  }

  function prank(j, t, now) {
    var options = PRANKS.filter(function (n) { return n !== chase.lastPrank; });
    var kind = pick(options);
    chase.lastPrank = kind;
    j.pause = now + 950;
    flash(j, 'acting', 950);
    var cx = j.x + j.size / 2;
    if (kind === 'peel') { addDrop('🍌', cx, 'slip'); showText(j, 'Banana peel! Watch your step.', 2600); }
    else if (kind === 'trap') { addDrop('🪤', cx, 'trap'); showText(j, 'Free cheese on the floor!', 2600); }
    else if (kind === 'tomato') {
      showText(j, 'Tomato delivery!', 2400);
      puff(j, '🍅');
      later(function () { puff(t, '🍅'); stunTom(t, 900, 'splat'); showText(t, 'Hey! That was my lunch!', 2400); }, 500);
    } else if (kind === 'cheese') {
      showText(j, 'Cheese heist! Mine now!', 2600);
      puff(j, '🧀');
      later(function () { showText(t, 'Is that MY cheese?!', 2200); }, 1300);
    } else {
      showText(j, 'Nap time is OVER!', 2400);
      puff(j, '🔔');
      later(function () { puff(t, '🔔'); stunTom(t, 800, 'jolt'); }, 450);
    }
    chase.nextPrank = now + 2800 + Math.random() * 2000;
  }

  function leapOver(j, t, side, now) {
    var hi = Math.max(j.surf.x1, j.surf.x2 - j.size);
    var to = Math.max(j.surf.x1, Math.min(hi, t.x - side * (t.size * 1.1)));
    j.leap = { fx: j.x, fy: j.y, tx: to, ty: j.y, t0: now, dur: 560, arc: 70, surf: j.surf };
    j.dir = -side;
    flash(j, 'leap', 560);
    showText(j, pick(['Too slow!', 'Up and over!', 'Nyah nyah!']), 1800);
  }

  function catchPip(j, t, now) {
    chase.catching = true;
    t.pause = j.pause = now + 1250;
    flash(t, 'grab', 1250);
    flash(j, 'caught', 1250);
    showText(t, 'Gotcha!', 1400);
    puff(j, '💥');
    later(function () {
      var n = performance.now();
      chase.catching = false;
      chase.burstUntil = n + 1500;
      chase.nextCatch = n + 6000;
      j.pause = 0;
      showText(j, pick(['Squeak! Nope!', 'Slippery as butter!', 'Bye bye, kitty!']), 2000);
      puff(t, '⭐');
      stunTom(t, 1000, 'dizzy');
    }, 1150);
  }

  function chaseStep(now, dt) {
    var t = find('tom'), j = find('jerry');
    if (!t || !j) { chase = null; return; }
    if (now > chase.until) { endChase(true); return; }
    var dx = (j.x + j.size / 2) - (t.x + t.size / 2);
    var gap = Math.abs(dx), side = dx >= 0 ? 1 : -1;
    var stunned = now < chase.stunUntil;
    var hi = Math.max(j.surf.x1, j.surf.x2 - j.size);
    if (t.leap || (j.leap && j.leap.surf !== j.surf)) return;      // still hopping up onto the chase surface
    if (!stunned && !chase.catching) {
      t.dir = side;
      t.mult = Math.max(2.2, Math.min(6, gap / 50));
      if (now >= t.pause) t.pause = 0;
    }
    if (!chase.catching && !j.leap && now >= j.pause) {
      var cornered = (side > 0 && j.x > hi - 40) || (side < 0 && j.x < j.surf.x1 + 40);
      if (cornered && gap < 260 && now > chase.leapAt) { chase.leapAt = now + 2600; leapOver(j, t, side, now); }
      else j.dir = side;
      j.mult = now < chase.burstUntil ? 7 : (stunned ? 2.2 : 4);
      if (stunned && gap > 160) j.mult = 1.5;
    }
    if (!chase.catching && !j.leap && now >= chase.nextPrank && gap > 80 && now >= j.pause) prank(j, t, now);
    if (!chase.catching && !stunned && !j.leap && now >= chase.nextCatch && gap < t.size * 0.95) catchPip(j, t, now);
    var tc = t.x + t.size / 2;
    chase.drops.slice().forEach(function (d) {
      if (stunned || Math.abs(d.x - tc) > 16) return;
      removeDrop(d);
      if (d.kind === 'slip') { stunTom(t, 1300, 'slip'); showText(t, 'Whoaaa!', 1600); }
      else { stunTom(t, 1200, 'snap'); showText(t, 'OW! My tail!', 1800); puff(t, '💢'); }
    });
  }

  function startChase() {
    var t = find('tom'), j = find('jerry');
    if (chase || !t || !j || !lane || lane.hidden || reduced() || document.hidden) { scheduleChase(8000); return; }
    var now = performance.now();
    endScene(t); endScene(j);
    clearClasses(t, 'act-'); clearClasses(j, 'act-');
    var S = pickSurf(null, 360, 112);
    if (!S || S.x2 - S.x1 < 360) { scheduleChase(6000); return; }
    chase = { surf: S, until: now + 24000, nextPrank: now + 2200, nextCatch: now + 4500, stunUntil: 0, burstUntil: 0, leapAt: 0, catching: false, lastPrank: '', drops: [], timers: [] };
    t.pause = j.pause = 0;
    var wdt = S.x2 - S.x1;
    t.leap = null; j.leap = null;
    hop(t, S, S.x1 + wdt * 0.2);
    hop(j, S, S.x1 + wdt * 0.2 + t.size * 3);
    showText(t, pick(['Come back here, you little pest!', 'This time you are mine, mouse!']), 2400);
    puff(j, '💨');
    start();
  }

  function endChase(talkOn) {
    var t = find('tom'), j = find('jerry');
    if (chase) {
      chase.timers.forEach(clearTimeout);
      chase.drops.forEach(function (d) { if (d.el.parentNode) d.el.parentNode.removeChild(d.el); });
    }
    chase = null;
    [t, j].forEach(function (w) {
      if (!w) return;
      w.mult = 1; w.pause = 0; w.leap = null;
      ['slip', 'snap', 'splat', 'jolt', 'dizzy', 'grab', 'caught', 'leap', 'acting'].forEach(function (c) { w.el.classList.remove(c); });
      w.nextScene = performance.now() + 1200;
    });
    if (talkOn && t) showText(t, pick(['I will get you next time!', 'Phew. Where did he go?']), 2400);
    scheduleChase(10000 + Math.random() * 8000);
  }

  function scheduleChase(ms) {
    clearTimeout(chaseTimer);
    chaseTimer = setTimeout(startChase, ms);
  }


  // ---- Snake game: Slink crawls over the whole screen by itself, in straight runs with right-angle turns, toward the
  // nearest apple. The body is a chain of segments that follow the exact path the head took.
  var snk = null;
  var APPLE_MAX = 2;
  var SNAKE_SPEED = 64;
  var APPLE_SVG = '<svg viewBox="0 0 28 30" width="28" height="30" aria-hidden="true"><path d="M14 8 C7 4 1 9 2 17 C3 25 9 29 14 27 C19 29 25 25 26 17 C27 9 21 4 14 8 Z" fill="#e53935"/><path d="M14 8 C19 7 23 10 24 15" fill="none" stroke="#ff8a80" stroke-width="2" stroke-linecap="round" opacity=".8"/><path d="M14 8 Q14 3 17 1" stroke="#6b4423" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M15 5 Q20 0 24 4 Q19 8 15 5 Z" fill="#4caf50"/></svg>';

  function snakeClear() {
    if (!snk) return;
    snk.segs.forEach(function (e) { if (e.parentNode) e.parentNode.removeChild(e); });
    snk.apples.forEach(function (a) { if (a.el.parentNode) a.el.parentNode.removeChild(a.el); });
    snk = null;
  }

  function snakeInit(w) {
    var ih = window.innerHeight;
    var cx = w.x + w.size / 2, cy = Math.max(130, Math.min(ih - 70, w.y + w.h * 0.76)), hist = [];
    for (var i = 300; i >= 0; i -= 2) hist.push({ x: cx - i, y: cy });
    snk = { segs: [], hist: hist, len: 5, eaten: 0, apples: [], nextApple: performance.now() + 600, cx: cx, cy: cy, hx: 1, hy: 0, since: 0, pauseUntil: 0, rot: 0 };
  }

  function removeApple(a, eaten) {
    snk.apples = snk.apples.filter(function (x) { return x !== a; });
    if (eaten) {
      a.el.classList.add('eaten');
      setTimeout(function () { if (a.el.parentNode) a.el.parentNode.removeChild(a.el); }, 350);
    } else if (a.el.parentNode) a.el.parentNode.removeChild(a.el);
  }

  function spawnApple() {
    var iw = window.innerWidth, ih = window.innerHeight;
    var ax = 50 + Math.random() * Math.max(10, iw - 100), ay = 110 + Math.random() * Math.max(10, ih - 170);
    if (Math.hypot(ax - snk.cx, ay - snk.cy) < 110) return;
    if (snk.apples.some(function (a) { return Math.hypot(a.x - ax, a.y - ay) < 90; })) return;
    var el = document.createElement('span');
    el.className = 'snake-apple';
    el.innerHTML = APPLE_SVG;
    el.style.left = Math.round(ax - 14) + 'px';
    el.style.top = Math.round(ay - 15) + 'px';
    lane.appendChild(el);
    snk.apples.push({ el: el, x: ax, y: ay });
  }

  function eatApple(w, a, now) {
    removeApple(a, true);
    w.el.classList.remove('eat');
    void w.el.offsetWidth;
    w.el.classList.add('eat');
    setTimeout(function () { w.el.classList.remove('eat'); }, 700);
    snk.pauseUntil = now + 380;
    var wasBig = snk.len >= 20;
    snk.len = Math.min(20, snk.len + 1);
    snk.eaten++;
    puff(w, '+1');
    if (snk.len >= 20 && !wasBig) { showText(w, 'I am HUGE! Biggest snake ever!', 3200); puff(w, '🎉'); }
    else if (wasBig) showText(w, pick(['Still the biggest!', 'Dessert apple.', 'Nom. Still huge.']), 1800);
    else showText(w, pick(['Nom nom nom!', 'Yum! Apple #' + snk.eaten + '!', 'Crunchy!', 'Longer and longer...', 'Getting bigger!', 'Gotcha, apple!']), 2000);
  }

  function snakeStep(now, dt) {
    var w = find('snake');
    if (!w) { if (snk) snakeClear(); return; }
    if (!snk) snakeInit(w);
    var iw = window.innerWidth, ih = window.innerHeight;
    var minX = 36, maxX = iw - 36, minY = 96, maxY = ih - 30;
    var still = reduced();
    if (!still && snk.apples.length < APPLE_MAX && now >= snk.nextApple) { spawnApple(); snk.nextApple = now + 1500 + Math.random() * 2000; }
    snk.apples.slice().forEach(function (a) {                      // keep apples on screen if the window shrinks
      if (a.x > iw - 20 || a.y > ih - 20) removeApple(a, false);
    });
    // head for the nearest apple
    var target = null, bd = 1e9;
    snk.apples.forEach(function (a) { var d = Math.hypot(a.x - snk.cx, a.y - snk.cy); if (d < bd) { bd = d; target = a; } });
    var moving = !still && now >= snk.pauseUntil;
    if (moving) {
      if (target && bd < 24) { eatApple(w, target, now); moving = false; }
      else if (target && snk.since >= 36) {
        var dx = target.x - snk.cx, dy = target.y - snk.cy;
        var horiz = Math.abs(dx) >= Math.abs(dy);
        if (Math.abs(dx) < 8) horiz = false; else if (Math.abs(dy) < 8) horiz = true;
        var wx = horiz ? (dx >= 0 ? 1 : -1) : 0, wy = horiz ? 0 : (dy >= 0 ? 1 : -1);
        if (wx === -snk.hx && wy === -snk.hy) {                      // never reverse straight back: turn sideways first
          if (wx) { wx = 0; wy = dy >= 0 ? 1 : -1; } else { wy = 0; wx = dx >= 0 ? 1 : -1; }
        }
        if (wx !== snk.hx || wy !== snk.hy) { snk.hx = wx; snk.hy = wy; snk.since = 0; }
      }
    }
    if (moving) {
      var step = SNAKE_SPEED * Math.min(0.1, dt || 0.016);
      var nx = snk.cx + snk.hx * step, ny = snk.cy + snk.hy * step;
      if (nx < minX || nx > maxX || ny < minY || ny > maxY) {        // reached the edge of the screen: turn
        if (snk.hx) { snk.hx = 0; snk.hy = snk.cy < (minY + maxY) / 2 ? 1 : -1; } else { snk.hy = 0; snk.hx = snk.cx < iw / 2 ? 1 : -1; }
        snk.since = 0;
      } else { snk.cx = nx; snk.cy = ny; snk.since += step; }
    }
    // the head: face the way it is going
    if (snk.hx) snk.face = snk.hx < 0 ? -1 : 1;
    var fc = snk.face || 1;
    var want = snk.hy ? (snk.hy > 0 ? 90 : -90) * fc : 0;
    var diff = ((want - snk.rot + 540) % 360) - 180;
    snk.rot += Math.max(-9, Math.min(9, diff));
    w.dir = fc;
    w.rot = snk.rot;
    w.el.style.transformOrigin = (fc > 0 ? 62 : 38) + '% 76%';
    w.x = snk.cx - w.size * (fc > 0 ? 0.62 : 0.38);
    w.y = snk.cy - w.h * 0.76;
    w.pause = now + 60000;                                         // Slink steers itself; the normal walking is off
    w.el.classList.toggle('walking', moving);
    place(w);
    var last = snk.hist[snk.hist.length - 1];
    if (!last || Math.hypot(snk.cx - last.x, snk.cy - last.y) >= 2) {
      snk.hist.push({ x: snk.cx, y: snk.cy });
      if (snk.hist.length > 900) snk.hist.splice(0, 250);
    }
    // the body: many small overlapping segments, spaced back along the path the head took, with a gentle S-wave
    var count = snk.len * 5 + 2;
    while (snk.segs.length < count) { var e = document.createElement('span'); e.className = 'snake-seg'; lane.appendChild(e); snk.segs.push(e); }
    while (snk.segs.length > count) { var r = snk.segs.pop(); if (r.parentNode) r.parentNode.removeChild(r); }
    var spacing = 5.5, k = 1, acc = 0, h = snk.hist;
    for (var j = h.length - 1; j > 0 && k <= count; j--) {
      var p = h[j], q = h[j - 1], dd = Math.hypot(p.x - q.x, p.y - q.y);
      while (k <= count && acc + dd >= k * spacing) {
        var t = dd ? (k * spacing - acc) / dd : 0;
        var x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t;
        var f = k / count;
        var sc = Math.max(0.2, 1 - 0.8 * Math.pow(f, 1.15));
        var wave = Math.sin(now / 260 - k * 0.5) * (1 + 5 * f);
        var nxv = dd ? -(q.y - p.y) / dd : 0, nyv = dd ? (q.x - p.x) / dd : 1;
        snk.segs[k - 1].style.transform = 'translate(' + (x + nxv * wave - 12).toFixed(1) + 'px,' + (y + nyv * wave - 12).toFixed(1) + 'px) scale(' + sc.toFixed(2) + ')';
        k++;
      }
      acc += dd;
    }
  }

  // Oswald's tentacle moves: each event has its own little act with a prop in one of his arms.
  var OSW_ACT = { 'new': ['new', 2600], remind: ['remind', 3400], 'remind-due': ['remind', 6500], bell: ['remind', 1800], sketch: ['write', 2400], search: ['search', 2400], mic: ['mic', 2400], del: ['ink', 1400], theme: ['camo', 3200], pin: ['pin', 1800] };

  function clearClasses(w, prefix) {
    Array.prototype.slice.call(w.el.classList).forEach(function (c) { if (c.indexOf(prefix) === 0) w.el.classList.remove(c); });
  }

  function doAct(w, name, ms) {
    if (!w || reduced()) return;
    endScene(w);
    clearTimeout(w.oswTimer);
    w.el.classList.remove('acting');
    clearClasses(w, 'act-');
    void w.el.offsetWidth;
    w.el.classList.add('act-' + name);
    w.pause = performance.now() + ms;
    w.oswTimer = setTimeout(function () { w.el.classList.remove('act-' + name); }, ms);
  }

  function setMood(w, mood, ms) {
    if (!w) return;
    clearTimeout(w.moodTimer);
    clearClasses(w, 'mood-');
    void w.el.offsetWidth;
    w.el.classList.add('mood-' + mood);
    w.pause = performance.now() + Math.min(ms, 2500);
    w.moodTimer = setTimeout(function () { w.el.classList.remove('mood-' + mood); }, ms);
  }

  var MOOD_OF = {};
  [0x1F600, 0x1F603, 0x1F604, 0x1F601, 0x1F60A, 0x1F642, 0x1F609, 0x263A, 0x1F60B, 0x1F60E, 0x1F929, 0x1F917, 0x1F643].forEach(function (c) { MOOD_OF[c] = 'smile'; });
  [0x1F602, 0x1F923, 0x1F606, 0x1F605, 0x1F61C, 0x1F61D].forEach(function (c) { MOOD_OF[c] = 'laugh'; });
  [0x2764, 0x1F60D, 0x1F970, 0x1F618, 0x1F495, 0x1F496, 0x1F497, 0x1F49C, 0x1F499, 0x1F49A].forEach(function (c) { MOOD_OF[c] = 'love'; });
  [0x1F622, 0x1F62D, 0x1F61E, 0x1F614, 0x1F625, 0x2639, 0x1F641, 0x1F62A, 0x1F613].forEach(function (c) { MOOD_OF[c] = 'sad'; });
  [0x1F62E, 0x1F632, 0x1F631, 0x1F92F, 0x1F633, 0x1F62F].forEach(function (c) { MOOD_OF[c] = 'wow'; });
  var MOOD_LINES = {
    smile: ['Aww, that made me smile!', 'Your smile is contagious!', 'Smiling back at you!'],
    laugh: ['Hahaha! Good one!', 'I am laughing in eight directions.'],
    love: ['Aww, I love it too!', 'My three hearts just skipped.'],
    sad: ['Oh no… here, a tentacle hug.', 'Chin up, it will be okay.'],
    wow: ['Whoa!', 'Did not see that coming!']
  };

  var BOO_MOOD_LINES = {
    smile: ['Aww, that made me smile!', 'Boo is smiling back.'],
    laugh: ['Hahaha! Good one!', 'I am laughing so hard I am see-through.'],
    love: ['Aww, I love it too!', 'My ghost heart just skipped.'],
    sad: ['Oh no… here, a ghostly hug.', 'Chin up, it will be okay.'],
    wow: ['Whoa!', 'Boo! Did not see that coming!']
  };

  // An emoji typed in a note: Oswald (or Boo) shows how it feels.
  function emoji(ch) {
    if (window.Hero) window.Hero.emoji(ch);
    if (!lane || lane.hidden || !walkers.length || !ch) return;
    var cp = ch.codePointAt(0);
    var mood = MOOD_OF[cp] || ((cp >= 0x1F600 && cp <= 0x1F64F) ? 'smile' : 'smile');
    var o = find('oswald') || find('boo');
    if (!o) { var s = pick(walkers); puff(s, ch); perform(s, ''); return; }
    var now = Date.now();
    if (now - lastEmoji < 900) return;
    lastEmoji = now;
    endScene(o);
    clearClasses(o, 'act-');
    setMood(o, mood, 3200);
    puff(o, ch);
    showText(o, pick((o.id === 'boo' ? BOO_MOOD_LINES : MOOD_LINES)[mood]));
    start();
  }

  function react(ev, arg) {
    if (window.Hero) window.Hero.react(ev, arg);
    if (window.BooPet && window.BooPet.active()) window.BooPet.react(ev, arg);
    if (window.CrazyPets && window.CrazyPets.active()) window.CrazyPets.react(ev, arg);
    if (!lane || lane.hidden || !walkers.length) return;
    if (ev === 'type') {
      lane.classList.add('typing');                         // everybody bops along while you write
      clearTimeout(typingTimer);
      typingTimer = setTimeout(function () { lane.classList.remove('typing'); }, 1400);
      var t = Date.now();
      if (find('boo')) { watchTyping(); scheduleNap(); }
      else if (t - lastType > 45000) { var s = pick(walkers); perform(s, pick(LINES.type)); }
      lastType = t;
      return;
    }
    var who = find(SPEAKER[ev]) || walkers[round++ % walkers.length];
    var line = CHAR_LINES[who.id] && CHAR_LINES[who.id][ev] ? pick(CHAR_LINES[who.id][ev]) : LINES[ev] ? pick(LINES[ev]) : '';
    var long = 0;
    if (ev === 'remind' && arg) line = 'I will remind you: ' + String(arg).slice(0, 40);
    if (ev === 'remind-due') { line = 'Ring ring! ' + (arg ? String(arg).slice(0, 60) : 'Time!'); long = 7000; }
    perform(who, line);
    if (long) showText(who, line, long);
    if (who.id === 'oswald' && OSW_ACT[ev]) { clearClasses(who, 'mood-'); doAct(who, OSW_ACT[ev][0], OSW_ACT[ev][1]); }
    puff(who, EVENT_FX[ev] || (ev === 'remind' || ev === 'remind-due' ? '⏰' : ''));
    if (who.id === 'boo' && (ev === 'remind' || ev === 'remind-due')) {     // Boo springs out with a bell and confetti
      who.watch = null; who.el.classList.remove('watching');
      runScene(who, 'bremind');
      if (ev === 'remind-due') who.pause = performance.now() + 7000;
    }
  }

  // Keep the controls readable: while a character stands over a button, the tab bar or the save indicator, it fades out of the way.
  var CLEAR_SEL = '.top-actions .btn, .searchbox, .rail-foot button, .rail-filters button, .tabstrip .tab, .tabstrip button, .listbar button, #saveState, .stat, .exit-focus button';
  function ghostCheck() {
    var rects = [];
    Array.prototype.forEach.call(document.querySelectorAll(CLEAR_SEL), function (el) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
      var r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) rects.push(r);
    });
    walkers.forEach(function (w) {
      if (!w.el) return;
      var b = w.el.getBoundingClientRect(), hit = false;
      var cx1 = b.left + b.width * 0.2, cx2 = b.right - b.width * 0.2, cy1 = b.top + b.height * 0.2, cy2 = b.bottom - b.height * 0.1;
      for (var i = 0; i < rects.length && !hit; i++) {
        var r = rects[i];
        hit = cx1 < r.right && cx2 > r.left && cy1 < r.bottom && cy2 > r.top;
      }
      w.el.classList.toggle('m-ghost', hit);
    });
  }
  setInterval(ghostCheck, 400);

  function wire() {
    if (wired) return;
    wired = true;
    var byId = { pinBtn: 'pin', highlightBtn: 'mark', sketchBtn: 'sketch', linkBtn: 'link', imageBtn: 'image', micBtn: 'mic', remBtn: 'bell', themeBtn: 'theme', pointsBtn: 'mark', copyBtn: 'save', downloadBtn: 'save' };
    document.addEventListener('click', function (e) {
      var t = e.target;
      var b = t && t.closest ? t.closest('button') : null;
      if (!b) return;
      if (byId[b.id]) react(byId[b.id]);
    }, true);
    document.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, true);
    document.addEventListener('input', function (e) {
      if (e.target && e.target.classList && e.target.classList.contains('seg')) react('type');
      if (e.data && e.target && e.target.tagName === 'TEXTAREA') {
        var m = /[\u2600-\u27BF\uD83C-\uDBFF][\uDC00-\uDFFF\uFE0F]?/.exec(e.data);
        if (m && !/^[\u00A9\u00AE]/.test(m[0])) emoji(m[0]);
      }
    }, true);
    document.addEventListener('focusin', function (e) {
      if (e.target && e.target.id === 'search') react('search');
    }, true);
  }

  function set(id, talkOn) {
    make();
    wire();
    talk = talkOn !== false;
    if (/^b(typing|lantern|hoodie|orb|moon)$/.test(id)) id = 'boo';   // the alter egos became Boo's costumes
    if (id === 'webster') id = 'spidy';                       // older saved choice
    if (window.Hero) window.Hero.set(false, talk);            // the old roaming hero is retired; Spidy is a regular mascot now
    if (id === 'webster') {                                   // Webster roams the whole window, so the top lane stays empty
      mode = id;
      lane.hidden = true;
      clearWalkers();
      clearInterval(anticTimer);
      
      return;
    }
    if (window.CrazyPets && window.CrazyPets.has(id)) {      // Gloop, Cubo and Zap are drawn by crazy.js (bottom of the sidebar, like Boo)
      mode = id;
      if (window.BooPet) window.BooPet.stop();
      lane.hidden = true; clearWalkers(); clearInterval(anticTimer);
      window.CrazyPets.start(id, talk);
      return;
    }
    if (window.CrazyPets) window.CrazyPets.stop();
    if (id !== 'none' && id !== 'all' && !BUILD[id]) id = 'boo';   // a saved choice that no longer exists falls back to Boo   // older saved choices fall back to everyone
    if (window.BooPet) { if (id === 'boo') window.BooPet.start(talk); else window.BooPet.stop(); }
    var changed = id !== mode || (id !== 'none' && !walkers.length);
    mode = id;
    if (id === 'none') { lane.hidden = true; clearWalkers(); clearInterval(anticTimer);  return; }
    lane.hidden = false;
    setTimeout(function () { welcome(false); }, 1500);
    if (changed) {
      clearWalkers();
      var ids = id === 'all' ? ORDER : id === 'boo' && window.BooPet ? [] : [id];   // Boo alone is drawn by boo.js
      ids.forEach(function (m, i) { addWalker(m, i, ids.length); });
      var first = pick(walkers);
      setTimeout(function () { if (first && first.el.parentNode) perform(first, GREETING[first.id]); }, 500);
    }
    if (!talk) { bubble.hidden = true; bubbleOwner = null; }
    start();
    if (id === 'none') return;
    clearInterval(anticTimer);
    anticTimer = setInterval(sceneTick, 700);
    if (find('tom') && find('jerry') && !chase) scheduleChase(2500);
  }


  // ---- First-run welcome: the whole crew pops in one by one, each saying hello. Shown once (localStorage), and from Settings > Mascots.
  var WELCOME_ORDER = ['boo', 'spidy', 'ribbit', 'dobo', 'oswald', 'kit', 'zippy'];
  function welcome(force) {
    return;   // Boo is the only mascot now, so the 'meet the crew' card is retired
    try { if (!force && localStorage.getItem('peekaboo.welcomed')) return; localStorage.setItem('peekaboo.welcomed', '1'); } catch (e) {}
    if (document.getElementById('welcomeCrew')) return;
    var card = document.createElement('div');
    card.id = 'welcomeCrew';
    card.className = 'welcome-crew';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'Welcome to Peekaboo');
    card.innerHTML = '<button type="button" class="wc-x" aria-label="Close welcome">×</button><h2>Peekaboo! Meet the crew</h2><p class="wc-say" aria-live="polite">Hi! Tap a friend to say hello.</p><div class="wc-row"></div>';
    var row = card.querySelector('.wc-row'), say = card.querySelector('.wc-say');
    var hello = { boo: GREETING.boo, oswald: GREETING.oswald, zippy: GREETING.zippy };
    if (window.Cast) window.Cast.list.forEach(function (c) { hello[c.id] = c.hello; });
    var names = { boo: 'Boo', oswald: 'Oswald', zippy: 'Zippy' };
    if (window.Cast) window.Cast.list.forEach(function (c) { names[c.id] = c.name; });
    WELCOME_ORDER.forEach(function (id, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'wc-pal cast is-' + id;
      b.style.setProperty('--d', (i * 0.12) + 's');
      b.setAttribute('aria-label', 'Say hello to ' + names[id]);
      b.innerHTML = BUILD[id]() + '<span class="wc-name">' + names[id] + '</span>';
      b.addEventListener('click', function () {
        say.textContent = names[id] + ': ' + hello[id];
        b.classList.remove('is-hot'); void b.offsetWidth; b.classList.add('is-hot');
        ['✨', '❤️', '⭐'].forEach(function (e, k) {
          var sp = document.createElement('span'); sp.className = 'spark'; sp.textContent = e;
          sp.style.setProperty('--dx', (k - 1) * 26 + 'px'); sp.style.setProperty('--dy', '-40px'); sp.style.left = '40%'; sp.style.top = '20%';
          b.appendChild(sp); setTimeout(function () { sp.remove(); }, 950);
        });
        setTimeout(function () { b.classList.remove('is-hot'); }, 1100);
      });
      row.appendChild(b);
    });
    card.querySelector('.wc-x').addEventListener('click', function () { card.classList.add('wc-out'); setTimeout(function () { card.remove(); }, 300); });
    document.body.appendChild(card);
    // the crew greets you in turn
    WELCOME_ORDER.forEach(function (id, i) {
      setTimeout(function () { if (card.parentNode) say.textContent = names[id] + ': ' + hello[id]; }, 900 + i * 1400);
    });
  }

  // Small picture for the Settings picker.
  function preview(id) {
    if (id === 'all') return '<span class="m-none" aria-hidden="true">\u{1F46A}</span>';
    if (id === 'webster' && window.Hero) return window.Hero.preview();
    if (id === 'boo' && window.BooPet) return window.BooPet.preview();
    if (window.CrazyPets && window.CrazyPets.has(id)) return window.CrazyPets.preview(id);
    if (!BUILD[id]) return '<span class="m-none" aria-hidden="true">∅</span>';
    return BUILD[id]();
  }

  // After focus mode (the lane was hidden, so it had no width): spread everyone out again and say hello.
  function comeBack() {
    if (!lane || lane.hidden || !walkers.length) return;
    refreshSurfs(performance.now(), true);
    walkers.forEach(function (w) {
      if (w.fly) { w.x = rnd(0, window.innerWidth - w.size); w.y = rnd(40, window.innerHeight - w.h); place(w); return; }
      var s = pickSurf(null, 0, w.h);
      w.leap = null; w.surf = s;
      w.x = s.x1 + Math.random() * Math.max(0, s.x2 - s.x1 - w.size);
      w.y = s.y - w.h + 4;
      place(w);
    });
    lane.classList.remove('lane-in');
    void lane.offsetWidth;
    lane.classList.add('lane-in');
    setTimeout(function () { if (lane) lane.classList.remove('lane-in'); }, 900);
    start();
    react('back');
  }

  window.Mascot = { mode: function () { return mode; }, order: ORDER, welcome: welcome, emoji: emoji, comeBack: comeBack, list: LIST, set: set, react: react, preview: preview, scare: scare, splash: function (on) { if (on !== undefined) splashOn = !!on; return splashOn; }, scene: function (id, name) { var w = find(id); if (w && SCENE_MS[name]) runScene(w, name); } };
})();

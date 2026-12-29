/* すうじさがし。画面（HTML）を置いてから、遊びを動かす */
window.Asobi.mount([
  '<section id="screen-find" hidden aria-label="すうじさがし">',
  '<div id="findApp">',
  '  <div class="f-header">',
  '    <div id="f-stars" aria-label="クリアの かず"></div>',
  '    <div id="f-headBtns">',
  '      <button class="c-round-btn" id="f-replayBtn" aria-label="もういちど きく">🔊</button>',
  '      <button class="c-round-btn" id="f-soundBtn" aria-label="おと の オンオフ" aria-pressed="true">🔔</button>',
  '    </div>',
  '  </div>',
  '',
  '  <div id="f-mapWrap">',
  '    <div id="f-map">',
  '      <div class="c-overlay" id="f-finaleOverlay" hidden>',
  '        <div id="f-finaleTitle">すごーい！<br>だいせいこう！</div>',
  '        <div id="f-dancers"></div>',
  '        <div id="f-danceAnimals" aria-hidden="true"></div>',
  '        <button class="c-big-btn" id="f-againBtn">もういっかい あそぶ</button>',
  '      </div>',
  '    </div>',
  '  </div>',
  '',
  '  <div id="f-promptBar">',
  '    <div id="f-prompt" role="status" aria-live="polite">1から じゅんばんに おしてね</div>',
  '    <div id="f-nextChip">つぎは <span id="f-nextNum">1</span></div>',
  '  </div>',
  '</div>',
  '</section>'
].join("\n"));

(function () {
  "use strict";

  /* ---------- すうじさがし ----------
     マップの中に散らばった数字1〜10を、1から順番にタップする遊び。
     1周ごとにマップ（20種類）・数字のデザイン・配置がランダムに変わる。
     10まで押せたら自動でもう一周、5回クリアでダンスのお祝い画面
     （約4秒後に自動でそのままもう一回。メニューには戻らない） */

  var NUM_KANA = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう", "じゅう"];
  var COLORS = ["#ff5d73", "#ff9f43", "#f7b731", "#7ed957", "#2bcbba",
                "#45aaf2", "#6c5ce7", "#e15fbd", "#fc6c85", "#20bf6b"];
  var DESIGNS = ["circle", "star", "cloud", "balloon", "island", "white", "sign", "heart"];
  var GOAL = 5;

  /* マップ20種類: 背景・かざり・歩き回る動物 */
  var THEMES = [
    { bg: "linear-gradient(#b8ecff 0 45%, #8fe36b 45% 100%)", border: "#5cb85c",
      decor: ["🌳", "🌲", "🍄", "🌼"], animals: ["🐰", "🦊"] },                       /* もり */
    { bg: "linear-gradient(#aee9ff 0 30%, #4fc3e8 30% 100%)", border: "#2b9fd8",
      decor: ["🌊", "🐚", "🪸", "⭐"], animals: ["🐠", "🐙"] },                       /* うみ */
    { bg: "linear-gradient(#8fd8ff, #e3f6ff)", border: "#7ec8e3",
      decor: ["☁️", "🌈", "☀️", "☁️"], animals: ["🐦", "🦋"] },                      /* そら */
    { bg: "linear-gradient(#ffe3f1 0 40%, #a8e063 40% 100%)", border: "#ff93bd",
      decor: ["🌸", "🌷", "🌻", "🌼"], animals: ["🐝", "🦋"] },                       /* はなばたけ */
    { bg: "linear-gradient(#dff3ff, #ffffff)", border: "#a8d8f0",
      decor: ["❄️", "⛄", "🌲", "❄️"], animals: ["🐧", "🐰"] },                       /* ゆき */
    { bg: "linear-gradient(#ffe9b8 0 35%, #f6d38a 35% 100%)", border: "#e0aa4e",
      decor: ["🌵", "☀️", "🌵", "🏜️"], animals: ["🐪", "🦎"] },                      /* さばく */
    { bg: "linear-gradient(#1d2b53, #3b4a7a)", border: "#5468a8",
      decor: ["⭐", "🌙", "✨", "⭐"], animals: ["🦉", "🦇"] },                       /* よる */
    { bg: "linear-gradient(#aee9ff 0 55%, #ffe9b8 55% 100%)", border: "#4fc3e8",
      decor: ["🌴", "🥥", "🐚", "🌴"], animals: ["🦀", "🐢"] },                       /* しま */
    { bg: "linear-gradient(#b8ecff 0 40%, #7fb069 40% 100%)", border: "#5c9460",
      decor: ["⛰️", "🌲", "☁️", "🌲"], animals: ["🐐", "🦅"] },                      /* やま */
    { bg: "linear-gradient(#b8ecff 0 38%, #cde86b 38% 100%)", border: "#9bc53d",
      decor: ["🌾", "🚜", "🌻", "🌾"], animals: ["🐄", "🐷"] },                       /* のうじょう */
    { bg: "linear-gradient(#c9d8e8, #e8f2f8)", border: "#8fb8d8",
      decor: ["🌧️", "☂️", "🌈", "💧"], animals: ["🐸", "🐌"] },                      /* あめ */
    { bg: "linear-gradient(#ffe3b3 0 40%, #f4a259 40% 100%)", border: "#e07b39",
      decor: ["🍁", "🍂", "🌰", "🍁"], animals: ["🦊", "🐿️"] },                      /* あき */
    { bg: "linear-gradient(#2b1055, #5b2a86)", border: "#8e6cc8",
      decor: ["🚀", "🪐", "⭐", "🌙"], animals: ["👽", "🛸"] },                       /* うちゅう */
    { bg: "linear-gradient(#ffe3f1, #fff3d6)", border: "#ff93bd",
      decor: ["🍭", "🍩", "🍬", "🧁"], animals: ["🐰", "🐻"] },                       /* おかし */
    { bg: "linear-gradient(#d8f4c8, #a8e063)", border: "#7cb342",
      decor: ["🌳", "🚩", "🌲", "🍄"], animals: ["🐭", "🐰"], path: true },           /* めいろ */
    { bg: "linear-gradient(#b8ecff 0 35%, #7ed6c8 35% 100%)", border: "#3db8a8",
      decor: ["💧", "🌿", "🪨", "🌼"], animals: ["🦆", "🐸"] },                       /* かわ */
    { bg: "linear-gradient(#e3f6d8 0 42%, #8fe36b 42% 100%)", border: "#66bb6a",
      decor: ["🍎", "🍊", "🍇", "🌳"], animals: ["🐒", "🐦"] },                       /* くだもの */
    { bg: "linear-gradient(#ff9a76, #ffd3a6)", border: "#f07f5f",
      decor: ["☀️", "☁️", "🌇", "☁️"], animals: ["🐦", "🦉"] },                      /* ゆうやけ */
    { bg: "linear-gradient(#4a3728, #6b4f35)", border: "#8a6a4a",
      decor: ["💎", "🔦", "🪨", "💎"], animals: ["🦇", "🐭"] },                       /* どうくつ */
    { bg: "linear-gradient(#b8ecff 0 42%, #a8e063 42% 100%)", border: "#7ec850",
      decor: ["🏠", "🌳", "⛲", "🌼"], animals: ["🐶", "🐱"] }                        /* こうえん */
  ];

  /* 配置パターン（マップ内の % 座標）。数字の割り当ては毎回シャッフル */
  var LAYOUTS = [
    [[20,18],[50,18],[80,18],[14,50],[38,50],[62,50],[86,50],[20,82],[50,82],[80,82]],   /* 3-4-3 */
    [[14,18],[38,18],[62,18],[86,18],[20,50],[50,50],[80,50],[20,82],[50,82],[80,82]],   /* 4-3-3 */
    [[20,18],[50,18],[80,18],[20,50],[50,50],[80,50],[14,82],[38,82],[62,82],[86,82]],   /* 3-3-4 */
    [[50,14],[78,24],[88,50],[78,76],[50,86],[22,76],[12,50],[22,24],[38,50],[62,50]],   /* わっか */
    [[16,16],[42,28],[68,16],[88,34],[62,46],[36,58],[14,72],[40,84],[66,72],[86,84]],   /* ジグザグ */
    [[18,20],[18,50],[18,80],[50,14],[50,38],[50,62],[50,86],[82,20],[82,50],[82,80]],   /* たて3列 */
    [[18,20],[46,14],[76,22],[30,42],[60,38],[86,48],[16,66],[44,62],[72,68],[52,86]],   /* ばらばら */
    [[16,36],[33,20],[50,14],[67,20],[84,36],[16,72],[33,84],[50,78],[67,84],[84,72]]    /* おか */
  ];

  var DECOR_SPOTS = [[7,9,1],[92,8,.9],[8,91,.95],[91,92,1],[50,7,.75],[7,50,.7],[93,50,.7]];

  /* ---------- state ---------- */
  var phase = "start";            /* start | playing | celebrating | finale */
  var next = 1, stars = 0, wrongStreak = 0, roundCount = 0;
  var lastTheme = -1, lastDesign = -1, lastLayout = -1;
  var colorOffset = 0, tileEls = {}, themeAnimals = [];
  var timers = [];
  var reducedMotion = false;
  try { reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  /* ---------- dom ---------- */
  var mapEl = document.getElementById("f-map");
  var starsEl = document.getElementById("f-stars");
  var promptEl = document.getElementById("f-prompt");
  var chipEl = document.getElementById("f-nextChip");
  var chipNumEl = document.getElementById("f-nextNum");
  var finaleOverlay = document.getElementById("f-finaleOverlay");

  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function randInt(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
  function pickOther(len, last) {
    var i;
    do { i = randInt(0, len - 1); } while (len > 1 && i === last);
    return i;
  }
  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function colorOf(n) { return COLORS[(n - 1 + colorOffset) % COLORS.length]; }

  function renderStars(popLast) {
    var html = "";
    for (var i = 0; i < GOAL; i++) {
      var cls = "f-star" + (i < stars ? " f-on" : "") + (popLast && i === stars - 1 ? " f-pop" : "");
      html += '<span class="' + cls + '">⭐</span>';
    }
    starsEl.innerHTML = html;
  }
  renderStars(false);

  /* ---------- sound (WebAudio) ---------- */
  var audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }
  function tone(freq, startIn, dur, type, vol) {
    if (!window.__asobi.soundOn || !audioCtx || window.__asobi.screen !== "find") return;
    var t0 = audioCtx.currentTime + startIn;
    var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function sweep(from, to, dur, type, vol) {
    if (!window.__asobi.soundOn || !audioCtx || window.__asobi.screen !== "find") return;
    var t0 = audioCtx.currentTime;
    var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.14, t0 + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  /* 数字が大きくなるほど高い音（ドレミ…の階段） */
  var SCALE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319];
  function popNote(n) { tone(SCALE[n - 1], 0, 0.3, "triangle", 0.2); }
  function wrongSound() { tone(330, 0, 0.25, "sine", 0.1); tone(294, 0.18, 0.35, "sine", 0.1); }
  function correctSound() {
    [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.11, 0.34, "triangle", 0.18); });
    tone(1319, 0.46, 0.5, "triangle", 0.16);
  }
  function finaleSound() {
    [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach(function (f, i) {
      tone(f, i * 0.16, 0.42, "triangle", 0.18);
    });
  }

  /* ---------- speech ---------- */
  var jaVoice = null;
  function pickVoice() {
    if (!("speechSynthesis" in window)) return;
    var voices = speechSynthesis.getVoices();
    for (var i = 0; i < voices.length; i++) {
      if (voices[i].lang && voices[i].lang.replace("_", "-").indexOf("ja") === 0) { jaVoice = voices[i]; break; }
    }
  }
  if ("speechSynthesis" in window) {
    pickVoice();
    speechSynthesis.onvoiceschanged = pickVoice;
  }
  var speakSeq = 0;
  function speak(text) {
    if (!window.__asobi.soundOn || window.__asobi.screen !== "find" || !("speechSynthesis" in window)) return;
    var seq = ++speakSeq;
    speechSynthesis.cancel();
    /* cancel直後のspeakを飲み込むブラウザがあるので少し待つ */
    setTimeout(function () {
      if (seq !== speakSeq || !window.__asobi.soundOn || window.__asobi.screen !== "find") return;
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ja-JP";
      if (jaVoice) u.voice = jaVoice;
      u.rate = 0.95; u.pitch = 1.15;
      speechSynthesis.speak(u);
    }, 90);
  }

  /* ---------- round setup ---------- */
  function setPrompt(text, cheer) {
    promptEl.textContent = text;
    promptEl.className = cheer ? "f-cheer" : "";
  }
  function updateChip() {
    chipEl.style.display = "flex";
    chipNumEl.textContent = next;
    chipNumEl.style.background = colorOf(next);
  }

  function newRound() {
    clearTimers();
    phase = "playing";
    next = 1;
    wrongStreak = 0;
    roundCount++;
    finaleOverlay.hidden = true;

    lastTheme = pickOther(THEMES.length, lastTheme);
    lastDesign = pickOther(DESIGNS.length, lastDesign);
    lastLayout = pickOther(LAYOUTS.length, lastLayout);
    var theme = THEMES[lastTheme];
    var design = DESIGNS[lastDesign];
    var slots = LAYOUTS[lastLayout];
    colorOffset = randInt(0, COLORS.length - 1);
    themeAnimals = theme.animals;

    mapEl.style.background = theme.bg;
    mapEl.style.borderColor = theme.border;
    /* 前の周のものを片付ける（お祝い画面だけ残す） */
    Array.prototype.slice.call(
      mapEl.querySelectorAll(".f-decor,.f-walker,.f-tile,.f-burst,.f-path,.c-confetti")
    ).forEach(function (el) { el.remove(); });

    var mapW = mapEl.clientWidth, mapH = mapEl.clientHeight;
    var tile = Math.max(56, Math.min(mapW * 0.22, mapH * 0.27, 108));
    mapEl.style.setProperty("--tile", Math.round(tile) + "px");

    /* めいろマップの小道 */
    if (theme.path) {
      var pathWrap = document.createElement("div");
      pathWrap.innerHTML =
        '<svg class="f-path" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
        '<path d="M4,88 C26,88 20,58 42,56 C64,54 58,26 80,22 C90,20 94,14 96,8" ' +
        'fill="none" stroke="rgba(255,255,255,.75)" stroke-width="5" stroke-linecap="round" ' +
        'stroke-dasharray="1.5 4"/></svg>';
      mapEl.appendChild(pathWrap.firstChild);
    }

    /* かざり（数字の後ろ） */
    DECOR_SPOTS.forEach(function (spot, i) {
      var d = document.createElement("span");
      d.className = "f-decor";
      d.textContent = theme.decor[i % theme.decor.length];
      d.style.left = spot[0] + "%";
      d.style.top = spot[1] + "%";
      d.style.fontSize = Math.round(tile * 0.62 * spot[2]) + "px";
      mapEl.appendChild(d);
    });

    /* 歩き回る動物（数字の後ろを横切る） */
    if (!reducedMotion) {
      theme.animals.forEach(function (face, i) {
        var w = document.createElement("span");
        w.className = "f-walker";
        w.textContent = face;
        w.style.fontSize = Math.round(tile * 0.6) + "px";
        w.style.top = (i === 0 ? 2 : 88) + "%";
        w.style.left = "0";
        mapEl.appendChild(w);
        var dir = i === 0 ? 1 : -1;
        var fromX = dir > 0 ? -90 : mapW + 10;
        var toX = dir > 0 ? mapW + 10 : -90;
        w.animate(
          [
            { transform: "translate(" + fromX + "px,0) scaleX(" + dir + ")" },
            { transform: "translate(" + ((fromX + toX) / 2) + "px,-8px) scaleX(" + dir + ")", offset: 0.5 },
            { transform: "translate(" + toX + "px,0) scaleX(" + dir + ")" }
          ],
          { duration: randInt(10000, 15000), delay: i * 2600, iterations: Infinity,
            direction: "alternate", easing: "linear", fill: "backwards" }
        );
      });
    }

    /* 数字タイルを散らばらせる */
    tileEls = {};
    var numbers = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    slots.forEach(function (slot, i) {
      var n = numbers[i];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "f-tile f-design-" + design + (n === 10 ? " f-two" : "");
      b.style.left = (slot[0] + randInt(-25, 25) / 10) + "%";
      b.style.top = (slot[1] + randInt(-25, 25) / 10) + "%";
      b.style.setProperty("--c", colorOf(n));
      b.setAttribute("aria-label", NUM_KANA[n]);
      b.innerHTML = '<span class="f-inner" style="animation-delay:' + (i * 0.23) + 's">' +
                    '<span class="f-num">' + n + "</span></span>";
      b.addEventListener("click", function () { tapTile(n, b); });
      mapEl.appendChild(b);
      tileEls[n] = b;
      if (!reducedMotion) {
        b.animate(
          [
            { transform: "translate(-50%,-50%) scale(0) rotate(-24deg)", opacity: 0 },
            { transform: "translate(-50%,-50%) scale(1.18) rotate(6deg)", opacity: 1, offset: 0.65 },
            { transform: "translate(-50%,-50%) scale(1) rotate(0deg)", opacity: 1 }
          ],
          { duration: 460, delay: i * 70, easing: "ease-out", fill: "backwards" }
        );
      }
    });

    setPrompt("1から じゅんばんに おしてね", false);
    updateChip();
    later(function () {
      speak(roundCount === 1 ? "いちから じゅんばんに おしてね" : "いちから おしてね");
    }, 400);
  }

  /* ---------- effects ---------- */
  function burst(btn, faces, count) {
    if (reducedMotion) return;
    var mapW = mapEl.clientWidth, mapH = mapEl.clientHeight;
    var cx = parseFloat(btn.style.left) / 100 * mapW;
    var cy = parseFloat(btn.style.top) / 100 * mapH;
    var tile = parseFloat(mapEl.style.getPropertyValue("--tile")) || 84;
    for (var i = 0; i < count; i++) {
      var p = document.createElement("span");
      p.className = "f-burst";
      p.textContent = faces[i % faces.length];
      p.style.left = cx + "px";
      p.style.top = cy + "px";
      p.style.fontSize = Math.round(tile * 0.4) + "px";
      mapEl.appendChild(p);
      var ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      var dist = tile * (0.75 + Math.random() * 0.55);
      var anim = p.animate(
        [
          { transform: "translate(-50%,-50%) scale(.5)", opacity: 1 },
          { transform: "translate(" + (Math.cos(ang) * dist - tile * 0.2) + "px," +
                         (Math.sin(ang) * dist - tile * 0.45) + "px) scale(1.15) rotate(" +
                         randInt(-70, 70) + "deg)", opacity: 0 }
        ],
        { duration: randInt(620, 900), easing: "ease-out" }
      );
      (function (p, anim) { anim.onfinish = function () { p.remove(); }; })(p, anim);
    }
  }

  var CENTER = "translate(-50%,-50%)";
  function playEffect(btn) {
    var kind = randInt(0, 4);
    var frames, dur;
    if (reducedMotion) {
      frames = [{ transform: CENTER + " scale(1)", opacity: 1 },
                { transform: CENTER + " scale(1.1)", opacity: 0 }];
      dur = 350;
    } else if (kind === 0) {           /* 爆発 */
      frames = [{ transform: CENTER + " scale(1)", opacity: 1 },
                { transform: CENTER + " scale(1.5) rotate(-6deg)", opacity: 1, offset: 0.35 },
                { transform: CENTER + " scale(2.1) rotate(8deg)", opacity: 0 }];
      dur = 540;
      burst(btn, ["💥", "⭐", "✨"], 7);
      sweep(320, 60, 0.4, "triangle", 0.2);
    } else if (kind === 1) {           /* ピューンと浮かぶ */
      frames = [{ transform: CENTER + " scale(1)", opacity: 1 },
                { transform: "translate(-50%,-150%) scale(1.12) rotate(-8deg)", opacity: 1, offset: 0.4 },
                { transform: "translate(-50%,-340%) scale(.9) rotate(-16deg)", opacity: 0 }];
      dur = 760;
      burst(btn, ["💨", "⭐"], 5);
      sweep(520, 1500, 0.55, "sine", 0.13);
    } else if (kind === 2) {           /* 回転して逃げる */
      var side = Math.random() < 0.5 ? -1 : 1;
      frames = [{ transform: CENTER + " scale(1) rotate(0deg)", opacity: 1 },
                { transform: "translate(" + (side * 60 - 50) + "%,-130%) scale(.95) rotate(" +
                             (side * 360) + "deg)", opacity: 1, offset: 0.55 },
                { transform: "translate(" + (side * 190 - 50) + "%,-190%) scale(.55) rotate(" +
                             (side * 720) + "deg)", opacity: 0 }];
      dur = 820;
      burst(btn, ["🌀", "⭐"], 5);
      sweep(900, 420, 0.6, "sine", 0.11);
    } else if (kind === 3) {           /* 喜んで跳ねる */
      frames = [{ transform: CENTER + " scale(1)", opacity: 1 },
                { transform: "translate(-50%,-105%) scale(1.16) rotate(-9deg)", offset: 0.28 },
                { transform: CENTER + " scale(1.06) rotate(6deg)", offset: 0.52 },
                { transform: "translate(-50%,-95%) scale(1.14) rotate(9deg)", offset: 0.76 },
                { transform: CENTER + " scale(0)", opacity: 0 }];
      dur = 980;
      burst(btn, ["😆", "💕", "🎵"], 6);
      tone(880, 0.08, 0.18, "triangle", 0.14);
      tone(1175, 0.24, 0.22, "triangle", 0.14);
    } else {                           /* ぽんっと弾ける */
      frames = [{ transform: CENTER + " scale(1)", opacity: 1 },
                { transform: CENTER + " scale(1.38) rotate(5deg)", opacity: 1, offset: 0.45 },
                { transform: CENTER + " scale(0) rotate(-10deg)", opacity: 0 }];
      dur = 500;
      burst(btn, ["⭐", "💫", "✨"], 6);
      sweep(700, 1400, 0.3, "triangle", 0.13);
    }
    var anim = btn.animate(frames, { duration: dur, easing: "ease-out", fill: "forwards" });
    anim.onfinish = function () { btn.style.visibility = "hidden"; };
  }

  /* ---------- tap handling ---------- */
  function tapTile(n, btn) {
    if (phase !== "playing") return;
    ensureAudio();
    if (n === next) { onCorrect(n, btn); return; }

    /* 間違い: 責めずにやさしく。何度でも挑戦できる */
    wrongStreak++;
    wrongSound();
    btn.animate(
      [
        { transform: CENTER + " rotate(0deg)" },
        { transform: "translate(-58%,-50%) rotate(-5deg)", offset: 0.25 },
        { transform: "translate(-42%,-50%) rotate(5deg)", offset: 0.55 },
        { transform: "translate(-55%,-50%) rotate(-3deg)", offset: 0.8 },
        { transform: CENTER + " rotate(0deg)" }
      ],
      { duration: 480, easing: "ease-in-out" }
    );
    burst(btn, ["🥺", "💧"], 2);
    if (wrongStreak === 2 || wrongStreak % 3 === 0) {
      speak("あれれ？ つぎは " + NUM_KANA[next] + "だよ");
    }
    /* 3回間違えたら、正しい数字が光って教えてくれる */
    if (wrongStreak >= 3 && tileEls[next]) tileEls[next].classList.add("f-hint");
  }

  function onCorrect(n, btn) {
    wrongStreak = 0;
    btn.classList.add("f-done");
    btn.classList.remove("f-hint");
    popNote(n);
    playEffect(btn);
    next++;
    if (next > 10) { onClear(); return; }
    speak(NUM_KANA[n] + "！");
    updateChip();
  }

  function onClear() {
    phase = "celebrating";
    stars++;
    renderStars(true);
    chipEl.style.display = "none";
    setPrompt("やったー！ ぜんぶ できた！🎉", true);
    correctSound();
    speak("じゅう！ やったー！ ぜんぶ おせたね！");
    confettiBurst(46);
    later(function () {
      if (stars >= GOAL) showFinale();
      else newRound();
    }, 2400);
  }

  /* ---------- finale (dance) ---------- */
  function showFinale() {
    phase = "finale";
    finaleSound();
    speak("すごーい！ だいせいこう！ すうじと どうぶつが おどってるよ！");
    var dancers = document.getElementById("f-dancers");
    dancers.innerHTML = "";
    for (var n = 1; n <= 10; n++) {
      var d = document.createElement("span");
      d.className = "f-dancer";
      d.textContent = n;
      d.style.background = colorOf(n);
      d.style.animationDelay = (n * 0.09) + "s";
      dancers.appendChild(d);
    }
    var animalsEl = document.getElementById("f-danceAnimals");
    animalsEl.innerHTML = "";
    var faces = themeAnimals.concat(["🐰", "🐶", "🐱", "🐥"]);
    var shown = [];
    faces.forEach(function (f) { if (shown.indexOf(f) === -1 && shown.length < 5) shown.push(f); });
    shown.forEach(function (f, i) {
      var s = document.createElement("span");
      s.textContent = f;
      s.style.animationDelay = (i * 0.14) + "s";
      animalsEl.appendChild(s);
    });
    finaleOverlay.hidden = false;
    confettiBurst(90);
    later(function () { confettiBurst(70); }, 900);
    later(function () { confettiBurst(70); }, 1800);
    /* 約4秒見せたら自動で星をリセットして新しい周を出し、
       そのままもう一回遊べるようにする（メニューには戻さない） */
    later(restartFromFinale, 4000);
  }

  function resetFinale() {
    finaleOverlay.hidden = true;
    stars = 0;
    renderStars(false);
    phase = "start";
  }

  function restartFromFinale() {
    if (phase !== "finale" || window.__asobi.screen !== "find") return;
    resetFinale();
    newRound();
  }

  function confettiBurst(count) {
    if (reducedMotion) return;
    var mapH = mapEl.clientHeight;
    var colors = ["#ff5d73", "#ffd75e", "#7ed957", "#45aaf2", "#e15fbd", "#ff9f43"];
    for (var i = 0; i < count; i++) {
      var p = document.createElement("div");
      p.className = "c-confetti";
      var w = randInt(7, 13) * window.Asobi.u();
      p.style.width = w + "px";
      p.style.height = Math.round(w * 0.55) + "px";
      p.style.left = Math.random() * 96 + "%";
      p.style.background = colors[randInt(0, colors.length - 1)];
      mapEl.appendChild(p);
      var drift = randInt(-70, 70);
      var anim = p.animate(
        [
          { transform: "translate(0,-24px) rotate(0deg)", opacity: 1 },
          { transform: "translate(" + drift + "px," + (mapH + 40) + "px) rotate(" +
                       randInt(360, 900) + "deg)", opacity: 0.9 }
        ],
        { duration: randInt(1600, 2600), delay: randInt(0, 450),
          easing: "cubic-bezier(.2,.7,.4,1)", fill: "backwards" }
      );
      (function (p, anim) { anim.onfinish = function () { p.remove(); }; })(p, anim);
    }
  }

  /* ---------- controls ---------- */
  document.getElementById("f-againBtn").addEventListener("click", function () {
    ensureAudio();
    resetFinale();
    popNote(5);
    newRound();
  });
  document.getElementById("f-replayBtn").addEventListener("click", function () {
    ensureAudio();
    if (phase === "playing") {
      speak("いちから じゅんばんに おしてね。つぎは " + NUM_KANA[next] + "だよ");
    } else {
      popNote(4);
    }
  });
  var soundBtn = document.getElementById("f-soundBtn");
  soundBtn.addEventListener("click", function () {
    window.__asobi.soundOn = !window.__asobi.soundOn;
    soundBtn.textContent = window.__asobi.soundOn ? "🔔" : "🔕";
    soundBtn.setAttribute("aria-pressed", window.__asobi.soundOn ? "true" : "false");
    if (!window.__asobi.soundOn && "speechSynthesis" in window) speechSynthesis.cancel();
    if (window.__asobi.soundOn) { ensureAudio(); popNote(5); }
  });

  /* メニューから入る／出る時の入口（シェルから呼ばれる） */
  var enter = function () {
    ensureAudio();
    if (phase !== "finale") newRound();
  };
  var leave = function () {
    clearTimers();
    Array.prototype.slice.call(mapEl.querySelectorAll(".f-walker")).forEach(function (el) {
      el.getAnimations().forEach(function (a) { a.cancel(); });
    });
    /* お祝い画面の途中でメニューに戻っても、次に入った時に止まった画面が残らないように */
    if (phase === "finale") resetFinale();
  };

  /* ---------- mis-tap / gesture suppression ---------- */
  document.addEventListener("touchmove", function (e) {
    if (window.__asobi.screen === "find") e.preventDefault();
  }, { passive: false });

  /* 選択画面（menu/menu.js）に自分を登録する */
  window.Asobi.register({
    id: "find",
    name: "すうじさがし",
    card: [
      '<svg class="menu-scene" viewBox="0 0 300 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true">',
      '<rect x="-600" y="-600" width="1500" height="1560" fill="#dff3ff"/>',
      '<rect x="16" y="14" width="268" height="284" rx="24" fill="#ffe8f0" stroke="#7ec8e3" stroke-width="5"/>',
      '<text x="250" y="42" font-size="22" text-anchor="middle">🍩</text>',
      '<text x="38" y="280" font-size="22" text-anchor="middle">🧁</text>',
      '<g class="fc-glow"><circle cx="70" cy="70" r="38" fill="#ffd75e" opacity=".55"/><path d="M40 88 q-12 0 -12 -14 q0 -14 14 -14 q2 -18 22 -18 q14 0 20 10 q6 -8 16 -6 q16 4 14 20 q12 2 12 14 q0 14 -14 14 Z" fill="#fff"/><text x="70" y="82" font-size="32" fill="#ff5d73" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">1</text></g>',
      '<g><path d="M176 78 q-12 0 -12 -14 q0 -14 14 -14 q2 -18 22 -18 q14 0 20 10 q6 -8 16 -6 q16 4 14 20 q12 2 12 14 q0 14 -14 14 Z" fill="#fff"/><text x="206" y="72" font-size="32" fill="#ff9f43" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">2</text></g>',
      '<g><path d="M110 148 q-12 0 -12 -14 q0 -14 14 -14 q2 -18 22 -18 q14 0 20 10 q6 -8 16 -6 q16 4 14 20 q12 2 12 14 q0 14 -14 14 Z" fill="#fff"/><text x="140" y="142" font-size="32" fill="#f7b731" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">3</text></g>',
      '<g><path d="M30 218 q-12 0 -12 -14 q0 -14 14 -14 q2 -18 22 -18 q14 0 20 10 q6 -8 16 -6 q16 4 14 20 q12 2 12 14 q0 14 -14 14 Z" fill="#fff"/><text x="60" y="212" font-size="32" fill="#7ed957" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">4</text></g>',
      '<g><path d="M192 194 q-12 0 -12 -14 q0 -14 14 -14 q2 -18 22 -18 q14 0 20 10 q6 -8 16 -6 q16 4 14 20 q12 2 12 14 q0 14 -14 14 Z" fill="#fff"/><text x="222" y="188" font-size="32" fill="#2bcbba" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">5</text></g>',
      '<g><path d="M120 268 q-12 0 -12 -14 q0 -14 14 -14 q2 -18 22 -18 q14 0 20 10 q6 -8 16 -6 q16 4 14 20 q12 2 12 14 q0 14 -14 14 Z" fill="#fff"/><text x="150" y="262" font-size="32" fill="#45aaf2" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">6</text></g>',
      '<text class="fc-walk" x="40" y="140" font-size="30" text-anchor="middle">🐰</text>',
      '<rect x="80" y="310" width="140" height="40" rx="20" fill="#fff"/>',
      '<circle cx="186" cy="330" r="14" fill="#7ed957"/>',
      '<text x="186" y="338" font-size="20" fill="#fff" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">1</text>',
      '<text x="134" y="338" font-size="22" text-anchor="middle">👆</text>',
      '</svg>'
    ].join(""),
    note: 1040,
    enter: enter,
    leave: leave,
    soundButton: "f-soundBtn",
    showSound: function (on) {
      var btn = document.getElementById("f-soundBtn");
      btn.textContent = on ? "🔔" : "🔕";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    }
  });
})();

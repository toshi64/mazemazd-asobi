/* さがしてあそぼう。画面（HTML）を置いてから、遊びを動かす */
window.Asobi.mount([
  '<section id="screen-seek" hidden aria-label="さがしてあそぼう">',
  '<div id="seekApp">',
  '  <div class="w-header">',
  '    <div id="w-stars" aria-label="クリアの かず"></div>',
  '    <div id="w-headBtns">',
  '      <button class="c-round-btn" id="w-replayBtn" aria-label="もういちど きく">🔊</button>',
  '      <button class="c-round-btn" id="w-soundBtn" aria-label="おと の オンオフ" aria-pressed="true">🔔</button>',
  '    </div>',
  '  </div>',
  '',
  '  <div id="w-mapWrap">',
  '    <div id="w-map">',
  '      <div id="w-genreChip">どうぶつへん</div>',
  '      <div class="c-overlay" id="w-finaleOverlay" hidden>',
  '        <div id="w-trophy" hidden>🏆</div>',
  '        <div id="w-finaleTitle">やったー！<br>ぜんぶ みつけたよ！</div>',
  '        <div id="w-friends"></div>',
  '        <button class="c-big-btn" id="w-againBtn">もういっかい あそぶ</button>',
  '      </div>',
  '    </div>',
  '  </div>',
  '',
  '  <div id="w-promptBar">',
  '    <button id="w-sample" type="button" aria-label="さがすもの（おすと もういちど きける）">🦁</button>',
  '    <div id="w-prompt" role="status" aria-live="polite">つぎは ライオンさんを さがしてね</div>',
  '  </div>',
  '</div>',
  '</section>'
].join("\n"));

(function(){
  "use strict";

  /* ---------- さがしてあそぼう ----------
     3歳向けの簡単なウォーリーを探せ。1マップに9個がゆっくり動き回り、
     物陰の後ろを通り過ぎたりする。指示は1つずつ、見本は画面下の中央。
     全部見つけたら全員が勢揃いして跳ね、約4秒後に次のマップへ。
     5回クリアで大成功のダンス画面（他ゲームと同じ流れ） */
  var GOAL = 5, COUNT = 9;
  var NUM_KANA = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう", "じゅう"];
  var NUM_COLORS = ["#ff5d73", "#ff9f43", "#ffb703", "#7ed957", "#2ec4b6",
                    "#45aaf2", "#7c5cbf", "#e15fbd", "#ff6b4a", "#3d9db8"];

  /* ずけい編の形（SVGで描く） */
  var SHAPE_SVG = {
    triangle: '<path d="M50 10 L94 88 L6 88 Z" fill="FILL"/>',
    circle:   '<circle cx="50" cy="50" r="42" fill="FILL"/>',
    square:   '<rect x="12" y="12" width="76" height="76" rx="12" fill="FILL"/>',
    star:     '<path d="M50 4 L62 38 L98 38 L69 59 L80 94 L50 72 L20 94 L31 59 L2 38 L38 38 Z" fill="FILL"/>',
    heart:    '<path d="M50 90 C18 64 6 46 6 30 C6 15 17 6 30 6 C40 6 48 12 50 21 C52 12 60 6 70 6 C83 6 94 15 94 30 C94 46 82 64 50 90 Z" fill="FILL"/>',
    diamond:  '<path d="M50 4 L92 50 L50 96 L8 50 Z" fill="FILL"/>',
    moon:     '<path fill-rule="evenodd" d="M50 6 a44 44 0 1 0 0 88 a44 44 0 1 0 0-88 Z M68 14 a36 36 0 1 0 0 72 a36 36 0 1 0 0-72 Z" fill="FILL"/>',
    cross:    '<path d="M37 8 h26 v29 h29 v26 h-29 v29 h-26 v-29 h-29 v-26 h29 Z" fill="FILL"/>',
    oval:     '<ellipse cx="50" cy="50" rx="46" ry="31" fill="FILL"/>'
  };
  function shapeItem(key, name, color) {
    return { shape: key, name: name, call: name, color: color };
  }
  function faceItems(list) {
    return list.map(function (a) { return { face: a[0], name: a[1], call: a[2] || a[1] }; });
  }
  function numberItems() {
    var out = [];
    for (var n = 1; n <= 10; n++) {
      out.push({ num: n, name: NUM_KANA[n], call: NUM_KANA[n], color: NUM_COLORS[n - 1] });
    }
    return out;
  }

  /* ジャンル編。1周ごとにジャンルとマップ背景がランダムに変わる。
     hide は物陰（手前にあって少し隠れるもの） */
  var GENRES = [
    { label: "どうぶつへん", flip: true, border: "#7cb342",
      bgs: ["linear-gradient(#b8ecff 0 34%, #a8e063 34% 100%)",
            "linear-gradient(#ffe9b8 0 36%, #cde86b 36% 100%)"],
      decor: ["☀️", "🌼", "🌿", "☁️"], hide: ["🌳", "🌲", "🪨", "🌿"],
      items: faceItems([
        ["🦁", "ライオン", "ライオンさん"], ["🐘", "ぞう", "ぞうさん"],
        ["🦒", "きりん", "きりんさん"], ["🐼", "パンダ", "パンダさん"],
        ["🐰", "うさぎ", "うさぎさん"], ["🦊", "きつね", "きつねさん"],
        ["🐻", "くま", "くまさん"], ["🐧", "ペンギン", "ペンギンさん"],
        ["🐨", "コアラ", "コアラさん"], ["🐵", "さる", "さるさん"],
        ["🐷", "ぶた", "ぶたさん"], ["🐸", "かえる", "かえるさん"]
      ]) },
    { label: "やさいへん", border: "#9bc53d",
      bgs: ["linear-gradient(#b8ecff 0 32%, #8fe36b 32% 100%)",
            "linear-gradient(#fff3d6 0 34%, #a8e063 34% 100%)"],
      decor: ["☀️", "🌻", "🌱", "☁️"], hide: ["🌿", "🌳", "🧺", "🪨"],
      items: faceItems([
        ["🥕", "にんじん"], ["🍅", "トマト"], ["🥦", "ブロッコリー"],
        ["🌽", "とうもろこし"], ["🍆", "なす"], ["🎃", "かぼちゃ"],
        ["🥒", "きゅうり"], ["🍠", "さつまいも"], ["🧅", "たまねぎ"],
        ["🥔", "じゃがいも"], ["🫑", "ピーマン"], ["🍄", "きのこ"]
      ]) },
    { label: "くだものへん", border: "#ff93bd",
      bgs: ["linear-gradient(#ffe3f1 0 36%, #a8e063 36% 100%)",
            "linear-gradient(#b8ecff 0 34%, #8fe36b 34% 100%)"],
      decor: ["🌸", "☀️", "🍃", "☁️"], hide: ["🌳", "🌿", "🧺", "🌲"],
      items: faceItems([
        ["🍎", "りんご"], ["🍌", "バナナ"], ["🍇", "ぶどう"],
        ["🍓", "いちご"], ["🍊", "みかん"], ["🍉", "すいか"],
        ["🍑", "もも"], ["🍍", "パイナップル"], ["🍋", "レモン"],
        ["🍒", "さくらんぼ"], ["🥝", "キウイ"], ["🍐", "なし"]
      ]) },
    { label: "ずけいへん", border: "#8e6cc8",
      bgs: ["linear-gradient(#e3f6ff, #ffe3f1)",
            "linear-gradient(#fff3d6, #dff3ff)"],
      decor: ["☁️", "⭐", "🌈", "☁️"], hide: ["☁️", "🎈", "🏠", "🌳"],
      items: [
        shapeItem("triangle", "さんかく", "#ff5d73"),
        shapeItem("circle", "まる", "#45aaf2"),
        shapeItem("square", "しかく", "#7ed957"),
        shapeItem("star", "ほし", "#ffb703"),
        shapeItem("heart", "ハート", "#e15fbd"),
        shapeItem("diamond", "ダイヤ", "#2ec4b6"),
        shapeItem("moon", "つき", "#f2a03d"),
        shapeItem("cross", "じゅうじ", "#7c5cbf"),
        shapeItem("oval", "だえん", "#ff9f43")
      ] },
    { label: "すうじへん", border: "#3d9db8",
      bgs: ["linear-gradient(#dff3ff, #fff3d6)",
            "linear-gradient(#ffe3f1, #dff3ff)"],
      decor: ["⭐", "☁️", "🌈", "✨"], hide: ["☁️", "🌳", "🏠", "🎈"],
      items: numberItems() },
    { label: "キャラクターへん", flip: true, border: "#5468a8",
      bgs: ["linear-gradient(#2b3a6b, #5b4a8a)",
            "linear-gradient(#ffe3f1, #d8f4ff)"],
      decor: ["⭐", "🌙", "✨", "☁️"], hide: ["🏰", "🌲", "☁️", "🪨"],
      items: faceItems([
        ["👻", "おばけ", "おばけさん"], ["🤖", "ロボット", "ロボットさん"],
        ["👽", "うちゅうじん", "うちゅうじんさん"], ["🐲", "ドラゴン", "ドラゴンさん"],
        ["🦄", "ユニコーン", "ユニコーンさん"], ["🎅", "サンタ", "サンタさん"],
        ["🧙", "まほうつかい", "まほうつかいさん"], ["🥷", "にんじゃ", "にんじゃさん"],
        ["👸", "おひめさま"], ["🤴", "おうじさま"]
      ]) },
    { label: "のりものへん", flip: true, border: "#5c8ab8",
      bgs: ["linear-gradient(#b8ecff 0 58%, #9aa7b4 58% 100%)",
            "linear-gradient(#ffe9b8 0 56%, #8fa3b8 56% 100%)"],
      decor: ["☁️", "🚦", "☀️", "☁️"], hide: ["🏢", "🌳", "🏠", "☁️"],
      items: faceItems([
        ["🚗", "くるま"], ["🚌", "バス"], ["🚓", "パトカー"],
        ["🚑", "きゅうきゅうしゃ"], ["🚒", "しょうぼうしゃ"], ["🚂", "きしゃ"],
        ["✈️", "ひこうき"], ["🚁", "ヘリコプター"], ["🚢", "ふね"],
        ["🚲", "じてんしゃ"], ["🏍️", "バイク"], ["🚀", "ロケット"]
      ]) },
    { label: "うみのいきものへん", flip: true, border: "#2e86c8",
      bgs: ["linear-gradient(#7ed6f2, #2e86c8)",
            "linear-gradient(#aee9ff, #3d9db8)"],
      decor: ["🫧", "🐚", "🫧", "✨"], hide: ["🪸", "🪨", "🌿", "🐚"],
      items: faceItems([
        ["🐙", "たこ", "たこさん"], ["🦀", "かに", "かにさん"],
        ["🐢", "かめ", "かめさん"], ["🐠", "さかな", "さかなさん"],
        ["🐬", "いるか", "いるかさん"], ["🐳", "くじら", "くじらさん"],
        ["🦈", "さめ", "さめさん"], ["🦑", "いか", "いかさん"],
        ["🐡", "ふぐ", "ふぐさん"], ["🦐", "えび", "えびさん"],
        ["🪼", "くらげ", "くらげさん"], ["🐚", "かい", "かいさん"]
      ]) }
  ];

  var DECOR_SPOTS = [[7, 9, 1], [92, 8, .9], [8, 92, .95], [91, 93, 1], [50, 7, .75], [7, 50, .7], [93, 50, .7]];
  /* 物陰は端に置く。真ん中にあると完全に隠れてしまうため */
  var HIDE_SPOTS = [[5, 20, .95], [95, 18, .9], [4, 55, 1], [96, 58, .95], [8, 90, .9], [92, 92, .95]];

  /* ---------- state ---------- */
  var phase = "start";            /* start | playing | celebrating | finale */
  var stars = 0, wrongStreak = 0, foundCount = 0, roundCount = 0;
  var lastGenre = -1, genre = GENRES[0];
  var items = [], targetOrder = [], targetPos = 0;
  var mapW = 0, mapH = 0, itemSize = 72;
  var timers = [];
  var reducedMotion = false;
  try { reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  /* ---------- dom ---------- */
  var mapEl = document.getElementById("w-map");
  var starsEl = document.getElementById("w-stars");
  var chipEl = document.getElementById("w-genreChip");
  var promptEl = document.getElementById("w-prompt");
  var sampleEl = document.getElementById("w-sample");
  var finaleOverlay = document.getElementById("w-finaleOverlay");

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

  function renderStars(popLast) {
    var html = "";
    for (var i = 0; i < GOAL; i++) {
      var cls = "w-star" + (i < stars ? " w-on" : "") + (popLast && i === stars - 1 ? " w-pop" : "");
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
    if (!window.__asobi.soundOn || !audioCtx || window.__asobi.screen !== "seek") return;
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
  var SCALE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175];
  function popNote(n) { tone(SCALE[Math.min(n, SCALE.length) - 1], 0, 0.3, "triangle", 0.2); }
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
    if (speechSynthesis.addEventListener) speechSynthesis.addEventListener("voiceschanged", pickVoice);
  }
  var speakSeq = 0;
  function speak(text) {
    if (!window.__asobi.soundOn || window.__asobi.screen !== "seek" || !("speechSynthesis" in window)) return;
    var seq = ++speakSeq;
    speechSynthesis.cancel();
    /* cancel直後のspeakを飲み込むブラウザがあるので少し待つ */
    setTimeout(function () {
      if (seq !== speakSeq || !window.__asobi.soundOn || window.__asobi.screen !== "seek") return;
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ja-JP";
      if (jaVoice) u.voice = jaVoice;
      u.rate = 0.95; u.pitch = 1.15;
      speechSynthesis.speak(u);
    }, 90);
  }

  /* ---------- face rendering ---------- */
  function faceHTML(data) {
    if (data.shape) {
      return '<svg viewBox="0 0 100 100" aria-hidden="true">' +
             SHAPE_SVG[data.shape].replace("FILL", data.color) + "</svg>";
    }
    if (data.num) {
      return '<span class="w-num" style="background:' + data.color + '">' + data.num + "</span>";
    }
    return data.face;
  }

  /* ---------- layout / movement ---------- */
  function measure() {
    mapW = mapEl.clientWidth;
    mapH = mapEl.clientHeight;
    itemSize = Math.max(56, Math.min(mapW * 0.2, mapH * 0.17, 96));
  }
  function bounds() {
    return {
      minX: itemSize * 0.52, maxX: mapW - itemSize * 0.52,
      minY: itemSize * 1.12, maxY: mapH - itemSize * 0.56
    };
  }
  function slotOf(it) {
    return { x: (it.foundIndex + 0.5) * mapW / COUNT, y: itemSize * 0.6 };
  }
  function renderItem(it) {
    it.el.style.transform =
      "translate(" + it.x + "px," + it.y + "px) translate(-50%,-50%) scale(" + it.scale + ")";
  }
  function sizeItem(it) {
    var btn = Math.round(itemSize * 1.18);
    it.el.style.width = btn + "px";
    it.el.style.height = btn + "px";
    it.el.style.fontSize = Math.round(itemSize) + "px";
  }

  var rafId = 0, lastTs = 0;
  function step(dt, ts) {
    var b = bounds();
    items.forEach(function (it) {
      if (it.mode === "wander") {
        /* ゆっくり蛇行しながら歩く。速すぎるとタップできないので控えめに */
        it.angle += Math.sin(ts * 0.00035 * it.wobFreq + it.wobPhase) * 0.85 * dt;
        var vx = Math.cos(it.angle) * it.speed;
        var vy = Math.sin(it.angle) * it.speed;
        it.x += vx * dt;
        it.y += vy * dt;
        if (it.x < b.minX) { it.x = b.minX; it.angle = Math.PI - it.angle; }
        if (it.x > b.maxX) { it.x = b.maxX; it.angle = Math.PI - it.angle; }
        if (it.y < b.minY) { it.y = b.minY; it.angle = -it.angle; }
        if (it.y > b.maxY) { it.y = b.maxY; it.angle = -it.angle; }
        if (genre.flip && Math.abs(vx) > it.speed * 0.35) {
          var dir = vx > 0 ? 1 : -1;
          if (dir !== it.dir) {
            it.dir = dir;
            it.flipEl.style.transform = "scaleX(" + dir + ")";
          }
        }
      } else if (it.mode === "gather") {
        /* 見つけた子は上の列に集まる */
        var s = slotOf(it);
        var dx = s.x - it.x, dy = s.y - it.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 3) {
          it.x = s.x; it.y = s.y; it.mode = "found"; it.scale = 0.62;
        } else {
          var move = Math.min(dist, Math.max(70, dist * 3.4) * dt);
          it.x += dx / dist * move;
          it.y += dy / dist * move;
          it.scale += (0.62 - it.scale) * Math.min(1, dt * 5);
        }
        it.flipEl.style.transform = "";
        it.dir = 1;
      } else if (it.mode === "found") {
        var s2 = slotOf(it);
        it.x = s2.x; it.y = s2.y;
      }
      renderItem(it);
    });
  }
  function loop(ts) {
    if (window.__asobi.screen !== "seek") { rafId = 0; return; }
    var dt = Math.min(50, ts - (lastTs || ts)) / 1000;
    lastTs = ts;
    if (dt > 0) step(dt, ts);
    rafId = requestAnimationFrame(loop);
  }
  function startLoop() {
    if (!rafId && !reducedMotion) { lastTs = 0; rafId = requestAnimationFrame(loop); }
  }
  function stopLoop() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  /* ---------- round setup ---------- */
  function currentTarget() { return targetOrder[targetPos]; }
  function promptSpeech() {
    return "つぎは " + currentTarget().data.call + "を さがしてね";
  }
  function updatePrompt() {
    var t = currentTarget();
    sampleEl.innerHTML = faceHTML(t.data);
    sampleEl.setAttribute("aria-label", "さがすもの: " + t.data.name + "（おすと もういちど きける）");
    promptEl.className = "";
    promptEl.innerHTML = 'つぎは <span class="w-target">' + t.data.call + "</span>を<br>さがしてね";
  }

  function newRound() {
    clearTimers();
    phase = "playing";
    wrongStreak = 0;
    foundCount = 0;
    targetPos = 0;
    roundCount++;
    finaleOverlay.hidden = true;

    lastGenre = pickOther(GENRES.length, lastGenre);
    genre = GENRES[lastGenre];
    mapEl.style.background = genre.bgs[randInt(0, genre.bgs.length - 1)];
    mapEl.style.borderColor = genre.border;
    chipEl.textContent = genre.label;
    Array.prototype.slice.call(
      mapEl.querySelectorAll(".w-decor,.w-hide,.w-item,.w-burst,.c-confetti")
    ).forEach(function (el) { el.remove(); });

    measure();

    /* 背景のかざり */
    DECOR_SPOTS.forEach(function (spot, i) {
      var d = document.createElement("span");
      d.className = "w-decor";
      d.textContent = genre.decor[i % genre.decor.length];
      d.style.left = spot[0] + "%";
      d.style.top = spot[1] + "%";
      d.style.fontSize = Math.round(itemSize * 0.6 * spot[2]) + "px";
      mapEl.appendChild(d);
    });

    /* 探すものたち（3×3の格子に少しずらして置き、そこから歩き出す） */
    var chosen = shuffled(genre.items).slice(0, COUNT);
    var cells = shuffled([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    var b = bounds();
    items = chosen.map(function (data, i) {
      var cell = cells[i];
      var gx = [0.2, 0.5, 0.8][cell % 3] * mapW + randInt(-14, 14);
      var gy = [0.3, 0.56, 0.82][Math.floor(cell / 3)] * mapH + randInt(-12, 12);
      var el = document.createElement("button");
      el.type = "button";
      el.className = "w-item";
      el.setAttribute("aria-label", data.name);
      el.innerHTML =
        '<span class="w-flip"><span class="w-face" style="animation-delay:' + (i * 0.23) + 's">' +
        faceHTML(data) + '</span></span><span class="w-star-badge" aria-hidden="true">⭐</span>';
      mapEl.appendChild(el);
      var it = {
        data: data, el: el,
        flipEl: el.querySelector(".w-flip"),
        faceEl: el.querySelector(".w-face"),
        x: Math.max(b.minX, Math.min(b.maxX, gx)),
        y: Math.max(b.minY, Math.min(b.maxY, gy)),
        angle: Math.random() * Math.PI * 2,
        speed: mapW * (0.05 + Math.random() * 0.035),
        wobFreq: 0.7 + Math.random() * 0.9,
        wobPhase: Math.random() * Math.PI * 2,
        dir: 1, scale: 1, mode: "wander", foundIndex: -1
      };
      sizeItem(it);
      renderItem(it);
      el.addEventListener("click", function () { tapItem(it); });
      if (!reducedMotion) {
        el.animate(
          [{ opacity: 0 }, { opacity: 1 }],
          { duration: 420, delay: i * 60, easing: "ease-out", fill: "backwards" }
        );
      }
      return it;
    });
    targetOrder = shuffled(items);

    /* 物陰は要素の手前に置く（タップは素通りする） */
    var hideFaces = shuffled(genre.hide);
    HIDE_SPOTS.forEach(function (spot, i) {
      var h = document.createElement("span");
      h.className = "w-hide";
      h.textContent = hideFaces[i % hideFaces.length];
      h.style.left = spot[0] + "%";
      h.style.top = spot[1] + "%";
      h.style.fontSize = Math.round(itemSize * 0.88 * spot[2]) + "px";
      h.style.animationDelay = (i * 0.45) + "s";
      mapEl.appendChild(h);
    });

    updatePrompt();
    startLoop();
    later(function () {
      speak(genre.label + "！ " + promptSpeech());
    }, 450);
  }

  /* ---------- effects ---------- */
  function burst(it, faces, count) {
    if (reducedMotion) return;
    for (var i = 0; i < count; i++) {
      var p = document.createElement("span");
      p.className = "w-burst";
      p.textContent = faces[i % faces.length];
      p.style.left = it.x + "px";
      p.style.top = it.y + "px";
      p.style.fontSize = Math.round(itemSize * 0.4) + "px";
      mapEl.appendChild(p);
      var ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      var dist = itemSize * (0.75 + Math.random() * 0.55);
      var anim = p.animate(
        [
          { transform: "translate(-50%,-50%) scale(.5)", opacity: 1 },
          { transform: "translate(" + (Math.cos(ang) * dist - itemSize * 0.2) + "px," +
                         (Math.sin(ang) * dist - itemSize * 0.45) + "px) scale(1.15) rotate(" +
                         randInt(-70, 70) + "deg)", opacity: 0 }
        ],
        { duration: randInt(620, 900), easing: "ease-out" }
      );
      (function (p, anim) { anim.onfinish = function () { p.remove(); }; })(p, anim);
    }
  }
  function confettiBurst(count) {
    if (reducedMotion) return;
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

  /* ---------- tap handling ---------- */
  function tapItem(it) {
    if (phase !== "playing" || it.mode !== "wander") return;
    ensureAudio();
    if (it === currentTarget()) { onCorrect(it); return; }

    /* 間違い: 責めずに、その子が自分で名乗って教えてくれる */
    wrongStreak++;
    wrongSound();
    if (!reducedMotion) {
      it.faceEl.animate(
        [
          { transform: "translateX(0) rotate(0deg)" },
          { transform: "translateX(-7px) rotate(-5deg)", offset: 0.25 },
          { transform: "translateX(7px) rotate(5deg)", offset: 0.55 },
          { transform: "translateX(-5px) rotate(-3deg)", offset: 0.8 },
          { transform: "translateX(0) rotate(0deg)" }
        ],
        { duration: 480, easing: "ease-in-out" }
      );
    }
    burst(it, ["💧"], 2);
    var line = "ぼくは " + it.data.name + "だよ。" +
               currentTarget().data.call + "じゃないよ";
    if (wrongStreak % 3 === 0) line += "。" + promptSpeech();
    speak(line);
    /* 3回間違えたら、正解が光って教えてくれる */
    if (wrongStreak >= 3) currentTarget().el.classList.add("w-hint");
  }

  function onCorrect(it) {
    wrongStreak = 0;
    it.el.classList.remove("w-hint");
    it.el.classList.add("w-found");
    it.foundIndex = foundCount;
    foundCount++;
    it.mode = "gather";
    popNote(foundCount);
    burst(it, ["⭐", "💕", "✨"], 6);
    if (!reducedMotion) {
      it.faceEl.animate(
        [
          { transform: "translateY(0) scale(1)" },
          { transform: "translateY(-26%) scale(1.18) rotate(-6deg)", offset: 0.4 },
          { transform: "translateY(0) scale(1.05) rotate(4deg)", offset: 0.7 },
          { transform: "translateY(0) scale(1)" }
        ],
        { duration: 620, easing: "ease-out" }
      );
    } else {
      var s = slotOf(it);
      it.x = s.x; it.y = s.y; it.scale = 0.62; it.mode = "found";
      renderItem(it);
    }
    if (foundCount >= COUNT) { onClear(); return; }
    targetPos++;
    updatePrompt();
    speak("みつけた！ " + promptSpeech());
  }

  function onClear() {
    phase = "celebrating";
    stars++;
    renderStars(true);
    sampleEl.innerHTML = "⭐";
    promptEl.className = "w-cheer";
    promptEl.innerHTML = "やったー！<br>ぜんぶ みつけたよ！🎉";
    correctSound();
    speak("みつけた！ やったー！ ぜんぶ みつけたよ！");
    confettiBurst(50);
    later(showFinale, 1100);
  }

  /* ---------- finale: 全員勢揃いでピョンピョン ---------- */
  function showFinale() {
    phase = "finale";
    var big = stars >= GOAL;
    document.getElementById("w-trophy").hidden = !big;
    document.getElementById("w-finaleTitle").innerHTML =
      big ? "すごーい！<br>だいせいこう！" : "やったー！<br>ぜんぶ みつけたよ！";
    var friends = document.getElementById("w-friends");
    friends.innerHTML = "";
    items.forEach(function (it, i) {
      var f = document.createElement("div");
      f.className = "w-friend";
      f.innerHTML = '<span class="w-fface" style="animation-delay:' + (i * 0.11) + 's">' +
                    faceHTML(it.data) + '</span>' +
                    '<span class="w-flabel">' + it.data.name + "</span>";
      friends.appendChild(f);
    });
    finaleOverlay.hidden = false;
    if (big) {
      finaleSound();
      speak("すごーい！ だいせいこう！ みんな おどってるよ！");
    }
    confettiBurst(80);
    later(function () { confettiBurst(60); }, 900);
    /* 約4秒見せたら自動で次のマップへ（メニューには戻さない） */
    later(restartFromFinale, 4200);
  }
  function nextAfterFinale() {
    if (stars >= GOAL) { stars = 0; renderStars(false); }
    newRound();
  }
  function restartFromFinale() {
    if (phase !== "finale" || window.__asobi.screen !== "seek") return;
    nextAfterFinale();
  }
  function resetFinale() {
    finaleOverlay.hidden = true;
    stars = 0;
    renderStars(false);
    phase = "start";
  }

  /* ---------- controls ---------- */
  document.getElementById("w-againBtn").addEventListener("click", function () {
    ensureAudio();
    clearTimers();
    popNote(5);
    nextAfterFinale();
  });
  function replayPrompt() {
    ensureAudio();
    if (phase === "playing") speak(promptSpeech());
    else popNote(4);
  }
  document.getElementById("w-replayBtn").addEventListener("click", replayPrompt);
  sampleEl.addEventListener("click", replayPrompt);
  var soundBtn = document.getElementById("w-soundBtn");
  soundBtn.addEventListener("click", function () {
    window.__asobi.soundOn = !window.__asobi.soundOn;
    soundBtn.textContent = window.__asobi.soundOn ? "🔔" : "🔕";
    soundBtn.setAttribute("aria-pressed", window.__asobi.soundOn ? "true" : "false");
    if (!window.__asobi.soundOn && "speechSynthesis" in window) speechSynthesis.cancel();
    if (window.__asobi.soundOn) { ensureAudio(); popNote(5); }
  });

  /* 画面の大きさが変わったら、はみ出さないように寄せ直す */
  window.addEventListener("resize", function () {
    if (window.__asobi.screen !== "seek" || !items.length) return;
    measure();
    var b = bounds();
    items.forEach(function (it) {
      sizeItem(it);
      if (it.mode === "wander") {
        it.x = Math.max(b.minX, Math.min(b.maxX, it.x));
        it.y = Math.max(b.minY, Math.min(b.maxY, it.y));
      }
      renderItem(it);
    });
  });

  /* メニューから入る／出る時の入口（シェルから呼ばれる） */
  var enter = function () {
    ensureAudio();
    if (phase !== "finale") newRound();
    startLoop();
  };
  var leave = function () {
    clearTimers();
    stopLoop();
    /* お祝い画面の途中でメニューに戻っても、次に入った時に止まった画面が残らないように */
    if (phase === "finale") resetFinale();
  };

  /* ---------- mis-tap / gesture suppression ---------- */
  document.addEventListener("touchmove", function (e) {
    if (window.__asobi.screen === "seek") e.preventDefault();
  }, { passive: false });

  /* 選択画面（menu/menu.js）に自分を登録する */
  window.Asobi.register({
    id: "seek",
    name: "さがしてあそぼう",
    card: [
      '<svg class="menu-scene" viewBox="0 0 300 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true">',
      '<rect x="-600" y="-600" width="1500" height="1560" fill="#e9f6df"/>',
      '<defs><linearGradient id="wc-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f3a6b"/><stop offset="1" stop-color="#5a4b8a"/></linearGradient></defs>',
      '<rect x="16" y="14" width="268" height="270" rx="24" fill="url(#wc-night)" stroke="#5568a8" stroke-width="5"/>',
      '<text x="50" y="52" font-size="22" text-anchor="middle">⭐</text>',
      '<text x="150" y="46" font-size="16" text-anchor="middle">⭐</text>',
      '<text x="250" y="54" font-size="24" text-anchor="middle">🌙</text>',
      '<text x="44" y="262" font-size="28" text-anchor="middle">🌲</text>',
      '<text x="254" y="252" font-size="30" text-anchor="middle">🌲</text>',
      '<text x="256" y="150" font-size="26" text-anchor="middle">🪨</text>',
      '<text class="wc-walk1" x="90" y="120" font-size="42" text-anchor="middle">🦁</text>',
      '<text class="wc-walk2" x="200" y="110" font-size="38" text-anchor="middle">🐰</text>',
      '<text class="wc-walk3" x="120" y="220" font-size="40" text-anchor="middle">🐼</text>',
      '<text class="wc-walk1 wc-d1" x="210" y="214" font-size="36" text-anchor="middle">🐸</text>',
      '<circle cx="76" cy="320" r="30" fill="#fff" stroke="#ffd75e" stroke-width="6"/>',
      '<text x="76" y="333" font-size="34" text-anchor="middle">🦁</text>',
      '<text class="wc-look" x="132" y="334" font-size="34" text-anchor="middle">🔍</text>',
      '</svg>'
    ].join(""),
    note: 1180,
    enter: enter,
    leave: leave,
    soundButton: "w-soundBtn",
    showSound: function (on) {
      var btn = document.getElementById("w-soundBtn");
      btn.textContent = on ? "🔔" : "🔕";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    }
  });
})();

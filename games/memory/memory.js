/* かーどあわせ。画面（HTML）を置いてから、遊びを動かす */
window.Asobi.mount([
  '<section id="screen-memory" hidden aria-label="かーどあわせ">',
  '<div id="memoryApp">',
  '  <div class="m-header">',
  '    <div id="m-stars" aria-label="クリアの かず"></div>',
  '    <div id="m-headBtns">',
  '      <button class="c-round-btn" id="m-replayBtn" aria-label="もういちど きく">🔊</button>',
  '      <button class="c-round-btn" id="m-soundBtn" aria-label="おと の オンオフ" aria-pressed="true">🔔</button>',
  '    </div>',
  '  </div>',
  '',
  '  <div id="m-boardWrap">',
  '    <div id="m-board">',
  '      <div id="m-themeChip">どうぶつへん</div>',
  '      <div id="m-pairChip">⭐ 0 / 6</div>',
  '      <div id="m-grid"></div>',
  '      <div class="c-overlay" id="m-finaleOverlay" hidden>',
  '        <div id="m-trophy" hidden>🏆</div>',
  '        <div id="m-finaleTitle">やったー！<br>ぜんぶ そろったよ！</div>',
  '        <div id="m-friends"></div>',
  '        <button class="c-big-btn" id="m-againBtn">もういっかい あそぶ</button>',
  '      </div>',
  '    </div>',
  '  </div>',
  '',
  '  <div id="m-promptBar">',
  '    <div id="m-prompt" role="status" aria-live="polite">カードを めくってね</div>',
  '  </div>',
  '</div>',
  '</section>'
].join("\n"));

(function(){
  "use strict";

  /* ---------- かーどあわせ（神経衰弱） ----------
     6組12枚（2〜4歳がひとりでそろえきれる数）。テーマ編は1周ごとにランダム。
     めくったら名前を読み上げ、当たったら褒め言葉、違ったら責めないコメント。
     全部そろったら全員勢揃いでピョンピョン、約4秒後に次のテーマへ。
     5回クリアで大成功（他ゲームと同じ流れ） */
  var GOAL = 5, PAIRS = 6;

  var SHAPE_SVG = {
    triangle: '<path d="M50 10 L94 88 L6 88 Z" fill="FILL"/>',
    circle:   '<circle cx="50" cy="50" r="42" fill="FILL"/>',
    square:   '<rect x="12" y="12" width="76" height="76" rx="12" fill="FILL"/>',
    star:     '<path d="M50 4 L62 38 L98 38 L69 59 L80 94 L50 72 L20 94 L31 59 L2 38 L38 38 Z" fill="FILL"/>',
    heart:    '<path d="M50 90 C18 64 6 46 6 30 C6 15 17 6 30 6 C40 6 48 12 50 21 C52 12 60 6 70 6 C83 6 94 15 94 30 C94 46 82 64 50 90 Z" fill="FILL"/>',
    diamond:  '<path d="M50 4 L92 50 L50 96 L8 50 Z" fill="FILL"/>',
    moon:     '<path fill-rule="evenodd" d="M50 6 a44 44 0 1 0 0 88 a44 44 0 1 0 0-88 Z M68 14 a36 36 0 1 0 0 72 a36 36 0 1 0 0-72 Z" fill="FILL"/>',
    cross:    '<path d="M37 8 h26 v29 h29 v26 h-29 v29 h-26 v-29 h-29 v-26 h29 Z" fill="FILL"/>',
    oval:     '<ellipse cx="50" cy="50" rx="46" ry="31" fill="FILL"/>',
    pentagon: '<path d="M50 5 L95 38 L78 92 L22 92 L5 38 Z" fill="FILL"/>',
    hexagon:  '<path d="M28 8 L72 8 L96 50 L72 92 L28 92 L4 50 Z" fill="FILL"/>'
  };
  /* 絵文字がない家電は簡単な絵で描く */
  var APPLIANCE_SVG = {
    fridge: '<rect x="24" y="6" width="52" height="88" rx="9" fill="#bfe8ff" stroke="#5c8ab8" stroke-width="5"/>' +
            '<line x1="24" y1="38" x2="76" y2="38" stroke="#5c8ab8" stroke-width="5"/>' +
            '<line x1="66" y1="16" x2="66" y2="30" stroke="#5c8ab8" stroke-width="6" stroke-linecap="round"/>' +
            '<line x1="66" y1="48" x2="66" y2="68" stroke="#5c8ab8" stroke-width="6" stroke-linecap="round"/>',
    microwave: '<rect x="6" y="20" width="88" height="60" rx="10" fill="#e8ecf2" stroke="#7a8a9c" stroke-width="5"/>' +
            '<rect x="16" y="31" width="48" height="38" rx="6" fill="#5b4a8a"/>' +
            '<circle cx="80" cy="40" r="6" fill="#ff8a5c"/><circle cx="80" cy="60" r="6" fill="#45aaf2"/>',
    washer: '<rect x="18" y="8" width="64" height="84" rx="10" fill="#e8f6ff" stroke="#5c8ab8" stroke-width="5"/>' +
            '<circle cx="50" cy="56" r="24" fill="#bfe8ff" stroke="#5c8ab8" stroke-width="5"/>' +
            '<path d="M32 60 Q41 50 50 60 Q59 70 68 60" fill="none" stroke="#45aaf2" stroke-width="5" stroke-linecap="round"/>' +
            '<circle cx="32" cy="20" r="4" fill="#ff8a5c"/><circle cx="68" cy="20" r="4" fill="#7ed957"/>'
  };

  function faceItems(list) {
    return list.map(function (a) { return { face: a[0], name: a[1] }; });
  }
  function shapeItem(key, name, color) {
    return { shape: key, name: name, color: color };
  }
  function textItems(list, colors) {
    return list.map(function (t, i) {
      return { text: t, name: t, color: colors[i % colors.length] };
    });
  }

  var THEMES = [
    { label: "どうぶつへん", border: "#7cb342", back: "#8fd14f", back2: "#5da83a",
      bgs: ["linear-gradient(#dff6ff 0 30%, #cdeeb0 30% 100%)",
            "linear-gradient(#fff3d6 0 32%, #b8e986 32% 100%)"],
      items: faceItems([
        ["🐶", "いぬ"], ["🐱", "ねこ"], ["🐭", "ねずみ"], ["🐹", "ハムスター"],
        ["🐮", "うし"], ["🐴", "うま"], ["🐑", "ひつじ"], ["🦌", "しか"],
        ["🐔", "にわとり"], ["🦆", "あひる"], ["🦉", "ふくろう"], ["🦓", "しまうま"],
        ["🦛", "カバ"]
      ]) },
    { label: "ずけいへん", border: "#8e6cc8", back: "#a678e8", back2: "#7c5cbf",
      bgs: ["linear-gradient(#e3f6ff, #ffe3f1)", "linear-gradient(#fff3d6, #dff3ff)"],
      items: [
        shapeItem("triangle", "さんかく", "#ff5d73"),
        shapeItem("circle", "まる", "#45aaf2"),
        shapeItem("square", "しかく", "#7ed957"),
        shapeItem("star", "ほし", "#ffb703"),
        shapeItem("heart", "ハート", "#e15fbd"),
        shapeItem("diamond", "ダイヤ", "#2ec4b6"),
        shapeItem("moon", "つき", "#f2a03d"),
        shapeItem("cross", "じゅうじ", "#7c5cbf"),
        shapeItem("oval", "だえん", "#ff9f43"),
        shapeItem("pentagon", "ごかくけい", "#3d9db8"),
        shapeItem("hexagon", "ろっかくけい", "#e2543e")
      ] },
    { label: "えがおへん", border: "#f2a03d", back: "#ffb703", back2: "#f28c13",
      bgs: ["linear-gradient(#fff3d6, #ffe3f1)", "linear-gradient(#ffe9b8, #dff3ff)"],
      items: faceItems([
        ["😀", "にこにこ"], ["😄", "わらい"], ["😁", "にっこり"], ["😊", "ほほえみ"],
        ["😍", "ハートのめ"], ["😘", "ちゅー"], ["🤩", "きらきら"], ["😴", "ねむい"],
        ["😮", "びっくり"], ["🤔", "かんがえちゅう"], ["😋", "おいしい"], ["🥳", "パーティー"]
      ]) },
    { label: "おばけへん", border: "#5468a8", back: "#7c8ce8", back2: "#5468a8",
      bgs: ["linear-gradient(#dfe6ff, #f3e8ff)", "linear-gradient(#e3f6ff, #ffe3f1)"],
      items: faceItems([
        ["👻", "おばけ"], ["🎃", "かぼちゃおばけ"], ["🦇", "こうもり"], ["🕷️", "くも"],
        ["🧙", "まほうつかい"], ["🧚", "ようせい"], ["🧛", "きゅうけつき"],
        ["👽", "うちゅうじん"], ["🤖", "ロボット"], ["🐲", "ドラゴン"],
        ["🦄", "ユニコーン"], ["🧜", "にんぎょひめ"]
      ]) },
    { label: "こっきへん", border: "#3d9db8", back: "#45aaf2", back2: "#2e86c8",
      bgs: ["linear-gradient(#dff3ff, #fff3d6)", "linear-gradient(#ffe3f1, #dff3ff)"],
      items: faceItems([
        ["🇯🇵", "にほん"], ["🇺🇸", "アメリカ"], ["🇫🇷", "フランス"], ["🇬🇧", "イギリス"],
        ["🇩🇪", "ドイツ"], ["🇮🇹", "イタリア"], ["🇪🇸", "スペイン"], ["🇧🇷", "ブラジル"],
        ["🇰🇷", "かんこく"], ["🇨🇳", "ちゅうごく"], ["🇮🇳", "インド"], ["🇦🇺", "オーストラリア"]
      ]) },
    { label: "ひらがなへん", border: "#e15fbd", back: "#f78fd0", back2: "#e15fbd",
      bgs: ["linear-gradient(#ffe3f1, #fff3d6)", "linear-gradient(#dff3ff, #ffe3f1)"],
      items: textItems(
        ["あ", "い", "う", "え", "お", "か", "き", "く", "け", "こ", "さ", "し", "す", "せ", "そ"],
        ["#e2543e", "#f28c13", "#3d9db8", "#5da83a", "#7c5cbf", "#e15fbd"]
      ) },
    { label: "かでんへん", border: "#5c8ab8", back: "#7ec8e3", back2: "#4a9ec4",
      bgs: ["linear-gradient(#e3f6ff, #fff3d6)", "linear-gradient(#fff3d6, #e3f6ff)"],
      items: [
        { svg: "microwave", name: "でんしレンジ" },
        { svg: "fridge", name: "れいぞうこ" },
        { svg: "washer", name: "せんたくき" }
      ].concat(faceItems([
        ["📺", "テレビ"], ["📻", "ラジオ"], ["📞", "でんわ"], ["📷", "カメラ"],
        ["💻", "パソコン"], ["🎧", "ヘッドホン"], ["⏰", "とけい"], ["💡", "でんき"],
        ["🪭", "せんぷうき"], ["🧹", "そうじき"]
      ])) },
    { label: "のりものへん", border: "#e2543e", back: "#ff8a5c", back2: "#e2543e",
      bgs: ["linear-gradient(#dff3ff 0 55%, #d8e2ec 55% 100%)",
            "linear-gradient(#ffe9b8 0 55%, #d8e2ec 55% 100%)"],
      items: faceItems([
        ["🚒", "しょうぼうしゃ"], ["🚑", "きゅうきゅうしゃ"], ["🚓", "パトカー"],
        ["🚕", "タクシー"], ["🚌", "バス"], ["🚚", "トラック"], ["🚜", "トラクター"],
        ["🛵", "スクーター"], ["🚲", "じてんしゃ"], ["✈️", "ひこうき"],
        ["🚁", "ヘリコプター"], ["🚢", "ふね"], ["🚂", "きしゃ"]
      ]) }
  ];

  var PRAISE = [
    "やったー！ そろったよ！",
    "すごい！ ぴったり！",
    "わーい！ みつけたね！",
    "すばらしい！ おなじだね！",
    "できたね！ やった やった！"
  ];
  var MISS = [
    "あれれ、ちがったね",
    "おしい！ もういちど",
    "ちがったけど、だいじょうぶ",
    "どこかな、どこかな",
    "もうすこしだよ"
  ];

  /* ---------- state ---------- */
  var phase = "start";            /* start | playing | celebrating | finale */
  var stars = 0, matchedPairs = 0;
  var lastTheme = -1, theme = THEMES[0], chosen = [];
  var firstCard = null, locked = false;
  var lastPraise = -1, lastMiss = -1, lastCelebrate = -1;
  var lastPromptSpeech = "カードを めくってね";
  var timers = [];
  var reducedMotion = false;
  try { reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  /* ---------- dom ---------- */
  var boardEl = document.getElementById("m-board");
  var gridEl = document.getElementById("m-grid");
  var starsEl = document.getElementById("m-stars");
  var chipEl = document.getElementById("m-themeChip");
  var pairChipEl = document.getElementById("m-pairChip");
  var promptEl = document.getElementById("m-prompt");
  var finaleOverlay = document.getElementById("m-finaleOverlay");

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
  function setPrompt(text, cheer, speech) {
    promptEl.textContent = text;
    /* 連続で当たっても喜びポップが毎回再生されるよう付け直す */
    promptEl.className = "";
    if (cheer) { void promptEl.offsetWidth; promptEl.className = "m-cheer"; }
    lastPromptSpeech = speech || text;
  }
  function renderStars(popLast) {
    var html = "";
    for (var i = 0; i < GOAL; i++) {
      var cls = "m-star" + (i < stars ? " m-on" : "") + (popLast && i === stars - 1 ? " m-pop" : "");
      html += '<span class="' + cls + '">⭐</span>';
    }
    starsEl.innerHTML = html;
  }
  renderStars(false);
  function renderPairs() {
    pairChipEl.textContent = "⭐ " + matchedPairs + " / " + PAIRS;
  }

  /* ---------- sound (WebAudio) ---------- */
  var audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }
  function tone(freq, startIn, dur, type, vol, glideTo) {
    if (!window.__asobi.soundOn || !audioCtx || window.__asobi.screen !== "memory") return;
    var t0 = audioCtx.currentTime + startIn;
    var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur * 0.85);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  var SCALE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319];
  function flipSound() { tone(880, 0, 0.16, "sine", 0.1); tone(1175, 0.07, 0.18, "sine", 0.09); }
  function popNote(n) { tone(SCALE[Math.min(n, SCALE.length) - 1], 0, 0.3, "triangle", 0.2); }
  function missSound() { tone(392, 0, 0.22, "sine", 0.09); tone(330, 0.16, 0.3, "sine", 0.09); }
  function correctSound() {
    [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.11, 0.34, "triangle", 0.18); });
    tone(1319, 0.46, 0.5, "triangle", 0.16);
  }
  /* キラキラ音（高い音を小さく散らす） */
  function sparkleSound(startIn, shift) {
    [2093, 2637, 3136].forEach(function (f, i) {
      tone(f * (shift || 1), (startIn || 0) + i * 0.09, 0.32, "sine", 0.05);
    });
  }
  /* ペアがそろった時のファンファーレ。視覚パターンと揃えた3種を回し、
     そろうたびに少しずつ音程が上がってワクワクが積み上がる。
     約0.9秒で収まり、読み上げはその後に重なる */
  var FANFARES = [
    [523, 659, 784, 1047, 1319],
    [784, 659, 784, 1047, 1319],
    [659, 784, 880, 1047, 1175, 1319]
  ];
  function matchFanfare(pattern) {
    var shift = Math.pow(2, Math.min(matchedPairs - 1, 9) / 24);
    var notes = FANFARES[pattern % FANFARES.length];
    var step = notes.length > 5 ? 0.075 : 0.09;
    /* ぴょんっと跳ねる出だし */
    tone(620 * shift, 0, 0.18, "sine", 0.1, 1240 * shift);
    notes.forEach(function (f, i) {
      tone(f * shift, 0.04 + i * step, 0.36, "triangle", 0.16);
      tone(f * 2 * shift, 0.04 + i * step, 0.2, "sine", 0.045);
    });
    var chordAt = 0.04 + notes.length * step + 0.02;
    [1047, 1319, 1568].forEach(function (f) {
      tone(f * shift, chordAt, 0.55, "triangle", 0.1);
    });
    tone(262 * shift, chordAt, 0.5, "sine", 0.12);
    sparkleSound(chordAt + 0.05, shift);
  }
  /* 全クリア時は一段大きく、2波のファンファーレ */
  function clearFanfare() {
    tone(523, 0, 0.22, "sine", 0.1, 1047);
    [523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) {
      tone(f, 0.05 + i * 0.1, 0.42, "triangle", 0.17);
      tone(f * 2, 0.05 + i * 0.1, 0.22, "sine", 0.045);
    });
    [1047, 1319, 1568, 2093].forEach(function (f) {
      tone(f, 0.72, 0.8, "triangle", 0.11);
    });
    tone(262, 0.72, 0.8, "sine", 0.13);
    tone(392, 0.72, 0.8, "sine", 0.09);
    sparkleSound(0.78, 1);
    sparkleSound(1.05, 1.12);
  }
  function finaleSound() {
    [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach(function (f, i) {
      tone(f, i * 0.16, 0.42, "triangle", 0.18);
    });
    sparkleSound(1.3, 1);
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
  function speak(text, delayMs) {
    if (!window.__asobi.soundOn || window.__asobi.screen !== "memory" || !("speechSynthesis" in window)) return;
    var seq = ++speakSeq;
    speechSynthesis.cancel();
    setTimeout(function () {
      if (seq !== speakSeq || !window.__asobi.soundOn || window.__asobi.screen !== "memory") return;
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ja-JP";
      if (jaVoice) u.voice = jaVoice;
      u.rate = 0.95; u.pitch = 1.15;
      speechSynthesis.speak(u);
    }, delayMs == null ? 90 : delayMs);
  }

  /* ---------- face rendering ---------- */
  function faceHTML(data) {
    if (data.shape) {
      return '<svg viewBox="0 0 100 100" aria-hidden="true">' +
             SHAPE_SVG[data.shape].replace("FILL", data.color) + "</svg>";
    }
    if (data.svg) {
      return '<svg viewBox="0 0 100 100" aria-hidden="true">' + APPLIANCE_SVG[data.svg] + "</svg>";
    }
    if (data.text) {
      return '<span class="m-text" style="--mcolor:' + data.color + '">' + data.text + "</span>";
    }
    return data.face;
  }

  /* ---------- round setup ---------- */
  function newRound() {
    clearTimers();
    phase = "playing";
    matchedPairs = 0;
    firstCard = null;
    locked = false;
    finaleOverlay.hidden = true;

    lastTheme = pickOther(THEMES.length, lastTheme);
    theme = THEMES[lastTheme];
    boardEl.style.background = theme.bgs[randInt(0, theme.bgs.length - 1)];
    boardEl.style.borderColor = theme.border;
    boardEl.style.setProperty("--mback", theme.back);
    boardEl.style.setProperty("--mback2", theme.back2);
    chipEl.textContent = theme.label;
    renderPairs();
    Array.prototype.slice.call(
      boardEl.querySelectorAll(".m-burst,.c-confetti,.m-yatta")
    ).forEach(function (el) { el.remove(); });

    chosen = shuffled(theme.items).slice(0, PAIRS);
    var deck = shuffled(chosen.concat(chosen));
    gridEl.innerHTML = "";
    deck.forEach(function (data, i) {
      var el = document.createElement("button");
      el.type = "button";
      el.className = "m-card";
      el.setAttribute("aria-label", "カード");
      el.innerHTML =
        '<span class="m-inner">' +
          '<span class="m-back" aria-hidden="true">⭐</span>' +
          '<span class="m-face">' + faceHTML(data) +
            '<span class="m-star-badge" aria-hidden="true">⭐</span>' +
          "</span>" +
        "</span>";
      gridEl.appendChild(el);
      var card = { data: data, el: el, open: false, matched: false };
      el.addEventListener("click", function () { tapCard(card); });
      if (!reducedMotion) {
        el.animate(
          [{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "scale(1)" }],
          { duration: 380, delay: i * 45, easing: "ease-out", fill: "backwards" }
        );
      }
    });

    setPrompt("カードを めくってね", false,
              theme.label + "！ カードを めくって、おなじのを さがしてね");
    later(function () { speak(lastPromptSpeech); }, 450);
  }

  /* ---------- effects ---------- */
  function burst(card, faces, count) {
    if (reducedMotion) return;
    var cx = card.el.offsetLeft + card.el.offsetWidth / 2;
    var cy = card.el.offsetTop + card.el.offsetHeight / 2;
    var size = Math.max(22, card.el.offsetWidth * 0.42);
    for (var i = 0; i < count; i++) {
      var p = document.createElement("span");
      p.className = "m-burst";
      p.textContent = faces[i % faces.length];
      p.style.left = cx + "px";
      p.style.top = cy + "px";
      p.style.fontSize = Math.round(size) + "px";
      boardEl.appendChild(p);
      var ang = (i / count) * Math.PI * 2 + Math.random() * 0.6;
      var dist = card.el.offsetWidth * (0.85 + Math.random() * 0.65);
      var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist;
      /* ぱっと飛び出して、弧を描いて落ちる */
      var anim = p.animate(
        [
          { transform: "translate(-50%,-50%) scale(.5)", opacity: 1, offset: 0 },
          { transform: "translate(" + (dx * 0.72 - size * 0.5) + "px," +
                         (dy * 0.72 - dist * 0.55 - size * 0.5) + "px) scale(1.25) rotate(" +
                         randInt(-50, 50) + "deg)", opacity: 1, offset: 0.55 },
          { transform: "translate(" + (dx - size * 0.5) + "px," +
                         (dy + dist * 0.4 - size * 0.5) + "px) scale(.9) rotate(" +
                         randInt(-110, 110) + "deg)", opacity: 0, offset: 1 }
        ],
        { duration: randInt(900, 1300), easing: "ease-out" }
      );
      (function (p, anim) { anim.onfinish = function () { p.remove(); }; })(p, anim);
    }
  }
  /* ペアがそろった時の大喜び。3パターンを回し、約1.2秒で収まる。
     locked はかけないので、演出中も次のカードをすぐめくれる */
  var YATTA_WORDS = ["やったー！", "すごーい！", "わーい！", "ぴったり！"];
  var BURST_FACES = [
    ["⭐", "💕", "✨", "🎉"],
    ["🌈", "⭐", "🎊", "💖"],
    ["✨", "🌟", "💕", "🎉"]
  ];
  function celebratePair(first, card) {
    lastCelebrate = pickOther(3, lastCelebrate);
    var pattern = lastCelebrate;
    matchFanfare(pattern);
    if (reducedMotion) return;
    var cls = "m-celebrate-" + "abc".charAt(pattern);
    [first, card].forEach(function (c, i) {
      c.el.classList.add("m-celebrating", cls);
      var inner = c.el.querySelector(".m-inner");
      if (inner) inner.style.animationDelay = (i * 0.09) + "s";
      ["m-ring", "m-ring m-ring2"].forEach(function (rc) {
        var ring = document.createElement("span");
        ring.className = rc;
        ring.setAttribute("aria-hidden", "true");
        c.el.appendChild(ring);
      });
      burst(c, BURST_FACES[pattern], 11);
    });
    /* 盤面と数チップも一緒に喜ぶ */
    boardEl.classList.remove("m-board-celebrate");
    pairChipEl.classList.remove("m-chip-pop");
    void boardEl.offsetWidth;
    boardEl.classList.add("m-board-celebrate");
    pairChipEl.classList.add("m-chip-pop");
    /* 2枚の真ん中に喜びの言葉が大きく出る */
    var word = document.createElement("span");
    word.className = "m-yatta";
    word.textContent = YATTA_WORDS[randInt(0, YATTA_WORDS.length - 1)];
    word.setAttribute("aria-hidden", "true");
    var midX = (first.el.offsetLeft + card.el.offsetLeft +
      first.el.offsetWidth) / 2;
    /* 端のペアでも言葉が切れないよう盤面内に寄せる */
    midX = Math.max(boardEl.clientWidth * 0.27,
                    Math.min(boardEl.clientWidth * 0.73, midX));
    word.style.left = midX + "px";
    word.style.top = ((first.el.offsetTop + card.el.offsetTop +
      first.el.offsetHeight) / 2) + "px";
    boardEl.appendChild(word);
    setTimeout(function () {
      [first, card].forEach(function (c) {
        c.el.classList.remove("m-celebrating", cls);
        var inner = c.el.querySelector(".m-inner");
        if (inner) inner.style.animationDelay = "";
        Array.prototype.slice.call(c.el.querySelectorAll(".m-ring"))
          .forEach(function (r) { r.remove(); });
      });
      boardEl.classList.remove("m-board-celebrate");
      pairChipEl.classList.remove("m-chip-pop");
      word.remove();
    }, 1350);
  }

  function confettiBurst(count) {
    if (reducedMotion) return;
    var colors = ["#ff5d73", "#ffd75e", "#7ed957", "#45aaf2", "#e15fbd", "#ff9f43"];
    var boardH = boardEl.clientHeight;
    for (var i = 0; i < count; i++) {
      var p = document.createElement("div");
      p.className = "c-confetti";
      var w = randInt(7, 13) * window.Asobi.u();
      p.style.width = w + "px";
      p.style.height = Math.round(w * 0.55) + "px";
      p.style.left = Math.random() * 96 + "%";
      p.style.background = colors[randInt(0, colors.length - 1)];
      boardEl.appendChild(p);
      var drift = randInt(-70, 70);
      var anim = p.animate(
        [
          { transform: "translate(0,-24px) rotate(0deg)", opacity: 1 },
          { transform: "translate(" + drift + "px," + (boardH + 40) + "px) rotate(" +
                       randInt(360, 900) + "deg)", opacity: 0.9 }
        ],
        { duration: randInt(1600, 2600), delay: randInt(0, 450),
          easing: "cubic-bezier(.2,.7,.4,1)", fill: "backwards" }
      );
      (function (p, anim) { anim.onfinish = function () { p.remove(); }; })(p, anim);
    }
  }

  /* ---------- tap handling ---------- */
  function tapCard(card) {
    if (phase !== "playing" || locked || card.open || card.matched) return;
    ensureAudio();
    card.open = true;
    card.el.classList.add("m-open");
    card.el.setAttribute("aria-label", card.data.name);
    flipSound();

    if (!firstCard) {
      firstCard = card;
      setPrompt(card.data.name + "！ もういちまい めくってね", false,
                card.data.name + "！");
      speak(card.data.name + "！");
      return;
    }

    var first = firstCard;
    firstCard = null;
    if (first.data === card.data) {
      /* 当たり: 開いたまま星印 */
      first.matched = card.matched = true;
      first.el.classList.add("m-matched");
      card.el.classList.add("m-matched");
      matchedPairs++;
      renderPairs();
      /* 神経衰弱は大変なので、当たったら大喜び。入力は止めない */
      celebratePair(first, card);
      lastPraise = pickOther(PRAISE.length, lastPraise);
      var praise = PRAISE[lastPraise];
      if (matchedPairs >= PAIRS) { onClear(card); return; }
      setPrompt(praise, true, card.data.name + "！ " + praise);
      /* ファンファーレを先に聞かせてから読み上げる */
      speak(card.data.name + "！ " + praise, 430);
    } else {
      /* 違い: 少し見せて裏に戻る。責めないコメント */
      locked = true;
      missSound();
      lastMiss = pickOther(MISS.length, lastMiss);
      var miss = MISS[lastMiss];
      setPrompt(miss, false, card.data.name + "！ " + miss);
      speak(card.data.name + "！ " + miss);
      later(function () {
        first.open = card.open = false;
        first.el.classList.remove("m-open");
        card.el.classList.remove("m-open");
        first.el.setAttribute("aria-label", "カード");
        card.el.setAttribute("aria-label", "カード");
        locked = false;
        if (phase === "playing") {
          setPrompt("つぎは どれかな？", false, "つぎは どれかな？");
        }
      }, reducedMotion ? 700 : 1200);
    }
  }

  function onClear(card) {
    phase = "celebrating";
    stars++;
    renderStars(true);
    setPrompt("やったー！ ぜんぶ そろったよ！🎉", true,
              card.data.name + "！ やったー！ ぜんぶ そろったよ！");
    /* 最後のペアのファンファーレに続けて、一段大きな2波目 */
    later(clearFanfare, 620);
    speak(lastPromptSpeech, 780);
    confettiBurst(90);
    later(function () { confettiBurst(60); }, 650);
    later(showFinale, 1750);
  }

  /* ---------- finale: 全員勢揃いでピョンピョン ---------- */
  function showFinale() {
    phase = "finale";
    var big = stars >= GOAL;
    document.getElementById("m-trophy").hidden = !big;
    document.getElementById("m-finaleTitle").innerHTML =
      big ? "すごーい！<br>だいせいこう！" : "やったー！<br>ぜんぶ そろったよ！";
    var friends = document.getElementById("m-friends");
    friends.innerHTML = "";
    chosen.forEach(function (data, i) {
      var f = document.createElement("div");
      f.className = "m-friend";
      f.innerHTML = '<span class="m-fface" style="animation-delay:' + (i * 0.11) + 's">' +
                    faceHTML(data) + '</span>' +
                    '<span class="m-flabel">' + data.name + "</span>";
      friends.appendChild(f);
    });
    finaleOverlay.hidden = false;
    if (big) {
      finaleSound();
      speak("すごーい！ だいせいこう！ みんな よろこんでるよ！");
    } else {
      sparkleSound(0, 1);
      sparkleSound(0.35, 1.12);
    }
    confettiBurst(100);
    later(function () { confettiBurst(70); }, 800);
    later(function () { confettiBurst(50); }, 1700);
    /* 約4秒見せたら自動で次のテーマへ（メニューには戻さない） */
    later(restartFromFinale, 4200);
  }
  function nextAfterFinale() {
    if (stars >= GOAL) { stars = 0; renderStars(false); }
    newRound();
  }
  function restartFromFinale() {
    if (phase !== "finale" || window.__asobi.screen !== "memory") return;
    nextAfterFinale();
  }
  function resetFinale() {
    finaleOverlay.hidden = true;
    stars = 0;
    renderStars(false);
    phase = "start";
  }

  /* ---------- controls ---------- */
  document.getElementById("m-againBtn").addEventListener("click", function () {
    ensureAudio();
    clearTimers();
    popNote(5);
    nextAfterFinale();
  });
  function replayPrompt() {
    ensureAudio();
    speak(lastPromptSpeech);
  }
  document.getElementById("m-replayBtn").addEventListener("click", replayPrompt);
  var soundBtn = document.getElementById("m-soundBtn");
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
    /* お祝い画面の途中でメニューに戻っても、次に入った時に止まった画面が残らないように */
    if (phase === "finale") resetFinale();
  };

  /* ---------- mis-tap / gesture suppression ---------- */
  document.addEventListener("touchmove", function (e) {
    if (window.__asobi.screen === "memory") e.preventDefault();
  }, { passive: false });

  /* 選択画面（menu/menu.js）に自分を登録する */
  window.Asobi.register({
    id: "memory",
    name: "かーどあわせ",
    card: [
      '<svg class="menu-scene" viewBox="0 0 300 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true">',
      '<rect x="-600" y="-600" width="1500" height="1560" fill="#f3e8ff"/>',
      '<rect x="14" y="14" width="272" height="318" rx="24" fill="#fff" stroke="#d6b8f5" stroke-width="5"/>',
      '<g><rect x="30" y="30" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="44" cy="44" r="5" fill="#ffc2e0"/><circle cx="72" cy="82" r="5" fill="#ffc2e0"/><text x="57" y="72" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="92" y="30" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="106" cy="44" r="5" fill="#ffc2e0"/><circle cx="134" cy="82" r="5" fill="#ffc2e0"/><text x="119" y="72" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="154" y="30" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="168" cy="44" r="5" fill="#ffc2e0"/><circle cx="196" cy="82" r="5" fill="#ffc2e0"/><text x="181" y="72" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="216" y="30" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="230" cy="44" r="5" fill="#ffc2e0"/><circle cx="258" cy="82" r="5" fill="#ffc2e0"/><text x="243" y="72" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="30" y="104" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="44" cy="118" r="5" fill="#ffc2e0"/><circle cx="72" cy="156" r="5" fill="#ffc2e0"/><text x="57" y="146" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g class="mc-back"><rect x="92" y="104" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="106" cy="118" r="5" fill="#ffc2e0"/><circle cx="134" cy="156" r="5" fill="#ffc2e0"/><text x="119" y="146" font-size="26" text-anchor="middle">⭐</text></g><g class="mc-front"><rect x="92" y="104" width="54" height="64" rx="10" fill="#fffaf0" stroke="#ff8fc7" stroke-width="3"/><text x="119" y="148" font-size="32" text-anchor="middle">🐶</text></g>',
      '<g><rect x="154" y="104" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="168" cy="118" r="5" fill="#ffc2e0"/><circle cx="196" cy="156" r="5" fill="#ffc2e0"/><text x="181" y="146" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="216" y="104" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="230" cy="118" r="5" fill="#ffc2e0"/><circle cx="258" cy="156" r="5" fill="#ffc2e0"/><text x="243" y="146" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="30" y="178" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="44" cy="192" r="5" fill="#ffc2e0"/><circle cx="72" cy="230" r="5" fill="#ffc2e0"/><text x="57" y="220" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="92" y="178" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="106" cy="192" r="5" fill="#ffc2e0"/><circle cx="134" cy="230" r="5" fill="#ffc2e0"/><text x="119" y="220" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g class="mc-back mc-d1"><rect x="154" y="178" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="168" cy="192" r="5" fill="#ffc2e0"/><circle cx="196" cy="230" r="5" fill="#ffc2e0"/><text x="181" y="220" font-size="26" text-anchor="middle">⭐</text></g><g class="mc-front mc-d1"><rect x="154" y="178" width="54" height="64" rx="10" fill="#fffaf0" stroke="#ff8fc7" stroke-width="3"/><text x="181" y="222" font-size="32" text-anchor="middle">🐶</text></g>',
      '<g><rect x="216" y="178" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="230" cy="192" r="5" fill="#ffc2e0"/><circle cx="258" cy="230" r="5" fill="#ffc2e0"/><text x="243" y="220" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="30" y="252" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="44" cy="266" r="5" fill="#ffc2e0"/><circle cx="72" cy="304" r="5" fill="#ffc2e0"/><text x="57" y="294" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="92" y="252" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="106" cy="266" r="5" fill="#ffc2e0"/><circle cx="134" cy="304" r="5" fill="#ffc2e0"/><text x="119" y="294" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="154" y="252" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="168" cy="266" r="5" fill="#ffc2e0"/><circle cx="196" cy="304" r="5" fill="#ffc2e0"/><text x="181" y="294" font-size="26" text-anchor="middle">⭐</text></g>',
      '<g><rect x="216" y="252" width="54" height="64" rx="10" fill="#ff8fc7"/><circle cx="230" cy="266" r="5" fill="#ffc2e0"/><circle cx="258" cy="304" r="5" fill="#ffc2e0"/><text x="243" y="294" font-size="26" text-anchor="middle">⭐</text></g>',
      '<text class="mc-yay" x="212" y="140" font-size="30" text-anchor="middle">✨</text>',
      '</svg>'
    ].join(""),
    note: 1320,
    enter: enter,
    leave: leave,
    soundButton: "m-soundBtn",
    showSound: function (on) {
      var btn = document.getElementById("m-soundBtn");
      btn.textContent = on ? "🔔" : "🔕";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    }
  });
})();

/* かぞえてあそぼう。画面（HTML）を置いてから、遊びを動かす */
window.Asobi.mount([
  '<section id="screen-count" hidden aria-label="かぞえてあそぼう">',
  '<div id="countApp">',
  '  <div class="c-header">',
  '    <div id="c-stars" aria-label="せいかいの かず"></div>',
  '    <div id="c-headBtns">',
  '      <button class="c-round-btn" id="c-replayBtn" aria-label="もういちど きく">🔊</button>',
  '      <button class="c-round-btn" id="c-soundBtn" aria-label="おと の オンオフ" aria-pressed="true">🔔</button>',
  '    </div>',
  '  </div>',
  '',
  '  <div id="c-roomWrap">',
  '    <div id="c-room">',
  '      <svg class="c-bunting" viewBox="0 0 600 34" preserveAspectRatio="none" aria-hidden="true">',
  '        <path d="M0,2 Q300,40 600,2" fill="none" stroke="#c98a4b" stroke-width="3"/>',
  '        <g id="c-flags"></g>',
  '      </svg>',
  '      <div class="c-window"><span class="c-sun">☀️</span><span class="c-cloud">☁️</span></div>',
  '      <div class="c-picture">🌈</div>',
  '      <div class="c-door"></div>',
  '      <div class="c-rug"></div>',
  '      <div id="c-items"></div>',
  '',
  '      <div class="c-overlay" id="c-finaleOverlay" hidden>',
  '        <div id="c-trophy">🏆</div>',
  '        <div id="c-finaleTitle">すごーい！<br>だいせいこう！</div>',
  '        <div id="c-finaleFriends"></div>',
  '        <button class="c-big-btn" id="c-againBtn">もういっかい あそぶ</button>',
  '      </div>',
  '    </div>',
  '  </div>',
  '',
  '  <div id="c-questionBar"><div id="c-question"></div></div>',
  '  <div id="c-numbers"></div>',
  '</div>',
  '</section>'
].join("\n"));

(function () {
  "use strict";

  /* ---------- data ---------- */
  var KINDS = [
    { face: "🐜", name: "ありさん",     unit: "hiki", walk: true },
    { face: "🐰", name: "うさぎさん",   unit: "hiki", walk: true },
    { face: "🐶", name: "いぬさん",     unit: "hiki", walk: true },
    { face: "🐱", name: "ねこさん",     unit: "hiki", walk: true },
    { face: "🐥", name: "ひよこさん",   unit: "hiki", walk: true },
    { face: "🐸", name: "かえるさん",   unit: "hiki", walk: true },
    { face: "🦋", name: "ちょうちょさん", unit: "hiki", walk: true },
    { face: "🐞", name: "てんとうむしさん", unit: "hiki", walk: true },
    { face: "🐢", name: "かめさん",     unit: "hiki", walk: true },
    { face: "🐷", name: "ぶたさん",     unit: "hiki", walk: true },
    { face: "🐠", name: "さかなさん",   unit: "hiki", walk: true },
    { face: "🍎", name: "りんご",       unit: "ko", walk: false },
    { face: "🍌", name: "バナナ",       unit: "ko", walk: false },
    { face: "🍓", name: "いちご",       unit: "ko", walk: false },
    { face: "🍊", name: "みかん",       unit: "ko", walk: false },
    { face: "🍇", name: "ぶどう",       unit: "ko", walk: false },
    { face: "🎈", name: "ふうせん",     unit: "ko", walk: false },
    { face: "🍩", name: "ドーナツ",     unit: "ko", walk: false }
  ];
  var NUM_KANA = ["", "いち", "に", "さん", "よん", "ご", "ろく", "なな", "はち", "きゅう", "じゅう"];
  var COUNTER = {
    hiki: ["", "1ぴき", "2ひき", "3びき", "4ひき", "5ひき", "6ぴき", "7ひき", "8ぴき", "9ひき", "10ぴき"],
    ko:   ["", "1こ", "2こ", "3こ", "4こ", "5こ", "6こ", "7こ", "8こ", "9こ", "10こ"]
  };
  var COUNTER_KANA = {
    hiki: ["", "いっぴき", "にひき", "さんびき", "よんひき", "ごひき", "ろっぴき", "ななひき", "はっぴき", "きゅうひき", "じゅっぴき"],
    ko:   ["", "いっこ", "にこ", "さんこ", "よんこ", "ごこ", "ろっこ", "ななこ", "はっこ", "きゅうこ", "じゅっこ"]
  };
  var NUM_COLORS = ["#ff5d73", "#ff9f43", "#f7b731", "#7ed957", "#2bcbba",
                    "#45aaf2", "#6c5ce7", "#e15fbd", "#fc6c85", "#20bf6b"];
  var WRONG_LINES = [
    "ちがうよ〜 よくかぞえてね",
    "おしい！もういちど かぞえよう",
    "ちがうみたい ゆっくりね"
  ];
  var GOAL = 5;

  /* ---------- state ---------- */
  var phase = "start";            // start | question | celebrating | finale
  var kind = null, answer = 0;
  var stars = 0;
  var history = [];               // {kind, count} for the finale
  var lastKindIdx = -1;
  var wrongCount = 0;
  var countedEls = [];            // items the child tapped to count
  var timers = [];

  /* ---------- dom ---------- */
  var roomEl = document.getElementById("c-room");
  var itemsEl = document.getElementById("c-items");
  var questionEl = document.getElementById("c-question");
  var numbersEl = document.getElementById("c-numbers");
  var starsEl = document.getElementById("c-stars");
  var finaleOverlay = document.getElementById("c-finaleOverlay");

  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  /* bunting flags */
  (function () {
    var g = document.getElementById("c-flags");
    var colors = ["#ff5d73", "#ffd75e", "#7ed957", "#45aaf2", "#e15fbd"];
    var s = "";
    for (var i = 0; i < 12; i++) {
      var x = 14 + i * 50;
      var y = 6 + Math.sin((i + 0.5) / 12 * Math.PI) * 13;
      s += '<polygon points="' + x + ',' + y + ' ' + (x + 26) + ',' + y + ' ' + (x + 13) + ',' + (y + 22) +
           '" fill="' + colors[i % colors.length] + '"/>';
    }
    g.innerHTML = s;
  })();

  /* stars */
  function renderStars(popLast) {
    var html = "";
    for (var i = 0; i < GOAL; i++) {
      var cls = "c-star" + (i < stars ? " c-on" : "") + (popLast && i === stars - 1 ? " c-pop" : "");
      html += '<span class="' + cls + '">⭐</span>';
    }
    starsEl.innerHTML = html;
  }
  renderStars(false);

  /* number buttons 1..10, always in order */
  var numBtns = [];
  for (var n = 1; n <= 10; n++) {
    (function (n) {
      var b = document.createElement("button");
      b.className = "c-num";
      b.textContent = n;
      b.style.background = NUM_COLORS[n - 1];
      b.setAttribute("aria-label", NUM_KANA[n]);
      b.addEventListener("click", function () { tapNumber(n, b); });
      numbersEl.appendChild(b);
      numBtns.push(b);
    })(n);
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
  function tone(freq, startIn, dur, type, vol) {
    if (!window.__asobi.soundOn || !audioCtx || window.__asobi.screen !== "count") return;
    var t0 = audioCtx.currentTime + startIn;
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.16, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  function popSound(step) { tone(520 + (step || 0) * 60, 0, 0.14, "sine", 0.12); }
  function wrongSound() { tone(392, 0, 0.22, "triangle", 0.12); tone(330, 0.16, 0.3, "triangle", 0.12); }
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
    if (!window.__asobi.soundOn || window.__asobi.screen !== "count" || !("speechSynthesis" in window)) return;
    var seq = ++speakSeq;
    speechSynthesis.cancel();
    /* small delay after cancel: some browsers swallow speech spoken immediately */
    setTimeout(function () {
      if (seq !== speakSeq || !window.__asobi.soundOn || window.__asobi.screen !== "count") return;
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ja-JP";
      if (jaVoice) u.voice = jaVoice;
      u.rate = 0.95; u.pitch = 1.15;
      speechSynthesis.speak(u);
    }, 90);
  }

  /* ---------- helpers ---------- */
  function randInt(min, max) { return min + Math.floor(Math.random() * (max - min + 1)); }
  function pickCount() {
    /* 1..10, gently favouring small numbers for a 3-year-old */
    var weights = [3, 3, 3, 2, 2, 2, 1.4, 1.2, 1, 1];
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var r = Math.random() * total;
    for (var i = 0; i < 10; i++) { r -= weights[i]; if (r <= 0) return i + 1; }
    return 10;
  }
  function questionText() {
    return kind.name + "は " + (kind.unit === "hiki" ? "なんびき" : "なんこ") + "かな？";
  }
  function setQuestion(html, cheer) {
    questionEl.innerHTML = html;
    questionEl.className = cheer ? "c-cheer" : "";
  }

  /* ---------- question flow ---------- */
  function newQuestion() {
    clearTimers();
    phase = "question";
    wrongCount = 0;
    countedEls = [];

    var idx;
    do { idx = randInt(0, KINDS.length - 1); } while (idx === lastKindIdx);
    lastKindIdx = idx;
    kind = KINDS[idx];
    answer = pickCount();

    numBtns.forEach(function (b) { b.classList.remove("c-wrong", "c-shake", "c-correctGlow"); });
    numbersEl.classList.remove("c-locked");

    setQuestion('<span class="c-qname">' + kind.name + "</span>は " +
                (kind.unit === "hiki" ? "なんびき" : "なんこ") + "かな？", false);

    /* lay items out in a neat grid so they are easy to count */
    var cols = answer <= 3 ? answer : answer <= 6 ? 3 : answer <= 8 ? 4 : 5;
    var sizes = [150, 128, 112, 100, 92, 84, 76, 70, 64, 60];
    var size = sizes[answer - 1];
    itemsEl.style.gridTemplateColumns = "repeat(" + cols + ", auto)";
    itemsEl.innerHTML = "";

    var roomW = roomEl.clientWidth;
    for (var i = 0; i < answer; i++) {
      (function (i) {
        var el = document.createElement("div");
        el.className = "c-item";
        /* 縦向き固定で横向きを打ち消している時は、縦向き時の高さで測る */
        var localH = window.__localViewportHeight
          ? window.__localViewportHeight() : window.innerHeight;
        el.style.fontSize = "min(" + size + "px, " +
                            Math.round(localH * (answer > 5 ? 0.17 : 0.24)) + "px, " +
                            Math.floor(roomW / cols * 0.72) + "px)";
        el.innerHTML = '<span class="c-face" style="animation-delay:' + (i * 0.22) + 's">' +
                       kind.face + '</span><span class="c-badge"></span>';
        el.addEventListener("click", function () { tapItem(el); });
        itemsEl.appendChild(el);

        /* walk / roll / float in from different places */
        var from = i % 3; /* 0: left, 1: right (door), 2: top */
        var dx = from === 0 ? -roomW * 0.75 : from === 1 ? roomW * 0.75 : 0;
        var dy = from === 2 ? -roomEl.clientHeight * 0.75 : 0;
        var spin = kind.walk ? 0 : (from === 0 ? -540 : 540);
        var frames = kind.walk
          ? [
              { transform: "translate(" + dx + "px," + dy + "px)", opacity: 0 },
              { transform: "translate(" + dx * 0.55 + "px," + (dy * 0.55 - 14) + "px)", opacity: 1, offset: 0.45 },
              { transform: "translate(" + dx * 0.25 + "px," + (dy * 0.25) + "px)", offset: 0.7 },
              { transform: "translate(0,-10px)", offset: 0.88 },
              { transform: "translate(0,0)", opacity: 1 }
            ]
          : [
              { transform: "translate(" + dx + "px," + dy + "px) rotate(" + spin + "deg)", opacity: 0 },
              { transform: "translate(" + dx * 0.4 + "px," + (dy * 0.4 - 18) + "px) rotate(" + spin * 0.4 + "deg)", opacity: 1, offset: 0.6 },
              { transform: "translate(0,-12px) rotate(0deg)", offset: 0.85 },
              { transform: "translate(0,0) rotate(0deg)", opacity: 1 }
            ];
        el.animate(frames, {
          duration: 750, delay: i * 170, easing: "ease-out", fill: "backwards"
        });
        later(function () { popSound(i); }, i * 170 + 620);
      })(i);
    }

    later(function () { speak(questionText()); }, 450);
  }

  /* tap an item: it jumps and counts aloud, badge shows the order */
  function tapItem(el) {
    ensureAudio();
    el.animate(
      [{ transform: "translateY(0) scale(1)" },
       { transform: "translateY(-22%) scale(1.15)", offset: 0.45 },
       { transform: "translateY(0) scale(1)" }],
      { duration: 420, easing: "ease-out" }
    );
    if (phase !== "question") { popSound(2); return; }
    var already = countedEls.indexOf(el);
    if (already === -1) {
      countedEls.push(el);
      el.classList.add("c-counted");
      el.querySelector(".c-badge").textContent = countedEls.length;
      popSound(countedEls.length);
      speak(NUM_KANA[countedEls.length]);
    } else {
      popSound(already + 1);
      speak(NUM_KANA[already + 1]);
    }
  }

  function tapNumber(n, btn) {
    if (phase !== "question") return;
    ensureAudio();
    if (n === answer) { onCorrect(btn); return; }

    /* gentle wrong: no scolding, recount together */
    wrongCount++;
    btn.classList.add("c-wrong", "c-shake");
    wrongSound();
    var line = WRONG_LINES[(wrongCount - 1) % WRONG_LINES.length];
    setQuestion(line, false);
    speak(NUM_KANA[n] + "？ " + line.replace(/〜/g, "。"));
    recountBounce();
    later(function () {
      if (phase === "question") {
        setQuestion('<span class="c-qname">' + kind.name + "</span>は " +
                    (kind.unit === "hiki" ? "なんびき" : "なんこ") + "かな？", false);
      }
    }, 2600);
  }

  /* items bounce one by one so the child can count along */
  function recountBounce() {
    var els = itemsEl.children;
    for (var i = 0; i < els.length; i++) {
      (function (el, i) {
        later(function () {
          if (phase !== "question") return;
          el.animate(
            [{ transform: "translateY(0) scale(1)" },
             { transform: "translateY(-26%) scale(1.22)", offset: 0.45 },
             { transform: "translateY(0) scale(1)" }],
            { duration: 400, easing: "ease-out" }
          );
          popSound(i + 1);
        }, 500 + i * 360);
      })(els[i], i);
    }
  }

  function onCorrect(btn) {
    phase = "celebrating";
    numbersEl.classList.add("c-locked");
    btn.classList.add("c-correctGlow");
    stars++;
    history.push({ kind: kind, count: answer });
    renderStars(true);
    correctSound();
    setQuestion("やったー！ " + COUNTER[kind.unit][answer] + " せいかい！🎉", true);
    speak("やったー！" + COUNTER_KANA[kind.unit][answer] + "、せいかい！" +
          kind.name + "も よろこんでるよ。あててくれて ありがとう！");

    /* everyone jumps with joy */
    var els = itemsEl.children;
    for (var i = 0; i < els.length; i++) {
      els[i].getAnimations().forEach(function (a) { a.cancel(); });
      els[i].animate(
        [{ transform: "translateY(0) rotate(0deg)" },
         { transform: "translateY(-34%) rotate(-9deg)", offset: 0.3 },
         { transform: "translateY(0) rotate(7deg)", offset: 0.55 },
         { transform: "translateY(-22%) rotate(-6deg)", offset: 0.78 },
         { transform: "translateY(0) rotate(0deg)" }],
        { duration: 950, delay: i * 90, iterations: 2, easing: "ease-in-out" }
      );
    }
    confettiBurst(46);

    later(function () {
      if (stars >= GOAL) showFinale();
      else newQuestion();
    }, 3000);
  }

  /* ---------- finale ---------- */
  function showFinale() {
    phase = "finale";
    finaleSound();
    speak("すごーい！ だいせいこう！ みんな あつまって おいわいしてるよ！");
    var wrap = document.getElementById("c-finaleFriends");
    wrap.innerHTML = "";
    history.forEach(function (h, i) {
      var d = document.createElement("div");
      d.className = "c-friend";
      d.innerHTML = '<span class="c-face" style="animation-delay:' + (i * 0.13) + 's">' +
                    h.kind.face + '</span>' +
                    '<span class="c-label">' + COUNTER[h.kind.unit][h.count] + "</span>";
      wrap.appendChild(d);
    });
    finaleOverlay.hidden = false;
    confettiBurst(90);
    later(function () { confettiBurst(70); }, 900);
    later(function () { confettiBurst(70); }, 1800);
    /* 大成功画面で止まって困らないよう、約4秒見せたら自動で
       星・履歴をリセットして新しい問題を出し、そのままもう一回遊べるようにする
       （メニューには戻さない。メニューへは左上のおうちのボタンだけ）。
       「もういっかい あそぶ」を先に押した場合は newQuestion() がタイマーを消す */
    later(restartFromFinale, 4000);
  }

  function resetFinale() {
    finaleOverlay.hidden = true;
    stars = 0;
    history = [];
    renderStars(false);
    phase = "start";
  }

  function restartFromFinale() {
    if (phase !== "finale" || window.__asobi.screen !== "count") return;
    resetFinale();
    newQuestion();
  }

  function confettiBurst(count) {
    var colors = ["#ff5d73", "#ffd75e", "#7ed957", "#45aaf2", "#e15fbd", "#ff9f43"];
    var roomH = roomEl.clientHeight;
    for (var i = 0; i < count; i++) {
      var p = document.createElement("div");
      p.className = "c-confetti";
      var w = randInt(7, 13) * window.Asobi.u();
      p.style.width = w + "px";
      p.style.height = Math.round(w * 0.55) + "px";
      p.style.left = Math.random() * 96 + "%";
      p.style.background = colors[randInt(0, colors.length - 1)];
      roomEl.appendChild(p);
      var drift = randInt(-70, 70);
      var anim = p.animate(
        [
          { transform: "translate(0,-24px) rotate(0deg)", opacity: 1 },
          { transform: "translate(" + drift + "px," + (roomH + 40) + "px) rotate(" +
                       randInt(360, 900) + "deg)", opacity: 0.9 }
        ],
        { duration: randInt(1600, 2600), delay: randInt(0, 450), easing: "cubic-bezier(.2,.7,.4,1)", fill: "backwards" }
      );
      (function (p, anim) { anim.onfinish = function () { p.remove(); }; })(p, anim);
    }
  }

  /* ---------- controls ---------- */
  document.getElementById("c-againBtn").addEventListener("click", function () {
    ensureAudio();
    finaleOverlay.hidden = true;
    stars = 0;
    history = [];
    renderStars(false);
    popSound(4);
    newQuestion();
  });
  document.getElementById("c-replayBtn").addEventListener("click", function () {
    ensureAudio();
    if (phase === "question" && kind) speak(questionText());
    else popSound(3);
  });
  var soundBtn = document.getElementById("c-soundBtn");
  soundBtn.addEventListener("click", function () {
    window.__asobi.soundOn = !window.__asobi.soundOn;
    soundBtn.textContent = window.__asobi.soundOn ? "🔔" : "🔕";
    if (!window.__asobi.soundOn && "speechSynthesis" in window) speechSynthesis.cancel();
    if (window.__asobi.soundOn) { ensureAudio(); popSound(4); }
  });

  /* メニューから入る／出る時の入口（シェルから呼ばれる） */
  var enter = function () {
    ensureAudio();
    if (phase !== "finale") newQuestion();
  };
  var leave = function () {
    clearTimers();
    /* 大成功画面の途中でメニューに戻った場合も、次に入った時に止まった画面が残らないようにする */
    if (phase === "finale") resetFinale();
  };

  /* ---------- mis-tap / gesture suppression (same as まぜまぜ遊び) ---------- */
  document.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  document.addEventListener("touchmove", function (e) {
    if (window.__asobi.screen === "count") e.preventDefault();
  }, { passive: false });
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
  document.addEventListener("dblclick", function (e) { e.preventDefault(); });
  document.addEventListener("dragstart", function (e) { e.preventDefault(); });

  /* 選択画面（menu/menu.js）に自分を登録する */
  window.Asobi.register({
    id: "count",
    name: "かぞえてあそぼう",
    card: [
      '<svg class="menu-scene" viewBox="0 0 300 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true">',
      '<rect x="-600" y="-600" width="1500" height="1560" fill="#ffe9c9"/>',
      '<clipPath id="cc-room"><rect x="16" y="14" width="268" height="250" rx="24"/></clipPath>',
      '<g clip-path="url(#cc-room)">',
      '<rect x="16" y="14" width="268" height="160" fill="#bfe8ff"/>',
      '<rect x="16" y="174" width="268" height="90" fill="#f6c177"/>',
      '<rect x="38" y="36" width="74" height="62" rx="10" fill="#8fd8ff" stroke="#fff" stroke-width="6"/>',
      '<path d="M75 36 V98 M38 67 H112" stroke="#fff" stroke-width="5"/>',
      '<text x="58" y="66" font-size="22" text-anchor="middle">☀️</text>',
      '<rect x="150" y="40" width="44" height="44" rx="6" fill="#fff8e6" stroke="#e8b06e" stroke-width="5"/>',
      '<text x="172" y="72" font-size="24" text-anchor="middle">🌈</text>',
      '<path d="M222 174 V108 Q222 86 244 86 Q266 86 266 108 V174 Z" fill="#c97b3f" stroke="#8a4d20" stroke-width="5"/>',
      '<ellipse cx="150" cy="226" rx="112" ry="30" fill="#ffb7d1"/>',
      '<ellipse cx="150" cy="226" rx="78" ry="18" fill="#ffd9e8"/>',
      '</g>',
      '<rect x="16" y="14" width="268" height="250" rx="24" fill="none" stroke="#e8b06e" stroke-width="5"/>',
      '<text class="cc-hop" x="96" y="214" font-size="46" text-anchor="middle">🍎</text>',
      '<text class="cc-hop cc-d1" x="150" y="214" font-size="46" text-anchor="middle">🍎</text>',
      '<text class="cc-hop cc-d2" x="204" y="214" font-size="46" text-anchor="middle">🍎</text>',
      '<g><rect x="18" y="282" width="48" height="60" rx="14" fill="#ff5d73"/><text x="42" y="324" font-size="34" fill="#fff" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">1</text></g>',
      '<g><rect x="72" y="282" width="48" height="60" rx="14" fill="#ff9f43"/><text x="96" y="324" font-size="34" fill="#fff" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">2</text></g>',
      '<g class="cc-pulse"><rect x="126" y="282" width="48" height="60" rx="14" fill="#f7b731"/><text x="150" y="324" font-size="34" fill="#fff" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">3</text></g>',
      '<g><rect x="180" y="282" width="48" height="60" rx="14" fill="#7ed957"/><text x="204" y="324" font-size="34" fill="#fff" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">4</text></g>',
      '<g><rect x="234" y="282" width="48" height="60" rx="14" fill="#2bcbba"/><text x="258" y="324" font-size="34" fill="#fff" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">5</text></g>',
      '</svg>'
    ].join(""),
    note: 880,
    enter: enter,
    leave: leave,
    soundButton: "c-soundBtn",
    showSound: function (on) {
      var btn = document.getElementById("c-soundBtn");
      btn.textContent = on ? "🔔" : "🔕";
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    }
  });
})();

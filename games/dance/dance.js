/* とんとん ダンス。画面（HTML）を置いてから、遊びを動かす */
window.Asobi.mount([
  '<section id="screen-dance" hidden aria-label="とんとん ダンス">',
  '  <div id="d-world">',
  '    <svg id="d-scene" viewBox="0 0 390 844" aria-hidden="true"></svg>',
  '    <svg id="d-marks" viewBox="0 0 390 844" aria-hidden="true"></svg>',
  '    <div id="d-songs"></div>',
  '    <div id="d-play" hidden>',
  '      <div id="d-crew" aria-hidden="true"></div>',
  '      <button id="d-drum" type="button" aria-label="たいこ"></button>',
  '      <div id="d-say" role="status" hidden></div>',
  '      <div id="d-end" hidden></div>',
  '    </div>',
  '    <div id="d-fx" aria-hidden="true"></div>',
  '  </div>',
  '  <div id="d-head">',
  '    <button class="c-round-btn" id="d-songBtn" type="button" aria-label="うたを えらぶ" hidden>🎵</button>',
  '    <button class="c-round-btn" id="d-soundBtn" type="button" aria-label="おと の オンオフ" aria-pressed="true">🔔</button>',
  '  </div>',
  '</section>'
].join("\n"));

(function () {
  "use strict";

  /* ---------- とんとん ダンス ----------
     太鼓（画面のどこでもよい）を1回たたくと、曲が1拍進む遊び。
     ・たたく間隔が、そのまま曲と踊りの速さになる。たたかないと、止まって待つ
     ・遅いと眠そう、ちょうどいいと楽しそう、速いとへとへとになる。失敗はない
     ・1拍で星や花が1つ開き、全部開いたら1曲おわり。おわりの言葉と姿は、速さで変わる
     曲はどれもメロディーだけ。歌詞は入れない（日本語の歌詞には、著作権が残っているものがある） */

  /* ---------- 曲 ----------
     tune は空白で区切った1つが1拍。「C5.C5」は1拍に2音、「-」はのばす、「r」は休み、「_」は拍の頭が空き。
     chords は2拍に1つ。ms は「ちょうどいい」1拍の長さ。
     cast は [動物, 足もとの x, y, 大きさ, 色, こい色]。moves は8拍ごとの踊り（pose の番号） */
  var STAR_A = "C5 C5 G5 G5 A5 A5 G5 - F5 F5 E5 E5 D5 D5 C5 -", STAR_B = "G5 G5 F5 F5 E5 E5 D5 -";
  var SONGS = [
    { id: "star", name: "きらきらぼし", ms: 560, voice: "bell", color: "#24509a",
      tune: [STAR_A, STAR_B, STAR_B, STAR_A].join(" "), chords: "C C F C F C G C C F C G C F C G C C F C F C G C",
      mark: "star", tint: ["#ffe14d", "#fff6c2", "#ffc2dc", "#a9ecff"], top: 132, gap: 50, moves: [0, 1, 3, 2, 0, 1],
      cast: [["bear", 118, 556, .86], ["cat", 272, 556, .86], ["rabbit", 62, 664, .96], ["star", 195, 672, 1.12], ["penguin", 328, 664, .96]] },
    { id: "frog", name: "かえるのうた", ms: 500, voice: "frog", color: "#3fb3a4",
      tune: "C5 D5 E5 F5 E5 D5 C5 r E5 F5 G5 A5 G5 F5 E5 r C5 r C5 r C5 r C5 r C5.C5 D5.D5 E5.E5 F5.F5 E5 D5 C5 r",
      chords: "C G C C C F C C C C C C C F G C",
      mark: "lotus", tint: ["#ff9cc0", "#fff", "#ffd45e", "#ffb3d1"], top: 196, gap: 62, moves: [3, 0, 1, 2],
      cast: [["frog", 68, 580, .84, "#8fd14f", "#6fb234"], ["frog", 322, 580, .84, "#ffd34e", "#e0ab1e"],
             ["frog", 122, 674, 1.08, "#4fbb5c", "#319a42"], ["frog", 268, 674, 1.08, "#59b9ee", "#2f93cd"]] },
    { id: "sheep", name: "メリーさんのひつじ", ms: 500, voice: "pipe", color: "#8ed8f3",
      tune: "E5 _.D5 C5 D5 E5 E5 E5 - D5 D5 D5 - E5 G5 G5 - E5 _.D5 C5 D5 E5 E5 E5 E5 D5 D5 E5 D5 C5 - - -",
      chords: "C C C C G G C C C C C C G G C C",
      mark: "flower", tint: ["#ff6b6b", "#fff", "#ffd43b", "#ff9ed2"], top: 238, gap: 56, moves: [0, 3, 1, 2],
      cast: [["sheep", 72, 664, 1, "#fff", "#ffd9bd"], ["sheep", 318, 664, 1, "#ffd7e6", "#f7b79b"], ["sheep", 195, 674, 1.24, "#fffaf0", "#4c4252"]] }
  ];
  /* ちょうどいい間隔 ÷ たたいた間隔。1 がぴったり。これより小さいと遅い、大きいと速い */
  var SLOW = .7, FAST = 1.42;

  var WORDS = {
    slow: ["のんび〜り…", "ゆっくりだねえ…", "ふわぁ… ねむいよ", "めっちゃ おそくね？", "ゆら〜 ゆら〜"],
    good: ["たのし〜い！", "いい かんじ！", "ノリノリだね！", "らんらんらん♪", "そのちょうし！"],
    fast: ["はや〜い！", "ひえ〜〜！", "まって まって！", "へとへと〜！", "めが まわる〜！"]
  };
  var ENDS = {
    good: ["ダンス<br>だいせいこう！", "ぴったりの リズム！", "#d63a2a"],
    fast: ["はやかった〜！", "いっぱい うごいたね", "#1f74d1"],
    slow: ["のんびり<br>だったね〜", "ゆったり できました", "#6b4fc4"]
  };

  /* ---------- 小さい道具 ---------- */
  var calm = false;
  try { calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function $(id) { return document.getElementById(id); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function times(n, fn) { var s = ""; for (var i = 0; i < n; i++) s += fn(i); return s; }
  function d(n) { return "calc(" + n + "*var(--d))"; }   /* 世界の目盛り（dance.css の --d）での長さ */
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  var screenEl = $("screen-dance"), world = $("d-world"), sceneEl = $("d-scene"), marksEl = $("d-marks"), songsEl = $("d-songs"), playEl = $("d-play"),
      crewEl = $("d-crew"), drumEl = $("d-drum"), sayEl = $("d-say"), endEl = $("d-end"), fx = $("d-fx");

  /* ---------- 曲を読む。beats[拍] = [{ at: 拍の中の位置, len: 長さ（拍）, midi }] ---------- */
  function midi(n) { return { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[n.charAt(0)] + 12 * (+n.charAt(1) + 1); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  SONGS.forEach(function (s) {
    var all = [];
    s.beats = s.tune.split(" ").map(function (t, b) {
      if (t !== "-") t.split(".").forEach(function (n, i, a) { if (n !== "_") all.push({ b: b, at: i / a.length, n: n }); });
      return [];
    });
    all.forEach(function (e, i) {
      var next = all[i + 1];
      e.len = (next ? next.b + next.at : s.beats.length) - e.b - e.at;
      if (e.n !== "r") { e.midi = midi(e.n); s.beats[e.b].push(e); }
    });
    s.roots = s.chords.split(" ").map(function (c) { return midi(c + "3"); });
  });

  /* ---------- 音 ---------- */
  var audioCtx = null, out = null, waiting = [];
  function ensureAudio() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = new AC();
      out = audioCtx.createDynamicsCompressor(); out.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
  }
  function tone(freq, startIn, dur, type, vol, from) {
    if (!window.__asobi.soundOn || !audioCtx || window.__asobi.screen !== "dance") return null;
    var t = audioCtx.currentTime + startIn, osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq * (from || 1), t);
    if (from) osc.frequency.exponentialRampToValueAtTime(freq, t + .07);
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, t + dur);
    osc.connect(gain); gain.connect(out); osc.start(t); osc.stop(t + dur + .03);
    return osc;
  }
  function note(voice, m, at, dur) {
    var f = hz(m);
    if (voice === "bell") return [tone(f, at, Math.max(.7, dur * 1.5), "sine", .3), tone(f * 4, at, .35, "sine", .05), tone(f * 2, at, .6, "sine", .07)];
    if (voice === "frog") return [tone(f / 2, at, Math.min(dur, .55), "square", .09, .7), tone(f, at, Math.min(dur, .6), "triangle", .24, .8)];
    return [tone(f, at, Math.min(dur, 1.6) + .08, "triangle", .28, .97), tone(f * 2, at, Math.min(dur, 1) + .05, "sine", .06)];
  }
  /* 拍の途中から鳴るはずの音で、まだ鳴っていないものをやめる（次の拍を早くたたかれたとき） */
  function dropWaiting() {
    waiting.forEach(function (w) {
      if (w.t > audioCtx.currentTime) w.osc.forEach(function (o) { try { if (o) o.stop(); } catch (e) {} });
    });
    waiting = [];
  }
  function playBeat(b, ms) {
    if (!audioCtx) return;
    dropWaiting();
    song.beats[b].forEach(function (e) {
      var at = e.at * ms / 1000, osc = note(song.voice, e.midi, at, e.len * ms / 1000);
      if (at) waiting.push({ t: audioCtx.currentTime + at, osc: osc });
    });
    /* 伴奏と太鼓。のばす拍や休みの拍でも、たたけば必ず鳴る */
    var root = song.roots[b >> 1];
    if (b % 2) { tone(hz(root + 16), 0, .28, "triangle", .07); tone(hz(root + 19), 0, .28, "triangle", .07); }
    else tone(hz(root), 0, .42, "triangle", .2);
    tone(b % 2 ? 150 : 105, 0, .13, "sine", .4, 1.9);
  }
  function jingle(kind) {
    var gap = { good: .11, fast: .09, slow: .34 }[kind];
    ({ good: [72, 76, 79, 84, 88, 91], fast: [84, 81, 77, 74, 71, 67], slow: [79, 76, 72, 67] })[kind].forEach(function (m, i) {
      tone(hz(m), i * gap, kind === "slow" ? .9 : .5, "triangle", .2);
    });
  }

  /* ---------- 絵: 踊る動物。120x170 の中に描き、足もとは (60,160) ---------- */
  var STAR = "M0-20 5.9-7.5 19.5-6 9.5 3.5 12 17 0 10.5-12 17-9.5 3.5-19.5-6-5.9-7.5Z";
  function circle(x, y, r, c) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'; }
  function oval(x, y, rx, ry, c, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + c + '" ' + (more || "") + "/>"; }
  /* x は顔のまんなか、eye と mouth は目と口の高さ、gap はまんなかから目まで */
  function face(x, eye, mouth, ink, gap) {
    var line = 'fill="none" stroke="' + ink + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"', l = x - gap, r = x + gap;
    function eyes(fn) { return fn(l) + fn(r); }
    return '<g class="d-cheek">' + oval(x - 22, mouth - 1, 6.5, 4.5, "#ff7d86") + oval(x + 22, mouth - 1, 6.5, 4.5, "#ff7d86") + "</g>" +
      '<g class="d-n">' + eyes(function (e) { return circle(e, eye, 4.4, ink) + circle(e + 1.5, eye - 1.5, 1.4, "#fff"); }) +
        '<path d="M' + (x - 6) + " " + mouth + 'q6 6 12 0" ' + line + "/></g>" +
      '<g class="d-g">' + eyes(function (e) { return '<path d="M' + (e - 5.5) + " " + (eye + 2) + 'q5.5-8 11 0" ' + line + "/>"; }) +
        '<path d="M' + (x - 9) + " " + (mouth - 2) + 'h18q-1 13-9 13t-9-13z" fill="#8c2438"/><path d="M' + (x - 5) + " " + (mouth + 8) + 'q5-5 10 0-2 3-5 3t-5-3z" fill="#ff8a93"/></g>' +
      '<g class="d-s">' + eyes(function (e) { return '<path d="M' + (e - 5) + " " + eye + 'a5 5 0 0 0 10 0z" fill="' + ink + '"/><path d="M' + (e - 6.5) + " " + eye + 'h13" ' + line + "/>"; }) +
        oval(x, mouth + 3, 4, 5, "#8c2438") + "</g>" +
      '<g class="d-f"><path d="M' + (l - 5) + " " + (eye - 5) + "l9 5-9 5M" + (r + 5) + " " + (eye - 5) + 'l-9 5 9 5" ' + line + "/>" +
        '<path d="M' + (x - 10) + " " + (mouth + 1) + 'q3-5 10-5t10 5q0 11-10 11t-10-11z" fill="#8c2438"/><path d="M' + (x - 2) + " " + (mouth + 5) + 'h9v7q0 5-4.5 5t-4.5-5z" fill="#ff8a93"/></g>' +
      '<g class="d-z">' + eyes(function (e) { return '<path d="M' + (e - 5.5) + " " + eye + 'q5.5 6 11 0" ' + line + "/>"; }) + oval(x, mouth + 3, 3.5, 4, "#8c2438") + "</g>";
  }
  var COLORS = { bear: ["#b97a45", "#99602f", "#ffcf5c"], cat: ["#ffb04a", "#ea8f24", "#5cc9b8"], rabbit: ["#fff", "#dfe6f3", "#ff8fae"],
                 penguin: ["#33508f", "#263e74", "#fff"], star: ["#ffdf4a", "#f4bb1e", "#ffdf4a"] };
  /* armL と armR は、はじめの腕の角度（下げると 0、真上が 180） */
  function animal(kind, main, dark, armL, armR) {
    var ink = "#3a2b33", c = COLORS[kind] || (kind === "frog" ? [main, dark, "#fdf8d8"] : [dark, dark, main]), body, head;
    function limb(cls, x, y, turn, foot) {
      return '<g class="' + cls + '" transform="translate(' + x + " " + y + ") rotate(" + turn + ')"><path d="M0 0V' + (foot ? 13 : 25) + '" stroke="' + (foot ? c[1] : c[0]) + '" stroke-width="14" stroke-linecap="round"/>' +
        (foot ? oval(0, 16, 11, 7, kind === "penguin" ? "#ff9f30" : c[1]) : "") + "</g>";
    }
    function wool(x, y, r, n, size) {
      return times(n, function (i) { return circle((x + Math.cos(i / n * 6.283) * r).toFixed(1), (y + Math.sin(i / n * 6.283) * r * .92).toFixed(1), size, main); }) + circle(x, y, r + 3, main);
    }
    body = oval(60, 122, 27, 29, c[0]) + oval(60, 126, 18, 21, c[2]);
    if (kind === "bear") {
      head = circle(33, 30, 13, c[0]) + circle(33, 30, 7, "#f3c79c") + circle(87, 30, 13, c[0]) + circle(87, 30, 7, "#f3c79c") + circle(60, 58, 37, c[0]) +
        oval(60, 72, 15, 11, "#f8dcb8") + oval(60, 65, 5, 3.5, ink) + face(60, 54, 73, ink, 16);
    } else if (kind === "cat") {
      head = '<path d="M27 48 28 14 54 27zM93 48 92 14 66 27z" fill="' + c[0] + '" stroke="' + c[0] + '" stroke-width="6" stroke-linejoin="round"/><path d="M33 34 34 22 44 28zM87 34 86 22 76 28z" fill="#ffd9d2"/>' +
        oval(60, 58, 38, 35, c[0]) + '<path d="M52 25h4v12zM64 25h-4v12zM60 24l3 16-6 0z" fill="' + c[1] + '"/><path d="M14 58h12M15 68l11-2M106 58H94M105 68l-11-2" stroke="' + c[1] + '" stroke-width="3" stroke-linecap="round"/>' +
        face(60, 56, 69, ink, 15);
    } else if (kind === "rabbit") {
      head = oval(43, 8, 11, 31, c[0], 'transform="rotate(-9 43 36)"') + oval(43, 10, 5, 21, "#ffb9cb", 'transform="rotate(-9 43 36)"') +
        oval(77, 8, 11, 31, c[0], 'transform="rotate(9 77 36)"') + oval(77, 10, 5, 21, "#ffb9cb", 'transform="rotate(9 77 36)"') + circle(60, 58, 35, c[0]) + face(60, 57, 69, ink, 14);
    } else if (kind === "penguin") {
      head = circle(60, 58, 37, c[0]) + '<path d="M60 40c6-10 28-9 29 14s-14 34-29 34-30-11-29-34 23-24 29-14z" fill="#fff"/>' + face(60, 57, 74, ink, 14) + '<path d="M52 65q8-6 16 0l-8 7z" fill="#ff9f30"/>';
    } else if (kind === "star") {
      head = '<path d="' + STAR + '" transform="translate(60 56) scale(2.15)" fill="' + c[0] + '" stroke="' + c[0] + '" stroke-width="7" stroke-linejoin="round"/>' + face(60, 54, 67, ink, 13);
      body = oval(60, 122, 22, 26, c[0]) + '<path d="' + STAR + '" transform="translate(60 124) scale(.55)" fill="#fff"/>';
    } else if (kind === "frog") {
      head = circle(39, 30, 15, c[0]) + circle(81, 30, 15, c[0]) + oval(60, 60, 41, 31, c[0]) + circle(39, 30, 10, "#fff") + circle(81, 30, 10, "#fff") + face(60, 31, 64, ink, 21);
    } else {
      body = wool(60, 122, 20, 9, 11);
      head = oval(20, 56, 13, 7, dark, 'transform="rotate(-24 20 56)"') + oval(100, 56, 13, 7, dark, 'transform="rotate(24 100 56)"') + wool(60, 48, 27, 11, 12) +
        oval(60, 62, 25, 27, dark) + circle(48, 34, 11, main) + circle(61, 30, 12, main) + circle(74, 35, 10, main) + face(60, 58, 72, dark === "#4c4252" ? "#fff" : ink, 11);
    }
    return '<g class="d-shadow">' + oval(60, 163, 32, 7, "rgba(15,35,70,.25)") + '</g><g class="d-root">' + limb("d-legL", 48, 143, 0, 1) + limb("d-legR", 72, 143, 0, 1) + body +
      '<g class="d-head">' + head + '<g class="d-f"><path class="d-sweat" d="M98 26q9 12 0 14-9-2 0-14z" fill="#7fd6ff" stroke="#fff" stroke-width="1.5"/></g></g>' +
      limb("d-armL", 36, 106, armL === undefined ? 30 : armL) + limb("d-armR", 84, 106, -(armR === undefined ? 30 : armR)) + "</g>";
  }

  /* ---------- 絵: 1拍で1つ開く印と、飛ぶつぶ。まんなかは (0,0) ---------- */
  var MARKS = {
    star: function (c) { return '<path d="' + STAR + '" fill="' + c + '" stroke="' + c + '" stroke-width="5" stroke-linejoin="round"/>'; },
    lotus: function (c) {
      return oval(0, 11, 26, 9, "#3f9a4a") + '<path d="M0 8C-24 8-24-8-20-12-10-10-4 0 0 8 4 0 10-10 20-12 24-8 24 8 0 8z" fill="' + c + '"/><path d="M0 9C-13 0-9-14 0-21 9-14 13 0 0 9z" fill="' + c + '" stroke="rgba(150,40,90,.25)" stroke-width="2"/>';
    },
    flower: function (c) {
      return '<path d="M0 0V24M0 20q9-1 11-9" stroke="#3f8a2d" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        times(5, function (i) { return '<circle cx="0" cy="-9" r="7.5" fill="' + c + '" transform="rotate(' + i * 72 + ')"/>'; }) + circle(0, 0, 6, c === "#ffd43b" ? "#e8622c" : "#ffb703");
    }
  };
  var NOTE = '<path d="M9-20v22a7.5 6 0 1 1-5-5.6V-24l17-5V-6a7.5 6 0 1 1-5-5.6V-22z"/>';
  var DROP = '<path d="M0-12q12 15 0 19-12-4 0-19z"/>';
  var ZZZ = '<path d="M-12-12h22L-10 12h22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
  var PAPER = '<rect x="-14" y="-22" width="28" height="44" rx="6"/>';

  /* ---------- 絵: 景色。横に広い画面のために、左右は -1400〜1800 まで描く ---------- */
  function sky(c) { return '<rect x="-1400" y="-700" width="3200" height="2300" fill="' + c + '"/>'; }
  function fade(id, stops) {
    return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="844" gradientUnits="userSpaceOnUse">' +
      stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join("") + "</linearGradient></defs>";
  }
  function hill(y, high, c, flip) {
    return '<path d="M-1400 1500V' + y + times(16, function (i) { return "q100 " + ((i + (flip ? 1 : 0)) % 2 ? high : -high) + " 200 0"; }) + 'V1500z" fill="' + c + '"/>';
  }
  function cloud(x, y, s) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')" fill="#fff"><circle cx="-34" cy="0" r="20"/><circle cx="-6" cy="-14" r="27"/><circle cx="28" cy="-3" r="22"/><rect x="-54" y="-2" width="104" height="22" rx="11"/></g>';
  }
  function pad(x, y, s, c, line) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')">' + oval(0, 5, 46, 19, "rgba(10,80,80,.3)") + '<path d="M0 0 38-12A46 19 0 1 0 46 2z" fill="' + c + '"/><path d="M0 0-34-9M0 0-30 11M0 0 4 17M0 0 4-16" stroke="' + line + '" stroke-width="3" stroke-linecap="round"/></g>';
  }
  var SCENES = {
    star: function () {
      return fade("d-night", [[0, "#122a68"], [.5, "#24569f"], [.8, "#6fb6d6"]]) + sky("url(#d-night)") +
        '<path transform="translate(-8 -14) scale(.6)" d="M330 68a46 46 0 1 0 28 66 38 38 0 1 1-28-66z" fill="#fff0ae"/>' + hill(470, 46, "#3d7fb4") + hill(530, 38, "#2f6ba0", true) +
        [-900, -620, -340, -60, 220, 500, 780, 1060, 1340].map(function (x, i) {
          return '<g transform="translate(' + (x + i % 2 * 60) + " " + (520 + i % 3 * 14) + ')"><rect width="46" height="50" fill="#235586"/><path d="M-7 2 23-26 53 2z" fill="#1b4570"/><rect x="15" y="16" width="15" height="16" rx="3" fill="#ffe27a"/></g>';
        }).join("") + hill(596, 22, "#c4def5") + hill(650, 30, "#e6f2ff", true) + hill(712, 13, "#fff");
    },
    frog: function () {
      return fade("d-pond", [[.1, "#7fd8cb"], [.9, "#2f9c98"]]) + sky("#cdeef0") + cloud(80, 84, .9) + cloud(330, 66, .7) + cloud(-190, 80, 1) + cloud(620, 76, 1.1) +
        hill(140, 30, "#8ccb84") + hill(158, 16, "#5fae62", true) + '<rect x="-1400" y="160" width="3200" height="1500" fill="url(#d-pond)"/>' +
        times(44, function (i) { return '<path d="M' + (-1300 + i * 337 % 3000) + " " + (190 + i * 83 % 600) + 'q16-8 32 0" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".4"/>'; }) +
        [-760, -480, -200, 590, 860, 1140].map(function (x, i) { return pad(x, 300 + i % 3 * 130, 1.5, "#4fae52", "#6cc561"); }).join("") +
        [[-14, 1], [14, 1.2], [384, 1.1], [406, .9]].map(function (g) {
          return '<g transform="translate(' + g[0] + " 176) scale(" + g[1] + ')"><path d="M0 40V-34" stroke="#3c8a4c" stroke-width="5"/><rect x="-6" y="-58" width="12" height="34" rx="6" fill="#9a5f36"/></g>';
        }).join("") + pad(68, 576, 1.5, "#58b559", "#6cc561") + pad(322, 576, 1.5, "#58b559", "#6cc561") + pad(122, 672, 1.75, "#419c4b", "#5cb75e") + pad(268, 672, 1.75, "#419c4b", "#5cb75e");
    },
    sheep: function () {
      return fade("d-day", [[0, "#6cc9f2"], [.35, "#d5f3fb"]]) + sky("url(#d-day)") + circle(68, 106, 34, "#ffd84a") + '<circle cx="68" cy="106" r="48" fill="#ffd84a" opacity=".3"/>' +
        cloud(210, 96, .9) + cloud(-180, 120, 1.2) + cloud(600, 90, 1.3) + hill(196, 30, "#9bd66a") +
        '<g transform="translate(296 118)"><path d="M0 72V26L33 0 66 26V72z" fill="#d8483b"/><path d="M-7 29 33-4 73 29" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><rect x="20" y="38" width="26" height="34" fill="#fff"/><path d="M22 40 44 70M44 40 22 70" stroke="#d8483b" stroke-width="4"/></g>' +
        hill(216, 18, "#7cc653", true) + hill(470, 26, "#69b847") +
        '<g fill="#fff">' + times(66, function (i) { return '<rect x="' + (-1400 + i * 48) + '" y="484" width="13" height="58" rx="6"/>'; }) + '<rect x="-1400" y="496" width="3200" height="10"/><rect x="-1400" y="518" width="3200" height="10"/></g>' +
        hill(566, 20, "#86cf59", true) + hill(708, 16, "#5aa83e");
    }
  };
  function drumArt(s) {
    return '<svg viewBox="0 0 220 156" aria-hidden="true"><ellipse id="d-ring" cx="110" cy="44" rx="78" ry="30" fill="none" stroke="#ff9f1c" stroke-width="8"/>' +
      '<g id="d-body"><path d="M32 46v62c0 18 35 34 78 34s78-16 78-34V46z" fill="#e8483a"/><path d="M32 46v62c0 12 15 22 38 28V60z" fill="#f56a55"/>' +
      '<path d="M34 62l26 66 26-54 24 66 24-66 26 54 26-66" fill="none" stroke="#ffe9b8" stroke-width="6" stroke-linejoin="round"/>' +
      '<path d="M32 100v10c0 18 35 34 78 34s78-16 78-34v-10c0 18-35 32-78 32s-78-14-78-32z" fill="#ffc94d"/>' + oval(110, 46, 80, 32, "#ffc94d") + oval(110, 43, 70, 25, "#fff8e4") +
      '<g transform="translate(110 43) scale(1.05 .62)">' + MARKS[s.mark](s.tint[0]) + "</g></g></svg>";
  }

  /* ---------- 状態 ---------- */
  /* phase: songs（歌を選ぶ）→ playing（たたく）→ last（さいごの拍の余韻）→ end（おわり） */
  var song = null, crew = [], phase = "songs", mood = "idle", result = "good", beat = 0;
  var lastHit = 0, endAt = 0, saidAt = 0, step = 500;   /* step はいまの1拍の長さ */
  var recent = [], every = [], sayTimer = 0, raf = 0, prev = 0, unit = 1;

  function measure() { unit = world.offsetWidth / 390 || 1; }
  function setMood(m) {
    if (m === mood) return;
    screenEl.classList.remove("d-" + mood); screenEl.classList.add("d-" + m);
    mood = m;
  }
  function judge(ms) { var r = song.ms / ms; return r < SLOW ? "slow" : r > FAST ? "fast" : "good"; }

  /* つぶを飛ばす。x, y, size, dx, dy は世界の目盛り */
  function bit(x, y, art, color, size, dx, dy, ms, turn) {
    var e = document.createElement("div");
    e.className = "d-bit";
    e.style.cssText = "left:" + d(x - size / 2) + ";top:" + d(y - size / 2) + ";width:" + d(size) + ";height:" + d(size);
    e.innerHTML = '<svg viewBox="-30 -30 60 60" fill="' + color + '">' + art + "</svg>";
    fx.appendChild(e);
    function at(k, j, s) { return "translate(" + dx * k * unit + "px," + dy * j * unit + "px) scale(" + s + ") rotate(" + turn * k + "deg)"; }
    if (e.animate) e.animate([{ transform: at(0, 0, .3), opacity: 1 }, { transform: at(.7, .8, 1), opacity: 1, offset: .6 }, { transform: at(1, 1, .8), opacity: 0 }], { duration: ms, easing: "ease-out", fill: "forwards" });
    later(function () { e.remove(); }, ms);
  }
  function confetti() {
    if (calm) return;
    var colors = ["#ff6b6b", "#ffd43b", "#5cc9f5", "#7ddb7a", "#ff9ed2"];
    for (var i = 0; i < 46; i++) later(function () {
      var c = pick(colors);
      bit(rand(0, 390), rand(-20, 60), Math.random() < .66 ? PAPER : MARKS.star(c), c, rand(12, 20), rand(-60, 60), rand(420, 700), rand(1700, 2800), rand(-500, 500));
    }, i * 38);
  }
  function say(text, ms) {
    var c = pick(crew), x = Math.max(105, Math.min(285, c.x));
    sayEl.textContent = text; sayEl.hidden = false;
    sayEl.style.left = d(x); sayEl.style.top = d(c.y - 168 * c.size - (c.kind === "rabbit" ? 22 : 0));
    sayEl.style.setProperty("--tail", "calc(50% + " + (c.x - x) + "*var(--d))");
    sayEl.classList.remove("d-in"); void sayEl.offsetWidth; sayEl.classList.add("d-in");
    clearTimeout(sayTimer); sayTimer = setTimeout(function () { sayEl.hidden = true; }, ms || 1700);
    saidAt = beat;
  }
  function clearAll() {
    timers.forEach(clearTimeout); timers = []; clearTimeout(sayTimer);
    if (audioCtx) dropWaiting();
    sayEl.hidden = true; endEl.hidden = true; endEl.innerHTML = ""; fx.innerHTML = ""; screenEl.classList.remove("d-fin");
  }

  /* ---------- 歌を選ぶ ---------- */
  songsEl.innerHTML = "<h2>とんとん ダンス</h2>" + SONGS.map(function (s, i) {
    var n = s.cast.length, w = Math.min(88, 330 / n), gap = n < 4 ? 108 : w;
    return '<button class="d-song" type="button" data-song="' + i + '" style="--c:' + s.color + '"><svg viewBox="0 0 350 196" aria-hidden="true">' +
      times(9, function (j) { return '<g transform="translate(' + (22 + j * 39) + " " + (24 + j * 17 % 26) + ') scale(.55)">' + MARKS[s.mark](s.tint[j % 4]) + "</g>"; }) +
      s.cast.map(function (c, j) {
        return '<svg x="' + (175 - gap * (n - 1) / 2 - w / 2 + gap * j) + '" y="' + (146 - w * 1.42) + '" width="' + w + '" height="' + w * 1.42 + '" viewBox="0 0 120 170" overflow="visible"><g class="d-one">' + animal(c[0], c[4], c[5]) + "</g></svg>";
      }).join("") + "</svg><span>" + s.name + "</span></button>";
  }).join("");
  songsEl.addEventListener("click", function (e) {
    var b = e.target.closest(".d-song");
    if (b) { ensureAudio(); start(SONGS[+b.getAttribute("data-song")]); }
  });
  function showSongs() {
    clearAll(); phase = "songs"; song = null; crew = []; setMood("idle");
    screenEl.style.background = SONGS[0].color; sceneEl.innerHTML = SCENES.star(); marksEl.innerHTML = ""; crewEl.innerHTML = "";
    songsEl.hidden = false; playEl.hidden = true; $("d-songBtn").hidden = true;
  }

  /* ---------- 踊りをはじめる ---------- */
  function start(s) {
    clearAll(); song = s; phase = "playing"; setMood("idle");
    beat = 0; lastHit = 0; saidAt = 0; recent = []; every = []; step = s.ms;
    songsEl.hidden = true; playEl.hidden = false; drumEl.hidden = false; $("d-songBtn").hidden = false;
    screenEl.style.background = s.color; sceneEl.innerHTML = SCENES[s.id](); drumEl.innerHTML = drumArt(s);
    /* 印は8つずつ並べ、メロディーの高さだけ上にずらす。のばす拍と休みの拍は小さい */
    marksEl.innerHTML = s.beats.map(function (notes, i) {
      var x = 32 + i % 8 * 46.5 + (i * 7 % 5 - 2) * 2, y = s.top + (i >> 3) * s.gap - (notes[0] ? (notes[0].midi - 76) * 1.7 : -6) + i * 5 % 3 * 3;
      return '<g transform="translate(' + x + " " + y + ')"><g class="d-m" style="--s:' + (notes.length ? .86 : .55) + ";--i:" + i % 8 + '">' + MARKS[s.mark](s.tint[i % 4]) + "</g></g>";
    }).join("");
    crewEl.innerHTML = s.cast.map(function (c) {
      return '<svg class="d-one" viewBox="0 0 120 170" style="left:' + d(c[1] - 60 * c[3]) + ";top:" + d(c[2] - 160 * c[3]) + ";width:" + d(120 * c[3]) + ";height:" + d(170 * c[3]) + '">' + animal(c[0], c[4], c[5]) + "</svg>";
    }).join("");
    crew = s.cast.map(function (c, i) {
      var e = crewEl.children[i];
      function part(name) { return e.querySelector(".d-" + name); }
      return { kind: c[0], x: c[1], y: c[2], size: c[3], i: i, now: null,
               root: part("root"), head: part("head"), shadow: part("shadow"), armL: part("armL"), armR: part("armR"), legL: part("legL"), legR: part("legR") };
    });
    later(function () { if (!beat) say("たいこを トントン！", 4200); }, 500);
  }

  /* ---------- 1回たたく = 1拍 ---------- */
  function hit(x, y) {
    var t = performance.now();
    if (phase !== "playing" || t - lastHit < 85) return;
    if (lastHit) {
      var gap = t - lastHit;
      /* 長く休んだあとは、速さを数え直す */
      if (gap < song.ms * 4) { recent.push(gap); every.push(gap); if (recent.length > 3) recent.shift(); } else recent = [];
    }
    var avg = recent.length ? recent.reduce(function (a, b) { return a + b; }) / recent.length : song.ms, was = mood;
    step = Math.max(150, Math.min(1700, avg)); lastHit = t;
    setMood(recent.length > 1 ? judge(avg) : "good");
    playBeat(beat, step);
    if (navigator.vibrate) navigator.vibrate(12);

    marksEl.children[beat].firstChild.classList.add("d-on");
    var c = song.tint[beat % 4], sings = song.beats[beat].length > 0;
    bit(x + rand(-14, 14), y - 10, sings ? NOTE : MARKS.star(c), c, sings ? 40 : 24, rand(-90, 90), rand(-130, -80), 900, rand(-40, 40));
    if (mood === "good") bit(rand(40, 350), rand(430, 600), MARKS.star(c), c, 20, rand(-20, 20), -60, 700, 90);
    if (mood === "fast") crew.forEach(function (a) {
      [-1, 1].forEach(function (s) { if (Math.random() < .6) bit(a.x + s * 34 * a.size, a.y - 120 * a.size, DROP, "#8fdcff", 22, s * rand(24, 50), rand(-34, 20), 520, s * 70); });
    });
    if (mood === "slow" && beat % 2) { var a = pick(crew); bit(a.x + 30, a.y - 140 * a.size, ZZZ, "none", 26, 30, -70, 1700, 14); }
    if (recent.length > 1 && beat - saidAt > (mood !== was ? 2 : 9)) say(pick(WORDS[mood]));

    beat++;
    if (beat >= song.beats.length) {
      phase = "last";
      var sorted = every.slice().sort(function (p, q) { return p - q; });
      var kind = sorted.length ? judge(sorted[sorted.length >> 1]) : "good";
      later(function () { finish(kind); }, Math.min(step * 1.6, 1500));
    }
  }

  /* ---------- おわり。どの速さでも失敗にはしない ---------- */
  function finish(kind) {
    clearAll(); phase = "end"; result = kind; endAt = performance.now();
    screenEl.classList.add("d-fin"); setMood({ good: "good", fast: "fast", slow: "sleep" }[kind]);
    var w = ENDS[kind];
    endEl.style.setProperty("--e", w[2]);
    endEl.innerHTML = "<p>" + w[0] + "<small>" + w[1] + '</small></p><div><button id="d-againBtn" type="button">もういっかい</button><button id="d-otherBtn" type="button">ほかの うた</button></div>';
    endEl.hidden = false; drumEl.hidden = true;
    jingle(kind);
    if (navigator.vibrate) navigator.vibrate([20, 50, 30]);
    if (kind === "good") confetti();
  }
  endEl.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    ensureAudio();
    if (b.id === "d-againBtn") start(song); else showSongs();
  });

  /* ---------- 踊り ----------
     拍ごとの形を決めて、次にたたかれるまでの間をつなぐ。たたかれないと、その形で待つ。
     turn 体の傾き、armL/armR 腕（上が 180）、legL/legR 足、hop 跳ぶ高さ、nod 首、face 左右の向き */
  function pose(move, n, i) {
    var s = (n + (move === 3 ? i : 0)) % 2 ? 1 : -1;
    if (move === 0) return { x: s * 5, turn: s * 10, armL: s < 0 ? 145 : 35, armR: s < 0 ? 35 : 145, legL: s < 0 ? 22 : 0, legR: s > 0 ? 22 : 0, hop: 9, nod: s * 9, face: 1 };
    if (move === 1) return s < 0 ? { x: 0, turn: 0, armL: 148, armR: 148, legL: 10, legR: 10, hop: 26, nod: 0, face: 1 } : { x: 0, turn: 0, armL: 42, armR: 42, legL: 0, legR: 0, hop: 5, nod: 0, face: 1 };
    if (move === 2) return { x: 0, turn: 0, armL: 100, armR: 100, legL: 6, legR: 6, hop: 15, nod: 0, face: (n + i) % 4 === 2 ? -1 : 1 };
    return { x: s * 13, turn: s * -6, armL: s < 0 ? 92 : 120, armR: s < 0 ? 120 : 92, legL: s < 0 ? 46 : 0, legR: s > 0 ? 46 : 0, hop: 13, nod: s * -8, face: 1 };
  }
  /* いまの形。n は拍、p は次の拍までの進み（0〜1） */
  function shape(c, t, n, p) {
    var w, o;
    if (phase === "end" && result === "fast") {        /* 座りこんで、肩で息をする */
      w = Math.sin((t - endAt) / 95 + c.i);
      return { x: 0, y: 12, turn: c.i % 2 ? -7 : 7, armL: 58, armR: 58, legL: 62, legR: 62, nod: w * 4, face: 1.05, tall: .9 + w * .035 };
    }
    if (phase === "end" && result === "slow") {        /* 寄りかかって寝る */
      w = Math.sin((t - endAt) / 700 + c.i);
      return { x: 0, y: 8, turn: c.i % 2 ? 12 : -12, armL: 20, armR: 20, legL: 40, legR: 40, nod: (c.i % 2 ? 14 : -14) + w * 3, face: 1, tall: .95 + w * .025 };
    }
    if (phase !== "end" && (!beat || mood === "sleep")) {   /* 待っている */
      w = Math.sin(t / (beat ? 800 : 330) + c.i);
      return { x: 0, y: 0, turn: beat ? 6 : w * 2, armL: beat ? 14 : 28 + w * 7, armR: beat ? 14 : 28 - w * 7, legL: 0, legR: 0, nod: beat ? 16 : w * 4, face: 1, tall: 1 + w * .018 };
    }
    var move = phase === "end" ? 1 : song.moves[Math.max(0, n - 1) >> 3] || 0, a = pose(move, Math.max(0, n - 1), c.i), b = pose(move, n, c.i);
    var q = p < .5 ? 2 * p * p : 1 - Math.pow(2 - 2 * p, 2) / 2, shake = mood === "fast" ? rand(-2.2, 2.2) : 0;
    o = { x: mix(a.x, b.x, q) + shake, y: -b.hop * (mood === "slow" ? .22 : mood === "fast" ? .85 : 1) * Math.sin(Math.PI * p), turn: mix(a.turn, b.turn, q) + shake,
          armL: mix(a.armL, b.armL, q), armR: mix(a.armR, b.armR, q), legL: mix(a.legL, b.legL, q), legR: mix(a.legR, b.legR, q), nod: mix(a.nod, b.nod, q),
          face: mix(a.face, b.face, q), tall: 1 - .09 * (1 - Math.min(1, p * 4)) };
    if (mood === "slow") { o.turn *= 1.15; o.armL *= .62; o.armR *= .62; o.nod += 11; o.tall *= .97; }
    if (mood === "fast") { o.nod += 7; o.y += 4; o.tall *= .96; }
    return o;
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    var soft = 1 - Math.exp(-Math.min(60, t - prev) / 38), n = beat, p = (t - lastHit) / (step * .92);
    prev = t;
    if (!song) return;
    if (phase === "playing" && beat) {               /* 手が止まったら、眠くなって待つ */
      if (t - lastHit > 3600) setMood("sleep"); else if (t - lastHit > song.ms / SLOW * 1.25 && mood !== "slow") setMood("slow");
    }
    if (phase === "end") { n = Math.floor((t - endAt) / song.ms); p = (t - endAt) % song.ms / (song.ms * .92); }
    p = Math.max(0, Math.min(1, p));
    crew.forEach(function (c) {
      var o = shape(c, t, n, p), v = c.now || (c.now = o), k;
      if (calm) { o.y *= .3; o.turn *= .4; o.x *= .4; o.face = 1; }
      for (k in o) v[k] = mix(v[k], o[k], soft);
      function limb(e, x, y, turn) { e.setAttribute("transform", "translate(" + x + " " + y + ") rotate(" + turn + ")"); }
      c.root.setAttribute("transform", "translate(" + (60 + v.x) + " " + (160 + v.y) + ") rotate(" + v.turn + ") scale(" + (Math.abs(v.face) < .12 ? .12 : v.face) + " " + v.tall + ") translate(-60 -160)");
      c.head.setAttribute("transform", "rotate(" + v.nod + " 60 92)");
      c.shadow.setAttribute("transform", "translate(" + (60 + v.x) + " 0) scale(" + (1 + v.y * .012) + " 1) translate(-60 0)");
      limb(c.armL, 36, 106, v.armL); limb(c.armR, 84, 106, -v.armR); limb(c.legL, 48, 143, v.legL); limb(c.legR, 72, 143, -v.legR);
    });
    if (phase === "playing") {
      /* 太鼓の輪。縮んで太鼓に重なったときが、ちょうどいい次の拍 */
      var w = beat ? Math.min(1, (t - lastHit) / song.ms) : t % song.ms / song.ms, push = beat ? Math.max(0, 1 - (t - lastHit) / 140) : 0;
      var call = !beat || w >= 1 ? Math.abs(Math.sin(t / song.ms * Math.PI)) * .045 : 0;
      $("d-ring").setAttribute("transform", "translate(110 44) scale(" + (1.5 - .5 * w) + ") translate(-110 -44)"); $("d-ring").setAttribute("opacity", .15 + .85 * w);
      $("d-body").setAttribute("transform", "translate(110 142) scale(" + (1 + push * .07 + call * .5) + " " + (1 - push * .16 + call) + ") translate(-110 -142)");
    }
  }

  /* ---------- たたく。太鼓のほか、画面のどこをたたいてもよい ---------- */
  screenEl.addEventListener("pointerdown", function (e) {
    if (phase !== "playing" || e.target.closest("#d-head")) return;
    ensureAudio();
    var p = window.__toStagePoint(e.clientX, e.clientY);   /* 端末を横にしていても、縦向きの画面の中の位置にする */
    hit((p.x - world.offsetLeft) / unit, (p.y - world.offsetTop) / unit);
  });
  document.addEventListener("keydown", function (e) {
    if (window.__asobi.screen !== "dance" || phase !== "playing" || e.repeat || (e.key !== " " && e.key !== "Enter")) return;
    if (e.target.closest && e.target.closest("button:not(#d-drum)")) return;
    e.preventDefault(); ensureAudio(); hit(195, 720);
  });

  /* ---------- 画面に入る・出る ---------- */
  function enter() { ensureAudio(); showSongs(); measure(); cancelAnimationFrame(raf); prev = performance.now(); raf = requestAnimationFrame(frame); }
  function leave() { cancelAnimationFrame(raf); clearAll(); phase = "songs"; song = null; }
  window.addEventListener("resize", function () { if (window.__asobi.screen === "dance") measure(); });

  function showSound(on) {
    var b = $("d-soundBtn"); b.textContent = on ? "🔔" : "🔕"; b.setAttribute("aria-pressed", on ? "true" : "false");
  }
  $("d-soundBtn").addEventListener("click", function () {
    var on = window.__asobi.soundOn = !window.__asobi.soundOn; showSound(on);
    if (on) { ensureAudio(); tone(784, 0, .3, "triangle", .2); }
  });
  $("d-songBtn").addEventListener("click", showSongs);

  window.Asobi.register({
    id: "dance",
    name: "とんとん ダンス",
    card: (function () {
      function one(kind, x, y, s, late, main, dark) {
        return '<g transform="translate(' + (x - 60 * s) + " " + (y - 160 * s) + ") scale(" + s + ')"><g class="d-one d-good"><g class="dc-hop" style="animation-delay:-' + late + 's">' + animal(kind, main, dark, 145, 145) + "</g></g></g>";
      }
      return '<svg class="menu-scene" viewBox="0 0 300 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
        '<rect x="-600" y="-600" width="1500" height="1560" fill="#24509a"/><path d="M-600 214Q-200 178 80 208T360 204T900 212V960H-600Z" fill="#e6f2ff"/>' +
        [[34, 40, 0], [92, 22, 2], [150, 44, 1], [208, 20, 3], [266, 42, 0], [-40, 24, 1], [340, 26, 2]].map(function (m) {
          return '<g transform="translate(' + m[0] + " " + m[1] + ') scale(.8)">' + MARKS.star(SONGS[0].tint[m[2]]) + "</g>";
        }).join("") +
        one("frog", 58, 236, .96, 0, "#4fbb5c", "#319a42") + one("sheep", 242, 236, .96, .56, "#fff", "#ffd9bd") + one("star", 150, 244, 1.12, .28) +
        '<g transform="translate(71 246) scale(.72)">' + drumArt(SONGS[0]).replace("<svg", '<svg width="220" height="156"').replace(/<ellipse id="d-ring"[^>]*>/, "").replace(' id="d-body"', "") + "</g></svg>";
    })(),
    note: 990,
    enter: enter,
    leave: leave,
    soundButton: "d-soundBtn",
    showSound: showSound
  });
})();

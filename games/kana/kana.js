/* おさかな あいうえお。画面（HTML）を置いてから、遊びを動かす */
window.Asobi.mount([
  '<section id="screen-kana" hidden aria-label="おさかな あいうえお">',
  '  <div id="k-scenes" aria-hidden="true"></div>',
  '  <div id="k-air" aria-hidden="true"></div>',
  '  <div id="k-sea"></div>',
  '  <div id="k-fx" aria-hidden="true"></div>',
  '  <div id="k-head">',
  '    <div id="k-btns">',
  '      <button class="c-round-btn" id="k-replayBtn" type="button" aria-label="もういちど きく">🔊</button>',
  '      <button class="c-round-btn" id="k-soundBtn" type="button" aria-label="おと の オンオフ" aria-pressed="true">🔔</button>',
  '    </div>',
  '    <div id="k-rows" role="img" aria-label="できた ぎょう"></div>',
  '  </div>',
  '  <div id="k-tray">',
  '    <div id="k-prompt" role="status" aria-live="polite"></div>',
  '    <div id="k-slots"></div>',
  '  </div>',
  '  <div id="k-cheer" hidden></div>',
  '  <div class="c-overlay" id="k-finale" hidden>',
  '    <div id="k-finaleTitle">ぜんぶ できた！<br>すごいぞ！</div>',
  '    <div id="k-board"></div>',
  '    <button class="c-big-btn" id="k-againBtn" type="button">もういっかい</button>',
  '  </div>',
  '</section>'
].join("\n"));

(function () {
  "use strict";

  /* ---------- おさかな あいうえお ----------
     文字を付けた魚を、あ から ん まで順番に捕まえる遊び。
     ・いまの行が残り2ひきになったら、次の行の魚が泳いで入ってくる
     ・順番どおりなら喜んで上へ帰る（HAPPY）。違う魚は逃げる（FLEE）
     ・1行そろったらお祝い（CHEER）をして、海の景色が変わる */

  var ROWS = ["あいうえお", "かきくけこ", "さしすせそ", "たちつてと", "なにぬねの",
              "はひふへほ", "まみむめも", "やゆよ", "らりるれろ", "わをん"];
  var ROW_COLORS = ["#e8384f", "#e0641a", "#a87400", "#2f8f3a", "#0c8a86",
                    "#1f74d1", "#5a55d6", "#8f43c4", "#cc3a92", "#b8472f"];
  var REFILL_AT = 2;      /* いまの行がこの数まで減ったら、次の行を入れる */

  var FLEE_WORDS = ["ちがうよ ぼくじゃないよ！", "おっと あぶない！", "わたしじゃ ないよ〜", "にげろ〜！",
                    "つかまらないよ〜", "まだ ぼくの ばんじゃ ないよ"];
  var HAPPY_WORDS = ["やったー！", "みつかっちゃった！", "うれしい！", "ありがとう！", "わーい！", "だいせいかい！"];
  var CHEER_WORDS = ["すごいぞ！", "やったね！", "かっこいい！", "だいせいこう！", "てんさい！"];

  /* ---------- 小さい道具 ---------- */
  var reducedMotion = false;
  try { reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
  function $(id) { return document.getElementById(id); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function make(cls, html, parent) {
    var d = document.createElement("div");
    d.className = cls; d.innerHTML = html || "";
    if (parent) parent.appendChild(d);
    return d;
  }
  /* 同じものが続かないように、山札から1つずつ引く */
  function deck(n) {
    var cards = [], last = -1;
    return function () {
      if (!cards.length) {
        for (var i = 0; i < n; i++) cards.push(i);
        cards.sort(function () { return Math.random() - 0.5; });
        if (n > 1 && cards[cards.length - 1] === last) cards.unshift(cards.pop());
      }
      return (last = cards.pop());
    };
  }
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function kata(s) { /* 読み上げは カタカナで渡す（「は」「へ」を わ・え と読まれないように） */
    return s.replace(/[ぁ-ん]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) + 96); });
  }

  /* ---------- 魚の絵 ----------
     viewBox 0 0 140 110、右向き。まんなか (70,55) に文字の丸が乗る */
  var uid = 0;
  function face(x, y, r) {
    r = r || 7;
    return '<g class="k-eye"><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff"/>' +
      '<circle cx="' + (x + 1.5) + '" cy="' + y + '" r="' + r * .62 + '" fill="#26202b"/>' +
      '<circle cx="' + (x + 3) + '" cy="' + (y - 2) + '" r="' + r * .24 + '" fill="#fff"/></g>' +
      '<path class="k-smile-eye" d="M' + (x - r) + ' ' + (y + 2) + 'q' + r + ' ' + -r * 1.5 + ' ' + r * 2 + ' 0" fill="none" stroke="#26202b" stroke-width="3.4" stroke-linecap="round"/>' +
      '<ellipse cx="' + (x - 2) + '" cy="' + (y + 13) + '" rx="5" ry="3" fill="#ff6f8f" opacity=".6"/>';
  }
  function mouth(x, y) {
    return '<path class="k-mouth" d="M' + x + ' ' + y + 'q-5 5 -10 1" fill="none" stroke="#26202b" stroke-width="2.6" stroke-linecap="round"/>' +
      '<ellipse class="k-mouth-o" cx="' + (x - 3) + '" cy="' + (y + 1) + '" rx="3.6" ry="4.6" fill="#7a2233"/>' +
      '<path class="k-mouth-w" d="M' + (x + 1) + ' ' + (y - 2) + 'q-6 1 -12 0q1 10 7 9q5 -1 5 -9Z" fill="#a8263f"/>';
  }
  /* ふつうの魚。o: c 体、d ひれ、b おなか、ry 体の高さ、tail/top/bottom ひれの形、mark もよう */
  function fish(o) {
    var id = "kf" + (++uid), ry = o.ry || 33, bottomY = 55 + ry;
    var body = o.body || 'M26 55C34 ' + (55 - ry * 1.05) + ' 84 ' + (55 - ry * 1.3) + ' 112 ' + (55 - ry * .42) +
      'Q126 55 112 ' + (55 + ry * .42) + 'C84 ' + (55 + ry * 1.3) + ' 34 ' + (55 + ry * 1.05) + ' 26 55Z';
    return '<clipPath id="' + id + '"><path d="' + body + '"/></clipPath>' +
      '<g class="k-tail"><path d="' + (o.tail || 'M34 55C20 48 14 30 4 28Q10 55 4 82C14 80 20 62 34 55Z') + '" fill="' + o.d + '"/></g>' +
      '<path d="' + (o.top || 'M46 ' + (60 - ry) + 'Q58 ' + (32 - ry) + ' 92 ' + (58 - ry) + 'L88 ' + (68 - ry) + 'Z') + '" fill="' + o.d + '"/>' +
      '<path class="k-fin" d="' + (o.bottom || 'M56 ' + (bottomY - 6) + 'Q52 ' + (bottomY + 14) + ' 72 ' + (bottomY + 12) + 'L82 ' + (bottomY - 5) + 'Z') + '" fill="' + o.d + '"/>' +
      '<path d="' + body + '" fill="' + o.c + '"/>' +
      '<g clip-path="url(#' + id + ')">' + (o.mark || '') +
      '<path d="M10 ' + (55 + ry * .45) + 'Q70 ' + (55 + ry * .95) + ' 130 ' + (55 + ry * .3) + 'V110H10Z" fill="' + (o.b || '#fff') + '" opacity="' + (o.bo || .35) + '"/>' +
      '<path d="M34 ' + (55 - ry * .55) + 'Q74 ' + (55 - ry * 1.12) + ' 106 ' + (55 - ry * .5) + '" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".4"/></g>' +
      face(o.ex || 104, o.ey || 47) + mouth(o.mx || 117, o.my || 62);
  }
  var KINDS = [
    /* くまのみ */ function () { return fish({ c: "#ff7b2e", d: "#ff9b45",
      mark: '<path d="M86 10q12 45 0 90h10q12 -45 0 -90ZM38 10q12 45 0 90h12q10 -45 0 -90Z" fill="#fff" stroke="#3b2430" stroke-width="2.5"/>' }); },
    /* なんようはぎ */ function () { return fish({ c: "#2f6df0", d: "#ffd21f", ry: 32, b: "#7fb4ff",
      mark: '<path d="M24 52Q60 12 98 34Q70 34 58 58Q44 76 24 62Z" fill="#16255e"/>',
      top: 'M42 28Q70 4 98 30L90 38Z', bottom: 'M50 82Q70 104 94 80L86 74Z' }); },
    /* ふぐ */ function () {
      var s = "";
      for (var i = 0; i < 14; i++) { var a = i / 14 * 6.283, x = 70 + Math.cos(a) * 42, y = 55 + Math.sin(a) * 40;
        s += '<path d="M' + (x - Math.sin(a) * 5) + ' ' + (y + Math.cos(a) * 5) + 'L' + (x + Math.cos(a) * 9) + ' ' + (y + Math.sin(a) * 9) + 'L' + (x + Math.sin(a) * 5) + ' ' + (y - Math.cos(a) * 5) + 'Z" fill="#e8b93c"/>'; }
      return s + fish({ c: "#ffd766", d: "#f2a93b", bo: .85, b: "#fff7e0", ry: 40,
        body: 'M28 55a42 40 0 1 0 84 0a42 40 0 1 0 -84 0Z', top: 'M54 18Q62 2 80 16Z', bottom: 'M60 92Q66 106 80 94Z',
        tail: 'M34 55C22 50 18 40 8 40Q12 55 8 70C18 70 22 60 34 55Z',
        mark: '<g fill="#c98a28" opacity=".75"><circle cx="46" cy="32" r="5"/><circle cx="62" cy="24" r="4"/><circle cx="80" cy="25" r="5"/><circle cx="40" cy="48" r="4"/></g>', ex: 101, ey: 45, mx: 111, my: 60 }); },
    /* えんぜるふぃっしゅ */ function () { return fish({ c: "#fff3c4", d: "#ffc83d", bo: .5,
      body: 'M30 55Q62 14 92 24Q122 44 120 57Q112 78 92 87Q62 96 30 55Z',
      top: 'M50 34Q56 4 34 0Q76 0 96 28Z', bottom: 'M50 76Q56 106 34 110Q76 110 96 82Z',
      mark: '<path d="M88 0q10 55 0 110h9q12 -55 0 -110ZM42 0q8 55 0 110h11q8 -55 0 -110Z" fill="#3a3550"/>', ex: 107, ey: 48, mx: 119, my: 62 }); },
    /* たい */ function () { return fish({ c: "#f2536a", d: "#ff8c97", b: "#ffe1e1", bo: .7, ry: 35,
      top: 'M38 32L46 12L56 20L64 6L74 16L84 6L98 30Z',
      mark: '<g fill="#7fe3ff"><circle cx="44" cy="40" r="2.6"/><circle cx="56" cy="29" r="2.6"/><circle cx="72" cy="25" r="2.6"/><circle cx="88" cy="28" r="2.6"/><circle cx="40" cy="56" r="2.6"/></g>' }); },
    /* かつお */ function () { return fish({ c: "#3f6f9e", d: "#2b4e78", b: "#f2f8ff", bo: .95, ry: 28,
      tail: 'M32 55C22 48 18 26 2 20Q14 55 2 90C18 84 22 62 32 55Z',
      mark: '<g fill="none" stroke="#24405f" stroke-width="3"><path d="M30 74Q70 90 112 70M30 67Q70 82 114 64"/></g>' }); },
    /* ちょうちょううお */ function () { return fish({ c: "#ffdf2b", d: "#ffb61f", ry: 38, b: "#fff",
      mark: '<path d="M96 0q18 50 4 110h13q10 -55 0 -110Z" fill="#3a3148"/><g stroke="#f08a1c" stroke-width="3" fill="none"><path d="M36 26L92 96M52 14L100 74M28 44L70 98"/></g>',
      ex: 105, ey: 46 }); },
    /* べら */ function () { return fish({ c: "#1fc7a6", d: "#ff6fae", b: "#d6ffe9", ry: 30,
      top: 'M36 34Q66 8 102 34L96 42Z', bottom: 'M40 74Q66 104 98 76L90 70Z',
      tail: 'M36 55C24 42 14 24 4 34Q18 55 4 76C14 86 24 68 36 55Z',
      mark: '<path d="M20 44Q70 22 124 46M20 62Q70 88 124 62" fill="none" stroke="#ff8ec2" stroke-width="6"/>' }); },
    /* まんぼう */ function () { return fish({ c: "#a9bccd", d: "#7f97ad", b: "#f4faff", bo: .75, ry: 38,
      body: 'M34 32Q74 6 106 34Q124 55 106 76Q74 104 34 78Q26 55 34 32Z',
      top: 'M44 30Q44 2 58 -2Q72 6 72 24Z', bottom: 'M44 80Q44 108 58 112Q72 104 72 86Z',
      tail: 'M40 30Q14 34 22 42Q12 48 21 55Q12 62 22 68Q14 76 40 80Z' }); },
    /* くじら */ function () { return '<path class="k-spout" d="M82 14Q80 2 70 3M82 14Q84 2 94 3" fill="none" stroke="#d9f6ff" stroke-width="5" stroke-linecap="round"/>' +
      fish({ c: "#3b63b8", d: "#2c4c94", b: "#eaf4ff", bo: 1, ry: 38,
      body: 'M22 48Q42 50 50 34Q64 14 92 18Q126 24 124 60Q120 92 80 92Q38 92 22 48Z',
      top: 'M60 24Q64 20 68 22Z', bottom: 'M60 82Q50 104 66 106Q82 102 84 86Z',
      tail: 'M32 56C28 40 26 34 16 38Q4 26 4 40Q6 52 20 54Q24 62 32 56Z', ex: 106, ey: 50, mx: 121, my: 67 }); },
    /* いるか */ function () { return fish({ c: "#5aa9e6", d: "#3d86c6", b: "#ffffff", bo: .9, ry: 30,
      body: 'M22 60Q44 22 84 24Q108 26 114 46Q132 48 134 55Q132 62 114 62Q98 86 68 84Q38 82 22 60Z',
      top: 'M56 30Q54 8 42 4Q74 4 82 28Z', bottom: 'M66 80Q56 100 68 104Q82 98 86 78Z',
      tail: 'M32 64C22 60 18 44 4 44Q10 58 6 62Q4 74 4 82C18 80 24 72 32 64Z', ex: 102, ey: 44, mx: 122, my: 58 }); },
    /* うみがめ */ function () { return '<path class="k-tail" d="M34 66L16 74L32 78Z" fill="#6cbf5a"/>' +
      '<path class="k-fin" d="M50 80Q34 104 50 108Q66 100 70 84Z" fill="#6cbf5a"/><path class="k-fin" d="M88 80Q92 106 110 104Q112 92 102 76Z" fill="#7ed06b"/>' +
      '<path d="M92 66Q98 36 114 34Q134 36 132 54Q128 70 100 78Z" fill="#7ed06b"/>' +
      '<path d="M26 74Q30 14 70 14Q108 14 112 74Q70 94 26 74Z" fill="#2f8f63"/>' +
      '<path d="M46 26L58 38L46 56L30 54M94 28L82 38L94 56L110 56M58 38H82M46 56L54 84M94 56L86 84" fill="none" stroke="#8fe0a6" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M24 72Q70 94 114 72Q114 82 104 84Q70 96 34 84Q24 82 24 72Z" fill="#ffe08a"/>' + face(118, 46, 6) + mouth(130, 59); }
  ];
  function fishSvg(kind) {
    return '<svg viewBox="0 0 140 110" aria-hidden="true">' + KINDS[kind]() + '</svg>';
  }

  /* ---------- 海の景色 ----------
     海底は 390x300 の絵を横に並べる。top/mid/low 水の色、far 遠くの山、sand 砂、d かざり */
  function kelp(x, h, c, dly) {
    var y = 214, s = h / 4;
    return '<g class="k-sway" style="animation-delay:-' + (dly || 0) + 's"><path d="M' + x + ' ' + y + 'q-16 ' + -s / 2 + ' 0 ' + -s + 't0 ' + -s + 't0 ' + -s + 't0 ' + -s + '" fill="none" stroke="' + c + '" stroke-width="13" stroke-linecap="round"/></g>';
  }
  function coral(x, y, s, c) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" fill="none" stroke="' + c + '" stroke-width="13" stroke-linecap="round"><path d="M0 0V-62M0 -20Q-28 -24 -28 -52M0 -34Q26 -36 26 -70M-28 -40Q-42 -44 -42 -60M26 -54Q40 -56 40 -74"/></g>';
  }
  function brain(x, y, r, c, l) {
    return '<path d="M' + (x - r) + ' ' + y + 'a' + r + ' ' + r * .9 + ' 0 0 1 ' + 2 * r + ' 0Z" fill="' + c + '"/><path d="M' + (x - r * .6) + ' ' + (y - r * .3) + 'q' + r * .3 + ' ' + -r * .4 + ' ' + r * .6 + ' 0t' + r * .6 + ' 0" fill="none" stroke="' + l + '" stroke-width="5" stroke-linecap="round"/>';
  }
  function rock(x, y, w, h, c, l) {
    return '<path d="M' + x + ' ' + y + 'l' + w * .2 + ' ' + -h * .8 + 'l' + w * .3 + ' ' + -h * .2 + 'l' + w * .32 + ' ' + h * .35 + 'l' + w * .18 + ' ' + h * .65 + 'Z" fill="' + c + '"/><path d="M' + (x + w * .2) + ' ' + (y - h * .8) + 'l' + w * .3 + ' ' + -h * .2 + 'l' + -w * .08 + ' ' + h * .5 + 'Z" fill="' + l + '"/>';
  }
  function hoshi(x, y, r, c) {
    var p = "";
    for (var i = 0; i < 10; i++) { var a = i * .6283 - 1.57, q = i % 2 ? r * .52 : r; p += (i ? "L" : "M") + (x + Math.cos(a) * q).toFixed(1) + " " + (y + Math.sin(a) * q * .8).toFixed(1); }
    return '<path d="' + p + 'Z" fill="' + c + '" stroke="' + c + '" stroke-width="7" stroke-linejoin="round"/>';
  }
  function crystal(x, y, s, a, b) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-14 0L-18 -52L0 -80L18 -52L14 0Z" fill="' + a + '"/><path d="M0 -80L18 -52L14 0H0Z" fill="' + b + '"/><path d="M14 0L20 -34L34 -46L44 -28L34 0Z" fill="' + a + '"/><path d="M-14 0L-22 -26L-34 -32L-42 -18L-32 0Z" fill="' + b + '"/></g>';
  }
  var SHIP = '<g transform="rotate(-9 200 170)"><path d="M112 122H300L280 206H142Z" fill="#7a4b2c"/><path d="M112 122H300L296 138H118Z" fill="#a56a3e"/><path d="M130 160H292M136 182H286" stroke="#5f3820" stroke-width="4"/><path d="M196 122V18M196 34H252L240 62L254 92H196" stroke="#5f3820" stroke-width="7" fill="#f3e6c8"/><g fill="#ffe9a0" stroke="#5f3820" stroke-width="5"><circle cx="160" cy="156" r="10"/><circle cx="206" cy="156" r="10"/><circle cx="252" cy="156" r="10"/></g></g>';
  var CHEST = '<path d="M306 190v-26h54v26Z" fill="#a0602c"/><path d="M306 162q0 -20 27 -20t27 20Z" fill="#c47c3c"/><path d="M306 160h54v7h-54Z" fill="#ffd84d"/><circle cx="333" cy="168" r="6" fill="#ffd84d"/>';
  var PALACE = '<path d="M118 196V104H272V196Z" fill="#ff5f6d"/><path d="M96 108Q130 100 142 72H248Q260 100 294 108Z" fill="#1f9f94"/><path d="M144 74Q164 68 170 46H220Q226 68 246 74Z" fill="#28bfae"/><path d="M174 196V146Q195 118 216 146V196Z" fill="#7a2453"/><path d="M118 118H272" stroke="#ffd84d" stroke-width="8"/><g fill="#ffe88a"><circle cx="146" cy="146" r="11"/><circle cx="244" cy="146" r="11"/><circle cx="195" cy="40" r="8"/></g>';
  var ICE = '<path d="M10 200L30 120L70 96L104 134L118 200Z" fill="#f4fdff"/><path d="M70 96L104 134L118 200H76Z" fill="#c4e9f8"/><path d="M262 200L276 146L316 110L352 140L372 200Z" fill="#f4fdff"/><path d="M316 110L352 140L372 200H322Z" fill="#c4e9f8"/>';
  var SCENES = [
    { bg: "#a5f5e3,#3fc9dc 55%,#169fc9", far: "#2fb2cd", sand: "#ffe3a3", d: function () { return coral(58, 196, .9, "#ff8a7a") + kelp(330, 96, "#3fae6a", 1) + kelp(352, 66, "#5cc97c", 2) + hoshi(262, 206, 15, "#ff9d42") + brain(130, 200, 24, "#ffb7c9", "#f286a3"); } },
    { bg: "#6fdcf7,#2a9be6 55%,#1467bd", far: "#2385cf", sand: "#ffd5b8", d: function () { return coral(48, 198, 1.25, "#ff5f8c") + coral(322, 198, 1.35, "#ff9a3d") + brain(196, 206, 34, "#c98bff", "#a262e0") + coral(122, 200, .8, "#ffd447") + brain(262, 202, 20, "#6fe0c0", "#38b892"); } },
    { bg: "#d2f5a0,#53c08e 50%,#127a6c", far: "#2f9f80", sand: "#c9b77a", d: function () { return kelp(28, 170, "#1d7a45", 0) + kelp(62, 120, "#2f9a55", 1) + kelp(140, 88, "#1d7a45", 2) + kelp(300, 130, "#2f9a55", 1.5) + kelp(338, 184, "#1d7a45", .6) + kelp(370, 110, "#46b566", 2.4) + rock(196, 208, 74, 42, "#5f7f6c", "#86a78f"); } },
    { bg: "#69c4e0,#2d7fae 55%,#174f80", far: "#25699a", sand: "#d8c190", d: function () { return SHIP + CHEST + kelp(40, 90, "#2f8a5a", 1) + kelp(68, 56, "#48a872", 2); } },
    { bg: "#f0fdff,#a5def5 50%,#5cb3e2", far: "#8dd0ee", sand: "#eefaff", d: function () { return ICE + hoshi(196, 208, 13, "#ff9fb8") + rock(150, 206, 40, 30, "#a9dcf1", "#ffffff"); } },
    { bg: "#ffd27a,#f57f74 48%,#96498f", far: "#b45a92", sand: "#f0b58c", d: function () { return rock(18, 208, 118, 88, "#74406f", "#9b5a88") + coral(300, 200, 1.2, "#ffcf4a") + coral(244, 202, .8, "#ff6f91") + hoshi(180, 208, 13, "#fff0b0"); } },
    { bg: "#5f8fdc,#3850a4 50%,#212c6c", far: "#34479a", sand: "#6d6fb8", d: function () { return crystal(66, 204, 1.25, "#8ff0ff", "#4fbdf0") + crystal(318, 204, 1.45, "#ffb0f0", "#d873e0") + crystal(196, 208, .8, "#fff3a0", "#f2c94c"); } },
    { bg: "#35509f,#1f2f74 50%,#121b4a", far: "#2a3c86", sand: "#4b5798", night: true, d: function () { return coral(56, 200, 1.1, "#7ce0ff") + coral(334, 200, 1.2, "#c39bff") + brain(196, 208, 28, "#5fd6b4", "#b7ffe6") + kelp(120, 90, "#3b7fb0", 1) + kelp(270, 70, "#3b7fb0", 2); } },
    { bg: "#1c5f8c,#0f3560 50%,#0a1c3d", far: "#164870", sand: "#2f4a72", night: true, d: function () { return rock(26, 208, 90, 74, "#23395e", "#3b5a86") + rock(272, 210, 100, 92, "#23395e", "#3b5a86") + '<g stroke="#7fd8c0" stroke-width="5" fill="none"><path d="M160 212Q156 170 170 150M212 214Q222 176 206 156"/></g><g fill="#fff2a0"><circle cx="171" cy="146" r="11"/><circle cx="205" cy="152" r="11"/><circle cx="74" cy="130" r="7"/><circle cx="326" cy="112" r="7"/></g>'; } },
    { bg: "#ffc4e0,#c184ee 50%,#6a55d8", far: "#a06fe4", sand: "#ffe6c0", d: function () { return PALACE + coral(44, 200, 1.05, "#ff7fb0") + coral(346, 200, 1.05, "#ffd447"); } }
  ];
  function sceneHtml(s) {
    var u = window.Asobi.u(), n = Math.ceil(W / (390 * u)) + 1; n += (n + 1) % 2;
    var strip = '<svg viewBox="0 0 390 300" preserveAspectRatio="none"><path d="M0 150Q50 96 104 132T214 112T312 128T390 150V300H0Z" fill="' + s.far + '"/>' + s.d() +
      '<path d="M0 204Q66 184 130 200T262 200T390 204V300H0Z" fill="' + s.sand + '"/><path d="M34 226q22 -8 44 0M172 222q24 -8 48 0M300 228q20 -8 40 0" fill="none" stroke="#000" opacity=".1" stroke-width="5" stroke-linecap="round"/></svg>';
    var out = "";
    for (var i = 0; i < n; i++) out += strip;
    var sky = '<svg class="k-rays" viewBox="0 0 100 100" preserveAspectRatio="none"><g fill="#fff" opacity="' + (s.night ? .07 : .2) + '"><path d="M14 0H26L10 82H-14Z"/><path d="M42 0H50L46 70H24Z"/><path d="M68 0H84L98 88H70Z"/></g></svg>';
    return sky + '<div class="k-floor">' + out + "</div>";
  }

  /* ---------- 状態 ---------- */
  var sea = $("k-sea"), fx = $("k-fx"), scenes = $("k-scenes"), air = $("k-air"), cheerEl = $("k-cheer"), finale = $("k-finale");
  var phase = "start";                   /* start | playing | cheering | finale */
  var row = 0, idx = 0;                  /* いま探している行と文字 */
  var addedRow = -1;                     /* どの行の魚まで入れたか */
  var wrong = 0, lastHit = 0, hinted = false;
  var swim = [], rowKinds = {};
  var W = 390, H = 844, size = 118, area = { l: 0, r: 0, t: 0, b: 0 };
  var raf = 0, prev = 0;
  var nextKind = deck(KINDS.length);

  function measure() {
    var host = $("screen-kana"), u = window.Asobi.u();
    W = host.clientWidth || 390; H = host.clientHeight || 844;
    size = Math.min(118 * u, W * .31);
    var side = Math.max(0, (W - 760 * u) / 2);
    area = { l: side + size * .52, r: W - side - size * .52, t: 116 * u + size * .4, b: H - 142 * u - size * .42 };
    host.style.setProperty("--fish", size + "px");
  }

  /* ---------- 音 ---------- */
  var ctx = null;
  function ensureAudio() {
    if (!ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (AC) ctx = new AC(); }
    if (ctx && ctx.state === "suspended") ctx.resume();
  }
  function tone(from, at, dur, type, vol, to) {
    if (!window.__asobi.soundOn || !ctx || window.__asobi.screen !== "kana") return;
    var t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(from, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || .14, t + .02);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + .05);
  }
  var SCALE = [523, 587, 659, 784, 880];
  function chord(list, step) { list.forEach(function (f, i) { tone(f, i * step, .4, "triangle", .17); }); }

  /* ---------- 読み上げ ---------- */
  var seq = 0;
  function speak(text) {
    var can = function () { return window.__asobi.soundOn && window.__asobi.screen === "kana" && "speechSynthesis" in window; };
    if (!can()) return;
    var my = ++seq;
    speechSynthesis.cancel();
    /* cancel 直後の speak を飲み込むブラウザがあるので少し待つ */
    setTimeout(function () {
      if (my !== seq || !can()) return;
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "ja-JP"; u.rate = 1; u.pitch = 1.2;
      speechSynthesis.speak(u);
    }, 70);
  }

  /* ---------- つぶ（星・ハート・音符・あわ） ---------- */
  var SHAPES = {
    star: ["#ffd63d", "#ff8fb1", "#8ff0ff", "#fff"], heart: ["#ff5f8c", "#ff9fc0", "#ff7a59"],
    note: ["#fff", "#ffe15c", "#9ff5d4"], bubble: ["#fff"]
  };
  function shape(kind, c) {
    if (kind === "star") return '<svg viewBox="0 0 24 24"><path d="M12 1.5l3.1 6.9 7.4.8-5.5 5 1.5 7.4L12 17.9l-6.5 3.7L7 14.2 1.5 9.2l7.4-.8Z" fill="' + c + '"/></svg>';
    if (kind === "heart") return '<svg viewBox="0 0 24 24"><path d="M12 22C2 14 1 9 2.500 6 5 1.500 10 2.500 12 7c2-4.500 7-5.500 9.500-1C23 9 22 14 12 22Z" fill="' + c + '"/></svg>';
    if (kind === "note") return '<svg viewBox="0 0 24 24"><path d="M9 3l12-2v15a4 3.400 0 1 1-3-3.300V6.500L12 7.500V19a4 3.400 0 1 1-3-3.300Z" fill="' + c + '"/></svg>';
    return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#fff" fill-opacity=".28" stroke="#fff" stroke-width="2"/><path d="M6.500 10q1-4 5-4.500" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/></svg>';
  }
  function bit(kind, x, y, px, frames, opt) {
    var p = make("k-bit", shape(kind, pick(SHAPES[kind])), fx);
    p.style.cssText = "left:" + x + "px;top:" + y + "px;width:" + px + "px;height:" + px + "px";
    opt.fill = "both";
    p.animate(frames, opt).onfinish = function () { p.remove(); };
  }
  function burst(x, y, kind, n, reach) {
    if (reducedMotion) return;
    for (var i = 0; i < n; i++) {
      var a = i / n * 6.283 + rand(-.3, .3), d = size * rand(.6, 1) * (reach || 1);
      bit(kind, x, y, size * rand(.16, .28), [
        { transform: "translate(-50%,-50%) scale(.3)", opacity: 1 },
        { transform: "translate(calc(-50% + " + Math.cos(a) * d + "px),calc(-50% + " + Math.sin(a) * d + "px)) scale(1) rotate(" + rand(-90, 90) + "deg)", opacity: 1, offset: .6 },
        { transform: "translate(calc(-50% + " + Math.cos(a) * d * 1.2 + "px),calc(-50% + " + (Math.sin(a) * d * 1.2 - size * .2) + "px)) scale(.5) rotate(" + rand(-180, 180) + "deg)", opacity: 0 }
      ], { duration: rand(700, 1050), easing: "ease-out" });
    }
  }
  function trail(x, y, kind, n, ms) { /* 上へ帰る道に続くつぶ */
    if (reducedMotion) return;
    for (var i = 0; i < n; i++) (function (i) {
      later(function () {
        var yy = y - (y + size) * (i / n), dx = rand(-.3, .3) * size;
        bit(kind, x + dx, yy, size * rand(.13, .25), [
          { transform: "translate(-50%,-50%) scale(.4)", opacity: 0 },
          { transform: "translate(-50%,-50%) scale(1)", opacity: 1, offset: .25 },
          { transform: "translate(-50%,40%) scale(.6)", opacity: 0 }], { duration: 850, easing: "ease-out" });
      }, ms * i / n);
    })(i);
  }
  function say(x, y, text, cls) { /* ふきだし。画面からはみ出さない所に出す */
    var b = make("k-say " + (cls || ""), "", fx);
    b.textContent = text;
    var hw = b.offsetWidth / 2 + 8;
    b.style.left = Math.max(hw, Math.min(W - hw, x)) + "px";
    b.style.top = Math.max(area.t - size * .1, y - size * .62) + "px";
    b.animate([
      { transform: "translate(-50%,-60%) scale(.3)", opacity: 0 },
      { transform: "translate(-50%,-100%) scale(1.1)", opacity: 1, offset: .14 },
      { transform: "translate(-50%,-100%) scale(1)", opacity: 1, offset: .22 },
      { transform: "translate(-50%,-100%) scale(1)", opacity: 1, offset: .85 },
      { transform: "translate(-50%,-120%) scale(.9)", opacity: 0 }
    ], { duration: cls ? 1150 : 1700, fill: "both" }).onfinish = function () { b.remove(); };
  }

  /* ---------- 魚を入れる・泳がせる ---------- */
  function addFish(r, i, delay) {
    var ch = ROWS[r][i], kind = nextKind();
    (rowKinds[r] = rowKinds[r] || [])[i] = kind;
    var el = document.createElement("button");
    el.type = "button"; el.className = "k-f"; el.setAttribute("aria-label", ch);
    el.style.setProperty("--c", ROW_COLORS[r]);
    el.innerHTML = '<span class="k-glow"></span><span class="k-a"><span class="k-flip">' + fishSvg(kind) + '</span><span class="k-l">' + ch + '</span></span>';
    var left = i % 2 === 0;
    var f = { el: el, anim: el.querySelector(".k-a"), flip: el.querySelector(".k-flip"), ch: ch, r: r, i: i, kind: kind,
      x: left ? -size : W + size, y: area.t + (area.b - area.t) * ((i + .5) / ROWS[r].length + rand(-.06, .06)),
      vx: left ? 1 : -1, vy: 0, dir: left ? 1 : -1, face: left ? 1 : -1, sway: rand(1.5, 2.6), wait: delay || 0, state: "enter", t: rand(0, 6) };
    goal(f);
    f.gx = left ? rand(area.l, (area.l + area.r) / 2) : rand((area.l + area.r) / 2, area.r); f.gy = f.y;
    el.addEventListener("click", function (e) { if (e.detail === 0) hit(f); }); /* キーボードと読み上げ機能から */
    sea.appendChild(el); swim.push(f); place(f);
  }
  function addRow(r) {
    if (r >= ROWS.length || r <= addedRow) return;
    addedRow = r;
    for (var i = 0; i < ROWS[r].length; i++) addFish(r, i, i * .16);
  }
  /* 次の行き先。上下にも大きく動くよう、3回に2回は今いる高さの反対側を選ぶ。速さも毎回変える */
  function goal(f) {
    var mid = (area.t + area.b) / 2, far = Math.random() < .67;
    f.gx = rand(area.l, area.r);
    f.gy = !far ? rand(area.t, area.b) : f.y > mid ? rand(area.t, mid) : rand(mid, area.b);
    f.speed = rand(30, 68);
  }
  function place(f) {
    f.el.style.transform = "translate(" + f.x.toFixed(1) + "px," + f.y.toFixed(1) + "px) translate(-50%,-50%)";
    var tilt = Math.max(-16, Math.min(16, f.vy * .28)) * f.dir;
    f.flip.style.transform = "rotate(" + tilt.toFixed(1) + "deg) scaleX(" + (Math.abs(f.face) < .45 ? (f.dir * .45) : f.face).toFixed(2) + ")";
  }
  function step(now) {
    raf = requestAnimationFrame(step);
    var dt = Math.min(.05, (now - prev) / 1000 || 0), u = window.Asobi.u(); prev = now;
    swim.forEach(function (f) {
      if (f.state === "happy") return;
      if (f.wait > 0) { f.wait -= dt; return; }
      if (f.state === "flee") { fleeStep(f, dt); place(f); return; }
      var dx = f.gx - f.x, dy = f.gy - f.y, d = Math.hypot(dx, dy) || 1;
      var v = (f.state === "enter" ? 210 : f.speed * (reducedMotion ? .5 : 1)) * u;
      if (d < 26 * u) { if (f.state === "enter") f.state = "swim"; goal(f); }
      var k = Math.min(1, dt * (f.state === "enter" ? 5 : 1.3));
      f.vx += (dx / d * v - f.vx) * k; f.vy += (dy / d * v - f.vy) * k;
      swim.forEach(function (g) { /* 重なって押しにくくならないように離れる */
        if (g === f || g.state !== "swim") return;
        var ax = f.x - g.x, ay = (f.y - g.y) * 1.2, q = Math.hypot(ax, ay) || 1, near = size * 1.02;
        if (q < near) { f.vx += ax / q * (near - q) * dt * 5; f.vy += ay / q * (near - q) * dt * 5; }
      });
      f.t += dt; f.x += f.vx * dt; f.y += (f.vy + Math.sin(f.t * f.sway) * 24 * u) * dt;
      if (f.state === "swim") { f.x = Math.max(area.l, Math.min(area.r, f.x)); f.y = Math.max(area.t, Math.min(area.b, f.y)); }
      if (Math.abs(f.vx) > 13 * u) f.dir = f.vx > 0 ? 1 : -1;
      f.face += (f.dir - f.face) * Math.min(1, dt * 14);
      place(f);
    });
  }

  /* ---------- 違う魚は逃げる ----------
     legs は順にたどる道。[x, y, 秒, 瞬間移動か] */
  var FLEE = [
    /* ぴゅーんと遠くへ */ function (f) { return [[f.x > W / 2 ? area.l : area.r, rand(area.t, area.b), .55]]; },
    /* 画面の外へ出て、反対側から戻る */ function (f) {
      var out = f.x > W / 2 ? W + size : -size, y = rand(area.t, area.b);
      return [[out, f.y - size * .3, .42], [W - out, y, .35, true], [f.x > W / 2 ? area.l + size * .3 : area.r - size * .3, y, .8]]; },
    /* くるくる回って逃げる */ function (f) {
      f.anim.animate([{ transform: "rotate(0)" }, { transform: "rotate(" + (f.x > W / 2 ? -1080 : 1080) + "deg)" }], { duration: 750, easing: "ease-out" });
      return [[f.x > W / 2 ? area.l + size * .4 : area.r - size * .4, f.y > H / 2 ? area.t + size * .3 : area.b - size * .3, .75]]; },
    /* ぷくっとふくらんで、びっくりして逃げる */ function (f) {
      f.anim.animate([{ transform: "scale(1)" }, { transform: "scale(1.5) rotate(-7deg)", offset: .25 }, { transform: "scale(1.42) rotate(7deg)", offset: .5 }, { transform: "scale(.8)", offset: .7 }, { transform: "scale(1)" }], { duration: 900 });
      return [[f.x, f.y, .5], [f.x > W / 2 ? area.l : area.r, rand(area.t, area.b), .5]]; },
    /* 砂にもぐって、べつの所から顔を出す */ function (f) {
      var x = rand(area.l, area.r);
      return [[f.x, H + size, .45], [x, H + size, .4, true], [x, area.b - size * .1, .6]]; },
    /* 上へ飛びのいて、ひらひら降りる */ function (f) {
      return [[f.x + size * .3, area.t - size * .1, .32], [Math.min(area.r, f.x + size), area.t + size * .3, .4], [Math.max(area.l, f.x - size), area.t + size * .8, .5]]; }
  ];
  var nextFlee = deck(FLEE.length), nextWord = deck(FLEE_WORDS.length);
  function flee(f) {
    say(f.x, f.y, Math.random() < .3 ? "ぼくは「" + f.ch + "」だよ" : FLEE_WORDS[nextWord()]);
    burst(f.x, f.y, "bubble", 7, .8);
    tone(420, 0, .12, "sine", .13, 300); tone(500, .12, .4, "sine", .12, 1500);
    f.el.classList.add("k-oops");
    f.state = "flee"; f.legs = FLEE[nextFlee()](f); f.leg = 0; startLeg(f);
  }
  function startLeg(f) {
    var l = f.legs[f.leg]; f.p = 0; f.sx = f.x; f.sy = f.y;
    if (!l[3] && Math.abs(l[0] - f.x) > 4) { f.dir = l[0] > f.x ? 1 : -1; f.face = f.dir; }
  }
  function fleeStep(f, dt) {
    var l = f.legs[f.leg]; f.p = Math.min(1, f.p + dt / l[2]);
    var e = 1 - Math.pow(1 - f.p, 2.4);
    if (!l[3]) { f.x = f.sx + (l[0] - f.sx) * e; f.y = f.sy + (l[1] - f.sy) * e; }
    if (f.p < 1) return;
    f.x = l[0]; f.y = l[1];
    if (++f.leg < f.legs.length) { startLeg(f); return; }
    f.vx = f.vy = 0; f.state = "swim"; f.el.classList.remove("k-oops"); goal(f);
  }

  /* ---------- 当たった魚は喜んで、上へ帰る ----------
     up は画面の上に出るまでの長さ。frames は魚の中の動き */
  var HAPPY = [
    /* おおジャンプ */ { ms: 1700, bit: "star", frames: function (up) { return [
      { transform: "none", easing: "ease-out" }, { transform: "translateY(18%) scale(1.15,.75)", offset: .1, easing: "cubic-bezier(.2,.7,.4,1)" },
      { transform: "translateY(-110%) scale(.95,1.12) rotate(-10deg)", offset: .28, easing: "ease-in" }, { transform: "translateY(8%) scale(1.18,.78)", offset: .42, easing: "cubic-bezier(.2,.7,.4,1)" },
      { transform: "translateY(-140%) scale(.95,1.12) rotate(10deg)", offset: .6, easing: "ease-in" }, { transform: "translateY(4%) scale(1.2,.72)", offset: .74, easing: "ease-in" },
      { transform: "translateY(" + -up + "px) scale(.85,1.2)" }]; } },
    /* ちゅうがえり */ { ms: 1800, bit: "star", frames: function (up, s) {
      var out = [{ transform: "none", offset: 0 }];
      for (var i = 1; i <= 12; i++) { var a = i / 12 * 6.283; out.push({ transform: "translate(" + Math.sin(a) * s * .7 + "px," + -(1 - Math.cos(a)) * s * .6 + "px) rotate(" + -i * 30 + "deg)", offset: i / 12 * .62 }); }
      out.push({ transform: "translateY(12%) rotate(-360deg)", offset: .7, easing: "ease-in" }, { transform: "translateY(" + -up + "px) rotate(-385deg)" }); return out; } },
    /* あわに のって */ { ms: 2500, bit: "bubble", cls: "k-inbubble", frames: function (up) { return [
      { transform: "scale(1)" }, { transform: "scale(1.12) rotate(4deg)", offset: .12 }, { transform: "translate(14%,-10%) rotate(-5deg)", offset: .3 },
      { transform: "translate(-16%," + -up * .35 + "px) rotate(6deg)", offset: .55 }, { transform: "translate(14%," + -up * .7 + "px) rotate(-6deg)", offset: .8 }, { transform: "translate(0," + -up + "px)" }]; } },
    /* ロケット */ { ms: 1500, bit: "bubble", frames: function (up) { return [
      { transform: "none" }, { transform: "translateX(-5%) rotate(-4deg)", offset: .1 }, { transform: "translateX(5%) rotate(4deg)", offset: .2 }, { transform: "translateX(-5%) rotate(-4deg)", offset: .3 },
      { transform: "translate(5%,14%) scale(1.1,.88)", offset: .45, easing: "cubic-bezier(.7,0,.9,.5)" }, { transform: "translateY(" + -up + "px) scale(.78,1.35)" }]; } },
    /* ごきげんダンス */ { ms: 2200, bit: "note", frames: function (up) {
      var out = [{ transform: "none", offset: 0 }];
      for (var i = 1; i <= 6; i++) out.push({ transform: "translate(" + (i % 2 ? 24 : -24) + "%," + (i % 2 ? -14 : 0) + "%) rotate(" + (i % 2 ? 18 : -18) + "deg)", offset: i * .11, easing: "ease-in-out" });
      out.push({ transform: "translateY(6%) scale(1.1,.9)", offset: .76, easing: "ease-in" }, { transform: "translateY(" + -up + "px) rotate(12deg)" }); return out; } },
    /* だいすきハート */ { ms: 2000, bit: "heart", frames: function (up) { return [
      { transform: "scale(1)" }, { transform: "scale(1.55)", offset: .18, easing: "ease-in-out" }, { transform: "scale(1.3)", offset: .3, easing: "ease-in-out" }, { transform: "scale(1.6)", offset: .44, easing: "ease-in-out" },
      { transform: "scale(1.25)", offset: .58, easing: "ease-in" }, { transform: "translateY(" + -up + "px) scale(.8)" }]; } },
    /* ぐるぐる のぼり */ { ms: 2000, bit: "star", frames: function (up, s) {
      var out = [];
      for (var i = 0; i <= 16; i++) { var p = i / 16; out.push({ transform: "translate(" + Math.sin(p * 18.8) * s * .55 * Math.min(1, p * 4) + "px," + -up * p * p + "px) rotate(" + Math.cos(p * 18.8) * 22 * Math.min(1, p * 4) + "deg) scaleX(" + (1 - .35 * Math.abs(Math.sin(p * 18.8))) + ")", offset: p }); }
      return out; } },
    /* ともだちと いっしょ */ { ms: 2100, bit: "heart", buddies: true, frames: function (up) { return [
      { transform: "none" }, { transform: "translateY(-30%) rotate(-8deg)", offset: .18, easing: "ease-in" }, { transform: "none", offset: .32, easing: "ease-out" }, { transform: "translateY(-30%) rotate(8deg)", offset: .47, easing: "ease-in" },
      { transform: "none", offset: .6, easing: "ease-in" }, { transform: "translateY(" + -up + "px)" }]; } }
  ];
  var nextHappy = deck(HAPPY.length);
  function happy(f) {
    var h = HAPPY[nextHappy()], up = f.y + size * 1.3;
    f.state = "happy"; f.el.classList.add("k-joy"); f.el.classList.remove("k-hint", "k-oops");
    f.el.style.zIndex = 5;
    if (h.cls) f.anim.classList.add(h.cls);
    if (h.buddies) [-1, 1].forEach(function (s) { /* 小さい友だちが両わきに付く */
      var b = document.createElement("span"); b.className = "k-buddy"; b.style.left = (s < 0 ? -34 : 82) + "%"; b.innerHTML = fishSvg((f.kind + 3 + s) % KINDS.length); f.anim.appendChild(b); });
    say(f.x, f.y, pick(HAPPY_WORDS), "k-yay");
    burst(f.x, f.y, h.bit, 9);
    later(function () { burst(f.x, f.y - size * .2, "star", 6, .8); }, h.ms * .3);
    later(function () { trail(f.x, f.y, h.bit, 12, h.ms * .36); tone(600, 0, .45, "sine", .09, 1700); }, h.ms * .62);
    flyLetter(f);
    var frames = reducedMotion ? [{ opacity: 1 }, { opacity: 0 }] : h.frames(up, size);
    f.anim.animate(frames, { duration: reducedMotion ? 500 : h.ms, fill: "forwards" }).onfinish = function () { drop(f); };
  }
  function drop(f) { f.el.remove(); var i = swim.indexOf(f); if (i >= 0) swim.splice(i, 1); }
  /* 捕まえた文字は、下の箱へ飛んでいく */
  function flyLetter(f) {
    var slot = $("k-slots").children[f.i], tray = $("k-tray"), box = $("k-slots");
    f.el.querySelector(".k-l").style.visibility = "hidden";
    var x = tray.offsetLeft + box.offsetLeft + slot.offsetLeft + slot.offsetWidth / 2, y = tray.offsetTop + box.offsetTop + slot.offsetTop + slot.offsetHeight / 2;
    var g = make("k-fly", f.ch, fx); g.style.color = ROW_COLORS[f.r];
    var at = function (a, b, s) { return "translate(" + a + "px," + b + "px) translate(-50%,-50%) scale(" + s + ")"; };
    g.animate([{ transform: at(f.x, f.y, 1) }, { transform: at(f.x, f.y - size * .3, 2.1), offset: .4, easing: "ease-in" }, { transform: at(x, y, 1) }],
      { duration: reducedMotion ? 1 : 720, easing: "ease-out", fill: "both" }).onfinish = function () { g.remove(); if (slot.isConnected) slot.classList.add("k-got"); };
  }

  /* ---------- 進みぐあい ---------- */
  function renderRows() {
    $("k-rows").innerHTML = ROWS.map(function (r, i) {
      return '<i class="' + (i < row ? "k-done" : i === row ? "k-now" : "") + '" style="--c:' + ROW_COLORS[i] + '">' + r[0] + "</i>"; }).join("");
  }
  function renderTray() {
    $("k-slots").innerHTML = ROWS[row].split("").map(function (c, i) {
      return '<b class="' + (i < idx ? "k-got" : "") + '" style="--c:' + ROW_COLORS[row] + '">' + c + "</b>"; }).join("");
    showNext();
  }
  function showNext() {
    Array.prototype.forEach.call($("k-slots").children, function (s, i) { s.classList.toggle("k-next", i === idx && phase === "playing"); });
    $("k-prompt").innerHTML = "<strong style=\"color:" + ROW_COLORS[row] + "\">" + (ROWS[row][idx] || "") + "</strong> は どこかな？";
  }
  function target() { return swim.filter(function (f) { return f.r === row && f.i === idx && f.state !== "happy"; })[0]; }
  function hint(on) {
    hinted = on;
    swim.forEach(function (f) { f.el.classList.toggle("k-hint", on && f === target()); });
  }

  /* ---------- 押したとき ---------- */
  sea.addEventListener("pointerdown", function (e) {
    ensureAudio();
    if (phase !== "playing") return;
    /* 泳いでいるので、いちばん近い魚を選ぶ。押した瞬間に決める */
    var best = null, bd = 1e9;
    swim.forEach(function (f) {
      if (f.state === "happy" || f.state === "flee") return;
      var r = f.el.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - r.width / 2, (e.clientY - r.top - r.height / 2) * 1.15);
      if (d < bd) { bd = d; best = f; }
    });
    if (best && bd < size * .62) hit(best); else tone(700, 0, .1, "sine", .05, 1100);
  });
  function hit(f) {
    if (phase !== "playing" || f.state === "happy" || f.state === "flee") return;
    ensureAudio(); lastHit = Date.now();
    if (f !== target()) {
      wrong++; flee(f);
      if (navigator.vibrate) navigator.vibrate(20);
      if (wrong >= 3) { hint(true); speak("つぎは、" + kata(ROWS[row][idx]) + "、だよ"); }
      else speak(pick(["ちがうよ、ぼくじゃないよ", "おっと、あぶない", "ぼくは、" + kata(f.ch) + "、だよ", "にげろー"]));
      return;
    }
    wrong = 0; hint(false);
    tone(SCALE[f.i], 0, .3, "triangle", .2); tone(SCALE[f.i] * 1.5, .1, .35, "triangle", .13);
    if (navigator.vibrate) navigator.vibrate([15, 40, 25]);
    happy(f); idx++;
    if (idx >= ROWS[row].length) { speak(kata(f.ch) + "！"); rowDone(); return; }
    speak(kata(f.ch) + "！"); showNext();
    if (ROWS[row].length - idx <= REFILL_AT) addRow(row + 1);
  }

  /* ---------- 1行そろったお祝い ---------- */
  var nextCheer = deck(5);
  function rain(kind, n, ms) { /* 上から降る */
    if (reducedMotion) return;
    for (var i = 0; i < n; i++) bit(kind, rand(0, W), -30, size * rand(.16, .34), [
      { transform: "translateY(0) rotate(0)" }, { transform: "translate(" + rand(-60, 60) + "px," + (H + 80) + "px) rotate(" + rand(-540, 540) + "deg)" }], { duration: rand(1500, 2600), delay: rand(0, ms) });
  }
  function rise(kind, n, ms) { /* 下からわき上がる */
    if (reducedMotion) return;
    for (var i = 0; i < n; i++) bit(kind, rand(0, W), H + 30, size * rand(.16, .5), [
      { transform: "none" }, { transform: "translate(" + rand(-40, 40) + "px," + -(H + 120) + "px)" }], { duration: rand(1300, 2600), delay: rand(0, ms), easing: "ease-in" });
  }
  var CHEER = [
    /* にじ */ function () { rain("star", 34, 1400); return '<svg class="k-rainbow" viewBox="0 0 200 104"><g fill="none" stroke-width="9">' + ["#ff5f6d", "#ff9f3d", "#ffe14d", "#5fd67a", "#4fb4ff", "#a77bff"].map(function (c, i) { return '<path pathLength="1" d="M' + (6 + i * 9) + ' 104a' + (94 - i * 9) + ' ' + (94 - i * 9) + ' 0 0 1 ' + (188 - i * 18) + ' 0" stroke="' + c + '"/>'; }).join("") + '</g></svg>'; },
    /* おおきなくじら */ function () { rise("bubble", 26, 1500); return '<div class="k-bigwhale">' + fishSvg(9) + '</div>'; },
    /* あわのカーテン */ function () { rise("bubble", 56, 1300); rise("heart", 14, 1500); return ""; },
    /* うみのはなび */ function () { for (var i = 0; i < 8; i++) (function (i) { later(function () { burst(rand(W * .15, W * .85), rand(H * .15, H * .7), i % 2 ? "star" : "heart", 14, 1.6); tone(300, 0, .3, "sine", .08, 1300); }, i * 330); })(i); return ""; },
    /* おひさまと おんぷ */ function () { rain("note", 24, 1600); var p = ""; for (var i = 0; i < 12; i++) p += '<path d="M0 0L-14 -100H14Z" transform="rotate(' + i * 30 + ')"/>'; return '<svg class="k-sun" viewBox="-100 -100 200 200"><g fill="#fff27a" opacity=".6">' + p + '</g></svg>'; }
  ];
  function cheer(r, k) {
    var word = CHEER_WORDS[k], n = ROWS[r].length;
    cheerEl.innerHTML = '<div class="k-back">' + CHEER[k]() + '</div><p><span>' + ROWS[r].split("").map(function (c, i) { return '<i style="animation-delay:' + i * .09 + 's">' + c + "</i>"; }).join("") + '</span><small>かんせい！</small><em>' + word + '</em></p><div class="k-parade">' +
      ROWS[r].split("").map(function (c, i) { /* 捕まえた魚が、文字の順に並んで戻ってくる */
        var kind = (rowKinds[r] || [])[i]; if (kind === undefined) kind = (r + i * 3) % KINDS.length;
        return '<div style="--c:' + ROW_COLORS[r] + ';--i:' + i + ';--y:' + (i - (n - 1) / 2) * (i - (n - 1) / 2) * 7 + '%" class="k-joy"><span>' + fishSvg(kind) + '</span><span class="k-l">' + c + "</span></div>"; }).join("") + "</div>";
    cheerEl.style.setProperty("--c", ROW_COLORS[r]);
    cheerEl.hidden = false; sea.classList.add("k-dim");
    chord([523, 659, 784, 1047, 784, 1047, 1319], .12);
    later(function () { speak(kata(ROWS[r]) + "、かんせい！ " + (k ? word + " すごいぞ！" : word)); }, 650);
  }
  function endCheer() { cheerEl.hidden = true; cheerEl.innerHTML = ""; sea.classList.remove("k-dim"); }
  function rowDone() {
    phase = "cheering"; showNext(); $("k-prompt").textContent = ROWS[row] + " できた！";
    addRow(row + 1);
    var r = row;
    later(function () { cheer(r, r === 0 ? 0 : nextCheer()); }, 850);
    later(function () {
      endCheer(); row++; idx = 0;
      if (row >= ROWS.length) { showFinale(); return; }
      beginRow();
    }, 5100);
  }
  function beginRow() {
    phase = "playing"; wrong = 0; lastHit = Date.now();
    renderRows(); renderTray(); setScene(row); addRow(row);
    later(function () { if (phase === "playing" && idx === 0) speak(kata(ROWS[row][0]) + "は、どこかな？"); }, 500);
  }
  function setScene(r) {
    var s = SCENES[r % SCENES.length], old = Array.prototype.slice.call(scenes.children);
    var el = make("k-scene", sceneHtml(s), scenes);
    el.style.background = "linear-gradient(" + s.bg + ")";
    el.style.setProperty("--sand", s.sand);
    if (!old.length) return;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1000 }).onfinish = function () { old.forEach(function (o) { o.remove(); }); };
  }

  /* ---------- ぜんぶできた ---------- */
  function showFinale() {
    phase = "finale"; row = ROWS.length; renderRows();
    $("k-board").innerHTML = ROWS.map(function (r, i) {
      return "<div>" + r.split("").map(function (c, j) { return '<i style="--c:' + ROW_COLORS[i] + ";animation-delay:" + (i * .08 + j * .05) + 's">' + c + "</i>"; }).join("") + "</div>"; }).join("");
    finale.hidden = false;
    rain("star", 60, 3500); rise("bubble", 40, 3500);
    chord([523, 659, 784, 1047, 784, 1047, 1319, 1568], .16);
    speak("あいうえおから、んまで、ぜんぶできた！ すごいぞ！");
    later(function () { if (phase === "finale") start(0); }, 12000);
  }

  /* ---------- はじめる・やめる ---------- */
  function clearSea() {
    clearTimers(); endCheer(); finale.hidden = true;
    swim = []; rowKinds = {}; sea.innerHTML = ""; fx.innerHTML = "";
  }
  function start(r) {
    clearSea(); measure(); scenes.innerHTML = "";
    row = r || 0; idx = 0; addedRow = row - 1; phase = "playing";
    beginRow();
  }
  function run() { cancelAnimationFrame(raf); prev = performance.now(); raf = requestAnimationFrame(step); }
  function enter() {
    ensureAudio(); measure();
    if (!air.children.length && !reducedMotion) for (var i = 0; i < 9; i++) {
      var b = make("k-air-b", "", air), px = rand(6, 20);
      b.style.cssText = "left:" + rand(2, 96) + "%;width:calc(" + px + "*var(--u));height:calc(" + px + "*var(--u));animation-duration:" + rand(8, 17) + "s;animation-delay:-" + rand(0, 15) + "s";
    }
    start(0); run();
    clearInterval(idle);
    /* しばらく押せないでいたら、正しい魚を光らせて教える */
    idle = setInterval(function () { if (phase === "playing" && !hinted && Date.now() - lastHit > 9000) hint(true); }, 1000);
  }
  var idle = 0;
  function leave() { cancelAnimationFrame(raf); clearInterval(idle); clearSea(); phase = "start"; }
  window.addEventListener("resize", function () {
    if (window.__asobi.screen !== "kana") return;
    measure();
    if (row < ROWS.length) { scenes.innerHTML = ""; setScene(row); }
  });

  function showSound(on) {
    var b = $("k-soundBtn"); b.textContent = on ? "🔔" : "🔕"; b.setAttribute("aria-pressed", on ? "true" : "false");
  }
  $("k-soundBtn").addEventListener("click", function () {
    var on = window.__asobi.soundOn = !window.__asobi.soundOn; showSound(on);
    if (on) { ensureAudio(); tone(784, 0, .3, "triangle", .2); } else if ("speechSynthesis" in window) speechSynthesis.cancel();
  });
  $("k-replayBtn").addEventListener("click", function () {
    ensureAudio();
    if (phase === "playing") { speak("つぎは、" + kata(ROWS[row][idx]) + "、だよ"); hint(true); lastHit = Date.now(); }
  });
  $("k-againBtn").addEventListener("click", function () { ensureAudio(); start(0); });

  window.Asobi.register({
    id: "kana",
    name: "おさかな あいうえお",
    card: (function () {
      function f(kind, x, y, s, ch, c) {
        return '<g class="kc-swim" style="animation-delay:-' + x / 60 + 's"><g transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + KINDS[kind]() +
          '<circle cx="70" cy="55" r="24" fill="#fff"/><text x="70" y="68" font-size="36" fill="' + c + '" text-anchor="middle" font-family="M PLUS Rounded 1c,Hiragino Maru Gothic ProN,sans-serif" font-weight="800">' + ch + '</text></g></g>';
      }
      return '<svg class="menu-scene" viewBox="0 0 300 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
        '<rect x="-600" y="-600" width="1500" height="1560" fill="#3fc3e0"/><path d="M-600 316Q-200 280 80 312T360 306T900 316V960H-600Z" fill="#ffe3a3"/>' +
        coral(40, 316, .8, "#ff8a7a") + coral(262, 318, .9, "#ff9a3d") +
        f(0, 20, 26, .95, "あ", "#e8384f") + f(1, 156, 92, .95, "い", "#e8384f") + f(2, 14, 146, .95, "う", "#e8384f") + f(9, 150, 204, 1, "え", "#e8384f") + "</svg>";
    })(),
    note: 1170,
    enter: enter,
    leave: leave,
    soundButton: "k-soundBtn",
    showSound: showSound
  });
})();

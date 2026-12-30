/* お料理まぜまぜ。画面（HTML）を置いてから、遊びを動かす */
window.Asobi.mount([
  '<div class="wrap" id="screen-maze" hidden>',
  '  <div class="toprow">',
  '    <div class="bubble" id="bubble" role="status" aria-live="polite">すきな ざいりょうを えらんでね！</div>',
  '    <button class="sound-btn" id="soundBtn" type="button" aria-label="おとを けす" aria-pressed="true">🔊</button>',
  '  </div>',
  '',
  '  <div class="layout">',
  '    <section class="stage-panel" aria-label="おなべ">',
  '      <div class="pot-area" id="potArea" role="button" tabindex="0" aria-label="おなべを タップする">',
  '        <div class="steam" aria-hidden="true"><span></span><span></span><span></span></div>',
  '        <svg class="pot-svg" viewBox="0 0 340 280" aria-hidden="true">',
  '          <!-- handles -->',
  '          <ellipse cx="34" cy="118" rx="30" ry="17" fill="none" stroke="var(--pot-dark)" stroke-width="15"/>',
  '          <ellipse cx="306" cy="118" rx="30" ry="17" fill="none" stroke="var(--pot-dark)" stroke-width="15"/>',
  '          <!-- body -->',
  '          <path d="M52 96 L66 224 Q70 258 108 258 L232 258 Q270 258 274 224 L288 96 Z" fill="var(--pot)"/>',
  '          <path d="M52 96 L66 224 Q70 258 108 258 L140 258 Q104 190 96 96 Z" fill="rgba(255,255,255,.18)"/>',
  '          <!-- rim + soup -->',
  '          <ellipse cx="170" cy="96" rx="122" ry="30" fill="var(--pot-dark)"/>',
  '          <ellipse class="soup-surface" id="soupSurface" cx="170" cy="94" rx="108" ry="24"/>',
  '          <!-- face -->',
  '          <circle cx="138" cy="176" r="7" fill="#43302a"/>',
  '          <circle cx="202" cy="176" r="7" fill="#43302a"/>',
  '          <path d="M156 192 Q170 204 184 192" fill="none" stroke="#43302a" stroke-width="6" stroke-linecap="round"/>',
  '          <ellipse cx="112" cy="194" rx="13" ry="8" fill="rgba(255,120,120,.55)"/>',
  '          <ellipse cx="228" cy="194" rx="13" ry="8" fill="rgba(255,120,120,.55)"/>',
  '        </svg>',
  '        <div class="in-pot" id="inPot" aria-hidden="true"></div>',
  '        <div class="bubbles" id="bubbles" aria-hidden="true"></div>',
  '        <div class="spoon" aria-hidden="true">🥄</div>',
  '      </div>',
  '      <div class="stage-foot">',
  '        <div class="pot-status" id="potStatus">おなべは からっぽだよ</div>',
  '        <button class="clear-btn" id="clearBtn" type="button">ぜんぶ やりなおす</button>',
  '      </div>',
  '    </section>',
  '',
  '    <section class="grid-panel" aria-label="ざいりょう">',
  '      <div class="grid-title">🥕 やさい・くだもの・たべもの</div>',
  '      <div class="grid" id="grid"></div>',
  '    </section>',
  '',
  '    <div class="cook-row">',
  '      <button class="cook-btn" id="cookBtn" type="button">ざいりょうを えらんでね</button>',
  '    </div>',
  '  </div>',
  '</div>',
  '',
  '<div class="overlay" id="overlay" role="dialog" aria-modal="true" aria-labelledby="dishName">',
  '  <div class="result" id="resultCard">',
  '    <div class="confetti" id="confetti" aria-hidden="true"></div>',
  '    <p class="praise" id="praise">よくできました！</p>',
  '    <div class="plate">',
  '      <div class="dish-visual" id="dishEmoji" role="img" aria-label="できあがった お料理">🍲</div>',
  '      <div class="hearts" id="hearts" aria-hidden="true"></div>',
  '    </div>',
  '    <p class="dish-name" id="dishName"></p>',
  '    <p class="taste" id="taste"></p>',
  '    <div class="used" id="used"></div>',
  '    <div class="result-btns">',
  '      <button class="eat-btn" id="eatBtn" type="button">😋 たべる！</button>',
  '      <button class="again-btn" id="againBtn" type="button">もういちど つくる</button>',
  '    </div>',
  '  </div>',
  '</div>'
].join("\n"));

(function(){
  "use strict";

  var INGREDIENTS = [
    {id:"kabocha",  name:"かぼちゃ",     emoji:"🎃", cat:"veg",   color:[245,150,40],  taste:"ほくほくして あまい"},
    {id:"ninjin",   name:"にんじん",     emoji:"🥕", cat:"veg",   color:[250,130,50],  taste:"あまくて やさしい"},
    {id:"tomato",   name:"とまと",       emoji:"🍅", cat:"veg",   color:[240,80,70],   taste:"すっぱくて さっぱりした"},
    {id:"corn",     name:"とうもろこし", emoji:"🌽", cat:"veg",   color:[250,205,60],  taste:"ぷちぷち あまい"},
    {id:"broccoli", name:"ぶろっこりー", emoji:"🥦", cat:"veg",   color:[90,180,90],   taste:"もりもり げんきな"},
    {id:"potato",   name:"じゃがいも",   emoji:"🥔", cat:"veg",   color:[215,180,120], taste:"ほくほく ほっこりした"},
    {id:"onion",    name:"たまねぎ",     emoji:"🧅", cat:"veg",   color:[235,205,170], taste:"とろとろ あまい"},
    {id:"kinoko",   name:"きのこ",       emoji:"🍄", cat:"veg",   color:[200,110,90],  taste:"ぷりぷりした"},
    {id:"ringo",    name:"りんご",       emoji:"🍎", cat:"fruit", color:[235,70,70],   taste:"しゃきしゃき あまい"},
    {id:"banana",   name:"ばなな",       emoji:"🍌", cat:"fruit", color:[250,220,80],  taste:"とろっと あまい"},
    {id:"ichigo",   name:"いちご",       emoji:"🍓", cat:"fruit", color:[245,90,120],  taste:"あまずっぱい"},
    {id:"budou",    name:"ぶどう",       emoji:"🍇", cat:"fruit", color:[150,100,200], taste:"じゅーしーで あまい"},
    {id:"tamago",   name:"たまご",       emoji:"🥚", cat:"other", color:[250,230,180], taste:"ふわふわ やさしい"},
    {id:"cheese",   name:"ちーず",       emoji:"🧀", cat:"other", color:[250,190,60],  taste:"とろーり こくのある"},
    {id:"milk",     name:"ぎゅうにゅう", emoji:"🥛", cat:"other", color:[245,240,230], taste:"まろやかで やさしい"},
    {id:"sakana",   name:"さかな",       emoji:"🐟", cat:"other", color:[120,180,220], taste:"ふっくら うまみのある"}
  ];
  var MAX = 5;
  var selected = [];   // ingredient objects, in tap order
  var cooking = false;
  var potFleeing = false;   /* おなべが画面外に逃げている間 */
  var potSpilling = false;  /* 中身がこぼれている最中 */
  var potExploding = false; /* 連打で爆発して、破片が戻るのを待っている間 */

  var bubble = document.getElementById("bubble");
  var grid = document.getElementById("grid");
  var inPot = document.getElementById("inPot");
  var bubblesBox = document.getElementById("bubbles");
  var potArea = document.getElementById("potArea");
  var potStatus = document.getElementById("potStatus");
  var clearBtn = document.getElementById("clearBtn");
  var cookBtn = document.getElementById("cookBtn");
  var soundBtn = document.getElementById("soundBtn");
  var overlay = document.getElementById("overlay");

  /* ---------- sound (WebAudio, synthesized) ---------- */
  var audioCtx = null;
  function ctx(){
    if(!audioCtx){
      var AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      audioCtx = new AC();
    }
    if(audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }
  function tone(freq, dur, type, vol, delay, slideTo){
    if(!window.__asobi.soundOn || window.__asobi.screen !== "maze") return;
    var ac = ctx(); if(!ac) return;
    var t = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    if(slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function popSound(up){
    if(up){ tone(520, .16, "sine", .22, 0, 940); }
    else  { tone(700, .16, "sine", .16, 0, 380); }
  }
  function bubbleSound(){
    var f = 160 + Math.random() * 260;
    tone(f, .22, "sine", .12, 0, f * 1.9);
  }
  function clinkSound(){ tone(2100 + Math.random()*600, .09, "triangle", .05); }
  function fanfare(){
    var notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach(function(n, i){ tone(n, .38, "triangle", .22, i * .13); });
    tone(1318.5, .55, "triangle", .18, .55);
    tone(1567.98, .7, "sine", .12, .68);
  }
  /* 「変な味」になった時の、へんてこな音 */
  function weirdSound(){
    tone(740, .28, "triangle", .2, 0, 392);
    tone(392, .3, "triangle", .18, .24, 587);
    tone(587, .42, "sine", .16, .5, 330);
  }
  function nomSound(){
    tone(320, .14, "sine", .22, 0, 150);
    tone(340, .14, "sine", .22, .2, 160);
    tone(380, .2,  "sine", .22, .4, 180);
    tone(880, .3, "triangle", .16, .68, 1174.66);
  }

  function speak(text){ speakAll([text]); }
  /* Read several sentences in a row (queued one by one so long
     comments are not cut off mid-way on iOS).
     注意: cancel() の直後に speak() すると、iOSでは読み上げが
     捨てられたり詰まったりする。割り込む時だけ、キャンセル後に
     少し待ってから話す。何も話していない時は即座に話す
     （タップのジェスチャ内で話し始めるため）。 */
  var speechToken = 0;
  var jaVoice = null;
  function pickJaVoice(){
    if(jaVoice || !("speechSynthesis" in window)) return;
    var voices = window.speechSynthesis.getVoices();
    for(var i=0;i<voices.length;i++){
      if(voices[i].lang && voices[i].lang.indexOf("ja") === 0){ jaVoice = voices[i]; break; }
    }
  }
  if("speechSynthesis" in window && window.speechSynthesis.addEventListener){
    window.speechSynthesis.addEventListener("voiceschanged", pickJaVoice);
  }
  function speakAll(parts){
    if(!window.__asobi.soundOn || window.__asobi.screen !== "maze" || !("speechSynthesis" in window)) return;
    var token = ++speechToken;
    try{
      var synth = window.speechSynthesis;
      var interrupting = synth.speaking || synth.pending;
      if(interrupting) synth.cancel();
      var start = function(){
        if(token !== speechToken || !window.__asobi.soundOn || window.__asobi.screen !== "maze") return;
        pickJaVoice();
        parts.forEach(function(text){
          if(!text) return;
          var u = new SpeechSynthesisUtterance(text);
          u.lang = "ja-JP"; u.rate = 0.98; u.pitch = 1.15;
          if(jaVoice) u.voice = jaVoice;
          synth.speak(u);
        });
      };
      if(interrupting) setTimeout(start, 140);
      else start();
    }catch(e){ /* voice is a bonus; never break play */ }
  }
  /* 連打のたびに読み上げを割り込ませると、声が途切れ途切れに
     なっておかしく聞こえる。吹き出しは毎回出しつつ、声は
     1秒ちょっとに1回までに間引く。 */
  var lastPotSpeakAt = 0;
  function speakThrottled(line){
    var now = Date.now();
    if(now - lastPotSpeakAt < 1150) return;
    lastPotSpeakAt = now;
    speak(line);
  }
  function splitSentences(text){
    var parts = text.match(/[^。！]+[。！]?/g) || [text];
    return parts.map(function(s){ return s.trim(); }).filter(function(s){ return s.length; });
  }
  function stopSpeaking(){
    speechToken++;
    if("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  /* ---------- ingredient grid ---------- */
  var buttons = {};
  INGREDIENTS.forEach(function(ing, idx){
    var b = document.createElement("button");
    b.type = "button";
    b.className = "ing";
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", ing.name);
    b.innerHTML = '<span class="check" aria-hidden="true">✓</span>' +
                  '<span class="emoji" aria-hidden="true">' + ing.emoji + '</span>' +
                  '<span class="name">' + ing.name + '</span>';
    b.addEventListener("click", function(){ toggle(ing, idx); });
    grid.appendChild(b);
    buttons[ing.id] = b;
  });

  /* positions of pieces floating on the soup */
  var SPOTS = [
    {x:50,y:30},{x:33,y:27},{x:67,y:27},
    {x:41,y:38},{x:59,y:38},{x:50,y:20}
  ];

  function isSelected(ing){
    return selected.some(function(s){ return s.id === ing.id; });
  }

  /* ---------- fly-into-the-pot animation ---------- */
  var pendingIds = {};  /* in the pot logically, still flying visually */
  var flights = {};     /* id -> {el, anim} */
  var reduceMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function buttonPoint(ing){
    var btn = buttons[ing.id];
    var em = btn.querySelector(".emoji");
    var r = (em || btn).getBoundingClientRect();
    /* 横向きを打ち消して回転表示している時は、ステージ内の座標に直す */
    var p = window.__toStagePoint(r.left + r.width / 2, r.top + r.height / 2);
    p.size = window.__stageRotate ? r.width : r.height;
    return p;
  }
  function potPoint(spotIndex){
    var r = potArea.getBoundingClientRect();
    var spot = SPOTS[Math.min(spotIndex, SPOTS.length - 1)];
    var c = window.__toStagePoint(r.left + r.width / 2, r.top + r.height / 2);
    return {
      x: c.x + potArea.offsetWidth * (spot.x - 50) / 100,
      y: c.y + potArea.offsetHeight * (spot.y - 50) / 100
    };
  }
  function cancelFlight(id, keepPending){
    var f = flights[id];
    if(f){
      f.anim.onfinish = null;
      f.anim.cancel();
      if(f.el.parentNode) f.el.parentNode.removeChild(f.el);
      delete flights[id];
    }
    if(!keepPending) delete pendingIds[id];
  }
  function cancelAllFlights(){
    Object.keys(flights).forEach(cancelFlight);
    pendingIds = {};
  }
  function flyPiece(ing, from, to, endScale, onLand){
    cancelFlight(ing.id, true);
    if(reduceMotion || !document.body.animate){
      if(onLand) onLand();
      return;
    }
    var el = document.createElement("span");
    el.className = "fly-piece";
    el.textContent = ing.emoji;
    el.setAttribute("aria-hidden", "true");
    el.style.left = from.x + "px";
    el.style.top = from.y + "px";
    el.style.fontSize = Math.max(38, Math.min(52, from.size || 44)) * window.Asobi.u() + "px";
    document.getElementById("portraitStage").appendChild(el);

    var dir = to.x >= from.x ? 1 : -1;
    var midX = (from.x + to.x) / 2;
    var midY = Math.min(from.y, to.y) - 66;  /* arc up, then drop in */
    var anim = el.animate([
      { left: from.x + "px", top: from.y + "px",
        transform: "translate(-50%,-50%) scale(1) rotate(0deg)" },
      { left: midX + "px", top: midY + "px", offset: 0.55,
        transform: "translate(-50%,-50%) scale(1.18) rotate(" + (-16 * dir) + "deg)" },
      { left: to.x + "px", top: to.y + "px",
        transform: "translate(-50%,-50%) scale(" + endScale + ") rotate(" + (7 * dir) + "deg)" }
    ], { duration: 640, easing: "cubic-bezier(.35,.65,.45,1)", fill: "forwards" });
    flights[ing.id] = { el: el, anim: anim };
    anim.onfinish = function(){
      delete flights[ing.id];
      if(el.parentNode) el.parentNode.removeChild(el);
      if(onLand) onLand();
    };
  }
  function splashAt(point){
    if(reduceMotion) return;
    var s = document.createElement("span");
    s.className = "splash";
    s.setAttribute("aria-hidden", "true");
    s.style.left = point.x + "px";
    s.style.top = point.y + "px";
    document.getElementById("portraitStage").appendChild(s);
    setTimeout(function(){
      if(s.parentNode) s.parentNode.removeChild(s);
    }, 600);
  }
  function plopSound(){
    tone(430, .2, "sine", .24, 0, 140);
    bubbleSound();
  }

  function toggle(ing, idx){
    if(cooking) return;
    if(potFleeing || potSpilling || potExploding){ blockedReaction(ing); return; }
    ctx(); /* unlock audio on first tap */
    if(isSelected(ing)){
      var spotIndex = 0;
      selected.forEach(function(s, i){ if(s.id === ing.id) spotIndex = i; });
      var fromPot = potPoint(spotIndex);
      cancelFlight(ing.id);
      selected = selected.filter(function(s){ return s.id !== ing.id; });
      resetPotStreak();
      popSound(false);
      setBubble(ing.name + "を だしたよ");
      render();
      flyPiece(ing, fromPot, buttonPoint(ing), 1, null);
    } else {
      if(selected.length >= MAX){
        fullReaction(ing);
        return;
      }
      selected.push(ing);
      resetPotStreak();
      pendingIds[ing.id] = true;
      tone(480 + idx * 28, .18, "sine", .2, 0, 820 + idx * 28);
      if(selected.length >= MAX){
        setBubble("おなべが いっぱいに なったよ！ まぜまぜしよう！");
        speak(ing.name + "。おなべが いっぱいに なったよ。まぜまぜしよう！");
      } else {
        var preview = decideDish();
        setBubble(ing.emoji + " " + ing.name + "、はいったよ！ " +
                  preview.label + "に なりそう！");
        speak(ing.name);
      }
      render();
      var target = potPoint(selected.length - 1);
      flyPiece(ing, buttonPoint(ing), target, 0.85, function(){
        delete pendingIds[ing.id];
        var piece = inPot.querySelector('[data-id="' + ing.id + '"]');
        if(piece){
          piece.classList.remove("pending");
          piece.classList.add("new");
        }
        splashAt(target);
        potArea.classList.remove("landed");
        void potArea.offsetWidth;
        potArea.classList.add("landed");
        plopSound();
      });
    }
  }

  function setBubble(text, pop){
    bubble.textContent = text;
    if(pop){
      bubble.classList.remove("pop");
      void bubble.offsetWidth;
      bubble.classList.add("pop");
    }
  }

  /* pot is full: say so out loud, wobble the pot and the tapped button */
  var FULL_LINES = [
    "もう いっぱいだよ！",
    "そんなに 入れないで〜！",
    "これ以上 入れられないから、へらしてね！",
    "おなべが ぱんぱんだよ！ まぜまぜしよう！"
  ];
  var fullCount = 0;
  function fullReaction(ing){
    var line = FULL_LINES[fullCount % FULL_LINES.length];
    fullCount++;
    setBubble("🙅 " + line, true);
    speakThrottled(line);
    potArea.classList.remove("shake", "full-shake", "landed");
    void potArea.offsetWidth;
    potArea.classList.add("full-shake");
    var btn = buttons[ing.id];
    if(btn){
      btn.classList.remove("nope");
      void btn.offsetWidth;
      btn.classList.add("nope");
      setTimeout(function(){ btn.classList.remove("nope"); }, 500);
    }
    /* a gentle two-tone "nope", not a buzzer */
    tone(392, .16, "triangle", .2, 0, 370);
    tone(330, .24, "triangle", .2, .15, 294);
    if(navigator.vibrate) navigator.vibrate(35);
  }

  /* おなべをタップすると、くすぐったがって反応する。
     しつこく押し続けると、からっぽなら画面の外に逃げて数秒後に戻り、
     材料が入っていれば警告の末に中身がこぼれてリセットされる。
     何回でそうなるかは毎回ランダム（空:4〜7回、材料入り:4〜6回）。
     しばらく触らなければ回数はリセットされる。 */
  var POT_EMPTY_EARLY = [
    "うわ、くすぐったいよ！ さわらないで〜！",
    "きゃっ！ くすぐったい、くすぐったい！",
    "えへへ… おなべは くすぐったがりなんだよ",
    "やめて〜！ ぷるぷるしちゃう！ ざいりょうを いれてね！",
    "あはは！ そこは くすぐったい ところだよ！",
    "ぷるぷる ぷるぷる… やめて〜！"
  ];
  var POT_EMPTY_MID = [
    "まだ さわるの〜？ くすぐったくて たまらないよ！",
    "もう、ぷるぷるが とまらないよ！",
    "たすけて〜！ くすぐったいよ〜！",
    "そんなに さわると、にげちゃうかもよ？",
    "あははは！ おなかが よじれちゃう！"
  ];
  var POT_EMPTY_LAST = [
    "もう！ ほんとに にげちゃうよ！",
    "きゃー！ もう むり〜！",
    "つぎに さわったら、にげちゃうからね！"
  ];
  var POT_FLEE_LINES = [
    "もう！ にげちゃうよ〜！",
    "きゃー！ にげる にげる〜！",
    "くすぐったすぎて、にげちゃう！"
  ];
  var POT_RETURN_LINES = [
    "ただいま… もう くすぐらないでね",
    "ふう、もどってきたよ。ざいりょうを いれてね！",
    "ただいま！ おなべ、かえってきたよ！"
  ];
  var POT_FILLED_EARLY = [
    "ぷるぷる… いい においが してきたよ！",
    "えへへ、くすぐったい！ まぜまぜが たのしみだね！",
    "おなべの なかで、みんな なかよくしてるよ！",
    "ぐつぐつ… じゃなくて、ぷるぷるだよ！",
    "えへへ、くすぐったい！ たすけて〜！"
  ];
  var POT_FILLED_WARN = [
    "くすぐったい、たすけて！ こぼれちゃうよ！",
    "ああ、そんなに おされたら こぼれちゃうよ！",
    "ぷるぷる… なかみが ゆれてるよ！ あぶないよ！",
    "やめて〜！ スープが ちゃぷちゃぷしてる！",
    "おされたら こぼれちゃうから、そっと してね！"
  ];
  var POT_FILLED_LAST = [
    "あぶない！ もうすこしで こぼれちゃう！",
    "きゃー！ こぼれる こぼれる！",
    "ほんとに こぼれちゃうよ！ やめて〜！"
  ];
  var POT_SPILL_LINES = [
    "ああ〜！ こぼれちゃった！ やりなおしてね！",
    "わあ！ ぜんぶ こぼれちゃった… やりなおしてね！",
    "ああ、こぼれちゃった！ もういちど いれてね！"
  ];
  var POT_WAIT_LINES = [
    "おなべが にげちゃった！ すこし まっててね",
    "おなべは おでかけちゅうだよ。まっててね！"
  ];
  var TICKLE_ANIMS = ["tickle", "tickle-hop", "tickle-spin", "tickle-squish", "tickle-dodge", "tickle-roll"];
  var potStreak = 0;
  var potEmptyLimit = 5, potFilledLimit = 5;
  var potStreakTimer = null, potAnimTimer = null;
  var lastPotLine = "", lastTickleAnim = "", fleeDir = "left";
  /* 連打（隠しコマンド）の計測: 直近のタップ時刻の列で判定する。
     以前は「270ms未満の間隔が9回連続」で、途中で1回でも少し
     遅れるとリセットされ、代わりに逃げる／こぼれる判定が進んで
     先に発動してしまい、実機の連打ではまず爆発しなかった。
     今は「3秒以内に8タップ」（平均約430ms間隔より速い連打）で
     爆発する。1回くらい間隔が空いても、窓の中なら数え続ける。 */
  var potTapTimes = [], lastPotTapAt = 0, heatingTimer = null;
  var RAPID_WINDOW_MS = 3000;   /* この窓の中のタップを数える */
  var RAPID_EXPLODE_TAPS = 8;   /* 窓の中で8タップで爆発 */
  var RAPID_INTERVAL_MS = 420;  /* これより速い間隔は「連打中」として
                                   逃げる／こぼれる判定を進めない */

  function rollPotLimits(){
    potEmptyLimit = 4 + Math.floor(Math.random() * 4);   /* 4〜7回で逃げる */
    potFilledLimit = 4 + Math.floor(Math.random() * 3);  /* 4〜6回でこぼれる */
  }
  rollPotLimits();
  function resetPotStreak(){
    potStreak = 0;
    potTapTimes = [];
    lastPotTapAt = 0;
    potArea.classList.remove("heating");
    potArea.style.removeProperty("--heat");
    rollPotLimits();
    clearTimeout(potStreakTimer);
  }
  /* ランダム選択だと同じセリフ・動きが続いて「増えてない」ように
     見えるので、プール内を一巡するまで繰り返さないシャッフル方式 */
  var shuffleBags = new Map();
  function pickFromBag(pool, lastValue){
    var bag = shuffleBags.get(pool);
    if(!bag || !bag.length){
      bag = pool.slice();
      for(var i = bag.length - 1; i > 0; i--){
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = bag[i]; bag[i] = bag[j]; bag[j] = tmp;
      }
      if(bag.length > 1 && bag[0] === lastValue){
        var t = bag[0]; bag[0] = bag[1]; bag[1] = t;
      }
      shuffleBags.set(pool, bag);
    }
    return bag.shift();
  }
  function pickLine(pool){
    var line = pickFromBag(pool, lastPotLine);
    lastPotLine = line;
    return line;
  }
  function clearPotAnimClasses(){
    potArea.classList.remove("shake", "full-shake", "landed",
      "tickle", "tickle-hop", "tickle-spin", "tickle-squish", "tickle-dodge", "tickle-roll");
  }
  function playTickleAnim(){
    var anim = pickFromBag(TICKLE_ANIMS, lastTickleAnim);
    lastTickleAnim = anim;
    clearPotAnimClasses();
    void potArea.offsetWidth;
    potArea.classList.add(anim);
    clearTimeout(potAnimTimer);
    potAnimTimer = setTimeout(clearPotAnimClasses, 750);
    /* 汗や笑いマークがぽんぽん出る */
    if(reduceMotion) return;
    var marks = ["💦", "✨", "😆", "💨"];
    for(var i = 0; i < 3; i++){
      var b = document.createElement("span");
      b.className = "pot-burst";
      b.setAttribute("aria-hidden", "true");
      b.textContent = marks[Math.floor(Math.random() * marks.length)];
      b.style.left = (18 + Math.random() * 64) + "%";
      b.style.top = (2 + Math.random() * 22) + "%";
      b.style.fontSize = (20 + Math.random() * 14) * window.Asobi.u() + "px";
      b.style.animationDelay = (i * 0.09) + "s";
      potArea.appendChild(b);
      (function(el){
        setTimeout(function(){ if(el.parentNode) el.parentNode.removeChild(el); }, 1200);
      })(b);
    }
  }
  function giggleSound(intense){
    var base = 600 + Math.random() * 160;
    tone(base, .12, "sine", .14, 0, base * 1.33);
    tone(base * 1.33, .12, "sine", .14, .11, base * 1.78);
    tone(base * 1.5, .16, "sine", .12, .22, base * 2);
    if(intense){
      tone(base * 1.78, .14, "sine", .13, .34, base * 2.2);
      tone(base * 2, .18, "sine", .11, .46, base * 2.4);
    }
  }

  /* 逃げている／こぼれている／爆発している間は、他の操作を受け付けず待ってもらう */
  function blockedReaction(ing){
    var line = potExploding ? "どっかーん！！ ばらばらだよ！"
      : potSpilling ? "ああ〜！ こぼれちゃった！" : pickLine(POT_WAIT_LINES);
    setBubble(line, true);
    if(!potSpilling && !potExploding) speakThrottled(line);
    if(ing && buttons[ing.id]){
      var btn = buttons[ing.id];
      btn.classList.remove("nope");
      void btn.offsetWidth;
      btn.classList.add("nope");
      setTimeout(function(){ btn.classList.remove("nope"); }, 500);
    }
    tone(392, .16, "triangle", .16, 0, 330);
    if(navigator.vibrate) navigator.vibrate(25);
  }

  function fleePot(){
    potFleeing = true;
    potTapTimes = [];
    potArea.classList.remove("heating");
    potArea.style.removeProperty("--heat");
    lastPotSpeakAt = Date.now();
    /* フォーカスが残ると、逃げたおなべを追って画面が横に動くことがある */
    if(document.activeElement === potArea) potArea.blur();
    window.scrollTo(0, window.scrollY);
    fleeDir = Math.random() < 0.5 ? "left" : "right";
    var line = pickLine(POT_FLEE_LINES);
    setBubble(line, true);
    speak(line);
    clearPotAnimClasses();
    void potArea.offsetWidth;
    potArea.classList.add("flee-" + fleeDir);
    cookBtn.disabled = true;
    cookBtn.textContent = "おなべを まっててね…";
    clearBtn.disabled = true;
    potStatus.textContent = "おなべは にげちゃった…";
    /* 跳ねながら逃げる足音っぽい音 */
    for(var i = 0; i < 5; i++){
      tone(880 - i * 90, .14, "sine", .13, i * 0.18, 660 - i * 70);
    }
    if(navigator.vibrate) navigator.vibrate([30, 60, 30, 60, 30]);
    setTimeout(function(){ potArea.classList.add("away"); }, reduceMotion ? 60 : 960);
    /* 戻ってくるまで数秒かかる（3.2〜4.5秒） */
    setTimeout(returnPot, 3200 + Math.random() * 1300);
  }
  function returnPot(){
    potArea.classList.remove("flee-" + fleeDir, "away");
    void potArea.offsetWidth;
    potArea.classList.add("return-" + fleeDir);
    var line = pickLine(POT_RETURN_LINES);
    setBubble(line, true);
    speak(line);
    tone(523.25, .2, "triangle", .16, 0, 659.25);
    tone(659.25, .2, "triangle", .16, .16, 783.99);
    tone(783.99, .32, "triangle", .16, .32, 1046.5);
    if(navigator.vibrate) navigator.vibrate(25);
    setTimeout(function(){
      potArea.classList.remove("return-" + fleeDir);
      potFleeing = false;
      cookBtn.disabled = false;
      window.scrollTo(0, window.scrollY);
      resetPotStreak();
      render();
    }, reduceMotion ? 120 : 1180);
  }

  function spillPot(){
    potSpilling = true;
    potTapTimes = [];
    potArea.classList.remove("heating");
    potArea.style.removeProperty("--heat");
    lastPotSpeakAt = Date.now();
    var pieces = selected.slice();
    var line = pickLine(POT_SPILL_LINES);
    setBubble(line, true);
    speak(line);
    clearPotAnimClasses();
    void potArea.offsetWidth;
    potArea.classList.add("spill-tip");
    /* 中身が飛び散る */
    if(!reduceMotion){
      pieces.forEach(function(ing, i){
        var from = potPoint(i);
        var el = document.createElement("span");
        el.className = "fly-piece";
        el.textContent = ing.emoji;
        el.setAttribute("aria-hidden", "true");
        el.style.left = from.x + "px";
        el.style.top = from.y + "px";
        el.style.fontSize = 42 * window.Asobi.u() + "px";
        document.getElementById("portraitStage").appendChild(el);
        var dx = (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 190);
        var dy = 130 + Math.random() * 130;
        var anim = el.animate([
          { transform: "translate(-50%,-50%) rotate(0deg)", opacity: 1 },
          { transform: "translate(calc(-50% + " + (dx * 0.55) + "px), calc(-50% - 70px)) rotate(" +
              (dx > 0 ? 140 : -140) + "deg)", opacity: 1, offset: 0.45 },
          { transform: "translate(calc(-50% + " + dx + "px), calc(-50% + " + dy + "px)) rotate(" +
              (dx > 0 ? 300 : -300) + "deg)", opacity: 0 }
        ], { duration: 880 + Math.random() * 280, easing: "cubic-bezier(.3,.6,.5,1)", fill: "forwards" });
        anim.onfinish = function(){ if(el.parentNode) el.parentNode.removeChild(el); };
      });
      splashAt(potPoint(0));
      /* こぼれた水たまり */
      var puddle = document.createElement("span");
      puddle.className = "puddle";
      puddle.setAttribute("aria-hidden", "true");
      puddle.style.background =
        getComputedStyle(document.documentElement).getPropertyValue("--soup") || "#ffe3b3";
      potArea.appendChild(puddle);
      setTimeout(function(){ if(puddle.parentNode) puddle.parentNode.removeChild(puddle); }, 2500);
    }
    tone(720, .5, "sine", .2, 0, 170);
    bubbleSound();
    setTimeout(bubbleSound, 180);
    setTimeout(bubbleSound, 360);
    if(navigator.vibrate) navigator.vibrate([60, 40, 90]);
    /* こぼれ終わったら材料リセット、おなべは起き上がる */
    setTimeout(function(){
      cancelAllFlights();
      selected = [];
      potSpilling = false;
      potArea.classList.remove("spill-tip");
      clearPotAnimClasses();
      void potArea.offsetWidth;
      potArea.classList.add("landed");
      resetPotStreak();
      render();
      setBubble(line, true);
    }, reduceMotion ? 350 : 980);
  }

  /* ---------- 連打爆発（隠しコマンド） ----------
     普通のタップでは起きず、速い連打を続けた時だけ爆発する。
     散らばった破片が集まって固まり、元のおなべに戻る。
     材料が入っていたら一緒に吹っ飛んでリセットされる。 */
  var POT_EXPLODE_LINES = [
    "どっかーん！！ おなべが ばらばらに なっちゃった！",
    "ばーん！！ れんだしすぎて、ばくはつしちゃった！",
    "どかーん！！ おなべが とびちっちゃった！"
  ];
  var POT_REFORM_LINES = [
    "あれれ？ あつまって、もとに もどったよ！",
    "ぴたっと くっついて、もとの おなべに なったよ！",
    "ふう… もどってきたよ。もう れんだしないでね！"
  ];
  function boomSound(){
    if(!window.__asobi.soundOn || window.__asobi.screen !== "maze") return;
    var ac = ctx(); if(!ac) return;
    /* 低いドーン */
    tone(170, .8, "sine", .5, 0, 38);
    tone(90, .9, "triangle", .35, .02, 30);
    /* 破裂音（ノイズ） */
    try{
      var dur = 0.55;
      var buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
      var data = buffer.getChannelData(0);
      for(var i = 0; i < data.length; i++){
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.6);
      }
      var src = ac.createBufferSource(); src.buffer = buffer;
      var filter = ac.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(3200, ac.currentTime);
      filter.frequency.exponentialRampToValueAtTime(220, ac.currentTime + dur);
      var gain = ac.createGain();
      gain.gain.setValueAtTime(0.5, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
      src.start();
    }catch(e){ /* 破裂音はおまけ */ }
    /* 破片が飛ぶキラキラ */
    [1568, 2093, 2637].forEach(function(f, i){
      tone(f, .3, "triangle", .1, .12 + i * .1, f * 0.7);
    });
  }
  function explodePot(){
    potExploding = true;
    potTapTimes = [];
    lastPotSpeakAt = Date.now();
    clearTimeout(potStreakTimer);
    clearTimeout(potAnimTimer);
    if(document.activeElement === potArea) potArea.blur();
    var hadIngredients = selected.length > 0;
    var pieces = selected.slice();
    cancelAllFlights();
    selected = [];

    var line = pickLine(POT_EXPLODE_LINES);
    setBubble(line, true);
    speak(line);
    boomSound();
    if(navigator.vibrate) navigator.vibrate([90, 50, 140]);

    cookBtn.disabled = true;
    cookBtn.classList.remove("ready");
    cookBtn.textContent = "どっかーん！！";
    clearBtn.disabled = true;
    potStatus.textContent = "おなべが ばらばらだよ…";

    var rect = potArea.getBoundingClientRect();
    var center = window.__toStagePoint(
      rect.left + rect.width / 2, rect.top + rect.height / 2);
    var cx = center.x;
    var cy = center.y;
    clearPotAnimClasses();
    potArea.classList.remove("heating");
    potArea.style.removeProperty("--heat");
    potArea.classList.add("exploded");

    var fragments = [];
    if(!reduceMotion){
      /* 閃光 */
      var flash = document.createElement("span");
      flash.className = "boom-mark";
      flash.setAttribute("aria-hidden", "true");
      flash.textContent = "💥";
      flash.style.left = cx + "px";
      flash.style.top = cy + "px";
      flash.style.fontSize = 130 * window.Asobi.u() + "px";
      document.getElementById("portraitStage").appendChild(flash);
      var flashAnim = flash.animate([
        { transform: "translate(-50%,-50%) scale(.35) rotate(-8deg)", opacity: 1 },
        { transform: "translate(-50%,-50%) scale(2.3) rotate(10deg)", opacity: 0 }
      ], { duration: 600, easing: "ease-out", fill: "forwards" });
      flashAnim.onfinish = function(){ if(flash.parentNode) flash.parentNode.removeChild(flash); };

      /* 破片: おなべのかけら＋星＋材料 */
      var shardColors = ["#ff8a5c", "#e56b3d", "#ffb703", "#ff6b4a", "#ffd9a0"];
      var shardShapes = [
        "polygon(50% 0, 100% 100%, 0 85%)",
        "polygon(0 15%, 85% 0, 100% 90%, 20% 100%)",
        "polygon(20% 0, 100% 35%, 70% 100%, 0 70%)",
        "polygon(50% 0, 100% 60%, 55% 100%, 0 55%)"
      ];
      var items = [];
      for(var s = 0; s < 14; s++) items.push({ shard: true });
      ["⭐", "✨", "🌟", "✨", "⭐"].forEach(function(m){ items.push({ emoji: m }); });
      pieces.forEach(function(ing){ items.push({ emoji: ing.emoji }); });

      items.forEach(function(item){
        var el = document.createElement("span");
        el.setAttribute("aria-hidden", "true");
        el.style.left = cx + "px";
        el.style.top = cy + "px";
        if(item.shard){
          el.className = "shard";
          var size = (20 + Math.random() * 30) * window.Asobi.u();
          el.style.width = size + "px";
          el.style.height = size + "px";
          el.style.background = shardColors[Math.floor(Math.random() * shardColors.length)];
          el.style.clipPath = shardShapes[Math.floor(Math.random() * shardShapes.length)];
        } else {
          el.className = "boom-mark";
          el.textContent = item.emoji;
          el.style.fontSize = (30 + Math.random() * 18) * window.Asobi.u() + "px";
        }
        document.getElementById("portraitStage").appendChild(el);
        var angle = Math.random() * Math.PI * 2;
        var dist = 130 + Math.random() * 230;
        var dx = Math.cos(angle) * dist;
        var dy = Math.sin(angle) * dist * 0.72 - 50;
        var drop = 60 + Math.random() * 90;  /* 散らばった後、少し落ちる */
        var rot = (Math.random() < 0.5 ? -1 : 1) * (220 + Math.random() * 420);
        el.animate([
          { transform: "translate(-50%,-50%) translate(0px,0px) rotate(0deg) scale(1)", opacity: 1 },
          { transform: "translate(-50%,-50%) translate(" + (dx * 0.82) + "px," + dy + "px) rotate(" +
              (rot * 0.8) + "deg) scale(1.05)", opacity: 1, offset: 0.62 },
          { transform: "translate(-50%,-50%) translate(" + dx + "px," + (dy + drop) + "px) rotate(" +
              rot + "deg) scale(1)", opacity: 1 }
        ], { duration: 780, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" });
        fragments.push({ el: el, dx: dx, dy: dy + drop, rot: rot });
      });
    }

    /* 少し散らばったままにしてから、集まって固まって元に戻る */
    setTimeout(function(){
      if(!reduceMotion){
        fragments.forEach(function(f, i){
          f.el.animate([
            { transform: "translate(-50%,-50%) translate(" + f.dx + "px," + f.dy + "px) rotate(" +
                f.rot + "deg) scale(1)", opacity: 1 },
            { transform: "translate(-50%,-50%) translate(" + (f.dx * 0.35) + "px," + (f.dy * 0.35 - 26) +
                "px) rotate(" + (f.rot * 0.4) + "deg) scale(.75)", opacity: 1, offset: 0.55 },
            { transform: "translate(-50%,-50%) translate(0px,0px) rotate(0deg) scale(.15)", opacity: .9 }
          ], { duration: 680, delay: i * 18, easing: "cubic-bezier(.5,0,.7,.4)", fill: "forwards" });
        });
        /* 集まるキラキラ音 */
        [1046.5, 1318.5, 1568, 2093].forEach(function(f, i){
          tone(f, .26, "triangle", .12, i * .13);
        });
      }
    }, reduceMotion ? 650 : 1250);

    setTimeout(function(){
      fragments.forEach(function(f){ if(f.el.parentNode) f.el.parentNode.removeChild(f.el); });
      potArea.classList.remove("exploded");
      void potArea.offsetWidth;
      potArea.classList.add("reform");
      var reformLine = pickLine(POT_REFORM_LINES);
      if(hadIngredients) reformLine += " ざいりょうは とんでいっちゃった！";
      setBubble(reformLine, true);
      lastPotSpeakAt = Date.now();
      speak(reformLine);
      popSound(true);
      tone(783.99, .3, "triangle", .16, .1, 1046.5);
      if(navigator.vibrate) navigator.vibrate(35);
      setTimeout(function(){
        potArea.classList.remove("reform");
        potExploding = false;
        cookBtn.disabled = false;
        resetPotStreak();
        render();
      }, reduceMotion ? 150 : 730);
    }, reduceMotion ? 800 : 2050);
  }

  function potTap(){
    if(cooking || potFleeing || potSpilling || potExploding) return;
    ctx(); /* unlock audio on tap */
    var now = Date.now();
    var interval = lastPotTapAt ? now - lastPotTapAt : Infinity;
    lastPotTapAt = now;
    /* しばらく触らなければ、くすぐったさは落ち着く */
    clearTimeout(potStreakTimer);
    potStreakTimer = setTimeout(resetPotStreak, 6000);

    /* 直近3秒のタップを数える。1回間隔が空いてもリセットされない */
    potTapTimes.push(now);
    while(potTapTimes.length && now - potTapTimes[0] > RAPID_WINDOW_MS){
      potTapTimes.shift();
    }
    var tapCount = potTapTimes.length;
    if(tapCount >= RAPID_EXPLODE_TAPS){ explodePot(); return; }
    if(interval <= RAPID_INTERVAL_MS && tapCount >= 4){
      /* 連打中: 逃げる／こぼれる判定は進めず、爆発に向けて膨らむ。
         連打に入ったら、それまでのくすぐり回数も数え直しにする
         （連打をやめてから1回触っただけで逃げないように） */
      potStreak = 0;
      potArea.style.setProperty("--heat", ((tapCount - 3) * 0.022).toFixed(3));
      potArea.classList.add("heating");
      if(tapCount === 5){
        setBubble("ぷるぷるぷるぷる…！？", true);
      } else if(tapCount === 6){
        var warn = "あぶない！ ぱんぱんに なってきたよ！";
        setBubble(warn, true);
        speakThrottled(warn);
      }
      playTickleAnim();          /* 汗・笑いマークだけ出す（動きはheatingが優先） */
      potArea.classList.add("heating");
      /* 連打が止まったら、膨らみも収まる（タップの記録は窓が切れるまで残る） */
      clearTimeout(heatingTimer);
      heatingTimer = setTimeout(function(){
        potArea.classList.remove("heating");
        potArea.style.removeProperty("--heat");
      }, 900);
      tone(520 + tapCount * 85, .13, "sine", .15, 0, 760 + tapCount * 110);
      if(navigator.vibrate) navigator.vibrate(15);
      return;
    }
    if(interval > RAPID_INTERVAL_MS){
      potArea.classList.remove("heating");
      potArea.style.removeProperty("--heat");
    }

    potStreak++;
    if(!selected.length){
      if(potStreak >= potEmptyLimit){ fleePot(); return; }
      var emptyLine = potStreak >= potEmptyLimit - 1 ? pickLine(POT_EMPTY_LAST)
        : potStreak >= Math.ceil(potEmptyLimit / 2) ? pickLine(POT_EMPTY_MID)
        : pickLine(POT_EMPTY_EARLY);
      setBubble(emptyLine, true);
      speakThrottled(emptyLine);
      playTickleAnim();
      giggleSound(potStreak >= potEmptyLimit - 1);
    } else {
      if(potStreak >= potFilledLimit){ spillPot(); return; }
      var filledLine = potStreak >= potFilledLimit - 1 ? pickLine(POT_FILLED_LAST)
        : potStreak >= 2 ? pickLine(POT_FILLED_WARN)
        : pickLine(POT_FILLED_EARLY);
      setBubble(filledLine, true);
      speakThrottled(filledLine);
      playTickleAnim();
      giggleSound(potStreak >= 2);
      if(potStreak >= 2) bubbleSound(); /* スープがちゃぷちゃぷ */
    }
    if(navigator.vibrate) navigator.vibrate(20);
  }
  /* 実機では、指が少し動くと touchmove 抑止に click が食われることがある。
     pointerdown で即反応し、直後の click は二重発火として捨てる。 */
  var lastPotPointerAt = 0;
  potArea.addEventListener("pointerdown", function(){
    lastPotPointerAt = Date.now();
    potTap();
  });
  potArea.addEventListener("click", function(){
    if(Date.now() - lastPotPointerAt < 700) return;
    potTap();
  });
  potArea.addEventListener("keydown", function(e){
    if(e.key === "Enter" || e.key === " "){
      e.preventDefault();
      potTap();
    }
  });

  function render(){
    INGREDIENTS.forEach(function(ing){
      var on = isSelected(ing);
      buttons[ing.id].classList.toggle("selected", on);
      buttons[ing.id].setAttribute("aria-pressed", on ? "true" : "false");
      var tint = "rgb(" + ing.color.join(",") + ")";
      buttons[ing.id].style.background = on
        ? "color-mix(in srgb, " + tint + " 26%, var(--card))"
        : "";
    });

    inPot.innerHTML = "";
    selected.forEach(function(ing, i){
      var p = document.createElement("span");
      p.className = "piece" + (pendingIds[ing.id] ? " pending" : "");
      p.setAttribute("data-id", ing.id);
      p.textContent = ing.emoji;
      p.style.left = SPOTS[i].x + "%";
      p.style.top = SPOTS[i].y + "%";
      p.style.animationDelay = (i * 0.28) + "s";
      inPot.appendChild(p);
    });

    /* surface color = blend of what's inside; juice stays vivid,
       potage softens toward cream */
    if(selected.length){
      var dish = decideDish();
      var cream = dish.kind === "juice" ? 0.06
        : dish.kind === "smoothie" ? 0.3
        : dish.kind === "potage" ? 0.34 : 0.22;
      var soupColor = blendColor(cream);
      if(dish.kind === "fail") soupColor = weirdColor(soupColor);
      document.documentElement.style.setProperty("--soup", soupColor);
      potStatus.textContent = selected.length + "つ はいってるよ";
      cookBtn.textContent = dish.emoji + " まぜまぜ " + dish.label + "を つくる！";
      cookBtn.classList.add("ready");
      clearBtn.disabled = false;
    } else {
      document.documentElement.style.setProperty("--soup", "#ffe3b3");
      potStatus.textContent = potFleeing ? "おなべは にげちゃった…" : "おなべは からっぽだよ";
      cookBtn.textContent = potFleeing ? "おなべを まっててね…" : "ざいりょうを えらんでね";
      cookBtn.classList.remove("ready");
      clearBtn.disabled = true;
    }
  }

  clearBtn.addEventListener("click", function(){
    if(cooking) return;
    if(potFleeing || potSpilling || potExploding){ blockedReaction(null); return; }
    cancelAllFlights();
    selected = [];
    resetPotStreak();
    popSound(false);
    setBubble("すきな ざいりょうを えらんでね！");
    render();
  });

  soundBtn.addEventListener("click", function(){
    window.__asobi.soundOn = !window.__asobi.soundOn;
    soundBtn.textContent = window.__asobi.soundOn ? "🔊" : "🔇";
    soundBtn.setAttribute("aria-pressed", window.__asobi.soundOn ? "true" : "false");
    soundBtn.setAttribute("aria-label", window.__asobi.soundOn ? "おとを けす" : "おとを だす");
    if(!window.__asobi.soundOn && "speechSynthesis" in window) window.speechSynthesis.cancel();
    if(window.__asobi.soundOn) popSound(true);
  });

  /* ---------- dish logic ---------- */
  function hashOf(list){
    var h = 0;
    list.forEach(function(ing){
      for(var i=0;i<ing.id.length;i++) h = (h*31 + ing.id.charCodeAt(i)) >>> 0;
    });
    return h;
  }
  function has(id){ return selected.some(function(s){ return s.id === id; }); }
  function countCat(cat){ return selected.filter(function(s){ return s.cat === cat; }).length; }

  /* 完成結果は食材の系統で決める:
     くだものだけ → ジュース / くだもの＋ぎゅうにゅう・やさい → スムージー
     やさいだけ → ポタージュ・シチュー / その他は組み合わせごとに */
  var VEG_SOUP = {
    kabocha:"ポタージュ", ninjin:"ポタージュ", tomato:"スープ",
    corn:"ポタージュ", broccoli:"ポタージュ", potato:"ポタージュ",
    onion:"スープ", kinoko:"シチュー"
  };
  var KIND_LABEL = {
    juice:"ジュース", smoothie:"スムージー", potage:"ポタージュ",
    stew:"シチュー", salad:"サラダ", omelette:"オムレツ",
    gratin:"グラタン", fry:"いためもの", plate:"お料理", milk:"ホットミルク", fail:"お料理"
  };

  function namesPhrase(list){
    var names = list.map(function(s){ return s.name; });
    if(names.length === 1) return names[0];
    if(names.length === 2) return names[0] + "と " + names[1];
    return names[0] + "と " + names[1] + " たっぷり";
  }


  /* ---------- 4〜5個の時の判定 ----------
     大枠: やさい系 / くだもの系 / 中間食材(ちーず・ぎゅうにゅう) /
           食べ物系(たまご・さかな)
     くだもの系に やさい系や食べ物系が1個でも混ざると失敗。
     くだものだけ・くだもの+中間・やさい+中間・やさい系・さかな系など
     系統が揃っていれば成功。1〜3個は従来判定のまま。 */
  function groupOf(ing){
    if(ing.id === "cheese" || ing.id === "milk") return "mid";
    if(ing.id === "tamago" || ing.id === "sakana") return "food";
    return ing.cat; /* veg / fruit */
  }
  function countGroup(g){
    return selected.filter(function(x){ return groupOf(x) === g; }).length;
  }
  function isFailCombo(){
    if(selected.length < 4) return false;
    return countGroup("fruit") >= 1 &&
           (countGroup("veg") >= 1 || countGroup("food") >= 1);
  }
  /* 同じ組み合わせでは同じ失敗になるよう、並び順によらないハッシュ */
  function comboHash(){
    var ids = selected.map(function(x){ return x.id; }).sort();
    var h = 0;
    ids.join(",").split("").forEach(function(c){
      h = (h * 31 + c.charCodeAt(0)) >>> 0;
    });
    return h;
  }

  /* 失敗パターン20種: 名前は食べ物っぽくなく、子供が分かるへんな名前。
     コメント・見た目(色/飾り)も名前と合わせて少しずつ違う */
  var FAIL_PATTERNS = [
    {name:"どろんこだんご", emoji:"🪨", deco:["🪨","💨"], soup:"#8a6b46", bowl:"#6f5638",
     comment:"おすなばの どろんこみたいな あじが するね！ いろいろ まざって、あじが よく わからなくなっちゃった！"},
    {name:"トカゲスープ", emoji:"🦎", deco:["🦎","🌀"], soup:"#7d9b4a", bowl:"#5d7a36",
     comment:"トカゲが およいでるみたいな、へんな あじだね！ まぜすぎて あじが どこかへ いっちゃった！"},
    {name:"ベロベロウンパ", emoji:"👅", deco:["👅","💦"], soup:"#c97b8a", bowl:"#a85a6b",
     comment:"べろべろ してて、すごく へんな あじだよ！ あまいのか しょっぱいのか わからないね！"},
    {name:"チロチロリン", emoji:"🌀", deco:["🌀","⭐"], soup:"#8b7bb8", bowl:"#6d5c96",
     comment:"ちろちろ りんりん、ふしぎな あじが するね！ いろんな あじが まわってて、めが まわりそう！"},
    {name:"びっきりぴっきり", emoji:"⚡", deco:["⚡","💥"], soup:"#c9a83c", bowl:"#a8892e",
     comment:"びりびり ぴっきり、たべたことがない あじだね！ あじが けんかしてるみたいだよ！"},
    {name:"むにゃむにゃムーニョ", emoji:"🌙", deco:["🌙","💤"], soup:"#7b7fae", bowl:"#5c608c",
     comment:"これは すごく ムチムチして へんな あじだね！ むにゃむにゃして、あじが ねむっちゃったみたい！"},
    {name:"はっくしょんスープ", emoji:"🤧", deco:["🤧","💨"], soup:"#9a8a5a", bowl:"#7a6c44",
     comment:"はっくしょん！って くしゃみが でちゃう あじが するよ！ ぐちゃぐちゃに まざって、なにの あじか わからなくなっちゃった！"},
    {name:"へんてこグチャリン", emoji:"❓", deco:["❓","🌀"], soup:"#6f9a8a", bowl:"#527a6a",
     comment:"へんてこグチャリン、へんな あじが するね！ いろいろ いれすぎて、あじが まいごに なっちゃったみたい！"},
    {name:"ぶよぶよブヨーン", emoji:"🫠", deco:["💦","🫧"], soup:"#a8b85c", bowl:"#87963f",
     comment:"ぶよぶよ ブヨーン、へんな かんじだね！ あじも ぶよぶよしてて よく わからないよ！"},
    {name:"ねばねばヌルリンコ", emoji:"🐌", deco:["🐌","💦"], soup:"#8aa86b", bowl:"#6b8750",
     comment:"ねばねば ヌルリンコしてて、のりみたいな あじが するよ！ うわあ、へんてこだね！"},
    {name:"オバケのぷるぷる", emoji:"👻", deco:["👻","💨"], soup:"#b8b4c9", bowl:"#948fb0",
     comment:"オバケが でてきそうな、ふしぎな あじだね！ きもちわるく なってきた…けど たのしいね！"},
    {name:"カエルのぬまぬま", emoji:"🐸", deco:["🐸","🫧"], soup:"#5f7d4f", bowl:"#47603a",
     comment:"カエルが すんでる ぬまみたいに どろどろだね！ さかなっぽい においも するし、あじが よく わからないよ！"},
    {name:"くちゃくちゃクチャリン", emoji:"👄", deco:["👄","🌀"], soup:"#c98ab0", bowl:"#a86a8f",
     comment:"あまいような、しょっぱいような、くちゃくちゃな あじだね！ まざりすぎて おくちが こまってるよ！"},
    {name:"ぼこぼこアワアワ", emoji:"🫧", deco:["🫧","💨"], soup:"#7ba8b8", bowl:"#5c8796",
     comment:"あわが ぼこぼこ でてきて、へんな あじだね！ あじが あわと いっしょに とんでいっちゃった！"},
    {name:"ぐにゃぐにゃグニャリン", emoji:"🌀", deco:["🌀","💦"], soup:"#c9a86b", bowl:"#a88950",
     comment:"ぐにゃぐにゃ グニャリン、たべものじゃないみたいな あじだね！ むちむちして ふしぎだよ！"},
    {name:"しょっぱあまショッパリン", emoji:"🧂", deco:["🧂","🌀"], soup:"#b89a6b", bowl:"#967a50",
     comment:"しょっぱいのか あまいのか、どっちか わからないね！ あじが ふたりで けんかしてるみたい！"},
    {name:"すっぱにがスッパリーナ", emoji:"🍋", deco:["🍋","🌀"], soup:"#b8b85c", bowl:"#96963f",
     comment:"すっぱくて にがくて、へんな きぶんに なってきた！ おくちが きゅーって なっちゃうね！"},
    {name:"もじゃもじゃモジャリン", emoji:"🌿", deco:["🌿","🌀"], soup:"#6b9a5c", bowl:"#507a44",
     comment:"もじゃもじゃ モジャリン、なにを たべてるか わからないね！ いろんな あじが からまっちゃった！"},
    {name:"ぺたぺたペッタンコ", emoji:"🫠", deco:["💦","⭐"], soup:"#c9b8a8", bowl:"#a89684",
     comment:"ぺたぺた ペッタンコして、すごく へんな あじだね！ ほっぺに くっついて はなれないよ！"},
    {name:"へろへろヘロリーナ", emoji:"💨", deco:["💨","⭐"], soup:"#9a7b5c", bowl:"#7a5f44",
     comment:"へろへろ ヘロリーナ、たべたことがない あじだね！ いろいろ まざって、あじが よく わからなくなってしまったんだね！"}
  ];

  /* 4〜5個で成功の時: 最初の3個で何であるかを決め、残りは「添えて」 */
  function successDish45(h){
    /* 種類も最初の3個だけで決める。4〜5個目は名前とトッピングだけ。 */
    var main = selected.slice(0, 3), garnish = selected.slice(3);
    function hasMain(id){ return main.some(function(x){ return x.id === id; }); }
    var fruit = main.filter(function(x){ return groupOf(x) === "fruit"; }).length;
    var veg = main.filter(function(x){ return groupOf(x) === "veg"; }).length;
    var kind, word, emoji;
    if(fruit >= 1){
      if(hasMain("milk")){ kind = "smoothie"; word = "スムージー"; emoji = "🥤"; }
      else if(hasMain("cheese")){ kind = "salad"; word = "フルーツサラダ"; emoji = "🥗"; }
      else { kind = "juice"; word = "ミックスジュース"; emoji = "🥤"; }
    } else if(hasMain("tamago") && (hasMain("cheese") || veg >= 1)){
      kind = "omelette"; word = "ふわとろオムレツ"; emoji = "🍳";
    } else if(hasMain("cheese") && veg >= 2){
      kind = "gratin"; word = "とろーりグラタン"; emoji = "🥘";
    } else if(hasMain("sakana")){
      kind = "stew"; word = "あんかけシチュー"; emoji = "🍲";
    } else if(veg >= 1){
      kind = (h % 2) ? "stew" : "potage";
      word = kind === "stew" ? "やさいシチュー" : "やさいポタージュ";
      emoji = "🍲";
    } else {
      kind = "plate"; word = "スペシャルお料理"; emoji = main[0].emoji;
    }
    var mainNames = main.map(function(x){ return x.name; }).join("と ");
    var garnishNames = garnish.map(function(x){ return x.name; }).join("と ");
    return {
      name: mainNames + "の " + word + "、" + garnishNames + "を そえて",
      kind: kind, emoji: emoji, hash: h,
      label: KIND_LABEL[kind] || "お料理",
      drink: kind === "juice" || kind === "smoothie",
      verb: (kind === "juice" || kind === "smoothie") ? "のむ" : "たべる",
      main: main, garnish: garnish
    };
  }

  function decideDish(){
    var veg = countCat("veg"), fruit = countCat("fruit"), other = countCat("other");
    var h = hashOf(selected);
    if(selected.length >= 4){
      if(isFailCombo()){
        var pat = FAIL_PATTERNS[comboHash() % FAIL_PATTERNS.length];
        return {
          name: pat.name, kind: "fail", emoji: "🍲", hash: h,
          label: "お料理", drink: false, verb: "たべる",
          failPattern: pat, garnish: selected.slice(3), main: selected.slice(0, 3)
        };
      }
      return successDish45(h);
    }
    var kind, name, emoji = "🍲";
    var onlyMilkOther = other === 1 && has("milk");

    if(selected.length === 1){
      var one = selected[0];
      if(one.cat === "fruit"){
        kind = "juice"; name = one.name + "ジュース"; emoji = "🥤";
      } else if(one.cat === "veg"){
        var soup = VEG_SOUP[one.id] || "ポタージュ";
        kind = soup === "シチュー" ? "stew" : "potage";
        name = one.name + soup; emoji = "🍲";
      } else if(one.id === "milk"){
        kind = "milk"; name = "あったか ホットミルク"; emoji = "🥛";
      } else if(one.id === "tamago"){
        kind = "plate"; name = "ふわふわ ゆでたまご"; emoji = "🥚";
      } else if(one.id === "cheese"){
        kind = "plate"; name = "とろとろ ちーず"; emoji = "🧀";
      } else {
        kind = "plate"; name = "ふっくら さかなソテー"; emoji = "🐟";
      }
    } else if(fruit >= 1 && veg === 0 && other === 0){
      kind = "juice"; emoji = "🥤";
      name = namesPhrase(selected) + "の ミックスジュース";
    } else if(fruit >= 1 && veg === 0 && onlyMilkOther){
      kind = "smoothie"; emoji = "🥤";
      var fruitsOnly = selected.filter(function(s){ return s.cat === "fruit"; });
      name = fruitsOnly.length === 1
        ? fruitsOnly[0].name + "の ミルクスムージー"
        : namesPhrase(fruitsOnly) + "の フルーツスムージー";
    } else if(veg >= 1 && fruit === 0 && (other === 0 || onlyMilkOther)){
      /* やさいだけ（＋ぎゅうにゅう）はポタージュ／シチュー */
      var vegOnly = selected.filter(function(s){ return s.cat === "veg"; });
      if(vegOnly.length === 1){
        var s2 = VEG_SOUP[vegOnly[0].id] || "ポタージュ";
        kind = s2 === "シチュー" ? "stew" : "potage";
        name = vegOnly[0].name + (onlyMilkOther ? "の まろやか" + s2 : s2);
      } else if(vegOnly.length === 2){
        kind = "potage";
        name = namesPhrase(vegOnly) + "の " + (onlyMilkOther ? "まろやかポタージュ" : "ポタージュ");
      } else {
        kind = h % 2 ? "stew" : "potage";
        name = namesPhrase(vegOnly) + "の やさい" + (kind === "stew" ? "シチュー" : "ポタージュ");
      }
      emoji = "🍲";
    } else if(fruit >= 1 && veg >= 1 && (other === 0 || onlyMilkOther)){
      kind = "smoothie"; emoji = "🥤";
      name = namesPhrase(selected.filter(function(s){ return s.cat !== "other"; })) +
             "の にじいろスムージー";
    } else if(has("tamago") && has("cheese")){
      kind = "omelette"; emoji = "🍳";
      name = veg >= 1 ? "やさいと ちーずの ふわとろオムレツ" : "ふわとろ ちーずオムレツ";
    } else if(has("tamago") && veg >= 1){
      kind = "omelette"; emoji = "🍳";
      name = namesPhrase(selected.filter(function(s){ return s.cat === "veg"; })) + "の やさいオムレツ";
    } else if(has("cheese") && (has("potato") || has("kabocha") || veg >= 2)){
      kind = "gratin"; emoji = "🥘";
      name = namesPhrase(selected.filter(function(s){ return s.cat === "veg"; })) + "の とろーりグラタン";
    } else if(has("sakana") && veg >= 1){
      kind = "stew"; emoji = "🍲";
      name = "さかなと " + namesPhrase(selected.filter(function(s){ return s.cat === "veg"; })) + "の あんかけシチュー";
    } else if(has("sakana")){
      kind = "plate"; emoji = "🐟";
      name = fruit >= 1 ? "さかなと くだものの にじいろサラダ" : "ふっくら さかなソテー";
      if(fruit >= 1) kind = "salad";
    } else if(fruit >= 1 && veg === 0){
      kind = "salad"; emoji = "🥗";
      name = namesPhrase(selected.filter(function(s){ return s.cat === "fruit"; })) + "の フルーツサラダ";
    } else if(veg >= 1 && fruit >= 1){
      kind = "salad"; emoji = "🥗";
      name = "にじいろサラダ";
    } else if(veg >= 1){
      kind = h % 2 ? "fry" : "stew"; emoji = h % 2 ? "🍳" : "🍲";
      name = namesPhrase(selected.filter(function(s){ return s.cat === "veg"; })) +
             (kind === "fry" ? "の にこにこいためもの" : "の あったかシチュー");
    } else {
      kind = "plate"; emoji = selected[0].emoji;
      name = namesPhrase(selected) + "の スペシャルお料理";
    }

    var drink = kind === "juice" || kind === "smoothie" || kind === "milk";
    return {
      name: name, kind: kind, emoji: emoji, hash: h,
      label: KIND_LABEL[kind] || "お料理",
      drink: drink,
      verb: drink ? "のむ" : "たべる"
    };
  }

  /* ---------- dish illustration (drawn to match the kind) ---------- */
  function blendColor(cream){
    var r=0,g=0,b=0,n=0;
    selected.forEach(function(ing){
      if(ing.id === "milk") return;
      r+=ing.color[0]; g+=ing.color[1]; b+=ing.color[2]; n++;
    });
    if(!n){ r=250; g=240; b=220; n=1; }
    r = Math.round(r/n*(1-cream) + 255*cream);
    g = Math.round(g/n*(1-cream) + 244*cream);
    b = Math.round(b/n*(1-cream) + 214*cream);
    return "rgb(" + r + "," + g + "," + b + ")";
  }
  function shade(rgb, f){
    var m;
    if(rgb.charAt(0) === "#"){
      m = [1, 3, 5].map(function(i){ return parseInt(rgb.substr(i, 2), 16); });
    } else {
      m = rgb.match(/\d+/g).map(Number);
    }
    return "rgb(" + m.map(function(v){ return Math.max(0, Math.min(255, Math.round(v*f))); }).join(",") + ")";
  }
  /* 「変な味」の時は、少し濁った緑っぽい色合いにする */
  function weirdColor(rgb){
    var m = rgb.match(/\d+/g).map(Number);
    var murk = [116, 152, 72];
    return "rgb(" + m.map(function(v, i){
      return Math.round(v * 0.55 + murk[i] * 0.45);
    }).join(",") + ")";
  }
  function garnishSpans(spots, size, dish){
    var html = "";
    var order = (dish && dish.garnish && dish.garnish.length)
      ? dish.garnish.concat(dish.main || [])
      : selected;
    order.slice(0, spots.length).forEach(function(ing, i){
      html += '<span class="garnish" style="left:' + spots[i][0] + '%;top:' + spots[i][1] +
              '%;font-size:' + size + 'px;transform:translate(-50%,-50%) rotate(' +
              (i % 2 ? 10 : -10) + 'deg)">' + ing.emoji + '</span>';
    });
    return html;
  }

  function dishVisualHTML(dish){
    var color, dark, light;
    if(dish.kind === "fail"){
      var pat = dish.failPattern;
      var seed = dish.hash % 4;
      var blobSets = [
        [[62,84,13],[104,78,17],[140,88,11],[86,96,9]],
        [[56,90,10],[96,82,14],[138,80,15],[118,97,8]],
        [[70,80,16],[116,90,12],[146,84,9],[48,92,8]],
        [[60,88,12],[92,76,10],[128,86,16],[104,98,9]]
      ];
      var blobs = blobSets[seed].map(function(b, i){
        return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] +
               '" fill="' + (i % 2 ? shade(pat.soup, 1.18) : shade(pat.soup, 0.78)) +
               '" opacity=".85"/>';
      }).join("");
      return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
        /* へんなにおいの湯気 */
        '<path d="M64 42 q12-10 2-22 q-8-10 4-18 M104 40 q12-10 2-22 q-8-10 4-18 M142 44 q12-10 2-22" fill="none" stroke="#8aa86b" stroke-width="6" stroke-linecap="round" opacity=".75"/>' +
        '<path d="M20 92 L180 92 Q174 160 118 174 L82 174 Q26 160 20 92Z" fill="' + pat.bowl + '"/>' +
        '<ellipse cx="100" cy="92" rx="80" ry="21" fill="' + pat.soup + '"/>' +
        blobs +
        /* ぐるぐる目みたいな渦 */
        '<path d="M84 88 a9 9 0 1 1 9 9 a6 6 0 1 0 -6 -6" fill="none" stroke="rgba(67,48,42,.55)" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M126 92 a7 7 0 1 1 7 7 a4.5 4.5 0 1 0 -4.5 -4.5" fill="none" stroke="rgba(67,48,42,.45)" stroke-width="3.5" stroke-linecap="round"/>' +
        /* こぼれたしずく */
        '<path d="M34 104 q-4 20 5 28 q9-8 5-28Z" fill="' + pat.soup + '" opacity=".9"/>' +
        '<path d="M164 106 q-4 16 4 23 q8-7 4-23Z" fill="' + pat.soup + '" opacity=".8"/>' +
        '<rect x="66" y="174" width="68" height="12" rx="6" fill="' + shade(pat.bowl, 0.8) + '"/>' +
        '</svg>' +
        '<span class="garnish" style="left:18%;top:16%;font-size:38px;transform:translate(-50%,-50%) rotate(-10deg)">' + pat.deco[0] + '</span>' +
        '<span class="garnish" style="left:84%;top:20%;font-size:34px;transform:translate(-50%,-50%) rotate(10deg)">' + pat.deco[1] + '</span>' +
        '<span class="garnish" style="left:50%;top:38%;font-size:40px;transform:translate(-50%,-50%)">' + pat.emoji + '</span>';
    }
    if(dish.kind === "juice" || dish.kind === "smoothie"){
      color = blendColor(dish.kind === "smoothie" ? 0.34 : 0.08);
      if(dish.weird) color = weirdColor(color);
      dark = shade(color, 0.82); light = shade(color, 1.12);
      var swirl = dish.kind === "smoothie"
        ? '<ellipse cx="100" cy="62" rx="34" ry="9" fill="rgba(255,255,255,.85)"/>' +
          '<path d="M74 62 Q100 48 126 62 Q100 72 74 62Z" fill="rgba(255,255,255,.55)"/>'
        : '<ellipse cx="100" cy="60" rx="36" ry="8" fill="' + light + '"/>';
      return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
        /* straw */
        '<path d="M118 58 L140 8 L154 12 L134 62Z" fill="#ff6b4a"/>' +
        '<path d="M126 34 L142 38 M121 48 L137 52" stroke="#fff" stroke-width="5"/>' +
        /* glass */
        '<path d="M58 52 L68 168 Q70 182 86 182 L114 182 Q130 182 132 168 L142 52Z" fill="rgba(255,255,255,.45)"/>' +
        /* juice inside */
        '<path d="M63 66 L71 164 Q73 176 86 176 L114 176 Q127 176 129 164 L137 66Z" fill="' + color + '"/>' +
        '<path d="M63 66 L71 164 Q73 176 86 176 L92 176 Q82 120 80 66Z" fill="rgba(255,255,255,.28)"/>' +
        swirl +
        /* bubbles */
        '<circle cx="86" cy="140" r="6" fill="rgba(255,255,255,.65)"/>' +
        '<circle cx="112" cy="118" r="4.5" fill="rgba(255,255,255,.65)"/>' +
        '<circle cx="98" cy="96" r="3.5" fill="rgba(255,255,255,.7)"/>' +
        '<circle cx="120" cy="152" r="3.5" fill="rgba(255,255,255,.55)"/>' +
        /* rim */
        '<ellipse cx="100" cy="52" rx="43" ry="10" fill="none" stroke="rgba(120,160,180,.75)" stroke-width="5"/>' +
        '<path d="M58 52 L68 168 Q70 182 86 182 L114 182 Q130 182 132 168 L142 52" fill="none" stroke="rgba(120,160,180,.55)" stroke-width="4"/>' +
        '</svg>' +
        garnishSpans([[24,20],[80,14],[16,52],[86,48]], 36, dish);
    }
    if(dish.kind === "milk"){
      return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
        '<path d="M78 34 q8-12 0-24 M104 34 q8-12 0-24" fill="none" stroke="var(--sub)" stroke-width="6" stroke-linecap="round" opacity=".6"/>' +
        '<path d="M142 92 q34 4 30 30 q-4 24-32 24" fill="none" stroke="#7fb3d9" stroke-width="13"/>' +
        '<path d="M52 62 L58 158 Q60 176 80 176 L122 176 Q142 176 144 158 L150 62Z" fill="#a8d4f0"/>' +
        '<ellipse cx="101" cy="62" rx="49" ry="13" fill="#fff8ec"/>' +
        '<ellipse cx="101" cy="62" rx="49" ry="13" fill="none" stroke="#7fb3d9" stroke-width="5"/>' +
        '<circle cx="84" cy="118" r="6" fill="#43302a"/><circle cx="118" cy="118" r="6" fill="#43302a"/>' +
        '<path d="M92 132 Q101 141 110 132" fill="none" stroke="#43302a" stroke-width="5" stroke-linecap="round"/>' +
        '</svg>';
    }
    if(dish.kind === "potage" || dish.kind === "stew" || dish.kind === "salad"){
      color = dish.kind === "salad" ? "#bfe8b0" : blendColor(dish.kind === "potage" ? 0.38 : 0.16);
      if(dish.weird) color = weirdColor(color);
      dark = shade(color, 0.8);
      var bowl = dish.kind === "salad" ? "#7ec850" : "#ff8a5c";
      var bowlDark = dish.kind === "salad" ? "#5da83a" : "#e56b3d";
      return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
        '<path d="M72 40 q9-13 0-26 M104 40 q9-13 0-26 M134 40 q9-13 0-26" fill="none" stroke="var(--sub)" stroke-width="6" stroke-linecap="round" opacity=".55"/>' +
        '<path d="M22 88 L178 88 Q172 158 118 172 L82 172 Q28 158 22 88Z" fill="' + bowl + '"/>' +
        '<path d="M22 88 L178 88 Q176 112 162 130 L38 130 Q24 112 22 88Z" fill="' + bowlDark + '" opacity=".45"/>' +
        '<ellipse cx="100" cy="88" rx="78" ry="20" fill="' + color + '"/>' +
        '<ellipse cx="100" cy="88" rx="78" ry="20" fill="none" stroke="' + dark + '" stroke-width="4" opacity=".5"/>' +
        '<path d="M58 84 Q84 74 104 84 Q84 92 58 84Z" fill="rgba(255,255,255,.5)"/>' +
        '<rect x="66" y="172" width="68" height="12" rx="6" fill="' + bowlDark + '"/>' +
        '</svg>' +
        garnishSpans([[34,36],[52,30],[68,37],[44,42],[60,43]], 34, dish);
    }
    if(dish.kind === "omelette" || dish.kind === "fry"){
      return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
        '<ellipse cx="100" cy="118" rx="86" ry="46" fill="var(--card)"/>' +
        '<ellipse cx="100" cy="118" rx="86" ry="46" fill="none" stroke="var(--dot)" stroke-width="8"/>' +
        '<path d="M38 118 Q42 66 100 62 Q158 66 162 118 Q100 140 38 118Z" fill="' + (dish.weird ? "#c2cf6b" : "#ffc93c") + '"/>' +
        '<path d="M52 104 Q70 76 104 74" fill="none" stroke="#ffe08a" stroke-width="10" stroke-linecap="round"/>' +
        '<path d="M72 44 q8-11 0-22 M108 44 q8-11 0-22" fill="none" stroke="var(--sub)" stroke-width="6" stroke-linecap="round" opacity=".55"/>' +
        '</svg>' +
        garnishSpans([[36,44],[56,36],[72,46],[46,54],[64,56]], 30, dish);
    }
    if(dish.kind === "gratin"){
      color = blendColor(0.3); dark = shade(color, 0.82);
      return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
        '<path d="M72 42 q9-13 0-26 M108 42 q9-13 0-26" fill="none" stroke="var(--sub)" stroke-width="6" stroke-linecap="round" opacity=".55"/>' +
        '<ellipse cx="24" cy="104" rx="16" ry="10" fill="#c2542c"/>' +
        '<ellipse cx="176" cy="104" rx="16" ry="10" fill="#c2542c"/>' +
        '<path d="M28 92 L172 92 Q166 156 116 168 L84 168 Q34 156 28 92Z" fill="#e56b3d"/>' +
        '<ellipse cx="100" cy="92" rx="72" ry="19" fill="#ffcf5c"/>' +
        '<circle cx="66" cy="90" r="9" fill="#ffb703"/><circle cx="102" cy="84" r="11" fill="#ffb703"/>' +
        '<circle cx="134" cy="92" r="8" fill="#f59e0b"/><circle cx="84" cy="98" r="6" fill="#f59e0b"/>' +
        '</svg>' +
        garnishSpans([[30,34],[70,30],[50,26],[22,48],[80,48]], 32, dish);
    }
    /* plate: single-item dishes and anything else */
    return '<svg viewBox="0 0 200 200" aria-hidden="true">' +
      '<ellipse cx="100" cy="128" rx="84" ry="42" fill="var(--card)"/>' +
      '<ellipse cx="100" cy="128" rx="84" ry="42" fill="none" stroke="var(--dot)" stroke-width="8"/>' +
      '<path d="M70 52 q8-11 0-22 M106 52 q8-11 0-22" fill="none" stroke="var(--sub)" stroke-width="6" stroke-linecap="round" opacity=".5"/>' +
      '</svg>' +
      '<span class="garnish" style="left:50%;top:46%;font-size:84px;transform:translate(-50%,-50%)">' +
      dish.emoji + '</span>';
  }


  function tasteComment(dish, weirdLine){
    if(dish.kind === "fail"){
      var names = selected.map(function(x){ return x.name; }).join("と ");
      return "あれれ…？ " + names + "が ぜんぶ まざったら、" +
             dish.failPattern.comment;
    }
    if(weirdLine){
      var allNames = selected.map(function(s){ return s.name; }).join("と ");
      return "あれれ…？ " + allNames + "が まざったら、" + weirdLine +
             " たべたことがない ふしぎな あじだね。でも なんだか わらっちゃう！";
    }
    var a = selected[0];
    var b = selected[1];
    var closing = {
      juice: "ごくごく のめる、さわやかな ジュースだね！",
      smoothie: "とろっと まろやかで、ごくごく のめちゃうね！",
      milk: "あったかくて、ほっとする あじだね。",
      potage: "あったかくて とろとろ、ほっぺが おちそうだね！",
      stew: "ぐつぐつ にこんで、あじが しみしみだね！",
      salad: "しゃきしゃき さっぱり、にじいろの おいしさだね！",
      omelette: "ふわふわ とろとろ、たまごの いい においだね！",
      gratin: "とろーり ちーずが のびて、あったかいね！",
      fry: "じゅうじゅう いためて、こうばしい においだね！",
      plate: "ひとくち たべたら、にこにこに なっちゃう おいしさだね！"
    }[dish.kind] || "";
    if(!b){
      return a.name + "の " + a.taste + " あじが ぎゅっと つまってるよ。" + closing;
    }
    var templates = [
      a.name + "の " + a.taste + " あじと、" + b.name + "の " + b.taste + " あじが なかよく まざって、とっても おいしいね！",
      "まず " + a.name + "の " + a.taste + " あじが ふわっと ひろがって、あとから " + b.name + "の " + b.taste + " あじが やってくるよ。すごい くみあわせだね！",
      a.name + "は " + a.taste + " あじ、" + b.name + "は " + b.taste + " あじ。ふたりが てを つないだみたいに、ぴったりの おいしさだね！"
    ];
    var extra = (dish.garnish && dish.garnish.length)
      ? " " + dish.garnish.map(function(x){ return x.name; }).join("と ") +
        "を そえてあるから、もっと おいしくなってるよ！"
      : selected.length >= 3
        ? " ほかの ざいりょうも みんなで ちからを あわせてるよ！"
        : "";
    return templates[dish.hash % templates.length] + extra + " " + closing;
  }

  var WEIRD_PRAISES = ["できたけど… あれれ？", "うわあ、なんだか へんだぞ？", "できあがり…？ くんくん…"];
  /* 失敗メニューを食べた後のリアクション20種（ランダム、読み上げ込み） */
  var FAIL_EAT_REACTIONS = [
    {head:"うわー！ きもちわるい あじ！", body:"おくちの なかが へんな かんじに なっちゃったよ！"},
    {head:"あたまが ガンガンしてきた！", body:"へんな あじで、あたまが ガンガン いってるよ！"},
    {head:"めが まわってきたぞ！", body:"ぐるぐる ぐるぐる、めが まわってきたよ！"},
    {head:"くしゃみが でそうだぞ！", body:"はなが むずむずして、はっくしょんって なりそう！"},
    {head:"からだが ぷるぷる ふるえてきた！", body:"ぷるぷる ぷるぷる、ゼリーに なったみたいだよ！"},
    {head:"どうぶつっぽい あじが した！", body:"どうぶつえんの においみたいな あじだったよ！"},
    {head:"ねんどを たべたみたいだ！", body:"ねんどみたいな あじが おくちに のこってるよ！"},
    {head:"くつしたの あじが するぞ！", body:"はいたあとの くつしたみたいな あじが したよ！"},
    {head:"おなかが ゴロゴロ いってる！", body:"おなかの なかで ゴロゴロ、かみなりが なってるみたい！"},
    {head:"したが びりびりする！", body:"したが びりびりして、へんな かんじだよ！"},
    {head:"ゆめに でてきそうな あじだ！", body:"こわい ゆめに でてきそうな、へんな あじだったよ！"},
    {head:"カエルの ぬまの あじが した！", body:"どろどろの ぬまを たべたみたいな あじだよ！"},
    {head:"くさくて はなが まがっちゃう！", body:"くさくて くさくて、はなが きゅーって なっちゃった！"},
    {head:"ほっぺが きゅーって なった！", body:"すっぱくて にがくて、ほっぺが きゅーって なったよ！"},
    {head:"したが びりびりするぞ！", body:"ぴりぴりして へんな あじで、したが びりびり するよ！"},
    {head:"へんな ゆめを みそうだ！", body:"ねたら へんな ゆめを みちゃいそうな あじだよ！"},
    {head:"からだが ぷるぷるしてきた！", body:"へんな あじで、からだが ぷるぷる ふるえてきたよ！"},
    {head:"いぬの ごはんみたいな あじだ！", body:"ワンちゃんの ごはんを たべたみたいな あじだったよ！"},
    {head:"どろを たべたみたいだ！", body:"どろどろの どろを たべたみたいな あじが したよ！"},
    {head:"むしが とんでる きぶんだ！", body:"おくちの なかを むしが ぶんぶん とんでる きぶんだよ！"}
  ];
  /* 食べた後のリアクションは、プールを一巡するまで繰り返さない
     （ランダムだと同じものばかり出ているように見えるため） */
  var lastFailEat = null, lastSuccessEat = null;
  function pickFailEatReaction(){
    lastFailEat = pickFromBag(FAIL_EAT_REACTIONS, lastFailEat);
    return lastFailEat;
  }
  /* 成功時も毎回違うリアクションにする（食べ物20種・飲み物20種） */
  var SUCCESS_EAT_REACTIONS = [
    {head:"ぱくぱく… おいしい！", body:"ほっぺが おちそうなくらい おいしいね！"},
    {head:"うまーい！！", body:"てんさいシェフの あじが するよ！"},
    {head:"もぐもぐ、さいこう！", body:"おなかが よろこんでるよ！"},
    {head:"わあ、ほっぺが おちちゃう！", body:"あまくて やさしい あじだね！"},
    {head:"ぱくっ！ にこにこに なっちゃった！", body:"たべたら げんきが でてきたよ！"},
    {head:"おかわり ほしいくらい おいしい！", body:"また つくって ほしいな！"},
    {head:"もぐもぐ… しあわせ〜！", body:"からだの なかが ぽかぽかしてきたよ！"},
    {head:"すごい！ おみせの あじみたい！", body:"シェフの うでが あがってるね！"},
    {head:"ぱくぱく、とまらないよ！", body:"おくちの なかが おまつりみたいだね！"},
    {head:"にこにこ、ごきげんだよ！", body:"おいしくて、うたいたく なっちゃった！"},
    {head:"わあ、さわやかな あじだね！", body:"すっきりしてて、きぶんまで さわやかに なったよ！"},
    {head:"あまずっぱくて、おいしい！", body:"ほっぺが きゅーって なって、にこにこしちゃった！"},
    {head:"ほっこりする あじだね！", body:"あったかくて、こころまで ほっこりしてきたよ！"},
    {head:"げんきが でてきたぞ！", body:"たべたら ちからが わいてきて、はしりたく なっちゃった！"},
    {head:"いい においが するね！", body:"くんくん… いい においだけで おなかが すいてきちゃう！"},
    {head:"つるつる はいっちゃう！", body:"つるつる すべって、おくちに すいすい はいってくるよ！"},
    {head:"からだが ぽかぽかしてきた！", body:"おなかの なかから あったかく なってきたよ！"},
    {head:"ふわふわで、やさしい あじ！", body:"おくちの なかで ふわっと とけちゃったよ！"},
    {head:"とろとろで、さいこう！", body:"とろーり とろけて、ほっぺが おちそうだよ！"},
    {head:"しゃきしゃき、おいしいね！", body:"かむたびに しゃきしゃき、たのしい おとが するよ！"}
  ];
  var SUCCESS_DRINK_REACTIONS = [
    {head:"ごくごく… おいしい！", body:"のどが すっきり、さわやかだね！"},
    {head:"ごくごくごく！ さいこう！", body:"からだに しみわたる おいしさだよ！"},
    {head:"わあ、あまい かおり！", body:"ごくごく のんだら げんきに なったよ！"},
    {head:"ぷはー！ おいしかった！", body:"おなかの なかが ひんやり きもちいいね！"},
    {head:"ごくっ！ にこにこに なっちゃった！", body:"もう いっぱい のみたいくらいだよ！"},
    {head:"さわやかで、しあわせ〜！", body:"くだものの あじが ぎゅっと つまってるね！"},
    {head:"さわやかだった！", body:"のんだあと、おくちが すっきり さわやかに なったよ！"},
    {head:"あまずっぱくて、おいしい！", body:"ほっぺが きゅーって なって、にこにこしちゃった！"},
    {head:"ほっぺが おちそうだよ！", body:"あまくて じゅーしーで、ほっぺが おちそうに なったよ！"},
    {head:"げんきが でてきたぞ！", body:"ごくごく のんだら、ちからが わいてきたよ！"},
    {head:"いい においが するね！", body:"くんくん… あまい いい においが ふわっと ひろがったよ！"},
    {head:"つるつる はいっちゃう！", body:"のどを つるつる すべって、すいすい のめちゃうよ！"},
    {head:"からだが ぽかぽかしてきた！", body:"おなかの なかから あったかく なってきたよ！"},
    {head:"ほっこりする あじだね！", body:"やさしい あじで、こころまで ほっこりしてきたよ！"},
    {head:"とろっと まろやかだね！", body:"とろっと してて、まろやかな おいしさだよ！"},
    {head:"ひんやり、きもちいい！", body:"つめたくて ひんやり、のどが きもちよくなったよ！"},
    {head:"ごくごく、とまらないよ！", body:"おいしくて、ごくごくが とまらなくなっちゃった！"},
    {head:"わあ、にじの あじが する！", body:"いろんな あじが まざって、にじみたいに きらきらだよ！"},
    {head:"おかわり ほしいくらい おいしい！", body:"もう いっぱい のみたいな！ また つくって ほしいな！"},
    {head:"にこにこ、ごきげんだよ！", body:"おいしくて、うたいたく なっちゃった！"}
  ];
  function pickSuccessEatReaction(drink){
    var pool = drink ? SUCCESS_DRINK_REACTIONS : SUCCESS_EAT_REACTIONS;
    lastSuccessEat = pickFromBag(pool, lastSuccessEat);
    return lastSuccessEat;
  }
  var PRAISES = ["よくできました！", "すごい！ だいせいこう！", "てんさいシェフだね！", "わあ！ おいしそう！"];

  /* ---------- cooking sequence ---------- */
  var cookTimers = [];
  cookBtn.addEventListener("click", function(){
    if(cooking) return;
    if(potFleeing || potSpilling || potExploding){ blockedReaction(null); return; }
    ctx();
    resetPotStreak();
    if(!selected.length){
      setBubble("まずは ざいりょうを タップして えらんでね！");
      potArea.classList.remove("shake");
      void potArea.offsetWidth;
      potArea.classList.add("shake");
      tone(300, .18, "sine", .16, 0, 220);
      speak("ざいりょうを えらんでね");
      return;
    }
    cooking = true;
    cancelAllFlights();  /* settle any ingredient still flying in */
    render();
    cookBtn.disabled = true;
    cookBtn.classList.remove("ready");
    cookBtn.textContent = "まぜまぜ… まぜまぜ…";
    potArea.classList.add("cooking");
    setBubble("まぜまぜ、まぜまぜ…");
    speak("まぜまぜ、まぜまぜ");

    /* bubbles in the soup */
    bubblesBox.innerHTML = "";
    for(var i=0;i<10;i++){
      var dot = document.createElement("i");
      var size = (8 + Math.random()*14) * window.Asobi.u();
      dot.style.width = size + "px";
      dot.style.height = size + "px";
      dot.style.left = (26 + Math.random()*48) + "%";
      dot.style.top = (22 + Math.random()*12) + "%";
      dot.style.animationDelay = (Math.random()*0.8) + "s";
      bubblesBox.appendChild(dot);
    }

    var soundTimer = setInterval(function(){
      bubbleSound();
      if(Math.random() < .5) clinkSound();
    }, 260);
    cookTimers.push(soundTimer);

    var cookingDish = decideDish();
    var drink = cookingDish.drink;
    var willFail = cookingDish.kind === "fail";
    cookTimers.push(setTimeout(function(){
      setBubble(drink ? "あわあわ… じゅーしーに なってきたよ！" : "ぐつぐつ… ぐつぐつ…");
    }, 1000));
    cookTimers.push(setTimeout(function(){
      setBubble(willFail ? "なんだか へんな においが してきたよ…！"
        : drink ? "あまい かおりが してきたよ！" : "いい においが してきたよ！");
      tone(784, .25, "triangle", .16);
      tone(988, .3, "triangle", .16, .16);
    }, 1900));
    cookTimers.push(setTimeout(function(){
      clearInterval(soundTimer);
      finishCooking();
    }, 2800));
  });

  function finishCooking(){
    cooking = false;
    potArea.classList.remove("cooking");
    bubblesBox.innerHTML = "";
    cookBtn.disabled = false;
    cookBtn.classList.add("ready");

    var dish = decideDish();
    dish.weird = dish.kind === "fail";
    var weirdLine = dish.weird ? dish.failPattern.comment : null;
    currentDish = dish;
    cookBtn.textContent = dish.emoji + " まぜまぜ " + dish.label + "を つくる！";
    var praise = dish.weird
      ? WEIRD_PRAISES[dish.hash % WEIRD_PRAISES.length]
      : PRAISES[dish.hash % PRAISES.length];
    document.getElementById("praise").textContent = praise;
    document.getElementById("resultCard").classList.toggle("weird", dish.weird);
    var dishEmoji = document.getElementById("dishEmoji");
    dishEmoji.innerHTML = dishVisualHTML(dish);
    dishEmoji.setAttribute("aria-label", dish.name + "の イラスト");
    dishEmoji.classList.remove("eaten");
    dishEmoji.classList.toggle("weird", dish.weird);
    document.getElementById("dishName").textContent = dish.name;
    var tasteText = tasteComment(dish, weirdLine);
    document.getElementById("taste").textContent = tasteText;

    var used = document.getElementById("used");
    used.innerHTML = "";
    selected.forEach(function(ing){
      var chip = document.createElement("span");
      chip.textContent = ing.emoji + " " + ing.name;
      used.appendChild(chip);
    });

    var eatBtn = document.getElementById("eatBtn");
    eaten = false;
    eatBtn.disabled = false;
    eatBtn.textContent = dish.drink ? "😋 のむ！" : "😋 たべる！";

    /* confetti stars */
    var confetti = document.getElementById("confetti");
    confetti.innerHTML = "";
    var marks = dish.weird ? ["🌀","💨","⭐","😆"] : ["⭐","✨","💛","🎉","🌟"];
    for(var i=0;i<(dish.weird ? 16 : 26);i++){
      var m = document.createElement("i");
      m.textContent = marks[i % marks.length];
      m.style.left = (Math.random()*96) + "%";
      m.style.fontSize = (15 + Math.random()*17) * window.Asobi.u() + "px";
      m.style.animationDelay = (Math.random()*0.7) + "s";
      confetti.appendChild(m);
    }

    overlay.classList.add("open");
    if(dish.weird){ weirdSound(); } else { fanfare(); }
    setBubble(dish.weird ? "できあがり…？ あれれ？" : "できあがり！");
    /* read the whole thing aloud: praise, dish name, and the taste comment */
    speakAll([praise + " " + dish.name + "の できあがり！"].concat(splitSentences(tasteText)));
    document.getElementById("againBtn").focus();
  }

  /* ---------- eat / gochisousama / again ---------- */
  var eaten = false;
  var currentDish = null;

  /* Close the modal and return to a fresh, empty pot for another round.
     keepSpeaking: the gochisousama line keeps playing after closing. */
  function resetForNext(bubbleText, keepSpeaking){
    overlay.classList.remove("open");
    if(!keepSpeaking) stopSpeaking();
    cancelAllFlights();
    selected = [];
    eaten = false;
    cooking = false;
    potArea.classList.remove("cooking", "shake", "full-shake", "landed", "tickle",
      "tickle-hop", "tickle-spin", "tickle-squish", "tickle-dodge", "tickle-roll",
      "heating", "exploded", "reform",
      "flee-left", "flee-right", "return-left", "return-right", "away", "spill-tip");
    potArea.style.removeProperty("--heat");
    resetPotStreak();
    document.getElementById("resultCard").classList.remove("weird");
    document.getElementById("dishEmoji").classList.remove("weird", "eaten");
    bubblesBox.innerHTML = "";
    cookBtn.disabled = false;
    setBubble(bubbleText, true);
    render();
    window.scrollTo({top:0, behavior:"smooth"});
  }

  document.getElementById("eatBtn").addEventListener("click", function(){
    var eatBtn = this;
    if(eatBtn.disabled) return;

    if(eaten){
      /* 「ごちそうさま！」: say it, close the modal, start over */
      eatBtn.disabled = true;
      tone(880, .3, "triangle", .18, 0, 1174.66);
      tone(1318.5, .45, "triangle", .16, .18);
      speakAll(["ごちそうさま！", "また つくってね！"]);
      resetForNext("ごちそうさま！ また つくってね！", true);
      return;
    }

    /* 「たべる！／のむ！」: eating show, then the button becomes ごちそうさま */
    eaten = true;
    nomSound();
    var drink = currentDish && currentDish.drink;
    var weird = currentDish && currentDish.weird;
    var dishEmoji = document.getElementById("dishEmoji");
    dishEmoji.classList.add("eaten");
    var reaction = weird ? pickFailEatReaction() : pickSuccessEatReaction(drink);
    var praiseEl = document.getElementById("praise");
    praiseEl.textContent = reaction.head;
    praiseEl.classList.remove("reaction-pop");
    void praiseEl.offsetWidth;
    praiseEl.classList.add("reaction-pop");
    document.getElementById("taste").textContent = weird
      ? reaction.body + " でも ぜんぶ " + (drink ? "のんじゃった" : "たべちゃった") +
        "！ つぎは おいしいのを つくろうね。「ごちそうさま！」を おしてね。"
      : reaction.body + " ぜんぶ " + (drink ? "のんじゃった" : "たべちゃった") +
        "！ 「ごちそうさま！」を おしてね。";
    eatBtn.textContent = "🙏 ごちそうさま！";
    eatBtn.focus();

    var hearts = document.getElementById("hearts");
    hearts.innerHTML = "";
    for(var i=0;i<8;i++){
      var h = document.createElement("i");
      h.textContent = (weird ? ["🌀","💨","😆"] : ["💛","🧡","❤️"])[i % 3];
      h.style.left = (18 + Math.random()*64) + "%";
      h.style.top = (45 + Math.random()*25) + "%";
      h.style.fontSize = (20 + Math.random()*16) * window.Asobi.u() + "px";
      h.style.animationDelay = (i * 0.12) + "s";
      hearts.appendChild(h);
    }
    speakAll([reaction.head, reaction.body,
              (weird ? "でも ぜんぶ " : "ぜんぶ ") +
              (drink ? "のんじゃった！" : "たべちゃった！")]);
  });

  document.getElementById("againBtn").addEventListener("click", function(){
    popSound(true);
    resetForNext("つぎは なにを つくろうか？", false);
  });

  render();

  /* 選択画面（menu/menu.js）に自分を登録する */
  window.Asobi.register({
    id: "maze",
    name: "お料理まぜまぜ",
    card: [
      '<svg class="menu-scene" viewBox="0 0 300 360" preserveAspectRatio="xMidYMid meet" aria-hidden="true">',
      '<rect x="-600" y="-600" width="1500" height="1560" fill="#e3f4ee"/>',
      '<rect x="18" y="16" width="264" height="206" rx="28" fill="#fffdf7"/>',
      '<g class="mzc-steam" fill="none" stroke="#e5d6c4" stroke-width="5" stroke-linecap="round"><path d="M126 92 q10-10 0-20 q-10-10 0-20"/><path d="M174 88 q10-10 0-20 q-10-10 0-20"/></g>',
      '<g class="mzc-pot"><g transform="translate(48 48) scale(.6)">',
      '<ellipse cx="34" cy="118" rx="30" ry="17" fill="none" stroke="#e56b3d" stroke-width="15"/>',
      '<ellipse cx="306" cy="118" rx="30" ry="17" fill="none" stroke="#e56b3d" stroke-width="15"/>',
      '<path d="M52 96 L66 224 Q70 258 108 258 L232 258 Q270 258 274 224 L288 96 Z" fill="#ff8a5c"/>',
      '<path d="M52 96 L66 224 Q70 258 108 258 L140 258 Q104 190 96 96 Z" fill="rgba(255,255,255,.18)"/>',
      '<ellipse cx="170" cy="96" rx="122" ry="30" fill="#e56b3d"/>',
      '<ellipse cx="170" cy="94" rx="108" ry="24" fill="#ffe3b3"/>',
      '<circle cx="138" cy="176" r="7" fill="#43302a"/>',
      '<circle cx="202" cy="176" r="7" fill="#43302a"/>',
      '<path d="M156 192 Q170 204 184 192" fill="none" stroke="#43302a" stroke-width="6" stroke-linecap="round"/>',
      '<ellipse cx="112" cy="194" rx="13" ry="8" fill="rgba(255,120,120,.55)"/>',
      '<ellipse cx="228" cy="194" rx="13" ry="8" fill="rgba(255,120,120,.55)"/>',
      '</g></g>',
      '<text class="mzc-fall" x="120" y="62" font-size="34" text-anchor="middle">🥕</text>',
      '<text class="mzc-fall mzc-d1" x="152" y="62" font-size="34" text-anchor="middle">🍅</text>',
      '<text class="mzc-fall mzc-d2" x="184" y="62" font-size="34" text-anchor="middle">🌽</text>',
      '<g><rect x="18" y="236" width="60" height="54" rx="14" fill="#fff"/><text x="48.0" y="274.0" font-size="30" text-anchor="middle">🎃</text></g>',
      '<g class="mzc-lit"><rect x="86" y="236" width="60" height="54" rx="14" fill="#fff" stroke="#ff8a5c" stroke-width="4"/><text x="116.0" y="274.0" font-size="30" text-anchor="middle">🥕</text></g>',
      '<g class="mzc-lit"><rect x="154" y="236" width="60" height="54" rx="14" fill="#fff" stroke="#ff8a5c" stroke-width="4"/><text x="184.0" y="274.0" font-size="30" text-anchor="middle">🍅</text></g>',
      '<g><rect x="222" y="236" width="60" height="54" rx="14" fill="#fff"/><text x="252.0" y="274.0" font-size="30" text-anchor="middle">🌽</text></g>',
      '<g><rect x="18" y="298" width="60" height="54" rx="14" fill="#fff"/><text x="48.0" y="336.0" font-size="30" text-anchor="middle">🥦</text></g>',
      '<g><rect x="86" y="298" width="60" height="54" rx="14" fill="#fff"/><text x="116.0" y="336.0" font-size="30" text-anchor="middle">🍎</text></g>',
      '<g><rect x="154" y="298" width="60" height="54" rx="14" fill="#fff"/><text x="184.0" y="336.0" font-size="30" text-anchor="middle">🍌</text></g>',
      '<g><rect x="222" y="298" width="60" height="54" rx="14" fill="#fff"/><text x="252.0" y="336.0" font-size="30" text-anchor="middle">🐟</text></g>',
      '</svg>'
    ].join(""),
    note: 620,
    soundButton: "soundBtn",
    showSound: function(on){
      soundBtn.textContent = on ? "🔊" : "🔇";
      soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
      soundBtn.setAttribute("aria-label", on ? "おとを けす" : "おとを だす");
    },
    onBack: function(){
      if(bubble) bubble.textContent = "まだまだ あそべるよ！";
    },
    /* できあがりの画面は #portraitStage の直下にあり、このゲームの画面を隠しても消えない。
       出るときに閉じないと、選択画面やほかのゲームの上に残る */
    leave: function(){
      if(overlay.classList.contains("open")) resetForNext("すきな ざいりょうを えらんでね！");
    }
  });
})();

/* ゲームを選ぶ画面と、画面の切り替え。ゲームを全部読んだあと、最後に読む */
(function(){
  "use strict";

  /* ---------- shell: menu screen + home button return ---------- */
  var games = window.Asobi.games;
  var menuEl = document.getElementById("screen-menu");
  var holdBtn = document.getElementById("menuHold");

  /* menu tap pop (own tiny synth; respects the shared sound switch) */
  var shellCtx = null;
  function pop(freq){
    if(!window.__asobi.soundOn) return;
    try{
      if(!shellCtx){
        var AC = window.AudioContext || window.webkitAudioContext;
        if(!AC) return;
        shellCtx = new AC();
      }
      if(shellCtx.state === "suspended") shellCtx.resume();
      var t = shellCtx.currentTime;
      var osc = shellCtx.createOscillator(), gain = shellCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.6, t + .16);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(.18, t + .02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + .2);
      osc.connect(gain); gain.connect(shellCtx.destination);
      osc.start(t); osc.stop(t + .25);
    }catch(e){ /* sound is a bonus */ }
  }

  function setScreen(name){
    window.__asobi.screen = name;
    document.body.setAttribute("data-screen", name);
    menuEl.hidden = name !== "menu";
    games.forEach(function(g){
      document.getElementById("screen-" + g.id).hidden = name !== g.id;
    });
    holdBtn.hidden = name === "menu";
    if("speechSynthesis" in window) window.speechSynthesis.cancel();
    games.forEach(function(g){
      if(name !== g.id && g.leave) g.leave();
    });
  }
  /* かぞえてあそぼうの大成功画面から、約4秒後に自動でメニューへ戻るための入口 */
  window.__asobiGoMenu = function(){ setScreen("menu"); };

  /* 選択画面は、登録されたゲーム（window.Asobi）から作る。1 画面に 1 つのゲームのカードを大きく出し、
     左右の矢印で 1 つずつ送る。端まで行ったら反対の端に回る。並びは登録した順。
     id は紹介ページからのリンク（menu/#count など）でも使う */
  var current = 0;
  function openGame(name){
    showCard(games.indexOf(window.Asobi.find(name)), 0);
    setScreen(name);
    var enter = window.Asobi.find(name).enter;
    if(enter) enter();
  }
  function btnId(g){ return "menu" + g.id.charAt(0).toUpperCase() + g.id.slice(1) + "Btn"; }
  var ARROW = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M24 9 L13 20 L24 31" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var many = games.length > 1;
  var carousel = menuEl.querySelector(".menu-carousel");
  carousel.innerHTML =
    '<div class="menu-stage"><div class="menu-cards">' +
    games.map(function(g){
      return '<button class="menu-card" id="' + btnId(g) + '" type="button" hidden>' + g.card +
        '<span class="menu-name">' + g.name + '</span></button>';
    }).join("") + '</div>' +
    (many ? '<button class="menu-arrow menu-prev" type="button" aria-label="まえの ゲーム">' + ARROW + '</button>' +
            '<button class="menu-arrow menu-next" type="button" aria-label="つぎの ゲーム">' + ARROW + '</button>' : '') +
    '</div>' +
    (many ? '<div class="menu-dots" aria-hidden="true">' + games.map(function(){ return "<i></i>"; }).join("") + '</div>' : '') +
    (games.length ? '<button class="menu-play" type="button">あそぶ！</button>' : '');
  var cards = Array.prototype.slice.call(carousel.querySelectorAll(".menu-card"));
  var dots = Array.prototype.slice.call(carousel.querySelectorAll(".menu-dots i"));

  /* カードを出す。dir は送った向き（1 で右から、-1 で左から入る。0 は動かさない） */
  function showCard(i, dir){
    if(!games.length) return;
    current = (i + games.length) % games.length;
    cards.forEach(function(c, k){
      c.hidden = k !== current;
      c.classList.remove("menu-in-next", "menu-in-prev");
    });
    if(dir){
      void cards[current].offsetWidth; /* 同じ向きに続けて送っても、動きをやり直す */
      cards[current].classList.add(dir > 0 ? "menu-in-next" : "menu-in-prev");
    }
    dots.forEach(function(d, k){ d.classList.toggle("is-on", k === current); });
  }
  /* 送ったら、音が on ならゲームの名前を読み上げる */
  function sayName(g){
    if(!window.__asobi.soundOn || !("speechSynthesis" in window)) return;
    try{
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(g.name);
      u.lang = "ja-JP";
      window.speechSynthesis.speak(u);
    }catch(e){ /* 声はおまけ */ }
  }
  function step(dir){
    showCard(current + dir, dir);
    var g = games[current];
    pop(g.note);
    sayName(g);
  }
  function play(){
    var g = games[current];
    if(!g) return;
    pop(g.note);
    openGame(g.id);
  }
  cards.forEach(function(c){ c.addEventListener("click", play); });
  if(many){
    carousel.querySelector(".menu-prev").addEventListener("click", function(){ step(-1); });
    carousel.querySelector(".menu-next").addEventListener("click", function(){ step(1); });
  }
  if(games.length) carousel.querySelector(".menu-play").addEventListener("click", play);
  /* キーボードの左右でも送れるように */
  document.addEventListener("keydown", function(e){
    if(window.__asobi.screen !== "menu" || !many) return;
    if(e.key === "ArrowRight"){ e.preventDefault(); step(1); }
    else if(e.key === "ArrowLeft"){ e.preventDefault(); step(-1); }
  });
  showCard(0, 0);

  /* 紹介ページでゲームを押したら、選択画面をはさまずに始める。
     # は消しておき、読み込み直しやホーム画面への追加では選択画面が出るようにする */
  function openFromLink(){
    var name = location.hash.slice(1);
    if(!window.Asobi.find(name)) return;
    try{ history.replaceState(history.state, "", location.pathname + location.search); }catch(e){ /* 消せなくても遊べる */ }
    openGame(name);
  }
  window.addEventListener("hashchange", openFromLink);
  openFromLink();

  /* 音スイッチは全部のゲームで共通。どれかで切り替えたら、他の表示も合わせる */
  document.addEventListener("click", function(e){
    if(!e.target.closest) return;
    var hit = games.some(function(g){
      return g.soundButton && e.target.closest("#" + g.soundButton);
    });
    if(!hit) return;
    var on = window.__asobi.soundOn;
    games.forEach(function(g){
      if(g.showSound) g.showSound(on);
    });
  });

  /* 左上のおうちのボタンを押すと、メニューへ戻る */
  holdBtn.addEventListener("click", function(e){
    e.preventDefault();
    e.stopPropagation();
    if(window.__asobi.screen === "menu") return;
    if(navigator.vibrate) navigator.vibrate(30);
    pop(520);
    setScreen("menu");
  });
})();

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

  /* 棚は、登録されたゲーム（window.Asobi）から作る。登録した順に上から並ぶ。
     id は紹介ページからのリンク（menu/#count など）でも使う */
  function openGame(name){
    setScreen(name);
    var enter = window.Asobi.find(name).enter;
    if(enter) enter();
  }
  var shelves = menuEl.querySelector(".menu-shelves");
  shelves.innerHTML = games.map(function(g){
    return "\n      <button class=\"menu-shelf\" id=\"menu" + g.id.charAt(0).toUpperCase() + g.id.slice(1) +
      "Btn\" type=\"button\">\n        " + g.picture +
      "\n        <span class=\"menu-name\">" + g.name + "</span>\n      </button>";
  }).join("") + "\n    ";
  games.forEach(function(g, i){
    shelves.children[i].addEventListener("click", function(){
      pop(g.note);
      openGame(g.id);
    });
  });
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

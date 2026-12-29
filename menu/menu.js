/* ゲームを選ぶ画面と、画面の切り替え。ゲームを全部読んだあと、最後に読む */
(function(){
  "use strict";

  /* ---------- shell: menu screen + 3s long-press return ---------- */
  var games = window.Asobi.games;
  var menuEl = document.getElementById("screen-menu");
  var holdBtn = document.getElementById("menuHold");
  var holdRing = document.getElementById("holdRing");
  var CIRC = 2 * Math.PI * 19;
  var HOLD_MS = 3000;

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
    hideHoldTip();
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
  games.forEach(function(g){
    shelves.children[games.indexOf(g)].addEventListener("click", function(){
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

  /* 左上を3秒長押しでメニューへ。途中で離す・ずらす・別の指が触れると中止。
     連打やスライド、通常タップでは切り替わらない */
  var holding = false, holdPointerId = null, holdStartAt = 0, holdRaf = 0;
  var holdStartX = 0, holdStartY = 0;

  function drawRing(progress){
    holdRing.style.strokeDashoffset = String(CIRC * (1 - progress));
  }
  function cancelHold(){
    if(!holding) return;
    holding = false;
    holdPointerId = null;
    cancelAnimationFrame(holdRaf);
    holdBtn.classList.remove("holding");
    holdRing.style.transition = "stroke-dashoffset .25s ease";
    drawRing(0);
  }
  /* 3秒たたずに離したら、長押しだと声と文字で知らせる。戻れたときは出さない。
     iPhone は touchend の中でないと最初の声が出ないので、指のときは touchend で話す */
  var holdTip = document.getElementById("holdTip"), holdTipTimer = 0, holdFailed = false;
  function hideHoldTip(){
    clearTimeout(holdTipTimer);
    if(holdTip) holdTip.hidden = true;
    holdFailed = false;
  }
  function tellHold(){
    if(!holdFailed) return;
    hideHoldTip();
    holdTip.hidden = false;
    holdTipTimer = setTimeout(hideHoldTip, 6000);
    if(!window.__asobi.soundOn || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance("長押ししてね。お子様があやまって操作しないように、戻るボタンは長押しにしています。");
    u.lang = "ja-JP";
    window.speechSynthesis.speak(u);
  }
  function completeHold(){
    holding = false;
    holdPointerId = null;
    cancelAnimationFrame(holdRaf);
    holdBtn.classList.remove("holding");
    holdRing.style.transition = "none";
    drawRing(0);
    if(navigator.vibrate) navigator.vibrate(30);
    pop(520);
    setScreen("menu");
  }
  function holdTick(now){
    if(!holding) return;
    var progress = (now - holdStartAt) / HOLD_MS;
    if(progress >= 1){ completeHold(); return; }
    drawRing(progress);
    holdRaf = requestAnimationFrame(holdTick);
  }
  function startHold(pointerId, x, y){
    if(holding || window.__asobi.screen === "menu") return;
    hideHoldTip();
    holding = true;
    holdPointerId = pointerId;
    holdStartX = x; holdStartY = y;
    holdStartAt = performance.now();
    holdBtn.classList.add("holding");
    holdRing.style.transition = "none";
    drawRing(0);
    holdRaf = requestAnimationFrame(holdTick);
  }

  holdBtn.addEventListener("pointerdown", function(e){
    if(e.button !== undefined && e.button > 0) return;
    e.preventDefault();
    try{ holdBtn.setPointerCapture(e.pointerId); }catch(err){ /* optional */ }
    startHold(e.pointerId, e.clientX, e.clientY);
  });
  holdBtn.addEventListener("pointermove", function(e){
    if(!holding || e.pointerId !== holdPointerId) return;
    var dx = e.clientX - holdStartX, dy = e.clientY - holdStartY;
    if(dx * dx + dy * dy > 26 * 26){ cancelHold(); holdFailed = true; }
  });
  holdBtn.addEventListener("pointerup", function(e){
    if(holding && e.pointerId === holdPointerId){ cancelHold(); holdFailed = true; }
    if(e.pointerType !== "touch") tellHold();
  });
  holdBtn.addEventListener("touchend", tellHold);
  holdBtn.addEventListener("pointercancel", function(e){
    if(holding && e.pointerId === holdPointerId) cancelHold();
  });
  /* 別の指が画面に触れたら中止（子供の手が当たった場合など） */
  document.addEventListener("pointerdown", function(e){
    if(holding && holdPointerId !== null && e.pointerId !== holdPointerId) cancelHold();
  }, true);
  /* 長押し後のclickで下の要素が反応しないように */
  holdBtn.addEventListener("click", function(e){
    e.preventDefault();
    e.stopPropagation();
  });
  /* キーボードでも長押しできるように */
  holdBtn.addEventListener("keydown", function(e){
    if((e.key === "Enter" || e.key === " ") && !e.repeat){
      e.preventDefault();
      startHold(null, 0, 0);
    }
  });
  holdBtn.addEventListener("keyup", function(e){
    if((e.key === "Enter" || e.key === " ") && holding){ cancelHold(); holdFailed = true; tellHold(); }
  });
  holdBtn.addEventListener("blur", cancelHold);
})();

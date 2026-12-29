/* ---------- 縦向き固定 ----------
   端末を横に向けても、メニュー・両ゲームとも縦向きのレイアウトのまま
   位置が変わらないようにする。
   1) まず screen.orientation.lock で縦向きに固定を試みる
      （ホーム画面から開いた時など、効く環境ではこれで回転自体が止まる）
   2) ロックが効かない環境では、横向きになった時に画面全体
      （#portraitStage）を逆向きに回転させて打ち消し、縦向きの
      レイアウト・位置のまま表示する */
(function(){
  "use strict";
  window.__stageRotate = 0; /* #portraitStage にかけている回転角（度） */

  function orientationAngle(){
    try{
      if(window.screen && screen.orientation &&
         typeof screen.orientation.angle === "number"){
        return ((screen.orientation.angle % 360) + 360) % 360;
      }
    }catch(e){ /* 判定できなければ下のフォールバックへ */ }
    if(typeof window.orientation === "number"){
      return ((window.orientation % 360) + 360) % 360;
    }
    return null;
  }

  function update(){
    var w = window.innerWidth, h = window.innerHeight;
    var coarse = false;
    try{ coarse = window.matchMedia("(pointer: coarse)").matches; }catch(e){}
    var angle = orientationAngle();
    var landscape = w > h;
    var rotate = 0, mode = "";
    if(coarse && landscape){
      /* 横向き: 縦向き（portrait-primary）の見た目に戻す向きに逆回転する。
         angle 90=縦が自然な端末を反時計回り、270=時計回りに倒した状態。
         0/180 は横が自然な端末（タブレット等）の場合 */
      rotate = (angle === 270 || angle === 0) ? 90 : -90;
      mode = "is-rotated";
    }else if(coarse && angle === 180){
      /* 上下逆さまの縦向きも、元の向きのままにする */
      rotate = 180;
      mode = "is-upside-down";
    }
    window.__stageRotate = rotate;
    var root = document.documentElement;
    root.classList.toggle("is-rotated", mode === "is-rotated");
    root.classList.toggle("is-upside-down", mode === "is-upside-down");
    root.classList.toggle("is-fixed-portrait", mode !== "");
    if(mode === "is-rotated"){
      root.style.setProperty("--counter-rotate", rotate + "deg");
    }
  }
  update();
  window.addEventListener("resize", update);
  window.addEventListener("orientationchange", function(){
    update();
    setTimeout(update, 60);
    setTimeout(update, 300);
  });
  try{
    if(window.screen && screen.orientation &&
       screen.orientation.addEventListener){
      screen.orientation.addEventListener("change", update);
    }
  }catch(e){ /* 対応していなければ resize で拾う */ }

  /* 縦向きレイアウトから見た画面の高さ（横向きで打ち消している時は
     ビューポートの幅がそれに当たる） */
  window.__localViewportHeight = function(){
    return document.documentElement.classList.contains("is-rotated")
      ? window.innerWidth : window.innerHeight;
  };

  /* ビューポート座標を #portraitStage 内の座標に変換する
     （材料が飛ぶアニメーション等、fixed配置の要素用） */
  window.__toStagePoint = function(x, y){
    var deg = window.__stageRotate || 0;
    if(!deg) return { x: x, y: y };
    var stage = document.getElementById("portraitStage");
    if(!stage) return { x: x, y: y };
    var dx = x - window.innerWidth / 2;
    var dy = y - window.innerHeight / 2;
    var rad = -deg * Math.PI / 180;
    var cos = Math.cos(rad), sin = Math.sin(rad);
    return {
      x: stage.offsetWidth / 2 + dx * cos - dy * sin,
      y: stage.offsetHeight / 2 + dx * sin + dy * cos
    };
  };

  /* 縦向きロックを試みる。効かない環境では静かに諦めて
     上の逆回転で打ち消す */
  var lockAttempted = false;
  function tryLock(){
    if(lockAttempted) return;
    lockAttempted = true;
    try{
      if(!window.screen || !screen.orientation || !screen.orientation.lock) return;
      var p = screen.orientation.lock("portrait-primary");
      if(p && p.catch){
        p.catch(function(){
          try{
            var q = screen.orientation.lock("portrait");
            if(q && q.catch) q.catch(function(){});
          }catch(e){ /* ロック不可の環境 */ }
        });
      }
    }catch(e){ /* ロック不可の環境 */ }
  }
  window.addEventListener("load", tryLock);
  document.addEventListener("pointerdown", function(){
    lockAttempted = false;
    tryLock();
  }, { capture: true, once: true });
  document.addEventListener("fullscreenchange", function(){
    lockAttempted = false;
    tryLock();
  });
})();

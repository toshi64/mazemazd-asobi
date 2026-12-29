/* 子供の誤操作を防ぐ。長押しのメニュー、スワイプ、ピンチ、端スワイプの「戻る」 */
(function(){
  "use strict";

  /* 長押し・右クリックでの選択／コピーメニューを出さない（タップは通常通り） */
  ["contextmenu", "selectstart", "dragstart"].forEach(function(type){
    document.addEventListener(type, function(e){ e.preventDefault(); }, { passive: false });
  });

  /* スマホでは一画面に収まるので、スワイプでページが動いたり
     端から引っ張って戻ったりしないようにする（完成カード内だけ許可）。
     2本指のピンチは画面の大きさによらず常に止める */
  document.addEventListener("touchmove", function(e){
    if(e.touches && e.touches.length > 1){ e.preventDefault(); return; }
    if(window.innerWidth > 859 &&
       !document.documentElement.classList.contains("is-rotated")) return;
    if(e.target && e.target.closest && e.target.closest(".result")) return;
    e.preventDefault();
  }, { passive: false });
  /* ピンチズームで画面が拡大して迷子にならないように
     （iOSのgestureイベントと、トラックパッド等のctrl+ホイール） */
  ["gesturestart", "gesturechange", "gestureend"].forEach(function(type){
    document.addEventListener(type, function(e){ e.preventDefault(); }, { passive: false });
  });
  document.addEventListener("wheel", function(e){
    if(e.ctrlKey) e.preventDefault();
  }, { passive: false });
  document.addEventListener("dblclick", function(e){ e.preventDefault(); }, { passive: false });

  /* 子供が夢中で連打・スライドして、端スワイプの「戻る」で
     アプリを閉じてしまわないように、historyにダミーを積んで
     戻る操作を受け止め、積み直して同じ画面に留まる。
     Androidのシステムジェスチャ自体はページから止められないが、
     「戻る」として届く分はここで吸収できる。
     通常のブラウザ操作を壊さないよう、ホーム画面から開いた時か
     タッチ主体の小さい画面でのみ有効にし、最初のタップで仕掛ける
     （操作なしに積んだ履歴はブラウザに戻る時に飛ばされるため） */
  var backGuardActive = false;
  var backGuardArmed = false;
  function shouldGuardBack(){
    try{
      if(window.matchMedia("(display-mode: standalone)").matches) return true;
      if(window.matchMedia("(display-mode: fullscreen)").matches) return true;
      if(window.navigator.standalone) return true;
      if(window.matchMedia("(pointer: coarse)").matches &&
         window.innerWidth <= 1024) return true;
    }catch(e){ /* 判定できなければ仕掛けない */ }
    return false;
  }
  function pushBackGuard(){
    try{
      history.pushState({ mazemazeBackGuard: true }, "");
      return true;
    }catch(e){ return false; }
  }
  function armBackGuard(){
    if(backGuardArmed || !shouldGuardBack()) return;
    if(pushBackGuard()){
      backGuardArmed = true;
      backGuardActive = true;
    }
  }
  document.addEventListener("pointerdown", armBackGuard, true);
  document.addEventListener("touchstart", armBackGuard, { capture: true, passive: true });
  window.addEventListener("popstate", function(){
    if(!backGuardActive) return;
    /* 戻るを受け止めて積み直す。次のタップでもう1つ積めるよう
       armedは戻しておく（積み直し分が飛ばされる場合の保険） */
    backGuardArmed = false;
    pushBackGuard();
    /* 遊んでいるゲームに知らせる（お料理は吹き出しの文を変える） */
    var game = window.Asobi.find(window.__asobi.screen);
    if(game && game.onBack) game.onBack();
    if(navigator.vibrate) navigator.vibrate(20);
  });
})();

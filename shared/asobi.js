/* ページ全体で使う状態と、ゲームの登録。最初に読む。
   window.__asobi   いまの画面（"menu" かゲームの id）と、音の on/off。5つのゲームで共通
   window.Asobi     ゲームが自分を登録する先。選択画面（menu/menu.js）が、ここから棚と画面の切り替えを作る */
window.__asobi = { screen: "menu", soundOn: true };
(function(){
  "use strict";
  var games = [];
  window.Asobi = {
    games: games,
    /* ゲームを1つ登録する。登録した順に棚に並ぶ
       id          画面の名前。#screen-<id>、#menu<Id>Btn、menu/#<id> に使う
       name        棚に出す名前
       picture     棚に出す絵（<svg>）
       note        棚を押したときの音の高さ
       enter       画面に入るとき（なくてもよい）
       leave       ほかの画面に移るとき（なくてもよい）
       soundButton 音のボタンの id。どれかのゲームで切り替えたら、全部の showSound を呼ぶ
       showSound   音のボタンの見た目を on/off に合わせる
       onBack      このゲーム中に「戻る」を受け止めたとき（shared/guard.js から） */
    register: function(game){ games.push(game); },
    /* CSS の --u（shared/base.css）と同じ大きさの倍率。390x844 のスマホで 1。
       JS で px を決める飛ぶもの・紙吹雪などに掛ける */
    u: function(){
      return Math.max(1, Math.min(window.innerWidth / 390, window.innerHeight / 844));
    },
    find: function(id){
      for(var i = 0; i < games.length; i++) if(games[i].id === id) return games[i];
      return null;
    },
    /* ゲームの画面（HTML）を置く。長押しで戻るボタンの手前に、読んだ順に並ぶ */
    mount: function(html){
      document.getElementById("menuHold").insertAdjacentHTML("beforebegin", html);
    }
  };
})();

/* 誤操作で画面が動いたり、アプリが閉じたりしないようにする */
import { vibrate } from "./util.js";

export function initGuard(onBack) {
  const stop = e => e.preventDefault();
  /* 長押しメニュー・選択・スクロール・ピンチ・ダブルタップの拡大 */
  ["contextmenu", "selectstart", "dragstart", "touchmove", "gesturestart", "gesturechange", "gestureend", "dblclick"]
    .forEach(t => document.addEventListener(t, stop, { passive: false }));
  document.addEventListener("wheel", e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

  /* 端スワイプの「戻る」でアプリを閉じてしまわないように、historyに
     ダミーを積んで受け止める。Androidのシステムジェスチャ自体は止められないが、
     「戻る」として届く分はここで吸収できる。パソコンのブラウザ操作は壊さない。
     （操作なしに積んだ履歴は戻る時に飛ばされるので、タップの時に積む） */
  const mm = q => matchMedia(q).matches;
  const guard = mm("(display-mode: standalone)") || mm("(display-mode: fullscreen)") ||
    navigator.standalone || (mm("(pointer: coarse)") && innerWidth <= 1400);
  if (!guard) return;
  let armed = false;
  const push = () => { try { history.pushState({ mazemaze: true }, ""); return true; } catch { return false; } };
  document.addEventListener("pointerdown", () => { if (!armed) armed = push(); }, true);
  addEventListener("popstate", () => {
    armed = false;
    push();
    vibrate(20);
    onBack();
  });
}

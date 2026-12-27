/* まぜまぜ遊び
   だいどころ（入れる → まぜる）→ おきゃくさんに食べさせる → くりかえし */
import { FRIENDS } from "./data.js";
import { initGuard } from "./guard.js";
import { initKitchen, cook, say } from "./kitchen.js";
import { initServe, serve } from "./serve.js";
import { unlock, isSoundOn, setSound, sfx } from "./sound.js";
import { $, draw, onTap, wait } from "./util.js";

initGuard(() => say("まだまだ あそべるよ！"));
initKitchen();
initServe();

["pointerup", "touchend", "click", "keydown"].forEach(t => document.addEventListener(t, unlock, { capture: true, passive: true }));

/* 音のボタンは大人用。子供がうっかり消さないように、長押しで切りかえる */
const sound = $("soundBtn");
let holding = 0;
const toggle = () => {
  setSound(!isSoundOn());
  sound.textContent = isSoundOn() ? "🔊" : "🔇";
  sound.setAttribute("aria-label", isSoundOn() ? "おとを けす（ながおし）" : "おとを だす（ながおし）");
  sound.classList.remove("holding");
  if (isSoundOn()) sfx.pop();
};
let from = null;
const cancel = () => { clearTimeout(holding); from = null; sound.classList.remove("holding"); };
onTap(sound, e => {
  cancel();
  from = { id: e.pointerId, x: e.clientX || 0, y: e.clientY || 0 };
  sound.classList.add("holding");
  holding = setTimeout(() => { toggle(); cancel(); }, 1500);
});
/* 手のひらが当たっただけ・すべっただけでは切りかえない */
document.addEventListener("pointerdown", e => { if (from && e.pointerId !== from.id) cancel(); });
document.addEventListener("pointermove", e => { if (from && e.pointerId === from.id && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 20) cancel(); });
["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, cancel));

async function play() {
  for (;;) {
    try {
      await serve(await cook(draw(FRIENDS)));
    } catch (err) {
      /* 何が起きても、おなべに戻れば遊べる */
      console.error(err);
      await wait(500);
    }
  }
}
play();

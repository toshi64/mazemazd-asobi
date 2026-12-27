/* まぜまぜ遊び
   だいどころ（入れる → まぜる）→ おきゃくさんに食べさせる → くりかえし */
import { FRIENDS } from "./data.js";
import { initGuard } from "./guard.js";
import { initKitchen, cook, say } from "./kitchen.js";
import { initServe, serve } from "./serve.js";
import { unlock, isSoundOn, setSound, sfx, stopSpeaking } from "./sound.js";
import { $, draw, onTap, wait } from "./util.js";

initGuard(() => say("まだまだ あそべるよ！"));
initKitchen();
initServe();

["pointerup", "touchend", "click", "keydown"].forEach(t => document.addEventListener(t, unlock, { capture: true, passive: true }));
document.addEventListener("visibilitychange", () => { if (document.hidden) stopSpeaking(); });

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
onTap(sound, () => {
  clearTimeout(holding);
  sound.classList.add("holding");
  holding = setTimeout(toggle, 800);
});
["pointerup", "pointercancel", "pointerleave"].forEach(t => sound.addEventListener(t, () => { clearTimeout(holding); sound.classList.remove("holding"); }));

for (;;) {
  try {
    await serve(await cook(draw(FRIENDS)));
  } catch (err) {
    /* 何が起きても、おなべに戻れば遊べる */
    console.error(err);
    await wait(500);
  }
}

/* おなべ。くすぐると段階的に反応する生き物。
   からっぽで触りつづける → 逃げて、戻ってくる
   材料入りで触りつづける → こぼれる
   ものすごく連打する     → 爆発して、集まって元に戻る */
import * as L from "./lines.js";
import { sfx, tone, speak, speakThrottled, holdThrottle } from "./sound.js";
import { $, draw, rand, wait, vibrate, replay, fx, burst, center, reduceMotion, onTap } from "./util.js";

const TICKLES = ["tickle", "tickle-hop", "tickle-spin", "tickle-squish", "tickle-dodge", "tickle-roll"];
const RAPID_WINDOW = 3000;    /* 3秒の間に */
const RAPID_TAPS = 8;         /* 8回タップで爆発 */
const RAPID_INTERVAL = 420;   /* これより速い間隔は連打中とみなし、逃げる・こぼれるは進めない */

const area = $("potArea");
let streak = 0, limitEmpty = 5, limitFilled = 5, taps = [], lastTap = 0;
let calmTimer = 0, heatTimer = 0, faceTimer = 0, sleeping = false;

export const pot = { area, busy: null };   /* busy: null / "flee" / "spill" / "boom" */

export function potFace(name, ms = 0) {
  clearTimeout(faceTimer);
  area.dataset.face = name;
  if (ms) faceTimer = setTimeout(() => { area.dataset.face = "smile"; }, ms);
}
export function sleepPot(on) {
  if (sleeping === on) return false;
  sleeping = on;
  area.classList.toggle("asleep", on);
  potFace(on ? "sleep" : "smile");
  return true;
}
/* ふしぎなものを入れられた時の、おなべの変化。
   [ことば, ずっと残る見た目, しばらくの動き, 顔, 音] */
const MAGIC_REACTIONS = {
  hoshi: ["きんぴかに なっちゃった！", "p-gold", "", "laugh", sfx.sparkle], tougarashi: ["あちちちち！ からーい！", "p-red", "p-shiver", "scared", sfx.up],
  fuusen: ["ふわふわ ういちゃうよー！", "p-pink", "p-float", "open", sfx.whoosh], kutsushita: ["くっさーい！ やめてー！", "p-brown", "", "dizzy", sfx.weird],
  obake: ["すけすけに なっちゃった！", "p-ghost", "p-float", "scared", sfx.fall], robot: ["ウィーン ガシャン！", "p-grey", "p-shiver", "open", sfx.zap],
  koori: ["さむいさむい！ ぶるぶる！", "p-blue", "p-shiver", "scared", sfx.crack], kyouryu: ["がおーっ！ つよいぞー！", "p-green", "", "open", sfx.roar],
  rocket: ["ごごごご！ とんじゃうー！", "p-grey", "p-float", "open", sfx.whoosh], kaminari: ["びりびりびりー！", "p-gold", "p-shiver", "dizzy", sfx.zap],
  tane: ["ぽかぽか いいきもち！", "p-gold", "", "laugh", sfx.sparkle], onpu: ["るんるん おどっちゃう！", "p-purple", "p-float", "laugh", sfx.tune],
  unchi: ["うわあ！ うんち いれたー！？", "p-brown", "", "scared", sfx.fart], ari: ["こちょこちょ くすぐったい！", "", "p-shiver", "laugh", () => sfx.giggle(true)],
  niji: ["なないろ おなべだー！", "p-rainbow", "", "laugh", sfx.sparkle], tako: ["くねくね ぬるぬるー！", "p-pink", "p-float", "dizzy", sfx.splash]
};
const LOOKS = Object.values(MAGIC_REACTIONS).flatMap(r => [r[1], r[2]]).filter(Boolean);
let moveTimer = 0;
export function resetPotLook() { clearTimeout(moveTimer); area.classList.remove(...LOOKS); }
export function potLook(id) { const look = MAGIC_REACTIONS[id][1]; if (look) area.classList.add(look); }
export function potReact(id) {
  const [line, , motion, face, sound] = MAGIC_REACTIONS[id];
  resetPotLook();
  potLook(id);
  if (motion) { area.classList.add(motion); moveTimer = setTimeout(() => area.classList.remove(motion), 2200); }
  potFace(face, 2200); sound();
  return line;
}
function cool() {
  area.classList.remove("heating");
  area.style.removeProperty("--heat");
}
export function calmPot() {
  streak = 0; taps = []; lastTap = 0;
  limitEmpty = 4 + Math.floor(Math.random() * 4);    /* 4〜7回で逃げる */
  limitFilled = 4 + Math.floor(Math.random() * 3);   /* 4〜6回でこぼれる */
  clearTimeout(calmTimer);
  cool();
}
calmPot();

function tickle() {
  area.classList.remove(...TICKLES, "landed", "full-shake");
  replay(area, draw(TICKLES), 760);
  const c = center(area);
  burst(c.x, c.y - c.h * .3, ["💦", "✨", "😆", "💨"], { n: 4, spread: 90, up: true, size: 26, dur: 800 });
}

/* game: { items(), clear(), say(text), refresh() } */
export function initPot(game) {
  const flee = () => act(async () => {
    pot.busy = "flee"; cool(); holdThrottle();
    const line = draw(L.POT_FLEE_LINES), dir = Math.random() < .5 ? "left" : "right";
    game.say(line); speak(line); potFace("scared");
    area.classList.remove(...TICKLES);
    area.classList.add("flee-" + dir);
    game.refresh();
    for (let i = 0; i < 5; i++) tone(880 - i * 90, .14, "sine", .13, i * .18, 660 - i * 70);
    vibrate([30, 60, 30, 60, 30]);
    await wait(960);
    area.classList.add("away");
    await wait(rand(1600, 2700));
    area.classList.remove("flee-" + dir, "away");
    area.classList.add("return-" + dir);
    const back = draw(L.POT_RETURN_LINES);
    game.say(back); speak(back); potFace("laugh", 1800);
    [523, 659, 784].forEach((n, i) => tone(n, .25, "triangle", .16, i * .16, n * 1.26));
    await wait(1180);
    area.classList.remove("return-" + dir);
  });
  const spill = () => act(async () => {
    pot.busy = "spill"; cool(); holdThrottle();
    const line = draw(L.POT_SPILL_LINES), c = center(area);
    game.say(line); speak(line); potFace("scared");
    area.classList.remove(...TICKLES);
    area.classList.add("spill-tip");
    burst(c.x + c.w * .2, c.y - c.h * .2, [...game.items().map(x => x.emoji), "💦"], { n: 12, spread: 210, up: true, fall: 260, size: 42, dur: 1100 });
    game.clear();
    tone(720, .5, "sine", .2, 0, 170); sfx.splash();
    vibrate([60, 40, 90]);
    await wait(1100);
    area.classList.remove("spill-tip");
    replay(area, "landed");
  });
  const explode = () => act(async () => {
    pot.busy = "boom"; cool(); holdThrottle();
    const pieces = game.items().map(x => x.emoji), line = draw(L.POT_EXPLODE_LINES), c = center(area);
    game.clear(); game.refresh();
    game.say(line); speak(line); sfx.boom(); vibrate([90, 50, 140]);
    area.classList.remove(...TICKLES);
    area.classList.add("exploded");
    const shards = [];
    if (!reduceMotion) {
      replay($("app"), "quake", 700);
      fx("💥", c.x, c.y, [{ transform: "scale(.35)", opacity: 1 }, { transform: "scale(2.4) rotate(14deg)", opacity: 0 }], { size: 140, dur: 650 });
      const shapes = ["50% 0,100% 100%,0 85%", "0 15%,85% 0,100% 90%,20% 100%", "20% 0,100% 35%,70% 100%,0 70%"];
      for (let i = 0; i < 18 + pieces.length; i++) {
        const emoji = i >= 18 ? pieces[i - 18] : i > 12 ? "⭐" : "", s = rand(22, 52), a = rand(0, 6.28), d = rand(130, 340);
        const x = Math.cos(a) * d, y = Math.sin(a) * d * .72 + 30, r = rand(-600, 600);
        const el = fx(emoji, c.x, c.y, [
          { transform: "none" }, { transform: `translate(${x * .8}px,${y - 90}px) rotate(${r * .8}deg)`, offset: .6 }, { transform: `translate(${x}px,${y}px) rotate(${r}deg)` }
        ], { keep: true, dur: 780, size: 38, style: emoji ? {} : { width: s + "px", height: s + "px", background: ["#ff8a5c", "#e56b3d", "#ffb703"][i % 3], clipPath: `polygon(${shapes[i % 3]})` } });
        if (el) shards.push({ el, x, y, r });
      }
    }
    await wait(1250);
    /* 破片が集まって、元のおなべに戻る */
    shards.forEach((s, i) => s.el.animate([
      { transform: `translate(-50%,-50%) translate(${s.x}px,${s.y}px) rotate(${s.r}deg)` },
      { transform: "translate(-50%,-50%) scale(.15)" }
    ], { duration: 560, delay: i * 14, easing: "ease-in", fill: "both" }));
    sfx.sparkle();
    await wait(860);
    shards.forEach(s => s.el.remove());
    area.classList.remove("exploded");
    replay(area, "reform");
    const back = draw(L.POT_REFORM_LINES);
    game.say(back); speak(back); sfx.pop(); potFace("dizzy", 2200); vibrate(35);
    await wait(730);
  });
  /* 途中で何かあっても、おなべは必ず元に戻る */
  async function act(run) {
    try { await run(); } catch (err) { console.error(err); }
    area.classList.remove("away", "exploded", "spill-tip", "flee-left", "flee-right", "return-left", "return-right");
    done();
  }
  function done() { pot.busy = null; calmPot(); game.refresh(); }

  onTap(area, () => {
    if (pot.busy || !game.active()) return;
    if (sleepPot(false)) { const l = "はっ！ ねちゃってた！"; game.say(l); speak(l); potFace("scared", 900); tickle(); sfx.boing(); return; }
    const now = Date.now(), interval = lastTap ? now - lastTap : Infinity;
    lastTap = now;
    clearTimeout(calmTimer);
    calmTimer = setTimeout(calmPot, 6000);
    taps = taps.filter(t => now - t <= RAPID_WINDOW).concat(now);
    vibrate(20);
    if (taps.length >= RAPID_TAPS) { explode(); return; }
    if (interval <= RAPID_INTERVAL && taps.length >= 4) {
      /* 連打中: 爆発に向けてふくらむ */
      streak = 0;
      area.style.setProperty("--heat", ((taps.length - 3) * .03).toFixed(3));
      tickle(); area.classList.add("heating"); potFace("scared", 1200);
      if (taps.length === 5) game.say("ぷるぷるぷるぷる…！？");
      if (taps.length === 6) { const w = "あぶない！ ぱんぱんに なってきたよ！"; game.say(w); speakThrottled(w); }
      clearTimeout(heatTimer); heatTimer = setTimeout(cool, 900);
      tone(520 + taps.length * 85, .13, "sine", .15, 0, 760 + taps.length * 110);
      return;
    }
    cool();
    streak++;
    const filled = game.items().length > 0, limit = filled ? limitFilled : limitEmpty;
    if (streak >= limit) { filled ? spill() : flee(); return; }
    const last = streak >= limit - 1, mid = filled ? streak >= 2 : streak >= Math.ceil(limit / 2);
    const pool = filled ? (last ? L.POT_FILLED_LAST : mid ? L.POT_FILLED_WARN : L.POT_FILLED_EARLY)
      : (last ? L.POT_EMPTY_LAST : mid ? L.POT_EMPTY_MID : L.POT_EMPTY_EARLY);
    const line = draw(pool);
    game.say(line); speakThrottled(line);
    tickle(); potFace(last ? "scared" : "laugh", 1300);
    sfx.giggle(mid);
    if (filled && mid) sfx.bubble();
  });
}

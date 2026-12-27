/* たべる場面: ふたを開けて、ひとくちずつ食べさせる。
   画面のどこをタップしても次に進む（料理をなぞって口まで運んでもよい） */
import * as L from "./lines.js";
import { dishHTML } from "./dish.js";
import { GAGS, runGag, FAIL_FINALES, HAPPY_FINALES } from "./gags.js";
import { findCombo } from "./combos.js";
import { sfx, speak, speakThrottled, playParty } from "./sound.js";
import { $, draw, pick, wait, onTap, replay, center, fx, burst, rain, smoke, vibrate, stillMashing } from "./util.js";

const app = $("app"), scene = $("scene"), stage = $("stage"), dishEl = $("dish"), lid = $("lid"), next = $("nextBtn");
const title = $("dishName"), talk = $("talk");
const LID_JOKES = [
  { emoji: "🐸", line: "けろっ！ かえるさんだー！" }, { emoji: "🐭", line: "ちゅう！ ねずみさんだー！" },
  { emoji: "👻", line: "ばあーっ！ おばけだー！" }, { emoji: "🦆", line: "がーがー！ あひるさんだー！" },
  { emoji: "🐒", line: "うっきー！ おさるさんだー！" }
];
let onTouch = null, finish = null, food = ["✨"];

function sayBig(text, cls = "") {
  talk.textContent = text; talk.className = "talk " + cls;
  replay(talk, "pop", 450);
}

/* 次のタップを待つ。しばらく触らなければ hint を呼ぶ */
function tap(hint) {
  return new Promise(resolve => {
    let timer = 0;
    const arm = n => { timer = setTimeout(() => { hint(n); if (n < 2) arm(n + 1); }, n ? 9000 : 4500); };
    arm(0);
    onTouch = e => { clearTimeout(timer); onTouch = null; resolve(e); };
  });
}

/* ひとくち: 指についてきて、離すと口へ飛んでいく */
async function feed(e, friend, emoji) {
  const c = center(dishEl), start = e.clientX ? { x: e.clientX, y: e.clientY } : c;
  const near = Math.hypot(start.x - c.x, start.y - c.y) < c.w;
  const from = near ? start : c;
  friend.face("happy", "open"); sfx.pop();
  const bite = document.createElement("div");
  bite.className = "bite"; bite.textContent = emoji;
  bite.style.left = from.x + "px"; bite.style.top = from.y + "px";
  $("fx").append(bite);
  let pos = from;
  if (e.pointerId !== undefined && near) {
    await new Promise(done => {
      const move = ev => { if (ev.pointerId !== e.pointerId) return; pos = { x: ev.clientX, y: ev.clientY }; bite.style.left = pos.x + "px"; bite.style.top = pos.y + "px"; };
      const up = ev => { if (ev && ev.pointerId !== e.pointerId) return; clearTimeout(limit); document.removeEventListener("pointermove", move); ["pointerup", "pointercancel"].forEach(t => document.removeEventListener(t, up)); done(); };
      /* 指を置きっぱなしでも進む */
      const limit = setTimeout(up, 2600);
      document.addEventListener("pointermove", move);
      ["pointerup", "pointercancel"].forEach(t => document.addEventListener(t, up));
    });
  }
  const m = friend.mouthPoint();
  bite.animate([
    { transform: "translate(-50%,-50%) scale(1)" },
    { transform: `translate(-50%,-50%) translate(${(m.x - pos.x) * .5}px,${(m.y - pos.y) * .5 - 50}px) scale(1.25)`, offset: .5 },
    { transform: `translate(-50%,-50%) translate(${m.x - pos.x}px,${m.y - pos.y}px) scale(.35)` }
  ], { duration: 300, easing: "ease-in", fill: "forwards" });
  await wait(290);
  bite.remove();
}

/* 出てきたボタンが押されるまで待つ。それまでの間のタップは touch に渡す */
function waitNext(label, touch) {
  $("nextText").textContent = label;
  next.hidden = false; replay(next, "enter", 500);
  return new Promise(done => {
    let t = 0;
    const invite = () => { speak(label); replay(next, "look", 900); };
    const arm = ms => { clearTimeout(t); t = setTimeout(invite, ms); };
    arm(9000);
    onTouch = e => { arm(12000); touch(e); };
    finish = () => { clearTimeout(t); onTouch = null; finish = null; next.hidden = true; done(); };
  });
}

/* 何回かに1度、変身したままの全員が集まって踊る。つつくと鳴いて跳ねる */
export async function gather(friends) {
  app.dataset.scene = "serve";
  scene.hidden = false; scene.className = "disco";
  lid.className = "lid open"; dishEl.className = "dish empty"; title.textContent = ""; next.hidden = true;
  food = ["🎉", "⭐", "💛"];
  stage.className = "stage gather"; stage.replaceChildren();
  sayBig("🎉 みんな あつまれー！"); speak("みんな あつまれー！");
  const spots = [[50, 2], [20, 0], [80, 0], [34, 44], [68, 44]], stop = playParty(), timers = [];
  let partying = true;
  try {
    for (let i = 0; i < friends.length; i++) {
      const f = friends[i], [x, b] = spots[i];
      f.el.style.setProperty("--i", x); f.el.style.setProperty("--b", b + "%"); f.el.style.setProperty("--z", b ? 0 : 2);
      f.el.classList.remove("frozen"); f.face("happy", "open");
      stage.append(f.el); sfx.pop(); f.play("bigjump");
      onTap(f.el, e => {
        if (!partying) return;
        e.stopPropagation();
        f.face("wow", "open", 900); f.play(pick(["jump", "spin", "stretch", "bigjump"])); sfx.boing();
        sayBig(f.info.cry); speakThrottled(f.info.cry, { pitch: f.info.pitch });
        const p = f.mouthPoint(); burst(p.x, p.y, ["💛", "⭐", "🎵"], { n: 8, spread: 120, up: true });
      });
      const dance = async () => { while (partying) { await f.play(pick(["dance", "dance", "jump", "nod"])); await wait(200); } };
      timers.push(setTimeout(dance, 1300 + i * 120));
      await wait(420);
    }
    rain(["🎉", "🎊", "⭐", "🎈"], 30);
    await wait(2600);
    await waitNext("また つくろう！", () => { sfx.clink(); rain(["🎉", "⭐"], 6); });
  } finally {
    partying = false; stop(); timers.forEach(clearTimeout);
    stage.className = "stage"; stage.replaceChildren(); scene.className = "";
  }
}

export async function serve({ dish, friend, wished }, partyNext) {
  const { items } = dish, yucky = dish.fail || dish.stinky, voice = { pitch: friend.info.pitch };
  food = items.map(x => x.emoji);
  const speakAs = (t, o) => speak(t, { ...voice, ...o });
  app.dataset.scene = "serve";
  scene.hidden = false; scene.className = "";
  next.hidden = true; talk.textContent = ""; title.textContent = "";
  stage.replaceChildren(friend.el);
  friend.face("normal", "smile"); friend.play("jump");
  dishEl.innerHTML = dishHTML(dish);
  dishEl.className = "dish hiddenDish" + (dish.giant ? " giant" : "") + (dish.fail ? " weird" : "");
  dishEl.style.setProperty("--left", 1);
  lid.className = "lid";

  /* ---- ふた ---- */
  const ask = draw(L.LID_LINES); sayBig(ask); speak(ask);
  await wait(350);
  await tap(() => { sayBig("👆 ぱかっと あけて！"); speak("ふたを あけてね！"); replay(lid, "rattle", 700); });
  sfx.pop();
  const d = center(dishEl);
  if (Math.random() < .2) {
    /* ときどき、ふたの下から だれかが とびだす */
    const j = draw(LID_JOKES);
    lid.classList.add("open"); sfx.boing(); vibrate(40);
    fx(j.emoji, d.x, d.y, [{ transform: "scale(.4)" }, { transform: "translateY(-160px) scale(2)", offset: .3 }, { transform: "translateY(-150px) scale(2) rotate(10deg)", offset: .65 }, { transform: `translate(${innerWidth}px,-260px) scale(1.6) rotate(200deg)` }], { size: 64, dur: 1900 });
    friend.face("wow", "open"); friend.play("bigjump"); sayBig(j.line); speak(j.line);
    await wait(1700);
  } else { lid.classList.add("open"); sfx.whoosh(); await wait(180); }
  smoke(d.x, d.y, .9);
  dishEl.classList.remove("hiddenDish"); replay(dishEl, "tada", 800);
  title.textContent = dish.name;
  if (dish.fail) {
    sfx.weird(); friend.face("wow", "open"); friend.play("shake");
    const oh = draw(L.FAIL_REVEAL_LINES); sayBig(oh, "weird");
    speak(dish.shortName + "！");
    burst(d.x, d.y, ["🌀", "💨", dish.pattern.emoji], { n: 12, spread: 200 });
  } else if (dish.secret) {
    sfx.bigFanfare(); friend.face("heart", "open"); friend.play("bigjump"); rain(["🎉", "✨", "⭐"], 26);
    sayBig("だいはっけん！！"); speak(dish.shortName + "！");
  } else {
    sfx.fanfare(); friend.face("happy", "open"); friend.play("jump");
    const ta = draw(dish.stinky ? L.FAIL_REVEAL_LINES : L.REVEAL_LINES); sayBig(ta, dish.stinky ? "weird" : ""); speak(dish.shortName + "！");
    if (dish.stinky) friend.face("squint", "yuck");
    burst(d.x, d.y, ["⭐", "✨", "💛"], { n: 14, spread: 210 });
  }
  /* 名前がいちばん面白いので、言い終わるまで少し待つ */
  await wait(Math.min(2400, 700 + dish.shortName.length * 75));

  /* ---- たべる。1くち = 入れたもの1つ。1つだけの時は「おいしい」を先にはさむ ---- */
  const bites = items.length === 1 ? [null, items[0]] : items.slice();
  const seen = {};
  let wokeUp = false;
  for (let i = 0; i < bites.length; i++) {
    const x = bites[i], ing = x || items[0];
    dishEl.classList.add("ready");
    if (!wokeUp) setTimeout(() => { if (onTouch) friend.face("normal", "open"); }, 700);
    /* おなじものばかりの時は、3口目から とまらなくなる */
    const e = dish.giant && i > 1 ? {} : await tap(k => {
      if (dish.fail && i === 0 && k === 0) { const c = dish.pattern.comment.split("！")[0] + "！"; sayBig(c, "weird"); speak(c); return; } const l = draw(L.FEED_LINES); sayBig("👆 " + l); speakAs(l); friend.face("normal", "open"); replay(dishEl, "tada", 800); });
    wokeUp = true;
    dishEl.classList.remove("ready");
    await feed(e, friend, ing.emoji);
    dishEl.style.setProperty("--left", 1 - (i + 1) / bites.length * .55);
    friend.face("happy", "chew"); dish.drink ? sfx.gulp() : sfx.munch(); vibrate(15);
    friend.play("chew");
    const p = friend.mouthPoint();
    burst(p.x, p.y, dish.drink ? ["💧"] : ["✦"], { n: 5, spread: 60, size: 16, dur: 600 });
    if (!x) {
      const l = ing.taste + " あじ！"; sayBig(l); speakAs(l);
      await wait(620); friend.face("happy", "smile");
      continue;
    }
    await wait(480);
    const n = seen[x.id] = (seen[x.id] || 0) + 1, gag = GAGS[x.id];
    const line = n > 1 ? draw(L.AGAIN_LINES) : gag.line;
    sayBig(x.emoji + " " + line);
    speakAs(line, gag.voice);
    vibrate(30);
    await runGag(x.id, friend, n);
  }

  /* ---- 組み合わせの大事件 ---- */
  dishEl.classList.add("empty"); title.textContent = "";
  const combo = findCombo(items);
  if (combo) {
    await wait(250);
    sayBig("✨ " + combo.line); speak(combo.line);
    vibrate([30, 40, 60]);
    try { await combo.run(friend); } catch (err) { console.error(combo.needs, err); }
  }

  /* ---- しあげ ---- */
  const end = yucky ? draw(L.FAIL_EAT_REACTIONS) : draw(dish.drink ? L.SUCCESS_DRINK_REACTIONS : L.SUCCESS_EAT_REACTIONS);
  const kinds = [...new Set(items.map(x => L.MOGU[x.id]).filter(Boolean))], fur = ["--fur", "--fur-dark", "--fur-lite"].map(k => [k, friend.el.style.getPropertyValue(k)]);
  if (wished && !yucky) {
    const l = draw(L.THANKS_LINES); sayBig("💛 " + l.join(" ")); speakAs(l);
    rain(["💛", "🧡", "❤️"], 22);
  } else {
    /* 半分くらいは、入れたものの音で言う */
    const l = !yucky && kinds.length > 1 && Math.random() < .55 ? kinds.slice(0, 2).join("、") + "、おいしいね！" : end.head;
    sayBig(l, yucky ? "weird" : ""); speakAs(l);
  }
  await draw(yucky ? FAIL_FINALES : HAPPY_FINALES)(friend);
  if (yucky) {
    /* 気持ちわるい色は、その場かぎり。子供が変えた色にもどす */
    fur.forEach(([k, v]) => friend.el.style.setProperty(k, v));
    friend.face("dizzy", "smile");
  }
  if (wished && yucky) {
    /* へんな料理でも、おねがいを聞いてもらえたら かならず喜ぶ */
    const l = draw(L.STILL_THANKS_LINES); sayBig("💛 " + l); speakAs(l);
    friend.face("heart", "smile"); friend.play("jump"); rain(["💛", "🧡", "❤️"], 22);
    await wait(900);
  } else if (!wished) {
    const l = draw(L.GOCHISOU_LINES); sayBig("🙏 ごちそうさま！ " + l); speakAs(["ごちそうさま！", l]);
    friend.play("nod"); await wait(900);
  }

  /* ---- もういっかい。おきゃくさんをつつくと、変身した姿のまま反応する ---- */
  let playing = null;
  await waitNext(partyNext ? "みんなを よぼう！" : "もういっかい！", async e => {
    if (playing) { munchies(e); return; }
    const x = pick(items), gag = GAGS[x.id];
    sayBig(x.emoji + " " + gag.line); speakThrottled(gag.line, { ...voice, ...gag.voice });
    playing = runGag(x.id, friend, Math.min(3, seen[x.id] || 1));
    await playing;
    playing = null;
  });
  /* つついた時の演出の途中なら、終わってから次へ（次の画面に煙や音がはみ出さない） */
  if (playing) await Promise.race([playing, wait(3500)]);
}

/* 演出の途中のタップにも、必ず目に見えて応える（ことばは足さない） */
function munchies(e) {
  replay(stage, "poke", 260); sfx.clink();
  if (e.clientX) burst(e.clientX, e.clientY, food, { n: 4, spread: 110, up: true, fall: 160, size: 46, dur: 850 });
}

export function initServe() {
  onTap(scene, e => { if (onTouch) onTouch(e); else munchies(e); });
  let shownAt = 0;
  new MutationObserver(() => { if (!next.hidden) shownAt = Date.now(); }).observe(next, { attributes: true, attributeFilter: ["hidden"] });
  onTap(next, e => {
    /* 料理をたたいていた勢いで押してしまうと、できあがった姿を見られない。
       出てすぐのタップは、おきゃくさんをつついたことにする */
    if (!finish || Date.now() - shownAt < 2200 || stillMashing(shownAt, 5000)) return;
    e.stopPropagation();
    sfx.up(); finish();
  });
}

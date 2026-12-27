/* たべる場面: ふたを開けて、ひとくちずつ食べさせる。
   画面のどこをタップしても次に進む（料理をなぞって口まで運んでもよい） */
import * as L from "./lines.js";
import { dishHTML } from "./dish.js";
import { GAGS, runGag, FAIL_FINALES, HAPPY_FINALES } from "./gags.js";
import { findCombo } from "./combos.js";
import { sfx, speak, speakThrottled } from "./sound.js";
import { $, draw, pick, wait, onTap, replay, center, fx, burst, rain, smoke, vibrate, stillMashing } from "./util.js";

const app = $("app"), scene = $("scene"), stage = $("stage"), dishEl = $("dish"), lid = $("lid"), next = $("nextBtn");
const title = $("dishName"), talk = $("talk");
const LID_JOKES = [
  { emoji: "🐸", line: "けろっ！ かえるさんだー！" }, { emoji: "🐭", line: "ちゅう！ ねずみさんだー！" },
  { emoji: "👻", line: "ばあーっ！ おばけだー！" }, { emoji: "🦆", line: "がーがー！ あひるさんだー！" },
  { emoji: "🐒", line: "うっきー！ おさるさんだー！" }
];
let onTouch = null, finish = null;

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

export async function serve({ dish, friend, wished }) {
  const { items } = dish, thanks = wished && !dish.fail, voice = { pitch: friend.info.pitch };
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
  sayBig("なにが できたかな？"); speak("なにが できたかな？");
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
    sayBig("うわあ！ へんなの できた！", "weird");
    speak(["うわあ！ " + dish.shortName + "！", dish.pattern.comment.split("！")[0] + "！"]);
    burst(d.x, d.y, ["🌀", "💨", dish.pattern.emoji], { n: 12, spread: 200 });
  } else if (dish.secret) {
    sfx.bigFanfare(); friend.face("heart", "open"); friend.play("bigjump"); rain(["🎉", "✨", "⭐"], 26);
    sayBig("だいはっけん！！"); speak(["だいはっけん！", dish.shortName + "！"]);
  } else {
    sfx.fanfare(); friend.face("happy", "open"); friend.play("jump");
    sayBig(pick(["じゃーん！", "できたー！", "わあ！ おいしそう！"])); speak("じゃーん！ " + dish.shortName + "！");
    burst(d.x, d.y, ["⭐", "✨", "💛"], { n: 14, spread: 210 });
  }
  await wait(900);

  /* ---- たべる。1くち = 入れたもの1つ。1つだけの時は「おいしい」を先にはさむ ---- */
  const bites = items.length === 1 ? [null, items[0]] : items.slice();
  const seen = {};
  let wokeUp = false;
  for (let i = 0; i < bites.length; i++) {
    const x = bites[i], ing = x || items[0];
    dishEl.classList.add("ready");
    if (!wokeUp) setTimeout(() => { if (onTouch) friend.face("normal", "open"); }, 700);
    const e = await tap(() => { sayBig("👆 あーん！"); speakAs("あーん！"); friend.face("normal", "open"); replay(dishEl, "tada", 800); });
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
    sayBig(x.emoji + " " + gag.line);
    speakAs(gag.line, gag.voice);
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
  const end = dish.fail ? draw(L.FAIL_EAT_REACTIONS) : draw(dish.drink ? L.SUCCESS_DRINK_REACTIONS : L.SUCCESS_EAT_REACTIONS);
  if (thanks) {
    sayBig("💛 ありがとう！ だいすき！"); speakAs(["ありがとう！", "だいすき！"]);
    rain(["💛", "🧡", "❤️"], 22);
  } else { sayBig(end.head, dish.fail ? "weird" : ""); speakAs(end.head); }
  await draw(dish.fail ? FAIL_FINALES : HAPPY_FINALES)(friend);
  if (dish.fail) friend.face("dizzy", "smile");

  /* ---- もういっかい。おきゃくさんをつつくと、変身した姿のまま反応する ---- */
  next.hidden = false; replay(next, "enter", 500);
  let playing = null;
  await new Promise(done => {
    const invite = () => { speak("もういっかい つくる？"); replay(next, "look", 900); };
    let t = setTimeout(invite, 9000);
    onTouch = async () => {
      clearTimeout(t); t = setTimeout(invite, 12000);
      if (playing) return;
      const x = pick(items), gag = GAGS[x.id];
      sayBig(x.emoji + " " + gag.line); speakThrottled(gag.line, { ...voice, ...gag.voice });
      playing = runGag(x.id, friend, Math.min(3, seen[x.id] || 1));
      await playing;
      playing = null;
    };
    /* つついた時の演出の途中なら、少しだけ待ってから次へ */
    finish = async () => { clearTimeout(t); onTouch = null; finish = null; next.hidden = true; if (playing) await Promise.race([playing, wait(1500)]); done(); };
  });
}

export function initServe() {
  onTap(scene, e => { if (onTouch) onTouch(e); else { replay(stage, "poke", 260); sfx.clink(); } });
  let shownAt = 0;
  new MutationObserver(() => { if (!next.hidden) shownAt = Date.now(); }).observe(next, { attributes: true, attributeFilter: ["hidden"] });
  onTap(next, e => {
    e.stopPropagation();
    /* 連打の勢いで、出た瞬間のボタンを押してしまわないように */
    if (!finish || stillMashing(shownAt, 4000)) return;
    sfx.up(); finish();
  });
}

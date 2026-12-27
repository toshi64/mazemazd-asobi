/* 組み合わせの大事件。両方を食べると、最後に起きる。
   上にあるものほど優先。1回の食事で起きるのは1つだけ */
import { sfx, tone, noise } from "./sound.js";
import { $, burst, rain, fx, smoke, wait, rand, replay, reduceMotion } from "./util.js";
import { fart, thaw } from "./gags.js";

/* なかまが ぞろぞろ横切る */
async function parade(marks, cry, n = 11) {
  const y = $("stage").getBoundingClientRect().bottom - 34, dir = Math.random() < .5 ? 1 : -1;
  const hop = Array.from({ length: 13 }, (_, i) => ({ transform: `translate(${dir * (innerWidth + 170) * i / 12}px,${i % 2 ? -34 : 0}px) scaleX(${-dir}) rotate(${i % 2 ? 7 : -7}deg)` }));
  /* 毎回おなじ行進にならないように、ひとりだけ ちがうことをする子がいる */
  const odd = 2 + Math.floor(Math.random() * 5), act = Math.floor(Math.random() * 3), W = innerWidth + 170;
  const at = (x, y, r = 0, s = 1) => ({ transform: `translate(${dir * W * x}px,${y}px) scaleX(${-dir}) rotate(${r}deg) scale(${s})` });
  const solo = [
    [at(0, 0), at(.25, -34), at(.5, 0), at(.5, -230, 180, 1.7), at(.5, 0, 360, 1.3), at(.5, -160, 540, 1.5), at(.5, 0, 720), at(1, -20, 720)],       /* とまって大ジャンプ */
    [at(0, 0), at(.25, -34), at(.45, 0), at(.5, 26, 95), at(.5, 26, 88), at(.5, 26, 95), at(.55, -20, 0), at(1, 0)],                                   /* すってんころりん */
    [at(0, 0), at(.4, -34), at(.6, 0), { ...at(.6, -60, 0, 1.5) }, at(.3, 0, 0, 1.5), at(.3, -40), at(.7, 0), at(1, -20)]                              /* いったりきたり */
  ][act];
  /* 動きを減らす設定の時は、並んで出てくるだけ */
  if (reduceMotion) for (let i = 0; i < 5; i++) fx(marks[i % marks.length], innerWidth * (i + .5) / 5, y, [{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { size: 62, dur: 2800 });
  for (let i = 0; i < n; i++) {
    if (!reduceMotion && i === odd) fx(marks[0], dir > 0 ? -80 : innerWidth + 80, y - 30, solo, { size: 104, dur: 4200, delay: i * 210, easing: "linear" });
    else if (!reduceMotion) fx(marks[i % marks.length], dir > 0 ? -80 : innerWidth + 80, y - (i % 3) * 16, hop, { size: 62 + (i % 3) * 14, dur: 3000, delay: i * 210, easing: "linear" });
    setTimeout(cry, 300 + i * 260);
  }
  await wait(3000 + (reduceMotion ? 0 : n * 130));
}
async function mood(cls, ms, run) {
  const s = $("scene"); s.classList.add(cls);
  try { await run(); await wait(ms); } finally { s.classList.remove(cls); }
}
const squeak = (f, up = 1.4) => () => tone(f * rand(.9, 1.1), .14, "triangle", .14, 0, f * up);
const swim = (marks, n) => { if (!reduceMotion) for (let i = 0; i < n; i++) { const r = i % 2, y = rand(innerHeight * .12, innerHeight * .8); fx(marks[i % marks.length], r ? innerWidth + 60 : -60, y, [{ transform: `scaleX(${r ? 1 : -1})` }, { transform: `translate(${(r ? -1 : 1) * (innerWidth + 140)}px,${rand(-90, 90)}px) scaleX(${r ? 1 : -1})` }], { size: rand(38, 82), dur: rand(2600, 4200), delay: i * 130, easing: "linear" }); } };

export const COMBOS = [
  /* ---------- ふしぎなもの同士・ふしぎ＋たべもの ---------- */
  { needs: ["tougarashi", "koori"], line: "あついのと つめたいのが じゅわーーっ！", async run(f) {
    thaw(f); const p = f.mouthPoint(); f.face("wow", "open");
    for (let i = 0; i < 6; i++) { noise(.5, .3, 6000, 2500); smoke(p.x + rand(-90, 90), p.y + rand(-60, 90), 1.6); await wait(260); }
    f.face("happy", "open"); await f.play("jump"); } },
  { needs: ["tougarashi", "corn"], line: "ぽっぷこーん だいばくはつー！！", async run(f) {
    f.face("wow", "open"); await f.play("shiver"); const p = f.mouthPoint();
    for (let i = 0; i < 7; i++) { sfx.pop(); if (i % 3 === 0) sfx.boom(); burst(p.x, p.y, ["🍿"], { n: 14, spread: 420, up: true, fall: 500, size: 50, dur: 1700 }); await wait(230); }
    await f.play("bigjump"); } },
  { needs: ["kyouryu", "tamago"], line: "きょうりゅうの あかちゃん うまれたー！", async run(f) { sfx.crack(); f.face("heart", "open"); f.play("jump"); await parade(["🦕", "🦖", "🥚"], squeak(420, .6)); } },
  { needs: ["unchi", "potato"], line: "おならで うちゅうまで いくぞー！！", async run(f) { for (let i = 0; i < 3; i++) { f.face("squint", "chew"); sfx.fart(); await f.play("shiver"); } await fart(f, 4); rain(["⭐", "🪐", "🌙"], 20, 42); await wait(600); } },
  { needs: ["obake", "kabocha"], line: "おばけの パーティーだー！", run: f => mood("night", 200, async () => { f.play("float"); await parade(["👻", "🎃", "🦇", "💀"], squeak(300, 2)); }) },
  { needs: ["tako", "sakana"], line: "うみの なかに きちゃった！ ぶくぶくー！", run: f => mood("sea", 600, async () => { sfx.splash(); swim(["🐠", "🐟", "🐡", "🐢", "🐳", "🦑"], 18); f.face("happy", "open"); for (let i = 0; i < 6; i++) setTimeout(sfx.bubble, i * 300); await f.play("float"); }) },
  { needs: ["robot", "kaminari"], line: "ロボット パワーアーップ！！", async run(f) { f.face("squint", "open"); sfx.zap(); await f.play("zap"); f.grow(1.2); sfx.bigFanfare(); replay($("scene"), "flash", 900); const p = f.mouthPoint(); burst(p.x, p.y, ["⚡", "🔩", "⚙️"], { n: 22, spread: 300, size: 46 }); await f.play("roar"); } },
  { needs: ["onpu", "hoshi"], line: "みんなで ディスコだー！", run: f => mood("disco", 0, async () => { sfx.tune(); setTimeout(sfx.tune, 1500); rain(["🎵", "⭐", "🪩"], 20); f.face("happy", "open"); await f.play("dance"); await f.play("spin"); }) },
  { needs: ["niji", "hoshi"], line: "ゆめの くにに きたみたーい！", run: f => mood("dream", 400, async () => { sfx.bigFanfare(); rain(["🦄", "🌈", "⭐", "☁️"], 26, 50); f.face("heart", "open"); await f.play("float"); }) },
  { needs: ["rocket", "hoshi"], line: "うちゅうに とうちゃーく！", run: f => mood("night", 400, async () => { swim(["🛸", "🪐", "🚀", "👽", "☄️"], 14); sfx.whoosh(); f.face("wow", "open"); await f.play("float"); }) },
  { needs: ["kutsushita", "cheese"], line: "せかいで いちばん くっさーーい！！", async run(f) { f.color("#a9bd6a"); f.face("dizzy", "yuck"); const p = f.mouthPoint(); for (let i = 0; i < 4; i++) { sfx.weird(); burst(p.x, p.y, ["💨", "🧦", "🧀", "🌀"], { n: 12, spread: 260, size: 46 }); await wait(280); } await f.play("faint"); } },
  { needs: ["budou", "ari"], line: "ありさんの ぎょうれつだ！ よいしょ、よいしょ！", async run(f) { f.play("nod"); await parade(["🐜", "🐜", "🍇"], squeak(900), 16); } },
  { needs: ["tane", "milk"], line: "おはなばたけに なっちゃった！", async run(f) { sfx.up(); const y = $("stage").getBoundingClientRect().bottom - 20; for (let i = 0; i < 16; i++) if (!reduceMotion) fx(["🌻", "🌷", "🌼", "🌹"][i % 4], innerWidth * (i + .5) / 16, y, [{ transform: "scale(0)" }, { transform: "translateY(-30px) scale(1.3)", offset: .12 }, { transform: "translateY(-22px) rotate(8deg) scale(1)", offset: .5 }, { transform: "translateY(-22px) rotate(-8deg) scale(1)", offset: .9 }, { transform: "scale(0)" }], { size: 74, dur: 3000, delay: i * 70 }); f.face("heart", "smile"); await f.play("dance"); await wait(700); } },
  { needs: ["fuusen", "obake"], line: "ふわふわ おばけふうせん！", async run(f) { swim(["🎈", "👻"], 14); sfx.whoosh(); await f.play("float"); } },
  /* ---------- いつもの材料だけで起きるもの ---------- */
  { needs: ["sakana", "milk"], line: "ねこさんが いっぱい きたー！", async run(f) { f.face("wow", "open"); f.play("jump"); await parade(["🐈", "🐱", "🐈‍⬛"], () => tone(rand(600, 760), .3, "triangle", .14, 0, 420)); } },
  { needs: ["ninjin", "broccoli"], line: "うさぎさんが いっぱい きたー！", async run(f) { f.face("heart", "open"); f.play("jump"); await parade(["🐇", "🐰"], sfx.boing); } },
  { needs: ["cheese", "corn"], line: "ねずみさんが いっぱい きたー！", async run(f) { f.face("wow", "open"); f.play("jump"); await parade(["🐁", "🐭", "🐀"], squeak(1500), 14); } },
  { needs: ["tamago", "corn"], line: "こけこっこー！ にわとりさんだー！", async run(f) { f.face("wow", "open"); f.play("jump"); [600, 800, 700, 1000].forEach((n, i) => tone(n, i > 2 ? .6 : .14, "sawtooth", .08, i * .16)); await parade(["🐓", "🐔", "🐥"], squeak(1100)); } },
  { needs: ["banana", "ringo"], line: "うっきー！ おさるさんだー！", async run(f) { f.face("wow", "open"); f.play("jump"); await parade(["🐒", "🐵", "🍌"], squeak(700, 1.8)); } },
  { needs: ["potato", "kabocha"], line: "ぷぷぷぷ ぷぅ〜〜！！ とまらないー！", async run(f) { for (let i = 0; i < 4; i++) { sfx.fart(); const p = f.mouthPoint(); burst(p.x, p.y + p.w * .6, ["💨"], { n: 6, spread: 160, size: 44 }); await f.play("jump"); } await fart(f, 2); } },
  { needs: ["ichigo", "budou"], line: "きらきら ほうせきが いっぱい！", async run(f) { sfx.bigFanfare(); rain(["💎", "💍", "✨", "👑"], 28, 42); f.face("heart", "open"); await f.play("dance"); } },
  { needs: ["tomato", "sakana"], line: "ぺんぎんさんが きたー！", async run(f) { f.face("heart", "open"); f.play("jump"); await parade(["🐧"], squeak(500, .7), 12); } },
  { needs: ["kinoko", "onion"], line: "もりの かえるさん だいがっしょう！", async run(f) { f.face("happy", "open"); f.play("dance"); await parade(["🐸", "🍄"], () => { tone(260, .09, "square", .07); tone(310, .12, "square", .07, .1); }); } },
  { needs: ["ringo", "cheese"], line: "ぶたさんが いっぱい きたー！", async run(f) { f.face("wow", "open"); f.play("jump"); await parade(["🐖", "🐷"], () => noise(.12, .3, 700, 300)); } },
  { needs: ["ichigo", "banana"], line: "ちょうちょが いっぱい とんできた！", async run(f) { sfx.sparkle(); swim(["🦋", "🐝", "🌸"], 18); f.face("heart", "smile"); await f.play("dance"); await wait(1200); } }
];
export function findCombo(items) {
  return COMBOS.find(c => c.needs.every(id => items.some(x => x.id === id)));
}

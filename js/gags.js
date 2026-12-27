/* ざいりょうを食べると起きること。「入れたもの」と「起きること」がいつも同じなので、
   何度か遊ぶうちに「にんじんは うさぎの耳」と覚えられる。
   n は、その料理で同じものを食べた何回目か（2回目からは、もっとすごくなる） */
import { sfx, noise, tone } from "./sound.js";
import { setFur } from "./friend.js";
import { burst, rain, smoke, fx, wait, pick, replay, reduceMotion, $ } from "./util.js";

const at = f => f.mouthPoint();
const head = f => { const p = at(f); return { x: p.x, y: p.y - p.w * .55, w: p.w }; };
const shakeScreen = () => { if (!reduceMotion) replay($("scene"), "quake", 700); };
const ears = (n, color) => {
  const h = 84 + n * 26;
  return `<g class="hat" style="transform-origin:120px 60px">${[-1, 1].map(s =>
    `<g transform="rotate(${s * (6 + n * 7)} 120 80)"><ellipse cx="${120 + s * 26}" cy="${58 - h / 2}" rx="17" ry="${h / 2 + 16}" fill="${color}" stroke="#e8b9c4" stroke-width="3"/><ellipse cx="${120 + s * 26}" cy="${58 - h / 2}" rx="8" ry="${h / 2 + 4}" fill="#ffb3c4"/></g>`).join("")}</g>`;
};
const afro = n => {
  const r = 26 + n * 8;
  return `<g class="hat" style="transform-origin:120px 80px">` + [-78, 78, -62, 62, -40, 40, -14, 14].map((dx, i) =>
    `<circle cx="${120 + dx * (1 + n * .08)}" cy="${78 - Math.cos(dx / 58) * 48 - n * 5}" r="${r}" fill="${i % 4 > 1 ? "#4f9e4a" : "#66b85c"}"/>`).join("") + "</g>";
};

export const GAGS = {
  /* ---------- やさい ---------- */
  kabocha: { line: "おばけかぼちゃに なっちゃった！", async run(f) {
    f.color("#f79a34"); f.face("wow", "open"); sfx.whoosh();
    $("scene").classList.add("night");
    rain(["🦇", "🎃", "🌙"], 16, 38);
    await f.play("roar"); $("scene").classList.remove("night");
  } },
  ninjin: { line: "うさぎの みみが はえた！", async run(f, n) {
    sfx.boing(); f.behind(f.id === "usagi" ? ears(n + 2, "#ff9f45") : ears(n, "#fff")); f.face("happy", "smile"); await f.play("jump");
  } },
  tomato: { line: "まっかっかー！", async run(f) {
    f.color("#f0503f"); f.face("squint", "cry"); sfx.up();
    const p = head(f); burst(p.x - p.w * .3, p.y + p.w * .3, ["💨"], { n: 4, spread: 90, up: true }); burst(p.x + p.w * .3, p.y + p.w * .3, ["💨"], { n: 4, spread: 90, up: true });
    f.onHead("🍅", 56); await f.play("shake"); f.face("happy", "smile");
  } },
  corn: { line: "ぽんぽん ぽっぷこーん！", async run(f, n) {
    f.face("wow", "open"); const p = at(f);
    for (let i = 0; i < 5; i++) { sfx.pop(); burst(p.x, p.y, ["🍿"], { n: 4 + n * 2, spread: 200, up: true, fall: 260, dur: 1300, size: 36 }); f.play("nod"); await wait(210); }
    f.onHead("🍿", 58); sfx.plop(); f.face("happy", "smile"); await wait(300);
  } },
  broccoli: { line: "もじゃもじゃあたまー！", async run(f, n) {
    sfx.boing(); f.onFace(afro(n)); f.face("happy", "smile"); await f.play("shake");
  } },
  potato: { line: "ぷぅ〜！ おなら でちゃった！", async run(f, n) {
    f.face("squint", "chew");
    /* つづけて食べた時は、ぷっぷっと軽く。毎回とんでいくと長い */
    if (n === 2 || n === 3 || n === 4) { sfx.fart(); await f.play("bigjump"); } else { await f.play("shiver"); await fart(f, n); }
    f.behind(`<g class="hat" style="transform-origin:200px 250px" fill="#d9cf8a" opacity=".9"><circle cx="${206 + n * 14}" cy="${250 - n * 10}" r="${18 + n * 5}"/><circle cx="${232 + n * 14}" cy="${236 - n * 14}" r="${22 + n * 5}"/><circle cx="${238 + n * 14}" cy="${266 - n * 8}" r="16"/></g>`);
  } },
  onion: { line: "なみだが とまらないよー！", async run(f, n) {
    f.face("squint", "cry"); sfx.splash(); const p = head(f);
    for (let i = 0; i < 4; i++) { [-1, 1].forEach(s => burst(p.x + s * p.w * .16, p.y + p.w * .38, ["💧"], { n: 5, spread: 150, up: true, fall: 220, size: 26 })); await wait(260); }
    f.onFace([62, 178].map(x => `<path class="hat" d="M${x} ${118 + n * 6} q-15 25 0 30 q15 -5 0 -30Z" fill="#6cc3f5" stroke="#fff" stroke-width="2"/>`).join(""));
    await f.play("shake"); f.face("happy", "smile");
  } },
  kinoko: { line: "おおきく なっちゃった！", async run(f) {
    sfx.up(); f.onHead("🍄"); f.grow(1.24); f.face("wow", "open"); await f.play("stretch");
  } },
  /* ---------- くだもの ---------- */
  ringo: { line: "りんごが ふってきたー！", async run(f, n) {
    f.face("wow", "open"); rain(["🍎"], 14 + n * 6, 44); sfx.fall(); await wait(700);
    f.onHead("🍎", 54); sfx.plop(); f.face("dizzy", "smile"); await f.play("nod"); f.face("happy", "smile");
  } },
  banana: { line: "つるーん！ すべっちゃった！", async run(f, n) {
    const p = at(f); fx("🍌", p.x, p.y + p.w * .75, [{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { size: 60, dur: 1600 });
    sfx.fall(); f.face("wow", "open"); await f.play(n > 1 ? "bigjump" : "slip"); f.onHead("🍌", 58); sfx.plop(); f.face("happy", "smile");
  } },
  ichigo: { line: "だいすきー！ ちゅっ！", async run(f, n) {
    f.face("heart", "smile"); sfx.sparkle(); const p = at(f);
    burst(p.x, p.y, ["💗", "❤️", "💕"], { n: 12 + n * 4, spread: 220, up: true, fall: -40, dur: 1600, size: 40 });
    f.onFace(`<g class="hat" style="transform-origin:120px 140px" fill="#ff5d86">${[52, 188].map(x => `<path d="M${x} ${156 - n * 2} C${x - 30} ${134} ${x - 13} ${116} ${x} ${132} C${x + 13} ${116} ${x + 30} ${134} ${x} ${156 - n * 2}Z"/>`).join("")}</g>`);
    await f.play("dance");
  } },
  budou: { line: "いっぱいに ふえちゃった！", async run(f, n) {
    f.face("wow", "open"); sfx.poof(); const p = at(f); smoke(p.x, p.y);
    for (let i = 0; i < 2; i++) {
      const old = f.el.querySelectorAll(".clone").length;
      if (old >= 6) break;
      const c = document.createElement("div"); c.className = "clone";
      setFur(c, pick(["#b48ae0", "#8fb4f0", "#f0a0c8"]));
      c.style.left = [-8, 108, -30, 130, 14, 86][old] + "%";
      c.append(f.el.querySelector("svg").cloneNode(true)); f.el.append(c); sfx.pop(); await wait(160);
    }
    await f.play("jump"); f.face("happy", "smile");
  } },
  /* ---------- そのほか ---------- */
  tamago: { line: "ひよこが うまれた！ ぴよぴよ！", async run(f) {
    f.face("wow", "smile"); f.onHead("🥚", 56); sfx.plop(); await f.play("shake");
    const t = f.el.querySelector(".head-gear .hat:last-child text"); if (t) t.textContent = "🐥";
    sfx.crack(); [0, .15, .3].forEach(d => tone(1900, .1, "sine", .14, .3 + d, 2600)); const p = head(f); burst(p.x, p.y, ["✨", "🐣"], { n: 8 });
    f.face("happy", "smile"); await f.play("jump");
  } },
  cheese: { line: "びよーん！ のびるー！", async run(f) {
    f.color("#ffc83a"); f.onHead("🧀", 58); f.face("wow", "open"); sfx.boing(); await f.play("stretch"); sfx.boing(); f.face("happy", "smile"); await f.play("stretch");
  } },
  milk: { line: "しろい おひげが できた！", async run(f, n) {
    f.onFace(`<path d="M72 ${142 + n * 2} Q96 ${126 - n * 5} 120 142 Q144 ${126 - n * 5} 168 ${142 + n * 2} Q${160 + n * 10} ${166 + n * 6} 134 156 Q120 148 106 156 Q${80 - n * 10} ${166 + n * 6} 72 ${142 + n * 2}Z" fill="#fff" stroke="#c9b59d" stroke-width="4"/>`);
    sfx.gulp(); f.face("happy", "smile"); await f.play("chew"); await f.play("jump");
  } },
  sakana: { line: "おさかなが ぴちぴちー！", async run(f, n) {
    f.face("wow", "open"); sfx.splash(); const p = at(f);
    for (let i = 0; i < 3; i++) { burst(p.x, p.y, ["🐟", "💦", "🐠"], { n: 6 + n * 2, spread: 220, up: true, fall: 260, dur: 1400, size: 44 }); sfx.splash(); await wait(330); }
    f.onHead("🐟", 62);
    f.face("happy", "smile"); await f.play("nod");
  } },
  /* ---------- ふしぎなもの ---------- */
  hoshi: { line: "きらきら スターだ！", async run(f) {
    f.color("#ffd940"); f.addClass("shiny"); f.face("happy", "smile"); sfx.bigFanfare(); rain(["⭐", "🌟", "✨"], 26, 38);
    f.onFace(`<g transform="translate(0 ${f.eyeY - 108})"><path d="M66 94 H174 L168 124 Q148 134 130 122 L124 104 H116 L110 122 Q92 134 72 124Z" fill="#2a2333"/><path d="M80 100 l14 0 l-10 16Z M136 100 l14 0 l-10 16Z" fill="rgba(255,255,255,.55)"/></g>`);
    await f.play("dance");
  } },
  tougarashi: { line: "からーい！！ ひを ふいたー！", async run(f) {
    f.color("#ee3b2f"); f.face("wow", "open"); await f.play("shiver"); const p = at(f);
    for (let i = 0; i < 6; i++) { noise(.3, .3, 1500, 300); burst(p.x, p.y, ["🔥"], { n: 5, spread: 230, dur: 700, size: 54, fall: -30 }); await wait(190); }
    f.face("squint", "yuck"); await f.play("shake");
  } },
  fuusen: { line: "ふわふわ とんじゃうよー！", async run(f) {
    f.behind(`<g class="hat" style="transform-origin:120px 120px"><path d="M120 120 L70 -40 M120 120 L170 -44" stroke="#a89a92" stroke-width="3"/><text x="66" y="-20" font-size="78" text-anchor="middle">🎈</text><text x="174" y="-26" font-size="78" text-anchor="middle">🎈</text></g>`);
    sfx.whoosh(); f.face("happy", "open"); await f.play("float");
  } },
  kutsushita: { line: "くっさーーーい！！", async run(f) {
    f.color("#a9bd6a"); f.face("dizzy", "yuck"); sfx.weird(); const p = head(f); burst(p.x, p.y + 30, ["💨", "🧦", "🌀"], { n: 10, spread: 170 });
    f.onHead("🧦", 58); await f.play("faint");
  } },
  obake: { line: "からだが すけすけだー！", async run(f) {
    f.addClass("ghosty"); f.face("wow", "open"); [0, .3, .6].forEach(d => tone(420, .35, "sine", .16, d, 700)); const p = at(f); burst(p.x, p.y, ["👻"], { n: 6, spread: 190, up: true, fall: -80, dur: 1700, size: 48 }); await f.play("float"); f.face("happy", "smile");
  } },
  robot: { line: "ワタシハ ロボット デス！", voice: { pitch: .1, rate: .85 }, async run(f) {
    f.color("#9fb0c0"); f.addClass("robotic"); f.onHead("📡", 58); f.face("wow", "chew"); sfx.zap(); await f.play("zap"); sfx.zap(); await wait(400);
  } },
  koori: { line: "かちんこちんに こおっちゃった！", async run(f) {
    f.color("#a5dcf5"); f.face("closed", "chew"); await f.play("shiver"); sfx.crack();
    if (!f.hasClass("frozen")) { f.addClass("frozen"); f.el.insertAdjacentHTML("beforeend", '<div class="iceblock"></div>'); }
    await wait(900); thaw(f); await wait(300);
  } },
  kyouryu: { line: "がおーーーっ！！", async run(f) {
    f.color("#6cbf4f"); f.behind(`<path d="M34 110 L4 84 L40 72 L26 30 L70 44 L84 -4 L120 32 L156 -4 L170 44 L214 30 L200 72 L236 84 L206 110Z" fill="#f28b50"/>`);
    f.face("squint", "open"); f.grow(1.15); sfx.roar(); shakeScreen(); await f.play("roar"); sfx.roar(); shakeScreen(); await f.play("roar"); f.face("happy", "smile");
  } },
  rocket: { line: "3、2、1、はっしゃー！", async run(f) {
    f.face("wow", "open"); const p = at(f); noise(1.6, .4, 300, 2200); setTimeout(() => smoke(p.x, p.y + p.w * .6, 1.4), 550);
    await f.play("rocket"); shakeScreen(); sfx.boom(); smoke(p.x, p.y + p.w * .6); f.onHead("⭐", 50); f.face("dizzy", "smile"); await wait(300);
  } },
  kaminari: { line: "びりびりびりーっ！！", async run(f) {
    f.face("dizzy", "open"); sfx.zap(); replay($("scene"), "flash", 900); const p = at(f); burst(p.x, p.y, ["⚡"], { n: 12, spread: 200, size: 46 });
    f.onFace(`<path class="hat" d="M44 74 L30 30 L64 48 L70 4 L96 38 L118 -8 L138 36 L168 0 L174 46 L208 26 L196 74 Q120 26 44 74Z" fill="#4a3b36"/>`);
    await f.play("zap"); await f.play("zap");
  } },
  tane: { line: "あたまに おはなが さいた！", async run(f, n) {
    f.face("closed", "smile"); sfx.up(); await f.play("shiver"); f.onHead("🌻", 76 + n * 6); f.face("happy", "smile"); const p = head(f); burst(p.x, p.y, ["🦋", "🌼", "🐝"], { n: 10, spread: 190, dur: 1600 }); await f.play("jump");
  } },
  onpu: { line: "からだが おどっちゃう！", async run(f) {
    f.face("happy", "open"); sfx.tune(); const p = head(f); for (let i = 0; i < 3; i++) setTimeout(() => burst(p.x, p.y, ["🎵", "🎶"], { n: 6, spread: 200, up: true, dur: 1500, fall: -20 }), i * 500); f.onHead("🎵", 60); await f.play("dance");
  } },
  unchi: { line: "うんちが のっちゃった！！", async run(f) {
    f.face("wow", "open"); sfx.fall(); await wait(450); f.onHead("💩", 72); sfx.fart(); const p = head(f); burst(p.x, p.y, ["💨", "💩"], { n: 9, spread: 160 }); f.face("dizzy", "yuck"); await f.play("shake"); f.face("happy", "smile");
  } },
  ari: { line: "ちっちゃく なっちゃったー！", voice: { pitch: 2, rate: 1.25 }, async run(f) {
    f.face("wow", "open"); sfx.down(); f.grow(.62); await f.play("stretch"); f.face("happy", "smile"); await f.play("jump");
  } },
  niji: { line: "なないろに ひかってるー！", async run(f) {
    if (f.id === "panda" || f.id === "usagi" || f.id === "obake") f.color("#ff8fa0"); f.addClass("rainbow"); f.face("happy", "open"); sfx.bigFanfare(); f.behind(["#ff6b6b", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#b197fc"].map((c, i) => `<path d="M${-34 + i * 11} 190 A${154 - i * 11} ${154 - i * 11} 0 0 1 ${274 - i * 11} 190" fill="none" stroke="${c}" stroke-width="12"/>`).join("")); await f.play("spin");
  } },
  tako: { line: "すみを ぶしゃーーっ！", async run(f) {
    f.face("wow", "open"); noise(.6, .4, 1200, 200); const w = innerWidth, h = innerHeight;
    if (!reduceMotion) for (let i = 0; i < 9; i++) fx("", w * (.1 + Math.random() * .8), h * (.08 + Math.random() * .6), [{ transform: "scale(0)", opacity: 1 }, { transform: "scale(1)", opacity: 1, offset: .12 }, { transform: "translateY(24px) scale(1)", opacity: 1, offset: .7 }, { transform: "translateY(70px) scale(.9)", opacity: 0 }], { cls: "ink", dur: 2100, delay: i * 40, style: { width: 90 + Math.random() * 90 + "px", height: 80 + Math.random() * 80 + "px" } });
    f.onHead("🐙", 60); await f.play("shake"); f.face("happy", "smile");
  } }
};

export function thaw(f) {
  const ice = f.el.querySelector(".iceblock"); if (!ice) return;
  ice.remove(); f.removeClass("frozen"); sfx.crack(); const p = f.mouthPoint(); burst(p.x, p.y, ["🧊", "❄️"], { n: 12, spread: 190 }); f.face("wow", "open"); f.play("jump");
}
export async function fart(f, n = 1) {
  sfx.fart(); const p = at(f);
  burst(p.x + p.w * .3, p.y + p.w * .6, ["💨"], { n: 7 + n * 3, spread: 150 + n * 40, size: 46 });
  f.face("wow", "open"); await f.play(n > 1 ? "rocket" : "bigjump"); f.face("happy", "smile");
}

/* 演出のどれかが失敗しても、ごはんは続ける */
export async function runGag(id, friend, n) {
  try { await GAGS[id].run(friend, n); } catch (err) { console.error(id, err); friend.face("happy", "smile"); }
}

/* へんてこ料理を食べ終わった時。どれが来るかはお楽しみ */
export const FAIL_FINALES = [
  async f => { f.color("#a9bd6a"); f.face("squint", "yuck"); await f.play("shiver"); await fart(f, 2); },
  async f => { f.color("#b9cf7a"); f.face("dizzy", "yuck"); sfx.weird(); await f.play("spin"); await f.play("faint"); },
  async f => { f.color("#8fc0a0"); f.face("wow", "open"); sfx.boing(); await f.play("stretch"); sfx.boing(); await f.play("stretch"); },
  async f => { f.color("#c0a0d8"); f.face("squint", "yuck"); await f.play("shiver"); burp(); f.face("wow", "open"); const p = at(f); burst(p.x, p.y, ["💨", "🌀", "💭"], { n: 14, spread: 240, size: 44 }); await f.play("fly"); },
  async f => { f.color("#c9b05a"); f.face("dizzy", "yuck"); sfx.zap(); await f.play("zap"); sfx.down(); await f.play("slip"); }
];
function burp() { noise(.7, .35, 500, 90); for (let i = 0; i < 9; i++) setTimeout(() => noise(.08, .35, 420, 120), i * 60); }
/* おいしい料理を食べ終わった時 */
export const HAPPY_FINALES = [
  async f => { sfx.fanfare(); f.face("happy", "open"); await f.play("dance"); },
  async f => { sfx.fanfare(); f.face("heart", "open"); await f.play("jump"); await f.play("jump"); },
  async f => { sfx.fanfare(); f.face("happy", "open"); await f.play("spin"); await f.play("jump"); },
  async f => { sfx.tune(); f.face("happy", "open"); await f.play("dance"); },
  async f => { sfx.fanfare(); f.face("heart", "smile"); await f.play("bigjump"); }
];

/* だいどころ: ざいりょうを入れて、自分の手でまぜる */
import { INGREDIENTS, MAGIC, RECIPES } from "./data.js";
import * as L from "./lines.js";
import { decideDish, soupColor } from "./dish.js";
import { createFriend } from "./friend.js";
import { pot, initPot, potFace, sleepPot, calmPot, potReact, potLook, resetPotLook } from "./pot.js";
import { sfx, tone, speak, speakThrottled } from "./sound.js";
import { $, draw, pick, wait, rand, onTap, replay, center, fx, burst, smoke, vibrate, reduceMotion, tapGap, stillMashing } from "./util.js";

const MAX = 5;
const PAIRS = RECIPES.filter(r => r.needs.length === 2);
const SPOTS = [[50, 30], [33, 27], [67, 27], [41, 38], [59, 38]];
const app = $("app"), bubble = $("bubble"), inPot = $("inPot"), cookBtn = $("cookBtn"), clearBtn = $("clearBtn"), gift = $("gift");
const buttons = {};
let items = [], scene = "off", finish = null, guest = null, wish = [], fullCount = 0, fullTaps = 0, openedAt = 0, fullSince = 0;
let idleTimer = 0, flights = new Set();

export function say(text) {
  bubble.textContent = text;
  replay(bubble, "pop", 450);
}
const granted = () => wish.length > 0 && wish.every(w => items.includes(w));
const wishWords = () => wish.map(w => w.name).join("と ");
const wishMarks = () => wish.map(w => w.emoji).join("");
const find = id => INGREDIENTS.find(x => x.id === id);

/* ---------- 入れる ---------- */
/* 前の画面での連打が残っている間は、まだ受け付けない */
const notYet = () => scene !== "cook" || (!items.length && stillMashing(openedAt, 1600));
function add(ing, from) {
  if (notYet()) return;
  wake();
  if (pot.busy) { blocked(); return; }
  if (items.length >= MAX) { full(ing); return; }
  const i = items.length, r = center(pot.area);
  items.push(ing);
  if (items.length === MAX) fullSince = Date.now();
  calmPot();
  const count = items.filter(x => x.id === ing.id).length;
  tone(480 + i * 90, .18, "sine", .2, 0, 820 + i * 110);
  vibrate(12);

  const piece = document.createElement("span");
  piece.className = "piece pending";
  piece.textContent = ing.emoji;
  piece.style.left = SPOTS[i][0] + "%"; piece.style.top = SPOTS[i][1] + "%";
  piece.style.animationDelay = -i * .4 + "s";
  inPot.append(piece);

  const to = { x: r.x + r.w * (SPOTS[i][0] - 50) / 100, y: r.y + r.h * (SPOTS[i][1] - 50) / 100 };
  const flight = { cancelled: false, piece, el: null };
  flights.add(flight);
  potFace("open", 900);
  const dx = to.x - from.x, dy = to.y - from.y;
  if (!reduceMotion) flight.el = fx(ing.emoji, from.x, from.y, [
    { transform: "scale(1)" },
    { transform: `translate(${dx * .5}px,${Math.min(0, dy) - 66}px) rotate(180deg) scale(1.35)`, offset: .55 },
    { transform: `translate(${dx}px,${dy}px) rotate(360deg) scale(.9)` }
  ], { size: 46, dur: 480, easing: "ease-in-out" });
  setTimeout(() => {
    flights.delete(flight);
    if (flight.cancelled) return;
    piece.classList.remove("pending");
    sfx.plop();
    burst(to.x, to.y, ["💧"], { n: 5, spread: 60, up: true, size: 18, dur: 600 });
    if (pot.busy || scene !== "cook") return;
    replay(pot.area, "landed", 450);
    if (ing.cat === "magic") { const line = potReact(ing.id), end = items.length >= MAX ? "まぜまぜしよう！" : ""; say(ing.emoji + " " + line + " " + end); speak([line, end]); }
  }, reduceMotion ? 0 : 480);

  const btn = buttons[ing.id];
  if (btn) replay(btn, "tapped", 350);
  react(ing, count);
  refresh();
}
/* 入れた時のことばと、待っているおきゃくさんの反応 */
function react(ing, count) {
  const isFull = items.length >= MAX;
  const word = count === 1 ? ing.name + "！ " + ing.onoma
    : count === MAX ? ing.name + "だらけー！" : ing.name + "、" + ["もういっこ！", "もっともっと！", "まだいれるの！？"][count - 2];
  if (ing.cat === "magic") say(ing.emoji + " " + ing.name + "だ！"); else say(isFull ? ing.emoji + " おなべ いっぱい！ まぜまぜしよう！" : ing.emoji + " " + word);
  if (ing.cat !== "magic") speak(isFull ? [word, "いっぱいに なったよ。まぜまぜしよう！"] : word);
  if (wish.includes(ing)) {
    guest.face("heart", "open", 1800); guest.play("jump");
    const c = center($("guest")); burst(c.x, c.y, ["💛", "🧡"], { n: 7, spread: 80, up: true, size: 24 });
  } else if (ing.cat === "magic" || count > 2) { guest.face("wow", "open", 1400); guest.play("shake"); }
  else { guest.face("happy", "smile", 900); guest.play("nod"); }
}
function full(ing) {
  /* 「まぜまぜ」のボタンに気づかなくても、押しつづければ先に進む */
  if (tapGap > 400) fullTaps++;
  /* 落ち着いて3回、または連打のまま3秒たったら進む */
  if (fullTaps >= 3 || (tapGap < 400 && Date.now() - fullSince > 3000)) { say("もう まぜちゃうよー！"); startStir(); return; }
  const line = L.FULL_LINES[fullCount++ % L.FULL_LINES.length];
  say("🙅 " + line); speakThrottled(line);
  replay(pot.area, "full-shake", 560); potFace("scared", 900);
  if (buttons[ing.id]) replay(buttons[ing.id], "nope", 460);
  replay(cookBtn, "look", 900);
  sfx.nope(); vibrate(35);
}
function blocked() {
  if (pot.busy !== "flee") return;
  const line = draw(L.POT_WAIT_LINES);
  say(line); speakThrottled(line); sfx.nope();
}

/* ---------- 見た目 ---------- */
function clear() {
  flights.forEach(f => { f.cancelled = true; }); flights.clear();
  items = []; fullTaps = 0;
  inPot.replaceChildren();
  resetPotLook();
}
function refresh() {
  const some = items.length > 0, dish = some ? decideDish(items) : null;
  app.style.setProperty("--soup", some ? soupColor(dish) : "#ffe3b3");
  Object.entries(buttons).forEach(([id, b]) => {
    const n = items.filter(x => x.id === id).length;
    b.classList.toggle("selected", n > 0);
    /* おきゃくさんがほしがっているものは、ときどき揺れて教える */
    b.classList.toggle("wanted", n === 0 && items.length < MAX && wish.some(w => w.id === id));
    b.querySelector(".count").textContent = n > 1 ? "×" + n : "✓";
  });
  [...$("wish").children].forEach((s, i) => s.classList.toggle("got", items.includes(wish[i])));
  $("wish").classList.toggle("got", granted());
  cookBtn.classList.toggle("ready", some && !pot.busy);
  cookBtn.classList.toggle("full", items.length >= MAX);
  cookBtn.textContent = pot.busy === "flee" ? "まっててね…" : pot.busy === "boom" ? "どっかーん！！"
    : some ? "🥄 まぜまぜする！" : "ざいりょうを いれてね";
  clearBtn.hidden = !some;
}

/* ---------- 放っておいた時 ---------- */
function wake() {
  clearTimeout(idleTimer);
  if (scene !== "cook") return;
  if (sleepPot(false)) say("はっ！ おきたよ！");
  idleTimer = setTimeout(() => {
    if (scene !== "cook" || pot.busy) return;
    const line = items.length ? "まぜまぜ してみよう！" : "なにを いれる？";
    say(line); speak(line);
    replay(items.length ? cookBtn : $("grid"), "look", 900);
    idleTimer = setTimeout(() => {
      if (scene !== "cook" || pot.busy) return;
      sleepPot(true); say("すぴー… すぴー…");
    }, 14000);
  }, 11000);
}

/* ---------- まぜる ----------
   ぐるぐるなぞっても、とんとんたたいても進む。画面のどこを触ってもよい。
   手が止まったら少しずつ自動で進むので、かならず終わる */
const EVENTS = [
  { line: "はっくしょん！！", run() { sfx.whoosh(); sfx.pop(); potFace("open", 700); leap(); } },
  { line: "ひっく！ ひっく！", run() { [0, 420].forEach(t => setTimeout(() => { sfx.boing(); replay(pot.area, "landed", 380); }, t)); potFace("scared", 900); } },
  { line: "わわわ！ めが まわるー！", run() { potFace("dizzy", 1800); sfx.up(); } },
  { line: "あはははは！ くすぐったーい！", run() { potFace("laugh", 1600); sfx.giggle(true); } },
  { line: "おっとっと！ とびだした！", run() { sfx.up(); leap(); } },
  { line: "ぷくぷくぷくー！", run() { const c = center(pot.area); potFace("open", 900); sfx.splash(); burst(c.x, c.y - c.h * .3, ["🔵", "⚪", "🟡"], { n: 14, spread: 200, up: true, fall: -60, size: 24, dur: 1500 }); } }
];
function leap() {
  const c = center(pot.area);
  items.forEach((x, i) => fx(x.emoji, c.x + (i - 2) * 16, c.y - c.h * .2, [
    { transform: "none" }, { transform: `translate(${(i - items.length / 2) * 60}px,${-rand(120, 210)}px) rotate(220deg) scale(1.3)` }, { transform: "rotate(360deg)" }
  ], { size: 46, dur: 1000, easing: "cubic-bezier(.3,.7,.6,.9)" }));
}
function stir(dish) {
  return new Promise(resolve => {
    const spoon = $("spoon"), hand = $("hand"), meter = $("meter"), pieces = [...inPot.children];
    let progress = 0, angle = 0, speed = 0, lastInput = performance.now(), before = lastInput, soundAt = 0, stage = 0;
    const fingers = new Map();   /* 手のひらや2本目の指が触れても、それぞれ別に数える */
    scene = "stir"; app.dataset.scene = "stir";
    meter.replaceChildren(...Array.from({ length: 5 }, () => { const s = document.createElement("i"); s.textContent = "⭐"; return s; }));
    const go = draw(L.STIR_LINES); say("🥄 " + go); speak(go);
    potFace("laugh");

    const push = amount => { lastInput = performance.now(); hand.classList.remove("show"); speed = Math.min(15, speed + amount); };
    const down = e => { fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); push(4.5); sfx.stir(progress); };
    const moveTo = e => {
      const last = fingers.get(e.pointerId);
      if (!last) return;
      const c = center(pot.area), d = Math.hypot(e.clientX - last.x, e.clientY - last.y);
      if (d < 9) return;   /* 置いただけの指のふるえは「まぜた」に数えない */
      last.x = e.clientX; last.y = e.clientY;
      push(d / c.w * 6);
    };
    const up = e => fingers.delete(e.pointerId);
    const key = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); push(4.5); } };
    const on = [["pointerdown", down], ["pointermove", moveTo], ["pointerup", up], ["pointercancel", up], ["keydown", key]];
    on.forEach(([t, h]) => document.addEventListener(t, h));

    const event = draw(EVENTS);
    const stages = [
      [.22, () => { say(draw(L.STIR_CHEERS)); }],
      [.48, () => { say(event.line); speak(event.line); event.run(); }],
      [.78, () => { const l = draw(L.SMELL_LINES[dish.fail || dish.stinky ? "weird" : dish.drink ? "sweet" : "yummy"]); say(l); speak(l); potFace(dish.fail || dish.stinky ? "scared" : "laugh"); }]
    ];
    function frame(now) {
      try { if (step(now)) return; } catch (err) { console.error(err); progress = Math.min(1, progress + .01); }
      requestAnimationFrame(frame);
    }
    /* 1コマぶん。終わったら true */
    function step(now) {
      /* 裏に回っていた間のぶんで一気に進まないように、1コマの長さに上限 */
      const dt = Math.min(.05, (now - before) / 1000); before = now;
      const idle = now - lastInput > 1300;
      if (idle) { speed = Math.max(speed, 1.6); hand.classList.toggle("show", now - lastInput > 1900); }
      speed *= Math.pow(.12, dt);
      angle += speed * dt;
      /* 速くまぜても3秒くらいは楽しめて、放っておいても13秒くらいで終わる */
      progress = Math.min(1, progress + Math.min(.3, speed * .047) * dt);
      spoon.style.left = 50 + Math.cos(angle) * 26 + "%"; spoon.style.top = 30 + Math.sin(angle) * 6.5 + "%";
      spoon.style.rotate = Math.cos(angle) * 20 + "deg";
      pieces.forEach((p, i) => {
        const a = angle * .8 + i * 6.28 / pieces.length;
        p.style.left = 50 + Math.cos(a) * 22 + "%"; p.style.top = 30 + Math.sin(a) * 6 + "%"; p.style.rotate = angle * 50 + "deg";
        p.style.scale = 1 - progress * .5;
      });
      $("swirl").style.rotate = angle * 57 + "deg";
      pot.area.style.setProperty("--tilt", Math.sin(angle) * Math.min(6, speed) + "deg");
      [...meter.children].forEach((s, i) => { if (progress > (i + .5) / 5 && !s.className) { s.className = "on"; sfx.clink(); } });
      if (speed > .8 && now - soundAt > Math.max(120, 420 - speed * 26)) { soundAt = now; sfx.stir(progress); if (Math.random() < .4) sfx.bubble(); }
      if (stage < stages.length && progress >= stages[stage][0]) stages[stage++][1]();
      if (progress < 1) return false;
      on.forEach(([t, h]) => document.removeEventListener(t, h));
      hand.classList.remove("show");
      pot.area.style.removeProperty("--tilt");
      resolve();
      return true;
    }
    requestAnimationFrame(frame);
  });
}

/* ---------- はじめる ---------- */
/* さっき食べた子が、変身した姿のまま おなべの後ろを通りすぎる */
function stroll({ friend, dish }) {
  const box = $("stroll"), copy = friend.el.cloneNode(true);
  copy.dataset.eyes = "happy"; copy.dataset.mouth = "smile";
  box.replaceChildren(copy);
  box.getAnimations().forEach(a => a.cancel());
  if (reduceMotion) { box.replaceChildren(); return; }
  const w = box.parentElement.clientWidth, n = 16, me = guest;
  /* 次のおきゃくさんが びっくりする。もう遊びはじめていたら、声は出さずに顔だけ */
  setTimeout(() => {
    if (scene !== "cook" || guest !== me || pot.busy) return;
    guest.face("wow", "open", 1800); guest.play("jump");
    if (items.length) return;
    const seen = dish.items.map(x => L.STROLL_LINES[x.id]).filter(Boolean), l = seen.length ? pick(seen) : draw(L.STROLL_ANY);
    say(l); speak(l, { pitch: guest.info.pitch });
  }, 5600);
  box.animate(Array.from({ length: n + 1 }, (_, i) => ({ transform: `translate(${-w * .35 + w * 1.5 * i / n}px,${i % 2 ? -12 : 0}px) rotate(${i % 2 ? 5 : -5}deg)` })), { duration: 6500, delay: 2200, fill: "both" })
    .onfinish = () => { if (copy.parentNode === box) box.replaceChildren(); };
}
/* おきゃくさんを迎えて、まぜ終わったら料理を返す */
export function cook(friendInfo, before) {
  scene = "cook"; app.dataset.scene = "cook"; openedAt = Date.now();
  $("scene").hidden = true;
  clear(); calmPot(); potFace("smile"); pot.area.classList.remove("done");
  /* ときどき2つおねがいする。その2つだけ入れると、ひみつの料理になる */
  wish = Math.random() < .35 ? draw(PAIRS).needs.map(find) : [find(pick(friendInfo.likes))];
  guest = createFriend(friendInfo.id);
  $("guestBody").replaceChildren(guest.el);
  $("wish").replaceChildren(...wish.map(w => { const s = document.createElement("span"); s.textContent = w.emoji; return s; }));
  $("wish").classList.toggle("two", wish.length > 1);
  replay($("guest"), "enter", 900);
  if (before) stroll(before);
  refresh();
  const hello = friendInfo.name + "が きたよ！";
  say(hello); speak([hello, draw(L.HELLO_LINES), wishWords() + " たべたいな！"]);
  setTimeout(() => { if (scene === "cook" && !items.length && !pot.busy) say(wishMarks() + " " + wishWords() + " たべたいな！"); }, 1700);
  wake();
  return new Promise(r => { finish = r; });
}
async function startStir() {
  if (scene !== "cook") return;
  wake();
  if (pot.busy) { blocked(); return; }
  if (!items.length) {
    const l = "ざいりょうを いれてね！";
    say(l); speakThrottled(l); replay(pot.area, "full-shake", 560); replay($("grid"), "look", 900); tone(300, .18, "sine", .16, 0, 220);
    return;
  }
  clearTimeout(idleTimer);
  flights.clear(); [...inPot.children].forEach(p => p.classList.remove("pending"));
  const used = items.slice(), dish = decideDish(used), eater = guest, wished = granted();
  calmPot();
  await stir(dish);
  scene = "off";
  const c = center(pot.area);
  sfx.poof(); smoke(c.x, c.y - c.h * .2, 1.5); vibrate(40); const boom = draw(L.BOOM_LINES); say(boom);
  pot.area.classList.add("done");
  await wait(650);
  finish({ dish, friend: eater, wished });
}

export function initKitchen() {
  INGREDIENTS.forEach(ing => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "ing"; b.setAttribute("aria-label", ing.name);
    b.style.setProperty("--tint", `rgb(${ing.color})`);
    b.innerHTML = `<span class="count">✓</span><span class="emoji">${ing.emoji}</span><span class="name">${ing.name}</span>`;
    onTap(b, () => add(ing, center(b.querySelector(".emoji"))));
    $("grid").append(b);
    buttons[ing.id] = b;
  });
  onTap(gift, () => {
    if (notYet()) return;
    if (!pot.busy && items.length < MAX) { replay(gift, "opened", 600); sfx.sparkle(); }
    /* 満員の時は、まだ出ていないものを使ってしまわない */
    add(pot.busy || items.length >= MAX ? MAGIC[0] : draw(MAGIC), center(gift));
  });
  onTap($("guest"), () => {
    if (scene !== "cook" || !guest) return;
    wake();
    guest.face("happy", "open", 1000); guest.play("jump");
    const line = guest.info.cry + " " + wishWords() + " ちょうだい！";
    say(wishMarks() + " " + line); speakThrottled(line, { pitch: guest.info.pitch }); sfx.boing();
  });
  onTap(cookBtn, startStir);
  onTap(clearBtn, () => {
    if (scene !== "cook" || pot.busy || !items.length) return;
    /* ひとつだけ取り出す。うっかり触っても、ぜんぶは消えない */
    wake();
    const x = items.pop(), piece = inPot.lastElementChild, c = center(pot.area), to = buttons[x.id] ? center(buttons[x.id]) : center(gift);
    /* まだ飛んでいる途中なら、それだけを止める */
    flights.forEach(f => { if (f.piece === piece) { f.cancelled = true; if (f.el) f.el.remove(); flights.delete(f); } });
    piece.remove();
    fx(x.emoji, c.x, c.y - c.h * .2, [{ transform: "none" }, { transform: `translate(${(to.x - c.x) * .5}px,${Math.min(0, to.y - c.y) - 90}px) scale(1.3)`, offset: .45 }, { transform: `translate(${to.x - c.x}px,${to.y - c.y}px) scale(.7) rotate(-360deg)` }], { size: 46, dur: 520 });
    if (x.cat === "magic") { const left = items.filter(i => i.cat === "magic").pop(); resetPotLook(); if (left) potLook(left.id); }
    fullTaps = 0; calmPot(); refresh(); sfx.unpop(); potFace("open", 500);
    const l = x.name + "、ぽーい！"; say(x.emoji + " " + l); speakThrottled(l);
  });
  initPot({
    active: () => scene === "cook", items: () => items, say, refresh,
    clear() { clear(); refresh(); }
  });
  pot.area.addEventListener("pointerdown", () => { clearTimeout(idleTimer); setTimeout(() => { if (!pot.area.classList.contains("asleep")) wake(); }, 0); });
}

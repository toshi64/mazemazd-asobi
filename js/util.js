/* どの画面でも使う小さな部品 */
export const $ = id => document.getElementById(id);
export const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = list => list[Math.floor(Math.random() * list.length)];
export const vibrate = p => { if (navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(p); };

/* ランダムだと同じものが続いて「増えてない」ように見えるので、
   一巡するまで同じものを出さない */
const bags = new Map();
export function draw(pool) {
  let b = bags.get(pool);
  if (!b) bags.set(pool, b = { rest: [], last: null });
  if (!b.rest.length) {
    b.rest = pool.slice();
    for (let i = b.rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b.rest[i], b.rest[j]] = [b.rest[j], b.rest[i]];
    }
    if (b.rest.length > 1 && b.rest[0] === b.last) b.rest.push(b.rest.shift());
  }
  return b.last = b.rest.shift();
}

/* 小さい子の指は押しながらすべるので、離すのを待つ click ではなく
   触れた瞬間に反応する。キーボードの Enter / Space にも応える */
export function onTap(el, fn) {
  el.addEventListener("pointerdown", e => { if (e.button === 0) fn(e); });
  el.addEventListener("keydown", e => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    if (!e.repeat) fn(e);
  });
}
/* 直前のタップからの間。夢中の連打が、次の画面のボタンまで押してしまうのを見分ける */
let lastDown = 0;
export let tapGap = Infinity;
document.addEventListener("pointerdown", () => { const now = Date.now(); tapGap = now - lastDown; lastDown = now; }, true);
/* 画面が出てから落ち着くまでの間かどうか。連打しつづけても limit ミリ秒で受け付ける */
export const stillMashing = (since, limit) => { const t = Date.now() - since; return t < 350 || (tapGap < 450 && t < limit); };

/* アニメーションのやり直し */
export function replay(el, cls, ms = 700) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  clearTimeout(el["_" + cls]);
  el["_" + cls] = setTimeout(() => el.classList.remove(cls), ms);
}
export function center(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
}

/* ---------- 画面の上を飛ぶもの ---------- */
const MAX_FX = 110;  /* 古い端末でも重くならないように */
export function fx(content, x, y, frames, opt = {}) {
  const layer = $("fx");
  if (layer.childElementCount >= MAX_FX) return null;
  const el = document.createElement("span");
  el.className = "fx " + (opt.cls || "");
  if (opt.html) el.innerHTML = content; else el.textContent = content;
  el.style.left = x + "px"; el.style.top = y + "px";
  el.style.fontSize = (opt.size || 32) + "px";
  Object.assign(el.style, opt.style);
  layer.appendChild(el);
  const dur = opt.dur || 900, delay = opt.delay || 0;
  el.animate(frames.map(f => ({ ...f, transform: "translate(-50%,-50%) " + (f.transform || "") })),
    { duration: dur, delay, easing: opt.easing || "ease-out", fill: "both" });
  if (!opt.keep) setTimeout(() => el.remove(), dur + delay + 30);
  return el;
}
/* ぽんっと四方に飛び散る */
export function burst(x, y, marks, opt = {}) {
  if (reduceMotion) return;
  const n = opt.n || 10, spread = opt.spread || 130;
  for (let i = 0; i < n; i++) {
    const a = opt.up ? rand(-2.6, -.5) : Math.PI * 2 * i / n + rand(-.3, .3);
    const d = spread * rand(.6, 1.2), dx = Math.cos(a) * d, dy = Math.sin(a) * d, r = rand(-260, 260);
    fx(marks[i % marks.length], x, y, [
      { transform: "scale(.3)", opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${r}deg) scale(1)`, opacity: 1, offset: .6 },
      { transform: `translate(${dx * 1.1}px,${dy + (opt.fall ?? 60)}px) rotate(${r * 1.3}deg) scale(.8)`, opacity: 0 }
    ], { size: (opt.size || 32) * rand(.75, 1.25), dur: (opt.dur || 1000) * rand(.85, 1.2), delay: i * (opt.step || 0) });
  }
}
/* 空からたくさん降ってくる */
export function rain(marks, n = 24, size = 34) {
  if (reduceMotion) return;
  for (let i = 0; i < n; i++) {
    const x = rand(0, innerWidth);
    fx(marks[i % marks.length], x, -40, [
      { transform: "rotate(0deg)" },
      { transform: `translate(${rand(-50, 50)}px,${innerHeight + 90}px) rotate(${rand(-400, 400)}deg)` }
    ], { size: size * rand(.8, 1.3), dur: rand(1400, 2500), delay: rand(0, 900), easing: "ease-in" });
  }
}
/* けむり */
export function smoke(x, y, size = 1) {
  if (reduceMotion) return;
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * 2 * i / 12, d = rand(50, 110) * size;
    fx("", x, y, [
      { transform: "scale(.4)", opacity: .95 },
      { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(1.5)`, opacity: 0 }
    ], { cls: "puff", dur: rand(600, 950), style: { width: 90 * size + "px", height: 90 * size + "px" } });
  }
}

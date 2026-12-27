/* おきゃくさん（SVGの人形）。口・目・色・頭に乗るもの・動きを外から変えられる */
import { FRIENDS } from "./data.js";
import { reduceMotion, wait } from "./util.js";

const INK = "#43302a";
const circ = (x, y, r, f, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`;
const ell = (x, y, rx, ry, f, extra = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${extra}/>`;
const path = (d, f = "none", extra = "") => `<path d="${d}" fill="${f}" ${extra}/>`;
const FUR = "var(--fur)", DARK = "var(--fur-dark)", LITE = "var(--fur-lite)";
/* 影と明るい部分の色も一緒に決める（color-mix が使えない古い iPad でも同じ見た目に） */
export function setFur(el, hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mix = (to, k) => "rgb(" + c.map((v, i) => Math.round(v * (1 - k) + to[i] * k)).join(",") + ")";
  el.style.setProperty("--fur", hex);
  el.style.setProperty("--fur-dark", mix([58, 36, 24], .22));
  el.style.setProperty("--fur-lite", mix([255, 255, 255], .62));
}
const both = (fn) => fn(1) + `<g transform="translate(240 0) scale(-1 1)">${fn(-1)}</g>`;

/* fur: からだの色 / back: 顔のうしろ / front: 顔の上 / eyeY: 目の高さ / muzzle: 口まわりの白 */
const LOOKS = {
  kuma:   { fur: "#c98a55", back: both(() => circ(58, 58, 27, FUR) + circ(58, 58, 14, LITE)), muzzle: true, nose: true },
  usagi:  { fur: "#fbeef2", back: both(() => ell(86, 18, 20, 58, FUR, 'transform="rotate(-8 86 60)"') + ell(86, 20, 10, 42, "#ffb3c4", 'transform="rotate(-8 86 60)"')), front: ell(120, 130, 8, 6, "#ff8fa8") },
  neko:   { fur: "#f6b25e", back: both(() => path("M48 92 L50 22 L104 58Z", FUR) + path("M59 72 L60 42 L84 60Z", "#ffb3a0")),
            front: path("M104 52 l4 18 M120 48 v20 M136 52 l-4 18", "none", `stroke="${DARK}" stroke-width="7" stroke-linecap="round"`) + path("M22 128 l30 5 M22 148 l30 -2 M218 128 l-30 5 M218 148 l-30 -2", "none", `stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".5"`), muzzle: true, nose: true },
  buta:   { fur: "#ffb0bd", back: both(() => path("M52 84 Q38 36 58 32 Q86 40 98 62Z", DARK)), front: ell(120, 130, 25, 17, DARK) + ell(111, 130, 5, 7, "#a04a5c") + ell(129, 130, 5, 7, "#a04a5c") },
  kaeru:  { fur: "#7fcb62", back: both(() => circ(78, 62, 28, FUR)), eyeY: 62, eyeX: 42, eyeWhite: true, front: circ(113, 122, 3, INK) + circ(127, 122, 3, INK) },
  zou:    { fur: "#a9bcd6", back: both(() => ell(34, 112, 42, 52, FUR) + ell(36, 114, 27, 36, "#f3c1cf")),
            front: path("M120 118 C122 172 196 172 194 116", "none", `stroke="${DARK}" stroke-width="32" stroke-linecap="round"`) + path("M120 118 C122 172 196 172 194 116", "none", `stroke="${FUR}" stroke-width="25" stroke-linecap="round"`), mouthY: 22 },
  lion:   { fur: "#f9c65a", back: Array.from({ length: 14 }, (_, i) => circ(120 + Math.cos(i * .449) * 84, 116 + Math.sin(i * .449) * 78, 28, "#d9722e")).join(""), muzzle: true, nose: true },
  panda:  { fur: "#fbfaf7", back: both(() => circ(56, 56, 26, "#3b3638")), patch: true, muzzle: true, nose: true, arm: "#3b3638" },
  hiyoko: { fur: "#ffdc4f", back: path("M112 52 Q104 22 118 18 M120 50 Q122 14 136 20 M128 52 Q142 28 150 34", "none", `stroke="${DARK}" stroke-width="8" stroke-linecap="round"`), beak: true },
  kyouryu:{ fur: "#5fbf9f", back: path("M40 90 L24 60 L62 62 L62 28 L96 48 L120 10 L144 48 L178 28 L178 62 L216 60 L200 90Z", "#f28b50"), front: circ(110, 126, 4, INK) + circ(130, 126, 4, INK), teeth: true },
  robot:  { fur: "#a9b7c6", square: true, back: path("M120 48 V16", "none", 'stroke="#7b8a9a" stroke-width="8"') + circ(120, 12, 12, "#ff6b4a") + both(() => `<rect x="18" y="94" width="24" height="42" rx="8" fill="#7b8a9a"/>`), eyeWhite: true },
  obake:  { fur: "#f3f0fb", ghost: true },
  uchujin:{ fur: "#b7e07a", back: both(() => path("M92 56 Q84 28 66 18", "none", `stroke="${DARK}" stroke-width="7" stroke-linecap="round"`) + circ(64, 16, 12, "#ff7eb0")), third: true },
  tako:   { fur: "#ee6f6a", tako: true },
  ousama: { fur: "#ffd9b8", back: ell(120, 122, 92, 84, "#8a5a34"), crown: true, moustache: true, cloth: "#c23b4e" },
  akachan:{ fur: "#ffdcc2", back: "", curl: true, cloth: "#8fd0f0", front: "" }
};

const MOUTH_AT = 152;
function mouths(l) {
  const y = MOUTH_AT + (l.mouthY || 0);
  const at = (name, body) => `<g data-m="${name}">${body}</g>`;
  const line = (d, w = 6) => path(d, "none", `stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`);
  const tongue = ell(120, y + 21, 16, 10, "#ff7d86");
  const teeth = l.teeth ? path(`M94 ${y - 8} l7 13 l7 -13 l7 13 l7 -13 l7 13 l7 -13 l7 13 l7 -13Z`, "#fff") : "";
  const beak = l.beak;
  const open = ell(120, y + 6, 31, 28, "#7a2530") + tongue + teeth;
  if (beak) return (
    at("smile", path(`M96 ${y - 14} Q120 ${y - 32} 144 ${y - 14} Q120 ${y + 6} 96 ${y - 14}Z`, "#ff9a3c")) +
    at("open", path(`M92 ${y + 6} Q120 ${y + 46} 148 ${y + 6}Z`, "#ff9a3c") + ell(120, y + 6, 22, 14, "#7a2530") + path(`M92 ${y - 4} Q120 ${y - 40} 148 ${y - 4}Z`, "#ff9a3c")) +
    at("chew", path(`M96 ${y - 10} Q120 ${y - 26} 144 ${y - 10} Q120 ${y + 10} 96 ${y - 10}Z`, "#ff9a3c") + line(`M100 ${y - 9} h40`, 4)) +
    at("yuck", path(`M96 ${y - 10} Q120 ${y - 28} 144 ${y - 10} Q120 ${y + 4} 96 ${y - 10}Z`, "#ff9a3c") + path(`M110 ${y - 4} q10 34 20 0Z`, "#ff7d86")) +
    at("cry", path(`M98 ${y + 4} Q120 ${y - 34} 142 ${y + 4}Z`, "#ff9a3c")));
  return (
    at("smile", line(`M98 ${y - 2} Q120 ${y + 20} 142 ${y - 2}`)) +
    at("open", open) +
    at("chew", `<g class="chewing">${line(`M102 ${y + 2} q9 -8 18 0 q9 8 18 0`)}</g>`) +
    at("yuck", line(`M94 ${y + 4} q9 -10 17 0 q9 10 18 0 q9 -10 17 0`) + path(`M112 ${y + 5} q2 30 14 28 q10 -4 6 -28Z`, "#ff7d86")) +
    at("cry", line(`M98 ${y + 12} Q120 ${y - 12} 142 ${y + 12}`)));
}
function eyes(l) {
  const y = l.eyeY || 108, dx = l.eyeX || 34, L = 120 - dx, R = 120 + dx;
  const line = d => path(d, "none", `stroke="${INK}" stroke-width="7" stroke-linecap="round"`);
  const two = (name, fn) => `<g data-e="${name}">${fn(L)}${fn(R)}</g>`;
  const white = l.eyeWhite ? circ(L, y, 18, "#fff") + circ(R, y, 18, "#fff") : l.patch ? ell(L, y + 2, 21, 25, "#3b3638", `transform="rotate(24 ${L} ${y})"`) + ell(R, y + 2, 21, 25, "#3b3638", `transform="rotate(-24 ${R} ${y})"`) + circ(L, y, 13, "#fff") + circ(R, y, 13, "#fff") : "";
  const patch = l.patch ? ell(L, y + 2, 21, 25, "#c9c4c4", `transform="rotate(24 ${L} ${y})"`) + ell(R, y + 2, 21, 25, "#c9c4c4", `transform="rotate(-24 ${R} ${y})"`) : "";
  return `<g data-e="normal">${white}<g class="blink" style="transform-origin:120px ${y}px"><g class="pupils">${circ(L, y, 10, INK)}${circ(R, y, 10, INK)}${circ(L + 3, y - 4, 3.5, "#fff")}${circ(R + 3, y - 4, 3.5, "#fff")}</g></g></g>` +
    `<g data-e="happy">${patch}${line(`M${L - 13} ${y + 5} q13 -19 26 0`)}${line(`M${R - 13} ${y + 5} q13 -19 26 0`)}</g>` +
    two("wow", x => circ(x, y, 20, "#fff", `stroke="${INK}" stroke-width="4"`) + circ(x, y, 6, INK)) +
    two("heart", x => path(`M${x} ${y + 17} C${x - 34} ${y - 6} ${x - 15} ${y - 27} ${x} ${y - 9} C${x + 15} ${y - 27} ${x + 34} ${y - 6} ${x} ${y + 17}Z`, "#ff4d6d")) +
    two("dizzy", x => circ(x, y, 19, "#fff") + `<g class="whirl" style="transform-origin:${x}px ${y}px">${path(`M${x} ${y} a4 4 0 0 1 8 0 a8 8 0 0 1 -16 0 a12 12 0 0 1 24 2`, "none", `stroke="${INK}" stroke-width="4" stroke-linecap="round"`)}</g>`) +
    `<g data-e="closed">${patch}${line(`M${L - 13} ${y} q13 13 26 0`)}${line(`M${R - 13} ${y} q13 13 26 0`)}</g>` +
    `<g data-e="squint">${patch}${line(`M${L - 11} ${y - 11} l20 11 l-20 11`)}${line(`M${R + 11} ${y - 11} l-20 11 l20 11`)}</g>`;
}
function bodyShape(l) {
  if (l.ghost) return path("M36 120 Q36 40 120 40 Q204 40 204 120 L210 268 Q194 288 178 268 Q160 288 140 268 Q120 288 100 268 Q80 288 62 268 Q46 288 30 268Z", FUR, 'stroke="#c9bfe6" stroke-width="5"') + both(() => ell(34, 190, 15, 11, FUR));
  if (l.tako) return [-1, 1].map(s => [0, 1, 2].map(i => path(`M${120 + s * (18 + i * 20)} 196 Q${120 + s * (26 + i * 34)} 236 ${120 + s * (30 + i * 42)} ${280 - i * 22}`, "none", `stroke="${i % 2 ? DARK : FUR}" stroke-width="25" stroke-linecap="round"`)).join("")).join("") + ell(120, 120, 86, 86, FUR) + circ(70, 66, 8, LITE) + circ(92, 52, 5, LITE);
  const arm = l.arm || FUR, cloth = l.cloth;
  const torso = l.square ? `<rect x="66" y="184" width="108" height="98" rx="16" fill="${DARK}"/><circle cx="120" cy="230" r="14" fill="#ffd23c"/>`
    : ell(120, 236, 66, 54, cloth || FUR) + (cloth ? "" : ell(120, 244, 40, 38, LITE));
  return `<g class="arms">${ell(54, 222, 17, 29, arm, 'transform="rotate(34 54 222)"')}${ell(186, 222, 17, 29, arm, 'transform="rotate(-34 186 222)"')}</g>` + torso +
    both(() => ell(88, 284, 24, 13, arm)) +
    (l.square ? `<rect x="36" y="48" width="168" height="146" rx="30" fill="${FUR}"/>` : ell(120, 120, 86, 76, FUR));
}

export function friendSVG(id) {
  const l = LOOKS[id];
  return `<svg viewBox="0 0 240 300" aria-hidden="true">
    <g class="behind"></g>${l.back || ""}${bodyShape(l)}
    ${l.muzzle ? ell(120, 144, 40, 30, LITE) : ""}
    <g class="cheeks">${circ(60, 140, 14, "rgba(255,110,120,.45)")}${circ(180, 140, 14, "rgba(255,110,120,.45)")}</g>
    ${eyes(l)}${l.third ? circ(120, 78, 15, "#fff") + circ(120, 78, 8, INK) : ""}
    <g class="mouths">${mouths(l)}</g>
    ${l.front || ""}${l.nose ? ell(120, 128, 11, 8, INK) : ""}
    ${l.moustache ? path("M120 136 Q98 122 78 142 Q100 154 120 142 Q140 154 162 142 Q142 122 120 136Z", "#8a5a34") : ""}
    ${l.crown ? path("M72 58 L66 8 L96 32 L120 0 L144 32 L174 8 L168 58Z", "#ffc93c", 'stroke="#e09a12" stroke-width="5" stroke-linejoin="round"') + circ(120, 40, 8, "#ff5a6a") : ""}
    ${l.curl ? path("M120 48 q-16 -26 6 -28 q18 2 8 16", "none", 'stroke="#b0713c" stroke-width="7" stroke-linecap="round"') + `<path d="M82 192 Q120 222 158 192 L150 214 Q120 236 90 214Z" fill="#fff"/>` : ""}
    <g class="face-gear"></g><g class="head-gear"></g>
  </svg>`;
}

/* 動き。transform の列だけ書けば増やせる */
const mid = (deg, more = "") => `translateY(-38%) rotate(${deg}deg) ${more} translateY(38%)`;   /* からだの真ん中で回る */
const MOVES = {
  jump:    [900, ["translateY(0) scale(1.08,.88)", "translateY(-28%) scale(.94,1.08)", "translateY(0) scale(1.1,.86)", "translateY(-12%)", "none"]],
  bigjump: [1200, ["scale(1.15,.75)", "translateY(-55%) " + mid(0, "scale(.9,1.12)"), "translateY(-60%) " + mid(180), "translateY(-20%) " + mid(360), "scale(1.2,.7)", "none"]],
  nod:     [420, ["none", "translateY(4%) scale(1.04,.95)", "none"]],
  chew:    [620, ["none", "scale(1.05,.95)", "scale(.97,1.03)", "scale(1.05,.95)", "scale(.97,1.03)", "none"]],
  shake:   [700, ["none", "translateX(-5%) rotate(-5deg)", "translateX(5%) rotate(5deg)", "translateX(-5%) rotate(-5deg)", "translateX(5%) rotate(5deg)", "none"]],
  shiver:  [1100, Array.from({ length: 22 }, (_, i) => `translateX(${i % 2 ? 2.2 : -2.2}%)`).concat("none")],
  spin:    [1100, [mid(0), mid(360, "scale(1.1)"), mid(720)]],
  slip:    [1500, ["none", "translate(12%,-10%) rotate(-24deg)", "translate(-34%,-14%) rotate(92deg)", "translate(-34%,-14%) rotate(86deg)", "translate(-34%,-14%) rotate(92deg)", "translateY(-10%) rotate(10deg)", "none"]],
  stretch: [1300, ["none", "scale(.7,1.5)", "scale(1.4,.6)", "scale(.8,1.28)", "scale(1.12,.9)", "none"]],
  faint:   [2200, ["none", "rotate(-10deg)", "rotate(12deg)", "translate(-34%,-14%) rotate(84deg)", "translate(-34%,-14%) rotate(90deg)", "translate(-34%,-14%) rotate(86deg)", "translate(-34%,-14%) rotate(90deg)", "none"]],
  dance:   [2000, ["none", "translate(-8%,-6%) rotate(-12deg)", "none", "translate(8%,-6%) rotate(12deg)", "none", "translate(-8%,-6%) rotate(-12deg)", "none", "translate(8%,-6%) rotate(12deg)", "none"]],
  rocket:  [2300, ["none", "translateY(5%) scale(1.1,.85)", "translateY(5%) scale(1.1,.85)", "translateY(-320%) scale(.8,1.2)", "translateY(-320%)", "translateY(0) scale(1.25,.7)", "none"]],
  float:   [2600, ["none", "translate(-8%,-24%) rotate(-7deg)", "translate(9%,-40%) rotate(8deg)", "translate(-9%,-34%) rotate(-7deg)", "translate(4%,-14%)", "none"]],
  fly:     [1500, ["none", "translateY(5%) scale(1.15,.8)", "translate(24%,-50%) " + mid(200), "translate(-28%,-34%) " + mid(480), "translate(12%,-20%) " + mid(620), mid(720)]],
  roar:    [1100, ["none", "scale(1.3) translateY(-4%)", "scale(1.3) translate(2%,-4%) rotate(2deg)", "scale(1.3) translate(-2%,-4%) rotate(-2deg)", "scale(1.3) translate(2%,-4%) rotate(2deg)", "none"]],
  zap:     [900, Array.from({ length: 14 }, (_, i) => `translateX(${i % 2 ? 3 : -3}%) scale(${i % 2 ? 1.06 : .96},${i % 2 ? .96 : 1.06})`).concat("none")]
};

export function createFriend(id) {
  const info = FRIENDS.find(f => f.id === id), look = LOOKS[id];
  const el = document.createElement("div");
  el.className = "friend";
  setFur(el, look.fur);
  el.innerHTML = `<div class="f-size"><div class="f-move">${friendSVG(id)}</div></div>`;
  const move = el.querySelector(".f-move"), q = s => el.querySelector(s);
  let size = 1, stack = 0, faceTimer = 0;
  /* 頭のてっぺんの高さ。目が上にある子や帽子の子は高め */
  const top = { ousama: 4, kaeru: 40, usagi: 34, robot: 46, kyouryu: 26 }[id] ?? 50;

  /* つつかれるたびに増えつづけないように、古いものから外す */
  const gear = (part, html) => { const g = q(part); g.insertAdjacentHTML("beforeend", html); while (g.childElementCount > 8) g.firstElementChild.remove(); };
  const f = {
    id, info, el, eyeY: look.eyeY || 108,
    face(eyesName = "normal", mouth = "smile", ms = 0) {
      clearTimeout(faceTimer);
      el.dataset.eyes = eyesName; el.dataset.mouth = mouth;
      if (ms) faceTimer = setTimeout(() => f.face(), ms);
    },
    async play(name) {
      const [dur, steps] = MOVES[name];
      if (reduceMotion) return wait(Math.min(dur, 700));
      move.animate(steps.map(transform => ({ transform })), { duration: dur, easing: "ease-in-out" });
      return wait(dur);
    },
    color(c) { setFur(el, c); },
    addClass(c) { el.classList.add(c); },
    removeClass(c) { el.classList.remove(c); },
    hasClass: c => el.classList.contains(c),
    /* 大きく・小さく。何度でも重なるが、画面から消えない範囲で止める */
    grow(k) { size = Math.max(.42, Math.min(1.5, size * k)); el.style.setProperty("--size", size); return size; },
    /* 頭の上にどんどん積む */
    onHead(emoji, px = 62) {
      const y = top - stack * px * .68;
      if (stack >= 6) q(".head-gear").lastElementChild.remove();   /* てっぺんだけ入れかえる */
      stack = Math.min(stack + 1, 6);
      /* 高く積んだら少し引いて、てっぺんまで見えるように */
      el.style.setProperty("--tower", 1 - Math.max(0, stack - 1) * .09);
      q(".head-gear").insertAdjacentHTML("beforeend",
        `<g class="hat" style="transform-origin:120px ${y}px"><text x="120" y="${y + 6}" font-size="${px}" text-anchor="middle">${emoji}</text></g>`);
    },
    behind(html) { gear(".behind", html); },
    onFace(html) { gear(".face-gear", html); },
    mouthPoint() {
      const r = q("svg").getBoundingClientRect();
      if (!r.width) return { x: innerWidth / 2, y: innerHeight * .4, w: 200 };
      return { x: r.left + r.width / 2, y: r.top + r.height * (MOUTH_AT + 4) / 300, w: r.width };
    }
  };
  f.face();
  return f;
}

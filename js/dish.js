/* なにを入れたら、なにができるか。ここは画面に触らない純粋な計算だけ
   （test/dish.test.mjs で全部の組み合わせを確かめている） */
import { RECIPES } from "./data.js";
import { FAIL_PATTERNS } from "./lines.js";

const VEG_SOUP = { tomato: "スープ", onion: "スープ", kinoko: "シチュー" };
const LABEL = {
  juice: "ジュース", smoothie: "スムージー", potage: "ポタージュ", stew: "シチュー",
  salad: "サラダ", omelette: "オムレツ", gratin: "グラタン", fry: "いためもの",
  milk: "ホットミルク", plate: "おりょうり", secret: "おりょうり", fail: "おりょうり"
};
const EMOJI = { juice: "🥤", smoothie: "🥤", salad: "🥗", omelette: "🍳", gratin: "🥘", milk: "🥛" };

/* 並び順によらないハッシュ。同じ組み合わせなら、いつも同じ料理になる */
export function comboHash(items) {
  let h = 0;
  for (const c of items.map(x => x.id).sort().join(",")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
function uniq(items) {
  return items.filter((x, i) => items.findIndex(y => y.id === x.id) === i);
}
function names(list) {
  const n = list.map(x => x.name);
  if (n.length === 1) return n[0];
  return n[0] + "と " + n[1] + (n.length > 2 ? " たっぷり" : "");
}
function findRecipe(items, kinds) {
  return RECIPES.find(r =>
    kinds.length === r.needs.length &&
    r.needs.every(id => kinds.some(k => k.id === id)) &&
    items.length >= (r.count || 0));
}

/* 種類の判定: くだものだけ→ジュース / くだもの＋ぎゅうにゅう・やさい→スムージー
   やさいだけ→ポタージュ・シチュー / その他は組み合わせごと */
function normalDish(kinds, h) {
  const veg = kinds.filter(x => x.cat === "veg"), fruit = kinds.filter(x => x.cat === "fruit");
  const has = id => kinds.some(x => x.id === id);
  const others = kinds.length - veg.length - fruit.length;
  const milkOnly = others === 1 && has("milk");
  const d = (kind, name) => ({ kind, name });

  if (kinds.length === 1) {
    const one = kinds[0];
    if (one.cat === "fruit") return d("juice", one.name + "ジュース");
    if (one.cat === "veg") {
      const soup = VEG_SOUP[one.id] || "ポタージュ";
      return d(soup === "シチュー" ? "stew" : "potage", one.name + soup);
    }
    return {
      milk: d("milk", "あったか ホットミルク"), tamago: d("plate", "ふわふわ ゆでたまご"),
      cheese: d("plate", "とろとろ ちーず"), sakana: d("plate", "ふっくら さかなソテー")
    }[one.id];
  }
  if (fruit.length && !veg.length && !others) return d("juice", names(fruit) + "の ミックスジュース");
  if (fruit.length && !veg.length && milkOnly) return d("smoothie", names(fruit) + "の ミルクスムージー");
  if (veg.length && !fruit.length && (!others || milkOnly)) {
    if (veg.length === 1) {
      const soup = VEG_SOUP[veg[0].id] || "ポタージュ";
      return d(soup === "シチュー" ? "stew" : "potage", veg[0].name + "の まろやか" + soup);
    }
    const kind = veg.length > 2 && h % 2 ? "stew" : "potage";
    return d(kind, names(veg) + "の " + (milkOnly ? "まろやか" : "") + LABEL[kind]);
  }
  if (fruit.length && veg.length && (!others || milkOnly)) return d("smoothie", names([...veg, ...fruit]) + "の にじいろスムージー");
  if (has("tamago") && has("cheese") && !fruit.length) return d("omelette", veg.length ? "やさいと ちーずの ふわとろオムレツ" : "ふわとろ ちーずオムレツ");
  if (has("tamago") && veg.length && !fruit.length) return d("omelette", names(veg) + "の やさいオムレツ");
  if (has("cheese") && !fruit.length && !has("sakana") && (has("potato") || has("kabocha") || veg.length > 1)) return d("gratin", names(veg) + "の とろーりグラタン");
  if (has("sakana") && veg.length && !fruit.length) return d("stew", "さかなと " + names(veg) + "の あんかけシチュー");
  if (has("sakana") && fruit.length) return d("salad", "さかなと くだものの にじいろサラダ");
  if (fruit.length && !veg.length) return d("salad", names(fruit) + "の フルーツサラダ");
  if (fruit.length && veg.length) return d("salad", "にじいろサラダ");
  if (veg.length) return h % 2 ? d("fry", names(veg) + "の にこにこいためもの") : d("stew", names(veg) + "の あったかシチュー");
  return d("plate", names(kinds) + "の スペシャルおりょうり");
}

/* 4つ以上の時、くだものに やさいや たまご・さかなが混ざると、へんてこ料理 */
export function isFail(food) {
  return food.length >= 4 && food.some(x => x.cat === "fruit") &&
         food.some(x => x.cat === "veg" || x.cat === "food");
}

export function decideDish(items) {
  const h = comboHash(items);
  const food = items.filter(x => x.cat !== "magic"), magic = uniq(items.filter(x => x.cat === "magic"));
  const kinds = uniq(food);
  let dish, garnish = [];

  if (!kinds.length) {
    dish = { kind: "stew", name: names(magic) + "の ふしぎスープ" };
  } else {
    const recipe = findRecipe(food, kinds);
    if (recipe) dish = { kind: "secret", name: recipe.name, emoji: recipe.emoji };
    else if (isFail(food)) {
      const pattern = FAIL_PATTERNS[comboHash(food) % FAIL_PATTERNS.length];
      dish = { kind: "fail", name: pattern.name, pattern };
    } else {
      /* 4種類以上でうまくいった時は、最初の3つで料理を決めて、残りは「そえて」 */
      dish = normalDish(kinds.slice(0, 3), h);
      garnish = kinds.slice(3);
    }
    if (magic.length) dish.name = magic[0].name + "いり " + dish.name;
  }
  /* おなじものを5つ入れると、とくだいサイズ */
  const giant = items.length >= 5 && uniq(items).length === 1;
  if (giant) dish.name = "とくだい " + dish.name;

  const drink = dish.kind === "juice" || dish.kind === "smoothie" || dish.kind === "milk";
  return {
    emoji: dish.kind === "plate" ? kinds[0].emoji : EMOJI[dish.kind] || "🍲",
    ...dish,
    shortName: dish.name,
    name: dish.name + (garnish.length ? "、" + names(garnish) + "を そえて" : ""),
    label: LABEL[dish.kind],
    stinky: items.some(x => x.id === "unchi" || x.id === "kutsushita"),   /* 料理は成功でも、くさい */
    fail: dish.kind === "fail", secret: dish.kind === "secret",
    items, giant, drink, hash: h
  };
}

/* ---------- いろ ---------- */
export function blend(items, cream = 0.2) {
  let list = items.filter(x => x.id !== "milk");
  if (!list.length) list = [{ color: [250, 240, 220] }];
  const milk = [255, 244, 214];
  return "rgb(" + [0, 1, 2].map(i =>
    Math.round(list.reduce((s, x) => s + x.color[i], 0) / list.length * (1 - cream) + milk[i] * cream)
  ).join(",") + ")";
}
export function shade(color, f) {
  const m = color[0] === "#"
    ? [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))
    : color.match(/\d+/g).map(Number);
  return "rgb(" + m.map(v => Math.max(0, Math.min(255, Math.round(v * f)))).join(",") + ")";
}
export function soupColor(dish) {
  if (dish.fail) return dish.pattern.soup;
  return blend(dish.items, { juice: .06, smoothie: .3, potage: .3 }[dish.kind] ?? .2);
}

/* ---------- できあがりの絵 ---------- */
const svg = body => '<svg viewBox="0 0 200 200" aria-hidden="true">' + body + "</svg>";
const steam = '<path d="M72 40 q9-13 0-26 M104 40 q9-13 0-26 M134 40 q9-13 0-26" fill="none" stroke="#a89a92" stroke-width="6" stroke-linecap="round" opacity=".55"/>';
const plate = (cy) => `<ellipse cx="100" cy="${cy}" rx="88" ry="44" fill="#fff"/><ellipse cx="100" cy="${cy}" rx="88" ry="44" fill="none" stroke="#bfe0d3" stroke-width="8"/>`;
const deco = (emoji, x, y, size, rot = 0) =>
  `<span class="garnish" style="left:${x}%;top:${y}%;font-size:calc(var(--plate)*${size});rotate:${rot}deg">${emoji}</span>`;
function garnishes(items, spots, size) {
  return items.slice(0, spots.length).map((x, i) => deco(x.emoji, spots[i][0], spots[i][1], size, i % 2 ? 10 : -10)).join("");
}

export function dishHTML(dish) {
  const { items, kind } = dish;
  const magic = items.filter(x => x.cat === "magic");
  if (kind === "secret") {
    return svg(plate(138)) + deco(dish.emoji, 50, 48, .66) + deco("✨", 12, 24, .18) + deco("✨", 88, 18, .22) +
      garnishes(magic, [[16, 64], [84, 64]], .22);
  }
  if (kind === "fail") {
    const p = dish.pattern, dark = shade(p.soup, .78), lite = shade(p.soup, 1.2);
    const blobs = [[62,86,13],[104,78,17],[140,90,11],[86,98,9]]
      .map(([x, y, r], i) => `<circle cx="${x + dish.hash % 9 - 4}" cy="${y}" r="${r}" fill="${i % 2 ? lite : dark}" opacity=".85"/>`).join("");
    return svg(
      '<path d="M64 42 q12-10 2-22 q-8-10 4-18 M142 44 q12-10 2-22" fill="none" stroke="#8aa86b" stroke-width="6" stroke-linecap="round" opacity=".8"/>' +
      `<path d="M20 92 L180 92 Q174 160 118 174 L82 174 Q26 160 20 92Z" fill="${p.bowl}"/>` +
      `<ellipse cx="100" cy="92" rx="80" ry="21" fill="${p.soup}"/>` + blobs +
      `<path d="M34 104 q-4 20 5 28 q9-8 5-28Z M164 106 q-4 16 4 23 q8-7 4-23Z" fill="${p.soup}"/>` +
      `<rect x="66" y="174" width="68" height="12" rx="6" fill="${shade(p.bowl, .8)}"/>`
    ) + deco(p.deco[0], 18, 18, .21, -10) + deco(p.deco[1], 84, 20, .19, 10) + deco(p.emoji, 50, 36, .3);
  }
  if (kind === "juice" || kind === "smoothie") {
    const c = blend(items, kind === "smoothie" ? .34 : .08);
    return svg(
      '<path d="M118 58 L140 8 L154 12 L134 62Z" fill="#ff6b4a"/><path d="M126 34 L142 38 M121 48 L137 52" stroke="#fff" stroke-width="5"/>' +
      '<path d="M58 52 L68 168 Q70 182 86 182 L114 182 Q130 182 132 168 L142 52Z" fill="rgba(255,255,255,.6)"/>' +
      `<path d="M63 66 L71 164 Q73 176 86 176 L114 176 Q127 176 129 164 L137 66Z" fill="${c}"/>` +
      '<path d="M63 66 L71 164 Q73 176 86 176 L92 176 Q82 120 80 66Z" fill="rgba(255,255,255,.28)"/>' +
      `<ellipse cx="100" cy="64" rx="36" ry="9" fill="${kind === "smoothie" ? "#fff" : shade(c, 1.12)}"/>` +
      '<g fill="rgba(255,255,255,.65)"><circle cx="86" cy="140" r="6"/><circle cx="112" cy="118" r="4.5"/><circle cx="98" cy="96" r="3.5"/><circle cx="120" cy="152" r="3.5"/></g>' +
      '<path d="M58 52 L68 168 Q70 182 86 182 L114 182 Q130 182 132 168 L142 52" fill="none" stroke="#9fc3d4" stroke-width="4"/><ellipse cx="100" cy="52" rx="43" ry="10" fill="none" stroke="#9fc3d4" stroke-width="5"/>'
    ) + garnishes(items, [[22, 22], [86, 16], [16, 54], [87, 50], [20, 82]], .2);
  }
  if (kind === "milk") {
    return svg(
      '<path d="M78 34 q8-12 0-24 M104 34 q8-12 0-24" fill="none" stroke="#a89a92" stroke-width="6" stroke-linecap="round" opacity=".6"/>' +
      '<path d="M142 92 q34 4 30 30 q-4 24-32 24" fill="none" stroke="#7fb3d9" stroke-width="13"/>' +
      '<path d="M52 62 L58 158 Q60 176 80 176 L122 176 Q142 176 144 158 L150 62Z" fill="#a8d4f0"/>' +
      '<ellipse cx="101" cy="62" rx="49" ry="13" fill="#fff8ec" stroke="#7fb3d9" stroke-width="5"/>' +
      '<circle cx="84" cy="118" r="6" fill="#43302a"/><circle cx="118" cy="118" r="6" fill="#43302a"/><path d="M92 132 Q101 141 110 132" fill="none" stroke="#43302a" stroke-width="5" stroke-linecap="round"/>'
    ) + garnishes(magic, [[14, 24], [86, 20]], .22);
  }
  if (kind === "omelette" || kind === "fry") {
    return svg(steam + plate(128) +
      `<path d="M34 122 Q42 66 100 62 Q158 66 166 122 Q100 146 34 122Z" fill="${kind === "fry" ? blend(items, .1) : "#ffc93c"}"/>` +
      '<path d="M52 104 Q70 76 104 74" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="10" stroke-linecap="round"/>'
    ) + garnishes(items, [[30, 46], [50, 36], [70, 46], [40, 60], [62, 60]], .18);
  }
  if (kind === "gratin") {
    return svg(steam +
      '<ellipse cx="24" cy="104" rx="16" ry="10" fill="#c2542c"/><ellipse cx="176" cy="104" rx="16" ry="10" fill="#c2542c"/>' +
      '<path d="M28 92 L172 92 Q166 156 116 168 L84 168 Q34 156 28 92Z" fill="#e56b3d"/><ellipse cx="100" cy="92" rx="72" ry="19" fill="#ffcf5c"/>' +
      '<g fill="#ffb703"><circle cx="66" cy="90" r="9"/><circle cx="102" cy="84" r="11"/><circle cx="134" cy="92" r="8"/></g>'
    ) + garnishes(items, [[30, 36], [70, 32], [50, 28], [22, 50], [80, 50]], .18);
  }
  if (kind === "plate") return svg(steam + plate(138)) + deco(dish.emoji, 50, 50, .5) + garnishes(items.slice(1), [[24, 64], [76, 64], [18, 40], [82, 40]], .2);
  /* potage / stew / salad */
  const c = kind === "salad" ? "#bfe8b0" : blend(items, kind === "potage" ? .34 : .14);
  const bowl = kind === "salad" ? "#7ec850" : shade(blend([items[0]], .12), .92);   /* 最初に入れたものの色のおわん */
  return svg(steam +
    `<path d="M22 88 L178 88 Q172 158 118 172 L82 172 Q28 158 22 88Z" fill="${bowl}"/>` +
    `<ellipse cx="100" cy="88" rx="78" ry="20" fill="${c}" stroke="${shade(c, .8)}" stroke-width="4"/>` +
    '<path d="M58 84 Q84 74 104 84 Q84 92 58 84Z" fill="rgba(255,255,255,.5)"/>' +
    `<rect x="66" y="172" width="68" height="12" rx="6" fill="${shade(bowl, .82)}"/>`
  ) + garnishes(items, [[30, 38], [50, 32], [70, 38], [40, 48], [62, 48]], .19);
}

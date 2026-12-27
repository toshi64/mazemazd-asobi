/* node --test test/dish.test.mjs — 材料1〜5個の全部の組み合わせで料理が決まるか */
import test from "node:test";
import assert from "node:assert/strict";
import { INGREDIENTS, MAGIC, FRIENDS, RECIPES } from "../js/data.js";
import { decideDish, dishHTML, soupColor } from "../js/dish.js";

const get = id => [...INGREDIENTS, ...MAGIC].find(x => x.id === id);
const make = (...ids) => decideDish(ids.map(get));
function* combos(list, k, from = 0, acc = []) {
  if (acc.length === k) { yield acc; return; }
  for (let i = from; i < list.length; i++) yield* combos(list, k, i, [...acc, list[i]]);
}
test("どんな組み合わせでも、名前と絵と色がこわれない", () => {
  const some = [...INGREDIENTS, ...MAGIC.slice(0, 2)];
  const kinds = {};
  let n = 0;
  for (let k = 1; k <= 5; k++) for (const c of combos(some, k)) {
    const d = decideDish(c), html = dishHTML(d) + soupColor(d) + d.name + d.shortName;
    assert.ok(d.name && d.kind && !/undefined|NaN|null/.test(html), c.map(x => x.id).join());
    kinds[d.kind] = (kinds[d.kind] || 0) + 1; n++;
  }
  console.log(n, kinds);
});
test("くだものはジュース、やさいはポタージュ", () => {
  assert.equal(make("ringo").kind, "juice");
  assert.equal(make("ringo", "milk").kind, "smoothie");
  assert.equal(make("kabocha").kind, "potage");
  assert.equal(make("kinoko").kind, "stew");
});
test("4つ以上で くだもの＋やさい・たまご・さかなは、へんてこ料理。順番を変えても同じ", () => {
  const a = make("ringo", "ninjin", "sakana", "banana"), b = make("banana", "sakana", "ninjin", "ringo");
  assert.ok(a.fail); assert.equal(a.name, b.name);
  assert.ok(!make("ringo", "ninjin", "banana").fail);
  assert.ok(!make("ringo", "banana", "milk", "ichigo").fail);
});
test("ひみつのレシピは全部作れる", () => {
  for (const r of RECIPES) {
    const ids = r.count ? Array(r.count).fill(r.needs[0]) : r.needs;
    assert.equal(make(...ids).name, r.name);
  }
});
test("おきゃくさんの好物は、かならず置いてある", () => {
  for (const f of FRIENDS) for (const id of f.likes) assert.ok(INGREDIENTS.some(x => x.id === id), f.id + id);
});

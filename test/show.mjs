/* 32の変身・組み合わせの大事件・しあげを全部、実際の画面で1回ずつ動かして、エラーと後片づけを確かめる */
import { open, server } from "./play.mjs";
const shots = process.argv[2];
const { browser, page, errors } = await open();
const ids = await page.evaluate(async () => {
  const { FRIENDS } = await import("./js/data.js"), { createFriend } = await import("./js/friend.js");
  const G = await import("./js/gags.js"), C = await import("./js/combos.js"), { $ } = await import("./js/util.js");
  $("app").dataset.scene = "serve"; $("scene").hidden = false; $("lid").hidden = true;
  let n = 0;
  window.stageFriend = () => { const f = createFriend(FRIENDS[n++ % FRIENDS.length].id); $("stage").replaceChildren(f.el); return f; };
  window.run = async (kind, i) => {
    const f = stageFriend();
    if (kind === "gag") { const g = G.GAGS[i]; $("talk").textContent = g.line; for (const k of [1, 2]) await g.run(f, k); }
    if (kind === "combo") { const c = C.COMBOS[i]; $("talk").textContent = c.line; await c.run(f); }
    if (kind === "end") await [...G.FAIL_FINALES, ...G.HAPPY_FINALES][i](f);
    /* 揺れや光は自分で消えるので、少し待ってから見る */
    if ($("scene").className.trim()) await new Promise(r => setTimeout(r, 1000));
    if ($("scene").className.trim()) throw new Error("背景が戻っていない " + kind + i);
  };
  return { gag: Object.keys(G.GAGS), combo: C.COMBOS.map((_, i) => i), end: [...G.FAIL_FINALES, ...G.HAPPY_FINALES].map((_, i) => i) };
});
/* node test/show.mjs [画像の保存先] [gag|combo|end] [何番目/いくつに分ける] */
const part = process.argv[3], [nth, of] = (process.argv[4] || "0/1").split("/").map(Number);
const list = Object.entries(ids).filter(([k]) => !part || part === k).flatMap(([k, v]) => v.map(i => [k, i])).filter((_, i) => i % of === nth);
for (const [k, i] of list) {
  const done = page.evaluate(([k, i]) => run(k, i), [k, i]).catch(e => errors.push(k + i + " " + e.message));
  if (shots) { await page.waitForTimeout(1300); await page.screenshot({ path: `${shots}/${k}-${String(i).padStart(2, 0)}.png` }); }
  await done;
}
console.log("動かした数", list.length, "エラー", errors);
await browser.close(); server.close();
process.exit(errors.length ? 1 : 0);

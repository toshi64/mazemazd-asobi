/* 小さい子の手の癖で、止まったり飛ばされたりしないか（前に実際に起きたこと） */
import { open, put, tap, scene, until, server } from "./play.mjs";
const wait = ms => new Promise(r => setTimeout(r, ms));
const move = (page, type, id, x, y) => page.evaluate(([t, i, x, y]) => (document.elementFromPoint(x, y) || document.body).dispatchEvent(new PointerEvent(t, { pointerId: i, clientX: x, clientY: y, bubbles: true, button: 0 })), [type, id, x, y]);
const cases = {
  async "手のひらを置いたままでも、まぜ終わる"(page) {
    await put(page, "りんご"); await tap(page, "#cookBtn"); await wait(300);
    await move(page, "pointerdown", 7, 100, 500);
    const t = setInterval(() => move(page, "pointermove", 7, 100 + Math.random(), 500).catch(() => {}), 300);
    try { await until(async () => await scene(page) === "serve", 20000); } finally { clearInterval(t); }
  },
  async "同じ場所をたたきつづけても、できあがった姿を見られる"(page) {
    await put(page, "ちーず"); await tap(page, "#cookBtn");
    let shown = 0, gone = 0;
    const t0 = Date.now();
    while (!gone && Date.now() - t0 < 50000) {
      await page.mouse.click(195, 660); await wait(800);
      const v = await page.isVisible("#nextBtn");
      if (v && !shown) shown = Date.now();
      if (!v && shown) gone = Date.now();
    }
    if (!gone || gone - shown < 1500) throw new Error("見られた時間 " + (gone - shown));
  },
  async "連打の勢いで、次の料理が勝手に始まらない"(page) {
    for (let i = 0; i < 6; i++) { await page.mouse.click(195, 640); await wait(120); }
    const n = await page.locator(".piece").count();
    if (n > 1) throw new Error("勝手に入った数 " + n);
  },
  async "満員でも、押しつづければ まぜはじめる"(page) {
    await put(page, "とまと", "とまと", "りんご", "ばなな", "さかな");
    await until(async () => { await page.mouse.click(60, 350); return await scene(page) === "stir"; }, 9000);
  },
  async "まちがえて「だす」を押しても、1つしか消えない"(page) {
    await put(page, "とまと", "りんご", "ばなな"); await tap(page, "#clearBtn");
    if (await page.locator(".piece").count() !== 2) throw new Error("数がちがう");
  },
  async "音のボタンは、ちょっと触っただけでは切れない"(page) {
    await page.mouse.click(356, 40); await wait(300);
    if (await page.textContent("#soundBtn") !== "🔊") throw new Error("消えた");
  },
  async "おなべが逃げる・爆発しても、かならず戻る"(page) {
    for (let i = 0; i < 9; i++) { await tap(page, "#potArea"); await wait(150); }
    await wait(5000); await put(page, "たまご");
    if (await page.locator(".piece").count() !== 1) throw new Error("戻っていない");
  }
};
/* iPhone の決まり: touchend か click の中で1度しゃべるまで、声はずっと無視される */
cases["iPhone でも、2回さわるまでに声が出る"] = async page => {
  await page.evaluate(() => {
    window.said = []; let ok = false;
    speechSynthesis.cancel = () => {};
    speechSynthesis.speak = u => { if (["touchend", "click"].includes(window.event && event.type)) ok = true; if (ok) { said.push(u.text); setTimeout(() => u.onstart && u.onstart(), 30); } };
    /* 遊ぶ前に、画面を1回消してつける */
    let hidden = true; Object.defineProperty(document, "hidden", { get: () => hidden, configurable: true });
    document.dispatchEvent(new Event("visibilitychange")); hidden = false; document.dispatchEvent(new Event("visibilitychange"));
  });
  const cdp = await page.context().newCDPSession(page);
  const touch = async (x, y) => { await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] }); await wait(80); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await wait(900); };
  await touch(195, 5);
  const b = await page.locator('.ing[aria-label="りんご"]').boundingBox();
  await touch(b.x + b.width / 2, b.y + b.height / 2);
  const said = await page.evaluate(() => said);
  if (!said.some(t => t.includes("りんご"))) throw new Error("声が出ていない " + said);
};
cases["飛んでいる途中で取り出しても、ほかのものは残る"] = async page => {
  await tap(page, "#gift"); await wait(60); await tap(page, '.ing[aria-label="りんご"]'); await wait(60); await tap(page, "#clearBtn");
  await wait(900);
  const n = await page.locator(".piece").count(), waiting = await page.locator(".piece.pending").count();
  if (n !== 1 || waiting) throw new Error("数 " + n + " 待ち " + waiting);
};
let bad = 0;
await Promise.all(Object.entries(cases).map(async ([name, run]) => {
  const { browser, page, errors } = await open();
  try { await run(page); if (errors.length) throw new Error(errors.join()); console.log("ok  ", name); }
  catch (e) { bad++; console.log("NG  ", name, e.message); }
  await browser.close();
}));
server.close(); process.exit(bad ? 1 : 0);

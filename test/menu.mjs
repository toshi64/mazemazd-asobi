/* いま公開しているページの確認。選択画面、紹介ページからの直行、5つのゲームの連打。
   node test/menu.mjs [連打の秒数]   Playwright が必要 */
import { open, server, until } from "./play.mjs";
const seconds = +process.argv[2] || 12;
const GAMES = { maze: "Maze", count: "Count", find: "Find", seek: "Seek", memory: "Memory" };
const screen = page => page.evaluate(() => document.body.dataset.screen);
const must = (ok, message) => { if (!ok) throw new Error(message); };
const cases = {};

for (const [w, h] of [[320, 568], [390, 664], [390, 844], [820, 1180], [844, 390]])
  cases[`棚が5段とも1画面に収まる ${w}x${h}`] = [{ viewport: { width: w, height: h } }, "menu/", async page => {
    const bad = await page.evaluate(() => [...document.querySelectorAll(".menu-shelf,.menu-name,.menu-pic")].filter(e => {
      const b = e.getBoundingClientRect();
      return b.left < 0 || b.top < 0 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || b.width < 40 || b.height < 24 || e.scrollWidth > e.clientWidth + 1 && e.matches(".menu-name");
    }).length);
    must(!bad, "はみ出し " + bad);
    for (const more of await page.locator(".menu-more").all()) {
      await more.click(); await page.waitForTimeout(260);
      const v = await page.evaluate(() => {
        const open = [...document.querySelectorAll(".menu-about")].filter(e => !e.hidden), b = open[0].getBoundingClientRect();
        const side = document.documentElement.classList.contains("is-rotated") ? "width" : "height";
        return { n: open.length, out: b.top < 0 || b.left < 0 || b.bottom > innerHeight + 1 || b.right > innerWidth + 1,
          small: Math.min(...[...document.querySelectorAll(".menu-shelf")].map(e => e.getBoundingClientRect()[side])), hint: document.querySelector(".menu-hint").getBoundingClientRect().bottom <= innerHeight + 1 };
      });
      must(v.n === 1 && !v.out && v.hint && v.small >= 40, "説明を開いたとき " + JSON.stringify(v));
    }
    await page.locator(".menu-more").last().click();
    must(await page.locator(".menu-about:visible").count() === 0, "説明が閉じない");
  }];

for (const [name, id] of Object.entries(GAMES)) {
  cases[`${name} 紹介ページから直接始まる`] = [{}, "index.html", async page => {
    await page.click(`a[href="menu/#${name}"]`);
    await until(async () => await screen(page).catch(() => "") === name);
    must(!new URL(page.url()).hash, "# が残っている");
    must(await page.isVisible("#screen-" + name), "見えていない");
  }];
  cases[`${name} でたらめに連打しても止まらず、選択画面に戻れる`] = [{}, "menu/", async page => {
    await page.tap(`#menu${id}Btn`);
    must(await screen(page) === name, "始まらない");
    const cdp = await page.context().newCDPSession(page), end = Date.now() + seconds * 1000;
    const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    while (Date.now() < end) {
      const x = Math.random() * 390, y = Math.random() * 780;
      await send("touchStart", [{ x, y }]);
      if (Math.random() < .3) for (let i = 1; i < 5; i++) await send("touchMove", [{ x: x + i * 12, y: y + i * 8 }]);
      await send("touchEnd", []);
      await page.waitForTimeout(Math.random() * 200);
    }
    must(await screen(page) === name, "勝手に画面が変わった");
    await send("touchStart", [{ x: 33, y: 33 }]); await page.waitForTimeout(5600); await send("touchEnd", []);
    must(await screen(page) === "menu", "長押しで戻れない");
  }];
}

let bad = 0;
const list = Object.entries(cases);
/* 重くなりすぎないように、同時に動かすのは4つまで */
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let c; (c = list.shift());) {
    const [name, [opt, at, run]] = c, { browser, page, errors } = await open(opt, at);
    try { await run(page); must(!errors.length, errors.join()); console.log("ok  ", name); }
    catch (e) { bad++; console.log("NG  ", name, e.message); }
    await browser.close();
  }
}));
server.close(); process.exit(bad ? 1 : 0);

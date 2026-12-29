/* いま公開しているページの確認。選択画面、紹介ページからの直行、5つのゲームの連打。
   node test/menu.mjs [連打の秒数]   Playwright が必要 */
import { open, server, until } from "./helpers.mjs";
const seconds = +process.argv[2] || 12;
const GAMES = { maze: "Maze", count: "Count", find: "Find", seek: "Seek", memory: "Memory" };
const screen = page => page.evaluate(() => document.body.dataset.screen);
const must = (ok, message) => { if (!ok) throw new Error(message); };
const cases = {};

for (const [w, h] of [[320, 568], [390, 664], [390, 844], [820, 1180], [844, 390]])
  cases[`棚が5段とも1画面に収まる ${w}x${h}`] = [{ viewport: { width: w, height: h } }, "menu/", async page => {
    const bad = await page.evaluate(() => [...document.querySelectorAll(".menu-board,.menu-noren span,.menu-shelf,.menu-name,.menu-pic,.menu-home")].filter(e => {
      const b = e.getBoundingClientRect();
      return b.left < 0 || b.top < 0 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || Math.max(b.width, b.height) < 40 || Math.min(b.width, b.height) < 22 || e.matches(".menu-name") && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1);
    }).length);
    must(!bad, "はみ出し " + bad);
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
    await send("touchStart", [{ x: 33, y: 33 }]); await page.waitForTimeout(3500); await send("touchEnd", []);
    must(await screen(page) === "menu", "長押しで戻れない");
  }];
  cases[`${name} 戻るボタンは、途中で離したときだけ長押しの案内が出る`] = [{}, "menu/", async page => {
    await page.evaluate(() => { window.said = []; speechSynthesis.speak = u => said.push(u.text); });
    const told = async () => ({ voice: await page.evaluate(() => said.filter(t => t.includes("長押し")).length), text: await page.isVisible("#holdTip") });
    await page.tap(`#menu${id}Btn`);
    const cdp = await page.context().newCDPSession(page);
    const hold = async ms => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: 33, y: 33 }] });
      await page.waitForTimeout(ms);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(150);
    };
    await hold(100);
    let t = await told(); must(t.voice === 1 && t.text, "短く押したとき " + JSON.stringify(t));
    await hold(1500);
    t = await told(); must(t.voice === 2 && t.text && await screen(page) === name, "途中で離したとき " + JSON.stringify(t));
    await hold(3400);
    t = await told(); must(t.voice === 2 && !t.text && await screen(page) === "menu", "戻れたとき " + JSON.stringify(t));
  }];
}

cases["選択画面の下から、説明のあるトップページに行ける（ホーム画面のアイコンから開いたときも）"] = [{}, "menu/", async page => {
  await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await page.reload(); await page.waitForTimeout(400);
  await page.tap(".menu-home"); await page.waitForTimeout(1000);
  must(new URL(page.url()).hash === "#asobi" && !page.url().includes("/menu/"), "行けない " + page.url());
  must(await page.locator('a[href^="about/"]', { hasText: "くわしい説明" }).count() === 5, "説明へのリンクがない");
}];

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

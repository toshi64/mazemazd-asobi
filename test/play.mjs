/* 前の版のお料理（js/ と style.css）を、実際のブラウザで遊ばせる確認。画面は test/kitchen.html。
   いま公開しているゲームの確認は test/menu.mjs。
   node test/play.mjs [monkey秒数]   Playwright が必要 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = path.resolve(import.meta.dirname, "..");
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/json" };
export const server = http.createServer((q, r) => {
  const p = q.url.split("?")[0];
  const f = path.join(root, p === "/" && !q.headers.referer ? "/test/kitchen.html" : p.replace(/\/$/, "/index.html"));
  if (!fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.writeHead(200, { "content-type": type[path.extname(f)] || "image/png" }).end(fs.readFileSync(f));
}).listen(0);
await new Promise(r => server.on("listening", r));
export const site = `http://localhost:${server.address().port}/`;

export async function open(opt = {}, at = "") {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, ...opt })).newPage();
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror " + e.message));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.route(/googleapis|gstatic/, r => r.abort());
  await page.route(/apple-touch-icon/, r => r.fulfill({ status: 200, body: "" }));
  await page.goto(site + at);
  await page.waitForTimeout(600);
  return { browser, page, errors };
}
export const scene = page => page.getAttribute("#app", "data-scene");
export const tap = (page, sel) => page.dispatchEvent(sel, "pointerdown", { button: 0, bubbles: true });
export const put = async (page, ...ids) => { for (const n of ids) { await tap(page, n === "gift" ? "#gift" : `.ing[aria-label="${n}"]`); await page.waitForTimeout(120); } };
export async function until(fn, ms = 20000) {
  const t = Date.now();
  while (!(await fn())) { if (Date.now() - t > ms) throw new Error("timeout: " + fn); await new Promise(r => setTimeout(r, 80)); }
}

if (process.argv[1] === import.meta.filename) {
  const seconds = +process.argv[2] || 60;
  /* 3歳児のまねをして、でたらめに連打・スライドする。止まらず、エラーなく、何周もできるか */
  for (const viewport of [{ width: 390, height: 780 }, { width: 1180, height: 820 }]) {
    const { browser, page, errors } = await open({ viewport });
    const cdp = await page.context().newCDPSession(page), end = Date.now() + seconds * 1000;
    let scenes = 0, rounds = 0, prev = "", lastChange = Date.now(), slowest = 0;
    const send = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts });
    while (Date.now() < end) {
      const x = Math.random() * viewport.width, y = Math.random() * viewport.height;
      await send("touchStart", [{ x, y }]);
      if (Math.random() < .3) for (let i = 0; i < 5; i++) await send("touchMove", [{ x: x + i * 12, y: y + i * 8 }]);
      await send("touchEnd", []);
      await page.waitForTimeout(Math.random() * 260);
      const s = await scene(page);
      if (s !== prev) { if (s === "cook" && prev) rounds++; scenes++; slowest = Math.max(slowest, Date.now() - lastChange); lastChange = Date.now(); prev = s; }
    }
    slowest = Math.max(slowest, Date.now() - lastChange);
    const left = await page.evaluate(() => document.getElementById("fx").childElementCount);
    console.log(viewport.width, "周回:", rounds, "場面の切りかわり:", scenes, "同じ場面の最長(秒):", Math.round(slowest / 1000), "残った飛ぶもの:", left, "エラー:", errors);
    await browser.close();
    if (errors.length) process.exitCode = 1;
  }
  server.close();
}

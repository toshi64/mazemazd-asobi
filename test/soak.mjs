/* 5食つづけて作り、全員集合して、また最初に戻るまで。部品やタイマーがたまらないかも見る */
import { open, put, tap, scene, server } from "./play.mjs";
const { browser, page, errors } = await open(), t0 = Date.now(), names = await page.evaluate(() => [...document.querySelectorAll(".ing")].map(b => b.getAttribute("aria-label")));
const limit = setTimeout(() => { console.log("時間切れ", errors); process.exit(1); }, 240000);
let meals = 0, party = false;
const nodes = () => page.evaluate(() => document.querySelectorAll("*").length);
const before = await nodes();
while (!party || await scene(page) !== "cook") {
  await page.waitForTimeout(500);
  if (await scene(page) === "cook") await put(page, ...Array.from({ length: 1 + meals % 3 }, () => Math.random() < .3 ? "gift" : names[Math.random() * 16 | 0]));
  await page.waitForTimeout(700);
  await tap(page, "#cookBtn");
  while (await scene(page) === "stir") await page.mouse.click(200, 400);
  while (!(await page.isVisible("#nextBtn"))) { await page.mouse.click(200, 300); await page.waitForTimeout(120); }
  await page.waitForTimeout(2500); await tap(page, "#nextBtn");
  meals++;
  await page.waitForTimeout(2200);
  if (await page.locator(".stage.gather").count()) {
    party = true;
    while (!(await page.isVisible("#nextBtn"))) await page.waitForTimeout(200);
    for (let i = 0; i < 6; i++) { await page.mouse.click(60 + i * 50, 450); await page.waitForTimeout(150); }
    await page.waitForTimeout(2500); await tap(page, "#nextBtn"); await page.waitForTimeout(9500);
  }
}
clearTimeout(limit);
console.log("食べた回数", meals, "秒", Math.round((Date.now() - t0) / 1000), "画面の部品", before, "→", await nodes(), "エラー", errors);
await browser.close(); server.close(); process.exit(errors.length ? 1 : 0);

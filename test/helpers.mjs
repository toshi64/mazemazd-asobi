/* test/menu.mjs で使う道具。リポジトリをそのまま配るサーバーと、Playwright でページを開く関数。
   Playwright が必要 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const root = path.resolve(import.meta.dirname, "..");
const type = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/json" };
export const server = http.createServer((q, r) => {
  const f = path.join(root, q.url.split("?")[0].replace(/\/$/, "/index.html"));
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
export async function until(fn, ms = 20000) {
  const t = Date.now();
  while (!(await fn())) { if (Date.now() - t > ms) throw new Error("timeout: " + fn); await new Promise(r => setTimeout(r, 80)); }
}

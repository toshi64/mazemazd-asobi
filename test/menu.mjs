/* いま公開しているページの確認。選択画面（カードの送り、1画面に収まるか、ゲームを消しても動くか）、紹介ページからの直行、6つのゲームの連打。
   node test/menu.mjs [連打の秒数]   Playwright が必要 */
import { open, server, until } from "./helpers.mjs";
const seconds = +process.argv[2] || 12;
const GAMES = { maze: "Maze", count: "Count", find: "Find", seek: "Seek", memory: "Memory", kana: "Kana" };
const screen = page => page.evaluate(() => document.body.dataset.screen);
const must = (ok, message) => { if (!ok) throw new Error(message); };
const cases = {};
const shown = page => page.evaluate(() => document.querySelector(".menu-card:not([hidden])")?.id);
/* 右の矢印で送って、そのゲームのカードを出す */
async function pick(page, id) {
  for (let i = 0; i < 7 && await shown(page) !== `menu${id}Btn`; i++) { await page.tap(".menu-next"); await page.waitForTimeout(60); }
  must(await shown(page) === `menu${id}Btn`, `${id} のカードに行けない`);
}

for (const [w, h] of [[320, 568], [390, 664], [390, 844], [820, 1180], [1032, 1376], [844, 390]])
  cases[`選択画面が1画面に収まる ${w}x${h}`] = [{ viewport: { width: w, height: h } }, "menu/", async page => {
    for (let k = 0; k < 6; k++) {
      const bad = await page.evaluate(() => [...document.querySelectorAll(".menu-board,.menu-noren span,.menu-card:not([hidden]),.menu-card:not([hidden]) .menu-name,.menu-card:not([hidden]) .menu-scene,.menu-arrow,.menu-home")].filter(e => {
        const b = e.getBoundingClientRect();
        return b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 || Math.max(b.width, b.height) < 40 || Math.min(b.width, b.height) < 22 || e.matches(".menu-arrow") && (Math.max(b.width, b.height) < document.querySelector(".menu-inner").clientWidth * .3 || Math.min(b.width, b.height) < 60) || e.matches(".menu-name") && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1);
      }).map(e => e.className.baseVal ?? e.className));
      must(!bad.length, "はみ出し・小さすぎ " + bad.join(","));
      must(await page.evaluate(() => new Set([...document.querySelectorAll(".menu-dots i")].map(i => i.offsetTop)).size === 1), "点が1列に並ばない");
      await page.tap(".menu-next"); await page.waitForTimeout(700);
    }
  }];

/* ゲームがずっと多くなっても、点が崩れず、ほかの部品と重ならないか。仮のゲームは、いまのゲームを名前を変えて登録し直す形で、テストの中だけで足す */
for (const n of [12, 30])
  for (const [w, h] of [[390, 844], [320, 568], [1032, 1376]])
    cases[`ゲームが ${n} 個でも点が収まる ${w}x${h}`] = [{ viewport: { width: w, height: h } }, "menu/", async page => {
      await page.route(/\/menu\/$/, async r => {
        const res = await r.fetch();
        const add = `<script>(function(){ var g = window.Asobi.games.slice(); for (var i = g.length; i < ${n}; i++) { var o = g[i % g.length], id = "fake" + i;
          window.Asobi.mount('<section id="screen-' + id + '" hidden></section>');
          window.Asobi.register({ id: id, name: o.name, card: o.card, note: o.note }); } })();</script>`;
        r.fulfill({ response: res, body: (await res.text()).replace('<script src="menu.js">', add + '<script src="menu.js">') });
      });
      await page.reload(); await page.waitForTimeout(500);
      for (let k = 0; k < 3; k++) {
        const r = await page.evaluate(() => {
          const box = e => e.getBoundingClientRect();
          const dots = [...document.querySelectorAll(".menu-dots i")], d = box(document.querySelector(".menu-dots"));
          const noren = box(document.querySelector(".menu-noren")), card = box(document.querySelector(".menu-card:not([hidden])"));
          const nav = box(document.querySelector(".menu-nav")), inner = box(document.querySelector(".menu-inner"));
          const out = dots.filter(i => { const b = box(i); return b.left < d.left - 4 || b.right > d.right + 4 || b.width < 4 || b.top < noren.bottom || b.bottom > card.top; }).length;
          return { count: dots.length, on: dots.filter(i => i.classList.contains("is-on")).length, out, rows: new Set(dots.map(i => i.offsetTop)).size,
            overlap: d.top < noren.bottom - 1 || d.bottom > card.top + 1 || card.bottom > nav.top + 1 || nav.bottom > inner.bottom + 1 };
        });
        must(r.count === n && r.on === 1 && !r.out && !r.overlap, JSON.stringify(r));
        await page.tap(".menu-next"); await page.waitForTimeout(500);
      }
    }];

cases["左右の矢印で6つ全部に行けて、端からはぐるっと回り、名前を読み上げる"] = [{}, "menu/", async page => {
  await page.evaluate(() => { window.said = []; speechSynthesis.speak = u => said.push(u.text); });
  const ids = [await shown(page)];
  for (let i = 0; i < 6; i++) { await page.tap(".menu-next"); ids.push(await shown(page)); }
  must(new Set(ids).size === 6 && ids[6] === ids[0], "右へ " + ids.join(","));
  await page.tap(".menu-prev");
  must(await shown(page) === ids[5], "左へ回らない " + await shown(page));
  const names = await page.$$eval(".menu-card .menu-name", els => els.map(e => e.textContent));
  const said = await page.evaluate(() => said);
  must(said.length === 7 && said.every(t => names.includes(t)), "読み上げ " + said.join(","));
  await page.tap(`#${ids[5]}`);
  must(await screen(page) !== "menu", "カードを押しても始まらない");
}];

for (const [name, id] of Object.entries(GAMES))
  cases[`${name} カードを押すと始まり、戻るとそのカードが出ている`] = [{}, "menu/", async page => {
    await pick(page, id);
    await page.tap(`#menu${id}Btn`);
    must(await screen(page) === name, "始まらない");
    await page.tap("#menuHold"); await page.waitForTimeout(300);
    must(await screen(page) === "menu" && await shown(page) === `menu${id}Btn`, "戻ったときのカード " + await shown(page));
  }];

/* フォルダと menu/index.html の 2 行を消したのと同じ形で開く */
for (const [gone] of Object.entries(GAMES))
  cases[`${gone} を消しても、残りの5つで選択画面が動く`] = [{}, "menu/", async page => {
    await page.route(/\/games\//, r => r.request().url().includes(`/games/${gone}/`) ? r.abort() : r.continue());
    await page.route(/\/menu\/$/, async r => {
      const res = await r.fetch();
      r.fulfill({ response: res, body: (await res.text()).split("\n").filter(l => !l.includes(`games/${gone}/`)).join("\n") });
    });
    await page.reload(); await page.waitForTimeout(500);
    must(await page.locator(".menu-card").count() === 5 && await page.locator(".menu-dots i").count() === 5, "カードが5つでない");
    for (const [other, id] of Object.entries(GAMES)) {
      if (other === gone) continue;
      await pick(page, id); await page.tap(`#menu${id}Btn`);
      must(await screen(page) === other, other + " が始まらない");
      await page.tap("#menuHold"); await page.waitForTimeout(200);
    }
    await page.goto(page.url() + "#" + gone); await page.waitForTimeout(300);
    must(await screen(page) === "menu", "消したゲームの # で選択画面にならない");
  }];

for (const [name, id] of Object.entries(GAMES)) {
  cases[`${name} 紹介ページから直接始まる`] = [{}, "index.html", async page => {
    await page.click(`a[href="menu/#${name}"]`);
    await until(async () => await screen(page).catch(() => "") === name);
    must(!new URL(page.url()).hash, "# が残っている");
    must(await page.isVisible("#screen-" + name), "見えていない");
  }];
  cases[`${name} でたらめに連打しても止まらず、選択画面に戻れる`] = [{}, "menu/", async page => {
    await pick(page, id); await page.tap(`#menu${id}Btn`);
    must(await screen(page) === name, "始まらない");
    const cdp = await page.context().newCDPSession(page), end = Date.now() + seconds * 1000;
    const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
    while (Date.now() < end) {
      const x = Math.random() * 390, y = Math.random() * 780;
      if (x < 75 && y < 75) continue; /* 左上の戻るボタンは、押せば戻るのが正しいので外す */
      await send("touchStart", [{ x, y }]);
      if (Math.random() < .3) for (let i = 1; i < 5; i++) await send("touchMove", [{ x: x + i * 12, y: y + i * 8 }]);
      await send("touchEnd", []);
      await page.waitForTimeout(Math.random() * 200);
    }
    must(await screen(page) === name, "勝手に画面が変わった");
    await page.tap("#menuHold"); await page.waitForTimeout(300);
    must(await screen(page) === "menu", "戻るボタンで戻れない");
  }];
  cases[`${name} 戻るボタンは 1 回押すと戻り、声は出ない`] = [{}, "menu/", async page => {
    await page.evaluate(() => { window.said = []; speechSynthesis.speak = u => said.push(u.text); });
    await pick(page, id); await page.tap(`#menu${id}Btn`);
    must(await screen(page) === name, "始まらない");
    await page.tap("#menuHold"); await page.waitForTimeout(300);
    must(await screen(page) === "menu", "戻れない");
    must(await page.evaluate(() => said.filter(t => t.includes("長押し")).length) === 0, "長押しの声が出た");
  }];
}

cases["お料理のできあがりの画面を出したまま戻っても、その画面は選択画面やほかのゲームに残らない"] = [{}, "menu/", async page => {
  await page.tap("#menuMazeBtn"); await page.waitForTimeout(500);
  for (const t of ["たまご", "ちーず", "とまと"]) { await page.getByText(t, { exact: true }).first().tap(); await page.waitForTimeout(300); }
  await page.tap("#cookBtn");
  await until(() => page.evaluate(() => document.getElementById("overlay").classList.contains("open")), 15000);
  await page.tap("#menuHold"); await page.waitForTimeout(300);
  must(await screen(page) === "menu", "戻れない");
  must(!(await page.evaluate(() => document.getElementById("overlay").classList.contains("open"))), "選択画面にできあがりの画面が残った");
  await page.tap("#menuMazeBtn"); await page.waitForTimeout(500);
  must(await page.getByText("すきな ざいりょうを えらんでね！").isVisible(), "もう一度入ると、はじめからになっていない");
}];

cases["選択画面の下から、説明のあるトップページに行ける（ホーム画面のアイコンから開いたときも）"] = [{}, "menu/", async page => {
  await page.addInitScript(() => Object.defineProperty(navigator, "standalone", { value: true }));
  await page.reload(); await page.waitForTimeout(400);
  await page.tap(".menu-home"); await page.waitForTimeout(1000);
  must(new URL(page.url()).hash === "#asobi" && !page.url().includes("/menu/"), "行けない " + page.url());
  must(await page.locator('a[href^="about/"]', { hasText: "くわしい説明" }).count() === 6, "説明へのリンクがない");
}];

/* 文字を順に押していく。魚は泳いでいるので、押す直前に位置を読む */
cases["おさかな あいうえお: 違う魚は進まず、順に押すと行がそろって次の行に進む"] = [{}, "menu/#kana", async page => {
  const tap = async ch => {
    const at = await page.evaluate(c => { const r = [...document.querySelectorAll(".k-f:not(.k-joy)")].find(e => e.getAttribute("aria-label") === c)?.getBoundingClientRect();
      return r && r.left > -20 && r.right < innerWidth + 20 ? [r.left + r.width / 2, r.top + r.height / 2] : null; }, ch);
    if (at) await page.touchscreen.tap(...at);
  };
  const next = () => page.evaluate(() => document.querySelector("#k-slots .k-next")?.textContent);
  await page.waitForTimeout(2500);
  await tap("え"); await page.waitForTimeout(200);
  must(await next() === "あ", "違う魚で進んだ");
  for (const ch of "あいうえお") {
    await until(async () => { if (await next() !== ch) return true; await tap(ch); await page.waitForTimeout(150); return await next() !== ch; });
    if (ch === "う") must(await page.locator('.k-f[aria-label="か"]').count() === 1, "次の行の魚が入ってこない");
  }
  await until(() => page.isVisible("#k-cheer"));
  await until(async () => await next() === "か");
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

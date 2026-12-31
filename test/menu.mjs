/* いま公開しているページの確認。選択画面（カードの送り、1画面に収まるか、ゲームを消しても動くか）、紹介ページからの直行、8つのゲームの連打。
   node test/menu.mjs [連打の秒数]   Playwright が必要 */
import { open, server, until } from "./helpers.mjs";
const seconds = +process.argv[2] || 12;
const GAMES = { maze: "Maze", count: "Count", find: "Find", seek: "Seek", memory: "Memory", kana: "Kana", dance: "Dance", sand: "Sand" };
const screen = page => page.evaluate(() => document.body.dataset.screen);
const must = (ok, message) => { if (!ok) throw new Error(message); };
const cases = {};
const shown = page => page.evaluate(() => document.querySelector(".menu-card:not([hidden])")?.id);
/* 右の矢印で送って、そのゲームのカードを出す */
async function pick(page, id) {
  for (let i = 0; i < 9 && await shown(page) !== `menu${id}Btn`; i++) { await page.tap(".menu-next"); await page.waitForTimeout(60); }
  must(await shown(page) === `menu${id}Btn`, `${id} のカードに行けない`);
}

for (const [w, h] of [[320, 568], [390, 664], [390, 844], [820, 1180], [1032, 1376], [844, 390]])
  cases[`選択画面が1画面に収まる ${w}x${h}`] = [{ viewport: { width: w, height: h } }, "menu/", async page => {
    for (let k = 0; k < 8; k++) {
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

cases["左右の矢印で8つ全部に行けて、端からはぐるっと回り、名前を読み上げる"] = [{}, "menu/", async page => {
  await page.evaluate(() => { window.said = []; speechSynthesis.speak = u => said.push(u.text); });
  const ids = [await shown(page)];
  for (let i = 0; i < 8; i++) { await page.tap(".menu-next"); ids.push(await shown(page)); }
  must(new Set(ids).size === 8 && ids[8] === ids[0], "右へ " + ids.join(","));
  await page.tap(".menu-prev");
  must(await shown(page) === ids[7], "左へ回らない " + await shown(page));
  const names = await page.$$eval(".menu-card .menu-name", els => els.map(e => e.textContent));
  const said = await page.evaluate(() => said);
  must(said.length === 9 && said.every(t => names.includes(t)), "読み上げ " + said.join(","));
  await page.tap(`#${ids[7]}`);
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
  cases[`${gone} を消しても、残りの7つで選択画面が動く`] = [{}, "menu/", async page => {
    await page.route(/\/games\//, r => r.request().url().includes(`/games/${gone}/`) ? r.abort() : r.continue());
    await page.route(/\/menu\/$/, async r => {
      const res = await r.fetch();
      r.fulfill({ response: res, body: (await res.text()).split("\n").filter(l => !l.includes(`games/${gone}/`)).join("\n") });
    });
    await page.reload(); await page.waitForTimeout(500);
    must(await page.locator(".menu-card").count() === 7 && await page.locator(".menu-dots i").count() === 7, "カードが7つでない");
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
  must(await page.locator('a[href^="about/"]', { hasText: "くわしい説明" }).count() === 8, "説明へのリンクがない");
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

/* 同じ間隔でたたいて1曲を通す。間隔はページの中で作る（テストの側から送ると、間が延びてしまう） */
const drum = (page, times, ms) => page.evaluate(([times, ms]) => new Promise(done => {
  let n = 0; const at = performance.now();
  (function next() {
    if (n >= times) return done();
    if (performance.now() - at >= n * ms) { n++; const b = document.querySelector("#d-drum").getBoundingClientRect();
      document.querySelector("#d-drum").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 })); }
    setTimeout(next, 4);
  })();
}), [times, ms]);
const opened = page => page.locator("#d-marks .d-on").count();
for (const [song, beats, ms, mood, words] of [[0, 48, 560, "good", "だいせいこう"], [1, 32, 230, "fast", "はやかった"], [2, 32, 1000, "slow", "のんびり"]])
  cases[`とんとん ダンス: ${song + 1}曲目を ${ms} ミリ秒ごとにたたくと「${words}」で終わる`] = [{}, "menu/#dance", async page => {
    await page.tap(`[data-song="${song}"]`); await page.waitForTimeout(300);
    must(await page.locator("#d-marks .d-m").count() === beats, "拍の数がちがう");
    await drum(page, 8, ms);
    must(await opened(page) === 8 && await page.evaluate(m => document.querySelector("#screen-dance").classList.contains("d-" + m), mood), "速さの表情にならない");
    await page.waitForTimeout(ms);
    await drum(page, beats - 8, ms);
    await until(() => page.isVisible("#d-end p"));
    must((await page.textContent("#d-end p")).includes(words), "終わりの言葉 " + await page.textContent("#d-end p"));
    await page.waitForTimeout(1600); await page.tap("#d-againBtn");
    must(await opened(page) === 0 && !(await page.isVisible("#d-end")), "もういっかいで、はじめからにならない");
    await page.tap("#d-songBtn");
    must(await page.isVisible("#d-songs"), "歌を選ぶ画面に戻れない");
  }];

/* 端末を横にしても縦向きのまま。太鼓も歌のカードも画面に収まり、たたける */
for (const [w, h] of [[844, 390], [320, 568], [390, 664], [820, 1180]])
  cases[`とんとん ダンス: ${w}x${h} でも収まって、たたける`] = [{ viewport: { width: w, height: h } }, "menu/#dance", async page => {
    const out = sel => page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => { const b = e.getBoundingClientRect(); return !b.width || b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1; }).length, sel);
    must(!(await out(".d-song,#d-songs h2,#d-soundBtn")), "歌を選ぶ画面がはみ出す");
    must(await page.evaluate(() => { const b = document.querySelector("#d-world").getBoundingClientRect(); return (b.height > b.width) === !document.documentElement.classList.contains("is-rotated"); }), "縦向きのままでない");
    await page.tap('[data-song="1"]'); await page.waitForTimeout(400);
    must(!(await out("#d-drum,#d-songBtn")), "太鼓がはみ出す");
    for (let i = 0; i < 3; i++) { await page.tap("#d-drum"); await page.waitForTimeout(400); }
    must(await opened(page) === 3, "たたいても進まない " + await opened(page));
  }];

/* ヒントの輪の所をこすって、出てきた物をタップする。遊び方と同じ手順だけで、7つ見つけて次の砂場まで進む */
const sandReady = page => until(async () => await page.locator("#sd-shelf img").count() === 7, 40000);
const found = page => page.locator("#sd-shelf .sd-on").count();
async function dig(page) {
  const before = await found(page), cdp = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  await page.tap("#sd-hint");
  await until(() => page.isVisible("#sd-get"));
  const r = await page.evaluate(() => { const b = document.querySelector("#sd-get").getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width * .35 }; });
  for (let n = 0; n < 14 && await found(page) === before; n++) {
    await send("touchStart", [{ x: r.x - r.w, y: r.y }]);
    for (let i = 0; i < 30; i++) { await send("touchMove", [{ x: r.x - r.w * Math.cos(i * .5), y: r.y + r.w * .6 * Math.sin(i * .37) }]); await page.waitForTimeout(12); }
    await send("touchEnd", []); await page.waitForTimeout(300);
    await page.touchscreen.tap(r.x, r.y);
    /* 取り出せたときは、棚に収まるまで待つ */
    if (await page.evaluate(() => document.querySelector("#sd-say").classList.contains("sd-on"))) await until(async () => await found(page) > before, 6000).catch(() => {});
  }
  must(await found(page) === before + 1, "掘っても取り出せない");
  await page.waitForTimeout(200);
}
cases["すなば たからさがし: 7つ掘り出すと踊り、次の砂場に進む。途中で選択画面に戻っても、続きから遊べる"] = [{}, "menu/#sand", async page => {
  await sandReady(page);
  const name = await page.textContent("#sd-qt");
  await page.waitForTimeout(3000);
  for (let i = 0; i < 7; i++) {
    await dig(page);
    if (i === 2) { await page.tap("#menuHold"); await page.waitForTimeout(300); await pick(page, "Sand"); await page.tap("#menuSandBtn"); await page.waitForTimeout(500); must(await found(page) === 3, "続きになっていない"); }
  }
  must((await page.textContent("#sd-qt")).includes("ぜんぶ"), "終わりにならない");
  await until(() => page.isVisible("#sd-next")); await page.tap("#sd-next"); await page.waitForTimeout(300);
  must(await found(page) === 0 && await page.textContent("#sd-qt") !== name, "次の砂場にならない");
}];
for (const [w, h] of [[844, 390], [320, 568], [390, 664], [820, 1180]])
  cases[`すなば たからさがし: ${w}x${h} でも収まって、掘れる`] = [{ viewport: { width: w, height: h } }, "menu/#sand", async page => {
    await sandReady(page);
    await page.evaluate(() => { document.querySelector("#sd-qt").textContent = "きょうりゅうの すなば"; }); /* いちばん長い名前 */
    const bad = await page.evaluate(() => { const box = s => document.querySelector(s).getBoundingClientRect(), all = ["#menuHold", "#sd-quest", "#sd-hint", "#sd-snd", "#sd-shelf"].map(box);
      return all.some(b => !b.width || b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1) ||
        all.some((a, i) => all.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)); });
    must(!bad, "はみ出すか、重なっている");
    await page.waitForTimeout(3000); await dig(page);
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

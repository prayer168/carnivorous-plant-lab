import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    offline: true,
    deviceScaleFactor: 0.7,
    viewport: { width: 1440, height: 950 },
  });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(pathToFileURL("dist/publicsite/index.html").href + "#m04");
  const loc = (x) => p.locator(x);
  const click = (x) => p.getByText(x, { exact: true }).first().click();
  await p.waitForSelector(".specimen");
  assert.equal(await loc(".specimen").count(), 30);
  assert(
    await loc(".specimen img").evaluateAll((els) =>
      els.every((el) => el.naturalWidth > 0),
    ),
  );
  await p.screenshot({ path: "test-atlas.png" });
  await p.getByLabel("搜尋植物").fill("Dionaea");
  assert.equal(await loc(".specimen").count(), 1);
  await p.getByLabel("搜尋植物").fill("");
  for (const j of [0, 1]) await loc(".shelf input").nth(j).check();
  await click("並排比較 2/2");
  await p.waitForSelector("dialog .duo");
  await p.keyboard.press("Escape");
  await loc(".specimen").first().click();
  await loc("dialog section button").last().click();
  await p.waitForSelector(".work");
  await click("全部題目");
  assert.equal(await loc(".activities button").count(), 12);
  for (let i = 0; i < 12; i++) {
    await loc(".activities button").nth(i).click();
    await p.waitForSelector(".guide");
    await click("全部題目");
  }
  await loc(".activities button").first().click();
  await p.getByLabel("條件", { exact: true }).first().fill("A");
  await p.getByLabel("數值", { exact: true }).first().fill("0");
  await p.waitForSelector(".chart svg");
  await click("＋ 新增紀錄");
  await p.getByLabel("條件", { exact: true }).last().fill("B");
  await p.getByLabel("缺測原因", { exact: true }).last().fill("未測");
  await p.waitForSelector("text=缺測 1 筆");
  for (const width of [375, 768, 1440]) {
    await p.setViewportSize({ width, height: 940 });
    await p.waitForFunction(
      () => document.documentElement.scrollWidth <= innerWidth,
    );
  }
  await p.evaluate(() => scrollTo(0, 0));
  await p.screenshot({ path: "test-sheet.png" });
  const dl = p.waitForEvent("download");
  await click("儲存本題");
  const file = await (await dl).path();
  p.once("dialog", (d) => d.accept());
  await click("重設");
  p.once("dialog", (d) => d.accept());
  await loc(".import input").setInputFiles(file);
  await p.waitForSelector(".chart svg");
  await p.waitForSelector("text=缺測 1 筆");
  assert.deepEqual(errors, []);
  await p.goto(pathToFileURL("dist/publicsite/index.html").href + "#m10");
  await p.waitForSelector(".lessonCard");
  assert.equal(await loc(".lessonCard").count(), 12);
  await p.screenshot({ path: "test-resources.png" });
  await p.getByLabel("搜尋教材").fill("E10");
  assert.equal(await loc(".lessonCard").count(), 1);
  const saved = p.waitForEvent("download");
  await click("下載活動單");
  assert.match((await saved).suggestedFilename(), /^E10/);
  await click("開啟學習單");
  await p.waitForSelector('.guide:has-text("滑落角")');
  await p.goto(pathToFileURL("dist/publicsite/index.html").href + "#m11");
  await p.waitForSelector(".challenge");
  for (const [i, j] of [1, 0, 2].entries())
    await loc(".challenge").nth(i).locator("button").nth(j).click();
  await p.waitForSelector("text=答對 3 / 3 題");
  await click("重新挑戰");
  await p.waitForSelector("text=答對 0 / 3 題");
  assert.deepEqual(errors, []);
  console.log("Public materials OK");
} finally {
  await browser.close();
}

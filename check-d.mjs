import { chromium } from "playwright";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const teacher = !!process.env.TEST_TEACHER;
const path = pathToFileURL(
  "dist/" + (teacher ? "teacher" : "publicsite") + "/index.html",
).href;
async function run(fallback) {
  const browser = await chromium.launch({
    channel: "chrome",
    args: fallback ? ["--disable-webgl"] : ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({
      offline: true,
      viewport: { width: 1440, height: 970 },
      deviceScaleFactor: 0.75,
    });
    p.setDefaultTimeout(7000);
    const errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 125));
    });
    await p.goto(path + "#m05");
    const l = (x) => p.locator(x);
    const click = (x) =>
      p.getByRole("button", { name: x, exact: true }).click();
    if (fallback) {
      await p.waitForSelector(".alternative");
      await click("播放");
      await p.waitForSelector(".alternative p.current:nth-child(3)");
      console.log("fallback OK");
      return;
    }
    const ready = () => p.waitForSelector("[data-ready=true]");
    for (let i = 0; i < 6; i++) {
      await l(".items button").nth(i).click();
      await ready();
      if (i === 0) await p.screenshot({ path: "test-3d.png" });
      await l(".viewport").screenshot({ path: "test-g" + i + ".png" });
      await l(".viewport").press("ArrowRight");
      await l(".viewport").press("+");
      await click("剖面");
      await l(".transport input").press("End");
      await p.waitForSelector("text=100%");
      await l(".viewport").screenshot({ path: "test-cut" + i + ".png" });
      await click("標籤");
      assert.equal(await l(".pin:visible").count(), 0);
      await click("重設");
      console.log("GLB", i + 1);
    }
    await click("文字模式");
    await p.waitForSelector(".alternative");
    await click("返回 3D");
    await ready();
    await click("互動模擬");
    for (let j = 0; j < 8; j++) {
      await l(".items button").nth(j).click();
      const field = l(".experiment label").first().locator("select,input");
      const before = await l(".results").innerText();
      if ([0, 2, 7].includes(j)) await field.press("End");
      else await field.selectOption(j === 6 ? "0" : "1");
      assert.notEqual(
        await l(".results").innerText(),
        before,
        "simulation " + j,
      );
      await click("記錄本次結果");
      assert.equal(await l(".history div").count(), [4, 7].includes(j) ? 3 : 1);
      if (j === 7) await p.screenshot({ path: "test-sim.png" });
    }
    const download = p.waitForEvent("download");
    await click("下載模擬 CSV");
    assert((await download).suggestedFilename().endsWith(".csv"));
    if (teacher) {
      await click("帶入模擬學習單 →");
      await p.waitForSelector(".work");
      assert.equal(await l(".record").count(), 3);
      assert.equal(await l(".chart").count(), 3);
      assert.equal(
        await l("select:disabled").first().inputValue(),
        "模型或模擬",
      );
      await click("全部題目");
      await l(".activities button").nth(10).click();
      assert.equal(await l(".record").count(), 1);
      await p.goto(path + "#m04");
      await l(".specimen").first().click();
      await click("3D 類群示意");
      await ready();
    }
    await p.setViewportSize({ width: 375, height: 860 });
    await p.goto(path + "#m05");
    await l(".modes button").first().click();
    await ready();
    await p.screenshot({ path: "test-mobileD.png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
    console.log("Stage D OK");
  } finally {
    await browser.close();
  }
}
await run(false);
await run(true);

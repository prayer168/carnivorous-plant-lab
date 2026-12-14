import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const kind of process.env.TEST_TEACHER
    ? ["publicsite", "teacher"]
    : ["publicsite"]) {
    const file = "dist/" + kind + "/index.html";
    const pub = kind === "publicsite";
    if (pub)
      for (const x of [
        "private_pending",
        "下載私人備份",
        "私人證據庫",
        "genus_level_provisional",
        "docs.google",
        "簽到原件",
        "期中報告",
        "教師草稿",
        "原計畫附件與核定函",
      ])
        assert(!fs.readFileSync(file, "utf8").includes(x), x);
    const page = await browser.newPage({
      offline: true,
      deviceScaleFactor: 0.65,
    });
    page.setDefaultTimeout(3000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(pathToFileURL(file).href);
    for (const width of [1440, 768, 375]) {
      await page.setViewportSize({ width, height: 960 });
      for (let i = 1; i <= 12; i++) {
        const hash = "#m" + String(i).padStart(2, "0");
        await page.evaluate(
          (h) => (location.hash = h),
          width === 768 ? hash.replace("#", "#/") : hash,
        );
        await page.waitForSelector('nav a[aria-current][href="' + hash + '"]', {
          state: "attached",
        });
        if (i === 1 && !pub)
          await page.screenshot({ path: "test-" + width + ".png" });
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          kind + width + hash,
        );
      }
    }
    await page.setViewportSize({ width: 1440, height: 920 });
    const nav = (n) =>
      page
        .locator("nav a")
        .nth(n - 1)
        .click();
    await nav(2);
    await page.getByRole("button", { name: "投影", exact: true }).click();
    await page.keyboard.press("ArrowRight");
    await page.waitForSelector('article:has-text("研究方法")');
    await page.keyboard.press("Escape");
    await page.pdf({ path: "test-" + kind + ".pdf", preferCSSPageSize: true });
    if (!pub) {
      await nav(12);
      const form = page.locator("form:visible");
      for (const name of ["claim", "source_uri", "locator", "kind"])
        await form.locator("[name=" + name + "]").fill("test");
      await form.locator("[name=review_status]").selectOption("verified");
      await form.locator("button").click();
      await page.waitForSelector("text=編輯與核對");
      await nav(2);
      await page.locator("summary:visible").click();
      await page.getByLabel("實到人次").fill("8");
      await page.getByLabel("實際開課應到人次").fill("0");
      await page.waitForSelector("text=分母為零");
      await page.getByLabel("實際開課應到人次").fill("10");
      console.log(await page.locator("tbody:visible").innerText());
      await page.waitForSelector("text=80.0%（8 / 10）");
      await nav(12);
      const download = page.waitForEvent("download");
      await page.getByRole("button", { name: "下載私人備份" }).click();
      const path = await (await download).path();
      await page.reload();
      page.once("dialog", (dialog) => dialog.accept());
      await page.locator('input[accept=".json"]').setInputFiles(path);
      await page.waitForSelector("text=編輯與核對");
      await nav(2);
      await page.waitForSelector("text=80.0%（8 / 10）");
      await nav(3);
      await page.waitForSelector("input[aria-label=搜尋場次]");
      assert.equal(await page.locator("details:visible").count(), 8);
    }
    assert.deepEqual(errors, []);
    console.log(kind, "OK");
  }
} finally {
  await browser.close();
}

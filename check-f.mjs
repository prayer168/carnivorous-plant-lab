import assert from "node:assert/strict";
import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { normalize, checked } from "./sensor.ts";
const row = {
  zone_id: "Z01",
  device_id: "a",
  observed_at: "2024-02-29T00:00:00+08:00",
  metric: "temperature",
  unit: "C",
  value: "0",
  source: "manual",
};
assert.equal(normalize(row).value, 0);
assert.equal(normalize(row).observed_at, "2024-02-28T16:00:00.000Z");
let failures = [];
for (const patch of [
  { observed_at: "2025-02-29T00:00:00Z" },
  { observed_at: "2025-01-01T24:00:00Z" },
  { value: "0x12" },
  { value: [2] },
  { quality_flag: "missing" },
  { missing_reason: "gap" },
]) {
  try {
    normalize({ ...row, ...patch });
    failures.push(patch);
  } catch {}
}
assert.equal(normalize({ ...row, value: "" }).quality_flag, "missing");
assert.equal(
  normalize({ ...row, metric: "humidity", unit: "%", value: 101 }).quality_flag,
  "out_of_range",
);
if (checked([row, { ...row, sensor_id: "probe2" }])[1].quality_flag !== "valid")
  failures.push("probe");
console.log("sensor failures", failures);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
let bad = 0,
  total = 0;
try {
  const p = await browser.newPage({ offline: true, deviceScaleFactor: 0.6 });
  await p.goto(
    pathToFileURL(
      "dist/" +
        (process.env.TEST_TEACHER ? "teacher" : "publicsite") +
        "/index.html",
    ).href + "#m05",
  );
  for (const [width, height] of [
    [375, 812],
    [768, 1024],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height });
    for (let i = 0; i < 6; i++) {
      await p.locator(".items button").nth(i).click();
      await p.waitForSelector("[data-ready=true]");
      for (const key of [
        "Home",
        "ArrowRight",
        "+",
        "+",
        "+",
        "ArrowUp",
        "ArrowLeft",
        "-",
      ]) {
        await p.locator(".viewport").press(key);
        const problem = await p.locator(".viewport").evaluate((el) => {
          const b = el.getBoundingClientRect(),
            boxes = [...el.querySelectorAll(".stamp,.zoom,.pin")]
              .filter((x) => x.checkVisibility({ visibilityProperty: true }))
              .map((x) => x.getBoundingClientRect());
          return boxes.some(
            (r, i) =>
              r.left < b.left ||
              r.top < b.top ||
              r.bottom > b.bottom ||
              r.right > b.right ||
              boxes
                .slice(i + 1)
                .some(
                  (s) =>
                    s.left < r.right &&
                    s.right > r.left &&
                    s.bottom > r.top &&
                    s.top < r.bottom,
                ),
          );
        });
        total++;
        if (problem) bad++;
      }
    }
  }
} finally {
  await browser.close();
}
console.log({ bad, total });
assert.equal(bad + failures.length, 0);

import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const key = randomUUID(),
  device = randomUUID(),
  url = "http://127.0.0.1:18765",
  teacher = !!process.env.TEST_TEACHER;
const service = spawn("python", ["station.py"], {
  env: {
    ...process.env,
    STATION_DB: join(tmpdir(), randomUUID() + "-test.sqlite"),
    STATION_KEY: key,
    STATION_DEVICE: device,
    STATION_PORT: "18765",
  },
});
service.stderr.pipe(process.stderr);
const api = async (path, data, token = key, status = 200) => {
  const r = await fetch(url + path, {
    method: data ? "POST" : "GET",
    headers: { Authorization: "Bearer " + token },
    body: data ? JSON.stringify(data) : undefined,
  });
  assert.equal(r.status, status, path);
  return r.json();
};
await once(service.stdout, "data");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const read = "/api/v1/readings",
    write = "/api/v1/ingest/readings";
  assert.equal((await api("/api/v1/zones")).zones.length, 9);
  await api(read, null, device, 401);
  const data = {
    zone_id: "Z01",
    device_id: "TEST",
    observed_at: "2026-01-01T03:00:00+08:00",
    metric: "temperature",
    unit: "C",
    value: 0,
    source: "measured",
    calibration_ref: "test",
  };
  await api(write, data, device, 422);
  await api("/bind", { ...data, installed_at: "2025-12-31T00:00:00Z" });
  const readings = Object.entries({
    temperature: "C",
    humidity: "%",
    light: "lux",
    ph: "pH",
    co2: "ppm",
  }).map(([metric, unit]) => ({ ...data, metric, unit }));
  assert.equal((await api(write, { readings }, device)).inserted, 5);
  assert.equal((await api(write, { readings }, device)).duplicates, 5);
  await api(write, { ...data, value: 10 }, device, 422);
  await api(write, { ...data, observed_at: "bad" }, device, 422);
  await api(
    write,
    {
      ...data,
      observed_at: "2026-01-01T01:00:00Z",
      value: null,
      missing_reason: "QA",
    },
    device,
  );
  const probe = { ...data, device_id: "probe", source: "manual" };
  for (const invalid of [
    { quality_flag: "missing" },
    { missing_reason: "x" },
    { calibration_ref: " " },
    { observed_at: "2025-02-29T12:00:00Z" },
    { observed_at: "2026-01-01T00:00:00+08:60" },
  ])
    await api(
      write,
      { readings: [probe, { ...probe, sensor_id: "b", ...invalid }] },
      device,
      422,
    );
  const r = (await api(read)).readings;
  assert.equal(r.length, 6);
  assert.equal(r[0].quality_flag, "missing");
  assert.equal(r.find((x) => x.metric === "ph").quality_flag, "uncalibrated");
  assert.equal(
    (await api(read + "?from=2026-01-01T00:00:00Z")).readings.length,
    1,
  );
  await api("/bind", {
    ...data,
    device_id: "TEST2",
    installed_at: "2026-01-02T00:00:00Z",
  });
  await api(
    write,
    { ...data, observed_at: "2026-01-03T00:00:00Z" },
    device,
    422,
  );
  assert.equal((await api("/v1/modules")).modules.length, 9);
  const compat = {
    module_id: "A09",
    sensor_id: "t",
    timestamp: data.observed_at,
    metric: "temperature",
    value: 0,
    unit: "C",
    origin: "simulated",
    quality: "valid",
  };
  await api("/v1/readings", compat, device, 401);
  for (const sensor_id of ["t", "t2"])
    assert.equal(
      (await api("/v1/readings", { ...compat, sensor_id, device_id: "board" }))
        .inserted,
      1,
    );
  const paired = (await api("/v1/readings?module_id=A09")).readings;
  assert.equal(paired.length, 2);
  assert(paired.every((r) => r.value === 0 && r.origin === "simulated"));
  const p = await browser.newPage({
    viewport: { width: 1440, height: 1090 },
    deviceScaleFactor: 0.72,
  });
  p.setDefaultTimeout(4500);
  let errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  const l = (x) => p.locator(x);
  const click = (x) => p.getByRole("button", { name: x, exact: true }).click();
  await p.goto(
    (teacher ? url + "/" : pathToFileURL("dist/publicsite/index.html").href) +
      "#m08",
  );
  await click("載入模擬");
  await p.waitForSelector(".station [role=img] svg");
  await p.screenshot({ path: "test-E.png" });
  await click("選取 M05");
  await click("單格剖面");
  await p.screenshot({ path: "test-Ecut.png" });
  for (const v of ["側面", "俯視", "正面"]) await click(v);
  for (const width of [375, 768, 1440]) {
    await p.setViewportSize({ width, height: 950 });
    await p.waitForFunction(
      () => document.documentElement.scrollWidth <= innerWidth,
    );
  }
  await click("回放");
  await click("暫停");
  const entry = l(".station textarea");
  for (let i = 0; i < 3; i++) await entry.nth(i).fill("QA");
  await p.getByRole("button", { name: /鎖定初答/ }).click();
  assert(await entry.first().evaluate((x) => x.readOnly));
  const dl = p.waitForEvent("download");
  await click("下載 CSV");
  const file = await (await dl).path();
  await click("清空讀值");
  await l(".upload input").setInputFiles(file);
  await p.waitForSelector("text=CSV 檔案");
  if (teacher) {
    await l(".station details summary").first().click();
    await p.getByLabel("教師金鑰", { exact: true }).fill(key);
    await click("讀取本機");
    await p.waitForSelector("text=API 已回應");
    await click("追加本機版本");
    await p.waitForSelector("text=已追加版本");
    assert.equal((await api("/notebook")).length, 1);
  }
  await p.goto(
    (teacher ? url + "/" : pathToFileURL("dist/publicsite/index.html").href) +
      "#m05",
  );
  await click("互動模擬");
  for (let i = 0; i < 8; i++) {
    await l(".items button").nth(i).click();
    await l(".experiment").screenshot({ path: "test-V" + i + ".png" });
  }
  assert.deepEqual(errors, []);
  console.log(
    "E API, SQLite, 5 metrics, binding history, offline, CSV, replay, notes, layouts OK",
  );
} finally {
  service.kill();
  await browser.close();
}

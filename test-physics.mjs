import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import { writeFileSync, mkdirSync } from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { AnimationMixer } from "three";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const log = [];
mkdirSync("qa-output", { recursive: true });
for (let i = 1; i <= 6; i++) {
  const buf = readFileSync("glb/G0" + i + ".glb");
  const glb = await new GLTFLoader().parseAsync(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    "",
  );
  const mixer = new AnimationMixer(glb.scene);
  mixer.clipAction(glb.animations[0]).play();
  const points = [];
  for (let k = 0; k <= 100; k++) {
    const t = Math.min(k / 100, 0.99999);
    mixer.setTime(t);
    glb.scene.updateMatrixWorld();
    const p = glb.scene.getObjectByName("probe").position;
    assert(p.toArray().every(Number.isFinite));
    if ([2, 4].includes(i) && t >= 0.36 && t <= 0.85)
      assert(
        Math.abs(p.y - (1.055 - 1.665 * ((t - 0.36) / 0.49) ** 2)) < 0.0006,
      );
    if (i === 5 && p.x >= 0.59 && p.x <= 0.85)
      assert(glb.scene.getObjectByName("door").rotation.z < -0.9);
    points.push([t, ...p.toArray()]);
  }
  log.push({ glb: i, points });
}
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ offline: true });
  p.setDefaultTimeout(5000);
  await p.goto(pathToFileURL("dist/publicsite/index.html").href + "#m05");
  await p.locator(".modes button").nth(1).click();
  for (const [width, height] of [
    [1280, 800],
    [768, 1024],
    [375, 812],
  ]) {
    await p.setViewportSize({ width, height });
    for (let j = 0; j < 8; j++) {
      await p.locator(".items button").nth(j).click();
      const field = p.locator(
        ".experiment label input,.experiment label select",
      );
      for (const end of [false, true]) {
        for (let i = 0; i < (await field.count()); i++)
          await field.nth(i).press(end ? "End" : "Home");
        await p.waitForTimeout(60);
        const v = await p.locator(".diagram").evaluate((svg) => {
          const rect = svg.getBoundingClientRect();
          const texts = [...svg.querySelectorAll("text")].map((x) =>
            x.getBoundingClientRect(),
          );
          const overlap = texts.some((r, i) =>
            texts
              .slice(i + 1)
              .some(
                (s) =>
                  Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1 &&
                  Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1,
              ),
          );
          const clip = [
            ...svg.querySelectorAll("text,circle,rect,polyline,path"),
          ]
            .filter((a) => !a.closest("defs"))
            .filter((a) => {
              const r = a.getBoundingClientRect();
              return (
                r.top < rect.top - 1 ||
                r.left < rect.left - 1 ||
                r.bottom > rect.bottom + 1 ||
                r.right > rect.right + 1
              );
            })
            .map((a) => a.outerHTML.slice(0, 50));
          const vectors = [...svg.querySelectorAll("g[marker-end] path")].map(
            (a) => {
              const m = a.getCTM(),
                q = a.getPointAtLength(a.getTotalLength());
              return [m.a * q.x + m.c * q.y, m.b * q.x + m.d * q.y];
            },
          );
          return {
            clip,
            overlap,
            vectors,
            result: document.querySelector(".results").innerText,
          };
        });
        if (j === 1) {
          const [n, f, g] = v.vectors;
          assert(Math.abs(g[0]) < 0.01 && g[1] > 0);
          assert(Math.abs(n[0] * f[0] + n[1] * f[1]) < 0.01);
          if (end)
            assert(
              Math.abs(Math.hypot(...f) / Math.hypot(...n) - 0.24) < 0.001,
            );
        }
        const shot = width + "-V" + j + "-" + Number(end);
        log.push({ shot, ...v });
        if (v.clip.length || v.overlap) console.log(shot, v.clip, v.overlap);
        await p
          .locator(".diagram")
          .screenshot({ path: "qa-output/" + shot + ".png" });
      }
      await p.getByRole("button", { name: "重設參數" }).click();
    }
  }
  await p.locator(".items button").nth(1).click();
  const sweep = [];
  for (const wet of [0, 1]) {
    await p
      .locator(".experiment label select")
      .first()
      .selectOption(String(wet));
    const slider = p.locator(".experiment label input[type=range]").first();
    for (let deg = 0; deg <= 60; deg++) {
      await slider.press(deg ? "ArrowRight" : "Home");
      const state = await p.locator(".diagram").evaluate((svg) => {
        const paths = [...svg.querySelectorAll("g[marker-end] path")];
        return {
          forces: paths.map((a) => {
            const m = a.getCTM(),
              q = a.getPointAtLength(a.getTotalLength());
            return [m.a * q.x + m.c * q.y, m.b * q.x + m.d * q.y];
          }),
          marker: getComputedStyle(paths[1]).markerEnd,
          slip: svg.textContent.includes("動摩擦力"),
        };
      });
      const [n, f, g] = state.forces,
        rad = (deg * Math.PI) / 180,
        mu = wet ? 0.3 : 0.7;
      const sliding = Math.sin(rad) > mu * Math.cos(rad);
      assert.equal(state.slip, sliding);
      if (!deg) assert.equal(state.marker, "none");
      const residual = n.map((v, k) => (v + f[k] + g[k]) / g[1]);
      const acceleration = sliding
        ? Math.sin(rad) - 0.8 * mu * Math.cos(rad)
        : 0;
      assert(Math.abs(residual[0] + acceleration * Math.cos(rad)) < 0.0001);
      assert(Math.abs(residual[1] - acceleration * Math.sin(rad)) < 0.0001);
      sweep.push({ wet, deg, residual, sliding });
    }
  }
  writeFileSync("qa-output/slope.json", JSON.stringify(sweep, null, 2));
  console.log("PASS 122 slope force balances");
  writeFileSync("qa-output/traces.json", JSON.stringify(log, null, 2));
  assert(
    !log.some((x) => x.clip?.length || x.overlap || x.result?.includes("NaN")),
  );
  console.log("PASS 48 SVG boundaries, 606 model samples");
} finally {
  await browser.close();
}

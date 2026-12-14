// Parametric geometry in model units. +Y is up and +Z faces the viewer.
import * as T from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mkdirSync, writeFileSync } from "node:fs";
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};
const { PI: P, sin: S, cos: C, sqrt } = Math,
  vec = (...a) => new T.Vector3(...a),
  tau = 2 * P;
const mat = (color, o = {}) =>
  new T.MeshStandardMaterial({
    color,
    side: T.DoubleSide,
    roughness: 0.54,
    ...o,
  });
const green = mat(0x80b839),
  lime = mat(0xbadb52),
  red = mat(0xb63739),
  gold = mat(0xffb727, { metalness: 0.25 }),
  dew = mat(0xc9fafa, { roughness: 0.08, transparent: true, opacity: 0.78 });
const sphere = new T.SphereGeometry(1, 24, 16);
function put(parent, obj, name = "", xyz = [0, 0, 0]) {
  parent.add(obj);
  obj.name = name;
  obj.position.set(...xyz);
  return obj;
}
function ball(parent, pos, r, m, name = "") {
  let b = put(parent, new T.Mesh(sphere, m), name, pos);
  b.scale.set(...(typeof r === "number" ? [r, r, r] : r));
  return b;
}
function line(parent, pts, r, m) {
  return put(
    parent,
    new T.Mesh(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((a) => vec(...a))),
        9,
        r,
        6,
      ),
      m,
    ),
  );
}
function skin(parent, fn, paint, n = 36, k = 18) {
  const pos = [],
    rgb = [],
    tri = [];
  for (let j = 0; j <= k; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / k,
        a = j * (n + 1) + i;
      pos.push(...fn(u, v));
      rgb.push(...paint(u, v).toArray());
      if (i < n && j < k)
        tri.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  g.setIndex(tri);
  g.computeVertexNormals();
  return put(parent, new T.Mesh(g, mat(0xffffff, { vertexColors: true })));
}
const blend = (a, b, t) =>
  new T.Color(a).lerp(new T.Color(b), Math.min(1, Math.max(t, 0)));
mkdirSync("glb", { recursive: true });
for (let id = 0; id < 6; id++) {
  const root = new T.Group(),
    tracks = [];
  const group = (name, pos, parent = root) =>
    put(parent, new T.Group(), name, pos);
  const pin = (id, pos, parent = root) => group("pin" + id, pos, parent);
  const scale = (a, b, t) => a + (b - a) * t;
  function animate(obj, key, steps) {
    if (
      steps.some((frame) => frame.length !== 4 || !frame.every(Number.isFinite))
    )
      throw Error(obj.name + " " + key + " needs time and xyz");
    const q = key === "rotation";
    const vals = steps.flatMap(([_, ...v]) =>
      q ? new T.Quaternion().setFromEuler(new T.Euler(...v)).toArray() : v,
    );
    tracks.push(
      new (q ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack)(
        obj.name + "." + (q ? "quaternion" : key),
        steps.map((x) => x[0]),
        vals,
      ),
    );
    if (q) obj.rotation.set(...steps[0].slice(1));
    else obj[key].set(...steps[0].slice(1));
  }
  const point = ball(root, [0, 0, 0], 0.105, gold, "probe");
  if (id === 0) {
    const base = group("base", [0, -0.43, 0]);
    line(
      base,
      [
        [-1.95, -1.15, 0],
        [-1.45, -0.3, 0],
        [-1, 0, 0],
        [1.28, 0, 0],
      ],
      0.085,
      green,
    );
    pin(2, [-0.98, 0, 0], base);
    for (const s of [-1, 1]) {
      const leaf = group(s === 1 ? "front" : "back", [0, 0, 0], base);
      const fn = (u, v) => {
        const a = P * u;
        return [
          1.34 * C(a) * (1 + 0.08 * v),
          -0.24 * S(a) * S(v * P) + 0.09 * v * v,
          s * 1.03 * S(a) * v,
        ];
      };
      const blade = skin(
        leaf,
        fn,
        (u, v) =>
          blend(
            0xb52d46,
            0xc3db45,
            Math.pow(v, 5) +
              0.12 * S(45 * u) +
              0.23 * Math.pow(Math.max(0, C(20 * P * u + 1.5 * v)), 12) +
              0.19 * (1 - S(P * u)),
          ),
        56,
        20,
      );
      // Curvature change about the midrib. Keep the boundary fixed for marginal teeth.
      blade.name = "surface" + leaf.name;
      const g = blade.geometry,
        positions = g.attributes.position,
        delta = [];
      for (let k = 0; k < positions.count; k++) {
        const u = (k % 57) / 56,
          v = Math.floor(k / 57) / 20;
        delta.push(0, -0.085 * S(P * u) * S(P * v), 0);
      }
      g.morphTargetsRelative = true;
      g.morphAttributes.position = [new T.Float32BufferAttribute(delta, 3)];
      blade.updateMorphTargets();
      tracks.push(
        new T.NumberKeyframeTrack(
          blade.name + ".morphTargetInfluences",
          [0, 0.49, 0.54, 0.61, 0.68, 1],
          [0, 0, 0.18, 1, 0.72, 0.72],
        ),
      );
      for (let i = 1; i <= 17; i++) {
        let u = (i + (s === 1 ? 0.23 : -0.23)) / 18;
        const [x, y, z] = fn(u, 1),
          dir = vec(C(u * P) * 0.56, 0.47, s * S(u * P)).normalize();
        const spike = put(
          leaf,
          new T.Mesh(new T.ConeGeometry(0.042, 0.51, 7), i % 2 ? green : lime),
        );
        spike.position.copy(vec(x, y, z)).addScaledVector(dir, 0.225);
        spike.quaternion.setFromUnitVectors(vec(0, 1, 0), dir);
      }
      for (const x of [-0.61, 0, 0.61])
        line(
          leaf,
          [
            [x, -0.16, s * 0.36],
            [x, 0.065, s * 0.39],
            [x + 0.045, 0.24, s * 0.41],
          ],
          0.019,
          lime,
        );
      if (s === -1) {
        pin(0, [0.61, 0.24, -0.41], leaf);
        pin(1, fn(0.66, 0.81), leaf);
      }
      animate(leaf, "rotation", [
        [0, -s * 0.48, 0, 0],
        [0.46, -s * 0.48, 0, 0],
        [0.51, -s * 0.53, 0, 0],
        [0.6, -s * 1.31, 0, 0],
        [0.66, -s * 1.47, 0, 0],
        [1, -s * 1.47, 0, 0],
      ]);
    }
    animate(point, "position", [
      [0, 0, 0.94, 0.25],
      [0.4, 0, -0.04, 0],
      [1, 0, -0.04, 0],
    ]);
  }
  if (id === 1 || id === 3) {
    const tube = id === 3,
      top = 0.88;
    const radius = (v) =>
      tube ? 0.23 + 0.49 * v : 0.53 + 0.25 * C(4.8 * v - 0.9);
    function wall(u, v, off = 0) {
      const a = tau * u,
        r = radius(v) + off;
      return [r * C(a), -1.65 + 2.53 * v - 0.14 * S(a) * v ** 4, r * S(a)];
    }
    skin(
      root,
      wall,
      (u, v) =>
        blend(
          tube ? 0x92c34a : 0xb9cf60,
          0x902c35,
          tube
            ? 0.62 * (0.5 + 0.5 * C(107 * u + S(10 * v))) * v + 0.2 * v
            : Math.max(0, S(74 * u + 3 * S(14 * v)) * C(v * 57 + S(u * 15))) *
                0.8 +
                0.22 * v,
        ),
      96,
      52,
    );
    skin(
      root,
      (u, v) => wall(u, v, -0.027),
      (u, v) => blend(0x354f29, 0xd4cf72, v),
      48,
      24,
    );
    ball(root, [0, -1.64, 0], [radius(0), 0.13, radius(0)], green);
    skin(
      root,
      (u, v) => {
        const a = tau * u,
          b = tau * v,
          h = 0.097 + 0.01 * C(84 * a),
          r = radius(1) + h * C(b);
        return [C(a) * r, top - 0.14 * S(a) + h * S(b), S(a) * r];
      },
      (u, v) =>
        blend(
          0x922034,
          0xffb06c,
          0.27 + 0.25 * C(84 * tau * u) + 0.2 * S(tau * v),
        ),
      240,
      12,
    );
    const lid = group("hood", [0, top + 0.13, -radius(1)]);
    skin(
      lid,
      (u, v) => [
        0.68 * C(tau * u) * v,
        (tube ? 0.58 : 0.37) * v * S(tau * u) + 0.14 * (1 - v * v) + 0.42,
        (tube ? 0.43 : -0.55) + 0.65 * S(tau * u) * v,
      ],
      (u, v) => blend(0x759e2c, 0xcadd51, v + 0.12 * C(44 * u)),
    );
    line(
      root,
      [
        [0, 0.8, -radius(1)],
        [0, 1.18, -radius(1) - 0.06],
        [0, 1.45, -radius(1) + (tube ? 0.33 : -0.5)],
      ],
      0.065,
      green,
    );
    for (const u of [0.19, 0.31])
      line(
        root,
        [0, 0.23, 0.5, 0.78, 1].map((v) => wall(u, v, 0.014)),
        0.026,
        lime,
      );
    ball(
      root,
      [0, -0.76, 0],
      [radius(0.35) - 0.035, 0.045, radius(0.35) - 0.035],
      mat(0x5cd1c1),
    );
    if (tube) {
      pin(0, wall(0.55, 0.37));
      pin(1, wall(0.16, 1));
      pin(2, wall(0.42, 0.87, -0.03));
    } else {
      pin(0, [0, 1.54, -1.15]);
      pin(1, wall(0.12, 1));
      pin(2, wall(0.49, 0.73));
      pin(3, [0.23, -0.74, 0]);
    }
    // Fixed release from the inner rim, then constant acceleration to fluid contact.
    const r = radius(1),
      startX = r - 0.17;
    const fall = Array.from({ length: 31 }, (_, k) => {
      const t = k / 30;
      const y = 1.055 - 1.665 * t * t;
      const x = Math.min(
        startX * (1 - t),
        radius(Math.max(0, Math.min(1, (y + 1.65) / 2.53))) - 0.15,
      );
      return [0.36 + 0.49 * t, x, y, 0];
    });
    animate(point, "position", [
      [0, r + 0.24, 1.28, 0.03],
      [0.2, r, 1.09, 0],
      ...fall,
      [0.9, 0, -0.68, 0],
      [0.97, 0, -0.65, 0],
      [1, 0, -0.65, 0],
    ]);
    for (let k = 0; k < 18; k++) {
      const u = k / 18;
      line(
        root,
        [0.06, 0.23, 0.48, 0.72, 0.88, 0.99].map((v) =>
          wall(u + 0.006 * S(5 * v), v, 0.005),
        ),
        tube ? 0.006 : 0.004,
        mat(tube ? 0xa34c43 : 0xb9ac59),
      );
      if (tube)
        for (const v of [0.72, 0.8, 0.88]) {
          const a = wall(u, v, -0.04);
          line(
            root,
            [
              a,
              [a[0] * 0.95, a[1] - 0.04, a[2] * 0.95],
              [a[0] * 0.91, a[1] - 0.1, a[2] * 0.91],
            ],
            0.006,
            lime,
          );
        }
    }
    if (!tube)
      for (const u of [0.19, 0.31]) {
        for (let j = 0; j < 15; j++) {
          const a = wall(u, 0.22 + j * 0.046, 0.025);
          line(
            root,
            [
              a,
              [a[0] * 1.08, a[1] + 0.025, a[2] * 1.09],
              [a[0] * 1.11, a[1] + 0.05, a[2] * 1.12],
            ],
            0.009,
            lime,
          );
        }
      }
  }
  if (id === 2 || id === 5) {
    const low = id === 5;
    const count = low ? 9 : 1;
    for (let j = 0; j < count; j++) {
      const leaf = group("blade" + j, [0, low ? -0.5 : -0.26, 0]);
      if (low) leaf.rotation.y = (tau * j) / count;
      const shape = (u, v) =>
        low
          ? [
              (2 * u - 1) * 0.59 * S(P * v) ** 0.6,
              0.32 * v * v + 0.16 * (2 * u - 1) ** 4 + 0.035 * j,
              1.84 * v,
            ]
          : [1.48 * C(tau * u) * v, 0.28 * v * v, 0.86 * S(tau * u) * v];
      skin(
        leaf,
        shape,
        (u, v) =>
          blend(
            low ? 0x629d39 : 0x94b843,
            low ? 0xdafa7c : 0xcb4941,
            v ** 2 + 0.07 * C(44 * u),
          ),
        40,
        16,
      );
      if (low) {
        line(
          leaf,
          [0.08, 0.3, 0.57, 0.86, 0.95].map((v) => shape(0.5, v)),
          0.012,
          lime,
        );
      }
      if (!low) {
        line(
          root,
          [
            [-2, -0.99, 0],
            [-1.6, -0.2, 0],
            [-1.36, -0.08, 0],
          ],
          0.09,
          green,
        );
        pin(2, shape(0.56, 0.7), leaf);
        animate(leaf, "rotation", [
          [0, 0, 0, 0],
          [0.28, 0, 0, 0],
          [1, 0, 0, 0.48],
        ]);
      } else if (j === 0) {
        pin(0, shape(0.33, 0.83), leaf);
        pin(1, shape(0.72, 0.28), leaf);
      }
      for (let k = 0; k < (low ? 18 : 104); k++) {
        const u = (k * 0.61803399) % 1,
          v = Math.sqrt((k + 1) / (low ? 19 : 104)) * 0.99;
        const xyz = shape(u, v);
        if (low) {
          const tall = k % 3 === 0;
          if (tall)
            line(
              leaf,
              [
                xyz,
                [xyz[0], xyz[1] + 0.035, xyz[2]],
                [xyz[0], xyz[1] + 0.066, xyz[2]],
              ],
              0.009,
              lime,
            );
          ball(
            leaf,
            [xyz[0], xyz[1] + (tall ? 0.07 : 0.012), xyz[2]],
            tall ? 0.022 : 0.016,
            mat(0xdd9524),
          );
          if (tall) ball(leaf, [xyz[0], xyz[1] + 0.09, xyz[2]], 0.027, dew);
          continue;
        }
        const hair = group("hair" + k, xyz, leaf),
          h = 0.17 + 0.56 * v ** 5;
        line(
          hair,
          [
            [0, 0, 0],
            [0, h * 0.54, 0],
            [0, h, 0],
          ],
          0.013,
          red,
        );
        ball(hair, [0, h, 0], 0.042, red);
        ball(hair, [0, h + 0.032, 0], 0.056, dew);
        const angle = 0.14 + 0.64 * v ** 3;
        const distance = Math.hypot(xyz[0], xyz[2] - 0.34);
        const delay = 0.32 + 0.32 * distance;
        const tilt = 1.05 * Math.exp(-distance * distance * 0.85) - 0.18;
        const aim = Math.atan2(xyz[2] - 0.34, xyz[0]);
        animate(hair, "rotation", [
          [0, angle * S(tau * u), 0, -angle * C(tau * u)],
          [delay, angle * S(tau * u), 0, -angle * C(tau * u)],
          [1, -tilt * S(aim), 0, tilt * C(aim)],
        ]);
        if (k === 82) pin(0, [0, h * 0.53, 0], hair);
        if (k === 94) pin(1, [0, h + 0.032, 0], hair);
      }
    }
    animate(point, "position", [
      [0, 0, 0.99, low ? 0.92 : 0.31],
      [0.32, 0, low ? -0.24 : 0.09, low ? 0.92 : 0.34],
      [1, 0, low ? -0.05 : 0.015, low ? 0.87 : 0.34],
    ]);
    if (low)
      animate(root.getObjectByName("blade0"), "rotation", [
        [0, 0, 0, 0],
        [0.42, 0, 0, 0],
        [1, -0.21, 0, 0],
      ]);
  }
  if (id === 4) {
    const sac = ball(
      root,
      [-0.34, 0, 0],
      [1.22, 0.89, 0.69],
      mat(0x86cb50, { transparent: true, opacity: 0.66 }),
      "sac",
    );
    animate(sac, "scale", [
      [0, 1.22, 0.89, 0.54],
      [0.43, 1.22, 0.89, 0.54],
      [0.64, 1.22, 1, 0.88],
      [1, 1.22, 1, 0.88],
    ]);
    line(
      root,
      [
        [-2, 0.87, 0],
        [-1.69, 0.47, 0],
        [-1.25, 0.36, 0],
      ],
      0.072,
      green,
    );
    const rim = put(
      root,
      new T.Mesh(new T.TorusGeometry(0.43, 0.068, 12, 44), lime),
      "rim",
      [0.73, 0.05, 0],
    );
    rim.rotation.y = P / 2;
    const door = group("door", [0.73, 0.48, 0]);
    ball(door, [0, -0.43, 0], [0.046, 0.43, 0.425], green);
    animate(door, "rotation", [
      [0, 0, 0, 0],
      [0.4, 0, 0, 0],
      [0.5, 0, 0, -1.2],
      [0.72, 0, 0, -1.2],
      [0.81, 0, 0, 0],
      [1, 0, 0, 0],
    ]);
    for (const d of [-1, 1])
      for (const t of [-1, 1])
        line(
          root,
          [
            [0.74, 0.25 * d, 0.25 * t],
            [1.06, 0.32 * d, 0.3 * t],
            [1.6, 0.68 * d, 0.55 * t],
          ],
          0.021,
          green,
        );
    for (let j = 0; j < 11; j++) {
      const a = (tau * j) / 11,
        z = 0.24 * S(a),
        y = 0.05 + 0.23 * C(a);
      const water = ball(
        root,
        [1.7, y, z],
        [0.062, 0.019, 0.019],
        mat(0x247aa0),
        "flow" + j,
      );
      animate(water, "position", [
        [0, 1.68, y, z],
        [0.47 + j * 0.004, 1.68, y, z],
        [0.58, 1, y * 0.55, z * 0.72],
        [0.72, -0.32, y, z],
        [1, -0.32, y, z],
      ]);
      animate(water, "scale", [
        [0, 0, 0, 0],
        [0.43, 0, 0, 0],
        [0.51, 0.095, 0.024, 0.024],
        [0.68, 0.07, 0.018, 0.018],
        [0.74, 0, 0, 0],
        [1, 0, 0, 0],
      ]);
    }
    pin(0, [-0.96, 0.6, 0.32]);
    pin(1, [0, -0.44, 0], door);
    pin(2, [-0.14, -0.42, 0]);
    animate(point, "position", [
      [0, 1.75, 0.22, 0],
      [0.49, 1.19, 0.13, 0],
      [0.64, -0.27, 0, 0],
      [1, -0.49, -0.2, 0.14],
    ]);
  }
  root.traverse((n) => {
    if (n.isMesh) {
      const normal = n.geometry.attributes.normal;
      for (let j = 0; j < normal.count; j++) {
        const dir = vec().fromBufferAttribute(normal, j);
        if (dir.lengthSq() < 1e-8) normal.setXYZ(j, 0, 1, 0);
      }
    }
  });
  root.animations = [new T.AnimationClip("mechanism", 1, tracks)];
  const bin = await new GLTFExporter().parseAsync(root, {
    binary: true,
    animations: root.animations,
  });
  writeFileSync("glb/G0" + (id + 1) + ".glb", Buffer.from(bin));
  console.log("G0" + (id + 1), bin.byteLength);
}

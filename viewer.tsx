import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Pause, Play, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { models } from "lab-data";
const assets = import.meta.glob<string>("./glb/*.glb", {
  query: "?url&inline",
  import: "default",
  eager: true,
});
export const types = [
  "雙瓣夾合",
  "漏斗陷落",
  "長柄黏附",
  "筒狀陷落",
  "囊袋吸入",
  "葉面黏附",
];
export const names = types.map((x, i) => models[i]?.name || x);
const steps = [
  [
    "金球靠近兩側葉瓣。",
    "金球停在中央，兩側葉瓣向內轉動。",
    "葉瓣靠攏，邊緣交錯。",
  ],
  [
    "金球移向入口的環形邊緣。",
    "金球越過邊緣向下滑落。",
    "切換剖面，觀察金球停在液面附近的位置。",
  ],
  [
    "金球移向有液滴的表面。",
    "周圍的細柄逐漸向中央彎曲。",
    "觀察細柄方向與葉片角度的變化。",
  ],
  ["金球靠近管口。", "金球沿管腔向下移動。", "從剖面比較管口與底部的寬度。"],
  [
    "囊門關閉，囊體較扁。",
    "囊門向內打開，囊體擴張，金球移入。",
    "囊門回到關閉位置，金球留在囊內。",
  ],
  [
    "金球靠近葉面。",
    "金球停在帶有小液滴的表面。",
    "前方葉片略微抬起，與長柄模型比較。",
  ],
];
const generic = [
  ["觸點", "瓣面", "轉軸"],
  ["上蓋", "環緣", "內側", "液面"],
  ["細柄", "液滴", "底面"],
  ["管身", "管口", "內側"],
  ["囊體", "活動門", "內部"],
  ["表面", "液滴"],
];
const initial = [
  [1.8, 3.9, 4.7],
  [2.7, 2.4, 5.7],
  [1.3, 3.8, 5],
  [2.5, 2.6, 5.8],
  [3.6, 1.6, 5],
  [1, 4.7, 4.8],
];
export function Viewer({ id, go }: { id: number; go: () => void }) {
  const [slow, speed] = useState(false),
    [principle, explain] = useState(false);
  const duration = slow ? 15600 : 5200;
  const box = useRef<HTMLDivElement>(null),
    pins = useRef<(HTMLSpanElement | null)[]>([]);
  const api = useRef<{
    command: (s: string) => void;
    render: () => void;
  } | null>(null);
  const [failed, fail] = useState(false),
    [text, mode] = useState(false),
    [labels, label] = useState(true),
    [clip, cut] = useState(false),
    [time, seek] = useState(0),
    [playing, play] = useState(false);
  const status = useRef({ time, clip });
  status.current = { time, clip };
  const [loaded, ready] = useState(false);
  const names3 = models[id]?.labels || generic[id];
  const code = "G0" + (id + 1),
    url = assets["./glb/" + code + ".glb"];
  const alt = text || failed;
  useEffect(() => {
    if (alt) return;
    const host = box.current!,
      canvas = document.createElement("canvas");
    let disposed = false;
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
    if (!gl) {
      fail(true);
      return;
    }
    const renderer = new T.WebGLRenderer({
      canvas,
      context: gl,
      alpha: true,
      antialias: true,
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    host.prepend(canvas);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(39, 1, 0.08, 70);
    camera.position.fromArray(initial[id]);
    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 13;
    controls.saveState();
    scene.add(new T.HemisphereLight(0xfffbe3, 0xc2ebda, 1.7));
    const key = new T.DirectionalLight(0xfff6de, 2.2);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new T.DirectionalLight(0xffdbaf, 1.7);
    rim.position.set(-4, 3, -3);
    scene.add(rim);
    let mixer: T.AnimationMixer | undefined, root: T.Object3D | undefined;
    const plane = new T.Plane(
      id === 5 || id === 2 ? new T.Vector3(-1, 0, 0) : new T.Vector3(0, 0, -1),
      0.012,
    );
    const pos = new T.Vector3();
    function render() {
      if (disposed) return;
      const { time, clip } = status.current;
      if (mixer) mixer.setTime(time * 0.99999);
      renderer.localClippingEnabled = clip;
      renderer.render(scene, camera);
      const bounds = host.getBoundingClientRect();
      const occupied = Array.from(host.querySelectorAll(".stamp,.zoom"), (e) =>
        e.getBoundingClientRect(),
      );
      pins.current.forEach((p, i) => {
        const pin = root?.getObjectByName("pin" + i);
        if (!p || !pin) return;
        pin.getWorldPosition(pos);
        p.style.visibility = "hidden";
        if (p.hidden || (clip && plane.distanceToPoint(pos) < 0)) return;
        pos.project(camera);
        p.style.left = 50 + 50 * pos.x + "%";
        p.style.top = 50 - 50 * pos.y + "%";
        const r = p.getBoundingClientRect();
        if (
          Math.abs(pos.z) > 1 ||
          r.left < bounds.left + 3 ||
          r.right > bounds.right - 3 ||
          r.top < bounds.top + 3 ||
          r.bottom + 11 > bounds.bottom ||
          occupied.some(
            (s) =>
              r.left < s.right + 4 &&
              r.right > s.left - 4 &&
              r.top < s.bottom + 12 &&
              r.bottom + 12 > s.top,
          )
        )
          return;
        p.style.visibility = "visible";
        occupied.push(r);
      });
    }
    function resize() {
      if (!host.clientWidth || !host.clientHeight) return;
      camera.aspect = host.clientWidth / host.clientHeight;
      camera.fov = camera.aspect < 1 ? 49 : 39;
      camera.updateProjectionMatrix();
      renderer.setSize(host.clientWidth, host.clientHeight);
      render();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    controls.addEventListener("change", render);
    api.current = {
      render,
      command(s) {
        if (s === "reset") controls.reset();
        else if (s === "+" || s === "-")
          camera.position.multiplyScalar(s === "+" ? 0.87 : 1.15);
        else {
          const v = new T.Spherical().setFromVector3(camera.position);
          v.theta += s === "ArrowLeft" ? -0.23 : s === "ArrowRight" ? 0.23 : 0;
          v.phi += s === "ArrowUp" ? -0.18 : s === "ArrowDown" ? 0.18 : 0;
          camera.position.setFromSpherical(v.makeSafe());
        }
        controls.update();
        render();
      },
    };
    function release(obj: T.Object3D) {
      obj.traverse((n) => {
        if (n instanceof T.Mesh) {
          n.geometry.dispose();
          n.material.dispose();
        }
      });
    }
    const lost = () => {
      if (!disposed) fail(true);
    };
    canvas.addEventListener("webglcontextlost", lost);
    resize();
    new GLTFLoader()
      .loadAsync(url)
      .then((g) => {
        if (disposed) {
          release(g.scene);
          return;
        }
        root = g.scene;
        scene.add(root);
        root.traverse((mesh) => {
          if (mesh instanceof T.Mesh && mesh.name !== "probe")
            mesh.material.clippingPlanes = [plane];
        });
        mixer = new T.AnimationMixer(root);
        mixer.clipAction(g.animations[0]).play();
        render();
        ready(true);
      })
      .catch(lost);
    return () => {
      disposed = true;
      api.current = null;
      observer.disconnect();
      controls.dispose();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.remove();
      mixer?.stopAllAction();
      release(scene);
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [id, alt]);
  useEffect(() => api.current?.render(), [time, clip, labels, loaded]);
  useEffect(() => {
    if (!playing) return;
    let frame = 0,
      start = performance.now() - time * duration;
    function tick(now: number) {
      const t = Math.min(1, (now - start) / duration);
      seek(t);
      if (t < 1) frame = requestAnimationFrame(tick);
      else play(false);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration]);
  function reset() {
    play(false);
    seek(0);
    cut(false);
    label(true);
    api.current?.command("reset");
  }
  function toggle() {
    if (time >= 1) seek(0);
    play(!playing);
  }
  const phase = time < 0.36 ? 0 : time < 0.78 ? 1 : 2;
  return (
    <div className="modelgrid">
      <div className="studio">
        <div
          className="viewport"
          ref={box}
          data-ready={loaded && !alt}
          role="group"
          tabIndex={0}
          aria-label="3D 模型，方向鍵旋轉，加減鍵縮放，空白鍵播放"
          onKeyDown={(e) => {
            if (
              e.target === e.currentTarget &&
              [
                "ArrowLeft",
                "ArrowRight",
                "ArrowUp",
                "ArrowDown",
                "+",
                "-",
                "=",
                " ",
              ].includes(e.key)
            ) {
              e.preventDefault();
              if (e.key === " ") toggle();
              else api.current?.command(e.key === "=" ? "+" : e.key);
            }
          }}
        >
          <b className="stamp">
            {code}　/　{alt ? "文字模式" : "3D 示意"}
          </b>
          {alt ? (
            <div className="alternative">
              <h3>{failed ? "裝置無法顯示 3D，改用文字觀察" : "分步觀察"}</h3>
              {steps[id].map((x, i) => (
                <p key={x} className={phase === i ? "current" : ""}>
                  {i + 1}　{x}
                </p>
              ))}
            </div>
          ) : !loaded ? (
            <p>載入模型中…</p>
          ) : null}
          {!alt &&
            names3.map((x, i) => (
              <span
                key={i}
                ref={(el) => {
                  pins.current[i] = el;
                }}
                hidden={!labels || !loaded}
                className="pin"
              >
                {i + 1} {x}
              </span>
            ))}
          {!alt && (
            <div className="zoom">
              {["+", "-", "reset"].map((s, j) => (
                <button
                  key={s}
                  aria-label={["放大", "縮小", "重設視角"][j]}
                  onClick={() => api.current?.command(s)}
                >
                  {[<ZoomIn />, <ZoomOut />, <RotateCcw />][j]}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="transport">
          <button onClick={toggle}>
            {playing ? <Pause /> : <Play />}
            {playing ? "暫停" : time >= 1 ? "重播" : "播放"}
          </button>
          <input
            aria-label="動畫進度"
            type="range"
            min="0"
            max="100"
            value={Math.round(time * 100)}
            onChange={(e) => {
              play(false);
              seek(+e.target.value / 100);
            }}
          />
          <output>{Math.round(time * 100)}%</output>
        </div>
        <div className="switches">
          <button
            disabled={alt}
            aria-pressed={labels}
            onClick={() => label(!labels)}
          >
            標籤
          </button>
          <button
            disabled={alt}
            aria-pressed={clip}
            onClick={() => {
              cut(!clip);
              api.current?.command("reset");
            }}
          >
            剖面
          </button>
          <button onClick={reset}>重設</button>
          <button
            aria-pressed={alt}
            onClick={() => {
              ready(false);
              mode(!alt);
              fail(false);
            }}
          >
            {alt ? "返回 3D" : "文字模式"}
          </button>
        </div>
      </div>
      <section className="readout">
        <div className="switches">
          <button aria-pressed={slow} onClick={() => speed(!slow)}>
            慢動作 ×⅓
          </button>
          <button aria-pressed={principle} onClick={() => explain(!principle)}>
            科學原理
          </button>
        </div>
        {principle && (
          <div className="guide">
            <b>
              {
                [
                  "曲率與翻轉",
                  "重力與接觸",
                  "局部反應",
                  "自由落下",
                  "流體與壓差",
                  "表面黏附",
                ][id]
              }
            </b>
            <p>
              {
                [
                  "葉面形變與轉動同時發生。訊號是觸發條件，播放時間並非生理反應時間。",
                  "金球越過支撐邊界後向下加速。斜面摩擦實驗只解釋滑動條件，沒有解算昆蟲足部附著。",
                  "靠近接觸點的細柄較早偏轉，各處反應並不同步。模型未量測黏力。",
                  "落下距離與釋放後時間的平方成正比。到液面後的停留為示意。",
                  "藍色標記代表流入方向。門打開時囊壁擴張，內外壓差驅動水流，流量未校正。",
                  "短柄頂端顯示液滴。金球停留是黏附假設，沒有用葉片轉動代表吸力。",
                ][id]
              }
            </p>
            <progress max="100" value={time * 100} /> 動作進度{" "}
            {Math.round(time * 100)}%
          </div>
        )}
        <em>觀察任務　/　0{phase + 1}</em>
        <h2>{names[id]}</h2>
        <p>{steps[id][phase]}</p>
        <div>
          {names3.map((x, i) => (
            <b key={i}>
              {i + 1}　{x}
            </b>
          ))}
        </div>
        {models[id] && (
          <p>
            {models[id].tip}{" "}
            <a target="_blank" rel="noreferrer" href={models[id].url}>
              參考資料 ↗
            </a>
          </p>
        )}
        <p>金球代表觀察對象。比例、速度與動作為教學示意。</p>
        <button onClick={go}>試試互動模擬 →</button>
        <details>
          <summary>操作與模型檔</summary>
          拖曳或聚焦模型後用方向鍵旋轉，滾輪或加減鍵縮放。空白鍵播放。剖面會隱藏模型的一側。標籤太靠近邊界或彼此重疊時會暫時隱藏，可旋轉或調整視角查看。
          <p>
            <a href={url} download={code + ".glb"}>
              下載 {code} GLB
            </a>
          </p>
        </details>
      </section>
    </div>
  );
}

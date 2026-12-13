import { useState } from "react";
import { Viewer, names } from "./viewer";
import { models } from "lab-data";
import { Box, FlaskConical } from "lucide-react";
import "./mechanism.css";

export type Trial = { plant: string; index: number; rows?: string[][] };
const lessons = [6, 9, 7, 8, 2, 3, 0, 10];
const titles = [
  "刺激間隔",
  "仿生滑落",
  "葉片角度",
  "構造比較",
  "水質比較",
  "介質保水",
  "光照與葉數",
  "日夜環境",
];
const inputs = [
  "兩次刺激的間隔",
  "模型表面",
  "經過時間",
  "觀察類群",
  "水樣",
  "介質",
  "光照位置",
  "量測時刻",
];
const options = [
  [],
  ["乾燥", "濕潤"],
  [],
  names,
  ["水樣 A", "水樣 B", "水樣 C"],
  ["介質 A", "介質 B", "介質 C"],
  ["遮陰處", "明亮散射光", "較亮處"],
  [],
];
const rules = [
  "假設模型會保留第一次訊號 5 格。第二次訊號在第 5 格或更早抵達，就讓雙瓣閉合。請勿刺激活體。",
  "假設乾、濕表面的靜摩擦係數分別為 0.7、0.3。臨界角取係數的反正切，換算成度數。此處只模擬斜面。",
  "起始角為 0°，每個模型時間格增加 6°，最多到 60°。觀察曲線何時停止上升。",
  "依幾何結構分組。切換類群，比較兩種外型是否可歸在同一組。",
  "三瓶虛擬水樣的電導度依序設為 15、80、220 µS/cm。比較數值大小，不能用來判斷栽培適用性。",
  "初始質量皆為 100 g。每格假定分別減少 1、2、3 g，輸出目前質量減去初始質量。",
  "從相同起點計算，三處分別假設每 4、2、3 週新增一片葉。只計完整週期，觀察亮度和葉數是否一定同方向改變。",
  "用日間正弦曲線示範變化。6 至 18 時的日照因子為 sin(π × (時刻 − 6) ÷ 12)，夜間取零。溫度為 20 加 8 倍因子，濕度為 85 減 25 倍因子，照度為 8000 倍因子。",
];
const defaults = [3, 0, 4, 0, 0, 0, 1, 12];
const max = [12, 1, 14, 5, 2, 2, 2, 23];
const colors = ["#437745", "#b55148", "#ba842b"];
type Output = [string, string, string];
export function simulate(j: number, x: number, t: number) {
  const day = Math.max(0, Math.sin((Math.PI * (x - 6)) / 12));
  const angle = (Math.atan(x ? 0.3 : 0.7) * 180) / Math.PI;
  const rows: Output[][] = [
    [["閉合狀態", x <= 5 ? "1" : "0", "0 或 1"]],
    [["滑落角", angle.toFixed(1), "°"]],
    [["葉片角度", String(Math.min(60, x * 6)), "°"]],
    [["構造分類", ["夾合", "陷落", "黏附", "陷落", "吸入", "黏附"][x], "類別"]],
    [["電導度", String([15, 80, 220][x]), "µS/cm"]],
    [["質量變化", String(-(x + 1) * t), "g"]],
    [["新葉數", String(Math.floor(t / [4, 2, 3][x])), "片"]],
    [
      ["溫度", (20 + 8 * day).toFixed(1), "°C"],
      ["相對濕度", (85 - 25 * day).toFixed(1), "%"],
      ["照度", String(Math.round(8000 * day)), "lx"],
    ],
  ];
  const condition =
    (options[j][x] ?? (j === 7 ? x + ":00" : x + " 格")) +
    (j === 5 ? " · 第 " + t + " 格" : j === 6 ? " · 第 " + t + " 週" : "");
  return { condition, rows: rows[j], day };
}
function Diagram({ j, x, t }: { j: number; x: number; t: number }) {
  const { rows, day } = simulate(j, x, t);
  const value = +rows[0][1],
    ang = j === 0 ? (value ? 83 : 25) : value;
  return (
    <svg viewBox="0 0 400 205" className="diagram" aria-hidden="true">
      {j === 0 && (
        <g transform="translate(200 160)">
          <path d="M0 0 v42" stroke="#557f2a" strokeWidth="14" />
          {[-1, 1].map((s) => (
            <g key={s} transform={"scale(" + s + " 1)"}>
              <g transform={"rotate(" + -ang + ")"}>
                <path d="M0 0 Q65 55 137 0 Q67 -32 0 0" fill="#90b84c" />
                <path d="M10 0 Q75 -16 126 0 Q62 22 10 0" fill="#a54b4c" />
              </g>
            </g>
          ))}
          <circle cy="-55" r="9" fill="#df9b24" />
        </g>
      )}
      {j === 1 && (
        <g transform={"translate(52 184) rotate(" + -ang + ")"}>
          <path stroke="#456b44" strokeWidth="9" d="M0 0H306" />
          <rect x="210" y="-40" width="54" height="36" rx="6" fill="#c96645" />
        </g>
      )}
      {j === 2 && (
        <>
          <path d="M48 180 H359 M48 180 V20" stroke="#52725c" fill="none" />
          <path
            d={
              "M48 180 L" +
              (48 + 21 * Math.min(x, 10)) +
              " " +
              (180 - value * 2.5) +
              " H" +
              (48 + 21 * x)
            }
            stroke="#39744c"
            strokeWidth="5"
            fill="none"
          />
          <circle
            cx={48 + 21 * x}
            cy={180 - value * 2.5}
            r="8"
            fill="#bd5843"
          />
          <text x="58" y="21">
            60°
          </text>
          <text x="320" y="201">
            時間
          </text>
        </>
      )}
      {j === 3 &&
        names.map((n, k) => (
          <g
            key={n}
            transform={
              "translate(" +
              ((k % 3) * 130 + 7) +
              " " +
              (Math.floor(k / 3) * 90 + 12) +
              ")"
            }
          >
            <rect
              width="123"
              height="80"
              rx="14"
              fill={
                x === k
                  ? "#173e32"
                  : simulate(3, k, 0).rows[0][1] === rows[0][1]
                    ? "#c8e1a1"
                    : "white"
              }
            />
            <text
              x="61"
              y="32"
              textAnchor="middle"
              fill={k === x ? "white" : "#173e32"}
            >
              {n}
            </text>
            <text
              x="61"
              y="60"
              textAnchor="middle"
              fill={k === x ? "white" : "#173e32"}
            >
              {simulate(3, k, 0).rows[0][1]}
            </text>
          </g>
        ))}
      {j >= 4 &&
        j <= 6 &&
        options[j].map((item, k) => {
          const v = +simulate(j, k, t).rows[0][1],
            h = j === 4 ? v * 0.63 : j === 5 ? 1.35 * (100 + v) : v * 21;
          return (
            <g
              key={k}
              transform={"translate(" + (k * 126 + 74) + " 165)"}
              opacity={k === x ? 1 : 0.55}
            >
              <rect
                x="-32"
                y={-h}
                height={h}
                width="64"
                rx="5"
                fill={colors[k]}
              />
              <text textAnchor="middle" y={-h - 6}>
                {j === 5 ? 100 + v + " g" : v}
              </text>
              <text y="26" textAnchor="middle">
                {item}
              </text>
            </g>
          );
        })}
      {j === 7 && (
        <>
          <rect
            width="400"
            height="205"
            rx="16"
            fill={"hsl(204,48%," + (18 + day * 59) + "%)"}
          />
          <circle
            cx={x * 14 + 32}
            cy={150 - day * 112}
            r="22"
            fill={day > 0.01 ? "#ffe083" : "#f8fbff"}
          />
          <path
            d="M0 170 Q115 92 212 166 Q310 107 400 161V205H0"
            fill="#52866a"
          />
          <path
            d="M0 195 Q90 143 204 186 Q320 122 400 185V205H0"
            fill="#244c40"
          />
        </>
      )}
    </svg>
  );
}
function Simulator({
  j,
  start,
  model,
  modelIndex,
  history,
  record,
}: {
  history: string[][];
  record: (h: string[][]) => void;
  modelIndex: number;
  j: number;
  start: (trial: Trial) => void;
  model: (n: number) => void;
}) {
  const [x, set] = useState(j === 3 ? modelIndex : defaults[j]),
    [t, tick] = useState(4);
  const { condition, rows } = simulate(j, x, t);

  const collect = () =>
    rows.map(([metric, v, u]) => [
      "",
      "",
      "",
      condition,
      v,
      u,
      "V0" + (j + 1) + " 模型 · " + metric,
      "",
      "",
    ]);
  const list = history.length ? history : collect();
  return (
    <div className="modelgrid">
      <div className="studio experiment">
        <em>V0{j + 1}　/　未校正的教學模型</em>
        <h2>{titles[j]}</h2>
        <Diagram j={j} t={t} x={x} />
        <label>
          {inputs[j]}　<b>{condition}</b>
          {options[j].length ? (
            <select value={x} onChange={(e) => set(+e.target.value)}>
              {options[j].map((n, k) => (
                <option key={n} value={k}>
                  {n}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="range"
              value={x}
              min="0"
              max={max[j]}
              onChange={(e) => set(+e.target.value)}
            />
          )}
        </label>
        {(j === 5 || j === 6) && (
          <label>
            {j === 5 ? "時間格" : "週次"}
            <input
              type="range"
              min="0"
              max="12"
              value={t}
              onChange={(e) => tick(+e.target.value)}
            />
          </label>
        )}
        <div className="results" aria-live="polite">
          {rows.map(([metric, v, u]) => (
            <div key={metric}>
              {metric}
              <strong>
                {j === 0
                  ? v === "1"
                    ? "閉合（1）"
                    : "未閉合（0）"
                  : v + " " + (j === 3 ? "" : u)}
              </strong>
            </div>
          ))}
        </div>
        <div className="bar">
          <button onClick={() => record([...history, ...collect()])}>
            記錄本次結果
          </button>
          <button
            onClick={() => {
              set(defaults[j]);
              tick(4);
            }}
          >
            重設參數
          </button>
          {j < 4 && (
            <button onClick={() => model(j === 3 ? x : j)}>查看模型</button>
          )}
        </div>
      </div>
      <section className="readout">
        <h3>模型規則</h3>
        <p>{rules[j]}</p>
        <h3>比較紀錄 · {history.length} 筆</h3>
        {!history.length && (
          <p>改變一項條件，再記錄結果。離開 3D 模組前請匯出。</p>
        )}
        <div className="history">
          {history.map((r, i) => (
            <div key={i}>
              {r[3]}　{r[4]} {r[5]}
            </div>
          ))}
        </div>
        {history.length > 0 && (
          <button onClick={() => record(history.slice(0, -rows.length))}>
            撤回上次
          </button>
        )}
        <button
          onClick={() => {
            const data = [
              ["資料來源", "條件", "結果", "單位", "模型"],
              ...list.map((r) => ["模型或模擬", r[3], r[4], r[5], r[6]]),
            ];
            const a = document.createElement("a");
            a.href = URL.createObjectURL(
              new Blob(["\uFEFF" + data.map((r) => r.join(",")).join("\r\n")], {
                type: "text/csv",
              }),
            );
            a.download = "V0" + (j + 1) + "-模擬.csv";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          }}
        >
          下載模擬 CSV
        </button>
        {models.length > 0 && (
          <button
            onClick={() =>
              start({ plant: titles[j], index: lessons[j], rows: list })
            }
          >
            帶入模擬學習單 →
          </button>
        )}
        <small>
          離開 3D 模組前請先匯出已記錄的資料。尚未記錄時，使用畫面上的結果。
        </small>
      </section>
    </div>
  );
}
export function Mechanism({
  first,
  start,
}: {
  first: number;
  start: (t: Trial) => void;
}) {
  const [trials, setTrials] = useState<Record<number, string[][]>>({});
  const [id, pick] = useState(first),
    [sim, choose] = useState(-1);
  const model = (n: number) => {
    pick(n);
    choose(-1);
  };
  return (
    <section className="lab3">
      <div className="switches modes">
        <button aria-pressed={sim < 0} onClick={() => model(id)}>
          <Box />
          3D 觀察
        </button>
        <button
          aria-pressed={sim >= 0}
          onClick={() => {
            if (sim < 0) choose(id < 3 ? id : 3);
          }}
        >
          <FlaskConical />
          互動模擬
        </button>
      </div>
      <div className="switches items">
        {(sim < 0 ? names : titles).map((x, k) => (
          <button
            key={x}
            aria-pressed={k === (sim < 0 ? id : sim)}
            onClick={() => (sim < 0 ? model(k) : choose(k))}
          >
            {x}
          </button>
        ))}
      </div>
      {sim < 0 ? (
        <Viewer key={id} id={id} go={() => choose(id < 3 ? id : 3)} />
      ) : (
        <Simulator
          history={trials[sim] || []}
          record={(rows) => setTrials({ ...trials, [sim]: rows })}
          key={sim}
          j={sim}
          modelIndex={id}
          start={start}
          model={model}
        />
      )}
      <p>
        <small>
          教學原型 · 模擬數值皆為假設，不能當作實測或照護建議。
          {models.length
            ? "分類與標示待教師審核。"
            : "公開版僅示範幾何與操作。"}{" "}
          <a
            href="https://www.botgart.uni-bonn.de/en/collections/carnivorous_plants"
            target="_blank"
            rel="noreferrer"
          >
            延伸閱讀 · 波昂大學植物園 ↗
          </a>
        </small>
      </p>
    </section>
  );
}

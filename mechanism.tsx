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
  "兩次有效訊號的間隔",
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
  "碰觸次數與電訊號次數可能不同。假設模型保留第一次有效訊號 5 格，單次碰觸也可能產生兩個訊號。第二次訊號在第 5 格或更早抵達，就讓雙瓣閉合。請勿刺激活體。",
  "假設乾、濕表面的靜摩擦係數分別為 0.7、0.3。臨界角取係數的反正切，換算成度數。圖中箭頭為重力、法向力與摩擦力。超過臨界角時顯示起滑瞬間，動摩擦係數假設為靜摩擦係數的 0.8 倍。",
  "起始角為 0°，每個模型時間格依 60° × (1 − exp(−格數 ÷ 4)) 接近上限。比較相同時間內的角度增量。曲線逐漸接近上限，顯示值會四捨五入。",
  "依幾何結構分組。切換類群，比較兩種外型是否可歸在同一組。",
  "EC 是電導度，TDS 是總溶解固體，pH 反映酸鹼程度。這裡分別給定，不做固定換算。比較數值大小，不能用來判斷栽培適用性。",
  "初始質量皆為 100 g。乾介質 60 g 加水 40 g，無補水或排水。每格假定分別蒸發 1、2、3 g，輸出目前質量減去初始質量。",
  "從相同起點計算，三處分別假設每 4、2、3 週新增一片葉。只計完整週期，觀察亮度和葉數是否一定同方向改變。",
  "用日間正弦曲線示範變化。6 至 18 時的日照因子為 sin(π × (時刻 − 6) ÷ 12)，夜間取零。溫度與相對濕度曲線假設延後 2 小時，再分別以 20 加 8 倍、85 減 25 倍延遲因子計算，照度為 8000 倍因子。",
];
const defaults = [3, 0, 4, 0, 0, 0, 1, 12];
const max = [12, 1, 14, 5, 2, 2, 2, 23];
const colors = ["#437745", "#b55148", "#ba842b"];
type Output = [string, string, string];
export function simulate(j: number, x: number, t: number) {
  const day = Math.max(0, Math.sin((Math.PI * (x - 6)) / 12));
  const delayed = Math.max(0, Math.sin((Math.PI * (x - 8)) / 12));
  const angle = (Math.atan(x ? 0.3 : 0.7) * 180) / Math.PI;
  const rows: Output[][] = [
    [["閉合狀態", x <= 5 ? "1" : "0", "0 或 1"]],
    [["滑落角", angle.toFixed(3), "°"]],
    [["葉片角度", String(+(60 * (1 - Math.exp(-x / 4))).toFixed(1)), "°"]],
    [["構造分類", ["夾合", "陷落", "黏附", "陷落", "吸入", "黏附"][x], "類別"]],
    [
      ["電導度", String([15, 80, 220][x]), "µS/cm"],
      ["TDS", String([9, 54, 121][x]), "mg/L"],
      ["酸鹼度", String([6.3, 7.2, 5.8][x]), "pH"],
    ],
    [["質量變化", String(-(x + 1) * t), "g"]],
    [["新葉數", String(Math.floor(t / [4, 2, 3][x])), "片"]],
    [
      ["溫度", (20 + 8 * delayed).toFixed(1), "°C"],
      ["相對濕度", (85 - 25 * delayed).toFixed(1), "%"],
      ["照度", String(Math.round(8000 * day)), "lx"],
    ],
  ];
  const condition =
    (options[j][x] ?? (j === 7 ? x + ":00" : x + " 格")) +
    (j === 5 ? " · 第 " + t + " 格" : j === 6 ? " · 第 " + t + " 週" : "");
  return { condition, rows: rows[j], day };
}
function Diagram({
  j,
  x,
  t,
  signals,
  slope,
}: {
  slope: number;
  signals: number;
  j: number;
  x: number;
  t: number;
}) {
  const { rows, day } = simulate(j, x, t);
  const value = +rows[0][1],
    ang =
      j === 0 ? (value && signals === 2 ? 83 : 25) : j === 1 ? slope : value;
  const theta = (ang * Math.PI) / 180,
    mu = x ? 0.3 : 0.7,
    slip = Math.tan(theta) > mu;
  const friction = slip ? mu * 0.8 * Math.cos(theta) : Math.sin(theta);
  return (
    <svg viewBox="0 0 400 205" className="diagram" aria-hidden="true">
      {j === 0 && (
        <g transform="translate(200 160)">
          <path d="M-176 23H176" stroke="#54705f" />
          {(signals === 1 ? [0] : [0, x]).map((u, k) => (
            <path
              key={k}
              d={"M" + (-163 + u * 26) + " 23l5 -20 5 20"}
              fill="none"
              stroke="#af4634"
              strokeWidth="3"
            />
          ))}
          <text x="-179" y="-131">
            訊號間隔 {x} 格
          </text>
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
        <g>
          <defs>
            <marker
              id="arr"
              orient="auto"
              markerWidth="5"
              markerHeight="5"
              refX="4"
              refY="2"
            >
              <path d="M0 0L4 2L0 4Z" fill="#8a3435" />
            </marker>
          </defs>
          <path d="M38 150H375" stroke="#658576" strokeDasharray="4 4" />
          <text x="222" y="62">
            臨界角 {value}°
          </text>
          <text x="278" y="32">
            μₛ = {x ? 0.3 : 0.7}
          </text>
          <g transform={"translate(38 150) rotate(" + -ang + ")"}>
            <rect width="160" height="9" fill="#567349" />
            <rect
              x="54"
              y="-32"
              width="52"
              height="32"
              rx="4"
              fill="#dc9950"
              stroke="#ac6141"
            />
            <g
              transform="translate(80 -16)"
              stroke="#8a3435"
              strokeWidth="2.7"
              markerEnd="url(#arr)"
            >
              <path d={"M0 0v" + -44 * Math.cos((ang * Math.PI) / 180)} />
              <path
                style={{ markerEnd: friction === 0 ? "none" : undefined }}
                d={"M0 0h" + 44 * friction}
              />
              <path transform={"rotate(" + ang + ")"} d="M0 0v44" />
            </g>
          </g>
          <text x="227" y="104">
            垂直斜面 · 支持力
          </text>
          <text x="227" y="134">
            沿斜面 · {slip ? "動" : "靜"}摩擦力
          </text>
          <text x="227" y="164">
            鉛直向下 · 重力
          </text>
        </g>
      )}
      {j === 2 && (
        <g>
          <path d="M25 170H376" stroke="#9eafa0" strokeDasharray="5 4" />
          <g transform={"translate(45 170) rotate(" + -value + ")"}>
            <path d="M0 0Q92 -27 157 0Q108 17 0 0" fill="#85b651" />
            {Array.from({ length: 11 }, (_, k) => (
              <g key={k} transform={"translate(" + (28 + k * 11) + " -6)"}>
                <path d="M0 0 Q-2 -15 4 -23" stroke="#9c424e" fill="none" />
                <circle cx="4" cy="-23" r="4" fill="#db5532" />
              </g>
            ))}
          </g>
          <text x="214" y="28">
            葉片角度 {value}°
          </text>
          <polyline
            points={Array.from(
              { length: x + 1 },
              (_, k) =>
                222 +
                10 * k +
                "," +
                (162 - 1.8 * +simulate(2, k, t).rows[0][1]),
            ).join(" ")}
            stroke="#307047"
            strokeWidth="3"
            fill="none"
          />
          <path d="M222 46V162H370" fill="none" stroke="#73877a" />
          <text x="301" y="192">
            時間格
          </text>
        </g>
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
      {j === 4 &&
        options[4].map((v, k) => (
          <g key={k} transform={"translate(" + (72 + 128 * k) + " 63)"}>
            <path
              d="M-37 0L-31 94H31L37 0"
              fill="#d5edf3"
              stroke="#4d7b81"
              strokeWidth="3"
            />
            <path d="M-33 31H33L29 91H-29Z" fill="#88c9da" />
            {Array.from({ length: 4 }, (_, m) => (
              <path
                key={m}
                d={"M-30 " + (12 + m * 19) + " h12"}
                stroke="#315868"
              />
            ))}
            {x === k && (
              <g>
                <path d="M0 -22V58" stroke="#41535a" strokeWidth="11" />
                <rect
                  x="-40"
                  y="-55"
                  width="80"
                  height="38"
                  rx="7"
                  fill="#16392c"
                />
                <text fill="white" y="-30" textAnchor="middle">
                  {value}
                </text>
              </g>
            )}
            <text y="122" textAnchor="middle">
              {v}
            </text>
          </g>
        ))}
      {j >= 5 &&
        j <= 6 &&
        options[j].map((item, k) => {
          const v = +simulate(j, k, t).rows[0][1],
            h = j === 5 ? 1.35 * (100 + v) : v * 10;
          return (
            <g
              key={k}
              transform={"translate(" + (k * 126 + 74) + " 165)"}
              opacity={k === x ? 1 : 0.86}
            >
              {j === 6 ? (
                <g>
                  <path d="M-28 -29H28L21 0H-21Z" fill="#a75e42" />
                  <path d={"M0 -26v" + -h} stroke="#367642" strokeWidth="4" />
                  {Array.from({ length: v }, (_, i) => (
                    <path
                      key={i}
                      transform={
                        "translate(0 " +
                        (-28 - i * 10) +
                        ") scale(" +
                        (i % 2 ? 1 : -1) +
                        " 1)"
                      }
                      d="M0 0Q14 -19 37 -14Q29 2 0 0"
                      fill={i % 2 ? "#4f863a" : "#8aaf50"}
                    />
                  ))}
                </g>
              ) : (
                <g>
                  <rect
                    x="-32"
                    y="-135"
                    width="64"
                    height="135"
                    fill="#d4e1e2"
                  />
                  <rect
                    x="-32"
                    y={-h}
                    height={h}
                    width="64"
                    rx="5"
                    fill="#8bc2d0"
                  />
                  <rect
                    x="-32"
                    y="-81"
                    width="64"
                    height="81"
                    fill={colors[k]}
                  />
                </g>
              )}
              <text textAnchor="middle" y={j === 6 ? -h - 37 : -h - 6}>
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
          <text x="18" y="26" fill={day > 0.6 ? "#12392b" : "white"}>
            {x}:00　{rows[0][1]} °C
          </text>
          <circle
            cx={x * 14 + 32}
            cy={150 - day * 100}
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
  const [signals, signal] = useState(2),
    [slope, tilt] = useState(20),
    [rep, individual] = useState(0);
  let { condition, rows } = simulate(j, x, t);
  if (j === 0) {
    condition = signals === 1 ? "僅一個訊號" : condition + " · 兩個訊號";
    if (signals === 1) rows[0][1] = "0";
  }
  if (j === 1)
    condition +=
      " · " +
      slope +
      "° · " +
      (Math.tan((slope * Math.PI) / 180) > (x ? 0.3 : 0.7) ? "起滑" : "靜止");
  if (j === 6) {
    condition += " · 個體 " + (rep + 1);
    rows[0][1] = String(Math.floor(Math.max(0, t - rep) / [4, 2, 3][x]));
  }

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
        <Diagram
          j={j}
          t={j === 6 ? Math.max(0, t - rep) : t}
          x={x}
          signals={signals}
          slope={slope}
        />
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
        {j === 0 && (
          <label>
            有效訊號數
            <select value={signals} onChange={(e) => signal(+e.target.value)}>
              <option value="1">一次</option>
              <option value="2">兩次</option>
            </select>
          </label>
        )}
        {j === 1 && (
          <label>
            試驗角度 {slope}° ·{" "}
            {Math.tan((slope * Math.PI) / 180) > (x ? 0.3 : 0.7)
              ? "超過靜摩擦上限"
              : "可維持靜止"}
            <input
              type="range"
              min="0"
              max="60"
              value={slope}
              onChange={(e) => tilt(+e.target.value)}
            />
          </label>
        )}
        {j === 6 && (
          <label>
            個體起始延遲（假設）
            <select value={rep} onChange={(e) => individual(+e.target.value)}>
              {[0, 1, 2].map((r) => (
                <option key={r} value={r}>
                  個體 {r + 1} · {r} 週
                </option>
              ))}
            </select>
          </label>
        )}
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
              signal(2);
              tilt(20);
              individual(0);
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

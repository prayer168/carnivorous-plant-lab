import { useState } from "react";
import { lessons, models } from "lab-data";
import { download } from "./sensor";
import "./learning.css";

export const journey = [
  [
    "從一片葉子開始",
    "在圖鑑選兩株植物，找一個相同點和一個差異。哪些構造在照片裡看不到？",
    4,
  ],
  [
    "研究方法",
    "選定要改變的條件、要量的結果和要保持相同的條件。先寫下預測，再開始操作。",
    7,
  ],
  [
    "觀察動作",
    "旋轉模型找到入口，慢放並暫停。畫下金球的位置和植物構造的變化。",
    5,
  ],
  [
    "用模型測試預測",
    "在斜面模擬中固定表面，逐步增加角度，記錄第一次起滑的角度。換另一種表面再比較。",
    5,
  ],
  [
    "讀懂時間序列",
    "載入標示為模擬的範例，找到缺測的時間點。缺少讀值時，可以把數字填成零嗎？",
    8,
  ],
  [
    "提出有證據的解釋",
    "引用兩筆含單位的紀錄支持你的主張，並提出一個也可能造成差異的原因。",
    9,
  ],
  ["檢查推論", "完成三道判讀題。和同學交換解釋，找出仍需補充的觀察。", 11],
] as const;
const tasks = lessons.map((s) => s.trim().split("\n"));
const checks = [
  [
    "探頭在上午 11 時斷線，這一格要怎麼記？",
    ["填 0 °C", "留空並寫下斷線", "沿用上午 10 時的數字"],
    1,
    "零度是一次量測結果。斷線時缺少證據，保留空值才能讓人看出資料缺口。",
  ],
  [
    "同一盆植物連續量了三次，能算幾盆獨立的植物樣本？",
    ["一盆", "三盆", "看三次讀值是否相同"],
    0,
    "重複讀值能幫助檢查量測的一致性，植物樣本仍然只有一盆。",
  ],
  [
    "在設定好的濕面模型中，17° 首次起滑。哪個說法有證據支持？",
    [
      "所有豬籠草都在 17° 捕蟲",
      "真實昆蟲必定在 17° 滑落",
      "在此模型逐度測試，16° 仍靜止，17° 已起滑",
    ],
    2,
    "整度取樣只能把臨界角縮小到一段範圍。昆蟲足部和真實唇緣還有模型未包含的條件。",
  ],
] as const;
function Check() {
  const [answers, set] = useState<Record<number, number>>({});
  const count = checks.filter((q, i) => q[2] === answers[i]).length;
  return (
    <>
      <p>選一個你能用紀錄支持的解釋。答完可以重試，結果只留在本頁。</p>
      {checks.map(([q, choices, correct, why], i) => (
        <section className="panel challenge" key={q}>
          <h3>
            {i + 1}　{q}
          </h3>
          {choices.map((c, j) => (
            <button
              key={c}
              aria-pressed={answers[i] === j}
              onClick={() => set({ ...answers, [i]: j })}
            >
              {c}
            </button>
          ))}
          <p aria-live="polite">
            {answers[i] !== undefined && (
              <>
                <b>{answers[i] === correct ? "判讀正確。" : "再想一想。"}</b>
                {why}
              </>
            )}
          </p>
        </section>
      ))}
      <div className="bar">
        <strong aria-live="polite">答對 {count} / 3 題</strong>
        <button onClick={() => set({})}>重新挑戰</button>
        <a href="#m09">寫下你的解釋 →</a>
      </div>
    </>
  );
}
export function Learning({
  page,
  start,
}: {
  page: number;
  start: (i: number) => void;
}) {
  const [term, search] = useState("");
  if (page === 11) return <Check />;
  if (page === 12)
    return (
      <>
        <p>
          先看圖，再找出作者研究的植物與條件。文獻連結需要網路。圖鑑的中文暫名、照片鑑定與個別栽培條件仍待複核。
        </p>
        <div className="grid">
          {models.map((m) => (
            <section className="panel" key={m.name}>
              <h3>{m.name}</h3>
              <p>{m.tip}</p>
              <a href={m.url} target="_blank" rel="noreferrer">
                延伸閱讀 ↗
              </a>
            </section>
          ))}
        </div>
        <p>
          <a href="#m04">查看圖鑑的作者及影像授權 →</a>
        </p>
      </>
    );
  if (page === 3)
    return (
      <>
        <p>一堂 40 分鐘的共備範例。長期觀察請另外安排紀錄時間。</p>
        {[
          [
            "5 分鐘｜先預測",
            "兩人一組看圖，一人描述看到的構造，另一人指出描述中哪些是推測。",
          ],
          [
            "8 分鐘｜設計比較",
            "四人分任操作、計時、紀錄、檢核。共同選一個變因，寫下單位和保持相同的條件。",
          ],
          [
            "15 分鐘｜動手試",
            "從模型選兩組條件。每次操作先報出設定，再由紀錄者讀回結果，避免直接刺激活體。",
          ],
          [
            "7 分鐘｜整理紀錄",
            "把單位相同的讀值放在一起，找出缺測點。明確標出哪些結果來自模型。",
          ],
          [
            "5 分鐘｜交換解釋",
            "每組提出一個主張、兩筆證據和一項限制。另一組提出可以驗證的新問題。",
          ],
        ].map(([t, p]) => (
          <article key={t} className="panel">
            <h3>{t}</h3>
            <p>{p}</p>
          </article>
        ))}
        <div className="bar tools">
          <a className="btn" href="#m10">
            挑選教材
          </a>
          <button onClick={() => print()}>列印教學流程</button>
        </div>
      </>
    );
  const results = tasks
    .map((a, i) => ({ a, i }))
    .filter(({ a }) =>
      a.slice(0, 6).join(" ").toLowerCase().includes(term.trim().toLowerCase()),
    );
  return (
    <>
      <p>
        選一題開始探究，或下載活動單離線使用。每題有獨立的紀錄區，離開網站前請儲存學習單。
      </p>
      <div className="bar tools">
        <input
          type="search"
          aria-label="搜尋教材"
          placeholder="搜尋題號、植物或量測方法"
          value={term}
          onChange={(e) => search(e.target.value)}
        />
        <strong aria-live="polite">
          {results.length} / {tasks.length} 題
        </strong>
        {term && <button onClick={() => search("")}>清除搜尋</button>}
      </div>
      <div className="lessonGrid">
        {results.map(({ a, i }) => (
          <article key={a[0]} className="panel lessonCard">
            <small>
              {a[0].slice(2, 5)}　·　
              {
                [
                  "長期觀察",
                  "影像比較",
                  "水樣量測",
                  "空盆實驗",
                  "自然觀察",
                  "長期觀察",
                  "互動模型",
                  "影像比較",
                  "圖鑑比較",
                  "互動模型",
                  "感測資料",
                  "影像量測",
                ][i]
              }
            </small>
            <h3>{a[0].slice(6)}</h3>
            <p>{a[2].slice(3)}</p>
            <div className="bar">
              <button onClick={() => start(i)}>開啟學習單</button>
              <button
                onClick={() =>
                  download(
                    a[0].slice(2) + ".txt",
                    a.join("\n\n") +
                      "\n\n我的預測與理由\n\n\n觀察紀錄（請註明單位與資料來源）\n\n\n我的主張、證據與限制\n\n",
                  )
                }
              >
                下載活動單
              </button>
            </div>
          </article>
        ))}
      </div>
      {!results.length && <p>找不到符合的活動，試試「光照」或「模型」。</p>}
    </>
  );
}

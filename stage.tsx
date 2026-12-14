import React, { useEffect, useRef, useState } from "react";
import { atlas, lessons, type Plant } from "lab-data";
import { init, use } from "echarts/core";
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import {
  ArrowRight,
  BookOpen,
  FlaskConical,
  Printer,
  Download,
} from "lucide-react";
import "./stage.css";
use([BarChart, GridComponent, TooltipComponent, SVGRenderer]);
const traps = [...new Set(atlas.map((p) => p.trap_type))];
const activities = lessons.map((s) =>
  s
    .trim()
    .replace(
      "量測方法與與人工參考差異有何關係？",
      "不同量測方法的結果，和人工參考值相差多少？",
    )
    .split("\n"),
);
const link = (url: string, title: string) => (
  <a key={url} href={url} target="_blank" rel="noopener noreferrer">
    {title} ↗
  </a>
);
const prompts: Record<string, string> = {
  夾合: "找找兩片葉瓣的邊緣，和一般葉片有哪些不同？",
  黏附: "放大觀察葉面。你能看到反光的液滴或細毛嗎？",
  陷落: "沿著開口向下看，哪裡最寬？哪些部位讓你想到容器？",
  吸入: "照片中能看見囊狀構造嗎？還需要哪個角度的特寫？",
  導向: "照片中哪些部位看不到？需要什麼影像才能觀察地下構造？",
};
function related(p: Plant) {
  return (
    (
      { Dionaea: 6, Nepenthes: 5, Drosera: 7, Pinguicula: 4 } as Record<
        string,
        number
      >
    )[p.genus] ?? 8
  );
}
function Photo({ p }: { p: Plant }) {
  return (
    <figure>
      <a href={p.image} download={p.id + ".jpg"} title="下載觀察圖檔">
        <img src={p.image} alt={p.name + " 觀察照片"} />
      </a>
      <figcaption>
        {link(p.photo, "iNaturalist")} · {p.author} ·{" "}
        {link(
          p.license === "cc0"
            ? "https://creativecommons.org/publicdomain/zero/1.0/"
            : "https://creativecommons.org/licenses/" +
                p.license.slice(3) +
                "/4.0/",
          p.license.toUpperCase(),
        )}
      </figcaption>
    </figure>
  );
}
export function Atlas({
  start,
  view,
}: {
  view: (i: number) => void;
  start: (p: Plant, i: number) => void;
}) {
  const [q, search] = useState(""),
    [trap, filter] = useState(""),
    [group, choose] = useState("");
  const [pair, compare] = useState<Plant[]>([]),
    [shown, display] = useState<Plant[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  function show(list: Plant[]) {
    display(list);
    dialog.current?.showModal();
    if (dialog.current) dialog.current.scrollTop = 0;
  }
  const list = atlas.filter(
    (p) =>
      (!trap || trap === p.trap_type) &&
      (!group || p.genus === group) &&
      [
        p.name,
        p.scientific_name,
        p.id,
        p.area,
        p.family,
        p.biome,
        p.spelling || "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  if (!atlas.length)
    return (
      <div className="panel">
        30 種候選植物尚待審核。可先用<a href="#m07">空白探究學習單</a>
        記錄自己的觀察。
      </div>
    );
  return (
    <div className="atlas">
      <p>
        觀察教材 · 照片與分類仍待專業複核。
        中文名稱為檢索暫名，捕蟲方式依類群初分。選兩種植物，並排觀察它們的差異。
      </p>
      <div className="filters">
        <input
          aria-label="搜尋植物"
          placeholder="搜尋中文名、學名、科或地區"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="屬"
          value={group}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">全部屬</option>
          {[...new Set(atlas.map((p) => p.genus))].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="bar tabs">
        {["", ...traps].map((x) => (
          <button key={x} aria-pressed={trap === x} onClick={() => filter(x)}>
            {x || "全部"} {atlas.filter((p) => !x || p.trap_type === x).length}
          </button>
        ))}
        <small aria-live="polite">符合 {list.length} 種</small>
      </div>
      {pair.length > 0 && (
        <div className="bar compare">
          {pair.map((x) => (
            <button
              key={x.id}
              onClick={() => compare(pair.filter((y) => x !== y))}
            >
              {x.name} ×
            </button>
          ))}
          <button disabled={pair.length !== 2} onClick={() => show(pair)}>
            並排比較 {pair.length}/2
          </button>
        </div>
      )}
      {!list.length && (
        <button
          onClick={() => {
            search("");
            filter("");
            choose("");
          }}
        >
          沒有符合項目，清除篩選
        </button>
      )}
      <div className="shelf">
        {list.map((p) => (
          <article key={p.id}>
            <button className="specimen" onClick={() => show([p])}>
              <img alt="" src={p.image} />
              <span>
                <small>
                  {p.id}　/　{p.trap_type}
                </small>
                <strong>{p.name}</strong>
                <i>{p.scientific_name}</i>
              </span>
            </button>
            <label>
              <input
                type="checkbox"
                checked={pair.includes(p)}
                disabled={pair.length === 2 && !pair.includes(p)}
                onChange={(e) =>
                  compare(
                    e.target.checked
                      ? [...pair, p]
                      : pair.filter((x) => x !== p),
                  )
                }
              />{" "}
              加入比較
            </label>
          </article>
        ))}
      </div>
      <details>
        <summary>全部影像來源與授權（含 NC 者限非商業使用）</summary>
        {atlas.map((p) => (
          <p key={p.id}>
            {p.id} {link(p.photo, p.name)} {p.author}
          </p>
        ))}
      </details>
      <dialog ref={dialog} aria-label="植物觀察卡">
        <div className="heading">
          <h2>{shown.length === 2 ? "並排比較" : "植物觀察卡"}</h2>
          <button onClick={() => dialog.current?.close()}>關閉</button>
        </div>
        <div className={shown.length === 2 ? "duo" : ""}>
          {shown.map((p) => (
            <section key={p.id}>
              <h3>{p.name}</h3>
              <i>{p.scientific_name}</i>
              <Photo p={p} />
              <b>
                {p.family}　·　{p.trap_type}型（初分）
              </b>
              <p>{prompts[p.trap_type]}</p>
              <b>原生分布摘要</b>
              <p>
                {p.area}　／　{p.biome}
              </p>
              <p>
                {link(p.kew, "Kew 原生分布")}　{link(p.gb, "GBIF 學名配對")}
              </p>
              {p.spelling && <p>{p.spelling}</p>}
              {[
                "Dionaea",
                "Nepenthes",
                "Drosera",
                "Sarracenia",
                "Utricularia",
                "Pinguicula",
              ].includes(p.genus) && (
                <button
                  onClick={() => {
                    dialog.current?.close();
                    view(
                      [
                        "Dionaea",
                        "Nepenthes",
                        "Drosera",
                        "Sarracenia",
                        "Utricularia",
                        "Pinguicula",
                      ].indexOf(p.genus),
                    );
                  }}
                >
                  3D 類群示意
                </button>
              )}
              <details>
                <summary>查核資料與延伸閱讀</summary>2026-12-13 查詢。GBIF
                精確配對，中文名、異名、微棲地、光溫水與介質需求、保育等級及評估年份待核。
                {link(p.conservation_lookup, "IUCN")}
                <p>延伸閱讀，請另查各物種的研究</p>
                {p.refs.map((r) => (
                  <p key={r.id}>{link(r.url, r.id + " " + r.title)}</p>
                ))}
              </details>
              <button
                onClick={() => {
                  dialog.current?.close();
                  start(p, related(p));
                }}
              >
                探究 · {activities[related(p)][0].slice(6)} <ArrowRight />
              </button>
            </section>
          ))}
        </div>
      </dialog>
    </div>
  );
}

const fields = [
  "日期",
  "組碼",
  "植株或樣本碼",
  "條件",
  "數值",
  "單位",
  "工具",
  "缺測原因",
  "照片 ID",
];
const units = [
  "片",
  "色值",
  "µS/cm",
  "g",
  "%",
  "個",
  "0 或 1",
  "°",
  "類別",
  "°",
  "°C",
  "mm",
];
const metric = [
  "新葉數",
  "標準化色值",
  "EC 或 TDS",
  "質量變化",
  "可見黏液比例",
  "新籠數",
  "模型閉合（1 閉合、0 未閉合）",
  "葉片角度",
  "構造分類",
  "滑落角",
  "溫度、濕度或照度",
  "量測值減人工參考值",
];
const texts = [
  "研究問題",
  "預測與理由",
  "如何公平比較？",
  "主張｜你發現什麼？",
  "證據｜引用兩筆觀察紀錄",
  "推理｜證據如何支持你的想法？",
  "限制與下次改進",
];
const dims = ["觀察", "操作", "圖表", "證據"];
const blank = (i: number) => ["", "", "", "", "", units[i] || "", "", "", ""];
function fresh(i: number) {
  return {
    activity: i,
    plant: "",
    notes: texts.map((_, j) =>
      j === 0 && activities[i] ? activities[i][2].slice(3) : "",
    ),
    scores: dims.map(() => ""),
    rows: [blank(i)],
    origin: i === 6 || i === 9 ? "模型或模擬" : "觀察紀錄",
  };
}
type Sheet = ReturnType<typeof fresh>;
function issue(r: string[], i: number) {
  const v = r[4].trim(),
    n = Number(v);
  if (!r[3].trim()) return "請填條件";
  if (!v) return r[7].trim() ? "缺測" : "請填數值或缺測原因";
  if (r[7].trim()) return "數值和缺測原因請擇一";
  if (
    i !== 8 &&
    (!Number.isFinite(n) ||
      !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v))
  )
    return "請填數字";
  if (i === 6 && n !== 0 && n !== 1) return "限 0 或 1";
  if ((i === 0 || i === 5) && (!Number.isInteger(n) || n < 0))
    return "請填非負整數";
  if ((i === 4 || r[5].trim() === "%") && (n < 0 || n > 100))
    return "百分比應介於 0 到 100";
  return r[5].trim() ? "" : "請填單位";
}
function Results({ s }: { s: Sheet }) {
  const cat = s.activity === 8;
  const valid = s.rows.filter((r) => !issue(r, s.activity));
  const groups = new Map<string, number[]>();
  for (const r of valid) {
    const k = cat ? r[3].trim() + " · " + r[4].trim() : r[5].trim();
    groups.set(k, [...(groups.get(k) || []), Number(r[4])]);
  }
  const series = cat
    ? [
        {
          unit: "筆",
          names: [...groups.keys()],
          values: [...groups.values()].map((x) => x.length),
        },
      ]
    : [...groups].map(([unit, values]) => ({
        unit,
        values,
        names: valid.filter((r) => r[5].trim() === unit).map((r) => r[3]),
      }));
  return (
    <section>
      <h3>圖表與判讀</h3>
      <p aria-live="polite">
        可繪圖 {valid.length} 筆　·　缺測{" "}
        {s.rows.filter((r) => issue(r, s.activity) === "缺測").length} 筆　·　
        {s.origin}
      </p>
      {!valid.length && (
        <p>輸入條件、{cat ? "分類" : "數值和單位"}後，圖表會在這裡出現。</p>
      )}
      {series.map((x) => (
        <Plot key={x.unit} {...x} />
      ))}
      {valid.length < 3 && <p>請至少做三次獨立量測，或寫下樣本限制。</p>}
      <p>不同單位分圖呈現。觀察到的關聯不能直接證明因果。</p>
    </section>
  );
}
function Plot({
  unit,
  values,
  names,
}: {
  unit: string;
  values: number[];
  names: string[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chart = init(ref.current!, undefined, { renderer: "svg" });
    chart.setOption({
      animation: false,
      tooltip: { trigger: "axis", renderMode: "richText" },
      grid: { left: 8, right: 44, top: 16, bottom: 8, containLabel: true },
      yAxis: {
        type: "category",
        inverse: true,
        data: names,
        axisLabel: { width: 82, overflow: "truncate", interval: 0 },
      },
      xAxis: { type: "value" },
      series: [
        {
          type: "bar",
          data: values,
          barMaxWidth: 25,
          itemStyle: { color: "#39734e", borderRadius: 4 },
          label: { show: true, position: "right" },
        },
      ],
    });
    const o = new ResizeObserver(() => chart.resize());
    o.observe(ref.current!);
    return () => {
      o.disconnect();
      chart.dispose();
    };
  }, [JSON.stringify([values, names])]);
  return (
    <div className="chart">
      <b>單位 · {unit}</b>
      <div
        ref={ref}
        style={{ height: Math.max(165, values.length * 38 + 60) }}
        role="img"
        aria-label={names.map((x, i) => x + " " + values[i] + unit).join("，")}
      />
    </div>
  );
}
function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const csvCell = (v: string) =>
  '"' +
  (/^[\s]*[=+@-]/.test(v) && !Number.isFinite(Number(v)) ? "'" : "") +
  v.replaceAll('"', '""') +
  '"';
export function Inquiry({ initial }: { initial: import("./mechanism").Trial }) {
  const [i, select] = useState(initial.index);
  const [sim, simulation] = useState(false);
  const [book, write] = useState<Record<number, Sheet>>({});
  const [active, open] = useState(initial.index >= 0 || !activities.length);
  useEffect(() => {
    if (initial.index >= 0) {
      simulation(!!initial.rows);
      select(initial.index);
      if (initial.rows) {
        open(true);
        write((old) => {
          const key = 100 + initial.index,
            prior = old[key];
          return {
            ...old,
            [key]: {
              ...(prior || fresh(initial.index)),
              plant: initial.plant,
              origin: "模型或模擬",
              simulated: true,
              rows: [
                ...(prior?.rows.filter((r) => r.some((v, k) => k !== 5 && v)) ||
                  []),
                ...initial.rows!,
              ],
            },
          };
        });
        return;
      }
      open(true);
      write((old) => ({
        ...old,
        [initial.index]: {
          ...(old[initial.index] || fresh(initial.index)),
          plant: old[initial.index]?.plant || initial.plant,
        },
      }));
    }
  }, [initial]);
  const key = sim ? 100 + i : i;
  const s = book[key] || fresh(i),
    a = activities[i];
  const title = (sim ? "模擬 · " : "") + (a ? a[0].slice(2) : "自由探究");
  const patch = (changes: Partial<Sheet>) =>
    write({
      ...book,
      [key]: {
        ...s,
        ...changes,
        ...(sim ? { origin: "模型或模擬", simulated: true } : {}),
      },
    });
  function load(raw: string) {
    try {
      const t = JSON.parse(raw);
      const strings = (v: unknown, n: number) =>
        Array.isArray(v) &&
        v.length === n &&
        v.every((x) => typeof x === "string");
      if (
        !Number.isInteger(t.activity) ||
        t.activity < -1 ||
        t.activity >= activities.length ||
        !strings(t.notes, 7) ||
        !strings(t.scores, 4) ||
        !t.scores.every((x: string) => /^[1-4]?$/.test(x)) ||
        !Array.isArray(t.rows) ||
        !t.rows.length ||
        !t.rows.every((r: unknown) => strings(r, 9)) ||
        typeof t.plant !== "string" ||
        !["觀察紀錄", "模型或模擬", "練習資料"].includes(t.origin)
      )
        throw Error();
      if (confirm("載入檔案並取代此題原有的暫存紀錄？")) {
        select(t.activity);
        simulation(t.simulated === true);
        write({
          ...book,
          [t.simulated === true ? 100 + t.activity : t.activity]:
            t.simulated === true ? { ...t, origin: "模型或模擬" } : t,
        });
        open(true);
      }
    } catch {
      alert("學習單格式不符，原資料已保留。");
    }
  }
  function note(j: number) {
    return (
      <label key={j}>
        {texts[j]}
        <textarea
          value={s.notes[j]}
          onChange={(e) =>
            patch({
              notes: s.notes.map((v, k) => (j === k ? e.target.value : v)),
            })
          }
        />
      </label>
    );
  }
  const total = s.scores.reduce((v, n) => v + Number(n), 0);
  const importer = (
    <label className="import">
      載入學習單 JSON
      <input
        type="file"
        accept=".json"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) load(await f.text());
          e.target.value = "";
        }}
      />
    </label>
  );
  if (!active)
    return (
      <>
        <p>高年級　·　每組 4 人　·　40 分鐘啟動　·　教學試用版</p>
        <div className="bar">
          <button
            onClick={() => {
              simulation(false);
              select(-1);
              open(true);
            }}
          >
            自由探究
          </button>
          {importer}
        </div>
        <div className="bar">
          {activities.map(
            (x, j) =>
              book[100 + j] && (
                <button
                  key={j}
                  onClick={() => {
                    select(j);
                    simulation(true);
                    open(true);
                  }}
                >
                  模擬 · {x[0].slice(6)}
                </button>
              ),
          )}
        </div>
        <div className="shelf activities">
          {activities.map((x, j) => (
            <button
              key={j}
              onClick={() => {
                simulation(false);
                select(j);
                open(true);
                window.scrollTo(0, 0);
              }}
            >
              <em>
                {x[0].slice(2, 5)} {book[j] ? " · 已暫存" : ""}
              </em>
              <strong>{x[0].slice(6)}</strong>
              {x[2].slice(3)}
              <ArrowRight />
            </button>
          ))}
        </div>
      </>
    );
  return (
    <div className="work">
      <div className="tools bar">
        {activities.length > 0 && (
          <button onClick={() => open(false)}>全部題目</button>
        )}
        <button
          onClick={() => download(title + ".json", JSON.stringify(s, null, 2))}
        >
          <Download />
          儲存本題
        </button>
        <button
          onClick={() =>
            download(
              title + ".csv",
              "\uFEFF" +
                [
                  ["活動", "資料來源", "觀察對象", ...fields, "檢查"],
                  ...s.rows.map((r) => [
                    title,
                    s.origin,
                    s.plant,
                    ...r,
                    issue(r, i) || "可繪圖",
                  ]),
                ]
                  .map((r) => r.map(csvCell).join(","))
                  .join("\r\n"),
            )
          }
        >
          匯出 CSV
        </button>
        <button onClick={() => print()}>
          <Printer />
          列印
        </button>
        <button
          onClick={() => {
            if (confirm("清除本題所有紀錄？")) patch(fresh(i));
          }}
        >
          重設
        </button>
        {importer}
      </div>
      <h2>{title}</h2>
      <p className="tools">
        每題分開儲存，重新整理前請下載本題 JSON。請勿輸入個資。
      </p>
      {a && (
        <section className="guide">
          <b>{a[2]}</b>
          <p>
            {a[4]}
            <br />
            {a[5]}
          </p>
          <p>{a[6]}</p>
          {a[9]}
        </section>
      )}
      <div className="panel">
        <h3>01　預測與設計</h3>
        <div className="grid">
          <label>
            觀察對象
            <input
              value={s.plant}
              onChange={(e) => patch({ plant: e.target.value })}
            />
          </label>
          <label>
            資料來源
            <select
              disabled={sim}
              value={s.origin}
              onChange={(e) => patch({ origin: e.target.value })}
            >
              {["觀察紀錄", "模型或模擬", "練習資料"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        {[0, 1, 2].map(note)}
      </div>
      <h3>02　觀察紀錄 · {metric[i] || "自訂量測"}</h3>
      {s.rows.map((r, j) => (
        <section className="panel record" key={j}>
          <b>
            紀錄 {j + 1}　·　{issue(r, i) || "可繪圖"}
          </b>
          <div>
            {fields.map((f, k) => (
              <label key={k}>
                {k === 4 && i === 8 ? "構造分類" : f}
                <input
                  type={k === 0 ? "date" : "text"}
                  value={r[k]}
                  onChange={(e) =>
                    patch({
                      rows: s.rows.map((row, index) =>
                        index !== j
                          ? row
                          : r.map((v, l) => (l === k ? e.target.value : v)),
                      ),
                    })
                  }
                />
              </label>
            ))}
          </div>
          <button
            onClick={() =>
              patch({
                rows:
                  s.rows.length === 1
                    ? [blank(i)]
                    : s.rows.filter((_, k) => j !== k),
              })
            }
          >
            移除第 {j + 1} 筆
          </button>
        </section>
      ))}
      <button onClick={() => patch({ rows: [...s.rows, blank(i)] })}>
        ＋ 新增紀錄
      </button>
      <Results s={s} />
      <div className="panel">
        <h3>03　用證據解釋</h3>
        {[3, 4, 5, 6].map(note)}
      </div>
      <h3>自我評量</h3>
      <p>各項 1–4 分，總分達 12 分且每項至少 2 分。</p>
      <div className="grid">
        {dims.map((x, j) => (
          <label key={x}>
            {x}
            <select
              value={s.scores[j]}
              onChange={(e) =>
                patch({
                  scores: s.scores.map((v, k) =>
                    k === j ? e.target.value : v,
                  ),
                })
              }
            >
              <option value="">未評</option>
              {[1, 2, 3, 4].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <b>
        {s.scores.every(Boolean)
          ? total +
            " / 16　" +
            (total >= 12 && s.scores.every((n) => +n >= 2)
              ? "達標"
              : "再檢查較低分的項目")
          : "尚未完成評量"}
      </b>
    </div>
  );
}

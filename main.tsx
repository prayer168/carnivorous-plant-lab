import { Learning, journey } from "./learning";
import { Station } from "./station";
import sundew from "./sundew.png";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Sprout,
  House,
  NotebookText,
  Users,
  BookOpen,
  Activity,
  Box,
  Leaf,
  FlaskConical,
  Radio,
  GraduationCap,
  FolderOpen,
  ChartColumn,
  Library,
  ArrowUpRight,
  ArrowRight,
  Menu,
  Printer,
  Presentation,
  Download,
  ClipboardCheck,
  X,
} from "lucide-react";
import art from "./cover.png";
import { internal, sessions as privateSessions } from "lab-data";
import { Atlas, Inquiry } from "./stage";
import "./style.css";
import { Mechanism, type Trial } from "./mechanism";
declare const TEACHER: boolean;
const names = [
  TEACHER ? "計畫首頁" : "學習首頁",
  TEACHER ? "期中報告" : "探究路線",
  TEACHER ? "教師社群" : "教師共備",
  "世界食蟲植物圖鑑",
  "3D 捕蟲機制",
  "栽培指南",
  "科學探究",
  "AI-SIM 智慧栽培",
  "學生自主學習",
  "教材資源庫",
  TEACHER ? "研究成果" : "證據判讀挑戰",
  TEACHER ? "文獻與管理" : "文獻與延伸閱讀",
];
const icons = [
  House,
  NotebookText,
  Users,
  BookOpen,
  Box,
  Leaf,
  FlaskConical,
  Radio,
  GraduationCap,
  FolderOpen,
  ChartColumn,
  Library,
];
const holds = [
  "原計畫附件與核定函",
  "社群修正版、簽到及照片",
  "AI-SIM 白皮書與九格配置",
  "50 筆獨立全文與 40 項科學敘述",
  "30 種植物分類與養護",
  "匿名資料與研究倫理",
  "既有網站、資產與授權",
  "真實設備、校正與接線",
  "報告繳件規定與日期",
  "正式網站、3D 與完整瀏覽器驗收",
];
const chapters = [
  "計畫目的",
  "研究方法",
  "目前結果",
  "完成進度",
  "預定進度",
  "建議與討論",
  "參考資料",
];
const sessions = TEACHER ? privateSessions : [];
const sources = [
  "PRD · 核心問題",
  "plan.json · 課程與評量",
  "plan.json · targets / actuals",
  "sessions.json · S01–S04",
  "sessions.json · S05–S08",
  "report_spec.md · 經費與缺測",
  "V1.1_document_review.md · 來源盤點",
];
const href = (n: number) => "#m" + String(n).padStart(2, "0");
const route = () =>
  names.findIndex((_, i) => href(i + 1) === location.hash.replace("#/", "#")) +
    1 || 1;
const missing = "待補";
const save = (name: string, obj: unknown) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
const sections = TEACHER
  ? [
      "出席",
      "組週",
      "前後測",
      "經費",
      internal[0],
      ...sessions.map((x) => x.id),
      ...chapters,
    ]
  : [];
const status = {
  reported: "待核對",
  verified: "已核對",
  planned: "規劃中",
  rejected: "不採用",
};
type Evidence = {
  id: string;
  claim: string;
  date: string;
  source_uri: string;
  locator: string;
  review_status: keyof typeof status;
  visibility: "private";
  sha256: string | null;
  topic: string;
  kind: string;
  version: string;
  license: string;
};
const defaults = {
  date: "2026-12-13",
  version: "F1.0",
  notes: chapters.map(() => ""),
  counts: ["", "", "", ""],
  pairs: "",
  reason: "尚無實施紀錄及匿名配對資料",
  records: [] as Evidence[],
};
type Data = typeof defaults;
function realDate(s: string) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) &&
    new Date(s).toISOString().startsWith(s)
  );
}
function calculate(d: Data) {
  const valid = d.records.filter(
    (e) =>
      e.review_status === "verified" &&
      realDate(e.date) &&
      realDate(d.date) &&
      e.date <= d.date,
  );
  const has = (s: string) => valid.some((e) => e.topic === s);
  const ratio = (i: number, s: string) => {
    const [a, b] = d.counts.slice(i, i + 2);
    if (!has(s) || !a || !b) return missing;
    if (!Number.isSafeInteger(+a) || !Number.isSafeInteger(+b))
      return "人次或組週數待核對";
    return +b === 0
      ? "分母為零，未計算"
      : +a > +b
        ? "人次或組週數待核對"
        : ((+a / +b) * 100).toFixed(1) + "%（" + a + " / " + b + "）";
  };
  const pairs = d.pairs
    .split(/\r?\n/)
    .filter((x) => x.trim())
    .map((x) => x.split(/[,，]/).map((y) => y.trim()));
  const complete = pairs.filter(
    (x) =>
      x.length === 2 &&
      x.every(
        (y) =>
          /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(y) &&
          Math.abs(+y) <= Number.MAX_SAFE_INTEGER,
      ),
  );
  const n = complete.length;
  const mean = (i: number) =>
    complete.reduce((a, b) => a + Number(b[i]), 0) / n;
  const ok = has("前後測") && pairs.length > 0;
  return {
    rows: [
      ["出席率", "80%", ratio(0, "出席")],
      ["組週完整率", "85%", ratio(2, "組週")],
      ["有效配對", "20 人", ok ? "n = " + n : missing],
    ],
    detail: ok
      ? "缺失或無效 " +
        (pairs.length - n) +
        " 筆。" +
        (n
          ? "前測平均 " +
            mean(0).toFixed(2) +
            "，後測平均 " +
            mean(1).toFixed(2) +
            "，平均差 " +
            (mean(1) - mean(0)).toFixed(2) +
            "。"
          : "無有效配對。")
      : "前後測平均與差值待補。",
  };
}
function report(d: Data) {
  const { rows, detail } = calculate(d);
  const body = [
    "食蟲植物如何在貧瘠環境中生存？從校園栽培出發，讓學生練習觀察、整理量測資料，並用證據解釋現象。",
    "規劃 24 人分成 6 組，共 36 週，每次 40 分鐘。第 1、18、34 週安排評量，涵蓋觀察紀錄、感測操作、圖表解釋與證據論述。",
    detail +
      "僅描述匿名配對的差異，無法據此判定因果。缺測說明：" +
      (d.reason || missing),
    TEACHER
      ? "初稿摘要，執行狀態仍需核對。\n" +
        sessions
          .slice(0, 4)
          .map((x) => x.id + " · " + x.status)
          .join("\n")
      : "社群執行成果待核准公開。",
    TEACHER
      ? sessions
          .slice(4)
          .map((x) => x.month + "　" + x.title)
          .join("\n")
      : "規劃期程至 2027 年 7 月，後續將整理課程紀錄與評量資料。",
    TEACHER
      ? internal[1]
      : "彙整出席與組週紀錄前，先確認實際開課週次及缺測原因。",
    "依據科教計畫第四次修正版、期中報告初稿與 V1.1 交付包。社群原始修正版及附件待核。科學文獻尚未完成全文審查。",
  ];
  return chapters.map((title, i) => ({
    title,
    content: body[i],
    note: d.notes[i],
    source: sources[i],
    metrics: i === 2 ? rows : undefined,
    evidence: d.records
      .filter(
        (e) =>
          e.date <= d.date &&
          (e.topic === title ||
            (i === 2 && sections.slice(0, 3).includes(e.topic)) ||
            (i === 5 && e.topic === "經費") ||
            (i === 3 && /^(S|11)/.test(e.topic))),
      )
      .map((e) => e.id + " · " + status[e.review_status]),
  }));
}
function Home() {
  return (
    <>
      <section className="hero">
        <img src={art} alt="捕蠅草、豬籠草與毛氈苔的植物插畫" />
        <div>
          <b className="eyebrow">115 年度科學教育計畫　/　084</b>
          <h1>
            食蟲植物
            <br />
            科學探究中心
          </h1>
          <p>食蟲植物如何在貧瘠環境中生存？</p>
          <a className="btn" href="#m02">
            {TEACHER ? "閱讀期中報告" : "開始七步探究"} <ArrowRight />
          </a>
        </div>
      </section>
      <div className="heading">
        <h2>{TEACHER ? "探索計畫" : "今天想探索什麼？"}</h2>
        <small>南科實中國小部</small>
      </div>
      <div className="cards">
        {(TEACHER ? [2, 3, 9] : [4, 5, 10]).map((n, i) => {
          const Icon = icons[n - 1];
          return (
            <a key={n} href={href(n)}>
              <span>
                <Icon />
              </span>
              <ArrowUpRight />
              <h3>{names[n - 1]}</h3>
              {TEACHER
                ? [
                    "查看研究方法與執行進度",
                    "了解教師共備與研習規劃",
                    "寫下預測、觀察與發現",
                  ][i]
                : [
                    "比較 30 種植物的捕蟲構造",
                    "旋轉六個模型，試試八項模擬",
                    "挑選 12 份探究活動單",
                  ][i]}
            </a>
          );
        })}
      </div>
      <div className="bar">
        <a className="btn" href="#m04">
          <BookOpen />
          世界食蟲植物圖鑑
        </a>
        <a className="btn" href="#m08">
          <Activity />
          智慧栽培實驗室
        </a>
        <a className="btn" href="#m05">
          <Box />
          3D 捕蟲機制
        </a>
        <a className="btn" href="#m07">
          <FlaskConical />
          科學探究
        </a>
      </div>
      {TEACHER && (
        <section className="facts">
          {[
            "24 人｜預計參與",
            "6 組｜協作小組",
            "36 週｜規劃課程",
            "40 分鐘｜每次課程",
          ].map((x) => (
            <div key={x}>
              <strong>{x.split("｜")[0]}</strong>
              {x.split("｜")[1]}
            </div>
          ))}
        </section>
      )}
      <small>
        {TEACHER && (
          <>計畫期間　2026.08.01 — 2027.07.31　·　規劃資料取自 plan.json　·　</>
        )}
        AI 插畫僅供示意
      </small>
    </>
  );
}

type Props = { d: Data; update: (patch: Partial<Data>) => void };
function Editor({ d, update }: Props) {
  return (
    <details className="panel tools">
      <summary>編輯報告與統計資料</summary>
      <div className="grid">
        <label>
          截止日
          <input
            type="date"
            required
            value={d.date}
            onChange={(e) => e.target.value && update({ date: e.target.value })}
          />
        </label>
        <label>
          版本
          <input
            value={d.version}
            onChange={(e) => update({ version: e.target.value })}
          />
        </label>
      </div>
      <p>
        請先到「文獻與管理」登錄對應類別的證據。每項統計須有截止日前已核對的證據才會顯示。
      </p>
      <div className="grid">
        {["實到人次", "實際開課應到人次", "有效組週數", "實際應記錄組週數"].map(
          (x, i) => (
            <label key={x}>
              {x}
              <input
                inputMode="numeric"
                value={d.counts[i]}
                onChange={(e) =>
                  /^\d*$/.test(e.target.value) &&
                  update({
                    counts: d.counts.map((v, j) =>
                      i === j ? e.target.value : v,
                    ),
                  })
                }
              />
            </label>
          ),
        )}
      </div>
      <label>
        匿名配對，每人一行，以逗號分隔前測與後測。缺測保留逗號，請勿輸入姓名或代碼。
        <textarea
          value={d.pairs}
          onChange={(e) => update({ pairs: e.target.value })}
        />
      </label>
      <label>
        缺測原因
        <input
          value={d.reason}
          onChange={(e) => update({ reason: e.target.value })}
        />
      </label>
      {chapters.map((x, i) => (
        <label key={x}>
          {x}補充（教師草稿）
          <textarea
            value={d.notes[i]}
            onChange={(e) =>
              update({
                notes: d.notes.map((v, j) => (i === j ? e.target.value : v)),
              })
            }
          />
        </label>
      ))}
    </details>
  );
}
function Report(props: Props) {
  const { d } = props;
  const [slide, set] = state(-1);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (slide < 0) return;
      if (e.key === "Escape") set(-1);
      if (e.key === "ArrowRight") set(Math.min(6, slide + 1));
      if (e.key === "ArrowLeft") set(Math.max(0, slide - 1));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [slide]);
  const pages = TEACHER
    ? report(d)
    : journey.map(([title, content]) => ({
        title,
        content,
        metrics: undefined,
        note: "",
        source: "",
        evidence: [],
      }));
  return (
    <div className={slide >= 0 ? "show" : ""}>
      <div className="tools bar">
        {slide < 0 ? (
          <>
            <button onClick={() => set(0)}>
              <Presentation />
              投影
            </button>
            <button onClick={() => print()}>
              <Printer />
              列印 A4
            </button>
            {TEACHER && (
              <button
                onClick={() =>
                  save("期中報告-" + d.date, {
                    project: 84,
                    version: d.version || missing,
                    cutoff: d.date,
                    status: "草稿，需人工核對",
                    pages,
                  })
                }
              >
                <Download />
                報告快照
              </button>
            )}
          </>
        ) : (
          <>
            <button disabled={!slide} onClick={() => set(slide - 1)}>
              上一節
            </button>
            {slide + 1} / 7
            <button disabled={slide === 6} onClick={() => set(slide + 1)}>
              下一節
            </button>
            <button onClick={() => set(-1)}>退出</button>
          </>
        )}
      </div>
      {slide < 0 && TEACHER && <Editor {...props} />}
      <strong>南科實中國小部　·　115 科教計畫 084　食蟲植物科學探究</strong>
      {TEACHER && (
        <p>
          截止 {d.date}　·　{d.version || missing}　·　草稿，匯出後請人工核對
        </p>
      )}
      {pages.map(
        (x, i) =>
          (slide < 0 || i === slide) && (
            <article className="panel" key={i}>
              <h2>
                <em>0{i + 1}</em>
                {x.title}
              </h2>
              {x.metrics && (
                <table>
                  <thead>
                    <tr>
                      <th>指標</th>
                      <th>目標</th>
                      <th>實績</th>
                    </tr>
                  </thead>
                  <tbody>
                    {x.metrics.map((row) => (
                      <tr key={row[0]}>
                        {row.map((v) => (
                          <td key={v}>{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p>{x.content}</p>
              {TEACHER && x.note && <p>教師草稿｜{x.note}</p>}
              {TEACHER ? (
                <small>
                  依據　{x.source}　／　證據　
                  {x.evidence.join("、") || "待補，尚未核對"}
                </small>
              ) : (
                <a href={href(journey[i][2])}>{names[journey[i][2] - 1]} →</a>
              )}
            </article>
          ),
      )}
    </div>
  );
}
function Registry({ d, update }: Props) {
  const [edit, pick] = state<Evidence | null>(null);
  const [q, filter] = state("");
  return (
    <>
      <h2>私人證據庫 · {d.records.length} 筆</h2>
      <p>僅在本頁暫存。離開前請下載私人備份，妥善保管。請勿登錄個資。</p>
      <div className="bar">
        <button onClick={() => save("私人備份-" + d.date, d)}>
          下載私人備份
        </button>
        <label>
          載入備份
          <input
            type="file"
            accept=".json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                const obj = JSON.parse(await file.text());
                const strings = (arr: unknown[], n: number) =>
                  Array.isArray(arr) &&
                  arr.length === n &&
                  arr.every((x) => typeof x === "string");
                if (
                  !realDate(obj.date) ||
                  !strings(obj.notes, 7) ||
                  !strings(obj.counts, 4) ||
                  !strings([obj.date, obj.reason, obj.pairs, obj.version], 4) ||
                  !obj.counts.every((c: string) => /^\d*$/.test(c)) ||
                  !Array.isArray(obj.records) ||
                  new Set(obj.records.map((r: Evidence) => r.id)).size !==
                    obj.records.length ||
                  !obj.records.every(
                    (r: Evidence) =>
                      strings(
                        [
                          r.id,
                          r.claim,
                          r.date,
                          r.source_uri,
                          r.locator,
                          r.kind,
                          r.license,
                          r.version,
                        ],
                        8,
                      ) &&
                      realDate(r.date) &&
                      r.id.trim() &&
                      r.claim.trim() &&
                      sections.includes(r.topic) &&
                      Object.hasOwn(status, r.review_status) &&
                      r.visibility === "private" &&
                      (r.sha256 === null ||
                        (typeof r.sha256 === "string" &&
                          /^[a-f0-9]{64}$/.test(r.sha256))),
                  )
                )
                  throw Error();
                if (confirm("用備份取代本頁暫存內容？")) {
                  update(obj);
                  pick(null);
                }
              } catch {
                alert("格式不符，未更動資料。");
              }
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <form
        key={edit?.id || "new"}
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const fields = new FormData(form);
          const file = fields.get("file") as File;
          fields.delete("file");
          const hash = file.size
            ? Array.from(
                new Uint8Array(
                  await crypto.subtle.digest(
                    "SHA-256",
                    await file.arrayBuffer(),
                  ),
                ),
                (b) => b.toString(16).padStart(2, "0"),
              ).join("")
            : edit &&
                fields.get("source_uri") === edit.source_uri &&
                fields.get("version") === edit.version
              ? edit.sha256
              : null;
          const rec = {
            ...Object.fromEntries(fields),
            id: edit?.id || "EV-" + crypto.randomUUID().slice(0, 8),
            sha256: hash,
            visibility: "private",
          } as Evidence;
          update({
            records: edit
              ? d.records.map((x) => (x.id === edit.id ? rec : x))
              : [...d.records, rec],
          });
          form.reset();
          pick(null);
        }}
      >
        <h3>{edit?.id || "新增證據"}</h3>
        <div className="grid">
          <label>
            關聯項目
            <select name="topic" defaultValue={edit?.topic}>
              {sections.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            核對狀態
            <select name="review_status" defaultValue={edit?.review_status}>
              {Object.entries(status).map(([v, k]) => (
                <option key={v} value={v}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          {(
            [
              "claim",
              "date",
              "source_uri",
              "locator",
              "kind",
              "version",
              "license",
            ] as const
          ).map((k, i) => (
            <label key={k}>
              {
                [
                  "支持的敘述",
                  "資料日期",
                  "來源路徑或文件名稱",
                  "頁碼或定位",
                  "教材或文件類型",
                  "文件版本",
                  "授權狀態",
                ][i]
              }
              <input
                type={i === 1 ? "date" : "text"}
                required
                pattern={i === 1 ? undefined : ".*\\S.*"}
                name={k}
                defaultValue={
                  edit?.[k] ?? (i === 1 ? d.date : i > 4 ? "待核" : "")
                }
              />
            </label>
          ))}
          <label>
            選填原件，僅計算 SHA-256
            <input type="file" name="file" />
          </label>
        </div>
        {edit?.sha256 && (
          <p>更換來源或版本時請重新選檔，否則會清除原檔的 SHA-256。</p>
        )}
        <button>儲存證據</button>
        {edit && (
          <button type="button" onClick={() => pick(null)}>
            取消
          </button>
        )}
      </form>
      <input
        aria-label="搜尋證據"
        placeholder="搜尋證據編號、場次或敘述"
        value={q}
        onChange={(e) => filter(e.target.value)}
      />
      {!d.records.length && <p>尚無證據，請先登錄文件。</p>}
      {d.records
        .filter((x) => JSON.stringify(x).includes(q))
        .map((x) => (
          <div className="panel" key={x.id}>
            <b>
              {x.id} · {x.topic} · {status[x.review_status]}
            </b>
            <p>{x.claim}</p>
            <small>
              {[
                x.date,
                x.source_uri,
                x.locator,
                x.kind,
                x.version,
                x.license,
                x.sha256,
              ]
                .filter(Boolean)
                .join(" ／ ")}
            </small>
            <p>
              <button
                onClick={() => {
                  pick(x);
                  document.querySelector("form")?.scrollIntoView();
                }}
              >
                編輯與核對
              </button>
            </p>
          </div>
        ))}
    </>
  );
}

function Other({ n, d, update }: Props & { n: number }) {
  const [word, set] = state("");
  if (TEACHER && (n === 3 || n === 10))
    return (
      <>
        {TEACHER ? (
          <>
            <p>依期中初稿整理，實際辦理日期、出席與原件仍待核對。</p>
            <input
              placeholder="搜尋月份、主題或場次"
              aria-label="搜尋場次"
              value={word}
              onChange={(e) => set(e.target.value)}
            />
            {sessions
              .filter((x) => (x.title + x.month + x.id).includes(word))
              .map((x) => (
                <details className="panel" key={x.id}>
                  <summary>
                    <em>{x.id}</em>
                    {x.month}　{x.title}
                  </summary>
                  <p>{x.status}</p>
                  {n === 3 && (
                    <p>
                      建議流程　引起動機 10 分鐘、原理 20 分鐘、實作 25
                      分鐘、證據討論 20 分鐘、反思 15 分鐘。
                    </p>
                  )}
                  <p>
                    應備資料　簡報、影片、教案、學習單、解答、照片、簽到與反思。
                  </p>
                  {d.records
                    .filter((r) => r.topic === x.id)
                    .map((r) => (
                      <p key={r.id}>
                        {r.id} · {r.kind} · {r.version} · {r.license} ·{" "}
                        {status[r.review_status]}
                      </p>
                    ))}
                  {!d.records.some((r) => r.topic === x.id) && <p>證據待補</p>}
                  <a href="#m12">前往證據庫 →</a>
                </details>
              ))}
            <p>{internal[2]}</p>
          </>
        ) : (
          <p>規劃八場教師社群。場次細節與教材待教師核准後公開。</p>
        )}
      </>
    );
  if (TEACHER && n === 12)
    return (
      <>
        {TEACHER && <Registry d={d} update={update} />}
        <h2>文獻審查進度</h2>
        <p>
          原交付包 29 筆來源入口。Stage E 另整理 50 筆文獻與 40
          項查核紀錄，詳見交付資料夾。正式教師審查尚未完成。
        </p>
        <h2>待核對項目</h2>
        {holds.map((x, i) => (
          <p key={x}>
            H{String(i + 1).padStart(2, "0")}　{x}
          </p>
        ))}
      </>
    );
  if (n === 9)
    return (
      <>
        <p>
          觀察一株植物，選一片葉子，試著寫下你看見的細節。不要填寫姓名或學號。
        </p>
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            save("觀察筆記", Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          {[
            "你想知道什麼？",
            "你預測會有什麼變化？為什麼？",
            "你看到了什麼？記下時間、數量和單位。",
            "哪些紀錄支持你的想法？還缺哪些資料？",
          ].map((x) => (
            <label key={x}>
              {x}
              <textarea name={x} />
            </label>
          ))}
          <button>下載觀察筆記</button>{" "}
          <button type="button" onClick={() => print()}>
            列印
          </button>
        </form>
      </>
    );
  if (n === 6)
    return (
      <>
        <section className="botany">
          <img src={sundew} alt="毛氈苔風格植物插畫" />
          <h2>先觀察，再調整</h2>
          <p>
            先核對物種，再記錄水源、光照位置和葉片變化。每次只改一項條件，保留原始讀值。
          </p>
          <small>AI 示意圖，不能用於辨識物種。</small>
        </section>
        <section className="panel">
          <h3>觀察日誌</h3>
          <p>
            同時記下水樣來源與校正編號。沒有紀錄時保留空值，避免把缺測誤當成零。物種專屬的溫度、光量及介質處方待查。
          </p>
          <a href="#m08">開啟環境觀察與生長紀錄 →</a>
        </section>
      </>
    );
  if (TEACHER && n === 11)
    return (
      <>
        <p>研究成果待核對。目標出席率 80%、組週完整率 85%、有效配對 20 人。</p>
        <a href="#m02">查看報告中的實績與缺測說明 →</a>
      </>
    );
  return (
    <section className="panel">
      <b>待查證</b>
      <p>
        {
          (
            {
              4: "30 種候選植物待逐種查核分類、棲地與媒體授權。",

              6: "光照、溫度、水質與介質需要依物種核對。",
              7: "12 項探究活動尚待教師實測與審查。",
            } as Record<number, string>
          )[n]
        }
      </p>
      <a href="#m12">查看待核對清單 →</a>
    </section>
  );
}
function App() {
  const [n, go] = state(route),
    [menu, toggle] = state(false),
    [d, change] = state(defaults);
  const [modelId, pickModel] = state(0);
  const [initial, begin] = state<Trial>({ plant: "", index: -1 });
  const [mounted, mount] = state(route() === 8);
  const [visited, visit] = state(route() === 7);
  useEffect(() => {
    if (n === 8) mount(true);
    if (n === 7) visit(true);
  }, [n]);

  const update = (patch: Partial<Data>) =>
    change((old) => ({ ...old, ...patch }));
  useEffect(() => {
    window.onhashchange = () => {
      go(route());
      toggle(false);
      window.scrollTo(0, 0);
    };
  }, []);
  return (
    <>
      <header>
        <button
          aria-label="選單"
          aria-expanded={menu}
          onClick={() => toggle(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
        南科綠手指
      </header>
      <aside className={menu ? "open" : ""}>
        <a className="logo" href="#m01">
          <Sprout size={36} />
          南科綠手指
        </a>
        <nav>
          {names.map((x, i) => {
            const Icon = icons[i];
            return (
              <React.Fragment key={x}>
                {[0, 3, 8].includes(i) && (
                  <small>
                    {i === 0
                      ? TEACHER
                        ? "計畫總覽"
                        : "學習導覽"
                      : i === 3
                        ? "植物實驗室"
                        : "學習與研究"}
                  </small>
                )}
                <a
                  onClick={() => toggle(false)}
                  href={href(i + 1)}
                  aria-current={n === i + 1 ? "page" : undefined}
                >
                  <Icon size={19} />
                  {x}
                </a>
              </React.Fragment>
            );
          })}
        </nav>
        {TEACHER && (
          <a className="hold" href="#m12">
            <ClipboardCheck size={19} />
            待核對清單　10
          </a>
        )}
      </aside>
      <main>
        <div className="top">
          <span>南科實中國小部　 /　 {names[n - 1]}</span>
          <b>{TEACHER ? "教師工作版 · 離線" : "公開教材版"}</b>
        </div>
        {TEACHER && [2, 3, 10, 12].includes(n) && (
          <div className="notice tools">
            資料僅暫存在本頁，關閉前請至<a href="#m12">文獻與管理</a>
            下載私人備份。
          </div>
        )}
        {n !== 1 && <h1>{names[n - 1]}</h1>}
        {n === 1 ? (
          <Home />
        ) : n === 2 ? (
          <Report d={d} update={update} />
        ) : n === 10 || (!TEACHER && [3, 11, 12].includes(n)) ? (
          <>
            <Learning
              key={n}
              page={n}
              start={(index) => {
                begin({ plant: "", index });
                location.hash = href(7);
              }}
            />
            {TEACHER && n === 10 && <Other n={n} d={d} update={update} />}
          </>
        ) : n === 4 ? (
          <Atlas
            view={(i) => {
              pickModel(i);
              location.hash = href(5);
            }}
            start={(p, i) => {
              begin({ plant: p.name, index: i });
              location.hash = href(7);
            }}
          />
        ) : n === 5 ? (
          <Mechanism
            first={modelId}
            start={(t) => {
              begin(t);
              location.hash = href(7);
            }}
          />
        ) : n === 7 || n === 8 ? null : (
          <Other key={n} n={n} d={d} update={update} />
        )}
        {mounted && (
          <div hidden={n !== 8}>
            <Station visible={n === 8} />
          </div>
        )}
        {visited && (
          <div hidden={n !== 7}>
            <Inquiry initial={initial} />
          </div>
        )}
        <footer>
          115 科教計畫 084　·　教材 1.1　·　
          <a href="#m12">{TEACHER ? "10 項待核對" : "文獻與延伸閱讀"}</a>
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

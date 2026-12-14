import { useEffect, useRef, useState, useMemo } from "react";
import { Rack, zones } from "./rack";
import {
  checked,
  csv,
  parse,
  demo,
  download,
  metrics,
  units,
  labels,
  quality,
  sources,
  stamp,
  type Reading,
  type Metric,
} from "./sensor";
import { init } from "echarts/core";
import { LineChart } from "echarts/charts";
import { use } from "echarts/core";
import { LegendComponent, DataZoomComponent } from "echarts/components";
import { Expand, Database, FileUp, History, Activity } from "lucide-react";
import "./station.css";
use([LineChart, LegendComponent, DataZoomComponent]);
declare const TEACHER: boolean;
const identifier = (i: number) => "M0" + (i + 1);
const show = (r?: Reading) =>
  !r
    ? "待補"
    : r.value === null
      ? "缺測"
      : r.value + " " + (r.unit === "C" ? "°C" : r.unit);
function Chart({ rows, metric }: { rows: Reading[]; metric: Metric }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    const chart = init(el.current, undefined, { renderer: "svg" });
    const seriesName = (r: Reading) =>
      [r.zone_id, sources[r.source], r.device_id, r.sensor_id]
        .filter(Boolean)
        .join(" · ");
    const series = [...new Set(rows.map((r) => seriesName(r)))].map((name) => ({
      name,
      type: "line",
      lineStyle: { width: metric === "ph" ? 0 : 2 },
      smooth: false,
      symbolSize: 7,
      showSymbol: true,
      connectNulls: false,
      showAllSymbol: true,
      data: rows
        .filter((r) => name === seriesName(r))
        .map((r) => [
          Date.parse(r.observed_at),
          r.quality_flag === "valid" ? r.value : null,
        ]),
    }));
    chart.setOption({
      color: ["#28745b", "#ba6844", "#5f77aa", "#8b4b81"],
      animation: false,
      legend: { type: "scroll" },
      tooltip: {
        trigger: "axis",
        renderMode: "richText",
        axisPointer: {
          label: {
            formatter: (p: any) => stamp(new Date(p.value).toISOString()),
          },
        },
      },
      grid: { left: 54, right: 25, top: 55, bottom: 72 },
      xAxis: {
        type: "time",
        axisLabel: {
          hideOverlap: true,
          formatter: (n: number) =>
            stamp(new Date(n).toISOString()).slice(5, 16).replace(" ", "\n"),
        },
      },
      yAxis: { type: "value", name: units[metric], scale: true },
      dataZoom: [{ type: "slider", showDetail: false, height: 15, bottom: 5 }],
      series,
    });
    const o = new ResizeObserver(() => chart.resize());
    o.observe(el.current);
    return () => {
      o.disconnect();
      chart.dispose();
    };
  }, [rows, metric]);
  return (
    <div
      ref={el}
      style={{ height: 300 }}
      role="img"
      aria-label={labels[metric] + "時序圖，逐筆數值見下方資料表"}
    />
  );
}
type Requester = (path: string, data?: unknown) => Promise<any>;
function Notebook({ rows, api }: { rows: Reading[]; api: Requester }) {
  const [text, set] = useState<string[]>(Array(11).fill("")),
    [evidence, lock] = useState<Reading[] | null>(null),
    [msg, say] = useState(""),
    [versions, save] = useState<any[]>([]),
    [photos, attach] = useState<string[]>([]);
  const prompt = [
    "M01　你想比較什麼？",
    "初答與預測理由",
    "M09　改變什麼？哪些條件維持相同？",
    "M13　影像編號與可見特徵",
    "M19　哪段時間的資料支持你的想法？",
    "修訂主張",
    "支持的數值與單位",
    "推理與其他可能解釋",
    "M25　下次會改變什麼？",
    "人工生長紀錄（日期、葉數、新籠數、高度與單位）",
    "教師評閱與回饋",
  ];
  const hints = evidence
    ? [
        evidence.some((r) => r.source === "simulated")
          ? "哪些數值來自模型？能否用它描述真實植株？"
          : "讀值是否有校正紀錄？",
        evidence.some((r) => r.quality_flag !== "valid")
          ? "哪個時間點缺測或待核？"
          : "取樣間隔是否相同？",
        new Set(evidence.map((r) => r.zone_id)).size > 1
          ? "共用燈具與空氣會怎樣影響比較？"
          : "有沒有第二個條件可比較？",
        /造成|一定|導致|因為/.test(text[1])
          ? "還有哪些因素可以解釋這個變化？"
          : "哪兩筆讀值能支持你的判斷？",
      ]
    : [];
  const entry = {
    version: 1,
    answers: Object.fromEntries(prompt.map((x, i) => [x, text[i]])),
    evidence,
    hints,
    photos,
  };
  function field(i: number) {
    return (
      <label key={i}>
        {prompt[i]}
        <textarea
          readOnly={!!evidence && i < 3}
          value={text[i]}
          onChange={(e) =>
            set(text.map((x, j) => (j === i ? e.target.value : x)))
          }
        />
      </label>
    );
  }
  return (
    <section className="panel">
      <h2>AI-SIM 探究筆記</h2>
      <p>
        使用本機規則提問，無外部生成式
        AI。請勿填入個資或上傳人物影像。原始照片只在本頁預覽，備份保留檔名與註記。
      </p>
      {[0, 1, 2].map(field)}
      {!evidence ? (
        <button
          disabled={!text.slice(0, 3).every((x) => x.trim()) || !rows.length}
          onClick={() => lock(rows)}
        >
          鎖定初答與目前 {rows.length} 筆證據
        </button>
      ) : (
        <>
          <p>已鎖定 {evidence.length} 筆。變更圖表不影響本次證據。</p>
          <div className="guide">
            {hints.map((h) => (
              <p key={h}>{h}</p>
            ))}
          </div>
          {field(3)}
          <label>
            選取植物照片
            <input
              type="file"
              multiple
              accept="image/png,image/jpeg"
              onChange={(e) => {
                const a = [...(e.target.files || [])];
                attach(a.map((x) => x.name));
                const box = document.getElementById("plantphotos")!;
                box.replaceChildren();
                for (const f of a) {
                  const img = new Image();
                  img.alt = "植物觀察照片";
                  img.src = URL.createObjectURL(f);
                  img.onload = () => URL.revokeObjectURL(img.src);
                  box.append(img);
                }
              }}
            />
          </label>
          <div id="plantphotos" />
          {field(9)}
          {field(4)}
          <h3>M24　主張、證據與推理</h3>
          {[5, 6, 7].map(field)}
          <p>
            {!text[5].trim()
              ? "請提出一個可檢查的主張。"
              : !evidence.some(
                    (r) =>
                      r.value !== null &&
                      r.quality_flag === "valid" &&
                      text[6].includes(String(r.value)) &&
                      text[6].includes(r.unit),
                  )
                ? "請核對是否引用有效數值及表中單位。"
                : !text[7].trim()
                  ? "請說明數據如何支持主張。"
                  : "已填寫三項，數據引用與因果推論仍須人工評閱。"}
          </p>
          {field(8)}
          {TEACHER && field(10)}
          <div className="bar">
            <button
              onClick={() =>
                download("探究筆記.json", JSON.stringify(entry, null, 2))
              }
            >
              下載證據與筆記
            </button>
            {TEACHER && (
              <button
                onClick={async () => {
                  try {
                    say("已追加版本 " + (await api("/notebook", entry)).id);
                  } catch {
                    say("請先以本機服務開啟並輸入教師金鑰。");
                  }
                }}
              >
                追加本機版本
              </button>
            )}
            <button
              onClick={() => {
                if (confirm("已備份本次筆記？清空後開始新任務。")) {
                  lock(null);
                  set(Array(11).fill(""));
                  attach([]);
                  say("");
                }
              }}
            >
              新任務
            </button>
          </div>
        </>
      )}
      {TEACHER && (
        <button
          onClick={async () => {
            try {
              save(await api("/notebook"));
              say("已讀取最近 100 版以內的筆記");
            } catch {
              say("請先連接本機服務");
            }
          }}
        >
          讀取本機歷程
        </button>
      )}
      <p role="status">{msg}</p>
      {versions.map((v) => (
        <p key={v.id}>
          <button
            onClick={() => download(v.id + ".json", JSON.stringify(v, null, 2))}
          >
            {stamp(v.time)}　下載版本
          </button>
        </p>
      ))}
    </section>
  );
}
const local =
  location.protocol === "http:" &&
  ["127.0.0.1", "localhost"].includes(location.hostname);
export function Station({ visible }: { visible: boolean }) {
  const [data, set] = useState<Reading[]>([]),
    [cursor, seek] = useState(0),
    [active, pick] = useState(0),
    [metric, measure] = useState<Metric>("temperature"),
    [compare, pair] = useState(-1),
    [msg, say] = useState("尚未連線"),
    [mode, change] = useState("未載入"),
    [auto, poll] = useState(false),
    [play, run] = useState(false),
    [secret, key] = useState(""),
    [old, legacy] = useState(""),
    [bindings, bind] = useState<string[][]>([]),
    [from, lower] = useState(""),
    [to, upper] = useState("");
  const epoch = useRef(0),
    container = useRef<HTMLDivElement>(null);
  const dates = [...new Set(data.map((r) => r.observed_at))];
  const current = dates[cursor] || "";
  const all = data.filter((r) => r.observed_at <= current);
  const rows = useMemo(
    () =>
      data.filter(
        (r) =>
          r.observed_at <= current &&
          [zones[active], zones[compare]].includes(r.zone_id) &&
          r.metric === metric,
      ),
    [data, current, active, compare, metric],
  );
  const latest = (k: Metric) =>
    all
      .filter(
        (r) =>
          r.zone_id === zones[active] &&
          r.metric === k &&
          r.quality_flag !== "duplicate",
      )
      .at(-1);
  const sensor = latest(metric);
  const api: Requester = async (path, body) => {
    if (!local || !secret)
      throw Error("請用 station.py 在本機開啟並輸入教師金鑰");
    const response = await fetch(path, {
      method: body ? "POST" : "GET",
      body: body ? JSON.stringify(body) : undefined,
      headers: {
        Authorization: "Bearer " + secret,
        ...(path === "/legacy" ? { "X-Teacher": "Bearer " + old } : {}),
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok)
      throw Error("服務回應 " + response.status + "，請檢查認證、格位與欄位");
    return response.json();
  };
  function load(a: Reading[], name: string, info = "") {
    set(a);
    change(name);
    run(false);
    seek(Math.max(0, new Set(a.map((r) => r.observed_at)).size - 1));
    say(
      info ||
        a.length +
          " 筆 · " +
          a.filter((r) => r.quality_flag !== "valid").length +
          " 筆待核或缺測",
    );
  }
  function stop() {
    epoch.current++;
    poll(false);
    run(false);
  }
  async function refresh(compat = false) {
    const token = ++epoch.current;
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", new Date(from + ":00+08:00").toISOString());
      if (to) params.set("to", new Date(to + ":59+08:00").toISOString());
      if (from && to && from > to) throw Error("起點不得晚於終點");
      const a = await api(compat ? "/legacy" : "/api/v1/readings?" + params);
      const z = await api("/api/v1/zones");
      if (token !== epoch.current) return;
      bind(z.bindings);
      load(
        checked(a.readings),
        compat ? "舊版 API" : "本機 API",
        a.truncated
          ? "只顯示最近一萬筆，請縮小時間區間"
          : compat
            ? "舊版最多 500 筆，未套用日期篩選"
            : "API 已回應 · " + a.readings.length + " 筆，設備在線狀態待核",
      );
    } catch (e) {
      if (token === epoch.current) {
        poll(false);
        say("連線失敗，保留前次資料。" + String(e));
      }
    }
  }
  useEffect(() => {
    if (!auto || !visible) return;
    refresh();
    const id = setInterval(() => refresh(), 15000);
    return () => {
      clearInterval(id);
      epoch.current++;
    };
  }, [auto, visible, secret, from, to]);
  useEffect(() => {
    if (!play || !visible) return;
    if (cursor >= dates.length - 1) {
      run(false);
      return;
    }
    const id = setTimeout(() => seek(cursor + 1), 800);
    return () => clearTimeout(id);
  }, [play, cursor, visible]);
  return (
    <div className="station" ref={container}>
      <div className="statusline">
        <strong>{mode}</strong>
        <span role="status">{msg}</span>
        <button
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : container.current?.requestFullscreen?.()
          }
        >
          <Expand />
          投影
        </button>
      </div>
      <div className="bar tools">
        <button
          onClick={() => {
            stop();
            load(demo(), "教學模擬");
          }}
        >
          <Activity />
          載入模擬
        </button>
        <label className="upload">
          <FileUp />
          讀取 CSV
          <input
            aria-label="讀取 CSV"
            type="file"
            accept=".csv"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              stop();
              try {
                load(parse(await f.text()), "CSV 檔案");
              } catch (err) {
                say("未變更資料。" + String(err));
              }
              e.target.value = "";
            }}
          />
        </label>
        <button
          disabled={!data.length}
          onClick={() => download("九格環境紀錄.csv", csv(data))}
        >
          下載 CSV
        </button>
        <button
          onClick={() => {
            stop();
            load([], "未載入", "尚未連線");
            key("");
            legacy("");
            bind([]);
          }}
        >
          清空讀值
        </button>
      </div>
      {TEACHER && (
        <details className="panel tools">
          <summary>本機感測站 · 讀取、設備登錄及人工輸入</summary>
          <p>
            以 station.py
            開啟教師版。瀏覽器只連本機，金鑰不會寫入備份。設備接收與教師授權分開。
          </p>
          <label>
            教師金鑰
            <input
              type="password"
              autoComplete="off"
              value={secret}
              onChange={(e) => {
                stop();
                key(e.target.value);
              }}
            />
          </label>
          <div className="grid">
            <label>
              從（臺灣時間）
              <input
                type="datetime-local"
                value={from}
                onChange={(e) => lower(e.target.value)}
              />
            </label>
            <label>
              至
              <input
                type="datetime-local"
                value={to}
                onChange={(e) => upper(e.target.value)}
              />
            </label>
          </div>
          <div className="bar">
            <button
              onClick={() => {
                stop();
                refresh();
              }}
            >
              <Database />
              讀取本機
            </button>
            <button
              onClick={() => {
                stop();
                poll(!auto);
              }}
            >
              {auto ? "停止更新" : "每 15 秒更新"}
            </button>
          </div>
          <details>
            <summary>既有 AI-SIM · 讀取 8000 埠</summary>
            <label>
              舊版教師憑證
              <input
                type="password"
                value={old}
                onChange={(e) => legacy(e.target.value)}
              />
            </label>
            <button
              onClick={() => {
                stop();
                refresh(true);
              }}
            >
              讀取舊站資料
            </button>
          </details>
          <p>
            格位 {zones[active]} · 對應 {identifier(active)} / A0{active + 1}
            ，請按現場標記核對。
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              try {
                if (
                  !confirm(
                    "登錄後，該格原裝置與此裝置先前的安裝區間將在指定時間結束。繼續？",
                  )
                )
                  return;
                await api("/bind", {
                  device_id: d.get("device"),
                  zone_id: zones[active],
                  installed_at: d.get("date") + ":00+08:00",
                });
                await refresh();
              } catch (err) {
                say(String(err));
              }
            }}
          >
            <div className="grid">
              <label>
                裝置編號
                <input name="device" required />
              </label>
              <label>
                安裝時間（臺灣）
                <input name="date" type="datetime-local" required />
              </label>
            </div>
            <button>登錄本格裝置</button>
          </form>
          {bindings
            .filter((b) => b[1] === zones[active])
            .map((b) => (
              <p key={b[2]}>
                {b[0]}　{stamp(b[2])} ～ {b[3] ? stamp(b[3]) : "使用中"}
              </p>
            ))}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const d = Object.fromEntries(new FormData(e.currentTarget));
              try {
                await api("/api/v1/ingest/readings", {
                  ...d,
                  device_id: "manual-" + zones[active],
                  source: "manual",
                  metric,
                  unit: units[metric],
                  zone_id: zones[active],
                  value: d.value === "" ? null : Number(d.value),
                  observed_at: d.observed_at + ":00+08:00",
                });
                await refresh();
              } catch (err) {
                say(String(err));
              }
            }}
          >
            <h3>
              人工紀錄 · {labels[metric]} · {zones[active]}
            </h3>
            <div className="grid">
              <label>
                時間（臺灣）
                <input name="observed_at" type="datetime-local" required />
              </label>
              <label>
                數值（{units[metric]}）
                <input type="number" step="any" name="value" />
              </label>
              <label>
                樣品編號
                <input name="sample_id" required={metric === "ph"} />
              </label>
              <label>
                校正編號
                <input name="calibration_ref" required={metric === "ph"} />
              </label>
              <label>
                缺測原因
                <input name="missing_reason" />
              </label>
            </div>
            <button>追加人工紀錄</button>
          </form>
        </details>
      )}
      <p>
        <b>架上顯示 {labels[metric]}　</b>
        <small>
          綠點代表此格有數值，不表示裝置在線。格號為預設對照，實際位置待核。
        </small>
      </p>
      <div className="stationgrid">
        <Rack
          readings={zones.map((z) => {
            const r = all
              .filter(
                (r) =>
                  r.zone_id === z &&
                  r.metric === metric &&
                  r.quality_flag !== "duplicate",
              )
              .at(-1);
            return r
              ? r.quality_flag === "valid"
                ? show(r)
                : r.value === null
                  ? "缺測"
                  : "待核"
              : "";
          })}
          active={active}
          onPick={(k) => {
            pick(k);
            if (k === compare) pair(-1);
          }}
          has={zones.map((z) =>
            all.some((r) => r.zone_id === z && r.value !== null),
          )}
        />
        <div className="meter">
          <em>
            第 {Math.floor(active / 3) + 1} 層　/　
            {["左", "中", "右"][active % 3]}格
          </em>
          <select
            value={active}
            aria-label="選擇格位"
            onChange={(e) => {
              pick(+e.target.value);
              if (+e.target.value === compare) pair(-1);
            }}
          >
            {zones.map((z, i) => (
              <option key={z} value={i}>
                {identifier(i)}　·　{z}　·　A0{i + 1}
              </option>
            ))}
          </select>
          {metrics.map((m) => {
            const r = latest(m);
            return (
              <button
                key={m}
                aria-pressed={metric === m}
                onClick={() => measure(m)}
              >
                <span>
                  {labels[m]}
                  <small>
                    {r
                      ? sources[r.source] + " · " + quality[r.quality_flag]
                      : "尚無紀錄"}
                  </small>
                </span>
                <strong>{show(r)}</strong>
              </button>
            );
          })}
          <small>
            {sensor
              ? "取樣 " +
                stamp(sensor.observed_at) +
                (sensor.observed_at < current ? "（先前取樣）" : "") +
                " · " +
                sensor.device_id +
                " · " +
                (sensor.missing_reason || sensor.calibration_ref || "校正待核")
              : "選取格位與指標。燈光及植株圖案不代表現場狀況。"}
          </small>
        </div>
      </div>
      <section className="panel">
        <h2>時間回放 · {labels[metric]}</h2>
        <div className="bar">
          <button
            disabled={dates.length < 2}
            onClick={() => {
              stop();
              if (cursor === dates.length - 1) seek(0);
              run(!play);
            }}
          >
            <History />
            {play ? "暫停" : "回放"}
          </button>
          {current ? stamp(current) + " 臺灣時間" : "尚無時間點"}
        </div>
        <input
          type="range"
          aria-label="歷史時間點"
          min={0}
          max={Math.max(0, dates.length - 1)}
          value={cursor}
          onChange={(e) => {
            stop();
            seek(+e.target.value);
          }}
        />
        <label>
          加選比較格位
          <select value={compare} onChange={(e) => pair(+e.target.value)}>
            <option value="-1">只看本格</option>
            {zones.map(
              (z, k) =>
                k !== active && (
                  <option key={k} value={k}>
                    {z}
                  </option>
                ),
            )}
          </select>
        </label>
        {rows.length > 0 && <Chart rows={rows} metric={metric} />}
        <p>
          水樣 pH
          只標記取樣點。不同探頭分開繪製。各指標保留回放當下最近一筆，取樣時刻可能不同。圖表只畫通過格式檢查的值。明列缺測處斷線，未上報的間隔不代表連續監測。共享空氣及燈具的格位不能當作獨立處理複本。
        </p>
        <details>
          <summary>檢視原始紀錄（{rows.length}）</summary>
          <div className="readtable">
            <table>
              <thead>
                <tr>
                  {[
                    "取樣時間",
                    "格位",
                    "數值",
                    "裝置",
                    "探頭",
                    "來源",
                    "狀態",
                    "樣品",
                    "校正",
                    "缺測原因",
                    "接收時間（原時區）",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows
                  .slice(-200)
                  .reverse()
                  .map((r, i) => (
                    <tr key={i}>
                      {[
                        stamp(r.observed_at),
                        r.zone_id,
                        show(r),
                        r.device_id,
                        r.sensor_id,
                        sources[r.source],
                        quality[r.quality_flag],
                        r.sample_id,
                        r.calibration_ref,
                        r.missing_reason,
                        r.received_at,
                      ].map((v, j) => (
                        <td key={j}>{v || "—"}</td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          表格最多顯示最近 200 筆。
        </details>
      </section>
      <Notebook rows={rows} api={api} />
      <p>
        照度 lux 不直接換算 PPFD。環境 CO₂ 不等於淨光合作用速率。pH
        為取樣讀數。此頁沒有自動控制或養護處方。
      </p>
    </div>
  );
}

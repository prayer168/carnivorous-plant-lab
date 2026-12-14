import Papa from "papaparse";
export const units = {
  temperature: "C",
  humidity: "%",
  light: "lux",
  co2: "ppm",
  ph: "pH",
};
export const labels = {
  temperature: "氣溫",
  humidity: "相對濕度",
  light: "照度",
  co2: "CO₂",
  ph: "水樣 pH",
};
export type Metric = keyof typeof units;
export const metrics = Object.keys(units) as Metric[];
export const sources = {
  measured: "設備上報",
  manual: "人工輸入",
  simulated: "教學模擬",
  unknown: "來源待核",
};
export type Source = keyof typeof sources;
export const quality: Record<string, string> = {
  valid: "通過格式檢查",
  missing: "缺測",
  suspect: "待核",
  uncalibrated: "校正或樣品待核",
  out_of_range: "超出檢查範圍",
  clock_skew: "時間異常",
  duplicate: "重複",
};
export type Reading = {
  zone_id: string;
  device_id: string;
  observed_at: string;
  received_at: string;
  metric: Metric;
  value: number | null;
  unit: string;
  source: Source;
  quality_flag: string;
  calibration_ref: string;
  sample_id: string;
  missing_reason: string;
  sensor_id: string;
  id: string;
};
export const headers = [
  "zone_id",
  "device_id",
  "observed_at",
  "metric",
  "value",
  "unit",
  "source",
  "quality_flag",
  "calibration_ref",
  "sample_id",
  "missing_reason",
  "sensor_id",
  "received_at",
  "id",
];
export function normalize(raw: any, index = 0): Reading {
  const fail = (why: string): never => {
    throw Error("第 " + (index + 1) + " 筆 · " + why);
  };
  const zone_id = String(raw.zone_id || raw.module_id || "").replace(
    /^[AM]/,
    "Z",
  );
  if (!/^Z0[1-9]$/.test(zone_id)) fail("格位應為 Z01–Z09、A01–A09 或 M01–M09");
  const metric =
    (
      {
        illuminance: "light",
        relative_light: "light",
        relative_humidity: "humidity",
      } as Record<string, string>
    )[raw.metric] || (raw.metric as Metric);
  if (!metrics.includes(metric as Metric)) fail("未知指標");
  const unit = raw.unit === "°C" ? "C" : raw.unit === "lx" ? "lux" : raw.unit;
  if (units[metric as Metric] !== unit)
    fail("單位應為 " + units[metric as Metric]);
  const when = raw.observed_at || raw.timestamp || "";
  if (
    typeof when !== "string" ||
    !/^(?!0000)\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(
      when,
    ) ||
    !Number.isFinite(Date.parse(when)) ||
    new Date(when.slice(0, 10)).toISOString().slice(0, 10) !== when.slice(0, 10)
  )
    fail("請檢查量測日期、時間及時區");
  const observed_at = new Date(when).toISOString();
  const src = raw.source || raw.origin;
  const source: Source = ["measured", "manual", "simulated"].includes(src)
    ? src
    : src === "device_simulator"
      ? "simulated"
      : "unknown";
  const device_id = String(raw.device_id || raw.sensor_id || "").trim();
  if (!device_id) fail("缺少裝置識別碼");
  if (
    raw.value != null &&
    ((typeof raw.value !== "string" && typeof raw.value !== "number") ||
      (String(raw.value).trim() &&
        !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(
          String(raw.value).trim(),
        )))
  )
    fail("數值格式錯誤");
  const value =
    raw.value == null || String(raw.value).trim() === ""
      ? null
      : Number(raw.value);
  if (
    value !== null &&
    (!Number.isFinite(value) || typeof raw.value === "boolean")
  )
    fail("數值格式錯誤");
  let q = raw.quality_flag || raw.quality || "valid";
  const calibration_ref = String(
      raw.calibration_ref || raw.calibration_id || "",
    ).trim(),
    sample_id = String(raw.sample_id || "").trim();
  if (!Object.hasOwn(quality, q)) q = "suspect";
  if (
    value !== null &&
    (q === "missing" || String(raw.missing_reason || "").trim())
  )
    fail("缺測時數值須留空");
  if (value === null) q = "missing";
  else if (
    (metric === "humidity" && (value > 100 || value < 0)) ||
    (metric === "ph" && (value < 0 || value > 14)) ||
    (["co2", "light"].includes(metric) && value < 0) ||
    (metric === "temperature" && value < -273.15)
  )
    q = "out_of_range";
  else if (Date.parse(when) > Date.now() + 300000) q = "clock_skew";
  else if (
    q === "valid" &&
    ((source === "measured" && !calibration_ref) ||
      (metric === "ph" && (!sample_id || !calibration_ref)))
  )
    q = "uncalibrated";
  else if (source === "unknown" && q === "valid") q = "suspect";
  return {
    zone_id,
    device_id,
    observed_at,
    received_at: String(raw.received_at || ""),
    metric: metric as Metric,
    unit,
    value,
    source,
    quality_flag: q,
    calibration_ref,
    sample_id,
    missing_reason: String(
      raw.missing_reason || (value === null ? "未提供原因" : ""),
    ),
    sensor_id: String(raw.sensor_id || ""),
    id: String(
      raw.id ||
        [
          zone_id,
          device_id,
          raw.sensor_id || "",
          metric,
          observed_at,
          sample_id,
          source,
        ].join("/"),
    ),
  };
}
export function checked(rows: any[]) {
  const seen = new Set<string>();
  return rows
    .map((raw, i) => {
      const r = normalize(raw, i),
        key = [
          r.zone_id,
          r.device_id,
          r.sensor_id,
          r.metric,
          r.observed_at,
          r.source,
          r.sample_id,
        ].join("|");
      if (seen.has(key)) r.quality_flag = "duplicate";
      seen.add(key);
      return r;
    })
    .sort((a, b) => a.observed_at.localeCompare(b.observed_at));
}
export function parse(csv: string) {
  const data = Papa.parse(csv.trim(), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (x) => x.trim(),
  });
  if (data.errors.length || !data.data.length)
    throw Error("CSV 空白或欄位不完整");
  return checked(data.data);
}
export function download(name: string, text: string) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + text], { type: "text/plain;charset=utf-8" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export function csv(rows: Reading[]) {
  return Papa.unparse(
    {
      fields: headers,
      data: rows.map((r) => headers.map((k) => r[k as keyof Reading])),
    },
    { escapeFormulae: true },
  );
}
export function demo() {
  const rows = [];
  for (let i = 0; i < 9; i++)
    for (let h = 0; h < 24; h++) {
      const sun = Math.max(0, Math.sin((Math.PI * (h - 6)) / 12)),
        heat = Math.max(0, Math.sin((Math.PI * (h - 8)) / 12));
      const v = {
        temperature: +(20 + heat * 7 + i * 0.16).toFixed(1),
        humidity: Math.round(82 - heat * 20 - i * 0.4),
        light: Math.round((8400 - 310 * i) * sun),
        co2: Math.round(515 - 65 * sun + 2 * i),
        ph: 5.3 + i * 0.1,
      };
      for (const metric of metrics) {
        if (metric === "ph" && h !== 10) continue;
        const gap = h === 11 && i === 0 && metric === "temperature";
        rows.push({
          zone_id: "Z0" + (i + 1),
          device_id: "DEMO-" + i,
          observed_at:
            "2026-10-15T" + String(h).padStart(2, "0") + ":00:00+08:00",
          metric,
          value: gap ? null : +v[metric].toFixed(2),
          unit: units[metric],
          source: "simulated",
          sample_id: metric === "ph" ? "DEMO-" + i : "",
          calibration_ref: "DEMO",
          missing_reason: gap ? "示範斷線" : "",
        });
      }
    }
  return checked(rows);
}
export function stamp(t: string) {
  return new Date(t).toLocaleString("sv-SE", {
    timeZone: "Asia/Taipei",
    hour12: false,
  });
}

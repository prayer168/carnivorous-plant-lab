# AI-SIM 智慧栽培實驗室｜Stage E
2026-12-14　南科綠手指 · 國小高年級

## 一節課的操作
1. 在首頁按「智慧栽培實驗室」，或進入 #m08。先看未連線畫面。選「載入模擬」，873 筆虛擬紀錄包含一個缺測點。資料不會自動進入資料庫。
2. 點選 M01，切換正面、俯視、側面、單格剖面。架上數字對應所選指標，右邊顯示一格的五項資料。植物圖、燈光和水位是裝飾與結構示意，不表示真實物種、燈態或水位。灰點表示該時間以前尚無數值。
3. 選氣溫，比較 M01 和 M04。拖動歷史時間，觀察 11 時的缺口。改看照度，找出最高時刻，與氣溫比較。模擬程式假設氣溫延後兩小時，不能推論實際教室必然如此。相同光源下三格及共用空氣的九格都不是獨立處理複本。
4. 在探究筆記填問題、初答與控制變因，鎖定目前證據。後續切換回放時刻不會改寫鎖定資料。根據提示寫下觀察、影像編號、量測與 CER（主張、證據、推理）。提問依本機規則產生，沒有雲端模型。數值檢查只提示字串是否存在，教師仍需逐項評閱。
5. 下載筆記與 CSV，再開始新任務。筆記不保存照片原件，只留檔名與人工描述。請用不含個資的圖檔名。設備紀錄與筆記分開保存。按「清空讀值」不會刪除已鎖定的筆記或資料庫。匯出含證據的檔案限授權使用。

## 三種啟動方式
- 離線時用 Chrome 開啟單檔 HTML。可查看教材、載入 CSV、模擬與下載筆記。網頁重新整理後本頁暫存會消失。
- 教師本機接收時，請將 station.py、uplink.py、sample.csv 與 01_教師工作版.html 放在同一受控的本機目錄。安裝 Python 3.11 以上即可，不需其他套件。執行下列指令。

```powershell
python station.py
```

開啟 http://127.0.0.1:8765/#m08，展開「本機感測站」，在教師金鑰欄貼入本次啟動印出的 Teacher 值。不要在投影中展示金鑰。Device 只供資料上傳。兩者預設重啟更換，勿放入前端或 Git。資料庫預設在家目錄 .plant-station/lab.sqlite3。可用 STATION_DB 指向其他受控本機路徑。關閉伺服器後再複製資料庫備份。資料庫未加密，僅供授權教師專機，沒有多人帳號或學生分權。
- 在原始碼目錄可執行 npm ci 和 npm run build 產出 dist/publicsite/index.html。完整內部包支援 npm run teacher。接收器優先提供教師產物。公開版不顯示教師操作入口。

## 現場資料介接
建議先用 microSD 或廠商電腦端匯出。sample.csv 全部是示範，不能改為實測標籤。實際欄位請由廠商轉成下列格式。網頁「讀取 CSV」只在記憶體預覽。要追加到 SQLite，先在教師版選擇正確格位，輸入裝置 ID、首次安裝時間。更換裝置時用新 ID 並指定實際切換時間。早於生效時間、格位不符、已停用設備的 measured 資料會被拒絕。

第二個 PowerShell 視窗中設定裝置金鑰，只在這個程序使用。

```powershell
$env:STATION_DEVICE = Read-Host 'Device'
python uplink.py sample.csv
```

上傳成功後按「讀取本機」。即時接收可將廠商端逐行輸出的 UTF-8 JSON 管線傳給 python uplink.py，每行一筆，教師版選每 15 秒更新。重送同一訂單不會重複寫入。連線錯誤自動重試三次，失敗後用原檔重送。未接設備時不會假裝上線。服務僅綁定 127.0.0.1，沒有開放 LAN、網際網路或硬體控制，ESP32 必須透過同機接收程式或檔案交換。不包含未定型號的韌體、雲端服務或廠商私有通訊協定。

| 欄位 | 說明 |
|---|---|
| zone_id | Z01–Z09，上層左至右再往下。硬體 M01、交付包 A01 與 Z01 依序暫對應，安裝須核實。網頁 CSV 可辨識三種前綴。上傳程式用 Z。 |
| device_id / sensor_id | 板號必填，另可保留感測元件序號 |
| observed_at | 例如 2026-12-14T09:00:00+08:00，伺服器另記 received_at，以 UTC 保存。介面採臺灣時間，手動時間篩選套用本機資料。 |
| metric / unit | temperature / C、humidity / %、light / lux、co2 / ppm、ph / pH。照度不能直接轉 PPFD，空氣 CO₂ 不代表淨光合作用。 |
| source | measured、manual、simulated 分開；舊站 device_simulator 標示模擬，未知來源待核。來源是上報宣告，不能單靠文字認定真實性。 |
| value / missing_reason | 數值或 null；CSV 缺測留空，接收器要求原因，零是有效數字。 |
| quality_flag | valid、missing、out_of_range、suspect、uncalibrated、duplicate、clock_skew。格式通過不代表儀器已認證。異常包含濕度越界、照度或濃度負值、時間超前五分鐘等。水樣 pH 0–14 為本課檢查範圍。 |
| calibration_ref / sample_id | 實測保留校正紀錄編號；pH 另需水樣編號。依儀器文件核對兩點校正與水溫，不用氣溫代替水溫。 |
| idempotency_key | 可自訂唯一鍵，預設按裝置、探頭、格位、時間、指標、來源及樣品去重。內容衝突整批拒絕。 |

## API 與限制
- 另支援交付規格的教師端 GET /v1/modules、GET /v1/readings?module_id=A01 及 POST /v1/readings。傳入單筆 module_id、timestamp、metric、unit、value、sensor_id、origin 和 quality。可帶 device_id、calibration_id、sample_id、missing_reason。板號省略時按探頭號檢查綁定。A01 對應 Z01，依序至 A09。單位沿用上表，不接受無單位相對亮度當作 lux。
- 時間使用含時區的 ISO 日期時間，網頁以毫秒分辨取樣。缺測請勿填數字，量測數字請勿附缺測原因。換探頭時請記錄新序號。水樣酸鹼值以離散點呈現。
- GET /api/v1/zones 返回格位與安裝歷程。POST /bind 使用 zone_id、device_id、installed_at。GET /api/v1/readings 可用 zone_id、from、to，最多一萬筆。POST /api/v1/ingest/readings 接單筆或 readings 陣列，最多一千筆，接收器每批原子寫入。uplink.py 每五百筆送一批。POST /notebook 追加筆記版本，GET /notebook 讀取最近一百版。
- 同一台電腦若已執行舊版 AI-SIM 於 8000 埠，輸入舊版授權值後可讀最近 500 筆。此路徑只讀，不轉寫舊站。舊版原本只有四種指標，CO₂ 交由新版服務。不要在共用機器上啟動未知來源的上游服務。
- 所有 API 均要求 Authorization Bearer。Teacher 可讀寫，Device 僅能上傳。個別裝置的身分認證及硬體驗收仍需現場完成。投影只顯示教學內容，勿暴露金鑰、私人檔案路徑或學生紀錄。
- 驗收需核對現場九格對照、裝置時鐘、實際型號、校正證明、標準液、水樣、記憶卡重送與斷線補傳。舊安裝圖與廠商 V2 差異以現場清單為準。任何真實的長期栽培結論須有獨立觀察及適當比較。

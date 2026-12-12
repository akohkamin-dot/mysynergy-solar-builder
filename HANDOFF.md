# My Synergy 太陽能套餐自選組裝器 — AI 交接文件

- **專案名稱**：My Synergy 太陽能套餐自選組裝器（mysynergy-solar-builder）
- **文件日期**：2026-12-12
- **目前版本**：v2.1（UX 與無障礙修整版）
- **目前狀態**：功能已完成，以私人預覽頁發布，**尚未部署到正式網站**
- **讀者**：接手這個專案的 AI 或工程師。讀完這份文件，應該能 (a) 繼續修改現有程式，或 (b) 從零重新生成一模一樣的專案。

---

## 0. 給接手 AI 的最重要事項（先讀這段）

1. **不要部署到正式環境。** 委託人原話：「不要部署到正式環境，先給我看過。」任何上線動作都要先問委託人。
2. **所有價格都是 `null`**，畫面顯示「價格待定 / Price TBD / Harga belum ditetapkan」。不要自己編價格。
3. **所有元件資料只放在一個檔案**：`src/config/components.ts`。改價格、加規格、調估算參數都只改這裡。
4. **三種語言**：中文（zh，預設）、English（en）、Bahasa Melayu（ms）。`src/i18n/dict.ts` 用 `typeof zh` 型別鎖住，新增 key 時三組都要加，否則 TypeScript 編譯會失敗。
5. **給一般人看的數字一律是「估算」**，畫面上要標「估算」。白話成果（省多少錢、停電撐多久）是這個產品的核心價值，因為委託人回饋過：「小白根本看不懂發電能用多久」。
6. **要尊重 `prefers-reduced-motion`**：所有掉落、彈跳、電流動畫在「減少動態」模式下都要改成淡入或停止。
7. **原始碼**：Google Drive 的 **Handoffs** 資料夾裡有完整原始碼壓縮檔 `2026-12-12-solar-builder-source.zip`（與本文件 `2026-12-12-solar-builder-project-handoff.md` 放在一起，不含 `node_modules` 和 `dist`）。解壓後執行 `npm install && npm run dev` 即可。原始本機資料夾**沒有 git**，也沒有遠端 repo。

---

## 1. 產品是什麼

這是馬來西亞太陽能公司 **My Synergy** 的客戶自選報價工具，概念參考「自己組漢堡」的點餐網站。客戶依序：

1. **選案件類型**：住家（約 3–15 kWp）或公司廠房（約 50–500 kWp）。
2. **輸入每月電費**，可以按「幫我配一套」，依電費自動配好一套系統。
3. **加減元件**：太陽能板、逆變器、電池、控制器與監控。元件依規格分組並排序。
4. 元件會**帶著重力和彈跳掉進深色舞台**：板子掉到屋頂上，設備落在地面。舞台上的數字即時更新。
5. 看到**白話成果**：每月約省 RM、電費覆蓋 %、停電可撐多久、大太陽時能同時開哪些電器、一天的電從哪來。
6. 按「取得報價」，會出現 toast 和元件飛進報價單圖示的動畫，接著開啟報價單摘要。摘要可以複製成文字。

這是純前端工具，**沒有後端、沒有資料庫、沒有送出表單、沒有登入或付款**。已加入報價單的配置會寫進瀏覽器 `localStorage`（鍵名 `mysynergy.solarBuilder.quotes.v1`），重新整理後還原；「清空重新組」會清掉這份清單。正在組裝、尚未按「取得報價」的草稿仍只留在記憶體。讀取時會丟掉壞掉的 JSON、未知元件 id，並把數量收成非負整數。私密瀏覽或容量滿了就略過儲存，不讓頁面當掉。

---

## 2. 技術棧與指令

| 項目 | 版本 / 設定 |
|---|---|
| 建置工具 | Vite 5.4.11（`base: './'`，開發埠 5173） |
| UI | React 18.3.1 + TypeScript 5.6.3（strict） |
| 樣式 | Tailwind CSS 3.4.15 + PostCSS + autoprefixer |
| 動畫 | Framer Motion 11.11.17（根元件包 `<MotionConfig reducedMotion="user">`） |
| 字型 | Google Fonts：Bricolage Grotesque（標題、數字）+ Noto Sans TC（內文、中文） |
| Node | 開發機器使用 v24 |

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # tsc -b && vite build → dist/
npm run preview   # 預覽打包結果
npm test          # Vitest 單元測試（計算、三語文案、元件資料）
```

Claude Code 桌面版的預覽設定在 `.claude/launch.json`，設定名稱是 `solar-builder`（執行 `npm run dev`，port 5173）。

`package.json` 的 dependencies 只有 `framer-motion`、`react`、`react-dom`。devDependencies 有 `@types/react`、`@types/react-dom`、`@vitejs/plugin-react`、`autoprefixer`、`postcss`、`tailwindcss`、`typescript`、`vite`、`vitest`。

---

## 3. 檔案結構（約 3,000 行）

```
customize-solar/
├─ index.html                 lang="zh-Hant"、theme-color #0B1426、Google Fonts 連結
├─ package.json / vite.config.ts / tsconfig.json
├─ tailwind.config.js / postcss.config.js
├─ README.md                  給委託人看的：怎麼改價格、加規格、估算公式
├─ HANDOFF.md                 本文件
├─ .claude/launch.json        預覽伺服器設定
├─ dist/                      最近一次 build 的輸出
└─ src/
   ├─ main.tsx                StrictMode → MotionConfig(reducedMotion="user") → LanguageProvider → App
   ├─ App.tsx                 版面、狀態串接、送出與飛入流程、手機成果抽屜 ImpactSheet
   ├─ index.css               Tailwind、focus ring、.tnum、pv-cell、動畫 keyframes、電費滑桿
   ├─ config/components.ts    ★ 唯一資料來源：型別、元件、常數、估算參數、電器清單
   ├─ lib/calc.ts             summarize()、gainPerTap()、fmtGain()、round()、formatMoney()
   ├─ lib/impact.ts           computeImpact()、recommend()、fmtTime()
   ├─ lib/useCountUp.ts       數字跳動 hook
   ├─ state/useBuild.ts       useReducer：caseType、qty、bill、quotes；報價清單同步 localStorage
   ├─ state/quoteStorage.ts   讀寫 `mysynergy.solarBuilder.quotes.v1`，並清掉壞資料
   ├─ i18n/dict.ts            zh / en / ms 三組文案（全文見附錄 A）
   ├─ i18n/LanguageContext.tsx  useT() → { lang, setLang, t, l }
   └─ components/
      ├─ Header.tsx           Logo、LangToggle（中 / EN / BM）、QuoteButton（數量徽章）
      ├─ CaseSelect.tsx       第一步：住家 / 廠房兩張大卡片，各配 SVG 插畫
      ├─ BillInput.tsx        電費數字輸入 + 滑桿 + 「幫我配一套」
      ├─ Stage.tsx            深色舞台：白話 KPI、Scene、警告、ApplianceRow、GainPops
      ├─ Scene.tsx            SVG 場景（440×250）：房子 / 廠房、屋頂板子、設備、電流
      ├─ ApplianceRow.tsx     電器解鎖列（遊戲化）
      ├─ ImpactPanel.tsx      24 小時時間軸、停電可撐多久、「怎麼估算的？」；匯出 useFmtHours
      ├─ ComponentGrid.tsx    各類別元件清單、「建議」徽章、手機類別分頁 CategoryTabs
      ├─ ComponentCard.tsx    單一元件卡：規格、價格、增益晶片、+/− 步進器
      ├─ GainPop.tsx          「+0.47 kW」浮動數字；useGainText
      ├─ CheckoutBar.tsx      固定底部結帳條（白話摘要 + CTA）
      ├─ QuoteSummary.tsx     報價單 modal（表格 + 複製文字）
      ├─ FlyToCart.tsx        小板子沿弧線飛進報價單圖示
      ├─ Toast.tsx            底部提示
      └─ Icon.tsx             自繪 SVG 圖示（電器 + 類別），不用 emoji
```

---

## 4. 資料模型：`src/config/components.ts`

### 4.1 型別

```ts
export type Lang = 'zh' | 'en' | 'ms';
export type L10n = { zh: string; en: string; ms: string };
export type CaseType = 'residential' | 'commercial';
export type Category = 'panel' | 'inverter' | 'battery' | 'controller';

export interface SolarComponent {
  id: string;                 // 唯一
  category: Category;
  cases: CaseType[];          // 出現在哪些案件
  name: L10n;
  specLabel: L10n;            // 卡片上的規格晶片
  specs: { watt?: number; kw?: number; kwh?: number }; // 板子用 watt、逆變器用 kw、電池用 kwh
  tier: number;               // 同類別排序，小的在前；板子 tier>1 在屋頂上用琥珀色邊框
  price: number | null;       // 每 unit 價格（RM）；null = 價格待定
  unit: L10n;                 // 片 / 台 / 組
  maxQty: number;
  step?: number;              // 每按一次 +/− 加減幾個（廠房板子 10）
  exclusive?: boolean;        // 同類別只能選一種型號（選新的會換掉舊的）
}
```

### 4.2 全域常數

| 常數 | 值 | 用途 |
|---|---|---|
| `CURRENCY` | `'RM'` | 貨幣符號 |
| `PEAK_SUN_HOURS` | `3.5` | 日發電 = kWp × 3.5（馬來西亞平均） |
| `INVERTER_OVERSIZE_RATIO` | `1.3` | 板子 kWp > 逆變器 kW × 1.3 時顯示提醒；也用來挑「建議」逆變器 |
| `PEAK_DERATE` | `0.85` | 大太陽時實際輸出 = 標稱瓦數 × 0.85 |
| `BATTERY_USABLE` | `0.9` | 電池可用深度 |
| `SOLAR_HOURS` | `[8, 18]` | 太陽能主要供電時段 |
| `AIRCON_KW` | `1.2` | 一台 1.5HP 冷氣，用來算「可同時開幾台冷氣」 |
| `CATEGORY_ORDER` | panel, inverter, battery, controller | 類別順序 |
| `OPTIONAL_CATEGORIES` | battery, controller | 卡片標題旁顯示「選配」 |

### 4.3 案件類型 `CASE_TYPES`

| 案件 | kwpRange（建議範圍） | panelsPerTile（舞台一格代表幾片板） | roofSlots | roofCols |
|---|---|---|---|---|
| residential 住家 | [3, 15] | 1 | 30 | 10 |
| commercial 廠房 | [50, 500] | 10 | 80 | 16 |

### 4.4 元件清單（全部 `price: null`）

**住家 Residential**

| id | 類別 | 名稱（zh） | specs | tier | maxQty | 其他 |
|---|---|---|---|---|---|---|
| res-panel-550 | panel | 單晶太陽能板 550W | watt 550 | 1 | 30 | 單位：片 |
| res-panel-620 | panel | 高效單晶太陽能板 620W（N 型） | watt 620 | 2 | 30 | |
| res-inv-hybrid-5/8/10/12 | inverter | 混合式逆變器 5 / 8 / 10 / 12kW | kw | 1–4 | 1 | **exclusive**（住家只裝一台）；單位：台 |
| res-bat-5/10/15 | battery | 磷酸鐵鋰電池 5 / 10 / 15kWh | kwh | 1–3 | 10 | **不是 exclusive**，可以混搭疊加；單位：組 |
| res-ctrl-mppt | controller | MPPT 充電控制器（60A） | – | 1 | 2 | |
| res-ctrl-monitor | controller | Wi-Fi 監控模組（手機 App） | – | 2 | 1 | |

**廠房 Commercial**

| id | 類別 | 名稱（zh） | specs | tier | maxQty | 其他 |
|---|---|---|---|---|---|---|
| com-panel-620 | panel | 單晶太陽能板 620W | watt 620 | 1 | 800 | step 10 |
| com-panel-700 | panel | 雙面發電太陽能板 700W（TOPCon） | watt 700 | 2 | 800 | step 10 |
| com-inv-string-50/100/150 | inverter | 組串式逆變器 50 / 100 / 150kW（三相） | kw | 1–3 | 8 | 可多台並聯 |
| com-bat-50/100/200 | battery | 商用儲能櫃 50 / 100 / 200kWh | kwh | 1–3 | 10 | 可混搭；單位：台 |
| com-ctrl-meter | controller | 智慧電表（三相雙向） | – | 1 | 4 | |
| com-ctrl-monitor | controller | 廠房監控系統（雲端 + 告警） | – | 2 | 1 | |

逆變器和電池在程式裡用 `[5, 8, 10, 12].map(...)` 這種寫法一次產生好幾個規格。若要不同規格不同價格，可以用查表：`price: INV_PRICE[kw] ?? null`。三語名稱都寫在每一筆的 `{ zh, en, ms }` 欄位裡。

### 4.5 白話估算參數 `IMPACT`

| 欄位 | 住家 | 廠房 | 意義 |
|---|---|---|---|
| tariff | 0.50 | 0.45 | 估算電價 RM/kWh |
| defaultBill | 300 | 20,000 | 電費輸入預設值（RM） |
| billRange | [80, 1500] | [3000, 150000] | 滑桿範圍 |
| billStep | 10 | 500 | 滑桿每格 |
| dayShare | 0.4 | 0.75 | 白天（8am–6pm）用電佔全天比例 |
| backupBasicKw | 0.5 | 20 | 停電時的基本用電 |
| backupHeavyKw | 1.7 | 80 | 基本用電 + 冷氣（住家）或 + 生產設備（廠房） |

### 4.6 電器解鎖清單 `APPLIANCES`（耗電依序累加）

**住家**：10 盞 LED 燈 0.1 → 冰箱 0.15 → 電視 0.1 → 3 台風扇 0.15 → 洗衣機 0.5 → 冷氣（1.5HP）1.2 → 第二台冷氣 1.2 → 電熱水器 3.0 → 電動車充電 7.0 kW

**廠房**：廠房照明 5 → 辦公室冷氣 15 → 電腦與伺服器 6 → 冷藏室 20 → 空壓機 30 → 生產線 75 → 電動貨車充電 50 → 第二條生產線 75 → 中央冷氣系統 120 kW

每一項都有 `icon`（IconName：bulb, fridge, tv, fan, washer, aircon, heater, ev, compressor, gear）和三語名稱。類別圖示 `CATEGORY_ICON`：panel / inverter / battery / controller。

輔助函式：`COMPONENT_BY_ID`（id → 元件），`componentsFor(caseType, category)`（過濾後依 tier 排序）。

---

## 5. 計算邏輯

### 5.1 `summarize(caseType, qty)`（`lib/calc.ts`）→ `Summary`

- `items`：數量 > 0 的元件，依類別順序再依 tier 排序；每列 `subtotal = price × qty`，價格是 null 時 subtotal 也是 null。
- `kwp = Σ(watt × qty) / 1000`
- `inverterKw = Σ(kw × qty)`，`batteryKwh = Σ(kwh × qty)`（不同型號直接加總）
- `dailyKwh = kwp × PEAK_SUN_HOURS`
- `peakKw = kwp × PEAK_DERATE`；有逆變器時取 `min(上式, inverterKw)`
- `total`：**所有**已選元件都有價格時才是數字，否則是 `null`
- `warnings`（舞台頂部只顯示第一個）：
  - `noInverter`：有板子但沒有逆變器
  - `oversize`：`kwp > inverterKw × 1.3`
  - `range`：kWp 超出該案件的 kwpRange

### 5.2 `gainPerTap(comp)` — 每按一次 + 增加多少

- 板子（n = step）：`peak = watt×n/1000×0.85` kW、`daily = watt×n/1000×3.5` kWh/天
- 電池：`store = kwh×n` kWh
- 逆變器：`output = kw×n` kW
- `fmtGain(v)`：≥100 取整數，≥10 取 1 位小數，否則取 2 位小數

### 5.3 `computeImpact(summary, caseType, monthlyBill)`（`lib/impact.ts`）→ `Impact`

```
usageKwh   = bill / tariff                       // 每月用電
monthlyKwh = dailyKwh × 30                       // 每月發電
savingsRm  = min(monthlyKwh, usageKwh) × tariff  // 不會超過電費
coverage   = min(1, monthlyKwh / usageKwh)

// 電器解鎖：依序累加，夠 peakKw 就解鎖
unlocked = 能塞進 peakKw 的前 N 項；next = 下一項 + 還差多少 kW
aircons  = floor(peakKw / 1.2)

usableKwh    = batteryKwh × 0.9
backupBasicH = usableKwh / backupBasicKw
backupHeavyH = usableKwh / backupHeavyKw

// 24 小時時間軸
nightLen     = 24 − (18 − 8) = 14
dailyUse     = usageKwh / 30
dayUse       = dailyUse × dayShare;  nightUse = dailyUse − dayUse
excess       = max(0, dailyKwh − dayUse)
stored       = min(usableKwh, excess)
eveningLoad  = nightUse / nightLen
batteryHours = min(nightLen, stored / eveningLoad)
batteryEnd   = 18 + batteryHours                 // 可能超過 24，代表撐到隔天凌晨
solarDayShare = min(1, dailyKwh / dayUse)
segments：沒有板子 → 全天 grid；
          有板子 → battery[0, 超過24的部分] → grid → solar[8,18] → battery[18, batteryEnd] → grid
```

### 5.4 `recommend(caseType, bill)` — 「幫我配一套」

1. 目標 kWp = `usage / (30 × 3.5)`，夾在 kwpRange 內。
2. 用該案件第一款（tier 1）板子：`n = ceil(target×1000 / watt / step) × step`，上限 maxQty。
3. 逆變器：需求 `kwp / 1.3`。在每一款裡找「台數 × kW」最小的組合（台數 ≤ maxQty）；容量相同時選台數少的。
4. 電池：目標 `夜間用電 × 0.7 / 0.9`。挑第一款 ≥ 目標的電池 1 組；都不夠時用最大款，取多組。
5. 監控：該類別最後一款（tier 最大）1 台。

### 5.5 `fmtTime(hour)`：18.5 → `6:30pm`，以 15 分鐘為單位，超過 24 會繞回隔天。`useFmtHours()`：≥48 小時顯示「X 天」，≥10 小時取整數，否則取 1 位小數。

### 5.6 已驗證的數字（改公式後請用這些回歸測試）

- 住家 10 × 550W → 5.5 kWp，19.25 kWh/天
- 住家電費 RM 300 →「幫我配一套」→ 11 × 550W、5kW 逆變器、10kWh 電池、Wi-Fi 監控 → 6.05 kWp、覆蓋 100%、電池撐到約 4:30am、停電基本用電 18 小時
- 混搭 5kWh + 15kWh × 2 = 35kWh → 基本用電約 2.6 天、含冷氣約 19 小時
- 廠房電費 RM 20,000 → 427.8 kWp、7 × 50kW 逆變器
- 暫時把價格都改成 RM 1,000 時，總價會正常顯示並跳動（RM 253,000），測完已改回 null

這些數字由 `npm test` 回歸鎖定（`src/lib/calc.test.ts`、`src/lib/impact.test.ts`）。

---

## 6. 狀態管理：`state/useBuild.ts`

```ts
State = { caseType: CaseType | null; qty: Record<id, number>; bill: number; quotes: QuoteEntry[] }
QuoteEntry = { id: number; caseType; qty; bill }
```

| Action | 行為 |
|---|---|
| `setCase` | 換案件時清空 qty，電費設成該案件的 defaultBill；`null` 回到第一步 |
| `inc` | 加 step，上限 maxQty；元件是 exclusive 且原本數量為 0 時，刪掉同類別其他型號 |
| `dec` | 減 step，到 0 時刪除該 key |
| `setQty` | 整包替換（「幫我配一套」用） |
| `setBill` | 設定電費 |
| `clear` | 清空 qty（不刪已存報價） |
| `startOver` | 清空 qty，並清空已存報價清單（記憶體與 localStorage） |
| `addQuote` | 把目前配置存成新的 QuoteEntry，放在陣列最前面（id = 目前最大 id + 1） |

`useBuild` 啟動時用 `loadQuotes()` 還原報價清單，之後 `quotes` 一變就寫回 `localStorage`（空清單則 `removeItem`）。寫入包在 try/catch 裡。只存已加入報價單的配置，不存目前正在組的草稿，也不存客戶個資。

---

## 7. 介面與版面

### 7.1 Header（sticky，高 64px，`bg-mist/90` + backdrop-blur）
左側是 Logo（深色圓角方塊，裡面是琥珀色太陽 + 屋頂折線）、app 名稱（sm 以上才顯示）和「預覽版」徽章；點擊會回到第一步。右側是「更換案件」（sm 以上）、三段語言切換（選中的那段用 `layoutId` 滑動的深色膠囊），以及報價單按鈕（數量徽章每次加入時會彈跳）。

### 7.2 第一步 CaseSelect
大標題「這套系統要裝在哪裡？」（4xl / sm:6xl），下面一句說明，再下面兩張卡片（sm 以上並排）。卡片上半是 navy 底的 SVG 插畫（房子或鋸齒屋頂廠房，屋頂上有板子），下半是名稱、描述、「約 3–15 kWp」琥珀徽章和右箭頭圓鈕。卡片會依序淡入上移。

### 7.3 組裝頁版面
- **桌機 lg 以上**：兩欄 `grid-cols-[1.1fr_1fr]`。
  - 左欄 sticky，高度 `100vh − 64 − 84`，放 Stage。
  - 右欄依序是 BillInput、ImpactPanel、h1 案件名稱、ComponentGrid（底部留 pb-40 給結帳條）。
- **手機**：頂部 sticky 區塊放 Stage（44vh，最小 300px）和 CategoryTabs（類別快捷膠囊，點了會捲到該區）。下面是 BillInput、案件名稱 +「更換案件」，再來是 ComponentGrid。ImpactPanel 在手機上不直接顯示，點底部結帳條的資訊區會打開 **ImpactSheet** 底部抽屜。

### 7.4 Stage（舞台，`rounded-[26px]`、漸層 ink → navy → dusk、白字）
1. **白話 KPI**（`aria-live="polite"`）：
   - 左邊：「每月約省」+「估算」標籤，下面是大字琥珀色「RM xxx」（count-up 動畫，34px / sm:5xl）。再下一行小字「系統大小 X kWp，每天約發 Y kWh 電」，旁邊有 ⓘ popover 解釋 kWp。
   - 右邊（寬 112 / 150px）：「電費覆蓋」百分比和進度條（scaleX spring），以及「停電可撐」X 小時；沒有電池時顯示「加電池才有」。
2. **Scene**（見 7.5）。沒有板子時，中間顯示「從元件清單加入太陽能板，開始組裝。」
3. **警告條**：amber-soft 底、深色字，浮在場景頂部。
4. 廠房案件左下角顯示「每格 = 10 片板」。
5. **ApplianceRow**（見 7.6）。
6. **GainPops**：總數值變化時在舞台中間冒出「大太陽 +0.47 kW」等；一次變超過 2 種數值時（例如按「幫我配一套」）不冒。

### 7.5 Scene.tsx（SVG viewBox 440×250，`xMidYMax meet`）
- **太陽**：右上角 (398, 34)，有徑向光暈（透明度隨 intensity 變化）、10 條光芒（`.sun-rays`，40 秒轉一圈）和實心圓 r=17。`intensity = min(1, kwp / 案件上限)`。
- **地面**：y=228，漸層 dusk → navy。
- **住家**：淺色牆、深色門、兩扇窗；系統通電時窗戶亮成 #F7C66A。**廠房**：三個捲門和一條長窗帶。
- **屋頂**：梯形四角座標（住家 tl[112,80] tr[262,80] bl[70,150] br[304,150]；廠房 tl[40,108] tr[298,108] bl[12,160] br[326,160]）。空格以虛線格子顯示。板子位置用**雙線性插值** `onRoof(u, v)` 算出透視四邊形，**從屋簷那一排開始鋪**。超出格數時右上角顯示「+N」琥珀徽章。
- **板子**：漸層填色、3 條格線；tier>1 用較深的漸層和琥珀邊框。掉落動畫是從 y−90 以 spring（stiffness 360、damping 14、mass 0.9）落下；移除時往上淡出。
- **設備**（地面右側 equipX）：
  - 控制器：最多 3 個小方盒，疊在逆變器上方。
  - 逆變器：最多畫 3 台，超過顯示「×N」；落地時有 scaleY 壓扁回彈。指示燈在有電流時是綠色，否則是琥珀色。下方標示總 kW。
  - **電池櫃**：所有電池組數合成一座櫃子，最多畫 10 格，超過顯示「×N」。每格內的琥珀電量條在充電時會脈動（`.charge`）。下方標示總 kWh。
- **電流**：有板子**而且**有逆變器時，畫三條琥珀虛線（`.flow` 用 stroke-dashoffset 流動）：屋頂 → 逆變器、逆變器 → 房子，有電池時再加逆變器 → 電池。流速 `2.2 − 1.7 × intensity` 秒。
- 場景的 SVG 是 `aria-hidden`，資訊都由 KPI 文字提供。文字 fontSize 11。

### 7.6 ApplianceRow（遊戲化解鎖）
標題「大太陽時可同時開」，右邊顯示「N 台冷氣」。下面一排 9 個電器圖示按鈕：解鎖的是琥珀色並加光環，未解鎖的是灰色；剛解鎖的圖示會放大 1.3 倍再回彈。新解鎖時頂部彈出「解鎖：冷氣（1.5HP）！」琥珀膠囊，1.7 秒後消失。點圖示會在下方說明列顯示「冷氣（約 1.2 kW）：大太陽時可以開／再加板子就能開」；沒點時說明列顯示「下一個：X，還差 Y kW」、「清單上的電器全部可以同時開」或「加入太陽能板…」。

### 7.7 BillInput
白底卡片。內容依序：
- 標題「你每月電費大概多少？」。
- 小字「以每度電 RM 0.50 估算，每月約用 600 kWh」。
- 右上角大字 RM 數字輸入框，寬度隨數字長度變化，離開欄位時會夾回範圍內。
- 自訂滑桿 `.bill-range`：琥珀色已填段用 `--pct` 控制；拇指是深色圓、琥珀色邊。
- 深色「幫我配一套」按鈕，旁邊一句說明。按下後跳 toast「已依電費配好一套」。

### 7.8 ImpactPanel
- 「一天的電從哪來」：24 小時三色條（太陽能是琥珀色、電池是 #3A63B8 藍、TNB 是灰色），寬度以 spring 變化。區段寬度 >11% 時才顯示文字。下方刻度 12am / 6am / 12pm / 6pm / 12am。
- 一句白話說明，依情況選用：dayNone、dayNoBattery、dayAllNight（batteryHours ≥ 13.9）、dayBattery（「電池讓你用到 4:30am 才需要用 TNB 的電」）。白天自給不足時再補一句 dayPartial。
- 「停電時可以撐多久」：基本用電和加開冷氣（或生產設備）兩種情況的時數；沒有電池時顯示 backupNone（沒有電池的話，停電時太陽能系統會依安全規定自動停止）。
- `<details>`「這些數字怎麼估算的？」：列出電價、日照、0.85、白天佔比、電池 90%，最後加免責說明（正式報價以現場勘查為準）。

### 7.9 ComponentGrid / ComponentCard
- 每個類別區塊包含：深色圓角方塊裡的琥珀色類別圖示、類別名稱、「選配」（電池和控制器）、一句提示。住家逆變器的提示是「選一台，容量要配合板子。」，廠房是「可以多台並聯。」。
- 逆變器會自動加「建議」徽章，條件是最小但 ≥ `kwp / 1.3` 的那一款；都不夠時給最大款。
- 卡片內容：
  - 名稱 + 徽章。
  - 規格晶片 + 價格（價格待定，或「RM x / 片」）。
  - 「每加 1 片」+ 增益晶片（amber-soft 底、amber-deep 字）。電池卡另有藍色晶片「停電 +X 小時」（`kwh × 0.9 / backupBasicKw`）。
  - 右側 +/− 步進器：44px 圓鈕，數字換值時上下滾動，按下時從步進器冒出小號 GainPop。
  - 已選的卡片加 2px 琥珀色外框。

### 7.10 CheckoutBar（固定底部，白色半透明 + blur，含 safe-area）
- 左側白話摘要：「每月約省 RM 180」（粗體），後接「覆蓋 85% 電費」和「停電撐 18 小時」。第二行顯示「預估總價 RM x」（count-up），沒有價格時顯示「價格待定」。手機上還有「看成果 ›」，整塊是按鈕，點了開啟 ImpactSheet。
- 右側琥珀色 CTA：全部有價格時顯示「加入報價單」，否則顯示「取得報價」。手機上最寬 46%。沒選元件時 disabled。

### 7.11 送出流程（App.tsx `submit`）
1. dispatch `addQuote`。
2. 從舞台位置射出 3–7 個 `pv-cell-hi` 小板子，沿弧線飛到報價單按鈕（0.75 秒、每個錯開 0.05 秒）。
3. 結束後報價單徽章彈跳，toast 顯示「已加入報價單」，0.45 秒後開啟 QuoteSummary。
4. 減少動態模式下跳過飛入動畫，直接開啟摘要。

### 7.12 QuoteSummary（modal，手機從底部滑出）
- 標題「你的系統配置」，每一套配置包含：
  - 深色三格數據：系統容量、預估日發電、電池儲能。
  - 白話成果：每月約省 RM、覆蓋 %、停電可撐。
  - 表格：元件、數量、小計。最後一列總價，沒有價格時顯示「價格待定」。
- 舊配置半透明顯示在下面。
- 按鈕：「複製配置」（純文字摘要寫進剪貼簿，成功後顯示「已複製」）、「繼續調整」、「清空重新組」（清掉目前數量和已存報價，並刪除 localStorage 裡的清單）。
- 開啟時焦點移到關閉鈕；Esc 可以關閉；開啟期間鎖住 body 捲動。
- `onClose` 必須用 `useCallback`，否則 effect 會重跑。

---

## 8. 視覺設計規範

**Tailwind 色票**

| token | hex | 用途 |
|---|---|---|
| ink | #0B1426 | 主文字、深色按鈕、舞台頂端 |
| navy | #13203A | 舞台中段、插畫底 |
| dusk | #1D2D4F | 舞台底端、地面 |
| roof | #2A3A5C | 屋頂、未亮的窗 |
| amber | #F5A524 | 品牌強調色：太陽、CTA、大數字、電流 |
| amber.deep | #9A5B00 | 淺底上的琥珀文字（為了對比度從 #C97A0E 加深） |
| amber.soft | #FDF1DA | 徽章、警告、已選步進器的底色 |
| mist | #F2F4F7 | 頁面底色 |
| line | #DCE2EA | 邊框、TNB 區段 |
| slate | #5B6B82 | 次要文字 |

- 其他色：電池藍 #3A63B8、電池晶片 #E6ECF8 / #2B4C94、板子漸層 #4A74C9 → #21438A（tier 2 用 #35589F → #152C66）、通電窗光 #F7C66A、逆變器綠燈 #5FD39A。
- 字型：`font-display` 是 "Bricolage Grotesque", "Noto Sans TC"；`font-sans` 是 "Noto Sans TC"。數字一律加 `.tnum`（等寬數字）。
- 圓角：舞台和 modal 26px，卡片 22px 或 2xl，按鈕全圓。
- 用色原則：只在「每月省 RM」大數字和電流這兩處大膽用琥珀色，其他地方保持安靜。圖示全部自繪 SVG，**不用 emoji**。
- 無障礙：
  - focus-visible 時顯示 2px 琥珀色外框。
  - 觸控目標 ≥ 44px。
  - 所有圖示按鈕都有 aria-label。
  - 會變動的數字放在 `aria-live` 區塊。
  - 對話框加 `role="dialog"` 和 `aria-modal`。
  - 375px 寬時不能有橫向捲動。
- 動畫：
  - Framer Motion spring 為主。
  - CSS keyframes 有 `flow`（1.2 秒）、`spin`（40 秒）、`charge`（1.6 秒）。
  - `@media (prefers-reduced-motion: reduce)` 時停用這三個 CSS 動畫；Framer Motion 透過 `MotionConfig reducedMotion="user"` 加 `useReducedMotion()` 處理。

---

## 9. 多語系

- `src/i18n/dict.ts`：`const zh = {...}`、`const en: typeof zh`、`const ms: typeof zh`，匯出 `dict` 和 `DictKey`。大約 120 個 key。
- 佔位符寫成 `{name}`，用 `t('key', { name })` 取代。元件和電器名稱用 `l(L10n)` 取對應語言。
- `LanguageContext`：預設 zh，語言記在 `localStorage['mysynergy-lang']`（讀寫都包 try/catch），並同步設定 `<html lang>`（zh-Hant / en / ms）和 `document.title`。
- 有動態組 key 的地方：`cat_${category}`、`hint_${category}`、`hint_inverter_residential|commercial`、`backupBasic_${caseType}`、`backupHeavy_${caseType}`。
- 馬來語是 AI 翻譯，**上線前需要懂馬來語的同事校對**。為了不讓結帳條換行，有些字刻意縮短，例如 sumSave 'Jimat ~RM {v} sebulan'、kpiCover 'Liputan bil'、kpiBackup 'Sandaran'。
- 完整文案見**附錄 A**。

---

## 10. 發布 / 預覽

- **目前預覽連結**：https://claude.ai/artifact/DUUb5JWQuKJncnwihVSgax（Claude Artifact，第 3 版「v2.1 UX and accessibility pass」）
- 預設是私人的。要給外部的人看，委託人要在頁面右上角 **Share** 把權限改成「anyone with the link」。AI 無法代為設定。
- Artifact 的打包方式：
  1. `npm run build`。
  2. 把 `dist/assets/index-*.js` 和 `index-*.css` 複製成 `assets/app.js` 和 `assets/app.css`，放到發布資料夾。
  3. 準備發布用的 `solar-builder.html`，內容只有 `<title>`、Google Fonts 連結、`<link rel="stylesheet" href="assets/app.css">`、一段 `body{background:#F2F4F7}` 的 style、`<div id="root"></div>`、`<script type="module" src="assets/app.js"></script>`。Artifact 會自動包上 doctype 和 head，所以不寫。
  4. 用 Artifact 工具發布同一個 html 路徑，並帶上 `files` 對應這兩個 assets，網址就不會變。
- 發布資料夾放在 Claude session 的暫存區，可能已經被清掉。照上面步驟重建即可。
- **正式上線（需要委託人同意）**：`dist/` 是純靜態檔，可以放到 Netlify、Vercel、Cloudflare Pages 或任何靜態主機。`base: './'` 讓它在子路徑也能運作。

---

## 11. 專案歷程（委託人的需求演變）

1. **v1 初版需求**（已完成）：
   - 選案件 → 分組元件 → 舞台重力掉落 → 即時 kWp / kWh → 加入報價（toast + 飛入 + 摘要）。
   - 中 / EN、價格 null、sticky 結帳條、資料集中在一個檔案、深藍加琥珀配色、mobile-first、Framer Motion、reduced-motion、README。
2. **追加**：
   - 每個元件顯示增加多少（板子顯示大太陽峰值 kW，電池顯示 kWh）。
   - 新增馬來語。
   - 遊戲化增益彈出動畫。
   - 發布給其他人看。
3. **回饋第 2 輪**：
   - 「小白看不懂發電能用多久」→ 新增白話成果、電費輸入、幫我配一套、電器解鎖、24 小時時間軸、停電時數。
   - 「電池應該能混搭和疊加，上限 3 太低」→ 拿掉電池的 exclusive，maxQty 改成 10。
   - 「用美工 skill 美化」→ 重畫場景，加入電流、太陽光芒、電池櫃和類別圖示。
   - 委託人提供的 Muse 參考網頁有登入牆，打不開，所以沒有參考到。
4. **UI/UX 修整**（/ui-ux-pro-max）：
   - 對比度：amber.deep 加深。
   - 觸控目標 ≥ 44px，文字 ≥ 12px。
   - 焦點管理、aria。
   - 「怎麼估算的？」說明。
   - 電器圖示可點，點了顯示說明。
   - 手機類別分頁。
   - skill 自動產生的設計系統（綠色系、Syncopate 字型）不符合需求，而且缺中文字型，所以沒有採用。
5. **發布**：已發布 v3，委託人要自己在 Share 開啟公開連結。

---

## 12. 已知限制 / 待辦 / 建議下一步

**等委託人提供或確認的資料**
- [ ] 真實產品型號、規格、價格。目前全是示意規格，價格都是 null。
- [ ] 公司人員確認估算假設：電價 0.50 / 0.45、白天用電比例、停電負載、電器清單。
- [ ] 懂馬來語的人校對 ms 文案。
- [ ] 正式 logo 和品牌色（目前 Logo 是自繪示意圖）。

**功能缺口（要做之前先問委託人）**
- [ ] 報價單沒有送出管道：沒有後端，也沒有寄信或 WhatsApp。可以考慮「傳到 WhatsApp」連結或表單後端。
- [x] 已加入報價單的配置存在本機 `localStorage`（`mysynergy.solarBuilder.quotes.v1`），重新整理會還原；「清空重新組」會清掉。沒有後端，也沒有客戶資料表單。
- [x] 單元測試：`npm test`（Vitest）鎖定第 5.6 節的計算數字，並檢查三語文案 key／佔位符與元件資料。畫面（三種語言、375px、減少動態）仍靠人工在瀏覽器檢查。
- [ ] 沒有 git。建議接手第一步先 `git init` 並提交。
- [ ] 電價是單一費率，沒有 TNB 級距電價或 NEM / SELCO 等方案邏輯。
- [ ] 日發電只用固定 3.5 小時，沒有考慮屋頂方位、遮蔭或季節。

**修改時容易踩的坑**
- 新增 dict key 時三種語言都要加，否則 `tsc -b` 失敗，build 也會失敗。
- 在 ApplianceRow、Stage 這類有特殊空白的檔案，用腳本做字串錨點替換很容易對不上，請用精確的 Edit。
- 廠房 tier 1 的板子不要用深色的 hi 樣式，在深色舞台上會看不見。判斷條件是 `comp.tier > 1`。
- 屋頂格子必須從屋簷（最近的一排）開始鋪。
- 1024×768 時舞台高度很緊，所以 ImpactPanel 放在右欄，不放在舞台下面。
- 數字超過 100 的 kWh 用整數顯示，避免出現「1497.3」這種長數字。
- 傳給 modal 的 `onClose` 要用 `useCallback`。

---

## 13. 從零重建的步驟（如果拿不到原始碼）

1. `npm create vite@latest`（react-ts），安裝第 2 節列出的套件版本，設定 `base: './'`。
2. 照第 8 節設定 Tailwind 色票和字型，`index.html` 加入 Google Fonts。
3. 照第 4 節**逐字**建立 `config/components.ts`。
4. 照第 5 節實作 `calc.ts`、`impact.ts`，用第 5.6 節的數字驗證。
5. 照第 6 節實作 reducer，照附錄 A 建立 dict 和 LanguageContext。
6. 照第 7 節的順序做元件：Header → CaseSelect → Stage / Scene → ApplianceRow → BillInput → ImpactPanel → ComponentGrid / Card → CheckoutBar → 送出流程 → QuoteSummary。
7. 驗證：`npm run build` 零錯誤；三種語言都切換過；375px 不能有橫向捲動；開啟減少動態時動畫要停止；第 5.6 節的數字要吻合。

---

## 附錄 A：完整文案 `src/i18n/dict.ts`

```ts
/**
 * 所有介面文案。新增文案時，zh 和 en 兩邊都要加（少一邊 TypeScript 會報錯）。
 * All UI copy. Add every new key to both zh and en — TypeScript errors if one is missing.
 * {name} 這類大括號會被替換成變數 / {name} placeholders are replaced at runtime.
 */
const zh = {
  appName: 'My Synergy 太陽能自選',
  demo: '預覽版',
  langLabel: '切換語言 / Switch language / Tukar bahasa',

  chooseTitle: '這套系統要裝在哪裡？',
  chooseSub: '先選案件類型，我們會列出適合的元件規格。之後每個元件都可以自己加減。',
  residential: '住家',
  residentialDesc: '獨立式、半獨立式、排屋屋頂',
  commercial: '公司廠房',
  commercialDesc: '廠房、倉庫、商業大樓屋頂',
  rangeLabel: '約 {min}–{max} kWp',
  start: '開始組裝',
  changeCase: '更換案件',

  cat_panel: '太陽能板',
  cat_inverter: '逆變器',
  cat_battery: '電池',
  cat_controller: '控制器與監控',
  hint_panel: '板子數量決定系統容量。',
  hint_inverter_residential: '選一台，容量要配合板子。',
  hint_inverter_commercial: '可以多台並聯。',
  hint_battery: '晚上或停電時用電。可以不選。',
  hint_controller: '充電管理與即時監控。可以不選。',
  optional: '選配',
  stepNote: '每次 {step} {unit}',

  priceTbd: '價格待定',
  perUnit: '/ {unit}',
  add: '增加 {name}',
  remove: '減少 {name}',
  qtyOf: '{name} 數量',

  gainEach: '每加 {n} {unit}',
  gainPeak: '大太陽 +{v} kW',
  gainDaily: '+{v} kWh / 天',
  gainStore: '+{v} kWh 儲電',
  gainOutput: '+{v} kW 輸出上限',
  peakNow: '大太陽可用 {v} kW',
  statKwp: '系統容量',
  statDaily: '預估日發電',
  statBattery: '電池儲能',
  unitDay: 'kWh / 天',

  billQ: '你每月電費大概多少？',
  billLabel: '每月電費（RM）',
  billNote: '以每度電 RM {tariff} 估算，每月約用 {kwh} kWh。',
  recommend: '幫我配一套',
  recommendHint: '依你的電費自動挑好元件，之後可以再自己調整。',
  toastRecommended: '已依電費配好一套',
  kpiSave: '每月約省',
  estimate: '估算',
  kpiCover: '電費覆蓋',
  kpiBackup: '停電可撐',
  kpiBackupNone: '加電池才有',
  sizeLine: '系統大小 {kwp} kWp，每天約發 {kwh} kWh 電',
  kwpInfoLabel: 'kWp 是什麼？',
  kwpInfo: 'kWp 是太陽能系統的大小。在馬來西亞，1 kWp 平均每天約發 3.5 kWh（度）電。',
  hours: '{v} 小時',
  days: '{v} 天',
  appTitle: '大太陽時可同時開',
  aircons: '{n} 台冷氣',
  nextUnlock: '下一個：{name}，還差 {kw} kW',
  allUnlocked: '清單上的電器全部可以同時開',
  unlocked: '解鎖：{name}！',
  noPeak: '加入太陽能板，看看可以帶動哪些電器。',
  dayTitle: '一天的電從哪來',
  segSolar: '太陽能',
  segBattery: '電池',
  segGrid: 'TNB',
  dayNone: '加入太陽能板，看看白天可以省多少電。',
  dayNoBattery: '白天用太陽能，晚上 6pm 之後用 TNB 的電。加電池可以用到更晚。',
  dayBattery: '電池讓你用到 {time} 才需要用 TNB 的電。',
  dayAllNight: '電池可以撐過整個晚上，幾乎不用 TNB 的電。',
  dayPartial: '白天太陽能約供應 {pct}% 的用電，其餘用 TNB。',
  backupTitle: '停電時可以撐多久',
  backupBasic_residential: '基本用電：冰箱、燈、風扇、Wi-Fi',
  backupHeavy_residential: '再加開 1 台冷氣',
  backupBasic_commercial: '基本用電：照明、辦公室、伺服器',
  backupHeavy_commercial: '再加上生產設備',
  backupNone: '沒有電池的話，停電時太陽能系統會依安全規定自動停止。',
  recommended: '建議',
  gainBackup: '停電 +{v} 小時',
  seeImpact: '看成果',
  impactTitle: '你的系統能做什麼',
  sumSave: '每月約省 RM {v}',
  sumCover: '覆蓋 {v}% 電費',
  sumBackup: '停電撐 {v}',
  tabsLabel: '跳到元件類別',
  apOn: '{name}（約 {kw} kW）：大太陽時可以開',
  apOff: '{name}（約 {kw} kW）：再加板子就能開',
  howTitle: '這些數字怎麼估算的？',
  howTariff: '電價以每度電 RM {v} 計算',
  howSun: '馬來西亞平均每天約 {v} 小時的等效日照',
  howDerate: '大太陽時，板子實際輸出約為標稱瓦數的 {v}%',
  howDay: '白天（8am–6pm）用電約佔全天的 {v}%',
  howBattery: '電池可以用到 {v}% 的容量',
  howNote: '實際數字會因屋頂方向、遮蔭、天氣和用電習慣而不同，正式報價以現場勘查為準。',
  emptyStage: '從元件清單加入太陽能板，開始組裝。',
  tileNote: '每格 = {n} 片板',
  warnNoInverter: '還沒選逆變器，太陽能板的電沒辦法給家裡用。',
  warnOversize: '板子容量超過逆變器的 1.3 倍，建議換大一級的逆變器。',
  warnRange: '目前 {kwp} kWp，超出這類案件的建議範圍 {min}–{max} kWp。',

  noItems: '還沒有選元件',
  estTotal: '預估總價',
  getQuote: '取得報價',
  addToQuote: '加入報價單',
  toastAdded: '已加入報價單',

  quote: '報價單',
  quoteCount: '報價單，{n} 套配置',
  quoteEmpty: '報價單還是空的。組好一套系統後按「取得報價」。',
  summaryTitle: '你的系統配置',
  configN: '配置 {n}',
  summaryNote: '最終價格會在現場勘查屋頂和用電情況後確認。',
  colItem: '元件',
  colQty: '數量',
  colPrice: '小計',
  total: '總價',
  copy: '複製配置',
  copied: '已複製',
  keepEditing: '繼續調整',
  startOver: '清空重新組',
  close: '關閉',
};

const en: typeof zh = {
  appName: 'My Synergy Solar Builder',
  demo: 'Preview',
  langLabel: '切換語言 / Switch language / Tukar bahasa',

  chooseTitle: 'Where is this system going?',
  chooseSub: 'Pick the site type and we’ll list the parts that fit. You can add or remove each part after.',
  residential: 'Home',
  residentialDesc: 'Bungalow, semi-D and terrace roofs',
  commercial: 'Factory & commercial',
  commercialDesc: 'Factory, warehouse and office roofs',
  rangeLabel: 'About {min}–{max} kWp',
  start: 'Start building',
  changeCase: 'Change site',

  cat_panel: 'Solar panels',
  cat_inverter: 'Inverter',
  cat_battery: 'Battery',
  cat_controller: 'Controller & monitoring',
  hint_panel: 'Panel count sets your system size.',
  hint_inverter_residential: 'Pick one sized to your panels.',
  hint_inverter_commercial: 'You can run several in parallel.',
  hint_battery: 'Power for nights and outages. Skip if not needed.',
  hint_controller: 'Charge management and live monitoring. Skip if not needed.',
  optional: 'Optional',
  stepNote: '{step} {unit}s per tap',

  priceTbd: 'Price TBD',
  perUnit: '/ {unit}',
  add: 'Add {name}',
  remove: 'Remove {name}',
  qtyOf: '{name} quantity',

  gainEach: 'Each +{n} {unit}',
  gainPeak: 'Strong sun +{v} kW',
  gainDaily: '+{v} kWh / day',
  gainStore: '+{v} kWh stored',
  gainOutput: '+{v} kW max output',
  peakNow: '{v} kW usable in strong sun',
  statKwp: 'System size',
  statDaily: 'Daily output',
  statBattery: 'Battery',
  unitDay: 'kWh / day',

  billQ: 'Roughly how much is your monthly bill?',
  billLabel: 'Monthly bill (RM)',
  billNote: 'Estimated at RM {tariff} per kWh, about {kwh} kWh a month.',
  recommend: 'Build one for me',
  recommendHint: 'Picks parts to match your bill. You can adjust them after.',
  toastRecommended: 'Built a system for your bill',
  kpiSave: 'Monthly savings',
  estimate: 'Estimate',
  kpiCover: 'Bill covered',
  kpiBackup: 'Outage backup',
  kpiBackupNone: 'Add a battery',
  sizeLine: 'System size {kwp} kWp, about {kwh} kWh a day',
  kwpInfoLabel: 'What is kWp?',
  kwpInfo: 'kWp is the size of a solar system. In Malaysia, 1 kWp makes about 3.5 kWh of electricity a day on average.',
  hours: '{v} h',
  days: '{v} days',
  appTitle: 'In strong sun you can run',
  aircons: '{n} air-cons',
  nextUnlock: 'Next: {name}, {kw} kW to go',
  allUnlocked: 'Everything on the list can run at once',
  unlocked: 'Unlocked: {name}!',
  noPeak: 'Add solar panels to see what they can power.',
  dayTitle: 'Where your power comes from in a day',
  segSolar: 'Solar',
  segBattery: 'Battery',
  segGrid: 'TNB',
  dayNone: 'Add solar panels to see how much you save by day.',
  dayNoBattery: 'Solar by day, TNB after 6pm. A battery keeps you off the grid later.',
  dayBattery: 'Your battery lasts until {time} before you need TNB.',
  dayAllNight: 'Your battery lasts through the night, so you barely need TNB.',
  dayPartial: 'Solar covers about {pct}% of daytime use. TNB covers the rest.',
  backupTitle: 'How long it lasts in an outage',
  backupBasic_residential: 'Essentials: fridge, lights, fans, Wi-Fi',
  backupHeavy_residential: 'Plus one air-con',
  backupBasic_commercial: 'Essentials: lighting, office, servers',
  backupHeavy_commercial: 'Plus production equipment',
  backupNone: 'Without a battery, the system shuts off during an outage for safety.',
  recommended: 'Recommended',
  gainBackup: '+{v} h backup',
  seeImpact: 'See results',
  impactTitle: 'What your system can do',
  sumSave: 'Save about RM {v} a month',
  sumCover: '{v}% of bill covered',
  sumBackup: '{v} backup',
  tabsLabel: 'Jump to a part category',
  apOn: '{name} (about {kw} kW): runs in strong sun',
  apOff: '{name} (about {kw} kW): add more panels to run it',
  howTitle: 'How are these numbers estimated?',
  howTariff: 'Electricity priced at RM {v} per kWh',
  howSun: 'Malaysia gets about {v} hours of full-strength sun a day on average',
  howDerate: 'In strong sun, panels deliver about {v}% of their rated watts',
  howDay: 'Daytime (8am–6pm) is about {v}% of daily use',
  howBattery: 'Batteries use {v}% of their capacity',
  howNote: 'Real results vary with roof direction, shade, weather and habits. The final quote follows a site survey.',
  emptyStage: 'Add solar panels from the list to start building.',
  tileNote: 'Each tile = {n} panels',
  warnNoInverter: 'No inverter yet, so the panels can’t power the building.',
  warnOversize: 'Panels exceed 1.3× the inverter rating. Consider the next size up.',
  warnRange: '{kwp} kWp is outside the usual {min}–{max} kWp for this site type.',

  noItems: 'No parts selected yet',
  estTotal: 'Estimated total',
  getQuote: 'Get quote',
  addToQuote: 'Add to quote',
  toastAdded: 'Added to quote',

  quote: 'Quote',
  quoteCount: 'Quote, {n} configurations',
  quoteEmpty: 'Your quote is empty. Build a system, then tap “Get quote”.',
  summaryTitle: 'Your system',
  configN: 'Configuration {n}',
  summaryNote: 'Final pricing is confirmed after a site survey of your roof and usage.',
  colItem: 'Part',
  colQty: 'Qty',
  colPrice: 'Subtotal',
  total: 'Total',
  copy: 'Copy configuration',
  copied: 'Copied',
  keepEditing: 'Keep editing',
  startOver: 'Clear and start over',
  close: 'Close',
};


const ms: typeof zh = {
  appName: 'My Synergy Pembina Solar',
  demo: 'Pratonton',
  langLabel: '切換語言 / Switch language / Tukar bahasa',

  chooseTitle: 'Di mana sistem ini akan dipasang?',
  chooseSub: 'Pilih jenis premis dan kami akan senaraikan komponen yang sesuai. Anda boleh tambah atau kurangkan setiap komponen selepas itu.',
  residential: 'Kediaman',
  residentialDesc: 'Bumbung banglo, berkembar dan teres',
  commercial: 'Kilang & komersial',
  commercialDesc: 'Bumbung kilang, gudang dan bangunan pejabat',
  rangeLabel: 'Kira-kira {min}–{max} kWp',
  start: 'Mula bina',
  changeCase: 'Tukar premis',

  cat_panel: 'Panel solar',
  cat_inverter: 'Penyongsang',
  cat_battery: 'Bateri',
  cat_controller: 'Pengawal & pemantauan',
  hint_panel: 'Bilangan panel menentukan saiz sistem anda.',
  hint_inverter_residential: 'Pilih satu yang sepadan dengan panel anda.',
  hint_inverter_commercial: 'Boleh guna beberapa unit secara selari.',
  hint_battery: 'Bekalan elektrik waktu malam dan semasa gangguan. Boleh langkau.',
  hint_controller: 'Pengurusan cas dan pemantauan masa nyata. Boleh langkau.',
  optional: 'Pilihan',
  stepNote: '{step} {unit} setiap tekan',

  priceTbd: 'Harga belum ditetapkan',
  perUnit: '/ {unit}',
  add: 'Tambah {name}',
  remove: 'Kurangkan {name}',
  qtyOf: 'Kuantiti {name}',

  gainEach: 'Setiap +{n} {unit}',
  gainPeak: 'Matahari terik +{v} kW',
  gainDaily: '+{v} kWh / hari',
  gainStore: '+{v} kWh simpanan',
  gainOutput: '+{v} kW output maks',
  peakNow: '{v} kW boleh guna ketika terik',
  statKwp: 'Saiz sistem',
  statDaily: 'Output harian',
  statBattery: 'Bateri',
  unitDay: 'kWh / hari',

  billQ: 'Berapa anggaran bil elektrik bulanan anda?',
  billLabel: 'Bil bulanan (RM)',
  billNote: 'Anggaran RM {tariff} sekWh, kira-kira {kwh} kWh sebulan.',
  recommend: 'Binakan untuk saya',
  recommendHint: 'Pilih komponen ikut bil anda. Boleh ubah selepas itu.',
  toastRecommended: 'Sistem dibina ikut bil anda',
  kpiSave: 'Jimat sebulan',
  estimate: 'Anggaran',
  kpiCover: 'Liputan bil',
  kpiBackup: 'Sandaran',
  kpiBackupNone: 'Tambah bateri',
  sizeLine: 'Saiz sistem {kwp} kWp, kira-kira {kwh} kWh sehari',
  kwpInfoLabel: 'Apakah kWp?',
  kwpInfo: 'kWp ialah saiz sistem solar. Di Malaysia, 1 kWp menjana kira-kira 3.5 kWh elektrik sehari secara purata.',
  hours: '{v} jam',
  days: '{v} hari',
  appTitle: 'Ketika terik anda boleh guna',
  aircons: '{n} penghawa dingin',
  nextUnlock: 'Seterusnya: {name}, kurang {kw} kW',
  allUnlocked: 'Semua peralatan dalam senarai boleh digunakan serentak',
  unlocked: 'Dibuka: {name}!',
  noPeak: 'Tambah panel solar untuk lihat peralatan yang boleh digunakan.',
  dayTitle: 'Dari mana elektrik anda sepanjang hari',
  segSolar: 'Solar',
  segBattery: 'Bateri',
  segGrid: 'TNB',
  dayNone: 'Tambah panel solar untuk lihat penjimatan waktu siang.',
  dayNoBattery: 'Solar waktu siang, TNB selepas 6pm. Bateri membolehkan anda guna lebih lewat.',
  dayBattery: 'Bateri anda tahan hingga {time} sebelum perlu TNB.',
  dayAllNight: 'Bateri anda tahan sepanjang malam, hampir tidak perlu TNB.',
  dayPartial: 'Solar menampung kira-kira {pct}% penggunaan siang. Selebihnya TNB.',
  backupTitle: 'Berapa lama tahan semasa gangguan',
  backupBasic_residential: 'Asas: peti sejuk, lampu, kipas, Wi-Fi',
  backupHeavy_residential: 'Tambah satu penghawa dingin',
  backupBasic_commercial: 'Asas: lampu, pejabat, pelayan',
  backupHeavy_commercial: 'Tambah peralatan pengeluaran',
  backupNone: 'Tanpa bateri, sistem akan berhenti semasa gangguan atas sebab keselamatan.',
  recommended: 'Disyorkan',
  gainBackup: '+{v} jam sandaran',
  seeImpact: 'Lihat hasil',
  impactTitle: 'Apa yang sistem anda boleh buat',
  sumSave: 'Jimat ~RM {v} sebulan',
  sumCover: '{v}% bil dilindungi',
  sumBackup: 'Sandaran {v}',
  tabsLabel: 'Lompat ke kategori komponen',
  apOn: '{name} (kira-kira {kw} kW): boleh guna ketika terik',
  apOff: '{name} (kira-kira {kw} kW): tambah panel untuk guna',
  howTitle: 'Bagaimana angka ini dianggarkan?',
  howTariff: 'Harga elektrik RM {v} sekWh',
  howSun: 'Malaysia menerima kira-kira {v} jam cahaya matahari penuh sehari secara purata',
  howDerate: 'Ketika terik, panel menghasilkan kira-kira {v}% daripada kadar wattnya',
  howDay: 'Waktu siang (8am–6pm) kira-kira {v}% daripada penggunaan harian',
  howBattery: 'Bateri menggunakan {v}% daripada kapasitinya',
  howNote: 'Hasil sebenar bergantung pada arah bumbung, teduhan, cuaca dan tabiat. Sebut harga akhir selepas tinjauan tapak.',
  emptyStage: 'Tambah panel solar dari senarai untuk mula membina.',
  tileNote: 'Setiap petak = {n} panel',
  warnNoInverter: 'Belum ada penyongsang, jadi panel tidak boleh membekalkan elektrik ke bangunan.',
  warnOversize: 'Kapasiti panel melebihi 1.3× kadar penyongsang. Pertimbangkan saiz yang lebih besar.',
  warnRange: '{kwp} kWp di luar julat biasa {min}–{max} kWp untuk jenis premis ini.',

  noItems: 'Belum ada komponen dipilih',
  estTotal: 'Anggaran jumlah',
  getQuote: 'Dapatkan sebut harga',
  addToQuote: 'Tambah ke sebut harga',
  toastAdded: 'Ditambah ke sebut harga',

  quote: 'Sebut harga',
  quoteCount: 'Sebut harga, {n} konfigurasi',
  quoteEmpty: 'Sebut harga anda masih kosong. Bina satu sistem, kemudian tekan “Dapatkan sebut harga”.',
  summaryTitle: 'Sistem anda',
  configN: 'Konfigurasi {n}',
  summaryNote: 'Harga akhir disahkan selepas tinjauan tapak bumbung dan penggunaan elektrik anda.',
  colItem: 'Komponen',
  colQty: 'Kuantiti',
  colPrice: 'Subjumlah',
  total: 'Jumlah',
  copy: 'Salin konfigurasi',
  copied: 'Disalin',
  keepEditing: 'Terus ubah',
  startOver: 'Kosongkan dan mula semula',
  close: 'Tutup',
};

export const dict = { zh, en, ms };
export type DictKey = keyof typeof zh;
```

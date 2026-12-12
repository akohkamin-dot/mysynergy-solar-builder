# My Synergy 太陽能套餐組裝器 / Solar Builder

客戶自選太陽能系統的報價工具：選案件類型（住家 / 廠房）→ 加減元件 → 元件掉到屋頂上 → 即時看到 kWp 和預估發電量 → 取得報價。

技術：Vite + React 18 + TypeScript + Tailwind CSS + Framer Motion。純前端，沒有後端。

## 啟動 / Run

```bash
npm install
npm run dev      # http://localhost:5173
```

其他指令：`npm run build`（打包到 `dist/`）、`npm run preview`（預覽打包結果）、`npm test`（Vitest 單元測試）。

## 改價格 / Set prices

所有元件都在 **`src/config/components.ts`**，只改這個檔就好。

```ts
price: null,   // 顯示「價格待定 / Price TBD」
price: 1250,   // 每一個 unit 的價格，單位 RM
```

- 電池可以不同型號混搭、數量疊加（住家每款最多 10 組、廠房每款最多 10 櫃）；住家逆變器只能選一台。
- 逆變器和電池是用 `[5, 8, 10, 12].map(...)` 這種方式一次產生好幾個規格。想要每個規格不同價格，可以把 `price: null` 改成查表，例如：
  ```ts
  const INV_PRICE: Record<number, number> = { 5: 4200, 8: 5600, 10: 6400, 12: 7300 };
  // ...
  price: INV_PRICE[kw] ?? null,
  ```
  或者把那一段 `.map` 展開成一筆一筆的物件。
- **畫面上選的元件全部都有價格**時，底部結帳條才會顯示「預估總價」（數字會跳動），按鈕變成「加入報價單」。只要有一個是 `null`，就顯示「價格待定」和「取得報價」。
- 貨幣符號：`CURRENCY`（預設 `'RM'`）。

## 新增元件規格 / Add a component

在 `COMPONENTS` 陣列加一筆：

```ts
{
  id: 'res-panel-650',              // 唯一 id
  category: 'panel',                // panel | inverter | battery | controller
  cases: ['residential'],           // 出現在哪個案件：residential / commercial，可以兩個都放
  name: { zh: '單晶太陽能板 650W', en: 'Mono panel 650W', ms: 'Panel mono 650W' },
  specLabel: { zh: '650W 單晶', en: '650W mono', ms: '650W mono' },
  specs: { watt: 650 },             // 板子用 watt，逆變器用 kw，電池用 kwh（計算會用到）
  tier: 3,                          // 同類別裡的排序，小的在前
  price: null,
  unit: { zh: '片', en: 'panel', ms: 'panel' },
  maxQty: 30,
  // step: 10,                      // 每按一次 +/− 加減幾個（廠房板子用 10）
  // exclusive: true,               // 同類別只能選一種型號（選新的會換掉舊的）
}
```

舞台上的外觀是按 `category` 自動決定的，新元件不需要另外畫圖。`tier` 大於 1 的板子在屋頂上會用琥珀色邊框區分。

## 其他可調整的數值

都在 `src/config/components.ts` 最上面：

| 常數 | 作用 | 預設 |
|---|---|---|
| `PEAK_SUN_HOURS` | 日發電量 = kWp × 這個數 | `3.5`（馬來西亞平均） |
| `PEAK_DERATE` | 大太陽時板子實際輸出 = 標稱瓦數 × 這個數（「大太陽 +0.47 kW」用這個算） | `0.85` |
| `INVERTER_OVERSIZE_RATIO` | 板子容量超過逆變器幾倍時提醒 | `1.3` |
| `CASE_TYPES[...].kwpRange` | 案件建議容量範圍，超出時提醒 | 住家 3–15、廠房 50–500 |
| `CASE_TYPES[...].panelsPerTile` | 屋頂上一格代表幾片板 | 住家 1、廠房 10 |
| `CASE_TYPES[...].roofSlots / roofCols` | 屋頂格數 / 每排幾格 | 30/10、80/16 |

## 白話成果 / Plain-language results

給一般人看的數字都是**估算**，計算在 `src/lib/impact.ts`，數值在 `src/config/components.ts` 的 `IMPACT`、`BATTERY_USABLE`、`SOLAR_HOURS`、`AIRCON_KW`、`APPLIANCES`：

| 顯示 | 怎麼算 |
|---|---|
| 每月約省 RM | min(每月發電, 每月用電) × 電價（`IMPACT[...].tariff`，住家 0.50、廠房 0.45） |
| 電費覆蓋 % | 每月發電 ÷（電費 ÷ 電價） |
| 停電可撐 | 電池 kWh × 0.9 ÷ 基本用電（住家 0.5 kW、廠房 20 kW）；含冷氣 / 生產設備另算 |
| 大太陽時可同時開 | 大太陽峰值 kW 依序累加 `APPLIANCES` 清單，夠用就「解鎖」；冷氣台數 = 峰值 ÷ 1.2 kW |
| 一天的電從哪來 | 8am–6pm 太陽能；白天多出的電存進電池，晚上按平均用電放電，撐到幾點；其餘時間用 TNB |
| 幫我配一套 | 依電費算建議 kWp → 板子數量 → 最省的逆變器組合 → 可撐晚上約 7 成用電的電池 → 監控 |

電費輸入的預設值和範圍也在 `IMPACT`（住家預設 RM 300、廠房 RM 20,000）。

## 每個元件增加多少 / Per-part gains

每張元件卡片會顯示「每加 1 片」增加多少，按 + 時舞台和卡片都會冒出「+0.47 kW」動畫：

- 太陽能板：大太陽峰值 kW（瓦數 × `PEAK_DERATE`）和日發電 kWh（瓦數 × `PEAK_SUN_HOURS`）
- 電池：儲電 kWh
- 逆變器：輸出上限 kW
- 舞台上的「大太陽可用 X kW」= 板子峰值，但不會超過逆變器容量

計算在 `src/lib/calc.ts` 的 `gainPerTap()` 和 `summarize()`。

## 文案 / Copy (中 / EN / BM)

所有介面文字都在 **`src/i18n/dict.ts`**，`zh`、`en`、`ms`（馬來語）三組。新增 key 時三組都要加，少一邊 TypeScript 會報錯。元件名稱、規格文字放在 `components.ts` 每一筆的 `{ zh, en, ms }` 欄位。馬來語是我翻的，正式上線前建議請懂馬來語的同事看一遍。預設語言是中文，使用者選的語言會記在瀏覽器。

## 報價單會留在這台瀏覽器 / Saved quotes

按「取得報價」之後，報價清單會存在這台瀏覽器的 `localStorage`（鍵名 `mysynergy.solarBuilder.quotes.v1`）。重新整理頁面還在；按報價單裡的「清空重新組」會清掉。還沒加入報價單的半成品不會被記住。沒有帳號、沒有上傳。私密瀏覽或儲存空間滿了時，這次的清單只留在畫面上，不會讓頁面壞掉。

## 專案結構

```
src/
  config/components.ts    元件資料、價格、計算參數（唯一資料來源）
  i18n/dict.ts            中英文案
  i18n/LanguageContext.tsx
  state/useBuild.ts       選了什麼、報價單（已存配置會記在瀏覽器）
  state/quoteStorage.ts   報價清單的 localStorage 讀寫與清理
  lib/calc.ts             kWp、發電量、總價、提醒
  lib/useCountUp.ts       數字跳動動畫
  components/
    CaseSelect.tsx        第一步：選案件
    Stage.tsx             深色舞台：屋頂、太陽能板、設備、即時數據
    ComponentGrid.tsx / ComponentCard.tsx   元件清單和 +/− 步進器
    CheckoutBar.tsx       底部結帳條
    QuoteSummary.tsx      報價單摘要
    FlyToCart.tsx / Toast.tsx / Header.tsx
```

動畫會遵守系統的「減少動態」設定（prefers-reduced-motion）：掉落和飛入動畫改成單純淡入。

## 部署 / 預覽連結

目前是用 Claude Artifact 發布的私人預覽頁（頁首有「預覽版」標籤），還沒部署到正式網站。更新預覽：`npm run build` 後把 `dist/assets` 裡的 js/css 重新發布。之後要上線時，`npm run build` 產生的 `dist/` 可以放到任何靜態主機（Netlify、Vercel、Cloudflare Pages 等）。

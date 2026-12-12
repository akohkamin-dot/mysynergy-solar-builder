/**
 * ─────────────────────────────────────────────────────────────
 *  所有元件資料都在這個檔案。改價格、加規格只需要改這裡。
 *  All component data lives here. Edit prices / add specs only in this file.
 * ─────────────────────────────────────────────────────────────
 *
 *  改價格 / Set a price:   price: null  →  price: 1250   (單位 RM，每一個 unit 的價格)
 *  價格待定 / Price TBD:   price: null
 */

export type Lang = 'zh' | 'en' | 'ms';
export type L10n = { zh: string; en: string; ms: string };
export type CaseType = 'residential' | 'commercial';
export type Category = 'panel' | 'inverter' | 'battery' | 'controller';

export interface SolarComponent {
  /** 唯一 id，不要重複 / unique id */
  id: string;
  category: Category;
  /** 哪些案件類型會出現這個元件 / which case types list this item */
  cases: CaseType[];
  name: L10n;
  /** 規格標籤，顯示在卡片上 / spec chips shown on the card */
  specLabel: L10n;
  /** 用來計算的數值 / numbers used in calculations */
  specs: { watt?: number; kw?: number; kwh?: number };
  /** 同類別內的排序，小的在前 / sort order within a category */
  tier: number;
  /** 每個 unit 的價格（RM）。null = 價格待定 / price per unit in RM, null = TBD */
  price: number | null;
  unit: L10n;
  maxQty: number;
  /** 每按一次 +/− 的數量，預設 1 / quantity per +/− tap, default 1 */
  step?: number;
  /** 同類別只能選一種型號（選新的會換掉舊的）/ only one model of this category at a time */
  exclusive?: boolean;
}

export const CURRENCY = 'RM';

/** 馬來西亞平均每日等效日照小時 / Malaysia average peak sun hours per day */
export const PEAK_SUN_HOURS = 3.5;

/** 板子容量超過逆變器容量幾倍時顯示提醒 / DC:AC ratio that triggers the oversize warning */
export const INVERTER_OVERSIZE_RATIO = 1.3;

/**
 * 大太陽時板子實際輸出約為標稱瓦數的幾成（高溫、線損、灰塵）。
 * Share of rated watts a panel actually delivers at strong midday sun (heat, wiring, dust losses).
 */
export const PEAK_DERATE = 0.85;

export const CASE_TYPES: Record<CaseType, { kwpRange: [number, number]; panelsPerTile: number; roofSlots: number; roofCols: number }> = {
  // 住家：每一格舞台面板 = 1 片板；屋頂有 30 格
  residential: { kwpRange: [3, 15], panelsPerTile: 1, roofSlots: 30, roofCols: 10 },
  // 廠房：每一格舞台面板 = 10 片板；屋頂有 80 格
  commercial: { kwpRange: [50, 500], panelsPerTile: 10, roofSlots: 80, roofCols: 16 },
};

export const CATEGORY_ORDER: Category[] = ['panel', 'inverter', 'battery', 'controller'];

/** 選配類別（可以不選）/ optional categories */
export const OPTIONAL_CATEGORIES: Category[] = ['battery', 'controller'];

const pcs: L10n = { zh: '片', en: 'panel', ms: 'panel' };
const set: L10n = { zh: '台', en: 'unit', ms: 'unit' };
const pack: L10n = { zh: '組', en: 'pack', ms: 'pek' };

export const COMPONENTS: SolarComponent[] = [
  // ── 住家 Residential ─────────────────────────────
  {
    id: 'res-panel-550',
    category: 'panel',
    cases: ['residential'],
    name: { zh: '單晶太陽能板 550W', en: 'Mono panel 550W', ms: 'Panel mono 550W' },
    specLabel: { zh: '550W 單晶', en: '550W mono', ms: '550W mono' },
    specs: { watt: 550 },
    tier: 1,
    price: null,
    unit: pcs,
    maxQty: 30,
  },
  {
    id: 'res-panel-620',
    category: 'panel',
    cases: ['residential'],
    name: { zh: '高效單晶太陽能板 620W', en: 'High-efficiency mono panel 620W', ms: 'Panel mono kecekapan tinggi 620W' },
    specLabel: { zh: '620W N 型單晶', en: '620W N-type mono', ms: '620W mono jenis-N' },
    specs: { watt: 620 },
    tier: 2,
    price: null,
    unit: pcs,
    maxQty: 30,
  },
  ...[5, 8, 10, 12].map<SolarComponent>((kw, i) => ({
    id: `res-inv-hybrid-${kw}`,
    category: 'inverter',
    cases: ['residential'],
    name: { zh: `混合式逆變器 ${kw}kW`, en: `Hybrid inverter ${kw}kW`, ms: `Penyongsang hibrid ${kw}kW` },
    specLabel: { zh: `${kw}kW 混合式`, en: `${kw}kW hybrid`, ms: `${kw}kW hibrid` },
    specs: { kw },
    tier: i + 1,
    price: null,
    unit: set,
    maxQty: 1,
    exclusive: true,
  })),
  ...[5, 10, 15].map<SolarComponent>((kwh, i) => ({
    id: `res-bat-${kwh}`,
    category: 'battery',
    cases: ['residential'],
    name: { zh: `磷酸鐵鋰電池 ${kwh}kWh`, en: `LiFePO₄ battery ${kwh}kWh`, ms: `Bateri LiFePO₄ ${kwh}kWh` },
    specLabel: { zh: `${kwh}kWh 儲能`, en: `${kwh}kWh storage`, ms: `Storan ${kwh}kWh` },
    specs: { kwh },
    tier: i + 1,
    price: null,
    unit: pack,
    maxQty: 10,
  })),
  {
    id: 'res-ctrl-mppt',
    category: 'controller',
    cases: ['residential'],
    name: { zh: 'MPPT 充電控制器', en: 'MPPT charge controller', ms: 'Pengawal cas MPPT' },
    specLabel: { zh: '60A MPPT', en: '60A MPPT', ms: '60A MPPT' },
    specs: {},
    tier: 1,
    price: null,
    unit: set,
    maxQty: 2,
  },
  {
    id: 'res-ctrl-monitor',
    category: 'controller',
    cases: ['residential'],
    name: { zh: 'Wi-Fi 監控模組', en: 'Wi-Fi monitoring module', ms: 'Modul pemantauan Wi-Fi' },
    specLabel: { zh: '手機 App 監控', en: 'Phone app monitoring', ms: 'Pantau melalui aplikasi telefon' },
    specs: {},
    tier: 2,
    price: null,
    unit: set,
    maxQty: 1,
  },

  // ── 廠房 Commercial ──────────────────────────────
  {
    id: 'com-panel-620',
    category: 'panel',
    cases: ['commercial'],
    name: { zh: '單晶太陽能板 620W', en: 'Mono panel 620W', ms: 'Panel mono 620W' },
    specLabel: { zh: '620W 單晶', en: '620W mono', ms: '620W mono' },
    specs: { watt: 620 },
    tier: 1,
    price: null,
    unit: pcs,
    maxQty: 800,
    step: 10,
  },
  {
    id: 'com-panel-700',
    category: 'panel',
    cases: ['commercial'],
    name: { zh: '雙面發電太陽能板 700W', en: 'Bifacial panel 700W', ms: 'Panel dwimuka 700W' },
    specLabel: { zh: '700W 雙面 TOPCon', en: '700W bifacial TOPCon', ms: '700W dwimuka TOPCon' },
    specs: { watt: 700 },
    tier: 2,
    price: null,
    unit: pcs,
    maxQty: 800,
    step: 10,
  },
  ...[50, 100, 150].map<SolarComponent>((kw, i) => ({
    id: `com-inv-string-${kw}`,
    category: 'inverter',
    cases: ['commercial'],
    name: { zh: `組串式逆變器 ${kw}kW`, en: `String inverter ${kw}kW`, ms: `Penyongsang rentetan ${kw}kW` },
    specLabel: { zh: `${kw}kW 三相組串式`, en: `${kw}kW 3-phase string`, ms: `${kw}kW rentetan 3 fasa` },
    specs: { kw },
    tier: i + 1,
    price: null,
    unit: set,
    maxQty: 8,
  })),
  ...[50, 100, 200].map<SolarComponent>((kwh, i) => ({
    id: `com-bat-${kwh}`,
    category: 'battery',
    cases: ['commercial'],
    name: { zh: `商用儲能櫃 ${kwh}kWh`, en: `Commercial storage ${kwh}kWh`, ms: `Storan komersial ${kwh}kWh` },
    specLabel: { zh: `${kwh}kWh 儲能櫃`, en: `${kwh}kWh cabinet`, ms: `Kabinet ${kwh}kWh` },
    specs: { kwh },
    tier: i + 1,
    price: null,
    unit: set,
    maxQty: 10,
  })),
  {
    id: 'com-ctrl-meter',
    category: 'controller',
    cases: ['commercial'],
    name: { zh: '智慧電表', en: 'Smart energy meter', ms: 'Meter tenaga pintar' },
    specLabel: { zh: '三相雙向計量', en: '3-phase bi-directional', ms: 'Dwiarah 3 fasa' },
    specs: {},
    tier: 1,
    price: null,
    unit: set,
    maxQty: 4,
  },
  {
    id: 'com-ctrl-monitor',
    category: 'controller',
    cases: ['commercial'],
    name: { zh: '廠房監控系統', en: 'Plant monitoring system', ms: 'Sistem pemantauan loji' },
    specLabel: { zh: '雲端數據 + 告警', en: 'Cloud data + alerts', ms: 'Data awan + amaran' },
    specs: {},
    tier: 2,
    price: null,
    unit: set,
    maxQty: 1,
  },
];

/* ─────────────────────────────────────────────────────────────
 *  白話成果用的估算數值（全部是估算，可以自己調）
 *  Plain-language estimate settings (all estimates, tweak freely)
 * ───────────────────────────────────────────────────────────── */

export const IMPACT: Record<
  CaseType,
  {
    /** 估算電價 RM / kWh / estimated tariff */
    tariff: number;
    /** 電費輸入的預設值、範圍、每格 / bill input default, range, step (RM) */
    defaultBill: number;
    billRange: [number, number];
    billStep: number;
    /** 白天（8am–6pm）用電佔全天比例 / share of daily use during daylight */
    dayShare: number;
    /** 停電時的基本用電 / 含大電器用電（kW）/ outage loads in kW */
    backupBasicKw: number;
    backupHeavyKw: number;
  }
> = {
  residential: { tariff: 0.5, defaultBill: 300, billRange: [80, 1500], billStep: 10, dayShare: 0.4, backupBasicKw: 0.5, backupHeavyKw: 1.7 },
  commercial: { tariff: 0.45, defaultBill: 20000, billRange: [3000, 150000], billStep: 500, dayShare: 0.75, backupBasicKw: 20, backupHeavyKw: 80 },
};

/** 電池可用深度 / usable share of battery capacity */
export const BATTERY_USABLE = 0.9;

/** 太陽能主要供電時段（24 小時制）/ main solar hours */
export const SOLAR_HOURS: [number, number] = [8, 18];

/** 一台 1.5HP 冷氣耗電（kW），用來算「可同時開幾台冷氣」/ one 1.5HP air-con in kW */
export const AIRCON_KW = 1.2;

export type IconName =
  | 'bulb' | 'fridge' | 'tv' | 'fan' | 'washer' | 'aircon' | 'heater' | 'ev' | 'compressor' | 'gear'
  | 'panel' | 'inverter' | 'battery' | 'controller';

export interface Appliance {
  id: string;
  icon: IconName;
  kw: number;
  name: L10n;
}

/**
 * 大太陽時依序「解鎖」的電器，耗電會累加。
 * Appliances unlocked in order at strong sun; their loads add up.
 */
export const APPLIANCES: Record<CaseType, Appliance[]> = {
  residential: [
    { id: 'lights', icon: 'bulb', kw: 0.1, name: { zh: '10 盞 LED 燈', en: 'LED lights ×10', ms: 'Lampu LED ×10' } },
    { id: 'fridge', icon: 'fridge', kw: 0.15, name: { zh: '冰箱', en: 'Fridge', ms: 'Peti sejuk' } },
    { id: 'tv', icon: 'tv', kw: 0.1, name: { zh: '電視', en: 'TV', ms: 'TV' } },
    { id: 'fans', icon: 'fan', kw: 0.15, name: { zh: '3 台風扇', en: 'Fans ×3', ms: 'Kipas ×3' } },
    { id: 'washer', icon: 'washer', kw: 0.5, name: { zh: '洗衣機', en: 'Washing machine', ms: 'Mesin basuh' } },
    { id: 'ac1', icon: 'aircon', kw: 1.2, name: { zh: '冷氣（1.5HP）', en: 'Air-con (1.5HP)', ms: 'Penghawa dingin (1.5HP)' } },
    { id: 'ac2', icon: 'aircon', kw: 1.2, name: { zh: '第二台冷氣', en: 'Second air-con', ms: 'Penghawa dingin kedua' } },
    { id: 'heater', icon: 'heater', kw: 3.0, name: { zh: '電熱水器', en: 'Water heater', ms: 'Pemanas air' } },
    { id: 'ev', icon: 'ev', kw: 7.0, name: { zh: '電動車充電', en: 'EV charging', ms: 'Pengecasan EV' } },
  ],
  commercial: [
    { id: 'lighting', icon: 'bulb', kw: 5, name: { zh: '廠房照明', en: 'Factory lighting', ms: 'Lampu kilang' } },
    { id: 'office', icon: 'aircon', kw: 15, name: { zh: '辦公室冷氣', en: 'Office air-con', ms: 'Penghawa dingin pejabat' } },
    { id: 'it', icon: 'tv', kw: 6, name: { zh: '電腦與伺服器', en: 'Computers & servers', ms: 'Komputer & pelayan' } },
    { id: 'cold', icon: 'fridge', kw: 20, name: { zh: '冷藏室', en: 'Cold room', ms: 'Bilik sejuk' } },
    { id: 'compressor', icon: 'compressor', kw: 30, name: { zh: '空壓機', en: 'Air compressor', ms: 'Pemampat udara' } },
    { id: 'line1', icon: 'gear', kw: 75, name: { zh: '生產線', en: 'Production line', ms: 'Barisan pengeluaran' } },
    { id: 'evfleet', icon: 'ev', kw: 50, name: { zh: '電動貨車充電', en: 'EV fleet charging', ms: 'Pengecasan armada EV' } },
    { id: 'line2', icon: 'gear', kw: 75, name: { zh: '第二條生產線', en: 'Second production line', ms: 'Barisan pengeluaran kedua' } },
    { id: 'chiller', icon: 'aircon', kw: 120, name: { zh: '中央冷氣系統', en: 'Central chiller', ms: 'Penyejuk pusat' } },
  ],
};

export const CATEGORY_ICON: Record<Category, IconName> = { panel: 'panel', inverter: 'inverter', battery: 'battery', controller: 'controller' };

export const COMPONENT_BY_ID: Record<string, SolarComponent> = Object.fromEntries(COMPONENTS.map((c) => [c.id, c]));

export function componentsFor(caseType: CaseType, category: Category): SolarComponent[] {
  return COMPONENTS.filter((c) => c.category === category && c.cases.includes(caseType)).sort((a, b) => a.tier - b.tier);
}
